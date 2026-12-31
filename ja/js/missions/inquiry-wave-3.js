/* Measured evidence, wave and thermal lab 3. Each setup uses only the public notebook. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {pi,tau,deg,round,num,pts,mix,polar,arc,scale,diamond,near,duo,keys,unit,reading,verdict,mark}=kit.inquiryWave;

  register("mirror","鏡の奥の高さをそろえる",
    "4倍の境目を挟んで2回測る。2本の小さな物体をそれぞれの距離に立て、中央を固定した直線の定規で両方の高さを決めよう。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)<4)!==(reading(b)<4));
    if(!rows)return {need:"焦点の内側で、倍率が4倍未満と4倍以上の記録を1つずつ取ろう。"};
    const [a,b]=rows.slice().sort((r,s)=>r.x-s.x),m=reading(a),n=reading(b);
    const tilt=i=>(2*i-44)*deg,h=i=>2*Math.tan(tilt(i)),error=i=>Math.abs(m*(2+h(i))-n*(2-h(i)));
    const live=([i])=>unit(a.x,"cm")+" → "+unit(2+h(i),"mm",3)+" · "+unit(b.x,"cm")+" → "+unit(2-h(i),"mm",3);
    return {
      keys:keys(rows),
      ask:"左の定規を回し、2つの虚像の高さの差を最小にしよう。実物の高さの合計は 4 mm。縦は拡大してある。",
      hint:"虚像の高さは物体の高さと倍率の積。大きく拡大される方を短くしよう。右は虚像の比較で、スクリーンには映らない。",
      axes:[axis("左の棒の高さ",44,0,i=>unit(2+h(i),"mm",3))],
      grips:()=>[rail(0,pts(44,i=>polar(145,121,123,tilt(i))),gold)],
      draw([i],t){
        const w=tilt(i),u=2+h(i),v=2-h(i),max=Math.max(1,u*m,v*n);
        L(48,181,244,181,dim,2);arc(145,121,123,tilt(0),tilt(44),steel,5);
        for(const [k,r] of [a,b].entries()){
          const x=k?205:85,z=k?420:336,col=k?mint:blue,H=k?v:u,J=k?v*n:u*m;
          L(x,57,x,181,dim,1.4,true);
          R(x-6,181-H*30,12,H*30,col,"none",1);
          W(x-20,217,unit(r.x,"cm"),col,17);W(x-20,21,"× "+num(reading(r),3),col,17);
          L(z,178,z,178-J*112*t/max,col,7,true);
          diamond(z,178-J*112*t/max,5,col);W(z,211,unit(J,"mm"),col,16);
        }
        L(...polar(145,121,100,w+pi),...polar(145,121,123,w),gold,3);
        mark(145,121,ink,5);L(301,181,456,181,dim,2);
        W(378,34,"虚像",ink,18);
      },
      live,
      judge([i]){
        const ok=(i===0||error(i)<=error(i-1)+1e-9)&&(i===44||error(i)<=error(i+1)+1e-9);
        return verdict(ok,live([i])+" · |Δ| = "+unit(error(i),"mm",3),ok?"実物の高さは違うが、反射光を逆に延ばしてできる虚像の高さが最も近くなった。":m*(2+h(i))>n*(2-h(i))?"左の虚像が高すぎる。左端を下げてみよう。":"右の虚像が高すぎる。右端を下げてみよう。");
      }
    };
  });

  register("lens","角に収める映写機",
    "物体の位置を固定し、2枚のレンズで合焦位置を測る。全長 80 cm 以下、像距離 23 cm 以上の2件を選び、1枚の45°鏡で光路を折り曲げよう。",c=>{
    const good=r=>r.ys[1]<=80&&r.ys[1]-r.z>=23;
    const rows=duo(c,(a,b)=>a.z===b.z&&good(a)&&good(b));
    if(!rows)return {need:"全長から物体距離を引くと像距離だ。物体距離を 23～24 cm に保ち、拡大できるレンズを2枚試そう。"};
    const [p,q]=rows.map(r=>r.ys[1]).sort((a,b)=>a-b),d=rows[0].z,travel=i=>d+1+i;
    // The two screen stops are drilled into one carriage. Their separation
    // equals the difference in measured total lengths, including fractions.
    const last=Math.floor(p-d-2),short=j=>p-travel(last)+j,long=j=>short(j)+q-p;
    const size=(i,j)=>Math.max(travel(i),long(j)),match=i=>size(i,last-i);
    const scale=Math.min(4.65,171/(last+1),260/long(last));
    const X=h=>49+scale*h,Y=i=>193-scale*(i+1);
    const live=([i,j])=>unit(travel(i),"cm")+" × "+unit(long(j),"cm")+" · Σ "+unit(travel(i)+short(j),"cm")+" / "+unit(travel(i)+long(j),"cm");
    return {
      keys:keys(rows),
      ask:"金色の台を上下に動かすと鏡の位置、左右でスクリーンの距離が変わる。2枚を交互に使い、間隔は全長の差に保つ。両方でピントを合わせ、正方形の台を最小にしよう。",
      hint:"カードから鏡を経て各スクリーンまでの合計は元の全長だ。台には長い方の辺の長さが必要。カードからレンズまでは省略して描いてある。",
      axes:[axis("カードから鏡",last,last,i=>unit(travel(i),"cm")),axis("鏡から遠いスクリーン",last,last,j=>unit(long(j),"cm"))],
      grips:([i,j])=>[handle([0,1],X(long(j)),Y(i),(_,[x,y],[u,v])=>[round(i+(v-y)/scale,last),round(j+(x-u)/scale,last)],gold)],
      draw([i,j],t){
        const y=Y(i),x=X(long(j)),m=X(short(j));
        R(35,220,28,5,mint);L(49,222,49,194,mint,2,true);
        L(49,193,49,y,mint,2.5);L(49,y,x,y,gold,2.8);
        P(pts(24,(_,u)=>[49+20*Math.sin(tau*u),195+3*Math.cos(tau*u)]),blue,2,steel,true);
        L(49-8,y+8,49+8,y-8,ink,3);
        for(const [k,z] of [x,m].entries()){
          const col=k?blue:gold,h=k?119:43,dist=k?short(j):long(j);
          L(z,y-12,z,y+12,col,4);
          W(397,h,"Σ "+unit(travel(i)+dist,"cm"),col,17);
          W(397,h+24,"↔ "+unit(dist,"cm"),ink,17);
        }
        L(49,210,x,210,dim,1.5,true);
        const s=t*(i+1+long(j));
        C(X(Math.max(0,s-i-1)),193-scale*Math.min(s,i+1),4,ink);
        W(184,221,"↕ "+unit(travel(i),"cm"),mint,18);
        W(397,198,"□ "+unit(size(i,j),"cm"),gold,18);
      },
      live,
      judge([i,j]){
        const focus=near(travel(i)+long(j),q,.001)&&near(travel(i)+short(j),p,.001);
        const ok=focus&&(i===0||match(i)<=match(i-1)+1e-8)&&(i===last||match(i)<=match(i+1)+1e-8);
        return verdict(ok,live([i,j])+" · □ "+unit(size(i,j),"cm"),ok?"2つの光路長を保ったまま、台の大きさを決める長い辺を最小にできた。":!focus?(travel(i)+long(j)>q?"折り曲げた光路が長すぎてスクリーンの手前で光が集まる。":"光路が短く、光が集まる前にスクリーンに届いている。"):"両方でピントが合った。全長を保ったまま台の長い辺を縮めよう。");
      }
    };
  });

  register("lens-displacement","折り畳み台で焦点が1つになるとき",
    "同じスクリーンでピントの合うレンズ位置を2つ測る。そのレンズを新しい台の中央に固定し、物体とスクリーンを左右から近づけよう。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===0&&reading(b)===0);
    if(!rows)return {need:"64 cm の台でずれがゼロの記録を、中央の左右で1つずつ探そう。"};
    const gap=Math.abs(rows[0].x-rows[1].x),f=(64*64-gap*gap)/256;
    const half=i=>10+i,h=i=>Math.sqrt(35**2-half(i)**2),xp=i=>240+5.1*half(i),yp=i=>198-5.1*h(i);
    const live=([i])=>"L = "+unit(2*half(i),"cm")+" · p = "+unit(half(i),"cm");
    return {
      keys:keys(rows),
      ask:"右上のピンを引いて台を畳もう。ピントが合う位置が1つだけになり、これ以上短くすると実像を結べない物体とスクリーンの間隔を探そう。",
      hint:"元の2つの位置では物体距離と像距離が入れ替わる。逆数の和から焦点距離を求めよう。2つの位置が重なると両側の距離が等しくなる。",
      axes:[axis("折り畳んだ台の長さ",24,22,i=>unit(2*half(i),"cm"))],
      grips:()=>[rail(0,pts(24,i=>[xp(i),yp(i)]),gold)],
      draw([i],t){
        const d=half(i),y=yp(i),z=xp(i),x=480-z,a=y+34;
        P(pts(24,k=>[xp(k),yp(k)]),steel,2);
        L(x,y,240,198,dim,6);L(z,y,240,198,dim,6);
        C(240,198,8,steel,ink,2);C(x,y,5,dim);
        L(x,y,z,y,steel,6);L(x,y,x,a+23,dim,3);L(z,y,z,a+23,dim,3);
        L(x,a,z,a,dim,1.5,true);
        A(x,a,x,a-15,mint,3);L(z,a-24,z,a+24,ink,4);
        P(pts(30,(_,u)=>[240+5*Math.cos(tau*u),a+28*Math.sin(tau*u)]),blue,2,steel,true);
        for(const k of [-1,1]){
          const source=a-15,end=a+15+k*9*(2-d/f);
          L(x,source,240,a+k*9,gold,2);
          L(240,a+k*9,z,end,gold,2);C(z,end,3,gold);
        }
        W(138,222,unit(2*d,"cm"),ink,18);
        W(339,222,"Δ = "+unit(gap,"cm"),dim,17);
      },
      live,
      judge([i]){
        const ok=near(half(i),2*f,.001);
        return verdict(ok,"L = "+unit(2*half(i),"cm"),ok?"両側がそれぞれ焦点距離の2倍になり、2つの合焦位置が中央で一致した。":half(i)<2*f?"台が短すぎる。レンズを中央から動かしても合焦位置がない。":"台がまだ長い。レンズを自由に動かすと2つの位置でピントが合う。");
      }
    };
  });

  register("double-slit","縞のフィルムを傾ける",
    "縞の間隔が違うフィルムを2枚測ろう。粗い方は縦に固定し、細かい方を回転、移動して水平線上の明るい縞を重ねよう。",c=>{
    const rows=duo(c,(a,b)=>reading(a)!==reading(b));
    if(!rows)return {need:"間隔が違う2枚が必要だ。スリットの間隔を固定し、スクリーンまでの距離を変えてみよう。"};
    const [p,q]=rows.map(reading).sort((a,b)=>b-a),d=c.target,angle=i=>3*i*deg;
    const span=i=>q/Math.cos(angle(i)),shift=(i,j)=>d/span(i)-j/12,diff=i=>Math.abs(span(i)-p);
    const at=(i,j)=>polar(320,192,78+5*j,-angle(i));
    const live=([i,j])=>"θ = "+3*i+"° · Δ = "+j+"/12 · "+unit(span(i),"mm",3);
    return {
      keys:keys(rows),
      ask:"白い点の周りで取っ手を回し、水平線で縞の間隔を最も近くする。取っ手を伸縮して法線方向にずらし、金色の縞を中央の印に最も近づけよう。印は "+unit(d,"mm")+"。",
      hint:"縞間隔が s なら、水平線での間隔は s を回転角の余弦で割った値だ。1本分ずらすと元の模様に戻る。1目盛りは12分の1本分。",
      axes:[axis("フィルムの回転角",29,0,i=>i*3+"°"),axis("法線方向のずれ",11,0,j=>j+"/12")],
      grips:([i,j])=>[handle([0,1],...at(i,j),(_,[x,y],[u,v])=>{
        const [a,b]=at(i,j),dx=x-u+a-320,dy=192-b-y+v;
        return [round(Math.atan2(dy,dx)/(3*deg),29),round((Math.hypot(dx,dy)-78)/5,11)];
      },gold)],
      draw([i,j],t){
        const mid=154,y=118,z=56/p,u=Math.cos(angle(i)),v=Math.sin(angle(i));
        R(24,44,260,148,steel,"none",3);
        for(let k=-2;k<=2;k++)L(mid+56*k,44,mid+56*k,192,mint,4);
        const delta=shift(i,j)-Math.round(shift(i,j));
        for(let k=-30;k<=30;k++){
          const line=(k-delta)*q*z;
          const points=[];
          for(const sign of [-1,1]){
            const x=sign*130,h=sign*74;
            if(v>1e-6&&Math.abs((x*u-line)/v)<=74)points.push([mid+x,y+(x*u-line)/v]);
            if(Math.abs((line+h*v)/u)<=130)points.push([mid+(line+h*v)/u,y+h]);
          }
          if(points.length>=2)L(...points[0],...points[1],gold,2.5);
        }
        L(24,y,284,y,ink,1.8,true);diamond(mid,y,5,ink);
        for(let k=-14;k<=14;k++){
          const x=mid+(k-delta)*span(i)*z;
          if(x>=24&&x<=284)C(x,y,4,gold);
        }
        W(mid,22,"x = "+unit(d,"mm"),ink,18);
        W(87,215,unit(p,"mm"),mint,18);W(219,215,unit(q,"mm"),gold,18);
        for(const k of [0,11])arc(320,192,78+5*k,-angle(29),0,dim,1.6);
        L(320,192,...at(i,j),gold,2.6);C(320,192,4,ink);
        W(386,25,3*i+"° · "+j+"/12",gold,18);
        W(388,219,unit(span(i),"mm"),ink,17);
      },
      live,
      judge([i,j]){
        const cover=(i===0||diff(i)<=diff(i-1)+1e-9)&&(i===29||diff(i)<=diff(i+1)+1e-9),offset=near(shift(i,j),Math.round(shift(i,j)),1/24);
        const ok=cover&&offset;
        return verdict(ok,live([i,j]),ok?"元の縞間隔は違っても、斜めに切った間隔と印の位置を最も近づけられた。":!cover?"両側の明るい縞を比べよう。中央が合うだけでなく、回して間隔を合わせよう。":"角度はよい。法線に沿って動かし、明るい縞を中央の白い点に近づけよう。");
      }
    };
  });

  register("diffraction","長方形の穴の光を集める",
    "スクリーンの位置を保ち、幅の違うスリットを2つ測る。1つ目の幅を穴の横幅に、2つ目を縦の長さにして長方形の穴を作ろう。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:"同じ距離で幅の違うスリットを測ろう。どちらの中央の明るい帯が広いかな。"};
    const [w,h]=rows.map(reading),step=[.2,.25,.4,.5,.75,1,1.25].find(v=>Math.max(w,h)/2<=18*v);
    const gap=i=>(i+1)*step,dx=i=>4.2*(i+1);
    const live=([i,j])=>"↔ ±"+unit(gap(i),"mm")+" · ↕ ±"+unit(gap(j),"mm");
    return {
      keys:keys(rows),
      ask:"右上の角で集光枠を広げ、四辺を最初の暗線に合わせる。実測した全幅から最も近い目盛りを選ぼう。図の副極大は明るくしてある。",
      hint:"長方形の回折は縦と横に分けて考えよう。穴が狭い方向ほど光は広がる。中心から最初の暗線までは全幅の半分だ。",
      axes:[axis("集光枠の半幅",21,1,i=>unit(gap(i),"mm")),axis("集光枠の半分の高さ",21,1,j=>unit(gap(j),"mm"))],
      grips:()=>[pad(0,1,pts(21,i=>pts(21,j=>[133+dx(i),120-dx(j),i,j])).flat(),gold)],
      draw([i,j],t){
        const x=dx(i),y=dx(j),sinc=t=>Math.abs(t)<1e-7?1:Math.abs(Math.sin(t)/t);
        R(37,24,192,192,mint,"none",0);
        for(let d=-96;d<96;d+=2){
          const dark=v=>"rgba(11,20,32,"+num(1-sinc(2*pi*(d+1)*step/(4.2*v)),3)+")";
          R(133+d,24,2.1,192,dark(w),"none",0);
          R(37,120+d,192,2.1,dark(h),"none",0);
        }
        L(37,120,229,120,dim,1,true);L(133,24,133,216,dim,1,true);
        R(133-x,120-y,2*x,2*y,"none",gold,0);
        for(const side of [-1,1]){
          L(133+side*x,120-y,133+side*x,120+y,gold,2);
          L(133-x,120+side*y,133+x,120+side*y,gold,2);
        }
        W(358,25,unit(rows[0].z,"m"),ink,18);
        const a=rows[0].x*.4,b=rows[1].x*.4;
        R(358-a/2,81-b/2,a,b,steel,mint,1);
        W(358,138,rows[0].x+" × "+rows[1].x+" μm",mint,18);
        W(358,173,"↔ ±"+unit(gap(i),"mm"),gold,18);
        W(358,203,"↕ ±"+unit(gap(j),"mm"),gold,18);
      },
      live,
      judge([i,j]){
        const right=near(gap(i),w/2,step/2),top=near(gap(j),h/2,step/2),ok=right&&top;
        return verdict(ok,live([i,j]),ok?"縦と横でそれぞれスリットの最初の暗線が現れ、4辺が中央の明るい部分を囲んだ。":!right?"最初の記録を確認しよう。左右の枠線の間隔が実測した全幅だ。":"2件目の幅で上下を確かめよう。穴の高さが縦方向の暗線を決める。");
      }
    };
  });

  register("polarization","同じ明るさの2枚を見分ける",
    "中間の角度が違っても出口が同じ明るさになる、真っ暗でない2件を探す。両方の配置を残し、最後の板を一緒に回そう。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(a)===reading(b));
    if(!rows)return {need:"ゼロでない同じ明るさの記録が2件必要だ。中間の角度の和が直角になる組を試そう。"};
    const out=(r,i)=>reading(r)*(Math.cos((3*i-r.x)*deg)/Math.sin(r.x*deg))**2;
    const contrast=i=>Math.abs(out(rows[0],i)-out(rows[1],i));
    const max=Math.max(...pts(59,contrast));
    const live=([i])=>3*i+"° · "+rows.map(r=>num(out(r,i))+" %").join(" / ");
    return {
      keys:keys(rows),
      ask:"最後の板の共通の透過軸を 3° 刻みで回し、2つの出口で強度の差が最大になる向きを探そう。",
      hint:"90°で同じ明るさでも、最後の板に届く前は異なる。最後の投影の効果を除き、新しい軸と中間の板の角度を比べよう。",
      axes:[axis("最後の板の軸の角度",59,30,i=>3*i+"°")],
      grips:()=>[rail(0,pts(59,i=>polar(153,161,118,-3*i*deg)),gold)],
      draw([i],t){
        const angle=-3*i*deg;
        arc(153,161,118,-pi,0,steel,7,80);
        for(let k=0;k<=60;k+=2)L(...polar(153,161,k%10?112:105,-3*k*deg),...polar(153,161,121,-3*k*deg),dim,2);
        for(const [j,r] of rows.entries()){
          const v=out(r,i),x=338+83*j,col=j?blue:mint;
          L(153,161,...polar(153,161,101,-r.x*deg),col,2,true);
          W(x,25,r.x+"°",col,19);R(x-17,48,34,132,steel,"none",3);
          R(x-17,180-v*1.32*t,34,v*1.32*t,col,"none",3);
          const h=180-reading(r)*1.32;L(x-24,h,x+24,h,ink,2,true);
          W(x,207,num(v)+" %",col,16);
        }
        L(153,161,...polar(153,161,118,angle),gold,3.5);
        L(34,161,272,161,dim,1.5);C(153,161,5,ink);
        W(151,209,3*i+"°",gold,21);
      },
      live,
      judge([i]){
        const ok=near(contrast(i),max,1e-7);
        return verdict(ok,live([i])+" · |Δ| = "+num(contrast(i))+" %",ok?"中間の板で失う光の量が違う。最後の板を回すと、その差が最もはっきりした。":near(contrast(i),0,.01)?"まだ同じ明るさだ。元の直角から離してみよう。":"片方の高さだけでなく、2本の高さの差を比べよう。");
      }
    };
  });

// Each recorded intensity includes the original 90° analyser. Undo only
  // that projection. Axes are unoriented lines, so angles repeat at 180°.
  kit.inquiry.revise("polarization","同じ明るさの光を区別できる？",
    "最後の偏光板が90°のとき、同じ明るさでゼロでない中間板の角度を二つ探そう。両方の配置を残し、最後の板を別々に回せるようにする。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(a)===reading(b));
    if(!rows)return {need:"ゼロでない同じ明るさの記録が2件必要だ。中間の角度の和が直角になる組を試そう。"};
    const power=(r,i)=>reading(r)*(Math.cos((3*i-r.x)*deg)/Math.sin(r.x*deg))**2;
    const gap=(i,j)=>3*Math.min(Math.abs(i-j),60-Math.abs(i-j));
    const describe=(r,i)=>"#"+r.n+"  "+3*i+"° → "+num(power(r,i))+"%";
    const live=([i,j])=>describe(rows[0],i)+" · "+describe(rows[1],j)+" · Δθ = "+gap(i,j)+"°";
    const cx=[112,368],y=134,col=[gold,mint];
    const dials=cx.map(x=>pts(59,i=>polar(x,y,94,-3*i*deg)));
    return {
      keys:keys(rows),
      ask:"最後の板をそれぞれ回して、出射光の偏光方向を直交させよう。各センサーは2%以上、明るさの差は1ポイント以内にする。",
      hint:"破線は中間板、実線は最後の板。まず実線を直交させ、同じ向きに同じ目盛りずつ回そう。自分の破線に近いほど、その光は明るい。",
      axes:rows.map(r=>axis("#"+r.n+" 最後の角度",59,30,i=>3*i+"°")),
      grips:()=>dials.map((path,i)=>rail(i,path,col[i])),
      draw(a,t){
        const angle=gap(...a);
        for(const [k,r] of rows.entries()){
          const x=cx[k],v=power(r,a[k]),theta=-a[k]*3*deg,color=col[k];
          W(x,18,"#"+r.n+"  "+r.x+"° → "+3*a[k]+"°",color,19);
          arc(x,y,94,-pi,0,steel,7,72);
          for(let m=0;m<=60;m++){
            const u=-3*m*deg;
            L(...polar(x,y,m%5?89:82,u),...polar(x,y,97,u),m%5?steel:ink,m%5?1.1:2.2);
          }
          C(x,y,57,"#102539",dim,2);
          for(const h of [-36,-18,0,18,36]){
            const d=Math.sqrt(55**2-h*h),p=polar(x,y,h,theta+pi/2);
            L(...polar(...p,-d,theta),...polar(...p,d,theta),steel,1.6);
          }
          // Spot area scales with irradiance, with a separate numerical readout.
          C(x,y,53*Math.sqrt(Math.max(v,0)*t/100),color);
          L(...polar(x,y,-55,-r.x*deg),...polar(x,y,78,-r.x*deg),ink,2.2,true);
          L(...polar(x,y,-56,theta),...polar(x,y,94,theta),bg,6);
          L(...polar(x,y,-56,theta),...polar(x,y,94,theta),color,3.4);
          C(x,y,5,ink,bg,1.5);
          W(x,216,num(v)+" %",color,20);
        }
        // The small common reference compares orientations, not intensities.
        W(240,77,"Δθ",dim,17);W(240,100,angle+"°",ink,19);
        C(240,156,27,bg,steel,2);
        for(const [i,k] of a.entries()){
          const u=-3*k*deg;
          L(...polar(240,156,-24,u),...polar(240,156,24,u),col[i],i?3:5);
        }
        C(240,156,3,ink);
        W(240,216,"|Δ| "+num(Math.abs(power(rows[0],a[0])-power(rows[1],a[1]))),ink,16);
      },
      live,
      judge([i,j]){
        const [p,q]=[power(rows[0],i),power(rows[1],j)];
        const crossed=gap(i,j)===90,seen=Math.min(p,q)>=2,match=near(p,q,1);
        return verdict(crossed&&seen&&match,live([i,j]),!crossed?
          "直角になっていない。出射光の偏光方向は最後の板で決まる。中央の2本の実線を見よう。":!seen?
          "少なくとも一方が暗すぎる。明るさが近いだけでは足りない。暗い点の反対側も試そう。":!match?
          "方向は直交した。2枚を同じ向きに1目盛り動かそう。差が広がれば逆に回そう。":
          "両方のセンサーが反応した。明るさは近くても偏光方向は直角なので、検光子でもう一方だけを遮れる。");
      }
    };
  });

  register("dispersion","一番手前で2色を見分ける",
    "同じガラスで2種類の波長を測ろう。幅 2 mm の受光板をガラスの中で動かし、2色を見分けられる最も浅い位置を探す。",
    c=>{
    const materials=[4,8,8,4],nm=[450,650,550,600];
    const rows=duo(c,(a,b)=>materials[a.x]===materials[b.x]);
    if(!rows)return {need:"B が同じで波長だけ違う2件が必要だ。ガラスの違いによる角度の差を除こう。"};
    const shift=(r,j)=>20*j*(Math.tan(reading(r)*deg)-Math.tan(28.15*deg));
    const x=i=>(i-18)/10,X=v=>166+46*v,Y=j=>38+5.04*j;
    const delta=j=>Math.abs(shift(rows[1],j)-shift(rows[0],j));
    const live=([i,j])=>"z = "+unit(2*j,"cm")+" · x = "+unit(x(i),"mm")+" · Δ = "+unit(delta(j),"mm",3);
    return {
      keys:keys(rows),
      ask:"受光板を上下に動かして深さを選び、左右で中心を合わせる。2点が板の上で 1.6 mm 以上離れる最小の深さを、表示された角度から求めよう。",
      hint:"横は 28.15° の基準光からのずれを拡大している。各光の横位置は深さに屈折角の正接を掛けた値だ。2点の差を比べよう。",
      axes:[axis("受光板の中心のずれ",36,18,i=>unit(x(i),"mm")),axis("入射面からの深さ",32,6,j=>unit(2*j,"cm"))],
      grips:()=>[pad(0,1,pts(36,i=>pts(32,j=>[X(x(i)),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        R(24,35,284,173,steel,"none",3);scale(24,38,24,Y(32),32,4,7);
        L(X(0),38,X(0),Y(32),dim,1.5,true);
        W(166,17,"28.15°",dim,17);
        const h=Y(j),z=X(x(i));
        L(z-46,h,z+46,h,gold,5);
        for(const d of [-46,46])L(z+d,h-8,z+d,h+8,gold,3);
        for(const [k,r] of rows.entries()){
          const c=[violet,red,mint,gold][r.x],pos=shift(r,j);
          L(166,38,X(shift(r,32)),Y(32),c,2.6,k===0);
          if(near(pos,x(i),1))C(X(pos),h,5,c,ink,1.4);
          const y=35+64*k;
          W(394,y,nm[r.x]+" nm",c,18);W(394,y+25,num(reading(r))+"°",ink,17);
        }
        W(394,171,"Δ "+unit(delta(j),"mm",3),gold,17);
        W(394,202,unit(2*j,"cm"),ink,19);W(166,222,"↔ 2 mm",gold,17);
      },
      live,
      judge([i,j]){
        const fit=rows.every(r=>near(shift(r,j),x(i),1)),split=delta(j)>=1.6,first=j>0&&delta(j-1)<1.6;
        return verdict(fit&&split&&first,live([i,j]),!split?"2点が近すぎる。ガラスの中をもう少し進ませよう。":!first?"2点は分かれた。もっと浅い位置で両方を受けられないかな。":!fit?"深さは合った。左右に動かして2色とも受けよう。":"屈折角の小さな差がこの深さで広がり、初めて2色を見分けられた。");
      }
    };
  });

  register("grating","重なる線を次の格子で分ける",
    "出る角度が同じで色の違う線を2つ探そう。重なった光を平行にして、同じ仕様の2枚目の格子に垂直に入れる。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===reading(b));
    if(!rows)return {need:"波長と次数を両方変え、同じ角度の組を探そう。波長と次数の積を比べよう。"};
    const nm=[450,450,450,550,675,675],order=[1,2,3,2,1,2];
    const [a,b]=rows.slice().sort((a,b)=>nm[a.x]-nm[b.x]);
    const aim=r=>Math.asin(Math.sin(reading(r)*deg)/order[r.x])/deg;
    const port=i=>i+11,X=i=>42+36*i,Y=j=>j?170:70;
    const live=([i,j])=>nm[a.x]+" nm → "+port(i)+"° · "+nm[b.x]+" nm → "+port(j)+"°";
    return {
      keys:keys(rows),
      ask:"2枚目の共通の目盛りで、上は短い波長、下は長い波長の受光クリップをタップして付けよう。どちらも正の1次光に最も近い整数度を選ぶ。",
      hint:"最初の角度は同じでも次数は違う。その角度の正弦を各次数で割ると、2枚目の1次光の正弦になる。",
      axes:[axis("短波長の受光口",11,5,i=>port(i)+"°"),axis("長波長の受光口",11,5,i=>port(i)+"°")],
      grips:()=>[0,1].flatMap(j=>pts(11,i=>handle([j],X(i),Y(j),a=>{a[j]=i;return a;},j?red:violet,
        {tap:true,mark:false,radius:17,name:(j?"675 nm · ":"450 nm · ")+port(i)+"°"}))),
      draw(values,t){
        for(let i=0;i<=11;i++){
          const x=X(i);
          L(x,89,x,151,steel,1.8);W(x,120,port(i)+"°",ink,16);
        }
        for(const [j,r] of [a,b].entries()){
          const y=Y(j),col=j?red:violet,u=X(values[j]);
          W(240,j?215:25,nm[r.x]+" nm · m = "+order[r.x]+" → 1",col,18);
          R(20,y-18,440,36,steel,"none",7);
          for(let k=0;k<=11;k++){
            C(X(k),y,10,bg,dim,1.5);
            if(k!==values[j])C(X(k),y,3,col);
          }
          R(u-14,y-17,28,34,bg,col,4);
          C(u,y,7,col);L(u,y+(j?-15:15),u,y+(j?-34:34),col,2.6);
        }
      },
      live,
      judge([i,j]){
        const first=near(port(i),aim(a),.5),second=near(port(j),aim(b),.5),ok=first&&second;
        return verdict(ok,live([i,j]),ok?"次数をそろえると色が分かれた。元の重なりは波長と次数の積が等しかったからだ。":!first?"短い波長は元の高い次数から1次に戻す。角度そのものを次数で割らないようにしよう。":"長い波長の1次光は中央からより遠い。元の次数を確かめよう。");
      }
    };
  });

  register("critical-angle","光束ごと切り替わる角度の窓",
    "2種類の液体で、60°より小さい臨界角と大きい臨界角を測る。次は60°を含む扇形の光束に広げよう。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-60)*(reading(b)-60)<0);
    if(!rows)return {need:"同じ60°の光が一方の液体で全反射し、他方では一部が出る組を探そう。"};
    const [a,b]=rows.map(reading).sort((u,v)=>u-v),lo=i=>54+i/4,hi=j=>60+j/4;
    const dir=v=>(8*(v-60.5)-90)*deg,point=(r,v)=>polar(187,204,r,dir(v));
    const live=([i,j])=>lo(i)+"° ～ "+hi(j)+"° · Δθ = "+(hi(j)-lo(i))+"°";
    return {
      keys:keys(rows),
      ask:"2つの弧で光束を広げよう。一方では全体が全反射し、他方では全ての光線が一部ずつ液体に入るようにする。境界に沿う光を含めず、最も広くしよう。",
      hint:"内側の弧は小さい角、外側は大きい角を 0.25° 刻みで動かす。全反射は最小の角、全てに屈折があるかは最大の角で確かめよう。",
      axes:[axis("小さい角の端",24,24,i=>lo(i)+"°"),axis("大きい角の端",32,0,j=>hi(j)+"°")],
      grips:()=>[rail(0,pts(24,i=>point(113,lo(i))),mint),rail(1,pts(32,j=>point(172,hi(j))),gold)],
      draw([i,j],t){
        const l=lo(i),h=hi(j);
        P([[187,204],...pts(36,(_,u)=>point(171,mix(l,h,u)))],steel,1,steel,true);
        for(let k=0;k<=10;k++)L(187,204,...point(170,mix(l,h,k/10)),dim,1.4);
        for(const [k,r] of [113,172].entries()){
          const high=k?68:60,low=k?60:54,col=k?gold:mint,v=k?h:l;
          arc(187,204,r,dir(low),dir(high),col,2);
          for(let n=low;n<=high;n+=.25)L(...point(r-((n%1)?5:11),n),...point(r,n),dim,1.4);
          L(187,204,...point(177,v),col,2.8);
          W(406,58+k*76,v+"°",col,20);
          W(406,84+k*76,"θc "+num(k?b:a)+"°",dim,17);
        }
        L(187,204,...point(177,60),ink,1.7,true);C(187,204,4,ink);
        W(178,225,"60° · ×8",ink,17);
      },
      live,
      judge([i,j]){
        const l=lo(i),h=hi(j),tight=l-.25<=a&&h+.25>=b,ok=l>a&&h<b&&tight;
        return verdict(ok,live([i,j]),ok?"両端が2つの臨界角の間に収まり、液体を換えると光束全体が切り替わる。":l<=a?"小さい角の端の傾きが不足し、全てを全反射させられない。":h>=b?"大きい角の端が高い方の臨界角以上で、この側は液体に入らない。":"切り替えられたが、少なくとも片方がもう1目盛り広がる。");
      }
    };
  });

  register("refraction-slab","2方向の横ずれを補う",
    "厚さの異なる平行板を1枚ずつ測る。1枚目で右にずらし、2枚目は元の光軸の周りに90°回して上にずらす。3枚目で補正しよう。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"同じ材質の別の厚さも測ろう。厚さ 1 mm あたりのずれが同じか確かめよう。"};
    const delay=n=>Math.SQRT1_2*(1-Math.tan(Math.asin(Math.SQRT1_2/n)));
    const fits=c.zs.filter(n=>rows.every(r=>near(r.x*delay(n),reading(r),.00051)));
    if(fits.length!==1)return {need:"別の厚い板でも測ろう。まだ2件から共通のずれの比を決められない。"};
    const [a,b]=rows.map(reading),at=(i,j)=>[237-5.04*i,30+5.04*j];
    const factor=delay(1.5),thick=(i,j)=>Math.hypot(i,j)/4/factor;
    const turn=(i,j)=>i||j?num(180+Math.atan2(j,i)/deg,1)+"°":"—";
    const live=([i,j])=>"Δx = "+unit(-i/4,"mm")+" · Δy = "+unit(-j/4,"mm")+" · "+unit(thick(i,j),"mm")+" · "+turn(i,j);
    return {
      keys:keys(rows),
      ask:"右上の点から補正板のずれの矢印を引き、光を元の軸に戻そう。0.25 mm 刻みの最も近い点を選ぶ。右図に板厚と右向きからの方位を示す。",
      hint:"各板の出射方向は変わらないので、ずれをベクトルとしてつなげられる。補正板は屈折率 1.5 で、厚さ 1 mm につき約 0.329 mm ずれる。",
      axes:[axis("左向きの補正",34,0,i=>unit(i/4,"mm")),axis("下向きの補正",34,0,j=>unit(j/4,"mm"))],
      grips:([i,j])=>[handle([0,1],...at(i,j),(_,[x,y],[u,v])=>[round(i+(u-x)/5.04,34),round(j+(y-v)/5.04,34)],gold)],
      draw([i,j],t){
        const [x,y]=at(i,j),w=thick(i,j)*1.75;
        for(let k=0;k<=32;k+=4){
          const [z,h]=at(k,k);
          L(z,30,z,211,steel,1.4);L(57,h,237,h,steel,1.4);
          if(k%8===0){W(z,224,-k/4,dim,16);W(31,h,-k/4,dim,16);}
        }
        L(x,y,237,y,dim,1.6,true);L(x,y,x,30,dim,1.6,true);
        L(237,30,x,y,gold,3);C(237,30,4,ink);
        W(364,25,"→ "+unit(rows[0].x,"mm")+" · ↑ "+unit(rows[1].x,"mm"),ink,16);
        const angle=Math.atan2(j,-i),mid=[335,106];
        C(...mid,50,"none",dim,2);L(282,106,388,106,steel,1.5);L(335,53,335,159,steel,1.5);
        if(i||j)A(...mid,...polar(...mid,44,angle),gold,3);
        R(430-w/2,73,w,65,steel,blue,2);
        W(334,187,turn(i,j),gold,17);W(414,212,unit(thick(i,j),"mm"),blue,17);
      },
      live,
      judge([i,j]){
        const x=a-i/4,y=b-j/4,ok=near(x,0,.125)&&near(y,0,.125);
        return verdict(ok,live([i,j])+" · |Δ| = "+unit(Math.hypot(x,y),"mm",3),ok?"2つのずれは直交している。最後の板で合成したずれを打ち消せた。":!near(x,0,.125)?"最初の板で右に動いた分を水平に戻そう。":"縦のずれが残っている。2枚目は直角に回した。板の厚さをそのままずれとはみなせない。");
      }
    };
  });

  register("optical-instruments","望遠鏡を2本つなぐ",
    "倍率が異なり、無限遠にピントの合う望遠鏡を2本測ろう。片方は接眼側から光を入れて直列につなぐ。遮りは無視し、小角近似を使う。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)!==reading(b));
    if(!rows)return {need:"対物か接眼レンズを換えて別の倍率を測ろう。鏡筒の長さは違ってもよい。"};
    const mag=i=>reading(rows[1-i])/reading(rows[i]);
    const phi=j=>(-131+2.1*j)*deg,theta=j=>j*.05;
    const live=([i,j])=>(i?"B ↶":"A ↶")+" · θ = "+num(theta(j))+"°";
    return {
      keys:keys(rows),
      ask:"左から光を入れる。鏡筒を押して逆向きの方を交替し、合成倍率を1より大きくする。拡大した目盛りに、元は0.5°離れた二重星の見える間隔を示そう。",
      hint:"逆向きに使うと角倍率は逆数になる。2回倒立して向きは元に戻り、角度には倍率が順に掛かる。",
      axes:[choice("逆向きの鏡筒",["A","B"]),axis("二重星の見える角度",60,0,j=>num(theta(j))+"°")],
      grips:()=>[...pts(1,k=>handle([0],115,k?168:72,([,j])=>[k,j],mint,{tap:true,name:"鏡筒の向きを交換"})),rail(1,pts(60,j=>polar(321,181,124,phi(j))),gold)],
      draw([i,j],t){
        for(const [k,r] of rows.entries()){
          const y=k?168:72,col=k?blue:mint,reverse=i===k;
          W(115,k?215:25,(k?"B":"A")+" × "+num(reading(r),3)+(reverse?" ↶":""),col,18);
          const x=reverse?189:43,z=232-x;
          R(43,y-19,146,38,steel,dim,4);
          for(const [u,v] of [[x,26],[z,14]]){
            P(pts(24,(_,a)=>[u+5*Math.cos(tau*a),y+v*Math.sin(tau*a)]),col,1.5,bg,true);
          }
          const f=mix(x,z,r.x/(r.x+r.z));
          for(const s of [-1,1])P([[x,y+s*14],[f,y],[z,y-s*14/reading(r)]],col,1.5);
          A(15,y,35,y,ink,2.3);
        }
        arc(321,181,124,phi(0),phi(60),dim,2.4);
        for(let n=0;n<=60;n+=2)L(...polar(321,181,n%10?118:111,phi(n)),...polar(321,181,124,phi(n)),dim,1.5);
        for(const k of [0,j]){
          L(321,181,...polar(321,181,124,phi(k)),k?gold:dim,2);
          diamond(...polar(321,181,102,phi(k)),6,k?gold:ink);
        }
        W(346,212,num(theta(j))+"°",gold,20);
      },
      live,
      judge([i,j]){
        const m=mag(i),ok=m>1&&near(theta(j),.5*m,.025);
        return verdict(ok,live([i,j]),ok?"片方で拡大、もう片方を逆にして縮小した。2回倒立した星は元より離れて見える。":m<=1?"逆向きの鏡筒で拡大が打ち消された。向きを交換してみよう。":"通常の倍率を逆向きの方の倍率で割り、元の0.5°に掛けよう。");
      }
    };
  });

  register("malus-law","2組の光の分岐で分ける",
    "0°、45°、90°を避けて検光子の角度を2つ選び、両方の透過率を説明する偏光方向を探そう。別の分光器の読みを予測する。",
    c=>{
    const away=r=>r.x%45!==0,fit=(v,r)=>near(100*Math.cos((v-r.x)*deg)**2,reading(r),.0051);
    const fits=(a,b)=>c.zs.filter(v=>fit(v,a)&&fit(v,b));
    const rows=duo(c,(a,b)=>away(a)&&away(b)&&fits(a,b).length===1);
    if(!rows)return {need:"15°、30°、60°、75°、120°、150° のうち、ほかの候補を除外できる2件を探そう。"};
    const source=fits(...rows)[0],response=v=>100*Math.cos((v-source)*deg)**2;
    const target=[response(0)-response(90),response(45)-response(135)];
    const value=i=>(i-20)*5;
    const fork=(k,i)=>{
      const axis=(k?45:0)+(i<20?90:0);
      return polar(k?353:70,158,4.4*Math.abs(i-20),-axis*deg);
    };
    const live=([i,j])=>"Δ₁ = "+value(i)+" % · Δ₂ = "+value(j)+" %";
    return {
      keys:keys(rows),
      ask:"交点から明るい出口へ引こう。長さは2方向の透過率の差、同じなら交点で止める。入射光を 100% とし、1目盛りは 5% だ。",
      hint:"直交した2方向で別々に測った透過率の和は100%。偏光方向を求めてどちらに多く光が行くか考えよう。",
      axes:[axis("水平から垂直を引く",40,13,i=>value(i)+" %"),axis("斜め2方向の差",40,26,i=>value(i)+" %")],
      grips:()=>pts(1,k=>rail(k,pts(40,i=>fork(k,i)),k?blue:mint)),
      draw(a,t){
        for(const [k,v] of a.entries()){
          const [x,y]=fork(k,20),z=k?354:121,col=k?blue:mint;
          const plus=50+value(v)/2,minus=100-plus;
          W(z,20,k?"45° − 135°":"0° − 90°",ink,18);
          for(const s of [-1,1]){
            const p=fork(k,20+20*s);
            L(x,y,...p,steel,8);
            for(let n=0;n<=20;n+=2)C(...fork(k,20+n*s),n%10?1.8:3,dim);
            const q=k?polar(...p,29,s===1?-pi/4:-3*pi/4):s===1?[p[0]+30,p[1]]:[p[0],p[1]-25];
            W(...q,((k?45:0)+(s<0?90:0))+"°",s<0?violet:col,17);
          }
          diamond(x,y,6,ink);
          L(x,y,...fork(k,v),v<20?violet:col,4);
          L(z-89,191,z+89,191,violet,8);
          L(z-89,191,z-89+1.78*plus,191,col,8);
          L(z,183,z,199,ink,2);
          W(z,218,num(plus,1)+" − "+num(minus,1)+" %",ink,17);
        }
      },
      live,
      judge(a){
        const good=a.map((v,k)=>near(value(v),target[k],2.5));
        return verdict(good.every(Boolean),live(a),good.every(Boolean)?"同じ偏光方向から最初の2件を説明し、2組の直交する分光結果も予測できた。":!good[0]?"水平との角度から余弦の2乗を求め、もう片方の光も引こう。":"水平の差は合った。検光子を一緒に45°回し、どちらが明るいか見直そう。");
      }
    };
  });

  register("thin-film","くさび膜を重ねて均一に",
    "厚さが違っても同じ明るさの2枚を測る。薄い方から厚い方へ直線的に変わる円形の膜を作り、同じ材質、同じ傾きの膜を重ねよう。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===reading(b));
    if(!rows)return {need:"最も明るい厚さの両側から、反射の読みが同じ2つの厚さを探そう。"};
    const [a,b]=rows.map(r=>r.x).sort((a,b)=>a-b),m=(a+b)/2,s=(b-a)/2;
    const center=j=>80+10*j,phi=i=>i*pi/12,point=(i,j)=>polar(126,117,39+5.7*j,-phi(i));
    const spread=i=>s*Math.hypot(1+Math.cos(phi(i)),Math.sin(phi(i)));
    const live=([i,j])=>15*i+"° · "+unit(center(j),"nm")+" · Σ "+unit(m+center(j)-spread(i),"nm",1)+" … "+unit(m+center(j)+spread(i),"nm",1);
    return {
      keys:keys(rows),
      ask:"2枚目が厚くなる向きを矢印の回転で、中央の厚さを長さで決めよう。密着面の反射はない。全体を均一な厚さにし、垂直に入る 540 nm の反射を消そう。",
      hint:"1枚目は右へ厚くなる。2つの傾きを打ち消し、中央での膜内の往復光路長を波長の整数倍にしよう。",
      axes:[axis("2枚目が厚くなる向き",23,4,i=>15*i+"°"),axis("2枚目の中央の厚さ",10,7,i=>unit(center(i),"nm"))],
      grips:([i,j])=>[handle([0,1],...point(i,j),(_,[x,y],[u,v])=>{
        const [a,b]=point(i,j),dx=a-126+x-u,dy=117-b-y+v;
        return [(24+Math.round(Math.atan2(dy,dx)*12/pi))%24,round((Math.hypot(dx,dy)-39)/5.7,10)];
      },gold)],
      draw([i,j],t){
        const c=center(j),dx=1+Math.cos(phi(i)),dy=Math.sin(phi(i)),angle=Math.atan2(-dy,dx);
        C(126,117,96,steel,dim,2);
        for(let n=-20;n<=20;n++){
          const z=4.5*n,h=Math.sqrt(90**2-z*z),d=m+c+spread(i)*z/90;
          const bright=Math.sin(pi*d/200)**2;
          const edge=y=>[126+z*Math.cos(angle)-y*Math.sin(angle),117+z*Math.sin(angle)+y*Math.cos(angle)];
          L(...edge(-h),...edge(h),"rgba(76,245,147,"+num(bright,3)+")",4.4);
        }
        C(126,117,39,"none",dim,1.4);
        A(126,117,210,117,ink,2.5);L(126,117,...point(i,j),gold,4);
        W(348,27,15*i+"° · "+unit(c,"nm"),gold,18);
        const x=271,z=430,h=v=>183-.33*v;
        P([[x,183],[x,h(a)],[z,h(b)],[z,183]],blue,2,steel,true);
        P([[x,h(a)],[x,h(a+c-s*Math.cos(phi(i)))],[z,h(b+c+s*Math.cos(phi(i)))],[z,h(b)]],gold,2,"none",true);
        W(x,209,unit(a,"nm"),blue,17);W(z,209,unit(b,"nm"),blue,17);
      },
      live,
      judge([i,j]){
        const flat=spread(i)<.001,ok=flat&&near((m+center(j))*2*1.35,540,.001);
        return verdict(ok,live([i,j]),ok?"厚くなる向きが逆なので合計はどこでも同じ。往復が1波長で、反射の位相反転により光が打ち消し合う。":!flat?"まだ厚さが変わる向きがある。円の明るい帯を見て2枚の傾きを打ち消そう。":"厚さは均一だ。中央の厚さを変え、外側の2面の間の往復光路長を確認しよう。");
      }
    };
  });

  register("fizeau-light-speed","歯とすき間に別々の光を戻す",
    "歯車が半ピッチ未満と半ピッチより多く回る記録を取ろう。光を2つに分け、すき間の中心から出す。最初の鏡は 8633 m のままだ。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-.5)*(reading(b)-.5)<0);
    if(!rows)return {need:"0.5ピッチ未満と0.5ピッチを超える記録を1つずつ測ろう。"};
    const rate=rows.reduce((s,r)=>s+reading(r)/r.x,0)/2;
    const speed=i=>8+i*.1,d=j=>14000+100*j,u=i=>rate*speed(i),v=(i,j)=>u(i)*d(j)/8633;
    const phi=i=>pi*(.68+1.64*i/80),pos=j=>[221+3.8*j,183-1.65*j];
    const live=([i,j])=>unit(speed(i),"rev/s")+" · "+unit(d(j),"m");
    return {
      keys:keys(rows),
      ask:"調速輪を回して1本目を最初の歯の中心に最も近づける。同じ速さで予備の鏡を動かし、2本目を次のすき間の中心に最も近づけよう。",
      hint:"各光路のピッチ数は回転速度と鏡までの距離の積に比例する。歯の端と中心、すき間を通ることと中心を通ることを区別しよう。",
      axes:[axis("共通の回転速度",80,6,i=>unit(speed(i),"rev/s")),axis("予備の鏡までの距離",60,9,j=>unit(d(j),"m"))],
      grips:()=>[rail(0,pts(80,i=>polar(110,114,87,phi(i))),mint),rail(1,pts(60,pos),gold)],
      draw([i,j],t){
        C(110,114,68,steel,dim,1.6);
        arc(110,114,87,phi(0),phi(80),dim,2);
        for(let k=0;k<40;k++)L(...polar(110,114,68,k*pi/20),...polar(110,114,76,k*pi/20),dim,3);
        L(...polar(110,114,52,phi(i)),...polar(110,114,87,phi(i)),mint,3);
        W(110,114,unit(speed(i),"rev/s"),mint,18);
        for(const [k,z] of [u(i),v(i,j)].entries()){
          const y=20+29*k,x=236+139*z*t,col=k?gold:mint;
          R(230,y,227,21,bg,steel,3);
          for(const p of [.25,1.25])R(236+p*139,y,Math.min(69.5,221-p*139),21,steel,"none",0);
          for(const p of [0,.5,1])L(236+p*139,y-3,236+p*139,y+25,dim,1.3,true);
          C(x,y+10,5,col);
        }
        P(pts(60,pos),steel,6);
        const [x,y]=pos(j);
        L(x-6,y-13,x+6,y+13,ink,3);
        W(349,188,unit(d(j),"m"),gold,18);W(331,216,"1 · 8633 m",mint,17);
      },
      live,
      judge([i,j]){
        const tooth=near(u(i),.5,.05*rate),slot=near(v(i,j),1,u(i)*50/8633);
        return verdict(tooth&&slot,live([i,j])+" · "+num(u(i),4)+" / "+num(v(i,j),4),tooth&&slot?"同じ回転速度でも、2本目の光は往復時間が長く、ほぼ1ピッチ分進んだ。":!tooth?"先に1本目の戻り光を歯の中心へ。半ピッチとの差を調べよう。":"回転速度は合った。2本目の往復でちょうど1ピッチ進むようにしよう。");
      }
    };
  });

  register("shadow-pinhole","2枚の倒立像をつなぐ",
    "物体距離を保ち、2つのスクリーンの距離で測る。1枚目の矢の根元は元の穴の正面にある。2枚目では穴だけを移動し、両方の写真の原点は同じにする。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x);
    if(!rows)return {need:"矢を同じ物体距離に戻し、フィルムと穴の距離だけを変えて測ろう。"};
    const [h,k]=rows.map(reading),m=1+k/12,d=c.target;
    const X=i=>36+4.3*i,Y=j=>32+4.3*j,at=i=>i/4;
    const live=([i,j])=>"↔ "+unit(at(i),"cm")+" · ↕ "+unit(-at(j),"cm");
    return {
      keys:keys(rows),
      ask:"左の穴を動かし、2枚目の矢の根元を1枚目の先端と同じ高さにする。右へのずれは "+unit(d,"cm")+"。"+"各方向で最も近い 0.25 cm 目盛りを選ぶ。",
      hint:"穴を動かすと、穴の移動に加え、矢が穴に対して逆向きに動いた分も効く。像の移動倍率は1に2枚目の像の高さを 12 cm で割った値を足す。",
      axes:[axis("穴を右へ",38,0,i=>unit(at(i),"cm")),axis("穴を下へ",40,0,j=>unit(at(j),"cm"))],
      grips:()=>[pad(0,1,pts(38,i=>pts(40,j=>[X(i),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        R(30,26,177,184,steel,dim,3);
        for(let k=0;k<=40;k+=4){
          if(k<=38)L(X(k),32,X(k),204,dim,1.1,true);
          L(36,Y(k),199,Y(k),dim,1.1,true);
        }
        C(36,32,4,ink);C(X(i),Y(j),8,bg,gold,1.5);
        const px=Math.min(12,175/(m*10+k)),x=266,y=37,z=x+px*m*at(i),v=y+px*m*at(j);
        L(x,y,x+px*9.5*m,y,dim,1.4,true);
        L(x,y+h*px,x+d*px,y+h*px,mint,1.7,true);
        diamond(x+d*px,y+h*px,5,ink);
        for(const [a,b,u,col] of [[x,y,h,mint],[z,v,k,gold]]){
          C(a,b,3,col);
          const e=b+u*px,r=Math.min(6,u*px/2);
          L(a,b,a,e,col,3);P([[a-r,e-r],[a,e],[a+r,e-r]],col,2.7);
        }
        W(360,18,"Δx = "+unit(d,"cm"),ink,17);
        W(117,225,unit(rows[1].z,"cm"),gold,17);
      },
      live,
      judge([i,j]){
        const right=near(at(i)*m,d,m/8),down=near(at(j)*m,h,m/8),ok=right&&down;
        return verdict(ok,live([i,j])+" · Δx = "+unit(m*at(i),"cm")+" · Δy = "+unit(h-m*at(j),"cm"),ok?"穴を下にずらすと、倒立像も下へ、穴より遠く動く。写真の継ぎ目が最も近くなった。":!down?"1枚目の矢先に高さを合わせよう。倒立像の先端は原点の下だ。":"高さは合った。横方向の移動も拡大され、穴は指定されたずれより短く動かす。");
      }
    };
  });

  register("rgb-color-mixing","6区間の露光で明るさを合わせる",
    "カメラ用に2色の光を用意する。灰色換算で 20% より明るい色と暗い色を1つずつ測ろう。交互に点灯し、露光後に 20% の灰色と同じ明るさにできるかな。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-20)*(reading(b)-20)<0);
    if(!rows)return {need:"20%より明るい色と暗い色の組を探そう。ちょうど20%の灰色は使わない。"};
    const [a,b]=rows.slice().sort((r,s)=>reading(s)-reading(r));
    const rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]],u=rgb[a.x],v=rgb[b.x];
    // Sum linear exposure first. Encode sRGB only for the screen.
    const color=values=>"rgb("+values.map(z=>Math.round(255*(z<=.31308?.1292*z:1.055*(z/100)**(1/2.4)-.055))).join(",")+")";
    const spans=[32,16,8,4,2,1],X=k=>55+74*k;
    const used=val=>spans.reduce((s,d,k)=>s+d*val[k],0),lum=n=>mix(reading(b),reading(a),n/63);
    const live=val=>"A "+used(val)+" / 63 · B "+(63-used(val))+" / 63";
    const names=spans.map(n=>n+"コマの露光");
    return {
      keys:keys(rows),
      ask:"6つのシャッターで A と B を切り替える。数字は各区間のコマ数。全 63 コマの平均の明るさを 20% に最も近づけよう。",
      hint:"測った明るさに各色の点灯コマ数を掛け、2色分を足して 63 で割ろう。色が違っても灰色換算の明るさは同じになる。",
      axes:names.map((name,k)=>choice(name,["B","A"],1-k%2)),
      grips:()=>spans.map((_,k)=>handle([k],X(k),76,a=>{a[k]=1-a[k];return a;},gold,{tap:true,mark:false,radius:34,name:names[k]})),
      draw(val,t){
        for(const [k,r] of [a,b].entries()){
          const x=42+229*k;
          R(x,13,36,25,color(rgb[r.x]),ink,2);
          W(x+105,26,(k?"B · ":"A · ")+unit(reading(r),"%"),ink,18);
        }
        let start=0;
        const n=used(val);
        for(const [k,d] of spans.entries()){
          const x=X(k),c=val[k]?color(u):color(v),tone=val[k]?gold:dim;
          R(x-29,52,58,60,steel,tone,7);
          R(x-23,58,46,23,c,ink,3);
          W(x,97,d+(val[k]?" A":" B"),ink,17);
          R(35+6.5*start,124,6.5*d,21,c,dim,1);
          start+=d;
        }
        L(35+409.5*t,121,35+409.5*t,149,ink,2.7);
        const y=lum(n),blend=u.map((q,k)=>mix(v[k],q,n/63));
        for(const [j,values] of [blend,[y,y,y],[20,20,20]].entries()){
          const x=94+146*j;
          R(x-58,158,116,43,color(values),dim,3);
          W(x,218,["RGB","Y","20 %"][j],ink,17);
        }
      },
      live,
      judge(val){
        const n=used(val),y=lum(n),ok=near(y,20,(reading(a)-reading(b))/126);
        return verdict(ok,live(val)+" · Y = "+num(y,3)+" %",ok?"2色の露光時間の比で目標の明るさに最も近づいた。同じ明るさでも色は違う。":y>20?"明るすぎる。A を短くしよう。長い区間で減らしすぎた分は短い区間で戻せる。":"暗すぎる。A の時間を増やそう。長い区間で大きく、短い区間で細かく調整できる。");
      }
    };
  });

  register("fiber-optics","中継器をどこに入れるか",
    "直線部分の長さを2回変えて、機械室で共通の損失を調べよう。その先の 50 km の線に、元の強さで再送する中継器を1台だけ入れる。",
    c=>{
    const rows=duo(c);
    if(!rows)return {need:"別の長さでも測り、1 km ごとに 0.2 dB の直線の損失を引こう。"};
    const fits=c.zs.filter(n=>rows.every(r=>near(100*10**(-(.2*r.x+1.5*n)/10),reading(r),.0051)));
    if(fits.length!==1)return {need:"2つの割合から固定の損失を特定できない。異なる長さで同じ急な曲がりの数になるか確認しよう。"};
    // The mountain pass is a route drawing; each bend here is gradual.
    const a=i=>1.5*fits[0]+i*.1,b=i=>10-i*.1,worst=i=>Math.max(a(i),b(i));
    const knots=[[39,62],[151,146],[243,77],[329,141.5],[441,57.5]];
    const path=pts(100,(i,t)=>{
      const dist=t*502.5;
      let s=dist;
      for(let k=0;k<4;k++){
        const [x,y]=knots[k],[u,v]=knots[k+1],len=Math.hypot(u-x,v-y);
        if(s<=len||k===3)return [mix(x,u,s/len),mix(y,v,s/len)];
        s-=len;
      }
    });
    const live=([i])=>"A "+unit(i/2,"km")+" · B "+unit(50-i/2,"km");
    return {
      keys:keys(rows),
      ask:"光ファイバーを 0.5 km 刻みでたどって中継器を置こう。中継点と終点の受信率のうち低い方を最大にする。急な曲がりは機械室だけだ。",
      hint:"前半だけに機械室の固定損失を足す。後半は元の強さに戻して送る。両方の損失を dB に直して比べよう。",
      axes:[axis("機械室からの長さ",100,86,i=>unit(i/2,"km"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        P(knots,steel,13);
        if(i>0)P(path.slice(0,i+1),mint,4.5);
        if(i<100)P(path.slice(i),blue,4.5);
        for(let k=0;k<=100;k+=5)C(...path[k],k%10===0?4:2.4,ink);
        const [x,y]=path[i];R(x-12,y-12,24,24,bg,gold,4);
        W(44,24,"? dB",mint,18);W(422,24,"50 km",blue,17);
        W(132,206,"A · "+unit(i/2,"km"),mint,19);
        W(343,206,"B · "+unit(50-i/2,"km"),blue,19);
        L(43,175,437,175,blue,5);L(43,175,43+3.94*i,175,mint,5);
        diamond(43+3.94*i,175,5,gold);
      },
      live,
      judge([i]){
        const ok=(i===0||worst(i)<=worst(i-1)+1e-8)&&(i===100||worst(i)<=worst(i+1)+1e-8);
        return verdict(ok,live([i])+" · "+num(100*10**(-a(i)/10))+" % / "+num(100*10**(-b(i)/10))+" %",ok?"弱い方の受信率を最大にできた。機械室にも損失があり、線を同じ長さにすればよいとは限らない。":a(i)>b(i)?"中継点で弱くなりすぎる。機械室から中継点までを短くしよう。":"終点の方が弱い。中継器を終点側に動かそう。");
      }
    };
  });

  register("human-eye","同じぼけでも焦点はどちら",
    "2つの模型眼で同じ本を見る。網膜の手前と奥に焦点がある、ぼけがゼロでない記録を1件ずつ測り、2つの像を斜めの受光板に結ぼう。",
    c=>{
    const rows=duo(c,(a,b)=>(a.x-19.2)*(b.x-19.2)<0);
    if(!rows)return {need:"ピントの合う焦点距離より短いものと長いものを測ろう。強く集めると光がどこで交わるか見よう。"};
    const signed=r=>Math.sign(r.x-19.2)*reading(r),[a,b]=rows.map(signed);
    const shift=i=>(i-20)/20,delta=j=>(j-34)/10,plane=(i,j,k)=>shift(i)+(k?1:-1)*delta(j)/2;
    const mid=i=>240+78*shift(i);
    const grip=(i,j)=>[mid(i)+39*delta(j),183];
    const live=([i,j])=>"A "+unit(plane(i,j,0),"mm",3)+" · B "+unit(plane(i,j,1),"mm",3);
    return {
      keys:keys(rows),
      ask:"光は左から、右を正とする。各段のひし形は前後2通りの候補だ。白い中点で板を平行移動し、下端で中点を中心に傾ける。交点を符号つきの実測距離に、それぞれ 0.05 mm 以内で合わせよう。",
      hint:"屈折力が大きいほど像距離は短くなる。ぼけの読みは大きさだけだ。網膜に合う焦点距離を先に求め、ずれる向きを考えよう。",
      axes:[axis("受光板の中点",40,20,i=>unit(shift(i),"mm")),axis("下端から上端を引いた差",68,26,j=>unit(delta(j),"mm"))],
      grips:([i])=>[rail(0,line(40,mid(0),121,mid(40),121),ink),rail(1,pts(68,j=>grip(i,j)),gold)],
      draw([i,j],t){
        L(240,36,240,208,dim,2,true);
        for(const [k,r] of rows.entries()){
          const y=k?183:59,col=k?blue:mint;
          L(17,y,462,y,steel,1.6);
          const w=5+2*(21-r.x),u=78*reading(r);
          P(pts(32,(_,v)=>[36+w*Math.sin(tau*v),y+23*Math.cos(tau*v)]),col,2,steel,true);
          for(const s of [-1,1]){
            L(12,y+15*s,36,y+16*s,col,1.7);
            L(36,y+16*s,67,y+12*s,col,1.7);
            L(240,y+s*14,240+s*u,y+s*14,col,1.5,true);
            diamond(240+s*u,y,5,col);
          }
          W(114,k?221:19,(k?"B":"A")+" · f = "+unit(r.x,"mm"),col,17);
          W(365,k?221:19,"±"+unit(reading(r),"mm",4),col,17);
        }
        const x=mid(i),u=x-39*delta(j),v=x+39*delta(j);
        L(u,59,v,183,gold,3.2);mark(u,59,gold,4);mark(x,121,ink,6);
        W(240,19,"0",dim,17);
      },
      live,
      judge([i,j]){
        const one=near(a,plane(i,j,0),.05),two=near(b,plane(i,j,1),.05);
        return verdict(one&&two,live([i,j]),one&&two?"ぼけの大きさだけでは前後を区別できない。板を傾けると両方の像を通せる。":Math.sign(delta(j))!==Math.sign(b-a)?"板の傾きが逆だ。焦点距離が短い方が手前で集まる。":"中点を符号つきの2つの距離の平均にしてから、両端の差を調整しよう。");
      }
    };
  });

  register("camera-exposure","2枚の流れを短く撮る",
    "露出量が同じでシャッター時間の違う2枚を探す。1枚目は水滴を、2枚目は静止した背景を鮮明にしたい。2枚の追い撮り速度は共通だ。",c=>{
    const time=[2,8,16,4,4,8];
    const rows=duo(c,(a,b)=>reading(a)===reading(b)&&time[a.x]!==time[b.x]);
    if(!rows)return {need:"時間と絞りを比べよう。時間を4倍にしたら、どの絞り値で露出を保てるかな。"};
    const [a,b]=rows.map(r=>time[r.x]),speed=i=>.5+i/4,angle=j=>pi*j/6;
    const uv=(i,j)=>polar(0,0,speed(i),angle(j)),flow=polar(0,0,5,pi/6);
    const streak=(i,j)=>{const [x,y]=uv(i,j);return [a*Math.hypot(x-flow[0],y-flow[1]),b*speed(i)];};
    const point=(i,j)=>polar(125,120,20*speed(i),angle(j));
    const live=([i,j])=>unit(speed(i),"px/ms")+" · "+30*j+"°";
    return {
      keys:keys(rows),
      ask:"水滴は右下30°へ 5 px/ms で動く。金色の点でカメラの速度を描こう。角度は右から時計回り。1枚目の水滴と2枚目の背景で、長い方の流れを最小にしよう。",
      hint:"水滴の速度から追う速度を引き、背景は反対に流れる。流れの長さは相対速度の大きさにそれぞれの露光時間を掛けた値だ。",
      axes:[axis("追う速さ",18,0,i=>unit(speed(i),"px/ms")),axis("追う方向",11,9,j=>30*j+"°")],
      grips:([i,j])=>[handle([0,1],...point(i,j),(_,[x,y],[u,v])=>{
        const [gx,gy]=point(i,j),dx=x-u+gx-125,dy=y-v+gy-120;
        return [round((Math.hypot(dx,dy)-10)/5,18),(12+Math.round(Math.atan2(dy,dx)*6/pi))%12];
      },gold)],
      draw([i,j],t){
        for(let n=20;n<=100;n+=20)C(125,120,n,"none",steel,1.8);
        for(let k=0;k<12;k++)L(125,120,...point(18,k),dim,1,true);
        A(125,120,...point(18,1),mint,3.4);L(125,120,...point(i,j),gold,3);
        const dist=streak(i,j),z=145/Math.max(5,dist[0],dist[1]);
        for(const [k,ms] of [a,b].entries()){
          const h=27+k*106,col=k?blue:mint,w=z*dist[k]*t;
          W(354,h,(k?"B · ":"A · ")+unit(ms,"ms"),col,18);
          R(264,h+20,182,31,steel,"none",4);
          L(281,h+35,281+w,h+35,col,6);
          C(281+w,h+35,6,ink);W(353,h+74,unit(dist[k],"px"),ink,17);
        }
      },
      live,
      judge([i,j]){
        const [p,q]=streak(i,j),ok=near(Math.max(p,q),5*a*b/(a+b),1e-8);
        return verdict(ok,live([i,j])+" · "+unit(p,"px")+" / "+unit(q,"px"),ok?"2つの流れが同じ長さだ。どちらかをもっと追うと、もう一方のぼけが増える。":j!==1?"追う方向が水滴と違うと、横方向にも相対運動が残る。":p>q?"1枚目の水滴の流れが長い。もう少し速く追おう。":"2枚目の背景の流れが長い。追う速さを下げよう。");
      }
    };
  });

  register("lens-combination","2組目のレンズはどちら側",
    "測った密着レンズをそれぞれ1枚の薄いレンズとする。離すと全体の屈折力が変わる。どちらもゼロでなく、3～45 cm の間で目標を作れる組を探そう。",
    c=>{
    const gap=(a,b)=>100*(a+b-c.target)/(a*b);
    const rows=duo(c,(a,b)=>{
      const p=reading(a),q=reading(b),d=gap(p,q);
      return p!==0&&q!==0&&p!==q&&d>=3&&d<=45&&Math.min(p,q)*Math.round(d)<100;
    });
    if(!rows)return {need:"一方は収束、もう一方は発散で試そう。密着で屈折力の和が目標より低く、45 cm 離すと目標を超える組を探す。"};
    const [a,b]=rows.map(reading),ideal=gap(a,b);
    const d=i=>Math.abs(i-45),power=i=>a+b-d(i)*a*b/100,before=i=>i<45?a:b;
    const label=i=>i===45?"待機位置":(i<45?"A → B ":"B → A ")+unit(d(i),"cm");
    const live=([i])=>i===45?label(i):label(i)+" · "+unit(power(i),"D",3);
    const loc=i=>i===45?[240,50]:[240+4.2*(i-45),117];
    return {
      keys:keys(rows),
      ask:"A を B の左右どちらかに置く。平行光に対する全体の屈折力が最も近くなる整数 cm の間隔を探す。目標は "+unit(c.target,"D")+"。"+"上から入る平行光は2組目に届く前に光軸を横切ってはいけない。",
      hint:"1枚目を通ると2枚目での高さは元の 1 − dP₁ 倍。d は m で表す。合成屈折力は P₁ + P₂ − dP₁P₂ だが、途中の高さは順序で変わる。",
      axes:[axis("B に対する A の位置",90,45,label)],
      grips:()=>[rail(0,pts(90,loc),gold)],
      draw([i],t){
        const [x,y]=loc(i),first=Math.min(x,240),last=Math.max(x,240);
        const h=i===45?1:1-d(i)*before(i)/100,v=i===45?b:power(i),z=last+Math.min(108,456-last);
        const h2=h-v*(z-last)/420,step=53/Math.max(1,Math.abs(h),Math.abs(h2));
        L(20,117,460,117,dim,1.5,true);
        for(const [a0,b0,col,p] of [[240,117,mint,b],[x,y,gold,a]]){
          P(pts(40,(_,u)=>{
            const s=Math.sin(tau*u),w=5*Math.cos(tau*u);
            return [a0+w*(p>0?1:.55+2.6*s*s),b0+(i===45?23:60)*s];
          }),col,2,steel,true);
        }
        for(const s of [-1,1]){
          P([[24,117+s*step],[first,117+s*step],[last,117+s*step*h],[z,117+s*step*h2]],s>0?dim:ink,2);
        }
        W(99,25,"A · "+unit(a,"D"),gold,18);W(384,25,"B · "+unit(b,"D"),mint,18);
        scale(51,189,429,189,90,5,5);
        W(240,217,label(i),ink,18);
      },
      live,
      judge([i]){
        const right=d(i)>=3&&near(d(i),ideal,.5),clear=1-d(i)*before(i)/100>1e-8;
        return verdict(clear&&right,live([i]),i===45?"まず両方のレンズに光を通そう。":!right?"間隔を調整しよう。空気層の効果には2つの屈折力の積が入る。正負に注意しよう。":!clear?"屈折力は近いが、光が先に軸を横切った。動かせるレンズを反対側に置こう。":"レンズの順序が光の高さの条件を満たし、間隔で全体の屈折力を合わせられた。");
      }
    };
  });

  register("photometry-inverse-square","2灯で最も明るくする",
    "0より高い位置で照明を2回測る。1灯目は上のまま、2灯目は展示板の中心を軸に右側に回し、どちらも中心を照らそう。",c=>{
    const rows=duo(c,(a,b)=>a.x>0&&b.x>0&&a.x!==b.x);
    if(!rows)return {need:"正面は使わず、異なる高さで元の板の照度を測ろう。"};
    const [a,b]=rows.map(reading),[v,u]=rows.map(r=>Math.tan(r.ys[1]*deg));
    const parts=(i,j)=>{
      const scale=Math.hypot(1,i/20,j/20);
      return [a*(1+j*v/20)/scale,b*(1+i*u/20)/scale];
    };
    const value=(i,j)=>{const [x,y]=parts(i,j);return x+y;};
    const max=Math.max(...pts(30,i=>Math.max(...pts(30,j=>value(i,j)))));
    const X=i=>49+5.45*i,Y=j=>194-5.45*j;
    const live=([i,j])=>"n = ("+num(i/20)+", "+num(j/20)+", 1) · "+unit(value(i,j),"lx");
    return {
      keys:keys(rows),
      ask:"金色の点で展示板の法線を動かし、2灯で中心が最も明るくなる向きを探そう。方向を示す格子は前方を1として、横は右、縦は上だ。",
      hint:"距離は変わらず、照度は法線との角の余弦に比例する。元の照度への寄与が大きい方を見て、法線をどちらへ寄せるか考えよう。",
      axes:[axis("法線の右成分",30,30,i=>num(i/20)),axis("法線の上成分",30,30,j=>num(j/20))],
      grips:()=>[pad(0,1,pts(30,i=>pts(30,j=>[X(i),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        for(let k=0;k<=30;k+=5){
          L(X(0),Y(k),X(30),Y(k),steel,1.5);L(X(k),Y(0),X(k),Y(30),steel,1.5);
        }
        const n=Math.hypot(i,j),l=Math.hypot(20,n);
        P(pts(48,(_,k)=>{
          const x=Math.cos(tau*k),y=Math.sin(tau*k),z=n?(i*x+j*y)/n**2*(1-20/l):0;
          return [351+51*(x-z*i),79-51*(y-z*j)];
        }),dim,1.8,steel,true);
        for(const [k,f] of parts(i,j).entries()){
          const col=k?blue:mint,x=X(k?20*u:0),y=Y(k?0:20*v);
          L(X(0),Y(0),x,y,col,2.5);mark(x,y,col,6);
          W(358,164+k*34,(k?"B · ":"A · ")+unit(f,"lx"),col,18);
        }
        L(X(0),Y(0),X(i),Y(j),gold,3.5);L(351,79,351+64*i/l,79-64*j/l,gold,3.5);
        W(26,109,"A",mint,18);W(136,219,"B",blue,18);
      },
      live,
      judge([i,j]){
        const s=value(i,j),ok=near(s,max,1e-7);
        return verdict(ok,live([i,j]),ok?"2灯の余弦による寄与の和が最大になった。法線が角を二等分するとは限らない。":s<value(i,Math.min(j+1,30))?"上向きの成分を増やし、上の灯をより垂直に受けられる。":s<value(i,Math.max(j-1,0))?"法線が上向きすぎて右の灯の寄与が小さくなっている。":"上下は近い。左右に1目盛りずつ動かした合計を比べよう。");
      }
    };
  });

  register("prism-spectrometer","光を大きく曲げるプリズム",
    "同じガラスで作った2個のプリズムの最小偏角を測る。同じ材質の二等辺プリズムに左の斜面から垂直に入射し、底面で反射して右の斜面から垂直に出す。",
    c=>{
    const rows=duo(c);
    if(!rows)return {need:"頂角を変え、対称な光路で最小偏角をもう一度測ろう。"};
    const fits=c.zs.filter(n=>rows.every(r=>near(Math.asin(n*Math.sin(r.x*deg/2))*2/deg-r.x,reading(r),.0051)));
    if(fits.length!==1)return {need:"まだ2つの偏角から共通の屈折率を選べない。頂角を大きくして測ろう。"};
    const crit=Math.asin(1/fits[0])/deg,angle=i=>20+2*i,point=i=>polar(206,26,176,angle(i)*deg);
    const live=([i])=>"α = "+angle(i)+"° · Δθ = "+(180-2*angle(i))+"°";
    return {
      keys:keys(rows),
      ask:"右下の頂点を動かして両底角を変える。底の外は空気で、境界に沿うだけでなく全反射が必要だ。使える目盛りのうち光が最も大きく曲がる角を選ぼう。",
      hint:"2件の最小偏角から同じ屈折率を求めよう。底面への入射角は底角に等しく、曲がる角は180°から底角の2倍を引いた値だ。",
      axes:[axis("底角",25,22,i=>angle(i)+"°")],
      grips:()=>[rail(0,pts(25,point),gold)],
      draw([i],t){
        const w=angle(i)*deg,[x,y]=point(i),p=(y-26)*Math.cos(w),s=Math.sin(w),u=Math.cos(w);
        P([[206,26],[x,y],[412-x,y]],blue,2,steel,true);
        P(pts(25,point),dim,1.5);L(206,y,206,y-42,dim,2,true);
        for(const d of [-1,1]){
          const r=p+Math.min(39,(y-p*u-11)/u),a=206+d*s*r,b=y-u*r;
          L(206,y,a,b,d<0?mint:gold,2.8);mark(206+d*s*p,y-u*p,d<0?mint:gold,4);
        }
        arc(206,y,27,-pi/2,-pi/2+w,ink,1.8);
        W(412,28,"α "+angle(i)+"°",gold,19);
        W(206,218,"Δθ = "+(180-2*angle(i))+"°",ink,19);
      },
      live,
      judge([i]){
        const ok=angle(i)>crit&&angle(i)-2<=crit;
        return verdict(ok,live([i]),ok?"2件の記録が同じガラスを示す。底角が臨界角を越え、1目盛り小さくすると光が外へ出る。":angle(i)<=crit?"底面での入射角がまだ臨界角を超えず、全反射できない。":"全反射できている。まだ底角を小さくしてより大きく曲げられる。");
      }
    };
  });

  register("fresnel-diffraction","円孔を環状の穴に",
    "スクリーンの距離を変えてフレネル数を2回測る。遠い方は円孔のまま。近い方は中心から等面積の輪を隠し、両スクリーン中心の最大位相差をそろえよう。",c=>{
    const rows=duo(c);if(!rows)return {need:"距離を変え、縁と中心からスクリーン中央までの道のりの差を比べよう。"};
    const [nearRow,farRow]=rows.slice().sort((p,q)=>p.x-q.x),a=reading(nearRow),b=reading(farRow);
    const delta=i=>a*(1-i/60),radius=i=>.5*Math.sqrt(i/60),tip=i=>polar(352,155,96,pi*(1+i/60));
    const live=([i])=>"r = "+unit(radius(i),"mm",3)+" · Δφ ≈ "+num(delta(i),4)+"π";
    return {
      keys:keys(rows),
      ask:"右の遮光盤を回して内側から輪を1つずつ隠す。近い方の穴を60等分した。最も近い目盛りを選ぼう。",
      hint:"近軸近似で円孔の最大位相差は πN。位相は半径の2乗に比例して増える。面積の等しい輪を1つ隠すごとに位相差が同じだけ減る。",
      axes:[axis("隠す輪の数",59,0,i=>i+" / 60")],
      grips:()=>[rail(0,pts(59,tip),gold)],
      draw([i],t){
        C(124,116,98,mint,blue,1.8);
        for(let k=5;k<60;k+=5)C(124,116,98*Math.sqrt(k/60),"none",steel,1.5);
        C(124,116,196*radius(i),bg,gold,1.8);
        C(124,116,3,ink);
        L(124,116,124+196*radius(i),116,gold,2);
        W(353,23,unit(nearRow.x,"m")+" · N = "+num(a,4),mint,18);
        arc(352,155,96,pi,tau,steel,7,60);
        arc(352,155,96,pi*(1+i/60),tau,mint,5,60);
        for(let k=0;k<=60;k+=2)L(...tip(k),...polar(352,155,k%10?91:84,pi*(1+k/60)),ink,1.7);
        L(352,155,...tip(i),gold,3);C(352,155,4,gold);
        W(353,180,i+" / 60",gold,19);
        W(353,214,unit(farRow.x,"m")+" · N = "+num(b,4),blue,18);
        L(258,198,448,198,blue,2.4);
      },
      live,
      judge([i]){
        const ok=near(delta(i),b,a/120);
        return verdict(ok,live([i]),ok?"最大位相差が最も近い。環状の穴と円孔で回折像全体が同じになるわけではない。":delta(i)>b?"近い方の光路差が大きすぎる。内側をもっと隠そう。":"輪が細すぎる。開く面積を広げて位相差を大きくしよう。");
      }
    };
  });

  register("lens-focal-measurement","曲がり角に焦点を作る",
    "ピントの合った記録から2枚の焦点距離を測り、順につなげよう。左から平行に入った光を45°鏡で上に曲げ、2枚目から平行に出す。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"もう1枚の焦点距離も調べよう。それぞれの物体距離と像距離を混同しないようにしよう。"};
    const [a,b]=rows.map(reading),dist=i=>5+i/2,X=i=>68+8*dist(i),Y=j=>45+8*dist(j);
    const live=([i,j])=>"A ↔ "+unit(dist(i),"cm")+" · B ↕ "+unit(dist(j),"cm");
    return {
      keys:keys(rows),
      ask:"折り返し鏡を動かして2つの間隔を調整する。鏡の中央で交わり、上のレンズを出た後に再び平行になるようにしよう。",
      hint:"最初のレンズの後側焦点を確認してから、曲がった方向に沿って同じ点から2枚目までの距離を測ろう。",
      axes:[axis("左のレンズまで",32,0,i=>unit(dist(i),"cm")),axis("上のレンズまで",32,0,j=>unit(dist(j),"cm"))],
      grips:()=>[pad(0,1,pts(32,i=>pts(32,j=>[X(i),Y(j),i,j])).flat(),gold)],
      draw([i,j],t){
        const x=X(i),y=Y(j),u=x-68,v=y-45;
        L(23,y,x,y,dim,1.5,true);L(x,y,x,14,dim,1.5,true);
        P(pts(36,(_,z)=>[68+4*Math.cos(tau*z),y+18*Math.sin(tau*z)]),mint,2,steel,true);
        P(pts(36,(_,z)=>[x+29*Math.sin(tau*z),45+4*Math.cos(tau*z)]),blue,2,steel,true);
        L(x-16,y+16,x+16,y-16,ink,3.5);
        for(const h of [-8,8]){
          const d=(u-h)/(1-h/(8*a)),z=h*(1-(u+v)/(8*a)),s=-h/(8*a)-z/(8*b);
          P([[20,y+h],[68,y+h],[68+d,y+u-d],[x-z,45],[x-z-30*s,15]],h<0?gold:mint,2.4);
        }
        for(const [k,r] of rows.entries()){
          const h=59+93*k,col=k?blue:mint;
          W(381,h,(k?"B":"A")+" · f = "+unit(reading(r),"cm"),col,18);
          W(381,h+31,(k?"↕ ":"↔ ")+unit(dist(k?j:i),"cm"),ink,20);
        }
      },
      live,
      judge([i,j]){
        const focus=near(dist(i),a,.01),ok=focus&&near(dist(j),b,.01);
        return verdict(ok,live([i,j]),ok?"2枚のレンズが折り返し鏡の上の焦点を共有した。鏡は方向を変えるが、レンズの代わりに集光はしない。":!focus?"折り返し鏡が1枚目の後側焦点に合っていない。水平の区間を確認しよう。":"曲がり角で合焦した。縦の区間を動かし、上のレンズで広がる光を平行にしよう。");
      }
    };
  });

  register("apparent-depth","水中の線を対角線にする",
    "2つの深さで見かけの深さを測る。液面に一端を固定した棒を下げ、顕微鏡を水平に移動して各点の真上から近軸で焦点を合わせる。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"実際の深さを変え、2件の深さの比が同じ液体を示すか調べよう。"};
    const fits=c.zs.filter(n=>rows.every(r=>near(reading(r),r.x/n,.0051)));
    if(fits.length!==1)return {need:"共通の屈折率を確かめるため、もっと深い目盛りを測ってみよう。"};
    const angle=i=>(25+i)*deg,point=i=>polar(39,24,216,angle(i));
    const apparent=i=>Math.atan(Math.tan(angle(i))/fits[0])/deg,err=i=>Math.abs(apparent(i)-45);
    const live=([i])=>"θ = "+(25+i)+"° · x = "+unit(20*Math.cos(angle(i)),"cm")+" · h = "+unit(20*Math.sin(angle(i)),"cm");
    return {
      keys:keys(rows),
      ask:"長さ 20 cm の棒を回し、焦点をつないだ見かけの断面を45°に最も近づけよう。角度は水平な液面から下向きに測る。",
      hint:"各点を真上から見ると横の距離は同じだ。先端の深さを屈折率で割って見かけの深さを出し、横の長さと比べよう。",
      axes:[axis("棒と液面の角度",40,2,i=>(25+i)+"°")],
      grips:()=>[rail(0,pts(40,point),gold)],
      draw([i],t){
        const [x,y]=point(i),z=24+(y-24)/fits[0];
        R(18,24,266,199,steel,"none",4);L(18,24,284,24,blue,2);
        P(pts(40,point),dim,1.5);L(39,24,220,205,dim,1.8,true);
        L(39,24,x,y,gold,3.3);L(39,24,x,z,mint,2.5);
        for(let n=1;n<=6;n++){
          const a=n/6,b=mix(39,x,a);
          L(b,24,b,mix(24,y,a),dim,1.2,true);
          if(a<=t)C(b,mix(24,z,a),3.8,ink);
        }
        C(39,24,6,ink);W(375,47,(25+i)+"°",gold,21);
        W(375,98,"x = "+unit((x-39)/10.8,"cm"),ink,18);
        W(375,134,"h = "+unit((y-24)/10.8,"cm"),gold,18);
        W(375,170,"h′ = "+unit((z-24)/10.8,"cm"),mint,18);
        W(375,209,"θ′ ≈ 45° ?",dim,17);
      },
      live,
      judge([i]){
        const ok=(i===0||err(i)<=err(i-1))&&(i===40||err(i)<=err(i+1));
        return verdict(ok,live([i])+" · θ′ = "+num(apparent(i))+"°",ok?"縦の尺度が縮むので本物の棒は45°より急になる。各点を真上から測った結果で、斜めからの見え方とは違う。":apparent(i)<45?"見かけの深さが横の長さより短い。棒をもっと傾けよう。":"見かけの深さが横の長さを超えた。棒の先を少し上げよう。");
      }
    };
  });

  register("plane-mirror","鏡の窓にカメラを合わせる",
    "鏡の高さを変えて測る。1件目の足元の余裕と2件目の頭上の余裕から鏡の窓を再現する。高さ 180 cm の目盛りを鏡の前 100 cm に置き、カメラで見よう。",
    c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);
    if(!rows)return {need:"下端の高さを変えよう。上と下の余裕の符号も記録しよう。"};
    const bottom=84-rows[0].ys[0],top=174+rows[1].ys[1];
    const dist=i=>40+5*i,height=j=>110+5*j;
    const cut=(i,j,h)=>(100*height(j)+dist(i)*h)/(100+dist(i));
    const clear=(i,j)=>cut(i,j,0)>=bottom&&cut(i,j,180)<=top;
    const err=(i,j)=>Math.max(Math.abs(cut(i,j,0)-bottom),Math.abs(cut(i,j,180)-top));
    const best=Math.min(...pts(30,i=>Math.min(...pts(19,j=>clear(i,j)?err(i,j):Infinity))));
    const X=i=>241-.91*dist(i),Y=v=>215-.91*v;
    const live=([i,j])=>"d = "+unit(dist(i),"cm")+" · h = "+unit(height(j),"cm");
    return {
      keys:keys(rows),
      ask:"カメラを動かし、まず鏡に目盛り全体を映そう。5 cm 刻みで両端のずれのうち大きい方を最小にする。下端は1件目、上端は2件目を使う。",
      hint:"目盛りの虚像は鏡の奥 100 cm。虚像の両端と窓の上下端を結び、鏡の前へ延ばしたときの交点を考えよう。",
      axes:[axis("カメラと鏡の距離",30,0,i=>unit(dist(i),"cm")),axis("カメラの高さ",19,0,j=>unit(height(j),"cm"))],
      grips:()=>[pad(0,1,pts(30,i=>pts(19,j=>[X(i),Y(height(j)),i,j])).flat(),gold)],
      draw([i,j],t){
        const x=X(i),y=Y(height(j));
        for(const s of [-1,1]){
          const a=241+91*s;
          L(a,Y(0),a,Y(180),s<0?mint:dim,3,s>0);
          for(let n=0;n<=180;n+=20)L(a-4,Y(n),a+4,Y(n),dim,1.6);
        }
        L(241,20,241,215,steel,3);L(241,Y(top),241,Y(bottom),blue,8);
        for(const [k,h] of [0,180].entries()){
          const z=cut(i,j,h),hit=z>=bottom&&z<=top,c=hit?mint:gold;
          L(x,y,241,Y(z),c,2.3,!hit);
          if(hit)L(241,Y(z),150,Y(h),c,1.7);
          L(241,Y(z),332,Y(h),dim,1.6,true);
          C(241,Y(z),3,c);
          W(408,k?60:177,unit(k?top:bottom,"cm"),blue,18);
        }
        R(x-14,y-9,28,18,steel,gold,3);L(26,216,353,216,dim,2);
      },
      live,
      judge([i,j]){
        const ok=clear(i,j)&&near(err(i,j),best,1e-7);
        return verdict(ok,live([i,j])+" · |Δ|max = "+unit(err(i,j),"cm",2),ok?"位置と高さで2つの反射点の場所と間隔が決まる。この点で大きい方のずれが最も小さい。":!clear(i,j)?"端が鏡の外に出ている。両方の視線が青い窓に入るようにしよう。":Math.abs(cut(i,j,180)-cut(i,j,0)-top+bottom)>2?"カメラを前後に動かし、反射点どうしの間隔を鏡の長さに近づけよう。":"カメラの高さを変えて両方の反射点を窓の縁に近づけよう。");
      }
    };
  });

  register("brewster-angle","残った2本の反射光を打ち消す",
    "2つの角度で p 光の反射率を測る。等強度のコヒーレントな2本を水面で1回ずつ反射し、光路長と偏光をそろえて合成する。ブリュースター角の両側で反射振幅の符号は逆だ。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(b)>0&&reading(a)!==reading(b));
    if(!rows)return {need:"異なる2つのゼロでない反射率を測ろう。53°でもごく弱い反射がある。"};
    const [a,b]=rows.map(reading),crit=Math.atan(4/3)/deg;
    const sign=rows.map(r=>Math.sign(crit-r.x)),target=Math.abs(Math.log10(a/b));
    const x=i=>98+4.12*i,y=j=>j?156:62;
    const flip=["元の位相","半波長を加える"];
    const live=([i,j,k])=>(j?"B":"A")+" · OD "+num(i/10)+" · T = "+num(100*10**(-i/10),5)+" % · "+flip[k];
    return {
      keys:keys(rows),
      ask:"明るい方に減光板を置き、光路に沿って光学濃度 OD を調整して同じ強さにする。右の λ/2 をタップして B に半波長の遅れを入れるか外し、打ち消し合わせよう。",
      hint:"減光板の強度透過率は10の −OD 乗。両方の角度がブリュースター角の同じ側なら、半波長の遅れを加えて逆位相にしよう。",
      axes:[axis("減光板の光学濃度",55,50,i=>num(i/10)),choice("減光する光路",["A","B"]),choice("B の位相",flip)],
      grips:()=>[pad(0,1,pts(55,i=>pts(1,j=>[x(i),y(j),i,j])).flat(),gold),handle([2],392,156,([i,j,k])=>[i,j,1-k],mint,{tap:true,name:"半波長の位相板"})],
      draw([i,j,k],t){
        const z=[a,b].map((r,h)=>Math.sqrt(r*10**(h===j?-i/10:0))*sign[h]*(h&&k?-1:1));
        for(const [h,r] of rows.entries()){
          const v=y(h),col=h?blue:mint;
          W(47,v,(h?"B":"A")+" "+r.x+"°",col,17);
          L(83,v,442,v,col,2.5);
          for(let n=0;n<=55;n+=5)L(x(n),v-7,x(n),v+7,dim,1.5);
          W(203,v-33,num(reading(r),7)+" %",col,18);
        }
        R(x(i)-11,y(j)-21,22,42,steel,gold,3);
        R(380,137,24,38,k?mint:bg,mint,3);
        W(392,113,"λ/2 "+(k?"π":"0"),mint,17);
        const max=Math.max(...z.map(Math.abs));
        for(const [n,v] of z.entries())L(238,204+n*12,238+142*v/max,204+n*12,n?blue:mint,6);
        L(238,195,238,225,dim,2);
      },
      live,
      judge([i,j,k]){
        const dimmer=j===+(b>a),level=near(i/10,target,.05),phase=sign[0]!==sign[1]*(k?-1:1);
        return verdict(dimmer&&level&&phase,live([i,j,k]),!dimmer?"減光板を反射率が高い方に移そう。":!level?"振幅がまだそろっていない。小さい反射率を大きい方で割って目標透過率を求めよう。":!phase?"振幅は近いが今は同符号だ。2つの角度がブリュースター角を挟んでいるか確かめよう。":"2つの反射電場は逆向きで、減光量も振幅が最も近くそろう目盛りだ。");
      }
    };
  });
})(window.ProbeLab);
