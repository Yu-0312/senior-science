(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart}=kit.inquiryMech;
  const {abs,sin,cos,tan,sqrt,min,max,round,PI,hypot,atan2}=Math;

  register("torque-equilibrium","雙齒支架托平兩根桿",
    "量兩個不同右力臂的淨力矩。原樣保留兩組配重位置，改移支點，每根桿能各自水平嗎？",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"右側砝碼至少換一次位置，保留兩個有正負號的淨力矩。"};
    const mass=rows.reduce((s,r)=>s+(19.6*r.x-r.ys[0])/4.9,0)/2,total=(mass+2)*9.8;
    const X=x=>154+x*2.02;
    return {
      keys:rows.map(r=>r.k),
      ask:"拖上齒移動整座支架，拖下齒調齒距。兩根桿各用一齒支撐，支點位置各取最近的 2 cm，向右為正。",
      hint:"先從兩筆淨力矩反推左配重。支點右移時，左力臂變長，右力臂變短。淨力矩的改變量跟兩邊的總重量有關。",
      axes:[scale("上齒位置",45,17,i=>2*i-34," cm"),scale("兩齒間距",40,0,j=>2*j," cm")],
      grips:([i])=>[rail(0,line(45,X(-34),91,X(56),91)),rail(1,line(40,X(2*i-34),190,X(2*i+46),190),gold)],
      draw([i,j],t){
        const U=X(2*i-34),V=X(2*(i+j)-34);
        P([[U,91],[U,108],[V,108],[V,117]],dim,3);
        L(V,157,V,190,dim,3);
        for(const [k,r] of rows.entries()){
          const y=72+k*99,u=k?V:U,q=X(r.x*100),b=k?gold:mint;
          R(22,y-6,426,12,steel,dim,3);
          for(let h=-60;h<=140;h+=5)L(X(h),y-5,X(h),y+(h%25?0:6),dim,1.2);
          L(154,y-29,154,y+18,dim,2);
          for(const [p,v] of [[X(-50),"?"],[q,"2 kg"]]){
            R(p-22,y-44,44,36,steel,b,5);W(p,y-25,v,b,17);
          }
          P([[u-14,y+29],[u,y+6],[u+14,y+29],[u-14,y+29]],b,3);
          W(r.x<.55?307:178,y-25,r.x+" m",ink,17);
          W(q<340?418:272,y-25,r.ys[0]+" N·m",ink,16);
          const p=r.ys[0]-total*(2*i-34+2*k*j)/100;
          if(abs(p)>.31&&t<1)A(455,y,455,y+22*Math.sign(p)*sin(PI*t),b,2);
        }
        W(237,221,(2*i-34)+" cm   /   "+(2*(i+j)-34)+" cm",ink,18);
      },
      live:([i,j])=>text("上齒 @0 cm，下齒 @1 cm。兩個舊支點都在 0 cm。",2*i-34,2*(i+j)-34),
      judge([i,j]){
        const k=rows.findIndex((r,l)=>abs(100*r.ys[0]/total-(2*i-34+2*l*j))>1.00001);
        if(k<0)return {ok:true,note:text("兩筆都支持左端 @0 kg。移支點時，兩個重量產生的力矩同時改變。",n(mass))};
        return {ok:false,note:text("右砝碼在 @0 m 的桿仍有 @1 N·m 淨力矩，正值偏順時針。改支點時兩個力臂都要重算。",rows[k].x,n(rows[k].ys[0]-total*(2*i-34+2*k*j)/100))};
      }
    };
  });

  register("force-table","不拆繩，怎麼換方向？",
    "量到目標合力，再量一組第三繩方向和合力大小都不同的對照。能在對照盤上加一條繩，重現目標向量嗎？",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&b.ys[0]!==c.target&&b.x!==a.x);
    if(!rows)return {need:text("找一組合力 @0 N 的拉法。對照組要換第三繩方向，合力也不能相同。",c.target)};
    const vec=r=>[3-r.z*[1,0,.6][r.x],4-r.z*[0,1,.8][r.x]];
    const [A1,B1]=vec(rows[0]),[x,y]=vec(rows[1]),angle=atan2(B1-y,A1-x)*180/PI;
    const target=hypot(A1-x,B1-y),ring=arc(71,104,120,83,0,-355);
    const loads=line(40,235,45,235,201);
    const force=(i,j)=>[x+j*cos(deg(5*i))/4,y+j*sin(deg(5*i))/4];
    return {
      keys:rows.map(r=>r.k),
      ask:text("藍箭頭是 @0 N 的對照。轉左盤改加繩方向，拉中間的彈簧改張力。重現 @1 N 那次的大小和方向，分別取最近的 0.25 N 與 5°。",rows[1].ys[0],c.target),
      hint:"正東為 0°，逆時針增加。對照組的第三力加上新繩的力，要等於目標組的第三力。西南繩向西、向南的比例為 3 比 4。",
      axes:[scale("加繩方向",71,0,i=>5*i,"°"),scale("加繩張力",40,0,j=>j/4," N")],
      grips:()=>[rail(0,ring,gold),rail(1,loads)],
      draw([i,j],t){
        const [a,b]=force(i,j*t),px=74/max(4,c.target,hypot(x,y),hypot(a,b)),u=370+px*x,v=120-px*y;
        C(104,120,84,steel,dim);C(104,120,72,bg,dim);ticks(ring,1,9,6);
        A(104,120,...ring[i],gold,3);C(104,120,5,steel,ink);
        R(213,27,44,5,steel,dim,2);
        P(seq(21,k=>[235+(k%2?8:-8),32+(13+j*3.9)*k/21]),mint,1.8);
        ticks(line(40,260,45,260,201),1,5,4);
        W(104,16,5*i+"°",gold,18);W(235,222,j/4+" N",mint,18);
        L(287,120,458,120,dim,1.3);L(370,44,370,198,dim,1.3);
        for(let l=1;l<=74/px;l++)C(370,120,px*l,"none",steel,1);
        C(370,120,max(3,c.target*px),"none",gold,2);
        A(370,120,u,v,blue,3);A(u,v,370+px*a,120-px*b,mint,3);
        C(370+px*a,120-px*b,4,ink);
        W(370,222,n(hypot(a,b))+" N",ink,19);
      },
      live:([i,j])=>text("加繩 @0°、@1 N。合力向東 @2 N、向北 @3 N，負值為反向。",i*5,j/4,...force(i,j).map(z=>n(z))),
      judge([i,j]){
        const [a,b]=force(i,j),error=abs((i*5-angle+540)%360-180);
        const ok=error<=2.50001&&abs(j/4-target)<=.12501;
        return {ok,note:ok?text("取整前可重現 @0 N。刻度取整後，合力箭尖偏差 @1 N。兩個固定拉力在相減時會消去。",c.target,n(hypot(A1-a,B1-b))):
          text("合力大小 @0 N，箭尖離指定位置還差 @1 N。只到同一圓周，方向仍可能不同。",n(hypot(a,b)),n(hypot(A1-a,B1-b)))};
      }
    };
  });

  register("hookes-law","替彈簧秤打半格孔",
    "記下兩個不同附加重量的指針位置。換紙尺後，掛鉤還在，零刻度卻換了位置。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"改變附加重量，量出指針在兩個位置之間移了多遠。"};
    const [a,b]=rows,dx=b.ys[0]-a.ys[0],pitch=dx/(b.x-a.x);
    const cm=i=>(20+i)/40,place=j=>j/10,X=x=>32+38*x;
    // The hinge stays fixed and both steel legs keep their length.
    // The stamped pitch is the chord between their tips, not the arc.
    const opening=span=>deg(166)-2*Math.asin(span/210);
    const tip=q=>[125+105*cos(q),20+105*sin(q)],fixed=tip(opening(0));
    const legs=seq(30,i=>tip(opening(156*cm(i)))),paper=line(60,X(0),174,X(6),174);
    return {
      keys:rows.map(r=>r.k),
      ask:"轉動分規，讓兩腳距離等於每 0.5 N 的孔距。新紙尺上 2 N 的孔固定在 8 cm，拖動整條孔帶，讓第五個孔（含零孔）套上它。",
      hint:"只用位置差與重量差。先算增加 1 N 時指針多走多遠，再取一半。舊紙尺的零點不用轉印。",
      axes:[scale("分規半格",30,0,cm," cm"),scale("零孔位置",60,0,place," cm")],
      grips:()=>[rail(0,legs),rail(1,paper,gold)],
      draw([i,j],t){
        const z=place(j),h=cm(i),p=legs[i];
        P(legs,steel,4);ticks(legs,1,5,5);
        for(const u of [fixed,p]){L(125,20,...u,steel,8);L(125,20,...u,mint,2);}
        C(125,20,8,steel,mint);C(...fixed,5,dim);L(...fixed,...p,ink,2,true);
        W(354,38,n(dx,3)+" cm / "+(b.x-a.x)+" N",ink,18);W(354,83,n(h,3)+" cm",mint,19);
        L(32,137,450,137,dim,2);
        for(let k=0;k<=110;k++)L(X(k/10),137,X(k/10),k%10?141:148,dim,1);
        L(X(8),121,X(8),203,blue,3);W(X(8),117,"2 N",blue,17);
        R(X(z)-7,160,4*h*38+14,28,steel,gold,4);
        for(let k=0;k<=4;k++){
          const u=X(z+k*h);
          if(u<=447&&4*t>=k)C(u,174,5,bg,k===4?blue:ink,2);
        }
        W(117,217,"0 N  "+n(z)+" cm",gold,18);
        W(352,217,"2 N  "+n(z+4*h,3)+" cm",ink,18);
      },
      live:([i,j])=>text("孔距 @0 cm，零孔在 @1 cm，2 N 的孔落在 @2 cm。",cm(i),place(j),n(place(j)+4*cm(i),3)),
      judge([i,j]){
        if(abs(cm(i)*2-pitch)>.0001)return {ok:false,note:text("依這個孔距，兩筆記錄應相差 @0 cm。請對照指針真正走過的距離。",n(2*cm(i)*(b.x-a.x),3))};
        const ok=abs(place(j)+4*cm(i)-8)<.0001;
        return {ok,note:ok?text("每 1 N 走 @0 cm，彈簧常數 @1 N/m。零孔平移，孔距不變。",n(pitch),n(100/pitch)):
          text("這把新尺的 2 N 孔在 @0 cm，移動整條孔帶，不要再改分規。",n(place(j)+4*cm(i),3))};
      }
    };
  });

  register("apparent-weight","電梯秤的兩張壓感紙",
    "用兩筆秤讀數編排一段上行行程。先找比原重更重與更輕的各一筆，只沿用這兩個支持力。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>490&&b.ys[0]<490);
    if(!rows)return {need:"各找一筆大於和小於 490 N 的支持力。上行不見得增重，注意速度如何變。"};
    rows.sort((a,b)=>a.n-b.n);
    const T=[3,6,9][c.variant],F=rows.map(r=>r.ys[0]-490);
    const dt=i=>T*i/60,net=(i,j)=>F[j]*dt(i)+F[1-j]*(T-dt(i));
    const seam=line(60,98,119,446,119);
    return {
      keys:rows.map(r=>r.k),
      ask:text("點左邊換序，再拖中間接縫分配 @0 s。電梯從上行開始，途中比原速快，離段時剛好恢復原速。",T),
      hint:"紙的高度是支持力減 490 N，寬度是時間。合力乘時間等於動量改變，上下兩塊面積如何相抵？",
      axes:[scale("換段時刻",60,6,dt," s"),choice("前段讀數",rows.map(r=>r.ys[0]+" N"))],
      grips:()=>[rail(0,seam,gold),handle([1],41,119,v=>{v[1]=1-v[1];return v;},mint,{tap:true})],
      draw([i,j],t){
        R(16,77,50,85,steel,dim,7);A(31,105,31,85,mint);A(51,133,51,153,blue);
        const x=seam[i][0];
        for(const [k,u,v] of [[j,98,x],[1-j,x,446]]){
          const y=119-.5*F[k],b=F[k]>0?mint:blue;
          R(u,min(119,y),v-u,abs(y-119),steel,b,2);
          for(let p=u+5;p<v;p+=12)L(p,119,p,y,b,1);
          L(u,y,v,y,b,3);
        }
        P(seam,dim,1.6);ticks(seam,1,5,5);L(x,52,x,202,gold,3);
        L(98+348*t,59,98+348*t,199,ink,2);
        W(145,24,rows[j].ys[0]+" N",F[j]>0?mint:blue,18);
        W(389,24,rows[1-j].ys[0]+" N",F[j]<0?mint:blue,18);
        W(269,24,"ΔF",dim,18);W(47,57,"490 N",dim,17);
        W(141,222,n(dt(i))+" s",ink,18);W(388,222,n(T-dt(i))+" s",ink,18);
      },
      live:([i,j])=>text("前段 @0 N 持續 @1 s，後段 @2 N 持續 @3 s。",rows[j].ys[0],n(dt(i)),rows[1-j].ys[0],n(T-dt(i))),
      judge([i,j]){
        if(F[j]<0)return {ok:false,note:text("前段合力 @0 N，向上行駛反而先減速。換一下兩張紙的順序。",F[j])};
        const J=net(i,j),ok=abs(J)<1e-6;
        return {ok,note:ok?text("兩段衝量各為 @0 N·s，方向相反。電梯曾經增速，最後速度回到原值。",n(F[j]*dt(i))):
          text("兩段總衝量 @0 N·s，向上速度比原來多 @1 m/s。負值代表少了。",n(J),n(J/50))};
      }
    };
  });

  register("spring-series-parallel","吊板背面的兩種伸長",
    "量到目標伸長，再沿用同一根新彈簧換接一次。吊板背後，每根彈簧各伸了多少？",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:text("先找到總伸長 @0 cm，保留新彈簧的硬度再量另一種接法。",c.target)};
    // Reduce both assemblies to the extension of the new spring alone at 6 N.
    const alone=rows.reduce((s,r)=>{
      const h=r.ys[0];
      return s+(r.x===0?h-10:r.x===1?1/(1/h-.1):h);
    },0)/2,k=600/alone;
    const modes=["串聯","並聯","收起"],X=[301,176,54],cuts=[0,1,2,3,4,5,6,7.5,9,10,12,15,18,20,24,27,30];
    const D=i=>cuts[i],Y=i=>39+3.8*D(i);
    const dock=X.flatMap((x,m)=>seq(9,i=>[x-(m?0:39),Y(i),m,i]));
    const spring=(x,y,z,b)=>{
      L(x,y,x,y+5,b,3);
      P(seq(17,i=>[x+(i===0||i===17?0:i%2?10:-10),y+5+(z-y-10)*i/17]),b,2);
      L(x,z-5,x,z,b,3);C(x,z,7,steel,b);
    };
    return {
      keys:rows.map(r=>r.k),
      ask:text("把綠簧拖到串聯、並聯或收起位置。上下拉兩個掛點，復原掛 6 N 時總伸長 @0 cm。收起的綠簧不伸長。",c.target),
      hint:"單獨用新簧時怎麼伸？串聯時各承受 6 N，並聯時兩端齊平，兩個彈力加起來才是 6 N。",
      axes:[choice("綠簧接法",modes,2),scale("綠簧伸長",9,0,D," cm"),scale("新簧伸長",16,0,D," cm")],
      grips:([m,i])=>[pad(0,1,dock),rail(2,seq(16,j=>[301,(m?17:Y(i))+22+3.8*D(j)]),gold)],
      draw([m,i,j],t){
        const x=X[m],end=Y(i),base=m?17:end,z=base+22+3.8*D(j);
        for(const u of X)R(u-25,11,50,6,steel,dim,2);
        W(54,118,modes[2],dim,17);W(123,78,modes[1],dim,17);
        W(217,18,modes[0],dim,17);L(238,18,270,15,dim,1.5);
        if(!m)L(x-39,end,x,end,mint,3);
        spring(x,17,end,mint);spring(301,base,z,gold);
        L(m===1?155:277,z,324,z,ink,4);
        if(m===1)L(176,end,176,z,dim,1.8);
        L(283,base+22,290,base+22,dim,2);L(286,base+22,286,z,gold,2);
        W(402,41,"60 N/m",mint,18);W(402,73,D(i)+" cm",mint,18);
        W(402,133,rows[0].z+" N/m",gold,18);W(402,166,D(j)+" cm",gold,18);
        const u=m===1?240:301;
        A(u,z+3,u,z+7+13*t,ink);W(u-40,z+14,"6 N",ink,18);
        W(403,216,modes[m],ink,18);
      },
      live:([m,i,j])=>text("@0。綠簧伸長 @1 cm，新簧伸長 @2 cm。兩簧拉力分別 @3、@4 N。",modes[m],D(i),D(j),n(.6*D(i)),n(k*D(j)/100)),
      judge([m,i,j]){
        const a=.6*D(i),b=k*D(j)/100,H=m?D(j):D(i)+D(j);
        if(m===1&&i!==j)return {ok:false,note:text("並聯兩端相差 @0 cm，還沒有一起拉住水平板。",abs(D(i)-D(j)))};
        if(m===2&&i)return {ok:false,note:"沒有負載的綠簧應回到自然長度。"};
        const ok=H===c.target&&(m===0?a===6&&abs(b-6)<.01:abs(b+(m===1?a:0)-6)<.01);
        return {ok,note:text(ok?"兩簧承力 @0、@1 N，板的總伸長 @2 cm。串聯要加長度，並聯要加力。":"這兩根的拉力為 @0、@1 N，板的總伸長 @2 cm。再檢查每一個接點是否平衡。",n(a),n(b),H)};
      }
    };
  });

  register("rolling-motion","滾輪裡的四枚配重",
    "量兩個坡角的純滾動時間。用四枚等重的配重，做出性質相同的輪子。外圈和輻條的質量忽略，配重視為質點。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"換一個坡角，再測純滾動 2 m 的時間。"};
    const time=(r,b)=>sqrt(4*(1+b)/(9.8*sin(deg(r.x))));
    const fits=b=>rows.every(r=>Number(time(r,b).toPrecision(4))===r.ys[0]);
    if(c.zs.filter(fits).length!==1)return {need:"再量一個角度，比較時間平方乘坡角正弦的值。"};
    const ratio=i=>(i+3)/10,offset=a=>[(a[0]-a[2])/40,(a[1]-a[3])/40];
    const beta=a=>a.reduce((s,i)=>s+ratio(i)**2/4,0),centered=a=>a[0]===a[2]&&a[1]===a[3];
    const point=(k,r,q=0)=>[r*cos(k*PI/2+q),r*sin(k*PI/2+q)];
    const spokes=seq(3,k=>seq(7,i=>{
      const [x,y]=point(k,98*ratio(i));
      return [119+x,120+y];
    }));
    return {
      keys:rows.map(r=>r.k),
      ask:"沿四根輻條移動配重。先讓白色質心回到輪心，再讓兩坡的 2 m 滾動時間都符合量測精度。",
      hint:"先看對面兩枚離輪心多遠。四枚質量相同，β 等於四個半徑比的平方平均。滾動加速度是坡向重力加速度除以 1＋β。",
      axes:["右配重半徑","下配重半徑","左配重半徑","上配重半徑"].map((label,k)=>scale(label,7,[1,2,3,5][k],i=>10*(3+i),"%")),
      grips:()=>spokes.map((p,k)=>rail(k,p,k%2?mint:gold)),
      draw(a,t){
        const b=beta(a),[u,v]=offset(a),ready=centered(a);
        C(119,120,101,steel,dim,3);C(119,120,95,bg,dim);
        for(const [k,p] of spokes.entries()){
          const col=k%2?mint:gold;
          L(119,120,...p[7],steel,8);ticks(p,1,2,6);
          C(...p[a[k]],12,steel,col);
        }
        C(119,120,7,steel,dim);C(119+98*u,120+98*v,4,ink);
        for(const [k,r] of rows.entries()){
          const q=deg(r.x),d=ready?4.9*sin(q)*r.ys[0]**2*t*t/(1+b):0,u=245,w=48+94*k,px=34;
          const X=s=>u+px*s*cos(q),Y=s=>w+px*s*sin(q);
          L(u,w,X(3.7),Y(3.7),dim,3);
          L(X(2)-10*sin(q),Y(2)+10*cos(q),X(2)+23*sin(q),Y(2)-23*cos(q),mint,2);
          const x=X(d)+12*sin(q),y=Y(d)-12*cos(q);
          C(x,y,12,steel,ink);
          for(let j=0;j<4;j++){
            const [h,l]=point(j,9*ratio(a[j]),px*d/12);
            C(x+h,y+l,2,j%2?mint:gold);
          }
          W(285,w-30,r.x+"°",dim,17);W(400,w-30,r.ys[0]+" s",ink,17);
        }
        W(287,219,"β = "+n(b,4),ink,18);
      },
      live:a=>centered(a)?text("質心已對準，β 為 @0。兩坡預計各用 @1、@2 s。",n(beta(a),4),...rows.map(r=>Number(time(r,beta(a)).toPrecision(4)))):
        text("質心偏離輪心，向右 @0%、向下 @1% 外半徑。先配平，暫不放行。",...offset(a).map(x=>n(x*100))),
      judge(a){
        if(!centered(a))return {ok:false,note:text("質心偏了外半徑的 @0%。轉動時重心忽高忽低，不能用原來的固定加速度。",n(100*hypot(...offset(a))))};
        const b=beta(a),ok=fits(b);
        return {ok,note:text(ok?"兩坡都符合 β 為 @0 的滾體。形狀不同，質量分布仍可給出相同的轉動慣量。":
          "目前 β 為 @0，第一坡需 @1 s。若滾得太快，把成對的配重移遠一點。",n(b,4),Number(time(rows[0],b).toPrecision(4)))};
      }
    };
  });

  register("lever-machine","把功壓進窄窗口",
    "同一塊板抬高同樣多，量兩個不同力臂比的手力和行程。手力和行程都受限，怎麼抬高 10 cm？",c=>{
    const rows=pair(c.rows,(a,b)=>a.z===b.z&&a.x<b.x);
    if(!rows)return {need:"保持板升高量相同，只換一次力臂比。比較手力乘行程的結果。"};
    const work=rows.reduce((s,r)=>s+r.ys[0]*r.ys[1]/r.z,0)*.05;
    const X=d=>44+d*4.7,Y=f=>201-1.22*f;
    return {
      keys:rows.map(r=>r.k),
      ask:"槓桿可連續調整。拖矩形右上角，讓面積剛好代表抬高 10 cm 所需的功。行程至多 42 cm，手力至多 100 N，手力取最近的 5 N。",
      hint:"兩筆手力乘垂直行程，再各除以板升高量。想換成升高 10 cm 的功，需要怎麼換算距離？",
      axes:[scale("手的垂直行程",30,26,i=>24+i," cm"),scale("手力",15,1,j=>60+5*j," N")],
      grips:a=>[xy(a,0,1,30,15,X(24),Y(60),4.7,-6.1)],
      draw([i,j],t){
        const d=24+i,f=60+5*j,x=X(d),y=Y(f);
        R(X(0),Y(135),X(42)-X(0),Y(100)-Y(135),steel,red,1);
        R(X(42),Y(135),X(54)-X(42),Y(0)-Y(135),steel,red,1);
        for(let u=8;u<42;u+=4)L(X(u),Y(100),X(u+6),Y(135),dim,1);
        R(X(0),y,x-X(0),201-y,bg,mint,2);
        for(let k=5;k<=d*t;k+=5)L(X(k),201,X(k),y,mint,1);
        L(44,201,298,201,dim,2);L(44,201,44,30,dim,2);
        W(104,63,"100 N",red,17);W(X(42),220,"42 cm",red,17);
        W(389,40,f+" N",mint,20);W(389,76,d+" cm",mint,20);
        const l=332,w=l+18+18*d/10;
        L(l,143,w,143,gold,5);P([[l+8,161],[l+18,143],[l+28,161]],dim,3);
        A(l,143,l,131.8,mint,2);A(w,143,w,143+1.12*d,gold,2);
        W(385,218,n(d/10)+" : 1",ink,18);
      },
      live:([i,j])=>text("手向下移 @0 cm，力臂比 @1 比 1，目前手做功 @2 J。",24+i,n((24+i)/10),n((24+i)*(60+5*j)/100)),
      judge([i,j]){
        const d=i+24,f=5*j+60;
        if(d>42||f>100)return {ok:false,note:text("行程 @0 cm、手力 @1 N。先讓矩形退出超限區，改變寬時要留意高度。",d,f)};
        const ok=abs(100*work/d-f)<=2.501;
        return {ok,note:ok?text("這組行程和力在刻度內可完成 @0 J 的功。省力時需要更大的行程。",n(work)):
          text("手做 @0 J。兩筆記錄抬高的距離可能不是 10 cm，先把功換成相同升高量再比較。",n(f*d/100))};
      }
    };
  });

  register("pulley-system","同軸換兩片景",
    "劇場把兩組滑輪分別接上同一根軸。量兩片不同布景的實際拉力，讓軸轉一圈時兩景等高。",c=>{
    const rows=pair(c.rows);
    if(!rows)return {need:"再挑一片支撐繩段數不同的布景，記下拉力。"};
    const H=[.2,.4,.6][c.variant],strands=rows.map(r=>[2,6,3,1,4][r.x]);
    const drums=[125,355].map(x=>line(17,x+4,104,x+72,104));
    const input=a=>rows.reduce((s,r,k)=>s+r.ys[0]*(a[k]+1)/5,0);
    const pay=line(45,51,215,429,215);
    return {
      keys:rows.map(r=>r.k),
      ask:text("拉左鼓同步增減兩鼓周長，右鼓可另調。讓軸轉一圈各片上升 @0 cm。下方拉出每圈輸入的功，選最接近的 20 J。",round(H*100)),
      hint:"每升高 1 m，每段支撐繩都要短 1 m。每圈收繩量就是鼓周長。實測拉力已包含損失，兩份拉力乘收繩量後相加。",
      axes:[...["左鼓周長","右鼓周長"].map(label=>scale(label,17,0,i=>(i+1)/5," m")),scale("每圈輸入功",45,0,j=>20*j," J")],
      grips:a=>[handle([0,1],...drums[0][a[0]],(v,[x,y],[u,w])=>{
        const p=snap(hypot(4*(v[0]+1)+x-u,y-w)/4-1,17);
        v[1]=snap(v[1]+p-v[0],17);v[0]=p;
        return v;
      }),rail(1,drums[1],gold),rail(2,pay,blue)],
      draw(a,t){
        L(24,104,456,104,steel,10);
        for(const [k,r] of rows.entries()){
          const x=k?355:125,b=k?gold:mint,R0=(a[k]+1)*4,ang=PI*2*t;
          C(x,104,72,"none",dim,1.5);
          C(x,104,R0,steel,b,2);L(x,104,x+R0*sin(ang),104-R0*cos(ang),b,3);
          ticks(drums[k],1,5,3);C(x,104,3,ink);
          L(x-R0,104,x-R0,183,b,2);
          W(x,15,r.ys[0]+" N   n="+strands[k],b,17);
          W(x,189,(a[k]+1)/5+" m",b,17);
        }
        L(30,183,450,183,dim,1);
        P(pay,dim,2);ticks(pay,1,5,6);L(51,215,51+a[2]*8.4,215,blue,5);
        W(240,53,a[2]*20+" J",blue,18);
      },
      live:a=>text("左景上升 @0 cm，右景上升 @1 cm。每圈預留 @2 J。",n((a[0]+1)*20/strands[0]),n((a[1]+1)*20/strands[1]),a[2]*20),
      judge(a){
        const k=strands.findIndex((s,k)=>abs((a[k]+1)/5/s-H)>.0001);
        if(k>=0)return {ok:false,note:text("@0 段繩共收 @1 m，景片只能移動這個距離的 @0 分之一。",strands[k],(a[k]+1)/5)};
        const J=input(a),ok=abs(20*a[2]-J)<=10.001;
        return {ok,note:ok?text("兩片等高。每圈約需 @0 J，其中約 82% 提升布景的重力位能。",n(J,1)):
          text("左鼓每圈就要 @0 J。另加右鼓的工作量，實測拉力已含滑輪損失。",n(rows[0].ys[0]*(a[0]+1)/5,1))};
      }
    };
  });

  register("contact-pressure","會歪的六格印章",
    "量兩次相同垂直力、不同面的壓力。換成六塊相同的方印，可以拆掉哪些，讓印色和舊紙一樣深，又不偏轉？",c=>{
    const rows=pair(c.rows,(a,b)=>a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:"固定垂直力，把長方體翻到另一面，再印一次。"};
    const conversion=rows.reduce((s,r)=>s+r.ys[0]*r.x/r.z,0)/2;
    // Coordinates count column/row centres, not cell edges. The stamp is
    // supported by identical compliant pads on a rigid, weightless backing.
    const [F,U,V]=[[19.2,5/3,4/3],[48,7/4,1.5],[32,2.5,1.5],[57.6,7/3,5/3],
      [96,2,1.25],[96,5/3,5/3],[192,2.25,1.5]][c.variant];
    const X=x=>94+87*(x-1),Y=y=>76+87*(y-1);
    const col=k=>1+k%3,row=k=>1+(k>=3?1:0);
    const center=a=>{
      const count=a.reduce((s,d)=>s+d,0),mean=f=>a.reduce((s,d,k)=>s+d*f(k),0)/max(1,count);
      return [count,mean(col),mean(row)];
    };
    const names=["左上印面","中上印面","右上印面","左下印面","中下印面","右下印面"];
    return {
      keys:rows.map(r=>r.k),
      ask:text("點方塊拆裝印面，每塊 4 cm²。黃圈從上方壓 @0 N，要印出 @1 kPa，且綠十字落在黃圈中心。",F,c.target),
      hint:"用兩張實測印推算壓力乘面積與力的關係。每塊均勻受壓時，留下的方塊中心取平均，要落在施力點。",
      axes:names.map(name=>choice(name,["取下","保留"],1)),
      grips:()=>names.map((name,k)=>handle([k],X(col(k)),Y(row(k)),v=>{v[k]=1-v[k];return v;},mint,{tap:true,name,radius:43,mark:false})),
      draw(a,t){
        const [count,x,y]=center(a);
        for(const [k,p] of a.entries()){
          const u=X(col(k)),v=Y(row(k));
          R(u-42,v-42,84,84,p?steel:bg,p?blue:dim,3);
          if(p)for(let d=0;d<5;d++)L(u-31,v+7*d,u+31,v+7*d,blue,1.5);
          else L(u-30,v+27,u+25,v-28,dim,2);
          R(u-38,v-38,17,17,bg,p?mint:dim,4);
          L(u-35,v-29.5,u-24,v-29.5,p?mint:dim,2);
          if(!p)L(u-29.5,v-35,u-29.5,v-24,dim,2);
        }
        C(X(U),Y(V),15,"none",gold,3);C(X(U),Y(V),3,gold);
        if(count){
          const u=X(x),v=Y(y);
          L(u-11,v,u+11,v,mint,3);L(u,v-11,u,v+11,mint,3);
          if(t<1)L(u,v,u+t*(X(U)-u),v+t*(Y(V)-v),ink,2);
        }
        W(393,54,F+" N",gold,20);W(393,103,4*count+" cm²",mint,19);
        W(393,152,c.target+" kPa",ink,19);
        C(393,193,14,"none",gold,2);L(384,193,402,193,mint,3);L(393,184,393,202,mint,3);
      },
      live:a=>{
        const [count,x,y]=center(a);
        return count?text("面積 @0 cm²。綠十字相對黃圈向右 @1 cm、向下 @2 cm，負數為反向。",count*4,n(2*(x-U)),n(2*(y-V))):
          "沒有印面接觸，無法承受載重。";
      },
      judge(a){
        const [count,x,y]=center(a);
        if(!count)return {ok:false,note:"沒有印面接觸，無法承受載重。"};
        const pressure=F*conversion/(count*4),delta=2*hypot(x-U,y-V);
        if(abs(pressure-c.target)>.001)return {ok:false,note:text("若平均分配，這些印面的壓力為 @0 kPa。施力不變時，減少面積會讓顏色加深。",n(pressure))};
        return {ok:delta<1e-6,note:delta<1e-6?text("@0 cm² 的印面剛好承受 @1 kPa。形心也對準施力點，各印面可均勻受壓。",count*4,c.target):
          text("面積正確，但施力點偏離形心 @0 cm。交換方塊位置，讓各印面分擔相同的力。",n(delta))};
      }
    };
  });

  register("truss-bridge","轉起橋高樣板",
    "高 2 m 的模型橋，量到中央上弦剛好達到 1800 N 和下一個超標橋跨。長跨不變，改建多高才剛好？",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<=1800&&b.ys[0]>1800);
    if(!rows)return {need:"把中央上弦壓力第一次超過 1800 N 的前後兩個相鄰橋跨都量到。"};
    const [a,b]=rows,moment=2*b.ys[0],limit=a.ys[0];
    const template=arc(50,297,230,215,-40,-90),height=i=>2.4*sin(deg(40+i));
    return {
      keys:rows.map(r=>r.k),
      ask:text("在右邊轉動 2.4 m 樣板，用頂端的高度設計 @0 m 跨橋。從低處找中央上弦不超載的第一個整度。樣板只量高度。",b.x),
      hint:"同一橋跨、同一跨中載重，上弦壓力乘橋高不變。樣板頂端的高度是長度乘仰角的正弦。",
      axes:[scale("樣板仰角",50,10,i=>40+i,"°")],
      grips:()=>[rail(0,template,gold)],
      draw([i],t){
        const h=height(i),Y=142-h*18,[x,y]=template[i];
        L(23,142,257,142,steel,6);L(23,Y,257,Y,mint,4);
        for(let k=0;k<=6;k++){
          const p=23+39*k;
          L(p,142,p,Y,dim,2);
          if(k<6)L(p,k%2?Y:142,p+39,k%2?142:Y,dim,2);
        }
        L(23,106,257,106,gold,1.3);
        A(140,57,140,62+t*30,ink,3);W(140,35,"1200 N",ink,18);
        W(140,168,b.x+" m",dim,18);W(140,206,n(h,3)+" m",mint,21);
        P(template,steel,5);ticks(template,1,5,7);
        L(297,230,462,230,dim,2);L(297,230,297,15,dim,2);
        L(297,y,x,y,mint,3);L(297,230,x,y,gold,5);C(297,230,7,steel,ink);
        W(393,178,(40+i)+"°",gold,21);W(395,204,"2.4 m",ink,17);
      },
      live:([i])=>text("樣板仰角 @0°，上弦高度 @1 m。兩次量測的原橋高都是 2 m。",40+i,n(height(i),3)),
      judge([i]){
        const F=moment/height(i),ok=F<=limit&&(i===0||moment/height(i-1)>limit);
        return {ok,note:text(ok?"此時中央上弦壓力 @0 N，再低一度就超標。只驗這根桿，不能據此判定整座橋。":F>limit?
          "中央上弦壓力 @0 N。橋跨不縮短，需再增高才會減輕壓力。":
          "中央上弦壓力 @0 N。還有餘量，往回退一度檢查是否仍合格。",n(F,1))};
      }
    };
  });

  kit.inquiry.revise("truss-bridge","一根尺料，兩座桁架橋",
    "兩座模型橋都高 2 m，跨中各承受 1200 N。找出一座中央上弦壓力不超過 1800 N 的橋，再找一座超標的橋。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<=1800&&b.ys[0]>1800);
    if(!rows)return {need:"改變橋跨，保留一筆上弦壓力不超過 1800 N 和一筆超過 1800 N 的讀數。"};
    // One setting gauge per bridge, not the total length of its members.
    // Use decimetres throughout. With unchanged load and span Fh is fixed.
    const moment=rows.map(r=>20*r.ys[0]);
    const lengths=([i,j])=>[4+j,28+i-(4+j)];
    const safe=(k,d)=>1800*d>=moment[k];
    const wheel=arc(26,66,183,43,-206,26),X=d=>126+6*d;
    const cut=line(18,X(4),153,X(22),153);
    const wide=380/(rows[0].x+rows[1].x);
    function bridge(k,h,t){
      const width=wide*rows[k].x,x0=k?454-width:26,x1=x0+width,x=x0+width/2;
      const y=110-h*1.3,color=k?gold:mint;
      W(x,15,(k?"B  ":"A  ")+rows[k].x+" m",color,19);
      for(const u of [x0,x1]){
        P([[u-9,123],[u,110],[u+9,123]],dim,1.4,steel,true);
        L(u-11,125,u+11,125,dim,2);
      }
      const bays=width>175?6:4;
      for(let j=0;j<=bays;j++){
        const u=x0+j*width/bays;
        L(u,110,u,y,dim,1.8);
        if(j<bays)L(u,j%2?y:110,u+width/bays,j%2?110:y,dim,1.9);
      }
      L(x0,110,x1,110,steel,5);L(x0,y,x1,y,color,4);
      L(x0-8,84,x1+8,84,ink,1.2,true);
      L(x0,110,x0,y,color,3.5);
      C(x0,110,3.4,ink);C(x1,110,3.4,ink);
      A(x,30,x,y-3,ink,2.8);
      // The opposed arrowheads denote compression, not an extra applied load.
      const s=min(36,width*.37);
      for(const dir of [-1,1])A(x+dir*s,y,x+dir*(13-9*t),y,ink,2.5);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:"轉輪送出尺料，拖刀口分成 A、B 兩把定高尺。每格 0.1 m。讓兩橋的中央上弦壓力都不超過 1800 N，總用料越短越好。",
      hint:"橋跨和載重不變，中央上弦壓力乘橋高也不變。用兩筆原橋高 2 m 的讀數各估一次。刀口移動會讓一把尺變長，另一把變短。",
      axes:[scale("送出總長",26,7,i=>(28+i)/10," m"),scale("刀口到左端",18,11,j=>(4+j)/10," m")],
      grips:()=>[rail(0,wheel,ink),rail(1,cut,mint)],
      draw(a,t){
        const [i,j]=a,[u,v]=lengths(a),seam=X(u),end=X(u+v);
        bridge(0,u,t);bridge(1,v,t);
        R(126,175,324,23,bg,steel,4);
        R(126,175,seam-126,23,mint);R(seam,175,end-seam,23,gold);
        for(let k=0;k<=54;k++){
          const x=X(k);
          L(x,198,x,198-(k%10?k%5?5:10:16),x<end?bg:dim,k%5?1:1.8);
        }
        L(end,171,end,202,ink,2.3);
        P(cut,steel,6);ticks(cut,1,5,5);
        P([[seam-9,159],[seam+9,159],[seam,176]],ink,1.8,steel,true);
        L(seam,175,seam,201,bg,3);
        W(186,221,"A  "+u/10+" m",mint,20);
        W(358,221,"B  "+v/10+" m",gold,20);
        L(76,186,126,186,steel,7);
        C(66,183,27,bg,steel,5);
        dial(wheel,66,183,i,5,ink);
        W(66,221,(u+v)/10+" m",ink,19);
      },
      live(a){
        const [u,v]=lengths(a);
        return text("總長 @0 m。A 跨 @1 m、高 @2 m。B 跨 @3 m、高 @4 m。虛線是原橋高 2 m。",(u+v)/10,rows[0].x,u/10,rows[1].x,v/10);
      },
      judge(a){
        const d=lengths(a),pass=d.map((h,k)=>safe(k,h)),spare=d.map((h,k)=>safe(k,h-1));
        const ok=pass.every(Boolean)&&!spare.some(Boolean);
        const forces=text("上弦壓力 A @0 N、B @1 N。",n(moment[0]/d[0],1),n(moment[1]/d[1],1));
        let why;
        if(ok)why="兩把尺各少一格都會使對應的上弦超標。這裡只檢查中央上弦，不能據此判定整座橋。";
        else if(pass.every(Boolean))why="兩橋都合格。分別想像降低 0.1 m，哪一座仍有餘裕？";
        else if(!pass.some(Boolean))why="兩橋都超標。移動刀口只能挪用高度，無法同時增高兩座橋。";
        else{
          const k=pass[0]?1:0;
          why=text(spare[1-k]?"@0 超標。另一座若少一格仍能合格，可以把尺料移給哪一邊？":
            "@0 超標。另一座已不能再降低一格，兩把尺的總長還夠嗎？",k?"B":"A");
        }
        return {ok,note:forces+why};
      }
    };
  });

  register("incline-friction-coefficient","感測器只說滑或停",
    "停住和滑下各量一次。把所有結果一起看，能把靜摩擦係數夾在僅剩一種材料的區間嗎？",c=>{
    const value=r=>tan(deg(r.x));
    let rows;
    for(const row of c.rows){
      const seen=c.rows.slice(0,row.n).sort((a,b)=>a.x-b.x);
      const lo=seen.filter(r=>!r.ys[0]).at(-1),hi=seen.find(r=>r.ys[0]);
      if(lo&&hi&&c.zs.filter(v=>v>=value(lo)&&v<value(hi)).length===1){rows=[lo,hi];break;}
    }
    if(!rows)return {need:"需有停、有滑，且只剩一種材料能解釋兩者。換兩個角度之間的坡度，縮小範圍。"};
    const Y=i=>204-4*i,X=(k,d)=>65+k*263+d*61;
    const stops=k=>[0,1].flatMap(d=>seq(45,i=>[X(k,d),Y(i),i,d]));
    const labels=["不含端點","含端點"];
    return {
      keys:rows.map(r=>r.k),
      ask:"把下、上端扣拖到兩次試滑約束的斜率，取最近 0.02。每個扣可橫移，空心不含端點，實心含端點。",
      hint:"把板的水平長度當 1，高度就是 tan θ。剛好達到最大靜摩擦力時仍可停住。想想等號該留在哪邊。",
      axes:[scale("下界",45,0,i=>i/50),choice("下端扣",labels),
        scale("上界",45,45,i=>i/50),choice("上端扣",labels,1)],
      grips:()=>[pad(0,1,stops(0)),pad(2,3,stops(1),gold)],
      draw([i,d,j,e],t){
        for(const [k,r] of rows.entries()){
          const b=k?gold:mint;
          for(let u=0;u<2;u++){
            const x=X(k,u);
            L(x,Y(0),x,Y(45),dim,2);
            C(x,18,7,u?ink:bg,ink,2);ticks(line(45,x,Y(0),x,Y(45)),5,10,6);
          }
          const x=X(k,k?e:d),y=Y(k?j:i),w=k?291:169;
          L(x,y,w,y,b,3);
          W(95+k*264,219,r.x+"°",b,19);
          W(240,56+k*29,(k?j:i)/50,b,18);
        }
        const p=Y(i),q=Y(j);
        if(p>=q)R(162,q,12,p-q,steel,mint,3);
        if(abs(i-j)>0)L(291,q,291,p,p>q?gold:red,3);
        L(195,186,281,186,dim,2);
        for(const [k,r] of rows.entries())L(195,186,195+86*t,186-86*t*value(r),k?gold:mint,2.5);
        W(237,208,"1",dim,17);
      },
      live:([i,d,j,e])=>text("下界 @0，@1。上界 @2，@3。等號依未四捨五入的界線判斷。",i/50,labels[d],j/50,labels[e]),
      judge([i,d,j,e]){
        const [a,b]=rows.map(value);
        if(abs(i/50-a)>.010001||abs(j/50-b)>.010001)return {ok:false,note:text("你夾的斜率為 @0 到 @1。用最高停住角及最低滑動角的正切，不是用材料表上的數字。",i/50,j/50)};
        const ok=d===1&&e===0;
        return {ok,note:ok?text("區間裡只有 μₛ＝@0 符合。停住的一端含等號，滑動端不含。量測本身只夾出了範圍。",c.zs.find(v=>v>=a&&v<b)):
          "兩個斜率都正確。若 tan θ 剛好等於 μₛ，感測器會亮滑動訊號嗎？再檢查扣子的空實。"};
      }
    };
  });

  register("collision","把回彈能量摺成正方形",
    "量兩次非零回彈，總動能相差九倍。各拿一台車壓入 100 N/m 的理想彈簧，較長的凹槽該是幾倍長？",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>0&&abs(9*a.ys[0]-b.ys[0])<.0001);
    if(!rows)return {need:"找出兩個不為零的碰後總動能，讓一個為另一個的九倍。"};
    const corner=i=>[28+4.2*i,208-4.2*i];
    const chips=seq(4,j=>[255+42*j,188]);
    return {
      keys:rows.map(r=>r.k),
      ask:"拖左側方格的對角伸縮長槽，再拉右邊分格梳，讓小格邊長等於短槽。兩車各要在第一次停下時剛好用完自己的槽。",
      hint:"每次兩台車平分總動能，單車停下時全轉成彈性能 kx²/2。大格和小格的面積比對應能量比，哪一項代表壓縮量？",
      axes:[scale("長槽壓縮量",40,6,i=>i," cm"),scale("每邊分格",4,0,j=>j+1)],
      grips:([i])=>[handle([0],...corner(i),(a,[x,y],[u,v])=>{
        a[0]=snap(a[0]+((x-u)-(y-v))/8.4,40);
        return a;
      }),rail(1,chips,gold)],
      draw([i,j],t){
        const [x,y]=corner(i),s=4.2*i/(j+1);
        R(28,40,168,168,bg,dim,2);
        R(28,y,i*4.2,i*4.2,steel,mint,2);
        for(let k=1;k<=j;k++){L(28+k*s,y,28+k*s,208,dim,1.5);L(28,y+k*s,x,y+k*s,dim,1.5);}
        R(28,208-s,s,s,bg,gold,2);L(28,208,x,y,mint,1.5);
        W(111,18,i+" cm",mint,18);
        for(let k=0;k<2;k++){
          const v=61+69*k,c=k?gold:mint,d=4.2*i/(k?j+1:1),left=250+d*t;
          L(235,v,455,v,dim,2);L(250+d,v-20,250+d,v+7,c,3);
          cart(left-11.5,v,c,23);
          P(seq(16,h=>[left+(453-left)*h/16,v-10+(h%2?6:-6)]),c,1.8);
          W(346,v-40,k?n(i/(j+1),2)+" cm":rows[1].ys[0]+" J",c,18);
        }
        P(chips,dim,3);
        for(const [k,[u,v]] of chips.entries()){
          L(u,v-7,u,v+7,gold,2);W(u,v+28,k+1,k===j?gold:dim,18);
        }
      },
      live:([i,j])=>text("長槽 @0 cm，短槽 @1 cm。大格可裝入 @2 個小格。",i,n(i/(j+1),2),(j+1)**2),
      judge([i,j]){
        const big=i*i/200,small=big/(j+1)**2;
        if((j+1)**2!==9)return {ok:false,note:text("你把邊分成 @0 份，能量會相差 @1 倍。請同時數橫排和直排。",j+1,(j+1)**2)};
        const ok=abs(big-rows[1].ys[0]/2)<.0001&&abs(small-rows[0].ys[0]/2)<.0001;
        return {ok,note:text(ok?"單車的能量各為 @0 與 @1 J。彈簧壓縮三倍，能量就變成九倍。":"短槽與長槽各能存 @0、@1 J。請和單車能量比對，儀器量到的是兩台合計。",n(small,4),n(big,4))};
      }
    };
  });

  register("momentum-cons","再連結一次，誰來接車？",
    "把兩次量過的合車掉頭相對。第一組向右，第二組向左，保留各自的共同速率。再黏合後，緩衝器應裝在哪一側？",c=>{
    const p=r=>(6+r.x)*r.ys[0],rows=pair(c.rows,(a,b)=>a.x!==b.x&&abs(p(a)-p(b))>=10);
    if(!rows)return {need:"換貨物質量，找合車動量大小相差至少 10 kg·m/s 的兩筆。記得兩台車也有質量。"};
    const [a,b]=rows,P0=p(a)-p(b),mass=12+a.x+b.x,E=P0*P0/(2*mass);
    const X=i=>240+(i-40)*5,Y=k=>101+k*73;
    const slots=[0,1].flatMap(k=>seq(80,i=>[X(i),Y(k),i,k]));
    return {
      keys:rows.map(r=>r.k),
      ask:"上下移動止擋選 10 或 20 N 恆定阻力。從中央再連結處往左或右拉出煞停距離，取最近的 0.1 m。兩種阻力都可用。",
      hint:"把兩組各自的質量乘共同速率，再帶方向相加。再黏合後只剩一個共同速度，用這時的動能算阻力要做多少功。",
      axes:[scale("止擋相對連結點",80,40,i=>i/10-4," m"),choice("緩衝阻力",["10 N","20 N"])],
      grips:()=>[pad(0,1,slots,gold)],
      draw([i,k],t){
        const x=X(i),y=Y(k);
        L(240,35,240,202,dim,2);
        for(const [u,r,b] of [[1,a,mint],[-1,rows[1],blue]]){
          const q=240-u*(22+80*max(0,1-t*3));
          W(240-127*u,20,(6+r.x)+" kg  "+r.ys[0]+" m/s",b,18);
          cart(q,59,b,43);A(240-176*u,47,240-134*u,47,b,3);
        }
        for(let j=0;j<2;j++){
          const z=Y(j);
          L(39,z,441,z,steel,6);ticks(line(80,40,z,440,z),1,5,6);
          W(79,z+32,(10+j*10)+" N",k===j?gold:dim,17);
        }
        L(240,y,x,y,gold,4);
        R(x-6,y-20,12,40,steel,gold,2);
        W(240,223,n(i/10-4)+" m",ink,19);
      },
      live:([i,k])=>text("阻力 @0 N，止擋在 @1 m，向左為負。可吸收 @2 J。",10*(k+1),n(i/10-4),abs(i-40)*(k+1)),
      judge([i,k]){
        if(Math.sign(i-40)!==Math.sign(P0))return {ok:false,note:text("兩組動量相加為 @0 kg·m/s，正值向右。止擋要放在再連結後前進的一側。",n(P0))};
        const ok=abs(abs(i-40)-E/(1+k))<=.50001;
        return {ok,note:text(ok?"再連結後共有 @0 kg，還剩約 @1 J 動能，這段行程可讓兩組一起停下。":"再連結後共有 @0 kg，緩衝器目前可吸收 @1 J。重算再連結後的速度，前兩次的損失不用再扣。",mass,ok?n(E):abs(i-40)*(k+1))};
      }
    };
  });

  register("impulse","在峰頂前後落剪",
    "兩個左向脈衝分別試過後，馬上接在一起用。第一個送完還不夠，第二個若全送又會過頭。該在哪一刻切掉尾端？",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>c.target&&a.ys[0]+b.ys[0]-5<c.target);
    if(!rows)return {need:text("找末速度大於 @0 m/s 的一張，再找夠強的另一張。兩張都從 5 m/s 單獨試，連用時第二張只加速度改變量。",c.target)};
    const [a,b]=rows,delta=5-b.ys[0],top=i=>b.x*(1-abs(i-32)/32);
    const area=s=>s<=.5?2*s*s:1-2*(1-s)**2;
    const speed=i=>a.ys[0]-delta*area(i/64);
    const best=min(...seq(64,i=>abs(speed(i)-c.target)));
    const edge=seq(64,i=>[49+5.9*i,190-7.8*top(i)]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("沿第二個脈衝的斜邊拖剪刀，保留切點左側，讓車的末速度最接近 @0 m/s。第一段結束後不重設車速。",c.target),
      hint:"每個脈衝造成的速度改變跟圖下面積成正比。峰頂前數小三角形，峰頂後可以從整塊扣掉右邊缺角。",
      axes:[scale("第二段通電時間",64,0,i=>b.z*i/64," s")],
      grips:()=>[rail(0,edge,gold)],
      draw([i],t){
        const [x,y]=edge[i];
        P([[49,190],edge[32],[426.6,190]],dim,2,steel,true);
        const u=round(i*t);
        if(u)P([...edge.slice(0,u+1),[edge[u][0],190]],mint,1.6,"#14544c",true);
        L(49,190,442,190,dim,2);L(49,29,49,190,dim,2);ticks(line(64,49,190,426.6,190),2,8,6);
        L(x,y,x,190,gold,3);L(x-9,y-10,x+9,y+10,gold,2);L(x-9,y+10,x+9,y-10,gold,2);
        W(112,25,b.x+" N",ink,18);
        W(385,25,a.ys[0]+" m/s",blue,18);
        W(64,217,"0",dim,17);W(237,218,n(i*b.z/64,4)+" s",gold,19);W(416,217,b.z+" s",dim,17);
      },
      live:([i])=>text("第二段走了 @0 s，此刻左向力 @1 N。第一段結束時車速為 @2 m/s。",n(i*b.z/64,4),n(top(i),3),a.ys[0]),
      judge([i]){
        const v=speed(i),ok=abs(v-c.target)<=best+1e-8;
        return {ok,note:text(ok?"保留的面積給出左向衝量 @0 N·s，末速度約 @1 m/s。切在下降段時，仍會增加左向衝量。":"保留的左向衝量為 @0 N·s，末速度約 @1 m/s。看看要多留一點，還是少留一點面積。",n(2*delta*area(i/64),3),n(v,4))};
      }
    };
  });

  register("collision2d","同一筆速差，兩顆領先球",
    "找偏距不同、速率差卻相同的兩次撞球。把兩張直角速度圖一起翻動，判斷哪一次是白球跑得快。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]&&a.ys[0]>0);
    if(!rows)return {need:"從接近對半分的偏距往兩邊試，找兩筆相同且非零的速率差。"};
    const speeds=i=>[i/5,sqrt(max(0,25-(i/5)**2))];
    const vertex=(k,i)=>{
      const [a,b]=speeds(i),j=k?b:a;
      return [33+k*230+7.2*j*j,155-7.2*a*b];
    };
    return {
      keys:rows.map(r=>r.k),
      ask:"拖任一個直角頂點，兩圖會互換長、短邊。白邊代表白球，紅邊代表紅球。讓速差符合實測，也要選對較快的球。",
      hint:"白球保留切線分速，偏距越大，它保留越多。兩顆球的速率平方相加是 25 m²/s²，兩張圖的底邊都是 5 m/s。",
      axes:[scale("左圖白球速率",25,0,i=>i/5," m/s")],
      grips:()=>[0,1].map(k=>rail(0,seq(25,i=>vertex(k,i)),k?gold:mint)),
      draw([i],t){
        for(const [k,r] of rows.entries()){
          const x=33+k*230,[u,v]=vertex(k,i),s=speeds(i);
          P(arc(36,x+90,155,90,180,360),dim,1.8);
          L(x,155,x+180,155,dim,3);
          L(x,155,u,v,ink,4);L(u,v,x+180,155,red,4);
          C(x+(u-x)*t,155+(v-155)*t,5,ink);C(u+(x+180-u)*t,v+(155-v)*t,5,red);
          W(x+90,25,"b = "+r.x,ink,18);
          W(x+40,190,n(s[k])+" m/s",ink,17);W(x+142,190,n(s[1-k])+" m/s",red,17);
        }
        W(240,222,"|Δv| = "+rows[0].ys[0]+" m/s",dim,18);
      },
      live:([i])=>text("左圖白球 @0 m/s，紅球 @1 m/s。右圖白球 @1 m/s，紅球 @0 m/s。",...speeds(i).map(v=>n(v))),
      judge([i]){
        const [a,b]=speeds(i);
        if(abs(abs(a-b)-rows[0].ys[0])>.001)return {ok:false,note:text("圖上兩球速率差 @0 m/s。直角只保證速度平方和不變，兩邊不必等長。",n(abs(a-b),3))};
        return {ok:a<b,note:a<b?text("兩次速率差都為 @0 m/s。小偏距時紅球快，大偏距時白球快，絕對值看不出誰領先。",rows[0].ys[0]):
          "差的大小吻合，兩球身分對調了。擦得越偏，白球往前帶走的切線分速越大。"};
      }
    };
  });

  register("recoil","一圈拍進三道航跡",
    "挑兩個不同的道具速率，快的最多是慢的三倍。這次同時放出兩組，每組三件，各以原對地速率滑出，剩餘平台質量不變。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&b.x<=3*a.x);
    if(!rows)return {need:"同一攝影台再量一次，讓兩個不同的送出速率相差不超過三倍。"};
    const [a,b]=rows,T=6/b.x;
    // Each bundle has triple the original payload mass. With no external
    // impulse, recoil in the two orthogonal directions adds as a vector.
    const target=[[a.x*T,0],[0,6],[-3*a.ys[0]*T,-3*b.ys[0]*T]];
    const X=167,Y=160,s=19.2,h=s/5,U=i=>(i-12)/5,V=j=>(j+5)/5,r=k=>(k+10)/5;
    const tips=["東行組","北行組","攝影台"];
    const pt=(x,y)=>[X+s*x,Y-s*y];
    const color=[blue,gold,violet];
    return {
      keys:rows.map(r=>r.k),
      ask:text("慢組向東 @0 m/s，快組向北 @1 m/s。快組到北方 6 m 時曝光。拖圓心，拉斜桿調半徑，讓三個位置距同一圓周都在 0.2 m 內。",a.x,b.x),
      hint:"兩個方向各自守住總動量。道具對地速率不變，組重變三倍，平台對應方向就以原來三倍的速率後退。找一點，讓它到三個終點一樣遠。",
      axes:[scale("圓心向東",24,12,U," m"),scale("圓心向北",10,0,V," m"),scale("曝光環半徑",14,2,r," m")],
      grips:a=>[xy(a,0,1,24,10,X-12*h,Y-5*h,h,-h,ink),...[-1,1].map(d=>rail(2,seq(14,k=>{
        const w=d*r(k)/sqrt(2);
        return pt(U(a[0])+w,V(a[1])-w);
      }),mint))],
      draw([i,j,k],t){
        const [x,y]=pt(U(i),V(j)),R0=s*r(k),g=R0/sqrt(2);
        for(let n=-5;n<=5;n++){
          L(X+n*s,29,X+n*s,215,steel,1,true);
          if(n>=-3)L(43,Y-n*s,286,Y-n*s,steel,1,true);
        }
        C(x,y,R0,"none","#22594f",.4*s);C(x,y,R0,"none",mint,1.6);
        L(x-g,y-g,x+g,y+g,mint,1.5,true);
        for(const [l,[u,v]] of target.entries()){
          const [p,q]=pt(t*u,t*v),b=color[l];
          L(X,Y,p,q,b,2.5);L(x,y,p,q,dim,1,true);
          if(l===2)R(p-5,q-5,10,10,b,ink,1);
          else C(p,q,5,b,ink,1.3);
        }
        C(X,Y,3,ink);
        W(398,32,"E  "+a.x+" m/s",blue,18);W(398,67,"N  "+b.x+" m/s",gold,18);
        W(398,102,"t = "+n(T,3)+" s",ink,18);
        W(398,160,"("+U(i)+", "+V(j)+") m",ink,16);
        W(398,201,"R = "+r(k)+" m",mint,19);
      },
      live:([i,j,k])=>text("環心向東 @0 m、向北 @1 m，半徑 @2 m。曝光時三者離環心各為 @3、@4、@5 m，方塊是後退的平台。",U(i),V(j),r(k),...target.map(([x,y])=>n(hypot(x-U(i),y-V(j)),3))),
      judge([i,j,k]){
        const error=target.map(([x,y])=>hypot(x-U(i),y-V(j))-r(k)),worst=max(...error.map(abs));
        const l=error.findIndex(x=>abs(x)===worst),ok=worst<=.200001;
        return {ok,note:ok?text("三者同時入環。平台向西 @0 m、向南 @1 m，分別抵銷兩組道具的動量。",n(-target[2][0],3),n(-target[2][1],3)):
          text(error[l]>0?"@0 在圓周外 @1 m。若另兩個也偏外，放大半徑。只有一個偏外，就把圓心往它移。":
          "@0 在圓周內 @1 m。同一時刻要拍到三者，先讓三段虛線等長。",tips[l],n(worst,3))};
      }
    };
  });

  register("ballistic-pendulum","擺得一樣高，損失一樣多？",
    "找質量不同但升高相同的兩塊黏土。兩次都帶著 0.2 J 撞進擺錘。把這份能量分給黏合和擺升。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"試比 200 g 輕和比它重的黏土。需要兩次讀到相同的擺升高度。"};
    const E=rows.map(r=>(r.x+200)*9.8*r.ys[0]/1e5),X=l=>138+54*l,Y=k=>60+k*111;
    const action=["上排能量分配","下排能量分配"];
    return {
      keys:rows.map(r=>r.k),
      ask:"每排六片合計 0.2 J。點到哪片，就把從左到該片的能量交給擺升，其餘留給黏合損失。再點最後一片可退一片。",
      hint:"擺升期間，黏土和擺錘一起升高。用合體的公斤數乘 9.8 和高度的公尺數，算出需要幾片。",
      axes:action.map(label=>axis(label,6,3,i=>i+"/6 · "+n(i/30,4)+" J")),
      grips:()=>[0,1].flatMap(k=>seq(5,l=>handle([k],X(l),Y(k),a=>{
        a[k]=a[k]===l+1?l:l+1;return a;
      },k?gold:mint,{tap:true,radius:27,mark:false,name:action[k]}))),
      draw(a,t){
        for(const [k,r] of rows.entries()){
          const y=Y(k),col=k?gold:mint;
          W(62,y-13,r.x+" g",col,18);W(62,y+17,"+200 g",dim,17);
          W(202,y-40,r.ys[0]+" cm",ink,17);
          W(379,y-40,a[k]+" / 6",col,17);
          for(let l=0;l<6;l++){
            const x=X(l),kept=l<a[k],b=kept?col:dim;
            R(x-23,y-25,46,50,kept?steel:bg,b,5);
            if(kept)A(x,y+12,x,y-3-12*t,b,3);
            else P(seq(8,i=>[x-14+3.5*i,y+6*sin(i*PI/2)]),b,2);
          }
        }
        L(23,116,457,116,dim,1);
      },
      live:a=>text("上排交給擺升 @0 J，下排 @1 J。其餘分別損失 @2、@3 J。",...a.map(i=>n(i/30,4)),...a.map(i=>n((6-i)/30,4))),
      judge(a){
        const k=a.findIndex((i,l)=>abs(i/30-E[l])>.0001);
        if(k<0)return {ok:true,note:text("兩次上升同樣的 @0 cm。合體較重的那次，需要較多位能，黏合時損失較少。",rows[0].ys[0])};
        return {ok:false,note:text("黏土 @0 g 時，這份能量只能對應升高 @1 cm。計入擺錘本身的 200 g 再比一次。",rows[k].x,n(a[k]*1e5/(30*9.8*(rows[k].x+200)),3))};
      }
    };
  });

  register("center-of-mass","兩把平衡尺摺成一架",
    "量到兩個關於 5 m 鏡像且相隔至少 4 m 的支點。保留兩組配重，在左端相鉸，改從上方吊起這一整架。",c=>{
    const rows=pair(c.rows,(a,b)=>abs(a.ys[0]+b.ys[0]-10)<.001&&b.ys[0]-a.ys[0]>=4);
    if(!rows)return {need:"選一輕一重，支點離 5 m 各至少 2 m，兩個支點位置相加須為 10 m。"};
    const [A0,B0]=rows.map(r=>r.x+3),[a,b]=rows.map(r=>r.ys[0]);
    const X=236,Y=206,r=176,hinge=arc(90,X,Y,r,0,-180),hook=line(30,X,Y,X,Y-.75*r);
    const q=i=>deg(2*i),centre=i=>[(a*A0+b*B0*cos(q(i)))/(A0+B0),b*B0*sin(q(i))/(A0+B0)];
    return {
      keys:rows.map(r=>r.k),
      ask:"俯視。輕尺固定朝右，轉重尺再鎖緊。把吊鉤沿中線移到合質心，平面距離誤差最多 0.15 m。",
      hint:"把每組兩個砝碼的質量都集中在它的實測支點。先讓兩組質心的左右力矩抵銷，再用質量加權找縱向位置。",
      axes:[scale("兩尺夾角",90,21,i=>i*2,"°"),scale("吊鉤離鉸鏈",30,0,j=>j/4," m")],
      grips:()=>[rail(0,hinge,gold),rail(1,hook,blue)],
      draw([i,j],t){
        P(hinge,steel,2);ticks(hinge,5,15,5);P(hook,dim,3);ticks(hook,2,4,5);
        for(const [k,w] of rows.entries()){
          const p=k?hinge[i]:hinge[0],f=w.ys[0]/10,col=k?gold:mint;
          L(X,Y,...p,col,6);C(...p,11,steel,col);
          C(X+(p[0]-X)*f,Y+(p[1]-Y)*f,6,bg,col,2);
        }
        C(X,Y,10,bg,ink,2);C(...hook[j],13,"none",blue,2);
        W(75,22,2*i+"°",gold,20);W(402,22,j/4+" m",blue,19);
        W(125,225,B0+" kg",gold,17);W(355,225,A0+" kg",mint,17);
        if(t<1){
          const [u,v]=centre(i);
          L(...hook[j],X+u*r/10,Y-v*r/10,ink,1.8,true);
        }
      },
      live:([i,j])=>text("重尺 @0 kg 轉到 @1°，輕尺 @2 kg 向右。吊點在鉸鏈往圖上方 @3 m。",B0,2*i,A0,j/4),
      judge([i,j]){
        const [x,y]=centre(i),d=hypot(x,y-j/4),ok=d<=.15;
        return {ok,note:text(ok?"吊點離合質心 @0 m。兩個支點雖然鏡像，重尺對合質心的影響比較大。":"吊點離合質心 @0 m。兩把尺左端的 3 kg 都要算進去，兩個支點不能直接平均。",n(d,3))};
      }
    };
  });

  register("force-time-profile","兩塊護墊共用一塊受力板",
    "量一個三角形波和一個梯形波。它們從同側擠壓同一塊板，若兩個峰值同時出現，板會負擔得了嗎？",c=>{
    const rows=pair(c.rows,(a,b)=>(a.x===1||a.x===3)&&b.x===2);
    if(!rows)return {need:"選平頂占一半時長的護墊，再換一次尖頂的護墊。"};
    const [a,b]=rows,half=a.x===1?.3:.5,limit=max(a.ys[0],b.ys[0])+[10,25,40][c.variant];
    const p=(i,u)=>a.ys[0]*max(0,1-abs(u+i*.02)/half);
    const q=(i,u)=>b.ys[0]*clamp((.4-abs(u-i*.02))/.2,0,1);
    const knots=i=>[-i*.02-half,-i*.02,-i*.02+half,i*.02-.4,i*.02-.2,i*.02+.2,i*.02+.4].sort((x,y)=>x-y);
    const peak=i=>max(...knots(i).map(u=>p(i,u)+q(i,u)));
    const X=u=>240+205*u,Y=f=>196-1.05*f;
    const feet=[seq(25,i=>[X(-i*.02-half),196]),seq(25,i=>[X(i*.02+.4),196])];
    return {
      keys:rows.map(r=>r.k),
      ask:text("拖兩端任何一個測頭，兩波形會向兩邊錯開。找兩中心最小的時間差，讓板上合力隨時都不超過 @0 N。",limit),
      hint:"兩道力要在同一時刻相加。試著看尖頂對到梯形哪一段，再看梯形平頂的左端。",
      axes:[scale("兩波中心時間差",25,0,i=>i*.04," s")],
      grips:()=>[rail(0,feet[0],mint),rail(0,feet[1],gold)],
      draw([i],t){
        L(26,196,452,196,dim,2);ticks(line(40,35,196,445,196),2,10,5);
        const times=knots(i);
        for(const [fn,b] of [[p,mint],[q,gold]])P(times.map(u=>[X(u),Y(fn(i,u))]),b,3);
        P(times.map(u=>[X(u),Y(p(i,u)+q(i,u))]),ink,2.7);
        L(22,Y(limit),458,Y(limit),red,2,true);
        if(t<1)L(X(t*2-1),35,X(t*2-1),196,dim,1.6);
        W(73,19,a.ys[0]+" N",mint,17);W(238,19,"Σ ≤ "+limit+" N",red,18);
        W(398,19,b.ys[0]+" N",gold,17);W(236,222,"Δt = "+n(i*.04)+" s",ink,18);
      },
      live:([i])=>text("中心相隔 @0 s。綠線為三角形，黃線為梯形，白線是同時刻兩者之和。",n(i*.04)),
      judge([i]){
        const F=peak(i),ok=F<=limit+1e-6&&i>0&&peak(i-1)>limit+1e-6;
        return {ok,note:text(ok?"最高合力 @0 N，再靠近一格就超過上限。錯開尖峰不會減少兩次衝量之和。":F>limit?
          "最高合力 @0 N。每塊各自合格，重疊時卻可能超過上限。":
          "最高合力 @0 N。仍可靠近一格，看看哪個轉角先碰到上限。",n(F,2))};
      }
    };
  });

  register("rocket-equation","兩槽燃料分多少才對？",
    "找出增速首次達到 2.5 km/s 的一檔和前一檔。保留燃料較多的配置，把它分成兩段同向噴氣。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<2.5&&b.ys[0]>=2.5);
    if(!rows)return {need:"讓增速一筆低於 2.5 km/s，下一個相鄰的燃料占比就達標。"};
    const [a,b]=rows,gap=b.ys[0]-a.ys[0],gain=i=>-2*Math.log(1-(i+1)/100);
    const delta=i=>b.ys[0]-2*gain(i),best=min(...seq(b.x-2,i=>abs(gap-delta(i))));
    const rim=arc(b.x-2,133,121,91,-86.4,-90+3.6*(b.x-1));
    return {
      keys:rows.map(r=>r.k),
      ask:"轉動油槽隔片。後段的增速要比前段多，差值盡量接近兩次試飛的增速差。整圈代表初始總質量。",
      hint:"兩段增速相加等於燃料全用完的讀值。前段結束時船已減重，不能把兩段都當作從原質量開始。",
      axes:[scale("前槽占初始總質量",b.x-2,35,i=>i+1,"%")],
      grips:()=>[rail(0,rim,gold)],
      draw([i],t){
        const x=133,y=121;
        C(x,y,104,steel,dim);
        for(const [u,v,col] of [[0,i+1,mint],[i+1,b.x,gold],[b.x,100,dim]]){
          const path=arc(v-u,x,y,76,u*3.6-90,v*3.6-90);
          P([[x,y],...path,[x,y]],steel,2,col,true);
        }
        C(x,y,41,bg,ink);ticks(rim,1,5,5);
        L(x,y,...rim[i],bg,6);L(x,y,...rim[i],ink,2);
        if(t<1){const q=deg(3.6*b.x*t-90);C(x+58*cos(q),y+58*sin(q),5,ink);}
        W(349,46,"Ⅰ   "+(i+1)+" %",mint,20);
        W(349,96,"Ⅱ   "+(b.x-i-1)+" %",gold,20);
        W(349,147,"乾質量"+"  "+(100-b.x)+" %",dim,18);
        W(349,199,"Δv = "+n(gap,3)+" km/s",ink,18);
      },
      live:([i])=>text("前槽 @0%，後槽 @1%，乾質量 @2%。第二段開始時剩初始總質量的 @3%。",i+1,b.x-i-1,100-b.x,99-i),
      judge([i]){
        const ok=abs(delta(i)-gap)<=best+1e-8;
        return {ok,note:text(ok?"前後段分別增速 @0 和 @1 km/s。後段船身較輕，少量燃料也能帶來較大增速。":"前後段分別增速 @0 和 @1 km/s。將後段減前段，再與兩次試飛相減的結果比較。",n(gain(i),3),n(b.ys[0]-gain(i),3))};
      }
    };
  });

  kit.inquiry.revise("rocket-equation","一秒後並肩飛行",
    "兩艘探測船起初質量各為 100 kg，都靜止。量到一次增速低於 2.5 km/s 的試飛 A，再量一次達標的試飛 B。讓 B 留一部分燃料反推。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<2.5&&b.ys[0]>=2.5);
    if(!rows)return {need:"量兩個燃料占比，增速一筆低於 2.5 km/s，另一筆至少 2.5 km/s。"};
    const [a,b]=rows,dry=100-b.x;
    const X=i=>430-7*i,Y=j=>207-4*j;
    // In the frame moving with A, splitting B's original burn costs the
    // withheld increment once during flight, and twice after the reversal.
    function run([i,j]){
      const back=2000*Math.log((dry+j/2)/dry);
      const gain=(b.ys[0]-a.ys[0])*1000-back;
      return {gain,position:gain-50*i,velocity:gain-back};
    }
    function ship(x,y,color){
      P([[x-14,y-5],[x-5,y-12],[x+10,y-8],[x+21,y],[x+10,y+8],[x-5,y+12],[x-14,y+5]],color,2,steel,true);
      L(x-15,y-6,x-15,y+6,ink,3);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:"兩船同時起步，A 用完燃料。拖 B 選起點，拉隔板預留燃料，1 s 後反推用完。噴氣視為瞬間完成。讓兩船沿航向的位置差不超過 25 m，速差不超過 50 m/s。",
      hint:"B 反推前的質量是乾質量加預留燃料。反推減速量等於 2 km/s 乘上反推前後質量比的自然對數。起步增速也比試飛少了這一份。",
      axes:[scale("B 起步落後距離",40,0,i=>50*i," m"),scale("反推燃料",44,0,j=>j/2," kg")],
      grips:()=>[rail(0,line(40,X(0),76,X(40),76),gold),rail(1,line(44,53,Y(0),53,Y(44)),blue)],
      draw(s,t){
        const [i,j]=s,{gain,velocity}=run(s);
        W(53,14,j/2+" kg",blue,18);
        R(25,29,56,180,bg,dim,6);
        R(28,Y(j),50,207-Y(j),blue,"none",1);
        for(let k=0;k<=44;k++)L(25,Y(k),k%4?31:38,Y(k),k<j?bg:dim,k%4?1:1.7);
        L(20,Y(j),86,Y(j),ink,3.5);
        L(53,210,53,216,steel,5);
        P([[46,216],[60,216],[67,229],[39,229]],dim,2,steel,true);
        W(267,25,"A   "+a.ys[0]+" km/s",mint,18);
        L(430,11,430,99,dim,1.4,true);ship(430,25,mint);
        L(X(0),76,X(40),76,steel,4);
        for(let k=0;k<=40;k++)L(X(k),65,X(k),k%5?60:54,dim,1.4);
        ship(X(i),76,gold);
        W(286,110,"B   "+(-50*i)+" m",gold,19);
        // Relative flight lane, 40 px per km. At cutoff, draw the new
        // velocity, without advancing the position by an extra time step.
        R(105,130,362,105,bg,steel,8);
        const start=290-2*i,x=start+gain*t*.04;
        W(290,148,"A",mint,18);W(414,148,n(t,2)+" s",dim,17);
        L(290,161,290,207,mint,1.5,true);
        L(128,185,449,185,steel,2);
        for(let k=-3;k<=3;k++)L(290+40*k,179,290+40*k,191,dim,1.4);
        L(start,185,x,185,gold,3);
        const v=t>=1?velocity:gain;
        if(abs(v)>=1)A(x,185,x+Math.sign(v)*min(27,8+abs(v)/30),185,ink,2.4);
        C(x,185,6,gold,ink,1.4);
        W(172,217,"−3 km",dim,17);W(290,217,"0",mint,17);W(410,217,"+3 km",dim,17);
      },
      live([i,j]){
        return text("B 起點落後 @0 m。起步用 @1 kg 燃料，反推前共 @2 kg，乾質量 @3 kg。下圖跟著 A 看 B 的位置，箭頭表示相對速度方向。",50*i,b.x-j/2,dry+j/2,dry);
      },
      judge(s){
        const {position,velocity}=run(s),near=abs(position)<=25,matched=abs(velocity)<=50;
        const reading=text("反推後，B 減 A 的位置差 @0 m、速度差 @1 m/s。",n(position,2),n(velocity,2));
        const why=!matched?"起點只改變位置。多留燃料反推，起步增速和最後的速度會分別改變多少？":
          !near?"末速接近了。反推前那一秒，B 相對 A 前進的距離要抵銷哪一段？":
            "B 滑行時拉近距離，反推時才把速差縮小。這是編隊練習，還不能直接對接。";
        return {ok:near&&matched,note:reading+why};
      }
    };
  });

  register("multistage-rocket","讓接力船轉向正北",
    "從兩次不同試飛取出第一級和第二級。第一級朝東，第二級能改方向。要把船速轉向正北，噴嘴該指哪裡？",c=>{
    const first=r=>(r.ys[0]-r.ys[1])/2,last=r=>(r.ys[0]+r.ys[1])/2;
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.z!==b.z&&last(b)>first(a)+.2);
    if(!rows)return {need:"兩級質量比都換一次。用總增速和差值拆開，需有一筆第二級比另一筆第一級多出 0.2 km/s 以上。"};
    const [a,b]=rows,u=first(a),v=last(b),drift=i=>u-v*cos(deg(i*2));
    const rim=arc(45,87,66,143,0,90),best=min(...seq(44,i=>abs(drift(i+1))));
    return {
      keys:rows.map(r=>r.k),
      ask:text("第一級用質量比 @0，第二級用 @1。抓噴氣口，由東向南轉。向北速度要為正，東西偏速要最小。",a.x,b.z),
      hint:"總增速減兩級差，再除以二，得到第一級的貢獻。用另一張的和求第二級。噴出的氣體和得到的增速方向相反。",
      axes:[scale("噴氣口自東向南",45,0,i=>2*i,"°")],
      grips:()=>[rail(0,rim,gold)],
      draw([i],t){
        const q=deg(2*i),x=cos(q),y=sin(q);
        const nozzle=(d,w)=>[87+d*x-w*y,66+d*y+w*x];
        P(rim,steel,4);ticks(rim,1,5,5);
        L(87,66,...rim[i],dim,1.5,true);
        P([nozzle(-43,0),nozzle(-25,13),nozzle(7,13),nozzle(7,-13),nozzle(-25,-13)],ink,1.5,steel,true);
        P([nozzle(7,6),nozzle(32,13),nozzle(32,-13),nozzle(7,-6)],gold,2,steel,true);
        for(const h of [-5,0,5])L(...nozzle(36,h),...nozzle(51+23*t,h*1.5),gold,2);
        W(201,212,2*i+"°",gold,19);
        const X=346,Y=185,s=38;
        L(249,Y,451,Y,dim,1.5);L(X,40,X,197,dim,1.5);
        A(X,Y,X+s*u,Y,blue,3);
        A(X+s*u,Y,X+s*drift(i),Y-s*v*y,mint,3);
        C(X+s*drift(i),Y-s*v*y,5,ink);
        W(X,23,"N",ink,18);W(457,167,"E",ink,18);
        W(350,216,"Ⅰ → Ⅱ",dim,19);
      },
      live:([i])=>text("噴嘴朝東偏南 @0°。第二級沿反方向加速，第一級留下的東向速度仍在。",2*i),
      judge([i]){
        const dx=drift(i),ok=i>0&&abs(dx)<=best+1e-8;
        return {ok,note:text(ok?"東向剩 @0 km/s，北向 @1 km/s。級間分離沒有清掉第一級的速度。":"東向剩 @0 km/s，北向 @1 km/s。東向為負表示向西推過頭，需讓氣流更靠近南方。",n(dx,3),n(v*sin(deg(2*i)),3))};
      }
    };
  });

  register("water-rocket","推力表壞了，用秤驗證",
    "同一個模擬引擎，量一筆能離台、一筆不能離台的相鄰質量。若把引擎固定在等臂秤左盤，怎麼配重？",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]===1&&b.ys[0]===0);
    if(!rows)return {need:"往質量較大的方向試，找最後能離台的一檔和下一檔。"};
    const [a,b]=rows,possible=c.zs.filter(F=>F>a.x*9.8&&F<=b.x*9.8);
    if(possible.length!==1)return {need:"再找更接近的兩個重量，縮小推力範圍。"};
    const blocks=[1,3,9,27],pos=["左盤","備用架","右盤"];
    const X=[85,225,365],Y=i=>63+i*42;
    const load=(a,j)=>blocks.reduce((s,w,k)=>s+(a[k]===j?w:0),0);
    return {
      keys:rows.map(r=>r.k),
      ask:"秤已扣掉引擎自重。把四枚砝碼分到兩盤或留在架上，抵銷左盤向上的推力。",
      hint:"離台的推力必須大於重量，剛好相等仍會留在台上。找出兩筆之間可能的推力，再用兩盤的重量差來平衡。",
      axes:blocks.map(f=>choice(f+" N",pos,1)),
      grips:()=>blocks.map((w,k)=>rail(k,X.map(x=>[x,Y(k)]),k%2?mint:gold)),
      draw(a,t){
        const offset=sin(PI*t)*clamp(load(a,0)-load(a,2)-possible[0],-8,8);
        L(85,25+offset,365,25-offset,ink,4);
        P([[213,13],[225,25],[237,13]],gold,3);
        for(let j=0;j<3;j++){
          const x=X[j];
          if(j===1)R(x-35,38,70,173,steel,dim,4);
          else{
            for(const d of [-1,1])P([[x,25+(1-j)*offset],[x+d*33,42],[x+d*33,208]],dim,1.6);
            L(x-33,208,x+33,208,ink,4);
          }
          for(let k=0;k<4;k++)L(x-24,Y(k),x+24,Y(k),dim,1.2);
        }
        A(31,185,31,73,mint,4);W(27,49,"F",mint,19);
        for(const [k,w] of blocks.entries()){
          const x=X[a[k]],y=Y(k),b=k%2?mint:gold;
          R(x-25,y-14,50,28,steel,b,4);
          W(439,y,w+" N",b,17);
        }
        W(85,224,load(a,0)+" N",ink,17);W(365,224,load(a,2)+" N",ink,17);
      },
      live:a=>text("左盤 @0 N，右盤 @1 N。砝碼對左盤提供的淨下壓量 @2 N。",load(a,0),load(a,2),load(a,0)-load(a,2)),
      judge(v){
        const F=load(v,0)-load(v,2),ok=F===possible[0];
        if(!c.zs.includes(F))return {ok:false,note:text("砝碼差為 @0 N，並非這批引擎可能的初推力。向上推左盤時，哪邊的砝碼應更重？",F)};
        return {ok,note:text(ok?"砝碼差 @0 N，足以讓 @1 kg 離台，卻不能讓 @2 kg 離台。":"砝碼差 @0 N。請對照 @1 kg 能離台、@2 kg 不能離台的兩筆紀錄。",F,a.x,b.x)};
      }
    };
  });

  register("crumple-zone","半程曝光夾",
    "同一車重做兩次等減速試驗，讓停止時間不同。經過一半時間和吸收一半動能，壓潰深度各是多少？",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"保持車重，換一次停止時間，兩張記錄都要有力和停止距離。"};
    const E=rows[0].x*14**2/2000,depth=(r,time)=>time ? .75*r.ys[1]:E/(2*r.ys[0]);
    const X=i=>51+5.4*i,Y=j=>197-5.4*j;
    const face=["橫帶半時","橫帶半能"];
    return {
      keys:rows.map(r=>r.k),
      ask:"短時間的試驗接橫帶，長時間接直帶。點右側印章可對調任務。拖十字夾同時在兩帶留下壓潰深度，取最近 0.1 m。",
      hint:"等減速走到半時，速率剩一半，動能還剩幾分之幾？恆定阻力吸收的能量則與壓潰深度成正比。",
      axes:[scale("橫帶壓潰量",28,0,i=>i/10," m"),scale("直帶壓潰量",28,0,j=>j/10," m"),choice("印章朝向",face)],
      grips:a=>[xy(a,0,1,28,28,51,197,5.4,-5.4),handle([2],353,119,v=>{v[2]=1-v[2];return v;},gold,{tap:true})],
      draw([i,j,d],t){
        for(let k=0;k<=28;k+=2){L(X(k),Y(0),X(k),Y(28),steel,1);L(X(0),Y(k),X(28),Y(k),steel,1);}
        L(51,211,X(rows[0].ys[1]*10),211,mint,7);L(37,197,37,Y(rows[1].ys[1]*10),blue,7);
        ticks(line(28,51,211,X(28),211),1,5,6);ticks(line(28,37,197,37,Y(28)),1,5,6);
        L(X(i),Y(j),X(i),222,mint,2.5);L(X(i),Y(j),24,Y(j),blue,2.5);
        R(268,85,170,68,steel,gold,9);
        A(315,128,315,100,gold,2);A(391,100,391,128,gold,2);
        for(const [k,r] of rows.entries()){
          const y=k?185:31,col=k?blue:mint;
          W(349,y,(k?"↑ ":"→ ")+r.z+" s  ·  "+(d===k?"t/2":"E/2"),col,18);
          W(349,y+27,(k?j:i)/10+" m",col,19);
        }
        if(t<1)C(X(i*t),Y(j*t),4,ink);
      },
      live:([i,j,d])=>text("橫帶 @0 m，直帶 @1 m。@2，另一帶量另一條件。",i/10,j/10,face[d]),
      judge([i,j,d]){
        const k=rows.findIndex((r,k)=>abs(depth(r,k===d)-[i,j][k]/10)>.0505);
        if(k<0)return {ok:true,note:"經過一半停止時間，已吸收四分之三的動能。吸收一半動能時，則只走過一半停止距離。"};
        return {ok:false,note:text("@0 s 試驗中，這處已吸收約 @1 kJ。比較原來的 @2 kJ，半時與半能要分開看。",rows[k].z,n([i,j][k]*rows[k].ys[0]/10),n(E))};
      }
    };
  });

  register("skateboard-push","換搭檔，畫框要跟誰走？",
    "先拍到目標分離速率，再保持推力時間不變、換一位同伴。從起推開始 2 秒後，要把兩個位置都收入新畫框。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&a.x===b.x&&a.z!==b.z);
    if(!rows)return {need:text("先讓兩人以 @0 m/s 分離，再沿用同一推力時間，換一個同伴質量重測。",c.target)};
    const [a,b]=rows,factor=2-a.x/2,before=factor*a.ys[0],after=factor*b.ys[0],delta=(after-before)/2;
    const X=i=>240+4.4*(i-15),zoom=(i,k)=>line(30,X(i),144-43*k,X(i)+132*k,144-43*k);
    return {
      keys:rows.map(r=>r.k),
      ask:"甲向左，同伴向右，都從同一點起算。抓中央移鏡頭，中心相對舊框取最近 0.2 m。拉對角調新框寬，取最近 0.4 m。",
      hint:"換人不改變甲的運動。推力作用時的平均分離速率是末值一半，之後等速。兩次總間距差的一半就是中心移動量。",
      axes:[scale("鏡頭中心右移",30,15,i=>(i-15)/5," m"),scale("新畫框寬",30,0,j=>j*.4," m")],
      grips:([i])=>[rail(0,line(30,X(0),144,X(30),144)),rail(1,zoom(i,1),gold),rail(1,zoom(i,-1),gold)],
      draw([i,j],t){
        const x=X(i),w=j*4.4,lo=240-11*before,hi=480-lo;
        L(34,70,446,70,steel,3);R(lo,27,hi-lo,44,"none",dim,3);
        cart(lo,65,mint,24);cart(hi,65,blue,24);
        W(240,15,n(before)+" m",dim,17);
        L(lo,71,lo,193,mint,1.8,true);L(hi,71,hi,193,dim,1.5,true);
        R(x-w,101,w*2,86,"none",gold,3);L(x-w,144,x+w,144,gold,1.5,true);
        L(x,112,x,176,dim,2);L(240,72,240,92,dim,2);
        if(t<1){cart(lo,165,mint,24);cart(hi+44*delta*t,165,blue,24);}
        W(110,218,"Δx = "+n((i-15)/5)+" m",mint,18);
        W(368,218,n(j*.4)+" m",gold,18);
      },
      live:([i,j])=>text("中心相對舊框右移 @0 m，寬 @1 m，左端相對甲偏右 @2 m。負值代表偏左。",n((i-15)/5),n(j*.4),n((i-15)/5-j*.2+before/2)),
      judge([i,j]){
        const ok=abs((i-15)/5-delta)<=.10001&&abs(j*.4-after)<=.20001;
        return {ok,note:text(ok?"兩次間距從 @0 m 變成 @1 m。甲的位置相同，移動畫框只需調整間距差的一半。":"舊框寬 @0 m，現在設為 @1 m。換人只改右端，先算新間距，再核對中心。",n(before),ok?n(after):n(j*.4))};
      }
    };
  });
})(window.ProbeLab);
