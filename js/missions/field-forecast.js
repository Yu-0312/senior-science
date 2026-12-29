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
  kit.field("terminal-velocity","沉降管裡的篩選器",v=>{
    const [r,t,lo,hi,bar]=[[2,8,6,10,20],[1,12,10,17,51],[3,6,3,9,12]][v];
    const radii=[1,2,3,4], size=x=>12+7*x;
    const travel=a=>t*(a/r)**2;
    const inside=a=>travel(a)>=lo&&travel(a)<=hi;
    const column=i=>i?350:128;
    const ref=["Ⅰ","Ⅱ"];
    return {
      prompt:"黏液中兩列小球都已達終速，材質相同，阻力正比於半徑與速率的乘積。半徑 "+r+" mm 的球每分鐘沉 "+t+" mm。左球要落在深 "+lo+"～"+hi+" mm 的綠窗，右球要穿過綠窗且深度不超過 "+bar+" mm。計時一分鐘。",
      gesture:"在左右圓盤由內向外拖，改變各球的半徑。按下計時，讀取兩個深度。",
      hint:"扣除浮力後，向下的力和體積成正比。把半徑加倍，向下的力和同速阻力各會變成幾倍？",
      why:"終速時阻力平衡有效重力。半徑加倍使體積變為八倍，同速阻力只變為兩倍，所以終速變為四倍。換成更黏的液體，原本穿過視窗的球會怎樣？",
      axes:ref.map((s,i)=>({label:s+" r (mm)",choices:radii,start:i?0:3})),
      action:"沉降一分鐘",
      aim(x,y,vals,g){
        const axis=g.x<240?0:1,cx=column(axis);
        return [axis,clamp((hypot(x-cx,y-60)-19)/7,3)];
      },
      judge([a,b]){
        const ok=inside(a)&&travel(b)>hi&&travel(b)<=bar;
        return [ok,"Ⅰ ↓ "+fmt(travel(a))+" mm · Ⅱ ↓ "+fmt(travel(b))+" mm。"+(ok?"兩列已分離。":!inside(a)?(travel(a)<lo?"左球還在綠窗上方。":"左球已穿過綠窗。"):travel(b)>bar?"右球沉得太深。":"右球還未穿過下緣。")];
      },
      motion:{ms:3200,labels:["對齊零點","經過半分鐘","讀兩球的深度"]},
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

  kit.field("newton3","拼回分離前後的航照",v=>{
    const [m,n,gap,drift]=[[2,4,110,0],[5,3,100,-10],[3,1,100,20]][v];
    const shift=drift>0?"向右 "+drift+" cm/s":drift<0?"向左 "+(-drift)+" cm/s":"靜止";
    const c=(-10*m+10*n)/(m+n),x=a=>240+a*2.16;
    return {
      prompt:"兩艘模型艇在無阻力的水面用彈簧互推。起初同為"+shift+"，中心各在 −10、+10 cm。左艇 "+m+" kg、右艇 "+n+" kg。1 s 後相距 "+gap+" cm，左艇仍在左。把兩艘艇放回當時的位置。",
      gesture:"上排是起點。左右拖動下排的兩艇，對齊尺面的中心線。",
      hint:"若把兩艘艇連同彈簧一起看，互推會改變整組的動量嗎？先在跟著原速度移動的尺上分配增加的間距。",
      why:"互推的力在每一瞬間等大反向，兩艇得到相反的衝量。質心仍沿原速度走。若有一艘更重，從質心看，哪一艘會移得較遠？",
      axes:[{label:"A (cm)",choices:seq(9,-90,10),start:7,rail:true},{label:"B (cm)",choices:seq(9,10,10),start:1,rail:true}],
      action:"疊合航跡",
      aim(x,y,q,g){
        if(g.y<88)return null;
        return g.x<240?[0,clamp((x-240)/21.6+9,8)]:[1,clamp((x-240)/21.6-1,8)];
      },
      judge([a,b]){
        const delta=(m*a+n*b)/(m+n)-c-drift;
        return [b-a===gap&&eq(delta,0),"艇距 "+(b-a)+" cm。"+(b-a!==gap?"先調兩中心的間距。":eq(delta,0)?"質心沿原來的速度移動。":"質心偏"+(delta>0?"右 ":"左 ")+fmt(abs(delta))+" cm。保持間距並一起平移。")];
      },
      motion:{ms:2600,labels:["釋放彈簧","沿直線航行","比對質心"]},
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

  kit.field("apparent-weight","座椅下的壓力膠片",v=>{
    // Concave and convex bends have equal radii at the two marked points.
    const [r,m,speed]=[[10,40,6],[20,60,10],[15,50,9]][v];
    const accel=speed**2/r,down=m*(10-accel),up=m*(10+accel),force=seq(26,0,40);
    const level=n=>165-n*.13;
    return {
      prompt:"遊園車經過等半徑 "+r+" m 的坡頂和谷底，兩處速率都是 "+speed+" m/s。乘客 "+m+" kg，全程貼著座椅。還原兩枚壓力計的讀數，各允許 ±20 N。取 g = 10 m/s²。",
      gesture:"調整坡頂和谷底旁的壓力柱。兩條橫線標出靜止時的座椅支持力。",
      hint:"向心加速度總指向曲率中心。兩處重力都向下，座椅必須如何改變支持力，才能讓合力翻轉？",
      why:"坡頂時重力比支持力大，差值提供向下的向心力。谷底時支持力比重力大。若加快車速，哪一處會先感覺乘客離開座椅？",
      axes:["A","B"].map((name,i)=>({label:name+" (N)",choices:force,start:round(m/4),rail:true})),
      action:"讀取壓力膠片",
      aim(x,y,values,g){
        const i=g.x<103?0:g.x>377?1:-1;
        return i<0?null:[i,clamp((165-y)/5.2,25)];
      },
      judge([a,b]){
        const ok=abs(a-down)<=20&&abs(b-up)<=20;
        const delta=p=>fmt(abs(p/m-10));
        return [ok,"A、B 的推算加速度大小為 "+delta(a)+"、"+delta(b)+" m/s²。"+(ok?"大小接近，兩處的合力相反。":a>=10*m||b<=10*m?"檢查合力的方向。":"比較各自的加速度和 v²/r。")];
      },
      motion:{ms:2900,labels:["靜止作參考","量坡頂","量谷底"]},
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

  kit.field("pulley-system","升降塢的浮動軸",v=>{
    const [depth,offset]=[[15,2],[14,-2],[18,6]][v];
    // Vertical segments sum to 24 m. The semicircle stays the same.
    const pos=y=>21+5.45*y;
    const right=(p,a)=>24+2*p-a;
    const mark=n=>n>0?"+"+n:""+n;
    return {
      prompt:"同一條繩跨過一個能升降的滑輪，兩段鉛直的繩長合計 24 m。從屋頂向下量，右鉤 B 要停在 "+depth+" m，並且"+(offset>0?"低於":"高於")+"左鉤 A "+abs(offset)+" m。固定兩端前，絞盤會一直保持繩索拉緊。",
      gesture:"上下拖動左鉤 A 和中間的轉軸 P。金色虛線是右鉤 B 的目標。放下右鉤看看繩長是否足夠。",
      hint:"彎在輪上的半圈不會改變。想像按住左鉤，整個輪子下降 1 m，兩段直繩會各有多少長度可以重新分配？",
      why:"兩段合計是 (A − P) + (B − P)。左鉤不動，軸下降 1 m，右鉤就要下降 2 m。若改為只讓左鉤下降 1 m 呢？",
      axes:[{label:"P (m)",choices:seq(7),start:1,rail:true},{label:"A (m)",choices:seq(9,8),start:8,rail:true}],
      action:"下放右鉤",
      aim(x,y,q,g){
        return g.x<201?[1,clamp((y-21)/5.45-8,8)]:g.x<=323?[0,clamp((y-21)/5.45,6)]:null;
      },
      judge([p,a]){
        const b=right(p,a);
        return [b===depth&&b-a===offset,"B = "+b+" m · B − A = "+mark(b-a)+" m。"+(b===depth&&b-a===offset?"兩鉤都已定位。":a!==depth-offset?"先用深度差確定左鉤的位置。":b>depth?"右鉤偏低，試著把軸抬高。":"右鉤偏高，再調整轉軸。")];
      },
      motion:{ms:3000,labels:["先把索拉直","移動轉軸","調整左鉤"]},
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

  kit.field("force-time-profile","剪一段推力紀錄",v=>{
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
      prompt:"質量 "+m+" kg 的小車從原點以 "+u+" m/s 出發。連播至少兩格推力，每格 1 s，可正播或倒播。讓播放結束時的速度為 "+w+" m/s，位置為 "+goal+" m。向右為正，忽略摩擦。",
      gesture:"從要先播的力柱掃到最後一柱。往左掃會倒播，推力正負不變。下方橙線標出目標位置。",
      hint:"先讓力柱的有號面積等於所需的動量變化。如果末速對了，反向掃過相同幾格，看看播放結束時車在哪裡。",
      why:"推力的先後不影響總衝量，但越早得到的速度變化，會影響越長一段行程。試著把同一段倒過來播放，對照兩筆末速和位置。",
      axes:[{label:"先播第幾格",choices:seq(7,1),rail:true},{label:"最後一格",choices:seq(7,1),rail:true,start:2}],
      action:"播放推力",
      aim(px,y,q,g){return [[0,slot(g.x)],[1,slot(px)]];},
      judge([a,b]){
        if(b===a)return [false,"只選到一格。從一根力柱滑到另一根，至少連播兩格。"];
        const {J,speed,dx}=run(a,b);
        const note=speed!==w?(speed>w?"衝量要更偏左，檢查負力柱的面積。":"衝量要更偏右，檢查正力柱的面積。"):
          dx===goal?"速度和位置都吻合。":"末速吻合，位置還有差距。同一段倒播，哪一根力柱會先改變車速？";
        return [speed===w&&dx===goal,"J = "+J+" N·s，v = "+speed+" m/s，x = "+dx+" m。"+note];
      },
      motion:{ms:3900,labels:["推力接通","比較正負面積","推力關閉"]},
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

  kit.field("power-lab","纜車站的傳動輪",v=>{
    const [power,torque,limit]=[[24,3.2,12],[32,3.6,12],[48,6.4,9]][v];
    const radii=[5,8,10,12,15],rates=seq(11,2),theta=w=>turn(-210+(w-2)*24);
    const radius=r=>r*4.25,margin=.01;
    return {
      prompt:"理想捲筒以 40 N 的恆力等速拉動纜索。選半徑和角速度，使輸出恰為 "+power+" W。馬達只能負荷 "+torque+" N·m 以下，轉速不可超過 "+limit+" rad/s。",
      gesture:"從輪心拖出纜索半徑，轉動右邊速度旋鈕。纜索和輪緣無相對滑動。",
      hint:"想像捲筒轉過一弧度，纜索前進多遠？先用功率反推線速度，再檢查需要的力矩。",
      why:"此處 P = Fv = τω。大輪可用較低角速度送出相同長度的纜索，代價是力矩較大。若驅動器怕過熱而限制力矩，你會換哪種輪？",
      axes:[{label:"r (cm)",choices:radii,start:2},{label:"ω (rad/s)",choices:rates,rail:true,start:2}],
      action:"試車",
      aim(x,y,q,g){
        if(g.x<236)return [0,nearest(radii,hypot(x-108,y-96)/4.25)];
        let a=atan2(y-98,x-353)*180/PI;
        if(a>90)a-=360;
        return [1,clamp((a+210)/24,10)];
      },
      judge([r,w]){
        const t=r*.4,p=t*w;
        return [abs(p-power)<margin&&t<=torque+margin&&w<=limit,"P = "+fmt(p)+" W · τ = "+fmt(t)+" N·m。"+(w>limit?"角速度超過上限。":t>torque+margin?"馬達帶不動這個半徑。":abs(p-power)<margin?"纜索穩定前進。":p>power?"纜索太快。":"纜索太慢。")];
      },
      motion:{ms:2200,labels:["啟動捲筒","看輪緣的移動","讀出線速度"]},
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

  kit.field("wind-turbine","山口的三陣風",v=>{
    const wind=[[9,5,7],[5,8,6],[6,5,10]][v],peak=[3,2,4][v],needed=[16.5,16,21.5][v];
    const powers=(a,r)=>wind.map((u,i)=>.0008*r*r*(u*(abs(a-(i-1)*60)>=90?0:cos(turn(a-(i-1)*60))))**3);
    const loc=(a,r)=>[129+r*sin(turn(a)),137-r*cos(turn(a))];
    return {
      prompt:"風從 −60°、0°、60° 各吹 6 h，風速依次如圖（m/s）。固定機頭朝向，選葉長 r。發電至少 "+needed+" kWh，任一時段功率不超過 "+peak+" kW。正面風速 u 取來風投影，背風算 0。P = 0.8 r²u³ W。",
      gesture:"轉動左邊的機頭，拉長或縮短右邊的葉片。上方為 0°，順時針為正。",
      hint:"先想哪一段風最容易超出功率上限。迎風夾角 θ 讓正面風速變為風速乘 cos θ。稍微偏航，有時就能裝更長的葉片。",
      why:"功率和風速的三次方成正比，電量還要乘上各段的時間。風機只能固定朝向時，正對最強風與取得最多電量一定相同嗎？",
      axes:[{label:"朝向 (°)",choices:seq(13,-90,15),start:6,rail:true},{label:"r (m)",choices:seq(5,1,.5),start:2}],
      motion:{ms:3450,labels:["左方來風","正面來風","右方來風"]},
      action:"依序送風",
      aim(x,y,q,g){
        const bearing=atan2(x-129,max(0,137-y))*180/PI;
        return g.x<251?[0,clamp((bearing+90)/15,12)]:[1,clamp((hypot(x-362,y-91)-20)/10,4)];
      },
      judge([a,r]){
        const p=powers(a,r),e=p.reduce((s,n)=>s+6*n,0),safe=max(...p)<=peak;
        return [safe&&e>=needed,p.map(fmt).join(" / ")+" kW · "+fmt(e)+" kWh。"+(!safe?"有一段功率過高，試著偏轉機頭。":e<needed?"總電量不足，對照三段的貢獻。":"三段都在額定功率內，電量也足夠。")];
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

  kit.field("vertical-circle","切斷繩索的瞬間",v=>{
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
      prompt:"1 kg 球繫在 1.6 m 細繩上，從最低點向右射出。選初速和鬆繩角度，讓球穿過樞軸右方 4 m、高度 "+goal+" ± 0.10 m 的光閘。樞軸為零，上為正。鬆開瞬間張力須在 "+limit+" N 內。g = 10 m/s²。",
      gesture:"沿右下圓弧移動鬆開點，向下是 0°。轉右盤調初速。淡綠線是鬆開前一刻的切線。",
      hint:"先由上升的高度算出鬆開時的速率。離繩後的速度沿切線，從那一點開始才是拋體運動。",
      why:"圓弧上需要張力和重力的徑向分量共同提供向心力。鬆開不改變瞬間速度，之後只剩重力。若只看落點，能分辨是哪個角度鬆開的嗎？",
      axes:[{label:"鬆開 (°)",choices:seq(13,10,5),rail:true,start:2},{label:"v₀ (m/s)",choices:seq(6,6),start:1}],
      action:"鬆開繩索",
      motion:{ms:2800,mid:.42,labels:["最低點出發","切線飛出","通過光閘平面"]},
      aim(x,y,q,g){
        if(g.x<276)return [0,clamp((atan2(x-88,max(0,y-96))*180/PI-10)/5,12)];
        const k=seq(6).map(i=>hypot(x-dial(i,55)[0],y-dial(i,55)[1]));
        return [1,k.indexOf(min(...k))];
      },
      judge(vals){
        const {T,h}=launch(vals),ok=abs(h-goal)<=.1;
        return [ok&&T<=limit,"y = "+fmt(h)+" m · T = "+fmt(T)+" N。"+(T>limit?"張力過大，檢查鬆開時的速率。":ok?"順利穿越。":h>goal?"從目標上方通過。":"從目標下方通過。")];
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

  kit.field("satellite-orbit","衛星的第二次過頂",v=>{
    const radii=[10541,12770,16733,20270,26562,32177,34806,42164];
    const start=[2,5,9][v],gap=[8,12,24][v];
    const pos=(d,r)=>[122+r*cos(turn(d)),100-r*sin(turn(d))];
    const wrap=d=>((d+180)%360+360)%360-180;
    const rate=r=>15*(42164/r)**1.5;
    const track=r=>26+8*radii.indexOf(r);
    return {
      prompt:"赤道站每 24 h 隨地球逆時針轉一圈。順行圓軌道衛星要在 "+start+" h 後通過頭頂，接著相隔 "+gap+" h 再次過頂，中間不能多一趟。地心距離 42164 km 時週期為 24 h。角差容許 0.2°，間隔容許 0.01 h。",
      gesture:"拖曳藍星，同時換軌和設定相對站點的起始角。向右 0°，逆時針為正。圈距僅表示檔位。",
      hint:"先算每小時要多走幾度，才會在指定間隔剛好多繞地球一圈。再用週期平方與地心距離立方的關係選軌道。",
      why:"過頂間隔取決於衛星與地面轉速的差。初始角只會移動接收的時刻。若衛星和地面轉得一樣快，原先不在頭頂的衛星還能追上嗎？",
      axes:[{label:"地心距離 (km)",choices:radii,start:5,rail:true},{label:"起始角 (°)",choices:seq(24,-180,15),start:12,rail:true}],
      action:"追蹤兩次過頂",
      motion:{ms:4050,labels:["起始方位","第一個時刻","第二個時刻"]},
      aim(x,y,q,g){
        if(g.x>240)return null;
        const d=round(atan2(100-y,x-122)*12/PI);
        return [[0,clamp((hypot(x-122,y-100)-26)/8,7)],[1,(d+12)%24]];
      },
      judge([r,d]){
        const omega=rate(r)-15,interval=360/omega,error=wrap(d+omega*start);
        if(omega===0)return [false,d===0?"全程都在站點上方，沒有分開的兩次過頂。":"相對方位固定，衛星不會從上方通過。"];
        const right=abs(interval-gap)<=.01,aligned=abs(error)<=.2;
        return [right&&aligned,"間隔 "+fmt(interval)+" h · 首次角差 "+fmt(error)+"°。"+(!right?"先選相對角速度。":aligned?"兩個時間都對準了。":"保留軌道，轉動起始角。")];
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

  kit.field("torsion-pendulum","停格片裡的兩根指針",v=>{
    const [factor,twist,alpha,a,b]=[[4,1,40,2,4],[1,4,-40,.75,2.5],[9,4,60,3,7.5]][v];
    const T=6*sqrt(factor/twist),angle=t=>alpha*cos(2*PI*t/T);
    const sign=-alpha*sin(2*PI*b/T)>0?1:-1;
    const point=(k,d,r)=>[100+280*k+r*sin(turn(d)),117-r*cos(turn(d))];
    return {
      prompt:"線性扭擺原週期 6 s。轉動慣量改為原來 "+factor+" 倍，扭轉常數變成 "+twist+" 倍。指針從 "+alpha+"° 靜止釋放。還原 "+a+" s 與 "+b+" s 的角度，標出第二張的運動方向。忽略阻尼，順時針為正。",
      gesture:"轉動兩面錶的指針，把停格的角度記下來。點中央箭頭切換第二張的轉向。",
      hint:"週期和轉動慣量的平方根成正比，和扭轉常數的平方根成反比。算出各張是幾分之幾週期。通過零度時會停下嗎？",
      why:"指針的角度隨時間作餘弦變化。同一角度可能向左也可能向右，單張照片無法判斷方向。若用兩張相隔很短的照片，可以怎樣分辨？",
      axes:[a,b].map(time=>({label:time+" s (°)",choices:seq(13,-60,10),start:6,rail:true})).concat(
        {label:"轉向",choices:[[1,"↻"],[-1,"↺"]]}),
      action:"推進膠卷",
      motion:{ms:3300,mid:a/b,labels:["一起釋放","第一張停格","第二張停格"]},
      aim(x,y,[p,q,d],g){
        if(g.x>185&&g.x<295)return g.first?[2,d===1?1:0]:null;
        const side=g.x<240?0:1;
        return [side,clamp(atan2(x-100-side*280,max(0,117-y))*18/PI+6,12)];
      },
      judge([p,q,d]){
        const f=eq(p,angle(a)),g=eq(q,angle(b)),h=d===sign;
        return [f&&g&&h,"T = "+fmt(T)+" s。"+(!f?"第一張的角度不合，從釋放端開始計算相位。":!g?"第一張吻合。從同一次釋放算第二張的相位。":!h?"兩張角度都對，再看第二張向哪裡轉。":"兩次停格和轉向都吻合。")];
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

  kit.field("gas","修好有零點偏差的壓力表",v=>{
    const [k,b,cap]=[[.4,9,136],[.5,-6,160],[.25,12,90]][v];
    const meter=T=>k*T+b,place=t=>51+t*.75,level=p=>169-p*.675;
    return {
      prompt:"定量理想氣體密封在剛性容器中。錶只多了一個固定偏差，在 240 K、360 K 分別讀到 "+meter(240)+"、"+meter(360)+" kPa。推算 0 K 的外推讀數，再選實際壓力不超過 "+cap+" kPa 的最高溫度檔。",
      gesture:"上下拉左側的放大刻度校零，左右拉動溫度線。圖上的白點含固定偏差。",
      hint:"先用兩點的壓力差除以溫度差，避開固定偏差。實際壓力和絕對溫度成正比。外推線不表示氣體真的能維持到 0 K。",
      why:"零點偏差只移動整條直線，斜率不變。安全上限看實際壓力。如果連溫度計的零點也偏了，還能僅憑兩筆校準讀數辨認是哪一支錶有問題嗎？",
      axes:[{label:"零點 (kPa)",choices:seq(10,-12,3),start:4,rail:true},{label:"T (K)",choices:seq(15,260,10),start:1,rail:true}],
      action:"校準壓力表",
      motion:{ms:3000,labels:["讀兩點","外推零點","扣掉偏差"]},
      aim(x,y,q,g){
        return g.x<122?[0,clamp((159-y)/14,9)]:[1,clamp(((x-51)/.75-260)/10,14)];
      },
      judge([z,T]){
        const p=k*T;
        return [z===b&&p<=cap&&p+k*10>cap,"ΔP/ΔT = "+k+" kPa/K · P = "+fmt(p)+" kPa。"+(z!==b?"零點未對齊，試著延長兩點的連線。":p>cap?"實際壓力已超出上限。":p+k*10<=cap?"再升一檔仍在上限內。":"已校準，這是容許的最高檔。")];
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

  kit.field("heat-engine-principle","倒轉示功圖",v=>{
    const [target,limit,size]=[[150,160,6],[-160,170,6],[200,160,7]][v];
    const X=x=>47+(x-2)*46,Y=p=>159-(p-100)*1.15;
    const work=(x,p,d)=>(x-2)*(p-100)*d;
    return {
      prompt:"工質沿矩形循環，左下角是 2 L、100 kPa。"+(target>0?"每圈要對外淨做功 ":"每圈需由外界淨輸入 ")+abs(target)+" J。壓力不超過 "+limit+" kPa，體積不超過 "+size+" L。只計準靜態的壓力功。",
      gesture:"拖動示功圖的右上角，點右邊箭頭切換循環方向。橫軸 L，縱軸 kPa。",
      hint:"沿等壓線，氣體做的功等於壓力乘有正負號的體積變化。想想上下兩條邊哪條向右。1 kPa·L = 1 J。",
      why:"每圈氣體淨功等於封閉區的帶號面積。垂直段沒有體積變化。若把方向完全倒過來，淨功和內能變化各會怎麼改變？",
      axes:[{label:"V (L)",choices:seq(6,3),start:1},{label:"P (kPa)",choices:seq(9,120,10),start:4,rail:true},
        {label:"循環",choices:[[1,"↻"],[-1,"↺"]]}],
      action:"運轉一圈",
      motion:{ms:3400,labels:["左下角出發","到達對角","回到原狀"]},
      aim(x,y,[a,b,d],g){
        if(g.x>350)return g.first?[2,d===1?1:0]:null;
        return [[0,clamp((x-93)/46,5)],[1,clamp((136-y)/11.5,8)]];
      },
      judge([x,p,d]){
        const w=work(x,p,d);
        return [w===target&&p<=limit&&x<=size,"W = "+w+" J。"+(x>size||p>limit?"矩形超過容許範圍。":w===target?"帶號面積符合目標。":w*target<0?"功的方向相反，檢查高壓時是膨脹還是壓縮。":"比較高、低壓兩段的功。")];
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

  kit.field("density-lab","平衡點洩露的空腔",v=>{
    const [voidCell,rho]=[[2,2.5],[7,6],[9,8]][v];
    const xs=i=>2*(i%4)-3,ys=i=>2-2*Math.floor(i/4);
    const pivot=i=>[-xs(i)/11,-ys(i)/11],mass=r=>88*r;
    const [dx,dy]=pivot(voidCell),densities=[2.5,4,6,8];
    const loc=i=>[41+46*(i%4),52+46*Math.floor(i/4)];
    return {
      prompt:"盒中排滿 4 × 3 顆邊長 2 cm 的同質立方體，抽走一顆後封住。總質量 "+mass(rho)+" g。從盒心量，重心約在 ("+fmt(dx)+", "+fmt(dy)+") cm，右、上為正。找出缺塊和實體材料密度。忽略盒重。",
      gesture:"點一格挖空，從右面選材料密度（g/cm³）。中央十字是盒心，驗收後的圓點把重心偏移放大十倍。",
      hint:"密度用剩下的實體體積計算。每格原有相同質量，抽掉一格後，重心往那格的哪一側移？",
      why:"剩下 11 顆的總質量乘重心位移，正好抵銷被抽走那顆原本的質量矩。用整盒的外部體積算出的平均密度，會比材料密度高還是低？",
      axes:[{label:"空腔",choices:seq(12).map(i=>[i,["A","B","C","D"][i%4]+(Math.floor(i/4)+1)]),start:5,rail:true},
        {label:"ρ (g/cm³)",choices:densities,start:1}],
      action:"放上平衡臺",
      motion:{ms:2900,labels:["整盒平衡","取走一格","讀重心偏移"]},
      aim(x,y,q,g){
        if(g.x<222)return [0,4*clamp((y-52)/46,2)+clamp((x-41)/46,3)];
        if(g.x>292)return [1,clamp((x-330)/80,1)+2*clamp((y-65)/65,1)];
        return null;
      },
      judge([i,r]){
        const [x,y]=pivot(i);
        return [i===voidCell&&rho===r,mass(r)+" g · ("+fmt(x)+", "+fmt(y)+") cm。"+(r!==rho?"確認剩下的實體體積。":i!==voidCell?"質量吻合，重心的偏移還不符。":"質量和重心都吻合。")];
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
  kit.field("brownian-diffusion","顯微鏡的流動背景",v=>{
    const [sec,obs]=[[1,[0,-6,2,-4]],[2,[0,4,2,-2]],[1,[7,2,-1,4]]][v];
    const mean=obs.reduce((s,x)=>s+x,0)/4;
    const spread=a=>obs.reduce((s,x)=>s+(x-a)**2,0)/4;
    const rates=[.5,1,1.25,2,2.5,3,4,4.25,5],sigma=b=>sqrt(2*b*sec);
    const pos=x=>240+21*x;
    return {
      prompt:"四粒在 "+sec+" s 內的水平位移為 "+obs.join("、")+" μm。移動十字線扣掉平均漂移，再拉開紫框，使 2Dt 等於剩餘位移的平方平均。求這組樣本的 D。",
      gesture:"水平拖動金色十字線，對準四點的平均。拖動下方紫框，調整擴散尺度。",
      hint:"每一點都先減去同一段位移，再平方取平均。把正負直接相消會漏掉擴散。",
      why:"這是四個樣本的估值，扣掉共同位移後仍有散布。若所有粒子都被水流多推一樣遠，哪個參數會改變？",
      axes:[
        {label:"漂移（μm）",choices:seq(9,-4),start:4,rail:true},
        {label:"估計 D（μm²/s）",choices:rates,start:3,rail:true}
      ],
      action:"扣除漂移",
      motion:{ms:2600,labels:["原始位移","移去流動","比較平方平均"],mid:.6},
      aim(x,y,[a],g){
        if(g.y<137)return [0,clamp((x-240)/21+4,8)];
        return [1,nearest(rates.map(sigma),abs(x-pos(a))/21)];
      },
      judge([a,b]){
        const s=spread(a),r=2*b*sec;
        return [mean===a&&eq(s,r),"Δx̄ = "+fmt(mean-a)+" μm（扣除後），⟨Δx²⟩ = "+fmt(s)+" μm²，2Dt = "+fmt(r)+" μm²。"+(mean!==a?"先讓剩下的位移平均為零。":eq(s,r)?"流動與擴散已分開估量。":"比較紫框半寬的平方和實測值。")];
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

  kit.field("standing-wave","修復風琴管的兩個共鳴峰",v=>{
    const [low,high]=[[340,1020],[425,850],[212.5,637.5]][v];
    const ends=[[0,"開口"],[1,"封口"]],len=seq(11,15,5);
    const peaks=(l,c)=>[1,2+c].map(n=>n*34000/((2+c*2)*l));
    const at=l=>44+5.3*l;
    return {
      prompt:"左口常開，聲速 340 m/s，忽略管口修正。調管長與右端，讓最低兩個共鳴峰依序為 "+low+"、"+high+" Hz。圖上曲線代表聲壓差。",
      gesture:"拉動右側伸縮接頭，改變管長。按接頭旁的蓋子封口或取下。",
      hint:"開口處的聲壓差為零。先看第二個峰是第一個的幾倍，再決定基頻對應的管長。",
      why:"兩端開口可容納整數個半波長。一端封閉只容納奇數個四分之一波長。若換成空氣位移曲線，封口處會是什麼？",
      axes:[
        {label:"管長（cm）",choices:len,start:8,rail:true},
        {label:"右端",choices:ends,start:v===1?1:0}
      ],
      action:"掃過共鳴峰",
      motion:{ms:3600,labels:["最低音","切換音高","下一共鳴峰"]},
      aim(x,y,[l,c],g){
        if(g.x>at(g.values[0])+20)return g.first?[1,1-c]:null;
        return [0,nearest(len,(x-44)/5.3)];
      },
      judge([l,c]){
        const [f,g]=peaks(l,c);
        return [eq(f,low)&&eq(g,high),fmt(f)+" Hz → "+fmt(g)+" Hz。"+(!eq(g/f,high/low)?"音程不同，檢查管端。":eq(f,low)?"兩峰都與原管吻合。":f>low?"音程吻合，但基頻偏高。":"音程吻合，但基頻偏低。")];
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

  kit.field("reflection-boundary","讓兩道回波在接收器消失",v=>{
    const [la,delay,sa,sb]=[[9,.3,1,1],[10,.2,-1,1],[7,.1,-1,-1]][v];
    const ticks=seq(9,4),anchor=l=>49+l*23,clock=1.6;
    const pulse=z=>abs(z)<.07?(1+cos(PI*z/.07))/2:0;
    return {
      prompt:"A、B 繩波速同為 20 m/s。A 長 "+la+" m，末端固定。A 先送向"+(sa>0?"上":"下")+"的脈衝，B 晚 "+delay+" s 送等幅同形向"+(sb>0?"上":"下")+"的脈衝。調 B 讓兩接收器相加後完全消波。忽略衰減。",
      gesture:"拖動下繩末端改變繩長，按下方金色扣環切換固定端與自由端。右側記錄回波的和。",
      hint:"只看返回左端的波。往返比單程長一倍，晚發的脈衝得追回這段時間。固定端會讓波峰變成波谷。",
      why:"各繩的能量仍在，抵消的是兩個接收器相加的訊號。若 B 的振幅只有一半，還能完全消波嗎？",
      axes:[
        {label:"B 繩長（m）",choices:ticks,start:7,rail:true},
        {label:"B 末端",choices:[[0,"自由端"],[1,"固定端"]],start:sa===sb?1:0}
      ],
      action:"雙路發波",
      motion:{ms:4200,labels:["先發 A","比較返程","合併記錄"]},
      aim(x,y,[b,c],g){
        if(g.y>157&&abs(g.x-anchor(b))<34)return g.first?[1,1-c]:null;
        if(g.y>87&&g.x<363)return [0,nearest(ticks,(x-49)/23)];
        return null;
      },
      judge([b,c]){
        const gap=delay+(b-la)/10,amp=sb*(c?-1:1)-sa;
        return [eq(gap,0)&&!amp,"B − A = "+fmt(eq(gap,0)?0:gap)+" s。"+(!eq(gap,0)?gap>0?"下繩的回波晚到。":"下繩的回波早到。":amp?"同時到達，兩路卻相長。":"一正一負，整段訊號互相抵消。")];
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

  kit.field("sound-vacuum","真空艙裡的撞擊定位",v=>{
    const stations=[[0,0],[12,0],[0,6],[12,6]],letters=["A","B","C","D"];
    const arrivals=(x,y)=>stations.map(([a,b])=>hypot(a-x,b-y)/2);
    const target=arrivals(...[[3,4],[8,2],[5,3]][v]).map(n=>Number(n.toFixed(2)));
    const X=x=>40+x*20,Y=y=>160-y*20;
    return {
      prompt:"真空中，艙板首波向各方傳 2 m/ms。底邊兩端 A、B 距 12 m，撞擊後 "+target[0]+"、"+target[1]+" ms 收到。找整公尺撞點，誤差各限 0.02 ms。上緣只保留先到的一路，抬起另一個探頭隔振。",
      gesture:"在格點上移動撞點，每格 1 m。按右側 C 或 D 使探頭與艙板之間隔著真空。",
      hint:"由 A、B 分別量出到撞點的距離。上方兩探頭誰比較近？若升起探頭，還有傳聲路徑嗎？",
      why:"聲波能沿艙板前進，跨不過完全隔離的真空隙。如果探頭和艙板之間還有螺絲相連，結論會改變嗎？",
      axes:[
        {label:"向右（m）",choices:seq(11,1),rail:true,start:5},
        {label:"向上（m）",choices:seq(5,1),start:4},
        {label:"抬起的探頭",choices:[[0,"都不抬起"],[2,"C"],[3,"D"]],start:0}
      ],
      action:"敲擊艙板",
      motion:{ms:3200,labels:["撞擊點","首波抵達","檢查隔離"]},
      aim(x,y,[a,b,c],g){
        if(g.x<320)return [[0,clamp((x-60)/20,10)],[1,clamp((140-y)/20,4)]];
        if(!g.first||y>113)return null;
        const i=x<398?1:2;
        return [2,c===i+1?0:i];
      },
      judge([x,y,lift]){
        const d=arrivals(x,y),fits=d.slice(0,2).every((n,i)=>abs(n-target[i])<=.02);
        const ok=lift===(d[2]>d[3]?2:3);
        return [fits&&ok,d.map((n,i)=>letters[i]+" "+(lift!==0&&lift===i?"—":n.toFixed(2)+" ms")).join(" · ")+"。"+(!fits?"比較兩個底角，找出首波太晚抵達的一側。":ok?"較晚的一路已完全隔離。":"確認上緣較早收到振動的探頭仍在接觸。")];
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

  kit.field("dispersion","把三個光脈衝重新疊齊",v=>{
    const [r,b]=[[1,-8],[-7,2],[-2,-5]][v],laps=seq(7);
    const delta=(a,c)=>[r+2*a-c,b-a+2*c];
    const radius=x=>13+x*6;
    return {
      prompt:"光纖出口，以綠光到達為 0 ns，紅、藍光為 "+r+"、"+b+" ns。每接一環，Ⅰ 讓紅藍相對時間各變 +2、−1 ns，Ⅱ 各變 −1、+2 ns。繞兩捲補償纖，讓三束同時抵達。",
      gesture:"從兩個捲盤中心向外拉出纖環，向內退繞。右圖由左到右代表較早到較晚。",
      hint:"每種顏色與綠光的時間差要各自歸零。先試繞一環，注意紅、藍兩路如何同時改變。",
      why:"不同色光的群延遲可以累加。兩種光纖的相對延遲不同，才能各自修正兩個時間差。若只剩一種光纖，何時還能疊齊？",
      axes:[{label:"Ⅰ（環）",choices:laps,rail:true},{label:"Ⅱ（環）",choices:laps,rail:true}],
      action:"接入纖環",
      motion:{ms:3000,labels:["原光纖出口","接入第一捲","接入第二捲"]},
      aim(x,y,q,g){
        if(g.x>272)return null;
        const j=g.x<137?0:1;
        return [j,clamp((hypot(x-72-130*j,y-100)-13)/6,6)];
      },
      judge([a,c]){
        const [u,w]=delta(a,c);
        return [!u&&!w,"R − G = "+u+" ns · B − G = "+w+" ns。"+(!u&&!w?"三個波包中心抵達同一時刻。":!u||!w?"有一路已對齊，改圈數還要顧及另一路。":"負值先到，正值晚到。")];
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

  kit.field("rgb-color-mixing","用兩枚遮片寫出彩色影子",v=>{
    const [d,goal]=[[0,["GB","RG","RB"]],[1,["GB","RG","RB"]],[-1,["GB","RGB","RG"]]][v];
    const samples=[d-1,d,d+1].map(n=>n*2),spots=[-2,0,2],X=x=>240+41*x;
    const visible=(s,a,b,w)=>![a,b].includes((s+w)/2);
    const read=(a,b)=>samples.map(w=>spots.map((s,i)=>visible(s,a,b,w)?"RGB"[i]:"").join(""));
    const hue={RGB:"#ffffff",GB:"#00ffff",RB:"#ff00ff",RG:"#ffff00",G:"#00ff00"};
    return {
      prompt:"上方三個點光源全亮。兩枚窄遮片位於光源和白幕的正中間。讓三個測點由左到右只收到 "+goal.join("、")+"。字母各代表一束仍能到達的光。",
      gesture:"左右兩邊各拖動一枚遮片。沿著缺少的色光往回找，對準中間的孔位。",
      hint:"連起光源和測點，哪一道光必須被擋住？同一枚遮片可能同時截斷通往不同測點的光。",
      why:"色影源於入射光中缺少某些成分。把所有遮片拿走後，三個測點還會看見不同顏色嗎？",
      axes:[
        {label:"左遮片",choices:seq(4,-4)},{label:"右遮片",choices:seq(4,1),start:3}
      ],
      action:"照亮白幕",
      motion:{ms:2800,labels:["光源出發","檢查遮片","讀出三色"]},
      aim(x,y,q,g){
        if(g.x<240)return [0,clamp((x-X(-4))/41,3)];
        return [1,clamp((x-X(1))/41,3)];
      },
      judge([a,b]){
        const got=read(a,b),i=got.findIndex((s,k)=>s!==goal[k]);
        return [i<0,got.join(" · ")+"。"+(i<0?"三處的入射光都對了。":("第 "+(i+1)+" 處"+(got[i].length>goal[i].length?"多了色光。":got[i].length<goal[i].length?"少了色光。":"顏色組成不同。")))];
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
  kit.field("lens-focal-measurement","在凹透鏡後追蹤視差",v=>{
    const [u,h,f]=[[36,9,-18],[24,6,-12],[30,10,-20]][v];
    const depth=u*f/(f-u),height=h*depth/u;
    const x=d=>300-6*d,y=a=>112-6*a;
    return {
      prompt:"凹透鏡焦距 "+f+" cm，左方 "+u+" cm 處物高 "+h+" cm。右眼上下移動時，要使金針尖與正立虛像的頂點始終同方向。金針在一旁直接觀察，距離由透鏡向左量。",
      gesture:"沿光軸左右拖動金針，再上下調整針高。移動眼睛，檢查兩個視角的反向延長線。",
      hint:"虛像與物體同側。用薄透鏡公式求負的像距，再用放大率求像高。只對準一條視線夠嗎？",
      why:"平移眼睛時沒有相對位移，代表兩點深度也相同。若改用凸透鏡，應把物體放在哪裡才會出現正立虛像？",
      axes:[
        {label:"針距（cm）",choices:seq(10,2,2),start:7,rail:true},
        {label:"針高（cm）",choices:seq(7,1),start:5,rail:true}
      ],
      action:"換眼位",
      motion:{ms:3000,labels:["較高眼位","平視","較低眼位"]},
      aim(px,py){return [[0,clamp((x(2)-px)/12,9)],[1,clamp((y(1)-py)/6,6)]];},
      judge([d,a]){
        const dErr=depth-d,hErr=a-height;
        return [eq(dErr,0)&&eq(hErr,0),"v = −"+fmt(depth)+" cm · m = "+fmt(height/h)+"。"+(!eq(dErr,0)?dErr>0?"針還要遠離鏡片。":"針還要靠近鏡片。":eq(hErr,0)?"兩個視角都對準。":hErr>0?"針尖偏高。":"針尖偏低。")];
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

  kit.field("resistors","加熱片的短接夾",v=>{
    const [idle,heat,limit]=[[5,6,3.5],[7.2,10,5.9],[12.8,14,7]][v];
    const ohms=[2,4,6,8],volts=seq(7,6,2);
    const watts=(u,b)=>ohms.map(r=>r===b?0:r*(u/(20-b))**2);
    const sum=(u,b)=>u*u/(20-b);
    const loc=i=>126+i*92;
    return {
      prompt:"四片加熱片串聯，數字是 Ω。選定一個電壓，讓預熱時共 "+idle+" W。快熱時用夾子短接其中一片，總功率至少 "+heat+" W。兩檔每片都不能超過 "+limit+" W。視為定電阻。",
      gesture:"把短接夾移到要旁路的那一片，拖動左邊電源。送電時上方會比較各片功率與額定線。",
      hint:"第一檔先用全部電阻決定電壓。第二檔剩三片電流相同，哪一片的 I²R 最大？",
      why:"短接使總電阻下降，其餘各片電流增加。快熱檔的總功率夠大，也可能只有一片超出額定。若改成並聯，各片的功率又取決於什麼？",
      axes:[{label:"短接（Ω）",choices:ohms,start:3},{label:"電壓（V）",choices:volts,start:4,rail:true}],
      action:"切換快熱",
      motion:{ms:3200,labels:["預熱電路","落下短接夾","檢查每片"]},
      aim(x,y,q,g){
        return g.x<79?[1,clamp((150-y)/18,6)]:[0,clamp((x-loc(0))/92,3)];
      },
      judge([b,u]){
        const p=sum(u,0),w=sum(u,b),peak=max(...watts(u,b),...watts(u,0));
        return [eq(p,idle)&&w>=heat&&peak<=limit,"P = "+fmt(p)+" → "+fmt(w)+" W · max = "+fmt(peak)+" W。"+(!eq(p,idle)?"先檢查預熱檔的總電阻。":peak>limit?"有加熱片過載，檢查剩下的最大電阻。":w<heat?"快熱時的總功率仍不足。":"兩檔都落在工作範圍。")];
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
  kit.field("electrostatic-induction","感應印刷機的接地時窗",v=>{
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
      prompt:"中性印頭依序經過六站。接地時電量變成站牌數的相反數（nC），離地則保留。選連續接地區間，含兩端。末站後帶 "+target+" nC，流經地線的電量絕對值累計要 "+flow+" nC。",
      gesture:"拖動上下兩個接點夾住要接地的各站。交叉也可以，先經過的接點負責接通。",
      hint:"先找最後一次接地的位置。每次電量改變都要記下改變量的大小，兩次方向相反也不能相消。",
      why:"印頭最後的淨電荷取決於最後一次接地時的感應。電荷來回移動會讓電量絕對值的總和變大。哪一種讀值能區分不同經過？",
      axes:["A","B"].map((s,i)=>({label:s+" · "+"站序",choices:seq(6).map(j=>[j,String(j+1)]),start:i*5})),
      action:"通過六站",
      motion:{ms:3900,labels:["中性印頭","經過前三站","離開電極"]},
      aim(x,y,q,g){return [g.y<95?0:1,clamp((x-49)/76,5)];},
      judge([a,b]){
        const {q,total}=run(a,b);
        return [q===target&&total===flow,"Q = "+q+" nC · Σ|ΔQ| = "+total+" nC。"+(q!==target?"先檢查離地時的極性和電量。":total===flow?"兩張電量紀錄都復原了。":total>flow?"最後的淨電荷對了，但來回移動過多。":"末值吻合，還少了一段電荷移動。")];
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

  kit.field("wire-resistivity","拉絲機的出線輪",v=>{
    const [before,cold,hot]=[[16,25,28],[12,27,32.4],[16,49,52.92]][v];
    const value=(u,temp)=>before*(u/40)**2*(1+.004*(temp-20));
    const wheel=(u,r)=>[174+r*sin(turn((u-60)*6)),96-r*cos(turn((u-60)*6))];
    return {
      prompt:"進線 40 cm/s，穩態拉絲，體積不變。同一段料在 20°C 從 "+before+" Ω 變 "+cold+" Ω。再調溫至 "+hot+" Ω。忽略熱膨脹與加工對電阻率的影響，20°C 每升 1°C 線性增加 0.4%。",
      gesture:"旋轉出線輪的金色指針調速，沿右邊的溫度柱調溫。回放時比較相同材料段的長度與粗細。",
      hint:"相同時間通過兩端的體積相等。若出線快一倍，同一段材料的長度和截面積各變成多少？",
      why:"長度隨速比放大，截面積依速比縮小，兩者都提高電阻。若拉伸還會改變電阻率，這個方法還能單獨推回溫度嗎？",
      axes:[
        {label:"出線（cm/s）",choices:seq(9,40,5),start:1,rail:true},
        {label:"調溫（°C）",choices:seq(7,20,10),start:0,rail:true}
      ],
      action:"拉絲調溫",
      motion:{ms:3300,labels:["進線標距","拉長變細","改變溫度"]},
      aim(x,y,q,g){
        const a=atan2(x-174,96-y)*180/PI;
        if(g.x>361)return [1,clamp((156-y)/20,6)];
        return [0,clamp(a/30+4,8)];
      },
      judge([u,temp]){
        const a=value(u,20),b=value(u,temp);
        return [eq(a,cold)&&eq(b,hot),fmt(a)+" Ω → "+fmt(b)+" Ω。"+(!eq(a,cold)?"先核對 20°C。計入截面積變化了嗎？":eq(b,hot)?"線徑與溫度效應均吻合。":b>hot?"加工倍率正確，溫度偏高。":"加工倍率正確，溫度偏低。")];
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

  kit.field("lorentz","兩束粒子的選速閘",v=>{
    const [q,u,ref]=[[1,40,-400],[-1,30,-200],[1,20,500]][v];
    const volts=seq(25,-24,2),fields=[-60,-50,-40,-30,-20,20,30,40,50,60];
    const force=(a,b,speed)=>q*(100*a-speed*b);
    const col=i=>271+40*(i%5);
    return {
      prompt:(q>0?"正":"負")+"粒子向右入閘。板距 1 cm。調下板相對上板的電壓與垂直紙面的磁場，讓 "+u+" km/s 的粒子直行。另一路快 10 km/s，入閘瞬間合力要向"+(ref>0?"上":"下")+"，每庫侖 "+abs(ref)+" N。⊙ 為正，⊗ 為負。",
      gesture:"在左側上下拉動板間的電壓標記。按右側磁極陣列選方向與強度，各欄依次為 20～60 mT。",
      hint:"先令慢束的兩種力抵消。速度增加只會改變磁力，用快束多出的力反推磁場。記得粒子的電性。",
      why:"直行速率由場強比決定。若同時反轉兩個場，慢束仍直行。快束會往哪邊偏？",
      axes:[
        {label:"下板電位差（V）",choices:volts,start:12,rail:true},
        {label:"磁場（mT）",choices:fields,rail:true,start:5}
      ],
      action:"分束測力",
      motion:{ms:3200,labels:["入閘瞬間","慢束合力","快束合力"]},
      aim(x,y,q,g){
        if(g.x<243)return [0,clamp((166-y)/5.5,24)];
        const k=20+10*clamp((x-271)/40,4);
        return [1,fields.indexOf(y<100?k:-k)];
      },
      judge([a,b]){
        const one=force(a,b,u),two=force(a,b,u+10);
        return [one===0&&two===ref,"Fᵧ / |q| = "+one+"、"+two+" N/C。"+(one?"向上為正。先讓慢束的電力和磁力平衡。":two===ref?"慢束直行，快束受力正確。":two*ref<0?"直行速率對了，快束方向相反。":"快束受力大小不合，檢查磁場強度。")];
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

  kit.field("compass-field","從三枚羅盤追查埋線",v=>{
    // East x north = up. Project the field onto the horizontal plane
    // before combining it with the northward background.
    const [amps,h0,b0]=[[18,10,-5],[-24,20,15],[15,15,-15]][v];
    const sites=[-15,0,15],X=x=>240+x*7,Y=y=>89+3*y;
    const read=(b,h,I=amps)=>sites.map(x=>atan2(20*I*h/(h*h+(x-b)**2),30)*180/PI);
    const target=read(b0,h0).map(x=>Number(x.toFixed(1)));
    return {
      prompt:"長直線電流向"+(amps>0?"北":"南")+" "+abs(amps)+" A。地磁向北 30 μT。西到東三枚水平羅盤相隔 15 cm，偏東角各為 "+target.join("°、")+"°。在剖面圖找線的位置，每枚誤差限 0.2°。橫向以中央為 0。",
      gesture:"把電線拖到地下格點，橫、縱刻度都為 5 cm。通電後觀察上方三個俯視的指針。",
      hint:"只取磁場的水平分量。以 cm 計，離導線水平 d、深度 h 時，水平分量大小為 20|I|h/(h² + d²) μT。東偏角的正切等於東向分量除以北向分量。",
      why:"水平羅盤看不到鉛直分量。偏角最大的地方通常最靠近電線正上方。若只用正上方一個讀數，怎麼分辨電流變小和埋得更深？",
      axes:[
        {label:"東向距離（cm）",choices:seq(9,-20,5),rail:true,start:4},
        {label:"埋深（cm）",choices:seq(6,5,5),start:4}
      ],
      action:"巡測埋線",
      motion:{ms:2900,labels:["只看地磁","電流升至一半","比對三個方位"]},
      aim(x,y,q,g){
        if(g.y<83)return null;
        return [[0,clamp((x-100)/35,8)],[1,clamp((y-104)/15,5)]];
      },
      judge([b,h]){
        const values=read(b,h),ok=values.every((a,j)=>abs(a-target[j])<=.2);
        return [ok,values.map(x=>x.toFixed(1)+"°").join(" · ")+"。"+(ok?"三個偏角都吻合。":b!==b0?"比較兩側的偏角大小，先決定左右位置。":"橫向已對齊，檢查深度。")];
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

  kit.field("mutual-induction","把馬達的干擾繞掉",v=>{
    const [a,b,signal]=[[2,1,2],[1,2,15],[1,-1,16]][v];
    const turns=seq(6,1),millivolts=(m,n,s)=>[a*m+b*n*s,3*m+n*s];
    return {
      prompt:"兩組拾取線圈串聯。馬達讓 A、B 每匝各感應 "+a+"、"+b+" mV，探測脈衝每匝各為 3、1 mV。兩訊號分開測。改匝數和 B 接線，讓馬達讀值歸零，脈衝保留 +"+signal+" mV。忽略負載。",
      gesture:"左右拖開上下兩捲線圈末端。按交叉接頭交換 B 的兩條引線，B 的兩筆電壓都會反號。",
      hint:"先讓兩組馬達訊號大小相等、方向相反。兩組匝數依同比例放大後，探測脈衝如何改變？",
      why:"反向接線可以抵消相同比例的感應訊號。若馬達和探測脈衝在兩組線圈的每匝電壓比完全相同，還能分開嗎？",
      axes:["A","B"].map(s=>({label:s+" · "+"匝數",choices:turns})).concat(
        {label:"B 接線",choices:[[1,"原接線"],[-1,"反接"]]}),
      action:"聽取脈衝",
      motion:{ms:3300,labels:["靜止基線","馬達訊號","探測脈衝"]},
      aim(x,y,[m,n,s],g){
        if(g.x>=238&&g.x<=333)return g.first?[2,s===1?1:0]:null;
        if(g.x>333)return null;
        return [g.y<100?0:1,clamp((x-72)/26,5)];
      },
      judge([m,n,s]){
        const [u,w]=millivolts(m,n,s);
        return [!u&&w===signal,"Ⅰ = "+u+" mV · Ⅱ = "+w+" mV。"+(u?"先看兩組的干擾電壓能否相消。":w===signal?"干擾被抵消，探測脈衝保留下來。":"干擾已消除，保持匝數比再調整。")];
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

  kit.field("em-spectrum","讓雙星各自現身",v=>{
    const [GHz,sep]=[[60,1.4],[75,1.7],[100,1.1]][v];
    const bands=seq(5,2),diameters=seq(9,2,.5),angle=(w,d)=>1.22*w/d;
    const rim=d=>d*12,knob=j=>35+41*j;
    return {
      prompt:"兩個等強度射電源相隔 "+sep+" mrad，都只發 "+GHz+" GHz。選對毫米波接收器，再以最小可行圓口徑分辨兩星。採雷利判準，c = 3 × 10⁸ m/s。右圖圓周標示第一暗環。",
      gesture:"按下對應波長的接收器，拉動左側鍋面邊緣改變口徑。觀察一顆星的中心是否已在另一顆的暗環上或外側。",
      hint:"頻率決定波長。圓形口徑的第一暗環角半徑是 1.22λ/D。λ 用 mm、D 用 m 時答案正好是 mrad。",
      why:"口徑越大，可分辨的角間距越小。若兩星改以兩倍頻率發射，維持同樣角解析度所需的口徑會怎麼變？",
      axes:[
        {label:"λ（mm）",choices:bands,start:0},{label:"口徑（m）",choices:diameters,start:1,rail:true}
      ],
      action:"接收星訊",
      motion:{ms:3000,labels:["校對頻帶","量第一暗環","疊上第二顆星"]},
      aim(x,y,q,g){
        if(g.x>232)return null;
        if(g.y<50)return [0,clamp((x-35)/41,4)];
        return [1,nearest(diameters.map(rim),hypot(x-117,y-121))];
      },
      judge([w,d]){
        const f=300/w,z=angle(w,d),tight=d===2||angle(w,d-.5)>sep;
        return [f===GHz&&z<=sep&&tight,fmt(f)+" GHz · "+fmt(z)+" mrad。"+(f!==GHz?"目前頻帶收不到雙星。":z>sep?"星心仍落在另一顆的第一暗環內。":tight?"恰好使用最小可行口徑。":"已可分辨，試試縮小口徑。")];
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
  kit.field("spectroscopy","從雙線找到連星的重心",v=>{
    const [short,long]=[[599.2,600.4],[599.6,601.2],[599.4,600.6]][v];
    const mass=[.5,1,1.5,2,3],speeds=seq(10,200,100);
    const center=r=>38+152/(1+r);
    const shifts=(r,u,p=1)=>[-2*u*p/(1+r)/1000,2*r*u*p/(1+r)/1000];
    return {
      prompt:"圓軌道連星的重心靜止。兩星同一條 600 nm 吸收線最遠分開時是 "+short+"、"+long+" nm，A 正靠近。找質量比與相對速率。採低速近似，c = 300000 km/s，容差各 0.01 nm。",
      gesture:"拖動兩星連線上的重心，再調下方速度箭頭。觀測者在圖下方，右圖對照實測和預測的吸收線。",
      hint:"波長改變量除以 600 nm，等於遠離速率除以光速。兩星的動量互相抵消，速度越快的星離重心越遠。",
      why:"譜線分開的距離給出視線方向的相對速率。若連星軌道正對我們、像一個圓盤，還會看見同樣大的分裂嗎？",
      axes:[
        {label:"mᴀ / mʙ",choices:mass,start:2},
        {label:"相對速率（km/s）",choices:speeds,rail:true,start:1}
      ],
      action:"追蹤分裂",
      motion:{ms:3600,labels:["兩線重合","分離中","最大分裂"]},
      aim(x,y,q,g){
        if(g.y<136)return [0,nearest(mass.map(center),x)];
        return [1,clamp((x-42)/17,9)];
      },
      judge([r,u]){
        const [a,b]=shifts(r,u),ok=abs(a+600-short)<=.01&&abs(b+600-long)<=.01;
        return [ok,(600+a).toFixed(3)+"、"+(600+b).toFixed(3)+" nm。"+(ok?"雙線中心都在誤差內。":!eq(b-a,long-short)?"先看兩條線的間距，調相對速率。":"間距對了，調整兩星各分到的速度。")];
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
  kit.field("bohr-hydrogen","讓指定能階的電子通過",v=>{
    const n0=[3,4,2][v],levels=[2,3,4,5],photons=seq(16,.25,.25),gates=seq(9,0,.25);
    const energy=(e,n)=>e-13.6/n**2;
    const enters=(e,u,n)=>energy(e,n)>u;
    const first=photons.find(e=>energy(e,n0)>0);
    const X=e=>70+23*e,Y=u=>173-72*u;
    return {
      prompt:"四束氫原子各在 n = 2～5。用最低可選光子能量使 n ≥ "+n0+" 全部游離，再把反向電壓調到仍讓 n ≥ "+(n0+1)+" 都通過的最高一檔。電子沿場線射向電極，忽略反沖。",
      gesture:"在左側水平調光子能量，在右側拉高反向電壓。看哪些軌道留下電子，哪些電子在途中折返。",
      hint:"游離能為 13.6/n² eV。剩下的是動能。電子要穿過電極，這份動能以 eV 計要大於電壓的伏特數。",
      why:"高能階束縛較弱，同一種光能給它較多剩餘動能。若收集板一開始就有反向電壓，沒有訊號是否一定表示沒有游離？",
      axes:[
        {label:"光子（eV）",choices:photons,start:1,rail:true},
        {label:"反向電壓（V）",choices:gates,start:0,rail:true}
      ],
      action:"照射氫束",
      motion:{ms:3900,labels:["光子入射","游離與減速","抵達或折返"],mid:.44},
      aim(x,y,q,g){
        if(g.x<198)return [0,nearest(photons,(x-70)/23)];
        if(g.x>350)return [1,nearest(gates,(173-y)/72)];
        return null;
      },
      judge([e,u]){
        const ions=levels.filter(n=>energy(e,n)>0),passed=ions.filter(n=>enters(e,u,n));
        const fits=enters(e,u,n0+1),highest=u===2||!enters(e,u+.25,n0+1);
        return [e===first&&fits&&highest,"游離 n = "+(ions.join("/")||"—")+" · "+"通過 n = "+(passed.join("/")||"—")+"。"+(e<first?"尚未釋放指定能階的電子。":e>first?"有更低一檔的光能可以完成游離。":!fits?"反向電壓擋住了要收的電子。":!highest?"還能提高反向電壓。":"兩個門檻都找到了。")];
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

  kit.field("mass-energy","兩個光子的共同質量",v=>{
    const [e,rest,pc]=[[3,5.196,3],[4,4.899,5],[2,2.828,5.292]][v],energies=seq(6,1),angles=seq(13,0,15);
    const measure=(w,d)=>{
      const p=hypot(e+w*cos(turn(d)),w*sin(turn(d)));
      return [sqrt(max(0,(e+w)**2-p*p)),p];
    };
    const point=(w,d)=>[116+15*w*cos(turn(d)),132-15*w*sin(turn(d))];
    return {
      prompt:"光子 A 向右，能量 "+e+" eV。設定第二個光子的能量和方向，使兩者整體的 Mc² = "+rest+" eV，總動量大小乘 c 為 "+pc+" eV。兩項誤差各限 0.01 eV。光子之間沒有作用力。",
      gesture:"轉動金色動量箭頭，從原點拉長或縮短。右圖先合成動量，再以能量和動量求系統質量。",
      hint:"單顆光子的 pc 等於能量。先用 E² = (pc)² + (Mc²)² 算出總能量 E，再用兩支動量箭頭的向量和找夾角。",
      why:"每顆光子的靜質量都是零。不同方向的動量會部分抵消，系統的質量卻能大於零。哪一種排列會讓整體質量也變成零？",
      axes:[
        {label:"B（eV）",choices:energies,start:1},
        {label:"夾角（°）",choices:angles,start:2,rail:true}
      ],
      action:"合成四動量",
      motion:{ms:3300,labels:["兩個光子","合成空間動量","求系統質量"]},
      aim(x,y,q,g){
        if(g.x>232)return null;
        return [[0,clamp(hypot(x-116,max(0,132-y))/15-1,5)],[1,clamp(atan2(max(0,132-y),x-116)*12/PI,12)]];
      },
      judge([w,d]){
        const [m,p]=measure(w,d),ok=abs(m-rest)<=.01&&abs(p-pc)<=.01;
        return [ok,"E = "+(e+w)+" eV · pc = "+fmt(p)+" eV · Mc² = "+fmt(m)+" eV。"+(ok?"能量與動量都吻合。":abs(hypot(rest,pc)-e-w)>.01?"先確認兩光子的總能量。":p>pc?"總動量過大，讓兩束方向分開些。":"向量抵消得太多。")];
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
