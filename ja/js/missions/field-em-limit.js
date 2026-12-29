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

  kit.field("iv-measurement","同じ計器を電流・電圧の2レンジに",v=>{
    const inputs=[[11,2],[3,.5],[7,1]][v],marks=[[1,1],[.5,.25],[2/3,1]][v];
    const heads=[.5,1,2],shunts=[5,10,20,25,50],seriesR=[450,900,950,1800,1900,3800];
    const tap=j=>[362+46*(j<3?j:5-j),j<3?56:124];
    function meter([i,a,b]){
      // The shared movement always drops 100 mV at full scale.
      const I=i+100/a,U=.1+i*b/1000;
      return {I,U,f:[inputs[0]/I,inputs[1]/U]};
    }
    return {
      prompt:"計器の最大振れ時の電圧降下は 0.10 V です。電流測定には並列抵抗、電圧測定には直列抵抗を使います。"+
        ["11 mA と 2 V でそれぞれ最大振れにします。","3 mA で半分、0.5 V で最大目盛りの 1/4 にします。",
          "7 mA で最大目盛りの 2/3、1 V で最大振れにします。"][v],
      hint:"振れの比から最大目盛りの値を求めます。電流レンジの分流器にも 0.10 V がかかり、電圧レンジの直列抵抗には最大振れ電流が流れます。",
      why:"同じ計器で大きな電流も高い電圧も測れます。分流器を直列の位置に変えると、同じ入力を安全に測れますか？",
      axes:[{label:"最大振れ電流（mA）",choices:heads},{label:"並列（Ω）",choices:shunts},
        {label:"直列（Ω）",choices:seriesR}],
      motion:{ms:3300,labels:["検流計をゼロに戻す","並列の分流器で測る","緑の点を残し直列に切り替える"]},
      gesture:"下で検流計を選び、左の接点を分流抵抗 1 本につなぐ。右は折り返す回路の端子を選ぶ。検流計からその端子までの抵抗が加わる。緑と青の太線が各目標で、赤は測定範囲を超えた印。",
      action:"両レンジを校正",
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
        return [ok,"最大目盛り "+fmt(I)+" mA / "+fmt(U)+" V。"+
          (ok?"両レンジとも指定の目盛りに合いました。":Math.abs(f[0]-marks[0])<1e-7?"電流レンジが一致しました。直列抵抗の電圧降下を調整します。":
          f[0]>marks[0]?"電流レンジの振れが大きすぎます。分流器により多くの電流を流します。":"各計器の最大振れ電流と分流器の電流の和を比べます。")];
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

  kit.field("electrostatic-shield","二重金属球殻の誘導電荷を示す",v=>{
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
      prompt:"同心の金属球殻 A、B の各面の半径は内側から 1〜4 cm です。中心に "+sign(q)+" nC があり、外部に電場源はありません。"+
        ["A、B の電荷は −1、+1 nC です。","A は +3 nC、B は接地されています。","A は接地され、B は +5 nC です。"][v]+
        "静電平衡時の各面の電荷を示します。",
      hint:"金属内のガウス面が囲む正味電荷はゼロです。"+(v===2?
        "接地した A は電位もゼロです。中心電荷を打ち消し、他の各面の電荷を半径で割った値の和をゼロにします。":
        v===1?"外殻が接地され外部に電場源がないので、一番外の面の電荷は自動的にゼロです。":"接地されていない殻の内外の電荷の和は一定です。"),
      why:"金属内部の電場がゼロであることと、金属の電位がゼロであることは別です。外に点電荷を加えてもガウスの法則で総電荷が決まるのはどの面ですか？",
      axes:["A 内面","A 外面","B 内面"].map(label=>({label:label+" (nC)",choices:series(-4,4),rail:true,start:4})),
      motion:{ms:2700,labels:["球の中心電荷から開始","ガウス面を A の内部へ","ガウス面を B の内部へ"]},
      gesture:"内側の3つの円かラベルを押し、または左右にドラッグして電荷を変えます。最外面は連動します。測定後の白点は電場ゼロを表します。Σ はガウス面内の電荷（nC）です。",
      action:"平衡を確認",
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
        return [ok,"A、B の金属内のガウス面が囲む電荷は "+sign(inner)+"、"+sign(outer)+" nC。"+
          (v===2?"V(1 cm) ≈ "+fmt(Math.round(potential))+" V。":"Qₐ = "+sign(charge)+" nC。")+
          (ok?"両金属内で電場がゼロになり、境界条件も満たしました。":inner?"最内面の電荷で中心の電荷を打ち消します。":
          outer?"次に B の内面が囲む全電荷を、その面の電荷で打ち消します。":v===2?"両金属内の電場はゼロです。A の電位もゼロにします。":"孤立した A の総電荷は初めのままです。")];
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
          W(294,y,["A 内面","A 外面","B 内面","B 外面"][k],cols[k],17);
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

  kit.field("electric-heating","4区間の電熱波形を描く",v=>{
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
      prompt:"2 Ω、熱容量 1 J/K で室温から始めます。各 1 s の通電を4回行い、間に温度上昇分が半減します。総発熱量は "+
        total+" J、正味電荷は "+Q+" C。"+["最後の温度上昇は 12 K 以上です。","各区間の終了時の温度上昇は 13 K 以下です。","最後の温度上昇は正確に 5 K です。"][v],
      hint:"1区間の電荷は U/2 C、発熱は U²/2 J です。向きを逆にするとどちらが打ち消されますか？強さを決めてから、順序による放熱の効果を調べます。",
      why:"正負どちらの電圧でも発熱は正です。総発熱が同じでも、強いパルスを後にすると最後の温度が高くなりやすいのはなぜですか？",
      axes:[1,2,3,4].map(i=>({label:"U"+i+" (V)",choices:series(-4,4,2),start:2})),
      motion:{ms:3400,labels:["室温で通電","2 拍の発熱を追う","4 拍の温度を比較"]},
      gesture:"左図の4区間をなぞって電圧を描きます。右図は各区間終了時の温度上昇です。",
      action:"波形を送る",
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
          (ok?"電荷、発熱、温度上昇が一致しました。":heat!==total?"パルスの大きさを調整します。電圧を2倍にすると発熱は4倍です。":
          charge!==Q?"総発熱は合っています。いくつかの区間の電圧を反転して正味電荷を変えます。":
          v===1?"強いパルスを続けると温度が上がります。弱いパルスを挟みます。":T[3]<[12,0,5][v]?
          "強いパルスを後に移し、放熱回数を減らします。":"強いパルスを前に移し、放熱する時間を取ります。")];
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

  kit.field("electrolysis","2本の気体管から電解記録を復元",v=>{
    const ratio=[[1,1],[2,1],[1,3]][v],target=[[9.2,5.6],[10.8,12.6],[9.8,17.4]][v];
    const volume=([k,a,n])=>ratio.map((r,j)=>a*r+.6*n*(j===k?2:1));
    return {
      prompt:"理想的な水の電解で全ての気体を集めます。1 mmol は 24 mL、左右の初期空気量の比は "+ratio.join("∶")+
        "、最後の体積は順に "+target.join("、")+" mL です。負極、初期量、電気量を復元します。各 ±0.05 mL。",
      hint:"1目盛り 9.65 C は電子 0.1 mmol です。負極は電子2個で水素分子1個、正極は電子4個で酸素分子1個を生じます。空気を引いた体積で比較します。",
      why:"同じ電気量なら生成する水素の体積は酸素の2倍です。残留空気も同じ比なら、最後の体積だけで生成量を求められますか？",
      axes:[{label:"負極の接続先",start:1,choices:[[0,"左の管"],[1,"右の管"]]},
        {label:"空気の単位量（mL）",start:1,choices:series(1,5)},
        {label:"電気量（9.65 C/目盛り）",choices:series(1,10),rail:true,start:2}],
      motion:{ms:3550,labels:["初めの空気量を確認","電気量の半分が通過","最終体積を照合"]},
      gesture:"管の下端で負極を選び、金色の液面で初期量を変更します。右側で電気量を選びます。白線は最後の記録です。色分けは空気と新たな気体の体積の内訳です。",
      action:"捕集を再現",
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
          (ok?"残留空気と生成した気体で両方の液面を説明できました。":Math.min(...remain)<=0?
          "空気を引くと生成した気体が入りません。初期量を減らします。":Math.abs(remain[s[0]]-2*remain[1-s[0]])<.05?
          "生成量の比が一致しました。電気量を変えて両管を目標に合わせます。":"残留空気を引き、負極の生成量が正極の2倍になるようにします。")];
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

  kit.field("equipotential-mapping","縁の電極で等電位線を形づくる",v=>{
    // Linear boundary interpolation on all four sides. The bilinear
    // interior is harmonic and therefore the unique solution on the sheet.
    const F=[0,12,6][v],probes=[[.25,.25],[.75,.25],[.5,.5],[.25,.75],[.75,.75]];
    const field=([r,l,b])=>(x,y)=>(1-y)*(F*(1-x)+r*x)+y*(l*(1-x)+b*x);
    const targets=["A と B を通る水平な 2.5 V の等電位線を作り、C を 6.5 V にします。",
      "中心 O を 6 V にして、中心の電場をゼロにします。","A から B、C から D はともに 2 V 下げ、A から C は 3 V 上げます。"];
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
      prompt:"一様な正方形の導電紙です。各辺の電位は隣り合う角の間で直線的に変わり、左上は固定で "+F+" V。"+targets[v],
      hint:"横と縦の各直線上で電位は一定の割合で変わります。まず同じ高さの左右の辺の電位を計算し、次に横の位置で内分します。"+
        ["同じ列の左右2点が等電位なら、その横一列はどうなりますか？","中心の左右、次に上下の変化を比べます。電位が等しいことと電場がゼロであることはどう違いますか？","2列とも右向きに同じだけ下がるなら、上辺と下辺の電位差にはどんな関係がありますか？"][v],
      why:"この境界条件では横と縦の各直線上で電位が直線的に変わります。等電位線の密度は電場の強さを表します。等電位線が交差する点で電場の向きはどうなりますか？",
      axes:["右上隅（V）","左下隅（V）","右下隅（V）"].map((label,i)=>({label,choices:series(0,12,2),rail:true,start:[4,2,1][i]})),
      motion:{ms:3100,labels:["上辺の電位を読む","中心のプローブを通過","上下の列を比較"]},
      gesture:"3か所の角の電極を上下に動かします。各辺を4等分し、上から走査します。金色の線は "+(v===0?"2.5":"6")+" V、立体図では高さが電位です。",
      action:"等電位線を走査",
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
        const note=["A、B、C は "+[a,b,c].join("、")+" V。","中心 "+o+" V。水平と垂直の中心線を右向き、下向きに進むと電位の変化は "+sign(dx)+"、"+sign(dy)+" V。",
          "A→B、C→D、A→C の変化は順に "+[b-a,d-c,c-a].map(sign).join("、")+" V。"][v];
        return [ok,note+(ok?["横一列が等電位でも下段には左右差があります。","2本の中心線はともに等電位線で、交点だけで電場がゼロです。","上下の列の電位勾配が一致します。"][v]:
          [a!==b?"A と B の列のどちらの端が高いか比べます。":"この列は等電位です。上下の列の電位を別々に調べます。",
            o!==6?"中心の電位は四隅の電位の平均です。":"中心の電位は合っています。各中心線で両端が等電位か確認します。",
            b-a!==d-c?"2列で下がる量が違います。上辺と下辺の電位差を調べます。":"2列の変化は同じです。二つの方向でそれぞれ変化量を比べます。"][v])];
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

  kit.field("lenz","欠けた誘導パルスから磁場の配置を復元",v=>{
    const width=[2,3,1][v],record=[[-1,-1,2,1,-1,0],[null,1,-1,4,-1,1,-2],[0,null,3,-2,1]][v];
    const pulses=s=>record.map((_,j)=>(s[j-width]||0)-(s[j]||0));
    return {
      prompt:"1巻きの枠の幅は "+width+" マス、左から右へ 1 ms に1マス進みます。1マスは 10 cm²、手前向きが正、軌道外の磁場はゼロです。4マスの磁場を復元します。誘導電圧は順に  "+
        record.map(n=>n==null?"?":sign(n)).join("、")+" mV。",
      hint:"各ステップの起電力（mV）は枠から出る磁場と入る磁場の差（mT）です。同時に出入りするマスはどれですか？磁場のない場所に戻ると全パルスの和はどうなりますか？",
      why:"枠内の磁束が増すと起電力は負です。枠幅を2倍にすると、前端が入るときの最初のパルスも2倍になりますか？",
      axes:[1,2,3,4].map(i=>({label:"B"+i+" (mT)",choices:series(-2,2),start:2})),
      motion:{ms:3400,labels:["ループが磁場の手前に","進入と退出を比較","磁場から完全に出る"]},
      gesture:"マスを押すか上下に動かして磁場を変えます。⊙ は手前、⊗ は奥向きです。下の白線は記録、疑問符は欠測です。",
      action:"枠を走査",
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
          (first<0?"既知のパルスが全て一致し、電圧の時間積分はゼロです。":
          first<width?"最初は枠から出るマスがありません。入る側の符号を確認します。":
          first>=4?"最後は出るマスだけです。終端から逆算します。":
          "同時に出入りする2マスの磁場の差を調べます。逆向きなら大きなパルスを生じ得ます。")];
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

  kit.field("ampere-force","磁場の境界をまたぐ導線を曲げる",v=>{
    const A=[.5,.5,-.5][v],B=[-.5,-1,1][v];
    function bend([x,y,I]){
      const X=10*I*y*(A-B),Y=-10*I*(A*x+B*(12-x));
      return {X,Y,length:Math.hypot(x,y)+Math.hypot(12-x,y)};
    }
    return {
      prompt:"両端は同じ高さで 12 cm 離れ、曲げる点は縦の境界と連動します。左右の磁場は "+sign(A)+"、"+sign(B)+
        " T、手前向きが正です。2 A 流し、"+["合力を右に 40、上に 60 mN とします。","合力を左に 90、上に 30 mN とし、線の長さを 13.5 cm 以下にします。",
        "合力を右向きだけで 85 mN 以上、線の長さを 14 cm 以下にします。"][v],
      hint:"電流の向きに各部分の変位 (dx,dy) cm を取ります。B は手前を正とし、各部分の力は 20B(dy,−dx) mN です。まず鉛直成分の分担を調べます。",
      why:"一様な磁場では合力は両端の変位で決まります。ここで曲げる点が合力を変えるのはなぜですか？全体が同じ磁場なら水平の合力を得られますか？",
      axes:[{label:"境界 x（cm）",choices:series(1,11),rail:true,start:5},
        {label:"曲げる点 y（cm）",choices:series(-4,4),rail:true,start:4},
        {label:"電流の向き",choices:[[2,"左 → 右"],[-2,"右 → 左"]]}],
      motion:{ms:2750,labels:["導線を 2 区間に分ける","左の区間の力を描く","右の力を加え合成"]},
      gesture:"金色の玉をつかんで導線を曲げる。1 目盛りは 1 cm。銀色の留め具で左右の幅だけを変える。右下で電流を反転。測定後の青と赤の矢印は順に左と右にある部分が受ける力で、緑は合力。",
      action:"通電して測定",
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
          (ok?"両側の磁力で指定の合力を作れました。":length>[99,13.5,14][v]?"線が長すぎます。高さの差を小さくするか、境界の位置を変えます。":
          Y!==[60,30,0][v]?"境界を左右に動かし、鉛直成分を先に調整します。":"鉛直成分が一致しました。曲げる点の高さだけで水平成分を変えられます。")];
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

  kit.field("tangent-galvanometer","磁針の背面鏡を校正",v=>{
    const pair=[[1.62,-1.62],[1.9,-1.18],[.7,-2.15]][v];
    const angles=([d,c,b])=>[Math.atan((c+b)/60),Math.atan((b-c)/60)];
    const marks=s=>angles(s).map(a=>s[0]*Math.tan(2*a));
    return {
      prompt:"北向きの地磁気は 60 μT、東向き成分はバイアス磁場と ± コイル磁場の和です。針が θ 回ると反射光は 2θ 回ります。スクリーンでは南を正とします。正逆通電時の光点の位置を順に "+
        pair.join("、")+" cm にします。各 ±0.02 cm。",
      hint:"tan θ は東向き成分の合計を60で割った値で、光点の位置はスクリーンまでの距離と tan(2θ) の積です。逆転で対称にならないときは何を変えますか？",
      why:"偏角は電流に比例しませんが、小さな回転も鏡で大きな変位にできます。光点の間隔だけでバイアス磁場の東西を判別できますか？",
      axes:[{label:"スクリーン距離（cm）",choices:series(3,10),rail:true,start:3},
        {label:"コイル磁場（μT）",choices:[3,6,9]},{label:"東向きバイアス（μT）",choices:series(-3,3),rail:true,start:3}],
      motion:{ms:3350,labels:["通電前のコイル","順方向で光点を測る","逆方向で再度確認"]},
      gesture:"白いスクリーンを左右に動かし、右上のコイルで場の強さ、右下の磁石でバイアスを調整します。青は正接続、赤は逆接続です。",
      action:"両方向で反射",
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
          (ok?"両方の反射光が命中しました。":Math.abs(high)>.07?
          (high>0?"中点が高すぎます。東向きのバイアスを減らします。":"中点が低すぎます。東向きのバイアスを増やします。"):
          "間隔を比較します。スクリーンを遠ざけるか、コイル磁場を強くすると間隔が広がります。")];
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

  kit.field("solenoid-field","同軸二重巻きの巻数設計",v=>{
    function winding([a,b,s]){
      const I=6/(a+2*b),field=t=>.2*pi*I*(a+t*b);
      return {I,B:field(s),after:field(-s),P:I*6};
    }
    return {
      prompt:"同軸の長いソレノイドは各 20 cm で、6 V に直列接続します。100巻き当たり内側は 1 Ω、外側は 2 Ω です。"+
        ["磁場は 2.36 ± 0.01 mT、発熱は 3 W 以下です。","+0.94 mT の背景磁場を ±0.01 mT まで打ち消し、合計800巻き以内にします。",
          "外側の反転前後で 1.51、3.02 mT（±0.01）、発熱は 4 W 以下です。"][v],
      hint:"内側の磁場を正とします。内外の巻数を 100a、100b とすると電流は 6/(a+2b) A、理想的な合成磁場は約 0.2πI(a±b) mT です。逆巻きでも抵抗は打ち消せません。",
      why:"巻数比を保って両方の巻数を増やすと電流が減ります。定電流電源に替えても磁場と発熱の関係は同じですか？",
      axes:[{label:"内側（100巻き）",choices:series(1,6)},{label:"外側（100巻き）",choices:series(1,6)},
        {label:"外側の巻く向き",choices:[[1,"同方向"],[-1,"逆方向"]]}],
      motion:{ms:3200,labels:v===2?["直列電流を確認","元の巻き方の合成磁場","外側を逆接続して比較"]:["直列電流を確認","内側の磁場を測る","ベクトルを足して合成"]},
      gesture:"2本を分けて示しています。上下の管を左右になぞって巻数を変え、右下で外側の方向を反転します。試験時は重ねます。",
      action:"重ねて通電",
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
          (ok?"磁場と巻線の条件が一致しました。":meet?"巻数比は合っています。両方の巻数を同じ倍率で変えます。":
          v===1&&B>=0?"合成磁場が負になるよう、外側を逆巻きにして内側より強くします。":
          v===2&&B>=after?"反転前が弱いので、最初は互いに打ち消す向きにします。":"内外それぞれの巻数を増やしたときの磁場と抵抗の変化を比べます。")];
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

  kit.field("halflife","混入物による年代測定の偏り",v=>{
    const goal=[[40,32.5],[34.375,4.375],[27.5,7.5]][v];
    const layer=j=>[24+32*j,144-112*2**(-j)];
    const rack=(j,r)=>[357+r*Math.sin(j*pi/10),100-r*Math.cos(j*pi/10)];
    function blend([age,pct]){
      const old=100*2**(-age),f=pct/100,g=v===0?f/2:f;
      return [old*(1-f)+(v===2?50:100)*f,old*(1-g)+(v===0?100:0)*g];
    }
    return {
      prompt:"同年齢の試料の初期比放射能は100、半減期は千年です。"+["A に新しい物質、B にその半分の質量割合で新しい物質を混ぜます。",
        "A に新しい物質、B に同じ割合で放射能ゼロの物質を混ぜます。","A に比放射能50の物質、B に同じ割合で放射能ゼロの物質を混ぜます。"][v]+
        "現在の値は "+goal.join("、")+" です。元の年齢と A の混入質量割合を求めます。",
      hint:"比放射能は単位質量当たりの放射能です。混入物を最終質量の f とすると元の試料は 1−f です。2つの差から混入前の比放射能を求めます。",
      why:"少量の新しい物質で古い試料が若く見えることがあります。A だけなら、どのような割合と年齢の組が近い値を示しますか？",
      axes:[{label:"年齢（千年）",choices:series(0,6),rail:true,start:1},
        {label:"A の混入率（%）",choices:series(0,60,10),rail:true}],
      motion:{ms:3600,labels:["同じ年代の試料から開始","半減期に従って減衰","混入後に再計算"]},
      gesture:"左図で半減期の何倍が過ぎたかを選ぶ。右の金色の弧に沿って外周 A を回し、同じ質量の別の物質と入れ替える。内周 B も連動する。1 区画は 5 %、斜線は放射能がない物質。",
      action:"比放射能を測定",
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
          (ok?"同じ年齢で両試料の値を説明できました。":v===0?"A が B より大きい分を B からもう一度引くと、元の試料の現在の比放射能がわかります。":
          Math.abs(m[0]-m[1]-goal[0]+goal[1])<1e-8?"測定値の差が一致しました。年代を変えると両方の値が動きます。":
          "両方に同じ質量割合の元試料が残るので、差は混入物だけで決まります。")];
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

  kit.field("cathode-ray-em","らせんで二つの標的を狙う",v=>{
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
      prompt:"電子の比電荷の大きさは 1.76×10¹¹ C/kg、軸方向と横方向の速さは順に 1.76×10⁶、0.88×10⁶ m/s です。"+
        ["左下を通ってから軸に戻します。","軸に戻ってから右上を通します。","どちらも軸から外れています。回転方向に注目します。"][v]+"両方の中心からそれぞれ 0.12 cm 以内にします。",
      hint:"出口から電子銃を見ます。B を mT で表すと、軸方向に 1 cm 進むごとに横方向の速度が B ラジアン回転します。正は反時計回りで、投影半径は 0.5/|B| cm です。"+
        ["1周で軸に戻ります。投影が半周すると変位と横方向の初速度が直交します。","まず最初の面で軸に戻し、その先の距離が何周分かを考えます。","まず磁場で軸からの距離を調整します。初速度の向きを変えると投影全体が回転します。"][v],
      why:"磁力で向きが変わるのは横方向の速度だけで、軸方向の速度は一定です。磁場を反転してから電子銃を回すと、どんな場合に両方の標的に再び当たりますか？",
      axes:[{label:"横速度の向き（°）",choices:series(0,345,15),rail:true},
        {label:"軸方向の磁場 B（mT）",choices:fields,start:9,rail:true}],
      motion:{ms:3300,mid:distances[0]/distances[1],labels:["電子が軸から出発","第1面での位置を読む","第2面での位置と比較"]},
      gesture:"左の初速度の矢印を回し、下の磁場の端子を動かします。出口から電子銃を見て右が 0°、上が 90° です。表示は標的の中心からの距離です。",
      action:"軸に沿って追跡",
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
        return [ok,"標的 A、B の中心から順に "+distance(a)+"、"+distance(b)+" cm。"+
          (ok?"両方の断面で標的に当たりました。":v<2&&(v===0?!second:!first)?"軸上の標的からずれています。飛行時間と回転周期を比較します。":
            v<2?"軸に戻りました。初速度の矢印を回すと、もう一つの点はどんな軌跡を描きますか？":
            first||second?"片方だけに当たりました。軸から見た2点の間の角度を比較します。":"軸からの距離を比べます。初速度の矢印を回すと向きは変わりますが、距離は変わりません。")];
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

  kit.field("capacitor","電源を外して誘電体を動かす",v=>{
    function slide([a,b]){
      const Ci=10+5*a,Cf=10+5*b,Q=12*Ci,U=Q/Cf;
      return {Q,U,E:Q*U/2};
    }
    return {
      prompt:"平行板コンデンサーは空気で 10 μF、全て充填すると 40 μF です。各マスの面積は同じです。12 V につないでから外し、誘電体を動かします。"+
        ["最後に 8 V、蓄積エネルギー 900 μJ 以上です。","最後に 24 V、極板1枚の電荷の大きさは 360 μC です。",
          "最後の電圧は 9 V 以下、エネルギーは空気で 12 V に接続したときと同じです。"][v],
      hint:"誘電体の部分と空気部分は並列で、1マス増すと 5 μF 増えます。電源を外すと Q = CV は一定です。最後のエネルギーは QV/2 で求めます。",
      why:"電源を外して誘電体を引き出すと電場のエネルギーが増すことがあります。電池がないのにどこからエネルギーが来ますか？",
      axes:["切り離し前（マス）","切り離し後（マス）"].map(label=>({label,choices:series(0,6),rail:true,start:3})),
      motion:{ms:2900,mid:0.3,labels:["電源につないで充電","切り離して電荷を保つ","誘電体を動かし電圧を比較"]},
      gesture:"上のレールで充電時の位置を選び、極板間へ下ろして紫の板を終点まで動かす。紫の板だけでも動かせる。金色の破線は切り離した位置、白い点は極板上の自由電荷。",
      action:"外して移動",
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
          (ok?"電源を外した後も電荷が保たれ、目標の状態に達しました。":v===1&&Q!==360?"上の金色の留め具だけを動かし、まず切り離すときの電気量を合わせよう。":
          v!==1&&U>=12?"電圧を下げるには切り離した後に容量を増やします。":
          v===2?"QV を空気で接続したときの値と比べ、電圧の低下分を電荷の増加で補います。":
          "切り離し前後の容量比を目標の電圧比に合わせ、エネルギーを確認します。")];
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

  kit.field("meter-loading","パルスの立ち上がりと平坦部を正しく測る",v=>{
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
      prompt:"理想電源の入力を 0 から "+E+" V に変えます。プローブの並列 RC と、1 MΩ に "+caps.join(" または ")+" pF を並列につないだ計器を直列に接続します。"+
        ["変化の直後から定常状態まで 2 ± 0.04 V に保ってください。","常に −1.2 ± 0.05 V 以内で、定常電流の大きさは 1.2 μA 以下とします。","同じ設定で 2 種類の計器につなぎ替え、どちらも常に 2 ± 0.2 V に保ってください。"][v],
      hint:"定常状態では抵抗の分圧を考えます。変化の直後は直列のコンデンサーに等量の電荷がたまり、容量の小さいほうに高い電圧がかかります。波形は初期値から定常値へ単調に近づきます。",
      why:"プローブと計器で RC の積が等しいと、コンデンサーと抵抗の分圧比が一致します。容量の大きいケーブルに交換して調整しなかったら、波形の先端は盛り上がりますか、へこみますか。",
      axes:[{label:"プローブ R（MΩ）",choices:series(1,10),rail:true,start:1},
        {label:"調整容量 C（pF）",choices:taps,rail:true,start:taps.indexOf(14)}],
      motion:{ms:3300,labels:["変化直後の分圧","波形の変化を観察","定常値と比較"]},
      gesture:"青いリングを動かして抵抗を選び、金色のねじを回して容量を調整します。金色の帯は許容範囲です。下段には変化直後の電圧、定常電圧、定常電流の大きさが並びます。",
      action:"プローブで測定",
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
        return [ok,"変化直後 "+edges.map(x=>fmt(x)).join(" / ")+" V、定常時 "+fmt(dc)+" V、"+fmt(amps)+" μA。"+
          (ok?"変化の直後から定常状態まで許容範囲内です。":!stable?"まず定常状態を合わせます。充電が終わっても電圧を分けるのはどの素子ですか。":
          "定常値は合格です。変化直後の電圧の絶対値が目標より大きければプローブの容量を減らし、小さければ増やしてください。")];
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

  kit.field("rc-timer","2つのしきい値で自動点滅",v=>{
    function cycle([lo,hi,tau]){
      const on=tau*Math.log((10-lo)/(10-hi)),off=tau*Math.log(hi/lo);
      return {on,off,T:on+off,duty:100*on/(on+off)};
    }
    return {
      prompt:"10 V へ充電中は点灯し、上限で消灯して 0 V へ放電、下限で再点灯します。両区間の RC は同じです。"+
        ["点灯と消灯を等時間にし、周期を 2.77 ± 0.02 s にします。","点灯時間を 0.97 ± 0.02 s、点灯率を 64 ± 1% にします。",
        "消灯時間を 2.69 ± 0.02 s、しきい値の差を 5 V にします。"][v],
      hint:"点灯中は 10 V との差、消灯中は電圧自体が指数関数的に減ります。どちらの時間も RC に開始時と終了時の差の比の自然対数を掛けた値です。",
      why:"RC は両区間の時間を同じ倍率で変えますが、点灯率はしきい値だけで決まります。上下限を共に上げるとどちらが長くなりますか？",
      axes:[{label:"下限（V）",start:3,choices:[1,2,3,4]},{label:"上限（V）",start:1,choices:[6,7,8,9]},
        {label:"RC (s)",choices:[.5,1,1.5,2]}],
      motion:{ms:3650,labels:["充電して点灯","2 秒で点灯状態を確認","4 秒間の波形を照合"]},
      gesture:"2本の破線を上下に動かし、右側で RC を選びます。図は最初の4秒間で、緑は充電して点灯する時間です。",
      action:"点滅を開始",
      aim(x,y,s,g){
        if(g.first)g.part=x>348?2:y>83?0:1;
        if(g.part===2)return [2,3-pick((y-42)/26,4)];
        return [g.part,pick((153-y)/14-(g.part?6:1),4)];
      },
      judge(s){
        const {on,off,T,duty}=cycle(s),ok=[Math.abs(on-off)<1e-8&&Math.abs(T-2.77)<=.02,
          Math.abs(on-.97)<=.02&&Math.abs(duty-64)<=1,Math.abs(off-2.69)<=.02&&s[1]-s[0]===5][v];
        return [ok,"点灯 "+on.toFixed(3)+" s、消灯 "+off.toFixed(3)+" s · T = "+T.toFixed(3)+" s · "+duty.toFixed(1)+"%。"+
          (ok?"時間としきい値の条件が一致しました。":v===2&&s[1]-s[0]!==5?"まず上下限の差を合わせてから両方をずらします。":
          v<2&&Math.abs(duty-[50,64][v])>1?"しきい値で点灯率を変えます。RC だけでは比率は変わりません。":
          "比率や振幅は目標に近いです。RC で両区間を同じ倍率で伸縮します。")];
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

  kit.field("triboelectric","摩擦電荷で模様を作る",v=>{
    const pads=[[1,2,0,1],[-1,0,-1,-2]];
    const face=(s,k)=>s[k+2]?pads[k].slice().reverse():pads[k];
    function rub(s){
      const q=Array(8).fill(0);
      for(let k=0;k<2;k++)face(s,k).forEach((a,i)=>q[s[k]-1+i]+=a);
      return q;
    }
    return {
      prompt:"8マスの絶縁板は初め中性です。上下の布で1回ずつこすります。数字は板に残す電荷（nC）で、重なれば加算され拡散しません。"+
        ["+1、+2、−1、+1、−1、−2、0、0 の順に並べます。","左4マスの合計を +3 nC とし、全体で5マスだけ帯電させます。",
        "3、8番目だけを帯電させ、左を正、右を負にします。"][v],
      hint:"両方の布のくぼみ（0）に注目します。重なるところでは正負が等量ならゼロです。板全体の電荷は両布の電荷移動の合計で決まります。",
      why:"正味電荷がゼロでも部分的には帯電できます。絶縁板を孤立した1枚の導体に替えて布を遠ざけたら、模様は残りますか？",
      axes:["上の布の開始点","下の布の開始点"].map((label,i)=>({label,start:i?1:3,choices:series(1,5)})).concat(
        ["上の布","下の布"].map((label,i)=>({label,start:i,choices:[[0,"元の向き"],[1,"反転"]]}))),
      motion:{ms:3450,labels:["8 枠を中性に","上の布で 1 回こする","下の布の電荷を加える"]},
      gesture:"布を左右に動かして中央のマスに合わせます。左の両矢印で布を反転します。こすった後に各マスの正味電荷を示します。移動する負号 1 個が 1 nC 分の電子です。",
      action:"こすって測定",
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
        return [ok,"左4マス "+sign(left)+" nC、帯電箇所は "+n+" マス（全8マス）。"+
          (ok?"電荷分布が一致し、両布の電荷変化の合計もゼロです。":v===0?"正負が最大の2マスを先に合わせ、重なった部分を確認します。":
          v===1&&left!==3?"上の布の正電荷を左側により多く残します。":
          "両布の向きを比べます。重なる部分で電荷が打ち消されると帯電するマスが減ります。")];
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

  kit.field("current-balance","磁力が伝わるはかりを追跡",v=>{
    const seats=[[0,"はかり A"],[1,"はかり B"],[2,"外部の台"]];
    function load([wire,mag,I],dir){
      const m=[0,0,0];
      m[wire]+=24+5*I*dir;m[mag]+=80-5*I*dir;
      return m;
    }
    return {
      prompt:"導線台 24 g、磁石台 80 g、線長 20 cm、垂直な磁場 0.25 T、正接続で導線に下向きの力が働きます。g=10 m/s² です。"+
        ["正接続で A は 39 g、B は 65 g です。","逆接続にすると合計は変わらず、A から B を引いた差が 40 g 増えます。",
        "A は常にゼロ、B は正接続で 34 g、逆接続で 14 g です。"][v],
      hint:"1 A 当たりの磁力は 0.05 N で、はかりの 5 g に相当します。2台に働く力は逆向きです。どの脚からどのはかりに力が伝わるか調べます。",
      why:"導線と磁石を同じはかりで支えると磁力は相殺されます。はかりで磁力を直接測る場合、何を外部の台に置きますか？",
      axes:[{label:"導線台の脚",choices:seats},{label:"磁石台の脚",choices:seats},
        {label:"電流（A）",choices:series(1,4)}],
      motion:{ms:3250,labels:["静止時の重さを測る","順方向で両架台を測定","逆方向と比較"]},
      gesture:"上の2台を下のはかり A、B または外部の台へ動かします。右のボタンで電流を変え、測定後に両方向の記録を示します。",
      action:"反転して計量",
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
          (ok?"脚から作用と反作用が正しい位置へ伝わりました。":s[0]===s[1]?
          "両方の力が同じ場所に伝わり、磁力の変化が相殺されます。":v===1?
          "合計を一定にするには各はかりに1台ずつ置き、逆接続でどちらが重くなるか調べます。":"両方向の平均で各はかりが支える台を確認します。")];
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

  kit.field("em-polarization","2枚の偏光板で直交する光路をつなぐ",v=>{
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
      prompt:"直線偏光を回せる A、B と 90° 固定の検光子に順に通します。素子は全て理想的です。"+
        ["0° で入射し、終端に初めの光パワーの 40% 以上を残します。",
        "0° で入射し、A の後はちょうど半分、終端には初めの 34% 以上を残します。",
        "0° の入射では 7% 以下、45° では 68% 以上を通します。途中で2枚を動かせません。"][v],
      hint:"各板で電場は透過軸に射影され、パワーには角度の cos² が掛かります。通過後は偏光方向も変わります。次の角度はどの2方向の間ですか？",
      why:"偏光板を追加すると終端が明るくなることがあります。90° の回転を均等に分け、理想偏光板の枚数を増やし続けると全透過率は何に近づきますか？",
      axes:["A (°)","B (°)"].map(label=>({label,choices:series(0,165,15),rail:true})),
      motion:{ms:3450,labels:v===2?["水平偏光を入射","最初の出力を記録","45° 入射と比較"]:["入射偏光を示す","1 枚ずつ電場を投影","透過電力を比較"]},
      gesture:"2枚の円板で金色の透過軸を動かします。角度は水平から反時計回りです。下に透過率を示します。"+(v===2?"緑は 0°、青は 45° 入射です。":""),
      action:"透過を測定",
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
          (ok?"各板の射影が条件を満たしました。":v===2?"A で2つの入射方向を区別し、B で 90° までの損失を抑えます。":
          v===1&&Math.abs(a-50)>1e-8?"まず A での振幅の射影の2乗を半分にします。":
          "隣り合う方向の角度差が最大の場所を探し、回転を分散します。")];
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

  kit.field("rutherford","散乱粒子の計数を入射ビームの環状領域にさかのぼる",v=>{
    const goal=["A は 710 個以上、B は 0 個になるようにします。","期待値は B が 600 個以上、A は 160 個以下とします。","検出範囲をすべて 90° 以上にして、2 回の合計の期待値を 120～130 個にします。"][v];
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
      prompt:"半径 10 の一様な円形ビームです。単一の原子核による散乱角は θ = 2 arctan(k/b) で、b は衝突径数です。A、B に各 1000 個が入射し、k はそれぞれ 2、4 です。"+goal,
      hint:"検出角の両端から衝突径数 b を逆算し、ビーム半径を超える値は 10 とします。個数の期待値は環状領域の面積に比例します。"+
        ["最も外側を通る粒子の散乱角はどちらが大きいですか。","B の外周を多く含めながら、A の環状領域が広がりすぎないようにしてください。","大きな角度に対応する環状領域はビームの中心に近づきます。"][v],
      why:"環状検出器は軸の周りの全方向から粒子を受けます。同じ角度幅でも、大角度で散乱するのはふつう中心近くの小さな環の中の粒子だけです。ビームの中心が密なら、期待値はどう変わりますか。",
      axes:[{label:"検出器の中心角（°）",choices:series(20,160,5),rail:true,start:14},
        {label:"角度の半幅（°）",choices:series(2,20,2),rail:true,start:1}],
      motion:{ms:3500,labels:["正面衝突の向き","面積の半分まで走査","二つの計数を比較"]},
      gesture:"半円に沿って青い検出器を動かし、下の金色の端を引いて半幅を調整します。右図は入射ビームの断面で、色のついた環が検出される粒子に対応します。",
      action:"ビームを走査",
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
        return [ok,"A "+a.toFixed(2)+" · B "+b.toFixed(2)+" · Σ "+(a+b).toFixed(2)+" 個。"+
          (ok?"環状領域の面積から得た期待値は条件内です。":
          v===0?(b>0?"B の散乱角が検出範囲に入りました。B の最小散乱角と検出角の上限を比べてください。":"A の個数が足りません。外周がすべて含まれているか確認してください。"):
          v===1?(b<600?"B が足りません。環状領域を外へ広げてみてください。":"A が多すぎます。B の外周を含み、A の外周を避けられる角度を探してください。"):
          lo<90?"まだ前方を含んでいます。0° に近い側の境界を確認してください。":
          a+b<120?"後方散乱の計数が少なすぎます。検出角を 90° に近づけるか、幅を広げてください。":"後方散乱の計数が多すぎます。検出角の幅を狭めるか、180° に近づけてください。")];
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

  kit.field("radiation-shielding","透過投影から4マスの素材を復元",v=>{
    const background=v===1?4:0;
    const target=[[8,32,16,16,48.03],[20,20,8,68,22.02],[64,4,16,16]][v];
    const rays=["→1","→2","↓1","↓2",v===1?"↙":"↘"];
    function counts([a,b,c,d]){
      const depth=[a+b,c+d,a+c,b+d];
      if(v!==2)depth.push(Math.SQRT2*(v?b+c:a+d));
      return depth.map(n=>128*2**(-n)+background);
    }
    return {
      prompt:"細いビームのシミュレーションです。入射は128、背景は "+background+" です。各マスは一辺を通る半価層の数です。各ビームが白の値（±0.05）に合うよう4マスを復元します。"+
        (v===2?"左下が最も厚いことがわかっています。":"斜めのビームは対角線を通り、各マスの経路は一辺の √2 倍です。"),
      hint:"まず背景を引きます。半分になるごとに半価層が1層増えます。横と縦では2マスの和だけがわかります。個々のマスに分けるには何が必要ですか？",
      why:"構造が違っても縦と横の投影が同じことがあります。さらに細分化したとき、どの方向のデータを加えると区別しやすくなりますか？",
      axes:["左上","右上","左下","右下"].map(label=>({label,choices:series(0,3)})),
      motion:{ms:3800,mid:v===2?.5:.4,labels:v===2?["水平方向から入射","横方向の 2 投影を取得","縦方向の投影で復元"]:["最初の行に入射","横方向の 2 投影を照合","最後の斜めの線を追加"]},
      gesture:"マスを押して素材を変えます。→ は上から順、↓ は左から順です。右列は測定後の期待計数です。下線は背景を引いた信号を表します。",
      action:"投影を照合",
      aim(x,y,s,g){
        if(!g.first||x>205)return null;
        const k=(x<111?0:1)+(y<102?0:2);
        return [k,(s[k]+1)%4];
      },
      judge(s){
        const m=counts(s),bad=m.findIndex((n,k)=>Math.abs(n-target[k])>.05);
        const ok=bad<0&&(v!==2||s[2]>Math.max(s[0],s[1],s[3]));
        return [ok,m.map(n=>Math.round(n*100)/100).join("、")+"。"+
          (ok?"全てのビームが一致し、4マスの分布が決まりました。":bad<0?"縦横は合っていますが、左下が最大になっていません。対角線ごとに増減を逆にします。":
          bad===4?"縦横は合っています。一方の対角の組に1層ずつ加え、他方から1層ずつ引くと縦横の和を保てます。":
          rays[bad]+(m[bad]>target[bad]?" が明るすぎます。経路上の半価層を増やします。":" が暗すぎます。経路上の半価層を減らします。"))];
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

  kit.field("geiger-statistics","時刻のずれから真の同時計数を探す",v=>{
    const delays=[[2,3,2,4,3],[-4,-1,-2,-5,-3],[3,5,4,1,5]][v];
    const min=v===2?4:5,rate=v===1?500:1000;
    const X=dt=>218+16*dt;
    function measure([shift,half]){
      const hits=delays.map(d=>Math.abs(d+shift)<=half);
      return {hits,n:hits.filter(Boolean).length,random:2e-6*half*rate*1000};
    }
    return {
      prompt:"5対の校正パルスで B−A は "+delays.join("、")+" μs です。独立な背景計数は毎秒 "+rate+
        "、1000回です。B と同時計数窓を調整して少なくとも "+min+" 対を検出し、偶発同時計数の期待値を毎秒2回以下にします。",
      hint:"半幅 h の窓は境界を含みます。時間差に B の移動量を足した値を ±h 以内にします。A の背景パルスごとに長さ 2h の区間で B と重なるので、秒に直して両背景率を掛けます。",
      why:"窓を狭めると偶発同時計数は減りますが、時間の揺らぎが大きい真の事象も逃します。両背景率が2倍になったら、偶発率を保つには窓幅を何分の1にしますか？",
      axes:[{label:"B の移動量（μs）",choices:series(-6,6),rail:true,start:6},
        {label:"半幅 h（μs）",choices:series(.5,3,.5)}],
      motion:{ms:3300,labels:["元のパルスから開始","B を平行移動","窓ごとに事象を照合"]},
      gesture:"上段のどのピークでもつかんで左右に動かすと、B 全体が移動する。下段は 4 倍に拡大した図。金色の端を左右どちらか動かすと時間窓が対称に広がり、狭まる。境界上も含める。",
      action:"時間を照合",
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
        return [ok,"検出 "+n+" / 5、偶発の期待値 "+fmt(random)+" /s。"+
          (ok?"対の数と偶発率が条件を満たしました。":random>2?"偶然の対が多すぎます。まず窓を狭めます。":
          "全ての時間差を比較し、同じ移動量で多くの差をゼロに近づけます。")];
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

  kit.field("nuclear-chain-reaction","同じ平均でも途切れる確率は違う",v=>{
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
      prompt:"抽象的な分枝モデルで、各事象が8等分の区画を独立に1つ選びます。数字は次世代の事象数です。"+
        ["1個から始め、平均1個を生み、第3世代でゼロになる確率を 46〜50% にします。",
        "1個から始め、平均 1.125 個を生み、第2世代でゼロになる確率を 45% 以上にします。",
        "2個から始め、平均 0.875 個を生み、第3世代でゼロになる確率を 27〜29% にします。"][v],
      hint:"1個から始めて前の世代でゼロの確率が p なら、0、1、2を引いたときの寄与は 1、p、p² です。p=0 から各世代で加重平均を求めます。独立な2個から始めるときは両方ともゼロになる必要があります。",
      why:"平均値は多数回試したときの傾向です。1を2つ、0と2に置き換えると平均は変わりませんが、短期で途切れる確率はどうなりますか？",
      axes:[{label:"0の区画数",choices:series(0,4)},{label:"2の区画数",choices:series(0,4)}],
      motion:{ms:3600,mid:0.6666666666666666,labels:["8 区画の確率を確認","第 2 世代まで計算","第 3 世代の消滅確率"]},
      gesture:"円盤の左半分で 0 の区画数、右半分で 2 の区画数を決める。左の 1 から右の 1 にドラッグすると 0 と 2 に置き換わり、2 から 0 へ戻すと元に戻る。平均 μ に注目。",
      action:"3世代を計算",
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
        return [ok,"μ = "+mean+"。各世代でゼロになる確率は "+p.map(n=>n.toFixed(2)+"%").join("、")+"。"+
          (ok?"平均と途切れる確率が条件を満たしました。":mean!==m?"2の区画数と0の区画数の差で平均が決まります。":
          "平均は合っています。0と2を同時に1区画ずつ増減し、ゼロになる確率を比べます。")];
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
