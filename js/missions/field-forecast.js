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
  kit.field("terminal-velocity","逆流裡停住的球",v=>{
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
      prompt:"讓半徑 1 mm 的球靜止，同時把 0.5 mm 球抬高 "+goal+" mm。三球同材質，在靜液中半徑 1 mm 的球每秒下沉 "+speed+" mm。阻力正比於半徑和相對速率的乘積。忽略起步時間。",
      gesture:"綠色推桿調體積，藍色計時器調秒數。斜線上有白環時，拖動金球可保持流量，換到另一組時間和體積。",
      hint:"截面積 10 cm²。每推 1 mL，液體就向上走 1 mm。先試出能托住中球的斜率，再沿這個斜率調整運轉時間。",
      why:"有效重力隨半徑的三次方增加，終速隨平方增加。中球對地靜止時仍在液體裡下沉。小球的相對沉速只有中球的四分之一，其餘的上升量決定了泵要運轉多久。",
      axes:[{label:"行程時間（s）",choices:seconds,start:1},{label:"推入量（mL）",choices:amount,start:3}],
      action:"推一次活塞",
      motion:{ms:3650,labels:["三球平齊","泵等速推進","比較升降量"]},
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
        return [ok,"小、中、大球 "+[0,1,2].map(tag).join(" / ")+" mm。"+(mid>0?"中球上浮，泵的流量太大。":mid<0?"中球下沉，泵的流量不足。":ok?"中球懸停，小球到達刻線。":low>goal?"中球沒動，小球超過刻線。":"中球沒動，小球還沒到刻線。")];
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

  kit.field("newton3","拼回分離前後的航照",v=>{
    const [m,n,gap,drift]=[[2,4,110,0],[5,3,100,-10],[3,1,100,20]][v];
    const shift=drift>0?"向右 "+drift+" cm/s":drift<0?"向左 "+(-drift)+" cm/s":"靜止";
    const c=(-10*m+10*n)/(m+n),x=a=>240+a*2.16;
    return {
      prompt:"兩艘模型艇在無阻力的水面用彈簧互推。起初同為"+shift+"，中心各在 −10、+10 cm。左艇 "+m+" kg、右艇 "+n+" kg。1 s 後相距 "+gap+" cm，左艇仍在左。把兩艘艇放回當時的位置。",
      gesture:"上排是起點。左右拖動下排的兩艇，對齊尺面的中心線。",
      hint:"若把兩艘艇連同彈簧一起看，互推會改變整組的動量嗎？先在跟著原速度移動的尺上分配增加的間距。",
      why:"互推的力在每一瞬間等大反向，兩艇得到相反的衝量。質心仍沿原速度走。若有一艘更重，從質心看，哪一艘會移得較遠？",
      axes:[{label:"A (cm)",choices:seq(9,-90,10),start:7,rail:true},{label:"B (cm)",choices:seq(9,10,10),start:1,rail:true}],
      action:"疊合航跡",
      aim(x,y,q,g){
        if(g.y<88)return null;
        return g.x<240?[0,clamp((x-240)/21.6+9,8)]:[1,clamp((x-240)/21.6-1,8)];
      },
      judge([a,b]){
        const delta=(m*a+n*b)/(m+n)-c-drift;
        return [b-a===gap&&eq(delta,0),"艇距 "+(b-a)+" cm。"+(b-a!==gap?"先調兩中心的間距。":eq(delta,0)?"質心沿原來的速度移動。":"質心偏"+(delta>0?"右 ":"左 ")+fmt(abs(delta))+" cm。保持間距並一起平移。")];
      },
      motion:{ms:2600,labels:["釋放彈簧","沿直線航行","比對質心"]},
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
          W(47,163,"質心",mint,16);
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

  kit.field("apparent-weight","依秤重紀錄彎出滑車軌道",v=>{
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
      prompt:"固定谷底 B，重建坡頂 A。測試車與配重合計 10 kg，在 A 以 "+u+" m/s 通過，A、B 的支持力分別要讀到 "+a+" N、"+b+" N。讀數四捨五入至 1 N。忽略摩擦，取 g = 10 m/s²。",
      gesture:"拖動藍色坡頂，左右拉長或縮短跨度 L，上下改變高差 h。讓滑車跑一次，和右側的目標刻線比對。",
      hint:"兩端的曲率半徑一樣。先讓坡頂的減重吻合，再看谷底多出的支持力。滑車下降得越多，谷底速率如何變化？",
      why:"坡頂的合力向下，谷底的合力向上。即使彎曲半徑相同，下降時位能轉成動能，谷底的增重仍大於坡頂的減重。",
      axes:[{label:"L (m)",choices:spans,start:5},{label:"h (m)",choices:heights,start:5}],
      focus:1,action:"放車量重",motion:{ms:3900,labels:["越過坡頂","沿坡加速","通過谷底"]},
      aim(x,y,_,g){
        if(g.x>331||g.y>166)return null;
        const [l,h]=g.values,held=hypot(crest(l)-g.x,top(h)-g.y)<18||hypot(crest(l)-14-g.x,top(h)+15-g.y)<15;
        return [[0,nearest(spans,held?l+(g.x-x)/14:(350-x)/14)],[1,nearest(heights,held?h+(g.y-y)/14:(147-y)/14)]];
      },
      judge([l,h]){
        const A=round(load(l,h,0)),B=round(load(l,h,1));
        return [A===a&&B===b,"A "+A+" N · B "+B+" N。"+(A===a&&B===b?"兩處吻合。坡頂少掉的力和谷底多出的力相等嗎？":A===a?"坡頂吻合。相同彎曲程度下，比較下降的高度。":A<a?"坡頂減重太多，試著把彎道拉平。":"坡頂減重不足，試著縮小曲率半徑。")];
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

  kit.field("pulley-system","升降塢的浮動軸",v=>{
    const [depth,offset]=[[15,2],[14,-2],[18,6]][v];
    // Vertical segments sum to 24 m. The semicircle stays the same.
    const pos=y=>26+5.45*y;
    const right=(p,a)=>24+2*p-a;
    const mark=n=>n>0?"+"+n:""+n;
    return {
      prompt:"同一條繩跨過一個能升降的滑輪，兩段鉛直的繩長合計 24 m。從白色零線向下量，右鉤 B 要停在 "+depth+" m，並且"+(offset>0?"低於":"高於")+"左鉤 A "+abs(offset)+" m。固定兩端前，絞盤會一直保持繩索拉緊。",
      gesture:"拉藍鉤會分配兩側繩長。拉綠軸，藍鉤留在原深度。拉左邊的白色橫桿，整套一起升降。放下右鉤看它離金色目標多遠。",
      hint:"彎在輪上的半圈不會改變。想像按住左鉤，整個輪子下降 1 m，兩段直繩會各有多少長度可以重新分配？",
      why:"兩段合計是 (A − P) + (B − P)。左鉤不動，軸下降 1 m，右鉤就要下降 2 m。若改為只讓左鉤下降 1 m 呢？",
      axes:[{label:"P (m)",choices:seq(7),start:1,rail:true},{label:"A (m)",choices:seq(9,8),start:3,rail:true}],
      action:"下放右鉤",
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
        return [b===depth&&b-a===offset,"B = "+b+" m · B − A = "+mark(b-a)+" m。"+(b===depth&&b-a===offset?"兩鉤都已定位。":a!==depth-offset?"先用深度差確定左鉤的位置。":b>depth?"右鉤偏低，試著把軸抬高。":"右鉤偏高，再調整轉軸。")];
      },
      motion:{ms:3000,labels:["先把索拉直","移動轉軸","調整左鉤"]},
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

  kit.field("force-time-profile","剪一段推力紀錄",v=>{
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
      prompt:"質量 "+m+" kg 的小車從原點以 "+u+" m/s 出發。連播至少兩格推力，每格 1 s，可正播或倒播。讓播放結束時的速度為 "+w+" m/s，位置為 "+goal+" m。向右為正，忽略摩擦。",
      gesture:"上排放起點，下排放終點。拖動框內力柱可平移整段，點右邊的雙箭頭調換首尾。實心車按箭頭播放，空心車同時倒播。",
      hint:"先用正負力柱面積找出要的衝量，再看空心車和實心車的末位。讓整段推力倒播，哪一台會剛好壓到橙線？",
      why:"推力的先後不影響總衝量，但越早得到的速度變化，會影響越長一段行程。試著把同一段倒過來播放，對照兩筆末速和位置。",
      axes:[{label:"先播第幾格",choices:seq(7,1),rail:true},{label:"最後一格",choices:seq(7,1),rail:true,start:5}],
      action:"播放推力",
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
        if(b===a)return [false,"只選到一格。把上下兩個端點分開，至少連播兩格。"];
        const {J,speed,dx}=run(a,b);
        const note=speed!==w?(speed>w?"衝量要更偏左，檢查負力柱的面積。":"衝量要更偏右，檢查正力柱的面積。"):
          dx===goal?"速度和位置都吻合。":"末速吻合，位置還有差距。同一段倒播，哪一根力柱會先改變車速？";
        return [speed===w&&dx===goal,"J = "+J+" N·s，v = "+speed+" m/s，x = "+dx+" m。"+note];
      },
      motion:{ms:3900,labels:["推力接通","比較正負面積","推力關閉"]},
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

  kit.field("power-lab","纜車站的傳動輪",v=>{
    const [power,torque,limit]=[[24,3.2,12],[32,3.6,12],[48,6.4,9]][v];
    const radii=[5,8,10,12,15],rates=seq(11,2);
    const radius=r=>r*4.25,margin=.01;
    return {
      prompt:"理想捲筒以 40 N 的恆力等速拉動纜索。選半徑和角速度，使輸出恰為 "+power+" W。馬達只能負荷 "+torque+" N·m 以下，轉速不可超過 "+limit+" rad/s。",
      gesture:"沿藍色半徑換捲筒。抓右方纜車往左拉，設定希望一秒收回的長度。每格對應 1 rad/s，換筒後格距也會改變。",
      hint:"想像捲筒轉過一弧度，纜索前進多遠？先用功率反推線速度，再檢查需要的力矩。",
      why:"此處 P = Fv = τω。大輪可用較低角速度送出相同長度的纜索，代價是力矩較大。若驅動器怕過熱而限制力矩，你會換哪種輪？",
      axes:[{label:"r (cm)",choices:radii,start:2},{label:"ω (rad/s)",choices:rates,rail:true,start:2}],
      action:"試車",
      aim(x,y,q,g){
        const [r,w]=g.values;
        if(hypot(g.x-108,g.y-96)<79)return [0,nearest(radii,hypot(x-108,y-96)/4.25)];
        if(g.x<241||g.y>105)return null;
        const start=442-r*w;
        return [1,clamp((442-x+(abs(g.x-start)<13?g.x-start:0))/r-2,10)];
      },
      judge([r,w]){
        const t=r*.4,p=t*w;
        return [abs(p-power)<margin&&t<=torque+margin&&w<=limit,"P = "+fmt(p)+" W · τ = "+fmt(t)+" N·m。"+(w>limit?"角速度超過上限。":t>torque+margin?"馬達帶不動這個半徑。":abs(p-power)<margin?"纜索穩定前進。":p>power?"纜索太快。":"纜索太慢。")];
      },
      motion:{ms:2200,labels:["啟動捲筒","看輪緣的移動","讀出線速度"]},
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

  kit.field("wind-turbine","山口的三陣風",v=>{
    const wind=[[9,5,7],[5,8,6],[6,5,10]][v],peak=[3,2,4][v],needed=[16.5,16,21.5][v];
    const powers=(a,r)=>wind.map((u,i)=>.0008*r*r*(u*(abs(a-(i-1)*60)>=90?0:cos(turn(a-(i-1)*60))))**3);
    const loc=(a,r)=>[129+r*sin(turn(a)),137-r*cos(turn(a))];
    return {
      prompt:"風從 −60°、0°、60° 各吹 6 h，風速依次如圖（m/s）。固定機頭朝向，選葉長 r。發電至少 "+needed+" kWh，任一時段功率不超過 "+peak+" kW。正面風速 u 取來風投影，背風算 0。P = 0.8 r²u³ W。",
      gesture:"轉左側機頭，再拉一個有風時段的空心柱頂來反推葉長。三段共用同一具風機，白線是功率上限。送風後比較實心柱和總電量。",
      hint:"先想哪一段風最容易超出功率上限。迎風夾角 θ 讓正面風速變為風速乘 cos θ。稍微偏航，有時就能裝更長的葉片。",
      why:"功率和風速的三次方成正比，電量還要乘上各段的時間。風機只能固定朝向時，正對最強風與取得最多電量一定相同嗎？",
      axes:[{label:"朝向 (°)",choices:seq(13,-90,15),start:6,rail:true},{label:"r (m)",choices:seq(5,1,.5),start:2}],
      motion:{ms:3450,labels:["左方來風","正面來風","右方來風"]},
      action:"依序送風",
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
        return [safe&&e>=needed,p.map(fmt).join(" / ")+" kW · "+fmt(e)+" kWh。"+(!safe?"有一段功率過高，試著偏轉機頭。":e<needed?"總電量不足，對照三段的貢獻。":"三段都在額定功率內，電量也足夠。")];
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

  kit.field("vertical-circle","切斷繩索的瞬間",v=>{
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
      prompt:"1 kg 球繫在 1.6 m 細繩上，從最低點向右射出。選初速和鬆繩角度，讓球穿過樞軸右方 4 m、高度 "+goal+" ± 0.10 m 的光閘。樞軸為零，上為正。鬆開瞬間張力須在 "+limit+" N 內。g = 10 m/s²。",
      gesture:"在左圖沿圓弧選鬆繩點。把右邊的藍把手往左壓，彈簧把能量交給球。鬆開時，青色箭頭沿切線，長度代表速率。",
      hint:"先由上升的高度算出鬆開時的速率。離繩後的速度沿切線，從那一點開始才是拋體運動。",
      why:"圓弧上需要張力和重力的徑向分量共同提供向心力。鬆開不改變瞬間速度，之後只剩重力。若只看落點，能分辨是哪個角度鬆開的嗎？",
      axes:[{label:"鬆開 (°)",choices:seq(13,10,5),rail:true,start:2},{label:"v₀ (m/s)",choices:seq(6,6),start:4}],
      action:"鬆開繩索",
      motion:{ms:2800,mid:.42,labels:["最低點出發","切線飛出","通過光閘平面"]},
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
        return [ok&&T<=limit,"y = "+fmt(h)+" m · T = "+fmt(T)+" N。"+(T>limit?"張力過大，檢查鬆開時的速率。":ok?"順利穿越。":h>goal?"從目標上方通過。":"從目標下方通過。")];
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

  kit.field("satellite-orbit","衛星的第二次過頂",v=>{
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
      prompt:"赤道站每 24 h 隨地球逆時針轉一圈。順行圓軌道衛星要在 "+start+" h 後通過頭頂，接著相隔 "+gap+" h 再次過頂，中間不能多一趟。地心距離 42164 km 時週期為 24 h。角差容許 0.2°，間隔容許 0.01 h。",
      gesture:"在左圖向外或向內移動衛星來換軌。轉動右盤設定起始角，金線是地面站的方向。追蹤後對照下方的每次過頂和兩個預約時刻。",
      hint:"先算每小時要多走幾度，才會在指定間隔剛好多繞地球一圈。再用週期平方與地心距離立方的關係選軌道。",
      why:"過頂間隔取決於衛星與地面轉速的差。初始角只會移動接收的時刻。若衛星和地面轉得一樣快，原先不在頭頂的衛星還能追上嗎？",
      axes:[{label:"地心距離 (km)",choices:radii,start:5,rail:true},{label:"起始角 (°)",choices:seq(24,-180,15),start:12,rail:true}],
      action:"追蹤兩次過頂",
      motion:{ms:4050,labels:["起始方位","第一個時刻","第二個時刻"]},
      aim(x,y,q,g){
        if(g.x<224&&hypot(g.x-122,g.y-100)<=99)
          return [0,clamp((hypot(x-122,y-100)-26)/8,7)];
        if(hypot(g.x-352,g.y-81)>69||hypot(g.x-352,g.y-81)<16)return null;
        return [1,(round(atan2(81-y,x-352)*12/PI)+12)%24];
      },
      judge([r,d]){
        const omega=rate(r)-15,interval=360/omega,error=wrap(d+omega*start);
        if(omega===0)return [false,d===0?"全程都在站點上方，沒有分開的兩次過頂。":"相對方位固定，衛星不會從上方通過。"];
        const right=abs(interval-gap)<=.01,aligned=abs(error)<=.2;
        return [right&&aligned,"間隔 "+fmt(interval)+" h · 首次角差 "+fmt(error)+"°。"+(!right?"先選相對角速度。":aligned?"兩個時間都對準了。":"保留軌道，轉動起始角。")];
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

  kit.field("torsion-pendulum","停格片裡的兩根指針",v=>{
    const [factor,twist,alpha,a,b]=[[4,1,40,2,4],[1,4,-40,.75,2.5],[9,4,60,3,7.5]][v];
    const T=6*sqrt(factor/twist),angle=t=>alpha*cos(2*PI*t/T);
    const sign=-alpha*sin(2*PI*b/T)>0?1:-1;
    const point=(k,d,r)=>[100+280*k+r*sin(turn(d)),117-r*cos(turn(d))];
    const range=abs(alpha);
    const phase=(angle,d)=>[240+48*angle/range,96-48*d*sqrt(max(0,1-(angle/range)**2))];
    return {phase,
      prompt:"線性扭擺原週期 6 s。轉動慣量改為原來 "+factor+" 倍，扭轉常數變成 "+twist+" 倍。指針從 "+alpha+"° 靜止釋放。還原 "+a+" s 與 "+b+" s 的角度，標出第二張的運動方向。忽略阻尼，順時針為正。",
      gesture:"左盤記第一張。中央相位輪的左右位置是第二張的角度，上半圈向右、下半圈向左。沿輪緣拖金珠，找出同角度的兩種轉向。",
      hint:"週期和轉動慣量的平方根成正比，和扭轉常數的平方根成反比。算出各張是幾分之幾週期。通過零度時會停下嗎？",
      why:"指針的角度隨時間作餘弦變化。同一角度可能向左也可能向右，單張照片無法判斷方向。若用兩張相隔很短的照片，可以怎樣分辨？",
      axes:[a,b].map(time=>({label:time+" s (°)",choices:seq(13,-60,10),start:time===a?6+alpha/10:6,rail:true})).concat(
        {label:"轉向",choices:[[1,"↻"],[-1,"↺"]]}),
      action:"推進膠卷",
      motion:{ms:3300,mid:a/b,labels:["一起釋放","第一張停格","第二張停格"]},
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
        return [f&&g&&h,"T = "+fmt(T)+" s。"+(!f?"第一張的角度不合，從釋放端開始計算相位。":!g?"第一張吻合。從同一次釋放算第二張的相位。":!h?"兩張角度都對，再看第二張向哪裡轉。":"兩次停格和轉向都吻合。")];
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

  kit.field("gas","修好有零點偏差的壓力表",v=>{
    const [k,b,cap]=[[.4,9,136],[.5,-6,160],[.25,12,90]][v];
    const meter=T=>k*T+b,place=t=>51+t*.75,level=p=>169-p*.675;
    return {
      prompt:"定量理想氣體密封在剛性容器中。錶只多了一個固定偏差，在 240 K、360 K 分別讀到 "+meter(240)+"、"+meter(360)+" kPa。推算 0 K 的外推讀數，再選實際壓力不超過 "+cap+" kPa 的最高溫度檔。",
      gesture:"拖動兩個白點間的藍線，上下平移校準線。讓修正後的外推線通過原點。再推右邊的溫度柱，觀察離金色上限還有多遠。",
      hint:"先用兩點的壓力差除以溫度差，避開固定偏差。實際壓力和絕對溫度成正比。外推線不表示氣體真的能維持到 0 K。",
      why:"零點偏差只移動整條直線，斜率不變。安全上限看實際壓力。如果連溫度計的零點也偏了，還能僅憑兩筆校準讀數辨認是哪一支錶有問題嗎？",
      axes:[{label:"零點 (kPa)",choices:seq(10,-12,3),start:4,rail:true},{label:"T (K)",choices:seq(15,260,10),start:1,rail:true}],
      action:"校準壓力表",
      motion:{ms:3000,labels:["讀兩點","外推零點","扣掉偏差"]},
      aim(x,y,q,g){
        if(g.x>385)return [1,clamp((160-y)/10,14)];
        if(g.x<64)return [0,clamp((159-y)/14,9)];
        // Move every point by the same amount. The drag is magnified
        // so one three-kPa step is still selectable on a small screen.
        return [0,clamp((g.values[0]+12)/3+(y-g.y)/7,9)];
      },
      judge([z,T]){
        const p=k*T;
        return [z===b&&p<=cap&&p+k*10>cap,"ΔP/ΔT = "+k+" kPa/K · P = "+fmt(p)+" kPa。"+(z!==b?"零點未對齊，試著延長兩點的連線。":p>cap?"實際壓力已超出上限。":p+k*10<=cap?"再升一檔仍在上限內。":"已校準，這是容許的最高檔。")];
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

  kit.field("heat-engine-principle","倒轉示功圖",v=>{
    const [target,limit,size]=[[150,160,6],[-160,170,6],[200,160,7]][v];
    const X=x=>47+(x-2)*46,Y=p=>159-(p-100)*1.15;
    const work=(x,p,d)=>(x-2)*(p-100)*d;
    return {
      prompt:"工質沿矩形循環，左下角是 2 L、100 kPa。"+(target>0?"每圈要對外淨做功 ":"每圈需由外界淨輸入 ")+abs(target)+" J。壓力不超過 "+limit+" kPa，體積不超過 "+size+" L。只計準靜態的壓力功。",
      gesture:"拉左邊的圓頭設定壓力，下方滑塊限制體積。沿框內繞一圈決定方向，也可以點右方飛輪倒轉。運轉時看功的讀數在哪一段改變。",
      hint:"沿等壓線，氣體做的功等於壓力乘有正負號的體積變化。想想上下兩條邊哪條向右。1 kPa·L = 1 J。",
      why:"每圈氣體淨功等於封閉區的帶號面積。垂直段沒有體積變化。若把方向完全倒過來，淨功和內能變化各會怎麼改變？",
      axes:[{label:"V (L)",choices:seq(6,3),start:1},{label:"P (kPa)",choices:seq(9,120,10),start:4,rail:true},
        {label:"循環",choices:[[1,"↻"],[-1,"↺"]]}],
      action:"運轉一圈",
      motion:{ms:3400,labels:["左下角出發","到達對角","回到原狀"]},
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
        return [w===target&&p<=limit&&x<=size,"W = "+w+" J。"+(x>size||p>limit?"矩形超過容許範圍。":w===target?"帶號面積符合目標。":w*target<0?"功的方向相反，檢查高壓時是膨脹還是壓縮。":"比較高、低壓兩段的功。")];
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

  kit.field("density-lab","平衡點洩露的空腔",v=>{
    const [voidCell,rho]=[[2,2.5],[7,6],[9,8]][v];
    const xs=i=>2*(i%4)-3,ys=i=>2-2*Math.floor(i/4);
    const pivot=i=>[-xs(i)/11,-ys(i)/11],mass=r=>88*r;
    const [dx,dy]=pivot(voidCell),densities=[2.5,4,6,8];
    const loc=i=>[41+46*(i%4),52+46*Math.floor(i/4)];
    return {
      prompt:"盒中排滿 4 × 3 顆邊長 2 cm 的同質立方體，抽走一顆後封住。總質量 "+mass(rho)+" g。從盒心量，重心約在 ("+fmt(dx)+", "+fmt(dy)+") cm，右、上為正。找出缺塊和實體材料密度。忽略盒重。",
      gesture:"拖青色支點，找出哪個金色空格能讓盒子在那裡平衡。支點偏移放大十倍。也可直接點格子試挖。換右下方的材料，再看哪盤下沉。",
      hint:"密度用剩下的實體體積計算。每格原有相同質量，抽掉一格後，重心往那格的哪一側移？",
      why:"剩下 11 顆的總質量乘重心位移，正好抵銷被抽走那顆原本的質量矩。用整盒的外部體積算出的平均密度，會比材料密度高還是低？",
      axes:[{label:"空腔",choices:seq(12).map(i=>[i,["A","B","C","D"][i%4]+(Math.floor(i/4)+1)]),start:5,rail:true},
        {label:"ρ (g/cm³)",choices:densities,start:1}],
      action:"放上平衡臺",
      motion:{ms:2900,labels:["整盒平衡","取走一格","讀重心偏移"]},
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
        return [i===voidCell&&rho===r,mass(r)+" g · ("+fmt(x)+", "+fmt(y)+") cm。"+(r!==rho?"確認剩下的實體體積。":i!==voidCell?"質量吻合，重心的偏移還不符。":"質量和重心都吻合。")];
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
  kit.field("brownian-diffusion","顯微鏡的流動背景",v=>{
    const [sec,obs]=[[1,[0,-6,2,-4]],[2,[0,4,2,-2]],[1,[7,2,-1,4]]][v];
    const mean=obs.reduce((s,x)=>s+x,0)/4;
    const spread=a=>obs.reduce((s,x)=>s+(x-a)**2,0)/4;
    const rates=[.5,1,1.25,2,2.5,3,4,4.25,5],sigma=b=>sqrt(2*b*sec);
    const pos=x=>240+21*x;
    return {
      prompt:"四粒在 "+sec+" s 內的水平位移為 "+obs.join("、")+" μm。移動十字線扣掉平均漂移，再拉開紫框，使 2Dt 等於剩餘位移的平方平均。求這組樣本的 D。",
      gesture:"水平拖動金色十字線，對準四點的平均。拖動下方紫框，調整擴散尺度。",
      hint:"每一點都先減去同一段位移，再平方取平均。把正負直接相消會漏掉擴散。",
      why:"這是四個樣本的估值，扣掉共同位移後仍有散布。若所有粒子都被水流多推一樣遠，哪個參數會改變？",
      axes:[
        {label:"漂移（μm）",choices:seq(9,-4),start:4,rail:true},
        {label:"估計 D（μm²/s）",choices:rates,start:3,rail:true}
      ],
      action:"扣除漂移",
      motion:{ms:2600,labels:["原始位移","移去流動","比較平方平均"],mid:.6},
      aim(x,y,[a],g){
        if(g.y<137)return [0,clamp((x-240)/21+4,8)];
        return [1,nearest(rates.map(sigma),abs(x-pos(a))/21)];
      },
      judge([a,b]){
        const s=spread(a),r=2*b*sec;
        return [mean===a&&eq(s,r),"Δx̄ = "+fmt(mean-a)+" μm（扣除後），⟨Δx²⟩ = "+fmt(s)+" μm²，2Dt = "+fmt(r)+" μm²。"+(mean!==a?"先讓剩下的位移平均為零。":eq(s,r)?"流動與擴散已分開估量。":"比較紫框半寬的平方和實測值。")];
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

  kit.field("standing-wave","管子有共鳴，麥克風卻聽不見",v=>{
    const [c,low,high,target]=[[336,350,1050,1],[336,420,840,1],[340,170,850,2]][v];
    const length=seq(22,18,2),mic=seq(24,2,2),ends=[[0,"開口"],[1,"封口"]];
    const x=u=>23+5.77*u;
    const mode=(closed,i)=>(1+i*(1+closed))/(1+closed);
    const tone=(l,closed,i)=>c*50*mode(closed,i)/l;
    // All lengths are integer centimetres. An exact whole number of
    // half wavelengths is a node, including when sin(kπ) has roundoff.
    const signal=(l,closed,a,i)=>(a*(1+i*(1+closed)))%(l*(1+closed))===0?0:abs(sin(mode(closed,i)*PI*a/l));
    const peak=target===1?"第二":"第三";
    return {
      prompt:"管口在左，聲速 "+c+" m/s。讓管內基頻為 "+low+" Hz，"+peak+"個共鳴峰為 "+high+" Hz。麥克風要收到基頻聲壓振幅的至少 80%，又完全收不到這個高音。各峰以腹點為 100%。",
      gesture:"左右拖動黃塞改管長，向上提起開口，向下壓入封口。沿管底滑動麥克風，找出聲壓節點。",
      hint:"從峰的頻率比找管端。再看高音的聲壓曲線在哪裡一直是零，那裡的基頻夠強嗎？",
      why:"開口是聲壓節點，封口是聲壓腹點。麥克風在高音的節點時會漏掉這個峰，往旁邊挪一點就能重新測到。",
      axes:[{label:"管長（cm）",choices:length,start:8},{label:"右端",choices:ends,start:v===1?1:0},
        {label:"麥克風位置（cm）",choices:mic,start:5}],
      focus:2,action:"量兩種聲壓",motion:{ms:4300,labels:["基頻聲壓","切換共鳴峰","高音的節點"]},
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
        const place=outside?"麥克風在管外。":fmt(100*b)+"% / "+fmt(100*h)+"%。";
        const clue=!eq(g/f,high/low)?"峰的間距不對，換管端。":!eq(f,low)?"頻率比正確，試調管長。":outside?"":h>1e-8?"高音還在麥克風上振動。":b<.8?"找到了節點，但基頻太弱。":"管內有兩峰，錄音只留下基頻。";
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

  kit.field("reflection-boundary","畫一列能抹去回波的脈衝",v=>{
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
      prompt:"兩條繩的波速都是 20 m/s。A 長 "+la+" m，"+endpoint(fa)+"。B 長 "+lb+" m，"+endpoint(fb)+"。A 依序發出 "+series(a)+"。畫出 B 的三個脈衝，再調發射時差，讓兩路回波相加後全程為零。",
      gesture:"在左下三條刻線上連著畫，或上下拖動每一顆金釘。右下的時間尺控制 B 晚幾毫秒出發。",
      hint:"時間尺補的是來回路程差。先讓發射時標的回程對齊，再想兩路經過各自的端點後，哪一路會上下翻轉？",
      why:"脈衝的先後順序不變。固定端使位移反號，自由端保持原號。兩條繩各有波，消失的是接收器相加後的讀數。",
      axes:[...["B₁","B₂","B₃"].map(label=>({label,choices,start:2})),{label:"B 延遲（ms）",choices:ticks,start:0}],
      focus:1,action:"合併回波",motion:{ms:5800,mid:.58,labels:["依序發波","在端點反射","疊合接收紀錄"]},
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
        if(gap)return [false,"回程時標 B − A 為 "+gap+" ms。"+(gap>0?"B 太晚，還沒對齊。":"B 太早，還沒對齊。")];
        const i=sum.findIndex(n=>n!==0);
        return [i<0,"回程時差為零。Σ = "+series(sum)+(i<0?"。三個脈衝都抵消。":"。先看第 "+(i+1)+" 格，兩個回波的方向和大小如何？")];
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

  kit.field("sound-vacuum","真空艙裡的撞擊定位",v=>{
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
      prompt:"真空中，艙板首波向各方傳 2 m/ms。底邊兩端 A、B 距 12 m，撞擊後 "+target[0]+"、"+target[1]+" ms 收到。找整公尺撞點，誤差各限 0.02 ms。上緣只保留先到的一路，抬起另一個探頭隔振。",
      gesture:"從 A 或 B 往板內拖，像用圓規一樣用那站的到達時間定半徑，撞點吸附到整格。也可直接點格。向上拉 C 或 D，讓較晚到的一路離開艙板。",
      hint:"由 A、B 分別量出到撞點的距離。上方兩探頭誰比較近？若升起探頭，還有傳聲路徑嗎？",
      why:"聲波能沿艙板前進，跨不過完全隔離的真空隙。如果探頭和艙板之間還有螺絲相連，結論會改變嗎？",
      axes:[
        {label:"向右（m）",choices:seq(11,1),rail:true,start:5},
        {label:"向上（m）",choices:seq(5,1),start:4},
        {label:"抬起的探頭",choices:[[0,"都不抬起"],[2,"C"],[3,"D"]],start:0}
      ],
      action:"敲擊艙板",
      motion:{ms:3200,labels:["撞擊點","首波抵達","檢查隔離"]},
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
        return [fits&&ok,d.map((n,i)=>letters[i]+" "+(lift!==0&&lift===i?"—":n.toFixed(2)+" ms")).join(" · ")+"。"+(!fits?"比較兩個底角，找出首波太晚抵達的一側。":ok?"較晚的一路已完全隔離。":"確認上緣較早收到振動的探頭仍在接觸。")];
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

  kit.field("dispersion","把三個光脈衝重新疊齊",v=>{
    const [r,b]=[[1,-8],[-7,2],[-2,-5]][v],laps=seq(7);
    const delta=(a,c)=>[r+2*a-c,b-a+2*c];
    const radius=x=>13+x*6;
    return {
      prompt:"光纖出口，以綠光到達為 0 ns，紅、藍光為 "+r+"、"+b+" ns。每接一環，Ⅰ 讓紅藍相對時間各變 +2、−1 ns，Ⅱ 各變 −1、+2 ns。繞兩捲補償纖，讓三束同時抵達。",
      gesture:"沿時間軸拖紅峰會改第一捲，拖藍峰改第二捲。空心點預告新位置，兩點都會移動。也能從捲盤向外拉。接入後看兩道光怎樣追上綠光。",
      hint:"每種顏色與綠光的時間差要各自歸零。先試繞一環，注意紅、藍兩路如何同時改變。",
      why:"不同色光的群延遲可以累加。兩種光纖的相對延遲不同，才能各自修正兩個時間差。若只剩一種光纖，何時還能疊齊？",
      axes:[{label:"Ⅰ（環）",choices:laps,rail:true},{label:"Ⅱ（環）",choices:laps,rail:true}],
      action:"接入纖環",
      motion:{ms:3000,labels:["原光纖出口","接入第一捲","接入第二捲"]},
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
        return [!u&&!w,"R − G = "+u+" ns · B − G = "+w+" ns。"+(!u&&!w?"三個波包中心抵達同一時刻。":!u||!w?"有一路已對齊，改圈數還要顧及另一路。":"負值先到，正值晚到。")];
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

  kit.field("rgb-color-mixing","一塊遮板，七格彩影",v=>{
    const lights=[-4,0,4],sites=seq(7,-6,2),widths=seq(5,.5),levels=[4,8,12],xs=seq(13,-3,.5);
    const blocked=(s,w,x,d,b)=>abs(s+(w-s)*d/16-x)<b/2;
    const receive=(...q)=>sites.map(w=>lights.map((s,i)=>blocked(s,w,...q)?"":"RGB"[i]).join("")||"–");
    const goal=receive(...[[-1.5,4,2.5],[1,8,4.5],[-.5,12,3.5]][v]);
    const hue={R:"#ff0000",G:"#00ff00",B:"#0000ff",RGB:"#ffffff",GB:"#00ffff",RB:"#ff00ff",RG:"#ffff00","–":"#050810"};
    const X=x=>240+30*x,Y=d=>18+8*d;
    return {
      prompt:"用一片不透光的板重現幕上的七格色帶。每格要和正下方的樣本相同。字母是到達該格的光源，「–」表示全暗。",
      gesture:"拖動板中央的十字改變位置與深度，拉左右金色把手改寬度。觀察哪幾格同時失去一種顏色。",
      hint:"從少了一種光的格子往光源連線。遮板必須跨過那些線，卻不能碰到仍亮的光路。板越靠近光源，同一光源投下的影子越寬。",
      why:"遮板不會產生顏色。三盞燈從不同位置照射，各自的影子落在不同地方，留下的光相加才決定每格的顏色。",
      axes:[{label:"板中心（cm）",choices:xs,start:v===2?7:6},
        {label:"離光源（cm）",choices:levels,start:v?0:1},
        {label:"板寬（cm）",choices:widths,start:v===2?2:1}],
      focus:1,action:"投影比色",motion:{ms:3200,mid:.5,labels:["三盞燈","辨認遮光","疊合色影"]},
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
        if(wrong<0)return [true,"七格都吻合。把板移向白幕，哪一種顏色會先重新出現？"];
        const many=got.filter((s,i)=>s===goal[i]).length;
        return [false,many+" / 7 格相符。第 "+(wrong+1)+" 格收到 "+got[wrong]+"，目標為 "+goal[wrong]+"。從這格沿光線往回找。"];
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
  kit.field("lens-focal-measurement","在凹透鏡後追蹤視差",v=>{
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
      prompt:"凹透鏡焦距 "+f+" cm，左方 "+u+" cm 處物高 "+h+" cm。右眼上下移動時，要使金針尖與正立虛像的頂點始終同方向。金針在一旁直接觀察，距離由透鏡向左量。",
      gesture:"沿底座移動針距，捏住金針尖調高低。換眼位後看左下兩個目鏡。上、下眼位的金點都要落在青色十字上。",
      hint:"虛像與物體同側。用薄透鏡公式求負的像距，再用放大率求像高。只對準一條視線夠嗎？",
      why:"平移眼睛時沒有相對位移，代表兩點深度也相同。若改用凸透鏡，應把物體放在哪裡才會出現正立虛像？",
      axes:[
        {label:"針距（cm）",choices:seq(10,2,2),start:7,rail:true},
        {label:"針高（cm）",choices:seq(7,1),start:5,rail:true}
      ],
      action:"換眼位",
      motion:{ms:3000,labels:["較高眼位","平視","較低眼位"]},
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
        return [eq(dErr,0)&&eq(hErr,0),"v = −"+fmt(depth)+" cm · m = "+fmt(height/h)+"。"+(!eq(dErr,0)?dErr>0?"針還要遠離鏡片。":"針還要靠近鏡片。":eq(hErr,0)?"兩個視角都對準。":hErr>0?"針尖偏高。":"針尖偏低。")];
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

  kit.field("resistors","加熱片的短接夾",v=>{
    const [idle,heat,limit]=[[5,6,3.5],[7.2,10,5.9],[12.8,14,7]][v];
    const ohms=[2,4,6,8],volts=seq(7,6,2);
    const watts=(u,b)=>ohms.map(r=>r===b?0:r*(u/(20-b))**2);
    const sum=(u,b)=>u*u/(20-b);
    const loc=i=>126+i*92;
    return {
      prompt:"四片加熱片串聯，數字是 Ω。選定一個電壓，讓預熱時共 "+idle+" W。快熱時用夾子短接其中一片，總功率至少 "+heat+" W。兩檔每片都不能超過 "+limit+" W。視為定電阻。",
      gesture:"從一個白接點畫到相鄰接點，架起旁路。也能平移金夾。左側接通的電池每節 2 V。切到快熱時，細白線保留各片預熱功率。",
      hint:"第一檔先用全部電阻決定電壓。第二檔剩三片電流相同，哪一片的 I²R 最大？",
      why:"短接使總電阻下降，其餘各片電流增加。快熱檔的總功率夠大，也可能只有一片超出額定。若改成並聯，各片的功率又取決於什麼？",
      axes:[{label:"短接（Ω）",choices:ohms,start:3},{label:"電壓（V）",choices:volts,start:4,rail:true}],
      action:"切換快熱",
      motion:{ms:3200,labels:["預熱電路","落下短接夾","檢查每片"]},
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
        return [eq(p,idle)&&w>=heat&&peak<=limit,"P = "+fmt(p)+" → "+fmt(w)+" W · max = "+fmt(peak)+" W。"+(!eq(p,idle)?"先檢查預熱檔的總電阻。":peak>limit?"有加熱片過載，檢查剩下的最大電阻。":w<heat?"快熱時的總功率仍不足。":"兩檔都落在工作範圍。")];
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
  kit.field("electrostatic-induction","刷出印頭的接地圖案",v=>{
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
      prompt:"印頭從中性出發。在接地的站，印頭的電量（nC）變成站牌電位（V）的相反數。離開前先斷開。找出一組接點，讓印頭最後帶 "+sgn(target)+" nC，地線來回通過的電量合計 "+flow+" nC。",
      gesture:"點一下金屬刀閘切換接地。從斷開處刷過幾站可一起接通，從接通處刷過可一起斷開。不相鄰的站也能接地。",
      hint:"先從末值推算最後接地的站。再回頭看每次印頭電量改變了多少。去程和回程的量都要算。",
      why:"相同的末值可能經歷不同的充放電。最後一次接地決定留下的電量，地線計數器還記下了途中來回移動的電荷。",
      axes:plates.map((a,i)=>({label:"#"+(i+1)+" · "+sgn(a)+" V",choices:[[0,"斷開"],[1,"接地"]]})),
      focus,action:"送出印頭",motion:{ms:5400,labels:["從中性出發","讀取前三站","檢查末值"]},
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
        return [q===target&&total===flow,"Q = "+sgn(q)+" nC · Σ|ΔQ| = "+total+" nC。"+(q!==target?"先檢查最後一次接地的電位。":total===flow?"兩張電量紀錄都復原了。":total>flow?"末值吻合，地線中的電荷移動過多。":"末值吻合，還少了一段電荷移動。")];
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

  kit.field("wire-resistivity","拉絲機的出線輪",v=>{
    const [before,cold,hot]=[[16,25,28],[12,27,32.4],[16,49,52.92]][v];
    const value=(u,temp)=>before*(u/40)**2*(1+.004*(temp-20));
    const wheel=(u,r)=>[174+r*sin(turn((u-60)*6)),96-r*cos(turn((u-60)*6))];
    return {
      prompt:"進線 40 cm/s，穩態拉絲，體積不變。同一段料在 20°C 從 "+before+" Ω 變 "+cold+" Ω。再調溫至 "+hot+" Ω。忽略熱膨脹與加工對電阻率的影響，20°C 每升 1°C 線性增加 0.4%。",
      gesture:"拉開下方兩道白標線。轉輪會跟著調速，圓孔顯示線徑怎麼變化。升降右方紅色溫度柱，再比較加熱前後的電阻。",
      hint:"相同時間通過兩端的體積相等。若出線快一倍，同一段材料的長度和截面積各變成多少？",
      why:"長度隨速比放大，截面積依速比縮小，兩者都提高電阻。若拉伸還會改變電阻率，這個方法還能單獨推回溫度嗎？",
      axes:[
        {label:"出線（cm/s）",choices:seq(9,40,5),start:1,rail:true},
        {label:"調溫（°C）",choices:seq(7,20,10),start:0,rail:true}
      ],
      action:"拉絲調溫",
      motion:{ms:3300,labels:["進線標距","拉長變細","改變溫度"]},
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
        return [eq(a,cold)&&eq(b,hot),fmt(a)+" Ω → "+fmt(b)+" Ω。"+(!eq(a,cold)?"先核對 20°C。計入截面積變化了嗎？":eq(b,hot)?"線徑與溫度效應均吻合。":b>hot?"加工倍率正確，溫度偏高。":"加工倍率正確，溫度偏低。")];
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

  kit.field("lorentz","兩束粒子的選速閘",v=>{
    const [q,u,ref]=[[1,40,-400],[-1,30,-200],[1,20,500]][v];
    const volts=seq(25,-24,2),fields=[-60,-50,-40,-30,-20,20,30,40,50,60];
    const force=(a,b,speed)=>q*(100*a-speed*b);
    const pole=i=>260+22*i;
    return {
      prompt:(q>0?"正":"負")+"粒子向右入閘。板距 1 cm。調下板相對上板的電壓與垂直紙面的磁場，讓 "+u+" km/s 的粒子直行。另一路快 10 km/s，入閘瞬間合力要向"+(ref>0?"上":"下")+"，每庫侖 "+abs(ref)+" N。⊙ 為正，⊗ 為負。",
      gesture:"上下調整左端的電壓，沿右上磁極列調整磁場。扳下雙刀開關，電場和磁場同時反向。比較兩束粒子的合力怎麼變。",
      hint:"先令慢束的兩種力抵消。速度增加只會改變磁力，用快束多出的力反推磁場。記得粒子的電性。",
      why:"直行速率由場強比決定。若同時反轉兩個場，慢束仍直行。快束會往哪邊偏？",
      axes:[
        {label:"下板電位差（V）",choices:volts,start:12,rail:true},
        {label:"磁場（mT）",choices:fields,rail:true,start:5}
      ],
      action:"分束測力",
      motion:{ms:3200,labels:["入閘瞬間","慢束合力","快束合力"]},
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
        return [one===0&&two===ref,"Fᵧ / |q| = "+one+"、"+two+" N/C。"+(one?"向上為正。先讓慢束的電力和磁力平衡。":two===ref?"慢束直行，快束受力正確。":two*ref<0?"直行速率對了，快束方向相反。":"快束受力大小不合，檢查磁場強度。")];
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

  kit.field("compass-field","從三枚羅盤追查埋線",v=>{
    // East x north = up. Project the field onto the horizontal plane
    // before combining it with the northward background.
    const [amps,h0,b0]=[[18,10,-5],[-24,20,15],[15,15,-15]][v];
    const sites=[-15,0,15],X=x=>240+x*4.3,Y=y=>104+2.4*y;
    const read=(b,h,I=amps)=>sites.map(x=>atan2(20*I*h/(h*h+(x-b)**2),30)*180/PI);
    const target=read(b0,h0).map(x=>Number(x.toFixed(1)));
    return {target,
      prompt:"長直線電流向"+(amps>0?"北":"南")+" "+abs(amps)+" A。地磁向北 30 μT。西到東三枚水平羅盤相隔 15 cm，偏東角各為 "+target.join("°、")+"°。在剖面圖找線的位置，每枚誤差限 0.2°。橫向以中央為 0。",
      gesture:"移動金樁猜電線正上方。拉開兩側藍樁，讓它們到金樁的距離等於埋深。通電後比對紅針和白色刻記，觀察藍樁處的東西向磁場。",
      hint:"只取磁場的水平分量。以 cm 計，離導線水平 d、深度 h 時，水平分量大小為 20|I|h/(h² + d²) μT。東偏角的正切等於東向分量除以北向分量。",
      why:"水平羅盤看不到鉛直分量。偏角最大的地方通常最靠近電線正上方。若只用正上方一個讀數，怎麼分辨電流變小和埋得更深？",
      axes:[
        {label:"東向距離（cm）",choices:seq(9,-20,5),rail:true,start:4},
        {label:"埋深（cm）",choices:seq(6,5,5),start:4}
      ],
      action:"巡測埋線",
      motion:{ms:2900,labels:["只看地磁","電流升至一半","比對三個方位"]},
      aim(x,y,q,g){
        const [b,h]=g.values;
        if(hypot(g.x-X(b),g.y-103)<22)return [0,clamp((x-X(-20))/21.5,8)];
        if(g.y>116&&g.y<=188&&abs(abs(g.x-X(b))-4.3*h)<23)
          return [1,clamp(abs(x-X(b))/21.5-1,5)];
        return null;
      },
      judge([b,h]){
        const values=read(b,h),ok=values.every((a,j)=>abs(a-target[j])<=.2);
        return [ok,values.map(x=>x.toFixed(1)+"°").join(" · ")+"。"+(ok?"三個偏角都吻合。":b!==b0?"比較兩側的偏角大小，先決定左右位置。":"橫向已對齊，檢查深度。")];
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

  kit.field("mutual-induction","把馬達的干擾繞掉",v=>{
    const [a,b,signal]=[[2,1,2],[1,2,15],[1,-1,16]][v];
    const turns=seq(6,1),millivolts=(m,n,s)=>[a*m+b*n*s,3*m+n*s];
    const transfer=(m,n)=>turns.filter(k=>m+n-k>=1&&m+n-k<=6).map(k=>[k,m+n-k]);
    return {transfer,
      prompt:"兩組拾取線圈串聯。馬達讓 A、B 每匝各感應 "+a+"、"+b+" mV，探測脈衝每匝各為 3、1 mV。兩訊號分開測。改匝數和 B 接線，讓馬達讀值歸零，脈衝保留 +"+signal+" mV。忽略負載。",
      gesture:"拖線圈尾端加減匝數。兩捲之間的白珠可以把匝數從一捲撥到另一捲，總匝數不變。換接 B 時，留意兩個波形如何相加。",
      hint:"先讓兩組馬達訊號大小相等、方向相反。兩組匝數依同比例放大後，探測脈衝如何改變？",
      why:"反向接線可以抵消相同比例的感應訊號。若馬達和探測脈衝在兩組線圈的每匝電壓比完全相同，還能分開嗎？",
      axes:["A","B"].map(s=>({label:s+" · "+"匝數",choices:turns,start:2})).concat(
        {label:"B 接線",choices:[[1,"原接線"],[-1,"反接"]]}),
      action:"聽取脈衝",
      motion:{ms:3300,labels:["靜止基線","馬達訊號","探測脈衝"]},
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
        return [!u&&w===signal,"Ⅰ = "+u+" mV · Ⅱ = "+w+" mV。"+(u?"先看兩組的干擾電壓能否相消。":w===signal?"干擾被抵消，探測脈衝保留下來。":"干擾已消除，保持匝數比再調整。")];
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

  kit.field("em-spectrum","讓雙星各自現身",v=>{
    const [GHz,sep]=[[60,1.4],[75,1.7],[100,1.1]][v];
    const bands=seq(5,2),diameters=seq(9,2,.5),angle=(w,d)=>1.22*w/d;
    const rim=d=>d*12,knob=j=>35+41*j;
    return {
      prompt:"兩個等強度射電源相隔 "+sep+" mrad，都只發 "+GHz+" GHz。選對毫米波接收器，再以最小可行圓口徑分辨兩星。採雷利判準，c = 3 × 10⁸ m/s。右圖圓周標示第一暗環。",
      gesture:"按下對應波長的接收器，拉動左側鍋面邊緣改變口徑。觀察一顆星的中心是否已在另一顆的暗環上或外側。",
      hint:"頻率決定波長。圓形口徑的第一暗環角半徑是 1.22λ/D。λ 用 mm、D 用 m 時答案正好是 mrad。",
      why:"口徑越大，可分辨的角間距越小。若兩星改以兩倍頻率發射，維持同樣角解析度所需的口徑會怎麼變？",
      axes:[
        {label:"λ（mm）",choices:bands,start:0},{label:"口徑（m）",choices:diameters,start:1,rail:true}
      ],
      action:"接收星訊",
      motion:{ms:3000,labels:["校對頻帶","量第一暗環","疊上第二顆星"]},
      aim(x,y,q,g){
        if(g.x>232)return null;
        if(g.y<50)return [0,clamp((x-35)/41,4)];
        return [1,nearest(diameters.map(rim),hypot(x-117,y-121))];
      },
      judge([w,d]){
        const f=300/w,z=angle(w,d),tight=d===2||angle(w,d-.5)>sep;
        return [f===GHz&&z<=sep&&tight,fmt(f)+" GHz · "+fmt(z)+" mrad。"+(f!==GHz?"目前頻帶收不到雙星。":z>sep?"星心仍落在另一顆的第一暗環內。":tight?"恰好使用最小可行口徑。":"已可分辨，試試縮小口徑。")];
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
  kit.field("spectroscopy","從雙線找到連星的重心",v=>{
    const [short,long]=[[599.2,600.4],[599.6,601.2],[599.4,600.6]][v];
    const mass=[.5,1,1.5,2,3],speeds=seq(10,200,100);
    const center=r=>38+152/(1+r);
    const shifts=(r,u,p=1)=>[-2*u*p/(1+r)/1000,2*r*u*p/(1+r)/1000];
    return {
      prompt:"圓軌道連星的重心靜止。兩星同一條 600 nm 吸收線最遠分開時是 "+short+"、"+long+" nm，A 正靠近。找質量比與相對速率。採低速近似，c = 300000 km/s，容差各 0.01 nm。",
      gesture:"拖動兩星連線上的重心，再調下方速度箭頭。觀測者在圖下方，右圖對照實測和預測的吸收線。",
      hint:"波長改變量除以 600 nm，等於遠離速率除以光速。兩星的動量互相抵消，速度越快的星離重心越遠。",
      why:"譜線分開的距離給出視線方向的相對速率。若連星軌道正對我們、像一個圓盤，還會看見同樣大的分裂嗎？",
      axes:[
        {label:"mᴀ / mʙ",choices:mass,start:2},
        {label:"相對速率（km/s）",choices:speeds,rail:true,start:1}
      ],
      action:"追蹤分裂",
      motion:{ms:3600,labels:["兩線重合","分離中","最大分裂"]},
      aim(x,y,q,g){
        if(g.y<136)return [0,nearest(mass.map(center),x)];
        return [1,clamp((x-42)/17,9)];
      },
      judge([r,u]){
        const [a,b]=shifts(r,u),ok=abs(a+600-short)<=.01&&abs(b+600-long)<=.01;
        return [ok,(600+a).toFixed(3)+"、"+(600+b).toFixed(3)+" nm。"+(ok?"雙線中心都在誤差內。":!eq(b-a,long-short)?"先看兩條線的間距，調相對速率。":"間距對了，調整兩星各分到的速度。")];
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
  kit.field("bohr-hydrogen","讓指定能階的電子通過",v=>{
    const n0=[3,4,2][v],levels=[2,3,4,5],photons=seq(16,.25,.25),gates=seq(9,0,.25);
    const energy=(e,n)=>e-13.6/n**2;
    const enters=(e,u,n)=>energy(e,n)>u;
    const first=photons.find(e=>energy(e,n0)>0);
    const X=e=>70+23*e,Y=u=>173-72*u;
    return {
      prompt:"四束氫原子各在 n = 2～5。用最低可選光子能量使 n ≥ "+n0+" 全部游離，再把反向電壓調到仍讓 n ≥ "+(n0+1)+" 都通過的最高一檔。電子沿場線射向電極，忽略反沖。",
      gesture:"在左側水平調光子能量，在右側拉高反向電壓。看哪些軌道留下電子，哪些電子在途中折返。",
      hint:"游離能為 13.6/n² eV。剩下的是動能。電子要穿過電極，這份動能以 eV 計要大於電壓的伏特數。",
      why:"高能階束縛較弱，同一種光能給它較多剩餘動能。若收集板一開始就有反向電壓，沒有訊號是否一定表示沒有游離？",
      axes:[
        {label:"光子（eV）",choices:photons,start:1,rail:true},
        {label:"反向電壓（V）",choices:gates,start:0,rail:true}
      ],
      action:"照射氫束",
      motion:{ms:3900,labels:["光子入射","游離與減速","抵達或折返"],mid:.44},
      aim(x,y,q,g){
        if(g.x<198)return [0,nearest(photons,(x-70)/23)];
        if(g.x>350)return [1,nearest(gates,(173-y)/72)];
        return null;
      },
      judge([e,u]){
        const ions=levels.filter(n=>energy(e,n)>0),passed=ions.filter(n=>enters(e,u,n));
        const fits=enters(e,u,n0+1),highest=u===2||!enters(e,u+.25,n0+1);
        return [e===first&&fits&&highest,"游離 n = "+(ions.join("/")||"—")+" · "+"通過 n = "+(passed.join("/")||"—")+"。"+(e<first?"尚未釋放指定能階的電子。":e>first?"有更低一檔的光能可以完成游離。":!fits?"反向電壓擋住了要收的電子。":!highest?"還能提高反向電壓。":"兩個門檻都找到了。")];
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

  kit.field("mass-energy","兩個光子的共同質量",v=>{
    const [e,rest,pc]=[[3,5.196,3],[4,4.899,5],[2,2.828,5.292]][v],energies=seq(6,1),angles=seq(13,0,15);
    const measure=(w,d)=>{
      const p=d===180?abs(e-w):hypot(e+w*cos(turn(d)),w*sin(turn(d)));
      return [sqrt(max(0,(e+w)**2-p*p)),p];
    };
    const point=(w,d)=>[116+11*w*cos(turn(d)),132-11*w*sin(turn(d))];
    return {
      prompt:"光子 A 向右，能量 "+e+" eV。設定第二個光子的能量和方向，使兩者整體的 Mc² = "+rest+" eV，總動量大小乘 c 為 "+pc+" eV。兩項誤差各限 0.01 eV。光子之間沒有作用力。",
      gesture:"拉右邊能量尺的金色端點決定 B 的能量，再在左邊半圓轉方向。合成時盯著能量尺，看它轉成哪個直角三角形的斜邊。",
      hint:"單顆光子的 pc 等於能量。先用 E² = (pc)² + (Mc²)² 算出總能量 E，再用兩支動量箭頭的向量和找夾角。",
      why:"每顆光子的靜質量都是零。不同方向的動量會部分抵消，系統的質量卻能大於零。哪一種排列會讓整體質量也變成零？",
      axes:[
        {label:"B（eV）",choices:energies,start:1},
        {label:"夾角（°）",choices:angles,start:2,rail:true}
      ],
      action:"合成四動量",
      motion:{ms:3300,labels:["兩個光子","合成空間動量","求系統質量"]},
      aim(x,y,q,g){
        if(g.x>=243&&g.y>111&&g.y<172)return [0,clamp((x-265)/12.5-e-1,5)];
        if(g.x<=218&&g.y>=28&&g.y<=149&&hypot(g.x-116,g.y-132)>15)
          return [1,clamp(atan2(max(0,132-y),x-116)*12/PI,12)];
        return null;
      },
      judge([w,d]){
        const [m,p]=measure(w,d),ok=abs(m-rest)<=.01&&abs(p-pc)<=.01;
        return [ok,"E = "+(e+w)+" eV · pc = "+fmt(p)+" eV · Mc² = "+fmt(m)+" eV。"+(ok?"能量與動量都吻合。":abs(hypot(rest,pc)-e-w)>.01?"先確認兩光子的總能量。":p>pc?"總動量過大，讓兩束方向分開些。":"向量抵消得太多。")];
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
