/* A second instrument for paired readings (P) and threshold brackets (T).
   Only the verified observation and the new conditions enter these models. */
(function(kit) {
  "use strict";
  const {axis,choice,line,handle}=kit.inquiry;
  // Match the largest touch hit radius of the 480-unit diagram. Releasing
  // a carried part far beyond the apparatus leaves the old setting intact.
  const rail=(index,points,color,reach=34)=>({...kit.inquiry.rail(index,points,color),reach});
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
  // never against this witness. The largest instrument has only a few thousand stops.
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

  kit.consequence.add("projectile","同一條落地線，兩個側靶",c=>{
    const [lo,hi]=c.rows,Rx=lo.ys[0];
    // A level launch rail moves transverse to the range. Divide each
    // measured range by its forward speed. Only y has extra acceleration.
    const flight=q=>q.ys[0]/(14*cos(rad(q.x))),T=[flight(lo),flight(hi)];
    const targets=[[.65,-.8],[-.55,1],[.68,1.05]][c.round];
    const u=i=>(i-20)/10,f=i=>(i-16)/10;
    const axes=[scale("發球臺橫移速度",40,20,u,"m/s"),scale("側推加速度",32,16,f,"m/s²")];
    const shift=([i,j],t)=>u(i)*t+.5*f(j)*t*t;
    const miss=(a,k)=>shift(a,T[k])-targets[k];
    const valid=a=>within(miss(a,0),.08)&&within(miss(a,1),.15);
    const base=line(40,47,209,47,39),fan=line(32,434,196,434,52);
    return {
      ask:text("俯視，上為正。兩種仰角都從橫向 0 m 以相對臺車 14 m/s 發射。拖臺車定橫移速度。沿右側風道移擋片，選恆定側推的方向與大小。低拋靶 @0±0.08 m，高拋靶 @1±0.15 m。",...targets),
      hint:text("射程 @0 m 除以前進分速，就知道側推多久。橫移速度造成的偏移與時間成正比，側推那一份呢？",Rx),
      axes,example:example(axes,valid),grips:()=>[rail(0,base),rail(1,fan,gold)],
      draw(a,t){
        const [i,j]=a,x=93,w=228,peak=f(j)?max(0,min(T[1],-u(i)/f(j))):0;
        const h=max(1,...targets.map(abs),abs(shift(a,peak)),...T.map(r=>abs(shift(a,r))))+.09;
        const y=d=>124-78*d/h;
        W(19,39,"＋",mint,18);W(19,209,"−",mint,18);
        P(base,steel,9);ticks(base,5,9);
        R(30,113,34,22,steel,mint,4);
        L(64,124,93,124,steel,7);A(47,124,...base[i],mint,4);
        L(68,124,333,124,dim,1.5,true);C(x,124,4,ink);
        L(x+w,40,x+w,205,dim,3);
        W(205,19,text("射程 @0 m",Rx),ink,18);
        W(99,20,n(u(i),1)+" m/s",mint,16);
        W(208,224,text("低 @0°　高 @1°",lo.x,hi.x),blue,16);
        for(const k of [1,0]){
          const color=k?gold:blue,pos=s=>[x+w*s,y(shift(a,s*T[k]))];
          P(seq(32,r=>pos(r/32)),color,2.3);
          const d=y(targets[k]);
          R(x+w-7,d-5,14,10,bg,color,2);
          C(...pos(min(1,t*T[1]/T[k])),4,color,bg,1);
        }
        W(407,23,"側推",gold,17);W(406,221,n(f(j),1)+" m/s²",gold,16);
        // Opposing streams are mutually exclusive. At the centre the
        // gate is shut, and reversing the offset reverses the side force.
        const bore=fan[j][1];
        R(414,43,38,162,bg,dim,5);ticks(fan,4,10);
        L(407,124,459,124,dim,2);
        L(434,124,434,bore,gold,4);
        L(414,bore,453,bore,gold,7);
        for(const dir of [-1,1]){
          const y=124+dir*56,on=f(j)*dir<0;
          P([[354,y],[365,y+dir*14],[385,y+dir*14],[396,y]],dim,1.5,on?blue:steel,true);
          if(on){
            A(375,124,375,124+dir*(11+abs(f(j))*24),gold,3);
            for(let k=0;k<4;k++)C(359+32*(k%2),124+dir*(9+41*((t+k/4)%1)),2.5,blue);
          }
        }
      },
      live:a=>text("橫向落點　低拋 @0 m，高拋 @1 m。",...T.map((r,k)=>reading(shift(a,r),targets[k],k?.15:.08,3))),
      judge(a){
        const ok=valid(a);
        return result(ok,text("滯空約 @0 和 @1 s。低拋偏差 @2 m，高拋偏差 @3 m。",...T.map(r=>n(r,3)),reading(miss(a,0),0,.08,3),reading(miss(a,1),0,.15,3))+
          (ok?"同射程卻不同時落地，側推在高拋時更明顯。":"臺車速度會帶進兩球。要改變兩球的分離程度，試著調側推再修正臺車。"));
      }
    };
  });

  kit.consequence.add("motion-sensor","不混在一起的三聲",c=>{
    const [a,b]=c.rows,echo=(a.ys[0]+b.ys[0])/2,quiet=[7,10,15][c.round];
    const ceiling=round(echo+2*quiet)+1,depth=i=>.17*(i+1),period=i=>25+i;
    const axes=[scale("板到後牆",20,3,depth,"m"),scale("發聲週期",38,0,period,"ms")];
    const gap=([i,j])=>{
      const d=2000*depth(i)/340;
      return [d,period(j)-echo-d];
    };
    const valid=a=>period(a[1])<=ceiling&&min(...gap(a))>=quiet-1e-9;
    const first=34+5.5*echo,wall=line(20,first+5.5,66,first+115.5,66);
    const X=q=>22+6.8*q,timer=line(38,X(25),153,X(63),153);
    return {
      ask:text("板停在兩筆相同讀數的位置，部分聲音可穿過。移後牆，拖下圖金色脈衝選下次發聲。板回音、牆回音、下次發聲依序至少隔 @0 ms，週期不超過 @1 ms。聲速 340 m/s，各面只反射一次。",quiet,ceiling),
      hint:"板可透聲。從板到牆再回板要多走兩段，別把那段時間重複算進下一次發聲。",
      axes,example:example(axes,valid),grips:()=>[rail(0,wall),rail(1,timer,gold)],
      draw(a,t){
        const [i,j]=a,end=wall[i][0],second=echo+gap(a)[0],rx=X(0);
        R(12,44,22,43,steel,blue,4);
        for(let q=0;q<3;q++)L(17,51+q*8,27,51+q*8,blue,2);
        W(86,18,text("板 @0 ms",echo),blue,16);
        W(229,18,"後牆",mint,16);
        L(first,35,first,90,blue,4,true);L(end,34,end,92,mint,7);
        L(34,53,end,53,mint,2,true);
        A(first,76,34,76,blue,2.5);A(end,86,34,86,mint,2.5);
        const u=t*second;
        for(const [x,d,col] of [[end,second,mint],[first,echo,blue]]){
          if(u<=d)C(34+(x-34)*(1-abs(2*u/d-1)),u<d/2?53:col===mint?86:76,4,col);
        }
        P(wall,dim,1);ticks(wall.map(([x])=>[x,102]),5,5);
        W(208,126,n(depth(i),2)+" m",mint,17);
        const next=period(j),space=next-second,at=X(next);
        W(371,19,"Δt₁ = "+n(second-echo)+" ms",mint,16);
        W(371,49,"Δt₂ = "+n(space)+" ms",ink,16);
        R(308,73,126,36,bg,gold,6);W(371,91,next+" ms",gold,18);
        P(timer,steel,3);ticks(timer,5,5);
        L(at,153,at,197,gold,1.8,true);
        // First and second echo gaps share the timebase of the trace.
        for(const [a,b,h,color] of [[echo,second,183,mint],[second,next,172,gold]]){
          const s=X(a),z=X(b);
          L(s,h,z,h,color,2);L(s,h-3,s,h+3,color,2);L(z,h-3,z,h+3,color,2);
        }
        const play=X(t*second);L(play,151,play,195,dim,1.5,true);
        L(rx,195,X(64),195,dim);
        for(let k=0;k<=60;k+=5)L(X(k),195,X(k),k%10?201:205,dim,2);
        for(const [q,col,h] of [[0,ink,31],[echo,blue,26],[second,mint,19],[period(j),gold,36]]){
          P([[X(q)-4,195],[X(q),195-h],[X(q)+4,195]],col,2.5);
        }
        W(38,219,"發聲",ink,16);W(221,219,"板 → 牆",mint,16);W(406,219,"下次發聲",gold,16);
      },
      live:a=>text("板到牆的回音差 @0 ms。牆回音在 @1 ms，下次發聲在 @2 ms。",n(gap(a)[0]),n(echo+gap(a)[0]),period(a[1])),
      judge(a){
        const [p,q]=gap(a);
        if(q<0)return result(false,text("下次已經發聲，牆回音還要等 @0 ms 才到。",-n(q)));
        const ok=valid(a);
        return result(ok,text("兩段間隔 @0、@1 ms。",n(p),n(q))+(ok?"兩個回音都能分開，也趕得上下次發聲。":period(a[1])>ceiling?"週期過長，會漏掉取樣。":p<quiet-1e-9?"板和牆的回音太接近。":"牆回音離下次發聲太近。"));
      }
    };
  });

  kit.consequence.add("reaction-time","在濕地上分開停車",c=>{
    // All seams are after the two 0.8 s reaction phases. Only the dry
    // stopping distance still left at the seam changes its scale.
    const [a,b]=c.rows,stop=c.rows.map(r=>r.ys[0]);
    const goal=[[43.3,51.5],[40,45.9],[42.5,49.3]][c.round];
    const edge=i=>30+i*.25,brake=j=>5-.1*j;
    const axes=[scale("濕地起點",36,36,edge,"m"),scale("濕地減速大小",25,0,brake,"m/s²")];
    const end=([i,j],k)=>min(stop[k],edge(i))+max(0,stop[k]-edge(i))*5/brake(j);
    const valid=z=>goal.every((x,k)=>within(end(z,k)-x,.25));
    const X=m=>25+15*(m-30),seam=line(36,X(30),77,X(39),77);
    const spray=line(25,444,187,444,51);
    return {
      ask:text("兩趟都可能在煞車途中換路面。移動分界，提起右側閘門增加灑水量，觀察濕地減速。乾地仍為 5 m/s²。讓 @0 和 @1 m/s 的車各停在 @2、@3 m，容許 0.25 m。",a.x,b.x,...goal),
      hint:"乾地本來還要走幾公尺才停？到分界時剩下的動能不會跳變。改用較小的減速度，看看剩下這段會變成幾倍。",
      axes,example:example(axes,valid),grips:()=>[rail(0,seam),rail(1,spray,gold)],
      draw(z,t){
        const [i,j]=z,s=X(edge(i));
        W(99,21,text("濕地從 @0 m 開始",edge(i)),mint,16);
        W(336,17,text("減速 @0 m/s²",n(brake(j))),gold,16);
        track(seam,i,mint,4);ticks(spray,5,11);
        R(425,43,38,150,bg,blue,4);
        const level=spray[j][1];
        if(j)R(429,level,30,187-level,blue,"none",2);
        R(431,47,26,level-43,steel,dim,2);
        L(422,level,466,level,gold,4);
        L(425,187,415,187,blue,3);L(415,187,415,54,blue,3);
        L(415,54,s,54,blue,3);
        for(let k=0;k<16;k++){
          const x=s+(405-s)*(k+.5)/16;
          L(x,54,x,60,steel,3);
          if(j)C(x,63+15*((t*2+k/4)%1),1+1.8*j/25,blue);
        }
        A(s,85,s,205,mint,2);
        for(let k=0;k<2;k++){
          const y=125+k*59,e=end(z,k),r=goal[k],d=stop[k],color=k?gold:blue;
          R(17,y-18,388,23,steel,dim);
          R(s,y-17,404-s,21,"#244d68","none",0);
          for(let u=s+7;u<402;u+=15)L(u,y-16,u-6,y+3,blue,1.1);
          R(X(r)-4,y-25,8,33,bg,mint,2);
          L(X(d),y-27,X(d),y+7,ink,2,true);
          // Playback starts at the wet boundary or the original stop,
          // whichever the car reaches first.
          const center=X(min(d,edge(i))+(e-min(d,edge(i)))*t*(2-t));
          trolley(center,y,color,27);C(center,y-11,3,ink);
          W(42,y+19,c.rows[k].x+" m/s",color,15);
          W(332,y+19,text("目標 @0 m",r),mint,15);
        }
        W(211,226,"虛線是原停點",ink,16);
      },
      live:z=>text("新停點 @0、@1 m。兩車相隔 @2 m。",n(end(z,0),3),n(end(z,1),3),n(end(z,1)-end(z,0),3)),
      judge(z){
        const ok=valid(z);
        return result(ok,text("兩車多走 @0、@1 m。",...stop.map((d,k)=>n(end(z,k)-d,3)))+(ok?"分界改變剩餘煞車距離，濕地把它按比例放大。":
          edge(z[0])>=stop[0]?"慢車在分界前就能停，灑再多水也沒用。":
          abs(end(z,1)-end(z,0)-goal[1]+goal[0])>.5?"兩車間距不合。都進入濕地後，哪個控制會改變這段間距？":"間距接近了，試著讓兩部車一起早點或晚點遇到濕地。"));
      }
    };
  });

  kit.consequence.add("chase-and-meet","兩次並排之間的空中接力",c=>{
    const [a,b]=c.rows,span=10*(b.x-a.x),r=[31.5,39.6,46.5][c.round],when=[4.25,5.3,5][c.round];
    const angle=i=>2.5*i,speed=j=>8+j/2;
    const axes=[scale("檢查艇方位",32,4,angle,"°"),scale("一秒航程",24,23,speed,"m")];
    const schedule=([i,j])=>{
      const first=a.x+r/speed(j),last=first+hypot(span-r*cos(rad(angle(i))),r*sin(rad(angle(i))))/speed(j);
      return [first,last];
    };
    const valid=z=>schedule(z).every((t,k)=>within(t-[when,b.x][k],.08));
    const ox=24,oy=196,unit=min(4.3,161/r),ex=ox+span*unit;
    const buoy=arc(32,ox,oy,unit*r,0,-80),run=line(24,401,142,401,46);
    return {
      ask:text("後車等速 10 m/s。無人機在第一次並排時取貨，@0 s 經過檢查艇，第二次並排時送達。沿半徑 @1 m 的弧移艇，右圖設一秒航程。全程等速率，瞬時轉向，兩次容許 0.08 s。",when,r),
      hint:"從原車的兩次並排時刻算出兩個接力點的距離。第一段只能靠速率準時，移艇會改變哪一段的長度？",
      axes,example:example(axes,valid),grips:()=>[rail(0,buoy),rail(1,run,gold)],
      draw(z,t){
        const [i,j]=z,[bx,by]=buoy[i],[f,e]=schedule(z),u=a.x+(e-a.x)*t;
        W(138,17,text("艇距 @0 m",r),mint,16);
        R(13,188,269,18,steel,"none",3);L(ox,oy,ex,oy,ink,1.8,true);
        P([[ox,oy],[bx,by],[ex,oy]],blue,2.4);
        C(ox,oy,6,bg,blue);C(ex,oy,6,bg,gold);
        track(buoy,i,mint,5,4);
        P([[bx-14,by+5],[bx+14,by+5],[bx+9,by+11],[bx-8,by+11]],mint,1.6,steel,true);
        const f1=min(1,(u-a.x)/(f-a.x)),f2=max(0,(u-f)/(e-f));
        C(ox+(bx-ox)*f1+(ex-bx)*f2,oy+(by-oy)*f1+(oy-by)*f2,5,gold,bg);
        W(46,223,a.x+" s",blue,16);W(ex,223,b.x+" s",gold,16);
        L(297,17,297,220,steel,1.5);
        W(387,17,"一秒航程",gold,16);
        A(401,207,...run[j],gold,4);P(run,steel,5);ticks(run,4,7);
        for(let k=0;k<=20;k+=4)W(354,206-8*k,k+" m",dim,15);
        const y=206-speed(j)*8;
        for(const x of [382,420]){
          L(401,y,x,y,blue,2);C(x,y,7,bg,blue,2);
        }
      },
      live:z=>text("空速 @0 m/s。到艇 @1 s，送達 @2 s。",speed(z[1]),...schedule(z).map(t=>n(t,3))),
      judge(z){
        const [t,u]=schedule(z),ok=valid(z);
        return result(ok,text("兩次並排之間相隔 @0 m，無人機第二段飛 @1 m。",span,n((u-t)*speed(z[1])))+(ok?
          "兩個時刻都對得上，繞路仍能交棒。":!within(t-when,.08)?
          "第一段的路長不變，先讓無人機準時到艇。":u>b.x?"到艇準時，後段太遠。":"到艇準時，還有時間多飛一段。"));
      }
    };
  });

  kit.consequence.add("inertia","切掉氣墊的那一段",c=>{
    const [a,b]=c.rows,T=b.x,D=2*(b.ys[0]-a.ys[0])/(b.x*b.x-a.x*a.x);
    const [lag,dv]=[[5.59,2.6],[3.36,1.4],[3.19,1.85]][c.round];
    const off=i=>.2+.05*i,on=j=>2.2+.05*j;
    const axes=[scale("切斷氣墊",28,0,off,"s"),scale("恢復氣墊",28,28,on,"s")];
    const diff=([i,j],t=T)=>{
      const q=max(0,t-off(i)),r=max(0,t-on(j));
      return [D*(q*q-r*r)/2,D*(q-r)];
    };
    const valid=z=>within(diff(z)[0]-lag,.08)&&within(diff(z)[1]-dv,.05);
    const ox=112,oy=119,point=t=>[ox+82*sin(2*PI*t/T),oy-82*cos(2*PI*t/T)];
    const p=seq(28,i=>point(off(i))),q=seq(28,j=>point(on(j)));
    return {
      ask:text("兩車初速 6 m/s。拖凸輪兩端，只在亮弧時關掉一車的氣墊，恢復原阻力。其餘時間無阻力。@0 s 時讓它落後 @1±0.08 m，速率少 @2±0.05 m/s。",T,lag,dv),
      hint:"從兩次落後的距離推算減速度。斷電時間同樣長，早點斷電或晚點斷電，哪一次到終點會落後更多？",
      axes,example:example(axes,valid),grips:()=>[rail(0,p),rail(1,q,gold)],
      draw(z,t){
        const [i,j]=z;
        C(ox,oy,82,bg,steel,12);
        P(seq(48,k=>point(off(i)+(on(j)-off(i))*k/48)),violet,10);
        ticks(p,4,8);ticks(q,4,8);
        const [x,y]=point(t*T);
        A(ox,oy,x,y,ink,2.5);C(ox,oy,5,ink);
        for(let j=0;j<8;j++)C(...point(T*j/8),2.6,ink);
        W(ox,16,T+" s",ink,16);W(ox,222,a.x+" s",ink,16);
        for(let k=0;k<2;k++){
          const dy=75+k*61,u=T*t,loss=k?diff(z,u)[0]:0;
          L(238,dy,457,dy,steel,7);
          const X=s=>240+s*8.7;
          if(k){
            L(X(6*off(i)),dy+14,X(6*on(j)-diff(z,on(j))[0]),dy+14,violet,5);
            L(X(6*T-lag),dy-24,X(6*T-lag),dy+5,gold,2,true);
          }
          trolley(X(6*u-loss),dy,k?gold:blue,28);
        }
        W(347,24,"全程開啟",blue,16);
        W(346,179,text("斷電 @0～@1 s",n(off(i)),n(on(j))),violet,16);
        W(347,211,text("末速 @0 m/s",n(6-diff(z)[1])),ink,17);
      },
      live:z=>text("斷電 @0 s。落後 @1 m，速率差 @2 m/s。",n(on(z[1])-off(z[0])),n(diff(z)[0],4),n(diff(z)[1])),
      judge(z){
        const [d,v]=diff(z),ok=valid(z);
        return result(ok,text("阻力使速度每秒少 @0 m/s。",n(D))+(ok?"通電後速度不再降低，但速度差還在，兩車會繼續分開。":
          !within(v-dv,.05)?"末速差沒對上。先看弧長代表幾秒。":d>lag?"速差已合，落後太多。把整段斷電延後。":"速差已合，落後不夠。讓速差提早出現。"));
      }
    };
  });

  kit.consequence.add("table-hanger","讓磁軌幫木塊起步",c=>{
    const [still,run]=c.rows,m=still.x,M=4+m;
    const sliding=9.8*run.x-(4+run.x)*run.ys[0],drive=9.8*m-sliding;
    const [first,second]=[[.97,1.34],[1.47,1.63],[1.55,1.64]][c.round];
    const labels=["磁軌斷電","磁軌通電"],length=i=>.2+.025*i;
    const axes=[scale("磁軌長度",28,1,length,"m"),...[3,6,12].map(f=>choice(text("@0 N 電磁鐵",f),labels))];
    const state=([i,a,b,d])=>{
      const lift=3*a+6*b+12*d,L=length(i),start=m*9.8>.4*(4*9.8-lift)+1e-9;
      const r=(drive+.3*lift)/M,q=drive/M,u=start?sqrt(2*r*L):0,v=start?sqrt(u*u+2*q*(1-L)):0;
      return {L,lift,r,q,u,v};
    };
    const valid=z=>{
      const {u,v}=state(z);
      return within(u-first,.035)&&within(v-second,.025);
    };
    const trackEnd=line(28,90,58,286,58),x0=34;
    return {
      ask:text("換回 @0 kg 籃。點電磁鐵上拉含鐵片的 4 kg 木塊，拖磁軌末端。由靜止放手，出磁軌 @1±0.035 m/s，走完 1 m 時 @2±0.025 m/s。μₛ＝0.4，μₖ＝0.3。",m,first,second),
      hint:text("從 @0 kg 籃及其加速度反推原動摩擦。磁力只減輕木塊壓地的力。離開磁軌後，摩擦力會立刻回到最大靜摩擦力嗎？",run.x),
      axes,example:example(axes,valid),
      grips:()=>[rail(0,trackEnd),...[1,2,3].map((k,i)=>handle([k],61+106*i,184,z=>{z[k]=1-z[k];return z;},gold,{tap:true}))],
      draw(z,t){
        const {L:len,lift,r,q,u,v}=state(z),end=x0+280*len;
        const t1=u/r,time=t*(t1+(v-u)/q),tail=max(0,time-t1);
        const d=time<=t1?.5*r*time*time:len+u*tail+.5*q*tail*tail,x=x0+280*d;
        W(151,20,text("向上 @0 N　磁軌 @1 m",lift,n(len,3)),mint,17);
        R(x0,49,end-x0,18,steel,mint,4);P(trackEnd,dim,1);ticks(trackEnd,4,5);
        L(x0,109,349,109,steel,7);C(348,106,11,bg,dim);
        L(x,95,348,95,ink);L(359,106,359,117+60*d,ink);
        R(x-13,81,26,25,steel,blue,3);
        L(x-10,84,x+10,84,ink,3);
        if(lift&&d<len)A(x,98,x,73,mint,3);
        if(lift)for(let k=0;k<5;k++){const u=x0+(k+.5)*(end-x0)/5;L(u,68,u,77,mint,1+lift/12,true);}
        R(342,117+60*d,34,21,steel,gold,3);
        W(418,160,m+" kg",gold,16);
        L(end,77,end,126,mint,2,true);L(314,75,314,126,gold,2,true);
        W(311,140,"1 m",gold,15);
        for(let k=1;k<=3;k++){
          const u=61+106*(k-1);
          const tone=z[k]?gold:dim;
          R(u-39,166,78,33,steel,tone,5);
          L(u-29,182,u+29,182,bg,11);
          for(let q=-2-k;q<=2+k;q++){
            const x=u+5*q;
            L(x-2,170,x+2,196,tone,2.4);
          }
          for(const offset of [-31,31]){
            R(u+offset-3,162,6,40,bg,tone,2);
            C(u+offset,158,3,z[k]?mint:steel);
          }
          if(z[k])P([[u-31,157],[u-22,149],[u+22,149],[u+31,157]],mint,1.6);
          W(u,222,(3*2**(k-1))+" N",z[k]?gold:dim,16);
        }
      },
      live:z=>{
        const {lift,u,v}=state(z);
        return lift?text("上拉 @0 N，出磁軌 @1 m/s，終點 @2 m/s。",lift,n(u,4),n(v,4)):"仍在靜摩擦範圍，籃停在原位。";
      },
      judge(z){
        const {lift,u,v}=state(z),ok=valid(z);
        if(!lift)return result(false,"原籃的拉力剛好能被靜摩擦平衡。哪個裝置能降低正向力？");
        return result(ok,text("離軌後從 @0 加速到 @1 m/s。",n(u,4),n(v,4))+(ok?"起步要破靜摩擦，滑動後原籃就足以繼續拉動。":
          !within(v-second,.025)?"全程速率變化還不合。上拉力與磁軌長度一起決定少損失多少功。":"終點已合，改成短而強或長而弱，看看離軌那一刻。"));
      }
    };
  });

  kit.consequence.add("friction","一箱不動，一箱斜走",c=>{
    const [weak,strong]=c.rows,angle=[40,52,25][c.round],side=i=>i/2;
    const axes=[scale("向左拉力",20,20,side,"N"),scale("向上拉力（俯視）",20,0,side,"N")];
    const test=([i,j],q=strong)=>{
      const x=q.x-side(i),y=side(j),force=hypot(x,y),rest=force<=9.8+1e-9;
      const direction=Math.atan2(y,x)*180/PI;
      return {x,y,force,rest,direction,distance:rest?0:(force-strong.ys[0])/4};
    };
    const valid=z=>{
      const d=test(z);
      return test(z,weak).rest&&d.distance>=1.18-1e-9&&within(d.direction-angle,1.5);
    };
    const left=line(20,108,170,18,170),up=line(20,150,128,150,38);
    return {
      ask:text("俯視。向右推 2 kg 箱子 @0、@1 N，兩次另加同一對拉力。拖測力計，讓輕推時不動，重推時朝右偏上 @2±1.5°，1 s 至少走 1.18 m。最大靜摩擦力 9.8 N。",weak.x,strong.x,angle),
      hint:"先把推力和兩個拉力合成，再決定摩擦力。靜止時摩擦力能轉向，滑動時摩擦力沿運動反向。",
      axes,example:example(axes,valid),grips:()=>[rail(0,left),rail(1,up,gold)],
      draw(z,t){
        const [i,j]=z,lo=test(z,weak),hi=test(z);
        W(68,19,"水平拉力",ink,16);W(378,19,"重推一秒",blue,16);
        S(left[i][0],170,133,170,6,5,mint);S(150,up[j][1],150,154,6,5,gold);
        ticks(left,5,6);ticks(up,5,6);
        R(133,154,34,32,steel,dim,4);
        for(const [p,col] of [[lo,violet],[hi,blue]]){
          L(150+8*p.x,170,150+8*p.x,170-8*p.y,dim,1.5,true);
          A(150,170,150+8*p.x,170-8*p.y,col,3);
        }
        W(84,213,n(side(i))+" N",mint,17);W(222,85,n(side(j))+" N",gold,17);
        L(285,24,285,219,steel,2);
        const loc=(th,d)=>[316+43*d*cos(rad(th)),184-43*d*sin(rad(th))];
        L(316,184,459,184,dim,2);
        for(const th of [angle-1.5,angle+1.5])L(...loc(th,1.18),...loc(th,3.25),mint,2);
        P(arc(12,316,184,43*1.18,-angle-14,-angle+14),mint,2);
        const [x,y]=loc(hi.direction,hi.distance*t*t);
        L(316,184,x,y,blue,2,true);C(316,184,4,ink);
        R(x-8,y-8,16,16,steel,blue,3);
        W(376,217,text("目標 @0°",angle),mint,16);
      },
      live:z=>{
        const p=test(z,weak),q=test(z);
        return text("輕推時外加力合量 @0 N。",n(p.force,3))+(q.rest?"重推也未起動。":text("重推走 @0 m，朝右偏上 @1°。",n(q.distance,3),n(q.direction,3)));
      },
      judge(z){
        const p=test(z,weak),q=test(z),ok=valid(z);
        if(!p.rest)return result(false,"輕推也會滑。兩個方向都在用同一份靜摩擦力上限。");
        if(q.rest)return result(false,"兩次都能靠靜摩擦平衡。比較合力長度和靜摩擦上限。");
        return result(ok,text("滑動後動摩擦力 @0 N，重推時剩餘合力 @1 N。",strong.ys[0],n(q.force-strong.ys[0],3))+
          (ok?"兩次加的拉力完全一樣，摩擦力的作用方式卻不同。":q.distance<1.18?"方向對了也可能走不遠，先檢查加速度。":"偏角取決於兩個分量的比例，沿著箱子的斜線比較。"));
      }
    };
  });

  kit.consequence.add("wall-friction","不用夾具的旋轉展板",c=>{
    const [lo,hi]=c.rows,T=[.95,1.22,1.47][c.round];
    const mu=(hi.ys[0]-lo.ys[0])/(hi.x-lo.x),weight=hi.x*mu-hi.ys[0];
    const radius=i=>.5+.1*i,sweep=j=>96+4*j;
    const axes=[scale("直筒內半徑",10,3,radius,"m"),scale("半秒轉角",28,2,sweep,"°")];
    const reading=([i,j])=>{
      const w=2*rad(sweep(j)),N=2*radius(i)*w*w;
      return {N,period:2*PI/w,reserve:mu*N-weight};
    };
    const valid=z=>{
      const p=reading(z);
      return p.N<=55+1e-9&&p.reserve>=-1e-9&&within(p.period-T,.04);
    };
    const cx=122,cy=120,arm=line(10,93,120,35,120),phase=arc(28,cx,cy,102,6,118);
    return {
      ask:text("讓原本的 2 kg 展板隨直筒內壁等速轉，撤去夾具仍不滑落。拉筒壁改半徑，沿外圈定半秒轉角。每圈 @0±0.04 s，正向力不超過 55 N。",T),
      hint:"從兩筆餘量反推夾力每增加 1 N 多出多少摩擦上限。改成繞圈後，讓展板轉彎的正向力來自筒壁。",
      axes,example:example(axes,valid),grips:()=>[rail(0,arm),rail(1,phase,gold)],
      draw(z,t){
        const [i,j]=z,r=58*radius(i),a=rad(sweep(j)*t-90),x=cx+r*cos(a),y=cy+r*sin(a);
        C(cx,cy,r,bg,mint,5);L(cx,cy,cx-r,cy,mint,3);ticks(arm,2,5);
        L(cx,cy,cx,19,dim,1.8,true);
        P(arc(44,cx,cy,102,-90,sweep(j)-90),gold,3);
        P(phase,steel,4);ticks(phase,4,6);
        L(cx,cy,...phase[j],gold,1.6,true);
        A(x,y,cx+r*.35*cos(a),cy+r*.35*sin(a),blue,3);
        C(cx,cy,5,ink);C(x,y,8,steel,blue);
        W(355,22,"側視",ink,17);
        const p=reading(z),y0=90+min(65,max(0,-p.reserve*3)*t*t);
        R(318,44,16,147,steel,dim,1);
        R(335,y0-23,33,46,steel,blue);
        A(351,y0,351+p.N*.62,y0,blue,3);
        A(357,y0,357,y0+42,ink,3);
        A(338,y0,338,y0-42*min(1,mu*p.N/weight),mint,3);
        W(421,53,n(p.N,1)+" N",blue,17);W(419,185,"19.6 N",ink,16);
        W(344,221,text("一圈 @0 s",n(p.period,3)),gold,17);
      },
      live:z=>text("半徑 @0 m，半秒 @1°，一圈 @2 s。壁面正向力 @3 N。",n(radius(z[0])),sweep(z[1]),n(reading(z).period,4),n(reading(z).N,3)),
      judge(z){
        const {N,period,reserve}=reading(z),ok=valid(z);
        return result(ok,text("最大靜摩擦力扣掉重量，餘量 @0 N。",n(reserve,3))+
          (ok?"向心力足夠，實際向上的靜摩擦力仍只抵銷重量。":reserve<0?"展板需要的向心力太小，壓不夠緊。":N>55?"展板不滑，筒壁卻受力過大。":period>T?"一圈太久，先增加半秒轉角。":"一圈太快，先減少半秒轉角。"));
      }
    };
  });

  kit.consequence.add("atwood","滑輪座上的兩條秤線",c=>{
    // Calibrate off the apparatus, so changing the scale cannot accelerate
    // its suspension. Two equal rope tensions load the running axle.
    const [a,b]=c.rows,free=a.ys[0]+b.ys[0],locked=9.8*(a.x+b.x);
    const [y,d]=[[185,26],[245,32],[305,40]][c.round],target=[y-d,y];
    const turns=i=>i+1,zero=j=>15*j;
    const axes=[axis("有效圈數",29,0,i=>text("@0 圈",turns(i))),scale("零線向下",17,17,zero,"mm")];
    const marks=([i,j])=>[free,locked].map(F=>zero(j)+.1*turns(i)*F);
    const valid=z=>marks(z).every((p,k)=>within(p-target[k],7));
    const pin=line(29,31,154,223,154),rest=line(17,285,45,285,126.6);
    return {
      ask:text("把滑輪運轉、鎖住靜止時的軸荷重分別掛上校驗秤，輪重不計。移夾子選圈數，每圈每 N 伸長 0.1 mm。調空秤零線，讓讀數依序為 @0、@1 mm，各容許 7 mm。",...target),
      hint:"兩盤對調後張力相同。運轉中的輪座承受幾股繩的拉力？鎖住靜止後，兩股張力還相同嗎？",
      axes,example:example(axes,valid),grips:()=>[rail(0,pin),rail(1,rest,gold)],
      draw(z,t){
        const [i,j]=z,p=pin[i][0],start=rest[j][1],Y=u=>45+.32*u;
        W(126,17,"輪座荷重",ink,16);
        C(122,67,23,steel,ink,2);
        L(122,32,122,67,dim,4);L(98,33,146,33,dim,4);C(122,67,5,ink);
        for(const [x,m,dy] of [[99,a.x,8*(1-t)],[145,b.x,8*t]]){
          L(x,67,x,90+dy,ink,2);R(x-11,90+dy,22,15,steel,blue);
          const u=x<122?51:192;
          W(u,91,m+" kg",blue,15);
        }
        S(24,154,223,154,30,11,steel);
        S(24,154,p,154,turns(i),11,mint);
        P(pin,dim,1);ticks(pin,5,5);
        L(p,135,p,173,mint,3);
        W(124,205,text("接入 @0 圈",turns(i)),mint,17);
        L(250,26,250,217,steel,2);
        P(rest,steel,5);ticks(rest,5,6);
        L(285,start,456,start,gold,2,true);
        for(let k=0;k<2;k++){
          const x=345+82*k,h=marks(z)[k],y=Y(h),col=k?violet:blue;
          W(x,18,k?"鎖住":"運轉",col,16);
          R(x-11,45,22,174,steel,bg,3);
          R(x-19,Y(target[k])-2.24,38,4.48,bg,mint,1);
          L(x,start,x,y,col,4);P([[x-21,y-5],[x-11,y],[x-21,y+5]],col,1.5,col,true);
        }
      },
      live:z=>text("運轉秤線 @0 mm，鎖住秤線 @1 mm。",...marks(z).map(h=>n(h,3))),
      judge(z){
        const p=marks(z),ok=valid(z);
        return result(ok,text("兩次荷重 @0、@1 N，秤線相距 @2 mm。",n(free),n(locked),n(p[1]-p[0],3))+
          (ok?"對調兩盤不影響運轉荷重，鎖住滑輪卻會改變它。":
            abs(p[1]-p[0]-d)>14?"兩線間距不合，移零線能改變間距嗎？":"比較兩線偏高還是偏低。一起移動可用零線修正。"));
      }
    };
  });

  kit.consequence.add("truss-bridge","長橋下多一個支點",c=>{
    const [short,long]=c.rows,Lm=long.x,old=short.ys[0],now=long.ys[0];
    const cap=[200,300,400][c.round],bearing=665-cap;
    const pos=i=>.5+.25*i,load=j=>10*j;
    const axes=[scale("千斤頂距左端",24,22,pos,"m"),scale("千斤頂上推力",45,0,load,"N")];
    const read=([i,j])=>{
      const x=pos(i),F=load(j),right=600-F*x/Lm,left=1200-F-right;
      // At midspan an upward force left of centre removes F x / 2
      // from the moment. The chord force is this moment divided by 2 m.
      return {left,right,N:now-F*x/4};
    };
    const valid=z=>{
      const {left,N}=read(z);
      return load(z[1])<=cap&&N<=old+1e-9&&left<=bearing+1e-9;
    };
    const jack=line(24,35,167,167,167),pump=line(45,240,204,455,146);
    return {
      ask:text("跨中載 1200 N、橋高 2 m。@0 m 橋左半段加千斤頂，移底座並沿斜尺調力。上弦壓力不可超過 @1 m 橋原值，左橋台限 @2 N，千斤頂限 @3 N。",Lm,short.x,bearing,cap),
      hint:"先對右橋台取力矩，求左橋台反力。千斤頂愈靠近左端，就愈能替左橋台分擔。對跨中彎矩也一樣嗎？",
      axes,example:example(axes,valid),grips:()=>[rail(0,jack),rail(1,pump,gold)],
      draw(z,t){
        const [i,j]=z,{left,right,N}=read(z),x=jack[i][0],F=load(j);
        W(79,18,text("上弦 @0 N",n(N,1)),N>old?red:mint,16);
        W(383,20,"1200 N",ink,16);
        L(169,29,337,20,dim,1.5,true);
        const truss=seq(8,k=>[24+k*35.75,k%2?55:99]);
        P(truss,blue,3.1);L(59.75,55,274.25,55,blue,4);
        L(131,55,203,55,N>old?red:mint,7);
        L(24,99,310,99,ink,5);A(167,11,167,98,gold,3.5);
        for(const [p,s] of [[24,left],[310,right]]){
          P([[p,102],[p-12,118],[p+12,118]],dim,1.8,steel,true);
          A(p,104+42*s/600,p,103,blue,2.6);
        }
        R(x-14,151,28,16,steel,mint,3);R(x-7,117,14,34,steel,dim);
        L(x,100,x,118,mint,4);A(x,137,x,137-35*F/450,mint,3);
        track(jack,i,mint,4);
        P([[x+9,141],[x+25,141],[212,215],[240,215],[240,204]],steel,3);
        track(pump,j,gold);W(395,116,F+" N",gold,16);
        W(381,211,text("左 @0 N",n(left,1)),left>bearing?red:blue,16);
        W(99,205,text("位置 @0 m",pos(i)),mint,16);
      },
      live:z=>{
        const {left,right,N}=read(z);
        return text("橋台反力左 @0 N、右 @1 N。上弦壓力 @2 N。",n(left,2),n(right,2),n(N,3));
      },
      judge(z){
        const {left,N}=read(z),ok=valid(z);
        if(load(z[1])>cap)return result(false,"千斤頂本身超載。把力降到額定值以內，再找支點。");
        return result(ok,text("上弦少承受 @0 N，左橋台少承受 @1 N。",n(now-N,3),n(600-left,2))+
          (ok?"兩處都合格。往左偏重分擔橋台，往跨中偏重減輕上弦。":N>old&&left>bearing?"兩處仍超載，先看千斤頂還能不能多分擔。":N>old?"上弦仍超載。看看從左端量到支點的力臂。":"左橋台仍超載。移到跨中的頂力會分給兩端。"));
      }
    };
  });

  kit.consequence.add("collision","移動台上的左右分流",c=>{
    const [a,b]=c.rows,[time,k]=[[2,1],[2.25,.5],[2.25,2]][c.round];
    // Each initial relative speed in the moving apparatus is 4 m/s.
    // From two equal 1 kg carts the total energy in that frame is v².
    const v=[sqrt(a.ys[0]),sqrt(b.ys[0])],u=i=>i*.08,d=j=>.2*(j+2);
    const axes=[scale("平台向右速度",40,0,u,"m/s"),scale("右槽離撞點",18,18,d,"m")];
    const x=(i,s)=>(u(i)-v[s])*time,bin=(j,s)=>d(j)*(s?-k:1);
    const valid=([i,j])=>v.every((_,s)=>within(x(i,s)-bin(j,s),.18));
    const X=q=>260+27*q;
    // Read constant speed from the travel of one painted seam on the belt.
    const roll=seq(40,i=>[X(u(i)*time),173]),gates=line(18,270.8,70,368,70);
    return {
      ask:text("平台上各以 4 m/s 對撞，兩種墊各試一次。拖帶面綠標記設定平台等速右移的距離，再移右槽，左距為右距 @0 倍。碰後 @1 s，原左車在低能量那次進右槽，高能量進左槽，各容許 0.18 m。",k,time),
      hint:"兩車各 1 kg，先用平台上的碰後總動能求單車回彈速率。左車相對平台都向左，地面看會怎樣？",
      axes,example:example(axes,valid),grips:()=>[rail(0,roll),rail(1,gates,gold)],
      draw(z,t){
        const [i,j]=z;
        L(260,13,260,118,dim,2,true);
        for(let s=0;s<2;s++){
          const y=s?106:45,col=s?violet:blue,bx=X(bin(j,s));
          L(20,y,448,y,steel,5);
          for(let n=0;n<14;n++){
            const a=20+30*n+((u(i)*time*t*27)%30);
            L(a,y-2,a+4,y+2,dim,1.6);
          }
          R(bx-4,y-24,8,30,bg,gold,2);
          const p=X(x(i,s)*t);
          trolley(p,y,col,25);C(p,y-11,2.5,ink);
          W(413,y-30,"e = "+c.rows[s].x,col,15);
        }
        L(gates[j][0],52,gates[j][0],70,gold);
        track(gates,j,gold,5,4);
        const offset=u(i)*time,mark=X(offset*t);
        W(130,143,text("左槽 @0 m　右槽 @1 m",n(bin(j,1)),n(bin(j,0))),gold,16);
        W(369,141,n(offset,3)+" m",mint,17);
        R(23,162,442,24,steel,dim,9);
        for(let b=0;b<18;b++){
          const x=26+(24*b+27*offset*t)%426;
          L(x,168,x+8,180,dim,2);
        }
        L(260,160,260,188,ink,1.8,true);
        track(roll,i,mint,5,7);
        L(mark,162,mark,185,mint,4);
        W(120,216,text("碰後 @0 s，向右為正",time),ink,16);
        W(357,216,n(u(i),2)+" m/s",mint,18);
      },
      live:z=>text("地面看原左車。低能量 @0 m，高能量 @1 m，撞點為 0 m。",n(x(z[0],0),3),n(x(z[0],1),3)),
      judge(z){
        const [i,j]=z,ok=valid(z),p=x(i,0),q=x(i,1);
        return result(ok,text("兩次原左車相對平台的回彈速率 @0、@1 m/s。",...v.map(r=>n(r)))+
          (ok?"平台速度介於兩者之間，地面看才往兩邊分開。":p<=0||q>=0?"兩次還沒有朝相反方向。比較平台速度與回彈速率。":
            abs((p-q)-(1+k)*d(j))>.36?"兩槽間距不合。換平台速度會改變兩次落點的間距嗎？":"兩槽間距已接近。看兩次都偏左還是都偏右。"));
      }
    };
  });

  kit.consequence.add("center-of-mass","浮尺退到哪一根岸樁",c=>{
    const [a,b]=c.rows,frac=c.rows.map(r=>r.ys[0]/10);
    const dock=[[3,6],[4.5,8.5],[4.25,5.75]][c.round];
    const x=i=>.25*i,d=j=>.3*(j+1);
    const axes=[scale("兩尺起始左端",16,0,x,"m"),scale("砝碼在尺上左移",31,0,d,"m")];
    const shore=([i,j],k,t=1)=>x(i)+frac[k]*d(j)*t;
    const valid=z=>dock.every((p,k)=>within(shore(z,k)-p,.15));
    const X=v=>25+20*v,mooring=line(16,X(0),43,X(4),43);
    // Hold the *world* centre of mass fixed even while the hand moves
    // the weight in deck coordinates. The grip follows the weight, not the deck.
    const slide=i=>seq(31,j=>[X(shore([i,j],0)+10-d(j)),102]);
    return {
      ask:text("讓兩把 10 m 輕尺自由漂浮，水平方向無外力。移放船架定共同起點，再拉上尺砝碼，兩個右端砝碼都沿尺左移一樣遠。讓兩尺左端對岸停在 @0、@1 m，各容許 0.15 m。",...dock),
      hint:"原支點離左端幾公尺，除以全長就是右端砝碼的質量占比。質心對岸不動，砝碼對尺向左移時，尺要怎麼動？",
      axes,example:example(axes,valid),grips:z=>[rail(0,mooring),rail(1,slide(z[0]),gold)],
      draw(z,t){
        const [i,j]=z;
        W(61,16,"放船架",mint,16);
        W(318,19,text("兩砝碼各左移 @0 m",n(d(j))),gold,16);
        track(mooring,i,mint,4);
        L(X(x(i)),56,X(x(i)),199,mint,1.5,true);
        for(let k=0;k<2;k++){
          const u=shore(z,k,t),sx=X(u),wx=X(u+10-d(j)*t),y=102+69*k,col=k?violet:blue;
          const center=X(x(i)+frac[k]*10),marker=X(dock[k]);
          L(17,y+19,460,y+19,dim,1.3,true);
          R(marker-3,y-28,6,51,bg,mint,2);
          P([[sx-7,y+8],[sx+207,y+8],[sx+198,y+21],[sx+3,y+21]],col,1.8,steel,true);
          L(sx,y-11,sx,y+21,ink,2);
          R(sx-6,y-6,12,13,blue,bg,2);
          C(wx,y,k?11:8,gold,bg);
          L(center,y-24,center,y+21,ink,1.5,true);
          C(center,y+13,4,bg,ink,1.5);
          W(408,y-19,text("原右 @0 kg",c.rows[k].x),col,15);
        }
        W(239,222,"空心點是質心，綠框是岸樁",ink,16);
      },
      live:z=>text("左端對岸位置　上尺 @0 m，下尺 @1 m。",n(shore(z,0),3),n(shore(z,1),3)),
      judge(z){
        const p=shore(z,0),q=shore(z,1),ok=valid(z);
        return result(ok,text("兩尺右移 @0、@1 m。",n(p-x(z[0]),3),n(q-x(z[0]),3))+
          (ok?"對岸的質心都不動，右端砝碼較重的尺退得較遠。":abs((q-p)-(dock[1]-dock[0]))>.3?
          "兩尺間距不合。移放船架只會讓兩尺一起平移。":"兩尺間距接近，看看兩端都在岸樁的哪一邊。"));
      }
    };
  });

  kit.consequence.add("rocket-equation","把兩次增速轉向",c=>{
    // The second burn fraction is defined relative to the then remaining
    // mass. Turn the ideal nozzles between burns with no translational impulse.
    const [a,b]=c.rows,[p,q]=[a.ys[0],b.ys[0]],goal=[[3.68,.79],[3.36,-1.29],[3.77,0]][c.round];
    const axes=[scale("第一段推力仰角",23,2,i=>3*i,"°"),scale("第二段推力俯角",23,1,i=>3*i,"°")];
    const speed=([i,j])=>[p*cos(rad(3*i))+q*cos(rad(3*j)),p*sin(rad(3*i))-q*sin(rad(3*j))];
    const valid=z=>{
      const [x,y]=speed(z);
      return hypot(x-goal[0],y-goal[1])<=.13+1e-9;
    };
    const unit=45.35,x=18,y=117,first=arc(23,x,y,p*unit,0,-69);
    const last=i=>arc(23,...first[i],q*unit,0,69);
    return {
      ask:text("探測船從靜止出發，依序噴掉每段開始總質量的 @0%、@1%，相對排氣速率不變。轉兩個推力箭頭，以右、上為正，末速度要在 (@2, @3) km/s 的 0.13 km/s 以內。",a.x,b.x,...goal),
      hint:"第二段從第一段箭尖接續。燃料百分比的基準變了，速度增量大小仍可直接查表。若兩股推力不平行，兩個大小能直接相加嗎？",
      axes,example:example(axes,valid),grips:([i])=>[rail(0,first),rail(1,last(i),gold)],
      draw(z,t){
        const [i,j]=z,u=first[i],finish=last(i),v=finish[j],X=x+goal[0]*unit,Y=y-goal[1]*unit;
        L(x,17,x,220,dim,1.4);L(x,y,253,y,dim,1.4,true);
        P(first,steel,5);ticks(first,5,5);P(finish,steel,5);ticks(finish,5,5);
        L(x,y,...v,blue,2,true);
        A(x,y,...u,mint,4);A(...u,...v,gold,4);
        C(X,Y,5.2,"none",ink,2);
        for(const d of [-1,1]){
          L(X+7*d,Y,X+16*d,Y,ink,2.1);L(X,Y+7*d,X,Y+16*d,ink,2.1);
        }
        const v0=t<.5?[x,y]:u,v1=t<.5?u:v,r=t<.5?t*2:t*2-1;
        C(v0[0]+(v1[0]-v0[0])*r,v0[1]+(v1[1]-v0[1])*r,4,ink,bg);
        L(264,16,264,223,steel,2);
        for(let k=0;k<2;k++){
          const color=k?gold:mint,theta=rad(k?3*j:-3*i),m=c.rows[k];
          const h=k?183:67,cx=360;
          W(366,h-51,text("@0%　@1 km/s",m.x,m.ys[0]),color,16);
          R(294,h-11,132,22,bg,dim,6);R(295,h-10,130*m.x/100,20,steel,color,5);
          L(cx,h,cx-26*cos(theta),h-26*sin(theta),color,7);
          A(cx-26*cos(theta),h-26*sin(theta),cx-45*cos(theta),h-45*sin(theta),red,3);
          A(cx,h,cx+43*cos(theta),h+43*sin(theta),color,3);
          C(cx,h,6,ink,steel);
        }
      },
      live:z=>text("速度向右 @0 km/s，向上 @1 km/s。",...speed(z).map(v=>n(v,4))),
      judge(z){
        const [u,v]=speed(z),ok=valid(z);
        return result(ok,text("末速度向量差 @0 km/s。",reading(hypot(u-goal[0],v-goal[1]),0,.13,4))+
          (ok?"兩段增速大小由各自的質量比決定，末速還取決於方向。":abs(u-goal[0])>.13?
          "水平分量還不合。角度離水平愈遠，向右分量會變多少？":"上下分量要相減。比較目標與箭尖的高低。"));
      }
    };
  });

  kit.consequence.add("work-power","行李箱上了移動步道",c=>{
    const [a,b]=c.rows,V=[1,2],F=[a.ys[0]/V[0],b.ys[0]/V[1]];
    const [D,E]=[[11,122],[19,302],[27.5,374]][c.round];
    const belt=i=>-.9+.1*i,share=j=>.5+j*.25;
    const axes=[scale("步道對地速度",24,9,belt,"m/s"),scale("第一位使用時間",36,36,share,"s")];
    const trace=([i,j])=>{
      const t=share(j),a=(V[0]+belt(i))*t,b=(V[1]+belt(i))*(10-t);
      return {a,b,D:a+b,E:F[0]*a+F[1]*b};
    };
    const valid=z=>within(trace(z).D-D,.3)&&within(trace(z).E-E,5);
    const rim=arc(24,95,79,53,145,393),clock=line(36,41,193,439,193);
    return {
      ask:text("兩人輪用步道共 10 s，帶面上的相對速度、拉力與角度照舊。轉滾輪改帶速，移交接扣分時間。只計等速段，兩箱對地位移合計 @0±0.3 m，拉力對地總功 @1±5 J。",D,E),
      hint:"兩筆拉力功率相同，除以各自速率卻得到不同的水平拉力。步道對地移動 1 m，會為兩箱的拉力作功各增加多少？",
      axes,example:example(axes,valid),grips:()=>[rail(0,rim),rail(1,clock,gold)],
      draw(z,t){
        const [i,j]=z,s=share(j);
        C(95,79,37,steel,bg);dial(rim,i,95,79,mint,4);
        const v=belt(i);
        for(let k=0;k<3;k++){
          const a=k*PI*2/3+v*t*4;
          L(95+11*cos(a),79+11*sin(a),95+27*cos(a),79+27*sin(a),mint,4);
        }
        W(94,139,n(v,1)+" m/s",mint,16);
        for(let k=0;k<2;k++){
          const h=65+69*k,color=k?gold:blue,d=(V[k]+v)*min(k?10-s:s,max(0,t*10-(k?s:0)));
          const x=202+d*6.4,theta=rad(k?60:0);
          R(181,h,279,14,steel,dim,6);
          for(let j=0;j<11;j++){
            const u=192+22*j+((10*t*v*6.4%22)+22)%22;
            L(u,h+3,u+6,h+10,dim,2);
          }
          trolley(x,h,color,25);A(x+10,h-13,x+10+26*cos(theta),h-13-26*sin(theta),color,2.8);
          W(178,h-24,V[k]+" m/s",color,15);
        }
        L(20,193,clock[j][0],193,blue,9);L(clock[j][0],193,460,193,gold,9);
        ticks(clock,6,8);
        W(104,219,text("第一位 @0 s",n(s)),blue,16);W(371,219,text("第二位 @0 s",n(10-s)),gold,16);
      },
      live:z=>{
        const q=trace(z);
        return text("對地位移 @0 加 @1，共 @2 m。拉力總功 @3 J。",n(q.a,3),n(q.b,3),n(q.D,3),n(q.E,3));
      },
      judge(z){
        const ok=valid(z),u=belt(z[0]),r=trace(z);
        return result(ok,text("對地拉力功率分別是 @0、@1 W。",n(F[0]*(1+u)),n(F[1]*(2+u)))+
          (ok?"同功率要說清楚相對誰量速率。步道速度一加進來，兩段新增的功率不同。":
          !within(r.D-D,.3)?"合計位移還沒對上。哪一位走得比較快？":"位移接近時，讓水平拉力較大的人分到較多路程，總功會怎樣？"));
      }
    };
  });

  kit.consequence.add("energy-track","用過峰動能升旗",c=>{
    // The energy store decouples the cart from a slow ideal lift. A
    // direct impact on a stationary arm would not conserve kinetic energy.
    const goal=[[37,80],[45,70],[72,98]][c.round],d=i=>.08+.005*i,r=j=>.2+.04*j;
    const axes=[scale("發射簧壓縮",44,0,d,"m"),scale("旗重距軸",15,1,r,"m")];
    const lift=([i,j],k)=>{
      const E=200*d(i)**2+c.rows[k].ys[0],w=19.6*r(j);
      const angle=E<=0?0:Math.acos(max(-1,1-E/w))*180/PI;
      return {E,angle,limit:E>=2*w};
    };
    const valid=z=>goal.every((a,k)=>within(lift(z,k).angle-a,2));
    const push=line(44,213.6,63,31,63),weight=line(15,347,145.6,347,222.4);
    return {
      ask:text("兩個放車點都加 400 N/m 發射簧。儲存過峰動能，無損地慢慢抬起旗桿上的 2 kg 重物。壓推板、沿桿移重物，從鉛直向下算，讓低、高兩趟各轉 @0°、@1°，容許 2°。",...goal),
      hint:"先把彈簧能量加回兩筆餘量。不足零就到不了山頭。旗桿轉過 θ 時，離軸 r 的重物升高 r(1−cosθ)。",
      axes,example:example(axes,valid),grips:()=>[rail(0,push),rail(1,weight,gold)],
      draw(z,t){
        const [i,j]=z,x=push[i][0],y=weight[j][1],arm=y-120;
        W(132,19,text("壓縮 @0 m",n(d(i),3)),mint,17);
        R(9,40,12,49,steel,dim,2);
        S(21,63,x,63,min(10,round((x-21)/7)+2),11,mint);
        L(x,43,x,83,mint,6);R(x+5,48,26,29,steel,blue,3);
        L(17,86,267,86,dim,3);ticks(push.map(([u])=>[u,95]),4,5);
        W(132,118,text("彈簧 @0 J",n(200*d(i)**2,3)),ink,16);
        W(132,148,text("旗重距軸 @0 m",n(r(j))),gold,16);
        P(arc(50,347,120,arm,90,-90),steel,2);
        P(weight,steel,7);ticks(weight,5,5);
        L(347,120,347,y,gold,3);
        for(let k=1;k>=0;k--){
          const h=lift(z,k),col=k?violet:blue,a=rad(h.angle*t),x=347+arm*sin(a),u=120+arm*cos(a);
          if(h.E>0){
            L(347,120,x,u,col,3.1);
            P([[x,u],[x+12*cos(a),u-12*sin(a)],[x+10*sin(a),u+10*cos(a)]],col,1.5,col,true);
            C(x,u,5,col,bg);
          }
          const mark=rad(goal[k]);
          L(347,120,347+104*sin(mark),120+104*cos(mark),dim,1.3,true);
          L(347+104*sin(mark),120+104*cos(mark),347+116*sin(mark),120+116*cos(mark),col,4);
          W(132,181+32*k,text("@0 m → @1",c.rows[k].x,h.E<0?"未抵達":h.limit?"到頂":n(h.angle,2)+"°"),col,16);
        }
        C(347,120,7,steel,ink);
      },
      live:z=>text("兩趟過峰餘量 @0、@1 J。",...[0,1].map(k=>n(lift(z,k).E,3)))+
        [0,1].map(k=>lift(z,k).E<0?"未抵達":n(lift(z,k).angle,3)+"°").join(" · "),
      judge(z){
        const a=lift(z,0),b=lift(z,1),ok=valid(z);
        if(a.E<0)return result(false,"低的一趟爬不到山頭。旗重的位置不會改變過峰前的能量。");
        if(b.limit)return result(false,"高的一趟已轉到正上方。把重物移遠，看看同樣的能量能轉幾度。");
        return result(ok,text("兩次抬高 @0、@1 m。",n(a.E/19.6,3),n(b.E/19.6,3))+
          (ok?"升高的差固定，角度差還要看重物距轉軸多遠。":
            a.angle<goal[0]&&b.angle<goal[1]?"兩次都抬得不夠，看看原放車點還能存進多少能量。":"比較兩筆抬高的差。移動旗重，角度變化不會等於高度變化。"));
      }
    };
  });

  kit.consequence.add("work-angle","彎過去以後，負功還剩多少",c=>{
    const [a,b]=c.rows,[X,W0]=[[3.6,40],[3.7,95],[5,185]][c.round];
    const length=i=>.5+i*.1,turn=j=>2.5*j;
    // The second force keeps its original bearing, not its angle
    // relative to the rail. Use the two observed x works for the projections.
    const fx=[a.ys[0]/3,b.ys[0]/3],fy=48*sin(rad(b.x));
    const axes=[scale("第一段長度",42,3,length,"m"),scale("第二段左轉",32,1,turn,"°")];
    const read=([i,j])=>{
      const dx=2*cos(rad(turn(j))),dy=2*sin(rad(turn(j)));
      const one=fx[0]*length(i),two=fx[1]*dx+fy*dy;
      return {x:length(i)+dx,one,two,W:one+two};
    };
    const valid=z=>within(read(z).x-X,.1)&&within(read(z).W-W0,4.5);
    const y=176,u=65.5,bend=line(42,22+.5*u,y,22+4.7*u,y);
    const last=i=>arc(32,...bend[i],2*u,0,-80);
    return {
      ask:text("俯視。向右直軌接上 2 m 轉軌。各段拉力 48 N，方向固定在 @0°、@1°，不跟著軌道轉。拉接頭再轉末端，合計向右 @2±0.1 m、拉力作功 @3±4.5 J。",a.x,b.x,X,W0),
      hint:"用原本 3 m 的功除以路長，讀出兩股力的向右分量。轉彎後還有第二股力的向上分量，要跟哪段位移相乘？",
      axes,example:example(axes,valid),grips:([i])=>[rail(0,bend),rail(1,last(i),gold)],
      draw(z,t){
        const [i,j]=z,x=bend[i][0],arc2=last(i),[e,h]=arc2[j],target=22+u*X;
        W(95,18,text("第一段 @0°",a.x),mint,16);
        W(240,18,text("第二段 @0°",b.x),gold,16);
        W(392,18,text("目標 @0 m",X),ink,16);
        R(target-6.55,44,13.1,151,bg,dim,1);
        L(22,y,461,y,dim,1.5,true);ticks(bend,5,6);
        P(arc2,steel,4);ticks(arc2,5,5);
        L(22,y,x,y,mint,6);L(x,y,e,h,gold,6);L(e,h,e,y,blue,2,true);
        const p=t*(length(i)+2),front=p<length(i),s=max(0,p-length(i))/2;
        C(front?22+u*p:x+s*(e-x),front?y:y+s*(h-y),7,ink,bg);
        for(const [q,v,k,col] of [[22,y-17,a.x,mint],[(x+e)/2,(y+h)/2-14,b.x,gold]]){
          A(q,v,q+40*cos(rad(k)),v-40*sin(rad(k)),col,3.3);
        }
        W(100,219,n(read(z).one,2)+" J",mint,17);
        W(250,219,n(read(z).two,2)+" J",gold,17);
        W(394,219,n(read(z).x,3)+" m",blue,16);
      },
      live:z=>{
        const p=read(z);
        return text("向右 @0 m。兩段各作功 @1、@2 J，合計 @3 J。",n(p.x,4),n(p.one,2),n(p.two,2),n(p.W,3));
      },
      judge(z){
        const p=read(z),ok=valid(z);
        return result(ok,text("第二段力與位移夾角 @0°。",b.x-turn(z[1]))+
          (ok?"原本一正一負能互相抵銷，改變路徑後要重新比較投影。":!within(p.x-X,.1)?
          "還沒落在終點帶。轉動末端，向右的位移也會變。":"終點帶已對上。沿著它往別處試，讓兩段作功重新分配。"));
      }
    };
  });

  kit.consequence.add("simple-machine-efficiency","幾圈把水桶搖到架上",c=>{
    const turns=[4,5,6][c.round],load=15*9.8;
    // As in the calibration, the meter reports whole loss percentages.
    // Infer each efficiency from the displayed height to the same resolution.
    const eta=c.rows.map(q=>round(100*load*q.ys[0]/500)/100);
    const radius=i=>6+.5*i,arm=j=>14+2*j;
    const axes=[scale("轆轤半徑",12,1,radius,"cm"),scale("把手半徑",12,12,arm,"cm")];
    const lift=([i,j])=>{
      const r=radius(i)/100,l=arm(j)/100;
      return {h:2*PI*turns*r,path:2*PI*turns*l,F:eta.map(e=>load*r/(l*e))};
    };
    const valid=z=>{
      const {h,path,F}=lift(z);
      return within(h-3,.1)&&path<=8.5&&max(...F)<=67;
    };
    const drum=line(12,165,118,213,118),handle=line(12,364.8,87.4,381.6,29.8);
    return {
      ask:text("兩種損耗率照舊，改搖 @0 整圈，不限 500 J。拖筒緣和握把，等速提升 15 kg 水桶 3±0.1 m。手走的弧長合計至多 8.5 m，兩趟切向力都不超過 67 N。",turns),
      hint:"用兩次水桶增加的位能除以 500 J，確認各自效率。繩和手走過的距離都是圓周長乘圈數，但半徑不同。",
      axes,example:example(axes,valid),grips:()=>[rail(0,drum),rail(1,handle,gold)],
      draw(z,t){
        const [i,j]=z,r=radius(i)*8,l=arm(j)*2.5,phi=2*PI*t*turns;
        W(117,12,"筒緣放大圖",mint,16);W(314,14,"搖柄",gold,16);
        C(117,118,r,steel,mint,3);
        for(let k=0;k<3;k++){
          const a=phi+k*2*PI/3;
          L(117,118,117+(r-5)*cos(a),118+(r-5)*sin(a),dim,4);
        }
        L(117-r,118,117-r,190-t*41,blue,2.3);
        R(106-r,190-t*41,22,15,steel,blue,2);
        L(117,118,117+r,118,mint,3);C(117,118,8,bg,ink);ticks(drum,2,6);
        L(230,23,230,213,steel,2);
        C(355,121,l,bg,steel,2);
        L(355,121,355+l*cos(phi),121+l*sin(phi),dim,3,true);
        L(355,121,...handle[j],gold,9);ticks(handle,2,6);
        C(355,121,11,steel,dim);
        W(117,228,radius(i)+" cm",mint,17);W(358,228,arm(j)+" cm",gold,17);
      },
      live:z=>{
        const {h,path,F}=lift(z);
        return text("桶升 @0 m，手走 @1 m。兩次手力 @2、@3 N。",n(h,3),n(path,3),...F.map(y=>n(y,2)));
      },
      judge(z){
        const {h,path}=lift(z),ok=valid(z);
        return result(ok,text("實測高度對應效率約 @0%、@1%。",...eta.map(e=>round(e*100)))+
          (ok?"把手走得比繩子遠，手力雖小，輸入功仍要補上損耗。":!within(h-3,.1)?
          "高度不合。兩種效率下，轉一圈捲起的繩長有沒有改變？":path>8.5?"握把走太遠。要省距離，會犧牲什麼？":"把手施力過大。讓同樣的輸入功由更長的弧分擔。"));
      }
    };
  });

  kit.consequence.add("loop-track","用外圈磁片補接觸",c=>{
    const [a,b]=c.rows,drop=[0,.02,.045][c.round],limit=[3.2,3.7,4.1][c.round];
    const slope=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const top=c.rows.map(q=>q.ys[0]-slope*drop);
    const angle=i=>5+2.5*i,gap=j=>2+.125*j,magnet=j=>17/(gap(j)**2);
    const axes=[scale("磁片向兩側各包",20,1,angle,"°"),scale("磁極間隙",20,20,gap,"mm")];
    const check=([i,j])=>{
      // For angle from the apex the unassisted radial load is
      // N(top)+3mg(1−cos θ). Outward attraction adds to the rail reaction.
      const rise=3*4.9*(1-cos(rad(angle(i)))),F=magnet(j);
      return {edge:top[0]+rise,apex:top[0]+F,peak:top[1]+rise+F};
    };
    const valid=z=>{
      const {edge,apex,peak}=check(z);
      return min(edge,apex)>=-1e-9&&peak<=limit+1e-9;
    };
    const left=arc(20,132,160,125,-95,-145),pole=line(20,352,122,352,39.5);
    return {
      ask:(drop?text("兩個原放車點都降低 @0 cm。",n(drop*100)):"沿用兩個原放車點。")+text("拉外磁片對稱包住弧頂，移右圖磁極調力。片內吸力恆向外，片外為零。兩趟全程要貼軌，片內支持力都不得超過 @0 N。",limit),
      hint:"吸力沿半徑向外，不做功。用兩筆頂端讀數推回新頂值。離頂 θ 處，所需支持力比頂端多 3mg(1−cosθ)。檢查剛入片前和剛入片後。",
      axes,example:example(axes,valid),grips:()=>[rail(0,left),rail(1,pole,gold)],
      draw(z,t){
        const [i,j]=z,theta=angle(i),step=gap(j);
        const point=(th,r)=>[132+r*sin(rad(th)),160-r*cos(rad(th))];
        P(arc(60,132,160,106,180,360),steel,9);
        P(arc(40,132,160,125,-90-theta,-90+theta),mint,9);
        ticks(left,4,7);
        for(const s of [-1,1])L(132,160,...point(theta*s,126),dim,1.8,true);
        L(132,160,132,39,dim,1.6,true);C(132,160,5,ink);
        const a=90*(t-1),p=point(a,98);
        // This marker scans a test angle, including positions where the
        // unconstrained slider would have lost contact.
        L(132,160,...p,blue,1.6,true);C(...p,6,bg,blue,2);
        if(abs(a)<=theta)A(...p,...point(a,120),gold,2.5);
        W(132,191,text("兩側各 @0°",theta),mint,17);
        W(132,219,text("限 @0 N",limit),ink,16);
        L(259,19,259,219,steel,2);
        W(366,16,"磁極放大圖",gold,16);
        const h=pole[j][1];
        L(285,199,403,199,dim,6);L(285,199,285,38,steel,3);
        L(285,h,353,h,steel,6);R(326,h-11,52,22,steel,gold,4);
        ticks(pole.map(([,y])=>[387,y]),4,5);
        A(352,194,352,194-magnet(j)*10,gold,3);
        W(431,149,n(step,3)+" mm",dim,15);
        W(368,222,text("吸力 @0 N",n(magnet(j),3)),gold,17);
      },
      live:z=>{
        const {edge,apex,peak}=check(z);
        return text("貼軌所需支持力　低趟入片前 @0 N，頂端 @1 N，高趟片內峰值 @2 N。",n(edge,4),n(apex,4),n(peak,4));
      },
      judge(z){
        const {edge,apex}=check(z);
        return result(valid(z),edge<0?"低趟還沒進磁片就離軌，片內吸力再大也碰不到。":apex<0?"低趟能進磁片，頂端卻貼不住。縮小間隙會怎樣？":
          valid(z)?"低趟在入片前與弧頂都能貼軌，高趟連片緣也未超載。":"兩趟都能貼軌，但高趟進入磁片的瞬間過載。比較減弱吸力和縮短弧長。");
      }
    };
  });

  kit.consequence.add("angular-momentum","半途改用滑輪收繩",c=>{
    const [inner,outer]=c.rows,m=.1,r=inner.x,R0=outer.x,H=inner.ys[0]*r*r;
    // Slow radial motion with no external torque. For the final hand
    // stroke an ideal n-strand tackle exchanges force for line travel.
    // Pair-specific motor energy, maximum hand force and available line
    // are independent nameplate limits, not hidden reference answers.
    const [E,F,L0]=({
      .5:[[28,74,1],[15,58,2.25],[6,40,5]],
      .75:[[17,51,.5],[8,22,2.5],[4,14,5.25]],
      1:[[8,13,1.25],[6,7,2.75],[4,6,5]]
    })[r][c.round];
    const tension=m*H**2/r**3,energy=x=>.5*m*(H/x)**2;
    const mid=i=>r*(1.1+i*.05);
    const axes=[scale("換手半徑",36,36,mid,"m"),axis("承重繩股數",7,0,j=>text("@0 股",j+1))];
    const read=([i,j])=>({work:energy(mid(i))-energy(R0),pull:tension/(j+1),length:(mid(i)-r)*(j+1)});
    const valid=z=>{
      const p=read(z);
      return p.work<=E&&p.pull<=F&&p.length<=L0+1e-9;
    };
    const stop=line(36,101.1,201,246.9,201),hook=seq(7,j=>[437-22*j,j%2?68:159]);
    return {
      ask:text("無外力矩，將 0.1 kg 球緩慢收向圓心，不計徑向動能。移夾子選換手點，馬達最多作功 @0 J。把繩頭掛到上架或下架的圓孔，讓理想滑輪接手。手力最多 @1 N，手拉繩長最多 @2 m。",E,F,L0),
      hint:"用兩筆紀錄檢查 r²ω。馬達作功等於轉動動能增加量。半徑愈小，繩張力 mω²r 愈大。多股繩省力，手卻得拉得更遠。",
      axes,example:example(axes,valid),grips:()=>[rail(0,stop),rail(1,hook,gold)],
      draw(z,t){
        const [i,j]=z,middle=81*mid(i)/r;
        for(const [d,col] of [[243,blue],[middle,mint],[81,violet]])
          P(arc(27,12,201,d,0,-49),col,2.4);
        const turns=(1-t)*2+1,beta=rad(-44*t/turns);
        const x=12+81*turns*cos(beta),y=201+81*turns*sin(beta);
        L(12,201,x,y,ink,2,true);C(12,201,6,ink);C(x,y,7,steel,ink);
        track(stop,i,mint,4);L(258,21,258,219,steel,2);
        W(91,27,text("換手 @0 m",n(mid(i),4)),mint,16);
        W(141,226,R0+" m → "+r+" m",blue,16);
        W(369,20,text("@0 股承重",j+1),gold,16);
        // An odd strand count starts on the moving block. An even
        // count starts on the fixed block. The hand end is always free.
        L(271,68,462,68,steel,10);L(271,159,449,159,steel,10);
        for(const [x,y] of hook)C(x,y,6,bg,dim,1.7);
        const [ax,ay]=hook[j];
        L(ax,ay,ax,j%2?87:141,gold,3);
        for(let k=0;k<=j;k++){
          const x=ax+22*k;
          L(x,87,x,141,gold,2.3);
          if(k%2===j%2){
            L(x+11,68,x+11,87,dim,3);
            C(x+11,87,11,steel,dim);
            P(arc(14,x+11,87,11,-180,0),gold,2);
            if(k===j)A(x+22,87,x+22,134,gold,2.6);
          }else{
            L(x+11,141,x+11,159,dim,3);
            C(x+11,141,11,steel,dim);
            P(arc(14,x+11,141,11,180,0),gold,2);
          }
        }
        A(363,159,363,187,blue,3);
        W(367,212,text("最小半徑 @0 N",n(tension,2)),blue,16);
      },
      live:z=>{
        const p=read(z);
        return text("馬達 @0 J，最大手力 @1 N，手拉 @2 m。",n(p.work,3),n(p.pull,3),n(p.length,4));
      },
      judge(z){
        const p=read(z),ok=valid(z);
        return result(ok,text("每公斤角動量 @0 m²/s。",n(H))+(ok?
          "後段繩張力最大，增加股數能省力，卻省不了功。":p.work>E?"馬達收得太多，讓它早點交給手。":p.pull>F?
          "收到最小半徑時手力過大。看承重繩股數，換手位置能改變最後那一刻的張力嗎？":"手拉過長。比較早點換手與少用一股繩，哪個才會縮短手拉距離？"));
      }
    };
  });

  kit.consequence.add("cavendish-balance","用兩種間距看微小位移",c=>{
    // Separate torsion balances. The two possible light-mass records
    // are labelled 10 kg at 0.2 m and 20 kg at 0.3 m on the original dial.
    const [a,b]=c.rows,r=a.x===0?200:300,goal=[22,37,52][c.round];
    const step=i=>2*i;
    const axes=[scale("移近或移遠",45,1,step,"mm"),scale("扣除的偏移",32,0,j=>j,"μrad")];
    const diff=(d,base=0)=>a.ys[0]*(r/(r-d))**2-b.ys[0]*(2*r/(2*r-d))**2-base;
    const signals=([i,j])=>[diff(step(i),j),diff(-step(i),j)];
    const valid=z=>signals(z).every((x,k)=>within(x-(k?-goal:goal),2.4));
    const mic=line(45,22,188,259,188),trim=line(32,319,188,319,50);
    return {
      ask:text("用兩台相同扭秤。調尺讓兩球各移近、移遠等距。兩次都用輕球扭角減重球扭角。上下拖右側零線，同時修正兩筆。移近讀 +@0、移遠讀 −@0 μrad，各容許 2.4 μrad。",goal),
      hint:"修正前先比較兩次差值。原扭角乘以新舊距離比的平方時，分子應放哪一個距離？",
      axes,example:example(axes,valid),grips:()=>[rail(0,mic),rail(1,trim,gold)],
      draw(z,t){
        const [i,j]=z,d=step(i),X=q=>25+.39*q;
        W(134,18,text("兩邊各移 @0 mm",d),mint,16);
        for(let k=0;k<2;k++){
          const y=61+66*k,R0=r*(1+k),col=k?violet:blue,sz=k?12:8;
          R(14,y-17,11,34,steel,dim,2);L(25,y,X(R0+d),y,dim,1.6,true);
          for(const p of [-d,d])C(X(R0+p),y,sz,"none",col,1.8);
          C(X(R0-d*cos(2*PI*t)),y,sz-1,col,bg,1);
          L(X(R0),y-16,X(R0),y+16,ink,1.6,true);
          W(147,y+27,(a.x===0?10:20)*(k?4:1)+" kg · "+R0+" mm",col,15);
        }
        L(22,169,22,197,mint,3);L(22,169,mic[i][0],169,mint,2);
        L(mic[i][0],169,mic[i][0],197,mint,3);
        track(mic,i,mint,5);W(141,219,"虛線是原位",ink,16);
        // A fixed pair of optical marks moves against one reference.
        const raw=[diff(d),diff(-d)],y=trim[j][1],gain=76/(goal+32);
        const Y=x=>142-gain*x,zero=Y(j);
        L(302,27,302,209,steel,2);
        track(trim,j,gold,4,6);
        P([[319,y],[336,y],[348,zero]],gold,2);
        W(391,17,"差值修正",gold,16);
        R(348,33,119,174,bg,dim,5);
        L(351,zero,464,zero,gold,2);
        for(const dir of [1,-1])L(352,Y(j+dir*goal),464,Y(j+dir*goal),dim,1.5,true);
        for(const [k,x] of raw.entries()){
          const u=379+56*k,v=Y(x),clr=k?violet:blue;
          L(u,zero,u,min(199,max(56,v)),clr,3);
          if(v<56||v>199)A(u,v<56?71:184,u,v<56?54:201,clr,3);
          else{L(u-14,v,u+14,v,clr,3);C(u,v,4,clr);}
          W(u,44,k?"−":"＋",ink,14);
        }
        W(388,222,(-j)+" μrad",gold,17);
      },
      live:z=>text("修正後，移近 @0 μrad，移遠 @1 μrad。",...signals(z).map((y,k)=>reading(y,k?-goal:goal,2.4,3))),
      judge(z){
        const d=step(z[0]),p=diff(d),q=diff(-d),ok=valid(z);
        return result(ok,text("修正前兩次差值 @0、@1 μrad。",n(p,3),n(q,3))+
          (ok?"同樣移動幾毫米，原先離得近的球影響較大，而且移近和移遠不對稱。":
            abs(p-q-2*goal)>4.8?"先看兩次訊號之間的距離。扣同一個數值，能讓訊號離得更遠嗎？":"兩次訊號的差距已接近，調零線讓它們的中點接近零。"));
      }
    };
  });

  kit.consequence.add("conical-pendulum","鬆開擺球送進接盤",c=>{
    const [slow,fast]=c.rows,L0=.8,r=L0*sin(rad(fast.ys[0])),v=fast.x*r;
    const dx=L0*(cos(rad(slow.ys[0]))-cos(rad(fast.ys[0])));
    const [gx,gy]=[[.32,.18],[-.41,.26],[.18,-.55]][c.round];
    const phase=i=>i*9,drop=j=>.2+.05*j;
    const axes=[scale("鬆扣方位",39,0,phase,"°"),scale("快檔球到接盤落差",36,36,drop,"m")];
    const point=([i,j],s=1)=>{
      const a=rad(phase(i)),q=v*sqrt(2*drop(j)/9.8)*s;
      return [r*cos(a)-q*sin(a),r*sin(a)+q*cos(a)];
    };
    const error=z=>{const [x,y]=point(z);return hypot(x-gx,y-gy);};
    const valid=z=>error(z)<=.03+1e-9;
    const X=118,Y=119,zoom=147,ring=arc(39,X,Y,r*zoom,0,-351),tray=line(36,410,55,410,199);
    return {
      ask:text("擺長 0.8 m，選繞圈那一檔，俯視逆時針。沿圈定鬆扣位置，右圖升降接盤。從圓心向右、上為正，落點離 (@0, @1) m 不超過 0.03 m。無風阻，g＝9.8 m/s²。",gx,gy),
      hint:"量到的是繩與鉛直的夾角。用它找半徑，乘角速度得速率。鬆扣後水平方向沿切線走，球還會自己轉彎嗎？",
      axes,example:example(axes,valid),grips:()=>[rail(0,ring),rail(1,tray,gold)],
      draw(z,t){
        const [i,j]=z,[x,y]=point(z,t),tx=X+gx*zoom,ty=Y-gy*zoom;
        L(14,Y,225,Y,dim,1.5,true);L(X,16,X,222,dim,1.5,true);
        C(X,Y,r*zoom,bg,steel,5);ticks(ring,5,5);
        C(X,Y,4,violet);
        A(X+52,Y-16,X+43,Y-37,mint,3);
        C(tx,ty,12,"none",gold,2);C(tx,ty,zoom*.03,gold);
        L(...ring[i],X+x*zoom,Y-y*zoom,blue,3);
        C(X+x*zoom,Y-y*zoom,5,blue,ink);
        L(239,18,239,221,steel,2);
        W(355,18,text("快檔落差 @0 m",n(drop(j))),gold,16);
        L(266,39,450,39,dim,1.7,true);
        L(330-80*r,39,330+80*r,39,mint,2);
        P(tray,steel,6);ticks(tray,6,5);
        const h=tray[j][1];
        L(263,h,430,h,dim,3);R(330+80*gx-4,h-3,8,6,steel,gold,2);
        C(330+80*point(z,0)[0],39,5,bg,mint);
        C(330+80*x,39+(h-39)*t*t,5,blue);
        C(330,39+80*dx,3,violet);
        W(355,226,text("慢檔 @0°　快檔 @1°",slow.ys[0],fast.ys[0]),ink,15);
      },
      live:z=>text("方位 @0°。落點向右 @1 m、向上 @2 m。",phase(z[0]),...point(z).map(v=>n(v,4))),
      judge(z){
        const ok=valid(z);
        return result(ok,text("慢檔半徑為零。快檔半徑 @0 m，切線速率 @1 m/s，離靶 @2 m。",n(r,3),n(v,3),n(error(z),4))+
          (ok?"鬆扣時保留切線速度，落差決定沿切線走多遠。":
          abs(hypot(...point(z))-hypot(gx,gy))>.03?"落點離圓心的距離還不對。只換鬆扣方位會改變這個距離嗎？":"與圓心的距離已接近，沿圈調整鬆扣位置。"));
      }
    };
  });
})(window.ProbeLab);
