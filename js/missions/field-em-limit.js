/* Independent B-series transfer problems for electricity, magnetism and modern physics. */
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

  kit.field("iv-measurement","把同一只表頭改裝成兩檔",v=>{
    const inputs=[[11,2],[3,.5],[7,1]][v],marks=[[1,1],[.5,.25],[2/3,1]][v];
    const heads=[.5,1,2],shunts=[5,10,20,25,50],seriesR=[450,900,950,1800,1900,3800];
    const tap=j=>[362+46*(j<3?j:5-j),j<3?56:124];
    function meter([i,a,b]){
      // The shared movement always drops 100 mV at full scale.
      const I=i+100/a,U=.1+i*b/1000;
      return {I,U,f:[inputs[0]/I,inputs[1]/U]};
    }
    return {
      prompt:"表頭滿偏壓降 0.10 V。安培檔並聯分流，伏特檔串聯分壓。"+
        ["使 11 mA 與 2 V 都恰好滿偏。","3 mA 須半偏，0.5 V 須偏轉滿刻度的 1/4。",
          "7 mA 須偏轉滿刻度的 2/3，1 V 恰好滿偏。"][v],
      hint:"先依指針比例換算滿刻度。安培檔的分流電阻也承受 0.10 V，伏特檔的串聯電阻則流過滿偏電流。",
      why:"同一個表頭能量大電流，也能量高電壓。若把分流電阻移到串聯位置，同樣的輸入還能安全量到嗎？",
      axes:[{label:"表頭滿偏（mA）",choices:heads},{label:"並聯（Ω）",choices:shunts},
        {label:"串聯（Ω）",choices:seriesR}],
      motion:{ms:3300,labels:["表頭歸零","讀並聯分流檔","保留綠點換串聯檔"]},
      gesture:"選下方表頭，將左邊滑橋接到一根分流電阻。右邊沿折返線插接，從表頭累加到選定孔。綠、藍粗線分別為兩檔目標，紅色表示超量程。",
      action:"分檔校驗",
      aim(x,y,s,g){
        if(g.first){
          if(x>=147&&x<=333&&y>=151&&y<=199)g.part=0;
          else if(x>=5&&x<=144&&y>=32&&y<=141)g.part=1;
          else if(x>=337&&x<=479&&y>=33&&y<=147)g.part=2;
          else return null;
        }
        if(g.part===0)return [0,pick((x-180)/60,3)];
        if(g.part===1)return [1,pick((x-20)/27,5)];
        if(g.part!==2)return null;
        const d=seriesR.map((_,j)=>{const [a,b]=tap(j);return Math.hypot(x-a,y-b);});
        return Math.min(...d)>26?null:[2,d.indexOf(Math.min(...d))];
      },
      judge(s){
        const {I,U,f}=meter(s),ok=f.every((q,k)=>Math.abs(q-marks[k])<1e-7);
        return [ok,"滿刻度 "+fmt(I)+" mA / "+fmt(U)+" V。"+
          (ok?"兩檔都對準指定刻度。":Math.abs(f[0]-marks[0])<1e-7?"安培檔吻合。調整串聯電阻分走的電壓。":
          f[0]>marks[0]?"安培檔偏轉太多，讓分流支路多分一點電流。":"比較不同表頭的滿偏電流和分流支路電流之和。")];
      },
      draw({C,L,P,W,A,R,steel,ink,dim,bg,red,mint,blue,gold},s,tested,progress=1){
        const {f}=meter(s),mode=tested&&progress>.5?1:0;
        // One movement, two separate circuits. A memory pin stays at
        // the last ammeter reading while the voltmeter takes over.
        const at=(r,t)=>[240-r*Math.cos(pi*(.125+.75*t)),90-r*Math.sin(pi*(.125+.75*t))];
        R(158,6,164,128,"#102337",steel,10);
        P(dots(48,t=>at(63,t)),dim,1.7);
        for(let j=0;j<=12;j++)L(...at(j%3?57:53,j/12),...at(63,j/12),ink,j%3?1.6:2.4);
        for(let j=0;j<2;j++)L(...at(44+21*j,marks[j]),...at(55+21*j,marks[j]),j?blue:mint,4);
        if(tested){
          const p=f[mode]*clip(2*progress-mode,0,1);
          A(240,90,...at(59,clip(p,0,1)),p>1+1e-7?red:mode?blue:mint,3.7);
          if(progress>=.5)C(...at(39,clip(f[0],0,1)),5,f[0]>1+1e-7?red:mint,bg,1);
        }
        C(240,90,6,gold,bg,2);
        W(240,115,"G · "+100/s[0]+" Ω",gold,18);
        W(240,145,"mA",dim,17);
        heads.forEach((n,i)=>{
          const x=180+60*i,c=n===s[0]?gold:steel;
          R(x-26,158,52,36,bg,c,6);
          W(x,176,n,n===s[0]?gold:dim,18);
          L(x-12,158,x+12,158,c,4);
        });
        // Only the branch reached by the brass pickup closes a shunt.
        const pos=i=>20+27*i,h=pos(shunts.indexOf(s[1]));
        L(20,48,158,48,mint,2.5);L(20,132,158,132,mint,2.5);
        L(h,48,h,71,gold,5);
        R(h-10,41,20,14,gold,bg,3);
        shunts.forEach((n,i)=>{
          const x=pos(i),c=n===s[1]?mint:dim;
          L(x,71,x,132,c,2);R(x-7,84,14,34,bg,c,3);C(x,71,4,c,bg,1);
          if(n===s[1])L(x,91,x,111,c,5);
        });
        // Successive taps include the previous sections of this winding.
        let last=[322,56];
        const end=seriesR.indexOf(s[2]);
        seriesR.forEach((n,i)=>{
          const [x,y]=tap(i),c=i<=end?blue:dim,[a,b]=last;
          L(a,b,x,y,c,2.5);
          if(y===b)R((a+x)/2-9,y-6,18,12,bg,c,2);
          else R(x-6,(b+y)/2-12,12,24,bg,c,2);
          last=[x,y];
        });
        seriesR.forEach((n,i)=>{
          const [x,y]=tap(i);
          C(x,y,i===end?12:7,bg,i===end?gold:dim,2);
          C(x,y,i===end?7:2.7,i===end?blue:dim);
        });
        for(let j=0;j<2;j++){
          const x=j?410:74,c=j?blue:mint,fraction=tested?clip(progress*2-j,0,1):1;
          W(x,17,fmt(inputs[j]*fraction)+(j?" V":" mA"),c,18);
          W(x,175,s[j+1]+" Ω",c,18);
        }
      }
    };
  });

  kit.field("electrostatic-shield","替雙層金屬殼標出感應電荷",v=>{
    const q=[2,-1,1][v],qa=[-1,3,0][v],qb=[1,0,5][v];
    // Radii from inside out are 1, 2, 3 and 4 cm. The shell totals constrain
    // the last surface, except when the outer conductor is held at ground.
    function solve([a,c,b]){
      const d=v===1?0:qb-b;
      const inner=q+a,outer=inner+c+b;
      const potential=900*(inner+c/2+b/3+d/4);
      return {d,inner,outer,potential};
    }
    return {
      prompt:"同心金屬殼 A、B 的四面半徑依序 1～4 cm。球心 "+sign(q)+" nC，外界無場源。"+
        ["A、B 各帶 −1、+1 nC。","A 帶 +3 nC，B 接地。","A 接地，B 帶 +5 nC。"][v]+
        "標出靜電平衡時各面電荷。",
      hint:"金屬內的高斯面應包住零淨電荷。"+(v===2?
        "接地 A 的電位也是零。先抵銷中心電荷，再讓其餘各面電荷除以各自半徑的總和為零。":
        v===1?"最外層接地，沒有外部場源，最外面電荷自動為零。":"未接地殼的內外兩面電荷和固定。"),
      why:"金屬內部零場與整塊金屬零電位是兩件事。若在外殼附近再放一個外部點電荷，哪幾面的總電荷仍由高斯定律決定？",
      axes:["A 內","A 外","B 內"].map(label=>({label:label+" (nC)",choices:series(-4,4),rail:true,start:4})),
      motion:{ms:2700,labels:["從球心電荷算起","用高斯面穿過 A","把高斯面擴展至 B"]},
      gesture:"點內三圈或對應標籤切換電荷，左右拖也能增減。最外圈隨動。驗場後圈內白點表示場為零。Σ 為高斯面包住的 nC 數。",
      action:"查平衡",
      aim(x,y,s,g){
        if(g.first){
          const j=x<217?Math.round(Math.hypot(x-109,y-100)/22)-1:Math.round((y-28)/47);
          if(j<0||j>2)return null;
          g.j=j;
        }
        if(g.j==null)return null;
        const k=g.j,n=g.values[k]+4,dx=x-g.x;
        return [k,Math.abs(dx)<6?(n+1)%9:pick(n+dx/16,9)];
      },
      judge(s){
        const {inner,outer,potential}=solve(s);
        const charge=s[0]+s[1],bound=v===2?Math.abs(potential)<1e-6:charge===qa;
        const ok=!inner&&!outer&&bound;
        return [ok,"A、B 金屬內高斯面包住 "+sign(inner)+"、"+sign(outer)+" nC。"+
          (v===2?"V(1 cm) ≈ "+fmt(Math.round(potential))+" V。":"Qₐ = "+sign(charge)+" nC。")+
          (ok?"兩層金屬內都無場，邊界條件也符合。":inner?"先讓最內面抵銷中心電荷。":
          outer?"再讓 B 內面抵銷它包圍的全部電荷。":v===2?"兩層都無場，還要把 A 的電位調成零。":"孤立的 A 殼要保留原本總電荷。")];
      },
      draw({C,L,R,W,gold,blue,red,mint,violet,bg,dim,ink,steel},s,tested,progress=1){
        const {d,inner,outer}=solve(s),cols=[gold,blue,mint,violet];
        C(109,100,77,"none",steel,22);C(109,100,33,"none",steel,22);
        C(109,100,15,q>0?red:blue);W(109,100,sign(q),bg,17);
        [...s,d].forEach((n,k)=>{
          const radius=22*(k+1),y=28+47*k;
          C(109,100,radius,"none",cols[k],2.5);
          for(let j=0;j<Math.abs(n);j++){
            const t=2*pi*j/Math.abs(n),x=109+radius*Math.cos(t),z=100+radius*Math.sin(t);
            C(x,z,7,n>0?red:blue,bg,1);
            L(x-3,z,x+3,z,bg,2);
            if(n>0)L(x,z-3,x,z+3,bg,2);
          }
          R(233,y-19,228,38,k===3?steel:bg,cols[k],8);
          W(294,y,["A 內","A 外","B 內","B 外"][k],cols[k],17);
          W(394,y,sign(n)+" nC",ink,18);
        });
        if(tested){
          // Sweep an imaginary Gaussian surface. The student's proposed charges stay fixed.
          const r=progress<.5?17+32*progress:33+88*(progress-.5);
          const enclosed=s.reduce((sum,n,k)=>sum+(r>22*(k+1)?n:0),q);
          C(109,100,r,"none",ink,1.5);
          W(195,23,"Σ "+sign(enclosed),ink,17);
          [inner,outer].forEach((n,k)=>{
            if(progress>=(k+1)/2)C(109,100-(33+44*k),5,n?red:ink,bg,1);
          });
        }
      }
    };
  });

  kit.field("electric-heating","手繪四拍電熱波形",v=>{
    const Q=[0,1,3][v],total=[20,26,18][v];
    function pulse(s){
      let charge=0,heat=0,rise=0;
      const T=s.map(u=>{
        const w=u*u/2;
        heat+=w;charge+=u/2;rise=rise/2+w;
        return rise;
      });
      return {charge,heat,T,max:Math.max(...T)};
    }
    return {
      prompt:"2 Ω、熱容量 1 J/K，從室溫起。四拍各通電 1 s，拍間溫升減半。總發熱 "+
        total+" J，淨電量 "+Q+" C。"+["最後溫升至少 12 K。","各拍末溫升都 ≤13 K。","最後溫升恰為 5 K。"][v],
      hint:"每拍電量 U/2 C，發熱 U²/2 J。反向能抵銷哪一項？先選每拍的強弱，再看散熱讓先後次序有何影響。",
      why:"正負電壓的發熱都為正。若兩種波形總發熱相同，為什麼晚到的強脈衝常讓末溫更高？",
      axes:[1,2,3,4].map(i=>({label:"U"+i+" (V)",choices:series(-4,4,2),start:2})),
      motion:{ms:3400,labels:["室溫接通","熱量累計兩拍","對照四拍末溫"]},
      gesture:"在左圖掃過四拍，向上或向下畫電壓。試送後右圖依序顯示各拍末溫升。",
      action:"送出波形",
      aim(x,y,s,g){
        if(g.first&&x>340)return null;
        const j=pick((x-73)/74,4),n=pick((100-y)/33+2,5);
        const previous=g.last;g.last=[j,n];
        if(!previous||previous[0]===j)return [j,n];
        const [a,b]=previous,len=Math.abs(a-j);
        return Array.from({length:len},(_,k)=>[a+Math.sign(j-a)*(k+1),Math.round(b+(n-b)*(k+1)/len)]);
      },
      judge(s){
        const {charge,heat,T,max}=pulse(s),ok=charge===Q&&heat===total&&[T[3]>=12,max<=13,T[3]===5][v];
        return [ok,"Q = "+charge+" C · "+heat+" J · ΔT = "+T.join("、")+" K。"+
          (ok?"電量、發熱和溫升都符合。":heat!==total?"先調脈衝大小。電壓加倍時，發熱變為四倍。":
          charge!==Q?"總熱量已夠，反轉某些拍的電壓能改變淨電量。":
          v===1?"連續強脈衝會累積高溫，把弱脈衝插進去。":T[3]<[12,0,5][v]?
          "把強脈衝移到後面，少經歷幾次散熱。":"把強脈衝往前移，讓它有時間散熱。")];
      },
      draw({P,L,W,C,R,red,blue,steel,ink,mint,dim,bg,gold},s,tested,progress=1){
        const {T}=pulse(s);
        for(const v of [4,2,0,-2,-4]){
          const y=100-16.5*v;
          L(37,y,332,y,v?steel:dim,1.5,!!v);
          W(19,y,sign(v),dim,17);
        }
        const path=[];
        s.forEach((u,j)=>{
          const x=36+74*j,y=100-u*16.5,c=u>0?red:u<0?blue:dim;
          if(j)L(x,15,x,185,steel,1.5);
          if(u)R(x+2,Math.min(y,100),70,Math.abs(y-100),u>0?"#5b303e":"#193f63","none",1);
          path.push([x,y],[x+74,y]);
          C(x+37,y,8,c,bg,1);
        });
        P(path,ink,2);
        if(tested)L(36+296*progress,15,36+296*progress,185,gold,2.5);
        R(345,13,124,174,bg,steel,9);W(407,34,"ΔT (K)",gold,18);
        T.forEach((rise,i)=>{
          const y=68+30*i;
          const t=clip(progress*4-i,0,1),seen=tested&&(t>0||i===0);
          const dT=t===1?rise:(i?T[i-1]/2:0)+s[i]*s[i]*t/2;
          R(354,y+10,106,4,steel,"none",2);
          if(seen&&dT)R(354,y+10,dT*6.8,4,gold,"none",2);
          W(407,y,seen?fmt(dT):"?",seen?ink:dim,17);
        });
      }
    };
  });

  kit.field("electrolysis","從兩管氣體還原電解紀錄",v=>{
    const ratio=[[1,1],[2,1],[1,3]][v],target=[[9.2,5.6],[10.8,12.6],[9.8,17.4]][v];
    const volume=([k,a,n])=>ratio.map((r,j)=>a*r+.6*n*(j===k?2:1));
    return {
      prompt:"理想水電解，氣體全收集，每 mmol 占 24 mL。起初左、右空氣量比 "+ratio.join("∶")+
        "，最後各 "+target.join("、")+" mL。復原負極、初量與電量，各 ±0.05 mL。",
      hint:"一格 9.65 C 等於 0.1 mmol 電子。負極每兩個電子產生一個氫分子，正極每四個電子產生一個氧分子。先扣掉空氣再比體積。",
      why:"相同電量下，新增氫氣體積是氧氣的兩倍。若殘留空氣恰好也是這個比例，單看最後兩管體積能推出新產氣體的量嗎？",
      axes:[{label:"負極接線",start:1,choices:[[0,"左管"],[1,"右管"]]},
        {label:"每份空氣（mL）",start:1,choices:series(1,5)},
        {label:"電量（9.65 C/格）",choices:series(1,10),rail:true,start:2}],
      motion:{ms:3550,labels:["先看兩管殘留空氣","通過半份電量","比對最終體積"]},
      gesture:"點管底接負極，拖管內金色液面調整初量。右側選電量，白線是最終紀錄。色塊分列空氣和新增氣體的體積。",
      action:"模擬收集",
      aim(x,y,s,g){
        if(g.first){
          g.side=x<152?0:1;
          const level=15+4.4*s[1]*ratio[g.side];
          g.k=x>=306?2:y>146?0:Math.abs(y-level)<=26?1:-1;
        }
        if(g.k<0)return null;
        if(g.k===0)return [0,g.side];
        if(g.k===2)return [2,pick((y-56)/29,5)*2+(x<389?0:1)];
        return [1,pick(g.values[1]-1+(y-g.y)/13.2,5)];
      },
      judge(s){
        const vols=volume(s),ok=vols.every((q,k)=>Math.abs(q-target[k])<=.05);
        const remain=target.map((q,k)=>q-s[1]*ratio[k]);
        return [ok,"ΣQ = "+fmt(9.65*s[2])+" C · "+vols.map(u=>u.toFixed(1)).join(" / ")+" mL。"+
          (ok?"殘留空氣與新產氣體一起解釋了兩條液面。":Math.min(...remain)<=0?
          "扣去空氣後沒有新增氣體的空間，降低初量。":Math.abs(remain[s[0]]-2*remain[1-s[0]])<.05?
          "新增體積比例吻合。改變電量讓兩管同時達標。":"先試著扣掉不同的殘留空氣量，讓負極的新增體積是正極兩倍。")];
      },
      draw({R,L,C,W,blue,gold,steel,dim,ink,mint,red,bg},s,tested,progress=1){
        const [k,a,n]=s,passed=tested?n*progress:n,V=volume([k,a,passed]);
        [82,220].forEach((x,j)=>{
          const initial=15+4.4*a*ratio[j],edge=15+4.4*V[j],mark=15+4.4*target[j],c=j===k?blue:red;
          R(x-49,11,98,130,"#184260",dim,13);
          R(x-45,15,90,4.4*a*ratio[j],"#604d33","none",3);
          if(tested)R(x-45,initial,90,edge-initial,j===k?"#13314a":"#4b2b3d","none",0);
          for(let i=1;i<=5;i++)L(x-47,15+22*i,x-38,15+22*i,dim,1.5);
          L(x-43,initial,x+43,initial,gold,3);L(x-47,mark,x+47,mark,ink,2);
          if(tested){
            L(x-40,edge,x+40,edge,c,3);
            if(progress>0&&progress<1){
              for(let t=0;t<(j===k?4:2);t++){
                const h=(passed+t/(j===k?4:2))%1;
                C(x+(t%2?9:-9),134-(130-edge)*h,2.5,"none",ink,1);
              }
            }
          }
          L(x,136,x,157,c,5);
          R(x-61,149,122,41,bg,c,9);
          W(x-33,169,j===k?tested?"H₂":"−":tested?"O₂":"+",c,17);
          W(x+20,169,tested?V[j].toFixed(1):a*ratio[j]+" mL",ink,17);
        });
        W(389,24,fmt(passed*9.65)+" C",gold,18);
        for(let j=0;j<10;j++){
          const x=347+84*(j%2),y=56+29*Math.floor(j/2);
          const done=j+1<=passed;
          R(x-37,y-12,74,24,done?mint:steel,bg,5);W(x,y,j+1,done?bg:ink,17);
          if(tested&&j<n&&!done)L(x-25,y+9,x+25,y+9,j<passed?gold:dim,1.5);
        }
      }
    };
  });

  kit.field("equipotential-mapping","用邊界電極塑造等位線",v=>{
    // Linear boundary interpolation on all four sides. The bilinear
    // interior is harmonic and therefore the unique solution on the sheet.
    const F=[0,12,6][v],probes=[[.25,.25],[.75,.25],[.5,.5],[.25,.75],[.75,.75]];
    const field=([r,l,b])=>(x,y)=>(1-y)*(F*(1-x)+r*x)+y*(l*(1-x)+b*x);
    const targets=["讓 A、B 連成 2.5 V 的水平等位線，且 C 為 6.5 V。",
      "讓中心 O 為 6 V，且中心電場為零。","讓 A 到 B、C 到 D 都降 2 V，A 到 C 升 3 V。"];
    // Clip an exact level curve to a partly scanned rectangle. At the
    // saddle both straight branches must appear, even at the crossing.
    function curves([r,l,b],u,end){
      const h=r-F,k=l-F,d=b-r-l+F,z=u-F,paths=[];
      const inside=(a,b)=>a>=0&&a<=b;
      if(!k&&!d){
        if(h&&inside(z/h,1))paths.push([[z/h,0],[z/h,end]]);
      }else if(d&&z*d===-k*h){
        if(inside(-k/d,1))paths.push([[-k/d,0],[-k/d,end]]);
        if(inside(-h/d,end))paths.push([[0,-h/d],[1,-h/d]]);
      }else{
        const Y=x=>(z-h*x)/(k+d*x),cuts=[0,1];
        for(const [p,q] of [[z,h],[z-k*end,h+d*end],[-k,d]])if(q&&inside(p/q,1))cuts.push(p/q);
        cuts.sort((a,b)=>a-b);
        for(let i=1;i<cuts.length;i++){
          const a=cuts[i-1],b=cuts[i];
          if(b-a<1e-9||!inside(Y((a+b)/2),end))continue;
          paths.push(dots(d?30:1,s=>{
            const x=d?((k+d*a)*Math.pow((k+d*b)/(k+d*a),s)-k)/d:a+s*(b-a);
            return [clip(x,0,1),clip(Y(x),0,end)];
          }));
        }
      }
      return paths;
    }
    return {
      prompt:"均勻方形導電紙，四邊電位在相鄰角間線性變化，左上固定 "+F+" V。"+targets[v],
      hint:"由左到右、由上到下的直線上，電位都均勻變化。先算所在高度的左右邊電位，再依橫向位置分配。"+
        ["同一排兩點等電位，這一整排有何特徵？","比較中心左右兩側的變化，再比上下兩側。電位相同和電場為零有何區別？","若兩排往右都降一樣多，上下兩條邊的電位差該怎麼比？"][v],
      why:"這張紙的邊界使每一排、每一列的電位都線性變化。等位線疏密反映電場強弱。若兩段等位線在一點相交，這一點的電場可能指向哪裡？",
      axes:["右上角（V）","左下角（V）","右下角（V）"].map((label,i)=>({label,choices:series(0,12,2),rail:true,start:[4,2,1][i]})),
      motion:{ms:3100,labels:["讀取上邊電位","掃過中心探針","比較上下兩排"]},
      gesture:"上下拖動三個角落的電極。網格每邊四等分，從上向下掃描。金線標出 "+(v===0?"2.5":"6")+" V，立體圖以高度代表電位。",
      action:"掃描等位線",
      aim(x,y,s,g){
        if(g.first){
          if(x>=247&&x<=306)g.index=y<100?0:2;
          else if(x>=3&&x<=55&&y>=102)g.index=1;
          else return null;
        }
        if(g.index===undefined)return null;
        return [g.index,pick(((g.index?180:80)-y)/10,7)];
      },
      judge(s){
        const f=field(s),[a,b,o,c,d]=probes.map(p=>f(...p));
        const dx=(b-a)+(d-c),dy=(c-a)+(d-b);
        const ok=[a===2.5&&b===a&&c===6.5,o===6&&!dx&&!dy,a-b===2&&c-d===2&&c-a===3][v];
        const note=["A、B、C 為 "+[a,b,c].join("、")+" V。","中心 "+o+" V。中線往右、往下的電位變化為 "+sign(dx)+"、"+sign(dy)+" V。",
          "A→B、C→D、A→C 各變化 "+[b-a,d-c,c-a].map(sign).join("、")+" V。"][v];
        return [ok,note+(ok?["整排等電位，下排仍有左右差。","兩條中線同為等位線，只有交點的電場為零。","上下兩排的梯度一致。"][v]:
          [a!==b?"比較 A、B 這一排的兩端誰高。":"這排已水平。把上排和下排的電位分開核對。",
            o!==6?"中心電位等於四角電位的平均。":"中心電位已對。檢查兩條中線的兩端是否各自等高。",
            b-a!==d-c?"兩排下降量不同，檢查上下邊的電位差。":"兩排變化一致。沿兩個方向分別比較變化量。"][v])];
      },
      draw({L,P,R,W,C,dim,ink,mint,blue,steel,bg,gold},s,tested,t=1){
        const f=field(s),level=v?6:2.5,X=x=>69+152*x,Y=y=>24+152*y;
        R(69,24,152,152,bg,dim,2);
        for(let j=1;j<4;j++){
          L(X(j/4),24,X(j/4),176,steel,1);
          L(69,Y(j/4),221,Y(j/4),steel,1);
        }
        if(tested&&t>0){
          if(s.every(n=>n===level)&&F===level)R(69,24,152,152*t,"#ffd27b44","none",0);
          for(const z of [1,2,3,4,5,6,7,8,9,10,11]){
            if(z===level)continue;
            for(const path of curves(s,z,t))P(path.map(([x,y])=>[X(x),Y(y)]),blue,1.8);
          }
          for(const path of curves(s,level,t))P(path.map(([x,y])=>[X(x),Y(y)]),gold,3.8);
          if(t<1)L(69,Y(t),221,Y(t),mint,2,true);
        }
        L(26,24,69,24,dim);R(8,10,49,28,steel,"none",6);W(32,24,F+" V",ink,17);
        for(let i=0;i<3;i++){
          const x=i===1?26:273,base=i?180:80,y=base-s[i]*5,cx=i===1?69:221,cy=i?176:24;
          L(x,base,x,base-60,steel,5);
          for(let m=0;m<7;m++)L(x-7,base-m*10,x+7,base-m*10,dim,2);
          L(x,y,cx,cy,mint,2.5);C(cx,cy,4,mint);
          R(x-17,y-13,34,26,mint,ink,8);W(x,y,s[i],bg,18);
        }
        R(312,6,154,188,bg,steel,14);
        for(const [j,[x,y]] of probes.entries()){
          const c=j===2?gold:ink,name="ABOCD"[j],cy=30+j*35;
          C(X(x),Y(y),12,bg,c,1.5);W(X(x),Y(y),name,c,17);
          W(338,cy,name,c,17);
          W(408,cy,tested&&t>=y?f(x,y)+" V":"—",c,18);
          if(j<4)L(324,cy+18,454,cy+18,steel,1);
        }
      }
    };
  });

  kit.field("lenz","從漏拍的感應脈衝反推磁軌",v=>{
    const width=[2,3,1][v],record=[[-1,-1,2,1,-1,0],[null,1,-1,4,-1,1,-2],[0,null,3,-2,1]][v];
    const pulses=s=>record.map((_,j)=>(s[j-width]||0)-(s[j]||0));
    return {
      prompt:"單匝框寬 "+width+" 格，從左到右每 ms 進一格。每格 10 cm²，朝外為正，軌外無場。復原四格磁場，使感應電壓依序為 "+
        record.map(n=>n==null?"?":sign(n)).join("、")+" mV。",
      hint:"每步電動勢（mV）等於離開框的磁場減去剛進框的磁場（mT）。哪些格會一起進出？回到無場區後，所有脈衝加起來應該是多少？",
      why:"框內磁通量增加時，感應電動勢取負號。若框寬加倍，前緣剛進場的第一個脈衝會跟著加倍嗎？",
      axes:[1,2,3,4].map(i=>({label:"B"+i+" (mT)",choices:series(-2,2),start:2})),
      motion:{ms:3400,labels:["線框準備入場","對照進場與離場","全部移出磁區"]},
      gesture:"點磁格換磁場，或上下拖動磁格。⊙ 朝外，⊗ 朝內。下方白線為紀錄，問號代表漏拍。",
      action:"滑框掃描",
      aim(x,y,s,g){
        if(g.first){
          if(x<142||x>338||y>98)return null;
          g.index=pick((x-171)/46,4);
        }
        if(g.index==null)return null;
        const i=g.index,d=g.y-y;
        return [i,Math.abs(d)<6?(g.values[i]+3)%5:pick(g.values[i]+2+d/16,5)];
      },
      judge(s){
        const e=pulses(s),first=record.findIndex((n,k)=>n!=null&&n!==e[k]);
        return [first<0,e.map(sign).join("、")+" mV。"+
          (first<0?"所有已知脈衝都吻合，整段電壓積分為零。":
          first<width?"最初幾步還沒有磁格離開，檢查進入的符號。":
          first>=4?"最後幾步只有磁格離開，從尾端往回推。":
          "比較同時進出兩格的磁場差，方向相反時可能出現大脈衝。")];
      },
      draw({C,R,L,W,A,steel,dim,blue,red,ink,bg,gold,mint},s,tested,progress=1){
        const e=pulses(s),step=progress*e.length;
        A(20,45,465,45,dim,2);
        if(tested){
          const x=148+(step-width)*46;
          R(x,5,46*width,83,"none",gold,4);
          L(x,94,x+width*46,94,gold,2);
        }else for(const x of [148-width*46,332])R(x,15,46*width,60,"none",x<148?gold:dim,6);
        s.forEach((m,j)=>{
          const x=171+j*46,c=m>0?blue:m<0?red:dim;
          R(x-21,9,42,75,bg,c,6);
          C(x,31,12,bg,c,2);
          if(m>0)C(x,31,4,c);
          if(m<0){L(x-6,25,x+6,37,c,3);L(x+6,25,x-6,37,c,3);}
          W(x,65,sign(m),c,18);
        });
        L(18,144,462,144,steel,1.5);
        const spacing=438/e.length;
        record.forEach((n,i)=>{
          const x=21+(i+.5)*spacing,mark=144-10*n;
          if(tested&&step>i){
            const a=x-spacing/2,b=a+spacing*Math.min(step-i,1),h=144-10*e[i];
            L(a,h,b,h,mint,4);
            if(i)L(a,144-10*e[i-1],a,h,mint,2);
            if(step<=i+1)C(b,h,5,gold,bg,1);
          }
          if(n!=null)L(x-19,mark,x+19,mark,ink,2);
          else if(!tested)W(x,120,"?",gold,18);
        });
      }
    };
  });

  kit.field("ampere-force","折一條穿越磁界的導線",v=>{
    const A=[.5,.5,-.5][v],B=[-.5,-1,1][v];
    function bend([x,y,I]){
      const X=10*I*y*(A-B),Y=-10*I*(A*x+B*(12-x));
      return {X,Y,length:Math.hypot(x,y)+Math.hypot(12-x,y)};
    }
    return {
      prompt:"兩端同高相距 12 cm，折點與垂直分界連動。左右磁場 "+sign(A)+"、"+sign(B)+
        " T，朝外為正。2 A 通電，"+["合力向右 40、向上 60 mN。","合力向左 90、向上 30 mN，線長 ≤13.5 cm。",
        "合力只向右且至少 85 mN，線長 ≤14 cm。"][v],
      hint:"依電流方向取每段位移 (dx,dy) cm。B 朝外為正，每段磁力是 20B(dy,−dx) mN。先看兩段垂直分量如何分配。",
      why:"同一均勻磁場中，總磁力只看兩端位移。這裡折點為什麼能改變合力？若整條導線都浸在同一磁場，還能得到水平合力嗎？",
      axes:[{label:"分界 x（cm）",choices:series(1,11),rail:true,start:5},
        {label:"折點 y（cm）",choices:series(-4,4),rail:true,start:4},
        {label:"電流方向",choices:[[2,"左 → 右"],[-2,"右 → 左"]]}],
      motion:{ms:2750,labels:["先分兩段導線","畫左段受力","接右段求合力"]},
      gesture:"抓金珠折導線，每格 1 cm。沿分界線拉銀夾只改左右跨度，右下角反接。測後藍、紅箭頭依序為左、右段受力，綠箭頭為合力。",
      action:"通電量力",
      aim(x,y,[a,b,I],g){
        if(g.first){
          if(y>149&&x>=291&&x<=455)return [2,I>0?1:0];
          const u=32+18*a,h=100-18*b;
          if(Math.hypot(x-u,y-h)<=26)g.joint=true;
          else if(Math.abs(x-u)<=21&&y>=7&&y<=193)g.edge=true;
          else return null;
        }
        const dx=(x-g.x)/18,dy=(g.y-y)/18;
        const horizontal=[0,pick(g.values[0]-1+dx,11)];
        if(g.edge)return horizontal;
        if(g.joint)return [horizontal,[1,pick(g.values[1]+4+dy,9)]];
        return null;
      },
      judge(s){
        const {X,Y,length}=bend(s),ok=[X===40&&Y===60,X===-90&&Y===30&&length<=13.5,
          X>=85&&Y===0&&length<=14][v];
        return [ok,"F = ("+sign(X)+", "+sign(Y)+") mN · L = "+fmt(length)+" cm。"+
          (ok?"左右兩段磁力正好合成所需向量。":length>[99,13.5,14][v]?"線長超額，試著減小折點高度差或改變分界位置。":
          Y!==[60,30,0][v]?"左右移動分界，先調好垂直分力。":"垂直分力吻合。只改折點高度就能改變水平分力。")];
      },
      draw({P,A:arrow,L,C,W,R,mint,red,blue,bg,steel,dim,ink,gold},s,tested,progress=1){
        const [a,b,I]=s,{X,Y,length}=bend(s),x=32+18*a,y=100-18*b;
        R(23,19,x-23,162,A>0?"#17374b":"#452b3c","none",0);
        R(x,19,257-x,162,B>0?"#17374b":"#452b3c","none",0);
        for(let i=0;i<=12;i++)for(let j=-4;j<=4;j++){
          const u=32+18*i,z=100+18*j;
          if(i===a)continue;
          if((i<a?A:B)>0)C(u,z,2,blue);
          else{L(u-2,z-2,u+2,z+2,red,1.4);L(u+2,z-2,u-2,z+2,red,1.4);}
        }
        L(x,11,x,189,dim,2,true);
        for(const [u,w] of [[32,I>0],[248,I<0]]){
          L(u,100,x,y,gold,4);C(u,100,6,ink,bg,1);
          const p=t=>[u+(x-u)*t,100+(y-100)*t];
          arrow(...p(w?.2:.8),...p(w?.7:.3),ink,2);
        }
        const h=b>=0?174:26;
        R(x-14,h-7,28,14,dim,bg,4);
        for(const d of [-3,3])L(x+d,h-4,x+d,h+4,bg,1.5);
        C(x,y,10,gold,bg,2);C(x,y,3,bg);
        L(292,63,454,63,steel,2);L(373,8,373,117,steel,2);
        if(tested){
          const scale=v?2.5:4.5;
          const x1=373+scale*I*A*b,y1=63+scale*I*A*a;
          const x2=373+scale*X/10,y2=63-scale*Y/10,h=Math.min(progress*2,1);
          const vector=(cx,cy,dx,dy,c)=>{
            // Translate both magnetic force vectors back to the wires.
            // Both views use the same length scale and sign convention.
            arrow(cx,cy,cx+dx,cy+dy,bg,5.6);
            arrow(cx,cy,cx+dx,cy+dy,c,3.6);
          };
          vector((32+x)/2,(100+y)/2,(x1-373)*h,(y1-63)*h,blue);
          arrow(373,63,373+(x1-373)*h,63+(y1-63)*h,blue,3);
          if(progress>.5){
            const k=clip((progress-.5)/.34,0,1);
            vector((248+x)/2,(100+y)/2,(x2-x1)*k,(y2-y1)*k,red);
            arrow(x1,y1,x1+(x2-x1)*k,y1+(y2-y1)*k,red,3);
          }
          if(progress>.84){
            const m=(progress-.84)/.16;
            arrow(373,63,373+scale*X*m/10,63-scale*Y*m/10,mint,3.2);
            C(373+scale*X*m/10,63-scale*Y*m/10,3.7,mint);
          }
        }
        C(373,63,3,ink);
        const done=tested&&progress>=1;
        W(373,134,done?"("+sign(X)+", "+sign(Y)+") mN":"L = "+fmt(length)+" cm",done?mint:dim,17);
        R(300,151,146,40,bg,gold,8);W(373,171,I>0?"2 A →":"← 2 A",gold,18);
      }
    };
  });

  kit.field("tangent-galvanometer","校準磁針背面的小鏡",v=>{
    const pair=[[1.62,-1.62],[1.9,-1.18],[.7,-2.15]][v];
    const angles=([d,c,b])=>[Math.atan((c+b)/60),Math.atan((b-c)/60)];
    const marks=s=>angles(s).map(a=>s[0]*Math.tan(2*a));
    return {
      prompt:"正北地磁 60 μT。東向場為偏磁加 ± 線圈場。針偏 θ，鏡面反光偏 2θ。屏上讀值朝南為正。讓正反通電光點讀值依序 "+
        pair.join("、")+" cm，各 ±0.02 cm。",
      hint:"tan θ = 東向場合量 / 60，光點讀值等於屏距乘 tan(2θ)。先試著左右反轉線圈場，兩束不對稱時該調哪個量？",
      why:"即使針偏與電流不成正比，小鏡仍能把很小的轉角變成明顯位移。若只記兩光點間距，能分辨偏磁向東或向西嗎？",
      axes:[{label:"屏距（cm）",choices:series(3,10),rail:true,start:3},
        {label:"線圈場（μT）",choices:[3,6,9]},{label:"東向偏磁（μT）",choices:series(-3,3),rail:true,start:3}],
      motion:{ms:3350,labels:["線圈未通電","量正向反光點","反向再看偏移"]},
      gesture:"左右拖白屏，點右上線圈換場強，在右下磁鐵左右拖動調偏磁。藍為正接，紅為反接。",
      action:"雙向反射",
      aim(x,y,[d,c],g){
        if(g.first)g.part=x<292?0:y<100?1:2;
        if(g.part===0)return [0,pick((x-78)/19-3,8)];
        if(g.part===1)return g.first?[1,(c/3)%3]:null;
        return [2,pick((x-385)/21+3,7)];
      },
      judge(s){
        const m=marks(s),ok=m.every((u,k)=>Math.abs(u-pair[k])<=.02);
        const high=m[0]+m[1]-pair[0]-pair[1];
        return [ok,"h₊ / h₋ = "+m.map(n=>n.toFixed(3)).join(" / ")+" cm。"+
          (ok?"兩束反射光都命中。":Math.abs(high)>.07?
          (high>0?"兩點中線太高，減少東向偏磁。":"兩點中線太低，增加東向偏磁。"):
          "比較兩束間距。移遠屏幕會讓兩點分得更開，也能加大線圈場。")];
      },
      draw({C,L,A,W,R,P,blue,gold,red,ink,bg,dim,steel,mint},s,tested,progress=1){
        const [d,c,b]=s,X=78+19*d,theta=angles(s);
        C(78,100,47,bg,steel,3);
        L(78,53,78,147,dim,1,true);L(78,100,277,100,steel,1.5,true);
        W(78,29,"N",ink,18);W(78,175,d+" cm",dim,18);
        // Viewed from above, an eastward needle rotation is clockwise.
        // The beam returning to the east rotates clockwise by twice that angle.
        L(X,12,X,188,ink,4);
        W(X+15,24,"−",ink,18);W(X+15,176,"+",ink,18);
        if(!tested){
          const a=Math.atan(b/60);
          A(78,100,78+38*Math.sin(a),100-38*Math.cos(a),ink,3);
        }
        [blue,red].forEach((color,k)=>{
          const a=theta[k],x=78+38*Math.sin(a),y=100-38*Math.cos(a);
          if(tested&&progress>=(k+1)/2)A(78,100,x,y,color,2.5);
          L(X-8,100+19*pair[k],X+8,100+19*pair[k],gold,2);
          if(tested&&progress>=(k+1)/2){
            const mark=100+19*marks(s)[k];
            L(78,100,X,mark,color,2);C(X,mark,5,color,bg,1);
          }
        });
        if(tested&&progress<1){
          const factor=progress<.5?2*progress:3-4*progress;
          const a=Math.atan((b+c*factor)/60),y=100+19*d*Math.tan(2*a);
          A(78,100,78+38*Math.sin(a),100-38*Math.cos(a),ink,3);
          L(78,100,X,y,ink,2);C(X,y,5,ink,bg,1);
        }
        C(78,100,6,mint,bg,1);
        R(300,12,169,77,bg,gold,9);
        for(let i=0;i<2*c;i++)P(dots(12,t=>[329+6*i+8*Math.cos(2*pi*t),37+13*Math.sin(2*pi*t)]),gold,2);
        W(385,69,(tested?sign(c*(progress<.5?2*progress:3-4*progress)):"±"+c)+" μT",gold,18);
        R(300,105,169,83,bg,steel,9);
        for(let i=-3;i<=3;i++)C(385+21*i,132,3,dim);
        R(370+21*b,120,15,24,blue,"none",0);R(385+21*b,120,15,24,red,"none",0);
        W(385,165,sign(b)+" μT",mint,18);
      }
    };
  });

  kit.field("solenoid-field","同軸雙繞組的匝數帳",v=>{
    function winding([a,b,s]){
      const I=6/(a+2*b),field=t=>.2*pi*I*(a+t*b);
      return {I,B:field(s),after:field(-s),P:I*6};
    }
    return {
      prompt:"兩長螺線管同軸各長 20 cm，串接 6 V。每百匝內 1 Ω、外 2 Ω。"+
        ["場 2.36 ± 0.01 mT，發熱 ≤3 W。","抵銷 +0.94 mT 背景至 ±0.01 mT，總匝數 ≤800。",
          "反接外層前後各 1.51、3.02 mT（±0.01），發熱 ≤4 W。"][v],
      hint:"內層場為正。內外分別繞 a、b 百匝，串聯電流為 6/(a+2b) A。理想長管合場約 0.2πI(a±b) mT，反繞不會抵銷電阻。",
      why:"保持匝數比不變，同時增加兩層匝數會讓電流減少。若改用定電流電源，合場和熱功率還會維持原來的關係嗎？",
      axes:[{label:"內層（百匝）",choices:series(1,6)},{label:"外層（百匝）",choices:series(1,6)},
        {label:"外層繞向",choices:[[1,"同向"],[-1,"反向"]]}],
      motion:{ms:3200,labels:v===2?["核對串聯電流","量原繞向的合場","反接外層再比較"]:["核對串聯電流","量內層磁場","向量相加求合場"]},
      gesture:"兩管拆開顯示。沿上、下管左右拖動改匝數，點右下角換外層繞向。試驗時套在一起。",
      action:"合管通電",
      aim(x,y,[a,b,s],g){
        if(g.first)g.part=x>304?2:y<100?0:1;
        if(g.part===2)return g.first&&y>118?[2,s>0?1:0]:null;
        return [g.part,pick((x-46)/45,6)];
      },
      judge(s){
        const {I,B,after,P}=winding(s),sum=(s[0]+s[1])*100;
        const meet=[Math.abs(B-2.36)<=.01,Math.abs(B+.94)<=.01,Math.abs(B-1.51)<=.01&&Math.abs(after-3.02)<=.01][v];
        const ok=meet&&[P<=3,sum<=800,P<=4][v];
        return [ok,"B = "+fmt(B)+(v===2?" / "+fmt(after):"")+" mT · I = "+fmt(I)+" A · P = "+fmt(P)+" W。"+
          (ok?"磁場和用線條件都符合。":meet?"匝數比例正確，等比例調整兩層。":
          v===1&&B>=0?"合場要朝負向，外層須反繞並壓過內層。":
          v===2&&B>=after?"反接前場比較小，先讓兩層互相抵銷。":"比較增加內層和增加外層時，磁場與總電阻的變化。")];
      },
      draw({R,P,C,L,A,W,blue,gold,mint,ink,dim,bg,steel},s,tested,progress=1){
        const {B,after,P:loss,I}=winding(s);
        const reverse=tested&&v===2&&progress>.5;
        const phase=tested?Math.min(1,progress*(v===2?2:1)):1,polarity=s[2]*(reverse?-1:1);
        [0,1].forEach(k=>{
          const n=s[k],c=k?gold:blue,y=k?144:55,r=k?27:20,sign=k?polarity:1;
          R(26,y-r,252,r*2,"#1a3348",steel,14);
          const pitch=Math.min(7,24/n),turn=k?s[2]:1;
          P(dots(n*60,t=>[29+247*t-turn*pitch*Math.sin(6*pi*n*t),y+r*Math.cos(6*pi*n*t)]),c,2.5);
          R(105,y-14,98,28,bg,steel,5);W(154,y,"N = "+(100*n),c,18);
          const amount=.2*pi*I*n,part=reverse?(k?2*progress-1:1):clip(phase*2-k,0,1);
          const dx=tested?18*amount*part:21;
          A(154-dx*sign,y+r+10,154+dx*sign,y+r+10,c,2.5);
        });
        R(305,11,163,103,bg,steel,8);
        W(386,31,"B (mT)",mint,17);
        W(386,59,tested&&phase>=1?fmt(B)+(v===2&&progress===1?" / "+fmt(after):""):"?",ink,17);
        if(tested){
          const left=.2*pi*I*s[0]*Math.min(2*phase,1);
          const right=.2*pi*I*s[1]*polarity*(reverse?2*progress-1:Math.max(0,2*phase-1));
          A(154,101,154+36*(left+right),101,mint,3);
          C(154,101,3,ink);
        }
        W(386,91,tested?fmt(loss)+" W":"P ?",dim,17);
        R(305,131,163,52,bg,gold,9);
        W(386,157,polarity>0?"→  →":"→  ←",gold,25);
      }
    };
  });

  kit.field("halflife","辨認混樣造成的定年偏差",v=>{
    const goal=[[40,32.5],[34.375,4.375],[27.5,7.5]][v];
    const layer=j=>[24+32*j,144-112*2**(-j)];
    const rack=(j,r)=>[357+r*Math.sin(j*pi/10),100-r*Math.cos(j*pi/10)];
    function blend([age,pct]){
      const old=100*2**(-age),f=pct/100,g=v===0?f/2:f;
      return [old*(1-f)+(v===2?50:100)*f,old*(1-g)+(v===0?100:0)*g];
    }
    return {
      prompt:"同齡樣本初始比活度 100，半衰期千年。"+["甲混入新料，乙混入質量比減半的新料。",
        "甲混入新料，乙等比例混入無活度料。","甲混入比活度 50 的料，乙等比例混入無活度料。"][v]+
        "現讀 "+goal.join("、")+"。復原原料年齡及甲的混入質量比。",
      hint:"比活度是每單位質量的活度。若混入物占最終質量的 f，原料占 1−f。先比較兩份的差，再回推沒混入前的比活度。",
      why:"少量新料可能讓久遠的樣本顯得年輕許多。若只有甲，怎樣的兩組混入比例與年齡可能得到接近的讀值？",
      axes:[{label:"年齡（千年）",choices:series(0,6),rail:true,start:1},
        {label:"甲混入量（%）",choices:series(0,60,10),rail:true}],
      motion:{ms:3600,labels:["同齡原料出發","按半衰期衰減","加入外料後重算"]},
      gesture:"在左圖選過了幾個半衰期。沿右盤金弧轉動外圈 A，以等質量換入外料，內圈 B 會連動。每格占 5%，斜線代表無活度。",
      action:"測比活度",
      aim(x,y,s,g){
        if(g.first){
          const radial=Math.hypot(x-357,y-100);
          if(x>=6&&x<236&&y>=layer(pick((x-24)/32,7))[1]-22&&y<=194)g.age=true;
          else if(radial>=57&&radial<=112)g.mix=true;
          else return null;
        }
        if(g.age)return [0,pick((x-24)/32,7)];
        if(!g.mix||Math.hypot(x-357,y-100)<35)return null;
        // Snap to the nearest stop on the 216° arc, including both ends.
        const d=series(0,6).map(i=>{const [a,b]=rack(2*i,84);return Math.hypot(x-a,y-b);});
        const j=d.indexOf(Math.min(...d));
        if(g.first&&d[j]>40)return null;
        return [1,j];
      },
      judge(s){
        const m=blend(s),ok=m.every((u,k)=>Math.abs(u-goal[k])<1e-8);
        return [ok,"A/B ≈ "+m.map(u=>Number(u.toFixed(6))).join(" / ")+"。"+
          (ok?"同一個原料年齡解釋了兩份讀值。":v===0?"把乙與甲的差再從乙扣一次，能得到原料現在的比活度。":
          Math.abs(m[0]-m[1]-goal[0]+goal[1])<1e-8?"讀值差已吻合。改變年代，讓兩份數值一起移動。":
          "兩份保留相同質量比的原料，讀值差只來自混入物。")];
      },
      draw({R,W,C,L,P,gold,blue,dim,mint,steel,bg,ink,violet},s,tested,progress=1){
        const [age,pct]=s,years=age*(tested?Math.min(1,progress*2):1);
        const fraction=tested?clip(progress*2-1,0,1):1,measured=blend([years,pct*fraction]);
        // Horizontal position denotes time. Height and area refer to
        // different quantities: specific activity and mass fraction.
        L(10,144,230,144,steel,2);
        for(let j=0;j<=6;j++){
          const [x,y]=layer(j),c=j===age?gold:dim;
          R(x-9,y,18,144-y,"#1b4972","none",1);
          if(j===age)L(x,y,x,153,gold,2,true);
          R(x-13,157,26,32,j===age?"#573c1d":bg,c,5);
          W(x,173,j,j===age?gold:ink,17);
        }
        P(dots(60,t=>layer(t*6)),blue,2.4);
        for(let j=0;j<=6;j++)C(...layer(j),4,blue,bg,1);
        C(...layer(years),8,gold,bg,2);
        W(149,19,"100 ÷ "+2**age,blue,18);
        R(89,37,146,65,"#102236",steel,7);
        for(let i=0;i<2;i++){
          const y=55+28*i,c=i?(v===0?gold:dim):v===2?violet:gold;
          W(108,y,"AB"[i],c,18);
          W(177,y,tested?(progress===1?Number(measured[i].toFixed(6)):fmt(measured[i])):"?",mint,18);
        }
        for(let i=0;i<2;i++){
          const r=i?51:70,n=(i&&v===0?1:2)*pct/10*fraction;
          const c=i?(v===0?gold:dim):v===2?violet:gold;
          for(let j=0;j<20;j++){
            const f=clip(n-j,0,1),a=j+.045,b=j+.955;
            const slice=(u,v,color)=>P([rack(u,r),rack(v,r),rack(v,r+16),rack(u,r+16)],color,.7,color,true);
            if(f<1)slice(a+f*(b-a),b,blue);
            if(f>0){
              slice(a,a+f*(b-a),c);
              if(i&&v!==0&&f>.6)L(...rack(a,r+2),...rack(a+f*(b-a),r+14),bg,2.2);
            }
          }
          W(357,87+26*i,"AB"[i]+" "+fmt(n*5)+"%",c,17);
        }
        P(dots(54,t=>rack(t*12,92)),gold,2.2);
        for(let j=0;j<=6;j++)C(...rack(2*j,92),3,gold,bg,1);
        const j=pct/5;
        L(...rack(j,69),...rack(j,92),ink,3);
        C(...rack(j,87),8,gold,bg,2);
      }
    };
  });

  kit.field("cathode-ray-em","讓電子螺旋穿過兩個標靶",v=>{
    // Looking back towards the gun, horizontal right is -z, up is +y.
    // For q = -e a forward field increases the angle in this projection.
    const distances=[[.8,1.6],[4/3,2],[1,3]][v],targets=[[[-.69,-.4],[0,0]],[[0,0],[.64,.17]],[[1.14,-.47],[.47,.2]]][v];
    const fields=[...series(-2,-.5,.25),...series(.5,2,.25)];
    const hit=([a,B],x)=>{
      const p=a*pi/180,u=p+B*x*pi;
      return [(.5/B)*(Math.sin(u)-Math.sin(p)),(.5/B)*(Math.cos(p)-Math.cos(u))];
    };
    const gaps=s=>distances.map((x,i)=>{
      const d=Math.hypot(...hit(s,x).map((c,j)=>c-targets[i][j]));
      return d<1e-10?0:d;
    });
    const distance=d=>String(Math.round(1000*d)/1000);
    const wire=i=>26+31*i+(i>=7?25:0);
    const name=["0.8π","4π/3","π"][v],far=["1.6π","2π","3π"][v];
    return {
      prompt:"電子比荷大小 1.76×10¹¹ C/kg，軸向、橫向速率各為 1.76×10⁶、0.88×10⁶ m/s。"+
        ["先偏向左下，再回軸心。","先回軸心，再偏向右上。","兩次都偏軸，留意旋向。"][v]+"兩處離靶心各 ≤0.12 cm。",
      hint:"從屏幕回看電子槍。B 用 mT，沿軸每前進 1 cm，投影速度轉 B 弧度，正值逆時針。投影半徑為 0.5/|B| cm。"+
        ["走完整圈就回到軸心。投影繞到半圈時，位移和橫向初速垂直。","先讓前一處剛好回到軸心。再想後面多走的距離占一圈多少。","先用磁場調整兩點離軸的距離。改變發射方向只會轉動整條投影。"][v],
      why:"磁力只轉動橫向速度，軸向速度保持不變。若把磁場反向，再轉動電子槍，什麼情況下兩個標靶都還能命中？",
      axes:[{label:"橫向初速方向（°）",choices:series(0,345,15),rail:true},
        {label:"軸向磁場 B（mT）",choices:fields,start:9,rail:true}],
      motion:{ms:3300,mid:distances[0]/distances[1],labels:["電子從軸心出發","讀取前屏位置","比較後屏落點"]},
      gesture:"轉左側初速箭頭，移動下排磁場接頭。從出口看向槍口，右為 0°，向上 90°。標靶旁顯示與靶心的距離。",
      action:"沿軸追蹤",
      aim(x,y,s,g){
        if(g.first){
          if(y>=153)g.lead=true;
          else if(Math.hypot(x-66,y-81)<=69)g.lead=false;
          else return null;
        }
        if(g.lead)return [1,pick((x-26-(x>=240?25:0))/31,14)];
        if(g.lead!==false)return null;
        return [0,(24+Math.round(Math.atan2(81-y,x-66)*12/pi))%24];
      },
      judge(s){
        const [a,b]=gaps(s),first=a<=.12,second=b<=.12,ok=first&&second;
        return [ok,"距 A、B 靶心各 "+distance(a)+"、"+distance(b)+" cm。"+
          (ok?"兩個截面都命中。":v<2&&(v===0?!second:!first)?"軸心這一點還有偏移。比較飛行時間和繞行週期。":
            v<2?"已回到軸心。轉動初速箭頭時，另一點沿什麼軌跡移動？":
            first||second?"只命中一處。比較兩點從軸心看出去的夾角。":"先比較離軸距離。轉動初速箭頭能改變方向，卻無法改變這個距離。")];
      },
      draw({L,A,C,P,W,steel,dim,mint,gold,ink,blue,red,bg},s,tested,t=1){
        const [a,B]=s,X=[221,389],x=t*distances[1],r=pi*a/180;
        C(66,81,51,bg,steel,3);
        for(let j=0;j<24;j++)C(66+49*Math.cos(j*pi/12),81-49*Math.sin(j*pi/12),j%6?1.7:3,dim);
        A(66,81,66+43*Math.cos(r),81-43*Math.sin(r),mint,4);C(66,81,5,mint);
        W(66,16,a+"°",mint,18);W(66,144,sign(B)+" mT",ink,17);
        const d=gaps(s);
        for(const [i,u] of X.entries()){
          const pt=([a,b])=>[u+25*a,82-25*b];
          C(u,82,55,bg,dim,1.5);C(u,82,25,"none",steel,1.5);
          L(u-54,82,u+54,82,steel,1);L(u,28,u,136,steel,1);
          const [cx,cy]=pt(targets[i]);
          const from=i?distances[0]:0,end=Math.min(distances[i],x),done=x+1e-8>=distances[i];
          if(tested&&end>=from){
            P(dots(96,p=>pt(hit(s,from+p*(end-from)))),i?blue:mint,2);
            C(...pt(hit(s,end)),3.5,done?ink:mint,bg,1);
          }
          C(cx,cy,3,"none",gold,2);
          for(const z of [-1,1])L(cx+z*6,cy,cx+z*11,cy,gold,2);
          W(u,15,(i?"B · "+far:"A · "+name)+" cm",ink,17);
          W(u,151,tested&&done?distance(d[i])+" cm":"—",gold,17);
        }
        fields.forEach((q,i)=>{
          const c=q>0?red:blue,x=wire(i);
          C(x,180,q===B?12:8,q===B?c:bg,c,2);
          L(x-4,180,x+4,180,q===B?bg:c,2);if(q>0)L(x,176,x,184,q===B?bg:c,2);
        });
      }
    };
  });

  kit.field("capacitor","拔掉電源後抽換介質",v=>{
    function slide([a,b]){
      const Ci=10+5*a,Cf=10+5*b,Q=12*Ci,U=Q/Cf;
      return {Q,U,E:Q*U/2};
    }
    return {
      prompt:"平板電容充空氣時 10 μF，填滿 40 μF，每格等面積。先接 12 V，再斷開移動介質。"+
        ["最後 8 V，儲能 ≥900 μJ。","最後 24 V，一板電量大小 360 μC。",
          "最後電壓 ≤9 V，儲能等於充空氣接 12 V 時。"][v],
      hint:"插入部分和空氣部分並聯，每多一格增加 5 μF。斷開後 Q = CV 固定，再用 QV/2 算最後能量。",
      why:"拔掉電源後抽出介質，電場能量可能增大。沒有電池供電，增加的能量從哪裡來？",
      axes:["斷開前（格）","斷開後（格）"].map(label=>({label,choices:series(0,6),rail:true,start:3})),
      motion:{ms:2900,mid:0.3,labels:["接電源充電","拔下接點鎖住電荷","移介質再比電壓"]},
      gesture:"上軌選接電時的位置，再向下拖入板間，把紫片推到終點。也能單獨拖紫片。金色虛線記著斷電位置，白點代表極板上的自由電荷。",
      action:"斷電移片",
      aim(x,y,[a,b],g){
        const cell=u=>pick((u-174)/28,7);
        if(g.first){
          if(x>=153&&x<=363&&y>12&&y<62)g.collar=true;
          else if(x>=174+28*b-172&&x<=363&&y>=65&&y<=149){
            // Grabbing the body of the slab preserves the finger offset.
            g.offset=x<=174+28*b+12?x-174-28*b:0;
          }else return null;
        }
        if(g.collar){
          // In a single stroke the starting notch records the charge.
          // A diagonal pull must not advance that notch just because a
          // device sends more pointer events near the top. Only deliberate
          // travel along the rail changes the charging position.
          const dy=Math.abs(y-g.y);
          if(g.first||!g.released&&dy<11&&dy*4<=Math.abs(x-g.x))g.capture=cell(x);
          if(y>=77)g.released=true;
          return g.released?[[0,g.capture],[1,cell(x)]]:[0,g.capture];
        }
        return g.offset==null?null:[1,cell(x-g.offset)];
      },
      judge(s){
        const {Q,U,E}=slide(s),ok=[U===8&&E>=900,U===24&&Q===360,U<=9&&E===720][v];
        return [ok,"Q = "+Q+" μC · V = "+fmt(U)+" V · E = "+fmt(E)+" μJ。"+
          (ok?"斷開後電量保持，末態達標。":v===1&&Q!==360?"只移上軌的金扣，先讓斷電時的電量符合。":
          v!==1&&U>=12?"要讓電壓下降，斷電後必須增加電容。":
          v===2?"比較 QV 和充空氣接電時的值，讓電量增幅補回電壓降幅。":
          "把斷開前後的電容比調到目標電壓比，再檢查儲能。")];
      },
      draw({R,L,C,W,A,P,violet,mint,steel,blue,red,dim,ink,bg,gold},s,tested,progress=1){
        const [a,b]=s,h=tested?clip((progress-.3)/.7,0,1):1,n=a+(b-a)*h;
        const {U,Q,E}=slide([a,n]),x=174,w=28,top=x+a*w,edge=x+n*w;
        W(80,22,"C₁ "+(10+a*5)+" μF",gold,18);
        W(80,48,"Q "+(tested?Q:"?")+" μC",ink,17);
        L(x,38,x+6*w,38,steel,6);
        for(let j=0;j<=6;j++)C(x+j*w,38,5,dim,bg,1);
        R(top-10,24,20,27,gold,bg,4);
        for(const u of [-3,3])L(top+u,30,top+u,44,bg,1.5);
        // One slab, one capacitor. The exposed part has exactly the
        // missing width, so a full stroke never changes its total length.
        R(x,69,w*6,64,"#122a42",steel,2);
        R(edge-168,73,168,56,"#463561",violet,3);
        for(let j=1;j<6;j++)L(edge-j*w,76,edge-j*w,126,violet,1.4);
        for(let j=1;j<6;j++)if(x+w*j>edge)L(x+w*j,76,x+w*j,126,steel,1.5,true);
        for(const y of [68,134])R(x-6,y-5,180,10,y===68?red:blue,"none",3);
        // Free surface charge density is four times greater over the dielectric.
        for(let j=0;j<2+a;j++){
          const p=(6+3*n)*(j+.5)/(2+a),u=x+w*(p<4*n?p/4:p-3*n);
          for(const y of [68,134])C(u,y,3.4,ink,bg,1);
        }
        L(top,51,top,146,gold,2.2,true);
        L(edge,76,edge,126,mint,4);
        R(edge-9,86,18,30,mint,bg,5);
        for(const u of [-3,3])L(edge+u,94,edge+u,108,bg,1.5);
        const k=edge-135;
        for(const d of [-1,1])A(k,101,k+21*d,101,ink,2.4);
        const angle=(tested?Math.min(1,progress/.3):1)*pi/3;
        for(const y of [68,134]){
          L(348,y,355,y,dim,2);L(383,y,397,y,dim,2);
          L(355,y,355+28*Math.cos(angle),y+(y>90?1:-1)*28*Math.sin(angle),gold,3);
          for(const u of [355,383])C(u,y,3.6,gold,bg,1);
        }
        R(397,37,62,121,bg,steel,9);
        if(tested)R(418,148-2.1*U,20,2.1*U,mint,"none",2);
        for(let j=0;j<=4;j++){
          const y=148-25.2*j;
          L(404,y,j===1?452:415,y,j===1?gold:dim,2);
        }
        W(425,18,(tested?fmt(U):"?")+" V",mint,18);
        W(81,174,"C₂ "+fmt(10+5*n)+" μF",mint,18);
        W(252,174,"E "+(tested?fmt(E):"?")+" μJ",ink,18);
        W(427,179,"12 V",gold,17);
      }
    };
  });

  kit.field("meter-loading","讓探棒讀準脈衝的前緣和平台",v=>{
    const E=[10,-12,8][v],caps=[[40],[72],[54,66]][v];
    const target=[2,-1.2,2][v],limit=[.04,.05,.2][v];
    const taps=series(v===2?8:2,24,2),trim=i=>pi*(1.25-1.5*i/(taps.length-1));
    const tip=(r,a)=>[102+r*Math.cos(a),127-r*Math.sin(a)];
    // One compensated passive probe. At the leading edge the two capacitors
    // share charge. In steady state only the two resistors draw current.
    function sample([r,c]){
      const dc=E/(r+1),amps=Math.abs(dc);
      const channels=caps.map(cap=>{
        const edge=E*c/(c+cap),tau=(c+cap)*r/(r+1);
        return {edge,read:us=>dc+(edge-dc)*Math.exp(-us/tau)};
      });
      return {dc,amps,channels};
    }
    return {
      prompt:"理想輸入從 0 跳到 "+E+" V。探棒的 R、C 並聯，再串接 1 MΩ 與 "+caps.join(" 或 ")+" pF 並聯的表頭。"+
        ["從跳變瞬間到穩態都要讀到 2 ± 0.04 V。","全程須在 −1.2 ± 0.05 V 內，穩態取電 ≤1.2 μA。","同一設定分別接兩個表頭，全程都要在 2 ± 0.2 V 內。"][v],
      hint:"先看穩態的電阻分壓。再看前緣，串聯電容的電量相等，電容越小分到的電壓越大。波形只會從起點單調趨近平台。",
      why:"探棒與表頭的 RC 乘積相等時，電容分壓和電阻分壓相同。若換成電容較大的訊號線而沒有重調，前緣會凸起還是下陷？",
      axes:[{label:"探棒 R（MΩ）",choices:series(1,10),rail:true,start:1},
        {label:"微調 C（pF）",choices:taps,rail:true,start:taps.indexOf(14)}],
      motion:{ms:3300,labels:["跳變瞬間的分壓","觀察回復曲線","對照穩態值"]},
      gesture:"沿探棒拉藍接環選電阻，繞金色螺絲轉動調整電容。金帶是容許範圍，下排依序是前緣、穩態電壓和穩態電流大小。",
      action:"試接探棒",
      aim(x,y,s,g){
        if(g.first){
          if(x<=203&&y<=65)g.part=0;
          else if(Math.hypot(x-102,y-127)<=72&&y>=70)g.part=1;
        }
        if(g.part===0)return [0,pick((x-21)/18,10)];
        if(g.part!==1||Math.hypot(x-102,y-127)<9)return null;
        let a=Math.atan2(127-y,x-102);
        if(a<-.5*pi)a+=2*pi;
        return [1,pick((1.25-a/pi)*(taps.length-1)/1.5,taps.length)];
      },
      judge(s){
        const {dc,amps,channels}=sample(s),edges=channels.map(row=>row.edge);
        const inside=x=>Math.abs(x-target)<=limit+1e-9;
        const stable=inside(dc)&&(v!==1||amps<=1.2+1e-9),ok=stable&&edges.every(inside);
        return [ok,"前緣 "+edges.map(x=>fmt(x)).join(" / ")+" V，穩態 "+fmt(dc)+" V、"+fmt(amps)+" μA。"+
          (ok?"從前緣到平台都在容許帶內。":!stable?"先讓穩態符合條件。電容充電完畢後，哪個元件還在分壓？":
          "平台合格了。前緣的電壓大小比目標大就減少探棒電容，比目標小就增加。")];
      },
      draw({L,C,R,P,W,steel,bg,blue,mint,gold,dim,ink,violet},s,tested,t=1){
        const [r,c]=s,{dc,amps,channels}=sample(s),x=21+18*(r-1);
        W(102,16,r+" MΩ",blue,18);
        L(6,45,197,45,dim,4);
        R(15,32,174,25,bg,steel,8);
        P(series(0,36).map(j=>[21+4.5*j,45+(j%2?6:-6)]),dim,1.8);
        for(let j=0;j<10;j++)C(21+18*j,45,3,j<r?blue:steel);
        R(x-7,29,14,32,blue,bg,4);
        L(x-3,34,x-3,56,bg,2);L(x+3,34,x+3,56,bg,2);
        const a=trim(taps.indexOf(c));
        P(dots(60,t=>tip(48,trim(t*(taps.length-1)))),steel,4);
        for(let i=0;i<taps.length;i++)L(...tip(43,trim(i)),...tip(53,trim(i)),dim,2);
        C(102,127,30,bg,gold,3);
        L(...tip(-21,a),...tip(21,a),gold,6);
        L(...tip(30,a),...tip(47,a),gold,4);C(...tip(49,a),6,gold,bg,1.5);
        W(102,183,c+" pF",gold,18);
        // One fixed vertical range per fixture. Varying C changes the
        // leading edge, never the scale. The DC value is an asymptote.
        const y=u=>(E>0?119:15)-202*u/Math.abs(E),X=t=>233+221*t;
        R(211,6,257,124,bg,steel,7);
        for(let i=0;i<=6;i++)L(X(i/6),10,X(i/6),126,steel,1,true);
        for(let i=0;i<=5;i++)L(216,y(E*i/10),463,y(E*i/10),steel,1);
        R(215,y(target+limit),249,Math.abs(y(2*limit)-y(0)),"#745c2e",gold,0);
        L(216,y(0),232,y(0),ink,3);
        W(226,144,"0",dim,17);W(418,144,"300 μs",dim,17);
        const both=channels.length===2;
        if(tested){
          L(233,y(dc),461,y(dc),ink,1.4,true);
          channels.forEach(({edge,read},i)=>{
            const color=i?violet:mint;
            P([[233,y(0)],...dots(96,u=>[X(t*u),y(read(300*t*u))])],color,2.7);
            C(233,y(edge),4.5,color,bg,1);C(X(t),y(read(300*t)),4,color,bg,1);
          });
        }
        W(241,165,"0⁺ (V)",dim,17);W(349,165,"∞ (V)",dim,17);W(435,165,"I (μA)",dim,17);
        channels.forEach(({edge},i)=>W(241+(both?(i?36:-36):0),186,tested?edge.toFixed(2):"—",i?violet:mint,17));
        W(349,186,tested?dc.toFixed(2):"—",ink,17);W(435,186,tested?amps.toFixed(2):"—",ink,17);
      }
    };
  });

  kit.field("rc-timer","讓雙門檻閃燈自己換路",v=>{
    function cycle([lo,hi,tau]){
      const on=tau*Math.log((10-lo)/(10-hi)),off=tau*Math.log(hi/lo);
      return {on,off,T:on+off,duty:100*on/(on+off)};
    }
    return {
      prompt:"充向 10 V 時亮，上門檻熄燈改放向 0 V，下門檻再亮。兩段 RC 相同。調到"+
        ["亮暗等時，週期 2.77 ± 0.02 s。","亮 0.97 ± 0.02 s，亮燈占 64 ± 1%。",
        "暗 2.69 ± 0.02 s，兩門檻相差 5 V。"][v],
      hint:"亮的時候，距 10 V 的差按指數縮小。暗的時候則是電壓本身按指數縮小。時間都等於 RC 乘以起始差與終止差之比的自然對數。",
      why:"改 RC 讓兩段時間等比例伸縮，亮燈比例卻只由門檻決定。若把兩門檻都往高電壓移，哪段會變長？",
      axes:[{label:"下門檻（V）",start:3,choices:[1,2,3,4]},{label:"上門檻（V）",start:1,choices:[6,7,8,9]},
        {label:"RC (s)",choices:[.5,1,1.5,2]}],
      motion:{ms:3650,labels:["充電亮燈","讀第 2 秒亮暗","核對四秒波形"]},
      gesture:"上下拖兩條虛線，在右邊換 RC。圖上顯示前 4 秒，綠色是充電亮燈期。",
      action:"啟動閃燈",
      aim(x,y,s,g){
        if(g.first)g.part=x>348?2:y>83?0:1;
        if(g.part===2)return [2,3-pick((y-42)/26,4)];
        return [g.part,pick((153-y)/14-(g.part?6:1),4)];
      },
      judge(s){
        const {on,off,T,duty}=cycle(s),ok=[Math.abs(on-off)<1e-8&&Math.abs(T-2.77)<=.02,
          Math.abs(on-.97)<=.02&&Math.abs(duty-64)<=1,Math.abs(off-2.69)<=.02&&s[1]-s[0]===5][v];
        return [ok,"亮 "+on.toFixed(3)+" s，暗 "+off.toFixed(3)+" s · T = "+T.toFixed(3)+" s · "+duty.toFixed(1)+"%。"+
          (ok?"時間與門檻條件吻合。":v===2&&s[1]-s[0]!==5?"先把兩門檻的差調好，再變動整組的位置。":
          v<2&&Math.abs(duty-[50,64][v])>1?"移動門檻調亮暗比例，單改 RC 不會改變比例。":
          "比例或振幅已接近，試著用 RC 等比例伸縮時間。")];
      },
      draw({P,L,R,C,W,steel,gold,violet,mint,dim,ink,bg},s,tested,progress=1){
        const [lo,hi,tau]=s,{on,T,duty}=cycle(s),Y=u=>153-14*u;
        for(let j=0;j<=4;j++){
          L(32+73*j,14,32+73*j,155,steel,1);
          W(32+73*j,177,j+" s",dim,17);
        }
        for(const [u,c] of [[hi,mint],[lo,violet]]){
          L(32,Y(u),330,Y(u),c,1.5,true);
          C(327,Y(u),7,c,bg,1);W(16,Y(u),u,c,17);
        }
        const stop=tested?progress*4:4;
        for(let t=0;t<stop;t+=T){
          const draw=(start,end,c,read)=>{
            if(start>=stop)return;
            const len=Math.min(end,stop)-start;
            P(dots(24,f=>[32+73*(start+f*len),Y(read(f*len))]),c,2.6);
          };
          draw(t,t+on,mint,u=>10-(10-lo)*Math.exp(-u/tau));
          draw(t+on,t+T,violet,u=>hi*Math.exp(-u/tau));
        }
        W(411,17,"RC (s)",dim,17);
        for(let j=0;j<4;j++){
          const y=42+26*j,n=2-.5*j;
          R(355,y-12,111,24,tau===n?gold:steel,bg,4);
          W(411,y,n,tau===n?bg:ink,17);
        }
        if(tested){
          const t=stop%T,lit=t<on,U=lit?10-(10-lo)*Math.exp(-t/tau):hi*Math.exp(-(t-on)/tau);
          C(32+73*stop,Y(U),5,lit?gold:violet,bg,1);
          C(353,165,10,lit?gold:bg,lit?gold:dim,2);
          if(lit)for(let i=0;i<8;i++){
            const a=i*pi/4;
            L(353+13*Math.cos(a),165+13*Math.sin(a),353+17*Math.cos(a),165+17*Math.sin(a),gold,2);
          }
        }
        W(420,165,tested?duty.toFixed(1)+"%":"?",mint,20);
      }
    };
  });

  kit.field("triboelectric","把摩擦電荷印成圖樣",v=>{
    const pads=[[1,2,0,1],[-1,0,-1,-2]];
    const face=(s,k)=>s[k+2]?pads[k].slice().reverse():pads[k];
    function rub(s){
      const q=Array(8).fill(0);
      for(let k=0;k<2;k++)face(s,k).forEach((a,i)=>q[s[k]-1+i]+=a);
      return q;
    }
    return {
      prompt:"八格絕緣片起初中性。上下布各擦一次，數字是各處留在片上的 nC，可疊加且不擴散。"+
        ["排出 +1、+2、−1、+1、−1、−2、0、0。","讓左四格合計 +3 nC，全片恰有五格帶電。",
        "只讓第 3、8 格帶電，左正右負。"][v],
      hint:"先看兩塊布的凹槽（0）。兩布重疊時，正負等量的接觸也能留下零。整片總電荷受兩塊布的轉移總量限制。",
      why:"總電量為零，局部仍能有帶電斑塊。若把絕緣片換成一整塊孤立導體，再把兩塊布移遠，這種圖樣還留得住嗎？",
      axes:["上布起格","下布起格"].map((label,i)=>({label,start:i?1:3,choices:series(1,5)})).concat(
        ["上布","下布"].map((label,i)=>({label,start:i,choices:[[0,"原向"],[1,"翻轉"]]}))),
      motion:{ms:3450,labels:["八格先歸零","上布擦完一遍","疊加下布的電荷"]},
      gesture:"左右拖布條對準中央格子，點左邊的雙向箭頭翻轉布條。擦過後每格留下淨電量。每顆移動的負號代表 1 nC 的電子。",
      action:"摩擦驗電",
      aim(x,y,s,g){
        if(g.first){
          const k=y<100?0:1;
          if(x<61)return [k+2,1-s[k+2]];
          if(y>66&&y<134)return null;
          g.k=k;g.grip=clip((x-69)/49-(s[k]-1),0,4);
        }
        if(g.k==null)return null;
        return [g.k,pick((x-69)/49-g.grip,5)];
      },
      judge(s){
        const q=rub(s),left=q.slice(0,4).reduce((a,b)=>a+b,0),n=q.filter(Boolean).length;
        const ok=[q.join()==="1,2,-1,1,-1,-2,0,0",left===3&&n===5,n===2&&q[2]>0&&q[7]<0][v];
        return [ok,"左四格 "+sign(left)+" nC，帶電 "+n+" 格（共 8 格）。"+
          (ok?"電荷分布吻合，兩塊布的電量變化合計也是零。":v===0?"從正負最大的兩格開始對準，再檢查重疊區。":
          v===1&&left!==3?"試著讓上布更多的正電留在左半。":
          "比較兩條布的方向。重疊區每抵銷一格，帶電格數就少一格。")];
      },
      draw({L,R,C,W,blue,red,mint,dim,gold,steel,ink,bg},s,tested,progress=1){
        const q=progress===1?rub(s):Array(8).fill(0);
        [0,1].forEach(k=>{
          const x=69+(s[k]-1)*49,y=34+132*k,c=k?blue:red;
          R(11,y-22,45,44,bg,gold,7);W(33,y,"↔",gold,24);
          R(x,y-24,196,48,bg,c,6);
          face(s,k).forEach((n,j)=>{
            const u=x+24+49*j;
            if(j)L(u-24,y-22,u-24,y+22,steel,1);
            W(u,y,sign(n),c,19);
            L(u,y+(k?-24:24),u,y+(k?-37:37),c,1.5,true);
            if(tested){
              const phase=progress*8-4*k-j;
              if(progress<1&&phase>=1)q[s[k]-1+j]+=n;
              if(phase>=0&&phase<1){
                R(u-21,y-20,42,40,"none",gold,3);
                for(let t=0;t<Math.abs(n);t++){
                  const h=k?125+17*phase:75-17*phase;
                  const a=n>0?h:k?267-h:133-h;
                  C(u+(t-(Math.abs(n)-1)/2)*14,a,5,blue,bg,1);
                  L(u+(t-(Math.abs(n)-1)/2)*14-2.5,a,u+(t-(Math.abs(n)-1)/2)*14+2.5,a,bg,1.7);
                }
              }
            }
          });
        });
        q.forEach((m,j)=>{
          const x=69+j*49,c=!tested?dim:m>0?red:m<0?blue:mint;
          R(x+1,76,46,48,steel,c,5);
          W(x+24,100,tested?sign(m):j+1,c,19);
        });
      }
    };
  });

  kit.field("current-balance","追蹤磁力傳到哪一座秤",v=>{
    const seats=[[0,"秤 A"],[1,"秤 B"],[2,"外架"]];
    function load([wire,mag,I],dir){
      const m=[0,0,0];
      m[wire]+=24+5*I*dir;m[mag]+=80-5*I*dir;
      return m;
    }
    return {
      prompt:"線架 24 g、磁架 80 g，線長 20 cm，垂直 0.25 T，正接時導線受力向下，g=10 m/s²。"+
        ["正接 A 39 g，B 65 g。","反接時兩秤總和不變，A 減 B 的差增加 40 g。",
        "A 恆為 0，B 正接 34 g、反接 14 g。"][v],
      hint:"每安培磁力 0.05 N，相當於秤上 5 g。兩架受力相反。先弄清楚兩個力透過哪些架腳傳給哪一座秤。",
      why:"同一座秤同時托起導線與磁鐵時，兩個磁力在秤上互相抵銷。若想直接用秤量磁力，該把哪個物件交給外架支撐？",
      axes:[{label:"線架腳",choices:seats},{label:"磁架腳",choices:seats},
        {label:"電流（A）",choices:series(1,4)}],
      motion:{ms:3250,labels:["先秤靜重","正接量兩架負載","反向再比較"]},
      gesture:"把上方兩架分別拖到下方 A、B 秤或外架。點右側電流鈕切換，送驗後同時記錄正反接。",
      action:"換向秤重",
      aim(x,y,[a,b,I],g){
        if(g.first){
          if(y>105)return null;
          if(x>352)return [2,I%4];
          g.k=x<188?0:1;
          return [g.k,g.values[g.k]];
        }
        if(g.k==null||y<90)return null;
        return [g.k,pick((x-80)/160,3)];
      },
      judge(s){
        const [a,b]=load(s,1),[p,q]=load(s,-1);
        const ok=[a===39&&b===65,p+q===a+b&&p-q-a+b===40,a+p===0&&b===34&&q===14][v];
        return [ok,"A/B："+a+"/"+b+" g → "+p+"/"+q+" g。"+
          (ok?"架腳把作用力和反作用力傳到正確的位置。":s[0]===s[1]?
          "兩種力一起傳到同一處，磁力變化被抵銷。":v===1?
          "總和不變時，讓兩秤各接一架，再比較反接後哪座變重。":"取正反接的平均，先查每座秤實際托住哪一架。")];
      },
      draw({L,A,C,W,R,P,blue,red,steel,dim,gold,mint,ink,bg},s,tested,progress=1){
        const forward=load(s,1),reverse=load(s,-1),dir=tested?(progress<.5?2*progress:3-4*progress):1;
        const reading=load(s,dir),I=s[2]*dir;
        R(30,15,132,67,bg,blue,8);
        L(45,39,146,39,blue,6);if(I)A(I>0?66:118,39,I>0?118:66,39,ink,3);W(96,65,"24 g",blue,17);
        R(210,15,132,67,bg,red,8);
        R(243,24,22,24,red,"none",1);R(287,24,22,24,blue,"none",1);
        L(254,48,298,48,steel,7);W(276,65,"80 g",red,17);
        R(366,26,98,45,gold,bg,12);W(415,49,(tested?sign(Math.round(I*1000)/1000):s[2])+" A",bg,17);
        if(tested){
          A(174,49-7*I,174,49+7*I,blue,3);
          A(198,49+7*I,198,49-7*I,red,3);
        }
        for(let j=0;j<2;j++){
          const x=96+180*j,u=80+160*s[j]+(j?18:-18),c=j?red:blue;
          L(x,83,u,112,c,3);R(u-12,109,24,9,c,"none",3);
        }
        for(let k=0;k<3;k++){
          const x=80+160*k;
          R(x-72,119,144,69,bg,k===2?dim:mint,8);
          W(x,139,["A","B","—"][k],k===2?dim:mint,18);
          if(k!==2)W(x,168,tested?(progress===1?forward[k]+" / "+reverse[k]:fmt(reading[k]))+" g":"?",ink,17);
          else for(let j=-3;j<=3;j++)L(x+j*16-6,174,x+j*16+6,158,dim,2);
        }
      }
    };
  });

  kit.field("em-polarization","用兩片偏振片打通正交光路",v=>{
    const throughput=(s,angle=0)=>{
      let fraction=1;
      return [...s,90].map(n=>{
        const gain=Math.cos((n-angle)*pi/180)**2;
        fraction*=gain<1e-12?0:gain;
        angle=n;
        return fraction*100;
      });
    };
    return {
      prompt:"線偏振光依序經可轉的 A、B 和固定 90° 檢偏片，皆理想。"+
        ["入射為 0°，讓末端至少留下原功率的 40%。",
        "入射為 0°，過 A 恰剩一半，末端至少保留原功率 34%。",
        "0° 入射至多通過 7%，改 45° 入射至少通過 68%，中途不動兩片。"][v],
      hint:"每片讓電場沿透光軸投影，功率乘上夾角的 cos²。過片後偏振方向也變了，下一次要用哪兩個方向的夾角？",
      why:"多放一片偏振片有時反而讓末端更亮。若把 90° 的轉角均分給越來越多片理想偏振片，總透射率會趨向哪個值？",
      axes:["A (°)","B (°)"].map(label=>({label,choices:series(0,165,15),rail:true})),
      motion:{ms:3450,labels:v===2?["水平偏振入射","記下第一組輸出","換 45° 入射再比"]:["標出入射偏振","逐片投影電場","比較透過功率"]},
      gesture:"在兩個圓片上拖動金色透光軸，從水平逆時針量角。下方為剩餘百分比。"+(v===2?"綠字看 0° 入射，藍字看 45°。":""),
      action:"透光測試",
      aim(x,y,s,g){
        if(g.first)g.k=x<162?0:x<316?1:2;
        if(g.k===2)return null;
        const dx=x-86-153*g.k,dy=89-y;
        if(Math.hypot(dx,dy)<8)return null;
        return [g.k,(Math.round(Math.atan2(dy,dx)*12/pi)+12)%12];
      },
      judge(s){
        const [a,b,c]=throughput(s),other=throughput(s,45)[2];
        const ok=[c>=40,Math.abs(a-50)<1e-8&&c>=34,c<=7&&other>=68][v];
        return [ok,"0° → "+[a,b,c].map(u=>u.toFixed(1)+"%").join(" · ")+(v===2?" / 45° → "+other.toFixed(1)+"%":"")+"。"+
          (ok?"逐片投影符合要求。":v===2?"改變 A 能區分兩種入射方向，再用 B 降低通往 90° 的損耗。":
          v===1&&Math.abs(a-50)>1e-8?"先讓第一片的振幅投影平方等於一半。":
          "找出相鄰方向轉得最急的位置，試著把轉角分攤開。")];
      },
      draw({L,C,P,A,W,gold,blue,steel,dim,mint,bg,ink},s,tested,progress=1){
        const traces=[throughput(s),throughput(s,45)];
        const row=v===2&&progress>.5?1:0,stage=3*(v===2?progress*2-row:progress);
        [...s,90].forEach((degrees,j)=>{
          const x=86+153*j,a=degrees*pi/180,c=j===2?dim:gold;
          const p=(r,h=0)=>[x+r*Math.cos(a)-h*Math.sin(a),89-r*Math.sin(a)-h*Math.cos(a)];
          C(x,89,54,"#152c42",steel,4);
          for(let h=-42;h<=42;h+=12){
            const r=Math.sqrt(50*50-h*h);
            L(...p(-r,h),...p(r,h),steel,2);
          }
          L(...p(-49),...p(49),c,4);
          if(j<2){C(...p(49),7,c,bg,1);C(...p(-49),7,c,bg,1);A(x+58,89,x+94,89,blue,3);}
          W(x,16,["A","B","C"][j]+" · "+degrees+"°",c,17);
          if(tested&&stage>=j){
            const h=clip(stage-j,0,1),oldAngle=(j?s[j-1]:45*row)*pi/180;
            // Retain the sign of each field projection. Taking a square
            // root of the measured power would erase a sign reversal.
            let r0=42;
            for(let i=0;i<j;i++)r0*=Math.cos((s[i]-(i?s[i-1]:45*row))*pi/180);
            const r1=r0*Math.cos(a-oldAngle),v1=p(r1),v0=[x+r0*Math.cos(oldAngle),89-r0*Math.sin(oldAngle)];
            const u=v0[0]+h*(v1[0]-v0[0]),w=v0[1]+h*(v1[1]-v0[1]),color=row?blue:mint;
            if(Math.abs(r0)>1e-9){
              L(...v0,...v1,ink,1.5,true);
              if(Math.hypot(u-x,w-89)>1e-9){
                L(2*x-u,178-w,u,w,color,4);
                C(u,w,5,color,bg,1);
              }
            }
          }
          const label=k=>traces[k][j].toFixed(1)+"%";
          W(x,161,tested&&(row===1||stage>=j+1)?label(0):"?",mint,17);
          if(v===2)W(x,184,tested&&row===1&&stage>=j+1?label(1):"?",blue,17);
        });
      }
    };
  });

  kit.field("rutherford","把散射計數追溯到入射環帶",v=>{
    const goal=["A 預期至少 710 粒，B 收不到。","B 預期至少 600 粒，A 至多 160 粒。","整個角窗都在 90° 以上，兩次合計預期 120 到 130 粒。"][v];
    const pt=(r,a)=>[154+r*Math.cos(a*pi/180),138-r*Math.sin(a*pi/180)];
    const theta=(k,b)=>360*Math.atan2(k,b)/pi;
    // A full-azimuth detector accepts a band in polar angle. Its preimage
    // in a uniform, finite beam is a clipped annulus, not a line interval.
    const b=(k,a)=>a<=0?10:a>=180?0:Math.min(10,k/Math.tan(a*pi/360));
    function collect([center,w],t=1){
      const lo=center-w,hi=center+w,sweep=10*Math.sqrt(t);
      const [A,B]=[2,4].map(k=>{
        const inner=b(k,hi),outer=Math.min(sweep,b(k,lo));
        const n=10*Math.max(0,outer*outer-inner*inner);
        return {k,inner,outer,n};
      });
      return {lo,hi,sweep,A,B};
    }
    return {
      prompt:"均勻圓束半徑 10，單核散射角 θ = 2 arctan(k/b)，b 為偏距。A、B 各入射千粒，k 分別為 2、4。"+goal,
      hint:"由角窗兩端反求偏距 b，超過束半徑就截到 10。預期粒數按圓環面積分配。"+
        ["同樣在最外圈入射，哪組的最小散射角較大？","試著收進更多 B 的外圈，又不讓 A 的環帶太寬。","角度越大，對應的入射環帶越靠近圓心。"][v],
      why:"環形探測器同時接收各方位的粒子。選相同的角寬，大角度通常只對應束心的一小圈。若入射束中心較密，預期粒數會怎樣改變？",
      axes:[{label:"探測器中心（°）",choices:series(20,160,5),rail:true,start:14},
        {label:"角窗半寬（°）",choices:series(2,20,2),rail:true,start:1}],
      motion:{ms:3500,labels:["先看正碰的方向","掃過一半入射面積","比較兩圈的計數"]},
      gesture:"沿半圓拖藍色探測頭，拉下方任一金邊調角窗半寬。右圖是兩束的入射截面，彩色環帶對應收進的粒子。",
      action:"掃描入射束",
      aim(x,y,s,g){
        if(g.first&&x<303){
          if(y>=166)g.part=1;
          else if(y<=150&&Math.hypot(x-154,138-y)>44)g.part=0;
        }
        if(g.part===1)return [1,pick(Math.abs(x-154)/12-1,10)];
        if(g.part!==0)return null;
        const a=Math.atan2(Math.max(0,138-y),x-154)*180/pi;
        return [0,pick((a-20)/5,29)];
      },
      judge(s){
        const {lo,A,B}=collect(s),a=A.n,b=B.n;
        const ok=[a>=710&&b===0,b>=600&&a<=160,lo>=90&&a+b>=120&&a+b<=130][v];
        return [ok,"A "+a.toFixed(2)+" · B "+b.toFixed(2)+" · Σ "+(a+b).toFixed(2)+" 粒。"+
          (ok?"環帶面積給出的預期粒數符合。":
          v===0?(b>0?"角窗碰到 B 的散射範圍了。比較 B 最小散射角和角窗上限。":"還需多收一些 A，留意外圈是否已全收進來。"):
          v===1?(b<600?"B 不夠多，試著讓它的環帶向外擴。":"A 也進來太多了。找能收進 B 外圈、卻避開 A 外圈的角度。"):
          lo<90?"角窗仍跨到前方。先檢查靠近 0° 的那一邊。":
          a+b<120?"後向計數太少，讓角窗靠近 90° 或加寬。":"後向計數太多，縮窄角窗或往 180° 移。")];
      },
      draw({L,C,W,P,R,blue,mint,gold,ink,dim,steel,bg,violet},s,tested,t=1){
        const [center,h]=s,{lo,hi,A,B,sweep}=collect(s,t);
        P(dots(100,u=>pt(119,180*u)),steel,3);
        for(let i=0;i<=180;i+=5)L(...pt(i%15?114:109,i),...pt(124,i),i%15?steel:dim,1.6);
        L(21,138,287,138,dim,1.5);
        for(const a of [lo,hi])L(...pt(12,a),...pt(118,a),gold,2);
        P(dots(45,u=>pt(105,lo+2*h*u)),gold,4);
        L(...pt(105,center),...pt(119,center),blue,4);
        C(...pt(119,center),9,blue,bg,2);C(154,138,4,ink);
        W(31,153,"180°",dim,17);W(280,153,"0°",dim,17);W(154,153,lo+"° – "+hi+"°",gold,17);
        R(32,173,244,16,bg,steel,6);
        R(154-6*h,174,12*h,14,"#68522a",gold,2);
        for(let i=-10;i<=10;i++)L(154+12*i,177,154+12*i,185,i?dim:ink,i?1:2);
        for(const d of [-1,1])R(148+d*6*h,168,12,26,gold,bg,4);
        L(304,10,304,190,steel,1.5);
        [A,B].forEach(({k,inner,outer,n},j)=>{
          const c=j?violet:mint,r=j?66:86,x=352,y=50+100*j;
          C(x,y,39,bg,dim,2);
          if(tested){
            if(n>0){
              C(x,y,3.9*outer,j?"#50456c":"#185549",c,1.5);
              C(x,y,3.9*inner,bg,c,1.5);
              const a=theta(k,outer),b=theta(k,inner);
              P(dots(30,u=>pt(r,a+u*(b-a))),c,4);
              L(...pt(8,a),...pt(r,a),c,1.8);
            }
            C(x,y,3.9*sweep,"none",ink,1.5);
            C(...pt(r,theta(k,sweep)),4.5,c,bg,1);
          }
          C(x,y,2.5,dim);
          W(434,y-14,"AB"[j]+" · "+k,c,18);
          W(434,y+14,tested?n.toFixed(1):"—",ink,18);
        });
      }
    };
  });

  kit.field("radiation-shielding","用穿透投影重建四格材料",v=>{
    const background=v===1?4:0;
    const target=[[8,32,16,16,48.03],[20,20,8,68,22.02],[64,4,16,16]][v];
    const rays=["→1","→2","↓1","↓2",v===1?"↙":"↘"];
    function counts([a,b,c,d]){
      const depth=[a+b,c+d,a+c,b+d];
      if(v!==2)depth.push(Math.SQRT2*(v?b+c:a+d));
      return depth.map(n=>128*2**(-n)+background);
    }
    return {
      prompt:"模擬窄束入射 128，背景 "+background+"。每格標穿過一邊長的半值層數。復原四格，使各束符合白字（±0.05）。"+
        (v===2?"已知左下格最厚。":"斜束過對角，每格路徑為邊長的 √2 倍。"),
      hint:"先扣背景。每減半一次就多一個半值層。橫向和縱向只能知道兩格的和，還需哪個線索才能分配到單格？",
      why:"不同內部構造能給相同的橫向、縱向投影。若切成更多小格，要加哪些方向的資料才容易分辨？",
      axes:["左上","右上","左下","右下"].map(label=>({label,choices:series(0,3)})),
      motion:{ms:3800,mid:v===2?.5:.4,labels:v===2?["沿水平方向入射","取得兩個橫向投影","用縱向投影重建"]:["從第一行入射","核對兩個橫向投影","補最後一條斜束"]},
      gesture:"點格子換材料。→ 從上往下編號，↓ 從左往右編號。試射後右欄為預期計數。下方線段表示扣除背景後的訊號。",
      action:"投影比對",
      aim(x,y,s,g){
        if(!g.first||x>205)return null;
        const k=(x<111?0:1)+(y<102?0:2);
        return [k,(s[k]+1)%4];
      },
      judge(s){
        const m=counts(s),bad=m.findIndex((n,k)=>Math.abs(n-target[k])>.05);
        const ok=bad<0&&(v!==2||s[2]>Math.max(s[0],s[1],s[3]));
        return [ok,m.map(n=>Math.round(n*100)/100).join("、")+"。"+
          (ok?"各束都吻合，四格的分配已確定。":bad<0?"橫縱都通過，但左下還不是最厚。試沿兩條對角線一增一減。":
          bad===4?"橫縱都通過。沿一組對角同加一層、另一組同減，橫縱總和仍不變。":
          rays[bad]+(m[bad]>target[bad]?" 太亮，增加這條路徑的半值層數。":" 太暗，減少這條路徑的半值層數。"))];
      },
      draw({L,A,R,W,steel,ink,mint,dim,blue,bg,gold},s,tested,progress=1){
        const m=counts(s),step=progress*m.length;
        for(let k=0;k<2;k++){
          A(11,65+75*k,203,65+75*k,dim,2);
          A(73+75*k,10,73+75*k,190,dim,2);
        }
        s.forEach((n,k)=>{
          const x=73+75*(k%2),y=65+75*Math.floor(k/2);
          R(x-36,y-36,72,72,["#102032","#193756","#25597a","#2f7194"][n],blue,5);
          for(let j=0;j<n;j++)L(x-22+22*j,y+25,x-10+22*j,y+13,dim,3);

        });
        if(v!==2){
          const a=v?194:28,b=v?28:194;
          A(a,20,v?172:50,42,gold,3);A(v?50:172,164,b,186,gold,3);
          L(v?133:89,81,v?89:133,125,gold,2,true);
        }
        R(222,10,245,180,bg,steel,8);
        target.forEach((wanted,j)=>{
          const y=31+j*34;
          W(257,y,rays[j],j===4?gold:dim,17);
          const f=clip(step-j,0,1),active=step>=j&&step<j+1;
          if(tested&&(f||active)){
            const [a,b]=[[0,1],[2,3],[0,2],[1,3],v?[1,2]:[0,3]][j];
            const depth=(s[a]*Math.min(1,2*f)+s[b]*Math.max(0,2*f-1))*(j===4?Math.SQRT2:1);
            const passed=128*2**(-depth);
            L(289,y+13,289+156*passed/128,y+13,active?gold:mint,3);
            if(active){
              // Keep the beam on the same centre line as its entry arrow.
              const spot=q=>j<2?[35.5+150*q,65+75*j]:
                j<4?[73+75*(j-2),27.5+150*q]:[v?185.5-150*q:35.5+150*q,27.5+150*q];
              const [x,h]=spot(f);
              L(...spot(0),x,h,gold,1.6,true);
              R(x-3,h-3,6,6,gold,bg,3);
            }
          }
          W(333,y,wanted,ink,18);W(420,y,tested&&f===1?Number(m[j].toFixed(2)):"?",mint,17);
        });
        s.forEach((n,k)=>{
          const x=73+75*(k%2)+(v===1?-18:18),y=48+75*Math.floor(k/2);
          R(x-12,y-13,24,26,["#102032","#193756","#25597a","#2f7194"][n],"none",1);
          W(x,y,n,ink,23);
        });
      }
    };
  });

  kit.field("geiger-statistics","從錯時的脈衝找真正符合事件",v=>{
    const delays=[[2,3,2,4,3],[-4,-1,-2,-5,-3],[3,5,4,1,5]][v];
    const min=v===2?4:5,rate=v===1?500:1000;
    const X=dt=>218+16*dt;
    function measure([shift,half]){
      const hits=delays.map(d=>Math.abs(d+shift)<=half);
      return {hits,n:hits.filter(Boolean).length,random:2e-6*half*rate*1000};
    }
    return {
      prompt:"五對校準脈衝，B−A 為 "+delays.join("、")+" μs。獨立背景每秒 "+rate+
        "、1000 次。調 B 和符合窗，收至少 "+min+" 對，背景偶合每秒期望值 ≤2。",
      hint:"窗半寬 h 包含邊界。時間差加上 B 的平移量後須落在 ±h。每個 A 背景脈衝附近都有長 2h 的機會碰到 B，換成秒再乘兩個背景率。",
      why:"縮窄符合窗能壓低偶然配對，卻也會漏掉抖動較大的真事件。若兩路背景率都加倍，維持相同偶合率要把窗寬改成幾分之一？",
      axes:[{label:"B 平移（μs）",choices:series(-6,6),rail:true,start:6},
        {label:"半窗 h（μs）",choices:series(.5,3,.5)}],
      motion:{ms:3300,labels:["從原始脈衝開始","平移 B 路","逐窗核對事件"]},
      gesture:"抓住上方任一脈衝峰，左右拖動整組 B。下方放大四倍，從左、右任一金邊對稱縮放時間窗，貼邊也算。",
      action:"時間配對",
      aim(x,y,[shift,h],g){
        if(g.first){
          // Accept a real pulse or a window edge. A miss in the plot
          // must not silently move the nearest event to the pointer.
          if(y>=143&&Math.abs(Math.abs(x-240)-64*h)<=25)g.edge=x<240?-1:1;
          else if(y<=116&&delays.some((d,j)=>Math.hypot(x-X(d+shift),y-13-22*j)<=24))g.peak=true;
          else return null;
        }
        if(g.peak)return [0,pick(6+g.values[0]+(x-g.x)/16,13)];
        if(g.edge)return [1,pick(2*g.values[1]-1+g.edge*(x-g.x)/32,6)];
        return null;
      },
      judge(s){
        const {n,random}=measure(s),ok=n>=min&&random<=2+1e-9;
        return [ok,"命中 "+n+" / 5，偶合期望 "+fmt(random)+" /s。"+
          (ok?"配對數和偶合率都符合。":random>2?"背景碰巧配對太多，先縮窄窗。":
          "比較所有時間差，試著用同一個平移量把大部分差值移近零。")];
      },
      draw({L,C,R,P,W,mint,blue,steel,bg,dim,gold,ink,red},s,tested,t=1){
        // Align each pair to its own A trigger. The lower magnifier uses
        // exactly four times the horizontal scale, including its gate edges.
        const [shift,h]=s,{hits,random}=measure(s);
        const offset=tested?shift*Math.min(1,2*t):shift;
        const checked=tested?Math.max(0,(t-.5)*10):0;
        const n=hits.filter((hit,k)=>hit&&k+1<=checked+1e-8).length;
        const left=X(-h),right=X(h),a=240-64*h,b=240+64*h;
        R(left,5,right-left,109,"#473b2b",gold,2);
        for(let j=-10;j<=10;j++)L(X(j),5,X(j),113,j===0?ink:steel,j===0?2:1,j!==0);
        R(43,146,394,50,bg,steel,6);
        R(a,147,b-a,48,"#473b2b",gold,3);
        for(let j=-6;j<=6;j++)L(240+32*j,149,240+32*j,193,j?dim:ink,j?1:2,!!j);
        for(const x of [a,b]){
          L(x,147,x,195,gold,3.5);
          R(x-10,145,20,6,gold,"none",3);
          R(x-10,191,20,6,gold,"none",3);
        }
        W(21,171,"4×",gold,17);
        delays.forEach((d,k)=>{
          const dt=d+offset,x=X(dt),y=15+22*k,z=155+8*k;
          const done=tested&&checked+1e-8>=k+1,c=done?(hits[k]?mint:red):blue;
          L(32,y+6,404,y+6,steel,1.2);
          C(x,y,9,"none",steel,1.6);
          P([[x-8,y+6],[x-3,y+6],[x,y-7],[x+3,y+6],[x+8,y+6]],c,2.5);
          C(x,y-7,4,c,bg,1);
          W(16,y,k+1,dim,17);
          W(442,y,sign(Math.round(10*dt)/10),done?c:ink,17);
          L(48,z,432,z,steel,.65);
          if(Math.abs(dt)<=3)C(240+64*dt,z,3.6,c,bg,.8);
          else{
            const edge=dt<0?45:435,u=dt<0?1:-1;
            P([[edge+5*u,z-2.6],[edge,z],[edge+5*u,z+2.6]],c,1.6);
          }
        });
        if(tested&&checked>0&&checked<5)L(31,5+21.7*checked,405,5+21.7*checked,ink,1.6,true);
        W(65,130,"B "+sign(Math.round(offset*10)/10)+" μs",blue,17);
        W(197,130,"±"+h+" μs",gold,17);
        W(311,130,tested?n+" / 5":"— / 5",mint,17);
        W(417,130,tested?fmt(random)+" /s":"— /s",ink,17);
      }
    };
  });

  kit.field("nuclear-chain-reaction","同樣的平均，不同的中斷機率",v=>{
    const roots=v===2?2:1;
    function branch([a,b]){
      const c=8-a-b,mean=(c+2*b)/8;
      let p=0;
      const risks=[1,2,3].map(()=>{
        p=(a+c*p+b*p*p)/8;
        return 100*p**roots;
      });
      return {mean,risks};
    }
    return {
      prompt:"抽象分枝模型中，每個事件獨立抽八等格之一，數字是下一代事件數。"+
        ["由 1 個起，每個平均生 1 個，第 3 代全空機率 46～50%。",
        "由 1 個起，每個平均生 1.125 個，第 2 代全空機率至少 45%。",
        "由 2 個起，每個平均生 0.875 個，第 3 代全空機率 27～29%。"][v],
      hint:"先從單一起點計算。若上一層全空機率為 p，抽到 0、1、2 時分別貢獻 1、p、p²。從 p=0 逐代取加權平均。兩個獨立起點要同時全空。",
      why:"平均數只描述重複很多次後的平均走勢。若把兩個 1 換成一個 0 和一個 2，平均數不動，短期中斷的機率會怎麼變？",
      axes:[{label:"零後繼格數",choices:series(0,4)},{label:"雙後繼格數",choices:series(0,4)}],
      motion:{ms:3600,mid:0.6666666666666666,labels:["檢視八格機率","推到第二代","合計第三代中斷率"]},
      gesture:"沿圓盤左、右半圈決定 0 格、2 格的數量。也可把左邊的 1 拖給右邊的 1，重排成 0 和 2，反拖 2 給 0 可還原。觀察平均數 μ。",
      action:"推算三代",
      aim(x,y,s,g){
        const dx=x-106,dy=100-y,r=Math.hypot(dx,dy);
        const side=dx<0?0:1,a=Math.atan2(Math.abs(dx),dy)*4/pi;
        const outcome=side=>a<g.values[side]?2*side:1;
        if(g.first){
          if(r<42||r>105||Math.abs(dx)<3)return null;
          g.k=side;g.unit=outcome(side);
        }
        if(g.k==null)return null;
        const [u,w]=g.values;
        if(side!==g.k&&Math.abs(dx)>12&&r>=44&&r<=92){
          // Move one successor between two equally probable outcomes.
          // The pair changes the spread while the mean is fixed.
          if(!g.k&&g.unit===1&&outcome(side)===1)return [[0,u+1],[1,w+1]];
          if(g.k&&g.unit===2&&outcome(side)===0)return [[0,u-1],[1,w-1]];
          return [[0,u],[1,w]];
        }
        if(r<39||Math.abs(dx)<3||g.k!==side)return [[0,u],[1,w]];
        const next=g.values.slice();
        next[g.k]=pick(a,5);
        return [[0,next[0]],[1,next[1]]];
      },
      judge(s){
        const {mean,risks:p}=branch(s),m=[1,1.125,.875][v];
        const ok=mean===m&&[p[2]>=46&&p[2]<=50,p[1]>=45,p[2]>=27&&p[2]<=29][v];
        return [ok,"μ = "+mean+"。各代全空機率 "+p.map(n=>n.toFixed(2)+"%").join("、")+"。"+
          (ok?"平均數和中斷機率都符合。":mean!==m?"先看 2 格比 0 格多幾格，差額決定平均數。":
          "平均已正確。同時增減一格 0 和一格 2，再比較全空機率。")];
      },
      draw({C,L,P,W,R,blue,mint,gold,red,steel,dim,ink,bg},s,tested,progress=1){
        const {mean,risks}=branch(s),stage=progress*3;
        const pt=(u,r)=>[106+r*Math.sin(u*pi/4),100-r*Math.cos(u*pi/4)];
        for(let j=0;j<8;j++){
          const n=j<s[1]?2:j>=8-s[0]?0:1,c=[red,steel,blue][n];
          const band=[...dots(10,t=>pt(j+t,87)),...dots(10,t=>pt(j+1-t,44))];
          P(band,bg,2,c,true);W(...pt(j+.5,66),n,n===1?ink:bg,21);
          for(let k=0;k<n;k++)C(...pt(j+.5+.18*(k-.5*(n-1)),49),2.3,n===1?ink:bg);
        }
        W(106,84,"μ",dim,17);W(106,110,mean,ink,18);
        const left=pt(-s[0],89),right=pt(s[1],89);
        if(!s[0]||s[0]===4)left[0]-=11;
        if(!s[1]||s[1]===4)right[0]+=11;
        C(...left,7,red,ink,1.6);C(...right,7,blue,ink,1.6);
        risks.forEach((p,k)=>{
          const y=47+58*k;
          W(242,y,k+1,dim,18);
          R(263,y-10,197,20,bg,steel,4);
          const t=clip(stage-k,0,1);
          if(tested&&stage>=k){
            // Sum equiprobable outcomes for one root before combining independent roots.
            const prev=k?(risks[k-1]/100)**(1/roots):0;
            let prob=0;
            for(let j=0;j<8;j++){
              const d=j<s[1]?2:j>=8-s[0]?0:1,f=clip(t*8-j,0,1);
              const part=(d===0?1:prev**d)*f/8;
              const left=195*prob**roots;
              prob+=part;
              if(part>0)R(264+left,y-8,Math.max(0,195*prob**roots-left),16,
                ["#763a40","#185143","#214772"][d],"none",0);
              if(f>0&&f<1)P(dots(10,h=>pt(j+h,84)),gold,4);
            }
            if(t<1)L(264,y+14,264+195*t,y+14,gold,2);
          }
          W(361,y-24,tested&&t===1?p.toFixed(2)+"%":"?",mint,18);
        });
      }
    };
  });

})(window.ProbeLab);
