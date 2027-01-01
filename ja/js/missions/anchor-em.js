/* D/R follow-up instruments. Only the latest calibrated point can set
   physical parameters. An unrelated companion measurement never changes a
   pupil's task. All settings are enumerated by the independent QA. */
(function(kit){
  "use strict";
  const {axis,choice,line,rail,pad,handle}=kit.inquiry;
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,abs,min,max,sin,cos,atan,exp,sqrt,hypot,round}=Math,rad=PI/180;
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

  function sweep(a,h,t){return a+(h-a)*t;}
  function indexed(n,m,f){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)if(f(i,j))return [i,j];
    throw Error("empty control space");
  }

  kit.consequence.add("wheatstone","測ったブリッジを電源にする",c=>{
    const {x,z,ys:[v]}=c.anchor,extra=c.round,U=3+v;
    const arm=r=>1/(1/r+1/6),base=arm(x)+arm(z)+extra;
    const node=U*[.25,.125,.375][c.round],X=k=>32+k*4.7;
    const len=i=>num(i/8,3)+" Ω",watts=i=>U**2*(1+i/8)/(base+1+i/8)**2;
    const tap=(i,j)=>j<=i+8?U*j/(8*base+i+8):null;
    return {
      ask:"ブリッジの出力（左−右）に +3 V と "+extra+" Ω を直列に加える。金色のクリップで左端から使う発熱膜の長さを決め、通電部の発熱電力を最大にしよう。通電部の青い探針の電位を左端より高くしよう。電位差は "+node+" V。1目盛りは 0.125 Ω。",
      hint:"元の電源を短絡した回路で内部抵抗を考える。左右それぞれ上側の抵抗と 6 Ω が並列で、両側の合計を使う。膜の抵抗が内部抵抗の合計と等しいときに電力が最大になる。そのとき膜にかかる電圧は？",
      axes:[axis("使う膜の長さ",80,0,i=>len(i+8)),axis("探針の位置",72,0,len)],
      example:[round(base*8)-8,round(16*base*node/U)],
      draw([i,j],t){
        const x1=X(i+8),x2=X(j),V=tap(i,j),P0=watts(i);
        R(19,13,134,53,"#153448",steel,6);
        W(86,40,"ΔV "+pm(v)+" V",mint,18);
        L(153,39,180,39,ink,2);L(180,30,180,48,blue,2.4);L(192,22,192,56,red,3.5);
        L(192,39,238,39,ink,2);S(238,39,322,39,7,6,ink);W(215,18,"3 V",ink,16);
        W(282,64,extra+" Ω",ink,16);W(398,40,num(P0*1000,3)+" mW",gold,17);
        P([[322,39],[337,39],[337,81],[x1,81],[x1,109]],gold,2.5);
        P([[19,39],[9,39],[9,111],[32,111]],ink,2.5);
        R(30,103,X(88)-28,16,steel,dim,4);
        R(31,104,x1-30,14,"#d57b32",gold,4);
        strip(32,126,X(88),126,88,8);
        L(x2,117,x2,165,V===null?red:blue,2.5,true);
        L(32,165,x2,165,V===null?red:blue,1.7,true);
        W(84,208,len(i+8),gold,17);
        W(236,208,len(j),blue,17);W(387,208,V===null?"—":num(V,4)+" V",ink,18);
      },
      grips:()=>[rail(0,line(80,X(8),111,X(88),111),gold),rail(1,line(72,X(0),165,X(72),165),blue)],
      live:([i,j])=>"R   "+len(i+8)+"    "+num(1000*watts(i),3)+" mW    "+len(j)+"    "+(tap(i,j)===null?"—":num(tap(i,j),4)+" V"),
      judge([i,j]){
        const V=tap(i,j),matched=equal(1+i/8,base),ok=matched&&V!==null&&equal(V,node);
        return {ok,note:ok?"膜全体の電圧は開放電圧の半分。理想的な電圧計の探針は測る区間を変えるだけで、全体の電力を変えない。":
          V===null?"探針がクリップの右にあり、通電部から外れている。":
          !matched?"左右の並列合成抵抗と追加の直列抵抗を足し、膜を同じ抵抗値にしよう。前後の目盛りで電力を比べてみよう。":
          "電力は最大。元の符号付きの値に 3 V を足すと開放電圧になる。膜の左側の長さの割合から探針の電圧を求めよう。"};
      }
    };
  });

  kit.consequence.add("e-deflection","時間どおりに電子を直進させる",c=>{
    const {ys:[dy,ns]}=c.anchor,sign=c.round===1?-1:1,goal=[1.8,2.25,3][c.round];
    const accel=sign*2*dy/ns**2,velocity=i=>2+i/10,field=j=>4*(j-50);
    // Acceleration in 10^15 m/s², speed in 10^7 m/s, B in µT.
    const bend=(i,j)=>-1.759e-3*velocity(i)*field(j);
    // A centre-off winding tap. Each step adds one active turn in
    // the selected sense at a fixed drive current.
    const poles=list(100,j=>[271+5.1*min(36,max(0,j-32)),170-4.2*min(32,j,100-j)]);
    const v=i=>num(velocity(i),1)+"×10⁷ m/s",B=j=>pm(field(j))+" μT",X=i=>93.6+i*3.78;
    const speed=9/goal,needed=accel/(1.759e-3*speed);
    return {
      ask:(sign>0?"上の板を正のままにする。":"極性を入れ替え、下の板を正にする。")+"電子は水平に右へ進む。入射の矢印を動かし、直進するとき "+goal+" ns で 9 cm 進むようにする。右図の巻線に沿って接点を動かし、最初の上下方向の合力を 0 に近づけよう。中央は電流なし。左は紙面の手前向き、右は奥向きで正とする。1 目盛りは 4 μT。",
      hint:"元のずれの2倍を飛行時間の2乗で割ると電場による加速度が分かる。磁場による加速度の大きさは比電荷 1.759×10¹¹ C/kg と速さと磁束密度の積。負の電子に働く2つの力を逆向きにしよう。",
      axes:[axis("入射の速さ",40,0,v),axis("垂直な磁場",100,50,B)],example:[round((speed-2)*10),50+round(needed/4)],
      draw([i,j],t){
        const x=X(i),b=bend(i,j),plate=sign>0?red:blue;
        R(18,39,227,10,plate,"none",3);R(18,179,227,10,sign>0?blue:red,"none",3);
        W(62,20,sign>0?"+ + +":"− − −",plate,17);
        W(186,20,num(9/velocity(i),3)+" ns",ink,17);
        if(field(j))for(let n=0;n<4;n++)for(const y of [68,153]){
          const u=103+40*n;
          C(u,y,7,"none",steel,1.5);
          if(field(j)>0){L(u-4,y-4,u+4,y+4,dim,1.4);L(u-4,y+4,u+4,y-4,dim,1.4);}
          else dot(u,y,dim,2);
        }
        L(18,113,245,113,steel,1.4,true);
        A(18,113,x,113,ink,3);port(18,113);
        A(43,113,43,113-28*accel,blue,4);
        if(b)A(69,113,69,113-28*b,gold,4);
        W(124,215,v(i),ink,18);
        P(poles,steel,11);
        for(const [n,[u,h]] of poles.entries()){
          const live=j<50?n>=j&&n<50:n<=j&&n>50;
          const col=live?gold:dim,step=n%5?8:12;
          if(n<=32)L(u-4,h,u+step,h,col,1.9);
          else if(n>=68)L(u-step,h,u+4,h,col,1.9);
          else L(u,h-4,u,h+step,col,1.9);
        }
        if(j!==50){
          const track=poles.slice(min(50,j),max(50,j)+1);
          P(track,gold,2.6);
          dot(...track[round(t*(track.length-1))],ink,3);
        }
        port(...poles[50],ink);
        W(363,67,"0",dim,17);
        for(const [x,s]of [[313,-1],[411,1]]){
          const col=s*field(j)>0?gold:dim;
          C(x,105,17,bg,col,2);
          if(s<0)dot(x,105,col,5);
          else {L(x-8,97,x+8,113,col,2.6);L(x-8,113,x+8,97,col,2.6);}
        }
        W(363,154,B(j),gold,18);
        W(292,202,"−200",dim,16);W(428,202,"+200",dim,16);
      },
      grips:()=>[rail(0,line(40,X(0),113,X(40),113),ink),rail(1,poles,gold)],
      live:([i,j])=>v(i)+"    "+B(j)+"    aᵧ\u202f=\u202f"+pm(accel+bend(i,j),4)+"×10¹⁵\u202fm/s²",
      judge([i,j]){
        const correct=equal(speed,velocity(i)),ok=correct&&equal(field(j),needed,2);
        return {ok,note:ok?"直進時は電気力と磁気力が上下逆向きになる。飛行時間と速度選別の両方を満たす速さは1つだけ。":
          !correct?"まず板の長さを指定時間で割ろう。曲がった軌道の長さではなく、直進時の通過時間を使う。":
          accel*bend(i,j)>0?"2つの力が同じ向きになっている。右手で正電荷に働く磁気力を求めたら、電子では向きを逆にしよう。":
          "時間は合っている。電場による加速度を比電荷と入射の速さで割り、μT に直して最も近い目盛りを選ぼう。"};
      }
    };
  });

  kit.consequence.add("circuit-sandbox","円弧の接点で電球を2つ点灯",c=>{
    const {ys:[V,I]}=c.anchor,lamp=V/I,goal=[.5,1.125,1.5][c.round];
    function read(i,j){
      const x=i+2,y=j+2;
      if(x<=y){
        const a=1/(1/x+1/lamp),b=1/(1/(24-y)+1/lamp),total=9/(a+b+(y-x));
        return {total,u:total*a,v:total*b};
      }
      // When the lamp spans cross, neither lamp is simply in parallel with
      // an isolated piece of wire. Solve for the two junction potentials.
      const lo=1/y,hi=1/(24-x),link=1/(x-y),g=1/lamp;
      const L=lo+g+link,H=hi+g+link,D=L*H-link*link;
      const A=9*(lo*H+link*g)/D,B=9*(g*L+link*lo)/D;
      return {total:(9-A)*lo+(9-B)*g,u:9-B,v:A};
    }
    const good=(i,j)=>{const {total,u,v}=read(i,j);return equal(total,goal,.01)&&equal(u,v);};
    const pos=(n,r)=>point(139,117,r,(120+25*n)*rad),pin=i=>"● "+(i+2);
    return {
      ask:"測ったものと同じ電球を2個使う。1 Ω ずつ24区間の抵抗線を円弧状に曲げ、両端に 9 V をかける。A は正極と外側の接点の間、B は内側の接点と負極の間につなぐ。接点を動かして明るさをそろえよう。電源の電流は "+goal+" A、許容差は ±0.01 A。",
      hint:"電球1個の電圧を電流で割って抵抗値を求めよう。左下の正極から時計回りに数え、両端から対称につなぐ。2つの区間が重なるとき、重なり部分の電流を決めるのは接点間の電位差だ。",
      axes:[axis("A 外側の接点",20,0,pin),axis("B 内側の接点",20,0,pin)],example:indexed(20,20,good),
      draw([i,j],t){
        const {total,u,v}=read(i,j);
        for(let k=0;k<12;k++){
          L(...pos(k,80),...pos(k+1,80),steel,6);
          dot(...pos(k,80),ink,4);dot(...pos(k+.5,80),dim,2.6);
        }
        dot(...pos(12,80),ink,4);
        for(const [n,col,r,k]of [[(i+2)/2,blue,103,0],[(j+2)/2,gold,55,12]]){
          P(curve(54,t=>pos(sweep(k,n,t),r)),col,2.5);
          L(...pos(k,80),...pos(k,r),col,2.5);
          L(...pos(n,80),...pos(n,r),col,3);port(...pos(n,80),col);
        }
        // The arc includes each lamp. Never draw an ideal shunt across a lamp.
        for(const [n,r,col,u0]of [[.45,103,blue,u],[11.49,55,gold,v]]){
          const [a,b]=pos(n,r);
          C(a,b,9,u0>.1?"#4e4027":bg,col,1.8);
          L(a-4,b-4,a+4,b+4,gold,1.8);L(a+4,b-4,a-4,b+4,gold,1.8);
        }
        W(139,104,"9 V",ink,17);W(139,133,num(total,3)+" A",ink,16);
        W(111,193,"+",red,20);W(168,193,"−",blue,20);
        for(const [k,voltage,col]of [[0,u,blue],[1,v,gold]]){
          const x=301+k*107,light=voltage**2/lamp;
          C(x,72,34,"#162a43",col,2);
          C(x,72,min(28,5+4.5*sqrt(light)),gold);
          S(x-14,72,x+14,72,4,5,bg);
          R(x-14,104,28,12,steel,dim,3);
          W(x,141,(k?"B  ":"A  ")+pin(k?j:i),col,17);
          W(x,169,num(voltage,2)+" V",ink,17);W(x,199,num(light,3)+" W",ink,17);
        }
      },
      grips:()=>[rail(0,list(20,k=>pos(1+k/2,103)),blue),rail(1,list(20,k=>pos(1+k/2,55)),gold)],
      live:([i,j])=>{const {total,u,v}=read(i,j);return "A "+pin(i)+"    B "+pin(j)+"    "+num(total,4)+" A    "+num(u*u/lamp,3)+" / "+num(v*v/lamp,3)+" W";},
      judge([i,j]){
        const {u,v,total}=read(i,j),ok=good(i,j);
        return {ok,note:ok?"対称な接点では電球の電圧が等しい。区間が重なるとき、同じ接点に集まるとき、離れるときの全電流を比べよう。":
          !equal(u,v)?"抵抗が同じ電球では電力が電圧の2乗に比例する。各接点をそれぞれの電極から同じ距離に置こう。":
          total>goal?"明るさは同じだが全電流が大きい。各接点を自分の電極側へ1つ動かし、中央の電流の分かれ方を見よう。":
          "明るさは同じだが全電流が小さい。接点はもっと進める。互いに追い越すこともできるよ。"};
      }
    };
  });

  kit.consequence.add("diode-rectifier","谷に電荷をひとまとめに補う",c=>{
    const {ys:[valley,drop]}=c.anchor,peak=valley+drop,Cf=100/drop;
    const q=[20,55,35][c.round],delay=[3.5,7,8.5][c.round];
    const begin=i=>(i+1)/2,charge=j=>5*j,high=(i,j)=>peak+(charge(j)-10*begin(i))/Cf;
    const end=j=>valley+charge(j)/Cf,mean=(i,j)=>peak-drop/2+charge(j)/Cf*(1-begin(i)/10);
    const targets=[valley+q/Cf,peak-drop/2+q/Cf*(1-delay/10)];
    const X=t=>41+40*t,Y=y=>98+(peak-y)*88/drop;
    const board=grid(18,16,(i,j)=>[X(begin(i)),Y(high(i,j))]);
    const time=i=>begin(i)+" ms",dose=j=>charge(j)+" μC";
    return {
      ask:"ピーク間の 10 ms に一度だけ充電する。段差の上端を左右に動かして時刻を、上下で電荷量を変えよう。次のピーク直前の電圧を "+num(targets[0],5)+" V、全区間の平均を "+num(targets[1],5)+" V にしよう。許容差は各 ±0.4 mV。充電後も元のピークを超えてはいけない。",
      hint:"負荷は 10 mA で、1周期に 100 μC 減る。元の峰と谷の差から 1 μC 当たりの電圧変化を求めよう。充電による段差は次の峰まで続く。増えた面積を 10 ms で割ると平均電圧の増加分になる。",
      axes:[axis("充電時刻",18,0,time),axis("補う電荷量",16,0,dose)],example:[round(2*delay)-1,q/5],
      draw([i,j],t){
        const x=X(begin(i)),y=Y(high(i,j)),base=Y(high(i,0)),col=y<98-1e-8?red:mint;
        // Count in equal charge increments along each sloping contour.
        for(let k=0;k<=16;k+=4){
          L(X(begin(0)),Y(high(0,k)),X(begin(18)),Y(high(18,k)),steel,1.2,true);
        }
        for(let k=0;k<=18;k+=2){
          const u=X(begin(k));
          L(u,Y(high(k,0)),u,Y(high(k,16)),steel,1.2,true);
        }
        L(41,98,441,98,dim,1.5,true);
        P([[x,base],[x,y],[441,Y(end(j))],[441,186]],"none",0,"#183c45",true);
        L(41,98,441,186,steel,2.6,true);
        P([[41,98],[x,base],[x,y],[441,Y(end(j))]],col,3.2);
        L(x,base,x,y,gold,4.5);
        if(j>0){
          dot(x,base,mint,4);
          dot(x,base+t*(y-base),gold,4);
        }
        if(y<98-1e-8)L(x,y,x,98,red,4.5);
        L(41,Y(mean(i,j)),441,Y(mean(i,j)),blue,1.7,true);
        strip(41,191,441,191,20,2);
        dot(441,Y(end(j)),gold);
        W(126,218,time(i),gold,18);W(341,218,dose(j),gold,18);
        W(115,15,"10 mA",ink,16);
        W(241,15,"ΔV  "+num(drop,3)+" V",dim,16);W(399,15,"10 ms",ink,16);
        dot(40,98,ink,3.2);dot(41,Y(mean(i,j)),blue,3.5);
      },
      grips:()=>[pad(0,1,board,gold)],
      live:([i,j])=>time(i)+"    "+dose(j)+"    V₁₀\u202f=\u202f"+num(end(j),5)+" V    ⟨V⟩\u202f=\u202f"+num(mean(i,j),5)+" V",
      judge([i,j]){
        const ok=equal(end(j),targets[0],.0004)&&equal(mean(i,j),targets[1],.0004)&&high(i,j)<=peak+1e-8;
        return {ok,note:ok?"最後の電圧は補った電荷量だけで決まる。平均値には電圧が高くなっていた時間も関係する。":
          high(i,j)>peak+1e-8?"充電直後の電圧が元のピークを超えた。充電を遅らせるか、電荷量を減らそう。":
          !equal(end(j),targets[0],.0004)?"まず次のピーク直前を見よう。段差の高さを変え、元の谷より何 V 高くなったかを調べよう。":
          mean(i,j)>targets[1]?"最後の値は合っているが、平均が高い。電荷量を保って充電を遅らせよう。":
          "最後の値は合っているが、平均が低い。同じ電荷量を早く補うほど曲線の下の面積は大きくなる。"};
      }
    };
  });

  kit.consequence.add("semiconductor-led","絞りで光子を集める",c=>{
    const {z:I,ys:[P0]}=c.anchor,lambda=1240*I/P0;
    const pitch=[2000,1500,1800][c.round],m=[1,1,2][c.round],goal=[.8,1.5,2][c.round];
    const theta=Math.asin(m*lambda/pitch)/rad,total=.625*I;
    const sensor=list(36,i=>point(40,188,176,-1.5*i*rad));
    const radius=j=>j/2,blade=j=>point(353,113,4.2*j,-PI*.25);
    const degrees=i=>1.5*i+"°",mm=j=>radius(j)+" mm";
    const count=j=>total*(radius(j)/10)**2;
    return {
      ask:"測った LED を 1 μs 点灯し、光を格子間隔 "+pitch+" nm の回折格子に垂直に当てる。センサーを円弧上の "+m+"次の位置まで動かし、最も近い 1.5° 刻みに合わせよう。この次数の光は全光子の 10% で、半径 10 mm の円内に一様に広がる。右の絞りで "+goal+"×10⁹ 個の光子を受けよう。半径は最も近い 0.5 mm 刻みを使う。",
      hint:"光出力 mW を電流 mA で割ると光子1個のエネルギーが eV で分かる。1240 をその値で割ると波長の概算値が nm で出る。格子間隔×sin θ は次数×波長。電気素量を 1.6×10⁻¹⁹ C として、光子数を面積比で求めよう。",
      axes:[axis("センサーの角度",36,0,degrees),axis("絞りの半径",20,0,mm)],
      example:[round(theta/1.5),round(20*sqrt(goal/total))],
      draw([i,j],t){
        for(let h=0;h<6;h++)R(34,158+11*h,10,7,h===3?gold:dim,"none",2);
        A(6,188,31,188,ink,2);
        P(sensor,dim,2.5);
        for(let k=0;k<=36;k+=2)L(...point(40,188,k%6?169:162,-1.5*k*rad),...sensor[k],dim,1.7);
        L(40,188,...sensor[i],gold,2.6,true);L(40,188,227,188,steel,1.4);
        const t0=-1.5*i*rad;
        L(...point(...sensor[i],-16,t0+PI/2),...point(...sensor[i],16,t0+PI/2),gold,5);
        W(75,26,"m = "+m,dim,17);W(74,55,pitch+" nm",ink,17);W(143,219,degrees(i),gold,18);
        C(353,113,94,"#152d42",steel,3);C(353,113,84,steel);
        for(let k=0;k<10;k++){
          const d=PI*k/5;
          L(...point(353,113,j*4.2,d),...point(353,113,84,d+.47*(1-j/20)),dim,1.6);
        }
        C(353,113,4.2*j,"#835e23",gold,2);
        L(353,113,...blade(j),ink,2);dot(353,113,ink,3);
        W(354,224,mm(j),mint,18);
      },
      grips:()=>[rail(0,sensor,gold),rail(1,list(20,blade),mint)],
      live:([i,j])=>degrees(i)+"    d sin θ = "+num(pitch*sin(1.5*i*rad),2)+" nm    "+mm(j)+"    "+num(.25*j*j,2)+"%",
      judge([i,j]){
        const aligned=equal(1.5*i,theta,.75),ok=aligned&&equal(radius(j),10*sqrt(goal/total),.25);
        return {ok,note:ok?"向きを決めるのは光子1個のエネルギー。絞りをどれだけ開くかには、送られた光子の総数も関係する。":
          !aligned?"まず波長と次数を求めよう。電流で光子の数は変わるが、電流そのものは光子のエネルギーではない。":
          count(j)>goal?"位置は合っている。光子が多すぎるので、面積の比を考えて絞りを小さくしよう。":"向きは合っている。1 μs に通った電気量から電子数を求めよう。この次数に届くのはその10分の1だ。"};
      }
    };
  });

  kit.consequence.add("oscilloscope","8個の標本点で波形を再現",c=>{
    const {x,z,ys:[cycles,rows]}=c.anchor,T=10*x/cycles,peak=z*rows/2;
    const wave=t=>peak*sin(2*PI*t/T),stamp=i=>i/8,duration=j=>2+j/8;
    const samples=(i,j)=>list(7,n=>wave(stamp(i)+duration(j)*n));
    const goal=samples([4,14,20][c.round],[8,28,20][c.round]);
    const pt=n=>[25+n*5.4,66-12*wave(n/8)];
    const timing=i=>num(stamp(i),3)+" ms",step=j=>num(duration(j),3)+" ms";
    const matches=(i,j)=>samples(i,j).every((v,k)=>equal(v,goal[k],.05));
    return {
      ask:"元の画面の横10目盛りに入る周期数と上下の高さから信号を再現する。上の青い針で開始時刻を、金色の針との距離で標本化間隔を決めよう。8個の値を下の丸に合わせる。許容差は ±0.05 V。初めの2点は "+goal.slice(0,2).map(v=>num(v,3)).join("、")+" V。",
      hint:"1目盛りの時間を10倍して周期数で割ると1周期分になる。上向きにゼロを通る時刻を0とし、同じ時間ずつ進んだとき、点の動きはどう見える？ 記録が同じなら間隔も同じだろうか？",
      axes:[axis("最初の針の時刻",31,0,timing),axis("針の時間間隔",32,0,step)],example:indexed(31,32,matches),
      draw([i,j],t){
        L(25,66,453,66,dim,1.4);P(list(79,pt),steel,2.7);
        const k=i+16+j;
        P(list(16+j,n=>pt(n+i)),mint,2.3);
        for(const [n,col]of [[i,blue],[k,gold]])L(pt(n)[0],pt(n)[1],pt(n)[0],112,col,2);
        W(119,130,timing(i),blue,17);W(345,130,"Δt   "+step(j),gold,17);
        L(29,188,451,188,steel,1.4);
        const trace=samples(i,j),pos=(k,u)=>[30+60*k,188-10*u];
        P(trace.map((u,k)=>pos(k,u)),dim,1.7);
        for(const [n,u]of trace.entries()){
          C(...pos(n,goal[n]),8,"none",mint,2.6);
          dot(...pos(n,u),n===0?blue:n===1?gold:ink,4.5);
        }
      },
      grips:([i])=>[rail(0,list(31,pt),blue),rail(1,list(32,j=>pt(i+16+j)),gold)],
      live:([i,j])=>timing(i)+"    Δt "+step(j)+"    V   "+samples(i,j).map(v=>num(v,2)).join("  "),
      judge([i,j]){
        const ok=matches(i,j);
        return {ok,note:ok?"8点が重なった。間隔が半周期より長いと、点が逆向きに進むように見えたり、別の設定が全く同じ記録を作ったりする。":
          !equal(wave(stamp(i)),goal[0],.05)?"まず最初の点を合わせよう。正弦波で同じ高さになる場所は、上りにも下りにもある。":
          "最初の点は合った。最初の針を固定して間隔を変えよう。続く点が合わなければ、同じ高さの別の開始位置を試そう。"};
      }
    };
  });

  kit.consequence.add("household-circuit","2台の電力量計の端数を読む",c=>{
    const {x,z,ys:[a,b]}=c.anchor,tx=[6,18,24][c.round],tz=[24,12,6][c.round];
    const kwh=(I,d)=>I*.05-(max(0,d*x)*(30-tx)+max(0,d*z)*(30-tz))/60000;
    const readings=[(65+round(100*kwh(a,1)))%100,(73+round(100*kwh(b,-1)))%100];
    const dials=[0,1].map(k=>list(99,i=>point(122+236*k,107,87,(i*(k?-3.6:3.6)-90)*rad)));
    const mark=i=>(i/100).toFixed(2)+" kWh";
    return {
      ask:"既存の負荷は両系統とも30分間使う。測った看板は "+tx+" 分、保温器は "+tz+" 分だけ使う。計器は1回転 1 kWh。A は時計回り、B は反時計回りで、初めは 0.65 と 0.73。針を動かし、30分後の端数を示そう。",
      hint:"元の電流は2台とも使用中の値。系統ごとに 100 V と電流と 0.5 時間を掛け、使わなかった分を引こう。2台とも同じ系統から引かないように。1回転したら端数だけ残す。",
      axes:[axis("電力量計 A",99,65,mark),axis("電力量計 B",99,73,mark)],example:readings,
      draw(s,t){
        for(const [k,dial]of dials.entries()){
          const x=122+236*k,base=k?73:65,col=k?gold:blue,theta=n=>(n*(k?-3.6:3.6)-90)*rad;
          C(x,107,98,"#172d43",steel,3);
          for(let n=0;n<100;n++)L(...point(x,107,n%10?n%5?83:78:73,theta(n)),...dial[n],n%10?steel:dim,n%10?1.4:2);
          for(let n=0;n<100;n+=25)W(...point(x,107,58,theta(n)),n,dim,16);
          P(curve(50,u=>point(x,107,92,theta(base+u*((s[k]-base+100)%100)))),col,3);
          dot(...point(x,107,92,theta(base)),mint,4);
          if(min(s[k]%25,25-s[k]%25)<4){
            L(x,107,...point(x,107,42,theta(s[k])),col,3.6);
            L(...point(x,107,72,theta(s[k])),...dial[s[k]],col,3.6);
          }else L(x,107,...dial[s[k]],col,3.6);
          C(x,107,17,bg,col,2);W(x,107,k?"↺":"↻",ink,21);
          W(x,221,(k?"B  ":"A  ")+mark(s[k]),col,17);
        }
      },
      grips:()=>[rail(0,dials[0],blue),rail(1,dials[1],gold)],
      live:([i,j])=>"A  "+mark(i)+"   +"+mark((i-65+100)%100)+"    B  "+mark(j)+"   +"+mark((j-73+100)%100),
      judge([i,j]){
        const ok=i===readings[0]&&j===readings[1];
        return {ok,note:ok?"電流が同じなら、同時に使った瞬間の電力も同じ。使う時間が異なれば電力量計が回る角度は変わりうる。":
          (i!==readings[0]?"A の針を見直そう。":"A は合ったので B を見よう。")+"まず各機器の接続先を確認しよう。W と分の積を 60000 で割ると kWh になる。"};
      }
    };
  });

  kit.consequence.add("bode-low-pass","2台の電圧計から周波数の配分を探る",c=>{
    const {ys:[lo,hi]}=c.anchor,a=10**(lo/10),b=10**(hi/10);
    const dry=[2.25,2,2.5][c.round],wet=[.6,1.1,1.6][c.round];
    const q=(dry*dry*b-wet*wet)/(b-a),L0=sqrt(q),H0=sqrt(dry*dry-q);
    const X=[64,175],Y=j=>172-4.7*j;
    const input=(i,j)=>hypot(i,j)/10,output=(i,j)=>sqrt(i*i*a+j*j*b)/10;
    const level=i=>num(i/10,1)+" V";
    return {
      ask:"元のフィルターに 200 Hz と 4 kHz の正弦波を同時に通す。長時間測った合成信号の実効値は入力 "+dry+" V、出力 "+wet+" V。2本のスペクトル線の先端を動かし、各入力の実効値を最も近い 0.1 V 刻みで合わせよう。",
      hint:"異なる周波数を長時間平均すると実効値の2乗を足せる。フィルターを通すと各周波数の2乗値に 10 の「デシベル値を10で割った数」乗を掛ける。入力の線と隣の紫の出力の線を比べ、どちらが強く減衰するか考えよう。",
      axes:[axis("200 Hz",30,0,level),axis("4 kHz",30,0,level)],
      example:[round(10*L0),round(10*H0)],
      draw([i,j],t){
        R(15,14,225,174,"#142b40",steel,6);
        for(let k=0;k<=30;k+=5)L(24,Y(k),229,Y(k),k%10?steel:dim,1.2);
        for(const [k,n,gain,col]of [[0,i,a,blue],[1,j,b,gold]]){
          const x=X[k],out=n*sqrt(gain);
          L(x,Y(0),x,Y(n),col,6);L(x+27,Y(0),x+27,Y(out),violet,6);
          L(x+19,Y(out),x+35,Y(out),violet,2.8);
          W(x+10,205,k?"4 kHz":"200 Hz",col,16);
          W(x+10,227,level(n),ink,17);
        }
        // A full 200 Hz cycle and twenty cycles at 4 kHz share one sweep.
        // Input and output meters below use time averages, not this
        // particular illustrative choice of zero initial phase.
        R(256,14,210,79,"#142b40",steel,5);
        L(263,54,459,54,dim,1.6,true);
        const wave=u=>[263+196*u,54-.56*(i*sin(2*PI*u)+j*sin(40*PI*u))];
        P(curve(200,wave),mint,1.8);dot(...wave(t),ink,3.1);
        for(const [k,v,target,col]of [[0,input(i,j),dry,ink],[1,output(i,j),wet,violet]]){
          const y=137+66*k;
          W(361,y-22,(k?"OUT  ":"IN  ")+num(v,3)+" V",col,17);
          L(266,y+4,456,y+4,steel,9);
          L(266,y+4,266+43*v,y+4,col,6);
          L(266+43*target,y-5,266+43*target,y+14,mint,2.4);
        }
      },
      grips:()=>[rail(0,line(30,X[0],Y(0),X[0],Y(30)),blue),rail(1,line(30,X[1],Y(0),X[1],Y(30)),gold)],
      live:([i,j])=>"200\u202fHz\u202f"+level(i)+"    4\u202fkHz\u202f"+level(j)+"    IN\u202f"+num(input(i,j),3)+" V    OUT\u202f"+num(output(i,j),3)+" V",
      judge([i,j]){
        const ok=equal(i/10,L0,.05)&&equal(j/10,H0,.05);
        return {ok,note:ok?"2成分の2乗の和は入力で決まる。出力で高周波が弱くなるので、2台目の電圧計で配分が分かる。":
          !equal(i/10,L0,.05)?"まず出力側を見よう。4 kHz は大きく減衰したので、出力を左右するのは主に低周波の成分だ。":
          "低周波は最も近い目盛りに合った。高周波を求めるときは丸める前の低周波を使い、入力の2乗からその2乗を引こう。"};
      }
    };
  });

  kit.consequence.add("parallel-plate-capacitor","極板を動かして電荷を分ける",c=>{
    const {x,ys:[C0,U0]}=c.anchor,Q=C0*U0,U=[1,3,5][c.round],delivered=[20,30,20][c.round];
    const cap=i=>2*C0*x/(i+1),V=(i,j)=>Q/(cap(i)+2*j);
    const X=i=>58+6*i,Y=134,sector=j=>point(350,Y,82,(180+15*j)*rad);
    const distance=i=>(i+1)/2+" mm",receiver=j=>2*j+" nF";
    return {
      ask:"元のコンデンサーを電源から切り離したまま金色の板を動かす。すき間は誘電体で満たす。右の扇形の板を回し、電荷を持たないコンデンサーの容量を選ぼう。並列につないだ後の共通の電圧を "+U+" V、右に移る電荷を "+delivered+" nC にしよう。漏れ電流は無視する。",
      hint:"元の静電容量と電圧の積が電荷の総量で、これは変わらない。静電容量は板の間隔に反比例する。並列につないだ後は両端の電圧が等しいので、右の容量から移る電荷が分かる。",
      axes:[axis("左の極板間隔",24,2*x-1,distance),axis("右の静電容量",12,0,receiver)],
      example:[round(2*x*C0*U/(Q-delivered))-1,delivered/(2*U)],
      draw([i,j],t){
        const end=X(i),q=2*j*V(i,j);
        W(119,25,"Q₀ = "+num(Q)+" nC",ink,18);
        W(354,25,"C₂ = "+receiver(j),gold,18);
        // Fixed half-plate and movable fan go to different terminals.
        // Show both return paths, including at zero overlap.
        const path=[[end,54],[end,51],[232,51],[232,146],[350,146],[350,Y]];
        P([[29,54],[29,41],[451,41],[451,Y],[438,Y]],blue,2.7);
        P(path,gold,2.7);
        if(j){
          const u=4.999*t,n=min(4,Math.floor(u));
          dot(...path[n].map((x,k)=>x+(u-n)*(path[n+1][k]-x)),gold,3.3);
        }
        R(31,59,end-31,96,"#15344c","none",2);
        R(24,54,10,106,blue);R(end-5,54,10,106,gold);
        for(let k=0;k<5;k++)L(38,68+k*19,end-10,68+k*19,dim,1.5,true);
        strip(58,170,202,170,24,4);
        const fixed=curve(60,u=>point(350,Y,88,PI*(1+u)));
        P(fixed,"none",0,"#1a3850",true);P(fixed,blue,2);
        if(j)P([[350,Y],...curve(45,u=>point(350,Y,82,(180+15*j*u)*rad))],gold,2,"#72552e",true);
        for(let n=0;n<=12;n++)L(...point(350,Y,72,(180+15*n)*rad),...sector(n),dim,1.4);
        L(350,Y,...sector(j),gold,3);port(350,Y);
        W(116,194,distance(i)+"   "+num(cap(i),2)+" nF",blue,16);
        W(355,169,"Q₂ = "+num(q,2)+" nC",gold,17);
        L(37,221,441,221,blue,7);L(441-404*q/Q,221,441,221,gold,7);
        L(441-404*delivered/Q,211,441-404*delivered/Q,231,ink,2.4);
      },
      grips:()=>[rail(0,line(24,X(0),108,X(24),108),gold),rail(1,list(12,sector),mint)],
      live:([i,j])=>distance(i)+"    "+receiver(j)+"    U\u202f=\u202f"+num(V(i,j),3)+" V    Q₂\u202f=\u202f"+num(2*j*V(i,j),3)+" nC",
      judge([i,j]){
        const ok=equal(U,V(i,j))&&equal(2*j*V(i,j),delivered);
        return {ok,note:ok?"2つのコンデンサーの電圧は最後に等しくなる。電荷を左右で足すと、板を動かす前の総量に戻る。":
          !equal(2*j*U,delivered)?"右に移す電荷を目標電圧で割り、扇形の板をどこまで回すか考えよう。":
          "右の容量は合った。総量から右に渡した分を引くと、左に残る電荷になる。そこから左の板の間隔を求めよう。"};
      }
    };
  });

  kit.consequence.add("induction","磁束が変化する途中で電流を逆向きにする",c=>{
    const {z:T,ys:[E]}=c.anchor,f=[.4,.6,.3][c.round],to=Math.sign(E)*[.3,.4,1.4][c.round];
    const L0=i=>25*(i+1),bias=j=>(j-15)/10,final=(i,j)=>bias(j)+E*T/L0(i);
    const X=i=>32+10*i,Y=i=>118-54*bias(i);
    const core=i=>L0(i)+" mH",initial=j=>pm(bias(j),1)+" A";
    return {
      ask:"測った長方形の電圧パルスを別の理想コイルに加える。左の鉄心を動かしてインダクタンスを選び、右の始点で初めの電流を決めよう。電流は "+num(T*f)+" ms でゼロを通り、 "+T+" ms 後の終了時に "+pm(to)+" A。",
      hint:"元の電圧の符号を保とう。理想コイルの電流の変化量は電圧と時間の積をインダクタンスで割った値で、ms と mH は対にして使える。ゼロを通ってから終点まで何 ms あるかな？",
      axes:[axis("コイルの鉄心",15,2,core),axis("初めの電流",30,15,initial)],
      example:[round(E*T*(1-f)/(25*to))-1,15-round(10*to*f/(1-f))],
      draw([i,j],t){
        const high=final(i,j),Y0=u=>max(29,min(204,118-54*u)),I=t=>bias(j)+E*T/L0(i)*t;
        W(105,21,pm(E)+" V",ink,17);
        R(20,37,174,43,"#19354a",steel,4);
        L(26,58,188,58,dim,1.7,true);
        const h=58-15*Math.sign(E);
        P([[25,58],[38,58],[38,h],[175,h],[175,58],[188,58]],mint,3.3);
        dot(38+137*t,h,ink,3);
        R(28,110,X(i)-16,22,dim,"none",3);
        for(let k=0;k<12;k++){
          const x=43+11*k;
          P(curve(18,v=>point(x+5,121+21*sin(2*PI*v),5,2*PI*v)),gold,2.5);
        }
        L(22,156,188,156,steel,2.5);strip(32,160,182,160,15,5);
        W(107,191,core(i),gold,18);W(107,218,initial(j),blue,17);
        L(245,118,455,118,dim,1.6);
        strip(245,199,245,37,30,5);
        L(245+210*f,29,245+210*f,205,mint,1.5,true);
        C(245+210*f,118,6,bg,mint,2);
        C(455,Y0(to),6,bg,mint,2);
        const end=abs(high)<=1.62?1:min(1,(Math.sign(high)*1.62-bias(j))/(high-bias(j)));
        L(245,Y(j),245+210*end,Y0(I(end)),gold,3.2);
        if(end<1)A(245+210*(end*.9),Y0(I(end*.9)),245+210*end,Y0(I(end)),red,3.4);
        dot(245+210*min(t,end),Y0(I(min(t,end))),gold);
        W(353,218,T+" ms   "+pm(high,3)+" A",ink,16);
      },
      grips:()=>[rail(0,line(15,32,121,182,121),gold),rail(1,line(30,245,199,245,37),blue)],
      live:([i,j])=>core(i)+"    "+initial(j)+" → "+pm(final(i,j),3)+" A",
      judge([i,j]){
        const zero=equal(bias(j)+f*E*T/L0(i),0),ok=zero&&equal(final(i,j),to);
        return {ok,note:ok?"電圧の向きは変わらなくても電流は途中で反転できる。パルスで決まるのは変化量なので、初めの電流も必要になる。":
          !equal(E*T*(1-f)/L0(i),to)?"ゼロを通った後の傾きからインダクタンスを求めよう。鉄心を深く入れるほど同じ電圧でも電流の変化は遅くなる。":
          "傾きは合った。途中でゼロを通るには、初めの電流をパルスによる変化と逆向きにしよう。"};
      }
    };
  });

  kit.consequence.add("ac-generator","おもりの落下で発電機を回す",c=>{
    const {ys:[hz,peak]}=c.anchor,load=[6,2,1][c.round],speed=[6,12,18][c.round];
    const r=i=>i+3,ohms=j=>2+2*j,V=i=>.2*PI*hz*r(i);
    const power=j=>peak**2/(2*ohms(j)),F=(i,j)=>100*power(j)/V(i);
    const radius=i=>r(i)+" mm",R0=j=>ohms(j)+" Ω";
    const pass=(i,j)=>equal(V(i),PI*speed,.01)&&equal(F(i,j),load,load*.03);
    const handle=i=>point(110,113,4.6*r(i),-PI/4);
    return {
      ask:"発電機の軸にドラムを付ける。重さ "+load+" N のおもりを "+speed+"π cm/s のほぼ等速で下ろし、測った平均回転数を保つ。縁を動かして半径を選び、右の負荷端子で平均制動力と重さの差を 3% 以内にしよう。損失と回転むらは無視する。",
      hint:"1回転でほどけるひもの長さは円周。交流の測定値は最大値で、純抵抗の平均電力は最大電圧の2乗を抵抗の2倍で割った値。等速なら、おもりが失う位置エネルギーは全て電気エネルギーになる。",
      axes:[axis("巻き胴の半径",17,5,radius),axis("負荷抵抗",44,0,R0)],
      example:indexed(17,44,pass),
      draw([i,j],t){
        const d=4.6*r(i),pull=F(i,j),x=110+d;
        C(110,113,97,"#12283f",steel,2);
        C(110,113,d,"#244760",blue,3);
        for(let k=0;k<5;k++)L(110,113,...point(110,113,d,.4*k*PI+t*2*PI),dim,1.8);
        L(110,113,...handle(i),mint,3);port(110,113);
        L(x,113,x,157+18*t,gold,2.2);
        R(x-14,156+18*t,28,25,gold,dim,4);
        W(x,168+18*t,load+"N",bg,16);
        W(110,222,radius(i),mint,17);
        W(334,51,hz+" Hz",ink,17);
        C(268,77,24,bg,ink,2);P(curve(32,u=>[251+u*34,77-10*sin(u*2*PI)]),gold,2.2);
        P([[268,53],[268,14],[321,14]],dim,2.2);
        S(321,14,375,14,5,6,ink);
        P([[375,14],[435,14],[435,31]],dim,2.2);
        S(435,31,435,216,22,8,ink);
        const Y=31+4.2*j;
        P([[268,101],[268,122],[385,122],[385,Y],[435,Y]],gold,2.5);
        W(312,148,R0(j),gold,17);W(312,181,num(power(j),3)+" W",ink,17);
        W(312,214,num(pull,3)+" N",blue,17);
      },
      grips:()=>[rail(0,list(17,handle),mint),rail(1,line(44,435,31,435,215.8),gold)],
      live:([i,j])=>radius(i)+"    "+R0(j)+"    "+num(V(i)/PI,2)+"π cm/s    "+num(F(i,j),3)+" N",
      judge([i,j]){
        const ok=pass(i,j);
        return {ok,note:ok?"回転数から1秒に何周分のひもがほどけるかが分かる。負荷の消費電力を下降速度で割ると平均制動力になる。":
          !equal(V(i),PI*speed,.01)?"1秒の回転数と必要な下降速度から円周を求めよう。mm と cm の換算にも気を付けよう。":
          F(i,j)>load?"制動が強すぎる。最大電圧が一定なら抵抗を大きくすると平均電力が下がる。":
          "制動が弱い。負荷を微調整する前に下降速度を m/s に直し、重さとの積から必要な電力を求めよう。"};
      }
    };
  });

  kit.consequence.add("transformer","変圧器の同相電流と直交電流",c=>{
    const primary=c.anchor.ys[0],U=sqrt(72*primary),target=[9,18,9][c.round],ratio=[1,-.5,-2][c.round];
    const chips=[.25,.5,1,2,4],active=s=>chips.reduce((u,z,k)=>u+z*s[k],0),reactive=j=>(j-24)/4;
    const amount=round(4*target/U),x=s=>40+16*active(s),Y=j=>216-4*j,key=k=>28+46*k;
    const label=j=>pm(reactive(j))+" A";
    return {
      ask:"一次側は 12 V のまま、二次側を電子負荷に替える。右のスイッチで同相電流を組み合わせ、左の合成電流の矢印の先を上下に動かして直交成分を調整しよう。進みを正とする。一次側の有効電力を "+target+" W、直交電流を同相電流の "+pm(ratio)+" 倍にしよう。各値は実効値。",
      hint:"元の 6 Ω 負荷と一次電流の測定値から二次電圧を求めよう。理想変圧器の両側で有効電力は等しく、元の負荷は純抵抗。交換後は同相成分だけが有効電力を消費し、2つの成分の比は変圧しても変わらない。",
      axes:[...chips.map(n=>choice(n+" A",["未接続","接続"])),axis("直交電流",48,24,label)],
      example:chips.map((_,k)=>amount>>k&1).concat(24+round(amount*ratio)),
      draw(s,t){
        const a=active(s),b=reactive(s[5]),u=x(s),h=Y(s[5]);
        // One ampere is 16 px on either axis. The reactive jaw follows
        // the active tip when a branch is switched, without changing I⊥.
        R(27,12,152,216,"#14283f",steel,8);
        for(let n=0;n<9;n++)L(40+16*n,24,40+16*n,216,steel,1.2);
        for(let n=0;n<=12;n++)L(40,24+16*n,168,24+16*n,steel,1.2);
        L(40,120,169,120,dim,1.6);L(40,24,40,216,dim,1.6);
        L(u,24,u,216,gold,1.6,true);
        L(40,120,u,120,blue,4);L(u,120,u,h,gold,4);
        if(a||b){
          A(40,120,u,h,mint,2.5);
          dot(40+(u-40)*t,120+(h-120)*t,ink,3.3);
        }
        port(40,120,ink);
        W(201,24,"+6",dim,16);W(201,216,"−6",dim,16);
        for(const [k,n]of chips.entries()){
          const y=key(k),col=s[k]?blue:dim;
          W(355,y,n+" A",col,16);
          R(389,y-16,76,32,s[k]?"#205371":"#142131",s[k]?blue:steel,6);
          L(403,y,451,y-(s[k]?0:11),col,3.7);
          port(403,y,col);port(451,y,col);
        }
        for(const [k,[name,reading,col]]of [["I∥",num(a)+" A",blue],["I⊥",label(s[5]),gold],["P",num(U*a,2)+" W",mint]].entries()){
          W(264,35+71*k,name,col,17);
          W(264,62+71*k,reading,ink,18);
        }
      },
      grips:s=>[...chips.map((n,k)=>({...toggle(k,427,key(k),blue,n+" A"),mark:false,radius:33})),rail(5,line(48,x(s),Y(0),x(s),Y(48)),gold)],
      live:s=>"I∥\u202f=\u202f"+active(s)+" A    I⊥\u202f=\u202f"+label(s[5])+"    P\u202f=\u202f"+num(U*active(s),3)+" W",
      judge(s){
        const a=active(s),b=reactive(s[5]),ok=equal(U*a,target)&&equal(b,ratio*a);
        return {ok,note:ok?"有効電力は同相電流で決まる。直交成分を加えると全電流の実効値は大きくなるが、電圧が一定なら有効電力は変わらない。":
          !equal(U*a,target)?"一次電圧の 12 V と元の測定値を掛けると、元の有効電力が出る。さらに 6 Ω を掛けて平方根を取ると二次電圧になる。":
          "同相成分は合った。指定の比の符号を見よう。進みは上、遅れは下だ。"};
      }
    };
  });

  kit.consequence.add("motional-emf","充電したコンデンサーで導体棒を押す",c=>{
    const {z:B,ys:[E]}=c.anchor,F=[.125,-.25,.375][c.round],J=[.5,-2,4.5][c.round];
    const bias=i=>i/4-6,cap=j=>1.5+j/2,pull=i=>-.25*B*(E-bias(i)),kick=(i,j)=>2*cap(j)*pull(i);
    const X=t=>164+t*11.5,Y=u=>120-u*16;
    const tail=i=>E+(bias(i)-E)/Math.E;
    const volts=i=>pm(bias(i))+" V",size=j=>cap(j)+" mF";
    return {
      ask:"2 Ω と充電済みコンデンサーで回路を閉じ、棒の速さと向きを保つ。曲線の始点で初期電圧を、金色の減衰点で容量を変えよう。初めの磁気力を "+pm(F,3)+" N、全時間の磁気力の力積を "+pm(J)+" mN·s にしよう。右向きを正とする。",
      hint:"初めの電流は測った起電力から初期電圧を引き 2 Ω で割った値。磁気力は −0.5BI。電流は電圧差とともに減衰する。金色の点は時定数 RC 後にあり、力積は初めの磁気力と RC の積。磁場の符号にも注意しよう。",
      axes:[axis("初期電圧",48,0,volts),axis("静電容量",19,0,size)],
      example:[round((E+4*F/B+6)*4),round(J/F-3)],
      draw([i,j],t){
        const f=pull(i),tau=2*cap(j),y=t=>Y(E+(bias(i)-E)*exp(-t/tau));
        W(73,25,pm(E)+" V",ink,18);W(73,52,pm(B)+" T",dim,17);
        L(18,87,128,87,dim,4);L(18,157,128,157,dim,4);
        R(66,77,14,90,steel,ink,3);
        for(const x of [36,107])W(x,99,B>0?"⊗":"⊙",dim,17);
        A(73,125,73+49*Math.tanh(3*f),125,mint,4.6);
        W(74,194,pm(f,3)+" N",mint,16);
        W(73,219,size(j),gold,17);
        strip(164,216,164,24,48,8);
        L(164,Y(E),450,Y(E),dim,1.8,true);L(164,Y(0),450,Y(0),steel,1.4);
        P(curve(72,f=>[X(24*f),y(24*f)]),blue,3);
        L(X(tau),y(tau),X(tau),204,gold,1.8,true);
        dot(X(24*t),y(24*t),ink,4);
        W(322,27,"U  (V)",dim,16);
        W(319,224,"RC = "+tau+" ms",gold,17);
      },
      grips:([i])=>[rail(0,line(48,164,216,164,24),blue),rail(1,line(19,X(3),Y(tail(i)),X(22),Y(tail(i))),gold)],
      live:([i,j])=>volts(i)+"    "+size(j)+"    F₀ = "+pm(pull(i),4)+" N    J = "+pm(kick(i,j),4)+" mN·s",
      judge([i,j]){
        const f=pull(i),ok=equal(f,F)&&equal(kick(i,j),J);
        return {ok,note:ok?"初期電圧は初めの電流を変え、磁気力を反転させることもできる。初期電圧を保って容量を変えると、力の続く時間が変わる。":
          !equal(f,F)?"磁場の向きを含めて初めの電流を求めよう。初期電圧が棒の起電力を上回ると電流は逆向きになる。":
          "初めの磁気力は合った。力積を初めの磁気力で割ると時定数になる。mN·s を N で割ると ms が得られる。"};
      }
    };
  });

  kit.consequence.add("rail-rods","動くカメラから磁気力の仕事を読む",c=>{
    const {x,z,ys:[gap,I]}=c.anchor;
    const back=[-.25,-1.125,.5][c.round],front=[-.75,-.375,-2.5][c.round];
    const time=i=>(i+1)/4,shift=j=>j/4;
    const work=(i,j)=>[I*(x*time(i)-shift(j)),-I*(z*time(i)-shift(j))];
    const T=-(back+front)/(I*(z-x)),sec=i=>time(i)+" s",meters=j=>shift(j)+" m";
    const X=d=>26+14.9*d,Y=d=>152+10.5*d;
    const frontTrack=list(31,i=>[X(gap+z*time(i)),47]);
    const camera=list(48,j=>[X(shift(j)),110]);
    return {
      ask:"測った間隔から、2 本の棒はそれぞれ等速で動く。上のレールで前の棒を動かして撮影時刻を選び、カメラを等速で右へ動かしたときの終点に置こう。下はカメラから見た棒で、破線は初めの位置。後ろの棒に磁力がする仕事が "+pm(back,3)+" J、前の棒には "+pm(front,3)+" J。どんな写真になる？",
      hint:"レールの間隔は 1 m、磁束密度は 1 T。力の大きさはどちらも I N で、後ろの棒は右向き、前の棒は左向き。変位からカメラの移動分を引く。2つの仕事を足すとカメラの移動分はどうなる？",
      axes:[axis("経過時間",31,0,sec),axis("カメラの右移動",48,0,meters)],
      example:[round(T*4)-1,round(4*(x*T-back/I))],
      draw([i,j],t){
        const seconds=time(i),s=shift(j),a=x*seconds,b=gap+z*seconds;
        W(72,16,sec(i),gold,18); W(315,16,"Δx = "+num(b-a)+" m",ink,17);
        for(const [f,v,y]of [[X,0,47],[Y,s,180]]){
          const left=f(f===X?0:-12),right=f(29);
          for(const h of [y-12,y+12])L(left,h,right,h,steel,4);
          for(const u of [0,gap])L(f(u),y-20,f(u),y+20,dim,2,true);
          for(const [u,o,col,dir] of [[a,0,blue,1],[b,gap,gold,-1]]){
            const after=f(u-v),before=f(o);
            const h=dir>0?y-19:y+19;
            R(after-5,y-16,10,32,col,"none",2);
            if(f===Y){
              A(after,y,after+dir*22,y,col,2.8);
              if(abs(after-before)>1) L(before,h,after,h,col,2.6);
              dot(before+(after-before)*t,h,col);
            }
          }
        }
        const pos=X(s);
        strip(frontTrack[0][0],69,frontTrack[31][0],69,31,4);
        strip(X(0),131,X(12),131,48,8);
        L(X(0),110,pos,110,mint,2.7);
        L(pos,110,Y(0),160,mint,1.6,true);
        R(pos-15,98,30,24,"#1e4854",mint,4);
        P([[pos-8,98],[pos-5,93],[pos+5,93],[pos+8,98]],mint,2);
        C(pos,110,8,bg,mint,2);
        W(346,107,meters(j)+"    "+num(s/seconds,2)+" m/s",mint,17);
        W(119,222,"W₁  "+pm(work(i,j)[0],3)+" J",blue,17);
        W(354,222,"W₂  "+pm(work(i,j)[1],3)+" J",gold,17);
      },
      grips:()=>[rail(0,frontTrack,gold),rail(1,camera,mint)],
      live:([i,j])=>sec(i)+"    "+meters(j)+"    "+work(i,j).map((x,k)=>(k?"W₂":"W₁")+"\u202f"+pm(x,3)+" J").join("   "),
      judge([i,j]){
        const [a,b]=work(i,j),ok=equal(a,back)&&equal(b,front);
        return {ok,note:ok?"カメラが変わると各棒の変位と仕事も変わる。2つの力が等大逆向きなので仕事の合計は基準系によらず、失われた力学的エネルギーはジュール熱になる。":
          !equal(a+b,back+front)?"2つの仕事の和を比べよう。棒の間隔の変化はカメラを動かしても変わらない。合計を変えるのは時間だ。":
          "合計は合った。後ろの棒に働く力は右向きだ。カメラが後ろの棒より速いとき、その棒はどちらへ動いて見える？"};
      }
    };
  });

  kit.consequence.add("antenna-resonance","2局までの波の数から発信源を探す",c=>{
    const wavelength=300/c.anchor.ys[0],a=[1.25,1.5,1.75][c.round],b=[1.5,1.25,1.75][c.round];
    const baseline=2.4,x0=baseline/2+(a*a-b*b)*wavelength*wavelength/(2*baseline),y0=sqrt((a*wavelength)**2-x0*x0);
    const X=i=>i/10-.5,Y=j=>j/10,source=(i,j)=>[41+i*3.72,207.5-j*3.72];
    const panel=grid(34,52,source),left=source(5,0),right=source(29,0);
    const d=(i,j,k)=>hypot(X(i)-k*baseline,Y(j))/wavelength;
    return {
      ask:"測った共振周波数を使う。A、B 局は (0, 0)、(2.4, 0) m。同じ発信源からの距離はそれぞれ "+a+"、"+b+"波長分で、整数部分も分かっている。発信源を2局より上に置こう。両座標とも最も近い 0.1 m 刻みに合わせる。",
      hint:"300 を MHz の値で割ると波長が m で分かる。波の数を距離に直し、A と B を中心とする円を考えよう。2つの距離の2乗の差を取ると高さの項が消える。",
      axes:[axis("横座標",34,0,i=>num(X(i),1)+" m"),axis("高さ",52,0,j=>Y(j)+" m")],
      example:[5+round(10*x0),round(10*y0)],
      draw([i,j],t){
        R(29,6,152,210,"#142839",steel,5);
        for(let n=0;n<35;n+=5)L(...source(n,0),...source(n,52),steel,1);
        for(let n=0;n<=50;n+=5)L(...source(0,n),...source(34,n),steel,1);
        const src=source(i,j),travel=t*max(d(i,j,0),d(i,j,1));
        for(const [k,col] of [blue,gold].entries()){
          const q=k?right:left,z=d(i,j,k),Y0=64+108*k;
          L(...src,...q,col,2.4);port(...q,col);
          // The pulse travels the same number of wavelengths on both
          // paths in one frame. Only the nearer station receives it first.
          const progress=z?min(1,travel/z):1;
          for(let n=1;n<z;n++){
            C(sweep(src[0],q[0],n/z),sweep(src[1],q[1],n/z),3,bg,col,1.7);
          }
          dot(sweep(src[0],q[0],progress),sweep(src[1],q[1],progress),ink,3);
          if(progress===1)C(...q,10,"none",col,1.8);
          W(269,Y0-40,(k?"B":"A")+"  "+num(z,3)+" λ",col,17);
          L(221,Y0,455,Y0,steel,1.6);
          P(curve(96,f=>[220+230*f,Y0-20*sin(f*PI*2*z)]),col,2.7);
          dot(220+230*progress,Y0-20*sin(progress*PI*2*z),ink,3.3);
          W(401,Y0-40,"→ "+(k?b:a)+" λ",ink,17);
        }
        W(left[0],229,"A",blue,16);W(right[0],229,"B",gold,16);
        W(329,217,num(X(i),1)+" , "+Y(j)+" m",ink,17);
      },
      grips:()=>[pad(0,1,panel,mint)],
      live:([i,j])=>"("+num(X(i),1)+", "+Y(j)+") m    A "+num(d(i,j,0),3)+" λ    B "+num(d(i,j,1),3)+" λ",
      judge([i,j]){
        const ok=equal(X(i),x0,.05)&&equal(Y(j),y0,.05);
        return {ok,note:ok?"何波長分かを全て知ると2つの距離が分かる。位相差しか分からないと、整数波長分のずれが残る。":
          !equal(X(i),x0,.05)?"波の数を比べよう。発信源に近いのはどちらの局だろう？ 距離の2乗の差から横座標を求めよう。":
          "横座標は最も近い目盛りに合った。高さを求めるときは丸める前の横座標を使い、最後に 0.1 m 単位に丸めよう。"};
      }
    };
  });

  kit.consequence.add("electromagnet","可動鉄片を安定に保つ",c=>{
    const {ys:[NI,power]}=c.anchor,g=c.round+2,slack=power*.25,force=36*(NI/300)**2/g**2;
    const k=i=>i+1,extension=j=>max(0,j/20-slack),pull=(i,j)=>k(i)*extension(j);
    const firm=i=>k(i)>2*force/g,pass=(i,j)=>firm(i)&&equal(pull(i,j),force);
    const X=j=>207+4*j,Y=i=>40+8*i;
    const stiffness=i=>k(i)+" N/mm",stretch=j=>num(j/20,2)+" mm";
    return {
      ask:"元のコイルの通電を保ち、可動鉄片をすき間 "+g+" mm で止める。接点を上下に動かし、ばねを並列に1本つなぐごとに 1 N/mm 増やせる。壁を左右に動かして伸びを決めよう。発熱 1 W ごとに 0.25 mm 緩む。少しずれても元に戻るつり合いを探そう。",
      hint:"吸引力は 36×(アンペア回数/300)² をすき間の mm 数の2乗で割った値で、単位は N。ばねの力はばね定数 k と熱による緩みを除いた伸びの積。磁力の変化は 1 mm 当たり約 2F/g で、ばねの力の変化がそれより大きいと復元力が働く。",
      axes:[axis("並列ばね",17,0,stiffness),axis("壁で与える伸び",60,0,stretch)],example:indexed(17,60,pass),
      draw([i,j],t){
        const x=82+7*g,u=X(j),y=Y(i);
        R(11,58,69,97,steel,dim,6);
        for(let n=0;n<8;n++)R(14+n*8,55,6,104,"#97562b",gold,3);
        R(x,37,12,141,dim,ink,3);
        R(u,33,11,150,steel,dim,2);
        L(167,38,167,y,mint,8);
        for(let n=0;n<18;n++){
          L(x+12,Y(n),163,Y(n),n<=i?mint:steel,2);
          S(172,Y(n),u,Y(n),7,2.5,n<=i?gold:steel);
        }
        const k0=38/max(force,pull(i,j));
        A(x-2,104,x-2-k0*force,104,blue,4);
        if(pull(i,j))A(x+14,104,x+14+k0*pull(i,j),104,mint,4);
        W(72,22,"NI = "+NI+" A",blue,17);
        W(81,206,"g = "+g+" mm",ink,17);
        W(320,212,stiffness(i)+"   "+stretch(j),gold,17);
      },
      grips:()=>[rail(0,line(17,167,40,167,Y(17)),mint),rail(1,line(60,207,183,447,183),gold)],
      live:([i,j])=>stiffness(i)+"    "+stretch(j)+"    Fₛ = "+num(pull(i,j))+" N    Fₘ = "+num(force)+" N",
      judge([i,j]){
        const ok=pass(i,j);
        return {ok,note:ok?"2つの力が等しいだけでは足りない。ずれたときにばねの力がより大きく変われば、合力が元の位置を向く。":
          !equal(pull(i,j),force)?"2つの力がまだ違う。発熱による緩みを先に引こう。緩んだ分は引く力にならない。":
          "力は打ち消し合うが、つり合いは不安定。ばねを増やし、有効な伸びを減らして引く力を保とう。"};
      }
    };
  });

  kit.consequence.add("millikan","横向きの力を受ける油滴を浮かせる",c=>{
    const n=c.anchor.ys[0],right=[.75,-.6,.4][c.round],down=[1,.8,.3][c.round];
    const angle=-atan(right/down)/rad,required=400*hypot(right,down)/n;
    const deg=i=>3*i-60,volts=j=>10*j,ratio=j=>n*volts(j)/400;
    const where=(i,r,t=0)=>[121+r*sin(rad*deg(i))+t*cos(rad*deg(i)),119-r*cos(rad*deg(i))+t*sin(rad*deg(i))];
    const track=list(40,i=>where(i,86)),Y=j=>218-4*j;
    return {
      ask:"浮いた油滴の負電荷を保ち、間隔 2 mm の回転できる極板に替える。元の実効的な重さ W を単位として、電気力以外の合力は右向きが正で横に "+pm(right)+" W、下に "+down+" W。正極板を回し、電圧端子を動かして油滴を浮かせよう。角度は 3°、電圧は 10 V 刻みで最も近い値にする。",
      hint:"電気力以外の合力と逆の向きを探そう。負の油滴は正極板に引かれ、板を真上から右に回す向きが正。測った電荷数を n とすると、新しい電気力の大きさを W で割った値は nV/400。合力の大きさを計算してから目盛りを選ぼう。",
      axes:[axis("正極板の角度",40,20,i=>pm(deg(i))+"°"),axis("極板間の電圧",50,0,j=>volts(j)+" V")],
      example:[20+round(angle/3),round(required/10)],
      draw([i,j],t){
        P(track,steel,2.5);
        for(let k=0;k<=40;k+=5)L(...where(k,76),...track[k],dim,1.6);
        for(const s of [-1,1]){
          L(...where(i,s*86,-43),...where(i,s*86,43),s>0?red:blue,8);
          for(const u of [-26,26])W(...where(i,s*68,u),s>0?"+":"−",ink,16);
        }
        const q=ratio(j),scale=54/max(1.3,q),x=right*scale,y=down*scale;
        A(121,119,121+x,119+y,gold,3.8);
        A(121,119,...where(i,q*scale),mint,3.8);
        C(121,119,6,gold,ink,1.4);
        W(323,30,"−"+n+" e",blue,19);
        W(323,72,pm(deg(i))+"°",red,20);W(323,116,volts(j)+" V",ink,20);
        W(323,170,"Fₑ / W",dim,16);W(323,198,num(q,3),mint,18);
        strip(444,218,444,18,50,5);
        L(425,218,425,18,steel,7);L(425,218,425,Y(j),gold,5);
      },
      grips:()=>[rail(0,track,red),rail(1,line(50,425,218,425,18),gold)],
      live:([i,j])=>pm(deg(i))+"°    "+volts(j)+" V    ΣFₓ/W = "+pm(right+ratio(j)*sin(deg(i)*rad),3)+"    ΣFᵧ/W = "+pm(down-ratio(j)*cos(deg(i)*rad),3),
      judge([i,j]){
        const ok=equal(angle,deg(i),1.5)&&equal(required,volts(j),5);
        return {ok,note:ok?"最もつり合いに近い目盛りになった。方向は電気力以外の2成分で決まり、必要な電圧には油滴の電荷も関係する。":
          !equal(angle,deg(i),1.5)?"まず正極板を回そう。電気力は水平・鉛直両方の力を打ち消す必要があり、金色の矢印と正反対を向く。":
          "向きは合った。打ち消す力の大きさは2成分の2乗和の平方根。電圧は丸める前の力から求めよう。"};
      }
    };
  });

  kit.consequence.add("blackbody","星の光で2枚の帆を押す",c=>{
    const r=c.round,d=2+r,flux=c.anchor.ys[1]/d**2,heat=[6,3,2][r],force=[18,14,11][r];
    const readings=(i,j)=>[flux*i,flux*(i+2*j)],satisfy=(i,j)=>flux*i>=heat-1e-8&&flux*(i+2*j)>=force-1e-8;
    const states=grid(24,24,()=>[0,0]).map(p=>p.slice(2)).filter(s=>satisfy(...s)).sort(([i,j],[m,n])=>i+j-m-n);
    const best=states[0],cell=i=>i+" 区画";
    const petal=(k,n,r=94)=>point(k?331:149,120,r,(-90+(k?1:-1)*7.5*n)*rad);
    return {
      ask:"星から基準距離の "+d+"倍の所に帆を置く。左の完全吸収の帆と右の完全反射の帆を広げて、発熱量を単位時間当たり "+heat+"以上、光圧による推力を "+force+"以上にし、面積の合計を最小にしよう。光は垂直に当たる。基準の星が基準距離で吸収の帆1区画を照らすときの各値を 1 とする。",
      hint:"1区画に届く光は測った光度を距離の2乗で割って求める。吸収面は熱を得るが、理想的な鏡面は吸収しない。光子が来た道を戻ると、帆に与える運動量は吸収時の何倍？ 後の熱放射の反作用は無視する。",
      axes:[axis("吸収の帆",24,0,cell),axis("反射の帆",24,0,cell)],example:best,
      draw([i,j],t){
        for(const [k,col,n]of [[0,gold,i],[1,blue,j]]){
          const centre=petal(k,0,0);
          for(let p=0;p<24;p++)P([centre,petal(k,p),petal(k,p+1)],steel,1.3,p<n?col:"#14283f",true);
          L(...centre,...petal(k,n),ink,3.4);port(...centre,col);
          W(k?433:47,218,cell(n),col,17);
        }
        const q=readings(i,j);
        for(const [k,goal] of [heat,force].entries()){
          const y=70+k*79;
          W(240,y-18,(k?"F   ":"P   ")+num(q[k],abs(q[k]-(k?force:heat))<=.005+1e-8?3:2),ink,17);
          L(182,y+9,298,y+9,steel,8);
          L(182,y+9,182+116*min(1,q[k]/(1.5*goal)),y+9,k?blue:gold,6);
          L(259.33,y-2,259.33,y+19,mint,2.6);
        }
        W(240,213,"Σ   "+cell(i+j),ink,18);
      },
      grips:()=>[rail(0,list(24,n=>petal(0,n)),gold),rail(1,list(24,n=>petal(1,n)),blue)],
      live:([i,j])=>cell(i)+" + "+cell(j)+"    P\u00a0"+num(readings(i,j)[0],3)+"    F\u00a0"+num(readings(i,j)[1],3),
      judge([i,j]){
        const [P,F]=readings(i,j),ok=satisfy(i,j)&&i+j===best[0]+best[1];
        return {ok,note:ok?"最小面積になった。吸収面はエネルギーと運動量を受け取り、光子を跳ね返す鏡面では同じ面積で2倍の推力を得る。":
          P<heat?"吸収した光が足りない。発熱を増やせるのは左の面積だけだ。":
          F<force?"熱は十分。鏡面を1区画増やすと、吸収面を1区画増やすよりも推力が大きく増える。":
          "両条件は満たした。熱を得るのに必要な最小の吸収面積を求め、残りの推力を鏡面で補えばもう1区画減らせないかな？"};
      }
    };
  });

  kit.consequence.add("solar-cell","1日の日差しで水をくみ上げる",c=>{
    const supply=c.anchor.ys[0]*1800,bottom=[2,1,3][c.round],required=[5,8,10][c.round];
    const area=i=>(i+1)/2,depth=j=>j/2,volume=(i,j)=>area(i)*depth(j);
    const lift=(i,j)=>10*volume(i,j)*(bottom+depth(j)/2);
    const allowed=(i,j)=>depth(j)>=required&&lift(i,j)<=supply+1e-8;
    // A sight tube of negligible capacity follows the tank surface.
    // The float switch moves on its arm. Water depth and source level
    // use one common 9 px/m scale, including the tank pedestal.
    const X=i=>19+(i+1)*3.8,Y=j=>193-j*4.5;
    const float=j=>[454-sqrt(84**2-(Y(j)-125.5)**2),Y(j)];
    const best=list(79,i=>list(30,j=>[i,j])).flat().filter(q=>allowed(...q)).sort(([i,j],[k,l])=>volume(k,l)-volume(i,j))[0];
    const base=i=>area(i)+" m²",level=j=>depth(j)+" m";
    return {
      ask:"今日の発電量の半分だけが水の位置エネルギーになる。空の水槽の底は水源より "+bottom+" m 高い。水槽の右壁を動かして底面積を、右図のフロートの腕で給水を止める高さを変えよう。水深を "+required+" m 以上に保ち、電力量の範囲内で最も多くの水をためよう。水 1 m³ の重さは 10 kN。",
      hint:"1 kWh は 3600 kJ。最後の1杯は最初の1杯より高く上がる。断面が一様な水槽の水は、平均して底の高さに水深の半分を加えた高さまで上がる。体積と単位体積当たりの重さと平均の高さを掛けよう。",
      axes:[axis("底面積",79,14,base),axis("水深",30,4,level)],example:best,
      draw([i,j],t){
        const x=X(i),y=Y(j),need=lift(i,j),source=193+9*bottom,[u,v]=float(j);
        const paint=need>supply?red:mint;
        W(73,17,base(i),mint,17);W(182,17,num(volume(i,j))+" m³",ink,17);
        W(395,13,level(j),blue,18);
        L(23,35,310,35,steel,7);L(23,35,23+287*min(1,need/supply),35,paint,5);
        W(390,35,num(need,2)+" kJ",paint,16);
        R(19,y,x-19,193-y,"#135776","none",0);
        P([[19,49],[19,193],[x,193],[x,49]],ink,3);
        L(x-4,49,x+4,49,ink,3);L(x,45,x,195,mint,3.8);
        L(19,y,x,y,blue,3);
        L(19,Y(2*required),330,Y(2*required),gold,1.8,true);
        if(j)L(19,(193+y)/2,x,(193+y)/2,mint,2.3,true);
        for(let n=0;n<=79;n+=5)L(X(n),184,X(n),193,dim,1.5);
        L(11,193,11,source,dim,2.5);L(5,source,78,source,blue,3);
        W(142,219,"h₀ = "+bottom+" m",ink,16);
        W(374,220,"≤ "+num(supply)+" kJ",dim,17);
        P([[346,53],[346,193],[425,193],[425,53]],steel,2);
        for(let m=0;m<=30;m+=2)L(346,Y(m),m%10?352:359,Y(m),dim,1.5);
        R(348,y,75,193-y,"#145068","none",0);
        L(x,y,346,y,blue,1.6,true);L(346,y,425,y,blue,2.5);
        P(curve(30,h=>float(30*h)),dim,1.7);
        L(454,125.5,u,v,ink,4);C(454,125.5,10,steel,ink,2);port(454,125.5);
        R(u-17,v-6,34,12,blue,"none",5);
      },
      grips:()=>[rail(0,line(79,X(0),57,X(79),57),mint),rail(1,list(30,float),blue)],
      live:([i,j])=>base(i)+"    "+level(j)+"    "+num(volume(i,j))+" m³    "+num(lift(i,j))+"\u202f/\u202f"+num(supply)+"\u00a0kJ",
      judge([i,j]){
        const ok=allowed(i,j)&&equal(volume(i,j),volume(...best));
        return {ok,note:ok?"使える位置エネルギーで水量を最大にできた。水面が高くなると平均の揚程が増す。寸法の刻みによっても余る電力量が変わる。":
          depth(j)<required?"まだ必要な深さに達していない。まず水面を上げ、次に底面積を調整しよう。":
          !allowed(i,j)?"必要な位置エネルギーが今日の供給分を超えた。発電量の全てをくみ上げに使えるわけではない。":
          "もう少し多くためられる。近い水深どうしで、それぞれ使える最大の底面積を比べよう。"};
      }
    };
  });

  kit.consequence.add("atom-structure","中心を含む球と外側の層の電荷",c=>{
    const {x:Z,ys:[net]}=c.anchor,N=Z-net,q=[6,5,4][c.round];
    const fraction=i=>(i+4)/25,enclosed=i=>N*fraction(i)**3;
    const target=[Z-q,Z-q+2].map(n=>Math.cbrt(n/N)),label=i=>num(fraction(i))+" R";
    const rad=i=>102*fraction(i);
    return {
      ask:"核電荷と測った正味の電荷を保ち、負電荷が半径 R の球に一様に分布すると考える。左の青い輪と右の金色の輪を動かし、核を含む内球の正味の電荷を +"+q+" e、2つの輪に挟まれた層の電荷を −2 e にしよう。半径はどちらも最も近い 0.04 R 刻みを使う。",
      hint:"これは連続電荷モデル。核電荷数から正味の電荷数を引くと、負電荷が電子何個分か分かる。一様な球の内部で電荷量は半径の3乗に比例する。外側の輪は丸める前の内球の負電荷に層の分を加えて求めよう。",
      axes:[axis("内球の半径",21,3,label),axis("外球の半径",21,7,label)],
      example:target.map(t=>round(25*t)-4),
      draw([i,j],t){
        const a=rad(i),b=rad(j);
        C(122,120,102,"#172d43",dim,2);
        C(122,120,b,"#3a342b",gold,2);
        C(122,120,a,"#123c54",blue,2);
        if(b<a)C(122,120,b,"none",gold,2.5);
        for(let k=0;k<7;k++){
          const h=k*PI/7;
          L(...point(122,120,-100,h),...point(122,120,100,h),steel,1);
        }
        L(122-a,120,122,120,blue,3);L(122,120,122+b,120,gold,3);
        C(122,120,6,red);
        W(349,27,"Z = "+Z+"    Q/e = "+pm(net),ink,17);
        for(const [k,n,col] of [[0,i,blue],[1,j,gold]]){
          const y=74+k*70;
          W(347,y,label(n)+"   "+num(enclosed(n),3)+" e⁻",col,17);
          L(260,y+25,438,y+25,steel,8);
          L(260,y+25,260+178*enclosed(n)/N,y+25,col,6);
        }
        W(348,211,i<j?"ΔQ/e = "+pm(enclosed(i)-enclosed(j),3):"↔",mint,17);
      },
      grips:()=>[rail(0,list(21,i=>[122-rad(i),120]),blue),rail(1,list(21,i=>[122+rad(i),120]),gold)],
      live:([i,j])=>label(i)+"    "+label(j)+"    Q₁/e = "+pm(Z-enclosed(i),3)+"    ΔQ/e = "+(i<j?pm(enclosed(i)-enclosed(j),3):"—"),
      judge([i,j]){
        const ok=equal(fraction(i),target[0],.02)&&equal(fraction(j),target[1],.02);
        return {ok,note:ok?"目盛りに合わせた半径では連続電荷の値は小数になりうる。ここでは球対称のモデルで体積を比べた。実際の電子雲の電荷密度は一様ではない。":
          i>=j?"体積のある層を作るには、外球の半径を内球より大きくしよう。":
          !equal(fraction(i),target[0],.02)?"内球には中心の正電荷も含まれる。まず必要な負電荷を求め、全体に占める割合の立方根を取ろう。":
          "内球は合った。外球は内球の電荷を全て含むので、層の負電荷の分だけで立方根を取らないように。"};
      }
    };
  });

  kit.consequence.add("matter-wave","1対の明線を消す",c=>{
    const {ys:[,lambda]}=c.anchor,order=[2,4,5][c.round],D=[.8,1.1,1.4][c.round];
    const pitch=5*lambda*D,x0=pitch*(order-1);
    const w=i=>20+5*i,scale=i=>200*pitch/w(i);
    const envelope=(i,x)=>{const t=PI*x/scale(i);return abs(t)<1e-7?1:(sin(t)/t)**2;};
    const bright=(i,x)=>envelope(i,x)*cos(PI*x/pitch)**2;
    const slit=i=>w(i)+" nm",probe=j=>num(j/20)+" mm",X=x=>34+101*x;
    return {
      ask:"測った電子の波長を保ち、二重スリットの中心間隔は 200 nm、スクリーンまでの距離を "+D+" m とする。上のくさびを動かして両スリットを同じ幅にし、単スリットの回折の包絡線が初めてゼロになる位置を第 "+order+"次の明線に合わせよう。正の側で中央に1次数戻った理想的な干渉位置に探針を置く。最も近い 0.05 mm 刻みを使う。",
      hint:"小角近似では電子の波長とスクリーンまでの距離の積をスリット中心間隔で割ると干渉縞の間隔になる。分母をスリット幅に替えると最初の回折暗線の位置になる。長さの単位をそろえよう。探針は包絡線でずれた山頂ではなく、2つの波が同位相の位置に置く。",
      axes:[axis("スリットのくさび",20,0,slit),axis("スクリーンの探針",80,0,probe)],
      example:[round((200/order-20)/5),round(20*x0)],
      draw([i,j],t){
        const x=34+6.4*i,y=74-2.4*i,z=w(i)*.4;
        P([[18,80],[178,80],[178,20]],"none",1,"#2c4560",true);
        L(18,80,178,20,dim,2);L(x,y,x,80,gold,2);
        W(228,54,slit(i),gold,18);
        R(286,19,171,66,steel,"none",4);
        for(const a of [332,412])R(a-z/2,20,z,64,bg,dim,1);
        const Y=p=>198-91*p;
        L(34,198,438,198,dim,1.5);
        P(curve(282,t=>[X(4*t),Y(bright(i,4*t))]),blue,2.3);
        P(curve(150,t=>[X(4*t),Y(envelope(i,4*t))]),gold,2.2);
        const px=X(j/20);
        L(px,107,px,201,mint,2.1,true);
        dot(px,Y(bright(i,j/20)),mint,4);
        W(221,225,probe(j),mint,16);
      },
      grips:()=>[rail(0,line(20,34,74,162,26),gold),rail(1,line(80,X(0),200,X(4),200),mint)],
      live:([i,j])=>slit(i)+"    "+probe(j)+"    I / I₀ = "+num(bright(i,j/20),4),
      judge([i,j]){
        const ok=w(i)*order===200&&equal(j/20,x0,.025);
        return {ok,note:ok?"2つの波が同位相でも、単スリットの回折によってその次数の強度はゼロになりうる。実際の縞は両方の効果で決まる。":
          w(i)*order!==200?"金色の包絡線が初めてゼロになる位置を干渉縞の間隔と比べよう。両者の比は中心間隔をスリット幅で割った値だ。":
          "明線が消える位置は合った。測った波長と新しい距離から縞の間隔を求め、1つ内側の次数を掛けよう。"};
      }
    };
  });
})(window.ProbeLab);
