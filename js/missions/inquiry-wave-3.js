/* Measured evidence, wave and thermal lab 3. Each setup uses only the public notebook. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {pi,tau,deg,round,num,pts,mix,polar,arc,scale,diamond,near,duo,keys,unit,reading,verdict,mark}=kit.inquiryWave;

  register("mirror","讓鏡後兩桿等高",
    "在四倍界線兩側各量一次。把兩支小物分別立在這兩個物距，讓一根中點固定的直尺同時決定兩支物體的高度。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)<4)!==(reading(b)<4));
    if(!rows)return {need:"取得一筆倍率不到四倍，另一筆至少四倍。物體都要在焦點內。"};
    const [a,b]=rows.slice().sort((r,s)=>r.x-s.x),m=reading(a),n=reading(b);
    const tilt=i=>(2*i-44)*deg,h=i=>2*Math.tan(tilt(i)),error=i=>Math.abs(m*(2+h(i))-n*(2-h(i)));
    const live=([i])=>unit(a.x,"cm")+" → "+unit(2+h(i),"mm",3)+" · "+unit(b.x,"cm")+" → "+unit(2-h(i),"mm",3);
    return {
      keys:keys(rows),
      ask:"轉動左圖的尺端，讓兩根物桿在鏡後的虛像高度差最小。兩物桿高度合計 4 mm，高度方向放大顯示。",
      hint:"虛像高度是物高乘上各自的倍率。讓放大較多的那一根變短。右圖比較虛像，沒有用光屏接像。",
      axes:[axis("左桿截高",44,0,i=>unit(2+h(i),"mm",3))],
      grips:()=>[rail(0,pts(44,i=>polar(145,121,123,tilt(i))),gold)],
      draw([i],t){
        const w=tilt(i),u=2+h(i),v=2-h(i),max=Math.max(1,u*m,v*n);
        L(48,181,244,181,dim,2);arc(145,121,123,tilt(0),tilt(44),steel,5);
        for(const [k,r] of [a,b].entries()){
          const x=k?205:85,z=k?420:336,col=k?mint:blue,H=k?v:u,J=k?v*n:u*m;
          L(x,57,x,181,dim,1.4,true);
          R(x-6,181-H*30,12,H*30,col,"none",1);
          W(x-20,217,unit(r.x,"cm"),col,17);W(x-20,21,"× "+num(reading(r),3),col,17);
          L(z,178,z,178-J*112*t/max,col,7,true);
          diamond(z,178-J*112*t/max,5,col);W(z,211,unit(J,"mm"),col,16);
        }
        L(...polar(145,121,100,w+pi),...polar(145,121,123,w),gold,3);
        mark(145,121,ink,5);L(301,181,456,181,dim,2);
        W(378,34,"虛像",ink,18);
      },
      live,
      judge([i]){
        const ok=(i===0||error(i)<=error(i-1)+1e-9)&&(i===44||error(i)<=error(i+1)+1e-9);
        return verdict(ok,live([i])+" · |Δ| = "+unit(error(i),"mm",3),ok?"兩桿長度不同，但光線反向延長所成的兩個虛像已最接近等高。":m*(2+h(i))>n*(2-h(i))?"左桿的虛像過高，把左端壓低。":"右桿的虛像過高，把右端壓低。");
      }
    };
  });

  register("lens","折進轉角的投影機",
    "物距不變，換兩片投影鏡量清晰位置。兩次都選總長不超過 80 cm、像距至少 23 cm 的紀錄。改用一面 45° 鏡折疊光路。",c=>{
    const good=r=>r.ys[1]<=80&&r.ys[1]-r.z>=23;
    const rows=duo(c,(a,b)=>a.z===b.z&&good(a)&&good(b));
    if(!rows)return {need:"總長減物距就是像距。試著固定在 23～24 cm 的物距，換兩片能放大影像的鏡片。"};
    const [p,q]=rows.map(r=>r.ys[1]).sort((a,b)=>a-b),d=rows[0].z,travel=i=>d+1+i;
    // The two screen stops are drilled into one carriage. Their separation
    // equals the difference in measured total lengths, including fractions.
    const last=Math.floor(p-d-2),short=j=>p-travel(last)+j,long=j=>short(j)+q-p;
    const size=(i,j)=>Math.max(travel(i),long(j)),match=i=>size(i,last-i);
    const scale=Math.min(4.65,171/(last+1),260/long(last));
    const X=h=>49+scale*h,Y=i=>193-scale*(i+1);
    const live=([i,j])=>unit(travel(i),"cm")+" × "+unit(long(j),"cm")+" · Σ "+unit(travel(i)+short(j),"cm")+" / "+unit(travel(i)+long(j),"cm");
    return {
      keys:keys(rows),
      ask:"拖金色幕座，上下改折鏡位置，左右改幕距。兩幕輪流用，間隔等於兩次總長差。讓兩次都合焦，並使正方形桌面最小。",
      hint:"字卡到折鏡，再到各自的幕，總長要和原來一樣。正方形邊長取轉角兩邊較長的一邊。字卡到鏡片的物距已縮短繪出。",
      axes:[axis("字卡到折鏡",last,last,i=>unit(travel(i),"cm")),axis("折鏡到長路幕座",last,last,j=>unit(long(j),"cm"))],
      grips:([i,j])=>[handle([0,1],X(long(j)),Y(i),(_,[x,y],[u,v])=>[round(i+(v-y)/scale,last),round(j+(x-u)/scale,last)],gold)],
      draw([i,j],t){
        const y=Y(i),x=X(long(j)),m=X(short(j));
        R(35,220,28,5,mint);L(49,222,49,194,mint,2,true);
        L(49,193,49,y,mint,2.5);L(49,y,x,y,gold,2.8);
        P(pts(24,(_,u)=>[49+20*Math.sin(tau*u),195+3*Math.cos(tau*u)]),blue,2,steel,true);
        L(49-8,y+8,49+8,y-8,ink,3);
        for(const [k,z] of [x,m].entries()){
          const col=k?blue:gold,h=k?119:43,dist=k?short(j):long(j);
          L(z,y-12,z,y+12,col,4);
          W(397,h,"Σ "+unit(travel(i)+dist,"cm"),col,17);
          W(397,h+24,"↔ "+unit(dist,"cm"),ink,17);
        }
        L(49,210,x,210,dim,1.5,true);
        const s=t*(i+1+long(j));
        C(X(Math.max(0,s-i-1)),193-scale*Math.min(s,i+1),4,ink);
        W(184,221,"↕ "+unit(travel(i),"cm"),mint,18);
        W(397,198,"□ "+unit(size(i,j),"cm"),gold,18);
      },
      live,
      judge([i,j]){
        const focus=near(travel(i)+long(j),q,.001)&&near(travel(i)+short(j),p,.001);
        const ok=focus&&(i===0||match(i)<=match(i-1)+1e-8)&&(i===last||match(i)<=match(i+1)+1e-8);
        return verdict(ok,live([i,j])+" · □ "+unit(size(i,j),"cm"),ok?"兩個總光程都沒變，限制桌面邊長的那一段也已經最短。":!focus?(travel(i)+long(j)>q?"折後總光程過長，光已在幕前會聚。":"總光程太短，光還沒會聚就碰到幕。"):"兩幕都合焦了。在保持總長下縮短桌面較長的一邊。");
      }
    };
  });

  register("lens-displacement","剪式光具座的最後一焦",
    "量出同一塊幕的兩個清晰鏡位。把同一片鏡固定在新光具座的正中央，讓物體與屏幕一起向內收合。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===0&&reading(b)===0);
    if(!rows)return {need:"在 64 cm 光具座上找兩筆偏移為零的讀數，鏡片在中央兩側各一次。"};
    const gap=Math.abs(rows[0].x-rows[1].x),f=(64*64-gap*gap)/256;
    const half=i=>10+i,h=i=>Math.sqrt(35**2-half(i)**2),xp=i=>240+5.1*half(i),yp=i=>198-5.1*h(i);
    const live=([i])=>"L = "+unit(2*half(i),"cm")+" · p = "+unit(half(i),"cm");
    return {
      keys:keys(rows),
      ask:"抓住右上支臂的銷軸收合。找出只剩一個清晰鏡位的物屏距，再縮短就沒辦法投出清晰實像。",
      hint:"原來兩個鏡位交換了物距和像距。用它們的倒數和求焦距。當兩個鏡位合併，兩邊的距離會相等。",
      axes:[axis("收合後物屏距",24,22,i=>unit(2*half(i),"cm"))],
      grips:()=>[rail(0,pts(24,i=>[xp(i),yp(i)]),gold)],
      draw([i],t){
        const d=half(i),y=yp(i),z=xp(i),x=480-z,a=y+34;
        P(pts(24,k=>[xp(k),yp(k)]),steel,2);
        L(x,y,240,198,dim,6);L(z,y,240,198,dim,6);
        C(240,198,8,steel,ink,2);C(x,y,5,dim);
        L(x,y,z,y,steel,6);L(x,y,x,a+23,dim,3);L(z,y,z,a+23,dim,3);
        L(x,a,z,a,dim,1.5,true);
        A(x,a,x,a-15,mint,3);L(z,a-24,z,a+24,ink,4);
        P(pts(30,(_,u)=>[240+5*Math.cos(tau*u),a+28*Math.sin(tau*u)]),blue,2,steel,true);
        for(const k of [-1,1]){
          const source=a-15,end=a+15+k*9*(2-d/f);
          L(x,source,240,a+k*9,gold,2);
          L(240,a+k*9,z,end,gold,2);C(z,end,3,gold);
        }
        W(138,222,unit(2*d,"cm"),ink,18);
        W(339,222,"Δ = "+unit(gap,"cm"),dim,17);
      },
      live,
      judge([i]){
        const ok=near(half(i),2*f,.001);
        return verdict(ok,"L = "+unit(2*half(i),"cm"),ok?"兩邊各有兩倍焦距，兩個清晰鏡位恰好在正中重合。":half(i)<2*f?"物屏距太短。即使讓鏡片離開正中，也沒有合焦位置。":"物屏距還太長，若放開鏡座，仍有兩個不同的合焦位置。");
      }
    };
  });

  register("double-slit","斜放一張亮紋底片",
    "量兩張紋距不同的底片。較疏的一張直放，另一張可以旋轉、平移。在水平讀取線上讓兩列亮紋接近重合。",c=>{
    const rows=duo(c,(a,b)=>reading(a)!==reading(b));
    if(!rows)return {need:"取兩張不同紋距的底片。試試固定縫距、改變屏距。"};
    const [p,q]=rows.map(reading).sort((a,b)=>b-a),d=c.target,angle=i=>3*i*deg;
    const span=i=>q/Math.cos(angle(i)),shift=(i,j)=>d/span(i)-j/12,diff=i=>Math.abs(span(i)-p);
    const at=(i,j)=>polar(320,192,78+5*j,-angle(i));
    const live=([i,j])=>"θ = "+3*i+"° · Δ = "+j+"/12 · "+unit(span(i),"mm",3);
    return {
      keys:keys(rows),
      ask:"繞白點轉動把手，讓水平截線的亮紋間距最接近直紋。推拉把手沿法線平移，讓金色亮紋最靠近中央標記 "+unit(d,"mm")+"。",
      hint:"若底片紋距為 s，水平截線上的間距是 s 除以轉角餘弦。平移一整條紋會回到相同圖樣，每格移十二分之一條。",
      axes:[axis("底片轉角",29,0,i=>i*3+"°"),axis("法向平移",11,0,j=>j+"/12")],
      grips:([i,j])=>[handle([0,1],...at(i,j),(_,[x,y],[u,v])=>{
        const [a,b]=at(i,j),dx=x-u+a-320,dy=192-b-y+v;
        return [round(Math.atan2(dy,dx)/(3*deg),29),round((Math.hypot(dx,dy)-78)/5,11)];
      },gold)],
      draw([i,j],t){
        const mid=154,y=118,z=56/p,u=Math.cos(angle(i)),v=Math.sin(angle(i));
        R(24,44,260,148,steel,"none",3);
        for(let k=-2;k<=2;k++)L(mid+56*k,44,mid+56*k,192,mint,4);
        const delta=shift(i,j)-Math.round(shift(i,j));
        for(let k=-30;k<=30;k++){
          const line=(k-delta)*q*z;
          const points=[];
          for(const sign of [-1,1]){
            const x=sign*130,h=sign*74;
            if(v>1e-6&&Math.abs((x*u-line)/v)<=74)points.push([mid+x,y+(x*u-line)/v]);
            if(Math.abs((line+h*v)/u)<=130)points.push([mid+(line+h*v)/u,y+h]);
          }
          if(points.length>=2)L(...points[0],...points[1],gold,2.5);
        }
        L(24,y,284,y,ink,1.8,true);diamond(mid,y,5,ink);
        for(let k=-14;k<=14;k++){
          const x=mid+(k-delta)*span(i)*z;
          if(x>=24&&x<=284)C(x,y,4,gold);
        }
        W(mid,22,"x = "+unit(d,"mm"),ink,18);
        W(87,215,unit(p,"mm"),mint,18);W(219,215,unit(q,"mm"),gold,18);
        for(const k of [0,11])arc(320,192,78+5*k,-angle(29),0,dim,1.6);
        L(320,192,...at(i,j),gold,2.6);C(320,192,4,ink);
        W(386,25,3*i+"° · "+j+"/12",gold,18);
        W(388,219,unit(span(i),"mm"),ink,17);
      },
      live,
      judge([i,j]){
        const cover=(i===0||diff(i)<=diff(i-1)+1e-9)&&(i===29||diff(i)<=diff(i+1)+1e-9),offset=near(shift(i,j),Math.round(shift(i,j)),1/24);
        const ok=cover&&offset;
        return verdict(ok,live([i,j]),ok?"兩張底片原本的紋距不同，斜切後的間距和標記位置都已最接近。":!cover?"先比兩側的亮紋。只對齊中央還不夠，旋轉能改變截線上的間距。":"角度已合適，沿法線平移，讓中央亮紋更接近白點。");
      }
    };
  });

  register("diffraction","替方孔收光",
    "屏距不動，量兩種不同縫寬。把第一道縫的寬當成孔寬、第二道的寬當成孔高，做成一個長方形孔。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:"在同一個屏距量到兩個不同的縫寬。留意哪一個的中央亮帶比較寬。"};
    const [w,h]=rows.map(reading),step=[.2,.25,.4,.5,.75,1,1.25].find(v=>Math.max(w,h)/2<=18*v);
    const gap=i=>(i+1)*step,dx=i=>4.2*(i+1);
    const live=([i,j])=>"↔ ±"+unit(gap(i),"mm")+" · ↕ ±"+unit(gap(j),"mm");
    return {
      keys:keys(rows),
      ask:"拖右上角展開收光框，讓四邊最靠近第一道暗紋。按實測全寬取最接近的一格，圖中旁瓣已提亮。",
      hint:"長方形兩個方向的繞射可以分開看。孔越窄，光斑在同一方向越寬。從中心拉到第一暗紋只有全寬的一半。",
      axes:[axis("收光框半寬",21,1,i=>unit(gap(i),"mm")),axis("收光框半高",21,1,j=>unit(gap(j),"mm"))],
      grips:()=>[pad(0,1,pts(21,i=>pts(21,j=>[133+dx(i),120-dx(j),i,j])).flat(),gold)],
      draw([i,j],t){
        const x=dx(i),y=dx(j),sinc=t=>Math.abs(t)<1e-7?1:Math.abs(Math.sin(t)/t);
        R(37,24,192,192,mint,"none",0);
        for(let d=-96;d<96;d+=2){
          const dark=v=>"rgba(11,20,32,"+num(1-sinc(2*pi*(d+1)*step/(4.2*v)),3)+")";
          R(133+d,24,2.1,192,dark(w),"none",0);
          R(37,120+d,192,2.1,dark(h),"none",0);
        }
        L(37,120,229,120,dim,1,true);L(133,24,133,216,dim,1,true);
        R(133-x,120-y,2*x,2*y,"none",gold,0);
        for(const side of [-1,1]){
          L(133+side*x,120-y,133+side*x,120+y,gold,2);
          L(133-x,120+side*y,133+x,120+side*y,gold,2);
        }
        W(358,25,unit(rows[0].z,"m"),ink,18);
        const a=rows[0].x*.4,b=rows[1].x*.4;
        R(358-a/2,81-b/2,a,b,steel,mint,1);
        W(358,138,rows[0].x+" × "+rows[1].x+" μm",mint,18);
        W(358,173,"↔ ±"+unit(gap(i),"mm"),gold,18);
        W(358,203,"↕ ±"+unit(gap(j),"mm"),gold,18);
      },
      live,
      judge([i,j]){
        const right=near(gap(i),w/2,step/2),top=near(gap(j),h/2,step/2),ok=right&&top;
        return verdict(ok,live([i,j]),ok?"兩個方向各自複製單縫的第一暗線，四條邊圈住中央主瓣。":!right?"先核對第一筆。左右兩條框線之間的距離，才是實測的全寬。":"換第二筆的尺度看上下。孔高決定垂直方向的暗紋。");
      }
    };
  });

  register("polarization","把同亮的兩片分開",
    "找出兩個不同的中間片角度，讓出口同樣亮且不全黑。各保留一份配置，現在一起轉動兩組的最後一片。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(a)===reading(b));
    if(!rows)return {need:"要有兩筆相同的非零光強。用兩個相加剛好成直角的中間片角度比較。"};
    const out=(r,i)=>reading(r)*(Math.cos((3*i-r.x)*deg)/Math.sin(r.x*deg))**2;
    const contrast=i=>Math.abs(out(rows[0],i)-out(rows[1],i));
    const max=Math.max(...pts(59,contrast));
    const live=([i])=>3*i+"° · "+rows.map(r=>num(out(r,i))+" %").join(" / ");
    return {
      keys:keys(rows),
      ask:"旋轉末片的共用透光軸，在每格 3° 的圓盤上，找出兩個出口光強相差最大的方向。",
      hint:"末片在 90° 時相同的輸出，不代表到達末片前一樣亮。先除去最後一次投影的效果，再看新軸和中間片的夾角。",
      axes:[axis("末片軸角",59,30,i=>3*i+"°")],
      grips:()=>[rail(0,pts(59,i=>polar(153,161,118,-3*i*deg)),gold)],
      draw([i],t){
        const angle=-3*i*deg;
        arc(153,161,118,-pi,0,steel,7,80);
        for(let k=0;k<=60;k+=2)L(...polar(153,161,k%10?112:105,-3*k*deg),...polar(153,161,121,-3*k*deg),dim,2);
        for(const [j,r] of rows.entries()){
          const v=out(r,i),x=338+83*j,col=j?blue:mint;
          L(153,161,...polar(153,161,101,-r.x*deg),col,2,true);
          W(x,25,r.x+"°",col,19);R(x-17,48,34,132,steel,"none",3);
          R(x-17,180-v*1.32*t,34,v*1.32*t,col,"none",3);
          const h=180-reading(r)*1.32;L(x-24,h,x+24,h,ink,2,true);
          W(x,207,num(v)+" %",col,16);
        }
        L(153,161,...polar(153,161,118,angle),gold,3.5);
        L(34,161,272,161,dim,1.5);C(153,161,5,ink);
        W(151,209,3*i+"°",gold,21);
      },
      live,
      judge([i]){
        const ok=near(contrast(i),max,1e-7);
        return verdict(ok,live([i])+" · |Δ| = "+num(contrast(i))+" %",ok?"兩組中間片先後損失的光量不同。轉動末片，這個差異就最明顯。":near(contrast(i),0,.01)?"還是同樣亮，試著轉離原來的直角。":"看兩柱的高度差，不是只找其中一柱最高的位置。");
      }
    };
  });

// Each recorded intensity includes the original 90° analyser. Undo only
  // that projection. Axes are unoriented lines, so angles repeat at 180°.
  kit.inquiry.revise("polarization","等亮也能分出兩束光嗎？",
    "找兩個不同的中間片角度，讓末片在 90° 時一樣亮又不全黑。保留兩種配置，各自換上一片可以旋轉的末片。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(a)===reading(b));
    if(!rows)return {need:"要有兩筆相同的非零光強。用兩個相加剛好成直角的中間片角度比較。"};
    const power=(r,i)=>reading(r)*(Math.cos((3*i-r.x)*deg)/Math.sin(r.x*deg))**2;
    const gap=(i,j)=>3*Math.min(Math.abs(i-j),60-Math.abs(i-j));
    const describe=(r,i)=>"#"+r.n+"  "+3*i+"° → "+num(power(r,i))+"%";
    const live=([i,j])=>describe(rows[0],i)+" · "+describe(rows[1],j)+" · Δθ = "+gap(i,j)+"°";
    const cx=[112,368],y=134,col=[gold,mint];
    const dials=cx.map(x=>pts(59,i=>polar(x,y,94,-3*i*deg)));
    return {
      keys:keys(rows),
      ask:"分別轉兩片末片，讓出射光的偏振方向垂直。兩個感測器都要讀到至少 2%，亮度差不超過 1 個百分點。",
      hint:"虛線是中間片，實線是末片。先讓末片互相垂直，再把兩片同向轉相同格數。末片和自己的虛線越接近，這一路越亮。",
      axes:rows.map(r=>axis("#"+r.n+" 末片角度",59,30,i=>3*i+"°")),
      grips:()=>dials.map((path,i)=>rail(i,path,col[i])),
      draw(a,t){
        const angle=gap(...a);
        for(const [k,r] of rows.entries()){
          const x=cx[k],v=power(r,a[k]),theta=-a[k]*3*deg,color=col[k];
          W(x,18,"#"+r.n+"  "+r.x+"° → "+3*a[k]+"°",color,19);
          arc(x,y,94,-pi,0,steel,7,72);
          for(let m=0;m<=60;m++){
            const u=-3*m*deg;
            L(...polar(x,y,m%5?89:82,u),...polar(x,y,97,u),m%5?steel:ink,m%5?1.1:2.2);
          }
          C(x,y,57,"#102539",dim,2);
          for(const h of [-36,-18,0,18,36]){
            const d=Math.sqrt(55**2-h*h),p=polar(x,y,h,theta+pi/2);
            L(...polar(...p,-d,theta),...polar(...p,d,theta),steel,1.6);
          }
          // Spot area scales with irradiance, with a separate numerical readout.
          C(x,y,53*Math.sqrt(Math.max(v,0)*t/100),color);
          L(...polar(x,y,-55,-r.x*deg),...polar(x,y,78,-r.x*deg),ink,2.2,true);
          L(...polar(x,y,-56,theta),...polar(x,y,94,theta),bg,6);
          L(...polar(x,y,-56,theta),...polar(x,y,94,theta),color,3.4);
          C(x,y,5,ink,bg,1.5);
          W(x,216,num(v)+" %",color,20);
        }
        // The small common reference compares orientations, not intensities.
        W(240,77,"Δθ",dim,17);W(240,100,angle+"°",ink,19);
        C(240,156,27,bg,steel,2);
        for(const [i,k] of a.entries()){
          const u=-3*k*deg;
          L(...polar(240,156,-24,u),...polar(240,156,24,u),col[i],i?3:5);
        }
        C(240,156,3,ink);
        W(240,216,"|Δ| "+num(Math.abs(power(rows[0],a[0])-power(rows[1],a[1]))),ink,16);
      },
      live,
      judge([i,j]){
        const [p,q]=[power(rows[0],i),power(rows[1],j)];
        const crossed=gap(i,j)===90,seen=Math.min(p,q)>=2,match=near(p,q,1);
        return verdict(crossed&&seen&&match,live([i,j]),!crossed?
          "沒有交成直角。偏振方向跟著末片，先看中央兩條實線。":!seen?
          "至少一束太暗。亮度接近還不夠，試試移到暗點的另一側。":!match?
          "方向已垂直。兩片一起挪一格。亮度差變大時，換另一邊找。":
          "兩束都能觸發感測器，亮度相近但偏振互相垂直。再用一片分析片就能擋掉其中一束。");
      }
    };
  });

  register("dispersion","最靠近入射面的雙色照",
    "在同一種玻璃量兩種波長。用一片寬 2 mm 的接收片，在玻璃裡找出剛好能分辨兩色的深度。",
    c=>{
    const materials=[4,8,8,4],nm=[450,650,550,600];
    const rows=duo(c,(a,b)=>materials[a.x]===materials[b.x]);
    if(!rows)return {need:"兩次的 B 值要相同，只有波長不同。別把換玻璃造成的角度差算進去。"};
    const shift=(r,j)=>20*j*(Math.tan(reading(r)*deg)-Math.tan(28.15*deg));
    const x=i=>(i-18)/10,X=v=>166+46*v,Y=j=>38+5.04*j;
    const delta=j=>Math.abs(shift(rows[1],j)-shift(rows[0],j));
    const live=([i,j])=>"z = "+unit(2*j,"cm")+" · x = "+unit(x(i),"mm")+" · Δ = "+unit(delta(j),"mm",3);
    return {
      keys:keys(rows),
      ask:"上下移接收片選深度，左右微調中心。讓兩點都落在片內、相距至少 1.6 mm，深度要最小。依顯示角度估算。",
      hint:"橫向相對 28.15° 的參考光放大。每束光的橫向位置為深度乘折射角正切，先比較兩個位置的差。",
      axes:[axis("接收片中心偏移",36,18,i=>unit(x(i),"mm")),axis("入射面下深度",32,6,j=>unit(2*j,"cm"))],
      grips:()=>[pad(0,1,pts(36,i=>pts(32,j=>[X(x(i)),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        R(24,35,284,173,steel,"none",3);scale(24,38,24,Y(32),32,4,7);
        L(X(0),38,X(0),Y(32),dim,1.5,true);
        W(166,17,"28.15°",dim,17);
        const h=Y(j),z=X(x(i));
        L(z-46,h,z+46,h,gold,5);
        for(const d of [-46,46])L(z+d,h-8,z+d,h+8,gold,3);
        for(const [k,r] of rows.entries()){
          const c=[violet,red,mint,gold][r.x],pos=shift(r,j);
          L(166,38,X(shift(r,32)),Y(32),c,2.6,k===0);
          if(near(pos,x(i),1))C(X(pos),h,5,c,ink,1.4);
          const y=35+64*k;
          W(394,y,nm[r.x]+" nm",c,18);W(394,y+25,num(reading(r))+"°",ink,17);
        }
        W(394,171,"Δ "+unit(delta(j),"mm",3),gold,17);
        W(394,202,unit(2*j,"cm"),ink,19);W(166,222,"↔ 2 mm",gold,17);
      },
      live,
      judge([i,j]){
        const fit=rows.every(r=>near(shift(r,j),x(i),1)),split=delta(j)>=1.6,first=j>0&&delta(j-1)<1.6;
        return verdict(fit&&split&&first,live([i,j]),!split?"兩個光點還太近。讓光在玻璃中再走一段。":!first?"光點已分得開，試著在更淺一格就接住它們。":!fit?"深度對了，左右微調，把兩色都接在片內。":"折射角只差一點，累積到這個深度剛好能分辨兩色。");
      }
    };
  });

  register("grating","把重合譜線送過第二片",
    "先找到出射角相同的兩條不同色譜線。把這束重合的光準直，垂直送進另一片同規格的光柵。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===reading(b));
    if(!rows)return {need:"換波長也換級次，直到兩筆角度相同。比較兩張標籤的波長乘級次。"};
    const nm=[450,450,450,550,675,675],order=[1,2,3,2,1,2];
    const [a,b]=rows.slice().sort((a,b)=>nm[a.x]-nm[b.x]);
    const aim=r=>Math.asin(Math.sin(reading(r)*deg)/order[r.x])/deg;
    const port=i=>i+11,X=i=>42+36*i,Y=j=>j?170:70;
    const live=([i,j])=>nm[a.x]+" nm → "+port(i)+"° · "+nm[b.x]+" nm → "+port(j)+"°";
    return {
      keys:keys(rows),
      ask:"在第二片的同一排刻度，上方點選短波接收夾，下方點選長波夾。各自取正一級最接近的整度插孔。",
      hint:"第一片讀到的角度相同，級次卻不同。把角度的正弦除以各自級次，才是第二片一級角的正弦。",
      axes:[axis("短波接收孔",11,5,i=>port(i)+"°"),axis("長波接收孔",11,5,i=>port(i)+"°")],
      grips:()=>[0,1].flatMap(j=>pts(11,i=>handle([j],X(i),Y(j),a=>{a[j]=i;return a;},j?red:violet,
        {tap:true,mark:false,radius:17,name:(j?"675 nm · ":"450 nm · ")+port(i)+"°"}))),
      draw(values,t){
        for(let i=0;i<=11;i++){
          const x=X(i);
          L(x,89,x,151,steel,1.8);W(x,120,port(i)+"°",ink,16);
        }
        for(const [j,r] of [a,b].entries()){
          const y=Y(j),col=j?red:violet,u=X(values[j]);
          W(240,j?215:25,nm[r.x]+" nm · m = "+order[r.x]+" → 1",col,18);
          R(20,y-18,440,36,steel,"none",7);
          for(let k=0;k<=11;k++){
            C(X(k),y,10,bg,dim,1.5);
            if(k!==values[j])C(X(k),y,3,col);
          }
          R(u-14,y-17,28,34,bg,col,4);
          C(u,y,7,col);L(u,y+(j?-15:15),u,y+(j?-34:34),col,2.6);
        }
      },
      live,
      judge([i,j]){
        const first=near(port(i),aim(a),.5),second=near(port(j),aim(b),.5),ok=first&&second;
        return verdict(ok,live([i,j]),ok?"兩色在同一級次分開。原來的重疊來自波長與級次的乘積相同。":!first?"短波要從原來較高的級次換回一級，不能把角度直接除以級次。":"長波的一級應離中央更遠。用長波那筆的原級次檢查。");
      }
    };
  });

  register("critical-angle","找出整束切換的角窗",
    "用兩種外液量到一個小於 60°、一個大於 60° 的臨界角。現在把單一方向的光擴成包含 60° 的一扇光束。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-60)*(reading(b)-60)<0);
    if(!rows)return {need:"同一束 60° 的光在一種外液時全反射，在另一種時有一部分射出。比較兩種臨界角。"};
    const [a,b]=rows.map(reading).sort((u,v)=>u-v),lo=i=>54+i/4,hi=j=>60+j/4;
    const dir=v=>(8*(v-60.5)-90)*deg,point=(r,v)=>polar(187,204,r,dir(v));
    const live=([i,j])=>lo(i)+"° ～ "+hi(j)+"° · Δθ = "+(hi(j)-lo(i))+"°";
    return {
      keys:keys(rows),
      ask:"沿兩道弧張開光扇。讓一種外液下整束全反射，另一種下每條光線都有折射進入液體。不能掠射，角寬要最大。",
      hint:"內弧控制小角端，外弧控制大角端，每格 0.25°。要整束全反射就檢查最小角，要整束都能射出就檢查最大角。",
      axes:[axis("小角端",24,24,i=>lo(i)+"°"),axis("大角端",32,0,j=>hi(j)+"°")],
      grips:()=>[rail(0,pts(24,i=>point(113,lo(i))),mint),rail(1,pts(32,j=>point(172,hi(j))),gold)],
      draw([i,j],t){
        const l=lo(i),h=hi(j);
        P([[187,204],...pts(36,(_,u)=>point(171,mix(l,h,u)))],steel,1,steel,true);
        for(let k=0;k<=10;k++)L(187,204,...point(170,mix(l,h,k/10)),dim,1.4);
        for(const [k,r] of [113,172].entries()){
          const high=k?68:60,low=k?60:54,col=k?gold:mint,v=k?h:l;
          arc(187,204,r,dir(low),dir(high),col,2);
          for(let n=low;n<=high;n+=.25)L(...point(r-((n%1)?5:11),n),...point(r,n),dim,1.4);
          L(187,204,...point(177,v),col,2.8);
          W(406,58+k*76,v+"°",col,20);
          W(406,84+k*76,"θc "+num(k?b:a)+"°",dim,17);
        }
        L(187,204,...point(177,60),ink,1.7,true);C(187,204,4,ink);
        W(178,225,"60° · ×8",ink,17);
      },
      live,
      judge([i,j]){
        const l=lo(i),h=hi(j),tight=l-.25<=a&&h+.25>=b,ok=l>a&&h<b&&tight;
        return verdict(ok,live([i,j]),ok?"光束的兩個邊都剛好留在兩個臨界角之間，換外液能讓整束一起切換。":l<=a?"小角端還不夠斜，不能讓所有光線都全反射。":h>=b?"大角端已達或超過較高的臨界角，這一側不會穿入液體。":"切換已成立，至少還有一側能多張開一格。");
      }
    };
  });

  register("refraction-slab","把兩個方向的側移補回來",
    "各量一片不同厚度的未知平行板。把第一片朝右偏光，第二片繞原光軸轉 90°，讓它向上偏光。現在要接上第三片補償板。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"還需要同一材質的另一種厚度。先看每毫米板厚帶來的側移是否一致。"};
    const delay=n=>Math.SQRT1_2*(1-Math.tan(Math.asin(Math.SQRT1_2/n)));
    const fits=c.zs.filter(n=>rows.every(r=>near(r.x*delay(n),reading(r),.00051)));
    if(fits.length!==1)return {need:"用更厚的板重測，兩筆讀值還無法共同確定材料的側移比例。"};
    const [a,b]=rows.map(reading),at=(i,j)=>[237-5.04*i,30+5.04*j];
    const factor=delay(1.5),thick=(i,j)=>Math.hypot(i,j)/4/factor;
    const turn=(i,j)=>i||j?num(180+Math.atan2(j,i)/deg,1)+"°":"—";
    const live=([i,j])=>"Δx = "+unit(-i/4,"mm")+" · Δy = "+unit(-j/4,"mm")+" · "+unit(thick(i,j),"mm")+" · "+turn(i,j);
    return {
      keys:keys(rows),
      ask:"從右上角拉出補償板的位移箭頭，讓光回到原軸。每格 0.25 mm，取最接近的格點。右圖顯示所需板厚及從正右起算的方位。",
      hint:"每片板的出射方向不變，所以側移向量可以首尾相接。補償板折射率是 1.5，厚 1 mm 約偏移 0.329 mm。",
      axes:[axis("向左補償",34,0,i=>unit(i/4,"mm")),axis("向下補償",34,0,j=>unit(j/4,"mm"))],
      grips:([i,j])=>[handle([0,1],...at(i,j),(_,[x,y],[u,v])=>[round(i+(u-x)/5.04,34),round(j+(y-v)/5.04,34)],gold)],
      draw([i,j],t){
        const [x,y]=at(i,j),w=thick(i,j)*1.75;
        for(let k=0;k<=32;k+=4){
          const [z,h]=at(k,k);
          L(z,30,z,211,steel,1.4);L(57,h,237,h,steel,1.4);
          if(k%8===0){W(z,224,-k/4,dim,16);W(31,h,-k/4,dim,16);}
        }
        L(x,y,237,y,dim,1.6,true);L(x,y,x,30,dim,1.6,true);
        L(237,30,x,y,gold,3);C(237,30,4,ink);
        W(364,25,"→ "+unit(rows[0].x,"mm")+" · ↑ "+unit(rows[1].x,"mm"),ink,16);
        const angle=Math.atan2(j,-i),mid=[335,106];
        C(...mid,50,"none",dim,2);L(282,106,388,106,steel,1.5);L(335,53,335,159,steel,1.5);
        if(i||j)A(...mid,...polar(...mid,44,angle),gold,3);
        R(430-w/2,73,w,65,steel,blue,2);
        W(334,187,turn(i,j),gold,17);W(414,212,unit(thick(i,j),"mm"),blue,17);
      },
      live,
      judge([i,j]){
        const x=a-i/4,y=b-j/4,ok=near(x,0,.125)&&near(y,0,.125);
        return verdict(ok,live([i,j])+" · |Δ| = "+unit(Math.hypot(x,y),"mm",3),ok?"兩次側移互相垂直，最後一片的位移抵消了合成向量。":!near(x,0,.125)?"先看第一片向右帶走的距離，補回相同的水平位移。":"還有垂直殘差。第二片轉了直角，板厚方向的距離不能直接當成側移。");
      }
    };
  });

  register("optical-instruments","串起兩支望遠鏡",
    "量兩支倍率不同、都對焦在無窮遠的望遠鏡。串起來使用，其中一支要從目鏡端入光。忽略遮擋，採小角近似。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)!==reading(b));
    if(!rows)return {need:"換物鏡或目鏡，留下另一個角放大率，鏡筒長度可以不同。"};
    const mag=i=>reading(rows[1-i])/reading(rows[i]);
    const phi=j=>(-131+2.1*j)*deg,theta=j=>j*.05;
    const live=([i,j])=>(i?"B ↶":"A ↶")+" · θ = "+num(theta(j))+"°";
    return {
      keys:keys(rows),
      ask:"光由左入。點鏡筒交換反裝位置，讓合成倍率仍大於一。沿放大的視角弧，預測原來相隔 0.5° 的雙星會隔多遠。",
      hint:"同一支反過來用，角放大率取倒數。兩次都會倒像，最後方向相同，視角依序乘上兩個倍率。",
      axes:[choice("反裝鏡筒",["A","B"]),axis("雙星視角",60,0,j=>num(theta(j))+"°")],
      grips:()=>[...pts(1,k=>handle([0],115,k?168:72,([,j])=>[k,j],mint,{tap:true,name:"交換鏡筒方向"})),rail(1,pts(60,j=>polar(321,181,124,phi(j))),gold)],
      draw([i,j],t){
        for(const [k,r] of rows.entries()){
          const y=k?168:72,col=k?blue:mint,reverse=i===k;
          W(115,k?215:25,(k?"B":"A")+" × "+num(reading(r),3)+(reverse?" ↶":""),col,18);
          const x=reverse?189:43,z=232-x;
          R(43,y-19,146,38,steel,dim,4);
          for(const [u,v] of [[x,26],[z,14]]){
            P(pts(24,(_,a)=>[u+5*Math.cos(tau*a),y+v*Math.sin(tau*a)]),col,1.5,bg,true);
          }
          const f=mix(x,z,r.x/(r.x+r.z));
          for(const s of [-1,1])P([[x,y+s*14],[f,y],[z,y-s*14/reading(r)]],col,1.5);
          A(15,y,35,y,ink,2.3);
        }
        arc(321,181,124,phi(0),phi(60),dim,2.4);
        for(let n=0;n<=60;n+=2)L(...polar(321,181,n%10?118:111,phi(n)),...polar(321,181,124,phi(n)),dim,1.5);
        for(const k of [0,j]){
          L(321,181,...polar(321,181,124,phi(k)),k?gold:dim,2);
          diamond(...polar(321,181,102,phi(k)),6,k?gold:ink);
        }
        W(346,212,num(theta(j))+"°",gold,20);
      },
      live,
      judge([i,j]){
        const m=mag(i),ok=m>1&&near(theta(j),.5*m,.025);
        return verdict(ok,live([i,j]),ok?"一支放大、一支反向縮小，兩次倒像後雙星仍比原本分得開。":m<=1?"放大作用被反裝鏡筒抵消了。試著交換反裝位置。":"合成倍率要用正裝那支除以反裝那支，視角還要從半度開始。");
      }
    };
  });

  register("malus-law","在兩座分光叉上分光",
    "避開 0°、45°、90°，選兩個檢偏片角度，找能同時解釋兩筆透射率的偏振方向。用它預測另一臺分光儀的讀數。",
    c=>{
    const away=r=>r.x%45!==0,fit=(v,r)=>near(100*Math.cos((v-r.x)*deg)**2,reading(r),.0051);
    const fits=(a,b)=>c.zs.filter(v=>fit(v,a)&&fit(v,b));
    const rows=duo(c,(a,b)=>away(a)&&away(b)&&fits(a,b).length===1);
    if(!rows)return {need:"只用 15°、30°、60°、75°、120°、150° 的量測，找能排除其他候選方向的兩筆。"};
    const source=fits(...rows)[0],response=v=>100*Math.cos((v-source)*deg)**2;
    const target=[response(0)-response(90),response(45)-response(135)];
    const value=i=>(i-20)*5;
    const fork=(k,i)=>{
      const axis=(k?45:0)+(i<20?90:0);
      return polar(k?353:70,158,4.4*Math.abs(i-20),-axis*deg);
    };
    const live=([i,j])=>"Δ₁ = "+value(i)+" % · Δ₂ = "+value(j)+" %";
    return {
      keys:keys(rows),
      ask:"每組從交點拉向較亮的出口，長度是兩路透射率之差。兩路等亮就停在交點。入射光為 100%，每格 5%。",
      hint:"兩片互相垂直的檢偏片分開測，結果相加恰好是 100%。先找偏振方向，再看哪個方向分到的光較多。",
      axes:[axis("水平減垂直",40,13,i=>value(i)+" %"),axis("兩個對角方向的差",40,26,i=>value(i)+" %")],
      grips:()=>pts(1,k=>rail(k,pts(40,i=>fork(k,i)),k?blue:mint)),
      draw(a,t){
        for(const [k,v] of a.entries()){
          const [x,y]=fork(k,20),z=k?354:121,col=k?blue:mint;
          const plus=50+value(v)/2,minus=100-plus;
          W(z,20,k?"45° − 135°":"0° − 90°",ink,18);
          for(const s of [-1,1]){
            const p=fork(k,20+20*s);
            L(x,y,...p,steel,8);
            for(let n=0;n<=20;n+=2)C(...fork(k,20+n*s),n%10?1.8:3,dim);
            const q=k?polar(...p,29,s===1?-pi/4:-3*pi/4):s===1?[p[0]+30,p[1]]:[p[0],p[1]-25];
            W(...q,((k?45:0)+(s<0?90:0))+"°",s<0?violet:col,17);
          }
          diamond(x,y,6,ink);
          L(x,y,...fork(k,v),v<20?violet:col,4);
          L(z-89,191,z+89,191,violet,8);
          L(z-89,191,z-89+1.78*plus,191,col,8);
          L(z,183,z,199,ink,2);
          W(z,218,num(plus,1)+" − "+num(minus,1)+" %",ink,17);
        }
      },
      live,
      judge(a){
        const good=a.map((v,k)=>near(value(v),target[k],2.5));
        return verdict(good.every(Boolean),live(a),good.every(Boolean)?"同一偏振方向能解釋原來兩筆亮度，也能預測兩組互相垂直的分光結果。":!good[0]?"先求偏振軸與水平的夾角。取餘弦平方後，還要扣掉另一支的光。":"水平分量對了。把檢偏片一起轉 45°，看哪一支變亮。");
      }
    };
  });

  register("thin-film","把兩張斜膜貼平",
    "先找厚度不同、反光一樣亮的兩片。把它們的厚度當成圓形薄膜左、右兩端的厚度，中間等速增厚。再貼一片同材質、同斜率的膜。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===reading(b));
    if(!rows)return {need:"比較最亮厚度兩側的紀錄，找一對反射讀值相同的厚度。"};
    const [a,b]=rows.map(r=>r.x).sort((a,b)=>a-b),m=(a+b)/2,s=(b-a)/2;
    const center=j=>80+10*j,phi=i=>i*pi/12,point=(i,j)=>polar(126,117,39+5.7*j,-phi(i));
    const spread=i=>s*Math.hypot(1+Math.cos(phi(i)),Math.sin(phi(i)));
    const live=([i,j])=>15*i+"° · "+unit(center(j),"nm")+" · Σ "+unit(m+center(j)-spread(i),"nm",1)+" … "+unit(m+center(j)+spread(i),"nm",1);
    return {
      keys:keys(rows),
      ask:"轉箭頭決定第二片變厚的方向，拉長決定它的中央厚度。兩片密合、中間無反射。讓整片厚度均勻，540 nm 正入射的反光同時消失。",
      hint:"第一片向右變厚。兩片的斜率要互相抵消，中央的總厚度也要讓膜內往返光程是整個波長。",
      axes:[axis("第二片增厚方向",23,4,i=>15*i+"°"),axis("第二片中央厚度",10,7,i=>unit(center(i),"nm"))],
      grips:([i,j])=>[handle([0,1],...point(i,j),(_,[x,y],[u,v])=>{
        const [a,b]=point(i,j),dx=a-126+x-u,dy=117-b-y+v;
        return [(24+Math.round(Math.atan2(dy,dx)*12/pi))%24,round((Math.hypot(dx,dy)-39)/5.7,10)];
      },gold)],
      draw([i,j],t){
        const c=center(j),dx=1+Math.cos(phi(i)),dy=Math.sin(phi(i)),angle=Math.atan2(-dy,dx);
        C(126,117,96,steel,dim,2);
        for(let n=-20;n<=20;n++){
          const z=4.5*n,h=Math.sqrt(90**2-z*z),d=m+c+spread(i)*z/90;
          const bright=Math.sin(pi*d/200)**2;
          const edge=y=>[126+z*Math.cos(angle)-y*Math.sin(angle),117+z*Math.sin(angle)+y*Math.cos(angle)];
          L(...edge(-h),...edge(h),"rgba(76,245,147,"+num(bright,3)+")",4.4);
        }
        C(126,117,39,"none",dim,1.4);
        A(126,117,210,117,ink,2.5);L(126,117,...point(i,j),gold,4);
        W(348,27,15*i+"° · "+unit(c,"nm"),gold,18);
        const x=271,z=430,h=v=>183-.33*v;
        P([[x,183],[x,h(a)],[z,h(b)],[z,183]],blue,2,steel,true);
        P([[x,h(a)],[x,h(a+c-s*Math.cos(phi(i)))],[z,h(b+c+s*Math.cos(phi(i)))],[z,h(b)]],gold,2,"none",true);
        W(x,209,unit(a,"nm"),blue,17);W(z,209,unit(b,"nm"),blue,17);
      },
      live,
      judge([i,j]){
        const flat=spread(i)<.001,ok=flat&&near((m+center(j))*2*1.35,540,.001);
        return verdict(ok,live([i,j]),ok?"兩片增厚方向相反，總厚度處處相等。往返一波長後，反射翻相讓兩束光相消。":!flat?"還有一個方向厚度在變。看圓片上的亮帶，讓兩片的斜率相消。":"已經一樣厚，再調中央厚度，檢查兩個外表面間的往返光程。");
      }
    };
  });

  register("fizeau-light-speed","一束對齒，一束對縫",
    "量到齒輪轉過不到和超過半齒距各一次。把光分兩路，兩路都從縫心出發，第一面鏡仍在 8633 m。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-.5)*(reading(b)-.5)<0);
    if(!rows)return {need:"至少需要一筆小於 0.5 和一筆大於 0.5 的齒距讀值。"};
    const rate=rows.reduce((s,r)=>s+reading(r)/r.x,0)/2;
    const speed=i=>8+i*.1,d=j=>14000+100*j,u=i=>rate*speed(i),v=(i,j)=>u(i)*d(j)/8633;
    const phi=i=>pi*(.68+1.64*i/80),pos=j=>[221+3.8*j,183-1.65*j];
    const live=([i,j])=>unit(speed(i),"rev/s")+" · "+unit(d(j),"m");
    return {
      keys:keys(rows),
      ask:"轉動調速輪，讓第一路最接近首次正對齒心。保持這個速度，拖副鏡，讓第二路最接近首次回到下一個縫心。",
      hint:"一條路的齒距數正比於轉速和鏡距的乘積。齒邊不等於齒心，通過縫隙也不一定正對縫心。",
      axes:[axis("兩路共用轉速",80,6,i=>unit(speed(i),"rev/s")),axis("副鏡距離",60,9,j=>unit(d(j),"m"))],
      grips:()=>[rail(0,pts(80,i=>polar(110,114,87,phi(i))),mint),rail(1,pts(60,pos),gold)],
      draw([i,j],t){
        C(110,114,68,steel,dim,1.6);
        arc(110,114,87,phi(0),phi(80),dim,2);
        for(let k=0;k<40;k++)L(...polar(110,114,68,k*pi/20),...polar(110,114,76,k*pi/20),dim,3);
        L(...polar(110,114,52,phi(i)),...polar(110,114,87,phi(i)),mint,3);
        W(110,114,unit(speed(i),"rev/s"),mint,18);
        for(const [k,z] of [u(i),v(i,j)].entries()){
          const y=20+29*k,x=236+139*z*t,col=k?gold:mint;
          R(230,y,227,21,bg,steel,3);
          for(const p of [.25,1.25])R(236+p*139,y,Math.min(69.5,221-p*139),21,steel,"none",0);
          for(const p of [0,.5,1])L(236+p*139,y-3,236+p*139,y+25,dim,1.3,true);
          C(x,y+10,5,col);
        }
        P(pts(60,pos),steel,6);
        const [x,y]=pos(j);
        L(x-6,y-13,x+6,y+13,ink,3);
        W(349,188,unit(d(j),"m"),gold,18);W(331,216,"1 · 8633 m",mint,17);
      },
      live,
      judge([i,j]){
        const tooth=near(u(i),.5,.05*rate),slot=near(v(i,j),1,u(i)*50/8633);
        return verdict(tooth&&slot,live([i,j])+" · "+num(u(i),4)+" / "+num(v(i,j),4),tooth&&slot?"兩路共用一個速度。第二路光在外面跑得更久，齒輪已接近轉過一整齒距。":!tooth?"先讓第一路的回光對到齒心，檢查它離半齒距還差多遠。":"轉速正確，還要讓第二路的往返時間剛好跨過一個齒距。");
      }
    };
  });

  register("shadow-pinhole","把兩張倒像接起來",
    "物距保持不動，量兩種屏距。第一張底片的箭尾正對原針孔，第二張只平移針孔，兩張底片的原點相同。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x);
    if(!rows)return {need:"把箭頭放回同一個物距，改變底片與孔的距離再量。"};
    const [h,k]=rows.map(reading),m=1+k/12,d=c.target;
    const X=i=>36+4.3*i,Y=j=>32+4.3*j,at=i=>i/4;
    const live=([i,j])=>"↔ "+unit(at(i),"cm")+" · ↕ "+unit(-at(j),"cm");
    return {
      keys:keys(rows),
      ask:"移動左圖的小孔，讓第二張的箭尾和第一張的箭尖同高，並向右錯開 "+unit(d,"cm")+"。"+"每軸選最近的 0.25 cm 刻度。",
      hint:"孔移動時，一部分是直接平移，另一部分來自箭頭相對孔的反向位移。像移動的倍率是 1 加上第二張像高除以 12 cm。",
      axes:[axis("針孔右移",38,0,i=>unit(at(i),"cm")),axis("針孔下移",40,0,j=>unit(at(j),"cm"))],
      grips:()=>[pad(0,1,pts(38,i=>pts(40,j=>[X(i),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        R(30,26,177,184,steel,dim,3);
        for(let k=0;k<=40;k+=4){
          if(k<=38)L(X(k),32,X(k),204,dim,1.1,true);
          L(36,Y(k),199,Y(k),dim,1.1,true);
        }
        C(36,32,4,ink);C(X(i),Y(j),8,bg,gold,1.5);
        const px=Math.min(12,175/(m*10+k)),x=266,y=37,z=x+px*m*at(i),v=y+px*m*at(j);
        L(x,y,x+px*9.5*m,y,dim,1.4,true);
        L(x,y+h*px,x+d*px,y+h*px,mint,1.7,true);
        diamond(x+d*px,y+h*px,5,ink);
        for(const [a,b,u,col] of [[x,y,h,mint],[z,v,k,gold]]){
          C(a,b,3,col);
          const e=b+u*px,r=Math.min(6,u*px/2);
          L(a,b,a,e,col,3);P([[a-r,e-r],[a,e],[a+r,e-r]],col,2.7);
        }
        W(360,18,"Δx = "+unit(d,"cm"),ink,17);
        W(117,225,unit(rows[1].z,"cm"),gold,17);
      },
      live,
      judge([i,j]){
        const right=near(at(i)*m,d,m/8),down=near(at(j)*m,h,m/8),ok=right&&down;
        return verdict(ok,live([i,j])+" · Δx = "+unit(m*at(i),"cm")+" · Δy = "+unit(h-m*at(j),"cm"),ok?"孔向下移，倒像也向下移，而且比針孔走得遠。兩張底片的接縫已最接近。":!down?"垂直方向要接到第一張箭尖。倒像的箭尖在原點下方。":"高度已對。水平移動也會放大，針孔不必走完整段錯位。");
      }
    };
  });

  register("rgb-color-mixing","六段曝光調亮度",
    "為相機準備兩種色光。一種量到的灰階亮度高於 20%，另一種低於它。用這兩種色光輪流照射，曝光後能與 20% 灰一樣亮嗎？",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-20)*(reading(b)-20)<0);
    if(!rows)return {need:"要一高一低兩筆，剛好是 20% 的灰色不算。"};
    const [a,b]=rows.slice().sort((r,s)=>reading(s)-reading(r));
    const rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]],u=rgb[a.x],v=rgb[b.x];
    // Sum linear exposure first. Encode sRGB only for the screen.
    const color=values=>"rgb("+values.map(z=>Math.round(255*(z<=.31308?.1292*z:1.055*(z/100)**(1/2.4)-.055))).join(",")+")";
    const spans=[32,16,8,4,2,1],X=k=>55+74*k;
    const used=val=>spans.reduce((s,d,k)=>s+d*val[k],0),lum=n=>mix(reading(b),reading(a),n/63);
    const live=val=>"A "+used(val)+" / 63 · B "+(63-used(val))+" / 63";
    const names=spans.map(n=>n+" 格曝光");
    return {
      keys:keys(rows),
      ask:"點六個快門切換 A、B，數字是各段持續幾格。讓 63 格長曝光的平均亮度最接近 20%。",
      hint:"每種色光的實測亮度乘上它亮的格數，兩色相加再除以 63。顏色和灰階亮度是兩回事。",
      axes:names.map((name,k)=>choice(name,["B","A"],1-k%2)),
      grips:()=>spans.map((_,k)=>handle([k],X(k),76,a=>{a[k]=1-a[k];return a;},gold,{tap:true,mark:false,radius:34,name:names[k]})),
      draw(val,t){
        for(const [k,r] of [a,b].entries()){
          const x=42+229*k;
          R(x,13,36,25,color(rgb[r.x]),ink,2);
          W(x+105,26,(k?"B · ":"A · ")+unit(reading(r),"%"),ink,18);
        }
        let start=0;
        const n=used(val);
        for(const [k,d] of spans.entries()){
          const x=X(k),c=val[k]?color(u):color(v),tone=val[k]?gold:dim;
          R(x-29,52,58,60,steel,tone,7);
          R(x-23,58,46,23,c,ink,3);
          W(x,97,d+(val[k]?" A":" B"),ink,17);
          R(35+6.5*start,124,6.5*d,21,c,dim,1);
          start+=d;
        }
        L(35+409.5*t,121,35+409.5*t,149,ink,2.7);
        const y=lum(n),blend=u.map((q,k)=>mix(v[k],q,n/63));
        for(const [j,values] of [blend,[y,y,y],[20,20,20]].entries()){
          const x=94+146*j;
          R(x-58,158,116,43,color(values),dim,3);
          W(x,218,["RGB","Y","20 %"][j],ink,17);
        }
      },
      live,
      judge(val){
        const n=used(val),y=lum(n),ok=near(y,20,(reading(a)-reading(b))/126);
        return verdict(ok,live(val)+" · Y = "+num(y,3)+" %",ok?"這兩色的曝光時間比最接近目標亮度。相同亮度可以有不同顏色。":y>20?"曝光偏亮，縮短 A 占用的時間。用短窗補回長窗多扣的時間。":"曝光偏暗，A 的時間不夠。先用長窗，再用短窗微調。");
      }
    };
  });

  register("fiber-optics","中繼器放在哪一段",
    "換兩段直光纖，找出共同的機房損失。現在機房之後有一條 50 km 長線，只能加一臺把發射功率恢復到原值的中繼器。",
    c=>{
    const rows=duo(c);
    if(!rows)return {need:"另換一個長度，分別扣掉每公里 0.2 dB 的直線損失。"};
    const fits=c.zs.filter(n=>rows.every(r=>near(100*10**(-(.2*r.x+1.5*n)/10),reading(r),.0051)));
    if(fits.length!==1)return {need:"兩筆比例還不能同時確定固定損失。比較不同長度是否留下一樣的急彎數。"};
    // The mountain pass is a route drawing; each bend here is gradual.
    const a=i=>1.5*fits[0]+i*.1,b=i=>10-i*.1,worst=i=>Math.max(a(i),b(i));
    const knots=[[39,62],[151,146],[243,77],[329,141.5],[441,57.5]];
    const path=pts(100,(i,t)=>{
      const dist=t*502.5;
      let s=dist;
      for(let k=0;k<4;k++){
        const [x,y]=knots[k],[u,v]=knots[k+1],len=Math.hypot(u-x,v-y);
        if(s<=len||k===3)return [mix(x,u,s/len),mix(y,v,s/len)];
        s-=len;
      }
    });
    const live=([i])=>"A "+unit(i/2,"km")+" · B "+unit(50-i/2,"km");
    return {
      keys:keys(rows),
      ask:"沿光纜安放中繼器，每格 0.5 km。讓中繼站與終點接收率較低的那一端盡量高。只有機房有急彎。",
      hint:"前段要多算一次機房的固定損失，後段從滿功率重新出發。把前後兩段的損失都換成 dB 再比較。",
      axes:[axis("出機房後的線長",100,86,i=>unit(i/2,"km"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        P(knots,steel,13);
        if(i>0)P(path.slice(0,i+1),mint,4.5);
        if(i<100)P(path.slice(i),blue,4.5);
        for(let k=0;k<=100;k+=5)C(...path[k],k%10===0?4:2.4,ink);
        const [x,y]=path[i];R(x-12,y-12,24,24,bg,gold,4);
        W(44,24,"? dB",mint,18);W(422,24,"50 km",blue,17);
        W(132,206,"A · "+unit(i/2,"km"),mint,19);
        W(343,206,"B · "+unit(50-i/2,"km"),blue,19);
        L(43,175,437,175,blue,5);L(43,175,43+3.94*i,175,mint,5);
        diamond(43+3.94*i,175,5,gold);
      },
      live,
      judge([i]){
        const ok=(i===0||worst(i)<=worst(i-1)+1e-8)&&(i===100||worst(i)<=worst(i+1)+1e-8);
        return verdict(ok,live([i])+" · "+num(100*10**(-a(i)/10))+" % / "+num(100*10**(-b(i)/10))+" %",ok?"較弱的一端已收到最多的光。兩段直線不一定要一樣長，機房也會消耗功率。":a(i)>b(i)?"中繼站收到的光比較弱，先縮短機房到中繼器這段。":"終點比較弱，把中繼器往終點移一點。");
      }
    };
  });

  register("human-eye","同樣模糊，焦點在哪一邊",
    "兩個模型眼看同一本書。各量一筆非零離焦距離，一個焦點落在視網膜前，一個落在後方。把兩個像點接到同一片斜放的感光板。",
    c=>{
    const rows=duo(c,(a,b)=>(a.x-19.2)*(b.x-19.2)<0);
    if(!rows)return {need:"一筆比準焦時的焦距短，一筆比較長。先觀察鏡片會聚較強時，光線在哪裡相交。"};
    const signed=r=>Math.sign(r.x-19.2)*reading(r),[a,b]=rows.map(signed);
    const shift=i=>(i-20)/20,delta=j=>(j-34)/10,plane=(i,j,k)=>shift(i)+(k?1:-1)*delta(j)/2;
    const mid=i=>240+78*shift(i);
    const grip=(i,j)=>[mid(i)+39*delta(j),183];
    const live=([i,j])=>"A "+unit(plane(i,j,0),"mm",3)+" · B "+unit(plane(i,j,1),"mm",3);
    return {
      keys:keys(rows),
      ask:"光從左來，右邊為正。每排的兩顆菱形只標出可能的兩側。拖白色中點平移整片，拖下端繞中點轉動。讓兩個交點都對上實測的有號離焦距離，容許 0.05 mm。",
      hint:"薄透鏡會聚越強，像距越短。離焦表只量到距離的大小，先算視網膜恰好清晰的焦距，再判讀偏向。",
      axes:[axis("感光板中點",40,20,i=>unit(shift(i),"mm")),axis("下端減上端",68,26,j=>unit(delta(j),"mm"))],
      grips:([i])=>[rail(0,line(40,mid(0),121,mid(40),121),ink),rail(1,pts(68,j=>grip(i,j)),gold)],
      draw([i,j],t){
        L(240,36,240,208,dim,2,true);
        for(const [k,r] of rows.entries()){
          const y=k?183:59,col=k?blue:mint;
          L(17,y,462,y,steel,1.6);
          const w=5+2*(21-r.x),u=78*reading(r);
          P(pts(32,(_,v)=>[36+w*Math.sin(tau*v),y+23*Math.cos(tau*v)]),col,2,steel,true);
          for(const s of [-1,1]){
            L(12,y+15*s,36,y+16*s,col,1.7);
            L(36,y+16*s,67,y+12*s,col,1.7);
            L(240,y+s*14,240+s*u,y+s*14,col,1.5,true);
            diamond(240+s*u,y,5,col);
          }
          W(114,k?221:19,(k?"B":"A")+" · f = "+unit(r.x,"mm"),col,17);
          W(365,k?221:19,"±"+unit(reading(r),"mm",4),col,17);
        }
        const x=mid(i),u=x-39*delta(j),v=x+39*delta(j);
        L(u,59,v,183,gold,3.2);mark(u,59,gold,4);mark(x,121,ink,6);
        W(240,19,"0",dim,17);
      },
      live,
      judge([i,j]){
        const one=near(a,plane(i,j,0),.05),two=near(b,plane(i,j,1),.05);
        return verdict(one&&two,live([i,j]),one&&two?"前後兩側的離焦量不能只看大小。感光板要傾斜才能同時通過兩個像點。":Math.sign(delta(j))!==Math.sign(b-a)?"板的斜向顛倒了。焦距較短的那一眼應先會聚。":"先用中點對準兩個有號距離的平均，再微調兩端的差。");
      }
    };
  });

  register("camera-exposure","讓兩張拖影都短",
    "找曝光量相同但快門時間不同的兩張照片。第一張要看清水滴，第二張要看清靜止背景，兩張共用同一個跟拍速度。",c=>{
    const time=[2,8,16,4,4,8];
    const rows=duo(c,(a,b)=>reading(a)===reading(b)&&time[a.x]!==time[b.x]);
    if(!rows)return {need:"比較時間和光圈。快門延長四倍時，哪個光圈數能讓曝光量保持不變？"};
    const [a,b]=rows.map(r=>time[r.x]),speed=i=>.5+i/4,angle=j=>pi*j/6;
    const uv=(i,j)=>polar(0,0,speed(i),angle(j)),flow=polar(0,0,5,pi/6);
    const streak=(i,j)=>{const [x,y]=uv(i,j);return [a*Math.hypot(x-flow[0],y-flow[1]),b*speed(i)];};
    const point=(i,j)=>polar(125,120,20*speed(i),angle(j));
    const live=([i,j])=>unit(speed(i),"px/ms")+" · "+30*j+"°";
    return {
      keys:keys(rows),
      ask:"水滴向右下 30° 以 5 px/ms 移動。拖金點畫跟拍速度，角度從正右順時針算。讓第一張水滴和第二張背景中較長的拖影最短。",
      hint:"水滴相對速度要減去跟拍速度，背景卻會反方向動。每一道拖影長度等於相對速率乘上該張的快門時間。",
      axes:[axis("跟拍速率",18,0,i=>unit(speed(i),"px/ms")),axis("跟拍方向",11,9,j=>30*j+"°")],
      grips:([i,j])=>[handle([0,1],...point(i,j),(_,[x,y],[u,v])=>{
        const [gx,gy]=point(i,j),dx=x-u+gx-125,dy=y-v+gy-120;
        return [round((Math.hypot(dx,dy)-10)/5,18),(12+Math.round(Math.atan2(dy,dx)*6/pi))%12];
      },gold)],
      draw([i,j],t){
        for(let n=20;n<=100;n+=20)C(125,120,n,"none",steel,1.8);
        for(let k=0;k<12;k++)L(125,120,...point(18,k),dim,1,true);
        A(125,120,...point(18,1),mint,3.4);L(125,120,...point(i,j),gold,3);
        const dist=streak(i,j),z=145/Math.max(5,dist[0],dist[1]);
        for(const [k,ms] of [a,b].entries()){
          const h=27+k*106,col=k?blue:mint,w=z*dist[k]*t;
          W(354,h,(k?"B · ":"A · ")+unit(ms,"ms"),col,18);
          R(264,h+20,182,31,steel,"none",4);
          L(281,h+35,281+w,h+35,col,6);
          C(281+w,h+35,6,ink);W(353,h+74,unit(dist[k],"px"),ink,17);
        }
      },
      live,
      judge([i,j]){
        const [p,q]=streak(i,j),ok=near(Math.max(p,q),5*a*b/(a+b),1e-8);
        return verdict(ok,live([i,j])+" · "+unit(p,"px")+" / "+unit(q,"px"),ok?"兩道拖影一樣長，再偏向追其中一張，另一張就會更模糊。":j!==1?"跟拍方向和水滴不同，還會留下橫向的相對運動。":p>q?"第一張水滴拖得較長，需要跟得更快。":"第二張背景拖得較長，跟拍速度要降低。");
      }
    };
  });

  register("lens-combination","第二組鏡要放哪一側",
    "把兩筆實測的貼合鏡組各看成一片薄透鏡，拉開後出射的屈光度會改變。找一對都不為零、能在 3～45 cm 內調到目標的鏡組。",
    c=>{
    const gap=(a,b)=>100*(a+b-c.target)/(a*b);
    const rows=duo(c,(a,b)=>{
      const p=reading(a),q=reading(b),d=gap(p,q);
      return p!==0&&q!==0&&p!==q&&d>=3&&d<=45&&Math.min(p,q)*Math.round(d)<100;
    });
    if(!rows)return {need:"試著量一組會聚、一組發散。緊貼時兩個度數和要低於目標，分開 45 cm 後要高於目標。"};
    const [a,b]=rows.map(reading),ideal=gap(a,b);
    const d=i=>Math.abs(i-45),power=i=>a+b-d(i)*a*b/100,before=i=>i<45?a:b;
    const label=i=>i===45?"暫放鏡架":(i<45?"A → B ":"B → A ")+unit(d(i),"cm");
    const live=([i])=>i===45?label(i):label(i)+" · "+unit(power(i),"D",3);
    const loc=i=>i===45?[240,50]:[240+4.2*(i-45),117];
    return {
      keys:keys(rows),
      ask:"把 A 鏡放到 B 左邊或右邊。用最接近的整公分鏡距，使平行入射的總屈光度接近 "+unit(c.target,"D")+"。"+"上方入射的光在第二組之前不能穿過光軸。",
      hint:"光先過第一組，抵達第二組的高度變成原來的 1 − dP₁ 倍，d 用公尺。總屈光度是 P₁ + P₂ − dP₁P₂，順序會改變中間光高。",
      axes:[axis("A 鏡移到 B 的哪一側",90,45,label)],
      grips:()=>[rail(0,pts(90,loc),gold)],
      draw([i],t){
        const [x,y]=loc(i),first=Math.min(x,240),last=Math.max(x,240);
        const h=i===45?1:1-d(i)*before(i)/100,v=i===45?b:power(i),z=last+Math.min(108,456-last);
        const h2=h-v*(z-last)/420,step=53/Math.max(1,Math.abs(h),Math.abs(h2));
        L(20,117,460,117,dim,1.5,true);
        for(const [a0,b0,col,p] of [[240,117,mint,b],[x,y,gold,a]]){
          P(pts(40,(_,u)=>{
            const s=Math.sin(tau*u),w=5*Math.cos(tau*u);
            return [a0+w*(p>0?1:.55+2.6*s*s),b0+(i===45?23:60)*s];
          }),col,2,steel,true);
        }
        for(const s of [-1,1]){
          P([[24,117+s*step],[first,117+s*step],[last,117+s*step*h],[z,117+s*step*h2]],s>0?dim:ink,2);
        }
        W(99,25,"A · "+unit(a,"D"),gold,18);W(384,25,"B · "+unit(b,"D"),mint,18);
        scale(51,189,429,189,90,5,5);
        W(240,217,label(i),ink,18);
      },
      live,
      judge([i]){
        const right=d(i)>=3&&near(d(i),ideal,.5),clear=1-d(i)*before(i)/100>1e-8;
        return verdict(clear&&right,live([i]),i===45?"請先讓光通過兩組鏡片。":!right?"距離還能更合適。空氣間隙的作用要乘兩個度數，注意正負號。":!clear?"總度數接近了，但光先穿過光軸。把活動鏡換到另一側試試。":"兩組鏡的順序滿足了光高限制，鏡距也補足了總度數。");
      }
    };
  });

  register("photometry-inverse-square","讓兩盞燈一起最亮",
    "量兩筆上移高度都大於零的燈。第一盞保留在上方，第二盞繞展板中心轉到右側，兩盞燈仍照著中心。",c=>{
    const rows=duo(c,(a,b)=>a.x>0&&b.x>0&&a.x!==b.x);
    if(!rows)return {need:"兩盞都不能在正前方。各選不同的移動高度，記下原展板上的照度。"};
    const [a,b]=rows.map(reading),[v,u]=rows.map(r=>Math.tan(r.ys[1]*deg));
    const parts=(i,j)=>{
      const scale=Math.hypot(1,i/20,j/20);
      return [a*(1+j*v/20)/scale,b*(1+i*u/20)/scale];
    };
    const value=(i,j)=>{const [x,y]=parts(i,j);return x+y;};
    const max=Math.max(...pts(30,i=>Math.max(...pts(30,j=>value(i,j)))));
    const X=i=>49+5.45*i,Y=j=>194-5.45*j;
    const live=([i,j])=>"n = ("+num(i/20)+", "+num(j/20)+", 1) · "+unit(value(i,j),"lx");
    return {
      keys:keys(rows),
      ask:"拖金點改展板正面的法線，找兩燈合照時中心最亮的方向。方向格的前方距離固定為 1，橫向朝右、縱向朝上。",
      hint:"距離不變，照度隨法線夾角的餘弦變化。先看哪盞燈單獨照時貢獻較大，再決定法線該偏向哪一邊。",
      axes:[axis("法線向右分量",30,30,i=>num(i/20)),axis("法線向上分量",30,30,j=>num(j/20))],
      grips:()=>[pad(0,1,pts(30,i=>pts(30,j=>[X(i),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        for(let k=0;k<=30;k+=5){
          L(X(0),Y(k),X(30),Y(k),steel,1.5);L(X(k),Y(0),X(k),Y(30),steel,1.5);
        }
        const n=Math.hypot(i,j),l=Math.hypot(20,n);
        P(pts(48,(_,k)=>{
          const x=Math.cos(tau*k),y=Math.sin(tau*k),z=n?(i*x+j*y)/n**2*(1-20/l):0;
          return [351+51*(x-z*i),79-51*(y-z*j)];
        }),dim,1.8,steel,true);
        for(const [k,f] of parts(i,j).entries()){
          const col=k?blue:mint,x=X(k?20*u:0),y=Y(k?0:20*v);
          L(X(0),Y(0),x,y,col,2.5);mark(x,y,col,6);
          W(358,164+k*34,(k?"B · ":"A · ")+unit(f,"lx"),col,18);
        }
        L(X(0),Y(0),X(i),Y(j),gold,3.5);L(351,79,351+64*i/l,79-64*j/l,gold,3.5);
        W(26,109,"A",mint,18);W(136,219,"B",blue,18);
      },
      live,
      judge([i,j]){
        const s=value(i,j),ok=near(s,max,1e-7);
        return verdict(ok,live([i,j]),ok?"兩燈的餘弦投影加總已最大，法線不一定平分兩個方位。":s<value(i,Math.min(j+1,30))?"朝上的分量還能增加，讓上方那盞燈更接近正入射。":s<value(i,Math.max(j-1,0))?"法線過於向上，右側燈的投影損失偏大。":"上下方向已接近，比較右移一格和左移一格的總照度。");
      }
    };
  });

  register("prism-spectrometer","切出最大轉向",
    "量同批兩片稜鏡的最小偏向角。用相同玻璃做一個等腰轉向稜鏡，光垂直入射左腰，經底面反射後由右腰垂直射出。",
    c=>{
    const rows=duo(c);
    if(!rows)return {need:"換頂角，再找一次對稱光路的最小偏向角。"};
    const fits=c.zs.filter(n=>rows.every(r=>near(Math.asin(n*Math.sin(r.x*deg/2))*2/deg-r.x,reading(r),.0051)));
    if(fits.length!==1)return {need:"這兩個偏向角還不能確定同一折射率，換更大的頂角再測。"};
    const crit=Math.asin(1/fits[0])/deg,angle=i=>20+2*i,point=i=>polar(206,26,176,angle(i)*deg);
    const live=([i])=>"α = "+angle(i)+"° · Δθ = "+(180-2*angle(i))+"°";
    return {
      keys:keys(rows),
      ask:"拖右下頂點改變兩個底角。底面外是空氣，必須全反射，不能只掠射。在能用的刻度裡讓光轉向最多。",
      hint:"用兩筆最小偏向角求同一個折射率。底面的內入射角正好等於底角，轉向是 180° 減去兩倍底角。",
      axes:[axis("底角",25,22,i=>angle(i)+"°")],
      grips:()=>[rail(0,pts(25,point),gold)],
      draw([i],t){
        const w=angle(i)*deg,[x,y]=point(i),p=(y-26)*Math.cos(w),s=Math.sin(w),u=Math.cos(w);
        P([[206,26],[x,y],[412-x,y]],blue,2,steel,true);
        P(pts(25,point),dim,1.5);L(206,y,206,y-42,dim,2,true);
        for(const d of [-1,1]){
          const r=p+Math.min(39,(y-p*u-11)/u),a=206+d*s*r,b=y-u*r;
          L(206,y,a,b,d<0?mint:gold,2.8);mark(206+d*s*p,y-u*p,d<0?mint:gold,4);
        }
        arc(206,y,27,-pi/2,-pi/2+w,ink,1.8);
        W(412,28,"α "+angle(i)+"°",gold,19);
        W(206,218,"Δθ = "+(180-2*angle(i))+"°",ink,19);
      },
      live,
      judge([i]){
        const ok=angle(i)>crit&&angle(i)-2<=crit;
        return verdict(ok,live([i]),ok?"兩筆紀錄支持同一種玻璃。底角剛好跨過臨界角，再縮小一格就會漏光。":angle(i)<=crit?"底面的入射角還沒超過臨界角，仍不能全反射。":"已能全反射，還能縮小底角，讓光轉得更多。");
      }
    };
  });

  register("fresnel-diffraction","把整孔改成光環",
    "量兩個不同屏距的菲涅耳數。遠屏保留整孔。近屏從孔心向外遮去若干等面積環帶，讓兩屏中心的最大相位差盡量相同。",c=>{
    const rows=duo(c);if(!rows)return {need:"再換一個距離，比較兩次孔緣和孔心到屏幕中央的路程差。"};
    const [nearRow,farRow]=rows.slice().sort((p,q)=>p.x-q.x),a=reading(nearRow),b=reading(farRow);
    const delta=i=>a*(1-i/60),radius=i=>.5*Math.sqrt(i/60),tip=i=>polar(352,155,96,pi*(1+i/60));
    const live=([i])=>"r = "+unit(radius(i),"mm",3)+" · Δφ ≈ "+num(delta(i),4)+"π";
    return {
      keys:keys(rows),
      ask:"轉動右側遮光盤，每格蓋住內側一圈。近屏共分 60 圈，取最接近的一格。",
      hint:"用近軸近似，整孔的最大相位差是 πN。相位隨半徑平方增加，因此每去掉一個等面積環帶，都少同樣多的相位差。",
      axes:[axis("遮住內圈數",59,0,i=>i+" / 60")],
      grips:()=>[rail(0,pts(59,tip),gold)],
      draw([i],t){
        C(124,116,98,mint,blue,1.8);
        for(let k=5;k<60;k+=5)C(124,116,98*Math.sqrt(k/60),"none",steel,1.5);
        C(124,116,196*radius(i),bg,gold,1.8);
        C(124,116,3,ink);
        L(124,116,124+196*radius(i),116,gold,2);
        W(353,23,unit(nearRow.x,"m")+" · N = "+num(a,4),mint,18);
        arc(352,155,96,pi,tau,steel,7,60);
        arc(352,155,96,pi*(1+i/60),tau,mint,5,60);
        for(let k=0;k<=60;k+=2)L(...tip(k),...polar(352,155,k%10?91:84,pi*(1+k/60)),ink,1.7);
        L(352,155,...tip(i),gold,3);C(352,155,4,gold);
        W(353,180,i+" / 60",gold,19);
        W(353,214,unit(farRow.x,"m")+" · N = "+num(b,4),blue,18);
        L(258,198,448,198,blue,2.4);
      },
      live,
      judge([i]){
        const ok=near(delta(i),b,a/120);
        return verdict(ok,live([i]),ok?"最大相位差最接近，環孔和實心孔的完整繞射圖樣仍會不同。":delta(i)>b?"近屏保留的光程差過大，再遮掉一些內圈。":"環孔太窄，露出更多面積才能增大可用的相位差。");
      }
    };
  });

  register("lens-focal-measurement","焦點在轉彎處",
    "由清晰像量出兩片透鏡的焦距，照量測順序串起來。光從左側平行射入，在 45° 小鏡轉向上方，經第二片平行射出。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"再取另一片鏡的焦距。兩片都將使用，各自的物距與像距不要混用。"};
    const [a,b]=rows.map(reading),dist=i=>5+i/2,X=i=>68+8*dist(i),Y=j=>45+8*dist(j);
    const live=([i,j])=>"A ↔ "+unit(dist(i),"cm")+" · B ↕ "+unit(dist(j),"cm");
    return {
      keys:keys(rows),
      ask:"拖折鏡，同時改兩段鏡距。讓光在折鏡中心交會，離開上方透鏡後兩束重新平行。",
      hint:"先看第一片的後焦點到哪裡，再沿轉彎後的方向量第二片到同一焦點的距離。",
      axes:[axis("左側鏡距",32,0,i=>unit(dist(i),"cm")),axis("上方鏡距",32,0,j=>unit(dist(j),"cm"))],
      grips:()=>[pad(0,1,pts(32,i=>pts(32,j=>[X(i),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        const x=X(i),y=Y(j),u=x-68,v=y-45;
        L(23,y,x,y,dim,1.5,true);L(x,y,x,14,dim,1.5,true);
        P(pts(36,(_,z)=>[68+4*Math.cos(tau*z),y+18*Math.sin(tau*z)]),mint,2,steel,true);
        P(pts(36,(_,z)=>[x+29*Math.sin(tau*z),45+4*Math.cos(tau*z)]),blue,2,steel,true);
        L(x-16,y+16,x+16,y-16,ink,3.5);
        for(const h of [-8,8]){
          const d=(u-h)/(1-h/(8*a)),z=h*(1-(u+v)/(8*a)),s=-h/(8*a)-z/(8*b);
          P([[20,y+h],[68,y+h],[68+d,y+u-d],[x-z,45],[x-z-30*s,15]],h<0?gold:mint,2.4);
        }
        for(const [k,r] of rows.entries()){
          const h=59+93*k,col=k?blue:mint;
          W(381,h,(k?"B":"A")+" · f = "+unit(reading(r),"cm"),col,18);
          W(381,h+31,(k?"↕ ":"↔ ")+unit(dist(k?j:i),"cm"),ink,20);
        }
      },
      live,
      judge([i,j]){
        const focus=near(dist(i),a,.01),ok=focus&&near(dist(j),b,.01);
        return verdict(ok,live([i,j]),ok?"兩片共用折鏡上的焦點。折鏡改變光路方向，不會代替透鏡聚焦。":!focus?"折鏡還沒對到第一片的後焦點，先檢查水平段。":"轉彎處已經合焦。改垂直段，讓上方透鏡把發散光變回平行光。");
      }
    };
  });

  register("apparent-depth","讓水下刻線看成對角線",
    "量兩種深度的視深。把一端固定在液面的直桿往下轉，用顯微鏡沿水平方向逐點移動，每一點都從正上方近軸對焦。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"換另一個實際深度，確認兩筆實深和視深的比值能指向同一種液體。"};
    const fits=c.zs.filter(n=>rows.every(r=>near(reading(r),r.x/n,.0051)));
    if(fits.length!==1)return {need:"兩筆讀值還無法確認共同折射率。換更深的刻度再測。"};
    const angle=i=>(25+i)*deg,point=i=>polar(39,24,216,angle(i));
    const apparent=i=>Math.atan(Math.tan(angle(i))/fits[0])/deg,err=i=>Math.abs(apparent(i)-45);
    const live=([i])=>"θ = "+(25+i)+"° · x = "+unit(20*Math.cos(angle(i)),"cm")+" · h = "+unit(20*Math.sin(angle(i)),"cm");
    return {
      keys:keys(rows),
      ask:"轉動 20 cm 長的直桿，讓這些對焦點連成的視深剖面最接近 45°。角度從水平液面向下量。",
      hint:"逐點垂直對焦時，水平間距不變。把棒端實深除以折射率得到視深，和水平長度比較。",
      axes:[axis("桿與液面夾角",40,2,i=>(25+i)+"°")],
      grips:()=>[rail(0,pts(40,point),gold)],
      draw([i],t){
        const [x,y]=point(i),z=24+(y-24)/fits[0];
        R(18,24,266,199,steel,"none",4);L(18,24,284,24,blue,2);
        P(pts(40,point),dim,1.5);L(39,24,220,205,dim,1.8,true);
        L(39,24,x,y,gold,3.3);L(39,24,x,z,mint,2.5);
        for(let n=1;n<=6;n++){
          const a=n/6,b=mix(39,x,a);
          L(b,24,b,mix(24,y,a),dim,1.2,true);
          if(a<=t)C(b,mix(24,z,a),3.8,ink);
        }
        C(39,24,6,ink);W(375,47,(25+i)+"°",gold,21);
        W(375,98,"x = "+unit((x-39)/10.8,"cm"),ink,18);
        W(375,134,"h = "+unit((y-24)/10.8,"cm"),gold,18);
        W(375,170,"h′ = "+unit((z-24)/10.8,"cm"),mint,18);
        W(375,209,"θ′ ≈ 45° ?",dim,17);
      },
      live,
      judge([i]){
        const ok=(i===0||err(i)<=err(i-1))&&(i===40||err(i)<=err(i+1));
        return verdict(ok,live([i])+" · θ′ = "+num(apparent(i))+"°",ok?"垂直方向的尺度縮短，實際直桿要比 45° 更陡。這是逐點對焦的結果，不能用斜視代替。":apparent(i)<45?"視深比水平距離短，桿還不夠陡。":"視深已超過水平距離，棒端要抬高一些。");
      }
    };
  });

  register("plane-mirror","幫鏡窗找相機位",
    "量兩種鏡座高度。取第一筆的腳尖餘量和第二筆的頭頂餘量，還原新鏡窗。把 180 cm 高的標尺放在鏡前 100 cm，換相機來看。",
    c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);
    if(!rows)return {need:"把下緣換到另一個高度。兩筆都要記得保留上端和下端餘量的正負號。"};
    const bottom=84-rows[0].ys[0],top=174+rows[1].ys[1];
    const dist=i=>40+5*i,height=j=>110+5*j;
    const cut=(i,j,h)=>(100*height(j)+dist(i)*h)/(100+dist(i));
    const clear=(i,j)=>cut(i,j,0)>=bottom&&cut(i,j,180)<=top;
    const err=(i,j)=>Math.max(Math.abs(cut(i,j,0)-bottom),Math.abs(cut(i,j,180)-top));
    const best=Math.min(...pts(30,i=>Math.min(...pts(19,j=>clear(i,j)?err(i,j):Infinity))));
    const X=i=>241-.91*dist(i),Y=v=>215-.91*v;
    const live=([i,j])=>"d = "+unit(dist(i),"cm")+" · h = "+unit(height(j),"cm");
    return {
      keys:keys(rows),
      ask:"拖相機，先要看見完整標尺。每格 5 cm，讓較大的那個邊緣誤差最小。新下緣沿用第一筆，上緣沿用第二筆。",
      hint:"標尺的虛像在鏡後 100 cm。先從虛像上下兩端連到鏡窗邊緣，再朝鏡前延長，看看兩線在哪裡相遇。",
      axes:[axis("相機離鏡距離",30,0,i=>unit(dist(i),"cm")),axis("相機離地高度",19,0,j=>unit(height(j),"cm"))],
      grips:()=>[pad(0,1,pts(30,i=>pts(19,j=>[X(i),Y(height(j)),i,j])).flat(),gold)],
      draw([i,j],t){
        const x=X(i),y=Y(height(j));
        for(const s of [-1,1]){
          const a=241+91*s;
          L(a,Y(0),a,Y(180),s<0?mint:dim,3,s>0);
          for(let n=0;n<=180;n+=20)L(a-4,Y(n),a+4,Y(n),dim,1.6);
        }
        L(241,20,241,215,steel,3);L(241,Y(top),241,Y(bottom),blue,8);
        for(const [k,h] of [0,180].entries()){
          const z=cut(i,j,h),hit=z>=bottom&&z<=top,c=hit?mint:gold;
          L(x,y,241,Y(z),c,2.3,!hit);
          if(hit)L(241,Y(z),150,Y(h),c,1.7);
          L(241,Y(z),332,Y(h),dim,1.6,true);
          C(241,Y(z),3,c);
          W(408,k?60:177,unit(k?top:bottom,"cm"),blue,18);
        }
        R(x-14,y-9,28,18,steel,gold,3);L(26,216,353,216,dim,2);
      },
      live,
      judge([i,j]){
        const ok=clear(i,j)&&near(err(i,j),best,1e-7);
        return verdict(ok,live([i,j])+" · |Δ|max = "+unit(err(i,j),"cm",2),ok?"機位同時決定兩條視線的位置和間距。這個格點把較大的邊緣誤差降到最低。":!clear(i,j)?"有一端在鏡窗外。先讓兩條視線都落在藍色鏡窗上。":Math.abs(cut(i,j,180)-cut(i,j,0)-top+bottom)>2?"前後移動相機，先讓兩個反射點的間距接近鏡窗長度。":"上下調相機，讓兩個反射點一起靠近窗緣。");
      }
    };
  });

  register("brewster-angle","讓兩束殘光相消",
    "量兩個角度的 p 光反射率。等強相干光分兩路，在水面各反射一次，再以相同光程和相同偏振方向合束。布魯斯特角兩側的反射振幅符號相反。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(b)>0&&reading(a)!==reading(b));
    if(!rows)return {need:"量到兩個不同的非零反射率，注意 53° 仍有非常微弱的反射。"};
    const [a,b]=rows.map(reading),crit=Math.atan(4/3)/deg;
    const sign=rows.map(r=>Math.sign(crit-r.x)),target=Math.abs(Math.log10(a/b));
    const x=i=>98+4.12*i,y=j=>j?156:62;
    const flip=["原相位","加半波"];
    const live=([i,j,k])=>(j?"B":"A")+" · OD "+num(i/10)+" · T = "+num(100*10**(-i/10),5)+" % · "+flip[k];
    return {
      keys:keys(rows),
      ask:"把減光片放到較亮那一路，沿光路調光密度 OD，使兩束等強。點右側 λ/2 插入或移開 B 路的半波延遲，讓兩束相消。",
      hint:"減光片的強度透過率是 10 的負 OD 次方。若兩角在布魯斯特角同側，就需要額外半波延遲才會反相。",
      axes:[axis("減光片光密度",55,50,i=>num(i/10)),choice("減光光路",["A","B"]),choice("B 路相位",flip)],
      grips:()=>[pad(0,1,pts(55,i=>pts(1,j=>[x(i),y(j),i,j])).flat(),gold),handle([2],392,156,([i,j,k])=>[i,j,1-k],mint,{tap:true,name:"半波延遲片"})],
      draw([i,j,k],t){
        const z=[a,b].map((r,h)=>Math.sqrt(r*10**(h===j?-i/10:0))*sign[h]*(h&&k?-1:1));
        for(const [h,r] of rows.entries()){
          const v=y(h),col=h?blue:mint;
          W(47,v,(h?"B":"A")+" "+r.x+"°",col,17);
          L(83,v,442,v,col,2.5);
          for(let n=0;n<=55;n+=5)L(x(n),v-7,x(n),v+7,dim,1.5);
          W(203,v-33,num(reading(r),7)+" %",col,18);
        }
        R(x(i)-11,y(j)-21,22,42,steel,gold,3);
        R(380,137,24,38,k?mint:bg,mint,3);
        W(392,113,"λ/2 "+(k?"π":"0"),mint,17);
        const max=Math.max(...z.map(Math.abs));
        for(const [n,v] of z.entries())L(238,204+n*12,238+142*v/max,204+n*12,n?blue:mint,6);
        L(238,195,238,225,dim,2);
      },
      live,
      judge([i,j,k]){
        const dimmer=j===+(b>a),level=near(i/10,target,.05),phase=sign[0]!==sign[1]*(k?-1:1);
        return verdict(dimmer&&level&&phase,live([i,j,k]),!dimmer?"把減光片移到反射率較高的一路。":!level?"兩支振幅還沒等長。用較小反射率除以較大的，作為減光片的目標透過率。":!phase?"振幅已接近，但目前同號。檢查兩筆角度有沒有跨過布魯斯特角。":"兩束反射場反向，減光比例也是目前刻度最接近等振幅的一格。");
      }
    };
  });
})(window.ProbeLab);
