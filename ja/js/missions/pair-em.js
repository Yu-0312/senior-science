/* Second instruments for calibrated T/P pairs. The selected observations
   are already in increasing setting order. Use the displayed precision.
   Neither drawings nor saved values can contribute additional evidence. */
(function(kit){
  "use strict";
  const {axis,choice,line,rail,pad,handle}=kit.inquiry;
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,abs,min,max,sin,cos,tan,atan,log,exp,sqrt,hypot,ceil,round}=Math,rad=PI/180;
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

  kit.consequence.add("iv-measurement","電流の目盛を合わせてブリッジを平衡に",c=>{
    const [a,b]=c.rows,slope=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const Rx=1000/slope,zero=a.ys[0]-a.x*slope,display=[84,54,44][c.round];
    const blocks=[10,20,40,80,160],X=i=>160+63*i,foot=n=>30+7*n;
    const sum=s=>blocks.reduce((u,R,i)=>u+R*s[i],0),reading=s=>zero+12000/(Rx+sum(s));
    const target=round((12000/(display-zero)-Rx)/10),mark=i=>2*i+" cm";
    return {
      ask:"元の抵抗 X と零点がずれた電流計で 12 V のブリッジを組みます。上のスイッチで抵抗を入れたりバイパスしたりして、電流計の表示を "+display+" mA にします。下の接点を動かし、長さ 120 cm の一様な抵抗線の接点と上側の接点を同電位にします。検流計 G の電流は無視します。",
      hint:"二つの読みの差から X の抵抗値を求め、電圧 0 V のときの表示を推定します。直列回路では実際の電流を使います。抵抗線の左端から接点までの長さの割合を、X にかかる電圧の割合に合わせましょう。",
      axes:[...blocks.map(r=>choice(r+" Ω",["バイパス","直列に入れる"])),axis("抵抗線の左側",60,0,mark)],
      example:blocks.map((_,i)=>(target>>i)&1).concat(round(60*Rx/(Rx+10*target))),
      draw(s,t){
        const x=foot(s[5]),hz=54;
        P([[30,hz],[18,hz],[18,167],[30,167]],ink,2.6);
        // The ammeter branch and the full slide wire both span 12 V.
        // A battery placed in the left vertical would put them in series.
        P([[18,167],[18,221],[209,221]],ink,2.5);
        P([[223,221],[461,221],[461,167]],ink,2.5);
        L(209,208,209,234,red,3.4);L(223,213,223,229,blue,3.4);
        dot(18,167,ink);dot(461,167,ink);
        W(257,205,"12 V",ink,17);
        W(57,107,"I* "+display+" mA",blue,16);
        C(42,hz,15,bg,ink,2);W(42,hz,"A",ink,17);
        L(57,hz,64,hz,ink,2.7);S(64,hz,105,hz,5,6,ink);W(84,26,"X",ink,18);
        L(105,hz,129,hz,ink,2.8);port(115,hz,mint);
        for(const [k,r] of blocks.entries()){
          const x0=X(k),col=s[k]?gold:dim;
          S(x0-26,hz,x0+26,hz,6,6,col);W(x0,24,r+" Ω",col,16);
          P([[x0-31,hz],[x0-26,hz],[x0-26,84],[x0-13,84]],ink,1.8);
          P([[x0+32,hz],[x0+26,hz],[x0+26,84],[x0+13,84]],ink,1.8);
          L(x0-16,84,x0+16,s[k]?68:84,s[k]?gold:mint,2.8);
          port(x0+16,84);port(x0-16,84);
        }
        P([[444,hz],[461,hz],[461,167],[450,167]],ink,2.5);
        P([[115,hz],[115,138],[x,138],[x,167]],mint,2);
        C(115,105,16,bg,mint,2);W(115,105,"G",mint,17);
        W(293,115,"ΣR = "+sum(s)+" Ω",gold,18);
        L(30,167,450,167,steel,10);L(30,167,x,167,mint,6);
        strip(30,179,450,179,60,10,8);
        W(30,203,"0",ink,17);W(120,203,mark(s[5]),mint,18);
        W(424,203,"120 cm",ink,16);
      },
      grips:s=>[...blocks.map((r,k)=>toggle(k,X(k),84,s[k]?gold:mint,r+" Ω")),rail(5,line(60,30,167,450,167),mint)],
      live:s=>"ΣR = "+sum(s)+" Ω    "+mark(s[5])+"    U(L)\u202f=\u202f"+num(s[5]/5,1)+" V",
      judge(s){
        const I=reading(s),d=12*Rx/(Rx+sum(s))-s[5]/5;
        const ok=equal(I,display)&&equal(d,0);
        return {ok,note:(ok?"両方の条件を満たしました。ブリッジは電圧の比で平衡になります。電流計の零点のずれは残っています。":
          !equal(I,display)?"上の枝の電流が合いません。零点のずれを一度だけ引き、12 V を必要な電流で割りましょう。X も直列に入っています。":
          d>0?"表示は合いました。X の電圧降下が大きいので、抵抗線の左側を長くしてみましょう。":"表示は合いました。抵抗線の左側の電圧降下が X より大きくなっています。")+"    A = "+num(I,2)+" mA"};
      }
    };
  });

  kit.consequence.add("capacitor","動く光点の軌跡をコマの中央に",c=>{
    const [a,b]=c.rows,v=[.4,1,-1.5][c.round],blur=[6,12,15][c.round];
    // 1 mF, energies in mJ. Q in mC has the same numeric value as V.
    const charge=sqrt(2*b.ys[0])-sqrt(2*a.ys[0]);
    const current=i=>20+5*i,ms=i=>1000*charge/current(i),trace=i=>v*ms(i);
    const best=list(18,i=>i).find(i=>abs(trace(i))<=blur);
    const X=d=>315+10*d,limit=d=>max(171,min(459,X(d)));
    // The current and duration change reciprocally. Grabbing their
    // intersection preserves the charge, i.e. the shaded area in I–t.
    const selector=list(18,i=>[20+125*ms(i)/ms(0),173-1.2*current(i)]);
    const mark=i=>current(i)+" mA",label=j=>pm(j-12)+" mm";
    return {
      ask:"後の記録から前の記録のエネルギーまで定電流で放電し、その間だけ発光させます。光点の移動は 1 ミリ秒に "+pm(v)+" mm で、右向きが正です。軌跡の長さが "+blur+" mm 以下になる最小の電流を選びます。左図の長方形の角を動かしてみましょう。面積は放電した電気量です。次に像の軌跡が中央に来るように撮影開始線を 1 mm 刻みで動かします。",
      hint:"静電容量は 1 mF。各エネルギーの値を mJ で表し、2 倍して平方根を取ると電圧が V で求まります。電圧差の数値が放出電荷の mC での値です。mA で割ると秒数になります。撮影開始時の光点は中央のどちら側でしょうか。",
      axes:[axis("発光電流",18,0,mark),axis("撮影開始位置",24,12,label)],
      example:[best,12+round(-trace(best)/2)],
      draw([i,j],t){
        const x=j-12,dx=trace(i);
        const [a,b]=selector[i];
        W(80,15,"1 mF",ink,17);
        for(let m=1;m<=5;m++){
          L(20,173-24*m,146,173-24*m,steel,1,true);
          L(20+25*m,41,20+25*m,173,steel,1,true);
        }
        R(20,b,a-20,173-b,"#12475c",blue,1);
        if(t>0)R(20,b,t*(a-20),173-b,"#205b6f","none",1);
        A(20,173,20,32,dim,1.8);A(20,173,152,173,dim,1.8);
        P(selector,blue,2.5);
        for(const [x,y]of selector)dot(x,y,blue,2.6);
        L(a,b,a,173,blue,2.5);L(20,b,a,b,blue,2.5);
        dot(20+(a-20)*t,173,ink);
        W(80,193,mark(i),blue,19);W(80,221,num(ms(i))+" ms",dim,16);
        W(313,22,pm(v)+" mm/ms",mint,18);
        R(164,56,302,107,"#102434",dim,6);
        for(const h of [63,148])for(let k=0;k<16;k++)R(172+18*k,h,10,8,steel,"none",1);
        R(X(-blur/2),77,10*blur,66,"#233448",steel,3);
        L(315,71,315,149,ink,1.6,true);
        L(X(x),110,limit(x+dx),110,gold,8);
        A(X(x),110,limit(x+dx),110,ink,2.3);
        dot(limit(x+t*dx),110,gold,5);
        if(abs(x+dx)>14)W(dx>0?449:181,87,dx>0?"»":"«",gold,19);
        strip(X(-12),181,X(12),181,24,4,6);
        L(X(x),83,X(x),181,gold,2.2);
        W(310,218,label(j),gold,19);
      },
      grips:()=>[rail(0,selector,blue),rail(1,line(24,X(-12),181,X(12),181),gold)],
      live:([i,j])=>mark(i)+"    "+num(ms(i),2)+" ms    "+label(j)+"\u202f→\u202f"+pm(j-12+trace(i),2)+" mm",
      judge([i,j]){
        const d=trace(i),ok=i===best&&equal(j-12+d/2,0,.5);
        return {ok,note:(ok?"二つのエネルギーの間で出入りする電荷は一定です。電流が大きいほど露光時間は短くなります。":
          i<best?"軌跡が長すぎます。使うのは電荷の差です。二つのエネルギーの差をそのまま電荷に置き換えることはできません。":
          i>best?"軌跡の長さは条件内ですが、もっと小さい電流でも達成できます。一段下げてみましょう。":
          "電流は合いました。中央から進行方向と反対に軌跡の半分だけ戻って撮影を始めましょう。")+"    |Δx| = "+num(abs(d))+" mm"};
      }
    };
  });

  kit.consequence.add("meter-loading","2台の電圧計に電流を分け、端子電圧を保つ",c=>{
    const [a,b]=c.rows,g=[1,2,.5][c.round];
    const rs=r=>r.x*r.ys[0]/(100-r.ys[0]),source=(rs(a)+rs(b))/2;
    // Both meters use the same supply rails. Each U is one continuous
    // resistance wire. Its moving lead selects the active portion.
    const x=k=>k?375:105;
    const bank=(k,i)=>{
      const d=k?-1:1,step=9.4;
      return [x(k)+d*step*(min(14,max(0,i-14))-7),165-step*min(i,14,42-i)];
    };
    const wires=[0,1].map(k=>list(42,i=>bank(k,i)));
    const ratio=(i,j)=>(b.x+j)/(a.x+i);
    const error=(i,j)=>100*source/(source+1/(1/(a.x+i)+1/(b.x+j)));
    const pass=(i,j)=>equal(ratio(i,j),g)&&error(i,j)<=5+1e-8;
    const answer=list(42,i=>list(42,j=>[i,j])).flat().filter(p=>pass(...p)).sort(([i,j],[u,v])=>i+j-u-v)[0];
    const value=n=>n+" kΩ";
    return {
      ask:"並列の二つの枝に、それぞれ "+a.x+" kΩ の電圧計 A と "+b.x+" kΩ の B をつなぐ。折り返した抵抗線に沿って各計器のクリップを動かそう。1目盛りで 1 kΩ が直列に入る。A の電流を B の "+g+" 倍、端子電圧の低下を 5% 以内にし、追加抵抗の合計を最小にします。",
      hint:"二つの誤差から等価内部抵抗を推定します。計器の抵抗に誤差の百分率を掛け、100 からその百分率を引いた値で割ります。新しい負荷は二つの枝の合成抵抗です。各計器にかかる電圧と端子電圧を区別します。",
      axes:[axis("A の直列抵抗",42,0,value),axis("B の直列抵抗",42,0,value)],example:answer,
      draw([i,j],t){
        const V=100-error(i,j);
        // The outer ends form one bus. The two meter returns meet below
        // their own openings, without crossing or shorting a supply wire.
        const outer=wires.map(q=>q[0][0]);
        P([[outer[0],165],[outer[0],222],[outer[1],222],[outer[1],165]],ink,2.2);
        P([[105,146],[105,151],[141,151],[141,190],[339,190],[339,151],[375,151],[375,146]],dim,2.2);
        port(240,222,red);port(240,190,blue);
        for(const [k,r,n,col]of [[0,a.x,i,blue],[1,b.x,j,gold]]){
          const trace=wires[k],X=x(k),xy=trace[n];
          P(trace,steel,9);
          if(n)P(trace.slice(0,n+1),col,5);
          for(let h=0;h<=42;h++)dot(...trace[h],h%7?dim:ink,h%7?1.4:2.8);
          // Keep the sliding clip connected to the upper terminal only.
          const d=xy[0]-X;
          P([xy,[X+d*.55,80],[X,80],[X,100]],col,2.7);
          W(X,12,(k?"B   +":"A   +")+n+" kΩ",col,16);
          C(X,122,23,"#152e41",col,2.3);
          W(X,122,"V",ink,17);
          // Trace the currently included series turns, not the unused tail.
          if(n)dot(...bank(k,t*n),ink,3);
          W(X,166,r+" kΩ",ink,16);
        }
        W(240,42,"I(A) / I(B)",dim,16);W(240,69,num(ratio(i,j),3),ink,18);
        W(240,117,num(V,3)+"%",V<95?red:mint,17);
        L(190,145,290,145,steel,9);
        L(190,145,190+100*max(0,(V-85)/15),145,V>=95?mint:red,6);
        L(190+200/3,134,190+200/3,155,ink,2.4);
      },
      grips:()=>[rail(0,wires[0],blue),rail(1,wires[1],gold)],
      live:([i,j])=>"A +"+value(i)+"    B +"+value(j)+"    I(A)/I(B)\u202f=\u202f"+num(ratio(i,j),3)+"    Δ\u202f=\u202f"+num(error(i,j),4)+"%",
      judge([i,j]){
        const ok=pass(i,j)&&i+j===answer[0]+answer[1];
        return {ok,note:ok?"電流は各枝の総抵抗に反比例して分かれます。並列につないだ合成抵抗はどちらの枝よりも小さくなります。":
          !equal(ratio(i,j),g)?"まず二つの枝の総抵抗を比べましょう。電流を大きくしたい側は総抵抗を小さくします。":
          !pass(i,j)?"電流の比は合いましたが、二つの計器が取り出す電流が多すぎます。比を保って両側の総抵抗を大きくします。":
          "電流の比も電圧降下も条件内です。kΩ で整数になるように両側の総抵抗を同じ比で小さくしてみましょう。"};
      }
    };
  });

  kit.consequence.add("electrostatic-shield","球殻の中にスクリーンを収める",c=>{
    const [a,b]=c.rows,[px,py,h]=[[-4,-2,4],[-3.5,-3,3],[-4,1,2]][c.round];
    const radius=b.x*Math.cbrt((b.ys[0]/20-1)/2);
    const w=i=>2+i*.5,deg=j=>5*j-40,tilt=j=>deg(j)*rad;
    const screen=(u,v,j)=>[px+u*cos(tilt(j))-v*sin(tilt(j)),py+u*sin(tilt(j))+v*cos(tilt(j))];
    const corners=(i,j)=>[[0,0],[w(i),0],[w(i),h],[0,h]].map(([x,y])=>screen(x,y,j));
    const size=(i,j)=>max(...corners(i,j).map(p=>hypot(...p)));
    const good=(i,j)=>size(i,j)<radius-1e-8;
    const settings=grid(16,16,()=>[0,0]).map(p=>p.slice(2)).filter(p=>good(...p));
    const best=settings.sort(([i],[k])=>k-i)[0],pos=([x,y])=>[121+x*11.4,119-y*11.4];
    const wheel=list(16,j=>point(321,119,116,-tilt(j)));
    const width=i=>w(i)+" cm",angle=j=>pm(deg(j))+"°";
    return {
      ask:"薄い球殻の内面と外面は重なるとします。中心を通る断面に高さ "+h+" cm のスクリーンがあり、左下の角は ("+px+", "+py+") cm で固定されています。右のレバーを回し、スクリーンの右端を引いて、四隅が空洞内に収まる最大の幅を探します。右と上が正です。",
      hint:"軸上の外部電場は E = 20[1 + 2(R/r)³] V/m。ゼロでない読みから半径 R を求め、ゼロの点が内側にあるか確認します。各頂点と中心との距離は R 未満です。対角線の長さだけで判断できますか。",
      axes:[axis("スクリーンの幅",16,0,width),axis("反時計回りの角度",16,0,angle)],example:best,
      draw([i,j],t){
        const poly=corners(i,j),u=poly.map(pos);
        C(121,119,11.4*radius,"#123040",dim,4);
        for(const r of [a.x,b.x])dot(...pos([r,0]),r===a.x?mint:gold,3.5);
        L(23,119,225,119,steel,1.5,true);L(121,28,121,211,steel,1.5,true);
        P(u,good(i,j)?mint:red,2.7,"#243952",true);
        L(...u[0],...u[1],blue,4);port(...u[0]);
        for(let k=1;k<4;k++)dot(...u[k],hypot(...poly[k])<radius?mint:red,4.5);
        W(322,22,"h = "+h+" cm",ink,18);
        P(wheel,steel,6);for(const [n,p]of wheel.entries())L(...point(321,119,n%4?109:102,-tilt(n)),...p,dim,2);
        L(321,119,...wheel[j],gold,5);port(321,119);
        L(281,119,310,119,dim,2);L(290,99,290,139,dim,2);
        W(325,76,angle(j),gold,19);W(329,171,width(i),blue,18);
        W(346,218,"rₘₐₓ = "+num(size(i,j),3)+" cm",ink,17);
      },
      grips:([,j])=>[rail(0,list(16,i=>pos(screen(w(i),h/2,j))),blue),rail(1,wheel,gold)],
      live:([i,j])=>width(i)+"    "+angle(j)+"    rₘₐₓ = "+num(size(i,j),4)+" cm",
      judge([i,j]){
        const ok=good(i,j)&&i===best[0];
        return {ok,note:ok?"四隅が球内にあれば長方形全体も球内です。回すと最も遠い角は変わりますが、遮蔽の境界は動きません。":
          !good(i,j)?"球面に達したか、外に出た角があります。外部電場から境界を求め、最も遠い角と中心との距離を比べましょう。":
          "今は四隅とも守られています。角度を変えて、右端をさらに広げられるか調べましょう。"};
      }
    };
  });

  kit.consequence.add("electric-heating","二つのカップに熱容量を配る",c=>{
    const q=c.rows.map(d=>d.ys[0]),temp=[[20,20],[18,21],[22,16]][c.round],capacity=[.5,1,1.5,2,3,4];
    const X=k=>92+54*k,Y=n=>[61,119,188][n],docks=["棚","カップ A","カップ B"];
    const Ctot=(s,n)=>.5+capacity.reduce((sum,C,k)=>sum+(s[k]===n+1?C:0),0);
    const T=(s,n)=>temp[n]+q[n]/Ctot(s,n);
    const hit=s=>equal(T(s,0),24)&&equal(T(s,1),24);
    const pick=list(728,i=>i).find(i=>hit(capacity.map((_,k)=>Math.floor(i/3**k)%3)));
    return {
      ask:"二つの断熱カップの熱容量はそれぞれ 0.5 J/K です。A の初めの温度は "+temp[0]+" °C で小さい方の熱パルスを受けます。B は "+temp[1]+" °C から大きい方を受けます。棚の金属片をどちらかのカップに移し、両方を最後に 24 °C にします。使わない片は棚に残せます。",
      hint:"上の数字は各片の熱容量です。入れる前に金属片はカップと同じ温度にしておきます。熱量を必要な温度上昇で割り、空のカップの熱容量を引くと、あとどれだけ必要でしょうか。",
      axes:capacity.map(n=>choice(n+" J/K",docks)),
      example:capacity.map((_,k)=>Math.floor(pick/3**k)%3),
      draw(s,t){
        W(34,25,"J/K",ink,16);
        L(66,61,390,61,steel,10);W(430,61,"↥",dim,21);
        for(const [k,col]of [blue,gold].entries()){
          const y=Y(k+1),t1=T(s,k);
          R(63,y-24,325,48,k?"#3d2c20":"#122e45","none",8);
          P([[63,y-27],[63,y+27],[388,y+27],[388,y-27]],col,2.5);
          W(32,y-11,k?"B":"A",col,18);W(32,y+12,q[k]+" J",col,16);
          W(432,y-10,num(t1,1)+"°",equal(t1,24)?mint:col,18);
          W(432,y+13,pm(t1-temp[k],1)+"°",dim,16);
        }
        for(const [k,val]of capacity.entries()){
          const x=X(k),y=Y(s[k]),col=[dim,blue,gold][s[k]];
          W(x,24,val,ink,18);L(x,54,x,203,steel,1.4,true);
          const w=23+val*4;
          R(x-w/2,y-15,w,30,col,ink,5);
          L(x-w/2+4,y-8,x+w/2-4,y-8,bg,2);
        }
      },
      grips:s=>capacity.map((_,k)=>rail(k,[0,1,2].map(i=>[X(k),Y(i)]),[ink,blue,gold][s[k]])),
      live:s=>[0,1].map(k=>(k?"B  ":"A  ")+Ctot(s,k)+" J/K → "+num(T(s,k),2)+" °C").join("    "),
      judge(s){
        const k=equal(T(s,0),24)?1:0,ok=hit(s);
        return {ok,note:ok?"両方とも目標に届きました。熱量が 4 倍でも、それぞれ何度上げるかによって必要な熱容量が変わります。":
          (k?"カップ B":"カップ A")+(T(s,k)>24?"の温度が上がりすぎました。熱容量がもっと大きくなる組み合わせを試します。":
          "の温度が上がりきりません。金属片を棚に戻すか、熱容量が小さい組み合わせに変えましょう。")};
      }
    };
  });

  kit.consequence.add("rc-timer","放電曲線をしばらく止める",c=>{
    const [a,b]=c.rows,stop=[3.8,4.3,5.1][c.round],n=[2,1.5,1.25][c.round];
    const level=(c.round===1?b:a).ys[0]*n,hold=2*log(9/level);
    const start=i=>i/10,end=j=>2+j/10,volt=t=>9*exp(-t/2);
    const at=(i,j,t)=>volt(min(t,start(i))+max(0,t-end(j)));
    const X=t=>30+77*t,Y=v=>148-12*v;
    const sec=t=>num(t,1)+" s";
    return {
      ask:"放電用のタイミングベルトに絶縁片を貼ります。回路が開いている間、電圧は一定です。2 秒後の電圧をできるだけ "+num(level,5)+" V に近づけ、後の記録の電圧に初めて達する時刻を "+sec(stop)+" にします。青い前端と金色の後端を 0.1 秒刻みで動かします。",
      hint:"9 V から始め、実際に 2 秒放電するごとに電圧は 1/e 倍になります。まず破線で保持したい高さを探します。後の記録の時刻と新しい時刻を比べると、絶縁片は何秒分必要ですか。",
      axes:[axis("保持開始",20,0,i=>sec(start(i))),axis("放電再開",34,34,j=>sec(end(j)))],
      example:[round(hold*10),round((stop-b.x-2)*10)+round(hold*10)],
      draw([i,j],t){
        const u=X(start(i)),v=X(end(j)),q=x=>Y(at(i,j,x));
        W(82,17,"9 V",dim,17);W(232,17,num(at(i,j,2),3)+" V",blue,17);
        W(401,17,num(at(i,j,stop),3)+" V",gold,17);
        P(curve(54,f=>[X(5.4*f),Y(volt(5.4*f))]),steel,3);
        L(X(2),32,X(2),145,blue,1.8,true);L(X(stop),32,X(stop),145,gold,1.8,true);
        C(X(2),Y(level),6,bg,blue,2);C(X(stop),Y(b.ys[0]),6,bg,gold,2);
        P(curve(54,f=>[X(5.4*f),q(5.4*f)]),mint,3.2);
        dot(X(t*5.4),q(t*5.4),mint);
        L(u,q(start(i)),u,158,blue,2.5);
        L(v,q(end(j)),v,205,gold,2.5);
        strip(30,179,X(5.4),179,54,5);
        L(30,169,X(5.4),169,steel,6);L(u,169,v,169,ink,7);
        W(40,216,sec(start(i)),blue,17);W(87,216,"→",dim,20);
        W(129,216,sec(end(j)),gold,17);
      },
      grips:()=>[rail(0,line(20,30,158,X(2),158),blue),rail(1,line(34,X(2),205,X(5.4),205),gold)],
      live:([i,j])=>sec(start(i))+" → "+sec(end(j))+"    2 s ⋅ "+num(at(i,j,2),4)+" V    "+sec(stop)+" ⋅ "+num(at(i,j,stop),4)+" V",
      judge([i,j]){
        const stored=equal(start(i),hold,.05),dt=end(j)-start(i),ok=stored&&equal(b.x+dt,stop);
        return {ok,note:ok?"放電は同じ指数曲線に沿って進みます。絶縁片で電荷が保たれ、その後の曲線全体が右へずれます。":
          !stored?at(i,j,2)>level?"保持電圧が高すぎます。回路を開く前にもう少し放電できますか。":"保持電圧が低すぎます。曲線がもう少し高いところで回路を開きましょう。":
          "保持電圧は適切です。後の記録の時刻に停止時間を加えると、新しい到達時刻になります。"};
      }
    };
  });

  kit.consequence.add("electrolysis","イオンカードを替えると棒はつり合うか",c=>{
    const [a,b]=c.rows,m=a.ys[0],M=[40,72,96][c.round],z=[1,3,2][c.round];
    const other=b.ys[0]*M/(63.5/2*z),balance=24*other/(m+other),weight=.01*(m+other);
    const pivot=i=>38+6*i,stop=j=>202-5*j,arm=i=>i/2+" cm",load=j=>num(j/5)+" mN";
    // A small deflection indicates which end has the larger torque.
    // A tilt is feedback on sign only. Neither mass is read from it.
    return {
      ask:"最初の班の銅はそのままにします。次の班は同じ電気量で X のイオンカードを使います。イオン 1 個が受け取る電子は "+z+" 個、モル質量は "+M+" g/mol です。二つを 24 cm の軽い棒の両端につるし、支点を動かしてつり合わせます。右の目盛に全体の重さを示します。どちらも最も近い目盛に合わせます。",
      hint:"電気量はすべて反応に使われます。電気量が同じときの析出量は、モル質量を電子数で割った値に比例します。銅は 63.5 g/mol で電子は 2 個です。左右の力のモーメントが等しい位置を求めます。g = 10 m/s² とします。",
      axes:[axis("銅から支点まで",48,0,arm),axis("全体の重さ",30,0,load)],example:[round(balance*2),round(weight*5)],
      draw([i,j],t){
        const x=pivot(i),y=stop(j);
        W(179,20,"X    "+M+" g/mol    "+z+" e⁻",gold,17);
        L(27,40,337,40,steel,6);R(x-12,35,24,11,dim,"none",2);
        S(x,47,x,68,5,7,ink);L(x,68,x,98,ink,2.5);
        const delta=balance-i/2;
        const tilt=.116*delta/(.8+abs(delta))*(.8+.2*t);
        const pin=u=>[x+(u-x)*cos(tilt),98+(u-x)*sin(tilt)];
        const left=pin(38),right=pin(326);
        L(38,98,326,98,dim,1.6,true);
        L(...left,...right,steel,10);
        L(...left,x,98,blue,3);L(x,98,...right,gold,3);
        for(let k=0;k<=48;k++){
          const [u,w]=pin(pivot(k));
          L(u,w+4,u,w+(k%4?8:13),dim,1.4);
        }
        for(const [k,col] of [blue,gold].entries()){
          const [u,w]=k?right:left;
          L(u,w,u,w+36,col,2);port(u,w,col);
          P([[u-22,w+56],[u,w+36],[u+22,w+56]],col,2);
          R(u-24,w+55,48,8,col,"none",3);
          W(k?326:38,219,k?"X":"Cu",col,19);
        }
        W(120,158,arm(i),blue,18);W(241,158,arm(48-i),gold,18);
        W(180,196,"24 cm",ink,17);
        L(378,48,378,207,steel,7);
        strip(402,202,402,52,30,5,12);
        W(444,52,"6",dim,17);W(444,202,"0",dim,17);
        A(379,y,400,y,gold,3);W(408,22,load(j),gold,17);
      },
      grips:()=>[rail(0,line(48,38,98,326,98),mint),rail(1,line(30,378,202,378,52),gold)],
      live:([i,j])=>"Cu   "+arm(i)+"    X   "+arm(48-i)+"    "+load(j),
      judge([i,j]){
        const d=balance-i/2,ok=abs(d)<=.25&&equal(j/5,weight,.1);
        return {ok,note:ok?"二つの重力のモーメントは打ち消し合いますが、つりばかりは両方の重さを支えます。":
          d>.25?"X 側が下がります。同じ電気量でも、イオンの個数は 1 個が受け取る電子数で変わります。支点を X に近づけましょう。":
          d<-.25?"銅側が下がります。モル質量と電子数の比を確認し、支点を銅に近づけましょう。":
          "棒はつり合いました。二つの質量を足して重さに換算します。ここでは 1 mg の重さは 0.01 mN です。"};
      }
    };
  });

  kit.consequence.add("equipotential-mapping","正電荷の滑走体が通れる経路を作る",c=>{
    const [a,b]=c.rows,initial=[.5,1,2][c.round];
    // Every rail advances y−x by 0.5 cm. The longer oblique rail lets the
    // particle bank energy early, then spend it on several uphill sections.
    const short=c.round===1,hi=short?1.5:2;
    const tracks=[[-.5,0],[0,.5],short?[-.25,.25]:[-.75,-.25]],colors=[gold,blue,violet];
    const X=k=>72+75*k,span=short?84:72,pin=k=>[X(k),202],tips=k=>tracks.map(([x,y])=>[X(k)+span*x,202-span*y]);
    const path=s=>{
      let x=3,y=1;
      return [[x,y],...s.map(i=>{const [u,v]=tracks[i];return [x+=u,y+=v];})];
    };
    const budget=s=>path(s).map(([x,y])=>initial+a.ys[0]-x-2*y);
    const target=s=>{const [x,y]=path(s)[6];return x===1&&y===2;};
    const safe=e=>e.every(q=>q>=.5&&q<=hi);
    const switches=n=>list(5,k=>Math.floor(n/3**k)%3);
    const example=switches(list(728,k=>k).find(n=>{
      const s=switches(n);return s.includes(2)&&target(s)&&safe(budget(s));
    }));
    const labels=["左へ 0.5","上へ 0.5",short?"左へ 0.25、上へ 0.25":"左へ 0.75、下へ 0.25"];
    return {
      ask:"先の点 B(3,1) から後の点 E(1,2) へ +1 μC の滑走体を送ります。六つの切替板を動かし、各区間で左へ 0.5、上へ 0.5、または斜めに"+(short?"左へ 0.25、上へ 0.25":"左へ 0.75、下へ 0.25")+" cm 進みます。初めの運動エネルギーは "+initial+" μJ です。全区間で 0.5 以上 "+hi+" μJ 以下に保ちましょう。曲がるときの損失は無視します。",
      hint:"電位は V = x + 2y。電場の仕事は始点の電位から終点の電位を引いて電荷を掛けたものです。全体の仕事を見てから、斜めのレールで運動エネルギーが増えるか減るか考えましょう。K* は計算上の残りで、負なら実際にはそこまで進めません。",
      axes:list(5,k=>choice("切替板 "+(k+1),labels,1)),example,
      draw(s,t){
        const point=([x,y])=>[165+31*(x-3),100-29*(y-1)];
        const route=path(s),[x,y]=route[6],e=budget(s),Y=u=>98-26*u;
        for(let i=0;i<=9;i++){
          L(25.5,13+i*14.5,165,13+i*14.5,steel,1.2);
          L(25.5+i*15.5,13,25.5+i*15.5,143.5,steel,1.2);
        }
        L(25.5,34.75,165,100,violet,2.5,true);
        C(103,71,7,bg,mint,2);L(23,71,96,71,mint,1.5,true);
        for(const [k,id]of s.entries()){
          L(...point(route[k]),...point(route[k+1]),colors[id],3.5);
          dot(...point(route[k+1]),e[k+1]<.5||e[k+1]>hi?red:ink,3.7);
        }
        W(180,100,"B",blue,16);W(13,71,"E",mint,16);
        W(330,15,"K*  (μJ)",ink,17);
        R(235,Y(hi),216,Y(.5)-Y(hi),"#135447","none",0);
        W(210,Y(hi),hi,dim,16);W(210,Y(.5),"0.5",dim,16);
        L(235,98,451,98,dim,1.2,true);
        const p=e.map((u,k)=>[235+k*36,max(38,min(107,Y(u)))]);
        P(p,gold,2.3);
        for(const [k,q]of p.entries()){
          dot(...q,e[k]<.5||e[k]>hi?red:mint);
          if(e[k]>2.25||e[k]<0)A(...q,q[0],q[1]+(e[k]>0?-11:11),red,2);
        }
        W(330,135,"("+x+", "+y+")    ΔV = "+num(x+2*y-a.ys[0])+" V",ink,16);
        for(const [k,id]of s.entries()){
          const from=pin(k);
          for(const [n,q]of tips(k).entries()){
            L(...from,...q,steel,2.2);port(...q,colors[n]);
          }
          const to=tips(k)[id],p=from.map((x,i)=>x+.67*(to[i]-x));
          L(...from,...to,colors[id],4);A(...from,...p,colors[id],4.2);port(...from);
        }
      },
      grips:s=>s.map((id,k)=>rail(k,tips(k),colors[id])),
      live:s=>"K* (μJ)    "+budget(s).join(" → "),
      judge(s){
        const e=budget(s),k=e.findIndex(t=>t<.5||t>hi),ok=target(s)&&k<0;
        return {ok,note:ok?"両端の電位はともに "+b.ys[0]+" V です。全体の仕事がゼロでも、途中で電場による加速と減速が起こります。":
          k>=0?"第 "+k+(e[k]<.5?" 区間の運動エネルギーが小さすぎます。その前に電位が下がる区間を入れてみましょう。":" 区間の運動エネルギーが大きすぎます。先に電位が高くなる方向へ進んでみましょう。"):
          "どの区間でも運動エネルギーは条件内です。終点の座標から、あとどれだけ左や上に進むか考えましょう。斜めのレールでは高さも変わります。"};
      }
    };
  });

  kit.consequence.add("triboelectric","電荷の増分の差を測る",c=>{
    const [a,b]=c.rows,limit=[5,3,2.5][c.round],mode=["先の値から後の値を引いたもの","後の値から先の値を引いたもの","先の値から後の値を引いて 2 pC を加えたもの"][c.round];
    const Q=1000*(a.ys[0]-b.ys[0])*(c.round===1?-1:1)+(c.round===2?2:0);
    const cap=i=>(i+1)/4,out=i=>-Q/cap(i);
    const best=list(23,i=>i).find(i=>abs(out(i))<=limit);
    const dial=list(100,j=>point(352,123,96,(150+2.4*j)*rad));
    const plate=i=>33+i*6.5,pf=i=>cap(i)+" pF",v=j=>pm((j-50)/10,1)+" V";
    return {
      ask:"連続する 2 回の電荷の増分を反転型電荷増幅器に入れます。入力は"+mode+"です。上の極板を引いて重なりを変え、±"+limit+" V の範囲で出力の振れを最大にします。予想する値に針を 0.1 V 刻みで合わせます。",
      hint:"nC を pC に直してから符号を付けて計算します。理想増幅器の入力は電位ゼロに保たれ、フィードバックコンデンサーでは Q = −CV です。重なりが長いほど C は大きくなります。赤い部分は今回の範囲外です。",
      axes:[axis("フィードバック容量",23,23,pf),axis("予想出力",100,50,v)],example:[best,round(10*out(best))+50],
      draw([i,j],t){
        const x=plate(i),l=50-limit*10,h=50+limit*10;
        W(108,24,pf(i),blue,18);
        R(26,54,x-26,9,blue,"none",3);R(26,73,156,9,dim,"none",3);
        strip(26,93,182,93,24,4,6);
        L(26,59,16,59,ink);L(16,59,16,148,ink);
        P([[182,78],[205,78],[205,166],[183,166]],ink,2);
        P([[85,124],[183,166],[85,208]],dim,2,"#1e344d",true);
        L(16,148,85,148,ink);W(102,148,"−",ink,19);
        W(102,184,"+",ink,17);L(61,184,85,184,ink);L(61,184,61,199,ink);
        L(46,199,76,199,ink);L(51,205,71,205,ink);L(56,211,66,211,ink);
        dot(16,148,blue);W(50,130,"Q",ink,17);A(205,166,231,166,gold);
        C(352,123,107,"#132539",steel,3);
        P(dial,red,7);P(dial.slice(l,h+1),mint,7);
        for(let k=0;k<=100;k+=2)L(...point(352,123,k%10?89:82,(150+2.4*k)*rad),...dial[k],dim,1.6);
        L(352,123,...dial[j],gold,3.4);port(352,123);
        W(352,162,v(j),gold,21);W(352,202,"±"+limit+" V",mint,17);
        W(260,203,"−5",ink,16);W(445,203,"+5",ink,16);
      },
      grips:()=>[rail(0,line(23,plate(0),58,plate(23),58),blue),rail(1,dial,gold)],
      live:([i,j])=>pf(i)+"    "+v(j)+"    −CV = "+pm(-cap(i)*(j-50)/10,3)+" pC",
      judge([i,j]){
        const ok=i===best&&equal((j-50)/10,out(i),.05);
        return {ok,note:ok?"反転出力の符号は正味の電荷と逆です。フィードバック容量をあと一段小さくすると測定範囲を超えます。":
          i<best?"容量が小さく、出力が測定範囲を超えます。二つの増分を同じ単位に直し、蓄えられる電荷と比べましょう。":
          i>best?"容量が大きいので、さらに増幅できます。重なりを短くして、範囲内で最も大きく振れるところを探します。":
          "容量は合っています。正味の電荷を容量で割り、反転の負号を忘れずに付けましょう。"};
      }
    };
  });

  kit.consequence.add("lenz","三つのコイルで三拍を作る",c=>{
    const [a,b]=c.rows,w=[a.ys[0],b.ys[0],a.ys[0]],names=["A","B","C"];
    const aim=[[1,0,3],[-1,3,0],[3,0,-1]][c.round],colors=[blue,gold,mint];
    const signals=s=>s.map((n,k)=>(n-2)*w[k]+(s[(k+1)%3]-2)*w[(k+1)%3]);
    const Y=k=>41+77*k;
    // Two opposed tap banks and a neutral jumper. Restrict the loose
    // plug to a socket instead of snapping to an unrelated panel edge.
    const plugs=names.map((_,k)=>[[94,-19],[94,19],[155,0],[216,19],[216,-19]].map(([x,y])=>[x,Y(k)+y]));
    const label=n=>n===2?"バイパス":pm(n-2)+" 回巻き";
    return {
      ask:"A と C は先の記録、B は後の記録の磁石の動きを再現します。AB、BC、CA の順に二つずつ同時に動かします。接点を符号付きの巻数に合わせ、直列の合計信号を順に "+aim.map(t=>pm(t)).join("、")+"。プラグを左列に挿すと逆向き、右列は正向き。中央の 0 はバイパス。",
      hint:"三つのコイルは互いに影響しません。1 巻きの誘導起電力は元の振れを単位とし、逆接続で符号が変わります。どの拍で打ち消し合うかを見て、その二つを残りの一つに重ねたときの違いを比べましょう。",
      axes:names.map(k=>axis(k+" の接点",4,2,label)),example:w.map((x,k)=>2+(aim[k]-aim[(k+1)%3]+aim[(k+2)%3])/(2*x)),
      draw(s,t){
        const q=signals(s);
        for(const [k,col]of colors.entries()){
          const y=Y(k),bank=plugs[k],tip=bank[s[k]];
          R(49,y-35,213,70,"#15283b",steel,9);
          W(24,y,names[k],col,19);
          // The common lead bends into the chosen winding tap.
          for(const side of [-1,1]){
            const x=155+61*side;
            for(const dir of [-1,1]){
              const p=y+dir*19;
              L(x,p,x-11*side,p,dim,1.5);
              const turns=dir===1?1:2;
              P(curve(24,u=>[x-(11+23*u)*side,p-5*abs(sin(turns*PI*u))]),col,2);
              L(x-34*side,p,x-34*side,y,col,1.4);
              W(x+25*side,p,pm(side*(dir===1?1:2)),ink,16);
            }
          }
          L(128,y,182,y,col,1.8);W(155,y+23,"0",dim,16);
          for(const p of bank)port(...p,col);
          // Route the lead to a lower socket around the outside of the
          // winding, without passing through the upper socket.
          const edge=tip[0]<155?54:256;
          P(tip[1]>y?[[155,y-31],[edge,y-31],[edge,y],[tip[0],y],tip]:
            [[155,y-31],[tip[0],y-31],tip],col,3.3);
          port(155,y-31,ink);
        }
        for(const [k,f]of q.entries()){
          const x=300+66*k;
          W(x,27,["AB","BC","CA"][k],ink,17);
          W(x,58,pm(aim[k]),gold,18);
          L(x-28,139,x+28,139,steel,1.8);
          L(x,81,x,194,steel,1.4,true);
          P([[x-23,139],[x-8,139-aim[k]*13],[x+8,139-aim[k]*13],[x+23,139]],gold,2);
          P([[x-23,139],[x-8,139-f*13],[x+8,139-f*13],[x+23,139]],mint,3);
          W(x,216,pm(f),mint,18);
        }
      },
      grips:()=>colors.map((col,k)=>({...rail(k,plugs[k],col),reach:24})),
      live:s=>signals(s).map((x,k)=>["AB","BC","CA"][k]+"\u202f"+pm(x)).join("    "),
      judge(s){
        const q=signals(s),k=q.findIndex((x,n)=>x!==aim[n]),ok=k<0;
        return {ok,note:ok?"近づく S 極も遠ざかる N 極も、この向きでは磁束を減らします。巻線の接続を逆にすると一つの信号だけを反転できます。":
          "第 "+(k+1)+" 拍がまだ合いません。"+(aim[k]===0?"打ち消し合うには二つの信号が同じ大きさで逆向きになる必要があります。":
          "隣り合う二拍の差を取ると共通のコイルの分が消えます。そのコイルを変えると二拍が同時に変わります。")};
      }
    };
  });

  kit.consequence.add("ampere-force","一つの磁場で斜めの二本の導線を押す",c=>{
    const [a,b]=c.rows,target=[[0,-.26],[.21,-.21],[-.34,0]][c.round];
    const B=i=>.2+.05*i,tip=(i,j)=>point(122,120,122*B(i),-15*j*rad);
    const board=grid(12,23,tip);
    const forces=(i,j)=>[a,b].map(r=>r.ys[0]*(B(i)/.5)*sin((15*j-r.x)*rad)/sin(r.x*rad));
    const pass=(i,j)=>forces(i,j).every((u,k)=>equal(u,target[k],.01)),unit=n=>pm(n,3)+" N";
    return {
      ask:"水平右向きから反時計回りに角度を測り、二本の導線の電流を先と後の記録の向きに固定します。磁場の矢印を動かし、A、B の磁力をそれぞれ "+target.map(unit).join("、")+" にします。許容差は各 ±0.01 N。紙面の手前向きが正、奥向きが負です。",
      hint:"元の二つの値は力の大きさです。新しい図の向きは右手で調べます。力は磁場の強さと sin(磁場の角度 − 電流の角度) の積に比例します。元の 0.5 T と各測定の sin θ も比に入れましょう。",
      axes:[axis("磁場の強さ",12,0,i=>num(B(i))+" T"),axis("磁場の向き",23,0,j=>j*15+"°")],
      example:board.find(p=>pass(p[2],p[3])).slice(2),
      draw([i,j],t){
        C(122,120,103,"#122538",steel,2);
        for(let k=0;k<=12;k+=2)C(122,120,122*B(k),"none",steel,1.2);
        for(let n=0;n<24;n++)L(122,120,...tip(12,n),n%6?steel:dim,1.1);
        // Signed perpendicular height, rather than the projection along
        // the wire, controls the out-of-plane magnetic force.
        const tip0=tip(i,j);
        for(const [k,r] of [a,b].entries()){
          const col=k?gold:blue,d=-r.x*rad,projection=122*B(i)*cos((15*j-r.x)*rad);
          const foot=point(122,120,projection,d);
          if(projection<0)L(122,120,...foot,col,1.6,true);
          L(...tip0,...foot,col,2.2,true);
          A(122,120,...point(122,120,110,d),col,3.5);
          C(...foot,3,bg,col,1.5);
        }
        A(122,120,...tip(i,j),mint,5);port(122,120);
        W(352,24,num(B(i))+" T     "+15*j+"°",mint,18);
        const f=forces(i,j);
        for(const [k,col]of [blue,gold].entries()){
          const y=83+k*93,x=273;
          C(x,y,16,bg,col,2);
          if(abs(f[k])<1e-6)L(x-8,y,x+8,y,col,2.5);
          else if(f[k]>0)C(x,y,5,col);
          else{L(x-7,y-7,x+7,y+7,col,2.7);L(x-7,y+7,x+7,y-7,col,2.7);}
          W(382,y-18,(k?"B   ":"A   ")+[a,b][k].x+"°",col,17);
          W(382,y+7,unit(f[k]),ink,18);
          L(274,y+35,458,y+35,steel,4);
          L(366,y+35,366+184*f[k],y+35,col,5);
          L(366+184*target[k],y+25,366+184*target[k],y+45,mint,3);
        }
      },
      grips:()=>[pad(0,1,board,mint)],
      live:([i,j])=>num(B(i))+" T    "+(j*15)+"°    "+forces(i,j).map((x,k)=>(k?"B":"A")+"\u202f"+unit(x)).join("    "),
      judge([i,j]){
        const f=forces(i,j),ok=pass(i,j);
        return {ok,note:ok?"最初は二つの力が同じ大きさでした。磁場の向きを変えると、二本の導線の磁場に垂直な成分がそれぞれ変わります。":
          f.some((u,k)=>abs(u)>.01&&abs(target[k])<.01)?"一方の力をゼロにする必要があります。その導線と磁場を平行にして、もう一方の力の符号を調べましょう。":
          f.some((u,k)=>u*target[k]<0)?"一方の力が逆向きです。電流の向きと磁場の向きの外積を考えます。紙面の手前向きが正です。":
          "向きを変えると二つの力の比が変わります。半径方向に伸び縮みさせると両方の力の大きさが同じ倍率で変わります。"};
      }
    };
  });

  kit.consequence.add("current-balance","はかりがゼロになってからどこまで上がるか",c=>{
    const [a,b]=c.rows,h=[12,27,48][c.round],g=9.8,m=.03;
    // A resting balance can measure a force deficit. Only the lower
    // setting supplies that calibration, the upper one is clipped at zero.
    const low=-a.ys[0]/m,high=(g+low)*b.x/a.x-g;
    const physical=(i,j)=>{
      const u=i/50,d=j/50,peak=high*u,v=peak+low*d;
      return {peak,v,z:1000*(.5*peak*u+.5*(peak+v)*d)};
    };
    const u=sqrt(2*h*.001/(high*(1-high/low))),X=i=>30+5.85*i;
    const secs=i=>num(i/50)+" s",V=v=>105-620*v;
    const rise=list(45,k=>[X(k),V(physical(k,0).peak)]);
    // The end jaw reads the tip through a short stalk, so both controls
    // remain available when the low-current interval is zero.
    const stop=i=>list(25,k=>[X(i+k),V(physical(i,k).v)+35]);
    return {
      ask:"静止した磁石の台を大電流で上昇させ、小電流で減速させます。力は高さによらず一定です。速度グラフの青い頂点で電流を切り替え、金色の終点を斜線に沿って動かし、高さ "+h+" mm で一瞬静止させましょう。許容差は ±0.3 mm、1 目盛は 0.02 秒です。",
      hint:"質量は 0.03 kg、g = 9.8 m/s²。重力から先の記録の垂直抗力を引いて磁力を求め、電流の比から後の磁力を求めます。はかりは負の値を示せません。速度がゼロに戻ったとき、グラフ下の面積が高さです。",
      axes:[axis("加速時間",45,0,secs),axis("減速時間",25,0,secs)],
      example:[round(50*u),round(-50*u*high/low)],
      draw([i,j],t){
        const {peak,v,z}=physical(i,j),x=X(i),y=X(i+j),path=stop(i);
        const top=V(peak),end=V(v),base=V(0);
        A(23,base,X(70)+7,base,dim,1.8);L(30,36,30,179,steel,1.8);
        for(let k=5;k<=70;k+=5)L(X(k),base-4,X(k),base+4,dim,1.2);
        P([[30,base],[x,top],[y,end],[y,base]],"none",0,"#143645",true);
        if(v<0){
          const cross=X(i-50*peak/low);
          P([[cross,base],[y,end],[y,base]],"none",0,"#5b343d",true);
        }
        P(rise,blue,1.5);
        for(const [k,[u,h]]of rise.entries())if(k%5===0)L(u,h-4,u,h+3,blue,1.4);
        P(path,gold,1.5);
        for(const [k,[u,h]]of path.entries())if(k%5===0)L(u,h-3,u,h+4,gold,1.4);
        L(30,base,x,top,blue,3.3);L(x,top,y,end,gold,3.3);
        L(y,end,y,end+35,gold,2.1);dot(y,end,equal(v,0)?mint:gold,5);
        const m=t*(i+j);
        dot(X(m),V((high*min(i,m)+low*max(0,m-i))/50),ink,3);
        W(92,17,"v  (mm/s)",dim,16);
        W(353,17,"h* = "+num(z,2)+" mm",equal(z,h,.3)?mint:ink,17);
        W(82,225,b.x+" A   "+secs(i),blue,17);
        W(395,225,a.x+" A   "+secs(j),gold,17);
        W(235,225,"t = "+secs(i+j),ink,16);
      },
      grips:([i])=>[rail(0,rise,blue),rail(1,stop(i),gold)],
      live:([i,j])=>b.x+" A\u202f"+secs(i)+"    "+a.x+" A\u202f"+secs(j)+"    v\u202f=\u202f"+pm(1000*physical(i,j).v)+" mm/s    h*\u202f=\u202f"+num(physical(i,j).z)+" mm",
      judge([i,j]){
        const {v,z}=physical(i,j),ok=equal(v,0)&&equal(z,h,.3);
        return {ok,note:ok?"大電流での上向きの合力は小電流での下向きの合力より小さいので、加速時間の方が長くなります。二つの区間の面積の合計が変位です。":
          !equal(v,0)?v>0?"終点でも上昇しています。速度がゼロに戻るまで小さい電流の時間を延ばします。":
          "終点では下降しています。h* ははかりの台がないとした場合の変位です。負ならすでに台に戻っています。":
          "速度はゼロです。二つの時間の比を保ち、速度の三角形の面積がどう変わるか見てみましょう。"};
      }
    };
  });

  kit.consequence.add("em-polarization","偏波が回っても受信電力を安定させる",c=>{
    const [a,b]=c.rows,alpha=[15,35,65][c.round],ratio=[1,2,.5][c.round];
    const gainA=a.ys[0],gainB=b.ys[0]*ratio;
    const w=i=>5*i*rad,A0=alpha*rad;
    const tracks=list(35,i=>point(118,125,89,-w(i)));
    const ripple=(i,j)=>{
      const p=gainA*j/60,q=gainB*(1-j/60);
      return 100*sqrt((p-q)**2+4*p*q*cos(A0-w(i))**2)/(p+q);
    };
    const split=j=>j+" / "+(60-j);
    return {
      ask:"二つの受信機の最大電力には、先の記録の値と、後の記録の値の "+ratio+" 倍を使います。A は "+alpha+"° に固定します。B を回し、二つの信号に合計 60 の重みを配ります。入射波の偏波が一回転したとき、重み付き平均電力の変動率を 2.5% 以下にします。",
      hint:"各電力は最大値に角度差の cos² を掛けたものです。これを重み付きで平均します。補い合う向きを探してから最大値の差を補正します。変動率は最大値と最小値の差を両者の和で割った値です。",
      axes:[axis("B アンテナ",35,0,i=>5*i+"°"),axis("重み A / B",60,0,split)],
      example:[(alpha+90)/5,round(60*gainB/(gainA+gainB))],
      draw([i,j],t){
        const phi=2*PI*t,A=p=>gainA*j/60*cos(A0-p)**2,B=p=>gainB*(1-j/60)*cos(w(i)-p)**2;
        C(118,125,92,"#112d41",steel,2);P(tracks,dim,1.5);
        for(let k=0;k<36;k+=3)L(...point(118,125,80,-w(k)),...tracks[k],dim,1.5);
        L(...point(118,125,73,-phi),...point(118,125,-73,-phi),ink,2.5,true);
        for(const [theta,col,r]of [[A0,blue,74],[w(i),gold,88]])L(...point(118,125,-r,-theta),...point(118,125,r,-theta),col,5);
        port(118,125);
        W(117,14,"A "+alpha+"°    B "+i*5+"°",ink,17);
        W(345,28,"ΔP / ΣP   "+num(ripple(i,j))+"%",ripple(i,j)<=2.5?mint:ink,17);
        L(236,145,464,145,dim,1.6);
        const Y=P=>145-91*P/max(gainA,gainB);
        for(const [f,col]of [[A,blue],[B,gold],[x=>A(x)+B(x),mint]])P(curve(86,u=>[236+228*u,Y(f(2*PI*u))]),col,col===mint?3:2);
        dot(236+t*228,Y(A(phi)+B(phi)),ink);
        strip(231,186,459,186,60,10);
        L(231,178,459,178,gold,7);L(231,178,231+j*3.8,178,blue,7);
        W(345,216,"A / B   "+split(j),ink,17);
      },
      grips:()=>[rail(0,tracks,gold),rail(1,line(60,231,178,459,178),mint)],
      live:([i,j])=>"B   "+i*5+"°    A / B   "+split(j)+"    ΔP / ΣP   "+num(ripple(i,j),3)+"%",
      judge([i,j]){
        const ok=ripple(i,j)<=2.5;
        return {ok,note:ok?"偏波の向きが変わっても、直交する二成分の二乗和は一定です。受信感度が違えば重みの補正も必要です。":
          !equal(abs(i*5-alpha),90)?"細い二本の線を見ましょう。一方が頂点のときにもう一方を底まで下げられますか。":
          "二つの山と谷がかみ合いました。重みを調整して、青と金の線の最大値をそろえましょう。"};
      }
    };
  });

  kit.consequence.add("tangent-galvanometer","ゆっくり動く磁針に整流子を合わせる",c=>{
    const [a,b]=c.rows,goal=[14.04,-7.13,47.73][c.round];
    const gain=(tan(a.ys[0]*rad)/a.x+tan(b.ys[0]*rad)/b.x)/2;
    const currents=(i,j)=>[(i?1:-1)*a.x,(j?1:-1)*b.x];
    const angle=(i,j,n)=>{const [u,v]=currents(i,j);return atan(gain*(n*u+(60-n)*v)/60)/rad;};
    const cost=n=>(n*a.x*a.x+(60-n)*b.x*b.x)/60;
    const options=list(3,k=>list(60,n=>[k%2,k>>1,n])).flat().filter(s=>equal(angle(...s),goal,.2));
    const best=options.sort((u,v)=>cost(u[2])-cost(v[2]))[0];
    const wheel=list(60,n=>point(116,119,86,(135+4.5*n)*rad));
    const part=n=>n+" / "+(60-n);
    return {
      ask:"二つの電流を高速で切り替え、磁針は平均磁場だけに従うとします。右の接点で各極性を替え、扇形の接片で 1 周期の 60 目盛を配分します。偏角を "+pm(goal)+"° から ±0.2° 以内に収め、コイルの平均発熱を最小にします。",
      hint:"偏角の正接を電流で割ると二つの記録で同じ係数が得られます。符号付き電流の時間平均を求めて偏角に換算します。発熱には電流の二乗の時間平均を使います。逆向きの電流でも発熱します。",
      axes:[choice(a.x+" mA",["−","+"]),choice(b.x+" mA",["−","+"]),axis("通電時間の配分",60,30,part)],example:best,
      draw([i,j,n],t){
        P(wheel,gold,14);if(n>0)P(wheel.slice(0,n+1),blue,14);
        for(let k=0;k<=60;k+=2)L(...point(116,119,k%10?81:74,(135+4.5*k)*rad),...wheel[k],bg,2);
        L(116,119,...wheel[n],ink,2.3);
        C(116,119,62,"#172d43",steel,2);
        L(116,65,116,173,dim,1.5,true);
        L(116,119,...point(116,119,56,(goal-90)*rad),mint,4);
        A(116,119,...point(116,119,46,(angle(i,j,n)-90)*rad),ink,3);
        port(116,119);
        W(116,213,part(n),ink,19);
        for(const [k,v]of currents(i,j).entries()){
          const x=290+k*112,y=75,col=k?gold:blue;
          W(x,29,pm(v)+" mA",col,17);
          L(x-27,y-15,x+27,y-(v>0?15:-15),col,3);
          L(x-27,y+15,x+27,y+(v>0?15:-15),col,3);
          for(const d of [-1,1])for(const p of [-1,1])port(x+d*27,y+p*15,col);
        }
        const level=v=>161-.2*v,X=243+3.4*n;
        L(243,161,447,161,dim,1.4,true);
        const [u,v]=currents(i,j);
        L(243,level(u),X,level(u),blue,4);L(X,level(v),447,level(v),gold,4);
        L(X,level(u),X,level(v),dim,1.5);
        W(347,222,"⟨I²⟩  "+num(cost(n),1)+" mA²",ink,16);
      },
      grips:()=>[toggle(0,290,75,blue,a.x+" mA"),toggle(1,402,75,gold,b.x+" mA"),rail(2,wheel,mint)],
      live:([i,j,n])=>currents(i,j).map(v=>pm(v)+" mA").join("    ")+"    "+part(n)+"    θ = "+pm(angle(i,j,n))+"°    ⟨I²⟩ = "+num(cost(n))+" mA²",
      judge([i,j,n]){
        const ok=equal(angle(i,j,n),goal,.2)&&equal(cost(n),cost(best[2]));
        return {ok,note:ok?"逆向きの電流による磁場は一部打ち消し合いますが、発熱は打ち消し合いません。小さい電流の時間が長いほど消費電力を減らせます。":
          !equal(angle(i,j,n),goal,.2)?"目標の偏角の正接から平均電流を逆算します。符号を付けた二つの電流の間に入るか確かめましょう。":
          "向きは合っていますが、消費電力は減らせます。二つの電流の向きを選び直して、大きい電流の時間を短くします。"};
      }
    };
  });

  kit.consequence.add("solenoid-field","両端で同時に変わる磁場を打ち消す",c=>{
    const [a,b]=c.rows,goal=[-18,27,-36][c.round],wind=[120,180];
    const terms=(i,j,p,q)=>[i*120*(p?1:-1)/10,j*180*(q?1:-1)/10];
    const emf=(i,j,p,q)=>{
      const [x,y]=terms(i,j,p,q);
      return .1*(x*a.ys[0]-y*b.ys[0]);
    };
    const step=abs(goal)*100/(a.ys[0]+b.ys[0]);
    const area=i=>num(i/10)+" cm²",width=n=>12+5*n,polarity=["逆接続","順接続"];
    return {
      ask:"二つの測定点に 120 巻きと 180 巻きの小コイルを置き、内部の磁場は一様とします。輪を引いて有効面積を調整し、接点で向きを選びます。両端の磁場が同じだけ増えたとき、直列の電圧をゼロにします。1 秒間に左がゼロに下がり、右が 2 倍になったときの平均電圧を "+pm(goal)+" μV に合わせましょう。許容差は ±0.03 μV です。",
      hint:"順接続では磁場が弱くなると正の電圧が出ます。1 秒で 1 mT 減ると、1 巻き、1 cm² 当たり平均 0.1 μV が生じます。同じ変化を打ち消すには、符号付き巻数と面積の積を比べましょう。",
      axes:[axis("左の面積",25,0,area),axis("右の面積",25,0,area),choice("左の接点",polarity),choice("右の接点",polarity)],
      example:[round(step/120),round(step/180),+(goal>0),+(goal<0)],
      draw([i,j,p,q],t){
        const signals=terms(i,j,p,q);
        for(const [k,col] of [blue,gold].entries()){
          const x=k?263:30,n=k?j:i,sign=k?q:p,y=88;
          const u=x+width(n);
          W(x+87,22,(k?b.x:a.x)+" cm    N="+wind[k],col,17);
          R(x,45,144,84,"#142d43",steel,5);
          for(let n=0;n<6;n++)for(let m=0;m<3;m++)dot(x+n*23+15,61+27*m,dim,2);
          L(x+12,51,x+12,125,col,4);
          L(u,51,u,69,col,4);L(u,107,u,125,col,4);
          L(u,69,u,107,dim,2,true);L(u,69,x+156,69,col,2.5);L(u,107,x+156,107,col,2.5);
          R(u-6,76,12,24,col,bg,2);
          L(x+12,51,u,51,col,3);L(x+12,125,u,125,col,3);
          strip(x+12,136,x+137,136,25,5);
          W(x+80,168,area(n),ink,17);
          const cx=x+172;
          L(cx-16,69,cx+16,sign?69:107,col,2.7);
          L(cx-16,107,cx+16,sign?107:69,col,2.7);
          for(const a of [-16,16])for(const b of [69,107])port(cx+a,b,col);
          W(cx,137,sign?"+":"−",col,20);
        }
        P([[218,107],[233,107],[233,193],[464,193],[464,69],[451,69]],ink,2);
        W(236,218,"ΣNA    "+pm(signals[0]+signals[1])+" cm²",equal(signals[0]+signals[1],0)?mint:ink,18);
      },
      grips:()=>[rail(0,line(25,42,88,167,88),blue),rail(1,line(25,275,88,400,88),gold),
        toggle(2,202,88,blue,"左の接点"),toggle(3,435,88,gold,"右の接点")],
      live:s=>"ΣNA   "+pm(terms(...s).reduce((x,y)=>x+y))+" cm²    U = "+pm(emf(...s),4)+" μV",
      judge(s){
        const [x,y]=terms(...s),U=emf(...s),ok=equal(x+y,0)&&equal(U,goal,.03);
        return {ok,note:ok?"二つのコイルで巻数と有効面積の積が等しく、向きが逆です。共通の変化は打ち消し合い、両端の逆向きの変化は電圧計で足し合わされます。":
          !equal(x+y,0)?"符号を付けた巻数と面積の積の和をゼロにします。二つのコイルは巻数が違うため、面積だけをそろえても足りません。":
          goal*U<0?"同じ変化を打ち消せました。左右の接点をどちらも反転すると、電圧計の符号はどうなりますか。":
          "共通の変化を打ち消せました。面積の比を保ち、両端の磁場の変化から合計電圧を求めましょう。"};
      }
    };
  });

  kit.consequence.add("halflife","時間のグラフを等量に三分割する",c=>{
    const [a,b]=c.rows,tau=(b.x-a.x)/log((a.ys[0]-20)/(b.ys[0]-20)),T=3*(c.round+1),N=10*T;
    const start=a.ys[0]-20,net=t=>start*exp(-t/tau),sum=t=>tau*(start-net(t));
    const cuts=[1,2].map(k=>-tau*log(1-k/3*(1-net(T)/start)));
    const X=i=>49+405*i/N,Y=i=>115-.84*net(i/10),Z=i=>193-49*sum(i/10)/sum(T),stamp=i=>num(i/10)+" s";
    const counts=(i,j)=>[sum(i/10),sum(j/10)-sum(i/10),sum(T)-sum(j/10)];
    return {
      ask:"先の記録の時刻を新たな起点にして、その後の "+T+" 秒間を観測する。上図の正味の計数率の曲線で青いゲートを、下図の累積曲線で金色のゲートを動かし、期待される総計数を 3 等分しよう。青が先、金色が後。0.1 秒刻みで最も近い値を選ぼう。",
      hint:"両方の記録から毎秒 20 回の背景を引き、半減期を求めます。曲線の下の面積が正味の累積計数です。指数曲線では面積がその区間の高さの低下分に比例するので、全体の落差を三等分してみましょう。",
      axes:[axis("第 1 ゲート",N,0,stamp),axis("第 2 ゲート",N,N,stamp)],example:cuts.map(x=>round(10*x)),
      draw([i,j],t){
        const good=i<=j;
        for(const [u,v,col]of good?[[0,i,"#16405c"],[i,j,"#403822"],[j,N,"#123d36"]]:[[0,N,"#302130"]]){
          const points=list(v-u,k=>[X(u+k),Y(u+k)]);
          P([[X(u),115],...points,[X(v),115]],"none",0,col,true);
        }
        W(21,79,"R",dim,18);W(21,162,"Σ",dim,18);
        P(list(N,k=>[X(k),Y(k)]),ink,2.5);
        strip(X(0),116,X(N),116,N,10);
        L(X(0),193,X(N),193,steel,1.6);
        P(list(N,k=>[X(k),Z(k)]),mint,2.5);
        // Both readings belong to the same proposed gate times.
        // Indicate the pupils' own count intervals, not the correct cuts.
        for(const [n,col]of [[i,blue],[j,gold]]){
          L(X(n),Y(n),X(n),Z(n),col,2.2);
          L(X(0),Z(n),X(n),Z(n),col,1.6,true);
          dot(X(n),Y(n),col);dot(X(n),Z(n),col);
        }
        dot(X(N*t),Y(N*t),ink,3.2);dot(X(N*t),Z(N*t),ink,3.2);
        W(82,19,stamp(i),blue,17);W(239,19,"N    0 → "+num(sum(T),1),ink,17);W(398,19,stamp(j),gold,17);
        W(32,221,"0",dim,16);W(443,221,stamp(N),dim,16);
        W(231,221,good?counts(i,j).map(x=>num(x,1)).join("    |    "):"↔",mint,17);
      },
      grips:()=>[rail(0,list(N,i=>[X(i),Y(i)]),blue),rail(1,list(N,j=>[X(j),Z(j)]),gold)],
      live:([i,j])=>stamp(i)+"    "+stamp(j)+"    "+(i<=j?counts(i,j).map(x=>num(x,2)).join("   |   "):"ゲートの順が逆です"),
      judge([i,j]){
        const ok=equal(i/10,cuts[0],.05)&&equal(j/10,cuts[1],.05);
        return {ok,note:ok?"初めの正味の計数率が高いので、面積を三等分すると後の区間ほど時間が長くなります。丸めた後の数値にはわずかな差が残ります。":
          i>=j?"二つのゲートを離し、第 1 ゲートを早い時刻に置きましょう。":
          "三つの区間の正味の計数を比べましょう。面積の大きい区間を狭め、曲線と破線の交点を確認します。"};
      }
    };
  });

  kit.consequence.add("rutherford","軌道の最近接点に接線を置く",c=>{
    const [a,b]=c.rows,scale=[.5,1.5,2][c.round];
    const size=r=>r.x*tan(rad*r.ys[0]/2),beta=(a.x+b.x)*scale/(size(a)+size(b));
    const rho=1+hypot(1,beta),phi=90+atan(1/beta)/rad;
    const r=i=>1+i/10,deg=j=>90+2*j,site=(i,j)=>point(213,207,39*r(i),-deg(j)*rad);
    const dial=list(45,j=>point(213,207,191,-deg(j)*rad));
    const radius=i=>num(r(i))+" a",angle=j=>deg(j)+"°";
    return {
      ask:"衝突径数を二つの記録の平均の "+scale+" 倍にする。粒子は左から右へ進み、中心の上を通る。外周で方位を決め、その半径上で接線を動かして最接近点を示そう。緑の予想軌道はエネルギーが足りないと現れない。右から反時計回りに角度を測り、2° と 0.1 a 刻みで最も近い値を選ぼう。",
      hint:"二つの b tan(散乱角/2) の平均を長さの単位 a とします。新しい衝突径数を a で割ると β です。エネルギーと角運動量の保存より (r/a)² = 2r/a + β²。最近接点は粒子が来た方向と出ていく方向の二等分線上にあります。",
      axes:[axis("最近接距離",30,0,radius),axis("最近接点の方向",45,0,angle)],
      example:[round((rho-1)*10),round((phi-90)/2)],
      draw([i,j],t){
        const [x,y]=site(i,j),d=deg(j)*rad,dx=20*sin(d),dy=20*cos(d),lane=207-39*beta;
        for(let n=1;n<=4;n++)P(curve(36,u=>point(213,207,39*n,-(90+90*u)*rad)),steel,1.4);
        L(22,207,248,207,dim,1.5);L(213,16,213,222,dim,1.6);
        L(33,lane,213,lane,blue,1.7,true);
        A(33,lane,93,lane,blue,3);L(213,lane,213,207,blue,2.6);
        P(dial,steel,8);
        for(const [k,p]of dial.entries())L(...point(213,207,k%5?185:180,-deg(k)*rad),...p,dim,1.6);
        L(213,207,...dial[j],gold,2.4);
        // Repulsive Kepler orbit r/a = (e²−1)/(e cos δ−1).
        // Use the trial periapsis and orientation, not the solved β.
        // Clip to the quadrant of this sector and its 4.4 a field.
        const e=r(i)-1;
        if(e>1){
          const limit=Math.acos((1+(e*e-1)/4.4)/e);
          const lo=max(-limit,PI/2-d),hi=min(limit,PI-d);
          const at=u=>{
            const q=hi-u*(hi-lo),rho=(e*e-1)/(e*cos(q)-1);
            return point(213,207,39*rho,-d-q);
          };
          P(curve(56,at),mint,2.5);dot(...at(t),ink,3);
        }else if(e===1)L(x,y,...point(213,207,171.6,-d),mint,3.4);
        A(x-dx,y-dy,x+dx,y+dy,ink,3.2);
        C(213,207,8,gold);W(246,193,"+",gold,19);
        W(354,22,"b / a = "+num(beta,3),ink,17);
        W(354,55,"r = "+radius(i),mint,19);W(354,87,"φ = "+angle(j),gold,18);
        P(curve(42,u=>point(360,205,81,-u*PI)),steel,1.7);
        L(280,205,442,205,dim,1.6);
        A(280,205,360,205,blue,3.1);
        L(360,205,...point(360,205,81,-d),gold,1.9,true);
        A(360,205,...point(360,205,81,PI-2*d),mint,3.5);
        port(360,205,ink);
      },
      grips:([,j])=>[rail(0,list(30,i=>site(i,j)),mint),rail(1,dial,gold)],
      live:([i,j])=>radius(i)+"    "+angle(j)+"    (r/a)² − 2r/a = "+num(r(i)**2-2*r(i),2),
      judge([i,j]){
        const right=equal(deg(j),phi,1),ok=right&&equal(r(i),rho,.05);
        return {ok,note:ok?"最近接点では半径方向の速度成分はゼロです。速度は接線方向で、最近接距離は衝突径数より大きくなります。":
          !right?"来た方向を振り返ると、中心から左向きの 180° です。新しい衝突径数から出ていく方向を求め、この二方向の間の角を二等分します。":
          "向きは合っています。距離の方程式の正の解を取りましょう。衝突径数と最近接距離は別の量です。"};
      }
    };
  });

  kit.consequence.add("radiation-shielding","二枚のフィルターの間で光を加える",c=>{
    const [a,b]=c.rows,A0=(a.ys[0]-5)/160,B0=(b.ys[0]-5)/160;
    const power=[40,60,80][c.round],part=[.7,.35,.55][c.round];
    const outputs=(p,f)=>[B0,A0].map(q=>160*A0*B0+p*(1-f+f*q));
    const target=outputs(power,part).map(t=>round(100*t)/100);
    const values=(i,j)=>outputs(5*i,j/20),f=j=>j*5+"%",p=i=>String(5*i);
    const mirror=list(20,j=>point(241,196,45,(-30-6*j)*rad));
    return {
      ask:"各記録の正味の信号を 160 で割った値をカード A、B の透過率とします。両光路に 160 ずつ入れ、補助光は同じ設定を使います。左で光量を調整し、分光レバーでカード間に加える割合を選びます。残りは末端で加えます。AB、BA の明るさをそれぞれ "+target.map(x=>x.toFixed(2)).join("、")+" にします。許容差は各 ±0.02 です。",
      hint:"各記録から固定背景の 5 を引きます。新しい光路には背景がありません。二枚を通る元の光は順序で変わりません。順序を入れ替えたとき、二つの明るさの差を生むのはどの補助光でしょうか。",
      axes:[axis("各光路の補助光量",20,0,p),axis("カード間の割合",20,0,f)],example:[power/5,part*20],
      draw([i,j],t){
        const readings=values(i,j);
        for(const [k,out]of readings.entries()){
          const y=38+k*64;
          W(97,y,"160",ink,16);A(121,y,381,y,blue,2.6);
          for(const [n,x]of [157,274].entries()){
            const type=k!==n;
            R(x-16,y-20,32,40,type?"#31284c":"#1a3947",type?violet:mint,6);
            W(x,y,type?"B":"A",ink,17);
          }
          for(const x of [216,341])C(x,y,5,bg,gold,2);
          W(422,y,out.toFixed(2),ink,17);
        }
        P([[241,196],[216,196],[216,38]],gold,1.5+3*j/20);
        P([[241,196],[341,196],[341,38]],gold,1.5+3*(1-j/20));
        P(mirror,steel,6);L(241,196,...mirror[j],gold,4);port(241,196);
        R(22,34,28,149,"#2e3747",dim,5);
        R(24,181-7*i,24,7*i,gold,"none",0);
        strip(56,181,56,41,20,5);
        W(35,214,p(i),gold,18);
        L(50,181,100,181,dim,2.5);
        C(123,181,23,"#403525",gold,2);
        S(112,181,134,181,3,5,gold);
        P([[146,181],[178,181],[190,196],[241,196]],gold,2+i/8);
        W(163,216,f(j),gold,17);
        W(388,188,f(20-j),gold,17);
      },
      grips:()=>[rail(0,line(20,36,181,36,41),gold),rail(1,mirror,mint)],
      live:([i,j])=>p(i)+" × "+f(j)+"    AB   BA    "+values(i,j).map(x=>x.toFixed(3)).join("    "),
      judge([i,j]){
        const out=values(i,j),ok=out.every((u,k)=>equal(u,target[k],.02));
        return {ok,note:ok?"二枚を通る分と末端で加える分は同じです。読みの差は、途中で加える光と後のカードで決まります。":
          !equal(out[1]-out[0],target[1]-target[0],.04)?"まず BA と AB の差を比べましょう。カード間で加える光量と透過率の差の積が明るさの差です。":
          "二つの差は近づきました。途中に加える量を保ちながら、カードを通らない末端の光量を調整します。"};
      }
    };
  });

  kit.consequence.add("cathode-ray-em","二つの光点が重なる瞬間にストロボを合わせる",c=>{
    const [a,b]=c.rows,d=[4,8,6][c.round],sense=c.round===1?-1:1;
    // Plot two independent traces on the same circle. The source cards
    // specify 50 V and 200 V. A common radius comes from the recorded pair.
    const radius=(a.ys[0]+b.ys[0])*.005,speed=sqrt(2*50*1.759e11),period=2*PI*radius/speed*1e9;
    const first=sense===1?2*d:(period+2*d)/3,turn=360*first/period;
    const scope=list(119,j=>point(122,119,103,-j*3*rad));
    const phase=(t,k)=>(k?sense*2*(t-d):t)*2*PI/period;
    const time=i=>i/2+" ns",angle=j=>j*3+"°";
    return {
      ask:"二つの円軌道を重ねて再生します。A は右端から反時計回りに出発し、B は "+d+" ns 遅れて同じ右端から"+(sense===1?"同方向":"逆方向")+"に出発します。右のシャッターと円周の照準を動かし、B の出発後に初めて出会う時刻と位置を示します。最も近い 0.5 ns と 3° の目盛を選びます。右が 0°、反時計回りが正です。",
      hint:"先の 50 V と比電荷 1.759×10¹¹ C/kg から速さを求め、測定半径の平均から周期を求めます。速さは電圧の平方根に比例します。逆向きのときは二つを合わせて何周進むか考えます。位置の計算には丸める前の時刻を使いましょう。",
      axes:[axis("シャッター時刻",50,0,time),axis("照準の方向",119,0,angle)],example:[round(2*first),round(turn/3)],
      draw([i,j],t){
        const pos=(u,k)=>point(122,119,74,-phase(u,k)),u=t*i/2;
        C(122,119,103,"#142639",steel,2);C(122,119,74,"none",dim,2);
        for(let n=0;n<120;n+=2)L(...point(122,119,n%10?98:91,-n*3*rad),...scope[n],dim,1.3);
        L(122,119,208,119,dim,1.5,true);
        L(122,119,...scope[j],mint,2.3);port(122,119);
        for(const [k,col] of [blue,gold].entries()){
          if(k&&i/2<d)continue;
          P(curve(48,f=>pos(k?d+f*(i/2-d):f*i/2,k)),col,k?2.8:5);
          C(...pos(i/2,k),k?5:9,bg,col,2);
          if(u>=(k?d:0))dot(...pos(u,k),col,4);
        }
        W(309,35,"A   50 V",blue,17);
        W(309,68,"B   200 V",gold,17);
        W(309,102,(sense===1?"↺":"↻")+"  +"+d+" ns",gold,18);
        W(310,155,angle(j),mint,20);W(310,197,time(i),ink,18);
        strip(429,219,429,19,50,5,9);
        L(413,219,413,19,steel,6);L(413,219,413,219-i*4,ink,4);
        L(395,219-8*d,437,219-8*d,gold,2.4);
      },
      grips:()=>[rail(0,line(50,413,219,413,19),ink),rail(1,scope,mint)],
      live:([i,j])=>time(i)+"    "+angle(j)+"    B   "+(i/2<d?"出発前":(i/2-d)+" ns"),
      judge([i,j]){
        const ok=equal(i/2,first,.25)&&equal(j*3,turn,1.5);
        return {ok,note:ok?"半径が同じなら同じ円を進みます。加速電圧が違うため、円に沿った速さと周期は異なります。":
          i/2<=d?"まず両方を出発させましょう。B が出発するとき、A は少し先に進んでいます。":
          !equal(i/2,first,.25)?sense===1?"A と B の速さの差を使って、A が先に進んだ距離を B が追うのに何秒かかるか求めましょう。":
          "二つは向かい合って進みます。A の全行程と B が遅れて出発してからの弧を足すと、初めて出会うときにちょうど一周です。":
          "シャッター時刻は最も近い値です。右端から A が回った角度を考え、丸める前の時間で出会う位置を求めましょう。"};
      }
    };
  });

  kit.consequence.add("geiger-statistics","二つの時間窓で同じ事象を数える",c=>{
    const [a,b]=c.rows,limit=[4.8,4.5,4][c.round],rate=5;
    const total=rate*(a.x+b.x),overlap=i=>a.x-2.5*i;
    const sigma=i=>sqrt(total+2*rate*overlap(i)),uncert=i=>100*sigma(i)/total;
    const best=list(30,i=>i).find(i=>uncert(i)<=limit);
    const at=(t,r=92)=>point(112,116,r,(120+300*t/(a.x+b.x))*rad);
    const reader=list(30,i=>at(2.5*i)),band=j=>20+j/2,delay=i=>2.5*i+" s",bar=j=>"±"+band(j);
    return {
      ask:"2 回の測定の長さを使い、同じ記録を 2 つの時間窓で数える。重なりは二重に数える。金色の窓を円周に沿って動かし、合計の相対標準偏差が "+limit+"% 以下になる最も早い開始点を探します。誤差棒の片側の長さを合計計数の標準偏差に合わせます。最も近い 0.5 回の目盛を選びます。",
      hint:"平均は毎秒 5 回です。元の相対標準偏差から各窓の期待計数を求めます。1 回数える部分と 2 回数える部分に分け、独立な区間の分散を足します。重なりの計数を 2 倍にすると、分散は何倍でしょうか。",
      axes:[axis("第 2 窓の開始",30,0,delay),axis("誤差棒の片側",44,0,bar)],
      example:[best,round(2*sigma(best))-40],
      draw([i,j],t){
        const delay=2.5*i,h=band(j)*2.2,y=217-4.3*j;
        const arc=(start,length,r,col,w)=>{
          if(length>0)P(curve(70,u=>at(start+u*length,r)),col,w);
        };
        C(112,116,104,"#11273e",steel,2);
        for(let n=0;n<=a.x+b.x;n+=5)L(...at(n,n%25?94:61),...at(n,101),dim,1.3);
        arc(0,a.x+b.x,62,steel,8);arc(0,a.x+b.x,92,steel,8);
        arc(0,a.x,62,blue,9);
        arc(delay,b.x,92,gold,9);
        arc(delay,overlap(i),77,mint,7);
        L(...at(a.x,56),...at(a.x,84),blue,2);
        L(...at(delay,72),...at(delay,99),gold,2);
        dot(...at(delay+b.x),ink,3);
        W(112,87,a.x+" s",blue,16);
        W(112,116,"∩   "+overlap(i)+" s",mint,16);
        W(112,145,b.x+" s",gold,16);
        W(112,215,"+"+delay+" s",gold,17);
        L(268,116,362,116,dim,1.6,true);
        L(313,116-h,313,116+h,blue,3.3);
        for(const u of [116-h,116+h])L(291,u,335,u,blue,3.3);
        port(313,116,ink);
        R(270,99,86,34,"#153549",steel,6);
        W(313,116,"μ = "+total,ink,17);
        W(309,224,bar(j),blue,17);
        strip(425,217,425,217-44*4.3,44,4,9);
        L(407,217,407,217-44*4.3,steel,5);
        L(407,217,407,y,blue,4);A(398,y,351,116-h,blue,1.8);
        W(454,26,"42",dim,16);W(454,217,"20",dim,16);
      },
      grips:()=>[rail(0,reader,gold),rail(1,line(44,407,217,407,217-44*4.3),blue)],
      live:([i,j])=>delay(i)+"    ∩\u202f"+overlap(i)+" s    "+bar(j)+"    σ?\u202f/\u202fμ\u202f"+num(100*band(j)/total,3)+"%",
      judge([i,j]){
        const ok=i===best&&equal(band(j),sigma(i),.25);
        return {ok,note:(ok?"窓が重なると同じ事象による揺らぎが両方に入ります。合計の期待値は同じでも、二つの窓をずらすと分散は小さくなります。":
          i<best?"重なりが長すぎます。1 回数える区間の分散はその平均値、2 回数える区間の分散は元の平均値の 4 倍です。":
          i>best?"精度は十分です。第 2 窓をもう少し早め、条件をぎりぎり満たす時刻を探します。":
          "開始点は合っています。三つの区間の分散を足して平方根を取り、誤差棒を左右に標準偏差一つ分ずつ伸ばします。")+
          "    σ/μ = "+num(uncert(i),4)+"%"};
      }
    };
  });

  kit.consequence.add("nuclear-chain-reaction","5 世代刻みのリレーで逆転を捉える",c=>{
    const [a,b]=c.rows,A0=[118,158,194][c.round],B0=100;
    // Abstract expected sizes only. Treat both observed multipliers as
    // exact for this new chart so display rounding cannot affect a grade.
    const gainA=a.ys[0]/100,gainB=b.ys[0]/100;
    const ratio=n=>B0/A0*(gainB/gainA)**n,lead=n=>100*(ratio(n)-1);
    const event=list(20,n=>n).find(n=>ratio(n)>1);
    const x=k=>26+9*k,y=k=>119-111*log(ratio(k));
    const eventTrack=list(20,k=>[x(k),y(k)]),jaw=j=>258+4*j;
    const time=i=>5*i+" 世代",delta=j=>num(j/10,1)+"%";
    return {
      ask:"数学リレーで A は "+A0+" から、B は 100 から出発します。5 世代ごとに、A には先の記録、B には後の記録の表示値を 100 で割った倍率を正確に掛けます。左図のバトンを動かし、B が初めて A を超える節目を探します。右下のつまみを開いて、A を基準とした B のリードを 0.1% 刻みで示します。",
      hint:"左の図は ln(B/A) で、ゼロの線は両者が等しいことを表します。1 目盛ごとに B/A に二つの倍率の比が掛かります。負から正になる最初の節目を探し、その比から 1 を引いてリードの割合を求めます。分母は両者の合計ではありません。",
      axes:[axis("リレーの進み",20,0,time),axis("B のリード",50,0,delta)],example:[event,round(10*lead(event))],
      draw([i,j],t){
        W(118,17,"ln(B/A)",ink,17);
        for(let k=0;k<=20;k+=5)L(x(k),34,x(k),207,steel,1.5);
        L(22,119,213,119,dim,1.8,true);W(12,119,"0",dim,16);
        P(eventTrack,blue,2.4);
        if(i)P(eventTrack.slice(0,i+1),gold,3.4);
        for(let k=0;k<=20;k++)dot(x(k),y(k),k<i?gold:blue,k%5?2.8:4);
        L(x(i),y(i),x(i),206,gold,1.6,true);
        dot(x(t*i),y(t*i),ink,3);
        W(119,223,time(i),gold,17);
        const a=jaw(0)+88,b=jaw(0)+88*ratio(i);
        W(238,45,"A",blue,17);W(238,83,"B",gold,17);
        L(jaw(0),45,a,45,blue,8);L(jaw(0),83,b,83,gold,8);
        L(a,34,a,105,blue,2.2,true);
        L(b,72,b,104,gold,2);dot(b,83,ink);
        W(356,120,"B / A   "+num(ratio(i),5),ink,17);
        L(258,168,458,168,steel,9);strip(258,175,458,175,50,10,10);
        L(258,147,258,184,blue,3);L(258,168,jaw(j),168,mint,5);
        L(jaw(j),143,jaw(j),169,mint,4);
        W(269,205,"0%",dim,16);W(447,205,"5%",dim,16);
        W(356,211,delta(j),mint,18);
      },
      grips:()=>[rail(0,eventTrack,gold),rail(1,line(50,jaw(0),153,jaw(50),153),mint)],
      live:([i,j])=>time(i)+"    B\u202f/\u202fA\u202f=\u202f"+num(ratio(i),5)+"    "+delta(j),
      judge([i,j]){
        const ok=i===event&&equal(j/10,lead(i),.05);
        return {ok,note:ok?"比は各区間で同じ倍率で増えます。逆転の時刻は最初の差で決まり、リードの割合はその時点の A を基準にします。":
          i<event?"B の期待値はまだ A を上回っていません。左の図のゼロの線と 5 世代ごとの点を見てみましょう。":
          i>event?"B はリードしていますが、一つ前の節目でもすでにリードしていたかもしれません。比が初めて 1 を超えた位置を探します。":
          "節目は合いました。この時点の B から A を引き、同じ時点の A で割ってから百分率に直します。"};
      }
    };
  });
})(window.ProbeLab);
