/* Applications after a recorded extreme (E) or an identified sample (B).
   Only the verified observation and the new conditions enter these models. */
(function(kit) {
  "use strict";
  const {axis,choice,line,handle}=kit.inquiry;
  // Match the largest touch hit radius of the 480-unit diagram. Releasing
  // a carried part far beyond the apparatus leaves the old setting intact.
  const rail=(index,points,color,reach=34)=>({...kit.inquiry.rail(index,points,color),reach});
  const pad=(i,j,points,color,reach=34)=>({...kit.inquiry.pad(i,j,points,color),reach});
  const {L,C,R,P,W,A,S,mint,gold,blue,red,violet,dim,steel,ink,bg}=kit.art.tools;
  const {abs,min,max,hypot,sqrt,round,sin,cos,PI}=Math;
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
  // Add a digit only if rounding would put the reading on the wrong
  // side of a limit. This does not change the physical calculation.
  function reading(value,goal,limit,d=2){
    const ok=within(value-goal,limit);
    let shown=n(value,d);
    while(d<8&&within(shown-goal,limit)!==ok)shown=n(value,++d);
    return shown;
  }
  const result=(ok,note)=>({ok,note});
  // One valid classroom configuration. All other settings are judged on physics,
  // never against this witness. The largest instrument has only a few thousand stops.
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
  function trolley(x,y,color=mint,w=34){
    R(x-w/2,y-17,w,11,steel,color,3);
    for(const u of [x-.28*w,x+.28*w])C(u,y-4,4,bg,color,1.8);
  }


  kit.consequence.add("uniform-accel","折り返す塗装車",c=>{
    const end=c.anchor.ys[0],turn=c.anchor.x,lo=[4,7,9][c.round],both=[14,16,19][c.round];
    const X=d=>28+15.5*d,stop=line(end,X(0),56,X(end),56);
    const fill=line(2*end,448,216,448,24);
    const run=([s,d])=>{
      const forward=min(d,end-s),back=min(end,max(0,d-forward));
      return {forward,back,rest:d-forward-back};
    };
    const axes=[scale("往路の塗り始め",end,1,i=>i,"m"),scale("塗れる長さ",2*end,8,i=>i,"m")];
    return {
      ask:text("台車は同じ道を折り返します。往路で刷毛を下ろし、塗料が切れたら終了です。@0〜@1 m は一度塗り、@1 m から折り返し点までは二度塗り。それ以外は塗らず、原点に戻るまでに塗料を使い切るよう、上のレールと右のタンクを動かします。",lo,both),
      hint:"同じ区間を二度塗れば、塗料も二度分使います。一度塗りの区間は往路でも復路でも塗れます。",
      axes,example:[lo,2*end-lo-both],grips:()=>[rail(0,stop),rail(1,fill,gold)],
      draw([s,d],t){
        const {forward,back}=run([s,d]),time=2*turn*t;
        const here=end*(1-((time-turn)/turn)**2),out=time<turn?min(forward,max(0,here-s)):forward;
        const ret=time<turn?0:min(back,end-here);
        W(83,20,text("開始 @0 m",s),mint,18);
        W(315,20,text("折返 @0 m",end),ink,18);
        track(stop,s,mint,4);L(X(s),64,X(s),127,mint,1.5,true);
        for(const [x,k] of [[lo,0],[both,1],[end,2]]){
          L(X(x),110,X(x),199,dim,1.5,true);W(X(x),219,x+" m",ink,17);
          if(!k)continue;
          const left=X(k===1?lo:both);
          L(left,181,X(x),181,blue,8);
          if(k===2)L(left,195,X(x),195,blue,8);
        }
        for(const y of [125,139])L(X(0),y,X(end),y,steel,7);
        if(out)L(X(s),125,X(s+out),125,mint,9);
        if(ret)L(X(end),139,X(end-ret),139,gold,9);
        A(4,125,23,125,mint,3);A(23,139,4,139,gold,3);
        trolley(X(here),110,ink);
        W(205,20,text("塗料 @0 m",d),gold,17);
        R(434,19,28,202,bg,dim,7);
        if(d)R(438,fill[d][1],20,4*d,gold,"none",2);
        ticks(fill,6,14,ink);L(430,fill[d][1],466,fill[d][1],ink,2);
      },
      live(a){
        const {forward,back,rest}=run(a);
        return text("往路で @0 m、復路で @1 m 塗り、残りは @2 m 分です。",forward,back,rest);
      },
      judge(a){
        const [s]=a,{forward,back,rest}=run(a);
        if(s+forward<end)return result(false,text("往路の @0 m で塗料が切れ、折り返し点まで届きません。",s+forward));
        if(rest)return result(false,text("原点で @0 m 分の塗料が余り、左端より先まで塗っています。",rest));
        const l=min(s,end-back),r=max(s,end-back);
        if(l!==lo||r!==both)return result(false,text("左端が @0 m、二度塗りの始まりが @1 m です。往路の開始位置と復路の終了位置を比べます。",l,r));
        return result(true,text("塗料を @0 m 分使いました。塗り始めと塗り終わりの位置を入れ替えても、厚さは同じです。",forward+back));
      }
    };
  });


  kit.consequence.add("freefall","真空槽の試料回収車",c=>{
    const g=c.sample,T=[3.2,4.1,3.6][c.round],V=[3,3.5,3.2][c.round];
    const H=i=>(i+4)/10,delay=j=>j/10;
    // One sweep lasts 7 seconds. Even the latest release plus the
    // longest fall in the weakest field fits before the next revolution.
    const shelf=line(37,44,165,44,17),stamp=s=>-90+s*360/7;
    const clock=arc(44,368,102,77,stamp(0),stamp(4.4));
    const onFace=(s,r)=>[368+r*cos(rad(stamp(s))),102+r*sin(rad(stamp(s)))];
    const drop=([i,j])=>{
      const fall=sqrt(2*H(i)/g);
      return {fall,arrive:delay(j)+fall,v:g*fall};
    };
    const axes=[scale("落下距離",37,5,H,"m"),scale("手を離す時刻",44,1,delay,"s")];
    const hit=({arrive,v})=>within(v-V,.2)&&within(arrive-T,.12);
    return {
      ask:text("先ほど調べた天体で球の台と時計の金色のピンを動かす。白い点がピンに来ると、球が静止状態から落ちる。青い弧は受け皿が通る @0 ± 0.12 秒を表す。皿に入るときの下向きの速さを @1 ± 0.2 m/s にする。",T,V),
      hint:"真空中では重力加速度に落下時間を掛けると下向きの速さが求まります。まず速さに合う落下距離を選び、放すまで何秒待てるか考えます。",
      axes,example:example(axes,a=>hit(drop(a))),grips:()=>[rail(0,shelf),rail(1,clock,gold)],
      draw(a,t){
        const [i,j]=a,{fall,arrive,v}=drop(a),y=shelf[i][1],now=t*arrive;
        const x=151+120*(now-T),u=max(0,now-delay(j))/fall;
        track(shelf,i,mint,5);L(46,y,131,y,mint,4);
        R(128,y-5,13,10,steel,mint,3);
        L(151,16,151,189,dim,1.5,true);C(151,y,8,"none",mint,2);
        C(151,y+(181-y)*u*u,9,mint,ink,1.5);
        L(14,211,268,211,steel,5);
        if(x>25&&x<247){
          trolley(x,211,blue,37);P([[x-14,181],[x-14,192],[x+14,192],[x+14,181]],blue,3);
        }else A(x<=25?13:232,196,x<=25?47:266,196,blue,4);
        W(141,227,text("皿の中心 @0 s",T),blue,17);
        W(214,43,H(i)+" m",mint,19);W(214,78,reading(v,V,.2)+" m/s",ink,17);
        C(368,102,64,bg,steel,4);
        // The moving pointer trips the release. The blue arc is the
        // independently observed transit of the receiving tray.
        track(clock,j,gold,5,7);
        P(arc(14,368,102,57,stamp(T-.12),stamp(T+.12)),blue,8);
        P(arc(28,368,102,64,stamp(0),stamp(min(now,delay(j)))),gold,3.5);
        if(now>delay(j))P(arc(28,368,102,64,stamp(delay(j)),stamp(now)),mint,3.5);
        L(...onFace(delay(j),54),...clock[j],gold,4);
        for(let k=0;k<7;k++)W(...onFace(k,37),k,dim,16);
        C(368,102,7,steel,ink,1.5);
        L(...onFace(now,49),...onFace(now,68),ink,4);
        C(...onFace(now,64),5,ink,bg,1.5);
        W(368,202,text("放す時刻 @0 s",delay(j)),gold,17);
        W(368,225,text("到着 @0 s",reading(arrive,T,.12,3)),ink,17);
      },
      live(a){
        const {arrive,v}=drop(a);
        return text("g＝@0 m/s²。到着 @1 s、下向きに @2 m/s です。",g,reading(arrive,T,.12,4),reading(v,V,.2,4));
      },
      judge(a){
        const {arrive,v,fall}=drop(a);
        if(!within(v-V,.2))return result(false,text("下向きに @0 m/s。早く放しても到着が早まるだけです。速さを変えるには落下距離を変えます。",reading(v,V,.2,4)));
        if(!within(arrive-T,.12))return result(false,text("速さは適切です。落下に @0 s かかり、受け皿の中心が通る時刻から @1 s ずれています。",n(fall,3),reading(abs(arrive-T),0,.12,3)));
        return result(true,text("受け止めました。落下を始めて @0 s 後に @1 m/s に達しました。放す前の待ち時間は含みません。",n(fall,3),n(v,3)));
      }
    };
  });


  kit.consequence.add("measurement-error","4 本のピンのはめ合い",c=>{
    const model=c.sample,slots=[[24,81,37,62],[73,19,87,46],[68,33,22,79]][c.round];
    const errors=[[-.4,.6,.1,-.3],[.7,-.2,.5,.2],[.2,-.5,-.2,.6]][c.round];
    const measured=slots.map((d,i)=>{
      const l=d-errors[(i+model-1)%4];
      return n([0,l+1,1.02*l,.98*l+2][model]);
    });
    const real=measured.map(l=>[0,l-1,l/1.02,(l-2)/.98][model]);
    const fit=real.map((l,i)=>l>slots[i]+1e-9?2:l<slots[i]-.3-1e-9?0:1);
    const labels=["短い","適合","長い"],names=["A","B","C","D"];
    const axes=names.map(name=>choice(text("ピン @0",name),labels,1));
    const guides=seq(3,i=>line(2,119+94*i,105,119+94*i,209));
    return {
      ask:"4 本のピンを同じ物差しで測りました。緑は測定値、青は実際の溝の長さです。単位は mm。ピンが溝より 0〜0.3 mm 短ければ適合します。各ピンを判定に合う段へ移します。",
      hint:"物差しの読みから実際の長さを求めます。目盛りの原点にずれがあれば先に引いてから、拡大や縮小の倍率を補正します。",
      axes,example:fit,grips:()=>guides.map((pts,i)=>rail(i,pts)),
      draw(a,t){
        W(35,40,"読み",mint,17);W(35,68,"溝長",blue,17);
        labels.forEach((label,j)=>{
          const y=105+52*j;
          W(35,y,label,j===1?ink:dim,17);L(72,y,458,y,steel,1,true);
        });
        guides.forEach((pts,i)=>{
          const x=pts[0][0],y=pts[a[i]][1];
          W(x,15,names[i],ink,17);W(x,40,measured[i],mint,18);W(x,68,slots[i],blue,18);
          L(x,90,x,223,steel,2);
          for(const [u,v] of pts)R(u-34,v-13,68,26,bg,v===157?blue:steel,4);
          const half=[21,30,41][a[i]];
          R(x-half,y-8,half*2,16,mint,ink,5);
          L(x-half+6,y-6,x-half+6,y+6,bg,2);
          if(t<1)C(x+half*(2*t-1),y-8,3,ink);
        });
      },
      live:a=>a.map((j,i)=>text("@0 の読み @1、溝 @2 mm、@3",names[i],measured[i],slots[i],labels[j])).join(" · "),
      judge(a){
        const i=a.findIndex((j,i)=>j!==fit[i]);
        if(i!==-1)return result(false,text("@0 の判定が合いません。溝の長さから補正後のピンの長さを引くと @1 mm。負の値なら入りません。",names[i],n(slots[i]-real[i])));
        return result(true,text("4 本とも正しく判定しました。隙間は順に @0 mm。負の値はピンが長すぎることを表します。",slots.map((x,i)=>n(x-real[i])).join(" · ")));
      }
    };
  });


  kit.consequence.add("newton2","荷下ろし場で止まる",c=>{
    const m=c.sample,[v,x,T]=[[3,5.25,2.25],[4,4.75,1.69],[5,6.75,2.35]][c.round];
    const X=s=>34+33*s,pos=i=>i/4,force=j=>j/2;
    // The trigger carries its spring and piston. Each click compresses the
    // spring toward the stop, never setting pressure by moving the trigger.
    const trigger=line(24,X(0),164,X(6),164);
    const piston=i=>seq(28,j=>[X(pos(i))+16+3*j,126-3*j]);
    const brake=([i,j])=>{
      const s=pos(i),dec=(force(j)+2)/m;
      return {s,dec,stop:s+v*v/(2*dec),time:s/v+v/dec};
    };
    const axes=[scale("制動開始位置",24,2,pos,"m"),scale("左向きの制動力",28,0,force,"N")];
    const hit=({stop,time})=>within(stop-x,.16)&&within(time-T,.08);
    return {
      ask:text("質量 @0 kg の箱が 0 m 地点から右に @1 m/s で等速運動し、引く力と 2 N の抵抗がつり合う。緑の作動ピンを切替位置に置き、筒に沿って金色のピストンを押す。ばねを縮めるほど制動力が増す。切替後は引く力だけが消える。最初の停止位置を @2 ± 0.16 m、時刻を @3 ± 0.08 s にする。",m,v,x,T),
      hint:"制動中は二つの力が左向きです。ブレーキをかけてから止まるまでの平均の速さは、等速区間の半分。手前で早く止まるなら作動を遅らせます。",
      axes,example:example(axes,a=>hit(brake(a))),grips:([i])=>[rail(0,trigger,mint,30),rail(1,piston(i),gold,30)],
      draw(a,t){
        const [i,j]=a,{s,dec,stop,time}=brake(a),u=X(s),path=piston(i),[x0,y0]=path[j];
        const elapsed=t*time,b=max(0,elapsed-s/v),where=v*elapsed-dec*b*b/2;
        const loaded=elapsed>=s/v;
        // Vertical pin and sliding carriage are fixed to the selected station.
        track(trigger,i,mint,4,7);
        R(u-13,145,26,30,bg,mint,5);
        L(u,174,u,206,loaded?gold:mint,2,true);
        L(u,145,u+16,126,steel,11);
        const top=u+111;
        for(const o of [-6,6])L(u+14+o,128+o,top+o,31+o,steel,5);
        S(x0,y0,top,31,6,5,gold);
        L(top-9,22,top+9,40,ink,5);
        ticks(path,4,10,dim);
        L(x0-7,y0-7,x0+7,y0+7,gold,7);
        L(x0-4,y0+4,u+5,137,dim,3);
        W(78,18,s+" m",mint,18);
        W(410,29,force(j)+" N",gold,21);
        W(410,64,text("減速 @0 m/s²",n(dec)),ink,16);
        W(396,104,text("停止 @0 m",reading(stop,x,.16)),gold,18);
        W(403,134,reading(time,T,.08,3)+" s",ink,18);
        L(18,207,463,207,steel,5);
        for(let k=0;k<=12;k++){L(X(k),203,X(k),213,dim,1.5);W(X(k),226,k,dim,15);}
        R(X(x-.16),202,2*.16*33,11,gold);
        L(X(x),180,X(x),218,gold,2,true);
        if(X(where)<447){
          const q=X(where);
          R(q-13,185,26,19,loaded?mint:blue,ink,3);
          L(q,188,q,202,bg,2);
          if(loaded&&t<1)A(q,180,q-30*(force(j)+2)/16,180,gold,3);
        }else A(426,193,463,193,red,3);
        W(459,225,"m",dim,17);
      },
      live(a){
        const {dec,stop,time}=brake(a);
        return text("減速度 @0 m/s²。出発から @1 s 後、@2 m で止まります。",n(dec,3),reading(time,T,.08,4),reading(stop,x,.16,3));
      },
      judge(a){
        const {stop,time}=brake(a);
        if(!within(stop-x,.16))return result(false,stop>x?"通り過ぎました。ブレーキを早くかけるか、左向きの合力を大きくします。":"荷下ろし場の手前で止まりました。制動中も、もとの抵抗力は残ります。");
        if(!within(time-T,.08))return result(false,text("場所は合っていますが、時刻は @0 s。制動前と制動中に同じ距離を進む時間は等しいですか？",reading(time,T,.08,4)));
        return result(true,text("@0 s 後に @1 m で止まりました。もとの抵抗力を残し、箱が止まった瞬間にブレーキを解除します。",reading(time,T,.08,4),reading(stop,x,.16,3)));
      }
    };
  });


  kit.consequence.add("incline-applied-force","斜面の往復駆動装置",c=>{
    const m=[2.5,3,3.5][c.round],req=[9,11,13][c.round];
    // Original zero-shear pull balances the downslope weight of 2 kg.
    const neutral=c.anchor.x*m/2,limit=neutral*cos(PI/6);
    const bias=i=>i/2,amp=j=>j+1;
    const slot=line(40,44,200,44+220*cos(PI/6),90),crank=line(16,368.8,115,445.6,115);
    const sweep=([i,j])=>{
      const low=bias(i)-amp(j),high=bias(i)+amp(j);
      return {low,high,need:max(abs(low-neutral),abs(high-neutral)),swing:amp(j)};
    };
    const axes=[scale("ロッドの平均の力",40,5,bias,"N"),scale("力の振幅",16,2,amp,"N")];
    return {
      ask:text("同じ斜面に @0 kg の箱を置きます。緑の台を斜面に沿って動かし、平均の力を調整します。金色のピンで力の振幅を決めます。斜面上向きを正とし、振幅を @1 N 以上にして、1 回転中どこでも滑らないようにします。傾きは 30°、μₛ＝0.5 です。",m,req),
      hint:"もとの箱で摩擦力が不要だったときの力を、質量の比で換算します。新しい箱の重力の斜面方向成分と、ロッドの力が最小のときと最大のときを比べます。",
      axes,example:example(axes,a=>sweep(a).swing>=req&&sweep(a).need<=limit),
      grips:()=>[rail(0,slot),rail(1,crank,gold)],
      draw(a,t){
        const [i,j]=a,{low,high}=sweep(a),ang=2*PI*t+PI/3,f=bias(i)+amp(j)*sin(ang);
        const u=cos(PI/6),r=4.8*amp(j),X=98,Y=112;
        const pt=(p,h)=>[X+p*u+h*.5,Y-p*.5+h*u];
        W(118,20,text("力 @0 N",n(f,1)),ink,18);
        P([pt(-96,19),pt(151,19)],steel,9);
        P([pt(-25,14),pt(25,14),pt(25,-14),pt(-25,-14)],blue,2,steel,true);
        C(X,Y,4,ink);A(X,Y,...pt(f*3.6,0),f<0?red:mint,4);
        track(slot,i,mint,4);W(180,184,text("平均 @0 N",bias(i)),mint,18);
        W(363,17,text("振幅 @0 N",amp(j)),gold,18);
        C(364,115,84,bg,steel,4);C(364,115,r,"none",gold,1.6);
        L(364,115,364+r*cos(ang),115+r*sin(ang),blue,5);
        const joint=364+r*cos(ang),height=115+r*sin(ang);
        L(262,30,262,200,steel,6);
        L(joint,height,262,height,blue,2);
        R(256,height-6,12,12,steel,blue,2);
        L(joint,height,joint,115,blue,1.6,true);
        C(364+r*cos(ang),115+r*sin(ang),5,blue);
        track(crank,j,gold,4,5);C(364,115,4,ink);
        W(244,221,text("力の範囲 @0〜@1 N",low,high),ink,18);
      },
      live(a){
        const {low,high}=sweep(a);
        return text("ロッドの力は @0〜@1 N。両端で静止に必要な摩擦力の大きさは @2、@3 N です。",low,high,n(abs(neutral-low)),n(abs(high-neutral)));
      },
      judge(a){
        const {low,high,need,swing}=sweep(a);
        if(need>limit)return result(false,neutral-low>high-neutral?
          text("力が最小のときに滑り落ちます。斜面上向きに @0 N の摩擦力が必要ですが、限界は @1 N です。",n(need),n(limit,3)):
          text("力が最大のときに斜面を上がります。斜面下向きに @0 N の摩擦力が必要ですが、限界は @1 N です。",n(need),n(limit,3)));
        if(swing<req)return result(false,"滑りませんが、振幅が足りません。どちら側に余裕があるか確かめて、平均の力を調整します。");
        return result(true,text("最大でも静止摩擦力は @0 N で、限界の @1 N 未満です。平均の力を @2 N に近づけるほど振幅を大きくできます。",n(need),n(limit,3),n(neutral)));
      }
    };
  });


  kit.consequence.add("conveyor-friction","横に動く送り出し口",c=>{
    const belt=c.anchor.x,drift=[1.2,-2.2,2.8][c.round],speed=i=>.4+i/5,angle=j=>3*j-72;
    const nose=arc(48,137,118,100,72,-72);
    // The drive disc and the swivelling chute share an axle, not a
    // control. A roller running without slip passes its contact speed to
    // the feed belt. Changing the exit direction leaves that speed alone.
    const roller=seq(23,i=>[137-21*speed(i)*cos(rad(24)),118-21*speed(i)*sin(rad(24))]);
    const feed=([i,j])=>{
      const u=speed(i)*cos(rad(angle(j))),v=drift+speed(i)*sin(rad(angle(j)));
      return {u,v,q:(u-belt)**2+v*v};
    };
    const axes=[scale("送り出し口に対する速さ",23,2,speed,"m/s"),axis("送り出す角度",48,24,j=>angle(j)+"°")];
    return {
      ask:text("真上から見る。ベルトは右に @0 m/s、送り口は上下に @1 m/s で移動し、上を正とする。緑のローラーの接触半径を変え、角速度 10 rad/s の円盤で送りベルトを滑らずに動かす。金色の輪で向きを決める。2 kg の箱が移って速度がそろうまでの発熱を 0.04 J 以下にする。",belt,drift),
      hint:"送り出し口の速度と、箱を送り出す相対速度をベクトルとして足します。縦も横も速度差があれば発熱するので、速さだけでは決まりません。",
      axes,example:example(axes,a=>feed(a).q<=.04),grips:()=>[rail(1,nose,gold),rail(0,roller)],
      draw(a,t){
        const [i,j]=a,{u,v}=feed(a),[x,y]=nose[j];
        // 210 px per metre. The spoke and package motion represent the
        // same 0.06 s interval. The velocity diagram has a separate scale.
        const elapsed=.06*t,phase=10*elapsed;
        R(14,9,246,222,bg,steel,12);
        C(137,118,105,bg,steel,4);
        for(let k=0;k<10;k++){
          const phi=phase+k*PI/5;
          L(137,118,137+104*cos(phi),118+104*sin(phi),steel,2);
        }
        const d=21*speed(i);
        C(137,118,d,"none",dim,1.4);
        for(let k=0;k<6;k++){
          const phi=phase+k*PI/3;
          C(137+d*cos(phi),118+d*sin(phi),2.5,mint);
        }
        A(277,118+drift*18,277,118-drift*18,blue,4);
        P(nose,steel,6);ticks(nose,6,6);L(137,118,x,y,steel,11);
        const pos=(s,h)=>[137+(x-137)*s-(y-118)*h,118+(y-118)*s+(x-137)*h];
        for(const side of [-1,1])L(...pos(.05,side*.14),...pos(.88,side*.14),dim,2);
        const a0=.18+210*elapsed*speed(i)/100;
        P([pos(a0-.1,-.1),pos(a0+.1,-.1),pos(a0+.1,.1),pos(a0-.1,.1)],ink,1.5,blue,true);
        A(137,118,137+u*20,118-(v-drift)*20,gold,4);
        track(roller,i,mint);C(137,118,5,ink);C(x,y,6,bg,gold);
        R(27,14,70,22,bg,"none",4);
        R(27,200,76,22,bg,"none",4);
        W(62,25,n(speed(i)/10)+" m",mint,17);
        W(65,211,"10 rad/s",dim,16);
        W(369,18,text("ベルト @0 m/s",belt),blue,17);
        const p=306,h=20,b=min(193+min(0,drift,v)*h,max(119,36+max(0,drift,v)*h)),X=p+h*u,Y=b-h*v;
        L(p,44,p,190,steel,2);L(p,b,455,b,steel,2);
        A(p,b,p,b-h*drift,blue,4);A(p,b-h*drift,X,Y,gold,4);
        C(p+h*belt,b,7,bg,ink,2);
        L(p+h*belt,b,X,Y,red,2,true);A(p,b,X,Y,mint,3);
        W(366,216,n(speed(i))+" m/s · "+angle(j)+"°",ink,18);
      },
      live(a){
        const {u,v,q}=feed(a);
        return text("地面に対する速度は右に @0、図の上に @1 m/s。発熱は @2 J です。",n(u,3),n(v,3),reading(q,0,.04,4));
      },
      judge(a){
        const {u,v,q}=feed(a);
        if(q>.04)return result(false,abs(v)>abs(u-belt)?
          text("ベルトに乗るとき、図の上下方向に @0 m/s の成分が残っています。送り出し口を回して横移動を打ち消します。",n(v,3)):
          text("右向きの成分が @0 m/s で、ベルトの速さと合いません。速さを調整すると上下方向の成分も変わります。",n(u,3)));
        return result(true,text("発熱はわずか @0 J。直線運動での速度差は、平面では 2 本の速度ベクトルの先端間の距離に当たります。",reading(q,0,.04,4)));
      }
    };
  });


  kit.consequence.add("torque-equilibrium","撮影台を一本の脚で支える",c=>{
    // Top view in centimetres. Only the two compact loads have weight.
    const m=c.sample,[x,y]=[[-25,12],[20,16],[-10,21]][c.round],foot=i=>4*i-60,deg=j=>4*j;
    const X=x=>149+1.64*x,Y=y=>82-1.64*y;
    const fixed=line(30,X(-60),216,X(60),216),ring=arc(45,X(0),Y(0),82,0,180);
    const load=([i,j])=>{
      const u=50*cos(rad(deg(j))),v=-50*sin(rad(deg(j)));
      const dx=(m*x+2*u)/(m+2)-foot(i),dy=(m*y+2*v)/(m+2);
      return {u,v,dx,dy};
    };
    const axes=[scale("脚の中心の横座標",30,0,foot,"cm"),axis("おもりの時計回りの角度",45,0,i=>deg(i)+"°")];
    const holds=({dx,dy})=>within(dx,2.5)&&within(dy,2.5);
    return {
      ask:text("軽い台を上から見ます。右と図の上が正で、単位は cm。(@1, @2) に @0 kg のおもりが固定されています。半径 50 の半円レール上の 2 kg のおもりと、下の脚を動かして、全体の重心を一辺 5 の正方形の支持面内に収めます。",m,x,y),
      hint:"角度は右向きから時計回りに測ります。脚は左右にしか動きません。まずおもりで前後のモーメントをつり合わせ、白い重心が脚のどちら側に来るか確認します。",
      axes,example:example(axes,a=>holds(load(a))),grips:()=>[rail(1,ring,gold),rail(0,fixed,mint)],
      draw(a,t){
        const [i,j]=a,{u,v,dx,dy}=load(a),sx=X(foot(i)),cx=X(foot(i)+dx),cy=Y(dy);
        R(23,13,252,165,bg,steel,12);
        for(let k=-60;k<=60;k+=20)L(X(k),21,X(k),171,steel,1,true);
        L(X(-65),Y(0),X(65),Y(0),dim,1.6);L(149,21,149,171,dim,1.6);
        L(sx,Y(0),sx,214,mint,1.6,true);track(fixed,i,mint,5,7);
        R(sx-4.1,Y(2.5),8.2,8.2,mint,"none",0);
        L(X(x),Y(y),X(u),Y(v),dim,2,true);track(ring,j,gold,5,5);
        R(X(x)-12,Y(y)-9,24,18,blue,ink,3);C(X(x),Y(y),3,bg);
        C(X(u),Y(v),12,gold);C(X(u),Y(v),5,bg,gold);
        if(t<1)C(X(x)+(cx-X(x))*t,Y(y)+(cy-Y(y))*t,4,ink);
        C(cx,cy,6,"none",ink,2);L(cx-10,cy,cx+10,cy,ink,1.6);L(cx,cy-10,cx,cy+10,ink,1.6);
        W(375,32,text("固定 @0 kg",m),blue,18);
        W(375,64,"2 kg · "+deg(j)+"°",gold,18);
        W(375,99,"("+n(u,1)+", "+n(v,1)+")",gold,17);
        W(375,160,text("脚 @0 cm",foot(i)),mint,18);
        W(375,205,text("一辺 @0 cm",5),ink,17);
      },
      live(a){
        const {u,v,dx,dy}=load(a);
        return text("動かせるおもりは (@0, @1) cm。脚の中心から見た重心は右に @2、図の上に @3 cm です。",n(u,2),n(v,2),n(dx,3),n(dy,3));
      },
      judge(a){
        const {dx,dy}=load(a);
        if(!within(dy,2.5))return result(false,text("図の上下方向に重心が脚から @0 cm ずれています。脚を横に動かしてもこのモーメントは消えません。",n(abs(dy),3)));
        if(!within(dx,2.5))return result(false,text("前後方向は支えられました。左右のずれは @0 cm。脚を白い十字に近づけます。",n(abs(dx),3)));
        return result(true,"重力の作用線が支持面を通ります。左右だけでなく、他の辺を軸にしても台は倒れません。");
      }
    };
  });


  kit.consequence.add("hookes-law","発射台の耐荷重",c=>{
    const k=c.sample,goal=[1.8,1.95,2.1][c.round],limit=[23.5,27,30][c.round];
    const span=i=>(i+2)/2,stop=line(36,302,216,122,216);
    const groups=[1,2,4],switches=[55,95,158],labels=["外す","接続"];
    // A 48-unit coupling plate catches neither, either or both of two
    // spring eyes 40 units apart. The four-spring bank has its own latch.
    const plate=[28,55,75,95].map(y=>[26,y,...switches.slice(0,2).map(row=>Number(abs(row-y)<=24))]);
    const axes=[...groups.map(n=>choice(text("ばね @0 本の組",n),labels)),scale("圧縮量",36,7,span,"cm")];
    const launch=a=>{
      const count=a[0]+2*a[1]+4*a[2],x=span(a[3])/100;
      return {count,f:k*count*x,v:sqrt(k*count)*x};
    };
    return {
      ask:text("測ったばね定数 @2 N/m のばねを並列につなぐ。左上の金具を動かし、触れた組をつなぐ。4 本組は下の留め具を押して切り替える。台を左に押し、質量 1 kg の物体を発射する。離れる速さを @0 ± 0.07 m/s、最初の合力を @1 N 以下にする。損失はない。",goal,limit,k),
      hint:"同じ圧縮量なら、ばねを 1 本増やすたびに力とエネルギーが 1 本分増えます。力が大きすぎるなら、少ない本数を深く縮めてエネルギーを保てますか？",
      axes,example:example(axes,a=>within(launch(a).v-goal,.07)&&launch(a).f<=limit+1e-9),
      grips:()=>[pad(0,1,plate,gold),handle([2],26,switches[2],b=>{b[2]=1-b[2];return b;},gold,{tap:true}),rail(3,stop)],
      draw(a,t){
        const {count,f,v}=launch(a),x=stop[a[3]][0];
        // Preview the stored compression again at rest. Release over a quarter cycle in replay.
        const u=t===1||!count?x:312-(312-x)*cos(PI*t/2);
        L(312,12,312,201,dim,2,true);
        const y0=plate.find(([, ,one,two])=>one===a[0]&&two===a[1])[1];
        L(26,7,26,118,steel,6);
        R(17,y0-24,18,48,steel,gold,4);
        for(const z of [-20,20])L(20,y0+z,32,y0+z,gold,2.4);
        switches.forEach((y,i)=>{
          const on=a[i],qty=groups[i],col=on?gold:dim;
          W(53,y,"×"+qty,col,16);L(78,y-qty*8,78,y+qty*8,col,4);
          if(i<2){
            P([[38,y],[38,y-16],[69,y-16],[78,y-7]],col,2);
            C(38,y,4,on?gold:bg,col,1.5);
          }else{
            C(26,y,8,on?gold:bg,col,2);
            L(27,y-12,27,y-18,col,3);L(27,y-18,61,y-18,col,3);
            L(61,y-18,on?77:72,on?y-9:y-23,col,3);
          }
          for(let j=0;j<qty;j++){
            const h=y+15*(j-(qty-1)/2);
            if(on){
              S(79,h,u-5,h,7,5,gold);C(u-6,h,3,col);
            }else{
              // Open hooks are parked to the side, outside the load path.
              L(79,h,92,h,dim,2);
              P(arc(9,96,h,4,180,-82),dim,2);
            }
          }
        });
        R(u-5,14,10,181,steel,mint,3);R(u+6,83,29,42,blue,ink,4);
        L(x,201,x,216,mint,3);track(stop,a[3],mint,4);
        W(407,30,text("並列 @0 本",count),gold,17);
        W(407,74,span(a[3])+" cm",mint,19);
        W(407,119,n(f)+" N",f>limit+1e-9?red:ink,20);
        W(407,163,reading(v,goal,.07,3)+" m/s",ink,17);
        W(407,207,k+" N/m",blue,17);
      },
      live(a){
        const {count,f,v}=launch(a);
        return text("並列 @0 本、合成ばね定数 @1 N/m。最大の力は @2 N、離れるときの理想の速さは @3 m/s です。",count,k*count,n(f),reading(v,goal,.07,4));
      },
      judge(a){
        const {count,f,v}=launch(a);
        if(!count)return result(false,"押し板にまだばねがつながっていません。どの組を使うか考えます。");
        if(f>limit+1e-9)return result(false,text("放す前に @0 N かかり、台の許容値を超えています。ばねの本数か圧縮量を減らします。",n(f)));
        if(!within(v-goal,.07))return result(false,text("蓄えたエネルギーは @0 J。離れるときにはすべて物体の運動エネルギーになります。",n(v*v/2,4)));
        return result(true,text("力が @0 N からゼロまで減り、ばねが @1 J の仕事をしました。耐荷重と速さの両方の条件を満たしました。",n(f),n(v*v/2,4)));
      }
    };
  });


  kit.consequence.add("rolling-motion","摩擦に頼らず転がすには",c=>{
    const beta=c.sample,goal=[1.6,2.3,3.2][c.round];
    const level=i=>(i-20)/20,F=j=>(4+j)/10,Y=i=>113-82*level(i);
    const guide=line(40,125,Y(0),125,Y(40)),shaft=i=>line(36,240,Y(i),452,Y(i));
    // Force at height h relative to the centre. Rightward is positive.
    const roll=([i,j])=>{
      const a=F(j)*(1+level(i))/(1+beta);
      return {a,f:a-F(j)};
    };
    const axes=[axis("中心から力の作用線までの高さ",40,7,i=>n(level(i))+" R"),scale("水平方向に押す力",36,4,F,"N")];
    return {
      ask:text("同じ形の 1 kg の物体を水平面に置きます。β＝@1。緑の輪を上下して作用線を選び、金色の輪を右に引きます。静止から動き始めるとき、中心の右向き加速度を @0 ± 0.08 m/s²、滑らずに転がるのに必要な静止摩擦力を 0.09 N 以下にします。",goal,beta),
      hint:"床からの摩擦力がゼロなら、押す力だけで並進と回転の両方を生み出す必要があります。作用線の高さを半径で割り、特定した β と比べます。",
      axes,example:example(axes,a=>within(roll(a).a-goal,.08)&&within(roll(a).f,.09)),
      grips:([i])=>[rail(0,guide),rail(1,shaft(i),gold)],
      draw(a,t){
        const [i,j]=a,{f}=roll(a),y=Y(i),end=shaft(i)[j][0];
        C(125,113,82,bg,blue,5);
        if(beta===1)C(125,113,75,"none",blue,3);
        else if(beta===.5)C(125,113,75,steel);
        else{C(125,113,75,steel);P(seq(32,k=>[125+30*sin(PI*k/16),113+75*cos(PI*k/16)]),dim,2);}
        L(26,198,229,198,dim,3);L(30,113,220,113,dim,1.5,true);
        track(guide,i,mint,5,5);C(125,113,4,ink);
        L(125,y,237,y,mint,2);track(shaft(i),j,gold,5);
        A(218,y,end-11,y,gold,4);
        if(t<1)C(125+(end-125)*t,y,4,ink);
        W(61,15,"β = "+beta,blue,18);
        W(353,13,text("押す力 @0 N",F(j)),gold,17);
        if(abs(f)>.00001)A(125+20*Math.sign(f),207,125+75*Math.sign(f),207,violet,3);
        W(125,224,n(level(i))+" R",mint,17);
        W(353,224,text("摩擦 @0 N",n(f,3)),violet,17);
      },
      live(a){
        const {a:acc,f}=roll(a);
        return text("中心の加速度は @0 m/s²、必要な静止摩擦力は @1 N です。右向きが正で、作用線の高さは中心から上向きに測ります。",n(acc,4),n(f,4));
      },
      judge(a){
        const {a:acc,f}=roll(a);
        if(!within(f,.09))return result(false,f<0?"押す力による回転が足りず、床が接点を左に引く必要があります。作用線を上げてみます。":"接点が左に滑りそうになり、床が右に押す必要があります。作用線を下げてみます。");
        if(!within(acc-goal,.08))return result(false,text("必要な摩擦力は十分小さくなりました。中心の加速度は @0 m/s²。水平の合力を確認します。",n(acc,4)));
        return result(true,text("必要な摩擦力はわずか @0 N。作用線が中心より @1 R 高ければ、押す力だけで並進と回転が合います。",n(abs(f),4),beta));
      }
    };
  });


  kit.consequence.add("incline-friction-coefficient","重心が偏った板を挟む",c=>{
    const mu=c.sample,[w,x]=[[7.84,-4],[9.8,6],[11.76,-5]][c.round];
    const height=i=>i/2-10,force=j=>j+4;
    const jaw=line(40,228,202,228,38),gauge=arc(86,366,114,88,133,407);
    // Take moments about the middle of the left contact's horizontal line.
    // Raising the right jaw adds a counter-clockwise couple N h.
    const pinch=([i,j])=>{
      const N=force(j),delta=(w*x-N*height(i))/20;
      return {left:w/2-delta,right:w/2+delta,cap:mu*N,need:w/2+abs(delta)};
    };
    const safe=a=>{const {cap,need}=pinch(a);return need<=cap+1e-9;};
    // For each pressure the nearest notch to W x / N minimises the larger load.
    const best=j=>min(40,max(0,20+round(2*w*x/force(j))));
    const least=seq(86,j=>j).find(j=>safe([best(j),j]));
    const axes=[scale("右の爪の高さと左の爪の差",40,20,height,"cm"),scale("片側の力",86,0,force,"N")];
    return {
      ask:text("μₛ＝@2 の爪で幅 20 cm、重さ @0 N の直立した板を左右から水平に挟みます。重心のずれは右を正として @1 cm。右の爪を上下し、ダイヤルで左右同じ力を設定します。全ての高さの中で、板を保てる最小の整数値を N で求めます。",w,x,mu),
      hint:"両側の摩擦力の和で板の重さを支えます。左の爪を支点にとると、右の爪を上げると右に偏った荷重に対抗できます。まず左右の負担を近づけます。",
      axes,example:[best(least),least],grips:()=>[rail(0,jaw),rail(1,gauge,gold)],
      draw(a,t){
        const [i,j]=a,{left,right,cap}=pinch(a),y=jaw[i][1],cx=130+8.2*x;
        R(48,24,164,192,bg,blue,6);L(48,120,212,120,dim,1,true);
        L(130,29,130,211,dim,1,true);
        L(48,62,cx,62,blue,2);C(cx,62,6,gold,ink);
        A(cx,62,cx,62+w*6,gold,4);
        R(15,107,33,26,steel,dim,4);
        R(212,y-13,34,26,steel,mint,4);track(jaw,i,mint,4);
        A(15,120,48,120,gold,4);A(247,y,212,y,gold,4);
        for(const [p,q,f] of [[48,120,left],[212,y,right]]){
          // Small glyphs indicate direction, the live readout gives signed forces.
          if(abs(f)>1e-9)A(p,q,p,q-Math.sign(f)*(13+10*t),violet,4);
        }
        // The screw handwheel turns against its threaded shaft. The
        // signed bars compare both contacts with the same friction cap.
        const angle=rad(133+274*j/86);
        L(249,y,274,y,dim,5);
        P([[274,y],[274,114],[284,114]],steel,5);
        P(gauge,steel,6);ticks(gauge,5,8);
        C(366,114,73,bg,steel,5);
        for(let r=0;r<4;r++){
          const u=angle+r*PI/2;
          L(366+53*cos(u),114+53*sin(u),366+74*cos(u),114+74*sin(u),dim,4);
        }
        L(366+68*cos(angle),114+68*sin(angle),...gauge[j],gold,4);
        const unit=38/max(cap,abs(left),abs(right));
        for(const [a,f] of [[345,left],[387,right]]){
          L(a,70,a,146,steel,9);
          for(const side of [-1,1])L(a-10,108+side*unit*cap,a+10,108+side*unit*cap,ink,1.8);
          L(a,108,a,108-unit*f,abs(f)>cap+1e-9?red:violet,6);
          C(a,108-unit*f,4,ink);
          L(a-9,108,a+9,108,dim,1.6);
        }
        W(366,57,"μₛN",ink,15);
        W(365,164,force(j)+" N",gold,18);
        W(366,218,"μₛ = "+mu,blue,18);
        R(78,178,104,26,bg,"none",2);
        W(130,191,height(i)+" cm",mint,18);
      },
      live(a){
        const {left,right,cap}=pinch(a);
        return text("必要な摩擦力は左 @0 N、右 @1 N。上を正とし、片側の限界は @2 N です。",reading(left,0,cap,3),reading(right,0,cap,3),n(cap,3));
      },
      judge(a){
        const {left,right,cap}=pinch(a);
        if(2*cap<w-1e-9)return result(false,text("左右合わせても @0 N までしか支えられず、高さを変えるだけでは足りません。",n(2*cap,3)));
        if(!safe(a))return result(false,left>right?"左の負担が大きすぎて板が回りそうです。右の爪を下げてみます。":"右の負担が大きすぎて板が回りそうです。右の爪を上げてみます。");
        if(a[1]!==least)return result(false,"板を挟めました。左右の摩擦力を比べて右の爪の高さを調整すれば、もっと弱い力で支えられます。");
        return result(true,text("片側 @0 N で支えられます。左右の爪をずらすと偶力が生じ、摩擦力の配分が変わります。",force(least)));
      }
    };
  });


  kit.consequence.add("collision2d","同時に光る二つのゲート",c=>{
    const b=c.anchor.x,r=sqrt(1-b*b),white=5*b,other=5*r,T=[1,2,3][c.round];
    const distance=i=>2.5+i*.5,trim=j=>2*j-30;
    const w=d=>[25+12*b*d,120-12*r*d],redBall=d=>[25+12*r*d,120+12*b*d];
    const slide=seq(18,i=>w(distance(i))),zoom=seq(30,j=>[334+3.6*r*trim(j),115+3.6*b*trim(j)]);
    const times=([i,j])=>{
      const first=distance(i)/white,second=(distance(i)+trim(j)/100)/other;
      return {first,second,dt:second-first};
    };
    const axes=[scale("両ゲートの基準距離",18,4,distance,"m"),scale("赤球のゲートの微調整",30,15,trim,"cm")];
    const sync=({first,second,dt})=>within(first-T,.02)&&within(second-T,.02)&&within(dt,.01);
    return {
      ask:text("白球の初速は 5 m/s、ずれの比は @0。衝突後の進路にゲートを置きます。白球のゲートを引くと両方が同じ距離だけ動きます。右の拡大図で赤球のゲートを微調整します。正の値で距離が延びます。両球の通過時刻を @1 ± 0.02 s、時間差を 0.01 s 以下にします。",b,T),
      hint:"両球の速さは近くても、同じとは限りません。同じ質量の球が斜めに弾性衝突すると、白球の速さは初めの速さにずれの比を掛けた値です。もう一方は運動エネルギーの保存から求めます。",
      axes,example:example(axes,a=>sync(times(a))),grips:()=>[rail(0,slide,ink),rail(1,zoom,red)],
      draw(a,t){
        const [i,j]=a,d=distance(i),D=d+trim(j)/100,{first,second}=times(a);
        const travel=t*max(first,second);
        A(3,120,26,120,blue,4);C(25,120,6,bg,blue);
        L(...w(0),...w(11.5),dim,2);L(...redBall(0),...redBall(11.8),dim,2);
        ticks(slide,4,5);
        const [x,y]=w(d),[u,v]=redBall(D);
        L(x-12*r,y-12*b,x+12*r,y+12*b,ink,4);
        L(u-12*b,v+12*r,u+12*b,v-12*r,red,4);
        C(...w(min(d,white*travel)),7,ink);
        C(...redBall(min(D,other*travel)),7,red);
        W(181,45,d+" m",ink,18);W(181,73,n(first,4)+" s",ink,17);
        W(181,160,n(D)+" m",red,18);W(181,188,n(second,4)+" s",red,17);
        L(233,19,233,220,steel,2);
        track(zoom,j,red,5,8);
        L(334-13*b,115+13*r,334+13*b,115-13*r,ink,2);W(357,92,"0",ink,16);
        const [p,q]=zoom[j];L(p-17*b,q+17*r,p+17*b,q-17*r,red,4);
        W(397,24,text("赤球 @0 cm",trim(j)),red,17);
        W(304,209,"Δt "+n((second-first)*1000,1)+" ms",ink,17);
      },
      live(a){
        const {first,second,dt}=times(a);
        return text("白球 @0 s、赤球 @1 s。赤球が白球より @2 ms 遅く、負なら先に通ります。",n(first,5),n(second,5),n(dt*1000,2));
      },
      judge(a){
        const {first,dt}=times(a);
        if(!within(first-T,.02))return result(false,text("白球の速さは @0 m/s、基準ゲートの通過は @1 s。まず両ゲートの距離を一緒に調整します。",n(white),n(first,5)));
        if(!sync(times(a)))return result(false,dt<0?"赤球が先です。拡大図の赤いゲートを進路に沿って遠ざけます。単位は cm です。":"赤球が遅れました。白球のゲートは合っているので、赤球の進路だけを短くします。");
        return result(true,text("速さの差はわずか @0 m/s ですが、時間が長いほど二つのゲートの距離の差は広がります。",n(other-white,5)));
      }
    };
  });


  kit.consequence.add("recoil","球を放ち、箱を受け止める",c=>{
    const m=c.sample,[w,d,D]=[[2,1,5],[1.5,1.5,4.5],[4,2,10]][c.round];
    const shot=i=>1+i/2,load=j=>(j+1)/2;
    // For this fixed pair of masses, launch speed scales with the
    // compression of an ideal spring. The scale reads ground speed.
    const piston=line(64,305,81,33,81),rack=seq(15,i=>[355+32*(i%4),49+30*Math.floor(i/4)]);
    const dock=([i,j])=>{
      const v=.5*shot(i)/m,t=D/(w+v),x=v*t;
      return {v,t,x,after:(load(j)*w-m*v)/(m+load(j))};
    };
    const axes=[scale("球の右向きの速さ（地面基準）",64,1,shot,"m/s"),scale("向かってくる箱の質量",15,0,load,"kg")];
    const hit=({x,after})=>within(x-d,.04)&&within(after,.025);
    return {
      ask:text("ばねを左に押して球の速さを決め、1 区画 0.5 kg のおもりで箱の質量を決める。静止した台が 0.5 kg の球を右に発射し、台に @0 kg が残る。発射直後、箱は左 @1 m の位置から @2 m/s で向かってくる。台が左に @3 ± 0.04 m 移動して箱を受け止め、一体になった後の速さを 0.025 m/s 以下にする。",m,D,w,d),
      hint:"球の運動量から台が反動で動く速さを求めます。近づく速さは両者の速さの和です。くっつく直前の運動量は互いに逆向きです。",
      axes,example:example(axes,a=>hit(dock(a))),grips:()=>[rail(0,piston,gold),rail(1,rack)],
      draw(a,t){
        const [i,j]=a,{v,t:meet}=dock(a),X=l=>440-404*l/D;
        W(403,17,text("箱 @0 kg",load(j)),mint,16);
        W(84,21,shot(i)+" m/s",gold,19);
        W(221,21,n(.5*shot(i))+" kg·m/s",ink,17);
        const pin=piston[i][0];
        L(11,55,11,114,steel,7);
        S(12,81,pin-4,81,9,10,gold);
        L(13,107,329,107,steel,5);
        L(pin,61,pin,105,gold,5);
        C(pin+13,81,10,ink,dim);
        L(pin,57,pin,81,ink,1.5);
        ticks(piston.map(([x])=>[x,49]),8,9);
        A(304,126,304-4.25*i,126,gold,3);
        A(34,155,140,155,mint,3);W(87,175,w+" m/s",mint,16);
        R(336,34,132,120,bg,steel,7);
        rack.forEach(([x,y],k)=>{
          R(x-12,y-12,24,24,k<=j?mint:steel,k<=j?ink:dim,4);
          if(k<j)C(x,y,4,bg);
        });
        L(10,210,469,210,steel,5);
        L(X(d),171,X(d),215,blue,3,true);C(X(d),210,4,blue);
        const left=X(D-w*meet*t),right=X(v*meet*t);
        trolley(left-13,208,mint,26);trolley(right+16,208,gold,32);
        A(431,173,469,173,ink,3);
        if(shot(i)*meet*t<30*D/404)C(X(-shot(i)*meet*t),173,5,ink);
        W(117,225,text("出会い @0 s",n(meet,3)),ink,17);
        W(352,225,text("左へ @0 m",reading(v*meet,d,.04,3)),blue,17);
      },
      live(a){
        const {v,x,after}=dock(a);
        return text("反動の速さは @0 m/s。台が左に @1 m 進んだところで箱を受けます。一体になった後は右へ @2 m/s、負なら左向きです。",n(v,3),reading(x,d,.04,4),reading(after,0,.025,4));
      },
      judge(a){
        const {x,after}=dock(a);
        if(!within(x-d,.04))return result(false,text("台が左に @0 m 進んで箱を受けました。箱の速さは一定なので、質量を変えても出会う位置は変わりません。",reading(x,d,.04,4)));
        if(!within(after,.025))return result(false,after>0?"受けた後も右に滑っています。箱の運動量のほうが大きいので、おもりを減らします。":"受けた後も左に滑っています。台の反動による運動量を、向かってくる箱で打ち消します。");
        return result(true,"運動量保存を 2 回使います。まず台の後退距離を決め、次に向かってくる箱で台を止めます。");
      }
    };
  });


  kit.consequence.add("ballistic-pendulum","振り子がゲートを通る速さ",c=>{
    const h=c.anchor.ys[0],[goal,V]=[[5,.35],[8,.55],[10,.25]][c.round];
    const length=i=>6+i,angle=j=>2+2*j;
    const bob=(length,a)=>[158+5.4*length*sin(rad(a)),17+5.4*length*cos(rad(a))];
    const cord=line(29,49,49.4,49,206),gate=seq(26,j=>bob(38,angle(j)));
    const pass=([i,j])=>{
      const L=length(i),u=rad(angle(j)),x=L*sin(u),rise=L*(1-cos(u));
      return {x,rise,v:sqrt(.196*max(0,h-rise))};
    };
    const axes=[scale("糸の長さ",29,8,length,"cm"),axis("鉛直線とゲートのなす角",26,2,j=>angle(j)+"°")];
    const valid=({x,rise,v})=>rise<=h&&within(x-goal,.4)&&within(v-V,.045);
    return {
      ask:text("粘土 @0 g のときと同じ衝突で、糸の長さとゲートの角度を変えます。振り子が初めてゲートを通る位置を右へ @1 ± 0.4 cm、速さを @2 ± 0.045 m/s にします。実測の上昇幅 @3 cm、g＝9.8 m/s² を使います。",c.anchor.x,goal,V,h),
      hint:"同じ高さまで上がるにも、糸の長さによって角度は違います。ゲート通過後に残る上昇幅が、その時点の運動エネルギーを決めます。",
      axes,example:example(axes,a=>valid(pass(a))),grips:()=>[rail(0,cord),rail(1,gate,gold)],
      draw(a,t){
        const [i,j]=a,len=length(i),end=Math.acos(1-h/len)*180/PI;
        const p=bob(len,0),q=bob(len,angle(j)),top=bob(len,end);
        track(cord,i,mint,5);L(...cord[i],...p,dim,1.5,true);
        W(65,22,len+" cm",mint,18);
        L(158,17,...p,mint,3);C(...p,7,bg,mint);
        P(seq(30,k=>bob(len,end*k/30)),blue,4);
        L(114,top[1],...top,blue,1.5,true);
        track(gate,j,gold,5);L(158,17,...gate[j],gold,2);
        C(...q,7,bg,gold);C(158,17,7,steel,ink);
        const knot=bob(len,min(end,angle(j))*t);
        L(158,17,...knot,ink,2);C(...knot,8,ink);
        const {x,rise,v}=pass(a);
        W(375,22,text("角度 @0°",angle(j)),gold,18);
        W(375,54,text("右へ @0 cm",reading(x,goal,.4)),ink,18);
        W(375,86,text("上昇 @0 cm",n(rise,3)),blue,17);
        W(404,173,rise>h?"届かない":reading(v,V,.045,3)+" m/s",rise>h?red:ink,18);
      },
      live(a){
        const {x,rise,v}=pass(a);
        return text("ゲートとの交点は右へ @0 cm、最下点から @1 cm 上です。@2",reading(x,goal,.4,3),n(rise,4),rise>h?"振り子がゲートに届きません。":text("通過時の速さは @0 m/s です。",reading(v,V,.045,4)));
      },
      judge(a){
        const {x,rise,v}=pass(a);
        if(rise>h)return result(false,text("ゲートが最高点より @0 cm 高い位置にあります。同じ角度でも、糸を長くすると上昇幅が増えます。",n(rise-h,3)));
        if(!within(x-goal,.4))return result(false,text("通過時の水平距離は @0 cm。糸の長さと角度を合わせて考えます。",reading(x,goal,.4,3)));
        if(!within(v-V,.045))return result(false,text("水平位置は合っています。残りの上昇幅 @0 cm に対応する速さは @1 m/s。糸の長さを変えてからゲートを必要な位置に戻します。",n(h-rise,3),reading(v,V,.045,4)));
        return result(true,"同じ衝突なら最大の上昇幅は同じです。糸の長さで軌道が変わるので、同じ水平位置でも速さは変わります。");
      }
    };
  });


  kit.consequence.add("water-rocket","横風の中で水を噴く向き",c=>{
    const thrust=c.sample,[wind,up]=[[3,2.2],[-5,3.2],[7,1.2]][c.round];
    const mass=i=>(4+i)/10,angle=j=>2.5*(j-22);
    const body=(j,s,r=0)=>{
      const u=rad(angle(j));
      return [136+s*sin(u)+r*cos(u),116+s*cos(u)-r*sin(u)];
    };
    const jet=seq(44,j=>body(j,98)),ballast=j=>seq(24,i=>body(j,42-i*5));
    const fire=([i,j])=>{
      const u=rad(angle(j)),m=mass(i),fx=wind-thrust*sin(u),fy=thrust*cos(u)-9.8*m;
      return {fx,fy,h:fx/m,v:fy/m};
    };
    const axes=[scale("おもりを含む全質量",24,1,mass,"kg"),axis("右向きを正とする噴流の傾き",44,22,j=>angle(j)+"°")];
    const steady=({h,v})=>within(h,.6)&&within(v-up,.6);
    return {
      ask:text("初めの推力は @0 N。風の力は右に @1 N、負なら左向きです。噴射口を回して発射方向を決め、ボトルに沿って固体のおもりを調整します。発射直後の上向き加速度を @2 ± 0.6 m/s²、水平加速度の大きさを 0.6 m/s² 以下にします。g＝9.8 m/s²。",thrust,wind,up),
      hint:"推力は噴流の逆向きです。まず推力の水平成分で風の力を打ち消します。傾けたときは、推力の一部しか上向きに働きません。",
      axes,example:example(axes,a=>steady(fire(a))),grips:([,j])=>[rail(1,jet,gold),rail(0,ballast(j))],
      draw(a,t){
        const [i,j]=a,pt=(s,r)=>body(j,s,r),{fx,fy}=fire(a);
        L(136,9,136,218,dim,1,true);
        P([[56,-15],[-80,-15],[-105,0],[-80,15],[56,15],[76,7],[76,-7]].map(z=>pt(...z)),blue,2,steel,true);
        for(const k of [-1,1])P([pt(37,15*k),pt(71,30*k),pt(67,9*k)],blue,2,bg,true);
        P([pt(74,-5),pt(85,-10),pt(85,10),pt(74,5)],gold,2,steel,true);
        P(jet,steel,5);ticks(jet,4,6);
        L(...pt(86,0),...pt(98+7*t,0),gold,4);C(...pt(98,0),6,bg,gold);
        L(...pt(42),...ballast(j)[i],mint,16);track(ballast(j),i,mint,5,6);
        W(361,25,mass(i)+" kg · "+angle(j)+"°",ink,19);
        W(361,48,text("風力 @0 N",wind),blue,17);
        // Split the two component sums. At a good setting opposing thrust
        // and gravity would almost completely cover each other on one line.
        const hz=100/(abs(wind)+.82*thrust);
        const x=352,q=x+hz*wind,r=x+hz*fx,y=167,h=2.05;
        W(237,81,"x",ink,16);W(237,167,"y",ink,16);
        L(245,81,458,81,steel,1.5);L(x,63,x,102,dim,1.5,true);
        A(x,65,q,65,blue,3.5);L(q,65,q,81,dim,1,true);
        A(q,81,r,81,gold,3.5);L(r,81,r,97,dim,1,true);
        A(x,97,r,97,mint,3.5);C(r,97,2.8,mint);
        const top=y-h*thrust*cos(rad(angle(j))),stop=y-h*fy;
        L(263,y,441,y,steel,2);A(282,y,282,top,gold,4);
        L(282,top,356,top,dim,1.5,true);A(356,top,356,stop,red,4);
        L(356,stop,430,stop,dim,1.5,true);A(430,y,430,stop,mint,4);C(430,stop,3,mint);
        W(357,224,text("上向き @0 N",n(fy)),mint,17);
      },
      live(a){
        const {h,v}=fire(a);
        return text("支えを外したときの加速度は右に @0、上に @1 m/s²。金は推力、赤は重力、緑は合力です。",n(h,4),n(v,4));
      },
      judge(a){
        const {h,v}=fire(a);
        if(v<=0)return result(false,"上向き成分だけでは全体の重さを支えられません。おもりを軽くするか、ボトルを鉛直に近づけます。");
        if(!within(h,.6))return result(false,h>0?"まだ右に偏っています。噴流をもう少し右に向けると、左向きの推力が大きくなります。":"まだ左に偏っています。噴流をもう少し左に向けると、右向きの推力が大きくなります。");
        if(!within(v-up,.6))return result(false,text("横のずれは小さくなりましたが、上向き加速度は @0 m/s²。おもりは重力と慣性の両方を変えます。",n(v,4)));
        return result(true,"推力の一部が横風を打ち消します。上向きの成分と全質量の組み合わせで、適切な初期加速度が得られました。");
      }
    };
  });


  kit.consequence.add("work-energy","同じ地点に着地する二つの跳び方",c=>{
    // At the recorded maximum, transfer to a smooth track. The new ramp
    // stores mgh and leaves the rest for horizontal motion at the lip.
    const energy=c.anchor.ys[0],D=[1.2,1.6,1.93][c.round],H=i=>(i+2)/20;
    const y=h=>211-98*h,X=x=>128+98*x;
    const supports=[42,438].map(x=>line(36,x,y(.1),x,y(1.9)));
    const flight=i=>{
      const h=H(i),u=sqrt(2*(energy-15*h)/1.5),time=sqrt(h/5);
      return {h,u,time,d:u*time};
    };
    const axes=[scale("A の出口の高さ",36,9,H,"m"),scale("B の出口の高さ",36,17,H,"m")];
    const lands=a=>abs(H(a[0])-H(a[1]))>=.4-1e-9&&a.every(i=>within(flight(i).d-D,.05));
    return {
      ask:text("2 回とも運動エネルギーが最大の @0 m 地点で滑らかなジャンプ台に移り、引く力と抵抗力を取り除きます。1.5 kg の台車が別々の高さから水平に飛び、元の地面に着地します。左右の台の出口に 0.4 m 以上の高低差をつけ、両方の水平到達距離を @1 ± 0.05 m にします。g＝10 m/s²。",c.anchor.x,D),
      hint:"出口を高くすると滞空時間が延びますが、運動エネルギーが減ります。初めのエネルギーを速さと高さに配分して、長い飛行と短い飛行を試します。",
      axes,example:example(axes,lands),grips:()=>[rail(0,supports[0]),rail(1,supports[1],gold)],
      draw(a,t){
        const jumps=a.map(flight),duration=max(...jumps.map(q=>q.time));
        L(73,211,409,211,steel,5);L(X(0),36,X(0),211,dim,1.5,true);
        R(X(D-.05),202,9.8,14,blue,ink,2);W(X(D),228,D+" m",blue,16);
        jumps.forEach(({h,u,time,d},k)=>{
          const col=k?gold:mint,b=y(h);
          track(supports[k],a[k],col,4);
          L(supports[k][0][0],b,X(0),b,col,1.5,true);
          L(80,b,X(0),b,col,5);trolley(105,b-1,col,26);
          const path=dt=>[X(u*dt),y(h-5*dt*dt)];
          P(seq(24,j=>path(j*time/24)),col,2.7);
          C(...path(min(time,t*duration)),k?5:7,k?gold:"none",col,2.5);
          W(k?347:195,15,k?text("B @0 m",h):text("A @0 m",h),col,17);
          C(X(d),211,k?3:5,col);
        });
      },
      live:a=>text("A は滞空 @0 s、飛距離 @1 m。B は滞空 @2 s、飛距離 @3 m。",...a.flatMap(i=>[n(flight(i).time,3),n(flight(i).d,3)])),
      judge(a){
        const jumps=a.map(flight);
        if(abs(jumps[0].h-jumps[1].h)<.4-1e-9)return result(false,"高さが近すぎます。一方には水平の速さを残し、もう一方は長く飛べるようにします。");
        const bad=jumps.find(q=>!within(q.d-D,.05));
        if(bad)return result(false,text("高さ @0 m で残る運動エネルギーは @1 J、水平の速さは @2 m/s。高くしても遠くまで飛ぶとは限りません。",bad.h,n(energy-15*bad.h),n(bad.u,3)));
        return result(true,text("初めの @0 J の一部が位置エネルギーに変わりました。水平の速さと滞空時間は違っても、その積はほぼ等しくなります。",energy));
      }
    };
  });


  kit.consequence.add("conservative","二つの山道が出会う補給所",c=>{
    const f=c.sample,[x,h]=[[1.6,1.5],[4.2,2.6],[3.4,1.3]][c.round];
    const X=i=>(i+3)/5,H=j=>(j+5)/10,U=x=>52+58*x,V=h=>210-58*h;
    // Both pulleys move with the overhead carriage. The two free vertical
    // runs total 3.3 m, so pulling down raises the supply house one to one.
    const girder=line(24,U(X(0)),17,U(X(24)),17);
    const weight=i=>seq(23,j=>[U(X(i))+47,V(3.3-H(j))]);
    const work=(x,h)=>[x,6-x].map(d=>19.6*h+f*hypot(d,h));
    const goals=work(x,h).map(q=>n(q));
    const axes=[scale("A からの水平距離",24,2,X,"m"),scale("補給所の高さ",23,1,H,"m")];
    const costs=([i,j])=>work(X(i),H(j));
    const match=a=>costs(a).every((w,i)=>within(w-goals[i],.55));
    return {
      ask:text("A、B は同じ高さで 6 m 離れている。両側からそれぞれ理想的なモーターで 2 kg の荷物を同じ補給所へ斜面に沿って等速で運ぶ。抵抗はどちらも @0 N。つり具を左右に動かし、右のおもりで高さを決める。仕事を A は @1 J、B は @2 J に合わせる。許容差はそれぞれ 0.55 J。",f,...goals),
      hint:"上がる高さは同じです。二つの電力計の差から、補給所をどちらに動かすとよいか考えます。抵抗がなければ位置をどこまで絞れますか？",
      axes,example:example(axes,match),grips:([i])=>[rail(0,girder,mint,30),rail(1,weight(i),gold,30)],
      draw(a,t){
        const [i,j]=a,d=X(i),h=H(j),cx=U(d),cy=V(h);
        for(let l=0;l<=6;l++)L(U(l),39,U(l),210,steel,1,true);
        for(let l=1;l<=5;l++){
          L(U(0),V(l/2),U(6),V(l/2),steel,1,true);W(26,V(l/2),l/2,dim,15);
        }
        P([[U(0),210],[cx,cy],[U(6),210]],steel,3,"#102034",true);
        for(let k=0;k<=6;k++)L(U(k),210,U(k),V(h*min(k/d,(6-k)/(6-d))),steel,1,true);
        for(let k=1;k<h*2;k++)L(U(k*d/(2*h)),V(k/2),U(6-k*(6-d)/(2*h)),V(k/2),steel,1,true);
        L(cx,cy,cx,210,dim,2,true);L(46,211,408,211,dim,3);
        [U(0),U(6)].forEach((u,k)=>{
          const color=k?gold:blue;
          L(u,210,cx,cy,color,2.5);C(u,210,6,color);
          const X=u+(cx-u)*t,Y=210+(cy-210)*t;
          if(t<1)R(X-6,Y-12,12,12,color,ink,2);
          R(u-9,183,18,20,steel,color,3);L(u,184,u,202,color,1.5);
        });
        const heights=weight(i),[wx,wy]=heights[j],w=costs(a);
        track(girder,i,mint,5,6);
        R(cx-9,12,66,11,steel,mint,3);
        for(const x of [cx+7,wx-7]){
          L(x,22,x,31,mint,3);C(x,31,7,bg,ink,1.6);C(x,31,2,dim);
        }
        L(cx,31,cx,cy-8,ink,2);L(cx+7,24,wx-7,24,ink,2);L(wx,31,wx,wy,gold,2);
        ticks(heights,5,6,dim);R(wx-10,wy-9,20,21,steel,gold,4);
        R(cx-14,cy-8,28,16,bg,mint,3);
        R(cx-6,cy-4,12,12,steel,ink,2);
        W(79,227,text("A @0 J",reading(w[0],goals[0],.55)),blue,17);
        W(240,227,h+" m",mint,17);
        W(401,227,text("B @0 J",reading(w[1],goals[1],.55)),gold,17);
      },
      live(a){
        const [i,j]=a,d=X(i),h=H(j);
        return text("道のりは A が @0 m、B が @1 m。増える位置エネルギーはどちらも @2 J で、仕事はそれぞれ @3、@4 J です。",n(hypot(d,h),3),n(hypot(6-d,h),3),n(19.6*h),...costs(a).map((x,k)=>reading(x,goals[k],.55,3)));
      },
      judge(a){
        const [u,v]=costs(a);
        if(match(a))return result(true,f===0?"抵抗がないとき、同じ高さまで等速で運ぶ仕事は同じです。電力計から水平位置は決まりません。":"同じ位置エネルギーの増加を差し引くと、電力計の差は抵抗力と道のりの差の積になります。");
        if(f&&abs(u-v-goals[0]+goals[1])>1.1)return result(false,text("A の仕事から B の仕事を引くと @0 J です。符号も含めて記録の差と比べ、補給所を横に動かします。",n(u-v,3)));
        return result(false,"両方に共通する位置エネルギーの増加は高さで変わります。電力計が両方とも高いか、両方とも低いかを確かめます。");
      }
    };
  });


  kit.consequence.add("friction-thermal","滑走路に保護膜を貼る",c=>{
    // Integer decimetres distinguish stopping exactly at the near edge from
    // coasting across a protected interval with a small positive kinetic energy.
    const base=10*c.sample,[budget,goal,lo,hi]=[[9,16,6,9],[8,18,7,10],[11,17,9,12]][c.round];
    const X=k=>26+4.28*k,film=line(88,X(0),64,X(88),64);
    const cut=i=>line(10,X(i+2),131,X(i+12),131);
    const wrap=([i,j])=>{
      const end=i+j+2,first=max(base,i),last=min(base+20,end),saved=max(0,last-first);
      const covers=i<=base+lo&&end>=base+hi;
      const heat=k=>min(budget,max(0,min(k-base,20))-max(0,min(k,last)-first));
      const stop=base+budget+(first<base+budget?saved:0);
      return {end,covers,heat,stop:stop<=base+20?stop:null};
    };
    const axes=[scale("膜の左端",88,0,i=>i/10,"m"),scale("膜の長さ",10,0,j=>(j+2)/10,"m")];
    const good=({covers,stop})=>covers&&stop===base+goal;
    return {
      ask:text("もとの滑走路の @0〜@1 m を保護します。緑の台で摩擦のない膜全体を動かし、金色の刃で長さを変えます。1 kg の物体が運動エネルギー @2 J で左端から滑ります。保護区間を全て覆い、@3 m でちょうど止まるようにします。",n((base+lo)/10),n((base+hi)/10),n(.49*budget),(base+goal)/10),
      hint:"露出した粗い面を 0.1 m 滑るたびに運動エネルギーが 0.49 J 減ります。膜の端でエネルギーを使い切ると、膜の上に進めません。",
      axes,example:example(axes,a=>good(wrap(a))),grips:([i])=>[rail(0,film),rail(1,cut(i),gold)],
      draw(a,t){
        const [i,j]=a,{end,heat,stop}=wrap(a),p=(stop??100)*t;
        W(116,20,text("膜 @0〜@1 m",i/10,end/10),mint,17);
        W(365,20,text("運動エネルギー @0 J",n((budget-heat(p))*.49)),ink,17);
        track(film,i,mint,10,5);track(cut(i),j,gold,5);
        L(X(i),64,X(i),94,mint,2);L(X(end),96,X(end),131,gold,2);
        L(X(0),98,X(100),98,steel,8);
        for(let x=base;x<base+20;x++)L(X(x),102,X(x+1),94,dim,2);
        R(X(base+lo),107,X(hi)-X(lo),7,violet,ink,1);
        L(X(i),90,X(end),90,mint,7);
        L(X(base+goal),76,X(base+goal),114,blue,2,true);
        L(X(0),211,X(100),211,steel,2);
        for(let k=0;k<=100;k+=10){L(X(k),153,X(k),211,steel,1,true);W(X(k),225,k/10,dim,15);}
        P(seq(100,k=>[X(k),211-4.5*(budget-heat(k))]),gold,2.6);
        const y=211-4.5*(budget-heat(p));
        C(X(p),y,5,gold,ink);R(X(p)-11,76,22,13,steel,ink,2);L(X(p),77,X(p),90,ink,2);
        L(X(base+goal),153,X(base+goal),211,blue,2,true);
      },
      live(a){
        const {end,stop,heat}=wrap(a);
        return text("膜は @0〜@1 m。@2",a[0]/10,end/10,stop===null?
          text("粗い区間を出ても運動エネルギーが @0 J 残ります。",n(.49*(budget-heat(100)))):text("物体は @0 m で止まります。",stop/10));
      },
      judge(a){
        const {covers,stop}=wrap(a);
        if(!covers)return result(false,"紫の保護区間が一部露出しています。緑の台を引くと長さを変えずに膜全体を動かせます。");
        if(stop===null)return result(false,"膜が広すぎて、粗い区間を過ぎても運動エネルギーが残ります。下の金色の線がゼロに届きません。");
        if(stop!==base+goal)return result(false,stop<base+goal?"早く止まりました。金色の線が下がる区間が長すぎるか、膜に届く前に運動エネルギーを使い切っています。":"停止線を越えました。膜を少し短くして、摩擦が働く距離を延ばします。");
        return result(true,text("膜の区間では摩擦力が働きません。粗い面を実際に @0 m 滑り、運動エネルギーを使い切りました。",budget/10));
      }
    };
  });


  kit.consequence.add("circular","反射板でカーブを再現する",c=>{
    const speed=c.anchor.ys[0]/2,[target,change]=[[4.75,3.06],[3.75,5.66],[2.75,7.39]][c.round];
    const X=x=>111+39*x,pos=i=>i/4,angle=j=>3.75*j;
    const slide=line(26,X(0),119,X(6.5),119),turn=i=>arc(24,X(pos(i)),119,79,180,90);
    const bounce=([i,j])=>{
      const u=rad(angle(j)),dx=cos(2*u),dy=sin(2*u),a=target-pos(i);
      const along=max(0,a*dx+2*dy);
      return {dx,dy,gap:hypot(a-along*dx,2-along*dy),dv:2*speed*sin(u)};
    };
    const axes=[scale("衝突位置",26,0,pos,"m"),axis("反射板の角度",24,3,j=>angle(j)+"°")];
    const hit=({gap,dv})=>within(gap,.21)&&within(dv-change,.12);
    return {
      ask:text("上から見た氷面で、パックが先ほどの速さで右に滑り、直線の板で完全弾性反射します。緑の台を動かし、板の端の金色の輪を回します。中心が (@1, 2) m の的を通り、速度変化の大きさが @0 ± 0.12 m/s になるようにします。",change,target),
      hint:"半周したときの速度ベクトルの先端間の距離から速さを求めます。反射で反転するのは板に垂直な成分だけです。板を平行移動しても方向の変化は同じです。",
      axes,example:example(axes,a=>hit(bounce(a))),grips:([i])=>[rail(0,slide),rail(1,turn(i),gold)],
      draw(a,t){
        const [i,j]=a,x=X(pos(i)),{dx,dy,dv,gap}=bounce(a);
        const travel=within(gap,.21)?(X(target)-x)*dx+78*dy:
          min(380,dy>0?86/dy:480,dx>0?(465-x)/dx:dx<0?(14-x)/dx:480);
        const [u,v]=turn(i)[j];
        W(105,17,text("板の角度 @0°",angle(j)),gold,18);
        W(376,17,"|Δv| "+reading(dv,change,.12,3)+" m/s",mint,18);
        L(X(target),41,X(target),119,steel,1.5,true);
        A(15,119,90,119,blue,4);L(86,119,x,119,blue,4);L(x,119,x+travel*dx,119-travel*dy,mint,3);
        C(X(target),41,.21*39,"none",ink,2.5);C(X(target),41,2,ink);
        ticks(slide,4,6);P(turn(i),steel,5);ticks(turn(i),4,6);
        L(u,v,x,119,gold,2);L(.65*u+.35*x,119+.65*(v-119),1.65*x-.65*u,119-.65*(v-119),gold,5);C(x,119,7,mint,ink);
        const q=t*(x-15+travel)-(x-15);
        C(q<0?x+q:x+q*dx,q<0?119:119-q*dy,6,ink);
        W(115,226,text("衝突点 @0 m",pos(i)),mint,17);
        W(357,226,text("的の中心 (@0, 2) m",target),ink,17);
      },
      live(a){
        const {dx,dy,dv,gap}=bounce(a);
        return text("反射後の速度は右に @0、上に @1 m/s。速度変化の大きさは @2 m/s、的の中心までの最短距離は @3 m、的の半径は 0.21 m です。",n(dx*speed,3),n(dy*speed,3),reading(dv,change,.12,3),reading(gap,0,.21,3));
      },
      judge(a){
        const {dv,gap}=bounce(a);
        if(!within(dv-change,.12))return result(false,text("速度変化の大きさは @0 m/s。進行方向の変化は板の角度の 2 倍で、角度が大きいほど速度ベクトルの先端が離れます。",reading(dv,change,.12,3)));
        if(!within(gap,.21))return result(false,"反射角は合っていますが、的を外れました。板の角度を保ち、もとの進路に沿って衝突位置を動かします。");
        return result(true,"衝突の前後で速さは同じでも速度ベクトルが変わりました。1 回の反射でも、円弧に沿って曲がるのと同じ速度変化が生じます。");
      }
    };
  });


  kit.consequence.add("banked-curve","カーブで守る水位の赤線",c=>{
    const road=c.anchor.x,speeds=[[10,16],[8,13],[12,19]][c.round];
    const height=i=>12+i,shim=j=>2*j-10;
    // Small tank, steady turn. In the road frame the two trial surfaces are
    // perpendicular to effective gravity. All possible depths stay in (0,42) cm.
    const ends=j=>speeds.map(v=>20*Math.tan(Math.atan(v*v/(40*9.8))-rad(road+shim(j))));
    const peak=j=>max(...ends(j).map(abs));
    const best=min(...seq(10,peak)),capacity=Math.floor(30-best+1e-9);
    const pt=(j,s,h)=>{
      const u=rad(shim(j));
      return [142+4*(s*cos(u)-h*sin(u)),194-4*(s*sin(u)+h*cos(u))];
    };
    const tilt=seq(10,j=>pt(j,41,0)),fill=j=>seq(18,i=>pt(j,0,height(i)));
    const axes=[axis("路面に対する外側の傾き",10,5,i=>shim(i)+"°"),scale("中央の水深",18,3,height,"cm")];
    const safe=(j,i)=>height(i)+peak(j)<=30+1e-9;
    return {
      ask:text("傾き @0°、半径 40 m のカーブです。図では路面が水平で、右が外側です。金色の棒で水槽の外側を上下し、緑の浮きで水量を変えます。@1 と @2 m/s の定常旋回で両壁の水深を 30 cm 以下に保てる、最大の整数の中央水深を cm で求めます。",road,...speeds),
      hint:"水槽内の半径の差を無視すると、実際の水平に対する水面の傾きは v²/(rg) です。水槽の幅は 40 cm。中央と壁での水深の差は水面と底のなす角で決まり、低速と高速で深くなる側が逆になる場合もあります。",
      axes,example:example(axes,([j,i])=>safe(j,i)&&height(i)===capacity),
      grips:([j])=>[rail(0,tilt,gold),rail(1,fill(j))],
      draw(a,t){
        const [j,i]=a,h=height(i),p=(s,z)=>pt(j,s,z),diff=ends(j);
        L(19,194,323,194,dim,1.5,true);
        P([p(-20,42),p(-20,0),p(20,0),p(20,42)],steel,6);
        P([p(-20,0),p(20,0),p(20,h+diff[0]),p(-20,h-diff[0])],blue,1,"#16364a",true);
        L(...p(-20,30),...p(20,30),red,2,true);
        diff.forEach((dh,k)=>{
          const col=k?gold:blue;
          L(...p(-20,h-dh),...p(20,h+dh),col,3,k===1);
          C(...p(-20+40*t,h+dh*(2*t-1)),4,col);
          W(361,23+62*k,speeds[k]+" m/s",col,18);
          W(361,49+62*k,text("内 @0 · 外 @1",n(h-dh),n(h+dh)),col,17);
        });
        track(fill(j),i,mint,3,5);
        L(...p(0,0),...p(41,0),gold,3);C(...p(0,0),6,steel,gold);
        track(tilt,j,gold,5,5);
        W(380,155,"30 cm",red,18);
        W(392,199,shim(j)+"° · "+h+" cm",mint,17);
      },
      live([j,i]){
        const h=height(i);
        return ends(j).map((dh,k)=>text("@0 m/s のとき、内側 @1、外側 @2 cm です。",speeds[k],n(h-dh,3),n(h+dh,3))).join(" ");
      },
      judge([j,i]){
        const h=height(i),d=ends(j),k=abs(d[0])>abs(d[1])?0:1;
        if(!safe(j,i))return result(false,d[k]>0?
          text("@0 m/s で外側が @1 cm。外側を少し上げ、低速時も確認します。",speeds[k],n(h+abs(d[k]),3)):
          text("@0 m/s で内側が @1 cm。外側を下げ、どちらの壁で深くなるか両方の速さで比べます。",speeds[k],n(h+abs(d[k]),3)));
        if(h!==capacity)return result(false,"いずれも赤線以下ですが、まだ水を入れられます。両方の速さでの最大水深を近づけてから、中央の水深を増やします。");
        return result(true,"どちらの速さでも赤線以下です。傾きの調整で動くのは水槽の底で、同じ速さで定常旋回する水面の向きは変わりません。");
      }
    };
  });


  kit.consequence.add("rotation-dynamics","おもりの落下ではずみ車を回す",c=>{
    const inertia=c.sample,[V,O]=[[4,8],[3.5,4.4],[4.4,4.9]][c.round];
    const r=i=>(4+i)/20,mass=j=>(j+1)/2;
    const rim=line(20,134.2,132,220.2,132),pack=line(39,423,211,423,55);
    const fall=([i,j])=>{
      const R=r(i),m=mass(j),a=m*9.8/(m+inertia/(R*R)),v=sqrt(3.2*a);
      return {v,omega:v/R,a,T:m*(9.8-a)};
    };
    const axes=[scale("巻き胴の半径",20,0,r,"m"),scale("おもりの質量",39,39,mass,"kg")];
    const fits=({v,omega})=>within(v-V,.09)&&within(omega-O,.15);
    return {
      ask:text("慣性モーメント I＝@2 kg·m² のはずみ車と同軸に軽い巻き胴を付ける。縁を引いて半径を変え、右の皿に 1 枚 0.5 kg のおもりを積む。静止から 1.6 m 落下したときの速さを @0 ± 0.09 m/s、角速度を @1 ± 0.15 rad/s にする。軽い糸は滑らず、摩擦による損失はない。g＝9.8 m/s²。",V,O,inertia),
      hint:"糸の速さは巻き胴の縁の速さと等しく、はずみ車の外縁の速さとは限りません。二つの速さから半径を選び、おもりの位置エネルギーが並進と回転にどう分かれるか考えます。",
      axes,example:example(axes,a=>fits(fall(a))),grips:()=>[rail(0,rim),rail(1,pack,gold)],
      draw(a,t){
        const [i,j]=a,radial=86*r(i),top=132-radial,phase=1.6*t*t/r(i);
        C(117,132,92,bg,blue,3);C(117,132,82,bg,steel,5);
        for(let k=0;k<6;k++){
          const u=phase+PI*k/3;
          L(117,132,117+81*cos(u),132+81*sin(u),steel,5);
        }
        C(117,132,radial,"none",mint,3);C(117,132,9,steel,ink);
        track(rim,i,mint,4,6);
        const marker=phase-PI/2;
        C(117+radial*cos(marker),132+radial*sin(marker),4,ink);
        // Two redirecting fixed sheaves keep the rope tangent as the
        // drum size changes. The pan at right is a detail view.
        for(const [x,y] of [[270,top-6],[282,16],[374,16]]){
          C(x,y,6,steel,ink,1.4);C(x,y,2,bg);
        }
        L(117,top,270,top,ink,2);L(276,top-6,276,16,ink,2);
        L(282,10,374,10,ink,2);C(126+137.6*t*t,top,4,gold);
        const shift=18*(1-t*t),base=217-shift;
        L(380,16,380,36-shift,ink,2);
        P([[343,base],[343,49-shift],[380,36-shift],[417,49-shift],[417,base]],dim,2.4);
        R(338,base-3,84,7,steel,ink,2);
        for(let k=0;k<=j;k++)R(348,pack[k][1]-1.7-shift,64,3.4,k%5?gold:ink,"none",1);
        L(423,211,423,55,steel,4);ticks(pack,5,9);
        L(411,pack[j][1]-shift,423,pack[j][1],gold,2);
        W(117,14,r(i)+" m",mint,17);W(286,212,mass(j)+" kg",gold,17);
        W(280,138,"1.6 m",dim,16);A(280,153,280,185,dim,2);
      },
      live(a){
        const {a:acc,T,v,omega}=fall(a);
        return text("落下の加速度は @0 m/s²、糸の張力は @1 N。終点の糸の速さは @2 m/s、はずみ車の角速度は @3 rad/s です。",n(acc,3),n(T,3),reading(v,V,.09,4),reading(omega,O,.15,4));
      },
      judge(a){
        const {v,omega}=fall(a),R=r(a[0]);
        if((V-.09)/R>O+.15||(V+.09)/R<O-.15)return result(false,"この巻き胴では二つの速さの範囲が合いません。おもりを変えても、糸の速さを角速度で割ると同じ半径になります。");
        if(!fits(fall(a)))return result(false,text("はずみ車には @0 J が移りました。半径が一定なら、おもりを重くすると糸の速さと角速度がどちらも増えます。",n(.5*inertia*omega*omega,3)));
        return result(true,text("おもりの運動エネルギーは @0 J、はずみ車の運動エネルギーは @1 J。和はおもりが失った位置エネルギーです。",n(.5*mass(a[1])*v*v,3),n(.5*inertia*omega*omega,3)));
      }
    };
  });
})(window.ProbeLab);
