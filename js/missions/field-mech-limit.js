/* Mechanics. Instruments for the second investigation, independent of saved runs. */
(function(kit) {
  "use strict";
  const {abs,cos,sin,sqrt,hypot,atan2,min,max,round,PI}=Math, fmt=kit.format;
  const range=(n,first=0,step=1)=>Array.from({length:n},(_,i)=>Number((first+i*step).toFixed(6)));
  const tick=(v,last)=>max(0,min(last,round(v)));
  const rad=degrees=>PI*degrees/180, close=(a,b)=>abs(a-b)<1e-7;
  // A grab keeps its original part even when the pointer crosses a second one.
  const from=(grab,x,y)=>[grab?.x??x,grab?.y??y];
  const fresh=grab=>!grab||grab.first;


  kit.field("projectile","隔牆分揀車",v=>{
    const [x0,w,hole]=[[8,2,18],[15,-2,10],[4.5,.5,2]][v];
    const X=z=>60+22*z,Y=z=>152-6.5*z;
    const shot=(h,u)=>{
      const t=sqrt(h/5),atWall=h-5*(4/u)**2,dx=(u-w)*t-x0;
      return {t,atWall,dx,through:abs(atWall-hole)<=.5+1e-8};
    };
    return {
      prompt:"從 x＝0 水平拋出小球。x＝4 m 的孔高 "+hole+"±0.5 m。車從 "+x0+" m 同時以 "+w+" m/s 行駛。穿孔後落點距車心須在 0.25 m 內。無風阻，g＝10 m/s²。",
      hint:"先算到牆所需時間。鉛直下落距離只和時間有關。再用落地時間算車心移到哪裡。",
      why:"相對車子的水平速度是兩者速度之差。若牆和車一起移動，到牆時間又該用哪個速度？",
      axes:[{label:"拋出高度（m）",choices:range(13,5,1.25),rail:true,start:4},{label:"初速（m/s）",choices:range(6,3),start:4}],
      gesture:"升降左側出球口，再拉長或縮短水平箭頭。",action:"投球",
      aim(x,y,z,g){
        const [u,a]=from(g,x,y);
        if(u<82)return [0,tick(((152-y)/6.5-5)/1.25,12)];
        if(u<206&&abs(a-Y((g?.values||z)[0]))<29)return [1,tick((x-60)/16-3,5)];
        return null;
      },
      judge([h,u]){
        const {atWall,dx,through}=shot(h,u);
        if(!through)return [false,atWall<0?"未抵牆就落地。增高出球口或加快初速。":"到牆高 "+fmt(atWall)+" m。"+(atWall>hole?"讓球到牆前多落一點。":"縮短飛到牆的時間或提高出球口。")];
        const ok=abs(dx)<=.25+1e-8;
        return [ok,"穿孔高 "+fmt(atWall)+" m。落點減車心位置為 "+fmt(dx)+" m。"+(ok?"已落進車廂。":dx>0?"落點偏右。":"落點偏左。")];
      },
      motion:{ms:2600,labels:["小球與車同時出發","比較水平前進量","看小球停在哪裡"]},
      draw({L,A,C,R,W,P,mint,gold,blue,red,ink,dim,steel,bg},[h,u],tested,phase=1){
        const {t,through,dx}=shot(h,u),y=Y(h),end=tested?phase*(through?t:min(t,4/u)):min(.38,t);
        const missed=tested&&phase===1&&(!through||abs(dx)>.25+1e-8);
        R(30,17,14,142,steel);R(22,y-11,42,22,blue,ink,4);C(60,y,5,bg,ink,2);
        const a=X(4),b=Y(hole);R(a-4,10,8,b-13,steel);R(a-4,b+3,8,149-b,steel);
        for(const k of [-1,1])L(a-8,b+k*3.25,a+8,b+k*3.25,gold,2);
        L(22,154,459,154,steel,2);
        const cart=(q,c)=>{R(q-7,152,14,8,c,ink,2);L(q-5.5,152,q+5.5,152,c,3);for(const d of [-5,5])C(q+d,163,3,dim);};
        cart(X(x0),blue);A(X(x0),140,X(x0)+w*22,140,blue,2);
        if(tested)cart(X(x0+w*end),gold);
        P(range(31).map(i=>{const k=end*i/30;return [X(u*k),Y(h-5*k*k)]}),missed?red:mint,2.5);
        C(X(u*end),Y(h-5*end*end),3,missed?red:mint);
        if(tested)C(X(u*end),Y(h-5*end*end),6,"none",missed?red:mint,1.6);
        A(60,y,60+16*u,y,ink,2.5);C(60+16*u,y,6,mint,bg,2);
        W(67,183,fmt(h)+" m",blue,17);W(185,183,u+" m/s",mint,17);W(352,183,"x₀ = "+x0+" m",ink,17);
      }
    };
  });

  kit.field("motion-sensor","接回移動中的回聲",v=>{
    const speed=[-34,68,-68][v],last=speed*.02;
    const X=t=>39+17.5*t,Y=d=>147-20*d;
    const echo=(t,d)=>[1000*d/t,1000*(d-last)/(20-t)];
    return {
      prompt:"感測器從 x＝0 以 "+speed+" m/s 等速移動，發聲後 20 ms 收到右側固定牆的回音。空氣靜止，聲速 340 m/s。重建折返時刻與牆的位置。",
      hint:"橫軸是時間，縱軸是位置。從起點往右上畫聲波，也從接收點逆著時間往左上畫。兩段的斜率大小應相同。",
      why:"接收點在移動，所以去回路程不相等。若直接用總時間的一半估距，會把牆算得太遠或太近？",
      axes:[{label:"折返（ms）",choices:range(11,5),rail:true,start:5},{label:"牆距（m）",choices:range(11,1.7,.34),rail:true,start:3}],
      gesture:"拖折線的轉角，讓去程與回程都符合聲速。",action:"校時",
      aim(x,y){return [[0,tick((x-39)/17.5-5,10)],[1,tick((147-y)/6.8-5,10)]];},
      judge([t,d]){
        const [a,b]=echo(t,d),ok=close(a,340)&&close(b,340);
        return [ok,"去程速率 "+fmt(a)+" m/s、回程 "+fmt(b)+" m/s。"+(ok?"兩段都符合聲速。":close(a,b)?"一起修正兩段的路程。":a>b?"去程較快，試把折返點向右移。":"回程較快，試提早折返。")];
      },
      motion:{ms:3000,labels:["聲波離開感測器","看何時遇到牆","核對回聲到達時刻"]},
      draw({L,A,C,W,mint,gold,blue,ink,dim,steel},[t,d],tested,phase=1){
        const x=X(t),y=Y(d),r=Y(last);
        L(39,21,39,183,steel,2);L(39,147,389,147,steel,2,"4 5");
        for(const k of range(11,5)){L(X(k),Y(5.1),X(k),Y(1.7),steel,1);L(X(5),Y(k*.34),X(15),Y(k*.34),steel,1);}
        A(39,Y(0),389,r,blue,3);C(389,r,4,blue);C(39,147,4,blue);
        L(39,y,394,y,gold,2,"5 4");L(39,147,x,y,tested?steel:mint,3);L(x,y,389,r,tested?steel:ink,3);C(x,y,7,gold,ink,2);
        if(tested){
          // Draw a wave at 340 m/s, even if the proposed kink implies
          // a different speed. Stop the ray at the moving receiver.
          const now=phase*20,bounce=d/.34,end=min(now,2*d/(.34+speed/1000)),up=min(bounce,end);
          L(39,147,X(up),Y(.34*up),mint,3);
          if(end>bounce)L(X(bounce),y,X(end),Y(2*d-.34*end),ink,3);
          C(X(now),Y(now*speed/1000),6,"none",blue,2);
          C(X(end),Y(end<=bounce ? .34*end : 2*d-.34*end),5,ink,mint,2);
        }
        W(221,24,t+" ms  ·  "+fmt(d)+" m",gold,17);W(429,r+6,"20 ms",blue,17);
        W(73,172,"0 ms",blue,17);
        if(tested){const [a,b]=echo(t,d);if(20*phase>=t)W(183,181,fmt(a)+" m/s",mint,17);if(phase===1)W(304,181,fmt(b)+" m/s",ink,17);}
      }
    };
  });

  kit.field("chase-and-meet","環道攝影站",v=>{
    const [u,w,lead,n]=[[5,-5,40,1],[10,5,20,2],[-5,10,15,3]][v];
    const wrap=z=>(z%60+60)%60, step=60/abs(u-w);
    const first=(u>w?lead:60-lead)/abs(u-w);
    const lap=t=>({a:wrap(u*t),b:wrap(lead+w*t),count:max(0,1+Math.floor((t-first)/step))});
    const pos=(cx,r,angle)=>[cx+r*sin(angle),100-r*cos(angle)];
    const angle=(x,y)=>atan2(x,100-y)/(2*PI)+1;
    return {
      prompt:"環道 60 m，順時針為正。甲從 0 m 以 "+u+" m/s、乙從 "+lead+" m 以 "+w+" m/s 同時等速出發。選攝影站與快門時刻，拍到第 "+n+" 次並排。",
      hint:"先看兩人每秒縮短多少弧長。再次相遇前，相對位置要多走整整一圈。最後把甲走的路程換回站號。",
      why:"每次相遇時間差固定，站點卻可能改變。要第幾次相遇才會再回到同一站？",
      axes:[{label:"站點（m）",choices:range(12,0,5),rail:true,start:2},{label:"快門（s）",choices:range(18,1),rail:true,start:7}],
      gesture:"沿左側環道移動攝影機，再轉右側秒針。",action:"快拍",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<242)return [0,round(12*angle(x-118,y))%12];
        return [1,(round(18*angle(x-358,y))+17)%18];
      },
      judge([z,t]){
        const {a,b,count}=lap(t),ok=z===a&&a===b&&count===n;
        return [ok,"甲 "+a+" m、乙 "+b+" m。已並排 "+count+" 次。"+(ok?"時刻和站點都吻合。":count>n||count===n&&a!==b?"快門太晚了。":count<n?"下一次並排還沒發生。":"移動攝影機到兩人的位置。")];
      },
      motion:{ms:4000,labels:["兩人同時起跑","沿環道數並排次數","在選定時刻拍照"]},
      draw({C,L,A,W,R,mint,gold,blue,ink,dim,steel,bg},[z,t],tested,phase=1){
        for(const r of [47,61,75])C(118,100,r,"none",steel,2);
        for(let i=0;i<12;i++)C(...pos(118,75,PI*i/6),3,dim);
        const [x,y]=pos(118,80,PI*z/30);
        R(x-11,y-8,22,16,gold,ink,3);C(x,y,5,bg,ink,1.5);
        const time=tested?phase*t:0,{a,b,count}=lap(time);
        if(tested)for(let i=0;i<count;i++){
          const angle=PI*wrap(u*(first+i*step))/30;
          C(...pos(118,41,angle),4,gold,bg,1.5);
        }
        for(const [d,r,c,s] of [[a,54,mint,u],[b,68,blue,w]]){
          const p=PI*d/30,q=pos(118,r,p),f=Math.sign(s);A(...q,...pos(118,r,p+.36*f),c,2);C(...q,6,c,bg,2);
        }
        W(118,tested?87:105,z+" m",gold,17);
        if(tested)W(118,113,"× "+count,ink,17);
        W(230,92,"0 ↑",ink,17);W(230,118,"↻ +",dim,17);
        C(358,100,80,bg,steel,3);
        for(let i=1;i<=18;i++){const k=PI*i/9;L(...pos(358,72,k),...pos(358,80,k),dim,i%3?1:3);}
        const tip=pos(358,68,PI*t/9),hand=tested?pos(358,68,PI*time/9):tip;
        L(358,100,...hand,ink,3);C(...tip,7,gold);
        if(tested)C(...hand,5,blue,ink,1.5);
        C(358,100,33,bg,steel,1);W(358,106,t+" s",ink,17);
      }
    };
  });

  kit.field("inertia","桌布捲離的一刻",v=>{
    // At a tie (u²=2aL), relative velocity vanishes exactly at the edge.
    // Require positive relative speed there to clear the point contact.
    const [a,b,goal]=[[2,2,.5],[4,2,.375],[3,1,1.5]][v];
    const stop=(l,u)=>{
      const D=u*u-2*a*l;
      if(D<1e-8)return null;
      const t=2*l/(u+sqrt(D)),w=a*t;
      return {t,w,x:w*t/2,end:w*t/2+w*w/(2*b)};
    };
    const dial=u=>rad(90*u+90);
    return {
      prompt:"桌布向右等速抽，盤視為質點。從靜止在布上加速 "+a+" m/s²，離布後在桌面減速 "+b+" m/s²。讓布尾超過盤子，盤子滑停在起點右方 "+goal+"±0.03 m 處。",
      hint:"布尾要追上盤子。把布走的距離減去盤子的位移，才是被捲走的長度。離布時的速度還會帶盤子滑一段。",
      why:"盤子有慣性，摩擦仍會改變它的速度。只增加抽布速率，摩擦作用的時間和最後的滑移會怎麼變？",
      axes:[{label:"盤到布尾（m）",choices:range(10,.125,.125),rail:true,start:v===0?4:7},{label:"捲速（m/s）",choices:range(6,.5,.5),start:1}],
      gesture:"拉左側布尾調整長度，旋轉右邊捲筒的把手。",action:"抽布",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<345)return [0,tick((177-x)/13-1,9)];
        const a=atan2(y-96,x-408)*180/PI;
        return [1,tick(((a+270)%360-45)/45,5)];
      },
      judge([l,u]){
        const q=stop(l,u);
        if(!q)return [false,"布最多相對滑過 "+fmt(u*u/(2*a))+" m 就和盤子同速。縮短布尾或加快捲筒。"];
        const ok=abs(q.end-goal)<=.03+1e-8;
        return [ok,"離布速率 "+fmt(q.w)+" m/s，推算滑停位置為 "+fmt(q.end)+" m。"+(ok?"落在標記內。":q.end>goal?"縮短盤子受布拖動的時間。":"試著增加布的作用時間。")];
      },
      motion:{ms:3400,labels:["從盤底抽布","比較布尾與盤速","核對滑停位置"]},
      draw({R,L,C,A,W,gold,mint,blue,ink,red,dim,steel,bg},[l,u],tested,phase=1){
        const q=stop(l,u),x=177-104*l,p=177+104*goal;
        R(26,119,318,18,steel,dim,4);
        const contact=q?q.t:u/a,post=q?q.w/b:.15/u;
        const t=tested?phase*(contact+post):0,slide=min(contact,t),coast=max(0,t-contact);
        const speed=a*slide-(q?b*coast:0);
        const center=177+104*(a*slide*slide/2+a*slide*coast-(q?b*coast*coast/2:0));
        const edge=min(349,x+104*u*t);
        R(edge,108,349-edge,10,blue,ink,3);
        L(177,79,177,151,dim,2,"4 4");C(edge,113,7,blue,ink,2);
        L(x,68,177,68,blue,2);L(x,63,x,78,blue,2);
        W(106,46,fmt(l)+" m",blue,17);
        R(p-4,117,8,23,gold);W(p,165,goal+" m",gold,17);
        const plate=(x,y,c)=>{R(x-23,y,46,7,c,ink,3);R(x-14,y+7,28,11,c,ink,3);};
        if(tested){
          A(177,81,min(338,177+52*a*slide*slide),81,blue,2);
          if(center<338)plate(center,q&&coast>0?100:89,q&&coast>0?mint:steel);
          else A(300,96,347,96,red,3);
          if(!q&&t>=contact)A(min(center,303),82,min(center,303)+31,82,red,3);
        }else plate(177,89,steel);
        L(348,113,365,113,blue,8);C(408,96,46,steel,blue,5);C(408,96,34,bg,dim,2);
        for(const s of range(6,.5,.5))C(408+38*cos(dial(s)),96+38*sin(dial(s)),3,ink);
        const h=408+38*cos(dial(u)),k=96+38*sin(dial(u));
        L(408,96,h,k,ink,4);C(h,k,8,gold,bg,2);C(408,96,6,ink);
        W(408,174,u+" m/s",ink,17);
        if(tested){
          const spin=u*t*104/46;
          for(let i=0;i<4;i++){
            const a=spin+i*PI/2;
            L(408+42*cos(a),96+42*sin(a),408+47*cos(a),96+47*sin(a),i?dim:mint,3);
          }
          W(262,43,fmt(speed<1e-9?0:speed)+" m/s",!q&&t>=contact?red:mint,17);
        }
      }
    };
  });

  kit.field("friction","三秒摩擦力記錄器",v=>{
    const pushes=[[4,6,2],[6,1,-2],[-7,2,5]][v],samples=[];
    let u=0;
    for(const p of pushes){
      const f=t=>abs(t)<1e-7&&abs(p)<=5?-p:-3*Math.sign(t||p);
      const a=p+f(u),stop=u*a<0?-u/a:Infinity;
      const start=u,at=t=>t<stop?start+a*t:(p+f(0))*(t-stop);
      samples.push({u,f:f(at(.5)),at,drag:t=>f(at(t))});
      u=at(1);
    }
    const X=i=>111+137*i,Y=f=>100-10*f;
    return {
      prompt:"1 kg 木塊從靜止開始，向右為正。每秒推力依次為 "+pushes.join("、")+" N。最大靜摩擦力 5 N，動摩擦力 3 N。補回每秒正中間的摩擦力。",
      hint:"先追蹤每秒開始時的速度。滑動時摩擦力反向於速度。若中途停下，再檢查推力能否讓木塊重新滑動。",
      why:"同一個推力可能對應不同的摩擦力。如果只記錄推力，還缺什麼資訊才能判定摩擦力方向？",
      axes:[.5,1.5,2.5].map(t=>({label:t+" s（N）",choices:range(11,-5),rail:true,start:5})),
      gesture:"在三格中上下畫出摩擦力。往上為正，短線標示零。",action:"回放",
      aim(x,y){return [tick((x-111)/137,2),tick((150-y)/10,10)];},
      judge(fs){
        const i=fs.findIndex((f,j)=>f!==samples[j].f);
        if(i<0)return [true,"三次摩擦力為 "+fs.join("、")+" N。已還原滑動與靜止時的讀數。"];
        return [false,"第 "+(i+1)+" 秒初速 "+samples[i].u+" m/s。"+(abs(pushes[i])<=5&&samples[i].u?"檢查是否在取樣前已經停下。":abs(pushes[i])<=5?"靜止時只需抵消推力。":"已超過靜摩擦上限，檢查滑動方向。")];
      },
      motion:{ms:3300,labels:["從靜止施力","讀第二次取樣","核對三次摩擦力"]},
      draw({L,R,C,A,W,mint,gold,ink,steel,blue,bg,dim},fs,tested,phase=1){
        for(const [i,f] of fs.entries()){
          const x=X(i),y=Y(f);
          R(x-59,43,118,116,bg,steel,6);L(x-49,100,x+49,100,dim,1.5);
          for(const s of range(11,-5))L(x-45,Y(s),x-38,Y(s),dim,1);
          if(f)L(x,100,x,y,mint,12);
          C(x,y,7,mint,ink,2);W(x,30,"F = "+pushes[i]+" N",gold,17);
          const time=3*phase-i,active=tested&&time>=0,h=min(1,max(0,time));
          if(active){
            const force=samples[i].drag(h);
            L(x-47,146,x-47+94*h,146,blue,2);
            if(force)A(x+30,100,x+30,Y(force),blue,3);
            if(h>=.5)C(x+22,Y(samples[i].f),4,ink,blue,1.5);
          }
          const label=active?(h===1?"v₀ = "+samples[i].u:"v = "+Number(samples[i].at(h).toFixed(2)))+" m/s":i+.5+" s";
          W(x,180,label,active?blue:ink,17);
        }
        W(27,58,"+",dim,17);W(27,153,"−",dim,17);
      }
    };
  });

  kit.field("atwood","半途卸下包裹",v=>{
    const [l,r,p,target]=[[3,1,5,2],[2,1,2,2],[3,2,2,1.41]][v];
    const a=10*(r+p-l)/(l+r+p),b=10*(l-r)/(l+r);
    const rise=h=>({u:sqrt(2*a*h),top:h*(1+a/b)});
    return {
      prompt:"理想滑輪左掛 "+l+" kg，右掛 "+r+" kg 加包裹 "+p+" kg。從靜止釋放，不衝擊地卸貨。卸貨速率須為 "+target+"±0.01 m/s，左側感應夾對準最高點，容許 0.01 m。g＝10 m/s²。",
      hint:"卸貨前右端較重。卸貨後繩速不突變，但加速度會反向。左端先升高和包裹下降相同的距離，接著還能升多高？",
      why:"卸貨改變了兩端的質量差和總質量。如果卸貨後兩邊等重，左端還有最高點嗎？",
      axes:[{label:"卸貨落差（m）",choices:range(10,.3,.1),rail:true,start:2},{label:"左端升幅（m）",choices:range(19,.4,.1),rail:true,start:10}],
      gesture:"升降右側卸貨叉，再移動左側感應夾。",action:"卸貨",
      aim(x,y,z,g){return from(g,x,y)[0]>240?[0,tick((y-57)/5.5-3,9)]:[1,tick((161-y)/5.5-4,18)];},
      judge([h,d]){
        const {u,top}=rise(h),ok=abs(u-target)<=.01000001&&abs(top-d)<=.01000001;
        return [ok,"卸貨時 "+fmt(u)+" m/s，左端繼續升高 "+fmt(top-h)+" m。"+(ok?"感應夾捕捉到折返。":abs(u-target)>.01000001?"先調整卸貨前的加速距離。":"感應夾要記得加上第一段升幅。")];
      },
      motion:{ms:3300,labels:["釋放兩端","包裹卸在叉上","量卸貨後的升幅"]},
      draw({L,R,W,C,A,mint,blue,gold,ink,dim,steel,bg},[h,d],tested,phase=1){
        const a=161-55*d,b=57+55*h;
        const {u,top}=rise(h),p=tested?min(1,phase*2):0,q=tested?max(0,phase*2-1):0;
        const distance=h*p*p+(top-h)*q*(2-q);
        const tip=161-55*distance,hook=57+55*distance,box=57+55*min(h,distance);
        L(240,10,240,30,steel,7);C(240,30,17,steel,ink,3);C(240,30,6,bg,dim,2);
        L(223,30,223,tip,ink,2);L(257,30,257,hook-12,ink,2);
        R(211,tip,24,17,steel,ink,4);R(245,hook-12,24,22,steel,ink,4);
        R(288,box-11,33,22,gold,ink,3);if(!q)L(269,hook,288,hook,ink,3);
        L(174,33,174,161,steel,3);L(334,57,334,134,steel,3);
        for(const [i,x,y,c] of [[-1,174,a,mint],[1,334,b,blue]]){
          if(i>0){L(x,y,x,y+13,c,4);L(x,y+13,x-49,y+13,c,4);}
          else L(x,y,x+49,y,c,4);
          R(x-8,y-10,16,20,c,ink,4);W(x+i*62,y,i<0?d+" m":h+" m",c,17);
        }
        L(173,161,199,161,dim,2,"4 3");L(321,57,360,57,dim,2,"4 3");
        if(tested){
          A(185,161,185,tip,ink,2);C(223,tip,5,bg,ink,2);
          W(377,170,fmt(u*p*(1-q))+" m/s",gold,17);
        }
      }
    };
  });

  kit.field("collision","三車兩次接力",v=>{
    const goal=[6.3,5.6,9][v],pads=range(5,.2,.2);
    const run=(e,f)=>{
      const b=5*(1+e);
      return [10-b,b*(1-f)/2,b*(1+f)/2];
    };
    return {
      prompt:"等質量甲乙丙依序排在光滑直軌上。甲以 10 m/s 右行，另兩車靜止。選兩塊恢復係數 e 的碰墊，讓丙以 "+goal+" m/s 離開，且甲不再追撞乙。",
      hint:"每次碰撞先用動量守恆，再用「分離速率＝e × 接近速率」。第二次碰完要比較甲乙各自的速度。",
      why:"兩次速度傳遞倍率的乘積不受順序影響，所以交換碰墊後丙的速度不變。甲車還會追上乙車嗎？",
      axes:["甲乙","乙丙"].map(label=>({label,choices:pads,start:0})),
      gesture:"從下排拖碰墊到兩車之間。相同材質可重複用。",action:"放車",
      aim(x,y,[e,f],g){
        const [u,a]=from(g,x,y),i=tick((u-64)/88,4);
        if(a<111||abs(u-64-88*i)>41)return null;
        return y<111?[x<240?0:1,i]:[0,pads.indexOf(e)];
      },
      judge([e,f]){
        const [a,b,c]=run(e,f),ok=close(c,goal)&&a<=b+1e-8;
        return [ok,"第二撞後甲乙丙依序為 "+[a,b,c].map(x=>fmt(x)).join("、")+" m/s。"+(ok?"車序能保持。":!close(c,goal)?"先看兩次各傳給下一車幾成速度。":"甲還比乙快，試交換碰墊。")];
      },
      motion:{ms:3300,labels:["甲車先出發","乙車接手前進","比較第二撞後車速"]},
      draw({R,L,C,W,A,ink,blue,mint,gold,dim,bg,steel},[e,f],tested,phase=1){
        const pad=(x,y,a)=>{R(x-13,y-14,26,28,steel,ink,4);for(let i=0;i<round(5*a);i++)L(x-8+4*i,y-8,x-8+4*i,y+8,gold,2);};
        L(25,95,455,95,dim,3);
        const speed=run(e,f),vB=5*(1+e),t2=5+50/vB;
        // Contact separation is 60 px of body plus the 26 px pad.
        // Stop before any possible third impact, even for soft pads.
        const time=(t2+3)*phase,between=max(0,min(time,t2)-5),after=max(0,time-t2);
        const places=tested?[64+10*min(5,time)+speed[0]*max(0,time-5),200+vB*between+speed[1]*after,336+speed[2]*after]:[80,240,400];
        const speeds=!tested||time<5?[10,0,0]:time<t2?[speed[0],vB,0]:speed;
        for(const [i,x] of places.entries()){
          R(x-30,54,60,28,i?blue:mint,ink,5);for(const s of [-19,19])C(x+s,88,6,bg,ink,2);
          const u=speeds[i];
          W(x,24,fmt(u)+" m/s",ink,17);
          if(u>0)A(x-27,42,x-27+5.4*u,42,gold,2);
        }
        if(tested){
          pad(places[1]-43,68,e);pad(places[2]-43,68,f);
        }else for(const [x,k] of [[160,e],[320,f]]){pad(x,68,k);W(x,36,k,gold,17);}
        for(const [i,a]of pads.entries()){
          const x=64+i*88;R(x-30,117,60,66,bg,steel,6);pad(x,137,a);W(x,169,a,ink,17);
        }
      }
    };
  });

  kit.field("center-of-mass","鏤空後仍能平衡",v=>{
    const holes=[[[-3,2,1],[-1,0,1]],[[2,2,2],[-1,2,1]],[[2,-1,2],[-1,1,1]]][v];
    const X=x=>150+25*x,Y=y=>100-25*y;
    const moment=(x,y,m)=>holes.reduce(([p,q],[a,b,c])=>[p-a*c,q-b*c],[-x*m,-y*m]);
    const plugs=holes.map(([x,y,m])=>"("+x+","+y+") "+m+" g").join("、");
    return {
      prompt:"均勻板中心在原點，右、上為正，每格 1 cm。已挖掉 "+plugs+"。再沖掉一塊圓片，讓剩餘板的質心回到原點。",
      hint:"每個孔都挖掉一份質量。把孔心的橫、縱座標分別乘上挖去的質量，看看還缺哪一側。",
      why:"原板質心在原點，挖去的圓片合質心也在原點，剩下的板才會平衡。若把所有孔等比例放大，這個條件還成立嗎？",
      axes:[{label:"x（cm）",choices:range(9,-4),rail:true,start:4},{label:"y（cm）",choices:range(5,-2),start:2},{label:"沖下質量（g）",choices:[1,2,3],start:1}],
      gesture:"挑右側沖頭，在板上移動圓片。深色是舊孔。",action:"試沖",
      aim(x,y,z,g){
        return from(g,x,y)[0]<294?[[0,tick((x-50)/25,8)],[1,tick((150-y)/25,4)]]:[2,tick((y-39)/52,2)];
      },
      judge([x,y,m]){
        if(holes.some(([a,b])=>a===x&&b===y))return [false,"這裡已是空孔，換個位置。"];
        const [a,b]=moment(x,y,m),ok=!a&&!b;
        return [ok,"剩餘板的 Σmx、Σmy 各為 "+a+"、"+b+" g·cm。"+(ok?"兩方向都平衡。":"往剩餘質量偏重的方向沖孔。")];
      },
      motion:{ms:3000,labels:["標出原板中心","累計兩個舊孔","試沖後看偏重方向"]},
      draw({L,R,C,A,W,bg,dim,ink,steel,mint,blue,gold,red},[x,y,m],tested,phase=1){
        R(25,25,250,150,steel,ink,4);
        for(const i of range(9,-4))L(X(i),25,X(i),175,i?dim:ink,1);
        for(const i of range(5,-2))L(25,Y(i),275,Y(i),i?dim:ink,1);
        for(const [a,b,c] of holes)C(X(a),Y(b),6*sqrt(c),bg,ink,1.5);
        const blocked=holes.some(([a,b])=>a===x&&b===y);
        const punched=tested&&phase>=.75&&!blocked;
        C(X(x),Y(y),6*sqrt(m),blocked?"none":punched?bg:mint,blocked?red:ink,2.5);
        for(const i of [1,2,3]){
          const t=39+52*(i-1);R(309,t-19,136,38,bg,i===m?mint:steel,6);
          C(347,t,6*sqrt(i),i===m?mint:dim,ink,2);W(398,t,i+" g",ink,17);
        }
        if(tested){
          let px=150,py=100;
          const sequence=blocked?holes:[...holes,[x,y,m]];
          for(const [i,[a,b,c]]of sequence.entries()){
            const f=min(1,max(0,i<2?4*phase-i:2*phase-1));
            if(f===0)continue;
            const u=px-4*a*c*f,w=py+4*b*c*f;
            C(X(a),Y(b),6*sqrt(c)+3,"none",i===2?mint:blue,1.5);
            A(px,py,u,w,i===2?mint:blue,2.5);px=u;py=w;
          }
          C(px,py,4,gold,ink,1);
          if(phase===1){
            if(blocked){L(X(x)-11,Y(y)-11,X(x)+11,Y(y)+11,red,3);L(X(x)+11,Y(y)-11,X(x)-11,Y(y)+11,red,3);}
            else if(px===150&&py===100)C(150,100,10,"none",gold,3);
            else A(150,100,px,py,gold,2.5);
          }
        }
      }
    };
  });

  kit.field("work-power","浮台上的兩條纜",v=>{
    const [u,total,condition]=[[2,0,"上纜輸入 80 W"],[-3,240,"兩纜等功率"],[1,-40,"上纜不做功"]][v];
    const power=x=>50*u*x/hypot(3,x);
    return {
      prompt:"俯視浮台沿 x 軸以 "+u+" m/s 移動。此刻位於原點，上下岸各距 3 m，兩纜張力各 50 N。調岸樁使"+condition+"，總功率 "+total+" W。",
      hint:"只看拉力在速度方向的分量。繩子斜跨 3 m 到對岸，還沿 x 軸延伸多少？哪條纜會對浮台做負功？",
      why:"垂直速度的拉力分量不改變當下的動能。若浮台速度反向，兩條纜的功率會怎麼變？",
      axes:["上岸樁 x（m）","下岸樁 x（m）"].map((label,i)=>({label,choices:range(9,-4),rail:true,start:i?6:2})),
      gesture:"沿上下河岸移動繫纜樁，觀察纜線方向。",action:"測功率",
      aim(x,y,z,g){return [from(g,x,y)[1]<100?0:1,tick((x-150)/22.5,8)];},
      judge([a,b]){
        const p=power(a),q=power(b),ok=close(p+q,total)&&close(p,[80,120,0][v]);
        return [ok,"上纜 "+fmt(p)+" W、下纜 "+fmt(q)+" W，合計 "+fmt(p+q)+" W。"+(ok?"兩個條件都成立。":"先判斷纜線沿 x 軸的分力與速度同向或反向。")];
      },
      motion:{ms:2900,labels:["看浮台行進方向","投影上纜張力","再比較下纜做功"]},
      draw({R,L,P,C,A,W,ink,steel,bg,mint,gold,blue,dim},[a,b],tested,phase=1){
        R(119,32.5,242,135,steel,bg,4);
        for(const i of range(6))L(131,55+i*18,349,55+i*18,dim,.7,"8 8");
        for(const [d,y,c]of [[a,32.5,gold],[b,167.5,mint]]){
          L(107,y,373,y,dim,8);for(const k of range(9,-4))C(240+22.5*k,y,3,bg);
          const x=240+22.5*d;L(240,100,x,y,bg,5);L(240,100,x,y,c,2.5);C(x,y,8,c,bg,2);
          W(62,y,d+" m",c,17);
          if(tested){
            const t=max(0,min(1,2*phase-(y>100?1:0))),s=60/hypot(3,d);
            const u=240+s*d,v=100+Math.sign(y-100)*3*s;
            if(t>0){
              L(240,100,u,v,ink,3);
              L(240,100,240,v,dim,1.5,"4 3");
              if(d)A(240,v,240+(u-240)*t,v,c,3);else C(240,v,4,c,ink,1);
            }
            if(t===1)W(417,y,fmt(power(d))+" W",c,17);
          }
        }
        P([[219,87],[261,87],[271,100],[261,113],[219,113],[209,100]],ink,2,bg,true);
        C(240,100,5,ink);A(240,100,240+31*u,100,blue,3);W(418,100,u+" m/s",blue,17);
      }
    };
  });

  kit.field("work-angle","畫一條等功線",v=>{
    const [a,b,level]=[[1,2,2],[-1,2,-4],[-1,-1,0]][v];
    const work=(l,r)=>[-4*a+b*l,4*a+b*r],Y=t=>100-18*t;
    return {
      prompt:"水平面每格 1 m，右、上為正。恆力的 x、y 分量為 "+a+"、"+b+" N。畫一直線，從原點移到線上任一點時，這個力都做 "+level+" J 的功。",
      hint:"各自算出到兩端時，力的 x、y 分量分別做多少功，再加起來。若兩端的總功相同，沿線移動還要做多少功？",
      why:"等功線的方向和力垂直。若把力加倍，原來這條線上的終點各對應多少功？",
      axes:["左端 y（m）","右端 y（m）"].map((label,i)=>({label,choices:range(9,-4),rail:true,start:i?5:3})),
      gesture:"從方格的一邊劃到另一邊，或直接移動兩端的圓釘。",action:"掃描",
      aim(x,y,[l,r],g){
        const [u,a]=from(g,x,y),left=u<240;
        if((x<240)!==left){
          return [[left?0:1,tick((172-a)/18,8)],[left?1:0,tick((172-y)/18,8)]];
        }
        return [left?0:1,tick((172-y)/18,8)];
      },
      judge([l,r]){
        const [p,q]=work(l,r),ok=p===q&&p===level;
        return [ok,"到左端做 "+p+" J，到右端做 "+q+" J。"+(ok?"沿線移動時做功為零。":p===q?"斜率吻合，平移這條線。":"改變斜率，先讓兩端等功。")];
      },
      motion:{ms:2600,labels:["從左端起算","掃過線段中點","核對右端的功"]},
      draw({L,A,C,W,P,bg,steel,dim,ink,gold,mint,blue},[l,r],tested,phase=1){
        const u=Y(l),w=Y(r);
        for(const i of range(9,-4)){L(168,Y(i),312,Y(i),i?steel:dim,i?1:2);L(240+18*i,28,240+18*i,172,i?steel:dim,i?1:2);}
        L(168,28,168,172,blue,2);L(312,28,312,172,blue,2);
        if(tested)P([[168,u],[240,100],[312,w]],dim,1.5);
        L(168,u,312,w,mint,3);C(168,u,7,mint,bg,2);C(312,w,7,mint,bg,2);
        C(240,100,4,ink);A(240,100,240+18*a,100-18*b,gold,3);
        W(77,100,"x = −4",blue,17);W(403,100,"x = 4",blue,17);
        W(77,62,l+" m",mint,17);W(403,62,r+" m",mint,17);
        if(tested){
          const [p,q]=work(l,r),x=168+144*phase,y=u+(w-u)*phase;
          L(240,100,x,y,ink,2.5);C(x,y,6,bg,gold,3);
          W(77,138,p+" J",ink,17);
          W(403,138,fmt(p+(q-p)*phase)+" J",phase===1?ink:gold,17);
        }
      }
    };
  });

  kit.field("angular-momentum","雙飛輪咬合",v=>{
    const [spin,loss]=[[0,12],[1,3],[-2,3]][v];
    const join=(a,b)=>[(2*a+b)/3,(a-b)**2/3];
    return {
      prompt:"兩同軸飛輪轉動慣量依序為 2、1 kg·m²。無外力矩，接合後同轉。調初轉速，讓共同角速度為 "+spin+" rad/s，損失動能 "+loss+" J。逆時針為正。",
      hint:"先用角動量守恆估共同角速度。兩輪一開始的轉速差愈大，接合時損失的動能愈多。",
      why:"摩擦使兩輪同速，角動量不變，動能卻減少。若兩輪起初同速，接合時還會損失動能嗎？",
      axes:["左輪（rad/s）","右輪（rad/s）"].map((label,i)=>({label,choices:range(9,-4),rail:true,start:i?2:5})),
      gesture:"左右拉動飛輪上緣的皮帶，左拉為正。",action:"接合",
      aim(x,y,z,g){
        const i=from(g,x,y)[0]<240?0:1;
        return [i,tick(4+(120+240*i-x)/18,8)];
      },
      judge([a,b]){
        const [w,q]=join(a,b),ok=close(w,spin)&&close(q,loss);
        return [ok,"共同角速度 "+fmt(w)+" rad/s，損失 "+fmt(q)+" J。"+(ok?"轉速和動能都吻合。":!close(w,spin)?"左輪轉速每改一格，角動量改變量是右輪的兩倍。":"改變轉速差，同時維持總角動量。")];
      },
      motion:{ms:3200,labels:["各自旋轉","摩擦交換角動量","核對共轉損失"]},
      draw({R,C,W,L,A,mint,gold,blue,ink,dim,steel,bg},[a,b],tested,phase=1){
        const [w,q]=join(a,b),f=min(1,phase/.75);
        for(const [x,u,c,n] of [[120,a,mint,2],[360,b,gold,1]]){
          const t=x-18*u;
          C(x,100,62,bg,steel,12*n);C(x,100,42,bg,c,2);
          for(let i=0;i<6;i++){
            // A constant internal clutch torque preserves 2ω₁+ω₂.
            const angle=.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w;
            const k=i*PI/3-.28*u-(tested?1.6*angle:0);
            L(x+43*cos(k),100+43*sin(k),x+60*cos(k),100+60*sin(k),dim,4);
          }
          L(x-84,29,x+84,29,dim,6);L(x,15,x,42,ink,2);
          if(t!==x)A(x,29,t,29,c,4);R(t-8,20,16,18,c,ink,3);
          W(x,86,"I = "+n,ink,17);W(x,114,(tested?Number((u+(w-u)*f).toFixed(2)):u)+" rad/s",c,17);
        }
        if(tested){
          if(f===1){W(240,83,fmt(w),blue,17);W(240,106,"rad/s",blue,17);}
          W(240,140,fmt(q*f*(2-f))+" J",ink,17);
        }
      }
    };
  });

  kit.field("cavendish-balance","消掉扭轉訊號",v=>{
    // The reference lies on the transverse axis. Both pulls act on
    // the same probe, so the moment arm cancels in their torque ratio.
    const [m,n,dir]=[[25,15,1],[25,20,-1],[16,25,0]][v];
    const ratio=(x,y)=>25*m*y/(n*hypot(x,y)**3);
    const X=x=>226+16*x,Y=y=>100-16*y;
    return {
      prompt:"俯視扭秤，水平臂末端探針在原點。每格 1 dm，右、上為正。固定球 "+n+" kg 在 (0,−5)。移動 "+m+" kg 的球，讓兩球對探針的合力"+["水平朝左","恰好為零","水平朝右"][dir+1]+"且不扭轉。",
      hint:"兩球都視為質點。先用反平方律比較引力，再把斜向引力投影到垂直秤臂的方向。只有這個分量扭轉秤臂。",
      why:"零力矩只要求垂直分量抵消。若沿秤臂的合力不為零，固定的支點要提供哪個方向的反力？",
      axes:[{label:"x（dm）",choices:range(11,-5),rail:true,start:6},{label:"y（dm）",choices:range(5,1),start:1}],
      gesture:"移動上方格網中的金球，讓秤臂不偏轉。",action:"測扭矩",
      aim(x,y){return [[0,tick((x-146)/16,10)],[1,tick((84-y)/16,4)]];},
      judge([x,y]){
        const q=ratio(x,y),ok=close(q,1)&&Math.sign(x)===dir;
        return [ok,"上、下兩球的力矩大小比為 "+fmt(q)+"。"+(ok?"垂直於秤臂的兩個分量恰好抵消。":close(q,1)?"力矩已抵消，再檢查合力方向。":q>1?"金球引力中垂直於秤臂的分量太大。":"下球的力矩仍然較大。")];
      },
      motion:{ms:3000,labels:["找兩球的引力方向","取垂直秤臂的分量","比較兩個力矩"]},
      draw({C,L,W,A,mint,gold,blue,bg,ink,steel,dim},[x,y],tested,phase=1){
        const h=X(x),k=Y(y);
        for(const i of range(11,-5))L(X(i),20,X(i),100,steel);
        for(const i of range(5,1))L(146,Y(i),306,Y(i),steel);
        L(226,100,226,180,blue,2,"4 4");L(63,100,226,100,dim,7);C(63,100,11,steel,ink,2);
        L(226,100,h,k,gold,2);C(226,100,5,ink);C(h,k,9,gold,ink,2);C(226,180,9,blue,ink,2);
        W(392,35,m+" kg",gold,17);W(392,63,"("+x+", "+y+")",ink,17);W(123,167,n+" kg",blue,17);
        if(tested){
          const q=ratio(x,y),a=39/max(1,q),f=min(1,2*phase);
          L(h,k,h+(226-h)*f,k,ink,2,"3 3");
          L(226,100,226,100+(k-100)*f,mint,3);
          if(phase>=.5){
            const step=2*phase-1;
            A(342,119,342,119-a*q*step,gold,3);
            A(342,119,342,119+a*step,blue,3);C(342,119,4,ink);
          }
          if(phase===1)W(406,119,"× "+fmt(q),mint,17);
        }
      }
    };
  });

  kit.field("reaction-time","最靠近的那一格",v=>{
    const [a,b,lag]=[[2,4,1],[3,4,1.5],[4,6,.5]][v];
    const stop=lag+12/b;
    // After the lag, separation is minimal when the two speeds match
    // again. If the lead cart stops first, clamp to the rear stop.
    const nearest=min(stop,lag*b/(b-a));
    const run=(t,r,d)=>{
      const k=max(0,min(t-d,12/r));
      return [12-r*k,12*min(t,d)+12*k-r*k*k/2];
    };
    const gain=t=>run(t,b,lag)[1]-run(t,a,0)[1];
    const X=t=>65+70*t,Y=u=>166-6*u;
    return {
      prompt:"同速 12 m/s 的兩模型車，前車立即以 "+a+" m/s² 減速，後車延遲 "+lag+" s 才以 "+b+" m/s² 減速，各自停下。標出首次最靠近的時刻，並設全程至少相隔 1 m 的最小起始空隙。",
      hint:"後車較快時空隙縮小。找兩車再次同速的時刻，若前車已停則等到後車也停。用兩條速率線下的面積差估算追近距離。",
      why:"最小空隙可能在停車前就出現。只比較兩台車最終的停車距離會漏掉哪段追近？",
      axes:[{label:"最接近（s）",choices:range(11,0,.5),rail:true,start:6},{label:"起始空隙（m）",choices:range(27,1,.5),rail:true,start:9}],
      gesture:"在速率圖上移動取樣線，再拉開上方兩車的起始空隙。",action:"重播",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        return h>=71?[0,tick((x-65)/35,10)]:[1,tick((342-x)/10-2,26)];
      },
      judge([t,d]){
        const u=run(t,b,lag)[0]-run(t,a,0)[0],ok=close(t,nearest)&&close(d-gain(nearest),1);
        const contact=d<=gain(nearest)+1e-8;
        return [ok,(contact?"兩車會碰上。以下按彼此不影響的速率圖推算。":"")+"取樣時後車減前車的速度差為 "+fmt(u)+" m/s，累計追近 "+fmt(gain(t))+" m。"+(ok?"最小空隙剛好 1 m。":!close(t,nearest)?t<nearest?"還會再靠近。":"最小空隙更早出現。":"把追近距離與必須保留的空隙相加。")];
      },
      motion:{ms:3900,labels:["前車開始減速","觀察後車追近","比較空隙與速率圖"]},
      draw({R,C,L,P,W,mint,gold,dim,steel,bg,ink,blue},[t,d],tested,phase=1){
        // The road follows the lead cart. Stop the replay at first
        // contact; sampling later on the speed plot remains hypothetical.
        let now=tested?5*phase:0;
        if(tested&&gain(min(now,nearest))>=d){
          let lo=0,hi=nearest;
          for(let j=0;j<28;j++){
            const m=(lo+hi)/2;
            if(gain(m)<d)lo=m;else hi=m;
          }
          now=hi;
        }
        const gap=max(0,d-gain(now)),x=342-gap*20;
        L(22,54,455,54,steel,3);
        for(const [i,c] of [[x,mint],[392,gold]]){
          if(i<29){P([[29,24],[14,35],[29,46]],mint,3);continue;}
          R(i-25,22,50,24,c,ink,4);for(const j of [-15,15])C(i+j,48,5,bg,dim,2);
        }
        L(max(26,x+25),35,367,35,blue,2,"3 3");W(427,69,fmt(gap)+" m",blue,17);
        for(const i of range(11))L(X(i/2),94,X(i/2),166,steel,1);
        L(65,166,415,166,dim,2);W(33,94,"12",ink,17);W(33,166,"0",ink,17);
        P([[65,94],[X(min(5,12/a)),Y(run(5,a,0)[0])],[415,Y(run(5,a,0)[0])]],gold,3);
        P([[65,94],[X(lag),94],[X(stop),166],[415,166]],mint,3);
        L(X(t),85,X(t),170,ink,2);C(X(t),85,5,ink);
        W(X(t),182,t+" s",ink,17);
        if(tested){
          const p=X(now);
          L(p,91,p,166,blue,2,"4 3");
          C(p,Y(run(now,a,0)[0]),6,gold,bg,1.5);
          C(p,Y(run(now,b,lag)[0]),4,mint,bg,1.5);
          W(218,69,"Δx = "+fmt(gain(now))+" m",ink,17);
        }
      }
    };
  });

  kit.field("table-hanger","吊籃落地後的滑行",v=>{
    // The rough strip exerts 10 N, exactly the hanging weight. Before
    // release on-strip motion is uniform. Afterwards friction brakes.
    const [h,speed]=[[.9,2],[.6,2],[1.2,1.41]][v];
    const X=x=>47+178*x;
    // Split at both strip edges and at release. Interpolate in time
    // within each half using the actual constant acceleration on each span.
    const motion=(x,y,f)=>{
      const pieces=[];
      let s=0,u=0,t=0;
      const span=(z,a)=>{
        if(z<=s)return;
        const w=sqrt(max(0,u*u+2*a*(z-s))),dt=2*(z-s)/(w+u);
        pieces.push({s,u,a,t,dt});
        t+=dt;s=z;u=w;
      };
      const valid=x<y;
      if(valid){span(min(h,x),10/3);span(min(h,y),0);}
      span(h,10/3);
      const release=t;
      if(valid&&y>h){
        span(x,0);
        span(min(y,max(x,h)+u*u/10),-5);
      }
      if(u>1e-6)span(1.8,0);
      const now=f<.5?2*f*release:release+(2*f-1)*(t-release);
      const seg=pieces.find(z=>now<=z.t+z.dt+1e-8)||pieces.at(-1);
      const dt=max(0,min(now-seg.t,seg.dt));
      return seg.s+seg.u*dt+.5*seg.a*dt*dt;
    };
    const test=(x,y)=>{
      if(y<=x)return null;
      const free=h-max(0,min(h,y)-x),u=sqrt(20*free/3);
      const stop=max(h,x)+u*u/10;
      return {u,stop};
    };
    return {
      prompt:"桌上 2 kg 車從靜止由 1 kg 吊籃牽引。籃降 "+h+" m 後著地脫鉤，車速須為 "+speed+"±0.01 m/s。只在貼帶處有 10 N 滑動阻力，讓車剛好停在帶尾。理想滑輪，g＝10 m/s²。",
      hint:"吊籃在空中時，貼帶阻力可恰好抵消吊籃重量。吊籃落地後只剩車在滑行。何時開始減速？",
      why:"籃子落地，車的速度不突變，但系統中有動能的質量改變了。若貼帶晚一點開始，落地速率一定更快嗎？",
      axes:[{label:"帶頭（m）",choices:range(15,.1,.1),rail:true,start:3},{label:"帶尾（m）",choices:range(17,.2,.1),rail:true,start:6}],
      gesture:"沿桌面由左往右鋪帶，從按下處鋪到放手處。",action:"放籃",
      aim(x,y,z,g){
        const i=tick((from(g,x,y)[0]-47)/17.8-1,14);
        return fresh(g)?[0,i]:[[0,i],[1,tick((x-47)/17.8-2,16)]];
      },
      judge([x,y]){
        const q=test(x,y);
        if(!q)return [false,"帶尾必須在帶頭右方，試從左往右鋪。"];
        const ok=abs(q.u-speed)<=.01000001&&close(q.stop,y);
        return [ok,"籃落地時車速 "+fmt(q.u)+" m/s。"+(ok?"車在帶尾剛好停下。":abs(q.u-speed)>.01000001?"改變落地前鋪到的長度。":q.stop>y?"車離開貼帶時仍在滑動。":"車在帶尾前已經停止。")];
      },
      motion:{ms:3500,labels:["吊籃開始拉車","吊籃著地脫鉤","檢查滑停位置"]},
      draw({C,L,R,W,A,bg,ink,mint,gold,steel,red,dim,blue},[x,y],tested,phase=1){
        R(20,79,372,14,steel,dim,3);C(406,69,13,steel,ink,2);
        const d=tested?motion(x,y,phase):0,cart=X(d),drop=44*min(h,d);
        if(!tested||phase<=.5){L(cart,56,406,56,ink,2);L(419,69,419,86+drop,ink,2);}
        R(402,86+drop,34,23,gold,ink,4);
        R(cart-24,42,48,25,blue,ink,5);for(const s of [-15,15])C(cart+s,73,6,bg,ink,2);
        L(393,109+h*44,450,109+h*44,gold,3);
        for(let i=0;i<=18;i++)L(X(.1*i),94,X(.1*i),i%5?101:108,dim,1.5);
        L(X(h),45,X(h),120,gold,2,"3 4");W(X(h),28,h+" m",gold,17);
        const q=test(x,y);
        if(q)R(X(x),76,X(y)-X(x),13,mint,ink,1);
        for(const z of [x,y])C(X(z),82,6,q?mint:red,bg,2);
        W(177,167,x+" m   →   "+y+" m",q?mint:red,17);
        if(tested&&q&&phase>=.5){
          if(phase===1&&q.stop<=y+1e-8)C(X(q.stop),64,6,ink);
          else if(phase===1)A(X(y),65,X(y)+20,65,red,3);
          W(379,28,"脫鉤 "+fmt(q.u)+" m/s",ink,17);
        }
      }
    };
  });

  kit.field("wall-friction","斜撐桿的兩個限位環",v=>{
    const [w,m]=[[12,.25],[18,.375],[10,.5]][v];
    const load=f=>({want:w-.6*f,limit:.8*f*m});
    const pin=(f,o)=>[335-2.88*f+.6*o,38+2.16*f+.8*o];
    return {
      prompt:"將小塊視為質點。以斜桿將重 "+w+" N 的小塊壓在直牆。推力的水平分量為 0.8F、向上分量 0.6F，μₛ＝"+m+"。找出能保持靜止的最低與最高推力，設定兩個限位環。",
      hint:"推力太小，摩擦力向上。再加大推力，摩擦力會反向。兩個極限都要用當時的正向力計算。",
      why:"推得更用力也可能向上滑。當斜桿變得更接近水平，哪一種情況下不再有最高推力限制？",
      axes:["最低推力（N）","最高推力（N）"].map((label,i)=>({label,choices:range(12,5,5),rail:true,start:i?8:0})),
      gesture:"沿斜桿移動兩環。上緣綠環標低限，下緣金環標高限。",action:"試撐",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        return [.6*(u-335)+.8*(h-38)>0?1:0,tick(((335-x)*.8+(y-38)*.6)/18-1,11)];
      },
      judge([a,b]){
        const low=load(a),high=load(b),i=close(low.want,low.limit),ok=i&&close(high.want,-high.limit);
        const {want,limit}=i?high:low;
        return [ok,(i?"高限":"低限")+"需摩擦力 "+fmt(abs(want))+" N，最多 "+fmt(limit)+" N。"+(ok?"兩環分別對準下滑和上滑的臨界點。":i?"高限時摩擦力應恰好向下用盡。":"先找摩擦力恰好向上用盡的位置。")];
      },
      motion:{ms:2850,labels:["從零推力算起","檢查低限的摩擦","檢查高限的摩擦"]},
      draw({C,L,P,R,W,A,mint,blue,gold,steel,bg,ink,dim},[a,b],tested,phase=1){
        R(379,15,19,169,steel,dim,3);R(335,18,44,40,blue,ink,5);
        L(335,38,162.2,167.6,steel,16);
        for(const k of range(12,5,5))L(...pin(k,-5),...pin(k,5),dim,2);
        for(const [f,c,o] of [[a,mint,-10],[b,gold,10]]){
          const [x,y]=pin(f,o);
          C(x,y,8,c,bg,2);
          if(tested){
            const z=o<0?421:449;
            if(o<0||phase>=.5){
              const effort=o<0?a*min(1,2*phase):a+(b-a)*(2*phase-1);
              const {want,limit}=load(effort);
              L(z,100-2.8*limit,z,100+2.8*limit,steel,10);
              for(const s of [-1,1])L(z-8,100+s*2.8*limit,z+8,100+s*2.8*limit,dim,2);
              L(z-6,100,z+6,100,ink,2);
              if(abs(want)>.01)A(z,100,z,100-2.8*want,c,3);
              C(...pin(effort,0),4,c,ink);
            }
          }
        }
        W(92,42,a+" N",mint,17);W(92,76,b+" N",gold,17);
        A(324,46,343,32,ink,3);A(358,63,358,105,gold,3);
        W(336,137,w+" N",gold,17);
      }
    };
  });

  kit.field("truss-bridge","三段橋弦補強",v=>{
    const cases=[[[2,4],[4,6]],[[2,6],[4,6]],[[2,4],[2,6]]][v];
    const force=([a,b],x)=>{
      const left=4*(16-a-b)/8;
      return (left*x-4*max(x-a,0)-4*max(x-b,0))/2;
    };
    const sections=[2,4,6],peaks=sections.map(x=>max(...cases.map(q=>force(q,x))));
    const stock=[7,6,6][v],X=x=>49+x*47.5;
    return {
      prompt:"簡支桁架跨 8 m、高 2 m。兩台 4 kN 車分兩次停在圖示位置。2、4、6 m 處的兩側上弦合計各耐 3 kN。分配 "+stock+" 個各增強 1 kN 的套環，讓兩次都不超載。",
      hint:"先由整橋力矩平衡算左支承力。某位置的彎矩＝左支承力乘位置，減去左側各車重乘到截面的距離。本模型弦力＝彎矩除以橋高。",
      why:"每段最不利的載重位置不一定相同。若只用其中一張停車照片來補強，哪一段最可能漏算？",
      axes:sections.map(x=>({label:x+" m",choices:[0,1,2,3]})),
      gesture:"點上弦桿的三個接頭加套環。加滿再點可卸除。",action:"試車",
      aim(x,y,a,g){
        const [u,h]=from(g,x,y),i=tick((u-144)/95,2);
        if(fresh(g))return [i,(a[i]+1)%4];
        if(abs(y-h)<12)return null;
        return [i,tick((g?.values||a)[i]+(h-y)/25,3)];
      },
      judge(a){
        const left=stock-a.reduce((s,n)=>s+n,0),bad=peaks.findIndex((p,i)=>p>3+a[i]);
        if(left<0)return [false,"套環多用了 "+(-left)+" 個。檢查每個接頭需要的最高弦力。"];
        const ok=bad<0;
        return [ok,"三處弦力上限需求依次為 "+peaks.join("、")+" kN。"+(ok?"兩次停車都能支撐。":sections[bad]+" m 處仍須補強。")];
      },
      motion:{ms:3300,labels:["停在第一組位置","換到第二組位置","比較各段最大弦力"]},
      draw({L,R,C,P,W,A,ink,steel,dim,gold,mint,blue,bg,red},a,tested,phase=1){
        const f=min(1,2*phase),positions=cases[0].map((x,i)=>x+f*(cases[1][i]-x));
        L(49,105,429,105,dim,6);L(144,50,334,50,dim,6);
        L(30,50,30,105,dim,1.5);L(24,50,36,50,dim);L(24,105,36,105,dim);
        W(59,68,"2 m",dim,17);
        for(const x of [49,429])P([[x,105],[x-16,124],[x+16,124]],ink,1.5,steel,true);
        for(const [i,z] of sections.entries()){
          const x=X(z);L(x,50,x,105,steel,3);L(x,50,x-95,105,dim,3);L(x,50,x+95,105,dim,3);
          C(x,50,11,steel,ink,2);
          for(let j=0;j<a[i];j++)R(x-16+12*j,38,8,24,gold,ink,2);
          const envelope=phase>=.85,pressure=envelope?peaks[i]:force(positions,z);
          const color=pressure>3+a[i]+1e-9?red:envelope?gold:f===1?blue:mint;
          W(x,21,tested?fmt(pressure)+" kN":z+" m",tested?color:ink,17);
        }
        if(tested)for(const [i,axles] of (phase>=.85?cases:[positions]).entries()){
          const c=phase>=.85?i?blue:mint:f===1?blue:mint;
          for(const p of axles){
            const x=X(p)+(phase>=.85?(i?6:-6):0);
            A(x,70,x,101,c,3);
          }
        }
        for(const [i,loads]of cases.entries()){
          const y=141+34*i,c=i?blue:mint;L(49,y,429,y,steel,2);
          for(let j=0;j<=8;j++)C(X(j),y,2,dim);
          W(26,y,i+1,c,17);
          for(const z of loads){
            const x=X(z);R(x-20,y-11,40,22,c,ink,3);W(x,y,z,bg,17);
          }
        }
      }
    };
  });

  kit.field("rocket-equation","探測船的交接清單",v=>{
    const [sign,end,delta]=[[1,11,.620],[-1,3,1.597],[1,9,.924]][v];
    const load=sign>0?"收取":"交出";
    const log=(a,b)=>{
      const mid=10-a+sign*b;
      return {mid,final:mid-1,dv:2*Math.log(10/(10-a))+2*Math.log(mid/(mid-1))};
    };
    return {
      prompt:"無外力，探測船初質量 10 kg，同向兩次變速，排氣相對速率 2 km/s。中途零相對速度"+load+"樣本。第二次用 1 kg 燃料。補回清單，使末質量 "+end+" kg、總增速 "+delta.toFixed(3)+"±0.001 km/s。",
      hint:"先從末質量倒推第二次用燃料前的質量。每次增速＝相對排氣速率 × ln(該次初質量／末質量)。交接本身不改變速度。",
      why:"交接改變的是下一次變速時的質量。如果相同樣本延後到兩次變速後才交接，末質量與增速各會怎麼變？",
      axes:[{label:"首次燃料（kg）",choices:[1,2,3,4]},{label:"樣本（kg）",choices:[1,2,3,4]}],
      gesture:"在左排劃去第一次用掉的燃料，再標出右排交接的樣本。",action:"核對",
      aim(x,y,z,g){return [from(g,x,y)[0]<240?0:1,tick((145-y)/33,3)];},
      judge([a,b]){
        const {final,dv}=log(a,b),ok=final===end&&abs(dv-delta)<=.00100001;
        return [ok,"末質量 "+final+" kg，總增速 "+dv.toFixed(4)+" km/s。"+(ok?"兩項紀錄吻合。":final!==end?"先核對質量的增減。":"末質量固定時，第二次增速已定。從第一次增速找線索。")];
      },
      motion:{ms:3400,labels:["核對起始質量","樣本交接不變速","合計兩段增速"]},
      draw({L,C,R,W,A,blue,steel,gold,ink,mint,bg,dim},[a,b],tested,phase=1){
        for(const [x,n,c]of [[105,a,gold],[375,b,mint]]){
          R(x-51,29,102,135,bg,dim,6);
          for(let i=0;i<4;i++){
            const y=145-i*33;
            const fraction=!tested?1:x===105?max(0,min(1,2*phase*a-i)):phase>=.5?1:0;
            R(x-45,y-13,90,26,steel,bg,4);
            if(i<n){
              if(fraction>0)R(x-45,y-13,90*fraction,26,c,bg,4);
              W(x,y,(x===105||sign<0?"−1":"+1")+" kg",fraction>.5?bg:ink,17);
            }
          }
        }
        if(!tested||phase<.5)A(211,96,175,96,gold,3);
        if(!tested||phase>=.5)A(sign>0?305:269,96,sign>0?269:305,96,mint,3);
        C(240,96,23,steel,ink,2);C(240,96,9,blue,bg,2);
        if(tested){
          const {mid}=log(a,b),before=10-a*min(1,2*phase);
          const mass=phase<.5?before:mid-(2*phase-1);
          const dv=2*Math.log(10/before)+(phase<.5?0:2*Math.log(mid/mass));
          W(240,35,fmt(mass)+" kg",ink,17);
          W(240,142,dv.toFixed(3),blue,17);W(240,168,"km/s",blue,17);
        }else{W(240,35,"10 kg",ink,17);W(240,152,"−1 kg",ink,17);}
      }
    };
  });

  kit.field("energy-track","三座山峰的快照",v=>{
    const [p,q,n,rule]=[[10,10,9,"三峰動能相等"],[10,10,11,"中峰動能是另兩峰各自的兩倍"],[0,20,11,"兩側峰動能各是中峰的兩倍"]][v];
    const energy=[60,60-p,60-p-q],factors=[[1,1,1],[1,2,1],[2,1,2]][v];
    const kinetic=h=>h.map((x,i)=>energy[i]-10*x);
    const X=i=>100+140*i,Y=z=>151-23*z;
    return {
      prompt:"1 kg 桌上滑車起始機械能 60 J，g＝10 m/s²。兩谷各損失 "+p+"、"+q+" J，其餘光滑。用完 "+n+" 塊高 1 m 的模組，讓車通過三峰且"+rule+"。",
      hint:"先扣掉已經過的各谷損失，再減去當地位能。三座峰的總高度固定，可以先求三峰動能的總和。",
      why:"把一塊模組從左峰搬到右峰，兩峰動能各變多少？若移動之後某峰動能降到零，推論還能用到下一座峰嗎？",
      axes:["左峰（m）","中峰（m）","右峰（m）"].map((label,i)=>({label,choices:range(5,1),start:[2,1,3][i]})),
      gesture:"堆疊各峰的支架，拖峰頂能增減模組。",action:"拍三峰",
      aim(x,y,z,g){return [tick((from(g,x,y)[0]-100)/140,2),tick((128-y)/23,4)];},
      judge(h){
        const k=kinetic(h),count=h[0]+h[1]+h[2],stall=k.findIndex(x=>x<=0);
        if(stall>=0)return [false,"第 "+(stall+1)+" 峰剩下的機械能不足以越過峰頂，先降低這座峰。"];
        const ok=count===n&&k.every((x,i)=>x*factors[0]===k[0]*factors[i]);
        return [ok,"三峰動能為 "+k.join("、")+" J，共用了 "+count+" 塊。"+(ok?"三張快照都符合條件。":count!==n?"先核對模組總數。":"降低想增加動能的峰，同時把模組移到另一峰。")];
      },
      motion:{ms:3500,mid:0.4,labels:["從坡腳沿軌讀能量","跨谷先扣除損失","檢查可達範圍"]},
      draw({P,L,R,W,C,steel,dim,gold,mint,bg,ink,blue},h,tested,phase=1){
        const k=kinetic(h),curve=[[30,151]],stall=k.findIndex(e=>e<=0);
        // Scrub horizontal position, ending at the limiting height
        // if a crest is inaccessible. No negative kinetic energy.
        const stop=stall<0?2.5:stall+Math.acos(1-2*energy[stall]/(10*h[stall]))/(2*PI);
        const at=min(stop,2.5*phase);
        for(const [i,z]of h.entries()){
          const x=X(i),y=Y(z);
          for(let j=0;j<z;j++)R(x-16,130-23*j,32,20,steel,dim,3);
          for(let j=1;j<=28;j++)curve.push([x-70+5*j,Y(z*(1-cos(PI*j/14))/2)]);
          C(x,y,7,blue,ink,2);
          if(tested&&k.slice(0,i).every(w=>w>0)&&(at>=i+.5||i===stall&&at===stop))W(x,y-18,k[i]<0?"×":k[i]+" J",mint,17);
        }
        P(curve,ink,2.5);L(30,157,450,157,dim,2);
        for(const [i,d]of [p,q].entries())W(170+140*i,178,(d?"−":"")+d+" J",tested&&at<i+1?dim:gold,17);
        if(tested){
          const i=Math.floor(at),height=h[i]*(1-cos(2*PI*(at-i)))/2;
          const x=30+140*at,y=Y(height);
          L(x,y,x,150,mint,1.5,"4 4");C(x,y,6,gold,bg,2);
        }
        W(50,177,"× "+(h[0]+h[1]+h[2]),blue,17);
      }
    };
  });

  kit.field("simple-machine-efficiency","液壓升降桌",v=>{
    const [eta,cap,rise]=[[.75,55,4],[.8,40,5],[.6,40,4]][v];
    const lift=(area,d)=>({h:2*d/area,f:240/(eta*area)});
    const best=min(...range(5,4,2).map(a=>lift(a,0).f<=cap+1e-8?a*rise/2:Infinity));
    return {
      prompt:"液壓桌載重 120 N，效率 "+eta*100+"%，不漏液。小活塞面積 2 cm²，施力上限 "+cap+" N。選大活塞與小活塞行程，讓桌面等速上升 "+rise+" cm，行程最短。",
      hint:"兩邊掃過的液體體積相同。輸入功乘效率等於輸出功。換上更大的活塞能減少推力，但會如何改變行程？",
      why:"放大出力的代價是增加輸入距離。如果仍不漏液但效率降低，應優先改面積還是行程？",
      axes:[{label:"大活塞（cm²）",choices:range(5,4,2),start:0},{label:"按下（cm）",choices:range(25,1),rail:true,start:6}],
      gesture:"拉右側活塞邊緣換缸徑，再沿左側小活塞調整行程限位。",action:"試升",
      aim(x,y,z,g){
        const [p,q]=from(g,x,y),handle=abs(p-83)<=30&&abs(q-17)<10;
        if(p<230)return [1,tick((y+(handle?24:0)-41)/4.6-1,24)];
        return [0,tick((abs(x-338)/22)**2-2,4)];
      },
      judge([a,d]){
        const {h,f}=lift(a,d),ok=close(h,rise)&&d===best&&f<=cap+1e-8;
        return [ok,"所需推力 "+fmt(f)+" N。"+(f>cap+1e-8?"超過上限，試放大輸出活塞。":"桌面升高 "+fmt(h)+" cm。"+(ok?"已用最短行程。":!close(h,rise)?"比較兩側掃過的體積。":"較小的輸出活塞能否在推力上限內工作？"))];
      },
      motion:{ms:3000,mid:0.3,labels:["小活塞準備施力","檢查能否起升","核對兩側行程"]},
      draw({L,R,W,C,A,blue,mint,steel,bg,dim,ink,gold},[a,d],tested,phase=1){
        const {h,f}=lift(a,d),canLift=f<=cap+1e-8;
        const travel=tested&&canLift?max(0,(phase-.3)/.7):0;
        const y=41+4.6*d*travel,t=127-4.6*h*travel,r=22*sqrt(a/2);
        R(75,163,276,15,blue,dim,5);
        for(const [x,w,k] of [[83,22,y],[338,r,t]]){
          R(x-w,k,2*w,178-k,blue);L(x-w,35,x-w,178,steel,5);L(x+w,35,x+w,178,steel,5);
          R(x-w,k-6,2*w,12,steel,ink,3);
        }
        L(83,y-7,83,y-23,ink,5);R(58,y-28,50,8,mint,ink,3);
        R(310,t-35,56,28,steel,ink,3);W(338,t-21,"120 N",ink,17);
        const target=41+4.6*d;
        L(126,41,126,target,mint,2);L(116,41,136,41,mint,2);L(60,target,136,target,mint,2,"4 3");
        C(126,target,6,mint,ink,1.5);
        W(174,(target+41)/2,d+" cm",mint,17);
        C(338+r,t,8,gold,ink,2);C(338-r,t,8,gold,ink,2);
        W(338,24,a+" cm²",gold,17);
        if(tested){
          const pull=min(f,cap)*min(1,phase/.3);
          const output=eta*pull*a/2;
          if(output>0)A(435,133,435,133-.66*output,gold,3);
          L(422,53.8,447,53.8,ink,2);
          W(204,141,fmt(pull)+" N",canLift?ink:gold,17);
          W(338,162,fmt(h*travel)+" cm",bg,17);
        }
      }
    };
  });

  kit.field("loop-track","抓到離軌的一瞬",v=>{
    const h=[1.75,2.2,1.3][v];
    const normal=t=>{
      const raw=20*(h-1)+30*cos(t);
      return abs(raw)<1e-9?0:raw;
    };
    const theta=Math.acos(2*(1-h)/3),speed=sqrt(-10*cos(theta));
    // Non-uniform motion on the arc. Accumulate dt = R dθ/v and
    // invert before switching to the exact free-flight solution.
    const times=[0];
    for(let i=0;i<96;i++){
      const angle=theta*(i+.5)/96;
      times.push(times[i]+theta/(96*sqrt(20*(h-1+cos(angle)))));
    }
    const arc=f=>{
      const t=times[96]*f,i=max(1,times.findIndex(z=>z>=t));
      return theta*(i-1+(t-times[i-1])/(times[i]-times[i-1]))/96;
    };
    const point=(t,x=0,y=0)=>[201+67*(sin(t)+x),105+67*(cos(t)+y)];
    const mark=(angle,u)=>{
      const k=rad(angle);
      return {p:point(k),tip:point(k,.24*u*cos(k),-.24*u*sin(k))};
    };
    return {
      prompt:"小球由底上 "+h+" m 靜止滑下，沿光滑圓環內側從底向右上行。半徑 1 m，g＝10 m/s²。標出剛離軌時轉過的角度及速率，各容許 2°、0.08 m/s。",
      hint:"假設仍貼軌，先用高度差求速率，再算重力沿向心方向的分量。何時不再需要軌道推力？離開瞬間的速度方向沿切線。",
      why:"離軌時正向力剛好為零，重力仍在作用。離軌後的軌跡是圓弧還是拋物線，兩者在哪裡再相交？",
      axes:[{label:"自底轉過（°）",choices:range(18,90,5),rail:true,start:7},{label:"速率（m/s）",choices:range(17,0,.2),rail:true,start:5}],
      gesture:"在圓環右上側按住離軌點，沿切線拖出速度箭頭。",action:"拍離軌",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y),i=tick((atan2(max(0,a-201),b-105)*180/PI-90)/5,17);
        if(fresh(g))return [0,i];
        const t=rad(90+i*5),[u,w]=point(t);
        return [[0,i],[1,tick(((x-u)*cos(t)-(y-w)*sin(t))/3.216,16)]];
      },
      judge([angle,u]){
        if(1-cos(rad(angle))>h+1e-8)return [false,"這裡比起點更高，機械能不足以貼軌爬到這裡。往較低處找離軌點。"];
        const n=normal(rad(angle)),ok=abs(angle-theta*180/PI)<=2+1e-8&&abs(u-speed)<=.08000001;
        return [ok,"按落差推算，若貼軌到所選角度，所需正向力除以質量為 "+fmt(n)+" m/s²。"+(ok?"推力在 "+fmt(theta*180/PI)+"° 歸零，離軌速率 "+fmt(speed)+" m/s。兩項都在容許誤差內。":abs(angle-theta*180/PI)>2?n>0?"軌道仍需推球，沿弧前進。":"軌道無法拉球，這時早已離開。":"用落差再算一次切線速率。")];
      },
      motion:{ms:3350,labels:["從圓環底部上行","正向力恰好消失","沿拋物線再遇圓環"]},
      draw({C,L,P,A,W,dim,gold,blue,ink,steel,mint,bg},[angle,u],tested,phase=1){
        C(201,105,67,"none",steel,6);C(201,105,4,dim);L(201,105,201,172,dim,1.5,"4 4");
        const y=172-67*h;
        P([[33,y],[43,y],[112,148],[151,166],[186,172],[201,172]],dim,3);C(43,y,6,blue,ink,1.5);
        const {p,tip}=mark(angle,u);L(201,105,...p,gold,2);C(...p,6,gold,ink,2);if(u)A(...p,...tip,gold,3);
        W(382,72,angle+"°",gold,17);W(382,108,u+" m/s",gold,17);W(67,173,h+" m",blue,17);
        if(tested){
          const k=arc(min(1,2*phase)),n=max(0,normal(k));
          P(range(37).map(i=>point(k*i/36)),mint,2.5);
          if(phase<=.5){
            const p=point(k);
            if(n>.01)A(...p,p[0]-n*sin(k),p[1]-n*cos(k),blue,2.5);
            C(...p,6,mint,bg,2);
          }
          if(phase>=.5){
            const end=4*speed*sin(theta)/10*(2*phase-1);
            const flight=t=>point(theta,t*speed*cos(theta),5*t*t-t*speed*sin(theta));
            P(range(29).map(i=>flight(end*i/28)),mint,2.5);
            C(...point(theta),4,mint,bg,2);C(...flight(end),6,mint,ink,1.5);
            W(382,151,fmt(speed)+" m/s",mint,17);
          }
        }
      }
    };
  });

  kit.field("conical-pendulum","把俯視光跡還原成立體",v=>{
    const [l,dt,arc,g]=[[1,.2,.8,9.6],[.75,.1,.5,11.25],[1,.2,.6,7.2]][v];
    const check=(r,h)=>({length:hypot(r,h),w:sqrt(g/h)});
    const top=(r,t)=>[113+74*r*cos(t),90-74*r*sin(t)];
    return {
      prompt:"圓錐擺繩長 "+l+" m。g＝"+g+" m/s²。小球穩定繞行，每 "+dt+" s 轉 "+arc+" rad。復原俯視軌道半徑與側視懸點到球的垂直落差。",
      hint:"由兩次閃光間的轉角求角速度。張力的水平分量提供向心力，鉛直分量抵消重力。把兩式相除，先求垂直落差。",
      why:"在同一重力場，只要角速度相同，垂直落差就相同。換成短於這個落差的繩子，還有圓錐形軌跡嗎？",
      axes:[{label:"半徑（m）",choices:range(15,.2,.05),rail:true,start:3},{label:"落差（m）",choices:range(15,.2,.05),rail:true,start:6}],
      gesture:"在俯視圖拉光圈，再上下移動側視圖的小球。",action:"比對閃光",
      aim(x,y,z,g){
        return from(g,x,y)[0]<231?[0,tick((hypot(x-113,y-90)/74-.2)/.05,14)]:[1,tick(((y-30)/110-.2)/.05,14)];
      },
      judge([r,h]){
        const {length,w}=check(r,h),ok=close(length,l)&&close(w*dt,arc);
        return [ok,"繩長 "+fmt(length)+" m，兩次閃光間轉過 "+fmt(w*dt)+" rad。"+(ok?"兩個視角一致。":!close(w*dt,arc)?"先調垂直落差，落差越大角速度越小。":"保留落差，依繩長修正俯視半徑。")];
      },
      motion:{ms:2600,labels:["從第一道閃光出發","對照俯視與側視","比對第二道閃光"]},
      draw({C,L,R,W,P,mint,gold,blue,dim,ink,steel,bg},[r,h],tested,phase=1){
        const {w}=check(r,h),x=344+110*r,y=30+110*h;
        C(113,90,r*74,"none",steel,4);C(113,90,4,ink);
        for(const k of [0,arc]){L(113,90,...top(r,k),gold,2);C(...top(r,k),6,gold,ink,1.5);}
        const turn=w*dt*phase,side=tested?344+110*r*cos(turn):x;
        if(tested){
          P(range(31).map(i=>top(r,turn*i/30)),mint,3);
          C(...top(r,turn),9,"none",mint,2.5);
        }
        L(231,22,231,178,steel,2);L(344,30,344,y,dim,2,"4 4");
        L(688-x,y,x,y,blue,2);L(344,30,side,y,ink,2);L(344,30,688-x,y,dim,2);
        C(344,30,6,dim,ink,2);C(side,y,8,mint,ink,2);C(688-x,y,6,steel,dim,1.5);
        W(113,177,r+" m",gold,17);W(344,163,h+" m",mint,17);
      }
    };
  });

})(window.ProbeLab);
