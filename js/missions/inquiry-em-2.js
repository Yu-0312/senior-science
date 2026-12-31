/* Evidence from the student's electrical and atomic measurements. */
(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,sin,cos,abs,min,max,sign,sqrt,round,hypot,atan2,exp,log}=Math;
  const {num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops}=kit.inquiryEM;

  register("wire-resistivity","替抽線模配收線輪","量兩捲同溫銅線，電阻比至少 1.2。把低阻那捲均勻拉細，溫度、電阻率和總體積都不變。哪個模孔最能做出與另一捲等阻的線？",
  c=>{
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])>=1.2*min(a.ys[0],b.ys[0]));
    if(!r)return {need:"要有兩筆整捲電阻，較大的是較小的 1.2 倍以上。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r,d=[.2,.5,.3,.8][a.i],feed=[.4,.5,.6][c.variant];
    const u=i=>1-i*.025,k=i=>1/u(i)**2,Rout=i=>a.ys[0]*k(i)**2;
    const gap=i=>abs(Rout(i)-b.ys[0]),best=min(...list(15,gap));
    const speed=j=>feed+.025*j,rate=j=>num(speed(j),3)+" m/s";
    const holes=list(15,i=>[41+(i%4)*47,48+Math.floor(i/4)*46]);
    const wheel=arc(348,118,89,.8*PI,2.2*PI,40);
    return {
      keys:[a.k,b.k],
      ask:"移動銅線頭到左邊的模孔。孔徑逐排由大到小，取整捲電阻最接近另一捲的孔。再轉收線輪，讓每秒出料的銅體積最接近進料。",
      hint:"孔徑比是 u，截面積比就是 u²。保持體積，長度和出線速率都要變成原來的 1/u²。電阻還要再除以一次截面積比。",
      axes:[axis("抽線孔徑",15,0,i=>num(d*u(i),5)+" mm"),axis("收線速率",40,26,rate)],
      draw([i,j],t){
        const [x,y]=holes[i],c="#aa6139";
        card(16,22,192,187);
        for(const [p,[h,v]]of holes.entries()){
          C(h,v,17,steel,dim,1.6);C(h,v,14*u(p),bg,p===i?gold:ink,1.5);
        }
        L(x,y,222,y,c,8*u(i));L(222,y,222,47,c,8*u(i));L(222,47,348,47,c,8*u(i));
        post(222,y,gold,4);post(222,47,gold,4);
        P(wheel,steel,9);for(let z=0;z<=40;z+=5)C(...wheel[z],3,dim);
        C(348,118,72,"#553324",gold,2);
        for(let n=0;n<4;n++)C(348,118,71-n*4*u(i),"none",c,2);
        const angle=2*PI*t*speed(j);
        for(let n=0;n<12;n++){
          const z=angle+n*PI/6;L(...turn(348,118,48,z),...turn(348,118,69,z),n===0?ink:gold,2);
        }
        C(348,118,51,bg,dim,1.5);
        W(348,102,"→ "+feed,ink,16);W(348,124,num(speed(j),3)+" →",mint,17);W(348,147,"m/s",dim,15);
        W(113,224,num(d*u(i),5)+" mm",gold,16);W(348,217,"u = "+num(u(i),3),ink,17);
      },
      grips:()=>[rail(0,holes,gold),rail(1,wheel,mint)],
      live:([i,j])=>"d = "+num(d*u(i),5)+" mm   u = "+num(u(i),3)+"   "+feed+" → "+rate(j)+"    L/L₀ = "+num(k(i),3),
      judge([i,j]){
        const fit=gap(i)<=best+1e-9,e=speed(j)*u(i)**2-feed,ok=fit&&abs(speed(j)-feed*k(i))<=.01250001;
        const msg=ok?"整捲電阻已最接近。模孔變小，細線必須走得快些，每秒通過的銅才一樣多。":
          !fit?Rout(i)<b.ys[0]?"孔徑還太大。線變細也會拉長，兩個因素一起提高電阻。":"孔徑太小，整捲電阻增加過多。":
          e<0?"孔徑合適，但收線太慢，每秒流出的體積不夠。":"孔徑合適，但收線太快。要比較的是截面積乘速率。";
        return {ok,note:msg+"  R = "+num(Rout(i),1)+" mΩ    ΔQ/Q = "+pm(e/feed*100,2)+"%"};
      }
    };
  });

  register("resistance-vs-temperature","探頭的斜率和彎曲","在 25 °C 兩側量到相同溫差的冷熱讀數。記錄架中央的基準是 1 kΩ，試著分開升溫與降溫的效果。",c=>{
    const r=pair(c.rows,(a,b)=>a.x+b.x===50);
    if(!r)return {need:"冷浴比 25 °C 低幾度，熱浴就高幾度。兩端各取一筆。"};
    r.sort((a,b)=>a.x-b.x);
    const [u,v]=r.map(s=>s.ys[0]),span=max(abs(u-1),abs(v-1));
    const step=span>.5?.04:span>.1?.02:span>.04?.004:.002;
    const mean=i=>1+(i-2)*step,tilt=j=>(j-17)*step;
    const pairAt=([i,j])=>[mean(i)-tilt(j),mean(i)+tilt(j)];
    const Y=q=>126-3.8*(q-1)/step;
    const label=q=>num(q,3)+" kΩ";
    return {
      keys:r.map(s=>s.k),
      ask:"拉金色支點讓兩端一起升降，拉右端讓兩端反向改變。架子兩端要吻合冷、熱兩筆，灰點固定在 25 °C 的讀數。",
      hint:"兩端平均值決定支點高度。熱端減冷端的一半差決定傾斜量。若支點不在灰點上，三點就不在同一條直線上。",
      axes:[axis("兩端平均",8,7,i=>label(mean(i))),axis("熱端相對平均",34,17,j=>pm(tilt(j),3)+" kΩ")],
      draw(a,t){
        const [q,h]=pairAt(a),m=mean(a[0]),x=[100,380];
        for(let k=-20;k<=22;k+=2){
          const y=Y(1+k*step);
          L(67,y,425,y,k?steel:dim,k?1:2);
        }
        for(const [i,z]of [q,h].entries()){
          const col=i?red:blue,n=x[i];
          L(n,32,n,211,dim,1.5,true);
          post(n,Y(r[i].ys[0]),col,5);
          W(n,18,label(r[i].ys[0]),col,17);
          W(n,220,r[i].x+" °C",col,17);
          L(n,Y(z),n,Y(z)+(Y(r[i].ys[0])-Y(z))*t,col,3);
        }
        L(240,Y(m),240,Y(1),gold,4);post(240,Y(1),ink,6);
        P([[100,Y(q)],[240,Y(1)],[380,Y(h)]],dim,2);
        L(100,Y(q),380,Y(h),gold,3);
        C(100,Y(q),5,blue,bg);
        W(240,46,"1 kΩ",ink,18);W(240,220,"25 °C",ink,17);
      },
      grips:([i,j])=>[rail(0,list(8,k=>[240,Y(mean(k))]),gold),rail(1,list(34,k=>[380,Y(mean(i)+tilt(k))]),red)],
      live:a=>"R₁ "+label(pairAt(a)[0])+"    R₂ "+label(pairAt(a)[1])+"    ΔR "+pm(2*tilt(a[1]),3)+" kΩ",
      judge([i,j]){
        const offset=mean(i)-(u+v)/2,slope=tilt(j)-(v-u)/2;
        const a=abs(offset)<=step*.50001,b=abs(slope)<=step*.50001,ok=a&&b;
        const msg=ok?(abs(1-(u+v)/2)>step/2?"三點無法用直線貫穿，這支探頭在冷側的阻值變化更強。":
          u===v?"三點都在同一高度，這是定值件。":"三點沿直線上升。等量升溫和降溫對電阻的影響大小相同。"):
          !a?"先讓金色支點落在兩筆電阻的平均值。":"支點高度對了，再看熱端比冷端高還是低、相差多少。";
        return {ok,note:msg+"  ΔR = "+pm(2*tilt(j),3)+" kΩ"};
      }
    };
  });

  register("equipotential-mapping","整條線都能回收電荷嗎","在導電紙上量兩個不同電位。第一點送出 +1 μC，第二點送出 +3 μC。把一根絕緣細線拉直作為目的地，忽略試探電荷彼此的作用。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]);
    if(!r)return {need:"取兩個讀數不同的測點，才有機會讓兩次的功一正一負。"};
    const xy=[[1,1],[3,1],[2,3],[5,2],[1,2],[4,4]];
    const place=([x,y])=>[48+38*x,212-38*y],V=q=>2+q/4;
    const pv=(i,k)=>{const z=V(i);return k?[min(6,z),max(0,(z-6)/2)]:[max(0,z-10),min(5,z/2)];};
    const coords=(i,k)=>"("+pv(i,k).map(v=>num(v,3)).join(", ")+") cm";
    const boundary=k=>list(44,i=>place(pv(i,k)));
    return {
      keys:r.map(s=>s.k),
      ask:"沿紙邊移兩枚夾子。兩批可以分別停在線上任何地方，電場做的功相加都要為零。座標用 cm，紙上電位 V = x + 2y。",
      hint:"先讓兩端等電位，兩批就都能沿線移動而不再做功。再看第一筆和第二筆的電荷量，第二筆的電位差對總功有三倍影響。",
      axes:[axis("左上夾位置",44,0,i=>coords(i,0)),axis("右下夾位置",44,44,i=>coords(i,1))],
      draw(a,t){
        for(let i=0;i<=6;i++){
          const x=48+38*i;L(x,22,x,212,steel,1.4);
          if(i%2===0)W(x,229,i,dim,15);
        }
        for(let i=0;i<=5;i++){L(48,212-38*i,276,212-38*i,steel,1.4);W(21,212-38*i,i,dim,15);}
        const u=boundary(0),w=boundary(1),[x,y]=u[a[0]],[X,Y]=w[a[1]];
        for(const [k,line]of [u,w].entries()){
          const c=k?gold:blue;
          P(line,c,3);for(let i=0;i<=44;i+=4)post(...line[i],c,3);
        }
        L(x,y,X,Y,ink,3.5);
        for(const [k,s]of r.entries()){
          const [p,z]=place(xy[s.i]),c=k?gold:blue,d=k?.26+.48*t:.74-.48*t;
          const end=[x+(X-x)*d,y+(Y-y)*d];
          L(p,z,...end,c,1.6,true);post(p,z,c,5);C(...end,5,c,bg);
          const h=29+71*k;
          W(382,h,String.fromCharCode(65+s.i)+" · +"+(k?3:1)+" μC",c,18);
          W(382,h+24,s.ys[0]+" V",ink,17);
        }
        L(310,149,455,149,dim,1.5);
        W(382,175,"↖ "+num(V(a[0]))+" V",blue,18);W(382,208,"↘ "+num(V(a[1]))+" V",gold,18);
      },
      grips:()=>[rail(0,boundary(0),blue),rail(1,boundary(1),gold)],
      live:([i,j])=>"↖ "+coords(i,0)+" · "+num(V(i))+" V   ↘ "+coords(j,1)+" · "+num(V(j))+" V",
      judge([i,j]){
        const w=r[0].ys[0]+3*r[1].ys[0]-4*V(i),ok=i===j&&w===0;
        const msg=ok?"兩端等電位，整條直線上都可以停。兩批電荷一正一負的功也剛好抵銷。":
          i!==j?"兩端電位不同，換一個落點就會改變電場做的功。先讓細線沿等位方向。":
          w>0?"全線等位了，但總功仍為正。把回收線移向較高電位。":"全線等位了，但總功仍為負。把回收線移向較低電位。";
        return {ok,note:msg+(i===j?"  W = "+pm(w)+" μJ":"  ΔV = "+pm(V(i)-V(j))+" V")};
      }
    };
  });

  register("electric-potential","負電小球要翻過哪座山","量到兩個電場抵消的位置，再往左右各量一點，兩側都不要比谷底高出 180 V。讓 −1 nC 試探小球沿線由左到右，忽略摩擦。",c=>{
    const r=triple(c.rows,(a,b,d)=>{
      const [u,v,w]=[a,b,d].sort((a,b)=>a.x-b.x);
      return 12-v.x===2*v.x&&max(u.ys[0],w.ys[0])-v.ys[0]<=180;
    });
    if(!r)return {need:"兩場抵消時，到 +4 nC 的距離是到 +1 nC 的兩倍。找到這點，再從左右各取一筆，電位差限 180 V 內。"};
    r.sort((a,b)=>a.x-b.x);
    const [u,b,v]=r.map(s=>s.ys[0]),start=u-b,end=v-b;
    const label=i=>i*10+" nJ",y=d=>51+.265*d;
    // The spring energy is proportional to compression squared. The ideal
    // readout pendulum converts a given kinetic energy into mgh.
    const spring=i=>[212-166*sqrt(i/19),166];
    const bob=j=>turn(322,122,86,Math.asin(1-j/20));
    return {
      keys:r.map(s=>s.k),
      ask:"向左壓彈簧，給小球剛能越頂的最小整格動能。再把右邊理想接收擺拉到抵達時的能量刻度，全部動能都用來升高擺錘。每格 10 nJ，抵達值取最近一格。",
      hint:"負電荷的位能在電位谷底反而最高。每下降 1 V 就要花 1 nJ。若到頂時速率剛好為零，就不能越過去。",
      axes:[axis("左端起動能",19,0,label),axis("右端剩餘動能",19,0,label)],
      draw([i,j],t){
        const [x,h]=spring(i),[u,v]=bob(j);
        L(22,51,458,51,dim,1.5,true);
        for(const [n,z]of [79,240,401].entries()){
          const height=y([start,0,end][n]),s=r[n];
          L(z-43,height,z+43,height,gold,4);
          W(z,19,s.ys[0]+" V",gold,17);
          if(n!==1)L(z,51,z,height,dim,1.5,true);
        }
        C(240,43,7,blue,ink);W(240,81,"−1 nC",blue,17);
        R(18,145,13,42,steel,dim,2);
        S(31,h,x,h,8,9,blue);L(x,h-16,x,h+16,blue,5);
        L(38,186,224,186,steel,2.5);
        A(x+8,134,231,134,blue,2);C(x+(236-x)*t,134,3,ink);
        P(list(19,bob),dim,1.6);
        for(let a=0;a<=19;a++){
          C(...bob(a),a%5?1.5:2.6,dim);
          const [q]=spring(a);L(q,186,q,186+(a%5?5:9),dim,1.6);
        }
        L(322,122,u,v,mint,3);post(322,122,mint,5);
        L(u,v,431,v,mint,1.7,true);
        W(112,219,label(i),blue,18);W(407,222,label(j),mint,18);
      },
      grips:()=>[rail(0,list(19,spring),blue),rail(1,list(19,bob),mint)],
      live:([i,j])=>"K₁ "+label(i)+"   K₂ "+label(j)+"    ΔK = "+pm(10*(j-i))+" nJ",
      judge([i,j]){
        const left=10*i-start,right=10*j-end;
        const ok=left>0&&left<=10&&abs(left-right)<=5.00001;
        const msg=ok?"小球越過位能頂仍有速度。抵達動能還要加回右側釋出的位能。":
          left<=0?"中央是負電荷的位能頂。到頂時動能必須大於零。":
          left>10?"起動能還可以再少一格，仍能越過。":"起動能合適了，核對左右兩端的動能和位能總和。";
        return {ok,note:msg+"  K₁ = "+label(i)+"   K₂ = "+label(j)};
      }
    };
  });

  register("parallel-plate-capacitor","菱形板裡的兩種介質","板距不變，量兩種填滿的介質。換成正面呈菱形、面積相同的正方形板，電池仍斷開。讓兩種介質並排，各自填滿板間厚度。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===b.x);
    if(!r)return {need:"保留板距，只改介電常數再量。"};
    r.sort((a,b)=>a.z-b.z);
    const [a,b]=r,V=(a.ys[1]+b.ys[1])/2;
    const frac=i=>i<=25?2*(i/50)**2:1-2*(1-i/50)**2;
    const cap=i=>a.ys[0]+(b.ys[0]-a.ys[0])*frac(i);
    const err=i=>60/cap(i)-V;
    return {
      keys:r.map(s=>s.k),
      ask:"沿右側板緣拉動介面，讓板壓最接近兩筆電壓的平均值。板高分成五十格，邊緣效應不計。",
      hint:"同一對板上，兩區按面積分到各自填滿時的部分電容，再相加。用固定的 60 nC 除以總電容得到電壓。菱形底部的面積會跟高度成正比嗎？",
      axes:[axis("底部介質高度",50,0,i=>2*i+" %")],
      draw([i],t){
        const y=220-4*i,l=100-abs(120-y),top=[140,20],bt=[140,220],a0=[40,120],b0=[240,120];
        P([top,a0,bt,b0],blue,2,"#183c67",true);
        const p=[[140-l,y],[140+l,y]];
        P(i<=50?[...p,bt]:[...p,b0,bt,a0],gold,2,"#75491c",true);
        L(140,20,140,220,ink,1.2,true);
        L(140-l,y,140+l,y,mint,3);L(140+l,y,276,y,mint,1,true);
        stops(275,220,275,20,50,5,9);
        W(371,31,"εᵣ = "+a.z,blue,18);W(371,205,"εᵣ = "+b.z,gold,18);
        R(331,52,87,123,"#183c67",blue,1);
        R(331,175-i*2.46*t,87,i*2.46*t,"#75491c",gold,1);
        for(const x of [323,418])R(x,48,8,131,dim,ink,1);
        W(374,114,a.x+" mm",ink,18);
        A(364,137,334,137,ink,2);A(384,137,413,137,ink,2);
      },
      grips:()=>[rail(0,list(50,i=>[140+4*min(i,50-i),220-4*i]))],
      live:([i])=>"h "+2*i+" %   A₂ "+num(frac(i)*100)+" %   C "+num(cap(i),3)+" nF   V̄ "+num(V,3)+" V",
      judge([i]){
        const e=err(i),ok=abs(e)<=min(abs(err(max(0,i-1))),abs(err(min(50,i+1))))+1e-9;
        const msg=ok?"電壓已最接近平均值。面積帶動的是總電容，固定電量下，電壓跟電容成反比。":
          e>0?"電壓偏高，總電容太小。下方是介電常數較大的介質。":"電壓偏低，下方介質占的面積太多。";
        return {ok,note:msg+"  U = "+num(60/cap(i),3)+" V"};
      }
    };
  });

  register("triboelectric","每次變少，總量呢？","先量還沒摩擦時的下一次增量，再量已摩擦若干次後的下一次增量。把後來那一下之前的累積電荷補回兩面。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.x,b.x)===0);
    if(!r)return {need:"要有已摩擦 0 次的起點和另一個非零次數。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,amount=12.8*(1-b.ys[0]/a.ys[0]);
    const slot=(i,side)=>{const row=Math.floor(i/8),n=i%8;return [58+242*side+21*(row%2?7-n:n),49+21*row];};
    const path=[[30,49],...list(63,i=>slot(i,0))];
    return {
      keys:r.map(s=>s.k),
      ask:"把左邊的電子包沿格子拖到最後一包。每格 0.2 nC，轉彎後反向排下一列。右邊毛皮同步留下正電。",
      hint:"在這個模型，增量比等於還空著的比例。把後來的增量除以第一下的增量，對照 64 格中還沒轉移的部分。",
      axes:[axis("已轉移電子包數",64,0,i=>String(i))],
      draw([i],t){
        for(const [k,col]of [blue,red].entries()){
          const x=131+242*k;
          W(x,20,(i?k?"+":"−":"")+num(i*.2)+" nC",col,19);
          P(list(63,n=>slot(n,k)),steel,3);
          for(let n=0;n<64;n++){
            const [u,v]=slot(n,k),full=n<i*t;
            C(u,v,8,full?col:bg,full?col:steel,1.5);
            if(full){L(u-4,v,u+4,v,bg,2.2);if(k)L(u,v-4,u,v+4,bg,2.2);}
          }
          W(x,220,k?"○ "+(64-i)+" / 64":"● "+i+" / 64",k?dim:blue,17);
        }
        A(279,114,229,114,mint,2.5);W(254,96,"e⁻",mint,19);
        L(30,49,50,49,steel,2);
      },
      grips:()=>[rail(0,path,blue)],
      live:([i])=>"N = "+b.x+"    Q₁ = "+pm(-.2*i)+" nC    Q₂ = "+pm(.2*i)+" nC    "+num((64-i)/64*100,1)+" %",
      judge([i]){
        const ok=abs(amount-i*.2)<=.100001;
        const msg=ok?"新增電荷變少，累積量仍然增加。尺和毛皮一負一正，合起來依然中性。":
          i*.2<amount?"電子包還少。後一次增量變小是因為留下的空位變少。":"累積量太多。每次摩擦不會都增加第一下那麼多。";
        return {ok,note:msg+"  N = "+b.x+"   |Q| = "+num(i*.2)+" nC"};
      }
    };
  });

  register("current-field","把兩支探頭一起歸零","在直導線右側量兩個距離的合場。再套一根很細的同軸通電管，並在整個區域另加均勻磁場。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"換一個距離量測，用兩個位置分開同軸和均勻的部分。"};
    r.sort((a,b)=>a.x-b.x);
    const current=i=>(i-16)/4,field=j=>2*j-30;
    const residual=([i,j])=>r.map(s=>s.ys[0]+20*current(i)/s.x+field(j));
    const dial=arc(94,110,67,-1.26*PI,.26*PI,32);
    return {
      keys:r.map(s=>s.k),
      ask:"轉左盤改套管電流，拖右側綠箭頭改均勻補償場。讓兩支探頭都歸零。正電流朝紙外，正磁場向上。",
      hint:"套管在右側增加 20 I / r 微特斯拉，r 用公分。兩探頭相減時，均勻場不見了。先讓兩讀數相同，再平移到零。",
      axes:[axis("套管電流",32,16,i=>pm(current(i))+" A"),axis("均勻補償場",30,15,j=>pm(field(j))+" μT")],
      draw([i,j],t){
        const J=current(i),B=field(j);
        P(dial,steel,9);
        for(const [n,[x,y]]of dial.entries()){
          const u=n%4?.91:.82;
          L(x,y,94+(x-94)*u,110+(y-110)*u,n===16?ink:dim,2);
        }
        L(94,110,...dial[i],gold,3);
        C(94,110,27,bg,gold,4);C(94,110,17,steel,dim);
        if(J>0)C(94,110,7,gold);
        else if(J<0){L(84,100,104,120,gold,4);L(84,120,104,100,gold,4);}
        W(26,173,"−",blue,20);W(161,173,"+",red,20);
        W(94,205,pm(J)+" A",gold,20);
        W(325,22,pm(B)+" μT",mint,18);
        L(442,43,442,199,steel,4);stops(442,199,442,43,30,5,12);
        if(B)A(442,121,442,121-B*2.6,mint,4);
        for(const x of [219,307,395])if(B)A(x,118+.55*B,x,118-.55*B,dim,1.5);
        for(const [k,d]of residual([i,j]).entries()){
          const x=255+k*108,col=k?gold:blue;
          W(x,52,r[k].x+" cm",col,18);W(x,201,pm(d,2)+" μT",col,16);
          C(x,119,38,bg,dim,3);
          L(x-26,119,x+26,119,steel,1);
          if(abs(d)>.0001)A(x,119,x,119-sign(d)*(9+21*min(1,abs(d)/12))*t,col,4);
          post(x,119,col,4);
        }
      },
      grips:()=>[rail(0,dial,gold),rail(1,line(30,442,199,442,43))],
      live:a=>"I "+pm(current(a[0]))+" A    ΔB "+pm(field(a[1]))+" μT    B₁ / B₂ "+residual(a).map(v=>pm(v)).join(" / ")+" μT",
      judge(a){
        const [x,y]=residual(a),ok=abs(x)<.001&&abs(y)<.001;
        const msg=ok?"套管抵消原導線的電流項，均勻補償場抵消背景。兩個位置都歸零。":
          abs(x-y)>.001?"兩探頭仍有差異。均勻場改不了差值，請調套管。":"兩點已相等，還剩下相同的磁場。調整均勻補償場。";
        return {ok,note:msg+"   B₁ − B₂ = "+pm(x-y)+" μT"};
      }
    };
  });

  register("lorentz","兩束離子同時報到","量兩束半圈飛行時間不同的離子。讓它們同時進入各自的磁區。出區後磁場為零，仍沿切線飛行。",
  c=>{
    const speed=s=>[80,100,120,45,90][s.i],time=s=>PI*s.ys[0]/speed(s);
    const r=pair(c.rows,(a,b)=>abs(time(a)-time(b))>.02);
    if(!r)return {need:"兩束的質量除以電荷量要不同，半圈時間才拉得開。"};
    const first=time(r[0])<time(r[1])?0:1,extra=(time(r[1-first])-time(r[first]))*speed(r[first]);
    const radius=s=>1.42*s.ys[0],D=(i,k)=>[335-5.8*i,28+103*k+2*radius(r[k])];
    const path=grid(50,1,D),duration=([i,j],k)=>time(r[k])+(k===j?2*i/speed(r[k]):0);
    return {
      keys:r.map(s=>s.k),
      ask:"把白色偵測頭拖到較早出區的那一路，並向左拉出最合適的無場距離。另一路就在出口偵測。直線區每格 2 mm，另用放大尺。",
      hint:"半圓長 πr，除以速率就有半圈時間。1 km/s 等於 1 mm/μs。較快出區的那束還能直飛多遠？",
      axes:[axis("附加直線距離",50,0,i=>2*i+" mm"),choice("延長哪一路",["#"+r[0].n,"#"+r[1].n])],
      draw([i,j],t){
        const clock=max(duration([i,j],0),duration([i,j],1))*t;
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,z=radius(s),h=28+103*k,Y=h+2*z,d=k===j?2*i:0;
          R(335,h-13,112,2*z+25,"#132d43",steel,4);
          for(const x of [402,427])for(let y=h;y<Y+4;y+=20)post(x,y,dim,3);
          A(269,h,334,h,col,2.5);P(arc(335,h+z,z,-PI/2,PI/2),col,3);
          L(45,Y,335,Y,dim,1.5,true);stops(335,Y+6,45,Y+6,50,5,-6);
          L(335,Y,335-2.9*d,Y,col,4);
          R(330-2.9*d,Y-10,10,20,steel,col,2);
          W(144,h,"#"+s.n+" · "+s.ys[0]+" mm · "+speed(s)+" km/s",col,16);
          const p=clock<time(s)?turn(335,h+z,z,PI*clock/time(s)-PI/2):D(min(d,(clock-time(s))*speed(s))/2,k);
          C(...p,5,ink,col);
        }
      },
      grips:()=>[pad(0,1,path,ink)],
      live:a=>"d = "+2*a[0]+" mm    t₁ = "+num(duration(a,0),3)+" μs   t₂ = "+num(duration(a,1),3)+" μs",
      judge([i,j]){
        const ok=j===first&&abs(2*i-extra)<=1.00001,dt=duration([i,j],0)-duration([i,j],1);
        const msg=ok?"兩束的質荷比不同，增加直線距離就能把到達時差壓到最小。":
          j!==first?"延長了原本就比較晚出區的那一路。先比較半徑除以速率。":
          2*i<extra?"先出區的那束還能多飛一段。":"直線飛得太遠，先出區的一束反而晚到了。";
        return {ok,note:msg+"   Δt = "+pm(dt*1000,1)+" ns"};
      }
    };
  });

  register("induction","讓磁通繞一圈回家","量兩筆歷時相同、電壓正負相反、大小不同的脈衝。將兩道磁通斜坡首尾接起，想讓磁通最後回到原值。",c=>{
    const r=pair(c.rows,(a,b)=>a.z===b.z&&a.ys[0]*b.ys[0]<0&&abs(a.ys[0])!==abs(b.ys[0]));
    if(!r)return {need:"歷時相同，磁通一次增加、一次減少，改變量的大小也要不同。"};
    const [a,b]=r.map(s=>s.ys[0]),tau=r[0].z;
    const times=i=>[min(40,i)*tau/40,min(40,80-i)*tau/40],X=i=>60+4.5*i;
    const label=i=>times(i).map(v=>num(v,3)).join(" / ")+" ms";
    return {
      keys:r.map(s=>s.k),
      ask:"把中央停坡擋塊拉向其中一邊。灰區內磁通保持固定，另一筆照原樣完成。讓兩筆對磁通的改變抵銷。",
      hint:"電壓乘歷時是帶正負號的面積，等於每匝磁通變化乘上負的匝數。哪一塊有多出來的面積？",
      axes:[axis("保留的兩段時間",80,40,label)],
      draw([i],t){
        const x=X(i),m=max(abs(a),abs(b));
        for(const [k,v]of [a,b].entries()){
          const u=k?max(240,x):60,z=k?420:min(240,x),y=120-66*v/m,col=v>0?red:blue;
          const top=min(y,120),h=abs(y-120);
          R(60+180*k,top,180,h,steel,dim,1);
          R(u,top,z-u,h,v>0?"#733c36":"#193c66",col,1);
          for(let c=u+3;c<z-8;c+=11)L(c,top+h-2,c+7,top+2,col,1.2);
          W(150+180*k,27,pm(v)+" V",col,19);
          W(150+180*k,215,num(times(i)[k],3)+" ms",col,18);
        }
        L(39,120,444,120,ink,2);W(24,120,"0",dim,16);
        stops(60,120,420,120,80,5,7);
        L(x,47,x,193,mint,3);L(240,43,240,196,dim,1.5,true);
        const q=80*t,level=q>=min(40,i)&&q<=max(40,i)?0:q<40?a:b;
        C(X(q),120-66*level/m,4,ink);
      },
      grips:()=>[rail(0,line(80,X(0),120,X(80),120))],
      live:([i])=>label(i)+"    "+times(i).map((v,k)=>pm(v*r[k].ys[0],3)).join(" / ")+" V·ms",
      judge([i]){
        const [u,v]=times(i),phi=-(a*u+b*v)/50,ok=abs(phi)<1e-8;
        const msg=ok?"兩段電壓不同，正負面積相抵，磁通就回到起點。":
          abs(a*u)>abs(b*v)?"左段的面積還較大。擋塊往左，縮短左段或補回右段。":"右段的面積還較大。檢查兩段各留下多少時間。";
        return {ok,note:msg+"  ΔΦ = "+pm(phi,3)+" mWb"};
      }
    };
  });

  kit.inquiry.revise("induction","線圈停在哪一格？","量兩個歷時相同、電壓一正一負且大小不同的脈衝。把波形當成一個線圈先橫移、再直移的紀錄。兩次都等速，磁場只占右上區。",c=>{
    const r=pair(c.rows,(a,b)=>a.z===b.z&&a.ys[0]*b.ys[0]<0&&abs(a.ys[0])!==abs(b.ys[0]));
    if(!r)return {need:"歷時相同，磁通一次增加、一次減少，改變量的大小也要不同。"};
    // In the field quadrant a large rectangular coil overlaps x by y cm.
    // The two sides opposite the visible corner always stay outside.
    const x0=[18,20,24][c.variant%3],y0=20,pol=c.variant<3?1:-1;
    const flux=(x,y)=>pol*x*y/40; // mWb per turn at 0.25 T
    const dt=r[0].z,v=r.map(s=>s.ys[0]),peak=max(...v.map(abs));
    const change=v.map(e=>-e*dt/50);
    const width=i=>x0+i-10,height=j=>y0+j-16;
    const X=x=>35+5.3*x,Y=y=>212-5.3*y;
    const stage=grid(20,32,(i,j)=>[X(width(i)),Y(height(j))]);
    const line1=i=>flux(width(i)-x0,y0),line2=(i,j)=>flux(width(i),height(j)-y0);
    const xy=(x,y)=>x+" × "+y+" cm";
    const field=pol>0?"⊙ 0.25 T":"⊗ 0.25 T";
    return {
      keys:r.map(s=>s.k),
      ask:"磁場垂直紙面，向外為正。⊙ 向外，⊗ 向內。從 "+xy(x0,y0)+" 起，拖動線圈右上角，用最接近的整公分標記兩段走完後的重疊寬和高。",
      hint:"每匝磁通改變量是 −電壓 × 毫秒 ÷ 50，單位 mWb。每 40 cm² 對應 1 mWb，符號看磁場。先用原高找寬，再用新寬找高。",
      axes:[axis("重疊寬度",20,10,i=>width(i)+" cm"),axis("重疊高度",32,16,j=>height(j)+" cm")],
      draw([i,j],t){
        const x=width(i),y=height(j),u=X(x),w=Y(y),a=X(x0),b=Y(y0),z=2*t;
        const px=a+(u-a)*min(1,z),py=b+(w-b)*max(0,z-1);
        R(X(0),10,202,Y(0)-10,"#102941",steel,2);
        R(X(0),w,u-X(0),Y(0)-w,"#224644","none",0);
        for(let h=4;h<38;h+=6)for(let k=4;k<38;k+=6){
          const p=X(h),q=Y(k);
          C(p,q,6,"none","#64809a",1.2);
          if(pol>0)C(p,q,1.6,dim);
          else{L(p-3,q-3,p+3,q+3,dim,1.5);L(p-3,q+3,p+3,q-3,dim,1.5);}
        }
        L(X(0),10,X(0),Y(0),dim);L(X(0),Y(0),237,Y(0),dim);
        stops(X(0),Y(0),X(38),Y(0),38,5,5);
        stops(X(0),Y(0),X(0),Y(38),38,5,-5);
        for(const n of [10,20,30]){W(X(n),228,n,ink,16);W(15,Y(n),n,ink,16);}
        W(220,228,"cm",dim,16);
        L(35,b,a,b,ink,2,true);L(a,b,a,212,ink,2,true);C(a,b,4,ink);
        // Dashed opening, copper end position and moving inspection spot.
        for(const off of [-2,2])P([[33,w+off],[u-off,w+off],[u-off,214]],gold,1.8);
        A(a,b,u,b,blue,3.3);A(u,b,u,w,mint,3.3);C(px,py,4,ink,bg);
        W(300,21,field,ink,18);W(409,21,"N = 50",dim,18);
        card(252,41,215,128);
        const Yv=d=>104-30*d/peak;
        for(const k of [0,1]){
          const x=265+94*k,col=k?mint:blue,level=Yv(v[k]);
          R(x,min(level,104),94,abs(level-104),k?"#24534e":"#233e63","none",0);
          L(x,level,x+94,level,col,3);
          W(x+47,57,pm(v[k])+" V",col,18);
          W(x+47,153,dt+" ms",col,17);
        }
        L(261,104,457,104,dim,1.6);L(359,73,359,135,dim,1.5,true);
        C(265+94*z,Yv(v[z<1?0:1]),4,ink,bg);
        W(358,190,xy(x0,y0)+" →",dim,17);W(358,218,xy(x,y),gold,21);
      },
      grips:()=>[pad(0,1,stage,gold)],
      live:([i,j])=>field+"    "+xy(x0,y0)+" → "+xy(width(i),y0)+" → "+xy(width(i),height(j)),
      judge([i,j]){
        const u=line1(i),w=line2(i,j),first=abs(u-change[0])<=y0/80+1e-8;
        const ok=first&&abs(w-change[1])<=width(i)/80+1e-8;
        const msg=ok?"兩段都符合量尺精度。第二段每走一公分掃過的面積由新寬度決定。":
          !first&&u*change[0]<=0?"先看第一段。電壓為正時磁通減少，若磁場指向紙內，增加面積會使磁通更負。":
          !first?"第一段掃過的面積還不符。用原高乘水平位移，換算磁通變化，再和第一個脈衝比較。":
          w*change[1]<=0?"第一段對了。第二個電壓反號，重疊面積也應改往相反方向變化。":
          "轉彎後寬度已經變了。第二段掃過的面積要用新的寬度乘上鉛直位移。";
        return {ok,note:msg+"  ΔΦ = "+pm(u,3)+" / "+pm(w,3)+" mWb"};
      }
    };
  });

  register("lenz","跨過軸心會換向","N、S 朝前各量一筆非零偏轉。把兩次動作交給 20 匝和 50 匝的相同形狀線圈，按相同接線方向串接。比較磁鐵位於相同距離的瞬間。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]&&b.ys[0]&&(a.i<3)!==(b.i<3));
    if(!r)return {need:"兩極各取一筆，磁鐵都要動，靠近和遠離都可以。"};
    const [a,b]=r.map(s=>s.ys[0]),ratio=i=>(i-20)/20,emf=i=>20*a+50*b*ratio(i);
    return {
      keys:r.map(s=>s.k),
      ask:"沿直徑滑動摩擦輪，改第二支磁鐵的速率和方向。右緣重現第二筆，左緣反向。讓總電壓等於原速下每匝電壓大小的正 10 倍。",
      hint:"第一組是偏轉符號乘 20。第二組是另一個符號乘 50，再乘輪上帶正負號的速率比。中心不動，越過中心才會反向。",
      axes:[axis("第二支的帶號速率比",40,20,i=>pm(ratio(i)))],
      draw([i],t){
        const x=43+i*4.25;
        C(128,112,91,bg,dim,3);
        for(let j=0;j<12;j++){
          const u=j*PI/6+t*PI/3;
          L(...turn(128,112,20,u),...turn(128,112,80,u),steel,3);
        }
        P(arc(128,112,73,-2.3,-.85),mint,3);A(...turn(128,112,73,-.95),...turn(128,112,73,-.78),mint,3);
        L(43,112,213,112,ink,2);stops(43,112,213,112,40,5,10);
        post(128,112,ink,5);R(x-9,85,18,54,steel,gold,8);
        W(24,112,"−",blue,19);W(231,112,"+",red,19);
        W(128,219,"× "+pm(ratio(i)),gold,18);
        for(const [k,s]of r.entries()){
          const h=k?166:71,v=(s.i%3===0?1:-1)*(k?ratio(i):1),isN=s.i<3;
          R(270,h-15,76,30,isN?blue:red,ink,2);
          R(308,h-15,38,30,isN?red:blue,"none",1);W(327,h,isN?"N":"S",bg,17);
          for(let j=0;j<(k?10:4);j++)L(395+5*j,h-21,389+5*j,h+21,gold,3);
          W(417,h-32,k?"50":"20",gold,17);W(304,h-32,"#"+s.n,ink,16);
          if(v)A(308-30*v,h+27,308+30*v,h+27,mint,3);
          else post(308,h+27,dim,3);
        }
      },
      grips:()=>[rail(0,line(40,43,112,213,112),gold)],
      live:([i])=>"20 × ("+pm(a)+")    50 × ("+pm(b)+") × ("+pm(ratio(i))+")",
      judge([i]){
        const e=emf(i),ok=abs(e-10)<1e-8;
        const msg=ok?"兩次偏轉的符號、線圈匝數和磁鐵速率一起決定串接後的電壓。":
          a*b*ratio(i)>=0?"兩路還沒互抵。把第二支的運動方向和量到的偏轉符號一起看。":"方向有抵消，再看兩邊的匝數和相對速率。";
        return {ok,note:msg+"  ε / |ε₁| = "+pm(e)};
      }
    };
  });

  register("ac-generator","轉到同一刻，箭頭相消","量兩組頻率和峰值都不同的輸出，較小峰值要在大的 25% 到 80% 之間。每台用一支逆時針旋轉箭頭表示，箭頭高度代表瞬時電壓。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]&&min(a.ys[1],b.ys[1])<=.8*max(a.ys[1],b.ys[1])&&4*min(a.ys[1],b.ys[1])>=max(a.ys[1],b.ys[1]));
    if(!r)return {need:"換轉速，也讓峰值不同。讓小的峰值達到較大峰值的 25% 至 80%。"};
    r.sort((a,b)=>a.ys[1]-b.ys[1]);
    const [[f,u],[g,v]]=r.map(s=>s.ys);
    const gain=j=>(5+j)/20,angle=i=>i*PI/12;
    const dial=(i,j)=>turn(122,121,100*gain(j),-angle(i)),active=grid(23,15,dial);
    return {
      keys:r.map(s=>s.k),
      ask:"藍箭頭從正右起轉。拖左盤金箭頭的起點角度和長度，讓右盤在 125 ms 時，兩箭頭合起來最短。每格 15°，每圈 5%。",
      hint:"八分之一秒內，兩箭頭各轉自己的赫茲數除以八圈。要在那一刻朝向相反，還要把較大峰值衰減到接近另一個。",
      axes:[axis("金箭頭起始角",23,1,i=>15*i+"°"),axis("金箭頭保留比例",15,15,j=>5*(j+5)+" %")],
      draw([i,j],t){
        const a=-f*PI*t/4,b=-g*PI*t/4-angle(i),p=gain(j),q=u/v;
        for(let d=25;d<=100;d+=5)C(122,121,d,"none",d%25?steel:dim,1);
        for(let h=0;h<24;h++)L(...turn(122,121,23,-angle(h)),...turn(122,121,104,-angle(h)),h%6?steel:dim,1);
        A(122,121,122+100*q,121,blue,3);
        A(122,121,...dial(i,j),gold,4);post(122,121,ink);
        C(356,115,76,bg,dim,2);
        L(274,115,438,115,steel,1.5);L(356,39,356,191,steel,1.5);
        const mag=72/max(1,hypot(q*cos(a)+p*cos(b),q*sin(a)+p*sin(b)));
        const a1=turn(356,115,mag*q,a),b1=turn(356,115,mag*p,b);
        A(356,115,...a1,blue,4);A(356,115,...b1,gold,4);
        const total=turn(a1[0],a1[1],mag*p,b);
        L(...a1,...total,gold,1.5,true);L(...b1,...total,blue,1.5,true);
        L(356,115,...total,mint,3);post(356,115,ink,4);
        W(355,21,num(125*t,1)+" ms",ink,18);
        W(305,216,f+" Hz",blue,17);W(405,216,g+" Hz",gold,17);
      },
      grips:()=>[pad(0,1,active,gold)],
      live:([i,j])=>"θ₀ = "+15*i+"°   "+f+" Hz · "+u+" V    "+g+" Hz · "+num(v*gain(j),3)+" V",
      judge([i,j]){
        const degrees=(15*i+45*(g-f)+720)%360,q=v*gain(j);
        const ok=degrees===180&&abs(u/v-gain(j))<=.025001;
        const msg=ok?"這一瞬間相抵得最好。兩台頻率不同，下一刻兩支箭頭又會錯開。":
          degrees!==180?"右盤兩箭頭還沒反向。把八分之一秒內多轉的角度也算入。":"方向對了，再比較兩個峰值衰減後的長度。";
        return {ok,note:msg+"  Δθ = "+degrees+"°   "+num(u)+" / "+num(q)+" V"};
      }
    };
  });

  register("transformer","兩座原邊串聯怎麼分壓","量兩座原邊電流不同、相差四倍以內的理想變壓器。副邊各留自己的 6 Ω 負載，兩座原邊串聯後才接到 12 V 交流。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]&&max(a.ys[0],b.ys[0])<=4.001*min(a.ys[0],b.ys[0]));
    if(!r)return {need:"兩次電流都要不同，大的電流最多是小的四倍。"};
    const [a,b]=r.map(s=>s.ys[0]),scale=max(a,b);
    const x=i=>86+5.2*i,y=j=>191-4.1*j,I=j=>j*scale/36;

    const f=b/(a+b);
    return {
      keys:r.map(s=>s.k),
      ask:"拖白點。往右把更多電壓分給藍色，往上提高共同電流。兩條線都要盡量吻合，電壓每格 0.2 V。",
      hint:"各座原邊若只分到一半電壓，電流也會變成單獨量到的一半。串聯後兩座流過同一電流，所以交點就是解。",
      axes:[axis("藍色原邊電壓",60,0,i=>num(i/5)+" V"),axis("共同有效電流",36,0,j=>num(I(j),5)+" A")],
      draw([i,j],t){
        for(let k=0;k<=60;k+=5)L(x(k),43,x(k),191,steel,1);
        for(let k=0;k<=36;k+=3)L(86,y(k),398,y(k),steel,1);
        const u=x(i),v=y(j);
        L(86,191,398,y(36*a/scale),blue,3.5);L(86,y(36*b/scale),398,191,gold,3.5);
        L(u,191,u,191+(v-191)*t,ink,2,true);L(86,v,398,v,ink,1.5,true);
        C(u,y(36*a*i/(60*scale)),4,blue);C(u,y(36*b*(60-i)/(60*scale)),4,gold);
        stops(86,199,398,199,60,5,7);L(86,198,u,198,blue,4);L(u,198,398,198,gold,4);
        W(106,20,"#"+r[0].n+"  "+a+" A",blue,18);W(376,20,"#"+r[1].n+"  "+b+" A",gold,18);
        W(141,221,num(i/5)+" V",blue,17);W(349,221,num(12-i/5)+" V",gold,17);
        W(41,65,"I",ink,19);W(41,90,"A",dim,16);
      },
      grips:([i,j])=>[handle([0,1],x(i),y(j),(a,p,f)=>[snap(i+(p[0]-f[0])/5.2,60),snap(j-(p[1]-f[1])/4.1,36)],ink)],
      live:([i,j])=>"U₁ "+num(i/5)+" V    U₂ "+num(12-i/5)+" V    I "+num(I(j),5)+" A",
      judge([i,j]){
        const q=abs(i-60*f)<=.50001,ok=q&&abs(j-36*a*f/scale)<=.50001;
        const msg=ok?"串聯原邊的電流相同，但單獨量到電流較小的那座會分到較大電壓。":
          !q?"先左右移動，讓兩條線在這裡給出的電流一樣大。":"分壓已經接近交點，還要調整白點高度代表的電流。";
        return {ok,note:msg+"   I₁ / I₂ = "+num(a*i/60,5)+" / "+num(b*(1-i/60),5)+" A"};
      }
    };
  });

  register("mass-spec","兩塊磁鐵接成彎管","同一批離子用兩種不低於 15 kV/m 的選速電場拍底片。讓較快的一束進入兩段各轉 90° 的磁區，中途速率不變。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.x,b.x)>=15);
    if(!r)return {need:"用兩個不同的選速電場，兩個都在 15 kV/m 以上。"};
    r.sort((a,b)=>b.x-a.x);
    const [a,b]=r,k=a.x/b.x,rad=i=>7.5+i/2,d=i=>7.6*rad(i);
    const joint=(i,j)=>[48+d(i),22+max(d(i),d(j))],exit=(i,j)=>[48+d(i)+d(j),22+max(0,d(i)-d(j))];
    const label=i=>num(rad(i))+" cm";
    return {
      keys:[a.k,b.k],
      ask:"藍區維持 0.2 T，金區磁場乘上快慢速率比。拉中間彎頭改入口半徑，再拉右端改出口半徑，讓管道貼合軌跡。半徑每格 0.5 cm。",
      hint:"底片給的是半圈直徑。半徑和速率成正比、和磁場成反比。快束通過較強磁場，半徑等於慢束在原磁場的半徑。",
      axes:[axis("入口彎曲半徑",31,18,label),axis("出口彎曲半徑",31,23,label)],
      draw([i,j],t){
        const p=d(i),q=d(j),[x,y]=joint(i,j),[h,u]=exit(i,j),entry=y-p;
        const curveA=arc(x,entry,p,PI,PI/2),curveB=arc(x,u,q,PI/2,0);
        for(const [pts,c,r0,side,col]of [[curveA,entry,p,-1,blue],[curveB,u,q,1,gold]]){
          P([...pts,[x,c]],col,1,side===1?"#4c371e":"#143451",true);
          for(let a=22;a<r0-13;a+=31)for(let b=22;b<r0-13;b+=31){
            if(hypot(a,b)>r0-15)continue;
            const X=x+a*side,Y=c+b;
            L(X-4,Y-4,X+4,Y+4,col,1.7);L(X-4,Y+4,X+4,Y-4,col,1.7);
          }
          P(pts,steel,16);P(pts,col,3);
        }
        L(48,entry,x,entry,blue,1.6,true);L(x,u,h,u,gold,1.6,true);
        L(x,min(u,entry),x,y,dim,1.8,true);post(x,entry,blue,4);post(x,u,gold,4);
        A(48,max(12,entry-26),48,entry+13,blue,3);A(h,u+22,h,max(12,u-12),gold,3);
        const dist=(p+q)*t;
        C(...(dist<p?turn(x,entry,p,PI-PI/2*dist/p):turn(x,u,q,PI/2*(1-(dist-p)/q))),4,ink);
        W(115,220,"B₁ = 0.2 T · "+label(i),blue,17);
        W(347,220,"B₂ / B₁ = "+num(k,3)+" · "+label(j),gold,17);
      },
      grips:([i,j])=>[
        handle([0],...joint(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/3.8,31),j],blue),
        rail(1,list(31,n=>exit(i,n)),gold)],
      live:([i,j])=>"r₁ "+label(i)+"    r₂ "+label(j)+"    B₂ "+num(.2*k,4)+" T",
      judge([i,j]){
        const p=abs(2*rad(i)-a.ys[0])<=.50001,q=abs(2*rad(j)-b.ys[0])<=.50001;
        const msg=p&&q?"兩段切線連續。第二段磁場更強，即使速率不變，彎曲半徑也會縮小。":
          !p?"先看藍區，入口到落點是直徑，不是半徑。":"再看金區。磁場加強的比例，正好抵銷快束多出的速率比。";
        return {ok:p&&q,note:msg+"  2r = "+num(2*rad(i))+" / "+num(2*rad(j))+" cm"};
      }
    };
  });

  register("ampere-force","讓磁力台不偏不轉","量兩個不同的非零推力，裝在長 1 m 平台兩端，都朝紙外。用另一支通 3 A、長 40 cm 的補償線，放在向右的 0.5 T 磁場中。平台重量另有支撐。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]>0&&b.ys[0]>0&&a.ys[0]!==b.ys[0]);
    if(!r)return {need:"兩次都要有磁力，而且讀數不同。若只是把角度換成補角，讀數會一樣。"};
    const [a,b]=r.map(s=>s.ys[0]),pivot=b/(a+b),x=i=>104+6.8*i;
    const dir=j=>PI*j/36,force=j=>.6*sin(dir(j)),loss=j=>abs(a+b+force(j));
    const best=min(...list(71,loss));
    const endpoint=(i,j)=>turn(x(i),122,69,dir(j));
    return {
      keys:r.map(s=>s.k),
      ask:"滑動金色座，移動補償力作用點，再轉線端。電流沿箭頭。把朝外的合力抵掉，補償座也要最接近兩推力的合力位置。",
      hint:"金座就是均勻導線的中點。兩端的力乘到金座的距離要相等。補償線向右上或左上通電才朝紙內，最大力 0.6 N。",
      axes:[axis("距左端",40,20,i=>num(2.5*i)+" cm"),axis("順時針電流角",71,18,j=>5*j+"°")],
      draw([i,j],t){
        const h=x(i),p=endpoint(i,j),q=endpoint(i,j+36);
        A(181,24,300,24,dim,3);W(162,24,"B",ink,17);
        R(104,106,272,32,steel,dim,2);
        stops(104,140,376,140,40,4,8);
        for(const [k,u]of [104,376].entries()){
          const s=r[k].ys[0],v=k?426:54;
          L(v,121,u,121,blue,2,true);post(v,121,blue,7+25*s);
          W(v,24,num(s,5)+" N",blue,15);
        }
        P(arc(h,122,69,0,2*PI,72),dim,1.6);
        for(let m=0;m<72;m+=3)L(...endpoint(i,m),...turn(h,122,m%9?65:61,dir(m)),dim,1.8);
        L(...q,...p,bg,9);A(...q,...p,mint,4);
        C(q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t,3,ink);
        R(h-11,111,22,22,bg,gold,3);
        W(120,217,num(i*2.5)+" cm",gold,17);W(320,217,5*j+"°",mint,18);
      },
      grips:([i])=>[rail(0,line(40,104,122,376,122),gold),rail(1,list(71,j=>endpoint(i,j)))],
      live:([i,j])=>"F₃ = "+pm(force(j),4)+" N    τ₁ = "+num(a*i/40,4)+" N·m    τ₂ = "+num(b*(1-i/40),4)+" N·m",
      judge([i,j]){
        const place=abs(i-pivot*40)<=.50001;
        const balance=loss(j)<=best+1e-10;
        const msg=place&&balance?"合力與轉動的偏差都已最小。改成另一個相同投影的角度也可以。":
          !place?"兩端對金座的力矩不等。座越靠近某一端，那一端的力臂就越短。":
          force(j)>=0?"補償力要朝紙內，先把電流轉到磁場方向的上半邊。":"作用位置對了，再調垂直於磁場的導線投影長度。";
        return {ok:place&&balance,note:msg+"  ΣF = "+pm(a+b+force(j),4)+" N"};
      }
    };
  });

  register("motional-emf","替兩根導棒找等電位接點","量兩個大小不同的非零電壓。讓兩根棒各維持自己的運動和磁場，用高阻表比較弱棒頂端和強棒電刷。只計棒內的動生電動勢。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]&&b.ys[0]&&abs(a.ys[0])!==abs(b.ys[0]));
    if(!r)return {need:"兩次都要移動。調棒速或磁場，使兩次電壓的絕對值不同。"};
    r.sort((a,b)=>abs(a.ys[0])-abs(b.ys[0]));
    const [a,b]=r.map(s=>s.ys[0]),ports=[[218,196],[319,196],[319,44]];
    const error=(i,j)=>b*(j/40-(i===2?1:0))-a;
    return {
      keys:r.map(s=>s.k),
      ask:"把金線拖到右棒任一端的圓孔。再滑右側電刷，讓兩支表筆同電位。讀數是頂端減底端，電刷從底端量起。",
      hint:"若兩筆符號相反，右棒要從哪一端開始算電位差？均勻磁場中的導棒，每一公分分到的電壓相同。",
      axes:[choice("右棒參考端",["未接通","接底端","接頂端"]),axis("電刷距底端",40,0,j=>num(j*1.25)+" cm")],
      draw([i,j],t){
        const h=196-3.8*j,[x,y]=ports[i];
        for(const [k,s]of r.entries()){
          const u=k?356:87,col=k?blue:gold;
          R(u-8,44,16,152,steel,col,3);
          A(u-sign(s.x)*26,22,u+sign(s.x)*26,22,col,2.5);
          W(u,220,pm(s.ys[0])+" V",col,18);
          for(let n=0;n<4;n++){
            const q=k?284:45,z=69+n*31;
            C(q,z,9,bg,dim,1.6);
            if(s.z<0)C(q,z,3,dim);
            else {L(q-5,z-5,q+5,z+5,dim,2);L(q-5,z+5,q+5,z-5,dim,2);}
          }
        }
        P([[87,44],[87,61],[176,61]],mint,2.5);
        C(209,61,32,bg,dim,2);W(209,61,"ΔV",ink,17);
        P([[241,61],[251,61],[251,14],[427,14],[427,h],[373,h]],mint,2.5);
        L(356,h,401,h,mint,6);stops(367,196,367,44,40,4,8);
        for(const z of [44,196]){L(319,z,356,z,gold,2.5);post(319,z,gold,7);}
        P([[87,196],[153,196],[153,152],[x-16,152],[x-16,y],[x,y]],gold,3.2);
        C(153+(x-169)*t,152,4,gold);
        W(199,118,i?num(j*1.25)+" cm":"?",ink,18);
      },
      grips:([i])=>[
        handle([0],...ports[i],(a,[x,y])=>[max(0,ports.findIndex(([u,v])=>hypot(u-x,v-y)<32)),a[1]],gold),
        rail(1,line(40,396,196,396,44))],
      live:([i,j])=>i?"V₁ = "+pm(a)+" V    V₂ = "+pm(a+error(i,j),4)+" V":"參考線未接，兩端沒有共同的電位基準。",
      judge([i,j]){
        if(!i)return {ok:false,note:"參考線仍懸空。先讓兩棒共用一個零電位端。"};
        const d=error(i,j),ok=abs(d)<1e-8;
        const msg=ok?"電刷和左棒頂端同電位。整棒電壓之比對應到兩段有效長度之比。":
          (i===2)!==(a*b<0)?"現在的參考端使電壓方向相反，電刷移到哪裡都無法抵銷。":"兩棒極性已經對應，再比較電刷到金線接點占整根棒多少。";
        return {ok,note:msg+"  ΔV = "+pm(d,4)+" V"};
      }
    };
  });

  register("rail-rods","哪一根棒能帶動回收馬達？","取兩秒後間距一次比 3 m 寬、一次比 3 m 窄的記錄。兩根棒都往右等速。讓理想回收馬達接收磁力對其中一根做的正功。",c=>{
    const r=pair(c.rows,(a,b)=>(a.ys[0]-3)*(b.ys[0]-3)<0);
    if(!r)return {need:"分別讓前棒比較快、後棒比較快，各量一筆。"};
    const lane=k=>r[k].x<r[k].z?0:1;
    const energy=s=>2*min(s.x,s.z)*s.ys[1];
    const x=(k,i)=>57+229*k+128*i,y=j=>174-7.8*j;
    const station=k=>grid(1,16,(i,j)=>[x(k,i),y(j)]);
    const name=i=>i?"右側前棒":"左側後棒",label=j=>num(j/4)+" J";
    const row=(k,a)=>name(a[2*k])+" · "+label(a[2*k+1]);
    return {
      keys:r.map(s=>s.k),
      ask:"把每台綠色回收器拖到受力向右的棒上，再沿棒上下拉出回收電能。每格 0.25 J。兩圖只表示前後次序，不按間距縮放。",
      hint:"磁力阻礙間距改變，推慢棒、拉住快棒。每根棒受力大小為 1 T × 1 m × 電流，再乘它自己兩秒走的距離。",
      axes:[choice("第一台安裝位置",[name(0),name(1)]),axis("第一台回收量",16,0,label),choice("第二台安裝位置",[name(0),name(1)],1),axis("第二台回收量",16,0,label)],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const h=x(k,0),u=x(k,a[k*2]),v=y(a[k*2+1]);
          L(h-23,45,h+151,45,dim,5);L(h-23,179,h+151,179,dim,5);
          for(const [m,speed]of [s.x,s.z].entries()){
            const q=x(k,m);
            A(q-20,24,q-20+12*speed,24,m?gold:blue,3);
            R(q-9,38,18,149,steel,m?gold:blue,3);
            stops(q+14,174,q+14,49.2,16,4,7);
            W(q,211,speed+" m/s",m?gold:blue,15);
          }
          R(u-7,174-(174-v)*t,14,(174-v)*t,mint,"none",1);R(u-16,v-10,32,20,bg,mint,4);
          W(h+64,79,"#"+s.n,ink,16);W(h+64,113,s.ys[1]+" A",ink,17);
          W(h+64,147,label(a[k*2+1]),mint,17);
        }
        L(235,12,235,225,steel,2,true);
      },
      grips:()=>[pad(0,1,station(0)),pad(2,3,station(1))],
      live:a=>row(0,a)+"   /   "+row(1,a),
      judge(a){
        const k=r.findIndex((s,k)=>a[k*2]!==lane(k)||abs(a[k*2+1]/4-energy(s))>.001),ok=k<0,h=ok?0:k;
        const msg=ok?"兩次收到電能的都是慢棒。快棒需要輸入更多功，差額在電阻上發熱。":
          a[2*k]!==lane(k)?"這台接到被磁力拖慢的棒了。想想磁力要縮小還是拉大間距。":"這台位置沒錯，回收功要乘這根棒自己的位移。";
        return {ok,note:msg+"  #"+r[h].n+" · "+label(a[2*h+1])};
      }
    };
  });

  register("coil-torque","用皮帶抵銷兩軸力矩","量兩個非零的淨力矩，讓兩個線圈各留在量過的角度。用不打滑的輕皮帶相連，要在剛放手時最接近平衡。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==0&&b.ys[0]!==0);
    if(!r)return {need:"兩筆都要有能使轉子轉動的淨力矩，可以是正值或負值。"};
    r.sort((a,b)=>abs(a.ys[0])-abs(b.ys[0]));
    const [a,b]=r.map(s=>s.ys[0]),radius=i=>5.6*(i+3);
    const torque=([i,j,k])=>a+(k?-1:1)*b*(i+3)/(j+3);
    let best=Infinity;
    for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)for(let k=0;k<2;k++)best=min(best,abs(torque([i,j,k])));
    const cx=[110,370],y=113;
    function contact([i,j,k],h){
      const side=k?-1:1,u=radius(i),v=side*radius(j),w=(u-v)/260;
      const z=h*sqrt(1-w*w);
      return [[110+u*w,y+u*z],[370+v*w,y+v*z]];
    }
    const cm=i=>i+3+" cm",belt=k=>k?"交叉帶":"開口帶";
    return {
      keys:r.map(s=>s.k),
      ask:"沿半徑拉帶邊選輪槽，點中央改皮帶接法。讓兩個力矩折算到左軸 A 後，合起來最接近零。",
      hint:"開口帶讓兩輪同向轉，交叉帶則反向。折回 A 軸時，B 的力矩要乘 A 半徑除以 B 半徑，交叉帶還要變號。",
      axes:[axis("左輪半徑",10,10,cm),axis("右輪半徑",10,0,cm),choice("皮帶接法",[belt(0),belt(1)])],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const x=cx[k],col=k?gold:blue,z=radius(a[k]);
          C(x,y,75,bg,steel,2);
          for(let j=0;j<=10;j++)C(x,y,radius(j),"none",j===a[k]?col:steel,j===a[k]?3:1);
          const arcLine=arc(x,y,z-6,0,sign(s.ys[0])*PI*.75);
          P(arcLine,col,2);A(...arcLine[26],...arcLine[32],col,2);
          C(...arcLine[round(32*t)],3,ink);post(x,y,col,5);
          W(x,20,(k?"B ":"A ")+pm(s.ys[0],5)+" N·m",col,17);
          W(x,211,cm(a[k]),col,19);
        }
        for(const h of [-1,1])P(contact(a,h),ink,3);
        const q=a[2]?13:-13;
        L(214,191,266,204+q,mint,3);L(214,217,266,204-q,mint,3);
      },
      grips:a=>{
        const points=contact(a,-1);
        return [...cx.map((x,k)=>handle([k],...points[k],(state,p,f)=>{
          const [u,v]=points[k];
          state[k]=snap(hypot(u+p[0]-f[0]-x,v+p[1]-f[1]-y)/5.6-3,10);
          return state;
        },k?gold:blue)),handle([2],240,204,([i,j,k])=>[i,j,1-k],mint,{tap:true,name:"交叉或攤平皮帶"})];
      },
      live:([i,j,k])=>"A "+cm(i)+"    B "+cm(j)+"    "+belt(k)+"    ΔθB / ΔθA = "+pm((k?-1:1)*(i+3)/(j+3),3),
      judge(a){
        const e=torque(a),ok=abs(e)<=best+1e-10;
        const msg=ok?"兩輪同一段帶長對應不同轉角，傳動比已使折回的力矩最接近抵銷。":
          sign(r[0].ys[0])===sign((a[2]?-1:1)*b)?"接法讓兩個力矩互相加強。先判斷兩軸應該同向還是反向。":
          sign(e)===sign(r[0].ys[0])?"左軸的作用還比較大。改變兩輪半徑比，讓右軸轉得更多。":"折回來的右軸力矩太大。減少右軸相對左軸的轉角。";
        return {ok,note:msg+"  τ = "+pm(e,5)+" N·m"};
      }
    };
  });

  register("hall-effect","讓反轉訊號留下來","量一對大小相同、方向相反的非零磁場。把兩筆電壓記錄送到同一個類比相加器。要留下霍爾訊號，又完全消掉固定零偏。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===-b.x);
    if(!r)return {need:"挑同一個磁場大小，正負各量一筆。零磁場不算。"};
    const resistors=[4,5,8,10,15,20,25,30,40,50];
    const spot=i=>[267+42*(i%5),121+75*Math.floor(i/5)];
    const voltage=(s,k)=>r[k].ys[0]*(s?-1:1),output=([i,j,k])=>(voltage(i,0)+voltage(j,1))*resistors[k]/100;
    const sw=["保留極性","反接極性"];
    return {
      keys:r.map(s=>s.k),
      ask:"點兩支插片決定是否反接，拖綠線到電阻孔。讓共同偏移消失，兩路相加再乘 R / 100 kΩ 後得到 +0.4 mV。",
      hint:"兩筆都有一樣的零偏。要一正一反接才能消去它。先用兩筆之差決定哪支該翻轉，再試比例。",
      axes:[choice("第一路極性",sw),choice("第二路極性",sw),axis("增益電阻",9,7,i=>resistors[i]+" kΩ")],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,h=61+114*k;
          W(77,h-33,pm(s.ys[0])+" mV",col,17);
          W(73,h,pm(s.x)+" T",col,17);
          for(const u of [-1,1])L(121,h+u*14,179,h+(a[k]?-u:u)*14,u>0?dim:col,3);
          for(const u of [-1,1])post(121,h+u*14,u>0?dim:col,3);
          P([[181,h],[199,h],[199,118],[219,118]],col,2);
          W(150,h+34,a[k]?"−":"+",col,21);
        }
        C(219,118,17,bg,ink,2);W(219,118,"Σ",ink,18);
        W(353,26,"R = "+resistors[a[2]]+" kΩ",mint,19);
        for(const [i,z]of resistors.entries()){
          const [x,y]=spot(i);post(x,y,dim,6);W(x,y-26,z,ink,17);
        }
        const [x,y]=spot(a[2]);
        P([[219,100],[219,56],[x-20,56],[x-20,y],[x,y]],mint,3);
        C(219+(x-239)*t,56,4,mint);
      },
      grips:([i,j,k])=>[handle([0],150,61,()=>[1-i,j,k],blue,{tap:true,name:"翻第一路"}),
        handle([1],150,175,()=>[i,1-j,k],gold,{tap:true,name:"翻第二路"}),
        rail(2,resistors.map((_,n)=>spot(n)))],
      live:([i,j,k])=>"("+pm(voltage(i,0))+" mV "+pm(voltage(j,1))+" mV) × "+num(resistors[k]/100),
      judge([i,j,k]){
        const v=output([i,j,k]),ok=i!==j&&abs(v-.4)<1e-8;
        const msg=ok?"兩筆相減讓零偏消失，同時把反轉的霍爾訊號加倍。":
          i===j?"共同零偏仍被計入兩次，調增益消不掉。":
          v<0?"偏移消掉了，訊號卻反向。比較兩支插片接入的正負號。":"偏移消掉且方向正確，再依電壓差挑增益。";
        return {ok,note:msg+"  U = "+pm(v,4)+" mV"};
      }
    };
  });

  register("current-balance","兩股磁力一起托起來","取兩筆仍有支持力的讀數，相加要低於 0.294 N。用兩段獨立導線各重現一筆向上磁力，讓它們同時作用在原本的 30 g 磁鐵組。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])>0&&a.ys[0]+b.ys[0]<.294);
    if(!r)return {need:"兩次秤面讀數都要大於零，而且合計低於原重 0.294 N。可試兩筆偏高但還未離秤的電流。"};
    const magnets=r.map(s=>.294-s.ys[0]),weights=[.5,1,2,4,8,16];
    const mass=a=>a.reduce((u,n,i)=>u+n*weights[i],0),force=a=>.294+.0098*mass(a)-magnets[0]-magnets[1];
    const X=i=>61+71*i,Y=(i,a)=>a[i]?117-(force(a)<=1e-9?11:0):44;
    const modes=["收回托架","放在秤盤"];
    return {
      keys:r.map(s=>s.k),
      ask:"點砝碼在托架和磁鐵組間移動。讓秤面仍有正的支持力，且額外砝碼的總質量最小。取 g = 9.8 m/s²。",
      hint:"每根導線提供的向上磁力，是原本的 0.294 N 減掉那次秤讀數。兩根的磁力相加後，總重量必須略大於它。",
      axes:weights.map(w=>choice(w+" g",modes,1)),
      draw(a,t){
        const h=force(a)<=1e-9?11:0;
        L(26,59,450,59,dim,3,true);R(33,132-h,412,25,steel,ink,6);
        R(33,157-h,206,12,red,"none",1);R(239,157-h,206,12,blue,"none",1);
        R(27,169,425,8,dim,ink,2);
        for(const [i,w]of weights.entries()){
          const x=X(i),y=Y(i,a),col=a[i]?gold:dim;
          R(x-21,y-12,42,26,steel,col,4);R(x-11,y-19,22,8,col,"none",2);
          W(x,y-30,w+" g",col,16);
        }
        for(const [i,v]of magnets.entries()){
          const x=108+i*262,col=i?blue:gold;
          A(x,160-h,x,160-h-70*v*t,col,3);post(x,205,col,8);
          W(x+(i?-57:57),205,r[i].x+" A",col,16);
        }
        W(239,146-h,"+"+mass(a)+" g",ink,17);
      },
      grips:a=>a.map((n,i)=>handle([i],X(i),Y(i,a),state=>{state[i]=1-n;return state;},n?gold:dim,{tap:true,name:weights[i]+" g"})),
      live:a=>"Δm = "+mass(a)+" g    N = "+num(max(0,force(a))*1000,2)+" mN",
      judge(a){
        const f=force(a),ok=f>1e-9&&f<=.004900001;
        const msg=ok?"這是仍有支持力的最輕組合。再少半克，秤面就無法繼續向上推了。":
          f<=1e-9?"兩股磁力已能托起全部重量。秤面不會把磁鐵往下拉，所以只讀到零。":"仍有減重空間。試著交換砝碼，半克重相當於 4.9 mN。";
        return {ok,note:msg+"  N = "+num(max(0,f)*1000,2)+" mN"};
      }
    };
  });

  register("eddy-current","煞兩次還能爬多高？","讓兩塊不同煞車板各自從 4 m/s 開始測一次。現在從 4 m/s 起跑，連續讓兩塊板各作用 0.25 秒，再衝上無摩擦圓弧坡。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"換另一個阻尼係數，再量一次四分之一秒時的熱功率。"};
    const ratios=r.map(s=>sqrt(s.ys[0]/s.x)/4),v=4*ratios[0]*ratios[1];
    const angle=i=>i*PI/90,height=i=>.75*(1-cos(angle(i))),E=i=>v*v/2-9.8*height(i);
    const spot=i=>turn(235,28,178,PI/2-angle(i));
    return {
      keys:r.map(s=>s.k),
      ask:"沿圓弧把閘門推到最接近滑車爬升極限的一格。坡的半徑 75 cm，每格 2°，取 g = 9.8 m/s²。",
      hint:"各筆功率除以阻尼係數再開根號，得到該次速率。各除以 4 得到保速比。連用時兩比相乘，最後用 v² = 2gh 換成高度。",
      axes:[axis("閘門高度",40,0,i=>num(height(i)*100,1)+" cm")],
      draw([i],t){
        const [x,y]=spot(i);
        P(arc(235,28,178,PI/2,PI/18,60),steel,9);
        for(let n=0;n<=40;n++){
          const h=PI/2-angle(n);
          L(...turn(235,28,182,h),...turn(235,28,n%5?186:193,h),dim,1.8);
        }
        L(18,206,235,206,steel,8);
        for(const [k,s]of r.entries()){
          const x=34+96*k,col=k?gold:blue;
          R(x,173,83,28,steel,col,4);
          for(let n=0;n<5;n++)L(x+10+n*15,180,x+10+n*15,195,col,4);
          W(x+41,146,s.ys[0]+" W",col,16);
          W(x+41,118,s.x+" kg/s",col,16);
        }
        A(38,62,181,62,ink,3);W(111,36,"4 m/s",ink,19);
        L(235,28,x,y,dim,1.5,true);post(235,28,dim,5);
        L(235,206,447,206,dim,1.5,true);L(x,y,446,y,mint,2,true);
        L(446,y,446,206,mint,3);
        L(...turn(235,28,160,PI/2-angle(i)),...turn(235,28,191,PI/2-angle(i)),mint,5);
        C(...spot(i*t),6,ink,bg);
        W(338,27,num(height(i)*100,1)+" cm",mint,19);
      },
      grips:()=>[rail(0,list(40,spot))],
      live:([i])=>"θ = "+2*i+"°    h = "+num(height(i)*100,2)+" cm    mgh = "+num(.45*9.8*height(i),3)+" J",
      judge([i]){
        const ok=abs(E(i))<=min(abs(E(max(0,i-1))),abs(E(min(40,i+1))))+1e-9;
        const msg=ok?"兩段保速比連乘後，剩下的動能剛好能換成這一段高度。":
          E(i)>0?"閘太低，到這裡還有動能。不能把一瞬間的瓦數當作整段焦耳數。":"閘太高，滑車會先折返。第二段進場時已經比初速慢。";
        return {ok,note:msg+"  ΔE = "+pm(.45*E(i),3)+" J"};
      }
    };
  });

  register("em-polarization","從兩個功率畫出旋轉的場","量兩個不同的非零接收功率。把第一筆振幅送往 X 軸，第二筆送往 Y 軸，讓其中一路慢四分之一週期。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])>0);
    if(!r)return {need:"換兩個接收方向，兩次都不能完全收不到。"};
    const amp=r.map(s=>sqrt(s.ys[0]/100));
    const label=i=>5*(i+1)+" %",pts=grid(19,19,(i,j)=>[135+5*(i+1),120-5*(j+1)]);
    return {
      keys:r.map(s=>s.k),
      ask:"拉右上角還原兩軸的峰值振幅，每格 5%。點右側延遲線換路，讓場端點繞到最右邊時正向上走。",
      hint:"功率比是振幅比的平方。若 X 在峰頂，Y 正從零往上，哪一軸會晚四分之一週期才到峰頂？",
      axes:[axis("水平振幅",19,19,label),axis("垂直振幅",19,19,label),choice("較晚到峰頂",["X","Y"])],
      draw([i,j,k],t){
        const a=(i+1)*5,b=(j+1)*5,x=135,y=120,signY=k?-1:1;
        L(23,y,247,y,dim,2);L(x,13,x,227,dim,2);
        stops(x,y,235,y,20,5,9);stops(x,y,x,20,20,5,9);
        R(x-a,y-b,a*2,b*2,"none",steel,2);
        const at=h=>[x+a*cos(h),y+signY*b*sin(h)];
        P(curve(72,u=>at(2*PI*u)),mint,3);
        const [u,v]=at(t*2*PI);
        L(x,v,u,v,blue,1.8,true);L(u,y,u,v,gold,1.8,true);
        A(x,y,u,v,ink,2);C(u,v,4,mint);
        A(x+a,y-signY*12,x+a,y+signY*16,mint,3);
        for(const n of [0,1]){
          const h=n?161:62,col=n?gold:blue,s=r[n];
          W(360,h-31,(n?"Y · ":"X · ")+s.ys[0]+" %",col,18);
          L(281,h,451,h,col,3);post(281,h,col);post(451,h,col);
          if(k===n){R(309,h-18,108,36,bg,col,5);W(343,h,"T/4",col,18);}
        }
        W(364,212,label(i)+" / "+label(j),ink,17);
      },
      grips:([i,j,k])=>[pad(0,1,pts,mint),handle([2],391,k?161:62,()=>[i,j,1-k],gold,{tap:true,name:"換延遲支路"})],
      live:([i,j,k])=>"X "+label(i)+"    Y "+label(j)+"   "+(k?"Y":"X")+" + T/4",
      judge([i,j,k]){
        const right=[i,j].every((n,h)=>abs((n+1)/20-amp[h])<=.025001);
        const ok=right&&k===1;
        const msg=ok?"兩個振幅決定橢圓的寬和高，哪一軸落後則決定繞行方向。":
          !right?"再看包圍框。若振幅只有一半，接收功率只剩四分之一。":"包圍框對了，但最右邊的運動方向與要求相反。";
        return {ok,note:msg+"  Pₓ ≈ "+num((i+1)**2/4)+" %    Pᵧ ≈ "+num((j+1)**2/4)+" %"};
      }
    };
  });

  register("antenna-resonance","一根天線收兩台","找兩根不同總長的天線。每根增至原長的奇數倍，能否在 300 cm 內遇到相同長度？先試一短一長。",c=>{
    const q=s=>5*round(1500/s.ys[0]),odd=i=>1+2*i;
    const nodes=s=>list(7,i=>q(s)*odd(i));
    const common=(a,b)=>nodes(a).find(x=>x<=300&&nodes(b).includes(x));
    const r=pair(c.rows,(a,b)=>q(a)!==q(b)&&common(a,b));
    if(!r)return {need:"兩根需有共同的奇數倍長度，且不超過 300 cm。若找不到，讓長的總長正好是短的三倍。"};
    const [a,b]=r,required=common(a,b),heights=[61,179];
    const wheels=heights.map(y=>list(7,i=>turn(403,y,36,PI*1.25+i*PI/4)));
    const length=(i,k)=>odd(i)*q(r[k]),show=i=>"× "+odd(i);
    return {
      keys:r.map(s=>s.k),
      ask:"轉動兩個波節盤。各選一個奇數倍，讓兩根的開路端都放在相同高度，找出最短的共用桿長。",
      hint:"用 7500 除以頻率的 MHz 數，取最近的五公分刻度。從底部電流最大處開始，每隔半波長會再次遇到電流為零的位置。",
      axes:[axis("第一台奇數倍",7,7,show),axis("第二台奇數倍",7,7,show)],
      draw(a,t){
        for(const [k,h]of heights.entries()){
          const s=r[k],col=k?gold:blue,g=length(a[k],k),z=min(300,g);
          L(30,h,330,h,steel,4);stops(30,h,330,h,60,5,7);
          P(curve(96,u=>[30+u*z,h-27*cos(PI*u*z/(2*q(s)))]),col,2.7);
          for(let j=0;j<8;j++){
            const x=length(j,k);
            if(x<=300)post(30+x,h,col,3);
            const [u,v]=wheels[k][j];C(u,v,4,steel,dim);
          }
          if(g>300)A(322,h,343,h,red,2.5);else L(30+g,h-27,30+g,h+27,col,2);
          C(30+z*t,h-27*cos(PI*z*t/(2*q(s))),4,ink);
          L(403,h,...wheels[k][a[k]],col,3);
          C(403,h,20,bg,dim);W(403,h,odd(a[k]),col,18);
          W(99,h-41,s.ys[0]+" MHz",col,16);W(267,h-41,g+" cm",col,17);
        }
        L(330,28,330,208,dim,1.6,true);W(261,219,"300 cm",dim,16);
      },
      grips:()=>[rail(0,wheels[0],blue),rail(1,wheels[1],gold)],
      live:([i,j])=>odd(i)+" × "+q(a)+" cm = "+length(i,0)+" cm     "+odd(j)+" × "+q(b)+" cm = "+length(j,1)+" cm",
      judge([i,j]){
        const u=length(i,0),v=length(j,1),ok=u===required&&v===required;
        const msg=ok?"同一個開路端是兩個頻率的電流節點。兩者中至少有一個不是長桿的基頻。":
          u===v?"兩台都能共振，還有更短的共用節點。":"兩根的節點尚未重合。只能多接完整的半波長，不能任意補長。";
        return {ok,note:msg+"  L = "+u+" / "+v+" cm"};
      }
    };
  });

  register("compass-field","用兩個偏角找交會點","量兩個不同偏角。在相距 30 m 的南北兩站各放一個指示燈，朝向兩次量到的磁針紅端。小偏角放南站，大偏角放北站。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"再換一張外加磁場卡，記下第二個紅端方向。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r.map(s=>s.ys[0]*PI/180),f=x=>cos(x)/sin(x),E=30/(f(a)-f(b)),N=f(a)*E;
    const base=59,Y=39,pitch=5.8,position=(i,j)=>[base+pitch*j,Y+pitch*i],deg=(i,j,k)=>atan2(2*i,2*j-30*k)*180/PI;
    const m=i=>2*i+" m";
    return {
      keys:r.map(s=>s.k),
      ask:"圖上北向右，東向下。移動反光片，讓兩站都能照到它。座標從南站算起，每小格 2 m，取各方向最近的一格。",
      hint:"每個角都要從向右的北方順時針量。超過 90° 時，光線已經指向東南方。可沿兩站的短色線向前延伸。",
      axes:[axis("向東距離",32,29,m),axis("向北距離",46,1,m)],
      draw([i,j],t){
        for(let n=0;n<=46;n++)L(base+n*pitch,Y,base+n*pitch,Y+32*pitch,n%5?steel:dim,n%5?.7:1.4);
        for(let n=0;n<=32;n++)L(base,Y+n*pitch,base+46*pitch,Y+n*pitch,n%5?steel:dim,n%5?.7:1.4);
        const [x,y]=position(i,j);
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,u=base+15*pitch*k,angle=k?b:a;
          L(u,Y,x,y,col,1.8,true);
          const tip=turn(u,Y,39,angle);A(u,Y,...tip,col,3);post(u,Y,col,5);
          C(u+(x-u)*t,Y+(y-Y)*t,3.5,col);
          W(400,116+k*52,s.ys[0]+"°",col,18);
        }
        L(base,13,base+15*pitch,13,ink,1.7);L(base,8,base,18,ink,2);L(base+15*pitch,8,base+15*pitch,18,ink,2);
        W(190,14,"30 m",ink,16);
        A(374,32,428,32,ink,2.4);A(374,32,374,73,ink,2.4);
        W(447,32,"N",ink,18);W(374,89,"E",ink,17);
        W(27,31,"A",blue,17);W(400,139,"A",blue,16);W(400,191,"B",gold,16);
        R(x-12,y-12,24,24,bg,mint,3);
      },
      grips:([i,j])=>[handle([0,1],...position(i,j),(a,p,h)=>[snap(i+(p[1]-h[1])/pitch,32),snap(j+(p[0]-h[0])/pitch,46)])],
      live:([i,j])=>"A "+(!i&&!j?"—":num(deg(i,j,0),1)+"°")+"    B "+(!i&&j===15?"—":num(deg(i,j,1),1)+"°")+"    E "+m(i)+"    N "+m(j),
      judge([i,j]){
        const h=abs(2*i-E)<=1.00001,q=abs(2*j-N)<=1.00001,ok=h&&q;
        const msg=ok?"兩個偏角都沿各自的起點延伸，才能交會在同一塊反光片。":
          !h?"東向距離不對。圖上往下才是往東，兩站東向位置相同。":"東向已接近，北站是從南站再向右 30 m 開始量角。";
        return {ok,note:msg+"  E "+m(i)+"   N "+m(j)};
      }
    };
  });

  register("electromagnet","兩段線圈接力省電","找兩筆安匝數相同、發熱功率不同的記錄。把兩個繞組串聯套在同一未飽和鐵芯上，磁路條件不變。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]===b.ys[0]&&a.x!==b.x);
    if(!r)return {need:"換到更多匝、更小的電流，讓兩筆安匝數相同。可先試一半電流和兩倍匝數。"};
    const [a,b]=r,target=a.ys[0],resistance=s=>s.ys[1]/s.z**2,current=i=>i*.025;
    const force=([k,i])=>current(i)*(a.x+(k?b.x:-b.x));
    const loss=i=>current(i)**2*(resistance(a)+resistance(b));
    const meter=arc(367,112,85,.8*PI,2.2*PI,80);
    const direction=k=>k?"同向助磁":"反向抵銷";
    return {
      keys:r.map(s=>s.k),
      ask:"點右繞組的接頭翻接，轉表針選串聯電流。以最省電的方向恢復原安匝數，取最接近的一格，而且熱損要比原來兩筆都低。",
      hint:"同向時兩邊的匝數相加、流過同一股電流。每段先前的發熱功率除以原電流平方是它的電阻。",
      axes:[choice("右繞組接頭",[direction(0),direction(1)]),axis("串聯電流",80,0,i=>num(current(i),3)+" A")],
      draw([k,i],t){
        R(23,82,217,42,steel,dim,6);
        for(const [n,s]of r.entries()){
          const x=79+106*n,dir=n&&!k?-1:1,col=n?gold:blue,N=s.x/50;
          W(x,26,"N="+s.x,col,17);
          A(x-34*dir,57,x+34*dir,57,col,3);
          for(let j=0;j<N;j++){
            const u=x+13*(j-(N-1)/2);
            L(u-6*dir,71,u+6*dir,135,col,6);
          }
          const frac=current(i)**2/s.z**2;
          R(x-38,195,76,9,steel);
          R(x-38,195,76*min(1,frac)*t,9,frac>1?red:mint);
          W(x,219,num(current(i)**2*resistance(s),3)+" W",col,16);
        }
        for(const u of [-1,1])L(148,159+13*u,222,159+(k?u:-u)*13,u>0?ink:gold,3);
        P(meter,steel,8);
        for(const [n,p]of meter.entries()){
          const q=n%10?.95:.87;
          L(...p,367+(p[0]-367)*q,112+(p[1]-112)*q,dim,1.6);
        }
        L(367,112,...meter[i],mint,4);post(367,112,ink,5);
        W(367,185,num(current(i),3)+" A",ink,17);
        W(367,216,"NI = "+num(force([k,i]))+" A",mint,18);
      },
      grips:([k,i])=>[handle([0],185,159,()=>[1-k,i],gold,{tap:true,name:"翻轉右繞組接頭"}),rail(1,meter)],
      live:([k,i])=>direction(k)+"    NI = "+num(force([k,i]))+" A   P = "+num(loss(i),4)+" W",
      judge([k,i]){
        const e=force([k,i])-target,heat=loss(i);
        const ok=!!k&&abs(e)<=(a.x+b.x)*.0125001&&heat<min(a.ys[1],b.ys[1]);
        const msg=ok?"同向繞組一起出力。串聯電阻雖然變大，需要的電流更小，電流平方使熱損降下來。":
          !k?"兩段磁化正互相抵銷。先改繞組的相對方向。":
          e<0?"安匝數還不足，兩繞組流的是同一股電流。":"電流還可降低，同時檢查原來要維持的安匝數。";
        return {ok,note:msg+"  NI = "+num(force([k,i]))+" A   P = "+num(heat,3)+" W"};
      }
    };
  });
})(window.ProbeLab);
