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
  kit.field("terminal-velocity","上昇流に浮かぶ球",v=>{
    // In a column of 10 cm², 1 mL displaces a 1 mm layer. Use the
    // terminal speed *relative to the liquid*, not the laboratory.
    const speed=[4,6,3][v],goal=[15,27,9][v];
    const seconds=seq(9,2),amount=seq(11,4,4);
    const z=(t,V,i)=>V-speed*t*((i+1)/2)**2;
    const x=t=>34+19.5*t,y=V=>154-2.7*V;
    // The ratchet stops only on exact constant-rate pairs. Test an
    // integer product rather than rounding the rate shown on the dial.
    const stops=(t,V)=>seconds.flatMap(s=>{
      const j=amount.findIndex(u=>u*t===V*s);
      return j<0?[]:[[s,amount[j]]];
    });
    return {stops,
      prompt:"半径 1 mm の球を静止させ、0.5 mm の球を "+goal+" mm 上昇させよう。球は全て同じ材質。静止した液中で半径 1 mm の球は毎秒 "+speed+" mm 沈む。抵抗は半径と液体に対する速さの積に比例し、すぐに終端速度に達する。",
      gesture:"緑のレバーで体積、青いタイマーで秒数を調節。斜線上に白い輪があれば、金色の球を動かして流量を保ったまま時間と体積を変えられます。",
      hint:"断面積は 10 cm²。1 mL 押すごとに液体は 1 mm 上がります。中央の球が静止する傾きを探し、その傾きを保って運転時間を調節します。",
      why:"浮力を引いた重力は半径の 3 乗、終端速度は 2 乗に比例する。中球が地面に対して静止していても、液体に対しては沈む。小球の沈む速さは中球の 4 分の 1 なので、残りの上向きの速さから必要な時間を求められる。",
      axes:[{label:"押す時間（s）",choices:seconds,start:1},{label:"注入量（mL）",choices:amount,start:3}],
      action:"ピストンを押す",
      motion:{ms:3650,labels:["三球が並ぶ","等速で注入","変位を比べる"]},
      aim(u,w,_,g){
        if(g.x>250||g.y<23)return null;
        if(g.x<57)return [1,nearest(amount,(154-w)/2.7)];
        const [t,V]=g.values,rows=stops(t,V);
        if(hypot(g.x-x(t),g.y-y(V))>11&&g.y>=155)return [0,nearest(seconds,(u-34)/19.5)];
        if(rows.length===1)return g.y<155?[1,nearest(amount,(154-w)/2.7)]:[0,nearest(seconds,(u-34)/19.5)];
        const d=rows.map(([a,b])=>hypot(x(a)-u,y(b)-w));
        const [s,B]=rows[d.indexOf(min(...d))];
        return [[0,s-2],[1,B/4-1]];
      },
      judge([t,V]){
        const mid=z(t,V,1),low=z(t,V,0),ok=!mid&&low===goal;
        const tag=i=>z(t,V,i)>0?"↑"+fmt(z(t,V,i)):z(t,V,i)<0?"↓"+fmt(-z(t,V,i)):"0";
        return [ok,"小、中、大の順に "+[0,1,2].map(tag).join(" / ")+" mm。"+(mid>0?"中球が浮上した。流量が多すぎる。":mid<0?"中球が沈んだ。流量が足りない。":ok?"中球が静止し、小球が目印に達した。":low>goal?"中球は動かず、小球は目印を越えた。":"中球は動かず、小球は目印に届かなかった。")];
      },
      draw({L,A,W,C,R,blue,gold,mint,ink,bg,dim,steel},[t,V],sent,p=1){
        const f=sent?p:0,X=x(t),Y=y(V),rate=V/t;
        R(10,7,239,186,"#0e263b",steel,9);
        for(const n of amount)L(34,y(n),231,y(n),steel,1);
        for(const n of seconds)L(x(n),35,x(n),154,steel,1);
        A(34,154,34,20,dim);A(34,154,237,154,dim);
        W(74,14,fmt(V)+" mL",mint,16);W(201,181,fmt(t)+" s",gold,16);
        L(34,Y,X,Y,mint,1.6,true);L(X,Y,X,154,gold,1.6,true);
        const rows=stops(t,V);
        const [endT,endV]=rows.at(-1);
        L(34,154,x(endT),y(endV),steel,2.2,true);
        L(34,154,X,Y,ink,3);
        for(const [a,b] of rows)if(a!==t)C(x(a),y(b),5,bg,ink,2);
        R(21,Y-6,26,12,mint,bg,3);L(28,Y,40,Y,bg,2);
        R(X-9,156,18,11,blue,bg,3);L(X,158,X,165,bg,2);
        if(sent){L(34,154,x(f*t),y(f*V),mint,4);C(x(f*t),y(f*V),5,ink);}
        C(X,Y,9,bg,rows.length>1?gold:dim,3);C(X,Y,3.5,rows.length>1?gold:dim);
        W(174,14,fmt(rate)+" mL/s",ink,16);
        const mid=110,scale=2.45;
        R(261,28,203,144,"#113549",steel,7);
        for(let j=0;j<3;j++){
          const center=300+j*62,tone=[blue,mint,gold][j];
          W(center,14,[.5,1,1.5][j]+"",tone,16);W(center,187,sent?fmt(z(t,V,j)*p):"?",tone,15);
          L(center-26,mid,center+26,mid,dim,1,true);
          const dy=mid-z(t,V,j)*f*scale;
          if(dy<=40||dy>=159)A(center,dy<40?62:137,center,dy<40?36:164,tone,3);
          else C(center,dy,5+2.5*j,tone,bg,2);
        }
        const target=mid-scale*goal;
        L(272,target,328,target,mint,2,true);
        L(332,mid,394,mid,mint,2,true);
        for(let n=0;n<4;n++){
          const cy=164-((n*31+V*f*scale)%124);
          A(443,cy,443,cy-10,blue,1.7);
        }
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
      draw({P,R,C,L,W,S,A,blue,gold,mint,red,bg,dim,ink,steel},[a,b],tested,t=1){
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
          const current=x(c+(center-c)*t),expected=x(c+drift*t);
          // A dedicated strip keeps both centre-of-mass marks off the hulls.
          W(47,163,"重心",mint,16);
          L(97,163,383,163,steel,2);
          L(x(c),163,expected,163,mint,2,true);
          C(expected,163,9,bg,mint,2);
          C(current,163,5,eq(center,c+drift)||t===0?mint:red,bg);
          for(const [start,end,tone] of [[-10,a,blue],[10,b,gold]]){
            L(x(start),58,x(start),90,tone,1.5,true);
            L(x(start),90,x(end),116,tone,1.5,true);
          }
        }
        for(const p of [a,b])L(x(p),93,x(p),119,ink,2);
        const p=tested?t:1;
        hull(x(-10+(a+10)*p),135,"A",blue,1);hull(x(10+(b-10)*p),135,"B",gold,-1);
        W(x(a),186,a,blue,18);W(x(b),186,b,gold,18);
      }
    };
  });

  kit.field("apparent-weight","荷重の記録に合わせてレールを曲げる",v=>{
    const [u,a,b]=[[3,92,152],[4,88,134],[5,81,186]][v];
    const spans=seq(14,10),heights=seq(10,.5,.5),crest=l=>350-14*l,top=h=>147-14*h;
    const load=(l,h,r)=>{
      const v2=u*u+20*h*r*r*(3-2*r),d=hypot(1,6*h*r*(1-r)/l);
      return 100/d-60*h*(1-2*r)*v2/(l*l*d**3);
    };
    // z is the drop. Integrate dt = ds / sqrt(u² + 2gz) along the
    // cubic so a frame represents elapsed time, not horizontal travel.
    function passage(l,h,u,t){
      if(t<=0||t>=1)return t<=0?0:1;
      const inv=r=>hypot(l,6*h*r*(1-r))/sqrt(u*u+20*h*r*r*(3-2*r));
      const sum=[0];
      let last=inv(0);
      for(let i=1;i<=96;i++){
        const next=inv(i/96);
        sum.push(sum[i-1]+last+next);last=next;
      }
      const goal=t*sum[96],i=sum.findIndex(a=>a>=goal);
      return (i-1+(goal-sum[i-1])/(sum[i]-sum[i-1]))/96;
    }
    return {
      prompt:"谷底 B を固定したまま、頂上 A の位置を復元します。合計 10 kg の試験車が A を "+u+" m/s で通過し、垂直抗力が A で "+a+" N、"+b+" N になるようにします。1 N 単位に四捨五入し、摩擦は無視します。g = 10 m/s²。",
      gesture:"青い頂上を左右にドラッグすると水平距離 L が、上下に動かすと高低差 h が変わります。試走して右の目標線と比べましょう。",
      hint:"両端の曲率半径は同じです。まず頂上での荷重の減少を合わせ、次に谷底での増加を調べます。高低差が大きくなると、谷底の速さはどう変わりますか？",
      why:"合力は頂上で下向き、谷底で上向きです。曲率半径が等しくても下降中に位置エネルギーが運動エネルギーに変わるので、谷底での荷重の増加は頂上での減少を上回ります。",
      axes:[{label:"L (m)",choices:spans,start:5},{label:"h (m)",choices:heights,start:5}],
      focus:1,action:"走らせて測定",motion:{ms:3900,labels:["頂上を通過","斜面で加速","谷底を通過"]},
      aim(x,y,_,g){
        if(g.x>331||g.y>166)return null;
        const [l,h]=g.values,held=hypot(crest(l)-g.x,top(h)-g.y)<18||hypot(crest(l)-14-g.x,top(h)+15-g.y)<15;
        return [[0,nearest(spans,held?l+(g.x-x)/14:(350-x)/14)],[1,nearest(heights,held?h+(g.y-y)/14:(147-y)/14)]];
      },
      judge([l,h]){
        const A=round(load(l,h,0)),B=round(load(l,h,1));
        return [A===a&&B===b,"A "+A+" N · B "+B+" N。"+(A===a&&B===b?"両方一致しました。頂上で減った力と谷底で増えた力は同じでしょうか？":A===a?"頂上は一致。曲がり具合を保って高低差を比べます。":A<a?"頂上の荷重が軽すぎます。カーブを緩やかにしてみましょう。":"頂上での荷重の減少が小さすぎます。曲率半径を小さくしてみましょう。")];
      },
      draw({P,C,R,L,W,blue,gold,dim,steel,ink,mint,bg},[l,h],sent,t=1){
        const x=crest(l),y=top(h),r=sent?passage(l,h,u,t):0;
        const path=s=>[x+14*l*s,y+14*h*s*s*(3-2*s)];
        for(const j of spans)for(const z of heights)C(crest(j),top(z),1.3,steel);
        W(65,18,"L "+l+" m",ink,17);W(173,18,"h "+h+" m",blue,17);
        W(293,18,"R "+fmt(l*l/(6*h))+" m",gold,16);
        L(x,148,x,y,dim,2,true);L(x,157,350,157,dim,1);
        L(x,149,x,162,blue,2);L(350,149,350,162,gold,2);
        for(let i=0;i<=5;i++){
          const [a,b]=path(i/5);
          if(b<145)L(a,b,a,149,steel,4);
        }
        const road=[[x-20,y],...seq(69).map(i=>path(i/68)),[370,147]];
        P(road,steel,8);P(road,ink,1.5);
        L(x,y,x-14,y+15,blue,3);
        C(x,y,4,blue);C(x-14,y+15,11,bg,blue,3);W(x-14,y+15,"A",blue,16);
        C(350,147,4,gold);C(350,160,11,bg,gold,3);W(350,160,"B",gold,16);
        const [px,py]=path(r),s=6*h*r*(1-r)/l,len=hypot(1,s);
        const p=(i,j)=>[px+(i+s*j)/len,py+(s*i-j)/len];
        P([p(-17,12),p(17,12)],mint,8);
        for(const side of [-1,1])C(...p(10*side,6),4,steel,ink,1);
        C(...p(0,22),9,mint,ink,1);
        W(184,183,sent?"F = "+round(load(l,h,r))+" N":"v(A) = "+u+" m/s",mint,18);
        for(const [i,target] of [a,b].entries()){
          const c=i?gold:blue,f=sent&&r>=i?round(load(l,h,i)):null,z=i?449:397;
          R(z-11,69,22,87,bg,steel,4);
          if(f!==null)R(z-8,154-.17*f,16,.17*f,c,"none",1);
          L(z-16,154-.17*target,z+16,154-.17*target,ink,2);
          W(z,19,i?"B":"A",c,17);W(z,45,String(target),ink,17);
          W(z,179,f===null?"?":String(f),c,17);
        }
      }
    };
  });

  kit.field("pulley-system","上下する滑車の軸",v=>{
    const [depth,offset]=[[15,2],[14,-2],[18,6]][v];
    // Vertical segments sum to 24 m. The semicircle stays the same.
    const pos=y=>26+5.45*y;
    const right=(p,a)=>24+2*p-a;
    const mark=n=>n>0?"+"+n:""+n;
    return {
      prompt:"上下する滑車に 1 本のロープを掛けます。鉛直な 2 区間は計 24 m。白い基準線から下向きに測り、右のフック B を "+depth+" m で止めます。指定の差は"+(offset>0?"下向きに":"上向きに")+"左フック A から "+abs(offset)+" m。両端を固定するまでウインチがたるみを防ぎます。",
      gesture:"青いフックは左右のロープの配分を変えます。緑の軸を動かすと青いフックの深さは変わりません。左の白い棒なら全体が上下します。右のフックを下ろし、金色の目標までの距離を調べましょう。",
      hint:"滑車に沿う半周分は変わりません。左を押さえて滑車を 1 m 下げたとき、鉛直な2本にどれだけの余裕ができますか。",
      why:"鉛直部分の合計は (A − P) + (B − P)。左を固定して軸を 1 m 下げると、右は 2 m 下がります。軸を止めて左だけを 1 m 下げたらどうなりますか。",
      axes:[{label:"P (m)",choices:seq(7),start:1,rail:true},{label:"A (m)",choices:seq(9,8),start:3,rail:true}],
      action:"右フックを下ろす",
      aim(x,y,q,g){
        const [p,a]=g.values;
        if(g.x<76){
          // Move the whole yoke until either slide meets a stop.
          const d=max(-p,8-a,min(6-p,16-a,round((y-g.y)/12)));
          return [[0,p+d],[1,a-8+d]];
        }
        if(g.x<201||g.x<=234&&abs(pos(a)-g.y)<11){
          const dy=abs(pos(a)-g.y)<10?pos(a)-g.y:0;
          return [1,clamp((y+dy-26)/5.45-8,8)];
        }
        if(g.x>323)return null;
        const dy=hypot(g.x-240,g.y-pos(p))<20?pos(p)-g.y:0;
        return [0,clamp((y+dy-26)/5.45,6)];
      },
      judge([p,a]){
        const b=right(p,a);
        return [b===depth&&b-a===offset,"B = "+b+" m · B − A = "+mark(b-a)+" m。"+(b===depth&&b-a===offset?"両方とも指定の位置です。":a!==depth-offset?"先に深さの差から左の位置を決めてください。":b>depth?"右が低すぎます。軸を上げてみてください。":"右が高すぎます。軸を調整してください。")];
      },
      motion:{ms:3000,labels:["ロープを張る","軸を動かす","左を調整"]},
      draw({R,L,W,C,P,gold,blue,mint,dim,steel,bg,ink},[p,a],tested,t=1){
        if(tested){
          p=1+(p-1)*min(1,2*t);
          a=11+(a-11)*max(0,2*t-1);
        }
        const ya=pos(a),yp=pos(p),yb=pos(right(p,a)),goal=pos(depth);
        const reading=y=>round(y*10)/10;
        R(71,2,328,6,steel);L(240,6,240,yp,dim,7);
        const h=42+12*p;
        L(36,37,36,124,steel,9);
        for(let i=0;i<=6;i++)L(23,42+12*i,49,42+12*i,dim,1);
        L(36,h,61,h,ink,2);L(61,h,61,yp,ink,2);
        R(14,h-6,44,12,ink,bg,4);L(21,h,51,h,steel,2);
        L(36,142,36,166,ink,2);P([[30,149],[36,141],[42,149]],ink,2);
        P([[30,159],[36,167],[42,159]],ink,2);
        L(71,pos(0),210,pos(0),ink,1.6,true);L(334,pos(0),399,pos(0),ink,1.6,true);
        W(433,pos(0),"0 m",ink,17);
        C(240,yp,17,steel,ink);C(240,yp,7,mint);
        W(296,yp,"P "+reading(p),mint,18);
        L(223,yp,223,ya,blue,2.5);
        P(seq(25).map(i=>[240-17*cos(PI*i/24),yp-17*sin(PI*i/24)]),ink,2);
        L(257,goal,319,goal,gold,2,true);L(402,goal,461,goal,gold,2,true);
        W(434,goal-16,"B "+depth,gold,18);
        for(const [x,y,d,c] of [[223,ya,-1,blue],[257,yb,1,gold]]){
          if(d===1&&!tested){W(257,goal-17,"?",gold,19);continue;}
          if(d===1)L(x,yp,x,y,c,2.5);
          L(x,y,x+d*66,y,c,3);
          C(x,y,6,c,bg);
          R(x+d*66-12,y-6,24,12,c,"none",4);
          P([[x+d*66,y+6],[x+d*66,y+14],[x+d*70,y+17],[x+d*75,y+16],[x+d*77,y+11]],c,2);
          W(x+d*109,y,d<0?"A "+reading(a):"B "+reading(right(p,a)),c,17);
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
      gesture:"上段に始点、下段に終点を置きます。枠内の棒をドラッグして区間を移し、右の往復矢印で両端を交換。塗った車は矢印の順に、輪郭だけの車は逆順に走ります。",
      hint:"まず棒の正負の面積から必要な力積を探します。次に白枠と塗った車の最後の位置を比べましょう。力の順序を逆にするとどちらが橙の線に届きますか。",
      why:"力の順番を変えても力積の合計は変わりません。一方、早く起きた速度変化ほど長い時間、移動に影響します。同じ区間を逆に再生し、最後の速度と位置の記録を比べてみましょう。",
      axes:[{label:"最初の区間",choices:seq(7,1),rail:true},{label:"最後の区間",choices:seq(7,1),rail:true,start:5}],
      action:"推力を再生",
      aim(px,y,q,g){
        const [a,b]=g.values,lo=min(a,b),hi=max(a,b);
        if(g.x>434&&g.y<121)return [[0,b-1],[1,a-1]];
        if(g.y>164)return null;
        if(g.y<41)return [0,slot(px)];
        if(g.y>=123)return [1,slot(px)];
        if(g.x<x(lo)-27||g.x>x(hi)+27)return null;
        const d=max(1-lo,min(7-hi,round((px-g.x)/56)));
        return [[0,a-1+d],[1,b-1+d]];
      },
      judge([a,b]){
        if(b===a)return [false,"選択が 1 枠だけです。上下の端点を離して、2 枠以上を続けて再生してください。"];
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
        if(a!==b)A(x(a),10,x(b),10,mint,2.5);
        C(x(a),10,7,blue,ink,1.5);
        R(x(b)-18,136,36,21,bg,gold,4);
        R(437,47,39,53,bg,dim,6);
        A(443,64,470,64,mint,2.8);A(470,83,443,83,ink,2.8);
        L(42,75,438,75,ink);
        for(let i=1;i<=7;i++){
          const f=forces[i-1],p=x(i),color=f>0?blue:gold,high=75-8*f;
          const inside=left<=i&&i<=right,played=min(1,max(0,time-abs(i-a)));
          R(p-21,min(high,75),42,8*abs(f),inside?color:steel,"none",2);
          W(p,high-(f>0?12:-12),f>0?"+"+f:""+f,color,17);
          if(inside&&played>0)for(let j=0;j<abs(f);j++){
            const y=75-8*Math.sign(f)*j;
            L(p-step*18,y,p+step*(36*played-18),y,bg,1.6);
          }
          W(p,148,i,i===a||i===b?mint:dim,16);
        }
        W(19,75,"N",dim,16);
        if(tested&&a!==b){
          const ghost=run(b,a,t).car;
          R(ghost-12,161,24,9,"none",ink,2);
          for(const d of [-7,7])C(ghost+d,171,2,bg,ink,1);
        }
        L(25,189,455,189,dim,2);L(origin,183,origin,197,ink,2);
        L(target,165,target,198,gold,3);
        R(car-12,173,24,10,mint,ink,2);
        for(const d of [-7,7])C(car+d,185,3.5,steel,ink,1);
      }
    };
  });

  kit.field("power-lab","ロープウェイの駆動輪",v=>{
    const [power,torque,limit]=[[24,3.2,12],[32,3.6,12],[48,6.4,9]][v];
    const radii=[5,8,10,12,15],rates=seq(11,2);
    const radius=r=>r*4.25,margin=.01;
    return {
      prompt:"損失のないドラムで 40 N の一定の力でロープを等速で引きます。半径と角速度を選んで出力を "+power+" W にしてください。モーターのトルクは "+torque+" N·m 以下、角速度の上限は "+limit+" rad/s。",
      gesture:"青い半径に沿ってドラムを交換。右の車両を左に引き、1秒間に巻き取る長さを決めます。1目盛りは1 rad/sで、ドラムにより間隔も変わります。",
      hint:"ドラムが1ラジアン回転すると何 m 進みますか。仕事率から速さを求め、トルクを確認してください。",
      why:"P = Fv = τω。大きな輪では低い角速度で同じ速さになりますが、トルクは大きくなります。発熱を防ぐためにトルクを制限するなら、どの輪にしますか。",
      axes:[{label:"r (cm)",choices:radii,start:2},{label:"ω (rad/s)",choices:rates,rail:true,start:2}],
      action:"試運転",
      aim(x,y,q,g){
        const [r,w]=g.values;
        if(hypot(g.x-108,g.y-96)<79)return [0,nearest(radii,hypot(x-108,y-96)/4.25)];
        if(g.x<241||g.y>105)return null;
        const start=442-r*w;
        return [1,clamp((442-x+(abs(g.x-start)<13?g.x-start:0))/r-2,10)];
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
        const y=96-k,car=442-r*(tested?angle:w);
        L(108,y,442,y,gold,3);
        for(const x of [229,236]){
          L(x-3,y+6,x+3,y-6,bg,6);
          L(x-3,y+6,x+3,y-6,ink,1.5);
        }
        for(let j=112-(k*angle)%20;j<222;j+=20)if(j>110)C(j,y,3,ink,bg,1);
        // The trolley ruler is in centimetres. Each tick marks one
        // additional radian of shaft travel over the same second.
        for(const n of rates)L(442-r*n,y-11,442-r*n,y+5,n>limit?red:dim,1.7);
        C(442,y,5,bg,ink);C(car,y,6,mint,bg);
        R(car-14,y+6,28,19,blue,bg,4);
        R(car-10,y+10,20,8,bg,steel,2);
        W(108,181,r+" cm",blue,18);
        for(const [i,n,b,m] of [[0,r*.4,torque,7],[1,w,limit,13]]){
          const z=127+40*i;
          R(234,z-3,114,6,steel);
          R(234,z-3,114*n/m,6,n>b+margin?red:mint);
          L(234+114*b/m,z-10,234+114*b/m,z+10,ink,2.5);
          W(411,z,fmt(n)+(i?" rad/s":" N·m"),ink,17);
        }
        W(204,15,fmt(r*(tested?angle:w))+" cm",mint,16);
      }
    };
  });

  kit.field("wind-turbine","峠を吹き抜ける3つの風",v=>{
    const wind=[[9,5,7],[5,8,6],[6,5,10]][v],peak=[3,2,4][v],needed=[16.5,16,21.5][v];
    const powers=(a,r)=>wind.map((u,i)=>.0008*r*r*(u*(abs(a-(i-1)*60)>=90?0:cos(turn(a-(i-1)*60))))**3);
    const loc=(a,r)=>[129+r*sin(turn(a)),137-r*cos(turn(a))];
    return {
      prompt:"−60°、0°、60° から各 6 h、図の風速（m/s）で風が吹きます。風車の向きを固定し、羽根の長さ r を選んで発電量を "+needed+" kWh 以上、各時間帯の出力を "+peak+" kW 以下にしてください。正面風速 u は風速の正面成分で、背後からの風は 0 とします。P = 0.8 r²u³ W。",
      gesture:"左の機首を回し、風が当たる時間帯の枠の上端を引いて羽根の長さを逆算。三つの時間帯で同じ風車を使います。白線は上限。送風後に棒と総発電量を比べよう。",
      hint:"どの時間帯に出力の上限を超えやすいですか。風との角度が θ なら、正面風速は風速の cos θ 倍。少し向きをずらすと、長い羽根を使える場合があります。",
      why:"出力は風速の3乗に比例します。電力量には各時間帯の長さも関係します。向きを固定するとき、最も強い風に向ければ発電量は必ず最大になりますか。",
      axes:[{label:"向き (°)",choices:seq(13,-90,15),start:6,rail:true},{label:"r (m)",choices:seq(5,1,.5),start:2}],
      motion:{ms:3450,labels:["左からの風","正面の風","右からの風"]},
      action:"順番に送風",
      aim(x,y,q,g){
        if(g.x<240&&g.y<164){
          const bearing=atan2(x-129,max(0,137-y))*180/PI;
          return [0,clamp((bearing+90)/15,12)];
        }
        if(g.x>=378&&g.x<467&&g.y<159){
          const i=clamp((g.x-393)/29,2),[angle,r]=g.values,c=powers(angle,1)[i];
          if(c<.015)return null;
          const levels=seq(5,1,.5).map(u=>148-17*c*u*u);
          const original=148-17*c*r*r;
          return [1,nearest(levels,y+(abs(g.y-original)<5?original-g.y:0))];
        }
        if(hypot(g.x-309,g.y-91)<62)
          return [1,clamp((hypot(x-309,y-91)-16)/8,4)];
        return null;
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
        L(240,24,240,178,steel,1);R(305,93,8,65,steel);
        const phi=tested?p.reduce((s,w,i)=>s+min(1,max(3*t-i,0))*sqrt(w)*1.6,0):0;
        C(309,91,16*r,"none",steel);
        for(let i=0;i<3;i++){
          const z=i*PI*2/3+phi,point=(p,d)=>[309+p*sin(z)+d*cos(z),91-p*cos(z)+d*sin(z)];
          P([point(0,0),point(.5*r*16,-6),point(16*r,-2),point(16*r,2),point(9,4)],blue,1.5,steel,true);
          C(...point(r*16,0),4,mint);
        }
        C(309,91,7,ink,steel);
        W(309,178,r+" m",mint,18);
        let energy=0;
        for(const [i,kw] of p.entries()){
          const x=393+29*i,h=17*kw,f=tested?min(1,max(0,t*3-i)):0;
          energy+=6*kw*f;
          R(x-9,23,18,125,bg,steel,3);
          if(f*h>0)R(x-8,148-f*h,16,f*h,kw>peak?red:mint);
          if(h>0)R(x-9,148-h,18,h,"none",blue);
          if(kw>=.015*r*r)C(x,148-h,4.5,gold,bg);
          else L(x-6,148-h,x+6,148-h,steel,2);
        }
        L(377,148-17*peak,467,148-17*peak,ink,2,true);
        W(420,178,tested?fmt(energy)+" kWh":peak+" kW",ink,16);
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
    const piston=u=>460-12*u;
    return {
      prompt:"1.6 m の糸につないだ 1 kg の球を最下点から右へ発射します。初速と糸を離す角度を選んで、支点の右 4 m、高さ "+goal+" ± 0.10 m の光ゲートに通してください。支点が 0、上が正です。離す瞬間の張力は "+limit+" N 以下。g = 10 m/s²。",
      gesture:"左の円弧上で糸を切る点を選びます。右の青い取っ手を左へ押すと、ばねにエネルギーが蓄えられます。水色の矢印は切った瞬間の速度です。",
      hint:"上昇した高さから離すときの速さを求めます。球は接線方向に飛び出し、そこから放物運動を始めます。",
      why:"円弧上では張力と重力の半径方向成分が向心力を生みます。糸を離した瞬間に速度は変わらず、その後は重力だけが作用します。着地点だけで離した角度が分かりますか。",
      axes:[{label:"解放角 (°)",choices:seq(13,10,5),rail:true,start:2},{label:"v₀ (m/s)",choices:seq(6,6),start:4}],
      action:"糸を離す",
      motion:{ms:2800,mid:.42,labels:["最下点から","接線方向へ","ゲートの位置"]},
      aim(x,y,q,g){
        if(g.x>=269){
          if(g.y>112)return null;
          const p=piston(g.values[1]);
          if(abs(g.x-p)<13)x+=p-g.x;
          return [1,clamp((460-x)/12-6,5)];
        }
        if(g.x<68||g.x>213||g.y<61)return null;
        const d=turn(g.values[0]);
        const xo=88+39*r*sin(d),yo=96+39*r*cos(d);
        if(hypot(g.x-xo,g.y-yo)<12){x+=xo-g.x;y+=yo-g.y;}
        return [0,clamp((atan2(x-88,max(0,y-96))*180/PI-10)/5,12)];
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
        const reach=speed(u,a)*.156;
        A(...origin,...point(x+reach*cos(a),y+reach*sin(a)),mint,2.7);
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
        // Magnified launcher. Energy at the bottom is split between
        // gravitational potential and remaining kinetic energy at the cut.
        const stop=piston(u),rise=10*(r+y),energy=.5*u*u;
        R(270,6,204,188,"#102639",steel,9);
        W(319,22,"x "+fmt(u/10)+" m",blue,16);
        W(417,22,u+" m/s",ink,16);
        L(284,72,460,72,steel,3);L(284,38,284,73,dim,5);
        P(seq(33).map(j=>[285+(stop-290)*j/32,55+10*sin(PI*j/2)]),gold,2.4);
        L(stop,55,460,55,blue,1.5,true);
        R(stop-5,37,10,36,blue,bg,3);
        C(stop,55,8,ink,blue,3);
        for(let j=6;j<=11;j++)L(piston(j),78,piston(j),j===u?94:85,j===u?blue:dim,2);
        W(372,105,"k = 100 N/m",dim,15);
        const width=174/61,h=width*rise;
        R(285,127,174,18,bg,steel,4);
        R(285,127,h,18,gold);R(285+h,127,width*(energy-rise),18,mint);
        W(372,158,"ΔU  "+fmt(rise)+" J",gold,15);
        W(372,179,"K  "+fmt(energy-rise)+" J",mint,15);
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
    // Record every discrete conjunction, including a pass at launch.
    // A geostationary satellite at the station is a continuous signal.
    const history=(r,d,t)=>{
      const speed=rate(r)-15,end=start+gap;
      if(!speed)return {events:[],over:d===0};
      const events=[],first=((360-d)%360)/speed;
      for(let h=first;h<=t+.2/speed;h+=360/speed)events.push(min(1,h/end));
      return {events,over:false};
    };
    return {history,
      prompt:"赤道の観測所は地球とともに反時計回りに 24 h で1周します。同じ向きの円軌道を回る衛星が "+start+" h 後に真上を通り、その次は "+gap+" h 後に通るようにしてください。地心距離 42164 km で周期 24 h。角度の誤差は 0.2°、間隔の誤差は 0.01 h 以内とします。",
      gesture:"左で衛星を内外に動かして軌道を変更。右の盤で開始角を決めます。金線は地上局の方向。追跡後は下の記録で、各通過と二つの予約時刻を比べよう。",
      hint:"指定した間隔で地球より1周多く回るには、毎時何度余分に進めばよいですか。周期の2乗と地心距離の3乗の関係から軌道を選んでください。",
      why:"通過間隔は衛星と地表の角速度の差で決まり、初期角は通過の時刻だけを変えます。地表と同じ角速度なら、最初は真上にいなかった衛星が追いつけるでしょうか。",
      axes:[{label:"地心距離 (km)",choices:radii,start:5,rail:true},{label:"初期角 (°)",choices:seq(24,-180,15),start:12,rail:true}],
      action:"2回の通過を追跡",
      motion:{ms:4050,labels:["開始方位","最初の時刻","次の時刻"]},
      aim(x,y,q,g){
        if(g.x<224&&hypot(g.x-122,g.y-100)<=99)
          return [0,clamp((hypot(x-122,y-100)-26)/8,7)];
        if(hypot(g.x-352,g.y-81)>69||hypot(g.x-352,g.y-81)<16)return null;
        return [1,(round(atan2(81-y,x-352)*12/PI)+12)%24];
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
        C(352,81,45,"none",steel,2);
        for(const i of seq(24)){
          const a=i*PI/12;
          L(352+42*cos(a),81-42*sin(a),352+48*cos(a),81-48*sin(a),dim,1);
        }
        A(352,81,412,81,gold);
        const theta=turn(b-a),end=start+gap;
        const u=352+45*cos(theta),w=81-45*sin(theta);
        A(352,81,u,w,blue,4);C(u,w,6,blue,bg);
        W(297,17,fmt(h)+" h",dim,17);
        W(409,17,fmt(wrap(b-a))+"°",mint,17);
        const X=f=>258+196*f;
        L(X(0),164,X(1),164,steel,4);
        for(const f of [start/end,1])R(X(f)-8,151,16,26,bg,ink,3);
        if(tested){
          const {events,over}=history(r,d,h);
          if(over)L(X(0),164,X(h/end),164,mint,6);
          for(const e of events)C(X(e),164,4.5,mint);
          L(X(h/end),181,X(h/end),188,gold,3);
        }
      }
    };
  });

  kit.field("torsion-pendulum","2枚の静止画に残る指針",v=>{
    const [factor,twist,alpha,a,b]=[[4,1,40,2,4],[1,4,-40,.75,2.5],[9,4,60,3,7.5]][v];
    const T=6*sqrt(factor/twist),angle=t=>alpha*cos(2*PI*t/T);
    const sign=-alpha*sin(2*PI*b/T)>0?1:-1;
    const point=(k,d,r)=>[100+280*k+r*sin(turn(d)),117-r*cos(turn(d))];
    const range=abs(alpha);
    const phase=(angle,d)=>[240+48*angle/range,96-48*d*sqrt(max(0,1-(angle/range)**2))];
    return {phase,
      prompt:"線形ねじり振り子の周期は元々 6 s。慣性モーメントを "+factor+" 倍、ねじり定数を "+twist+" 倍に変えます。指針を "+alpha+"° の静止状態から放します。"+a+" s と "+b+" s の角度を復元し、2枚目の運動方向を示してください。減衰は無視し、時計回りを正とします。",
      gesture:"左の盤で1枚目を記録。中央の位相円では横位置が2枚目の角度を表し、上半分で右、下半分で左へ動きます。金の玉を動かし、同じ角度を通る二つの向きを探そう。",
      hint:"周期は慣性モーメントの平方根に比例し、ねじり定数の平方根に反比例します。各時刻は周期の何割ですか。0° を通る瞬間に止まりますか。",
      why:"角度は余弦関数に従って変わります。同じ角度を左右両方向に通るため1枚では方向を判断できません。わずかな時間差の2枚なら、どう見分けられますか。",
      axes:[a,b].map(time=>({label:time+" s (°)",choices:seq(13,-60,10),start:time===a?6+alpha/10:6,rail:true})).concat(
        {label:"回転方向",choices:[[1,"↻"],[-1,"↺"]]}),
      action:"フィルムを送る",
      motion:{ms:3300,mid:a/b,labels:["指針を放す","1枚目の位置","2枚目の位置"]},
      aim(x,y,[p,q,d],g){
        if(hypot(g.x-240,g.y-96)<64){
          const size=hypot(x-240,y-96);
          if(size<8)return [[1,(q+60)/10],[2,d===1?0:1]];
          return [[1,clamp(6+range*(x-240)/(10*size),12)],[2,y<96?0:1]];
        }
        if(g.y>139||g.y<26||abs(g.x-240)<70)return null;
        const side=g.x<240?0:1;
        return [side,clamp(atan2(x-100-side*280,max(0,117-y))*18/PI+6,12)];
      },
      judge([p,q,d]){
        const f=eq(p,angle(a)),g=eq(q,angle(b)),h=d===sign;
        return [f&&g&&h,"T = "+fmt(T)+" s。"+(!f?"1枚目の角度が合いません。放した位置から位相を計算してください。":!g?"1枚目は合っています。同じ出発点から2枚目の位相を求めてください。":!h?"角度は両方合っています。2枚目の回転方向を確認してください。":"2枚の位置と回転方向が合いました。")];
      },
      draw({P,L,A,C,W,blue,gold,ink,steel,bg,mint,dim},[p,q,d],tested,t=1){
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
          C(x,117,8,ink,bg);W(x,186,z+"°",c,18);
        }
        C(240,96,48,bg,steel,4);
        L(193,96,287,96,dim,1);
        for(let j=-range;j<=range;j+=10){
          const [x,y]=phase(j,1);
          C(x,y,2,dim);C(x,192-y,2,dim);
        }
        A(225,29,255,29,ink,2);A(255,161,225,161,ink,2);
        const [sx,sy]=phase(q,d);
        L(sx,sy,sx,192-sy,gold,1.5,true);
        C(sx,sy,7,bg,gold,2);
        if(tested){
          const w=t*b*2*PI/T,u=240+48*alpha/range*cos(w),h=96+48*alpha/range*sin(w);
          L(240,96,u,h,mint,2);L(u,h,u,96,mint,2,true);
          C(u,h,4.5,mint);
          W(240,185,fmt(t*b)+" s",mint,17);
        }
      }
    };
  });

  kit.field("gas","ゼロ点のずれた圧力計を直す",v=>{
    const [k,b,cap]=[[.4,9,136],[.5,-6,160],[.25,12,90]][v];
    const meter=T=>k*T+b,place=t=>51+t*.75,level=p=>169-p*.675;
    return {
      prompt:"体積一定の容器に一定量の理想気体が入っています。圧力計には一定のずれだけがあり、240 K と 360 K で指示値はそれぞれ "+meter(240)+"、"+meter(360)+" kPa です。0 K に外挿した指示値と、実際の圧力が "+cap+" kPa を超えない最高の温度設定を選んでください。",
      gesture:"白い 2 点の間の青い線を上下に動かし、補正後の延長線が原点を通るよう調整。右の温度計を動かして、金色の上限との距離を調べます。",
      hint:"2点の圧力差を温度差で割れば、一定のずれの影響は消えます。実際の圧力は絶対温度に比例します。0 K まで気体でいられるという意味ではありません。",
      why:"ゼロ点のずれは直線を平行移動し、傾きは変えません。上限は実際の圧力で判断します。温度計もずれていたら、2点だけでどちらの計器に問題があるか分かりますか。",
      axes:[{label:"ゼロ点 (kPa)",choices:seq(10,-12,3),start:4,rail:true},{label:"T (K)",choices:seq(15,260,10),start:1,rail:true}],
      action:"圧力計を校正",
      motion:{ms:3000,labels:["2点を読む","ゼロ点を外挿","ずれを引く"]},
      aim(x,y,q,g){
        if(g.x>385)return [1,clamp((160-y)/10,14)];
        if(g.x<64)return [0,clamp((159-y)/14,9)];
        // Move every point by the same amount. The drag is magnified
        // so one three-kPa step is still selectable on a small screen.
        return [0,clamp((g.values[0]+12)/3+(y-g.y)/7,9)];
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
        const offset=tested?b-z*max(0,2*t-1):b-z,left=tested?240*max(0,1-2*t):0;
        L(place(240),level(meter(240)),place(360),level(meter(360)),dim,1.5,true);
        L(place(left),level(left*k+offset),place(400),level(400*k+offset),blue,3);
        L(51,level(cap),375,level(cap),gold,1.5,true);
        if(!tested||t>=.5)C(51,level(offset),4,blue,bg);
        C(place(T),level(T*k+offset),6,bg,mint,3);
        for(const temp of [240,360])C(place(temp),level(meter(temp)),6,ink,bg);
        R(9,19,29,154,"#152d44",steel,6);
        for(let i=0;i<10;i++)L(14,159-i*14,i===4?34:24,159-i*14,i===4?ink:dim,1.5);
        const pos=159-(z+12)/3*14;
        P([[12,pos-6],[35,pos],[12,pos+6]],blue,2,blue,true);
        W(102,39,(z>0?"+":"")+z+" kPa",blue,16);
        L(place(T),level(T*k+offset)+7,place(T),169,mint,1.8,true);
        R(397,11,70,162,bg,steel,8);
        L(442,18,442,164,steel,10);
        const handle=160-(T-260);
        L(442,164,442,handle,gold,6);
        for(const i of seq(15))L(i%5?424:415,160-10*i,432,160-10*i,dim,i%5?1:2);
        R(426,handle-6,32,12,gold,bg,3);L(437,handle,448,handle,bg,2);
        W(432,185,T+" K",gold,16);
      }
    };
  });

  kit.field("heat-engine-principle","指圧線図を逆にたどる",v=>{
    const [target,limit,size]=[[150,160,6],[-160,170,6],[200,160,7]][v];
    const X=x=>47+(x-2)*46,Y=p=>159-(p-100)*1.15;
    const work=(x,p,d)=>(x-2)*(p-100)*d;
    return {
      prompt:"作動気体のサイクルは長方形で、左下は 2 L、100 kPa です。"+(target>0?"1 周で気体が外部にする正味の仕事は ":"1 周で外部が気体にする正味の仕事は ")+abs(target)+" J。圧力の上限は "+limit+" kPa、体積の上限は "+size+" L です。準静的な圧力による仕事だけを考えます。",
      gesture:"左の丸いつまみで圧力、下のスライダーで体積を指定。枠内を一周して向きを決めるか、右のはずみ車を押して反転します。運転中、どの過程で仕事の値が変わりますか。",
      hint:"等圧過程で気体がする仕事は圧力と符号付きの体積変化の積です。上辺と下辺のどちらで右へ進みますか。1 kPa·L = 1 J です。",
      why:"1 周の正味の仕事は符号付きの面積です。縦の辺では体積が一定です。逆に回ると、正味の仕事と内部エネルギーの変化はどうなりますか。",
      axes:[{label:"V (L)",choices:seq(6,3),start:1},{label:"P (kPa)",choices:seq(9,120,10),start:4,rail:true},
        {label:"周回方向",choices:[[1,"↻"],[-1,"↺"]]}],
      action:"1 周させる",
      motion:{ms:3400,labels:["左下から出発","対角に到着","元の状態に戻る"]},
      aim(x,y,[a,b,d],g){
        if(g.x>350){
          const n=g.values[2]===1?0:1;
          return g.y<117?[2,1-n]:null;
        }
        if(g.x<73)return [1,clamp((136-y)/11.5,8)];
        if(g.y>147)return [0,clamp((x-93)/46,5)];
        // Accumulate the signed turn about the chosen rectangle's centre.
        // A partial stroke is sufficient, even if the path crosses ±π.
        const cx=(47+X(a))/2,cy=(159+Y(b))/2;
        if(g.first){g.angle=atan2(g.y-cy,g.x-cx);g.turn=0;}
        if(hypot(x-cx,y-cy)>6){
          const angle=atan2(y-cy,x-cx),delta=angle-g.angle;
          g.turn+=atan2(sin(delta),cos(delta));g.angle=angle;
        }
        return [2,abs(g.turn)<.22?(d===1?0:1):g.turn>0?0:1];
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
        let total=0;
        for(let i=0;i<4;i++){
          const [a,b]=points[i],[c,e]=points[i+1];
          const lerp=f=>[X(a+(c-a)*f),Y(b+(e-b)*f)];
          A(...lerp(.28),...lerp(.69),blue,2);
          if(tested&&t*4>i){
            const progress=min(1,t*4-i),pos=lerp(progress);
            total+=b*(c-a)*progress;
            L(...lerp(0),...pos,gold,4);C(...pos,5,ink);
          }
        }
        C(47,Y(p),8,gold,bg);C(47,Y(p),3,bg);
        R(X(x)-12,154,24,10,gold,bg,3);L(X(x),156,X(x),162,bg,2);
        R(366,17,100,167,bg,steel,13);
        C(416,65,35,steel,dim,1.6);
        const phase=d*(tested?t*2*PI:PI/5);
        for(let j=0;j<4;j++){
          const a=phase+j*PI/2;
          L(416+20*sin(a),65-20*cos(a),416+34*sin(a),65-34*cos(a),dim,2);
        }
        C(416+30*sin(phase),65-30*cos(phase),5,gold);
        W(416,65,d===1?"↻":"↺",gold,23);
        W(416,115,x+" L",blue,16);W(416,137,p+" kPa",blue,16);
        W(416,164,tested?round(total)+" J":"— J",ink,17);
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
      gesture:"青い支点を動かし、そこでつり合う金色の空きマスを探そう。偏りは10倍表示。マスを直接押してもよい。右下で材料を替え、どちらの皿が下がるかを調べよう。",
      hint:"残った実体の体積で密度を計算します。各マスは同じ質量です。1 個抜くとそのマスに対して重心はどちらに移りますか。",
      why:"残り 11 個の総質量と重心の変位の積は、抜いた 1 個の元の質量モーメントを打ち消します。外寸から求めた平均密度は材料の密度より大きいですか。",
      axes:[{label:"空洞",choices:seq(12).map(i=>[i,["A","B","C","D"][i%4]+(Math.floor(i/4)+1)]),start:5,rail:true},
        {label:"ρ (g/cm³)",choices:densities,start:1}],
      action:"台に載せる",
      motion:{ms:2900,labels:["箱全体のつり合い","1 個抜く","重心のずれを読む"]},
      aim(x,y,q,g){
        const [u,w]=pivot(g.values[0]);
        if(hypot(g.x-110-u*230,g.y-98+w*230)<20){
          const dx=(x-g.x)/230,dy=(g.y-y)/230;
          return [0,4*clamp(1+(w+dy)*5.5,2)+clamp(1.5-(u+dx)*5.5,3)];
        }
        if(g.x>=16&&g.x<206&&g.y>24&&g.y<170)return [0,4*clamp((y-52)/46,2)+clamp((x-41)/46,3)];
        if(g.x>249&&g.y>=116)return [1,clamp((x-278)/52,3)];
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
        const [x,y]=pivot(i),f=tested?min(1,max(0,(t-.5)*3)):1;
        const px=110+x*230*f,py=98-y*230*f;
        L(110,98,px,py,mint,2);
        C(px,py,12,bg,mint,2);C(px,py,5,mint);
        const a=tested?max(0,2*t-1):0,tilt=17*Math.tanh((r-rho)*.6)*a;
        P([[344,104],[356,60],[368,104],[344,104]],dim,2);
        L(289,60+tilt,423,60-tilt,steel,6);C(356,60,5,gold);
        for(const j of [-1,1]){
          const X=356+67*j,Y=60-j*tilt;
          L(X,Y,X-31,Y+21,dim,1.8);L(X,Y,X+31,Y+21,dim,1.8);
          R(X-34,Y+20,68,6,steel,bg,3);
          R(X-19,Y+3,38,17,j<0?blue:gold,bg,2);
        }
        W(289,21,tested&&t===1?mass(r)+" g":"11 ×",blue,17);
        W(423,21,mass(rho)+" g",gold,17);
        densities.forEach((d,j)=>{
          const x=278+52*j;
          R(x-23,124,46,36,r===d?blue:bg,steel,5);
          W(x,142,d,r===d?bg:ink,19);
        });
        W(356,179,"g/cm³",dim,17);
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

  kit.field("standing-wave","管は共鳴してもマイクは無音",v=>{
    const [c,low,high,target]=[[336,350,1050,1],[336,420,840,1],[340,170,850,2]][v];
    const length=seq(22,18,2),mic=seq(24,2,2),ends=[[0,"開口端"],[1,"閉口端"]];
    const x=u=>23+5.77*u;
    const mode=(closed,i)=>(1+i*(1+closed))/(1+closed);
    const tone=(l,closed,i)=>c*50*mode(closed,i)/l;
    // All lengths are integer centimetres. An exact whole number of
    // half wavelengths is a node, including when sin(kπ) has roundoff.
    const signal=(l,closed,a,i)=>(a*(1+i*(1+closed)))%(l*(1+closed))===0?0:abs(sin(mode(closed,i)*PI*a/l));
    const peak=target===1?"第2":"第3";
    return {
      prompt:"左端は開口。音速 "+c+" m/s。管の基本振動数を "+low+" Hz，"+peak+"共鳴を "+high+" Hz にする。マイクは基本音の音圧振幅を 80% 以上拾い、この高音を全く拾わない位置に置く。各振動の腹を 100% とする。",
      gesture:"黄色い栓を左右に動かして管長を変え、持ち上げて開き、下げて閉じる。管の下でマイクを滑らせ、音圧の節を探そう。",
      hint:"共鳴周波数の比から管端を決めよう。高音の音圧が常にゼロになる場所で、基本音は十分強い？",
      why:"開口端は音圧の節、閉口端は音圧の腹。高音の節にマイクを置くとその共鳴を拾えないが、少しずらすと再び検出できる。",
      axes:[{label:"管長（cm）",choices:length,start:8},{label:"右端",choices:ends,start:v===1?1:0},
        {label:"マイクの位置（cm）",choices:mic,start:5}],
      focus:2,action:"二つの音圧を測る",motion:{ms:4300,labels:["基本音の音圧","共鳴の切り替え","高音の節"]},
      aim(u,w,_,g){
        const [l,m,a]=g.values,cap=abs(g.x-x(l)-13)<=35;
        // Keep the two numerical displays inert. The probe rides on
        // the lower rail and can be grabbed in either pressure trace.
        if(g.y>=139&&g.y<=179&&g.x>=12&&g.x<=x(48)+22||
            g.y>=55&&g.y<=143&&abs(g.x-x(a))<=13&&a<l&&(!cap||g.x<=x(l)-5))
          return [2,nearest(mic,(u-23)/5.77)];
        if(g.y>=139||g.x<106||g.x>402||g.y>45&&!cap)return null;
        return [[0,nearest(length,(u-36)/5.77)],[1,w>=62?1:0]];
      },
      judge([l,m,a]){
        const f=tone(l,m,0),g=tone(l,m,target),outside=a>=l;
        const b=signal(l,m,a,0),h=signal(l,m,a,target);
        const ok=!outside&&eq(f,low)&&eq(g,high)&&b>=.8-1e-8&&h<1e-8;
        const place=outside?"マイクは管の外。":fmt(100*b)+"% / "+fmt(100*h)+"%。";
        const clue=!eq(g/f,high/low)?"周波数比が違うので管端を変えよう。":!eq(f,low)?"周波数比は合っている。管長を変えよう。":outside?"":h>1e-8?"マイクに高音が残っている。":b<.8?"節は合っているが基本音が弱い。":"管は両方で共鳴し、録音には基本音だけが残った。";
        return [ok,fmt(f)+" / "+fmt(g)+" Hz · "+place+clue];
      },
      draw({R,L,W,P,C,blue,mint,gold,ink,dim,steel,bg},[l,m,a],sent,t=1){
        const end=x(l),tap=x(a),phase=cos(8*PI*t);
        // This is one microphone and two successive sweeps. A node in
        // the second sweep cannot erase either resonant frequency.
        R(23,54,end-23,78,"#10283b",bg,0);
        for(const y of [54,132])L(23,y,end,y,steel,6);
        L(23,93,end,93,steel,1);
        R(end-4,m?52:6,9,m?82:35,gold,gold,2);
        R(end+5,m?86:18,23,14,gold,bg,4);
        L(end+17,44,end+17,74,gold,2,true);
        for(const p of mic)L(x(p),143,x(p),p%10===0?156:150,dim,1.5);
        if(a<l)L(tap,159,tap,60,blue,2,true);
        else C(tap,140,6.5,blue,bg,2);
        R(tap-10,149,20,18,blue,ink,4);
        W(63,23,l+" cm",ink,18);
        W(90,184,"x = "+a+" cm",blue,17);
        W(440,24,"MIC",blue,17);
        for(const [j,i]of [0,target].entries()){
          const seen=sent&&(!j||t>=.5),active=j===+(t>=.5),n=mode(m,i),cy=74+38*j;
          const hue=j?gold:mint,amp=seen&&a<l?signal(l,m,a,i):null;
          L(23,cy,end,cy,dim,1,true);
          if(seen){
            const trace=f=>seq(91).map(k=>[23+(end-23)*k/90,cy-14*f*sin(PI*n*k/90)]);
            for(const s of [-1,1])P(trace(s),dim,1.2);
            P(trace(active?phase:1),hue,active?2.7:2);
            for(let k=0;k<=n;k++)C(23+(end-23)*k/n,cy,2.9,ink,bg,1);
          }
          if(a<l){
            if(amp!==null)L(tap,cy-14*amp,tap,cy+14*amp,blue,4);
            C(tap,cy,4.6,blue,bg,1.4);
          }
          R(405,cy-18,69,36,bg,seen?hue:steel);
          W(439,cy-5,amp===null?"—":round(amp*1000)/10+"%",ink,16);
          L(412,cy+9,466,cy+9,steel,5);
          if(amp>1e-8)L(412,cy+9,412+54*amp,cy+9,hue,5);
          if(!j)L(455.2,cy+4,455.2,cy+14,ink,1.5);
          const label=i===0?"①":i===1?"②":"③";
          W(251+j*148,184,label+" "+(seen?fmt(tone(l,m,i)):"?")+" Hz",hue,16);
        }
      }
    };
  });

  kit.field("reflection-boundary","反射波を消すパルス列を描く",v=>{
    const [la,lb,fa,fb,a]=[[10,9,-1,1,[1,-2,2]],[11,8.5,1,1,[-2,1,-1]],[9,5.5,-1,-1,[2,1,-2]]][v];
    const choices=seq(5,-2),ticks=seq(9,0,50),clock=1.68;
    const point=(i,h)=>[64+70*i,151-15*h],level=y=>clamp((181-y)/15,4);
    const endpoint=s=>s<0?"固定端":"自由端";
    const train=(s,t)=>s.reduce((h,n,i)=>{
      const d=(t-.06-.12*i)/.052;
      return h+(abs(d)<1?n*(1+cos(PI*d))*.5:0);
    },0);
    const series=s=>s.map(n=>(n>0?"+":"")+n).join("  ");
    return {
      prompt:"2本の弦の波の速さはともに 20 m/s。A は長さ "+la+" m，"+endpoint(fa)+"。B は長さ "+lb+" m，"+endpoint(fb)+"。A のパルス列は順に "+series(a)+"。B のパルスを3個描き、出発の時間差を調節して反射波の和を常にゼロにしてください。",
      gesture:"左下の3本の目盛りを続けてなぞるか、金色のピンを1本ずつ上下に動かします。右下の時間軸で B の出発を何ミリ秒遅らせるか設定します。",
      hint:"時間軸で往復の道のりの差を補います。戻る時刻がそろったら、それぞれの端で波が上下反転するか考えましょう。",
      why:"パルスの順序は変わりません。固定端では変位が反転し、自由端では符号が変わりません。両方の弦に波が残っても受信器の出力の和はゼロになります。",
      axes:[...["B₁","B₂","B₃"].map(label=>({label,choices,start:2})),{label:"B の遅延（ms）",choices:ticks,start:0}],
      focus:1,action:"反射波を合成",motion:{ms:5800,mid:.58,labels:["順に送信","端で反射","受信記録を重ねる"]},
      aim(x,y,_,g){
        if(g.y<105)return null;
        if(g.x>=249)return [3,clamp((x-271)/22,8)];
        const u=clamp((x-64)/70,2),rows=[];
        if(g.pen){
          const [prev,h]=g.pen;
          if(x!==prev)for(let i=0;i<3;i++){
            const f=(point(i,0)[0]-prev)/(x-prev);
            if(f>0&&f<=1)rows.push([i,level(h+(y-h)*f)]);
          }
        }
        g.pen=[x,y];rows.push([u,level(y)]);
        return rows;
      },
      judge([u,w,z,d]){
        const b=[u,w,z],gap=d-100*(la-lb),sum=a.map((n,i)=>fa*n+fb*b[i]);
        if(gap)return [false,"戻る時刻の差 B − A は "+gap+" ms。"+(gap>0?"B のほうが遅れています。":"B のほうが早く戻ります。")];
        const i=sum.findIndex(n=>n!==0);
        return [i<0,"戻る時刻は一致。Σ = "+series(sum)+(i<0?"。3個とも打ち消し合いました。":"。まず "+(i+1)+" 番目の反射波の向きと大きさを比べましょう。")];
      },
      draw({L,P,C,W,R,blue,gold,steel,ink,mint,bg,dim},[u,w,z,d],sent,t=1){
        const now=sent?clock*t:0,b=[u,w,z];
        for(const j of [0,1]){
          const y=28+48*j,c=j?gold:blue,n=j?b:a,l=j?lb:la,sg=j?fb:fa,T=now-(j?d/1000:0);
          const wave=x=>sent?train(n,T-x/20)+sg*train(n,T-(2*l-x)/20):0;
          const end=112+17.5*l;
          W(56,y-10,(j?"B ":"A ")+l+" m",ink,16);
          W(56,y+10,series(n),c,16);
          L(112,y,end,y,dim,1,true);
          L(end,y-20,end,y+20,steel,5);
          P(seq(145).map(i=>[112+(end-112)*i/144,y-5*wave(l*i/144)]),c,3);
          R(104,y-12,8,24,steel,dim,3);
          if(sg<0)R(end-5,y-5,10,10,c,bg,1);
          else C(end,y-5*wave(l),5,bg,c,3);
        }
        R(323,7,147,88,bg,steel,7);W(339,21,"Σ",mint,18);
        L(331,54,462,54,dim,1,true);
        if(sent)P(seq(201).map(i=>{
          const T=i*now/200;
          return [331+131*T/clock,54-8*(fa*train(a,T-la/10)+fb*train(b,T-d/1000-lb/10))];
        }),mint,3);
        L(12,103,468,103,steel,1);L(245,112,245,190,steel,1);
        for(const n of choices){
          const y=point(0,n)[1];
          L(37,y,225,y,dim,n===0?2:1,n!==0);
          if(n%2===0)W(20,y,n>0?"+2":String(n),ink,15);
        }
        for(let i=0;i<3;i++)L(64+i*70,115,64+i*70,187,steel,3);
        P(b.map((n,i)=>point(i,n)),gold,3);
        b.forEach((n,i)=>C(...point(i,n),8,gold,bg,2));
        W(359,125,"B   +"+d+" ms",gold,19);
        L(271,158,447,158,steel,4);
        ticks.forEach((n,i)=>L(271+22*i,151,271+22*i,165,dim,2));
        C(271+d*.44,158,8,mint,ink,2);
        for(const i of [0,4,8])W(271+22*i,183,String(ticks[i]),ink,15);
      }
    };
  });

  kit.field("sound-vacuum","真空槽内の衝突位置",v=>{
    const stations=[[0,0],[12,0],[0,6],[12,6]],letters=["A","B","C","D"];
    const arrivals=(x,y)=>stations.map(([a,b])=>hypot(a-x,b-y)/2);
    const target=arrivals(...[[3,4],[8,2],[5,3]][v]).map(n=>Number(n.toFixed(2)));
    const X=x=>40+x*20,Y=y=>160-y*20;
    // Only the observed transit times are used as compass lengths.
    const arcs=[0,1].map(i=>seq(81).map(j=>{
      const theta=PI*j/160,r=2*target[i];
      return [i?12-r*cos(theta):r*cos(theta),r*sin(theta)];
    }).filter(([x,y])=>x>=0&&x<=12&&y<=6));
    return {arcs,
      prompt:"真空中の板を最初の波が全方向に 2 m/ms で伝わります。底辺の両端 A、B は 12 m 離れ、衝突からそれぞれ "+target[0]+"、"+target[1]+" ms 後に受信しました。各誤差 0.02 ms 以内で衝突点を 1 m 刻みで探します。上側は早く届く方だけを残し、もう一方を浮かせてください。",
      gesture:"AかBから内側に引くと、その観測時間から半径を決めるコンパスになり、衝突点は格子点に吸着します。マスを直接押しても選べます。CかDのうち到着が遅い方を引き上げ、板から離します。",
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
        if(g.x<311){
          const i=g.x<160?0:1,u=i?280:40;
          if(hypot(g.x-u,g.y-160)<22){
            const n=hypot(x-u,y-160);
            if(n<10)return [[0,g.values[0]-1],[1,g.values[1]-1]];
            const r=40*target[i];
            x=u+(x-u)*r/n;y=160+(y-160)*r/n;
          }
          return [[0,clamp((x-60)/20,10)],[1,clamp((140-y)/20,4)]];
        }
        if(g.x<321||g.y>111)return null;
        const i=g.x<398?1:2;
        if(abs(y-g.y)>10)return [2,y<g.y?i:0];
        return [2,g.values[2]===i+1?0:i];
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
        for(const i of [0,1]){
          C(X(i*12),160,10,"none",blue,1.5);
          L(X(i*12),160,X(x),Y(y),dim,1.5,true);
          if(tested&&clock>=target[i])P(arcs[i].map(([a,b])=>[X(a),Y(b)]),ink,1.7);
        }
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
          W(X(a),b===0?185:17,letters[i],off?dim:ink,18);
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
      gesture:"時間軸で赤い山を動かすと1本目、青い山で2本目を調整。白抜きの点が示す予想位置は両方動きます。リールから引き出すこともできます。接続して緑に重なるか見よう。",
      hint:"各色と緑の時間差をそれぞれゼロにします。まず 1 周巻き、赤と青の両方の変化を追ってください。",
      why:"各色の群遅延は足し算できます。相対遅延の組み合わせが異なる 2 種類のファイバーで二つの時間差を補正できます。1 種類だけでも重ねられるのはどんなときですか。",
      axes:[{label:"Ⅰ（周）",choices:laps,rail:true},{label:"Ⅱ（周）",choices:laps,rail:true}],
      action:"ファイバーを接続",
      motion:{ms:3000,labels:["元の出口","リールⅠを接続","リールⅡを接続"]},
      aim(x,y,q,g){
        if(g.x>301){
          const [a,b]=g.values;
          const i=g.y<87?0:1;
          if(abs(g.y-(i?137:50))>27)return null;
          const s=i?b:a,mark=374+3.85*delta(a,b)[i];
          const origin=abs(mark-g.x)<12?g.x:mark;
          return [i,clamp(s+(x-origin)/7.7,6)];
        }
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
          if(i!==1){
            const dx=374+3.85*delta(a,c)[i/2];
            if(abs(dx-x)>10)L(x,y-15,dx,y-15,dim,1.5,true);
            C(dx,y-15,7,"none",col,2.2);
          }
        }
        W(374,184,"0 ns",dim,17);
      }
    };
  });

  kit.field("rgb-color-mixing","1枚の遮光板で7区画の色を作る",v=>{
    const lights=[-4,0,4],sites=seq(7,-6,2),widths=seq(5,.5),levels=[4,8,12],xs=seq(13,-3,.5);
    const blocked=(s,w,x,d,b)=>abs(s+(w-s)*d/16-x)<b/2;
    const receive=(...q)=>sites.map(w=>lights.map((s,i)=>blocked(s,w,...q)?"":"RGB"[i]).join("")||"–");
    const goal=receive(...[[-1.5,4,2.5],[1,8,4.5],[-.5,12,3.5]][v]);
    const hue={R:"#ff0000",G:"#00ff00",B:"#0000ff",RGB:"#ffffff",GB:"#00ffff",RB:"#ff00ff",RG:"#ffff00","–":"#050810"};
    const X=x=>240+30*x,Y=d=>18+8*d;
    return {
      prompt:"不透明な板を1枚使い、スクリーン上の7区画を真下の見本と同じ色にします。文字は届く光源を、「–」は暗い状態を表します。",
      gesture:"中央の十字をドラッグして位置と奥行きを変え、両端の金色の取っ手で幅を変えます。同じ色が同時に消える区画を探します。",
      hint:"不足した色をその光源まで線で結びます。板はその線を遮り、残す光は通す必要があります。板を光源に近づけると、その光源による影の幅が広がります。",
      why:"板が色を作るわけではありません。光源ごとに違う位置に影ができ、残った光の和が各区画の色を決めます。",
      axes:[{label:"板の中心（cm）",choices:xs,start:v===2?7:6},
        {label:"光源から（cm）",choices:levels,start:v?0:1},
        {label:"板の幅（cm）",choices:widths,start:v===2?2:1}],
      focus:1,action:"見本と比較",motion:{ms:3200,mid:.5,labels:["3つの光源","遮られた光","影の重なり"]},
      aim(u,y,_,g){
        const [x,d,b]=g.values,dx=g.x-X(x),r=15*b;
        if(abs(g.y-Y(d))<=21&&abs(abs(dx)-r-19)<=14){
          const side=dx>0?1:-1;
          return [2,nearest(widths,b+side*(u-g.x)/15)];
        }
        if(g.y<30||g.y>138)return null;
        const held=abs(g.y-Y(d))<=20&&abs(dx)<r+6;
        return [[0,nearest(xs,held?x+(u-g.x)/30:(u-240)/30)],[1,nearest(levels,held?d+(y-g.y)/8:(y-18)/8)]];
      },
      judge(q){
        const got=receive(...q),wrong=got.findIndex((s,i)=>s!==goal[i]);
        if(wrong<0)return [true,"7区画とも一致。板をスクリーンに近づけると、どの色が先に戻りますか？"];
        const many=got.filter((s,i)=>s===goal[i]).length;
        return [false,many+" / 7 区画が一致。"+(wrong+1)+" 番目に届いたのは "+got[wrong]+"、目標は "+goal[wrong]+"。この位置から光線を逆にたどりましょう。"];
      },
      draw({L,W,R,C,ink,dim,steel,gold,bg},[x,d,b],sent,t=1){
        const colors=["#ff5561","#48ef78","#5596ff"],got=receive(x,d,b);
        for(const h of levels){
          L(41,Y(h),439,Y(h),steel,1,true);W(20,Y(h),String(h),dim,15);
          for(const m of xs)L(X(m),Y(h)-3,X(m),Y(h)+3,dim,1);
        }
        lights.forEach((s,i)=>{
          if(sent)for(const w of sites){
            const f=blocked(s,w,x,d,b)?min(t,d/16):t;
            L(X(s),Y(0),X(s+(w-s)*f),Y(16*f),colors[i],1.8);
          }
          R(X(s)-19,4,38,26,colors[i],bg,6);W(X(s),17,"RGB"[i],bg,18);
        });
        const a=X(x),y=Y(d),r=15*b;
        R(a-r,y-10,r*2,20,bg,ink,3);
        for(const s of [-1,1]){
          L(a+s*(r+1),y,a+s*(r+19),y,gold,3);
          C(a+s*(r+19),y,8,gold,bg,2);
        }
        L(a-5,y,a+5,y,ink,2);L(a,y-5,a,y+5,ink,2);
        const chip=(y,i,c)=>{
          const u=X(sites[i]);
          R(u-28,y-12,56,24,c?hue[c]:bg,steel,4);
          W(u,y,c||"?",c?["B","–"].includes(c)?ink:"#050810":dim,16);
        };
        for(let i=0;i<7;i++){
          chip(150,i,sent&&t>=1?got[i]:null);
          chip(183,i,goal[i]);
        }
        W(17,151,"?",ink,16);W(17,183,"◆",gold,16);
      }
    };
  });

  // The pupil moves vertically. A comparison pin has no parallax with
  // the virtual tip only if the two lie at the same depth AND height.
  kit.field("lens-focal-measurement","凹レンズ越しに視差を追う",v=>{
    const [u,h,f]=[[36,9,-18],[24,6,-12],[30,10,-20]][v];
    const depth=u*f/(f-u),height=h*depth/u;
    const x=d=>300-6*d,y=a=>112-6*a;
    // Signed angular separation at each eyepiece. Compress the
    // outer range to keep the tip visible even for a very close pin.
    const offset=(d,a,e)=>{
      const b=(112-e)/6;
      return 17*Math.tanh(17*(Math.atan((a-b)/(23+d))-Math.atan((height-b)/(23+depth))));
    };
    return {offset,
      prompt:"凹レンズの焦点距離は "+f+" cm、左に "+u+" cm の位置に高さ "+h+" cm の物体があります。右目を上下に動かしても金色の針先と正立虚像の先が同じ方向に見えるようにします。針は横で直接観察し、距離はレンズから左に測ります。",
      gesture:"台を滑らせて距離を変え、金色の針先を上下。視点を変えたら左下の接眼部を見よう。上と下のどちらの視点でも金の点が青い十字に重なるようにしよう。",
      hint:"虚像は物体と同じ側にあります。薄レンズの式で負の像距離を求め、倍率から像の高さを計算します。一方向だけの確認で十分ですか。",
      why:"目を動かしても相対的にずれなければ、2 点の奥行きは同じです。凸レンズで正立虚像をつくるには、どこに物体を置きますか。",
      axes:[
        {label:"針の距離（cm）",choices:seq(10,2,2),start:7,rail:true},
        {label:"針の高さ（cm）",choices:seq(7,1),start:5,rail:true}
      ],
      action:"視点を変える",
      motion:{ms:3000,labels:["高い視点","水平の視点","低い視点"]},
      aim(px,py,q,g){
        const [d,a]=g.values;
        if(g.y>=116&&g.y<=156&&g.x>=153&&g.x<=310)return [0,clamp((x(2)-px)/12,9)];
        if(abs(g.x-x(d))<=25&&g.y>=49&&g.y<116){
          const dy=abs(g.y-y(a))<12?py-g.y:py-y(a);
          return [1,clamp(a-1-dy/6,6)];
        }
        return null;
      },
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
        L(175,132,296,132,steel,5);
        R(x(d)-11,119,22,21,gold,bg,4);L(x(d)-6,130,x(d)+6,130,bg,2);
        L(x(d),119,x(d),y(a),gold,3);
        L(x(d),y(a),438,eye,gold,1,true);
        C(x(d),y(a),7,bg,gold,2);C(x(d),y(a),3,gold);
        C(439,eye,12,ink,dim);C(433,eye,6,bg);
        for(const [i,e] of [54,eye].entries()){
          const u=49+69*i;
          C(u,155,24,bg,steel,3);
          L(u-17,155,u+17,155,mint,2);L(u,147,u,163,mint,2);
          L(u+29,138,u+29,172,dim,2);
          C(u+29,138+(e-54)*34/116,3.3,ink);
          if(tested)C(u,155-offset(d,a,e),4.5,gold,bg,1);
        }
        W(219,169,d+" cm × "+a+" cm",gold,18);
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
      gesture:"白い端子から隣の端子までなぞり、バイパスを作ります。金のクリップを動かしても構いません。左の電池は1個2 V。急速加熱に切り替えたとき、細い白線は予熱時の各電力です。",
      hint:"予熱では全抵抗から電圧を決めます。急速加熱で残る 3 枚は同じ電流です。I²R が最大になるのはどれですか。",
      why:"短絡すると合成抵抗が下がり、残りの電流が増えます。合計電力が十分でも 1 枚だけ定格を超えることがあります。並列なら各電力は何で決まりますか。",
      axes:[{label:"短絡（Ω）",choices:ohms,start:3},{label:"電圧（V）",choices:volts,start:4,rail:true}],
      action:"急速加熱に切替",
      motion:{ms:3200,labels:["予熱回路","クリップを下ろす","各電力を確認"]},
      aim(x,y,q,g){
        if(g.x<66&&g.y>=23&&g.y<164)return [1,clamp((150-y)/18,6)];
        const j=clamp((g.x-80)/92,4);
        if(hypot(g.x-80-92*j,g.y-114)<=22){
          const k=clamp((x-80)/92,4);
          return [0,abs(j-k)===1&&abs(y-114)<27?min(j,k):ohms.indexOf(g.values[0])];
        }
        const slot=ohms.indexOf(g.values[0]),offset=g.x-loc(slot);
        if(g.y>133&&g.y<180&&abs(offset)<51)
          return [0,clamp((x-offset-loc(0))/92,3)];
        return null;
      },
      judge([b,u]){
        const p=sum(u,0),w=sum(u,b),peak=max(...watts(u,b),...watts(u,0));
        return [eq(p,idle)&&w>=heat&&peak<=limit,"P = "+fmt(p)+" → "+fmt(w)+" W · max = "+fmt(peak)+" W。"+(!eq(p,idle)?"予熱時の合成抵抗から確認してください。":peak>limit?"過負荷のヒーターがあります。残りの最大抵抗を確認してください。":w<heat?"急速加熱の合計電力が不足しています。":"両方とも動作範囲に入りました。")];
      },
      draw({L,R,C,W,P,steel,blue,mint,gold,red,ink,dim,bg},[b,u],tested,t=1){
        const closed=tested&&t>=.5,at=loc(ohms.indexOf(b));
        const warm=watts(u,0),fast=watts(u,b),power=closed?fast:warm;
        const scale=54/max(1.6*limit,...warm,...fast);
        const y=tested?148-34*min(1,max(0,(t-.3)*5)):148;
        R(16,27,43,144,bg,steel);
        for(const i of volts){
          const y=150-(i-6)*9;
          if(i===6)for(const x of [22,33,44])R(x,y-7,9,14,blue,bg,2);
          else R(22,y-7,31,14,i<=u?blue:steel,bg,2);
          if(i===u)C(38,y,3,ink);
        }
        W(38,184,u+" V",blue,17);
        P([[59,110],[82,110],[82,114],[448,114],[448,184],[67,184],[67,141],[58,141]],dim,2);
        for(const x of seq(5,80,92))C(x,114,6,ink,bg);
        if(tested)L(83,80-limit*scale,447,80-limit*scale,gold,1.5,true);
        ohms.forEach((r,i)=>{
          const x=loc(i),off=closed&&r===b,c=off?steel:tested&&power[i]>limit?red:ink;
          if(tested&&power[i])R(x-13,80-power[i]*scale,26,power[i]*scale,power[i]>limit?red:mint,"none",2);
          if(closed)L(x-18,80-warm[i]*scale,x+18,80-warm[i]*scale,ink,2);
          W(x,13,tested?fmt(power[i])+" W":"—",tested?ink:dim,17);
          R(x-26,98,52,32,bg,c,6);W(x,114,r,c,19);
        });
        P([[at-46,y],[at-46,y+20],[at+46,y+20],[at+46,y]],gold,5);
        for(const d of [-46,46])C(at+d,y,5,gold);
      }
    };
  });

  // A printed row of electrodes defines a calibrated, piecewise constant
  // induction signal. Ground is the only way charge enters the moving pad.
  kit.field("electrostatic-induction","印字ヘッドの接地パターンを描く",v=>{
    // Opening each switch before transit preserves charge. Closing it sets
    // the head potential to zero while at a station.
    const [plates,target,flow,focus]=[[[-2,4,1,-2,3,0],2,8,2],[[2,-1,-3,2,1,0],-1,5,3],[[3,-2,-4,5,1,-3],3,15,1]][v];
    const pos=i=>45+78*i,sgn=n=>(n>0?"+":"")+n;
    const run=(row,n=5)=>{
      let q=0,total=0;
      const trace=plates.map((voltage,i)=>{
        const delta=i<=n&&row[i]?-voltage-q:0;
        q+=delta;total+=abs(delta);
        return {q,delta};
      });
      return {q,total,trace};
    };
    return {
      prompt:"中性の印字ヘッドを動かします。接地した位置でヘッドの電荷（nC）は表示電位（V）の符号を反転した値になり、出発前に切り離します。最終電荷を "+sgn(target)+" nC、接地線を行き来した電気量の合計を "+flow+" nC。",
      gesture:"ナイフスイッチを押して切り替えます。開いた所からなぞると続けて接地し、閉じた所からなぞると切り離します。離れた位置も選べます。",
      hint:"最終電荷から最後に接地した位置を求めます。次に電荷が何度、どれだけ変化したかを見て、往復両方の量を数えます。",
      why:"最終電荷が同じでも途中の充放電は異なります。最後に接地したときの電荷が残り、接地線の計数器には途中の移動も残ります。",
      axes:plates.map((a,i)=>({label:"#"+(i+1)+" · "+sgn(a)+" V",choices:[[0,"開"],[1,"接地"]]})),
      focus,action:"ヘッドを送る",motion:{ms:5400,labels:["中性から出発","前半の3点","最終値を確認"]},
      aim(x,y,_,g){
        if(g.y<23||g.y>129)return null;
        const index=clamp((x-45)/78,5);
        if(g.first){g.paint=1-g.values[index];g.last=index;}
        const lo=min(g.last,index),hi=max(g.last,index);
        g.last=index;
        return seq(hi-lo+1,lo).map(i=>[i,g.paint]);
      },
      judge(row){
        const {q,total}=run(row);
        return [q===target&&total===flow,"Q = "+sgn(q)+" nC · Σ|ΔQ| = "+total+" nC。"+(q!==target?"最後に接地したときの電位を確認します。":total===flow?"電荷と通過電気量の両方が一致しました。":total>flow?"最終値は一致。移動した電気量が多すぎます。":"最終値は一致。途中の電荷移動が足りません。")];
      },
      draw({L,C,R,W,blue,gold,steel,mint,ink,red,bg,dim},row,sent,t=1){
        const now=sent?Math.floor(t*6-.5):-1,{q,total,trace}=run(row,now);
        L(15,112,465,112,gold,3);
        for(let i=0;i<3;i++)L(433+4*i,118+5*i,455-4*i,118+5*i,gold,2);
        plates.forEach((u,i)=>{
          const x=pos(i),closed=row[i],current=now===i;
          W(x,15,sgn(u)+" V",u>0?red:u<0?blue:ink,16);
          R(x-31,29,62,70,closed?"#34452d":bg,current?mint:steel,8);
          W(x,44,"#"+(i+1),closed?gold:dim,15);
          L(x+14,85,x+14,112,closed?gold:steel,3);
          C(x+14,85,5,bg,ink,2);C(x-14,85,5,steel,ink,2);
          L(x-14,85,x+14,closed?85:60,closed?gold:ink,5);
          C(x+14,closed?85:60,5,closed?gold:ink,bg);
          if(sent&&i<=now)W(x,147,sgn(trace[i].q),current?mint:ink,18);
        });
        if(sent){
          const x=max(15,min(465,pos(t*6-.5)));
          R(x-13,104,26,16,mint,bg,4);
          W(112,182,"Q = "+sgn(q)+" nC",mint,18);
          W(344,182,"Σ|ΔQ| = "+total+" nC",gold,18);
        }else{
          W(240,151,"Q₀ = 0 nC",ink,17);
          W(240,182,"Q → "+sgn(target)+" nC     Σ|ΔQ| → "+flow+" nC",mint,18);
        }
      }
    };
  });

  kit.field("wire-resistivity","伸線機の送り出しローラー",v=>{
    const [before,cold,hot]=[[16,25,28],[12,27,32.4],[16,49,52.92]][v];
    const value=(u,temp)=>before*(u/40)**2*(1+.004*(temp-20));
    const wheel=(u,r)=>[174+r*sin(turn((u-60)*6)),96-r*cos(turn((u-60)*6))];
    return {
      prompt:"送り込みは 40 cm/s。定常状態で体積は一定です。同じ材料が 20°C で "+before+" Ω から "+cold+" Ω になり、温度調節後は "+hot+" Ω です。熱膨張や加工による抵抗率の変化は無視し、20°C を基準に 1°C ごとに 0.4% ずつ増えます。",
      gesture:"下の白い印を引き離すと、ローラーの速さと丸い窓の線径が連動します。右の赤い温度計を上下させ、加熱前後の抵抗を比べよう。",
      hint:"同じ時間に両端を通る体積は等しくなります。送り出し速度が 2 倍なら、長さと断面積はどう変わりますか。",
      why:"長さは速さの比だけ増え、断面積は逆比例して減るため、どちらも抵抗を増やします。伸びで抵抗率も変化するなら、温度を特定できますか。",
      axes:[
        {label:"送り出し（cm/s）",choices:seq(9,40,5),start:1,rail:true},
        {label:"温度調節（°C）",choices:seq(7,20,10),start:0,rail:true}
      ],
      action:"伸線と温度調節",
      motion:{ms:3300,labels:["元の長さ","長く細くなる","温度を変える"]},
      aim(x,y,q,g){
        if(g.x>366&&g.x<455)return [1,clamp((156-y)/20,6)];
        if(g.y>145&&abs(g.x-(40+150*g.values[0]/40))<28)
          return [0,clamp((g.values[0]-40)/5+(x-g.x)/18.75,8)];
        if(hypot(g.x-174,g.y-96)<77&&g.y<147)
          return [0,clamp(atan2(x-174,96-y)*6/PI+4,8)];
        return null;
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
        const shade=current>20?red:mint,end=40+150*ratio;
        wire(18/sqrt(ratio),172,150*ratio,shade);
        L(190,153,190,190,dim,2,true);
        R(end-6,152,12,40,gold,bg,3);L(end,155,end,188,ink,2);
        C(304,96,45,bg,steel,3);
        C(304,96,39,steel,ink,1.5);
        C(304,96,39/sqrt(ratio),shade,bg,1.5);
        const r=39/sqrt(ratio);
        L(304-r,96,304+r,96,bg,2);C(304,96,3,bg);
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
    const pole=i=>260+22*i;
    return {
      prompt:(q>0?"正":"負")+"の粒子が右に進みます。極板間隔は 1 cm。上板を基準に下板の電圧と紙面に垂直な磁場を調節し、"+u+" km/s の粒子を直進させます。もう一方は 10 km/s 速く、入った瞬間の合力は"+(ref>0?"上":"下")+"向きで 1 C 当たり "+abs(ref)+" N にします。⊙ が正、⊗ が負です。",
      gesture:"左端で電圧を上下し、右上の磁極列で磁場を設定。連動スイッチで電場と磁場を同時に反転し、2 本の粒子線が受ける合力を比べましょう。",
      hint:"遅い方で二つの力をつり合わせます。速度を増やすと変わるのは磁場からの力です。速い方で増えた力から磁場を逆算します。電荷の符号にも注意してください。",
      why:"直進する速さは場の強さの比で決まります。両方の場を反転しても遅い方は直進します。速い方はどちらに曲がりますか。",
      axes:[
        {label:"下板の電位差（V）",choices:volts,start:12,rail:true},
        {label:"磁場（mT）",choices:fields,rail:true,start:5}
      ],
      action:"各粒子線の力を測る",
      motion:{ms:3200,labels:["入った瞬間","遅い方の合力","速い方の合力"]},
      aim(x,y,q,g){
        if(g.x<233){
          if(g.x>71&&g.y>44&&g.y<150)return null;
          return [0,clamp((166-y)/5.5,24)];
        }
        if(g.y<104)return [1,clamp((x-260)/22,9)];
        if(g.x<272||g.x>450||g.y>165)return null;
        return [[0,volts.indexOf(-g.values[0])],[1,fields.indexOf(-g.values[1])]];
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
        const k=fields.indexOf(b),j=b>0?1:-1;
        W(359,19,(b>0?"+":"")+b+" mT",gold,18);
        L(pole(0),58,pole(9),58,steel,4);
        for(const [i,f] of fields.entries()){
          const x=pole(i),c=i===k?gold:dim;
          C(x,58,i===k?11:8,i===k?steel:bg,c,i===k?2:1);
          if(f>0)C(x,58,2.8,c);
          else for(const s of [-1,1])L(x-4,58+4*s,x+4,58-4*s,c,1.7);
          if(i===0||i===4||i===5||i===9)W(x+(i===4?-9:i===5?9:0),86,f,dim,15);
        }
        R(270,106,180,56,bg,steel,8);
        for(const n of [0,1]){
          const x=335+67*n,el=n===0?red:blue;
          W(x-39,118,n===0?"E":"B",el,16);
          for(const d of [-1,1])C(x+16*d,118,5,d===j?el:dim);
          L(x,149,x+16*j,118,gold,4);C(x,149,6,ink,bg);
        }
        L(335+8*j,134,402+8*j,134,dim,3);
        for(const [x,s,c] of [[274,"Fᴇ",red],[345,"Fʙ",blue],[420,"Σ F",mint]])W(x,183,s,c,18);
      }
    };
  });

  kit.field("compass-field","3 個の方位磁針から埋設線を探る",v=>{
    // East x north = up. Project the field onto the horizontal plane
    // before combining it with the northward background.
    const [amps,h0,b0]=[[18,10,-5],[-24,20,15],[15,15,-15]][v];
    const sites=[-15,0,15],X=x=>240+x*4.3,Y=y=>104+2.4*y;
    const read=(b,h,I=amps)=>sites.map(x=>atan2(20*I*h/(h*h+(x-b)**2),30)*180/PI);
    const target=read(b0,h0).map(x=>Number(x.toFixed(1)));
    return {target,
      prompt:"長い直線電流は"+(amps>0?"北向きに":"南向きに")+" "+abs(amps)+" A。地磁気は北向きに 30 μT です。西から東に 15 cm 間隔で置いた水平な方位磁針の東への偏角は順に "+target.join("°、")+"° です。各誤差 0.2° 以内で断面図に電線を置きます。横方向は中央が 0 です。",
      gesture:"金の杭で導線の真上を予想。両側の青い杭を広げ、中央からの距離を深さに合わせます。通電して赤い針を白い目印と比べ、青い杭での東西方向の磁場を調べよう。",
      hint:"磁場の水平成分だけを使います。水平距離 d と深さ h を cm で表すと、水平成分の大きさは 20|I|h/(h² + d²) μT です。東への偏角の正接は東向き成分を北向き成分で割った値です。",
      why:"水平な方位磁針では鉛直成分が分かりません。偏角が最大の地点は電線の真上に近い場所です。真上の 1 点だけで電流の減少と深さの増加を区別できますか。",
      axes:[
        {label:"東向き距離（cm）",choices:seq(9,-20,5),rail:true,start:4},
        {label:"埋設深さ（cm）",choices:seq(6,5,5),start:4}
      ],
      action:"埋設線を調べる",
      motion:{ms:2900,labels:["地磁気だけ","電流が半分まで上昇","3 方位を照合"]},
      aim(x,y,q,g){
        const [b,h]=g.values;
        if(hypot(g.x-X(b),g.y-103)<22)return [0,clamp((x-X(-20))/21.5,8)];
        if(g.y>116&&g.y<=188&&abs(abs(g.x-X(b))-4.3*h)<23)
          return [1,clamp(abs(x-X(b))/21.5-1,5)];
        return null;
      },
      judge([b,h]){
        const values=read(b,h),ok=values.every((a,j)=>abs(a-target[j])<=.2);
        return [ok,values.map(x=>x.toFixed(1)+"°").join(" · ")+"。"+(ok?"三つの偏角が一致しました。":b!==b0?"両側の偏角の大きさから左右の位置を判断してください。":"横位置が一致しました。深さを確認してください。")];
      },
      draw({C,R,L,W,A,P,steel,dim,bg,ink,red,blue,gold,mint},[b,h],tested,t=1){
        R(12,104,456,85,"#16283c",steel,3);
        L(15,104,465,104,steel,2);
        for(const x of seq(9,-20,5))L(X(x),99,X(x),109,dim,1.5);
        const x=X(b),y=Y(h);
        for(const j of [-1,1]){
          const u=X(b+j*h);
          L(u,106,u,187,blue,1.6,true);
          R(u-7,128,14,23,blue,bg,3);
          L(u-3,140,u+3,140,bg,2);
        }
        if(tested&&t>0){
          const level=330*t/h;
          const z=d=>186-level/(1+((d-b)/h)**2);
          P(seq(101,-50).map(d=>[X(d),z(d)]),mint,2);
          L(X(b-h),z(b+h),X(b+h),z(b+h),mint,1.7,true);
          for(const j of [-1,1])C(X(b+h*j),z(b+h),3,mint);
        }
        const angles=read(b,h,tested?amps*t:0);
        sites.forEach((d,i)=>{
          const z=turn(angles[i]),x=X(d);
          C(x,35,23,bg,dim);
          L(x,12,x,58,steel,1,true);
          const a=turn(target[i]);
          L(x+22*sin(a),35-22*cos(a),x+28*sin(a),35-28*cos(a),ink,3);
          for(const k of [1,-1])A(x,35,x+k*19*sin(z),35-k*19*cos(z),k>0?red:blue,3);
          C(x,35,3,ink);
          W(x,72,tested?angles[i].toFixed(1)+"°":target[i]+"°",tested?mint:dim,17);
        });
        W(39,34,"N ↑",dim,17);W(437,34,"E →",dim,17);
        R(x-10,91,20,16,gold,bg,3);
        L(x,106,x,y,gold,1.8);
        C(x,y,11,gold,bg);C(x,y,8,bg);
        if(amps<0)C(x,y,4,ink);
        else for(const d of [-1,1])L(x-5,y+5*d,x+5,y-5*d,ink,2);
        W(40,71,h+" cm",blue,16);W(439,71,b+" cm",gold,16);
      }
    };
  });

  kit.field("mutual-induction","巻き方でモーターの雑音を消す",v=>{
    const [a,b,signal]=[[2,1,2],[1,2,15],[1,-1,16]][v];
    const turns=seq(6,1),millivolts=(m,n,s)=>[a*m+b*n*s,3*m+n*s];
    const transfer=(m,n)=>turns.filter(k=>m+n-k>=1&&m+n-k<=6).map(k=>[k,m+n-k]);
    return {transfer,
      prompt:"検出コイル 2 組を直列につなぎます。モーターによる A、B の 1 巻きの誘導起電力は順に "+a+"、"+b+" mV、検出パルスでは 3、1 mV。別々に測り、巻数と B の配線でモーターの信号をゼロ、パルスを +"+signal+" mV にします。負荷は無視します。",
      gesture:"コイルの端で巻き数を変えます。中央の白い玉で合計を保ったまま、一方から他方へ移せます。Bの接続を替え、二つの波形の重なりを見ましょう。",
      hint:"モーターの信号が同じ大きさで逆向きになるようにします。巻数を同じ倍率で増やすと検出パルスはどう変わりますか。",
      why:"逆につなぐと同じ比率の信号を打ち消せます。モーターと検出パルスで両コイルの 1 巻きの電圧比が等しいときも、分離できますか。",
      axes:["A","B"].map(s=>({label:s+" · "+"巻数",choices:turns,start:2})).concat(
        {label:"B の配線",choices:[[1,"元の配線"],[-1,"逆接続"]]}),
      action:"パルスを測る",
      motion:{ms:3300,labels:["静止時の基線","モーターの信号","検出パルス"]},
      aim(x,y,[m,n,s],g){
        if(g.x>=238&&g.x<=333&&g.y>=97)return g.first?[2,s===1?1:0]:null;
        const [i,j]=g.values;
        if(g.x>230||g.x<32)return null;
        if(abs(g.y-100)<16){
          const rows=transfer(i,j),k=clamp((i-rows[0][0])+(x-g.x)/26,rows.length-1);
          return [[0,rows[k][0]-1],[1,rows[k][1]-1]];
        }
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
        const track=transfer(m,n);
        for(const [j] of track)C(46+26*j,100,3,dim);
        if(track.length>1)L(46+26*track[0][0],100,46+26*track.at(-1)[0],100,dim,2);
        C(46+26*m,100,8,ink,bg);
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
          const y=i?147:83,f=tested?max(0,min(1,2*t-i)):0;
          W(407,y-36,(i?"Ⅱ ":"Ⅰ ")+(f>0?out[i]:"—")+" mV",f?ink:dim,17);
          L(354,y,460,y,steel,1.5,true);
          if(f){
            const plot=(v,c,w)=>P(seq(51).map(j=>[354+106*j*f/50,y-v*.85*(j*f>10&&j*f<40?1:0)]),c,w);
            plot((i?3:a)*m,gold,1.5);plot((i?1:b)*n*s,mint,1.5);
            plot(out[i],ink,3);
          }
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
      const p=d===180?abs(e-w):hypot(e+w*cos(turn(d)),w*sin(turn(d)));
      return [sqrt(max(0,(e+w)**2-p*p)),p];
    };
    const point=(w,d)=>[116+11*w*cos(turn(d)),132-11*w*sin(turn(d))];
    return {
      prompt:"光子 A は右向きでエネルギーは "+e+" eV。もう一つの光子のエネルギーと向きを選び、系全体で Mc² = "+rest+" eV、全運動量の大きさと c の積を "+pc+" eV にします。誤差は各 0.01 eV 以内です。光子間の相互作用はありません。",
      gesture:"右のエネルギー尺の金色の端でBのエネルギーを決め、左の半円で向きを変えます。合成したときに、尺がどんな直角三角形の斜辺になるかを見よう。",
      hint:"1 個の光子は pc がエネルギーと等しくなります。まず E² = (pc)² + (Mc²)² から全エネルギー E を求め、運動量ベクトルの和から角度を求めます。",
      why:"各光子の静止質量はゼロです。向きの違う運動量は部分的に打ち消し合うため、系の質量はゼロより大きくなり得ます。系の質量もゼロになるのはどんな配置ですか。",
      axes:[
        {label:"B（eV）",choices:energies,start:1},
        {label:"なす角（°）",choices:angles,start:2,rail:true}
      ],
      action:"四元運動量を合成",
      motion:{ms:3300,labels:["二つの光子","空間運動量の合成","系の質量を求める"]},
      aim(x,y,q,g){
        if(g.x>=243&&g.y>111&&g.y<172)return [0,clamp((x-265)/12.5-e-1,5)];
        if(g.x<=218&&g.y>=28&&g.y<=149&&hypot(g.x-116,g.y-132)>15)
          return [1,clamp(atan2(max(0,132-y),x-116)*12/PI,12)];
        return null;
      },
      judge([w,d]){
        const [m,p]=measure(w,d),ok=abs(m-rest)<=.01&&abs(p-pc)<=.01;
        return [ok,"E = "+(e+w)+" eV · pc = "+fmt(p)+" eV · Mc² = "+fmt(m)+" eV。"+(ok?"エネルギーと運動量が一致しました。":abs(hypot(rest,pc)-e-w)>.01?"先に二つの光子の全エネルギーを確認してください。":p>pc?"全運動量が大きすぎます。向きをもう少し開いてください。":"ベクトルが打ち消し合いすぎています。")];
      },
      draw({P,A,L,C,W,steel,dim,gold,blue,mint,bg,ink},[w,d],tested,t=1){
        const [m,p]=measure(w,d),[x,y]=point(w,d);
        const first=tested?min(1,t*2):0,last=tested?max(0,t*2-1):0;
        P(seq(49,0,3.75).map(a=>point(7,a)),steel,2);
        for(const a of angles)L(...point(6.5,a),...point(7,a),dim,2);
        L(18,132,225,132,dim,1);
        L(116,132,...point(7,d),gold,1.7,true);
        A(116,132,...point(e,0),blue,4);A(116,132,x,y,gold,3);
        C(...point(7,d),6,gold,bg);C(116,132,4,ink);
        if(first>0){
          const dx=e*11;
          A(116+dx,132,116+dx+(x-116)*first,132+(y-132)*first,gold,2.5);
          if(first===1&&p>.001)A(116,132,x+dx,y,mint,2);
        }
        W(115,167,first===1?"pc = "+fmt(p)+" eV":w+" eV · "+d+"°",first===1?mint:gold,17);
        L(236,16,236,185,steel,2);
        const u=265+12.5*pc,h=147-12.5*rest;
        L(265,h,u,h,dim,1.6,true);L(u,h,u,147,dim,1.6,true);
        C(u,h,6,bg,dim,1.5);
        for(const a of energies)L(265+12.5*(a+e),149,265+12.5*(a+e),154,dim,2);
        const alpha=atan2(m,p)*last;
        const end=k=>[265+12.5*k*cos(alpha),147-12.5*k*sin(alpha)];
        const [a,b]=end(e+w);
        if(last>0){
          L(265,147,a,147,mint,3);
          L(a,147,a,b,ink,2,true);
        }
        L(265,147,...end(e),blue,5);
        L(...end(e),a,b,gold,5);
        C(265,147,4,ink);C(a,b,7,gold,bg);
        W(353,177,last===1?"Mc² = "+fmt(m)+" eV":"E = "+(e+w)+" eV",ink,18);
      }
    };
  });

})(window.ProbeLab);
