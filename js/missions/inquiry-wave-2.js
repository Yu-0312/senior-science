/* Measured evidence, wave and thermal lab 2. Each setup uses only the public notebook. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {pi,tau,deg,clamp,round,num,pts,mix,polar,arc,scale,diamond,near,duo,triple,keys,unit,reading,verdict,mark,stroke}=kit.inquiryWave;

  register("calorimetry-mixing","把兩杯水浴再混一次",
    "留下兩筆平衡溫度，一筆低於目標，一筆高於目標。不再用原來的冷熱水，改用這兩杯配出 500 g。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-c.target)*(reading(b)-c.target)<0);
    if(!rows)return {need:"需要一杯比目標冷、一杯比目標熱。剛好等於目標不能用來夾出比例。"};
    rows.sort((a,b)=>reading(a)-reading(b));
    const [a,b]=rows.map(reading),temp=i=>mix(a,b,i/100);
    const live=([i])=>"#"+rows[0].n+" "+(500-5*i)+" g · #"+rows[1].n+" "+5*i+" g";
    const path=pts(100,(_,u)=>polar(240,160,120,pi*(1+u)));
    return {
      keys:keys(rows),
      ask:"兩管流率一樣，扳動切換閥分配供水時間。先取左杯、再取右杯，配出最接近的終溫，目標 "+unit(c.target,"°C")+"。",
      hint:"每格轉移 5 g。離目標較近的水浴需要多一些，兩份水的吸熱和放熱要一樣多。",
      axes:[axis("右杯供水時間占比",100,0,i=>i+"%")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        P(path,dim,4);
        for(let j=0;j<=100;j+=5)C(...path[j],2.5,ink);
        L(240,160,...path[i],gold,6);C(240,160,10,steel,gold);
        W(240,18,unit(c.target,"°C"),ink,19);
        for(const [j,r] of rows.entries()){
          const x=73+334*j,h=101*(j?i:100-i)/100,col=j?red:blue;
          R(x-37,54,74,101,bg,dim,3);R(x-34,155-h,68,h,j?"#723934":"#244863",col,2);
          W(x,31,unit(reading(r),"°C"),col,18);
          W(x,178,(j?5*i:500-5*i)+" g",col,18);
          P([[x+37*(j?-1:1),139],[240+58*(j?1:-1),139],[240+58*(j?1:-1),169]],col,4);
        }
        P([[144,165],[144,218],[336,218],[336,165]],ink,3);
        R(147,216-43*t,186,43*t,"#435069","none",2);
        L(147+186*(1-i/100),172,147+186*(1-i/100),216,ink,1.5,true);
        W(240,195,"500 g",ink,20);
      },
      live,
      judge([i]){
        const d=temp(i)-c.target,ok=Math.abs(d)<=(b-a)*.005+1e-8;
        return verdict(ok,unit(temp(i),"°C",2),ok?"兩杯的熱量交換相抵，已是最接近目標的配比。":d>0?"混合後偏熱，縮短較熱那杯的供水時間。":"混合後偏冷，熱水的份量還不夠。");
      }
    };
  });

  register("u-tube-manometer","溢水去了哪裡",
    "找一筆尚未溢出、一筆已超出管口的紀錄。右臂上升 35 mm 後不能再升，左臂會停在哪裡？",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-35)*(reading(b)-35)<0);
    if(!rows)return {need:"讓兩次所需升幅分別落在 35 mm 的上下兩側。"};
    rows.sort((a,b)=>reading(a)-reading(b));
    const [a,b]=rows,drop=(reading(a)*b.x/a.x+reading(b))-35,h=i=>35+i/4;
    const live=([i])=>"↓ "+unit(h(i),"mm")+" · V = "+unit(Math.max(0,h(i)-35),"mL");
    return {
      keys:keys(rows),
      ask:"拖左臂放大尺，標出較高壓差下的水面降幅。兩臂截面都為 10 cm²，順便看溢出的體積。",
      hint:"未溢出時，兩面高差是單臂升幅的兩倍。溢出後，總高差仍由壓差決定，右邊高度卻已固定。",
      axes:[axis("左臂降幅",48,0,i=>unit(h(i),"mm"))],
      grips:()=>[rail(0,line(48,87,38,87,218),gold)],
      draw([i],t){
        const y=38+3.75*i,z=97+2*h(i);
        scale(62,38,62,218,48,4,-9);
        for(let v=35;v<=47;v+=2)W(32,38+15*(v-35),v,dim,17);
        W(64,19,"mm",ink,18);
        L(87,y,158,z,gold,1.7,true);
        const path=[[181,38],[181,211],[288,211],[288,27]];
        P(path,ink,36);P(path,bg,30);
        P([[181,z],[181,211],[288,211],[288,27]],blue,27);
        L(160,z,202,z,gold,3);L(140,97,332,97,dim,1.7,true);
        L(272,27,311,27,mint,3);
        L(226,167,244,167,dim,1.3);
        W(202,19,b.x+" Pa",ink,18);
        P([[368,68],[368,181],[449,181],[449,68]],ink,2.4);
        if(h(i)>35){
          const water=(h(i)-35)*6*t;
          R(370,179-water,77,water,"#205679","none",1);
          P([[305,27],[410,27],[410,59]],blue,2.5);
        }
        W(408,207,unit(Math.max(0,h(i)-35),"mL"),blue,18);
      },
      live,
      judge([i]){
        const d=h(i)-drop,ok=Math.abs(d)<=.13;
        return verdict(ok,live([i]),ok?"左臂比右臂多走的那一段正好補上溢出的水量。":d<0?"兩邊水位差還不夠，右側不能再升，得由左側補足。":"落差過大，應先從總高差扣掉右側升幅。");
      }
    };
  });

  register("metal-specific-heat","熔冰天平",
    "量兩份水的平衡溫度。把第一份中的金屬擦乾，在不散熱的模型中放進 0°C 冰槽，會融出多少水？",c=>{
    const rows=duo(c);if(!rows)return {need:"換一份水量再量一次，兩次金屬都從 90°C 開始。"};
    const temp=reading(rows[0]);
    const capacity=rows.reduce((s,r)=>s+4.2*r.x*(reading(r)-20)/(90-reading(r)),0)/2;
    const weights=[2,4,6],grams=a=>weights.reduce((s,w,i)=>s+a[i]*w,0)+a[3]/20;
    const live=a=>"m = "+unit(grams(a),"g")+" · "+"細鏈 "+unit(a[3]/20,"g")+" · Q = "+unit(334*grams(a),"J",1);
    const X=i=>62+97*i,Y=n=>39+4*n;
    return {
      keys:keys(rows),
      ask:"點砝碼放上或取下，再下拉細鏈。預報融水量到 0.05 g 內。每克冰需 334 J，每節細鏈重 0.05 g。",
      hint:"水吸收的熱量除以金屬降溫幅度，求得整塊的熱容量。兩筆取平均，再從第一筆終溫降至冰點。",
      axes:[...weights.map(w=>choice(w+" g",["取下","放上"])),axis("右盤鏈節",40,4,i=>unit(i/20,"g"))],
      grips:()=>[...weights.map((w,i)=>handle([i],X(i),189,a=>{a[i]=1-a[i];return a;},gold,{tap:true,mark:false,radius:34,name:w+" g"})),
        rail(3,line(40,438,Y(0),438,Y(40)),gold)],
      draw(a,t){
        const n=a[3];
        W(85,21,unit(temp,"°C"),gold,18);
        W(243,21,unit(grams(a),"g"),gold,19);
        R(30,37,110,39,"#295575",blue,6);
        for(let k=0;k<5;k++)R(36+k*20,59,16,14,"#7199b1",ink,3);
        R(71,37,28,24,steel,gold,3);
        L(85,76,85,99,blue,2);
        C(85,78+t*25,4,blue);
        P([[37,92],[37,118],[133,118],[133,92]],ink,2.4);
        R(38,113,94,4,blue);
        L(35,123,313,123,dim,5);
        P([[157,151],[173,125],[189,151]],dim,2,steel,true);
        L(210,118,312,118,ink,2.5);
        for(const [i,w] of weights.entries()){
          const x=X(i);
          R(x-37,163,74,63,a[i]?"#4c4430":steel,a[i]?gold:dim,8);
          R(x-14,186-w*1.7,28,10+w*1.7,a[i]?bg:dim,a[i]?dim:ink,2);
          if(a[i])R(221+23*i,104-w*2,19,14+w*2,"#624829",gold,2);
          W(x,211,w+" g",ink,17);
        }
        P([[287,111],[287,56],[351,56]],steel,4);
        L(342,58,342,151,steel,6);L(326,151,358,151,dim,3);
        C(326,56,14,bg,dim,2);
        for(let i=0;i<11;i++)C(287,60+4.4*i,2.4,steel,gold,1);
        for(let k=0;k<n;k++)C(286+k%6*4,114-4*Math.floor(k/6),2.2,steel,gold,1);
        scale(405,Y(0),405,Y(40),40,5,-8);
        for(let k=0;k<=40;k+=10)W(378,Y(k),k/20,ink,17);
        for(let k=0;k<n;k++)C(438,Y(k),2.5,steel,gold,1);
        W(406,222,"g",dim,17);
      },
      live,
      judge(a){
        const d=grams(a)-capacity*temp/334,ok=near(d,0,.05);
        return verdict(ok,live(a),ok?"由水溫變化求得的熱容量，也能預報這塊金屬熔掉的冰。":d<0?"金屬冷卻還能放出更多熱，冰會多融一些。":"估得太多，別從最初的 90°C 再算一次。");
      }
    };
  });

  register("heat-conduction","在銅框上夾冷端",
    "維持 400 棒長度，只換慢棒量兩次傳熱功率。把同截面的 400 棒彎成隔熱矩形框，左下角加熱，冷端要夾在哪裡？",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x);
    if(!rows)return {need:"維持 400 棒長度，只換導熱係數 100 的棒長再量。"};
    const scalePower=rows.reduce((s,r)=>s+reading(r)*(r.x+4*r.z),0)/2;
    const point=l=>{
      if(l<=80)return [35,199-2*l];
      if(l<=220)return [35+2*(l-80),39];
      if(l<=300)return [315,39+2*(l-220)];
      return [315-2*(l-300),199];
    };
    const length=i=>5*(i+3),branches=i=>[length(i),440-length(i)];
    const power=i=>branches(i).reduce((s,L)=>s+scalePower/L,0);
    const miss=i=>Math.abs(power(i)-c.target),best=Math.min(...pts(82,miss));
    const live=([i])=>"↻ "+unit(length(i),"cm")+" · ↺ "+unit(440-length(i),"cm");
    return {
      keys:keys(rows),
      ask:"沿框移動冷夾，每格 5 cm。熱從兩路同時傳到夾子，溫差仍是 80 K。讓總功率最接近 "+unit(c.target,"W")+"。",
      hint:"每公分慢棒相當於 4 cm 快棒。用實測功率乘等效長度，除以框上各路長度，再把兩路功率相加。",
      axes:[axis("順時針路長",82,41,i=>unit(length(i),"cm"))],
      grips:()=>[rail(0,pts(82,i=>point(length(i))),gold)],
      draw([i],t){
        const d=length(i);
        P(pts(88,n=>point(5*n)),steel,16);
        P(pts(i+3,k=>point(5*k)),mint,6);
        P(pts(85-i,k=>point(440-5*k)),blue,6);
        for(let j=1;j<88;j++)C(...point(5*j),j%4?1.4:2.6,ink);
        for(const [k,v] of branches(i).entries()){
          const col=k?blue:mint,y=k?129:80,dist=t*v;
          C(...point(k?440-dist:dist),5,col,ink,1.3);
          W(408,y,k?"↺":"↻",col,22);W(408,y+23,unit(v,"cm"),col,18);
        }
        const [x,y]=point(d);
        R(x-11,y-11,22,22,bg,gold,4);R(25,189,20,20,red,ink,4);
        W(175,114,"ΔT = 80 K",dim,18);
        W(175,143,unit(c.target,"W")+" ?",gold,20);
        W(175,16,"140 cm",ink,17);
        W(407,38,"80 cm ↕",ink,17);
      },
      live,
      judge([i]){
        const ok=near(miss(i),best,1e-8);
        return verdict(ok,"Φ ≈ "+unit(power(i),"W",3),ok?"兩支分流的傳熱功率相加符合目標。對調長短路也有同樣效果。":power(i)>c.target?"靠近熱端的一路太短，傳熱太快。讓兩路長度更接近。":"兩路太接近等長。把冷夾往熱端靠，縮短一路。");
      }
    };
  });

  register("newton-cooling","茶杯換房間",
    "兩次巡檢相隔至少 5 分鐘。把茶從較早的紀錄接到 15°C 的房間，杯子和冷卻條件不變。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(a.x-b.x)>=5);
    if(!rows)return {need:"讓兩次巡檢至少相隔 5 分鐘，避免讀數只差一點。"};
    const [a,b]=rows.sort((u,v)=>u.x-v.x);
    const ratio=((reading(b)-22)/(reading(a)-22))**(5/(b.x-a.x));
    const T=i=>20+i/2,X=d=>23+7.45*d,expected=15+(reading(a)-15)*ratio;
    const live=([i])=>a.x+" min → "+(a.x+5)+" min · "+unit(T(i),"°C",1);
    return {
      keys:keys(rows),
      ask:"拉下方溫度計的液柱，預測換房後又過 5 分鐘的茶溫。取最近半度。",
      hint:"找每過 5 分鐘還剩幾成溫差。原紀錄都要先扣掉 22°C，換房後用新室溫當基準。",
      axes:[axis("五分鐘後茶溫",90,87,i=>unit(T(i),"°C",1))],
      grips:()=>[rail(0,line(90,X(5),174,X(50),174),gold)],
      draw([i],t){
        for(const [j,r] of rows.entries()){
          const y=42+54*j,col=j?blue:mint;
          R(X(0),y,X(reading(r)-22)-X(0),11,j?"#365579":"#31635e",col,2);
          W(56,y-20,"22°C",dim,17);
          W(212,y-20,r.x+" min",ink,18);
          W(382,y-20,unit(reading(r),"°C"),col,18);
        }
        L(X(0),39,X(0),173,ink,1.4,true);
        W(56,140,"15°C",dim,17);
        W(212,140,a.x+" + 5 min",ink,18);
        W(382,140,unit(T(i),"°C",1),gold,19);
        R(X(0),166,X(54)-X(0),16,bg,dim,8);
        const x=X(T(i)-15);
        R(X(0),169,x-X(0),10,"#cc6048","none",4);C(X(0),174,11,red,ink,1.5);
        L(x,158,x,190,gold,2.8);
        scale(X(0),190,X(50),190,100,10,7);
        for(let q=15;q<=65;q+=5)W(X(q-15),217,q,dim,17);
        W(447,218,"°C",ink,17);
        const u=X((T(i)-15)*t);
        L(u,156,u,163,gold,1.5);
      },
      live,
      judge([i]){
        const d=T(i)-expected,ok=Math.abs(d)<=.26;
        return verdict(ok,live([i]),ok?"同一段時間保留同樣比例的溫差，新的基準是 15°C。":d<0?"估得太冷，只有高出室溫的部分按比例縮小。":"估得太熱，別沿用原本的室溫。");
      }
    };
  });

  register("four-stroke-engine","修補作功紙帶",
    "量兩個不同轉速。第二次沿用轉速，但要維持第一次的平均功率，紙帶上的作功脈衝怎麼變？",c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);if(!rows)return {need:"再換一個轉速試車，才能比較兩種節拍。"};
    const [a,b]=rows,cycles=i=>4+i,J=j=>30+10*j,f=i=>cycles(i)/.4;
    const X=i=>63+350/cycles(i),Y=j=>205-.375*J(j);
    const sites=pts(6,i=>pts(45,j=>[X(i),Y(j),i,j])).flat();
    const live=([i,j])=>cycles(i)+" × "+unit(J(j),"J")+" / 0.40 s";
    return {
      keys:keys(rows),
      ask:"拖第一個作功峰，橫向改間距、縱向改每次淨功。0.40 s 內用第二筆的節拍，維持第一筆功率，取最近 10 J。",
      hint:"兩轉才作功一次。先求 0.40 秒有幾次作功，再把這段時間的總能量分給每一次。",
      axes:[axis("作功次數",6,0,i=>cycles(i)+" / 0.40 s"),axis("每次淨功",45,0,j=>unit(J(j),"J"))],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        const n=cycles(i),d=350/n,y=Y(j);
        for(let k=0;k<=4;k++)L(63+87.5*k,36,63+87.5*k,205,steel,1,true);
        for(const v of [30,130,230,330,430]){
          const yy=Y((v-30)/10);
          W(34,yy,v,dim,17);L(60,yy,441,yy,steel,1.15,true);
        }
        for(let k=1;k<=n;k++){
          const x=63+k*d,c=k<=n*t?mint:dim;
          L(x-d/2,202,x-d/2,193,blue,2);
          L(x,202,x,y,c,3);C(x,y,4,c);
        }
        L(63,205,413,205,ink,2);W(428,217,"0.4 s",dim,18);
        W(65,19,"J",gold,18);W(238,19,unit(reading(a),"kW",3),ink,19);
      },
      live,
      judge([i,j]){
        const rate=f(i),match=near(rate,b.ys[1],.001),ok=match&&near(J(j),reading(a)*1000/rate,5.001);
        return verdict(ok,live([i,j]),ok?"作功次數和每次能量的乘積，保住了原有功率。":!match?"先讓脈衝間距對上第二筆，轉速每分鐘要除以 120。":J(j)*rate>1000*reading(a)?"每次作功過多，峰太高。":"每次作功還不夠，注意把千瓦換成瓦。");
      }
    };
  });

  register("brownian-diffusion","兩粒之間的漂移",
    "取兩組互相獨立、平均位移皆為零的影片。若攝影機跟著其中一粒，另一群看起來會散多寬？",c=>{
    const rows=duo(c);if(!rows)return {need:"再取一段影片，記下第二個水平 RMS。"};
    const sigma=rows.map(reading),width=i=>i/10,X=x=>240+37.5*x;
    // Six equiprobable schematic positions have mean 0 and RMS 1.
    const q=Math.sqrt(.56),sample=[-1.2,-1,-q,q,1,1.2];
    const live=([i])=>"σₓ = "+unit(width(i),"μm");
    return {
      keys:keys(rows),
      ask:"把下方測量窗從中心向外張開，標出兩個水平位移之差的方均根。每格 0.1 μm。",
      hint:"兩個獨立且平均為零的位移相減，交叉項平均為零。先加兩個 RMS 的平方，再開根號。",
      axes:[axis("測量窗半寬",50,10,i=>unit(width(i),"μm"))],
      grips:()=>[rail(0,line(50,240,158,X(5),158),gold)],
      draw([i],t){
        const d=width(i)*37.5;
        L(240,19,240,198,dim,1.4,true);
        for(let j=0;j<2;j++){
          const y=32+42*j,col=j?blue:mint;
          L(43,y,437,y,steel,1);
          for(const x of sample)C(X(x*sigma[j]),y,4.5,col);
          W(35,y,"#"+rows[j].n,col,17);
        }
        R(240-d,107,2*d,79,"#233d52",gold,3);
        for(const [n,u] of sample.entries())for(const v of sample){
          const dx=u*sigma[0]-t*v*sigma[1];C(X(dx),115+n*12,3.6,ink);
        }
        scale(X(-5),197,X(5),197,20,2,6);
        for(let x=-4;x<=4;x+=2)W(X(x),219,x,dim,17);
        W(445,218,"μm",ink,17);
      },
      live,
      judge([i]){
        const diff=width(i)-Math.hypot(...sigma),ok=Math.abs(diff)<=.0501;
        return verdict(ok,live([i]),ok?"兩邊的隨機起伏都會增加相對位移的分散程度。":diff<0?"窗太窄，兩群的分散不會因為取差就彼此消去。":"窗太寬，方均根不是最遠兩點的距離。");
      }
    };
  });

  register("wave-types","繩結的下一瞬間",
    "在峰或谷附近拍三個相鄰繩結，讓左右等高。把兩小段近似為直線，兩側各有 100 N 張力。",
    c=>{
    const rows=triple(c,(a,b,d)=>a.i+1===b.i&&b.i+1===d.i&&reading(a)===reading(d)&&reading(a)!==reading(b));
    if(!rows)return {need:"試著在最高或最低的位置和左右各隔 0.5 m 拍一張。"};
    const [a,b,d]=rows,dh=(reading(a)-reading(b))/100;
    const force=200*dh/Math.hypot(b.x-a.x,dh),fx=i=>(i-5)/2,fy=j=>(j-10)/2;
    const points=pts(10,i=>pts(20,j=>[334+20*fx(i),122-17*fy(j),i,j])).flat();
    const live=([i,j])=>"Fₓ = "+unit(fx(i),"N")+" · Fᵧ = "+unit(fy(j),"N");
    return {
      keys:keys(rows),
      ask:"拖右圖箭頭，畫出中間繩結的合力。向右、向上為正，取最近 0.5 N。左圖已放大高度。",
      hint:"兩側張力沿繩向外拉。水平間隔用公尺，鉛直高度用公分，先統一單位再算分量。",
      axes:[axis("水平合力",10,7,i=>unit(fx(i),"N")),axis("鉛直合力",20,11,j=>unit(fy(j),"N"))],
      grips:()=>[pad(0,1,points,gold)],
      draw([i,j],t){
        const x=118,y=119-23*reading(b),k=2300*dh;
        L(22,119,218,119,dim,1.4,true);
        for(const s of [-1,1]){
          const end=[x+88*s,y-k];
          L(x,y,...end,blue,3);
          A(x,y,x+62*s*t,y-k*.7*t,mint,2.7);C(...end,5,ink);
        }
        C(x,y,6,gold);W(117,22,"T = 100 N",mint,17);
        W(119,213,"Δx = 0.5 m",dim,18);
        scale(284,207,284,37,20,2,6);scale(284,122,384,122,10,2,6);
        L(334,37,334,207,steel,1.5,true);
        for(const q of [-5,0,5])W(416,122-q*17,q+" N",dim,17);
        A(334,122,334+20*fx(i),122-17*fy(j),gold,3);
      },
      live,
      judge([i,j]){
        const ok=fx(i)===0&&near(fy(j),force,.251);
        return verdict(ok,live([i,j]),ok?"水平分量抵消，兩個鉛直分量把繩結拉回平衡線。":fx(i)!==0?"左右等高，兩股水平拉力應互相抵消。":fy(j)*force<=0?"看看兩側鄰點都在中間繩結的上方還是下方。":"鉛直分量要乘二。用真實的高度差除以那一段的長度。");
      }
    };
  });

  register("superposition","接上第二支振動箭頭",
    "保持第二支振幅，量兩個不同相位差的合振幅。用這兩次的長度校準相量圖。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x);
    if(!rows)return {need:"維持第二支的振幅，只轉相位差再量一次。"};
    const [a,b]=rows;
    const A1=+((reading(a)**2-reading(b)**2)/(2*a.x*(Math.cos(a.z*deg)-Math.cos(b.z*deg)))).toFixed(1);
    const amp=i=>(i+1)/2,X=x=>96+21*x,Y=y=>183-21*y;
    const point=(i,j)=>[X(A1+amp(i)*Math.cos(j*pi/6)),Y(amp(i)*Math.sin(j*pi/6))];
    const sites=pts(15,i=>pts(6,j=>[...point(i,j),i,j])).flat();
    const live=([i,j])=>"A₂ = "+unit(amp(i),"mm")+" · φ = "+j*30+"°";
    return {
      keys:keys(rows),
      ask:"在第一支箭頭末端拉出第二支，每格 0.5 mm，角距 30°。兩個同頻振動的合振幅要達 "+unit(c.target,"mm")+"。",
      hint:"用起點到最後箭頭尖端的直線長度判斷。角度越靠近反向，抵消越多。",
      axes:[axis("第二振幅",15,7,i=>unit(amp(i),"mm")),axis("兩振動夾角",6,4,j=>30*j+"°")],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        const pt=point(i,j),u=X(A1),v=Y(0);
        scale(X(-2),200,X(12),200,14,1,6);
        for(let d=0;d<=12;d+=3)W(X(d),219,d,ink,17);
        W(392,217,"mm",dim,18);
        for(const [x,y] of sites)C(x,y,2.3,steel);
        for(const [k,r] of rows.entries()){
          const angle=r.z*deg;
          L(X(0),v,X(A1+r.x*Math.cos(angle)),Y(r.x*Math.sin(angle)),k?dim:blue,1.4,true);
          W(411,69+k*42,unit(reading(r),"mm",3),k?dim:blue,17);
        }
        A(X(0),v,u,v,blue,4);A(u,v,...pt,gold,3.5);
        L(X(0),v,mix(X(0),pt[0],t),mix(v,pt[1],t),mint,1.8,true);
        C(X(0),v,4,mint);
        W(407,26,unit(c.target,"mm"),gold,20);
      },
      live,
      judge(a){
        const [x,y]=point(...a),out=Math.hypot(x-X(0),y-Y(0))/21,ok=near(out,c.target,.001);
        return verdict(ok,"A ≈ "+unit(out,"mm",3),ok?"首尾相接的直線距離和目標相同，振幅取合向量長度。":out<c.target?"合量太短，試讓兩支方向更接近。":"合量太長，檢查兩支能否多抵消一些。");
      }
    };
  });

  register("standing-wave","翻面拓印駐波",
    "量兩張照片的頻率，用它們校準波速。替新弦做一枚印模，每次翻面接印一個波腹。",c=>{
    const rows=duo(c);if(!rows)return {need:"再測另一張弦長和節點數不同的照片。"};
    const lengths=[120,80,150,100],N=[3,1,5,2],speed=rows.reduce((s,r)=>s+2*lengths[r.x]*reading(r)/N[r.x],0)/2;
    const f=reading(rows[0]),count=[4,3,5][c.variant],length=speed*count/(2*f);
    const span=i=>15+i,X=h=>44+4*h;
    const live=([i])=>"λ/2 = "+unit(span(i),"cm")+" · "+count+" × "+span(i)+" cm";
    return {
      keys:keys(rows),
      ask:"拉印模右端，翻面連印 "+count+" 個波腹。新弦長 "+unit(length,"cm")+"。要維持第一筆音高。",
      hint:"固定端也是節點。每兩個相鄰節點只隔半個波長，波速是兩倍節距乘頻率。",
      axes:[axis("波腹印模寬度",80,3,i=>unit(span(i),"cm"))],
      grips:()=>[rail(0,line(80,X(15),72,X(95),72),gold)],
      draw([i],t){
        const D=span(i),x=X(D),n=length/D;
        scale(X(0),79,X(95),79,19,2,7);
        for(let k=0;k<=80;k+=20)W(X(k),102,k,dim,17);
        W(436,101,"cm",dim,18);
        P(pts(42,(_,u)=>[X(u*D),72-38*Math.sin(pi*u)]),gold,4);
        L(44,72,x,72,dim,1.5);
        W(396,22,unit(f,"Hz"),ink,18);
        const u=Math.max(.001,Math.min(1,count*t/n));
        L(44,166,424,166,steel,2,true);
        P(pts(120,(_,s)=>[44+380*s*u,166-27*Math.sin(pi*n*s*u)]),mint,2.8);
        for(let j=0;j<=count&&j<=n;j++)C(44+380*j/n,166,4,blue);
        for(const end of [44,424])L(end,130,end,200,ink,4);
        W(234,217,unit(length,"cm"),ink,18);
      },
      live,
      judge([i]){
        const d=span(i)*count-length,ok=near(d,0,.1);
        return verdict(ok,live([i]),ok?"每次翻面剛好跨一個半波，兩個固定端都不動。":d<0?"還沒印到右端，印模太短，音高會偏高。":"尚未印滿指定波腹數就碰到右端了。");
      }
    };
  });

  register("doppler","音箱停下，換麥克風動",
    "用兩個音高量路旁收音。現在固定音箱，讓麥克風以 40 m/s 沿圓形軌道順時針運動。在哪一瞬間最能重現兩筆收音？",c=>{
    const rows=duo(c);if(!rows)return {need:"換個發射頻率，記下第二筆麥克風讀數。"};
    // The source is two radii left of the orbit centre. Positive radial
    // speed is toward the source. In screen coordinates +angle is clockwise.
    const a=i=>5*i*deg,at=i=>polar(303,120,87,a(i));
    const toward=i=>80*Math.sin(a(i))/Math.sqrt(5+4*Math.cos(a(i)));
    const wanted=rows.map(r=>340*(reading(r)/r.x-1));
    const error=i=>Math.max(...wanted.map(u=>Math.abs(toward(i)-u)));
    const best=Math.min(...pts(71,error));
    const live=([i])=>5*i+"° · "+"朝向音箱 "+unit(toward(i),"m/s",2);
    return {
      keys:keys(rows),
      ask:"沿軌道移動麥克風，選出兩個音高的收發頻率比都最接近原值的一格。金箭頭是實際速度，白箭頭是朝音箱的分量。",
      hint:"音箱固定時，朝音箱的速度分量是 u。收音頻率等於原音乘以 (340+u)/340。直接套用原車速會有些差距。",
      axes:[axis("沿軌道順時針角度",71,0,i=>5*i+"°")],
      grips:()=>[rail(0,pts(71,at),gold)],
      draw([i],t){
        const [x,y]=at(i),r=Math.hypot(129-x,120-y),u=toward(i);
        C(303,120,87,"none",dim,2);
        for(let j=0;j<72;j+=3)L(...polar(303,120,85,a(j)),...polar(303,120,j%9?89:94,a(j)),dim,1.5);
        C(303,120,4,steel,ink,1.6);L(303,120,x,y,steel,2);
        L(129,120,x,y,blue,1.8,true);C(mix(129,x,t),mix(120,y,t),3.5,blue);
        R(95,106,19,28,steel,mint,3);
        P([[114,112],[129,103],[129,137],[114,128]],mint,1.7,"#226057",true);
        for(const rad of [17,31,45])arc(129,120,rad,-.56,.56,mint,1.7,18);
        const [vx,vy]=polar(x,y,47,a(i)+pi/2);
        const px=x+47*(129-x)*u/(40*r),py=y+47*(120-y)*u/(40*r);
        L(px,py,vx,vy,dim,1.6,true);
        A(x,y,vx,vy,gold,3.2);
        if(Math.abs(u)>2)A(x,y,px,py,ink,2.5);
        for(const [k,b] of rows.entries()){
          const h=k?179:23;
          W(98,h,b.x+" Hz →",dim,17);
          W(98,h+27,b.values[0]+" Hz",blue,19);
        }
        W(433,57,5*i+"°",gold,17);
        W(422,213,unit(u,"m/s"),ink,17);
      },
      live,
      judge([i]){
        const ok=near(error(i),best,1e-8),u=toward(i);
        return verdict(ok,rows.map(r=>num(r.x*(1+u/340),2)).join(" / ")+" Hz",ok?"圓周運動中，只有朝向或離開音箱的速度分量改變收音頻率。":u<wanted[0]?"兩音的收發比都偏小。白箭頭朝向音箱的分量還不夠。":"收發比太高。速度大小固定，試著改變切線方向。");
      }
    };
  });

  register("beats","兩把差頻圓規",
    "先量兩個都聽得到拍音的設定。不要用消拍的讀值，找出標準音叉真正的頻率。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(b)>0);
    if(!rows)return {need:"兩次拍頻都不能是零。試試不同音高，看看頻差會增加還是減少。"};
    const f=i=>420+i*.5,X=v=>41+10*(v-420);
    const live=([i])=>"f = "+unit(f(i),"Hz")+" · |Δf| = "+rows.map(r=>num(Math.abs(f(i)-r.x))).join(" / ")+" Hz";
    return {
      keys:keys(rows),
      ask:"滑動中央的標準叉。兩段弧跨過的距離，都要和各自每秒的拍數相符。",
      hint:"拍頻只給出距離，標準叉可能在每個已知頻率的左邊或右邊。哪個位置能同時解釋兩筆？",
      axes:[axis("標準叉位置",80,68,i=>unit(f(i),"Hz"))],
      grips:()=>[rail(0,line(80,X(420),109,X(460),109),gold)],
      draw([i],t){
        const x=X(f(i));
        scale(41,109,441,109,40,5,8);
        for(const [j,r] of rows.entries()){
          const sign=j?1:-1,z=X(r.x),y=109+sign*13,col=j?mint:blue;
          P(pts(44,(_,u)=>[mix(z,x,u),y+sign*52*Math.sin(pi*u)]),col,2.5);
          C(z,y,5,col);
          for(let k=0;k<reading(r);k++)C(61+k*9,109+sign*81,2.8,k<reading(r)*t?col:steel);
          W(220,109+sign*81,r.x+" Hz · "+reading(r)+" Hz",col,18);
        }
        P([[x-9,75],[x-9,103],[x,111],[x+9,103],[x+9,75]],gold,4);
        L(x,110,x,142,gold,4);
        W(380,219,unit(f(i),"Hz"),gold,19);
      },
      live,
      judge([i]){
        const bad=rows.find(r=>!near(Math.abs(f(i)-r.x),reading(r),.001)),ok=!bad;
        return verdict(ok,live([i]),ok?"兩筆非零拍頻就能找回標準音，不必先碰到消拍。":unit(bad.x,"Hz")+" · "+(Math.abs(f(i)-bad.x)>reading(bad)?"兩音離得太遠，拍音會比實測快。":"這一段距離不夠，拍音會比實測慢。"));
      }
    };
  });

  register("resonance-tube","兩支管同一個音",
    "各量一支兩端開管和單端閉管。用同一種空氣位移波形，替兩種管件找出同音的端點。",c=>{
    const rows=duo(c,(a,b)=>(a.x<3)!==(b.x<3));
    if(!rows)return {need:"需要兩種開口方式各一次。各量一個基音，管長不必相同。"};
    const Ls=[40,60,80,25,40,50],speed=rows.reduce((s,r)=>s+(r.x<3?2:4)*Ls[r.x]*reading(r),0)/2;
    const f=reading(rows[0]),lambda=speed/f,X=l=>28+2.5*l,Y=l=>17+3.75*l,open=i=>2*(i+1),closed=j=>54-j;
    const live=([i,j])=>"L₁ = "+unit(open(i),"cm")+" · L₂ = "+unit(closed(j),"cm");
    return {
      keys:keys(rows),
      ask:"橫管左端、直管頂端開放。拉橫管右端，再從 55 cm 管底推入活塞，讓兩管基音都等於第一筆 "+unit(f,"Hz")+"。",
      hint:"圖上是空氣的位移。開口是波腹，封蓋是節點。找符合各自邊界的最短正長度。",
      axes:[axis("兩端開管",53,7,i=>unit(open(i),"cm")),axis("底部塞入長度",53,45,i=>unit(i+1,"cm"))],
      grips:()=>[rail(0,line(53,X(2),103,X(108),103),mint),rail(1,line(53,374,Y(54),374,Y(1)),gold)],
      draw([i,j],t){
        const a=open(i),b=closed(j),dx=X(a),dy=Y(b);
        for(const s of [-1,1]){
          L(X(0),103+38*s,dx,103+38*s,mint,3);
          L(dx,103+38*s,dx+7,103+41*s,mint,4);
          P(pts(72,(_,u)=>[X(108*u),103+s*29*Math.cos(216*pi*u/lambda)]),s>0?blue:steel,2.3);
          L(374+32*s,Y(0),374+32*s,Y(55),ink,2.6);
          P(pts(60,(_,u)=>[374+s*23*Math.cos(110*pi*u/lambda),Y(55*u)]),s>0?blue:steel,2.3);
        }
        R(347,dy,54,Y(55)-dy,"#253949","none",1);
        L(374,dy,374,Y(55),dim,7);
        L(342,dy,406,dy,gold,6);
        L(X(0),103,X(108),103,dim,1,true);
        C(dx,103+29*Math.cos(t*tau)*Math.cos(a*tau/lambda),4,ink);
        C(374+23*Math.cos(t*tau)*Math.cos(b*tau/lambda),dy,4,ink);
        scale(X(0),158,X(108),158,54,5,6);
        for(let n=0;n<=100;n+=20)W(X(n),181,n,dim,17);
        scale(418,Y(0),418,Y(55),55,5,-8);
        for(let n=0;n<=50;n+=10)W(448,Y(n)+1,n,dim,17);
        W(155,25,unit(f,"Hz"),ink,19);
        W(87,215,"↔ "+unit(a,"cm"),mint,17);
        W(235,215,"↕ "+unit(b,"cm"),gold,17);
      },
      live,
      judge([i,j]){
        const a=near(2*open(i),lambda,.51),b=near(4*closed(j),lambda,.51);
        return verdict(a&&b,live([i,j]),a&&b?"開管容納半波，閉管只需四分之一波，所以同音。":!a?"橫管兩個開口要在相鄰的位移波腹。":"直管活塞要在第一個空氣不動的位置。");
      }
    };
  });

  register("reflection-boundary","接力回波",
    "選兩張路徑板，量到的峰高絕對值不要相同。把第一張的回波原封不動送進第二張，第二張不再另發波。",c=>{
    const N=[2,2,3,2,3],rows=duo(c);
    if(!rows)return {need:"另一張板也要量回波，記得分清峰高和方向。"};
    const [a,b]=rows,answer=reading(a)*Math.sign(reading(b)),n=N[a.x]+N[b.x];
    const X=i=>55+52*i,Y=j=>119-(j-6)*12;
    const sites=pts(7,i=>pts(12,j=>[X(i),Y(j),i,j])).flat();
    const live=([i,j])=>"t = "+unit(i/10,"s")+" · y = "+unit(j-6,"cm");
    return {
      keys:keys(rows),
      ask:"每個 F 或 O 含反射和到下一站的路程，各花 0.1 s。把最後的脈衝拖到正確時刻與有正負號的高度。",
      hint:"固定端 F 會翻轉，自由端 O 不翻。第二張板只改方向，不會把第一張的高度換成自己的標籤。",
      axes:[axis("回波到達時刻",7,2,i=>unit(i/10,"s")),axis("脈衝高度",12,6,j=>unit(j-6,"cm"))],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        for(let d=0;d<=7;d++){
          const x=X(d);L(x,43,x,194,steel,1.3,true);
          W(x,216,num(d/10,1),dim,17);
        }
        for(const n of [0,3,6,9,12]){
          W(25,Y(n),n-6,dim,17);L(46,Y(n),444,Y(n),n===6?dim:steel,1.6);
        }
        W(28,20,"cm",ink,17);W(458,216,"s",ink,17);
        const x=X(i);
        P([[x-24,119],[x,Y(j)],[x+24,119]],gold,3.2);
        const paths=["FF","OF","FOO","OO","FOF"];
        const route=paths[a.x]+paths[b.x];
        for(let k=0;k<n;k++){
          const x=96+k*52,col=k<N[a.x]?blue:mint;
          R(x-17,10,34,24,steel,k<n*t?col:"none",4);
          W(x,22,route[k],col,18);
        }
      },
      live,
      judge([i,j]){
        const ok=i===n&&j-6===answer;
        return verdict(ok,live([i,j]),ok?"反射次數決定時間，固定端的次數決定回波方向。":i!==n?"把兩張板的所有反射都算進路程。":Math.abs(j-6)!==Math.abs(answer)?"路徑沒有損耗，峰高大小和第一筆相同。":"峰谷顛倒了，再看第二張板會翻幾次。");
      }
    };
  });

  register("sound-intensity","兩個舞台輪流試音",
    "在草地上用兩種台數各量一次。把這兩組音箱放到相距 9 m 的舞台上。只開一邊時，哪個座位兩次都聽到 65 dB？",c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);
    if(!rows)return {need:"另換一組音箱台數，距離可自行選擇。"};
    const X=i=>100+15*(i/4-4),Y=j=>208-15*(1+j/4),dist=([i,j],k)=>Math.hypot(i/4-4-9*k,1+j/4);
    const levels=a=>rows.map((r,k)=>reading(r)+20*Math.log10(r.z/dist(a,k)));
    const live=a=>"A "+unit(dist(a,0),"m")+" · B "+unit(dist(a,1),"m");
    return {
      keys:keys(rows),
      ask:"移動金色座位，讓兩座舞台單獨發聲時都在 65 ± 0.3 dB。線段是到舞台的距離，虛線弧上各點等響。",
      hint:"同一舞台每多 6 dB，可以退到約兩倍遠。把兩筆試音距離各自乘上 10 的（原聲級減 65）/20 次方，找兩個圓的交點。",
      axes:[axis("相對 A 水平距離",68,34,i=>unit(i/4-4,"m")),axis("離舞台線",46,2,j=>unit(1+j/4,"m"))],
      grips:([i,j])=>[handle([0,1],X(i),Y(j),(_,[x,y],[u,v])=>[round(i+(x-u)/3.75,68),round(j+(v-y)/3.75,46)],gold)],
      draw(a,t){
        const x=X(a[0]),y=Y(a[1]);
        for(let i=0;i<=68;i+=4)L(X(i),Y(0),X(i),Y(46),steel,1,true);
        for(let j=0;j<=46;j+=4)L(X(0),Y(j),X(68),Y(j),steel,1,true);
        L(28,208,306,208,dim,2);W(168,224,"9 m",ink,17);
        for(const [k,r] of rows.entries()){
          const z=100+k*135,c=k?blue:mint,d=dist(a,k),h=k?135:29;
          L(z,208,x,y,c,2.5);
          const theta=Math.atan2(y-208,x-z);
          for(let n=-24;n<24;n+=2){
            const q=polar(z,208,15*d,theta+n*.025),p=polar(z,208,15*d,theta+(n+1)*.025);
            if([p,q].every(([u,v])=>u>14&&u<314&&v>11&&v<201))L(...p,...q,c,2);
          }
          if((t<.5?0:1)===k){
            const p=clamp(2*t-k);C(mix(z,x,p),mix(208,y,p),4,c);
          }
          for(let i=0;i<r.x;i++)R(z+10*(i-(r.x-1)/2)-4,201,8,12,steel,c,1);
          W(z,224,k?"B":"A",c,17);
          W(395,h,(k?"B × ":"A × ")+r.x,c,19);
          W(395,h+26,unit(r.z,"m")+" · "+unit(reading(r),"dB"),ink,17);
          W(395,h+57,"↔ "+unit(d,"m"),c,19);
        }
        L(330,109,460,109,dim,1.7);
      },
      live,
      judge(a){
        const db=levels(a),k=db.findIndex(v=>Math.abs(v-65)>.3+1e-9),ok=k<0;
        return verdict(ok,db.map(v=>unit(v,"dB")).join(" / "),ok?"兩條等聲線在座位相交。音箱較多的舞台要離座位更遠。":(k?"B · ":"A · ")+(db[k]>65?"這邊太響，座位要離這座舞台更遠。":"這座舞台的聲音太弱，要靠近一些。"));
      }
    };
  });

  register("air-column-resonance","隔一峰的方向",
    "用同一支音叉量到兩個滿格峰。把水面當作固定起點，在同一相位的位移圖上找出再下一個共鳴的管口。",c=>{
    const rows=duo(c,(a,b)=>reading(a)===1&&reading(b)===1);
    if(!rows)return {need:"在管口找到兩次完全的位移波腹。只差一點時，再調一格水位比較。"};
    const [a,b]=rows.map(r=>r.x).sort((a,b)=>a-b),half=b-a;
    const X=l=>51+2.5*l,len=i=>80+2.5*i,y=j=>j?79:157;
    const signs=["朝水面","離開水面"];
    const sites=pts(30,i=>pts(1,j=>[X(len(i)),y(j),i,j])).flat();
    const live=([i,j])=>"L = "+unit(len(i),"cm")+" · "+signs[j];
    return {
      keys:keys(rows),
      ask:"水面旁的第一個波腹正往外偏。把延長管口放到下一個峰，往上拖表示向外偏，往下表示向水面偏。",
      hint:"上下畫的是縱向位移，不是管子的形狀。相鄰兩個波腹隔半個波長，同一時刻的位移方向相反。",
      axes:[axis("水面到管口",30,5,i=>unit(len(i),"cm")),choice("空氣位移",signs)],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        const x=X(len(i)),dir=j?1:-1;
        R(22,64,29,108,steel,blue,2);
        for(let k=0;k<6;k++)L(25,76+16*k,47,76+16*k,blue,2);
        for(const s of [-1,1]){
          const v=118+54*s;
          L(51,v,X(b),v,dim,4);L(X(b),v,x,v,gold,3);
          L(x,v,x+8,v+4*s,gold,3);
          L(X(80),118+39*s,X(155),118+39*s,dim,1.5,true);
        }
        L(51,118,X(155),118,dim,1.5);
        P(pts(80,(_,u)=>[X(b*u),118-39*Math.sin(pi*b*u/half)]),mint,3);
        for(const [k,l] of [a,b].entries()){
          const h=k?-1:1;
          C(X(l),118-39*h,4,mint);
          A(X(l)-16*h,42,X(l)+16*h,42,mint,3);
          W(X(l),20,unit(l,"cm"),mint,17);
        }
        const q=Math.max(x,332);
        L(q,46,x,62,gold,1.4,true);
        A(q-18*dir,42,q+18*dir,42,gold,3);W(q,20,unit(len(i),"cm"),gold,17);
        L(x,118,x,118-39*dir*t,gold,2.4);
        scale(X(0),190,X(155),190,31,5,7);
        for(let k=0;k<=150;k+=25)W(X(k),215,k,dim,17);
        W(458,215,"cm",ink,17);
      },
      live,
      judge([i,j]){
        const right=near(len(i),b+half,.01),ok=right&&j===1;
        return verdict(ok,live([i,j]),ok?"管口每過一個波腹就改向一次。相隔兩個峰距，方向又和第一峰相同。":!right?"量過的峰距應能原封不動地再接一次。":"管口是波腹，但它和左邊相鄰的波腹不會一起往同一側偏。");
      }
    };
  });

  register("string-wave-speed","接縫另一側的波峰",
    "張力不變，換線密度量兩個波速。將兩條長弦依序接好，從 A 射入向上的脈衝。波峰過接縫後，透射波和反射波會在哪？",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:"留下同一個張力設定，改裝另一種線密度的弦再測。"};
    const [v,w]=rows.map(reading),H=c.target/50;
    const dist=i=>5+i,gain=j=>.3+.05*j,X=x=>140+5*x,Y=a=>151-76*a;
    const live=([i,j])=>"透射距離 "+unit(dist(i),"cm")+" · "+"透射高度 "+unit(H*gain(j),"mm")+" · "+"反射高度 "+unit(H*(gain(j)-1),"mm");
    return {
      keys:keys(rows),
      ask:"反射波在接縫左邊 20 cm。拖右側金色波峰，預測同時的距離和高度。入射峰高 "+unit(H,"mm")+"，兩弦張力相同，取最近一格。",
      hint:"距離比等於波速比。接縫兩側位移和斜率都連續，透射峰高是入射的 2vB/(vA+vB) 倍。透射減入射就是反射，負號表示倒轉。",
      axes:[axis("透射峰離接縫",55,3,i=>unit(dist(i),"cm")),axis("透射峰高",28,27,j=>unit(H*gain(j),"mm"))],
      grips:([i,j])=>[handle([0,1],X(dist(i)),Y(gain(j)),(_,[x,y],[u,z])=>[round(i+(x-u)/5,55),round(j+(z-y)/3.8,28)],gold)],
      draw([i,j],t){
        const h=gain(j),d=dist(i);
        for(const [k,r] of rows.entries())L(k?X(0):14,Y(0),k?460:X(0),Y(0),k?blue:mint,2+Math.sqrt(r.x));
        L(X(0),25,X(0),194,dim,1.8,true);
        scale(X(0),166,X(60),166,60,5,6);
        for(let n=0;n<=60;n+=10)W(X(n),187,n,dim,17);
        W(73,23,"A · "+unit(H,"mm"),mint,17);
        W(284,219,"B · "+unit(d,"cm")+" · "+unit(h*H,"mm"),gold,18);
        for(const [s,amplitude,col] of [[-20,h-1,mint],[d,h,gold]]){
          L(X(s),Y(0),X(s),Y(amplitude),col,1.5,true);
          const shape=pts(40,(_,u)=>{
            const z=2*u-1;
            return [X(s*(.13+.87*t)+z*.12*Math.abs(s)),Y(amplitude*(1+Math.cos(pi*z))/2)];
          });
          P(shape,col,3);
        }
        P(pts(32,(_,u)=>[X(-20+2.4*(2*u-1)),Y(Math.sin(pi*u)**2)]),dim,1.6);
        A(X(-21),55,X(-6),55,mint,2);
        diamond(X(-20),Y(h-1),4,mint);
      },
      live,
      judge([i,j]){
        const nearDist=near(dist(i),20*w/v,.5),nearHeight=near(gain(j),2*w/(v+w),.025);
        return verdict(nearDist&&nearHeight,live([i,j]),!nearDist?"左右經過的時間相同。先比較哪邊傳得更快。":!nearHeight?"若 B 弦較慢，反射峰會倒轉。檢查透射和入射的高度差。":"兩邊花一樣的時間。往慢弦時反射波倒轉，往快弦時反射波直立。");
      }
    };
  });

  register("sound-properties","補回被裁去的高音譜線",
    "從第二次以上的諧波各量一根奇次和偶次。根據這兩筆證據，延伸到頻譜儀右邊量不到的區域。",
    c=>{
    const rows=duo(c,(a,b)=>a.x>1&&b.x>1&&a.x%2!==b.x%2);
    if(!rows)return {need:"基頻在三種波形都一樣。另取一根奇次與一根偶次，也要保留量到的零。"};
    const amplitude=(n,k)=>k===1||k===2&&n%2?1/n:0;
    const fits=[0,1,2].filter(k=>rows.every(r=>near(reading(r),amplitude(r.x,k),.0001)));
    if(fits.length!==1)return {need:"這兩筆還不能分出奇次和偶次的規則，換一組再看。"};
    const X=n=>-23+50*n,Y=v=>184-278*v,F=i=>i*.005;
    const live=([i,j])=>"A₈ = "+num(F(i),3)+" · A₉ = "+num(F(j),3);
    return {
      keys:keys(rows),
      ask:"拖兩根金柱。第八次混入反相 0.04，第九次混入同相 0.02。補出混合後的振幅大小。",
      hint:"把每筆次數乘上實測振幅。比較奇偶次的乘積是接近 1 還是 0，先延伸規則，再同相相加、反相相減取絕對值。",
      axes:[axis("第八次振幅",32,32,i=>num(F(i),3)),axis("第九次振幅",32,32,i=>num(F(i),3))],
      grips:()=>[rail(0,line(32,X(8),184,X(8),60),gold),rail(1,line(32,X(9),184,X(9),60),gold)],
      draw([i,j],t){
        L(57,184,337,184,dim,2);L(349,184,455,184,dim,2);
        for(let n=2;n<=9;n++){
          const x=X(n),r=rows.find(r=>r.x===n),col=n>=8?gold:n%2?mint:blue;
          W(x,n>=8?204:212,n,col,18);
          if(n<8){
            L(x,45,x,184,steel,1.5,true);
            if(r){
              const h=reading(r);
              if(h>0)R(x-9,Y(h),18,184-Y(h),col);
              else diamond(x,184,6,col);
              W(x,23,num(h,3),col,17);
            }
          }else{
            const f=F(n===8?i:j),h=775*f;
            R(x-10,60,20,124,bg,steel,3);
            if(h)R(x-8,184-h,16,h,gold);
            W(x,224,num(f,3),col,17);
          }
        }
        W(31,212,"n",dim,18);W(31,23,"A",ink,18);
        W(322,60,".16",dim,16);
        for(let k=0;k<=4;k++)L(345,184-31*k,454,184-31*k,dim,1,true);
        W(370,23,"−0.04",violet,17);W(437,23,"+0.02",violet,17);
        L(55,39,298,39,steel,1.5);L(352,39,452,39,gold,1.5);
      },
      live,
      judge([i,j]){
        const good=(v,n)=>near(F(v),Math.abs(amplitude(n,fits[0])+(n===8?-.04:.02)),.0025);
        const even=good(i,8),odd=good(j,9),ok=even&&odd;
        return verdict(ok,live([i,j]),ok?"奇偶次的分布和高頻衰減都延續了實測的規則。":!even?"先看偶次有沒有訊號，再算反相抵消後剩下的振幅。":"只用奇次的紀錄推第九次，別把振幅原樣複製。");
      }
    };
  });

// The nuisance tone is a signed, coherent sinusoid. Scope traces show
  // one cycle per channel. The student's oscillator has a common time base.
  kit.inquiry.revise("sound-properties","只消掉錄音裡的雜音",
    "基頻 220 Hz。量一根高次奇諧波和一根偶諧波，再把次數各加二錄音。原有分音都從零往上起振，其中一軌混入同頻雜音。",c=>{
    const rows=duo(c,(a,b)=>a.x>1&&b.x>1&&a.x%2!==b.x%2);
    if(!rows)return {need:"在第二到第七次之間，各量一根奇次與偶次。振幅為零也要保留。"};
    // A reproducible interference source made only from the measured pair.
    // If both channels were silent a tone is still audible on the second.
    const audible=rows.filter(r=>reading(r)>0);
    const band=audible[0]||rows[1],other=rows.find(r=>r!==band);
    const leak=(audible.length===2?-1:1)*(other.x+4+2*audible.length)/40;
    const actual=r=>Math.round(reading(r)*r.x)/(r.x+2);
    const recorded=r=>actual(r)+(r===band?leak:0);
    const gain=i=>(i-20)/40,amp=i=>(i>20?"+":"")+num(gain(i),3);
    const X=204,Y=118,width=252,mag=160;
    const points=pts(7,i=>pts(40,j=>[X+2*width/(i+3),Y-mag*gain(j),i,j])).flat();
    const live=([i,j])=>{
      const out=rows.map(r=>num(recorded(r)+(i+3===r.x+2?gain(j):0),3));
      return "n = "+(i+3)+" · "+unit(220*(i+3),"Hz")+" · A = "+amp(j)+" · 修補後 "+out.join(" / ");
    };
    return {
      keys:keys(rows),
      ask:"左圖 n 是高兩階的錄音，各自放大一週期。A 是先前實測，↕ 是錄音峰谷差。拖右圖第一個峰或谷，只抵消雜音。",
      hint:"同奇偶的諧波，次數乘振幅約為同一個數。先推算高兩階的振幅。錄音取峰谷差的一半，起頭往下就取負。還要補多少？",
      axes:[axis("補償頻率",7,7,i=>unit(220*(i+3),"Hz")),axis("起振方向與振幅",40,40,amp)],
      grips:()=>[pad(0,1,points,gold)],
      draw([i,j],t){
        for(const [k,r] of rows.entries()){
          const y=60+119*k,u=recorded(r),col=k?violet:blue;
          R(7,y-52,160,104,"#10283d",steel,6);
          W(35,y-35,"n="+(r.x+2),col,18);
          W(110,y-35,"A"+"₀₁₂₃₄₅₆₇"[r.x]+"="+r.values[0],ink,17);
          L(16,y,158,y,dim,1.3);
          L(51,y-21,51,y+21,steel,1.5,true);
          L(121,y-21,121,y+21,steel,1.5,true);
          // Independent vertical zoom preserves the sign even at a near-null.
          const phase=Math.abs(u)<1e-9?0:Math.sign(u);
          P(pts(60,(_,x)=>[16+140*x,y-phase*17*Math.sin(tau*x)]),col,3);
          if(t<1)C(16+140*t,y-phase*17*Math.sin(tau*t),3.5,ink);
          W(87,y+35,"↕ "+num(Math.abs(2*u),3),ink,18);
        }
        R(179,26,289,184,"#10283d",steel,6);
        for(let k=1;k<8;k++)L(X+width*k/8,35,X+width*k/8,201,steel,1.3);
        for(const a of [-.5,-.25,.25,.5])L(X,Y-mag*a,X+width,Y-mag*a,steel,1.3);
        L(X,35,X,201,dim,1.8);
        A(X,Y,463,Y,dim,1.8);
        W(192,Y-62,"+",ink,19);W(192,Y+62,"−",ink,19);
        const u=gain(j),n=i+3;
        const trace=x=>[X+width*x,Y-mag*u*Math.sin(n*x*pi/4)];
        P(pts(128,(_,x)=>trace(x)),gold,3);
        L(X+2*width/n,Y-mag*u,X+2*width/n,Y,gold,1.6,true);
        for(let k=3;k<=10;k++)C(X+2*width/k,Y,2,ink);
        if(t<1)C(...trace(t),4,ink);
        W(324,14,220*n+" Hz   ·   A="+amp(j),gold,18);
        W(205,225,"0",dim,17);W(388,225,"T₁/8 ≈ 0.57 ms",ink,17);
      },
      live,
      judge([i,j]){
        const right=i+3===band.x+2,error=leak+(right?gain(j):0),ok=right&&near(error,0,1e-7);
        const value=live([i,j]);
        return verdict(ok,value,ok?"兩軌都符合實測的衰減規律。雜音和補償波相消，原音的諧波仍保留。":
          !right?"這個頻率沒有對準雜音。用基頻 220 Hz 乘上需要修補的次數。":
          gain(j)*leak>=0?"這一軌的差異沒有縮小。過零時要朝哪一側起振？":
          Math.abs(gain(j))>Math.abs(leak)?"抵消過頭，殘差已反相。把峰或谷拉近中線。":
          "原來的雜音還有一部分。頻率和方向正確，再比較振幅。");
      }
    };
  });

  register("echo-ultrasound","把盲區折出來",
    "量到一塊回波太早的板和一塊能收到的板。換成兩臂各長 18 cm 的收發頭，在原位置開始對稱張開。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)<2)!==(reading(b)<2));
    if(!rows)return {need:"先找一筆小於 2 ms，另一筆在接收窗內。看板子能不能移得更近或更遠。"};
    const [a,b]=rows.slice().sort((a,b)=>a.x-b.x);
    const L0=18,theta=i=>3*i*deg,span=i=>L0*Math.sin(theta(i)),lift=i=>L0*(1-Math.cos(theta(i)));
    const time=(r,i)=>reading(r)*Math.hypot(r.x+lift(i),span(i))/r.x;
    const tip=i=>polar(201,31,76,pi/2-theta(i));
    const inside=i=>time(a,i)>=2&&time(b,i)<=3.65;
    const Y=r=>31+3.05*(L0+r.x),X=i=>201+3.05*span(i),height=i=>31+3.05*(L0-lift(i));
    const live=([i])=>3*i+"° · ↔ "+unit(2*span(i),"cm")+" · ↑ "+unit(lift(i),"cm")+" · "+unit(time(a,i),"ms",3)+" / "+unit(time(b,i),"ms",3);
    return {
      keys:keys(rows),
      ask:"兩塊板分開試，探頭自動對準反射點。抓住右臂張開，找兩次回波都在 2.00～3.65 ms 內的最小角度。",
      hint:"張開後，探頭也會上升。單程斜路的兩股是新板距和探頭間距的一半。用原往返時間乘上新舊路長比。",
      axes:[axis("單臂偏角",30,0,i=>3*i+"°")],
      grips:()=>[rail(0,pts(30,tip),gold)],
      draw([i],t){
        arc(201,31,76,0,pi,steel,1.7);L(201,31,201,Y(b),dim,1.3,true);
        for(let k=0;k<=30;k+=5)L(...polar(201,31,71,theta(k)),...polar(201,31,79,theta(k)),dim,2);
        L(80,height(0),322,height(0),dim,1.2,true);
        for(const [j,r] of [b,a].entries()){
          const col=j?mint:blue,y=Y(r),u=t<.5?2*t:2-2*t;
          P([[X(-i),height(i)],[201,y],[X(i),height(i)]],col,2.4);
          R(104,y,194,5,steel,col,2);W(58,Math.min(222,y+(j?-10:10)),unit(r.x,"cm"),col,17);
          C(mix(X(t<.5?-i:i),201,u),mix(height(i),y,u),4,col);
          const yc=j?104:162;
          W(398,yc,unit(r.x,"cm"),col,17);
          W(398,yc+24,unit(time(r,i),"ms",3),ink,18);
        }
        L(X(i),height(i),...tip(i),gold,3);
        for(const s of [-1,1]){
          const x=X(i*s),y=height(i);
          L(201,31,x,y,s<0?mint:gold,5);
          R(x-9,y-8,18,16,steel,s<0?mint:gold,3);
        }
        C(201,31,6,steel,ink,1.8);W(398,37,3*i+"°",gold,20);
        W(398,63,"↑ "+unit(lift(i),"cm"),gold,17);
        W(62,38,"18 cm",ink,18);
      },
      live,
      judge([i]){
        const ok=inside(i)&&!inside(i-1);
        return verdict(ok,live([i]),ok?"延長了兩段斜路，近板回波也能避開盲區，再收攏一格就收不到。":time(a,i)<2?"近板回波還在盲區，兩段斜路都需要再長一點。":time(b,i)>3.65?"遠板的回波已錯過接收窗。":"兩塊板都收到，但還能收攏雙臂。");
      }
    };
  });

  register("seismic-waves","共用一個轉軸",
    "量到一檔屋頂比臺面擺得更遠，另一檔反而更小。用同一塊偏心板分兩次推動臺面，讓屋頂留下相同寬度的軌跡。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)>1)!==(reading(b)>1));
    if(!rows)return {need:"還缺一組對照。找振幅比大於 1 和小於 1 的兩個頻率。"};
    const [a,b]=rows.map(reading),ang=i=>pi*i/48;
    // Elliptical slot, two drive pins at the foci. A scotch yoke
    // converts the selected pin's circular path to a sinusoidal table motion.
    const x=i=>240-157*Math.cos(ang(i)),y=i=>194-31.4*Math.sqrt(4.75)*Math.sin(ang(i));
    const pin=j=>240+(j?1:-1)*4.5*31.4;
    const throwAt=(i,j)=>Math.hypot(x(i)-pin(j),y(i)-194)/31.4;
    const err=i=>throwAt(i,0)*a-throwAt(i,1)*b;
    const live=([i])=>"A = "+unit(throwAt(i,0),"mm",3)+" · B = "+unit(throwAt(i,1),"mm",3);
    return {
      keys:keys(rows),
      ask:"兩個銷釘分別接上臺面，離轉軸多遠，臺面振幅就多大。沿橢圓槽移動轉軸，讓兩次屋頂振幅差最小。",
      hint:"兩條連線的長度和固定。把各自的長度乘上那一檔的振幅比。比較屋頂最遠擺到哪裡，不必同時轉向。",
      axes:[axis("轉軸到 A 的距離",48,24,i=>unit(throwAt(i,0),"mm",3))],
      grips:()=>[rail(0,pts(48,i=>[x(i),y(i)]),gold)],
      draw([i],t){
        const px=89/Math.max(throwAt(i,0)*Math.max(1,a),throwAt(i,1)*Math.max(1,b));
        P(pts(66,k=>[x(48*k/66),y(48*k/66)]),steel,14);
        for(let k=0;k<=48;k+=2)C(x(k),y(k),k%8?1.8:3,dim);
        for(const [j,r] of rows.entries()){
          const col=j?blue:mint,z=j?354:126,d=throwAt(i,j),h=d*reading(r)*px;
          W(z,22,(j?"B":"A")+" · "+unit(r.x,"Hz")+" × "+num(reading(r),4),col,17);
          for(const [v,len] of [[52,h],[83,px*d]]){
            L(z-len,v,z+len,v,col,3);
            for(const s of [-1,1]){
              L(z+s*len,v-9,z+s*len,v+9,dim,1.7);
              diamond(z+s*t*len,v,4,col);
            }
          }
          for(const s of [-1,1])L(z+s*14,56,z+s*14,80,steel,3);
          R(z-24,52,48,5,steel,dim,2);R(z-28,79,56,5,steel,dim,2);
          W(z,106,unit(d*reading(r),"mm",3),col,17);
          L(pin(j),194,x(i),y(i),col,3);
          mark(pin(j),194,col,6);
          W(pin(j),221,(j?"B ":"A ")+unit(d,"mm",3),col,18);
        }
      },
      live,
      judge([i]){
        const less=j=>j<0||j>48||Math.abs(err(i))<=Math.abs(err(j))+1e-8;
        const ok=less(i-1)&&less(i+1);
        return verdict(ok,live([i])+" · |Δ| = "+unit(Math.abs(err(i)),"mm",3),ok?"振幅比越大，偏心距就要越小。這是兩張底片最接近的寬度。":err(i)>0?"A 的屋頂擺得較遠，試減少 A 的偏心距。":"B 的屋頂擺得較遠，試減少 B 的偏心距。");
      }
    };
  });

  register("seismic-triangulation","藏一座雙生測站",
    "讓兩個震源輪流發震，記下 C 站的 S、P 到時差。能不能在另一個整公里格點設站，也收到一模一樣的兩筆間隔？",
    c=>{
    const dist=(r,x,y)=>Math.hypot(r.x-x,r.z-y),same=(r,x,y)=>near(dist(r,x,y)/6,r.ys[1],.00051);
    const sites=pts(12,i=>pts(10,j=>[44+18*i,204-18*j,i,j])).flat();
    const rows=duo(c,(a,b)=>sites.some(([,,x,y])=>(x!==1||y!==9)&&same(a,x-1,y-1)&&same(b,x-1,y-1)));
    if(!rows)return {need:"要讓兩個震源在 C 和備援站的中垂線上。試著保留相同的 x，改變 y 再發震。"};
    const X=x=>62+18*x,Y=y=>186-18*y;
    const live=([i,j],x=i-1,y=j-1)=>"("+x+", "+y+") km · "+rows.map(r=>String(+(dist(r,x,y)/6).toPrecision(4))).join(" / ")+" s";
    return {
      keys:keys(rows),
      ask:"把金色備援站從 C 拖到別的格點，讓兩個震源各自的 S−P 間隔在兩站相同。",
      hint:"同一震源的兩段路要等長。把兩個震源連起來，想想 C 在那條直線的另一側會有什麼對稱點。",
      axes:[axis("備援站東向",12,1,i=>unit(i-1,"km")),axis("備援站北向",10,9,i=>unit(i-1,"km"))],
      grips:()=>[pad(0,1,sites,gold)],
      draw([ix,iy],t){
        const x=ix-1,y=iy-1;
        for(let i=-1;i<=11;i++){
          L(X(i),Y(-1),X(i),Y(9),steel,1);
          if(i%2===0)W(X(i),225,i,dim,16);
        }
        for(let i=-1;i<=9;i++){
          L(X(-1),Y(i),X(11),Y(i),steel,1);
          if(i%2===0)W(25,Y(i),i,dim,16);
        }
        W(385,105,"C (0, 8)",dim,16);
        for(const [j,r] of rows.entries()){
          const col=j?blue:mint,a=X(r.x),b=Y(r.z),u=32+94*j;
          L(a,b,X(0),Y(8),col,1.5,true);L(a,b,X(x),Y(y),col,2);
          C(mix(a,X(x),t),mix(b,Y(y),t),3,col);
          if(j)diamond(a,b,7,col);else mark(a,b,col,7);
          W(385,u,(j?"◆":"●")+"  ("+r.x+", "+r.z+") km",col,18);
          W(385,u+28,"C  "+unit(r.ys[1],"s",4),ink,18);
          W(385,u+54,"D  "+String(+(dist(r,x,y)/6).toPrecision(4))+" s",gold,18);
        }
        R(56,36,12,12,bg,ink,2);L(319,202,450,202,dim,1);
        W(385,220,"D  ("+x+", "+y+") km",gold,17);
      },
      live,
      judge([ix,iy]){
        const x=ix-1,y=iy-1;
        const first=same(rows[0],x,y),second=same(rows[1],x,y),moved=x!==0||y!==8;
        return verdict(moved&&first&&second,live([ix,iy]),!moved?"備援站仍在 C 原址，需要找另一個交點。":first&&second?"兩個震源都離兩站一樣遠，只靠這兩份紀錄分不出哪一站是 C。":first||second?"只符合一個震源。繞它轉動，保持距離再比另一組。":"兩筆間隔都不同。用兩個震源當摺線，檢查備援站位置。");
      }
    };
  });

  register("string-harmonic-spectrum","拍到消失的弦音",
    "先量出拾振器讀到零的兩個頻率。用兩條相同的弦各激發其中一種模態，讓兩條弦都從圖上的虛線波形同時放手。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===0&&reading(b)===0);
    if(!rows)return {need:"兩個不同的頻率都要在原來的探頭下讀到零。比較基頻的不同倍數。"};
    const [f,h]=rows.map(r=>r.x).sort((a,b)=>a-b);
    const X=x=>30+246*x,tauAt=i=>i/24/f,theta=i=>-pi*.82+pi*1.64*i/48;
    const live=([i,j])=>"x = "+i+"L/24 · Δt = "+unit(tauAt(j)*1000,"ms",3);
    return {
      keys:keys(rows),
      ask:"移動探頭，讓低頻在波腹、高頻仍是節點。轉動快門盤，拍到低頻第一次完全翻轉、高頻回到原形的一刻。",
      hint:"節點不隨時間動。先找一條弦的波腹正對另一條的節點，再比較低頻的半週期和高頻的整週期。",
      axes:[axis("拾振器位置",24,8,i=>i+"L/24"),axis("快門延遲",48,0,i=>unit(tauAt(i)*1000,"ms",3))],
      grips:()=>[rail(0,line(24,30,120,276,120),mint),rail(1,pts(48,j=>polar(390,114,60,theta(j))),gold)],
      draw([i,j],t){
        const x=X(i/24);
        for(const [k,v] of [f,h].entries()){
          const y=k?171:69,col=k?blue:mint,U=z=>26*Math.sin(pi*v/100*z),flicker=Math.cos(tau*v*tauAt(j)*t);
          W(156,k?218:21,unit(v,"Hz"),col,18);
          L(30,y,276,y,steel,1.8);
          for(let m=0;m<90;m+=2)L(X(m/90),y-U(m/90),X((m+1)/90),y-U((m+1)/90),dim,1.5);
          P(pts(108,(_,z)=>[X(z),y-U(z)*flicker]),col,2.6);
          C(x,y-U(i/24)*flicker,5,gold);
        }
        L(x,41,x,199,mint,1.8,true);scale(30,120,276,120,24,4,7);
        arc(390,114,60,theta(0),theta(48),dim,2.5);
        for(let n=0;n<=48;n+=2)L(...polar(390,114,n%12?55:48,theta(n)),...polar(390,114,63,theta(n)),dim,2);
        L(390,114,...polar(390,114,60,theta(j)),gold,3.6);
        C(390,114,6,gold);W(390,206,unit(tauAt(j)*1000,"ms",3),gold,19);
      },
      live,
      judge([i,j]){
        const picked=near(Math.abs(Math.sin(pi*f/100*i/24)),1,.001)&&near(Math.sin(pi*h/100*i/24),0,.001);
        const first=near(f*tauAt(j),.5,.001)&&near(h*tauAt(j),1,.001);
        return verdict(picked&&first,live([i,j]),picked&&first?"同一位置是低頻波腹和高頻節點。低頻翻面時，高頻已經完成一週。":!picked?"先對照兩條虛線，低頻振幅要最大，高頻要正好為零。":"位置對了。要拍到第一次完全翻轉，不能多等一整週。");
      }
    };
  });

  register("noise-barrier","把牆搬到划算的庭院",
    "量兩個不同退距的庭院。現在可以拆掉試裝的屏障，只選其中一處施工，並以半分貝為單位訂製新牆。",
    c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);
    if(!rows)return {need:"還要有第二種庭院位置。移動庭院再量，屏障厚度可以不同。"};
    const x=j=>j?344:135,y=i=>167-3.9*i,loss=i=>8+i/2;
    const base=rows.map(r=>reading(r)+r.z),move=rows.map(r=>r.ys[1]-2*r.z);
    const cost=(j,i)=>move[j]+2*loss(i),db=(j,i)=>base[j]-loss(i);
    const best=Math.min(...base.map((level,j)=>cost(j,Math.ceil(2*(level-58-8)-1e-8))));
    const live=([j,i])=>(j?"B":"A")+" · "+unit(loss(i),"dB")+" · "+move[j]+" + "+2*loss(i)+" = "+cost(j,i);
    return {
      keys:keys(rows),
      ask:"橫向搬牆選地點，拉高牆頂增加衰減。每退 1 m 花 1 點，每降 1 dB 花 2 點。把聲級壓到 58 dB 以下或剛好達標，總價要最低。",
      hint:"先把舊牆的衰減加回實測聲級，還原兩處沒有牆的聲音。各自需要多少新牆？別忘了退距也花錢。",
      axes:[choice("施工庭院",rows.map((r,j)=>(j?"B ":"A ")+unit(r.x,"m"))),axis("新牆衰減",32,0,i=>unit(loss(i),"dB"))],
      grips:()=>[pad(0,1,pts(1,j=>pts(32,i=>[x(j),y(i),j,i])).flat(),gold)],
      draw([j,i],t){
        for(const [k,r] of rows.entries()){
          const z=x(k),col=k?blue:mint,h=y(2*r.z-16);
          W(z,19,(k?"B ":"A ")+unit(r.x,"m"),col,19);
          L(z-86,184,z+86,184,dim,3);
          R(z-16,h,32,181-h,bg,col,3);
          for(let n=0;n<=32;n+=4)L(z-24,y(n),z-18,y(n),dim,1.4);
          L(z-66,169,z-66,123,steel,4);R(z-77,101,22,43,steel,col,3);
          C(z-66,128,6,bg,col,1.5);C(z-66,112,3,bg,col,1.5);
          R(z+35,132,41,49,steel,dim,3);
          P([[z+31,133],[z+55,111],[z+80,133]],dim,2);
          R(z+49,149,13,13,bg,col,2);
          for(const d of [17,28])arc(z-66,126,d,-.53,.53,col,2,12);
          W(z,215,(j===k?move[k]+" + "+2*loss(i)+" = "+cost(k,i):move[k]+" + ?"),j===k?gold:dim,19);
        }
        R(x(j)-11,167,22,14,steel,gold,1);
        for(let n=0;n<i;n++){
          R(x(j)-11,y(n+1),22,3.9,n%4===0?ink:gold,"none",0);
        }
        W(240,87,unit(loss(i),"dB"),gold,18);
      },
      live,
      judge([j,i]){
        const level=db(j,i),ok=level<=58+1e-8&&cost(j,i)===best;
        return verdict(ok,live([j,i])+" · "+unit(level,"dB"),ok?"兩處達標方案都比較過了，沒有花費更低的組合。":level>58+1e-8?"這面牆還壓不住原本的聲音。":db(j,i-1)<=58+1e-8?"還可以拆掉一格牆料而不超標。":"這裡的牆已最省，但另一處的退距加牆料更便宜。");
      }
    };
  });

  register("resonance-tube-sound-speed","一片貼紙補兩把尺",
    "共鳴長的尺頭磨損，兩次量到的長度都含相同偏移。量兩支不同音叉，找出能同時補回兩筆刻度的聲速尺。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"再換一支音叉量第一個共鳴長。兩個音高的差距越大，越容易看清固定偏移。"};
    const err=(r,i)=>reading(r)-25*c.zs[i]/r.x;
    const match=c.zs.map((_,i)=>i).filter(i=>near(err(rows[0],i),err(rows[1],i),.0101));
    if(match.length!==1)return {need:"兩筆讀值的差還不足以分出候選刻度，換成相隔更遠的音叉比較。"};
    const X=i=>102+101*i,Y=v=>39+(2-v)*24,offset=j=>j/5-4.4;
    const live=([i,j])=>"v = "+unit(c.zs[i],"m/s")+" · ΔL = "+unit(offset(j),"cm");
    return {
      keys:keys(rows),
      ask:"把金色貼紙拖到一把聲速尺，向上或下移到兩筆共用的偏移。左右刻痕代表兩次尺讀值減去理想管長。",
      hint:"理想閉管長是四分之一波長。把兩個讀值相減會消去偏移，再用一筆檢查尺讀值比理想值長還是短。",
      axes:[axis("聲速尺",3,1,i=>unit(c.zs[i],"m/s")),axis("尺讀值的偏移",32,22,j=>unit(offset(j),"cm"))],
      grips:()=>[pad(0,1,pts(3,i=>pts(32,j=>[X(i),Y(offset(j)),i,j])).flat(),gold)],
      draw([i,j],t){
        for(const k of [0,1,2,3]){
          const x=X(k),y=Y(offset(j));
          R(x-17,35,34,162,k===i?steel:bg,k===i?dim:steel,3);
          scale(x-16,Y(-4.4),x-16,Y(2),32,5,9);
          W(x,219,unit(c.zs[k],"m/s"),k===i?gold:dim,17);
          if(i!==k)continue;
          for(const [n,r] of rows.entries()){
            const sign=n?1:-1,h=Y(err(r,i)),col=n?blue:mint;
            L(x+sign*17,h,x+sign*35,h,col,3.6);
            L(x+sign*34,h,x+sign*34,mix(h,y,t),col,2);
            diamond(x+sign*35,h,4,col);
          }
          L(x-26,y,x+26,y,gold,3);
        }
        for(const n of [-4,-2,0,2])W(37,Y(n),n,dim,16);
        W(37,219,"cm",ink,16);
        W(160,17,"◆ "+unit(rows[0].x,"Hz"),mint,17);
        W(342,17,"◆ "+unit(rows[1].x,"Hz"),blue,17);
      },
      live,
      judge([i,j]){
        const both=rows.every(r=>near(err(r,i),offset(j),.0051));
        return verdict(both,live([i,j]),both?"換音叉後偏移不變，兩個共鳴長之差也和聲速吻合。":i!==match[0]?"兩筆各自需要的偏移不同，這把尺的聲速不合。":"兩個刻痕能相合了，再看偏移的大小和正負號。");
      }
    };
  });

  register("ripple-tank","畫出越界後的波束",
    "找一筆折射所需的正弦值小於 1，另一筆大於 1。把兩張照片都停在同一波峰剛好抵達界面的一刻。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)>1)!==(reading(b)>1));
    if(!rows)return {need:"需要能穿過界面和不能穿過界面的兩次紀錄。試試把入射角調大或調小。"};
    const centers=[122,358],Y=120,side=i=>i<19?1:-1,angle=i=>5*(i<19?i:37-i);
    const point=(n,i)=>polar(centers[n],Y,side(i)>0?96:57.6,side(i)*(90-angle(i))*deg);
    const target=r=>reading(r)>1?r.x:Math.asin(reading(r))/deg;
    const label=i=>(side(i)>0?"快區":"慢區")+" "+angle(i)+"°";
    const live=([i,j])=>label(i)+" · "+label(j);
    return {
      keys:keys(rows),
      ask:"拖出 1 秒後的波束終點。能穿過時取下方快區的折射波，否則取上方慢區的反射波。選最接近的 5° 刻度。",
      hint:"角度從虛線法線量。波速決定走多遠；正弦超過 1 時，沒有沿快區傳播的折射波。反射角等於入射角。",
      axes:[axis("左槽波束",37,0,label),axis("右槽波束",37,0,label)],
      grips:()=>centers.map((_,n)=>rail(n,pts(37,i=>point(n,i)),gold)),
      draw(values,t){
        for(const [n,r] of rows.entries()){
          const i=values[n],x=centers[n],[u,v]=point(n,i);
          R(x-110,Y,220,105,steel,"none",3);L(x-110,Y,x+110,Y,blue,2);
          L(x,49,x,221,dim,1.6,true);
          W(x,21,r.x+"°  ·  sin θ₂ = "+num(reading(r),4),ink,17);
          for(const k of [0,1]){
            const col=k?mint:blue;
            P(pts(18,h=>point(n,k?37-h:h)),col,1.5);
            for(let d=0;d<=18;d+=3)C(...point(n,k?37-d:d),3,col);
          }
          const [ax,ay]=polar(x,Y,57.6,(-90-r.x)*deg);
          A(ax,ay,x,Y,mint,2.5);
          for(let q=1;q<3;q++){
            const h=q/3,dx=(v-Y)*.09,dy=(x-u)*.09;
            L(mix(x,u,h)-dx,mix(Y,v,h)-dy,mix(x,u,h)+dx,mix(Y,v,h)+dy,ink,2);
          }
          L(x,Y,u,v,gold,3);C(mix(x,u,t),mix(Y,v,t),4,gold);
          W(x-62,167,"20 cm/s",ink,16);W(x-66,45,"12 cm/s",mint,16);
        }
      },
      live,
      judge(a){
        const bad=rows.findIndex((r,n)=>side(a[n])!==(reading(r)>1?-1:1)||!near(angle(a[n]),target(r),2.5));
        if(bad<0)return verdict(true,live(a),"能穿過的波束走得更遠。另一槽的反射留在原介質，距離和入射波束相同。");
        const r=rows[bad];
        return verdict(false,live(a),r.x+"° · "+(reading(r)>1?"所需正弦超出範圍，改在原介質找等角的反射方向。":"下方有傳播波，從向下的法線量角，別把正弦直接當角度。"));
      }
    };
  });

  register("sound-interference","接上兩條延遲線",
    "先分別試兩條繞行管，一條多走不到半波，一條超過半波，都不取整波。現在移走直管，把兩條繞行管並聯。",
    c=>{
    const rows=duo(c,(a,b)=>a.x>0&&a.x<100&&b.x>0&&b.x<100&&(a.x-50)*(b.x-50)<0);
    if(!rows)return {need:"取 0～50 cm 之間及 50～100 cm 之間各一筆，避開兩端與中點。"};
    const waveAt=r=>{
      const u=reading(r)/50-1;
      return [u,(r.x<50?-1:1)*Math.sqrt(Math.max(0,1-u*u))];
    };
    const [a,b]=rows.map(waveAt),goal=a.map((x,k)=>(x+b[k])/2);
    const val=i=>(i-20)/20,X=i=>151+95*val(i),Y=j=>120-95*val(j);
    const live=([i,j])=>"x = "+num(val(i))+" · y = "+num(val(j))+" · |A| = "+num(Math.hypot(val(i),val(j)),3);
    return {
      keys:keys(rows),
      ask:"一整波延遲讓箭頭從正右順時針轉一圈。拖金點，標出兩支等幅箭頭尖端的中點，代表相對最大值的合成振幅和相位。",
      hint:"和直管試音時，箭頭的水平分量是百分數除以 50 再減 1。先在單位圓找這兩個水平位置，再用延遲是否過半波決定上、下。",
      axes:[axis("合成箭頭水平分量",40,20,i=>num(val(i))),axis("合成箭頭向上分量",40,40,j=>num(val(j)))],
      grips:([i,j])=>[handle([0,1],X(i),Y(j),(_,[x,y],[u,v])=>[round(i+(x-u)/4.75,40),round(j-(y-v)/4.75,40)],gold)],
      draw([i,j],t){
        C(151,120,95,"none",dim,2);
        for(let k=0;k<24;k++)L(...polar(151,120,k%6?90:84,pi*k/12),...polar(151,120,95,pi*k/12),dim,2);
        L(47,120,255,120,dim,1.5);L(151,16,151,224,dim,1.5);
        W(29,120,"−1",ink,17);W(270,120,"1",ink,17);
        for(const [k,r] of rows.entries()){
          const [u,v]=waveAt(r),x=151+95*u,col=k?blue:mint,y=38+k*87;
          L(x,120-95*Math.abs(v),x,120+95*Math.abs(v),col,1.8,true);
          C(x,120,4,col);W(375,y,unit(r.x,"cm"),col,19);
          W(375,y+24,num(reading(r),4)+" %",ink,17);
          W(375,y+47,"x = "+num(u,3),col,17);
        }
        const x=X(i),y=Y(j),col=Math.hypot(val(i),val(j))>1.001?red:gold;
        L(151,120,mix(151,x,t),mix(120,y,t),col,3);
        C(151,120,3,ink);W(375,216,"|A| = "+num(Math.hypot(val(i),val(j)),3),col,18);
      },
      live,
      judge([i,j]){
        const dx=Math.abs(val(i)-goal[0]),dy=Math.abs(val(j)-goal[1]),ok=dx<=.026&&dy<=.026;
        return verdict(ok,live([i,j]),ok?"水平和垂直分量都取平均。箭頭越短，兩路同時發聲的強度就越小。":Math.hypot(val(i),val(j))>1.001?"合成振幅不可能超過兩支箭頭同方向時的最大值。":dx>.026?"先把金點放在兩個水平分量的正中間。":"延遲不到半波時箭頭朝下，過半波時朝上，兩個垂直分量會互相扣除。");
      }
    };
  });

  register("sound-vacuum","轉動隔板分空間",
    "取兩筆仍有氣體的紀錄，把鐘罩改成等高圓筒裡的兩個密封扇區。起初各占半圓，兩側分別保留原來的氣體和底座。",c=>{
    const pressure=[20,5,0,12],p=r=>pressure[r.x];
    const rows=duo(c,(a,b)=>p(a)>0&&p(b)>0);
    if(!rows)return {need:"選兩筆氣壓都不是零的紀錄，密封後不要抽氣。"};
    const base=rows.map(r=>reading(r)-p(r)),angle=(i,j=0)=>j?340-5*i:20+5*i;
    const gas=(i,j)=>180*p(rows[j])/angle(i,j),level=(i,j)=>gas(i,j)+base[j];
    const diff=i=>Math.abs(level(i,0)-level(i,1));
    const live=([i])=>rows.map((r,j)=>(j?"B ":"A ")+angle(i,j)+"° · "+unit(gas(i,j),"kPa")+" → "+num(gas(i,j))+" + "+base[j]+" 格（聲強）").join(" / ");
    return {
      keys:keys(rows),
      ask:"轉動隔板，等溫壓縮一側、放大另一側；兩座底盤都不變。讓兩邊的總讀值差最小。",
      hint:"體積正比於扇形的角度。密封氣體的壓力和體積相乘不變，壓力每 1 kPa 貢獻一格。底座只要加一次。",
      axes:[axis("第一室角度",64,32,i=>angle(i)+"°")],
      grips:()=>[rail(0,pts(64,i=>polar(143,120,91,angle(i)*deg-pi/2)),gold)],
      draw([i],t){
        const cx=143,cy=120,w=angle(i)*deg;
        C(cx,cy,97,steel,dim,2);
        for(const j of [0,1]){
          const a=(j?w:0)-pi/2,b=(j?tau:w)-pi/2,col=j?blue:mint;
          arc(cx,cy,87,a,b,col,6);
          for(let k=0;k<p(rows[j]);k++){
            const r=28+((k*23)%51),f=.09+.82*((k*.618+t*.08)%1);
            C(...polar(cx,cy,r,mix(a,b,f)),2.9,col);
          }
          const y=34+95*j;
          W(356,y,(j?"B ":"A ")+angle(i,j)+"°",col,19);
          W(356,y+25,unit(gas(i,j),"kPa"),ink,17);
          W(356,y+51,num(gas(i,j))+" + "+base[j]+" 格（聲強）",col,17);
          for(let k=0;k<base[j];k++)R(299+10*k,y+65,7,9,col);
        }
        L(cx,cy,cx,23,ink,4);L(cx,cy,...polar(cx,cy,94,w-pi/2),gold,4);
        for(let k=0;k<72;k+=3)L(...polar(cx,cy,93,k*pi/36),...polar(cx,cy,98,k*pi/36),dim,1.7);
        C(cx,cy,8,bg,ink,2);W(355,219,"A + B = 360°",dim,16);
      },
      live,
      judge([i]){
        const ok=(i===0||diff(i)<=diff(i-1)+1e-8)&&(i===64||diff(i)<=diff(i+1)+1e-8);
        return verdict(ok,"A = "+num(level(i,0),3)+" 格（聲強）"+" · B = "+num(level(i,1),3)+" 格（聲強）",ok?"兩邊總讀值最接近時，氣壓不必相同。壓力差補回兩座底盤的差別。":level(i,0)>level(i,1)?"A 總讀值較高，讓 A 的氣體有更多空間。":"B 總讀值較高，讓 B 的氣體有更多空間。");
      }
    };
  });

// A partition sets the volumes BEFORE mixing. The source reservoirs
  // maintain their own pressure. Contact intensity is independent of gas.
  kit.inquiry.revise("sound-vacuum","接回鐘罩的兩條聲路",
    "量兩座鐘罩。把兩邊的氣體按體積取樣，等溫混合。拾音器懸空時只收氣體聲，接觸底座後會多出固體傳來的訊號。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"量另一座鐘罩。即使氣壓為零，也請記下總讀值。"};
    const pressure=[20,5,0,12];
    const [a,b]=rows,pa=pressure[a.x],pb=pressure[b.x];
    const left=reading(a)-pa,right=reading(b)-pb;
    const contact=[left,left/2,0,right/2,right];
    const names=["#"+a.n+" ×1","#"+a.n+" ×½","懸空","#"+b.n+" ×½","#"+b.n+" ×1"];
    const gas=i=>(i*pa+(10-i)*pb)/10;
    // Unknown settings of the archived test. Only the two observed
    // intensities are shown. Accept any setup consistent with both.
    const split=2+3*c.variant+(a.i<b.i?-1:1);
    const jack=[1,4,3,0][(b.i+c.variant)%4];
    const hanging=gas(split),grounded=hanging+contact[jack];
    const sockets=[[43,155],[141,196],[240,174],[339,196],[437,155]];
    const volume=i=>"#"+a.n+" : #"+b.n+" = "+i+" : "+(10-i);
    const live=([i,j])=>volume(i)+" · "+names[j];
    return {
      keys:keys(rows),
      ask:"拾音器懸空時 "+num(hanging)+" 格，碰到底座後 "+num(grounded)+" 格。拖隔板分配取樣體積，再把探針接到能重現差值的插座。",
      hint:"每 1 kPa 貢獻一格。混合氣壓按兩邊體積加權平均。原總讀值扣掉氣壓就是底座貢獻，經過隔振墊只剩一半。",
      axes:[axis("左側取樣份數",10,0,i=>i+" / 10"),choice("接觸探針",names,2)],
      grips:()=>[rail(0,line(10,133,70,347,70),gold),rail(1,sockets,mint)],
      draw([i,j],t){
        const x=133+21.4*i;
        // Source jars and two real contact paths per base. Empty sample
        // space is retained for a vacuum; it contains no gas particles.
        for(const [q,r] of rows.entries()){
          const h=q?416:64,d=q?-1:1,col=q?violet:blue,p=pressure[r.x];
          W(h,18,"#"+r.n+"  "+p+" kPa",col,17);
          P([[h-39,104],[h-39,56],[h-32,39],[h+32,39],[h+39,56],[h+39,104]],
            col,2,"#12283d",true);
          for(let n=0;n<p;n++){
            const u=h-27+13.4*(n%5),v=49+14*Math.floor(n/5);
            C(u+1.6*Math.sin(t*tau+n),v,2.6,col);
          }
          L(h+39*d,70,h+69*d,70,col,5);
          R(h-50,101,100,9,steel,dim,2);
          W(h,126,"Σ = "+r.values[0],ink,18);
          const bare=h-21*d,soft=h+77*d;
          P([[h+47*d,110],[h+47*d,155],[bare,155]],dim,4);
          L(h+47*d,155,soft,155,dim,3);
          S(soft,155,soft,185,4,10,ink);
          R(bare-19,163,38,6,steel,dim,2);
          R(soft-19,184,38,7,steel,dim,2);
          // A contact signal follows the solid branch, including when
          // the jar above that base has no gas to carry sound.
          if(j===(q?4:0)||j===(q?3:1)){
            const port=j===0||j===4?bare:soft,wire=h+47*d;
            L(wire,106,wire,155,gold,3.5);
            L(wire,155,port,155,gold,3.5);
            if(port===soft)S(soft,155,soft,185,4,10,gold);
            C(wire,106+49*Math.min(1,2*t),3.6,gold);
            if(t>.5)C(wire+(port-wire)*(2*t-1),155,3.6,gold);
          }
        }
        W(240,18,volume(i),ink,17);
        R(129,41,222,58,steel,ink,7);
        R(133,45,x-133,50,"#215474","none",0);
        R(x,45,347-x,50,"#483c70","none",0);
        for(const [p,lo,hi] of [[pa,133,x],[pb,x,347]]){
          const n=p&&hi>lo?Math.max(1,Math.round(p*(hi-lo)/214)):0;
          for(let k=0;k<n;k++){
            const v=(.5+(k*13)%n)/n;
            C(lo+5+v*(hi-lo-10),52+((17*k)%36),2.8,p===pa?blue:violet);
          }
        }
        scale(133,41,347,41,10,5,8,ink);
        L(x,40,x,100,gold,5);
        L(240,101,240,117,dim,4);
        C(240,129,12,steel,ink,2);
        const [u,v]=sockets[j];
        P([[240,130],[240,143],[u,v-12],[u,v]],mint,3.5);
        for(const [k,[sx,sy]] of sockets.entries()){
          C(sx,sy,11,bg,k===j?mint:dim,2);
          C(sx,sy,4,k===j?mint:steel);
          W(sx,sy+(k===0||k===4?33:28),names[k],k===j?mint:ink,17);
        }
      },
      live,
      judge([i,j]){
        const p=gas(i),total=p+contact[j],air=near(p,hanging,1e-8),solid=near(total,grounded,1e-8);
        const value="懸空 "+num(p)+" · 接觸 "+num(total);
        return verdict(air&&solid,value,!air?(p>hanging?
          "懸空讀值過高。多取一些低壓側的體積，換底座無法降低氣壓。":
          "懸空讀值過低。多取一些高壓側的體積。"):!solid?
          "氣路正確。接觸前後的差只來自底座，檢查探針位置與隔振墊。":
          "兩筆記錄都吻合。抽氣會減少氣路傳聲，卻無法截斷固體的振動。");
      }
    };
  });

  register("snell","在玻璃裡接光路",
    "從空氣和玻璃各量一條光路。試著只用一片小鏡，讓第一條穿入玻璃的光在另一個孔口接回第二條往空氣的光。",c=>{
    const rows=duo(c,(a,b)=>(a.x<3)!==(b.x<3));
    if(!rows)return {need:"需要玻璃兩側的入射紀錄各一筆，兩個角度不必恰好互換。"};
    const [r,s]=rows.slice().sort((a,b)=>a.x-b.x);
    const alpha=reading(r),beta=Math.asin(Math.sin(reading(s)*deg)/1.5)/deg;
    const tilt=j=>2*j-14,exit=j=>alpha+2*tilt(j),Y=42,X=212,D=286;
    const pos=i=>[X+(39+4*i)*Math.tan(alpha*deg),Y+39+4*i];
    const end=(i,j)=>polar(...pos(i),112,tilt(j)*deg);
    const hit=(i,j)=>pos(i)[0]+(39+4*i)*Math.tan(exit(j)*deg);
    const live=([i,j])=>"↕ "+(39+4*i)+" mm · ∠ M = "+tilt(j)+"° · Δx = "+unit(hit(i,j)-D,"mm")+" · θ = "+num(exit(j))+"°";
    return {
      keys:keys(rows),
      ask:"拖鏡心改深度，轉動鏡緣改方向。讓光穿過 B 孔，玻璃內的回程角與第二條記錄相差不超過 2°。兩孔中心相距 74 mm，B 半寬 9 mm。",
      hint:"先把 B 孔外的光線倒著送回玻璃。兩條玻璃內的光線應在鏡心相交，鏡面的法線平分它們的夾角。",
      axes:[axis("鏡面中心深度",26,12,i=>unit(39+4*i,"mm")),axis("鏡面順時針傾角",12,12,j=>tilt(j)+"°")],
      grips:([i])=>[rail(0,pts(26,k=>pos(k)),mint),rail(1,pts(12,j=>end(i,j)),gold)],
      draw([i,j],t){
        const [x,y]=pos(i),w=hit(i,j),b=exit(j),k=1.5*Math.sin(b*deg);
        R(17,Y,446,179,steel,"none",4);L(17,Y,463,Y,dim,2);
        for(const u of [X,D]){
          L(u,Y,u,201,dim,1.5,true);
          L(u-9,Y,u+9,Y,ink,4);
        }
        W(74,21,"A ↓ "+num(alpha)+"°",mint,17);W(73,148,"B ↑ "+num(reading(s))+"°",blue,17);
        W(64,76,"n = 1.5",ink,17);W(72,111,"M "+tilt(j)+"°",gold,19);
        const inc=[30,45,60][r.x];
        A(X-29*Math.tan(inc*deg),Y-29,X,Y,mint,2);
        L(X,Y,...pos(26),dim,2,true);L(X,Y,x,y,mint,2.8);
        L(D,Y,D+28*Math.tan(reading(s)*deg),Y-28,blue,3);
        const ratio=w<=456?1:(456-x)/(w-x);
        L(x,y,mix(x,w,ratio),mix(y,Y,ratio),gold,2.9);
        if(ratio===1){
          if(Math.abs(k)<=1){
            const q=Math.asin(k),len=Math.min(32/Math.max(1e-5,Math.cos(q)),(k<0?w-17:460-w)/Math.max(1e-5,Math.abs(k)));
            if(len>0)L(w,Y,...polar(w,Y,len,q-pi/2),gold,2.5);
          }else L(w,Y,...polar(w,Y,Math.min(35,460-w),pi/2-b*deg),gold,2.5);
        }
        C(mix(x,w,ratio*t),mix(y,Y,ratio*t),4,gold);
        const A0=tilt(j)*deg;
        L(...polar(x,y,46,A0+pi),...end(i,j),ink,5);
        L(x,y,...polar(x,y,35,A0-pi/2),dim,1.5,true);
        W(83,194,"Δx "+unit(w-D,"mm",1),gold,17);
      },
      live,
      judge([i,j]){
        const beam=near(exit(j),beta,2),hole=near(hit(i,j),D,9),ok=beam&&hole;
        return verdict(ok,live([i,j]),ok?"反射光接上了玻璃內的光路，從出口反向發光也會經過同一面鏡。":!beam?"鏡面轉一度，回程光線轉兩度。比對的是玻璃裡的角度。":"方向接近了，沿入射光路移動鏡心，讓光線穿過出口。");
      }
    };
  });
})(window.ProbeLab);
