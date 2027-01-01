/* A new instrument uses the two ends of the pupil's measured range.
   The low and high rows refer to displayed y, not the original list. */
(function(kit) {
  "use strict";
  const {axis,choice,line}=kit.inquiry;
  // Match the largest touch hit radius of the 480-unit diagram. Releasing
  // a carried part far beyond the apparatus leaves the old setting intact.
  const rail=(index,points,color,reach=34)=>({...kit.inquiry.rail(index,points,color),reach});
  const pad=(i,j,points,color,reach=34)=>({...kit.inquiry.pad(i,j,points,color),reach});
  const {L,C,R,P,W,A,S,mint,gold,blue,red,violet,dim,steel,ink,bg}=kit.art.tools;
  const {abs,min,max,hypot,sqrt,sin,cos,PI}=Math;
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
  // A close miss must not appear exactly on an inclusive mark. Keep
  // ordinary measurements compact, adding digits only near a boundary.
  function reading(value,goal,limit,d=2){
    const ok=within(value-goal,limit);
    let shown=n(value,d);
    while(d<8&&within(shown-goal,limit)!==ok)shown=n(value,++d);
    return shown;
  }
  const result=(ok,note)=>({ok,note});
  // One valid classroom configuration. All other settings are judged on physics,
  // never against this witness.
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

  kit.consequence.add("terminal-velocity","風洞裡的雙傘分選器",c=>{
    const [a,b]=c.rows.map(q=>q.ys[0]),[left,right]=[[1.2,-.6],[-1.4,.6],[.5,1.6]][c.round];
    const flow=i=>4+.25*i,share=j=>15+2*j;
    const axes=[scale("鼓風機總風量",48,4,flow,"m³/s"),scale("分給左管",35,31,share,"%")];
    const drift=([i,j])=>[flow(i)*share(j)/100-a,flow(i)*(100-share(j))/100-b];
    const valid=q=>within(drift(q)[0]-left,.25)&&within(drift(q)[1]-right,.25);
    const blower=arc(48,369,115,77,135,405),divider=seq(35,j=>[14+2.2*share(j),204]);
    return {
      ask:text("兩管各 1 m²，慢傘在左。轉送風環、移下方分流板，讓穩定後 1 秒內兩傘各移到橫線。左 @0 m、右 @1 m，各容許 0.25 m。向上為正。",left,right),
      hint:"傘相對空氣仍以量得的速率下沉。要讓傘上升，管內空氣每秒要往上走多少公尺？分流只改兩管的分配。",
      axes,example:example(axes,valid),grips:()=>[rail(0,blower),rail(1,divider,gold)],
      draw([i,j],t){
        const d=drift([i,j]),[u,v]=divider[j];
        for(const h of [0,1]){
          const x=69+110*h,color=h?blue:violet,target=h?right:left,p=d[h]*t;
          const height=109-26*p,y=max(58,min(159,height));
          R(x-47,34,94,141,bg,steel,9);
          L(x-44,109,x+44,109,dim,1,true);
          const band=109-26*target;
          for(const s of [-1,1])L(x+s*43,band-6.5,x+s*43,band+6.5,ink,4);
          L(x-45,band,x+45,band,ink,2,true);
          W(x,17,reading(d[h],target,.25,3)+" m",color,17);
          for(const z of [-1,1])A(x+34*z,165,x+34*z,165-6*(d[h]+(h?b:a)),color,2.4);
          P(arc(16,x,y-9,16,180,360),color,2,steel,true);
          P([[x-16,y-9],[x,y],[x+16,y-9]],color,1.5);
          R(x-7,y-5,14,10,color,bg,2);
          if(height!==y)A(x+22,109,x+22,p>0?42:167,ink,3);
        }
        P([[14,204],[14,182],[234,182],[234,204]],dim,2);
        L(14,204,u,v,violet,8);L(u,v,234,204,blue,8);
        L(124,177,u,v,gold,3);ticks(divider,5,6);
        R(241,181,30,27,steel,dim,4);A(270,195,232,195,mint,3);
        W(124,228,share(j)+"%   /   "+(100-share(j))+"%",gold,16);
        W(369,16,n(flow(i))+" m³/s",mint,18);
        C(369,115,51,steel,dim);
        for(let h=0;h<5;h++){
          const r=rad(72*h+18*flow(i)*t);
          P([[369,115],[369+30*cos(r),115+30*sin(r)],[369+46*cos(r+.43),115+46*sin(r+.43)],[369+26*cos(r+.9),115+26*sin(r+.9)]],blue,1,bg,true);
        }
        dial(blower,i,369,115,mint,4);
        W(369,218,text("左 @0 ／ 右 @1",left,right),ink,16);
      },
      live:q=>text("相對地面，左傘 @0 m，右傘 @1 m。",...drift(q).map((v,i)=>reading(v,i?right:left,.25,3))),
      judge(q){
        const [x,y]=drift(q),e=x+y-left-right,ok=valid(q);
        return result(ok,ok?"分流板只讓一管多、另一管少。兩傘位移的和由總風量決定。":
          !within(e,.5)?e>0?"兩個位移相加太大。移動分流板，總和會變小嗎？":"兩傘合計升得不夠。先把兩個終端速率相加，再看需要多少風。":
          "比較兩傘的高低差。分流板往左時，哪一管的上升氣流會變弱？");
      }
    };
  },"同樣往上吹的風，能讓一頂傘上升、另一頂下降嗎？");

  kit.consequence.add("newton3","冰臺上的兩個拉環",c=>{
    const [F,G]=c.rows.map(q=>q.ys[0]*[60,80,40,75][q.x]);
    const [north,spin]=[[.27,0],[-.38,18],[.57,-14]][c.round];
    const shift=i=>.07*(i-20),angle=j=>4*(j-18);
    const axes=[scale("左環偏北",40,1,shift,"m"),scale("右環受力方向",36,3,angle,"°")];
    const lift=j=>G*sin(rad(angle(j))),moment=([i,j])=>lift(j)-shift(i)*F;
    const valid=q=>within(lift(q[1])/100-north,.05)&&within(moment(q)-spin,5);
    const side=seq(40,i=>[79,120-70*shift(i)]),turn=arc(36,219,120,88,72,-72);
    return {
      ask:text("兩人拉 100 kg 冰臺，各保持原加速度大小。較小者移左環向右拉，另一人轉右環。此刻臺向北加速度 @0±0.05 m/s²，對臺心的合力矩 @1±5 N·m。向右為 0°，逆時針為正。",north,spin),
      hint:"俯視圖上方是北。用質量乘加速度還原兩人受力，臺受力等大反向。右環在臺心東側 1 m，只有它的南北分力能使臺心往北或往南加速。",
      axes,example:example(axes,valid),grips:()=>[rail(0,side),rail(1,turn,gold)],
      draw([i,j],t){
        const center=[149,120],a=rad(angle(j)),k=.60*(.5+.5*t);
        R(76,14,149,212,steel,dim,16);
        for(const x of [111,187])R(x-4,25,8,190,bg,dim,4);
        for(const x of [79,149,219])L(x,24,x,216,dim,1,true);
        L(79,120,219,120,ink,1.6,true);C(...center,6,ink,bg,2);
        L(149,18,219,18,dim,1.5);L(149,14,149,22,ink,1.5);L(219,14,219,22,ink,1.5);
        R(163,10,42,17,bg);W(184,18,"1 m",ink,16);
        track(side,i,mint,5,9);
        P(turn,steel,6);ticks(turn,3,7);
        L(219,120,...turn[j],dim,4);
        const arrow=(x,y,u,v,color)=>{
          L(x,y,x-u*k,y-v*k,color,2,true);
          C(x-u*k,y-v*k,4,bg,color,2);
          A(x,y,x+u*k,y+v*k,color,4);
        };
        arrow(...side[i],F,0,mint);arrow(219,120,G*cos(a),-G*sin(a),gold);
        C(219,120,6,steel,gold,2);
        W(392,17,text("右環 @0°",angle(j)),gold,16);
        W(392,44,text("左環 @0 m",n(shift(i))),mint,16);
        W(392,80,text("向北"),dim,16);
        W(392,105,reading(lift(j)/100,north,.05,3)+" m/s²",ink,18);
        W(392,143,text("合力矩"),dim,16);
        W(392,169,reading(moment([i,j]),spin,5)+" N·m",ink,18);
        W(392,215,text("實箭頭指臺受力"),dim,16);
      },
      live:q=>text("冰臺向北 @0 m/s²，逆時針力矩 @1 N·m。負值表示反向。",reading(lift(q[1])/100,north,.05,3),reading(moment(q),spin,5)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"反作用力在冰臺上，原來的力在兩人身上。移動左環不改變合力，卻會改變臺的轉動。":
          !within(lift(q[1])/100-north,.05)?"先看右環。只有人跟臺之間的一個力能列入臺的合力，箭頭要看哪一支？":
          moment(q)>spin?"逆時針力矩偏大。向右拉時，放在臺心以北還是以南會增加順時針力矩？":"還需要逆時針力矩。向右的力不變，左環移到臺心以南會怎樣轉？");
      }
    };
  },"冰上的人拉動一座平臺。只量人的加速度，還缺什麼才能推出平臺受到的拉力？");

  kit.consequence.add("apparent-weight","電梯秤的雙簧夾",c=>{
    const [low,high]=c.rows.map(q=>q.ys[0]),limit=[13,19,25][c.round];
    const turns=i=>i+3,bias=j=>120+10*j;
    const axes=[axis("每根有效圈數",31,0,i=>String(turns(i))),choice("支撐彈簧",["單簧","雙簧並聯"],1),scale("電磁輔助力",42,0,bias,"N")];
    const deflection=([i,k,j])=>[low,high].map(F=>max(0,F-bias(j))*turns(i)/(80*(k+1)));
    const valid=q=>within(deflection(q)[0]-5,1.2)&&within(deflection(q)[1]-limit,1.2);
    const coil=(i,k)=>[49+59*k,219-5.3*turns(i)];
    const rack=seq(1,k=>seq(31,i=>[...coil(i,k),i,k])).flat();
    const contact=line(42,171,219,447,219);
    return {
      ask:text("乘客重播兩段電梯行程。移夾選支撐彈簧的圈數，跨到右列可並聯第二根。拖電磁接點輔助上推，兩次靜穩壓縮要依序為 5、@0 mm，各容許 1.2 mm。",limit),
      hint:"秤面很輕，上擋塊限制壓縮最小為零。每根留 n 圈時，剛度為 80/n N/mm。兩次都扣去同一輔助力。若兩次都壓得動，只調接點能改變壓縮量的差嗎？",
      axes,example:example(axes,valid),grips:()=>[pad(0,1,rack),rail(2,contact,gold)],
      draw([i,k,j],t){
        const load=[low,high],d=deflection([i,k,j]),top=coil(i,k)[1];
        W(78,15,text("@0 圈 × @1",turns(i),k+1),mint,16);
        L(19,219,139,219,dim,5);
        for(let r=0;r<2;r++){
          const x=coil(i,r)[0];
          S(x,38.8,x,219,34,13,steel);
          if(r<=k)S(x,top,x,219,turns(i),13,mint);
          for(let a=0;a<=31;a++)if(turns(a)%5===0)L(x-21,coil(a,r)[1],x-16,coil(a,r)[1],dim,1.5);
        }
        L(33,top,65+k*59,top,mint,5);
        for(let r=0;r<2;r++){
          const x=232+160*r,y=41+5*min(25.8,d[r]*t),color=r?blue:violet,Y=41+5*(r?limit:5);
          W(x,16,load[r]+" N",color,17);
          L(x-58,41,x+58,41,dim,1,true);
          for(const e of [-1,1]){
            L(x+e*53,Y-6,x+e*53,Y+6,ink,5);
            L(x+e*42,41,x+e*42,170,steel,2);
          }
          L(x-53,Y,x+53,Y,ink,1,true);
          R(x-35,y-5,70,10,color,bg,2);
          S(x-16,y+5,x-16,181,6,9,mint);
          if(k)S(x+16,y+5,x+16,181,6,9,mint);
          L(x-36,181,x+36,181,dim,3);
          A(x+32,179,x+32,max(y+6,179-.13*bias(j)),gold,3);
          if(d[r]*t>25.8)A(x+42,151,x+42,178,color,3);
          W(x,193,reading(d[r],r?limit:5,1.2)+" mm",color,16);
        }
        track(contact,j,gold,5,6);
        W(311,110,bias(j)+" N",gold,16);
      },
      live:q=>text("支持力由小到大，壓縮 @0 mm、@1 mm。",...deflection(q).map((d,i)=>reading(d,i?limit:5,1.2))),
      judge(q){
        const [l,h]=deflection(q),ok=valid(q);
        return result(ok,ok?"一個夾位和一種輔助力就能分辨兩種視重。用相同圈數換成雙簧，讀數的間距會減半。":
          !l?"第一段秤面碰到上擋塊了。光靠電磁力就足以支撐乘客，彈簧還會被壓縮嗎？":
          !within(h-l-(limit-5),2.4)?h-l>limit-5?"兩讀數隔太遠。有效圈數減少或多接一根時，秤會變硬還是變軟？":"兩讀數太接近。夾子往上移後，每多 1 N 能壓下幾毫米？":
          "間距接近了。試改輔助力，比較兩片秤面會一起往哪裡移。");
      }
    };
  },"同一名乘客做兩次試乘。即使都在往下走，秤的讀數也可能不同嗎？");

  kit.consequence.add("pulley-system","雙繩交會的導環",c=>{
    const right=c.round===2,scene=right?"右側景片":"左側景片";
    const [a,b]=c.rows.map(q=>q.ys[0]),strands=[2,6,3,1,4][c.rows[+right].x];
    const [force,speed]=[[177,.09],[194,.14],[212,.24]][c.round];
    const x=i=>1.68+.1*i,y=j=>.36+.16*j,r=k=>k+1;
    const axes=[scale("距左輪向右",21,1,x,"m"),scale("導環下垂",26,24,y,"m"),scale("錐輪捲繩半徑",29,0,r,"cm")];
    const rings=seq(21,i=>seq(26,j=>[68+42*x(i),25+42*y(j),i,j])).flat();
    const cone=line(29,285,203,451,145);
    const resolve=([i,j,k])=>{
      const l=x(i),h=4-l,d=y(j),sl=hypot(l,d),sr=hypot(h,d);
      return {side:b*h/sr-a*l/sl,down:d*(a/sl+b/sr),rate:.1*r(k)*d/(right?sr:sl)/strands};
    };
    const valid=q=>{
      const {side,down,rate}=resolve(q);
      return within(side,8)&&within(down-force,7)&&within(rate-speed,.02);
    };
    return {
      ask:text("兩景繩端在導環會合，拉力小的接左輪。兩輪相隔 4 m。拖環定位，移捲繩帶。環向下等速的這一刻，向下拉力 @0±7 N，側推力最多 8 N，@2升速 @1±0.02 m/s。",force,speed,scene),
      hint:text("兩邊張力用實測值。把沿繩的力各分成水平、鉛直兩段。錐輪每秒轉 10 rad，環速等於角速度乘半徑。沿@1繩子的速度分量還要除以 @0 段。",strands,scene),
      axes,example:example(axes,valid),grips:()=>[pad(0,1,rings),rail(2,cone,gold)],
      draw([i,j,k],t){
        const u=68+42*x(i),v=25+42*y(j),{down,side,rate}=resolve([i,j,k]);
        for(const col of [138.56,159.56,180.56,201.56,222.56])L(col,40,col,215,steel,1);
        for(let j=0;j<=26;j+=4)L(138.56,25+42*y(j),227,25+42*y(j),steel,1);
        W(152,13,"4 m",dim,16);L(84,17,121,17,dim,1);L(181,17,220,17,dim,1);
        const unit=min(.3,(v-6)/max(a,b));
        for(const [center,dir,T,color] of [[68,-1,a,violet],[236,1,b,blue]]){
          const d=hypot(center-u,25-v),x0=center+dir*21;
          P([[x0,111],[x0,25],[center,25],[u,v]],dim,2.4);
          C(center,25,9,steel,dim,2);C(center,25,3,ink);
          R(x0-10,111,20,24,steel,color,3);
          A(u,v,u+unit*T*(center-u)/d,v+unit*T*(25-v)/d,color,3);
        }
        L(u,v,u,229,gold,2);
        C(u,v,10,bg,mint,2);
        W(370,17,text("下拉 @0 N",reading(down,force,7,1)),ink,17);
        W(370,44,text("向右 @0 N",reading(side,0,8,1)),ink,17);
        W(370,71,text("@1 @0 m/s",reading(rate,speed,.02,3),scene),right?blue:violet,17);
        W(370,104,text("半徑 @0 cm",r(k)),gold,17);
        P([[285-166/29,205],[451,145],[451,205]],dim,2,steel,true);
        const [z,h]=cone[k],s=205-h;
        L(273,205,468,205,dim,4);
        ticks(cone,5,6);L(z,h,z,205,gold,5);
        L(z,h,452,128,gold,1.8);
        for(let u=0;u<4;u++){const y=h+s*((u+3*t)%4)/4;L(z-3,y,z+3,y,bg,1.5);}
        W(364,222,n(.1*r(k),1)+" m/s",gold,16);
      },
      live:q=>{
        const {down,side,rate}=resolve(q);
        return text("環要下拉 @0 N，繩向右拉 @1 N，@3每秒升 @2 m。",reading(down,force,7),reading(side,0,8),reading(rate,speed,.02,3),scene);
      },
      judge(q){
        const {down,side}=resolve(q),ok=valid(q);
        return result(ok,ok?"兩繩不必一樣斜。水平分力幾乎互抵，但只有沿繩的速度才能收起那一側的景片。":
          !within(side,8)?side>0?"右繩把導環往右帶。移近右輪下方，右繩的水平分力會變大還是變小？":"左繩的水平分力較大。要讓左繩陡一點，環該移向哪裡？":
          !within(down-force,7)?"側推力已夠小。若使兩繩都更接近鉛直，向下要拉得更用力嗎？":"下拉力合格。環移動一公尺，斜繩不一定多用一公尺。沿錐輪選另一個捲繩半徑。");
      }
    };
  },"兩條繩接到同一個導環。若兩邊張力不同，怎樣移動導環才不會把滑軌推向一側？");

  kit.consequence.add("force-time-profile","兩段力波推轉盤",c=>{
    const [speed,turn]=[[0,120],[1.7,180],[-2,60]][c.round],I=1.5;
    const pulses=c.rows.map(q=>{
      const F=q.ys[0],h=[0,.5,.25,.5,0][q.x],T=30/F/(1-h);
      return {F,h,T};
    });
    const [{T:l},{T:h}]=pulses;
    const at=i=>.02*(i+1),angle=j=>3*(j+1),arm=j=>.5*sin(rad(angle(j)));
    const axes=[scale("右推頭距軸",24,2,at,"m"),scale("左推頭自底部往左",23,21,angle,"°")];
    const straight=line(24,124.32,120,228,120),curve=arc(23,120,120,108,93,162);
    const omega=([i,j])=>30*(at(i)-arm(j))/I;
    // First temporal moment of each symmetric pulse, measured from the end.
    const rotation=([i,j])=>30*(at(i)*(l/2+h)-arm(j)*h/2)/I;
    const degrees=q=>rotation(q)*180/PI;
    const valid=q=>within(omega(q)-speed,.5)&&within(degrees(q)-turn,8);
    function sweep({T,F,h},t){
      if(t<=0)return 0;
      if(t>=T)return 30*(t-T/2);
      if(!h)return F*t*t/2;
      const d=h*T;
      return F*(t**3-max(0,t-d)**3-max(0,t-T+d)**3)/(6*d);
    }
    return {
      ask:text("靜止轉盤慣量 1.5 kg·m²。峰值較小的先從右側向上推，結束後馬上換左側向上推。移動兩推頭，讓淨轉角 @0±8°，末角速度 @1±0.5 rad/s，逆時針為正。",turn,speed),
      hint:"轉動慣量 1.5 kg·m²。兩波面積都是 30 N·s，對角速度的貢獻等於面積乘水平力臂再除以慣量，左右異號。求轉角時，從各波中點算到結束，每個貢獻持續多久？",
      axes,example:example(axes,valid),grips:()=>[rail(0,straight),rail(1,curve,gold)],
      draw([i,j],t){
        const time=t*(l+h),phi=(at(i)*sweep(pulses[0],time)-arm(j)*sweep(pulses[1],time-l))/I;
        const end=r=>[120+88*cos(r),120-88*sin(r)];
        C(120,120,108,steel,dim,2);
        C(120,120,89,bg,dim,1.5);
        for(let a=0;a<12;a++){
          const s=rad(a*30);L(...end(s),120+81*cos(s),120-81*sin(s),dim,1);
        }
        L(120,120,...end(rad(turn)),dim,2,true);
        L(120,120,...end(phi),blue,4);C(...end(phi),5,blue,ink,2);
        track(straight,i,mint,5,9);track(curve,j,gold,5,9);
        L(curve[j][0],120,...curve[j],gold,1.5,true);
        L(curve[j][0],120,120,120,gold,2);
        C(120,120,4,ink);
        const sx=206/(l+h);
        L(252,88,458,88,dim,1.5);
        for(const r of [0,1]){
          const {T,F,h}=pulses[r],p=r?curve[j]:straight[i],color=r?gold:mint;
          const x=252+sx*(r?l:0),w=T*sx;
          P([[x,88],[x+w*h,88-F*.58],[x+w*(1-h),88-F*.58],[x+w,88]],color,2,steel,true);
          A(...p,p[0],p[1]-F*.53,color,3);
          W(x+w/2,103,n(T)+" s",color,16);
        }
        L(252+sx*time,13,252+sx*time,88,ink,1.5);
        W(356,135,text("左力臂 @0 m",n(arm(j),3)),gold,16);
        W(356,161,text("右力臂 @0 m",n(at(i))),mint,16);
        W(356,194,reading(degrees([i,j]),turn,8,1)+"°",blue,19);
        W(356,220,reading(omega([i,j]),speed,.5)+" rad/s",ink,17);
      },
      live:q=>text("淨轉角 @0°，末角速度 @1 rad/s。兩次力矩峰值 @2、@3 N·m。",reading(degrees(q),turn,8),reading(omega(q),speed,.5),n(pulses[0].F*at(q[0])),n(pulses[1].F*arm(q[1]))),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"兩波的面積相等，先作用的那一波能讓盤多轉一段時間。交換先後會改變淨轉角，末角速度卻不變。":
          !within(omega(q)-speed,.5)?"先比較水平力臂。左推頭到軸始終是 0.5 m，但它到鉛直中心線的距離會改變。":
          "末角速度已合。若兩邊的水平力臂同時增長一樣多，第一段結束時轉得會更快嗎？");
      }
    };
  },"兩次力波的衝量一樣。先向一邊推、再反向推，物體會回到原來的位置嗎？");

  kit.consequence.add("power-lab","定時帶上的平拋包裹",c=>{
    const [p,q]=c.rows.map(r=>r.ys[0]),[H,X]=[[2.5,2.2],[2,3],[1.2,4]][c.round];
    const time=i=>(i+1)/10,mass=j=>5+j*j/100;
    const axes=[scale("充簧到第幾秒",38,2,time,"s"),scale("封裝後總質量",40,6,mass,"kg")];
    // A 4 s revolution. Keep a tooth on each side of the reference mark.
    const belt=s=>{
      const len=76+25*PI,side=s>=2?s-2:s,d=side*len/2;
      const a=d<=76?[55+d,71]:[131+25*sin((d-76)/25),96-25*cos((d-76)/25)];
      return s<2?a:[186-a[0],192-a[1]];
    };
    const lugs=seq(38,i=>belt(time(i))),level=line(40,252,210,252,42);
    const shot=([i,j])=>{
      const t=time(i),m=mass(j),h=q*(4-t)/(m*9.8),v=sqrt(2*p*t/m);
      return {t,h,v,x:v*sqrt(2*h/9.8)};
    };
    const valid=a=>within(shot(a).h-H,.1)&&within(shot(a).x-X,.15);
    return {
      ask:text("沿用兩個有用功率。皮帶一圈 4 s，移切換扣，先用小功率充簧，再用大功率升臺。拉水位改變包裹質量。從 @0±0.1 m 高水平彈出，落在右方 @1±0.15 m。",H,X),
      hint:"只計包裹質量。兩段的功率乘時間，分別是平拋動能與重力位能。水先封裝，忽略損耗。若將兩段用時互換，飛得更遠嗎？",
      axes,example:example(axes,valid),grips:()=>[rail(0,lugs),rail(1,level,gold)],
      draw([i,j],t){
        const {h,x,t:change}=shot([i,j]),run=min(4,5.6*t),u=max(0,(t-4/5.6)/(1-4/5.6));
        W(93,18,text("切換 @0 s",time(i)),mint,17);
        for(const a of [55,131]){
          C(a,96,20,steel,dim);
          for(let s=0;s<3;s++){
            const phi=2*PI*s/3+run*(76+25*PI)/50;
            L(a,96,a+14*cos(phi),96+14*sin(phi),dim,3);
          }
          C(a,96,4,ink);
        }
        P(seq(100,k=>belt(4*k/100)),steel,9);
        P(seq(i+1,k=>belt(k/10)),mint,5);
        P(seq(39-i,k=>belt((i+1+k)/10)),blue,5);
        ticks(lugs,4,5);C(...belt(0),5,ink,bg);
        C(...belt(run),4,ink,bg);
        W(91,157,text("充簧 @0 J",n(p*change)),mint,17);
        W(91,184,text("升臺 @0 J",n(q*(4-change))),blue,17);
        W(90,217,text("整圈 4 s"),dim,16);
        const y=level[j][1];
        P([[184,42],[244,42],[244,210]],dim,2,steel,true);
        P([[244-1.5*j,y],[244,y],[244,210]],gold,1,blue,true);
        L(244-1.5*j,y,252,y,gold,3);ticks(level,5,7);
        W(224,17,n(mass(j))+" kg",gold,17);
        const scale=min(36,153/max(X,x),139/max(H,h)),top=193-scale*h,foot=302+scale*x;
        W(383,18,text("高 @0 m",reading(h,H,.1)),ink,17);
        L(281,193,470,193,dim,2);
        L(288,193,288,41,steel,3);
        L(284,193-H*scale,321,193-H*scale,mint,3,true);
        L(302+scale*(X-.15),193,302+scale*(X+.15),193,gold,8);
        const ball=s=>[302+(foot-302)*s,top+h*scale*s*s];
        P(seq(26,k=>ball(k/26)),blue,2);
        const base=193-h*scale*max(0,run-change)/(4-change);
        R(285,base+3,30,6,steel,dim,2);
        const [cx,cy]=u?ball(u):[302,base];
        R(cx-7,cy-8,14,10,gold,ink,2);
        W(383,220,text("水平 @0 m",reading(x,X,.15)),gold,17);
      },
      live:a=>{
        const {h,x,v}=shot(a);
        return text("包裹高 @0 m，離臺速率 @1 m/s，水平飛行 @2 m。",reading(h,H,.1,3),n(v,3),reading(x,X,.15,3));
      },
      judge(a){
        const ok=valid(a),{h,x}=shot(a);
        return result(ok,ok?"兩段用時互換，升高量不同，飛行時間也會改變。水平距離卻只跟兩段用時的乘積有關，質量不變時會落在同一處。":
          !within(h-H,.1)?h>H?"臺升得太高。加水或縮短升臺時間，哪個會同時減少平拋初速？":"臺升得不夠。先算大功率馬達分到幾焦耳，再看要升起幾公斤。":
          x>X?"出發高度合適，包裹飛過頭了。保持高度時，若提早切換到升臺，可換成較重還是較輕的包裹？":"出發高度合適，平拋初速不夠。要讓每公斤多分到動能，切換時刻和水量該怎麼一起改？");
      }
    };
  },"兩臺馬達各運作一段時間，一臺蓄能、一臺把包裹升高。工作時間互換，包裹會飛得更遠嗎？");

  kit.consequence.add("wind-turbine","跨過兩股風的葉輪",c=>{
    const [low,high]=c.rows.map(q=>q.ys[0]/(PI*[8,16,12,10,6][q.x]**2));
    const [goal,share]=[[60,20],[75,45],[60,75]][c.round];
    const boom=arc(30,176,218,110,225,315),r=j=>j+5;
    const blades=i=>line(15,boom[i][0]+28,boom[i][1]-23,boom[i][0]+28,boom[i][1]-92);
    const axes=[scale("吊臂從中央往右",30,0,i=>3*(i-15),"°"),scale("伸縮葉片半徑",15,0,r,"m")];
    const output=([i,j])=>{
      const x=(boom[i][0]-176)/(4.6*r(j)),a=Math.acos(max(-1,min(1,x)));
      const l=r(j)**2*(a-sin(a)*cos(a)),b=PI*r(j)**2-l;
      return {l,b,p:low*l+high*b,s:100*low*l/(low*l+high*b)};
    };
    const valid=q=>within(output(q).p-goal,8)&&within(output(q).s-share,10);
    return {
      ask:text("新風機跨兩股正面風，原輸出較小的場地在左。沿弧移輪心，拉葉尖調半徑。總輸出 @0±8 kW，左區要供應總電力的 @1～@2%。效率不變，兩區獨立相加。",goal,share-10,share+10),
      hint:"把原功率除以原掃掠面積 πr²，就得到各區每平方公尺能發的電力。圖上列出新面積。輪心在分界時，兩邊供的電會一樣多嗎？",
      axes,example:example(axes,valid),grips:([i])=>[rail(0,boom),rail(1,blades(i),gold)],
      draw([i,j],t){
        const [x,y]=boom[i],radius=r(j)*4.6,{l,b,p,s}=output([i,j]);
        const cut=Math.acos(max(-1,min(1,(x-176)/radius)));
        for(const col of [30,86,142,210,266,322])for(let h=28;h<205;h+=50){
          C(col,h,6,bg,steel,1);
          if(col<176)C(col,h,1.8,violet);
          else L(col-3,h,col+3,h,blue,2);
        }
        L(176,12,176,225,ink,1.4,true);L(176,218,x,y,steel,11);C(176,218,8,steel,dim);
        C(x,y,radius,bg,blue,2.5);
        if(cut>0)P(seq(56,h=>{
          const a=PI+cut*(h/28-1);return [x+radius*cos(a),y+radius*sin(a)];
        }),violet,2.5,steel,true);
        if(l>1e-6&&b>1e-6)L(176,y-radius*sin(cut),176,y+radius*sin(cut),ink,2,true);
        for(let k=0;k<3;k++){
          const a=2*PI*(k/3+t)-PI/2,pos=(d,da=0)=>[x+radius*d*cos(a+da),y+radius*d*sin(a+da)];
          P([[x,y],pos(.44,-.16),pos(1),pos(.72,.09),pos(.38,.12)],ink,1.3,k===0?gold:dim,true);
        }
        track(boom,i,mint,5,5);
        const rail=blades(i);
        P(rail,gold,2);ticks(rail,5,5,gold);
        L(x,y-radius,...rail[j],gold,2,true);
        L(352,17,352,222,steel,2);
        W(415,22,text("左區"),violet,16);
        W(415,47,n(l,1)+" m²",ink,17);
        W(415,83,text("右區"),blue,16);
        W(415,108,n(b,1)+" m²",ink,17);
        W(415,145,"r = "+r(j)+" m",gold,16);
        W(415,176,reading(p,goal,8)+" kW",ink,17);
        W(415,210,text("左 @0%",reading(s,share,10,1)),violet,17);
      },
      live:a=>{
        const {p,s,l,b}=output(a);
        return text("左 @0、右 @1 m²，合計發電 @2 kW，左區占 @3%。",n(l,2),n(b,2),reading(p,goal,8),reading(s,share,10));
      },
      judge(a){
        const {s,p}=output(a),ok=valid(a);
        return result(ok,ok?"先前發電少的地方，每平方公尺不一定弱。換成同一片葉輪後，要看它掃過兩區的面積和兩地風速。":
          !within(s-share,10)?s>share?"左區占比過高。移動輪心時，哪一邊掃過的面積縮小了？":"左區占比太低。先看左區每平方公尺能發多少電，再決定要分多少面積。":
          p>goal?"分配合適，總功率太高。縮短葉片時，兩區面積會按同一比例縮小嗎？":"分配合適，但總功率不足。伸長葉片後，再看是否需要補移輪心。");
      }
    };
  },"發電量小的風機，換成和另一台一樣長的葉片後，功率一定還比較小嗎？");

  kit.consequence.add("vertical-circle","雙環吊架的瞬間負載",c=>{
    const [X,Y]=[[0,3],[5,5],[-6,3]][c.round];
    const [low,high]=c.rows.map(q=>q.ys[0]),length=c.rows.map(q=>[1,.5,1.5,.8,2][q.x]);
    // Each full turn has a single mark at the bottom. The outer circles
    // are angular scales. The thin inner orbits retain the radius ratio.
    const axes=[scale("左球從最低點逆時針",89,0,i=>4*i,"°"),scale("右球從最低點逆時針",89,0,i=>4*i,"°")];
    const vector=(F,i)=>{
      const a=rad(4*i),T=F-3*.2*9.8*(1-cos(a));
      return {T,x:T*sin(a),y:T*cos(a)};
    };
    const Ls=seq(89,i=>vector(low,i)),Rs=seq(89,i=>vector(high,i));
    const load=([i,j])=>[Ls[i].x+Rs[j].x,Ls[i].y+Rs[j].y];
    const error=q=>hypot(load(q)[0]-X,load(q)[1]-Y);
    const valid=q=>error(q)<=.8+1e-9;
    const ctr=[102,378],arcs=ctr.map(x=>arc(89,x,110,86,90,-266));
    return {
      ask:text("兩繩同掛一架，最低點張力小的在左。拖兩個角盤，選兩球同一瞬間的位置。架子受到的合拉力要向右 @0 N、向下 @1 N，與目標向量相差至多 0.8 N。負值向左。",X,Y),
      hint:"內圈才是球的軌道。球升高相當於半徑的幾倍，張力就比最低點少幾倍的 5.88 N。繩拉架子的方向從圓心指向球。兩球一定要一樣高才能抵銷水平分力嗎？",
      axes,example:example(axes,valid),grips:()=>[rail(0,arcs[0]),rail(1,arcs[1],gold)],
      draw([i,j],t){
        const [x,y]=load([i,j]),s=min(6,40/max(.01,abs(x),abs(X)),58/max(abs(y),Y));
        for(const side of [0,1]){
          const k=side?j:i,u=ctr[side],r=33*length[side],p=arcs[side],a=rad(4*k),v=side?Rs[j]:Ls[i];
          const color=side?gold:mint,bx=u+r*sin(a),by=110+r*cos(a);
          C(u,110,86,bg,steel,5);ticks(p,5,5);
          C(u,110,r,bg,dim,1.2);L(u,110,u,196,dim,1,true);
          L(u,110,...p[k],dim,2,true);L(u,110,bx,by,ink,2);
          A(u,110,u+4*t*v.x,110+4*t*v.y,color,3.5);
          C(bx,by,6,color,ink,1.5);C(u,110,4,steel,ink,1);
          W(u,221,4*k+"°     "+n(v.T,2)+" N",color,17);
        }
        W(240,15,text("合拉力"),ink,16);
        L(194,85,286,85,dim,1.5);L(240,32,240,148,dim,1.5);
        C(240+s*X,85+s*Y,.8*s,bg,ink,2);
        A(240,85,240+s*t*x,85+s*t*y,blue,3.5);
        W(240,162,"→ "+n(x,2),blue,16);
        W(240,188,"↓ "+n(y,2),blue,16);
        W(240,215,"N",dim,16);
      },
      live:a=>text("合拉力向右 @0 N，向下 @1 N。向量差的大小是 @2 N。",...load(a).map(v=>n(v,3)),reading(error(a),0,.8,3)),
      judge(a){
        const ok=valid(a),[x,y]=load(a);
        return result(ok,ok?"繩把球往圓心拉，卻把吊架往球拉。就算兩處的張力不同，合力仍能落在同一個標圈。":
          abs(x-X)>abs(y-Y)?"先比較水平方向。把一顆球移到同高度的另一側，張力大小和向下分力會變嗎？":
          y>Y?"吊架被拉得太往下。把球升到軸以上時，向下分力會改變符號，張力也在變。":"吊架還少了向下的拉力。哪顆球往底部移動時，繩的張力增加得更多？");
      }
    };
  },"兩條繩掛在同一個架子。球繞到軸的上方時，吊架還會被往下拉嗎？");

  kit.consequence.add("satellite-orbit","用兩枚圖釘畫轉移軌道",c=>{
    const [inside,outside]=c.rows.map(q=>-199300/q.ys[0]),mid=(inside+outside)/2;
    const [entry,exit]=[[[-inside,0],[outside,0]],[[0,inside],[0,-mid]],[[mid,0],[-outside,0]]][c.round];
    const instruction=[
      "左側接內圈，右側接外圈",
      "下方接內圈，上方接中圈",
      "右側接中圈，左側接外圈"
    ][c.round];
    const focus=i=>2000*(i+1),cord=j=>18000+1000*j;
    const axes=[scale("兩焦點間距",16,16,focus,"km"),
      choice("第二枚圖釘的方位",["地心右方","地心上方","地心左方"],1),
      scale("兩釘間繞筆的線長",62,59,cord,"km")];
    const dir=[[1,0],[0,-1],[-1,0]];
    const holes=dir.flatMap(([x,y],k)=>seq(16,i=>[365+5.3*x*(i+1),111+5.3*y*(i+1),i,k]));
    const end=line(62,24,213,456,213);
    const radii=([i,k,j])=>[(cord(j)-focus(i))/2,(cord(j)+focus(i))/2];
    const valid=q=>{
      const [p,a]=radii(q),[u,v]=dir[q[1]];
      return p>6371&&hypot(p*u+entry[0],p*v+entry[1])<=1000&&hypot(a*u-exit[0],a*v-exit[1])<=1000;
    };
    return {
      ask:text("把兩筆比力學能各換算成等能圓軌道。中圈取兩半徑的平均。右圖移第二釘，下方拉線，畫出橢圓。@0，兩個地心距離各容許 1000 km。",instruction),
      hint:"圓半徑是 199300 除以比力學能的絕對值，單位 km。地心是第一個焦點。橢圓的近、遠地距相加等於線長，相減是兩釘的距離。筆尖離哪一枚釘較近時，離地心較遠？",
      axes,example:example(axes,valid),grips:()=>[pad(0,1,holes),rail(2,end,gold)],
      draw([i,k,j],t){
        const a=cord(j)/2,h=focus(i)/2,b=sqrt(max(0,a*a-h*h));
        const [u,v]=dir[k],s=86/max(a,h+6371),x=123,y=99;
        const pos=(l,r=0)=>[x+s*(l*u-r*v),y+s*(l*v+r*u)];
        const pencil=z=>pos(a*cos(z),b*sin(z)),earth=pos(-h),pin=pos(h);
        L(245,12,245,185,steel,2);
        C(...earth,6371*s,blue,dim,1);
        if(h<a){
          const stroke=pencil(2*PI*t-PI*.32);
          P(seq(88,n=>pencil(n*PI/44)),a-h<=6371?red:ink,2);
          P([earth,stroke,pin],gold,2);C(...stroke,5,gold,bg,1.5);
          C(...pencil(PI),4,violet);C(...pencil(0),4,blue,ink,1.5);
        }else L(...earth,...pin,red,3,true);
        C(...earth,4,bg,ink);C(...pin,4,mint,bg);
        for(let r=0;r<3;r++){
          const arm=holes.slice(17*r,17*r+17).map(p=>p.slice(0,2));
          L(365,111,...arm[16],steel,7);ticks(arm,4,5);
        }
        C(365,111,5,blue,ink,1);
        const target=holes[k*17+i].slice(0,2);
        L(365,111,...target,mint,3);
        W(365,149,text("釘距 @0 km",focus(i)),mint,16);
        W(365,177,text("線長 @0 km",cord(j)),gold,16);
        track(end,j,gold,5,9);
      },
      live:a=>{
        const [p,q]=radii(a);
        return p<=0?"線長不夠，拉不出橢圓。":
          text("近地距 @0 km，遠地距 @1 km。",p,q);
      },
      judge(a){
        const [p,q]=radii(a),[u,v]=dir[a[1]],ok=valid(a);
        return result(ok,ok?"能量決定了兩條參照圓的半徑。改變兩釘間距可以改變橢圓形狀，線長不變時半長軸仍一樣。":
          p<=0?"線要繞過筆尖。兩枚釘的距離若不小於線長，還能拉出曲線嗎？":
          p<=6371?"紅線穿進地球。保持線長，把兩釘拉近，近地點會離地表更遠嗎？":
          u*exit[0]+v*exit[1]<=0?"方向還不合。從藍色地心朝綠釘看，前方是橢圓離地心較近還是較遠的一端？":
          !within((p+q)-(hypot(...entry)+hypot(...exit)),2000)?"先看近地距與遠地距的和。只移圖釘，這個和會變嗎？":"長軸已接近。若要讓近地距縮短、遠地距增加，兩釘要靠近還是分開？");
      }
    };
  },"兩顆衛星都受地球束縛。比力學能較接近零的那顆，換成等能圓軌道後半徑會比較大嗎？");
})(window.ProbeLab);
