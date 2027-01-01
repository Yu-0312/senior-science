/* Decisions made with a verified two-variable measurement. Each sketch
 * uses the displayed readings, including their real precision. Both axes
 * and hands describe physical parts, and all feedback is rebuilt locally. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {axis,choice,rail,pad,line,handle}=kit.inquiry;
  const pi=Math.PI,tau=2*pi,rad=pi/180;
  const val=(v,d=2)=>+v.toFixed(d);
  const u=(v,label,d=2)=>val(v,d)+"\u00a0"+label;
  const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
  const near=(a,b,d=1e-8)=>Math.abs(a-b)<=d+1e-9;
  // Use the same physical band before and after formatting.
  function digits(x,target,band,places){
    const inside=near(x,target,band);
    while(places<8&&near(+x.toFixed(places),target,band)!==inside)places++;
    return places;
  }
  const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i,i/n));
  const mesh=(n,m,f)=>points(n,i=>points(m,j=>[...f(i,j),i,j])).flat();
  const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
  const arc=(x,y,r,a,b,color=dim,w=2,n=48)=>P(points(n,(_,z)=>polar(x,y,r,a+(b-a)*z)),color,w);
  function scale(x,y,X,Y,n,k,h=8,color=dim){
    L(x,y,X,Y,color,1.5);
    const dx=X-x,dy=Y-y,D=Math.hypot(dx,dy);
    for(let i=0;i<=n;i++){
      const px=x+dx*i/n,py=y+dy*i/n,d=h*(i%k?.48:1)/D;
      L(px,py,px-d*dy,py+d*dx,color,i%k?1.2:2);
    }
  }
  const liveResult=(ok,measurement,reason)=>({ok,note:measurement+" · "+reason});
  const sign=(x,d=2)=>(val(x,d)>0?"+":"")+val(x,d);
  const two=(n,m)=>points(n,i=>points(m,j=>[i,j])).flat();
  function optimum(settings,score){
    let best,max=-Infinity;
    for(const a of settings){
      const value=score(a);
      if(value>max){best=a;max=value}
    }
    return best;
  }
  const box=(x,y,w,h,col)=>P([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],col,2,"none",true);
  const tap=(i,pos,color,fn,name="",mark=true)=>handle([i],...pos,fn,color,{tap:true,name,mark});

  kit.consequence.add("shm-energy","振動の一瞬からループ走行へ",c=>{
    const K=c.anchor.ys[0],head=K/5;
    // A 50 g bead needs 5 mJ per cm of height. Angle is measured
    // from the bottom. Contact force is mv²/r + mg cos(theta).
    const radius=i=>i+4,angle=j=>15+3*j;
    const choiceR=Math.floor(head/[4.2,3.3,2.6][c.round]),example=[choiceR-4,[15,27,40][c.round]];
    function meter([i,j]){
      const cs=Math.cos(angle(j)*rad),R=radius(i);
      const energy=K-5*R*(1-cs);
      return [energy,energy/(5*R)+.5*cs];
    }
    const target=meter(example).map((n,k)=>val(n,k?2:1));
    const eye=j=>polar(342,109,86,pi/2-angle(j)*rad);
    const live=([i,j])=>u(radius(i),"cm")+" · "+angle(j)+"°";
    return {
      ask:"撮影した瞬間にばねを外し、50 g の台車を実測の運動エネルギーで円軌道の底から走らせよう。左の頂点と右のセンサーを動かす。軌道を離れず、測定点の運動エネルギーは "+target[0]+" ± 4 mJ、垂直抗力は "+target[1]+" ± 0.04 N。摩擦なし、g＝10 m/s² とする。",
      hint:"底から右側に向かって角度 θ を測ると高さは R(1−cos θ)。1 cm 上がると 5 mJ 失う。向心力は垂直抗力から mg cos θ を引いた値。頂点で垂直抗力が負になる半径を除こう。",
      axes:[axis("軌道半径",40,40,k=>u(radius(k),"cm")),axis("センサーの角度",55,0,k=>angle(k)+"°")],
      example,
      grips:()=>[rail(0,points(40,k=>[109,213-4.2*radius(k)]),gold),rail(1,points(55,eye),mint)],
      draw([i,j],t){
        const r=radius(i),z=2.1*r,y=213-z,rel=head/r;
        const end=rel<2.5?Math.acos(Math.max(1-rel,(2-2*rel)/3)):tau;
        const at=a=>polar(109,y,z,pi/2-a);
        scale(11,213,11,213-4.2*44,44,5,-6);
        L(11,213,223,213,steel,5);
        C(109,y,z,"none",steel,7);
        arc(109,y,z,pi/2,pi/2-t*end,blue,3.7);
        C(...at(t*end),5.5,rel<2.5&&t>.99?red:ink,bg);
        L(109,y,109,y-z,gold,2.5);C(109,y,3.2,dim);
        C(...at(angle(j)*rad),3.3,mint);
        W(109,229,"R = "+u(r,"cm"),gold,17);
        L(226,18,226,220,steel,2);
        C(342,109,86,"none",steel,4);
        arc(342,109,86,pi/2,pi/2-end*t,blue,2.7);
        C(...polar(342,109,86,pi/2-end*t),5.5,rel<2.5&&t>.99?red:blue,bg);
        for(let q=0;q<=55;q+=5)L(...eye(q),...polar(342,109,78,pi/2-angle(q)*rad),dim,2);
        L(342,109,342,195,dim,1.5,true);
        L(342,109,...eye(j),mint,2);
        arc(342,109,23,pi/2,pi/2-angle(j)*rad,gold,2);
        W(292,106,angle(j)+"°",ink,17);
        W(347,222,u(K,"mJ")+" · 50 g",blue,17);
      },
      live,
      judge(a){
        const [e,n]=meter(a),contact=head>=2.5*radius(a[0]),ok=contact&&near(e,target[0],4)&&near(n,target[1],.04);
        return liveResult(ok,contact?u(e,"mJ",3)+" · "+u(n,"N",4):live(a),ok?
          "残る運動エネルギーは高さで決まる。同じ速さなら小さい円ほど大きな向心力が必要だ。":
          !contact?"頂点で接触を保てない。半径を小さくし、頂点でも速さが残るようにしよう。":
          !near(e,target[0],4)?(e>target[0]?"測定点でまだ速すぎる。もう少し上ってから測ろう。":"測定点が高すぎる。少し下げよう。"):
          n>target[1]?"運動エネルギーは合うが垂直抗力が大きい。半径を広げてから測定点を調整しよう。":"垂直抗力が足りない。半径を小さくし、高さを調整しよう。");
      }
    };
  });

  kit.consequence.add("coupled-oscillators","2 台の波形から端子を探す",c=>{
    const [halfBeat,high]=c.anchor.ys,low=high-.5/halfBeat;
    const codes=["A＋","A−","B＋","B−"],example=[[2,13],[1,32],[3,47]][c.round],delta=[.65,.4,.55][c.round];
    const t=j=>j/20;
    const value=(i,s)=>(i%2?-1:1)*2.5*(Math.cos(tau*low*s)+(i<2?1:-1)*Math.cos(tau*high*s));
    const read=([i,j])=>[0,delta].map(h=>value(i,t(j)+h));
    const goal=read(example).map(v=>val(v,2));
    const X=s=>24+126*s,Y=(k,s)=>155-8.5*value(k,s);
    const socket=i=>[65+120*i,34];
    const live=([i,j])=>codes[i]+" · "+u(t(j),"s")+" → "+u(t(j)+delta,"s");
    return {
      ask:"台車 A だけを右に 5 mm 引き、2 台を静止状態から放す。上段で台車と端子の極性を選び、波形上の最初の測定点を動かす。間隔は "+delta+" s、符号付きの読みは順に "+goal.join("、")+" mm。許容差は各 0.08 mm。",
      hint:"振動が移る時間はうなりの半周期。逆相の周波数から 1／(2 × 移る時間) を引くと同相の周波数になる。各モードの変位は 2.5 cos(2πft) mm。A は和、B は同相から逆相を引く。負端子では符号が逆になる。",
      axes:[choice("センサーの端子",codes),axis("最初の測定時刻",55,1,k=>u(t(k),"s"))],
      example,
      grips:([i])=>[...codes.map((_,k)=>tap(0,socket(k),gold,([,j])=>[k,j],"",false)),
        rail(1,points(55,k=>[X(t(k)),Y(i,t(k))]),mint)],
      draw([i,j],f){
        for(let k=0;k<4;k++){
          const [x,y]=socket(k),col=i===k?gold:dim;
          C(x,y,14,bg,col,2.5);C(x,y,7,i===k?gold:steel);
          W(x,11,codes[k],col,16);
        }
        const [a,b]=[0,2].map((k,n)=>126+225*n+9*value(k,t(j)+f*delta));
        L(15,84,465,84,steel,5);
        S(16,67,a-23,67,6,5,dim);S(a+23,67,b-23,67,9,6,mint);S(b+23,67,464,67,6,5,dim);
        for(const [k,x] of [a,b].entries()){
          R(x-22,52,44,30,steel,ink,4);W(x,68,k?"B":"A",ink,17);
        }
        L(...socket(i),i<2?a:b,52,gold,2);
        scale(X(0),207,X(3.5),207,35,5,7);
        for(let k=0;k<=3;k++)W(X(k),225,u(k,"s"),dim,16);
        L(X(0),155,X(3.5),155,dim,1.4,true);
        P(points(144,(_,s)=>[X(3.5*s),Y(i,3.5*s)]),blue,2.5);
        const s=t(j),last=s+delta;
        for(const [k,q] of [s,last].entries()){
          const color=k?gold:mint;
          L(X(q),107,X(q),202,color,1.7,true);
          C(X(q),Y(i,q),5.4,color,ink);
          L(X(q)-9,155-8.5*goal[k],X(q)+9,155-8.5*goal[k],ink,2.3);
        }
      },
      live,
      judge(a){
        const q=read(a),ok=q.every((v,k)=>near(v,goal[k],.08));
        return liveResult(ok,q.map(z=>sign(z,4)).join(" / ")+" mm",ok?
          "同じ変位でも時刻は一つとは限らない。2 回目の読みで変化を比べられる。":
          q.every((v,k)=>near(-v,goal[k],.08))?"2 回とも符号が逆だ。同じ台車のもう一方の端子に替えよう。":
          near(q[0],goal[0],.08)?"最初は一致するが次の読みが違う。同じ高さで逆向きに通過する点を探そう。":
          "振動が移る前後の包絡線から台車を絞り、2 回の符号と順序を比べよう。");
      }
    };
  });

  kit.consequence.add("buoyancy","三つの浮きで台を水平にする",c=>{
    const [cargo,draft]=c.anchor.ys,mass=draft*2.5;
    const [cx,cy]=[[-12,-5],[10,-7],[4,14]][c.round];
    const x=i=>i-20,y=j=>j-15,place=(x,y)=>[144+4.2*x,146-4.2*y];
    const legs=[[-24,-15],[24,-15],[0,30]];
    // Independent vertical floats. The three reactions are the
    // barycentric coordinates of the total centre of mass.
    function loads([i,j]){
      const u=(cargo*x(i)+(mass-cargo)*cx)/mass,v=(cargo*y(j)+(mass-cargo)*cy)/mass;
      const top=(v+15)/45;
      return [(1-top-u/24)/2,(1-top+u/24)/2,top].map(w=>3*draft*w);
    }
    const best=optimum(two(40,42),a=>-Math.max(...loads(a).map(z=>Math.abs(z-draft))));
    const live=([i,j])=>"("+sign(x(i))+", "+sign(y(j))+") cm · "+u(cargo,"kg");
    return {
      ask:"元の箱を同じ断面積の浮き 3 本に替える。底面積の合計と全質量は同じ。機器以外の重心は ("+cx+", "+cy+") cm。上面図で機器をまとめて動かし、各喫水を元の読みの ± 0.8 cm 以内にしよう。右と上が正。",
      hint:"支点は (−24,−15)、(24,−15)、(0,30) cm、中心が原点。浮きは個別に上下できる。喫水がそろうと全体の重心は中心にある。元の喫水 1 cm は 2.5 kg に相当し、全質量から機器の分を引くと残りが分かる。",
      axes:[axis("機器の横位置",40,3,k=>u(x(k),"cm")),axis("機器の縦位置",42,36,k=>u(y(k),"cm"))],
      example:best,
      grips:()=>[pad(0,1,mesh(40,42,(i,j)=>place(x(i),y(j))),gold)],
      draw([i,j],t){
        const corners=legs.map(z=>place(...z)),p=place(x(i),y(j)),base=place(cx,cy),q=loads([i,j]);
        R(28,12,232,218,"#143649",steel,7);
        for(let d=-15;d<=25;d+=5)L(32,place(0,d)[1],256,place(0,d)[1],d?steel:dim,1.3,!d);
        for(let d=-25;d<=25;d+=5)L(place(d,0)[0],16,place(d,0)[0],224,d?steel:dim,1.3,!d);
        P(corners,mint,2.4,"none",true);
        const names=["A","B","C"];
        for(let k=0;k<3;k++){
          const [u,v]=corners[k],cx=310+62*k,depth=draft+(q[k]-draft)*t;
          C(u,v,10,steel,mint,2);
          W(k===0?15:k===1?272:114,v+(k===2?-8:0),names[k],ink,16);
          const y=177-6.8*clamp(depth,0,20);
          R(cx-15,41,30,136,bg,dim,3);
          R(cx-14,y,28,177-y,"#227194","none",2);
          L(cx-18,y,cx+18,y,depth<0||depth>20?red:blue,3.4);
          W(cx,22,names[k],ink,17);
        }
        L(286,177-6.8*draft,456,177-6.8*draft,mint,2,true);
        W(372,206,"◎ "+u(draft,"cm"),mint,18);
        L(...base,...p,ink,1.8,true);
        R(base[0]-11,base[1]-11,22,22,steel,blue,2);
        C(...place(0,0),5,bg,ink,1.8);
        C(base[0]+cargo/mass*(p[0]-base[0]),base[1]+cargo/mass*(p[1]-base[1]),4.6,mint,ink,1.4);
        R(p[0]-12,p[1]-10,24,20,steel,gold,4);
      },
      live,
      judge(a){
        const q=loads(a),ok=q.every(v=>near(v,draft,.8)),out=q.some(v=>v<0||v>20);
        return liveResult(ok,out?live(a):q.map(v=>val(v,3)).join(" / ")+" cm",ok?
          "排水量の合計は一定だ。全体の重心が三角形の中心に来ると、3 本とも元の喫水になる。":
          out?"浮きが水から出るか水没する。全体の重心を三角形の中心へ近づけよう。":
          Math.abs(q[1]-q[0])>1.6?(q[0]>q[1]?"左の浮きが深い。機器を右へ動かそう。":"右の浮きが深い。機器を左へ動かそう。"):
          q[2]>draft?"上の浮きが深すぎる。機器を下へ動かそう。":"上の浮きが浅い。機器を上へ動かして左右差を見よう。");
      }
    };
  });

  kit.consequence.add("gas-laws","二つの真空タンクに気体を分ける",c=>{
    const {x:V,z:T,ys:[P0]}=c.anchor,volumes=[1,2,3,4,5,6,8,10];
    const example=[[1,4],[5,0],[2,6]][c.round],bath=[300,360,400][c.round];
    const pressure=([i,j])=>[P0*V/(V+volumes[i]),P0*V*bath/(T*(V+volumes[i]+volumes[j]))];
    const goal=pressure(example).map(v=>val(v,1)),label=i=>u(volumes[i],"L");
    const live=([i,j])=>"A "+label(i)+" → B "+label(j);
    const plugs=volumes.map((_,k)=>[155+88*(k%4),59+101*Math.floor(k/4)]);
    function socket(a,k){
      const [i,j]=a,idx=i===k?0:j===k?1:-1;
      const h=handle(idx<0?[0,1]:[idx],...plugs[k],(state,[x,y],from)=>{
        if(idx<0)return state;
        const p=[x-from[0]+plugs[k][0],y-from[1]+plugs[k][1]];
        const dest=plugs.findIndex(([u,v])=>Math.hypot(u-p[0],v-p[1])<=39);
        if(dest<0||dest===k)return state;
        if(state[1-idx]===dest)state[1-idx]=k;
        state[idx]=dest;return state;
      },idx<0?dim:idx?mint:gold,{mark:idx>=0,name:label(k)});
      return {...h,targets:plugs.filter((_,n)=>n!==k)};
    }
    return {
      ask:"元の気体を使い、まず同温で真空タンク A をつなぐ。次に B もつなぎ、全体を "+bath+" K にする。金と緑の継手を各口へドラッグするか、二つの口を順にタップ。絶対圧の目標は順に "+goal.join("、")+" kPa、許容差は各 0.8 kPa。管の容積は無視する。",
      hint:"気体の量は同じ。先ほどの圧力、体積、温度で PV／T を求めよう。最初は A の容積だけを足す。次は両方をつなぎ、温度も変える。片方の継手をもう一方に重ねると交換できる。",
      axes:[choice("先につなぐタンク A",volumes.map((_,k)=>label(k)),7),choice("後につなぐタンク B",volumes.map((_,k)=>label(k)),3)],
      example,
      grips:a=>plugs.map((_,i)=>socket(a,i)),
      draw(a,t){
        const [i,j]=a;
        R(13,66,88,103,"#1a4864",blue,12);
        W(57,90,u(V,"L"),ink,18);W(57,116,u(T,"K"),ink,17);W(57,142,u(P0,"kPa"),ink,16);
        for(const [k,n] of a.entries()){
          const col=k?mint:gold,h=k?210:18,[x,y]=plugs[n];
          const track=x-(k?28:41);
          P([[58,k?169:66],[58,h],[track,h],[track,y],[x,y]],col,3.1);
          const f=clamp(t*2-k),a=track-58,b=Math.abs(y-h),s=f*(a+b+x-track);
          if(s<a)C(58+s,h,3.7,col);
          else if(s<a+b)C(track,h+(s-a)*Math.sign(y-h),3.7,col);
          else C(track+s-a-b,y,3.7,col);
          W(23,h,k?"B":"A",col,16);
        }
        for(const [k,[x,y]] of plugs.entries()){
          const which=a.indexOf(k),col=i===j&&i===k?red:which<0?dim:which?mint:gold;
          const r=13+3.6*Math.sqrt(volumes[k]);
          C(x,y,r,which<0?bg:steel,col,2);
          C(x,y,7,bg,col,1.7);
          W(x,y+32,label(k),ink,16);
        }
        W(230,228,u(bath,"K")+" · "+goal.join(" / ")+" kPa",ink,17);
      },
      live,
      judge(a){
        if(a[0]===a[1])return liveResult(false,live(a),"継手は別々の空のタンクにつなごう。");
        const q=pressure(a),ok=q.every((v,k)=>near(v,goal[k],.8));
        return liveResult(ok,q.map(z=>val(z,3)).join(" / ")+" kPa",ok?
          "タンクを交換しても最終圧は同じだが、最初の圧力は変わる。総容積だけでは順序は決まらない。":
          !near(q[0],goal[0],.8)?(q[0]>goal[0]?"最初の圧力が高い。A を大きなタンクにつなごう。":"最初に圧力が下がりすぎた。小さいタンクからつなごう。"):
          q[1]>goal[1]?"最初の圧力は合ったが温度変更後が高い。総容積を増やそう。":"最初の圧力は合ったが次が低い。総容積を減らそう。");
      }
    };
  });

  kit.consequence.add("phase-change","残った氷で四つのタイマーを作る",c=>{
    const mass=c.anchor.ys[0],powers=[55,85,65,100];
    const cuts=[[8,25],[27,14],[23,6]],test=[[0,1],[1,2],[3,0]][c.round],example=cuts[c.round];
    const names=["N","E","S","W"],d=i=>6+3*i;
    function times([i,j]){
      const heights=[120-d(j),120-d(i),d(j),d(i)];
      return heights.map((h,k)=>334*mass*h/(240*powers[k]));
    }
    const aim=test.map(k=>val(times(example)[k],1));
    const at=(i,j)=>[22+1.6*d(i),215-1.6*d(j)];
    const live=([i,j])=>"x = "+u(d(i),"mm")+" · y = "+u(d(j),"mm");
    return {
      ask:"残った氷を一辺 120 mm、厚さ一定の正方形にする。刃の交点を動かし、切った 4 枚を同時に加熱する。北から時計回りに 55、85、65、100 W。"+test.map(n=>names[n]).join("、")+" の 2 枚が順に "+aim.join("、")+" s で溶け切るようにしよう。許容差は各 0.8 s。",
      hint:"残った氷の質量を使おう。各三角形の底辺は正方形の一辺。質量の割合は交点からその辺までの垂直距離を 240 mm で割った値。1 g 溶かすのに 334 J 必要。座標は左下から右と上に測る。",
      axes:[axis("交点の横位置",36,15,k=>u(d(k),"mm")),axis("交点の縦位置",36,18,k=>u(d(k),"mm"))],
      example,
      grips:()=>[pad(0,1,mesh(36,36,at),gold)],
      draw([i,j],t){
        const q=times([i,j]),pt=at(i,j),corners=[[22,23],[214,23],[214,215],[22,215]];
        const end=Math.max(...aim);
        scale(22,216,214,216,40,5,7);scale(21,215,21,23,40,5,-7);
        for(let k=0;k<4;k++){
          const a=corners[k],b=corners[(k+1)%4],idx=test.indexOf(k),col=idx===0?gold:idx===1?mint:dim;
          const amount=Math.sqrt(clamp(1-t*end/q[k])),side=c=>c.map((v,n)=>pt[n]+amount*(v-pt[n]));
          P([a,b,pt],col,2.4,"#112c46",true);
          P([side(a),side(b),pt],blue,1.5,idx<0?"#32657c":"#588eb2",true);
          const y=42+k*48;
          W(244,y,names[k],col,17);W(297,y,u(powers[k],"W"),ink,16);
          R(339,y-7,116,14,bg,steel,2);
          R(339,y-7,116*(1-amount**2),14,col,"none",2);
          if(idx>=0)W(397,y+19,"◎ "+u(aim[idx],"s"),col,16);
        }
        for(const corner of corners)L(...corner,...pt,ink,1.7);
        W(342,14,u(mass,"g"),blue,16);
      },
      live,
      judge(a){
        const q=test.map(k=>times(a)[k]),diff=q.map((z,k)=>z-aim[k]),ok=diff.every(z=>Math.abs(z)<=.8+1e-8);
        const k=Math.abs(diff[1])>Math.abs(diff[0])?1:0;
        return liveResult(ok,q.map(z=>val(z,3)).join(" / ")+" s",ok?
          "底辺が同じなら、溶ける時間は高さと加熱の強さで決まる。交点を一辺に寄せるとその側は軽くなり、反対側は重くなる。":
          names[test[k]]+(diff[k]>0?" は遅すぎる。交点をその辺に寄せ、氷を減らそう。":" は早く溶けすぎた。交点をその辺から離して面積を増やそう。"));
      }
    };
  });

  kit.consequence.add("heat-transfer","断熱パッチを回して貼る",c=>{
    const {x:wall,z:lining,ys:[flux]}=c.anchor,which=c.round;
    // Parallel 0.48 m² cells. A patch adds series resistance to each
    // covered cell. Its elbow, long arm and short arm have different R.
    const maps=[["01000","02102","12011","20202","00102"],["00020","00101","02021","00220","01011"],["00001","01001","00100","10002","10220"]];
    const grid=maps[which],layers=[wall+lining,wall,lining],added=[2,1,1,.5];
    const cell=(i,j)=>+grid[j][i],labels=["両層","壁","断熱"],arrows=["→","↓","←","↑"];
    const offsets=k=>[[0,0],[1,0],[2,0],[0,1]].map(([x,y])=>{
      for(let n=0;n<k;n++)[x,y]=[-y,x];
      return [x,y];
    });
    const tile=([i,j,k])=>offsets(k).map(([x,y])=>[x+i,y+j]);
    const inside=([i,j])=>Math.min(i,j)>=0&&Math.max(i,j)<=4;
    const origin=two(4,4).reduce((q,[i,j])=>q+9.6/layers[cell(i,j)],0);
    function saving(a){
      const patch=tile(a);
      if(!patch.every(inside))return -Infinity;
      return patch.reduce((sum,[i,j],n)=>{
        const R=layers[cell(i,j)];
        return sum+9.6/R-9.6/(R+added[n]);
      },0);
    }
    const best=optimum(two(4,4).flatMap(([i,j])=>points(3,k=>[i,j,k])),saving),maximum=saving(best);
    const X=i=>34+i*40,Y=j=>36+j*41,dial=k=>polar(350,111,69,k*pi/2);
    const live=a=>(a[0]+1)+" × "+(a[1]+1)+" "+arrows[a[2]]+" · "+tile(a).map(p=>inside(p)?labels[cell(...p)]:"×").join(" / ");
    return {
      ask:["A 棟","B 棟","C 棟"][which]+"の外壁を等面積で 25 区画に分けた。縦線は壁板だけ、横線は断熱材だけ、格子は両方残る。左でパッチの角を移し、右で長い腕を回そう。壁からはみ出さず、放熱を最も減らせる位置を探そう。",
      hint:"完全な壁の放熱は "+flux+" W。各区画の温度差と面積の積 9.6 m²K を、その区画の熱抵抗の和で割ると放熱が分かる。角は 2、長い腕の 2 区画は各 1、短い腕は 0.5 m²K/W を加える。1 層の区画を先に比べよう。",
      axes:[axis("角の列番号（左から）",4,2,k=>String(k+1)),axis("角の行番号（上から）",4,2,k=>String(k+1)),choice("長い腕の向き",arrows)],
      example:best,
      grips:()=>[pad(0,1,mesh(4,4,(i,j)=>[X(i),Y(j)]),gold),rail(2,points(3,dial),mint)],
      draw(a,t){
        const block=tile(a);
        for(let i=0;i<5;i++)for(let j=0;j<5;j++){
          const state=cell(i,j),x=X(i),y=Y(j),n=block.findIndex(([u,v])=>i===u&&j===v);
          R(x-18,y-18,36,36,"#152e44",steel,3);
          for(let d=-12;d<=12;d+=8){
            if(state!==2)L(x+d,y-14,x+d,y+14,blue,2.2);
            if(state!==1)L(x-14,y+d,x+14,y+d,mint,2.2);
          }
          if(n>=0)box(x-17,y-17,34,34,n?gold:ink);
        }
        for(const [i,j] of block.filter(z=>!inside(z))){
          const x=X(clamp(i,0,4)),y=Y(clamp(j,0,4));
          A(x,y,x+27*Math.sign(i-clamp(i,0,4)),y+27*Math.sign(j-clamp(j,0,4)),red,3);
        }
        const turn=offsets(a[2]);
        C(350,111,69,"none",steel,3);
        for(let k=0;k<4;k++)C(...dial(k),5,dim);
        for(const [i,[dx,dy]] of turn.entries()){
          const x=350+24*dx,y=111+24*dy;
          R(x-11.5,y-11.5,23,23,steel,i?gold:ink,3);
          W(x,y,added[i],ink,16);
        }
        L(220,18,220,221,steel,1.6);
        W(349,18,wall+" / "+u(lining,"m²K/W"),ink,16);
        W(350,200,arrows[a[2]],mint,16);
        const saved=saving(a);
        R(250,213,202,11,bg,dim,3);
        if(Number.isFinite(saved))R(250,213,202*(origin-saved*t)/origin,11,red,"none",2);
      },
      live,
      judge(a){
        const q=saving(a),ok=near(q,maximum);
        if(!Number.isFinite(q))return liveResult(false,live(a),"壁からはみ出した。位置か向きを変えよう。");
        return liveResult(ok,u(origin,"W",3)+" → "+u(origin-q,"W",3),ok?
          "同じパッチでも元の熱抵抗が小さいほど放熱を減らせる。区画ごとに放熱を計算してから足そう。":
          "角の下の材料を比べよう。厚い部分を最も熱の逃げる位置に移し、長い腕でも欠損を覆おう。");
      }
    };
  });

  kit.consequence.add("viscosity-reynolds","管内を流れる液体の輪を採る",c=>{
    const {x:v,ys:[Q,re]}=c.anchor;
    // The fully developed profile is 2v(1-r²/R²). Its integral from
    // the centre to sR as a fraction of the original flow is 2s²-s⁴.
    const inside=i=>.04*(i+1),outside=j=>.52+.04*j;
    const example=[[2,5],[7,8],[10,3]][c.round],portion=x=>2*x*x-x**4;
    const sample=([i,j])=>{
      const a=inside(i),b=outside(j);
      return [Q*(portion(b)-portion(a)),v*(2-a*a-b*b)];
    };
    const target=sample(example).map(q=>val(q,3));
    const live=([i,j])=>[inside(i),outside(j)].map(x=>Math.round(500*x)).join(" ～ ")+" μm";
    // Read the sample's two speed cutoffs on opposite halves of the
    // parabola. Two horizontal cuts of that profile give a coaxial annulus.
    const x=s=>261+180*(1-s*s),y=s=>119-91*s,probe=s=>[x(s),y(s)];
    const edges=[points(11,k=>probe(inside(k))),points(11,k=>probe(-outside(k)))];
    return {
      ask:"元の管は Re＝"+re+"、十分に発達した層流とする。右の速さの曲線に沿って二つのセンサーを動かし、上半分で内縁、下半分で外縁を決める。流れを乱さず左図の二円の間だけを採取する。毎秒 "+target[0]+" ± 0.015 mL、断面平均流速は "+target[1]+" ± 0.035 m/s。",
      hint:"管の半径は 500 μm。半径比 s の内側の流量は全体の 2s²−s⁴ 倍。外側と内側の割合の差を元の流量に掛け、環状部分の面積で割れば平均流速が出る。1 mL/s を 1 mm² で割ると 1 m/s。",
      axes:[axis("採取する輪の内半径",11,6,k=>u(500*inside(k),"μm",0)),axis("採取する輪の外半径",11,0,k=>u(500*outside(k),"μm",0))],
      example,
      grips:()=>[{...rail(0,edges[0],gold),reach:28},{...rail(1,edges[1],mint),reach:28}],
      draw([i,j],t){
        const a=inside(i),b=outside(j);
        C(119,117,101,bg,steel,6);
        C(119,117,101*b,"#1f595f",mint,2.5);
        C(119,117,101*a,bg,gold,2.5);
        for(let k=0;k<8;k++)L(...polar(119,117,95,k*pi/4),...polar(119,117,100,k*pi/4),dim,1.5);
        C(119,117,2.5,ink);
        for(const s of [-1,1]){
          L(119,117-101*a*s,261,y(a*s),gold,1.4,true);
          L(119,117-101*b*s,261,y(b*s),mint,1.4,true);
          C(119,117-101*a*s,3,gold);
          C(119,117-101*b*s,3,mint);
          const speedBand=points(20,(_,z)=>probe((a+(b-a)*z)*s));
          P([[261,y(a*s)],...speedBand,[261,y(b*s)]],"none",0,"#123946",true);
        }
        for(const s of [-1,1])L(248,y(s),458,y(s),dim,3);
        for(let k=-9;k<=9;k++){
          const s=k/10,col=Math.abs(s)>=a&&Math.abs(s)<=b?blue:steel;
          L(261,y(s),x(s),y(s),col,1.8);
          C(261+(x(s)-261)*t,y(s),2.6,col);
        }
        P(points(80,(_,s)=>[x(2*s-1),y(2*s-1)]),ink,2.5);
        for(const s of [-1,1]){
          L(261,y(a*s),x(a),y(a*s),gold,2);
          L(261,y(b*s),x(b),y(b*s),mint,2);
        }
        for(const [k,edge] of edges.entries())for(const p of edge)C(...p,2,k?mint:gold);
        W(382,14,u(Q,"mL/s",3),blue,17);
        W(382,224,"2v = "+u(2*v,"m/s"),ink,16);
      },
      live,
      judge(a){
        const [q,s]=sample(a),ok=near(q,target[0],.015)&&near(s,target[1],.035);
        return liveResult(ok,u(q,"mL/s",4)+" · "+u(s,"m/s",4),ok?
          "同じ面積の輪なら中心に近いほど多く採れる。流量の割合と面積の割合は違う。":
          !near(s,target[1],.035)?(s>target[1]?"流れが速すぎる。輪を管壁に寄せよう。":"流れが遅すぎる。輪を管の中心に寄せよう。"):
          q>target[0]?"流速は近いが流量が多い。二つの縁を近づけよう。":"流速は近いが採取量が少ない。輪を広げよう。");
      }
    };
  });

  kit.consequence.add("continuity-hydraulic","油圧ピンで二つの溝を動かす",c=>{
    const [F,stroke]=c.anchor.ys,arm=i=>7+.25*i,angle=j=>30+2*j;
    const example=[[4,3],[20,9],[10,13]][c.round];
    const pin=(i,j,t=0)=>{
      const L=arm(i),x=L*Math.cos(angle(j)*rad)-stroke*t;
      return [x,Math.sqrt(L*L-x*x)];
    };
    const test=([i,j])=>{
      const [x,y]=pin(i,j,1);
      return [F*y/x,y-pin(i,j)[1]];
    };
    const [load,lift]=test(example).map((z,k)=>val(z,k?2:0));
    const at=(i,j,t=0)=>{const [x,y]=pin(i,j,t);return [37+16*x,216-16*y]};
    const live=([i,j])=>u(arm(i),"cm")+" · "+angle(j)+"°";
    return {
      ask:"大ピストンが縦溝を左に押し、ピンが横溝を上げる。ピンで腕の長さと初期角を調整し、放すと長さが固定される。終点で持ち上げる力は "+load+" ± 35 N、全行程での上昇量は "+lift+" ± 0.03 cm。摩擦は無視する。",
      hint:"ピンと軸の水平距離を x、鉛直距離を y とする。モーメントのつり合いから、持ち上げる力 × x＝測った推力 × y。x からピストンの移動量を引き、固定した腕の長さと三平方の定理で新しい y を求めよう。",
      axes:[axis("腕の長さ",24,22,k=>u(arm(k),"cm")),axis("腕の初期角",15,1,k=>angle(k)+"°")],
      example,
      grips:()=>[pad(0,1,mesh(24,15,at),gold)],
      draw([i,j],t){
        const [x,y]=at(i,j,t),start=at(i,j),end=at(i,j,1);
        L(19,216,238,216,dim,3);
        arc(37,216,16*arm(i),Math.atan2(end[1]-216,end[0]-37),-angle(j)*rad,mint,4);
        R(x-9,12,18,192,steel,blue,5);
        R(15,y-8,216,16,steel,mint,6);
        L(x,14,x,199,bg,5);L(18,y,228,y,bg,5);
        P([[37,216],start,[start[0],216]],gold,1.8);
        L(37,216,x,y,ink,5);
        C(37,216,8,steel,ink);
        C(x,y,8,gold);
        R(237,134,46,39,steel,dim,5);
        L(x,154,237,154,blue,6);
        A(234,179,204,179,blue,2.6);
        A(26,131,26,89,mint,2.7);
        W(375,26,u(F,"N"),blue,18);
        W(375,58,"← "+u(stroke,"cm",3),blue,17);
        W(375,113,"◎ "+u(load,"N"),mint,17);
        W(375,142,"↑ "+u(lift,"cm"),mint,17);
        W(375,203,live([i,j]),ink,16);
      },
      live,
      judge(a){
        const [force,h]=test(a),ok=near(force,load,35)&&near(h,lift,.03);
        return liveResult(ok,u(force,"N",2)+" · "+u(h,"cm",4),ok?
          "回転で力の腕が変わる。終点の力の比は最後の角度で決まるので、全行程の変位にそのまま使えない。":
          !near(force,load,35)?(force<load?"力が足りない。腕を起こし、水平な推力の腕を長くしよう。":"力が大きすぎる。少し寝かせて鉛直な力の腕を長くしよう。"):
          h>lift?"終点の力は合ったが上がりすぎた。初期角を少し大きくし、腕の長さも調整しよう。":"終点の力は合ったが上昇量が足りない。初期角を少し小さくし、腕の長さも調整しよう。");
      }
    };
  });

  kit.consequence.add("calorimetry-mixing","二つのフィンで一つの温度計を使う",c=>{
    const hot=c.anchor.z,cool=c.anchor.ys[0];
    const example=[[3,3],[10,8],[12,5]][c.round];
    const angle=i=>2*i-14,mean=j=>2.25+j/4;
    const depths=([i,j])=>{
      const d=130*Math.sin(angle(i)*rad)/16;
      return [mean(j)-d,mean(j)+d];
    };
    // The liquid reservoirs are thermostatted. The isothermal probe
    // picks up 0.8 W/K per immersed cm and loses no heat elsewhere.
    const reading=a=>{
      const [r,s]=depths(a),temperature=(r*hot+s*cool)/(r+s);
      return [temperature,.8*r*(hot-temperature)];
    };
    const [aim,flux]=reading(example).map(q=>val(q,2));
    const hinge=j=>47+4*j;
    const end=(i,j,k)=>polar(238,hinge(j),130,(k?0:pi)+angle(i)*rad);
    const live=a=>depths(a).map(v=>val(v,3)).join(" / ")+" cm";
    return {
      ask:"二つの容器を元の湯温 "+hot+"°C と混合後の "+cool+"°C に保つ。中央の支柱を上下させ、右端を傾けてフィンの深さを変えよう。センサーの定常温度は "+aim+" ± 0.2°C、左から右への伝熱は "+flux+" ± 0.4 W。",
      hint:"センサー全体は同温で、外へは放熱しない。水に浸る部分 1 cm 当たり、温度差 1°C で 0.8 W 伝わる。定常時は両側で同じ熱流になる。温度差から深さの比、伝熱量から長さの合計を探ろう。",
      axes:[axis("支柱の傾き",14,7,k=>angle(k)+"°"),axis("フィンの平均深さ",9,0,k=>u(mean(k),"cm"))],
      example,
      grips:([i,j])=>[rail(0,points(14,k=>end(k,j,1)),gold),rail(1,points(9,n=>[238,hinge(n)]),mint)],
      draw([i,j],t){
        const y=hinge(j),q=depths([i,j]),a=end(i,j,0),b=end(i,j,1);
        for(let k=0;k<2;k++){
          const [x,h]=k?b:a,col=k?blue:red;
          R(x-62,122,124,106,k?"#153d55":"#482c31","none",2);
          P([[x-62,114],[x-62,228],[x+62,228],[x+62,114]],dim,2.6);
          L(x-62,122,x+62,122,col,2.5);
          L(x,h,x,122+16*q[k],steel,14);
          L(x,122,x,122+16*q[k],col,8);
          for(let n=1;n<=6;n++)L(x+11,122+16*n,x+19,122+16*n,dim,1.7);
          W(k?429:45,36,u(k?cool:hot,"°C"),col,16);
        }
        scale(215,hinge(0),215,hinge(9),9,3,7);
        L(238,27,238,96,steel,10);L(...a,...b,ink,5);
        C(238,y,7,mint);C(...b,7,gold);
        for(let k=0;k<5;k++){
          const f=(k+t)/5;
          C(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,3,k<3?red:blue);
        }
        W(238,148,"◎",gold,20);
        W(238,174,u(aim,"°C"),ink,17);
        W(238,201,u(flux,"W"),gold,17);
      },
      live,
      judge(a){
        const [T,P]=reading(a),ok=near(T,aim,.2)&&near(P,flux,.4);
        return liveResult(ok,u(T,"°C",digits(T,aim,.2,3))+" · "+u(P,"W",digits(P,flux,.4,3)),ok?
          "温度が定常でも熱は流れる。両方を同じ倍率で深くすると、温度は変わらず伝熱量が増える。":
          !near(T,aim,.2)?(T>aim?"高すぎる。右のフィンを深くし、冷たい水に触れる面積を増やそう。":"低すぎる。左を深くし、高温側の影響を強めよう。"):
          P>flux?"温度は近いが熱が流れすぎる。支柱を上げ、深さの比を保とう。":"温度は近いが熱の流れが少ない。支柱を下げ、深さの比を調整しよう。");
      }
    };
  });

  kit.consequence.add("heat-conduction","熱のブリッジで流れが止まる接点",c=>{
    const {x:lead,ys:[power]}=c.anchor;
    const node=100-power*lead/4;
    const target=[11.4,10,8.9][c.round],X=i=>-5+i/2,Y=j=>1+j/2;
    // A second chain is assembled from straight copper straps. The
    // bridge compares temperatures without exchanging heat at balance.
    function heat([i,j]){
      const x=X(i),y=Y(j),a=Math.hypot(x,y),b=Math.hypot(24-x,y);
      return [320/(a+b),100-80*a/(a+b)];
    }
    function error(a){
      const [p,T]=heat(a);return Math.max(Math.abs(p-target)/.27,Math.abs(T-node)/1.1);
    }
    const best=optimum(two(58,32),a=>-error(a)),pt=(i,j)=>[120+8*X(i),68+8*Y(j)];
    const live=([i,j])=>"("+sign(X(i))+", "+Y(j)+") cm";
    return {
      ask:"元の 2 本の棒の左端を 100°C、右端を 20°C に保つ。別に伸縮する銅帯 2 本を張り、両端を 24 cm 離す。接点を動かし、両接点の温度差を 1.1°C 以内にしよう。銅帯の伝熱率の目標は "+target+" ± 0.27 W。",
      hint:"元の左の棒の熱伝導率は 400。実測の伝熱率に左の長さ（cm）を掛けて 4 で割ると左の温度降下になる。新しい銅帯 2 本は熱伝導率 400、断面積 1 cm²。銅帯を伝わる熱は 320 を全長で割った値。平衡時は接点が同温になる。",
      axes:[axis("左端からの水平位置",58,52,k=>u(X(k),"cm")),axis("接点の下向き位置",32,1,k=>u(Y(k),"cm"))],
      example:best,
      grips:()=>[{...pad(0,1,mesh(58,32,pt),gold),reach:28}],
      draw([i,j],t){
        const [x,y]=pt(i,j),[,T]=heat([i,j]),z=120+192*lead/(lead+c.anchor.z);
        for(let n=0;n<=32;n+=4)L(80,76+4*n,312,76+4*n,steel,1.3);
        for(let n=2;n<=58;n+=8)L(80+4*n,76,80+4*n,204,steel,1.2);
        for(const [px,col] of [[120,red],[312,blue]])L(px,29,px,68,col,6);
        L(120,29,z,29,gold,9);L(z,29,312,29,steel,9);C(z,29,5,ink);
        L(z,29,x,y,dim,1.7,true);
        L(120,68,x,y,gold,5);L(x,y,312,68,gold,5);
        for(const [u,v] of [[120,68],[312,68]])C(u,v,5,ink);
        for(let n=0;n<4;n++){
          const f=(n+t)/4;
          C(120+(x-120)*f,68+(y-68)*f,3,red);C(x+(312-x)*f,y+(68-y)*f,3,blue);
        }
        W(53,30,"100°C",red,17);W(395,30,"20°C",blue,17);
        W(217,227,"24 cm",dim,16);
        C(404,111,44,bg,steel,4);
        const angle=clamp((T-node)/30,-1,1);
        A(404,111,...polar(404,111,35,-pi/2+1.3*angle),mint,3);
        W(404,55,"0",mint,16);
        W(350,103,"−",blue,16);W(459,103,"+",red,16);
        W(403,183,u(power,"W"),ink,17);
        W(403,214,"◎ "+u(target,"W"),gold,16);
      },
      live,
      judge(a){
        const [p,T]=heat(a),ok=error(a)<=1+1e-8;
        return liveResult(ok,"ΔT = "+sign(T-node,digits(T-node,0,1.1,3))+"°C · "+u(p,"W",digits(p,target,.27,3)),ok?
          "両経路の熱抵抗の比が同じなら接点間の温度差はない。つり合っても経路ごとの伝熱率は異なり得る。":
          !near(T,node,1.1)?(T>node?"新しい接点が熱い。全長に対する左の長さの割合を増やそう。":"新しい接点が冷たい。左の長さの割合を減らそう。"):
          p>target?"温度差は近いが銅帯の伝熱率が大きい。銅帯を長くしよう。":"温度差は近いが銅帯の伝熱率が小さい。全長を短くしてつり合わせよう。");
      }
    };
  });

  kit.consequence.add("four-stroke-engine","単気筒エンジンに振れ止めのはずみ車を付ける",c=>{
    const {x:rpm,ys:[kw,hz]}=c.anchor,W0=1000*kw/hz;
    // Uniform load, uniform drive torque only during one of four
    // equal strokes. Excess work over the power stroke is 3W/4.
    const [limit,moment]=[[6,4.6],[7,2.9],[8,5.4]][c.round];
    const radius=i=>6+i,angle=j=>15+2.5*j,omega=rpm*tau/60;
    const inertia=i=>.015+(radius(i)/100)**2;
    const surge=i=>100*(Math.sqrt(1+1.5*W0/(inertia(i)*omega*omega))-1);
    const residue=([i,j])=>radius(i)*Math.cos(angle(j)*rad)-moment;
    const valid=a=>near(residue(a),0,.35)&&surge(a[0])<=limit+1e-8;
    const best=optimum(two(14,29),a=>valid(a)?-radius(a[0]):-Infinity);
    const block=(i,j,side,f=0)=>polar(119,120,5*radius(i),side*angle(j)*rad+f*2*tau);
    const control=j=>polar(340,126,94,-angle(j)*rad);
    const live=([i,j])=>u(radius(i),"cm")+" · ±"+angle(j)+"°";
    return {
      ask:"元の回転数から仕事を始める。はずみ車の左の不釣り合い量は "+moment+" kg·cm。0.5 kg のおもり 2 個をスポークに沿って動かし、右図で対称に開く。残る不釣り合いは 0.35 kg·cm 以内、回転数のピークの増加を "+limit+"% 以内にして半径を最小にしよう。",
      hint:"出力を毎秒の仕事回数で割ると 1 サイクルの仕事になる。負荷トルクは一定、動力行程で均等に全仕事を出し、その ¾ がはずみ車の運動エネルギーの増加になる。元の慣性モーメント 0.015 kg·m² に各おもりの mr² を加える。横方向の腕はどちらも r cos θ。",
      axes:[axis("軸からおもりまで",14,11,k=>u(radius(k),"cm")),axis("片側の開き角",29,0,k=>angle(k)+"°")],
      example:best,
      grips:([i,j])=>[rail(0,points(14,k=>block(k,j,-1)),gold),rail(1,points(29,control),mint)],
      draw([i,j],t){
        const r=radius(i),q=angle(j)*rad;
        C(119,120,107,bg,steel,9);
        for(let k=0;k<12;k++)L(119,120,...polar(119,120,106,k*pi/6+2*tau*t),steel,2.2);
        C(...polar(119,120,71,pi+2*tau*t),13,red,ink,1.3);
        for(const side of [-1,1]){
          L(119,120,...block(14,j,side,t),gold,2.6);
          C(...block(i,j,side,t),10,gold,ink,1.5);
        }
        C(119,120,13,steel,ink);
        arc(340,126,94,-87.5*rad,-15*rad,dim);
        L(260,126,443,126,dim,1.5,true);
        const px=340+94*Math.cos(q);
        P([[340,126],control(j),[px,126]],mint,2.5);
        L(340,126,340+94*moment/r,126,red,4);
        W(299,32,angle(j)+"°",ink,16);
        W(284,65,r+" cm",gold,16);
        const profile=s=>Math.min(4*s,4*(1-s)/3);
        const graph=z=>[254+206*z,209-48*profile(z)];
        L(254,209,460,209,dim,1.7);
        for(let k=0;k<=4;k++)L(254+51.5*k,153,254+51.5*k,209,steel,1.4);
        P([graph(0),graph(.25),graph(1)],blue,2.1);
        C(...graph(t),4.2,ink);
        W(356,227,"ΔE · "+u(hz,"Hz"),blue,16);
      },
      live,
      judge(a){
        const residual=residue(a),peak=surge(a[0]),ok=valid(a)&&a[0]===best[0];
        return liveResult(ok,sign(residual,3)+" kg·cm · +"+val(peak,3)+"%",ok?
          "角度を開くと左右をつり合わせられるが、慣性モーメントは変わらない。おもりを外へ動かすと回転数の変動が減る。":
          peak>limit?"動力行程で回転数が上がりすぎた。二つとも外側へ動かそう。":
          !near(residual,0,.35)?(residual>0?"右側が重い。おもりの間の角度を広げよう。":"まだ左が重い。おもりを右側に寄せよう。"):
          "つり合いも回転数も合う。おもりを内側へ寄せ、角度で調整できるか試そう。");
      }
    };
  });

  kit.consequence.add("superposition","逆向きに進む二つの波を調べる",c=>{
    const {x:second,z:phase,ys:[reference]}=c.anchor,example=[[8,9],[28,19],[29,23]][c.round];
    const wavelength=[20,24,30][c.round],degree=720/wavelength;
    const center=i=>5+i/2,angle=j=>20+5*j;
    // At the origin the fields still differ by the measured phase.
    // Away from it they accumulate equal and opposite propagation phase.
    const amplitude=x=>Math.sqrt(Math.max(0,25+second*second+10*second*Math.cos((phase+degree*x)*rad)));
    const location=([i,j],side)=>center(i)+side*3*Math.cos(angle(j)*rad);
    const read=a=>[-1,1].map(k=>amplitude(location(a,k)));
    const target=read(example).map(q=>val(q,2));
    const X=x=>35+14.5*x,tip=(i,j)=>polar(X(center(i)),124,43.5,-angle(j)*rad);
    const live=([i,j])=>u(center(i),"cm")+" · "+angle(j)+"°";
    return {
      ask:"一つ目の波は右へ、二つ目は左へ進む。波長はともに "+wavelength+" cm。原点での位相差と合成振幅 "+reference+" mm は変わらない。棒の中心を動かし、緑の端を回そう。両端の x 座標で測る。青、緑の振幅を順に "+target.join("、")+" mm にしよう。許容差は各 0.16 mm。",
      hint:"緑の端の x 座標は中心に 3 cos θ cm を足し、青は引く。逆向きに進む波の位相差は x が 1 cm 増えると "+degree+"° 増す。合成振幅の 2 乗は、各振幅の 2 乗の和に、両振幅の積の 2 倍と位相差の余弦を掛けた値を足す。",
      axes:[axis("棒の中心",40,20,k=>u(center(k),"cm")),axis("緑の端の向き",28,14,k=>angle(k)+"°")],
      example,
      grips:([i,j])=>[rail(0,points(40,k=>[X(center(k)),124]),gold),rail(1,points(28,k=>tip(i,k)),mint)],
      draw([i,j],t){
        const x=X(center(i)),probe=tip(i,j);
        for(const side of [-1,1]){
          P(points(140,(_,w)=>[X(29*w),124+side*6*amplitude(29*w)]),dim,1.5);
        }
        const wave=z=>5*Math.cos(tau*t-tau*z/wavelength)+second*Math.cos(tau*t+phase*rad+tau*z/wavelength);
        P(points(140,(_,w)=>[X(29*w),124-6*wave(29*w)]),ink,2);
        L(25,124,463,124,dim,1.6,true);
        for(const s of [-1,1]){
          const [px,py]=s<0?[2*x-probe[0],248-probe[1]]:probe,col=s<0?blue:mint;
          L(px,40,px,207,col,1.5,true);
          L(x,124,px,py,col,5);
          C(px,py,7,col);
          C(px,124-6*wave(location([i,j],s)),4,col,ink,1);
        }
        C(x,124,8,gold);
        scale(X(0),210,X(29),210,29,5,7);
        for(let k=0;k<=25;k+=5)W(X(k),227,k,dim,16);
        W(448,227,"cm",ink,16);
        W(94,19,"5 mm",ink,17);
        A(147,19,207,19,blue,2.5);
        A(315,19,255,19,mint,2.5);
        W(395,19,u(second,"mm"),ink,17);
      },
      live,
      judge(a){
        const q=read(a),diff=q.map((v,k)=>v-target[k]),ok=diff.every(n=>Math.abs(n)<=.16+1e-8);
        return liveResult(ok,q.map((z,k)=>val(z,digits(z,target[k],.16,4))).join(" / ")+" mm",ok?
          "中心を動かすと両端の位相が一緒にずれる。回転すると両端の位相差が変わる。原点で打ち消し合っても全体が止まるわけではない。":
          Math.abs(diff[0])<.16?"青は近い。棒を回した後で中心を少し戻し、青の端を同じ破線上に保とう。":
          (q[0]>q[1])!==(target[0]>target[1])?"両端の強弱が逆だ。棒を反対側に傾けよう。":"両端の破線と包絡線の交点を見よう。包絡線の幅が広いほど振幅が大きい。");
      }
    };
  });

  kit.consequence.add("sound-intensity","2 列の客席に音を届ける",c=>{
    const {z:distance,ys:[level]}=c.anchor;
    const example=[[10,4],[7,20],[23,17]][c.round];
    const tilt=k=>10+2*k,direction=([i,j])=>i-j,half=([i,j])=>10+i+j;
    // D(theta) integrates to 4π over solid angle. A narrower beam
    // concentrates a fixed sound power instead of creating extra sound.
    const order=a=>Math.log(.5)/Math.log(Math.cos(half(a)*rad));
    const read=a=>{
      const n=order(a);
      return [24,-22].map((x,k)=>level+10*Math.log10(2*(n+1)*Math.cos((x-direction(a))*rad)**n/(k?2.25:1)));
    };
    const demand=read(example).map(z=>val(z,1));
    const tip=(k,d)=>polar(79,120,114,d*tilt(k)*rad);
    const live=([i,j])=>"+"+tilt(i)+"° / −"+tilt(j)+"° · n = "+val(order([i,j]),3);
    return {
      ask:"理想的な円すいホーンを付け、音源の全出力を保つ。上下の板を動かし、+24°、 "+distance+" m と −22°、 "+1.5*distance+" m の客席を順に "+demand.join("、")+" dB にしよう。許容差は各 0.35 dB。",
      hint:"元の測定は無指向性の基準。軸は両板の中央で、端の強さは軸上の半分。軸から θ ずれると強さの倍率は 2(n＋1) cosⁿθ。n は図の下で読む。さらに (元の距離／新しい距離)² を掛け、10 log₁₀ を取って元の音のレベルに足そう。",
      axes:[axis("上の板の仰角",28,1,k=>tilt(k)+"°"),axis("下の板の俯角",28,25,k=>tilt(k)+"°")],
      example,
      grips:()=>[rail(0,points(28,k=>tip(k,-1)),gold),rail(1,points(28,k=>tip(k,1)),mint)],
      draw([i,j],t){
        const a=[i,j],b=-direction(a)*rad,n=order(a);
        const p=(r,theta)=>polar(79,120,r,theta);
        L(20,120,462,120,steel,1.4,true);
        P(points(112,(_,s)=>{
          const q=(s-.5)*pi;
          return p(105*Math.cos(q)**n,b+q);
        }),blue,1.7,"#173852",true);
        for(const [k,q] of [24,-22].entries()){
          const end=p(k?275:275/1.5,-q*rad),col=k?mint:gold;
          L(79,120,...end,col,1.6,true);
          C(...end,8,steel,col);
          W(390,k?214:31,demand[k]+" dB",col,17);
          W(391,k?181:65,(k?"−22°":"+24°")+" · "+u(distance*(k?1.5:1),"m"),ink,16);
        }
        A(79,120,...p(149,b),ink,2);
        for(let h=0;h<3;h++){
          const v=12+93*((t+h/3)%1);
          arc(79,120,v,-tilt(i)*rad,tilt(j)*rad,dim,1.5);
        }
        for(const [v,col] of [[tip(i,-1),gold],[tip(j,1),mint]])L(79,120,...v,col,5);
        C(79,120,11,steel,ink);R(42,102,27,36,steel,dim,4);
        W(47,22,u(level,"dB"),ink,16);
      },
      live,
      judge(a){
        const q=read(a),diff=q.map((z,k)=>z-demand[k]),ok=diff.every(v=>Math.abs(v)<=.35+1e-8);
        return liveResult(ok,q.map((v,k)=>val(v,digits(v,demand[k],.35,3))).join(" / ")+" dB",ok?
          "ホーンを狭めると軸上の音は強まるが、軸から離れた席では弱くなる。向きと開きは別々に効く。":
          Math.abs(diff[0]-diff[1])>.7?(diff[0]>diff[1]?"上の列が相対的に強い。軸を少し下げよう。":"下の列が相対的に強い。軸を少し上げよう。"):
          "2 列の差は近い。軸を保ったまま開きを変え、両方とも目標に近づくか比べよう。");
      }
    };
  });

  kit.consequence.add("string-wave-speed","到達時間とエネルギーから弦の弾き方を再現する",c=>{
    const {z:tension,ys:[speed]}=c.anchor;
    const x=i=>20+i,h=j=>3+j;
    const elapsed=i=>20*(x(i)-50)/speed;
    const energy=([i,j])=>.05*tension*h(j)**2*(1/x(i)+1/(100-x(i)));
    const pos=Math.round(50+[-2.5,1.5,-1][c.round]*speed/20)-20;
    const amplitude=Math.round(Math.sqrt([8,10,6][c.round]/(.05*tension*(1/x(pos)+1/(100-x(pos))))));
    const example=[pos,amplitude-3];
    const aim=val(energy(example),2),delta=val(elapsed(pos),2),tolerance=val(25/speed,3);
    const X=s=>30+4.2*s,Y=z=>208-7*z,live=([i,j])=>u(x(i),"cm")+" · "+u(h(j),"mm");
    return {
      ask:"元の弦を 1 m 取り両端を固定する。1 点を上に引いて放そう。左端と右端の到達時刻の差（左−右）は "+delta+" ± "+tolerance+" ms。蓄えるエネルギーは "+aim+" mJ、許容差は 4%。図では高さを拡大している。",
      hint:"両側のパルスは元の波の速さで進む。傾きが小さければ各側の伸びは高さの 2 乗を水平距離の 2 倍で割った値。その和に張力を掛けるとエネルギーになる。長さの単位をそろえよう。",
      axes:[axis("左端からの距離",60,30,k=>u(x(k),"cm")),axis("引き上げる高さ",22,1,k=>u(h(k),"mm"))],
      example,
      grips:()=>[pad(0,1,mesh(60,22,(i,j)=>[X(x(i)),Y(h(j))]),gold)],
      draw([i,j],t){
        const u0=x(i),top=h(j);
        t*=Math.min(u0,100-u0)/100;
        function odd(s){
          const z=s<0?-s:s>100?200-s:s;
          return (z<=u0?z/u0:(100-z)/(100-u0))*(s<0||s>100?-top:top);
        }
        const y=z=>Y((odd(z-t*100)+odd(z+t*100))/2);
        R(25,188,10,32,steel,dim,3);R(445,188,10,32,steel,dim,3);
        L(30,208,450,208,dim,1.5,true);
        L(30,208,X(u0),Y(top),gold,2,true);L(X(u0),Y(top),450,208,gold,2,true);
        P(points(100,k=>[X(k),y(k)]),mint,2.4);
        // Stop at the first arrival so playback never implies a transmitted pulse.
        for(const sign of [-1,1]){
          const z=clamp(u0+sign*100*t,0,100);
          C(X(z),y(z),5,blue,ink,1.3);
        }
        C(X(u0),Y(top),7,gold,ink);
        scale(X(0),216,X(100),216,50,5,8);
        for(const b of [0,100])W(X(b),22,b?"B":"A",blue,18);
        W(240,15,u(speed,"m/s")+" · "+u(tension,"N"),ink,17);
      },
      live,
      judge(a){
        const d=elapsed(a[0]),e=energy(a),ok=near(d,delta,tolerance)&&near(e,aim,.04*aim);
        return liveResult(ok,sign(d,3)+" ms · "+u(e,"mJ",3),ok?
          "高く引くと蓄えるエネルギーが増える。固定端に近づくと同じ高さでも短い側の傾きが大きくなり、やはりエネルギーは増える。":
          !near(d,delta,tolerance)?(d>delta?"左端への到達が相対的に遅い。弾く位置を左へ寄せよう。":"左端への到達が相対的に早い。弾く位置を右へ寄せよう。"):
          e>aim?"時間差は合ったがエネルギーが大きい。少し低くしよう。":"時間差は合った。もう少し高く引こう。");
      }
    };
  });

  kit.consequence.add("seismic-triangulation","二つの観測点で一つの警報を出す",c=>{
    const {x,z:y,ys:[,dt]}=c.anchor;
    // The town is exactly 9 km from this epicentre. Two different
    // P detections are needed, so the later station sets the deadline.
    const sites=[[-2,1],[1,0],[5,0],[8,2],[9,5],[7,8],[4,9],[0,8],[-3,6],[1,4],[4,3],[4,6]];
    const labels=sites.map((_,k)=>String.fromCharCode(68+k)),wanted=[2.05,1.9,1.78][c.round];
    const eta=sites.map(([a,b])=>Math.hypot(a-x,b-y)/6);
    const baseline=([i,j])=>Math.hypot(sites[i][0]-sites[j][0],sites[i][1]-sites[j][1]);
    const early=([i,j])=>9/3-.2-Math.max(eta[i],eta[j]);
    const score=a=>a[0]===a[1]||early(a)<wanted-1e-8?-1:baseline(a);
    const best=optimum(two(11,11),score);
    const place=([u,v])=>[162+18.4*(u-x),120-18.4*(v-y)];
    const posts=sites.map(place),name=k=>labels[k]+" ("+sites[k].join(", ")+")";
    const live=a=>a.map(name).join(" — ")+" km";
    const mark=(a,k)=>{
      const p=posts[k],col=a.includes(k)?gold:blue;
      const wire=handle([0,1],...p,(old,[u,v],from)=>{
        const tip=[u+p[0]-from[0],v+p[1]-from[1]];
        const d=posts.map(([x,y])=>Math.hypot(tip[0]-x,tip[1]-y));
        const n=d.indexOf(Math.min(...d));
        return n===k||d[n]>39?old:[k,n];
      },col,{name:name(k)});
      return {...wire,targets:posts.filter((_,n)=>n!==k)};
    };
    return {
      ask:"新しい観測点 D〜O は元の座標系を使う。震央から町まで 9 km。2 点で P 波を捉えてから 0.20 s 後に警報を出す。線を引くか 2 点をタップし、警報を S 波より少なくとも "+wanted+" s 早めよう。その条件で 2 点間の直線距離を最大にする。順序は自由。",
      hint:"震央の座標と観測点から距離を求めよう。P 波は 6 km/s、S 波は 3 km/s。元の C 点の到達時間差 "+dt+" s は約 5 km に相当する。遅い方の P 波を待つので、両点が入るべき円を先に描こう。",
      axes:[choice("最初の観測点",sites.map((_,k)=>name(k)),9),choice("次の観測点",sites.map((_,k)=>name(k)),10)],
      example:best,
      grips:a=>posts.map((_,k)=>mark(a,k)),
      draw(a,t){
        R(15,7,295,226,"#132c41",steel,5);
        for(let k=-5;k<=5;k++)L(162+18.4*k,16,162+18.4*k,225,steel,1.3);
        for(let k=-5;k<=5;k++)L(23,120+18.4*k,301,120+18.4*k,steel,1.3);
        C(162,120,5,red,ink);
        C(162,120,18.4*6*(2.8-wanted)*t,"none",mint,2);
        L(...posts[a[0]],...posts[a[1]],gold,3);
        for(const [k,[x,y]] of posts.entries()){
          const c=a.includes(k)?gold:blue;
          C(x,y,9,bg,c,2);
          R(x+10.5,y-9,15,18,bg,"none",2);
          W(x+18,y,labels[k],c,16);
        }
        W(391,24,"P · 6 km/s",ink,17);
        W(391,53,"S · 3 km/s",ink,17);
        for(const [k,n] of a.entries()){
          const y=90+51*k;
          W(338,y,labels[n],gold,17);
          R(355,y-7,107,14,steel,dim,3);
          R(355,y-7,95*eta[n],14,blue,"none",2);
          L(355+95*(2.8-wanted),y-12,355+95*(2.8-wanted),y+12,mint,2.5);
        }
        W(393,187,"≥ "+u(wanted,"s"),mint,18);
        W(393,217,u(baseline(a),"km"),ink,17);
      },
      live,
      judge(a){
        const ok=near(score(a),score(best));
        if(a[0]===a[1])return liveResult(false,live(a),"同じ場所からの信号だ。別々の 2 点を選ぼう。");
        return liveResult(ok,u(early(a),"s",4)+" · "+u(baseline(a),"km",3),ok?
          "最も遠い 2 点では間に合わないこともある。間に合う範囲で震央を挟むと基線を長くしやすい。":
          early(a)<wanted?labels[eta[a[0]]>eta[a[1]]?a[0]:a[1]]+" 点では間に合わない。震央に近い地点につなぎ替えよう。":
          "警報は間に合う。同じ条件を満たす中で、もっと離れた 2 点はあるかな。");
      }
    };
  });

  kit.consequence.add("noise-barrier","一本の分岐管で二つの音を弱める",c=>{
    const {z:loss,ys:[base]}=c.anchor;
    const frequencies=[[250,400],[400,500],[500,800]][c.round];
    const extra=i=>5+i,angle=j=>2.5*j;
    // A coherent reference path taps the unattenuated signal. In this
    // ideal model only the extra round trip adds propagation phase.
    function levels([i,j]){
      const g=10**((loss-9)/20)*Math.cos(angle(j)*rad);
      return frequencies.map(f=>base+10*Math.log10(1+g*g+2*g*Math.cos(tau*f*2*extra(i)/34000)));
    }
    const highest=a=>Math.max(...levels(a));
    const best=optimum(two(45,34),a=>-highest(a)),low=highest(best);
    const X=i=>50+4*extra(i),flap=j=>polar(338,137,92,-angle(j)*rad);
    const live=([i,j])=>"x = "+u(extra(i),"cm")+" · "+angle(j)+"°";
    return {
      ask:"二つの試験音を元の遮音壁に別々に通すと、どちらも "+base+" dB。同位相で分岐し、管の折り返しを引き、右の弁を回そう。 "+frequencies.join("、")+" Hz の合成音を個別に比べ、大きい方を実現できる最小値から 0.35 dB 以内にしよう。",
      hint:"壁の減衰は "+loss+" dB。分岐管は 9 dB 減衰し、音圧をさらに cos θ 倍して 2x 余分に進む。主経路に対する音圧比を g とする。音速 340 m/s から位相差 φ を求め、元の値に 10 log₁₀(1＋g²＋2g cos φ) を足そう。",
      axes:[axis("折り返しの伸び",45,2,k=>u(extra(k),"cm")),axis("弁の角度",34,4,k=>angle(k)+"°")],
      example:best,
      grips:()=>[rail(0,points(45,k=>[X(k)+20,85]),gold),rail(1,points(34,flap),mint)],
      draw([i,j],t){
        const x=X(i),values=levels([i,j]);
        for(const [color,w] of [[steel,17],[bg,10]]){
          L(38,65,x,65,color,w);arc(x,85,20,-pi/2,pi/2,color,w);
          L(x,105,38,105,color,w);
        }
        scale(50,38,250,38,50,5,-8);
        for(let k=0;k<4;k++){
          const f=(k+t)/4;
          C(38+f*(x-38),65,3.3,blue);C(x-f*(x-38),105,3.3,mint);
        }
        A(14,65,44,65,ink,2.4);A(44,105,14,105,ink,2.4);
        C(x+20,85,5,gold);
        W(145,145,"2x = "+u(2*extra(i),"cm"),gold,17);
        arc(338,137,92,-85*rad,0,dim,2);
        L(325,137,448,137,dim,1.6,true);
        L(338,137,...flap(j),mint,6);
        C(338,137,9,steel,ink);
        W(384,18,angle(j)+"°",mint,17);
        for(const [n,v] of values.entries()){
          const y=184+32*n;
          W(59,y,u(frequencies[n],"Hz"),ink,16);
          R(113,y-7,249,14,bg,dim,3);
          R(113,y-7,249*clamp(v/80),14,n?mint:blue,"none",2);
          W(417,y,u(v,"dB",1),ink,16);
        }
      },
      live,
      judge(a){
        const q=levels(a),ok=highest(a)<=low+.35+1e-8;
        return liveResult(ok,q.map(z=>val(z,3)).join(" / ")+" dB",ok?
          "分岐管の遅れ時間は同じでも、周波数が違えば位相のずれも違う。大きい方を抑えるには折り合いが必要だ。":
          q.every(v=>v>base)?"両方とも強くなった。分岐管の音圧を下げるか、強め合う管長を変えよう。":
          frequencies[q[0]>q[1]?0:1]+" Hz の方がまだ大きい。この音を逆位相に近づけ、もう一方も確認しよう。");
      }
    };
  });

  kit.consequence.add("lens","レンズの後ろで迷光を遮る",c=>{
    const {z:p,ys:[M,length]}=c.anchor,q=length-p;
    const [first,other,w]=[[4,-2,3.5],[-4,-1,3],[2,6,2.5]][c.round];
    const d=i=>6+i,h=j=>j/2-12,X=x=>60+6.11*x,Y=y=>120-7.5*y;
    const gap=([i,j])=>{
      const f=d(i)/q,r=6*(1-f);
      return [w-Math.abs(h(j)+M*first*f)-r,Math.abs(h(j)+M*other*f)-r-w];
    };
    const possible=a=>gap(a).every(k=>k>=-1e-9);
    const example=optimum(two(39,48),a=>possible(a)?-a[0]:-Infinity);
    const live=([i,j])=>"d = "+u(d(i),"cm")+" · h = "+u(h(j),"mm");
    return {
      ask:"レンズ後方の光束に沿って半幅 "+w+" mm のスリットを動かそう。物体の高さ "+sign(first)+" mm の点 A からは全光束を通し、高さ "+sign(other)+" mm の点 B からはすべて遮る。端に接してもよい。レンズに最も近い位置を探そう。",
      hint:"全長から物体距離を引くと像距離 q。レンズ半径は 6 mm。距離 d での光束の半径は 6(1−d/q) mm、中心の高さは −倍率 × 物体の高さ × d/q。上が正。",
      axes:[axis("レンズからの距離",39,2,i=>u(d(i),"cm")),axis("開口の中心の高さ",48,24,j=>u(h(j),"mm"))],
      example,
      grips:()=>[pad(0,1,mesh(39,48,(i,j)=>[X(d(i))-15,Y(h(j))]),gold)],
      draw([i,j],t){
        const f=d(i)/q,x=X(d(i)),y=Y(h(j)),top=Y(h(j)+w),bottom=Y(h(j)-w);
        L(18,120,462,120,steel,1.6,true);
        L(X(q),4,X(q),236,dim,4);
        P(points(40,(_,a)=>[60+9*Math.cos(tau*a),120+46*Math.sin(tau*a)]),blue,2,"#204562",true);
        for(const [src,col,label] of [[other,violet,"B"],[first,mint,"A"]]){
          const image=-M*src,broken=label==="B";
          const lo=Math.max(-6,(h(j)-w-image*f)/(1-f)),hi=Math.min(6,(h(j)+w-image*f)/(1-f));
          const lit=hi-lo>1e-8;
          if(lit)for(const edge of [lo,hi])L(60,Y(edge),X(q),Y(image),col,1.2,broken);
          for(let k=-6;k<=6;k+=2){
            const v=k*(1-f)+image*f,pass=lit&&near(v,h(j),w);
            L(60,Y(k),x,Y(v),col,k%6===0?2:1,broken);
            if(pass)L(x,Y(v),X(q),Y(image),col,1.7,broken);
            if(pass||t<=f)C(X(q*t),Y(k+(image-k)*t),2.4,col);
            if(!pass)C(x,Y(v),2.5,red);
          }
          C(X(q),Y(image),5,lit?col:bg,col,2);
          W(31,broken?197:44,label,col,18);
          L(14,broken?214:61,48,broken?214:61,col,2.5,broken);
        }
        L(x,2,x,top,ink,6);
        L(x,bottom,x,238,ink,6);
        for(const v of [top,bottom])L(x-9,v,x+8,v,gold,3);
        P([[x-15,y],[x-15,top],[x,top]],gold,2);
        W(436,52,"q",blue,17);
        W(436,77,u(q,"cm"),ink,16);
      },
      live,
      judge(a){
        const [room,stop]=gap(a),ok=possible(a)&&a[0]===example[0];
        return liveResult(ok,"A "+sign(room,3)+" mm · B "+sign(stop,3)+" mm",ok?
          "A の端の光線まで通り、B の端の光線はスリットの外だ。これ以上近づけると分離できないか、光束が太すぎる。":
          room< -1e-9?"A の端が切れた。負の値は足りない幅を表す。開口が十分広いか確かめよう。":
          stop< -1e-9?"B が入っている。B から離すか、像面に近づけて光束を細くしよう。":
          "分離できた。開口をレンズに近づけ、高さを調整しよう。");
      }
    };
  });

  kit.consequence.add("double-slit","二色の光を一つの光電管で測る",c=>{
    const s=c.anchor.ys[0],delays=[15,45,135,405,1215],targets=[[50,25],[50,100],[100,25]][c.round];
    const settings=points(242,n=>points(4,i=>Math.floor(n/3**i)%3));
    const extra=a=>a.reduce((d,p,i)=>d+(p-1)*delays[i],0);
    const light=(d,w)=>100*Math.cos(pi*d/w)**2;
    const sample=a=>[600,450].map(w=>light(600*.9/s+extra(a),w));
    const fit=a=>sample(a).every((e,k)=>near(e,targets[k],2));
    const example=optimum(settings,a=>fit(a)?-a.filter(t=>t!==1).length:-Infinity);
    const xx=i=>44+64*i,yy=k=>48+39*k;
    const live=a=>"Δ = "+sign(extra(a),0)+" nm";
    return {
      ask:"中央から正の側へ 0.90 mm の位置に光電管を固定する。理想的な遅延板を左右いずれかのスリットへ滑らせよう。中央は待機位置。600、450 nm の順に照らし、それぞれの最大値に対する読みを "+targets[0]+"%、"+targets[1]+"% にしよう。許容差は各 2 ポイント。",
      hint:"600 nm の明線間隔 s から換算しよう。幾何学的な光路差は 600 × 0.90/s nm。右の板は加算、左の板は減算する。どちらの色でも総光路差 d は同じで、明るさの比は cos²(πd/λ)。",
      axes:delays.map(x=>choice(u(x,"nm"),["左のスリット","待機","右のスリット"],1)),
      example,
      grips:()=>delays.map((_,k)=>rail(k,points(2,i=>[xx(i),yy(k)]),k%2?blue:gold)),
      draw(a,t){
        for(let k=0;k<3;k++){
          R(xx(k)-18,29,36,195,k===1?bg:"#1b334c",steel,6);
          W(xx(k),14,["−","0","+"][k],ink,19);
        }
        for(let k=0;k<5;k++){
          const cy=yy(k),x=xx(a[k]),col=k%2?blue:gold;
          L(xx(0)-16,cy,xx(2)+16,cy,dim,1.7);
          for(let j=0;j<3;j++)C(xx(j),cy,3.7,bg,dim,1.5);
          R(x-16,cy-13,32,26,steel,col,3);
          for(let j=0;j<=k;j++)L(x-12+j*6,cy+10,x-12+j*6,cy+14,col,1.5);
          W(236,cy,u(delays[k],"nm"),col,16);
        }
        L(281,12,281,227,steel,2);
        for(const [k,w,col] of [[0,600,gold],[1,450,blue]]){
          const x=z=>302+51*(z+.75),y=v=>105+k*112-v*.65;
          const power=z=>light(600*z/s+extra(a),w);
          L(302,y(0),468,y(0),dim,1.5);
          L(302,y(targets[k]),468,y(targets[k]),dim,1.5,true);
          P(points(95,(_,f)=>[x(3.2*f-.75),y(power(3.2*f-.75))]),col,2.3);
          L(x(.9),y(0)+4,x(.9),y(100)-3,ink,1.8);
          C(x(.9),y(power(.9)),4+t*2,bg,col,2.5);
          W(338,18+k*112,u(w,"nm"),col,16);
          W(428,18+k*112,targets[k]+"%",ink,17);
        }
      },
      live,
      judge(a){
        const [x,y]=sample(a),ok=fit(a);
        return liveResult(ok,"600 nm · "+val(x,1)+"% / 450 nm · "+val(y,1)+"%",ok?
          "二色の位相差は違っても遅延板の組は同じ。両波長の公倍数だけ光路差を増やしても明るさは変わらない。":
          near(x,targets[0],2)?"一色目は合った。光路差を 600 nm 変えるか、同じ明線の反対側にある解を試そう。":
          "明線の周期から一色目を合わせよう。板を左から右へ移すと、光路差は表示値の 2 倍変わる。");
      }
    };
  });

  kit.consequence.add("diffraction","円を描いて中央の明るい帯を測る",c=>{
    const {ys:[width,flux]}=c.anchor;
    const x=i=>i/2-6,r=j=>3+j/2;
    const power=h=>{
      const u=tau*h/width;
      return flux*flux/100*(u===0?1:(Math.sin(u)/u)**2);
    };
    const read=([i,j])=>[0,1,-1].map(s=>power(x(i)+s*r(j)));
    const example=[Math.round([-.32,.4,-.55][c.round]*width)+12,Math.round([.7,1,1.22][c.round]*width)-6];
    const target=read(example).map(q=>val(q,1));
    const X=q=>171+9.5*q;
    const live=([i,j])=>"x = "+u(x(i),"mm")+" · r = "+u(r(j),"mm");
    return {
      ask:"光電管をスクリーン上で円運動させる。頂点をドラッグして中心の横位置と半径を調整し、12 時、3 時、9 時の読みを順に "+target.join("%、")+"% にしよう。同じ面で 100 μm のスリットの中央を 100% とし、許容差は各 1.5 ポイント。",
      hint:"12 時は中心の真上、3 時と 9 時は左右に半径分ずれる。中央の明るさは全透過光量の比の 2 乗で変わる。u＝π × 横座標 ÷ 中央の帯の半幅とすると、その場所の明るさは中央の (sin u/u)² 倍。",
      axes:[axis("中心の横位置",24,19,i=>u(x(i),"mm")),axis("走査半径",14,2,j=>u(r(j),"mm"))],
      example,
      grips:()=>[pad(0,1,mesh(24,14,(i,j)=>[X(x(i)),120-9.5*r(j)]),gold)],
      draw([i,j],t){
        const k=X(x(i)),a=9.5*r(j),pt=u=>polar(k,120,a,u*tau-pi/2);
        for(let h=-16;h<=16;h+=.5){
          const f=Math.sqrt(power(h)/power(0));
          L(X(h),12,X(h),228,"rgb("+Math.round(11+26*f)+","+Math.round(27+90*f)+","+Math.round(43+120*f)+")",4.9);
        }
        for(const s of [-1,1])L(X(s*width/2),10,X(s*width/2),230,dim,1.5,true);
        L(X(0),8,X(0),232,steel,2);
        C(k,120,a,"none",ink,2.2);
        L(k-a,120,k+a,120,ink,1.4,true);
        L(k,120,...pt(t),gold,2.5);
        C(k,120,4,bg,ink,2);
        for(const f of [.25,.75])C(...pt(f),6,bg,mint,2.5);
        C(...pt(t),4,gold);
        const curve=f=>[350+115*f,111-93*power(x(i)+r(j)*Math.sin(tau*f))/power(0)];
        L(350,111,465,111,dim,1.5);
        P(points(96,(_,f)=>curve(f)),blue,2);
        for(const f of [0,.25,.75])C(...curve(f),4,bg,mint,2);
        C(...curve(t),4,gold);
        for(const [n,k] of [12,3,9].entries()){
          W(365,140+n*34,k,mint,17);
          W(430,140+n*34,target[n]+"%",ink,17);
        }
      },
      live,
      judge(a){
        const p=read(a),k=p.findIndex((q,n)=>!near(q,target[n],1.5));
        return liveResult(k<0,p.map(q=>val(q,2)+"%").join(" / "),k<0?
          "頂点で中心軸からの距離が分かり、残りの 2 点で左右と走査範囲を区別できる。":
          k===0?"まず左右に動かそう。12 時の読みは中心軸からの距離だけで決まり、半径に依存しない。":
          "3 時と 9 時の順序を確認しよう。中心を反対側に置くと明るさが入れ替わる。暗線を越えると再び明るくなる。");
      }
    };
  });

  kit.consequence.add("optical-instruments","瞳がずれたときの眼点を探す",c=>{
    const {z:e,ys:[M,length]}=c.anchor,q=length*e/(length-e);
    const [a,b,h]=[[-6,3,.35],[4,9,.8],[-8,-3,-.6]][c.round];
    const D=i=>20+i,z=j=>14+.5*j,slopes=[a,b].map(s=>M*s/1000);
    const lost=([i,j])=>slopes.map(m=>Math.abs(h-m*(z(j)-q))+D(i)/(2*M)-2);
    const pass=a=>lost(a).every(x=>x<=1e-9);
    const example=optimum(two(50,48),a=>pass(a)?a[0]:-Infinity);
    const turn=i=>(145+5*i)*rad,point=i=>polar(86,118,67,turn(i));
    const X=d=>195+8*(d-14),Y=u=>117-14*u;
    const live=([i,j])=>"D = "+u(D(i),"mm")+" · z = "+u(z(j),"mm");
    return {
      ask:"直径 4 mm の瞳の中心の高さは "+sign(h)+" mm。二つの出射光束の傾きは、倍率にそれぞれ "+sign(a/1000,3)+"、"+sign(b/1000,3)+" を掛けた値。対物絞りを回し、目を動かそう。両方の光束が欠けずに入る最大の口径を求めよう。",
      hint:"接眼レンズの焦点距離 e、鏡筒長 L から射出瞳の距離 q＝Le/(L−e) を求める。接眼レンズから z の位置で光束中心の高さは傾き × (z−q)、半径は対物口径 D を倍率の 2 倍で割った値。",
      axes:[axis("対物口径",50,46,i=>u(D(i),"mm")),axis("目と接眼レンズの距離",48,42,j=>u(z(j),"mm"))],
      example,
      grips:()=>[rail(0,points(50,point),gold),rail(1,line(48,X(14),209,X(38),209),mint)],
      draw([i,j],t){
        const r=D(i)*.68,zEye=z(j),x=X(zEye),y=Y(h);
        C(86,118,64,bg,steel,12);
        C(86,118,57,steel,dim,1.7);
        for(let k=0;k<8;k++){
          const alpha=turn(i)*.35+k*pi/4;
          L(...polar(86,118,r,alpha),...polar(86,118,56,alpha+Math.acos(r/56)),dim,1.7);
        }
        C(86,118,r,bg,blue,2);
        for(let k=0;k<=50;k++)L(...polar(86,118,k%10?69:66,turn(k)),...polar(86,118,74,turn(k)),k%10?dim:ink,1.6);
        L(...polar(86,118,53,turn(i)),...point(i),gold,4);
        W(86,211,u(D(i),"mm"),gold,17);
        L(X(q),27,X(q),182,dim,1.7,true);
        L(184,117,423,117,steel,2,true);
        for(const [k,m] of slopes.entries()){
          const col=k?blue:gold,height=d=>m*(d-q);
          for(const n of [-1,0,1]){
            const offset=n*D(i)/(2*M);
            L(X(14),Y(height(14)+offset),x,Y(height(zEye)+offset),col,n?2:1.3,!!k);
            const d=14+t*(zEye-14);
            C(X(d),Y(height(d)+offset),2.5,col);
          }
          L(x+4+k*6,Y(height(zEye)+D(i)/(2*M)),x+4+k*6,Y(height(zEye)-D(i)/(2*M)),lost([i,j])[k]>1e-9?red:col,3.5);
        }
        L(x,48,x,y-28,mint,5);
        L(x,y+28,x,209,mint,5);
        arc(x+19,y,29,-pi/2,pi/2,dim,3);
        scale(X(14),209,X(38),209,24,4,9);
        W(318,15,"q = "+u(q,"mm",3),ink,16);
        L(187,16,210,16,gold,2.5);W(226,15,"A",gold,16);
        L(405,16,428,16,blue,2.5,true);W(444,15,"B",blue,16);
      },
      live,
      judge(a){
        const [r,s]=lost(a),ok=pass(a)&&a[0]===example[0];
        return liveResult(ok,"A "+sign(-r,digits(-r,0,0,3))+" mm · B "+sign(-s,digits(-s,0,0,3))+" mm",ok?
          "両方の光束が収まった。瞳がずれると、最適な眼点は光束の向きによっても変わる。":
          pass(a)?"両方の光束が入った。さらに絞りを開いて眼点を調整しよう。":
          "負の値は光が一部遮られたことを表す。両方の光束が瞳の中心に近い位置を探してから口径を調整しよう。");
      }
    };
  });

  kit.consequence.add("shadow-pinhole","二枚の像を重ねて奥行きを表す",c=>{
    const {x:p,z:q,ys:[size]}=c.anchor,M=size/12;
    const extra=[12,24,36][c.round],base=i=>6*(i+1),goal=[2,6,4][c.round];
    const example=[goal,Math.round(base(goal)*M*[.8,.5,.67][c.round])];
    const disparity=([i,j])=>[base(i)*M-j,base(i)*q/(p+extra)-j];
    const target=disparity(example).map(x=>val(x));
    const live=([i,j])=>"b = "+u(base(i),"mm")+" · s = "+u(j,"mm");
    const socket=k=>[26+52*(k+1),43],X=d=>247+5.3*d;
    return {
      ask:"左のカメラは固定する。取付穴をタップして平行な右のピンホールカメラを置き、右の原寸フィルムを左に引こう。近い物体は元の位置、遠い物体はさらに "+extra+" cm 後ろ。重ねたとき、左に対する右のずれを手前 A、奥 B の順に "+target.map(x=>sign(x)).join("、")+" mm にしよう。右が正、許容差は各 0.25 mm。",
      hint:"元の像の高さを 12 cm で割って手前の倍率を求める。奥の倍率は物体距離を大きくして計算する。各層のずれ＝カメラ間隔 b × その層の倍率 − 左への移動量 s。先にずれの差を比べよう。",
      axes:[axis("カメラ間隔",7,0,k=>u(base(k),"mm")),axis("右フィルムの左への移動量",36,32,k=>u(k,"mm"))],
      example,
      grips:()=>[...points(7,k=>tap(0,socket(k),gold,([,j])=>[k,j],"",false)),
        rail(1,points(36,j=>[X(-j),211]),mint)],
      draw([i,j],t){
        L(26,43,450,43,steel,12);
        for(let k=-1;k<8;k++){
          const [x,y]=socket(k),col=k<0?ink:k===i?gold:dim;
          if(k===i||k<0)R(x-19,y-14,38,28,bg,col,5);
          C(x,y,9,k===i?gold:bg,col,2);
          C(x,y,3,k===i?bg:dim);
        }
        L(26,15,socket(i)[0],15,gold,1.8);
        for(const k of [-1,i])L(socket(k)[0],9,socket(k)[0],21,gold,2);
        W(23,117,"A",gold,17);W(23,163,"B",blue,17);
        R(49,83,405,111,bg,steel,4);
        L(X(0),80,X(0),196,dim,1.5,true);
        for(const [n,d] of disparity([i,j]).entries()){
          const y=117+46*n,col=n?blue:gold,x=X(d);
          L(X(0),y,x,y,col,2);
          C(X(0),y,14,"none",ink,2.5);
          C(x,y,8,col,bg,1.8);
          C(X(0)+t*(x-X(0)),y,2.5,ink);
          const goal=X(target[n]);
          L(goal,y-21,goal,y-12,mint,3);
          L(goal,y+12,goal,y+21,mint,3);
        }
        const x=X(-j);
        box(x-17,78,228,120,mint);
        for(let k=0;k<11;k++)R(x-6+k*20,79,8,4,mint,bg,1);
        L(x,86,x,211,mint,1.5,true);
        L(x,211,X(0),211,mint,2.1);
        A(x+36,211,x+10,211,mint,2.4);
        W(364,212,"Δ = "+u(extra,"cm"),ink,17);
      },
      live,
      judge(a){
        const d=disparity(a),ok=d.every((v,k)=>near(v,target[k],.25));
        return liveResult(ok,d.map(x=>sign(x,3)).join(" / ")+" mm",ok?
          "フィルムを動かすと両方のずれが一緒に変わる。手前と奥のずれの差はカメラ間隔と倍率差だけで決まる。":
          !near(d[0]-d[1],target[0]-target[1],.5)?"二層の相対距離が違う。取付穴を替えて、ずれの差を近づけよう。":
          "二層の短い線を見よう。両方とも同じ側にずれたらフィルムを動かす。左右に分かれたらカメラ間隔を確認しよう。");
      }
    };
  });

  kit.consequence.add("lens-combination","斜めの線にもピントを合わせる",c=>{
    const P0=c.anchor.ys[0],power=j=>1+.25*j;
    const meridians=[0,90,45],example=[[7,2],[24,8],[13,11]][c.round];
    const scan=([i,j])=>meridians.map(a=>P0+power(j)*Math.sin((a-5*i)*rad)**2);
    const target=scan(example).map(x=>val(x));
    // Each seat lies on its true optical meridian. Stagger consecutive
    // holes across three radii to separate fingers on a small display.
    const pivot=[173,166],slots=points(35,k=>polar(...pivot,94+27*(k%3),-5*k*rad));
    const stock=points(12,k=>[24+34*k,217]);
    const lens=k=>u(power(k),"D");
    function port(card,k){
      const [x,y]=(card?stock:slots)[k],targets=card?slots:stock;
      const change=(a,p,q)=>{
        const u=x+p[0]-q[0],v=y+p[1]-q[1];
        let best=-1,d=card?18:20;
        for(let n=0;n<targets.length;n++){
          const r=Math.hypot(u-targets[n][0],v-targets[n][1]);
          if(r<d){d=r;best=n}
        }
        return best<0?a:card?[best,k]:[k,best];
      };
      const name=card?lens(k):5*k+"°";
      return {...handle([0,1],x,y,change,card?blue:gold,{name,mark:false}),
        targets,targetRadius:card?10.5:15,portGroup:card?"glass":"axis",
        portLabel:card?"試験用円柱レンズ":"軸合わせの穴"};
    }
    const grips=[...stock.map((_,k)=>port(true,k)),...slots.map((_,k)=>port(false,k))];
    const live=([i,j])=>"θ = "+5*i+"° · C = "+u(power(j),"D");
    return {
      ask:"下段の正円柱レンズを上の軸合わせの穴へドラッグしよう。順にタップしてもよい。穴は右から反時計回りに五度刻みで、三列にずらしてある。0°、90°、45° の総屈折力を順に "+target.map(x=>sign(x)).join("、")+" D にしよう。許容差は各 0.07 D。",
      hint:"下段は円柱度数で 0.25 D 刻み。元のレンズの屈折力は全方向で同じ。正円柱レンズは軸方向に 0、軸と垂直な方向に C を加える。方向 φ での増加分は C sin²(φ−θ)。直交する二方向の増加分の和はどうなるかな。",
      axes:[axis("円柱軸",35,31,i=>5*i+"°"),axis("円柱度数",12,3,j=>u(power(j),"D"))],
      example,
      grips:()=>grips,
      draw([i,j],t){
        const a=-i*5*rad;
        for(const r of [94,121,148])arc(...pivot,r,-pi,0,steel,1.5,80);
        for(let k=0;k<36;k++){
          const phi=-k*5*rad;
          L(...polar(...pivot,79,phi),...slots[k],k%3?steel:dim,1.5);
        }
        L(...pivot,...slots[i],gold,3.2);
        for(const [k,p] of slots.entries()){
          C(...p,8,k===i?gold:bg,k%3?blue:mint,1.8);
          C(...p,k===i?3.5:1.8,k===i?bg:dim);
        }
        for(const k of [0,9,18,27]){
          const [x,y]=polar(...pivot,61,-5*k*rad);
          R(x-20,y-11,40,22,bg,"none",3);
          W(x,y,5*k+"°",ink,16);
        }
        const r=27;
        C(...pivot,r+2,"#183b57",blue,2.4);
        for(let k=-3;k<=3;k++){
          const d=7*k,h=Math.sqrt(r*r-d*d),p=polar(...pivot,d,a+pi/2);
          L(...polar(...p,-h,a),...polar(...p,h,a),k?blue:gold,k?1.8:3.6);
        }
        W(400,17,"P = "+sign(P0)+" D",ink,16);
        const X=d=>338+(d-P0)*31;
        for(const [k,d] of scan([i,j]).entries()){
          const y=60+k*48;
          W(350,y-20,meridians[k]+"°",dim,16);
          W(423,y-20,sign(target[k])+" D",ink,16);
          L(X(P0),y,X(P0+4),y,steel,7);
          L(X(P0),y,X(d),y,blue,6);
          C(X(P0+(d-P0)*t),y,3,ink);
          L(X(target[k]),y-8,X(target[k]),y+8,gold,3);
        }
        W(400,183,"C "+lens(j),blue,16);
        for(const [k,[x,y]] of stock.entries()){
          C(x,y,15,k===j?blue:"#193550",k===j?ink:steel,1.6);
          W(x,y,Math.floor(power(k))+["","¼","½","¾"][k%4],k===j?bg:ink,16);
        }
        W(462,217,"D",blue,16);
      },
      live,
      judge(a){
        const p=scan(a),fit=p.map((v,k)=>near(v,target[k],.07)),ok=fit.every(Boolean);
        return liveResult(ok,p.map((v,k)=>sign(v,digits(v,target[k],.07,3))).join(" / ")+" D",ok?
          "水平と鉛直の読みで円柱度数が決まる。斜めの読みで鏡映関係にある二つの軸を区別できる。":
          !near(p[0]+p[1],target[0]+target[1],.14)?"直交する二方向の合計が違う。円柱レンズを交換しよう。同じレンズを回しても合計は変わらない。":
          fit[0]&&fit[1]?"水平と鉛直は合うが 45° が違う。軸を鉛直線の反対側に傾けよう。":
          "屈折力の増加が小さい方向に軸を近づけよう。");
      }
    };
  });

  kit.consequence.add("photometry-inverse-square","展示板の上下の明るさを合わせる",c=>{
    const {x:h,ys:[E]}=c.anchor;
    const intensity=Math.round(E*Math.pow(h*h+4,1.5)/2);
    const dist=i=>1.5+.1*i,angle=j=>5*j-35;
    const point=(i,j,s)=>[dist(i)+s*Math.sin(angle(j)*rad),s*Math.cos(angle(j)*rad)];
    const lux=([i,j])=>{
      const a=angle(j)*rad,projection=Math.max(0,dist(i)*Math.cos(a)+h*Math.sin(a));
      return [.8,-.8].map(s=>{
        const [x,y]=point(i,j,s);
        return intensity*projection/Math.hypot(x,h-y)**3;
      });
    };
    const example=[[7,5],[23,11],[13,14]][c.round],target=lux(example).map(x=>val(x,1));
    const X=x=>39+60*x,Y=y=>170-60*y,tip=(i,j,s)=>[X(point(i,j,s)[0]),Y(point(i,j,s)[1])];
    // Grip at the end of the rigid 1.1 m normal arm. Its height
    // determines tilt uniquely. A parallel roll moves the stand.
    const support=(i,j)=>[X(dist(i))-66*Math.cos(angle(j)*rad),170-66*Math.sin(angle(j)*rad)];
    const live=([i,j])=>"d = "+u(dist(i),"m")+" · θ = "+sign(angle(j))+"°";
    return {
      ask:"光源の高さはそのままで、全方向に同じ光度とする。展示板に垂直な緑のアームをつかもう。左右で台を移動し、上下で高さ 1.6 m の板を中心のまわりに回す。上端と下端の照度は順に "+target.join("、")+" lx、許容差は 1 lx。正の角度で上端が光源から離れる。",
      hint:"元の照度に元の斜距離の 3 乗を掛け、2 m で割って光度 I を求め、整数の cd に丸める。新しい距離を板の法線方向に射影すると d cos θ＋光源の高さ sin θ。各点の照度は I と射影の積を光源までの距離の 3 乗で割った値。",
      axes:[axis("板の中心の水平距離",30,28,i=>u(dist(i),"m")),axis("展示板の仰角",16,1,j=>sign(angle(j))+"°")],
      example,
      grips:()=>[{...pad(0,1,mesh(30,16,support),mint),reach:29}],
      draw([i,j],t){
        const x=X(dist(i)),a=angle(j)*rad,v=lux([i,j]);
        L(39,Y(h),39,170,steel,5);
        L(39,170,x,170,dim,1.6,true);
        scale(X(1.5),170,X(4.5),170,30,5,7);
        for(const [k,s] of [.8,-.8].entries()){
          const [u,w]=tip(i,j,s),col=k?blue:gold;
          L(39,Y(h),u,w,col,2);
          C(39+t*(u-39),Y(h)+t*(w-Y(h)),3,col);
        }
        C(39,Y(h),13,bg,gold,3);C(39,Y(h),7,gold);
        L(x,170,x,112,dim,1.5,true);
        arc(x,170,66,145*rad,225*rad,dim,1.6);
        for(let h=0;h<17;h+=2)L(...support(i,h),...polar(x,170,61,(180+angle(h))*rad),dim,1.9);
        L(x,170,...support(i,j),mint,4);
        C(...support(i,j),6,steel,mint,2.4);
        const arm=(u,v)=>[x-u*Math.cos(a)+v*Math.sin(a),170-u*Math.sin(a)-v*Math.cos(a)];
        P([arm(0,11),arm(11,11),arm(11,0)],mint,1.8);
        R(x-10,167,20,7,steel,dim,2);
        L(...tip(i,j,.8),...tip(i,j,-.8),ink,7);
        C(...tip(i,j,-.8),6,blue,bg,1.6);
        W(197,24,"h = "+u(h,"m"),ink,17);
        for(const [n,value] of v.entries()){
          const col=n?blue:gold,y=65+78*n;
          W(417,y,u(target[n],"lx",1),col,17);
          L(376,y+23,460,y+23,steel,8);
          L(376,y+23,376+84*clamp(.5*value/target[n]),y+23,col,6);
          L(418,y+14,418,y+32,ink,2.5);
        }
      },
      live,
      judge(a){
        const p=lux(a),ok=p.every((v,n)=>near(v,target[n],1));
        return liveResult(ok,p.map(q=>val(q,2)).join(" / ")+" lx",ok?
          "同じ平面なら光源までの法線距離は同じ。両端の斜距離が違うため、照度の比は距離の 2 乗だけで考えるよりも大きくなる。":
          p[0]===0?"光が板の裏から当たる。まず光源に向けよう。":
          p[0]>target[0]&&p[1]>target[1]?"両端とも明るすぎる。板を遠ざけ、上下の差を確かめよう。":
          p[0]<target[0]&&p[1]<target[1]?"両端とも暗い。光に近づけるか面の向きを調整しよう。":
          p[0]>target[0]?"上端が相対的に明るい。上端を光源から遠ざけよう。":"下端が相対的に明るい。上端を光源に向けよう。");
      }
    };
  });

  kit.consequence.add("plane-mirror","二つの視線から鏡の奥の虚像を探す",c=>{
    const [foot,head]=c.anchor.ys,low=84-foot,high=174+head;
    const [top,base]=[[34,20],[10,48],[14,34]][c.round],marks=[high-top,low+base];
    const eyes=[[80,178],[190,90]],d=i=>20+5*i,h=j=>60+5*j;
    const hits=([i,j])=>eyes.map(([x,y])=>(d(i)*y+x*h(j))/(d(i)+x));
    const errors=a=>hits(a).map((v,k)=>v-marks[k]);
    const worst=a=>Math.max(...errors(a).map(Math.abs));
    const example=optimum(two(35,24),a=>-worst(a));
    const X=x=>243+1.05*x,Y=y=>235-1.05*y;
    const live=([i,j])=>"d = "+u(d(i),"cm")+" · h = "+u(h(j),"cm");
    return {
      ask:"同じランプが A からは鏡の上端の "+top+" cm 下、B からは鏡の下端の "+base+" cm 上に見える。鏡の奥の虚像を動かし、両方の視線が鏡を通る位置を各目印から 2 cm 以内にしよう。",
      hint:"つま先と頭頂の余裕から、鏡の下端を 84−つま先の余裕、上端を 174＋頭頂の余裕と求める。A、B の鏡までの距離と目の高さは (80,178)、(190,90) cm。目から印を通る直線を延ばし、鏡の奥で交点を探そう。",
      axes:[axis("像から鏡までの距離",35,32,i=>u(d(i),"cm")),axis("虚像の高さ",24,3,j=>u(h(j),"cm"))],
      example,
      grips:()=>[pad(0,1,mesh(35,24,(i,j)=>[X(-d(i)),Y(h(j))]),gold)],
      draw(a,t){
        const [i,j]=a,z=X(0),x=X(-d(i)),y=Y(h(j));
        L(25,235,459,235,steel,3);
        for(let tick=low;tick<=high;tick+=5)L(z,Y(tick),z+((tick-low)%10?5:9),Y(tick),dim,1.7);
        L(z,Y(low),z,Y(high),ink,4);
        L(23,y,x,y,steel,1.6,true);L(x,y,x,234,steel,1.6,true);
        for(const [n,v] of hits(a).entries()){
          const [distance,height]=eyes[n],ex=X(distance),ey=Y(height);
          const col=n?blue:mint,valid=v>=low&&v<=high,hit=Y(v),aim=Y(marks[n]);
          L(x,y,z,hit,col,1.9,true);
          L(z,hit,ex,ey,valid?col:red,2.3);
          if(valid){
            L(X(d(i)),y,z,hit,col,1.3);
            const k=t<.5?2*t:2*t-1;
            C(t<.5?X(d(i)*(1-k)):X(k*distance),t<.5?y+(hit-y)*k:hit+(ey-hit)*k,3.3,col);
          }
          R(z+3,aim-3,20,6,col,bg,1);
          C(z,hit,4.6,bg,valid?col:red,2.4);
          C(ex,ey,7,bg,col,2.4);
          C(ex,ey,2.5,col);
          W(ex+19,ey,n?"B":"A",col,18);
        }
        W(325,17,"A ↓ "+u(top,"cm"),mint,16);
        W(417,17,"B ↑ "+u(base,"cm"),blue,16);
      },
      live,
      judge(a){
        const err=errors(a),ok=worst(a)<=2+1e-9;
        return liveResult(ok,"A "+sign(err[0],2)+" cm · B "+sign(err[1],2)+" cm",ok?
          "二つの視線が鏡の奥で交わった。実際のランプは鏡の手前の同じ距離、同じ高さにある。":
          err[0]*err[1]>0?(err[0]>0?"どちらの反射点も高すぎる。虚像を下げよう。":"どちらの反射点も低すぎる。虚像を上げよう。"):
          err[0]>err[1]?"A が B より相対的に高い。虚像を鏡に近づけよう。":"A が B より相対的に低い。虚像を鏡の奥へ移そう。");
      }
    };
  });
})(window.ProbeLab);
