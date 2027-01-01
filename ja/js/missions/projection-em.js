/* S applications use the displayed lower and upper readings, never a
   scenario key or a hidden source precision. The original numerical
   predictions remain available independently. */
(function(kit){
  "use strict";
  const {axis,choice,line,rail,pad,handle}=kit.inquiry;
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,abs,min,max,sin,cos,sqrt,hypot,round}=Math,rad=PI/180;
  const num=(x,n=2)=>String(+x.toFixed(n)),pm=(x,n=2)=>(+x.toFixed(n)>0?"+":"")+num(x,n);
  // Keep the value and its unit together at the smallest phone width.
  const quantities=s=>s.replace(/(\d) (?=(?:mΩ|mm|μT|ms|μC|Hz|m\/s|kΩ|pg|N|J|V)(?![a-z]))/g,"$1\u00a0");
  const readings=(...items)=>items.map(s=>s.replace(/ /g,"\u00a0")).join("   ");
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
    return handle([k],x,y,a=>{a[k]=1-a[k];return a;},color,{tap:true,name,mark:false});
  }

  function sweep(a,h,t){return a+(h-a)*t;}
  function indexed(n,m,f){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)if(f(i,j))return [i,j];
    throw Error("empty control space");
  }
  const extremes=c=>c.rows.map(q=>q.ys[0]);
  const wrap=d=>((d%360)+360)%360,turn=d=>wrap(d+180)-180;
  const polar=(x,y,r,d)=>point(x,y,r,d*rad);
  function arrow(x,y,r,d,col){A(x,y,...polar(x,y,r,d),col,3);}
  function petals(cx,cy,r,n,start){
    C(cx,cy,r,"#132b43",steel,2);
    for(let i=0;i<n;i++){
      const t=rad*(start+360*i/n);
      L(...point(cx,cy,r-(i%6?5:10),t),...point(cx,cy,r,t),i%6?steel:dim,1.8);
    }
  }

  // Equally spaced contacts on a winding cable, measured along the copper.
  function along(last,points){
    const arc=[0];
    for(let i=1;i<points.length;i++)arc.push(arc.at(-1)+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
    return list(last,k=>{
      const d=arc.at(-1)*k/last;
      let i=1;
      while(i+1<arc.length&&d>arc[i])i++;
      return points[i].map((v,j)=>sweep(points[i-1][j],v,(d-arc[i-1])/(arc[i]-arc[i-1])));
    });
  }

  kit.consequence.add("resistors","1回転を2枚のヒーターに配分",c=>{
    const [a,b]=extremes(c),[qa,qb]=[[1,2],[2.5,1.5],[4,3]][c.round];
    const part=i=>(i+1)/72,volts=j=>j/10;
    const heat=(i,j)=>[part(i)*volts(j)**2/a,(1-part(i))*volts(j)**2/b];
    // A displayed 2.100 J can lie just outside the 5% window.
    const joules=(q,u)=>num(q,abs(abs(q-u)-.05*u)<=.0005+1e-8?4:3);
    const error=(i,j)=>{const [u,v]=heat(i,j);return max(abs(1-u/qa),abs(1-v/qb));};
    const sector=list(70,i=>polar(108,97,78,5*i-85)),pos=j=>33+4.58*j;
    const label=i=>(i+1)+" / 72",supply=j=>num(volts(j),1)+" V";
    const example=indexed(70,90,(i,j)=>error(i,j)<=.05+1e-8);
    return {
      ask:quantities("抵抗の小さい方を A、大きい方を B につなぐ。切替盤は毎秒1回転し、1枚ずつ通電する。上端から時計回りに境目を動かそう。青は A、金色は B の区間だ。下の電源端子も動かし、1回転の発熱量を A は "+qa+" J、B は "+qb+" J にしよう。許容差は各 5%。"),
      hint:"同じ電圧を交互にかける。各発熱量と抵抗値の積は電圧の2乗と通電時間の積に等しい。まず2つの積を足し、次に青を1周のどれだけにするか考えよう。",
      axes:[axis("A の通電目盛り数",70,0,label),axis("共通の電圧",90,0,supply)],example,
      draw([i,j],t){
        const end=part(i),q=heat(i,j);
        petals(108,97,84,72,-90);
        const disk=f=>polar(108,97,70,360*f-90);
        for(const [start,stop,col,fill]of [[0,end,blue,"#164a67"],[end,1,gold,"#63482d"]])
          P([[108,97],...curve(72,u=>disk(sweep(start,stop,u)))],col,2,fill,true);
        for(let k=0;k<72;k++){
          const d=5*k-90;
          L(...polar(108,97,k%6?65:59,d),...polar(108,97,71,d),dim,1.2);
        }
        L(108,97,...sector[i],ink,3);
        L(108,97,...disk(t%1),mint,2.2);port(108,97);
        for(const [n,goal,col]of [[0,qa,blue],[1,qb,gold]]){
          const y=23+85*n,k=+(t%1>=end);
          W(335,y,(n?"B  ":"A  ")+joules(q[n],goal)+" J",col,17);
          R(225,y+16,216,28,"#112a3d",steel,4);
          if(q[n]>0)R(228,y+19,209*min(1,q[n]/(goal*1.5)),22,n?"#70532c":"#245980","none",3);
          S(234,y+30,432,y+30,12,7,k===n&&j?mint:col);
          L(228+209/1.5,y+12,228+209/1.5,y+49,ink,2.2);
        }
        W(335,182,supply(j),mint,17);
        strip(33,216,pos(90),216,90,10);
        L(33,206,pos(90),206,steel,5);L(33,206,pos(j),206,mint,4);
      },
      grips:()=>[rail(0,sector,blue),rail(1,line(90,33,206,pos(90),206),mint)],
      live:([i,j])=>readings("A "+(i+1)+"/72",supply(j),"Q(A) "+joules(heat(i,j)[0],qa)+" J","Q(B) "+joules(heat(i,j)[1],qb)+" J"),
      judge([i,j]){
        const [u,v]=heat(i,j),ok=error(i,j)<=.05+1e-8;
        return {ok,note:ok?"電圧を保つと、各発熱量と抵抗値の積を足した値は一定になる。境目を動かすと2枚の発熱量の合計は変わる。":
          !j||min(u/qa,v/qb)>1.05||max(u/qa,v/qb)<.95?"まず共通の電圧を変えよう。目標の発熱量にそれぞれの抵抗値を掛けて足すと、この1秒間に必要な電圧の2乗が分かる。":
          u/qa>v/qb?"それぞれの目標に対して A の取り分が多すぎる。青を短くすると B の時間も長くなるよ。":
          "A の取り分が少ない。青を長くしてから電圧を微調整しよう。両方とも許容範囲に入れる。"};
      }
    };
  },"2通りのつなぎ方を測ろう。同じ電源で交互に同じ熱量を得るには、どちらに長く通電する？");

  kit.consequence.add("electrostatic-induction","誘導された電荷で2軸の力計をつり合わせる",c=>{
    const [q1,q2]=extremes(c),[fx,fy]=[[.8,-.6],[-.75,1],[1.2,.9]][c.round];
    const base=hypot(fx,fy),dist=j=>j+7,phi=i=>i*10;
    const place=(i,j)=>polar(120,120,4*dist(j),-phi(i)),field=grid(35,19,place);
    const force=(i,j,k)=>{
      const magnitude=(2*k-1)*90*q1*q2/dist(j)**2;
      return [fx+magnitude*cos(phi(i)*rad),fy+magnitude*sin(phi(i)*rad)];
    };
    const degrees=i=>phi(i)+"°",size=j=>dist(j)+" cm",polarity=k=>k?"−":"+";
    const goal=Math.atan2(fy,fx)/rad;
    const example=[wrap(round(goal/10)*10)/10,round(sqrt(90*q1*q2/base))-7,0];
    return {
      ask:quantities("2つの q′ の大きさを点電荷に使い、小さい方を正として中心に固定する。別の外力も働く。右を正として水平に "+pm(fx)+" N、上を正として鉛直に "+pm(fy)+" N。外側の球を動かし、右下を押すと正負を切り替えられる。中心に働く合力を外力の 15% 以下にしよう。"),
      hint:"同符号は反発し、異符号は引き合う。角度は右から上に向けて測る。電荷の単位を μC、距離を cm とすると、クーロン力の大きさは両電荷の大きさの積を90倍して距離の2乗で割った値だ。向きを決め、外力の大きさから距離を考えよう。",
      axes:[axis("外球の方位",35,0,degrees),axis("球の間隔",19,0,size),choice("外球の符号",["＋","−"])],
      example,
      draw([i,j,k],t){
        const [x,y]=place(i,j),[u,v]=force(i,j,k),col=k?blue:red;
        for(let r=8;r<=24;r+=4)C(120,120,r*4,"none",steel,1.4);
        for(let n=0;n<12;n++)L(120,120,...polar(120,120,105,n*30),steel,1.2);
        L(120,120,x,y,col,2.5,true);
        C(120,120,12,red);W(120,120,"+",bg,19);
        C(x,y,14,bg,col,3.5);
        const h=min(55/max(base,hypot(u-fx,v-fy)),70/(hypot(u,v)||1));
        L(278,92,436,92,steel,1.5);L(357,23,357,160,steel,1.5);
        A(357,92,357+h*fx,92-h*fy,gold,4.4);
        A(357,92,357+h*(u-fx),92-h*(v-fy),col,3.5);
        A(357,92,357+h*u,92-h*v,mint,2.3);
        port(357,92);
        W(311,184,degrees(i)+"  "+size(j),ink,17);
        W(311,214,"ΣF  "+num(hypot(u,v),3)+" N",mint,17);
        C(424,197,21,bg,col,3);
        L(414,197,434,197,col,3);if(!k)L(424,187,424,207,col,3);
      },
      grips:([,,k])=>[pad(0,1,field,mint),toggle(2,424,197,k?blue:red,"外球の符号")],
      live:([i,j,k])=>{const [u,v]=force(i,j,k);return readings(polarity(k)+q2+" μC",degrees(i),size(j),"ΣF "+num(hypot(u,v),3)+" N ("+num(100*hypot(u,v)/base,1)+"%)");},
      judge([i,j,k]){
        const [u,v]=force(i,j,k),ok=hypot(u,v)<=.15*base+1e-8;
        return {ok,note:ok?"合力は十分に小さい。外球の符号を変え、中心を挟んで反対側に移すと中心が受ける力はどうなる？":
          abs(turn(phi(i)-goal-180*k))>9?"まず向きを見よう。金色は外力で、静電気力はその反対向きにしたい。同符号なら外球を中心のどちら側に置く？":
          hypot(u-fx,v-fy)>base?"静電気力が強すぎる。球を離そう。距離が2倍になると力は4分の1になる。":"静電気力が弱い。球を近づけ、緑の合力の矢印を見よう。"};
      }
    };
  },"誘導された電荷を2種類記録しよう。同じ大きさの点電荷を使うとき、符号を変えると力はどう変わる？");

  kit.consequence.add("wire-resistivity","2本の導線の短絡箇所を探す",c=>{
    const [a,b]=extremes(c),[left,right]=[[50,120],[100,60],[170,150]][c.round];
    const ab=left+right,ac=left+b-right,path=(i,j)=>[a*i/40+b*j/40,a*i/40+b*(40-j)/40];
    const upper=[[44,85],[76,85],[117,36],[218,36],[259,85],[291,85]];
    const lower=curve(72,u=>[44+247*u,154+50*sin(PI*u)**2]);
    const wireA=along(40,upper),wireB=along(40,lower),fraction=k=>2.5*k+"%";
    return {
      ask:quantities("抵抗が小さい導線を A、大きい方を B とし、どちらも一様とする。2本を結ぶのは抵抗ゼロの短絡線1本だけ。残りの端を開放したとき、A₀ から B₀ は "+ab+" mΩ、A₀ から B₁ は "+num(ac,2)+" mΩ。短絡線の両端を動かそう。各導線の左端からの長さを最も近い 2.5% 刻みで選ぶ。"),
      hint:"どちらの測定でも A は同じ区間を通る。B は左と右に分かれ、両区間を足すと導線1本になる。新しい測定値を足して B 全体の抵抗を引くと何が残る？",
      axes:[axis("短絡線の A 端",40,0,fraction),axis("短絡線の B 端",40,40,fraction)],example:[round(40*left/a),round(40*right/b)],
      draw([i,j],t){
        const [x,y]=wireA[i],[u,v]=wireB[j],r=path(i,j);
        P(upper,steel,9);P(lower,steel,9);
        P(wireA.slice(0,i+1),blue,6);P(wireB.slice(0,j+1),gold,6);P(wireB.slice(j),violet,6);
        for(const wire of [wireA,wireB])for(const [k,[x,y]]of wire.entries())if(!(k%4))dot(x,y,ink,2.6);
        P([[x,y],[x,120],[u,120],[u,v]],mint,3);
        for(const [y,k]of [[85,"A"],[154,"B"]]){
          W(18,y,k+"₀",dim,16);W(317,y,k+"₁",dim,16);
        }
        for(const [k,col]of [gold,violet].entries()){
          const h=57+119*k;
          W(402,h-20,k?"A₀ → B₁":"A₀ → B₀",col,17);
          W(402,h+12,num(r[k],2)+" mΩ",ink,16);
        }
      },
      grips:()=>[rail(0,wireA,blue),rail(1,wireB,gold)],
      live:([i,j])=>readings("A "+fraction(i),"B "+fraction(j),...path(i,j).map((x,k)=>(k?"A₀→B₁ ":"A₀→B₀ ")+num(x,3)+" mΩ")),
      judge([i,j]){
        const ok=equal(a*i/40,left,a/80)&&equal(b*j/40,right,b/80);
        return {ok,note:ok?"B 側だけ動かすと一方の値が増え、他方が減る。A 側だけ動かすと両方とも増えるか、両方とも減る。":
          !equal(a*i/40,left,a/80)?"まず2つの値の和を見よう。B のどこに短絡しても、和には B 全体と A の左側2本分の抵抗が含まれる。":
          "A 側は合った。初めの測定値から丸める前の A 左側の抵抗を引き、B 全体の抵抗で割ろう。"};
      }
    };
  },"2本の異なる導線を選び、それぞれ全長の抵抗を記録しよう。途中で短絡したら両端から位置を探せる？");

  kit.consequence.add("lorentz","左右のイオン検出器を並べる",c=>{
    const radii=extremes(c),opening=[60,90,120][c.round],direction=k=>k?1:-1;
    const orbit=(k,i)=>{
      const a=5*i*rad,r=4.16*radii[k];
      return [240+direction(k)*(22+r*(1-cos(a))),188-r*sin(a)];
    };
    const tracks=[0,1].map(k=>list(27,i=>orbit(k,i)));
    const height=(k,i)=>radii[k]*sin(5*i*rad),error=(i,j)=>height(0,i)-height(1,j);
    const match=(i,j)=>5*(i+j)===opening&&abs(error(i,j))<=2.4+1e-8;
    const degrees=i=>5*i+"°";
    return {
      ask:quantities("正イオンの2つのビームが左右の磁場に上向きに入る。磁束密度の大きさは変えない。左は半径が小さく磁場は紙面の奥向き、右は逆向き。検出器を円弧上で動かそう。外向きに曲がる角度の合計を "+opening+"°、2点の高さの差を 2.4 mm 以内にしよう。"),
      hint:"磁場で左右に曲がるときの半径が違う。上向きの初速から θ だけ曲がると高さは r sin θ。大きい半径の方が大きく曲がる必要があるかな？ 90° を越えたときの高さにも注目しよう。",
      axes:[axis("左の検出器",27,0,degrees),axis("右の検出器",27,0,degrees)],example:indexed(27,27,match),
      draw([i,j],t){
        L(240,49,240,220,steel,1.5,true);
        W(90,23,"⊗   "+radii[0]+" mm",blue,17);
        W(390,23,"⊙   "+radii[1]+" mm",gold,17);
        W(240,23,"Σ  "+5*(i+j)+"°",mint,18);
        const a=orbit(0,i),b=orbit(1,j);
        L(...a,240,a[1],blue,1.6,true);L(...b,240,b[1],gold,1.6,true);
        L(240,a[1],240,b[1],mint,3.2);
        L(35,188,445,188,steel,1.3);
        for(const [k,n,col]of [[0,i,blue],[1,j,gold]]){
          const arc=tracks[k],q=arc[n];
          P(arc,dim,2.5);
          if(n)P(arc.slice(0,n+1),col,4);
          for(let h=0;h<=27;h+=3)dot(...arc[h],dim,2);
          for(const d of [-1,1])L(...q,...polar(...q,d*12,direction(k)*n*5),col,4);
          arrow(...q,24,-90+direction(k)*5*n,col);
          A(arc[0][0],226,arc[0][0],193,ink,2.3);
          dot(...orbit(k,t*n),ink,3.5);
          W(k?376:104,216,num(height(k,n),2)+" mm",col,17);
        }
      },
      grips:()=>[rail(0,tracks[0],blue),rail(1,tracks[1],gold)],
      live:([i,j])=>readings(degrees(i)+" + "+degrees(j)+" = "+degrees(i+j),"Δh "+pm(error(i,j),3)+" mm"),
      judge([i,j]){
        const ok=match(i,j);
        return {ok,note:ok?"接線の向きは回転角で決まるが、高さには半径も関係する。角度の合計を等分したら高さの差は広がる？":
          5*(i+j)!==opening?"磁場が逆向きなので、ビームは左右に開いていく。まず角度を足し、片方を1目盛り減らしてもう一方に回してみよう。":
          error(i,j)>0?"左の検出器が高い。左の回転角を1目盛り減らし、右を1目盛り増やして高さの差を見よう。":
          "右の検出器が高い。右の半径が大きいので、回転角の一部を左に回してみよう。"};
      }
    };
  },"半径の違う2本の軌跡を比べよう。左右に曲がるとき、同じ高さの接線は必ず左右対称になる？");

  kit.consequence.add("compass-field","合成磁場を変えて磁針のトルクを見る",c=>{
    const [a,b]=extremes(c),angle=(a+b)/2,u=[4,8,12][c.round];
    const mode=["合成磁場に沿って安定につり合う","時計回りのトルクが最大になる","反時計回りのトルクが最大になる"][c.round];
    const offset=[0,-90,90][c.round],cross=j=>5*j*sin((b-a)*rad);
    const portion=u/(5*sin((b-a)*rad));
    const azimuth=j=>a+Math.atan2(cross(j),100-5*j+5*j*cos((b-a)*rad))/rad;
    const moment=(i,j)=>sin((azimuth(j)-5*i)*rad);
    const disk=list(71,i=>polar(108,116,91,5*i-90)),chord=list(20,j=>polar(357,114,7.4*(j-10),angle));
    const degrees=i=>5*i+"°",pct=j=>5*j+"%",selected=round(portion);
    return {
      ask:quantities("測った2方位に沿ってコイルで磁場を作る。小さい偏角を A、大きい偏角を B とし、磁束密度の大きさの和を 100 μT に保つ。右図は合成ベクトルの先端の軌跡を拡大したもの。B の割合を変え、A に垂直な成分を "+u+" μT に最も近づけよう。左の磁針を回し、"+mode+"ようにしよう。最も近い 5° 刻みを使う。"),
      hint:"緑の弧の矢印はトルクの向き、τ は今の合成磁場での最大トルクを 100% とした値だ。垂直成分は B の磁束密度に2方位の差の正弦を掛けた値。割合を決めたら A と B の成分を足そう。磁針は合成磁場に沿うと安定し、90° ずれるとトルクが最大になる。赤い端の方位は真北から時計回りに測り、トルクも時計回りを正とする。",
      axes:[axis("試験用の磁針の方位",71,49,degrees),axis("B コイルの割合",20,0,pct)],
      example:[round(wrap(azimuth(selected)+offset)/5)%72,selected],
      draw([i,j],t){
        petals(108,116,99,72,-90);
        for(const [v,col]of [[a,blue],[b,gold]])L(108,116,...polar(108,116,85,v-90),col,2.2,true);
        const [x,y]=disk[i],d=5*i-90;
        // Arc length encodes signed torque relative to its maximum for
        // this field. Positions use clockwise bearings measured from north.
        const tau=moment(i,j),span=68*tau;
        if(abs(span)>.1){
          const start=d+14*Math.sign(tau),tip=start+span,tail=tip-Math.sign(tau)*min(13,abs(span));
          P(curve(12,t=>polar(108,116,55,sweep(start,tail,t))),mint,3.2);
          A(...polar(108,116,55,tail),...polar(108,116,55,tip),mint,3.2);
        }
        P([[108,4],[103,15],[113,15]],ink,1,ink,true);
        P([[x,y],polar(108,116,8,d+90),polar(108,116,8,d-90)],red,1.5,red,true);
        L(108,116,...polar(108,116,-68,d),dim,4);
        port(108,116);
        for(const [k,col]of [[0,blue],[20,gold]]){
          const u=chord[k];
          L(357,114,...u,col,4);port(...u,col);
          W(...polar(357,114,k?98:-98,angle),k?"B":"A",col,17);
        }
        for(const [k,h]of chord.entries())L(...h,...polar(...h,k%5?4:9,angle+90),ink,1.5);
        W(265,175,"A  "+(100-j*5)+"%",blue,16);
        W(429,26,"B  "+5*j+"%",gold,16);
        W(279,220,"B⊥  "+num(cross(j),2)+" μT",mint,17);
        W(107,228,degrees(i),ink,16);
      },
      grips:()=>[rail(0,disk,red),rail(1,chord,mint)],
      live:([i,j])=>readings("B "+pct(j),"B⊥ "+num(cross(j),3)+" μT",degrees(i),"τ "+pm(100*moment(i,j),2)+"%"),
      judge([i,j]){
        const ok=equal(j,portion,.5)&&abs(turn(5*i-azimuth(j)-offset))<=2.5+1e-8;
        return {ok,note:ok?"同じ合成磁場で、磁針が安定することも大きく回されることもある。違いは磁針と合成磁場のなす角だ。":
          !equal(j,portion,.5)?"まず右側を合わせよう。2回の磁針の読みの差がなす角だ。方位角をそのまま重み付きで足すことはできない。":
          !c.round?"成分は合った。トルクがゼロに近くなる向きは2つある。赤い端を合成磁場に向けたときが安定だ。":
          "成分は合った。時計回りのトルクを正とする。合成磁場の向きから 90° ずらし、赤い端が初めから指定方向に回るようにしよう。"};
      }
    };
  },"磁針の赤い端の方位を2つ記録しよう。その2方向にコイルで磁場を作って割合を変えると、試験用の磁針はどう回る？");

  kit.consequence.add("mutual-induction","窓を開いた時間だけ電荷を通す",c=>{
    const [a,b]=extremes(c),T=[8,10,12][c.round],extra=[6,-6,6][c.round],goal=T*(a+b)/2+extra;
    const begin=i=>i/4,width=j=>4+j/2;
    function flow(i,j){
      const l=min(10-begin(i),width(j)),h=min(width(j)-l,10);
      return a*l+b*h;
    }
    const X=t=>24+16*t,Y=v=>188-7*v,at=i=>begin(i)+" ms",length=j=>width(j)+" ms";
    const knee=(i,j)=>[X(begin(i)+width(j)/2),151-sqrt(132**2-(8*width(j))**2)];
    return {
      ask:quantities("2つの二次電圧を小さい順に、初めの 10 ms ずつ続けて再生する。その後はゼロ。窓が開いた間だけ 1 kΩ に電圧をかける。青い支点で窓全体を動かし、金色の関節で幅を調整しよう。開くのは "+T+" ms だけ。通過する正味の電荷の目標は "+pm(goal)+" μC。"),
      hint:"1 kΩ では 1 V ごとに 1 mA が流れる。各電流に窓内の時間を ms で掛けると符号付きの μC になる。窓が2区間にまたがっている間は、1 ms 後ろにずらすと前半が後半に 1 ms 入れ替わる。",
      axes:[axis("窓の左端の時刻",40,0,at),axis("窓を開く時間",24,0,length)],
      example:[round(4*(10-T/2+extra/(b-a))),2*(T-4)],
      draw([i,j],t){
        const l=X(begin(i)),r=X(begin(i)+width(j)),h=knee(i,j);
        P([[l,151],h,[r,151]],gold,5);
        L(l,151,r,151,mint,2.8,true);
        R(l,157,r-l,64,"#193b48","none",0);
        L(l,149,l,220,blue,2);L(r,149,r,220,gold,2);
        dot(r,151,gold,5);
        L(X(0),Y(0),X(26),Y(0),dim,1.6,true);
        for(const [k,col]of [[0,blue],[1,gold]]){
          const x=X(10*k),z=X(10*k+10),y=Y(k?b:a);
          P([[x,Y(0)],[x,y],[z,y],[z,Y(0)]],col,2.5);
          const left=max(x,l),right=min(z,r);
          if(right>left){
            for(let g=left;g<right;g+=7)L(g,Y(0),g,y,col,1.6);
            L(left,y,right,y,col,4);
          }
        }
        strip(24,225,440,225,52,10);
        W(395,31,at(i),blue,17);W(395,68,"Δt  "+length(j),gold,17);
        W(395,104,pm(flow(i,j))+" μC",mint,17);
      },
      grips:([i])=>[rail(0,line(40,X(0),151,X(10),151),blue),rail(1,list(24,j=>knee(i,j)),gold)],
      live:([i,j])=>readings(at(i)+" → "+(begin(i)+width(j))+" ms","Δt "+length(j),pm(flow(i,j))+" μC"),
      judge([i,j]){
        const ok=equal(width(j),T)&&equal(flow(i,j),goal);
        return {ok,note:ok?"通った電荷は、窓を開いている間の電流のグラフで囲まれる符号付きの面積だ。異符号なら前後の電荷が一部打ち消し合う。":
          !equal(width(j),T)?"金色の関節を上げるほど両端が近づく。まず窓を開く時間を合わせよう。":
          begin(i)+T>20?"窓の最後が2つのパルスから外れた。ゲートが開いていても、その間の電流はゼロになる。":
          flow(i,j)<goal?"正味の電荷が小さい。後ろにずらし、電圧の高い後半を長く入れよう。":
          "正味の電荷が大きい。幅を保って前にずらし、電圧の低い前半を長く入れよう。"};
      }
    };
  },"異なる二次電圧を2つ、符号も含めて記録しよう。短時間だけ電流を通すと、順番によって結果は変わる？");

  kit.consequence.add("em-spectrum","2つの反射波から速度を求める",c=>{
    const [a,b]=extremes(c),[x,y]=[[4,3],[3,4],[0,5]][c.round];
    // The readout is autoranged in decimal frequency decades. Both
    // wavelengths remain the actual measured values in millimetres.
    const band=w=>10**Math.ceil(Math.log10(4000/w));
    const A0=band(a)*[1,-1,.5][c.round],B0=band(b)*[.5,1,-1][c.round];
    const u=a*A0/2000,v=b*B0/2000,east=(x*u-y*v)/5,north=(y*u+x*v)/5;
    const pos=(i,j)=>[120+4.2*(i-23),119-4.2*(j-20)],dots=grid(46,40,pos);
    const velocity=d=>pm(d)+" m/s";
    const shift=(i,j)=>[400*((i-23)*x+(j-20)*y)/a,400*(-(i-23)*y+(j-20)*x)/b];
    return {
      ask:quantities("A は短い波長、B は長い波長を使う。物体からレーダーに向かう単位ベクトルは東、北の成分で ("+x+", "+y+")/5 と ("+(-y)+", "+x+")/5。反射波の周波数のずれはそれぞれ "+pm(A0)+"、"+pm(B0)+" Hz。速度の矢印を動かそう。右が東、上が北で、各成分を最も近い 1 m/s 刻みで選ぶ。"),
      hint:"低速での反射波のドップラーシフトは、レーダー方向の速度を2倍して波長で割った値。近づくときが正だ。mm を m に直し、2方向の速度を求めよう。両方向は直交するので、それぞれの単位ベクトルに速度成分を掛けて足せばよい。",
      axes:[axis("東向きの速度",46,19,i=>velocity(i-23)),axis("北向きの速度",40,16,j=>velocity(j-20))],
      example:[23+round(east),20+round(north)],
      draw([i,j],t){
        R(12,12,216,214,"#132b41",steel,4);
        for(let n=-20;n<=20;n+=5){
          L(...pos(23+n,0),...pos(23+n,40),n?steel:dim,1.2);
          L(...pos(0,20+n),...pos(46,20+n),n?steel:dim,1.2);
        }
        const freqs=shift(i,j),end=pos(i,j);
        for(const [k,l,h,col]of [[0,x,y,blue],[1,-y,x,gold]]){
          const p=((i-23)*l+(j-20)*h)/5;
          const foot=pos(23+l*p/5,20+h*p/5);
          L(...foot,...end,col,1.6,true);
          L(120,119,...foot,col,3);
          A(120,119,120+14*l,119-14*h,col,2.1);
          W(353,40+k*88,(k?"B   ":"A   ")+(k?b:a)+" mm",col,17);
          W(353,69+k*88,pm(freqs[k],2)+" Hz",ink,18);
        }
        A(120,119,...end,mint,3.8);port(120,119);
        W(353,210,"("+pm(i-23)+", "+pm(j-20)+") m/s",mint,17);
      },
      grips:()=>[pad(0,1,dots,mint)],
      live:([i,j])=>readings("("+pm(i-23)+", "+pm(j-20)+") m/s",...shift(i,j).map((z,k)=>(k?"B ":"A ")+pm(z,2)+" Hz")),
      judge([i,j]){
        const ok=equal(i-23,east,.5)&&equal(j-20,north,.5);
        return {ok,note:ok?"各局が測るのは1つの射影だけ。速度を丸めると、そこから求めた周波数のずれに少し差が出る。短波長側で特に大きい。":
          shift(i,j).some((u,k)=>u*(k?B0:A0)<0)?"一方の局で近づく向きと遠ざかる向きが逆だ。周波数のずれの符号から射影の向きを決めよう。":
          "各周波数のずれに波長を掛けて2で割ろう。射影は丸めずに合成し、東と北の成分を求めてから目盛りに合わせよう。"};
      }
    };
  },"異なる波長を2つ記録しよう。同じ物体から2種類の波が反射するとき、速度の変化に敏感なのはどちらの波長？");

  kit.consequence.add("spectroscopy","2層のフィルターで2本の線を調整",c=>{
    const [a,b]=extremes(c).map(w=>w/500),[short,long]=[[.8,.8],[1.05,.95],[1.15,1.25]][c.round];
    const liquid=(long*b-short*a)/(b*b-a*a),coating=short*a-liquid*a*a;
    const depth=i=>i/25,mm=i=>num(depth(i))+" mm";
    const optical=(i,j,u)=>u*depth(i)+depth(j)/u;
    const aux=i=>34+i*4.8,rotor=list(32,j=>polar(110,157,60,180+5.625*j));
    return {
      ask:quantities("測った2本のスペクトル線でフィルターを試そう。上のピストンで液層の厚さを変え、下の膜を回して膜厚を選ぶ。吸光度は短波長側が "+short+"、長波長側が "+long+"。どちらの厚さも最も近い 0.04 mm 刻みにしよう。"),
      hint:"左上は液層だけ、右は2層を通した結果を示す。波長を 500 nm で割った値を u とする。1 mm 当たりの吸光度は液層では u、膜では 1/u で、両者を足す。各目標吸光度にそれぞれの u を掛けてから差を取ると、どちらの効果が消える？",
      axes:[axis("液層の厚さ",32,0,mm),axis("膜の厚さ",32,0,mm)],example:[round(25*liquid),round(25*coating)],
      draw([i,j],t){
        R(25,21,172,45,"#142c43",dim,5);
        R(34,24,aux(i)-34,39,"#14495d","none",1);
        // Follow the two rays through just the liquid, before the film.
        for(const [u,y,col]of [[a,32,blue],[b,56,gold]]){
          const tint=f=>{
            const light=10**(-u*depth(i)*f);
            return "#"+[1,3,5].map((k,t)=>round(sweep([25,58,78][t],parseInt(col.slice(k,k+2),16),light)).toString(16).padStart(2,"0")).join("");
          };
          L(9,y,34,y,col,3.2);
          if(i)for(let s=0;s<12;s++)
            L(sweep(34,aux(i),s/12),y,sweep(34,aux(i),(s+1)/12)+.3,y,tint((s+.5)/12),3.2);
          L(aux(i),y,209,y,tint(1),3.2);
        }
        L(aux(i),18,aux(i),68,blue,6);
        strip(34,71,aux(32),71,32,4);
        for(let n=0;n<32;n++){
          const outer=k=>polar(110,157,59,180+5.625*k);
          const inner=k=>polar(110,157,56-k,180+5.625*k);
          P([outer(n),outer(n+1),inner(n+1),inner(n)],n%4===0?gold:steel,1.2,"#73572f",true);
        }
        L(110,157,...rotor[j],gold,3);port(110,157);
        W(110,185,mm(i),blue,17);W(110,214,mm(j),gold,17);
        for(const [k,u,col]of [[0,a,blue],[1,b,gold]]){
          const y=22+109*k,D=optical(i,j,u);
          W(347,y,num(u*500,1)+" nm   D "+num(D,3),col,17);
          L(244,y+30,451,y+30,steel,11);
          L(244,y+30,244+207*10**-D,y+30,col,8);
          W(347,y+62,"T   "+num(100*10**-D,2)+"%",ink,16);
        }
      },
      grips:()=>[rail(0,line(32,aux(0),44,aux(32),44),blue),rail(1,rotor,gold)],
      live:([i,j])=>readings(mm(i)+" + "+mm(j),"D "+num(optical(i,j,a),3)+" / "+num(optical(i,j,b),3)),
      judge([i,j]){
        const ok=equal(depth(i),liquid,.02)&&equal(depth(j),coating,.02);
        return {ok,note:ok?"液層は長波長を、膜は短波長をよく吸収する。吸光度 D は2層の値を足し、透過率 10⁻ᴰ は掛け合わせる。":
          !equal(depth(i),liquid,.02)?"2つの式にそれぞれ u を掛けると膜厚の係数が 1 にそろう。差を取ると液層の厚さと2つの u の2乗差の積が残る。":
          "液層は最も近い目盛りに合った。膜厚を求めるには、丸める前の液層の厚さをどちらかの式に代入しよう。"};
      }
    };
  },"波長の異なる線を2本記録しよう。透過率を両方とも同じにするには吸収層が1種類で足りる？");

  kit.consequence.add("bohr-hydrogen","水素の2本の線で光電子を選別",c=>{
    const [lo,hi]=extremes(c),remain=[0,25,50][c.round],fraction=[25,50,75][c.round];
    const n=i=>i+1,binding=i=>13.6/n(i)**2,energy=(i,h)=>h-binding(i);
    const first=list(10,i=>i).find(i=>energy(i,lo)>0&&energy(i,lo)>=lo*remain/100);
    const edge=energy(first,lo)+fraction*(hi-lo)/100,barrier=j=>j/10;
    const radius=i=>19+4.8*i,spot=i=>polar(92,78,radius(i),-45),X=q=>26+41*q;
    const volts=j=>num(barrier(j),1)+" V";
    return {
      ask:quantities("別の水素原子に水素の光を1種類ずつ当てて電離させる。電子を動かし、どちらの光でも電離できる最小の共通の n を選ぼう。"+(remain?"低エネルギー側の電子に残す運動エネルギーの下限は光子のエネルギーの "+remain+"%。":"")+"下の板を動かし、低い方の運動エネルギーから2つの差の "+fraction+"% だけ上に障壁を置こう。電圧は最も近い 0.1 V 刻みを使う。"),
      hint:"円は準位を表し、半径は実際の比率と異なる。各水素原子は光子を1個吸収する。n からの電離に 13.6/n² eV を使い、残りが電子の運動エネルギーになる。光子1個のエネルギーが小さい方で最小の n を求め、2つの運動エネルギーの差を見よう。正面から逆電圧 1 V を越えるには 1 eV が必要だ。",
      axes:[axis("光を受ける水素原子",10,0,i=>"n = "+n(i)),axis("阻止電圧",100,0,volts)],
      example:[first,round(10*edge)],
      draw([i,j],t){
        for(let k=0;k<=10;k++)C(92,78,radius(k),"none",k===i?blue:steel,k===i?3:1.1);
        C(92,78,5,red);L(...spot(0),...spot(10),blue,1.8);
        W(205,30,"n = "+n(i),blue,17);
        W(348,30,num(binding(i),3)+" eV",ink,17);
        for(const [k,h,col]of [[0,lo,gold],[1,hi,blue]]){
          const y=167+k*24,E=energy(i,h),stop=barrier(j);
          W(281,72+k*41,h+" → "+(E>0?num(E,3):"—")+" eV",col,17);
          W(426,72+k*41,E<=0?"—":E>stop?"→":"↩",col,22);
          L(26,y,X(10.3),y,steel,2.2);
          if(E>0){
            L(26,y,X(E),y,col,5);dot(X(E),y,col,4);
          }
        }
        L(X(barrier(j)),153,X(barrier(j)),212,mint,4);
        strip(26,213,X(10),213,100,10);
        W(405,139,volts(j),mint,16);
      },
      grips:()=>[rail(0,list(10,spot),blue),rail(1,line(100,X(0),203,X(10),203),mint)],
      live:([i,j])=>readings("n "+n(i),[lo,hi].map(q=>energy(i,q)>0?num(energy(i,q),3)+" eV":"—").join(" / "),volts(j)),
      judge([i,j]){
        const ok=i===first&&equal(barrier(j),edge,.05);
        return {ok,note:ok?"2つの光子は同じ電離エネルギーを負担する。逆電圧で速い電子を通し、遅い電子を引き返させることができる。":
          i<first?"低エネルギーの光ではまだ十分な運動エネルギーを得られない。光を受ける原子の電子をもっと外側に置こう。":
          i>first?"どちらも電離できるが、もっと低い準位でも条件を満たせる。1つ内側を試そう。":
          "準位は合った。差の指定割合だけを使うと、低い方の運動エネルギーを足し忘れる。そこを出発点にしよう。"};
      }
    };
  },"水素が2回放った光子のエネルギーを比べよう。別の水素原子に当てると、より低い準位から電子を出せるのはどちら？");

  kit.consequence.add("mass-energy","2本の光の束の系はどれだけ重いか",c=>{
    const [a,b]=extremes(c),target=[24,44,68][c.round],aim=[0,30,-35][c.round];
    const phi=i=>5*i-180,half=j=>5*j-90;
    const mass=j=>2*sqrt(a*b)*abs(sin(half(j)*rad));
    const steps=list(18,h=>abs(mass(18+h)-target)),best=min(...steps);
    const shift=j=>Math.atan2((b-a)*sin(half(j)*rad),(a+b)*cos(half(j)*rad))/rad;
    const heading=(i,j)=>turn(phi(i)+shift(j));
    const gap=18+steps.indexOf(best);
    const ray=(i,j,k,r=63)=>polar(125,120,r,180-phi(i)-(k?1:-1)*half(j));
    const turret=list(71,i=>polar(125,120,105,180-phi(i)));
    const degrees=q=>pm(q,abs(abs(turn(q-aim))-3)<=.05+1e-8?3:1)+"°";
    return {
      ask:quantities("測った2種類の蓄積エネルギーを2本の光の束に置き換える。内側の光源を動かして対称に開閉し、系の不変質量を "+target+" pg に最も近づけよう。2本は入れ替えてよい。外側の輪で全運動量の向きを "+degrees(aim)+"に合わせよう。許容差は ±3°。右を 0° とし、反時計回りを正とする。"),
      hint:"測った質量の増加分を a、b とする。光子自体の静止質量はゼロだが、2本のなす角が 2θ なら系の不変質量は 2√(ab) と sin θ の積だ。全運動量は光の進行方向で長さの比が a 対 b の2つのベクトルの和になる。",
      axes:[axis("光束の中心方向",71,0,i=>degrees(phi(i))),axis("金色の光の偏角",36,18,j=>degrees(half(j)))],
      example:[round((aim-shift(gap)+180)/5),gap],
      draw([i,j],t){
        petals(125,120,108,72,0);
        C(125,120,63,"none",dim,1.5);
        L(125,120,...turret[i],mint,2.2,true);
        const arrowDir=heading(i,j),p=hypot((a+b)*cos(half(j)*rad),(b-a)*sin(half(j)*rad));
        for(const [k,u,col]of [[0,a,blue],[1,b,gold]]){
          const h=ray(i,j,k,63),v=ray(i,j,k,10);
          const off=half(j)?[0,0]:polar(0,0,k?3.5:-3.5,90-phi(i));
          A(h[0]+off[0],h[1]+off[1],v[0]+off[0],v[1]+off[1],col,2.6+2*u/b);
          dot(sweep(h[0],v[0],t)+off[0],sweep(h[1],v[1],t)+off[1],col,3.6);
        }
        L(125,120,...polar(125,120,94,-aim),dim,2,true);
        arrow(125,120,88*p/(a+b),-arrowDir,mint);port(125,120);
        W(350,32,"2θ = "+2*abs(half(j))+"°",ink,19);
        W(350,75,"M   "+num(mass(j),2)+" pg",gold,18);
        W(350,120,"|p| / c   "+num(p)+" pg",blue,17);
        W(350,165,"∠p  "+degrees(arrowDir),mint,18);
        L(267,205,436,205,steel,9);
        L(267,205,267+169*(mass(j)/(a+b))**2,205,gold,8);
        L(436,205,436-169*(p/(a+b))**2,205,mint,8);
      },
      grips:([i])=>[rail(0,turret,mint),rail(1,list(36,j=>ray(i,j,1)),gold)],
      live:([i,j])=>readings("2θ = "+2*abs(half(j))+"°","M "+num(mass(j),3)+" pg","|p|/c "+num(hypot((a+b)*cos(half(j)*rad),(b-a)*sin(half(j)*rad)),2)+" pg","∠p "+degrees(heading(i,j))),
      judge([i,j]){
        const near=equal(abs(mass(j)-target),best),ok=near&&abs(turn(heading(i,j)-aim))<=3+1e-8;
        return {ok,note:ok?"光源全体を回しても系の不変質量は変わらない。2本が同じ向きなら全運動量は最大で不変質量はゼロ。角度を付けると運動量の一部が打ち消し合う。":
          !near?"まず内側の輪で目標に近い隣り合う2つの開き角を比べよう。正面から向かい合うとき不変質量は最大になる。":
          "開き角は合った。エネルギーが違うので全運動量は大きい方の金色の光に寄る。開き角を保って外側の輪を回し、緑の矢印を破線に合わせよう。"};
      }
    };
  },"2種類の蓄積エネルギーで質量がどれだけ増えるか測ろう。全て光にしたとき、同じ向きと向かい合う向きで系の不変質量は同じかな？");
})(window.ProbeLab);
