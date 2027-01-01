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

  kit.consequence.add("relative-motion","流れてくる荷物をすくう",c=>{
    const [T,D]=c.anchor.ys,U=[9,15,23][c.round];
    const at=i=>2*i,clock=j=>j/5;
    const axes=[scale("岸から荷物まで",30,3,at,"m"),scale("船で網を上げる時刻",45,44,clock,"s")];
    const errors=([i,j])=>[3*clock(j)-U-D*clock(j)/T,at(i)-60*clock(j)/T];
    const valid=a=>within(errors(a)[0],.35)&&within(errors(a)[1],1.2);
    // Use equal scale in both directions. Dragging the boat
    // places the net on the original course and inverts distance to time.
    const bridge=139-4.6*U,chute=line(30,40,bridge,316,bridge);
    const boat=s=>[40+276*s/T,139+4.6*D*s/T],net=seq(45,j=>boat(clock(j)));
    return {
      ask:text("真上から見た図で、下が下流。船の出発と同時に @0 m 上流の橋から荷物を落とす。橋に沿って荷物を動かし、航路上で船を動かして網を引く時刻を決める。誤差は流れに沿って 0.35 m、横断方向に 1.2 m 以内。",U),
      hint:text("荷物は毎秒 3 m、船は毎秒 @0 m 下流に進む。流れに沿った位置がそろう時刻に、船は川幅のどのあたりまで進む？",n(D/T,4)),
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
        W(407,50,text("上流 @0 m",U),mint,16);
        W(407,84,at(i)+" m",mint,18);
        W(407,130,n(clock(j))+" s",gold,19);
        W(407,227,"3 m/s ↓",blue,15);
      },
      live:a=>text("船から見た荷物　下流へ @0 m、対岸へ @1 m。",...errors(a).map((x,k)=>reading(x,0,k?1.2:.35,4))),
      judge(a){
        const [x,y]=errors(a),ok=valid(a);
        return result(ok,!within(x,.35)?x>0?"荷物が船を追い越しました。橋で位置を動かしても流速は同じです。網を早く上げてみては？":"荷物がまだ追いつきません。下流方向の相対速度を使います。川を横切る速さまで引いていませんか？":
          ok?"同じ瞬間に両方向とも網の中です。船を速くしたら、橋のどこで荷物を落とすかも変わります。":
          y>0?"荷物は船より対岸寄りです。時刻はそのまま、橋の上で出発した岸へ寄せてみます。":"船が荷物の流れる線を通り過ぎました。時刻が合ったら、渡った距離にも合わせます。");
      }
    };
  });

  kit.consequence.add("ticker-tape","二度の光を重ねる流し撮り",c=>{
    const {z,ys:[d]}=c.anchor,[h,k]=[[1,5],[2,6],[3,7]][c.round];
    const step=z<=20?.25:z<=30?.5:z<=40?1.25:2.5;
    const speed=i=>i/50,back=j=>j*step;
    const axes=[scale("カメラの速さ",56,4,speed,"m/s"),scale("スリットの左移動",48,1,back,"mm")];
    // d = x5 − x4 = 9 x1. A camera moves uniformly from the same origin.
    const relative=(i,r)=>d*r*r/9-speed(i)*z*r,offset=([i,j],r)=>relative(i,r)+back(j);
    const valid=a=>[h,k].every(r=>within(offset(a,r),step*.55));
    const drive=arc(56,379,119,74,135,405),slots=line(48,254,185,26,185);
    return {
      ask:text("第 0 打点で車と同じ位置からカメラを右へ等速で動かします。車輪とスリットを調整し、第 @0、@1 打点のライトを両方ともスリットの中心から @2 mm 以内に。",h,k,n(step*.55,4)),
      hint:text("静止からの等加速度運動で、第 n 打点の位置は @0×n² mm。まずカメラから見て二つの光が重なるか調べ、次にスリットを合わせます。",n(d/9,3)),
      axes,example:example(axes,valid),grips:()=>[rail(0,drive),rail(1,slots,gold)],
      draw([i,j],t){
        const loc=r=>254+4.75*relative(i,r)/step,x=slots[j][0];
        W(83,20,text("打点間隔 @0 ms",z),ink,16);
        W(215,20,text("左へ @0 mm",back(j)),gold,16);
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
        W(140,220,text("1 目盛 @0 mm",step),gold,16);
        C(379,119,55,steel,dim);
        for(let o=0;o<4;o++){
          const a=(i*t/28+o/2)*PI;
          L(379,119,379+49*cos(a),119+49*sin(a),dim,3);
        }
        dial(drive,i,379,119,mint,4);
        W(379,218,text("第 @0、@1 打点",h,k),ink,16);
      },
      live:a=>text("スリットの中心より右が正。二度のずれは @0、@1 mm。",n(offset(a,h),4),n(offset(a,k),4)),
      judge(a){
        const diff=offset(a,k)-offset(a,h),ok=valid(a);
        return result(ok,text("二度の間にライトがカメラに対して @0 mm 移動。",n(diff,3))+
          (ok?"車が加速しても二枚は重なります。カメラが合わせたのはこの区間の平均速度です。":
            abs(diff)>step*1.1?diff>0?"二点目が右です。カメラが遅く、スリットを動かしても間隔は変わりません。":"二点目が左です。カメラがこの区間の平均速度より速く進んでいます。":"二つの光は近づきました。スリットだけを動かして両方の光を通します。"));
      }
    };
  });

  kit.consequence.add("vernier-micrometer","閉めても抜ける薄板ケース",c=>{
    const d=c.anchor.ys[0],count=2+c.round,H=[29.56,40.76,49.96][c.round];
    const shim=i=>5+i,feed=j=>j,thick=j=>feed(j)/50;
    const axes=[scale("スペーサーの厚さ",19,0,shim,"mm"),scale("くさびの押し込み",60,0,feed,"mm")];
    const gap=([i,j])=>n(H-count*d-shim(i)-thick(j),4);
    const valid=a=>within(gap(a)-.06,.02);
    const rack=line(19,39,199,39,41),wedge=line(60,100,190,409,190);
    return {
      ask:text("深さ @0 mm のケースに同じ厚さの板を @1 枚重ねます。左でスペーサーを選び、下のくさびを 1 mm 押すごとに 0.02 mm 厚くします。ふたの下に 0.04～0.08 mm 残します。",H,count),
      hint:text("ノギスの @0 mm に枚数を掛けます。くさびは最大 1.2 mm なので、隣り合う二種類のスペーサーが使える場合もあります。",d),
      axes,example:example(axes,valid),grips:()=>[rail(0,rack),rail(1,wedge,gold)],
      draw([i,j],t){
        const z=1.47,x=wedge[j][0],floor=143,h=thick(j)*z,b=floor-h-shim(i)*z,crown=b-count*d*z,top=floor-H*z;
        track(rack,i,mint,5,11);
        W(48,220,shim(i)+" mm",mint,17);
        for(let k=0;k<=19;k++)L(60,rack[k][1],69+k*1.25,rack[k][1],k===i?mint:steel,5);
        W(194,19,text("@0 枚 × @1 mm",count,d),blue,16);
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
        W(260,221,text("くさびの厚さ @0 mm",n(h/z)),gold,17);
      },
      live:([i,j])=>text("全体の厚さ @0 mm、すき間 @1 mm。負ならふたが閉まりません。",n(H-gap([i,j])),gap([i,j])),
      judge(a){
        const r=gap(a),ok=valid(a);
        return result(ok,ok?"板の厚さは枚数分だけ加わります。本尺の 1 目盛より小さいすき間も、くさびで調整できます。":
          r<.04?"きつすぎます。くさびを戻し、ゼロでも詰まるならスペーサーの厚さを確認します。":
          "ふたの下が空きすぎています。くさびの残りの長さで余分なすき間を埋められますか？");
      }
    };
  });

  kit.consequence.add("incline","滑る箱をロープで軽くする",c=>{
    const {x,z:mu,ys:[a0,N]}=c.anchor,drop=[1,2.5,4][c.round];
    const angle=i=>i*2.5,force=j=>j/4;
    const axes=[scale("ロープと斜面の角度",24,23,angle,"°"),scale("補助ロープの張力",36,8,force,"N")];
    const normal=([i,j])=>force(j)*sin(rad(angle(i)));
    const accel=([i,j])=>a0-(force(j)*cos(rad(angle(i)))-mu*normal([i,j]))/2;
    const valid=a=>within(normal(a)-drop,.23)&&within(accel(a),.10);
    const x0=80,y0=184,turn=arc(24,x0,y0,146,-x,-x-60),pull=line(36,401,53,401,201);
    return {
      ask:text("2 kg の荷物は斜面を下っています。滑車を弧に沿って動かし、ばねばかりを下に引きます。今の垂直抗力を元より @0±0.23 N 小さくし、斜面方向の加速度の大きさを 0.10 m/s² 以下に。",drop),
      hint:text("ロープが箱を持ち上げる向きに働くと、動摩擦力も小さくなります。動摩擦係数は @0 のままです。斜面に沿う張力の成分だけで足りますか？",mu),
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
        W(63,14,text("角度 @0°",angle(i)),mint,16);
        W(303,17,"μ = "+mu,ink,16);
        W(149,215,x+"°",ink,18);
        P(pull,steel,8);ticks(pull,4,13);
        S(401,41,401,pull[j][1],7,8,gold);
        W(401,224,F+" N",gold,18);
      },
      live:a=>text("垂直抗力 @0 N、元より @1 N 減少。斜面下向きの加速度 @2 m/s²。",n(N-normal(a),4),n(normal(a),4),n(accel(a),5)),
      judge(a){
        const ok=valid(a);
        return result(ok,ok?"垂直抗力が小さくなると摩擦も減ります。青い斜面方向の成分がその分を補いました。":
          normal(a)>drop+.23?"持ち上げる力が大きすぎます。斜面と糸の角度を保ったまま張力を変えると、青と金の成分はどう変わりますか？":
          !within(normal(a)-drop,.23)?"荷重を減らすのは金色の成分です。張力を変えずに滑車をどこへ動かすと、この部分が伸びますか？":
          accel(a)>0?"荷重は合いましたが、箱はまだ加速しています。持ち上げる成分を保って斜面方向の力を増やします。":"箱は下りながら減速しています。金色の成分を保ち、青い成分を減らすには？");
      }
    };
  });

  kit.consequence.add("rope-over-edge","ロープを止めるばねの留め具",c=>{
    const {x:length,z:h,ys:[a]}=c.anchor,g=9.8,d=[.4,.65,.9][c.round];
    const latch=i=>.02*i,stiff=j=>round(15*1.063**j);
    const axes=[scale("留め具までの距離",24,0,latch,"m"),scale("巻きばねのばね定数",56,6,stiff,"N/m")];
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
      ask:text("1 m あたり 1 kg のロープが静止から滑り、留め具でばねが伸び始めます。留め具と巻きばねを調整し、合計 @0±0.02 m で反転。反転時の加速度の大きさは出発時より 1.8～3.8 m/s² 大きく。",d),
      hint:text("s m 滑ると下がった分の重力も加わり、重力の仕事は 9.8s(@0＋s/2) J。反転時には全部ばねに蓄えられます。引き戻す合力をロープ全体の質量で割ります。",h),
      axes,example:example(axes,valid),grips:()=>[rail(0,latchLine),rail(1,wheel,gold)],
      draw([i,j],t){
        const b=latch(i),k=stiff(j),s=distance([i,j]),x=u=>46+224*u,u=min(1,s)*t;
        W(138,17,"後端の最初の 1 m",ink,16);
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
        W(386,219,text("出発 @0 m/s²",a),ink,16);
      },
      live:q=>distance(q)>=length-h?"ロープの後端が机の端に来ても反転していません。":
        text("さらに @0 m 滑って反転。加速度の大きさは出発時より @1 m/s² 増加。",n(distance(q),5),n(extra(q,distance(q)),5)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"垂れるほど重力の仕事の曲線が急になります。二つの曲線が出会う時、ばねはすでに重力より強く引いています。":
          !within(distance(q)-d,.02)?distance(q)>d?"金色の線が白い線に追いつくのが遅れました。早く留めるか、ばねを硬くして交点の変化を見ます。":"ばねが早く仕事を蓄え切りました。留め具までの距離を延ばすとどうなりますか？":
          "折り返し位置は合いました。蓄えるエネルギーが同じなら、硬いばねを短く伸ばすと引く力は大きくなりますか？");
      }
    };
  });

  kit.consequence.add("stacked-block-friction","荷台のヘアピンカーブ",c=>{
    const {x:m,z:F,ys:[a]}=c.anchor,[target,clear]=[[1.8,1.8],[2.5,3.4],[3.1,5.4]][c.round];
    const run=i=>(i+1)/10,radius=j=>(j+6)/10,gear=k=>[.05,0,-.05][k];
    const axes=[scale("助走距離",33,30,run,"m"),scale("往路と復路の間隔",36,1,j=>2*radius(j),"m"),
      choice("カーブでの推力",["5% で押す","惰性で進む","5% で制動"],1)];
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
      ask:text("荷台を動かし助走距離とギアを選びます。静止から元の推力で発進し、半円に入るとギアが切り替わります。出口で往復の間隔を @0 m 以上にし、@1±0.08 s で曲がり、荷物を滑らせないこと。",clear,target),
      hint:text("助走の加速度は @0 m/s²。カーブの接線方向の推力は @1 N を基準にします。レールは荷台だけを押します。摩擦は接線方向と向心方向の合力です。最も速い場所は？",a,F),
      axes,example:example(axes,valid),grips:()=>[pad(0,2,rack),rail(1,end,gold)],
      draw([i,j,k],t){
        const {r,u,time,b,need}=course([i,j,k]),cy=32+22*r,[x,y]=lane(i,k);
        W(149,19,text("助走 @0 m",run(i)),mint,18);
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
        W(141,205,text("進入 @0 m/s",n(u,2)),ink,17);
        W(141,226,"μₛ = 0.4",dim,16);
      },
      live:q=>{
        const {time,need}=course(q);
        return text("一体で動くには @0 N、限界 @1 N。",n(need,4),n(3.92*m))+
          (time===null?"カーブ内で止まります。":text("滑らなければカーブに @0 s。",n(time,5)));
      },
      judge(q){
        const ok=valid(q),{need,r,time}=course(q);
        return result(ok,time===null?"制動で途中停止しました。進入時の運動エネルギーを確認します。":
          need>3.92*m?"静止摩擦の限界を超えます。加速なら出口、制動なら入口を調べます。半径が小さくても負担が増します。":
          2*r<clear?"往路と復路が近すぎます。半径を広げると半周の距離も伸びます。":
          ok?"荷物は滑りません。推力がゼロでも向きを変えるには横方向の摩擦が必要です。":
          "摩擦は足ります。半周の距離と入口・出口の速さの平均から助走距離を調整します。");
      }
    };
  });

  kit.consequence.add("two-rope-equilibrium","つり下げた照明の二つの弦",c=>{
    const {x,z,ys:T}=c.anchor,f=[[30,30],[36,54],[42,28]][c.round];
    const length=i=>.28+.04*i;
    const axes=[scale("左の弦長",27,25,length,"m"),scale("右の弦長",27,1,length,"m"),
      choice("右弦の振動",["腹一つの基本音","腹が二つの振動"],1)];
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
      ask:text("つり糸は 1 m あたり 10 g の軽い弦とし、測った張力を使います。照明からクリップまでの振動数を左 @0 Hz、右 @1 Hz に。許容差は各 2 Hz。左は基本音、右は外列で腹二つに切り替わります。",...f),
      hint:"両端は固定端です。張力を 0.010 kg/m で割った値の平方根が波の速さです。基本音の波長は弦長の 2 倍。腹を一つ増やすと波長はどうなりますか？",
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
      live:a=>text("左 @0 Hz、右 @1 Hz。右の弦の腹は @2 個。",...freq(a).map(v=>n(v,4)),a[2]+1),
      judge(a){
        const ok=valid(a),[l,r]=freq(a);
        return result(ok,ok?"張力が大きいほど波は速く進みます。音の高さは弦長や振動の仕方にもよるので、強く張った側の音が高いとは限りません。":
          !within(l-f[0],2)?l>f[0]?"左の音が高すぎます。クリップが照明から離れると、一往復の時間はどうなりますか？":"左の音が低すぎます。張力を変えずに、波が進む距離を短くできますか？":
          r<f[1]&&a[2]?"腹が二つでも右の音はまだ低すぎます。右のクリップを照明に近づけると、音はどう変わりますか？":
          r>f[1]?"右の音が高すぎます。振動する部分を長くするか、腹を一つにしてみます。":"右の音が低すぎます。右クリップの列を替え、腹の数と振動数の関係を見ます。");
      }
    };
  });

  kit.consequence.add("force-table","力を受ける円盤と時限ゲート",c=>{
    const {x:d,z:F}=c.anchor,[T,X,Y]=[[1,3,2],[1.5,-4,4],[2,1,-4]][c.round];
    const fx=3-F*[1,0,.6][d],fy=4-F*[0,1,.8][d];
    const speed=i=>.35*i;
    const axes=[scale("発射角",89,48,i=>4*i,"°"),scale("引いて与える初速",15,0,speed,"m/s")];
    const pos=([i,j],s)=>[speed(j)*cos(rad(4*i))*s+fx*s*s/4,speed(j)*sin(rad(4*i))*s+fy*s*s/4];
    const miss=q=>{const [u,v]=pos(q,T);return hypot(u-X,v-Y);};
    const valid=q=>within(miss(q),.2*T);
    const bearing=arc(89,118,120,97,0,-356);
    const sling=i=>seq(15,k=>[118-(9+6*k)*cos(rad(4*i)),120+(9+6*k)*sin(rad(4*i))]);
    return {
      ask:text("真上から見ます。2 kg の円盤は発射後、元の三つの一定の力を受けます。緑を回し、金の留め具を引いて発射。@0 s 後に (@1, @2) m、半径 @3 m のゲート内へ。東が 0°、反時計回りが正です。",T,X,Y,n(.2*T)),
      hint:"東と北を別々に考えます。変位は初速度と時間の積に、合力の成分と時間の 2 乗の積を 4 で割った値を足します。合力の大きさが同じでも向きは同じですか？",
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
      live:q=>text("ゲートが開く時の位置 (@0, @1) m、中心から @2 m。",...pos(q,T).map(r=>n(r,4)),n(miss(q),5)),
      judge(q){
        const ok=valid(q),[u,v]=pos(q,T);
        return result(ok,ok?"初速度による変位と合力によるずれを足したところが、ゲートの開く時の位置です。":
          text("東に @0 m、北に @1 m のずれです。負は逆向き。初速度でどの成分を打ち消す必要がありますか？",n(u-X,3),n(v-Y,3)));
      }
    };
  });

  kit.consequence.add("spring-series-parallel","同じばねで台車の通過を合わせる",c=>{
    const d=c.anchor.ys[0],k=600/d,[time,speed]=[[.18,.8],[.25,1.2],[.3,.65]][c.round];
    const gram=i=>[25,50,100,200][i],mass=(i,j)=>gram(i)*(j+1)/1000,shift=h=>h-22;
    const axes=[scale("1 枚の質量",3,0,gram,"g"),axis("載せる枚数",25,0,i=>1+i+""),
      scale("中央からの初期位置",44,19,shift,"cm")];
    const motion=([i,j,h])=>{
      const w=sqrt(k/mass(i,j));
      return {t:PI/(2*w),v:abs(shift(h))*w/100};
    };
    const valid=q=>within(motion(q).t-time,.008)&&within(motion(q).v-speed,.04);
    // The four magazines feed their plates into a common hopper.
    const bin=(i,j)=>[100+(i-1.5)*(30+.8*j),190-6*j],scoop=seq(3,i=>seq(25,j=>[...bin(i,j),i,j])).flat();
    const release=line(44,233,162,453,162);
    return {
      ask:text("ばねの組を横に置き、台車はおもりの質量だけを考える。クリップを動かし、同じ溝の挟んだ板とその下の板を台車に載せる。中心の左右どちらかから放し、初めて中心を通るまでの時間を @0±0.008 s、速さを @1±0.04 m/s にする。",time,speed),
      hint:text("6 N で @0 cm 伸びたので全体の k が求まります。角振動数 ω＝√(k/m) なら、中央まで 4 分の 1 周期。通過の速さは ω に初めの中心からの距離を掛けた値です。",d),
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
        W(96,221,text("1 枚あたり g"),mint,16);
        W(340,23,text("台車 @0 kg",n(mass(i,j),3)),ink,18);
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
      live:q=>!shift(q[2])?"中央で放しても振動しません。":
        text("最初に中央を通るまで @0 s、速さ @1 m/s。",reading(motion(q).t,time,.008,5),reading(motion(q).v,speed,.04,5)),
      judge(q){
        const ok=valid(q);
        return result(ok,!shift(q[2])?"変位を与えると、ばねの力で台車が動き出します。":
          !within(motion(q).t-time,.008)?"遠くから放すだけで中央を通る時刻は変わりますか？枚数を保ち、別の列を試します。":
          ok?"左右のどちらからでも同じ時間と速さに合わせられます。中央を通る速度の向きは逆です。":
          "時間は合いました。おもりを保ち、初めの弾性エネルギーを変えて通過の速さを調整します。");
      }
    };
  });

  kit.consequence.add("lever-machine","板の両端を支える油圧柱",c=>{
    const [limit,stroke]=c.anchor.ys,[x,H]=[[20,6],[45,7.5],[24,9]][c.round];
    const area=k=>.4+.2*k;
    const axes=[axis("左の接続数",5,3,i=>String(i+1)),axis("右の接続数",5,3,j=>String(j+1)),
      scale("手押しポンプの面積",36,0,area,"cm²")];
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
      ask:text("理想的な油圧装置を使う。支点の間隔は 60 cm で、360 N の荷重は左の柱から @0 cm。二つの弁で断面積 3 cm² のピストンを何本つなぐか選び、ポンプの右壁を動かして断面積を変える。手の力の上限を守り、全行程で水平に @1±0.25 cm 上げる。",x,H),
      hint:"同じ圧力ならどのピストンも同じ力を出します。モーメントから左右の本数を決めます。送り出す油は接続した全ピストンに分かれます。",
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
        return text("合力の位置は左から @0 cm。水平なら手の力は @1 N、全行程で @2 cm 上昇。",n(arm),reading(force,0,limit,3),reading(height,H,.25,4));
      },
      judge(q){
        const ok=valid(q),{force,balance}=check(q);
        return result(ok,!balance?"左右の油圧が同じでも力は同じとは限りません。合力が荷重の位置を通るようにします。":
          force>limit?"板のつり合いは取れますが手の力が足りません。ポンプを細くすると必要な力も送る油量も変わります。":
          ok?"左右の力がつり合い、ポンプ一押しの油量で板全体を水平に目的の高さまで上げられます。":
          "左右はつり合いました。接続した総面積を増やすと、同じ油量でどれだけ上がりますか？");
      }
    };
  });

  kit.consequence.add("contact-pressure","傾けて読み分ける圧力計",c=>{
    const p=c.anchor.ys[0],[low,high]=[[7,43],[16,52],[35,67]][c.round];
    const theta=i=>2+i*2,back=j=>1.15*j;
    const axes=[scale("測定管の傾き",35,0,theta,"°"),scale("管上端の背圧",72,0,back,"kPa")];
    // Large reservoir. A vertical rise of one centimetre balances 1 kPa.
    const read=([i,j],r)=>(r*p-back(j))/sin(rad(theta(i)));
    const valid=q=>within(read(q,.75)-low,2.5)&&within(read(q,1)-high,2.5);
    const tube=arc(35,44,178,168,-2,-72),valve=line(72,369,219,23,219);
    return {
      ask:text("押し板を大きな液槽につなぎます。高さ 1 cm で 1 kPa とつり合います。管を傾け、おもりで背圧を調整し、元の力の ¾ と全荷重で管に沿って @0、@1 cm に合わせます。許容差は各 2.5 cm。",low,high),
      hint:text("元の圧力は @0 kPa。液面の高さは圧力から背圧を引いた値で決まります。どちらも同じ背圧なら、管に沿った二つの目盛の間隔は何で変わりますか？",p),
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
        W(286,22,text("傾き @0°",theta(i)),mint,17);
        W(395,22,"背圧",gold,16);W(394,47,n(back(j))+" kPa",gold,17);
        for(const [level,mark,clr] of [[short,"¾",violet],[full,"1",gold]]){
          const h=mark==="¾"?110:145;
          W(263,h,mark,clr,18);W(335,h,reading(level,mark==="¾"?low:high,2.5,1)+" cm",clr,15);
        }
        P([[354,234],[369,221],[384,234]],dim,2,steel,true);
        L(369,219,435,219,steel,5);
        P(valve,steel,5);ticks(valve,6,7);
        R(x-13,y-15,26,20,gold,dim,2);
      },
      live:q=>text("管に沿う換算値　¾ 荷重で @0 cm、全荷重で @1 cm。図は 0～100 cm まで。",reading(read(q,.75),low,2.5,4),reading(read(q,1),high,2.5,4)),
      judge(q){
        const ok=valid(q),gap=read(q,1)-read(q,.75);
        return result(ok,ok?"傾きで高さを管に沿う長さに変え、背圧で二つの値を一緒に目盛に収めました。":
          !within(gap-(high-low),5)?"目盛の間隔が合いません。同じ高さの差なら、管を寝かせるとより多くの目盛をまたぎますか？":
          "間隔が近づきました。背圧を変えると二つの液面は管の先と液槽のどちらへ動きますか？");
      }
    };
  });

  kit.consequence.add("momentum-cons","連結車をばねで切り離す",c=>{
    const {x,ys:[u]}=c.anchor,m=2+x,[goal,apart]=[[1.2,3],[.5,9],[-.2,17]][c.round];
    const last=round(20*u),pos=i=>.2*i,stroke=j=>.02*j;
    const axes=[scale("衝突点から解除位置まで",last,2,pos,"m"),scale("初めの圧縮量",44,3,stroke,"m"),
      choice("同じばねを追加",["1 本のみ","2 本を並列に接続"])];
    const split=([i,j,k])=>{
      const impulse=stroke(j)*sqrt(200*(k+1)/(1/m+.25));
      const rear=u-impulse/m,front=u+impulse/4;
      return {rear,front,gap:(front-rear)*(4-pos(i)/u)};
    };
    const valid=a=>within(split(a).rear-goal,.06)&&within(split(a).gap-apart,.34);
    const key=line(last,58,204,58,32),plate=line(44,152,51,368,51);
    return {
      ask:text("衝突で連結した時から計ります。解除位置を決め、200 N/m のばねを圧縮します。留め具で同じばねを並列にもできます。瞬時に離れた後の後車の速度を @0±0.06 m/s、4 秒後の間隔を @1±0.34 m に。",goal,apart),
      hint:text("後車は荷物込み @0 kg、前車 4 kg。ばねは別に蓄えたエネルギーで、衝突損失は使いません。@1 m/s で走る座標系で両車の運動量と増えた運動エネルギーを計算します。",m,u),
      axes,example:example(axes,valid),grips:()=>[rail(0,key),rail(1,plate,gold),handle([2],431,89,a=>{a[2]=1-a[2];return a;},blue,{tap:true})],
      draw([i,j,k],t){
        const {rear,front}=split([i,j,k]),x=plate[j][0],T=4*t,s=pos(i)/u;
        W(59,11,n(pos(i))+" m",mint,16);W(290,18,text("圧縮 @0 m",n(stroke(j))),gold,17);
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
      live:q=>text("後車 @0 m/s、前車 @1 m/s。4 秒後の間隔 @2 m。",n(split(q).rear,4),n(split(q).front,4),n(split(q).gap,4)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"切り離しても重心は元の道を進みます。ばねが相対速度を変え、解除位置で離れて進む時間が決まります。":
          !within(split(q).rear-goal,.06)?"後車の速度は解除位置で変わりますか？同じ圧縮量でも、ばねを加えると蓄えるエネルギーが変わります。":
          "後車の速度は合いました。しばらく同じ速度で進み、残りの時間だけ間隔が広がります。");
      }
    };
  });

  kit.consequence.add("impulse","山の頂点をずらして力積を保つ",c=>{
    const {x:F,z:D,ys:[v]}=c.anchor,dv=5-v,[V,X]=[[4.9-.14*dv,11],[4.85-.45*dv,14],[5.1-.82*dv,17]][c.round];
    const part=i=>(1+i)/50,start=j=>j/4;
    const axes=[scale("力が最大になるまで",48,0,i=>part(i)*D,"s"),scale("作動する位置",74,0,start,"m")];
    const peak=i=>5-dv*part(i);
    // The impulse centroid is (D + time to peak)/3 after triggering.
    const end=([i,j])=>start(j)+5*D-dv*D*(2-part(i))/3;
    const valid=q=>within(peak(q[0])-V,.1)&&within(end(q)-X,.14);
    const plot=s=>60+15*s,top=line(48,22,50,262,50),trip=line(74,plot(0),175,plot(18.5),175);
    return {
      ask:text("台車は 0 m 地点から右へ 5 m/s で進む。レール上に金色のセンサーを置き、三角形の頂点を動かして力が最大になる時刻を変える。力が最大のときの速度を @0±0.1 m/s、力が消えた位置を @1±0.14 m にする。右を正とする。",n(V),X),
      hint:text("面積は変わらず終速度は @0 m/s。頂点までの面積の割合は、そこまでの時間の割合と同じです。全変位を求める時は、三角形の三つの頂点の平均時刻に力積を集中させて考えられます。",v),
      axes,example:example(axes,valid),grips:()=>[rail(0,top),rail(1,trip,gold)],
      draw([i,j],t){
        const x=top[i][0],p=part(i),u=17+250*t;
        W(141,17,text("左向き @0 N",F),mint,17);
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
        W(371,17,text("全幅 @0 s",D),ink,16);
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
        W(60,227,"0 m",dim,15);W(406,177,"パルス作動位置",gold,16);
        const integral=t<=p?t**3/(3*p):t-(1+p)/3+(1-t)**3/(3*(1-p));
        trolley(plot(start(j)+D*(5*t-dv*integral)),211,ink,22);
      },
      live:q=>text("力が最大の時 @0 m/s、終了時の位置 @1 m、終速度 @2 m/s。",n(peak(q[0]),3),n(end(q),4),v),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"二つのパルスで終速度が同じでも、速度が変わる時刻の違いが最後の位置に表れます。":
          !within(peak(q[0])-V,.1)?"頂点の左側だけに注目します。山を後ろにずらすと、ここまでに右向きの運動量がどれだけ減りますか？":
          "頂点までの力積は合いました。形を保って作動位置を変えると、運動全体が平行移動します。");
      }
    };
  });

  kit.consequence.add("multistage-rocket","積荷を替えて二段の燃料を配分",c=>{
    const [sum,diff]=c.anchor.ys,m=[.8,1.2,1.6][c.round],first=(sum-diff)/2,last=(sum+diff)/2;
    const total=(i,j)=>6+.2*(i+7*j),upper=k=>1+.1*k;
    const axes=[axis("組内の追加目盛り",6,0),
      axis("満たした組数",8,0),scale("第 2 段への配分",40,36,upper,"t")];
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
      ask:text("積載量 @0 t、1 段目と 2 段目の機体はそれぞれ 0.9、0.4 t。上のタンクで総量を決める。6 t から 1 目盛り 0.2 t、7 目盛りで 1 組。ロケットの 2 段目は拡大図。仕切りを動かして燃料を分ける。各段の速度増分を元の値に戻す。許容差は 0.032、0.04 km/s。",m),
      hint:"増速の和と差から各段を求めます。噴出速度は 2、3 km/s のまま。各段の増速は噴出速度に ln(燃焼前質量／燃焼後質量) を掛けます。第 1 段の殻は燃焼後に切り離します。",
      axes,example:example(axes,valid),grips:()=>[pad(0,1,supply),rail(2,fill,gold)],
      draw([i,j,k],t){
        const fuel=total(i,j),u=upper(k),lower=fuel-u;
        const end=supply[i+7*j][0],divider=fill[k][0];
        W(102,18,text("計 @0 t",n(fuel)),mint,18);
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
      live:q=>text("第 1 段の増速 @0 km/s、第 2 段 @1 km/s。",...boost(q).map((v,i)=>reading(v,i?last:first,i?.04:.032,5))),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"積荷が変わると、元の質量比を保つため各段の燃料の量も変わります。":
          !within(boost(q)[1]-last,.04)?"第 2 段から逆算します。第 1 段の殻はもうありません。燃焼終了時に何の質量が残りますか？":
          "第 2 段は合いました。その燃料を保ったまま総量を変え、第 1 段が運ぶ質量を確認します。");
      }
    };
  });

  kit.consequence.add("crumple-zone","ベルトが張ってから減速",c=>{
    const {x:M,z:T,ys:[,stop]}=c.anchor,A0=14/T,m=M*(.04+.01*c.round),goal=[.35,.52,.63][c.round];
    const slack=i=>(i+1)/200,radius=j=>2+.1*j,load=j=>12/radius(j);
    const axes=[scale("ベルトの遊び",48,1,slack,"m"),scale("ベルトのドラム半径",60,47,radius,"cm")];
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
      ask:text("台車の減速度は同じ。@0 kg の箱は台車と同じ速度で出発する。左の輪を引き下げてたるみを作り、円すいに沿ってベルトを動かして半径を決める。ベルトが張った後の制動トルクは 120 N·m。台車より 0～0.010 s 遅く止まり、@1±0.022 m 余分に進むようにする。",n(m),goal),
      hint:text("ベルトが張るまで箱は 14 m/s。台車の減速度 @0 m/s² と遊びから、その時間を求めます。トルクを半径で割ると張力が分かり、制動時間を計算できます。",n(A0,3)),
      axes,example:example(axes,valid),grips:()=>[rail(0,pin),rail(1,drum,gold)],
      draw([i,j],t){
        const {time,b,t:on,gap}=test([i,j]),clock=time*t,r=min(T,clock);
        const shift=14*clock-.5*b*max(0,clock-on)**2-(14*r-A0*r*r/2);
        const zoom=228/max(goal,gap),u=185+zoom*shift;
        W(184,17,text("台車は @0 s で停止",T),ink,16);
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
        W(146,224,text("遊び @0 m",n(slack(i),3)),mint,16);
        W(353,221,n(radius(j))+" cm · "+n(load(j),3)+" kN",gold,16);
      },
      live:q=>{
        const {early,time,gap}=test(q);
        return early?text("@0 s で箱と台車が同速です。台車はまだ動き、ベルトが先に緩みます。",n(time,5)):
          text("箱は @0 s 後に停止し、@1 m 余計に進みます。",reading(time-T,.005,.005,5),reading(gap,goal,.022,5));
      },
      judge(q){
        const {early,time,t}=test(q),ok=valid(q);
        return result(ok,text("@0 s 後に張ります。",n(t,4))+
          (early?"相対速度が早くゼロになりました。緩んだベルトは後ろへ引き続けられません。":
          time>T+.01?"箱の停止が遅すぎます。待ち時間を短くするか力を強め、停止位置の差を確認します。":
          ok?"ほぼ同時に止まっても、箱の方が長く進みます。その差は二つの速度曲線の間の面積です。":
          "停止時刻は合いました。遊びを増やして力を強くすると、距離は伸びますか、縮みますか？"));
      }
    };
  });

  kit.consequence.add("skateboard-push","離れていく二人のパス",c=>{
    const {x:push,ys:[v]}=c.anchor,T=[1.5,2,2.5][c.round];
    const delay=k=>k/10,ux=i=>(1+i)/2,uy=j=>.49*(5+j);
    const axes=[scale("甲に対する右向きの速さ",27,0,ux,"m/s"),scale("上向きの速さ",15,12,uy,"m/s"),scale("押し終えてから待つ時間",30,29,delay,"s")];
    const time=([,j,k])=>delay(k)+2*uy(j)/9.8,range=([i,j])=>ux(i)*2*uy(j)/9.8;
    const gap=t=>v*(push/2+t),error=q=>range(q)-gap(time(q));
    const valid=q=>within(time(q)-T,.01)&&within(error(q),.12);
    const stick=(i,j)=>[40+i*6.45,147-6.4*j],aim=seq(27,i=>seq(15,j=>[...stick(i,j),i,j])).flat();
    const send=line(30,251,192,452,192);
    return {
      ask:text("二人は同じ場所から押し合い、押し終えた時を 0 秒とします。矢印で甲から見た投球速度、留め具で投げる時刻を選びます。@0±0.01 s 後に手の高さへ戻り、右の相手とのずれは 0.12 m 以内。反動は無視します。",T),
      hint:text("押し合う @0 s の間に離れる速さが 0 から @1 m/s に増え、すでに距離が開いています。甲から見た滞空時間は上向きの初速度の 2 倍を 9.8 で割った値です。",push,v),
      axes,example:example(axes,valid),grips:()=>[pad(0,1,aim),rail(2,send,gold)],
      draw([i,j,k],t){
        const a=[i,j,k],flight=time(a)-delay(k),clock=t*time(a),now=max(0,clock-delay(k));
        W(120,19,text("甲から見る m/s"),mint,17);
        for(let v=0;v<=27;v+=3)L(...stick(v,0),...stick(v,15),steel,1);
        for(let v=0;v<=15;v+=3)L(...stick(0,v),...stick(27,v),steel,1);
        A(33.55,179,224,179,dim,2);A(33.55,179,33.55,36,dim,2);
        A(33.55,179,...stick(i,j),mint,4);
        W(125,214,"("+n(ux(i))+",  "+n(uy(j))+")",mint,18);
        L(230,35,230,209,steel,2);
        const z=194/max(3,range(a),gap(time(a))),ball=u=>[255+ux(i)*z*u,135-17*(uy(j)*u-4.9*u*u)];
        W(359,19,text("@0 s で受ける",T),ink,16);
        L(248,135,461,135,dim,1.6,true);
        P(seq(32,k=>ball(flight*k/32)),blue,2);
        for(const [x,clr] of [[255,mint],[255+gap(clock)*z,gold]]){
          R(x-10,156,20,4,clr);C(x,129,5,clr);L(x,135,x,155,clr,3);L(x-6,135,x+6,135,clr,3);
        }
        C(...ball(now),5,ink,blue);
        track(send,k,gold);
        W(351,218,text("待ち時間 @0 s",delay(k)),gold,17);
      },
      live:a=>text("手の高さに戻るのは @0 s、相手から右に @1 m。",n(time(a),3),n(error(a),4)),
      judge(a){
        const ok=valid(a);
        return result(ok,!within(time(a)-T,.01)?"横向きの速さは滞空時間に影響しません。待ち時間と滞空時間の合計を受ける時刻に合わせます。":
          ok?"離れる速さと押し終わった時点の間隔を両方考えると、滑りながらでもパスが届きます。":
          error(a)>0?"球が相手を通り過ぎました。受け取る時刻を変えず水平距離を短くするなら、矢印のどの成分だけを変えますか？":
          "時刻は合いました。甲から見ると相手は待つ間も遠ざかります。早めに投げて滞空時間を延ばす方法もあります。");
      }
    };
  });

  kit.consequence.add("potential","ばねの球を斜めの受け口へ",c=>{
    const {z,ys:[H]}=c.anchor,G=H-z;
    const [x,A0]=[[.45*G+.15,51],[.62*G+.17,30],[1.22*G+.15,49]][c.round];
    const target=round(50*x)/50,tolerance=n(.082*G,4),step=Math.ceil(G*5-1e-8)/100;
    const height=i=>(i+1)*step,theta=j=>18+4*j;
    const axes=[scale("管の口から板まで",Math.floor(.9*G/step+1e-8)-1,0,height,"m"),scale("反射板の傾き",12,1,theta,"°")];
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
      ask:text("ばねが自然長に戻る位置を筒の口とする。左の留め具で板全体の高さを変え、右のピンを上下して傾きを変える。球が滑らかな板で完全弾性衝突し、筒の口の高さに戻るとき、右に @0±@1 m、進む向きは水平から下に @2±3.5° とする。",target,tolerance,A0),
      hint:text("板がなければ球は管の口からさらに @0 m 上がります。そこから板の高さを引いた位置エネルギーの差で衝突の速さが決まります。板が θ 傾くと、反射方向は真下から右へ 2θ 回ります。",n(G)),
      axes,example:example(axes,valid),grips:([i])=>[rail(0,guide),rail(1,support(i),gold)],
      draw([i,j],t){
        const {u,w,h,flight,range,angle}=shot([i,j]),p=support(i),s=90/G,q=rad(theta(j));
        const ball=r=>[99+s*u*r*flight,202-s*(h+w*r*flight-4.9*(r*flight)**2)];
        W(247,16,text("管から @0 m",n(height(i))),mint,16);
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
      live:q=>text("到達位置は右へ @0 m、進入の俯角 @1°。",reading(shot(q).range,target,tolerance,5),reading(shot(q).angle,A0,3.5,4)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"板の高さで衝突の速さが、傾きで速度の成分が変わります。口の高さに戻る時の速さは飛び出した時と同じです。":
          shot(q).angle<A0-3.5?"進入の角度が浅すぎます。速さが同じなら、水平成分をどう変えるともっと急な角度で入りますか？":
          !within(shot(q).angle-A0,3.5)?"右図で進入が急すぎるなら、水平速度を増やします。板を上げると衝突の速さは増えますか？":
          "俯角は合いました。45° を挟む二つの傾きで水平速度は同じでも、反射後の飛行時間はどうなりますか？");
      }
    };
  });

  kit.consequence.add("energy-forms","光で発電しながら水を温める",c=>{
    const [light,heat]=c.anchor.ys,E=[105,170,220][c.round],Q=890-2*E;
    const switches=["1 口の伝熱板","2 口の伝熱板","4 口の伝熱板","8 口の伝熱板"];
    const axes=[scale("太陽電池に当たる割合",50,4,i=>2*i,"%"),
      ...switches.map((name,k)=>choice(name,["空気へ放熱","水槽へ接続"],1-k%2))];
    const parts=([,a,b,d,e])=>a+2*b+4*d+8*e;
    const electric=q=>light*q[0]/100,water=q=>light-2*electric(q)+heat*parts(q)/15;
    const valid=q=>within(electric(q)-E,6)&&within(water(q)-Q,10);
    const shade=line(50,31,91,275,91),y=k=>44+50*k;
    const ports=seq(3,k=>[[439,y(k)],[345,y(k)]]);
    return {
      ask:text("一様な光を境界で分ける。左側の光は半分を発電に使い、半分は失われる。右側はすべて水を温める。4 枚の伝熱板の先を左の水槽か右の空気側につなぎ、15 口分の排熱を配分する。発電量 @0±6 J、水の吸熱量 @1±10 J を目指す。",E,Q),
      hint:text("板の数字は口数です。光 @0 J のうち発電に要る分を考えます。残った光から水はすでに何 J 受け取りますか？排熱 @1 J のうち何口つなぎますか？",light,heat),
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
        W(164,223,text("水へ @0 J",n(water(q),1)),ink,16);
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
      live:q=>text("発電 @0 J。水は光から @1 J、排熱から @2 J、合計 @3 J。",n(electric(q)),n(light-2*electric(q)),n(heat*parts(q)/15,3),n(water(q),3)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"電池に届く光は電気になる分より多く必要です。ランプの排熱を回収すると水を温められますが、発電量は増えません。":
          !within(electric(q)-E,6)?"右の伝熱板で変わるのは熱の行き先だけです。太陽電池に当たる光から発電量を計算します。":
          water(q)>Q?"水が受け取りすぎです。今つながっている板を一枚外すと、熱はどれだけ減りますか？":
          "発電量は合いました。足りない熱はどの伝熱板を組み合わせれば補えますか？");
      }
    };
  });

  kit.consequence.add("hydroelectric-power","放流水の池の噴水",c=>{
    const {x:flow,ys:[P0]}=c.anchor,[H,f]=[[10,.2],[14,.3],[16,.35]][c.round],Q=f*flow;
    const radius=i=>4+i/4,power=j=>round(40*1.045**j)/10;
    const axes=[scale("ノズル半径",54,53,radius,"cm"),scale("ポンプに回す電力",72,2,power,"%")];
    const jet=([i,j])=>{
      const area=PI*(radius(i)/100)**2,energy=.8*power(j)*P0/100;
      const v=Math.cbrt(2*energy/area);
      return {q:v*area,h:v*v/19.6,v};
    };
    const valid=a=>within(jet(a).q-Q,.05*Q)&&within(jet(a).h-H,.58);
    const jaw=line(54,85.2,197,305.25,197),motor=arc(72,385,113,80,120,420);
    return {
      ask:text("放流水の池には十分な水があります。ポンプは配分された電力の 80% を水の運動エネルギーに変えます。ノズルと配電盤を調整し流量 @0 m³/s（±5%）、高さ @1±0.58 m に。流入速度と空気抵抗は無視します。",n(Q,3),H),
      hint:text("高さ h と噴出速度 v の関係は v²＝19.6h。断面積に v を掛けると流量です。毎秒 1 m³ は毎秒 1000 kg。元の @0 kW のうち、どれだけを使いますか？",P0),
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
        W(134,226,text("半径 @0 cm",radius(i)),mint,17);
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
        return text("噴出速度 @0 m/s、流量 @1 m³/s、高さ @2 m。",n(s.v,3),reading(s.q,Q,.05*Q,6),reading(s.h,H,.58,4));
      },
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"同じポンプでもノズルを広げると多くの水が出る反面、高く上がるとは限りません。毎秒の質量と速さの両方が効きます。":
          !within(jet(q).h-H,.58)?"高さの線に注目します。電力が同じなら、毎秒の流量が増すほど 1 kg あたりの運動エネルギーは減ります。":
          "高さは合いました。速さを保ち流量を変えるには、面積とポンプの電力をどう組み合わせますか？");
      }
    };
  });

  kit.consequence.add("centripetal","偏った回転盤の振れを抑える",c=>{
    const {x:r,z:w,ys:[M]}=c.anchor,[g,theta]=[[20,130],[35,35],[30,295]][c.round];
    const axes=[scale("外周のおもりの向き",71,3,i=>5*i,"°"),scale("内周のおもりの向き",71,3,i=>5*i,"°")];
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
      ask:text("ゴム栓を元の半径の 0° に固定し、半径 0.20 m、@0° に @1 g のセンサーを取り付けます。角速度を保ち、内外のおもりを動かして軸への合力を 40 mN 以下に。右から反時計回りに測ります。",theta,g),
      hint:text("ゴム栓による力は元の @0 g のおもりの重力に等しくなります。外周は 32 g、0.625 m、内周は 50 g、0.40 m。同じ mr なら、二つのなす角で合力はどう変わりますか？",M),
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
      live:q=>text("軸への合力 @0 mN。図の向きで右、上の成分は @1、@2 mN。",reading(hypot(...total(q)),0,40,3),...total(q).map(v=>n(v,2))),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"四色の矢印がほぼ閉じました。二つのおもりに必要な向心力は等しく、向きを交換しても同じです。":
          "青と紫を足すとどこを向きますか？おもりを二つ一緒に回すと合力の向きが、開きを変えると大きさが変わります。");
      }
    };
  });

  kit.consequence.add("rotation","らせんカムでフライホイールを接続",c=>{
    const [w,angle]=c.anchor.ys,[speed,goal]=[[2.6,60],[3.2,210],[3.8,335]][c.round];
    const radius=j=>.08+.04*j,when=i=>rad(15*i)/w;
    const axes=[scale("電源を切ってから接続までの角度",72,30,i=>15*i,"°"),scale("二つのおもりの半径",20,3,radius,"m")];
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
      ask:text("真上から時計回りに回し、電源を切っても回り続けます。らせん溝のピンで静止した軽い棒を瞬時に接続。両端各 2 kg のおもりの半径を調整し、接続後 @0±0.12 rad/s、電源を切って 4 s 後に @1±5° に。",speed,goal),
      hint:text("円盤はすでに @0 rad 回転しています。接続前は 15° ごとに 1 目盛進みます。接続時は角運動量が保存し、慣性モーメントが 2 から 2＋4r² kg·m² に増えます。",angle),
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
      live:q=>text("電源を切って @0 s 後に接続し @1 rad/s に低下。4 秒後の向き @2°。",n(when(q[0]),4),n(slower(q[1]),4),n(position(q),3)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"同じおもりなら、接続を遅らせるほど元の角速度で回る角度が増えます。もう一周して再び合う場合もあります。":
          !within(slower(q[1])-speed,.12)?"まず角速度を合わせます。ピンだけ動かすと接続後の慣性モーメントは変わりますか？":
          "角速度は合いました。溝を 1 目盛進めると低速の時間が少し高速に替わります。最後の向きも丸々 15° 進みますか？");
      }
    };
  });

  kit.consequence.add("kepler-orbits","遠日点からの最初のエコー",c=>{
    const {x:a,z:e,ys:[T,q]}=c.anchor,A0=[20,138,247][c.round];
    // Use the recorded orbital period. Freeze the ephemeris during
    // each short radio round trip. 1 AU is 500 light-seconds here.
    const far=2*a-q,phase=rad(A0+180*T),ex=cos(phase),ey=sin(phase);
    const distance=hypot(far+ex,ey),direction=(360+Math.atan2(-ey,-far-ex)*180/PI)%360;
    const heading=i=>4.5*i,gate=j=>800+40*j;
    const axes=[scale("地球のアンテナ方位",79,66,heading,"°"),scale("往復の受信窓の中心",80,4,gate,"s")];
    const error=i=>(heading(i)+540-direction)%360-180;
    const valid=([i,j])=>within(error(i),3)&&within(gate(j)-1000*distance,25);
    const dish=arc(79,387,96,74,0,-355.5),slot=line(80,27,202,453,202);
    return {
      ask:text("探査機は右の近日点、地球は @0° にいて 1 年で反時計回りに一周します。探査機が遠日点に来たら地球のアンテナを向け（±3°）、受信窓を動かしてエコーを受けます（±25 s）。右が 0° です。",A0),
      hint:"近日点から遠日点までは公転周期の半分です。地球の軌道半径は 1 AU、遠日点距離と近日点距離の和は長軸です。電波は片道 1 AU に約 500 s。伝わる間の天体の移動は無視します。",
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
        W(112,14,text("遠日点で地球は @0°",n((A0+180*T)%360,2)),blue,16);
        C(387,96,74,bg,steel,5);ticks(dish,5,7);
        const rim=(u,v)=>[387+u*cos(phi)+v*sin(phi),96-u*sin(phi)+v*cos(phi)];
        P(seq(24,k=>rim((k-12)**2/6-19,3*(k-12))),mint,5);
        A(387,96,...dish[i],mint,3);C(...rim(12,0),5,ink);
        W(287,17,heading(i)+"°",mint,16);
        P(slot,steel,8);ticks(slot,5,8);L(slot[j][0],188,slot[j][0],214,gold,8);
        C(27+t*426,202,4,ink);
        W(58,224,"800 s",dim,15);W(237,225,gate(j)+" s",gold,17);W(418,224,"4000 s",dim,15);
      },
      live:([i,j])=>text("アンテナ @0°、受信窓 @1～@2 s、窓の中心に対応する片道の距離 @3 AU。",heading(i),gate(j)-25,gate(j)+25,n(gate(j)/1000,3)),
      judge([i,j]){
        const ok=valid([i,j]);
        return result(ok,ok?"地球から探査機を結ぶ線に向けました。公転で両端の位置が決まり、光速から往復時間が分かります。":
          !within(error(i),3)?"電波が探査機を外れました。塗りつぶした青い点から紫の点を狙います。白抜きの青い点は探査機の半周期前の地球です。":
          gate(j)<1000*distance?"エコーはまだ届きません。地球と太陽のどちらから測ったか、帰りの距離を含めたか確認します。":
          "窓を開く前に届きました。地球と探査機が太陽の同じ側にある時、太陽からの距離を足してよいですか？");
      }
    };
  });
})(window.ProbeLab);
