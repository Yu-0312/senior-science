/* Measured evidence, wave and thermal lab 1. Each setup uses only the public notebook. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {register,axis,choice,rail,handle,line}=kit.inquiry;
  const {pi,tau,deg,clamp,round,num,pts,mix,polar,arc,scale,diamond,near,duo,triple,keys,unit,reading,verdict,mark}=kit.inquiryWave;

  register("spring","透明尺下的箱重",
    "加掛質量至少相差 1 kg，量兩次週期。能把尺伸到沒有砝碼的那一側，找出原來的總質量嗎？",c=>{
    const pair=duo(c,(a,b)=>Math.abs(a.x-b.x)>=1);
    if(!pair)return {need:"讓兩次加掛質量相差至少 1 kg，尺的角度才看得清楚。"};
    const [a,b]=pair.sort((u,v)=>v.x-u.x),A=reading(a)**2,B=reading(b)**2;
    const X=x=>278+66*x,Y=y=>191-y*15.5,M=i=>i/10,fit=i=>A*(M(i)+b.x)/(M(i)+a.x);
    const intercept=(A*b.x-B*a.x)/(A-B);
    const value=i=>(i?"Δm = −":"Δm = ")+unit(M(i),"kg");
    const live=([i])=>value(i)+" · #"+b.n+" T² ≈ "+unit(fit(i),"s²",3);
    return {
      keys:keys(pair),
      ask:"抓住尺身繞固定點轉動，讓尺邊穿過兩個 T² 測點。零點左方的長度就是箱和車的總質量。",
      hint:"T² 與總質量成正比。把直線延到 T²＝0，相當於要扣掉多少質量？",
      axes:[axis("推回的原質量",35,2,i=>unit(M(i),"kg"))],
      grips:([i])=>{
        const u=X(a.x),v=Y(A),w=mix(u,X(-M(i)),.68),h=mix(v,191,.68);
        return [handle([0],w,h,(_,[x,y],[s,t])=>{
          const cut=u+(x-s+w-u)*(191-v)/Math.max(1,y-t+h-v);
          return [round((X(0)-cut)/6.6,35)];
        },gold,{radius:32})];
      },
      draw([i],t){
        const x=X(-M(i)),u=X(a.x),v=Y(A),w=X(b.x);
        R(34,34,244,156,"#18263b","none",3);
        for(let j=2;j<=10;j+=2){
          L(40,Y(j),422,Y(j),steel,1,true);
          W(447,Y(j),j,dim,17);
        }
        scale(X(-3.5),191,X(2),191,55,5,8);
        for(let j=-3;j<=2;j++)W(X(j),216,j,ink,18);
        W(42,216,"kg",dim,18);W(444,180,"s²",ink,19);
        L(X(0),28,X(0),191,dim,1.8);L(x,191,X(0),191,gold,4);
        const dx=u-x,dy=v-191,len=Math.hypot(dx,dy),p=dy*12/len,q=-dx*12/len;
        P([[x,191],[x+p,191+q],[u+p,v+q],[u,v]],gold,1.4,"#52462c",true);
        L(u,v,mix(u,x,t),mix(v,191,t),gold,2.5);
        for(let j=1;j<20;j++){
          const h=j%5?.34:.8,px=mix(x,u,j/20),py=mix(191,v,j/20);
          L(px,py,px+h*p,py+h*q,dim,1);
        }
        L(w,Y(B),w,Y(fit(i)),red,2,true);
        mark(u,v,blue,7);diamond(w,Y(B),7,mint);
        W(88,20,"T² / s²",blue,18);
        W(253,20,value(i),gold,19);
      },
      live,
      judge([i]){
        const delta=M(i)+intercept,ok=Math.abs(delta)<.06;
        return verdict(ok,live([i]),ok?"兩點在同一直線上，負截距的絕對值就是原質量。":delta<0?"尺邊從低負載測點下方經過，斜率太陡。":"尺邊高過低負載測點，斜率太緩。");
      }
    };
  });

  register("pendulum","兩座鐘共用一支槌",
    "量不同擺長的週期，找短擺三趟和長擺兩趟能一起回到起點的一對。每趟都是完整來回。",c=>{
    const pair=duo(c,(a,b)=>Math.abs(3*Math.min(reading(a),reading(b))-2*Math.max(reading(a),reading(b)))<.003);
    if(!pair)return {need:"把短週期乘 3、長週期乘 2。找兩個乘積相差不到 0.003 s 的紀錄。"};
    pair.sort((a,b)=>a.x-b.x);
    const periods=pair.map(reading),sec=i=>i/20,X=s=>257+42*s,phi=i=>tau*(sec(i)/5-.25);
    const live=([i])=>unit(sec(i),"s")+" · "+periods.map((p,j)=>"#"+pair[j].n+" × "+num(sec(i)/p,2)).join(" / ");
    return {
      keys:keys(pair),
      ask:"從左端同時放開。轉動五秒一圈的鐘槌，讓短擺第三趟與長擺第二趟同時回到左端，誤差在 0.05 s 內。",
      hint:"每條紙帶先印出第一趟。同時過中央卻往不同方向，還沒有回到起點。",
      axes:[axis("敲鐘時刻",90,24,i=>unit(sec(i),"s"))],
      grips:()=>[rail(0,pts(90,i=>polar(105,115,83,phi(i))),gold)],
      draw([i],t){
        const s=sec(i)*t,x=X(s);
        C(105,115,87,steel,dim,2);
        C(105,115,68,bg);
        for(let k=0;k<100;k+=2)L(...polar(105,115,k%10?77:70,phi(k)),...polar(105,115,85,phi(k)),ink,1.5);
        L(105,115,...polar(105,115,83,phi(i*t)),gold,3.5);
        C(105,115,6,ink);W(105,222,unit(sec(i),"s"),gold,19);
        scale(X(0),192,X(4.5),192,45,5,7);
        for(let k=0;k<=4;k++)W(X(k),217,k,dim,17);
        W(454,217,"s",ink,17);W(349,24,"3T₁ ≈ 2T₂",ink,20);
        for(const [j,p] of periods.entries()){
          const y=82+73*j,r=31+9*j,col=j?mint:blue;
          R(252,y-26,202,52,bg,steel);
          const angle=.56*Math.cos(tau*s/p),pt=polar(221,y-23,r,pi/2+angle);
          arc(221,y-23,r,pi/2-.56,pi/2+.56,dim);
          L(221,y-23,...pt,ink,2);mark(...pt,col,6);
          const trace=z=>[X(z),y-17*Math.cos(tau*z/p)];
          P(pts(42,(_,u)=>trace(u*p)),col,2.6);
          L(X(0),y,X(4.5),y,dim,1,true);
          if(s>p)P(pts(80,(_,u)=>trace(mix(p,s,u))),col,1.8);
          mark(...trace(s),gold);
        }
        L(x,40,x,185,gold,2);
        for(let j=0;j<2;j++)R(x-8,60+73*j,16,8,gold);
        C(221,59,3,dim);C(221,132,3,dim);
      },
      live,
      judge([i]){
        const s=sec(i),d=periods.map((p,j)=>s-p*(3-j)),ok=d.every(v=>Math.abs(v)<=.05);
        return verdict(ok,live([i]),ok?"三趟和兩趟同時回到原處，下一趟也會同向出發。":d[0]<0?"敲早了，短擺還沒完成三趟。":"槌落下時，長擺已經開始下一趟。");
      }
    };
  });

  register("shm-energy","快門切出的功",
    "同一振幅拍兩張不同位置的照片。能用彈簧作功，找回指定的動能嗎？",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x&&a.z!==b.z);
    if(!rows)return {need:"保留同一個振幅，改快門位置再拍一次。"};
    const [a,b]=rows,offset=r=>r.x*r.z/100;
    // A four-significant-digit reading can shift the fitted coefficient by
    // up to 0.016 mJ/cm² for a 25% exposure. Keep only supported digits.
    const k=+((reading(a)-reading(b))/(offset(b)**2-offset(a)**2)).toFixed(1);
    const X=x=>54+47*x,Y=x=>166-16*x;
    const shape=([i,j])=>{
      const A=c.xs[i],x=A*c.zs[j]/100;
      return {A,x,K:k*(A*A-x*x)};
    };
    const live=s=>{
      const {A,x}=shape(s);
      return "A = "+unit(A,"cm")+" · x = "+unit(x,"cm")+" · |F| "+unit(2*A,"N")+" → "+unit(2*x,"N");
    };
    return {
      keys:keys(rows),
      ask:"沿斜線拉釋放點，在下方移快門。讓兩點間的陰影面積對應動能 "+c.target+" mJ。",
      hint:"斜線是彈力大小。從釋放點向左，到快門為止的面積才是已做的功。用兩次實測的動能差核對。",
      axes:[axis("釋放點",c.xs.length-1,1,i=>unit(c.xs[i],"cm")),axis("快門比例",c.zs.length-1,3,j=>c.zs[j]+"%")],
      grips:([i])=>[rail(0,c.xs.map(x=>[X(x),Y(x)]),gold),rail(1,c.zs.map(z=>[X(c.xs[i]*z/100),203]),mint)],
      draw(s,t){
        const {A,x}=shape(s),z=mix(A,x,t);
        for(let f=0;f<=16;f+=4){
          L(X(0),Y(f/2),X(8),Y(f/2),steel,1,true);
          W(29,Y(f/2),f,dim,18);
        }
        W(88,21,"|F| / N",ink,18);
        W(250,21,c.target+" mJ",gold,20);
        scale(X(0),166,X(8),166,32,4,7);
        P([[X(z),166],[X(z),Y(z)],[X(A),Y(A)],[X(A),166]],gold,1.5,"#564425",true);
        L(X(0),166,X(8),Y(8),blue,3);
        for(const r of rows){
          diamond(X(offset(r)),Y(offset(r)),5.6,violet);
          L(X(offset(r)),Y(offset(r)),X(offset(r)),166,violet,1.5,true);
        }
        L(X(A),Y(A),X(A),166,gold,2.2);
        L(X(x),Y(x),X(x),203,mint,1.8);
        L(X(0),203,X(A),203,mint,2);
        for(const v of c.zs)C(X(A*v/100),203,3,mint);
        for(const j of [2,4,6,8])W(X(j),223,j,dim,17);
        W(32,219,"cm",ink,18);
      },
      live,
      judge(s){
        const {K}=shape(s),ok=near(K,c.target,.45);
        return verdict(ok,"K ≈ "+unit(K,"mJ",1),ok?"陰影正好補出動能，快門左方仍是彈性位能。":K<c.target?"面積不足，放遠一點或讓車更靠近中央再拍。":"面積過大，試著讓快門提早拍。");
      }
    };
  });

  register("damped-oscillation","吊燈防碰護套",
    "離中心超過 1 cm 就可能撞上護套。找兩次檢查，一次還太大，另一次已經安全。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)>1)!==(reading(b)>1));
    if(!rows)return {need:"量一筆振幅上限大於 1 cm 的紀錄，再量一筆不超過 1 cm 的。"};
    const [a,b]=rows,rate=Math.log(reading(b)/reading(a))/(b.x-a.x);
    const amp=s=>reading(a)*Math.exp(rate*(s-a.x)),X=s=>38+40*s,Y=y=>112-10.5*y;
    const sec=i=>i/10,when=a.x-Math.log(reading(a))/rate;
    const live=([i])=>unit(sec(i),"s")+" · "+"下次整秒檢查 "+unit(Math.ceil(sec(i)),"s");
    return {
      keys:keys(rows),
      ask:"把護套從右向左推到最早安全時刻，讓整個振幅包絡都能通過。最多可晚 0.1 s。",
      hint:"不要只看燈座通過中央。振幅上限每秒乘 0.72，試著在兩次檢查之間推估。",
      axes:[axis("護套起點",100,85,i=>unit(sec(i),"s"))],
      grips:()=>[rail(0,line(100,X(0),69,X(10),69),gold)],
      draw([i],t){
        const x=X(sec(i));
        for(const y of [0,1,-1])L(38,Y(y),438,Y(y),y?dim:steel,1.4,true);
        for(const r of rows)for(const d of [-1,1]){
          const y=Y(d*reading(r));L(X(r.x),112,X(r.x),y,steel,2);
          diamond(X(r.x),y,5,mint);
        }
        const q=pts(180,(_,u)=>[X(10*u),Y(amp(10*u)*Math.cos(6*tau*u))]);
        P(q.slice(0,Math.max(2,Math.ceil(t*q.length))),blue,2);
        for(const d of [-1,1]){
          P(pts(92,(_,u)=>[X(u*10),Y(d*amp(u*10))]),mint,1.7);
          const y=Y(d);R(x,d>0?y-9:y,451-x,9,steel,gold,2);
        }
        L(x,69,x,92,gold,5);R(x-6,82,12,11,gold);
        scale(38,200,438,200,20,2,6);
        for(let j=0;j<=10;j+=2)W(X(j),219,j+" s",ink,17);
        W(235,22,unit(sec(i),"s"),gold,20);
        W(392,22,"±1 cm",mint,18);
      },
      live,
      judge([i]){
        const d=sec(i)-when,ok=d>=-1e-7&&d<=.100001;
        return verdict(ok,"A ≈ "+unit(amp(sec(i)),"cm",3),ok?"整個包絡剛進入護套，往後只會更小。":d<0?"太早，燈雖可能在中央，振幅上限還會超出。":"雖已安全，護套前還空著一段可用時間。");
      }
    };
  });

  register("resonance","琴箱的觸簧",
    "掃頻找到一個比左右鄰檔都高的峰。可以讓觸簧只在這一檔響嗎？",c=>{
    const rows=triple(c,(a,b,d)=>b.i===a.i+1&&d.i===b.i+1&&reading(b)>Math.max(reading(a),reading(d)));
    if(!rows)return {need:"在較響的頻率左右各試一檔。要看見先升後降的三個相鄰倍率。"};
    const Y=a=>202-760*(a-2.32),gap=i=>2.32+.005*i;
    const crank=i=>[335+Math.sqrt(94**2-(Y(gap(i))-110.8)**2),Y(gap(i))];
    const live=([i])=>"× "+num(gap(i),3);
    return {
      keys:keys(rows),
      ask:"沿右輪轉動偏心銷，銷釘會沿槽滑動並升降觸簧。圖放大了行程頂端，只讓中間頻率碰到簧片，兩鄰都不碰。",
      hint:"行程等於間隙就會碰到。先看兩側中較高的那一個，再比較峰值。",
      axes:[axis("接觸倍率",48,9,i=>"× "+num(gap(i),3))],
      grips:()=>[rail(0,pts(48,crank),gold)],
      draw([i],t){
        const y=Y(gap(i));
        W(390,224,live([i]),gold,18);
        for(const u of [2.35,2.45,2.55]){
          W(38,Y(u),num(u,2),dim,18);L(64,Y(u),309,Y(u),steel,1,true);
        }
        for(const [j,r] of rows.entries()){
          const x=97+j*83,v=Y(reading(r)),p=mix(201,v,clamp(3*t-j));
          R(x-26,p,52,203-p,j===1?"#276058":"#244565",j===1?mint:blue,3);
          L(x-28,v,x+28,v,ink,2.5);
          W(x,224,r.x+" Hz",ink,18);
        }
        scale(306,Y(gap(48)),306,Y(gap(0)),48,4,7);
        P(pts(48,crank),steel,7);
        L(335,110.8,...crank(i),blue,4);
        C(335,110.8,5,ink);
        R(64,y-6,263,6,"#715331",gold,2);
        R(327,y-7,117,14,bg,gold,4);
        for(const x of [97,180,263])C(x,y,3,gold);
      },
      live,
      judge([i]){
        const hits=rows.map(r=>reading(r)+1e-9>=gap(i)),count=hits.filter(Boolean).length;
        return verdict(count===1&&hits[1],live([i]),!count?"觸簧太高，三檔都搆不到。":count===1?"峰頂剛好夠高，左右兩檔仍有空隙。":hits[0]?"低頻那一側也會接觸，間隙不夠大。":"高頻那一側也會碰到。");
      }
    };
  });

  register("coupled-oscillators","交棒時的兩個相位",
    "維持車重，量兩種耦合。兩車一起振動的頻率藏在交棒時間和反相頻率裡。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z);
    if(!rows)return {need:"兩車質量固定，換一支中間彈簧再試一次。"};
    const hz=i=>.5+i/100,turns=(r,i)=>(r.ys[1]-hz(i))*reading(r);
    const path=pts(100,(_,u)=>polar(240,188,155,pi+u*pi));
    const live=([i])=>"f = "+unit(hz(i),"Hz")+" · Δφ "+rows.map(r=>num(360*turns(r,i),1)+"°").join(" / ");
    return {
      keys:keys(rows),
      ask:"沿大弧轉動同相頻率。每個小盤都停在該次交棒時刻，讓反相針第一次領先半圈，容許差 8°。",
      hint:"金針用實測反相頻率。兩針走過的圈數差等於頻率差乘交棒時間，不能多繞一整圈。",
      axes:[axis("同相頻率",100,54,i=>unit(hz(i),"Hz"))],
      grips:()=>[rail(0,path,mint)],
      draw([i],t){
        P(path,steel,8);
        for(let j=0;j<=100;j+=2){
          const a=pi*(1+j/100);
          L(...polar(240,188,j%10?151:143,a),...path[j],dim,1.7);
        }
        for(const [j,r] of rows.entries()){
          const x=181+118*j,y=147;
          C(x,y,45,bg,steel,3);
          for(let k=0;k<12;k++)C(...polar(x,y,39,k*tau/12),1.7,dim);
          for(const [f,col] of [[r.ys[1],gold],[hz(i),mint]]){
            const angle=tau*t*f*reading(r)-pi/2;
            A(x,y,...polar(x,y,36,angle),col,3);
          }
          C(x,y,4,ink);W(x,214,unit(reading(r),"s",3),ink,18);
        }
        W(240,76,unit(hz(i),"Hz"),mint,20);
        W(75,215,"0.5",dim,18);W(408,215,"1.5",dim,18);
      },
      live,
      judge([i]){
        const err=rows.map(r=>(turns(r,i)-.5)/reading(r)),ok=err.every((d,j)=>Math.abs(d*reading(rows[j]))<=8/360);
        return verdict(ok,live([i]),ok?"兩次都首次反向，原車的兩個模態恰能抵消。":err[0]>0?"金針多走超過半圈，兩種頻率差太大。":"金針還沒領先半圈，留意兩針轉動順序。");
      }
    };
  });

  register("physical-pendulum","用圓規找平衡孔",
    "量兩個掛孔的週期。把展品換算成等週期的單擺，借半圓找出最快的掛法。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"測兩個不同掛孔的週期，重心到掛孔的距離記作 d。"};
    const spans=rows.map(r=>[r.x,9.8*(reading(r)/tau)**2-r.x]);
    const r=i=>.1+i*.025,X=176,Y=177,u=155;
    const live=([i])=>"d = "+unit(r(i),"m",3)+" · L = "+spans.map(([a,b])=>num(a+b,3)).join(" / ")+" m";
    return {
      keys:keys(rows),
      ask:"拉圓規尖端到兩個半圓共同的高度，看虛弧如何轉回水平。這個半徑就是最快掛孔到重心的距離。",
      hint:"以 L＝g(T/2π)² 為直徑。重心把它分成 d 與 L−d，垂線長度的平方等於兩段的乘積。兩段相等時 L 最短。",
      axes:[axis("圓規半徑",36,29,i=>unit(r(i),"m",3))],
      grips:([i])=>[handle([0],X,Y-u*r(i),(_,[x,y],[s,t])=>[round((Math.hypot(x-s,y-t-u*r(i))/u-.1)/.025,36)],gold)],
      draw([i],t){
        const q=u*r(i);
        L(27,Y,425,Y,dim,2);
        for(const [j,[a,b]] of spans.entries()){
          const c=j?mint:blue;
          arc(X+u*(b-a)/2,Y,u*(a+b)/2,pi,tau,c,2.8,68);
          diamond(X-a*u,Y,5,c);mark(X+b*u,Y,c,4);
        }
        L(X,Y-159,X,Y+6,dim,1.7,true);
        scale(X,Y+12,X+u,Y+12,10,5,7);
        for(let j=0;j<28;j+=2)arc(X,Y,q,pi*(j/28-1)/2,pi*((j+1)/28-1)/2,gold,1.8,3);
        L(X,Y,X,Y-q,gold,3);
        L(X,Y,...polar(X,Y,q,(t-1)*pi/2),gold,2.5);
        C(X,Y,5,ink);C(X+q,Y,6,bg,gold);
        W(44,30,"L₁",blue,19);W(98,30,"L₂",mint,19);
        W(X,216,"0",dim,18);W(X+u,216,"1 m",dim,18);W(405,216,unit(r(i),"m",3),gold,19);
      },
      live,
      judge([i]){
        const err=spans.map(([a,b])=>r(i)-Math.sqrt(a*b)),ok=err.every(d=>Math.abs(d)<.013);
        return verdict(ok,live([i]),ok?"兩段長度相等，等效擺長和週期同時最小。":err[0]<0?"圓規還夠不到半圓，離重心太近會缺少回復力矩。":"超出共同高度，離重心太遠又會加大轉動慣量。");
      }
    };
  });

  register("torsion-pendulum","拼裝雙環扭擺",
    "任選兩種珠串量週期。每串均分成 24 份，每份都是一對對稱小珠，半徑維持原值。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"量兩串不同珠子各自的完整週期。"};
    const [a,b]=rows,ta=reading(a),tb=reading(b);
    const five=i=>5*Math.sqrt(mix(tb*tb,ta*ta,i/24));
    const target=+five([7,13,17][c.variant]).toFixed(3);
    const path=pts(24,(_,u)=>polar(143,118,99,(u+1)*pi));
    const live=([i])=>"#"+a.n+" × "+i+"/24 · #"+b.n+" × "+(24-i)+"/24";
    return {
      keys:keys(rows),
      ask:"沿半圓分配兩種對稱珠組，共取 24 份。讓五個週期合計 "+unit(target,"s",3)+" ± 0.004 s。",
      hint:"每串只用一部分，轉動慣量也取同一比例。先按比例加兩個週期的平方，再開根號。",
      axes:[axis("第一串取用份數",24,1,i=>i+" / 24")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const radii=[15,8,25,10],max=Math.max(...rows.map(q=>radii[q.x]));
        P(path,steel,6);
        const ang=pi*(i/24+1);
        const drift=.12*Math.sin(tau*5*t);
        L(143,118,...path[i],gold,1.8,true);
        L(143,118,...polar(143,118,83,ang-pi),gold,1.5,true);
        for(const [j,r] of rows.entries()){
          const R=radii[r.x]*78/max,col=j?blue:mint;
          C(143,118,R,"none",steel,2);
          for(let n=j?i:0;n<(j?24:i);n++){
            for(const flip of [0,pi])C(...polar(143,118,R,pi+flip+(n+.5)*pi/24+drift),Math.min(4,R*.052),col);
          }
        }
        C(143,118,8,bg,gold);C(143,118,3,ink);
        for(const [j,r] of rows.entries()){
          const y=48+72*j,col=j?blue:mint;
          W(353,y,"#"+r.n+"   "+radii[r.x]+" cm",col,19);
          for(let k=0;k<24;k++)R(258+8*k,y+17,6,16,k<(j?24-i:i)?col:steel,"none",2);
        }
        W(353,192,"5T ≈ "+unit(target,"s",3),gold,20);
      },
      live,
      judge([i]){
        const time=five(i),ok=near(time,target,.004);
        return verdict(ok,"5T ≈ "+unit(time,"s",3),ok?"各份慣量相加，五次往返剛好同拍。":time<target?"五拍提前了，週期較長的那串要多取一些。":"五拍落後了，換幾對週期較短的珠組。");
      }
    };
  });

  register("resonance-phase-lag","剪一段四分之一拍",
    "找到落後角剛好跨過直角的兩個相鄰頻率。用錄波紙帶估算波峰隔了幾毫秒。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(a.i-b.i)===1&&(reading(a)<90)!==(reading(b)<90));
    if(!rows)return {need:"相鄰兩檔中，找一筆落後不足 90°，另一筆至少 90°。"};
    rows.sort((a,b)=>a.x-b.x);
    const [a,b]=rows,f=mix(a.x,b.x,(90-reading(a))/(reading(b)-reading(a)));
    const ms=i=>80+i,step=4.6,X=d=>94+step*(d-80);
    const at=r=>1000*reading(r)/(360*r.x);
    const live=([i])=>"Δt = "+unit(ms(i),"ms")+" · "+rows.map(r=>num(reading(r),2)+"°").join(" / ");
    return {
      keys:keys(rows),
      ask:"視兩點間的角度變化為直線。滑動裁刀，在落後 90° 的頻率剪出兩峰時間差，容許 1 ms。",
      hint:"先從兩個頻率內插出直角的位置，再取該週期的四分之一。圖中的刻度從力峰後 80 ms 開始。",
      axes:[axis("紙帶時間差",75,11,i=>unit(ms(i),"ms"))],
      grips:()=>[rail(0,line(75,X(80),29,X(155),29),gold)],
      draw([i],t){
        R(81,48,371,125,"#152d42",steel,6);
        for(const [j,r] of rows.entries()){
          const y=78+j*66,p=at(r),col=j?mint:blue;
          W(45,y-10,num(r.x,1),col,18);W(45,y+10,"Hz",dim,17);
          L(94,y+10,439,y+10,steel,1);
          P(pts(72,(_,u)=>{
            const d=80+75*u,phase=(d-p)*r.x*tau/1000;
            return [X(d),y-15+96*(1-Math.cos(phase))];
          }),col,2.8);diamond(X(p),y-15,5,col);
        }
        const cut=X(ms(i));
        L(cut,35,cut,47+128*t,gold,2.3,true);
        P([[cut-9,45],[cut+9,45],[cut,55]],gold,1,gold,true);
        scale(X(80),185,X(155),185,75,5,9);
        for(let j=80;j<=150;j+=10)W(X(j),213,j,ink,17);
        W(46,213,"ms",gold,18);
      },
      live,
      judge([i]){
        const angle=.36*f*ms(i),ok=near(ms(i),250/f,1);
        return verdict(ok,live([i]),ok?"剪下來的時間約為這個週期的四分之一。":angle<90?"這一段不到四分之一圈。要把角度換成秒，先找同一頻率的週期。":"紙帶太長，兩筆量測的每一度不代表同樣的毫秒數。");
      }
    };
  });

  register("pendulum-measure-g","消去停表延遲",
    "分別計時，讓兩次相差至少 8 個完整週期。用等距分規分出一圈真正要花的時間。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(a.x-b.x)>=8);
    if(!rows)return {need:"拉開兩次的週期數，至少相差 8 圈，降低總時間末位的影響。"};
    const [a,b]=rows.sort((a,b)=>a.x-b.x),count=b.x-a.x,span=reading(b)-reading(a);
    const sec=i=>1.96+i*.002,X=p=>243+4800*(p-2);
    const live=([i])=>"T = "+unit(sec(i),"s",3)+" · "+count+"T = "+unit(sec(i)*count,"s",3);
    return {
      keys:keys(rows),
      ask:"張開等距分規，讓末齒對準較長的停表刻痕。下方放大齒距，對照分規總秒數。",
      hint:"兩支表都多記 0.20 s。從長的讀數扣掉短的，再除以多出的圈數，取最接近的一格。",
      axes:[axis("分規齒距",40,5,i=>unit(sec(i),"s",3))],
      grips:()=>[rail(0,line(40,X(1.96),169,X(2.04),169),gold)],
      draw([i],t){
        const T=sec(i),start=35,k=401/reading(b);
        for(const [j,r] of rows.entries()){
          const y=45+39*j,col=j?mint:blue,x=start+k*reading(r);
          R(start,y-9,x-start,18,steel,col,4);
          for(let n=0;n<r.x;n++)C(start+(n+.5)*(x-start)/r.x,y,2.4,col);
          L(x,y-12,x,y+12,ink,2.5);
          W(121+232*j,18,r.x+"T  "+r.values[0]+" s",col,18);
        }
        const left=start+k*reading(a);
        L(left,56,left,117,blue,1.7,true);
        L(left,111,left+k*T*count,111,gold,3);
        for(let j=0;j<=count;j++)L(left+k*T*j,103,left+k*T*j,119,gold,1.8);
        const x=X(T);
        scale(51,188,435,188,40,5,7);
        for(let j=0;j<=40;j+=10)W(X(sec(j)),215,num(sec(j),3),dim,18);
        W(242,138,count+"T = "+unit(T*count,"s",3),mint,18);
        L(x,151,x,188,gold,2.6);
        C(x,169,12,"none",gold,1);
        L(left,112,left+k*T*count*t,112,ink,1.2,true);
        W(29,139,"T",ink,19);
      },
      live,
      judge([i]){
        const diff=sec(i)-span/count,ok=Math.abs(diff)<=.00101;
        return verdict(ok,live([i])+" · g ≈ "+unit((tau/sec(i))**2,"m/s²",2),ok?"停表延遲在相減時消去，這個週期可用來反推重力。":diff<0?"末齒還沒碰到刻痕，估出的週期太短，重力會偏大。":"分規張得太開了，先扣除較短的總時間。");
      }
    };
  });

  register("spring-measure-k","把秤尺歸零",
    "讓兩個秤讀數至少相差 4 cm，用兩枚砝碼留下的指針位置找回空載零點。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(reading(a)-reading(b))>=3.9999);
    if(!rows)return {need:"讓兩次指針差至少 4 cm。換一枚和前次質量差較大的砝碼。"};
    const zero=i=>i*.05,X=x=>24+21*x,phi=i=>pi*(-1.21+1.42*i/60);
    const slope=(reading(rows[0])-reading(rows[1]))/(rows[0].x-rows[1].x);
    const estimate=(r,i)=>9.8*r.x/10/(reading(r)-zero(i));
    const live=([i])=>"0 g → "+unit(zero(i),"cm");
    return {
      keys:keys(rows),
      ask:"轉動右輪帶動副尺。讓兩個指針各自對準原砝碼質量，找出原尺上相當於 0 g 的刻度。",
      hint:"兩點的質量差對應伸長差。先算每 100 g 會移動幾公分，副尺就能往回推到空載。",
      axes:[axis("副尺零點",60,44,i=>unit(zero(i),"cm"))],
      grips:()=>[rail(0,pts(60,i=>polar(392,115,65,phi(i))),gold)],
      draw([i],t){
        const x=X(zero(i)),d=slope;
        W(40,22,"cm",ink,17);
        scale(24,72,276,72,60,5,9);
        for(let j=0;j<=12;j+=2)W(X(j),51,j,ink,18);
        R(x-9,131,228,63,"#344238",gold,6);
        scale(x,139,x+5250*d,139,50,5,10,gold);
        for(let j=0;j<=250;j+=50)W(x+21*j*d,163,j,gold,17);
        W(292,111,"g",gold,18);
        const angle=phi(i);
        C(392,115,65,steel,dim,2);
        arc(392,115,55,phi(0),phi(60),dim,2.2);
        for(let k=0;k<=60;k+=5)L(...polar(392,115,50,phi(k)),...polar(392,115,58,phi(k)),ink,2);
        L(392,115,...polar(392,115,65,angle),gold,3);
        L(392,115,329,176,dim,3);
        C(329,176,14,steel,ink,2);
        for(let n=0;n<8;n++)L(329,176,...polar(329,176,15,-angle+pi*n/4),ink,1.3);
        L(x+199,192,x+323,192,gold,4);
        for(let k=0;k<=20;k++)L(x+201+k*6,192,x+201+k*6,188,gold,2);
        W(396,22,unit(zero(i),"cm"),gold,18);
        for(const [j,r] of rows.entries()){
          const pos=X(reading(r)),marker=x+21*d*r.x,col=j?mint:blue;
          L(pos,72,pos,114,col,3);diamond(pos,115,5,col);
          L(marker,139,marker,123,col,3);diamond(marker,122,5,col);
          L(marker,116,mix(marker,pos,t),116,col,1.5,true);
          W(120+j*227,217,r.x+" g · "+r.values[0]+" cm",col,17);
        }
      },
      live,
      judge([i]){
        const ok=rows.every(r=>near(9.8*r.x/10,.98*(reading(r)-zero(i))/slope,.75));
        const r=rows[0];
        const k=reading(r)>zero(i)?" · k ≈ "+unit(estimate(r,i),"N/m",1):"";
        return verdict(ok,live([i])+k,ok?"扣掉共同偏移後，兩次量到的彈性常數一致。":zero(i)>.04?"對照同色指針。若副尺標記偏右，表示扣掉的長度過多。":"原尺的零點並不對應空載。");
      }
    };
  });

  register("buoyancy","箱上的載重色帶",
    "量兩個不同的吃水深度。箱子至少載 4 臺，請在貨物質量尺上標出吃水 14 到 16 cm 的完整區間。",c=>{
    const rows=duo(c,(a,b)=>a.ys[1]!==b.ys[1]);
    if(!rows)return {need:"改一臺儀器或一塊配重，讓兩次吃水深度不同。"};
    const [a,b]=rows,weight=r=>r.ys[0]+2*r.z;
    const rate=(weight(a)-weight(b))/(a.ys[1]-b.ys[1]),depth=w=>a.ys[1]+(w-weight(a))/rate;
    const X=w=>31+(w-10)*8,edge=i=>i+10;
    const live=s=>s.map(i=>edge(i)).sort((a,b)=>a-b).join("–")+" kg";
    return {
      keys:keys(rows),
      ask:"抓夾鉗，左右移動、上提張開。讓兩腳圈定所有安全的整公斤載重。儀器和配重都算，空箱不算。",
      hint:"吃水每多 1 cm 能多載幾公斤？從任一筆實測，算到兩條安全線還能加減多少重量。",
      axes:[axis("第一夾腳",30,8,i=>unit(edge(i),"kg")),axis("第二夾腳",30,16,i=>unit(edge(i),"kg"))],
      grips:([i,j])=>[handle([0,1],31+4*(i+j),162-4*Math.abs(i-j),(_,[x,y],[s,t])=>{
        const m=(i+j)/2+(x-s)/8,r=Math.max(0,Math.abs(i-j)/2-(y-t)/8);
        const ends=[round(m-r,30),round(m+r,30)];
        return i>j?ends.reverse():ends;
      },gold)],
      draw([i,j],t){
        for(const [n,r] of rows.entries()){
          const x=344,z=95+112*n,y=z-2.9*r.ys[1];
          R(x+4,z-58,77,58,"none",dim,3);
          R(x,y,86,z-y,"#255273","none",1);L(x-8,y,x+94,y,blue,2.5);
          for(const d of [14,16])L(x+55,z-2.9*d,x+89,z-2.9*d,gold,2.5);
          W(385,z-74,weight(r)+" kg · "+r.values[1]+" cm",ink,17);
        }
        const u=X(edge(i)),v=X(edge(j)),l=Math.min(u,v),h=Math.max(u,v);
        const x=(u+v)/2,y=162-(h-l)/2;
        for(const a of [u,v]){
          L(x,y,a,162,gold,4);L(a,162,a,194,gold,3);
        }
        L(x,y-14,x,y+11,ink,4);
        R(l-4,173,8+(h-l)*t,24,"#245b52",mint,4);
        scale(X(10),179,X(40),179,30,5,9,ink);
        for(let n=10;n<=40;n++)if(n%5===0)W(X(n),213,n,ink,17);
        W(150,19,live([i,j]),gold,18);
      },
      live,
      judge(s){
        const [lo,hi]=s.map(i=>depth(edge(i))).sort((a,b)=>a-b);
        const ok=near(lo,14,.01)&&near(hi,16,.01);
        return verdict(ok,"d = "+num(lo)+"–"+unit(hi,"cm"),ok?"這段貨物質量讓探頭入水，且不越過安全線。":lo<13.99?"色帶包含探頭還沒浸到的輕載。":hi>16.01?"較重的一端超過安全吃水。":"還有合適的載重沒有塗到。");
      }
    };
  });

  register("spring-scale-buoyancy","給浮標刻水線",
    "量同一柱體的兩個排液量和秤讀數。換成 120 g、截面 10 cm² 的直筒浮標，預測會浸多深。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"改變浸沒體積，再量一次拉力。"};
    const [a,b]=rows,loss=(reading(a)-reading(b))/(b.x-a.x);
    const h=i=>4+i/2,Y=d=>210-9*d;
    const live=([i])=>"h = "+unit(h(i),"cm")+" · V = "+unit(10*h(i),"mL");
    return {
      keys:keys(rows),
      ask:"在浮標上由底往上刻水線，讓浮力支撐它的重量。取 g＝10 m/s²。",
      hint:"體積增加時，秤少拉的力就是浮力的增加量。先算每排開 1 mL 增加多少浮力。",
      axes:[axis("水線高度",32,5,i=>unit(h(i),"cm"))],
      grips:()=>[rail(0,line(32,419,Y(4),419,Y(20)),gold)],
      draw([i],t){
        const y=Y(h(i));
        for(const [j,r] of rows.entries()){
          const x=71+105*j;
          L(x-32,44,x+32,44,steel,6);S(x,44,x,67+12*reading(r),7,10,ink);
          R(x-15,67+12*reading(r),30,39,steel,blue);
          L(x-28,106+12*reading(r)-r.x*.14,x+28,106+12*reading(r)-r.x*.14,blue,3);
          W(x,22,r.values[0]+" N",ink,18);W(x,210,r.x+" mL",blue,18);
        }
        R(270,y,180,222-y,"#1e4158","none",2);
        R(321,21,52,189,"#3e4657",ink,6);
        scale(373,210,373,30,20,5,7,ink);
        L(270,y,450,y,blue,2.4);L(316,y,419,y,gold,3);
        for(let d=0;d<=20;d+=5)W(251,Y(d),d,dim,17);
        L(330,33,364,33,red,4);L(330,42,364,42,red,4);
        A(339,112,339,112+43*t,gold,3);
        A(355,112,355,112-43*t*(10*h(i)*loss)/1.2,mint,3);
        W(414,209,"cm",ink,17);
      },
      live,
      judge([i]){
        const F=10*h(i)*loss,ok=near(F,1.2,.015);
        return verdict(ok,"F = "+unit(F,"N",3),ok?"排開的液體恰重 1.2 N，浮標在這條水線平衡。":F<1.2?"浮力不足，浮標會繼續下沉，水線往上移。":"排開太多液體，浮標會上浮。");
      }
    };
  });

// A sealed sample of this same liquid acts as ballast. Each section has
  // volume 80 mL. Flipping changes the draft but never the equilibrating volume.
  kit.inquiry.revise("spring-scale-buoyancy","把水線留在細頸上",
    "量兩組排液量與秤讀數。舀取排液量差的四成，裝入空殼質量 30 g 的浮標密封。導桿光滑，浮標保持直立。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"改變浸沒體積，再量一次拉力。"};
    const [a,b]=rows,loss=(reading(a)-reading(b))/(b.x-a.x);
    const fill=.4*Math.abs(b.x-a.x),weight=.30+fill*loss;
    const ends=["細端朝下","粗端朝下"];
    const Y=h=>216-8*h;
    function displaced(f,h){
      const bottom=f?8:16;
      return Math.min(bottom,h)*(f?10:5)+Math.max(0,h-bottom)*(f?5:10);
    }
    const neck=(f,h)=>f?h>8:h<16;
    const live=([f,k])=>ends[f]+" · h = "+unit(k/2,"cm")+" · V = "+unit(displaced(f,k/2),"mL");
    return {
      keys:keys(rows),
      ask:"內裝 "+unit(fill,"mL")+" 原液。點雙箭頭翻面，拖水線到平衡處，每小格 0.5 cm。水線須在每公分排開 5 mL 的細段。取 g＝10 m/s²。",
      hint:"秤少拉的力除以多排的體積，就是每毫升液體的重量。先算空殼加內液要排開幾毫升，再從底部逐段算高度。",
      axes:[choice("浮標朝向",ends,1),axis("由底量到水線",48,6,k=>unit(k/2,"cm"))],
      grips:()=>[
        handle([0],179,194,([f,k])=>[1-f,k],mint,{tap:true}),
        rail(1,line(48,445,Y(0),445,Y(24)),gold)
      ],
      draw([f,k],t){
        const h=k/2,y=Y(h),F=displaced(f,h)*loss;
        const joint=Y(f?8:16),lower=f?49:35,upper=f?35:49,cx=307;
        // The two scale readings, and a key for the two cross-sections.
        for(const [j,r] of rows.entries()){
          const v=21+30*j;
          W(54,v,r.x+" mL",blue,18);A(97,v,117,v,dim,1.7);
          W(159,v,r.values[0]+" N",ink,18);
        }
        L(13,69,205,69,steel,1.5);
        for(const j of [0,1]){
          const v=94+j*36,w=j?28:20;
          R(44-w,v-10,2*w,20,steel,ink,3);
          W(140,v,j?"10 cm² × 8 cm":"5 cm² × 16 cm",ink,17);
        }
        W(78,174,"30 g",ink,19);
        W(78,204,"+ "+unit(fill,"mL"),blue,19);
        arc(179,194,26,-1.28,1.08,mint,2.5);
        arc(179,194,26,pi-1.28,pi+1.08,mint,2.5);
        A(192,217,178,221,mint,2.5);A(166,171,180,167,mint,2.5);
        // The gold mark moves in 5 mm increments on a continuous ruler.
        L(222,12,222,228,steel,2);
        R(237,13,132,214,"#11283e",steel,6);
        R(238,y,130,226-y,"#1a4561","none",0);
        L(cx,9,cx,231,dim,4);
        P([[cx-upper,24],[cx+upper,24],[cx+upper,joint],[cx+lower,joint],
          [cx+lower,216],[cx-lower,216],[cx-lower,joint],[cx-upper,joint]],ink,2.1,"#273c53",true);
        L(cx-upper+7,30,cx-upper+7,joint-6,dim,2);
        L(cx-lower+7,joint+6,cx-lower+7,210,dim,2);
        L(cx-upper,32,cx+upper,32,steel,3);
        L(cx-lower,208,cx+lower,208,steel,3);
        L(cx-31,joint,cx+31,joint,dim,1.4,true);
        for(let v=0;v<=24;v+=4)W(388,Y(v),v,ink,17);
        scale(409,216,409,24,48,8,13,dim);
        L(237,y,368,y,blue,3);
        L(406,y,445,y,gold,3);
        diamond(363,y,6,gold);
        A(cx-10,120,cx-10,120+43*weight*t,gold,4);
        A(cx+10,120,cx+10,120-43*F*t,mint,4);
      },
      live,
      judge([f,k]){
        const h=k/2,F=displaced(f,h)*loss,balance=near(F,weight,1e-7),thin=neck(f,h);
        const result="F = "+unit(F,"N",3)+" · W = "+unit(weight,"N",3);
        if(!thin&&!balance&&near(F,weight,loss*2.5)&&!!f===(weight/loss<80))
          return verdict(false,result,"平衡點靠近粗段。先翻面，再把相同的排液量換成另一個高度。");
        return verdict(balance&&thin,result,!balance?
          (F<weight?"浮力不足。浮標下沉時，水線會沿浮標往上移。":"浮力大於重量。讓露出水面的部分再長一點。"):
          thin?"浮力剛好支撐殼與液體。細頸每公分只排開 5 mL，刻度能拉得更開。":
          "重量已平衡，但粗段每排開 5 mL 只升半公分。把浮標倒過來，保持排液量相同。");
      }
    };
  });

  register("bernoulli","喉管不進也不出",
    "量兩個入口速度下的喉部表壓。沿用較快的一次，更換圓形喉管，讓側孔既不出水也不吸氣。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"改變入口流速後再量喉部表壓。"};
    const [a,b]=rows.sort((p,q)=>q.x-p.x);
    const k=(reading(b)-reading(a))/(a.x*a.x-b.x*b.x),p0=reading(a)+k*a.x*a.x;
    // Only sweep bores whose ideal pressure stays within the original
    // instrument's −50 kPa lower limit.
    const low=Math.ceil(200*(1+8*(p0+50)/(k*a.x*a.x))**(-.25)),last=150-low;
    const ratio=i=>(low+i)/200,pressure=i=>p0-k*a.x*a.x*(ratio(i)**-4-1)/8;
    const path=pts(last,(_,u)=>polar(129,119,99,pi*.75+u*pi*1.5));
    const live=([i])=>"v₁ = "+unit(a.x,"m/s")+" · D₂/D₁ = "+num(ratio(i)*100,1)+"%";
    return {
      keys:keys(rows),
      ask:"轉動光圈調喉管直徑，用較高的入口流速。選喉部表壓最接近 0 kPa 的一格。",
      hint:"直徑比要平方才是面積比。流速和面積成反比，兩端的壓差等於動壓之差。",
      axes:[axis("喉口直徑比",last,last,i=>num(100*ratio(i),1)+"%")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const r=ratio(i),h=57*r;
        C(129,119,91,steel,ink,1.4);C(129,119,82,bg);
        P(path,dim,2);
        for(let j=0;j<=last;j+=5)L(...path[j],...polar(129,119,j%20?94:89,pi*(.75+1.5*j/last)),dim,2);
        for(let j=0;j<9;j++){
          const d=tau*j/9;
          L(...polar(129,119,81,d+.63),...polar(129,119,82*r,d),steel,3);
        }
        C(129,119,82*r,"#205879",blue,2);
        L(129-82*r,119,129+82*r,119,gold,2);
        W(129,220,num(100*r,1)+"%",gold,19);
        for(const s of [-1,1])P([[250,119+s*57],[292,119+s*57],[360,119+s*h],[451,119+s*h]],blue,3);
        for(let j=-1;j<=1;j++)A(258,119+j*32,293,119+j*32,mint,1.6);
        for(let j=-1;j<=1;j++)A(360,119+j*h*.57,383+t*44,119+j*h*.57,mint,2);
        L(411,119-h,411,54,steel,7);C(411,54,5,gold);
        W(292,36,unit(a.x,"m/s"),ink,18);
        W(372,206,"P₂ = 0 kPa ?",gold,18);
      },
      live,
      judge([i]){
        const p=pressure(i),ok=[i-1,i+1].filter(j=>j>=0&&j<=last).every(j=>Math.abs(p)<=Math.abs(pressure(j)));
        return verdict(ok,"P₂ ≈ "+unit(p,"kPa",1),ok?"最接近外界氣壓。主流仍有速度，表壓為零並不代表真空。":p>0?"水往外流，喉管還太寬。":"外氣被吸入，通道過窄使流速太快。");
      }
    };
  });

  register("gas","替壓床接對氣路",
    "記下兩瓶氣體的絕對壓力。氣瓶各接一排膜片，隔著有導軌的壓板互推。壓板不能轉動，各瓶壓力保持不變。",c=>{
    const rows=duo(c);if(!rows)return {need:"換一瓶條件不同的氣體再量一次。"};
    const areas=[1,2,4,8],labels=["A ↓","關閉","B ↑"];
    const area=(a,n)=>a.reduce((sum,v,i)=>sum+(v===n?areas[i]:0),0);
    const force=(a,n)=>area(a,2*n)*reading(rows[n])/10;
    const useful=a=>Math.abs(force(a,0)-force(a,1))<=6+1e-8?Math.min(force(a,0),force(a,1)):0;
    // A three-position spool at each station feeds only one side.
    const limit=Math.max(...pts(80,n=>useful(areas.map((_,i)=>Math.floor(n/3**i)%3))));
    const X=i=>96+95*i,Y=j=>68+52*j;
    const live=a=>"A ↓ "+unit(area(a,0),"cm²")+" · B ↑ "+unit(area(a,2),"cm²");
    return {
      keys:keys(rows),
      ask:"各閥上推接 A、下拉接 B，停中間就關閉。讓兩側推力差不超過 6 N，並讓較小的推力盡量大。",
      hint:"每片背面是真空。1 kPa 作用在 1 cm² 上有 0.1 N。高壓那側用小面積就能推得動，有時要關一個閥。",
      axes:areas.map(d=>choice(d+" cm²",labels,1)),
      grips:()=>areas.map((_,i)=>rail(i,line(2,X(i),Y(0),X(i),Y(2)),gold)),
      draw(a,t){
        W(238,19,"A ↓ "+unit(reading(rows[0]),"kPa"),mint,18);
        W(238,221,"B ↑ "+unit(reading(rows[1]),"kPa"),blue,18);
        W(34,120,"cm²",dim,17);
        L(48,38,431,38,mint,4);L(48,201,431,201,blue,4);
        R(60,111,357,18,"#35475a",dim,3);
        for(const [i,d] of areas.entries()){
          const x=X(i),w=10*Math.sqrt(d),p=a[i];
          W(x+29,120,d,ink,17);
          for(const [n,y,col] of [[0,38,mint],[2,201,blue]]){
            const side=n?-1:1,on=p===n;
            L(x,y,x,y+side*28,on?col:steel,5);
            R(x-w,y+(n?-47:18),2*w,29,on?(n?"#234d76":"#28554d"):bg,on?col:steel,2);
            L(x-w,y+side*47,x+w,y+side*47,on?col:dim,3.5);
            if(on)A(x+18,y+side*45,x+18,y+side*(55+15*t),col,2.4);
          }
          L(x,68,x,172,ink,2.3,true);
          for(const j of [0,1,2])C(x,Y(j),j===p?7:4,j===p?gold:steel,j===0?mint:j===2?blue:dim,1.7);
        }
      },
      live,
      judge(a){
        const u=force(a,0),v=force(a,1),ok=near(useful(a),limit,1e-7);
        return verdict(ok,"A ↓ "+unit(u,"N",3)+" · B ↑ "+unit(v,"N",3),ok?"在允許的力差內，兩側都能提供最大共同推力。":Math.abs(u-v)>6?(u>v?"A 側太強，少接一點上排面積。":"B 側太強，檢查下排總面積。"):"差值已夠小，還可以讓兩側推力都變大。");
      }
    };
  });

  register("gas-laws","替活塞做等壓凸輪",
    "量兩個不同槽溫的讀數。用凸輪連動體積，讓氣體從其中一個溫度升到另一個時壓力不變。",c=>{
    const rows=duo(c,(a,b)=>a.z!==b.z);
    if(!rows)return {need:"換一個恆溫槽溫度再測，保留兩個不同溫度的紀錄。"};
    rows.sort((a,b)=>a.z-b.z);
    const cal=rows.reduce((z,r)=>z+reading(r)*r.x/r.z,0)/2;
    const V=i=>2+i/10,X=i=>81+3.75*i;
    const limits=rows.map(r=>cal*r.z/c.target);
    const live=values=>values.map((i,j)=>rows[j].z+" K → "+unit(V(i),"L")).join(" / ");
    return {
      keys:keys(rows),
      ask:"滑動兩支定位銷，讓升溫途中維持 "+unit(c.target,"kPa")+"。新凸輪每格 0.1 L，取最近一格。",
      hint:"每份紀錄都能求出 PV/T。在指定壓力下，依各個絕對溫度反推體積。",
      axes:[axis("冷端銷",100,72,i=>unit(V(i),"L")),axis("熱端銷",100,25,i=>unit(V(i),"L"))],
      grips:()=>[rail(0,line(100,81,51,456,51),blue),rail(1,line(100,81,175,456,175),gold)],
      draw([i,j],t){
        const lo=X(i),hi=X(j),x=mix(lo,hi,t);
        P([[81,51],[lo,51],[hi,175],[81,175]],dim,1.6,"#1e3d51",true);
        for(let k=0;k<=100;k+=10)L(X(k),48,X(k),181,steel,1,true);
        L(lo,51,hi,175,mint,3);
        L(81,51,456,51,blue,2);L(81,175,456,175,gold,2);
        const y=mix(51,175,t);
        L(81,y,x,y,ink,3);C(x,y,6,ink,bg,1.5);
        scale(81,191,456,191,100,10,8);
        for(let k=0;k<=100;k+=20)W(X(k),215,V(k),ink,18);
        W(47,215,"L",ink,19);
        for(const [n,r] of rows.entries()){
          const col=n?gold:blue;
          W(39,n?175:51,r.z+" K",col,17);
          W(n?380:145,20,unit(V(n?j:i),"L"),col,18);
        }
        W(260,20,unit(c.target,"kPa"),mint,19);
      },
      live,
      judge(a){
        const p=a.map((i,j)=>cal*rows[j].z/V(i));
        const err=a.map((i,j)=>V(i)-limits[j]),k=err.findIndex(d=>Math.abs(d)>.051);
        return verdict(k<0,p.map(x=>num(x,1)).join(" → ")+" kPa",k<0?"兩端都符合等壓升溫，直邊讓體積跟絕對溫度成正比。":rows[k].z+" K · "+(err[k]<0?"活塞壓得太緊，體積偏小。":"氣體膨脹太多，壓力偏低。"));
      }
    };
  });

  register("heat","杯壁相當於幾克水",
    "換兩份水量量終溫。拉展一塊代表杯壁的襯片，讓它吸收的熱都能和水放出的熱相抵。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"另一份熱水的質量要和前次不同，杯子仍從 20°C 開始。"};
    const water=r=>r.x*(60-reading(r)),gain=r=>reading(r)-20;
    const live=([i])=>i*2+" g · C = "+unit(i*8.4,"J/K",1);
    return {
      keys:keys(rows),
      ask:"拉展金色襯片，每格 2 g。兩排中，藍色水塊和金色杯壁要各自等面積。寬是水量，高是溫度變化。",
      hint:"水量乘降溫幅度，除以杯子的升溫幅度。換了水量，同一只杯子的水當量應該不變。",
      axes:[axis("杯壁水當量",30,2,i=>i*2+" g")],
      grips:()=>[rail(0,line(30,318,111,435,111),gold)],
      draw([i],t){
        for(const [j,r] of rows.entries()){
          const h=reading(r),y=90+117*j,dh=(60-h)*1.73,dg=(h-20)*1.73;
          L(13,y,445,y,dim,1.5);
          R(306-r.x*1.95,y-dh,r.x*1.95,dh,"#1c4460",blue,2);
          R(318,y-dg,i*3.9,dg,"#554028",gold,2);
          W(102,y-63,r.x+" g   −"+unit(60-h,"K"),blue,18);
          W(247,y-63,"+"+unit(h-20,"K"),gold,17);
          L(318,y+4,318+i*3.9*t,y+4,gold,2);
        }
        L(318+3.9*i,89,318+3.9*i,210,gold,2);
        scale(318,111,435,111,30,5,6);
        W(120,111,i*2+" g",gold,19);
      },
      live,
      judge([i]){
        const err=rows.map(r=>2*i-water(r)/gain(r)),ok=err.every(x=>Math.abs(x)<=1.001);
        return verdict(ok,live([i]),ok?"兩排都守恆，杯壁每升一度吸收的熱量不隨水量改變。":err[0]<0?"熱水多放出了熱量，杯壁襯片還太窄。":"杯側面積過大，水沒放出這麼多熱。");
      }
    };
  });

  register("thermo1","內能回來，功去了哪裡",
    "找兩段內能變化互相抵消、合計仍對外作正功的實測。把輸出功送到捲揚機上。",c=>{
    const Q=[90,-20,10,-50,40],Wout=r=>Q[r.x]-reading(r);
    const rows=duo(c,(a,b)=>reading(a)+reading(b)===0&&Wout(a)+Wout(b)>0);
    if(!rows)return {need:"找兩個 ΔU 大小相同、方向相反且總吸熱為正的操作。"};
    const work=rows.reduce((s,r)=>s+Wout(r),0);
    const height=i=>(i-20)/4,Y=h=>193-6*h,angle=i=>(229-4*i)*deg;
    const live=([i])=>"Δh = "+unit(height(i),"m")+" · ΔE = "+unit(10*height(i),"J");
    return {
      keys:keys(rows),
      ask:"轉捲揚手把，預測兩段操作能把 10 N 的重物提升多少。忽略損失，放低時表示重物對氣體作功。",
      hint:"每段對外作功是 Q−ΔU。氣體內能回到原值，並不表示重物也回到原處。",
      axes:[axis("吊鉤位移",72,20,i=>unit(height(i),"m"))],
      grips:()=>[rail(0,pts(72,i=>polar(302,108,69,angle(i))),gold)],
      draw([i],t){
        const y=Y(height(i)),x=122;
        for(const y of [79,162])L(x,y-13,x,y+13,dim,1.5,true);
        for(const [j,r] of rows.entries()){
          const v=reading(r),z=89+83*j,col=j?mint:blue;
          W(115,z-44,String.fromCharCode(65+r.x)+"   Q = "+Q[r.x]+" J",ink,18);
          A(x,z-10,x+v*1.45,z-10,col,4);
          W(115,z+13,"ΔU = "+v+" J",col,18);
        }
        const len=6/(16*deg);
        arc(302,108,69,angle(0),angle(72),dim,1.8,72);
        for(let k=0;k<=72;k+=4)L(...polar(302,108,65,angle(k)),...polar(302,108,73,angle(k)),k===20?mint:dim,k===20?4:1.4);
        C(302,108,len,steel,ink,2);
        L(302,108-len,392,108-len,ink,2.5);
        C(392,122-len,14,steel,ink,2.5);
        L(406,122-len,406,y,ink,2.5);
        L(302,108,...polar(302,108,69,angle(i)),gold,4);C(302,108,5,gold);
        R(387,y-8,38,18,steel,gold);
        L(382,193,429,193,mint,1.3,true);
        scale(436,Y(-5),436,Y(13),18,5,8);
        for(const u of [-5,0,5,10])W(454,Y(u),u,dim,17);
        W(296,215,unit(height(i),"m"),gold,18);
        W(410,51,"10 N",gold,18);
      },
      live,
      judge([i]){
        const delta=height(i)*10-work,ok=Math.abs(delta)<.1;
        return verdict(ok,live([i]),ok?"吸收的淨熱量都變成重物的位能，未必回到相同體積。":delta<0?"還有作功沒送到重物，留意對外作功取正。":"重物增加的位能超過兩段的淨輸出。");
      }
    };
  });

  register("hydrostatic-pressure","用雙液柱消去偏壓",
    "取兩個深度的壓力紀錄。把湖水與淡水裝進分開的開口柱，讓底部薄膜不偏。",c=>{
    const rows=duo(c);if(!rows)return {need:"改變探頭深度，讓壓力差能消去固定零偏。"};
    const [a,b]=rows,k=(reading(b)-reading(a))/(b.x-a.x),cm=i=>85+i;
    const Y=h=>197-3.8*(h-85),live=([i])=>"h = "+unit(cm(i),"cm")+" · Δp = "+unit(.098*cm(i),"kPa",3);
    return {
      keys:keys(rows),
      ask:"左柱有 100 cm 湖水。升降右柱淡水，使兩邊在同一底面等壓。淡水每公尺增壓 9.8 kPa。",
      hint:"先用壓力差除以深度差。每公尺增加多少壓力，和壓力計本身偏了多少無關。",
      axes:[axis("淡水柱高度",45,4,i=>unit(cm(i),"cm"))],
      grips:()=>[rail(0,line(45,388,Y(85),388,Y(130)),gold)],
      draw([i],t){
        for(const [j,h] of [100,cm(i)].entries()){
          const x=j?276:123,c=j?blue:mint,y=Y(h);
          P([[x-37,18],[x-37,225],[x+37,225],[x+37,18]],ink,3);
          R(x-35,y,70,223-y,j?"#25496d":"#205950","none",1);
          L(x-37,y,x+37,y,c,3);
          P([[x-41,204],[x-24,209],[x+24,204],[x+41,209]],bg,6);
          if(!j)W(x,36,h+" cm",ink,18);
        }
        R(158,213,82,13,steel,dim,2);
        L(199,209,199,230,gold,4);
        L(312,Y(cm(i)),388,Y(cm(i)),blue,2);
        scale(375,Y(85),375,Y(130),45,5,-8);
        for(let h=90;h<=130;h+=10)W(430,Y(h),h,ink,18);
        for(const p of [100,cm(i)])L(170,Y(p),227,Y(p),dim,1.4,true);
        A(162,219,162+30*t,219,mint,2.5);A(236,219,236-30*t,219,blue,2.5);
        W(406,220,cm(i)+" cm",gold,18);
      },
      live,
      judge([i]){
        const err=.098*cm(i)-k,ok=Math.abs(err)<.05;
        return verdict(ok,live([i]),ok?"兩柱底壓相等。液柱高度比和密度比互為倒數。":err<0?"湖水側壓力較大，薄膜會往淡水側鼓。":"淡水側壓力較大，檢查是否把零偏也算進去。");
      }
    };
  });

  register("phase-change","冰浴的斷電計時器",
    "量兩次仍有冰、耗能不同的紀錄。用實測熔化熱校準 150 W 加熱器，保留 20 到 25 g 冰。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(b)>0&&Math.abs(a.ys[1]-b.ys[1])>=5);
    if(!rows)return {need:"兩筆都要有剩冰，輸入能量至少相差 5 kJ，全熔後的讀數不能用來校正。"};
    const [a,b]=rows,Lg=(b.ys[1]-a.ys[1])/(reading(a)-reading(b));
    const pack=i=>16+.5*i,heat=i=>20+.25*i;
    const live=([i,j])=>"100 g → "+unit(pack(i),"kJ")+" · 150 W × "+unit(heat(j)/.15,"s",1);
    const X=E=>36+11.5*E,angle=i=>(136+i*5.5)*deg;
    return {
      keys:keys(rows),
      ask:"把冰尺的 100 g 端拉到全熔能量，再轉動計時器選擇斷電時間。限時 180 s。",
      hint:"用兩筆能量差除以融掉的質量差。全熔能量取最近的半千焦，斷電時只融掉 75 到 80 g。",
      axes:[axis("全熔刻度",40,18,i=>unit(pack(i),"kJ")),axis("斷電時間",48,8,i=>unit(heat(i)/.15,"s",1))],
      grips:()=>[rail(0,line(40,X(16),46,X(36),46),mint),rail(1,pts(48,j=>polar(379,176,48,angle(j))),gold)],
      draw([i,j],t){
        const total=X(pack(i));
        R(36,38,total-36,22,"#214659",blue,3);
        scale(36,60,total,60,20,5,8,blue);
        W(95,18,"0 → 100 g",blue,18);
        W(338,18,unit(pack(i),"kJ"),mint,18);
        for(const r of rows){
          const x=X(r.ys[1]),x2=X(pack(i)*(100-reading(r))/100);
          L(x,84,x2,60,violet,1.8,true);diamond(x,84,5,violet);C(x2,60,4,mint);
        }
        scale(X(0),88,X(36),88,36,5,8);
        for(let n=0;n<=35;n+=5)W(X(n),106,n?n:"0 kJ",ink,17);
        C(379,176,50,steel,dim,1.6);
        arc(379,176,39,angle(0),angle(48),ink,1.7);
        for(let n=1;n<=48;n+=3)L(...polar(379,176,36,angle(n)),...polar(379,176,43,angle(n)),n===28?red:ink,n===28?4:1.7);
        L(379,176,...polar(379,176,48,angle(j)),gold,3);
        C(379,176,4,gold);
        R(22,137,125,81,"#14344a",dim,8);
        for(let k=0;k<4;k++)R(32+k*27,146+(k%2)*6,22,25,blue,ink,3);
        P(pts(50,(_,u)=>[33+u*103,194+9*Math.sin(u*12*pi)]),red,3);
        P([[136,194],[147,194],[147,216],[314,216],[314,176],[329,176]],dim,2);
        C(mix(314,147,t),216,4,gold);
        W(232,141,"150 W",dim,17);
        W(232,167,unit(heat(j)/.15,"s",1),gold,19);
        W(232,192,unit(heat(j),"kJ"),gold,18);
      },
      live,
      judge([i,j]){
        const cal=near(pack(i),100*Lg,.251),left=Math.max(0,100-heat(j)/Lg),ok=cal&&left>=20&&left<=25&&heat(j)<=27;
        return verdict(ok,live([i,j]),ok?"尺和兩次實測一致，斷電後仍有足夠的冰。":!cal?"冰尺還沒校準，紫色的實測點要和融掉的質量對齊。":left>25?"斷電太早，融掉的量不夠。":"供熱太多，冰量低於保留範圍或超時。");
      }
    };
  });

  register("heat-transfer","翻面後的牆心溫度",
    "兩層熱阻選不同值，再交換內外層量一次。室內 20°C、室外 0°C，哪邊的牆心比較暖？",c=>{
    const rows=duo(c,(a,b)=>a.x===b.z&&a.z===b.x&&a.x!==a.z);
    if(!rows)return {need:"選兩個相異且都不大於 2 的熱阻，量過後對調兩個數再量。"};
    const T=i=>i/4,X=v=>448-15.5*v;
    const temp=([i])=>[T(i),20-T(i)];
    const live=a=>temp(a).map((v,i)=>"#"+rows[i].n+" "+unit(v,"°C")).join(" / ");
    return {
      keys:keys(rows),
      ask:"左右拖上圖的交界點，補出兩條溫度折線。兩圖由上到下都是室內到室外，刻度每格 0.25°C。",
      hint:"兩圖總熱阻相同，交界到室外的溫差等於外層熱阻乘單位面積熱流。整牆有 12 m²。",
      axes:[axis("第一面交界",80,4,i=>unit(T(i),"°C"))],
      grips:()=>[rail(0,line(80,X(0),54,X(20),54),gold)],
      draw(a,t){
        const ts=temp(a);
        for(const [j,r] of rows.entries()){
          const y=54+110*j,x=X(ts[j]);
          for(const s of [-1,1]){
            const val=s<0?r.x:r.z;
            R(138,y+(s<0?-37:0),310,37,val===rows[0].x?"#464135":"#203d56",dim,2);
            W(73,y+s*26,"R "+val,dim,17);
          }
          scale(138,y,448,y,40,5,4);
          P([[138,y-37],[x,y],[448,y+37]],ink,3);
          if(j)mark(x,y,mint,6);
          W(70,y,"#"+r.n+" · "+unit(ts[j],"°C"),j?mint:gold,17);
          A(18,y-31,18,y-31+62*t,red,2.4);
        }
        for(let v=0;v<=20;v+=5)W(X(v),221,v+"°",ink,17);
      },
      live,
      judge(a){
        const d=temp(a).map((v,i)=>v-reading(rows[i])*rows[i].z/12),ok=d.every(e=>Math.abs(e)<.13);
        return verdict(ok,live(a),ok?"總熱流相同，交換兩層卻改變了交界溫度。":d[0]>0?"第一面外層的溫降太多，推得的散熱率會高過實測。":"第一面外層的溫降不足，先看哪一層阻熱較強。");
      }
    };
  });

  register("thermal-expansion","預留一毫米的橋縫",
    "量兩次不同升溫時的餘量。若左右兩段各只遇到其中一次升溫，施工時要留多寬？",c=>{
    const rows=duo(c);if(!rows)return {need:"量另一個升溫量，兩次原縫都從 9 mm 起算。"};
    const [a,b]=rows,k=(reading(a)-reading(b))/(b.x-a.x)/2,close=k*(a.x+b.x);
    const gap=i=>3+i*.1,live=([i])=>"ΔT = "+a.x+" / "+b.x+" K · d = "+unit(gap(i),"mm");
    const path=pts(100,i=>[40+4*i,100-3.4*gap(i)]);
    return {
      keys:keys(rows),
      ask:"沿斜邊移夾口，讀出施工楔厚度。左右分別套用兩份紀錄的升溫，讓膨脹後還能剛好放入 1 mm 塞尺。",
      hint:"實測餘量包含兩端向內的伸長。單邊每升一度只占原本變化量的一半。",
      axes:[axis("施工縫寬",100,7,i=>unit(gap(i),"mm"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const h=7*gap(i),[x,y]=path[i];
        P([...path,[440,200-path[100][1]],[40,200-path[0][1]]],gold,1.8,"#523d1e",true);
        for(let n=0;n<=100;n+=2){
          const [sx,sy]=path[n];
          L(sx,sy,sx,sy+(n%10?6:12),ink,1.3);
        }
        for(let n=0;n<=100;n+=20)if(Math.abs(path[n][0]-x)>38)W(path[n][0],200-path[n][1]+13,gap(n),gold,17);
        R(x-25,y-18,48,14,steel,mint,3);
        R(x-25,204-y,48,14,steel,blue,3);
        L(x,y,x,200-y,gold,3);
        diamond(x,200-y,5,gold);
        W(240,22,unit(gap(i),"mm"),gold,19);
        W(76,22,"+"+a.x+" K",mint,18);
        W(404,22,"+"+b.x+" K",blue,18);
        for(const s of [-1,1])L(240+s*h,183,240+s*h,225,dim,1.4,true);
        const q=Math.min(t,gap(i)/close),l=240-h+14*k*a.x*q,r=240+h-14*k*b.x*q;
        R(26,197,l-26,27,"#315844",mint,3);R(r,197,454-r,27,"#254866",blue,3);
        R((l+r)/2-7,175,14,14,gold);
      },
      live,
      judge([i]){
        const free=gap(i)-close,ok=near(free,1,.051);
        return verdict(ok,"Δd = "+unit(free,"mm"),ok?"塞尺剛好通過。兩端伸長不同，總共要扣掉兩段伸長。":free<0?"自由伸長需求超過橋縫，梁會相抵受壓，不會互相穿透。":free<1?"膨脹後的餘量塞不進量規。":"量規兩側還有空隙，預留太寬。");
      }
    };
  });

  register("viscosity-reynolds","兩道染線同時試流",
    "用同一根 1 mm 管測兩種黏度。再把兩種液體分別送入相同的管，讓兩邊的雷諾數一致。",c=>{
    const rows=duo(c,(a,b)=>a.z!==b.z);
    if(!rows)return {need:"換另一種運動黏度的試液，分別記下流量與 Re。"};
    const k=rows.map(r=>r.ys[1]/reading(r)),flow=i=>[i/50,(90-i)/50];
    const live=([i])=>"Q₁ / Q₂ = "+flow(i).map(v=>num(v)).join(" / ")+" mL/s";
    const path=pts(90,(_,u)=>polar(240,44,130,(15+150*u)*deg));
    return {
      keys:keys(rows),
      ask:"轉動兩泵共用的分配桿，總流量 1.8 mL/s。讓兩管 Re 最接近且都低於 2000。",
      hint:"同直徑下，Re 與流量成正比、與運動黏度成反比。兩種液體能分到一樣多嗎？",
      axes:[axis("左泵流量",90,45,i=>unit(i/50,"mL/s"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        C(240,44,13,steel,gold);P(path,dim,3);L(240,44,...path[i],gold,6);C(240,44,5,bg);
        for(let j=0;j<=90;j+=5)C(...path[j],2,ink);
        for(const [j,r] of rows.entries()){
          const x=j?402:78,q=flow(i)[j],c=j?blue:mint;
          W(x,25,"ν "+unit(r.z,"mm²/s"),c,17);
          R(x-23,47,46,66,"none",dim);R(x-19,110-30*q,38,30*q,steel,c,2);
          L(x,113,x,147,c,1+3*q);
          if(q>0)C(x,113+34*t,1.6+q,ink);
          R(x-48,196-24*q*t,96,24*q*t,j?"#294970":"#235446","none",1);
          P([[x-48,147],[x-48,196],[x+48,196],[x+48,147]],ink,2.4);
          W(x,216,unit(q,"mL"),c,18);
        }
        W(241,207,"1 s",ink,19);
      },
      live,
      judge([i]){
        const pair=x=>flow(x).map((q,j)=>q*k[j]),err=x=>Math.abs(pair(x)[0]-pair(x)[1]);
        const re=pair(i),ok=re.every(r=>r<2000)&&[i-1,i+1].every(j=>j<0||j>90||err(i)<=err(j)+1e-7);
        return verdict(ok,"Re ≈ "+re.map(r=>num(r,0)).join(" / "),ok?"兩管流量不同，黏度剛好補償了流速差。":re[0]>re[1]?"左管的 Re 較高，左泵分得太多。":"右管的 Re 較高，右泵分得太多。");
      }
    };
  });

  register("continuity-hydraulic","同樣的功，最多升多高",
    "保持輸入力，換兩個口徑。用推力和空載行程框出作功面積，估算 1000 N 負載的理想提升極限。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z);
    if(!rows)return {need:"保持輸入力不變，只換大缸口徑再量一次。"};
    const work=Math.round(rows.reduce((s,r)=>s+reading(r)*r.ys[1],0)/2);
    const X=h=>66+h*123,Y=f=>202-f*.087,h=i=>.92+i*.04;
    const path=pts(27,i=>[X(h(i)),Y(work/h(i))]);
    const live=([i])=>"h = "+unit(h(i),"cm")+" · F ≈ "+unit(work/h(i),"N",0);
    return {
      keys:keys(rows),
      ask:"沿等功曲線拖矩形角，每格 0.04 cm。新缸口徑可連續變化，找推力至少 1000 N 時能到的最高刻度。",
      hint:"忽略損失，推力和可走距離的乘積不變。推力不足時，即使空載行程很長也舉不起重物。",
      axes:[axis("提升極限",27,10,i=>unit(h(i),"cm"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const [x,y]=path[i];
        for(const [j,r] of rows.entries()){
          const a=X(r.ys[1]),b=Y(reading(r)),col=j?mint:blue;
          R(66,b,a-66,202-b,"none",col,1);diamond(a,b,5,col);
        }
        R(66,y,(x-66)*t,202-y,"#283d52",gold,2);
        L(66,203,66,24,dim,2);
        scale(66,202,435,202,30,5,7);
        for(const v of [0,1,2,3])W(X(v),220,v+" cm",ink,17);
        for(const v of [500,1000,1500,2000]){
          W(35,Y(v),v,ink,17);
          L(66,Y(v),v===1000?94:445,Y(v),v===1000?red:steel,v===1000?2:1,true);
        }
        P(path,gold,2.5);
        W(392,20,"F / N",ink,18);
      },
      live,
      judge([i]){
        const ok=near(h(i),work/1000,.0201);
        return verdict(ok,live([i]),ok?"這裡是力剛好平衡的理想極限。要真的起動，還要多一點推力。":h(i)>work/1000?"所需行程太長，推力已經不夠。":"推力還有餘裕，可以再換一點行程。");
      }
    };
  });

  register("heat-engine-principle","同時鬆開的活塞",
    "量兩支活塞的起動表壓。共接一條緩升壓的氣管，只替一支減壓，能同時起動嗎？",c=>{
    const rows=duo(c);if(!rows)return {need:"再量另一支活塞的起動表壓，留意面積和阻力。"};
    const p=rows.map(reading),share=i=>[1-Math.max(0,40-i)/50,1-Math.max(0,i-40)/50];
    const live=([i])=>share(i).map((x,j)=>"#"+rows[j].n+" × "+num(100*x,0)+"%").join(" / ");
    const path=pts(80,i=>[240+3.35*(i-40),45+2.7*Math.abs(i-40)]);
    return {
      keys:keys(rows),
      ask:"把減壓閥滑進其中一條支路，越深表壓越低。100% 表示不減壓。讓兩端達到起動條件所需的供壓最接近。",
      hint:"較容易起動的那端要減壓。用它的起動表壓除以另一端的值，求出要保留的比例。",
      axes:[axis("減壓閥",80,40,i=>live([i]))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const areas=[4,2,6,5];
        P(path,steel,10);
        A(240,11,240,43,gold,3);
        for(let k=0;k<=80;k+=4)C(...path[k],k===40?5:2,dim);
        for(const [j,r] of rows.entries()){
          const x=j?413:67,w=16*Math.sqrt(areas[r.x]),d=share(i)[j],col=j?blue:mint;
          W(x,23,"#"+r.n,col,19);
          P([[x,128],[x,153],path[j?80:0]],steel,10);
          P([path[40],path[j?80:0],[x,153],[x,133]],col,2.1);
          R(x-w,83,2*w,62,"#22425c",dim,3);
          R(x-w,83,2*w,11,steel,col,3);
          L(x,55,x,83,ink,8);L(x-21,55,x+21,55,ink,5);
          A(x,137,x,137-39*d*t,col,3.2);
          W(x,188,num(d*100,0)+"%",col,19);
          W(x,215,unit(p[j],"kPa"),dim,17);
        }
        L(...path[40],...path[i],gold,5);
        const [x,y]=path[i],s=i<40?1:-1;
        L(x-10,y-s*12,x+10,y+s*12,ink,4);
      },
      live,
      judge([i]){
        const source=k=>share(k).map((ratio,j)=>p[j]/ratio);
        const diff=k=>Math.abs(source(k)[0]-source(k)[1]),a=source(i);
        const ok=[i-1,i+1].filter(k=>k>=0&&k<=80).every(k=>diff(i)<=diff(k)+1e-8)&&diff(i)<diff(40);
        return verdict(ok,a.map(x=>num(x)).join(" / ")+" kPa",ok?"兩支的起動供壓已是最接近的一格。再增壓才會推動活塞。":a[0]<a[1]?"左活塞會先動，需要讓左邊的表壓升得慢一些。":"右活塞會先動，檢查左右的減壓比例。");
      }
    };
  });

  register("density-lab","岩芯裡的接縫",
    "量兩種岩樣的密度。各取一段拼成等截面的岩芯，能從總質量找出藏在外皮下的接縫嗎？",c=>{
    const rows=duo(c);if(!rows)return {need:"把另一塊岩樣完全浸沒，取得第二個密度。"};
    const [a,b]=rows.map(reading),grams=i=>mix(b,a,i/100)*10;
    const mass=grams([25,46,71][c.variant]),X=i=>39+4*i;
    const live=([i])=>"#"+rows[0].n+" "+unit(i,"mm")+" · #"+rows[1].n+" "+unit(100-i,"mm");
    return {
      keys:keys(rows),
      ask:"沿岩芯劃出接縫。第一種在左，截面 1 cm²，總長 100 mm，總質量 "+unit(mass,"g",3)+"。",
      hint:"每段長度先換成公分，再乘截面積和自己的密度。兩段質量合起來是多少？",
      axes:[axis("岩芯接縫",100,50,i=>unit(i,"mm"))],
      grips:()=>[rail(0,line(100,X(0),91,X(100),91),gold)],
      draw([i],t){
        const x=X(i);
        for(const [a,b,col] of [[39,x,"#2b6266"],[x,439,"#485687"]]){
          R(a,65,b-a,53,col,dim,2);
          for(let k=9;k<b-a-5;k+=19){
            const y=77+24*(.5+.5*Math.sin(k));
            L(a+k-3,y+4,a+k+3,y-4,dim,2);
          }
        }
        for(const [j,r] of rows.entries())W(117+245*j,29,"#"+r.n+"  "+r.values[0]+" g/cm³",j?blue:mint,18);
        L(x,48,x,126,gold,3);
        scale(39,124,439,124,100,10,9);
        for(let k=0;k<=100;k+=20)W(X(k),148,k,ink,18);
        R(146,174,186,47,steel,dim,10);R(162,181,154,33,bg);
        W(239,198,unit(mass,"g",3),gold,21);
        L(87,168,391,168,mint,1.5+2*t);
      },
      live,
      judge([i]){
        const g=grams(i),ok=near(g,mass,.006);
        return verdict(ok,live([i])+" · "+unit(g,"g",3),ok?"兩段的質量相加符合秤重，接縫位置也確定了。":g<mass?"岩芯太輕，讓密度較大的一段長一些。":"岩芯太重，換回一些低密度的岩石。");
      }
    };
  });

  register("atmospheric-pressure","吸盤中央開多大",
    "量兩個面積的單側拉力。把同樣壓差用在投影面積 30 cm² 的圓盤上，中央是通外氣的圓孔。",c=>{
    const rows=duo(c);if(!rows)return {need:"換開口面積再拉一次，外面的氣壓保持不變。"};
    const slope=rows.reduce((s,r)=>s+reading(r)/r.x,0)/2;
    const radius=i=>i*.05,area=i=>30-pi*radius(i)**2,force=i=>slope*area(i);
    const live=([i])=>"r = "+unit(radius(i),"cm")+" · A ≈ "+unit(area(i),"cm²",3);
    return {
      keys:keys(rows),
      ask:"內外圈都密封。拖展扇形切面上的圓規，盡量加大通氣孔，仍要能承受 50 N 單側拉力。",
      hint:"用實測的拉力除以開口面積，得到每平方公分能承受的力。只剩環帶能提供吸力。",
      axes:[axis("通氣孔半徑",60,15,i=>unit(radius(i),"cm"))],
      grips:([i])=>{
        const [a,b]=polar(36,120,3.8*i,-17*deg);
        return [handle([0],a,b,(_,[x,y],[s,t])=>[round(Math.hypot(x-s+a-36,y-t+b-120)/3.8,60)],gold)];
      },
      draw([i],t){
        const r=76*radius(i),R=76*Math.sqrt(30/pi);
        const sector=s=>pts(32,(_,u)=>polar(36,120,s,(52*u-26)*deg));
        P([...sector(R),...sector(r).reverse()],mint,2.3,"#204c59",true);
        arc(36,120,r,-26*deg,26*deg,gold,2.8);
        L(36,120,...polar(36,120,r,-17*deg),gold,3);C(36,120,4,gold);
        if(i)C(...polar(36,120,r,(52*t-26)*deg),4,ink);
        scale(36,120,264,120,60,10,8);
        for(let j=0;j<=3;j++)W(36+j*76,142,j,ink,18);
        W(122,200,unit(radius(i),"cm"),gold,18);
        for(const [j,v] of rows.entries()){
          const y=31+53*j;
          W(375,y,v.x+" cm² · "+v.values[0]+" N",ink,17);
          L(299,y+17,299+148*reading(v)/225,y+17,j?mint:blue,6);
        }
        C(374,171,R*.203,"#204c59",mint,2.5);
        C(374,171,r*.203,bg,gold,2);
        arc(374,171,R*.203,-26*deg,26*deg,ink,4);
      },
      live,
      judge([i]){
        const ok=force(i)>=50&&(i===60||force(i+1)<50);
        return verdict(ok,"F ≈ "+unit(force(i),"N",2),ok?"環帶剛好能支撐，再增一格就會失去支撐。":force(i)<50?"通氣孔過大，壓差作用的面積不足。":"吸力還有餘裕，孔可以再大一些。");
      }
    };
  });

  register("surface-tension","傾斜的毛細管",
    "量兩支半徑不同的管。固定細管直立，讓粗管內的水沿管爬出同樣的長度。",c=>{
    const rows=duo(c);if(!rows)return {need:"把另一支半徑不同的管也插入水中量高度。"};
    rows.sort((a,b)=>a.x-b.x);
    const [a,b]=rows.map(reading);
    const distance=i=>b/Math.cos(i*deg),miss=i=>Math.abs(distance(i)-a);
    const path=pts(82,i=>polar(218,227,212.5,(i-90)*deg));
    const live=([i])=>"θ = "+i+"° · L ≈ "+unit(distance(i),"mm",1);
    return {
      keys:keys(rows),
      ask:"從直立向右傾斜粗管，讓沿管水柱長度盡量接近細管上升高度。長管畫到圖框為止。",
      hint:"忽略彎月面尺寸。管徑決定垂直高度 h，沿管長度 L 滿足 h＝L cos θ。",
      axes:[axis("離鉛直角",82,6,i=>i+"°")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        R(22,227,436,10,"#22517c",blue,3);
        const angle=(i-90)*deg,length=148*distance(i)/a;
        L(71,79,218,79,dim,1.4,true);
        L(146,227-148*b/a,418,227-148*b/a,blue,1.4,true);
        L(218,17,218,227,steel,1.6,true);
        for(const [x,ang,w,l] of [[71,-pi/2,11*rows[0].x/rows[1].x,148],[218,angle,11,length]]){
          for(const d of [-1,1]){
            const pt=polar(x,227,d*w,ang+pi/2);
            L(...pt,...polar(...pt,207,ang),ink,2.3);
          }
          L(x,227,...polar(x,227,Math.min(207,l*t),ang),mint,w*1.5);
          if(l<207)C(...polar(x,227,l,ang),4,mint);
        }
        P(path,dim,1.5);arc(218,227,57,-pi/2,angle,gold,2);
        W(131,24,unit(a,"mm"),ink,18);
        W(409,25,i+"°",gold,20);
      },
      live,
      judge([i]){
        const ok=[i-1,i+1].every(j=>j<0||j>82||miss(i)<=miss(j)+1e-9);
        return verdict(ok,live([i]),ok?"兩段管內的水柱一樣長，垂直高度仍不同。":distance(i)<a?"沿管距離還短，想想怎麼讓相同高度走更長的斜路。":"管子躺得太平，水柱沿管走得太遠。");
      }
    };
  });
})(window.ProbeLab);
