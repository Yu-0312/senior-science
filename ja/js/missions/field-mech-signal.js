/* Mechanics. Instruments for the second investigation, independent of saved runs. */
(function(kit) {
  "use strict";
  const {abs,cos,sin,sqrt,hypot,atan2,min,max,round,PI}=Math, fmt=kit.format;
  const range=(n,first=0,step=1)=>Array.from({length:n},(_,i)=>Number((first+i*step).toFixed(6)));
  const tick=(v,last)=>max(0,min(last,round(v)));
  const rad=degrees=>PI*degrees/180, close=(a,b)=>abs(a-b)<1e-7;
  // A grab keeps its original part even when the pointer crosses a second one.
  const from=(grab,x,y)=>[grab?.x??x,grab?.y??y];
  const fresh=grab=>!grab||grab.first;

  kit.field("freefall","落下写真の復元",v=>{
    // The first displacement sets the scale. The flash interval and g
    // need not be known separately to identify the damaged exposures.
    const [step,i,j]=[[.5,1,3],[1,2,3],[2,2,4]][v];
    const loss=k=>step*k*k, choices=range(17,0,step);
    const fixed=[1,2,3,4].filter(k=>k!==i&&k!==j);
    const names=[i,j].map(k=>"#"+k+"（m）");
    const frame=(a,b)=>[a/(i*i),b/(j*j)];
    const ordinate=d=>24+9.5*d/step;
    return {
      prompt:"真空中で静かに離した球を等間隔で撮影しました。離した瞬間が #0 です。中央に残ったのは #"+fixed[0]+" と #"+fixed[1]+" です。両側の球を、それぞれの撮影時の落下距離に合わせてください。",
      hint:"中央の球の落下距離を読みます。時間が 2 倍になると落下距離は何倍になるでしょうか。残っている写真から最初の 1 コマで落ちる距離を求めます。",
      why:"静かに離した球の落下距離は、撮影間隔が一定ならコマ番号の 2 乗に比例します。写真だけで、撮影間隔が長いのか重力が強いのかを区別できますか。",
      axes:[{label:names[0],choices,rail:true,start:5},{label:names[1],choices,rail:true,start:12}],
      gesture:"青と金の球を上下に動かします。数字はコマ番号、左の目盛りは m です。",
      action:"現像する",
      aim(x,y,values,grab){
        const [u]=from(grab,x,y),part=u>=72&&u<=189?0:u>=324&&u<=435?1:-1;
        return part<0?null:[part,tick((y-24)/9.5,16)];
      },
      judge([a,b]){
        const [s,t]=frame(a,b),ok=close(s,step)&&close(t,step);
        return [ok,"最初の 1 コマで落ちる距離を逆算すると、それぞれ "+fmt(s)+"、"+fmt(t)+" m。"+
          (ok?"どちらも中央の記録と一致します。":close(s,t)?"2 枚の結果は同じですが、元の記録と合いません。中央のコマ番号を使って確認してください。":
          "中央の記録でも最初の 1 コマの落下距離を計算し、どちらが大きすぎるか小さすぎるかを比べてください。")];
      },
      motion:{ms:3100,labels:["静かに球を離す","各時刻の球を記録","欠けた写真を照合"]},
      draw({C,L,R,W,bg,ink,dim,blue,gold,mint,steel,red},[a,b],tested,phase=1){
        R(67,8,385,184,steel,dim,9);
        for(const x of [79,440])for(let t=0;t<11;t++)R(x-5,16+16*t,10,8,bg,"none",2);
        for(const [x,w] of [[92,86],[188,143],[341,86]])R(x,14,w,172,bg,dim,5);
        for(let k=0;k<=16;k++){
          const y=ordinate(k*step);
          L(56-(k%4?0:6),y,67,y,dim,1.5);
          if(k%4===0)W(30,y,fmt(k*step),ink,19);
          L(97,y,262,y,steel,1,k%4!==0);L(302,y,422,y,steel,1,k%4!==0);
        }
        const stamp=tested?4*phase:4;
        if(tested){
          const y=ordinate(loss(stamp));
          L(250,24,250,y,mint,2);C(250,y,7,ink,mint,2);
          L(97,y,261,y,mint,1.4,"3 4");L(305,y,422,y,mint,1.4,"3 4");
        }
        for(const k of fixed){
          if(k>stamp)continue;
          const y=ordinate(loss(k));
          C(222,y,8,mint,ink,1);W(282,y,"#"+k,mint,19);
        }
        for(const [part,x,d,color] of [[i,135,a,blue],[j,384,b,gold]]){
          const y=ordinate(d),match=close(d,loss(part));
          const seen=tested&&part<=stamp;
          if(seen){
            L(x,24,x,y,match?mint:red,3);
            const spot=ordinate(loss(part));
            C(222,spot,6,"none",color,2);
            L(min(x,222),spot,max(x,222),spot,color,2,"4 4");
          }
          L(x-36,y,x+36,y,color,2);
          C(x,y,16,steel,seen?(match?mint:red):color,2.5);
          W(x,y,"#"+part,color,19);
        }
      }
    };
  });

  kit.field("measurement-error","目盛りのずれた切断台",v=>{
    const [zero,end,width,ref]=[[2,57,20,30],[6,51,30,40],[4,64,20,20]][v];
    const factor=(end-zero)/50;
    const cut=(a,b)=>{
      const left=(a-zero)/factor,right=(b-zero)/factor;
      const check=[(left+right)/2,right,left][v],size=right-left;
      return {size,check,ok:close(size,width)&&close(check,ref)};
    };
    const targets=["中央","右端","左端"];
    const X=s=>30+6.6*s;
    return {
      prompt:"単位は mm です。定規の読みは実際の位置に対して直線的に変わり、実際の 0 と 50 でそれぞれ "+zero+" と "+end+" です。2 枚の刃で実際の長さが "+width+" の銅板を切り出してください。"+targets[v]+"の実際の位置の目標は "+ref+"。",
      hint:"まず 2 つの基準点の目盛りの差を調べます。長さには目盛りの差を、位置にはさらに原点での読みを使います。",
      why:"読みの差を取ると零点のずれは消えますが、目盛りの伸び縮みによる誤差は残ります。同じ定規で 10 回測り平均すると、どんな誤差を減らせますか。",
      axes:[{label:"青い刃の読み（mm）",choices:range(23,8),rail:true,start:9},
        {label:"金色の刃の読み（mm）",choices:range(31,34),rail:true,start:21}],
      action:"切って検査",gesture:"青か金の刃を動かして切り口を決めよう。銅色の板の中央を横へ動かすと、刃の間隔を保ったまま両方の刃が移動します。",
      aim(x,y,values,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||values;
        const d=round((x-u)/6.6);
        if(abs(w-124)<=22&&abs(u-X((a+b)/2))<=max(22,3.3*(b-a))){
          const shift=max(8-a,34-b,min(30-a,64-b,d));
          return [[0,a-8+shift],[1,b-34+shift]];
        }
        if(abs(u-X(a))<31&&w>=12&&w<=81)return [0,tick(a-8+d,22)];
        if(abs(u-X(b))<31&&w>=147&&w<=195)return [1,tick(b-34+d,30)];
        return null;
      },
      judge([a,b]){
        const {size,check,ok}=cut(a,b);
        return [ok,"実際の長さは "+fmt(size)+" mm。"+targets[v]+"の位置は "+fmt(check)+" mm。"+
          (ok?"寸法も位置も図面どおりです。":close(size,width)?"刃の間隔は合っています。長さを保ちながら位置を変えるには、両方の刃をどちらへ動かしますか。":
          size>width?"長すぎます。実際の長さを目盛りの差に直すため、まず 1 mm が何目盛り分かを求めてください。":"短すぎます。2 枚の刃の間隔を広げてください。")];
      },
      motion:{ms:2800,labels:["真のゼロ点を探す","基準の 50 mm を測る","切った銅板を測る"]},
      draw({P,R,C,L,W,bg,dim,ink,mint,gold,blue,steel,red},[a,b],tested,phase=1){
        const l=X(a),r=X(b),{size,ok}=cut(a,b);
        R(17,73,441,38,steel,dim,4);
        for(let i=0;i<=64;i++){
          const x=X(i);L(x,109,x,109-(i%5?6:i%10?10:14),ink,1.35);
          if(i%10===0)W(x,84,i,ink,19);
        }
        R(23,114,435,20,"#68463a",dim,3);
        R(l,114,r-l,20,"#c88750",tested&&phase===1?(ok?mint:red):ink,2);
        for(const [x,n,c,s] of [[l,a,blue,-1],[r,b,gold,1]]){
          const edge=s<0?69:139;
          P([[x-13,edge+s*17],[x+13,edge+s*17],[x,edge]],c,2,c,true);
          L(x,s<0?96:edge,x,133,c,2.8);R(x-24,edge+s*33-13,48,26,bg,c,5);
          W(x,edge+s*33,n,c,19);
        }
        if(tested){
          const t=min(1,phase*2),p=X(zero+t*(end-zero));
          L(X(zero),126,p,126,mint,2.5);L(X(zero),114,X(zero),132,mint,2);
          L(p,110,p,133,mint,2);
          if(phase>.5){
            const s=2*phase-1,u=l+(r-l)*s;
            L(l,118,u,118,ink,3);L(u,114,u,133,ink,2);
            W(124,166,fmt(s*size)+" mm",phase===1?(ok?mint:red):ink,19);
          }else W(124,166,fmt(50*t)+" mm",mint,19);
        }
        else{
          const m=(l+r)/2,span=min(34,(r-l)*.34);
          L(m-span,124,m+span,124,bg,3);
          for(const d of [-1,1])P([[m+d*(span-5),119],[m+d*span,124],[m+d*(span-5),129]],bg,2);
          for(const [a,b] of [[23,l],[r,458]])for(let x=a+4;x+12<b;x+=14)L(x,131,x+11,117,dim,1.4);
        }
      }
    };
  });

  kit.field("newton2","氷上で一度だけ進路を修正",v=>{
    const [m,time,u,w,tx,ty]=[[2,2,-1,1,-5,5],[4,2,1,0,4,-1.5],[2,2,2,-1,2,-1]][v];
    const position=(fx,fy,t)=>[u*t+fx*t*t/(2*m),w*t+fy*t*t/(2*m)];
    const trial=(fx,fy)=>{
      const [x,y]=position(fx,fy,time),speed=hypot(u+time*fx/m,w+time*fy/m);
      return {x,y,speed,ok:close(x,tx)&&close(y,ty)&&(v!==2||close(speed,0))};
    };
    return {
      prompt:"摩擦のない氷上で、右と上を正とします。質量 "+m+" kg の台車が原点から ("+u+", "+w+") m/s で滑り始めます。一定の力を加える時間は "+time+" 秒です。その瞬間の"+(v===2?"停止位置の目標は":"到達位置の目標は")+" ("+tx+", "+ty+") m。",
      hint:"力を加えないとどこまで進むでしょうか。そこから目標までの差が、各方向の加速度による変位です。",
      why:"力で加速度が決まります。各方向の変位は、初速度と時間の積に加速度と時間の 2 乗の積の半分を足したものです。前半だけ押して後半は滑らせるなら、力をどう変えますか。",
      axes:[{label:"図の左右方向の力（N）",choices:range(9,-4),start:4,rail:true},{label:"図の上下方向の力（N）",choices:range(9,-4),start:4,rail:true}],
      gesture:"右図の青い輪から予想した終速度まで引いて、速度の変化を描こう。右図の 1 マスは 1 N の力に対応します。",
      action:"台車を押す",
      aim(x,y,values,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||values;
        if(min(hypot(u-378,w-103),hypot(u-378-17*a,w-103+17*b))>23)return null;
        if(hypot(x-u,y-w)<4)return [0,a+4];
        return [[0,tick((x-310)/17,8)],[1,tick((171-y)/17,8)]];
      },
      judge([fx,fy]){
        const {x,y,speed,ok}=trial(fx,fy);
        return [ok,"到達位置は ("+fmt(x)+", "+fmt(y)+") m、終点での速さは "+fmt(speed)+" m/s。"+
          (ok?"両方向とも必要な変位に達しました。":!close(x,tx)?(x<tx?"目標の左に着きました。水平方向の力を正の向きに調整してください。":"目標の右に着きました。水平成分を左向きに調整してください。"):
          "左右の位置は合っています。水平成分を保ち、図の上下方向の初速度と加速度を確認してください。")];
      },
      motion:{ms:2600,labels:["同じ初速度で出発","力の有無を比べる","終点のずれを確認"]},
      draw({R,L,A,C,P,W,mint,gold,red,dim,steel,blue,ink,bg},[fx,fy],tested,phase=1){
        const pos=([x,y])=>[132+10*x,101-10*y],goal=pos([tx,ty]),start=pos([0,0]);
        const {ok}=trial(fx,fy),t=time*phase,c=phase<1?gold:ok?mint:red;
        R(19,9,226,182,bg,dim,12);
        for(let j=-8;j<=8;j++){
          const h=j===0?dim:steel;
          L(37,101+10*j,227,101+10*j,h,1);
          L(132+10*j,17,132+10*j,185,h,1);
        }
        C(...goal,9,"none",mint,2);C(...goal,2,mint);
        A(...start,...pos([u*time,w*time]),blue,2.5);
        const [a,b]=tested?pos(position(fx,fy,t)):start;
        if(tested){
          const inertial=pos([u*t,w*t]);
          C(...inertial,6,bg,blue,2);
          L(...inertial,a,b,ink,1.5,"3 4");
          P(range(33).map(k=>pos(position(fx,fy,k*t/32))),c,2.5);
        }
        R(a-7,b-5,14,10,steel,tested?c:gold,4);C(a,b,2,ink);
        R(302,29,152,149,steel,dim,6);
        for(let j=0;j<=8;j++){
          L(310+j*17,35,310+j*17,171,j===4?ink:bg,1.25);
          L(310,35+j*17,446,35+j*17,j===4?ink:bg,1.25);
        }
        const ox=378-17*u*m/time,oy=103+17*w*m/time;
        const pend=[378+17*fx,103-17*fy];
        L(ox,35,ox,171,dim,1.5,true);L(310,oy,446,oy,dim,1.5,true);
        if(fx||fy)A(ox,oy,...pend,mint,2.3);
        A(ox,oy,378,103,blue,3);
        if(fx||fy)A(378,103,...pend,gold,2.5);
        if(fx||fy)C(...pend,6,gold,ink,1.4);
        C(378,103,8,"none",blue,2.5);
        C(ox,oy,3.7,ink);
        W(378,15,"("+(u+time*fx/m)+", "+(w+time*fy/m)+") m/s",mint,19);
      }
    };
  });

  kit.field("torque-equilibrium","跳ね橋を支える斜めのロープ",v=>{
    // The point where a perpendicular from the hinge hits the cable
    // is generally neither the eye on the deck nor the overhead pulley.
    const [pull,target,limit,short]=[[10,4.8,.9,true],[12,9,1,true],[10,7.2,.9,false]][v];
    const geometry=(r,p)=>{
      const length=hypot(r-p,.6),lever=.6*r/length,moment=lever*pull;
      const lengthOK=short?length<=limit:length>=limit,match=abs(moment-target)<=.04;
      return {length,lever,moment,match,lengthOK,ok:match&&lengthOK};
    };
    const X=d=>66+236*d;
    return {
      prompt:"水平な橋の左端はちょうつがいで、重力のモーメントは "+target+" N·m です。滑車の高さは 0.6 m、張力は "+pull+" N です。モーメントの差を 0.04 N·m 以内にしてください。斜めのロープの長さは"+(short?"最大 ":"最小 ")+limit+" m です。位置はちょうつがいから右へ測ります。",
      hint:"張力を橋に平行な成分と垂直な成分に分けます。どちらが橋を回しますか。ちょうつがいからロープに垂線を引くと力の腕も測れます。",
      why:"張力が一定なら、力の腕でモーメントが決まります。取付点を遠ざけるとロープも傾きます。滑車がちょうつがいの真上にあるとき、橋を延ばせば力の腕は滑車の高さを超えますか。",
      axes:[{label:"橋の取付点（m）",choices:range(7,.6,.1),start:4,rail:true},
        {label:"上の滑車の位置（m）",choices:range(13,0,.05),start:1,rail:true}],
      action:"留め金を外す",gesture:"ちょうつがいから索に垂直な腕を引くか、橋面から上のレールまで索を張ろう。白い輪を動かすと長さを保って索を平行移動できます。",
      aim(x,y,values,g){
        const [u,w]=from(g,x,y),[r,p]=g?.values||values;
        const eye=x=>tick((x-X(.6))*10/236,6),top=x=>tick((x-X(0))*20/236,12);
        if(hypot(u-66,w-170)<=25){
          // The cable through the foot (dx,dy) is normal to that vector:
          // dx·x+dy·y=dx²+dy². Intersect it with bridge and pulley rails.
          const dx=x-66,dy=max(0,170-y);
          if(dx<26)return [0,round(10*r)-6];
          const base=dx+dy*dy/dx;
          return [[0,eye(66+base)],[1,top(66+base-141.6*dy/dx)]];
        }
        if(abs(w-99.2)<27&&abs(u-X((r+p)/2))<30){
          const i=round(10*r)-6,j=round(20*p);
          const move=max(-i,-Math.floor(j/2),min(6-i,Math.floor((12-j)/2),round((x-u)/23.6)));
          return [[0,i+move],[1,j+2*move]];
        }
        if(w>=143&&u>=181&&u<=375){
          if(y<70)return [[0,eye(u)],[1,top(x)]];
          return [0,abs(u-X(r))<=25?eye(x):round(10*r)-6];
        }
        if(w<=55&&u>=43&&u<=233){
          if(y>124)return [[1,top(u)],[0,eye(x)]];
          return [1,abs(u-X(p))<=25?top(x):round(20*p)];
        }
        return null;
      },
      judge([r,p]){
        const {length,lever,moment,ok,match}=geometry(r,p);
        return [ok,"糸の長さ "+fmt(length)+" m、力の腕 "+fmt(lever)+" m、張力のモーメント "+fmt(moment)+" N·m。"+
          (ok?"許容誤差内で水平を保てます。":match?(short?"モーメントは合っています。2 点の水平距離を縮め、力の腕を確認してください。":"モーメントは合っています。2 点の水平距離を広げ、力の腕を調整してください。"):
          moment<target?"橋が下がります。糸の長さの条件を満たしながら、力の腕を長くするにはどうしますか。":"橋が上がります。力の腕を短くしてください。")];
      },
      motion:{ms:2600,labels:["力の作用線を探す","垂線の足を確認","腕の長さを測る"]},
      draw({A,L,C,R,P,W,blue,steel,bg,ink,dim,mint,gold,red},[r,p],tested,phase=1){
        const u=X(r),h=X(p),y=170,top=y-236*.6;
        const {moment,match,length,ok}=geometry(r,p);
        L(48,top,231,top,steel,9);
        for(let j=0;j<13;j++)L(X(j*.05),top-5,X(j*.05),top+5,dim,1.6);
        L(27,top,27,82,dim,2);L(27,109,27,y,dim,2);L(20,top,34,top,dim);L(20,y,34,y,dim);
        W(31,96,"0.6 m",ink,19);
        R(56,y-6,309,13,steel,dim,3);
        for(let j=0;j<=12;j++)L(X(.1*j),y-4,X(.1*j),y+5,dim,1.5);
        P([[52,191],[66,y],[80,191]],dim,2,steel,true);
        C(66,y,8,ink,steel,3);
        L(u,y,h,top,tested?dim:gold,3);
        if(tested){
          const t=min(1,phase*2);
          L(u,y,u+(h-u)*t,y+(top-y)*t,gold,3);
        }
        C(h,top,12,bg,blue,3);C(h,top,5,blue);
        C(u,y,8,gold,ink);
        if(!tested){const mid=(u+h)/2;C(mid,99.2,9,bg,ink,3);L(mid-14,99.2,mid+14,99.2,ink,2);}
        const t=(r-p)*r/(length*length),fx=u+(h-u)*t,fy=y+(top-y)*t;
        if(!tested){
          L(66,y,fx,fy,mint,1.6,"5 4");C(fx,fy,4.5,bg,mint,2);
          C(66,y,13,"none",mint,1.7);
        }
        if(tested){
          if(t<0||t>1){
            const a=t<0?u:h,b=t<0?y:top,f=min(1,phase*2);
            L(a,b,a+f*(fx-a),b+f*(fy-b),gold,1.7,"4 3");
          }
          if(phase>=.5){
            const a=2*phase-1,dx=(h-u)/(236*length),dy=(top-y)/(236*length);
            L(66,y,66+(fx-66)*a,y+(fy-y)*a,mint,2.4,"4 3");
            C(fx,fy,4,mint);
            if(phase===1){
              const sign=t<.5?1:-1;
              P([[fx+8*sign*dx,fy+8*sign*dy],[fx+8*(sign*dx+dy),fy+8*(sign*dy-dx)],[fx+8*dy,fy-8*dx]],ink,1.5);
            }
          }
          if(phase===1&&!match)A(360,y,360,y+(moment<target?18:-30),red,2.8);
        }
        W(355,30,p+" m",blue,19);
        W(399,137,r+" m",gold,19);
        W(398,83,tested&&phase===1?fmt(moment)+" N·m":pull+" N",tested&&phase===1?(ok?mint:red):ink,19);
      }
    };
  });

  kit.field("hookes-law","ボタンの押し心地を調整",v=>{
    // A stop keeps the plunger in place until the finger overcomes
    // preload. Once it moves, force rises linearly with further travel.
    const [first,stroke,last]=[[3,2,7],[4.5,3,9],[5,1,7.5]][v];
    const springs=[1,1.5,2,2.5],angle=q=>PI*(.75+q*.375);
    const load=(k,q)=>{
      const a=k*q,b=k*(q+stroke);
      return {a,b,ok:close(a,first)&&close(b,last)};
    };
    return {
      prompt:"ボタンには線形ばねを使い、摩擦は無視します。押し始めに "+first+" N、さらに "+stroke+" cm 押すと "+last+" N が必要です。ばね定数 k（N/cm）を選び、ナットを回して初めの圧縮量を調整してください。",
      hint:"2 つの力の差と追加の圧縮量から k を求められます。初めのばねの縮みはどこから来るでしょうか。",
      why:"あらかじめ縮める量が押し始めに必要な力を、ばね定数がその後の力の増え方を決めます。ナットだけで押し始めの力を強くし、押し切るときの力を保てますか。",
      axes:[{label:"ばね定数（N/cm）",choices:springs},{label:"初めの圧縮量（cm）",choices:range(17,0,.25),start:4,rail:true}],
      action:"押し切る",gesture:"上段のばねを選び、右の金色のナットを回します。破線は押す前の位置です。",
      aim(x,y,values,grab){
        const [a,b]=from(grab,x,y);
        if(b<66)return fresh(grab)?[0,tick((a-69)/114,3)]:null;
        if(a<326||hypot(x-398,y-123)<9)return null;
        const u=atan2(y-123,x-398)/PI;
        return [1,tick(((u<.5?u+2:u)-.75)/.09375,16)];
      },
      judge([k,q]){
        const {a,b,ok}=load(k,q);
        return [ok,"押し始めは "+fmt(a)+" N、押し切ると "+fmt(b)+" N。"+
          (ok?"両方の位置で条件を満たしました。":close(b-a,last-first)?"力の差は合っています。ばねは替えずにナットを回し、両方の値を同じだけ変えてください。":
           b-a<last-first?"力の増え方が小さすぎます。硬いばねを試してください。":"力の増え方が大きすぎます。柔らかいばねを試してください。")];
      },
      motion:{ms:2700,mid:0.35,labels:["予圧で支える","動き始める","指定の深さまで押す"]},
      draw({R,C,S,P,L,A,W,dim,bg,ink,steel,blue,mint,gold,red},[k,q],tested,phase=1){
        const {a,b,ok}=load(k,q);
        springs.forEach((z,i)=>{
          const x=69+114*i,c=k===z?mint:dim;
          R(x-49,9,98,50,bg,c,8);
          S(x-37,23,x+37,23,[10,7,5,4][i],6,c);
          W(x,44,z,c,19);
        });
        const travel=tested?max(0,(phase-.35)/.65)*stroke:0;
        const x=40+q*15,end=259-travel*15;
        R(20,103,291,43,bg,dim,4);
        R(22,114,x-20,20,steel,dim,2);
        R(x,97,11,55,gold,ink,2);L(259,92,259,154,dim,2,true);
        S(x+11,125,end,125,[10,7,5,4][springs.indexOf(k)],14,mint);
        R(end,100,12,49,steel,ink,4);R(end+12,116,20,18,blue);
        R(end+32,95,15,59,steel,blue,5);
        if(tested){
          const force=phase<.35?a*phase/.35:k*(q+travel);
          if(force>0)A(end+50+force*3,122,end+50,122,phase<1?blue:ok?mint:red,3);
          if(phase>=.35)W(78,174,fmt(a)+" N",close(a,first)?mint:red,19);
          W(241,174,fmt(force)+" N",phase<1?blue:close(b,last)?mint:red,19);
        }
        const at=(theta,r)=>[398+r*cos(theta),123+r*sin(theta)];
        C(398,123,42,steel,dim);
        for(let i=0;i<=16;i++)L(...at(angle(i/4),34),...at(angle(i/4),42),i%4?dim:ink,2);
        P(range(6).map(i=>at(i*PI/3,24)),gold,2,bg,true);
        L(398,123,...at(angle(q),34),gold,4);C(...at(angle(q),34),5,gold);
        W(398,181,q+" cm",ink,19);
      }
    };
  });

  kit.field("rolling-motion","氷の坂で残る回転",v=>{
    const [target,cap]=[[2.2,4],[2.3,5],[2.1,10]][v],keep=v===2;
    const roll=(b,h)=>{
      // v² at the join follows from total energy on the rough portion.
      // The smooth ramp removes translation while the spin stays fixed.
      const speed2=36-20*h/(1+b);
      const top=h+speed2/20,spin=b*speed2/2;
      const reaches=abs(top-target)<=.005;
      return {speed2,top,spin,reaches,ok:reaches&&(keep?spin>=cap:spin<=cap)};
    };
    const ramp=d=>[155+110*d,171-50*d];
    return {
      prompt:"質量 1 kg の物体が 6 m/s で滑らずに坂を上がり、金色の点から先は摩擦がありません。g＝10 m/s²、図の数値は I/(mR²) です。重心の上昇の目標は "+target+" m（誤差 0.005 m 以内）、最高点での回転エネルギーは"+(keep?"最小 ":"最大 ")+cap+" J。",
      hint:"粗い面では滑らず、並進と回転のエネルギーが共に減ります。氷上では力のモーメントがありません。金色の点で並進の運動エネルギーがどれだけ残るか求めてください。",
      why:"滑らかな面からの垂直抗力は中心を通るため、回転エネルギーは坂を上るのに使えません。坂の下端から氷にすると、どの物体の重心が一番高く上がりますか。",
      axes:[{label:"転がす物体",choices:[[.4,"中のつまった球"],[.5,"中実円柱"],[1,"薄い輪"]],start:v?0:1},
        {label:"粗い面の高低差（m）",choices:range(19,0,.1),start:7,rail:true}],
      gesture:"左のラックから物体を斜面に押し、氷に切り替える所で放そう。白い輪が出発点、縁の金色の点が回転角を示します。",
      action:"転がす",
      aim(x,y,values,grab){
        const [u,w]=from(grab,x,y);
        const rise=(x,y)=>((x-155)*110+(171-y)*50)/14600;
        const off=(x,y)=>abs((x-155)*50+(y-171)*110);
        if(u>=10&&u<=116&&w>=15&&w<=185){
          const body=tick((w-42)/58,2);
          if(x>=132&&off(x,y)<4700)return [[0,body],[1,tick(10*rise(x,y),18)]];
          return [0,body];
        }
        if(rise(u,w)<-.18||rise(u,w)>2||off(u,w)>4200)return null;
        return [1,tick(10*rise(x,y),18)];
      },
      judge([b,h]){
        const {spin,top,reaches,ok}=roll(b,h);
        return [ok,"上昇した高さは "+fmt(top)+" m、残った回転エネルギーは "+fmt(spin)+" J。"+
          (ok?"重心は上昇を止めても、物体は回転を続けています。":reaches?"高さは合っています。質量の分布を変え、初めの回転エネルギーを調整してください。":
          top<target?"高さが足りません。氷に入る前に、回転エネルギーをもっと位置エネルギーに変えてください。":"高すぎます。氷に早く入ると回転エネルギーはどれだけ残りますか。")];
      },
      motion:{ms:3300,labels:["斜面を上り始める","氷上で回転速度を保つ","重心が最高点に達する"]},
      draw({R,C,L,W,P,blue,gold,ink,steel,mint,bg,dim,red},[b,h],tested,phase=1){
        const {top,spin,speed2,ok}=roll(b,h);
        const wheel=(x,y,k,c,r,spinAngle=0)=>{
          C(x,y,r,k===1?bg:steel,c,k===1?4:2);
          if(k===.4)P(range(21).map(i=>[x+r*.38*sin(i*PI/10),y+r*cos(i*PI/10)]),c,1);
          if(k===.5)C(x,y,r*.65,dim,c,1);
          if(k===1)L(x-r*sin(spinAngle),y+r*cos(spinAngle),x+r*sin(spinAngle),y-r*cos(spinAngle),c,1.6);
          C(x,y,3,ink);
        };
        [.4,.5,1].forEach((k,i)=>{
          const y=42+58*i,c=k===b?mint:dim;
          R(13,y-24,99,48,bg,c,7);wheel(41,y,k,c,16);W(83,y,k,c,19);
        });
        const [px,py]=ramp(h),[tx,ty]=ramp(target);
        // Use equal replay slots for rolling and sliding, each at its
        // actual constant acceleration. Spin stops slowing on the ice.
        const f=!tested?1:h?min(1,2*phase):1,q=!tested?0:h?max(0,2*phase-1):phase;
        const join=sqrt(speed2),onRough=h*f*(12-(6-join)*f)/(6+join);
        const [sx,sy]=ramp(onRough+(top-h)*q*(2-q));
        const turn=hypot(110,50)*(onRough+2*(top-h)*q)/11;
        P([[155,171],[465,30.09],[465,171]],steel,1,steel,true);
        L(155,171,465,30.09,blue,5);
        L(155,171,px,py,gold,5);
        for(let i=0;i<h*10;i++){const [x,y]=ramp(i/10);L(x,y+4,x+4,y+10,dim,2)}
        L(136,ty-12,tx+10,ty-12,mint,1.7,true);
        C(150,159,11,bg,ink,1.5);
        C(px,py,7,gold,ink);
        wheel(sx-5,sy-12,b,tested&&phase===1?(ok?mint:red):ink,11,turn);
        C(sx-5+7*sin(turn),sy-12-7*cos(turn),2.7,gold);
        W(183,24,h+" m",gold,19);
        if(tested){
          const current=f<1?b*(6-(6-join)*f)**2/2:spin;
          W(379,150,fmt(current)+" J",phase<1?ink:ok?mint:red,19);
        }
      }
    };
  });

  kit.field("incline-friction-coefficient","固定しない荷物と荷台の傾き",v=>{
    const mu=[.4,.3,.5][v],grades=range(21,-50,5),settings=range(16,.5,.5);
    // The first test keeps the brake fixed. The second fixes launch,
    // and the third uses one selector for both acceleration limits.
    const profile=d=>v===0?[d,2]:v===1?[1,d]:[d,d/2];
    const demand=(k,a)=>(10*k+a)/(10-a*k);
    const tests=(grade,d)=>{
      // Friction is positive to the right along the bed. The normal
      // force depends on the truck's acceleration as well as the grade.
      const k=grade/100,[drive,brake]=profile(d);
      return [drive,-brake].map(a=>{
        const ratio=demand(k,a);
        return {ratio,safe:abs(ratio)<=mu+1e-9};
      });
    };
    const feasible=settings.filter(d=>grades.some(p=>tests(p,d).every(z=>z.safe)));
    const best=max(...feasible);
    return {
      prompt:"静止した板で、水平方向 1 m あたりの高低差が "+mu+" m のとき、箱は滑る直前です。同じ材質の荷台で右に進みます。g＝10 m/s²。選べる目盛りの中から最適な組み合わせを探してください。"+
        ["減速度は 2 m/s² で一定です。発進と制動のどちらでも滑らない勾配と、発進時の最大加速度を選んでください。",
         "発進時の加速度は 1 m/s² で一定です。発進と制動のどちらでも滑らない勾配と、制動時の最大減速度を選んでください。",
         "減速度は発進時の加速度の半分です。発進と制動のどちらでも滑らない勾配と、発進時の最大加速度を選んでください。"][v],
      hint:"滑り出す直前の勾配が μₛ です。車内では加速度と逆向きの慣性力を加えます。傾斜角を θ、車の右向きの加速度を a とすると、必要な摩擦力と垂直抗力の比は |10 tanθ＋a|／(10−a tanθ) です。",
      why:"荷台の傾きは面に沿う力も垂直抗力も変えます。底面は同じで質量が異なる箱を 2 つ積むと、どちらが先に滑りますか。",
      axes:[{label:"右上がりの勾配（%）",choices:grades,start:10,rail:true},
        {label:v===1?"制動時の減速度（m/s²）":"発進時の加速度（m/s²）",choices:settings,start:5,rail:true}],
      gesture:v===1?"荷台の右端を上下に動かし、下の制動矢印を左へ伸ばします。白線が水平です。":"荷台の右端を上下に動かし、上の発進矢印を右へ伸ばします。白線が水平です。",
      action:"加速と減速",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>=321)return (v===1?h>=100:h<100)?[1,tick((v===1?451-x:x-339)/7-1,15)]:null;
        return u<147?null:[0,tick((101-y)*20/max(50,x-165)+10,20)];
      },
      judge([p,d]){
        const [a,b]=tests(p,d),safe=a.safe&&b.safe,ok=safe&&d===best;
        const note="必要な |f|/N は加速時 "+fmt(abs(a.ratio))+"、減速時 "+fmt(abs(b.ratio))+"。";
        if(safe)return [ok,note+(ok?"どちらも滑らず、さらに一段強くすると条件を満たす勾配がありません。":"どちらも滑りません。一段強くして、必要なら勾配も調整してください。")];
        if(!a.safe&&!b.safe)return [false,note+"どちらも限界を超えます。勾配の調整だけで両方とも改善できますか。"];
        return [false,note+(!a.safe?"右向きに加速するとき、":"ブレーキをかけるとき、")+
          ((!a.safe?a:b).ratio>0?"箱は左に滑ります。右端を下げると、今回は必要な摩擦が小さくなります。":"箱は右に滑ります。右端を上げると、今回は必要な摩擦が小さくなります。")];
      },
      motion:{ms:3000,labels:["傾斜だけで調べる","加速中に必要な摩擦","減速中に必要な摩擦"]},
      draw({C,R,P,L,W,A,blue,gold,dim,ink,steel,bg,mint,red},[p,d],tested,phase=1){
        const [drive,brake]=profile(d);
        const k=p/100,s=sqrt(1+k*k),pt=(d,h)=>[165+(d-h*k)/s,101-(d*k+h)/s];
        const [x,y]=[287,101-122*k];
        R(38,166,270,10,steel,dim);
        for(const x of [69,270]){C(x,177,13,bg,dim,3);C(x,177,5,steel,ink)}
        P([[133,166],[165,101],[199,166]],dim,2,steel,true);
        L(32,101,313,101,ink,1.4,true);
        L(43,101+122*k,x,y,blue,7);
        P([pt(-34,5),pt(34,5),pt(34,45),pt(-34,45)],gold,2,steel,true);
        for(const d of [-1,1])L(...pt(-25,25+15*d),...pt(25,25-15*d),gold,1.5);
        C(165,101,5,ink);C(x,y,9,gold,ink);
        W(164,23,p+"%",gold,19);
        if(tested){
          const a=phase<=.5?2*phase*drive:drive-(drive+brake)*(2*phase-1);
          const need=demand(k,a);
          L(...pt(-mu*60,23),...pt(mu*60,23),bg,9);
          for(const d of [-mu*60,mu*60])L(...pt(d,16),...pt(d,30),mint,2.5);
          if(abs(need)>.005)A(...pt(0,23),...pt(need*60,23),abs(need)<=mu+1e-9?mint:red,3);
          C(...pt(0,23),3,ink);
        }
        tests(p,d).forEach(({ratio,safe},i)=>{
          const h=27+i*95,editable=i===(v===1?1:0),a=i?-brake:drive,c=i?gold:blue;
          const x=i?451:339,y=h+20,u=x+14*a;
          R(325,h-19,140,88,bg,editable?c:steel,8);
          W(395,h-1,a+" m/s²",ink,19);
          L(339,y,451,y,steel,2);
          if(editable)for(let j=0;j<=16;j++)L(339+7*j,y+5,339+7*j,y+(j%2?8:11),dim,1.5);
          A(x,y,u,y,c,3);
          if(editable)C(u,y,8,"none",ink,2);
          const sampled=tested&&phase>=(i?1:.5);
          W(395,h+52,sampled?fmt(abs(ratio)):"|f|/N",sampled?(safe?mint:red):dim,19);
        });
      }
    };
  });

  kit.field("recoil","いかりを使わずに接岸",v=>{
    const [boat,m,n,goal]=[[40,30,50,-.5],[60,40,60,.75],[50,40,30,.25]][v];
    const drift=(a,b)=>-(m*a+n*b)/(boat+m+n);
    const X=s=>240+s*32;
    const balanced=(a,b)=>range(13,-3,.5).map(x=>[x,b-m*(x-a)/n])
      .filter(([,y])=>abs(y)<=3+1e-8&&close(y*2,round(y*2)));
    return {
      prompt:"静止した浮き台の質量は "+boat+" kg で、水平方向の外力はありません。青い箱 "+m+" kg と金色の箱 "+n+" kg を中央から各レールに沿って動かし固定します。右を正とし、白い中心線を岸の "+goal+" m の目印に合わせてください。",
      hint:"箱の移動量は浮き台を基準にしています。岸から見た変位には、どちらの箱にも浮き台の変位を加えます。全体の重心は動きません。",
      why:"箱を動かすと浮き台は逆向きに動きます。箱を固定すると全運動量はゼロのままですが、浮き台の位置は変わっています。両方の箱を元の中央に戻せば、浮き台も元の場所に戻りますか。",
      axes:[{label:"台に対する青い箱の変位（m）",choices:range(13,-3,.5),rail:true,start:7},
        {label:"台に対する金色の箱の変位（m）",choices:range(13,-3,.5),rail:true,start:5}],
      action:"固定して接岸",gesture:"二つの荷箱をそれぞれ動かそう。レール間に連動リングがあるときは、引くと二箱が逆向きに動き、船から見た重心位置を保ちます。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        const options=balanced(a,b);
        if(options.length>1&&abs(w-101)<12&&abs(u-X(a))<22){
          const dist=([p])=>abs(X(p)-X(a)-(x-u));
          const [l,r]=options.reduce((p,q)=>dist(q)<dist(p)?q:p);
          return [[0,round(2*l)+6],[1,round(2*r)+6]];
        }
        const lane=w<101?0:1,start=lane?b:a;
        if(abs(w-(lane?125:77))>22||abs(u-X(start))>28)return null;
        return [lane,tick(2*start+6+(x-u)/16,12)];
      },
      judge([a,b]){
        const d=drift(a,b),ok=close(d,goal);
        return [ok,"浮き台の変位は "+fmt(d)+" m。岸から見た各箱の変位は "+fmt(a+d)+"、"+fmt(b+d)+" m。"+
          (ok?"白線が合い、全体の重心は原点に残りました。":d<goal?"浮き台が左に寄りすぎています。箱を左に動かし、どちらの箱が台を大きく動かすか調べてください。":"浮き台が右に寄りすぎています。箱を右に動かすと、浮き台はどちらへ動きますか。")];
      },
      motion:{ms:3000,labels:["両方の箱が船の中央","青い箱を先に固定","金色の箱を固定"]},
      draw({R,L,C,P,W,mint,blue,gold,ink,dim,steel,bg,red},[a,b],tested,phase=1){
        // View from the deck, so the reference marks on shore shift by −d.
        const carry=t=>t*t*(3-2*t);
        const left=tested?a*carry(min(1,2*phase)):a,right=tested?b*carry(max(0,2*phase-1)):b;
        const d=drift(left,right),center=240,shore=tested?-32*d:0,berth=X(goal)+shore;
        for(let i=0;i<6;i++)for(const h of [60,139])L(22+i*78,h,48+i*78,h,steel,2);
        R(13,10,454,28,steel,dim,4);
        for(let i=-18;i<=18;i++){
          const x=240+shore+i*16;
          if(x>16&&x<464)L(x,36,x,i%2?29:23,i?dim:ink,1.5);
        }
        P([[berth-8,15],[berth+8,15],[berth,40]],mint,2,mint,true);
        L(berth,39,berth,155,mint,1.4,true);
        R(center-132,46,264,108,bg,dim,27);
        R(center-123,52,246,96,steel,dim,20);
        L(center,44,center,157,tested&&phase===1?(close(d,goal)?mint:red):ink,3);
        for(const [h,c,z,mass] of [[77,blue,left,m],[125,gold,right,n]]){
          L(center-99,h,center+99,h,dim,4);
          for(let j=-6;j<=6;j++)L(center+16*j,h-5,center+16*j,h+5,ink,1.3);
          const x=X(z);
          R(x-17,h-16,34,32,bg,c,4);W(x,h,mass,c,19);
        }
        if(!tested){
          const options=balanced(a,b);
          if(options.length>1){
            L(X(a),101,X(b),101,gold,1.7,true);
            for(const [p]of options)C(X(p),101,3,blue,ink,1);
            C(X(a),101,7,bg,blue,2);C(X(a),101,3,gold);
          }
        }
        W(240,178,tested?"Δx = "+fmt(d)+" m":"x = "+goal+" m",tested?ink:mint,19);
      }
    };
  });

  kit.field("water-rocket","固定を外す瞬間の加速度",v=>{
    // Independent telemetry from the load cell and the thrust sensor.
    // This is the acceleration immediately upon release at that sample.
    const [F,fall,G,loss,lo,hi]=[[14,0,14,.5,2,5],[19,.75,12,.25,2,4],[12,.25,14,.75,1,4]][v];
    const T=k=>F-fall*k,Wt=k=>G-loss*k,acc=k=>10*(T(k)/Wt(k)-1);
    const good=k=>acc(k)>=lo-1e-8&&acc(k)<=hi+1e-8;
    const cells=range(13),needed=cells.filter(good),select=(a,b,k)=>k>=a&&k<=b;
    const X=k=>48+21*k,Y=n=>155-6.45*n;
    // A linear meter of thrust divided by weight. The order of the
    // sample marks reverses when this ratio falls as propellant runs out.
    const ratio=k=>T(k)/Wt(k),start=min(ratio(0),ratio(12)),span=abs(ratio(12)-ratio(0));
    const angle=k=>rad(-225+270*(ratio(k)-start)/span);
    const tip=(k,r)=>[398+r*cos(angle(k)),91+r*sin(angle(k))];
    return {
      prompt:"ロケットを固定し、g＝10 m/s² とします。測定点 k での推力は "+F+(fall?"−"+fall+"k":"")+" N、全重量は "+G+"−"+loss+"k N です。その点で固定を外すと、初めの上向きの加速度が "+lo+"～"+hi+" m/s² の範囲に入る点を、境界を含めて全て囲んでください。",
      hint:"金色の線から青い線を引くと、離れる瞬間の合力が求まります。重さも変わるので、各点の重さを g で割って質量を求めます。",
      why:"推力と重さの差が離陸できるかを決め、その比が離陸時の加速度を決めます。推力と重さが両方とも半分になると、初めの加速度はどう変わりますか。",
      axes:[{label:"開始点 k",choices:cells,start:0,rail:true},{label:"終了点 k",choices:cells,start:3,rail:true}],
      action:"記録を切り出す",gesture:"右の計器で残したい測定点をなぞろう。目盛りは推力を重さで割った順です。左図の枠の端で微調整できます。金色が推力、青が重さです。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        if(u<322&&w>=9&&w<=160){
          const left=abs(u-X(a)+9),right=abs(u-X(b)-9);
          if(min(left,right)>18)return null;
          if(left<=right)return [0,tick(a+(x-u)/21,12)];
          return [1,tick(b+(x-u)/21,12)];
        }
        if(abs(hypot(u-398,w-91)-58)>25||w>151)return null;
        const pointer=(x,y)=>{
          const r=hypot(x-398,y-91);
          const e=k=>{const [u,w]=tip(k,r);return hypot(u-x,w-y);};
          return cells.reduce((p,k)=>e(k)<e(p)?k:p,0);
        };
        const i=pointer(u,w),j=hypot(x-398,y-91)>10?pointer(x,y):i;
        return [[0,min(i,j)],[1,max(i,j)]];
      },
      judge([a,b]){
        const ok=a===needed[0]&&b===needed.at(-1);
        const outside=cells.find(k=>select(a,b,k)&&!good(k));
        const evidence="両端の点の加速度は "+fmt(acc(a))+"、"+fmt(acc(b))+" m/s²。";
        return [ok,evidence+(ok?"条件を満たす点を過不足なく選べました。":a>b?"開始点は終了点より左に置いてください。":
          outside!=null?"範囲外の点が含まれています。両端の推力と重さの比を比べてください。":"選んだ点は全て範囲内ですが、まだ足りません。両端の 1 つ外の点を確認してください。")];
      },
      motion:{ms:3200,labels:["最初の推力を確認","各点で重力と比較","記録の範囲を確認"]},
      draw({R,L,P,C,W,mint,gold,blue,steel,ink,dim,red},[a,b],tested,phase=1){
        if(a<=b)R(X(a)-9,15,X(b)-X(a)+18,138,steel,dim,6);
        L(36,13,36,155,dim,2);L(36,155,318,155,dim,2);
        for(let n=0;n<=20;n+=5){
          W(20,Y(n),n,dim,19);
          L(36,Y(n),318,Y(n),dim,1,true);
        }
        const last=tested?Math.floor(12*phase):12,seen=cells.slice(0,last+1);
        if(tested)for(const k of seen){
          // The interval in thrust, not acceleration, widens as weight increases.
          const a=Y(Wt(k)*(1+hi/10)),b=Y(Wt(k)*(1+lo/10));
          L(X(k)-6,a,X(k)+6,a,mint,2);L(X(k)-6,b,X(k)+6,b,mint,2);
          L(X(k),a,X(k),b,mint,1.6);
        }
        for(const [fn,c] of [[T,gold],[Wt,blue]]){
          if(last)P(seen.map(k=>[X(k),Y(fn(k))]),c,2.5);
          for(const k of seen)C(X(k),Y(fn(k)),fn===T?5:3,c);
        }
        for(const k of cells){
          const inside=select(a,b,k);
          L(X(k),155,X(k),k%2?159:163,inside?ink:dim,1.6);
          if(k%2===0)W(X(k),179,k,inside?ink:dim,19);
          if(tested&&inside&&k<=last)C(X(k),146,5,good(k)?mint:red);
        }
        for(const x of [X(a)-9,X(b)+9]){
          L(x,14,x,156,ink,2);R(x-4,121,8,19,ink,ink,2);
        }
        L(323,11,323,190,steel,1.7);
        const arc=range(81).map(i=>[398+59*cos(rad(-225+i*270/80)),91+59*sin(rad(-225+i*270/80))]);
        P(arc,dim,1.8);
        for(const k of cells){
          const c=select(a,b,k)?mint:dim;
          L(...tip(k,53),...tip(k,65),c,2);
          C(...tip(k,59),k===a||k===b?5:2.6,c);
        }
        L(398,91,...tip(a,58),ink,2.5);L(398,91,...tip(b,58),mint,2.5);
        C(398,91,5,ink);
        W(398,15,"T / G",ink,19);
        for(const [i,k] of [a,b].entries())W(398,161+23*i,"k"+k+"   "+ratio(k).toFixed(3),i?mint:ink,19);
      }
    };
  });

  kit.field("conservative","4 地点の仕事の記録を復元",v=>{
    const [ab,bc,cd,diagonal,side]=[[3,-5,1,1,1],[-2,6,-7,-1,-1],[-5,2,7,1,-1]][v];
    const loops=(x,y)=>{
      // Positive traversal around both triangles, with the diagonal
      // shared in opposite senses. Every closed route is a sum of these.
      const upper=ab+bc-diagonal*x,lower=diagonal*x+cd+side*y;
      return {upper,lower,ok:upper===0&&lower===0};
    };
    const names=[diagonal>0?"A→C":"C→A",side>0?"D→A":"A→D"],tokens=range(11,-5);
    return {
      prompt:"矢印の数値はその向きにある力がする仕事（J）です。逆向きでは符号を変えます。"+names.join("、")+" の値を補い、どの 2 地点間でも仕事が経路によらないようにしてください。",
      hint:"まず A→B→C と進み、対角線を通って A に戻ります。1 周の仕事はどれだけでしょうか。もう一方の三角形でも同じ対角線を使いますが、向きに注意してください。",
      why:"どちらの三角形でも 1 周の仕事はゼロです。外枠にまとめると共有する辺の仕事が打ち消し合います。各区間に摩擦があったら、往復で摩擦力の仕事は打ち消し合いますか。",
      axes:names.map(label=>({label:label+"（J）",choices:tokens,start:5,rail:true})),
      action:"1 周する",gesture:"青か金色の数値札から下の段まで指を動かし、符号付きの仕事を選びます。",
      aim(x,y,[a,b],grab){
        const [u,h]=from(grab,x,y);
        if(h>144||u>302)return null;
        const part=u>162?0:1;
        return [part,y>=144?tick((x-35)/41,10):5+(part?b:a)];
      },
      judge([x,y]){
        const {upper,lower,ok}=loops(x,y);
        return [ok,"A→B→C→A の仕事は "+upper+" J、A→C→D→A の仕事は "+lower+" J。"+
          (ok?"どちらも 1 周すると元のエネルギーに戻ります。":upper?"まず対角線を修正してください。矢印の向きと逆向きで符号が変わります。":"最初の 1 周は合っています。次の 1 周では対角線を逆に通ります。左辺を確認してください。")];
      },
      motion:{ms:3900,labels:["A 地点から出発","上の経路で A に戻る","対角線を逆に通り A に戻る"]},
      draw({A,R,C,L,W,ink,dim,steel,mint,gold,blue,red,bg},[x,y],tested,phase=1){
        const {upper,lower}=loops(x,y);
        const tag=n=>n>0?"+"+n:String(n);
        const arrow=(p,q,s,c)=>s>0?A(...p,...q,c,2.6):A(...q,...p,c,2.6);
        const left=86,right=370,top=24,bottom=127;
        arrow([left+16,top],[right-16,top],1,dim);
        arrow([right,top+16],[right,bottom-16],1,dim);
        arrow([right-16,bottom],[left+16,bottom],1,dim);
        arrow([left+16,top+6],[right-16,bottom-6],diagonal,blue);
        arrow([left,bottom-16],[left,top+16],side,gold);
        if(tested){
          const stations=[[left,top],[right,top],[right,bottom],[left,top],[right,bottom],[left,bottom],[left,top]];
          const edge=min(5,Math.floor(phase*6)),f=phase*6-edge;
          for(let i=0;i<=edge;i++){
            const [u,h]=stations[i],[p,q]=stations[i+1],t=i===edge?f:1;
            const x=u+t*(p-u),y=h+t*(q-h),color=i<3?mint:gold;
            L(u,h,x,y,color,3.5);
            if(i===edge)C(x,y,6,color,ink,1.5);
          }
        }
        for(const [u,h,n,c] of [[228,top,ab,ink],[right,75,bc,ink],[228,bottom,cd,ink],[228,75,x,blue],[left,75,y,gold]]){
          R(u-22,h-13,44,26,bg,c===ink?"none":c,5);W(u,h,tag(n),c,19);
        }
        for(const [u,h,t] of [[left,top,"A"],[right,top,"B"],[right,bottom,"C"],[left,bottom,"D"]]){
          C(u,h,14,steel,dim);W(u,h,t,ink,19);
        }
        if(tested){
          const completed=Math.floor(phase*6);
          const sums=[0,ab,ab+bc,upper,diagonal*x,diagonal*x+cd,lower];
          const u=sums[min(3,completed)];
          W(303,53,tag(u)+" J",completed<3?ink:upper?red:mint,19);
          if(completed>=3)W(152,101,tag(completed===3?0:sums[completed])+" J",completed<6?ink:lower?red:mint,19);
        }
        L(18,147,462,147,dim);
        tokens.forEach((n,i)=>{
          const u=35+41*i;
          R(u-17,156,34,31,steel,dim,4);W(u,171,tag(n),ink,19);
        });
      }
    };
  });

  kit.field("friction-thermal","円盤と車輪の滑りが止まるとき",v=>{
    const [u,w,goal,duration]=[[10,0,1.33,.89],[10,20,.44,.20],[8,16,3.06,.62]][v];
    const step=v===1?1:2;
    // In the top view, screen-down is positive. The contact is a point
    // at signed coordinate x on the disk, and r = 0.10 m below the axle.
    const trace=(x,n,p=1)=>{
      const slip=x*u-.1*w,D=x*x/.08+.1*.1/.01,f=.25*n;
      const time=abs(slip)/(D*f),t=p*time,impulse=p*slip/D;
      const disc=u-impulse*x/.08,wheel=w+impulse*.1/.01;
      const heat=abs(slip)*f*t*(1-p/2),power=abs(slip)*f*(1-p);
      const oriented=v===0?wheel>1e-8:v===1?wheel>w+1e-8:wheel< -1e-8;
      return {disc,wheel,heat,power,t,slip,oriented,
        byHeat:abs(heat-goal)<=.010000001,byTime:abs(t-duration)<=.010000001};
    };
    const label=z=>Number(z.toFixed(4)),X=x=>100+180*x,Y=n=>25+4.5*(n-4);
    return {
      prompt:"円盤と車輪は固定軸の周りを自由に回ります。慣性モーメントは順に 0.08、0.01 kg·m²、初めの角速度は "+u+"、"+w+
        " rad/s。車輪の半径は 0.1 m、点接触で μₖ＝0.25 です。滑る時間を "+duration+
        "±0.01 s、発生する熱を "+goal+
        ["±0.01 J にし、最後は接点で車輪が図の下向きに動くようにしてください。","±0.01 J にし、車輪が逆転せず初めより速く回るようにしてください。","±0.01 J にし、最後に車輪が逆転するようにしてください。"][v],
      hint:"接点の速度は xω盤 と 0.1ω輪 です。それぞれ摩擦力に腕の長さを掛け、慣性モーメントで割ると角加速度の大きさが出ます。摩擦力と相対速度の大きさの積である発熱率はいつゼロになりますか。",
      why:"両面の接点で速度が一致すると滑りが止まります。接点を変えずに垂直抗力を二倍にすると、発熱量と滑りが止まるまでの時間はどう変わりますか。",
      axes:[{label:"接点の横位置（m）",choices:range(17,-.4,.05),rail:true,start:9},
        {label:"垂直抗力（N）",choices:range(20/step+1,4,step),rail:true,start:16/step}],
      gesture:"車輪を軸に沿って動かし、押し棒を上下します。真上から見て円盤は時計回りが正、中心の右側は x が正、車輪の接点は図の下向きが正です。",
      action:"押し当てる",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>198&&u<277)return [1,tick((y-25)/(4.5*step),20/step)];
        return u<=198&&abs(h-100)<44?[0,tick((x-X(-.4))/9,16)]:null;
      },
      judge([x,n]){
        const {wheel,t,heat,slip,oriented,byHeat,byTime}=trace(x,n);
        const note="熱量 "+label(heat)+" J、滑る時間 "+label(t)+" s、車輪の最後の角速度 "+label(wheel)+" rad/s。";
        if(!byHeat)return [false,note+(abs(slip)<1e-8?"初めから接点の速度が同じで滑りません。":"まず押す力は変えずに接点を動かします。腕の長さと円盤の接点の速さが両方変わります。")];
        if(!oriented)return [false,note+"熱量は合いますが、車輪の向きか速さが違います。接点を変えて二つの矢印を比べてください。"];
        return [byTime,note+(byTime?"接点の速度が一致し、発熱率のグラフの下の面積も条件に合います。":t>duration?"熱量は合います。垂直抗力を増すと滑りは早く止まりますか。":"滑りが早く止まりすぎます。押す力を弱めてください。")];
      },
      motion:{ms:3900,labels:["両面が接触","接点の速度を比較","滑りが消える"]},
      draw({L,P,C,R,A,W,S,ink,blue,red,mint,gold,dim,bg,steel},[x,n],tested,phase=1){
        const p=tested?phase:0,atEnd=tested&&phase===1;
        const {disc,wheel,heat,power,t,byHeat,byTime,oriented}=trace(x,n,p);
        const phi=t*(u+disc)/2,roll=t*(w+wheel)/2,h=X(x);
        C(100,100,84,steel,dim,2);
        for(const r of [2,4,6,8])C(100,100,9*r,"none",bg,1.5);
        for(let j=0;j<12;j++){
          const a=phi+j*PI/6;
          L(100+73*cos(a),100+73*sin(a),100+82*cos(a),100+82*sin(a),j?dim:blue,j?1.6:5);
        }
        C(100,100,6,mint);L(14,100,186,100,ink,3);
        for(let j=-8;j<=8;j++)L(100+j*9,96,100+j*9,104,ink,1.5);
        R(h-9,81,18,38,gold,bg,3);
        if(cos(roll)>0)L(h-7,100-18*sin(roll),h+7,100-18*sin(roll),bg,3);
        A(h-14,100,h-14,100+14*x*disc,blue,3.5);
        A(h+14,100,h+14,100+1.4*wheel,gold,3.5);
        if(tested&&power>0)C(h,100,min(6,1+power*.25),red);
        L(231,19,231,145,steel,8);for(let i=4;i<=24;i+=step)L(241,Y(i),251,Y(i),dim,1.6);
        R(212,Y(n)-6,38,12,mint,ink,4);A(231,9,231,Y(n)-6,ink,3);
        S(231,Y(n)+6,231,145,6,9,dim);
        R(208,145,46,9,steel,dim);W(232,176,n+" N",mint,19);
        R(272,6,199,188,bg,steel,10);
        W(371,21,"x = "+x+" m",ink,19);
        W(371,46,"ω = "+label(wheel)+" rad/s",atEnd&&!oriented?red:gold,19);
        const start=.25*n*abs(x*u-.1*w),finish=trace(x,n).t;
        const fullP=[2,5,12,24,40].find(a=>a>=start-1e-8);
        const fullT=[.25,.5,1,2,3].find(a=>a>=finish-1e-8);
        L(322,62,322,104,dim,1.5);L(322,104,456,104,dim,1.5);
        W(297,74,fullP+" W",dim,19);
        W(438,119,tested?fullT+" s":"t",dim,19);
        if(tested&&finish>0){
          const px=322+134*t/fullT,py=104-42*power/fullP;
          if(t>0)P([[322,104],[322,104-42*start/fullP],[px,py],[px,104]],mint,1.7,steel,true);
          C(px,py,3,mint);
        }
        W(340,121,"P = "+label(power)+" W",ink,19);
        W(371,148,(tested?"Q = ":"Q* ")+(tested?label(heat):goal)+" J",atEnd?(byHeat?mint:red):dim,19);
        W(371,175,(tested?"t = ":"t* ")+(tested?label(t):duration)+" s",atEnd?(byTime?mint:red):dim,19);
      }
    };
  });

  kit.field("rotation-dynamics","4 拍で止める回転式の印刷機",v=>{
    const [inertia,initial,target,limit]=[[1,0,3,2],[2,0,2,1],[1,1,5.5,2]][v];
    const run=torques=>{
      const speeds=[initial];let angle=0;
      for(const t of torques){
        const a=speeds.at(-1),b=a+t/inertia;
        angle+=(a+b)/2;speeds.push(b);
      }
      const final=speeds[4],fault=speeds.findIndex(w=>w<0||w>limit);
      return {speeds,final,angle,fault,ok:fault===-1&&angle===target&&final===0};
    };
    const choices=[-2,-1,0,1,2],X=j=>235+58*j,Y=n=>103-28*n;
    return {
      prompt:"回転台に摩擦はなく、I＝"+inertia+" kg·m²、初めの角速度は "+initial+" rad/s です。各拍は 1 秒間、トルクは一定です。4 拍で合計 "+target+" rad 回して止めてください。逆転は禁止です。角速度の上限は "+limit+" rad/s。",
      hint:"各拍の角速度の変化は、トルクを慣性モーメントで割って秒数をかけた値です。4 区間の平均角速度から全体の回転角を求めます。",
      why:"同じトルクを同じ時間だけ加えると、早い段階で加えた方がその後の角変位に大きく影響します。正と負の 2 拍を入れ替えると、最後の角速度と総回転角はどう変わりますか。",
      axes:range(4,1).map(i=>({label:"第 "+i+" 拍（N·m）",choices,start:2})),
      action:"印刷を開始",gesture:"4 拍のトルクを一筆で描きます。1 拍ずつ上下に動かしてもかまいません。回転台の内側で回転角を確認します。逆転や速度超過があった拍には×が付きます。",
      aim(x,y,values,g){
        if(x<203||x>446||y<24||y>182){
          if(g)g.stroke=null;
          return null;
        }
        const i=tick((x-X(0))/58,3),mark=(j,h)=>[j,tick((Y(-2)-h)/28,4)];
        if(!g)return mark(i,y);
        // A quick stroke may jump across a whole beat between pointer
        // events. Sample the centre of each column actually crossed.
        // Keep the last beat editable until the finger leaves its column.
        const last=g.stroke;
        const sample=j=>{
          const q=last&&last.x!==x?max(0,min(1,(X(j)-last.x)/(x-last.x))):1;
          const d=abs(X(j)-(last?last.x+q*(x-last.x):x));
          if(last?.i===j&&last.best.d<d-1e-7)return last.best;
          return {d,y:last?last.y+q*(y-last.y):y};
        };
        g.stroke={x,y,i,best:sample(i)};
        if(!last||i===last.i)return mark(i,y);
        const changes=[mark(i,y)],sign=Math.sign(i-last.i);
        for(let j=last.i;j!==i;j+=sign)changes.push(mark(j,sample(j).y));
        return changes;
      },
      judge(torques){
        const {speeds,angle,final,fault,ok}=run(torques);
        const turns=Math.trunc(abs(angle)/(2*PI));
        const note="各拍の終わりの角速度は "+speeds.slice(1).join(" / ")+" rad/s、総回転角は "+fmt(angle)+" rad。"+
          (turns?(angle>0?"正方向に少なくとも ":"逆方向に少なくとも ")+turns+" 回転。":"");
        return [ok,note+(ok?"印の位置で版が止まりました。":fault>0?"第 "+fault+(speeds[fault]<0?" 拍で初めて逆転しました。この拍の開始時にどれだけの角運動量が残っていましたか。":" 拍で初めて速度を超えました。どの拍で加速を抑えるか、早めに減速できますか。"):
          final?"まだ回っています。まずトルクと時間の積の 4 拍分の合計を調整してください。":angle<target?"回転角が足りません。トルクの合計を保ち、正のトルクを 1 拍早めてください。":"回りすぎました。トルクの合計を保ち、負のトルクを 1 拍早めてください。")];
      },
      motion:{ms:3600,labels:["初めの回転速度","最初の 2 拍を比較","印の位置を確認"]},
      draw({P,C,R,L,W,dim,ink,bg,steel,mint,gold,blue,red},torques,tested,phase=1){
        const point=(a,r)=>[100+r*cos(a),94-r*sin(a)];
        const {ok,speeds}=run(torques);
        C(100,94,72,steel,dim,3);C(100,94,51,bg,dim);
        for(let j=0;j<=12;j++)L(...point(.5*j,61),...point(.5*j,71),ink,1.5);
        P([point(target-.1,82),point(target+.1,82),point(target,67)],gold,2,gold,true);
        const time=tested?4*phase:0;
        // Each torque is constant for one beat. Integrate the partial
        // beat as well so reversing within a beat is visible.
        const direction=torques.reduce((s,z,i)=>{
          const t=min(1,max(0,time-i));
          return s+speeds[i]*t+z*t*t/(2*inertia);
        },0),c=tested&&phase===1?(ok?mint:red):blue;
        // Unwrapped signed displacement. A return stroke erases the
        // sector it traverses; never accumulate the absolute distance.
        for(let j=0;j*2*PI<abs(direction);j++){
          const span=Math.sign(direction)*min(2*PI,abs(direction)-j*2*PI);
          const r=45-8*j,N=max(2,Math.ceil(abs(span)*8));
          P(range(N+1).map(k=>point(span*k/N,r)),span<0?red:mint,4);
        }
        L(100,94,...point(direction,57),c,5);C(...point(direction,57),7,c,ink);
        C(100,94,12,bg,dim);C(100,94,5,dim);
        W(100,183,(tested?Number(direction.toFixed(2))+" rad → ":"")+target+" rad",gold,18);
        for(const j of choices)L(205,Y(j),447,Y(j),j===0?ink:steel,1.8);
        for(const [i,t] of torques.entries()){
          const x=X(i),y=Y(t),c=t>0?blue:t<0?gold:dim;
          const active=tested&&time>=i&&time<i+1;
          const w=speeds[i]+t*min(1,max(0,time-i))/inertia,rounded=Number(w.toFixed(2));
          const error=tested&&time>i&&(min(speeds[i],w)<0||max(speeds[i],w)>limit);
          const reading=w<0&&!rounded?"<0":w>limit&&rounded===limit?">"+limit:rounded;
          if(active)R(x-26,34,52,138,bg,c,7);
          const compact=error&&String(reading).length>3;
          W(error?x-6:x,19,tested&&time>=i?reading:"#"+(i+1),tested&&time>=i?(w<0||w>limit?red:mint):ink,compact?16:18);
          if(error)for(const d of [-1,1])L(x+19,19-4*d,x+27,19+4*d,red,2.5);
          if(t)R(x-17,min(y,103),34,abs(y-103),steel,c,4);
          R(x-20,y-12,40,24,bg,c,5);W(x,y,t,c,19);
        }
        W(333,184,tested?"ω (rad/s)  ·  τ (N·m)":"τ (N·m)",dim,19);
      }
    };
  });

  kit.field("uniform-accel","2 回光る同じゲート",v=>{
    const [decel,a,b]=[[2,1,5],[2,2,6],[4,1,3]][v];
    const crossings=(u,d)=>{
      const speed2=u*u-2*decel*d,turn=u*u/(2*decel);
      if(speed2<=0)return {turn,ok:false};
      const first=(u-sqrt(speed2))/decel,last=(u+sqrt(speed2))/decel;
      return {first,last,turn,ok:close(first,a)&&close(last,b)};
    };
    const gate=d=>141+16*d,launcher=u=>117-9*u;
    return {
      prompt:"台車が 0 m から右へ出発します。加速度は一定で −"+decel+" m/s² です。初速と光ゲートの位置を調整し、ちょうど "+a+" 秒後と "+b+" 秒後に同じ光ゲートを通過させてください。",
      hint:"同じ点を通る 2 回の速度は大きさが等しく逆向きです。折り返す時刻を見つけ、初速度と加速度から光ゲートの位置を求めます。",
      why:"折り返す時刻は 2 回の通過時刻の中間です。ゲートだけを折り返し地点に近づけると、2 回の発光の間隔と中間の時刻はどう変わりますか。",
      axes:[{label:"初速（m/s）",choices:range(5,4),start:1},{label:"光ゲートの位置（m）",choices:range(18,1),rail:true,start:8}],
      action:"同期撮影",gesture:"ばねを左に引いて初速を決め、右のレールでゲートを動かします。2 台のカメラで行きと帰りを記録します。",
      aim(x,y,values,grab){
        return from(grab,x,y)[0]<133?[0,tick((launcher(4)-x)/9,4)]:[1,tick((x-gate(1))/16,17)];
      },
      judge([u,d]){
        const {turn,first,last,ok}=crossings(u,d);
        if(first==null)return [false,"最大 "+fmt(turn)+" m。"+(close(d,turn)?"ゲート内で折り返すので接触は 1 回だけです。ゲートを手前に動かしてください。":"ゲートに届きません。左に動かすか、初速を上げてください。")];
        return [ok,"行きは "+fmt(first)+" 秒、帰りは "+fmt(last)+" s。"+
          (ok?"2 回とも台車を撮影できました。":!close(first+last,a+b)?"2 回の通過時刻の中間がずれています。速度がゼロになる時刻を初速で調整してください。":
          last-first>b-a?"折り返す時刻は正しいですが、間隔が長すぎます。光ゲートを右に動かしてください。":"折り返す時刻は正しいですが、間隔が短すぎます。光ゲートを左に動かしてください。")];
      },
      motion:{ms:3500,labels:["出発を撮る","速度がゼロになる","帰りの光電ゲート"]},
      draw({C,L,S,R,W,A,bg,mint,gold,blue,dim,steel,red,ink},[u,d],tested,phase=1){
        const {turn,first,last,ok}=crossings(u,d),h=gate(d),x=launcher(u);
        R(14,104,445,10,steel,dim);
        for(let j=0;j<=18;j++)L(gate(j),114,gate(j),j%3?120:126,dim,1.6);
        for(let j=0;j<=18;j+=6)W(gate(j),140,j,ink,19);
        const elapsed=tested?2*u*phase/decel:0;
        const front=gate(u*elapsed-decel*elapsed*elapsed/2);
        if(!tested){
          R(108,73,32,22,steel,blue);
          for(const r of [115,133])C(r,99,5,dim,ink,1);
        }
        R(15,67,7,36,steel,dim);
        S(22,84,x-5,84,4,8,gold);L(x,84,108,84,dim,5);R(x-6,65,12,38,gold);
        W(69,40,u+" m/s",gold,19);W(h,22,d+" m",blue,19);
        R(h-10,42,20,62,steel,blue,6);L(h,51,h,99,blue,3);
        if(tested){
          const far=min(455,gate(turn));
          A(141,57,phase<.5?front:far,57,gold,2.6);
          if(phase>.5)A(far,79,front,79,blue,2.6);
          R(front-32,73,32,22,steel,blue);C(front-25,99,5,dim,ink);C(front-7,99,5,dim,ink);
          L(front,67,front,101,ink,2);
          if(first!=null){
            if(first<=elapsed)C(h,57,6,ok?mint:red,ink);
            if(last<=elapsed)C(h,79,6,ok?mint:red,ink);
          }else if(close(d,turn)&&phase>=.5)C(h,65,5,gold,ink);
        }
        for(const [i,t] of [first,last].entries()){
          const q=139+194*i;
          R(q-85,157,170,32,bg,dim,6);
          const recorded=tested&&(t==null?phase>=.5:t<=elapsed);
          W(q,173,(i?"← ":"→ ")+(recorded?(t==null?"—":fmt(t)+" s"):"? s"),recorded?(ok?mint:red):ink,19);
        }
      }
    };
  });

  kit.field("incline-applied-force","斜面の感圧紙",v=>{
    const [weight,mu,target]=[[20,.15,16],[30,.1,20],[40,.2,28]][v];
    const forces=(x,y)=>{
      // Unit tangent (4/5,3/5), outward normal (−3/5,4/5).
      const normal=(4*(weight-y)+3*x)/5,friction=(3*(weight-y)-4*x)/5;
      const safe=abs(friction)<=mu*normal;
      return {normal,friction,safe,ok:safe&&normal===target};
    };
    const cx=167,cy=106;
    return {
      prompt:"斜面は右に水平距離 4 m ごとに 3 m 上がり、μₛ＝"+mu+" です。重さ "+weight+" N の箱の中心に右向きの押す力と上向きの引く力が働きます。箱を静止させてください。感圧紙で測る垂直抗力の目標は "+target+" N。",
      hint:"垂直抗力は斜面に垂直な成分で決まります。右に押すと増え、上に引くと減ります。必要な静止摩擦力が μₛN を超えないかも確認してください。",
      why:"押す力には斜面に沿う成分と斜面を押す成分があります。同じ大きさの上り成分を斜面に沿う引く力で作ると、感圧紙は今より明るくなりますか、暗くなりますか。",
      axes:[{label:"水平方向に押す力（N）",choices:range(11,4,2),rail:true,start:3},
        {label:"上に引く力（N）",choices:range(10,2,2),rail:true,start:3}],
      action:"現像する",gesture:"青い点は右へ、金色の点は上へ動かします。白い帯は箱の底の感圧紙で、右に力が表示されます。",
      aim(x,y,values,grab){
        const [u,h]=from(grab,x,y);
        if(u>297||u<130||h>128)return null;
        return u-cx>cy-h?[0,tick((x-cx-16)/8,10)]:[1,tick((cy-y-8)/8,9)];
      },
      judge([x,y]){
        const {normal,friction,safe,ok}=forces(x,y);
        return [ok,"垂直抗力は "+normal+" N、静止に必要な摩擦力は "+abs(friction)+" N、上限は "+fmt(mu*normal)+" N。"+
          (ok?"力がつり合い、押し付ける力も条件を満たしました。":!safe?(friction>0?"箱が滑り落ちます。右向きの力を増やし、垂直抗力の変化を観察してください。":"箱が上に滑ります。上に引く力を減らし、摩擦力の限界を確認してください。"):
          normal>target?"押し付けすぎです。引く力を増やすか、押す力を減らしてください。":"押し付ける力が不足しています。引く力を減らすか、押す力を増やしてください。")];
      },
      motion:{ms:2650,labels:["2 つの外力を確認","法線方向の力を確認","必要な摩擦力を比較"]},
      draw({P,A,L,R,C,W,blue,gold,mint,red,dim,bg,steel,ink},[x,y],tested,phase=1){
        const {normal,friction,safe}=forces(x,y);
        const point=(d,h)=>[cx+.8*d-.6*h,cy-.6*d-.8*h];
        P([[108,184],[289,48.25],[289,184]],dim,2,steel,true);
        P([point(-34,-25),point(34,-25),point(34,25),point(-34,25)],dim,2,bg,true);
        L(...point(-35,-27),...point(35,-27),tested&&phase>=.5?(normal===target?mint:red):ink,4);
        C(cx,cy,5,ink);
        A(cx,cy,cx+x*4,cy,blue);C(cx+x*4,cy,6,blue,ink);
        A(cx,cy,cx,cy-y*4,gold);C(cx,cy-y*4,6,gold,ink);
        W(87,32,y+" N",gold,19);W(55,113,x+" N",blue,19);
        for(const [i,name,n,c] of [[0,"F⊥",normal,normal===target],[1,"|f|",abs(friction),safe]]){
          const h=25+86*i;
          R(308,h-9,152,78,bg,dim,7);
          W(384,h+9,name,dim,19);
          const ready=tested&&phase>=(i?1:.5);
          W(384,h+41,ready?fmt(n)+" N":"? N",ready?(c?mint:red):ink,21);
        }
        if(tested){
          const n=1.55*normal*min(1,2*phase)-26;
          A(...point(0,-26),...point(0,n),mint,2.5);
          if(phase>=.5){
            const d=1.55*friction*(2*phase-1);
            for(const p of [-1,1])L(...point(p*1.55*mu*normal,n-5),...point(p*1.55*mu*normal,n+5),ink,2);
            if(d)A(...point(0,n),...point(d,n),safe?mint:red,3);
            const shown=friction*(2*phase-1);
            L(323,178,445,178,steel,2);
            for(const sign of [-1,1]){
              const t=384+3*mu*normal*sign;
              L(t,171,t,184,mint,2);
            }
            L(384,178,384+3*shown,178,safe?mint:red,4);C(384+3*shown,178,4,ink);
            L(...point(0,-26),...point(d,n),dim,1.4,"3 4");
          }
        }
      }
    };
  });

  kit.field("conveyor-friction","3 段のベルトコンベヤー",v=>{
    const [entry,exit]=[[0,6],[7,1],[2,9]][v],coated=v===2;
    const heat=(a,b)=>{
      // A 2 kg package dissipates (Δv)² joules per synchronization.
      // Drum radii are entered in cm. Surface speed is ωr.
      const speeds=[entry,a/10,b/10,exit],q=speeds.slice(1).map((x,i)=>(x-speeds[i])**2);
      const total=q[0]+q[1]+q[2],safe=!coated||q[0]<=1;
      // Equal differences minimize the sum of squares. For the coated
      // box the first difference saturates at 1, leaving 6 to split.
      const least=coated?1+(exit-entry-1)**2/2:(exit-entry)**2/3;
      return {q,total,safe,ok:safe&&close(total,least)};
    };
    return {
      prompt:"2 kg の箱が "+entry+" m/s で右向きの 3 段のベルトに入り、各段で同じ速さになるまで滑ります。初めの 2 輪の角速度はどちらも 10 rad/s、最後の段の速さは "+exit+" m/s。"+(coated?"最初の段の発熱は 1 J までです。":"")+"合計の発熱量を最小にしてください。",
      hint:"速さがそろうまでの摩擦熱は、質量の半分と速度差の 2 乗の積です。各段の速度差の和は一定です。最大の差の一部を最小の段に回すとどうなりますか。",
      why:"2 乗すると大きな速度差の影響が強まります。他の制約がなければ、速度変化を 3 等分すると発熱が最小になります。もう 1 段追加すると合計の熱量は元の何倍になりますか。",
      axes:[{label:"第 1 輪の半径（cm）",choices:range(9,10,10),start:0,rail:true},
        {label:"第 2 輪の半径（cm）",choices:range(9,10,10),start:4,rail:true}],
      action:"箱を送る",gesture:"前二つの輪の縁を引こう。ベルトに接したまま指先を通る円になります。隣どうしの速度差を見て、各区間の発熱を比べよう。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),i=u<170?0:1,c=99+142*i;
        const r=.4*(g?.values||z)[i];
        if(w<56||abs(hypot(u-c,w-59-r)-r)>24)return null;
        if(hypot(x-u,y-w)<3)return [i,r/4-1];
        if(y<63)return [i,0];
        // The top tangent is fixed: (x-c)² + (y-59-r)² = r².
        const h=y-59,rad=((x-c)**2+h*h)/(2*h);
        return [i,tick(rad/4-1,8)];
      },
      judge([a,b]){
        const {q,total,safe,ok}=heat(a,b);
        return [ok,"3 段の発熱量は "+q.join(" / ")+" J、合計は "+total+" J。"+
          (ok?"発熱を最小にする速度配分です。":!safe?"最初の段が塗装には熱すぎます。第 1 段のベルトの速さを箱の進入速度に近づけてください。":
          coated?"最初の段の熱量の上限から許される速度差を求め、残りをどう 2 段に振り分けるか考えてください。":"最も熱い段に注目し、隣の段との間で速度変化の大きさを近づけてください。")];
      },
      motion:{ms:3600,mid:0.6666666666666666,labels:["第 1 区間に入る","第 2 区間で同速に","3 区間の摩擦熱を比較"]},
      draw({C,P,L,A,W,R,steel,ink,gold,blue,mint,red,dim,bg},[a,b],tested,phase=1){
        const {q,safe,ok}=heat(a,b);
        const speeds=[entry,a/10,b/10,exit],step=j=>min(1,max(0,3*phase-j));
        // Each synchronization gets one replay segment. During that
        // segment speed changes linearly, but displacement and heat do not.
        // Equal synchronization distances. The same 10 rad/s drive turns
        // every drum, with the slower stages taking longer in physical time.
        let travel=0,rotation=0;
        if(tested)for(let j=0;j<3;j++){
          const t=step(j),u=speeds[j],w=speeds[j+1];
          travel+=136*t*(2*u+(w-u)*t)/(u+w);
          rotation+=16*t/(u+w);
        }
        R(16,48,448,8,steel,dim);R(22+travel,33,32,14,bg,gold,2);
        if(entry)A(14,19,58,19,dim,2);else C(38,19,3,gold);
        for(const [j,speed,c] of [[0,a/10,blue],[1,b/10,gold],[2,exit,dim]]){
          const x=99+142*j,r=4*speed,cy=59+r;
          W(x,19,speed+" m/s",c,19);
          L(x-61,54,x+61,54,c,4);
          C(x,cy,r,steel,c,2.5);
          for(let k=0;k<6;k++){
            const a=k*PI/3+rotation;
            L(x,cy,x+.83*r*cos(a),cy+.83*r*sin(a),k?c:ink,k?1.5:2.4);
          }
          C(x,cy,2,bg);
          if(tested)C(x+.8*r*cos(rotation),cy+.8*r*sin(rotation),2.4,ink);
          if(j<2){
            if(!tested){
              for(let n=1;n<=9;n++)C(x+3.2*n,59+6.4*n,1.65,ink);
              C(x+.8*r,cy+.6*r,5,c,ink);
            }
            C(x,cy+r,5,c,ink);
          }
          if(!tested){
            const u=59+8*speeds[j],v=59+8*speed;
            L(x-71,u,x-53,u,dim,2);L(x-53,u,x-53,v,c,3);L(x-53,v,x-44,v,c,2);
            if(!j)C(x-71,u,3,ink);
            if(j<2)L(x+42,v,x+71,v,c,1.8,true);
          }
          if(tested){
            const f=step(j),Q=q[j]*f*(2-f);
            const color=f<1?c:ok?mint:!safe&&!j?red:c;
            W(x,175,fmt(Q)+" J",color,19);
            R(x-53,146,106,9,steel,dim,3);
            if(Q>0)R(x-53,146,106*Q/max(9,...q),9,color,"none",3);
          }else W(x,165,j===2?"III":(j?b:a)+" cm",c,19);
        }
      }
    };
  });

  kit.field("collision2d","消えた衝突のコマ",v=>{
    const [a,b,up]=[[[8,7],[8,1],false],[[10,6],[7,2],false],[[3,8],[9,8],true]][v];
    const reconstruct=(x,y)=>{
      // One second after impact, for unit masses and 1 m cells.
      const px=a[0]+b[0]-2*x,py=a[1]+b[1]-2*y;
      const gain=-((a[0]-x)*(b[0]-x)+(a[1]-y)*(b[1]-y));
      const cross=up?px:py,ahead=up?py:px;
      return {px,py,gain,cross,ahead,ok:cross===0&&ahead>0&&gain===0};
    };
    const pt=(x,y)=>[47+19*x,172-19*y];
    return {
      prompt:"滑らかな水平面で、質量が各 1 kg の球を使い、直径は無視します。一方の球が図の"+(up?"上":"右")+"向きに進んで静止球に弾性衝突しました。写真は衝突の 1 秒後で、1 マスは 1 m です。右と上を正として衝突点を求めてください。",
      hint:"予想した衝突点から 2 球に引いた矢印が衝突後の速度ベクトルです。全運動量が元の向きかを確認し、次に運動エネルギーを確認します。",
      why:"衝突前の速度は衝突後の 2 つの速度のベクトル和です。長さの 2 乗もそれぞれの 2 乗の和なので、矢印は直交します。質量が違っても必ず直角になりますか。",
      axes:[{label:"衝突点 x（m）",choices:range(9,1),start:2,rail:true},
        {label:"衝突点 y（m）",choices:range(7,1),start:1,rail:true}],
      action:"1 秒巻き戻す",gesture:"片方の球から軌跡を引き戻し、白い十字で二つの道筋を交わらせよう。十字も動かせます。逆再生後に十字と破線の円を比べよう。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),O=g?.values||z;
        const near=([a,b])=>hypot(47+19*a-u,172-19*b-w)<=20;
        if(!near(a)&&!near(b)&&!near(O))return null;
        if(hypot(x-u,y-w)<5&&!near(O))return [[0,O[0]-1],[1,O[1]-1]];
        return [[0,tick((x-47)/19-1,8)],[1,tick((172-y)/19-1,6)]];
      },
      judge([x,y]){
        const {px,py,gain,cross,ahead,ok}=reconstruct(x,y);
        return [ok,"逆算した全運動量は ("+px+", "+py+") kg·m/s、衝突後の運動エネルギーから衝突前の値を引くと "+gain+" J。"+
          (ok?"方向が正しく、運動エネルギーも保存されています。":cross?"全運動量に横向きの成分があります。2 球の横方向の変位が打ち消し合う位置に十字を動かしてください。":
          ahead<=0?"全運動量は入射した球の進行方向を向きます。十字が 2 球より前方にないか確認してください。":"運動量の向きは合っています。運動エネルギーが保存されるには、速度の矢印が何度の角をなす必要がありますか。")];
      },
      motion:{ms:2900,labels:["衝突後の写真を読む","両球を半秒前に戻す","接点と運動量を確認"]},
      draw({W,A,C,L,R,dim,bg,ink,steel,mint,gold,red,blue},[x,y],tested,phase=1){
        const {px,py,ok}=reconstruct(x,y),O=pt(x,y);
        for(let j=0;j<=8;j++)L(47,172-19*j,237,172-19*j,steel,1.5);
        for(let j=0;j<=10;j++)L(47+19*j,20,47+19*j,172,steel,1.5);
        W(28,172,"0",dim,19);W(28,20,"8",dim,19);W(255,172,"10",dim,19);
        const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,Rp=hypot(a[0]-mx,a[1]-my);
        L(...pt(...a),...pt(...b),dim,1.5,true);
        C(...pt(mx,my),3.7,bg,ink,1.3);
        if(tested&&phase>=.85){
          // An elastic impact of equal masses puts the origin of the two
          // velocity vectors on the circle with the endpoints as diameter.
          const arc=i=>pt(mx+Rp*cos(i*PI/45),my+Rp*sin(i*PI/45));
          const inside=([x,y])=>x>=45&&x<=239&&y>=18&&y<=174;
          for(let i=0;i<90;i+=2){
            const p=arc(i),q=arc(i+1);
            if(inside(p)&&inside(q))L(...p,...q,mint,1.8);
          }
        }
        for(const [point,c] of [[a,blue],[b,gold]]){
          if(tested){
            const p=pt(point[0]+(x-point[0])*phase,point[1]+(y-point[1])*phase);
            A(...p,...pt(...point),c,2.5);
            C(...pt(...point),6,bg,c,2);
            if(phase<1)C(...p,6,c,ink,1.5);
          }else{
            L(...O,...pt(...point),c,2,true);
            C(...pt(...point),7,c,ink,1.5);
          }
        }
        if(tested){
          const center=pt(x+px*(1-phase)/2,y+py*(1-phase)/2);
          L(...O,...pt(x+px/2,y+py/2),dim,1.5,"3 4");
          C(...center,4,ink,bg,1);
        }
        C(...O,10,"none",tested&&phase===1?(ok?mint:red):ink,2);
        L(O[0]-13,O[1],O[0]+13,O[1],ink);L(O[0],O[1]-13,O[0],O[1]+13,ink);
        R(285,15,175,168,bg,dim,8);
        W(372,39,"("+a.join(", ")+")",blue,19);W(372,65,"("+b.join(", ")+")",gold,19);
        const r=39/max(1,hypot(px,py));
        L(308,125,437,125,dim,1.2,true);L(372,82,372,170,dim,1.2,true);
        if(tested&&phase===1)A(372,125,372+r*px,125-r*py,ok?mint:red);
        else A(372,125,372+(up?0:49),125-(up?39:0),ink,2.5);
        C(372,125,4,ink);
      }
    };
  });

  kit.field("ballistic-pendulum","第 1 振り子を通り抜ける球",v=>{
    const [u,v2,m,n]=[[15,5,100,80],[15,10,100,80],[15,9,80,100]][v];
    const left=20*(u-v2)/m,right=20*v2/(n+20);
    const heights=range(17,0,1.25);
    // Replay each swing separately. sin(theta/2) = k sin(z) gives
    // a smooth time integral even at the turn; no small-angle model.
    const swings=[left,right].map(speed=>{
      const h=5*speed*speed,k2=h/50,times=[0];
      for(let i=0;i<64;i++)times.push(times[i]+1/sqrt(1-k2*sin(PI*(i+.5)/128)**2));
      return f=>{
        if(f<=0||f>=1)return f<=0?0:h;
        const t=times[64]*f,j=max(1,times.findIndex(v=>v>=t));
        const u=(t-times[j-1])/(times[j]-times[j-1]);
        return h*sin(PI*(j-1+u)/128)**2;
      };
    });
    const momentum=(i,h)=>(i?n+20:m)*sqrt(h/5);
    const match=(h,w)=>close(h,5*w*w);
    const point=(i,h)=>{
      const height=5*h;
      return [74+i*219+sqrt(height*(250-height)),154-height];
    };
    return {
      prompt:"20 g の球が "+u+" m/s で水平に進み、静止した "+m+" g の振り子を通り抜け、"+v2+" m/s で静止した "+n+" g の振り子にくっつきます。振り子の抵抗は無視し、g＝10 m/s² とします。それぞれが何 cm 上がるか示してください。",
      hint:"第 1 振り子は球が失った運動量だけを受け取ります。第 2 振り子は残りの運動量を受け取り、球の質量も加わります。まず揺れ始めの速さをそれぞれ求めます。",
      why:"短い衝突では水平方向の運動量保存を、最下点を離れてからは力学的エネルギー保存を使います。球が通り抜けるときの速さだけをどう変えると、両方が同じ高さまで上がりますか。",
      axes:[{label:"第 1 振り子の上昇量（cm）",choices:heights,rail:true,start:5},
        {label:"第 2 振り子の上昇量（cm）",choices:heights,rail:true,start:11}],
      action:"球を放す",gesture:"弧に沿って振り子を引くか、上の水平運動量の目盛りを調整しよう。最初の振り子が受け取る量と次に残る量を比べます。高さは破線から測ります。",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y),j=a>258?1:0,base=112+219*j;
        if(a>=base-10&&a<base+134&&b>17&&b<47){
          // After the second impact the projectile stays in the bob.
          const p=max(0,2*(x-base)),speed=p/(j?n+20:m);
          return [j,tick(4*speed*speed,16)];
        }
        if(abs(hypot(a-74-219*j,b-29)-125)>24||a<50+219*j||b<46)return null;
        const angle=atan2(max(0,x-74-219*j),max(0,y-29));
        return [j,tick((1-cos(angle))*20,16)];
      },
      judge([a,b]){
        const one=match(a,left),two=match(b,right);
        return [one&&two,"最下点を離れるときの 2 つの速さは "+fmt(left)+"、"+fmt(right)+" m/s。"+
          (one&&two?"どちらの最高点も合っています。":!one?"第 1 振り子には通過前後の運動量の差を使います。表示された速さから高さを求めてください。":
           "第 1 振り子は正解です。第 2 振り子は球を含めた質量で揺れ始めます。")];
      },
      motion:{ms:3600,labels:["球が第 1 振り子を貫通","最初の上昇を記録","埋まった後の高さを比較"]},
      draw({C,L,P,R,W,A,mint,red,blue,gold,ink,dim,steel,bg},[a,b],tested,phase=1){
        L(24,154,455,154,dim,1.5,true);
        for(const [j,h,c,w] of [[0,a,blue,left],[1,b,gold,right]]){
          const x=74+219*j,loc=point(j,h);
          R(x-29,17,58,12,steel,dim,3);
          P(heights.map(t=>point(j,t)),dim,1.5);
          for(let i=0;i<=16;i+=4)C(...point(j,heights[i]),3,ink);
          const p=momentum(j,h),base=112+219*j;
          L(base,31,base+120,31,steel,5);
          for(let k=0;k<5;k++)L(base+30*k,27,base+30*k,36,dim,1.5);
          L(base,31,base+p/2,31,c,3);C(base+p/2,31,5,c,ink,1.5);
          W(base+62,14,(p/1000).toFixed(3)+" N·s",c,19);
          const f=phase*2-j,pos=tested?point(j,swings[j](f)):loc;
          if(tested){
            L(x,29,...loc,c,1.5,"4 4");C(...loc,9,"none",c,2);
          }
          L(x,29,...pos,c,3);C(x,29,5,ink);
          R(pos[0]-13,pos[1]-10,26,20,bg,c,3);
          if(j&&(!tested||f>=0))C(pos[0]-5,pos[1],5,blue);
          if(tested&&f>=1)C(...point(j,5*w*w),6,match(h,w)?mint:red,ink);
          W(x+52,180,h+" cm",c,19);
          W(x-38,73,(j?n:m)+" g",ink,19);
        }
        A(56-3*u,154,56,154,blue,2.5);A(275-3*v2,154,275,154,gold,2.5);
      }
    };
  });

  kit.field("work-energy","磁気レールの牽引力のピーク",v=>{
    const [f,target,where]=[[3,24,4.5],[2,36,5.5],[4,30,4.4]][v];
    const run=(p,F)=>{
      const last=24+3*F-6*f,flip=6-f*(6-p)/F;
      return {last,flip,ok:close(flip,where)&&close(last,target)};
    };
    const X=s=>48+51*s,Y=f=>155-10*f;
    return {
      prompt:"水平なレール上の台車の初めの運動エネルギーは 24 J、一定の抵抗力は "+f+" N です。位置に対する牽引力のグラフは三角形です。頂点を動かし、"+where+" m で加速から減速に切り替えてください。6 m 進んだ時点での運動エネルギーの目標は "+target+" J。",
      hint:"牽引力が作る三角形と抵抗力が作る長方形の面積を比べます。頂点を水平に動かすだけで全仕事は変わりますか。次に合力が正から負に変わる位置を探します。",
      why:"力と位置のグラフの面積が運動エネルギーの変化を決め、線の交点で加速度の向きが変わります。初めの運動エネルギーを 2 倍にすると、この 2 つの交点は移動しますか。",
      axes:[{label:"ピークの位置（m）",choices:range(9,1,.5),rail:true,start:3},{label:"最大牽引力（N）",choices:range(8,5),start:2,rail:true}],
      gesture:"金色の頂点を上下して仕事の総量を変えよう。赤い抵抗線に沿って交点を動かすと、頂点の高さが同じでも加速する区間がどう動くでしょうか。",
      action:"磁気レールを走る",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[p,F]=g?.values||z;
        if(hypot(u-X(p),w-Y(F))<21||u<=42&&abs(w-Y(F))<21)return [1,tick(F-5+(w-y)/10,7)];
        if(abs(w-Y(f))>21||u<38||u>365)return null;
        const left=f*p/F,right=6-f*(6-p)/F;
        // Invert either branch at F(x)=resistance. Sliding the crossing
        // moves the apex without changing the triangle's area.
        if(min(abs(u-X(left)),abs(u-X(right)))>24)return null;
        const q=p+F*(x-u)/(51*f);
        return [0,tick(2*q-2,8)];
      },
      judge([p,F]){
        const {last,flip,ok}=run(p,F);
        return [ok,"出口での運動エネルギーは "+last+" J、位置 "+fmt(flip)+" m から再び減速します。"+
          (ok?"全仕事も減速位置も条件を満たしました。":last!==target?(last<target?"全仕事が小さすぎます。三角形の面積を増やすには、高さと位置のどちらを変えますか。":"牽引力の仕事が大きすぎます。頂点を下げてください。"):
          "全仕事は合っています。高さを保ったまま、下降部分と赤線の交点を移動してください。")];
      },
      motion:{ms:2900,labels:["0 m から仕事を計算","3 m まで積算","終点の運動エネルギー"]},
      draw({C,L,A,P,W,R,mint,ink,dim,blue,gold,red,steel,bg},[p,F],tested,phase=1){
        const {last,flip,ok}=run(p,F),h=Y(F);
        for(let i=0;i<=6;i++){
          L(X(i),26,X(i),155,steel,1.5);W(X(i),178,i,ink,19);
        }
        for(let i=2;i<=12;i+=2)L(48,Y(i),354,Y(i),steel,1);
        P([[48,155],[X(p),h],[354,155]],gold,2.5,steel,true);
        if(tested){
          // Scrub distance along the track, rather than elapsed time.
          const s=6*phase,force=s<=p?F*s/p:F*(6-s)/(6-p),x=X(s);
          const pts=[[48,155]];
          if(s>p)pts.push([X(p),h]);
          pts.push([x,Y(force)],[x,155]);
          P(pts,blue,1,"#224d67",true);
          L(x,22,x,155,blue,2);C(x,Y(force),5,ink);
        }
        L(48,h,X(p),h,gold,1.6,true);L(X(p),h,X(p),155,gold,1.6,true);
        L(48,Y(f),354,Y(f),red,2.5);
        A(48,155,48,14,dim,2);A(48,155,367,155,dim,2);
        if(!tested){
          const entry=f*p/F;
          L(X(entry),Y(f),X(flip),Y(f),mint,3);
          for(const x of [entry,flip])C(X(x),Y(f),6.5,bg,red,2.5);
          for(let i=5;i<=12;i++)L(39,Y(i),48,Y(i),i===F?gold:dim,1.6);
        }
        C(X(p),h,7,gold,ink);
        W(23,h,F,gold,19);
        R(376,23,92,154,bg,dim,8);
        W(422,42,F+" N",gold,19);W(422,70,p+" m",gold,19);W(422,97,f+" N",red,19);
        if(tested){
          const s=6*phase,work=s<=p?F*s*s/(2*p):3*F-F*(6-s)**2/(2*(6-p));
          W(422,124,fmt(24+work-s*f)+" J",phase<1?ink:last===target?mint:red,19);
          if(s>=flip){
            L(X(flip),Y(f),X(flip),155,mint,2);
            C(X(flip),Y(f),6,close(flip,where)?mint:red,ink);
            W(422,153,fmt(flip)+" m",ok?mint:blue,19);
          }
        }else W(422,143,"? J",ink,19);
      }
    };
  });

  kit.field("circular","2 枚の写真から軌道を復元",v=>{
    const [a,b,dx,dy]=[[[6,4],[3,7],0,1],[[5,5],[3,3],-1,0],[[1,5],[7,5],0,-1]][v];
    const assess=(x,y,r)=>{
      const u=hypot(a[0]-x,a[1]-y),w=hypot(b[0]-x,b[1]-y);
      const perpendicular=(a[0]-x)*dx+(a[1]-y)*dy===0&&u>0;
      return {u,w,perpendicular,ok:perpendicular&&close(u,r)&&close(w,r)};
    };
    const X=x=>129+12*(x-4),Y=y=>100-12*(y-4);
    return {
      prompt:"等速円運動で A("+a.join(", ")+")、B("+b.join(", ")+") の 2 点が写っています。青い矢印は A での速度、1 マスは 1 m、右と上が正です。両方の点を通り、速度の向きと合う円の中心と半径を求めてください。",
      hint:"A を通り速度に垂直な直線と、弦 AB の垂直二等分線を引きます。どの点なら接線の向きと 2 点からの距離の条件を同時に満たせますか。",
      why:"瞬間の速度は接線に沿い、中心と結ぶ半径はそれに垂直です。速度の矢印を消して A と B の位置だけが分かっている場合、円軌道は一つに決まりますか。",
      axes:[{label:"中心 x（m）",choices:range(7,1),start:3,rail:true},
        {label:"中心 y（m）",choices:range(7,1),start:3,rail:true},{label:"半径（m）",choices:[1,2,3,4],start:0}],
      action:"写真と照合",gesture:"方眼上で中心を押さえて外側に引くと円が描けます。タップすると中心だけが動きます。",
      aim(x,y,[cx,cy,r],grab){
        const [u,h]=from(grab,x,y);
        if(u>246)return null;
        const i=tick((u-X(1))/12,6),j=tick((Y(1)-h)/12,6);
        const t=hypot(x-X(i+1),y-Y(j+1));
        return [[0,i],[1,j],[2,fresh(grab)?r-1:tick(t/12-1,3)]];
      },
      judge([x,y,r]){
        const {u,w,perpendicular,ok}=assess(x,y,r);
        return [ok,"中心から A、B までの距離はそれぞれ "+fmt(u)+"、"+fmt(w)+" m。"+
          (ok?"2 本の半径が等しく、A での速度も接線に沿っています。":!perpendicular?"まず中心と A を結ぶ線を速度に対して垂直にしてください。":
           !close(u,w)?"速度の向きは合っています。2 点から等距離になるまで、この垂線上で中心を動かしてください。":"中心は正解です。中心を固定し、円周を A に合わせてください。")];
      },
      motion:{ms:3100,labels:["A の速度を読む","速度の垂線を引く","弦の垂直二等分線"]},
      draw({L,A,C,R,W,blue,gold,ink,dim,mint,red,bg,steel},[x,y,r],tested,phase=1){
        const {u,w,ok}=assess(x,y,r),cx=X(x),cy=Y(y);
        R(27,10,204,180,bg,dim,11);
        for(let j=-3;j<=11;j++){
          L(X(j),Y(-3),X(j),Y(11),j===0?dim:steel,1.3);
          L(X(-3),Y(j),X(11),Y(j),j===0?dim:steel,1.3);
        }
        if(tested){
          const trace=(x0,y0,u,v,t,c)=>{
            const reach=(p,z)=>z>0?(11-p)/z:z<0?(-3-p)/z:Infinity;
            const point=s=>{
              const step=s*t*min(reach(x0,s*u),reach(y0,s*v));
              return [X(x0+u*step),Y(y0+v*step)];
            };
            L(...point(-1),...point(1),c,2,"5 3");
          };
          trace(...a,-dy,dx,min(1,2*phase),blue);
          if(phase>=.5){
            L(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),dim,2);
            const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;
            C(X(u),Y(v),4,gold);
            trace(u,v,b[1]-a[1],a[0]-b[0],phase*2-1,gold);
          }
        }
        C(cx,cy,r*12,"none",tested&&phase===1?(ok?mint:red):ink,2.6);
        if(tested&&phase===1)for(const [pt,d] of [[a,u],[b,w]])L(cx,cy,X(pt[0]),Y(pt[1]),close(d,r)?mint:red,2,true);
        C(cx,cy,5,ink);
        const ax=X(a[0]),ay=Y(a[1]);
        A(ax,ay,ax+dx*33,ay-dy*33,blue,3.4);
        C(ax,ay,5,blue,ink,1);C(X(b[0]),Y(b[1]),5,gold,ink,1);
        W(352,39,"A ("+a.join(", ")+")",blue,19);
        W(352,71,"B ("+b.join(", ")+")",gold,19);
        L(269,96,436,96,dim,1.6);
        W(352,124,"O ("+x+", "+y+")",ink,19);
        W(352,158,"r = "+r+" m",ink,19);
      }
    };
  });

  kit.field("banked-curve","二回の走行に合わせるカーブ",v=>{
    const offset=[[0,0],[6,0],[0,6]][v],speeds=[6,12],mu=.2;
    const radii=range(16,12,2),grades=range(21,0,.025);
    const lane=["どちらも内側を走る。","低速車は外側、高速車は内側を走る。","低速車は内側、高速車は外側を走る。"][v];
    const loads=(r,g)=>speeds.map((u,j)=>{
      const k=u*u/(10*(r+offset[j]));
      return (g-k)/(1+g*k); // Positive static friction points up and out.
    });
    const safe=f=>abs(f)<=mu+1e-9;
    const best=radii.find(r=>grades.some(g=>loads(r,g).every(safe)));
    return {
      prompt:"雨天用の円形カーブを設計する。外側の車線は高く、半径も内側より 6 m 大きい。青は 6 m/s、金は 12 m/s で別々に試走する。"+lane+"両車とも μₛ は 0.2、g＝10 m/s²。横断勾配を調整し、どちらも滑らない最小の内側半径を求める。",
      hint:"それぞれの半径で k＝速さの二乗／(半径 × g) を求める。横断勾配 s＝高さの差／水平距離。必要な f/N＝(s−k)／(1＋sk) は外向きが正。両方とも ±0.2 以内にする。",
      why:"勾配を大きくすると高速車に必要な向心力を補えるが、低速車は内側に滑りやすくなる。車線を入れ替えると両車に適した勾配は近づくだろうか。",
      axes:[{label:"内側の半径（m）",choices:radii,rail:true,start:3},{label:"横断勾配 s",choices:grades,rail:true,start:6}],
      action:"順番に試走",gesture:"左図で内側の円弧を引き、右図で道路の外縁を上下に動かす。点は予定の経路を進み、白枠は利用できる摩擦の範囲を示す。右が上り。",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<200)return [0,tick((hypot(x-22,y-174)/3.05-12)/2,15)];
        return [1,tick((134-y)/5.5,20)];
      },
      judge([r,s]){
        const fs=loads(r,s),ok=fs.every(safe);
        const signed=fs.map(n=>(n>1e-8?"+":"")+fmt(abs(n)<1e-8?0:n)).join("、");
        return [ok&&r===best,"青、金の順に必要な f/N は "+signed+"。"+
          (ok?(r===best?"どちらも安全。これより小さな半径では共通の勾配がない。":"両方とも通れる。半径を小さくしても両車が使える勾配はあるだろうか。"):
           fs.every(f=>!safe(f))&&fs[0]*fs[1]<0?"両車は逆向きに滑る。円弧を広げてみよう。":
           fs.some(f=>f< -mu)?"負の値が下限を下回り、下り方向の摩擦が足りない。外側を高くしてみよう。":
           "正の値が上限を超え、内側に滑る。外側を下げてみよう。")];
      },
      motion:{ms:3800,labels:["二本の車線を比べる","低速車の試走","高速車の摩擦の向き"]},
      draw({L,A,R,P,C,W,mint,gold,blue,dim,ink,bg,steel,red},[r,s],tested,phase=1){
        const pt=(d,a)=>[22+3.05*d*cos(a),174-3.05*d*sin(a)],fs=loads(r,s);
        const curve=(d,t=PI/2)=>range(33).map(i=>pt(d,t*i/32));
        P([...curve(r),...curve(r+6).reverse()],dim,1.5,steel,true);
        P(curve(r+3),bg,1.5);
        C(22,174,5,ink);L(22,174,...pt(r,0),mint,2.5);
        for(let i=0;i<=15;i++)C(...pt(12+2*i,0),1.7,dim);
        C(...pt(r,0),7,mint,ink);P(curve(r),mint,2.3);
        W(91,16,"R = "+r+" m",mint,19);
        const X=227,H=134-220*s;
        L(195,10,195,190,steel,2);L(X,134,447,134,dim,2,true);
        P([[X,134],[447,H],[447,H+5],[X,139]],ink,1.5,steel,true);
        L(447,H,447,134,mint,2);C(447,H,7,mint,ink);
        W(287,19,"s = "+s,mint,19);
        W(263,49,"f/N",dim,19);
        for(const [i,u]of speeds.entries()){
          const f=fs[i],c=i?gold:blue,dist=r+offset[i],p=tested?min(1,max(0,2*phase-i)):0;
          // The 1.25-second design paths are tested separately.
          const active=tested?(i?phase>.5:phase<=.5):true;
          const theta=.29+1.25*p*u/dist;
          if(active){
            if(tested&&p>0)P(range(21).map(j=>pt(dist,.29+(theta-.29)*j/20)),c,4);
            const h=!tested&&offset[0]===offset[1] ? .29+i*.75 : theta;
            C(...pt(dist,h),7,c,bg,2);
          }
          const z=260+i*134,y=134-(z-X)*s,scale=1/sqrt(1+s*s);
          const car=(a,b)=>[z+(a-s*b)*scale,y-(a*s+b)*scale];
          for(const d of [-13,13])C(...car(d,5),5,bg,c,1.8);
          P([car(-20,9),car(-11,20),car(12,20),car(20,9)],ink,1.4,c,true);
          const x=263+134*i;
          L(x-55,155,x+55,155,steel,4);
          R(x-55/6,148,55/3,14,bg,ink,2);
          if(tested&&p>0){
            const strength=55*f*p/1.2,k=p===1&&!safe(f)?red:c;
            C(x+strength,155,5,k,bg,1.5);
            if(abs(f)>.015)A(...car(22*Math.sign(f),5),...car((22+20*p)*Math.sign(f),5),k,2.5);
          }
          W(x,183,p===1?(f>1e-8?"+":"")+Number(f.toFixed(4)):u+" m/s",p===1&&!safe(f)?red:c,19);
        }
      }
    };
  });
})(window.ProbeLab);
