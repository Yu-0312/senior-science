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
        W(67,183,fmt(h)+" m",blue,19);W(185,183,u+" m/s",mint,19);W(352,183,"x₀ = "+x0+" m",ink,19);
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
      axes:[{label:"折返（ms）",choices:range(11,5),rail:true,start:5},{label:"牆距（m）",choices:range(11,1.7,.34),rail:true,start:5}],
      gesture:"從發聲點拉出綠色聲線，或拖動取樣環，右側升降金色牆板。先找往返路徑的斜率，再看取樣環能否碰到牆面。",action:"校時",
      aim(x,y,[t,d],g){
        const [u,w]=from(g,x,y);
        if(u>391&&u<463&&w>=30&&w<=133)return [1,tick((147-y)/6.8-5,10)];
        // Orthogonal projection on the calibrated 340 m/s outgoing wavefront.
        const time=(a,b)=>((a-39)*17.5+(147-b)*6.8)/(17.5**2+6.8**2);
        const [base]=g?.values||[t];
        if(hypot(u-X(base),w-Y(.34*base))<=26)return [0,tick(base-5+time(x,y)-time(u,w),10)];
        if(hypot(u-39,w-147)<=24){
          if(hypot(x-u,y-w)<=8)return [0,base-5];
          return [0,tick(time(x,y)-5,10)];
        }
        return null;
      },
      judge([t,d]){
        const [a,b]=echo(t,d),ok=close(a,340)&&close(b,340);
        return [ok,"去程速率 "+fmt(a)+" m/s、回程 "+fmt(b)+" m/s。"+(ok?"兩段都符合聲速。":close(a,b)?"一起修正兩段的路程。":a>b?"去程較快，試把折返點向右移。":"回程較快，試提早折返。")];
      },
      motion:{ms:3000,labels:["聲波離開感測器","看何時遇到牆","核對回聲到達時刻"]},
      draw({L,A,C,W,R,mint,gold,blue,ink,dim,steel},[t,d],tested,phase=1){
        const x=X(t),y=Y(d),r=Y(last);
        L(39,21,39,183,steel,2);L(39,147,389,147,steel,2,"4 5");
        for(const k of range(11,5)){L(X(k),Y(5.1),X(k),Y(1.7),steel,1);L(X(5),Y(k*.34),X(15),Y(k*.34),steel,1);}
        L(427,Y(1.7),427,Y(5.1),dim,3);
        for(let k=5;k<=15;k++)L(418,Y(.34*k),436,Y(.34*k),dim,1.5);
        R(405,y-6,44,12,gold,ink,4);L(394,y,405,y,gold,2);
        A(39,Y(0),389,r,blue,3);C(389,r,4,blue);C(39,147,4,blue);
        L(39,y,394,y,gold,2,"5 4");L(39,147,x,y,tested?steel:mint,3);L(x,y,389,r,tested?steel:ink,3);C(x,y,7,gold,ink,2);
        if(!tested){
          L(39,Y(0),X(15),Y(.34*15),mint,2.5,"3 3");
          const sample=Y(.34*t);
          L(x,sample,x,y,mint,1.5,"3 3");C(x,sample,10,"none",mint,3);
        }
        if(tested){
          // Draw a wave at 340 m/s, even if the proposed kink implies
          // a different speed. Stop the ray at the moving receiver.
          const now=phase*20,bounce=d/.34,end=min(now,2*d/(.34+speed/1000)),up=min(bounce,end);
          L(39,147,X(up),Y(.34*up),mint,3);
          if(end>bounce)L(X(bounce),y,X(end),Y(2*d-.34*end),ink,3);
          C(X(now),Y(now*speed/1000),6,"none",blue,2);
          C(X(end),Y(end<=bounce ? .34*end : 2*d-.34*end),5,ink,mint,2);
        }
        W(221,24,t+" ms  ·  "+fmt(d)+" m",gold,19);W(429,max(137,r+6),"20 ms",blue,19);
        W(73,172,"0 ms",blue,19);
        if(tested){const [a,b]=echo(t,d);if(20*phase>=t)W(165,187,fmt(a)+" m/s",mint,19);if(phase===1)W(280,187,fmt(b)+" m/s",ink,19);}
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
      gesture:"抓住甲或乙，沿跑步方向繞行，可連續多圈。相機會跟到該選手在快門時的站點。也能直接移相機或轉秒針。",action:"快拍",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y);
        const near=([p,q])=>hypot(a-p,b-q)<18;
        const [s,start]=near(pos(118,54,0))?[u,0]:near(pos(118,68,PI*lead/30))?[w,lead]:[];
        const radius=hypot(x-118,y-100);
        if(s&&g){
          const now=atan2(x-118,100-y);
          if(g.first){g.last=now;g.arc=0;return [0,z[0]/5];}
          if(radius<24)return [0,z[0]/5];
          // Unwrap successive bearings so one continuous lap advances
          // by the runner's own period, even for anticlockwise travel.
          const d=now-g.last;
          g.arc=max(0,min(18*abs(s)*PI/30,g.arc+Math.sign(s)*atan2(sin(d),cos(d))));
          g.last=now;
          if(g.arc<.04)return [0,z[0]/5];
          const duration=1+tick(g.arc*30/(PI*abs(s))-1,17);
          return [[0,wrap(start+s*duration)/5],[1,duration-1]];
        }
        if(abs(hypot(a-118,b-100)-80)<20&&radius>=24)return [0,round(12*angle(x-118,y))%12];
        if(abs(hypot(a-358,b-100)-69)<24&&hypot(x-358,y-100)>14)return [1,(round(18*angle(x-358,y))+17)%18];
        return null;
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
        if(!tested)L(x,y,...pos(118,46,PI*z/30),gold,1.5,true);
        R(x-11,y-8,22,16,gold,ink,3);C(x,y,5,bg,ink,1.5);
        const time=tested?phase*t:0,{a,b,count}=lap(time);
        if(!tested){
          const predicted=lap(t);
          for(const [d,r,c]of [[predicted.a,54,mint],[predicted.b,68,blue]])C(...pos(118,r,PI*d/30),6,"none",c,1.8);
        }
        if(tested)for(let i=0;i<count;i++){
          const angle=PI*wrap(u*(first+i*step))/30;
          C(...pos(118,41,angle),4,gold,bg,1.5);
        }
        for(const [d,r,c,s] of [[a,54,mint,u],[b,68,blue,w]]){
          const p=PI*d/30,q=pos(118,r,p),f=Math.sign(s);A(...q,...pos(118,r,p+.36*f),c,2);C(...q,6,c,bg,2);
        }
        W(118,tested?87:105,z+" m",gold,19);
        if(tested)W(118,113,"× "+count,ink,19);
        W(230,92,"0 ↑",ink,19);W(230,118,"↻ +",dim,19);
        C(358,100,80,bg,steel,3);
        for(let i=1;i<=18;i++){const k=PI*i/9;L(...pos(358,72,k),...pos(358,80,k),dim,i%3?1:3);}
        const tip=pos(358,68,PI*t/9),hand=tested?pos(358,68,PI*time/9):tip;
        L(358,100,...hand,ink,3);C(...tip,7,gold);
        if(tested)C(...hand,5,blue,ink,1.5);
        C(358,100,33,bg,steel,1);W(358,106,t+" s",ink,19);
      }
    };
  });

  kit.field("inertia","抽走斜布尾，留下兩個盤子",v=>{
    const [a,b,c,d]=[[2,2,3,2],[4,2,2,1],[1,2,4,1]][v];
    const bands=[[[0,.5],[0,.25]],[[.5,.6],[.3,.55]],[[.25,.35],[.25,.35]]][v];
    const goal=["藍、金兩盤位移各不超過 0.5、0.25 m，用最小半徑。","藍盤移動 0.5 至 0.6 m，金盤移動 0.3 至 0.55 m。","兩盤都要移動 0.25 至 0.35 m。"][v];
    // At equality the trailing edge never passes the point contact.
    const roll=(l,r)=>[[l,a,b],[1.4-l,c,d]].map(([s,h,k],j)=>{
      const u=r/5,D=u*u-2*h*s,clear=D>1e-8;
      const t=clear?2*s/(u+sqrt(D)):u/h,w=h*t;
      const end=t+(clear?w/k:0),x=w*t/2+(clear?w*w/(2*k):0);
      const [lo,hi]=bands[j],ok=clear&&x>=lo-1e-8&&x<=hi+1e-8;
      return {s,h,k,t,w,end,x,clear,ok};
    });
    const tail=range(13,.1,.1),radii=range(13,5);
    const best=v?null:radii.find(r=>tail.some(l=>roll(l,r).every(z=>z.ok)));
    return {
      prompt:"兩盤視為質點，從靜止被桌布向右拉動。藍、金盤在布上加速度各 "+a+"、"+c+" m/s²，離布後減速大小各 "+b+"、"+d+" m/s²。捲筒以 20 rad/s 等速轉。兩處布尾到盤的距離合計 1.4 m。讓兩盤都離布滑停。"+goal,
      hint:"捲速 u 等於角速度乘半徑，半徑先換成公尺。布尾追上盤子時，ut 減去盤子位移正好等於原來的間距。若此時盤子已和布同速，布就抽不走。",
      why:"盤子離布時已有速度，還會在桌面滑一段。若只把桌面磨得更光滑，哪些盤能離布會改變嗎？停點呢？",
      axes:[{label:"藍盤到布尾（m）",choices:tail,rail:true,start:6},{label:"捲筒半徑（cm）",choices:radii,rail:true,start:3}],
      gesture:"左右拉三角形讓兩個布角反向移動，再拉捲筒外緣改半徑。白帶是停放區。",action:"同步捲布",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>=322)return [1,tick(hypot(x-398,y-97)/3.6-5,12)];
        const j=tick((157-x)/9-1,12);
        return [0,h<100?j:12-j];
      },
      judge([l,r]){
        const q=roll(l,r),ok=q.every(z=>z.ok),note=q.map(z=>z.clear?fmt(z.x)+" m":"與布同速").join("、");
        return [ok&&(v>0||r===best),"布速 "+r/5+" m/s。藍、金盤依序為 "+note+"。"+
          (ok?(!v&&r>best?"都停在白帶內，還有更小的捲筒可用。":"兩盤都滑入指定範圍。"):
           q.some(z=>!z.clear)?"同速時布還沒抽走。試縮短那一側的布尾。":
           "看離布後還滑了多遠。布角的移動會讓兩盤受拖動的時間一長一短。")];
      },
      motion:{ms:3750,labels:["對齊兩盤起點","布尾能越過盤子嗎","比較兩道停痕"]},
      draw({R,L,C,P,A,W,gold,mint,blue,ink,red,dim,steel,bg},[l,r],tested,phase=1){
        const q=roll(l,r),u=r/5,now=tested?phase*max(...q.map(z=>z.end)):0;
        const X=d=>157+90*d,edge=z=>X(u*now-z.s);
        const top=edge(q[0]),base=edge(q[1]);
        if(min(top,base)<308){
          const cut=top===base?0:59+90*(308-top)/(base-top);
          const hi=top<308?[top,59]:[308,cut],lo=base<308?[base,149]:[308,cut];
          P([hi,[308,hi[1]],[308,lo[1]],lo],dim,1.5,steel,true);
          L(...hi,...lo,ink,2.5);
        }
        for(const [j,z]of q.entries()){
          const {s,h,k,t,w,end,x,clear,ok}=z,y=59+90*j,c=j?gold:blue;
          const up=min(t,now),down=max(0,now-t);
          const d=h*up*up/2+(clear?0:u*down)+(clear?w*min(down,w/k)-k*min(down,w/k)**2/2:0);
          const p=X(d),ready=tested&&now>=end-1e-8,y0=j?185:18;
          const [lo,hi]=bands[j];
          const tab=X(-s);
          P([[tab-8,y-23],[tab+8,y-23],[tab,y-12]],c,1.5,c,true);
          L(21,y,308,y,dim,2);L(X(lo),y+19,X(hi),y+19,ink,7);
          L(157,y-18,157,y+23,ink,1.5,true);
          if(edge(z)<308){L(edge(z),y,308,y,c,6);C(edge(z),y,7,c,ink);}
          if(p<294){
            C(p,y,14,steel,ready?(ok?mint:red):ink,2.5);C(p,y,7,c);
          }else A(277,y,309,y,red,4);
          W(65,y0,fmt(s)+" m",c,19);
          W(225,y0,tested?(ready&&!clear?"同速":fmt(ready?x:d)+" m"):lo+"–"+hi+" m",ready?(ok?mint:red):ink,19);
        }
        const radius=r*3.6;
        C(398,97,64,bg,dim,1.5);C(398,97,radius,steel,mint,3);
        for(let j=0;j<4;j++){
          const a=20*now+j*PI/2;
          L(398,97,398+(radius-3)*cos(a),97+(radius-3)*sin(a),j?dim:gold,j?2:4);
        }
        C(398,97,6,ink);C(398+radius,97,7,mint,ink);
        W(398,17,r+" cm",mint,19);W(398,184,u+" m/s",ink,19);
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
          C(x,y,7,mint,ink,2);W(x,30,"F = "+pushes[i]+" N",gold,19);
          const time=3*phase-i,active=tested&&time>=0,h=min(1,max(0,time));
          if(active){
            const force=samples[i].drag(h);
            L(x-47,146,x-47+94*h,146,blue,2);
            if(force)A(x+30,100,x+30,Y(force),blue,3);
            if(h>=.5)C(x+22,Y(samples[i].f),4,ink,blue,1.5);
          }
          const label=active?(h===1?"v₀ = "+samples[i].u:"v = "+Number(samples[i].at(h).toFixed(2)))+" m/s":i+.5+" s";
          W(x,180,label,active?blue:ink,19);
        }
        W(27,58,"+",dim,19);W(27,153,"−",dim,19);
      }
    };
  });

  kit.field("atwood","半途卸下包裹",v=>{
    const [l,r,p,target]=[[3,1,5,2],[2,1,2,2],[3,2,2,1.41]][v];
    const a=10*(r+p-l)/(l+r+p),b=10*(l-r)/(l+r);
    const rise=h=>({u:sqrt(2*a*h),top:h*(1+a/b)});
    const crank=i=>[406+40*cos(rad(-225+30*i)),82+40*sin(rad(-225+30*i))];
    return {
      prompt:"理想滑輪左掛 "+l+" kg，右掛 "+r+" kg 加包裹 "+p+" kg。從靜止釋放，不衝擊地卸貨。卸貨速率須為 "+target+"±0.01 m/s，左側感應夾對準最高點，容許 0.01 m。g＝10 m/s²。",
      hint:"卸貨前右端較重。卸貨後繩速不突變，但加速度會反向。左端先升高和包裹下降相同的距離，接著還能升多高？",
      why:"卸貨改變了兩端的質量差和總質量。如果卸貨後兩邊等重，左端還有最高點嗎？",
      axes:[{label:"卸貨落差（m）",choices:range(10,.3,.1),rail:true,start:2},{label:"左端升幅（m）",choices:range(19,.4,.1),rail:true,start:10}],
      gesture:"順時針轉動右邊手輪放低卸貨叉。左側綠夾要捕捉卸貨後的最高點，短虛線是卸貨時左端的高度。",action:"卸貨",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),d=hypot(u-406,h-82);
        if(d>16&&d<64){
          const angle=atan2(y-82,x-406)*180/PI;
          return [0,tick(((angle>90?angle-360:angle)+225)/30,9)];
        }
        if(abs(u-174)<=24&&h>=23&&h<=161)return [1,tick((161-y)/5.5-4,18)];
        return null;
      },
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
          R(x-8,y-10,16,20,c,ink,4);if(i<0)W(112,y,d+" m",c,19);
        }
        const [cx,cy]=crank(round(10*h-3));
        L(334,b,353,b,blue,3);L(353,b,353,82,blue,2);L(353,82,366,82,blue,2);
        C(406,82,40,steel,dim,2);
        for(let j=0;j<10;j++)C(...crank(j),2.7,ink);
        L(406,82,cx,cy,blue,5);C(406,82,6,bg,dim,2);C(cx,cy,8,blue,ink,2);
        W(406,144,h+" m",blue,19);
        L(151,161-h*55,223,161-h*55,gold,2,"4 3");
        L(173,161,199,161,dim,2,"4 3");L(321,57,360,57,dim,2,"4 3");
        if(tested){
          A(185,161,185,tip,ink,2);C(223,tip,5,bg,ink,2);
          W(377,170,fmt(u*p*(1-q))+" m/s",gold,19);
        }
      }
    };
  });

  kit.field("collision","折返牆後的第二撞",v=>{
    const m=v+1,target=[.75,.625,.24][v];
    const task=["牆收到的衝量大小為 9.6±0.1 N·s。","甲車到第二撞時前進 1.50±0.02 m。","第二撞後甲車速度在 0 至 0.2 m/s 之間，不能倒退。"][v];
    const result=(h,l)=>{
      const e=sqrt(h/100),b=6*m*(1+e)/(m+1),a=6-b/m;
      const wall=l/b,end=2*l/(a+b),x=a*end;
      const kick=(1+e)*(a+b)/(m+1),A=a-kick,B=m===1?0:-b+m*kick;
      const reading=[2*b,x,A][v],time=abs(end-target)<=.010000001;
      const met=[abs(2*b-9.6)<=.100000001,abs(x-1.5)<=.020000001,A>=0&&A<=.2][v];
      return {e,a,b,wall,end,A,B,time,met,reading};
    };
    const X=l=>217+64*l;
    // A 1 m pendulum hits the pad horizontally at its lowest point.
    const bob=h=>[100-82*sqrt(1-(1-h/100)**2),49+82*(1-h/100)];
    return {
      prompt:"光滑直軌，藍色甲車 "+m+" kg 以 6 m/s 向右撞上靜止的金色乙車 1 kg。乙車撞牆後等速率反彈。兩次車碰車用相同碰墊，以從 1 m 落下的回彈高度選材。調整乙車到牆的初始空隙，讓兩次車碰車相隔 "+target+"±0.01 s。同時滿足下列紀錄。"+task,
      hint:"碰墊的恢復係數 e＝√(回彈高度／落下高度)。每次車碰車用動量守恆，分離速率是接近速率的 e 倍。乙折返時，別忘了甲也在前進。",
      why:"兩車碰撞時整體動量守恆，牆卻能給乙車外來衝量。若只把牆移遠，哪些車速會改變？哪項讀數會跟著距離成比例？",
      axes:[{label:"回彈高度（cm）",choices:range(25,4,4),rail:true,start:11},
        {label:"到牆空隙（m）",choices:range(13,.5,.25),rail:true,start:4}],
      gesture:"沿左弧把試片擺球拉到回彈的最高點。拖右邊反射牆改變折返路程。每格車身為 1 kg，向右為正。",action:"觀察兩撞",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y);
        if(u<124&&u<=102&&w>=28&&w<=150&&abs(hypot(100-u,w-49)-82)<25){
          const dz=max(0,y-49),dx=max(0,100-x);
          if(hypot(dx,dz)<16)return null;
          return [0,tick(25*(1-dz/hypot(dx,dz))-1,24)];
        }
        if(u>=229&&u<=467&&w>=61&&w<=133)return [1,tick((x-X(.5))/16,12)];
        return null;
      },
      judge([h,l]){
        const {e,a,b,A,B,time,met,end,reading}=result(h,l);
        return [time&&met,"e = "+fmt(e)+"。第一撞後甲、乙速度 "+fmt(a)+"、"+fmt(b)+" m/s。相隔 "+fmt(end)+" s。"+
         ["牆收到 ","甲前進 ","甲末速 "][v]+fmt(reading)+[" N·s"," m"," m/s"][v]+"。"+
         (time&&met?"時間和第二筆證據都吻合。":
          !time?"把乙車的折返路線攤直，兩車走的路程加起來是空隙的兩倍。":
          ["牆把乙的動量反向，大小不變。","用甲的位移除以兩撞的間隔，推算第一次碰撞後的速度。","乙折返後與甲相向而行。重算第二撞的接近速率。"][v])];
      },
      motion:{ms:3550,labels:["甲追上乙","乙撞牆折返","兩車再次碰面"]},
      draw({R,L,C,W,A,P,ink,blue,mint,gold,dim,bg,steel,red},[h,l],tested,phase=1){
        const {a,b,A:va,B:vb,wall,end,time,met,reading}=result(h,l);
        const p=tested?phase:0,t=p<=.5?2*p*wall:wall+(2*p-1)*(end-wall);
        const pos=178+64*a*t,front=p<=.5?217+64*b*t:X(l)-64*b*(t-wall);
        const left=p===0?6:p===1?va:a,right=p===0?0:p===1?vb:p<.5?b:-b;
        const [cx,cy]=bob(h);
        W(59,18,"1 m",ink,19);
        P(range(41).map(i=>[100-82*cos(PI*i/80),49+82*sin(PI*i/80)]),dim,2);
        for(let i=0;i<=25;i++){
          const [x,y]=bob(4*i),k=i%5?.95:.90;
          L(x,y,100+k*(x-100),49+k*(y-49),dim,1.6);
        }
        L(18,49,100,49,dim,1.6,true);C(18,49,6,bg,dim,2);
        R(108,112,7,38,steel,dim,2);C(100,131,6,bg,dim,2);
        L(100,49,cx,cy,mint,3);C(100,49,5,ink);
        L(11,131,100,131,dim,1.5,true);
        L(11,cy,cx,cy,mint,1.7,true);L(11,cy,11,131,mint,2);
        C(cx,cy,7,mint,ink);W(61,177,h+" cm",mint,19);
        L(124,13,124,186,steel,2);
        W(211,17,fmt(left)+" m/s",blue,19);W(371,17,fmt(right)+" m/s",gold,19);
        W(293,43,"L = "+l+" m",ink,19);
        L(142,109,465,109,dim,3);
        for(let j=0;j<13;j++)L(249+16*j,118,249+16*j,j%4?124:129,dim,1.6);
        R(X(l),63,14,51,steel,mint,2);C(X(l),120,6,mint,ink);
        for(let i=0;i<3;i++)L(X(l)+2,78+11*i,X(l)+11,69+11*i,mint,2);
        for(const [x,u,n,c]of [[pos-19.5,left,m,blue],[front-19.5,right,1,gold]]){
          R(x-19.5,77,39,20,steel,c,3);
          for(let j=0;j<n;j++)R(x-6*n+1+j*12,80,10,14,c);
          for(const z of [-12,12])C(x+z,103,5,bg,dim,2);
          if(abs(u)>.005)A(x,67,x+3.6*u,67,c,3.2);
        }
        if(tested&&p>0)L(178,118,pos,118,blue,3);
        const show=p===1||(v===0&&p>=.5);
        W(207,149,"t = "+fmt(t)+" s",p===1?(time?mint:red):ink,19);
        W(378,149,show?["J = ","x = ","v = "][v]+fmt(reading)+[" N·s"," m"," m/s"][v]:"—",show?(met?mint:red):dim,19);
        W(207,182,target+"±0.01 s",dim,19);
        W(378,182,["9.6±0.1 N·s","1.5±0.02 m","0–0.2 m/s"][v],dim,19);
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
      gesture:"拖右架的沖模到板上壓出圓印，抓住圓印再微調。深色孔洞不能重沖，換大沖模時要重新考量力臂。",action:"試沖",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        const mold=tick((w-39)/52,2);
        const rack=u>=299&&u<=455&&abs(w-(39+52*mold))<=24;
        if(!rack&&hypot(u-X(a),w-Y(b))>25)return null;
        if(rack&&(x>273||y<20||y>180))return [2,mold];
        const punch=[[0,tick((x-50)/25,8)],[1,tick((150-y)/25,4)]];
        if(rack)punch.push([2,mold]);
        return punch;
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
        if(!tested){
          // The moment contributed by a single missing piece points away
          // from its hole. Display its two arms without giving away the sum.
          L(150,Y(y),X(x),Y(y),mint,3,true);L(X(x),100,X(x),Y(y),mint,3,true);
          C(X(x),Y(y),6*sqrt(m)+6,"none",blocked?red:mint,1.6);
        }
        C(X(x),Y(y),6*sqrt(m),blocked?"none":punched?bg:mint,blocked?red:ink,2.5);
        for(const i of [1,2,3]){
          const t=39+52*(i-1);R(309,t-19,136,38,bg,i===m?mint:steel,6);
          C(347,t,6*sqrt(i),i===m?mint:dim,ink,2);W(398,t,i+" g",ink,19);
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
      gesture:"從浮台中央朝岸邊拉出纜線，瞄準要繫的樁。也可沿岸移樁，或從一岸拖到另一岸同時繫兩端。",action:"測功率",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        const post=x=>tick((x-150)/22.5,8);
        if(hypot(u-240,w-100)<=27){
          if(abs(y-100)<15)return [0,a+4];
          return [y<100?0:1,post(240+67.5*(x-240)/abs(y-100))];
        }
        const bank=w>100?1:0;
        if(u<124||u>356||abs(abs(w-100)-67.5)>21)return null;
        if((bank?100-y:y-100)>38)return [[bank,post(u)],[1-bank,post(x)]];
        return [bank,post(x)];
      },
      judge([a,b]){
        const p=power(a),q=power(b),ok=close(p+q,total)&&close(p,[80,120,0][v]);
        return [ok,"上纜 "+fmt(p)+" W、下纜 "+fmt(q)+" W，合計 "+fmt(p+q)+" W。"+(ok?"兩個條件都成立。":"先判斷纜線沿 x 軸的分力與速度同向或反向。")];
      },
      motion:{ms:2900,labels:["看浮台行進方向","投影上纜張力","再比較下纜做功"]},
      draw({R,L,P,C,A,W,ink,steel,bg,mint,gold,blue,dim},[a,b],tested,phase=1){
        R(119,32.5,242,135,steel,bg,4);
        for(const i of range(6))L(131,55+i*18,349,55+i*18,dim,.7,"8 8");
        for(const [d,y,c]of [[a,32.5,gold],[b,167.5,mint]]){
          L(112,y,368,y,dim,8);for(const k of range(9,-4))C(240+22.5*k,y,3,bg);
          const x=240+22.5*d;L(240,100,x,y,bg,5);L(240,100,x,y,c,2.5);C(x,y,8,c,bg,2);
          W(62,y,d+" m",c,19);
          if(tested){
            const t=max(0,min(1,2*phase-(y>100?1:0))),s=60/hypot(3,d);
            const u=240+s*d,v=100+Math.sign(y-100)*3*s;
            if(t>0){
              L(240,100,u,v,ink,3);
              L(240,100,240,v,dim,1.5,"4 3");
              if(d)A(240,v,240+(u-240)*t,v,c,3);else C(240,v,4,c,ink,1);
            }
            if(t===1)W(424,y,fmt(power(d))+" W",c,19);
          }
        }
        P([[219,87],[261,87],[271,100],[261,113],[219,113],[209,100]],ink,2,bg,true);
        C(240,100,11,bg,ink,1.5);
        for(const [d,s,c] of [[a,-1,gold],[b,1,mint]])C(240+9*d/hypot(3,d),100+s*27/hypot(3,d),3.5,c,ink,1);
        C(240,100,4,ink);A(240,100,240+31*u,100,blue,3);W(424,100,u+" m/s",blue,19);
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
      gesture:"拖線上的方扣讓直線繞中點轉，拉中環讓整條線平移。若碰到邊界，可直接移動左右圓釘。",action:"掃描",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[l,r]=g?.values||z;
        const mid=(l+r)/2,right=(r-l)/2;
        if(abs(u-168)<21||abs(u-312)<21){
          if(w<10||w>190)return null;
          return [u<240?0:1,tick((172-y)/18,8)];
        }
        if(hypot(u-240,w-Y(mid))<19){
          const shift=max(-4-min(l,r),min(4-max(l,r),round((w-y)/18)));
          return [[0,l+4+shift],[1,r+4+shift]];
        }
        if(abs(u-240)>57||abs(w-Y(mid+right*(u-240)/72))>20)return null;
        // A rigid pivot holds the sum of the two ordinates fixed. The
        // nearest integer pair may have a half-integer midpoint.
        const side=u<240?-1:1;
        const dx=36*side+x-u,dy=9*side*right+w-y;
        if(abs(dx)<9||hypot(x-u,y-w)<4)return [[0,l+4],[1,r+4]];
        const desired=mid+4*dy/dx;
        const b=max(-4,l+r-4,min(4,l+r+4,round(desired)));
        return [[0,l+r-b+4],[1,b+4]];
      },
      judge([l,r]){
        const [p,q]=work(l,r),ok=p===q&&p===level;
        return [ok,"到左端做 "+p+" J，到右端做 "+q+" J。"+(ok?"沿線移動時做功為零。":p===q?"斜率吻合，平移這條線。":"改變斜率，先讓兩端等功。")];
      },
      motion:{ms:2600,labels:["從左端起算","掃過線段中點","核對右端的功"]},
      draw({L,A,C,W,P,R,bg,steel,dim,ink,gold,mint,blue},[l,r],tested,phase=1){
        const u=Y(l),w=Y(r);
        for(const i of range(9,-4)){L(168,Y(i),312,Y(i),i?steel:dim,i?1:2);L(240+18*i,28,240+18*i,172,i?steel:dim,i?1:2);}
        L(168,28,168,172,blue,2);L(312,28,312,172,blue,2);
        if(tested)P([[168,u],[240,100],[312,w]],dim,1.5);
        L(168,u,312,w,mint,3);C(168,u,7,mint,bg,2);C(312,w,7,mint,bg,2);
        if(!tested){
          C(240,(u+w)/2,11,"none",ink,2);
          for(const s of [-1,1])R(240+36*s-6,(u+w)/2+s*(w-u)/4-6,12,12,bg,mint,2);
        }
        C(240,100,4,ink);A(240,100,240+18*a,100-18*b,gold,3);
        W(77,100,"x = −4",blue,19);W(403,100,"x = 4",blue,19);
        W(77,62,l+" m",mint,19);W(403,62,r+" m",mint,19);
        if(tested){
          const [p,q]=work(l,r),x=168+144*phase,y=u+(w-u)*phase;
          L(240,100,x,y,ink,2.5);C(x,y,6,bg,gold,3);
          W(77,138,p+" J",ink,19);
          W(403,138,fmt(p+(q-p)*phase)+" J",phase===1?ink:gold,19);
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
      gesture:"把輪緣從正上方轉到半秒後會到的位置。逆時針為正，每格相差 1 rad/s。比較厚薄兩輪的轉角。",action:"接合",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),i=u<240?0:1,cx=120+240*i;
        if(abs(hypot(u-cx,w-100)-63)>27||w>155||hypot(x-cx,y-100)<17)return null;
        // Half a second of free rotation gives θ=ω/2 from the top.
        return [i,tick(4+2*atan2(cx-x,100-y),8)];
      },
      judge([a,b]){
        const [w,q]=join(a,b),ok=close(w,spin)&&close(q,loss);
        return [ok,"共同角速度 "+fmt(w)+" rad/s，損失 "+fmt(q)+" J。"+(ok?"轉速和動能都吻合。":!close(w,spin)?"左輪轉速每改一格，角動量改變量是右輪的兩倍。":"改變轉速差，同時維持總角動量。")];
      },
      motion:{ms:3200,labels:["各自旋轉","摩擦交換角動量","核對共轉損失"]},
      draw({R,C,W,L,A,mint,gold,blue,ink,dim,steel,bg},[a,b],tested,phase=1){
        const [w,q]=join(a,b),f=min(1,phase/.75);
        for(const [x,u,c,n] of [[120,a,mint,2],[360,b,gold,1]]){
          const point=(k,r)=>[x-r*sin(.5*k),100-r*cos(.5*k)];
          C(x,100,58,bg,steel,12*n);C(x,100,42,bg,c,2);
          for(let i=0;i<6;i++){
            // A constant internal clutch torque preserves 2ω₁+ω₂.
            const angle=.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w;
            const k=i*PI/3-PI/2-(tested?1.6*angle:.5*u);
            L(x+43*cos(k),100+43*sin(k),x+56*cos(k),100+56*sin(k),dim,4);
          }
          for(let i=-4;i<=4;i++)L(...point(i,62),...point(i,i?73:79),i?dim:ink,i?2:3);
          if(!tested){
            for(let j=0;j<28;j++)L(...point(j*u/28,66),...point((j+1)*u/28,66),c,3);
            C(...point(u,66),7,c,ink,1.6);
            if(u)A(...point(.78*u,66),...point(.93*u,66),c,2.6);
          }else C(x-62*sin(1.6*(.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w)),100-62*cos(1.6*(.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w)),5,c,ink,1.6);
          W(x,87,"I = "+n,ink,19);W(x,113,tested?Number((u+(w-u)*f).toFixed(2)):u,c,20);W(x,185,"rad/s",c,19);
        }
        if(tested){
          if(f===1){W(240,83,fmt(w),blue,19);W(240,106,"rad/s",blue,19);}
          W(240,140,fmt(q*f*(2-f))+" J",ink,19);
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
      gesture:"從秤臂末端拉出探針到金球的連線。空心圈是同距離的其他格點，點一下比較引力方向。可抓球重設距離。",action:"測扭矩",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        if(hypot(u-226,w-100)<14&&hypot(x-u,y-w)<6)return [0,a+5];
        if(hypot(u-226,w-100)<=14||hypot(u-X(a),w-Y(b))<=18)
          return [[0,tick((x-146)/16,10)],[1,tick((84-y)/16,4)]];
        const l=tick((u-146)/16,10)-5,r=tick((84-w)/16,4)+1;
        if(l*l+r*r!==a*a+b*b||hypot(u-X(l),w-Y(r))>12)return null;
        // A same-radius comparison changes direction without changing
        // the magnitude of the force from this ball.
        return [[0,l+5],[1,r-1]];
      },
      judge([x,y]){
        const q=ratio(x,y),ok=close(q,1)&&Math.sign(x)===dir;
        return [ok,"上、下兩球的力矩大小比為 "+fmt(q)+"。"+(ok?"垂直於秤臂的兩個分量恰好抵消。":close(q,1)?"力矩已抵消，再檢查合力方向。":q>1?"金球引力中垂直於秤臂的分量太大。":"下球的力矩仍然較大。")];
      },
      motion:{ms:3000,labels:["找兩球的引力方向","取垂直秤臂的分量","比較兩個力矩"]},
      draw({C,L,W,A,mint,gold,blue,bg,ink,steel,dim},[x,y],tested,phase=1){
        const h=X(x),k=Y(y);
        for(const i of range(11,-5))L(X(i),20,X(i),100,steel);
        for(const i of range(5,1))L(146,Y(i),306,Y(i),steel);
        if(!tested){
          const d=hypot(x,y),arc=i=>[X(d*cos(PI*i/80)),Y(d*sin(PI*i/80))];
          const visible=([x,y])=>x>=140&&x<=312&&y>=13&&y<=97;
          for(let i=0;i<80;i+=2){
            const a=arc(i),b=arc(i+1);
            if(visible(a)&&visible(b))L(...a,...b,gold,1.8);
          }
          for(let a=-5;a<=5;a++)for(let b=1;b<=5;b++){
            if(a*a+b*b===x*x+y*y)C(X(a),Y(b),5.6,bg,gold,2);
          }
          C(226,100,10,"none",ink,1.6);
          W(123,133,"r² = "+(x*x+y*y)+" dm²",ink,19);
        }
        L(226,100,226,180,blue,2,"4 4");L(63,100,226,100,dim,7);C(63,100,11,steel,ink,2);
        L(226,100,h,k,gold,2);C(226,100,5,ink);C(h,k,9,gold,ink,2);C(226,180,9,blue,ink,2);
        W(392,35,m+" kg",gold,19);W(392,63,"("+x+", "+y+")",ink,19);W(123,167,n+" kg",blue,19);
        if(tested){
          const q=ratio(x,y),a=39/max(1,q),f=min(1,2*phase);
          L(h,k,h+(226-h)*f,k,ink,2,"3 3");
          L(226,100,226,100+(k-100)*f,mint,3);
          if(phase>=.5){
            const step=2*phase-1;
            A(342,119,342,119-a*q*step,gold,3);
            A(342,119,342,119+a*step,blue,3);C(342,119,4,ink);
          }
          if(phase===1)W(406,119,"× "+fmt(q),mint,19);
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
      gesture:"沿綠色速率線掃出兩車走的距離差。上方拖動後車的虛線起點，實心車預覽取樣時的位置，碰到前車就停。",action:"重播",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[t,d]=g?.values||z;
        const start=342-d*20;
        if(abs(h-31)<25&&abs(u-start)<35)return [1,tick(2*d-2+(u-x)/10,26)];
        const sample=max(0,min(5,(u-65)/70));
        if(abs(u-X(sample))<=20&&abs(h-Y(run(sample,b,lag)[0]))<=24)return [0,tick((x-65)/35,10)];
        return null;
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
        let now=tested?5*phase:t;
        if(gain(min(now,nearest))>=d){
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
        if(!tested){
          const start=342-20*d;
          for(const h of [14,48])L(start-27,h,start+27,h,ink,2,"4 3");
          for(const k of [-27,27])L(start+k,14,start+k,48,ink,2,"4 3");
          C(start,14,6,ink,mint,2);
          for(let n=.025;n<t;n+=.05){
            const l=Y(run(n,a,0)[0]),r=Y(run(n,b,lag)[0]);
            if(abs(r-l)>.3)L(X(n),l,X(n),r,l>r?blue:gold,2.5);
          }
          W(218,69,"Δx = "+fmt(gain(t))+" m",ink,19);
        }
        L(max(26,x+25),35,367,35,blue,2,"3 3");W(427,69,fmt(gap)+" m",blue,19);
        for(const i of range(11))L(X(i/2),94,X(i/2),166,steel,1);
        L(65,166,415,166,dim,2);W(33,94,"12",ink,19);W(33,166,"0",ink,19);
        P([[65,94],[X(min(5,12/a)),Y(run(5,a,0)[0])],[415,Y(run(5,a,0)[0])]],gold,3);
        P([[65,94],[X(lag),94],[X(stop),166],[415,166]],mint,3);
        L(X(t),85,X(t),170,ink,2);C(X(t),Y(run(t,b,lag)[0]),7,mint,ink,2);
        W(X(t),186,t+" s",ink,19);
        if(tested){
          const p=X(now);
          L(p,91,p,166,blue,2,"4 3");
          C(p,Y(run(now,a,0)[0]),6,gold,bg,1.5);
          C(p,Y(run(now,b,lag)[0]),4,mint,bg,1.5);
          W(218,69,"Δx = "+fmt(gain(now))+" m",ink,19);
        }
      }
    };
  });

  kit.field("table-hanger","脫鉤後的兩個停點",v=>{
    const [brake,k,goal,low,high]=[[10,400,1.4,0,.14],[5,300,2.25,.45,1],[8,250,1.35,.30,.33]][v];
    // The line releases without an impulse as the basket meets the
    // unloaded spring. A ratchet holds the first maximum compression.
    const motion=(m,h)=>{
      const cart=4-m,speed=sqrt(5*m*h),stop=h+cart*speed*speed/(2*brake);
      const w=sqrt(k/m),e=10*m/k,z=e+hypot(e,speed/w);
      const tc=cart*speed/brake,tb=(PI-atan2(speed,e*w))/w;
      const frame=phase=>{
        if(phase<=.5)return [h*(2*phase)**2,h*(2*phase)**2];
        const t=max(tc,tb)*(2*phase-1),u=min(t,tc),a=w*min(t,tb);
        return [h+speed*u-brake*u*u/(2*cart),h+e*(1-cos(a))+speed*sin(a)/w];
      };
      return {speed,stop,z,frame,hit:abs(stop-goal)<=.01000001,held:z>=low&&z<=high};
    };
    const X=x=>43+99*x,Y=y=>67+61*y;
    return {
      prompt:"車與籃共 4 kg，理想滑輪，靜止放手，忽略其他阻力，g＝10 m/s²。籃碰彈簧（"+k+
        " N/m）時無衝擊脫鉤，車才受 "+brake+
        " N 煞車力。車須共走 "+goal+"±0.01 m，籃在最大壓縮時鎖住，壓縮量"+
        ["至多 14 cm。","至少 45 cm。","須在 30 至 33 cm 之間。"][v],
      hint:"先把吊籃下降的位能分給同速的車和籃。脫鉤後，車用自己的動能煞停。籃壓縮彈簧時還會繼續下降，重力做的功也得算進去。",
      why:"同一落差下互換車和籃的質量，車的煞車距離裡兩個質量只以乘積出現。為什麼彈簧的壓縮量卻可能大不相同？",
      axes:[{label:"吊籃質量（kg）",choices:range(13,.5,.25),rail:true,start:5},
        {label:"接簧落差（m）",choices:range(9,.2,.1),rail:true,start:2}],
      gesture:"升降左下兩欄任一配重，另一欄會跟著增減。上下移動右側彈簧座設定脫鉤落差。",
      action:"放下吊籃",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>346&&h>61){
          const grab=Y((g?.values||z)[1]);
          const offset=u<429&&h>grab+8?h-grab:0;
          return [1,tick((y-offset-Y(.2))/6.1,8)];
        }
        if(u>164||h<65)return null;
        const n=tick((164-y)/7,12);
        return [0,u<84?12-n:n];
      },
      judge([m,h]){
        const {speed,stop,z,hit,held}=motion(m,h);
        const note="脫鉤速率 "+fmt(speed)+" m/s，車共走 "+stop.toFixed(4)+" m，壓縮 "+fmt(z*100)+" cm。";
        return [hit&&held,note+(!hit?(stop>goal?"車超過目標。先減少脫鉤前走的距離。":"落差加大會同時增加牽引距離和煞車距離。"):
          !held?(z<low?"車已到位。若籃子更重，壓縮量會如何變化？":"籃壓得太深。試把部分配重移回車上。"):
          "車的停點和籃的鎖定位置都達標。")];
      },
      motion:{ms:3850,labels:["檢查兩邊配重","碰簧時脫鉤","核對兩個停點"]},
      draw({L,R,P,C,W,A,S,blue,gold,dim,steel,bg,ink,mint,red},[m,h],tested,phase=1){
        const {frame,speed,stop,z,hit,held}=motion(m,h);
        const f=tested?phase:0,[d,b]=frame(f),x=X(d),y=Y(b),bed=Y(h),end=tested&&phase===1;
        const rope=max(0,1-9*(f-.5));
        L(18,42,372,42,steel,7);
        for(let i=0;i<=30;i++)L(X(i/10),47,X(i/10),i%5?51:56,dim,1.3);
        L(X(goal),10,X(goal),59,mint,2,true);
        C(375,32,11,steel,dim,2);C(375,32,4,ink);
        L(375-min(1,rope)*(375-x-20),21,375,21,ink,2);L(386,32,386,32+max(0,y-53)*min(1,rope),ink,2);
        R(x-20,12,40,18,blue,bg,4);
        for(const j of [-12,12])C(x+j,34,5,bg,ink,1.4);
        C(x,21,4,end?(hit?mint:red):ink);
        R(370,y-21,32,20,gold,bg,4);
        for(let j=0;j<12;j++){
          const side=j<(m-.5)*4,i=side?j:j-(m-.5)*4;
          const cx=side?373:x-13,cy=side?y-16:16;
          C(cx+5*(i%6),cy+10*Math.floor(i/6),1.5,bg);
        }
        R(365,y,42,5,end?(held?mint:red):steel);
        S(386,y+5,386,bed+56,7,10,dim);R(361,bed+56,50,7,steel,dim,3);
        L(411,bed,463,bed,ink,1.5,true);
        L(440,Y(.2),440,Y(1),steel,5);
        for(let i=0;i<=8;i++)L(440,Y(.2+.1*i),449,Y(.2+.1*i),dim,1.4);
        C(440,bed,7,mint,ink,2);W(439,39,h+" m",mint,19);
        if(v===2)R(411,bed+61*low,14,61*(high-low),gold,"none",0);
        else L(411,bed+61*(v?low:high),425,bed+61*(v?low:high),gold,2.5);
        for(const [a,w,c]of [[44,4-m,blue],[124,m,gold]]){
          R(a-15,74,30,93,bg,dim,4);
          for(let i=0;i<12;i++)R(a-12,158-i*7,24,5,i<(w-.5)*4?c:steel,"none",1);
          R(a-19,161-7*(w-.5)*4,38,5,c,ink,2);
          W(a,183,w+" kg",c,19);
        }
        L(77,98,91,98,dim,2);L(77,123,91,123,dim,2);
        A(84,91,84,74,blue,2);A(84,130,84,147,gold,2);
        R(177,69,161,118,bg,steel,7);
        W(257,91,f>=.5?fmt(speed)+" m/s":"? m/s",ink,19);
        W(257,128,end?stop.toFixed(4)+" m":goal+" m",end?(hit?mint:red):blue,19);
        W(257,v===2?157:163,end?fmt(z*100)+" cm":["≤ 14 cm","≥ 45 cm","30–33 cm"][v],end?(held?mint:red):gold,19);
        if(v===2){
          // Magnify the three-centimetre tolerance so the two boundaries
          // are distinguishable even when the spring is drawn to scale.
          const gauge=cm=>257+12*(cm-31.5);
          L(197,176,317,176,steel,5);L(gauge(30),176,gauge(33),176,gold,5);
          if(end){
            const at=gauge(z*100),color=held?mint:red;
            if(at<197||at>317)A(at<197?214:300,176,at<197?194:320,176,color,2.5);
            else L(at,170,at,182,color,4);
          }
        }
      }
    };
  });

  kit.field("wall-friction","斜撐桿的兩個限位環",v=>{
    const [w,m]=[[12,.25],[18,.375],[10,.5]][v];
    const load=f=>({want:w-.6*f,limit:.8*f*m});
    const pin=(f,o)=>[335-2.88*f+.6*o,38+2.16*f+.8*o];
    const height=f=>100-2.8*load(f).want,side=[410,460];
    return {
      prompt:"將小塊視為質點。以斜桿將重 "+w+" N 的小塊壓在直牆。推力的水平分量為 0.8F、向上分量 0.6F，μₛ＝"+m+"。找出能保持靜止的最低與最高推力，設定兩個限位環。",
      hint:"推力太小，摩擦力向上。再加大推力，摩擦力會反向。兩個極限都要用當時的正向力計算。",
      why:"推得更用力也可能向上滑。當斜桿變得更接近水平，哪一種情況下不再有最高推力限制？",
      axes:["最低推力（N）","最高推力（N）"].map((label,i)=>({label,choices:range(12,5,5),rail:true,start:i?8:0})),
      gesture:"沿斜桿拖動兩個環，讓左圖的兩點分別落在色帶上、下緣。也可在右尺中央一次掃過兩端，或拖兩旁的記號微調。",action:"試撐",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[a,b]=g?.values||z;
        if(u>=398&&u<=476&&h>=18&&h<=183){
          // A sweep measures two signed friction demands. Touching just
          // one edge of the gauge must never erase the other stop.
          const force=p=>tick((w-(100-p)/2.8)/3-1,11);
          if(abs(u-435)>12){
            const i=u<435?0:1,p=height(i?b:a);
            if(abs(h-p)>21)return null;
            return [i,force(p+y-h)];
          }
          if(abs(y-h)<4||y<0||y>200)return [[0,a/5-1],[1,b/5-1]];
          const i=force(h),j=force(y);
          return [[0,min(i,j)],[1,max(i,j)]];
        }
        const d=(f,o)=>{const [x,y]=pin(f,o);return hypot(x-u,y-h);};
        const r=d(a,-10),s=d(b,10);
        if(min(r,s)>24)return null;
        const i=r<s?0:1,f=i?b:a;
        return [i,tick(f/5-1+((u-x)*.8+(y-h)*.6)/18,11)];
      },
      judge([a,b]){
        const low=load(a),high=load(b),i=close(low.want,low.limit),ok=i&&close(high.want,-high.limit);
        const reading=({want,limit})=>(close(want,0)?"":want>0?"↑":"↓")+fmt(abs(want))+"/"+fmt(limit)+" N";
        const note="摩擦需求／上限 · 低限 "+reading(low)+" · 高限 "+reading(high)+"。";
        if(ok)return [true,note+"兩環分別對準下滑和上滑的臨界點。"];
        if(a>=b)return [false,note+"兩次試撐的推力要由小到大。留意摩擦的方向。"];
        const {want,limit}=i?high:low;
        const feedback=want>limit+1e-7?"上推分量加上最大靜摩擦力仍不夠，小塊會下滑。":
          want< -limit-1e-7?"重力加上最大的向下靜摩擦力仍不夠，小塊會上滑。":
          i?"還能靜止。提高推力，找需要向下摩擦的臨界點。":
          "還能靜止。降低推力，找需要向上摩擦的臨界點。";
        return [false,note+(i?"看高限。":"看低限。")+feedback];
      },
      motion:{ms:2850,labels:["從零推力算起","檢查低限的摩擦","檢查高限的摩擦"]},
      draw({C,L,P,R,W,A,mint,blue,gold,steel,bg,ink,dim,red},[a,b],tested,phase=1){
        R(379,15,19,169,steel,dim,3);R(335,18,44,40,blue,ink,5);
        L(335,38,162.2,167.6,steel,16);
        for(const k of range(12,5,5))L(...pin(k,-5),...pin(k,5),dim,2);
        // The wedge contains all possible static friction forces.
        // The sloping white segment is the *required* force. Its end can
        // lie outside the wedge; that is not an actual friction force.
        const X=f=>29+1.94*f,Y=z=>98-2.28*z,point=f=>[X(f),Y(load(f).want)];
        const reach=load(60).limit;
        P([[X(0),Y(0)],[X(60),Y(reach)],[X(60),Y(-reach)]],blue,1.8,"#18384f",true);
        L(X(0),36,X(0),162,dim,1.4);L(X(0),Y(0),X(60),Y(0),dim,1.4,true);
        W(14,42,"f",ink,18);W(92,183,"F (N)",ink,17);
        for(let j=0;j<=60;j+=5)L(X(j),162,X(j),j%10?158:154,dim,1.4);
        W(40,17,a+" N",mint,18);W(116,17,b+" N",gold,18);
        const trial=j=>j?a+(b-a)*max(0,2*phase-1):a*min(1,2*phase);
        const first=tested?trial(0):a,last=tested?(phase<.5?first:trial(1)):b;
        L(...point(tested?0:first),...point(last),ink,2.4);
        L(435,19,435,181,dim,2);
        L(401,100,471,100,dim,1.6,true);
        for(let i=5;i<=60;i+=5)L(429,height(i),441,height(i),dim,1.5);
        if(!tested)L(435,height(a),435,height(b),ink,3);
        for(const [j,f,c] of [[0,a,mint],[1,b,gold]]){
          const [x,y]=pin(f,j?10:-10);
          C(x,y,8,c,bg,2);
          if(tested&&j&&phase<.5)continue;
          const effort=j?last:first,{want,limit}=load(effort);
          const z=side[j],target=height(effort),[px,py]=point(effort);
          L(px,py,px,162,c,1.3,true);
          if(j)P([[px,py-7],[px+7,py],[px,py+7],[px-7,py]],bg,1.4,c,true);
          else C(px,py,5.5,c,bg,1.4);
          const top=100-2.8*limit,end=100+2.8*limit;
          L(z,top,z,end,steel,9);
          for(const y of [top,end])L(z-9,y,z+9,y,c,2);
          if(!tested)L(435,target,z,target,c,2.5);
          else{
            // Draw the demand up to the static limit. Beyond it, leave
            // a gap and a red cross instead of claiming a kinetic force.
            const hit=max(top,min(end,target));
            if(abs(hit-100)>.1)A(z,100,z,hit,c,3);
            C(...pin(effort,0),4,c,ink);
          }
          if(tested&&abs(want)>limit+1e-7){
            for(const s of [-1,1])L(z-5,target-s*5,z+5,target+s*5,red,2.6);
          }else if(!tested)C(z,target,6,c,ink,1.5);
        }
        A(319,50,343,32,ink,3);A(358,63,358,105,gold,3);
        W(336,137,w+" N",gold,19);
      }
    };
  });

  kit.field("truss-bridge","兩車過橋的峰值",v=>{
    const caps=[[14,21,19,19,12],[11,16,21,20,11],[11.5,16,18,16,10]][v];
    const sites=[2,4,6,8,10],gaps=[...range(8,-9),...range(8,2)];
    // At section x, the influence line is triangular. The load enters
    // and exits continuously. A maximum must have one axle at x.
    const unit=(x,y)=>max(0,min(x,y)*(12-max(x,y))/24);
    const force=(x,p,d)=>12*unit(x,p)+6*unit(x,p+d);
    const high=(x,d,p=24)=>max(force(x,min(p,x),d),force(x,min(p,x-d),d));
    const anchor=(x,d)=>force(x,x,d)>=force(x,x-d,d)?x:x-d;
    const capacity=(s,j)=>caps[j]+(s===sites[j]?4:0);
    const fits=(s,d)=>sites.every((x,j)=>high(x,d)<=capacity(s,j)+1e-8);
    const best=min(...gaps.filter(d=>sites.some(s=>fits(s,d))).map(abs));
    const X=x=>108+22*x;
    return {
      prompt:"簡支桁架跨 12 m、高 2 m。藍車 12 kN、黃車 6 kN，視為向右緩行的點載重。每隔 2 m 以彎矩除以橋高估算兩側上弦合力。只補強一處 4 kN。調整車序，找出全程不超載的最短車距。",
      hint:"模型忽略橋重，弦力是該截面彎矩除以橋高。任一車經過該處時都可能出現峰值。先由整橋力矩平衡求左支承力，橋外的車不計。",
      why:"不同截面的峰值未必同時出現。若把補強夾和各處原有容量都左右對調，想保留原本的安全餘量，車隊該怎麼排？",
      axes:[{label:"補強位置（m）",choices:sites,start:v===2?3:0},
        {label:"黃車相對藍車（m）",choices:gaps,rail:true,start:v===1?12:4}],
      gesture:"按上弦接頭補強，讓藍車對正該處，往橋面拉出黃車的位置。可拖下排黃車編組。試車後查峰值是否真的出現在這一刻。",
      action:"試過橋",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[s,d]=g?.values||z;
        const gap=dx=>dx<0?tick(round(dx)+9,7):8+tick(round(dx)-2,7);
        if(h>=144&&h<=193&&u>=58&&u<=421)return [1,gap((x-240)/18)];
        if(h>=19&&h<=51&&u>=130&&u<=350){
          const j=tick((u-152)/44,4);
          if(y>=60&&abs(x-X(sites[j]))>20)return [[0,j],[1,gap((x-X(sites[j]))/22)]];
          return [[0,j],[1,gaps.indexOf(d)]];
        }
        if(h>51&&h<90&&abs(u-X(s+d))<21)return [1,gap((x-X(s))/22)];
        return null;
      },
      judge([s,d]){
        const peak=sites.map(x=>high(x,d)),bad=peak.findIndex((p,j)=>p>capacity(s,j)+1e-8);
        if(bad>=0){
          const x=sites[bad],p=anchor(x,d),other=p===x?p+d:p;
          return [false,x+" m 處需要 "+peak[bad]+" kN，上限 "+capacity(s,bad)+" kN。"+
            (p===x?"峰值出現在藍車經過這裡時。":"峰值出現在黃車經過這裡時。")+
            (other<=0||other>=12?"另一車沒有在橋上施力了。":"另一車在 "+other+" m。")];
        }
        const ok=abs(d)===best;
        return [ok,"各處峰值 "+peak.join("、")+" kN。"+
          (ok?"再靠近一格，任一車序都會有截面超載。":"五處都撐得住。換個車序或夾點，能把車距再縮短嗎？")];
      },
      motion:{ms:4700,labels:["前車上橋","補強處受力最大","五處各自的峰值"]},
      draw({L,R,P,A,C,W,ink,steel,bg,mint,blue,gold,red,dim},[s,d],tested,phase=1){
        const start=min(0,-d),end=max(12,12-d),at=anchor(s,d);
        const p=phase<=.5?start+(at-start)*2*phase:at+(end-at)*(2*phase-1);
        L(16,78,464,78,steel,6);L(108,78,372,78,dim,4);
        for(const x of [108,372])P([[x,80],[x+9,95],[x-9,95]],dim,2,steel,true);
        L(152,34,328,34,dim,5);
        for(let j=0;j<=5;j++){
          const a=X(j*2),b=X(j*2+2);
          L(a,j<3?78:34,b,j<3?34:78,steel,4);
        }
        for(const [j,x]of sites.entries()){
          const h=X(x),cap=capacity(s,j);
          L(h,35,h,77,dim,2);C(h,34,4,dim);
          if(s===x)R(h-11,25,22,18,mint,ink,4);
          W(h,13,x,s===x?mint:dim,19);
          W(h,106,cap,s===x?mint:ink,19);
          const f=Number(high(x,d,p).toFixed(1));
          W(h,130,tested?fmt(f):"—",tested?(f>cap+1e-8?red:mint):dim,19);
        }
        W(83,15,"m",dim,19);W(78,106,"上限 kN",ink,19);W(78,130,"峰值 kN",dim,19);
        W(420,33,"+4 kN",mint,19);A(24,40,80,40,ink,2);
        const wheel=(x,y,c)=>{
          if(x<17||x>463)return;
          R(x-12,y-19,17,11,c,bg,2);R(x+5,y-16,7,8,c,bg,2);
          for(const i of [-7,7])C(x+i,y-5,3,bg,ink,1.4);
          L(x,y-6,x,y,c,2);
        };
        if(tested){wheel(X(p),76,blue);wheel(X(p+d),76,gold);}
        else{
          L(X(s),45,X(s),78,mint,1.6,true);
          wheel(X(s),76,blue);wheel(X(s+d),76,gold);
          const x=X(s+d);
          if(x<17)A(32,65,12,65,gold,2);
          if(x>463)A(448,65,468,65,gold,2);
        }
        L(78,176,402,176,steel,4);
        for(const gap of gaps)L(240+18*gap,177,240+18*gap,185,dim,1.5);
        L(240,177,240,190,blue,2);
        wheel(240,175,blue);wheel(240+d*18,175,gold);
        W(440,164,(d>0?"+":"")+d+" m",gold,19);
      }
    };
  });

  kit.field("rocket-equation","熄火時接住樣本",v=>{
    const [M,w,m,K,target,budget]=[[20,100,4,40,65,750],[20,100,9,14.4,44.5,750],[16,80,4,10,62.5,2]][v];
    // A stationary launch rail transfers a sample to a freely coasting
    // probe. Synchronisation is external. Only the inelastic catch dissipates
    // the relative kinetic energy counted here.
    const trial=(fuel,x)=>{
      const rest=M-fuel,u=x/100*sqrt(1000*K/m),a=w*Math.log(M/rest);
      const b=(rest*a+m*u)/(rest+m),loss=.5*m*rest/(rest+m)*(u-a)**2;
      const speed=b+w*Math.log((rest+m)/(M-10+m));
      return {u,a,b,loss,speed,soft:loss<=budget,fast:abs(speed-target)<=.25};
    };
    const joules=h=>h<1?fmt(1000*h)+" mJ":fmt(h)+" J";
    return {
      prompt:"忽略外力，船含 10 kg 燃料共 "+M+" kg，從靜止分兩次同向噴進，排氣相對速率 "+w+
        " m/s。中途黏接由靜止彈簧座（"+K+" kN/m）同向送出的 "+m+
        " kg 樣本。用完燃料，末速須為 "+target+"±0.25 m/s，接合動能損失須在 "+budget+" J 以內。",
      hint:"每次噴進增速＝排氣速率乘 ln（該段初質量／末質量）。彈性位能全轉成樣本動能。接合時先用動量守恆求共同速度，再對照接合前後的總動能。",
      why:"中途加入質量會改變第二段的增速。若把樣本調到和船同速再接合，能完全避免哪一種能量損失？",
      axes:[{label:"首段燃料（kg）",choices:range(9,1),rail:true,start:1},
        {label:"彈簧壓縮量（cm）",choices:range(15,0,5),rail:true,start:6}],
      gesture:"移動上排隔板分配燃料。下排往左壓樣本，讓彈簧加速它。船與樣本分開量速，自動安排相遇。",
      action:"接合試飛",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>260)return null;
        if(h<61)return [0,tick((x-28)/21-1,8)];
        return h>122?[1,tick((211-x)/11,14)]:null;
      },
      judge([fuel,x]){
        const {a,b,u,loss,speed,soft,fast}=trial(fuel,x);
        const note="船與樣本分別為 "+a.toFixed(3)+"、"+fmt(u)+" m/s，接合後 "+b.toFixed(3)+" m/s。損失 "+joules(loss)+"，末速 "+speed.toFixed(3)+" m/s。";
        return [soft&&fast,note+(!soft?(u>a?"樣本追撞太快，縮小它和船的速差。":"船追上樣本時太快，先設法降低相對速率。"):
          !fast?(speed>target?"接合夠輕，但末速過高。":"接合夠輕，末速還不足。"):
          u>a?"接住樣本時船速增加，兩項都達標。":"接住樣本時船速減少，兩項都達標。")];
      },
      motion:{ms:4100,labels:["分配兩段燃料","接合前的兩個速率","樣本一起加速"]},
      draw({L,R,C,P,A,S,W,bg,steel,dim,ink,gold,blue,mint,red},[fuel,x],tested,phase=1){
        const {a,b,u,loss,speed,fast,soft}=trial(fuel,x);
        const f=tested?min(1,2*phase):0,r=tested?max(0,2*phase-1):0;
        const used=f*fuel+r*(10-fuel);
        const ship=r>0?b+w*Math.log((M-fuel+m)/(M-used+m)):w*Math.log(M/(M-used));
        const sample=u*sin(PI*f/2);
        W(79,16,fuel+" kg",blue,19);W(193,16,10-fuel+" kg",gold,19);
        for(let j=0;j<10;j++){
          const p=28+21*j,d=18*max(0,min(1,1+j-used));
          R(p,34,18,19,bg,dim,2);
          if(d>0)R(p+18-d,34,d,19,j<fuel?blue:gold,"none",2);
        }
        R(22+21*fuel,28,9,30,mint,ink,3);
        R(65,81,70,24,blue,ink,6);
        P([[135,81],[156,93],[135,105]],ink,2,steel,true);
        P([[65,86],[48,80],[48,106],[65,100]],dim,2,steel,true);
        if(tested&&phase>0&&phase!==.5&&phase<1)P([[47,87],[23,93],[47,99]],gold,1.8,gold,true);
        if(r>0)R(97,83,19,20,gold,bg,3);
        for(const y of [67,120]){
          L(73,y,246,y,steel,1.5);L(73,y-4,73,y+4,dim,2);
        }
        if(ship>0)A(73,67,73+1.85*ship,67,blue,3);
        const h=211-2.2*x*cos(PI*f/2);
        L(23,166,241,166,steel,5);R(19,131,10,35,dim);
        S(29,151,h-11,151,9,7,dim);
        R(204-2.2*x,164,14,10,mint,ink,2);
        if(!r){
          R(h-11,138,22,25,gold,ink,3);
          if(sample>0)A(73,120,73+1.85*sample,120,gold,3);
        }
        W(132,185,x+" cm",mint,19);
        R(266,8,205,184,bg,steel,10);
        const fields=[
          ["第一段",tested?(f===1?a:ship).toFixed(3)+" m/s":"—",blue],
          ["樣本",tested?sample.toFixed(3)+" m/s":"—",gold],
          ["接合後",r>0?b.toFixed(3)+" m/s":"—",ink],
          ["損失",r>0?joules(loss):"≤ "+budget+" J",r>0?(soft?mint:red):dim],
          [r>0?"船速":"目標",r>0?ship.toFixed(3)+" m/s":target+" m/s",tested&&phase===1?(fast?mint:red):ink]
        ];
        for(const [i,[label,val,c]]of fields.entries()){
          W(303,30+35*i,label,dim,19);W(400,30+35*i,val,c,19);
        }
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
      gesture:"拉峰頂增減模組。也可抓住支架中的一塊，連同上面的模組搬到另一峰，總塊數不變。",action:"拍三峰",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),h=g?.values||z;
        const i=tick((u-100)/140,2),j=tick((x-100)/140,2);
        const top=Y(h[i]);
        if(abs(u-X(i))>29||w<top-21||w>150)return null;
        const q=h.map((v,k)=>[k,v-1]);
        if(i!==j&&abs(x-X(j))<=50){
          const count=min(1+Math.floor(max(0,w-top)/23),h[i]-1,5-h[j]);
          q[i][1]-=count;q[j][1]+=count;return q;
        }
        if(w-top<=8&&abs(x-u)<38)q[i][1]=tick(h[i]-1+(w-y)/23,4);
        return q;
      },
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
          if(!tested)for(let j=1;j<z;j++){
            const u=141-23*j;
            L(x-7,u-2,x+7,u-2,ink,1.2);L(x-7,u+2,x+7,u+2,ink,1.2);
          }
          C(x,y,7,blue,ink,2);
          if(tested&&k.slice(0,i).every(w=>w>0)&&(at>=i+.5||i===stall&&at===stop))W(x,y-18,k[i]<0?"×":k[i]+" J",mint,19);
        }
        P(curve,ink,2.5);L(30,157,450,157,dim,2);
        for(const [i,d]of [p,q].entries())W(170+140*i,178,(d?"−":"")+d+" J",tested&&at<i+1?dim:gold,19);
        if(tested){
          const i=Math.floor(at),height=h[i]*(1-cos(2*PI*(at-i)))/2;
          const x=30+140*at,y=Y(height);
          L(x,y,x,150,mint,1.5,"4 4");C(x,y,6,gold,bg,2);
        }
        W(50,177,"× "+(h[0]+h[1]+h[2]),blue,19);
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
        R(305,t-35,66,28,steel,ink,3);W(338,t-21,"120 N",ink,19);
        const target=41+4.6*d;
        L(126,41,126,target,mint,2);L(116,41,136,41,mint,2);L(60,target,136,target,mint,2,"4 3");
        C(126,target,6,mint,ink,1.5);
        W(174,(target+41)/2,d+" cm",mint,19);
        C(338+r,t,8,gold,ink,2);C(338-r,t,8,gold,ink,2);
        W(338,24,a+" cm²",gold,19);
        if(tested){
          const pull=min(f,cap)*min(1,phase/.3);
          const output=eta*pull*a/2;
          if(output>0)A(435,133,435,133-.66*output,gold,3);
          L(422,53.8,447,53.8,ink,2);
          W(204,122,fmt(pull)+" N",canLift?ink:gold,19);
          W(204,147,Number((h*travel).toFixed(2))+" cm",blue,19);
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
        W(382,72,angle+"°",gold,19);W(382,108,u+" m/s",gold,19);W(67,173,h+" m",blue,19);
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
            W(382,151,fmt(speed)+" m/s",mint,19);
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
        W(113,177,r+" m",gold,19);W(344,163,h+" m",mint,19);
      }
    };
  });

})(window.ProbeLab);
