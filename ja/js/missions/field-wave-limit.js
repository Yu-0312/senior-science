/* Transfer stations for oscillations, fluids, thermal physics, waves and light. */
(function(kit){
  "use strict";
  const F=kit.format,pi=Math.PI,rad=a=>a*pi/180;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const pick=(x,n)=>clamp(Math.round(x),0,n-1);
  // Catch the centre of a handle for a precise drop. Outside its core, keep
  // the finger offset so grabbing the edge will not jump a whole tick.
  const travel=(now,down,centre)=>now-down+clamp(down-centre,-3.5,3.5);
  const range=(a,b,d=1)=>Array.from({length:1+Math.round((b-a)/d)},(_,i)=>+(a+d*i).toFixed(6));
  const line=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));

  kit.field("pendulum","長短の拍を刻む振り子時計",v=>{
    const [side,cycle,extra]=[[1,1,"左の拍は右より 0.4 s 長くします。"],[-1,1.4,"左右の拍の長さの比を 3∶4 にします。"],[1,1.8,"右の拍を全周期の 4/9 にします。"]][v];
    const times=(l,p)=>[Math.sqrt(l-(side<0?p:0))/10,Math.sqrt(l-(side>0?p:0))/10];
    const Y=d=>18+1.54*d;
    return {
      prompt:"小振幅の振り子が中央で支点の真下のくぎに触れ、 "+(side>0?"右":"左")+"側ではくぎを中心に揺れます。中央を通って戻るまでが 1 拍です。π²＝10、g＝10 m/s² とし、周期を次の値に合わせてください。 "+cycle+" s。"+extra,
      hint:"各拍はその側の単振り子の半周期です。まず両側の拍の長さを求め、t＝π√(有効長/g) でそれぞれの有効長を求めます。",
      why:"くぎに触れた後は、くぎより下の糸だけが揺れます。短い側は速く動きますが、周期は両側の時間の和です。くぎだけを下げると、どちらの拍が変わりますか。",
      axes:[{label:"全長（cm）",choices:range(49,100,3),start:9,rail:true},{label:"支点からくぎまで（cm）",choices:range(4,40,4),start:4,rail:true}],
      gesture:"青いおもりと金色のくぎを上下に動かします。両側の弧は拡大表示です。試すと各拍の長さが分かります。",
      action:"2 拍を計測",
      aim(x,y,[l,p],g){
        if(g.x>280||g.x<45)return null;
        if(g.first)g.peg=g.x>205||Math.abs(y-Y(p))<Math.abs(y-Y(l));
        return g.peg?[1,pick((y-18)/6.16-1,10)]:[0,pick(((y-18)/1.54-49)/3,18)];
      },
      judge([l,p]){
        const [a,b]=times(l,p),total=Math.abs(a+b-cycle)<1e-8;
        const ok=total&&Math.abs([a-b-.4,4*a-3*b,b*9-4*cycle][v])<1e-8;
        return [ok,"左 "+F(a)+" s、右 "+F(b)+" s、T = "+F(a+b)+" s。"+(ok?"両方の拍と合計時間が一致しました。":total?"合計時間は合っています。長短の配分を見直してください。":Math.abs(Math.max(a,b)-[.7,.8,1][v])>1e-8?"まず全長で長い方の拍を決めてください。":"長い拍は合いました。くぎを動かすと短い拍だけが変わります。")];
      },
      motion:{ms:3650,labels:["中央から左へ振る","左右の振り子の長さを比較","中央に戻り時間を確認"]},
      draw({L,A,C,R,W,P,blue,gold,dim,steel,ink,bg,mint},[l,p],tested,replay=1){
        const X=153,h=Y(l),k=Y(p),t=times(l,p);
        const elapsed=tested?(t[0]+t[1])*replay:0;
        const swing=elapsed<t[0]?-1:1;
        let bob=[X,h];
        R(112,8,82,10,steel,dim);
        L(252,18,252,173,steel,4);
        for(let f=0;f<=100;f+=5)L(252,Y(f),f%10?258:264,Y(f),dim,1.5);
        for(const sign of [-1,1]){
          const pivot=sign===side?k:18,r=h-pivot,a=.35*Math.sqrt((h-18)/r),c=sign===side?gold:blue;
          const at=u=>[X+sign*r*Math.sin(a*u),pivot+r*Math.cos(a*u)];
          if(tested&&sign===swing){
            const progress=sign<0?elapsed/t[0]:(elapsed-t[0])/t[1];
            bob=at(Math.sin(pi*progress));
          }
          L(X,pivot,...at(1),dim,1.6,true);
          P(line(16,at),c,2.5);C(...at(1),5,bg,c);
        }
        const pivot=tested&&swing===side?k:18;
        L(X,18,X,pivot,ink,2);L(X,pivot,...bob,ink,2);C(X,18,4,ink);
        L(X,k,252,k,steel,6);R(221,k-8,23,16,gold);C(X,k,4.5,gold,bg);
        C(...bob,8.5,blue,bg);L(89,h,X-12,h,blue,1.5,true);
        W(54,h,l+" cm",blue,17);W(54,24,p+" cm",gold,17);
        L(289,21,289,179,steel,1.5);
        for(let i=0;i<2;i++){
          const y=74+55*i,c=side===(i?1:-1)?gold:blue;
          W(320,y,i?"R":"L",c,18);R(342,y-10,110,20,bg,steel);
          const read=clamp(elapsed-(i?t[0]:0),0,t[i]);
          if(tested)R(342,y-10,read*110,20,c);
          W(397,y+25,tested?F(read)+" s":"? s",ink,17);
        }
        W(383,28,"T = "+cycle+" s",mint,18);
      }
    };
  });


  kit.field("spring-measure-k","センサーの輪を目印に合わせる",v=>{
    const [a,b,target,load]=[[4,2,12,4],[1,3,18,3],[2,1,13,6]][v],X=x=>30+x*14;
    const balance=(l,r)=>{
      const force=(r-l-10)/(2/a+2/b);
      return [l+5+2*force/a,force];
    };
    return {
      prompt:"青と金色のばねの自然長は各 5 cm です。それぞれを 2 cm 伸ばすのに必要な力は順に "+a+"、"+b+" N です。両端の支柱を調整し、摩擦のない中央の輪を "+target+" cm の目盛りに静止させ、各側の張力を "+load+" N にしてください。フックの法則に従うものとします。",
      hint:"指定の張力で各ばねがどれだけ伸びるか求めます。輪から左右に測るとき、さらに何の長さを足しますか。",
      why:"輪が加速していないとき、両方の張力は等しく、軟らかい方が長く伸びます。両支柱を右へ 1 cm ずつ動かすと、張力と輪の位置はどう変わりますか。",
      axes:[{label:"左支柱（cm）",choices:range(0,9),start:1,rail:true},{label:"右支柱（cm）",choices:range(21,30),start:7,rail:true}],
      gesture:"両端の支柱を左右に動かします。白い輪は力がつり合う位置に移動します。測定後に目盛りと張力を確かめます。",
      action:"張力を測る",
      aim(x,y,_,g){return g.x<190?[0,pick((x-30)/14,10)]:g.x>290?[1,pick((x-30)/14-21,10)]:null},
      judge([l,r]){
        const [x,f]=balance(l,r),ok=Math.abs(x-target)+Math.abs(f-load)<1e-8;
        return [ok,"x = "+F(x)+" cm、F = "+F(f)+" N。"+(ok?"輪が指定の目盛りにあり、張力も合っています。":Math.abs(f-load)<1e-8?"張力は合っています。両支柱の間隔を保って平行に移動してください。":f>load?"張力が大き過ぎます。支柱を近づけてください。":"張力が足りません。支柱を離してください。")];
      },
      motion:{ms:2850,labels:["両ばねを自然長に置く","右支柱をゆっくり引く","両側の張力を確認"]},
      draw({L,A,S,C,R,W,blue,gold,mint,steel,dim,bg,ink},[l,r],tested,replay=1){
        const right=tested?l+10+replay*(r-l-10):r;
        const [p,f]=balance(l,right),x=X(p);
        R(20,121,440,12,steel,dim);L(X(target),57,X(target),146,mint,2,true);
        for(let j=0;j<=30;j++){
          L(X(j),136,X(j),j%5?143:150,dim,1.5);
          if(j%5===0)W(X(j),167,j,ink,17);
        }
        if(tested)L(X(r),55,X(r),135,gold,2,true);
        for(const [edge,sign,c] of [[l,1,blue],[right,-1,gold]]){
          const h=X(edge);
          R(h-10,60,20,69,c,ink);R(h-16,116,32,14,c);
          C(h,89,6,bg,ink);S(h+sign*6,89,x-sign*8,89,8,11,c);
          const marker=sign<0?X(r):h;
          L(marker,57,marker,43,c,2);W(marker,30,sign<0?r:edge,c,17);
          if(tested)A(x-sign*11,66,x-sign*(11+f*5),66,c);
        }
        C(x,89,9,bg,ink,4);L(x,99,x,136,ink,2);
        W(240,20,tested?F(f)+" N":"F = ?",ink,18);
        W(240,43,tested?F(p)+" cm":"x = ? cm",mint,17);
      }
    };
  });


  kit.field("thermo1","おもりを落として内部エネルギーを配分",v=>{
    const [mass,flow,u,w]=[[2,1,-30,130],[3,1,70,50],[1,-1,120,-20]][v];
    const result=(side,h,q)=>[(1-side)*mass*10*h-flow*q,side*mass*10*h+flow*q];
    return {
      prompt:"2 つの剛体容器は外部と断熱されています。 "+mass+" kg のおもりの位置エネルギーはすべて片方のかくはんの仕事になります。また熱は "+(flow>0?"A から B に移動します":"B から A に移動します")+"。g＝10 m/s² として、A、B の内部エネルギーの変化を順に次の値にしてください。 "+u+"、"+w+" J。",
      hint:"両容器を 1 つの系と見ると、間を移る熱は相殺されます。内部エネルギーの変化の合計から落下距離を求め、熱だけで目標を満たせる容器を探します。",
      why:"系が外部から受けた仕事は内部エネルギーを増やし、容器間の熱移動は配分だけを変えます。停止時に飛輪にエネルギーが残ると、両容器が得る内部エネルギーはどうなりますか。",
      axes:[{label:"かくはんする容器",choices:[[0,"A"],[1,"B"]]},{label:"落下距離（m）",choices:range(1,10),start:1,rail:true},{label:"移動する熱（J）",choices:range(10,80,10),start:3,rail:true}],
      gesture:"A か B の上でおもりを落とします。下へ長く引くほど仕事が増えます。中央の目盛りを下から順に選びます。1 目盛りは 10 J です。",
      action:"おもりを落とす",
      aim(x,y,_,g){
        if(g.x>196&&g.x<284)return [2,pick((139-y)/14,8)];
        return [[0,x<240?0:1],[1,pick((y-21)/8-1,10)]];
      },
      judge([side,h,q]){
        const [a,b]=result(side,h,q),ok=a===u&&b===w;
        return [ok,"ΔUₐ = "+a+" J、ΔUᵦ = "+b+" J。"+(ok?"おもりから "+(a+b)+" J を得て、熱の配分も一致しました。":a+b!==u+w?"両容器の合計が違います。まず落下距離を変えてください。":(side?u:-w)*flow>=0||Math.abs(side?u:w)>80?"熱だけを受け渡す容器が条件を満たせません。おもりを反対側に移してください。":"仕事は合っています。おもりのない容器の変化を比べてください。")];
      },
      motion:{ms:3400,labels:["おもりが下降する","かき混ぜる仕事が伝わる","槽の間の熱移動を確認"]},
      draw({L,A,C,R,W,P,blue,gold,mint,dim,steel,ink,bg,red},[side,h,q],tested,replay=1){
        const drop=tested?h*Math.min(2*replay,1):h,heat=tested?q*Math.max(2*replay-1,0):q;
        const d=result(side,drop,heat),y=21+8*drop;
        for(let i=0;i<2;i++){
          const x=93+i*294,k=i?-1:1,c=i?gold:blue,a=x+k*60;
          R(x-68,111,136,46,bg,c,10);R(x-63,123,126,29,steel);
          L(x,21,a,21,dim,3);C(x,21,12,steel,c);C(x,21,4,c);
          const angle=tested&&side===i?pi*.4*drop:0;
          L(x,21,x,137,dim,4);
          L(x-25*Math.cos(angle),131,x+25*Math.cos(angle),143,c,7);
          L(x-8*Math.sin(angle),21-8*Math.cos(angle),x+8*Math.sin(angle),21+8*Math.cos(angle),c,2);
          L(a,21,a,102,steel,2,true);
          if(side===i){L(a,21,a,y,ink,2);R(a-14,y-9,28,18,mint,bg);A(a+k*23,20,a+k*23,y,mint,2)}
          W(x-k*35,70,i?"B":"A",c,21);
          W(x,177,tested?(d[i]>.05?"+":"")+(+d[i].toFixed(1))+" J":"ΔU = ?",c,17);
        }
        for(let i=0;i<8;i++){
          const y=134-14*i;
          R(217,y,46,10,bg,i*10<q?red:steel);
          if(heat>i*10){
            const w=46*clamp(heat/10-i,0,1);
            R(flow>0?217:263-w,y,w,10,red);
          }
        }
        A(240-flow*29,22,240+flow*29,22,red);
        W(240,174,(+heat.toFixed(1))+" J",ink,18);
      }
    };
  });


  kit.field("surface-tension","弁を開く前に 2 つの泡をつり合わせる",v=>{
    const [g1,g2,d,area]=[[30,45,0,52],[40,20,20,32],[30,30,-10,52]][v];
    const pressure=(a,b)=>[4*g1/a,d+4*g2/b];
    const scale=6.5;
    return {
      prompt:"連結管の両端に球形のシャボン玉が 1 つずつあります。A、B の表面張力は順に "+g1+"、"+g2+" mN/m、外圧差は B−A＝"+d+" Pa です。断面積の合計を "+area+"π mm² にし、弁を開いた瞬間に空気が流れないよう調整してください。",
      hint:"シャボン玉には表面が 2 つあり、内圧は外圧より 4γ/r 高くなります。mN/m と mm で計算すると Pa になります。半径の 2 乗の和が合う組を探し、内圧を比べます。",
      why:"両方の内圧をそろえるには外圧差も考えます。外圧、表面張力、半径が同じとき、一方だけを少し膨らませて弁を開くと、半径の差は小さくなりますか。",
      axes:[{label:"A の半径（mm）",choices:range(2,10),start:5,rail:true},{label:"B の半径（mm）",choices:range(2,10),start:1,rail:true}],
      gesture:"両方の泡の中心から外側にドラッグして半径を変えます。弁を開くと流れの向きが分かります。A の外圧をゼロとします。",
      action:"一瞬だけ開弁",
      aim(x,y,_,g){
        const i=g.x>240?1:0;
        return [i,pick(Math.hypot(x-(110+260*i),y-99)/scale-2,9)];
      },
      judge([a,b]){
        const [p,r]=pressure(a,b),size=a*a+b*b,ok=Math.abs(p-r)<1e-8&&size===area;
        return [ok,"pₐ−pᵦ = "+F(p-r)+" Pa、S = "+size+"π mm²。"+(ok?"内圧がつり合い、断面積も合いました。":size!==area?"まず半径の 2 乗の和を確かめてください。":p>r?"B に向かって流れます。大きい方の半径を A にしてみてください。":"A に向かって流れます。大きい方の半径を B にしてみてください。")];
      },
      motion:{ms:2500,labels:["両泡の内圧を測る","弁の両側の圧力を比較","開弁直後を観察"]},
      draw({L,A,C,R,W,P,blue,gold,mint,bg,ink,dim,steel},[a,b],tested,replay=1){
        const p=pressure(a,b);
        R(110,92,260,14,steel,dim);R(230,84,20,30,bg,dim);
        const turn=tested?pi/2*clamp((replay-.5)*3,0,1):0,dx=15*Math.sin(turn),dy=15*Math.cos(turn);
        L(240-dx,99+dy,240+dx,99-dy,mint,5);
        if(tested){
          for(const [i,value]of p.entries()){
            const s=i?-1:1,c=i?gold:blue,reach=Math.min(2*replay,1);
            A(240-s*53,61,240-s*(53-.52*value*reach),61,c,3);
          }
          if(replay>=5/6){
            if(Math.abs(p[0]-p[1])<1e-8)W(240,45,"=",ink,23);
          else{
              const s=Math.sign(p[0]-p[1]);A(240-40*s,99,240+40*s,99,ink,3);
              C(240+23*s*clamp((replay-5/6)*6,0,1),99,4,mint,bg);
            }
          }
        }
        [a,b].forEach((r,i)=>{
          const c=i?gold:blue,x=110+260*i,k=r*scale;
          W(x,20,(i?"B  ":"A  ")+r+" mm",c,17);
          C(x,99,k,bg,c,2.5);C(x,99,k-3,c+"18",c,1);
          P(line(13,t=>[x+(k-6)*Math.cos(3.56+t*.92),99+(k-6)*Math.sin(3.56+t*.92)]),ink,2);
          const tip=x+(i?.8:-.8)*k;
          L(x,99,tip,99+.6*k,c,2);C(x,99,3,c);C(tip,99+.6*k,4,c,ink);
          W(x,179,tested?F(p[i])+" Pa":"? Pa",c,17);
        });
        W(240,148,(a*a+b*b)+"π mm²",ink,17);
      }
    };
  });


  kit.field("wave-types","縦波の粒子を追跡する",v=>{
    const [u,c,wide]=[[[0,1,3,-1,-2,0,1,0],20,false],[[1,0,-1,-2,3,2,0,1],-10,true],[[0,-2,-1,1,-1,-2,1,0],30,true]][v];
    const du=u.slice(1).map((a,j)=>a-u[j]),X=j=>44+j*56,mid=j=>X(j+.5)+(u[j]+u[j+1])*2.8;
    return {
      prompt:"折れ線状の縦波が"+(c<0?"左":"右")+"へ "+Math.abs(c)+" mm/s で進みます。元の間隔が 10 mm の点の水平変位を上の図に mm で示します。今最も"+(wide?"疎な":"密な")+"区間を挟み、内部の粒子の瞬間速度を描いてください。右を正とします。",
      hint:"右端の変位から左端の変位を引き、間隔の変化を調べます。波形が動くと固定した位置には上流の変位が届きます。粒子の速度は波の速度と変位図の傾きの積の符号を逆にした値です。",
      why:"波形は進んでも粒子は元の位置の周りを往復します。圧縮は変位の空間変化で決まります。同じ図で逆方向へ進む波なら、最も密な区間と粒子の速度はどうなりますか。",
      axes:[{label:"区間",choices:range(0,6).map(j=>[j,j+"–"+(j+1)]),start:4,rail:true},{label:"粒子の速度（mm/s）",choices:range(-15,15),start:15,rail:true}],
      gesture:"隣の粒子とのすき間から下の速度目盛へドラッグします。中央がゼロ、右が正です。折れ線を押して区間を選び、金色の点で微調整もできます。測定後に 2 本の矢印を見比べよう。",
      action:"粒子を追う",
      aim(x,y,[j,s],g){
        if(g.first){
          if(g.y>=30&&g.y<=88&&g.x>=34&&g.x<=446)g.segment=pick((g.x-44)/56-.5,7);
          else if(g.y>=99&&g.y<=148&&g.x>=25&&g.x<=455){
            // 用變形後的間隙定位，而不是從原本等距的標號切段。
            const right=u.findIndex((a,i)=>i>0&&g.x<=X(i)+a*5.6);
            g.segment=right<0?6:right-1;
          }else if(g.y>=152&&Math.abs(g.x-240-12*g.values[1])<=27)g.correcting=true;
        }
        if(g.correcting)return [1,pick(15+g.values[1]+(x-g.x)/12,31)];
        if(g.segment==null)return null;
        if(y<152)return [[0,g.segment],[1,15+g.values[1]]];
        return [[0,g.segment],[1,pick((x-240)/12+15,31)]];
      },
      judge([j,s]){
        const best=du[j]===(wide?Math.max(...du):Math.min(...du)),speed=-c*du[j]/10,ok=best&&speed===s;
        return [ok,"Δx = "+(10+du[j])+" mm、v = "+speed+" mm/s。"+(ok?"間隔と粒子の運動の両方が合いました。":!best?"元の位置に変位を加え、2 点の距離を比べてください。":Math.sign(speed)!==Math.sign(s)?"折れ線が少し進むと、この位置の変位は増えますか、減りますか。":"向きは合いました。10 mm ごとの変位の変化量を使って速度に換算してください。")];
      },
      motion:{ms:2950,labels:["区間内の粒子に注目","波形を少し移す","粒子の運動を比較"]},
      draw({L,A,C,R,W,P,blue,gold,mint,steel,dim,ink,bg},[j,s],tested,replay=1){
        const point=i=>[X(i),61-7*u[i]],actual=i=>X(i)+u[i]*5.6;
        const move=tested?Math.sign(c)*.44*replay:0;
        L(27,61,453,61,steel,2,true);
        P(u.map((d,i)=>point(i)),blue,2.5);L(...point(j),...point(j+1),gold,4);
        if(tested){
          const midX=X(j+.5),height=61-7*(u[j]+(.5-move)*du[j]);
          L(midX,32,midX,86,dim,1.5,true);
          L(X(j+move),61-7*u[j],X(j+1+move),61-7*u[j+1],mint,3);
          C(midX,height,5,mint,bg);
        }
        L(26,128,454,128,steel,3);
        for(let i=0;i<8;i++){
          const c=i===j||i===j+1?gold:blue;
          W(X(i),20,u[i],c,17);C(...point(i),4,c,bg);
          W(X(i),99,i,dim,17);L(X(i),111,actual(i),127,dim,1.5,true);
          C(actual(i),128,6,c);
        }
        P([[actual(j),135],[actual(j),145],[actual(j+1),145],[actual(j+1),135]],gold,3);
        const x=mid(j),vel=-c*du[j]/10;
        L(60,179,420,179,steel,2);
        for(let n=-15;n<=15;n++)L(240+n*12,175,240+n*12,n%5?183:188,n%5?steel:dim,1.4);
        L(240,155,240,191,ink,1.5,true);
        C(240,179,4,gold);A(240,179,240+s*12,179,gold,4);C(240+s*12,179,7,gold,ink);
        if(tested){
          const xx=x-5.6*move*du[j];
          C(x,128,4,bg,mint);L(x,128,xx,128,mint,2);C(xx,128,5,mint,bg);
          A(240,161,240+vel*12,161,mint,3);C(240,161,3,mint);
        }
        W(27,178,"v",dim,18);W(451,178,s,ink,17);
      }
    };
  });


  kit.field("resonance-tube","反射管で消音器を作る",v=>{
    const [c,off,on]=[[340,425,850],[340,680,340],[320,200,400]][v];
    const length=(a,b,d)=>10+a+b+d;
    const read=(l,end,f)=>2*Math.abs(Math.cos(pi*(2*l*f/(100*c)+end/2)));
    return {
      prompt:"長さ 10 cm の管に 3 つの曲管をつなげます。入口で元の音と 1 回反射した同振幅の音の音圧を比べます。音速は "+c+" m/s とし、開口端補正は無視します。 "+off+" Hz を打ち消し、 "+on+" Hz を最も強めてください。",
      hint:"管を往復すると進む距離は管長の 2 倍です。音圧は開口端の反射で反転し、閉じた端では反転しません。一方が半回転するともう一方が 1 回転するのはどちらですか。",
      why:"伝わる間の位相変化と端での反射が強め合いと打ち消し合いを決めます。反射波の振幅が途中で小さくなると、元の最も静かな周波数は完全に消えますか。",
      axes:[5,10,20].map((d,i)=>({label:"+"+d+" cm",choices:[[0,"素通し"],[d,"迂回"]],start:i===0?1:0})).concat({label:"管の口",choices:[[0,"閉じる"],[1,"開ける"]]}),
      gesture:"曲管か直管をタップして経路を替え、右端をタップしてふたを着脱します。数字は迂回で増える長さを cm で表します。測定後に 2 音の合成振幅を比べます。",
      action:"2 音を送る",
      aim(x,y,_,g){
        if(!g.first||y>137||x<39)return null;
        const i=x>=377?3:pick((x-102)/105,3);
        return [i,g.values[i]===0?1:0];
      },
      judge([a,b,d,e]){
        const l=length(a,b,d),s=read(l,e,off),r=read(l,e,on),ok=s<1e-8&&r>2-1e-8;
        return [ok,l+" cm、"+off+" Hz ×"+F(+s.toFixed(4))+"、"+on+" Hz ×"+F(+r.toFixed(4))+"。"+(ok?"一方が消え、もう一方の振幅が 2 倍になりました。":s>2-1e-8&&r<1e-8?"強弱が逆です。ふただけを替えてみてください。":s<1e-8?"最初の音は消えました。次の音が往復後に何回転ずれたか調べてください。":"まず最初の音が往復して元の音と逆位相になる管長とふたを探してください。")];
      },
      motion:{ms:3600,labels:["入口から音を送る","端での反射を確認","戻る音圧を重ねる"]},
      draw({L,C,R,W,P,blue,gold,steel,ink,bg,dim,mint},[a,b,d,e],tested,replay=1){
        const l=length(a,b,d),path=[[22,108]];
        L(21,108,425,108,steel,16);
        L(21,108,425,108,blue,6);C(22,108,9,gold,bg);
        [a,b,d].forEach((f,i)=>{
          const x=102+i*105,t=108-17*2**i,c=f?blue:dim;
          const p=[[x-32,108],[x-32,t],[x+32,t],[x+32,108]];
          if(f)path.push(...p);P(p,steel,15);P(p,f?blue:bg,6);L(x-32,108,x+32,108,f?bg:blue,6);
          C(x-32,108,5,c);C(x+32,108,5,c);W(x,t-19,"+"+[5,10,20][i],c,17);
        });
        R(399,94,25,28,bg,dim);L(397,108,424,108,blue,6);
        if(!e)R(419,89,12,38,gold,bg);
        else{L(424,95,439,84,gold,4);L(424,121,439,132,gold,4)}
        if(tested){
          path.push([424,108]);
          let cm=l*(1-Math.abs(2*replay-1));
          for(let i=1;i<path.length;i++){
            const [x,y]=path[i-1],[u,v]=path[i];
            const span=(u-x)*10/402+Math.abs(v-y)*5/34;
            if(cm<=span+1e-8){
              C(x+(u-x)*cm/span,y+(v-y)*cm/span,6,replay<.5?ink:gold,bg);break;
            }
            cm-=span;
          }
        }
        W(415,45,l+" cm",ink,17);
        [off,on].forEach((f,i)=>{
          const x=27+i*231,s=read(l,e,f);
          W(x+42,164,f+" Hz",i?mint:gold,17);
          R(x+114,156,87,16,bg,steel);
          if(tested){
            const phase=2*pi*2*l*f*replay/(100*c)+(replay>=.5?e*pi:0);
            const q=x+91;
            C(q,164,17,bg,dim);L(q,164,q+14,164,dim,3);
            L(q,164,q+14*Math.cos(phase),164-14*Math.sin(phase),i?mint:gold,3);
            if(replay===1&&s>.001)R(x+114,156,s*43,16,i?mint:gold);
          }
        });
      }
    };
  });


  kit.field("air-column-resonance","音の高さから円筒の寸法を復元する",v=>{
    const [f,vol,k,after]=[[170,160,1,250],[425,-180,1,170],[125,216,3,510]][v],Y=h=>166-h*1.62;
    const width=a=>12*Math.sqrt(a);
    // Side elevation of a constant-depth transfer chamber. Width scales
    // with cross section; the plunger stroke is the change in water level.
    const corner=a=>[154+8*a,Y(Math.abs(vol)/a)];
    const stops=range(4,20,2).map(corner);
    // Keep the air volume in cubic centimetres until the last division.
    // Subtracting two rounded lengths can move an exact 218.75 Hz below
    // the half-way point in the four-significant-figure readout.
    const hz=n=>F(+n.toPrecision(12));
    const read=(a,h,flow=vol)=>{
      const h2=(a*h+flow)/a,air=(90-h)*a-flow;
      return [8500/(90-h),h2>0&&air>0?8500*k*a/air:0,h2];
    };
    return {
      prompt:"高さ 90 cm の円筒で水面上の気柱の基本周波数は "+f+" Hz。"+(vol>0?"追加 ":"排水 ")+Math.abs(vol)+" mL の後、 "+(k===3?"2 番目の共鳴周波数":"基本振動")+"は "+after+" Hz です。音速は 340 m/s とし、開口端補正を無視します。断面積と元の水深を求めてください。",
      hint:"水面から管口までの長さは基本周波数では波長の ¼、次の共鳴では波長の ¾ です。気柱の長さの差と水量の変化から断面積を求めます。",
      why:"同じ量の水を出し入れすると、細い管ほど水位が変わります。どちらの測定でも同じ開口端補正を無視すると、断面積と元の水深の推定値に同じように影響しますか。",
      axes:[{label:"断面積（cm²）",choices:range(4,20,2),start:2,rail:true},{label:"元の水深（cm）",choices:range(10,70,3),start:7,rail:true}],
      gesture:"左の筒の浮きで最初の水深を調節します。中央の計量槽の右上を曲線に沿って動かすと、移す水量を保ったまま断面積が変わります。右の筒は移動後の状態です。",
      action:"水量を変えて測る",
      aim(x,y,_,g){
        if(g.x<146)return [1,pick(((166-y)/1.62-10)/3,21)];
        if(g.x>333||g.y<53)return null;
        const dist=stops.map(([u,w])=>(u-x)**2+(w-y)**2);
        return [0,dist.indexOf(Math.min(...dist))];
      },
      judge([a,h]){
        const [x,y,h2]=read(a,h),ok=Math.abs(x-f)+Math.abs(y-after)<1e-7;
        return [ok,"f₁ = "+hz(x)+" Hz。"+(!y?(h2<=0?"水が足りず、水で管を閉じられません。":"水が筒の上端に達し、気柱を保てません。"):"水量変更後 "+hz(y)+" Hz。"+(ok?"2 回の共鳴を再現できました。":Math.abs(x-f)>1e-7?"元の水深で最初の基本周波数を合わせてください。":k===3?"2 番目のピークは基本周波数の 3 倍です。水位差を確かめてください。":"最初は合っています。太い管ほど同じ水量での水位変化が小さくなります。"))];
      },
      motion:{ms:3000,labels:["最初の気柱を記録","水位の変化を追う","共鳴振動数を比較"]},
      draw({L,A,C,R,W,P,blue,gold,mint,dim,steel,bg,ink,red},[a,h],tested,replay=1){
        const request=tested?vol*replay:0,flow=clamp(request,-a*h,a*(90-h));
        const [x,y,h2]=read(a,h,flow),w=width(a);
        for(const i of [0,1]){
          const cx=79+i*322,d=i?h2:h,top=Y(d),c=i?gold:blue;
          const open=!i||tested;
          if(open&&d>0)R(cx-w,top,w*2,Y(0)-top,"#1b516f","none",0);
          P([[cx-w,Y(90)],[cx-w,Y(0)],[cx+w,Y(0)],[cx+w,Y(90)]],open?dim:steel,3);
          for(let z=10;z<=80;z+=10)L(cx-w,Y(z),cx-w+(z%20?7:12),Y(z),dim,1.5);
          if(open){
            L(cx-w,top,cx+w,top,c,3);
            if(i)L(cx-w+3,Y(h),cx+w-3,Y(h),blue,2,true);
            if(tested&&(!i||y)){
              P(line(40,t=>[cx+Math.sin((i?k:1)*pi*t/2)*w*.65,top-(top-Y(90))*t]),mint,3);
            }
            if(!i){
              C(cx,top,8,blue,bg);L(cx-3,top,cx+3,top,bg,2);
            }else if(!y)for(const sign of [-1,1])L(cx-12,90+sign*12,cx+12,90-sign*12,red,3);
          }
          W(cx,185,tested?(i?(y?hz(y)+" Hz":"×"):hz(x)+" Hz"):i?"? Hz":h+" cm",i&&!y&&tested?red:c,17);
        }
        const [right,high]=corner(a),charge=vol>0?vol-flow:-flow,plunger=Y(charge/a);
        // The empty outline still shows the requested stroke during suction.
        R(154,high,8*a,166-high,bg,dim,1);
        if(charge>0)R(154,plunger,8*a,166-plunger,"#286c86","none",0);
        L(154,high,154,166,dim,3);L(right,high,right,166,gold,3);
        L(154,166,right,166,dim,3);
        L(154,plunger,right,plunger,ink,4);
        L(154+4*a,plunger,154+4*a,plunger-18,dim,4);
        L(146+4*a,plunger-18,162+4*a,plunger-18,ink,4);
        P(line(40,t=>corner(4+16*t)),gold,1.6);
        for(const [u,z] of stops)C(u,z,3,bg,gold,1.6);
        C(right,high,7,gold,bg);
        const rounded=(n,scale)=>Math.sign(n)*Math.round(Math.abs(n)*scale+1e-10)/scale;
        const value=tested?rounded(flow,10):vol;
        W(240,21,(value>0?"+":"")+value+" mL",tested&&!y?red:gold,18);
        W(240,185,a+" cm²",ink,17);
        if(tested)W(240,45,"Δh "+rounded(flow/a,100)+" cm",mint,17);
        const sign=Math.sign(vol);
        A(334-11*sign,126,334+11*sign,126,gold,2);
      }
    };
  });


  kit.field("string-harmonic-spectrum","弦の音程とフレットを復元する",v=>{
    const [m,n,f,g]=[[2,1,240,150],[3,2,480,640],[1,3,180,900]][v];
    const tensions=range(4,10).map(k=>k*k),X=x=>28+5.8*x;
    const tones=(t,x)=>[m*20*Math.sqrt(t),n*20*Math.sqrt(t)*50/(50-x)];
    return {
      prompt:"両端を固定した 50 cm の弦の線密度は 2.5 g/m です。張力を調整し、開放弦の第 "+m+" 倍音の周波数を "+f+" Hz にします。次に左から弦を押さえ、右側の第 "+n+" 倍音の周波数を "+g+" Hz にしてください。弦を押さえても張力は変わりません。",
      hint:"第 n 倍音には半波長が n 個入ります。両方を基本周波数に直します。押さえても波の速さ √(張力/線密度) は変わらず、基本周波数は有効長に反比例します。",
      why:"糸巻きは両方の音の高さを変え、フレットは右側の有効長だけを変えます。線密度が 2 倍の弦で同じ 2 音を保つには、張力と位置をどう変えますか。",
      axes:[{label:"張力（N）",choices:tensions,start:1,rail:true},{label:"左端からの距離（cm）",choices:range(0,30),start:6,rail:true}],
      gesture:"上の弦の白い点を移動し、パルスが 2 ミリ秒で進む距離で張力を調整します。下の弦の緑の腹を拡大目盛りへ引いて押さえる位置を変えます。フレットを直接動かすこともできます。弾いた後に節を比べます。",
      action:"2 音を弾く",
      aim(x,y,_,g){
        const stop=g.values[1];
        if(g.first){
          const crest=X(stop+(50-stop)/(2*n));
          if(g.y>=159&&g.y<=198&&g.x>=10&&g.x<=328)g.ruler=true;
          else if(g.y>=22&&g.y<=75&&g.x>88&&g.x<290)g.pulse=true;
          else if(g.y>=102&&g.y<=157&&Math.abs(g.x-crest)<=19&&
            Math.abs(g.x-crest)<Math.abs(g.x-X(stop)))g.crest=true;
          else if(g.y>=102&&g.y<=157&&g.x>=12&&g.x<=217)g.fret=true;
          else if(Math.hypot(g.x-402,g.y-99)<=68&&Math.hypot(g.x-402,g.y-99)>=17)g.peg=true;
        }
        if(g.pulse)return [0,pick((x-28)/23.2-4,7)];
        if(g.ruler||g.crest&&y>=156)return [1,pick((x-21)/10,31)];
        if(g.crest)return [1,pick(stop+(x-g.x)/(5.8*(1-.5/n)),31)];
        if(g.fret)return [1,pick((x-28)/5.8,31)];
        if(g.peg)return [0,pick(Math.atan2(x-402,99-y)/(pi/4)+3,7)];
        return null;
      },
      judge([t,x]){
        const [a,b]=tones(t,x),ok=Math.abs(a-f)+Math.abs(b-g)<1e-7;
        return [ok,"開放弦 "+F(a)+" Hz、右側 "+F(b)+" Hz。"+(ok?"指定された 2 つの倍音が合いました。":a!==f?"まず開放弦の倍音で張力を調整してください。":b>g?"開放弦は合いました。右側が短過ぎます。フレットを左へ動かしてください。":"開放弦は合いました。右側をさらに短くしてください。")];
      },
      motion:{ms:3900,labels:["両方の弦を同時にはじく","動かない節を探す","振動の速さを比較"]},
      draw({L,A,R,P,C,W,blue,gold,steel,bg,mint,ink,dim},[t,x],tested,replay=1){
        const hz=tones(t,x),end=X(50),time=1.12*replay/Math.min(...hz);
        for(let i=0;i<2;i++){
          const y=i?130:50,c=i?gold:blue,l=i?X(x):28;
          P([[20,y-19],[322,y-24],[322,y+24],[20,y+19]],steel,2,"#172b43",true);
          if(i)for(let j=0;j<=30;j+=2)L(X(j),y-18,X(j),y+18,steel,1);
          L(22,y,end,y,dim,2);L(l,y,end,y,c,2.5);
          if(!tested&&!i){
            // 線密度固定，故白點是波速乘以 2 ms，尚未到達右端。
            const d=4*Math.sqrt(t),z=X(d);
            A(34,y,z-10,y,ink,2.2);
            P(line(28,u=>[z-14+28*u,y-13*Math.sin(pi*u)**2]),ink,2.4);
            C(z,y-13,6,ink,bg);
            for(const force of tensions)L(X(4*Math.sqrt(force)),y+4,X(4*Math.sqrt(force)),y+12,blue,2);
          }
          if(i){
            const span=(end-l)/n;
            if(!tested){
              P(line(60,u=>[l+u*(end-l),y-14*Math.sin(pi*n*u)]),gold,2.3);
              for(let j=1;j<n;j++)C(l+j*span,y,3,ink,bg);
            }
            const pin=21+10*x;
            C(l+span/2,y-14,6,mint,bg);
            L(l+span/2,138,pin,170,mint,1.5,true);
            R(10,158,322,29,"#12283c",steel,7);
            L(21,172,321,172,mint,1.4);
            for(let j=0;j<=30;j++)L(21+10*j,172,21+10*j,j%5?178:182,dim,1.4);
            C(pin,172,6,mint,ink);
          }
          if(tested){
            const mode=i?n:m,amp=Math.cos(2*pi*time*hz[i]);
            const shape=f=>line(60,q=>[l+q*(end-l),y+15*f*Math.sin(pi*q*mode)]);
            for(const sign of [-1,1])P(shape(sign),steel,1.5);
            P(shape(amp),mint,3);
            for(let j=1;j<mode;j++)C(l+j*(end-l)/mode,y,3,ink,bg);
          }
          R(l-5,y-24,10,48,c);R(end-5,y-24,10,48,dim);
          if(tested){
            W(i?402:170,y+39,time*hz[i]>=1?F(hz[i])+" Hz":(+((time*1000).toFixed(2)))+" ms",c,17);
            if(i)C(l+(end-l)/(2*n),y-14,5,mint,bg);
          }
          else if(i)W(402,173,x+" cm",gold,17);
          else W(170,89,"2 ms  →  "+4*Math.sqrt(t)+" cm",blue,17);
        }
        C(402,99,49,bg,steel,6);
        for(let z=0;z<7;z++){
          const a=(z-3)*pi/4,s=Math.sin(a),c=Math.cos(a),on=t===tensions[z];
          C(402+59*s,99-59*c,4,on?mint:dim);
          if(on){L(402-30*s,99+30*c,402+42*s,99-42*c,blue,9);C(402+42*s,99-42*c,7,mint)}
        }
        C(402,99,12,steel,ink);W(402,16,t+" N",ink,18);
      }
    };
  });


  kit.field("snell","層を抜ける最速の光路を探す",v=>{
    const n=[[1,1.5,1.33],[1.4,1,1.9],[1.9,1.4,1]][v],X=x=>44+13*x;
    const parts=(a,b)=>[a,b-a,12-b].map((d,i)=>Math.hypot(4,d)*n[i]);
    const path=(a,b)=>parts(a,b).reduce((s,z)=>s+z,0);
    const best=Math.min(...range(0,12).flatMap(a=>range(0,12).map(b=>path(a,b))));
    return {
      prompt:"各層の厚さは 4 cm で、屈折率は上から順に "+n.join("、")+" です。A、B の水平距離は 12 cm です。2 か所の交点を整数 cm の格子に限り、最短時間で進む折れ線を探してください。",
      hint:"各区間の長さに屈折率を掛けた値が光路長で、合計が短いほど速く着きます。測定後に周囲の 8 通りの変化を比較し、光が速い層の水平距離を長くしてみてください。",
      why:"交点を連続的に動かせるとき、光路長が最短の経路では各層の n sin θ が等しくなります。格子では近似です。全層の屈折率を同じ倍率で変えると最短経路は変わりますか。",
      axes:[{label:"上の境界 x（cm）",choices:range(0,12),start:4,rail:true},{label:"下の境界 x（cm）",choices:range(0,12),start:8,rail:true}],
      gesture:"青と金色の交点を動かします。右のマスは 1 目盛り動かした場合の比較です。横は青の位置、上へ行くほど金の x が増え、緑はより速い経路です。",
      action:"光路長を比較",
      aim(x,y,_,g){
        if(g.x>242)return null;
        return [g.y<100?0:1,pick((x-44)/13,13)];
      },
      judge([a,b]){
        const s=path(a,b),ok=s-best<1e-9;
        return [ok,"光路長 "+parts(a,b).map(z=>z.toFixed(3)).join(" + ")+" ≈ "+s.toFixed(3)+" cm。"+(ok?"整数の格子で最速の経路です。":a>b?"経路が折り返し、水平方向に余分な距離を進んでいます。":"緑のマスに対応する変更を試してください。斜めのマスでは 2 点を同時に動かします。")];
      },
      motion:{ms:3200,labels:["A 点を出発","層ごとの光路長を加算","隣の経路と比較"]},
      draw({L,A,C,R,W,P,blue,gold,steel,bg,dim,ink,mint,red},[a,b],tested,replay=1){
        const t=path(a,b),length=t*replay;
        n.forEach((r,i)=>{
          const y=22+i*52;
          R(35,y,174,52,"rgba(93,176,234,"+(.1+(r-1)*.35)+")",steel,0);
          W(260,y+26,"n="+r,dim,17);
        });
        for(let d=0;d<=12;d++){
          L(X(d),24,X(d),176,steel,1,true);
          for(const h of [74,126])C(X(d),h,2,dim);
        }
        const route=[[44,22],[X(a),74],[X(b),126],[200,178]];
        P(route,ink,3);
        if(tested){
          let left=length;
          for(const [i,p] of parts(a,b).entries()){
            const [x,y]=route[i],[u,v]=route[i+1],f=clamp(left/p,0,1);
            const cx=x+f*(u-x),cy=y+f*(v-y);
            L(x,y,cx,cy,mint,4);
            if(left<=p+1e-8){C(cx,cy,6,mint,bg);break}
            left-=p;
          }
        }
        C(44,22,5,ink);C(200,178,5,ink);W(22,22,"A",ink,17);W(221,178,"B",ink,17);
        C(X(a),74,8,blue,bg);C(X(b),126,8,gold,bg);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          const x=391+31*i,y=93-31*j,u=a+i,w=b+j,valid=u>=0&&u<=12&&w>=0&&w<=12,d=path(u,w)-t;
          const arrived=tested&&(replay===1||length>=t+d);
          R(x-13,y-13,26,26,!i&&!j?ink:!valid?bg:!arrived?steel:d< -1e-8?mint:d>1e-8?red:dim,steel);
          if(arrived&&valid&&(i||j))W(x,y,d< -1e-8?"−":d>1e-8?"+":"=",bg,18);
        }
        A(327,34,455,34,blue,2.5);A(327,137,327,50,gold,2.5);
        W(391,169,tested?length.toFixed(3)+" cm":"Σ nℓ",ink,18);
      }
    };
  });


  kit.field("lens-displacement","看板に光点を投影する",v=>{
    const [D,d,s,y]=[[54,18,20,-2],[45,15,30,4],[64,32,24,3]][v],f=(D*D-d*d)/(4*D);
    const X=p=>227-p*5.5,Y=h=>100-6.6*h;
    const spot=(p,h)=>[f*p/(p-f),-h*s/p,h*(1-s/f)];
    return {
      prompt:"薄い凸レンズは物体とスクリーンの間隔が "+D+" cm のとき、焦点が合う位置が 2 か所あり、両者の間隔は "+d+" cm でした。今度はレンズの後方 "+s+" cm に看板を置きます。光源を動かして鮮明な像を高さ "+y+" cm に合わせてください。光軸より上が正です。",
      hint:"元の光学台で物体距離と像距離の和は全長、差は 2 位置の間隔です。レンズの式で焦点距離を求め、中心を通る光が像の高さをどう決めるか考えてください。",
      why:"物体距離は焦点の合う面を、レンズの中心を通る光は倒立像の位置を決めます。レンズの後ろで焦点距離より近くに看板を移した場合、実物を動かして鮮明な像を結べますか。",
      axes:[{label:"物体距離（cm）",choices:range(14,36),start:6,rail:true},{label:"光点の高さ（cm）",choices:range(-5,5),start:6,rail:true}],
      gesture:"左の格子で青い光点を動かします。右の金色の輪が看板の目標です。投影後に 2 本の光線と鮮明な像ができる距離を調べます。",
      action:"看板に投影",
      aim(x,y,_,g){return g.x<205?[[0,pick((227-x)/5.5-14,23)],[1,pick((100-y)/6.6+5,11)]]:null},
      judge([p,h]){
        const [q,a]=spot(p,h),focused=Math.abs(q-s)<1e-7,ok=focused&&Math.abs(y-a)<1e-7;
        return [ok,"像までの距離 "+F(q)+" cm、スクリーンでの中心光線の高さ "+F(a)+" cm。"+(ok?"鮮明な像が金色の輪に入りました。":!focused?q>s?"像は看板の奥にできます。物体距離を増やしてください。":"像は看板の手前にできます。物体距離を縮めてください。":"焦点は合いました。物体距離を保って光点の高さを変えてください。")];
      },
      motion:{ms:2600,labels:["物点から光が出る","二つの入射光線を比較","光点の重なりを確認"]},
      draw({L,C,R,W,P,blue,gold,dim,bg,steel,mint,ink},[p,h],tested,replay=1){
        const x=X(p),z=Y(h),u=X(-s),[q,a,b]=spot(p,h);
        for(let j=14;j<=36;j++)L(X(j),67,X(j),133,steel,j%5?1:2);
        for(let j=-5;j<=5;j++)L(X(36),Y(j),X(14),Y(j),steel,1);
        L(19,100,418,100,dim,1.5,true);
        R(u-4,21,8,158,steel);L(u,21,u,179,ink,2.5);
        P(line(40,t=>[227+9*Math.cos(2*pi*t),100+55*Math.sin(2*pi*t)]),blue,2,blue+"29",true);
        const enter=tested?Math.min(2*replay,1):1,travel=Math.max(2*replay-1,0);
        const lens=x+(227-x)*enter,screen=227+(u-227)*travel;
        L(x,z,lens,z+(100-z)*enter,blue,2);
        if(tested){
          L(x,z,lens,z,mint,2);
          if(travel>0){
            L(227,100,screen,Y(a*travel),blue,2);
            L(227,z,screen,Y(h+(b-h)*travel),mint,2);
          }
          // Keep both marginal rays visible for an on-axis source.
          if(!h)for(const edge of [-5,5]){
            L(x,100,lens,Y(enter*edge),dim,1.5,true);
            if(travel>0)L(227,Y(edge),screen,Y(edge*(1-travel*s/q)),dim,1.5,true);
          }
          const spread=6.6*5*Math.abs(1-s/q);
          if(travel===1){
            L(u,100-6.6*a-spread,u,100-6.6*a+spread,mint,6);
            C(u,Y(a),4,blue);
          }
        }
        C(u,Y(y),8,"none",gold,3);C(x,z,8,blue,ink);
        W(92,38,p+" cm",blue,18);W(92,164,"h = "+h+" cm",blue,17);
        W(299,25,s+" cm",ink,17);W(280,177,tested&&enter===1?"q = "+F(q)+" cm":"q = ?",mint,17);
        W(438,100,"0",dim,17);
      }
    };
  });


  kit.field("grating","最も細い光束で二重線を分ける",v=>{
    const [w,gap]=[[600,.5],[450,.75],[650,1.25]][v];
    const read=(m,n)=>[m*w/2000,m*n*gap/w];
    const sinc=x=>Math.abs(x)<1e-7?1:(Math.sin(pi*x)/(pi*x))**2;
    return {
      prompt:"格子間隔は 2000 nm です。垂直入射する二重線の平均波長は "+w+" nm、波長差は "+gap+" nm です。受光器の中心は sin θ ≤ 0.9 に限ります。レイリーの基準で二重線を分けられる最小の照明溝数と次数を求めてください。",
      hint:"中心方向は sin θ＝mλ/d です。N 本の溝を照らすと分解能は mN で、平均波長を波長差で割った値以上が必要です。使える最高次数はいくつですか。",
      why:"照らす溝を増やすと主ピークは細くなり、次数を上げると角度差は大きくなります。スクリーンを遠ざけて 2 本の像の間隔を広げると、格子自体の分解能も上がりますか。",
      axes:[{label:"受光する次数",choices:range(1,4)},{label:"照らす溝の数",choices:range(50,700,50),start:3,rail:true}],
      gesture:"左の遮光板を左右に動かします。1 目盛りは 50 本です。右上で次数を選び、測定後に両ピークと合成曲線を比べます。",
      action:"二重線を分離",
      aim(x,y,_,g){return g.x<216?[1,pick((x-26)/12-1,14)]:g.y<66?[0,pick((x-252)/60,4)]:null},
      judge([m,n]){
        const [s,r]=read(m,n),ok=s<=.9&&r>=1&&!range(1,4).some(k=>k*w<=1800&&k*(n-50)*gap>=w);
        return [ok,"sin θ = "+F(s)+"、mN = "+m*n+"。"+(ok?"両ピークを分離できる最も細い光束です。":s>1?"この次数は存在しません。":s>.9?"この次数は受光器の角度制限を超えます。":r<1?"分解能が足りません。次数を上げる効果と照らす溝を増やす効果を比べてください。":"分離できています。照らす溝を減らすか、より高い次数を試してください。")];
      },
      motion:{ms:3400,labels:["中央から走査開始","受光角の範囲を確認","ピークと暗点を比較"]},
      draw({L,C,R,W,P,mint,gold,blue,dim,steel,bg,ink,red},[m,n],tested,replay=1){
        const [s,r]=read(m,n),w0=n*12/50;
        for(let j=0;j<14;j++){
          const x=26+j*12;
          if(j*50<n)R(x,40,12,96,blue+"20","none",0);
          for(let k=0;k<4;k++)L(x+3*k,103,x+3*k,138,j*50<n?mint:steel,1.5);
          L(x,84,x+10,84,j*50<n?blue:steel,2);
        }
        L(26,35,26,145,dim,4);
        R(26+w0-4,35,8,106,gold);R(26+w0-10,56,20,19,gold);
        W(110,169,"N = "+n,ink,18);
        for(let k=1;k<=4;k++){
          const x=192+60*k;R(x-24,17,48,34,k===m?blue:bg,steel);
          W(x,34,k,k===m?bg:ink,18);
        }
        L(238,165,448,165,dim,1.5);
        const ratio=s*Math.min(1,s>.9?replay:2*replay);
        if(tested){
          const pos=v=>238+155*v;
          const end=pos(ratio);
          L(238,183,pos(.9),183,mint,3);L(pos(.9),175,pos(.9),192,gold,3);
          L(pos(.9),183,pos(1.3),183,dim,1.5,true);
          P([[end-5,176],[end+5,176],[end,183]],ink,1.5,ink,true);
          C(end,183,4,ratio>.9?red:mint);
        }
        if(!tested||s>.9||replay<=.5)W(343,112,!tested?"?":ratio>.9?"× mλ/d = "+F(s):"sin θ = "+F(ratio),ratio>.9?red:dim,18);
        else{
          const z=1.4+r/2,scan=2*replay-1;
          L(343,64,343,166,steel,1.5,true);
          for(const i of [-1,1,0])P(line(92,t=>{
            const x=(2*t*scan-1)*z;
            const h=i?sinc(x-i*r/2):sinc(x-r/2)+sinc(x+r/2);
            return [238+210*t*scan,165-47*h];
          }),i?i===1?gold:blue:ink,i?1.8:2.6);
        }
      }
    };
  });


  kit.field("camera-exposure","海岸の撮影にハーフ ND フィルターを使う",v=>{
    const [sky,sea,h,target]=[[8,2,3,12],[2,4,5,10],[8,1,4,8]][v],stops=[2,4,8,-2,-4,-8];
    const rows=(q,y,t)=>range(1,8).map(i=>(i<=h?sky:sea)*t/((q>0?i<=y:i>y)?Math.abs(q):1));
    return {
      prompt:"絞りと感度は固定です。画面は上から 8 行で、最初の "+h+" 行が空です。空と海面では 1 ms あたり順に "+sky+"、"+sea+" 目盛りの光を受けます。フィルターとシャッターで全行の露光量を次の値にしてください。 "+target+" 目盛り。",
      hint:"暗い側は減光しないので、そこでシャッター時間を決め、空と海面の明るさの比を調べます。フィルターの端が水平線を越えると、どの行が暗くなりますか。",
      why:"シャッターは写真全体に、フィルターは覆った部分だけに作用します。空の明るさが急に半分になったら、シャッターだけで元の明暗の配分を保てますか。",
      axes:[{label:"減光する側と透過率",choices:stops.map(q=>[q,(q>0?"上":"下")+" 1/"+Math.abs(q)])},{label:"境界より上の行数",choices:range(1,7),start:1,rail:true},{label:"シャッター時間（ms）",choices:range(1,12),start:2,rail:true}],
      gesture:"左で上か下を覆うフィルターを選び、金色の端を動かします。右のダイヤルでシャッター時間を変え、撮影後に 8 行の露光量を比べます。",
      action:"分割測光",
      aim(x,y,_,g){
        if(g.x<80)return [0,pick((y-30)/27,6)];
        if(g.x<317)return [1,pick((y-31)/17-1,7)];
        return [2,(Math.round(Math.atan2(x-393,94-y)*6/pi)+11)%12];
      },
      judge([q,y,t]){
        const a=rows(q,y,t),ok=a.every(z=>z===target);
        return [ok,"8 行の露光量 "+a.map(F).join("、")+"。"+(ok?"空と海面が指定の露光量になりました。":(sky>sea)!==(q>0)?"まず明るい側にフィルターを合わせてください。":y!==h?"同じ領域に 2 種類の明るさがあります。フィルターの端を確かめてください。":t*Math.min(sky,sea)!==target?"覆っていない側でシャッター時間を決めてください。":"シャッター時間は合いました。透過率で明るさの差を補ってください。")];
      },
      motion:{ms:2850,labels:["シャッターを開く","各行の露光量を追う","海と空の露光量を比較"]},
      draw({L,C,R,W,blue,gold,dim,steel,bg,ink,mint,red},[q,y,t],tested,replay=1){
        const elapsed=tested?t*replay:t;
        const edge=31+y*17,level=31+h*17,a=rows(q,y,elapsed);
        stops.forEach((d,i)=>{
          const z=31+27*i;
          R(17,z-12,56,24,q===d?blue:bg,steel);
          W(45,z,(d>0?"↑":"↓")+"1/"+Math.abs(d),q===d?bg:ink,17);
        });
        R(90,31,169,138,bg,dim);
        R(93,33,163,level-33,sky>sea?"#448cba":"#22567b","none",0);
        R(93,level,163,167-level,sky>sea?"#174773":"#4086a1","none",0);
        C(217,50,10,gold);
        for(let j=0;j<3;j++)L(117+22*j,level+9+8*j,210-11*j,level+9+8*j,blue,2);
        L(93,level,256,level,ink,1.5);
        R(93,q>0?31:edge,163,q>0?edge-31:167-edge,"rgba(7,12,28,"+(1-1/Math.abs(q))*.76+")","none",0);
        L(82,edge,263,edge,gold,3);C(174,edge,6,gold,bg);
        for(let j=0;j<8;j++){
          const z=39+j*17;
          L(87,z,94,z,ink,1.5);
          R(268,z-5,41,10,bg,steel);
          if(tested)R(268,z-5,Math.min(41,a[j]*25/target),10,a[j]===target?mint:a[j]>target?red:blue);
        }
        L(293,28,293,169,ink,1.5,true);
        C(393,94,47,bg,steel,5);
        for(let k=1;k<=12;k++){
          const s=Math.sin(k*pi/6),c=Math.cos(k*pi/6);
          C(393+56*s,94-56*c,k===t?5:3,k===t?mint:dim);
          if(k===t)L(393,94,393+44*s,94-44*c,tested?dim:mint,tested?2:5);
        }
        if(tested){
          const angle=elapsed*pi/6;
          L(393,94,393+44*Math.sin(angle),94-44*Math.cos(angle),mint,5);
        }
        C(393,94,8,dim);W(393,174,(+elapsed.toFixed(2))+" ms",ink,17);
      }
    };
  });


  kit.field("damped-oscillation","失われた振動の折り返し点を復元する",v=>{
    const [a,k,t,end]=[[16,3,1.5,-2],[16,2,1.6,9],[25,3,3.6,-12.8]][v],X=x=>39+104*x,Y=z=>94-70*z/a;
    const turn=(d,r)=>[d*k,a*(-r)**k];
    return {
      prompt:"減衰振動する物体を +"+a+" cm の位置から静かに放すと、半周期ごとに振幅が一定の割合で小さくなります。放してから "+k+" 回目の折り返しは "+t+" s、変位は "+end+" cm でした。最初の折り返しの時刻と高さを求めてください。",
      hint:"隣の折り返し点までの時間は半周期で、変位の符号が入れ替わります。最後と最初の振幅の比は、半周期ごとに残る割合の何乗ですか。",
      why:"折り返し点では速度がゼロで、力学的エネルギーはすべて弾性エネルギーです。半周期ごとに同じ割合の振幅が残ると、2 回目の折り返しで最初のエネルギーの何割が残りますか。",
      axes:[{label:"最初の折り返し（s）",choices:range(.3,1.5,.1),start:4,rail:true},{label:"振幅の残る割合（%）",choices:range(40,95,5),start:4,rail:true}],
      gesture:"青い点を左右に動かして最初の折り返し時刻を、上下に動かして深さを合わせます。金色の輪は残った記録です。放した後に各折り返し点を確認します。",
      action:"振動体を放す",
      aim(x,y){return [[0,pick(((x-39)/104-.3)*10,13)],[1,pick(((y-94)/70*100-40)/5,12)]]},
      judge([d,p]){
        const [s,z]=turn(d,p/100),ok=Math.abs(s-t)+Math.abs(z-end)<1e-8;
        return [ok,"第 "+k+" 回目の折り返し "+F(s)+" s、"+F(z)+" cm。"+(ok?"時刻と変位が一致しました。":Math.abs(s-t)>1e-8?"まず記録時間を等しい半周期に分けてください。":Math.abs(z)>Math.abs(end)?"減衰が足りません。各回に残る割合を下げてください。":"減衰が速過ぎます。各回に残る割合を上げてください。")];
      },
      motion:{ms:3700,labels:["静止状態から放す","振幅の減衰を追う","折り返しの記録を照合"]},
      draw({L,P,C,W,steel,ink,bg,blue,gold,mint,dim},[d,p],tested,replay=1){
        const r=p/100,loss=-Math.log(r);
        const f=q=>a*Math.exp(-loss*q)*(Math.cos(pi*q)+loss/pi*Math.sin(pi*q));
        for(let j=0;j<=4;j++){
          L(X(j),19,X(j),168,steel,1);W(X(j),181,j+"s",dim,17);
        }
        L(25,94,462,94,dim,1.5,true);C(X(0),Y(a),5,mint);
        const span=tested?4*replay:d;
        if(tested)for(const s of [-1,1])P(line(48,u=>[X(span*u),Y(s*a*r**(span*u/d)*Math.hypot(1,loss/pi))]),steel,1.5);
        P(line(tested?156:30,u=>[X(span*u),Y(f(span*u/d))]),blue,2.6);
        if(tested){
          for(let j=2;j*d<=span+1e-7;j++)C(X(j*d),Y(a*(-r)**j),5,mint,bg);
          const x=X(span),y=Y(f(span/d));
          L(x,94,x,y,mint,1.5,true);C(x,y,5,mint,bg);
        }
        C(X(t),Y(end),8,"none",gold,3);C(X(d),Y(-a*r),8,blue,ink);
      }
    };
  });


  kit.field("resonance-phase-lag","押す力と引く力のタイミングを決める",v=>{
    const [delay,boost]=[[2,true],[3,false],[5,true]][v],X=j=>210+j*20;
    const speed=j=>Math.cos((j-delay)*pi/6),work=(p,q)=>speed(p)-speed(q);
    return {
      prompt:"定常振動の外力がゼロから増加し、変位は "+delay+"/12 周期遅れています。毎周期、等しい大きさで正負の小さな力積を 1 回ずつ加えます。軌道への影響を無視し、振動体が"+(boost?"受け取るエネルギーが最大になる時刻を選んでください。":"放出するエネルギーが最大になる時刻を選んでください。"),
      hint:"微小な力積による仕事は、その力積と瞬間速度の積で近似できます。変位がゼロを上向き、下向きに通過するとき、どちら向きの力積を与えますか。",
      why:"逆向きの等しい力積の和はゼロですが、正味の仕事をする場合があります。両方の時刻を半周期遅らせると、正味の仕事はどう変わりますか。",
      axes:[{label:"正の力積（目盛り）",choices:range(0,11),start:1,rail:true},{label:"負の力積（目盛り）",choices:range(0,11),start:7,rail:true}],
      gesture:"真上の 0 から時計回りに数えます。外側の正のピンと内側の負のピンを回します。1 目盛は周期の 1/12。灰色が外力、実行後の青い線が変位、白い接線の傾きが速度です。",
      action:"パルスを加える",
      aim(x,y,_,g){
        const r=Math.hypot(g.x-100,g.y-100);
        if(r<24||r>99)return null;
        const i=+(r<61);
        if(Math.hypot(x-100,y-100)<20)return [i,g.values[i]];
        const phase=Math.atan2(x-100,100-y)*6/pi;
        return [i,(Math.round(phase)+12)%12];
      },
      judge([p,q]){
        const w=work(p,q),ok=Math.abs(w-(boost?2:-2))<1e-8;
        return [ok,"正味の仕事 / (力積 × 最大の速さ) = "+F(+w.toFixed(5))+"。"+(ok?"両パルスとも速さが最大のときに指定の向きに仕事をしました。":p===q?"同時に加えると打ち消し合います。":Math.abs(p-q)!==6?"両方向で速さが最大になる時刻の差は半周期です。":boost?"変位が最も速く増すときに押し、最も速く減るときに引きます。":"エネルギーを取り出すには運動と逆向きにパルスを加えます。")];
      },
      motion:{ms:3400,labels:["外力が 0 から増える","力積を与える瞬間の速度","押し引きの仕事を比較"]},
      draw({L,A,C,R,P,W,blue,gold,ink,bg,steel,mint,dim},[p,q],tested,replay=1){
        const at=(j,r)=>[100+r*Math.sin(j*pi/6),100-r*Math.cos(j*pi/6)];
        C(100,100,93,"#172c40",steel,2);
        for(const [i,j]of [p,q].entries()){
          const r=i?42:80,c=i?gold:mint;
          C(100,100,r,"none",dim,1.6);
          for(let n=0;n<12;n++)C(...at(n,r),n%3?3:4.5,bg,n%3?steel:dim,1.6);
          const pos=at(j,r);
          C(...pos,12,c,ink);
          L(pos[0]-6,pos[1],pos[0]+6,pos[1],bg,3);
          if(!i)L(pos[0],pos[1]-6,pos[0],pos[1]+6,bg,3);
        }
        L(100,5,100,10,ink,2);
        const end=tested?12*replay:0,Y=j=>100-44*Math.sin((j-delay)*pi/6);
        if(tested)A(100,100,...at(end,76),ink,2);
        C(100,100,7,steel,dim);
        for(let j=0;j<=12;j++){
          L(X(j),46,X(j),154,steel,1.5);
          C(X(j),100,2,dim);
        }
        L(205,100,462,100,dim,1.6,true);
        P(line(72,u=>[X(12*u),100-44*Math.sin(2*pi*u)]),dim,2);
        if(tested){
          P(line(72,u=>[X(end*u),Y(end*u)]),blue,3);
          C(X(end),Y(end),5,blue,ink);
          L(X(end),100,X(end),Y(end),dim,1.5,true);
        }
        for(const [j,s,c] of [[p,1,mint],[q,-1,gold]]){
          const x=X(j),y=100-72*s;
          L(x,46,x,154,c,1.5,true);
          R(x-15,y-12,30,24,c,bg);
          W(x,y,j,bg,17);A(x,100-s*16,x,100-s*48,c,4);
          if(tested&&j<=end){
            const slope=44*pi/120*speed(j),yy=Y(j);
            L(x-12,yy+12*slope,x+12,yy-12*slope,ink,2.5);
            C(x,yy,5,c,bg);
          }
        }
        W(461,28,"+",mint,21);W(461,172,"−",gold,21);
      }
    };
  });


  kit.field("bernoulli","水流を 2 つの輪に通す",v=>{
    const gates=[[[4,4],[6,1.5]],[[4,7],[8,4]],[[2,3],[4,0]]][v];
    const X=x=>152+23*x,Y=h=>176-13*h;
    const level=(H,h,x)=>h-x*x/(4*(H-h));
    return {
      prompt:"大気に開いた大きな水槽の右壁の小穴から水平に水が出ます。穴の真下の地面を原点とし、 "+gates.map(g=>"("+g.join(", ")+")").join("、")+" m の 2 つの輪に通してください。水位の低下とエネルギー損失は無視します。",
      hint:"水面の高さ H、穴の高さ h のとき、流速は √[2g(H−h)] です。水平に x 進むと x²/[4(H−h)] 落下します。2 つの輪の高さの差から何が分かりますか。",
      why:"水面と穴の高さの差が初速を、穴の地上高が落下時間を決めます。H を固定し、穴の高さを h から H−h に変えると着地点は変わりますか。",
      axes:[{label:"水面の高さ（m）",choices:range(3,12),start:6,rail:true},{label:"穴の高さ（m）",choices:range(1,10),start:4,rail:true}],
      gesture:"青い水面と右壁の金色の穴を上下に動かします。弁を開けたら両方の輪の位置での水流の高さを見ます。縦横の縮尺は異なります。",
      action:"弁を開ける",
      aim(x,y,_,g){
        if(g.x>198)return null;
        const i=g.x<119?0:1;
        return [i,pick((176-y)/13-(i?1:3),10)];
      },
      judge([H,h]){
        if(H<=h)return [false,"水頭が足りず、水流が出ません。穴を水面より下げてください。"];
        const heights=gates.map(([x])=>level(H,h,x)),diff=heights.map((q,i)=>q-gates[i][1]);
        const ok=diff.every(d=>Math.abs(d)<1e-8),flat=Math.abs(diff[1]-diff[0])<1e-8;
        return [ok,"2 点の高さ "+heights.map(z=>z< -1e-8?"着地済み":F(Math.max(0,z))+" m").join("、")+"。"+(ok?"両方の輪の中心を通りました。":flat?"落下量の差は合っています。水頭を保って水面と穴を一緒に動かしてください。":diff[1]<diff[0]?"落下が速過ぎます。水頭を大きくしてください。":"水流が水平に近過ぎます。水面と穴の高さの差を小さくしてください。")];
      },
      motion:{ms:3000,mid:0.37,labels:["水槽の小孔を開く","水面と孔の高さを比較","水の行き先を確認"]},
      draw({L,C,R,P,W,blue,gold,mint,bg,steel,dim,ink},[H,h],tested,replay=1){
        R(30,Y(H),110,13*H,"#194c72","none",0);L(30,Y(H),140,Y(H),blue,3);
        P([[29,13],[29,176],[140,176],[140,13]],dim,4);L(26,176,451,176,dim,3);
        C(80,Y(H),7,blue,bg);R(132,Y(h)-6,21,12,gold,bg);
        for(let j=1;j<12;j++)L(30,Y(j),j%2?37:44,Y(j),dim,1.5);
        for(const [x,y] of gates){
          L(X(x),Y(y)-11,X(x),Y(y)+11,steel,3);
          C(X(x),Y(y),8,bg,ink,3);
        }
        if(tested){
          const shift=Math.min(1,4*replay);
          L(102,Y(h),102,Y(h)-17*shift,gold,5);
          R(128,Y(h)-6-16*shift,7,12,ink);
          L(105,Y(H),105,Y(H+(h-H)*shift),mint,2);
          L(99,Y(H+(h-H)*shift),111,Y(H+(h-H)*shift),mint,2);
          if(H<=h&&replay>=.5){
            const h0=Y(h),w=13*(2*replay-1);
            L(174-w,h0-w,174+w,h0+w,gold,3);L(174+w,h0-w,174-w,h0+w,gold,3);
          }
        }
        if(tested&&H>h&&replay>.25){
          const far=2*Math.sqrt(h*(H-h))*(replay-.25)/.75;
          P(line(44,t=>[X(t*far),Y(level(H,h,t*far))]),blue,3.5);
          C(X(far),Y(level(H,h,far)),5,mint);
          for(const [x] of gates)if(x<=far+1e-9)C(X(x),Y(level(H,h,x)),4,mint);
        }
        W(264,26,"H = "+H+" m",blue,18);W(393,26,"h = "+h+" m",gold,18);
      }
    };
  });


  kit.field("thermal-expansion","2 つのリングを熱して軸にはめる",v=>{
    const [a,inset,outset]=[[15,10,24],[20,30,28],[25,55,24]][v];
    const gaps=(t,u)=>[.05*a*t-20,1.2*u-.08*a*t];
    return {
      prompt:"軸径は 50.02 mm で一定です。内輪の内径と外径は 50、80 mm、外輪の内径は 80 mm です。線膨張係数は順に "+a+"、15 ppm/K です。内側と外側の直径差が順に次の値になるよう加熱してください。 "+inset+"、"+outset+" μm。",
      hint:"穴と外径は同じ割合で膨張し、1 ppm は百万分の 1 です。内輪が軸にはまるか調べ、外輪の穴の広がりから内輪の外径の増加分を引きます。",
      why:"内輪を熱すると軸側の隙間は広がり、外側の隙間は狭まります。両輪の温度を 1 K ずつ上げると、膨張係数の大小は外側の隙間にどう影響しますか。",
      axes:[{label:"内輪の温度上昇（K）",choices:range(0,100,5),start:6,rail:true},{label:"外輪の温度上昇（K）",choices:range(0,120,5),start:7,rail:true}],
      gesture:"青い内輪か金色の外輪を右の加熱板にドラッグして、温度の上昇幅を選びます。青い輪の上限は 100 K です。どの輪が先につかえるか確かめます。すき間は拡大図です。",
      action:"加熱して合わせる",
      aim(x,y,_,g){
        const cell=(x,y)=>pick((x-269)/46,5)+5*pick((y-46)/33,5);
        if(g.first){
          const [t,u]=g.values;
          if(g.x<243){
            if(g.y<26||g.y>159)return null;
            g.ring=g.y<65||g.y>104&&Math.abs(g.x-121)>55+.0104*a*t?1:0;
          }else{
            const n=cell(g.x,g.y)*5;
            if(g.y<27||n!==t&&n!==u)return null;
            g.ring=n===t&&n===u?(g.y<46+33*Math.floor(n/25)?1:0):n===u?1:0;
          }
        }
        const i=g.ring;
        if(i==null)return null;
        return [i,x<243||y<27?g.values[i]/5:Math.min(i?24:20,cell(x,y))];
      },
      judge([t,u]){
        const [g,h]=gaps(t,u),ok=Math.abs(g-inset)+Math.abs(h-outset)<1e-8;
        return [ok,"内側 "+F(g)+" μm、外側 "+F(+h.toFixed(4))+" μm。"+(ok?"軸と内輪と外輪が同時にはまりました。":Math.abs(g-inset)>1e-8?"まず内輪の温度で穴と軸の直径差を調整してください。":h<outset?"内側は合っています。内輪の外径の膨張分だけ外輪の穴をさらに広げてください。":"内側は合っています。外輪の穴が大き過ぎるので、外輪の温度上昇を抑えてください。")];
      },
      motion:{ms:3150,labels:["加熱前の直径を比較","内輪と軸を比較","両輪の隙間を確認"]},
      draw({L,R,W,P,gold,blue,ink,steel,red,dim},[t,u],tested,replay=1){
        const temp=tested?[t*clamp(replay/.34,0,1),u*clamp((replay-.5)/.34,0,1)]:[0,0];
        const gap=gaps(...temp),seat=gap[0]>=-1e-8?131:99;
        const y0=tested?82+(seat-82)*clamp((replay-.34)/.16,0,1):82;
        const y1=tested?43+(seat-(gap[1]<-1e-8?29:0)-43)*clamp((replay-.84)/.16,0,1):43;
        // The clearance drawing magnifies changes in diameter. Matching
        // surfaces use the same magnification and align on the same axis.
        const x=121;
        L(x,28,x,163,dim,1.3,true);
        const edges=j=>j?[55+.156*temp[1],81+.2*temp[1]]:[28+.13*gap[0],55+.0104*a*temp[0]];
        for(const dx of [-106,106])L(x+dx,30,x+dx,160,steel,2);
        for(const j of [1,0]){
          const [r,w]=edges(j),c=j?gold:blue,y=j?y1:y0;
          const ring=(u,k)=>[x+u*Math.cos(pi*k),y+2-(u===w?14:10)*Math.sin(pi*k)];
          P([...line(28,t=>ring(w,t)),...line(28,t=>ring(r,1-t))],c,1.6,c+"22",true);
          for(const dx of [-1,1])L(x+106*dx,y+12,x+w*dx,y+12,dim,1.6);
        }
        R(x-28,125,56,38,steel,dim,1);R(x-69,160,138,7,dim);
        for(const j of [0,1]){
          const c=j?gold:blue,dy=j?y1:y0,d=temp[j];
          const [r,outer]=edges(j);
          for(const sign of [-1,1]){
            const left=sign<0?x-outer:x+r;
            R(left,dy,outer-r,24,c+"29",c,3);
            L(x+sign*r,dy+2,x+sign*r,dy+22,c,3);
            for(const p of [5,12,19])L(left+4,dy+p,left+outer-r-4,dy+p,c,1.5);
          }
          const labelX=j?174:60,reading=tested?d:(j?u:t);
          W(labelX,15,(+reading.toFixed(1))+" K",c,17);
          W(labelX,184,tested?F(+gap[j].toFixed(3))+" μm":"? μm",tested&&gap[j]<-1e-8?red:c,17);
        }
        W(361,14,"ΔT   (K)",ink,17);
        for(let j=0;j<25;j++){
          const x=269+46*(j%5),y=46+33*Math.floor(j/5);
          R(x-21,y-15,42,30,["#152e45","#26354b","#403246","#593039","#70342d"][Math.floor(j/5)],steel,5);
          if(5*j===u)L(x-16,y-13,x+16,y-13,gold,3.5);
          if(5*j===t)L(x-16,y+13,x+16,y+13,blue,3.5);
          W(x,y,j*5,ink,17);
        }
      }
    };
  });


  kit.field("u-tube-manometer","水柱計を傾けて目盛りを広げる",v=>{
    const [ratio,full,test]=[[2,800,400],[4,1000,630],[1,1520,640]][v],origin=[206,98],scale=.76;
    const travel=(s,p)=>p/(10*(s+1/ratio));
    return {
      prompt:"左槽の断面積は斜管の "+ratio+" 倍で、初めの水位は同じです。g＝10 m/s² とします。左に "+full+" Pa を加えたとき、管に沿った移動距離の上限は 100 mm です。最も感度の高い傾きを選び、管に次の圧力の印を付けてください。 "+test+" Pa。",
      hint:"管に沿って s mm 動くと鉛直方向に s sin θ 上昇し、左槽も下がります。両水面の高低差 1 mm が 10 Pa に相当します。どの角度で目盛りを最も広くできますか。",
      why:"管を傾けると同じ高さの差を長い目盛りで表せますが、左槽の水位も変わります。左槽の断面積を広げると拡大効果はどうなりますか。",
      axes:[{label:"水平からの傾き sin θ",choices:range(.1,.9,.1),start:6,rail:true},{label:"管に沿った印（mm）",choices:range(10,90,5),start:2,rail:true}],
      gesture:"金色の管口で傾きを変えます。青い輪を管に沿って動かし、元の水位を示す破線から測ります。測定後は塗りつぶした点が試験圧力、白抜きの輪が最大圧力です。",
      action:"2 回加圧する",
      aim(x,y,[s],g){
        if(g.x<187||g.y>120)return null;
        const dx=x-origin[0],dy=origin[1]-y;
        if(Math.hypot(g.x-origin[0],g.y-origin[1])>73)return [0,pick(dy/Math.max(1,Math.hypot(dx,dy))*10-1,9)];
        return [1,pick(((dx*Math.sqrt(1-s*s)+dy*s)/scale-10)/5,17)];
      },
      judge([s,m]){
        const a=travel(s,full),b=travel(s,test),safe=a<=100+1e-8,sharp=safe&&travel(s-.1,full)>100+1e-8;
        const ok=sharp&&Math.abs(b-m)<1e-8;
        return [ok,"必要な移動量は最大圧力で "+F(a)+" mm、試験圧力で "+F(b)+" mm。"+(ok?"目盛りの間隔が最大で、印も正確です。":!safe?"管の長さが足りません。傾きを大きくしてください。":!sharp?"最大圧力でも余裕があります。もう 1 段階水平に近づけてください。":"傾きは合いました。元の水面から管に沿って測ってください。鉛直の高さとは異なります。")];
      },
      motion:{ms:3150,labels:["両側の液面は同じ高さ","試験圧力の位置を記録","最大圧力での範囲を確認"]},
      draw({L,A,C,W,P,R,steel,bg,blue,mint,dim,ink,gold,red},[s,m],tested,replay=1){
        const w=14*ratio,c=Math.sqrt(1-s*s),at=d=>[206+scale*c*d,98-scale*s*d];
        const pressure=test*Math.min(1,2*replay)+(full-test)*Math.max(0,2*replay-1);
        const a=travel(s,pressure),b=travel(s,test),now=tested?Math.min(100,a):0,top=98+now*scale/ratio;
        L(31,98,292,98,dim,1.5,true);
        R(80-w/2,31,w+6,157,steel,"none",0);R(83-w/2,31,w,154,bg,"none",0);
        P([[83,178],[206,178],origin,at(100)],steel,20);
        P([[83,178],[206,178],origin,at(100)],bg,14);
        R(83-w/2,top,w,185-top,blue,"none",0);
        P([[83,178],[206,178],origin,at(now)],blue,14);
        L(83-w/2,top,83+w/2,top,mint,3);
        A(83,30,83,30+38*(tested?pressure/full:1),gold,3);
        for(let j=0;j<=100;j+=10){
          const [x,y]=at(j);L(x-s*9,y-c*9,x-s*14,y-c*14,dim,1.5);
        }
        C(...at(100),10,gold,bg);
        C(...at(m),9,"none",blue,3);
        if(tested){
          C(...at(Math.min(a,100)),6,"none",a>100+1e-8?red:ink,3);
          if(replay>=.5){
            C(...at(Math.min(100,b)),4,b>100+1e-8?red:mint,bg);
            const y=98+Math.min(100,b)*scale/ratio;
            L(83-w/2,y,83+w/2,y,mint,2,true);
          }
        }
        W(378,44,"sin θ = "+s,gold,18);
        W(378,89,m+" mm",blue,18);
        W(378,136,test+" Pa",mint,17);
        W(378,167,(tested?Math.round(pressure):full)+" Pa",ink,17);
      }
    };
  });


  kit.field("newton-cooling","保温箱の記録の空白を埋める",v=>{
    const [first,a,b,r]=[[84,36,28,.5],[4,32,34,.5],[80,52,43,.75]][v],X=t=>424+t*6.5,Y=T=>157-T*1.52;
    const spool=(n,r=57)=>[180+r*Math.sin(rad((n-13)*12)),94-r*Math.cos(rad((n-13)*12))];
    const temp=(room,t)=>room+(first-room)*r**(t/5);
    return {
      prompt:"試料の初期温度は "+first+"°C です。恒温室に入れると、5 分ごとに室温との差が前の "+r*100+"% になります。記録開始が遅れ、5 分間隔の最初の 2 点は "+a+"、"+b+"°C でした。室温と記録の遅れを求めてください。",
      hint:"両測定値から同じ室温を引くと、後の値は前の値の一定倍です。室温を求め、最初の記録から初期温度までさかのぼります。",
      why:"温まるときも冷えるときも、一定の割合で小さくなるのは室温との差です。両方の測定値が室温に近いとき、1°C の誤差は遅れの推定にどう影響しますか。",
      axes:[{label:"室温（°C）",choices:range(0,40,2),start:6,rail:true},{label:"記録の遅れ（min）",choices:range(1,25),start:5,rail:true}],
      gesture:"左図の2本の縦棒は各記録と室温との差を示します。室温の基準線を上下に動かして長さの比を合わせます。紙のロールを時計回りに回して記録開始までの時間を補い、再生して右図の2つの記録を示す丸印と比べます。",
      action:"記録を再現",
      aim(x,y,_,g){
        if(g.x>=76&&g.x<=111&&Math.abs(g.y-159+2.65*g.values[0])<=19)
          return [0,pick(g.values[0]/2-travel(y,g.y,159-2.65*g.values[0])/10,21)];
        if(g.x>=6&&g.x<=107&&g.y>=11&&g.y<=170)return [0,pick((159-y)/5.3,21)];
        const radius=Math.hypot(g.x-180,g.y-94);
        if(radius<28||radius>72||Math.abs(Math.atan2(g.x-180,94-g.y))>rad(157))return null;
        if(Math.hypot(x-180,y-94)<18)return [1,g.values[1]-1];
        return [1,pick(Math.atan2(x-180,94-y)/rad(12)+12,25)];
      },
      judge([room,t]){
        const u=temp(room,t),w=temp(room,t+5),correct=Math.abs(b-room-(a-room)*r)<1e-8,ok=correct&&Math.abs(a-u)<1e-8;
        return [ok,"再現結果 "+F(u)+"、"+F(w)+"°C。"+(ok?"温度と間隔が記録と合いました。":!correct?"既知の 2 点と室温の差が指定の比か確認してください。":Math.abs(u-room)>Math.abs(a-room)?"試料の温度変化が足りません。記録前の時間を延ばしてください。":"時間が長過ぎます。記録前の時間を短くしてください。")];
      },
      motion:{ms:3300,labels:["恒温室に入れる","温度差を追う","記録紙の二点と照合"]},
      draw({L,R,C,P,W,mint,blue,gold,steel,dim,ink,bg,red},[room,t],tested,replay=1){
        const x=X(-t),stamp=T=>159-2.65*T;
        R(12,13,86,153,"#1a2d43",steel,7);
        for(let i=0;i<=10;i++)L(16,stamp(i*5),22,stamp(i*5),dim,1.3);
        for(const [i,T]of [a,b].entries()){
          const sx=i?74:38;
          L(sx,stamp(room),sx,stamp(T),gold,8);
          C(sx,stamp(T),6,gold,bg);
        }
        L(12,stamp(room),99,stamp(room),red,3);
        C(97,stamp(room),7,red,ink);
        W(55,182,room+"°C",red,17);
        C(180,94,64,"#1a2d43",steel);
        C(180,94,38,bg,dim);
        for(let i=1;i<=25;i++)L(...spool(i,i%5?52:45),...spool(i,60),i%5?dim:ink,i%5?1.6:2.2);
        P(line(48,f=>spool(1+(t-1)*f,44)),blue,2.5);
        C(...spool(t),8,blue,ink);W(180,94,t,ink,20);W(180,182,"min",blue,17);
        R(x,18,468-x,143,"#152944",steel);
        for(let j=-25;j<=5;j+=5){
          L(X(j),21,X(j),161,steel,1);if(j%10===0||j===5)W(X(j),179,j,dim,17);
        }
        L(250,Y(room),468,Y(room),red,1.5,true);
        L(x,18,x,161,blue,3);
        C(x,Y(first),7,blue,ink);
        const elapsed=(t+5)*replay;
        if(tested){
          P(line(60,u=>[X(-t+elapsed*u),Y(temp(room,elapsed*u))]),mint,3);
          const where=X(-t+elapsed),height=Y(temp(room,elapsed));
          L(where,Y(room),where,height,mint,2,true);
          C(where,height,5,mint,bg);
        }
        for(const [j,T] of [[0,a],[5,b]]){
          C(X(j),Y(T),8,"none",gold,3);
          if(tested&&elapsed>=t+j)C(X(j),Y(temp(room,t+j)),4,mint);
        }
      }
    };
  });


  kit.field("echo-ultrasound","板の中の散乱帯を描く",v=>{
    const [c,ref,a,b]=[[2,15,23,31],[4,7,16,13],[3,10,16,18]][v],Y=d=>40+3*d;
    const echo=(p,q)=>[2*p+q,p+2*q].map(s=>ref+2*(s/3-12)/c);
    return {
      prompt:"板に垂直なパルスで直線状の散乱帯を調べます。音速は "+c+" mm/μs、深さ 12 mm の校正点から "+ref+" μs で反射波が戻ります。板幅を 3 等分する位置での値は順に "+a+"、"+b+" μs です。機器の遅れは一定として、両端の深さを求めてください。",
      hint:"12 mm を往復する時間を求め、両反射波から機器の遅れを引きます。散乱帯は直線なので、同じ水平距離では深さの変化も同じです。",
      why:"2 つの測定位置から直線の傾きを求められます。校正点の深さが間違っていた場合、復元した直線の傾きと深さはそれぞれどうなりますか。",
      axes:[{label:"左端の深さ（mm）",choices:range(6,42,3),start:5,rail:true},{label:"右端の深さ（mm）",choices:range(6,42,3),start:5,rail:true}],
      gesture:"板の中で両方の探触子を横切るように線を引きます。一目盛りは 3 mm です。中央を上下にドラッグして平行移動し、両端で微調整できます。右図の金線は二つの記録です。",
      action:"パルスを発信",
      aim(x,y,_,g){
        if(g.x<21||g.x>300||g.y<31||g.y>183)return null;
        const dx=x-g.x,dy=y-g.y,depth=y=>pick((y-Y(6))/9,13);
        if(Math.abs(dx)>=46){
          // Sample the whole straight edge, even for a stroke between A and B.
          const end=u=>depth(g.y+(u-g.x)*dy/dx);
          return [[0,end(42)],[1,end(282)]];
        }
        if(g.x<68||g.x>256)return [g.x<68?0:1,depth(y)];
        const [p,q]=g.values.map(n=>(n-6)/3);
        const d=clamp(Math.round(dy/9),-Math.min(p,q),12-Math.max(p,q));
        return [[0,p+d],[1,q+d]];
      },
      judge([p,q]){
        const [l,r]=echo(p,q),ok=Math.abs(l-a)+Math.abs(r-b)<1e-8;
        return [ok,"反射波 "+F(l)+"、"+F(r)+" μs。"+(ok?"2 点の時刻が合いました。":Math.abs(l-r-a+b)>1e-8?"反射波の時間差が違います。まず傾きを変えてください。":"傾きは合っています。両端を同じだけ動かし、機器の遅れも引いてください。")];
      },
      motion:{ms:3300,labels:["両探触子から送信","散乱した波を追う","装置の遅れを加算"]},
      draw({L,R,C,P,W,blue,gold,steel,mint,dim,ink,bg},[p,q],tested,replay=1){
        const t=echo(p,q),X=x=>308+x*3.2;
        const lag=ref-24/c,elapsed=replay*Math.max(...t);
        R(42,40,240,136,"#172d45",dim);
        for(let j=0;j<=45;j+=3){
          const r=j%15?6:11;
          L(42,Y(j),42+r,Y(j),dim,1.5);L(282-r,Y(j),282,Y(j),dim,1.5);
          if(j%15===0){
            W(18,Y(j),j,dim,17);
            if(j&&j<45)L(54,Y(j),270,Y(j),steel,1.5,true);
          }
        }
        for(const x of [122,202])L(x,35,x,174,dim,1.5,true);
        L(42,Y(p),282,Y(q),blue,5);C(42,Y(p),7,blue,ink);C(282,Y(q),7,blue,ink);
        C(162,Y((p+q)/2),7,bg,blue,3);
        W(82,188,p+" mm",blue,17);W(242,188,q+" mm",blue,17);
        for(let j=0;j<2;j++){
          const x=122+80*j,h=Y((p*(2-j)+q*(1+j))/3),y=70+77*j;
          R(x-17,9,34,25,steel,ink);W(x,21,j?"B":"A",ink,17);
          L(x-11,37,x+11,37,ink,3);C(x,h,4,bg,blue);
          if(tested){
            const duration=t[j]-lag,part=clamp(elapsed/duration,0,1);
            const yy=40+(h-40)*(1-Math.abs(2*part-1));
            L(x,40,x,part<.5?yy:h,mint,2);
            if(part>=.5){L(x,h,x,yy,blue,2.5);C(x,h,4,mint,bg)}
            if(part<1)C(x,yy,4,ink,bg);
            else if(elapsed<t[j])R(x-15,2,30*(elapsed-duration)/lag,4,mint);
          }
          L(304,y,462,y,dim,1.5);L(X(j?b:a),y-36,X(j?b:a),y+7,gold,2,true);
          if(tested){
            L(X(elapsed),y-33,X(elapsed),y+4,dim,1.5);
            const u=X(t[j]);if(elapsed+1e-7>=t[j])P([[u-9,y],[u-4,y+6],[u,y-29],[u+5,y+5],[u+10,y]],mint,2.6);
          }
          W(383,y+21,(j?"B  ":"A  ")+(j?b:a)+" μs",gold,17);
        }
        W(383,15,tested?"t = "+F(elapsed)+" μs":"t = ? μs",dim,17);
      }
    };
  });


  kit.field("ripple-tank","水流に運ばれた波の中心を探す",v=>{
    const [l,r,top]=[[-80,120,80],[-230,170,210],[-150,150,190]][v];
    const edges=(x,y,d)=>{const c=100*Math.sqrt(d);return [x-c,x+c,y+c]};
    return {
      prompt:"原点で円形波が生じ、1 s 後の x の両端は "+l+"、"+r+" mm、最高点は y＝"+top+" mm です。水流は一様で、右と上を正とします。浅水波の速さ √(gh)、g＝10 m/s² を使い、流速と水深を復元してください。",
      hint:"円の中心は水流と共に動き、半径は水に対する波の速さで決まります。左右の中点と半径から横の流速と水深を、最高点から縦の流速を求めます。",
      why:"円形波は各方向へ同じ速さで広がりますが、岸から見た前縁の速さは上流と下流で異なります。右端だけの記録から、流速が増えたのか水深が増したのか判別できますか。",
      axes:[{label:"右向きの流速（mm/s）",choices:range(-40,40,10),start:4,rail:true},{label:"上向きの流速（mm/s）",choices:range(-40,40,10),start:4,rail:true},{label:"水深（mm）",choices:range(.5,4.5,.25),start:6,rail:true}],
      gesture:"中央の流速の矢印は斜めにも動かせます。右で底板を上下に動かします。水面に触れた後、0.5 秒後と 1 秒後の円を左の金色の線と比べます。",
      action:"水面に触れる",
      aim(x,y,_,g){
        if(g.x<205)return null;
        return g.x<387?[[0,pick((x-296)/16+4,9)],[1,pick((100-y)/16+4,9)]]:[2,pick(((y-26)/30-.5)*4,17)];
      },
      judge([x,y,d]){
        const [a,b,h]=edges(x,y,d),ok=Math.abs(l-a)+Math.abs(b-r)+Math.abs(h-top)<1e-8;
        return [ok,"x の両端 "+F(a)+"、"+F(b)+" mm。最高点は y＝"+F(h)+" mm。"+(ok?"3 本の境界線を同時に再現できました。":Math.abs(b-a-r+l)>1e-8?"波の直径が違います。水深を変えると水に対する波の速さが変わります。":Math.abs(a-l)>1e-8?"大きさは合っています。中心を左右の境界の中央に移してください。":"左右の境界は合っています。図の上下方向の流速を調整してください。")];
      },
      motion:{ms:3200,labels:["原点に円波を起こす","0.5 秒後の波面を記録","1 秒後の波面を重ねる"]},
      draw({L,A,C,R,P,W,blue,gold,mint,bg,dim,steel,ink},[x,y,d],tested,replay=1){
        const X=a=>106+.32*a,Y=b=>100-.32*b;
        R(16,11,180,178,"#132f48",steel);
        L(24,100,188,100,steel,1.5);L(106,17,106,182,steel,1.5);
        for(const a of [l,r])L(X(a),17,X(a),182,gold,1.8,true);
        L(22,Y(top),190,Y(top),gold,1.8,true);
        C(106,100,4,ink);
        if(tested){
          if(replay>=.5){
            C(X(x/2),Y(y/2),16*Math.sqrt(d),"none",blue,2);
            C(X(x/2),Y(y/2),3,blue);
          }
          const u=X(replay*x),v=Y(replay*y),r=32*replay*Math.sqrt(d);
          L(106,100,u,v,dim,2);L(u,v,u+r,v,mint,1.5,true);
          C(u,v,r,"none",mint,2);C(u,v,3,mint);
        }
        for(let j=-4;j<=4;j++){
          L(232,100+16*j,360,100+16*j,j?steel:dim,1.5);
          L(296+16*j,36,296+16*j,164,j?steel:dim,1.5);
        }
        C(296,100,4,dim);A(296,100,296+1.6*x,100-1.6*y,mint,4);C(296+1.6*x,100-1.6*y,7,mint,bg);
        W(296,181,"("+x+", "+y+")",ink,17);
        R(402,26,53,30*d,"#205984",steel,0);L(403,26,454,26,blue,3);
        R(393,22+30*d,71,10,gold);W(429,181,d+" mm",ink,17);
      }
    };
  });


  kit.field("mirror","広がりのある光源を円形の的に集める",v=>{
    const [s,E,d,p]=[[.02,2,.8,8],[.025,1,1.5,9],[.04,4,2,9]][v];
    const image=(r,a)=>[r*s,E*a*a/4];
    return {
      prompt:"近軸近似で凹面鏡を使います。入射光の円すいの半頂角の正接は "+s+"、放射照度は "+E+" W/cm² です。反射損失はありません。曲率と開口を調整してください。目標は焦点面の光点の直径が "+d+" cm、合計出力が "+p+"π W。",
      hint:"全出力は円形開口の面積で決まります。凹面鏡の焦点距離は曲率半径の半分です。鏡面から焦点面までの距離と光の半頂角で光点の半径が分かります。",
      why:"広がりのある光源では方向ごとに焦点面の異なる位置に集まります。入射角の範囲を保って曲率半径を 2 倍にすると、光点の面積と平均放射照度はどう変わりますか。",
      axes:[{label:"曲率半径（cm）",choices:range(30,70,2),start:2,rail:true},{label:"開口の直径（cm）",choices:range(2,8,.5),start:5,rail:true}],
      gesture:"下で青い曲率中心を動かし、鏡の前の金色の遮光板を上下に動かして開口径を変えます。照射後に焦点面で外側の光線を確認できます。縦方向を拡大しています。",
      action:"集光する",
      aim(x,y,_,g){return g.x>=363?[1,pick((Math.abs(100-y)/6.5-2)*2,13)]:g.y>=136?[0,pick(((411-x)/5-30)/2,21)]:null},
      judge([r,a]){
        const [q,w]=image(r,a),ok=Math.abs(q-d)+Math.abs(w-p)<1e-8;
        return [ok,"光点の直径 "+F(q)+" cm、出力 "+F(w)+"π W。"+(ok?"光点の大きさも合計出力も合いました。":Math.abs(q-d)>1e-8?"先に焦点距離を調整してください。開口径で変わるのは受け取る合計出力です。":"光点の大きさは合っています。円形開口の面積と出力の比を調べてください。")];
      },
      motion:{ms:2900,labels:["光束の縁をたどる","凹面鏡で反射","焦点面の光斑を測る"]},
      draw({L,C,P,R,W,blue,gold,mint,ink,dim,steel,bg},[r,a],tested,replay=1){
        const cx=411-5*r,fx=411-2.5*r,h=6.5*a,k=6.5*r*s;
        L(25,100,447,100,steel,2,true);
        for(const i of [-1,1]){
          const c=i<0?blue:mint;
          for(const z of [-.7,.7]){
            const y=100+h*z;
            const edge=411-5*(r-Math.sqrt(r*r-(h*z/13)**2)),start=y-i*(edge-31)*s*2.6;
            const enter=tested?Math.min(2*replay,1):1,exit=Math.max(0,2*replay-1);
            L(31,start,31+(edge-31)*enter,start+(y-start)*enter,c,1.8);
            if(tested&&exit>0){
              const x=edge+(fx-edge)*exit,u=y+(100+i*k-y)*exit;
              L(edge,y,x,u,c,2.2);C(x,u,3,c);
            }
          }
          R(385,i<0?20:100+h,17,80-h,gold,bg);
        }
        P(line(36,t=>[411-5*(r-Math.sqrt(r*r-(12*t-6)**2)),22+156*t]),ink,6);
        if(tested&&replay===1){
          L(fx,100-k,fx,100+k,mint,6);C(fx,100,4,ink);
          W(92,15,"P="+F(E*a*a/4)+"π W",gold,17);W(217,15,"d="+F(r*s)+" cm",mint,17);
        }
        L(52,172,270,172,steel,5);L(cx,100,cx,172,dim,1.5,true);C(cx,172,9,blue,ink);
        W(326,175,"R="+r+" cm",blue,17);W(324,28,"Ø "+a+" cm",gold,17);
      }
    };
  });


  kit.field("critical-angle","水面から光が出る 2 つの円を復元する",v=>{
    const [gap,a,b]=[[3,8,12],[5,10,15],[4,9,12]][v];
    const liquids=[[1.25,"5/4"],[4/3,"4/3"],[Math.sqrt(2),"√2"],[1.5,"3/2"],[5/3,"5/3"]];
    const radii=(i,h)=>[h,h+gap].map(z=>z/Math.sqrt(liquids[i][0]**2-1));
    const edge=i=>24+135/Math.sqrt(liquids[i][0]**2-1);
    return {
      prompt:"液面下の同じ鉛直線上に点光源が 2 つあり、間隔は "+gap+" cm です。空気の屈折率は 1 です。液面から光が出る円の半径は上の光源、下の光源の順に "+a+"、"+b+" cm です。液体と上の光源の深さを求めてください。",
      hint:"円の端が臨界角に対応し、sin θ＝1/n です。半径は深さと tan θ の積です。2 つの半径の差から先に何を求められますか。",
      why:"円の外側にも光は届きますが、全反射します。両光源を同じ距離だけ下げると、2 つの円の半径の差は変わりますか。",
      axes:[{label:"液体の屈折率",choices:liquids.map((l,i)=>[i,l[1]]),start:1},{label:"上の光源の深さ（cm）",choices:range(2,18),start:3,rail:true}],
      gesture:"左槽の液面の白い輪をドラッグし、この光がちょうど液面に沿って出る液体を選びます。中央の二灯を動かして深さを調整します。右図の白い破線が目標です。",
      action:"液面を照らす",
      aim(x,y,_,g){
        if(g.x<224){
          if(g.x<85||g.y>92)return null;
          const hit=g.y<=54?x:24+(x-24)*135/Math.max(45,169-Math.max(y,34));
          return [0,liquids.reduce((k,_,j)=>Math.abs(edge(j)-hit)<Math.abs(edge(k)-hit)?j:k,0)];
        }
        if(g.x>297||g.y<17||g.y>175)return null;
        if(g.first)g.offset=(y-31)/5.9>g.values[1]+gap/2?gap:0;
        return [1,pick((y-31)/5.9-g.offset-2,17)];
      },
      judge([i,h]){
        const [r,s]=radii(i,h),ok=Math.abs(r-a)+Math.abs(s-b)<1e-8;
        return [ok,"半径 "+F(r)+"、"+F(s)+" cm。"+(ok?"円の大きさと半径の差が合いました。":Math.abs(s-r-b+a)>1e-8?"半径の差が違います。先に液体を探してください。":r<a?"液体は合っています。両光源をさらに深くしてください。":"液体は合っています。光源を液面に近づけてください。")];
      },
      motion:{ms:3150,labels:["光を垂直に入れる","法線から外側へ掃引","臨界角での円周を描く"]},
      draw({L,P,C,R,W,A,blue,gold,dim,bg,steel,ink,mint},[i,h],tested,replay=1){
        const n=liquids[i][0],theta=Math.asin(1/n);
        const liquid="rgba(64,150,211,"+(.12+.05*i)+")";
        R(10,34,205,144,liquid,steel);L(10,34,215,34,blue,2);
        L(24,34,24,169,dim,1.5,true);
        for(let j=0;j<5;j++){
          L(24,169,edge(j),34,steel,1.4,true);C(edge(j),34,4,bg,dim);
        }
        L(24,169,edge(i),34,mint,3);A(edge(i),34,edge(i)+14,34,mint,2);
        P(line(24,u=>[24+43*Math.sin(theta*u),169-43*Math.cos(theta*u)]),gold,2);
        C(24,169,6,gold,ink);C(edge(i),34,7,"none",ink,2.5);
        W(59,16,"n = "+liquids[i][1],ink,18);
        W(114,188,tested?"θc = "+F(theta*180/pi)+"°":"θc = ?",gold,17);
        R(228,31,57,145,liquid,steel);L(228,31,285,31,mint,2.5);
        for(let j=1;j<=23;j++)L(231,31+5.9*j,j%5?235:242,31+5.9*j,dim,1.3);
        L(258,31,258,171,dim,1,true);L(258,31+5.9*h,258,31+5.9*(h+gap),ink,3.5);
        W(258,188,h+" cm",blue,17);
        const radii0=radii(i,h);
        C(383,96,84,bg,steel);C(383,96,2.6,dim);
        for(const d of [a,b])for(let u=0;u<12;u++){
          P(line(3,z=>[383+2.6*d*Math.cos((u+.52*z)*pi/6),96+2.6*d*Math.sin((u+.52*z)*pi/6)]),ink,1.6);
        }
        [h,h+gap].forEach((d,j)=>{
          const c=j?gold:blue;
          C(258,31+5.9*d,6,c,ink);
          if(tested){
            const r=2.6*(replay===1?radii0[j]:d*Math.tan(replay*theta));
            if(r>0)C(383,96,r,"none",c,2.4);
          }
        });
      }
    };
  });


  kit.field("fizeau-light-speed","記録から抜けた歯車の暗点を補う",v=>{
    const [D,N,a,b]=[[7500,500,60,100],[6000,1000,50,70],[6000,750,10,30]][v],X=f=>41+3.35*f;
    const spacing=c=>c*1e8/(2*D*N),position=(c,k)=>(k+.5)*spacing(c);
    return {
      prompt:"歯の数は "+N+" 枚で、歯と隙間の幅は同じです。鏡までの距離は "+D+" m です。静止から加速し、冒頭の記録が抜けた可能性があります。最初に記録された隣り合う暗点は毎秒 "+a+"、"+b+" 回転です。光速と記録から抜けた暗点の数を求めてください。",
      hint:"隣り合う暗点では戻り光のずれが歯 1 ピッチ分増えます。歯数、回転数の差、往復時間の積が 1 になります。最初の暗点は半ピッチです。",
      why:"暗点が 1 つだけでは何回目の遮光か分かりません。歯数を 2 倍にして鏡までの距離を半分にすると、暗点の列はどう動きますか。",
      axes:[{label:"光速（10⁸ m/s）",choices:range(1.5,3,.1),start:6,rail:true},{label:"抜けた暗点の数",choices:range(0,5),start:3}],
      gesture:"青い 3 番目の暗点を動かして列を伸縮します。金線は記録した回転数です。下で抜けた回数を選び、試験後に透過光の曲線を確認します。",
      action:"回転を再現",
      aim(x,y,_,g){
        if(g.y>=145)return [1,pick((x-61)/71,6)];
        const trial=((x-41)/(3.35*2.5*spacing(1))-1.5)*10;
        const first=((g.x-41)/(3.35*2.5*spacing(1))-1.5)*10;
        if(g.y<72||g.y>131||first<-1.5||first>16.5)return null;
        return [0,pick(trial,16)];
      },
      judge([c,k]){
        const x=position(c,k),y=position(c,k+1),ok=Math.abs(x-a)+Math.abs(y-b)<1e-8;
        return [ok,"予測した暗点は毎秒 "+F(x)+"、"+F(y)+" 回転です。"+(ok?"暗点の間隔も順番も合いました。":Math.abs(y-x-b+a)>1e-8?"暗点の間隔が違います。まず光速を変えてください。":x>a?"間隔は合っていますが、抜けた回数が多過ぎます。":"間隔は合っています。最初の記録より前にまだ暗点があります。")];
      },
      motion:{ms:3950,labels:["静止時は隙間が重なる","往復中のずれを観察","暗点の順番を照合"]},
      draw({L,P,C,R,W,mint,dim,ink,blue,gold,bg,steel},[c,k],tested,replay=1){
        const df=spacing(c),rate=120*replay;
        for(let j=0;j<=120;j+=20){
          const x=X(j);L(x,34,x,107,steel,1);W(x,127,j,dim,17);
        }
        L(X(0),102,X(120),102,dim,2);
        for(const f of [a,b])L(X(f),19,X(f),109,gold,3,true);
        if(tested){
          // Two rows of slots, compared at emission and return.
          const pitch=rate/df,shift=Math.abs(pitch-Math.round(pitch))<1e-9?0:40*(pitch-Math.floor(pitch));
          for(let j=0;j<5;j++){
            const x=128+40*j;
            R(x,5,20,5,blue,"none",0);R(x+shift,12,20,5,mint,"none",0);
          }
          const pts=[];
          for(let i=0;i*df/2<=rate;i++)pts.push([X(i*df/2),i%2?102:35]);
          const h=35+134*Math.abs(rate/df-Math.round(rate/df));
          pts.push([X(rate),h]);
          P(pts,mint,2.5);C(X(rate),h,5,mint,bg);
        }
        for(let j=0;position(c,j)<=120;j++){
          const x=X(position(c,j));
          C(x,102,j===2?8:5,j===2?blue:ink,bg);
          if(tested&&position(c,j)<=rate+1e-8&&(j===k||j===k+1))C(x,102,11,"none",gold,2);
        }
        for(let i=0;i<=5;i++){
          const x=61+71*i;R(x-25,151,50,32,i===k?blue:bg,steel);
          W(x,167,i,i===k?bg:ink,18);
        }
      }
    };
  });


  kit.field("fresnel-diffraction","直線の刃による回折の基準点を合わせる",v=>{
    const [wave,a,b]=[[500,-.75,.25],[625,-.25,1.25],[400,-.9,-.1]][v],X=x=>180+76*x;
    const detail=x=>240+148*x;
    const width=z=>Math.sqrt(wave*z/2000);
    // Half-plane Fresnel intensity, tabulated by midpoint quadrature. The
    // registration test uses the exact scale rather than the plotted samples.
    const dark=[.25],lit=[.25],step=.005;
    let c=0,s=0;
    for(let j=1;j<=2400;j++){
      const theta=pi*((j-.5)*step)**2/2;
      c+=step*Math.cos(theta);s+=step*Math.sin(theta);
      dark.push(((.5-c)**2+(.5-s)**2)/2);lit.push(((.5+c)**2+(.5+s)**2)/2);
    }
    const intensity=u=>(u<0?dark:lit)[Math.round(Math.abs(u)/step)];
    return {
      prompt:wave+" nm の平面波を、左を遮る刃に当てます。スクリーン距離を z として w＝√(λz/2) です。刃とスクリーンを動かし、幾何学的な影の縁から左右に w 離れた二点を条件に合わせます。"+[
        "二点は原点を挟んで 1 mm 離れています。影の側の点から原点までの距離は光の当たる側の 3 倍です。",
        "二点は原点を挟んで 1.5 mm 離れ、光の当たる側の点の方が影の側の点より原点から 1 mm 遠くなります。",
        "二点とも原点の左にあり、間隔は 0.8 mm です。原点から二点までの距離の和は 1 mm です。"
      ][v],
      hint:"まず原点に対する位置から、距離を符号付きの座標に直します。二点の中点は刃の投影、間隔の半分が w です。スクリーン距離はどの長さの二乗に比例するかな？",
      why:"平面波では刃をずらすと回折像全体が移動し、スクリーン距離を変えると縞の尺度が変わります。波長を半分にするとき、2 つの基準点を保つにはどうしますか。",
      axes:[{label:"刃の位置（mm）",choices:range(-1,1,.05),start:20,rail:true},{label:"スクリーン距離（m）",choices:range(.4,2.4,.1),start:10,rail:true}],
      gesture:"下の拡大目盛りで両端をなぞると、中点で刃を、半幅の二乗でスクリーン距離を調整します。上の青い刃と右の緑の台で個別に修正できます。走査後に白い点と金色の線を比べます。",
      action:"影の端を走査",
      aim(x,y,_,g){
        const index=d=>pick((d-.4)*10,21);
        if(g.first){
          if(g.y>=10&&g.y<=48&&g.x>=18&&g.x<=X(g.values[0])+26)g.knife=true;
          else if(g.y>=143&&g.x>=9&&g.x<=471)g.foot=detail;
          else if(g.x>=26&&g.x<=334&&g.y>=53&&g.y<143)g.foot=X;
          else if(g.x>345&&g.x<=474&&g.y>=18&&g.y<143)g.screen=true;
        }
        if(g.knife)return [0,pick(20+20*g.values[0]+(x-g.x)/11,41)];
        if(g.screen)return [1,pick(index(g.values[1])+(y-g.y)/10,21)];
        if(!g.foot)return null;
        if(Math.abs(x-g.x)<17)return [[0,20+20*g.values[0]],[1,index(g.values[1])]];
        const unit=g.foot(.05)-g.foot(0),read=u=>Math.round((u-g.foot(0))/unit)/20;
        const a=read(g.x),b=read(x);
        const z=2000*((a-b)/2)**2/wave;
        return [[0,pick(20+10*(a+b),41)],[1,index(z)]];
      },
      judge([x,z]){
        const w=width(z),ok=Math.abs(x-w-a)+Math.abs(x+w-b)<1e-8;
        return [ok,"2 つの基準点 "+F(x-w)+"、"+F(x+w)+" mm。"+(ok?"影の端と回折の尺度が合いました。":Math.abs(2*x-a-b)>1e-8?"まず刃を 2 本の目盛りの中央に動かしてください。":2*w>b-a?"回折像が広過ぎます。スクリーンを近づけてください。":"回折像が狭過ぎます。スクリーンを遠ざけてください。")];
      },
      motion:{ms:3250,labels:["影の中から測る","幾何光学の影の縁を通る","回折の尺度を確認"]},
      draw({L,A,P,C,R,W,blue,gold,dim,steel,ink,mint,bg},[x,z],tested,replay=1){
        const u=X(x),w=width(z),Y=t=>134-59*t;
        R(29,15,u-29,24,steel,dim);L(u,12,u,43,blue,5);L(u,43,u,134,blue,1.5,true);
        L(28,134,332,134,dim,2);L(28,Y(1),332,Y(1),steel,1,true);
        if(tested)for(const q of [a,b])L(X(q),45,X(q),134,gold,2,true);
        else{
          const left=X(x-w),right=X(x+w);
          L(left,99,right,99,ink,2);
          for(const q of [left,right]){
            L(q,84,q,118,ink,2);
            C(q,99,6,steel,ink);
          }
          C(u,99,7,blue,bg);
          for(let j=-15;j<=15;j++)L(X(j/10),130,X(j/10),134,dim,1);
        }
        if(tested){
          const head=replay<.5?-1.95+(x+1.95)*2*replay:x+(1.95-x)*(2*replay-1);
          P(line(360,t=>{
            const k=(1.95+head)*t-1.95;
            return [X(k),Y(intensity((k-x)/w))];
          }),mint,2.4);
          const xx=X(head),yy=Y(intensity((head-x)/w));
          L(xx,134,xx,yy,mint,1.5);C(xx,yy,4,mint,bg);
          for(const d of [-1,1]){
            if(head<x+d*w)continue;
            const px=X(x+d*w);
            C(px,Y(intensity(d)),5,ink,bg);
          }
        }
        // 兩支弧臂按 w² 正比於 z 展開，屏架的中心始終在刀口投影下方。
        const frame=(d,k)=>[407+k*68*width(d),41+(d-.4)*42];
        R(343,31,128,107,bg,steel);
        for(const k of [-1,1]){
          P(line(44,r=>frame(.4+2*r,k)),dim,1.8);
          for(let j=0;j<=20;j++)C(...frame(.4+j/10,k),j%5?1.5:2.5,dim);
        }
        L(407,35,407,132,blue,1.5,true);
        L(...frame(z,-1),...frame(z,1),mint,5);
        C(...frame(z,-1),5,mint,ink);C(...frame(z,1),5,mint,ink);
        W(407,16,z+" m",ink,17);
        // An expanded central ruler lets small screens address a 0.05 mm
        // division without having to hit the narrower waveform samples.
        R(10,144,460,51,"#142941",steel,6);
        L(18,157,462,157,dim,1.5);
        for(let i=-30;i<=30;i++){
          const p=detail(i/20);
          L(p,157,p,i%5?162:168,i%5?dim:ink,1.4);
          if(i%10===0&&Math.abs(i)<30)W(p,181,i/20,ink,17);
        }
        const left=clamp(detail(x-w),18,462),right=clamp(detail(x+w),18,462);
        L(left,151,right,151,mint,2.5);C(detail(x),151,5,blue,bg);
        for(const dir of [-1,1]){
          const p=dir<0?left:right;
          if(Math.abs(x+dir*w)>1.5)A(p-dir*15,151,p+dir*5,151,ink,2);
          else C(p,151,6,bg,ink,2);
        }
        W(439,181,"mm",dim,17);
      }
    };
  });

})(window.ProbeLab);
