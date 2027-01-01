/* Second instruments for calibrated T/P pairs. The selected observations
   are already in increasing setting order. Use the displayed precision.
   Neither drawings nor saved values can contribute additional evidence. */
(function(kit){
  "use strict";
  const {axis,choice,line,rail,pad,handle}=kit.inquiry;
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,abs,min,max,sin,cos,tan,atan,log,exp,sqrt,hypot,ceil,round}=Math,rad=PI/180;
  const num=(x,n=2)=>String(+x.toFixed(n)),pm=(x,n=2)=>(+x.toFixed(n)>0?"+":"")+num(x,n);
  const list=(end,f)=>Array.from({length:end+1},(_,k)=>f(k));
  const point=(x,y,r,t)=>[x+r*cos(t),y+r*sin(t)];
  const curve=(n,f)=>list(n,i=>f(i/n));
  const grid=(n,m,f)=>list(n,i=>list(m,j=>[...f(i,j),i,j])).flat();
  const equal=(x,y,d=0)=>abs(x-y)<=d+1e-8;
  function dot(x,y,col=ink,r=4){C(x,y,r,col,bg,1);}
  function port(x,y,col=ink){C(x,y,5,bg,col,2);C(x,y,1.5,col);}
  function strip(x,y,u,v,n,major=5,h=7){
    const dx=u-x,dy=v-y,D=h/(hypot(dx,dy)||1);
    L(x,y,u,v,dim,1.5);
    for(let k=0;k<=n;k++){
      const a=x+k*dx/n,b=y+k*dy/n,z=k%major?D*.5:D;
      L(a,b,a-dy*z,b+dx*z,dim,1.4);
    }
  }
  function toggle(k,x,y,color,name){
    return handle([k],x,y,a=>{a[k]=1-a[k];return a;},color,{tap:true,name});
  }

  kit.consequence.add("iv-measurement","一邊校電流，一邊平衡電橋",c=>{
    const [a,b]=c.rows,slope=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const Rx=1000/slope,zero=a.ys[0]-a.x*slope,display=[84,54,44][c.round];
    const blocks=[10,20,40,80,160],X=i=>160+63*i,foot=n=>30+7*n;
    const sum=s=>blocks.reduce((u,R,i)=>u+R*s[i],0),reading=s=>zero+12000/(Rx+sum(s));
    const target=round((12000/(display-zero)-Rx)/10),mark=i=>2*i+" cm";
    return {
      ask:"用原電阻 X 和有零偏的安培計接 12 V 電橋。點上排開關把各段串入或旁路，讓表頭顯示 "+display+" mA。移下方觸點，使 120 cm 均勻滑線與上臂的接點等電位。檢流器 G 不分流。",
      hint:"從兩筆讀數的差找 X 的阻值，再推回 0 V 的表頭讀數。串聯支路用真正的電流計算。左端到觸點的長度占比應等於 X 分到的電壓占比。",
      axes:[...blocks.map(r=>choice(r+" Ω",["旁路","串入"])),axis("滑線左段",60,0,mark)],
      example:blocks.map((_,i)=>(target>>i)&1).concat(round(60*Rx/(Rx+10*target))),
      draw(s,t){
        const x=foot(s[5]),hz=54;
        P([[30,hz],[18,hz],[18,167],[30,167]],ink,2.6);
        // The ammeter branch and the full slide wire both span 12 V.
        // A battery placed in the left vertical would put them in series.
        P([[18,167],[18,221],[209,221]],ink,2.5);
        P([[223,221],[461,221],[461,167]],ink,2.5);
        L(209,208,209,234,red,3.4);L(223,213,223,229,blue,3.4);
        dot(18,167,ink);dot(461,167,ink);
        W(257,205,"12 V",ink,17);
        W(57,107,"I* "+display+" mA",blue,16);
        C(42,hz,15,bg,ink,2);W(42,hz,"A",ink,17);
        L(57,hz,64,hz,ink,2.7);S(64,hz,105,hz,5,6,ink);W(84,26,"X",ink,18);
        L(105,hz,129,hz,ink,2.8);port(115,hz,mint);
        for(const [k,r] of blocks.entries()){
          const x0=X(k),col=s[k]?gold:dim;
          S(x0-26,hz,x0+26,hz,6,6,col);W(x0,24,r+" Ω",col,16);
          P([[x0-31,hz],[x0-26,hz],[x0-26,84],[x0-13,84]],ink,1.8);
          P([[x0+32,hz],[x0+26,hz],[x0+26,84],[x0+13,84]],ink,1.8);
          L(x0-16,84,x0+16,s[k]?68:84,s[k]?gold:mint,2.8);
          port(x0+16,84);port(x0-16,84);
        }
        P([[444,hz],[461,hz],[461,167],[450,167]],ink,2.5);
        P([[115,hz],[115,138],[x,138],[x,167]],mint,2);
        C(115,105,16,bg,mint,2);W(115,105,"G",mint,17);
        W(293,115,"ΣR = "+sum(s)+" Ω",gold,18);
        L(30,167,450,167,steel,10);L(30,167,x,167,mint,6);
        strip(30,179,450,179,60,10,8);
        W(30,203,"0",ink,17);W(120,203,mark(s[5]),mint,18);
        W(424,203,"120 cm",ink,16);
      },
      grips:s=>[...blocks.map((r,k)=>toggle(k,X(k),84,s[k]?gold:mint,r+" Ω")),rail(5,line(60,30,167,450,167),mint)],
      live:s=>"ΣR = "+sum(s)+" Ω    "+mark(s[5])+"    U(L)\u202f=\u202f"+num(s[5]/5,1)+" V",
      judge(s){
        const I=reading(s),d=12*Rx/(Rx+sum(s))-s[5]/5;
        const ok=equal(I,display)&&equal(d,0);
        return {ok,note:(ok?"兩個條件都成立。電橋靠電壓比平衡，電流表還保留原本的零偏。":
          !equal(I,display)?"上臂電流不符。先扣一次固定偏移，再用 12 V 除以所需電流。別忘記 X 也串在上臂。":
          d>0?"表頭已對準。X 分到的壓降較大，試著加長滑線左段。":"表頭已對準。左段滑線分到的壓降比 X 還大。")+"    A = "+num(I,2)+" mA"};
      }
    };
  });

  kit.consequence.add("capacitor","讓移動的影像落在片框中央",c=>{
    const [a,b]=c.rows,v=[.4,1,-1.5][c.round],blur=[6,12,15][c.round];
    // 1 mF, energies in mJ. Q in mC has the same numeric value as V.
    const charge=sqrt(2*b.ys[0])-sqrt(2*a.ys[0]);
    const current=i=>20+5*i,ms=i=>1000*charge/current(i),trace=i=>v*ms(i);
    const best=list(18,i=>i).find(i=>abs(trace(i))<=blur);
    const X=d=>315+10*d,limit=d=>max(171,min(459,X(d)));
    // The current and duration change reciprocally. Grabbing their
    // intersection preserves the charge, i.e. the shaded area in I–t.
    const selector=list(18,i=>[20+125*ms(i)/ms(0),173-1.2*current(i)]);
    const mark=i=>current(i)+" mA",label=j=>pm(j-12)+" mm";
    return {
      ask:"從後筆儲能定電流放到前筆，這段時間閃光。像點每毫秒移動 "+pm(v)+" mm，向右為正。選能讓軌跡不長於 "+blur+" mm 的最小電流檔。拖左圖矩形的角，面積是放出的電量。再移起拍線讓軌跡置中，取最近 1 mm。",
      hint:"電容是 1 mF。把兩筆 mJ 各乘二開根號，就是各自的電壓。電壓差的數值等於放出的 mC，除以 mA 得到秒數。起拍時，像點要在中心哪一側？",
      axes:[axis("閃光電流",18,0,mark),axis("起拍位置",24,12,label)],
      example:[best,12+round(-trace(best)/2)],
      draw([i,j],t){
        const x=j-12,dx=trace(i);
        const [a,b]=selector[i];
        W(80,15,"1 mF",ink,17);
        for(let m=1;m<=5;m++){
          L(20,173-24*m,146,173-24*m,steel,1,true);
          L(20+25*m,41,20+25*m,173,steel,1,true);
        }
        R(20,b,a-20,173-b,"#12475c",blue,1);
        if(t>0)R(20,b,t*(a-20),173-b,"#205b6f","none",1);
        A(20,173,20,32,dim,1.8);A(20,173,152,173,dim,1.8);
        P(selector,blue,2.5);
        for(const [x,y]of selector)dot(x,y,blue,2.6);
        L(a,b,a,173,blue,2.5);L(20,b,a,b,blue,2.5);
        dot(20+(a-20)*t,173,ink);
        W(80,193,mark(i),blue,19);W(80,221,num(ms(i))+" ms",dim,16);
        W(313,22,pm(v)+" mm/ms",mint,18);
        R(164,56,302,107,"#102434",dim,6);
        for(const h of [63,148])for(let k=0;k<16;k++)R(172+18*k,h,10,8,steel,"none",1);
        R(X(-blur/2),77,10*blur,66,"#233448",steel,3);
        L(315,71,315,149,ink,1.6,true);
        L(X(x),110,limit(x+dx),110,gold,8);
        A(X(x),110,limit(x+dx),110,ink,2.3);
        dot(limit(x+t*dx),110,gold,5);
        if(abs(x+dx)>14)W(dx>0?449:181,87,dx>0?"»":"«",gold,19);
        strip(X(-12),181,X(12),181,24,4,6);
        L(X(x),83,X(x),181,gold,2.2);
        W(310,218,label(j),gold,19);
      },
      grips:()=>[rail(0,selector,blue),rail(1,line(24,X(-12),181,X(12),181),gold)],
      live:([i,j])=>mark(i)+"    "+num(ms(i),2)+" ms    "+label(j)+"\u202f→\u202f"+pm(j-12+trace(i),2)+" mm",
      judge([i,j]){
        const d=trace(i),ok=i===best&&equal(j-12+d/2,0,.5);
        return {ok,note:(ok?"同樣兩個儲能狀態之間，流過的電荷固定。電流加大，曝光時間就縮短。":
          i<best?"影像會拖得太長。要比較的是電量差，兩筆儲能不能直接當電量相減。":
          i>best?"長度已夠短，較小的電流也能達成。試試下一個較低的檔位。":
          "電流檔正確。從中心往移動的反方向，退回軌跡的一半再起拍。")+"    |Δx| = "+num(abs(d))+" mm"};
      }
    };
  });

  kit.consequence.add("meter-loading","用兩支表分流，並保住端電壓",c=>{
    const [a,b]=c.rows,g=[1,2,.5][c.round];
    const rs=r=>r.x*r.ys[0]/(100-r.ys[0]),source=(rs(a)+rs(b))/2;
    // Both meters use the same supply rails. Each U is one continuous
    // resistance wire. Its moving lead selects the active portion.
    const x=k=>k?375:105;
    const bank=(k,i)=>{
      const d=k?-1:1,step=9.4;
      return [x(k)+d*step*(min(14,max(0,i-14))-7),165-step*min(i,14,42-i)];
    };
    const wires=[0,1].map(k=>list(42,i=>bank(k,i)));
    const ratio=(i,j)=>(b.x+j)/(a.x+i);
    const error=(i,j)=>100*source/(source+1/(1/(a.x+i)+1/(b.x+j)));
    const pass=(i,j)=>equal(ratio(i,j),g)&&error(i,j)<=5+1e-8;
    const answer=list(42,i=>list(42,j=>[i,j])).flat().filter(p=>pass(...p)).sort(([i,j],[u,v])=>i+j-u-v)[0];
    const value=n=>n+" kΩ";
    return {
      ask:"在兩條並聯支路分別接上 "+a.x+" kΩ 的 A 表和 "+b.x+" kΩ 的 B 表。沿兩段折回的電阻線各移一個表夾，每格串入 1 kΩ。讓 A 電流是 B 的 "+g+" 倍，原端口的電壓下降不超過 5%，新增電阻總和最小。",
      hint:"用兩筆原誤差估計等效內阻。把表阻乘以誤差百分數，再除以 100 減該百分數。新負載是兩支路的並聯值。比較端口電壓，別拿任一支表的分壓代替。",
      axes:[axis("A 串入",42,0,value),axis("B 串入",42,0,value)],example:answer,
      draw([i,j],t){
        const V=100-error(i,j);
        // The outer ends form one bus. The two meter returns meet below
        // their own openings, without crossing or shorting a supply wire.
        const outer=wires.map(q=>q[0][0]);
        P([[outer[0],165],[outer[0],222],[outer[1],222],[outer[1],165]],ink,2.2);
        P([[105,146],[105,151],[141,151],[141,190],[339,190],[339,151],[375,151],[375,146]],dim,2.2);
        port(240,222,red);port(240,190,blue);
        for(const [k,r,n,col]of [[0,a.x,i,blue],[1,b.x,j,gold]]){
          const trace=wires[k],X=x(k),xy=trace[n];
          P(trace,steel,9);
          if(n)P(trace.slice(0,n+1),col,5);
          for(let h=0;h<=42;h++)dot(...trace[h],h%7?dim:ink,h%7?1.4:2.8);
          // Keep the sliding clip connected to the upper terminal only.
          const d=xy[0]-X;
          P([xy,[X+d*.55,80],[X,80],[X,100]],col,2.7);
          W(X,12,(k?"B   +":"A   +")+n+" kΩ",col,16);
          C(X,122,23,"#152e41",col,2.3);
          W(X,122,"V",ink,17);
          // Trace the currently included series turns, not the unused tail.
          if(n)dot(...bank(k,t*n),ink,3);
          W(X,166,r+" kΩ",ink,16);
        }
        W(240,42,"I(A) / I(B)",dim,16);W(240,69,num(ratio(i,j),3),ink,18);
        W(240,117,num(V,3)+"%",V<95?red:mint,17);
        L(190,145,290,145,steel,9);
        L(190,145,190+100*max(0,(V-85)/15),145,V>=95?mint:red,6);
        L(190+200/3,134,190+200/3,155,ink,2.4);
      },
      grips:()=>[rail(0,wires[0],blue),rail(1,wires[1],gold)],
      live:([i,j])=>"A +"+value(i)+"    B +"+value(j)+"    I(A)/I(B)\u202f=\u202f"+num(ratio(i,j),3)+"    Δ\u202f=\u202f"+num(error(i,j),4)+"%",
      judge([i,j]){
        const ok=pass(i,j)&&i+j===answer[0]+answer[1];
        return {ok,note:ok?"電流按兩路總阻值的反比分配。兩路並接後，電源承受的等效阻值比任一路都低。":
          !equal(ratio(i,j),g)?"先比較兩支路的總阻值。要某一路電流較大，它的總阻值就得較小。":
          !pass(i,j)?"分流比正確，但兩表加在一起取走太多電流。保持比例增加兩邊的總阻值。":
          "已符合分流和壓降條件。試著把兩邊的總阻值等比例縮小，保留整數 kΩ。"};
      }
    };
  });

  kit.consequence.add("electrostatic-shield","讓偏心螢幕藏進球殼",c=>{
    const [a,b]=c.rows,[px,py,h]=[[-4,-2,4],[-3.5,-3,3],[-4,1,2]][c.round];
    const radius=b.x*Math.cbrt((b.ys[0]/20-1)/2);
    const w=i=>2+i*.5,deg=j=>5*j-40,tilt=j=>deg(j)*rad;
    const screen=(u,v,j)=>[px+u*cos(tilt(j))-v*sin(tilt(j)),py+u*sin(tilt(j))+v*cos(tilt(j))];
    const corners=(i,j)=>[[0,0],[w(i),0],[w(i),h],[0,h]].map(([x,y])=>screen(x,y,j));
    const size=(i,j)=>max(...corners(i,j).map(p=>hypot(...p)));
    const good=(i,j)=>size(i,j)<radius-1e-8;
    const settings=grid(16,16,()=>[0,0]).map(p=>p.slice(2)).filter(p=>good(...p));
    const best=settings.sort(([i],[k])=>k-i)[0],pos=([x,y])=>[121+x*11.4,119-y*11.4];
    const wheel=list(16,j=>point(321,119,116,-tilt(j)));
    const width=i=>w(i)+" cm",angle=j=>pm(deg(j))+"°";
    return {
      ask:"空心薄球殼的兩側表面視為重合。中央截面有一片高 "+h+" cm 的螢幕，左下角固定在 ("+px+", "+py+") cm。轉右邊扳手、拉螢幕右緣，找出四角都在空腔內的最寬螢幕。向右、上為正。",
      hint:"軸上外場 E = 20[1 + 2(R/r)³] V/m。用非零那筆算半徑 R，再看零讀值是否落在內側。每個角離圓心都要小於 R。只檢查對角線長度夠嗎？",
      axes:[axis("螢幕寬度",16,0,width),axis("逆時針轉角",16,0,angle)],example:best,
      draw([i,j],t){
        const poly=corners(i,j),u=poly.map(pos);
        C(121,119,11.4*radius,"#123040",dim,4);
        for(const r of [a.x,b.x])dot(...pos([r,0]),r===a.x?mint:gold,3.5);
        L(23,119,225,119,steel,1.5,true);L(121,28,121,211,steel,1.5,true);
        P(u,good(i,j)?mint:red,2.7,"#243952",true);
        L(...u[0],...u[1],blue,4);port(...u[0]);
        for(let k=1;k<4;k++)dot(...u[k],hypot(...poly[k])<radius?mint:red,4.5);
        W(322,22,"h = "+h+" cm",ink,18);
        P(wheel,steel,6);for(const [n,p]of wheel.entries())L(...point(321,119,n%4?109:102,-tilt(n)),...p,dim,2);
        L(321,119,...wheel[j],gold,5);port(321,119);
        L(281,119,310,119,dim,2);L(290,99,290,139,dim,2);
        W(325,76,angle(j),gold,19);W(329,171,width(i),blue,18);
        W(346,218,"rₘₐₓ = "+num(size(i,j),3)+" cm",ink,17);
      },
      grips:([,j])=>[rail(0,list(16,i=>pos(screen(w(i),h/2,j))),blue),rail(1,wheel,gold)],
      live:([i,j])=>width(i)+"    "+angle(j)+"    rₘₐₓ = "+num(size(i,j),4)+" cm",
      judge([i,j]){
        const ok=good(i,j)&&i===best[0];
        return {ok,note:ok?"四角都在球內，整片矩形也在球內。轉動會改變最遠的那個角，屏蔽邊界本身沒有移動。":
          !good(i,j)?"至少一個角越過球面。用外場讀值反推邊界，再比最遠的角與球心的距離。":
          "現在四角都受保護。試著改變角度，看右緣是否還能再拉寬。"};
      }
    };
  });

  kit.consequence.add("electric-heating","把熱容量分給兩杯",c=>{
    const q=c.rows.map(d=>d.ys[0]),temp=[[20,20],[18,21],[22,16]][c.round],capacity=[.5,1,1.5,2,3,4];
    const X=k=>92+54*k,Y=n=>[61,119,188][n],docks=["架上","A 杯","B 杯"];
    const Ctot=(s,n)=>.5+capacity.reduce((sum,C,k)=>sum+(s[k]===n+1?C:0),0);
    const T=(s,n)=>temp[n]+q[n]/Ctot(s,n);
    const hit=s=>equal(T(s,0),24)&&equal(T(s,1),24);
    const pick=list(728,i=>i).find(i=>hit(capacity.map((_,k)=>Math.floor(i/3**k)%3)));
    return {
      ask:"兩只隔熱杯各有 0.5 J/K 的熱容量。A 從 "+temp[0]+" °C 接收較小的脈衝，B 從 "+temp[1]+" °C 接收較大的。把架上的金屬片拖進任一杯，讓兩杯最後都到 24 °C。可留下不用的片。",
      hint:"上排數字是各片的熱容量。假設每片放入前已和接收杯同溫。用脈衝熱量除以這杯要升高的度數，扣掉空杯的熱容量，還缺多少？",
      axes:capacity.map(n=>choice(n+" J/K",docks)),
      example:capacity.map((_,k)=>Math.floor(pick/3**k)%3),
      draw(s,t){
        W(34,25,"J/K",ink,16);
        L(66,61,390,61,steel,10);W(430,61,"↥",dim,21);
        for(const [k,col]of [blue,gold].entries()){
          const y=Y(k+1),t1=T(s,k);
          R(63,y-24,325,48,k?"#3d2c20":"#122e45","none",8);
          P([[63,y-27],[63,y+27],[388,y+27],[388,y-27]],col,2.5);
          W(32,y-11,k?"B":"A",col,18);W(32,y+12,q[k]+" J",col,16);
          W(432,y-10,num(t1,1)+"°",equal(t1,24)?mint:col,18);
          W(432,y+13,pm(t1-temp[k],1)+"°",dim,16);
        }
        for(const [k,val]of capacity.entries()){
          const x=X(k),y=Y(s[k]),col=[dim,blue,gold][s[k]];
          W(x,24,val,ink,18);L(x,54,x,203,steel,1.4,true);
          const w=23+val*4;
          R(x-w/2,y-15,w,30,col,ink,5);
          L(x-w/2+4,y-8,x+w/2-4,y-8,bg,2);
        }
      },
      grips:s=>capacity.map((_,k)=>rail(k,[0,1,2].map(i=>[X(k),Y(i)]),[ink,blue,gold][s[k]])),
      live:s=>[0,1].map(k=>(k?"B  ":"A  ")+Ctot(s,k)+" J/K → "+num(T(s,k),2)+" °C").join("    "),
      judge(s){
        const k=equal(T(s,0),24)?1:0,ok=hit(s);
        return {ok,note:ok?"兩杯都剛好升到目標。即使熱量相差四倍，也要看各自還差幾度。":
          (k?"B 杯":"A 杯")+(T(s,k)>24?"升溫太多。這一杯需要更多熱容量，試著換進較大片的組合。":
          "升溫還不夠。把金屬片移回架上，或換一組熱容量較小的片。")};
      }
    };
  });

  kit.consequence.add("rc-timer","讓放電曲線停一段",c=>{
    const [a,b]=c.rows,stop=[3.8,4.3,5.1][c.round],n=[2,1.5,1.25][c.round];
    const level=(c.round===1?b:a).ys[0]*n,hold=2*log(9/level);
    const start=i=>i/10,end=j=>2+j/10,volt=t=>9*exp(-t/2);
    const at=(i,j,t)=>volt(min(t,start(i))+max(0,t-end(j)));
    const X=t=>30+77*t,Y=v=>148-12*v;
    const sec=t=>num(t,1)+" s";
    return {
      ask:"在放電計時帶貼一段絕緣片，斷路時電壓保持不變。讓第 2 秒的電壓最接近 "+num(level,5)+" V，並讓後筆電壓首次出現在 "+sec(stop)+"。拖動藍色前緣、金色後緣，每格 0.1 s。",
      hint:"9 V 開始，每經過 2 秒的實際放電時間，電壓變成原來的 1/e。先在虛線找想暫存的高度。比較原本到達後筆的時刻與新時刻，絕緣片要占幾秒？",
      axes:[axis("開始保持",20,0,i=>sec(start(i))),axis("恢復放電",34,34,j=>sec(end(j)))],
      example:[round(hold*10),round((stop-b.x-2)*10)+round(hold*10)],
      draw([i,j],t){
        const u=X(start(i)),v=X(end(j)),q=x=>Y(at(i,j,x));
        W(82,17,"9 V",dim,17);W(232,17,num(at(i,j,2),3)+" V",blue,17);
        W(401,17,num(at(i,j,stop),3)+" V",gold,17);
        P(curve(54,f=>[X(5.4*f),Y(volt(5.4*f))]),steel,3);
        L(X(2),32,X(2),145,blue,1.8,true);L(X(stop),32,X(stop),145,gold,1.8,true);
        C(X(2),Y(level),6,bg,blue,2);C(X(stop),Y(b.ys[0]),6,bg,gold,2);
        P(curve(54,f=>[X(5.4*f),q(5.4*f)]),mint,3.2);
        dot(X(t*5.4),q(t*5.4),mint);
        L(u,q(start(i)),u,158,blue,2.5);
        L(v,q(end(j)),v,205,gold,2.5);
        strip(30,179,X(5.4),179,54,5);
        L(30,169,X(5.4),169,steel,6);L(u,169,v,169,ink,7);
        W(40,216,sec(start(i)),blue,17);W(87,216,"→",dim,20);
        W(129,216,sec(end(j)),gold,17);
      },
      grips:()=>[rail(0,line(20,30,158,X(2),158),blue),rail(1,line(34,X(2),205,X(5.4),205),gold)],
      live:([i,j])=>sec(start(i))+" → "+sec(end(j))+"    2 s ⋅ "+num(at(i,j,2),4)+" V    "+sec(stop)+" ⋅ "+num(at(i,j,stop),4)+" V",
      judge([i,j]){
        const stored=equal(start(i),hold,.05),dt=end(j)-start(i),ok=stored&&equal(b.x+dt,stop);
        return {ok,note:ok?"放電仍沿同一條指數曲線。絕緣片穩住電荷，把後面的時刻整段向右推。":
          !stored?at(i,j,2)>level?"保持電壓偏高。斷開前能否多放一點電？":"保持電壓偏低。試著在曲線比較高時就斷開。":
          "保持電壓合適。從原來的後筆時刻加上暫停的時間，才是新的到達時刻。"};
      }
    };
  });

  kit.consequence.add("electrolysis","換一張離子卡，吊桿還會平嗎",c=>{
    const [a,b]=c.rows,m=a.ys[0],M=[40,72,96][c.round],z=[1,3,2][c.round];
    const other=b.ys[0]*M/(63.5/2*z),balance=24*other/(m+other),weight=.01*(m+other);
    const pivot=i=>38+6*i,stop=j=>202-5*j,arm=i=>i/2+" cm",load=j=>num(j/5)+" mN";
    // A small deflection indicates which end has the larger torque.
    // A tilt is feedback on sign only. Neither mass is read from it.
    return {
      ask:"保留第一班的銅。第二班通過相同電量，換成 X 離子卡，每個離子收 "+z+" 個電子，莫耳質量 "+M+" g/mol。把兩份質量掛在 24 cm 輕桿兩端。移吊點讓桿平衡，再把右側秤標放在總重。各取最近一格。",
      hint:"假設全部電量都參與反應。相同電量析出的質量比要用每莫耳質量除以電子數。銅是 63.5 g/mol，每個離子收兩個電子。用左右力矩相等找吊點。取 g = 10 m/s²。",
      axes:[axis("吊點距銅",48,0,arm),axis("總重秤標",30,0,load)],example:[round(balance*2),round(weight*5)],
      draw([i,j],t){
        const x=pivot(i),y=stop(j);
        W(179,20,"X    "+M+" g/mol    "+z+" e⁻",gold,17);
        L(27,40,337,40,steel,6);R(x-12,35,24,11,dim,"none",2);
        S(x,47,x,68,5,7,ink);L(x,68,x,98,ink,2.5);
        const delta=balance-i/2;
        const tilt=.116*delta/(.8+abs(delta))*(.8+.2*t);
        const pin=u=>[x+(u-x)*cos(tilt),98+(u-x)*sin(tilt)];
        const left=pin(38),right=pin(326);
        L(38,98,326,98,dim,1.6,true);
        L(...left,...right,steel,10);
        L(...left,x,98,blue,3);L(x,98,...right,gold,3);
        for(let k=0;k<=48;k++){
          const [u,w]=pin(pivot(k));
          L(u,w+4,u,w+(k%4?8:13),dim,1.4);
        }
        for(const [k,col] of [blue,gold].entries()){
          const [u,w]=k?right:left;
          L(u,w,u,w+36,col,2);port(u,w,col);
          P([[u-22,w+56],[u,w+36],[u+22,w+56]],col,2);
          R(u-24,w+55,48,8,col,"none",3);
          W(k?326:38,219,k?"X":"Cu",col,19);
        }
        W(120,158,arm(i),blue,18);W(241,158,arm(48-i),gold,18);
        W(180,196,"24 cm",ink,17);
        L(378,48,378,207,steel,7);
        strip(402,202,402,52,30,5,12);
        W(444,52,"6",dim,17);W(444,202,"0",dim,17);
        A(379,y,400,y,gold,3);W(408,22,load(j),gold,17);
      },
      grips:()=>[rail(0,line(48,38,98,326,98),mint),rail(1,line(30,378,202,378,52),gold)],
      live:([i,j])=>"Cu   "+arm(i)+"    X   "+arm(48-i)+"    "+load(j),
      judge([i,j]){
        const d=balance-i/2,ok=abs(d)<=.25&&equal(j/5,weight,.1);
        return {ok,note:ok?"兩個重力的力矩互相抵消，吊秤仍要支撐它們的總重。":
          d>.25?"X 端會下沉。相同的電量要按每個離子接收的電子數折算顆數，吊點再靠近 X。":
          d<-.25?"銅端會下沉。檢查莫耳質量和電子數的比，再讓吊點靠近銅。":
          "桿能平衡了。把兩份質量相加再換成重力。這裡 1 mg 重 0.01 mN。"};
      }
    };
  });

  kit.consequence.add("equipotential-mapping","替正電滑子排一條能通過的軌道",c=>{
    const [a,b]=c.rows,initial=[.5,1,2][c.round];
    // Every rail advances y−x by 0.5 cm. The longer oblique rail lets the
    // particle bank energy early, then spend it on several uphill sections.
    const short=c.round===1,hi=short?1.5:2;
    const tracks=[[-.5,0],[0,.5],short?[-.25,.25]:[-.75,-.25]],colors=[gold,blue,violet];
    const X=k=>72+75*k,span=short?84:72,pin=k=>[X(k),202],tips=k=>tracks.map(([x,y])=>[X(k)+span*x,202-span*y]);
    const path=s=>{
      let x=3,y=1;
      return [[x,y],...s.map(i=>{const [u,v]=tracks[i];return [x+=u,y+=v];})];
    };
    const budget=s=>path(s).map(([x,y])=>initial+a.ys[0]-x-2*y);
    const target=s=>{const [x,y]=path(s)[6];return x===1&&y===2;};
    const safe=e=>e.every(q=>q>=.5&&q<=hi);
    const switches=n=>list(5,k=>Math.floor(n/3**k)%3);
    const example=switches(list(728,k=>k).find(n=>{
      const s=switches(n);return s.includes(2)&&target(s)&&safe(budget(s));
    }));
    const labels=["左 0.5","上 0.5",short?"左 0.25、上 0.25":"左 0.75、下 0.25"];
    return {
      ask:"從前筆 B(3,1) 送 +1 μC 的滑子到後筆 E(1,2)。拖動六個轉軌片，每段可往左 0.5、上 0.5，或斜走"+(short?"左 0.25 且上 0.25":"左 0.75 且下 0.25")+" cm。初動能 "+initial+" μJ，沿途須保持 0.5 到 "+hi+" μJ，含兩端。轉彎無損耗。",
      hint:"電位 V = x + 2y。電場作功等於電荷乘以起點減終點的電位。先看兩筆的總功，再問走過一段斜軌會增加還是消耗動能。K* 是試算的能量餘額，負值代表實際無法到達。",
      axes:list(5,k=>choice("轉軌片 "+(k+1),labels,1)),example,
      draw(s,t){
        const point=([x,y])=>[165+31*(x-3),100-29*(y-1)];
        const route=path(s),[x,y]=route[6],e=budget(s),Y=u=>98-26*u;
        for(let i=0;i<=9;i++){
          L(25.5,13+i*14.5,165,13+i*14.5,steel,1.2);
          L(25.5+i*15.5,13,25.5+i*15.5,143.5,steel,1.2);
        }
        L(25.5,34.75,165,100,violet,2.5,true);
        C(103,71,7,bg,mint,2);L(23,71,96,71,mint,1.5,true);
        for(const [k,id]of s.entries()){
          L(...point(route[k]),...point(route[k+1]),colors[id],3.5);
          dot(...point(route[k+1]),e[k+1]<.5||e[k+1]>hi?red:ink,3.7);
        }
        W(180,100,"B",blue,16);W(13,71,"E",mint,16);
        W(330,15,"K*  (μJ)",ink,17);
        R(235,Y(hi),216,Y(.5)-Y(hi),"#135447","none",0);
        W(210,Y(hi),hi,dim,16);W(210,Y(.5),"0.5",dim,16);
        L(235,98,451,98,dim,1.2,true);
        const p=e.map((u,k)=>[235+k*36,max(38,min(107,Y(u)))]);
        P(p,gold,2.3);
        for(const [k,q]of p.entries()){
          dot(...q,e[k]<.5||e[k]>hi?red:mint);
          if(e[k]>2.25||e[k]<0)A(...q,q[0],q[1]+(e[k]>0?-11:11),red,2);
        }
        W(330,135,"("+x+", "+y+")    ΔV = "+num(x+2*y-a.ys[0])+" V",ink,16);
        for(const [k,id]of s.entries()){
          const from=pin(k);
          for(const [n,q]of tips(k).entries()){
            L(...from,...q,steel,2.2);port(...q,colors[n]);
          }
          const to=tips(k)[id],p=from.map((x,i)=>x+.67*(to[i]-x));
          L(...from,...to,colors[id],4);A(...from,...p,colors[id],4.2);port(...from);
        }
      },
      grips:s=>s.map((id,k)=>rail(k,tips(k),colors[id])),
      live:s=>"K* (μJ)    "+budget(s).join(" → "),
      judge(s){
        const e=budget(s),k=e.findIndex(t=>t<.5||t>hi),ok=target(s)&&k<0;
        return {ok,note:ok?"端點電位同為 "+b.ys[0]+" V，總功雖為零，過程中電場仍可能先加速再減速。":
          k>=0?"第 "+k+(e[k]<.5?" 步的動能太低。把一次下降電位的路段挪到它之前。":" 步的動能太高。先拿一段去爬電位較高的坡。"):
          "每一步的動能都合格了。從終點座標反推還要往左或往上多少，記得斜軌也會改變高度。"};
      }
    };
  });

  kit.consequence.add("triboelectric","量出兩次增量之差",c=>{
    const [a,b]=c.rows,limit=[5,3,2.5][c.round],mode=["前筆減後筆","後筆減前筆","前筆減後筆，再加 2 pC"][c.round];
    const Q=1000*(a.ys[0]-b.ys[0])*(c.round===1?-1:1)+(c.round===2?2:0);
    const cap=i=>(i+1)/4,out=i=>-Q/cap(i);
    const best=list(23,i=>i).find(i=>abs(out(i))<=limit);
    const dial=list(100,j=>point(352,123,96,(150+2.4*j)*rad));
    const plate=i=>33+i*6.5,pf=i=>cap(i)+" pF",v=j=>pm((j-50)/10,1)+" V";
    return {
      ask:"把相鄰兩次的電量增量送入反相電荷放大器。輸入是"+mode+"。拉上極板改變重疊量，在不超過 ±"+limit+" V 的範圍內，讓輸出偏轉最大。再把指針放在預期讀值，取最近 0.1 V。",
      hint:"把 nC 換成 pC 再做帶符號的加減。理想放大器的輸入端維持零電位，回授電容滿足 Q = −CV。重疊越長，C 越大。表盤紅區超過這次的限制。",
      axes:[axis("回授電容",23,23,pf),axis("預期輸出",100,50,v)],example:[best,round(10*out(best))+50],
      draw([i,j],t){
        const x=plate(i),l=50-limit*10,h=50+limit*10;
        W(108,24,pf(i),blue,18);
        R(26,54,x-26,9,blue,"none",3);R(26,73,156,9,dim,"none",3);
        strip(26,93,182,93,24,4,6);
        L(26,59,16,59,ink);L(16,59,16,148,ink);
        P([[182,78],[205,78],[205,166],[183,166]],ink,2);
        P([[85,124],[183,166],[85,208]],dim,2,"#1e344d",true);
        L(16,148,85,148,ink);W(102,148,"−",ink,19);
        W(102,184,"+",ink,17);L(61,184,85,184,ink);L(61,184,61,199,ink);
        L(46,199,76,199,ink);L(51,205,71,205,ink);L(56,211,66,211,ink);
        dot(16,148,blue);W(50,130,"Q",ink,17);A(205,166,231,166,gold);
        C(352,123,107,"#132539",steel,3);
        P(dial,red,7);P(dial.slice(l,h+1),mint,7);
        for(let k=0;k<=100;k+=2)L(...point(352,123,k%10?89:82,(150+2.4*k)*rad),...dial[k],dim,1.6);
        L(352,123,...dial[j],gold,3.4);port(352,123);
        W(352,162,v(j),gold,21);W(352,202,"±"+limit+" V",mint,17);
        W(260,203,"−5",ink,16);W(445,203,"+5",ink,16);
      },
      grips:()=>[rail(0,line(23,plate(0),58,plate(23),58),blue),rail(1,dial,gold)],
      live:([i,j])=>pf(i)+"    "+v(j)+"    −CV = "+pm(-cap(i)*(j-50)/10,3)+" pC",
      judge([i,j]){
        const ok=i===best&&equal((j-50)/10,out(i),.05);
        return {ok,note:ok?"反相輸出的符號與淨電量相反。這塊回授電容再小一格就會超過量程。":
          i<best?"電容太小，輸出會超量程。先把兩次增量換成同一單位，再比能容納的電量。":
          i>best?"電容過大，還能再放大一點。試著縮短重疊，在量程內找最明顯的偏轉。":
          "電容已合適。用淨電量除以電容，別漏掉反相的負號。"};
      }
    };
  });

  kit.consequence.add("lenz","讓三組線圈接出三拍",c=>{
    const [a,b]=c.rows,w=[a.ys[0],b.ys[0],a.ys[0]],names=["A","B","C"];
    const aim=[[1,0,3],[-1,3,0],[3,0,-1]][c.round],colors=[blue,gold,mint];
    const signals=s=>s.map((n,k)=>(n-2)*w[k]+(s[(k+1)%3]-2)*w[(k+1)%3]);
    const Y=k=>41+77*k;
    // Two opposed tap banks and a neutral jumper. Restrict the loose
    // plug to a socket instead of snapping to an unrelated panel edge.
    const plugs=names.map((_,k)=>[[94,-19],[94,19],[155,0],[216,19],[216,-19]].map(([x,y])=>[x,Y(k)+y]));
    const label=n=>n===2?"旁路":pm(n-2)+" 匝";
    return {
      ask:"A、C 重播前筆的磁鐵動作，B 重播後筆。三拍依序是 AB、BC、CA 同時動。把每組線圈接到帶正負號的匝數，讓三拍的串聯總訊號依序為 "+aim.map(t=>pm(t)).join("、")+"。把插頭移到左列反接或右列正接。中間的 0 代表旁路。",
      hint:"三組線圈互不影響。每匝的感應電壓以原偏轉為單位，反接會變號。看哪一拍要互相抵消，再比較這兩組與第三組疊加時的差異。",
      axes:names.map(k=>axis(k+" 接頭",4,2,label)),example:w.map((x,k)=>2+(aim[k]-aim[(k+1)%3]+aim[(k+2)%3])/(2*x)),
      draw(s,t){
        const q=signals(s);
        for(const [k,col]of colors.entries()){
          const y=Y(k),bank=plugs[k],tip=bank[s[k]];
          R(49,y-35,213,70,"#15283b",steel,9);
          W(24,y,names[k],col,19);
          // The common lead bends into the chosen winding tap.
          for(const side of [-1,1]){
            const x=155+61*side;
            for(const dir of [-1,1]){
              const p=y+dir*19;
              L(x,p,x-11*side,p,dim,1.5);
              const turns=dir===1?1:2;
              P(curve(24,u=>[x-(11+23*u)*side,p-5*abs(sin(turns*PI*u))]),col,2);
              L(x-34*side,p,x-34*side,y,col,1.4);
              W(x+25*side,p,pm(side*(dir===1?1:2)),ink,16);
            }
          }
          L(128,y,182,y,col,1.8);W(155,y+23,"0",dim,16);
          for(const p of bank)port(...p,col);
          // Route the lead to a lower socket around the outside of the
          // winding, without passing through the upper socket.
          const edge=tip[0]<155?54:256;
          P(tip[1]>y?[[155,y-31],[edge,y-31],[edge,y],[tip[0],y],tip]:
            [[155,y-31],[tip[0],y-31],tip],col,3.3);
          port(155,y-31,ink);
        }
        for(const [k,f]of q.entries()){
          const x=300+66*k;
          W(x,27,["AB","BC","CA"][k],ink,17);
          W(x,58,pm(aim[k]),gold,18);
          L(x-28,139,x+28,139,steel,1.8);
          L(x,81,x,194,steel,1.4,true);
          P([[x-23,139],[x-8,139-aim[k]*13],[x+8,139-aim[k]*13],[x+23,139]],gold,2);
          P([[x-23,139],[x-8,139-f*13],[x+8,139-f*13],[x+23,139]],mint,3);
          W(x,216,pm(f),mint,18);
        }
      },
      grips:()=>colors.map((col,k)=>({...rail(k,plugs[k],col),reach:24})),
      live:s=>signals(s).map((x,k)=>["AB","BC","CA"][k]+"\u202f"+pm(x)).join("    "),
      judge(s){
        const q=signals(s),k=q.findIndex((x,n)=>x!==aim[n]),ok=k<0;
        return {ok,note:ok?"靠近的 S 極和遠離的 N 極在這裡都讓磁通量減少。反接繞組能翻轉其中一份訊號。":
          "第 "+(k+1)+" 拍還不合。"+(aim[k]===0?"要抵消，兩份訊號得等大反向。":
          "比較相鄰兩拍，共用的那一組會在相減時消去。改動它會同時影響兩拍。")};
      }
    };
  });

  kit.consequence.add("ampere-force","用一個磁場推兩根斜線",c=>{
    const [a,b]=c.rows,target=[[0,-.26],[.21,-.21],[-.34,0]][c.round];
    const B=i=>.2+.05*i,tip=(i,j)=>point(122,120,122*B(i),-15*j*rad);
    const board=grid(12,23,tip);
    const forces=(i,j)=>[a,b].map(r=>r.ys[0]*(B(i)/.5)*sin((15*j-r.x)*rad)/sin(r.x*rad));
    const pass=(i,j)=>forces(i,j).every((u,k)=>equal(u,target[k],.01)),unit=n=>pm(n,3)+" N";
    return {
      ask:"從水平向右逆時針量角，兩根導線的電流方向固定在前、後筆的角度。拖磁場箭頭，讓 A、B 的磁力分別是 "+target.map(unit).join("、")+"，各容許 ±0.01 N。出紙面為正，入紙面為負。",
      hint:"兩筆原力是大小。在新圖裡用右手判斷方向，磁力正比於場強乘上 sin(磁場角 − 電流角)。把原本的 0.5 T 和各筆 sin θ 也算進比例。",
      axes:[axis("磁場強度",12,0,i=>num(B(i))+" T"),axis("磁場方位",23,0,j=>j*15+"°")],
      example:board.find(p=>pass(p[2],p[3])).slice(2),
      draw([i,j],t){
        C(122,120,103,"#122538",steel,2);
        for(let k=0;k<=12;k+=2)C(122,120,122*B(k),"none",steel,1.2);
        for(let n=0;n<24;n++)L(122,120,...tip(12,n),n%6?steel:dim,1.1);
        // Signed perpendicular height, rather than the projection along
        // the wire, controls the out-of-plane magnetic force.
        const tip0=tip(i,j);
        for(const [k,r] of [a,b].entries()){
          const col=k?gold:blue,d=-r.x*rad,projection=122*B(i)*cos((15*j-r.x)*rad);
          const foot=point(122,120,projection,d);
          if(projection<0)L(122,120,...foot,col,1.6,true);
          L(...tip0,...foot,col,2.2,true);
          A(122,120,...point(122,120,110,d),col,3.5);
          C(...foot,3,bg,col,1.5);
        }
        A(122,120,...tip(i,j),mint,5);port(122,120);
        W(352,24,num(B(i))+" T     "+15*j+"°",mint,18);
        const f=forces(i,j);
        for(const [k,col]of [blue,gold].entries()){
          const y=83+k*93,x=273;
          C(x,y,16,bg,col,2);
          if(abs(f[k])<1e-6)L(x-8,y,x+8,y,col,2.5);
          else if(f[k]>0)C(x,y,5,col);
          else{L(x-7,y-7,x+7,y+7,col,2.7);L(x-7,y+7,x+7,y-7,col,2.7);}
          W(382,y-18,(k?"B   ":"A   ")+[a,b][k].x+"°",col,17);
          W(382,y+7,unit(f[k]),ink,18);
          L(274,y+35,458,y+35,steel,4);
          L(366,y+35,366+184*f[k],y+35,col,5);
          L(366+184*target[k],y+25,366+184*target[k],y+45,mint,3);
        }
      },
      grips:()=>[pad(0,1,board,mint)],
      live:([i,j])=>num(B(i))+" T    "+(j*15)+"°    "+forces(i,j).map((x,k)=>(k?"B":"A")+"\u202f"+unit(x)).join("    "),
      judge([i,j]){
        const f=forces(i,j),ok=pass(i,j);
        return {ok,note:ok?"原本兩力等大，改變場的方向後，兩條導線垂直於場的分量也分別改變了。":
          f.some((u,k)=>abs(u)>.01&&abs(target[k])<.01)?"其中一根要不受力。試著讓它平行磁場，再看另一根的正負。":
          f.some((u,k)=>u*target[k]<0)?"有一根受力方向反了。用電流方向叉乘磁場方向，朝紙面外才算正。":
          "轉方向會改變兩力的比，沿半徑拉長或縮短只會同時改變兩力的大小。"};
      }
    };
  });

  kit.consequence.add("current-balance","秤面歸零後還能上升多少",c=>{
    const [a,b]=c.rows,h=[12,27,48][c.round],g=9.8,m=.03;
    // A resting balance can measure a force deficit. Only the lower
    // setting supplies that calibration, the upper one is clipped at zero.
    const low=-a.ys[0]/m,high=(g+low)*b.x/a.x-g;
    const physical=(i,j)=>{
      const u=i/50,d=j/50,peak=high*u,v=peak+low*d;
      return {peak,v,z:1000*(.5*peak*u+.5*(peak+v)*d)};
    };
    const u=sqrt(2*h*.001/(high*(1-high/low))),X=i=>30+5.85*i;
    const secs=i=>num(i/50)+" s",V=v=>105-620*v;
    const rise=list(45,k=>[X(k),V(physical(k,0).peak)]);
    // The end jaw reads the tip through a short stalk, so both controls
    // remain available when the low-current interval is zero.
    const stop=i=>list(25,k=>[X(i+k),V(physical(i,k).v)+35]);
    return {
      ask:"磁架從靜止開始，先用較大電流升起，再換成較小電流減速。假設力不隨高度改變。拖速度圖的藍色峰頂切換電流，再沿斜線移金色終點夾，讓磁架在 "+h+" mm 高處瞬間靜止，容許 ±0.3 mm。每格 0.02 s。",
      hint:"質量 0.03 kg，g = 9.8 m/s²。用前筆的重量減支持力推回磁力，依電流比算後筆。秤面不能顯示負值。速度圖回到零時，底下的面積就是高度。",
      axes:[axis("上升加速",45,0,secs),axis("減速歷時",25,0,secs)],
      example:[round(50*u),round(-50*u*high/low)],
      draw([i,j],t){
        const {peak,v,z}=physical(i,j),x=X(i),y=X(i+j),path=stop(i);
        const top=V(peak),end=V(v),base=V(0);
        A(23,base,X(70)+7,base,dim,1.8);L(30,36,30,179,steel,1.8);
        for(let k=5;k<=70;k+=5)L(X(k),base-4,X(k),base+4,dim,1.2);
        P([[30,base],[x,top],[y,end],[y,base]],"none",0,"#143645",true);
        if(v<0){
          const cross=X(i-50*peak/low);
          P([[cross,base],[y,end],[y,base]],"none",0,"#5b343d",true);
        }
        P(rise,blue,1.5);
        for(const [k,[u,h]]of rise.entries())if(k%5===0)L(u,h-4,u,h+3,blue,1.4);
        P(path,gold,1.5);
        for(const [k,[u,h]]of path.entries())if(k%5===0)L(u,h-3,u,h+4,gold,1.4);
        L(30,base,x,top,blue,3.3);L(x,top,y,end,gold,3.3);
        L(y,end,y,end+35,gold,2.1);dot(y,end,equal(v,0)?mint:gold,5);
        const m=t*(i+j);
        dot(X(m),V((high*min(i,m)+low*max(0,m-i))/50),ink,3);
        W(92,17,"v  (mm/s)",dim,16);
        W(353,17,"h* = "+num(z,2)+" mm",equal(z,h,.3)?mint:ink,17);
        W(82,225,b.x+" A   "+secs(i),blue,17);
        W(395,225,a.x+" A   "+secs(j),gold,17);
        W(235,225,"t = "+secs(i+j),ink,16);
      },
      grips:([i])=>[rail(0,rise,blue),rail(1,stop(i),gold)],
      live:([i,j])=>b.x+" A\u202f"+secs(i)+"    "+a.x+" A\u202f"+secs(j)+"    v\u202f=\u202f"+pm(1000*physical(i,j).v)+" mm/s    h*\u202f=\u202f"+num(physical(i,j).z)+" mm",
      judge([i,j]){
        const {v,z}=physical(i,j),ok=equal(v,0)&&equal(z,h,.3);
        return {ok,note:ok?"高檔多出的上升力比低檔的向下合力小。上升加速時間較長，兩段速度圖的面積才是總位移。":
          !equal(v,0)?v>0?"終點還在上升。低檔需要更多時間，才能讓速度線回到零。":
          "終點已在回落。h* 是沒有秤面擋住時的試算位移，負值表示早就碰回秤面。":
          "速度現在為零。保持兩段時間的比例，看看速度三角形的面積怎麼改變。"};
      }
    };
  });

  kit.consequence.add("em-polarization","讓旋轉的偏振不再忽強忽弱",c=>{
    const [a,b]=c.rows,alpha=[15,35,65][c.round],ratio=[1,2,.5][c.round];
    const gainA=a.ys[0],gainB=b.ys[0]*ratio;
    const w=i=>5*i*rad,A0=alpha*rad;
    const tracks=list(35,i=>point(118,125,89,-w(i)));
    const ripple=(i,j)=>{
      const p=gainA*j/60,q=gainB*(1-j/60);
      return 100*sqrt((p-q)**2+4*p*q*cos(A0-w(i))**2)/(p+q);
    };
    const split=j=>j+" / "+(60-j);
    return {
      ask:"兩路接收器的峰值取自前筆功率和後筆功率的 "+ratio+" 倍。A 固定在 "+alpha+"°。轉動 B，再把 60 份權重分給兩路。讓入射偏振轉一圈時，加權總功率的起伏率不超過 2.5%。",
      hint:"每路功率等於峰值乘夾角的 cos²，按權重取平均。觀察哪兩個方向能互補，再補償兩路的峰值差。起伏率是最高與最低功率之差除以兩者之和。",
      axes:[axis("B 天線",35,0,i=>5*i+"°"),axis("權重 A / B",60,0,split)],
      example:[(alpha+90)/5,round(60*gainB/(gainA+gainB))],
      draw([i,j],t){
        const phi=2*PI*t,A=p=>gainA*j/60*cos(A0-p)**2,B=p=>gainB*(1-j/60)*cos(w(i)-p)**2;
        C(118,125,92,"#112d41",steel,2);P(tracks,dim,1.5);
        for(let k=0;k<36;k+=3)L(...point(118,125,80,-w(k)),...tracks[k],dim,1.5);
        L(...point(118,125,73,-phi),...point(118,125,-73,-phi),ink,2.5,true);
        for(const [theta,col,r]of [[A0,blue,74],[w(i),gold,88]])L(...point(118,125,-r,-theta),...point(118,125,r,-theta),col,5);
        port(118,125);
        W(117,14,"A "+alpha+"°    B "+i*5+"°",ink,17);
        W(345,28,"ΔP / ΣP   "+num(ripple(i,j))+"%",ripple(i,j)<=2.5?mint:ink,17);
        L(236,145,464,145,dim,1.6);
        const Y=P=>145-91*P/max(gainA,gainB);
        for(const [f,col]of [[A,blue],[B,gold],[x=>A(x)+B(x),mint]])P(curve(86,u=>[236+228*u,Y(f(2*PI*u))]),col,col===mint?3:2);
        dot(236+t*228,Y(A(phi)+B(phi)),ink);
        strip(231,186,459,186,60,10);
        L(231,178,459,178,gold,7);L(231,178,231+j*3.8,178,blue,7);
        W(345,216,"A / B   "+split(j),ink,17);
      },
      grips:()=>[rail(0,tracks,gold),rail(1,line(60,231,178,459,178),mint)],
      live:([i,j])=>"B   "+i*5+"°    A / B   "+split(j)+"    ΔP / ΣP   "+num(ripple(i,j),3)+"%",
      judge([i,j]){
        const ok=ripple(i,j)<=2.5;
        return {ok,note:ok?"偏振方向改變時，兩個垂直分量的平方和不變。接收器靈敏度不同，權重也要修正。":
          !equal(abs(i*5-alpha),90)?"看看兩條細線。能不能在一條到頂時讓另一條降到底？":
          "兩路的峰谷已交錯。現在要調整權重，讓藍線和金線的峰值一樣高。"};
      }
    };
  });

  kit.consequence.add("tangent-galvanometer","替慢磁針配一只換向器",c=>{
    const [a,b]=c.rows,goal=[14.04,-7.13,47.73][c.round];
    const gain=(tan(a.ys[0]*rad)/a.x+tan(b.ys[0]*rad)/b.x)/2;
    const currents=(i,j)=>[(i?1:-1)*a.x,(j?1:-1)*b.x];
    const angle=(i,j,n)=>{const [u,v]=currents(i,j);return atan(gain*(n*u+(60-n)*v)/60)/rad;};
    const cost=n=>(n*a.x*a.x+(60-n)*b.x*b.x)/60;
    const options=list(3,k=>list(60,n=>[k%2,k>>1,n])).flat().filter(s=>equal(angle(...s),goal,.2));
    const best=options.sort((u,v)=>cost(u[2])-cost(v[2]))[0];
    const wheel=list(60,n=>point(116,119,86,(135+4.5*n)*rad));
    const part=n=>n+" / "+(60-n);
    return {
      ask:"兩檔電流快速交替，慢磁針只跟隨平均磁場。點右邊的接頭切換各自極性，移動扇形接片分配每週期的 60 格時間。讓偏角落在 "+pm(goal)+"° 的 ±0.2° 內，並讓線圈平均發熱最小。",
      hint:"正切值除以電流，兩筆應給相同標定。對帶符號電流取時間平均，再換回偏角。發熱要改算電流平方的時間平均，負向通電也會發熱。",
      axes:[choice(a.x+" mA",["−","+"]),choice(b.x+" mA",["−","+"]),axis("兩檔用時",60,30,part)],example:best,
      draw([i,j,n],t){
        P(wheel,gold,14);if(n>0)P(wheel.slice(0,n+1),blue,14);
        for(let k=0;k<=60;k+=2)L(...point(116,119,k%10?81:74,(135+4.5*k)*rad),...wheel[k],bg,2);
        L(116,119,...wheel[n],ink,2.3);
        C(116,119,62,"#172d43",steel,2);
        L(116,65,116,173,dim,1.5,true);
        L(116,119,...point(116,119,56,(goal-90)*rad),mint,4);
        A(116,119,...point(116,119,46,(angle(i,j,n)-90)*rad),ink,3);
        port(116,119);
        W(116,213,part(n),ink,19);
        for(const [k,v]of currents(i,j).entries()){
          const x=290+k*112,y=75,col=k?gold:blue;
          W(x,29,pm(v)+" mA",col,17);
          L(x-27,y-15,x+27,y-(v>0?15:-15),col,3);
          L(x-27,y+15,x+27,y+(v>0?15:-15),col,3);
          for(const d of [-1,1])for(const p of [-1,1])port(x+d*27,y+p*15,col);
        }
        const level=v=>161-.2*v,X=243+3.4*n;
        L(243,161,447,161,dim,1.4,true);
        const [u,v]=currents(i,j);
        L(243,level(u),X,level(u),blue,4);L(X,level(v),447,level(v),gold,4);
        L(X,level(u),X,level(v),dim,1.5);
        W(347,222,"⟨I²⟩  "+num(cost(n),1)+" mA²",ink,16);
      },
      grips:()=>[toggle(0,290,75,blue,a.x+" mA"),toggle(1,402,75,gold,b.x+" mA"),rail(2,wheel,mint)],
      live:([i,j,n])=>currents(i,j).map(v=>pm(v)+" mA").join("    ")+"    "+part(n)+"    θ = "+pm(angle(i,j,n))+"°    ⟨I²⟩ = "+num(cost(n))+" mA²",
      judge([i,j,n]){
        const ok=equal(angle(i,j,n),goal,.2)&&equal(cost(n),cost(best[2]));
        return {ok,note:ok?"磁針可由相反的電流部分抵消，發熱卻不會抵消。用較小電流的時間越長，這組線圈越省電。":
          !equal(angle(i,j,n),goal,.2)?"先從目標偏角的正切值反推平均電流。它要落在兩個帶正負號的檔位之間。":
          "方位符合，但還能更省電。重新選擇兩檔的方向，試著讓大電流占更短時間。"};
      }
    };
  });

  kit.consequence.add("solenoid-field","消掉兩端一起變的磁場",c=>{
    const [a,b]=c.rows,goal=[-18,27,-36][c.round],wind=[120,180];
    const terms=(i,j,p,q)=>[i*120*(p?1:-1)/10,j*180*(q?1:-1)/10];
    const emf=(i,j,p,q)=>{
      const [x,y]=terms(i,j,p,q);
      return .1*(x*a.ys[0]-y*b.ys[0]);
    };
    const step=abs(goal)*100/(a.ys[0]+b.ys[0]);
    const area=i=>num(i/10)+" cm²",width=n=>12+5*n,polarity=["反接","正接"];
    return {
      ask:"在兩個測點放入 120、180 匝的小拾波環，環內場視為均勻。拉環調有效面積，點接頭選正反接。讓兩端同時增加等量磁場時，串聯電壓為零。若左端在 1 秒內降到零、右端同時加倍，平均電壓要是 "+pm(goal)+" μV，容許 ±0.03 μV。",
      hint:"正接時磁場減少給正電壓。一秒內每匝每平方公分減少 1 mT，平均產生 0.1 μV。要抵消相同的場變，先比較有正負號的匝數乘面積。",
      axes:[axis("左環面積",25,0,area),axis("右環面積",25,0,area),choice("左接頭",polarity),choice("右接頭",polarity)],
      example:[round(step/120),round(step/180),+(goal>0),+(goal<0)],
      draw([i,j,p,q],t){
        const signals=terms(i,j,p,q);
        for(const [k,col] of [blue,gold].entries()){
          const x=k?263:30,n=k?j:i,sign=k?q:p,y=88;
          const u=x+width(n);
          W(x+87,22,(k?b.x:a.x)+" cm    N="+wind[k],col,17);
          R(x,45,144,84,"#142d43",steel,5);
          for(let n=0;n<6;n++)for(let m=0;m<3;m++)dot(x+n*23+15,61+27*m,dim,2);
          L(x+12,51,x+12,125,col,4);
          L(u,51,u,69,col,4);L(u,107,u,125,col,4);
          L(u,69,u,107,dim,2,true);L(u,69,x+156,69,col,2.5);L(u,107,x+156,107,col,2.5);
          R(u-6,76,12,24,col,bg,2);
          L(x+12,51,u,51,col,3);L(x+12,125,u,125,col,3);
          strip(x+12,136,x+137,136,25,5);
          W(x+80,168,area(n),ink,17);
          const cx=x+172;
          L(cx-16,69,cx+16,sign?69:107,col,2.7);
          L(cx-16,107,cx+16,sign?107:69,col,2.7);
          for(const a of [-16,16])for(const b of [69,107])port(cx+a,b,col);
          W(cx,137,sign?"+":"−",col,20);
        }
        P([[218,107],[233,107],[233,193],[464,193],[464,69],[451,69]],ink,2);
        W(236,218,"ΣNA    "+pm(signals[0]+signals[1])+" cm²",equal(signals[0]+signals[1],0)?mint:ink,18);
      },
      grips:()=>[rail(0,line(25,42,88,167,88),blue),rail(1,line(25,275,88,400,88),gold),
        toggle(2,202,88,blue,"左接頭"),toggle(3,435,88,gold,"右接頭")],
      live:s=>"ΣNA   "+pm(terms(...s).reduce((x,y)=>x+y))+" cm²    U = "+pm(emf(...s),4)+" μV",
      judge(s){
        const [x,y]=terms(...s),U=emf(...s),ok=equal(x+y,0)&&equal(U,goal,.03);
        return {ok,note:ok?"兩環的有效匝面積等大反向。共同場變被抵消，兩端相反的變化反倒會在電表上相加。":
          !equal(x+y,0)?"讓兩個帶正負號的匝面積相加為零。只有面積相同還不夠，兩環的匝數不同。":
          goal*U<0?"相同的變化已能抵消。左右兩個接頭都反轉時，電表的符號會怎麼變？":
          "共同場變已抵消。維持面積比，從兩端各自的場變推算總電壓。"};
      }
    };
  });

  kit.consequence.add("halflife","把時間圖切成等量的三份",c=>{
    const [a,b]=c.rows,tau=(b.x-a.x)/log((a.ys[0]-20)/(b.ys[0]-20)),T=3*(c.round+1),N=10*T;
    const start=a.ys[0]-20,net=t=>start*exp(-t/tau),sum=t=>tau*(start-net(t));
    const cuts=[1,2].map(k=>-tau*log(1-k/3*(1-net(T)/start)));
    const X=i=>49+405*i/N,Y=i=>115-.84*net(i/10),Z=i=>193-49*sum(i/10)/sum(T),stamp=i=>num(i/10)+" s";
    const counts=(i,j)=>[sum(i/10),sum(j/10)-sum(i/10),sum(T)-sum(j/10)];
    return {
      ask:"從前筆時刻重新計時，觀察接下來 "+T+" 秒。沿上方每秒淨計數曲線移藍閘，再沿下方累計曲線移金閘，將預期淨計數分成三等份。藍閘在前、金閘在後，各自取最接近的 0.1 秒。",
      hint:"先從兩筆都扣掉每秒 20 次背景，再求半衰期。曲線下的面積是累計淨計數。指數曲線的面積和那一段掉下來的高度成正比，試試把總落差三等分。",
      axes:[axis("第一道閘",N,0,stamp),axis("第二道閘",N,N,stamp)],example:cuts.map(x=>round(10*x)),
      draw([i,j],t){
        const good=i<=j;
        for(const [u,v,col]of good?[[0,i,"#16405c"],[i,j,"#403822"],[j,N,"#123d36"]]:[[0,N,"#302130"]]){
          const points=list(v-u,k=>[X(u+k),Y(u+k)]);
          P([[X(u),115],...points,[X(v),115]],"none",0,col,true);
        }
        W(21,79,"R",dim,18);W(21,162,"Σ",dim,18);
        P(list(N,k=>[X(k),Y(k)]),ink,2.5);
        strip(X(0),116,X(N),116,N,10);
        L(X(0),193,X(N),193,steel,1.6);
        P(list(N,k=>[X(k),Z(k)]),mint,2.5);
        // Both readings belong to the same proposed gate times.
        // Indicate the pupils' own count intervals, not the correct cuts.
        for(const [n,col]of [[i,blue],[j,gold]]){
          L(X(n),Y(n),X(n),Z(n),col,2.2);
          L(X(0),Z(n),X(n),Z(n),col,1.6,true);
          dot(X(n),Y(n),col);dot(X(n),Z(n),col);
        }
        dot(X(N*t),Y(N*t),ink,3.2);dot(X(N*t),Z(N*t),ink,3.2);
        W(82,19,stamp(i),blue,17);W(239,19,"N    0 → "+num(sum(T),1),ink,17);W(398,19,stamp(j),gold,17);
        W(32,221,"0",dim,16);W(443,221,stamp(N),dim,16);
        W(231,221,good?counts(i,j).map(x=>num(x,1)).join("    |    "):"↔",mint,17);
      },
      grips:()=>[rail(0,list(N,i=>[X(i),Y(i)]),blue),rail(1,list(N,j=>[X(j),Z(j)]),gold)],
      live:([i,j])=>stamp(i)+"    "+stamp(j)+"    "+(i<=j?counts(i,j).map(x=>num(x,2)).join("   |   "):"兩道閘順序相反"),
      judge([i,j]){
        const ok=equal(i/10,cuts[0],.05)&&equal(j/10,cuts[1],.05);
        return {ok,note:ok?"早期的淨計數率較高。三份面積相同，所需的時間會一段比一段長。取整後的數字可以略有差異。":
          i>=j?"先分開兩道閘，讓第一道落在較早的時刻。":
          "比較三段淨計數。要挪走某一段多出的面積，把它的邊界往內移，再看曲線和虛線的交點。"};
      }
    };
  });

  kit.consequence.add("rutherford","在軌道最近處放一條切線",c=>{
    const [a,b]=c.rows,scale=[.5,1.5,2][c.round];
    const size=r=>r.x*tan(rad*r.ys[0]/2),beta=(a.x+b.x)*scale/(size(a)+size(b));
    const rho=1+hypot(1,beta),phi=90+atan(1/beta)/rad;
    const r=i=>1+i/10,deg=j=>90+2*j,site=(i,j)=>point(213,207,39*r(i),-deg(j)*rad);
    const dial=list(45,j=>point(213,207,191,-deg(j)*rad));
    const radius=i=>num(r(i))+" a",angle=j=>deg(j)+"°";
    return {
      ask:"把入射偏距改成兩筆平均的 "+scale+" 倍。粒子由左向右，從中心上方掠過。轉外弧定方位，沿同一半徑移動切線，標出最近點。綠線試畫這組設定的軌道，能量不足時不會出現。方位從向右逆時針量，取最近 2° 和 0.1 a。",
      hint:"兩筆 b tan(散射角/2) 的平均是長度單位 a。新偏距除以 a 得 β。能量與角動量守恆給出 (r/a)² = 2r/a + β²。最近點在入射來向與出射方向的角平分線上。",
      axes:[axis("最近距離",30,0,radius),axis("最近點方位",45,0,angle)],
      example:[round((rho-1)*10),round((phi-90)/2)],
      draw([i,j],t){
        const [x,y]=site(i,j),d=deg(j)*rad,dx=20*sin(d),dy=20*cos(d),lane=207-39*beta;
        for(let n=1;n<=4;n++)P(curve(36,u=>point(213,207,39*n,-(90+90*u)*rad)),steel,1.4);
        L(22,207,248,207,dim,1.5);L(213,16,213,222,dim,1.6);
        L(33,lane,213,lane,blue,1.7,true);
        A(33,lane,93,lane,blue,3);L(213,lane,213,207,blue,2.6);
        P(dial,steel,8);
        for(const [k,p]of dial.entries())L(...point(213,207,k%5?185:180,-deg(k)*rad),...p,dim,1.6);
        L(213,207,...dial[j],gold,2.4);
        // Repulsive Kepler orbit r/a = (e²−1)/(e cos δ−1).
        // Use the trial periapsis and orientation, not the solved β.
        // Clip to the quadrant of this sector and its 4.4 a field.
        const e=r(i)-1;
        if(e>1){
          const limit=Math.acos((1+(e*e-1)/4.4)/e);
          const lo=max(-limit,PI/2-d),hi=min(limit,PI-d);
          const at=u=>{
            const q=hi-u*(hi-lo),rho=(e*e-1)/(e*cos(q)-1);
            return point(213,207,39*rho,-d-q);
          };
          P(curve(56,at),mint,2.5);dot(...at(t),ink,3);
        }else if(e===1)L(x,y,...point(213,207,171.6,-d),mint,3.4);
        A(x-dx,y-dy,x+dx,y+dy,ink,3.2);
        C(213,207,8,gold);W(246,193,"+",gold,19);
        W(354,22,"b / a = "+num(beta,3),ink,17);
        W(354,55,"r = "+radius(i),mint,19);W(354,87,"φ = "+angle(j),gold,18);
        P(curve(42,u=>point(360,205,81,-u*PI)),steel,1.7);
        L(280,205,442,205,dim,1.6);
        A(280,205,360,205,blue,3.1);
        L(360,205,...point(360,205,81,-d),gold,1.9,true);
        A(360,205,...point(360,205,81,PI-2*d),mint,3.5);
        port(360,205,ink);
      },
      grips:([,j])=>[rail(0,list(30,i=>site(i,j)),mint),rail(1,dial,gold)],
      live:([i,j])=>radius(i)+"    "+angle(j)+"    (r/a)² − 2r/a = "+num(r(i)**2-2*r(i),2),
      judge([i,j]){
        const right=equal(deg(j),phi,1),ok=right&&equal(r(i),rho,.05);
        return {ok,note:ok?"半徑方向的速度分量在最近點為零。速度沿切線，最近距離仍大於入射偏距。":
          !right?"沿原路回望，是從中心指向左方的 180°。先用新的偏距算出射方向，再分這兩個方向的夾角。":
          "方向合適。取距離方程的正根，別把瞄準的偏距直接當成最近距離。"};
      }
    };
  });

  kit.consequence.add("radiation-shielding","兩張濾片之間的補光",c=>{
    const [a,b]=c.rows,A0=(a.ys[0]-5)/160,B0=(b.ys[0]-5)/160;
    const power=[40,60,80][c.round],part=[.7,.35,.55][c.round];
    const outputs=(p,f)=>[B0,A0].map(q=>160*A0*B0+p*(1-f+f*q));
    const target=outputs(power,part).map(t=>round(100*t)/100);
    const values=(i,j)=>outputs(5*i,j/20),f=j=>j*5+"%",p=i=>String(5*i);
    const mirror=list(20,j=>point(241,196,45,(-30-6*j)*rad));
    return {
      ask:"把兩筆淨訊號占 160 的比例當作亮度卡 A、B 的透射率。給兩條光路各送入 160，另用同一設定的補光燈。調左方燈量，轉分光臂選兩卡間的份額，餘光在末端加入。讓 AB、BA 的亮度各為 "+target.map(x=>x.toFixed(2)).join("、")+"，各容許 ±0.02。",
      hint:"先扣掉兩筆各自的固定背景 5，新光路沒有背景。原光穿過兩卡，順序不影響結果。對調時兩路的亮度差來自哪一份補光？",
      axes:[axis("每路補光量",20,0,p),axis("卡間份額",20,0,f)],example:[power/5,part*20],
      draw([i,j],t){
        const readings=values(i,j);
        for(const [k,out]of readings.entries()){
          const y=38+k*64;
          W(97,y,"160",ink,16);A(121,y,381,y,blue,2.6);
          for(const [n,x]of [157,274].entries()){
            const type=k!==n;
            R(x-16,y-20,32,40,type?"#31284c":"#1a3947",type?violet:mint,6);
            W(x,y,type?"B":"A",ink,17);
          }
          for(const x of [216,341])C(x,y,5,bg,gold,2);
          W(422,y,out.toFixed(2),ink,17);
        }
        P([[241,196],[216,196],[216,38]],gold,1.5+3*j/20);
        P([[241,196],[341,196],[341,38]],gold,1.5+3*(1-j/20));
        P(mirror,steel,6);L(241,196,...mirror[j],gold,4);port(241,196);
        R(22,34,28,149,"#2e3747",dim,5);
        R(24,181-7*i,24,7*i,gold,"none",0);
        strip(56,181,56,41,20,5);
        W(35,214,p(i),gold,18);
        L(50,181,100,181,dim,2.5);
        C(123,181,23,"#403525",gold,2);
        S(112,181,134,181,3,5,gold);
        P([[146,181],[178,181],[190,196],[241,196]],gold,2+i/8);
        W(163,216,f(j),gold,17);
        W(388,188,f(20-j),gold,17);
      },
      grips:()=>[rail(0,line(20,36,181,36,41),gold),rail(1,mirror,mint)],
      live:([i,j])=>p(i)+" × "+f(j)+"    AB   BA    "+values(i,j).map(x=>x.toFixed(3)).join("    "),
      judge([i,j]){
        const out=values(i,j),ok=out.every((u,k)=>equal(u,target[k],.02));
        return {ok,note:ok?"穿過兩卡的部分相同，末端加的也相同。兩個讀值的差只取決於中途補光與後一張卡。":
          !equal(out[1]-out[0],target[1]-target[0],.04)?"先比 BA 和 AB 的差。卡間補光乘以兩卡透射率之差，就是這個亮度差。":
          "兩路的差已很接近。保持中間那一份的量，再調整完全不經過卡片的末端補光。"};
      }
    };
  });

  kit.consequence.add("cathode-ray-em","把頻閃燈對準兩個重合的光點",c=>{
    const [a,b]=c.rows,d=[4,8,6][c.round],sense=c.round===1?-1:1;
    // Plot two independent traces on the same circle. The source cards
    // specify 50 V and 200 V. A common radius comes from the recorded pair.
    const radius=(a.ys[0]+b.ys[0])*.005,speed=sqrt(2*50*1.759e11),period=2*PI*radius/speed*1e9;
    const first=sense===1?2*d:(period+2*d)/3,turn=360*first/period;
    const scope=list(119,j=>point(122,119,103,-j*3*rad));
    const phase=(t,k)=>(k?sense*2*(t-d):t)*2*PI/period;
    const time=i=>i/2+" ns",angle=j=>j*3+"°";
    return {
      ask:"把兩條圓軌跡重疊播放。A 從最右端逆時針出發，B 晚 "+d+" ns 從同一端"+(sense===1?"同向":"反向")+"出發。移右側快門和圓周準星，標出 B 出發後首次相遇的時刻和位置。取最近 0.5 ns、3°。向右為 0°，逆時針為正。",
      hint:"用前筆 50 V 和比荷 1.759×10¹¹ C/kg 求速率，再用量到的平均半徑求週期。速率正比於電壓平方根。反向時要看兩束合計轉了幾圈，位置請用取整前的相遇時刻。",
      axes:[axis("快門時刻",50,0,time),axis("準星方位",119,0,angle)],example:[round(2*first),round(turn/3)],
      draw([i,j],t){
        const pos=(u,k)=>point(122,119,74,-phase(u,k)),u=t*i/2;
        C(122,119,103,"#142639",steel,2);C(122,119,74,"none",dim,2);
        for(let n=0;n<120;n+=2)L(...point(122,119,n%10?98:91,-n*3*rad),...scope[n],dim,1.3);
        L(122,119,208,119,dim,1.5,true);
        L(122,119,...scope[j],mint,2.3);port(122,119);
        for(const [k,col] of [blue,gold].entries()){
          if(k&&i/2<d)continue;
          P(curve(48,f=>pos(k?d+f*(i/2-d):f*i/2,k)),col,k?2.8:5);
          C(...pos(i/2,k),k?5:9,bg,col,2);
          if(u>=(k?d:0))dot(...pos(u,k),col,4);
        }
        W(309,35,"A   50 V",blue,17);
        W(309,68,"B   200 V",gold,17);
        W(309,102,(sense===1?"↺":"↻")+"  +"+d+" ns",gold,18);
        W(310,155,angle(j),mint,20);W(310,197,time(i),ink,18);
        strip(429,219,429,19,50,5,9);
        L(413,219,413,19,steel,6);L(413,219,413,219-i*4,ink,4);
        L(395,219-8*d,437,219-8*d,gold,2.4);
      },
      grips:()=>[rail(0,line(50,413,219,413,19),ink),rail(1,scope,mint)],
      live:([i,j])=>time(i)+"    "+angle(j)+"    B   "+(i/2<d?"尚未出發":(i/2-d)+" ns"),
      judge([i,j]){
        const ok=equal(i/2,first,.25)&&equal(j*3,turn,1.5);
        return {ok,note:ok?"半徑相同只代表走同一個圓。加速電壓不同，沿圓前進的速度和週期也不同。":
          i/2<=d?"先讓兩束都出發。B 起步時，A 已經走過一小段。":
          !equal(i/2,first,.25)?sense===1?"用兩束的速率差，算 B 還要花多久追回 A 的領先弧長。":
          "兩束相向而行。A 全程和 B 延遲起步後的弧長相加，第一次相遇時正好一圈。":
          "快門時刻已最接近。從右端看 A 的轉角，使用取整前的時間算出相遇位置。"};
      }
    };
  });

  kit.consequence.add("geiger-statistics","兩個時窗共用一串事件",c=>{
    const [a,b]=c.rows,limit=[4.8,4.5,4][c.round],rate=5;
    const total=rate*(a.x+b.x),overlap=i=>a.x-2.5*i;
    const sigma=i=>sqrt(total+2*rate*overlap(i)),uncert=i=>100*sigma(i)/total;
    const best=list(30,i=>i).find(i=>uncert(i)<=limit);
    const at=(t,r=92)=>point(112,116,r,(120+300*t/(a.x+b.x))*rad);
    const reader=list(30,i=>at(2.5*i)),band=j=>20+j/2,delay=i=>2.5*i+" s",bar=j=>"±"+band(j);
    return {
      ask:"把兩筆量測的長度當成同一串事件的兩個時窗，重疊時同一事件會數兩次。沿圓周拖金色第二窗，找相加後相對標準差不超過 "+limit+"% 的最早起點，再把誤差棒半長設為總計數的標準差，取最近 0.5 次。",
      hint:"每秒平均 5 次。先用原相對標準差反推每窗的預期次數。把時間拆成只數一次和數兩次的部分，獨立區段的變異數能相加，重複區的次數乘二，變異數會乘幾倍？",
      axes:[axis("第二窗起點",30,0,delay),axis("誤差棒半長",44,0,bar)],
      example:[best,round(2*sigma(best))-40],
      draw([i,j],t){
        const delay=2.5*i,h=band(j)*2.2,y=217-4.3*j;
        const arc=(start,length,r,col,w)=>{
          if(length>0)P(curve(70,u=>at(start+u*length,r)),col,w);
        };
        C(112,116,104,"#11273e",steel,2);
        for(let n=0;n<=a.x+b.x;n+=5)L(...at(n,n%25?94:61),...at(n,101),dim,1.3);
        arc(0,a.x+b.x,62,steel,8);arc(0,a.x+b.x,92,steel,8);
        arc(0,a.x,62,blue,9);
        arc(delay,b.x,92,gold,9);
        arc(delay,overlap(i),77,mint,7);
        L(...at(a.x,56),...at(a.x,84),blue,2);
        L(...at(delay,72),...at(delay,99),gold,2);
        dot(...at(delay+b.x),ink,3);
        W(112,87,a.x+" s",blue,16);
        W(112,116,"∩   "+overlap(i)+" s",mint,16);
        W(112,145,b.x+" s",gold,16);
        W(112,215,"+"+delay+" s",gold,17);
        L(268,116,362,116,dim,1.6,true);
        L(313,116-h,313,116+h,blue,3.3);
        for(const u of [116-h,116+h])L(291,u,335,u,blue,3.3);
        port(313,116,ink);
        R(270,99,86,34,"#153549",steel,6);
        W(313,116,"μ = "+total,ink,17);
        W(309,224,bar(j),blue,17);
        strip(425,217,425,217-44*4.3,44,4,9);
        L(407,217,407,217-44*4.3,steel,5);
        L(407,217,407,y,blue,4);A(398,y,351,116-h,blue,1.8);
        W(454,26,"42",dim,16);W(454,217,"20",dim,16);
      },
      grips:()=>[rail(0,reader,gold),rail(1,line(44,407,217,407,217-44*4.3),blue)],
      live:([i,j])=>delay(i)+"    ∩\u202f"+overlap(i)+" s    "+bar(j)+"    σ?\u202f/\u202fμ\u202f"+num(100*band(j)/total,3)+"%",
      judge([i,j]){
        const ok=i===best&&equal(band(j),sigma(i),.25);
        return {ok,note:(ok?"重疊讓同一串事件一起起伏。維持這個總計數期望值，錯開兩窗能降低變異數。":
          i<best?"重疊太久。只數一次的區段貢獻一次平均數，數兩次的區段要貢獻四倍平均數。":
          i>best?"精度足夠，還能再少等一點。試試提前第二窗，看看哪一刻剛好符合。":
          "起點合適。把三段變異數相加再開根號，誤差棒往左和往右各伸一個標準差。")+
          "    σ/μ = "+num(uncert(i),4)+"%"};
      }
    };
  });

  kit.consequence.add("nuclear-chain-reaction","在五代一格的接力圖抓到超前",c=>{
    const [a,b]=c.rows,A0=[118,158,194][c.round],B0=100;
    // Abstract expected sizes only. Treat both observed multipliers as
    // exact for this new chart so display rounding cannot affect a grade.
    const gainA=a.ys[0]/100,gainB=b.ys[0]/100;
    const ratio=n=>B0/A0*(gainB/gainA)**n,lead=n=>100*(ratio(n)-1);
    const event=list(20,n=>n).find(n=>ratio(n)>1);
    const x=k=>26+9*k,y=k=>119-111*log(ratio(k));
    const eventTrack=list(20,k=>[x(k),y(k)]),jaw=j=>258+4*j;
    const time=i=>5*i+" 代",delta=j=>num(j/10,1)+"%";
    return {
      ask:"數學接力圖上，A 從 "+A0+" 開始，B 從 100 開始。每五代，A、B 各乘上前、後筆顯示值除以 100，視為精確倍率。沿左圖移動接力棒，找 B 首次超過 A 的五代節點。拉開右下量爪，以 A 為基準標出 B 領先的百分比，取最近 0.1%。",
      hint:"左圖畫 ln(B/A)，零線表示兩者相等。每一格，B/A 會乘上兩個倍率的比。先找由負變正的那一步，再用新比值減一算領先百分比。不要把兩隊總數當分母。",
      axes:[axis("接力進度",20,0,time),axis("B 領先",50,0,delta)],example:[event,round(10*lead(event))],
      draw([i,j],t){
        W(118,17,"ln(B/A)",ink,17);
        for(let k=0;k<=20;k+=5)L(x(k),34,x(k),207,steel,1.5);
        L(22,119,213,119,dim,1.8,true);W(12,119,"0",dim,16);
        P(eventTrack,blue,2.4);
        if(i)P(eventTrack.slice(0,i+1),gold,3.4);
        for(let k=0;k<=20;k++)dot(x(k),y(k),k<i?gold:blue,k%5?2.8:4);
        L(x(i),y(i),x(i),206,gold,1.6,true);
        dot(x(t*i),y(t*i),ink,3);
        W(119,223,time(i),gold,17);
        const a=jaw(0)+88,b=jaw(0)+88*ratio(i);
        W(238,45,"A",blue,17);W(238,83,"B",gold,17);
        L(jaw(0),45,a,45,blue,8);L(jaw(0),83,b,83,gold,8);
        L(a,34,a,105,blue,2.2,true);
        L(b,72,b,104,gold,2);dot(b,83,ink);
        W(356,120,"B / A   "+num(ratio(i),5),ink,17);
        L(258,168,458,168,steel,9);strip(258,175,458,175,50,10,10);
        L(258,147,258,184,blue,3);L(258,168,jaw(j),168,mint,5);
        L(jaw(j),143,jaw(j),169,mint,4);
        W(269,205,"0%",dim,16);W(447,205,"5%",dim,16);
        W(356,211,delta(j),mint,18);
      },
      grips:()=>[rail(0,eventTrack,gold),rail(1,line(50,jaw(0),153,jaw(50),153),mint)],
      live:([i,j])=>time(i)+"    B\u202f/\u202fA\u202f=\u202f"+num(ratio(i),5)+"    "+delta(j),
      judge([i,j]){
        const ok=i===event&&equal(j/10,lead(i),.05);
        return {ok,note:ok?"每一格都讓比值乘上一樣的倍數。超前的時刻取決於開局差距，百分比要用當時的 A 作基準。":
          i<event?"B 的預期數還沒有超過 A。觀察左圖的零線和每五代的節點。":
          i>event?"B 已超前，但上一個五代節點也可能已經超前。找第一個比值大於一的位置。":
          "節點對了。用這一刻 B 減 A，再除以這一刻的 A，最後才換成百分比。"};
      }
    };
  });
})(window.ProbeLab);
