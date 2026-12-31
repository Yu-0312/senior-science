/* Evidence from the student's electrical and atomic measurements. */
(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,sin,cos,abs,min,max,sign,sqrt,round,hypot,atan2,exp,log}=Math;
  const {num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops}=kit.inquiryEM;

  register("dc-motor","雙吊鉤同步起升","找兩個力矩不同、軸功率相同且不為零的工作點。讓兩台馬達各自維持其中一個工作點，用相同半徑 5 cm 的捲筒帶動理想滑輪。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]===b.ys[0]&&a.ys[0]>0);
    if(!r)return {need:"避開空載和堵轉，在峰值兩側找相同的正功率。"};
    r.sort((a,b)=>a.x-b.x);
    const F=(k,i)=>r[k].x*(i+1)/.05,v=(k,i)=>r[k].ys[0]/F(k,i);
    const sockets=k=>list(6,i=>[38+k*234+i*27,i%2?61:163]);
    const count=i=>String(i+1);
    const matched=([i,j])=>abs(F(0,i)-F(1,j))<1e-7&&abs(v(0,i)-v(1,j))<1e-7;
    let fast=0;
    for(let i=0;i<7;i++)for(let j=0;j<7;j++)if(matched([i,j]))fast=max(fast,v(0,i));
    return {
      keys:r.map(s=>s.k),
      ask:"把兩根繩的尾端扣到不同位置。每增加一條直繩就多一段承重。兩鉤要能舉相同的重量，同速上升，並且盡量快。",
      hint:"捲筒拉力是力矩除以半徑。多一倍承重繩段能舉兩倍重，速度卻減半。鉤速可用軸功率除以吊重力。",
      axes:[axis("左鉤承重段數",6,0,count),axis("右鉤承重段數",6,6,count)],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,x=38+234*k,ps=sockets(k);
          W(x+78,17,s.x+" N·m  · "+s.ys[0]+" W",col,16);
          R(x-15,38,193,10,steel,dim,2);R(x-15,178,193,13,steel,dim,2);
          C(x-10,61,10,bg,col,3);post(x-10,61,col,3);
          for(const [n,[u,y]]of ps.entries()){
            post(u,y,dim,4);
            if(n>a[k])continue;
            const top=n%2?163:61;
            L(u,top,u,y,col,3);
            if(n<a[k]){
              L(u+13.5,y,u+13.5,n%2?48:178,dim,5);
              C(u+13.5,y,11,steel,dim);post(u+13.5,y,ink,3);
              P(arc(u+13.5,y,13.5,PI,n%2?2*PI:0,16),col,3);
            }
            C(u,top+(y-top)*(1-t),3,ink);
          }
          L(x+80,191,x+80,204,dim,4);P(arc(x+87,204,7,PI,0,12),ink,3);
          W(x+32,216,num(F(k,a[k]))+" N",col,17);
          W(x+143,216,num(v(k,a[k]),3)+" m/s",col,16);
        }
        L(236,12,236,229,dim,1.5,true);
      },
      grips:()=>[rail(0,sockets(0),blue),rail(1,sockets(1),gold)],
      live:([i,j])=>"F₁ / F₂ = "+num(F(0,i))+" / "+num(F(1,j))+" N   v₁ / v₂ = "+num(v(0,i),3)+" / "+num(v(1,j),3)+" m/s",
      judge(a){
        const same=matched(a),ok=same&&abs(v(0,a[0])-fast)<1e-7;
        const msg=ok?"功率相同，一台轉得快、一台力矩大。滑輪把兩者換成相同的吊力和鉤速。":
          same?"已經同步，兩邊一起減少承重段數還能更快。":"承重段數要補償力矩的差異。轉得快的那台可以多繞幾段。";
        return {ok,note:msg+"  Δv = "+pm(v(0,a[0])-v(1,a[1]),3)+" m/s"};
      }
    };
  });

  register("tangent-galvanometer","把三股磁場合成零","取兩筆不超過 60° 的偏角，讓兩個正切值的和大於 1、差的絕對值小於 1。兩線圈各維持量過的電流，但可以自由轉向。",c=>{
    const strength=s=>Math.tan(s.ys[0]*PI/180);
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])<=60&&strength(a)+strength(b)>1.001&&abs(strength(a)-strength(b))<.999);
    if(!r)return {need:"先試介於 30° 和 60° 的兩個不同偏角，兩個線圈加起來要夠大才能抵消地磁。"};
    const [p,q]=r.map(strength),X=i=>(i-24)/15,Y=j=>(j-16)/15;
    const loc=(i,j)=>[181+60*X(i),150-60*Y(j)];
    const dx=([i,j])=>[hypot(X(i),Y(j)-1)-p,hypot(X(i),Y(j))-q];
    return {
      keys:r.map(s=>s.k),
      ask:"移動白色接頭，讓藍、金箭頭各符合自己那筆磁場長度。向上綠箭頭代表地磁，長度算 1。東、西兩側都可以。",
      hint:"偏角的正切就是線圈場與地磁的比。藍色從地磁尖端出發，金色回到底端。右側橫尺是各自的目標長度，容許誤差約 0.047。",
      axes:[axis("接頭東向分量",48,4,i=>pm(X(i),3)),axis("接頭北向分量",47,3,j=>pm(Y(j),3))],
      draw([i,j],t){
        const [x,y]=loc(i,j),a=[181,90],b=[181,150];
        for(let n=-8;n<=8;n++){
          L(181+n*12,26,181+n*12,214,steel,1);L(79,126+n*12,283,126+n*12,steel,1);
        }
        A(...b,...a,mint,4);A(...a,x,y,blue,3);A(x,y,...b,gold,3);
        C(181+(x-181)*t,90+(y-90)*t,4,ink);
        for(const [k,h]of [p,q].entries()){
          const col=k?gold:blue;
          const y=65+k*93;
          W(381,y-40,r[k].ys[0]+"°",col,19);
          W(381,y-16,"tan θ = "+num(h,3),col,17);
          L(327,y,327+48*h,y,col,4);L(327,y+13,327+48*(dx([i,j])[k]+h),y+13,ink,2);
        }
        W(382,215,"Bₙ = 1",mint,17);
      },
      grips:([i,j])=>[handle([0,1],...loc(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/4,48),snap(j-(p[1]-f[1])/4,47)],ink)],
      live:a=>"B₁ / Bₙ = "+num(dx(a)[0]+p,3)+"    B₂ / Bₙ = "+num(dx(a)[1]+q,3),
      judge(a){
        const [u,v]=dx(a),b=sqrt(2)/30,ok=max(abs(u),abs(v))<=b+.00001;
        const msg=ok?"兩段長度都符合量測，向量首尾相接回到原點，合場接近零。":
          abs(u)>b?"先看藍色。從地磁箭頭尖端量起，讓白線和藍線一樣長。":"藍色合適了，讓下面的白線和金線也一樣長。";
        return {ok,note:msg+"  ΔB / Bₙ = "+pm(u,3)+" / "+pm(v,3)};
      }
    };
  });

  register("cyclotron-frequency","兩個迴旋時鐘第一次反相","同一批離子在相差至少 0.4 T 的兩個磁場中測頻。把兩筆接收波從同一相位重播，何時第一次相差半圈？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=.4-1e-8);
    if(!r)return {need:"再換一個磁場，兩筆至少相差 0.4 T。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const diff=r[1].ys[0]-r[0].ys[0],phase=i=>i*.005*diff;
    const point=i=>turn(129,120,62+i*.8,-2*PI*phase(i)),trace=list(50,point);
    return {
      keys:r.map(s=>s.k),
      ask:"沿螺旋記錄拖動截點。往外表示時間增加，角度表示兩波相位差。找第一次轉到正左方的最近一格，每格 5 ns。圖上沒有粒子半徑。",
      hint:"用快的頻率減慢的頻率。每差 1 MHz，經過 1 μs 就會多一圈。看兩支相位針，並分清第一次和後面幾次。",
      axes:[axis("截取時間",50,0,i=>i*5+" ns")],
      draw([i],t){
        C(129,120,104,bg,steel,2);
        L(22,120,236,120,dim,1.8,true);L(129,17,129,223,steel,1.5,true);
        P(curve(190,u=>point(u*50)),dim,1.9);
        for(const [j,p]of trace.entries())C(...p,j%5?1.7:3,j%5?dim:ink);
        P(curve(150,u=>point(i*t*u)),mint,3);
        L(129,120,...point(i),mint,1.8);C(129,120,37,bg,steel);
        W(129,120,5*i+" ns",ink,17);
        for(const [k,s]of r.entries()){
          const x=296,h=63+115*k,col=k?gold:blue;
          C(x,h,40,bg,dim,2);L(x-37,h,x+37,h,steel,1.6);
          const u=-2*PI*s.ys[0]*i*.005*t;
          A(x,h,...turn(x,h,32,u),col,3.5);post(x,h,col,4);
          W(401,h-10,s.ys[0],col,20);W(401,h+14,"MHz",col,16);
        }
      },
      grips:()=>[rail(0,trace)],
      live:([i])=>"t = "+5*i+" ns    Δφ = "+num(360*phase(i),1)+"°",
      judge([i]){
        const n=phase(i),ok=abs(i*5-500/diff)<=2.50001;
        const msg=ok?"最快的波第一次多走半圈。改磁場就能改變這個時刻，無須知道軌道半徑。":
          n<.5?"還差不到半圈，時間要再長一點。":"已經越過第一次半圈。記錄繞回同方向時，時間已向外走了。";
        return {ok,note:msg+"  Δφ = "+num(360*n,1)+"°"};
      }
    };
  });

  register("mutual-induction","兩個脈衝同時到達","量兩個長短不同的非零脈衝。讓兩個獨立線圈組同時開始，把次級串接到高阻表，電壓的正方向都沿用原來的記錄。",c=>{
    const duration=s=>[40,10,20,10,60][s.i];
    const r=pair(c.rows,(a,b)=>a.ys[0]&&b.ys[0]&&duration(a)!==duration(b));
    if(!r)return {need:"兩次都要有感應電壓，兩段電流斜坡的歷時要不同。"};
    r.sort((a,b)=>duration(a)-duration(b));
    const [a,b]=r,T=duration(b),X=t=>65+6*t,Y=v=>108-10*v;
    const overlap=grid(T/10-2,16,(i,j)=>[X((1+i)*10),Y(j-8)]);
    const t=i=>10*(i+1);
    return {
      keys:r.map(s=>s.k),
      ask:"拉藍色轉角還原兩道脈衝重疊的時間和合計電壓。拉金色尾端補後段電壓。每大格 10 ms，每小格 1 V。",
      hint:"重疊時按正負號把兩筆相加。短的停止後，即使一次側電流還在，電流不再變化就不會供應感應電壓。",
      axes:[axis("重疊時間",T/10-2,1,i=>t(i)+" ms"),axis("重疊電壓",16,16,j=>pm(j-8)+" V"),axis("尾段電壓",8,4,k=>pm(k-4)+" V")],
      draw([i,j,k],q){
        for(let n=0;n<=6;n++){
          const x=X(n*10);L(x,25,x,191,steel,1.4);W(x,211,n*10,dim,16);
        }
        for(let n=-8;n<=8;n++){
          L(65,Y(n),425,Y(n),n===0?ink:steel,n===0?1.8:1);
          if(!(n%4))W(33,Y(n),pm(n,0),dim,16);
        }
        const x=X(t(i)),h=Y(j-8),u=Y(k-4);
        P([[65,Y(0)],[65,h],[x,h]],blue,3.5);
        P([[x,h],[x,u],[X(T),u],[X(T),Y(0)]],gold,3.5);
        const d=60*q;
        C(X(d),d<t(i)?h:d<T?u:Y(0),4,ink);
        W(453,211,"ms",ink,15);
        L(65,225,X(duration(a)),225,blue,4);L(65,232,X(T),232,gold,4);
      },
      grips:()=>[pad(0,1,overlap,blue),rail(2,line(8,X(T),Y(-4),X(T),Y(4)),gold)],
      live:([i,j,k])=>"0 → "+t(i)+" ms · "+pm(j-8)+" V    "+t(i)+" → "+T+" ms · "+pm(k-4)+" V",
      judge([i,j,k]){
        const timed=t(i)===duration(a),sum=j-8===a.ys[0]+b.ys[0],ok=timed&&sum&&k-4===b.ys[0];
        const msg=ok?"重疊處要加上兩個有號電壓。斜坡停下來後，尾段只剩一筆的貢獻。":
          !timed?"兩筆同時開始，第一個轉折發生在較短的斜坡結束時。":
          !sum?"重疊區的電壓不合。正負相反的兩筆會互相抵銷一部分。":"尾段只保留尚未停止變化的那一路。";
        return {ok,note:msg+"  ∫εdt = "+pm((j-8)*t(i)+(k-4)*(T-t(i)))+" V·ms"};
      }
    };
  });

  register("biot-savart-axis","按相同比例放大線圈","量兩個半徑，比值不超過 2.5。讓兩線圈分居探頭兩側，起初都離它 5 cm。保持匝數和電流不變，較強的一圈可連同測距一起等比例縮放。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)<=2.5*min(a.x,b.x));
    if(!r)return {need:"換個半徑量軸上磁場。為了在同一張圖比大小，大半徑不超過小半徑的 2.5 倍。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    const [a,b]=r,k=i=>.5+i/8,ratio=i=>"× "+num(k(i),3);
    const scale=98/max(3.25*a.x,b.x),cx=157,coord=i=>[cx+5*k(i)*scale,120-a.x*k(i)*scale];
    const B=(i,j)=>b.ys[0]+(j?-1:1)*a.ys[0]/k(i);
    return {
      keys:[a.k,b.k],
      ask:"沿斜桿拉右圈的上端，點右邊的插片翻轉繞向。要讓探頭量到的合場大小最小。",
      hint:"半徑和軸距都乘 k，磁場式的分子乘 k²，分母乘 k³。只剩原磁場的幾倍？還要注意兩個方向。",
      axes:[axis("右圈尺寸倍率",22,0,ratio),choice("右圈繞向",["向右產生磁場","向左產生磁場"])],
      draw([i,j],t){
        const [x,y]=coord(i),[X,Y]=coord(22),h=cx-5*scale;
        L(28,120,319,120,dim,1.6,true);
        L(cx,120,X,Y,steel,3);L(cx,120,X,240-Y,steel,3);
        for(let m=0;m<=22;m++)C(...coord(m),m%4?1:2,dim);
        for(const [n,u,v]of [[0,h,120-b.x*scale],[1,x,y]]){
          const col=n?gold:blue;
          L(u,v,u,240-v,col,2,true);
          for(const side of [0,1]){
            const z=side?240-v:v,w=side!==Number(n&&j);
            C(u,z,7,bg,col,2);
            if(w){L(u-3,z-3,u+3,z+3,col,2);L(u-3,z+3,u+3,z-3,col,2);}
            else C(u,z,3,col);
          }
        }
        post(cx,120,ink,5);
        W(78,24,b.ys[0]+" μT",blue,17);W(79,212,"5 cm",blue,18);
        W(394,35,ratio(i),gold,19);
        W(394,68,"R "+num(a.x*k(i),3)+" cm",gold,16);
        W(394,93,"z "+num(5*k(i),3)+" cm",ink,16);
        for(const n of [-1,1])L(358,137+n*15,430,137+(j?-n:n)*15,n>0?gold:ink,3);
        A(394-(j?-1:1)*27,188,394+(j?-1:1)*27,188,gold,3);
        C(367+54*t,210,3,blue);L(367,210,421,210,blue,2);
      },
      grips:([i,j])=>[rail(0,list(22,coord),gold),handle([1],394,137,()=>[i,1-j],ink,{tap:true,name:"翻轉右圈"})],
      live:([i,j])=>"R "+num(a.x*k(i),3)+" cm    z "+num(5*k(i),3)+" cm    B₁ "+pm(b.ys[0])+" μT    B₂ "+pm((j?-1:1)*a.ys[0]/k(i),2)+" μT",
      judge([i,j]){
        const e=B(i,j),ok=!!j&&abs(e)<=min(abs(B(max(0,i-1),j)),abs(B(min(22,i+1),j)))+1e-9;
        const msg=ok?"兩個方向相反，等比例放大削弱了強場，殘場達到刻度能做到的最小值。":
          !j?"兩個磁場都向右，放大線圈也不會互相抵消。":
          e<0?"右圈的磁場還比較強。把半徑和軸距一起放大，電流到探頭的距離也會增加。":"右圈放得太大，軸距也太長了。";
        return {ok,note:msg+"  B = "+pm(e,3)+" μT"};
      }
    };
  });

  register("solenoid-field","預測另一側的等場點","找兩點讀到相同磁場，再取一個不同讀值。用等腰直角尺把第三點的記號印到螺線管的另一側。",c=>{
    const order=rows=>{
      for(const [a,b,d]of [[rows[0],rows[1],rows[2]],[rows[0],rows[2],rows[1]],[rows[1],rows[2],rows[0]]]){
        if(a.ys[0]===b.ys[0]&&a.ys[0]!==d.ys[0]&&2*d.x!==a.x+b.x)return [a,b,d];
      }
    };
    const rows=triple(c.rows,(...s)=>!!order(s));
    if(!rows)return {need:"兩端要有一樣的讀數，第三點不要在這兩點的正中央。可以比對尺的左右兩側。"};
    const [a,b,d]=order(rows),mid=(a.x+b.x)/2,X=x=>222+9*x;
    const u=i=>i-5,v=j=>j+2,label=x=>pm(x)+" cm";
    const apex=(i,j)=>[X(u(i)),180-9*v(j)];
    return {
      keys:[a.k,b.k,d.k],
      ask:"拖直角尺頂點。左右移，讓虛線平分兩個藍點。再往上或下拉，讓尺腳踩住白點。另一腳就是你預測的等場點。",
      hint:"管心不一定在尺的零點。等場兩點在中線兩側等距。第三筆不需要是管口，也不一定有現成的對稱測孔。",
      axes:[axis("管心刻度",14,2,i=>label(u(i))),axis("單腳離中線",12,5,j=>v(j)+" cm")],
      draw([i,j],t){
        const [x,y]=apex(i,j),w=v(j)*9;
        W(115,18,a.ys[0]+" mT",blue,17);W(363,18,d.ys[0]+" mT",ink,17);
        card(27,35,427,148);
        P([[x-w,180],[x,y],[x+w,180]],gold,2,"#392f29",true);
        P([[x-9,y+9],[x,y+18],[x+9,y+9]],gold,1.6);
        L(x,35,x,195,mint,2,true);
        L(42,86,438,86,dim,1.8);
        for(const s of [a,b]){
          L(X(s.x),68,X(s.x),104,blue,2);post(X(s.x),86,blue,6);
        }
        for(let z=-20;z<=24;z++){
          const k=X(z);L(k,181,k,z%4?187:193,dim,1.6);
          if(!(z%4))W(k,208,z,ink,15);
        }
        for(const n of [-1,1]){
          C(x+n*w*t,180,7,bg,gold,3);
        }
        C(X(d.x),180,4.5,ink);
        W(240,228,"cm",dim,15);
      },
      grips:()=>[pad(0,1,grid(14,12,apex),mint)],
      live:([i,j])=>"x₀ "+label(u(i))+"   "+label(u(i)-v(j))+" ↔ "+label(u(i)+v(j))+"    B = "+d.ys[0]+" mT",
      judge([i,j]){
        const h=u(i),w=v(j),ok=h===mid&&w===abs(h-d.x);
        const msg=ok?"只要和管心等距，軸上磁場就相同。這把尺還能幫你預測沒有測孔的位置。":
          h!==mid?"中線到兩個藍點的距離還不相等。":"管心對了。一腳要踩在白點上，另一腳才會對準相同的磁場。";
        return {ok,note:msg+"  "+label(h-w)+" ↔ "+label(h+w)};
      }
    };
  });

  register("em-spectrum","讓拾取針分開兩個頻道","量兩個波長，長的不超過 210 mm，且在短的五倍以內。在空心矩形導波管裡，兩種頻道的橫向電場形狀不同，能靠探頭分開它們嗎？",c=>{
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])<=min(210,5*min(a.ys[0],b.ys[0]))+1e-8);
    if(!r)return {need:"選兩個相差不超過五倍的波長，長的也不要超過 210 mm，兩者就能共用一張刻度紙。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    const M=r[0].ys[0],W0=M<=3?1.9:M<=10?6.7:205;
    // Separately excite the highest propagating TE(m,0) for each vacuum wavelength.
    const order=r.map(s=>Math.ceil(2*W0/s.ys[0])-1),field=(k,n)=>sin(PI*n*order[k]/24);
    const amplitude=(i,j,h,k)=>abs(field(k,i)+(h?-1:1)*field(k,j));
    const channels=(i,j,h)=>[amplitude(i,j,h,0),amplitude(i,j,h,1)];
    const score=([a,b])=>c.variant===0?(a<1e-8?b:-1):c.variant===1?(b<1e-8?a:-1):(abs(a-b)<=.08+1e-8?min(a,b):-1);
    let best=0;
    for(let i=0;i<=24;i++)for(let j=0;j<=24;j++)for(let h=0;h<2;h++)best=max(best,score(channels(i,j,h)));
    const X=i=>36+13*i,pos=i=>num(W0*i/24,3)+" mm";
    const request=["讓藍色為零、金色最強。","讓金色為零、藍色最強。","兩個振幅差在 0.08 內，讓較弱的儘量大。"][c.variant];
    return {
      keys:r.map(s=>s.k),
      ask:"移動上下兩支拾取針，點右側切換相加或相減。每支都讀兩種電場的帶號高度，兩頻分開合成。"+" "+request,
      hint:"每條曲線的峰值都是 1。管寬能排下幾個半波？圖中各選 m × 波長小於兩倍管寬的最大整數 m。比較對稱點的峰和谷，接線反向時第二支的讀數也會反號。",
      axes:[axis("上壁拾取位置",24,3,pos),axis("下壁拾取位置",24,18,pos),choice("合成接法",["相加","相減"])],
      draw([i,j,h],t){
        const v=channels(i,j,h);
        card(24,39,336,162);
        for(const y of [44,196]){L(36,y,348,y,dim,2);stops(36,y,348,y,24,4,y===44?8:-8);}
        L(X(i),44,X(i),181,ink,1.6,true);L(X(j),196,X(j),59,mint,1.6,true);
        for(const k of [0,1]){
          const y=k?153:87,col=k?gold:blue,Y=z=>y-23*field(k,z);
          L(36,y,348,y,dim,1.6,true);P(curve(144,z=>[X(z*24),Y(z*24)]),col,2.5);
          C(X(i),Y(i),5,ink,bg);C(X(j),Y(j),3.7,mint,bg);
          W(190,k?222:18,"λ "+r[k].ys[0]+" mm   m = "+order[k],col,16);
          W(417,k?186:53,num(v[k],3),col,18);
          L(381,k?162:78,453,k?162:78,steel,5);
          if(v[k]>.0001)L(381,k?162:78,381+36*v[k]*t,k?162:78,col,5);
        }
        L(380,120,402,120,ink,2.5);L(430,120,456,120,mint,2.5);
        W(385,102,"A",ink,15);W(447,102,h?"−B":"+B",mint,15);
      },
      grips:([i,j,h])=>[rail(0,line(24,36,44,348,44),ink),rail(1,line(24,36,196,348,196),mint),handle([2],416,120,()=>[i,j,1-h],gold,{tap:true,name:"翻轉下針接線"})],
      live:([i,j,h])=>"a = "+W0+" mm   x₁ "+pos(i)+"   x₂ "+pos(j)+"    |A "+(h?"−":"+")+" B| = "+channels(i,j,h).map(q=>num(q,3)).join(" / "),
      judge(a){
        const z=channels(...a),q=score(z),ok=abs(q-best)<1e-8;
        const msg=ok?"兩個頻道在同一對位置可以有不同的正負組合。改接線就能改變哪一種訊號相消。":
          q<0?"比較兩針所在位置。曲線在基準線下面時讀數為負，接線相減會再反轉下針。":"條件符合了，但訊號還可以更強。試著把探頭移近另外一對峰或谷。";
        return {ok,note:msg+"  "+z.map(x=>num(x,3)).join(" / ")};
      }
    };
  });

  kit.inquiry.revise("em-spectrum","波節還是相消？","量兩個波長，長的不超過 210 mm，也不超過短的五倍。矩形導波管有兩支探頭，一支固定，另一支可移動。能從兩支探頭的訊號分出頻道嗎？",c=>{
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])<=min(210,5*min(a.ys[0],b.ys[0]))+1e-8);
    if(!r)return {need:"選兩個相差不超過五倍的波長，長的也不要超過 210 mm，兩者就能共用一張刻度紙。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    // Each tone separately excites its highest propagating TE(m,0) mode.
    // An ideal matched receiver projects the two same-plane readings onto
    // one unit vector. The two frequencies never interfere with each other.
    const M=r[0].ys[0],width=M<=3?1.9:M<=10?6.7:205;
    const order=r.map(s=>Math.ceil(2*width/s.ys[0])-1);
    const field=(k,n)=>sin(PI*n*order[k]/48),probe=(k,i)=>[field(k,6),field(k,12+i)];
    const angle=j=>3*j-90,theta=j=>angle(j)*PI/180;
    const dot=([a,b],u)=>a*cos(u)+b*sin(u);
    const amplitude=(k,i,j)=>abs(dot(probe(k,i),theta(j)));
    const v=c.variant;
    const options=list(35,i=>list(60,j=>{
      const a=amplitude(0,i,j),b=amplitude(1,i,j);
      const reject=v===0?a:v===1?b:abs(a-b),keep=v===0?b:v===1?a:min(a,b);
      return {a,b,reject,keep,score:reject<=.05+1e-9?keep:-1};
    }));
    const peak=max(...options.flat().map(o=>o.score));
    const X=n=>24+5.25*n,mm=n=>num(width*n/48,4)+" mm";
    const centre=[376,118],point=(u,d)=>turn(...centre,d,-u);
    const pointer=list(60,j=>point(theta(j),85));
    const aim=["讓藍色長波振幅不超過 0.05，金色短波儘量強。","讓金色短波振幅不超過 0.05，藍色長波儘量強。","兩頻振幅差不超過 0.05，較弱的一頻儘量強。"][v];
    return {
      keys:r.map(s=>s.k),
      ask:"平移 B 針，再轉右邊的接收軸。箭頭的橫、縱分量是同一頻道在 A、B 的電場，投影長度是收到的振幅。"+aim+" 最強值容許差 0.03。",
      hint:"每頻取 mλ < 2W 的最大整數 m，峰值為 1。接收振幅是 |A cos θ + B sin θ|。A 固定在管寬的 1/8。B 在波節只會讓一個分量歸零，哪個接收方向能讓一整支箭頭的投影消失？",
      axes:[axis("B 針位置",35,0,i=>mm(i+12)),axis("接收軸角度",60,30,j=>pm(angle(j))+"°")],
      draw([i,j],t){
        const x=X(i+12),u=theta(j);
        card(16,36,268,165);
        for(const k of [0,1]){
          const col=k?gold:blue,y=k?163:73,Y=d=>y-28*d;
          W(148,k?221:17,"λ "+r[k].ys[0]+" mm     m = "+order[k],col,18);
          L(X(0),y,X(48),y,dim,1.7,true);
          P(curve(144,s=>[X(48*s),Y(field(k,48*s))]),col,2.8);
          for(const [n,c] of [[6,ink],[12+i,mint]]){
            const h=Y(field(k,n));
            L(X(n),y,X(n),h,c,3);C(X(n),h,4.5,c,bg);
          }
        }
        L(X(6),44,X(6),192,ink,1.4,true);L(x,44,x,192,mint,1.5,true);
        L(X(12),118,X(47),118,steel,4);stops(X(12),118,X(47),118,35,6,6);
        const label=x+(x>251?-22:22);
        for(const [p,h,col] of [[X(6),"A",ink],[label,"B",mint]]){
          R(p-8,108,16,20,"#10243a","none",2);W(p,118,h,col,17);
        }
        W(334,15,"A →    B ↑",ink,17);
        C(...centre,85,"#101e32",steel,1.8);
        L(295,118,457,118,dim,1.4,true);L(376,37,376,199,dim,1.4,true);
        P(arc(...centre,85,-PI/2,PI/2,60),dim,2);
        for(let n=0;n<=60;n+=5)L(...point(theta(n),n%15?81:76),...pointer[n],dim,1.8);
        L(...point(u,-85),...point(u,85),mint,2.5);
        for(const k of [0,1]){
          const p=probe(k,i),d=55*dot(p,u),col=k?gold:blue;
          const tip=[376+55*p[0],118-55*p[1]],z=point(u,d);
          L(...tip,...z,col,1.6,true);A(...centre,...tip,col,3.2);
          C(...z,4,col,bg,1);C(...point(u,t*d),2.6,col);
        }
        C(...centre,3,ink);
        W(376,225,"θ = "+pm(angle(j))+"°",mint,18);
      },
      grips:()=>[rail(0,line(35,X(12),118,X(47),118),mint),rail(1,pointer,mint)],
      live:([i,j])=>{
        const {a,b}=options[i][j];
        return "W "+width+" mm    A "+mm(6)+"    B "+mm(i+12)+"    θ "+pm(angle(j))+"°    |E₁| "+num(a,4)+"    |E₂| "+num(b,4);
      },
      judge([i,j]){
        const {a,b,score}=options[i][j],ok=score>=peak-.03-1e-9;
        const msg=ok&&v===2?"兩頻分別投影，較弱的一頻也接近最佳。不同頻道的電場不會在這裡互相抵銷。":
          ok?"同一頻道的兩份訊號相消，即使個別探頭都不在波節，也能把它壓低。":
          score<0&&v===2?"比較兩支箭頭在接收軸上的投影。轉軸可改變兩個長度，移 B 針會改變箭頭本身。":
          score<0?"想壓低哪個頻道，就讓接收軸接近垂直於那支箭頭。B 在波節時，別忘了 A 仍有訊號。":
          "投影限制已經符合。沿導波管挪動 B 針，找能把有用投影拉長的位置，再轉軸。";
        return {ok,note:msg+"  |E₁| = "+num(a,4)+"   |E₂| = "+num(b,4)};
      }
    };
  });

  register("photoelectric","零訊號裡的電子飛了多遠","用同一未知金屬找出相鄰兩個頻率，一次沒有檢出，下一次剛好檢出。回頭看較低的那一束，最快的電子去哪了？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)===1&&a.ys[0]!==b.ys[0]);
    const allowed=r&&c.zs.filter(w=>r.every(s=>Number(.414*s.x-w>.5)===s.ys[0]));
    if(!r||allowed.length!==1)return {need:"讀到 0 就往高頻找，讀到 1 就往低頻找，直到 0 和 1 相隔一格。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,E=.414*a.x;
    const names=["—","Na","Ca","Mg","Zn"],stopsAt=list(4,i=>turn(106,118,67,-PI/2+i*2*PI/5));
    const energy=i=>i?num(c.zs[i-1])+" eV":"—",length=j=>num(j*.25)+" mm";
    const X=j=>246+5*j;
    return {
      keys:[a.k,b.k],
      ask:"轉盤選金屬，拖動金色標記，預測最後未檢出那次，垂直射出的最快電子能離開表面多遠。網距 10 mm，均勻逆場共擋 0.50 eV，取最近一格。",
      hint:"光子能量是頻率格上的數字乘 0.414 eV。先扣掉越網需要的 0.50 eV，夾出功函數。再用沒檢出那束的能量減功函數，每剩 0.05 eV 能走 1 mm。",
      axes:[axis("樣本金屬",4,0,i=>names[i]+" "+energy(i)),axis("折返距離",40,40,length)],
      draw([i,j],t){
        const x=X(j),u=X(0)+5*j*(1-(2*t-1)**2);
        C(106,118,65,steel,dim,3);
        for(const [n,[h,y]]of stopsAt.entries()){
          post(h,y,n===i?mint:dim,6);
          const q=turn(106,118,92,-PI/2+n*2*PI/5);
          W(...q,names[n],n===i?mint:ink,17);
        }
        C(106,118,49,bg,dim,2);L(106,118,...stopsAt[i],mint,3);
        C(106,118,39,bg,steel,2);W(106,106,names[i],mint,20);W(106,131,energy(i),ink,16);
        W(345,24,"hν = "+num(E,3)+" eV",ink,19);
        card(228,49,235,111);
        R(236,63,10,85,steel,dim,2);
        for(let y=62;y<=148;y+=8)L(442,y,450,y,dim,2);
        L(446,61,446,148,ink,1.8);
        for(let m=0;m<5;m++)A(263+35*m,76,286+35*m,76,blue,1.8);
        W(347,143,"ΔV = −0.50 V",blue,16);
        if(j)R(246,94,x-246,24,"#392f29","none",2);
        L(246,106,x,106,gold,2.5);C(u,106,4.5,ink);
        L(x,88,x,124,gold,2.5);L(x,154,x,165,gold,2);L(246,165,446,165,dim,1.4);stops(246,165,446,165,40,4,7);
        for(const m of [0,5,10])W(X(m*4),186,m,ink,16);
        W(346,214,length(j),gold,18);
      },
      grips:()=>[rail(0,stopsAt,mint),rail(1,line(40,246,106,446,106),gold)],
      live:([i,j])=>names[i]+"  W = "+energy(i)+"    hν = "+num(E,3)+" eV    d = "+length(j)+"    e|ΔV| = "+num(.0125*j,4)+" eV",
      judge([i,j]){
        const hit=c.zs[i-1]===allowed[0],d=.25*j,loss=.05*d,ok=hit&&abs(E-allowed[0]-loss)<=.006250001;
        const msg=ok?"收集器沒有訊號，電子卻已經離開金屬。它的動能轉為電位能，然後折返。":
          !hit?"這個樣本無法同時解釋兩次讀數。功函數加上電網所需的能量，應落在兩個光子能量之間。":
          loss<E-allowed[0]?"標記太近。最快的電子到這裡還有動能。":"標記太遠。這次沒檢出的電子到不了那麼遠。";
        return {ok,note:msg+"  d = "+length(j)+"    e|ΔV| = "+num(loss,4)+" eV"};
      }
    };
  });

  register("halflife","補上半秒的計數率","選兩筆相隔奇數秒的紀錄，較早一筆在第 4 秒或以前。兩筆之間正中央碰到半秒，儀表本來會顯示多少？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)%2===1&&min(a.x,b.x)<=4);
    if(!r)return {need:"把前 4 秒內的一筆和另一筆配成奇數秒的間隔，例如一筆在偶數秒，另一筆在奇數秒。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>s.ys[0]-20),target=(r[0].x+r[1].x)/2,mid=sqrt(a*b);
    const rate=i=>4*i+20,point=i=>[35+4.8*i,214-4.8*i];
    return {
      keys:r.map(s=>s.k),
      ask:"藍矩形兩邊是兩筆扣掉背景後的計數率。沿對角線拖動金方框，讓兩塊多出的面積相等。右側是中點的表頭預測，取每秒 4 次的最近刻度。",
      hint:"等長的兩段時間，淨計數率會乘同一個比例。所以中間的淨值乘自己，等於早、晚兩個淨值相乘。儀器顯示時才加回固定背景。",
      axes:[axis("中點表頭率",40,0,i=>rate(i)+" s⁻¹")],
      draw([i],t){
        const [x,y]=point(i),X=35+1.2*a,Y=214-1.2*b,S=x-35;
        for(let m=0;m<=8;m++){
          L(35,214-24*m,227,214-24*m,steel,1);L(35+24*m,22,35+24*m,214,steel,1);
        }
        R(35,Y,X-35,214-Y,"#203e5b",blue,0);
        if(S){
          R(35,y,S,S,"#422f21",gold,0);
          R(35,max(Y,y),min(S,X-35),min(S,214-Y),"#253c3e","none",0);
          L(35,Y,X,Y,blue,2.5);L(X,Y,X,214,blue,2.5);
          L(35,y,x,y,gold,2.5);L(x,y,x,214,gold,2.5);
        }
        L(35,214,227,22,dim,1.4,true);
        C(35+S*t,214-S*t,4,gold);
        W(355,28,num(a)+" × "+num(b),blue,18);
        W(355,58,(4*i)+" × "+(4*i),gold,18);
        L(266,83,444,83,steel,2);
        W(355,108,target+" s",ink,20);
        W(355,139,4*i+" + 20",gold,18);
        R(266,160,178,13,steel);R(266,160,19.78,13,dim);
        if(i)R(285.78,160,158.22*i/40,13,gold);
        W(355,203,rate(i)+" s⁻¹",ink,22);
      },
      grips:()=>[rail(0,list(40,point),gold)],
      live:([i])=>target+" s   "+rate(i)+" s⁻¹    "+16*i*i+" / "+num(a*b)+" s⁻²",
      judge([i]){
        const ok=abs(4*i-mid)<=2+1e-8;
        const msg=ok?"相同時間保留相同比例。中途的淨值是兩端的幾何平均，背景沒有一起衰變。":
          4*i<mid?"金方框的面積太小，中點的淨計數率估得太低。":"金方框的面積太大。等時間少掉的是同樣比例，不是同樣的次數。";
        return {ok,note:msg+"  "+target+" s → "+rate(i)+" s⁻¹"};
      }
    };
  });

  register("millikan","用兩段電壓托住油滴","油滴的電子數固定。保持板距，找出兩筆所需電子數，一筆不超過指定值的 0.8 倍，另一筆至少是 1.25 倍。改用快速輪流接通，能讓油滴平均懸停嗎？",c=>{
    const q=c.target;
    const r=pair(c.rows,(a,b)=>a.x===b.x&&min(a.ys[0],b.ys[0])<=.8*q+1e-6&&max(a.ys[0],b.ys[0])>=1.25*q-1e-6);
    if(!r)return {need:"目標電子數"+" "+q+"    n₁ ≤ "+num(.8*q)+"   n₂ ≥ "+num(1.25*q)+"   "+ "板距相同，先試最高和最低電壓。兩筆都太小就加大板距。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [h,l]=r.map(s=>q/s.ys[0]),ratio=i=>(i*h+(40-i)*l)/40;
    const power=i=>num(2.5*i)+"%",pts=list(39,i=>turn(118,120,89,-PI/2+PI*i/20));
    const residual=i=>abs(ratio(i)-1);
    return {
      keys:r.map(s=>s.k),
      ask:"藍色是高電壓。拖動轉盤邊界，分配每圈的兩段時間，使平均電力最接近有效重量。轉得很快，一圈內油滴只移動極小的距離。",
      hint:"圖中的 N 是實際電子數。每一段的電力除以有效重量，等於 N 除以該段量到的所需電子數。要把兩段的力按時間比例平均。",
      axes:[axis("高電壓接通比例",39,34,power)],
      draw([i],t){
        const angle=-PI/2+i*PI/20,z=ratio(i),s=60/max(1.1,z);
        C(118,120,91,steel,dim,2);
        P(arc(118,120,81,-PI/2,1.5*PI,72),gold,15);
        if(i)P(arc(118,120,81,-PI/2,angle,72),blue,15);
        for(const [m,p]of pts.entries())L(...p,...turn(118,120,m%5?93:99,-PI/2+m*PI/20),ink,1.4);
        L(118,120,...turn(118,120,80,-PI/2+2*PI*t),ink,4);
        C(118,120,59,bg,dim);
        W(118,98,r[0].z+" V",blue,17);W(118,121,power(i),ink,21);
        W(118,145,r[1].z+" V",gold,17);
        W(346,22,"N = "+q+" · d = "+r[0].x+" mm",ink,17);
        R(252,40,190,8,steel,blue,1);R(252,194,190,8,steel,gold,1);
        W(275,71,"+",blue,21);W(275,173,"−",gold,21);
        A(346,115,346,115-z*s,mint,4);A(346,127,346,127+s,gold,4);
        C(346,121,10,bg,ink,1.7);L(342,121,350,121,ink,2);
        W(346,222,"F̅ / G = "+num(z,3),mint,17);
      },
      grips:()=>[rail(0,pts,blue)],
      live:([i])=>"N = "+q+"   "+r[0].z+" V × "+power(i)+"    "+r[1].z+" V × "+power(40-i)+"   F̅ / G = "+num(ratio(i),4),
      judge([i]){
        const e=ratio(i)-1,ok=abs(e)<=min(residual(max(0,i-1)),residual(min(39,i+1)))+1e-9;
        const msg=ok?"電荷一直是整數個電子，輪流施加一強一弱的場，平均合力就能接近零。":
          e<0?"平均電力偏弱，油滴會下沉。所需電子數較少的那筆其實場比較強。":"平均電力偏強。要減少高電壓占用的時間。";
        return {ok,note:msg+"  ΔF / G = "+pm(e*100,2)+"%"};
      }
    };
  });

  kit.inquiry.revise("millikan","油滴何時回到視線？","固定板距和油滴電荷。量兩筆懸浮所需的電子數，一筆最多是實際的 0.8 倍，另一筆至少是 1.25 倍。先用低電壓一秒，再換高電壓。",c=>{
    const q=c.target;
    const r=pair(c.rows,(a,b)=>a.x===b.x&&min(a.ys[0],b.ys[0])<=.8*q+1e-6&&max(a.ys[0],b.ys[0])>=1.25*q-1e-6);
    if(!r)return {need:"目標電子數"+" "+q+"    n₁ ≤ "+num(.8*q)+"   n₂ ≥ "+num(1.25*q)+"   "+ "板距相同，先試最高和最低電壓。兩筆都太小就加大板距。"};
    r.sort((a,b)=>a.z-b.z);
    const [lo,hi]=r.map(s=>s.ys[0]),fall=n=>250*(1-q/n),rise=n=>250*(q/n-1);
    // Allow the half-unit in the last place of each four-significant-figure
    // reading. Both depth and return time increase with either relevant n.
    const ulp=n=>.5*10**(Math.floor(Math.log10(n))-3);
    const limits=[-1,1].map(sign=>{
      const depth=fall(lo+sign*ulp(lo));
      return [depth,1+depth/rise(hi+sign*ulp(hi))];
    });
    const fits=(k,x,half)=>x>=limits[0][k]-half-1e-8&&x<=limits[1][k]+half+1e-8;
    const depth=i=>5*i,time=j=>1+j/20,D=i=>depth(i)+" µm",T=j=>num(time(j))+" s";
    const Y=d=>36+.77*d,X=s=>143+77*s;
    return {
      keys:r.map(s=>s.k),
      ask:"多餘電子數 N = "+q+"。無場每秒沉 250 µm，阻力正比於速度，忽略加速時間。低壓一秒後換高壓。上下移光標預測一秒時的深度，再把快門移到回原高的總時間。每格 5 µm、0.05 s，取最近一格。",
      hint:"電力向上，大小是有效重量的 N/n 倍。N 是實際電子數，n 是懸浮所需。先算下沉速率 250 × (1 − N/n)，再用上升速率算回程。",
      axes:[axis("一秒時下沉距離",44,0,D),axis("返回原高的總時間",62,0,T)],
      draw([i,j],t){
        const y=Y(depth(i)),x=X(time(j)),u=t*time(j);
        const z=u<=1?u:(time(j)-u)/(time(j)-1);
        const level=Y(0)+(y-Y(0))*z;
        W(55,15,"N = "+q,ink,18);
        // A cropped microscope view and a time record, not a lateral flight.
        R(47,26,74,188,"#102c46",steel,14);
        L(47,36,121,36,dim,2,true);
        for(let n=0;n<=220;n+=5){
          const h=Y(n);
          L(47,h,n%25?52:58,h,dim,1.3);
          if(n%50===0)W(24,h,n,ink,16);
        }
        W(57,225,"µm",dim,16);
        L(59,y,132,y,gold,2.6);C(77,level,7,gold,ink,1.5);C(75,level-2,2,ink);
        P([[102,y-8],[90,y],[102,y+8]],gold,1.5,bg,true);
        W(177,15,r[0].z+" V",gold,17);W(338,15,r[1].z+" V",mint,17);
        R(143,36,77,Y(220)-36,"#2f2b28",steel,1);
        R(220,36,3.1*77,Y(220)-36,"#102941",steel,1);
        for(const n of [50,100,150,200])L(143,Y(n),459,Y(n),steel,1.5,true);
        for(let n=0;n<=4;n++){
          L(X(n),36,X(n),Y(220),n===1?gold:steel,n===1?2:1.5,n!==1);
          W(X(n),224,n+(n===4?" s":""),ink,17);
        }
        stops(143,Y(220),X(4.1),Y(220),82,5,-6);
        L(143,36,459,36,dim,2);
        L(143,36,X(220/250),Y(220),dim,2.1,true);
        W(165,176,"0 V",dim,16);L(151,190,179,190,dim,2.1,true);
        L(121,y,141,y,gold,1.6,true);L(186,y,220,y,gold,1.6,true);
        L(143,36,220,y,gold,3.6);C(143,36,4,ink);
        if(j)L(220,y,x,36,mint,3.6);
        L(x,36,x,Y(220),mint,1.8,true);C(220,y,5,gold,bg);
        C(X(u),level,4.5,ink,bg);
      },
      grips:()=>[rail(0,line(44,112,Y(0),112,Y(220)),gold),rail(1,line(62,X(1),36,X(4.1),36),mint)],
      live:([i,j])=>"N = "+q+"     1 s → "+D(i)+"     0 µm → "+T(j),
      judge([i,j]){
        const down=fits(0,depth(i),2.5),end=fits(1,time(j),.025),ok=down&&end;
        const msg=ok?"油滴先沉再升。兩段位移互相抵銷，回程卻不必也花一秒。":
          !down&&depth(i)>=250*q/lo&&fall(lo)<250*q/lo?"低電壓也有向上的電力。先從有效重量扣掉電力，再和無場下沉速率比較。":
          !down?"先對準一秒時的轉折點。電力向上抵消一部分有效重量，油滴會比無場時沉得慢。":
          time(j)<=1?"換成高電壓時油滴還在下方，快門應該在切換之後才觸發。":
          time(j)<1+fall(lo)/rise(hi)?"快門太早。上升速率取決於電力超過有效重量的部分，總時間還要算第一秒。":
          "快門太晚。回程要走相同距離，電力超過有效重量越多，回程越短。";
        return {ok,note:msg+"  "+D(i)+"    "+T(j)};
      }
    };
  });

  register("rutherford","金核總共收到多少動量","分別量一次大於 90° 和小於 90° 的散射。把第二種較小角的入射線移到金核下方，偏轉角大小不變，方向向下。忽略重核帶走的微小動能。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])<90&&max(a.ys[0],b.ys[0])>90);
    if(!r)return {need:"一筆要折返，另一筆還要往前。若兩筆都折返，試著把入射線移遠。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    const [p,q]=r.map((s,i)=>(i?-1:1)*s.ys[0]*PI/180);
    const dx=2-cos(p)-cos(q),dy=-sin(p)-sin(q),phi=atan2(dy,dx)*180/PI,F=hypot(dx,dy);
    const len=i=>1+i/10,theta=j=>4*(j-6),tip=(i,j)=>turn(216,120,70*len(i),-theta(j)*PI/180);
    return {
      keys:r.map(s=>s.k),
      ask:"兩束各帶 1 單位動量向右入射。左圖是飛出去的兩個方向。拖右圖箭頭，標出兩個金核合計得到的動量，大小和角度都取最近一格。",
      hint:"入射合計是 (2, 0)。把兩支飛出的單位箭頭拆成左右和上下分量，從入射合計扣除。下方角度是負的。",
      axes:[axis("合計動量大小",22,0,i=>num(len(i))+" p₀"),axis("合計動量方向",12,12,j=>pm(theta(j))+"°")],
      draw([i,j],t){
        C(99,120,72,bg,steel,2);L(20,120,178,120,dim,1.6,true);L(99,45,99,195,dim,1.6,true);
        for(const [k,u]of [p,q].entries()){
          const [x,y]=turn(99,120,72,-u),col=k?gold:blue;
          L(x,120,x,y,col,1.4,true);L(x,y,99,y,col,1.4,true);
          A(99,120,x,y,col,3.4);C(99+(x-99)*t,120+(y-120)*t,4,col);
          W(97,k?216:22,pm(r[k].ys[0]*(k?-1:1))+"°",col,18);
        }
        post(99,120,ink,4);
        for(let z=0;z<=12;z++)L(216,120,...tip(22,z),z===6?dim:steel,z===6?1.8:1.2);
        for(let m=0;m<=22;m+=2)P(arc(216,120,len(m)*70,-PI*2/15,PI*2/15,36),steel,1.5);
        A(216,120,...tip(i,j),mint,4);post(216,120,mint,5);
        W(278,28,num(len(i))+" p₀",mint,20);W(278,212,pm(theta(j))+"°",mint,20);
      },
      grips:()=>[pad(0,1,grid(22,12,tip),mint)],
      live:([i,j])=>"Δp = "+num(len(i))+" p₀    "+pm(theta(j))+"°    ("+pm(len(i)*cos(theta(j)*PI/180),3)+", "+pm(len(i)*sin(theta(j)*PI/180),3)+") p₀",
      judge([i,j]){
        const angle=abs(theta(j)-phi)<=2.000001,ok=angle&&abs(len(i)-F)<=.0500001;
        const msg=ok?"變向也會傳遞動量。兩個金核的總反衝，補足了飛出粒子的動量變化。":
          !angle?"方向還不合。若飛出的粒子合計向上偏，金核合計就要向下偏。":"長度還不對。折返的粒子向左飛，入射的水平分量要減去一個負值。";
        return {ok,note:msg+"  Δp = "+num(len(i))+" p₀  "+pm(theta(j))+"°"};
      }
    };
  });

  register("blackbody","讓兩個光譜峰等高","量兩顆溫度相差至少 800 K 的星，較亮的總光度最多是另一顆的 1.5 倍。放在同一距離，原來光譜圖上同樣高的兩座峰真的一樣高嗎？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=800&&max(a.ys[1],b.ys[1])<=1.5*min(a.ys[1],b.ys[1])+1e-9);
    if(!r)return {need:"先量較冷、半徑大的星，再試較熱、半徑小的星。溫差至少 800 K，光度比不超過 1.5。"};
    const H=r.map(s=>s.ys[1]/s.ys[0]),peak=(i,j,k)=>H[k]*(i===k?j/32:1);
    const mismatch=(i,j)=>abs(peak(i,j,0)-peak(i,j,1));
    const target=min(...[0,1].map(i=>min(...list(32,j=>mismatch(i,j)))));
    const x=i=>117+246*i,point=(i,j)=>turn(x(i),101,69,PI+j*PI/32);
    const pct=j=>num(j/32*100,3)+"%";
    const profile=u=>(exp(4.965114)-1)/(exp(4.965114/u)-1)/u**5;
    return {
      keys:r.map(s=>s.k),
      ask:"下方把兩個光譜放到相同的縱軸尺度。將白色減光片拖到任一鏡頭的弧上，再沿弧調透光率，讓兩個峰頂盡量等高。",
      hint:"黑體的曲線如果用峰值波長當橫向單位，形狀就相同。所以峰高要比總光度除以峰值波長，減光片只縮短高度。",
      axes:[choice("減光片鏡頭",["藍鏡頭","金鏡頭"]),axis("透光率",32,0,pct)],
      draw([i,j],t){
        for(const k of [0,1]){
          const c=k?gold:blue,[lambda,l]=r[k].ys,h=82*peak(i,j,k)/max(...H);
          P(arc(x(k),101,69,PI,2*PI),k===i?c:dim,3);
          for(let u=0;u<=32;u+=4)C(...point(k,u),2.8,c);
          W(x(k),69,k===i?pct(j):"100%",c,17);
          W(x(k),100,lambda+" nm",c,16);
          L(x(k)-98,218,x(k)+98,218,dim,1.5);
          for(const v of [1,2,3])L(x(k)-98,218-21*v,x(k)+98,218-21*v,steel,1.3,true);
          const at=u=>[x(k)-98+196*u,218-h*profile((120+1080*u)/lambda)];
          P(curve(72,at),c,2.8);
          C(...at((lambda-120)/1080),4,c);
          if(t<1)C(...at(t),3,ink);
        }
        L(240,22,240,221,dim,1.3,true);
      },
      grips:()=>[pad(0,1,grid(1,32,point),ink)],
      live:([i,j])=>"H₁ : H₂ = "+num(peak(i,j,0)/max(...H),3)+" : "+num(peak(i,j,1)/max(...H),3)+"    T = "+pct(j),
      judge([i,j]){
        const e=mismatch(i,j),ok=e<=target+1e-10;
        const msg=ok?"峰高取決於有多少光擠在一段波長內。峰頂等高後，兩條光譜的總面積仍然可以不同。":
          H[i]<H[1-i]?"這邊的峰原本就比較矮。試換另一邊，比一比每顆星的光度除以峰值波長。":
          peak(i,j,i)<H[1-i]?"減光太多了。較亮的峰已經低於另一邊。":"峰頂還太高。減光會降低整條曲線，但不會移動峰的位置。";
        return {ok,note:msg+"  T = "+pct(j)+"   ΔH / Hₘₐₓ = "+num(100*e/max(...H),2)+"%"};
      }
    };
  });

  register("radiation-shielding","半圓板的接縫","在教學模型量兩片板，較薄的 3 至 6 cm，較厚的至少多 2 cm。現在把兩片都裁成半圓，對著整個圓面上均勻分布的平行訊號。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.x,b.x)>=3&&min(a.x,b.x)<=6&&abs(a.x-b.x)>=2);
    if(!r)return {need:"先試一片厚度 3 至 6 cm，再量一片厚度至少多 2 cm 的板。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>(s.ys[0]-5)/160),T=r[0].ys[0];
    const rate=i=>5+160*((36-i)*(1+a*b)+i*(a+b))/72;
    const theta=i=>PI*(i/36-.5),edge=i=>turn(121,120,97,theta(i));
    const sector=(u,v,c)=>{if(v-u>1e-8)P([[121,120],...arc(121,120,98,u,v,52)],bg,1.4,c,true);};
    return {
      keys:r.map(s=>s.k),
      ask:"藍色薄片固定在右半圓，拖金色厚片的邊緣轉動。讓探頭收到的總計數率最接近只用薄片蓋滿整圓那筆。",
      hint:"兩筆都先減掉每秒 5 次的背景，再除以 160 得穿透率。兩片重疊時穿透率相乘，沒蓋到的地方全部穿過。按面積平均後再加一次背景。",
      axes:[axis("半圓板夾角",36,0,i=>i*5+"°")],
      draw([i],t){
        const phi=theta(i),x=121;
        sector(-PI/2,phi,"#265579");sector(phi,PI/2,"#70568b");sector(PI/2,phi+PI,"#79572c");
        sector(phi+PI,1.5*PI,"#162d40");
        C(x,120,98,"none",ink,2);L(x,22,x,218,blue,3);
        for(const n of [0,1])L(x,120,...turn(x,120,98,phi+n*PI),gold,3);
        for(let m=0;m<=36;m+=2)C(...turn(x,120,m%6?103:106,theta(m)),m%6?1.5:2.6,dim);
        post(x,120,ink,5);
        const parts=[["0",dim,36-i],["A",blue,i],["B",gold,i],["A+B",violet,36-i]];
        for(const [k,[name,col,n]]of parts.entries()){
          const y=32+39*k;
          W(273,y,name,col,17);
          R(303,y-6,78,12,steel);
          if(n)R(303,y-6,78*n/36,12,col);
          W(426,y,num(100*n/72,1)+"%",ink,16);
        }
        L(251,174,458,174,steel,2);
        W(352,202,5*i+"°    "+num(rate(i),2)+" s⁻¹",ink,18);
        if(t<1)C(...turn(x,120,63,phi+2*PI*t),3.5,ink);
      },
      grips:()=>[rail(0,list(36,edge),gold)],
      live:([i])=>"A "+r[0].x+" cm   B "+r[1].x+" cm    A+B "+num(100*(36-i)/72,1)+"%    "+num(rate(i))+" s⁻¹",
      judge([i]){
        const e=rate(i)-T,ok=abs(e)<=min(abs(rate(max(0,i-1))-T),abs(rate(min(36,i+1))-T))+1e-8;
        const msg=ok?"重疊越多，另一側空隙就越大。用同樣多的材料，接縫位置仍會改變平均訊號。":
          e>0?"總訊號太強。重疊的另一側留下了同樣大的空隙，沒有任何衰減。":"總訊號太弱。兩片幾乎接好時，空隙會變少。";
        return {ok,note:msg+"  ΔR = "+pm(e,3)+" s⁻¹"};
      }
    };
  });

  register("cathode-ray-em","疊出兩張底片的交點","取得兩張不同半徑的底片，將它們相向疊放。兩座射口相距 7 cm，都從底線垂直向上發射，左邊往右彎、右邊往左彎。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]);
    if(!r)return {need:"再換一張設定卡，要讀到不同的半徑。電壓加為四倍、磁場加倍時，兩個改變正好相抵。"};
    const [a,b]=r.map(s=>s.ys[0]),u=i=>.4+.1*i,v=j=>.5+.1*j;
    const mark=(i,j)=>[100+40*u(i),200-40*v(j)];
    const trial=(i,j,k)=>{const x=k?7-u(i):u(i);return (x*x+v(j)**2)/(2*x);};
    const errors=(i,j)=>[hypot(u(i)-a,v(j))-a,hypot(u(i)+b-7,v(j))-b];
    return {
      keys:r.map(s=>s.k),
      ask:"把白針移到兩張軌道應該交會的位置。底片會試畫經過針尖的圓弧。讓藍、金兩條都對準各自實測的圓，每格 0.1 cm。",
      hint:"每個圓心都在底線上，從射口向內量一個半徑。針尖到圓心也應等於這個半徑，兩邊各容許半條方格對角線的差距。",
      axes:[axis("距左射口的水平距離",62,31,i=>num(u(i))+" cm"),axis("底片高度",25,25,j=>num(v(j))+" cm")],
      draw([i,j],t){
        for(let n=0;n<=7;n++)L(100+40*n,46,100+40*n,200,steel,1.3);
        for(let n=0;n<=3;n++)L(100,200-40*n,380,200-40*n,steel,1.3);
        L(100,200,380,200,dim,1.6);stops(100,200,380,200,70,10,7);
        const [x,y]=mark(i,j);
        for(let k=0;k<2;k++){
          const p=k?380:100,n=k?-1:1,h=trial(i,j,k),c=k?gold:blue;
          const angle=2*atan2(k?7-u(i):u(i),v(j));
          const at=z=>[p+n*40*h*(1-cos(angle*z)),200-40*h*sin(angle*z)];
          P(curve(48,at),c,3);
          C(...at(t),4,ink);R(p-9,204,18,20,steel,c,2);
          const center=p+n*40*r[k].ys[0];
          post(center,200,c,4);L(center,200,x,y,c,1.5,true);
          W(p,17,"d = "+num(hypot(x-center,200-y)/40,3)+" cm",c,16);
        }
        L(x,y,x,200,dim,1.3,true);
        W(240,222,"7 cm",ink,17);
      },
      grips:([i,j])=>[handle([0,1],...mark(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/4,62),snap(j-(p[1]-f[1])/4,25)],ink)],
      live:([i,j])=>"("+num(u(i))+", "+num(v(j))+") cm    d₁ / d₂ = "+num(a+errors(i,j)[0],3)+" / "+num(b+errors(i,j)[1],3)+" cm",
      judge([i,j]){
        const [l,r]=errors(i,j),d=.05*sqrt(2),ok=max(abs(l),abs(r))<=d+1e-8;
        const msg=ok?"兩個射口不同，兩個圓心也不同。底片上的交點同時滿足兩條半徑，不代表電子同時到達。":
          abs(l)>d?"先看藍色虛線。針到左側圓心的距離要等於第一筆半徑。":"右側也要符合，金色虛線從右邊的圓心量起。";
        return {ok,note:msg+"  Δr = "+pm(l,3)+" / "+pm(r,3)+" cm"};
      }
    };
  });

  register("spectroscopy","把直接放光送到同一個孔","找兩筆可接成連續下降的躍遷。長波用間距 1200 nm 的光柵看第一級。同一原子若改為一次跳到底，假設允許放光，要換成多密的光柵？",c=>{
    const levels=[[-1,-3],[-3,-6.1],[-.5,-2],[-1.2,-3.7],[-2,-6]];
    const follows=(a,b)=>levels[a.i][1]===levels[b.i][0];
    const r=pair(c.rows,(a,b)=>follows(a,b)||follows(b,a));
    if(!r)return {need:"第一筆的終點要能接上另一筆的起點，兩筆量測的先後不限。"};
    if(!follows(...r))r.reverse();
    const [a,b]=r.map(s=>s.ys[0]),direct=1/(1/a+1/b),m=c.variant+1,s=max(a,b)/1200;
    const pitch=i=>225+25*i,lambda=i=>s*pitch(i)/m;
    const tooth=i=>[42+.268*pitch(i),201];
    return {
      keys:r.map(s=>s.k),
      ask:"拉下方光柵最右側的齒。圓孔固定收長波的第一級，要讓一次跳到底的光在右圖指定的 m 級也朝同一方向出來。取最近的 25 nm 刻度。",
      hint:"兩次放光相加的是能量，用 1240 除以波長得 eV。正入射時，m × 波長 ÷ 格距等於繞射角的正弦，換光柵後這個比值要保留。",
      axes:[axis("光柵間距",49,39,i=>pitch(i)+" nm")],
      draw([i],t){
        const [x,y]=tooth(i),dx=86*s,dy=86*sqrt(1-s*s);
        for(const k of [0,1]){
          const h=64+224*k,col=k?gold:blue;
          L(h,19,h,146,dim,1.5,true);A(h,140,h,101,ink,2.5);
          const d=k?pitch(i):1200;
          for(let n=-3;n<=3;n++)L(h+n*d/114,91,h+n*d/114,102,col,2.3);
          A(h,96,h+dx,96-dy,col,3);post(h+dx,96-dy,col,5);
          C(h+dx*t,96-dy*t,3,ink);
          W(h+100,98,"m = "+(k?m:1),col,18);W(h+100,127,(k?num(lambda(i),1):max(a,b))+" nm",col,17);
        }
        L(240,19,240,149,steel,2);
        R(25,167,430,60,bg,steel,5);
        for(let n=0;n<=10;n++)L(42+n*(x-42)/10,177,42+n*(x-42)/10,218,gold,2.6);
        L(42,201,x,201,gold,1.3,true);
        W(240,155,pitch(i)+" nm",gold,16);
      },
      grips:()=>[rail(0,list(49,tooth),gold)],
      live:([i])=>"m = "+m+"   d = "+pitch(i)+" nm   λ = "+num(lambda(i),2)+" nm",
      judge([i]){
        const e=lambda(i)-direct,ok=abs(e)<=12.5*s/m+1e-8;
        const msg=ok?"直接躍遷的光子能量是兩次之和，波長比兩條紀錄都短。換合適的格距就能共用接收方向。":
          e>0?"這組格距仍在接收太長的波，對應的光子能量還不夠。":"這個開口對應的波長太短。級次越高，保持方向所需的格距越大。";
        return {ok,note:msg+"  m = "+m+"  λ = "+num(lambda(i))+" nm"};
      }
    };
  });

  register("solar-cell","把整排面板送到兩校","兩個校區都至少有 3 小時等效滿照，時數不同。各量一筆電量，要把四排不能拆開的同款面板分給兩校。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.z,b.z)>=3&&a.z!==b.z);
    if(!r)return {need:"在至少 3 小時的不同日照條件各量一次。面板片數可以不同。"};
    const E=r.map(s=>s.ys[0]/s.x),need=c.target/2;
    const x=i=>94+i*146,y=j=>47+j*48;
    const tally=a=>{
      const n=[0,0,0];for(const [k,q]of a.entries())n[q]+=1<<k;
      const A=n[0]*E[0],B=n[2]*E[1];
      return {A,B,total:n[0]+n[2],enough:min(A,B)+1e-9>=need};
    };
    let few=Infinity;
    for(let s=0;s<81;s++){
      const f=tally(list(3,i=>Math.floor(s/3**i)%3));if(f.enough)few=min(few,f.total);
    }
    const demand=num(need)+" kWh";
    return {
      keys:r.map(s=>s.k),
      ask:"拖動每排面板到左校、右校或中間倉庫。兩校各自每天至少要供應下列電量，用掉的總片數越少越好。"+" "+demand,
      hint:"把每次量到的電量除以面板片數，分別估計每所學校需要幾片。整排一起搬，留在倉庫的不供電。",
      axes:[1,2,4,8].map(n=>choice(n+" "+ "片排架",["左校","倉庫","右校"],1)),
      draw(a,t){
        const f=tally(a);
        W(94,18,"A "+r[0].z+" h",blue,17);W(240,18,"倉庫",dim,19);W(386,18,"B "+r[1].z+" h",gold,17);
        for(let k=0;k<4;k++){
          const u=x(a[k]),v=y(k),count=1<<k,w=12*count,col=[blue,dim,gold][a[k]];
          L(75,v,405,v,steel,1.5,true);
          for(let j=0;j<3;j++)C(x(j)+54,v,4,steel,dim,1);
          R(u-55,v-15,109,30,bg,col,3);
          for(let h=0;h<count;h++){
            const z=u-w/2+12*h;
            R(z,v-11,10,22,"#203e5b",col,1);
            L(z,v,z+10,v,col,1);
            if(a[k]!==1)L(z,v-10+20*t,z+10,v-10+20*t,ink,1.2);
          }
          W(26,v,count,ink,17);
        }
        W(94,220,num(f.A)+" kWh",blue,17);W(240,220,"× "+f.total,ink,17);W(386,220,num(f.B)+" kWh",gold,17);
      },
      grips:()=>list(3,k=>rail(k,list(2,j=>[x(j)+54,y(k)]),mint)),
      live:a=>{const f=tally(a);return "A "+num(f.A)+" kWh   B "+num(f.B)+" kWh    N = "+f.total;},
      judge(a){
        const f=tally(a),ok=f.enough&&f.total===few;
        const msg=ok?"兩校的日照不同，整排面板的去處會改變每校一天能拿到的電量。這次沒有多用面板。":
          f.A<need-1e-9?"左校還不夠。看第一筆每片每日能供幾度電。":
          f.B<need-1e-9?"右校還不夠。兩校各自達標，不能合併計算。":"兩校都夠了，換一組整排分配還可以少用面板。";
        return {ok,note:msg+"  A "+num(f.A)+" kWh   B "+num(f.B)+" kWh"};
      }
    };
  });

  register("geiger-statistics","兩次計數該各信幾成","為同一穩定訊號挑兩段長度不同的獨立計數，較長的至少是另一段的兩倍。要把兩個每秒速率合成一個更穩的估計。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)>=2*min(a.x,b.x));
    if(!r)return {need:"量一段較短的時間，再量至少兩倍長的另一段。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>s.ys[0]);
    const w=i=>i/32,sigma=i=>hypot(a*w(i),b*(1-w(i))),pct=v=>num(v*100,3)+"%";
    const point=i=>[40+180*w(i),207-180*b*(1-w(i))/a];
    return {
      keys:r.map(s=>s.k),
      ask:"沿白線移動接點，分配兩次速率的權重。兩段彼此獨立，藍、金兩項誤差像直角邊一樣合成。讓綠線在所有刻度中最短。",
      hint:"每條直角邊都等於一筆相對標準差乘它的權重。綠線接近垂直於白線時最短。長時間那筆比較穩，應分到較大權重。",
      axes:[axis("短時計數的權重",32,32,i=>pct(w(i)))],
      draw([i],t){
        const [x,y]=point(i);
        L(40,27,40,207,dim,1.5);L(40,207,226,207,dim,1.5);
        L(...point(0),...point(32),ink,2);
        for(let n=0;n<=32;n++)C(...point(n),n%4?1.25:2.7,ink);
        L(40,207,x,207,blue,5);L(x,207,x,y,gold,4);L(40,207,x,y,mint,3);
        const h=hypot(x-40,207-y);
        P(arc(40,207,h,-PI/2,-PI/2+t*PI/2),mint,1.2);
        post(40,207,mint,4);
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,z=42+65*k;
          W(355,z,s.x+" s   "+s.ys[0]+"%",col,17);
          W(355,z+25,"× "+pct(k?1-w(i):w(i)),col,17);
        }
        L(272,157,439,157,dim,1.5);
        W(355,192,"σ/μ = "+num(sigma(i),3)+"%",mint,18);
      },
      grips:()=>[rail(0,list(32,point),ink)],
      live:([i])=>"w("+r[0].x+" s) = "+pct(w(i))+"    w("+r[1].x+" s) = "+pct(1-w(i))+"    σ/μ = "+num(sigma(i),4)+"%",
      judge([i]){
        const v=sigma(i),ok=v<=min(sigma(max(0,i-1)),sigma(min(32,i+1)))+1e-9;
        const msg=ok?"長段計數的相對波動小。按各段時間占總時間的比例合併，等同把所有事件一起算。":
          sigma(min(i+1,32))<v?"短段的權重太小了。獨立的短段也能提供資訊。":"短段的權重過大。兩段的平均速率相同，估計的不確定度卻不同。";
        return {ok,note:msg+"  σ/μ = "+num(v,4)+"%"};
      }
    };
  });

  register("atom-structure","一顆電子要交給誰","找兩種不同元素的紀錄，淨電荷相差至少 3 個單位。在電荷模型中保留兩筆原子，加上一個電子儲槽，三處合計 28 顆電子。只算電荷，不判斷離子穩定性。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x&&abs(a.ys[0]-b.ys[0])>=3);
    if(!r)return {need:"試比較氧和鎂。先讓兩者電子數相同，看看電荷能相差多少。"};
    const name=r.map(s=>["O","Na","Mg"][s.i]),goal=c.target;
    const ports=[[101,104],[379,104],[240,165]],count=([i,j])=>[i+6,j+6,16-i-j];
    const charge=([i,j])=>[r[0].x-i-6,r[1].x-j-6];
    function dock(k){
      const positions=ports.filter((_,n)=>n!==k);
      const place=handle(k===0?[0,1]:[1,0],...ports[k],(a,[x,y],f)=>{
        const dest=ports.findIndex(([u,v])=>hypot(x-f[0]+ports[k][0]-u,y-f[1]+ports[k][1]-v)<=39);
        if(dest<0||dest===k)return a;
        const n=count(a);
        if(n[k]<=(k===2?0:6)||n[dest]>=(dest===2?16:14))return a;
        n[k]--;n[dest]++;
        return [n[0]-6,n[1]-6];
      },[blue,gold,mint][k],{name:k<2?name[k]+" e⁻":"儲槽電子"});
      return {...place,targets:positions};
    }
    return {
      keys:r.map(s=>s.k),
      ask:"從任一圓環把一顆電子拖到另一環，也可以依序點兩環。兩個原子都要達到圖上的電荷值。每個原子可保有 6 至 14 顆電子，微調時由儲槽收付。"+"  Q/e = "+pm(goal),
      hint:"多一顆電子就少一單位正電荷，質子數不動。若一個原子要減少電子，另一個剛好要增加，可以直接互相移交。",
      axes:r.map((s,k)=>axis(name[k]+" e⁻",8,s.z-6,n=>String(n+6))),
      draw(a,t){
        const n=count(a),q=charge(a);
        P(ports,dim,2,"none",true);
        W(240,27,"Q/e = "+pm(goal),ink,17);
        for(const k of [0,1,2]){
          const [x,y]=ports[k],col=[blue,gold,mint][k],m=k<2?7:8;
          if(k===2)W(240,137,"e⁻ × "+n[2],col,16);
          else{
            W(x,22,name[k]+" · Z = "+r[k].x,col,17);
            W(x,156,"e⁻ × "+n[k],ink,17);
            W(x,184,"Q/e = "+pm(q[k]),col,17);
          }
          const top=k<2?49:198;
          for(let p=0;p<m*2;p++){
            const u=x+16*((p%m)-(m-1)/2),v=top+18*Math.floor(p/m);
            C(u,v,5.5,p<n[k]?col:bg,p<n[k]?col:steel,1.6);
            if(p<n[k])L(u-2.6,v,u+2.6,v,bg,1.8);
          }
          C(x,y,15,bg,col,1.5);
          if(t<1)C(x,y,18+5*t,"none",col,1.3);
        }
      },
      grips:()=>[dock(0),dock(1),dock(2)],
      live:a=>{const [A,B,D]=count(a),[x,y]=charge(a);return name[0]+" "+pm(x)+" e   "+name[1]+" "+pm(y)+" e    e⁻  "+A+" + "+B+" + "+D+" = 28";},
      judge(a){
        const [x,y]=charge(a),ok=x===goal&&y===goal;
        const msg=ok?"兩端淨電荷相同，電子數卻不同。質子數由元素決定，電子只在三處之間移動。":
          x>goal||y>goal?"有原子的電荷太正。把電子交給它，電荷會少一單位。":"有原子拿到太多電子，取走一顆會增加一單位正電荷。";
        return {ok,note:msg+"  "+name[0]+" "+pm(x)+" e   "+name[1]+" "+pm(y)+" e"};
      }
    };
  });

  register("bohr-hydrogen","讓氫光在兩軸駐波","量兩條氫譜線，把較低能的光放在橫向的兩面鏡子間，另一條放在縱向。每邊最多放 10 個半波。試找能組出指定長寬比的兩條譜線。",c=>{
    const aspect=c.variant===2?2:1,grow=c.variant===1;
    const close=(a,b)=>abs(a/b/aspect-1)<=.002;
    const fits=(p,q)=>{
      const a=min(p.ys[0],q.ys[0]),b=max(p.ys[0],q.ys[0]);
      for(let i=1;i<=10;i++)for(let j=1;j<=10;j++)if(close(i/a,j/b))return true;
      return false;
    };
    const r=pair(c.rows,fits);
    if(!r)return {need:"先試以第 3 層為起點或終點的兩次躍遷。能量比若接近兩個小整數的比值，光波較容易排滿鏡框。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r.map(s=>620/s.ys[0]),x=i=>(i+1)*a,y=j=>(j+1)*b;
    const wide=b/a<.23,step=wide?40:18;
    const end=(i,j)=>[38+(i+1)*step,209-step*(j+1)*b/a];
    let best=grow?0:Infinity;
    for(let i=0;i<10;i++)for(let j=0;j<10;j++)if(close(x(i),y(j)))best=grow?max(best,x(i)):min(best,x(i));
    const shape=aspect===2?"寬是高兩倍的最小長方形":grow?"最大的正方形":"最小的正方形";
    return {
      keys:r.map(s=>s.k),
      ask:"拖右上角，寬和高各只能排整數個半波。寬高比相對誤差不超過 0.2%，用這兩筆光排出"+" "+shape+"。",
      hint:"鏡面是電場的節點。光子能量取 eV，620 除以能量就是半個波長的 nm 數。同樣長度下，能量越高可以放越多個半波。框內按比例畫，框外放大數波。",
      axes:[axis("橫向半波數",9,9,i=>String(i+1)),axis("縱向半波數",9,5,j=>String(j+1))],
      draw([i,j],t){
        const [u,v]=end(i,j),gain=.68+.32*cos(2*PI*t);
        for(let m=0;m<10;m++){
          L(38+step*(m+1),wide?117:29,38+step*(m+1),209,steel,1);
          const y=end(0,m)[1];L(38,y,38+step*10,y,steel,1);
        }
        R(38,v,u-38,209-v,bg,ink,0);L(38,v,u,v,dim,3);L(u,v,u,209,dim,3);
        const y0=(209+v)/2,x0=(38+u)/2;
        P(curve(90,z=>[38+z*(u-38),y0+min(8,(209-v)*.35)*gain*sin(z*(i+1)*PI)]),blue,2.3);
        P(curve(90,z=>[x0+6*gain*sin(z*(j+1)*PI),v+z*(209-v)]),gold,2.3);
        L(38,209,u,209,blue,3);L(38,209,38,v,gold,3);
        for(let k=0;k<2;k++){
          const col=k?gold:blue,h=20+(wide?0:89*k),cx=wide?119+242*k:351,n=k?j+1:i+1;
          W(cx,h,(k?"↕ ":"↔ ")+n+" × "+num(k?b:a,1)+" nm",col,17);
          L(cx-90,h+29,cx+90,h+29,steel,1.6,true);
          for(const x0 of [cx-90,cx+90])L(x0,h+16,x0,h+42,dim,3);
          P(curve(96,z=>[cx-90+180*z,h+29-10*gain*sin(z*n*PI)]),col,2.5);
          W(cx,h+58,"= "+num(k?y(j):x(i),1)+" nm",ink,17);
        }
        W(wide?240:351,wide?102:211,num(x(i)/y(j),4)+" : 1",mint,19);
      },
      grips:()=>[pad(0,1,grid(9,9,end),mint)],
      live:([i,j])=>"↔ "+num(x(i))+" nm   ↕ "+num(y(j))+" nm    "+num(x(i)/y(j),4)+" : 1",
      judge([i,j]){
        const w=x(i)/y(j),match=close(x(i),y(j)),ok=match&&abs(x(i)-best)<1e-8;
        const msg=ok?"兩組鏡面都落在駐波節點上。高能光的波長較短，因此同長的一段可以放入更多半波。":
          match?"比例已經符合，再確認是否還有另一組整數個半波，也符合指定比例和大小要求。":
          w>aspect?"鏡框相對太寬。橫向的每個半波比縱向長。":"鏡框相對太窄。比較兩邊的實際 nm 數，不要只數半波。";
        return {ok,note:msg+"  "+num(w,4)+" : 1"};
      }
    };
  });

  register("matter-wave","兩張有條紋的照片疊成一片灰","量到不同電子波長卻有相同條紋間距的兩筆。把兩張獨立的數位照片疊在一起，各自的亮度呈正弦起伏，平均值和反差相同。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[1]!==b.ys[1]&&a.ys[0]===b.ys[0]);
    if(!r)return {need:"提高加速電壓後把屏幕移遠。找間距欄讀數相同而波長不同的兩筆。"};
    const D=r[0].ys[0],theta=i=>(i-8)*PI/60,z=j=>(j-15)/20;
    const arm=i=>turn(126,120,98,theta(i)-PI/2);
    const push=(i,j)=>turn(126,120,90*z(j),theta(i));
    const worst=(i,j)=>{
      const gap=2*102*abs(sin(theta(i)/2))/90;
      return sin(PI*min(.5,abs(abs(z(j))-.5)+gap));
    };
    return {
      keys:r.map(s=>s.k),
      ask:"藍線與金線標出亮紋。轉動頂端金環，再沿金色虛線平移第二張照片。右側三條亮度線都要變平，整個圓窗中殘留的反差不超過原本的 12%。",
      hint:"兩張獨立的影像相加的是亮度。要讓第二張的亮紋蓋住第一張的暗紋。只在中心對上還不夠，上下也要對上。",
      axes:[axis("金色底片轉角",16,0,i=>pm(3*(i-8))+"°"),axis("沿法線平移",30,15,j=>pm(D*z(j),5)+" mm")],
      draw([i,j],t){
        const a=theta(i),s=z(j);
        C(126,120,102,bg,dim,2);
        for(const [u,k,col]of [[0,0,blue],[a,s,gold]]){
          for(let n=-2;n<=2;n++){
            const d=90*(n+k);
            if(abs(d)>102)continue;
            const [x,y]=turn(126,120,d,u),r=sqrt(102**2-d**2);
            L(...turn(x,y,-r,u+PI/2),...turn(x,y,r,u+PI/2),col,3.5);
          }
        }
        L(...turn(126,120,-101,a),...turn(126,120,101,a),gold,1.8,true);
        P(arc(126,120,98,-PI/2-PI*8/60,-PI/2+PI*8/60),gold,3);
        for(const [k,y]of [-66,0,66].entries()){
          const h=38+63*k;
          const sample=u=>{
            const x=150*(u-.5);
            return [265+182*u,h-11*(cos(2*PI*x/90)+cos(2*PI*((x*cos(a)+y*sin(a))/90-s)))];
          };
          L(265,h,447,h,dim,1.4,true);P(curve(76,sample),mint,2.6);C(...sample(t),3,mint);
        }
        W(355,211,"Δx = "+D+" mm",ink,17);
      },
      grips:([i])=>[rail(0,list(16,arm),gold),rail(1,list(30,j=>push(i,j)),ink)],
      live:([i,j])=>"θ = "+pm((i-8)*3)+"°   δ = "+pm(D*z(j),5)+" mm    Cₘₐₓ = "+num(100*worst(i,j),1)+"%",
      judge([i,j]){
        const c=worst(i,j),ok=c<=.12+1e-9;
        const msg=ok?"兩張照片的亮暗互補，疊圖看不出條紋。單張照片裡的電子干涉依然存在，兩束電子的波長仍不同。":
          i!==8?"上、下兩排的亮暗沒有一起抵銷，先把亮紋方向轉成平行。":"方向已平行。把亮紋移到另一組亮紋的正中間，向左、向右都可以。";
        return {ok,note:msg+"  Cₘₐₓ = "+num(100*c,1)+"%"};
      }
    };
  });

  register("x-ray-tube","補回中間那張底片","在模擬光譜儀量兩個管壓，較大的至少是另一個的 1.5 倍。一張缺了管壓的底片，截止讀數恰好落在這兩張正中間。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)>=1.5*min(a.x,b.x));
    if(!r)return {need:"選兩個管壓，電壓比至少 1.5，讓兩條截止線分開。"};
    const possible=c.zs.filter(k=>r.every(q=>abs(q.ys[0]-1240/q.x-k)<.005));
    if(possible.length!==1)return {need:"再找相距較遠的一對，兩筆讀數要能支持同一個零點。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,d=possible[0],mid=(a.ys[0]+b.ys[0])/2,D=(b.x-a.x)/30;
    const X=z=>245+354*(z-mid)/(a.ys[0]-b.ys[0]+20),V=j=>a.x+D*j;
    const read=(i,j)=>1240/V(j)+i-5,pt=(i,j)=>[X(read(i,j)),158-4*j];
    return {
      keys:[a.k,b.k],
      ask:"用下方金色滑座重現儀器的加性零偏，讓曲線穿過兩個藍點。再沿曲線移動白點，預測截止讀數在虛線上的管壓。取最近的管壓格。",
      hint:"縱軸是管壓，橫軸是波長表。把 1240 除以管壓的 kV 數再加零偏，才得到表頭的 pm 數。表頭中點不一定對應兩個管壓的平均。",
      axes:[axis("加性零偏",10,10,i=>pm(i-5)+" pm"),axis("中間底片管壓",30,30,j=>num(V(j),3)+" kV")],
      draw([i,j],t){
        const [x,y]=pt(i,j);
        L(45,159,453,159,dim,1.7);L(45,159,45,34,dim,1.7);L(245,29,245,159,ink,1.7,true);
        for(let k=0;k<=30;k+=5)L(45,158-4*k,453,158-4*k,steel,1);
        W(31,18,"kV",dim,16);W(447,178,"pm",dim,16);
        P(curve(72,u=>pt(i,30*u)),gold,3);
        for(let k=0;k<=30;k++)C(...pt(i,k),k%5?1.4:2.5,gold);
        post(X(a.ys[0]),158,blue,7);post(X(b.ys[0]),38,blue,7);
        L(x,159,x,y,mint,1.6,true);C(...pt(i,j*t),4,mint);
        W(227,17,num(V(j),3)+" kV · "+num(read(i,j),2)+" pm",ink,16);
        L(25,191,453,191,steel,1.6);
        W(132,213,"Δλ = "+pm(i-5)+" pm",gold,19);
        L(285,211,445,211,gold,3);stops(285,211,445,211,10,5,8);
      },
      grips:([i])=>[rail(0,line(10,285,211,445,211),gold),rail(1,list(30,j=>pt(i,j)),ink)],
      live:([i,j])=>"Δλ = "+pm(i-5)+" pm    V = "+num(V(j),3)+" kV    λ = "+num(read(i,j),3)+" pm",
      judge([i,j]){
        const matched=i-5===d,ok=matched&&abs(V(j)-1240/(mid-d))<=D/2+1e-9;
        const msg=ok?"同一個零偏能解釋兩張底片。截止線在正中央，管壓卻偏向較低的一端，因為真實波長和管壓成反比。":
          !matched?"曲線無法同時通過兩個藍點。兩筆表頭數各減去理論短波端，應該留下同一個帶符號差值。":
          read(i,j)>mid?"表頭的波長太長。沿曲線往較高管壓移動。":"表頭的波長太短。沿曲線往較低管壓移動。";
        return {ok,note:msg+"  "+num(V(j),3)+" kV   "+num(read(i,j))+" pm"};
      }
    };
  });

  register("mass-energy","能量換位置，箱子呢？","選兩種儲能卡。改做思想實驗，兩份能量本來都在密閉箱內，沿兩條正交路線轉送。箱子含全部能量總質量 1 kg，無外力、無轉動，前後都靜止。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"另選一張不同單位或功率的儲能卡，讀出相當的質量。"};
    const [dx,dy]=[[1,1],[-1,.5],[.5,-1]][c.variant];
    const tx=-dx*r[0].ys[0],ty=-dy*r[1].ys[0],v=i=>5*(i-23),label=i=>pm(v(i))+" fm";
    const pt=(i,j)=>[351+.84*v(i),120-.84*v(j)];
    return {
      keys:r.map(s=>s.k),
      ask:"藍色是第一筆、金色是第二筆，箭頭標示能量相對箱子的移動。拖右圖的箱框中心，標出箱體的微小平移，右和上為正。每軸取最近的 5 fm。",
      hint:"總能量守恆，所以總質量不變，系統質心也要留在原地。1 pg 的能量等效質量在箱內移 1 m，須由 1 kg 的整體反向挪 1 fm。",
      axes:[axis("箱體向右位移",46,23,label),axis("箱體向上位移",46,23,label)],
      draw([i,j],t){
        const [x,y]=pt(i,j),h=351+(x-351)*t,k=120+(y-120)*t;
        card(23,33,174,174);
        const u=73*dx,v=73*dy;
        A(110-u,120,110+u,120,blue,4);A(110,120+v,110,120-v,gold,4);
        C(110+u*(2*t-1),120,5,blue);C(110,120-v*(2*t-1),5,gold);
        W(110,17,"x  "+pm(dx)+" m",blue,16);
        W(110,223,"y  "+pm(dy)+" m",gold,16);
        for(let n=-4;n<=4;n++){
          const X=351+n*21,Y=120+n*21;
          L(249,Y,453,Y,n?steel:dim,1.5);L(X,18,X,222,n?steel:dim,1.5);
        }
        L(351,120,h,k,mint,2,true);
        R(h-14,k-14,28,28,bg,mint,3);
        post(351,120,ink,4);
        L(220,22,220,218,steel,2);
        W(468,120,"x",ink,16);W(236,22,"y",ink,16);
      },
      grips:([i,j])=>[handle([0,1],...pt(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/4.2,46),snap(j-(p[1]-f[1])/4.2,46)],mint)],
      live:([i,j])=>"Δx = "+label(i)+"    Δy = "+label(j)+"    ΔM = 0 kg",
      judge([i,j]){
        const x=abs(v(i)-tx)<=2.500001,y=abs(v(j)-ty)<=2.500001,ok=x&&y;
        const msg=ok?"箱子沒有對外交換能量，總質量不變。但內部能量有位移，箱體要向另一邊補償，整體質心才不動。":
          !x?"先看第一筆。藍色能量的等效質量乘水平距離，箱體必須反向補回。":"再看第二筆。箱子上下的位移要和金色箭頭反向，還要算入轉送距離。";
        return {ok,note:msg+"  Δx = "+label(i)+"   Δy = "+label(j)};
      }
    };
  });

  register("nuclear-chain-reaction","兩條接力線與一座橋","在純數學分枝模型量兩筆，一筆五代後少於 100，另一筆多於 200。讓最初 100 個事件分走這兩條路，中途只合流一次。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])<100&&max(a.ys[0],b.ys[0])>200);
    if(!r)return {need:"先量一筆預期會減少的接力，再量一筆五代後增加到超過 200 的接力。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r.map(s=>s.ys[0]/100),weight=i=>i/20;
    const mult=(i,h)=>weight(i)*a**(h/5)+(1-weight(i))*b**(h/5);
    const end=(i,j)=>100*mult(i,j+1)*mult(i,4-j),err=(i,j)=>abs(end(i,j)-100);
    const best=min(...list(20,i=>min(...list(3,j=>err(i,j)))));
    const X=n=>109+66*n,split=i=>[39,53+6.7*i];
    return {
      keys:r.map(s=>s.k),
      ask:"拉左側分流板調藍路占比。把橋拖到第 1 至 4 代之一，兩路在這裡合起來，再按原比例分一次。找第五代預期總數最接近 100 的組合。",
      hint:"藍路會減少，金路會增加。若一直不合流，金路的占比會越來越大。改放橋的位置，比較重新分配後這個差異還會放大幾代。",
      axes:[axis("藍路占比",20,20,i=>5*i+"%"),axis("匯流世代",3,0,j=>String(j+1))],
      draw([i,j],t){
        const m=j+1,mid=100*mult(i,m),w=weight(i);
        R(29,53,20,134,steel,dim,3);
        if(i)R(29,53,20,134*w,blue,blue,2);
        if(i<20)R(29,53+134*w,20,134*(1-w),gold,gold,2);
        W(46,26,5*i+"%",blue,17);
        W(46,214,(100-5*i)+"%",gold,17);
        for(let n=0;n<=5;n++){
          const x=X(n);
          W(x,21,n,dim,17);
          L(x,49,x,178,steel,1.5,true);
          if(n>0&&n<5)C(x,117,6,bg,dim,1.5);
        }
        for(const [start,finish,total]of [[0,m,100],[m,5,mid]]){
          for(const [k,rate]of [a,b].entries()){
            const col=k?gold:blue,h=k?165:69,frac=k?1-w:w;
            const value=n=>total*frac*rate**((n-start)/5);
            for(let n=start;n<finish;n++){
              const x=X(n),u=X(n+1),y=n===start?117:h,v=n+1===finish?117:h;
              const path=[[x,y],[x+19,h],[u-19,h],[u,v]];
              P(path,frac?col:steel,1.5+value(n)/21);
              C(x+19,h,2.5+value(n)/32,frac?col:steel);
              if(frac&&5*t>=n&&5*t<n+1)C(x+19+(5*t-n)*28,h,4.5,ink);
            }
          }
        }
        for(const n of [0,m,5])post(X(n),117,n===5?ink:mint,7);
        W(X(0),212,100,ink,17);
        W(X(m),193,num(mid,1),mint,17);
        W(438,215,num(end(i,j),1),ink,18);
      },
      grips:()=>[rail(0,list(20,split),blue),rail(1,list(3,j=>[X(j+1),117]),mint)],
      live:([i,j])=>"A "+5*i+"%    B "+(100-5*i)+"%   E(N"+(j+1)+") = "+num(100*mult(i,j+1),2)+"    E(N5) = "+num(end(i,j),2),
      judge([i,j]){
        const ok=err(i,j)<=best+1e-9;
        const msg=ok?"兩段倍率相乘，交換兩段的長短也能得到同樣結果。這是很多次模擬的平均，不是某一次必然的事件數。":
          err(i,j)>min(...list(3,k=>err(i,k)))+1e-8?"先保留分配比例，試著挪橋。增加的一路在較長的區段裡會累積更多。":
          end(i,j)>100?"預期總數偏高。多分一些給會減少的藍路，再比較橋的位置。":"預期總數偏低。金路分到的比例不足，再換橋的位置一起檢查。";
        return {ok,note:msg+"  E(N5) = "+num(end(i,j),3)};
      }
    };
  });
})(window.ProbeLab);
