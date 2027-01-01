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

  kit.consequence.add("shm-energy","拿振動快照試跑環軌",c=>{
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
      ask:"在快門處脫開彈簧，讓 50 g 小車帶著實測動能從圓軌底部衝入。拉左圖圈頂、沿右圖移探頭。全程不離軌，探頭處動能 "+target[0]+" ± 4 mJ，軌道推力 "+target[1]+" ± 0.04 N。忽略摩擦，g＝10 m/s²。",
      hint:"從底部往右算 θ，爬高為 R(1−cos θ)。每升高 1 cm 少 5 mJ。向心力等於軌道推力減去 mg cos θ。先用最高點的推力不能為負，排除太大的圓。",
      axes:[axis("軌道半徑",40,40,k=>u(radius(k),"cm")),axis("探頭角度",55,0,k=>angle(k)+"°")],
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
          "高度決定剩餘動能，同樣速度在小圓上還需要更大的向心力。":
          !contact?"最高點無法保持接觸。縮小半徑，讓車能帶著速度通過頂部。":
          !near(e,target[0],4)?(e>target[0]?"探頭處還太快。讓車多爬一段再測。":"測點太高，移回較低的位置。"):
          n>target[1]?"動能達標但推力偏大。試著增大半徑再校正測點。":"推力不足。縮小半徑再重找合適的高度。");
      }
    };
  });

  kit.consequence.add("coupled-oscillators","從雙車波形找出探頭接法",c=>{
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
      ask:"只把 A 車往右拉 5 mm，兩車靜止放開。上排點選車和接線極性，沿波形拖第一個取樣點。兩筆相隔 "+delta+" s，帶號讀值依序為 "+goal.join("、")+" mm，各容許 0.08 mm。",
      hint:"實測交棒時間是半個拍週期。反相頻率扣掉 1／(2 × 交棒時間) 就是同相頻率。兩模態位移均為 2.5 cos(2πft) mm。A 取和，B 取同相減反相。接負端讀值反號。",
      axes:[choice("探頭接線",codes),axis("第一次取樣",55,1,k=>u(t(k),"s"))],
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
          "一筆位移可能對應好幾個時刻。再讀一次，就能比較前後的變化。":
          q.every((v,k)=>near(-v,goal[k],.08))?"兩筆都剛好反號。換同一台車的另一組接點。":
          near(q[0],goal[0],.08)?"第一點相合，下一點卻不同。沿著同高度找另一個方向的交點。":
          "用交棒前後的包絡先辨認是哪台車，再比較兩筆的正負與先後。");
      }
    };
  });

  kit.consequence.add("buoyancy","調平三腳浮台",c=>{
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
      ask:"將原箱改成三支等截面的直立浮筒，合計底面積和總質量不變。除儀器外的重心在 ("+cx+", "+cy+") cm。俯視拖動整批儀器，三處吃水都須在原讀數 ± 0.8 cm 內，向右、向上為正。",
      hint:"支點在 (−24,−15)、(24,−15)、(0,30) cm，中心是原點。浮筒各自由升降。吃水相等時，合重心就在中心。原來每 1 cm 吃水代表總質量 2.5 kg，扣掉儀器才是其餘質量。",
      axes:[axis("儀器水平位置",40,3,k=>u(x(k),"cm")),axis("儀器縱向位置",42,36,k=>u(y(k),"cm"))],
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
          "排水總量沒變。把合重心移到三角形的中心，三支浮筒才會一起回到原吃水。":
          out?"有浮筒會離水或淹沒。把合重心往三角形中心移。":
          Math.abs(q[1]-q[0])>1.6?(q[0]>q[1]?"左筒較深，儀器向右移。":"右筒較深，儀器向左移。"):
          q[2]>draft?"上方浮筒過深，將儀器往下移。":"上方浮筒偏淺，把儀器移向上方，再看左右差。");
      }
    };
  });

  kit.consequence.add("gas-laws","接兩個真空罐取樣",c=>{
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
      ask:"沿用原氣樣，先在原溫度接通 A 真空罐，再加接 B，整組調至 "+bath+" K。拖金、綠接頭到罐口，或先後點兩口。兩次絕對壓力依序要 "+goal.join("、")+" kPa，各容許 0.8 kPa。忽略管容積。",
      hint:"氣體沒有減少。用剛才的壓力、體積、溫度算 PV／T。第一步只多 A 的容積，第二步兩罐都連通，溫度也要換。把接頭拖到另一個接頭上可以互換。",
      axes:[choice("先接的 A 罐",volumes.map((_,k)=>label(k)),7),choice("後接的 B 罐",volumes.map((_,k)=>label(k)),3)],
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
        if(a[0]===a[1])return liveResult(false,live(a),"兩支接頭要分給不同的空罐。");
        const q=pressure(a),ok=q.every((v,k)=>near(v,goal[k],.8));
        return liveResult(ok,q.map(z=>val(z,3)).join(" / ")+" kPa",ok?
          "交換兩罐不影響最後壓力，第一個讀數卻會改變。只看總容積無法判斷接管順序。":
          !near(q[0],goal[0],.8)?(q[0]>goal[0]?"第一步壓力太高。把 A 接到更大的罐。":"第一步降壓太多，先接較小的罐子。"):
          q[1]>goal[1]?"第一步正確，換溫後壓力過高。增大兩罐總容積。":"第一步正確，第二步壓力不足。減少兩罐總容積。");
      }
    };
  });

  kit.consequence.add("phase-change","把剩冰切成四個熔斷計時片",c=>{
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
      ask:"把剩冰壓成邊長 120 mm、厚度均勻的正方形。拖動四刃交點，把四片同時加熱。從北順時針各用 55、85、65、100 W。"+test.map(n=>names[n]).join("、")+" 兩片要在 "+aim.join("、")+" s 融完，各容許 0.8 s。",
      hint:"用剛才量到的剩冰質量。三角形的底都是整條邊，質量比例等於交點到該邊的垂距除以 240 mm。每克熔化需要 334 J。座標從左下角往右、往上量。",
      axes:[axis("刀尖向右",36,15,k=>u(d(k),"mm")),axis("刀尖向上",36,18,k=>u(d(k),"mm"))],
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
          "同一條邊當底，熔化時間取決於垂距和功率。把刀尖移向一側，那片會變輕，對面會變重。":
          names[test[k]]+(diff[k]>0?" 融得太慢。把刀尖往那條邊移，減少它分到的冰。":" 提早融完。把刀尖移離這一邊，增加這片的面積。"));
      }
    };
  });

  kit.consequence.add("heat-transfer","旋轉一塊隔熱補丁",c=>{
    const {x:wall,z:lining,ys:[flux]}=c.anchor,which=c.round;
    // Parallel 0.48 m² cells. A patch adds series resistance to each
    // covered cell. Its elbow, long arm and short arm have different R.
    const maps=[["01000","02102","12011","20202","00102"],["00020","00101","02021","00220","01011"],["00001","01001","00100","10002","10220"]];
    const grid=maps[which],layers=[wall+lining,wall,lining],added=[2,1,1,.5];
    const cell=(i,j)=>+grid[j][i],labels=["雙","牆","襯"],arrows=["→","↓","←","↑"];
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
      ask:["甲棟","乙棟","丙棟"][which]+"外牆分 25 個等面積區，直紋只剩牆板，橫紋只剩保溫層，交叉紋兩層都在。拖左圖補丁轉角，轉右圖長臂。不能超出牆面，要讓散熱減少最多。",
      hint:"完整牆面散熱 "+flux+" W。每格溫差乘面積是 9.6 m²K，除以格內各層熱阻和得到散熱率。轉角補 2，長臂兩格各補 1，短臂補 0.5 m²K/W。先比較只剩單層的格子。",
      axes:[axis("轉角從左數",4,2,k=>String(k+1)),axis("轉角從上數",4,2,k=>String(k+1)),choice("長臂方向",arrows)],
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
        if(!Number.isFinite(q))return liveResult(false,live(a),"補丁越過牆邊，移回來或換個方向。");
        return liveResult(ok,u(origin,"W",3)+" → "+u(origin-q,"W",3),ok?
          "同樣的補丁，放在原熱阻較小的位置能省下更多熱。各格散熱率要分開算完再相加。":
          "比較補丁轉角下方的材料。把最厚的部分移到最會漏熱的一格，再找長臂能多蓋住的缺口。");
      }
    };
  });

  kit.consequence.add("viscosity-reynolds","只取管內的一圈液體",c=>{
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
      ask:"原管 Re＝"+re+"，取充分發展的層流。沿右側速率曲線推兩顆探頭。上半部定內緣，下半部定外緣。只取左圖兩圓間的液體，不擾動原流場。每秒取 "+target[0]+" ± 0.015 mL，截面平均速率 "+target[1]+" ± 0.035 m/s。",
      hint:"圓管半徑 500 μm。半徑比例 s 之內流過總量的 2s²−s⁴。取樣量用原流量乘外、內比例之差。再除以環形面積可得平均速率。1 mL/s 除以 1 mm² 就是 1 m/s。",
      axes:[axis("取樣內半徑",11,6,k=>u(500*inside(k),"μm",0)),axis("取樣外半徑",11,0,k=>u(500*outside(k),"μm",0))],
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
          "等面積的環帶靠近管心時取液較多。流量占比和面積占比並不相同。":
          !near(s,target[1],.035)?(s>target[1]?"液體流得太快。把取樣環移向管壁。":"液體流得太慢。把取樣環移向管心。"):
          q>target[0]?"流速接近，流量過大。讓兩圓靠攏。":"流速接近，取液太少。把環帶加寬。");
      }
    };
  });

  kit.consequence.add("continuity-hydraulic","讓液壓銷同時推動兩條槽",c=>{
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
      ask:"大活塞推直槽向左，銷帶動橫槽上升。抓銷調臂長與起始角，鬆手後臂長鎖住。終點舉力要 "+load+" ± 35 N，走完全程須升 "+lift+" ± 0.03 cm。忽略摩擦。",
      hint:"銷到軸的水平、鉛直距離為 x、y。力矩平衡時舉力乘 x＝實測推力乘 y。活塞推完，x 減去實測行程。用固定臂長和畢氏定理找新的 y。",
      axes:[axis("臂長",24,22,k=>u(arm(k),"cm")),axis("臂的起始角",15,1,k=>angle(k)+"°")],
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
          "力臂隨旋轉改變。終點力比由最後的角度決定，不能用它直接換算總行程。":
          !near(force,load,35)?(force<load?"舉力太小。把臂抬高，增加水平推力的力臂。":"舉力太大。放平一點，讓豎直力的力臂變長。"):
          h>lift?"終點舉力已合格。升得太高，可稍抬起始角並補償臂長。":"終點舉力已合格。升得太低，可稍放平起始角並補償臂長。");
      }
    };
  });

  kit.consequence.add("calorimetry-mixing","兩片浸水鰭共用一支溫度計",c=>{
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
      ask:"兩杯分別恆溫在原熱水 "+hot+"°C 和混合後 "+cool+"°C。升降中央支架，扳右端改兩片鰭的浸水深度。共用探頭須穩在 "+aim+" ± 0.2°C，從左到右傳熱 "+flux+" ± 0.4 W。",
      hint:"探頭本身等溫，不向外散熱。每浸入 1 cm，溫差每 1°C 就傳熱 0.8 W。平衡時兩片傳熱率相同。先用溫差找深度比，再用功率找總長。",
      axes:[axis("支架傾斜角",14,7,k=>angle(k)+"°"),axis("兩鰭平均深度",9,0,k=>u(mean(k),"cm"))],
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
          "探頭穩定時仍有熱通過。兩片同倍率加深，溫度不變，傳熱卻增加。":
          !near(T,aim,.2)?(T>aim?"偏熱。把右邊的鰭浸深，增加它接觸較冷液體的面積。":"偏冷。多浸左邊，讓熱端的影響變大。"):
          P>flux?"溫度接近，傳熱太快。把架子提高，再維持兩側深度的比例。":"溫度接近，熱流不足。把架子降低，微調兩側的比例。");
      }
    };
  });

  kit.consequence.add("heat-conduction","熱橋上的零流接點",c=>{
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
      ask:"原來的兩段棒從左到右接 100°C、20°C。另架兩條拉直的伸縮銅帶，端點相距 24 cm。拖接點讓兩個接點溫差不超過 1.1°C，銅帶支路傳熱率為 "+target+" ± 0.27 W。",
      hint:"原 400 棒在左，用實測功率乘其長度（cm）再除以 4 得左段溫降。兩條新銅帶也用 400、截面 1 cm²。總功率是 320 除以兩段總長。熱橋平衡時兩個接點溫度相同。",
      axes:[axis("接點相對左端向右",58,52,k=>u(X(k),"cm")),axis("接點向下",32,1,k=>u(Y(k),"cm"))],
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
          "兩條路的熱阻比例一樣，橋上就沒有溫差。即使平衡，兩路的總傳熱率仍可以不同。":
          !near(T,node,1.1)?(T>node?"新接點偏熱。增加左段在總長中所占的比例。":"新接點偏冷。讓左段占比縮小。"):
          p>target?"熱橋已接近平衡，支路功率偏高。把銅帶拉長。":"溫差接近，支路功率偏低。縮短兩段總長再配平。");
      }
    };
  });

  kit.consequence.add("four-stroke-engine","給單缸機裝防抖飛輪",c=>{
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
      ask:"從原轉速開始作功。飛輪左偏心矩 "+moment+" kg·cm。沿輪輻移兩塊 0.5 kg 配重，右圖轉開對稱角。殘餘偏心矩至多 0.35 kg·cm，峰值轉速最多增加 "+limit+"%，半徑越小越好。",
      hint:"功率除以每秒作功次數得每循環功。負載扭矩恆定，單一作功行程均勻輸出全部功，其中 ¾ 變為飛輪動能增量。原慣量 0.015 kg·m²，加兩塊 mr²。兩塊的水平力矩臂都是 r cos θ。",
      axes:[axis("配重距軸",14,11,k=>u(radius(k),"cm")),axis("單側張角",29,0,k=>angle(k)+"°")],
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
          "改張角能配平左右，不會改變轉動慣量。把配重沿輪輻往外移，轉速起伏才變小。":
          peak>limit?"作功後轉速起伏過大。把兩塊都往外移。":
          !near(residual,0,.35)?(residual>0?"右側偏重。加大兩塊的夾角。":"還是偏左。兩塊向右靠攏。"):
          "已經平衡，轉速也合格。把配重往內收，再看能否用角度補足偏心矩。");
      }
    };
  });

  kit.consequence.add("superposition","把兩支振源送往相反方向",c=>{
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
      ask:"第一列波向右、第二列向左，波長都為 "+wavelength+" cm。原點相位差不變，合振幅仍是 "+reference+" mm。移動採樣棒中心、轉綠端。兩端沿 x 取樣，藍端、綠端的振幅依序為 "+target.join("、")+" mm，各容許 0.16 mm。",
      hint:"綠端的 x 是中心加 3 cos θ cm，藍端改用減法。相向的波每走 1 cm，相位差就多 "+degree+"°。合振幅平方是兩振幅平方之和，再加兩者乘積的兩倍乘相位差的餘弦。",
      axes:[axis("棒中心",40,20,k=>u(center(k),"cm")),axis("綠端方向",28,14,k=>angle(k)+"°")],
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
          "改變中心會讓兩端的相位一起平移，旋轉採樣棒則改變兩端的相位差。原點相消也不代表全線靜止。":
          Math.abs(diff[0])<.16?"藍端已接近。轉棒後把中心移回一些，讓藍端維持在同一條虛線。":
          (q[0]>q[1])!==(target[0]>target[1])?"兩端強弱次序相反。讓採樣棒朝另一邊傾。":"看兩端虛線與包絡的交點。包絡越寬，振幅越大。");
      }
    };
  });

  kit.consequence.add("sound-intensity","把聲功率送向兩排座席",c=>{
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
      ask:"原聲源接上理想圓錐號筒，總功率不變。拖動上下兩片，讓 +24°、"+distance+" m 和 −22°、"+1.5*distance+" m 的兩排座席依序為 "+demand.join("、")+" dB，各容許 0.35 dB。",
      hint:"原量測是全方向基準。號筒軸在兩片正中，邊界功率密度是軸上的一半。偏離軸 θ 時，強度倍率為 2(n＋1) cosⁿθ，n 由圖下方讀取。再乘 (原距離／新距離)²，取 10 log₁₀ 加回原聲級。",
      axes:[axis("上片仰角",28,1,k=>tilt(k)+"°"),axis("下片俯角",28,25,k=>tilt(k)+"°")],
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
          "收窄號筒能加強軸上的聲音，離軸太遠的座位卻會變小聲。轉向和收窄的作用不同。":
          Math.abs(diff[0]-diff[1])>.7?(diff[0]>diff[1]?"上排相對太強，把軸轉低一些。":"下排相對太強，抬高號筒的中心方向。"):
          "兩排的差值已經接近。保持中心方向，改變開口大小，比較聲音是否都更接近指定值。");
      }
    };
  });

  kit.consequence.add("string-wave-speed","用到達時間和能量重現撥弦",c=>{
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
      ask:"原弦取 1 m，兩端固定。捏住一點往上撥。脈衝到左端的時間減到右端的時間要 "+delta+" ± "+tolerance+" ms。撥弦儲能 "+aim+" mJ，容許 4%。圖上高度放大。",
      hint:"兩側脈衝各以原波速前進。小斜率下，左右段多出的長度各為撥高平方除以兩倍水平長度。相加再乘原張力得到儲能，長度要先換成相同單位。",
      axes:[axis("離左端",60,30,k=>u(x(k),"cm")),axis("撥弦高度",22,1,k=>u(h(k),"mm"))],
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
          "撥得更高只會多存能量。靠近固定端時，同樣的撥高會使較短那段斜率更大，儲能也會增加。":
          !near(d,delta,tolerance)?(d>delta?"左端收到得相對太晚，把撥點移向左邊。":"左端收到得相對太早，把撥點移向右邊。"):
          e>aim?"抵達順序對了，能量太高。稍微放低撥點。":"時間差合適，增加撥高試試。");
      }
    };
  });

  kit.consequence.add("seismic-triangulation","選兩站送出同一則預警",c=>{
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
      ask:"新站 D 至 O 沿用原座標系，震央到城鎮 9 km。兩個不同站收到 P 波後再花 0.20 s 發出警報。拖線連站或點兩站，讓警報比 S 波至少早 "+wanted+" s，並盡量拉長兩站的直線距離。站序不限。",
      hint:"用原震央座標和站址求距離。P、S 每秒走 6、3 km。原 C 站的到時差 "+dt+" s 對應約 5 km。警報要等較晚收到 P 的站，所以先畫出兩站都必須在內的圓。",
      axes:[choice("第一站",sites.map((_,k)=>name(k)),9),choice("第二站",sites.map((_,k)=>name(k)),10)],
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
        if(a[0]===a[1])return liveResult(false,live(a),"兩個訊號來自同一站。需要兩座不同的測站。");
        return liveResult(ok,u(early(a),"s",4)+" · "+u(baseline(a),"km",3),ok?
          "最遠的兩站未必來得及。及時送到的站中，分居震央兩側通常能拉長基線。":
          early(a)<wanted?labels[eta[a[0]]>eta[a[1]]?a[0]:a[1]]+" 站太晚。改接到離震央近一點的站。":
          "警報來得及。現在比較同樣能及時收到的站，哪一對分得更開？");
      }
    };
  });

  kit.consequence.add("noise-barrier","用一條旁管削弱兩個音",c=>{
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
      ask:"兩個測試音各自通過原屏障都量得 "+base+" dB。接同相旁管，拉回彎、轉右圖閥片。比較 "+frequencies.join("、")+" Hz 兩次合成聲級，讓較大值離可行最低值不超過 0.35 dB。",
      hint:"屏障只減 "+loss+" dB。旁管減 9 dB，聲壓再乘 cos θ，額外走 2x。旁管對主路的聲壓比為 g。用聲速 340 m/s 求相位差 φ，原聲級加 10 log₁₀(1＋g²＋2g cos φ) 就是新聲級。",
      axes:[axis("回彎伸長",45,2,k=>u(extra(k),"cm")),axis("閥片角度",34,4,k=>angle(k)+"°")],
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
          "旁管只延遲同一段時間。兩個頻率轉過的相位卻不同，壓低最吵的一個需要折衷。":
          q.every(v=>v>base)?"兩個音都變大。先降低旁管聲壓，或換掉產生增強的管長。":
          frequencies[q[0]>q[1]?0:1]+" Hz 仍比較大。讓旁管在這個音更接近反相，同時檢查另一個音。");
      }
    };
  });

  kit.consequence.add("lens","把雜光擋在鏡頭後方",c=>{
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
      ask:"沿著鏡後的光束移動半寬 "+w+" mm 的狹縫。讓物高 "+sign(first)+" mm 的 A 點整束通過，物高 "+sign(other)+" mm 的 B 點全被擋住。擦邊可接受。找出最靠近鏡片的放法。",
      hint:"用總長減物距得像距 q。鏡片半徑 6 mm。距鏡 d 處，光束半徑為 6(1−d/q) mm，中心高度為 −放大率 × 物高 × d/q。上方為正。",
      axes:[axis("鏡後距離",39,2,i=>u(d(i),"cm")),axis("開口中心高度",48,24,j=>u(h(j),"mm"))],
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
          "A 的邊光線都能通過，B 的邊光線都在縫外。再靠近鏡片，光束就無法分開或太寬。":
          room< -1e-9?"A 的邊光線被切掉。負值是欠缺的空間，先看開口是否足夠寬。":
          stop< -1e-9?"B 侵入開口。把縫移向遠離 B 的一側，或利用靠近像面時收細的光束。":
          "兩束已隔開，試著將開口往鏡片移，再微調高度。");
      }
    };
  });

  kit.consequence.add("double-slit","讓兩色共用一顆光電管",c=>{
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
      ask:"從中央往正側 0.90 mm 固定一顆光電管。把理想延遲片滑向任一縫，中間為停放位。依次照 600、450 nm 光，讓讀數為各自峰值的 "+targets[0]+"%、"+targets[1]+"%，各容許差 2 個百分點。",
      hint:"以 600 nm 的亮紋距 s 換算。幾何光程差為 600 × 0.90/s nm。右縫的片加光程，左縫的片減光程。兩色共用總光程差 d，亮度比例為 cos²(πd/λ)。",
      axes:delays.map(x=>choice(u(x,"nm"),["左縫","停放","右縫"],1)),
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
          "兩色的相位差不同，卻共用同一組片。多加兩色波長的公倍數，明暗也相同。":
          near(x,targets[0],2)?"第一色對了。試試隔一個 600 nm 週期的光程差，或同一亮紋另一側的解。":
          "先用亮紋的週期找第一色。片從一縫移到另一縫，光程差會改變片上數字的兩倍。");
      }
    };
  });

  kit.consequence.add("diffraction","轉一圈掃過中央亮帶",c=>{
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
      ask:"光電管在螢幕上繞圈。拖頂點改變圓心左右位置及半徑，讓 12、3、9 點鐘三次取樣依序為 "+target.join("%、")+"%。以同屏 100 μm 縫的中央亮度為 100%，各容差 1.5 個百分點。",
      hint:"12 點在圓心正上方，3、9 點各向右、左偏一個半徑。中央亮度按總透光量的平方比改變。設 u＝π × 橫座標 ÷ 中央亮帶半寬，當地亮度為中央的 (sin u/u)² 倍。",
      axes:[axis("圓心水平位置",24,19,i=>u(x(i),"mm")),axis("掃描半徑",14,2,j=>u(r(j),"mm"))],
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
          "圓頂取樣定出圓心到中央軸的距離。另兩次取樣能分辨左右和掃描範圍。":
          k===0?"先左右移動。12 點只看圓心離中央軸多遠，與半徑無關。":
          "檢查 3、9 點的次序。圓心換到對側，兩端亮度就互換。遇到暗紋後亮度還會回升。");
      }
    };
  });

  kit.consequence.add("optical-instruments","給偏心瞳孔找眼點",c=>{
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
      ask:"直徑 4 mm 的眼瞳中心高 "+sign(h)+" mm。兩束出射光的斜率為放大率各乘 "+sign(a/1000,3)+"、"+sign(b/1000,3)+"。轉物鏡光圈並移動眼睛，找兩束都完整入眼時的最大口徑。",
      hint:"以目鏡焦距 e、鏡筒長 L 算出瞳距 q＝Le/(L−e)。在目鏡後 z 處，兩束光中心各高 斜率 × (z−q)，半徑都為物鏡口徑 D 除以兩倍放大率。",
      axes:[axis("物鏡口徑",50,46,i=>u(D(i),"mm")),axis("眼瞳到目鏡",48,42,j=>u(z(j),"mm"))],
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
          "眼瞳還容得下兩束光。瞳孔偏心時，最佳眼點也會隨兩束光的方向改變。":
          pass(a)?"兩束光都能通過。試著再開大光圈並微調眼點。":
          "負值表示有光被截掉。先找出兩束光都靠近瞳孔中心的位置，再調物鏡口徑。");
      }
    };
  });

  kit.consequence.add("shadow-pinhole","疊出前後兩層的視差",c=>{
    const {x:p,z:q,ys:[size]}=c.anchor,M=size/12;
    const extra=[12,24,36][c.round],base=i=>6*(i+1),goal=[2,6,4][c.round];
    const example=[goal,Math.round(base(goal)*M*[.8,.5,.67][c.round])];
    const disparity=([i,j])=>[base(i)*M-j,base(i)*q/(p+extra)-j];
    const target=disparity(example).map(x=>val(x));
    const live=([i,j])=>"b = "+u(base(i),"mm")+" · s = "+u(j,"mm");
    const socket=k=>[26+52*(k+1),43],X=d=>247+5.3*d;
    return {
      ask:"左機固定。點孔座安裝平行的右針孔相機，將右機的原大底片往左拖。近物仍在原處，遠物多退 "+extra+" cm。疊好後，右片相對左片的偏移近 A、遠 B 各要 "+target.map(x=>sign(x)).join("、")+" mm，向右為正，各容許 0.25 mm。",
      hint:"用剛才的像高除以 12 cm 得近物放大率。遠物放大率要換用較大的物距。各層偏移＝機距 b × 該層放大率 − 左移量 s。先比較兩層的差。",
      axes:[axis("兩機間距",7,0,k=>u(base(k),"mm")),axis("右片左移量",36,32,k=>u(k,"mm"))],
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
          "底片平移會讓兩個偏移一起改變。近遠偏移的差只由機距與放大率差決定。":
          !near(d[0]-d[1],target[0]-target[1],.5)?"兩層的相對距離不合。換一個孔座，先讓偏移差接近。":
          "對照兩層的短線標記。若都偏向同一邊，直接移底片。若一左一右，重查機距。");
      }
    };
  });

  kit.consequence.add("lens-combination","讓斜線也能合焦",c=>{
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
        portLabel:card?"柱鏡試片":"軸向卡槽"};
    }
    const grips=[...stock.map((_,k)=>port(true,k)),...slots.map((_,k)=>port(false,k))];
    const live=([i,j])=>"θ = "+5*i+"° · C = "+u(power(j),"D");
    return {
      ask:"從下排把一片正柱鏡拖到上方的軸向孔，也能依序點兩處。孔位從右起逆時針每隔五度，三排交錯。要求 0°、90°、45° 三方向的總屈光度依序為 "+target.map(x=>sign(x)).join("、")+" D，各容許 0.07 D。",
      hint:"下排標示柱鏡的屈光度，每格相差 0.25 D。原鏡組的屈光度在各方向相同。正柱鏡在軸向不加度數，在垂直軸向加 C。方向 φ 的增加量是 C sin²(φ−θ)。兩個垂直方向的增加量合起來是多少？",
      axes:[axis("柱鏡軸向",35,31,i=>5*i+"°"),axis("柱鏡強度",12,3,j=>u(power(j),"D"))],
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
          "水平和鉛直方向決定柱鏡強度。斜方向的讀值讓互為鏡像的兩個軸向不再混淆。":
          !near(p[0]+p[1],target[0]+target[1],.14)?"互相垂直的兩個讀數合計不符。換一片柱鏡。轉動同一片不會改變總和。":
          fit[0]&&fit[1]?"水平和鉛直都對了，45° 卻不合。把鏡軸換到鉛直線的另一側試試。":
          "旋轉鏡軸，讓屈光度增加較少的方向更靠近鏡軸。");
      }
    };
  });

  kit.consequence.add("photometry-inverse-square","校準展板上緣和下緣的光",c=>{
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
      ask:"固定原燈高度，假設各方向發光強度相同。拖垂直於展板的綠色支臂。左右推底座，上下扳動讓 1.6 m 高的板繞中心轉。要求上、下緣各 "+target.join("、")+" lx，容差 1 lx。正角度讓頂端遠離燈。",
      hint:"用原照度乘原斜距的三次方再除以 2 m，還原發光強度 I，取到整數 cd。新燈距沿板面法向的正投影為 d cos θ＋燈高 sin θ。各點照度為 I 乘這段長度，除以各點至燈距的三次方。",
      axes:[axis("展板中心水平距離",30,28,i=>u(dist(i),"m")),axis("展板仰角",16,1,j=>sign(angle(j))+"°")],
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
          "同一塊板上到光源的法向距離相同。兩端斜距不同，光照的差距會比單看距離平方更大。":
          p[0]===0?"光從展板背面照過來，先轉向燈。":
          p[0]>target[0]&&p[1]>target[1]?"兩端都過亮。先把板移遠一些，再查看上下兩端的差值。":
          p[0]<target[0]&&p[1]<target[1]?"兩端都偏暗。先靠近燈或調整板面法向。":
          p[0]>target[0]?"上端相對過亮。試著把板頂轉離燈。":"下端相對過亮。試著讓板頂轉向燈。");
      }
    };
  });

  kit.consequence.add("plane-mirror","用兩條視線找鏡後的虛像",c=>{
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
      ask:"同一盞燈，A 在鏡頂往下 "+top+" cm 處看見它，B 在鏡底往上 "+base+" cm 處看見它。拖動鏡後的虛像，兩條視線在鏡上的落點要各距標記 2 cm 以內。",
      hint:"用腳尖和頭頂餘量還原鏡底 84−腳尖餘量與鏡頂 174＋頭頂餘量。A、B 的距鏡和眼高各為 (80,178)、(190,90) cm。把眼睛經標記的直線延長，在鏡後找交點。",
      axes:[axis("像到鏡面的距離",35,32,i=>u(d(i),"cm")),axis("虛像離地高度",24,3,j=>u(h(j),"cm"))],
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
          "兩個方向的視線在鏡後會合。真燈要放在鏡前等距、等高處。":
          err[0]*err[1]>0?(err[0]>0?"兩個反射點都太高，降低虛像。":"兩個反射點都太低，升高虛像。"):
          err[0]>err[1]?"A 相對 B 太高。試著把虛像拉近鏡面。":"A 相對 B 太低。試著把虛像推向鏡後更深處。");
      }
    };
  });
})(window.ProbeLab);
