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

  kit.consequence.add("wheatstone","把量過的電橋當電源",c=>{
    const {x,z,ys:[v]}=c.anchor,extra=c.round,U=3+v;
    const arm=r=>1/(1/r+1/6),base=arm(x)+arm(z)+extra;
    const node=U*[.25,.125,.375][c.round],X=k=>32+k*4.7;
    const len=i=>num(i/8,3)+" Ω",watts=i=>U**2*(1+i/8)/(base+1+i/8)**2;
    const tap=(i,j)=>j<=i+8?U*j/(8*base+i+8):null;
    return {
      ask:"在左減右的電橋輸出再串入 +3 V 和 "+extra+" Ω。拉金色夾子，決定從左端起用多少電熱膜，讓通電段的發熱功率最大。把藍色探針移到通電區，讓探針電位高出膜左端 "+node+" V。每格 0.125 Ω。",
      hint:"把原電源短接來看等效內阻。橋的每一側是上臂與 6 Ω 並聯，兩側再相加。膜阻與總內阻相等時功率最大。這時有多少電壓落在膜上？",
      axes:[axis("使用膜長",80,0,i=>len(i+8)),axis("探針位置",72,0,len)],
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
        return {ok,note:ok?"膜的總電壓是開路電壓的一半。移動理想電壓探針只選出其中一段，不改變總功率。":
          V===null?"探針落在夾子右側，已離開通電區。":
          !matched?"用左右兩組並聯阻值加上新串入的電阻，試著把膜阻調到一樣大。比一比兩側相鄰刻度的功率。":
          "功率到頂了。開路電壓是帶正負號的舊讀值再加 3 V，按左段占比換算探針電壓。"};
      }
    };
  });

  kit.consequence.add("e-deflection","讓電子直行並準時過閘",c=>{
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
      ask:(sign>0?"維持上板為正。":"對調極板，改成下板為正。")+"電子仍水平向右飛。拖入射箭頭，讓電子直行時用 "+goal+" ns 飛過 9 cm。沿右圖繞組移動接點，讓初始的上下合力最接近零。中央斷電，往左磁場出紙面，往右入紙面為正，每格 4 μT。",
      hint:"用原偏移的兩倍除以飛行時間平方，求原來的電加速度。磁加速度大小是比荷 1.759×10¹¹ C/kg 乘速率再乘場強。電子帶負電，電力和磁力要反向。",
      axes:[axis("入射速率",40,0,v),axis("垂直磁場",100,50,B)],example:[round((speed-2)*10),50+round(needed/4)],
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
        return {ok,note:ok?"直行時，電力和磁力一上一下。只有指定速率能同時滿足飛行時間和選速條件。":
          !correct?"先用板長除以指定飛行時間。這是直行時的過閘時間，沒有把彎曲路徑當成直線。":
          accel*bend(i,j)>0?"兩個力指向同一側。用右手找出正電荷的磁力後，還要為電子反向。":
          "時間已合適。用電加速度除以比荷和入射速率，將結果轉成 μT，再選最接近的一格。"};
      }
    };
  });

  kit.consequence.add("circuit-sandbox","繞一圈的雙燈接點",c=>{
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
      ask:"拿兩盞和剛才相同的燈。把 24 段各 1 Ω 的電阻線彎成弧，兩端接 9 V。A 從正端接到外滑環的接點，B 從內滑環接到負端。移兩個接點，讓燈一樣亮，電源供應 "+goal+" A，容許 ±0.01 A。",
      hint:"先用剛才的每燈電壓除以電流求燈阻。線段從左下的正端順時針編號。從兩端試著對稱接入。若兩燈跨越的線段重疊，重疊處的電流由兩接點的電位差決定。",
      axes:[axis("A 外環接點",20,0,pin),axis("B 內環接點",20,0,pin)],example:indexed(20,20,good),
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
        return {ok,note:ok?"對稱的接點讓兩盞燈分到相同電壓。比較中間一段被兩燈跨過、只接到一點或兩燈都沒跨過時的總電流。":
          !equal(u,v)?"兩燈電阻相同，功率隨電壓平方變化。把兩接點放在離各自電源端同樣遠的地方。":
          total>goal?"燈已一樣亮，電流偏大。把接點各往自己的電源端移一格，看看中間段的分流。":
          "燈已一樣亮，總電流偏小。兩接點還能繼續向前，甚至可以相互越過。"};
      }
    };
  });

  kit.consequence.add("diode-rectifier","把一小包電荷補進波谷",c=>{
    const {ys:[valley,drop]}=c.anchor,peak=valley+drop,Cf=100/drop;
    const q=[20,55,35][c.round],delay=[3.5,7,8.5][c.round];
    const begin=i=>(i+1)/2,charge=j=>5*j,high=(i,j)=>peak+(charge(j)-10*begin(i))/Cf;
    const end=j=>valley+charge(j)/Cf,mean=(i,j)=>peak-drop/2+charge(j)/Cf*(1-begin(i)/10);
    const targets=[valley+q/Cf,peak-drop/2+q/Cf*(1-delay/10)];
    const X=t=>41+40*t,Y=y=>98+(peak-y)*88/drop;
    const board=grid(18,16,(i,j)=>[X(begin(i)),Y(high(i,j))]);
    const time=i=>begin(i)+" ms",dose=j=>charge(j)+" μC";
    return {
      ask:"在原本 10 ms 的兩峰之間補一次電。拖階梯上端，左右改時刻、上下改補進的電量。讓下一峰前的電壓為 "+num(targets[0],5)+" V，整段平均為 "+num(targets[1],5)+" V，各容許 ±0.4 mV。補完不能高過原峰。",
      hint:"負載 10 mA，每週期少 100 μC。用原峰谷差求每 μC 改變幾伏。補電造成的階梯會延續到下一峰，電壓曲線下新增的面積除以 10 ms 就是平均值增量。",
      axes:[axis("補電時刻",18,0,time),axis("補進電量",16,0,dose)],example:[round(2*delay)-1,q/5],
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
        return {ok,note:ok?"末值只看補進多少電荷。平均值還要看電壓被墊高了多久。":
          high(i,j)>peak+1e-8?"這一包讓瞬時電壓高過原峰。延後補電或減少電量。":
          !equal(end(j),targets[0],.0004)?"先看下一峰前的末值。調整階梯高度，檢查比舊谷值多了多少電壓。":
          mean(i,j)>targets[1]?"末值正確，平均偏高。保持電量，把補電時刻往後移。":
          "末值正確，平均偏低。相同的電量提早補入，曲線下的面積會更大。"};
      }
    };
  });

  kit.consequence.add("semiconductor-led","讓光子落進正確的光圈",c=>{
    const {z:I,ys:[P0]}=c.anchor,lambda=1240*I/P0;
    const pitch=[2000,1500,1800][c.round],m=[1,1,2][c.round],goal=[.8,1.5,2][c.round];
    const theta=Math.asin(m*lambda/pitch)/rad,total=.625*I;
    const sensor=list(36,i=>point(40,188,176,-1.5*i*rad));
    const radius=j=>j/2,blade=j=>point(353,113,4.2*j,-PI*.25);
    const degrees=i=>1.5*i+"°",mm=j=>radius(j)+" mm";
    const count=j=>total*(radius(j)/10)**2;
    return {
      ask:"讓量過的 LED 亮 1 μs，光垂直入射週期 "+pitch+" nm 的光柵。沿弧移感測片到第 "+m+" 級，取最近 1.5°。此級接收全部光子的 10%，均勻鋪滿半徑 10 mm 的光斑。拉右圖光圈，收進 "+goal+"×10⁹ 個光子，半徑取最近 0.5 mm。",
      hint:"用光功率 mW 除以電流 mA 得每顆光子的 eV，波長約 1240 除以這個數，單位 nm。光柵週期乘 sin θ 等於級次乘波長。電荷量子取 1.6×10⁻¹⁹ C。光子數按通光面積分配。",
      axes:[axis("感測片方位",36,0,degrees),axis("光圈半徑",20,0,mm)],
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
        return {ok,note:ok?"感測片方向由單顆光子的能量決定。光圈要留多大，還得看總共送來多少光子。":
          !aligned?"先找波長和級次。電流能改變有多少光子，不能直接當成光子的能量。":
          count(j)>goal?"位置合適。收進的光子偏多，試著按面積比縮小光圈。":"方向合適。先從一微秒通過的電量求電子數，別漏掉這一級只分到十分之一。"};
      }
    };
  });

  kit.consequence.add("oscilloscope","讓八個取樣點說出同一段波形",c=>{
    const {x,z,ys:[cycles,rows]}=c.anchor,T=10*x/cycles,peak=z*rows/2;
    const wave=t=>peak*sin(2*PI*t/T),stamp=i=>i/8,duration=j=>2+j/8;
    const samples=(i,j)=>list(7,n=>wave(stamp(i)+duration(j)*n));
    const goal=samples([4,14,20][c.round],[8,28,20][c.round]);
    const pt=n=>[25+n*5.4,66-12*wave(n/8)];
    const timing=i=>num(stamp(i),3)+" ms",step=j=>num(duration(j),3)+" ms";
    const matches=(i,j)=>samples(i,j).every((v,k)=>equal(v,goal[k],.05));
    return {
      ask:"照原螢幕 10 格內的週期數與峰谷高度還原訊號。移動上方藍、金兩支取樣針，第一支定起點，針距定間隔。讓八個讀值都落進下方空心圓，容許 ±0.05 V。第 1、2 點是 "+goal.slice(0,2).map(v=>num(v,3)).join("、")+" V。",
      hint:"時間格寬乘十再除以週期數，就是一週期。向上過零處算零時刻。每次前進同樣的時間，觀察圓點看起來往哪裡跑。取樣紀錄完全相同，間隔一定相同嗎？",
      axes:[axis("首針時刻",31,0,timing),axis("兩針間隔",32,0,step)],example:indexed(31,32,matches),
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
        return {ok,note:ok?"這八個點能重合。間隔大於半週期時，取樣點可能看似沿反方向前進，甚至有另一組完全相同的紀錄。":
          !equal(wave(stamp(i)),goal[0],.05)?"先把第一點對準。正弦波的同一個高度可能出現在上升段或下降段。":
          "第一點已重合。保持第一支針不動，改變間隔。假如後面的點仍不合，試試同高度的另一個起點。"};
      }
    };
  });

  kit.consequence.add("household-circuit","兩只電能表的最後一格",c=>{
    const {x,z,ys:[a,b]}=c.anchor,tx=[6,18,24][c.round],tz=[24,12,6][c.round];
    const kwh=(I,d)=>I*.05-(max(0,d*x)*(30-tx)+max(0,d*z)*(30-tz))/60000;
    const readings=[(65+round(100*kwh(a,1)))%100,(73+round(100*kwh(b,-1)))%100];
    const dials=[0,1].map(k=>list(99,i=>point(122+236*k,107,87,(i*(k?-3.6:3.6)-90)*rad)));
    const mark=i=>(i/100).toFixed(2)+" kWh";
    return {
      ask:"兩路原有負載維持半小時。剛量的燈箱只開 "+tx+" 分，保溫盤開 "+tz+" 分。兩表一圈各 1 kWh，甲順時針、乙逆時針，初讀 0.65、0.73。拖指針標出半小時後的尾數。",
      hint:"原表是兩件都開著時的電流。每路先算 100 V 乘電流再乘半小時，減掉那一路未使用的電量。別把兩件從同一路扣掉。指針轉過一圈只留尾數。",
      axes:[axis("甲電表",99,65,mark),axis("乙電表",99,73,mark)],example:readings,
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
          W(x,221,(k?"乙  ":"甲  ")+mark(s[k]),col,17);
        }
      },
      grips:()=>[rail(0,dials[0],blue),rail(1,dials[1],gold)],
      live:([i,j])=>"甲  "+mark(i)+"   +"+mark((i-65+100)%100)+"    乙  "+mark(j)+"   +"+mark((j-73+100)%100),
      judge([i,j]){
        const ok=i===readings[0]&&j===readings[1];
        return {ok,note:ok?"電流相同只代表同時開啟時的功率相同。使用時間不同，電能表轉過的角度也可能不同。":
          (i!==readings[0]?"甲表還沒對上。":"甲表合適，再看乙表。")+"先分清楚哪一件接在哪一路。用瓦數乘分鐘數，再除以 60000 就是 kWh。"};
      }
    };
  });

  kit.consequence.add("bode-low-pass","從兩只電壓表找回頻段配比",c=>{
    const {ys:[lo,hi]}=c.anchor,a=10**(lo/10),b=10**(hi/10);
    const dry=[2.25,2,2.5][c.round],wet=[.6,1.1,1.6][c.round];
    const q=(dry*dry*b-wet*wet)/(b-a),L0=sqrt(q),H0=sqrt(dry*dry-q);
    const X=[64,175],Y=j=>172-4.7*j;
    const input=(i,j)=>hypot(i,j)/10,output=(i,j)=>sqrt(i*i*a+j*j*b)/10;
    const level=i=>num(i/10,1)+" V";
    return {
      ask:"讓 200 Hz 和 4 kHz 正弦波一起通過原濾波器。長時間量到混合訊號的有效值，輸入端 "+dry+" V、輸出端 "+wet+" V。直接拉動兩根頻譜線的頂端，調整各自的輸入有效值，取最接近的 0.1 V。",
      hint:"兩個頻率不同，長時間平均後，有效值的平方相加。通過濾波器後，各頻段的平方值乘 10 的「分貝讀值除以十」次方。比較各色輸入線和旁邊的紫色輸出線，哪個頻段衰減得多？",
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
        return {ok,note:ok?"兩個頻段的平方和由輸入決定。輸出端的高頻成分被削弱，第二只表才有辦法分辨配比。":
          !equal(i/10,L0,.05)?"先看輸出端。原先 4 kHz 衰減許多，輸出讀數主要約束低頻分量。":
          "低頻已落在最接近的一格。計算高頻時要用未取整的低頻，從輸入的平方扣掉低頻的平方。"};
      }
    };
  });

  kit.consequence.add("parallel-plate-capacitor","移動極板後再分配電荷",c=>{
    const {x,ys:[C0,U0]}=c.anchor,Q=C0*U0,U=[1,3,5][c.round],delivered=[20,30,20][c.round];
    const cap=i=>2*C0*x/(i+1),V=(i,j)=>Q/(cap(i)+2*j);
    const X=i=>58+6*i,Y=134,sector=j=>point(350,Y,82,(180+15*j)*rad);
    const distance=i=>(i+1)/2+" mm",receiver=j=>2*j+" nF";
    return {
      ask:"保持原電容斷電，拉動金色板，介電質仍填滿間隙。轉右方扇片選一只原本沒電的接收電容。把它和左邊並聯後，共同電壓要到 "+U+" V，右邊收到 "+delivered+" nC。忽略漏電。",
      hint:"先把原本量到的電容和電壓相乘，這份總電荷不會變。改變板距時電容與距離成反比。並聯後兩端電壓相同，移到右邊的電荷量由右邊的電容決定。",
      axes:[axis("左側板距",24,2*x-1,distance),axis("右側電容",12,0,receiver)],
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
        return {ok,note:ok?"兩個電容最後共用同一個電壓。把兩邊的電荷加起來，能找回移板前的總量。":
          !equal(2*j*U,delivered)?"先把右邊要收到的電荷量除以目標電壓，看看扇片應該轉到哪裡。":
          "右側電容合適。總量扣掉送出的份額，就是左板該保留的電荷量，再回推左板間距。"};
      }
    };
  });

  kit.consequence.add("induction","讓電流在磁通斜坡中途反向",c=>{
    const {z:T,ys:[E]}=c.anchor,f=[.4,.6,.3][c.round],to=Math.sign(E)*[.3,.4,1.4][c.round];
    const L0=i=>25*(i+1),bias=j=>(j-15)/10,final=(i,j)=>bias(j)+E*T/L0(i);
    const X=i=>32+10*i,Y=i=>118-54*bias(i);
    const core=i=>L0(i)+" mH",initial=j=>pm(bias(j),1)+" A";
    return {
      ask:"把量到的矩形電壓脈衝送進另一個理想電感。拉左邊的鐵芯選電感值，再上下移動右圖起點，選擇初始電流。要讓電流在 "+num(T*f)+" ms 過零，在 "+T+" ms 結束時達到 "+pm(to)+" A。",
      hint:"原電壓保留正負號。理想電感的電流變化量等於電壓乘時間再除以電感，ms 和 mH 可以一起用。先看過零後還有多久可用來到達終點。",
      axes:[axis("電感鐵芯",15,2,core),axis("初始電流",30,15,initial)],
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
        return {ok,note:ok?"電壓在同一側，電流卻能在過程中反向。脈衝決定的是電流變化量，還要知道原本的電流。":
          !equal(E*T*(1-f)/L0(i),to)?"先從過零後的那一段斜率求電感。鐵芯插得越深，同一電壓使電流改變得越慢。":
          "斜率已對準。要中途過零，起始電流應與脈衝造成的變化方向相反。"};
      }
    };
  });

  kit.consequence.add("ac-generator","用落下的砝碼帶動發電機",c=>{
    const {ys:[hz,peak]}=c.anchor,load=[6,2,1][c.round],speed=[6,12,18][c.round];
    const r=i=>i+3,ohms=j=>2+2*j,V=i=>.2*PI*hz*r(i);
    const power=j=>peak**2/(2*ohms(j)),F=(i,j)=>100*power(j)/V(i);
    const radius=i=>r(i)+" mm",R0=j=>ohms(j)+" Ω";
    const pass=(i,j)=>equal(V(i),PI*speed,.01)&&equal(F(i,j),load,load*.03);
    const handle=i=>point(110,113,4.6*r(i),-PI/4);
    return {
      ask:"在發電機軸上裝捲筒。重量為 "+load+" N 的砝碼要以 "+speed+"π cm/s 近似等速下降，發電機仍維持量到的平均轉速。拉輪緣選半徑，移右側負載接頭，讓平均制動拉力和重量相差不超過 3%。忽略損失與轉速脈動。",
      hint:"每圈放出的繩長是輪周長。交流讀數是峰值，純電阻的平均功率等於峰值平方除以兩倍電阻。等速時，砝碼每秒失去的重力位能都變成電能。",
      axes:[axis("捲筒半徑",17,5,radius),axis("負載電阻",44,0,R0)],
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
        return {ok,note:ok?"轉速決定每秒放出幾圈繩子。負載消耗的電功率除以下降速度，就是等效的平均制動力。":
          !equal(V(i),PI*speed,.01)?"先從每秒的圈數和所需下降速度求輪周長。注意毫米和公分的換算。":
          F(i,j)>load?"制動太強。峰值一定時，提高電阻可以減少平均功率。":
          "制動不夠。微調負載前，先把下降速度換成 m/s，再用重量乘速度求所需功率。"};
      }
    };
  });

  kit.consequence.add("transformer","變壓器的同相與正交電流",c=>{
    const primary=c.anchor.ys[0],U=sqrt(72*primary),target=[9,18,9][c.round],ratio=[1,-.5,-2][c.round];
    const chips=[.25,.5,1,2,4],active=s=>chips.reduce((u,z,k)=>u+z*s[k],0),reactive=j=>(j-24)/4;
    const amount=round(4*target/U),x=s=>40+16*active(s),Y=j=>216-4*j,key=k=>28+46*k;
    const label=j=>pm(reactive(j))+" A";
    return {
      ask:"原邊仍接 12 V，副邊改成電子負載。點右側開關接入同相電流模組。上下拖左圖合電流箭頭的端點調正交分量，超前為正。讓原邊實功率為 "+target+" W，正交電流是同相的 "+pm(ratio)+" 倍。各檔都是有效值。",
      hint:"先用原來的 6 Ω 負載和量到的原邊電流求副邊電壓。理想變壓器兩側實功率相同，原來是純電阻。改接後只有同相電流消耗實功率，兩個分量的比例不因變壓而改變。",
      axes:[...chips.map(n=>choice(n+" A",["待接","接入"])),axis("正交電流",48,24,label)],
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
        return {ok,note:ok?"同相電流決定實功率。加入正交分量會增大總電流的有效值，電壓不變時，實功率仍相同。":
          !equal(U*a,target)?"先把原邊的 12 V 乘原讀值，這是原來的實功率。乘上 6 Ω 再開根號，才是副邊電壓。":
          "同相模組已配好。看目標比例的正負，超前在上方、落後在下方。"};
      }
    };
  });

  kit.consequence.add("motional-emf","接上預充電容，導棒會受哪邊的力",c=>{
    const {z:B,ys:[E]}=c.anchor,F=[.125,-.25,.375][c.round],J=[.5,-2,4.5][c.round];
    const bias=i=>i/4-6,cap=j=>1.5+j/2,pull=i=>-.25*B*(E-bias(i)),kick=(i,j)=>2*cap(j)*pull(i);
    const X=t=>164+t*11.5,Y=u=>120-u*16;
    const tail=i=>E+(bias(i)-E)/Math.E;
    const volts=i=>pm(bias(i))+" V",size=j=>cap(j)+" mF";
    return {
      ask:"用 2 Ω 和預充電容閉合電路，導棒保持量到的速度。拖曲線起點選初壓，再拖金色衰減點換電容。使初始磁力為 "+pm(F,3)+" N，全程磁力衝量為 "+pm(J)+" mN·s。向右為正。",
      hint:"電流初值是原電動勢減初壓再除以 2 Ω，磁力為 −0.5BI。電流隨電壓差一起衰減。金點距起點一個時間常數 RC，衝量是初始磁力乘 RC。注意磁場的正負。",
      axes:[axis("預充電壓",48,0,volts),axis("電容大小",19,0,size)],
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
        return {ok,note:ok?"初壓改變了起始電流，也能讓磁力反向。保持初壓改變電容，改變的是作用多久。":
          !equal(f,F)?"先用帶方向的磁場反推起始電流。若預充電壓高於動生電動勢，電流會反向。":
          "初始磁力已符合。衝量除以初始磁力就是時間常數，mN·s 除以 N 得到 ms。"};
      }
    };
  });

  kit.consequence.add("rail-rods","從移動相機看磁力對兩棒做功",c=>{
    const {x,z,ys:[gap,I]}=c.anchor;
    const back=[-.25,-1.125,.5][c.round],front=[-.75,-.375,-2.5][c.round];
    const time=i=>(i+1)/4,shift=j=>j/4;
    const work=(i,j)=>[I*(x*time(i)-shift(j)),-I*(z*time(i)-shift(j))];
    const T=-(back+front)/(I*(z-x)),sec=i=>time(i)+" s",meters=j=>shift(j)+" m";
    const X=d=>26+14.9*d,Y=d=>152+10.5*d;
    const frontTrack=list(31,i=>[X(gap+z*time(i)),47]);
    const camera=list(48,j=>[X(shift(j)),110]);
    return {
      ask:"從量到的間距開始，兩棒維持原速。沿上方軌道拖前棒，選定拍照時刻。把相機拖到等速右移的終點。下方是相機所見，虛線是初始棒位。磁力對後棒做功 "+pm(back,3)+" J，對前棒做功 "+pm(front,3)+" J。找出這張照片。",
      hint:"軌距 1 m，場強 1 T。兩棒各受大小為 I 牛頓的力，後棒向右、前棒向左。各棒相對位移要減相機位移。兩份功相加時，相機位移的項會怎麼變？",
      axes:[axis("曝光歷時",31,0,sec),axis("相機右移",48,0,meters)],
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
        return {ok,note:ok?"換相機會改變各棒的位移與做功。兩力等大反向，總功不受參考系改變，損失的機械能轉為焦耳熱。":
          !equal(a+b,back+front)?"先比較兩份功的和。相機怎麼移都無法改變兩棒相距多了多少，時間才會改變總功。":
          "總功對了。後棒所受力向右，如果相機比後棒快，後棒在相機中會向哪裡移動？"};
      }
    };
  });

  kit.consequence.add("antenna-resonance","用傳到兩站的波程定位發射源",c=>{
    const wavelength=300/c.anchor.ys[0],a=[1.25,1.5,1.75][c.round],b=[1.5,1.25,1.75][c.round];
    const baseline=2.4,x0=baseline/2+(a*a-b*b)*wavelength*wavelength/(2*baseline),y0=sqrt((a*wavelength)**2-x0*x0);
    const X=i=>i/10-.5,Y=j=>j/10,source=(i,j)=>[41+i*3.72,207.5-j*3.72];
    const panel=grid(34,52,source),left=source(5,0),right=source(29,0);
    const d=(i,j,k)=>hypot(X(i)-k*baseline,Y(j))/wavelength;
    return {
      ask:"沿用量到的共振頻率。A、B 兩站在 (0, 0)、(2.4, 0) m，已知從同一發射源到兩站分別走過 "+a+"、"+b+" 個波長，包含整數部分。把發射源拖到兩站上方，兩座標各取最近 0.1 m。",
      hint:"用 300 除以 MHz 讀值就是波長的公尺數。把兩段波程換成距離，分別用 A 和 B 當圓心。將兩個距離平方相減可以先消掉高度。",
      axes:[axis("左右座標",34,0,i=>num(X(i),1)+" m"),axis("上方高度",52,0,j=>Y(j)+" m")],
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
        return {ok,note:ok?"知道各是幾個波長，就能得到兩條距離。只知道波峰的相位差，還可能差了整數個波長。":
          !equal(X(i),x0,.05)?"先比兩段波程，發射源應靠近哪一站？用兩個距離平方的差求水平位置。":
          "左右位置已在最近一格。算高度時先保留尚未取整的水平距離，最後才取到 0.1 m。"};
      }
    };
  });

  kit.consequence.add("electromagnet","讓銜鐵平衡，也能自己回來",c=>{
    const {ys:[NI,power]}=c.anchor,g=c.round+2,slack=power*.25,force=36*(NI/300)**2/g**2;
    const k=i=>i+1,extension=j=>max(0,j/20-slack),pull=(i,j)=>k(i)*extension(j);
    const firm=i=>k(i)>2*force/g,pass=(i,j)=>firm(i)&&equal(pull(i,j),force);
    const X=j=>207+4*j,Y=i=>40+8*i;
    const stiffness=i=>k(i)+" N/mm",stretch=j=>num(j/20,2)+" mm";
    return {
      ask:"保持原線圈通電，銜鐵要停在 "+g+" mm 的氣隙。上下移接片，每接通一支平行彈簧就多 1 N/mm。左右移牆設定拉伸量，線圈每發熱 1 W 會鬆掉 0.25 mm。平衡後，銜鐵偏一點還要能回到原位。",
      hint:"模型吸力是 36×(安匝數/300)² 再除以氣隙毫米數的平方，單位 N。彈簧力是彈簧常數 k 乘扣掉熱鬆弛後的伸長。偏移時磁力每毫米約改變 2F/g，彈簧力變得更快才有回復力。",
      axes:[axis("並聯彈簧",17,0,stiffness),axis("牆面拉伸",60,0,stretch)],example:indexed(17,60,pass),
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
        return {ok,note:ok?"兩力等大只是第一步。偏離平衡時，彈簧力改變得更快，合力才會指回原位。":
          !equal(pull(i,j),force)?"兩力還不等大。要先扣掉因功率造成的鬆弛量，鬆掉的部分不提供拉力。":
          "兩力已抵消，平衡卻不穩。多接幾支彈簧，再把有效伸長縮短，讓拉力維持原值。"};
      }
    };
  });

  kit.consequence.add("millikan","在有側向力的艙內懸停",c=>{
    const n=c.anchor.ys[0],right=[.75,-.6,.4][c.round],down=[1,.8,.3][c.round];
    const angle=-atan(right/down)/rad,required=400*hypot(right,down)/n;
    const deg=i=>3*i-60,volts=j=>10*j,ratio=j=>n*volts(j)/400;
    const where=(i,r,t=0)=>[121+r*sin(rad*deg(i))+t*cos(rad*deg(i)),119-r*cos(rad*deg(i))+t*sin(rad*deg(i))];
    const track=list(40,i=>where(i,86)),Y=j=>218-4*j;
    return {
      ask:"保留剛懸停時的負電荷。艙內改用板距 2 mm 的可轉極板。以原有效重量 W 為單位，電力以外的合力，水平分量（向右為正）為 "+pm(right)+" W、向下 "+down+" W。轉動正板、移動電壓接頭，恢復懸停。角度取最近 3°，電壓取最近 10 V。",
      hint:"先找出其他力合力的反方向。負油滴會朝正板受力，正板從正上方向右轉為正角。用原本的懸停電荷數 n，新電力大小除以 W 等於 nV/400。先算合力大小，再選刻度。",
      axes:[axis("正板轉角",40,20,i=>pm(deg(i))+"°"),axis("板間電壓",50,0,j=>volts(j)+" V")],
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
        return {ok,note:ok?"刻度已最接近平衡。方向由其他力的合力決定，所需電壓還要看油滴帶了多少電。":
          !equal(angle,deg(i),1.5)?"先轉正板。電力需同時抵消水平力和垂直力，方向正好與金色箭頭相反。":
          "方向合適。水平與垂直分量的平方和開根號，才是要抵消的大小。電壓請用未取整的力求出。"};
      }
    };
  });

  kit.consequence.add("blackbody","讓星光推動兩片光帆",c=>{
    const r=c.round,d=2+r,flux=c.anchor.ys[1]/d**2,heat=[6,3,2][r],force=[18,14,11][r];
    const readings=(i,j)=>[flux*i,flux*(i+2*j)],satisfy=(i,j)=>flux*i>=heat-1e-8&&flux*(i+2*j)>=force-1e-8;
    const states=grid(24,24,()=>[0,0]).map(p=>p.slice(2)).filter(s=>satisfy(...s)).sort(([i,j],[m,n])=>i+j-m-n);
    const best=states[0],cell=i=>i+" 區";
    const petal=(k,n,r=94)=>point(k?331:149,120,r,(-90+(k?1:-1)*7.5*n)*rad);
    return {
      ask:"把兩片光帆移到距恆星 "+d+" 個基準距離處。拖開左邊的全吸收帆和右邊的全反射帆。熱功率至少 "+heat+"，光壓推力至少 "+force+"，總面積最小。光垂直入射，兩項各自以基準星在基準距離照一區吸收帆的值為 1。",
      hint:"每區收到的能量由量到的總光度除以距離平方決定。全吸收帆會發熱，理想鏡面不吸熱。光子原路反彈時，交給光帆的動量是被吸收時的幾倍？忽略後續熱輻射的反作用。",
      axes:[axis("吸收帆",24,0,cell),axis("反射帆",24,0,cell)],example:best,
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
        return {ok,note:ok?"面積已最省。吸收帆同時取得能量和動量，鏡面反彈光子，同面積可得到雙倍推力。":
          P<heat?"吸收的光還不夠。只有左邊的面積會增加熱功率。":
          F<force?"熱功率已足夠。每加一區鏡面，推力會比多一區吸收帆增加得快。":
          "兩個條件都夠了。先找供熱所需的最小吸收面積，看看改以鏡面補推力能不能再省一區。"};
      }
    };
  });

  kit.consequence.add("solar-cell","用一天的陽光把水送上塔",c=>{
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
      ask:"今天發的電只有一半轉成水的重力位能。空水箱底面比水源高 "+bottom+" m。拉動右側箱壁改底面積，扳動右圖浮臂設定停水高度。蓄水深至少 "+required+" m，在不透支電量下存最多水。每立方公尺水重 10 kN。",
      hint:"1 kWh 是 3600 kJ。最後一杯水比第一杯升得高。等截面水箱裡，全部水的平均抬升高度是箱底高度加一半水深。把體積乘每立方公尺重量再乘這個高度。",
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
        return {ok,note:ok?"可用的位能已換成最多的水。提高水面會增加平均揚程，離散的箱體尺寸也會影響剩餘電量。":
          depth(j)<required?"水面還沒達到最低深度。先拉高水面，再調底面積。":
          !allowed(i,j)?"需要的位能超過今天能供應的量。別把整日電量當成全部都能提水。":
          "還能多存一些。比較鄰近的水深，每種深度各找出能裝的最大底面積。"};
      }
    };
  });

  kit.consequence.add("atom-structure","分開看球心與外層的電荷",c=>{
    const {x:Z,ys:[net]}=c.anchor,N=Z-net,q=[6,5,4][c.round];
    const fraction=i=>(i+4)/25,enclosed=i=>N*fraction(i)**3;
    const target=[Z-q,Z-q+2].map(n=>Math.cbrt(n/N)),label=i=>num(fraction(i))+" R";
    const rad=i=>102*fraction(i);
    return {
      ask:"保留量到的核電荷與淨電荷，把負電荷想成均勻填滿半徑 R 的球。拖左藍環與右金環，讓內球含核的淨電荷為 +"+q+" e，兩環之間那層另有 −2 e。兩半徑都取最接近的 0.04 R。",
      hint:"這是連續電荷模型。核電荷數減淨電荷數，是整團負電荷相當的電子數。均勻球內的電量按半徑三次方增加。求外環時用未取整的內球電量，再加上中間那層。",
      axes:[axis("內球半徑",21,3,label),axis("外球半徑",21,7,label)],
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
        return {ok,note:ok?"半徑取整後的連續電荷可以有小數。這裡只用球對稱模型比較體積，真實電子雲的電荷密度並不均勻。":
          i>=j?"外球要比內球大，才圍得出一層有體積的區域。":
          !equal(fraction(i),target[0],.02)?"核心的正電荷也在內球。先算裡面要有多少負電荷，再把占整團的比例開三次方根。":
          "內球已對準。外球也包含內球的所有電荷，不能只替那一層的負電荷單獨開三次方根。"};
      }
    };
  });

  kit.consequence.add("matter-wave","讓一對亮紋消失",c=>{
    const {ys:[,lambda]}=c.anchor,order=[2,4,5][c.round],D=[.8,1.1,1.4][c.round];
    const pitch=5*lambda*D,x0=pitch*(order-1);
    const w=i=>20+5*i,scale=i=>200*pitch/w(i);
    const envelope=(i,x)=>{const t=PI*x/scale(i);return abs(t)<1e-7?1:(sin(t)/t)**2;};
    const bright=(i,x)=>envelope(i,x)*cos(PI*x/pitch)**2;
    const slit=i=>w(i)+" nm",probe=j=>num(j/20)+" mm",X=x=>34+101*x;
    return {
      ask:"保留量到的電子波長，雙縫中心距 200 nm，螢幕移到 "+D+" m。移動上方斜楔讓兩縫等寬，使單縫包絡的第一個暗點正好蓋住第 "+order+" 級亮紋。把探頭放在正側、往中央退一級的理想干涉位置，取最近 0.05 mm。",
      hint:"近軸下，電子波長乘螢幕距離再除以雙縫中心距就是干涉間距。把分母換成單縫寬，就是第一個包絡暗點。兩長度用相同單位。探頭取兩縫同相的位置，不必追逐包絡修飾後的峰頂。",
      axes:[axis("雙縫斜楔",20,0,slit),axis("螢幕探頭",80,0,probe)],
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
        return {ok,note:ok?"兩縫的相位即使一致，單縫包絡也能把那一級的強度壓到零。實際條紋由兩個因素一起決定。":
          w(i)*order!==200?"比一比金色包絡的第一個零點和干涉間距。中心距除以單縫寬就是兩者的比。":
          "缺級已對準。以剛剛量到的波長和新距離求條紋間距，再乘以往內一級的級數。"};
      }
    };
  });
})(window.ProbeLab);
