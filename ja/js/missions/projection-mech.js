/* A new instrument uses the two ends of the pupil's measured range.
   The low and high rows refer to displayed y, not the original list. */
(function(kit) {
  "use strict";
  const {axis,choice,line}=kit.inquiry;
  // Match the largest touch hit radius of the 480-unit diagram. Releasing
  // a carried part far beyond the apparatus leaves the old setting intact.
  const rail=(index,points,color,reach=34)=>({...kit.inquiry.rail(index,points,color),reach});
  const pad=(i,j,points,color,reach=34)=>({...kit.inquiry.pad(i,j,points,color),reach});
  const {L,C,R,P,W,A,S,mint,gold,blue,red,violet,dim,steel,ink,bg}=kit.art.tools;
  const {abs,min,max,hypot,sqrt,sin,cos,PI}=Math;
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
  // A close miss must not appear exactly on an inclusive mark. Keep
  // ordinary measurements compact, adding digits only near a boundary.
  function reading(value,goal,limit,d=2){
    const ok=within(value-goal,limit);
    let shown=n(value,d);
    while(d<8&&within(shown-goal,limit)!==ok)shown=n(value,++d);
    return shown;
  }
  const result=(ok,note)=>({ok,note});
  // One valid classroom configuration. All other settings are judged on physics,
  // never against this witness.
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

  kit.consequence.add("terminal-velocity","二つの風洞でパラシュートを選別",c=>{
    const [a,b]=c.rows.map(q=>q.ys[0]),[left,right]=[[1.2,-.6],[-1.4,.6],[.5,1.6]][c.round];
    const flow=i=>4+.25*i,share=j=>15+2*j;
    const axes=[scale("送風機の総風量",48,4,flow,"m³/s"),scale("左の管への分配",35,31,share,"%")];
    const drift=([i,j])=>[flow(i)*share(j)/100-a,flow(i)*(100-share(j))/100-b];
    const valid=q=>within(drift(q)[0]-left,.25)&&within(drift(q)[1]-right,.25);
    const blower=arc(48,369,115,77,135,405),divider=seq(35,j=>[14+2.2*share(j),204]);
    return {
      ask:text("管の断面は各 1 m²。遅い傘を左に置きます。送風リングと下の仕切りを動かし、定速で 1 秒後に横線へ。左 @0 m、右 @1 m、許容差は各 0.25 m。上が正です。",left,right),
      hint:"傘は空気に対して測定した速さで沈みます。上昇させるには毎秒何 m の上向きの風が要りますか？仕切りは配分だけを変えます。",
      axes,example:example(axes,valid),grips:()=>[rail(0,blower),rail(1,divider,gold)],
      draw([i,j],t){
        const d=drift([i,j]),[u,v]=divider[j];
        for(const h of [0,1]){
          const x=69+110*h,color=h?blue:violet,target=h?right:left,p=d[h]*t;
          const height=109-26*p,y=max(58,min(159,height));
          R(x-47,34,94,141,bg,steel,9);
          L(x-44,109,x+44,109,dim,1,true);
          const band=109-26*target;
          for(const s of [-1,1])L(x+s*43,band-6.5,x+s*43,band+6.5,ink,4);
          L(x-45,band,x+45,band,ink,2,true);
          W(x,17,reading(d[h],target,.25,3)+" m",color,17);
          for(const z of [-1,1])A(x+34*z,165,x+34*z,165-6*(d[h]+(h?b:a)),color,2.4);
          P(arc(16,x,y-9,16,180,360),color,2,steel,true);
          P([[x-16,y-9],[x,y],[x+16,y-9]],color,1.5);
          R(x-7,y-5,14,10,color,bg,2);
          if(height!==y)A(x+22,109,x+22,p>0?42:167,ink,3);
        }
        P([[14,204],[14,182],[234,182],[234,204]],dim,2);
        L(14,204,u,v,violet,8);L(u,v,234,204,blue,8);
        L(124,177,u,v,gold,3);ticks(divider,5,6);
        R(241,181,30,27,steel,dim,4);A(270,195,232,195,mint,3);
        W(124,228,share(j)+"%   /   "+(100-share(j))+"%",gold,16);
        W(369,16,n(flow(i))+" m³/s",mint,18);
        C(369,115,51,steel,dim);
        for(let h=0;h<5;h++){
          const r=rad(72*h+18*flow(i)*t);
          P([[369,115],[369+30*cos(r),115+30*sin(r)],[369+46*cos(r+.43),115+46*sin(r+.43)],[369+26*cos(r+.9),115+26*sin(r+.9)]],blue,1,bg,true);
        }
        dial(blower,i,369,115,mint,4);
        W(369,218,text("左 @0 ／ 右 @1",left,right),ink,16);
      },
      live:q=>text("地面から見た変位は左 @0 m、右 @1 m。",...drift(q).map((v,i)=>reading(v,i?right:left,.25,3))),
      judge(q){
        const [x,y]=drift(q),e=x+y-left-right,ok=valid(q);
        return result(ok,ok?"仕切りで一方に増やした分だけ他方が減ります。二つの変位の和を決めるのは総風量です。":
          !within(e,.5)?e>0?"二つの変位の和が大きすぎます。仕切りを動かせば和は減りますか？":"変位の和が小さすぎます。二つの終端速度を足して、必要な風量を考えます。":
          "傘の高さの差を比べます。仕切りを左へ動かすとどちらの上昇気流が弱まりますか？");
      }
    };
  },"同じ速さの上向きの風で、一方の傘が上がり他方が下がることはありますか？");

  kit.consequence.add("newton3","氷上の台の二つの取っ手",c=>{
    const [F,G]=c.rows.map(q=>q.ys[0]*[60,80,40,75][q.x]);
    const [north,spin]=[[.27,0],[-.38,18],[.57,-14]][c.round];
    const shift=i=>.07*(i-20),angle=j=>4*(j-18);
    const axes=[scale("左の取っ手の北へのずれ",40,1,shift,"m"),scale("右の取っ手に加わる力の向き",36,3,angle,"°")];
    const lift=j=>G*sin(rad(angle(j))),moment=([i,j])=>lift(j)-shift(i)*F;
    const valid=q=>within(lift(q[1])/100-north,.05)&&within(moment(q)-spin,5);
    const side=seq(40,i=>[79,120-70*shift(i)]),turn=arc(36,219,120,88,72,-72);
    return {
      ask:text("氷上の 100 kg の台を引き、二人は元の加速度の大きさを保ちます。小さい方が左の取っ手を移して右に引き、他方は右の向きを調整。台の北向き加速度を @0±0.05 m/s²、台の中心まわりの合トルクを @1±5 N·m に。右が 0°、反時計回りが正です。",north,spin),
      hint:"真上から見て上が北です。質量と加速度の積から各人の力を求めます。台への力は同じ大きさで逆向きです。右の取っ手は中心から東へ 1 m。台を南北に加速するのは右の力の南北成分だけです。",
      axes,example:example(axes,valid),grips:()=>[rail(0,side),rail(1,turn,gold)],
      draw([i,j],t){
        const center=[149,120],a=rad(angle(j)),k=.60*(.5+.5*t);
        R(76,14,149,212,steel,dim,16);
        for(const x of [111,187])R(x-4,25,8,190,bg,dim,4);
        for(const x of [79,149,219])L(x,24,x,216,dim,1,true);
        L(79,120,219,120,ink,1.6,true);C(...center,6,ink,bg,2);
        L(149,18,219,18,dim,1.5);L(149,14,149,22,ink,1.5);L(219,14,219,22,ink,1.5);
        R(163,10,42,17,bg);W(184,18,"1 m",ink,16);
        track(side,i,mint,5,9);
        P(turn,steel,6);ticks(turn,3,7);
        L(219,120,...turn[j],dim,4);
        const arrow=(x,y,u,v,color)=>{
          L(x,y,x-u*k,y-v*k,color,2,true);
          C(x-u*k,y-v*k,4,bg,color,2);
          A(x,y,x+u*k,y+v*k,color,4);
        };
        arrow(...side[i],F,0,mint);arrow(219,120,G*cos(a),-G*sin(a),gold);
        C(219,120,6,steel,gold,2);
        W(392,17,text("右 @0°",angle(j)),gold,16);
        W(392,44,text("左 @0 m",n(shift(i))),mint,16);
        W(392,80,text("北向き"),dim,16);
        W(392,105,reading(lift(j)/100,north,.05,3)+" m/s²",ink,18);
        W(392,143,text("合トルク"),dim,16);
        W(392,169,reading(moment([i,j]),spin,5)+" N·m",ink,18);
        W(392,215,text("実線は台への力"),dim,16);
      },
      live:q=>text("台は北向きに @0 m/s²、反時計回りのトルクは @1 N·m。負の値は逆向きです。",reading(lift(q[1])/100,north,.05,3),reading(moment(q),spin,5)),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"一対の力の一方は台、他方は人に働きます。左の取っ手を移すと合力が同じでも回り方が変わります。":
          !within(lift(q[1])/100-north,.05)?"まず右の取っ手を見ます。人と台の間の一対の力のうち、台の合力に含めるのはどの矢印ですか？":
          moment(q)>spin?"反時計回りのトルクが大きすぎます。右へ引くなら、中心の北と南のどちらで時計回りのトルクが増えますか？":"反時計回りのトルクが足りません。右向きの力を保ち、左の取っ手を中心の南に移すとどう回りますか？");
      }
    };
  },"氷上で人が台を引きます。人の加速度から台が受ける力を求めるには、ほかに何が必要ですか？");

  kit.consequence.add("apparent-weight","エレベーターのはかりにばねを取り付ける",c=>{
    const [low,high]=c.rows.map(q=>q.ys[0]),limit=[13,19,25][c.round];
    const turns=i=>i+3,bias=j=>120+10*j;
    const axes=[axis("ばね 1 本の有効巻数",31,0,i=>String(turns(i))),choice("支えるばね",["1 本","2 本を並列"],1),scale("電磁石の補助力",42,0,bias,"N")];
    const deflection=([i,k,j])=>[low,high].map(F=>max(0,F-bias(j))*turns(i)/(80*(k+1)));
    const valid=q=>within(deflection(q)[0]-5,1.2)&&within(deflection(q)[1]-limit,1.2);
    const coil=(i,k)=>[49+59*k,219-5.3*turns(i)];
    const rack=seq(1,k=>seq(31,i=>[...coil(i,k),i,k])).flat();
    const contact=line(42,171,219,447,219);
    return {
      ask:text("二つの運転を再現します。クリップでばねの有効巻数を選び、右列なら 2 本を並列にします。接点で上向きの補助力を調整し、安定した時の縮みを順に 5、@0 mm に。許容差は各 1.2 mm です。",limit),
      hint:"台の質量は無視し、上のストッパーで縮みを 0 以上に保ちます。1 本の有効巻数が n なら、ばね定数は 80/n N/mm。毎回同じ補助力を引きます。どちらも縮むとき、接点だけで縮みの差は変わりますか？",
      axes,example:example(axes,valid),grips:()=>[pad(0,1,rack),rail(2,contact,gold)],
      draw([i,k,j],t){
        const load=[low,high],d=deflection([i,k,j]),top=coil(i,k)[1];
        W(78,15,text("@0 巻 × @1",turns(i),k+1),mint,16);
        L(19,219,139,219,dim,5);
        for(let r=0;r<2;r++){
          const x=coil(i,r)[0];
          S(x,38.8,x,219,34,13,steel);
          if(r<=k)S(x,top,x,219,turns(i),13,mint);
          for(let a=0;a<=31;a++)if(turns(a)%5===0)L(x-21,coil(a,r)[1],x-16,coil(a,r)[1],dim,1.5);
        }
        L(33,top,65+k*59,top,mint,5);
        for(let r=0;r<2;r++){
          const x=232+160*r,y=41+5*min(25.8,d[r]*t),color=r?blue:violet,Y=41+5*(r?limit:5);
          W(x,16,load[r]+" N",color,17);
          L(x-58,41,x+58,41,dim,1,true);
          for(const e of [-1,1]){
            L(x+e*53,Y-6,x+e*53,Y+6,ink,5);
            L(x+e*42,41,x+e*42,170,steel,2);
          }
          L(x-53,Y,x+53,Y,ink,1,true);
          R(x-35,y-5,70,10,color,bg,2);
          S(x-16,y+5,x-16,181,6,9,mint);
          if(k)S(x+16,y+5,x+16,181,6,9,mint);
          L(x-36,181,x+36,181,dim,3);
          A(x+32,179,x+32,max(y+6,179-.13*bias(j)),gold,3);
          if(d[r]*t>25.8)A(x+42,151,x+42,178,color,3);
          W(x,193,reading(d[r],r?limit:5,1.2)+" mm",color,16);
        }
        track(contact,j,gold,5,6);
        W(311,110,bias(j)+" N",gold,16);
      },
      live:q=>text("垂直抗力が小さい順に、縮みは @0 mm、@1 mm。",...deflection(q).map((d,i)=>reading(d,i?limit:5,1.2))),
      judge(q){
        const [l,h]=deflection(q),ok=valid(q);
        return result(ok,ok?"同じクリップ位置と補助力で二つの見かけの重さを見分けられます。巻数を変えず 1 本から 2 本にすると間隔は半分です。":
          !l?"最初は台が上のストッパーに当たっています。電磁力だけで支えられると、ばねは縮みますか？":
          !within(h-l-(limit-5),2.4)?h-l>limit-5?"二つの値が離れすぎです。巻数を減らすか 1 本追加すると、ばねは硬くなりますか？":"二つの値が近すぎます。クリップを上げると 1 N あたり何 mm 縮みますか？":
          "間隔は近くなりました。補助力を変えると二つの台は一緒にどちらへ動きますか？");
      }
    };
  },"同じ人が 2 回乗ります。どちらも下へ動いていても、はかりの値は違うことがありますか？");

  kit.consequence.add("pulley-system","二本のロープを案内するリング",c=>{
    const right=c.round===2,scene=right?"右の幕":"左の幕";
    const [a,b]=c.rows.map(q=>q.ys[0]),strands=[2,6,3,1,4][c.rows[+right].x];
    const [force,speed]=[[177,.09],[194,.14],[212,.24]][c.round];
    const x=i=>1.68+.1*i,y=j=>.36+.16*j,r=k=>k+1;
    const axes=[scale("左の滑車から右へ",21,1,x,"m"),scale("リングの深さ",26,24,y,"m"),scale("円すいドラムの巻き取り半径",29,0,r,"cm")];
    const rings=seq(21,i=>seq(26,j=>[68+42*x(i),25+42*y(j),i,j])).flat();
    const cone=line(29,285,203,451,145);
    const resolve=([i,j,k])=>{
      const l=x(i),h=4-l,d=y(j),sl=hypot(l,d),sr=hypot(h,d);
      return {side:b*h/sr-a*l/sl,down:d*(a/sl+b/sr),rate:.1*r(k)*d/(right?sr:sl)/strands};
    };
    const valid=q=>{
      const {side,down,rate}=resolve(q);
      return within(side,8)&&within(down-force,7)&&within(rate-speed,.02);
    };
    return {
      ask:text("二つの幕のロープをリングで結び、小さい力の方を左に掛けます。滑車の間隔は 4 m。リングと巻き取り位置を動かします。真下へ等速で引く瞬間、引く力 @0±7 N、横荷重 8 N 以下、@2の上昇速度 @1±0.02 m/s に。",force,speed,scene),
      hint:text("左右の張力は測定値です。各張力を水平と鉛直に分けます。ドラムは毎秒 10 rad。リングの速さは角速度と半径の積です。@1のロープに沿う速度成分を @0 本で割ります。",strands,scene),
      axes,example:example(axes,valid),grips:()=>[pad(0,1,rings),rail(2,cone,gold)],
      draw([i,j,k],t){
        const u=68+42*x(i),v=25+42*y(j),{down,side,rate}=resolve([i,j,k]);
        for(const col of [138.56,159.56,180.56,201.56,222.56])L(col,40,col,215,steel,1);
        for(let j=0;j<=26;j+=4)L(138.56,25+42*y(j),227,25+42*y(j),steel,1);
        W(152,13,"4 m",dim,16);L(84,17,121,17,dim,1);L(181,17,220,17,dim,1);
        const unit=min(.3,(v-6)/max(a,b));
        for(const [center,dir,T,color] of [[68,-1,a,violet],[236,1,b,blue]]){
          const d=hypot(center-u,25-v),x0=center+dir*21;
          P([[x0,111],[x0,25],[center,25],[u,v]],dim,2.4);
          C(center,25,9,steel,dim,2);C(center,25,3,ink);
          R(x0-10,111,20,24,steel,color,3);
          A(u,v,u+unit*T*(center-u)/d,v+unit*T*(25-v)/d,color,3);
        }
        L(u,v,u,229,gold,2);
        C(u,v,10,bg,mint,2);
        W(370,17,text("下向き @0 N",reading(down,force,7,1)),ink,17);
        W(370,44,text("右へ @0 N",reading(side,0,8,1)),ink,17);
        W(370,71,text("@1 @0 m/s",reading(rate,speed,.02,3),scene),right?blue:violet,17);
        W(370,104,text("半径 @0 cm",r(k)),gold,17);
        P([[285-166/29,205],[451,145],[451,205]],dim,2,steel,true);
        const [z,h]=cone[k],s=205-h;
        L(273,205,468,205,dim,4);
        ticks(cone,5,6);L(z,h,z,205,gold,5);
        L(z,h,452,128,gold,1.8);
        for(let u=0;u<4;u++){const y=h+s*((u+3*t)%4)/4;L(z-3,y,z+3,y,bg,1.5);}
        W(364,222,n(.1*r(k),1)+" m/s",gold,16);
      },
      live:q=>{
        const {down,side,rate}=resolve(q);
        return text("リングを下へ @0 N で引き、横荷重は右へ @1 N。@3は毎秒 @2 m 上がります。",reading(down,force,7),reading(side,0,8),reading(rate,speed,.02,3),scene);
      },
      judge(q){
        const {down,side}=resolve(q),ok=valid(q);
        return result(ok,ok?"同じ傾きでなくても水平成分はほぼ打ち消し合います。幕を引き上げるのはそのロープに沿う速度成分です。":
          !within(side,8)?side>0?"右のロープがリングを右へ引いています。右の滑車の真下に近づくと水平成分はどうなりますか？":"左の水平成分が大きすぎます。左のロープをより鉛直に近づけるにはどこへ動かしますか？":
          !within(down-force,7)?"横荷重は十分小さくなりました。両方のロープが鉛直に近づくほど下へ引く力は増えますか？":"引く力は合いました。リングが 1 m 動いても斜めのロープは 1 m ずつは伸びません。巻き取る半径を選び直します。");
      }
    };
  },"張力の違う二本のロープを一つのリングに結びます。レールを横へ押さないためにはリングをどこに置きますか？");

  kit.consequence.add("force-time-profile","二つの力の波形で円盤を回す",c=>{
    const [speed,turn]=[[0,120],[1.7,180],[-2,60]][c.round],I=1.5;
    const pulses=c.rows.map(q=>{
      const F=q.ys[0],h=[0,.5,.25,.5,0][q.x],T=30/F/(1-h);
      return {F,h,T};
    });
    const [{T:l},{T:h}]=pulses;
    const at=i=>.02*(i+1),angle=j=>3*(j+1),arm=j=>.5*sin(rad(angle(j)));
    const axes=[scale("右の押し子と軸の距離",24,2,at,"m"),scale("左の押し子は真下から左へ",23,21,angle,"°")];
    const straight=line(24,124.32,120,228,120),curve=arc(23,120,120,108,93,162);
    const omega=([i,j])=>30*(at(i)-arm(j))/I;
    // First temporal moment of each symmetric pulse, measured from the end.
    const rotation=([i,j])=>30*(at(i)*(l/2+h)-arm(j)*h/2)/I;
    const degrees=q=>rotation(q)*180/PI;
    const valid=q=>within(omega(q)-speed,.5)&&within(degrees(q)-turn,8);
    function sweep({T,F,h},t){
      if(t<=0)return 0;
      if(t>=T)return 30*(t-T/2);
      if(!h)return F*t*t/2;
      const d=h*T;
      return F*(t**3-max(0,t-d)**3-max(0,t-T+d)**3)/(6*d);
    }
    return {
      ask:text("静止した円盤の慣性モーメントは 1.5 kg·m²。ピークの小さい波形で右側を上へ押し、続けて左側を上へ押します。押し子を動かして回転角 @0±8°、最後の角速度 @1±0.5 rad/s に。反時計回りが正です。",turn,speed),
      hint:"慣性モーメントは 1.5 kg·m²。各波の面積 30 N·s に水平の腕の長さを掛け、慣性モーメントで割ると角速度の変化量です。左右で符号は逆。回転角には各波の中央から終了までの時間を使います。",
      axes,example:example(axes,valid),grips:()=>[rail(0,straight),rail(1,curve,gold)],
      draw([i,j],t){
        const time=t*(l+h),phi=(at(i)*sweep(pulses[0],time)-arm(j)*sweep(pulses[1],time-l))/I;
        const end=r=>[120+88*cos(r),120-88*sin(r)];
        C(120,120,108,steel,dim,2);
        C(120,120,89,bg,dim,1.5);
        for(let a=0;a<12;a++){
          const s=rad(a*30);L(...end(s),120+81*cos(s),120-81*sin(s),dim,1);
        }
        L(120,120,...end(rad(turn)),dim,2,true);
        L(120,120,...end(phi),blue,4);C(...end(phi),5,blue,ink,2);
        track(straight,i,mint,5,9);track(curve,j,gold,5,9);
        L(curve[j][0],120,...curve[j],gold,1.5,true);
        L(curve[j][0],120,120,120,gold,2);
        C(120,120,4,ink);
        const sx=206/(l+h);
        L(252,88,458,88,dim,1.5);
        for(const r of [0,1]){
          const {T,F,h}=pulses[r],p=r?curve[j]:straight[i],color=r?gold:mint;
          const x=252+sx*(r?l:0),w=T*sx;
          P([[x,88],[x+w*h,88-F*.58],[x+w*(1-h),88-F*.58],[x+w,88]],color,2,steel,true);
          A(...p,p[0],p[1]-F*.53,color,3);
          W(x+w/2,103,n(T)+" s",color,16);
        }
        L(252+sx*time,13,252+sx*time,88,ink,1.5);
        W(356,135,text("左の腕 @0 m",n(arm(j),3)),gold,16);
        W(356,161,text("右の腕 @0 m",n(at(i))),mint,16);
        W(356,194,reading(degrees([i,j]),turn,8,1)+"°",blue,19);
        W(356,220,reading(omega([i,j]),speed,.5)+" rad/s",ink,17);
      },
      live:q=>text("回転角 @0°、最後の角速度 @1 rad/s。トルクの大きさのピークは順に @2、@3 N·m。",reading(degrees(q),turn,8),reading(omega(q),speed,.5),n(pulses[0].F*at(q[0])),n(pulses[1].F*arm(q[1]))),
      judge(q){
        const ok=valid(q);
        return result(ok,ok?"波形の面積は等しくても先に押した分は長く効きます。順序を逆にすると回転角は変わり、最後の角速度は変わりません。":
          !within(omega(q)-speed,.5)?"水平の腕を比べます。左の押し子と軸の距離は常に 0.5 m ですが、鉛直の中心線からの距離は変わります。":
          "最後の角速度は合いました。両方の腕を同じ長さだけ延ばすと、最初の波の直後は速く回りますか？");
      }
    };
  },"力積の大きさが等しい二つの波形で、先に一方向へ、次に逆へ押すと、物体は元の位置へ戻りますか？");

  kit.consequence.add("power-lab","タイミングベルトで荷物を水平投射",c=>{
    const [p,q]=c.rows.map(r=>r.ys[0]),[H,X]=[[2.5,2.2],[2,3],[1.2,4]][c.round];
    const time=i=>(i+1)/10,mass=j=>5+j*j/100;
    const axes=[scale("ばねに蓄える時間",38,2,time,"s"),scale("密封後の総質量",40,6,mass,"kg")];
    // A 4 s revolution. Keep a tooth on each side of the reference mark.
    const belt=s=>{
      const len=76+25*PI,side=s>=2?s-2:s,d=side*len/2;
      const a=d<=76?[55+d,71]:[131+25*sin((d-76)/25),96-25*cos((d-76)/25)];
      return s<2?a:[186-a[0],192-a[1]];
    };
    const lugs=seq(38,i=>belt(time(i))),level=line(40,252,210,252,42);
    const shot=([i,j])=>{
      const t=time(i),m=mass(j),h=q*(4-t)/(m*9.8),v=sqrt(2*p*t/m);
      return {t,h,v,x:v*sqrt(2*h/9.8)};
    };
    const valid=a=>within(shot(a).h-H,.1)&&within(shot(a).x-X,.15);
    return {
      ask:text("測った出力を使います。ベルトは 1 周 4 秒。ピンを動かし、小出力でばねに蓄え、残りを大出力で台を上げる時間に。水位で荷物の質量を変えます。高さ @0±0.1 m から水平に飛ばし、右 @1±0.15 m に着地させます。",H,X),
      hint:"荷物の質量だけを考えます。各出力と時間の積が順に水平の運動エネルギーと位置エネルギーです。水は密封し、損失は無視します。二つの時間を入れ替えると飛距離は変わりますか？",
      axes,example:example(axes,valid),grips:()=>[rail(0,lugs),rail(1,level,gold)],
      draw([i,j],t){
        const {h,x,t:change}=shot([i,j]),run=min(4,5.6*t),u=max(0,(t-4/5.6)/(1-4/5.6));
        W(93,18,text("切替 @0 s",time(i)),mint,17);
        for(const a of [55,131]){
          C(a,96,20,steel,dim);
          for(let s=0;s<3;s++){
            const phi=2*PI*s/3+run*(76+25*PI)/50;
            L(a,96,a+14*cos(phi),96+14*sin(phi),dim,3);
          }
          C(a,96,4,ink);
        }
        P(seq(100,k=>belt(4*k/100)),steel,9);
        P(seq(i+1,k=>belt(k/10)),mint,5);
        P(seq(39-i,k=>belt((i+1+k)/10)),blue,5);
        ticks(lugs,4,5);C(...belt(0),5,ink,bg);
        C(...belt(run),4,ink,bg);
        W(91,157,text("ばね @0 J",n(p*change)),mint,17);
        W(91,184,text("上昇 @0 J",n(q*(4-change))),blue,17);
        W(90,217,text("1 周 4 秒"),dim,16);
        const y=level[j][1];
        P([[184,42],[244,42],[244,210]],dim,2,steel,true);
        P([[244-1.5*j,y],[244,y],[244,210]],gold,1,blue,true);
        L(244-1.5*j,y,252,y,gold,3);ticks(level,5,7);
        W(224,17,n(mass(j))+" kg",gold,17);
        const scale=min(36,153/max(X,x),139/max(H,h)),top=193-scale*h,foot=302+scale*x;
        W(383,18,text("高さ @0 m",reading(h,H,.1)),ink,17);
        L(281,193,470,193,dim,2);
        L(288,193,288,41,steel,3);
        L(284,193-H*scale,321,193-H*scale,mint,3,true);
        L(302+scale*(X-.15),193,302+scale*(X+.15),193,gold,8);
        const ball=s=>[302+(foot-302)*s,top+h*scale*s*s];
        P(seq(26,k=>ball(k/26)),blue,2);
        const base=193-h*scale*max(0,run-change)/(4-change);
        R(285,base+3,30,6,steel,dim,2);
        const [cx,cy]=u?ball(u):[302,base];
        R(cx-7,cy-8,14,10,gold,ink,2);
        W(383,220,text("水平 @0 m",reading(x,X,.15)),gold,17);
      },
      live:a=>{
        const {h,x,v}=shot(a);
        return text("高さ @0 m、飛び出す速さ @1 m/s、水平距離 @2 m。",reading(h,H,.1,3),n(v,3),reading(x,X,.15,3));
      },
      judge(a){
        const ok=valid(a),{h,x}=shot(a);
        return result(ok,ok?"二つの時間を入れ替えると高さも滞空時間も変わります。でも飛距離には時間の積が効くので、質量が同じなら着地点も同じです。":
          !within(h-H,.1)?h>H?"台が高すぎます。水を増やすのと、持ち上げる時間を短縮するのとでは、どちらが水平の初速度も下げますか？":"高さが足りません。大出力のモーターに何 J 使えるか、何 kg を上げるかを確認します。":
          x>X?"高さは合いましたが飛びすぎです。早めに持ち上げに切り替え、同じ高さにするには、荷物を重くしますか、軽くしますか？":"高さは合いましたが初速度が不足です。1 kg あたりの運動エネルギーを増やすには、切り替え時刻と水量をどう変えますか？");
      }
    };
  },"一方のモーターでエネルギーを蓄え、他方で荷物を上げます。動かす時間を入れ替えると遠くまで飛びますか？");

  kit.consequence.add("wind-turbine","二つの風をまたぐローター",c=>{
    const [low,high]=c.rows.map(q=>q.ys[0]/(PI*[8,16,12,10,6][q.x]**2));
    const [goal,share]=[[60,20],[75,45],[60,75]][c.round];
    const boom=arc(30,176,218,110,225,315),r=j=>j+5;
    const blades=i=>line(15,boom[i][0]+28,boom[i][1]-23,boom[i][0]+28,boom[i][1]-92);
    const axes=[scale("支柱の中央から右への角度",30,0,i=>3*(i-15),"°"),scale("伸縮式の羽根の半径",15,0,r,"m")];
    const output=([i,j])=>{
      const x=(boom[i][0]-176)/(4.6*r(j)),a=Math.acos(max(-1,min(1,x)));
      const l=r(j)**2*(a-sin(a)*cos(a)),b=PI*r(j)**2-l;
      return {l,b,p:low*l+high*b,s:100*low*l/(low*l+high*b)};
    };
    const valid=q=>within(output(q).p-goal,8)&&within(output(q).s-share,10);
    return {
      ask:text("新しい風車は正面からの二つの風を受け、元の出力が小さい地点を左にします。中心を弧に沿って移し、羽根の先で半径を調整。総出力 @0±8 kW、左の割合を @1～@2% に。効率は同じで両側の出力を足します。",goal,share-10,share+10),
      hint:"元の出力を元の受風面積 πr² で割ると、各領域の 1 m² あたりの出力が分かります。図は新しい面積です。中心を境界に置くと左右の出力も等しくなりますか？",
      axes,example:example(axes,valid),grips:([i])=>[rail(0,boom),rail(1,blades(i),gold)],
      draw([i,j],t){
        const [x,y]=boom[i],radius=r(j)*4.6,{l,b,p,s}=output([i,j]);
        const cut=Math.acos(max(-1,min(1,(x-176)/radius)));
        for(const col of [30,86,142,210,266,322])for(let h=28;h<205;h+=50){
          C(col,h,6,bg,steel,1);
          if(col<176)C(col,h,1.8,violet);
          else L(col-3,h,col+3,h,blue,2);
        }
        L(176,12,176,225,ink,1.4,true);L(176,218,x,y,steel,11);C(176,218,8,steel,dim);
        C(x,y,radius,bg,blue,2.5);
        if(cut>0)P(seq(56,h=>{
          const a=PI+cut*(h/28-1);return [x+radius*cos(a),y+radius*sin(a)];
        }),violet,2.5,steel,true);
        if(l>1e-6&&b>1e-6)L(176,y-radius*sin(cut),176,y+radius*sin(cut),ink,2,true);
        for(let k=0;k<3;k++){
          const a=2*PI*(k/3+t)-PI/2,pos=(d,da=0)=>[x+radius*d*cos(a+da),y+radius*d*sin(a+da)];
          P([[x,y],pos(.44,-.16),pos(1),pos(.72,.09),pos(.38,.12)],ink,1.3,k===0?gold:dim,true);
        }
        track(boom,i,mint,5,5);
        const rail=blades(i);
        P(rail,gold,2);ticks(rail,5,5,gold);
        L(x,y-radius,...rail[j],gold,2,true);
        L(352,17,352,222,steel,2);
        W(415,22,text("左側"),violet,16);
        W(415,47,n(l,1)+" m²",ink,17);
        W(415,83,text("右側"),blue,16);
        W(415,108,n(b,1)+" m²",ink,17);
        W(415,145,"r = "+r(j)+" m",gold,16);
        W(415,176,reading(p,goal,8)+" kW",ink,17);
        W(415,210,text("左 @0%",reading(s,share,10,1)),violet,17);
      },
      live:a=>{
        const {p,s,l,b}=output(a);
        return text("左 @0、右 @1 m²。合計出力 @2 kW、左の割合 @3%。",n(l,2),n(b,2),reading(p,goal,8),reading(s,share,10));
      },
      judge(a){
        const {s,p}=output(a),ok=valid(a);
        return result(ok,ok?"元の出力が小さくても、面積あたりの出力が低いとは限りません。同じローターなら両側にかかる面積と風速が決め手です。":
          !within(s-share,10)?s>share?"左の割合が高すぎます。中心を動かすと、どちらの受風面積が減りますか？":"左の割合が低すぎます。まず左の 1 m² あたりの出力を調べ、必要な面積を考えます。":
          p>goal?"割合は合いましたが総出力が大きすぎます。羽根を縮めると左右の面積は同じ比率で減りますか？":"割合は合いましたが総出力が不足です。羽根を伸ばしたら、中心の位置も確かめます。");
      }
    };
  },"出力の小さい風車の羽根をもう一台と同じ長さにしたら、それでも出力は小さいでしょうか？");

  kit.consequence.add("vertical-circle","二つの円運動が架台に及ぼす力",c=>{
    const [X,Y]=[[0,3],[5,5],[-6,3]][c.round];
    const [low,high]=c.rows.map(q=>q.ys[0]),length=c.rows.map(q=>[1,.5,1.5,.8,2][q.x]);
    // Each full turn has a single mark at the bottom. The outer circles
    // are angular scales. The thin inner orbits retain the radius ratio.
    const axes=[scale("左の球は最下点から反時計回り",89,0,i=>4*i,"°"),scale("右の球は最下点から反時計回り",89,0,i=>4*i,"°")];
    const vector=(F,i)=>{
      const a=rad(4*i),T=F-3*.2*9.8*(1-cos(a));
      return {T,x:T*sin(a),y:T*cos(a)};
    };
    const Ls=seq(89,i=>vector(low,i)),Rs=seq(89,i=>vector(high,i));
    const load=([i,j])=>[Ls[i].x+Rs[j].x,Ls[i].y+Rs[j].y];
    const error=q=>hypot(load(q)[0]-X,load(q)[1]-Y);
    const valid=q=>error(q)<=.8+1e-9;
    const ctr=[102,378],arcs=ctr.map(x=>arc(89,x,110,86,90,-266));
    return {
      ask:text("二本の糸を同じ架台に取り付け、最下点で張力が小さい方を左にします。二つの目盛で同時刻の球の位置を選びます。架台が受ける合力を右 @0 N、下 @1 N に。目標ベクトルとの差は 0.8 N 以下。負なら左です。",X,Y),
      hint:"内側の円が軌道です。上昇した高さを半径で割り、5.88 N を掛けた分だけ最下点より張力が減ります。糸は中心から球の向きに架台を引きます。水平成分を打ち消すには同じ高さが必要ですか？",
      axes,example:example(axes,valid),grips:()=>[rail(0,arcs[0]),rail(1,arcs[1],gold)],
      draw([i,j],t){
        const [x,y]=load([i,j]),s=min(6,40/max(.01,abs(x),abs(X)),58/max(abs(y),Y));
        for(const side of [0,1]){
          const k=side?j:i,u=ctr[side],r=33*length[side],p=arcs[side],a=rad(4*k),v=side?Rs[j]:Ls[i];
          const color=side?gold:mint,bx=u+r*sin(a),by=110+r*cos(a);
          C(u,110,86,bg,steel,5);ticks(p,5,5);
          C(u,110,r,bg,dim,1.2);L(u,110,u,196,dim,1,true);
          L(u,110,...p[k],dim,2,true);L(u,110,bx,by,ink,2);
          A(u,110,u+4*t*v.x,110+4*t*v.y,color,3.5);
          C(bx,by,6,color,ink,1.5);C(u,110,4,steel,ink,1);
          W(u,221,4*k+"°     "+n(v.T,2)+" N",color,17);
        }
        W(240,15,text("合力"),ink,16);
        L(194,85,286,85,dim,1.5);L(240,32,240,148,dim,1.5);
        C(240+s*X,85+s*Y,.8*s,bg,ink,2);
        A(240,85,240+s*t*x,85+s*t*y,blue,3.5);
        W(240,162,"→ "+n(x,2),blue,16);
        W(240,188,"↓ "+n(y,2),blue,16);
        W(240,215,"N",dim,16);
      },
      live:a=>text("合力は右 @0 N、下 @1 N。差のベクトルの大きさは @2 N です。",...load(a).map(v=>n(v,3)),reading(error(a),0,.8,3)),
      judge(a){
        const ok=valid(a),[x,y]=load(a);
        return result(ok,ok?"糸は球を中心へ、架台を球の方へ引きます。二か所の張力が違っても合力を同じ目標内に入れられます。":
          abs(x-X)>abs(y-Y)?"まず水平方向を見ます。一方の球を同じ高さの反対側へ移すと、張力の大きさや下向き成分は変わりますか？":
          y>Y?"下向きが大きすぎます。球を軸より上へ動かすと下向き成分の符号だけでなく張力も変わります。":"下向きの力が不足です。球を底に近づけると、どちらの糸の張力がより増えますか？");
      }
    };
  },"二本の糸を同じ架台に掛けます。球が軸より上に来ても、架台は下向きに引かれますか？");

  kit.consequence.add("satellite-orbit","二つのピンで遷移軌道を描く",c=>{
    const [inside,outside]=c.rows.map(q=>-199300/q.ys[0]),mid=(inside+outside)/2;
    const [entry,exit]=[[[-inside,0],[outside,0]],[[0,inside],[0,-mid]],[[mid,0],[-outside,0]]][c.round];
    const instruction=[
      "左で内側の円、右で外側の円に接する",
      "下で内側の円、上で中間の円に接する",
      "右で中間の円、左で外側の円に接する"
    ][c.round];
    const focus=i=>2000*(i+1),cord=j=>18000+1000*j;
    const axes=[scale("二つの焦点の距離",16,16,focus,"km"),
      choice("2 本目のピンの向き",["地心から右へ","地心から上へ","地心から左へ"],1),
      scale("ピンからペンを経てもう一方までの糸の長さ",62,59,cord,"km")];
    const dir=[[1,0],[0,-1],[-1,0]];
    const holes=dir.flatMap(([x,y],k)=>seq(16,i=>[365+5.3*x*(i+1),111+5.3*y*(i+1),i,k]));
    const end=line(62,24,213,456,213);
    const radii=([i,k,j])=>[(cord(j)-focus(i))/2,(cord(j)+focus(i))/2];
    const valid=q=>{
      const [p,a]=radii(q),[u,v]=dir[q[1]];
      return p>6371&&hypot(p*u+entry[0],p*v+entry[1])<=1000&&hypot(a*u-exit[0],a*v-exit[1])<=1000;
    };
    return {
      ask:text("二つの比力学的エネルギーから、同じエネルギーを持つ円軌道を求めます。中間の円は両半径の平均です。右の図でピンを動かし下で糸を引き、@0楕円を描きます。各距離の許容差は 1000 km です。",instruction),
      hint:"円の半径は 199300 を比力学的エネルギーの絶対値で割った値で、単位は km。地球の中心が一つ目の焦点です。近地点距離と遠地点距離の和は糸の長さ、差はピンの間隔です。遠地点はどちらのピンに近いですか？",
      axes,example:example(axes,valid),grips:()=>[pad(0,1,holes),rail(2,end,gold)],
      draw([i,k,j],t){
        const a=cord(j)/2,h=focus(i)/2,b=sqrt(max(0,a*a-h*h));
        const [u,v]=dir[k],s=86/max(a,h+6371),x=123,y=99;
        const pos=(l,r=0)=>[x+s*(l*u-r*v),y+s*(l*v+r*u)];
        const pencil=z=>pos(a*cos(z),b*sin(z)),earth=pos(-h),pin=pos(h);
        L(245,12,245,185,steel,2);
        C(...earth,6371*s,blue,dim,1);
        if(h<a){
          const stroke=pencil(2*PI*t-PI*.32);
          P(seq(88,n=>pencil(n*PI/44)),a-h<=6371?red:ink,2);
          P([earth,stroke,pin],gold,2);C(...stroke,5,gold,bg,1.5);
          C(...pencil(PI),4,violet);C(...pencil(0),4,blue,ink,1.5);
        }else L(...earth,...pin,red,3,true);
        C(...earth,4,bg,ink);C(...pin,4,mint,bg);
        for(let r=0;r<3;r++){
          const arm=holes.slice(17*r,17*r+17).map(p=>p.slice(0,2));
          L(365,111,...arm[16],steel,7);ticks(arm,4,5);
        }
        C(365,111,5,blue,ink,1);
        const target=holes[k*17+i].slice(0,2);
        L(365,111,...target,mint,3);
        W(365,149,text("間隔 @0 km",focus(i)),mint,16);
        W(365,177,text("糸 @0 km",cord(j)),gold,16);
        track(end,j,gold,5,9);
      },
      live:a=>{
        const [p,q]=radii(a);
        return p<=0?"糸が短すぎて楕円を描けません。":
          text("近地点距離 @0 km、遠地点距離 @1 km。",p,q);
      },
      judge(a){
        const [p,q]=radii(a),[u,v]=dir[a[1]],ok=valid(a);
        return result(ok,ok?"エネルギーから二つの基準円の半径が決まります。ピンの間隔で楕円の形を変えても、糸の長さが同じなら長半径は変わりません。":
          p<=0?"糸はペンを経由します。ピンの間隔が糸の長さ以上だと、糸を回せますか？":
          p<=6371?"赤い線が地球を横切ります。糸の長さを保ってピンを近づけると近地点は地表から離れますか？":
          u*exit[0]+v*exit[1]<=0?"向きが違います。青い地球中心から緑のピンを見た先は、近地点と遠地点のどちらですか？":
          !within((p+q)-(hypot(...entry)+hypot(...exit)),2000)?"まず近地点距離と遠地点距離の和を見ます。ピンだけ動かすと和は変わりますか？":"長軸はほぼ合っています。近地点を近づけ、遠地点を遠ざけるにはピンの間隔を広げますか、狭めますか？");
      }
    };
  },"地球に束縛された二つの衛星をそれぞれ同じエネルギーの円軌道に置き換えます。単位質量あたりの力学的エネルギーがゼロに近い衛星ほど半径は大きくなりますか？");
})(window.ProbeLab);
