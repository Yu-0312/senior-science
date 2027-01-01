/* Follow a measured design or reconstruction with a new apparatus.
   Use only the qualifying reading. The comparison row is free to vary. */
(function(kit) {
  "use strict";
  const {axis,choice,line,handle}=kit.inquiry;
  // Match the largest touch hit radius of the 480-unit diagram. Releasing
  // a carried part far beyond the apparatus leaves the old setting intact.
  const rail=(index,points,color,reach=34)=>({...kit.inquiry.rail(index,points,color),reach});
  const pad=(i,j,points,color,reach=34)=>({...kit.inquiry.pad(i,j,points,color),reach});
  const {L,C,R,P,W,A,S,mint,gold,blue,red,violet,dim,steel,ink,bg}=kit.art.tools;
  const {abs,min,max,hypot,sqrt,round,sin,cos,PI}=Math;
  const seq=(last,f)=>Array.from({length:last+1},(_,i)=>f(i));
  const n=(v,d=2)=>Number(v.toFixed(d));
  const text=(s,...v)=>s.replace(/@(\d+)/g,(_,i)=>v[i]);
  const rad=x=>PI*x/180;
  const arc=(last,x,y,r,a,b)=>seq(last,i=>{
    const u=rad(a+(b-a)*i/last);
    return [x+r*cos(u),y+r*sin(u)];
  });
  const scale=(name,last,start,value,unit)=>axis(name,last,start,i=>n(value(i),4)+" "+unit);
  // Bounds include both end marks. Keep decision precision explicit in each instrument.
  const within=(x,e)=>abs(x)<=e+1e-9;
  // Add a digit only if rounding would put the reading on the wrong
  // side of a limit. This does not change the physical calculation.
  function reading(value,goal,limit,d=2){
    const ok=within(value-goal,limit);
    let shown=n(value,d);
    while(d<8&&within(shown-goal,limit)!==ok)shown=n(value,++d);
    return shown;
  }
  const result=(ok,note)=>({ok,note});
  // One valid classroom configuration. All other settings are judged on physics,
  // never against this witness. The largest instrument has fewer than 14,000 stops.
  function example(axes,accept){
    const values=[];
    function search(k){
      if(k===axes.length)return accept(values);
      for(let i=0;i<=axes[k].last;i++){values[k]=i;if(search(k+1))return true;}
      return false;
    }
    if(!search(0))throw Error("no classroom configuration "+axes[0].name);
    return values;
  }
  function ticks(points,major=5,size=6,color=dim){
    points.forEach(([x,y],i)=>{
      const [u,v]=points[max(0,i-1)],[s,t]=points[min(points.length-1,i+1)];
      const h=(i%major?size*.52:size)/hypot(s-u,t-v);
      L(x-h*(t-v),y+h*(s-u),x+h*(t-v),y-h*(s-u),color,i%major?1:1.8);
    });
  }
  function track(points,i,color=mint,major=5,size=6){
    P(points,steel,6);ticks(points,major,size);
    C(...points[i],6,bg,color,2.5);
  }
  function dial(points,i,x,y,color=gold,major=5){
    P(points,steel,6);ticks(points,major,7);
    L(x,y,...points[i],color,3);C(x,y,6,steel,color);C(...points[i],6,bg,color,2.5);
  }
  function trolley(x,y,color=mint,w=34){
    R(x-w/2,y-17,w,11,steel,color,3);
    for(const u of [x-.28*w,x+.28*w])C(u,y-4,4,bg,color,1.8);
  }

  kit.consequence.add("relative-motion","漂流包到了再收網",c=>{
    const [T,D]=c.anchor.ys,U=[9,15,23][c.round];
    const at=i=>2*i,clock=j=>j/5;
    const axes=[scale("放包處離出發岸",30,3,at,"m"),scale("船上收網時刻",45,44,clock,"s")];
    const errors=([i,j])=>[3*clock(j)-U-D*clock(j)/T,at(i)-60*clock(j)/T];
    const valid=a=>within(errors(a)[0],.35)&&within(errors(a)[1],1.2);
    // Use equal scale in both directions. Dragging the boat
    // places the net on the original course and inverts distance to time.
    const bridge=139-4.6*U,chute=line(30,40,bridge,316,bridge);
    const boat=s=>[40+276*s/T,139+4.6*D*s/T],net=seq(45,j=>boat(clock(j)));
    return {
      ask:text("俯視，圖中向下是下游。船出發時，上游 @0 m 的橋放下浮包。沿橋移動包裹，再沿航線拖船選收網時刻。順流誤差至多 0.35 m，橫渡誤差至多 1.2 m。",U),
      hint:text("包裹每秒順流漂 3 m，船每秒順流 @0 m。先找兩者順流方向相遇的時刻，這時船走了河寬的幾分之幾？",n(D/T,4)),
      axes,example:example(axes,valid),grips:()=>[rail(0,chute,mint,32),rail(1,net,gold)],
      draw([i,j],t){
        const elapsed=t*clock(j),[x,y]=boat(elapsed),[u,v]=chute[i],drop=v+13.8*elapsed;
        R(36,6,284,228,"#102438",steel,6);
        for(const x of [40,316])L(x,7,x,233,dim,6);
        for(const x of [61,119,238,301])A(x,175,x,206,blue,2.5);
        L(40,bridge,316,bridge,steel,12);track(chute,i,mint,5,7);
        for(const x of [40,316])R(x-8,bridge-7,16,14,dim,ink,3);
        L(40,139,...boat(T),steel,5);
        ticks(net,5,7,dim);
        if(j)P(net.slice(0,j+1),gold,2);
        L(u,v,u,drop,mint,2.3,true);
        L(x,y,u,y,ink,1.5,true);L(u,y,u,drop,blue,1.5,true);
        R(u-9,v-7,18,14,mint,ink,3);
        P([[x-11,y-9],[x+8,y-8],[x+16,y],[x+8,y+8],[x-11,y+9]],gold,2,bg,true);
        C(x,y,5,bg,gold,2);
        R(u-6,drop-6,12,12,blue,ink,2);
        if(t===1){
          // Keep the floating parcel visible outside the control marker.
          C(u,drop,12,"none",blue,1.8);
          const [dx,dy]=errors([i,j]);
          W(409,177,"↓ "+reading(dx,0,.35)+" m",blue,15);
          W(409,203,"→ "+reading(dy,0,1.2)+" m",ink,15);
        }
        W(407,19,"60 m",ink,17);
        W(407,50,text("上游 @0 m",U),mint,16);
        W(407,84,at(i)+" m",mint,18);
        W(407,130,n(clock(j))+" s",gold,19);
        W(407,227,"3 m/s ↓",blue,15);
      },
      live:a=>text("包相對船，往下游 @0 m，往對岸 @1 m。",...errors(a).map((x,k)=>reading(x,0,k?1.2:.35,4))),
      judge(a){
        const [x,y]=errors(a),ok=valid(a);
        return result(ok,!within(x,.35)?x>0?"包已漂過船。沿橋移動改不了水速，試著提早收網。":"包還沒追上。要看順流的相對速度，別把船的橫渡速度也減掉。":
          ok?"一個時刻，兩個方向都落在網裡。換快船後，沿橋的放包位置也得重選。":
          y>0?"包比船更靠近對岸。保持收網時刻，沿橋往出發岸移。":"船已越過包的那條水路。收網時刻對了，還要配合橫渡進度。");
      }
    };
  });

  kit.consequence.add("ticker-tape","讓兩次閃光疊成一點",c=>{
    const {z,ys:[d]}=c.anchor,[h,k]=[[1,5],[2,6],[3,7]][c.round];
    const step=z<=20?.25:z<=30?.5:z<=40?1.25:2.5;
    const speed=i=>i/50,back=j=>j*step;
    const axes=[scale("跟拍速度",56,4,speed,"m/s"),scale("狹縫往左移",48,1,back,"mm")];
    // d = x5 − x4 = 9 x1. A camera moves uniformly from the same origin.
    const relative=(i,r)=>d*r*r/9-speed(i)*z*r,offset=([i,j],r)=>relative(i,r)+back(j);
    const valid=a=>[h,k].every(r=>within(offset(a,r),step*.55));
    const drive=arc(56,379,119,74,135,405),slots=line(48,254,185,26,185);
    return {
      ask:text("第 0 點相機和車同地起步，相機向右等速。轉輪調跟拍，移動鏡前狹縫，讓第 @0、@1 點的車燈都在縫心左右 @2 mm 內。",h,k,n(step*.55,4)),
      hint:text("從靜止等加速，第 n 點位置是 @0×n² mm。先看兩次閃光相對相機有沒有重疊，再找狹縫位置。",n(d/9,3)),
      axes,example:example(axes,valid),grips:()=>[rail(0,drive),rail(1,slots,gold)],
      draw([i,j],t){
        const loc=r=>254+4.75*relative(i,r)/step,x=slots[j][0];
        W(83,20,text("每拍 @0 ms",z),ink,16);
        W(215,20,text("左移 @0 mm",back(j)),gold,16);
        W(379,18,n(speed(i))+" m/s",mint,18);
        L(254,39,254,157,dim,2,true);
        R(x-3,41,6,119,steel,gold,1);
        for(const [r,y,color] of [[h,74,blue],[k,127,mint]]){
          L(22,y,264,y,steel,3);
          const mark=loc(r);
          if(mark<22||mark>264){
            const u=mark<22?22:264;
            A(u+(u===22?18:-18),y,u,y,color,3);
          }else C(mark,y,6,color,ink);
          W(277,y,String(r),color,17);
        }
        R(x-12,159,24,12,steel,gold,3);L(x,170,x,185,gold,3);
        track(slots,j,gold,4,7);
        W(140,220,text("每格 @0 mm",step),gold,16);
        C(379,119,55,steel,dim);
        for(let o=0;o<4;o++){
          const a=(i*t/28+o/2)*PI;
          L(379,119,379+49*cos(a),119+49*sin(a),dim,3);
        }
        dial(drive,i,379,119,mint,4);
        W(379,218,text("第 @0、@1 拍",h,k),ink,16);
      },
      live:a=>text("燈在縫心右方為正。兩次偏移 @0、@1 mm。",n(offset(a,h),4),n(offset(a,k),4)),
      judge(a){
        const diff=offset(a,k)-offset(a,h),ok=valid(a);
        return result(ok,text("兩次之間，燈相對相機走了 @0 mm。",n(diff,3))+
          (ok?"車在加速，兩張照片卻能重合。相機追上的是這段的平均速度。":
            abs(diff)>step*1.1?diff>0?"第二點偏右，跟拍太慢。移縫只會平移兩點。":"第二點偏左，相機跑得比這段平均速度快。":"兩次已靠近，現在只移狹縫，讓它們都能通光。"));
      }
    };
  });

  kit.consequence.add("vernier-micrometer","蓋得上、也抽得出的薄片盒",c=>{
    const d=c.anchor.ys[0],count=2+c.round,H=[29.56,40.76,49.96][c.round];
    const shim=i=>5+i,feed=j=>j,thick=j=>feed(j)/50;
    const axes=[scale("整片墊塊",19,0,shim,"mm"),scale("楔子推入量",60,0,feed,"mm")];
    const gap=([i,j])=>n(H-count*d-shim(i)-thick(j),4);
    const valid=a=>within(gap(a)-.06,.02);
    const rack=line(19,39,199,39,41),wedge=line(60,100,190,409,190);
    return {
      ask:text("深 @0 mm 的盒子疊 @1 片同厚薄片。左排選整片墊塊，推入下方楔子，每推 1 mm 增厚 0.02 mm。蓋下留 0.04～0.08 mm。",H,count),
      hint:text("先把卡尺的 @0 mm 乘片數。楔子最厚 1.2 mm，墊塊用相鄰兩種時都可能合用。",d),
      axes,example:example(axes,valid),grips:()=>[rail(0,rack),rail(1,wedge,gold)],
      draw([i,j],t){
        const z=1.47,x=wedge[j][0],floor=143,h=thick(j)*z,b=floor-h-shim(i)*z,crown=b-count*d*z,top=floor-H*z;
        track(rack,i,mint,5,11);
        W(48,220,shim(i)+" mm",mint,17);
        for(let k=0;k<=19;k++)L(60,rack[k][1],69+k*1.25,rack[k][1],k===i?mint:steel,5);
        W(194,19,text("@0 片 × @1 mm",count,d),blue,16);
        R(106,floor,169,8,steel,dim,2);
        L(111,floor,111,top,dim,5);L(270,floor,270,top,dim,5);
        if(h)R(119,floor-h,142,h,gold,gold,0);
        R(120,b,140,shim(i)*z,mint,dim,2);
        for(let q=1;q<=count;q++)R(120,b-q*d*z,140,d*z,steel,blue,2);
        const y=min(crown,top-17*(1-t));
        L(105,y,277,y,ink,5);
        L(103,top,280,top,gold,1.5,true);
        const mid=369,g=gap([i,j]),base=112;
        W(mid,22,"Δ mm",ink,17);W(mid,48,g+"",g<0?red:gold,20);
        L(309,base,433,base,dim,1.5,true);
        R(310,base-17.6,120,8.8,steel,mint,1);
        const read=base-max(-34,min(34,g*220));
        L(324,read,418,read,gold,3);
        if(abs(g)>.15)A(mid,read+(g>0?13:-13),mid,read+(g>0?-8:8),gold,3);
        for(let k=-3;k<=3;k++)L(433,base+11*k,442,base+11*k,dim,2);
        const tip=min(455,x+309);
        P([[x,186],[x,165],[tip,165+21*(tip-x)/309],[tip,186]],gold,1.5,steel,true);
        L(409,149,409,186-21*j/60,ink,3);
        track(wedge,j,gold,5,7);
        W(260,221,text("楔厚 @0 mm",n(h/z)),gold,17);
      },
      live:([i,j])=>text("疊高 @0 mm，餘隙 @1 mm。負值代表蓋不上。",n(H-gap([i,j])),gap([i,j])),
      judge(a){
        const r=gap(a),ok=valid(a);
        return result(ok,ok?"薄片厚度會隨片數累加。餘隙雖比一格主尺小，仍可用楔子微調。":
          r<.04?"太緊。先退出楔子，若零位仍卡住，檢查墊塊厚度。":
          "蓋下太鬆。剩下的楔子行程夠補滿多出的間隙嗎？");
      }
    };
  });

  kit.consequence.add("incline","滑下時用繩子減載",c=>{
    const {x,z:mu,ys:[a0,N]}=c.anchor,drop=[1,2.5,4][c.round];
    const angle=i=>i*2.5,force=j=>j/4;
    const axes=[scale("繩與坡面夾角",24,23,angle,"°"),scale("減載拉力計",36,8,force,"N")];
    const normal=([i,j])=>force(j)*sin(rad(angle(i)));
    const accel=([i,j])=>a0-(force(j)*cos(rad(angle(i)))-mu*normal([i,j]))/2;
    const valid=a=>within(normal(a)-drop,.23)&&within(accel(a),.10);
    const x0=80,y0=184,turn=arc(24,x0,y0,146,-x,-x-60),pull=line(36,401,53,401,201);
    return {
      ask:text("2 kg 包裹仍向下滑。沿弧移導輪，往下拉測力計，讓這一刻的正向力比原先少 @0±0.23 N，沿坡加速度大小不超過 0.10 m/s²。",drop),
      hint:text("繩子往外提，包裹壓得比較輕，動摩擦力也會減少。摩擦係數仍是 @0，別只算拉力沿坡的分量。",mu),
      axes,example:example(axes,valid),grips:()=>[rail(0,turn),rail(1,pull,gold)],
      draw([i,j],t){
        const a=rad(x),p=(u,v)=>[x0+u*cos(a)-v*sin(a),y0-u*sin(a)-v*cos(a)];
        const [u,v]=turn[i],F=force(j),h=normal([i,j]),q=sqrt(max(0,F*F-h*h));
        P([p(-61,-13),p(232,-13),[p(232,-13)[0],226],[p(-61,-13)[0],226]],dim,1,steel,true);
        P([p(-20,11),p(20,11),p(20,-12),p(-20,-12)],blue,2,bg,true);
        P([turn[i],[305,39],[401,39],[401,53]],dim,2);
        C(305,39,7,steel,dim);C(401,39,7,steel,dim);
        P(turn,steel,6);ticks(turn,4,8);
        C(u,v,13,steel,mint,2);
        L(x0,y0,u,v,mint,2);
        A(x0,y0,...p(13*q*t,0),blue,3);
        A(...p(13*q*t,0),...p(13*q*t,13*h*t),gold,3);
        C(x0,y0,4,ink);
        W(63,14,text("夾角 @0°",angle(i)),mint,16);
        W(303,17,"μ = "+mu,ink,16);
        W(149,215,x+"°",ink,18);
        P(pull,steel,8);ticks(pull,4,13);
        S(401,41,401,pull[j][1],7,8,gold);
        W(401,224,F+" N",gold,18);
      },
      live:a=>text("正向力 @0 N，比原先少 @1 N。下滑加速度 @2 m/s²。",n(N-normal(a),4),n(normal(a),4),n(accel(a),5)),
      judge(a){
        const ok=valid(a);
        return result(ok,ok?"正向力小了，摩擦也小了。藍色沿坡分力補上了這個差額。":
          normal(a)>drop+.23?"提起過多。若保持繩與坡面的夾角，改變拉力時，藍、金兩段會一起怎麼變？":
          !within(normal(a)-drop,.23)?"金色分力才會減載。拉力不變時，導輪移到哪裡能讓這一段變長？":
          accel(a)>0?"減載量合適，包裹還在加快。保持提起的分量，讓繩更沿著坡面拉。":"包裹還在下滑，卻正在減速。想想如何保留金色分量而減小藍色分量。");
      }
    };
  });

  kit.consequence.add("rope-over-edge","繩尾上的彈簧扣",c=>{
    const {x:length,z:h,ys:[a]}=c.anchor,g=9.8,d=[.4,.65,.9][c.round];
    const latch=i=>.02*i,stiff=j=>round(15*1.063**j);
    const axes=[scale("先滑多遠才扣上",24,0,latch,"m"),scale("捲簧等效常數",56,6,stiff,"N/m")];
    // Density 1 kg/m. Until the tail reaches the edge,
    // gravity does g(hs + s²/2) joules. Use the root after engagement.
    const distance=([i,j])=>{
      const k=stiff(j),b=latch(i),F=k*b+g*h;
      return (F+sqrt(F*F-k*(k-g)*b*b))/(k-g);
    };
    const extra=([i,j],s)=>((stiff(j)*(s-latch(i))-g*(h+s))/length)-a;
    const valid=q=>within(distance(q)-d,.02)&&within(extra(q,distance(q))-2.8,1);
    const latchLine=line(24,46,84,46+224*.48,84);
    const coil=i=>{
      const angle=PI*(.75-i/12),rho=78-.91*i;
      return [385+rho*cos(angle),121+rho*sin(angle)];
    };
    const wheel=seq(56,coil);
    return {
      ask:text("繩每公尺 1 kg，從靜止滑到扣子才開始拉簧。移扣子、轉捲簧，讓繩總共再滑 @0±0.02 m 折返。折返加速度大小要比起步大 1.8～3.8 m/s²。",d),
      hint:text("再滑 s 公尺時，多垂下的繩也出力。重力作功 9.8s(@0＋s/2) J。折返時全存進彈簧，向回拉的淨力還要除以整條繩的質量。",h),
      axes,example:example(axes,valid),grips:()=>[rail(0,latchLine),rail(1,wheel,gold)],
      draw([i,j],t){
        const b=latch(i),k=stiff(j),s=distance([i,j]),x=u=>46+224*u,u=min(1,s)*t;
        W(138,17,"繩尾前 1 m 放大",ink,16);
        L(18,62,270,62,steel,9);
        L(x(d),37,x(d),71,blue,3);
        L(x(b),50,x(b),85,mint,2,true);
        S(17,52,x(max(b,u)),52,9,6,gold);
        L(x(u),52,270,52,ink,4);L(270,52,270,77+30*u,ink,4);
        C(270,58,5,dim);C(x(u),52,6,blue);
        track(latchLine,i,mint,4,7);
        const E=r=>g*r*(h+r/2),U=r=>.5*k*max(0,r-b)**2,w=min(1,max(s,d)+.03);
        const y=f=>204-79*min(1,f/E(w));
        L(46,204,279,204,steel,3);
        L(x(d),120,x(d),208,blue,1.5,true);
        P(seq(40,j=>[x(w*j/40),y(E(w*j/40))]),ink,2.5);
        const stop=min(w,b+sqrt(2*E(w)/k));
        P(seq(40,j=>[x(stop*j/40),y(U(stop*j/40))]),gold,2.5);
        C(x(u),y(E(u)),4,ink);C(x(u),y(U(u)),4,gold);
        W(86,222,"Wg",ink,17);W(201,222,"½kΔx²",gold,17);
        W(385,21,k+" N/m",gold,18);
        C(385,121,82,bg,steel,3);
        P(seq(112,r=>coil(r/2)),steel,5);
        P(seq(128-2*j,r=>coil(j+r/2)),gold,3);
        ticks(wheel,6,6);
        L(...coil(64),385,121,gold,4);
        C(385,121,7,dim,ink);
        W(386,219,text("起步 @0 m/s²",a),ink,16);
      },
      live:q=>distance(q)>=length-h?"繩尾已到桌邊，還沒折返。":
        text("再滑 @0 m 折返。加速度大小比起步多 @1 m/s²。",n(distance(q),5),n(extra(q,distance(q)),5)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"下垂越多，重力作功曲線就越陡。兩條能量線相遇時，彈簧已經拉得比重力強。":
          !within(distance(q)-d,.02)?distance(q)>d?"金線趕上白線太晚。提早扣上或讓捲簧變硬，看看交點往哪裡移。":"彈簧太早存完重力作的功。試著讓繩多滑一段才扣上。":
          "折返處對了。儲能相近時，較短的伸長量配較硬的彈簧，拉力會比較大還是小？");
      }
    };
  });

  kit.consequence.add("stacked-block-friction","載貨板的髮夾彎",c=>{
    const {x:m,z:F,ys:[a]}=c.anchor,[target,clear]=[[1.8,1.8],[2.5,3.4],[3.1,5.4]][c.round];
    const run=i=>(i+1)/10,radius=j=>(j+6)/10,gear=k=>[.05,0,-.05][k];
    const axes=[scale("起跑直道",33,30,run,"m"),scale("彎道內外線間距",36,1,j=>2*radius(j),"m"),
      choice("入彎後的推力",["續推 5%","彎中滑行","反推 5%"],1)];
    const course=([i,j,k])=>{
      const r=radius(j),u=sqrt(2*a*run(i)),b=gear(k)*a,v2=u*u+2*b*PI*r;
      const need=m*hypot(max(u*u,v2)/r,b);
      return {r,u,b,need,time:v2>0?2*PI*r/(u+sqrt(v2)):null};
    };
    const valid=q=>{
      const {r,time,need}=course(q);
      return time!==null&&within(time-target,.08)&&2*r>=clear-1e-9&&need<=m*3.92+1e-9;
    };
    const lane=(i,k)=>[254-5.70*i,58+52*k],rack=seq(2,k=>seq(33,i=>[...lane(i,k),i,k])).flat();
    const end=line(36,337,32+44*.6,337,32+44*4.2);
    return {
      ask:text("拖板選起跑距離和排檔。從靜止用原推力起跑，進半圓後照檔位走。拖出口使兩線至少相距 @0 m，轉彎用 @1±0.08 s，貨物不能滑。",clear,target),
      hint:text("起跑加速度 @0 m/s²。彎中切向推力按 @1 N 的比例，導軌只推底板。所需摩擦要合併切向與向心分量，在哪裡最快？",a,F),
      axes,example:example(axes,valid),grips:()=>[pad(0,2,rack),rail(1,end,gold)],
      draw([i,j,k],t){
        const {r,u,time,b,need}=course([i,j,k]),cy=32+22*r,[x,y]=lane(i,k);
        W(149,19,text("直道 @0 m",run(i)),mint,18);
        for(let z=0;z<3;z++){
          const Y=lane(0,z)[1];
          const row=line(33,...lane(0,z),...lane(33,z));
          W(25,Y,["+5%","0%","−5%"][z],z===k?mint:dim,15);
          P(row,z===k?mint:steel,3);ticks(row,5,6);
          C(271,Y,5,z===k?mint:dim);
        }
        R(x-20,y-13,40,26,steel,mint,4);
        R(x-11,y-18,22,5,blue,mint,1);
        L(292,22,292,212,steel,2);
        const path=arc(45,337,cy,22*r,-90,90);
        const timeNow=(time??(-u/b))*t;
        const phi=-PI/2+(u*timeNow+.5*b*timeNow*timeNow)/r;
        P(path,steel,12);P(path,need>3.92*m?red:blue,2.5);
        A(302,32,334,32,mint,3);
        L(302,end[j][1],337,end[j][1],gold,4);
        P(end,steel,5);ticks(end,5,6);
        L(313,32,313,32+22*clear,dim,2,true);
        L(305,32+22*clear,321,32+22*clear,dim,2);
        C(337+22*r*cos(phi),cy+22*r*sin(phi),6,blue,ink);
        W(398,16,"R "+n(r)+" m",gold,16);
        W(141,205,text("入彎 @0 m/s",n(u,2)),ink,17);
        W(141,226,"μₛ = 0.4",dim,16);
      },
      live:q=>{
        const {time,need}=course(q);
        return text("同步需 @0 N，上限 @1 N。",n(need,4),n(3.92*m))+
          (time===null?"會在彎裡停下。":text("不打滑時轉彎用 @0 s。",n(time,5)));
      },
      judge(q){
        const ok=valid(q),{need,r,time}=course(q);
        return result(ok,time===null?"反推到一半就停了，檢查入彎時的動能。":
          need>3.92*m?"靜摩擦撐不住。加速檔查出口，反推檔查入口。半徑太小也會加重負擔。":
          2*r<clear?"兩線太近。拉大半徑，別忘了半圈也變長。":
          ok?"車沒有打滑。即使推力歸零，貨物轉彎還需要橫向摩擦。":
          "抓地足夠。比較半圓長度和入、出口的平均速率，再調起跑距離。");
      }
    };
  });

  kit.consequence.add("two-rope-equilibrium","吊燈兩側的弦音",c=>{
    const {x,z,ys:T}=c.anchor,f=[[30,30],[36,54],[42,28]][c.round];
    const length=i=>.28+.04*i;
    const axes=[scale("左夾到燈的弦長",27,25,length,"m"),scale("右夾到燈的弦長",27,1,length,"m"),
      choice("右弦的振動",["單腹基音","雙腹倍音"],1)];
    const freq=([i,j,k])=>[5*sqrt(T[0])/length(i),5*(k+1)*sqrt(T[1])/length(j)];
    const valid=a=>freq(a).every((r,i)=>within(r-f[i],2));
    const origin=[240,210],point=(side,r)=>[240+(side?1:-1)*145*r*cos(rad(side?z:x)),210-145*r*sin(rad(side?z:x))];
    const finger=(side,k)=>seq(27,i=>{
      const [u,v]=point(side,length(i));
      return [u+(side?1:-1)*(22+37*k),v];
    });
    const left=finger(0,0),right=[finger(1,0),finger(1,1)];
    const clips=right.flatMap((row,k)=>row.map(([u,v],i)=>[u,v,i,k]));
    return {
      ask:text("吊索近似輕弦，每公尺 10 g，沿用量得的張力。移兩夾，讓燈到夾之間左弦振 @0 Hz、右弦 @1 Hz，各容許 2 Hz。左用基音，右夾可移到外排改用兩個波腹。",...f),
      hint:"兩端當固定點。波速是張力除以 0.010 kg/m 再開根號。基音波長為弦長兩倍。多一個波腹，波長怎麼變？",
      axes,example:example(axes,valid),grips:()=>[rail(0,left),pad(1,2,clips,gold)],
      draw([i,j,k],t){
        for(const side of [0,1]){
          const mode=side?k+1:1,u=side?j:i,color=side?gold:mint,r=length(u),ang=rad(side?z:x);
          const row=side?right[k]:left,hz=freq([i,j,k])[side];
          L(...origin,...point(side,1.36),dim,2.4);
          P(row,steel,4);ticks(row,5,5);
          if(side)P(right[1-k],steel,3);
          L(...point(side,r),...row[u],color,2.4);
          C(...point(side,r),5,color,bg);
          for(const phase of [1,-1]){
            const wave=seq(40,h=>{
              const [a,b]=point(side,r*h/40),y=phase*8*sin(PI*mode*h/40)*cos(2*PI*hz*.05*(t-1));
              return [a+y*sin(ang),b+(side?1:-1)*y*cos(ang)];
            });
            P(wave,color,phase>0?2.6:1.2);
          }
          const pos=side?437:39;
          W(pos,86,T[side]+" N",ink,16);
          W(pos,114,n(r)+" m",color,17);
          W(pos,147,mode===1?"λ = 2ℓ":"λ = ℓ",dim,16);
          W(pos,195,n(hz,1)+" Hz",color,17);
        }
        C(...origin,6,ink);P([[226,226],[235,216],[245,216],[254,226]],gold,2,steel,true);
      },
      live:a=>text("左 @0 Hz，右 @1 Hz。右弦有 @2 個波腹。",...freq(a).map(v=>n(v,4)),a[2]+1),
      judge(a){
        const ok=valid(a),[l,r]=freq(a);
        return result(ok,ok?"張力大的弦，波跑得快。但音高還取決於弦長與波腹數，張力大的那一側不一定音高較高。":
          !within(l-f[0],2)?l>f[0]?"左側音太高。夾子離燈越遠，來回一次要多久？":"左側音太低。張力固定，可以讓波少走一點路嗎？":
          r<f[1]&&a[2]?"兩個波腹，右弦還是太低。讓右夾靠近燈，音高如何變化？":
          r>f[1]?"右側音太高。可拉長右弦的振動區，或換成只有一個波腹。":"右側音太低。右夾換排時，觀察波腹數如何改變頻率。");
      }
    };
  });

  kit.consequence.add("force-table","受力滑盤穿過時閘",c=>{
    const {x:d,z:F}=c.anchor,[T,X,Y]=[[1,3,2],[1.5,-4,4],[2,1,-4]][c.round];
    const fx=3-F*[1,0,.6][d],fy=4-F*[0,1,.8][d];
    const speed=i=>.35*i;
    const axes=[scale("發射方向",89,48,i=>4*i,"°"),scale("往後拉出的初速",15,0,speed,"m/s")];
    const pos=([i,j],s)=>[speed(j)*cos(rad(4*i))*s+fx*s*s/4,speed(j)*sin(rad(4*i))*s+fy*s*s/4];
    const miss=q=>{const [u,v]=pos(q,T);return hypot(u-X,v-Y);};
    const valid=q=>within(miss(q),.2*T);
    const bearing=arc(89,118,120,97,0,-356);
    const sling=i=>seq(15,k=>[118-(9+6*k)*cos(rad(4*i)),120+(9+6*k)*sin(rad(4*i))]);
    return {
      ask:text("俯視。2 kg 滑盤發射後受原來三個恆力。轉綠圈瞄準，往後拉金扣給初速。@0 s 時穿過座標 (@1, @2) m、半徑 @3 m 的閘。東為 0°，逆時針轉正。",T,X,Y,n(.2*T)),
      hint:"東、北各看一次。每個方向的位移都是初速乘時間，再加合力分量乘時間平方除以 4。合力一樣大，方向也一樣嗎？",
      axes,example:example(axes,valid),grips:([i])=>[rail(0,bearing),rail(1,sling(i),gold)],
      draw([i,j],t){
        const a=[i,j],origin=[118,120],band=sling(i),q=rad(4*i);
        C(...origin,97,bg,steel,6);ticks(bearing,5,7);
        P(band,steel,6);ticks(band,3,5);
        for(const d of [-1,1]){
          const arm=[118+15*d*sin(q),120+15*d*cos(q)];
          L(...origin,...arm,dim,4);L(...arm,...band[j],gold,2);
        }
        A(...origin,...bearing[i],mint,3);
        C(...origin,6,ink);
        const route=seq(48,k=>pos(a,T*k/48));
        const scale=80/max(abs(X)+.2*T,abs(Y)+.2*T,...route.flat().map(abs));
        const point=([x,y])=>[352+x*scale,121-y*scale];
        A(249,121,452,121,dim,1.5);A(352,206,352,33,dim,1.5);
        W(465,121,"E",dim,16);W(368,34,"N",dim,16);
        C(...point([X,Y]),scale*.2*T,bg,gold,2);
        P(route.map(point),blue,2.5);
        A(352,121,352+8*fx,121-8*fy,mint,3);
        C(...point(pos(a,T*t)),5,ink,blue);
        W(349,16,text("合力 (@0, @1) N",n(fx),n(fy)),mint,17);
        W(352,222,4*i+"°  ·  "+n(speed(j))+" m/s",gold,17);
      },
      live:q=>text("開閘時在 (@0, @1) m，離中心 @2 m。",...pos(q,T).map(r=>n(r,4)),n(miss(q),5)),
      judge(q){
        const ok=valid(q),[u,v]=pos(q,T);
        return result(ok,ok?"初速的位移和合力造成的偏移，兩者相加才是開閘位置。":
          text("偏東 @0 m、偏北 @1 m。回想哪一個分量需要用初速抵銷，負值代表反方向。",n(u-X,3),n(v-Y,3)));
      }
    };
  });

  kit.consequence.add("spring-series-parallel","同一組彈簧的滑車節拍",c=>{
    const d=c.anchor.ys[0],k=600/d,[time,speed]=[[.18,.8],[.25,1.2],[.3,.65]][c.round];
    const gram=i=>[25,50,100,200][i],mass=(i,j)=>gram(i)*(j+1)/1000,shift=h=>h-22;
    const axes=[scale("單片質量",3,0,gram,"g"),axis("裝入片數",25,0,i=>1+i+""),
      scale("放手處相對中央",44,19,shift,"cm")];
    const motion=([i,j,h])=>{
      const w=sqrt(k/mass(i,j));
      return {t:PI/(2*w),v:abs(shift(h))*w/100};
    };
    const valid=q=>within(motion(q).t-time,.008)&&within(motion(q).v-speed,.04);
    // The four magazines feed their plates into a common hopper.
    const bin=(i,j)=>[100+(i-1.5)*(30+.8*j),190-6*j],scoop=seq(3,i=>seq(25,j=>[...bin(i,j),i,j])).flat();
    const release=line(44,233,162,453,162);
    return {
      ask:text("原彈簧組橫放，輕車只計砝碼。移動取片夾，讓同一斜槽中從夾子那片往下的砝碼都滑入車內。拉車到中央任一側，放手後第一次過中央要用 @0±0.008 s，速率 @1±0.04 m/s。",time,speed),
      hint:text("6 N 伸長 @0 cm，可算出整組 k。角頻率 ω＝√(k/m)，到中央需四分之一週期，通過速率是 ω 乘起初離中央的距離。",d),
      axes,example:example(axes,valid),grips:()=>[pad(0,1,scoop),rail(2,release,gold)],
      draw([i,j,h],t){
        for(let column=0;column<4;column++){
          const [x]=bin(column,25),active=column===i;
          W(x,17,String(gram(column)),active?mint:dim,16);
          for(const side of [-1,1]){
            const edge=r=>[bin(column,r)[0]+side*12,bin(column,r)[1]];
            L(...edge(0),...edge(25),steel,1.5);
          }
          for(let u=0;u<=25;u++){
            const [sx,y]=bin(column,u);
            L(sx-9,y,sx+9,y,active&&u<=j?mint:steel,4);
          }
        }
        const [mx]=bin(i,0);
        P([[mx-10,192],[mx,201],[mx+10,192]],mint,2);
        W(96,221,text("每片 g"),mint,16);
        W(340,23,text("車重 @0 kg",n(mass(i,j),3)),ink,18);
        L(196,33,196,211,steel,2);
        const x=343+5*shift(h)*cos(PI*t/2);
        L(212,70,212,121,dim,6);L(212,121,470,121,steel,5);
        S(213,92,x-8,92,10,8,blue);
        L(343,53,343,139,mint,2,true);
        trolley(x,121,blue,28);R(x-12,79,24,24,steel,mint,3);
        R(x-9,100-.68*(j+1),18,.68*(j+1),mint,"none",1);
        L(release[h][0],60,release[h][0],78,gold,3);
        L(release[h][0],125,...release[h],gold,2,true);
        track(release,h,gold,11,9);
        W(343,212,shift(h)+" cm",gold,18);
      },
      live:q=>!shift(q[2])?"正好在中央，放手也不振動。":
        text("第一次過中央 @0 s，速率 @1 m/s。",reading(motion(q).t,time,.008,5),reading(motion(q).v,speed,.04,5)),
      judge(q){
        const ok=valid(q);
        return result(ok,!shift(q[2])?"留出一段位移，才有彈力使車起步。":
          !within(motion(q).t-time,.008)?"只拉遠放手點，過中央的時間會改變嗎？試換砝碼列，保留同樣片數。":
          ok?"左右出發都能配出同一節拍與速率，只有通過中央的速度方向相反。":
          "節拍已合。砝碼不變，改變起初的彈性位能來調整通過速率。");
      }
    };
  });

  kit.consequence.add("lever-machine","床板兩端的液壓柱",c=>{
    const [limit,stroke]=c.anchor.ys,[x,H]=[[20,6],[45,7.5],[24,9]][c.round];
    const area=k=>.4+.2*k;
    const axes=[axis("左柱接通數",5,3,i=>String(i+1)),axis("右柱接通數",5,3,j=>String(j+1)),
      scale("手壓泵面積",36,0,area,"cm²")];
    const check=([i,j,k])=>{
      const count=i+j+2,A=area(k);
      return {balance:60*(j+1)===x*count,arm:60*(j+1)/count,force:360*A/(3*count),height:stroke*A/(3*count)};
    };
    const valid=a=>{
      const {balance,force,height}=check(a);
      return balance&&force<=limit+1e-9&&within(height-H,.25);
    };
    const left=line(5,183,185,263,185),right=line(5,376,185,456,185),pump=seq(36,k=>[10+19*area(k),124]);
    return {
      ask:text("改用理想油壓。支點相距 60 cm，360 N 重物離左柱 @0 cm。拖兩閥接通每支 3 cm² 的活塞，再拉油泵的右壁改截面積。沿用手力上限和完整行程，水平升高 @1±0.25 cm。",x,H),
      hint:"等壓時每支活塞出力相同，先用力矩決定左右各接幾支。泵推出的油量，由所有接通的活塞分用。",
      axes,example:example(axes,valid),grips:()=>[rail(0,left),rail(1,right,blue),rail(2,pump,gold)],
      draw([i,j,k],t){
        const {force,height,arm,balance}=check([i,j,k]),lift=force<=limit&&balance?min(height,10)*5*t:0;
        const slope=force<=limit&&!balance?max(-.12,min(.12,(x-arm)*.006))*t:0;
        const y=u=>96-lift+(u-320)*slope;
        W(78,14,limit+" N",gold,16);W(78,35,stroke+" cm",ink,16);
        // The depth is fixed. The right wall sets the piston area
        // independently of the full stroke from the previous experiment.
        const x2=pump[k][0],centre=(x2+10)/2,cap=93+t*30;
        R(10,86,x2-10,66,bg,dim,2);
        R(11,cap+3,x2-12,147-cap,blue,"none",1);
        L(centre,62,centre,cap,ink,4);
        L(max(4,centre-13),62,centre+13,62,ink,5);
        L(10,cap,x2,cap,gold,5);
        L(x2,86,x2,152,gold,4);
        ticks(pump.map(([x])=>[x,166]),6,7);
        P([[14,152],[14,184],[168,184],[168,197]],blue,3);
        W(78,216,n(area(k))+" cm²",gold,17);
        L(162,15,162,225,steel,2);
        P([[162,197],[223,197],[416,197]],steel,4);
        L(190,y(190),449,y(449),steel,11);
        const load=223+193*x/60,cp=223+193*arm/60;
        A(load,y(load)-36,load,y(load)-5,ink,4);
        C(cp,y(cp),5,balance?mint:red,ink);
        W(230,20,x+" cm",ink,16);
        W(408,20,(60-x)+" cm",ink,16);
        for(const [val,port,clr] of [[i,left,mint],[j,right,blue]]){
          const X=port[0][0]+40;
          L(X,115,X,y(X),dim,9);R(X-18,112,36,36,steel,clr,4);
          for(const [index,[u]] of port.entries()){
            const col=index<=val?clr:steel;
            L(u,179,u,162,col,5);L(u,162,X,145,col,1.7);
          }
          P(port,steel,5);L(...port[0],...port[val],clr,4);
          W(X,218,"× "+(val+1),clr,19);
        }
      },
      live:q=>{
        const {force,arm,height}=check(q);
        return text("合推力離左柱 @0 cm。若水平，需手力 @1 N，全程升高 @2 cm。",n(arm),reading(force,0,limit,3),reading(height,H,.25,4));
      },
      judge(q){
        const ok=valid(q),{force,balance}=check(q);
        return result(ok,!balance?"兩端的油壓相同，支撐力未必相同。先讓合推力通過重物。":
          force>limit?"板能平衡，但手力不足。泵口縮小會改變手力，也會改變一次送出的油量。":
          ok?"左右分力配好了。泵每次推出的油量也正好能把整張板水平升到要求高度。":
          "板的左右已經平衡。接通的總面積越大，同一份油能升多高？");
      }
    };
  });

  kit.consequence.add("contact-pressure","把壓力差攤開來讀",c=>{
    const p=c.anchor.ys[0],[low,high]=[[7,43],[16,52],[35,67]][c.round];
    const theta=i=>2+i*2,back=j=>1.15*j;
    const axes=[scale("量管仰角",35,0,theta,"°"),scale("管頂背壓",72,0,back,"kPa")];
    // Large reservoir. A vertical rise of one centimetre balances 1 kPa.
    const read=([i,j],r)=>(r*p-back(j))/sin(rad(theta(i)));
    const valid=q=>within(read(q,.75)-low,2.5)&&within(read(q,1)-high,2.5);
    const tube=arc(35,44,178,168,-2,-72),valve=line(72,369,219,23,219);
    return {
      ask:text("壓板接大液槽。每升高 1 cm 平衡 1 kPa。抬量管、移砝碼調背壓，原力的 ¾ 與全力要分別指到沿管 @0、@1 cm 處，各容許 2.5 cm。",low,high),
      hint:text("原壓力 @0 kPa。液面鉛直高度看壓力減背壓。兩次都扣掉同一背壓，哪個操作才會改變兩液面沿管的間距？",p),
      axes,example:example(axes,valid),grips:()=>[rail(0,tube),rail(1,valve,gold)],
      draw([i,j],t){
        const u=rad(theta(i)),point=(h,k=0)=>[44+1.68*h*cos(u)+k*sin(u),178-1.68*h*sin(u)+k*cos(u)];
        const short=read([i,j],.75),full=read([i,j],1),clip=v=>min(100,max(0,v));
        L(25,178,252,178,steel,2,true);
        P(tube,steel,5);ticks(tube,5,7);
        L(44,178,...point(100),steel,18);
        L(44,178,...point(clip(short+(full-short)*t)),blue,9);
        for(const [height,goal,clr] of [[short,low,violet],[full,high,gold]]){
          L(...point(goal,-11),...point(goal,11),clr,2);
          const level=clip(height);
          C(...point(level),5,clr,bg,1);
          if(level!==height)A(...point(level?80:20),...point(level?94:6),clr,2);
        }
        R(12,167,32,21,steel,blue,3);R(12,158,32,7,ink);
        const [x,y]=valve[j];
        P([[435,82],[255,82],point(100)],dim,2);
        R(409,69,52,101,steel,dim,5);
        R(413,73,44,68-j*.45,blue,"none",2);
        L(435,142-j*.45,435,218,ink,4);
        L(410,142-j*.45,460,142-j*.45,gold,4);
        W(286,22,text("仰角 @0°",theta(i)),mint,17);
        W(395,22,"背壓",gold,16);W(394,47,n(back(j))+" kPa",gold,17);
        for(const [level,mark,clr] of [[short,"¾",violet],[full,"1",gold]]){
          const h=mark==="¾"?110:145;
          W(263,h,mark,clr,18);W(335,h,reading(level,mark==="¾"?low:high,2.5,1)+" cm",clr,15);
        }
        P([[354,234],[369,221],[384,234]],dim,2,steel,true);
        L(369,219,435,219,steel,5);
        P(valve,steel,5);ticks(valve,6,7);
        R(x-13,y-15,26,20,gold,dim,2);
      },
      live:q=>text("沿管換算　¾ 力 @0 cm，全力 @1 cm。管上只畫 0～100 cm。",reading(read(q,.75),low,2.5,4),reading(read(q,1),high,2.5,4)),
      judge(q){
        const ok=valid(q),gap=read(q,1)-read(q,.75);
        return result(ok,ok?"角度把鉛直高度換成沿管長度，背壓把兩個讀值一起移到尺上。":
          !within(gap-(high-low),5)?"兩記號間距還不對。同樣的鉛直高差，量管放平一點會跨過更多刻度嗎？":
          "間距接近了。調背壓時，兩次液面會一起往管口還是槽底移？");
      }
    };
  });

  kit.consequence.add("momentum-cons","連結車的彈簧解鎖器",c=>{
    const {x,ys:[u]}=c.anchor,m=2+x,[goal,apart]=[[1.2,3],[.5,9],[-.2,17]][c.round];
    const last=round(20*u),pos=i=>.2*i,stroke=j=>.02*j;
    const axes=[scale("離碰撞處的解鎖位置",last,2,pos,"m"),scale("預壓長度",44,3,stroke,"m"),
      choice("第二根同規格彈簧",["只用一根","並接兩根"])];
    const split=([i,j,k])=>{
      const impulse=stroke(j)*sqrt(200*(k+1)/(1/m+.25));
      const rear=u-impulse/m,front=u+impulse/4;
      return {rear,front,gap:(front-rear)*(4-pos(i)/u)};
    };
    const valid=a=>within(split(a).rear-goal,.06)&&within(split(a).gap-apart,.34);
    const key=line(last,58,204,58,32),plate=line(44,152,51,368,51);
    return {
      ask:text("從碰後連結開始計時。沿軌道放解鎖器，預壓 200 N/m 彈簧，可點扣並接第二根。瞬間分開後，後車速度要 @0±0.06 m/s，第 4 秒末兩車相距 @1±0.34 m。",goal,apart),
      hint:text("後車含貨 @0 kg、前車 4 kg。彈簧另行儲能，和碰撞損失分開算。用兩車速度相對 @1 m/s 的改變量，算動量與彈簧給的動能。",m,u),
      axes,example:example(axes,valid),grips:()=>[rail(0,key),rail(1,plate,gold),handle([2],431,89,a=>{a[2]=1-a[2];return a;},blue,{tap:true})],
      draw([i,j,k],t){
        const {rear,front}=split([i,j,k]),x=plate[j][0],T=4*t,s=pos(i)/u;
        W(59,11,n(pos(i))+" m",mint,16);W(290,18,text("壓縮 @0 m",n(stroke(j))),gold,17);
        track(key,i,mint,5,9);
        W(59,226,"0 m",dim,16);
        A(28,204,28,32,ink,2);
        C(58,204-43*T,6,blue);
        L(120,31,120,218,steel,2);
        P(plate,steel,3);ticks(plate,4,5);
        L(407,40,407,102,dim,7);L(x,39,x,102,gold,6);
        S(x,51,407,51,8,9,gold);
        S(k?x:x+17,89,407,89,8,9,k?blue:dim);
        if(!k)C(x+17,89,5,bg,dim);
        L(407,89,431,89,k?blue:dim,3);
        const run=max(0,T-s),center=T*u,Apos=center+run*(rear-u),Bpos=center+run*(front-u);
        const x0=min(0,4*u+(rear-u)*(4-s)),x1=max(4*u,4*u+(front-u)*(4-s)),plot=q=>156+280*(q-x0)/(x1-x0);
        L(147,173,450,173,steel,4);L(147,147,450,147,steel,2);
        L(plot(center),128,plot(center),186,dim,2,true);
        trolley(plot(Apos),173,mint,27);trolley(plot(Bpos),147,gold,27);
        C(plot(center),173,4,ink);
        W(218,212,m+" kg",mint,16);W(302,212,n(T,1)+" s",ink,16);W(394,212,"4 kg",gold,16);
      },
      live:q=>text("後車 @0 m/s，前車 @1 m/s。第 4 秒末相距 @2 m。",n(split(q).rear,4),n(split(q).front,4),n(split(q).gap,4)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"分開後質心仍沿著原路走。彈簧改變相對速度，解鎖處決定還能分開多久。":
          !within(split(q).rear-goal,.06)?"要改後車速度，移解鎖器有用嗎？留意同樣壓縮量下，多接一根會改變總儲能。":
          "後車速度對了。兩車都先以共同速度前進，剩下的時間才開始拉開距離。");
      }
    };
  });

  kit.consequence.add("impulse","移峰不改衝量",c=>{
    const {x:F,z:D,ys:[v]}=c.anchor,dv=5-v,[V,X]=[[4.9-.14*dv,11],[4.85-.45*dv,14],[5.1-.82*dv,17]][c.round];
    const part=i=>(1+i)/50,start=j=>j/4;
    const axes=[scale("脈衝開始到峰頂",48,0,i=>part(i)*D,"s"),scale("里程觸發器",74,0,start,"m")];
    const peak=i=>5-dv*part(i);
    // The impulse centroid is (D + time to peak)/3 after triggering.
    const end=([i,j])=>start(j)+5*D-dv*D*(2-part(i))/3;
    const valid=q=>within(peak(q[0])-V,.1)&&within(end(q)-X,.14);
    const plot=s=>60+15*s,top=line(48,22,50,262,50),trip=line(74,plot(0),175,plot(18.5),175);
    return {
      ask:text("車從 0 m 向右以 5 m/s 前進。把金色觸發器裝到車軌上，拖三角形峰頂改變施力時機。力最大時車速要 @0±0.1 m/s，脈衝結束時車在 @1±0.14 m。向右為正。",n(V),X),
      hint:text("移峰不改三角形面積，末速度仍是 @0 m/s。峰前面積占比等於峰前時間占比。算總位移時，可把整個衝量想成集中在三個頂點的平均時刻。",v),
      axes,example:example(axes,valid),grips:()=>[rail(0,top),rail(1,trip,gold)],
      draw([i,j],t){
        const x=top[i][0],p=part(i),u=17+250*t;
        W(141,17,text("向左 @0 N",F),mint,17);
        P(top,steel,3);ticks(top,5,5);
        P([[17,139],[x,50],[x,139]],mint,2,steel,true);
        P([[x,50],[267,139],[x,139]],blue,2);
        L(17,139,267,139,ink,2);
        const mean=17+250*(p+1)/3;
        L(mean,73,mean,149,gold,2,true);
        C(u,139-89*(t<p?t/p:(1-t)/(1-p)),5,ink);
        // Keep the velocity trace in register with the force sweep.
        const speed=s=>5-dv*(s<=p?s*s/p:1-(1-s)**2/(1-p));
        const point=s=>[296+166*s,91-7*speed(s)];
        L(296,91,462,91,dim,1.5);
        W(371,17,text("全寬 @0 s",D),ink,16);
        P(seq(40,r=>point(r/40)),blue,2.5);
        L(...point(p),point(p)[0],91,mint,1.5,true);
        C(...point(p),4,mint);C(...point(t),4,ink);
        W(379,44,reading(peak(i),V,.1)+" m/s",mint,16);
        L(286,32,286,139,steel,2);
        W(406,156,start(j).toFixed(2)+" m",gold,17);
        track(trip,j,gold,4,7);
        L(7,213,473,213,steel,5);
        L(plot(start(j)),180,plot(start(j)),218,gold,3);
        L(plot(end([i,j])),188,plot(end([i,j])),218,mint,3);
        L(plot(X),188,plot(X),218,blue,2,true);
        R(plot(start(j))-9,171,18,9,steel,gold,2);
        C(plot(X),213,5,bg,blue,2);
        W(60,227,"0 m",dim,15);W(406,177,"脈衝觸發點",gold,16);
        const integral=t<=p?t**3/(3*p):t-(1+p)/3+(1-t)**3/(3*(1-p));
        trolley(plot(start(j)+D*(5*t-dv*integral)),211,ink,22);
      },
      live:q=>text("力最大時 @0 m/s，結束時在 @1 m，末速度 @2 m/s。",n(peak(q[0]),3),n(end(q),4),v),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"兩個脈衝可有同一個末速度。速度在哪個時刻被改變，會反映在最後的位置上。":
          !within(peak(q[0])-V,.1)?"只看頂點左邊的三角形。峰越晚到，這一段已經拿走多少向右動量？":
          "峰前衝量對了。保持脈衝形狀，移動觸發位置，整段運動會一起平移。");
      }
    };
  });

  kit.consequence.add("multistage-rocket","換酬載，重配兩級燃料",c=>{
    const [sum,diff]=c.anchor.ys,m=[.8,1.2,1.6][c.round],first=(sum-diff)/2,last=(sum+diff)/2;
    const total=(i,j)=>6+.2*(i+7*j),upper=k=>1+.1*k;
    const axes=[axis("組內多加幾格",6,0),
      axis("加滿幾組",8,0),scale("留給第二級",40,36,upper,"t")];
    const boost=([i,j,k])=>{
      const tank=m+.4+upper(k);
      return [2*Math.log((m+1.3+total(i,j))/(tank+.9)),3*Math.log(tank/(m+.4))];
    };
    const valid=q=>within(boost(q)[0]-first,.032)&&within(boost(q)[1]-last,.04);
    // The saved indices still advance by 0.2 t and 1.4 t. Read their
    // sum directly on the vessel including the 6 t reserve.
    const supply=seq(62,k=>[20+23*(6+.2*k),52,k%7,Math.floor(k/7)]);
    const fill=line(40,228,149,398,149);
    return {
      ask:text("酬載 @0 t，一、二級空殼各 0.9、0.4 t。拖上方油槽活塞選總量，從 6 t 起每格加 0.2 t，七格一組。火箭第二級的油槽已放大，拖隔板分油。兩級增速各回到原值，容許 0.032、0.04 km/s。",m),
      hint:"先用總增速和相差量還原各段。排氣速率仍為 2、3 km/s，每段增速為排氣速率乘 ln(燃燒前質量／燃燒後質量)。一級燒完才拋殼。",
      axes,example:example(axes,valid),grips:()=>[pad(0,1,supply),rail(2,fill,gold)],
      draw([i,j,k],t){
        const fuel=total(i,j),u=upper(k),lower=fuel-u;
        const end=supply[i+7*j][0],divider=fill[k][0];
        W(102,18,text("共 @0 t",n(fuel)),mint,18);
        W(336,18,"6 t  +  0.2 t →",dim,16);
        R(16,34,432,36,bg,dim,6);
        R(20,39,23*lower,26,blue,"none",1);
        R(end-23*u,39,23*u,26,gold,"none",1);
        L(end,34,end,70,mint,6);
        ticks(supply.map(([x])=>[x,76]),7,7);
        L(20,76,158,76,steel,3);L(158,33,158,84,ink,1.5,true);
        W(89,102,"I  "+n(lower)+" t",blue,17);
        W(304,102,"II  "+n(u)+" t",gold,17);
        W(439,101,m+" t",ink,16);
        P([[42,132],[17,123],[17,175],[42,166]],dim,2,steel,true);
        R(41,124,138,50,bg,blue,5);
        R(45,128,7.35*lower*t,42,blue,"none",2);
        R(182,124,224,50,bg,gold,5);
        R(185.5,128,42.5*u*t,42,gold,"none",2);
        P([[407,124],[454,142],[463,149],[454,156],[407,174]],ink,1.8,steel,true);
        L(divider,121,divider,177,ink,5);
        ticks(fill.map(([x])=>[x,184]),5,7);
        L(181,116,181,190,dim,1.5,true);
        const dv=boost([i,j,k]);
        W(98,213,reading(dv[0],first,.032,3)+" km/s",blue,17);
        W(309,213,reading(dv[1],last,.04,3)+" km/s",gold,17);
      },
      live:q=>text("第一級增速 @0 km/s，第二級 @1 km/s。",...boost(q).map((v,i)=>reading(v,i?last:first,i?.04:.032,5))),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"酬載改了，各級燃料的噸數也得改，才能保留原本的燃燒前後質量比。":
          !within(boost(q)[1]-last,.04)?"先從第二級倒推。它不再背著一級空殼，熄火時還有哪些質量？":
          "第二級已合格。保持分給它的燃料不變，改總油量，再看第一級要推著多少質量。");
      }
    };
  });

  kit.consequence.add("crumple-zone","等束帶拉緊才減速",c=>{
    const {x:M,z:T,ys:[,stop]}=c.anchor,A0=14/T,m=M*(.04+.01*c.round),goal=[.35,.52,.63][c.round];
    const slack=i=>(i+1)/200,radius=j=>2+.1*j,load=j=>12/radius(j);
    const axes=[scale("束帶自由放長",48,1,slack,"m"),scale("束帶捲筒半徑",60,47,radius,"cm")];
    const test=([i,j])=>{
      const t=sqrt(2*slack(i)/A0),b=1000*load(j)/m,time=t+14/b;
      // If the cargo ceases to gain on the moving rig, the strap
      // cannot keep pulling it backwards. End at first equal speed.
      if(time<T)return {t,b,early:true,time:t*b/(b-A0),gap:slack(i)*b/(b-A0)};
      return {t,b,early:false,time,gap:14*t+98/b-stop};
    };
    const valid=q=>{
      const {early,time,gap}=test(q);
      return !early&&time<=T+.01+1e-9&&within(gap-goal,.022);
    };
    const pin=line(48,53,26,53,214),drum=seq(60,j=>[152+4.8*j,155-4.6*radius(j)]);
    return {
      ask:text("試車臺維持原減速。@0 kg 滑箱同速出發，往下拉左邊繩圈留鬆量，沿錐筒移動束帶選半徑。拉緊後制動力矩固定 120 N·m。箱子要比臺車晚 0～0.010 s 停，多走 @1±0.022 m。",n(m),goal),
      hint:text("束帶拉緊前滑箱仍是 14 m/s。用臺車減速度 @0 m/s² 和鬆量算這段時間。力矩除以半徑是拉力，再算煞停時間。",n(A0,3)),
      axes,example:example(axes,valid),grips:()=>[rail(0,pin),rail(1,drum,gold)],
      draw([i,j],t){
        const {time,b,t:on,gap}=test([i,j]),clock=time*t,r=min(T,clock);
        const shift=14*clock-.5*b*max(0,clock-on)**2-(14*r-A0*r*r/2);
        const zoom=228/max(goal,gap),u=185+zoom*shift;
        W(184,17,text("車臺 @0 s 停",T),ink,16);
        W(386,17,n(m)+" kg",ink,17);
        R(111,91,338,10,steel,dim,4);
        C(126,70,16,steel,blue);
        const sag=clock<on?17*sqrt(max(0,1-shift/slack(i))):0;
        P([[126,61],[(u+110)/2,61+sag],[u-16,61]],clock<on?dim:gold,3);
        L(185,34,185,95,dim,1.5,true);
        L(185+zoom*goal,31,185+zoom*goal,95,blue,3,true);
        R(u-17,48,34,41,mint,ink,4);
        L(u,41,u,89,ink,2);
        // Changing the two free vertical runs sets the slack.
        const y=pin[i][1];
        ticks(pin,4,7);
        L(25,13,81,13,dim,5);
        L(39,14,39,y-9,mint,3);L(67,14,67,y-9,mint,3);
        P([[39,y-9],[43,y-2],[53,y],[63,y-2],[67,y-9]],mint,3);
        P([[152,145.8],[440,118.2],[440,191.8],[152,164.2]],dim,2,steel,true);
        for(const h of [-.48,0,.48])L(152,155+9.2*h,440,155+36.8*h,dim,1.4,true);
        const [bx,by]=drum[j];
        L(123,155,458,155,dim,2,true);L(bx,by,bx,310-by,gold,8);
        L(152,146,440,118,ink,2);ticks(drum,10,7);
        W(146,224,text("鬆量 @0 m",n(slack(i),3)),mint,16);
        W(353,221,n(radius(j))+" cm · "+n(load(j),3)+" kN",gold,16);
      },
      live:q=>{
        const {early,time,gap}=test(q);
        return early?text("第 @0 s 箱和車已同速，車還在動，束帶會先鬆開。",n(time,5)):
          text("滑箱晚 @0 s 停，多走 @1 m。",reading(time-T,.005,.005,5),reading(gap,goal,.022,5));
      },
      judge(q){
        const {early,time,t}=test(q),ok=valid(q);
        return result(ok,text("@0 s 後才拉緊。",n(t,4))+
          (early?"拉力太早把相對速度消掉了。鬆開的帶子不能繼續往後拉。":
          time>T+.01?"箱子停得太晚。縮短等待或調高拉力，再看兩個停點的差。":
          ok?"幾乎同時停，滑箱卻多走一段。那是兩條速度曲線之間的面積。":
          "停車時間合適。先放長束帶再加大拉力，路程會變長還是變短？"));
      }
    };
  });

  kit.consequence.add("skateboard-push","兩人滑開後傳球",c=>{
    const {x:push,ys:[v]}=c.anchor,T=[1.5,2,2.5][c.round];
    const delay=k=>k/10,ux=i=>(1+i)/2,uy=j=>.49*(5+j);
    const axes=[scale("相對甲往右拋",27,0,ux,"m/s"),scale("往上拋",15,12,uy,"m/s"),scale("鬆手後等多久",30,29,delay,"s")];
    const time=([,j,k])=>delay(k)+2*uy(j)/9.8,range=([i,j])=>ux(i)*2*uy(j)/9.8;
    const gap=t=>v*(push/2+t),error=q=>range(q)-gap(time(q));
    const valid=q=>within(time(q)-T,.01)&&within(error(q),.12);
    const stick=(i,j)=>[40+i*6.45,147-6.4*j],aim=seq(27,i=>seq(15,j=>[...stick(i,j),i,j])).flat();
    const send=line(30,251,192,452,192);
    return {
      ask:text("兩人從同一處互推，鬆手才計時。抓箭頭選甲相對自己拋球的速度，移發球扣選時刻。球要在 @0±0.01 s 回到手高，離右方同伴不超過 0.12 m。忽略球的反衝。",T),
      hint:text("互推 @0 s 時，分離速率從 0 增至 @1 m/s，已拉開一段。從甲看，球在空中的時間是往上初速的兩倍除以 9.8。",push,v),
      axes,example:example(axes,valid),grips:()=>[pad(0,1,aim),rail(2,send,gold)],
      draw([i,j,k],t){
        const a=[i,j,k],flight=time(a)-delay(k),clock=t*time(a),now=max(0,clock-delay(k));
        W(120,19,text("從甲看 m/s"),mint,17);
        for(let v=0;v<=27;v+=3)L(...stick(v,0),...stick(v,15),steel,1);
        for(let v=0;v<=15;v+=3)L(...stick(0,v),...stick(27,v),steel,1);
        A(33.55,179,224,179,dim,2);A(33.55,179,33.55,36,dim,2);
        A(33.55,179,...stick(i,j),mint,4);
        W(125,214,"("+n(ux(i))+",  "+n(uy(j))+")",mint,18);
        L(230,35,230,209,steel,2);
        const z=194/max(3,range(a),gap(time(a))),ball=u=>[255+ux(i)*z*u,135-17*(uy(j)*u-4.9*u*u)];
        W(359,19,text("@0 s 接球",T),ink,16);
        L(248,135,461,135,dim,1.6,true);
        P(seq(32,k=>ball(flight*k/32)),blue,2);
        for(const [x,clr] of [[255,mint],[255+gap(clock)*z,gold]]){
          R(x-10,156,20,4,clr);C(x,129,5,clr);L(x,135,x,155,clr,3);L(x-6,135,x+6,135,clr,3);
        }
        C(...ball(now),5,ink,blue);
        track(send,k,gold);
        W(351,218,text("等 @0 s",delay(k)),gold,17);
      },
      live:a=>text("球在 @0 s 回到手高，比同伴往右 @1 m。",n(time(a),3),n(error(a),4)),
      judge(a){
        const ok=valid(a);
        return result(ok,!within(time(a)-T,.01)?"橫向速度不影響滯空。先讓等候和飛行的時間加起來對上接球時刻。":
          ok?"把相對速度和鬆手時已有的間距一起算進去，就能在滑動中接到球。":
          error(a)>0?"球飛過同伴。想縮短水平距離又不改接球時刻，箭頭的哪個分量可以單獨改？":
          "時刻正確。從甲看，同伴等球時一直遠離。能否更早出手，讓球在空中多走一段？");
      }
    };
  });

  kit.consequence.add("potential","把彈射球送進斜槽",c=>{
    const {z,ys:[H]}=c.anchor,G=H-z;
    const [x,A0]=[[.45*G+.15,51],[.62*G+.17,30],[1.22*G+.15,49]][c.round];
    const target=round(50*x)/50,tolerance=n(.082*G,4),step=Math.ceil(G*5-1e-8)/100;
    const height=i=>(i+1)*step,theta=j=>18+4*j;
    const axes=[scale("板心高於管口",Math.floor(.9*G/step+1e-8)-1,0,height,"m"),scale("反彈板仰角",12,1,theta,"°")];
    const shot=([i,j])=>{
      const h=height(i),v=sqrt(19.6*(G-h)),u=v*sin(2*rad(theta(j))),w=-v*cos(2*rad(theta(j)));
      const down=sqrt(w*w+19.6*h),flight=(down+w)/9.8;
      return {u,w,h,flight,range:u*flight,angle:Math.atan2(down,u)*180/PI};
    };
    const valid=q=>within(shot(q).range-target,tolerance)&&within(shot(q).angle-A0,3.5);
    const y=i=>202-90*height(i)/G,guide=seq(axes[0].last,i=>[40,y(i)]);
    // The pin is at a fixed horizontal offset. It slides in a slot on
    // the back of the reflector. For a fixed tilt the two supports rise
    // together. The equal angle settings are not equally spaced heights.
    const support=i=>seq(12,j=>[146.5,y(i)-47.5*Math.tan(rad(theta(j)))]);
    return {
      ask:text("彈簧回原長處是管口。左夾升降整塊板，上下移右銷改變板的斜度。球在光滑板完全彈性反射，回到管口高度時須在右方 @0±@1 m，速度向下偏離水平 @2±3.5°。",target,tolerance,A0),
      hint:text("不放板時，球還能從管口上升 @0 m。扣掉板高後的位能差決定撞板速率。板斜 θ 時，反射方向從鉛直向下往右轉 2θ。",n(G)),
      axes,example:example(axes,valid),grips:([i])=>[rail(0,guide),rail(1,support(i),gold)],
      draw([i,j],t){
        const {u,w,h,flight,range,angle}=shot([i,j]),p=support(i),s=90/G,q=rad(theta(j));
        const ball=r=>[99+s*u*r*flight,202-s*(h+w*r*flight-4.9*(r*flight)**2)];
        W(247,16,text("管口上方 @0 m",n(height(i))),mint,16);
        track(guide,i,mint,4);
        L(40,y(i),99,y(i),mint,3);
        L(99,202,99,y(i),dim,2,true);
        R(78,202,42,26,steel,dim);
        S(99,227,99,203,4,11,blue);
        L(64,202,325,202,ink,1.5,true);
        L(99+(target-tolerance)*s,202,99+(target+tolerance)*s,202,mint,7);
        // Both clips are behind the mirror. The visible solid gold
        // face at the pivot is the only place the incoming ball hits.
        P([[40,y(i)],[40,12],[146.5,12],[146.5,p[0][1]]],steel,3);
        track(p,j,gold,3,6);
        L(99,y(i),...p[j],dim,5);
        L(99,y(i),...p[j],bg,1.5,true);
        L(99-10*cos(q),y(i)+10*sin(q),99+38*cos(q),y(i)-38*sin(q),gold,5);
        C(99,y(i),4,bg,mint,2);
        C(...p[j],6,gold,ink,2);
        P(seq(40,n=>ball(n/40)),blue,2.5);
        C(...ball(t),5,ink,blue);
        L(334,39,334,217,steel,2);
        W(407,23,theta(j)+"°",gold,18);
        L(355,84,461,84,dim,2);
        A(355,84,355+93*cos(rad(A0)),84+93*sin(rad(A0)),mint,4);
        A(355,84,355+84*cos(rad(angle)),84+84*sin(rad(angle)),blue,3);
        W(403,190,reading(angle,A0,3.5,1)+"°",blue,17);W(403,217,reading(range,target,tolerance,3)+" m",blue,17);
      },
      live:q=>text("落點在右方 @0 m，進槽俯角 @1°。",reading(shot(q).range,target,tolerance,5),reading(shot(q).angle,A0,3.5,4)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"板高改變撞板速率，板角改變速度分配。回到管口高度時，總速率仍跟離開管口時一樣。":
          shot(q).angle<A0-3.5?"進槽太平。總速率相同，水平分量要怎樣改，才能更陡地入槽？":
          !within(shot(q).angle-A0,3.5)?"先看右圖。進槽太陡時，要給球更多水平速度。升高板會增加還是減少撞板速率？":
          "俯角合適。板角分居 45° 兩邊時，水平速度可以相同，反彈後的飛行時間呢？");
      }
    };
  });

  kit.consequence.add("energy-forms","照亮電池，也替水加熱",c=>{
    const [light,heat]=c.anchor.ys,E=[105,170,220][c.round],Q=890-2*E;
    const switches=["1 份導熱片","2 份導熱片","4 份導熱片","8 份導熱片"];
    const axes=[scale("照到電池的比例",50,4,i=>2*i,"%"),
      ...switches.map((name,k)=>choice(name,["散到空氣","接到水槽"],1-k%2))];
    const parts=([,a,b,d,e])=>a+2*b+4*d+8*e;
    const electric=q=>light*q[0]/100,water=q=>light-2*electric(q)+heat*parts(q)/15;
    const valid=q=>within(electric(q)-E,6)&&within(water(q)-Q,10);
    const shade=line(50,31,91,275,91),y=k=>44+50*k;
    const ports=seq(3,k=>[[439,y(k)],[345,y(k)]]);
    return {
      ask:text("均勻照明。移分界，左側光能一半發電一半散掉，右側全進水槽。把四片導熱片的接頭接到左邊水槽或右邊空氣，分配 15 份廢熱。要發電 @0±6 J、水吸熱 @1±10 J。",E,Q),
      hint:text("每片上是份數。先從 @0 J 光能分出發電需要的光。水槽已從剩餘光得到多少熱？再決定要接入 @1 J 廢熱中的幾份。",light,heat),
      axes,example:example(axes,valid),
      grips:()=>[rail(0,shade),...ports.map((stops,k)=>rail(k+1,stops,gold))],
      draw(q,t){
        const x=shade[q[0]][0];
        W(153,18,text("光 @0 J",light),ink,16);
        R(28,38,250,11,gold,dim,4);
        for(let r=0;r<16;r++){
          const u=38+15.3*r;
          L(u,52,u,80,u<x?blue:gold,2);
          C(u,52+27*t,3,u<x?blue:gold);
        }
        if(x>31)R(31,89,x-31,27,blue,dim,2);
        if(x<275)R(x,89,275-x,27,steel,gold,2);
        for(let r=1;31+11*r<x;r++)L(31+11*r,94,31+11*r,112,dim,1.5);
        L(x,55,x,121,mint,3);
        W(96,139,"E = "+n(electric(q))+" J",blue,17);
        W(217,139,2*q[0]+" %",mint,17);
        R(28,161,270,46,steel,blue,5);
        R(31,165,264*min(1,water(q)/(light+heat)),38,blue,"none",3);
        W(164,223,text("入水 @0 J",n(water(q),1)),ink,16);
        W(348,16,text("熱 @0 J",heat),gold,16);
        L(314,44,314,195,blue,4);
        L(295,186,314,186,blue,4);
        for(let k=0;k<4;k++){
          const h=y(k),on=q[k+1]===1;
          const target=ports[k][on?1:0][0],tone=on?blue:dim;
          L(315,h,345,h,on?blue:steel,3+k);
          A(439,h,468,h,on?steel:ink,2+k*.75);
          C(345,h,6,bg,blue,2);C(439,h,6,bg,ink,2);
          C(392,h,6,gold,ink);
          L(392,h,target,h,tone,5+k);
          C(392+(target-392)*t,h,3,gold);
          W(393,h-16,String(2**k),gold,16);
        }
        W(395,225,parts(q)+" / 15",gold,17);
      },
      live:q=>text("發電 @0 J。水從光得 @1 J，回收廢熱 @2 J，共 @3 J。",n(electric(q)),n(light-2*electric(q)),n(heat*parts(q)/15,3),n(water(q),3)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"電池收到的光比發出的電多。回收燈的廢熱能幫水加熱，卻不會增加發電量。":
          !within(electric(q)-E,6)?"右邊的導熱片只能改變熱去向。先調電池照到的光，再算發電量。":
          water(q)>Q?"水槽收到太多。哪一片現在接著水槽？把它斷開後，少掉的熱是否恰當？":
          "發電量合適。水槽還缺的熱，能由哪幾片導熱片一起補上？");
      }
    };
  });

  kit.consequence.add("hydroelectric-power","尾水池的噴泉",c=>{
    const {x:flow,ys:[P0]}=c.anchor,[H,f]=[[10,.2],[14,.3],[16,.35]][c.round],Q=f*flow;
    const radius=i=>4+i/4,power=j=>round(40*1.045**j)/10;
    const axes=[scale("噴嘴半徑",54,53,radius,"cm"),scale("分給水泵的電力",72,2,power,"%")];
    const jet=([i,j])=>{
      const area=PI*(radius(i)/100)**2,energy=.8*power(j)*P0/100;
      const v=Math.cbrt(2*energy/area);
      return {q:v*area,h:v*v/19.6,v};
    };
    const valid=a=>within(jet(a).q-Q,.05*Q)&&within(jet(a).h-H,.58);
    const jaw=line(54,85.2,197,305.25,197),motor=arc(72,385,113,80,120,420);
    return {
      ask:text("尾水池蓄水充足，用水力發電帶動泵，80% 供泵電力變成水柱動能。拉噴嘴、轉分電盤，流量要 @0 m³/s（±5%），噴高 @1±0.58 m。不計進水速度和空阻。",n(Q,3),H),
      hint:text("噴高 h 決定出口速率 v，v²＝19.6h。截面積乘 v 才是流量。每秒噴 1 m³ 水就是 1000 kg，供電來自原本的 @0 kW。",P0),
      axes,example:example(axes,valid),grips:()=>[rail(0,jaw),rail(1,motor,gold)],
      draw([i,j],t){
        const {q,h}=jet([i,j]),u=91/max(H,h),r=radius(i)*1.6;
        W(93,16,reading(q,Q,.05*Q,4)+" m³/s",ink,15);
        W(231,16,reading(h,H,.58)+" m",blue,15);
        W(385,12,power(j)+" %",gold,16);
        L(33,124-u*H,220,124-u*H,dim,1.5,true);
        L(31,124,31,124-u*H,mint,2);
        L(32,124-u*h,222,124-u*h,blue,1.3,true);
        L(224,124-u*h,224,124-u*H,ink,2);
        C(224,124-u*h,4,blue);
        R(25,121-u*H,11,6,mint);
        R(58,124,151,15,steel,dim);
        P([[80,141],[133-r,124],[133+r,124],[186,141]],mint,2,bg,true);
        for(let index=0;index<9;index++){
          const x=133+r*(index-4)*.225,b=(t+index/9)%1;
          L(x,122,x,124-h*u,index%2?steel:blue,2);
          C(x,123-h*u*(2*b-b*b),3,blue);
        }
        L(133-r,124,133+r,124,mint,3);
        P([[210,132],[253,132],[253,100],[308,100]],steel,7);
        A(265,100,300,100,blue,3);
        const edge=jaw[i][0];
        L(133,141,20,186,dim,1,true);L(133+r,141,edge,186,dim,1,true);
        L(20,175,20,211,ink,2,true);
        R(20,188,edge-20,18,blue,"none",0);
        R(edge,188,318-edge,18,steel,mint,2);
        ticks(jaw,4,7);
        W(134,226,text("半徑 @0 cm",radius(i)),mint,17);
        C(385,113,59,bg,dim);
        for(let h=0;h<8;h++){
          const a=PI*(h/4+2*t*power(j)/100);
          P([[385,113],[385+53*cos(a),113+53*sin(a)],[385+40*cos(a+.4),113+40*sin(a+.4)]],steel,1,steel,true);
        }
        P(motor,steel,6);ticks(motor,6,7);
        if(j)P(motor.slice(0,j+1),gold,2);
        // Show the actual share of power inside the calibrated dial.
        P(arc(36,385,113,65,-90,-90+3.6*power(j)),mint,3);
        L(385,113,...motor[j],gold,3);C(385,113,8,steel,gold);
        W(388,220,n(P0*power(j)/100,2)+" kW",gold,17);
      },
      live:q=>{
        const s=jet(q);
        return text("噴速 @0 m/s，流量 @1 m³/s，噴高 @2 m。",n(s.v,3),reading(s.q,Q,.05*Q,6),reading(s.h,H,.58,4));
      },
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"同一部泵，大噴嘴能送出更多水，水卻不一定到得更高。水柱的質量流率和速度都要算。":
          !within(jet(q).h-H,.58)?"先盯著高度線。功率不變時，每秒送出的水越多，每公斤分到的動能越少。":
          "高度到了。要保持速率又改流量，噴口面積和分給泵的功率需要怎麼一起改？");
      }
    };
  });

  kit.consequence.add("centripetal","讓偏重的轉盤不再晃",c=>{
    const {x:r,z:w,ys:[M]}=c.anchor,[g,theta]=[[20,130],[35,35],[30,295]][c.round];
    const axes=[scale("外圈配重方位",71,3,i=>5*i,"°"),scale("內圈配重方位",71,3,i=>5*i,"°")];
    // Force on the shaft, in mN. The original rotating plug is locked
    // to the disc, so its outward load equals the measured hanging weight.
    const vector=(f,a)=>[f*cos(rad(a)),f*sin(rad(a))];
    const sum=(x,y)=>[x[0]+y[0],x[1]+y[1]];
    const sensor=vector(g*.2*w*w,theta),start=sum([M*9.8,0],sensor);
    const weights=seq(71,i=>vector(20*w*w,5*i));
    const total=([i,j])=>sum(sum(start,weights[i]),weights[j]);
    const valid=q=>hypot(...total(q))<=40+1e-9;
    const rings=[.625,.4].map(radius=>arc(71,122,120,172*radius,0,-355));
    return {
      ask:text("把塞固定在轉盤原半徑、0° 處，另在 0.20 m、@0° 加 @1 g 探頭。維持角速度，沿外、內兩圈移動配重，讓軸承受的合力不超過 40 mN。從右逆時針量。",theta,g),
      hint:text("塞子對軸的作用力相當於原掛重 @0 g 的重量。外圈 32 g、0.625 m，內圈 50 g、0.40 m。兩圈的 mr 相同，夾角會怎樣影響合力？",M),
      axes,example:example(axes,valid),grips:()=>[rail(0,rings[0]),rail(1,rings[1],gold)],
      draw([i,j],t){
        for(const k of [0,1]){
          C(122,120,k?68.8:107.5,bg,steel,5);ticks(rings[k],6,6);
        }
        L(122,120,122+r*172,120,blue,4);C(122+r*172,120,8,blue,ink);
        const pin=[122+34.4*cos(rad(theta)),120-34.4*sin(rad(theta))];
        L(122,120,...pin,violet,3);C(...pin,6,violet,ink);
        for(const [k,arm,clr] of [[0,i,mint],[1,j,gold]]){
          L(122,120,...rings[k][arm],clr,1.5,true);C(...rings[k][arm],11,bg,clr,2);
        }
        C(122,120,6,steel,ink);
        W(294,19,"32 g · "+5*i+"°",mint,16);
        W(410,19,"50 g · "+5*j+"°",gold,16);
        const chain=[[0,0],[M*9.8,0],start,sum(start,weights[i]),total([i,j])];
        const cx=chain.map(v=>v[0]),cy=chain.map(v=>v[1]);
        const scale=145/max(max(...cx)-min(...cx),max(...cy)-min(...cy),1);
        const plot=([x,y])=>[356+scale*(x-(max(...cx)+min(...cx))/2),116-scale*(y-(max(...cy)+min(...cy))/2)];
        for(let u=0;u<4;u++)A(...plot(chain[u]),...plot(chain[u+1]),[blue,violet,mint,gold][u],2.6);
        C(...plot(chain[0]),5,bg,ink);
        const net=chain[4],rot=2*PI*t;
        C(...plot(net),4,valid([i,j])?mint:red);
        const force=net[0]*cos(rot)-net[1]*sin(rot);
        L(253,217,331,217,steel,3);C(292+35*force/(M*9.8+(g*.2+40)*w*w),217,5,ink);
        W(402,217,reading(hypot(...net),0,40,1)+" mN",ink,16);
      },
      live:q=>text("軸上合力 @0 mN，圖示方位的右、上分量為 @1、@2 mN。",reading(hypot(...total(q)),0,40,3),...total(q).map(v=>n(v,2))),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"四色箭頭接近閉合。兩個配重可對調方位，因為它們需要的向心力一樣大。":
          "先看藍、紫兩力合起來指哪裡。兩配重一起轉會改合力方向，分開轉能改變合力大小。");
      }
    };
  });

  kit.consequence.add("rotation","螺旋凸輪接合飛輪",c=>{
    const [w,angle]=c.anchor.ys,[speed,goal]=[[2.6,60],[3.2,210],[3.8,335]][c.round];
    const radius=j=>.08+.04*j,when=i=>rad(15*i)/w;
    const axes=[scale("斷電後再轉幾度接合",72,30,i=>15*i,"°"),scale("兩顆配重半徑",20,3,radius,"m")];
    const slower=j=>w/(1+2*radius(j)**2);
    const phase=([i,j],t)=>angle+w*min(when(i),t)+slower(j)*max(0,t-when(i));
    const position=q=>(phase(q,4)*180/PI)%360;
    const valid=q=>within(slower(q[1])-speed,.12)&&within((position(q)+540-goal)%360-180,5);
    const arm=line(20,366+.08*110,119,366+.88*110,119);
    const spiral=seq(72,i=>{
      const r=35+69*i/72;
      return [120+r*sin(rad(15*i)),120-r*cos(rad(15*i))];
    });
    return {
      ask:text("從正上方順時針起轉。斷電後繼續轉，移螺旋槽插銷，讓靜止的輕桿瞬間接合。調兩端各 2 kg 的配重半徑。接合後 @0±0.12 rad/s，斷電 4 s 時指向 @1±5°。",speed,goal),
      hint:text("轉盤原本已轉 @0 rad。接合前每轉 15° 就前進一格。接合時角動量守恆，慣量從 2 增到 2＋4r² kg·m²。",angle),
      axes,example:example(axes,valid),grips:()=>[rail(0,spiral),rail(1,arm,gold)],
      draw([i,j],t){
        P(spiral,steel,6);ticks(spiral,6,6);
        if(i)P(spiral.slice(0,i+1),mint,2);
        const travel=min(i,4*t*w/rad(15)),r=35+69*travel/72;
        L(120,120,120+r*sin(rad(15*travel)),120-r*cos(rad(15*travel)),mint,2);
        C(120,120,6,steel,mint);
        W(37,15,15*i+"°",mint,17);
        W(55,220,n(when(i),2)+" s",ink,15);
        C(366,119,100,bg,steel,3);
        const aim=s=>[366+100*sin(s),119-100*cos(s)],u=phase([i,j],4*t);
        P(seq(10,h=>aim(rad(goal-5+h))),mint,7);
        for(const a of [0,90,180,270])C(...aim(rad(a)),3,ink);
        const x=arm[j][0];
        L(269,119,463,119,steel,8);ticks(arm,5,8);
        R(732-x-7,110,14,18,gold,ink,3);
        C(x,119,9,gold,ink);
        A(366,119,...aim(u),4*t>=when(i)?blue:dim,3);
        C(366,119,5,ink);
        W(280,16,text("目標 @0°",goal),mint,16);
        W(447,16,n(radius(j))+" m",gold,16);
        W(366,229,n(slower(j),3)+" rad/s",blue,15);
      },
      live:q=>text("斷電 @0 s 後接合，降至 @1 rad/s。第 4 秒末指向 @2°。",n(when(q[0]),4),n(slower(q[1]),4),n(position(q),3)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"同樣的配重，接合越晚，在原轉速下多走的角度就越多。整圈之後還可能再次對準。":
          !within(slower(q[1])-speed,.12)?"先把角速度調對。只移插銷，接合後的總轉動慣量有變嗎？":
          "轉速合適。沿槽多走一格，是從慢轉的時間拿一點回來快轉，最後會多出整整 15° 嗎？");
      }
    };
  });

  kit.consequence.add("kepler-orbits","遠日點的第一聲回波",c=>{
    const {x:a,z:e,ys:[T,q]}=c.anchor,A0=[20,138,247][c.round];
    // Use the recorded orbital period. Freeze the ephemeris during
    // each short radio round trip. 1 AU is 500 light-seconds here.
    const far=2*a-q,phase=rad(A0+180*T),ex=cos(phase),ey=sin(phase);
    const distance=hypot(far+ex,ey),direction=(360+Math.atan2(-ey,-far-ex)*180/PI)%360;
    const heading=i=>4.5*i,gate=j=>800+40*j;
    const axes=[scale("地球天線指向",79,66,heading,"°"),scale("往返收訊窗中心",80,4,gate,"s")];
    const error=i=>(heading(i)+540-direction)%360-180;
    const valid=([i,j])=>within(error(i),3)&&within(gate(j)-1000*distance,25);
    const dish=arc(79,387,96,74,0,-355.5),slot=line(80,27,202,453,202);
    return {
      ask:text("探測器現在在右方近日點，地球在 @0°，一年逆時針繞一圈。等探測器到遠日點，轉地球天線瞄準（±3°），再拖收訊窗接回波（±25 s）。正右為 0°。",A0),
      hint:"從近日到遠日經過半個公轉週期。地球軌道半徑 1 AU，遠日距加近日距等於長軸。訊號單程每 AU 約 500 s，傳播時兩者當作不動。",
      axes,example:example(axes,valid),grips:()=>[rail(0,dish),rail(1,slot,gold)],
      draw([i,j],t){
        const X=u=>178+56*u,Y=v=>98-56*v,phi=rad(heading(i)),x=X(ex),y=Y(ey);
        C(178,98,56,bg,steel,2);
        P(seq(80,k=>[X(a*(cos(PI*k/40)-e)),Y(a*sqrt(1-e*e)*sin(PI*k/40))]),dim,2,"none",true);
        C(178,98,8,gold,ink);
        C(X(q),98,5,bg,dim);C(X(-far),98,6,violet,ink);
        C(X(cos(rad(A0))),Y(sin(rad(A0))),5,bg,blue);
        const path=seq(120,k=>[x+2*k*cos(phi),y-2*k*sin(phi)]).filter(([u,v])=>u>=17&&u<290&&v>=29&&v<=177);
        A(x,y,...path[path.length-1],mint,3);
        C(x,y,6,blue,ink);
        W(112,14,text("遠日點時地球 @0°",n((A0+180*T)%360,2)),blue,16);
        C(387,96,74,bg,steel,5);ticks(dish,5,7);
        const rim=(u,v)=>[387+u*cos(phi)+v*sin(phi),96-u*sin(phi)+v*cos(phi)];
        P(seq(24,k=>rim((k-12)**2/6-19,3*(k-12))),mint,5);
        A(387,96,...dish[i],mint,3);C(...rim(12,0),5,ink);
        W(287,17,heading(i)+"°",mint,16);
        P(slot,steel,8);ticks(slot,5,8);L(slot[j][0],188,slot[j][0],214,gold,8);
        C(27+t*426,202,4,ink);
        W(58,224,"800 s",dim,15);W(237,225,gate(j)+" s",gold,17);W(418,224,"4000 s",dim,15);
      },
      live:([i,j])=>text("天線 @0°，收訊窗 @1～@2 s，對應單程距離中心 @3 AU。",heading(i),gate(j)-25,gate(j)+25,n(gate(j)/1000,3)),
      judge([i,j]){
        const ok=valid([i,j]);
        return result(ok,ok?"瞄準的是從地球指向探測器的連線。公轉決定兩端位置，光速把距離換成回波時間。":
          !within(error(i),3)?"波束偏離探測器。用實心藍點當起點，瞄準紫點。空心藍點是半個探測器週期以前的地球。":
          gate(j)<1000*distance?"回波還沒到。檢查是從地球還是太陽量距離，以及有沒有算回程。":
          "開窗前回波就到了。地球和探測器在太陽同一側時，該把兩個日距直接相加嗎？");
      }
    };
  });
})(window.ProbeLab);
