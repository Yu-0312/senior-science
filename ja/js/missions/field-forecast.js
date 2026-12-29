/* Additional fieldwork for the 30 lessons that already have a prediction
   problem. No sample readings or assumptions from those tasks are required. */
(function(kit){
  "use strict";
  const {abs,min,max,round,cos,sin,PI,hypot,atan2,sqrt}=Math;
  const seq=(n,first=0,step=1)=>Array.from({length:n},(_,i)=>+(first+i*step).toFixed(6));
  const clamp=(n,top)=>min(top,max(0,round(n)));
  const fmt=kit.format;
  const turn=t=>t*PI/180;
  const eq=(a,b)=>abs(a-b)<1e-7;
  function nearest(choices,value){
    let point=0;
    choices.forEach((x,k)=>{if(abs(value-x)<abs(value-choices[point]))point=k;});
    return point;
  }
  // Speeds in this tank fit Stokes drag with buoyancy. The reference
  // sphere calibrates the ratio without assuming a value for viscosity.
  kit.field("terminal-velocity","沈降管で球を分ける",v=>{
    const [r,t,lo,hi,bar]=[[2,8,6,10,20],[1,12,10,17,51],[3,6,3,9,12]][v];
    const radii=[1,2,3,4], size=x=>12+7*x;
    const travel=a=>t*(a/r)**2;
    const inside=a=>travel(a)>=lo&&travel(a)<=hi;
    const column=i=>i?350:128;
    const ref=["Ⅰ","Ⅱ"];
    return {
      prompt:"粘性のある液体を沈む同じ材質の球は、どちらも終端速度に達しています。抵抗は半径と速さの積に比例します。半径 "+r+" mm の球は毎分 "+t+" mm 沈みます。1分後に左の球が深さ "+lo+"～"+hi+" mm の緑の窓に収まり、右の球が窓を通過しても深さ "+bar+" mm 以内になるようにしてください。",
      gesture:"左右の円の中心から外へドラッグして球の半径を調整し、1分後の深さを読みます。",
      hint:"浮力を差し引いた下向きの力は体積に比例します。半径を2倍にすると、この力と同じ速さでの抵抗はそれぞれ何倍になりますか。",
      why:"終端速度では浮力を引いた重力と抵抗がつり合います。半径が2倍なら体積は8倍、同じ速さでの抵抗は2倍なので終端速度は4倍です。液体の粘性が高くなると窓を通過した球はどうなりますか。",
      axes:ref.map((s,i)=>({label:s+" r (mm)",choices:radii,start:i?0:3})),
      action:"1分間沈める",
      aim(x,y,vals,g){
        const axis=g.x<240?0:1,cx=column(axis);
        return [axis,clamp((hypot(x-cx,y-60)-19)/7,3)];
      },
      judge([a,b]){
        const ok=inside(a)&&travel(b)>hi&&travel(b)<=bar;
        return [ok,"Ⅰ ↓ "+fmt(travel(a))+" mm · Ⅱ ↓ "+fmt(travel(b))+" mm。"+(ok?"2つの球を分けられました。":!inside(a)?(travel(a)<lo?"左の球はまだ窓の上です。":"左の球が窓を通り過ぎました。"):travel(b)>bar?"右の球が深く沈みすぎました。":"右の球はまだ下端を越えていません。")];
      },
      motion:{ms:3200,labels:["ゼロにそろえる","30秒経過","2球の深さを読む"]},
      draw({L,C,A,W,R,blue,gold,mint,bg,ink,dim,steel},q,tested,t=1){
        const scale=58/hi;
        for(const i of [0,1]){
          const x=column(i),r0=q[i],color=i?gold:blue;
          for(const r1 of radii)C(x,60,size(r1),"none",steel,1);
          C(x,60,size(r0),color,ink);
          W(x,60,r0,bg,18);W(x-85,60,ref[i],color,19);
          A(x+72,38,x+72,80,color,2);
          const b=113+hi*scale;
          R(x-84,113+lo*scale,168,(hi-lo)*scale,"#16423e",mint,0);
          L(x-84,113,x+84,113,dim,1);
          if(tested){
            const d=travel(r0)*t;
            if(d*scale<=67)C(x,113+d*scale,6,color,bg);
            else A(x,152,x,185,color);
            W(x+50,134,fmt(d),ink,17);
          }else{
            W(x,129,"?",dim,20);
          }
          L(x-84,113,x-84,b+12,dim,2);L(x+84,113,x+84,b+12,dim,2);
        }
        W(240,113+lo*scale,lo,mint,17);W(240,171,hi,mint,17);
      }
    };
  });

  kit.field("newton3","2隻の船の航空写真を復元",v=>{
    const [m,n,gap,drift]=[[2,4,110,0],[5,3,100,-10],[3,1,100,20]][v];
    const shift=drift>0?"右へ "+drift+" cm/s":drift<0?"左へ "+(-drift)+" cm/s":"静止";
    const c=(-10*m+10*n)/(m+n),x=a=>240+a*2.16;
    return {
      prompt:"水の抵抗を無視し、2隻の模型船がばねで押し合います。初めはともに"+shift+"、中心は −10、+10 cm です。左船は "+m+" kg、右船は "+n+" kg。1秒後の間隔は "+gap+" cm で左右の順は同じです。その時の位置に船を戻してください。",
      gesture:"上段が出発地点。下段の船を左右に動かし、中心を目盛りに合わせます。",
      hint:"船とばねを1つの系とすると、押し合って全運動量は変わりますか。初速度で動く物差しの上で間隔の増加分を分けてみてください。",
      why:"互いに及ぼす力はどの瞬間も同じ大きさで逆向きです。力積も互いに逆で、重心の速度は変わりません。質量が違うと重心から見てどちらの船が遠くに移動しますか。",
      axes:[{label:"A (cm)",choices:seq(9,-90,10),start:7,rail:true},{label:"B (cm)",choices:seq(9,10,10),start:1,rail:true}],
      action:"航跡を重ねる",
      aim(x,y,q,g){
        if(g.y<88)return null;
        return g.x<240?[0,clamp((x-240)/21.6+9,8)]:[1,clamp((x-240)/21.6-1,8)];
      },
      judge([a,b]){
        const delta=(m*a+n*b)/(m+n)-c-drift;
        return [b-a===gap&&eq(delta,0),"船の間隔 "+(b-a)+" cm。"+(b-a!==gap?"先に2隻の中心の間隔を調整してください。":eq(delta,0)?"重心は初速度のまま移動しています。":"重心のずれは"+(delta>0?"右に ":"左 ")+fmt(abs(delta))+" cm。間隔を保って一緒に移動してください。")];
      },
      motion:{ms:2600,labels:["ばねを放す","直進","重心を比べる"]},
      draw({P,R,C,L,W,S,A,blue,gold,mint,red,bg,dim,ink},[a,b],tested,t=1){
        function hull(p,y,name,color,d){
          P([[p-19*d,y],[p-8*d,y-15],[p+13*d,y-15],[p+13*d,y+15],[p-8*d,y+15]],ink,1,color,true);
          W(p,y,name,bg,17);
        }
        hull(x(-10),42,"A",blue,1);hull(x(10),42,"B",gold,-1);
        S(x(-10)+13,42,x(10)-13,42,3,4);
        W(153,42,m+" kg",blue,18);W(327,42,n+" kg",gold,18);
        L(x(-100),90,x(100),90,dim);
        for(let d=-100;d<=100;d+=10){
          L(x(d),90,x(d),d%50===0?108:99,dim);
          if(d%50===0)W(x(d),78,d,ink,16);
        }
        if(tested){
          const center=(m*a+n*b)/(m+n);
          const current=x(c+(center-c)*t);
          L(x(c),19,x(c+drift),178,mint,2,true);
          C(current,110+59*t,6,eq(center,c+drift)?mint:red,bg);
          L(x(-10),58,x(a),116,blue,1.5,true);L(x(10),58,x(b),116,gold,1.5,true);
        }
        for(const p of [a,b])L(x(p),93,x(p),119,ink,2);
        const p=tested?t:1;
        hull(x(-10+(a+10)*p),135,"A",blue,1);hull(x(10+(b-10)*p),135,"B",gold,-1);
        W(x(a),174,a,blue,18);W(x(b),174,b,gold,18);
      }
    };
  });

  kit.field("apparent-weight","座席の下の感圧フィルム",v=>{
    // Concave and convex bends have equal radii at the two marked points.
    const [r,m,speed]=[[10,40,6],[20,60,10],[15,50,9]][v];
    const accel=speed**2/r,down=m*(10-accel),up=m*(10+accel),force=seq(26,0,40);
    const level=n=>165-n*.13;
    return {
      prompt:"乗り物が曲率半径の等しい "+r+" m の坂の頂上と谷底を通ります。どちらも速さは "+speed+" m/s。乗客は "+m+" kg で座席から離れません。2か所の荷重をそれぞれ ±20 N の範囲で復元してください。g = 10 m/s²。",
      gesture:"頂上と谷底の横の棒を調整します。横線は静止時に座席が支える力です。",
      hint:"向心加速度は曲率中心を向きます。どちらも重力は下向きです。合力が逆を向くには垂直抗力がどう変わりますか。",
      why:"頂上では重力が垂直抗力を上回り、その差が下向きの向心力になります。谷底では垂直抗力が重力を上回ります。速さを上げると、どちらで先に体が浮きますか。",
      axes:["A","B"].map((name,i)=>({label:name+" (N)",choices:force,start:round(m/4),rail:true})),
      action:"荷重を読む",
      aim(x,y,values,g){
        const i=g.x<103?0:g.x>377?1:-1;
        return i<0?null:[i,clamp((165-y)/5.2,25)];
      },
      judge([a,b]){
        const ok=abs(a-down)<=20&&abs(b-up)<=20;
        const delta=p=>fmt(abs(p/m-10));
        return [ok,"A、B の加速度の大きさは "+delta(a)+"、"+delta(b)+" m/s²。"+(ok?"大きさはほぼ同じで合力は逆向きです。":a>=10*m||b<=10*m?"合力の向きを確認してください。":"各加速度を v²/r と比較してください。")];
      },
      motion:{ms:2900,labels:["静止時","頂上を測る","谷底を測る"]},
      draw({P,A,C,R,L,W,blue,gold,dim,steel,ink,mint,bg},q,tested,t=1){
        const pos=i=>116+i*3.1,z=i=>101-50*sin(i*PI/40);
        const road=seq(81).map(i=>[pos(i),z(i)]);
        P(road,steel,9);P(road,dim,2);
        for(const i of [0,1]){
          const k=i?60:20,x=pos(k),y=z(k),c=i?gold:blue,p=i?424:56;
          R(p-25,34,50,132,bg,steel,5);
          if(q[i])R(p-18,level(q[i]),36,q[i]*.13,c,"none",3);
          L(p-32,level(m*10),p+32,level(m*10),ink,2,true);
          L(p-25,level(q[i]),p+25,level(q[i]),c,4);
          W(p,16,i?"B":"A",c,18);W(p,183,q[i],c,18);
          R(x-22,y-28,44,18,c);
          for(const o of [-14,14])C(x+o,y-8,5,bg,ink,2);
          if(tested){
            const f=i?min(1,max(0,2*t-1)):min(1,2*t);
            if(f>0){
              A(x,y+(i?-32:8),x,y+(i?-32:8)+(i?-1:1)*12*accel*f,mint,3);
              const mark=level(m*10+f*(i?1:-1)*accel*m);
              L(p-24,mark,p+24,mark,mint,2);
              C(p-26,mark,4,mint,bg);
            }
          }
        }
      }
    };
  });

  kit.field("pulley-system","上下する滑車の軸",v=>{
    const [depth,offset]=[[15,2],[14,-2],[18,6]][v];
    // Vertical segments sum to 24 m. The semicircle stays the same.
    const pos=y=>21+5.45*y;
    const right=(p,a)=>24+2*p-a;
    const mark=n=>n>0?"+"+n:""+n;
    return {
      prompt:"上下する滑車にかけたロープの鉛直部分は合計 24 m です。天井から下向きに測って右フック B を "+depth+" m で止めます。指定の差は"+(offset>0?"下向きに":"上向きに")+"左フック A から "+abs(offset)+" m。両端を固定するまでウインチがたるみを防ぎます。",
      gesture:"左フック A と軸 P を上下にドラッグします。金の破線が B の目標。右フックを下ろして長さを確かめてください。",
      hint:"滑車に沿う半周分は変わりません。左を押さえて滑車を 1 m 下げたとき、鉛直な2本にどれだけの余裕ができますか。",
      why:"鉛直部分の合計は (A − P) + (B − P)。左を固定して軸を 1 m 下げると、右は 2 m 下がります。軸を止めて左だけを 1 m 下げたらどうなりますか。",
      axes:[{label:"P (m)",choices:seq(7),start:1,rail:true},{label:"A (m)",choices:seq(9,8),start:8,rail:true}],
      action:"右フックを下ろす",
      aim(x,y,q,g){
        return g.x<201?[1,clamp((y-21)/5.45-8,8)]:g.x<=323?[0,clamp((y-21)/5.45,6)]:null;
      },
      judge([p,a]){
        const b=right(p,a);
        return [b===depth&&b-a===offset,"B = "+b+" m · B − A = "+mark(b-a)+" m。"+(b===depth&&b-a===offset?"両方とも指定の位置です。":a!==depth-offset?"先に深さの差から左の位置を決めてください。":b>depth?"右が低すぎます。軸を上げてみてください。":"右が高すぎます。軸を調整してください。")];
      },
      motion:{ms:3000,labels:["ロープを張る","軸を動かす","左を調整"]},
      draw({R,L,W,C,P,gold,blue,mint,dim,steel,bg,ink},[p,a],tested,t=1){
        if(tested){
          p=1+(p-1)*min(1,2*t);
          a=16+(a-16)*max(0,2*t-1);
        }
        const ya=pos(a),yp=pos(p),yb=pos(right(p,a)),goal=pos(depth);
        R(71,9,328,8,steel);L(240,14,240,yp,dim,7);
        C(240,yp,17,steel,ink);C(240,yp,7,mint);
        W(296,yp,"P "+fmt(p),mint,18);
        L(223,yp,223,ya,blue,2.5);
        P(seq(25).map(i=>[240-17*cos(PI*i/24),yp-17*sin(PI*i/24)]),ink,2);
        L(257,goal,339,goal,gold,2,true);L(398,goal,453,goal,gold,2,true);
        W(427,goal-16,"B "+depth,gold,18);
        for(const [x,y,d,c] of [[223,ya,-1,blue],[257,yb,1,gold]]){
          if(d===1&&!tested){W(257,goal-17,"?",gold,19);continue;}
          if(d===1)L(x,yp,x,y,c,2.5);
          L(x,y,x+d*66,y,c,3);
          C(x,y,6,c,bg);
          R(x+d*66-12,y-6,24,12,c);
          W(x+d*105,y,d<0?"A "+fmt(a):"B "+fmt(right(p,a)),c,17);
        }
      }
    };
  });

  kit.field("force-time-profile","推力の記録を切り出す",v=>{
    const forces=[-3,-1,4,-5,-2,3,-4],m=[1,2,1][v],u=[-1,1,3][v],w=[0,0,-2][v];
    const goal=[1.5,3.5,-4.5][v],origin=[345,240,187][v],scale=[7.7,20,13][v];
    const x=i=>16+56*i,slot=p=>clamp(Math.floor((p-44)/56),6);
    // Reversing the sweep preserves impulse but changes the distance
    // travelled before each force acts. Both views use this integration.
    function run(first,last,t=1){
      const step=first<=last?1:-1,n=1+abs(first-last),time=n*t;
      let speed=u,dx=0,J=0;
      for(let i=0;i<n;i++){
        const dt=min(1,max(0,time-i)),f=forces[first-1+i*step];
        dx+=speed*dt+.5*f*dt*dt/m;
        J+=f*dt;
        speed=u+J/m;
      }
      return {dx,speed,J,step,time,car:origin+scale*dx,target:origin+scale*goal};
    }
    return {
      forces,run,
      prompt:"質量 "+m+" kg の台車が原点を速度 "+u+" m/s で出発します。隣り合う 2 区間以上の力を、順方向か逆方向に 1 区間 1 s ずつ再生し、最後の速度を "+w+" m/s、位置を "+goal+" m に合わせます。右向きを正とし、摩擦は無視します。",
      gesture:"最初の棒から最後の棒までなぞります。左へなぞると逆順で再生しますが、力の符号は変わりません。下のオレンジの線が目標位置です。",
      hint:"符号を含めて棒の面積の和を求め、必要な運動量の変化に合わせます。最後の速度が合ったら、同じ範囲を逆になぞって最後の位置を比べましょう。",
      why:"力の順番を変えても力積の合計は変わりません。一方、早く起きた速度変化ほど長い時間、移動に影響します。同じ区間を逆に再生し、最後の速度と位置の記録を比べてみましょう。",
      axes:[{label:"最初の区間",choices:seq(7,1),rail:true},{label:"最後の区間",choices:seq(7,1),rail:true,start:2}],
      action:"推力を再生",
      aim(px,y,q,g){return [[0,slot(g.x)],[1,slot(px)]];},
      judge([a,b]){
        if(b===a)return [false,"選んだのは 1 区間だけです。別の棒までなぞって、連続する 2 区間以上を選びましょう。"];
        const {J,speed,dx}=run(a,b);
        const note=speed!==w?(speed>w?"力積をもっと左向きにするには、負の棒の面積に注目します。":"力積をもっと右向きにするには、正の棒の面積に注目します。"):
          dx===goal?"速度も位置も一致しました。":"最後の速度は合っていますが、位置が違います。同じ区間を逆に再生すると、最初に台車の速度を変えるのはどの棒ですか。";
        return [speed===w&&dx===goal,"J = "+J+" N·s，v = "+speed+" m/s，x = "+dx+" m。"+note];
      },
      motion:{ms:3900,labels:["推力を入れる","正負の面積","推力を切る"]},
      draw({R,L,W,C,A,steel,blue,gold,ink,dim,mint,bg},[a,b],tested,t=1){
        const {step,time,car,target}=run(a,b,tested&&a!==b?t:0);
        const left=min(a,b),right=max(a,b);
        R(x(left)-27,17,x(right)-x(left)+54,141,"#183d43",mint,5);
        if(a!==b)A(x(a),9,x(b),9,mint,2.5);
        L(42,75,438,75,ink);
        for(let i=1;i<=7;i++){
          const f=forces[i-1],p=x(i),color=f>0?blue:gold,high=75-9*f;
          const inside=left<=i&&i<=right,played=min(1,max(0,time-abs(i-a)));
          R(p-21,min(high,75),42,9*abs(f),inside?color:steel,"none",2);
          W(p,high-(f>0?12:-12),f>0?"+"+f:""+f,color,17);
          if(inside&&played>0)for(let j=0;j<abs(f);j++){
            const y=75-9*Math.sign(f)*j;
            L(p-step*18,y,p+step*(36*played-18),y,bg,1.6);
          }
          W(p,148,i,i===a||i===b?mint:dim,16);
        }
        W(19,75,"N",dim,16);
        L(25,189,455,189,dim,2);L(origin,183,origin,197,ink,2);
        L(target,165,target,198,gold,3);
        R(car-12,173,24,10,mint,ink,2);
        for(const d of [-7,7])C(car+d,185,3.5,steel,ink,1);
      }
    };
  });

  kit.field("power-lab","ロープウェイの駆動輪",v=>{
    const [power,torque,limit]=[[24,3.2,12],[32,3.6,12],[48,6.4,9]][v];
    const radii=[5,8,10,12,15],rates=seq(11,2),theta=w=>turn(-210+(w-2)*24);
    const radius=r=>r*4.25,margin=.01;
    return {
      prompt:"損失のないドラムで 40 N の一定の力でロープを等速で引きます。半径と角速度を選んで出力を "+power+" W にしてください。モーターのトルクは "+torque+" N·m 以下、角速度の上限は "+limit+" rad/s。",
      gesture:"中心からドラッグして半径を決め、右のつまみを回します。ロープは外周で滑りません。",
      hint:"ドラムが1ラジアン回転すると何 m 進みますか。仕事率から速さを求め、トルクを確認してください。",
      why:"P = Fv = τω。大きな輪では低い角速度で同じ速さになりますが、トルクは大きくなります。発熱を防ぐためにトルクを制限するなら、どの輪にしますか。",
      axes:[{label:"r (cm)",choices:radii,start:2},{label:"ω (rad/s)",choices:rates,rail:true,start:2}],
      action:"試運転",
      aim(x,y,q,g){
        if(g.x<236)return [0,nearest(radii,hypot(x-108,y-96)/4.25)];
        let a=atan2(y-98,x-353)*180/PI;
        if(a>90)a-=360;
        return [1,clamp((a+210)/24,10)];
      },
      judge([r,w]){
        const t=r*.4,p=t*w;
        return [abs(p-power)<margin&&t<=torque+margin&&w<=limit,"P = "+fmt(p)+" W · τ = "+fmt(t)+" N·m。"+(w>limit?"角速度が上限を超えています。":t>torque+margin?"この半径ではトルクが足りません。":abs(p-power)<margin?"安定して動いています。":p>power?"ロープが速すぎます。":"ロープが遅すぎます。")];
      },
      motion:{ms:2200,labels:["回転開始","外周の動き","速さを読む"]},
      draw({R,W,C,L,A,P,blue,mint,gold,dim,steel,bg,ink,red},[r,w],tested,t=1){
        // One simulated second, unwinding counterclockwise.
        const angle=tested?w*t:0;
        const k=radius(r);
        C(108,96,70,bg,steel,4);
        for(const a of radii)C(108,96,radius(a),"none",steel,1);
        C(108,96,k,"none",blue,4);
        for(let i=0;i<6;i++)L(108,96,108+k*cos(i*PI/3-angle),96+k*sin(i*PI/3-angle),steel,4);
        C(108,96,10,blue);C(108+k*cos(angle),96-k*sin(angle),7,mint,bg);
        L(108,96-k,222,96-k,gold,3);
        for(let j=112-(k*angle)%20;j<222;j+=20)if(j>110)C(j,96-k,3,ink,bg,1);
        A(222,96-k,190,96-k,gold);
        W(108,181,r+" cm",blue,18);
        const at=(w,r)=>[353+r*cos(theta(w)),98+r*sin(theta(w))];
        C(353,98,50,steel,bg);C(353,98,43,bg,dim);
        for(const n of rates){
          L(...at(n,52),...at(n,60),n>limit?red:dim,2);
          if(n%2===0)W(...at(n,76),n,n>limit?red:ink,17);
        }
        L(...at(w,25),...at(w,51),gold,5);
        C(...at(w,51),7,gold,bg);W(353,98,w,gold,23);
        W(353,178,tested?fmt(.01*r*w)+" m/s":"rad/s",mint,18);
      }
    };
  });

  kit.field("wind-turbine","峠を吹き抜ける3つの風",v=>{
    const wind=[[9,5,7],[5,8,6],[6,5,10]][v],peak=[3,2,4][v],needed=[16.5,16,21.5][v];
    const powers=(a,r)=>wind.map((u,i)=>.0008*r*r*(u*(abs(a-(i-1)*60)>=90?0:cos(turn(a-(i-1)*60))))**3);
    const loc=(a,r)=>[129+r*sin(turn(a)),137-r*cos(turn(a))];
    return {
      prompt:"−60°、0°、60° から各 6 h、図の風速（m/s）で風が吹きます。風車の向きを固定し、羽根の長さ r を選んで発電量を "+needed+" kWh 以上、各時間帯の出力を "+peak+" kW 以下にしてください。正面風速 u は風速の正面成分で、背後からの風は 0 とします。P = 0.8 r²u³ W。",
      gesture:"左の風車の向きと右の羽根の長さを調整します。真上が 0°、時計回りが正です。",
      hint:"どの時間帯に出力の上限を超えやすいですか。風との角度が θ なら、正面風速は風速の cos θ 倍。少し向きをずらすと、長い羽根を使える場合があります。",
      why:"出力は風速の3乗に比例します。電力量には各時間帯の長さも関係します。向きを固定するとき、最も強い風に向ければ発電量は必ず最大になりますか。",
      axes:[{label:"向き (°)",choices:seq(13,-90,15),start:6,rail:true},{label:"r (m)",choices:seq(5,1,.5),start:2}],
      motion:{ms:3450,labels:["左からの風","正面の風","右からの風"]},
      action:"順番に送風",
      aim(x,y,q,g){
        const bearing=atan2(x-129,max(0,137-y))*180/PI;
        return g.x<251?[0,clamp((bearing+90)/15,12)]:[1,clamp((hypot(x-362,y-91)-20)/10,4)];
      },
      judge([a,r]){
        const p=powers(a,r),e=p.reduce((s,n)=>s+6*n,0),safe=max(...p)<=peak;
        return [safe&&e>=needed,p.map(fmt).join(" / ")+" kW · "+fmt(e)+" kWh。"+(!safe?"出力が高すぎる時間帯があります。向きを変えてください。":e<needed?"発電量が不足しています。3つの時間帯を比較してください。":"すべて定格出力以内で、電力量も足りています。")];
      },
      draw({A,L,P,R,C,W,ink,blue,mint,gold,dim,steel,red,bg},[a,r],tested,t=1){
        const p=powers(a,r),at=min(2,Math.floor(t*3));
        P(seq(37,-90,5).map(b=>loc(b,78)),steel,3);
        for(let j=-90;j<=90;j+=15)L(...loc(j,70),...loc(j,81),dim,1.6);
        for(const [i,speed] of wind.entries()){
          const heading=(i-1)*60,c=tested&&i===at?mint:dim;
          W(...loc(heading,111),speed,c,19);
          A(...loc(heading,95),...loc(heading,82-4.5*speed),c,3);
        }
        L(129,137,...loc(a,65),gold,5);
        C(...loc(a,65),9,gold,bg);
        L(...loc(a+90,24),...loc(a-90,24),blue,4);
        C(129,137,7,ink,bg);
        W(129,182,a+"°",gold,18);
        L(251,24,251,178,steel,1);R(358,93,8,65,steel);
        const phi=tested?p.reduce((s,w,i)=>s+min(1,max(3*t-i,0))*sqrt(w)*1.6,0):0;
        C(362,91,20*r,"none",steel);
        for(let i=0;i<3;i++){
          const z=i*PI*2/3+phi,point=(p,d)=>[362+p*sin(z)+d*cos(z),91-p*cos(z)+d*sin(z)];
          P([point(0,0),point(.5*r*20,-7),point(20*r,-2),point(20*r,2),point(10,4)],blue,1.5,steel,true);
          C(...point(r*20,0),4,mint);
        }
        C(362,91,8,ink,steel);
        W(362,181,tested?fmt(p[at])+" kW":r+" m",tested&&p[at]>peak?red:mint,18);
      }
    };
  });

  kit.field("vertical-circle","糸を離した瞬間",v=>{
    const r=1.6,goal=[.5,-.32,1.6][v],limit=[40,33,47][v];
    const speed=(u,a)=>sqrt(u*u-20*r*(1-cos(a)));
    function launch([d,u]){
      const a=turn(d),s=speed(u,a),x=r*sin(a),y=-r*cos(a);
      const vx=s*cos(a),vy=s*sin(a),flight=(4-x)/vx;
      const arc=t=>[x+vx*t,y+vy*t-5*t*t];
      return {a,x,y,arc,flight,h:arc(flight)[1],T:s*s/r+10*cos(a)};
    }
    const point=(x,y)=>[88+39*x,96-39*y];
    const dial=(i,r)=>[372+r*sin(turn(i*42-105)),104-r*cos(turn(i*42-105))];
    return {
      prompt:"1.6 m の糸につないだ 1 kg の球を最下点から右へ発射します。初速と糸を離す角度を選んで、支点の右 4 m、高さ "+goal+" ± 0.10 m の光ゲートに通してください。支点が 0、上が正です。離す瞬間の張力は "+limit+" N 以下。g = 10 m/s²。",
      gesture:"右下の円弧で糸を離す位置を選びます。真下が 0°。右のつまみで初速を調整します。緑の線は離す直前の接線です。",
      hint:"上昇した高さから離すときの速さを求めます。球は接線方向に飛び出し、そこから放物運動を始めます。",
      why:"円弧上では張力と重力の半径方向成分が向心力を生みます。糸を離した瞬間に速度は変わらず、その後は重力だけが作用します。着地点だけで離した角度が分かりますか。",
      axes:[{label:"解放角 (°)",choices:seq(13,10,5),rail:true,start:2},{label:"v₀ (m/s)",choices:seq(6,6),start:1}],
      action:"糸を離す",
      motion:{ms:2800,mid:.42,labels:["最下点から","接線方向へ","ゲートの位置"]},
      aim(x,y,q,g){
        if(g.x<276)return [0,clamp((atan2(x-88,max(0,y-96))*180/PI-10)/5,12)];
        const k=seq(6).map(i=>hypot(x-dial(i,55)[0],y-dial(i,55)[1]));
        return [1,k.indexOf(min(...k))];
      },
      judge(vals){
        const {T,h}=launch(vals),ok=abs(h-goal)<=.1;
        return [ok&&T<=limit,"y = "+fmt(h)+" m · T = "+fmt(T)+" N。"+(T>limit?"張力が大きすぎます。離すときの速さを確認してください。":ok?"ゲートを通りました。":h>goal?"目標の上を通過しました。":"目標の下を通過しました。")];
      },
      draw({L,P,C,R,W,A,dim,gold,steel,mint,ink,bg,blue},vals,tested,t=1){
        const [d,u]=vals,{x,y,a,arc,flight}=launch(vals);
        const [tx,ty]=point(4,goal);
        L(20,96,tx+8,96,steel,1,true);
        C(88,96,r*39,"none",steel,2);
        P(seq(61,10).map(k=>point(r*sin(turn(k)),-r*cos(turn(k)))),dim,4);
        for(const dir of [-1,1])R(tx-6,ty+(dir<0?-14:4),12,10,mint,"none",2);
        const origin=point(x,y);
        A(...origin,...point(x+1.1*cos(a),y+1.1*sin(a)),mint,2);
        L(88,96,...origin,gold,2,true);
        C(...origin,8,bg,gold);
        C(88,96,6,ink);
        if(!tested)C(...origin,6,gold);
        else if(t<.42){
          const dt=seq(30).map(i=>1/speed(u,a*(i+.5)/30));
          let elapsed=dt.reduce((s,b)=>s+b)*t/.42,k=0;
          while(k<29&&elapsed>dt[k])elapsed-=dt[k++];
          const z=a*(k+elapsed/dt[k])/30;
          const p=point(r*sin(z),-r*cos(z));
          L(88,96,...p,blue,3);C(...p,7,blue,bg);
        }else{
          const q=(t-.42)/.58;
          const path=seq(81).map(i=>point(...arc(flight*q*i/80)));
          let span=[];
          for(const p of path){
            if(p[1]>=8&&p[1]<=192)span.push(p);
            else{if(span.length>=2)P(span,blue,2.5);span=[];}
          }
          if(span.length>=2)P(span,blue,2.5);
          const [px,py]=path.at(-1);
          if(py>=8&&py<=192)C(px,py,6,blue,bg);
          else A(px,py<8?32:168,px,py<8?8:192,blue);
        }
        W(74,182,d+"°",gold,18);
        for(let k=0;k<6;k++){C(...dial(k,50),4,dim);W(...dial(k,72),6+k,ink,17);}
        C(372,104,39,bg,steel);
        L(372,104,...dial(u-6,50),blue,5);C(...dial(u-6,50),6,blue);
        W(372,177,u+" m/s",blue,18);
      }
    };
  });

  kit.field("satellite-orbit","衛星が再び真上を通るとき",v=>{
    const radii=[10541,12770,16733,20270,26562,32177,34806,42164];
    const start=[2,5,9][v],gap=[8,12,24][v];
    const pos=(d,r)=>[122+r*cos(turn(d)),100-r*sin(turn(d))];
    const wrap=d=>((d+180)%360+360)%360-180;
    const rate=r=>15*(42164/r)**1.5;
    const track=r=>26+8*radii.indexOf(r);
    return {
      prompt:"赤道の観測所は地球とともに反時計回りに 24 h で1周します。同じ向きの円軌道を回る衛星が "+start+" h 後に真上を通り、その次は "+gap+" h 後に通るようにしてください。地心距離 42164 km で周期 24 h。角度の誤差は 0.2°、間隔の誤差は 0.01 h 以内とします。",
      gesture:"青い衛星をドラッグして軌道と観測所からの初期角を同時に調整します。右が 0°、反時計回りが正。円の間隔は選択肢の順番を表します。",
      hint:"指定した間隔で地球より1周多く回るには、毎時何度余分に進めばよいですか。周期の2乗と地心距離の3乗の関係から軌道を選んでください。",
      why:"通過間隔は衛星と地表の角速度の差で決まり、初期角は通過の時刻だけを変えます。地表と同じ角速度なら、最初は真上にいなかった衛星が追いつけるでしょうか。",
      axes:[{label:"地心距離 (km)",choices:radii,start:5,rail:true},{label:"初期角 (°)",choices:seq(24,-180,15),start:12,rail:true}],
      action:"2回の通過を追跡",
      motion:{ms:4050,labels:["開始方位","最初の時刻","次の時刻"]},
      aim(x,y,q,g){
        if(g.x>240)return null;
        const d=round(atan2(100-y,x-122)*12/PI);
        return [[0,clamp((hypot(x-122,y-100)-26)/8,7)],[1,(d+12)%24]];
      },
      judge([r,d]){
        const omega=rate(r)-15,interval=360/omega,error=wrap(d+omega*start);
        if(omega===0)return [false,d===0?"ずっと真上にあり、別々の2回の通過になりません。":"相対位置が固定されて真上を通りません。"];
        const right=abs(interval-gap)<=.01,aligned=abs(error)<=.2;
        return [right&&aligned,"間隔 "+fmt(interval)+" h · 初回の角度差 "+fmt(error)+"°。"+(!right?"先に相対角速度を決めてください。":aligned?"どちらの時刻も合いました。":"軌道を保って初期角を変えてください。")];
      },
      draw({C,L,A,W,R,P,gold,blue,mint,dim,ink,bg,steel},[r,d],tested,t=1){
        const h=tested?2*(start*min(.5,t)+gap*max(0,t-.5)):0;
        const a=h*15,b=d+h*rate(r),size=track(r),p=pos(b,size);
        for(const q of radii)C(122,100,track(q),"none",q===r?blue:steel,q===r?2:1);
        C(122,100,14,steel,dim);
        L(122,100,...pos(a,92),gold,2);
        C(...pos(a,15),4,gold,bg);
        R(p[0]-12,p[1]-3,24,6,blue,bg,0);C(...p,7,ink,blue);
        L(238,24,238,176,steel);
        C(352,89,48,"none",steel,2);
        A(352,89,411,89,gold);
        const theta=turn(b-a);
        A(352,89,352+48*cos(theta),89-48*sin(theta),blue,4);
        W(352,21,fmt(h)+" h",dim,18);
        W(352,163,fmt(wrap(b-a))+"°",mint,19);
      }
    };
  });

  kit.field("torsion-pendulum","2枚の静止画に残る指針",v=>{
    const [factor,twist,alpha,a,b]=[[4,1,40,2,4],[1,4,-40,.75,2.5],[9,4,60,3,7.5]][v];
    const T=6*sqrt(factor/twist),angle=t=>alpha*cos(2*PI*t/T);
    const sign=-alpha*sin(2*PI*b/T)>0?1:-1;
    const point=(k,d,r)=>[100+280*k+r*sin(turn(d)),117-r*cos(turn(d))];
    return {
      prompt:"線形ねじり振り子の周期は元々 6 s。慣性モーメントを "+factor+" 倍、ねじり定数を "+twist+" 倍に変えます。指針を "+alpha+"° の静止状態から放します。"+a+" s と "+b+" s の角度を復元し、2枚目の運動方向を示してください。減衰は無視し、時計回りを正とします。",
      gesture:"2つの指針を回して角度を記録します。中央の矢印を押すと2枚目の回転方向が変わります。",
      hint:"周期は慣性モーメントの平方根に比例し、ねじり定数の平方根に反比例します。各時刻は周期の何割ですか。0° を通る瞬間に止まりますか。",
      why:"角度は余弦関数に従って変わります。同じ角度を左右両方向に通るため1枚では方向を判断できません。わずかな時間差の2枚なら、どう見分けられますか。",
      axes:[a,b].map(time=>({label:time+" s (°)",choices:seq(13,-60,10),start:6,rail:true})).concat(
        {label:"回転方向",choices:[[1,"↻"],[-1,"↺"]]}),
      action:"フィルムを送る",
      motion:{ms:3300,mid:a/b,labels:["指針を放す","1枚目の位置","2枚目の位置"]},
      aim(x,y,[p,q,d],g){
        if(g.x>185&&g.x<295)return g.first?[2,d===1?1:0]:null;
        const side=g.x<240?0:1;
        return [side,clamp(atan2(x-100-side*280,max(0,117-y))*18/PI+6,12)];
      },
      judge([p,q,d]){
        const f=eq(p,angle(a)),g=eq(q,angle(b)),h=d===sign;
        return [f&&g&&h,"T = "+fmt(T)+" s。"+(!f?"1枚目の角度が合いません。放した位置から位相を計算してください。":!g?"1枚目は合っています。同じ出発点から2枚目の位相を求めてください。":!h?"角度は両方合っています。2枚目の回転方向を確認してください。":"2枚の位置と回転方向が合いました。")];
      },
      draw({P,L,R,C,W,blue,gold,ink,steel,bg,mint,dim},[p,q,d],tested,t=1){
        for(let i=0;i<2;i++){
          const c=i?gold:blue,x=100+i*280,z=i?q:p,time=i?b:a;
          C(x,117,56,steel,bg);
          C(x,117,50,bg,steel);
          P(seq(61,-60,2).map(k=>point(i,k,80)),dim,2);
          for(let k=-60;k<=60;k+=10)L(...point(i,k,71),...point(i,k,80),k?dim:ink,2);
          W(x,16,time+" s",ink,18);
          L(x,117,...point(i,z,74),c,4);
          C(...point(i,z,74),7,c,bg);
          if(tested){
            const actual=angle(min(time,t*b));
            L(x,117,...point(i,actual,60),mint,3,true);
            C(...point(i,actual,60),5,mint);
          }
          C(x,117,8,ink,bg);W(x,179,z+"°",c,18);
        }
        R(206,71,68,62,bg,gold,12);W(240,102,d===1?"↻":"↺",gold,34);
        if(tested)W(240,157,fmt(t*b)+" s",mint,17);
      }
    };
  });

  kit.field("gas","ゼロ点のずれた圧力計を直す",v=>{
    const [k,b,cap]=[[.4,9,136],[.5,-6,160],[.25,12,90]][v];
    const meter=T=>k*T+b,place=t=>51+t*.75,level=p=>169-p*.675;
    return {
      prompt:"体積一定の容器に一定量の理想気体が入っています。圧力計には一定のずれだけがあり、240 K と 360 K で指示値はそれぞれ "+meter(240)+"、"+meter(360)+" kPa です。0 K に外挿した指示値と、実際の圧力が "+cap+" kPa を超えない最高の温度設定を選んでください。",
      gesture:"左の拡大目盛りを上下に動かしてゼロ点を、縦線を左右に動かして温度を設定します。白い点は補正前の指示値です。",
      hint:"2点の圧力差を温度差で割れば、一定のずれの影響は消えます。実際の圧力は絶対温度に比例します。0 K まで気体でいられるという意味ではありません。",
      why:"ゼロ点のずれは直線を平行移動し、傾きは変えません。上限は実際の圧力で判断します。温度計もずれていたら、2点だけでどちらの計器に問題があるか分かりますか。",
      axes:[{label:"ゼロ点 (kPa)",choices:seq(10,-12,3),start:4,rail:true},{label:"T (K)",choices:seq(15,260,10),start:1,rail:true}],
      action:"圧力計を校正",
      motion:{ms:3000,labels:["2点を読む","ゼロ点を外挿","ずれを引く"]},
      aim(x,y,q,g){
        return g.x<122?[0,clamp((159-y)/14,9)]:[1,clamp(((x-51)/.75-260)/10,14)];
      },
      judge([z,T]){
        const p=k*T;
        return [z===b&&p<=cap&&p+k*10>cap,"ΔP/ΔT = "+k+" kPa/K · P = "+fmt(p)+" kPa。"+(z!==b?"ゼロ点が合っていません。2点を結ぶ直線を延長してください。":p>cap?"実際の圧力が上限を超えました。":p+k*10<=cap?"もう1段上げても上限以内です。":"校正できました。許容範囲で最高の設定です。")];
      },
      draw({P,L,A,R,C,W,blue,mint,gold,steel,ink,dim,bg},[z,T],tested,t=1){
        L(51,20,51,183,dim,2);L(40,169,374,169,dim,2);
        W(78,19,"kPa",ink,16);W(370,185,"K",ink,17);
        for(const temp of [120,240,360]){
          L(place(temp),29,place(temp),173,steel,1.5,true);
          W(place(temp),185,temp,dim,16);
        }
        if(tested){
          const offset=b*(1-max(0,2*t-1)),left=240*max(0,1-2*t);
          L(place(left),level(left*k+offset),place(400),level(400*k+offset),mint,3);
          L(51,level(cap),375,level(cap),gold,1.5,true);
        }else L(51,level(z),place(240),level(meter(240)),blue,1.5,true);
        for(const temp of [240,360])C(place(temp),level(meter(temp)),6,ink,bg);
        R(9,19,29,154,"#152d44",steel,6);
        for(let i=0;i<10;i++)L(14,159-i*14,i===4?34:24,159-i*14,i===4?ink:dim,1.5);
        const pos=159-(z+12)/3*14;
        P([[12,pos-6],[35,pos],[12,pos+6]],blue,2,blue,true);
        L(35,pos,51,level(z),blue,1.5);
        C(51,level(z),4,blue,bg);
        L(place(T),20,place(T),169,gold,2,true);
        R(place(T)-11,10,22,13,gold);
        R(396,46,67,108,steel,bg,8);
        W(430,71,z,blue,21);L(405,99,454,99,dim,1);W(430,126,T,gold,21);
      }
    };
  });

  kit.field("heat-engine-principle","指圧線図を逆にたどる",v=>{
    const [target,limit,size]=[[150,160,6],[-160,170,6],[200,160,7]][v];
    const X=x=>47+(x-2)*46,Y=p=>159-(p-100)*1.15;
    const work=(x,p,d)=>(x-2)*(p-100)*d;
    return {
      prompt:"作動気体のサイクルは長方形で、左下は 2 L、100 kPa です。"+(target>0?"1 周で気体が外部にする正味の仕事は ":"1 周で外部が気体にする正味の仕事は ")+abs(target)+" J。圧力の上限は "+limit+" kPa、体積の上限は "+size+" L です。準静的な圧力による仕事だけを考えます。",
      gesture:"右上の角をドラッグし、右の矢印で周回方向を変えます。横軸は L、縦軸は kPa です。",
      hint:"等圧過程で気体がする仕事は圧力と符号付きの体積変化の積です。上辺と下辺のどちらで右へ進みますか。1 kPa·L = 1 J です。",
      why:"1 周の正味の仕事は符号付きの面積です。縦の辺では体積が一定です。逆に回ると、正味の仕事と内部エネルギーの変化はどうなりますか。",
      axes:[{label:"V (L)",choices:seq(6,3),start:1},{label:"P (kPa)",choices:seq(9,120,10),start:4,rail:true},
        {label:"周回方向",choices:[[1,"↻"],[-1,"↺"]]}],
      action:"1 周させる",
      motion:{ms:3400,labels:["左下から出発","対角に到着","元の状態に戻る"]},
      aim(x,y,[a,b,d],g){
        if(g.x>350)return g.first?[2,d===1?1:0]:null;
        return [[0,clamp((x-93)/46,5)],[1,clamp((136-y)/11.5,8)]];
      },
      judge([x,p,d]){
        const w=work(x,p,d);
        return [w===target&&p<=limit&&x<=size,"W = "+w+" J。"+(x>size||p>limit?"長方形が範囲を超えています。":w===target?"符号付きの面積が目標と一致しました。":w*target<0?"仕事の向きが逆です。高圧時に膨張と圧縮のどちらをしていますか。":"高圧と低圧での仕事を比べてください。")];
      },
      draw({L,P,C,R,W,A,ink,dim,steel,blue,mint,gold,bg},[x,p,d],tested,t=1){
        for(let i=2;i<=8;i++){L(X(i),44,X(i),159,steel,1);W(X(i),179,i,dim,17);}
        for(const n of [100,150,200]){L(45,Y(n),333,Y(n),steel,1);W(21,Y(n),n,dim,16);}
        R(47,Y(limit),X(size)-47,159-Y(limit),"#153942",mint,0);
        R(47,Y(p),X(x)-47,159-Y(p),"none",blue,0);
        W(82,18,"P",ink,18);W(349,179,"V",ink,18);
        const points=[[2,100],[2,p],[x,p],[x,100],[2,100]];
        if(d<0)points.reverse();
        for(let i=0;i<4;i++){
          const [a,b]=points[i],[c,e]=points[i+1];
          const lerp=f=>[X(a+(c-a)*f),Y(b+(e-b)*f)];
          A(...lerp(.28),...lerp(.69),blue,2);
          if(tested&&t*4>i){
            const pos=lerp(min(1,t*4-i));
            L(...lerp(0),...pos,gold,4);C(...pos,5,ink);
          }
        }
        C(X(x),Y(p),8,gold,bg);
        R(369,27,92,141,bg,steel,13);
        W(415,73,d===1?"↻":"↺",gold,42);
        W(415,119,x+" L",blue,18);W(415,145,p+" kPa",blue,17);
      }
    };
  });

  kit.field("density-lab","重心から探る箱の空洞",v=>{
    const [voidCell,rho]=[[2,2.5],[7,6],[9,8]][v];
    const xs=i=>2*(i%4)-3,ys=i=>2-2*Math.floor(i/4);
    const pivot=i=>[-xs(i)/11,-ys(i)/11],mass=r=>88*r;
    const [dx,dy]=pivot(voidCell),densities=[2.5,4,6,8];
    const loc=i=>[41+46*(i%4),52+46*Math.floor(i/4)];
    return {
      prompt:"一辺 2 cm の同質の立方体を 4 × 3 個並べ、1 個だけ抜いて箱を閉じました。総質量は "+mass(rho)+" g。箱の中心を原点とすると重心は約 ("+fmt(dx)+", "+fmt(dy)+") cm、右と上が正です。空いた場所と材料の密度を求めてください。箱の質量は無視します。",
      gesture:"1 マス選んで空け、右で密度（g/cm³）を選びます。十字は箱の中心です。測定後に重心のずれを 10 倍に拡大して点で示します。",
      hint:"残った実体の体積で密度を計算します。各マスは同じ質量です。1 個抜くとそのマスに対して重心はどちらに移りますか。",
      why:"残り 11 個の総質量と重心の変位の積は、抜いた 1 個の元の質量モーメントを打ち消します。外寸から求めた平均密度は材料の密度より大きいですか。",
      axes:[{label:"空洞",choices:seq(12).map(i=>[i,["A","B","C","D"][i%4]+(Math.floor(i/4)+1)]),start:5,rail:true},
        {label:"ρ (g/cm³)",choices:densities,start:1}],
      action:"台に載せる",
      motion:{ms:2900,labels:["箱全体のつり合い","1 個抜く","重心のずれを読む"]},
      aim(x,y,q,g){
        if(g.x<222)return [0,4*clamp((y-52)/46,2)+clamp((x-41)/46,3)];
        if(g.x>292)return [1,clamp((x-330)/80,1)+2*clamp((y-65)/65,1)];
        return null;
      },
      judge([i,r]){
        const [x,y]=pivot(i);
        return [i===voidCell&&rho===r,mass(r)+" g · ("+fmt(x)+", "+fmt(y)+") cm。"+(r!==rho?"残った実体の体積を確認してください。":i!==voidCell?"質量は一致しましたが、重心のずれが異なります。":"質量と重心が一致しました。")];
      },
      draw({P,L,R,C,W,blue,steel,mint,dim,ink,bg,gold},[i,r],tested,t=1){
        const cut=!tested||t>=.5;
        for(const j of seq(12)){
          const [x,y]=loc(j),absent=j===i&&cut;
          R(x-21,y-21,42,42,absent?bg:steel,absent?gold:dim,5);
          if(absent)C(x,y,6,gold);
          else P([[x-16,y+12],[x-16,y-16],[x+13,y-16]],dim,1.3);
          if(j<4)W(x,16,["A","B","C","D"][j],ink,16);
          if(j%4===3)W(220,y,Math.floor(j/4)+1,dim,16);
        }
        L(95,98,125,98,ink,2);L(110,83,110,113,ink,2);
        if(tested&&cut){
          const [x,y]=pivot(i);
          L(110,98,110+x*230,98-y*230,mint,2);
          C(110+x*230,98-y*230,7,mint,bg);
        }
        L(257,22,257,178,steel,2);
        densities.forEach((d,j)=>{
          const x=330+80*(j%2),y=j<2?65:130;
          R(x-33,y-27,66,54,r===d?blue:bg,steel,8);
          W(x,y,d,r===d?bg:ink,21);
        });
        W(370,181,"g/cm³",dim,17);
      }
    };
  });

  // The data are measured endpoints. Subtract the fitted translation from
  // the four displacements before estimating a one-axis diffusion constant.
  kit.field("brownian-diffusion","顕微鏡に映る流れ",v=>{
    const [sec,obs]=[[1,[0,-6,2,-4]],[2,[0,4,2,-2]],[1,[7,2,-1,4]]][v];
    const mean=obs.reduce((s,x)=>s+x,0)/4;
    const spread=a=>obs.reduce((s,x)=>s+(x-a)**2,0)/4;
    const rates=[.5,1,1.25,2,2.5,3,4,4.25,5],sigma=b=>sqrt(2*b*sec);
    const pos=x=>240+21*x;
    return {
      prompt:"4 粒子の "+sec+" s 間の水平変位は "+obs.join("、")+" μm です。十字線で平均の流れを引き、紫の枠を広げて 2Dt を残った変位の二乗平均に合わせます。この試料の D を求めてください。",
      gesture:"金色の十字線を左右に動かして 4 点の平均に合わせます。下の紫の枠で拡散の幅を変えます。",
      hint:"各点から同じ変位を引いてから、二乗して平均します。正負をそのまま足すと拡散が見えません。",
      why:"4 粒子からの推定値です。共通の変位を引いてもばらつきが残ります。流れで全粒子が同じ距離だけ余分に動くと、変わる量はどれですか。",
      axes:[
        {label:"流れの変位（μm）",choices:seq(9,-4),start:4,rail:true},
        {label:"推定 D（μm²/s）",choices:rates,start:3,rail:true}
      ],
      action:"ずれの補正後",
      motion:{ms:2600,labels:["元の変位","流れを引く","二乗平均を比較"],mid:.6},
      aim(x,y,[a],g){
        if(g.y<137)return [0,clamp((x-240)/21+4,8)];
        return [1,nearest(rates.map(sigma),abs(x-pos(a))/21)];
      },
      judge([a,b]){
        const s=spread(a),r=2*b*sec;
        return [mean===a&&eq(s,r),"Δx̄ = "+fmt(mean-a)+" μm（補正後）、⟨Δx²⟩ = "+fmt(s)+" μm²，2Dt = "+fmt(r)+" μm²。"+(mean!==a?"残った変位の平均をまずゼロにしてください。":eq(s,r)?"流れと拡散を別々に推定できました。":"紫の枠の半幅の二乗と実測値を比べてください。")];
      },
      draw({L,C,R,W,ink,gold,steel,mint,dim,bg,violet},[a,b],tested,t=1){
        const gone=tested?a*min(1,t/.6):0,origin=pos(a-gone),width=21*sigma(b);
        for(const d of seq(11,-10,2)){
          L(pos(d),29,pos(d),134,d?steel:dim,d?1:2,true);
          W(pos(d),15,d,dim,16);
        }
        obs.forEach((n,i)=>{
          const y=42+26*i,x=pos(n-gone);
          L(pos(-10),y,pos(10),y,steel,1);
          L(origin,y,x,y,mint,3);
          C(x,y,7,mint,bg);
        });
        L(origin,30,origin,163,gold,2);
        L(origin-12,80,origin+12,80,gold,3);
        R(origin-width,146,width*2,20,"none",violet,4);
        for(const sign of [-1,1])C(origin+sign*width,156,7,violet);
        if(tested&&t>.6){
          const h=21*sqrt(spread(a))*(t-.6)/.4;
          L(origin-h,156,origin+h,156,mint,3);
        }
        W(240,185,"√(2Dt) = "+fmt(sigma(b))+" μm",ink,17);
      }
    };
  });

  kit.field("standing-wave","オルガン管の共鳴を二つ復元する",v=>{
    const [low,high]=[[340,1020],[425,850],[212.5,637.5]][v];
    const ends=[[0,"開く"],[1,"閉口"]],len=seq(11,15,5);
    const peaks=(l,c)=>[1,2+c].map(n=>n*34000/((2+c*2)*l));
    const at=l=>44+5.3*l;
    return {
      prompt:"左端は開口、音速は 340 m/s で、開口端補正は無視します。管長と右端を調節し、低い方から二つの共鳴周波数を順に "+low+"、"+high+" Hz にしてください。曲線は音圧を表します。",
      gesture:"右の継ぎ手を引いて管長を変えます。隣のふたを押すと着脱できます。",
      hint:"開口端で音圧はゼロです。二つの共鳴周波数の比を先に見てから、基本振動に対応する管長を決めます。",
      why:"両端が開いた管には半波長の整数倍、片端が閉じた管には 4 分の 1 波長の奇数倍が入ります。空気の変位を描くと閉口端はどうなりますか。",
      axes:[
        {label:"管の長さ（cm）",choices:len,start:8,rail:true},
        {label:"右端",choices:ends,start:v===1?1:0}
      ],
      action:"共鳴を探す",
      motion:{ms:3600,labels:["最低音","音高を切り替える","次の共鳴"]},
      aim(x,y,[l,c],g){
        if(g.x>at(g.values[0])+20)return g.first?[1,1-c]:null;
        return [0,nearest(len,(x-44)/5.3)];
      },
      judge([l,c]){
        const [f,g]=peaks(l,c);
        return [eq(f,low)&&eq(g,high),fmt(f)+" Hz → "+fmt(g)+" Hz。"+(!eq(g/f,high/low)?"音程が異なります。管の端を確認してください。":eq(f,low)?"二つとも元の管と一致しました。":f>low?"音程は一致していますが、基本周波数が高すぎます。":"音程は一致していますが、基本周波数が低すぎます。")];
      },
      draw({L,P,W,C,R,ink,blue,mint,gold,steel,bg,dim},[l,c],tested,t=1){
        const x=at(l),next=t>=.5?1:0,n=(1+next*(1+c))/(1+c),s=sin(PI*(4*t+.5));
        W(100,22,l+" cm",ink,18);
        W(355,22,tested?fmt(peaks(l,c)[next])+" Hz":"? Hz",mint,18);
        R(44,49,x-44,101,"#10283b","none",0);
        L(44,49,x,49,steel,12);L(44,151,x,151,steel,12);
        for(const y of [49,151]){
          L(44,y-3,x,y-3,dim,2);R(x-11,y-11,22,22,gold,steel,5);
        }
        L(44,100,x,100,dim,1,true);
        if(tested){
          for(const a of [1,-1,s])P(seq(71).map(i=>[44+(x-44)*i/70,100+40*a*sin(n*PI*i/70)]),a===s?mint:steel,a===s?3:1);
          for(let i=0;i<=n;i++)C(44+i*(x-44)/n,100,4,ink);
        }
        if(c)R(x-4,54,8,92,blue,blue,1);
        R(x+24,66,49,68,bg,blue,9);
        if(c)R(x+43,78,10,44,blue);
        else {L(x+35,100,x+62,100,blue,3);C(x+48,100,9,bg,blue);}
        for(const d of len)L(at(d),170,at(d),d%10?178:184,d===l?gold:dim,d===l?4:2);
      }
    };
  });

  kit.field("reflection-boundary","二つの反射波を受信器で打ち消す",v=>{
    const [la,delay,sa,sb]=[[9,.3,1,1],[10,.2,-1,1],[7,.1,-1,-1]][v];
    const ticks=seq(9,4),anchor=l=>49+l*23,clock=1.6;
    const pulse=z=>abs(z)<.07?(1+cos(PI*z/.07))/2:0;
    return {
      prompt:"A、B のひもを波が進む速さは 20 m/s。A は長さ "+la+" m で固定端です。A にまず"+(sa>0?"上":"下")+"向きのパルス、B には "+delay+" s 遅れて同じ振幅と形の"+(sb>0?"上":"下")+"向きのパルスを送ります。B を調節して受信信号の和をゼロにしてください。減衰は無視します。",
      gesture:"下のひもの端を引いて長さを変えます。下の金色の留め具で固定端と自由端を切り替えます。右に反射波の和を記録します。",
      hint:"左端に戻る波だけを見ます。往復距離は片道の 2 倍で、後から出るパルスは遅れを取り戻す必要があります。固定端では山が谷になります。",
      why:"打ち消し合うのは二つの受信信号で、ひものエネルギーは残ります。B の振幅が半分なら完全に打ち消せますか。",
      axes:[
        {label:"B の長さ（m）",choices:ticks,start:7,rail:true},
        {label:"B の端",choices:[[0,"自由端"],[1,"固定端"]],start:sa===sb?1:0}
      ],
      action:"波を二つ送る",
      motion:{ms:4200,labels:["まず A を送る","戻り方を比べる","記録を合成"]},
      aim(x,y,[b,c],g){
        if(g.y>157&&abs(g.x-anchor(b))<34)return g.first?[1,1-c]:null;
        if(g.y>87&&g.x<363)return [0,nearest(ticks,(x-49)/23)];
        return null;
      },
      judge([b,c]){
        const gap=delay+(b-la)/10,amp=sb*(c?-1:1)-sa;
        return [eq(gap,0)&&!amp,"B − A = "+fmt(eq(gap,0)?0:gap)+" s。"+(!eq(gap,0)?gap>0?"下のひもの反射波が後に着きます。":"下のひもの反射波が先に着きます。":amp?"同時に着いていますが、強め合っています。":"正と負で信号全体が打ち消し合いました。")];
      },
      draw({L,P,C,W,R,blue,gold,steel,ink,mint,bg,dim},[b,c],tested,t=1){
        const now=tested?clock*t:0,sgn=c?-1:1;
        for(const j of [0,1]){
          const l=j?b:la,y=j?133:57,a=j?sb:sa,d=j?delay:0,s=j?sgn:-1,x=anchor(l);
          W(23,y,j?"B":"A",ink,19);
          W(61,y-35,l+" m",ink,17);
          L(x,y-29,x,y+29,steel,7);
          L(49,y,x,y,steel,2);R(39,y-16,10,32,mint,dim,3);
          const u=z=>tested?pulse(now-d-z/20)+s*pulse(now-d-(2*l-z)/20):pulse(z/20);
          P(seq(121).map(i=>[49+23*l*i/120,y-18*a*u(l*i/120)]),j?gold:blue,3);
          if(s<0)R(x-6,y-6,12,12,j?gold:blue);
          else C(x,y-18*a*u(l),7,bg,gold,3);
          if(j){
            for(const h of ticks)L(anchor(h),158,anchor(h),164,dim);
            C(x,179,12,c?gold:bg,gold,3);
            if(c)L(x-5,179,x+5,179,bg,3);
          }
        }
        W(416,26,"Σ",mint,22);
        R(371,50,92,106,bg,steel,6);L(377,103,457,103,dim,1,true);
        if(tested)P(seq(141).map(i=>{
          const u=now*i/140;
          return [377+80*u/clock,103-21*(-sa*pulse(u-la/10)+sb*sgn*pulse(u-delay-b/10))];
        }),mint,3);
      }
    };
  });

  kit.field("sound-vacuum","真空槽内の衝突位置",v=>{
    const stations=[[0,0],[12,0],[0,6],[12,6]],letters=["A","B","C","D"];
    const arrivals=(x,y)=>stations.map(([a,b])=>hypot(a-x,b-y)/2);
    const target=arrivals(...[[3,4],[8,2],[5,3]][v]).map(n=>Number(n.toFixed(2)));
    const X=x=>40+x*20,Y=y=>160-y*20;
    return {
      prompt:"真空中の板を最初の波が全方向に 2 m/ms で伝わります。底辺の両端 A、B は 12 m 離れ、衝突からそれぞれ "+target[0]+"、"+target[1]+" ms 後に受信しました。各誤差 0.02 ms 以内で衝突点を 1 m 刻みで探します。上側は早く届く方だけを残し、もう一方を浮かせてください。",
      gesture:"1 マス 1 m の格子上で衝突点を動かします。右の C または D を押すと、板とセンサーの間に真空の隙間ができます。",
      hint:"A、B から衝突点までの距離を求めます。上のセンサーのうち近いのはどちらですか。浮かせた後も音が伝わる経路はありますか。",
      why:"音は板を伝わりますが、完全に隔てる真空の隙間は渡れません。センサーと板がねじでつながっていたらどうなりますか。",
      axes:[
        {label:"右へ（m）",choices:seq(11,1),rail:true,start:5},
        {label:"上へ（m）",choices:seq(5,1),start:4},
        {label:"浮かせるセンサー",choices:[[0,"両方とも接触"],[2,"C"],[3,"D"]],start:0}
      ],
      action:"板をたたく",
      motion:{ms:3200,labels:["衝突点","最初の波が到着","隔離を確認"]},
      aim(x,y,[a,b,c],g){
        if(g.x<320)return [[0,clamp((x-60)/20,10)],[1,clamp((140-y)/20,4)]];
        if(!g.first||y>113)return null;
        const i=x<398?1:2;
        return [2,c===i+1?0:i];
      },
      judge([x,y,lift]){
        const d=arrivals(x,y),fits=d.slice(0,2).every((n,i)=>abs(n-target[i])<=.02);
        const ok=lift===(d[2]>d[3]?2:3);
        return [fits&&ok,d.map((n,i)=>letters[i]+" "+(lift!==0&&lift===i?"—":n.toFixed(2)+" ms")).join(" · ")+"。"+(!fits?"底辺の両端を比べ、最初の波の到着が遅すぎる方を探してください。":ok?"到着が遅い方を完全に隔離できました。":"先に振動が届く上のセンサーは板に接していますか。")];
      },
      draw({R,L,C,P,W,blue,mint,dim,gold,ink,bg,steel},[x,y,lift],tested,t=1){
        const d=arrivals(x,y),clock=6.5*t;
        R(40,40,240,120,"#182b42",dim,1);
        for(const a of seq(11,1))L(X(a),40,X(a),160,steel,1);
        for(const b of seq(5,1))L(40,Y(b),280,Y(b),steel,1);
        if(tested){
          let arc=[];
          const flush=()=>{if(arc.length>1)P(arc,mint,3);arc=[];};
          for(const n of seq(241)){
            const r=PI*n/120,a=x+clock*2*cos(r),b=y+clock*2*sin(r);
            if(a>=0&&a<=12&&b>=0&&b<=6)arc.push([X(a),Y(b)]);
            else flush();
          }
          flush();
        }
        stations.forEach(([a,b],i)=>{
          const off=lift!==0&&lift===i,lit=tested&&clock>=d[i]&&!off,color=lit?mint:off?bg:blue;
          C(X(a),Y(b),7,color,off?dim:ink);
          W(X(a),b===0?182:17,letters[i],off?dim:ink,18);
          if(i>=2){
            const h=off?30:56,z=i===2?357:435;
            R(z-25,88,50,9,steel,dim);R(z-15,h,30,31,color,blue);
            W(z,h+16,letters[i],off?ink:bg,19);
          }
        });
        C(X(x),Y(y),8,gold,bg);
        for(const i of [0,1])W(395,134+i*34,letters[i]+"  "+(tested&&clock>=d[i]?d[i].toFixed(2):"—")+" ms",tested&&clock>=d[i]?mint:dim,18);
      }
    };
  });

  kit.field("dispersion","三つの光パルスを重ね直す",v=>{
    const [r,b]=[[1,-8],[-7,2],[-2,-5]][v],laps=seq(7);
    const delta=(a,c)=>[r+2*a-c,b-a+2*c];
    const radius=x=>13+x*6;
    return {
      prompt:"光ファイバーの出口で、緑の到着を 0 ns とすると赤と青は順に "+r+"、"+b+" ns です。1 周ごとに赤と青の相対時間がⅠで +2、−1 ns、Ⅱで −1、+2 ns 変わります。両方を巻いて同時に届けてください。",
      gesture:"二つのリールの中心から外へ引くと巻き、内に戻すとほどけます。右図では左ほど早く、右ほど遅く届きます。",
      hint:"各色と緑の時間差をそれぞれゼロにします。まず 1 周巻き、赤と青の両方の変化を追ってください。",
      why:"各色の群遅延は足し算できます。相対遅延の組み合わせが異なる 2 種類のファイバーで二つの時間差を補正できます。1 種類だけでも重ねられるのはどんなときですか。",
      axes:[{label:"Ⅰ（周）",choices:laps,rail:true},{label:"Ⅱ（周）",choices:laps,rail:true}],
      action:"ファイバーを接続",
      motion:{ms:3000,labels:["元の出口","リールⅠを接続","リールⅡを接続"]},
      aim(x,y,q,g){
        if(g.x>272)return null;
        const j=g.x<137?0:1;
        return [j,clamp((hypot(x-72-130*j,y-100)-13)/6,6)];
      },
      judge([a,c]){
        const [u,w]=delta(a,c);
        return [!u&&!w,"R − G = "+u+" ns · B − G = "+w+" ns。"+(!u&&!w?"三つの波束の中心が同時に着きました。":!u||!w?"一方は一致しました。巻き数を変えるときは他方の変化も見てください。":"負は早く、正は遅く届きます。")];
      },
      draw({L,P,R,C,W,red,blue,mint,ink,steel,dim,gold,bg},[a,c],tested,t=1){
        const [u,w]=tested?delta(a*min(t*2,1),c*max(0,2*t-1)):[r,b];
        [a,c].forEach((n,j)=>{
          const x=72+j*130,f=tested?min(n,max(0,(t*2-j)*n)):0;
          C(x,100,56,bg,steel);
          for(let i=6;i>=1;i--)C(x,100,radius(i),"none",i<=f?mint:i<=n?gold:steel,i<=n?3:1);
          C(x,100,13,steel);W(x,100,n,ink,18);
          W(x,21,j?"Ⅱ":"Ⅰ",ink,19);
          W(x,178,j?"−1  /  +2":"+2  /  −1",gold,17);
        });
        R(280,28,185,142,bg,steel,7);
        L(374,34,374,165,dim,1,true);
        for(const [i,z] of [u,0,w].entries()){
          const y=58+i*44,col=[red,mint,blue][i],x=374+3.85*z;
          W(295,y,["R","G","B"][i],col,17);
          L(314,y+8,452,y+8,steel,2);
          P(seq(37,-9,.5).map(d=>[x+d,y+8-23*Math.exp(-d*d/18)]),col,3);
        }
        W(374,184,"0 ns",dim,17);
      }
    };
  });

  kit.field("rgb-color-mixing","2 枚の遮光板で色の影をつくる",v=>{
    const [d,goal]=[[0,["GB","RG","RB"]],[1,["GB","RG","RB"]],[-1,["GB","RGB","RG"]]][v];
    const samples=[d-1,d,d+1].map(n=>n*2),spots=[-2,0,2],X=x=>240+41*x;
    const visible=(s,a,b,w)=>![a,b].includes((s+w)/2);
    const read=(a,b)=>samples.map(w=>spots.map((s,i)=>visible(s,a,b,w)?"RGB"[i]:"").join(""));
    const hue={RGB:"#ffffff",GB:"#00ffff",RB:"#ff00ff",RG:"#ffff00",G:"#00ff00"};
    return {
      prompt:"上の点光源は三つとも点灯し、細い遮光板 2 枚が光源と白い幕の中間にあります。左から順に次の光だけを通してください。"+goal.join("、")+"。各文字は届く光の色を表します。",
      gesture:"左右の遮光板を 1 枚ずつ動かします。足りない色の光を逆にたどり、中央の穴に合わせます。",
      hint:"光源と測定点を結ぶと、どの光を遮る必要がありますか。1 枚で異なる点に向かう光を同時に遮ることがあります。",
      why:"色の影は入射光の一部が欠けて生じます。遮光板をすべて外すと、3 点はまだ違う色に見えますか。",
      axes:[
        {label:"左の遮光板",choices:seq(4,-4)},{label:"右の遮光板",choices:seq(4,1),start:3}
      ],
      action:"幕を照らす",
      motion:{ms:2800,labels:["光源を出発","遮光板を確認","3 色を読む"]},
      aim(x,y,q,g){
        if(g.x<240)return [0,clamp((x-X(-4))/41,3)];
        return [1,clamp((x-X(1))/41,3)];
      },
      judge([a,b]){
        const got=read(a,b),i=got.findIndex((s,k)=>s!==goal[k]);
        return [i<0,got.join(" · ")+"。"+(i<0?"3 点とも光の組み合わせが一致しました。":("第 "+(i+1)+" 点では"+(got[i].length>goal[i].length?"余分な光が届いています。":got[i].length<goal[i].length?"光が不足しています。":"色の組み合わせが異なります。")))];
      },
      draw({L,W,R,C,ink,dim,steel,gold,bg},[a,b],tested,t=1){
        const got=read(a,b);
        const colors=["#ff5561","#48ef78","#5596ff"];
        L(36,94,444,94,steel,4);
        for(const z of seq(9,-4))if(z)C(X(z),94,6,bg,dim,1);
        spots.forEach((s,i)=>{
          if(tested)for(const w of samples){
            const f=visible(s,a,b,w)?t:min(.5,t);
            L(X(s),30,X(s+(w-s)*f),30+128*f,colors[i],2.5);
          }
          R(X(s)-20,9,40,30,colors[i],bg,9);W(X(s),24,"RGB"[i],bg,19);
        });
        for(const x of [a,b]){
          R(X(x)-11,78,22,32,gold,ink,6);L(X(x),87,X(x),101,bg,3);
        }
        samples.forEach((s,i)=>{
          const on=tested&&t>=1;
          R(X(s)-33,149,66,26,on?hue[got[i]]:bg,dim,5);
          W(X(s),162,on?got[i]:"?",on?bg:dim,17);
          W(X(s),187,goal[i],hue[goal[i]],17);
        });
      }
    };
  });

  // The pupil moves vertically. A comparison pin has no parallax with
  // the virtual tip only if the two lie at the same depth AND height.
  kit.field("lens-focal-measurement","凹レンズ越しに視差を追う",v=>{
    const [u,h,f]=[[36,9,-18],[24,6,-12],[30,10,-20]][v];
    const depth=u*f/(f-u),height=h*depth/u;
    const x=d=>300-6*d,y=a=>112-6*a;
    return {
      prompt:"凹レンズの焦点距離は "+f+" cm、左に "+u+" cm の位置に高さ "+h+" cm の物体があります。右目を上下に動かしても金色の針先と正立虚像の先が同じ方向に見えるようにします。針は横で直接観察し、距離はレンズから左に測ります。",
      gesture:"針を光軸に沿って左右に動かし、高さを調節します。目を動かして二つの視点から光線を逆に延長します。",
      hint:"虚像は物体と同じ側にあります。薄レンズの式で負の像距離を求め、倍率から像の高さを計算します。一方向だけの確認で十分ですか。",
      why:"目を動かしても相対的にずれなければ、2 点の奥行きは同じです。凸レンズで正立虚像をつくるには、どこに物体を置きますか。",
      axes:[
        {label:"針の距離（cm）",choices:seq(10,2,2),start:7,rail:true},
        {label:"針の高さ（cm）",choices:seq(7,1),start:5,rail:true}
      ],
      action:"視点を変える",
      motion:{ms:3000,labels:["高い視点","水平の視点","低い視点"]},
      aim(px,py){return [[0,clamp((x(2)-px)/12,9)],[1,clamp((y(1)-py)/6,6)]];},
      judge([d,a]){
        const dErr=depth-d,hErr=a-height;
        return [eq(dErr,0)&&eq(hErr,0),"v = −"+fmt(depth)+" cm · m = "+fmt(height/h)+"。"+(!eq(dErr,0)?dErr>0?"針をレンズから遠ざけてください。":"針をレンズに近づけてください。":eq(hErr,0)?"両方の視点で一致しました。":hErr>0?"針先が高すぎます。":"針先が低すぎます。")];
      },
      draw({L,C,A,R,P,W,blue,gold,steel,dim,mint,bg,ink},[d,a],tested,t=1){
        const eye=tested?54+t*116:112;
        L(30,112,460,112,dim,2,true);
        for(const i of seq(10,2,2))L(x(i),116,x(i),127,dim,1);
        const side=seq(31).map(i=>[5+8*((i-15)/15)**2,41+i*142/30]);
        P([...side.map(([w,y])=>[300-w,y]),...side.reverse().map(([w,y])=>[300+w,y])],blue,2,"#173849",true);
        A(x(u),112,x(u),y(h),blue,5);
        W(x(u),32,h+" cm",blue,17);
        if(tested){
          const ray=(e,faded)=>{
            const l=y(height)+(e-y(height))*6*depth/(138+6*depth);
            P([[x(u),y(h)],[300,l],[438,e]],faded?steel:mint,2);
            L(x(depth),y(height),300,l,faded?dim:mint,2,true);
          };
          if(t>0)ray(54,true);
          ray(eye,false);
        }
        R(x(d)-10,112,20,9,gold,bg);
        L(x(d),112,x(d),y(a),gold,3);C(x(d),y(a),5,gold,bg,1);
        L(x(d),y(a),438,eye,gold,1,true);
        C(439,eye,12,ink,dim);C(433,eye,6,bg);
        W(170,154,d+" cm × "+a+" cm",gold,18);
        W(390,22,"f = "+f+" cm",ink,17);
      }
    };
  });

  kit.field("resistors","ヒーターの短絡クリップ",v=>{
    const [idle,heat,limit]=[[5,6,3.5],[7.2,10,5.9],[12.8,14,7]][v];
    const ohms=[2,4,6,8],volts=seq(7,6,2);
    const watts=(u,b)=>ohms.map(r=>r===b?0:r*(u/(20-b))**2);
    const sum=(u,b)=>u*u/(20-b);
    const loc=i=>126+i*92;
    return {
      prompt:"4 枚のヒーターを直列につなぎ、抵抗を Ω で示しています。電圧を一つ選び、予熱時の合計を "+idle+" W にします。急速加熱では 1 枚を短絡して合計を "+heat+" W 以上にしてください。どちらでも 1 枚の上限は "+limit+" W で、抵抗は一定です。",
      gesture:"迂回させる 1 枚にクリップを移し、左の電源をドラッグします。通電すると上のグラフで各電力と定格を比べられます。",
      hint:"予熱では全抵抗から電圧を決めます。急速加熱で残る 3 枚は同じ電流です。I²R が最大になるのはどれですか。",
      why:"短絡すると合成抵抗が下がり、残りの電流が増えます。合計電力が十分でも 1 枚だけ定格を超えることがあります。並列なら各電力は何で決まりますか。",
      axes:[{label:"短絡（Ω）",choices:ohms,start:3},{label:"電圧（V）",choices:volts,start:4,rail:true}],
      action:"急速加熱に切替",
      motion:{ms:3200,labels:["予熱回路","クリップを下ろす","各電力を確認"]},
      aim(x,y,q,g){
        return g.x<79?[1,clamp((150-y)/18,6)]:[0,clamp((x-loc(0))/92,3)];
      },
      judge([b,u]){
        const p=sum(u,0),w=sum(u,b),peak=max(...watts(u,b),...watts(u,0));
        return [eq(p,idle)&&w>=heat&&peak<=limit,"P = "+fmt(p)+" → "+fmt(w)+" W · max = "+fmt(peak)+" W。"+(!eq(p,idle)?"予熱時の合成抵抗から確認してください。":peak>limit?"過負荷のヒーターがあります。残りの最大抵抗を確認してください。":w<heat?"急速加熱の合計電力が不足しています。":"両方とも動作範囲に入りました。")];
      },
      draw({L,R,C,W,P,steel,blue,mint,gold,red,ink,dim,bg},[b,u],tested,t=1){
        const closed=tested&&t>=.5,at=loc(ohms.indexOf(b));
        const power=watts(u,closed?b:0),scale=54/max(1.6*limit,...power);
        const y=tested?148-34*min(1,max(0,(t-.3)*5)):148;
        R(18,33,39,130,bg,steel);
        for(const i of volts)L(18,150-(i-6)*9,35,150-(i-6)*9,dim,2);
        R(22,144-(u-6)*9,31,12,blue);W(38,182,u+" V",blue,18);
        P([[59,110],[82,110],[82,114],[448,114],[448,184],[67,184],[67,141],[58,141]],dim,2);
        if(tested)L(83,80-limit*scale,447,80-limit*scale,gold,1.5,true);
        ohms.forEach((r,i)=>{
          const x=loc(i),off=closed&&r===b,c=off?steel:tested&&power[i]>limit?red:ink;
          if(tested&&power[i])R(x-13,80-power[i]*scale,26,power[i]*scale,power[i]>limit?red:mint,"none",2);
          W(x,13,tested?fmt(power[i])+" W":"—",tested?ink:dim,17);
          R(x-26,98,52,32,bg,c,6);W(x,114,r,c,19);
        });
        P([[at-36,y],[at-36,y+20],[at+36,y+20],[at+36,y]],gold,5);
        for(const d of [-36,36])C(at+d,y,5,gold);
      }
    };
  });

  // A printed row of electrodes defines a calibrated, piecewise constant
  // induction signal. Ground is the only way charge enters the moving pad.
  kit.field("electrostatic-induction","誘導印刷機の接地期間",v=>{
    const [plates,target,flow]=[[[1,3,2,-1,-3,0],3,7],[[-2,4,1,-2,3,0],2,10],[[2,-1,-3,2,1,0],-1,3]][v];
    const pos=i=>49+76*i;
    const run=(a,b,n=6)=>{
      let q=0,total=0;
      for(let i=min(a,b);i<=min(max(a,b),n);i++){
        total+=abs(q+plates[i]);q=-plates[i];
      }
      return {q,total};
    };
    return {
      prompt:"中性の印刷ヘッドが 6 地点を順に通ります。接地中の電荷は表示値と逆符号の値（nC）になり、外すと保たれます。両端を含む連続した接地区間を選び、最後の電荷は "+target+" nC、接地線を流れる電荷の絶対値の合計は "+flow+" nC。",
      gesture:"上下の接点で接地する区間を挟みます。交差しても構いません。先に通る方で接地します。",
      hint:"最後に接地する場所から考えます。電荷の変化量の絶対値を毎回記録し、向きが逆でも相殺しません。",
      why:"最終電荷は最後の接地時の誘導で決まります。電荷が往復すると絶対値の合計は増えます。どの値なら途中の違いを区別できますか。",
      axes:["A","B"].map((s,i)=>({label:s+" · "+"地点番号",choices:seq(6).map(j=>[j,String(j+1)]),start:i*5})),
      action:"6 地点を通過",
      motion:{ms:3900,labels:["中性のヘッド","3 地点を通過","電極を離れる"]},
      aim(x,y,q,g){return [g.y<95?0:1,clamp((x-49)/76,5)];},
      judge([a,b]){
        const {q,total}=run(a,b);
        return [q===target&&total===flow,"Q = "+q+" nC · Σ|ΔQ| = "+total+" nC。"+(q!==target?"接地を外したときの極性と電荷を確認してください。":total===flow?"二つの電荷の記録が復元できました。":total>flow?"最終電荷は一致しましたが、往復が多すぎます。":"最後は一致しましたが、途中の移動が足りません。")];
      },
      draw({L,C,R,W,blue,gold,dim,steel,mint,ink,red,bg},[a,b],tested,t=1){
        const first=min(a,b),last=max(a,b),now=Math.floor(t*6-.48);
        const {q,total}=run(a,b,now);
        L(34,134,448,134,steel,5);L(pos(a),134,pos(b),134,gold,5);
        plates.forEach((u,i)=>{
          const on=i>=first&&i<=last,x=pos(i);
          R(x-30,44,60,34,bg,on?gold:steel);
          W(x,61,u>0?"+"+u:u,u===0?dim:u>0?red:blue,19);
          C(x,134,on?6:4,on?gold:dim);
        });
        for(const [x,y,k] of [[pos(a),22,"A"],[pos(b),153,"B"]]){
          C(x,y,15,gold);W(x,y,k,bg,17);
        }
        if(tested){
          const x=pos(t*6-.5),on=now>=first&&now<=last;
          if(on)L(x,106,x,134,mint,3);
          R(max(2,min(422,x-28)),92,56,27,on?mint:steel,dim);
          W(max(30,min(450,x)),105,q,on?bg:ink,18);
        }
        W(240,184,tested?"Q = "+q+"  ·  Σ|ΔQ| = "+total+" nC":"Q = 0 nC",ink,17);
      }
    };
  });

  kit.field("wire-resistivity","伸線機の送り出しローラー",v=>{
    const [before,cold,hot]=[[16,25,28],[12,27,32.4],[16,49,52.92]][v];
    const value=(u,temp)=>before*(u/40)**2*(1+.004*(temp-20));
    const wheel=(u,r)=>[174+r*sin(turn((u-60)*6)),96-r*cos(turn((u-60)*6))];
    return {
      prompt:"送り込みは 40 cm/s。定常状態で体積は一定です。同じ材料が 20°C で "+before+" Ω から "+cold+" Ω になり、温度調節後は "+hot+" Ω です。熱膨張や加工による抵抗率の変化は無視し、20°C を基準に 1°C ごとに 0.4% ずつ増えます。",
      gesture:"金色の針で送り出し速度を変え、右の温度計で温度を調節します。再生時に同じ材料の長さと太さを比べます。",
      hint:"同じ時間に両端を通る体積は等しくなります。送り出し速度が 2 倍なら、長さと断面積はどう変わりますか。",
      why:"長さは速さの比だけ増え、断面積は逆比例して減るため、どちらも抵抗を増やします。伸びで抵抗率も変化するなら、温度を特定できますか。",
      axes:[
        {label:"送り出し（cm/s）",choices:seq(9,40,5),start:1,rail:true},
        {label:"温度調節（°C）",choices:seq(7,20,10),start:0,rail:true}
      ],
      action:"伸線と温度調節",
      motion:{ms:3300,labels:["元の長さ","長く細くなる","温度を変える"]},
      aim(x,y,q,g){
        const a=atan2(x-174,96-y)*180/PI;
        if(g.x>361)return [1,clamp((156-y)/20,6)];
        return [0,clamp(a/30+4,8)];
      },
      judge([u,temp]){
        const a=value(u,20),b=value(u,temp);
        return [eq(a,cold)&&eq(b,hot),fmt(a)+" Ω → "+fmt(b)+" Ω。"+(!eq(a,cold)?"まず 20°C の値を確認してください。断面積の変化を入れましたか。":eq(b,hot)?"線径と温度の効果が一致しました。":b>hot?"伸ばす倍率は合っていますが、温度が高すぎます。":"伸ばす倍率は合っていますが、温度が低すぎます。")];
      },
      draw({A,L,C,R,P,W,steel,mint,red,gold,ink,dim,bg,blue},[u,temp],tested,t=1){
        const ratio=tested?1+(u/40-1)*min(1,2*t):u/40;
        const current=tested?20+(temp-20)*max(0,2*t-1):temp;
        C(174,96,46,steel,bg);C(174,96,38,bg,dim);
        P(seq(41,40).map(k=>wheel(k,65)),dim,2);
        for(const d of seq(9,40,5))L(...wheel(d,57),...wheel(d,70),d===u?gold:dim,3);
        L(174,96,...wheel(u,62),gold,4);C(...wheel(u,62),7,gold,bg);
        C(174,96,21,bg,steel);W(174,96,u,ink,18);
        W(54,53,"40",blue,17);
        A(27,84,80,84,blue,4);
        const wire=(h,y,w,c)=>{
          R(40,y-h/2,w,h,c,bg,2);L(47,y-h*.23,32+w,y-h*.23,ink,1.2);
          for(const x of [40,40+w])L(x,y-h/2-4,x,y+h/2+4,ink,2);
        };
        wire(18/sqrt(ratio),172,150*ratio,current>20?red:mint);
        R(386,26,32,138,bg,steel);
        R(394,156-2*(current-20),16,6+2*(current-20),red);
        for(const n of seq(7,20,10))L(418,196-2*n,433,196-2*n,n===temp?gold:dim,2);
        W(405,183,fmt(current)+"°C",ink,17);
        if(tested)W(303,29,fmt(value(40*ratio,current))+" Ω",mint,18);
        else W(303,29,"cm/s",dim,18);
      }
    };
  });

  kit.field("lorentz","2 本の粒子線の速度選別器",v=>{
    const [q,u,ref]=[[1,40,-400],[-1,30,-200],[1,20,500]][v];
    const volts=seq(25,-24,2),fields=[-60,-50,-40,-30,-20,20,30,40,50,60];
    const force=(a,b,speed)=>q*(100*a-speed*b);
    const col=i=>271+40*(i%5);
    return {
      prompt:(q>0?"正":"負")+"の粒子が右に進みます。極板間隔は 1 cm。上板を基準に下板の電圧と紙面に垂直な磁場を調節し、"+u+" km/s の粒子を直進させます。もう一方は 10 km/s 速く、入った瞬間の合力は"+(ref>0?"上":"下")+"向きで 1 C 当たり "+abs(ref)+" N にします。⊙ が正、⊗ が負です。",
      gesture:"左の電圧の印を上下に動かします。右の磁場の印で向きと強さを選びます。列は順に 20～60 mT です。",
      hint:"遅い方で二つの力をつり合わせます。速度を増やすと変わるのは磁場からの力です。速い方で増えた力から磁場を逆算します。電荷の符号にも注意してください。",
      why:"直進する速さは場の強さの比で決まります。両方の場を反転しても遅い方は直進します。速い方はどちらに曲がりますか。",
      axes:[
        {label:"下板の電位差（V）",choices:volts,start:12,rail:true},
        {label:"磁場（mT）",choices:fields,rail:true,start:5}
      ],
      action:"各粒子線の力を測る",
      motion:{ms:3200,labels:["入った瞬間","遅い方の合力","速い方の合力"]},
      aim(x,y,q,g){
        if(g.x<243)return [0,clamp((166-y)/5.5,24)];
        const k=20+10*clamp((x-271)/40,4);
        return [1,fields.indexOf(y<100?k:-k)];
      },
      judge([a,b]){
        const one=force(a,b,u),two=force(a,b,u+10);
        return [one===0&&two===ref,"Fᵧ / |q| = "+one+"、"+two+" N/C。"+(one?"上向きが正です。遅い方で電場と磁場からの力をつり合わせてください。":two===ref?"遅い方が直進し、速い方の合力も一致しました。":two*ref<0?"直進速度は合っていますが、速い方の向きが逆です。":"速い方の力の大きさが異なります。磁場の強さを確認してください。")];
      },
      draw({R,W,L,A,C,blue,mint,red,gold,dim,steel,ink,bg},[a,b],tested,t=1){
        const i=t>.5?1:0,s=u+10*i,scale=.012,show=min(1,2*t-i);
        for(const h of [0,1])R(22,26+140*h,207,8,!a?steel:h===(a>0?1:0)?red:blue);
        W(127,186,a+" V",ink,17);
        L(34,34,34,166,dim,2);
        C(34,100-2.75*a,8,gold,bg);
        C(83,100,13,q>0?red:blue);W(83,100,q>0?"+":"−",bg,20);
        A(101,100,130,100,ink,2);
        if(tested){
          for(const [x,m,c] of [[148,q*100*a,red],[172,-q*s*b,blue],[207,force(a,b,s),mint]]){
            C(x,100,3,c);A(x,100,x,100-show*scale*m,c,4);
          }
          W(91,55,s+" km/s",ink,17);
        }else W(140,64,"E   +   v × B",dim,17);
        for(const f of fields){
          const x=col(abs(f)/10-2),y=f>0?62:138,c=b===f?gold:dim;
          C(x,y,15,b===f?steel:bg,c,2);
          if(f>0)C(x,y,4,c);
          else for(const k of [-1,1])L(x-8,y+8*k,x+8,y-8*k,c,2);
          if(f>0)W(x,100,f,ink,17);
        }
        W(351,21,b+" mT",gold,18);
        for(const [x,s,c] of [[274,"Fᴇ",red],[345,"Fʙ",blue],[420,"Σ F",mint]])W(x,183,s,c,18);
      }
    };
  });

  kit.field("compass-field","3 個の方位磁針から埋設線を探る",v=>{
    // East x north = up. Project the field onto the horizontal plane
    // before combining it with the northward background.
    const [amps,h0,b0]=[[18,10,-5],[-24,20,15],[15,15,-15]][v];
    const sites=[-15,0,15],X=x=>240+x*7,Y=y=>89+3*y;
    const read=(b,h,I=amps)=>sites.map(x=>atan2(20*I*h/(h*h+(x-b)**2),30)*180/PI);
    const target=read(b0,h0).map(x=>Number(x.toFixed(1)));
    return {
      prompt:"長い直線電流は"+(amps>0?"北向きに":"南向きに")+" "+abs(amps)+" A。地磁気は北向きに 30 μT です。西から東に 15 cm 間隔で置いた水平な方位磁針の東への偏角は順に "+target.join("°、")+"° です。各誤差 0.2° 以内で断面図に電線を置きます。横方向は中央が 0 です。",
      gesture:"地中の格子点に電線を動かします。縦横とも 1 目盛り 5 cm です。通電したら、上から見た 3 本の針を観察します。",
      hint:"磁場の水平成分だけを使います。水平距離 d と深さ h を cm で表すと、水平成分の大きさは 20|I|h/(h² + d²) μT です。東への偏角の正接は東向き成分を北向き成分で割った値です。",
      why:"水平な方位磁針では鉛直成分が分かりません。偏角が最大の地点は電線の真上に近い場所です。真上の 1 点だけで電流の減少と深さの増加を区別できますか。",
      axes:[
        {label:"東向き距離（cm）",choices:seq(9,-20,5),rail:true,start:4},
        {label:"埋設深さ（cm）",choices:seq(6,5,5),start:4}
      ],
      action:"埋設線を調べる",
      motion:{ms:2900,labels:["地磁気だけ","電流が半分まで上昇","3 方位を照合"]},
      aim(x,y,q,g){
        if(g.y<83)return null;
        return [[0,clamp((x-100)/35,8)],[1,clamp((y-104)/15,5)]];
      },
      judge([b,h]){
        const values=read(b,h),ok=values.every((a,j)=>abs(a-target[j])<=.2);
        return [ok,values.map(x=>x.toFixed(1)+"°").join(" · ")+"。"+(ok?"三つの偏角が一致しました。":b!==b0?"両側の偏角の大きさから左右の位置を判断してください。":"横位置が一致しました。深さを確認してください。")];
      },
      draw({C,R,L,W,A,steel,dim,bg,ink,red,blue,gold,mint},[b,h],tested,t=1){
        R(65,89,350,101,"#16283c",steel,3);
        L(65,89,415,89,mint,2);
        for(const x of seq(9,-20,5))L(X(x),89,X(x),189,steel,1);
        for(const y of seq(6,5,5))L(65,Y(y),415,Y(y),steel,1);
        const angles=read(b,h,tested?amps*t:0);
        sites.forEach((d,i)=>{
          const z=turn(angles[i]),x=X(d);
          C(x,35,23,bg,dim);
          L(x,12,x,58,steel,1,true);
          for(const k of [1,-1])A(x,35,x+k*19*sin(z),35-k*19*cos(z),k>0?red:blue,3);
          C(x,35,3,ink);
          W(x,72,tested?angles[i].toFixed(1)+"°":target[i]+"°",tested?mint:dim,17);
        });
        W(39,34,"N ↑",dim,17);W(437,34,"E →",dim,17);
        const x=X(b),y=Y(h);
        C(x,y,11,gold,bg);C(x,y,8,bg);
        if(amps<0)C(x,y,4,ink);
        else for(const d of [-1,1])L(x-5,y+5*d,x+5,y-5*d,ink,2);
        W(35,y,h,gold,17);W(448,140,b,gold,17);
      }
    };
  });

  kit.field("mutual-induction","巻き方でモーターの雑音を消す",v=>{
    const [a,b,signal]=[[2,1,2],[1,2,15],[1,-1,16]][v];
    const turns=seq(6,1),millivolts=(m,n,s)=>[a*m+b*n*s,3*m+n*s];
    return {
      prompt:"検出コイル 2 組を直列につなぎます。モーターによる A、B の 1 巻きの誘導起電力は順に "+a+"、"+b+" mV、検出パルスでは 3、1 mV。別々に測り、巻数と B の配線でモーターの信号をゼロ、パルスを +"+signal+" mV にします。負荷は無視します。",
      gesture:"上下のコイルの端を左右に引きます。交差する接続部を押して B の導線を入れ替えると、B の二つの電圧が反転します。",
      hint:"モーターの信号が同じ大きさで逆向きになるようにします。巻数を同じ倍率で増やすと検出パルスはどう変わりますか。",
      why:"逆につなぐと同じ比率の信号を打ち消せます。モーターと検出パルスで両コイルの 1 巻きの電圧比が等しいときも、分離できますか。",
      axes:["A","B"].map(s=>({label:s+" · "+"巻数",choices:turns})).concat(
        {label:"B の配線",choices:[[1,"元の配線"],[-1,"逆接続"]]}),
      action:"パルスを測る",
      motion:{ms:3300,labels:["静止時の基線","モーターの信号","検出パルス"]},
      aim(x,y,[m,n,s],g){
        if(g.x>=238&&g.x<=333)return g.first?[2,s===1?1:0]:null;
        if(g.x>333)return null;
        return [g.y<100?0:1,clamp((x-72)/26,5)];
      },
      judge([m,n,s]){
        const [u,w]=millivolts(m,n,s);
        return [!u&&w===signal,"Ⅰ = "+u+" mV · Ⅱ = "+w+" mV。"+(u?"まず 2 組の雑音が打ち消し合うか確認してください。":w===signal?"雑音が消え、検出パルスが残りました。":"雑音は消えました。巻数の比を保って調節してください。")];
      },
      draw({R,L,P,C,W,dim,gold,steel,bg,mint,blue,ink},[m,n,s],tested,t=1){
        const out=millivolts(m,n,s);
        for(const [i,z] of [m,n].entries()){
          const y=54+92*i,c=i?mint:gold;
          W(22,y,i?"B":"A",ink,18);
          R(41,y-10,188,20,steel);
          const coil=seq(24*z+1).map(k=>[46+26*k/24+4*sin(2*PI*k/24),y-25*cos(2*PI*k/24)]);
          P(coil,c,3);C(46+26*z,y-25,6,c);
          L(46+26*z,y-25,241,y-25,c,2);
          L(46,y-25,42,y+25,c,2);L(42,y+25,241,y+25,c,2);
        }
        P([[241,29],[320,29],[320,54],[345,54]],gold,2);
        P([[241,79],[331,79],[331,121],[320,121]],gold,2);
        R(248,106,72,80,bg,dim,8);
        for(const k of [-1,1]){
          const y=146+25*k;
          L(241,y,248,y,mint,2);
          L(248,y,320,146+25*k*s,bg,7);L(248,y,320,146+25*k*s,mint,3);
        }
        P([[320,171],[330,171],[330,146],[345,146]],mint,2);
        R(345,29,124,146,bg,steel);
        for(const i of [0,1]){
          const y=i?141:90,f=tested?max(0,min(1,2*t-i)):0;
          W(407,y-36,(i?"Ⅱ ":"Ⅰ ")+(f>0?out[i]:"—")+" mV",f?ink:dim,17);
          L(354,y,460,y,steel,1.5,true);
          if(f)P(seq(51).map(j=>[354+106*j*f/50,y-out[i]*.85*(j*f>10&&j*f<40?1:0)]),i?mint:blue,2.5);
        }
      }
    };
  });

  kit.field("em-spectrum","二つの星を見分ける",v=>{
    const [GHz,sep]=[[60,1.4],[75,1.7],[100,1.1]][v];
    const bands=seq(5,2),diameters=seq(9,2,.5),angle=(w,d)=>1.22*w/d;
    const rim=d=>d*12,knob=j=>35+41*j;
    return {
      prompt:"等しい強さの二つの電波源が "+sep+" mrad 離れ、どちらも "+GHz+" GHz のみ放射します。ミリ波の受信器と二つの星を分解できる最小の円形開口を選びます。レイリーの基準で c = 3 × 10⁸ m/s です。右の円は第 1 暗環です。",
      gesture:"波長を選び、左のアンテナの縁を引いて口径を変えます。一方の中心が他方の第 1 暗環上か外側にあるか確認します。",
      hint:"周波数から波長が決まります。円形開口の第 1 暗環の角半径は 1.22λ/D です。λ が mm、D が m なら結果は mrad です。",
      why:"口径を大きくすると小さな角度差を識別できます。周波数が 2 倍になると、同じ角分解能に必要な口径はどう変わりますか。",
      axes:[
        {label:"λ（mm）",choices:bands,start:0},{label:"口径（m）",choices:diameters,start:1,rail:true}
      ],
      action:"星の電波を受信",
      motion:{ms:3000,labels:["帯域を確認","第 1 暗環を測る","もう一つの星を重ねる"]},
      aim(x,y,q,g){
        if(g.x>232)return null;
        if(g.y<50)return [0,clamp((x-35)/41,4)];
        return [1,nearest(diameters.map(rim),hypot(x-117,y-121))];
      },
      judge([w,d]){
        const f=300/w,z=angle(w,d),tight=d===2||angle(w,d-.5)>sep;
        return [f===GHz&&z<=sep&&tight,fmt(f)+" GHz · "+fmt(z)+" mrad。"+(f!==GHz?"この帯域では星の電波を受信できません。":z>sep?"一方の中心が他方の第 1 暗環内にあります。":tight?"分解できる最小の口径です。":"分解できました。口径を縮めてみてください。")];
      },
      draw({R,C,L,W,blue,steel,gold,dim,ink,mint,bg},[w,d],tested,t=1){
        for(const [j,z] of bands.entries()){
          R(knob(j)-17,10,34,32,w===z?blue:bg,steel,6);
          W(knob(j),26,z,w===z?bg:ink,18);
        }
        const r=rim(d);
        for(const a of diameters)C(117,121,rim(a),"none",steel,1);
        C(117,121,r,"#122c46",blue,2);
        for(const a of [15,75,135,195,255,315]){
          L(117,121,117+r*cos(turn(a)),121+r*sin(turn(a)),dim,1.6);
        }
        for(const k of [.32,.65])C(117,121,r*k,"none",steel,2);
        C(117,121,8,gold,bg);C(117+r,121,6,blue);
        L(227,13,227,186,steel,2);
        const z=angle(w,d),scale=min(60/z,64/sep),ok=300/w===GHz;
        const a=353-scale*sep/2,b=353+scale*sep/2;
        W(353,19,sep+" mrad",ink,18);L(a,39,b,39,dim,2);
        for(const x of [a,b])L(x,33,x,47,dim,2);
        if(tested&&ok){
          for(const [j,x] of [a,b].entries()){
            const k=min(1,max(0,2*t-j)),c=j?gold:mint;
            if(k>0){
              C(x,106,k*z*scale,"none",c,2);
              C(x,106,5,c,bg);
            }
          }
        }
        if(tested&&!ok){
          const x=f=>257+1.9*(f-50),sweep=50+100*t;
          L(257,111,447,111,dim,2);
          for(const j of bands)C(x(300/j),111,4,bg,dim);
          L(x(GHz),83,x(GHz),139,gold,2,true);
          C(x(300/w),111,8,blue,bg);L(x(sweep),93,x(sweep),129,mint,2);
          W(353,62,GHz+" GHz",gold,17);
        }
        W(353,182,tested?(ok?fmt(z)+" mrad":fmt(300/w)+" GHz"):"? GHz",mint,18);
      }
    };
  });

  // View the circular orbit from above. The observer is below the diagram.
  // Positive recessional speeds displace the same line to longer wavelengths.
  kit.field("spectroscopy","2 本の線で連星の重心を探す",v=>{
    const [short,long]=[[599.2,600.4],[599.6,601.2],[599.4,600.6]][v];
    const mass=[.5,1,1.5,2,3],speeds=seq(10,200,100);
    const center=r=>38+152/(1+r);
    const shifts=(r,u,p=1)=>[-2*u*p/(1+r)/1000,2*r*u*p/(1+r)/1000];
    return {
      prompt:"円軌道の連星で重心は静止しています。同じ 600 nm の吸収線が最も離れたときの波長は "+short+"、"+long+" nm で A が接近中です。質量比と相対速度の大きさを調べます。低速近似で c = 300000 km/s、各許容誤差は 0.01 nm です。",
      gesture:"星を結ぶ線上で重心を動かし、下の速度の矢印を調節します。観測者は図の下方です。右で吸収線の実測と予測を比べます。",
      hint:"波長変化を 600 nm で割ると、遠ざかる速度を光速で割った値です。両星の運動量は打ち消し合い、速い星ほど重心から離れています。",
      why:"線の間隔から視線方向の相対速度が分かります。連星の軌道が正面を向き、円盤のように見えても同じように線が分かれますか。",
      axes:[
        {label:"mᴀ / mʙ",choices:mass,start:2},
        {label:"相対速度の大きさ（km/s）",choices:speeds,rail:true,start:1}
      ],
      action:"分裂を追う",
      motion:{ms:3600,labels:["2 本が重なる","分離中","最大の分裂"]},
      aim(x,y,q,g){
        if(g.y<136)return [0,nearest(mass.map(center),x)];
        return [1,clamp((x-42)/17,9)];
      },
      judge([r,u]){
        const [a,b]=shifts(r,u),ok=abs(a+600-short)<=.01&&abs(b+600-long)<=.01;
        return [ok,(600+a).toFixed(3)+"、"+(600+b).toFixed(3)+" nm。"+(ok?"両方の中心が誤差内に入りました。":!eq(b-a,long-short)?"まず線の間隔を見て相対速度を調節してください。":"間隔が合いました。両星の速度の配分を調節してください。")];
      },
      draw({L,C,W,R,A,blue,red,dim,ink,mint,gold,steel,bg},[r,u],tested,t=1){
        const angle=tested?PI/2*(1-t):0,z=center(r);
        // Keep the barycentre fixed, with both stars inside the orbit pane.
        const orbit=(d,a)=>[115+d*.52*cos(a),73+d*.52*sin(a)];
        if(!tested){
          L(38,72,190,72,steel,4);
          for(const d of mass)L(center(d),60,center(d),84,dim,2);
          C(z,72,9,gold,bg);
          for(const [x,c,name] of [[38,blue,"A"],[190,red,"B"]]){
            C(x,72,11,c,bg);W(x,44,name,c,19);
          }
        }else{
          const a=orbit(38-z,angle),b=orbit(190-z,angle);
          L(...a,...b,steel,2);C(115,73,5,gold);
          C(...a,7,blue);C(...b,7,red);
        }
        L(40,159,196,159,steel,3);
        const tip=42+17*(u-200)/100;
        if(tip>42)A(42,159,tip,159,mint,3);
        C(tip,159,7,mint);
        W(118,183,u+" km/s",ink,17);
        L(222,15,222,185,steel);
        const X=d=>351+d*60;
        for(const j of [0,1]){
          const y=42+77*j;
          R(242,y,218,35,"#233548",dim);
          R(245,y+2,212,31,"#f69148","none",0);
          const d=j?shifts(r,u,cos(angle)):[short-600,long-600];
          if(!j||tested)for(const h of d)R(X(h)-2,y+2,4,31,bg,"none",0);
          W(351,y-18,j?"A + B":"λ (nm)",dim,17);
        }
        for(const z of [-1,0,1]){
          L(X(z),155,X(z),165,dim,2);
          W(X(z),182,z+600,ink,17);
        }
      }
    };
  });

  // Use energy units of eV. The dimensionless flight time absorbs m and
  // the plate spacing. Stop tracking at the first encounter with a plate.
  kit.field("bohr-hydrogen","指定の準位の電子を通す",v=>{
    const n0=[3,4,2][v],levels=[2,3,4,5],photons=seq(16,.25,.25),gates=seq(9,0,.25);
    const energy=(e,n)=>e-13.6/n**2;
    const enters=(e,u,n)=>energy(e,n)>u;
    const first=photons.find(e=>energy(e,n0)>0);
    const X=e=>70+23*e,Y=u=>173-72*u;
    return {
      prompt:"4 本の水素原子線は n = 2～5 にあります。選べる最小の光子エネルギーで n ≥ "+n0+" をすべて電離させ、さらに n ≥ "+(n0+1)+" がすべて通る最大の逆電圧を選びます。電子は電気力線に沿って電極に向かいます。反跳は無視します。",
      gesture:"左で光子エネルギーを左右に変え、右で逆電圧を上げます。電子が残る準位と途中で戻る電子を確認します。",
      hint:"電離エネルギーは 13.6/n² eV です。残りが運動エネルギーになります。電極を通過するには eV で表した運動エネルギーが電圧のボルト数より大きい必要があります。",
      why:"高い準位ほど束縛が弱く、同じ光で運動エネルギーが多く残ります。初めから逆電圧がかかっていると、信号がなければ電離していないと言えますか。",
      axes:[
        {label:"光子（eV）",choices:photons,start:1,rail:true},
        {label:"逆電圧（V）",choices:gates,start:0,rail:true}
      ],
      action:"水素原子線に照射",
      motion:{ms:3900,labels:["光子の入射","電離と減速","到着または反転"],mid:.44},
      aim(x,y,q,g){
        if(g.x<198)return [0,nearest(photons,(x-70)/23)];
        if(g.x>350)return [1,nearest(gates,(173-y)/72)];
        return null;
      },
      judge([e,u]){
        const ions=levels.filter(n=>energy(e,n)>0),passed=ions.filter(n=>enters(e,u,n));
        const fits=enters(e,u,n0+1),highest=u===2||!enters(e,u+.25,n0+1);
        return [e===first&&fits&&highest,"電離 n = "+(ions.join("/")||"—")+" · "+"通過 n = "+(passed.join("/")||"—")+"。"+(e<first?"指定の準位から電子がまだ出ていません。":e>first?"より低い光子エネルギーでも電離できます。":!fits?"必要な電子まで逆電圧で止まりました。":!highest?"さらに逆電圧を上げられます。":"二つのしきい値を見つけました。")];
      },
      draw({L,R,W,C,A,blue,mint,red,gold,dim,steel,ink,bg},[e,u],tested,t=1){
        R(185,16,198,168,"#12253d",steel);
        L(437,29,437,173,dim,3);C(437,Y(u),9,gold,bg);
        for(const [i,n] of levels.entries()){
          const y=34+i*44,k=energy(e,n),sent=tested&&t>=.25;
          const time=tested?4.05*max(0,(t-.25)/.75):0;
          const passed=enters(e,u,n),speed=sqrt(max(0,k));
          const at=passed?1/(speed+sqrt(k-u)):0;
          const caught=sent&&passed&&time>=at;
          const d=caught?1:min(1,max(0,2*speed*time-u*time*time));
          W(28,y,"n"+n,ink,17);
          L(185,y,383,y,steel,1,true);
          R(386,y-14,12,28,caught?mint:steel,dim);
          C(185,y,10,bg,sent&&k>0?red:dim,2);
          C(185+198*d,y,6,caught?mint:blue,bg,1);
          if(!sent){
            const x=X(e)+(185-X(e))*(tested?4*t:0);
            A(x-21,y,x,y,gold,3);
          }else if(k>0)L(196,y+11,196+180*(passed?1:k/u),y+11,mint,2);
        }
        if(!tested)L(X(e),14,X(e),170,gold,1,true);
        W(72,183,e+" eV",gold,17);
      }
    };
  });

  kit.field("mass-energy","二つの光子の系の質量",v=>{
    const [e,rest,pc]=[[3,5.196,3],[4,4.899,5],[2,2.828,5.292]][v],energies=seq(6,1),angles=seq(13,0,15);
    const measure=(w,d)=>{
      const p=hypot(e+w*cos(turn(d)),w*sin(turn(d)));
      return [sqrt(max(0,(e+w)**2-p*p)),p];
    };
    const point=(w,d)=>[116+15*w*cos(turn(d)),132-15*w*sin(turn(d))];
    return {
      prompt:"光子 A は右向きでエネルギーは "+e+" eV。もう一つの光子のエネルギーと向きを選び、系全体で Mc² = "+rest+" eV、全運動量の大きさと c の積を "+pc+" eV にします。誤差は各 0.01 eV 以内です。光子間の相互作用はありません。",
      gesture:"金色の運動量の矢印を回し、原点から伸縮します。右図で運動量を合成し、エネルギーと運動量から系の質量を求めます。",
      hint:"1 個の光子は pc がエネルギーと等しくなります。まず E² = (pc)² + (Mc²)² から全エネルギー E を求め、運動量ベクトルの和から角度を求めます。",
      why:"各光子の静止質量はゼロです。向きの違う運動量は部分的に打ち消し合うため、系の質量はゼロより大きくなり得ます。系の質量もゼロになるのはどんな配置ですか。",
      axes:[
        {label:"B（eV）",choices:energies,start:1},
        {label:"なす角（°）",choices:angles,start:2,rail:true}
      ],
      action:"四元運動量を合成",
      motion:{ms:3300,labels:["二つの光子","空間運動量の合成","系の質量を求める"]},
      aim(x,y,q,g){
        if(g.x>232)return null;
        return [[0,clamp(hypot(x-116,max(0,132-y))/15-1,5)],[1,clamp(atan2(max(0,132-y),x-116)*12/PI,12)]];
      },
      judge([w,d]){
        const [m,p]=measure(w,d),ok=abs(m-rest)<=.01&&abs(p-pc)<=.01;
        return [ok,"E = "+(e+w)+" eV · pc = "+fmt(p)+" eV · Mc² = "+fmt(m)+" eV。"+(ok?"エネルギーと運動量が一致しました。":abs(hypot(rest,pc)-e-w)>.01?"先に二つの光子の全エネルギーを確認してください。":p>pc?"全運動量が大きすぎます。向きをもう少し開いてください。":"ベクトルが打ち消し合いすぎています。")];
      },
      draw({P,A,L,C,W,steel,dim,gold,blue,mint,bg,ink},[w,d],tested,t=1){
        const [m,p]=measure(w,d),[x,y]=point(w,d);
        for(const n of energies)P(seq(49,0,3.75).map(a=>point(n,a)),steel,1.25);
        L(18,132,215,132,dim,1);
        A(116,132,...point(e,0),blue,4);A(116,132,x,y,gold,3);
        C(x,y,6,gold,bg);C(116,132,4,ink);
        W(116,171,w+" eV · "+d+"°",gold,18);
        L(230,16,230,185,steel,2);
        if(!tested){
          W(351,75,"E = "+(e+w)+" eV",ink,19);
          W(351,120,"Mc² = ?",dim,19);
          return;
        }
        const first=min(1,t*2),last=max(0,t*2-1);
        const px=310+13.5*e,dx=13.5*w*cos(turn(d)),dy=-13.5*w*sin(turn(d));
        A(310,107,px,107,blue,3);A(px,107,px+dx*first,107+dy*first,gold,3);
        if(first===1)A(310,107,px+dx,107+dy,mint,2);
        W(355,137,"pc = "+(first===1?fmt(p):"?")+" eV",mint,17);
        L(260,165,260+15*m*last,165,blue,5);
        W(355,185,"Mc² = "+(last===1?fmt(m):"?")+" eV",ink,17);
      }
    };
  });

})(window.ProbeLab);
