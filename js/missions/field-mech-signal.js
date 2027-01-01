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

  kit.field("freefall","修復落球底片",v=>{
    // The first displacement sets the scale. The flash interval and g
    // need not be known separately to identify the damaged exposures.
    const [step,i,j]=[[.5,1,3],[1,2,3],[2,2,4]][v];
    const loss=k=>step*k*k, choices=range(17,0,step);
    const fixed=[1,2,3,4].filter(k=>k!==i&&k!==j);
    const names=[i,j].map(k=>"#"+k+"（m）");
    const frame=(a,b)=>[a/(i*i),b/(j*j)];
    const ordinate=d=>24+9.5*d/step;
    return {
      prompt:"真空中從靜止落下，每隔相同時間拍一張，釋放時是 #0。中央留下 #"+fixed[0]+" 和 #"+fixed[1]+"。把兩側缺失的球影放回各自拍攝時的落距。",
      hint:"看中央的落距刻度。若拍攝時間加倍，從靜止開始的落距會是幾倍？先用一張完整的底片推算第一拍。",
      why:"等時連拍下，從靜止落下的總距離和拍數平方成正比。只看底片，能分辨是快門間隔較長，還是當地重力較強嗎？",
      axes:[{label:names[0],choices,rail:true,start:5},{label:names[1],choices,rail:true,start:12}],
      gesture:"上下拖動藍、金兩列的球影。數字是拍次，左尺單位為 m。",
      action:"沖洗底片",
      aim(x,y,values,grab){
        const [u]=from(grab,x,y),part=u>=72&&u<=189?0:u>=324&&u<=435?1:-1;
        return part<0?null:[part,tick((y-24)/9.5,16)];
      },
      judge([a,b]){
        const [s,t]=frame(a,b),ok=close(s,step)&&close(t,step);
        return [ok,"兩張各自反推的第一拍落距為 "+fmt(s)+"、"+fmt(t)+" m。"+
          (ok?"兩張都能接回中央的紀錄。":close(s,t)?"兩張彼此相符，卻接不上原底片。試用中央的拍次校準。":
          "把中央的球影也換算成第一拍，比較哪一列偏高或偏低。")];
      },
      motion:{ms:3100,labels:["放手不推球","逐拍留下球影","核對兩張缺片"]},
      draw({C,L,R,W,bg,ink,dim,blue,gold,mint,steel,red},[a,b],tested,phase=1){
        R(67,8,385,184,steel,dim,9);
        for(const x of [79,440])for(let t=0;t<11;t++)R(x-5,16+16*t,10,8,bg,"none",2);
        for(const [x,w] of [[92,86],[188,143],[341,86]])R(x,14,w,172,bg,dim,5);
        for(let k=0;k<=16;k++){
          const y=ordinate(k*step);
          L(56-(k%4?0:6),y,67,y,dim,1.5);
          if(k%4===0)W(30,y,fmt(k*step),ink,19);
          L(97,y,262,y,steel,1,k%4!==0);L(302,y,422,y,steel,1,k%4!==0);
        }
        const stamp=tested?4*phase:4;
        if(tested){
          const y=ordinate(loss(stamp));
          L(250,24,250,y,mint,2);C(250,y,7,ink,mint,2);
          L(97,y,261,y,mint,1.4,"3 4");L(305,y,422,y,mint,1.4,"3 4");
        }
        for(const k of fixed){
          if(k>stamp)continue;
          const y=ordinate(loss(k));
          C(222,y,8,mint,ink,1);W(282,y,"#"+k,mint,19);
        }
        for(const [part,x,d,color] of [[i,135,a,blue],[j,384,b,gold]]){
          const y=ordinate(d),match=close(d,loss(part));
          const seen=tested&&part<=stamp;
          if(seen){
            L(x,24,x,y,match?mint:red,3);
            const spot=ordinate(loss(part));
            C(222,spot,6,"none",color,2);
            L(min(x,222),spot,max(x,222),spot,color,2,"4 4");
          }
          L(x-36,y,x+36,y,color,2);
          C(x,y,16,steel,seen?(match?mint:red):color,2.5);
          W(x,y,"#"+part,color,19);
        }
      }
    };
  });

  kit.field("measurement-error","偏尺裁料台",v=>{
    const [zero,end,width,ref]=[[2,57,20,30],[6,51,30,40],[4,64,20,20]][v];
    const factor=(end-zero)/50;
    const cut=(a,b)=>{
      const left=(a-zero)/factor,right=(b-zero)/factor;
      const check=[(left+right)/2,right,left][v],size=right-left;
      return {size,check,ok:close(size,width)&&close(check,ref)};
    };
    const targets=["中央","右端","左端"];
    const X=s=>30+6.6*s;
    return {
      prompt:"單位 mm。量尺讀值隨真位置線性變化，真 0 和 50 分別讀到 "+zero+" 和 "+end+"。用兩刀裁出真長 "+width+" 的銅片，讓"+targets[v]+"在真位置 "+ref+"。",
      hint:"先比較兩個標準點相隔幾格。量長度只用刻度差，定位時還要把真零點處的讀數加回去。",
      why:"兩個讀值相減能消掉零點偏差，仍會保留刻度伸縮造成的誤差。只用同一把尺量十次再平均，能解決哪一種誤差？",
      axes:[{label:"藍刀讀值（mm）",choices:range(23,8),rail:true,start:9},
        {label:"金刀讀值（mm）",choices:range(31,34),rail:true,start:21}],
      action:"裁切驗收",gesture:"拖藍刀或金刀改切口。抓銅色片材的中央左右移，兩把刀會一起走，保留相同刀距。",
      aim(x,y,values,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||values;
        const d=round((x-u)/6.6);
        if(abs(w-124)<=22&&abs(u-X((a+b)/2))<=max(22,3.3*(b-a))){
          const shift=max(8-a,34-b,min(30-a,64-b,d));
          return [[0,a-8+shift],[1,b-34+shift]];
        }
        if(abs(u-X(a))<31&&w>=12&&w<=81)return [0,tick(a-8+d,22)];
        if(abs(u-X(b))<31&&w>=147&&w<=195)return [1,tick(b-34+d,30)];
        return null;
      },
      judge([a,b]){
        const {size,check,ok}=cut(a,b);
        return [ok,"實長 "+fmt(size)+" mm。"+targets[v]+"在 "+fmt(check)+" mm。"+
          (ok?"尺寸和位置都符合圖面。":close(size,width)?"刀距已經正確。兩刀同時往哪邊移能改變位置又保留長度？":
          size>width?"切得太長。要把真長換成兩刀的讀值差，先算 1 mm 對應多少格。":"切得太短。先把兩刀的讀值差拉大。")];
      },
      motion:{ms:2800,labels:["定位真零點","量標準五十毫米","量切下的銅片"]},
      draw({P,R,C,L,W,bg,dim,ink,mint,gold,blue,steel,red},[a,b],tested,phase=1){
        const l=X(a),r=X(b),{size,ok}=cut(a,b);
        R(17,73,441,38,steel,dim,4);
        for(let i=0;i<=64;i++){
          const x=X(i);L(x,109,x,109-(i%5?6:i%10?10:14),ink,1.35);
          if(i%10===0)W(x,84,i,ink,19);
        }
        R(23,114,435,20,"#68463a",dim,3);
        R(l,114,r-l,20,"#c88750",tested&&phase===1?(ok?mint:red):ink,2);
        for(const [x,n,c,s] of [[l,a,blue,-1],[r,b,gold,1]]){
          const edge=s<0?69:139;
          P([[x-13,edge+s*17],[x+13,edge+s*17],[x,edge]],c,2,c,true);
          L(x,s<0?96:edge,x,133,c,2.8);R(x-24,edge+s*33-13,48,26,bg,c,5);
          W(x,edge+s*33,n,c,19);
        }
        if(tested){
          const t=min(1,phase*2),p=X(zero+t*(end-zero));
          L(X(zero),126,p,126,mint,2.5);L(X(zero),114,X(zero),132,mint,2);
          L(p,110,p,133,mint,2);
          if(phase>.5){
            const s=2*phase-1,u=l+(r-l)*s;
            L(l,118,u,118,ink,3);L(u,114,u,133,ink,2);
            W(124,166,fmt(s*size)+" mm",phase===1?(ok?mint:red):ink,19);
          }else W(124,166,fmt(50*t)+" mm",mint,19);
        }
        else{
          const m=(l+r)/2,span=min(34,(r-l)*.34);
          L(m-span,124,m+span,124,bg,3);
          for(const d of [-1,1])P([[m+d*(span-5),119],[m+d*span,124],[m+d*(span-5),129]],bg,2);
          for(const [a,b] of [[23,l],[r,458]])for(let x=a+4;x+12<b;x+=14)L(x,131,x+11,117,dim,1.4);
        }
      }
    };
  });

  kit.field("newton2","冰面的單次修正",v=>{
    const [m,time,u,w,tx,ty]=[[2,2,-1,1,-5,5],[4,2,1,0,4,-1.5],[2,2,2,-1,2,-1]][v];
    const position=(fx,fy,t)=>[u*t+fx*t*t/(2*m),w*t+fy*t*t/(2*m)];
    const trial=(fx,fy)=>{
      const [x,y]=position(fx,fy,time),speed=hypot(u+time*fx/m,w+time*fy/m);
      return {x,y,speed,ok:close(x,tx)&&close(y,ty)&&(v!==2||close(speed,0))};
    };
    return {
      prompt:"無摩擦冰面。右、上為正，"+m+" kg 車從原點以 ("+u+", "+w+") m/s 滑行。施恆力 "+time+" s，讓車在這一刻"+(v===2?"停在":"抵達")+" ("+tx+", "+ty+") m。",
      hint:"先假想不出力，看看慣性把車帶到哪裡。目標和那一點的差，才是加速度在兩個方向上各要貢獻的位移。",
      why:"力決定加速度。橫向和縱向各自滿足位移等於初速乘時間，再加上加速度乘時間平方的一半。若推力只能維持一半時間，剩下時間滑行，該怎麼調力？",
      axes:[{label:"圖面左右的力（N）",choices:range(9,-4),start:4,rail:true},{label:"圖面上下的力（N）",choices:range(9,-4),start:4,rail:true}],
      gesture:"從右圖藍環拉出速度變化，讓箭頭抵達預計的末速度。右圖每格對應 1 N 推力。",
      action:"推車",
      aim(x,y,values,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||values;
        if(min(hypot(u-378,w-103),hypot(u-378-17*a,w-103+17*b))>23)return null;
        if(hypot(x-u,y-w)<4)return [0,a+4];
        return [[0,tick((x-310)/17,8)],[1,tick((171-y)/17,8)]];
      },
      judge([fx,fy]){
        const {x,y,speed,ok}=trial(fx,fy);
        return [ok,"終點 ("+fmt(x)+", "+fmt(y)+") m，末速率 "+fmt(speed)+" m/s。"+
          (ok?"兩方向都補足了位移。":!close(x,tx)?(x<tx?"落在目標左側。水平力要往正向調。":"落在目標右側。往左修正水平力。"):
          "水平方向已對準。保持水平力，檢查圖面上下方向的初速和加速度。")];
      },
      motion:{ms:2600,labels:["同一初速度出發","比較有推與沒推","看終點偏差"]},
      draw({R,L,A,C,P,W,mint,gold,red,dim,steel,blue,ink,bg},[fx,fy],tested,phase=1){
        const pos=([x,y])=>[132+10*x,101-10*y],goal=pos([tx,ty]),start=pos([0,0]);
        const {ok}=trial(fx,fy),t=time*phase,c=phase<1?gold:ok?mint:red;
        R(19,9,226,182,bg,dim,12);
        for(let j=-8;j<=8;j++){
          const h=j===0?dim:steel;
          L(37,101+10*j,227,101+10*j,h,1);
          L(132+10*j,17,132+10*j,185,h,1);
        }
        C(...goal,9,"none",mint,2);C(...goal,2,mint);
        A(...start,...pos([u*time,w*time]),blue,2.5);
        const [a,b]=tested?pos(position(fx,fy,t)):start;
        if(tested){
          const inertial=pos([u*t,w*t]);
          C(...inertial,6,bg,blue,2);
          L(...inertial,a,b,ink,1.5,"3 4");
          P(range(33).map(k=>pos(position(fx,fy,k*t/32))),c,2.5);
        }
        R(a-7,b-5,14,10,steel,tested?c:gold,4);C(a,b,2,ink);
        R(302,29,152,149,steel,dim,6);
        for(let j=0;j<=8;j++){
          L(310+j*17,35,310+j*17,171,j===4?ink:bg,1.25);
          L(310,35+j*17,446,35+j*17,j===4?ink:bg,1.25);
        }
        const ox=378-17*u*m/time,oy=103+17*w*m/time;
        const pend=[378+17*fx,103-17*fy];
        L(ox,35,ox,171,dim,1.5,true);L(310,oy,446,oy,dim,1.5,true);
        if(fx||fy)A(ox,oy,...pend,mint,2.3);
        A(ox,oy,378,103,blue,3);
        if(fx||fy)A(378,103,...pend,gold,2.5);
        if(fx||fy)C(...pend,6,gold,ink,1.4);
        C(378,103,8,"none",blue,2.5);
        C(ox,oy,3.7,ink);
        W(378,15,"("+(u+time*fx/m)+", "+(w+time*fy/m)+") m/s",mint,19);
      }
    };
  });

  kit.field("torque-equilibrium","吊橋的斜拉索",v=>{
    // The point where a perpendicular from the hinge hits the cable
    // is generally neither the eye on the deck nor the overhead pulley.
    const [pull,target,limit,short]=[[10,4.8,.9,true],[12,9,1,true],[10,7.2,.9,false]][v];
    const geometry=(r,p)=>{
      const length=hypot(r-p,.6),lever=.6*r/length,moment=lever*pull;
      const lengthOK=short?length<=limit:length>=limit,match=abs(moment-target)<=.04;
      return {length,lever,moment,match,lengthOK,ok:match&&lengthOK};
    };
    const X=d=>66+236*d;
    return {
      prompt:"水平吊橋左端鉸接，重力矩 "+target+" N·m。上滑輪高 0.6 m，繩張力 "+pull+" N。讓兩力矩相差不超過 0.04 N·m，斜繩"+(short?"至多":"至少")+limit+" m。位置皆從鉸鏈向右量。",
      hint:"把張力拆成沿橋和垂直橋的分量，哪一個會轉動橋面？或從鉸鏈向斜繩畫垂線，量出真正的力臂。",
      why:"拉力不變，力臂才決定力矩。掛點往外移時，繩也變得更斜。若滑輪只能放在鉸鏈正上方，無限加長橋面能讓力臂超過滑輪的高度嗎？",
      axes:[{label:"橋面掛點（m）",choices:range(7,.6,.1),start:4,rail:true},
        {label:"上滑輪位置（m）",choices:range(13,0,.05),start:1,rail:true}],
      action:"放開橋閂",gesture:"從鉸鏈向斜索拉出垂直力臂，或從橋面拉到上軌架索。拖白環可平移整條索而不改變繩長。",
      aim(x,y,values,g){
        const [u,w]=from(g,x,y),[r,p]=g?.values||values;
        const eye=x=>tick((x-X(.6))*10/236,6),top=x=>tick((x-X(0))*20/236,12);
        if(hypot(u-66,w-170)<=25){
          // The cable through the foot (dx,dy) is normal to that vector:
          // dx·x+dy·y=dx²+dy². Intersect it with bridge and pulley rails.
          const dx=x-66,dy=max(0,170-y);
          if(dx<26)return [0,round(10*r)-6];
          const base=dx+dy*dy/dx;
          return [[0,eye(66+base)],[1,top(66+base-141.6*dy/dx)]];
        }
        if(abs(w-99.2)<27&&abs(u-X((r+p)/2))<30){
          const i=round(10*r)-6,j=round(20*p);
          const move=max(-i,-Math.floor(j/2),min(6-i,Math.floor((12-j)/2),round((x-u)/23.6)));
          return [[0,i+move],[1,j+2*move]];
        }
        if(w>=143&&u>=181&&u<=375){
          if(y<70)return [[0,eye(u)],[1,top(x)]];
          return [0,abs(u-X(r))<=25?eye(x):round(10*r)-6];
        }
        if(w<=55&&u>=43&&u<=233){
          if(y>124)return [[1,top(u)],[0,eye(x)]];
          return [1,abs(u-X(p))<=25?top(x):round(20*p)];
        }
        return null;
      },
      judge([r,p]){
        const {length,lever,moment,ok,match}=geometry(r,p);
        return [ok,"繩長 "+fmt(length)+" m，力臂 "+fmt(lever)+" m，拉力矩 "+fmt(moment)+" N·m。"+
          (ok?"橋能在容許誤差內保持水平。":match?(short?"力矩已合適。把兩個掛點的水平距離縮短，再檢查力臂。":"力矩已合適。把兩點水平拉開，再調整力臂。"):
          moment<target?"橋會下沉。怎麼加長力臂，同時符合斜繩的長度限制？":"橋會抬起。先縮短垂直力臂。")];
      },
      motion:{ms:2600,labels:["找拉力作用線","找出垂足","量出垂直力臂"]},
      draw({A,L,C,R,P,W,blue,steel,bg,ink,dim,mint,gold,red},[r,p],tested,phase=1){
        const u=X(r),h=X(p),y=170,top=y-236*.6;
        const {moment,match,length,ok}=geometry(r,p);
        L(48,top,231,top,steel,9);
        for(let j=0;j<13;j++)L(X(j*.05),top-5,X(j*.05),top+5,dim,1.6);
        L(27,top,27,82,dim,2);L(27,109,27,y,dim,2);L(20,top,34,top,dim);L(20,y,34,y,dim);
        W(31,96,"0.6 m",ink,19);
        R(56,y-6,309,13,steel,dim,3);
        for(let j=0;j<=12;j++)L(X(.1*j),y-4,X(.1*j),y+5,dim,1.5);
        P([[52,191],[66,y],[80,191]],dim,2,steel,true);
        C(66,y,8,ink,steel,3);
        L(u,y,h,top,tested?dim:gold,3);
        if(tested){
          const t=min(1,phase*2);
          L(u,y,u+(h-u)*t,y+(top-y)*t,gold,3);
        }
        C(h,top,12,bg,blue,3);C(h,top,5,blue);
        C(u,y,8,gold,ink);
        if(!tested){const mid=(u+h)/2;C(mid,99.2,9,bg,ink,3);L(mid-14,99.2,mid+14,99.2,ink,2);}
        const t=(r-p)*r/(length*length),fx=u+(h-u)*t,fy=y+(top-y)*t;
        if(!tested){
          L(66,y,fx,fy,mint,1.6,"5 4");C(fx,fy,4.5,bg,mint,2);
          C(66,y,13,"none",mint,1.7);
        }
        if(tested){
          if(t<0||t>1){
            const a=t<0?u:h,b=t<0?y:top,f=min(1,phase*2);
            L(a,b,a+f*(fx-a),b+f*(fy-b),gold,1.7,"4 3");
          }
          if(phase>=.5){
            const a=2*phase-1,dx=(h-u)/(236*length),dy=(top-y)/(236*length);
            L(66,y,66+(fx-66)*a,y+(fy-y)*a,mint,2.4,"4 3");
            C(fx,fy,4,mint);
            if(phase===1){
              const sign=t<.5?1:-1;
              P([[fx+8*sign*dx,fy+8*sign*dy],[fx+8*(sign*dx+dy),fy+8*(sign*dy-dx)],[fx+8*dy,fy-8*dx]],ink,1.5);
            }
          }
          if(phase===1&&!match)A(360,y,360,y+(moment<target?18:-30),red,2.8);
        }
        W(355,30,p+" m",blue,19);
        W(399,137,r+" m",gold,19);
        W(398,83,tested&&phase===1?fmt(moment)+" N·m":pull+" N",tested&&phase===1?(ok?mint:red):ink,19);
      }
    };
  });

  kit.field("hookes-law","雙段手感按鍵",v=>{
    // A stop keeps the plunger in place until the finger overcomes
    // preload. Once it moves, force rises linearly with further travel.
    const [first,stroke,last]=[[3,2,7],[4.5,3,9],[5,1,7.5]][v];
    const springs=[1,1.5,2,2.5],angle=q=>PI*(.75+q*.375);
    const load=(k,q)=>{
      const a=k*q,b=k*(q+stroke);
      return {a,b,ok:close(a,first)&&close(b,last)};
    };
    return {
      prompt:"按鍵用線性彈簧，忽略摩擦。剛要壓動時需 "+first+" N，再壓 "+stroke+" cm 時需 "+last+" N。選彈簧常數 k（N/cm），轉螺帽設定初始壓縮量。",
      hint:"兩次施力的差和新增的壓縮量能告訴你 k。想想最初那一段彈簧形變來自哪裡。",
      why:"預壓決定按鍵開始移動的門檻，彈簧常數決定後續施力增加得多快。若只調螺帽，能讓起始力變大，卻維持按到底所需的力嗎？",
      axes:[{label:"彈簧常數（N/cm）",choices:springs},{label:"預壓縮量（cm）",choices:range(17,0,.25),start:4,rail:true}],
      action:"壓到底",gesture:"點上排的彈簧，再轉右側金色螺帽。虛線標記按壓前的位置。",
      aim(x,y,values,grab){
        const [a,b]=from(grab,x,y);
        if(b<66)return fresh(grab)?[0,tick((a-69)/114,3)]:null;
        if(a<326||hypot(x-398,y-123)<9)return null;
        const u=atan2(y-123,x-398)/PI;
        return [1,tick(((u<.5?u+2:u)-.75)/.09375,16)];
      },
      judge([k,q]){
        const {a,b,ok}=load(k,q);
        return [ok,"起始 "+fmt(a)+" N，壓到底 "+fmt(b)+" N。"+
          (ok?"兩個位置都達標。":close(b-a,last-first)?"兩次的力差正確。保留彈簧，轉螺帽平移兩個讀值。":
           b-a<last-first?"力增加得太慢。試用較硬的彈簧。":"按下去時力增加得太快。換一支較軟的彈簧。")];
      },
      motion:{ms:2700,mid:0.35,labels:["托住預壓","剛開始移動","按到指定深度"]},
      draw({R,C,S,P,L,A,W,dim,bg,ink,steel,blue,mint,gold,red},[k,q],tested,phase=1){
        const {a,b,ok}=load(k,q);
        springs.forEach((z,i)=>{
          const x=69+114*i,c=k===z?mint:dim;
          R(x-49,9,98,50,bg,c,8);
          S(x-37,23,x+37,23,[10,7,5,4][i],6,c);
          W(x,44,z,c,19);
        });
        const travel=tested?max(0,(phase-.35)/.65)*stroke:0;
        const x=40+q*15,end=259-travel*15;
        R(20,103,291,43,bg,dim,4);
        R(22,114,x-20,20,steel,dim,2);
        R(x,97,11,55,gold,ink,2);L(259,92,259,154,dim,2,true);
        S(x+11,125,end,125,[10,7,5,4][springs.indexOf(k)],14,mint);
        R(end,100,12,49,steel,ink,4);R(end+12,116,20,18,blue);
        R(end+32,95,15,59,steel,blue,5);
        if(tested){
          const force=phase<.35?a*phase/.35:k*(q+travel);
          if(force>0)A(end+50+force*3,122,end+50,122,phase<1?blue:ok?mint:red,3);
          if(phase>=.35)W(78,174,fmt(a)+" N",close(a,first)?mint:red,19);
          W(241,174,fmt(force)+" N",phase<1?blue:close(b,last)?mint:red,19);
        }
        const at=(theta,r)=>[398+r*cos(theta),123+r*sin(theta)];
        C(398,123,42,steel,dim);
        for(let i=0;i<=16;i++)L(...at(angle(i/4),34),...at(angle(i/4),42),i%4?dim:ink,2);
        P(range(6).map(i=>at(i*PI/3,24)),gold,2,bg,true);
        L(398,123,...at(angle(q),34),gold,4);C(...at(angle(q),34),5,gold);
        W(398,181,q+" cm",ink,19);
      }
    };
  });

  kit.field("rolling-motion","冰坡留住的轉動",v=>{
    const [target,cap]=[[2.2,4],[2.3,5],[2.1,10]][v],keep=v===2;
    const roll=(b,h)=>{
      // v² at the join follows from total energy on the rough portion.
      // The smooth ramp removes translation while the spin stays fixed.
      const speed2=36-20*h/(1+b);
      const top=h+speed2/20,spin=b*speed2/2;
      const reaches=abs(top-target)<=.005;
      return {speed2,top,spin,reaches,ok:reaches&&(keep?spin>=cap:spin<=cap)};
    };
    const ramp=d=>[155+110*d,171-50*d];
    return {
      prompt:"1 kg 滾體以 6 m/s 純滾上坡，過金點後無摩擦。g＝10 m/s²，圖標 I/(mR²)。讓質心最高升 "+target+" m（誤差 0.005 m 內），此時轉動能"+(keep?"至少":"至多")+cap+" J。",
      hint:"粗糙段無滑動，平移與轉動能一起減少。到冰面後不再有力矩。試算過金點時還剩多少平移動能。",
      why:"光滑段的支持力通過球心或輪心，轉動能不能再用來爬坡。若把冰面延長到坡底，哪一種滾體的質心會升得最高？",
      axes:[{label:"滾體",choices:[[.4,"實心球"],[.5,"實心柱"],[1,"薄環"]],start:v?0:1},
        {label:"粗糙段升高（m）",choices:range(19,0,.1),start:7,rail:true}],
      gesture:"從左架把滾體推上斜坡，到換成冰面的地方放手。白圈標記起點，輪緣的金點顯示轉角。",
      action:"放行滾體",
      aim(x,y,values,grab){
        const [u,w]=from(grab,x,y);
        const rise=(x,y)=>((x-155)*110+(171-y)*50)/14600;
        const off=(x,y)=>abs((x-155)*50+(y-171)*110);
        if(u>=10&&u<=116&&w>=15&&w<=185){
          const body=tick((w-42)/58,2);
          if(x>=132&&off(x,y)<4700)return [[0,body],[1,tick(10*rise(x,y),18)]];
          return [0,body];
        }
        if(rise(u,w)<-.18||rise(u,w)>2||off(u,w)>4200)return null;
        return [1,tick(10*rise(x,y),18)];
      },
      judge([b,h]){
        const {spin,top,reaches,ok}=roll(b,h);
        return [ok,"上升 "+fmt(top)+" m，轉動能餘 "+fmt(spin)+" J。"+
          (ok?"質心暫停上升，輪子還在轉。":reaches?"高度已到。換一種質量分布，改變起初帶入的轉動能。":
          top<target?"升得不夠高。讓更多的轉動能在進入冰面前轉成位能。":"高過目標。提早進入冰面會保留多少轉動能？")];
      },
      motion:{ms:3300,labels:["從坡底滾上去","冰面保留轉速","質心升到最高點"]},
      draw({R,C,L,W,P,blue,gold,ink,steel,mint,bg,dim,red},[b,h],tested,phase=1){
        const {top,spin,speed2,ok}=roll(b,h);
        const wheel=(x,y,k,c,r,spinAngle=0)=>{
          C(x,y,r,k===1?bg:steel,c,k===1?4:2);
          if(k===.4)P(range(21).map(i=>[x+r*.38*sin(i*PI/10),y+r*cos(i*PI/10)]),c,1);
          if(k===.5)C(x,y,r*.65,dim,c,1);
          if(k===1)L(x-r*sin(spinAngle),y+r*cos(spinAngle),x+r*sin(spinAngle),y-r*cos(spinAngle),c,1.6);
          C(x,y,3,ink);
        };
        [.4,.5,1].forEach((k,i)=>{
          const y=42+58*i,c=k===b?mint:dim;
          R(13,y-24,99,48,bg,c,7);wheel(41,y,k,c,16);W(83,y,k,c,19);
        });
        const [px,py]=ramp(h),[tx,ty]=ramp(target);
        // Use equal replay slots for rolling and sliding, each at its
        // actual constant acceleration. Spin stops slowing on the ice.
        const f=!tested?1:h?min(1,2*phase):1,q=!tested?0:h?max(0,2*phase-1):phase;
        const join=sqrt(speed2),onRough=h*f*(12-(6-join)*f)/(6+join);
        const [sx,sy]=ramp(onRough+(top-h)*q*(2-q));
        const turn=hypot(110,50)*(onRough+2*(top-h)*q)/11;
        P([[155,171],[465,30.09],[465,171]],steel,1,steel,true);
        L(155,171,465,30.09,blue,5);
        L(155,171,px,py,gold,5);
        for(let i=0;i<h*10;i++){const [x,y]=ramp(i/10);L(x,y+4,x+4,y+10,dim,2)}
        L(136,ty-12,tx+10,ty-12,mint,1.7,true);
        C(150,159,11,bg,ink,1.5);
        C(px,py,7,gold,ink);
        wheel(sx-5,sy-12,b,tested&&phase===1?(ok?mint:red):ink,11,turn);
        C(sx-5+7*sin(turn),sy-12-7*cos(turn),2.7,gold);
        W(183,24,h+" m",gold,19);
        if(tested){
          const current=f<1?b*(6-(6-join)*f)**2/2:spin;
          W(379,150,fmt(current)+" J",phase<1?ink:ok?mint:red,19);
        }
      }
    };
  });

  kit.field("incline-friction-coefficient","不綁繩的運貨台",v=>{
    const mu=[.4,.3,.5][v],grades=range(21,-50,5),settings=range(16,.5,.5);
    // The first test keeps the brake fixed. The second fixes launch,
    // and the third uses one selector for both acceleration limits.
    const profile=d=>v===0?[d,2]:v===1?[1,d]:[d,d/2];
    const demand=(k,a)=>(10*k+a)/(10-a*k);
    const tests=(grade,d)=>{
      // Friction is positive to the right along the bed. The normal
      // force depends on the truck's acceleration as well as the grade.
      const k=grade/100,[drive,brake]=profile(d);
      return [drive,-brake].map(a=>{
        const ratio=demand(k,a);
        return {ratio,safe:abs(ratio)<=mu+1e-9};
      });
    };
    const feasible=settings.filter(d=>grades.some(p=>tests(p,d).every(z=>z.safe)));
    const best=max(...feasible);
    return {
      prompt:"靜止斜板每水平 1 m 升高 "+mu+" m 時箱子剛要滑。用同材質貨台向右行駛，g＝10 m/s²。請從可選刻度中找出最佳組合。"+
        ["煞車減速度固定為 2 m/s²。選坡度及最大的起步加速度，讓起步和煞車都不滑。",
         "起步加速度固定為 1 m/s²。選坡度及最大的煞車減速度，讓起步和煞車都不滑。",
         "煞車減速度是起步加速度的一半。選坡度及最大的起步加速度，讓起步和煞車都不滑。"][v],
      hint:"臨界坡度就是 μₛ。以車為參考系，加上和車加速度反向的慣性力。設坡角 θ、車向右加速度 a，所需摩擦力與正向力的比值是 |10 tanθ＋a|／(10−a tanθ)。",
      why:"貨台傾斜既改變沿面的受力，也改變正向力。若貨車載兩個質量不同、底面相同的箱子，哪一個會先滑？",
      axes:[{label:"向右升高的坡度（%）",choices:grades,start:10,rail:true},
        {label:v===1?"煞車減速度（m/s²）":"起步加速度（m/s²）",choices:settings,start:5,rail:true}],
      gesture:v===1?"上下扳貨台右端，向左拉長下排煞車箭頭。白線是水平基準。":"上下扳貨台右端，向右拉長上排起步箭頭。白線是水平基準。",
      action:"加速與煞車",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>=321)return (v===1?h>=100:h<100)?[1,tick((v===1?451-x:x-339)/7-1,15)]:null;
        return u<147?null:[0,tick((101-y)*20/max(50,x-165)+10,20)];
      },
      judge([p,d]){
        const [a,b]=tests(p,d),safe=a.safe&&b.safe,ok=safe&&d===best;
        const note="所需 |f|/N，加速 "+fmt(abs(a.ratio))+"，煞車 "+fmt(abs(b.ratio))+"。";
        if(safe)return [ok,note+(ok?"兩次都不滑，再強一檔就找不到合適坡度。":"兩次都不滑。試著加強一檔，必要時重新調整坡度。")];
        if(!a.safe&&!b.safe)return [false,note+"兩次都超出上限，光調坡度能同時改善嗎？"];
        return [false,note+(!a.safe?"向右加速時，":"煞車時，")+
          ((!a.safe?a:b).ratio>0?"箱子會往左滑。降低右端能減輕這次的負擔。":"箱子會往右滑。抬高右端能減輕這次的負擔。")];
      },
      motion:{ms:3000,labels:["只看坡度","加速時的摩擦需求","煞車時的摩擦需求"]},
      draw({C,R,P,L,W,A,blue,gold,dim,ink,steel,bg,mint,red},[p,d],tested,phase=1){
        const [drive,brake]=profile(d);
        const k=p/100,s=sqrt(1+k*k),pt=(d,h)=>[165+(d-h*k)/s,101-(d*k+h)/s];
        const [x,y]=[287,101-122*k];
        R(38,166,270,10,steel,dim);
        for(const x of [69,270]){C(x,177,13,bg,dim,3);C(x,177,5,steel,ink)}
        P([[133,166],[165,101],[199,166]],dim,2,steel,true);
        L(32,101,313,101,ink,1.4,true);
        L(43,101+122*k,x,y,blue,7);
        P([pt(-34,5),pt(34,5),pt(34,45),pt(-34,45)],gold,2,steel,true);
        for(const d of [-1,1])L(...pt(-25,25+15*d),...pt(25,25-15*d),gold,1.5);
        C(165,101,5,ink);C(x,y,9,gold,ink);
        W(164,23,p+"%",gold,19);
        if(tested){
          const a=phase<=.5?2*phase*drive:drive-(drive+brake)*(2*phase-1);
          const need=demand(k,a);
          L(...pt(-mu*60,23),...pt(mu*60,23),bg,9);
          for(const d of [-mu*60,mu*60])L(...pt(d,16),...pt(d,30),mint,2.5);
          if(abs(need)>.005)A(...pt(0,23),...pt(need*60,23),abs(need)<=mu+1e-9?mint:red,3);
          C(...pt(0,23),3,ink);
        }
        tests(p,d).forEach(({ratio,safe},i)=>{
          const h=27+i*95,editable=i===(v===1?1:0),a=i?-brake:drive,c=i?gold:blue;
          const x=i?451:339,y=h+20,u=x+14*a;
          R(325,h-19,140,88,bg,editable?c:steel,8);
          W(395,h-1,a+" m/s²",ink,19);
          L(339,y,451,y,steel,2);
          if(editable)for(let j=0;j<=16;j++)L(339+7*j,y+5,339+7*j,y+(j%2?8:11),dim,1.5);
          A(x,y,u,y,c,3);
          if(editable)C(u,y,8,"none",ink,2);
          const sampled=tested&&phase>=(i?1:.5);
          W(395,h+52,sampled?fmt(abs(ratio)):"|f|/N",sampled?(safe?mint:red):dim,19);
        });
      }
    };
  });

  kit.field("recoil","無錨浮台靠舷",v=>{
    const [boat,m,n,goal]=[[40,30,50,-.5],[60,40,60,.75],[50,40,30,.25]][v];
    const drift=(a,b)=>-(m*a+n*b)/(boat+m+n);
    const X=s=>240+s*32;
    const balanced=(a,b)=>range(13,-3,.5).map(x=>[x,b-m*(x-a)/n])
      .filter(([,y])=>abs(y)<=3+1e-8&&close(y*2,round(y*2)));
    return {
      prompt:"靜止浮台 "+boat+" kg，無水平外力。藍箱 "+m+" kg、金箱 "+n+" kg 都從船中沿各自軌道滑動後鎖住。右為正，讓船中白線對準岸上 "+goal+" m 的碼頭。",
      hint:"箱子走的是相對浮台的距離。換成對岸的位移時，兩箱都要加上浮台的位移。整個系統的質心不動。",
      why:"移動中的箱子讓浮台反向移動。箱子鎖住後總動量仍是零，但浮台已經換了位置。若把兩箱沿原軌推回正中央，浮台會回原處嗎？",
      axes:[{label:"藍箱相對浮台（m）",choices:range(13,-3,.5),rail:true,start:7},
        {label:"金箱相對浮台（m）",choices:range(13,-3,.5),rail:true,start:5}],
      action:"鎖箱靠舷",gesture:"各自推動兩個貨箱。兩軌間若有連動環，拉環可讓兩箱反向換位，保持合質心相對船的位置。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        const options=balanced(a,b);
        if(options.length>1&&abs(w-101)<12&&abs(u-X(a))<22){
          const dist=([p])=>abs(X(p)-X(a)-(x-u));
          const [l,r]=options.reduce((p,q)=>dist(q)<dist(p)?q:p);
          return [[0,round(2*l)+6],[1,round(2*r)+6]];
        }
        const lane=w<101?0:1,start=lane?b:a;
        if(abs(w-(lane?125:77))>22||abs(u-X(start))>28)return null;
        return [lane,tick(2*start+6+(x-u)/16,12)];
      },
      judge([a,b]){
        const d=drift(a,b),ok=close(d,goal);
        return [ok,"浮台移動 "+fmt(d)+" m。兩箱對岸各移 "+fmt(a+d)+"、"+fmt(b+d)+" m。"+
          (ok?"白線已對齊，整體質心留在原點。":d<goal?"浮台太靠左。試著把箱子往左推，觀察哪一箱牽動浮台較多。":"浮台太靠右。箱子往右移，浮台會往哪邊？")];
      },
      motion:{ms:3000,labels:["兩箱都在船中","先鎖定藍箱","再鎖住金箱"]},
      draw({R,L,C,P,W,mint,blue,gold,ink,dim,steel,bg,red},[a,b],tested,phase=1){
        // View from the deck, so the reference marks on shore shift by −d.
        const carry=t=>t*t*(3-2*t);
        const left=tested?a*carry(min(1,2*phase)):a,right=tested?b*carry(max(0,2*phase-1)):b;
        const d=drift(left,right),center=240,shore=tested?-32*d:0,berth=X(goal)+shore;
        for(let i=0;i<6;i++)for(const h of [60,139])L(22+i*78,h,48+i*78,h,steel,2);
        R(13,10,454,28,steel,dim,4);
        for(let i=-18;i<=18;i++){
          const x=240+shore+i*16;
          if(x>16&&x<464)L(x,36,x,i%2?29:23,i?dim:ink,1.5);
        }
        P([[berth-8,15],[berth+8,15],[berth,40]],mint,2,mint,true);
        L(berth,39,berth,155,mint,1.4,true);
        R(center-132,46,264,108,bg,dim,27);
        R(center-123,52,246,96,steel,dim,20);
        L(center,44,center,157,tested&&phase===1?(close(d,goal)?mint:red):ink,3);
        for(const [h,c,z,mass] of [[77,blue,left,m],[125,gold,right,n]]){
          L(center-99,h,center+99,h,dim,4);
          for(let j=-6;j<=6;j++)L(center+16*j,h-5,center+16*j,h+5,ink,1.3);
          const x=X(z);
          R(x-17,h-16,34,32,bg,c,4);W(x,h,mass,c,19);
        }
        if(!tested){
          const options=balanced(a,b);
          if(options.length>1){
            L(X(a),101,X(b),101,gold,1.7,true);
            for(const [p]of options)C(X(p),101,3,blue,ink,1);
            C(X(a),101,7,bg,blue,2);C(X(a),101,3,gold);
          }
        }
        W(240,178,tested?"Δx = "+fmt(d)+" m":"x = "+goal+" m",tested?ink:mint,19);
      }
    };
  });

  kit.field("water-rocket","扣鎖裡的加速度",v=>{
    // Independent telemetry from the load cell and the thrust sensor.
    // This is the acceleration immediately upon release at that sample.
    const [F,fall,G,loss,lo,hi]=[[14,0,14,.5,2,5],[19,.75,12,.25,2,4],[12,.25,14,.75,1,4]][v];
    const T=k=>F-fall*k,Wt=k=>G-loss*k,acc=k=>10*(T(k)/Wt(k)-1);
    const good=k=>acc(k)>=lo-1e-8&&acc(k)<=hi+1e-8;
    const cells=range(13),needed=cells.filter(good),select=(a,b,k)=>k>=a&&k<=b;
    const X=k=>48+21*k,Y=n=>155-6.45*n;
    // A linear meter of thrust divided by weight. The order of the
    // sample marks reverses when this ratio falls as propellant runs out.
    const ratio=k=>T(k)/Wt(k),start=min(ratio(0),ratio(12)),span=abs(ratio(12)-ratio(0));
    const angle=k=>rad(-225+270*(ratio(k)-start)/span);
    const tip=(k,r)=>[398+r*cos(angle(k)),91+r*sin(angle(k))];
    return {
      prompt:"火箭被扣住，g＝10 m/s²。第 k 點推力 "+F+(fall?"−"+fall+"k":"")+" N，總重 "+G+"−"+loss+"k N。框出若在該點鬆扣，初始向上加速度介於 "+lo+"～"+hi+" m/s² 的全部點，含邊界。",
      hint:"金線減藍線得到剛離台的合力。重量也在變，每次都得用該點的重量除以 g 才能算出質量。",
      why:"推力和重量的差決定是否能離台，比值則決定剛鬆扣時的加速度。若推力與重量同時減半，初始加速度會如何變化？",
      axes:[{label:"首點 k",choices:cells,start:0,rail:true},{label:"末點 k",choices:cells,start:3,rail:true}],
      action:"截取記錄",gesture:"沿右錶掃過要保留的取樣點。刻度依推力除以重量排列。左圖可拖框邊微調，金線為推力，藍線為重量。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        if(u<322&&w>=9&&w<=160){
          const left=abs(u-X(a)+9),right=abs(u-X(b)-9);
          if(min(left,right)>18)return null;
          if(left<=right)return [0,tick(a+(x-u)/21,12)];
          return [1,tick(b+(x-u)/21,12)];
        }
        if(abs(hypot(u-398,w-91)-58)>25||w>151)return null;
        const pointer=(x,y)=>{
          const r=hypot(x-398,y-91);
          const e=k=>{const [u,w]=tip(k,r);return hypot(u-x,w-y);};
          return cells.reduce((p,k)=>e(k)<e(p)?k:p,0);
        };
        const i=pointer(u,w),j=hypot(x-398,y-91)>10?pointer(x,y):i;
        return [[0,min(i,j)],[1,max(i,j)]];
      },
      judge([a,b]){
        const ok=a===needed[0]&&b===needed.at(-1);
        const outside=cells.find(k=>select(a,b,k)&&!good(k));
        const evidence="首末點的加速度為 "+fmt(acc(a))+"、"+fmt(acc(b))+" m/s²。";
        return [ok,evidence+(ok?"恰好保留所有符合範圍的點。":a>b?"首點要在末點左側。":
          outside!=null?"圈入了範圍外的點。比較兩端的推力與重量比。":"已圈的點都符合，但還有遺漏。向兩端各檢查一個鄰點。")];
      },
      motion:{ms:3200,labels:["核對第一筆推力","逐點比較重量","檢查保留區段"]},
      draw({R,L,P,C,W,mint,gold,blue,steel,ink,dim,red},[a,b],tested,phase=1){
        if(a<=b)R(X(a)-9,15,X(b)-X(a)+18,138,steel,dim,6);
        L(36,13,36,155,dim,2);L(36,155,318,155,dim,2);
        for(let n=0;n<=20;n+=5){
          W(20,Y(n),n,dim,19);
          L(36,Y(n),318,Y(n),dim,1,true);
        }
        const last=tested?Math.floor(12*phase):12,seen=cells.slice(0,last+1);
        if(tested)for(const k of seen){
          // The interval in thrust, not acceleration, widens as weight increases.
          const a=Y(Wt(k)*(1+hi/10)),b=Y(Wt(k)*(1+lo/10));
          L(X(k)-6,a,X(k)+6,a,mint,2);L(X(k)-6,b,X(k)+6,b,mint,2);
          L(X(k),a,X(k),b,mint,1.6);
        }
        for(const [fn,c] of [[T,gold],[Wt,blue]]){
          if(last)P(seen.map(k=>[X(k),Y(fn(k))]),c,2.5);
          for(const k of seen)C(X(k),Y(fn(k)),fn===T?5:3,c);
        }
        for(const k of cells){
          const inside=select(a,b,k);
          L(X(k),155,X(k),k%2?159:163,inside?ink:dim,1.6);
          if(k%2===0)W(X(k),179,k,inside?ink:dim,19);
          if(tested&&inside&&k<=last)C(X(k),146,5,good(k)?mint:red);
        }
        for(const x of [X(a)-9,X(b)+9]){
          L(x,14,x,156,ink,2);R(x-4,121,8,19,ink,ink,2);
        }
        L(323,11,323,190,steel,1.7);
        const arc=range(81).map(i=>[398+59*cos(rad(-225+i*270/80)),91+59*sin(rad(-225+i*270/80))]);
        P(arc,dim,1.8);
        for(const k of cells){
          const c=select(a,b,k)?mint:dim;
          L(...tip(k,53),...tip(k,65),c,2);
          C(...tip(k,59),k===a||k===b?5:2.6,c);
        }
        L(398,91,...tip(a,58),ink,2.5);L(398,91,...tip(b,58),mint,2.5);
        C(398,91,5,ink);
        W(398,15,"T / G",ink,19);
        for(const [i,k] of [a,b].entries())W(398,161+23*i,"k"+k+"   "+ratio(k).toFixed(3),i?mint:ink,19);
      }
    };
  });

  kit.field("conservative","四站功的修復圖",v=>{
    const [ab,bc,cd,diagonal,side]=[[3,-5,1,1,1],[-2,6,-7,-1,-1],[-5,2,7,1,-1]][v];
    const loops=(x,y)=>{
      // Positive traversal around both triangles, with the diagonal
      // shared in opposite senses. Every closed route is a sum of these.
      const upper=ab+bc-diagonal*x,lower=diagonal*x+cd+side*y;
      return {upper,lower,ok:upper===0&&lower===0};
    };
    const names=[diagonal>0?"A→C":"C→A",side>0?"D→A":"A→D"],tokens=range(11,-5);
    return {
      prompt:"箭頭標示沿該方向某力做的功（J），逆走要反號。補上 "+names.join("、")+" 的數字，讓任兩站之間的總功都與路徑無關。",
      hint:"先沿 A→B→C，再沿對角線走回 A。閉合環路的功應該是多少？第二個三角形使用同一條對角線，留意走向。",
      why:"兩個三角形的環路功都是零。拼成外框時，共用邊的功恰好相消。若每段路還有摩擦，原路返回時，摩擦力做的功會抵銷嗎？",
      axes:names.map(label=>({label:label+"（J）",choices:tokens,start:5,rail:true})),
      action:"環行一圈",gesture:"從藍色或金色的數字牌拖到下排，挑選有正負號的功。",
      aim(x,y,[a,b],grab){
        const [u,h]=from(grab,x,y);
        if(h>144||u>302)return null;
        const part=u>162?0:1;
        return [part,y>=144?tick((x-35)/41,10):5+(part?b:a)];
      },
      judge([x,y]){
        const {upper,lower,ok}=loops(x,y);
        return [ok,"沿 A→B→C→A 為 "+upper+" J，沿 A→C→D→A 為 "+lower+" J。"+
          (ok?"兩圈都回到相同能量。":upper?"先修正對角線。沿箭頭和逆箭頭的符號相反。":"第一圈已平衡。第二圈沿對角線的走法反了，再檢查左邊。")];
      },
      motion:{ms:3900,labels:["從 A 站出發","沿上圈回到 A","反向走對角再回 A"]},
      draw({A,R,C,L,W,ink,dim,steel,mint,gold,blue,red,bg},[x,y],tested,phase=1){
        const {upper,lower}=loops(x,y);
        const tag=n=>n>0?"+"+n:String(n);
        const arrow=(p,q,s,c)=>s>0?A(...p,...q,c,2.6):A(...q,...p,c,2.6);
        const left=86,right=370,top=24,bottom=127;
        arrow([left+16,top],[right-16,top],1,dim);
        arrow([right,top+16],[right,bottom-16],1,dim);
        arrow([right-16,bottom],[left+16,bottom],1,dim);
        arrow([left+16,top+6],[right-16,bottom-6],diagonal,blue);
        arrow([left,bottom-16],[left,top+16],side,gold);
        if(tested){
          const stations=[[left,top],[right,top],[right,bottom],[left,top],[right,bottom],[left,bottom],[left,top]];
          const edge=min(5,Math.floor(phase*6)),f=phase*6-edge;
          for(let i=0;i<=edge;i++){
            const [u,h]=stations[i],[p,q]=stations[i+1],t=i===edge?f:1;
            const x=u+t*(p-u),y=h+t*(q-h),color=i<3?mint:gold;
            L(u,h,x,y,color,3.5);
            if(i===edge)C(x,y,6,color,ink,1.5);
          }
        }
        for(const [u,h,n,c] of [[228,top,ab,ink],[right,75,bc,ink],[228,bottom,cd,ink],[228,75,x,blue],[left,75,y,gold]]){
          R(u-22,h-13,44,26,bg,c===ink?"none":c,5);W(u,h,tag(n),c,19);
        }
        for(const [u,h,t] of [[left,top,"A"],[right,top,"B"],[right,bottom,"C"],[left,bottom,"D"]]){
          C(u,h,14,steel,dim);W(u,h,t,ink,19);
        }
        if(tested){
          const completed=Math.floor(phase*6);
          const sums=[0,ab,ab+bc,upper,diagonal*x,diagonal*x+cd,lower];
          const u=sums[min(3,completed)];
          W(303,53,tag(u)+" J",completed<3?ink:upper?red:mint,19);
          if(completed>=3)W(152,101,tag(completed===3?0:sums[completed])+" J",completed<6?ink:lower?red:mint,19);
        }
        L(18,147,462,147,dim);
        tokens.forEach((n,i)=>{
          const u=35+41*i;
          R(u-17,156,34,31,steel,dim,4);W(u,171,tag(n),ink,19);
        });
      }
    };
  });

  kit.field("friction-thermal","圓盤和滾輪何時不再滑動",v=>{
    const [u,w,goal,duration]=[[10,0,1.33,.89],[10,20,.44,.20],[8,16,3.06,.62]][v];
    const step=v===1?1:2;
    // In the top view, screen-down is positive. The contact is a point
    // at signed coordinate x on the disk, and r = 0.10 m below the axle.
    const trace=(x,n,p=1)=>{
      const slip=x*u-.1*w,D=x*x/.08+.1*.1/.01,f=.25*n;
      const time=abs(slip)/(D*f),t=p*time,impulse=p*slip/D;
      const disc=u-impulse*x/.08,wheel=w+impulse*.1/.01;
      const heat=abs(slip)*f*t*(1-p/2),power=abs(slip)*f*(1-p);
      const oriented=v===0?wheel>1e-8:v===1?wheel>w+1e-8:wheel< -1e-8;
      return {disc,wheel,heat,power,t,slip,oriented,
        byHeat:abs(heat-goal)<=.010000001,byTime:abs(t-duration)<=.010000001};
    };
    const label=z=>Number(z.toFixed(4)),X=x=>100+180*x,Y=n=>25+4.5*(n-4);
    return {
      prompt:"定軸圓盤與滾輪自由轉動，慣量各為 0.08、0.01 kg·m²，初角速度 "+u+"、"+w+
        " rad/s。輪半徑 0.1 m，點接觸，μₖ＝0.25。讓滑動持續 "+duration+
        "±0.01 s，生熱 "+goal+
        ["±0.01 J，最後輪底朝圖下方動。","±0.01 J，最後滾輪比起初轉得更快且不反轉。","±0.01 J，最後滾輪反轉。"][v],
      hint:"兩面速度是 xω盤 和 0.1ω輪。各自以摩擦力乘力臂，再除以慣量求角加速度大小。摩擦力乘兩面的相對速率就是生熱功率，何時歸零？",
      why:"兩個表面的線速度相同就不再滑動。若接點位置不變，正向力加倍，生熱總量和停止滑動的時間各怎麼變？",
      axes:[{label:"接點橫向位置（m）",choices:range(17,-.4,.05),rail:true,start:9},
        {label:"正向力（N）",choices:range(20/step+1,4,step),rail:true,start:16/step}],
      gesture:"沿軸移動滾輪，上下推壓桿。俯視盤順時針為正，中心右方 x 為正，輪底向下為正。",
      action:"壓輪",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>198&&u<277)return [1,tick((y-25)/(4.5*step),20/step)];
        return u<=198&&abs(h-100)<44?[0,tick((x-X(-.4))/9,16)]:null;
      },
      judge([x,n]){
        const {wheel,t,heat,slip,oriented,byHeat,byTime}=trace(x,n);
        const note="熱量 "+label(heat)+" J，滑動 "+label(t)+" s，輪末角速度 "+label(wheel)+" rad/s。";
        if(!byHeat)return [false,note+(abs(slip)<1e-8?"兩面起初就同速，沒有滑動。":"改變接點同時改變力臂和盤面速率。先不要加壓。")];
        if(!oriented)return [false,note+"熱量對了，輪的轉向或快慢仍不合。試別的接點，留意兩個箭頭的先後。"];
        return [byTime,note+(byTime?"兩面同速，功率曲線下的面積也符合要求。":t>duration?"熱量吻合，增加正向力能否早點結束滑動？":"滑動太快結束，試著減輕壓力。")];
      },
      motion:{ms:3900,labels:["兩面剛接觸","比對兩個接點速度","表面不再滑動"]},
      draw({L,P,C,R,A,W,S,ink,blue,red,mint,gold,dim,bg,steel},[x,n],tested,phase=1){
        const p=tested?phase:0,atEnd=tested&&phase===1;
        const {disc,wheel,heat,power,t,byHeat,byTime,oriented}=trace(x,n,p);
        const phi=t*(u+disc)/2,roll=t*(w+wheel)/2,h=X(x);
        C(100,100,84,steel,dim,2);
        for(const r of [2,4,6,8])C(100,100,9*r,"none",bg,1.5);
        for(let j=0;j<12;j++){
          const a=phi+j*PI/6;
          L(100+73*cos(a),100+73*sin(a),100+82*cos(a),100+82*sin(a),j?dim:blue,j?1.6:5);
        }
        C(100,100,6,mint);L(14,100,186,100,ink,3);
        for(let j=-8;j<=8;j++)L(100+j*9,96,100+j*9,104,ink,1.5);
        R(h-9,81,18,38,gold,bg,3);
        if(cos(roll)>0)L(h-7,100-18*sin(roll),h+7,100-18*sin(roll),bg,3);
        A(h-14,100,h-14,100+14*x*disc,blue,3.5);
        A(h+14,100,h+14,100+1.4*wheel,gold,3.5);
        if(tested&&power>0)C(h,100,min(6,1+power*.25),red);
        L(231,19,231,145,steel,8);for(let i=4;i<=24;i+=step)L(241,Y(i),251,Y(i),dim,1.6);
        R(212,Y(n)-6,38,12,mint,ink,4);A(231,9,231,Y(n)-6,ink,3);
        S(231,Y(n)+6,231,145,6,9,dim);
        R(208,145,46,9,steel,dim);W(232,176,n+" N",mint,19);
        R(272,6,199,188,bg,steel,10);
        W(371,21,"x = "+x+" m",ink,19);
        W(371,46,"ω = "+label(wheel)+" rad/s",atEnd&&!oriented?red:gold,19);
        const start=.25*n*abs(x*u-.1*w),finish=trace(x,n).t;
        const fullP=[2,5,12,24,40].find(a=>a>=start-1e-8);
        const fullT=[.25,.5,1,2,3].find(a=>a>=finish-1e-8);
        L(322,62,322,104,dim,1.5);L(322,104,456,104,dim,1.5);
        W(297,74,fullP+" W",dim,19);
        W(438,119,tested?fullT+" s":"t",dim,19);
        if(tested&&finish>0){
          const px=322+134*t/fullT,py=104-42*power/fullP;
          if(t>0)P([[322,104],[322,104-42*start/fullP],[px,py],[px,104]],mint,1.7,steel,true);
          C(px,py,3,mint);
        }
        W(340,121,"P = "+label(power)+" W",ink,19);
        W(371,148,(tested?"Q = ":"Q* ")+(tested?label(heat):goal)+" J",atEnd?(byHeat?mint:red):dim,19);
        W(371,175,(tested?"t = ":"t* ")+(tested?label(t):duration)+" s",atEnd?(byTime?mint:red):dim,19);
      }
    };
  });

  kit.field("rotation-dynamics","四拍轉盤印花機",v=>{
    const [inertia,initial,target,limit]=[[1,0,3,2],[2,0,2,1],[1,1,5.5,2]][v];
    const run=torques=>{
      const speeds=[initial];let angle=0;
      for(const t of torques){
        const a=speeds.at(-1),b=a+t/inertia;
        angle+=(a+b)/2;speeds.push(b);
      }
      const final=speeds[4],fault=speeds.findIndex(w=>w<0||w>limit);
      return {speeds,final,angle,fault,ok:fault===-1&&angle===target&&final===0};
    };
    const choices=[-2,-1,0,1,2],X=j=>235+58*j,Y=n=>103-28*n;
    return {
      prompt:"轉盤無摩擦，I＝"+inertia+" kg·m²，初角速度 "+initial+" rad/s。每拍恆力矩 1 s。四拍共轉 "+target+" rad 後停住，全程不反轉且角速度不超過 "+limit+" rad/s。",
      hint:"每拍角速度改變量等於力矩除以轉動慣量再乘秒數。把四段的平均角速度排出來，就能求總轉角。",
      why:"相同大小的力矩施加相同時間，越早作用，越能改變後續角位移。若把一正一負兩拍交換位置，末速與總轉角各會怎麼變？",
      axes:range(4,1).map(i=>({label:"第 "+i+" 拍（N·m）",choices,start:2})),
      action:"啟動印花",gesture:"用一筆畫過四拍力矩，也可單獨上下調整。啟動後看轉盤內圈的轉角，叉號標出曾倒轉或超速的拍子。",
      aim(x,y,values,g){
        if(x<203||x>446||y<24||y>182){
          if(g)g.stroke=null;
          return null;
        }
        const i=tick((x-X(0))/58,3),mark=(j,h)=>[j,tick((Y(-2)-h)/28,4)];
        if(!g)return mark(i,y);
        // A quick stroke may jump across a whole beat between pointer
        // events. Sample the centre of each column actually crossed.
        // Keep the last beat editable until the finger leaves its column.
        const last=g.stroke;
        const sample=j=>{
          const q=last&&last.x!==x?max(0,min(1,(X(j)-last.x)/(x-last.x))):1;
          const d=abs(X(j)-(last?last.x+q*(x-last.x):x));
          if(last?.i===j&&last.best.d<d-1e-7)return last.best;
          return {d,y:last?last.y+q*(y-last.y):y};
        };
        g.stroke={x,y,i,best:sample(i)};
        if(!last||i===last.i)return mark(i,y);
        const changes=[mark(i,y)],sign=Math.sign(i-last.i);
        for(let j=last.i;j!==i;j+=sign)changes.push(mark(j,sample(j).y));
        return changes;
      },
      judge(torques){
        const {speeds,angle,final,fault,ok}=run(torques);
        const turns=Math.trunc(abs(angle)/(2*PI));
        const note="各拍末角速度 "+speeds.slice(1).join(" / ")+" rad/s，共轉 "+fmt(angle)+" rad。"+
          (turns?(angle>0?"正向已超過 ":"反向已超過 ")+turns+" 圈。":"");
        return [ok,note+(ok?"印模在記號上停住。":fault>0?"第 "+fault+(speeds[fault]<0?" 拍先倒轉。檢查這一拍開始時還剩多少角動量。":" 拍先超速。哪一拍可以少加速或提早煞車？"):
          final?"還在轉。先調整四拍合計的角衝量。":angle<target?"停得太早。試把正力矩提早一拍，保持合計力矩。":"轉過頭了。試把負力矩提早一拍，保持合計力矩。")];
      },
      motion:{ms:3600,labels:["記下起轉速度","比較前兩拍","查看停印位置"]},
      draw({P,C,R,L,W,dim,ink,bg,steel,mint,gold,blue,red},torques,tested,phase=1){
        const point=(a,r)=>[100+r*cos(a),94-r*sin(a)];
        const {ok,speeds}=run(torques);
        C(100,94,72,steel,dim,3);C(100,94,51,bg,dim);
        for(let j=0;j<=12;j++)L(...point(.5*j,61),...point(.5*j,71),ink,1.5);
        P([point(target-.1,82),point(target+.1,82),point(target,67)],gold,2,gold,true);
        const time=tested?4*phase:0;
        // Each torque is constant for one beat. Integrate the partial
        // beat as well so reversing within a beat is visible.
        const direction=torques.reduce((s,z,i)=>{
          const t=min(1,max(0,time-i));
          return s+speeds[i]*t+z*t*t/(2*inertia);
        },0),c=tested&&phase===1?(ok?mint:red):blue;
        // Unwrapped signed displacement. A return stroke erases the
        // sector it traverses; never accumulate the absolute distance.
        for(let j=0;j*2*PI<abs(direction);j++){
          const span=Math.sign(direction)*min(2*PI,abs(direction)-j*2*PI);
          const r=45-8*j,N=max(2,Math.ceil(abs(span)*8));
          P(range(N+1).map(k=>point(span*k/N,r)),span<0?red:mint,4);
        }
        L(100,94,...point(direction,57),c,5);C(...point(direction,57),7,c,ink);
        C(100,94,12,bg,dim);C(100,94,5,dim);
        W(100,183,(tested?Number(direction.toFixed(2))+" rad → ":"")+target+" rad",gold,18);
        for(const j of choices)L(205,Y(j),447,Y(j),j===0?ink:steel,1.8);
        for(const [i,t] of torques.entries()){
          const x=X(i),y=Y(t),c=t>0?blue:t<0?gold:dim;
          const active=tested&&time>=i&&time<i+1;
          const w=speeds[i]+t*min(1,max(0,time-i))/inertia,rounded=Number(w.toFixed(2));
          const error=tested&&time>i&&(min(speeds[i],w)<0||max(speeds[i],w)>limit);
          const reading=w<0&&!rounded?"<0":w>limit&&rounded===limit?">"+limit:rounded;
          if(active)R(x-26,34,52,138,bg,c,7);
          const compact=error&&String(reading).length>3;
          W(error?x-6:x,19,tested&&time>=i?reading:"#"+(i+1),tested&&time>=i?(w<0||w>limit?red:mint):ink,compact?16:18);
          if(error)for(const d of [-1,1])L(x+19,19-4*d,x+27,19+4*d,red,2.5);
          if(t)R(x-17,min(y,103),34,abs(y-103),steel,c,4);
          R(x-20,y-12,40,24,bg,c,5);W(x,y,t,c,19);
        }
        W(333,184,tested?"ω (rad/s)  ·  τ (N·m)":"τ (N·m)",dim,19);
      }
    };
  });

  kit.field("uniform-accel","同一道門亮兩次",v=>{
    const [decel,a,b]=[[2,1,5],[2,2,6],[4,1,3]][v];
    const crossings=(u,d)=>{
      const speed2=u*u-2*decel*d,turn=u*u/(2*decel);
      if(speed2<=0)return {turn,ok:false};
      const first=(u-sqrt(speed2))/decel,last=(u+sqrt(speed2))/decel;
      return {first,last,turn,ok:close(first,a)&&close(last,b)};
    };
    const gate=d=>141+16*d,launcher=u=>117-9*u;
    return {
      prompt:"滑車自 0 m 向右出發，加速度固定為 −"+decel+" m/s²。設初速與光門位置，讓滑車恰在第 "+a+" s 和第 "+b+" s 兩度穿越同一光門。",
      hint:"兩次經過同一點時速度等大反向。找出折返的時刻，再用初速與加速度算光門位置。",
      why:"折返時刻是兩次通過時間的中點。如果只把門往折返點移近，兩次閃光的間隔和時間中點會怎麼變？",
      axes:[{label:"初速（m/s）",choices:range(5,4),start:1},{label:"光門位置（m）",choices:range(18,1),rail:true,start:8}],
      action:"同步攝影",gesture:"往左拉彈簧設定初速，再沿右側軌道移動光門。兩個相機分別記錄去程與回程。",
      aim(x,y,values,grab){
        return from(grab,x,y)[0]<133?[0,tick((launcher(4)-x)/9,4)]:[1,tick((x-gate(1))/16,17)];
      },
      judge([u,d]){
        const {turn,first,last,ok}=crossings(u,d);
        if(first==null)return [false,"最遠 "+fmt(turn)+" m。"+(close(d,turn)?"車在門內折返，只有一次接觸。把門往回移。":"車到不了光門。試把門往左移，或提高初速。")];
        return [ok,"去程 "+fmt(first)+" s，回程 "+fmt(last)+" s。"+
          (ok?"兩次快門都拍到滑車。":!close(first+last,a+b)?"兩次的時間中點不對。調整初速，讓零速度落在正確時刻。":
          last-first>b-a?"折返時刻正確，兩次間隔太長。把光門向右移。":"折返時刻正確，兩次間隔太短。把光門向左移。")];
      },
      motion:{ms:3500,labels:["出發照相","車速降到零","回程再看光門"]},
      draw({C,L,S,R,W,A,bg,mint,gold,blue,dim,steel,red,ink},[u,d],tested,phase=1){
        const {turn,first,last,ok}=crossings(u,d),h=gate(d),x=launcher(u);
        R(14,104,445,10,steel,dim);
        for(let j=0;j<=18;j++)L(gate(j),114,gate(j),j%3?120:126,dim,1.6);
        for(let j=0;j<=18;j+=6)W(gate(j),140,j,ink,19);
        const elapsed=tested?2*u*phase/decel:0;
        const front=gate(u*elapsed-decel*elapsed*elapsed/2);
        if(!tested){
          R(108,73,32,22,steel,blue);
          for(const r of [115,133])C(r,99,5,dim,ink,1);
        }
        R(15,67,7,36,steel,dim);
        S(22,84,x-5,84,4,8,gold);L(x,84,108,84,dim,5);R(x-6,65,12,38,gold);
        W(69,40,u+" m/s",gold,19);W(h,22,d+" m",blue,19);
        R(h-10,42,20,62,steel,blue,6);L(h,51,h,99,blue,3);
        if(tested){
          const far=min(455,gate(turn));
          A(141,57,phase<.5?front:far,57,gold,2.6);
          if(phase>.5)A(far,79,front,79,blue,2.6);
          R(front-32,73,32,22,steel,blue);C(front-25,99,5,dim,ink);C(front-7,99,5,dim,ink);
          L(front,67,front,101,ink,2);
          if(first!=null){
            if(first<=elapsed)C(h,57,6,ok?mint:red,ink);
            if(last<=elapsed)C(h,79,6,ok?mint:red,ink);
          }else if(close(d,turn)&&phase>=.5)C(h,65,5,gold,ink);
        }
        for(const [i,t] of [first,last].entries()){
          const q=139+194*i;
          R(q-85,157,170,32,bg,dim,6);
          const recorded=tested&&(t==null?phase>=.5:t<=elapsed);
          W(q,173,(i?"← ":"→ ")+(recorded?(t==null?"—":fmt(t)+" s"):"? s"),recorded?(ok?mint:red):ink,19);
        }
      }
    };
  });

  kit.field("incline-applied-force","斜面下的感壓紙",v=>{
    const [weight,mu,target]=[[20,.15,16],[30,.1,20],[40,.2,28]][v];
    const forces=(x,y)=>{
      // Unit tangent (4/5,3/5), outward normal (−3/5,4/5).
      const normal=(4*(weight-y)+3*x)/5,friction=(3*(weight-y)-4*x)/5;
      const safe=abs(friction)<=mu*normal;
      return {normal,friction,safe,ok:safe&&normal===target};
    };
    const cx=167,cy=106;
    return {
      prompt:"斜面向右每水平 4 m 升高 3 m，μₛ＝"+mu+"。兩股力通過重 "+weight+" N 的箱子中心，一向右推、一向上吊。讓箱子不滑，且感壓紙測得正向力 "+target+" N。",
      hint:"正向力由垂直坡面的分量決定。向右推會壓緊，向上吊會減壓。再檢查所需靜摩擦力是否超過 μₛN。",
      why:"同一個推力同時有沿坡和壓向坡面的分量。若改用沿坡的拉力保持相同上坡分量，感壓紙會比現在亮還是暗？",
      axes:[{label:"水平推力（N）",choices:range(11,4,2),rail:true,start:3},
        {label:"向上吊力（N）",choices:range(10,2,2),rail:true,start:3}],
      action:"顯影",gesture:"向右拖藍點，向上拖金點。白條是箱底的感壓紙，右窗讀出受力。",
      aim(x,y,values,grab){
        const [u,h]=from(grab,x,y);
        if(u>297||u<130||h>128)return null;
        return u-cx>cy-h?[0,tick((x-cx-16)/8,10)]:[1,tick((cy-y-8)/8,9)];
      },
      judge([x,y]){
        const {normal,friction,safe,ok}=forces(x,y);
        return [ok,"正向力 "+normal+" N，靜止需要摩擦力 "+abs(friction)+" N，上限 "+fmt(mu*normal)+" N。"+
          (ok?"受力平衡，壓力也合格。":!safe?(friction>0?"箱子會下滑。增大向右推力，觀察正向力如何改變。":"箱子會上滑。減少向上吊力，檢查摩擦上限。"):
          normal>target?"壓得太緊。試增大吊力，或減小推力。":"壓得太輕。試減小吊力，或增大推力。")];
      },
      motion:{ms:2650,labels:["看兩股外力","沿法線看壓力","核對所需摩擦力"]},
      draw({P,A,L,R,C,W,blue,gold,mint,red,dim,bg,steel,ink},[x,y],tested,phase=1){
        const {normal,friction,safe}=forces(x,y);
        const point=(d,h)=>[cx+.8*d-.6*h,cy-.6*d-.8*h];
        P([[108,184],[289,48.25],[289,184]],dim,2,steel,true);
        P([point(-34,-25),point(34,-25),point(34,25),point(-34,25)],dim,2,bg,true);
        L(...point(-35,-27),...point(35,-27),tested&&phase>=.5?(normal===target?mint:red):ink,4);
        C(cx,cy,5,ink);
        A(cx,cy,cx+x*4,cy,blue);C(cx+x*4,cy,6,blue,ink);
        A(cx,cy,cx,cy-y*4,gold);C(cx,cy-y*4,6,gold,ink);
        W(87,32,y+" N",gold,19);W(55,113,x+" N",blue,19);
        for(const [i,name,n,c] of [[0,"F⊥",normal,normal===target],[1,"|f|",abs(friction),safe]]){
          const h=25+86*i;
          R(308,h-9,152,78,bg,dim,7);
          W(384,h+9,name,dim,19);
          const ready=tested&&phase>=(i?1:.5);
          W(384,h+41,ready?fmt(n)+" N":"? N",ready?(c?mint:red):ink,21);
        }
        if(tested){
          const n=1.55*normal*min(1,2*phase)-26;
          A(...point(0,-26),...point(0,n),mint,2.5);
          if(phase>=.5){
            const d=1.55*friction*(2*phase-1);
            for(const p of [-1,1])L(...point(p*1.55*mu*normal,n-5),...point(p*1.55*mu*normal,n+5),ink,2);
            if(d)A(...point(0,n),...point(d,n),safe?mint:red,3);
            const shown=friction*(2*phase-1);
            L(323,178,445,178,steel,2);
            for(const sign of [-1,1]){
              const t=384+3*mu*normal*sign;
              L(t,171,t,184,mint,2);
            }
            L(384,178,384+3*shown,178,safe?mint:red,4);C(384+3*shown,178,4,ink);
            L(...point(0,-26),...point(d,n),dim,1.4,"3 4");
          }
        }
      }
    };
  });

  kit.field("conveyor-friction","三段接力輸送線",v=>{
    const [entry,exit]=[[0,6],[7,1],[2,9]][v],coated=v===2;
    const heat=(a,b)=>{
      // A 2 kg package dissipates (Δv)² joules per synchronization.
      // Drum radii are entered in cm. Surface speed is ωr.
      const speeds=[entry,a/10,b/10,exit],q=speeds.slice(1).map((x,i)=>(x-speeds[i])**2);
      const total=q[0]+q[1]+q[2],safe=!coated||q[0]<=1;
      // Equal differences minimize the sum of squares. For the coated
      // box the first difference saturates at 1, leaving 6 to split.
      const least=coated?1+(exit-entry-1)**2/2:(exit-entry)**2/3;
      return {q,total,safe,ok:safe&&close(total,least)};
    };
    return {
      prompt:"2 kg 箱以 "+entry+" m/s 進入三段向右的輸送帶，每段都滑到同步。前兩段輪速均為 10 rad/s，末段 "+exit+" m/s。"+(coated?"首段生熱不得超過 1 J。":"")+"讓總生熱最少。",
      hint:"每次同步的摩擦熱是箱子質量的一半乘速差的平方。各段速差的總和固定，若把最大的差挪一些給最小的一段呢？",
      why:"平方會放大大的速差。沒有額外限制時，三段平均分擔速度改變最省熱。若再加一段帶，總熱量會降到原來的幾分之幾？",
      axes:[{label:"第一輪半徑（cm）",choices:range(9,10,10),start:0,rail:true},
        {label:"第二輪半徑（cm）",choices:range(9,10,10),start:4,rail:true}],
      action:"送箱",gesture:"拉前兩輪輪緣，讓圓周通過指尖並保持貼帶。看相鄰帶速的落差，再比較每段生熱。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),i=u<170?0:1,c=99+142*i;
        const r=.4*(g?.values||z)[i];
        if(w<56||abs(hypot(u-c,w-59-r)-r)>24)return null;
        if(hypot(x-u,y-w)<3)return [i,r/4-1];
        if(y<63)return [i,0];
        // The top tangent is fixed: (x-c)² + (y-59-r)² = r².
        const h=y-59,rad=((x-c)**2+h*h)/(2*h);
        return [i,tick(rad/4-1,8)];
      },
      judge([a,b]){
        const {q,total,safe,ok}=heat(a,b);
        return [ok,"三段生熱 "+q.join(" / ")+" J，合計 "+total+" J。"+
          (ok?"速差分配已達到最少生熱。":!safe?"第一段對塗層太熱。先讓第一輪帶速接近進箱速度。":
          coated?"先用首段的熱量上限算出容許速差，再考慮餘下兩段如何分配。":"看看最熱的一段。試把它和相鄰一段的速差調得更接近。")];
      },
      motion:{ms:3600,mid:0.6666666666666666,labels:["進第一段帶","第二次同步","比較三段摩擦熱"]},
      draw({C,P,L,A,W,R,steel,ink,gold,blue,mint,red,dim,bg},[a,b],tested,phase=1){
        const {q,safe,ok}=heat(a,b);
        const speeds=[entry,a/10,b/10,exit],step=j=>min(1,max(0,3*phase-j));
        // Each synchronization gets one replay segment. During that
        // segment speed changes linearly, but displacement and heat do not.
        // Equal synchronization distances. The same 10 rad/s drive turns
        // every drum, with the slower stages taking longer in physical time.
        let travel=0,rotation=0;
        if(tested)for(let j=0;j<3;j++){
          const t=step(j),u=speeds[j],w=speeds[j+1];
          travel+=136*t*(2*u+(w-u)*t)/(u+w);
          rotation+=16*t/(u+w);
        }
        R(16,48,448,8,steel,dim);R(22+travel,33,32,14,bg,gold,2);
        if(entry)A(14,19,58,19,dim,2);else C(38,19,3,gold);
        for(const [j,speed,c] of [[0,a/10,blue],[1,b/10,gold],[2,exit,dim]]){
          const x=99+142*j,r=4*speed,cy=59+r;
          W(x,19,speed+" m/s",c,19);
          L(x-61,54,x+61,54,c,4);
          C(x,cy,r,steel,c,2.5);
          for(let k=0;k<6;k++){
            const a=k*PI/3+rotation;
            L(x,cy,x+.83*r*cos(a),cy+.83*r*sin(a),k?c:ink,k?1.5:2.4);
          }
          C(x,cy,2,bg);
          if(tested)C(x+.8*r*cos(rotation),cy+.8*r*sin(rotation),2.4,ink);
          if(j<2){
            if(!tested){
              for(let n=1;n<=9;n++)C(x+3.2*n,59+6.4*n,1.65,ink);
              C(x+.8*r,cy+.6*r,5,c,ink);
            }
            C(x,cy+r,5,c,ink);
          }
          if(!tested){
            const u=59+8*speeds[j],v=59+8*speed;
            L(x-71,u,x-53,u,dim,2);L(x-53,u,x-53,v,c,3);L(x-53,v,x-44,v,c,2);
            if(!j)C(x-71,u,3,ink);
            if(j<2)L(x+42,v,x+71,v,c,1.8,true);
          }
          if(tested){
            const f=step(j),Q=q[j]*f*(2-f);
            const color=f<1?c:ok?mint:!safe&&!j?red:c;
            W(x,175,fmt(Q)+" J",color,19);
            R(x-53,146,106,9,steel,dim,3);
            if(Q>0)R(x-53,146,106*Q/max(9,...q),9,color,"none",3);
          }else W(x,165,j===2?"III":(j?b:a)+" cm",c,19);
        }
      }
    };
  });

  kit.field("collision2d","遺失的碰撞畫格",v=>{
    const [a,b,up]=[[[8,7],[8,1],false],[[10,6],[7,2],false],[[3,8],[9,8],true]][v];
    const reconstruct=(x,y)=>{
      // One second after impact, for unit masses and 1 m cells.
      const px=a[0]+b[0]-2*x,py=a[1]+b[1]-2*y;
      const gain=-((a[0]-x)*(b[0]-x)+(a[1]-y)*(b[1]-y));
      const cross=up?px:py,ahead=up?py:px;
      return {px,py,gain,cross,ahead,ok:cross===0&&ahead>0&&gain===0};
    };
    const pt=(x,y)=>[47+19*x,172-19*y];
    return {
      prompt:"水平光滑面，兩球各 1 kg，忽略球徑。一球向"+(up?"上":"右")+"彈性撞上靜止球。照片是碰後 1 s，每格 1 m。找出碰撞點，座標向右、向上為正。",
      hint:"從猜的碰撞點連到兩球，得到碰後的兩個速度向量。先檢查動量合向量是否沿原方向，再檢查動能。",
      why:"碰前速度向量等於碰後兩個速度向量的和，長度平方又等於兩者長度平方之和，所以兩箭頭垂直。若兩球質量不同，直角還有保證嗎？",
      axes:[{label:"碰撞點 x（m）",choices:range(9,1),start:2,rail:true},
        {label:"碰撞點 y（m）",choices:range(7,1),start:1,rail:true}],
      action:"倒放一秒",gesture:"從其中一顆球往回拉，讓兩條路徑交在白色十字。也可移動十字。倒放後看十字與虛線圓的關係。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),O=g?.values||z;
        const near=([a,b])=>hypot(47+19*a-u,172-19*b-w)<=20;
        if(!near(a)&&!near(b)&&!near(O))return null;
        if(hypot(x-u,y-w)<5&&!near(O))return [[0,O[0]-1],[1,O[1]-1]];
        return [[0,tick((x-47)/19-1,8)],[1,tick((172-y)/19-1,6)]];
      },
      judge([x,y]){
        const {px,py,gain,cross,ahead,ok}=reconstruct(x,y);
        return [ok,"反推總動量 ("+px+", "+py+") kg·m/s，碰後減碰前動能為 "+gain+" J。"+
          (ok?"方向正確，動能也守恆。":cross?"總動量出現側向分量。試把十字移到使兩球側向位移剛好抵銷的位置。":
          ahead<=0?"總動量應沿來球方向，檢查十字是否放在兩球前方。":"動量方向已符合。兩個速度箭頭要夾幾度，動能才會守恆？")];
      },
      motion:{ms:2900,labels:["讀碰後照片","把兩球倒推半秒","核對相遇點和動量"]},
      draw({W,A,C,L,R,dim,bg,ink,steel,mint,gold,red,blue},[x,y],tested,phase=1){
        const {px,py,ok}=reconstruct(x,y),O=pt(x,y);
        for(let j=0;j<=8;j++)L(47,172-19*j,237,172-19*j,steel,1.5);
        for(let j=0;j<=10;j++)L(47+19*j,20,47+19*j,172,steel,1.5);
        W(28,172,"0",dim,19);W(28,20,"8",dim,19);W(255,172,"10",dim,19);
        const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,Rp=hypot(a[0]-mx,a[1]-my);
        L(...pt(...a),...pt(...b),dim,1.5,true);
        C(...pt(mx,my),3.7,bg,ink,1.3);
        if(tested&&phase>=.85){
          // An elastic impact of equal masses puts the origin of the two
          // velocity vectors on the circle with the endpoints as diameter.
          const arc=i=>pt(mx+Rp*cos(i*PI/45),my+Rp*sin(i*PI/45));
          const inside=([x,y])=>x>=45&&x<=239&&y>=18&&y<=174;
          for(let i=0;i<90;i+=2){
            const p=arc(i),q=arc(i+1);
            if(inside(p)&&inside(q))L(...p,...q,mint,1.8);
          }
        }
        for(const [point,c] of [[a,blue],[b,gold]]){
          if(tested){
            const p=pt(point[0]+(x-point[0])*phase,point[1]+(y-point[1])*phase);
            A(...p,...pt(...point),c,2.5);
            C(...pt(...point),6,bg,c,2);
            if(phase<1)C(...p,6,c,ink,1.5);
          }else{
            L(...O,...pt(...point),c,2,true);
            C(...pt(...point),7,c,ink,1.5);
          }
        }
        if(tested){
          const center=pt(x+px*(1-phase)/2,y+py*(1-phase)/2);
          L(...O,...pt(x+px/2,y+py/2),dim,1.5,"3 4");
          C(...center,4,ink,bg,1);
        }
        C(...O,10,"none",tested&&phase===1?(ok?mint:red):ink,2);
        L(O[0]-13,O[1],O[0]+13,O[1],ink);L(O[0],O[1]-13,O[0],O[1]+13,ink);
        R(285,15,175,168,bg,dim,8);
        W(372,39,"("+a.join(", ")+")",blue,19);W(372,65,"("+b.join(", ")+")",gold,19);
        const r=39/max(1,hypot(px,py));
        L(308,125,437,125,dim,1.2,true);L(372,82,372,170,dim,1.2,true);
        if(tested&&phase===1)A(372,125,372+r*px,125-r*py,ok?mint:red);
        else A(372,125,372+(up?0:49),125-(up?39:0),ink,2.5);
        C(372,125,4,ink);
      }
    };
  });

  kit.field("ballistic-pendulum","穿過第一擺的小球",v=>{
    const [u,v2,m,n]=[[15,5,100,80],[15,10,100,80],[15,9,80,100]][v];
    const left=20*(u-v2)/m,right=20*v2/(n+20);
    const heights=range(17,0,1.25);
    // Replay each swing separately. sin(theta/2) = k sin(z) gives
    // a smooth time integral even at the turn; no small-angle model.
    const swings=[left,right].map(speed=>{
      const h=5*speed*speed,k2=h/50,times=[0];
      for(let i=0;i<64;i++)times.push(times[i]+1/sqrt(1-k2*sin(PI*(i+.5)/128)**2));
      return f=>{
        if(f<=0||f>=1)return f<=0?0:h;
        const t=times[64]*f,j=max(1,times.findIndex(v=>v>=t));
        const u=(t-times[j-1])/(times[j]-times[j-1]);
        return h*sin(PI*(j-1+u)/128)**2;
      };
    });
    const momentum=(i,h)=>(i?n+20:m)*sqrt(h/5);
    const match=(h,w)=>close(h,5*w*w);
    const point=(i,h)=>{
      const height=5*h;
      return [74+i*219+sqrt(height*(250-height)),154-height];
    };
    return {
      prompt:"20 g 球以 "+u+" m/s 水平穿過靜止的 "+m+" g 擺塊，以 "+v2+" m/s 嵌入靜止的 "+n+" g 擺塊。忽略擺動阻力，g＝10 m/s²。標出兩擺各自升高幾 cm。",
      hint:"第一擺只得到小球失去的動量。第二擺得到剩餘動量，但也多了小球的質量。先分別算擺起前一刻的速度。",
      why:"短暫碰撞用水平動量守恆，離開最低點後才用機械能守恆。只改變小球穿出第一擺的速度，怎樣才會讓兩擺升得一樣高？",
      axes:[{label:"第一擺升高（cm）",choices:heights,rail:true,start:5},
        {label:"第二擺升高（cm）",choices:heights,rail:true,start:11}],
      action:"釋放小球",gesture:"沿弧拉擺，或調上方的水平動量尺。比較第一擺接走和第二擺留下的動量。兩段升高都從虛線量起。",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y),j=a>258?1:0,base=112+219*j;
        if(a>=base-10&&a<base+134&&b>17&&b<47){
          // After the second impact the projectile stays in the bob.
          const p=max(0,2*(x-base)),speed=p/(j?n+20:m);
          return [j,tick(4*speed*speed,16)];
        }
        if(abs(hypot(a-74-219*j,b-29)-125)>24||a<50+219*j||b<46)return null;
        const angle=atan2(max(0,x-74-219*j),max(0,y-29));
        return [j,tick((1-cos(angle))*20,16)];
      },
      judge([a,b]){
        const one=match(a,left),two=match(b,right);
        return [one&&two,"兩擺離開最低點的速率為 "+fmt(left)+"、"+fmt(right)+" m/s。"+
          (one&&two?"兩個最高點都吻合。":!one?"第一擺要用穿入和穿出時的動量差。用讀到的速率換算高度。":
           "第一擺正確。第二擺要把小球也算進擺起的總質量。")];
      },
      motion:{ms:3600,labels:["球穿過第一擺","記下第一擺升幅","另看嵌入後的升幅"]},
      draw({C,L,P,R,W,A,mint,red,blue,gold,ink,dim,steel,bg},[a,b],tested,phase=1){
        L(24,154,455,154,dim,1.5,true);
        for(const [j,h,c,w] of [[0,a,blue,left],[1,b,gold,right]]){
          const x=74+219*j,loc=point(j,h);
          R(x-29,17,58,12,steel,dim,3);
          P(heights.map(t=>point(j,t)),dim,1.5);
          for(let i=0;i<=16;i+=4)C(...point(j,heights[i]),3,ink);
          const p=momentum(j,h),base=112+219*j;
          L(base,31,base+120,31,steel,5);
          for(let k=0;k<5;k++)L(base+30*k,27,base+30*k,36,dim,1.5);
          L(base,31,base+p/2,31,c,3);C(base+p/2,31,5,c,ink,1.5);
          W(base+62,14,(p/1000).toFixed(3)+" N·s",c,19);
          const f=phase*2-j,pos=tested?point(j,swings[j](f)):loc;
          if(tested){
            L(x,29,...loc,c,1.5,"4 4");C(...loc,9,"none",c,2);
          }
          L(x,29,...pos,c,3);C(x,29,5,ink);
          R(pos[0]-13,pos[1]-10,26,20,bg,c,3);
          if(j&&(!tested||f>=0))C(pos[0]-5,pos[1],5,blue);
          if(tested&&f>=1)C(...point(j,5*w*w),6,match(h,w)?mint:red,ink);
          W(x+52,180,h+" cm",c,19);
          W(x-38,73,(j?n:m)+" g",ink,19);
        }
        A(56-3*u,154,56,154,blue,2.5);A(275-3*v2,154,275,154,gold,2.5);
      }
    };
  });

  kit.field("work-energy","磁軌的牽引峰",v=>{
    const [f,target,where]=[[3,24,4.5],[2,36,5.5],[4,30,4.4]][v];
    const run=(p,F)=>{
      const last=24+3*F-6*f,flip=6-f*(6-p)/F;
      return {last,flip,ok:close(flip,where)&&close(last,target)};
    };
    const X=s=>48+51*s,Y=f=>155-10*f;
    return {
      prompt:"水平車初動能 24 J，固定阻力 "+f+" N。牽引力隨位置呈三角形。移動峰頂，讓車在 "+where+" m 由加速轉為減速，走完 6 m 時動能恰為 "+target+" J。",
      hint:"比較牽引力三角形與阻力長方形的面積。只把峰頂水平移動，總功會變嗎？接著找淨力從正變負的位置。",
      why:"力與位置圖的面積決定動能變化，兩線的交點才是加速度換向的位置。若初動能增加一倍，這兩個交點會移動嗎？",
      axes:[{label:"峰頂位置（m）",choices:range(9,1,.5),rail:true,start:3},{label:"最大拉力（N）",choices:range(8,5),start:2,rail:true}],
      gesture:"上下拉金色峰頂改變總功。沿紅色阻力線移動任一交點，比較峰高不變時加速區間的位置與長度。",
      action:"駛過磁軌",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[p,F]=g?.values||z;
        if(hypot(u-X(p),w-Y(F))<21||u<=42&&abs(w-Y(F))<21)return [1,tick(F-5+(w-y)/10,7)];
        if(abs(w-Y(f))>21||u<38||u>365)return null;
        const left=f*p/F,right=6-f*(6-p)/F;
        // Invert either branch at F(x)=resistance. Sliding the crossing
        // moves the apex without changing the triangle's area.
        if(min(abs(u-X(left)),abs(u-X(right)))>24)return null;
        const q=p+F*(x-u)/(51*f);
        return [0,tick(2*q-2,8)];
      },
      judge([p,F]){
        const {last,flip,ok}=run(p,F);
        return [ok,"出口動能 "+last+" J，從 "+fmt(flip)+" m 轉回減速。"+
          (ok?"總功和減速位置都符合。":last!==target?(last<target?"總功太小。要增加三角形的面積，該動高度還是位置？":"牽引力總功過大。試著壓低峰頂。"):
          "總功正確。保持峰高，移動下降段與阻力線的交點。")];
      },
      motion:{ms:2900,labels:["從零公尺算功","累計前三公尺","核對全程動能"]},
      draw({C,L,A,P,W,R,mint,ink,dim,blue,gold,red,steel,bg},[p,F],tested,phase=1){
        const {last,flip,ok}=run(p,F),h=Y(F);
        for(let i=0;i<=6;i++){
          L(X(i),26,X(i),155,steel,1.5);W(X(i),178,i,ink,19);
        }
        for(let i=2;i<=12;i+=2)L(48,Y(i),354,Y(i),steel,1);
        P([[48,155],[X(p),h],[354,155]],gold,2.5,steel,true);
        if(tested){
          // Scrub distance along the track, rather than elapsed time.
          const s=6*phase,force=s<=p?F*s/p:F*(6-s)/(6-p),x=X(s);
          const pts=[[48,155]];
          if(s>p)pts.push([X(p),h]);
          pts.push([x,Y(force)],[x,155]);
          P(pts,blue,1,"#224d67",true);
          L(x,22,x,155,blue,2);C(x,Y(force),5,ink);
        }
        L(48,h,X(p),h,gold,1.6,true);L(X(p),h,X(p),155,gold,1.6,true);
        L(48,Y(f),354,Y(f),red,2.5);
        A(48,155,48,14,dim,2);A(48,155,367,155,dim,2);
        if(!tested){
          const entry=f*p/F;
          L(X(entry),Y(f),X(flip),Y(f),mint,3);
          for(const x of [entry,flip])C(X(x),Y(f),6.5,bg,red,2.5);
          for(let i=5;i<=12;i++)L(39,Y(i),48,Y(i),i===F?gold:dim,1.6);
        }
        C(X(p),h,7,gold,ink);
        W(23,h,F,gold,19);
        R(376,23,92,154,bg,dim,8);
        W(422,42,F+" N",gold,19);W(422,70,p+" m",gold,19);W(422,97,f+" N",red,19);
        if(tested){
          const s=6*phase,work=s<=p?F*s*s/(2*p):3*F-F*(6-s)**2/(2*(6-p));
          W(422,124,fmt(24+work-s*f)+" J",phase<1?ink:last===target?mint:red,19);
          if(s>=flip){
            L(X(flip),Y(f),X(flip),155,mint,2);
            C(X(flip),Y(f),6,close(flip,where)?mint:red,ink);
            W(422,153,fmt(flip)+" m",ok?mint:blue,19);
          }
        }else W(422,143,"? J",ink,19);
      }
    };
  });

  kit.field("circular","從兩張照片重畫軌道",v=>{
    const [a,b,dx,dy]=[[[6,4],[3,7],0,1],[[5,5],[3,3],-1,0],[[1,5],[7,5],0,-1]][v];
    const assess=(x,y,r)=>{
      const u=hypot(a[0]-x,a[1]-y),w=hypot(b[0]-x,b[1]-y);
      const perpendicular=(a[0]-x)*dx+(a[1]-y)*dy===0&&u>0;
      return {u,w,perpendicular,ok:perpendicular&&close(u,r)&&close(w,r)};
    };
    const X=x=>129+12*(x-4),Y=y=>100-12*(y-4);
    return {
      prompt:"等速率圓周運動拍到 A("+a.join(", ")+")、B("+b.join(", ")+")。藍箭是 A 點速度。每格 1 m，右、上為正。找出符合兩點和速度方向的圓心與半徑。",
      hint:"從 A 作速度的垂線，再作弦 AB 的垂直平分線。哪一點能同時滿足切線方向和兩點等距？",
      why:"瞬時速度沿切線，連到圓心的半徑與它垂直。若只知道 A 和 B 兩個位置，拿掉速度箭頭，還能唯一決定是哪一條圓軌道嗎？",
      axes:[{label:"圓心 x（m）",choices:range(7,1),start:3,rail:true},
        {label:"圓心 y（m）",choices:range(7,1),start:3,rail:true},{label:"半徑（m）",choices:[1,2,3,4],start:0}],
      action:"套回照片",gesture:"按住方格上的圓心位置，再往外拉出圓軌道。點一下只移圓心。",
      aim(x,y,[cx,cy,r],grab){
        const [u,h]=from(grab,x,y);
        if(u>246)return null;
        const i=tick((u-X(1))/12,6),j=tick((Y(1)-h)/12,6);
        const t=hypot(x-X(i+1),y-Y(j+1));
        return [[0,i],[1,j],[2,fresh(grab)?r-1:tick(t/12-1,3)]];
      },
      judge([x,y,r]){
        const {u,w,perpendicular,ok}=assess(x,y,r);
        return [ok,"圓心到 A、B 各為 "+fmt(u)+"、"+fmt(w)+" m。"+
          (ok?"兩條半徑相等，A 點速度也沿切線。":!perpendicular?"先讓圓心到 A 的連線與速度垂直。":
           !close(u,w)?"速度方向正確。沿這條垂線移動圓心，直到兩點等距。":"圓心已找對。保留圓心，讓圓周穿過 A。")];
      },
      motion:{ms:3100,labels:["讀 A 點速度","畫速度的垂線","作弦的垂直平分線"]},
      draw({L,A,C,R,W,blue,gold,ink,dim,mint,red,bg,steel},[x,y,r],tested,phase=1){
        const {u,w,ok}=assess(x,y,r),cx=X(x),cy=Y(y);
        R(27,10,204,180,bg,dim,11);
        for(let j=-3;j<=11;j++){
          L(X(j),Y(-3),X(j),Y(11),j===0?dim:steel,1.3);
          L(X(-3),Y(j),X(11),Y(j),j===0?dim:steel,1.3);
        }
        if(tested){
          const trace=(x0,y0,u,v,t,c)=>{
            const reach=(p,z)=>z>0?(11-p)/z:z<0?(-3-p)/z:Infinity;
            const point=s=>{
              const step=s*t*min(reach(x0,s*u),reach(y0,s*v));
              return [X(x0+u*step),Y(y0+v*step)];
            };
            L(...point(-1),...point(1),c,2,"5 3");
          };
          trace(...a,-dy,dx,min(1,2*phase),blue);
          if(phase>=.5){
            L(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),dim,2);
            const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;
            C(X(u),Y(v),4,gold);
            trace(u,v,b[1]-a[1],a[0]-b[0],phase*2-1,gold);
          }
        }
        C(cx,cy,r*12,"none",tested&&phase===1?(ok?mint:red):ink,2.6);
        if(tested&&phase===1)for(const [pt,d] of [[a,u],[b,w]])L(cx,cy,X(pt[0]),Y(pt[1]),close(d,r)?mint:red,2,true);
        C(cx,cy,5,ink);
        const ax=X(a[0]),ay=Y(a[1]);
        A(ax,ay,ax+dx*33,ay-dy*33,blue,3.4);
        C(ax,ay,5,blue,ink,1);C(X(b[0]),Y(b[1]),5,gold,ink,1);
        W(352,39,"A ("+a.join(", ")+")",blue,19);
        W(352,71,"B ("+b.join(", ")+")",gold,19);
        L(269,96,436,96,dim,1.6);
        W(352,124,"O ("+x+", "+y+")",ink,19);
        W(352,158,"r = "+r+" m",ink,19);
      }
    };
  });

  kit.field("banked-curve","一條彎道，兩次試車",v=>{
    const offset=[[0,0],[6,0],[0,6]][v],speeds=[6,12],mu=.2;
    const radii=range(16,12,2),grades=range(21,0,.025);
    const lane=["兩車都走內線。","慢車走外線，快車走內線。","慢車走內線，快車走外線。"][v];
    const loads=(r,g)=>speeds.map((u,j)=>{
      const k=u*u/(10*(r+offset[j]));
      return (g-k)/(1+g*k); // Positive static friction points up and out.
    });
    const safe=f=>abs(f)<=mu+1e-9;
    const best=radii.find(r=>grades.some(g=>loads(r,g).every(safe)));
    return {
      prompt:"設計雨天圓彎道，外側較高，外線半徑比內線大 6 m。藍車以 6 m/s、金車以 12 m/s 分開試跑。"+lane+"兩車的 μₛ 都是 0.2，g＝10 m/s²。調整橫坡，找兩車都不滑的最小內線半徑。",
      hint:"各用自己的半徑算 k＝速率平方／(半徑 × g)。橫坡 s＝升高／水平距。所需 f/N＝(s−k)／(1＋sk)，正值指向外側。兩次都得落在 ±0.2 內。",
      why:"加大橫坡能分擔快車需要的向心力，卻可能讓慢車往內側滑。互換車道會讓兩次需要的橫坡更接近嗎？",
      axes:[{label:"內線半徑（m）",choices:radii,rail:true,start:3},{label:"橫坡 s",choices:grades,rail:true,start:6}],
      action:"分道試跑",gesture:"左圖拉內側圓弧，右圖升降路面外緣。圓點走預定路線，白框顯示可用的摩擦範圍。向右為上坡。",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<200)return [0,tick((hypot(x-22,y-174)/3.05-12)/2,15)];
        return [1,tick((134-y)/5.5,20)];
      },
      judge([r,s]){
        const fs=loads(r,s),ok=fs.every(safe);
        const signed=fs.map(n=>(n>1e-8?"+":"")+fmt(abs(n)<1e-8?0:n)).join("、");
        return [ok&&r===best,"藍、金兩車需要的 f/N 依序為 "+signed+"。"+
          (ok?(r===best?"兩次都安全，再縮半徑就找不到共同橫坡了。":"兩次都可通過。半徑縮小後，還有能兼顧兩車的橫坡嗎？"):
           fs.every(f=>!safe(f))&&fs[0]*fs[1]<0?"兩車朝相反方向打滑。拉大圓弧看看。":
           fs.some(f=>f< -mu)?"負值超出下限，向內下坡的摩擦力不足。試抬高外側。":
           "正值超過上限，車會往內側滑。試降低外側。")];
      },
      motion:{ms:3800,labels:["對照兩條車道","慢車通過彎道","對照快車的摩擦方向"]},
      draw({L,A,R,P,C,W,mint,gold,blue,dim,ink,bg,steel,red},[r,s],tested,phase=1){
        const pt=(d,a)=>[22+3.05*d*cos(a),174-3.05*d*sin(a)],fs=loads(r,s);
        const curve=(d,t=PI/2)=>range(33).map(i=>pt(d,t*i/32));
        P([...curve(r),...curve(r+6).reverse()],dim,1.5,steel,true);
        P(curve(r+3),bg,1.5);
        C(22,174,5,ink);L(22,174,...pt(r,0),mint,2.5);
        for(let i=0;i<=15;i++)C(...pt(12+2*i,0),1.7,dim);
        C(...pt(r,0),7,mint,ink);P(curve(r),mint,2.3);
        W(91,16,"R = "+r+" m",mint,19);
        const X=227,H=134-220*s;
        L(195,10,195,190,steel,2);L(X,134,447,134,dim,2,true);
        P([[X,134],[447,H],[447,H+5],[X,139]],ink,1.5,steel,true);
        L(447,H,447,134,mint,2);C(447,H,7,mint,ink);
        W(287,19,"s = "+s,mint,19);
        W(263,49,"f/N",dim,19);
        for(const [i,u]of speeds.entries()){
          const f=fs[i],c=i?gold:blue,dist=r+offset[i],p=tested?min(1,max(0,2*phase-i)):0;
          // The 1.25-second design paths are tested separately.
          const active=tested?(i?phase>.5:phase<=.5):true;
          const theta=.29+1.25*p*u/dist;
          if(active){
            if(tested&&p>0)P(range(21).map(j=>pt(dist,.29+(theta-.29)*j/20)),c,4);
            const h=!tested&&offset[0]===offset[1] ? .29+i*.75 : theta;
            C(...pt(dist,h),7,c,bg,2);
          }
          const z=260+i*134,y=134-(z-X)*s,scale=1/sqrt(1+s*s);
          const car=(a,b)=>[z+(a-s*b)*scale,y-(a*s+b)*scale];
          for(const d of [-13,13])C(...car(d,5),5,bg,c,1.8);
          P([car(-20,9),car(-11,20),car(12,20),car(20,9)],ink,1.4,c,true);
          const x=263+134*i;
          L(x-55,155,x+55,155,steel,4);
          R(x-55/6,148,55/3,14,bg,ink,2);
          if(tested&&p>0){
            const strength=55*f*p/1.2,k=p===1&&!safe(f)?red:c;
            C(x+strength,155,5,k,bg,1.5);
            if(abs(f)>.015)A(...car(22*Math.sign(f),5),...car((22+20*p)*Math.sign(f),5),k,2.5);
          }
          W(x,183,p===1?(f>1e-8?"+":"")+Number(f.toFixed(4)):u+" m/s",p===1&&!safe(f)?red:c,19);
        }
      }
    };
  });
})(window.ProbeLab);
