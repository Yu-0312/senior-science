(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart}=kit.inquiryMech;
  const {abs,sin,cos,tan,sqrt,min,max,round,PI,hypot,atan2}=Math;

  register("work-power","讓兩條繩都維持原功率",
    "找一快一慢兩次等功率的牽引。改由這兩股力一起拉著等速斜行的平台，兩條繩都維持原來的角度與張力。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"要兩次拉力功率相同，試著讓速度加倍，同時減少水平拉力。"};
    const angles=rows.map(r=>deg([0,30,45,60,45,60][r.x]));
    const out=(i,j)=>angles.map(q=>.4*(i*cos(q)+j*sin(q)));
    const X=i=>47+3.8*i,Y=j=>205-3.8*j;
    return {
      keys:rows.map(r=>r.k),
      ask:"從左下出發。把平台拖到 5 s 的終點，讓每條 20 N 拉繩的功率和各自實測值相差不超過 0.2 W。",
      hint:"把平台位移投影到每一條繩上。上升時斜繩的鉛直分力也做功，水平繩只看水平移動。",
      axes:[scale("水平前進",60,16,i=>i/10," m"),scale("升高",34,0,j=>j/10," m")],
      grips:a=>[xy(a,0,1,60,34,X(0),Y(0),3.8,-3.8)],
      draw([i,j],t){
        for(let k=0;k<=65;k+=5)L(X(k),Y(0),X(k),Y(34),steel,1);
        for(let k=0;k<=35;k+=5)L(X(0),Y(k),X(68),Y(k),steel,1);
        const [x,y]=[X(i),Y(j)];
        for(const q of angles){
          const u=i*cos(q)+j*sin(q),b=q?gold:blue;
          L(x,y,X(u*cos(q)),Y(u*sin(q)),dim,1.3,true);
          A(X(0),Y(0),X(47*cos(q)),Y(47*sin(q)),b,2.5);
          C(X(u*cos(q)),Y(u*sin(q)),4,b);
          W(399,q?48:134,q?"60°":"0°",b,18);
          W(399,q?79:165,n(u/10)+" m",b,18);
        }
        L(X(0),Y(0),x,y,mint,3);R(X(i*t)-16,Y(j*t)-12,32,24,steel,mint,4);
        W(185,225,i/10+" m   ↑ "+j/10+" m",ink,17);
      },
      live:([i,j])=>text("向右 @0 m，升高 @1 m。兩條繩方向的有效位移依序為 @2、@3 m。",i/10,j/10,...out(i,j).map(v=>n(v/4))),
      judge([i,j]){
        const p=out(i,j),ok=rows.every((r,k)=>abs(r.ys[0]-p[k])<=.2);
        return {ok,note:text(ok?"兩條繩分別提供 @0、@1 W。平台上升讓斜繩的鉛直分力也做正功。":"現在兩條繩分別提供 @0、@1 W。沿繩投影除以 5 s，才是各自要用的速度分量。",...p.map(v=>n(v)))};
      }
    };
  });

  register("work-energy","趁有餘力，先存再還",
    "找兩個動能相同但位置不同的取樣點。在兩點間加一個無損儲能輪，讓小車全段維持入段速率。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"在拉力比阻力大和比阻力小的兩側，找出同一個動能讀值。"};
    const [a,b]=rows,L0=b.x-a.x,peak=(a.x+b.x)/2,capacity=5+10*peak-peak**2-(a.ys[0]+b.ys[0])/2;
    const at=i=>a.x+i*L0/40,X=i=>36+5.2*i,Y=i=>119-11*(10-2*at(i));
    const fly=arc(40,367,113,76,130,410);
    return {
      keys:rows.map(r=>r.k),
      ask:"左邊移動切換夾，指定儲能輪何時改成送回能量。右邊轉出剛好夠用的最小容量，不要把小車原有的動能也存進去。",
      hint:"看淨力在哪裡變號。正功暫存，負功由輪補回。力與位置圖中，零線上方的三角形面積有多大？",
      axes:[scale("收放切換位置",40,0,at," m"),scale("儲能輪容量",40,2,j=>j/4," J")],
      grips:()=>[rail(0,line(40,X(0),119,X(40),119)),rail(1,fly,gold)],
      draw([i,j],t){
        W(141,20,"F (N)",ink,17);
        P([[X(0),119],[X(0),Y(0)],[X(20),119]],mint,2,"#153d39",true);
        P([[X(20),119],[X(40),Y(40)],[X(40),119]],gold,2,steel,true);
        L(X(i),47,X(i),188,ink,2);ticks(line(40,X(0),119,X(40),119),2,10,5);
        C(X(40*t),Y(40*t),4,ink);
        W(58,213,a.x+" m",mint,18);W(225,213,b.x+" m",gold,18);
        C(367,113,57,steel,dim);
        for(let k=0;k<6;k++){
          const q=k*PI/3+t*2*PI;
          L(367,113,367+53*cos(q),113+53*sin(q),dim,3);
        }
        dial(fly,367,113,j,4,gold);W(367,216,j/4+" J",gold,19);
      },
      live:([i,j])=>text("到 @0 m 切換，此處原合力 @1 N，儲能輪容量 @2 J。",n(at(i),3),n(10-2*at(i)),j/4),
      judge([i,j]){
        if(abs(10-2*at(i))>.001)return {ok:false,note:text("切換處原合力 @0 N。輪子應在多餘推力消失時才改成補力。",n(10-2*at(i)))};
        const ok=abs(j/4-capacity)<.001;
        return {ok,note:text(ok?"輪子先存 @0 J 再還回同樣多。兩端動能都是 @1 J，中間原本有多餘的功。":"選定容量 @0 J，入段動能 @1 J。輪子只要收下這段新增加的動能。",j/4,a.ys[0])};
      }
    };
  });

  register("energy-track","一道煞車片，兩個等速點",
    "夾出剛好到頂與前一檔。高處放車那趟在下坡設光閘，低處那趟在過谷上坡後設光閘，讓兩閘測到相同速率。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"找相鄰兩次，低處放車不足，高一檔剛好能到山頂。"};
    const [a,b]=rows,G=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const path=(k,i)=>[k?266+172*sqrt(i/24):214-172*sqrt(i/28),196-5.6*i];
    const slopes=[seq(28,i=>path(0,i)),seq(24,i=>path(1,i))];
    return {
      keys:rows.map(r=>r.k),
      ask:"兩閘都要截到動能 4.9 J 的瞬間。沿兩坡拖動，左閘用較高的放車點，右閘用較低的放車點。",
      hint:"用兩次餘量差除以放車高度差，求每公尺能量。左閘還沒過煞車片，右閘已耗掉 9.8 J。",
      axes:[scale("下坡光閘高度",28,1,i=>i/8," m"),scale("上坡光閘高度",24,1,j=>j/8," m")],
      grips:()=>[rail(0,slopes[0]),rail(1,slopes[1],gold)],
      draw([i,j],t){
        L(214,196,266,196,red,9);W(240,223,"−9.8 J",red,17);
        for(const [k,r] of [b,a].entries()){
          const p=slopes[k],q=k?j:i,col=k?gold:mint,[x,y]=p[q];
          P(p,dim,7);P(p,col,2);ticks(p,1,4,6);
          const [u,v]=p[round(k?min(q,22)*t:28-(28-q)*t)];
          C(u,v-8,6,ink,col);
          P([[x-11,y+9],[x-11,y-18],[x+11,y-18],[x+11,y+9]],col,2);
          W(178+k*124,30,"h₀ "+r.x+" m",dim,17);
          W(178+k*124,66,q/8+" m",col,19);
        }
        W(240,102,"K = 4.9 J",ink,18);
      },
      live:([i,j])=>text("左閘離谷底 @0 m，尚未煞車。右閘離谷底 @1 m，已過煞車片。",i/8,j/8),
      judge([i,j]){
        const left=G*(b.x-i/8),right=G*(3-j/8)+a.ys[0];
        if(right<0)return {ok:false,note:text("低處出發的車差 @0 J 才能到右閘。這是還缺的能量，車不會帶著負動能通過。",n(-right))};
        const ok=abs(left-4.9)<.001&&abs(right-4.9)<.001;
        return {ok,note:text(ok?"左右閘各為 @0、@1 J。出發高度和途中煞車不同，兩次可以在不同高度同速。":"左閘 @0 J，右閘 @1 J。只在已通過谷底的那趟扣掉煞車功。",n(left),n(right))};
      }
    };
  });

  register("potential","把兩個彈射管掛在同一條繩上",
    "量到目標升高量，再用同一根彈簧變更壓縮。把兩次裝置放上成對的吊座，能讓兩球最高點等高嗎？",c=>{
    const above=r=>r.ys[0]-r.z;
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.ys[0]===c.target&&abs(above(a)-above(b))>=.25&&abs(above(a)-above(b))<=2);
    if(!rows)return {need:text("找升高 @0 m 的一筆，再換鄰近壓縮量。各用高度扣壓縮，兩筆差要在 0.25 至 2 m，才能用這對吊座。",c.target)};
    const lift=i=>(i-20)/20,arm=k=>line(40,119+k*242,k?28:180,119+k*242,k?180:28);
    const gap=i=>above(rows[0])-above(rows[1])+2*lift(i);
    return {
      keys:rows.map(r=>r.k),
      ask:"抓任一管口，兩座反向等距移動。先鎖好吊座再發射，讓兩球相對地面的最高點最接近。近景只畫到彈簧回到原長的白線。",
      hint:"儀器從放手處起算升高量。球升到管口已走了壓縮的那一段，離口後還升多少？",
      axes:[scale("目標管口升高",40,20,lift," m")],
      grips:()=>[rail(0,arm(0)),rail(0,arm(1),gold)],
      draw([i],t){
        for(const [k,r] of rows.entries()){
          const col=k?gold:mint,[x,y]=arm(k)[i],s=k?-1:1;
          const u=x-52*s;
          C(u,22,10,steel,dim);L(u-10*s,22,u-10*s,y,col,2);
          L(u-10*s,y,x,y,col,2);L(x-29,104,x+29,104,dim,1.5,true);
          R(x-23,y-5,46,57,steel,col,4);L(x-23,y,x+23,y,ink,2);
          const v=y+76*r.z*(1-t);
          S(x+14*s,y+50,x+14*s,v,5,5,col);C(x+14*s,v,4,ink);
          W(242,68+k*91,(k?"Ⅱ  ":"Ⅰ  ")+n(s*lift(i))+" m",col,18);
          W(242,96+k*91,"x = "+r.z+" m",ink,17);
        }
        L(67,12,413,12,dim,2);
      },
      live:([i])=>text("目標管口升 @0 m，另一管口升 @1 m，負數表示降低。兩球各從口下 @2 和 @3 m 放手。",lift(i),-lift(i),rows[0].z,rows[1].z),
      judge([i]){
        const diff=gap(i),ok=abs(diff)<=.0501;
        return {ok,note:text(ok?"兩球最高點相差 @0 m。儀器量到的升高量不同，換成同一地面基準後就能對齊。":"最高點還差 @0 m。吊座一升一降，高度差會改變單座移距的兩倍。",n(abs(diff),4))};
      }
    };
  });

  register("conservative","走完一圈，電池少了多少？",
    "量兩條不同長度的上坡山徑。這次絞盤等速沿短徑上去、長徑下來，下降時能回收能量。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"保持終點高度不變，換一條長度不同的山徑。"};
    const [a,b]=rows,F=(b.ys[0]-a.ys[0])/(b.x-a.x),used=F*(a.x+b.x);
    const supply=F*b.x>39.2,dialPts=arc(72,354,122,97,135,405);
    const modes=["回收","供電"];
    return {
      keys:rows.map(r=>r.k),
      ask:"點下坡的接頭選回收或供電，轉右表填一圈的淨耗電能。理想絞盤，箱子回到同一位置、速率不變。",
      hint:"先用功差除以路程差找阻力。沿下坡時重力幫忙，阻力仍然阻礙運動。若阻力做功的大小超過重力做功，電池會怎樣？",
      axes:[choice("下坡接頭",modes,1),scale("全程淨耗能",72,5,i=>i," J")],
      grips:()=>[handle([0],195,134,v=>{v[0]=1-v[0];return v;},gold,{tap:true}),rail(1,dialPts)],
      draw([h,i],t){
        const pts=[[115,185],[45,134],[45,62],[115,30],[195,62],[195,134],[115,185]];
        P(pts,steel,7);A(...pts[1],...pts[2],mint,3);A(...pts[4],...pts[5],gold,3);
        if(h)A(135,134,178,134,gold,3);else A(178,134,135,134,gold,3);
        R(79,119,54,30,steel,dim,4);
        W(106,135,"±",ink,20);W(105,73,a.x+" m ↑",mint,18);W(194,36,b.x+" m",gold,18);
        W(158,215,modes[h],gold,18);
        const k=min(5,Math.floor(6*t)),f=6*t-k;
        C(...pts[k].map((v,m)=>v+(pts[k+1][m]-v)*f),5,ink);
        C(354,122,82,steel,dim);dial(dialPts,354,122,i,6,mint);W(354,184,i+" J",ink,20);
      },
      live:([h,i])=>text("下坡接頭設為@0，整圈電池少 @1 J。上坡輸入 @2 J。",modes[h],i,a.ys[0]),
      judge([h,i]){
        if(!!h!==supply)return {ok:false,note:text("長徑下坡時重力提供 39.2 J，阻力耗去 @0 J。多出的可回收，不足才需供電。",n(F*b.x))};
        const ok=abs(i-used)<.001;
        return {ok,note:text(ok?"全程耗去 @0 J。重力做功一正一負相消，兩段阻力功都不能收回。":"目前設定全程耗去 @0 J。請把兩段路長都算進阻力功，重力位能回到原值。",i)};
      }
    };
  });

  register("work-angle","六段換向滾筒",
    "先量兩個角度，對 3 m 位移各做等大反向、大小超過 100 J 的功。把這兩種拉法排到六段輸送帶上。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<-100&&b.ys[0]===-a.ys[0]);
    if(!rows)return {need:"一次讓力偏右，一次偏左。兩次功相加為零，每次的大小都要超過 100 J。"};
    const len=[1,1,2,2,1,1],stops=[0,1,2,4,6,7,8],limit=rows[1].ys[0];
    const edge=u=>deg(45*u-90),at=(u,r)=>[137+r*cos(edge(u)),122+r*sin(edge(u))];
    const account=a=>{let w=0;return a.map((j,k)=>w+=rows[j].ys[0]*len[k]/3);};
    const stages=["第 1 區","第 2 區","第 3 區","第 4 區","第 5 區","第 6 區"];
    return {
      keys:rows.map(r=>r.k),
      ask:text("從最上端順時針讀。點扇區翻轉拉法，窄區 1 m、寬區 2 m。累積功從零開始，全程不低於零、不高於 @0 J，最後歸零。",limit),
      hint:"箱子一路向右。每段功是原 3 m 紀錄按路長縮放，換向時反號。先試哪種排列能撐過兩段長區。",
      axes:stages.map(label=>choice(label,rows.map(r=>r.x+"°"))),
      grips:()=>len.map((l,k)=>handle([k],...at(stops[k]+l/2,76),a=>{
        a[k]=1-a[k];return a;
      },mint,{tap:true,radius:29,mark:false,name:stages[k]})),
      draw(a,t){
        C(137,122,107,steel,dim,2);
        for(const [k,l] of len.entries()){
          const u=stops[k],b=a[k]?mint:gold,q=deg(rows[a[k]].x),[x,y]=at(u+l/2,76);
          L(...at(u,40),...at(u,107),ink,1.6);C(x,y,22,bg,b,2);
          A(x-14*cos(q),y+14*sin(q),x+14*cos(q),y-14*sin(q),b,2.7);
        }
        C(137,122,37,bg,dim);A(119,122,155,122,ink,3);
        C(...at(8*t,105),5,ink);
        const X=d=>279+21*d,Y=w=>121-39*w/limit;
        L(X(0),Y(0),X(8),Y(0),dim,2);L(X(0),Y(limit),X(8),Y(limit),red,2,true);
        const w=account(a);
        P([[X(0),Y(0)],...w.map((v,k)=>[X(stops[k+1]),Y(v)])],blue,3);
        W(365,29,n(w[5])+" J",ink,19);
      },
      live:a=>text("六區走完，累積功依序為 @0 J。",account(a).map(v=>n(v,1)).join(" / ")),
      judge(a){
        const w=account(a),k=w.findIndex(v=>v<-.0001||v>limit+.0001);
        if(k>=0)return {ok:false,note:text("走完第 @0 區時累積 @1 J，已超出範圍。寬區的功量是窄區兩倍。",k+1,n(w[k]))};
        return {ok:abs(w[5])<.0001,note:abs(w[5])<.0001?text("兩種角度各用在 4 m，總功為零。中途最高累積 @0 J，仍在限額內。",n(max(...w))):
          text("中途都合格，終點還剩 @0 J。要讓兩種角度走過的總長度相同。",n(w[5]))};
      }
    };
  });

  register("power-lab","哪一層交接才不會塞車？",
    "量兩份工時紀錄的平均功率。兩台上下接力，滿線時下台正送下一箱、上台正送上一箱。把交接平台放在哪裡，出貨最快？",c=>{
    const rows=pair(c.rows);
    if(!rows)return {need:"選兩張搬運紀錄，記下兩台各自的平均有用功率。"};
    const W0=[300,450,600][c.variant],[a,b]=rows.map(r=>r.ys[0]);
    const lower=i=>W0*i/40,times=i=>[lower(i)/a,(W0-lower(i))/b];
    const slow=i=>max(...times(i)),best=min(...seq(40,slow));
    const tray=line(40,142,201,142,35),clock=arc(40,355,112,85,140,400);
    return {
      keys:rows.map(r=>r.k),
      ask:text("每箱全程增加 @0 J。上下移交接板，讓較慢一段也盡量快。轉右鐘選不會提早發車的最短節拍，每格 0.1 s，忽略空車回程。",W0),
      hint:"同一箱的位能隨樓高按比例分。每段的功除以該台功率是佔用時間，同時運作時要等較慢的一台。",
      axes:[scale("下段位能增量",40,0,lower," J"),scale("發車節拍",40,4,i=>i/10," s")],
      grips:()=>[rail(0,tray,mint),rail(1,clock,gold)],
      draw([i,j],t){
        const y=tray[i][1];
        for(const x of [38,112,174,241])L(x,28,x,207,dim,3);
        L(38,201,112,201,steel,6);L(174,35,241,35,steel,6);
        for(const [x,w,z,b] of [[75,201,y,mint],[207,y,35,gold]]){
          const u=w+(z-w)*t;
          R(x-17,u-18,34,18,steel,b,4);L(x-25,u,x+25,u,b,3);
        }
        L(105,y,180,y,mint,5);ticks(tray,2,10,6);
        W(77,222,a+" W",mint,17);W(207,222,b+" W",gold,17);
        dial(clock,355,112,j,5,gold);W(355,188,j/10+" s",gold,19);
        W(355,220,W0+" J",dim,17);
      },
      live:([i,j])=>text("下台每箱做 @0 J，上台 @1 J。每隔 @2 s 送出一箱。",lower(i),W0-lower(i),j/10),
      judge([i,j]){
        const ok=slow(i)<=best+1e-8&&j===Math.ceil(10*best-1e-8);
        return {ok,note:text(ok?"兩台各用 @0、@1 s。滿線後同時工作，節拍由較慢的那台決定。":"兩台各用 @0、@1 s。試減輕較慢那台的行程，發車鐘必須等兩邊都完成。",...times(i).map(t=>n(t,3)))};
      }
    };
  });

  register("friction-thermal","回程的變色紙",
    "先從左向右量累積生熱，找到兩筆能定位粗糙面的記錄。換一張紙，從最右 9 m 處反向出發，沿原尺記錄累積熱量。",c=>{
    const choices=(a,b)=>c.zs.filter(s=>[a,b].every(r=>abs(r.ys[0]-4.9*clamp(r.x-s,0,2))<.001));
    const rows=pair(c.rows,(a,b)=>a.ys[0]<b.ys[0]&&(a.ys[0]===4.9||b.ys[0]===4.9)&&choices(a,b).length===1);
    if(!rows)return {need:"找兩次不同生熱量，其中一個探頭要落在剛開始生熱和已全程擦完之間。"};
    const s=choices(...rows)[0],X=x=>53+43*x,Y=d=>d?63:173;
    const labels=["右邊較熱","左邊較熱"];
    const film=[0,1].flatMap(d=>seq(28,i=>[X(i/4),Y(d),i,d]));
    return {
      keys:rows.map(r=>r.k),
      ask:"拖斜線左端，左右移整條變色帶，上下翻轉。橫軸仍是離左端的距離，縱軸是回程已經累積的熱量。",
      hint:"先看右端起步時紙上應有多少熱。反向走過粗糙面後，累積熱量會繼續上升、維持，還是下降？",
      axes:[scale("斜線左端位置",28,0,i=>i/4," m"),choice("變色方向",labels)],
      grips:()=>[pad(0,1,film,gold)],
      draw([i,d],t){
        const x=i/4;
        for(let k=0;k<=9;k++){
          L(X(k),54,X(k),185,steel,1.5);
          W(X(k),205,k,dim,17);
        }
        W(28,62,"9.8",ink,16);W(28,173,"0",ink,16);
        W(23,17,"J",dim,17);W(456,224,"m",dim,17);
        P([[X(0),Y(d)],[X(x),Y(d)],[X(x+2),Y(1-d)],[X(9),Y(1-d)]],mint,4);
        R(X(x),185,86,6,steel,gold,2);
        A(407,28,80,28,blue,2.5);cart(X(9-9*t),40,blue);
        if(t<1){
          const r=9*(1-t),f=clamp((r-x)/2,0,1);
          C(X(r),Y(d)*(1-f)+Y(1-d)*f,5,gold);
        }
      },
      live:([i,d])=>text("變色段 @0 到 @1 m，@2。9 m 處為 @3 J。",i/4,i/4+2,labels[d],d?0:9.8),
      judge([i,d]){
        if(!d)return {ok:false,note:"你在右端已記了 9.8 J。這次從右端出發，那裡還沒擦過粗糙面。"};
        const ok=i/4===s,r=rows.find(r=>r.ys[0]===4.9);
        return {ok,note:ok?text("由右往左通過 @0 m 到 @1 m 共生熱 9.8 J。位置在減少，熱量仍在增加。",s+2,s):
          text("這段會讓去程在 @0 m 處已累積 @1 J。和原記錄逐一比較，定位變色帶。",r.x,n(4.9*clamp(r.x-i/4,0,2),3))};
      }
    };
  });

  register("energy-forms","燈牆裡最少要換幾片？",
    "固定輸入電能，量一個過熱的燈和一個同時滿足照明、散熱的燈。把它們縮成一百片等耗電的小燈，試著少用較貴的高效片。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.ys[0]>=720&&a.ys[1]<=250&&b.ys[1]>250);
    if(!rows)return {need:"先量到光能至少 720 J、熱量不超過 250 J。輸入電能不變，降低效率再量到過熱。"};
    const [a,b]=rows,output=(i,k)=>(i*a.ys[k]+(100-i)*b.ys[k])/100;
    const safe=i=>output(i,0)>=720&&output(i,1)<=250;
    // The panel is wired in a continuous zigzag. Adjacent row ends connect.
    const wire=seq(100,i=>{
      if(!i)return [24,30];
      const j=Math.floor((i-1)/10),k=(i-1)%10;
      return [52+27*(j%2?9-k:k),30+20*j];
    });
    return {
      keys:rows.map(r=>r.k),
      ask:text("沿燈牆蛇行線推移接點，把經過的小燈換成高效片。全牆仍用 @0 J。光至少 720 J、熱最多 250 J，高效片用得越少越好。",a.x),
      hint:"每片只分到原燈的百分之一。換一片，會把兩筆熱量差的百分之一轉成光能，兩個限制要一起查。",
      axes:[axis("高效片數",100,0,i=>i+" / 100")],
      grips:()=>[rail(0,wire,gold)],
      draw([i],t){
        R(34,15,278,210,bg,steel,7);
        P(wire,dim,2);
        for(let k=1;k<=100;k++){
          const [x,y]=wire[k],b=k<=i*t?mint:steel;
          R(x-10,y-7,20,14,b,k<=i*t?mint:dim,3);
          if(k<=i*t)L(x-5,y,x+5,y,bg,2);
        }
        W(393,42,a.z+" %",mint,18);W(393,77,"× "+i,ink,22);
        W(393,139,b.z+" %",dim,18);W(393,175,"× "+(100-i),ink,22);
        W(393,214,a.x+" J",gold,17);
      },
      live:([i])=>text("@0% 的燈片 @1 片，@2% 的燈片 @3 片。每片輸入 @4 J。",a.z,i,b.z,100-i,a.x/100),
      judge([i]){
        const ok=safe(i)&&!safe(i-1);
        return {ok,note:text(ok?"光 @0 J、熱 @1 J。少一片就超出限制，少掉的熱能都轉成了光。":safe(i)?
          "光 @0 J、熱 @1 J。兩項都合格，還可以少用高效片。":
          "光 @0 J、熱 @1 J。看看是哪個限制還沒達到，再換一些高效片。",n(output(i,0),3),n(output(i,1),3))};
      }
    };
  });

  kit.inquiry.revise("energy-forms","兩盞燈，兩杯冷卻水",
    "固定輸入電能，量一盞光能至少 720 J、熱量不超過 250 J 的燈，再量一盞過熱的燈。現在兩燈輪流接同一個恆功率電源。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.ys[0]>=720&&a.ys[1]<=250&&b.ys[1]>250);
    if(!rows)return {need:"先量到光能至少 720 J、熱量不超過 250 J。輸入電能不變，降低效率再量到過熱。"};
    const [a]=rows,dialRadius=82,arm=arc(60,240,110,dialRadius,-198,18);
    const Y=g=>214-2*g;
    // The switch completes one revolution at constant speed. A conducts
    // until the movable stop, B for the remainder. The two cups are isolated.
    function split([i,j]){
      const duty=20+i,water=10+2*j;
      return rows.map((r,k)=>{
        const p=k?100-duty:duty,m=k?100-water:water;
        return {p,m,input:r.x*p/100,light:r.ys[0]*p/100,heat:r.ys[1]*p/100};
      });
    }
    function lamp(k,{m,p,input,light,heat},t){
      const x=k?360:120,u=k?434:46,sign=k?1:-1,color=k?gold:mint;
      const f=clamp(k?1-(1-t)*100/p:t*100/p,0,1);
      const y=Y(m);
      R(u-22,12,44,204,bg,dim,6);
      R(u-19,y,38,214-y,blue,"none",1);
      L(u-19,y,u+19,y,ink,3);
      for(let g=10;g<=90;g+=10)L(u+19*sign,Y(g),u+(g===50?6:12)*sign,Y(g),g<m?bg:dim,1.5);
      W(x,26,(k?"B  ":"A  ")+rows[k].z+"%",color,18);
      L(x-sign*14,110,240+sign*dialRadius,110,steel,5);
      for(let z=0;z<=8;z++){
        const angle=deg(135+z*33.75),r=20+light*f/70;
        L(x+cos(angle)*19,84+sin(angle)*19,x+cos(angle)*r,84+sin(angle)*r,color,2.2);
      }
      C(x,84,16,light*f>0?color:steel,ink,1.4);
      R(x-10,99,20,17,steel,ink,3);
      L(x-9,107,x+9,107,dim,2);
      const bend=x+sign*31;
      P([[x,116],[x,125],[bend,125],[bend,203],[u+sign*13,203],[u+sign*13,210],[u-sign*13,210]],red,3);
      if(f>0)C(bend,125+78*f,3.4,ink);
      W(x,149,input+" J",ink,18);
      W(x,182,m+" g",blue,18);
      // The thermometer uses one common scale. Water mass alone sets the
      // drag positions. A warm cup cannot change the allocation by itself.
      const sx=u-sign*29;
      L(sx,193,sx,30,steel,5);
      L(sx,193,sx,193-16*heat*f/(4.2*m),red,3);
      C(sx,193,4.8,red);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:text("轉動接點分配 @0 J，先亮 A，再亮 B。拖水面分配 100 g 水。讓兩燈的光能差不超過 10 J，兩杯水的溫升差不超過 0.05°C。",a.x),
      hint:"各燈實測的光能和熱量都乘上通電時間比例。熱只傳給各自的水，每克水升高 1°C 要 4.2 J。想想該按亮燈時間還是熱量分水。",
      axes:[scale("A 通電時間占比",60,30,i=>20+i,"%"),scale("A 杯水量",40,20,j=>10+2*j," g")],
      grips:()=>[rail(0,arm,gold),rail(1,line(40,46,Y(10),46,Y(90)),blue),rail(1,line(40,434,Y(90),434,Y(10)),blue)],
      draw(s,t){
        const [i]=s,port=arm[i],p=20+i,results=split(s);
        for(let k=0;k<2;k++)lamp(k,results[k],t);
        const ring=arc(100,240,110,dialRadius,-270,90);
        P(ring,steel,10);P(ring.slice(0,p+1),mint,5);P(ring.slice(p),gold,5);
        ticks(arm,1,5,7,ink);
        L(240,110,...port,gold,4);C(240,110,8,steel,ink);
        // The inner sweep shows elapsed time, distinct from the gold stop.
        const q=round(100*t);
        if(q>0)P(arc(q,240,110,53,-270,-270+3.6*q),ink,2);
        W(240,141,"A "+p+"%",mint,18);
        W(240,215,a.x+" J",ink,20);
      },
      live(s){
        const [u,v]=split(s);
        return text("A 用 @0% 時間、@1 J 電能、@2 g 水。B 用 @3% 時間、@4 J 電能、@5 g 水。",u.p,u.input,u.m,v.p,v.input,v.m);
      },
      judge(s){
        const [u,v]=split(s),light=u.light-v.light,dT=(u.heat/u.m-v.heat/v.m)/4.2;
        const lit=abs(light)<=10+1e-10,cool=abs(dT)<=.05+1e-10;
        const reading=text("光能 A @0 J、B @1 J。兩杯溫升相差 @2°C。",n(u.light),n(v.light),n(abs(dT),5));
        const why=!lit?text("@0 的光能較多。通電時間相同時，哪一盞把較多電能轉成光？",light>0?"A":"B"):
          !cool?text("光能已接近，@0 杯卻升溫較多。比較每克水吸收的熱量。",dT>0?"A":"B"):
            "光能接近時，高效率的 A 用電較少，放熱也較少。要讓溫升接近，水量要跟著熱量分配。";
        return {ok:lit&&cool,note:reading+why};
      }
    };
  });

  register("simple-machine-efficiency","兩站接力，水能留多少？",
    "量出轆轤剛好從能提 3 m 到不夠的相鄰損耗率。把這兩台串成上下站，各做一次 500 J 的提升。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]>=3&&b.ys[0]<3);
    if(!rows)return {need:"先拿 15 kg 滿桶，在同樣 500 J 下找出剛好跨過 3 m 的相鄰兩次讀值。"};
    const sum=rows[0].ys[0]+rows[1].ys[0],arm=arc(29,215,132,135,-180,-122);
    const water=i=>{
      const x=tan(deg(2*i));
      return 10*(x<=1?1-x/2:.5/x);
    };
    const height=i=>15*sum/(5+water(i));
    return {
      keys:rows.map(r=>r.k),
      ask:"空桶 5 kg、滿水 10 kg。轉長柄倒掉一點水，挑能接力升到 7.5 m 的最小傾角。扶正後才提升，兩站各自效率不變。",
      hint:"每一站的有用功都是滿桶原本的重量乘實測高度。相加後再除以目前的重量。桶的截面是正方形，水平水面會決定剩水量。",
      axes:[scale("倒水傾角",29,0,i=>i*2,"°")],
      grips:()=>[rail(0,arm,gold)],
      draw([i],t){
        const q=deg(i*2*t),c=cos(q),s=sin(q),z=tan(q),at=(u,v)=>[215-85*(u*c+v*s),132+85*(v*c-u*s)];
        const edge=z<=1?[at(1,z),at(1,1)]:[at(1/z,1)];
        P([...edge,at(0,1),at(0,0)],blue,2,"#154573",true);
        P([at(1,0),at(1,1),at(0,1),at(0,0)],ink,4);
        L(...at(1,0),...at(135/85,0),gold,4);P(arm,dim,1.5);ticks(arm,1,5,5);
        C(215,132,5,gold);
        W(58,185,2*i+"°",gold,20);
        W(349,37,"Ⅰ   "+rows[0].ys[0]+" m",mint,18);
        W(349,79,"Ⅱ   "+rows[1].ys[0]+" m",mint,18);
        W(349,148,n(water(i),3)+" kg",blue,20);
        W(349,194,"+ 5 kg",ink,18);
      },
      live:([i])=>text("傾角 @0°，保留 @1 kg 水。連同桶的總重量 @2 N。",2*i,n(water(i),3),n((5+water(i))*9.8,2)),
      judge([i]){
        const h=height(i),ok=h>=7.5&&(i===0||height(i-1)<7.5);
        return {ok,note:text(ok?"兩站共能提升 @0 m。保留更多水就不夠，兩台的損耗已經包含在原來的讀數中。":
          h<7.5?"兩站共能提升 @0 m。桶仍太重，少量卸水能增加相同功做到的提升高度。":
          "兩站共能提升 @0 m。多倒了一點，試著把傾角退回一格。",n(h,3))};
      }
    };
  });

  register("hydroelectric-power","四方分水盤",
    "測到兩組相同目標功率、落差不同的水輪機。現在兩機同時用，總功率維持一台的目標，每台各負責一半。",c=>{
    const hit=Number(c.target.toPrecision(4));
    const rows=pair(c.rows,(a,b)=>a.ys[0]===hit&&b.ys[0]===hit&&a.z<b.z);
    if(!rows)return {need:text("用不同落差各測出 @0 kW。提高水頭時調低流量，讓兩筆電表相同。",hit)};
    const at=(i,j)=>[240+13*(j-i),40+10*(i+j)];
    const fork=seq(8,i=>seq(8,j=>[...at(i,j),i,j])).flat();
    const output=a=>rows.map((r,k)=>r.ys[0]*a[k]/(4*r.x));
    return {
      keys:rows.map(r=>r.k),
      ask:text("每秒來水 4 m³。拖動分流塞，向下多送水、斜移可分配，餘水直通下游。兩機各發一半，合計約 @0 kW。",hit),
      hint:"分別用各機實測功率除以原流量，看看每多送一份水會增加多少功率。水頭不同，兩邊不必均分水量。",
      axes:[scale("低水頭支管",8,0,i=>i/4," m³/s"),scale("高水頭支管",8,0,i=>i/4," m³/s")],
      grips:()=>[pad(0,1,fork,gold)],
      draw(a,t){
        const [i,j]=a,[x,y]=at(i,j);
        for(let k=0;k<=8;k++){
          L(...at(k,0),...at(k,8),steel,1.6);L(...at(0,k),...at(8,k),steel,1.6);
        }
        L(240,35,x,y,blue,5);
        for(const [k,r] of rows.entries()){
          const u=k?410:70,v=80+1.25*r.z,col=k?gold:mint;
          P([[x,y],[u,64],[u,v]],col,1+a[k]*.9);
          C(u,v,20,steel,col);
          for(let l=0;l<6;l++){
            const q=l*PI/3+t*a[k];
            L(u,v,u+17*cos(q),v+17*sin(q),col,2.5);
          }
          W(u,24,r.z+" m",col,18);W(u,204,a[k]/4+" m³/s",ink,17);
        }
        W(240,18,"4 m³/s",blue,18);W(240,223,"↓ "+(4-(i+j)/4)+" m³/s",dim,17);
      },
      live:([i,j])=>text("低水頭 @0、高水頭 @1，直通下游 @2 m³/s。",i/4,j/4,4-(i+j)/4),
      judge(a){
        const [p,q]=output(a),ok=abs(p-hit/2)<.01&&abs(q-hit/2)<.01;
        return {ok,note:text(ok?"兩機約 @0、@1 kW。落差大的一側，每立方公尺能提供更多能量。":
          "依量過的比例，兩機各約 @0、@1 kW。既要達到總功率，也要讓各機分得同樣的功率。",n(p),n(q))};
      }
    };
  });

  register("wind-turbine","把強風多出的電留到弱風時",
    "量到兩台輸出相差至少 10 kW 的風機。先用功率大的，再換功率小的。用起初空的理想電池，能把多少電力穩定送出去？",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]-b.ys[0]>=10);
    if(!rows)return {need:"再換一個風場，找兩次功率相差至少 10 kW 的實測。"};
    const [A0,B0]=rows.map(r=>r.ys[0]),[a,b]=[[1,1],[1,3],[3,1]][c.variant];
    const level=i=>30+2*i,net=i=>[(A0-level(i))*a,(level(i)-B0)*b];
    const best=2*Math.floor((A0*a+B0*b)/((a+b)*2)),Y=p=>205-2.1*(p-30);
    const split=40+230*a/(a+b);
    return {
      keys:rows.map(r=>r.k),
      ask:text("先供 @0 h，再供 @1 h。上下移供電線，取全程能維持的最高 2 kW 檔。橫拉電池邊緣挑最小容量，多餘電可棄用。",a,b),
      hint:"供電線上方是前段可儲電量，下方缺口是後段要補的電量。功率差乘小時數才是電池要搬移的能量。",
      axes:[scale("穩定供電",40,0,level," kW"),scale("電池容量",28,0,j=>2*j," kWh")],
      grips:()=>[rail(0,line(40,149,Y(30),149,Y(110))),rail(1,line(28,323,137,449,137),gold)],
      draw([i,j],t){
        const y=Y(level(i)),[extra,lack]=net(i),w=4.5*j;
        R(40,Y(A0),split-40,Y(30)-Y(A0),steel,mint,2);R(split,Y(B0),270-split,Y(30)-Y(B0),steel,blue,2);
        for(let x=45;x<split;x+=9)L(x,Y(A0),x,min(205,max(Y(A0),y)),mint,2);
        for(let x=split+4;x<270;x+=9)L(x,Y(B0),x,max(36,min(Y(B0),y)),gold,2);
        L(33,y,278,y,ink,3);L(40,205,270,205,dim,2);
        W((40+split)/2,17,A0+"",mint,16);W((270+split)/2,17,B0+"",blue,16);
        W(20,204,"30",dim,16);W(291,17,"kW",dim,16);
        W((40+split)/2,223,a+" h",mint,17);W((270+split)/2,223,b+" h",blue,17);
        R(323,91,126,82,bg,dim,5);R(323,91,w,82,steel,gold,3);
        const stored=min(2*j,max(0,extra)),now=stored*min(2*t,1)-max(0,2*t-1)*max(0,lack);
        if(t<1)R(323,94,2.25*max(0,now),76,mint,"none");
        W(382,44,level(i)+" kW",ink,19);W(382,202,(2*j)+" kWh",gold,19);
      },
      live:([i,j])=>text("恆供 @0 kW，容量 @1 kWh。前段 @2 kW，後段 @3 kW。",level(i),2*j,A0,B0),
      judge([i,j]){
        const [extra,lack]=net(i);
        if(level(i)!==best)return {ok:false,note:text(level(i)>best?
          "全程要 @0 kWh，風場總共只發 @1 kWh，增加電池也補不回來。":
          "全程用 @0 kWh，風場共有 @1 kWh，還可以提高穩定供電。",level(i)*(a+b),n(a*A0+b*B0))};
        const ok=2*j>=lack-1e-8&&2*j-2<lack-1e-8;
        return {ok,note:text(ok?"前段多 @0 kWh，後段少 @1 kWh。這個容量能補滿缺口，下一個小容量就不夠。":
          "前段多 @0 kWh，後段少 @1 kWh。只要存到夠填滿後段，不用全部收下。",n(extra),n(lack))};
      }
    };
  });

  register("loop-track","讓失去接觸的滑塊過頂",
    "找出頂端所需支持力由負轉為零或正的相鄰兩檔。低一檔若要貼軌繞完一圈，頂部需補多長的雙面導軌？",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"先找頂端需要負支持力的釋放高度，再找相鄰較高、已可貼軌的一檔。"};
    const [a,b]=rows,mg=(b.ys[0]-a.ys[0])*.4/(2*(b.x-a.x));
    const normal=i=>a.ys[0]+3*mg*(1-cos(deg(i*3)));
    const left=arc(30,143,125,91,-90,-180),right=arc(30,143,125,91,-90,0);
    const dir=["向圓心","離圓心"];
    return {
      keys:rows.map(r=>r.k),
      ask:"拉右端讓頂扣對稱展開，取最短的 3° 刻度，包住所有需要補力的區段。點右邊的箭頭座選新增導軌對車的力向。",
      hint:"由頂點往兩側下降 h，向內所需支持力比頂端多 3mgh/R。原軌只能向內推，負號代表需要哪一側來推？",
      axes:[scale("每側頂扣角度",30,0,i=>3*i,"°"),choice("新增支持力方向",dir)],
      grips:()=>[rail(0,right,gold),handle([1],364,127,v=>{v[1]=1-v[1];return v;},mint,{tap:true})],
      draw([i,d],t){
        C(143,125,103,"none",dim,4);C(143,125,4,ink);
        ticks(right,1,5,5);
        for(const p of [left,right]){
          L(143,125,...p[i],dim,1.4);if(i)P(p.slice(0,i+1),gold,6);
        }
        const cutoff=-Math.acos(1+a.ys[0]/(3*mg)),q=PI*(t-.5);
        const clear=d&&normal(i)>=0,u=clear?q:min(q,cutoff);
        const x=143+97*sin(u),y=125-97*cos(u);
        if(!clear&&q>=cutoff)A(x,y,x+28*cos(u),y+28*sin(u),red,2);
        C(x,y,5,clear||q<cutoff?blue:red);
        W(143,165,"± "+3*i+"°",gold,18);
        R(312,100,104,54,steel,dim,7);
        A(364,d?102:68,364,d?66:104,mint,3);
        W(364,32,dir[d],mint,18);
        W(364,194,a.ys[0]+" N",ink,18);
      },
      live:([i,d])=>text("新增導軌覆蓋頂點兩側各 @0°，反力@1。原軌在頂端需 @2 N。",3*i,dir[d],a.ys[0]),
      judge([i,d]){
        if(!d)return {ok:false,note:"過頂時重力向圓心，這一趟重力已大於所需向心力。再向內推不能補救。"};
        const N=normal(i),ok=N>=0&&i>0&&normal(i-1)<0;
        return {ok,note:text(ok?"邊界處原軌還能提供 @0 N。再靠近頂點，改由內側頂扣向外推。":
          N<0?"邊界處仍需 @0 N 的向內反力。負值表示原軌無法提供，頂扣還要展開。":
          "邊界處原軌能推 @0 N，試著往頂點收一格，檢查是否仍能貼軌。",n(N,3))};
      }
    };
  });

  kit.inquiry.revise("loop-track","兩次滑行，共用一塊弧頂",
    "量一筆頂端所需支持力為負的滑行 A，再量一筆非負的 B。換上可調的光滑弧頂，兩次都從原高度靜止釋放，只檢查頂點。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"改變釋放高度，讓頂端所需支持力一筆為負，另一筆是零或正值。"};
    const [a,b]=rows,weight=n((b.ys[0]-a.ys[0])*.4/(2*(b.x-a.x)),6);
    const unit=170,X=138,height=i=>(14+i)/40,radius=j=>(3+j)/40,Y=h=>211-unit*h;
    // The replacement is a short circular arc, not a full loop. Its two
    // shoulders drop 0.4 R from the apex and are each 0.8 R off the axis.
    const angle=Math.atan2(.8,.6)*180/PI;
    const slider=line(28,25,Y(height(0)),25,Y(height(28)));
    // An extending horizontal sleeve keeps the grip clear of small arcs
    // and gives each radius stop enough travel on a phone.
    const edge=(i,j)=>[X+12+1.1*unit*radius(j),Y(height(i))+.4*unit*radius(j)];
    function forces([i,j]){
      const H=height(i),R=radius(j);
      return rows.map(r=>r.x<=H?null:n(weight*(2*(r.x-H)/R-1),9));
    }
    return {
      keys:rows.map(r=>r.k),
      ask:"拖左架改頂高 H，拉右端改半徑 R。A 在頂點要剛好貼軌，支持力 0 到 0.25 N。B 的支持力要跟自身重量相差不超過 0.25 N。",
      hint:"原圓環半徑 0.4 m。兩次支持力之差和半徑成反比。改頂高會一起改變兩次的動能。頂點的重力加支持力才是向心力。",
      axes:[scale("頂高 H",28,0,height," m"),scale("曲率半徑 R",31,31,radius," m")],
      grips:([i])=>[rail(0,slider,mint),rail(1,seq(31,j=>edge(i,j)),gold)],
      draw(s,t){
        const [i,j]=s,y=Y(height(i)),r=unit*radius(j),f=forces(s);
        const path=arc(48,X,y+r,r,-90-angle,-90+angle);
        const track=seq(31,k=>edge(i,k));
        P(slider,steel,7);ticks(slider,1,4,6);
        L(25,y,X,y,mint,2.4);
        L(X,y,X,211,dim,1.5,true);
        L(20,211,287,211,steel,2);
        P(track,steel,5);ticks(track,1,4,5);
        P(path,steel,9);P(path,ink,2.2);
        L(...path.at(-1),...edge(i,j),gold,4);
        W(77,229,"H "+height(i)+" m",mint,17);
        W(223,229,"R "+radius(j)+" m",gold,17);
        // At the crest, positive normal force points down. The common
        // scale contracts for large loads, keeping both arrows in view.
        R(322,9,150,222,bg,steel,8);
        const scale=62/max(weight,...f.map(v=>abs(v||0)));
        for(const k of [0,1]){
          const x=360+73*k,color=k?gold:mint;
          W(x,29,k?"B":"A",color,18);
          W(x,52,rows[k].x+" m",ink,16);
          L(x-27,131,x+27,131,dim,1.5);
          if(f[k]===null){
            L(x-10,121,x+10,141,red,3);L(x-10,141,x+10,121,red,3);
          }else{
            const u=f[k]*scale*t;
            if(u)A(x,131,x,131+u,color,3);
            C(x,131,2.8,ink);
            W(x+18,117,f[k]===0?"0":f[k]<0?"−":"+",color,17);
          }
        }
        L(329,131+weight*scale,465,131+weight*scale,ink,1.4,true);
        W(397,214,"− ↑     N     ↓ +",dim,17);
      },
      live(s){
        const [i,j]=s;
        return text("頂高 @0 m，半徑 @1 m。右圖比較頂點所需支持力，兩箭等比例縮放，向下為正，虛線是重量。叉號表示無法以正速率過頂。",height(i),radius(j));
      },
      judge(s){
        const [u,v]=forces(s);
        if(u===null)return {ok:false,note:"弧頂不低於 A 的釋放點。就算一路受導引，A 在頂點還能有向前的速度嗎？"};
        const first=u>=0&&u<=.25,last=abs(v-weight)<=.25+1e-9;
        const reading=text("頂點所需支持力 A @0 N、B @1 N。重量 @2 N。",n(u,4),n(v,4),weight);
        const why=u<0?"負值代表需要向上的力，原軌只能向下推。比較 A 的動能和這段弧頂的曲率。":
          first&&last?"A 幾乎只靠重力轉彎，B 還要軌道再推約一個自身重量。這只驗了弧頂。":
          abs(v-u-weight)>.5?"兩讀數的間距不合。把整塊弧頂升降，這個間距會跟著變嗎？":
          "比較兩次的支持力。改變頂高時，兩筆會一起增減。改變半徑時，間距也會變。";
        return {ok:first&&last,note:reading+why};
      }
    };
  });

  register("circular","同一弦長，哪一側的箭尖？",
    "取兩個不同轉角，讓速度變化量的大小相同且不為零。若車速一開始朝右，這兩次的末速度箭頭各指向哪裡？",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]>0&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"試轉不到一圈，取半圈前後各一筆。讓兩筆非零的箭尖距離相同。"};
    // Set the compass opening from the two observation strings. Its
    // fixed point is the initial velocity tip. Mirror the trial chord.
    const d=rows.reduce((s,r)=>s+r.ys[0],0)/2,S0=min(25,98/d);
    const X=210-4*S0,q=i=>(i-32)*180/64;
    const arms=arc(64,210,120,d*S0,90,270);
    const speed=i=>hypot(4-d*cos(deg(q(i))),d*sin(deg(q(i))));
    const best=min(...seq(31,i=>abs(speed(i+33)-4)));
    return {
      keys:rows.map(r=>r.k),
      ask:"分規左腳沿弧移動，綠箭頭是逆時針轉較小角度的末速度，金箭頭隨它鏡射。找速率最接近 4 m/s、方向也相符的刻度。",
      hint:"分規固定腳是初速度的箭尖，腳距就是量到的速度變化量。末速度箭尖該落在速率圓的哪一側？",
      axes:[scale("綠弦左轉仰角",64,25,q,"°")],
      grips:()=>[rail(0,arms,mint)],
      draw([i],t){
        C(X,120,4*S0,"none",dim,2);
        L(X,120,210,120,blue,4);L(X,16,X,224,steel,1.4);
        P(arms,steel,3);ticks(arms,1,8,4);
        for(const [k,r] of rows.entries()){
          const [x,y]=arms[k?64-i:i],b=k?gold:mint;
          A(X,120,x,y,b,3);L(210,120,x,y,b,2.2,true);
          C(210+t*(x-210),120+t*(y-120),5,b);
          W(358,33+87*k,r.x+"°",b,19);
          W(358,64+87*k,"Δv  "+r.ys[0]+" m/s",b,18);
        }
        C(210,120,6,blue,ink);C(X,120,4,ink);
        W(358,208,"|v|  "+n(speed(i),3)+" m/s",ink,18);
      },
      live:([i])=>text("綠弦以向左為零，上仰 @0°。兩箭速率 @1 m/s，向上分量各 @2 和 @3 m/s。",q(i),n(speed(i),3),n(d*sin(deg(q(i))),3),n(-d*sin(deg(q(i))),3)),
      judge([i]){
        const ok=i>32&&abs(speed(i)-4)<=best+1e-8;
        return {ok,note:text(ok?"兩支箭都約 @0 m/s。兩條弦一樣長，速度改變的方向卻不一樣。":
          "箭長 @0 m/s。讓箭尖回到速率圓上，再想逆時針還沒轉半圈時是朝上或朝下。",n(speed(i),3))};
      }
    };
  });

  register("centripetal","兩疊墊圈一起懸停",
    "量到指定懸停質量，保持角速度換半徑再量一次。兩疊墊圈合掛，改用 98 g 橡皮塞，哪根轉臂能托住它們？",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:text("量到 @0 g 後，保持同一個角速度，把塞子換到另一個半徑再量。",c.target)};
    const w=rows[0].z,m=rows[0].ys[0]+rows[1].ys[0];
    const rate=rows.reduce((s,r)=>s+r.ys[0]/r.x,0);
    const R0=i=>(i+1)/40,X=(k,i)=>k?410-6*(i+1):70+6*(i+1),Y=k=>65+111*k;
    const pegs=[0,1].flatMap(k=>seq(35,i=>[X(k,i),Y(k),k,i]));
    return {
      keys:rows.map(r=>r.k),
      ask:"把塞子拖到原速或倍速轉臂，再沿臂選半徑，讓兩疊剛好都懸停。原來的塞子是 49 g，每孔相距 0.025 m。",
      hint:"各用實測懸停質量除以半徑。橡皮塞質量加倍，原速時每公尺可托兩倍。改用倍速，角速度平方又怎麼變？",
      axes:[choice("轉臂角速度",[w+" rad/s",2*w+" rad/s"]),scale("塞子半徑",35,0,R0," m")],
      grips:()=>[pad(0,1,pegs,mint)],
      draw([k,i],t){
        for(let l=0;l<2;l++){
          const x=l?410:70,y=Y(l),b=l?gold:blue,dir=l?-1:1;
          C(x,y,28,steel,b);
          for(let h=0;h<(l?8:4);h++){
            const q=PI*2*h/(l?8:4)+t*w*(l+1);
            L(x,y,x+26*cos(q),y+26*sin(q),b,2);
          }
          L(x,y,X(l,35),y,steel,13);ticks(line(36,x,y,X(l,35),y),1,4,6);
          C(x,y,6,bg,ink);
          W(x+dir*96,y-38,(l+1)*w+" rad/s",b,18);
          W(l?94:386,y,m+" g",ink,19);
        }
        L(k?410:70,Y(k),X(k,i),Y(k),mint,3);
        C(X(k,i),Y(k),13,steel,mint,2);
        W(240,222,"r = "+R0(i)+" m",mint,19);
      },
      live:([k,i])=>text("轉臂 @0 rad/s，半徑 @1 m。轉動的是 98 g，懸掛的是 @2 g。",w*(k+1),R0(i),m),
      judge([k,i]){
        const held=rate*R0(i)*(k+1)**2,ok=abs(held-m)<.001;
        return {ok,note:text(ok?"這個孔能托 @0 g。角速度加倍時，同樣承重只需四分之一的半徑。":
          "這個孔能托 @0 g。把轉動塞子的質量和角速度平方都算進去，若兩孔都不合再換臂。",n(held,3))};
      }
    };
  });

  register("angular-momentum","兩道快門掃過的面積",
    "找角速度相差九倍的兩個半徑。兩張底片同樣曝光 0.04 s，把快門和傳動齒輪裝回來，看看兩次掃過的面積。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&abs(a.ys[0]-9*b.ys[0])<.005);
    if(!rows)return {need:"縮短半徑再量一次，讓角速度接近原來的九倍，注意表上有取整。"};
    const [a,b]=rows,ratio=[1,3,9],fast=a.ys[0]*.04,slow=b.ys[0]*.04;
    const crank=seq(64,i=>[123+97*sin(i*.05),120-97*cos(i*.05)]);
    const gears=line(2,277,125,434,125);
    return {
      keys:rows.map(r=>r.k),
      ask:"轉動長柄設定小半徑的快門開角，取最近 0.05 rad。再把連桿扣上齒輪，讓大半徑的開角縮到應有的比例。",
      hint:"角速度乘秒數是轉角。扇形面積是半徑平方乘轉角再除以二，半徑三倍時，該選哪個減速比？",
      axes:[scale("小半徑開角",64,0,i=>i/20," rad"),choice("傳動比",["1 : 1","1 : 3","1 : 9"])],
      grips:()=>[rail(0,crank,mint),rail(1,gears,gold)],
      draw([i,j],t){
        for(const [r,d,b] of [[87,ratio[j],gold],[29,1,mint]]){
          C(123,120,r,bg,dim);
          const edge=seq(30,k=>[123+r*sin(k*i*t/(600*d)),120-r*cos(k*i*t/(600*d))]);
          P([[123,120],...edge,[123,120]],b,2,steel,true);
        }
        L(123,120,...crank[i],mint,2);ticks(crank,1,5,5);
        for(const [k,[x,y]] of gears.entries()){
          const r=13+k*6,col=k===j?gold:dim;
          C(x,y,r,steel,col);
          for(let l=0;l<12;l++){
            const q=PI*l/6;
            L(x+r*cos(q),y+r*sin(q),x+(r+4)*cos(q),y+(r+4)*sin(q),col,3);
          }
          W(x,y+49,"1:"+ratio[k],col,17);
        }
        W(352,31,a.x+" m   "+i/20+" rad",mint,18);
        W(352,68,b.x+" m   "+n(i/(20*ratio[j]),3)+" rad",gold,18);
        W(352,216,"0.04 s",ink,18);
      },
      live:([i,j])=>text("小圈轉 @0 rad、大圈轉 @1 rad。兩個扇形面積各 @2 和 @3 m²。",i/20,n(i/(20*ratio[j]),3),n(a.x*a.x*i/40,3),n(b.x*b.x*i/(40*ratio[j]),3)),
      judge([i,j]){
        const ok=abs(i/20-fast)<=.02501&&abs(ratio[j]*slow-fast)<.001;
        return {ok,note:text(ok?"兩次轉角不同，掃過面積卻都接近 @0 m²。轉角快九倍，半徑平方只剩九分之一。":
          "小圈目前掃過 @0 m²。先用實測角速度和 0.04 s 定開角，再讓兩圈面積接近。",n(ok?a.x*a.x*fast/2:a.x*a.x*i/40,3))};
      }
    };
  });

  register("rotation","同速之後能一直對齊嗎？",
    "量兩次不同通電時間，讓斷電時的角速度相同。兩盤同時啟動，先斷電的繼續空轉。想讓兩支指針從第二盤斷電起一直對齊。",c=>{
    const rows=pair(c.rows,(a,b)=>a.z<b.z&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"比較短而強與長而弱的力矩。保留兩筆末角速度相同，但通電時間不同的試驗。"};
    const [a,b]=rows,coast=b.z-a.z,w=a.ys[0],rim=arc(119,126,120,96,-90,267);
    const miss=i=>{
      const q=deg(3*i)+a.ys[1]+coast*w-b.ys[1];
      return atan2(sin(q),cos(q));
    };
    return {
      keys:rows.map(r=>r.k),
      ask:"兩盤均順時針轉，右盤起始指向上。轉動左盤的起始刻線，每格 3°，讓兩盤都斷電後的指向最接近。",
      hint:"左盤的通電轉角已量到。加上末角速度乘多出來的空轉秒數，再拿它和右盤轉角比較。整圈不改變指向。",
      axes:[scale("左盤起始偏角",119,0,i=>3*i,"°")],
      grips:()=>[rail(0,rim,gold)],
      draw([i],t){
        ticks(rim,1,10,6);
        const time=t*b.z;
        for(const [k,r] of rows.entries()){
          const x=k?361:126,y=120,b0=k?0:deg(i*3),col=k?blue:mint;
          C(x,y,82,steel,dim);C(x,y,68,bg,dim);
          const angle=b0+r.ys[1]*min(1,time/r.z)**2+max(0,time-r.z)*w;
          L(x,y,x+86*sin(b0),y-86*cos(b0),gold,2,true);
          A(x,y,x+63*sin(angle),y-63*cos(angle),col,4);
          C(x,y,6,steel,ink);
        }
        W(359,20,a.z+" s  /  "+b.z+" s",ink,17);
        W(365,221,"Δt = "+n(coast)+" s",gold,17);
      },
      live:([i])=>text("左盤起始順時針 @0°，比右盤多空轉 @1 s。兩盤末角速度 @2 rad/s。",3*i,n(coast),w),
      judge([i]){
        const d=miss(i),ok=abs(d)<=deg(1.5001);
        return {ok,note:text(ok?"最後相差約 @0°。空轉貢獻 @1 rad，兩盤同速後會一直保持這個角差。":
          "兩盤仍相差約 @0°。左盤多出的空轉貢獻 @1 rad，這段不能再用平均加速轉速。",n(abs(d)*180/PI,1),n(coast*w,3))};
      }
    };
  });

  register("vertical-circle","兩個圓，同一條攝影水平線",
    "量兩組不同半徑的最低點張力。各拍一張上升途中的照片，離最低點的高度要相同，張力卻不見得一樣。",c=>{
    const R0=r=>[1,.5,1.5,.8,2][r.x],target=[1,0,-1][c.variant];
    const slope=(a,b)=>5.88*(1/R0(a)-1/R0(b));
    const rows=pair(c.rows,(a,b)=>{
      if(R0(a)>=R0(b))return false;
      const h=(a.ys[0]-b.ys[0]-target)/slope(a,b);
      return h>.01&&h<2*R0(a);
    });
    if(!rows)return {need:text("找一小圈和一大圈，小圈的最低點張力要較高，且上升時小圈減大圈能達 @0 N。可先試半徑 0.5 m 與 1.5 m。",target)};
    const [a,b]=rows,h=i=>R0(a)*(1-cos(deg(i*3)));
    const tension=(r,i)=>r.ys[0]-5.88*h(i)/R0(r);
    const diff=i=>tension(a,i)-tension(b,i),best=min(...seq(60,i=>abs(diff(i)-target)));
    const lens=arc(60,117,120,81,90,-90);
    return {
      keys:rows.map(r=>r.k),
      ask:text("兩圖各自放大。拖左圈快門，右圈跟到同一實際高度。找小圈張力減大圈張力最接近 @0 N 的位置。",target),
      hint:"升高 h 後，張力比最低點少 3mgh/r。半徑越小，同樣升高時張力降得越多。",
      axes:[scale("小圈轉角",60,0,i=>i*3,"°")],
      grips:()=>[rail(0,lens,mint)],
      draw([i],t){
        for(const [k,r] of rows.entries()){
          const x=k?359:117,b=k?gold:mint,R1=R0(r),angle=Math.acos(clamp(1-h(i)*t/R1,-1,1));
          C(x,120,81,"none",dim,2);
          const u=x+81*sin(angle),v=120+81*cos(angle);
          L(x,120,u,v,b,3);C(x,120,5,steel,ink);C(u,v,8,bg,b,3);
          L(x-76,v,u,v,dim,1.6,true);
          W(x,17,"r = "+R1+" m",b,17);W(x,223,"T₀ = "+r.ys[0]+" N",b,18);
        }
        ticks(lens,2,5,4);
      },
      live:([i])=>text("兩個球分別從最低點升高 @0 m，左圖轉 @1°，右圖轉約 @2°。",n(h(i),4),3*i,n(Math.acos(1-h(i)/R0(b))*180/PI,1)),
      judge([i]){
        const d=diff(i),ok=abs(d-target)<=best+1e-8;
        return {ok,note:text(ok?"兩圈此刻張力 @0 和 @1 N。高度相同，但小圈轉過的角度較大，張力下降也較多。":
          "這兩張照片的張力各 @0 和 @1 N。小圈減大圈，升得越高，這個有號差越小。",n(tension(a,i),3),n(tension(b,i),3))};
      }
    };
  });

  register("banked-curve","輪胎換向的那一點",
    "找出相鄰且每公斤所需摩擦力都小於 0.15 N 的兩檔。補回感測器略去的方向，推估完全不需摩擦的傾角。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&max(a.ys[0],b.ys[0])<.15);
    if(!rows)return {need:"從讀值較小的地方往兩旁找。相鄰兩筆都要低於 0.15 N/kg。"};
    const [a,b]=rows,lo=a.ys[0],hi=b.ys[0],sign=["上坡","下坡"];
    const angle=i=>n(a.x+(b.x-a.x)*i/100),edge=line(100,44,216,436,216);
    const f=([d,e,i])=>((1-2*d)*lo*(100-i)+(1-2*e)*hi*i)/100;
    return {
      keys:rows.map(r=>r.k),
      ask:"點兩個輪心決定路面給車的摩擦力方向。向右上坡為正，彎心在左。移動下方游標，讓直線估出的換向角誤差不超過 0.01°。",
      hint:"坡太平，單靠正向力轉不過來。先想輪胎需要額外往哪一邊推。帶符號的摩擦力在這一小段近似直線。",
      axes:[choice(a.x+"°",sign),choice(b.x+"°",sign),scale("換向角",100,25,angle,"°")],
      grips:()=>[...rows.map((r,k)=>handle([k],100+280*k,40,v=>{v[k]=1-v[k];return v;},k?gold:mint,{tap:true})),rail(2,edge,blue)],
      draw(z,t){
        const i=z[2],x=edge[i][0],Y=v=>151-320*v;
        const ends=rows.map((r,k)=>{
          const u=100+280*k,q=deg(r.x),s=1-2*z[k],col=k?gold:mint;
          const pt=(d,h)=>[u+d*cos(q)+h*sin(q),40-d*sin(q)+h*cos(q)];
          L(...pt(-67,23),...pt(67,23),steel,8);
          C(u,40,19,bg,col,4);A(...pt(0,19),...pt(s*r.ys[0]*550,19),col,4);
          const p=[44+392*k,Y(s*r.ys[0])];
          L(p[0],151,...p,col,3);C(...p,5,col);
          W(180+120*k,75,r.x+"°",col,18);
          return p;
        });
        W(240,25,angle(i)+"°",blue,20);
        L(24,151,456,151,dim,2,true);W(17,151,"0",ink,16);
        P(ends,ink,2.5);ticks(edge,1,10,7);
        L(x,103,x,215,blue,2);C(x,Y(f(z)),5,blue);
        C(44+392*t,ends[0][1]*(1-t)+ends[1][1]*t,3,ink);
      },
      live:z=>text("低傾角向@0，高傾角向@1。@2° 的有號摩擦力估計為 @3 N/kg。",sign[z[0]],sign[z[1]],angle(z[2]),n(f(z),4)),
      judge(z){
        if(!z[0]||z[1])return {ok:false,note:"較平的坡面會讓車傾向滑向外側，較陡時則相反。靜摩擦力要抵抗這個趨勢。"};
        const ok=abs(z[2]/100-lo/(lo+hi))*(b.x-a.x)<=.010001;
        return {ok,note:text(ok?"約 @0°，此時正向力的水平分量幾乎能獨力讓車轉彎。":
          "游標處還有 @0 N/kg。換向點會偏向兩筆中摩擦力較小的一端。",ok?angle(z[2]):n(f(z),4))};
      }
    };
  });

  register("rotation-dynamics","換向離合器的一圈",
    "找一對相差兩倍的力矩，小的至少 4 N·m。用兩筆首圈時間校準同一顆飛輪，讓它從靜止出發，換向煞車後剛好停住。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x>=4&&b.x===2*a.x);
    if(!rows)return {need:"先量一個至少 4 N·m 且還能加倍的力矩，再量它的兩倍。"};
    const [a,b]=rows,I=(a.x*a.ys[0]**2+b.x*b.ys[0]**2)/(8*PI);
    // L rises with the driving torque and falls with the reverse torque.
    // Integrating L/I through the changeover also handles overshoot.
    const turns=(u,v)=>a.x*(u*u/2+u*v-v*v)/(2*PI*I);
    const error=i=>abs(turns(.08*i,.04*i)-1);
    const peak=i=>[32+7.2*i,126-1.6*i],end=(i,j)=>[32+7.2*i+3.6*j,126-1.6*(i-j)];
    const seam=seq(40,i=>[peak(i)[0],peak(i)[1]-20]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("沿上坡拖換檔點，先用 @0 N·m 起轉。沿下坡拖放開點，以 @1 N·m 反向煞車。讓末角動量回到零，並在可用刻度中最接近一圈。",a.x,b.x),
      hint:"圖高是角動量，斜率是力矩。正反力矩乘各自秒數要相抵。圖下面積除以轉動慣量是轉角，可用力矩乘首圈秒數平方再除以 4π 估轉動慣量。",
      axes:[scale("起轉時間",40,15,i=>.08*i," s"),scale("反向時間",40,6,j=>.04*j," s")],
      grips:([i])=>[rail(0,seam),rail(1,seq(40,j=>[end(i,j)[0],end(i,j)[1]+20]),gold)],
      draw([i,j],t){
        const [x,y]=peak(i),[u,v]=end(i,j);
        W(74,20,n(.08*i)+" s",mint,18);W(177,20,n(.04*j)+" s",gold,18);
        W(322,20,"L = "+n(.08*(i-j)*a.x)+" N·m·s",ink,17);
        const z=[32,126];
        P([z,[x,y],[u,v],[u,126]],steel,1,steel,true);
        L(24,126,469,126,ink,1.5);L(...z,32,51,dim);
        ticks(line(60,32,126,464,126),1,5,5);
        L(...z,...peak(40),dim,1.5,true);L(x,y,...end(i,40),dim,1.5,true);
        L(...z,x,y,mint,4);L(x,y,u,v,gold,4);
        L(x,y,x,y-21,mint,3);L(u,v,u,v+21,gold,3);
        C(x,y,4,mint);C(u,v,4,gold);
        const elapsed=t*(.08*i+.04*j),p=min(.08*i,elapsed),q=elapsed-p;
        const angle=2*PI*turns(p,q);
        C(433,64,25,bg,ink);L(433,39,433,45,ink,3);
        A(433,64,433+21*sin(angle),64-21*cos(angle),blue,3);
        C(32+90*elapsed,126-20*(p-2*q),4,blue);
        W(75,217,n(turns(.08*i,.04*j),3)+" rev",ink,20);
      },
      live:([i,j])=>text("起轉 @0 s、反向 @1 s，末角動量 @2 N·m·s，估計淨轉 @3 圈。",n(.08*i),n(.04*j),n(.08*a.x*(i-j)),n(turns(.08*i,.04*j),3)),
      judge([i,j]){
        if(i!==j)return {ok:false,note:text("角動量剩 @0 N·m·s。若降到零後還沒鬆開，飛輪會倒轉。",n(.08*a.x*(i-j)))};
        const ok=error(i)<=min(error(i-1),error(i+1));
        return {ok,note:text(ok?"估計轉 @0 圈後靜止。兩筆資料合併估出的轉動慣量為 @1 kg·m²。":
          "已停住，但只靠角動量歸零無法指定轉角。目前是 @0 圈，改兩段時間，讓面積更接近一圈。",n(turns(.08*i,.04*i),3),n(I,3))};
      }
    };
  });

  register("cavendish-balance","扭絲不轉，支架有受力嗎？",
    "先量得扭角相同、質量不同的兩組。把兩顆大球裝在同一滑架上，分別吸引桿端一樣的小球。只計正對的一對一吸引。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"改用另一顆大球，調整球心距離，找一樣的平衡扭角。"};
    const M=[10,20,30,40,60,80],D=[20,30,40,40,50,60];
    const mass=rows.map(r=>M[r.x]),d=j=>14+2*j;
    const force=j=>rows.map(r=>r.ys[0]/rows[0].ys[0]*(D[r.x]/d(j))**2);
    const X=[85,395],Y=201,suspension=line(50,X[0],Y,X[1],Y);
    const slides=X.map(x=>seq(20,j=>[x,Y-3.1*d(j)]));
    return {
      keys:rows.map(r=>r.k),
      ask:"俯視圖中，拉任一大球帶動滑架，讓合力與原來單顆的引力之比在 1.92～2.08。再移動懸線，讓兩側力矩正好抵消。",
      hint:"原來扭角相同，兩次引力相等。各球拉力都乘上原球心距除以新球心距的平方。桿上力臂從懸線量到小球。",
      axes:[scale("左端到懸線",50,25,i=>2*i," cm"),scale("球心距離",20,11,d," cm")],
      grips:()=>[rail(0,suspension,blue),...slides.map((p,k)=>rail(1,p,k?gold:mint))],
      draw([i,j],t){
        const [x]=suspension[i],F=force(j),y=slides[0][j][1];
        for(const p of slides){P(p,steel,5);ticks(p,1,5,6);}
        L(85,y,395,y,steel,11);L(85,y,395,y,dim,2);
        L(85,Y,395,Y,dim,9);ticks(suspension,1,5,6,ink);
        for(const [k,u] of X.entries()){
          const col=k?gold:mint;
          C(u,y,k?21:13,col,ink);C(u,Y,7,ink,col);
          A(u,Y-7,u,Y-7-min(3.1*d(j)-30,30+10*max(...F))*F[k]/max(...F)*t,col,3);
          W(k?446:34,112,mass[k]+" kg",col,16);
          W(k?348:132,224,(k?100-2*i:2*i)+" cm",col,17);
        }
        C(x,Y,13,bg,blue);L(x,Y-14,x,Y-31,blue,2);
        R(189,13,102,30,bg,dim,6);W(240,28,d(j)+" cm",ink,18);
      },
      live:([i,j])=>text("球心距 @0 cm，力臂左 @1 cm、右 @2 cm。以原來單顆的引力為 1，兩邊現在各為 @3 和 @4。",d(j),2*i,100-2*i,...force(j).map(x=>n(x,3))),
      judge([i,j]){
        const [a,b]=force(j),net=a+b,twist=2*i*a-(100-2*i)*b;
        if(abs(twist)>1e-6)return {ok:false,note:text(twist>0?
          "合力為原引力的 @0 倍，但左側力矩大。兩個引力方向相同，繞懸線的轉向相反。":
          "合力為原引力的 @0 倍，但右側力矩大。哪側該縮短力臂？",n(net,3))};
        const ok=abs(net-2)<=.08;
        return {ok,note:text(ok?"扭角為零，支架仍得抵抗原引力 @0 倍的合力。力矩平衡不代表合力消失。":
          "力矩已平衡，合力則為原引力的 @0 倍。維持力臂不變，試移動整個滑架。",n(net,3))};
      }
    };
  });

  register("kepler-orbits","內行星看起來離太陽最遠的一刻",
    "找出兩條圓軌道，外圈半徑是內圈的 1.65～2.25 倍。兩星從太陽右側同時逆時針出發。從外圈看，內行星和太陽何時第一次張開最大視角？",c=>{
    const rows=pair(c.rows,(a,b)=>!a.z&&!b.z&&b.x>=1.65*a.x&&b.x<=2.25*a.x);
    if(!rows)return {need:"把離心率調到零，量兩個半長軸，讓較大的是較小的 1.65～2.25 倍。"};
    const [a,b]=rows,r=a.x/b.x,T=a.ys[0],U=b.ys[0];
    // The line of sight is tangent at greatest elongation. The angle at
    // the Sun grows at the difference of the measured angular rates.
    const year=Math.acos(r)/(2*PI*(1/T-1/U));
    const X=139,Y=120,R0=102,inside=arc(36,X,Y,r*R0,0,-180),outside=arc(36,X,Y,R0,0,-90);
    const sep=(i,j)=>deg(5*i-2.5*j);
    const apparent=(i,j)=>atan2(r*abs(sin(sep(i,j))),1-r*cos(sep(i,j)))*180/PI;
    return {
      keys:rows.map(r=>r.k),
      ask:"分別拖兩顆行星到同一時刻的最近刻度。內圈每格 5°，外圈 2.5°。找到內圈先超前、金色觀測點看到最大張角的時刻。",
      hint:"視線和內圈相切時，看起來最遠。此時太陽、內行星、觀測點成直角三角形。兩星各轉的圈數乘自己的週期，應是同一段時間。",
      axes:[scale("內行星公轉角",36,6,i=>5*i,"°"),scale("觀測點公轉角",36,5,j=>2.5*j,"°")],
      grips:()=>[rail(0,inside),rail(1,outside,gold)],
      draw([i,j],t){
        C(X,Y,r*R0,"none",steel,4);C(X,Y,R0,"none",steel,4);
        ticks(inside,1,3,5);ticks(outside,1,3,5);L(X,Y,X+R0,Y,dim,1,true);
        const p=inside[i],q=outside[j];
        L(X,Y,...p,mint,2);L(X,Y,...q,gold,2);L(...p,...q,ink,3);
        const u=atan2(Y-q[1],X-q[0]),v=atan2(p[1]-q[1],p[0]-q[0]);
        const delta=atan2(sin(v-u),cos(v-u));
        P(seq(20,k=>[q[0]+25*cos(u+k*delta/20),q[1]+25*sin(u+k*delta/20)]),gold,3);
        C(X,Y,10,gold,ink);
        C(X+r*R0*cos(deg(5*i*t)),Y-r*R0*sin(deg(5*i*t)),5,mint);
        C(X+R0*cos(deg(2.5*j*t)),Y-R0*sin(deg(2.5*j*t)),6,gold);
        W(361,34,5*i+"°    "+n(i*T/72,3)+" yr",mint,18);
        W(361,74,2.5*j+"°    "+n(j*U/144,3)+" yr",gold,18);
        W(361,137,"視張角",ink,18);
        W(361,176,n(apparent(i,j),2)+"°",ink,24);
      },
      live:([i,j])=>text("內圈推算經過 @0 年，外圈 @1 年。視張角 @2°，內圈超前 @3°。",n(i*T/72,3),n(j*U/144,3),n(apparent(i,j),2),5*i-2.5*j),
      judge([i,j]){
        const ok=abs(i-72*year/T)<=.500001&&abs(j-144*year/U)<=.500001;
        if(ok)return {ok,note:text("約 @0 年後視線相切。內行星繞日距離沒變，從外圈看到的張角卻先增後減。",n(year,3))};
        if(abs(i*T/72-j*U/144)>T/144+U/288)return {ok,note:text("兩個位置的日期差 @0 年，超出兩圈合計的半格誤差。要先對準同一時刻。",n(abs(i*T/72-j*U/144),3))};
        return {ok,note:text("視張角 @0°。先用半徑比求相切時的日心夾角，再依兩星的公轉速率差定時間。",n(apparent(i,j),2))};
      }
    };
  });

  register("satellite-orbit","兩顆衛星共用的觀測點",
    "量地心距離最短和速率次高的兩顆衛星。假設兩星都從地球右側的近地點沿切線飛出，在兩條軌道的上半部找共同經過的地方，不要求同時抵達。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===0&&b.x===2);
    if(!rows)return {need:"挑地心距離最短的那顆，再量速率排第二的衛星。留意兩筆能量的負號。"};
    // Distances in 1000 km. At an intersection (-x, y) a focus-centred
    // ellipse has r - e*x = p*(1+e), where p is its perigee radius.
    const work=[0,1,-1][c.variant],target=rows.map((r,k)=>r.ys[0]+(k?0:work));
    const p=[7,10],X=311,Y=191,s=4.5;
    function orbit(i,j,k){
      const x=i+12,y=j+10,d=p[k],e=(hypot(x,y)-d)/(x+d);
      return {e,energy:398.6*(e-1)/(2*d)};
    }
    const energy=(i,j)=>p.map((_,k)=>orbit(i,j,k).energy);
    return {
      keys:rows.map(r=>r.k),
      ask:text("讓 A（近地點 7,000 km）沿切線每公斤再受功 @0 MJ，B 不變。拖共同觀測點，讓畫出的兩個比力學能與各自目標相差不超過 0.22 MJ/kg。",work),
      hint:"讀值加上每公斤受功是新目標。若軌道的比力學能太負，它的長軸太短。左右移能同時改兩軌道，上下移對較小近地距的 A 影響較強。",
      axes:[scale("地心左方",32,2,i=>1000*(i+12)," km"),scale("地心上方",12,1,j=>1000*(j+10)," km")],
      grips:a=>[xy(a,0,1,32,12,X-12*s,Y-10*s,-s,-s,blue)],
      draw([i,j],t){
        const x=X-s*(12+i),y=Y-s*(10+j);
        for(let k=0;k<=6;k++)L(X-10*s*k,35,X-10*s*k,Y,steel,1,true);
        L(14,Y,361,Y,dim,1.5);L(X,12,X,Y,dim,1.5);
        L(x,y,x,Y,blue,1.5,true);L(x,y,X,y,blue,1.5,true);
        C(X,Y,6.371*s,steel,blue,2);C(X,Y,3,ink);
        for(const [k,d] of p.entries()){
          const {e,energy:E}=orbit(i,j,k),far=d*(1+e)/(1-e),col=k?gold:mint;
          // Draw the upper half in fixed physical scale, clipping distant
          // arcs at the frame instead of shrinking the Earth's scale.
          let segment=[];
          for(let u=-d;u<=min(66,far)+.5;u+=.5){
            const z=min(u,far),v=Y-s*sqrt(max(0,(1-e*e)*(z+d)*(far-z)));
            if(v>=10)segment.push([X-s*z,v]);
            if(v<10||u>=min(66,far)){
              if(segment.length>1)P(segment,col,2.5);
              segment=[];
            }
            if(u>=far)break;
          }
          C(X+s*d,Y,4,col);
          const z=-d+t*(12+i+d);
          C(X-s*z,Y-s*sqrt(max(0,(1-e*e)*(z+d)*(far-z))),4,col);
          W(417,31+k*84,k?"B":"A",col,18);
          W(417,62+k*84,n(E,3),col,20);
        }
        W(417,189,"MJ/kg",ink,18);
        W(148,218,"(−"+(i+12)+", "+(j+10)+") × 10³ km",ink,17);
      },
      live:([i,j])=>text("地心左 @0 km、上 @1 km。由軌道形狀估計 A 為 @2、B 為 @3 MJ/kg。",(i+12)*1000,(j+10)*1000,...energy(i,j).map(x=>n(x,3))),
      judge([i,j]){
        const E=energy(i,j),delta=E.map((x,k)=>x-target[k]),k=abs(delta[0])>=abs(delta[1])?0:1;
        const ok=abs(delta[k])<=.22;
        return {ok,note:ok?text("兩條軌道都落在誤差內。A 和 B 仍受束縛，目標比力學能相差約 @0 MJ/kg，同一位置的速率也不同。",n(abs(target[0]-target[1]),3)):
          text(delta[k]<0?"@0 比目標低 @1 MJ/kg。近地點固定時，要把橢圓的另一端推得更遠。":
          "@0 比目標高 @1 MJ/kg。檢查受功的正負，再試縮短長軸。",k?"B":"A",n(abs(delta[k]),3))};
      }
    };
  });

  register("conical-pendulum","把兩張吊椅調成同一圈",
    "用同一條 0.8 m 的繩量兩檔轉速，張角一筆落在 15～35°，另一筆超過 50°。兩張吊椅分開試轉，讓座椅畫出的圈和支架承受的側向力都接近。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>=15&&a.ys[0]<=35&&b.ys[0]>50);
    if(!rows)return {need:"先讓繩子張開 15～35°，再提高轉速試出大於 50° 的一筆。"};
    const H=rows.map(r=>.8*cos(deg(r.ys[0]))),plate=[5,10,20,40,60];
    const len=(k,i)=>.8+(k?-1:1)*.025*i;
    const radius=(k,i)=>sqrt(len(k,i)**2-H[k]**2);
    const mass=z=>100+plate.reduce((s,m,k)=>s+m*z[k+1],0);
    const force=(k,z)=>(k?100:mass(z))/1000*rows[k].x**2*radius(k,z[0]);
    const X=240,Y=23,s=150;
    const seats=rows.map((r,k)=>seq(11,i=>[X+(k?1:-1)*s*radius(k,i),Y+s*H[k]]));
    const rack=k=>70+85*k;
    return {
      keys:rows.map(r=>r.k),
      ask:"兩椅各 100 g。拖任一座椅重分 1.6 m 繩，讓兩圈半徑差不超過 3 cm。點砝碼裝上或移離慢椅，使慢椅側向力和快椅相差不超過快椅的 3%。",
      hint:"同一轉速維持張開時，垂直落差不變，可從原繩長乘張角餘弦求得。側向力是質量乘角速度平方再乘半徑。",
      axes:[scale("慢椅繩長",11,0,i=>len(0,i)," m"),...plate.map(m=>choice(m+" g",["留在架上","裝上慢椅"]))],
      grips:()=>[...seats.map((p,k)=>rail(0,p,k?gold:mint)),...plate.map((m,k)=>handle([k+1],rack(k),190,z=>{z[k+1]=1-z[k+1];return z;},mint,{tap:true}))],
      draw(z,t){
        const i=z[0];L(X,Y,X,155,dim,1,true);C(X,Y,8,steel,ink);
        for(const [k,r] of rows.entries()){
          const [x,y]=seats[k][i],u=k?422:58,col=k?gold:mint;
          P(seats[k],steel,6);ticks(seats[k],1,2,5);
          L(X,Y,x,y,col,3);L(X,y,x,y,col,1.5,true);
          const q=r.x*(1-t);
          C(X+(x-X)*cos(q),y+6*sin(q),4,col);
          R(x-15,y-5,30,13,steel,col,5);
          W(u,26,r.x+" rad/s",col,17);W(u,57,n(len(k,i),3)+" m",ink,17);
          W(u,104,(k?100:mass(z))+" g",col,18);
          W(u,139,n(100*radius(k,i),1)+" cm",ink,17);
        }
        L(30,162,450,162,steel,2);
        for(const [k,m] of plate.entries()){
          const x=rack(k),on=z[k+1];
          R(x-27,175,54,30,on?mint:steel,on?ink:dim,5);
          W(x,222,m+" g",on?mint:dim,17);
          if(on){L(x-22,190,x-18,195,bg,3);L(x-18,195,x-13,185,bg,3);}
        }
      },
      live:z=>text("慢椅 @0 g，快椅 100 g。兩圈半徑 @1、@2 cm，側向力各 @3、@4 N。",mass(z),...rows.map((r,k)=>n(100*radius(k,z[0]),2)),n(force(0,z),3),n(force(1,z),3)),
      judge(z){
        const d=abs(radius(0,z[0])-radius(1,z[0]));
        if(d>.03)return {ok:false,note:text("兩圈半徑差 @0 cm。加砝碼不改變穩定張角，把繩長分給圈較小的一側。",n(100*d,1))};
        const f=100*(force(0,z)/force(1,z)-1),ok=abs(f)<=3;
        return {ok,note:text(ok?"兩圈半徑差 @0 cm，側向力只差 @1%。慢椅多加的質量補回轉速較低的影響。":
          "半徑差已在 @0 cm 左右，慢椅相對快椅的側向力差為 @1%。正值表示慢椅太重。",n(100*d),n(ok?abs(f):f,2))};
      }
    };
  });
})(window.ProbeLab);
