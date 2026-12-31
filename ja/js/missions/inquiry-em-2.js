/* Evidence from the student's electrical and atomic measurements. */
(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,sin,cos,abs,min,max,sign,sqrt,round,hypot,atan2,exp,log}=Math;
  const {num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops}=kit.inquiryEM;

  register("wire-resistivity","伸線ダイスに巻き取りを合わせる","同じ温度で抵抗比1.2以上の銅線を2本測る。低抵抗の方を均一に細くし、温度、抵抗率、体積は一定。どの穴で他方の抵抗に最も近づけられるだろう。",
  c=>{
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])>=1.2*min(a.ys[0],b.ys[0]));
    if(!r)return {need:"2本の全体の抵抗を測り、大きい方が小さい方の1.2倍以上の組を探そう。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r,d=[.2,.5,.3,.8][a.i],feed=[.4,.5,.6][c.variant];
    const u=i=>1-i*.025,k=i=>1/u(i)**2,Rout=i=>a.ys[0]*k(i)**2;
    const gap=i=>abs(Rout(i)-b.ys[0]),best=min(...list(15,gap));
    const speed=j=>feed+.025*j,rate=j=>num(speed(j),3)+" m/s";
    const holes=list(15,i=>[41+(i%4)*47,48+Math.floor(i/4)*46]);
    const wheel=arc(348,118,89,.8*PI,2.2*PI,40);
    return {
      keys:[a.k,b.k],
      ask:"銅線の先を左の穴へ動かす。穴は行ごとに小さくなる。全体の抵抗が他方に最も近くなる穴を選び、巻き取り側で毎秒の銅の体積を送り側に最も近づけよう。",
      hint:"直径の比がuなら面積の比はu²。体積を保つには長さも出る速さも1/u²倍にする。抵抗にはもう一度面積比で割る効果がある。",
      axes:[axis("ダイスの穴径",15,0,i=>num(d*u(i),5)+" mm"),axis("巻き取りの速さ",40,26,rate)],
      draw([i,j],t){
        const [x,y]=holes[i],c="#aa6139";
        card(16,22,192,187);
        for(const [p,[h,v]]of holes.entries()){
          C(h,v,17,steel,dim,1.6);C(h,v,14*u(p),bg,p===i?gold:ink,1.5);
        }
        L(x,y,222,y,c,8*u(i));L(222,y,222,47,c,8*u(i));L(222,47,348,47,c,8*u(i));
        post(222,y,gold,4);post(222,47,gold,4);
        P(wheel,steel,9);for(let z=0;z<=40;z+=5)C(...wheel[z],3,dim);
        C(348,118,72,"#553324",gold,2);
        for(let n=0;n<4;n++)C(348,118,71-n*4*u(i),"none",c,2);
        const angle=2*PI*t*speed(j);
        for(let n=0;n<12;n++){
          const z=angle+n*PI/6;L(...turn(348,118,48,z),...turn(348,118,69,z),n===0?ink:gold,2);
        }
        C(348,118,51,bg,dim,1.5);
        W(348,102,"→ "+feed,ink,16);W(348,124,num(speed(j),3)+" →",mint,17);W(348,147,"m/s",dim,15);
        W(113,224,num(d*u(i),5)+" mm",gold,16);W(348,217,"u = "+num(u(i),3),ink,17);
      },
      grips:()=>[rail(0,holes,gold),rail(1,wheel,mint)],
      live:([i,j])=>"d = "+num(d*u(i),5)+" mm   u = "+num(u(i),3)+"   "+feed+" → "+rate(j)+"    L/L₀ = "+num(k(i),3),
      judge([i,j]){
        const fit=gap(i)<=best+1e-9,e=speed(j)*u(i)**2-feed,ok=fit&&abs(speed(j)-feed*k(i))<=.01250001;
        const msg=ok?"全体の抵抗が最も近くなった。穴が小さければ細い線は速く進むので、毎秒通る銅の量が同じになる。":
          !fit?Rout(i)<b.ys[0]?"穴がまだ大きい。細くなると同時に長くなり、両方が抵抗を上げる。":"穴が小さすぎて全体の抵抗が上がりすぎた。":
          e<0?"穴は合った。巻き取りが遅く、毎秒出ていく体積が足りない。":"穴は合ったが巻き取りが速い。断面積と速さの積を比べよう。";
        return {ok,note:msg+"  R = "+num(Rout(i),1)+" mΩ    ΔQ/Q = "+pm(e/feed*100,2)+"%"};
      }
    };
  });

  register("resistance-vs-temperature","センサーの傾きと曲がり","25 °Cから等しい温度差で、低温と高温を測る。記録台の中央の基準は1 kΩ。温度の上昇と下降の効果を分けてみよう。",c=>{
    const r=pair(c.rows,(a,b)=>a.x+b.x===50);
    if(!r)return {need:"25 °Cを中心に同じ温度差になる冷水と温水で、1回ずつ測ろう。"};
    r.sort((a,b)=>a.x-b.x);
    const [u,v]=r.map(s=>s.ys[0]),span=max(abs(u-1),abs(v-1));
    const step=span>.5?.04:span>.1?.02:span>.04?.004:.002;
    const mean=i=>1+(i-2)*step,tilt=j=>(j-17)*step;
    const pairAt=([i,j])=>[mean(i)-tilt(j),mean(i)+tilt(j)];
    const Y=q=>126-3.8*(q-1)/step;
    const label=q=>num(q,3)+" kΩ";
    return {
      keys:r.map(s=>s.k),
      ask:"金の支点で両端を同時に上下し、右端で両端を逆に動かす。低温と高温の測定値に両端を合わせよう。灰色は25 °Cの値で固定。",
      hint:"支点の高さは両端の平均値。高温側と低温側の差の半分が傾きの調整量。支点が灰色の点と重ならなければ3点は一直線上にない。",
      axes:[axis("両端の平均",8,7,i=>label(mean(i))),axis("高温側と平均の差",34,17,j=>pm(tilt(j),3)+" kΩ")],
      draw(a,t){
        const [q,h]=pairAt(a),m=mean(a[0]),x=[100,380];
        for(let k=-20;k<=22;k+=2){
          const y=Y(1+k*step);
          L(67,y,425,y,k?steel:dim,k?1:2);
        }
        for(const [i,z]of [q,h].entries()){
          const col=i?red:blue,n=x[i];
          L(n,32,n,211,dim,1.5,true);
          post(n,Y(r[i].ys[0]),col,5);
          W(n,18,label(r[i].ys[0]),col,17);
          W(n,220,r[i].x+" °C",col,17);
          L(n,Y(z),n,Y(z)+(Y(r[i].ys[0])-Y(z))*t,col,3);
        }
        L(240,Y(m),240,Y(1),gold,4);post(240,Y(1),ink,6);
        P([[100,Y(q)],[240,Y(1)],[380,Y(h)]],dim,2);
        L(100,Y(q),380,Y(h),gold,3);
        C(100,Y(q),5,blue,bg);
        W(240,46,"1 kΩ",ink,18);W(240,220,"25 °C",ink,17);
      },
      grips:([i,j])=>[rail(0,list(8,k=>[240,Y(mean(k))]),gold),rail(1,list(34,k=>[380,Y(mean(i)+tilt(k))]),red)],
      live:a=>"R₁ "+label(pairAt(a)[0])+"    R₂ "+label(pairAt(a)[1])+"    ΔR "+pm(2*tilt(a[1]),3)+" kΩ",
      judge([i,j]){
        const offset=mean(i)-(u+v)/2,slope=tilt(j)-(v-u)/2;
        const a=abs(offset)<=step*.50001,b=abs(slope)<=step*.50001,ok=a&&b;
        const msg=ok?(abs(1-(u+v)/2)>step/2?"3点が一直線に並ばず、低温側で抵抗の変化が大きい。":
          u===v?"3点は同じ高さ。定抵抗の部品だ。":"3点は直線状に上昇した。等しい温度の上下で抵抗の変化量も等しい。"):
          !a?"金色の支点を測定した2抵抗の平均に合わせよう。":"支点の高さは合った。高温側が低温側よりどれだけ高いか低いかを見よう。";
        return {ok,note:msg+"  ΔR = "+pm(2*tilt(j),3)+" kΩ"};
      }
    };
  });

  register("equipotential-mapping","線上のどこでも電荷を回収できるか","導電紙で異なる電位を2つ測る。1点目から+1 μC、2点目から+3 μCを運び、張った絶縁糸を行き先とする。試験電荷どうしの作用は無視する。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]);
    if(!r)return {need:"2回の仕事の符号が逆になるよう、電位の異なる2点を測ろう。"};
    const xy=[[1,1],[3,1],[2,3],[5,2],[1,2],[4,4]];
    const place=([x,y])=>[48+38*x,212-38*y],V=q=>2+q/4;
    const pv=(i,k)=>{const z=V(i);return k?[min(6,z),max(0,(z-6)/2)]:[max(0,z-10),min(5,z/2)];};
    const coords=(i,k)=>"("+pv(i,k).map(v=>num(v,3)).join(", ")+") cm";
    const boundary=k=>list(44,i=>place(pv(i,k)));
    return {
      keys:r.map(s=>s.k),
      ask:"紙の縁で2個のクリップを動かす。2つの電荷が線上のどこに別々に止まっても電場の仕事の和が0になるようにする。座標はcmで、電位はV = x + 2y。",
      hint:"まず両端の電位をそろえると、線に沿う移動では仕事が0になる。次に電気量を比べよう。2つ目の電位差が全体の仕事に与える影響は3倍だ。",
      axes:[axis("左上の留め具",44,0,i=>coords(i,0)),axis("右下の留め具",44,44,i=>coords(i,1))],
      draw(a,t){
        for(let i=0;i<=6;i++){
          const x=48+38*i;L(x,22,x,212,steel,1.4);
          if(i%2===0)W(x,229,i,dim,15);
        }
        for(let i=0;i<=5;i++){L(48,212-38*i,276,212-38*i,steel,1.4);W(21,212-38*i,i,dim,15);}
        const u=boundary(0),w=boundary(1),[x,y]=u[a[0]],[X,Y]=w[a[1]];
        for(const [k,line]of [u,w].entries()){
          const c=k?gold:blue;
          P(line,c,3);for(let i=0;i<=44;i+=4)post(...line[i],c,3);
        }
        L(x,y,X,Y,ink,3.5);
        for(const [k,s]of r.entries()){
          const [p,z]=place(xy[s.i]),c=k?gold:blue,d=k?.26+.48*t:.74-.48*t;
          const end=[x+(X-x)*d,y+(Y-y)*d];
          L(p,z,...end,c,1.6,true);post(p,z,c,5);C(...end,5,c,bg);
          const h=29+71*k;
          W(382,h,String.fromCharCode(65+s.i)+" · +"+(k?3:1)+" μC",c,18);
          W(382,h+24,s.ys[0]+" V",ink,17);
        }
        L(310,149,455,149,dim,1.5);
        W(382,175,"↖ "+num(V(a[0]))+" V",blue,18);W(382,208,"↘ "+num(V(a[1]))+" V",gold,18);
      },
      grips:()=>[rail(0,boundary(0),blue),rail(1,boundary(1),gold)],
      live:([i,j])=>"↖ "+coords(i,0)+" · "+num(V(i))+" V   ↘ "+coords(j,1)+" · "+num(V(j))+" V",
      judge([i,j]){
        const w=r[0].ys[0]+3*r[1].ys[0]-4*V(i),ok=i===j&&w===0;
        const msg=ok?"両端が等電位で直線上のどこでも止まれる。2組の正負の仕事もちょうど打ち消し合う。":
          i!==j?"両端の電位が違うので、止まる位置で仕事が変わる。まず糸を等電位線の向きに合わせよう。":
          w>0?"線上の電位はそろったが仕事の合計は正。もっと高い電位の側へ移そう。":"線上の電位はそろったが仕事の合計は負。低い電位の側へ移そう。";
        return {ok,note:msg+(i===j?"  W = "+pm(w)+" μJ":"  ΔV = "+pm(V(i)-V(j))+" V")};
      }
    };
  });

  register("electric-potential","負の球が越える山","2つの電場が打ち消し合う位置と、その左右で谷底との差が180 V以内の点を測る。−1 nCの試験球を左から右へ直線上で動かす。摩擦は無視する。",c=>{
    const r=triple(c.rows,(a,b,d)=>{
      const [u,v,w]=[a,b,d].sort((a,b)=>a.x-b.x);
      return 12-v.x===2*v.x&&max(u.ys[0],w.ys[0])-v.ys[0]<=180;
    });
    if(!r)return {need:"電場が打ち消し合うとき、+4 nCまでの距離は+1 nCまでの2倍。その点と左右から1点ずつ測り、電位差は180 V以内にしよう。"};
    r.sort((a,b)=>a.x-b.x);
    const [u,b,v]=r.map(s=>s.ys[0]),start=u-b,end=v-b;
    const label=i=>i*10+" nJ",y=d=>51+.265*d;
    // The spring energy is proportional to compression squared. The ideal
    // readout pendulum converts a given kinetic energy into mgh.
    const spring=i=>[212-166*sqrt(i/19),166];
    const bob=j=>turn(322,122,86,Math.asin(1-j/20));
    return {
      keys:r.map(s=>s.k),
      ask:"左へばねを縮め、山を越せる最小目盛の運動エネルギーを与える。右の理想的な振り子は到着時の運動エネルギーをすべて重りの上昇に使う。1目盛10 nJで最も近い到着目盛に合わせよう。",
      hint:"負電荷の位置エネルギーは電位の谷底で最大だ。1 V下がると1 nJ必要になる。頂上で速さがちょうど0なら越えられない。",
      axes:[axis("左端の初期エネルギー",19,0,label),axis("右端の運動エネルギー",19,0,label)],
      draw([i,j],t){
        const [x,h]=spring(i),[u,v]=bob(j);
        L(22,51,458,51,dim,1.5,true);
        for(const [n,z]of [79,240,401].entries()){
          const height=y([start,0,end][n]),s=r[n];
          L(z-43,height,z+43,height,gold,4);
          W(z,19,s.ys[0]+" V",gold,17);
          if(n!==1)L(z,51,z,height,dim,1.5,true);
        }
        C(240,43,7,blue,ink);W(240,81,"−1 nC",blue,17);
        R(18,145,13,42,steel,dim,2);
        S(31,h,x,h,8,9,blue);L(x,h-16,x,h+16,blue,5);
        L(38,186,224,186,steel,2.5);
        A(x+8,134,231,134,blue,2);C(x+(236-x)*t,134,3,ink);
        P(list(19,bob),dim,1.6);
        for(let a=0;a<=19;a++){
          C(...bob(a),a%5?1.5:2.6,dim);
          const [q]=spring(a);L(q,186,q,186+(a%5?5:9),dim,1.6);
        }
        L(322,122,u,v,mint,3);post(322,122,mint,5);
        L(u,v,431,v,mint,1.7,true);
        W(112,219,label(i),blue,18);W(407,222,label(j),mint,18);
      },
      grips:()=>[rail(0,list(19,spring),blue),rail(1,list(19,bob),mint)],
      live:([i,j])=>"K₁ "+label(i)+"   K₂ "+label(j)+"    ΔK = "+pm(10*(j-i))+" nJ",
      judge([i,j]){
        const left=10*i-start,right=10*j-end;
        const ok=left>0&&left<=10&&abs(left-right)<=5.00001;
        const msg=ok?"位置エネルギーの山を越えても速さが残る。到着時には右側で放出したエネルギーも加わる。":
          left<=0?"中央は負電荷の位置エネルギーの山だ。頂上で運動エネルギーが正でなければならない。":
          left>10?"初めのエネルギーを1目盛減らしてもまだ越えられる。":"初めのエネルギーは適切だ。両端の運動エネルギーと位置エネルギーの和を比べよう。";
        return {ok,note:msg+"  K₁ = "+label(i)+"   K₂ = "+label(j)};
      }
    };
  });

  register("parallel-plate-capacitor","ひし形の極板と2つの誘電体","極板間隔を保ち、誘電体を2種類それぞれ満たして測る。同面積の正方形をひし形に置き、電池は切ったまま。各領域は極板間を一方の誘電体で満たす。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===b.x);
    if(!r)return {need:"極板間隔は変えず、比誘電率だけ変えて測ろう。"};
    r.sort((a,b)=>a.z-b.z);
    const [a,b]=r,V=(a.ys[1]+b.ys[1])/2;
    const frac=i=>i<=25?2*(i/50)**2:1-2*(1-i/50)**2;
    const cap=i=>a.ys[0]+(b.ys[0]-a.ys[0])*frac(i);
    const err=i=>60/cap(i)-V;
    return {
      keys:r.map(s=>s.k),
      ask:"右の縁に沿って境界を動かし、電圧を2つの測定値の平均に近づけよう。高さは50等分、端の効果は無視する。",
      hint:"同じ極板なので、満たしたときの容量を各面積の割合で配分して足す。60 nCを合計容量で割ると電圧になる。下部の面積は高さに比例する？",
      axes:[axis("下側の誘電体の高さ",50,0,i=>2*i+" %")],
      draw([i],t){
        const y=220-4*i,l=100-abs(120-y),top=[140,20],bt=[140,220],a0=[40,120],b0=[240,120];
        P([top,a0,bt,b0],blue,2,"#183c67",true);
        const p=[[140-l,y],[140+l,y]];
        P(i<=50?[...p,bt]:[...p,b0,bt,a0],gold,2,"#75491c",true);
        L(140,20,140,220,ink,1.2,true);
        L(140-l,y,140+l,y,mint,3);L(140+l,y,276,y,mint,1,true);
        stops(275,220,275,20,50,5,9);
        W(371,31,"εᵣ = "+a.z,blue,18);W(371,205,"εᵣ = "+b.z,gold,18);
        R(331,52,87,123,"#183c67",blue,1);
        R(331,175-i*2.46*t,87,i*2.46*t,"#75491c",gold,1);
        for(const x of [323,418])R(x,48,8,131,dim,ink,1);
        W(374,114,a.x+" mm",ink,18);
        A(364,137,334,137,ink,2);A(384,137,413,137,ink,2);
      },
      grips:()=>[rail(0,list(50,i=>[140+4*min(i,50-i),220-4*i]))],
      live:([i])=>"h "+2*i+" %   A₂ "+num(frac(i)*100)+" %   C "+num(cap(i),3)+" nF   V̄ "+num(V,3)+" V",
      judge([i]){
        const e=err(i),ok=abs(e)<=min(abs(err(max(0,i-1))),abs(err(min(50,i+1))))+1e-9;
        const msg=ok?"電圧が平均に最も近い。面積で変わるのは合計容量だ。電気量一定なら電圧は容量に反比例する。":
          e>0?"電圧が高く合計容量が足りない。下側は比誘電率が大きい方だ。":"電圧が低い。下側の誘電体が占める面積が大きすぎる。";
        return {ok,note:msg+"  U = "+num(60/cap(i),3)+" V"};
      }
    };
  });

  register("triboelectric","1回分は減る。合計は？","摩擦0回で次の1回の増分を測り、何回か摩擦後も次の増分を測る。後の測定の直前までに蓄えた電荷を両面に戻そう。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.x,b.x)===0);
    if(!r)return {need:"摩擦0回の出発点と、0回以外の測定が必要だ。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,amount=12.8*(1-b.ys[0]/a.ys[0]);
    const slot=(i,side)=>{const row=Math.floor(i/8),n=i%8;return [58+242*side+21*(row%2?7-n:n),49+21*row];};
    const path=[[30,49],...list(63,i=>slot(i,0))];
    return {
      keys:r.map(s=>s.k),
      ask:"左の電子の束を最後の1束までマスに沿って引く。1マス0.2 nC。行末で折り返し、右の毛皮に同じだけ正電荷が残る。",
      hint:"このモデルでは増分の比が空いている割合になる。後の増分を最初の増分で割り、64マスのうちまだ移動していない分と比べよう。",
      axes:[axis("移動した電子の束の数",64,0,i=>String(i))],
      draw([i],t){
        for(const [k,col]of [blue,red].entries()){
          const x=131+242*k;
          W(x,20,(i?k?"+":"−":"")+num(i*.2)+" nC",col,19);
          P(list(63,n=>slot(n,k)),steel,3);
          for(let n=0;n<64;n++){
            const [u,v]=slot(n,k),full=n<i*t;
            C(u,v,8,full?col:bg,full?col:steel,1.5);
            if(full){L(u-4,v,u+4,v,bg,2.2);if(k)L(u,v-4,u,v+4,bg,2.2);}
          }
          W(x,220,k?"○ "+(64-i)+" / 64":"● "+i+" / 64",k?dim:blue,17);
        }
        A(279,114,229,114,mint,2.5);W(254,96,"e⁻",mint,19);
        L(30,49,50,49,steel,2);
      },
      grips:()=>[rail(0,path,blue)],
      live:([i])=>"N = "+b.x+"    Q₁ = "+pm(-.2*i)+" nC    Q₂ = "+pm(.2*i)+" nC    "+num((64-i)/64*100,1)+" %",
      judge([i]){
        const ok=abs(amount-i*.2)<=.100001;
        const msg=ok?"増分が小さくても蓄積量は増える。定規と毛皮は負と正で全体は中性だ。":
          i*.2<amount?"電子の束が足りない。後の増分が小さいのは空きが減ったからだ。":"蓄積量が多すぎる。毎回、最初と同じだけ増えるわけではない。";
        return {ok,note:msg+"  N = "+b.x+"   |Q| = "+num(i*.2)+" nC"};
      }
    };
  });

  register("current-field","2本の磁気プローブをゼロに","直線導線の右側で2つの距離の合成磁場を測る。細い同軸の通電管をかぶせ、さらに全体に一様な磁場を加える。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"別の距離でも測り、2か所で同軸の分と一様な分を分けよう。"};
    r.sort((a,b)=>a.x-b.x);
    const current=i=>(i-16)/4,field=j=>2*j-30;
    const residual=([i,j])=>r.map(s=>s.ys[0]+20*current(i)/s.x+field(j));
    const dial=arc(94,110,67,-1.26*PI,.26*PI,32);
    return {
      keys:r.map(s=>s.k),
      ask:"左のつまみで管の電流、右の緑の矢印で一様な補正磁場を変え、2点ともゼロにする。正電流は紙面の手前向き、正磁場は上向き。",
      hint:"管による右側の追加磁場は20 I / r μT。rはcm。2点の差を取ると一様な場は消える。2点の値をそろえ、両方を0に移そう。",
      axes:[axis("管の電流",32,16,i=>pm(current(i))+" A"),axis("一様な補正磁場",30,15,j=>pm(field(j))+" μT")],
      draw([i,j],t){
        const J=current(i),B=field(j);
        P(dial,steel,9);
        for(const [n,[x,y]]of dial.entries()){
          const u=n%4?.91:.82;
          L(x,y,94+(x-94)*u,110+(y-110)*u,n===16?ink:dim,2);
        }
        L(94,110,...dial[i],gold,3);
        C(94,110,27,bg,gold,4);C(94,110,17,steel,dim);
        if(J>0)C(94,110,7,gold);
        else if(J<0){L(84,100,104,120,gold,4);L(84,120,104,100,gold,4);}
        W(26,173,"−",blue,20);W(161,173,"+",red,20);
        W(94,205,pm(J)+" A",gold,20);
        W(325,22,pm(B)+" μT",mint,18);
        L(442,43,442,199,steel,4);stops(442,199,442,43,30,5,12);
        if(B)A(442,121,442,121-B*2.6,mint,4);
        for(const x of [219,307,395])if(B)A(x,118+.55*B,x,118-.55*B,dim,1.5);
        for(const [k,d]of residual([i,j]).entries()){
          const x=255+k*108,col=k?gold:blue;
          W(x,52,r[k].x+" cm",col,18);W(x,201,pm(d,2)+" μT",col,16);
          C(x,119,38,bg,dim,3);
          L(x-26,119,x+26,119,steel,1);
          if(abs(d)>.0001)A(x,119,x,119-sign(d)*(9+21*min(1,abs(d)/12))*t,col,4);
          post(x,119,col,4);
        }
      },
      grips:()=>[rail(0,dial,gold),rail(1,line(30,442,199,442,43))],
      live:a=>"I "+pm(current(a[0]))+" A    ΔB "+pm(field(a[1]))+" μT    B₁ / B₂ "+residual(a).map(v=>pm(v)).join(" / ")+" μT",
      judge(a){
        const [x,y]=residual(a),ok=abs(x)<.001&&abs(y)<.001;
        const msg=ok?"管の効果が元の導線の磁場を、一様な補正磁場が背景を消した。両方の位置で0になった。":
          abs(x-y)>.001?"2点に差がある。一様な磁場では差は変わらない。管の電流を変えよう。":"2点がそろった。残った同じ磁場を一様な補正磁場で打ち消そう。";
        return {ok,note:msg+"   B₁ − B₂ = "+pm(x-y)+" μT"};
      }
    };
  });

  register("lorentz","イオンを同時に検出する","半周時間の違うイオンを2種類測り、それぞれの磁場に同時に入れる。外に出ると磁場はなく、接線方向に直進する。",
  c=>{
    const speed=s=>[80,100,120,45,90][s.i],time=s=>PI*s.ys[0]/speed(s);
    const r=pair(c.rows,(a,b)=>abs(time(a)-time(b))>.02);
    if(!r)return {need:"質量と電荷の比が違う2種類を選ぶと、半周時間に差が出る。"};
    const first=time(r[0])<time(r[1])?0:1,extra=(time(r[1-first])-time(r[first]))*speed(r[first]);
    const radius=s=>1.42*s.ys[0],D=(i,k)=>[335-5.8*i,28+103*k+2*radius(r[k])];
    const path=grid(50,1,D),duration=([i,j],k)=>time(r[k])+(k===j?2*i/speed(r[k]):0);
    return {
      keys:r.map(s=>s.k),
      ask:"白い検出器を先に出る方へ移し、左へ引いて時間をそろえる。もう一方は出口で検出する。直進部は別の拡大目盛で1目盛2 mm。",
      hint:"半円の長さπrを速さで割ると半周の時間。1 km/sは1 mm/μs。先に出る方は時間差の間に何mm直進できる？",
      axes:[axis("追加の直進距離",50,0,i=>2*i+" mm"),choice("延長する経路",["#"+r[0].n,"#"+r[1].n])],
      draw([i,j],t){
        const clock=max(duration([i,j],0),duration([i,j],1))*t;
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,z=radius(s),h=28+103*k,Y=h+2*z,d=k===j?2*i:0;
          R(335,h-13,112,2*z+25,"#132d43",steel,4);
          for(const x of [402,427])for(let y=h;y<Y+4;y+=20)post(x,y,dim,3);
          A(269,h,334,h,col,2.5);P(arc(335,h+z,z,-PI/2,PI/2),col,3);
          L(45,Y,335,Y,dim,1.5,true);stops(335,Y+6,45,Y+6,50,5,-6);
          L(335,Y,335-2.9*d,Y,col,4);
          R(330-2.9*d,Y-10,10,20,steel,col,2);
          W(144,h,"#"+s.n+" · "+s.ys[0]+" mm · "+speed(s)+" km/s",col,16);
          const p=clock<time(s)?turn(335,h+z,z,PI*clock/time(s)-PI/2):D(min(d,(clock-time(s))*speed(s))/2,k);
          C(...p,5,ink,col);
        }
      },
      grips:()=>[pad(0,1,path,ink)],
      live:a=>"d = "+2*a[0]+" mm    t₁ = "+num(duration(a,0),3)+" μs   t₂ = "+num(duration(a,1),3)+" μs",
      judge([i,j]){
        const ok=j===first&&abs(2*i-extra)<=1.00001,dt=duration([i,j],0)-duration([i,j],1);
        const msg=ok?"質量と電荷の比が違っても、直進距離を加えて到着時間の差を最小にできた。":
          j!==first?"元々出るのが遅い方を延長した。半径を速さで割った値を比べよう。":
          2*i<extra?"先に出る方はもう少し直進できる。":"直進距離が長すぎて、先に出た方の到着が遅くなった。";
        return {ok,note:msg+"   Δt = "+pm(dt*1000,1)+" ns"};
      }
    };
  });

  register("induction","磁束を元に戻す","同じ長さで電圧の符号が逆、絶対値が違うパルスを2つ測る。2つの磁束の変化を続けて起こし、最後に元の磁束へ戻そう。",c=>{
    const r=pair(c.rows,(a,b)=>a.z===b.z&&a.ys[0]*b.ys[0]<0&&abs(a.ys[0])!==abs(b.ys[0]));
    if(!r)return {need:"時間を同じにし、磁束が増える場合と減る場合で変化の大きさも変えよう。"};
    const [a,b]=r.map(s=>s.ys[0]),tau=r[0].z;
    const times=i=>[min(40,i)*tau/40,min(40,80-i)*tau/40],X=i=>60+4.5*i;
    const label=i=>times(i).map(v=>num(v,3)).join(" / ")+" ms";
    return {
      keys:r.map(s=>s.k),
      ask:"中央のストッパーを片側に引く。灰色の間は磁束が一定で、もう一方は全体を残す。磁束の変化を打ち消し合おう。",
      hint:"電圧と時間の積は符号付き面積で、1巻きの磁束変化に巻き数を掛け符号を逆にした値だ。余分な面積はどちら？",
      axes:[axis("残す2区間の時間",80,40,label)],
      draw([i],t){
        const x=X(i),m=max(abs(a),abs(b));
        for(const [k,v]of [a,b].entries()){
          const u=k?max(240,x):60,z=k?420:min(240,x),y=120-66*v/m,col=v>0?red:blue;
          const top=min(y,120),h=abs(y-120);
          R(60+180*k,top,180,h,steel,dim,1);
          R(u,top,z-u,h,v>0?"#733c36":"#193c66",col,1);
          for(let c=u+3;c<z-8;c+=11)L(c,top+h-2,c+7,top+2,col,1.2);
          W(150+180*k,27,pm(v)+" V",col,19);
          W(150+180*k,215,num(times(i)[k],3)+" ms",col,18);
        }
        L(39,120,444,120,ink,2);W(24,120,"0",dim,16);
        stops(60,120,420,120,80,5,7);
        L(x,47,x,193,mint,3);L(240,43,240,196,dim,1.5,true);
        const q=80*t,level=q>=min(40,i)&&q<=max(40,i)?0:q<40?a:b;
        C(X(q),120-66*level/m,4,ink);
      },
      grips:()=>[rail(0,line(80,X(0),120,X(80),120))],
      live:([i])=>label(i)+"    "+times(i).map((v,k)=>pm(v*r[k].ys[0],3)).join(" / ")+" V·ms",
      judge([i]){
        const [u,v]=times(i),phi=-(a*u+b*v)/50,ok=abs(phi)<1e-8;
        const msg=ok?"電圧が異なっても正負の面積がつり合えば磁束は元に戻る。":
          abs(a*u)>abs(b*v)?"左側の面積が大きい。左へ動かし、左を縮めるか右を戻そう。":"右側の面積が大きい。それぞれ残った時間を確認しよう。";
        return {ok,note:msg+"  ΔΦ = "+pm(phi,3)+" mWb"};
      }
    };
  });

  kit.inquiry.revise("induction","コイルは何目盛りで止まった？","同じ長さで、電圧の符号が逆、大きさも異なるパルスを二つ測ろう。コイルは横、次に縦に動いた。各区間では等速で、磁場は右上の領域だけにある。",c=>{
    const r=pair(c.rows,(a,b)=>a.z===b.z&&a.ys[0]*b.ys[0]<0&&abs(a.ys[0])!==abs(b.ys[0]));
    if(!r)return {need:"時間を同じにし、磁束が増える場合と減る場合で変化の大きさも変えよう。"};
    // In the field quadrant a large rectangular coil overlaps x by y cm.
    // The two sides opposite the visible corner always stay outside.
    const x0=[18,20,24][c.variant%3],y0=20,pol=c.variant<3?1:-1;
    const flux=(x,y)=>pol*x*y/40; // mWb per turn at 0.25 T
    const dt=r[0].z,v=r.map(s=>s.ys[0]),peak=max(...v.map(abs));
    const change=v.map(e=>-e*dt/50);
    const width=i=>x0+i-10,height=j=>y0+j-16;
    const X=x=>35+5.3*x,Y=y=>212-5.3*y;
    const stage=grid(20,32,(i,j)=>[X(width(i)),Y(height(j))]);
    const line1=i=>flux(width(i)-x0,y0),line2=(i,j)=>flux(width(i),height(j)-y0);
    const xy=(x,y)=>x+" × "+y+" cm";
    const field=pol>0?"⊙ 0.25 T":"⊗ 0.25 T";
    return {
      keys:r.map(s=>s.k),
      ask:"紙面に垂直な磁場は、手前向きが正。⊙ は手前、⊗ は奥。初めの重なりを "+xy(x0,y0)+" とし、コイルの右上の角を動かし、最後に重なる幅と高さを 1 cm 単位で最も近い目盛りに合わせよう。",
      hint:"1巻きの磁束変化は −電圧 × 時間（ms）÷ 50 で、単位は mWb。40 cm² が 1 mWb に対応し、符号は磁場の向きで決まる。初めの高さで幅を求め、新しい幅で高さを求めよう。",
      axes:[axis("重なる幅",20,10,i=>width(i)+" cm"),axis("重なる高さ",32,16,j=>height(j)+" cm")],
      draw([i,j],t){
        const x=width(i),y=height(j),u=X(x),w=Y(y),a=X(x0),b=Y(y0),z=2*t;
        const px=a+(u-a)*min(1,z),py=b+(w-b)*max(0,z-1);
        R(X(0),10,202,Y(0)-10,"#102941",steel,2);
        R(X(0),w,u-X(0),Y(0)-w,"#224644","none",0);
        for(let h=4;h<38;h+=6)for(let k=4;k<38;k+=6){
          const p=X(h),q=Y(k);
          C(p,q,6,"none","#64809a",1.2);
          if(pol>0)C(p,q,1.6,dim);
          else{L(p-3,q-3,p+3,q+3,dim,1.5);L(p-3,q+3,p+3,q-3,dim,1.5);}
        }
        L(X(0),10,X(0),Y(0),dim);L(X(0),Y(0),237,Y(0),dim);
        stops(X(0),Y(0),X(38),Y(0),38,5,5);
        stops(X(0),Y(0),X(0),Y(38),38,5,-5);
        for(const n of [10,20,30]){W(X(n),228,n,ink,16);W(15,Y(n),n,ink,16);}
        W(220,228,"cm",dim,16);
        L(35,b,a,b,ink,2,true);L(a,b,a,212,ink,2,true);C(a,b,4,ink);
        // Dashed opening, copper end position and moving inspection spot.
        for(const off of [-2,2])P([[33,w+off],[u-off,w+off],[u-off,214]],gold,1.8);
        A(a,b,u,b,blue,3.3);A(u,b,u,w,mint,3.3);C(px,py,4,ink,bg);
        W(300,21,field,ink,18);W(409,21,"N = 50",dim,18);
        card(252,41,215,128);
        const Yv=d=>104-30*d/peak;
        for(const k of [0,1]){
          const x=265+94*k,col=k?mint:blue,level=Yv(v[k]);
          R(x,min(level,104),94,abs(level-104),k?"#24534e":"#233e63","none",0);
          L(x,level,x+94,level,col,3);
          W(x+47,57,pm(v[k])+" V",col,18);
          W(x+47,153,dt+" ms",col,17);
        }
        L(261,104,457,104,dim,1.6);L(359,73,359,135,dim,1.5,true);
        C(265+94*z,Yv(v[z<1?0:1]),4,ink,bg);
        W(358,190,xy(x0,y0)+" →",dim,17);W(358,218,xy(x,y),gold,21);
      },
      grips:()=>[pad(0,1,stage,gold)],
      live:([i,j])=>field+"    "+xy(x0,y0)+" → "+xy(width(i),y0)+" → "+xy(width(i),height(j)),
      judge([i,j]){
        const u=line1(i),w=line2(i,j),first=abs(u-change[0])<=y0/80+1e-8;
        const ok=first&&abs(w-change[1])<=width(i)/80+1e-8;
        const msg=ok?"どちらの区間も目盛りの精度で一致した。次の区間で 1 cm 進むごとに通過する面積は、新しい幅で決まる。":
          !first&&u*change[0]<=0?"まず初めの区間を見よう。電圧が正なら磁束は減る。磁場が紙面の奥向きなら、面積が増すほど磁束は負の側へ進む。":
          !first?"最初に通過する面積が合わない。初めの高さに横の変位を掛けて磁束変化に換算し、最初のパルスと比べよう。":
          w*change[1]<=0?"最初の区間は合った。次の電圧は逆符号だから、重なりの面積も逆の変化をするはずだよ。":
          "曲がるときには幅が変わっている。次に通過する面積は、新しい幅に縦の変位を掛けて求めよう。";
        return {ok,note:msg+"  ΔΦ = "+pm(u,3)+" / "+pm(w,3)+" mWb"};
      }
    };
  });

  register("lenz","中心を越えると逆転する","N極とS極で0以外の振れを1回ずつ測る。各動作を同形の20巻きと50巻きのコイルに割り当て、同じ向きに直列接続。磁石が同じ距離にある瞬間を比べよう。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]&&b.ys[0]&&(a.i<3)!==(b.i<3));
    if(!r)return {need:"両極で1回ずつ、どちらも近づけるか遠ざけて磁石を動かそう。"};
    const [a,b]=r.map(s=>s.ys[0]),ratio=i=>(i-20)/20,emf=i=>20*a+50*b*ratio(i);
    return {
      keys:r.map(s=>s.k),
      ask:"摩擦輪を直径に沿って動かし2本目の速さと向きを変える。右端で記録どおり、左端で逆向き。合計を元の速さの1巻きあたりの電圧の大きさの正の10倍にしよう。",
      hint:"1組目は振れの符号×20。2組目はもう1つの符号×50に輪の符号付き速度比をかける。中心では止まり、越えると逆転する。",
      axes:[axis("2本目の符号付き速度比",40,20,i=>pm(ratio(i)))],
      draw([i],t){
        const x=43+i*4.25;
        C(128,112,91,bg,dim,3);
        for(let j=0;j<12;j++){
          const u=j*PI/6+t*PI/3;
          L(...turn(128,112,20,u),...turn(128,112,80,u),steel,3);
        }
        P(arc(128,112,73,-2.3,-.85),mint,3);A(...turn(128,112,73,-.95),...turn(128,112,73,-.78),mint,3);
        L(43,112,213,112,ink,2);stops(43,112,213,112,40,5,10);
        post(128,112,ink,5);R(x-9,85,18,54,steel,gold,8);
        W(24,112,"−",blue,19);W(231,112,"+",red,19);
        W(128,219,"× "+pm(ratio(i)),gold,18);
        for(const [k,s]of r.entries()){
          const h=k?166:71,v=(s.i%3===0?1:-1)*(k?ratio(i):1),isN=s.i<3;
          R(270,h-15,76,30,isN?blue:red,ink,2);
          R(308,h-15,38,30,isN?red:blue,"none",1);W(327,h,isN?"N":"S",bg,17);
          for(let j=0;j<(k?10:4);j++)L(395+5*j,h-21,389+5*j,h+21,gold,3);
          W(417,h-32,k?"50":"20",gold,17);W(304,h-32,"#"+s.n,ink,16);
          if(v)A(308-30*v,h+27,308+30*v,h+27,mint,3);
          else post(308,h+27,dim,3);
        }
      },
      grips:()=>[rail(0,line(40,43,112,213,112),gold)],
      live:([i])=>"20 × ("+pm(a)+")    50 × ("+pm(b)+") × ("+pm(ratio(i))+")",
      judge([i]){
        const e=emf(i),ok=abs(e-10)<1e-8;
        const msg=ok?"振れの符号、巻き数、磁石の速さが直列の電圧を決める。":
          a*b*ratio(i)>=0?"2つはまだ打ち消し合わない。2本目の動きと測った振れの符号を組み合わせよう。":"打ち消す向きになった。巻き数と速度比を見直そう。";
        return {ok,note:msg+"  ε / |ε₁| = "+pm(e)};
      }
    };
  });

  register("ac-generator","同じ瞬間に矢印を打ち消す","周波数もピーク値も違う2組を測る。小さいピークは大きい方の25%から80%の範囲。反時計回りの矢印で表し、縦の成分が瞬時電圧になる。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]&&min(a.ys[1],b.ys[1])<=.8*max(a.ys[1],b.ys[1])&&4*min(a.ys[1],b.ys[1])>=max(a.ys[1],b.ys[1]));
    if(!r)return {need:"回転数を変え、ピーク値も変えよう。小さい方が大きい方の25%から80%の組を探そう。"};
    r.sort((a,b)=>a.ys[1]-b.ys[1]);
    const [[f,u],[g,v]]=r.map(s=>s.ys);
    const gain=j=>(5+j)/20,angle=i=>i*PI/12;
    const dial=(i,j)=>turn(122,121,100*gain(j),-angle(i)),active=grid(23,15,dial);
    return {
      keys:r.map(s=>s.k),
      ask:"青は右向きからスタート。左の金の矢印の初期角度と長さを動かし、右で125 ms後の合成矢印が最短になるようにする。1目盛15°、1段5%。",
      hint:"8分の1秒で、各矢印は周波数の数値を8で割った回数だけ回る。その瞬間に向きを逆にし、大きいピークを小さい方の長さに近づけよう。",
      axes:[axis("金の初期角度",23,1,i=>15*i+"°"),axis("金の振幅比",15,15,j=>5*(j+5)+" %")],
      draw([i,j],t){
        const a=-f*PI*t/4,b=-g*PI*t/4-angle(i),p=gain(j),q=u/v;
        for(let d=25;d<=100;d+=5)C(122,121,d,"none",d%25?steel:dim,1);
        for(let h=0;h<24;h++)L(...turn(122,121,23,-angle(h)),...turn(122,121,104,-angle(h)),h%6?steel:dim,1);
        A(122,121,122+100*q,121,blue,3);
        A(122,121,...dial(i,j),gold,4);post(122,121,ink);
        C(356,115,76,bg,dim,2);
        L(274,115,438,115,steel,1.5);L(356,39,356,191,steel,1.5);
        const mag=72/max(1,hypot(q*cos(a)+p*cos(b),q*sin(a)+p*sin(b)));
        const a1=turn(356,115,mag*q,a),b1=turn(356,115,mag*p,b);
        A(356,115,...a1,blue,4);A(356,115,...b1,gold,4);
        const total=turn(a1[0],a1[1],mag*p,b);
        L(...a1,...total,gold,1.5,true);L(...b1,...total,blue,1.5,true);
        L(356,115,...total,mint,3);post(356,115,ink,4);
        W(355,21,num(125*t,1)+" ms",ink,18);
        W(305,216,f+" Hz",blue,17);W(405,216,g+" Hz",gold,17);
      },
      grips:()=>[pad(0,1,active,gold)],
      live:([i,j])=>"θ₀ = "+15*i+"°   "+f+" Hz · "+u+" V    "+g+" Hz · "+num(v*gain(j),3)+" V",
      judge([i,j]){
        const degrees=(15*i+45*(g-f)+720)%360,q=v*gain(j);
        const ok=degrees===180&&abs(u/v-gain(j))<=.025001;
        const msg=ok?"この瞬間に最もよく打ち消し合う。周波数が違うので次の瞬間にはまたずれる。":
          degrees!==180?"右の矢印が逆向きではない。8分の1秒で余分に回る角度を考えよう。":"向きは合った。減衰後のピーク値で長さを比べよう。";
        return {ok,note:msg+"  Δθ = "+degrees+"°   "+num(u)+" / "+num(q)+" V"};
      }
    };
  });

  register("transformer","一次側を直列にしたときの分圧","一次電流が異なり比が4倍以内の理想変圧器を2台測る。二次側の6 Ω負荷はそれぞれに残し、一次側を直列にして交流12 Vを加える。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]&&max(a.ys[0],b.ys[0])<=4.001*min(a.ys[0],b.ys[0]));
    if(!r)return {need:"電流が異なる2回を選ぶ。小さい方が大きい方の25%から80%の組を探そう。"};
    const [a,b]=r.map(s=>s.ys[0]),scale=max(a,b);
    const x=i=>86+5.2*i,y=j=>191-4.1*j,I=j=>j*scale/36;

    const f=b/(a+b);
    return {
      keys:r.map(s=>s.k),
      ask:"白い点を動かす。右ほど青に分ける電圧が増え、上ほど共通電流が増える。2本の線に最も近い目盛を選ぼう。電圧は1目盛0.2 V。",
      hint:"各一次側に電圧が半分だけかかれば、電流も単独で測ったときの半分になる。直列では流れる電流が同じなので交点が答えだ。",
      axes:[axis("青の一次電圧",60,0,i=>num(i/5)+" V"),axis("共通の実効電流",36,0,j=>num(I(j),5)+" A")],
      draw([i,j],t){
        for(let k=0;k<=60;k+=5)L(x(k),43,x(k),191,steel,1);
        for(let k=0;k<=36;k+=3)L(86,y(k),398,y(k),steel,1);
        const u=x(i),v=y(j);
        L(86,191,398,y(36*a/scale),blue,3.5);L(86,y(36*b/scale),398,191,gold,3.5);
        L(u,191,u,191+(v-191)*t,ink,2,true);L(86,v,398,v,ink,1.5,true);
        C(u,y(36*a*i/(60*scale)),4,blue);C(u,y(36*b*(60-i)/(60*scale)),4,gold);
        stops(86,199,398,199,60,5,7);L(86,198,u,198,blue,4);L(u,198,398,198,gold,4);
        W(106,20,"#"+r[0].n+"  "+a+" A",blue,18);W(376,20,"#"+r[1].n+"  "+b+" A",gold,18);
        W(141,221,num(i/5)+" V",blue,17);W(349,221,num(12-i/5)+" V",gold,17);
        W(41,65,"I",ink,19);W(41,90,"A",dim,16);
      },
      grips:([i,j])=>[handle([0,1],x(i),y(j),(a,p,f)=>[snap(i+(p[0]-f[0])/5.2,60),snap(j-(p[1]-f[1])/4.1,36)],ink)],
      live:([i,j])=>"U₁ "+num(i/5)+" V    U₂ "+num(12-i/5)+" V    I "+num(I(j),5)+" A",
      judge([i,j]){
        const q=abs(i-60*f)<=.50001,ok=q&&abs(j-36*a*f/scale)<=.50001;
        const msg=ok?"直列の一次電流は同じでも、単独のとき電流が小さかった方に大きい電圧がかかる。":
          !q?"まず左右に動かし、2本の線が同じ電流を示す位置を探そう。":"分圧は交点に近い。白い点の高さが表す電流も合わせよう。";
        return {ok,note:msg+"   I₁ / I₂ = "+num(a*i/60,5)+" / "+num(b*(1-i/60),5)+" A"};
      }
    };
  });

  register("mass-spec","磁場を2つつないで曲げる","同じイオンを15 kV/m以上の異なる選別電場で撮影する。速い方を90°ずつ曲げる2つの磁場に通す。途中で速さは変わらない。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.x,b.x)>=15);
    if(!r)return {need:"15 kV/m以上の異なる選別電場を2つ使おう。"};
    r.sort((a,b)=>b.x-a.x);
    const [a,b]=r,k=a.x/b.x,rad=i=>7.5+i/2,d=i=>7.6*rad(i);
    const joint=(i,j)=>[48+d(i),22+max(d(i),d(j))],exit=(i,j)=>[48+d(i)+d(j),22+max(0,d(i)-d(j))];
    const label=i=>num(rad(i))+" cm";
    return {
      keys:[a.k,b.k],
      ask:"青の領域は0.2 T。金の磁場は速い方と遅い方の速度比だけ強める。中央で入口の半径、右端で出口の半径を合わせよう。半径1目盛0.5 cm。",
      hint:"写真は半周の直径を示す。半径は速さに比例し磁場に反比例する。速い束を強い磁場に通すと、遅い束を元の磁場に通した半径になる。",
      axes:[axis("入口の半径",31,18,label),axis("出口の半径",31,23,label)],
      draw([i,j],t){
        const p=d(i),q=d(j),[x,y]=joint(i,j),[h,u]=exit(i,j),entry=y-p;
        const curveA=arc(x,entry,p,PI,PI/2),curveB=arc(x,u,q,PI/2,0);
        for(const [pts,c,r0,side,col]of [[curveA,entry,p,-1,blue],[curveB,u,q,1,gold]]){
          P([...pts,[x,c]],col,1,side===1?"#4c371e":"#143451",true);
          for(let a=22;a<r0-13;a+=31)for(let b=22;b<r0-13;b+=31){
            if(hypot(a,b)>r0-15)continue;
            const X=x+a*side,Y=c+b;
            L(X-4,Y-4,X+4,Y+4,col,1.7);L(X-4,Y+4,X+4,Y-4,col,1.7);
          }
          P(pts,steel,16);P(pts,col,3);
        }
        L(48,entry,x,entry,blue,1.6,true);L(x,u,h,u,gold,1.6,true);
        L(x,min(u,entry),x,y,dim,1.8,true);post(x,entry,blue,4);post(x,u,gold,4);
        A(48,max(12,entry-26),48,entry+13,blue,3);A(h,u+22,h,max(12,u-12),gold,3);
        const dist=(p+q)*t;
        C(...(dist<p?turn(x,entry,p,PI-PI/2*dist/p):turn(x,u,q,PI/2*(1-(dist-p)/q))),4,ink);
        W(115,220,"B₁ = 0.2 T · "+label(i),blue,17);
        W(347,220,"B₂ / B₁ = "+num(k,3)+" · "+label(j),gold,17);
      },
      grips:([i,j])=>[
        handle([0],...joint(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/3.8,31),j],blue),
        rail(1,list(31,n=>exit(i,n)),gold)],
      live:([i,j])=>"r₁ "+label(i)+"    r₂ "+label(j)+"    B₂ "+num(.2*k,4)+" T",
      judge([i,j]){
        const p=abs(2*rad(i)-a.ys[0])<=.50001,q=abs(2*rad(j)-b.ys[0])<=.50001;
        const msg=p&&q?"接線がつながった。速さは同じでも、第2領域の強い磁場で半径が小さくなる。":
          !p?"青の領域を確認しよう。入口から衝突点までの距離は半径でなく直径だ。":"金の領域を見よう。磁場を強めた倍率で、速さが大きい分がちょうど相殺される。";
        return {ok:p&&q,note:msg+"  2r = "+num(2*rad(i))+" / "+num(2*rad(j))+" cm"};
      }
    };
  });

  register("ampere-force","磁力の台を傾けない","0以外の異なる力を2つ測り、1 mの台の両端に紙面の手前向きに加える。右向き0.5 Tの中に3 A、40 cmの補償線を置く。台の重さは別に支える。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]>0&&b.ys[0]>0&&a.ys[0]!==b.ys[0]);
    if(!r)return {need:"両方とも磁力があり値が異なる2回を測ろう。角度を180°から引くだけでは値が同じになる。"};
    const [a,b]=r.map(s=>s.ys[0]),pivot=b/(a+b),x=i=>104+6.8*i;
    const dir=j=>PI*j/36,force=j=>.6*sin(dir(j)),loss=j=>abs(a+b+force(j));
    const best=min(...list(71,loss));
    const endpoint=(i,j)=>turn(x(i),122,69,dir(j));
    return {
      keys:r.map(s=>s.k),
      ask:"金の台を滑らせて補償力の作用点を移し、線端を回そう。電流は矢印の向き。手前向きの合力を打ち消し、台を合力の位置に最も近づける。",
      hint:"金の台は均一な導線の中点。両端の力と台までの距離の積を等しくする。補償線の電流が右上か左上なら力は奥向き、最大0.6 N。",
      axes:[axis("左端からの距離",40,20,i=>num(2.5*i)+" cm"),axis("時計回りの電流角",71,18,j=>5*j+"°")],
      draw([i,j],t){
        const h=x(i),p=endpoint(i,j),q=endpoint(i,j+36);
        A(181,24,300,24,dim,3);W(162,24,"B",ink,17);
        R(104,106,272,32,steel,dim,2);
        stops(104,140,376,140,40,4,8);
        for(const [k,u]of [104,376].entries()){
          const s=r[k].ys[0],v=k?426:54;
          L(v,121,u,121,blue,2,true);post(v,121,blue,7+25*s);
          W(v,24,num(s,5)+" N",blue,15);
        }
        P(arc(h,122,69,0,2*PI,72),dim,1.6);
        for(let m=0;m<72;m+=3)L(...endpoint(i,m),...turn(h,122,m%9?65:61,dir(m)),dim,1.8);
        L(...q,...p,bg,9);A(...q,...p,mint,4);
        C(q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t,3,ink);
        R(h-11,111,22,22,bg,gold,3);
        W(120,217,num(i*2.5)+" cm",gold,17);W(320,217,5*j+"°",mint,18);
      },
      grips:([i])=>[rail(0,line(40,104,122,376,122),gold),rail(1,list(71,j=>endpoint(i,j)))],
      live:([i,j])=>"F₃ = "+pm(force(j),4)+" N    τ₁ = "+num(a*i/40,4)+" N·m    τ₂ = "+num(b*(1-i/40),4)+" N·m",
      judge([i,j]){
        const place=abs(i-pivot*40)<=.50001;
        const balance=loss(j)<=best+1e-10;
        const msg=place&&balance?"合力と回転のずれが最も小さい。同じ投影になる別の角度でもよい。":
          !place?"両端の金台まわりのモーメントが違う。近い方の腕は短くなる。":
          force(j)>=0?"補償力は紙面の奥向き。電流を磁場の向きより上に回そう。":"作用位置は合った。磁場に垂直な導線の投影長を調節しよう。";
        return {ok:place&&balance,note:msg+"  ΣF = "+pm(a+b+force(j),4)+" N"};
      }
    };
  });

  register("motional-emf","2本の棒で同電位の接点を探す","絶対値の違う0でない電圧を2つ測る。各棒は運動と磁場を保つ。電圧の小さい棒の上端と大きい棒のブラシを高抵抗計で比べる。起電力は棒だけに生じるとする。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]&&b.ys[0]&&abs(a.ys[0])!==abs(b.ys[0]));
    if(!r)return {need:"どちらも棒を動かす。速さか磁場を変え、電圧の絶対値が違う組を選ぼう。"};
    r.sort((a,b)=>abs(a.ys[0])-abs(b.ys[0]));
    const [a,b]=r.map(s=>s.ys[0]),ports=[[218,196],[319,196],[319,44]];
    const error=(i,j)=>b*(j/40-(i===2?1:0))-a;
    return {
      keys:r.map(s=>s.k),
      ask:"金の線を右の棒の上端か下端の穴につなぎ、右側のブラシを動かして両端子を同電位にしよう。記録は上端から下端を引いた値。ブラシは下端から測る。",
      hint:"記録の符号が逆なら右の棒はどちらの端から電位差を測る？ 一様な磁場では棒の1 cmあたりの電圧は一定。",
      axes:[choice("右棒の基準端",["未接続","下端につなぐ","上端につなぐ"]),axis("下端からのブラシ位置",40,0,j=>num(j*1.25)+" cm")],
      draw([i,j],t){
        const h=196-3.8*j,[x,y]=ports[i];
        for(const [k,s]of r.entries()){
          const u=k?356:87,col=k?blue:gold;
          R(u-8,44,16,152,steel,col,3);
          A(u-sign(s.x)*26,22,u+sign(s.x)*26,22,col,2.5);
          W(u,220,pm(s.ys[0])+" V",col,18);
          for(let n=0;n<4;n++){
            const q=k?284:45,z=69+n*31;
            C(q,z,9,bg,dim,1.6);
            if(s.z<0)C(q,z,3,dim);
            else {L(q-5,z-5,q+5,z+5,dim,2);L(q-5,z+5,q+5,z-5,dim,2);}
          }
        }
        P([[87,44],[87,61],[176,61]],mint,2.5);
        C(209,61,32,bg,dim,2);W(209,61,"ΔV",ink,17);
        P([[241,61],[251,61],[251,14],[427,14],[427,h],[373,h]],mint,2.5);
        L(356,h,401,h,mint,6);stops(367,196,367,44,40,4,8);
        for(const z of [44,196]){L(319,z,356,z,gold,2.5);post(319,z,gold,7);}
        P([[87,196],[153,196],[153,152],[x-16,152],[x-16,y],[x,y]],gold,3.2);
        C(153+(x-169)*t,152,4,gold);
        W(199,118,i?num(j*1.25)+" cm":"?",ink,18);
      },
      grips:([i])=>[
        handle([0],...ports[i],(a,[x,y])=>[max(0,ports.findIndex(([u,v])=>hypot(u-x,v-y)<32)),a[1]],gold),
        rail(1,line(40,396,196,396,44))],
      live:([i,j])=>i?"V₁ = "+pm(a)+" V    V₂ = "+pm(a+error(i,j),4)+" V":"基準線がつながらず、共通の電位基準がない。",
      judge([i,j]){
        if(!i)return {ok:false,note:"基準線が浮いている。2本の棒に共通のゼロ電位を作ろう。"};
        const d=error(i,j),ok=abs(d)<1e-8;
        const msg=ok?"ブラシと左棒上端は同電位。全体の電圧比が必要な長さの比を決める。":
          (i===2)!==(a*b<0)?"今の基準端では電圧の向きが逆なので、ブラシを動かしても一致しない。":"極性は合った。金の接点からブラシまでが棒全体のどれだけかを確認しよう。";
        return {ok,note:msg+"  ΔV = "+pm(d,4)+" V"};
      }
    };
  });

  register("rail-rods","回生モーターをどの棒につなぐ？","2秒後の間隔が3 mより広い場合と狭い場合を測る。どちらの棒も右へ等速で動く。磁力が一方にする正の仕事を理想モーターで回収しよう。",c=>{
    const r=pair(c.rows,(a,b)=>(a.ys[0]-3)*(b.ys[0]-3)<0);
    if(!r)return {need:"前の棒が速い場合と後ろの棒が速い場合を1回ずつ測ろう。"};
    const lane=k=>r[k].x<r[k].z?0:1;
    const energy=s=>2*min(s.x,s.z)*s.ys[1];
    const x=(k,i)=>57+229*k+128*i,y=j=>174-7.8*j;
    const station=k=>grid(1,16,(i,j)=>[x(k,i),y(j)]);
    const name=i=>i?"右の前方の棒":"左の後方の棒",label=j=>num(j/4)+" J";
    const row=(k,a)=>name(a[2*k])+" · "+label(a[2*k+1]);
    return {
      keys:r.map(s=>s.k),
      ask:"各緑の回生機を右向きの力を受ける棒に載せ、棒に沿って上下して回収エネルギーを示す。1目盛0.25 J。図の間隔は実寸比ではない。",
      hint:"磁力は間隔の変化を妨げ、遅い棒を押し速い棒を引き止める。各棒の力の大きさは1 T × 1 m × 電流。それに各棒自身の2秒間の移動距離をかける。",
      axes:[choice("1台目の取り付け位置",[name(0),name(1)]),axis("1台目の回収量",16,0,label),choice("2台目の取り付け位置",[name(0),name(1)],1),axis("2台目の回収量",16,0,label)],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const h=x(k,0),u=x(k,a[k*2]),v=y(a[k*2+1]);
          L(h-23,45,h+151,45,dim,5);L(h-23,179,h+151,179,dim,5);
          for(const [m,speed]of [s.x,s.z].entries()){
            const q=x(k,m);
            A(q-20,24,q-20+12*speed,24,m?gold:blue,3);
            R(q-9,38,18,149,steel,m?gold:blue,3);
            stops(q+14,174,q+14,49.2,16,4,7);
            W(q,211,speed+" m/s",m?gold:blue,15);
          }
          R(u-7,174-(174-v)*t,14,(174-v)*t,mint,"none",1);R(u-16,v-10,32,20,bg,mint,4);
          W(h+64,79,"#"+s.n,ink,16);W(h+64,113,s.ys[1]+" A",ink,17);
          W(h+64,147,label(a[k*2+1]),mint,17);
        }
        L(235,12,235,225,steel,2,true);
      },
      grips:()=>[pad(0,1,station(0)),pad(2,3,station(1))],
      live:a=>row(0,a)+"   /   "+row(1,a),
      judge(a){
        const k=r.findIndex((s,k)=>a[k*2]!==lane(k)||abs(a[k*2+1]/4-energy(s))>.001),ok=k<0,h=ok?0:k;
        const msg=ok?"回生できたのはどちらも遅い棒だ。速い棒にはもっと大きい仕事が必要で、差は抵抗で熱になる。":
          a[2*k]!==lane(k)?"磁力で減速する側につながっている。磁力は間隔を縮める向きか広げる向きか考えよう。":"取り付け位置は正しい。回収する仕事にはその棒自身の移動距離を使おう。";
        return {ok,note:msg+"  #"+r[h].n+" · "+label(a[2*h+1])};
      }
    };
  });

  register("coil-torque","ベルトで2軸のトルクを打ち消す","0でない正味のトルクを2つ測り、各コイルを測った角度に置く。滑らない軽いベルトでつなぎ、放した瞬間にできるだけつり合わせよう。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==0&&b.ys[0]!==0);
    if(!r)return {need:"どちらも回転を起こす0以外の正味トルクが必要。正でも負でもよい。"};
    r.sort((a,b)=>abs(a.ys[0])-abs(b.ys[0]));
    const [a,b]=r.map(s=>s.ys[0]),radius=i=>5.6*(i+3);
    const torque=([i,j,k])=>a+(k?-1:1)*b*(i+3)/(j+3);
    let best=Infinity;
    for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)for(let k=0;k<2;k++)best=min(best,abs(torque([i,j,k])));
    const cx=[110,370],y=113;
    function contact([i,j,k],h){
      const side=k?-1:1,u=radius(i),v=side*radius(j),w=(u-v)/260;
      const z=h*sqrt(1-w*w);
      return [[110+u*w,y+u*z],[370+v*w,y+v*z]];
    }
    const cm=i=>i+3+" cm",belt=k=>k?"交差掛け":"平行掛け";
    return {
      keys:r.map(s=>s.k),
      ask:"半径方向にベルトの縁を動かして溝を選び、中央を押して掛け方を変える。左軸Aに換算した合計トルクを0に近づけよう。",
      hint:"平行掛けは同方向、交差掛けは逆方向に回る。A軸換算ではBのトルクに半径A÷半径Bをかけ、交差掛けなら符号を逆にする。",
      axes:[axis("左の半径",10,10,cm),axis("右の半径",10,0,cm),choice("ベルトの掛け方",[belt(0),belt(1)])],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const x=cx[k],col=k?gold:blue,z=radius(a[k]);
          C(x,y,75,bg,steel,2);
          for(let j=0;j<=10;j++)C(x,y,radius(j),"none",j===a[k]?col:steel,j===a[k]?3:1);
          const arcLine=arc(x,y,z-6,0,sign(s.ys[0])*PI*.75);
          P(arcLine,col,2);A(...arcLine[26],...arcLine[32],col,2);
          C(...arcLine[round(32*t)],3,ink);post(x,y,col,5);
          W(x,20,(k?"B ":"A ")+pm(s.ys[0],5)+" N·m",col,17);
          W(x,211,cm(a[k]),col,19);
        }
        for(const h of [-1,1])P(contact(a,h),ink,3);
        const q=a[2]?13:-13;
        L(214,191,266,204+q,mint,3);L(214,217,266,204-q,mint,3);
      },
      grips:a=>{
        const points=contact(a,-1);
        return [...cx.map((x,k)=>handle([k],...points[k],(state,p,f)=>{
          const [u,v]=points[k];
          state[k]=snap(hypot(u+p[0]-f[0]-x,v+p[1]-f[1]-y)/5.6-3,10);
          return state;
        },k?gold:blue)),handle([2],240,204,([i,j,k])=>[i,j,1-k],mint,{tap:true,name:"ベルトを交差・平行にする"})];
      },
      live:([i,j,k])=>"A "+cm(i)+"    B "+cm(j)+"    "+belt(k)+"    ΔθB / ΔθA = "+pm((k?-1:1)*(i+3)/(j+3),3),
      judge(a){
        const e=torque(a),ok=abs(e)<=best+1e-10;
        const msg=ok?"同じベルト移動量でも回転角は違う。換算トルクが最もよくつり合う比になった。":
          sign(r[0].ys[0])===sign((a[2]?-1:1)*b)?"この掛け方ではトルクが強め合う。まず同方向か逆方向かを考えよう。":
          sign(e)===sign(r[0].ys[0])?"左軸の効果がまだ大きい。半径比を変え、右軸の回転角を増やそう。":"換算した右軸のトルクが大きい。左に対する右の回転角を減らそう。";
        return {ok,note:msg+"  τ = "+pm(e,5)+" N·m"};
      }
    };
  });

  register("hall-effect","反転する成分だけを残す","同じ大きさで逆向きの0でない磁場を測る。2つの電圧記録を加算器に入れ、ホール信号を残して一定のゼロ点ずれを消そう。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===-b.x);
    if(!r)return {need:"同じ大きさの正負の磁場を1回ずつ測ろう。ゼロ磁場は除く。"};
    const resistors=[4,5,8,10,15,20,25,30,40,50];
    const spot=i=>[267+42*(i%5),121+75*Math.floor(i/5)];
    const voltage=(s,k)=>r[k].ys[0]*(s?-1:1),output=([i,j,k])=>(voltage(i,0)+voltage(j,1))*resistors[k]/100;
    const sw=["極性を保つ","極性を反転"];
    return {
      keys:r.map(s=>s.k),
      ask:"2つの接続片を押して反転するかを決め、緑の線を抵抗の穴へ引く。共通のずれを消し、加算後にR / 100 kΩをかけて+0.4 mVにしよう。",
      hint:"両方に同じずれがある。一方だけ反転してずれを消す。まず2つの値の差でどちらを反転すべきか決め、倍率を選ぼう。",
      axes:[choice("1つ目の極性",sw),choice("2つ目の極性",sw),axis("利得抵抗",9,7,i=>resistors[i]+" kΩ")],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,h=61+114*k;
          W(77,h-33,pm(s.ys[0])+" mV",col,17);
          W(73,h,pm(s.x)+" T",col,17);
          for(const u of [-1,1])L(121,h+u*14,179,h+(a[k]?-u:u)*14,u>0?dim:col,3);
          for(const u of [-1,1])post(121,h+u*14,u>0?dim:col,3);
          P([[181,h],[199,h],[199,118],[219,118]],col,2);
          W(150,h+34,a[k]?"−":"+",col,21);
        }
        C(219,118,17,bg,ink,2);W(219,118,"Σ",ink,18);
        W(353,26,"R = "+resistors[a[2]]+" kΩ",mint,19);
        for(const [i,z]of resistors.entries()){
          const [x,y]=spot(i);post(x,y,dim,6);W(x,y-26,z,ink,17);
        }
        const [x,y]=spot(a[2]);
        P([[219,100],[219,56],[x-20,56],[x-20,y],[x,y]],mint,3);
        C(219+(x-239)*t,56,4,mint);
      },
      grips:([i,j,k])=>[handle([0],150,61,()=>[1-i,j,k],blue,{tap:true,name:"1つ目を反転"}),
        handle([1],150,175,()=>[i,1-j,k],gold,{tap:true,name:"2つ目を反転"}),
        rail(2,resistors.map((_,n)=>spot(n)))],
      live:([i,j,k])=>"("+pm(voltage(i,0))+" mV "+pm(voltage(j,1))+" mV) × "+num(resistors[k]/100),
      judge([i,j,k]){
        const v=output([i,j,k]),ok=i!==j&&abs(v-.4)<1e-8;
        const msg=ok?"差を取るとゼロ点ずれが消え、反転するホール信号は2倍になった。":
          i===j?"共通のずれが2回分入っており、倍率では消せない。":
          v<0?"ずれは消えたが信号が逆向きだ。2つの接続片の符号を確認しよう。":"ずれは消え、向きも正しい。電圧差に合わせて利得を選ぼう。";
        return {ok,note:msg+"  U = "+pm(v,4)+" mV"};
      }
    };
  });

  register("current-balance","2つの磁力で持ち上げる","支持力が残り、2つの値の和が0.294 N未満の記録を取る。独立した導線で上向きの力をそれぞれ再現し、同じ30 gの磁石に同時に作用させる。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])>0&&a.ys[0]+b.ys[0]<.294);
    if(!r)return {need:"秤の読みが両方とも正で、和が元の重さ0.294 N未満になるように、浮く直前より少し小さい電流を試そう。"};
    const magnets=r.map(s=>.294-s.ys[0]),weights=[.5,1,2,4,8,16];
    const mass=a=>a.reduce((u,n,i)=>u+n*weights[i],0),force=a=>.294+.0098*mass(a)-magnets[0]-magnets[1];
    const X=i=>61+71*i,Y=(i,a)=>a[i]?117-(force(a)<=1e-9?11:0):44;
    const modes=["棚に戻す","秤に載せる"];
    return {
      keys:r.map(s=>s.k),
      ask:"おもりを押し、棚と磁石の間で移す。秤の支持力を正に保つ最小の追加質量にしよう。g = 9.8 m/s²とする。",
      hint:"各導線による上向きの磁力は元の0.294 Nからその回の秤の読みを引いた値。全体の重力が磁力の和を少し上回ればよい。",
      axes:weights.map(w=>choice(w+" g",modes,1)),
      draw(a,t){
        const h=force(a)<=1e-9?11:0;
        L(26,59,450,59,dim,3,true);R(33,132-h,412,25,steel,ink,6);
        R(33,157-h,206,12,red,"none",1);R(239,157-h,206,12,blue,"none",1);
        R(27,169,425,8,dim,ink,2);
        for(const [i,w]of weights.entries()){
          const x=X(i),y=Y(i,a),col=a[i]?gold:dim;
          R(x-21,y-12,42,26,steel,col,4);R(x-11,y-19,22,8,col,"none",2);
          W(x,y-30,w+" g",col,16);
        }
        for(const [i,v]of magnets.entries()){
          const x=108+i*262,col=i?blue:gold;
          A(x,160-h,x,160-h-70*v*t,col,3);post(x,205,col,8);
          W(x+(i?-57:57),205,r[i].x+" A",col,16);
        }
        W(239,146-h,"+"+mass(a)+" g",ink,17);
      },
      grips:a=>a.map((n,i)=>handle([i],X(i),Y(i,a),state=>{state[i]=1-n;return state;},n?gold:dim,{tap:true,name:weights[i]+" g"})),
      live:a=>"Δm = "+mass(a)+" g    N = "+num(max(0,force(a))*1000,2)+" mN",
      judge(a){
        const f=force(a),ok=f>1e-9&&f<=.004900001;
        const msg=ok?"支持力が残る最も軽い組み合わせだ。あと0.5 g減らせば秤は押し上げられなくなる。":
          f<=1e-9?"2つの磁力が全体の重力以上だ。秤は磁石を引き下げないので表示は0になる。":"さらに軽くできる。おもりを入れ替えよう。0.5 gの重さは4.9 mNだ。";
        return {ok,note:msg+"  N = "+num(max(0,f)*1000,2)+" mN"};
      }
    };
  });

  register("eddy-current","2回制動した後の高さ","異なる2枚の制動板を、それぞれ初速4 m/sで測る。次は4 m/sから各0.25秒ずつ続けて制動し、摩擦のない円弧の坂を上る。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"減衰係数を変え、もう一度0.25秒後の発熱の速さを測ろう。"};
    const ratios=r.map(s=>sqrt(s.ys[0]/s.x)/4),v=4*ratios[0]*ratios[1];
    const angle=i=>i*PI/90,height=i=>.75*(1-cos(angle(i))),E=i=>v*v/2-9.8*height(i);
    const spot=i=>turn(235,28,178,PI/2-angle(i));
    return {
      keys:r.map(s=>s.k),
      ask:"ゲートを円弧に沿って動かし、台車の最高到達点に最も近い目盛に置く。半径75 cm、1目盛2°、g = 9.8 m/s²。",
      hint:"各電力を減衰係数で割り平方根を取ると速さ。各速さを4で割った残存比を掛け合わせ、最後の速さからv² = 2ghで高さを求めよう。",
      axes:[axis("ゲートの高さ",40,0,i=>num(height(i)*100,1)+" cm")],
      draw([i],t){
        const [x,y]=spot(i);
        P(arc(235,28,178,PI/2,PI/18,60),steel,9);
        for(let n=0;n<=40;n++){
          const h=PI/2-angle(n);
          L(...turn(235,28,182,h),...turn(235,28,n%5?186:193,h),dim,1.8);
        }
        L(18,206,235,206,steel,8);
        for(const [k,s]of r.entries()){
          const x=34+96*k,col=k?gold:blue;
          R(x,173,83,28,steel,col,4);
          for(let n=0;n<5;n++)L(x+10+n*15,180,x+10+n*15,195,col,4);
          W(x+41,146,s.ys[0]+" W",col,16);
          W(x+41,118,s.x+" kg/s",col,16);
        }
        A(38,62,181,62,ink,3);W(111,36,"4 m/s",ink,19);
        L(235,28,x,y,dim,1.5,true);post(235,28,dim,5);
        L(235,206,447,206,dim,1.5,true);L(x,y,446,y,mint,2,true);
        L(446,y,446,206,mint,3);
        L(...turn(235,28,160,PI/2-angle(i)),...turn(235,28,191,PI/2-angle(i)),mint,5);
        C(...spot(i*t),6,ink,bg);
        W(338,27,num(height(i)*100,1)+" cm",mint,19);
      },
      grips:()=>[rail(0,list(40,spot))],
      live:([i])=>"θ = "+2*i+"°    h = "+num(height(i)*100,2)+" cm    mgh = "+num(.45*9.8*height(i),3)+" J",
      judge([i]){
        const ok=abs(E(i))<=min(abs(E(max(0,i-1))),abs(E(min(40,i+1))))+1e-9;
        const msg=ok?"2つの残存比を掛け合わせた後の運動エネルギーが、この高さに相当する。":
          E(i)>0?"ゲートが低く運動エネルギーが残る。瞬間のWは全区間のJではない。":"ゲートが高く台車は手前で戻る。2段目に入る時点ですでに初速より遅い。";
        return {ok,note:msg+"  ΔE = "+pm(.45*E(i),3)+" J"};
      }
    };
  });

  register("em-polarization","2つの電力から回転する場を描く","0以外の異なる受信電力を2つ測る。1つ目の振幅をX軸、2つ目をY軸に送り、片方を4分の1周期遅らせる。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])>0);
    if(!r)return {need:"受信方向を変え、どちらも信号が0でない記録を取ろう。"};
    const amp=r.map(s=>sqrt(s.ys[0]/100));
    const label=i=>5*(i+1)+" %",pts=grid(19,19,(i,j)=>[135+5*(i+1),120-5*(j+1)]);
    return {
      keys:r.map(s=>s.k),
      ask:"右上の角を引いて両軸のピーク振幅を5%刻みで復元する。右の遅延線を押して切り替え、軌跡が一番右で上を向くようにしよう。",
      hint:"電力比は振幅比の2乗。Xが山の頂上でYがゼロから上昇しているなら、4分の1周期後に頂上を迎えるのはどちら？",
      axes:[axis("横の振幅",19,19,label),axis("縦の振幅",19,19,label),choice("遅れてピークに達する軸",["X","Y"])],
      draw([i,j,k],t){
        const a=(i+1)*5,b=(j+1)*5,x=135,y=120,signY=k?-1:1;
        L(23,y,247,y,dim,2);L(x,13,x,227,dim,2);
        stops(x,y,235,y,20,5,9);stops(x,y,x,20,20,5,9);
        R(x-a,y-b,a*2,b*2,"none",steel,2);
        const at=h=>[x+a*cos(h),y+signY*b*sin(h)];
        P(curve(72,u=>at(2*PI*u)),mint,3);
        const [u,v]=at(t*2*PI);
        L(x,v,u,v,blue,1.8,true);L(u,y,u,v,gold,1.8,true);
        A(x,y,u,v,ink,2);C(u,v,4,mint);
        A(x+a,y-signY*12,x+a,y+signY*16,mint,3);
        for(const n of [0,1]){
          const h=n?161:62,col=n?gold:blue,s=r[n];
          W(360,h-31,(n?"Y · ":"X · ")+s.ys[0]+" %",col,18);
          L(281,h,451,h,col,3);post(281,h,col);post(451,h,col);
          if(k===n){R(309,h-18,108,36,bg,col,5);W(343,h,"T/4",col,18);}
        }
        W(364,212,label(i)+" / "+label(j),ink,17);
      },
      grips:([i,j,k])=>[pad(0,1,pts,mint),handle([2],391,k?161:62,()=>[i,j,1-k],gold,{tap:true,name:"遅延させる側を変更"})],
      live:([i,j,k])=>"X "+label(i)+"    Y "+label(j)+"   "+(k?"Y":"X")+" + T/4",
      judge([i,j,k]){
        const right=[i,j].every((n,h)=>abs((n+1)/20-amp[h])<=.025001);
        const ok=right&&k===1;
        const msg=ok?"2つの振幅が楕円の幅と高さを決め、遅れる軸が回転方向を決める。":
          !right?"枠を見直そう。振幅が半分なら受信電力は4分の1しかない。":"枠は合った。一番右での運動方向が逆だ。";
        return {ok,note:msg+"  Pₓ ≈ "+num((i+1)**2/4)+" %    Pᵧ ≈ "+num((j+1)**2/4)+" %"};
      }
    };
  });

  register("antenna-resonance","1本のアンテナで2局受信","長さの異なる2本を探す。それぞれ奇数倍に伸ばすと、300 cm以内に同じ長さがあるかな？ まず短いものと長いものを試そう。",c=>{
    const q=s=>5*round(1500/s.ys[0]),odd=i=>1+2*i;
    const nodes=s=>list(7,i=>q(s)*odd(i));
    const common=(a,b)=>nodes(a).find(x=>x<=300&&nodes(b).includes(x));
    const r=pair(c.rows,(a,b)=>q(a)!==q(b)&&common(a,b));
    if(!r)return {need:"300 cm以下で共通の奇数倍が必要だ。見つからなければ、長い方の全長を短い方のちょうど3倍にしよう。"};
    const [a,b]=r,required=common(a,b),heights=[61,179];
    const wheels=heights.map(y=>list(7,i=>turn(403,y,36,PI*1.25+i*PI/4)));
    const length=(i,k)=>odd(i)*q(r[k]),show=i=>"× "+odd(i);
    return {
      keys:r.map(s=>s.k),
      ask:"2つの節のダイヤルを回す。奇数倍をそれぞれ選び、開放端が同じ高さになる最短の共通長を求めよう。",
      hint:"7500をMHz単位の周波数で割り、最も近い5 cm目盛を取る。根元で電流が最大となり、最初の節から半波長ごとに次の節が現れる。",
      axes:[axis("1局目の奇数倍",7,7,show),axis("2局目の奇数倍",7,7,show)],
      draw(a,t){
        for(const [k,h]of heights.entries()){
          const s=r[k],col=k?gold:blue,g=length(a[k],k),z=min(300,g);
          L(30,h,330,h,steel,4);stops(30,h,330,h,60,5,7);
          P(curve(96,u=>[30+u*z,h-27*cos(PI*u*z/(2*q(s)))]),col,2.7);
          for(let j=0;j<8;j++){
            const x=length(j,k);
            if(x<=300)post(30+x,h,col,3);
            const [u,v]=wheels[k][j];C(u,v,4,steel,dim);
          }
          if(g>300)A(322,h,343,h,red,2.5);else L(30+g,h-27,30+g,h+27,col,2);
          C(30+z*t,h-27*cos(PI*z*t/(2*q(s))),4,ink);
          L(403,h,...wheels[k][a[k]],col,3);
          C(403,h,20,bg,dim);W(403,h,odd(a[k]),col,18);
          W(99,h-41,s.ys[0]+" MHz",col,16);W(267,h-41,g+" cm",col,17);
        }
        L(330,28,330,208,dim,1.6,true);W(261,219,"300 cm",dim,16);
      },
      grips:()=>[rail(0,wheels[0],blue),rail(1,wheels[1],gold)],
      live:([i,j])=>odd(i)+" × "+q(a)+" cm = "+length(i,0)+" cm     "+odd(j)+" × "+q(b)+" cm = "+length(j,1)+" cm",
      judge([i,j]){
        const u=length(i,0),v=length(j,1),ok=u===required&&v===required;
        const msg=ok?"同じ開放端が両方の電流の節だ。少なくとも一方はこの長い棒の基本周波数ではない。":
          u===v?"両方で共振するが、もっと短い共通の節がある。":"2本の節が一致していない。足せるのは半波長の整数倍だけだ。";
        return {ok,note:msg+"  L = "+u+" / "+v+" cm"};
      }
    };
  });

  register("compass-field","2つの偏角で交点を探す","異なる偏角を2つ測る。南北に30 m離れた2地点の指示灯を測った磁針の赤い端に向ける。偏角の小さい方が南の地点、大きい方が北の地点。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"別の外部磁場のカードに替え、赤い端の2つ目の方向を記録しよう。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r.map(s=>s.ys[0]*PI/180),f=x=>cos(x)/sin(x),E=30/(f(a)-f(b)),N=f(a)*E;
    const base=59,Y=39,pitch=5.8,position=(i,j)=>[base+pitch*j,Y+pitch*i],deg=(i,j,k)=>atan2(2*i,2*j-30*k)*180/PI;
    const m=i=>2*i+" m";
    return {
      keys:r.map(s=>s.k),
      ask:"図では右が北、下が東。反射板を動かして両方の光を受けよう。南の地点から各方向に最も近い2 m刻みの点を選ぶ。",
      hint:"どちらも右の北から時計回りに測る。90°を超えると光は南東向きになる。両方の短い線を延長してみよう。",
      axes:[axis("東への距離",32,29,m),axis("北への距離",46,1,m)],
      draw([i,j],t){
        for(let n=0;n<=46;n++)L(base+n*pitch,Y,base+n*pitch,Y+32*pitch,n%5?steel:dim,n%5?.7:1.4);
        for(let n=0;n<=32;n++)L(base,Y+n*pitch,base+46*pitch,Y+n*pitch,n%5?steel:dim,n%5?.7:1.4);
        const [x,y]=position(i,j);
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,u=base+15*pitch*k,angle=k?b:a;
          L(u,Y,x,y,col,1.8,true);
          const tip=turn(u,Y,39,angle);A(u,Y,...tip,col,3);post(u,Y,col,5);
          C(u+(x-u)*t,Y+(y-Y)*t,3.5,col);
          W(400,116+k*52,s.ys[0]+"°",col,18);
        }
        L(base,13,base+15*pitch,13,ink,1.7);L(base,8,base,18,ink,2);L(base+15*pitch,8,base+15*pitch,18,ink,2);
        W(190,14,"30 m",ink,16);
        A(374,32,428,32,ink,2.4);A(374,32,374,73,ink,2.4);
        W(447,32,"N",ink,18);W(374,89,"E",ink,17);
        W(27,31,"A",blue,17);W(400,139,"A",blue,16);W(400,191,"B",gold,16);
        R(x-12,y-12,24,24,bg,mint,3);
      },
      grips:([i,j])=>[handle([0,1],...position(i,j),(a,p,h)=>[snap(i+(p[1]-h[1])/pitch,32),snap(j+(p[0]-h[0])/pitch,46)])],
      live:([i,j])=>"A "+(!i&&!j?"—":num(deg(i,j,0),1)+"°")+"    B "+(!i&&j===15?"—":num(deg(i,j,1),1)+"°")+"    E "+m(i)+"    N "+m(j),
      judge([i,j]){
        const h=abs(2*i-E)<=1.00001,q=abs(2*j-N)<=1.00001,ok=h&&q;
        const msg=ok?"それぞれの偏角を異なる出発点から延ばして同じ反射板に届いた。":
          !h?"東への距離が違う。下が東で、2地点の東方向の座標は同じだ。":"東への距離は合っている。北の地点では南の地点から右に30 m移って角度を測ろう。";
        return {ok,note:msg+"  E "+m(i)+"   N "+m(j)};
      }
    };
  });

  register("electromagnet","2つのコイルで電力を節約","アンペアターンが同じで発熱の電力が違う2つを探す。両コイルを同じ未飽和の鉄心に直列で取り付ける。磁気回路の条件は同じだ。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]===b.ys[0]&&a.x!==b.x);
    if(!r)return {need:"巻き数を増やして電流を減らし、同じアンペアターンを得よう。まず電流を半分、巻き数を2倍にしてみよう。"};
    const [a,b]=r,target=a.ys[0],resistance=s=>s.ys[1]/s.z**2,current=i=>i*.025;
    const force=([k,i])=>current(i)*(a.x+(k?b.x:-b.x));
    const loss=i=>current(i)**2*(resistance(a)+resistance(b));
    const meter=arc(367,112,85,.8*PI,2.2*PI,80);
    const direction=k=>k?"同じ向きに磁化":"逆向きに磁化";
    return {
      keys:r.map(s=>s.k),
      ask:"右コイルの接続を押して反転し、針で直列電流を選ぶ。省電力の向きで元のアンペアターンに最も近い目盛を選び、両方の記録より発熱を減らそう。",
      hint:"同じ向きでは巻き数が加算され、同じ電流が流れる。各コイルの元の発熱電力を元の電流の2乗で割ると抵抗になる。",
      axes:[choice("右コイル接続",[direction(0),direction(1)]),axis("直列電流",80,0,i=>num(current(i),3)+" A")],
      draw([k,i],t){
        R(23,82,217,42,steel,dim,6);
        for(const [n,s]of r.entries()){
          const x=79+106*n,dir=n&&!k?-1:1,col=n?gold:blue,N=s.x/50;
          W(x,26,"N="+s.x,col,17);
          A(x-34*dir,57,x+34*dir,57,col,3);
          for(let j=0;j<N;j++){
            const u=x+13*(j-(N-1)/2);
            L(u-6*dir,71,u+6*dir,135,col,6);
          }
          const frac=current(i)**2/s.z**2;
          R(x-38,195,76,9,steel);
          R(x-38,195,76*min(1,frac)*t,9,frac>1?red:mint);
          W(x,219,num(current(i)**2*resistance(s),3)+" W",col,16);
        }
        for(const u of [-1,1])L(148,159+13*u,222,159+(k?u:-u)*13,u>0?ink:gold,3);
        P(meter,steel,8);
        for(const [n,p]of meter.entries()){
          const q=n%10?.95:.87;
          L(...p,367+(p[0]-367)*q,112+(p[1]-112)*q,dim,1.6);
        }
        L(367,112,...meter[i],mint,4);post(367,112,ink,5);
        W(367,185,num(current(i),3)+" A",ink,17);
        W(367,216,"NI = "+num(force([k,i]))+" A",mint,18);
      },
      grips:([k,i])=>[handle([0],185,159,()=>[1-k,i],gold,{tap:true,name:"右の接続を反転"}),rail(1,meter)],
      live:([k,i])=>direction(k)+"    NI = "+num(force([k,i]))+" A   P = "+num(loss(i),4)+" W",
      judge([k,i]){
        const e=force([k,i])-target,heat=loss(i);
        const ok=!!k&&abs(e)<=(a.x+b.x)*.0125001&&heat<min(a.ys[1],b.ys[1]);
        const msg=ok?"同じ向きで両方が働く。直列で抵抗が増えても必要な電流が小さくなり、2乗の効果で発熱は減った。":
          !k?"2つの磁化が打ち消し合っている。まず巻き線どうしの向きを変えよう。":
          e<0?"アンペアターンが不足している。両コイルには同じ電流が流れる。":"電流はまだ下げられる。保つべき元のアンペアターンも確認しよう。";
        return {ok,note:msg+"  NI = "+num(force([k,i]))+" A   P = "+num(heat,3)+" W"};
      }
    };
  });
})(window.ProbeLab);
