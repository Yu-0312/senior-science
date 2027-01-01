/* Transfer stations for oscillations, fluids, thermal physics, waves and light. */
(function(kit){
  "use strict";
  const F=kit.format,pi=Math.PI,rad=a=>a*pi/180;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const pick=(x,n)=>clamp(Math.round(x),0,n-1);
  // Catch the centre of a handle for a precise drop. Outside its core, keep
  // the finger offset so grabbing the edge will not jump a whole tick.
  const travel=(now,down,centre)=>now-down+clamp(down-centre,-3.5,3.5);
  const range=(a,b,d=1)=>Array.from({length:1+Math.round((b-a)/d)},(_,i)=>+(a+d*i).toFixed(6));
  const line=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));

  kit.field("coupled-oscillators","用兩個起步速度排出雙車位置",v=>{
    const [omega,k,left,right]=[[3,1,4,2],[5,1,-2,0],[3,3,1,-3]][v],time=k*pi/2;
    const travel=(u,w,t)=>{
      const same=(u+w)*Math.sin(t)/2,opp=(u-w)*Math.sin(omega*t)/(2*omega);
      return [same+opp,same-opp];
    };
    return {
      prompt:"對稱耦合雙車從平衡點出發。無阻尼，同相、反相角頻率為 1、"+omega+" rad/s。設定初速，讓 "+(k===1?"π/2":"3π/2")+" s 時左、右車位移為 "+left+"、"+right+" cm。向右為正。",
      hint:"位移和只隨同相模態運動，位移差只隨反相模態運動。各模態從零位移出發有 x＝v₀ sin(ωt)/ω，代入對應的初速和或差。",
      why:"給一台車的初速，會同時激發兩種模態。若改在 t＝π s 拍照，還能由那一張照片找回兩車的初速嗎？",
      axes:[{label:"左車初速（cm/s）",choices:range(-8,8),start:10,rail:true},{label:"右車初速（cm/s）",choices:range(-8,8),start:6,rail:true}],
      gesture:"橫拖上方雙箭頭。左組讓兩車初速同加同減，右組一加一減。也可單拖車身。試跑後比對下圖兩條位移曲線的終點。",
      action:"雙車起跑",
      aim(x,y,_,g){
        const [u,w]=g.values;
        if(g.first){
          if(g.y<=51&&Math.abs(g.x-(g.x<240?120:360))<=104)g.mode=g.x<240?1:-1;
          else if(g.y>=52&&g.y<=108){
            const i=+(g.x>=240),dx=g.x-(130+220*i);
            if(Math.abs(dx)<=30||Math.abs(dx-8*travel(u,w,time)[i])<=29)g.car=i;
          }
        }
        if(g.car!=null)return [g.car,pick(g.values[g.car]+(x-g.x)/11+8,17)];
        if(g.mode==null)return null;
        // 差動架的兩端反向聯動。遇到一端的限位時，另一端也必須停下。
        const b=w*g.mode,sign=g.mode===-1&&g.y>27?-1:1;
        const pin=(g.mode===1?120:360)+5*sign*(u+b);
        const grip=Math.abs(g.x-pin)<4.5?pin:g.x;
        const d=clamp(Math.round(sign*(x-grip)/10),-8-Math.min(u,b),8-Math.max(u,b));
        return [[0,u+d+8],[1,w+g.mode*d+8]];
      },
      judge([u,w]){
        const [a,b]=travel(u,w,time),ok=Math.abs(a-left)+Math.abs(b-right)<1e-7;
        return [ok,"位移 "+F(+a.toFixed(4))+"、"+F(+b.toFixed(4))+" cm。"+(ok?"兩車同時到位。":Math.abs(a+b-left-right)>1e-7?"先用兩車初速總和控制位移總和。":"兩車平均位置對了。把一車初速增加，另一車等量減少。")];
      },
      motion:{ms:3900,labels:["兩車由平衡點起跑","看速度和位移變化","拍下雙車位置"]},
      draw({L,A,S,C,R,W,P,blue,gold,mint,bg,dim,ink,steel},[u,w],tested,replay=1){
        const elapsed=tested?time*replay:0;
        const xs=travel(u,w,elapsed).map((d,i)=>130+220*i+8*d);
        for(const [c,n,d] of [[120,(u+w)/2,1],[360,(u-w)/2,-1]]){
          R(c-102,5,204,45,"#162b41",steel,8);
          L(c,10,c,45,dim,1.5,true);
          for(let i=-8;i<=8;i+=2)L(c+10*i,25,c+10*i,29,steel,2);
          for(const [r,s,color] of [[16,n,blue],[38,n*d,gold]]){
            L(c-80,r,c+80,r,steel,2);
            const end=c+10*s;
            A(c,r,end,r,color,3);C(end,r,6,color,ink,1.4);
          }
          if(d===1)L(c+10*n,21,c+10*n,33,mint,3);
          else{L(c+10*n,21,c-10*n,33,mint,2);C(c,27,3,mint,bg);}
        }
        L(20,101,460,101,steel,4);
        for(const x of [24,456])R(x-5,56,10,45,steel);
        S(29,76,xs[0]-20,76,5,5,dim);S(xs[0]+20,76,xs[1]-20,76,11,9,mint);
        S(xs[1]+20,76,451,76,5,5,dim);
        if(tested)L(32,148,448,148,steel,1.5,true);
        [u,w].forEach((speed,i)=>{
          const c=i?gold:blue,x=xs[i],p=130+i*220;
          R(x-20,65,40,22,c);C(x-12,91,6,bg,dim);C(x+12,91,6,bg,dim);
          L(p,56,p,99,c,1.5,true);
          if(!tested){
            A(p,59,p+10*speed,59,c,3);
            for(const dx of [-5,0,5])L(x+dx,71,x+dx,81,bg,2);
          }
          if(tested){
            const v=((u+w)*Math.cos(elapsed)+(i?-1:1)*(u-w)*Math.cos(omega*elapsed))/2;
            A(x,59,x+6*v,59,c,3);
            P(line(104,t=>[32+416*t*replay,148-4.6*travel(u,w,t*elapsed)[i]]),c,2.6);
            C(32+416*replay,148-4.6*travel(u,w,elapsed)[i],4,c,bg);
          }
          else W(p,145,speed+" cm/s",c,17);
        });
        if(tested)L(448,109,448,187,ink,1.5);
        else {
          W(120,114,"(u+w)/2 = "+F((u+w)/2),mint,17);
          W(360,114,"(u−w)/2 = "+F((u-w)/2),mint,17);
          W(130,174,"u",blue,17);W(350,174,"w",gold,17);
        }
      }
    };
  });


  kit.field("buoyancy","配製隨深度改變的浮力袋",v=>{
    const [h,z,m,body,target]=[[10,0,5,3,40],[20,10,7,4,20],[10,30,4,2,-30]][v];
    const volume=(air,d)=>air/(1+d/10),force=(air,b,d)=>10*(body+volume(air,d)-m-b);
    return {
      prompt:"淡水中 "+m+" kg 艙排水 "+body+" L，接等溫軟氣袋與艙內配重。每深 10 m 增 1 atm，g＝10。讓 "+h+" m 時懸浮、"+z+" m 時淨力"+(target<0?"向下":"向上")+Math.abs(target)+" N。",
      hint:"水面是 1 atm，氣袋體積與絕對壓力成反比。淡水每多排開 1 L，浮力多 10 N。兩處的淨力差只跟氣袋的體積差有關。",
      why:"氣袋上升會膨脹，浮力也增加。若讓原本懸浮的艙向上微移後放手，它會回到原深度嗎？換成硬殼容器會怎樣？",
      axes:[{label:"水面氣量（L）",choices:range(3,18),start:4,rail:true},{label:"艙內配重（kg）",choices:range(0,6),rail:true}],
      gesture:"拉左側打氣筒的活塞設定水面氣量。點艙下方的砝碼列，最左空位可卸重。試潛後比較兩處的氣袋和淨力。",
      action:"兩深度試潛",
      aim(x,y){
        if(x<123)return [0,pick((149-y)/8,16)];
        if(y>=144)return [1,pick((x-155)/45,7)];
        return null;
      },
      judge([air,b]){
        const u=force(air,b,h),w=force(air,b,z),ok=Math.abs(u)+Math.abs(w-target)<1e-7;
        return [ok,"向上為正。"+h+" m 時 "+F(u)+" N、"+z+" m 時 "+F(w)+" N。"+(ok?"懸浮與另一深度的淨力都符合。":Math.abs(w-u-target)>1e-7?"淨力變化量不對。配重不會改變兩處的力差。":u>0?"氣量對了。加配重讓第一處懸浮。":"氣量對了。減少配重讓第一處懸浮。")];
      },
      motion:{ms:3200,labels:["都從水面起算","比較氣袋壓縮","讀取兩處淨力"]},
      draw({L,A,C,R,P,W,mint,gold,blue,ink,dim,steel,bg},[air,b],tested,replay=1){
        const y=149-8*(air-3);
        R(42,22,42,132,bg,dim);
        R(45,y,36,154-y,blue+"35","none",0);
        R(32,y-5,62,10,blue);
        for(let j=0;j<16;j++)L(43,149-j*8,50,149-j*8,dim,1);
        W(63,176,air+" L",blue,17);
        [h,z].forEach((goal,i)=>{
          const d=goal*(tested?replay:1);
          const x=209+i*171,r=12*Math.cbrt(volume(air,d)),c=i?gold:mint;
          R(x-68,13,136,121,"#113048",steel,10);
          P([[x-22,87],[x,49],[x+22,87]],dim,2);
          C(x,49,r,c,ink);
          R(x-31,86,62,19,steel,dim);
          for(let j=0;j<b;j++)R(x-26+9*j,91,7,9,gold);
          W(x-(tested?39:0),119,(+d.toFixed(1))+" m",c,17);
          if(tested){
            const net=force(air,b,d);
            W(x+26,119,(+net.toFixed(1))+" N",ink,17);
            L(x+39,60,x+58,60,dim,1.5);A(x+48,60,x+48,60-net/4,c,4);
          }
        });
        for(let j=0;j<=6;j++){
          const x=155+45*j,on=j<=b;
          R(x-17,151,34,32,on&&j?gold:bg,dim);
          W(x,167,j,on&&j?bg:ink,17);
        }
      }
    };
  });


  kit.field("phase-change","用雙相變材料排出保溫時程",v=>{
    const [a,b,total,condition]=[[120,80,270,"高溫平台 90 s"],[100,160,310,"低溫平台 80 s"],[80,120,340,"兩平台等長"]][v];
    const durations=(m,n)=>[m*a/40,m+n,n*b/40],scale=395/(200+2.5*(a+b)),X=t=>62+scale*t;
    return {
      prompt:"兩液同溫，凝固點 60、40°C，潛熱 "+a+"、"+b+" J/g，比熱均 2 J/(g·K)。以 40 W 散熱，從初凝到全凝需 "+total+" s。"+condition+"。調質量。",
      hint:"平台持續時間看各自的凝固潛熱。從 60 降至 40°C 時，一份已凝固、一份仍是液體，兩份都要釋放降溫的熱量。",
      why:"多加一份材料會延長它的凝固平台，也會拖長兩平台之間的降溫時間。若只把散熱功率加倍，平台的溫度和時間會怎麼改變？",
      axes:[{label:"60°C 材料（g）",choices:range(10,100,10),start:1,rail:true},{label:"40°C 材料（g）",choices:range(10,100,10),start:6,rail:true}],
      gesture:"拖金、藍平台的右端調材料質量。左右拖斜段的白菱形，可保持總質量不變、兩管互換配額。冷卻後讀秒。",
      action:"冷卻凝固",
      aim(x,y,_,g){
        if(g.x<41||g.y<28||g.y>159)return null;
        const [m,n]=g.values,[t,u]=durations(m,n),dt=(x-62)/scale;
        if(g.y<72)return [0,pick(dt*4/a-1,10)];
        if(g.y>113)return [1,pick((dt-t-m)/(10+b/4)-1,10)];
        if(Math.abs(g.x-X(t+u/2))>32)return null;
        // A translating ramp exchanges equal masses. The sensible-heat
        // interval retains its width, while the two latent heats change.
        const change=clamp(Math.round((x-g.x)*4/(a*scale)),Math.max(1-m/10,n/10-10),Math.min(10-m/10,n/10-1));
        return [[0,m/10-1+change],[1,n/10-1-change]];
      },
      judge([m,n]){
        const [t,u,w]=durations(m,n),aok=[t===90,w===80,t===w][v],ok=aok&&t+u+w===total;
        return [ok,"高溫、降溫、低溫各 "+[t,u,w].join("、")+" s，合計 "+(t+u+w)+" s。"+(ok?"平台和總時程吻合。":!aok?"先用每克潛熱和功率核對平台時長。":v===2?"兩平台已等長。維持質量比一起增減。":"指定平台正確。改另一管時，記得降溫斜段也會變長。")];
      },
      motion:{ms:3600,labels:["高溫材料開始凝固","追蹤平台與降溫","核對兩段凝固時間"]},
      draw({L,A,C,W,P,blue,gold,steel,bg,mint,ink,dim},[m,n],tested,replay=1){
        const [t,u,w]=durations(m,n),sum=t+u+w,elapsed=sum*replay;
        const times=[Math.min(t,elapsed),clamp(elapsed-t,0,u),clamp(elapsed-t-u,0,w)];
        const h=52,l=132,z=X(t+u/2),c=tested?dim:ink;
        W(105,16,m+" g",gold,18);W(390,16,n+" g",blue,18);
        W(245,16,tested?(+elapsed.toFixed(1))+" s":"t = ? s",ink,18);
        W(30,h,"60°C",gold,17);W(30,l,"40°C",blue,17);
        L(62,33,62,159,dim,1.7);A(62,159,466,159,dim,1.7);
        for(const y of [h,l])L(62,y,457,y,steel,1.5,true);
        L(62,h,X(t),h,tested?steel:gold,5);
        L(X(t),h,X(t+u),l,tested?steel:mint,3);
        L(X(t+u),l,X(sum),l,tested?steel:blue,5);
        if(tested){
          const y=h+(l-h)*times[1]/u;
          L(62,h,X(times[0]),h,gold,5);
          if(elapsed>t)L(X(t),h,X(t+times[1]),y,mint,4);
          if(elapsed>t+u)L(X(t+u),l,X(elapsed),l,blue,5);
          L(X(elapsed),y,X(elapsed),158,dim,1.5,true);
          C(X(elapsed),y,5,ink,bg);
        }
        C(X(t),h,7,"none",gold,3);C(X(sum),l,7,"none",blue,3);
        P([[z-8,92],[z,84],[z+8,92],[z,100]],c,2,bg,true);
        for(const sign of [-1,1])A(z+sign*11,92,z+sign*26,92,c,2);
        times.forEach((s,i)=>W(104+137*i,180,tested?(+s.toFixed(1))+" s":"? s",[gold,mint,blue][i],17));
      }
    };
  });


  kit.field("viscosity-reynolds","替三路層流歧管配管",v=>{
    const [length,speed,ratio]=[[[1,2,4],.05,[4,32,1]],[[2,4,1],.08,[2,1,4]],[[4,2,1],.15,[8,1,2]]][v];
    const flow=ds=>ds.map((d,j)=>{
      // Use the integral coefficient in mm/s so half-step Reynolds readings
      // do not slip below their rounding boundary.
      const u=1000*speed*d*d/length[j];
      return [u*d*d/4000,u*d];
    });
    const valid=r=>r.every(([q,re],j)=>re<2000&&Math.abs(q*ratio[0]-r[0][0]*ratio[j])<1e-8);
    return {
      prompt:"三管同壓差。長 L＝"+length.join("、")+" m，管徑 D 用 mm。層流均速 "+speed+"D²/L m/s，ν＝1 mm²/s。各管 Re＜2000，流量比 "+ratio.join("∶")+"，使總流量最大。",
      hint:"流量取決於流速乘截面積，故正比 D⁴/L。先找符合比例的最小管組，再試著同比放大。雷諾數要用一致的長度單位。",
      why:"同壓差下擴大管徑，層流流量與雷諾數增加的次方不同。若把所有管長都加倍，保持原來壓差和管徑，流量比和雷諾數會怎樣變？",
      axes:length.map((l,j)=>({label:["A","B","C"][j]+"（mm）",choices:[1,2,3,4],start:2})),
      gesture:"把下排量規拖到管口選內徑，可沿管口橫掃多管，也能從單管拉向量規。通液後看各管速度剖面與 Re。",
      action:"三路通液",
      aim(x,y,_,g){
        const pipe=x=>pick((x-80)/160,3),plug=x=>pick((x-60)/120,4);
        if(g.y<134){
          const i=pipe(g.x);
          return [i,y>=134?plug(x):g.values[i]-1];
        }
        const d=plug(g.x),i=pipe(x);
        // A deliberate sweep through the ports stamps several sockets.
        // Sliding above their rims gives a reversible single-port preview.
        if(!g.ports)g.ports=[];
        if(Math.abs(y-64)<25&&Math.abs(x-45-160*i)<30)g.ports[i]=true;
        return g.values.map((v,j)=>[j,(g.ports[j]||y<134&&i===j)?d:v-1]);
      },
      judge(ds){
        const r=flow(ds),laminar=r.every(v=>v[1]<2000);
        const ok=valid(r)&&!range(1,4).some(d=>{
          const sizes=ds.map(n=>n*d/ds[0]);
          return d>ds[0]&&sizes.every(x=>Number.isInteger(x)&&x<=4)&&valid(flow(sizes));
        });
        return [ok,(!laminar?"層流估算 Re＝"+r.map(v=>v[1]).join("、")+"。至少一管超限，不能沿用這組層流流量。":"流量係數 "+r.map(z=>z[0]).join("、")+"（×π mL/s）。"+(ok?"比例正確，這是可用的最大流量。":!valid(r)?"把管徑的四次方除以各自管長，再比較比例。":"比例符合，還有整組放大的空間。"))];
      },
      motion:{ms:2950,labels:["由零壓差起算","比較管內速度分布","核對層流上限"]},
      draw({L,P,R,W,C,blue,gold,mint,ink,dim,steel,bg,red},ds,tested,replay=1){
        const r=flow(ds),peak=Math.max(...ds.map((d,i)=>r[i][0]*4/(d*d)));
        ds.forEach((d,i)=>{
          const x=45+160*i,y=64,h=5*d,c=[blue,mint,gold][i],re=r[i][1]*(tested?replay:1);
          R(x-37,5,145,120,bg,steel,10);
          W(x+35,19,"ABC"[i]+"   "+length[i]+" m",ink,17);
          const tint=tested&&re>=2000?red:c;
          C(x,y,28,steel,dim);C(x,y,h,bg,c,3);
          L(x+29,y-h,x+100,y-h,c,2);L(x+29,y+h,x+100,y+h,c,2);
          const cross=Math.min(4,h*.4);
          L(x-cross,y,x+cross,y,dim,1.3);L(x,y-cross,x,y+cross,dim,1.3);
          // Preserve exact half units at rest. A still-laminar replay
          // reading must not round across the 2000 threshold.
          const rounded=Math.round((re+1e-9)*10)/10,shown=re<2000&&rounded===2000?1999.9:rounded;
          W(x+35,108,tested?"Re "+shown:"Ø "+d+" mm",tint,17);
          if(tested){
            // The same speed scale applies to all profiles. Beyond the
            // laminar limit the extrapolated profile is dashed in red.
            const width=61*replay*r[i][0]*4/(d*d*peak);
            const edge=z=>[x+33+width*(1-z*z),y+h*z];
            if(re<2000)P(line(26,u=>edge(2*u-1)),tint,1.6,tint+"1a",true);
            for(const z of (d>1?[-.65,0,.65]:[0])){
              const [xx,yy]=edge(z);
              L(x+33,yy,xx,yy,tint,1.65,re>=2000);
              if(width>10&&re<2000){
                const tip=Math.min(3,h*.36);
                P([[xx-2*tip,yy-tip],[xx,yy],[xx-2*tip,yy+tip]],tint,1.3);
              }
            }
          }else L(x+34,y,x+97,y,steel,1.5,true);
        });
        for(let d=1;d<=4;d++){
          const x=33+120*(d-1);
          R(x-26,137,106,55,bg,dim,9);C(x,164,22,steel,dim);
          C(x,164,4.5*d,bg,ink,2);
          W(x+51,164,d+" mm",ink,17);
        }
      }
    };
  });


  kit.field("continuity-hydraulic","給雙作用油缸配活塞桿",v=>{
    const [p,q,goal]=[[20,12,"推出力 280 N、縮回用 10 s。"],[25,8,"推出用 24 s、縮回力 275 N。"],[15,20,"推拉力比 4∶3，縮回比推出快 3 s。"]][v];
    const sizes=[[8,11,14,16,20,24],[1,2,3,4,5,7]],scale=11.5;
    const strokes=(a,b)=>[a*p,(a-b)*p,12*a/q,12*(a-b)/q];
    return {
      prompt:"油缸行程 12 cm，進油表壓 "+p+" N/cm²，流率 "+q+" cm³/s，回油表壓為零。忽略損失。調活塞與桿截面積，使"+goal,
      hint:"推出時油壓作用在整個活塞，縮回時要扣掉桿的截面積。每邊用有效面積乘壓力求力，乘行程求進油體積。",
      why:"同一支油缸在相同壓力與流率下，縮回較快、力量較小。若把活塞桿也穿到另一端，兩方向的速度與力量會怎麼變？",
      axes:[{label:"活塞面積（cm²）",choices:sizes[0],start:1},{label:"桿面積（cm²）",choices:sizes[1],start:2}],
      gesture:"上下拉動中央藍色活塞邊緣和右邊金色桿身，改變各自直徑。試動後對照推、拉兩側的力與時間。",
      action:"推拉各一次",
      aim(x,y,_,g){
        const i=g.x<255?0:1,offset=a=>Math.abs(Math.abs(y-100)-scale*Math.sqrt(a));
        return [i,sizes[i].reduce((best,d,j)=>offset(d)<offset(sizes[i][best])?j:best,0)];
      },
      judge([a,b]){
        const [f,r,t,u]=strokes(a,b);
        const one=[f===280,t===24,Math.abs(t-u-3)<1e-8][v],ok=one&&[u===10,r===275,f*3===r*4][v];
        return [ok,"推 "+f+" N、"+F(t)+" s。拉 "+r+" N、"+F(u)+" s。"+(ok?"兩個方向的規格都符合。":!one?v===2?"兩邊用時差只由桿體積和流率決定。":"先調活塞，讓推出規格符合。":v===2?"桿體積已對，用活塞面積調力比。":"推出已符合，只改桿身，檢查縮回側的有效面積。")];
      },
      motion:{ms:3750,labels:["由縮回端供油","檢查活塞行程","比對推拉用時"]},
      draw({L,A,R,C,W,blue,gold,mint,ink,bg,steel,dim},[a,b],tested,replay=1){
        const h=scale*Math.sqrt(a),r=scale*Math.sqrt(b),[f,u,t,w]=strokes(a,b);
        const elapsed=(t+w)*replay,forward=elapsed<t;
        const part=forward?elapsed/t:1-(elapsed-t)/w,dx=tested?90*(part-.5):0;
        R(37,92-h,311,2*h+16,steel,dim,9);
        R(44,100-h,295,2*h,"#154364","none",0);
        if(tested){
          const left=forward?44:203+dx,right=forward?173+dx:339;
          R(left,100-h,right-left,2*h,"#245c66","none",0);
        }
        R(201+dx,100-r,tested?209:239,2*r,gold,bg,3);R(173+dx,100-h,30,2*h,blue,bg,4);
        for(const s of [-1,1]){
          C(188+dx,100+s*h,6,blue,ink);C(393+dx,100+s*r,6,gold,ink);
          const x=s<0?96:288;L(x,100-h,x,74-h,steel,10);
          if((!tested||forward)!==(s<0))A(x,100-h,x,74-h,dim,3);
          else A(x,74-h,x,100-h,blue,3);
        }
        if(tested){
          if(forward)A(85,100,159+dx,100,mint,4);
          else A(309,100-r-(h-r)/2,219+dx,100-r-(h-r)/2,mint,3);
        }
        W(130,179,tested?f+" N · "+F(Math.min(t,elapsed))+" s":"→  A = "+a,blue,17);
        W(354,179,tested?u+" N · "+F(clamp(elapsed-t,0,w))+" s":"←  B = "+b,gold,17);
      }
    };
  });


  kit.field("four-stroke-engine","重排四缸引擎的點火間隔",v=>{
    const [pair,probe,mark,stroke]=[[3,1,210,0],[2,3,210,2],[1,2,30,3]][v],names=["A","B","C","D"];
    const phases=["作功","排氣","進氣","壓縮"],at=d=>Math.floor(((mark-d+720)%720)/180);
    return {
      prompt:"四缸四行程，壓縮終點點火。A 在曲軸 0° 點火，與 "+names[pair]+" 同時到上止點。"+mark+"° 時 "+names[probe]+" 正在"+phases[stroke]+"。安排每缸的點火角，讓各次作功均勻錯開。",
      hint:"曲軸轉 720° 是一輪，四缸應等分。同時到上止點的一對會相隔整整一圈點火。從點火起每 180° 依序作功、排氣、進氣、壓縮。",
      why:"同時到達上止點的兩個活塞可以處在不同行程。若只記一圈的曲柄角，為什麼還無法分清這兩缸誰要點火？",
      axes:[1,2,3].map(i=>({label:names[i]+"（°）",choices:[0,180,360,540],start:i===1?1:0})),
      gesture:"轉動 B、C、D 下方的點火盤。頂端為 0°，順時針每格加 180°。試車後看指定角度時四缸的行程。",
      action:"檢查點火",
      aim(x,y,_,g){
        const i=pick((g.x-62)/118,4);
        if(!i)return null;
        return [i-1,(Math.round(Math.atan2(x-62-i*118,135-y)*2/pi)+4)%4];
      },
      judge(ds){
        const a=[0,...ds],even=new Set(a).size===4,ok=even&&a[pair]===360&&at(a[probe])===stroke;
        return [ok,mark+"° → "+a.map((d,i)=>names[i]+" "+phases[at(d)]).join("、")+"。"+(ok?"每半圈都有一缸開始作功，採樣行程也吻合。":!even?"兩缸同時點火，還有一段沒有作功。":a[pair]!==360?"檢查和 A 同時到上止點的汽缸。":"點火間隔已對。比較另兩缸在採樣時刻距上次點火過了幾度。")];
      },
      motion:{ms:4050,labels:["從 A 缸點火開始","比對四缸行程","回到指定曲軸角"]},
      draw({L,A,C,P,R,W,blue,gold,mint,red,ink,dim,bg,steel},ds,tested,replay=1){
        const angle=tested?((720+mark)*replay)%720:mark;
        [0,...ds].forEach((d,i)=>{
          const step=(angle-d+720)%720,stage=Math.floor(step/180);
          const x=62+i*118,y=39+16*(1-Math.cos(rad(step))),a=rad(d/2),c=i?gold:dim;
          W(x,17,names[i]+(tested?" "+phases[stage]:""),i===probe?mint:ink,18);
          R(x-27,32,54,54,bg,steel);
          if(tested){
            R(x-24,34,48,y-34,[red,steel,blue,gold][stage]+"65","none",0);
            A(x-38,stage%2?78:38,x-38,stage%2?38:78,mint,2.5);
          }
          if(tested&&step<25)C(x,36,4,gold);
          R(x-23,y,46,10,c);L(x,y+10,x,84,dim,5);
          C(x,135,29,bg,steel,6);
          for(let j=0;j<4;j++)C(x+29*Math.sin(j*pi/2),135-29*Math.cos(j*pi/2),3,dim);
          L(x,135,x+29*Math.sin(a),135-29*Math.cos(a),c,5);
          C(x+29*Math.sin(a),135-29*Math.cos(a),6,c,ink);
          if(tested){
            const phase=rad(angle/2);
            C(x+29*Math.sin(phase),135-29*Math.cos(phase),4,mint,bg);
            if(i===0){R(x-22,124,44,22,bg);W(x,135,Math.floor(angle)+"°",mint,17)}
          }
          W(x,183,d+"°",c,17);
        });
      }
    };
  });


  kit.field("sound-intensity","讓三段聲音分到指定能量",v=>{
    const [seconds,ratio,base,goal]=[[[1,4,9],[1,1,1],60,68.87],[[2,3,4],[2,12,1],65,73.24],[[6,2,3],[1,3,2],50,61.17]][v];
    const energy=gs=>gs.map((g,i)=>g*g*seconds[i]);
    const sum=a=>a.reduce((s,n)=>s+n,0);
    return {
      prompt:"三段原聲各 "+base+" dB，依序播 "+seconds.join("、")+" s。調聲壓倍率使能量比 "+ratio.join("∶")+"，整段等效聲級 "+goal+" ± 0.05 dB。",
      hint:"每段能量正比於聲壓倍率平方乘秒數。把三段能量相加再除總秒數，就得到相對原聲的平均強度比 R。聲級增量為 10 log₁₀R。",
      why:"平均聲級要先加總能量，長段與短段的權重不同。若把每段時間都延長一倍，總能量和等效聲級各會改變多少？",
      axes:seconds.map((s,i)=>({label:["A","B","C"][i]+"（×）",choices:range(1,8),start:2,rail:true})),
      gesture:"在三個波形區分別上下拉高或壓低振幅。每段寬度相同，秒數標於上方。試播後看下方色帶的能量比例。",
      action:"合成聲級",
      aim(x,y,_,g){return [pick((g.x-92)/148,3),pick(Math.abs(y-94)/7-1,8)]},
      judge(gs){
        const e=energy(gs),db=base+10*Math.log10(sum(e)/sum(seconds)),shape=e.every((z,i)=>z*ratio[0]===e[0]*ratio[i]);
        const ok=shape&&Math.abs(db-goal)<=.05+1e-9;
        return [ok,e.join("∶")+"、"+db.toFixed(3)+" dB。"+(ok?"能量分配與整段等效聲級都符合。":!shape?"先比較各段秒數乘上倍率的平方。":db<goal?"比例正確，等比例提高三段聲壓。":"比例正確，等比例降低三段聲壓。")];
      },
      motion:{ms:3300,labels:["第一段開始收音","累加聲壓平方","核對三段能量"]},
      draw({L,R,C,W,P,blue,gold,mint,dim,steel,bg,ink},gs,tested,replay=1){
        const e=energy(gs);
        let left=22,time=sum(seconds)*replay;
        gs.forEach((g,i)=>{
          const x=92+i*148,c=[blue,gold,mint][i],h=7*g,w=436*e[i]/sum(e);
          const elapsed=tested?clamp(time,0,seconds[i]):seconds[i],part=elapsed/seconds[i];
          time-=seconds[i];
          W(x,20,["A","B","C"][i]+"  "+(+elapsed.toFixed(2))+" s",c,17);
          R(x-69,33,138,122,bg,steel);
          L(x-65,94,x+65,94,dim,1.2,true);
          P(line(96,t=>[x-65+t*130,94-h*Math.sin(8*pi*t)]),tested?steel:c,2.4);
          if(tested&&part>0){
            P(line(96,t=>[x-65+t*130*part,94-h*Math.sin(8*pi*t*part)]),c,2.4);
            if(part<1)L(x-65+130*part,36,x-65+130*part,152,ink,1.5);
          }
          for(const d of [-1,1]){L(x-60,94+d*h,x+60,94+d*h,c,1.4,true);C(x,94+d*h,5,c,ink)}
          if(tested){R(left,168,w*part,14,c,"none",0);left+=w*part}
        });
      }
    };
  });


  kit.field("seismic-triangulation","在震央下方找到震源時鐘",v=>{
    const [d,e,c,sa,sb,t,u]=[[5,16,5,1,2,5.6,11],[6,15,4,2,1,11,10.25],[8,20,5,1,1,5.4,7]][v];
    const arrival=(h,z)=>[z+sa*Math.hypot(d,h)/c,z+sb*Math.hypot(e,h)/c];
    return {
      prompt:"震央距 A、B 水平 "+d+"、"+e+" km。直線傳播，P、S 波速 "+c+"、"+c/2+" km/s。A 的 "+(sa===1?"P":"S")+" 波在 "+t+" s，B 的 "+(sb===1?"P":"S")+" 波在 "+u+" s 抵達。求深度和發震時刻。",
      hint:"站到震源的斜距要把水平距離和深度平方後相加再開根號。兩站到時相減，未知的發震時刻會消掉，兩條路徑的波速卻未必相同。",
      why:"水平震央已知時，深度和發震時刻仍會同時影響初至時間。若兩站離震央一樣遠且都只記 P 波，能分別確定這兩個未知數嗎？",
      axes:[{label:"震源深度（km）",choices:range(1,20),start:5,rail:true},{label:"發震時刻（s）",choices:range(0,8,.5),start:8,rail:true}],
      gesture:"向下拖動左圖震央下的發震點，向右拖時間軸下緣的時鐘。模擬後，兩個波包起點應分別落在金線上。",
      action:"模擬初至",
      aim(x,y,_,g){return g.x<260?[0,pick((y-43)/6-1,20)]:[1,pick((x-266)/4.8,17)]},
      judge([h,z]){
        const [a,b]=arrival(h,z),ok=Math.abs(a-t)+Math.abs(b-u)<1e-7;
        return [ok,"A "+F(a)+" s、B "+F(b)+" s。"+(ok?"震源深度和發震時刻都吻合。":Math.abs(a-b-t+u)>1e-8?"兩站時間差還不對。移動時鐘只會一起平移。":a>t?"兩波等量遲到，發震時刻要提早。":"兩波等量早到，發震時刻要延後。")];
      },
      motion:{ms:4050,labels:["震源發出波動","追蹤各站的波前","核對兩筆到時"]},
      draw({L,R,C,W,P,blue,gold,ink,dim,steel,mint,bg},[h,z],tested,replay=1){
        const y=43+h*6,times=arrival(h,z),X=s=>266+9.6*s;
        const elapsed=replay*(Math.max(...times)-z+1.5),clock=z+elapsed;
        R(17,43,226,137,"#182e43",steel);
        for(let j=1;j<=6;j++)L(19,43+18*j,241,43+18*j,steel,1.3,true);
        L(112,42,112,172,dim,2,true);
        if(tested){
          for(const mode of new Set([sa,sb])){
            const radius=6*c*elapsed/mode;
            let arc=[];
            const finish=()=>{if(arc.length>1)P(arc,mode===sa?blue:mint,1.5);arc=[]};
            for(let i=0;i<=104;i++){
              const u=112+radius*Math.cos(2*pi*i/104),v=y+radius*Math.sin(2*pi*i/104);
              if(u>=18&&u<=242&&v>=43&&v<=179)arc.push([u,v]);else finish();
            }
            finish();
          }
        }
        [d,e].forEach((p,i)=>{
          const x=112+(i?1:-1)*6*p,c=i?mint:blue,q=50+i*63,s=X(times[i]);
          L(112,y,x,43,tested?steel:c,2.5);
          if(tested){
            const k=Math.min(1,elapsed/(times[i]-z));
            L(112,y,112+k*(x-112),y+k*(43-y),c,2.5);
          }
          C(x,43,6,c,bg);
          W(x,22,(i?"B":"A")+" · "+((i?sb:sa)===1?"P":"S"),c,17);
          L(266,q,458,q,steel,2);L(X(i?u:t),q-22,X(i?u:t),q+22,gold,2,true);
          if(tested){
            const width=Math.min(22,458-s),part=clamp((X(clock)-s)/width,0,1);
            if(part>0)P(line(58,k=>[s+k*part*width,q-18*Math.sin(7*pi*k*part)*(1-k*part)]),c,2.4);
            if(clock>=times[i])C(Math.min(s,458),q,3,c);
            L(X(clock),q-21,X(clock),q+21,dim,1.5);
          }
        });
        C(112,y,8,gold,ink);
        L(266,164,X(8),164,steel,4);C(X(z),164,9,gold,ink);
        W(402,164,(tested?+clock.toFixed(2):z)+" s",ink,17);
      }
    };
  });


  kit.field("noise-barrier","替隔音窗保留通風與採光",v=>{
    const [lo,hi]=[[7,7],[8,8],[9,10]][v];
    const loss=(open,glass)=>{
      const wall=20-open-glass;
      return [[.02,.1],[.08,.01]].map(([g,w])=>-10*Math.log10((open+glass*g+wall*w)/20));
    };
    // Relative to an all-wall façade, a vent adds (.90,.99) and
    // a pane adds (−.08,.07) units of transmitted low/high energy.
    // Use sum and difference to separate the two nearly parallel dB traces.
    const at=(o,g)=>[264+60*(.09*o+.15*g),153-11*(1.89*o-.01*g)];
    const pass=ds=>ds[0]>=lo-1e-9&&ds[1]>=hi-1e-9;
    const feasible=range(0,5).flatMap(o=>range(0,15).map(g=>[o,g])).filter(r=>pass(loss(...r)));
    const [maxO,maxG]=feasible.at(-1);
    return {
      prompt:"20 等面格均勻受聲，能量相加。低、高音透能率為牆 10%、1%，玻璃 2%、8%，開口全透。各至少降 "+lo+"、"+hi+" dB。先求最多開口，再留最多玻璃。",
      hint:"每個音頻分開算三種格的透過能量總和，除以 20 得透過率 T。降幅＝−10 log₁₀T。玻璃替代牆，哪種音頻會受益？",
      why:"不同材料並排時要加總聲能，少數開口就可能限制整體效果。若把玻璃疊在牆前而非並排，透過率應該相加還是相乘？",
      axes:[{label:"上排開口數",choices:range(0,5),start:4},{label:"下三排玻璃數",choices:range(0,15),start:4,rail:true}],
      gesture:"拖右圖白點重排窗面。往上讓低、高音合計漏得更多，往右偏向漏高音。也能點左圖調上排開口或下三排玻璃，點 0 清空該區。",
      action:"分頻試音",
      aim(x,y,_,g){
        const [a,b]=at(...g.values);
        if(g.x>228){
          if(Math.hypot(g.x-a,g.y-b)>29)return null;
          const dx=travel(x,g.x,a),dy=travel(y,g.y,b);
          let best=Infinity,change;
          for(let i=0;i<=5;i++)for(let j=0;j<=15;j++){
            const [u,v]=at(i,j),d=(u-a-dx)**2+(v-b-dy)**2;
            if(d<best){best=d;change=[[0,i],[1,j]];}
          }
          return change;
        }
        const i=g.y<62?0:1;
        if(g.y<10||g.y>191)return null;
        if(g.x<36&&Math.abs(g.y-(i?126:34))>25)return null;
        if(x<36)return [i,0];
        return [i,1+pick((x-54)/38,5)+(i?5*pick((y-87)/40,3):0)];
      },
      judge([o,g]){
        const data=loss(o,g),ok=o===maxO&&g===maxG;
        return [ok,"低音、高音各降 "+data.map(n=>n.toFixed(3)).join("、")+" dB。"+(ok?"開口和採光都已最大。":!pass(data)?data[0]<lo?"低音漏得多。少開一格或把牆換成玻璃。":"高音漏得多。減少玻璃或開口。":o<maxO?"隔音達標，重新分配牆和玻璃，還能增開氣窗。":"開口已最多，還可以多裝玻璃。")];
      },
      motion:{ms:3900,labels:["逐格測量透聲","比較兩頻帶聲能","換算窗面降幅"]},
      draw({L,C,R,W,P,blue,gold,mint,steel,ink,dim,bg},[o,g],tested,replay=1){
        const area=20*replay,through=[0,0];
        for(let i=0;i<4;i++)for(let j=0;j<5;j++){
          const x=54+38*j,y=i?47+40*i:34,air=i===0&&j<o,glass=i&&5*(i-1)+j<g;
          R(x-17,y-16,34,32,air?bg:glass?blue+"46":steel,air?gold:glass?blue:dim);
          if(air)for(const z of [-7,0,7])L(x-13,y+z,x+13,y+z-3,gold,2);
          else if(glass)for(const z of [-5,4])L(x-7+z,y+9,x+7+z,y-9,blue,1.5);
          else{L(x-15,y,x+15,y,bg,2);L(x-7,y-15,x-7,y,bg);L(x+6,y,x+6,y+15,bg)}
          if(tested){
            const fraction=clamp(area-5*i-j,0,1),row=air?[1,1]:glass?[.02,.08]:[.1,.01];
            if(!fraction)R(x-16,y-15,32,30,"rgba(12,24,42,.7)");
            else{
              for(let k=0;k<2;k++){
                through[k]+=row[k]*fraction;
                L(x-14,y+7+5*k,x-14+28*row[k],y+7+5*k,k?mint:gold,3);
              }
              if(fraction<1)L(x-16+32*fraction,y-14,x-16+32*fraction,y+14,ink,2);
            }
          }
        }
        for(const y of [34,126]){C(19,y,14,bg,dim);W(19,y,"0",ink,17)}
        const [a,b]=at(o,g);
        for(let i=0;i<=5;i++){
          L(...at(i,0),...at(i,15),i===o?gold:steel,1.5);
          for(let j=0;j<=15;j++)C(...at(i,j),j%5?1.8:3,j===g?blue:dim);
        }
        L(...at(0,g),...at(5,g),blue,2);
        C(a,b,9,bg,ink,2.5);C(a,b,4,ink);
        W(243,101,"Σ ↑",dim,17);W(344,183,"H − L  →",dim,17);
        [lo,hi].forEach((n,i)=>{
          const d=area>0?-10*Math.log10(through[i]/area):0;
          const c=i?mint:gold;
          W(i?411:283,19,(i?"H ":"L ")+(tested&&area>0?+d.toFixed(2):"?")+" dB",c,17);
          if(tested&&area>0)L(i?370:242,32,i?452:324,32,d>=n-1e-8?mint:dim,2.5);
        });
      }
    };
  });


  kit.field("lens","把前後兩層星點一起拍清楚",v=>{
    const [f,a,b,limit]=[[50,100,200,1.2],[50,100,300,1.25],[40,80,240,1]][v];
    const images=[a,b].map(p=>f*p/(p-f)),X=q=>23+4.28*q;
    const polar=(angle,r)=>[84+r*Math.cos(angle),75+r*Math.sin(angle)];
    const notch=i=>polar(rad(135+i*30),65);
    const blur=(q,d)=>images.map(z=>d*Math.abs(1-q/z));
    // Round the reported diameter only. Compare unrounded circles to the
    // physical limit, even on the nearest half-micrometre boundary.
    const mm=w=>(Math.round(w*1000+1e-8)/1000).toFixed(3);
    const fits=spots=>spots.every(w=>w<=limit+1e-9);
    const maxD=Math.max(...range(1,10).filter(d=>range(50,100).some(q=>fits(blur(q,d)))));
    return {
      prompt:"兩發光點離薄凸透鏡 "+a+"、"+b+" mm，焦距 "+f+" mm。忽略繞射，讓底片上兩個模糊圈直徑都不超過 "+limit+" mm。用最大可行孔徑。",
      hint:"各用薄透鏡公式求清晰像距 q。底片距鏡 s 時，光錐截面的直徑是孔徑乘 |1−s/q|。比較兩個光錐，讓較大的模糊圈盡量小。",
      why:"兩個物距的清晰像面不同。把底片放在兩個清晰像面之間，兩層都能接近清晰。若兩點的物距更接近，可用的最大孔徑會怎麼變？",
      axes:[{label:"底片距鏡（mm）",choices:range(50,100),start:17,rail:true},{label:"孔徑（mm）",choices:range(1,10),start:6,rail:true}],
      gesture:"順時針轉光圈，拖金色底片伸縮蛇腹。點兩窗間的 ＋、− 微調 1 mm，橫拖讀數也能微調。立體圖用上軌調焦。",
      action:"試拍兩層",
      aim(x,y,_,g){
        if(g.y>=145)return [0,pick((x-23)/4.28-50,51)];
        // The focus wheel is a relative vernier. One tap is exactly 1 mm
        // even on a small display, and dragging has six times the travel.
        if(Math.abs(g.x-320)<=42){
          const step=g.y<47?1:g.y>90?-1:0;
          return [0,pick(g.values[0]-50+step+(x-g.x)/26,51)];
        }
        if(g.x>169||Math.hypot(g.x-84,g.y-75)<25)return null;
        const dist=range(0,9).map(j=>{const [u,w]=notch(j);return (u-x)**2+(w-y)**2});
        return [1,dist.indexOf(Math.min(...dist))];
      },
      judge([q,d]){
        const spots=blur(q,d),ok=fits(spots)&&d===maxD;
        return [ok,"兩圈直徑 "+spots.map(mm).join("、")+" mm。"+(ok?"兩圈都在上限內，孔徑已最大。":fits(spots)?"都夠清楚。底片靠近較模糊那層的像面，還能開大光圈。":d>maxD?"此孔徑下找不到兩個光錐都夠窄的位置。":"先向較大模糊圈的清晰像面移動。")];
      },
      motion:{ms:3300,labels:["近點光束前進","記下近點光斑","比較兩層光斑"]},
      draw({L,A,C,R,W,P,blue,gold,mint,ink,bg,steel,dim},[q,d],tested,replay=1){
        // Lens face. The ring turns through 270°, shifting the tangent
        // between neighboring iris blades as the clear diameter changes.
        C(84,75,71,bg,steel,3);
        const r=4.2*d;
        for(let i=0;i<10;i++){
          const u=pi*i/5,twist=Math.acos(r/54),inner=polar(u,r),rim=polar(u+twist,54);
          P([inner,rim,...line(6,t=>polar(u+twist+pi*t/5,54)),...line(6,t=>polar(u+pi*(1-t)/5,r))],dim,.8,i%2?steel:"#2a425b",true);
          L(...polar(rad(135+30*i),59),...polar(rad(135+30*i),69),dim,2);
        }
        C(84,75,r,"#193c58",blue,2);
        R(44,122,80,22,bg);
        W(84,133,"Ø "+d+" mm",blue,17);
        C(...notch(d-1),7,blue,ink);
        // Cross-sections of the actual light cones as they reach the film.
        const x=X(q);
        for(const j of [-1,1]){
          const zig=line(16,u=>[23+(x-23)*u,169+j*(Math.round(u*16)%2?17:24)]);
          P(zig,steel,4.5);
          L(23,169+j*14,x,169+j*14,dim,1.4);
        }
        L(23,169,x,169,steel,1.3,true);
        R(18,145,10,48,blue);
        R(x-4,145,8,48,gold);
        for(const [i,s] of images.entries()){
          const cx=235+170*i,c=i?mint:blue,travel=tested?clamp(2*replay-i,0,1):0;
          C(cx,60,52,steel,c,2);
          C(cx,60,49,bg);
          const radius=d*(1-q*travel/s);
          // Both loupes and the threshold reticle use the same fixed scale.
          // A spot larger than the window is clipped at the circular border.
          const size=29*Math.abs(radius)/limit;
          if(travel>0){
            for(const j of [-1,1])L(23,169+1.2*j*d,X(q*travel),169+j*1.2*radius,c,2);
            C(cx,60,Math.min(48,size),c+"5e",size>48?"none":c,2.4);
            if(size>48)for(const j of [-1,1])A(cx+j*34,60,cx+j*47,60,c,1.7);
            C(cx,60,1.6,c);
          }
          for(let j=0;j<12;j++){
            P(line(4,t=>[cx+29*Math.cos(pi*(j+.53*t)/6),60+29*Math.sin(pi*(j+.53*t)/6)]),gold,2);
          }
          for(const j of [-1,1])L(cx,60+48*j,cx,60+37*j,dim,1.5);
          W(cx,127,(travel===1?mm(Math.abs(radius)):"?")+" mm",c,17);
        }
        R(292,5,56,135,bg,gold,8);
        for(const j of [-1,1]){
          const y=j<0?25:118,c=(j<0?q<100:q>50)?gold:dim;
          R(296,y-16,48,32,steel,"none",5);
          L(311,y,329,y,c,3.2);
          if(j<0)L(320,y-9,320,y+9,c,3.2);
        }
        W(320,59,q,gold,19);W(320,82,"mm",ink,17);
        for(let m=50;m<=100;m+=5)L(X(m),189,X(m),m%10?194:198,dim,1.6);
        C(x,169,7,gold,bg);
      }
    };
  });


  kit.field("diffraction","從暗點找回狹縫方向",v=>{
    const [w,a,b]=[[500,3,4],[500,0,10],[600,4,-3]][v];
    const dirs=[[1,0],[4,3],[3,4],[0,1],[-3,4],[-4,3]];
    const axes=i=>{
      const [x,y]=dirs[i],r=Math.hypot(x,y);
      return [x/r,y/r];
    };
    const dark=(i,d)=>{const [x,y]=axes(i);return [y*w/d,-x*w/d]};
    return {
      prompt:w+" nm 雷射正入射長單縫，屏距 1 m。主軸上第一對暗點在 ±("+a+", "+b+") mm，右、上為正。近軸近似，重建縫的長軸方向與寬度。",
      hint:"光斑展開的方向垂直於縫的長軸。由座標算出第一暗點到中心的距離，這是波長乘屏距再除以縫寬。",
      why:"單縫的短邊決定橫向展開量。若改用波長更長的光，同時旋轉狹縫 90°，第一暗點的位置會怎麼變？",
      axes:[{label:"長軸方向 (x, y)",choices:dirs.map((r,j)=>[j,"("+r.join(", ")+")"]),start:1},{label:"縫寬（μm）",choices:range(40,160,10),start:3,rail:true}],
      gesture:"轉左盤外圈的藍點改長軸，沿中央狹縫的短邊拉開金色葉片。試照後比對第一對暗點和右盤金圈。",
      action:"照射狹縫",
      aim(x,y,[i],g){
        if(g.x>235)return null;
        const dx=x-119,dy=100-y,[u,w]=axes(i);
        if(Math.hypot(g.x-119,100-g.y)<42)return [1,pick((Math.abs(dx*w-dy*u)-6)/2,13)];
        const score=j=>{const [p,q]=axes(j);return Math.abs(dx*p+dy*q)};
        return [0,dirs.reduce((best,_,j)=>score(j)>score(best)?j:best,0)];
      },
      judge([i,d]){
        const [p,q]=dark(i,d),same=Math.abs(a*q-b*p)<1e-8,ok=same&&Math.abs(Math.hypot(p,q)-Math.hypot(a,b))<1e-8;
        return [ok,"±("+F(p)+", "+F(q)+") mm。"+(ok?"暗點對準，展開方向和尺度都吻合。":!same?"先讓縫的長軸垂直於兩暗點的連線。":Math.hypot(p,q)>Math.hypot(a,b)?"暗點離中心太遠，拉寬狹縫。":"暗點離中心太近，縮窄狹縫。")];
      },
      motion:{ms:2850,labels:["從中央亮紋起掃","沿狹縫法線量測","比對首對暗點"]},
      draw({L,P,C,blue,dim,gold,bg,ink,steel,mint},[i,d],tested,replay=1){
        const [u,z]=axes(i),h=6+(d-40)/5;
        const pos=(x,s,t)=>[x+u*s+z*t,100-z*s+u*t];
        C(119,100,81,bg,steel,5);
        for(const j of [-1,1]){
          P([pos(119,-44,j*h),pos(119,44,j*h),pos(119,44,46*j),pos(119,-44,46*j)],dim,1.5,steel,true);
          L(...pos(119,-44,j*h),...pos(119,44,j*h),gold,3);C(...pos(119,0,j*h),5,gold);
          L(...pos(119,j*45,0),...pos(119,j*77,0),blue,3);C(...pos(119,j*77,0),7,blue,ink);
        }
        C(359,100,81,bg,steel,4);
        L(281,100,437,100,steel,1,true);L(359,22,359,178,steel,1,true);
        if(tested){
          const gap=4.8*w/d,scan=76*replay;
          for(let j=-38;j<=38;j++){
            const t=j*2,k=pi*t/gap,alpha=j===0?1:(Math.sin(k)/k)**2;
            if(Math.abs(t)<=scan)L(...pos(359,-4,t),...pos(359,4,t),"rgba(115,236,203,"+alpha+")",2.5);
          }
          for(const s of [-1,1]){
            L(...pos(359,-7,s*scan),...pos(359,7,s*scan),dim,1.8);
            if(scan>=gap)C(...pos(359,0,s*gap),3,ink);
          }
        }
        for(const s of [-1,1])C(359+s*4.8*a,100-s*4.8*b,7,"none",gold,2.5);
      }
    };
  });


  kit.field("optical-instruments","調好顯微鏡的中間像",v=>{
    const [fo,fe,goal]=[[10,25,50],[12,20,75],[8,50,20]][v];
    const focus=j=>[415+47*Math.cos(rad(135+27*j)),97+47*Math.sin(rad(135+27*j))];
    const optics=(extra,l)=>{
      const mag=fo/extra,q=fo*(mag+1);
      return [q,l-q,mag*250/fe];
    };
    return {
      prompt:"複式顯微鏡的物、目鏡焦距為 "+fo+"、"+fe+" mm。兩面平鏡折疊光路，鏡間距沿折線量。明視距離 250 mm，調成平行出射，總角放大率大小為 "+goal+" 倍。",
      hint:"平行出射時，中間像要位於目鏡前焦面，目鏡倍率為 250 除以目鏡焦距。先求物鏡該放大幾倍，再由薄透鏡式找標本與中間像的位置。",
      why:"目鏡像放大鏡一樣觀看物鏡形成的實像。若只換上焦距更短的目鏡，為何還要重新調整鏡筒長度？",
      axes:[{label:"標本超出前焦點（mm）",choices:range(1,6,.5),start:6,rail:true},{label:"沿光路鏡間距（mm）",choices:range(64,120),start:11,rail:true}],
      gesture:"轉藍輪微調標本，左右拖金色雙鏡架讓光路伸縮。架移 1 mm，鏡間距改 2 mm。試看時比對像點和金色虛線。",
      action:"觀察標本",
      aim(x,y,_,g){
        if(g.x>=354){
          const dist=range(0,10).map(j=>{const [u,w]=focus(j);return (x-u)**2+(y-w)**2});
          return [0,dist.indexOf(Math.min(...dist))];
        }
        if(g.x<135)return null;
        if(g.y>=167){
          const bump=g.x<210?-1:g.x>295?1:0;
          return [1,pick(g.values[1]-64+bump+(x-g.x)/14,57)];
        }
        if(g.first)g.nearGrip=g.x>=90+2.2*(g.values[1]-20)+12&&Math.abs(g.y-98)<37;
        return [1,pick((x-90-(g.nearGrip?26:0))/2.2-44,57)];
      },
      judge([e,l]){
        const [q,r,m]=optics(e,l),ok=Math.abs(r-fe)+Math.abs(m-goal)<1e-8;
        return [ok,"物鏡倍率 "+F(fo/e)+"、像距 "+F(q)+" mm。"+(ok?"中間像在目鏡前焦面，總倍率 "+goal+"。":Math.abs(m-goal)>1e-8?"先用藍輪調整標本位置，找出所需物鏡倍率。":r<=0?"目鏡擋在中間像前，伸長鏡筒。":"倍率條件已對，讓中間像和目鏡正好相距一個目鏡焦距。")];
      },
      motion:{ms:3300,labels:["標本發出光線","追蹤物鏡成像","判斷出射方向"]},
      draw({L,C,R,P,W,blue,gold,steel,bg,ink,mint,dim},[e,l],tested,replay=1){
        const [q]=optics(e,l),D=4.4,span=20*D,length=D*l,arm=(length-span)/2;
        const x=90+arm,object=D*(fo+e),ref=D*(l-fe);
        // Unfold the two 45° flats for paraxial propagation. z measures
        // distance along the optical axis, h is the transverse coordinate.
        // Each ray meets the two physical mirrors at a different point.
        const at=(z,h=0)=>z<=arm+h?[90+z,54+h]:z<=arm+span-h?[x+h,54+z-arm]:[90+length-z,142-h];
        R(x+23,47,7,102,steel);R(x+16,76,21,44,gold,bg,6);
        for(const y of [89,98,107])L(x+21,y,x+32,y,bg,2);
        for(const s of [-1,1]){
          const y=s<0?54:142;
          L(x-21,y+21*s,x+21,y-21*s,steel,9);
          L(x-22,y+22*s,x+22,y-22*s,gold,2.6);
          L(11,y,x,y,dim,1.3,true);
          P(line(28,t=>[90+7*Math.cos(2*pi*t),y+37*Math.sin(2*pi*t)]),s<0?blue:gold,2,(s<0?blue:gold)+"20",true);
        }
        L(x,54,x,142,dim,1.4,true);
        for(let k=-24;k<24;k+=6)L(...at(ref,k),...at(ref,k+3),gold,2);
        L(90-D*fo,42,90-D*fo,66,blue,1.7,true);
        L(90-object,57,90-object,83,blue,4);C(90-object,51.9,3.4,blue,ink);
        if(tested){
          const head=-object+(length+79+object)*replay,h=2.1*fo/e;
          for(const y of [-3,0,3]){
            const slope=(h-y)/(D*q),first=(arm+y)/(1-slope),last=(arm+span-y)/(1+slope);
            const height=z=>z<=0?-2.1+(y+2.1)*(z+object)/object:y+z*slope-Math.max(0,z-length)*(y+length*slope)/(D*fe);
            const steps=[-object,0,first,last,length].filter(d=>d<head);
            if(steps.length)P([...steps,head].map(z=>at(z,height(z))),mint,1.8);
          }
          if(q<l&&head>=D*q){
            P(line(24,u=>at(D*q,h*u)),blue,2);
            C(...at(D*q,h),4,mint,bg);
          }
        }
        C(415,97,55,bg,steel,4);C(415,97,37,"none",steel,2);
        for(let j=0;j<=10;j++)C(...focus(j),2.6,dim);
        C(...focus(2*e-2),7,blue,ink);
        W(415,84,"Δu",blue,18);W(415,108,e+" mm",ink,17);
        W(413,18,tested&&replay===1?"δ "+F(+(q-l+fe).toFixed(6))+" mm":"δ ? mm",mint,17);
        W(252,183,l+" mm",gold,18);
        for(const j of [-1,1]){
          const x=252+j*64;
          R(x-18,169,36,28,steel,"none",5);L(x-7,183,x+7,183,gold,2.4);
          if(j>0)L(x,176,x,190,gold,2.4);
        }
      }
    };
  });


  kit.field("photometry-inverse-square","讓油斑在指定照度下消失",v=>{
    const [a,b,ref,L,goal]=[[2,1,100,9,25],[3,4,400,8,9],[3,2,100,10,25]][v];
    const bulbs=[81,100,225,400,625,900,1225],power=ref*(a/b)**2,X=x=>36+x*232/L;
    const span=L;
    const lamp=i=>[338+84*(i%2),27+47*Math.floor(i/2)];
    const levels=(d,j)=>[power/(d*d),j/(L-d)**2];
    return {
      prompt:"油斑兩側等照度時消失。原左燈距紙 "+a+" m，與距紙 "+b+" m 的 "+ref+" cd 標準燈平衡。改讓左、右點燈相隔 "+L+" m，正入射。換右燈、移紙使兩側各 "+goal+" lx。",
      hint:"原平衡時把標準燈的光強除以距離平方。由該照度反推左燈光強，再找左燈給出目標照度的距離。",
      why:"油斑消失只能確認兩側等亮。若拿走照度要求，把兩燈距離同時加倍，油斑是否會重新出現？紙面照度又會改變多少？",
      axes:[{label:"距左燈（m）",choices:range(.5,L-.5,.5),start:3,rail:true},{label:"右燈光強（cd）",choices:bulbs,start:2,rail:true}],
      gesture:"拖綠紙架改距離，點右盤換燈。把亮著的燈泡拖到另一格，紙架會按光強平方根調整右側距離，盡量保留原右照度，取最近半公尺。從左看油斑的亮暗。",
      action:"照亮油斑",
      aim(x,y,_,g){
        const [d,j]=g.values;
        const index=(x,y)=>bulbs.findIndex((_,i)=>{
          const [u,w]=lamp(i);
          return Math.abs(x-u)<=39&&Math.abs(y-w)<=22;
        });
        if(g.first){
          const i=index(g.x,g.y);
          if(i>=0)g.lamp=i;
          else if(g.y>=69&&g.y<=164&&Math.abs(X(d)-g.x)<=30)g.sheet=true;
        }
        if(g.sheet)return [0,pick(2*d-1+travel(x,g.x,X(d))*L/116,2*L-1)];
        if(g.lamp==null)return null;
        if(bulbs[g.lamp]!==j)return [1,g.lamp];
        const k=index(x,y);
        if(k<0)return [[0,2*d-1],[1,g.lamp]];
        const spacing=(L-d)*Math.sqrt(bulbs[k]/j);
        return [[0,pick(2*(L-spacing)-1,2*L-1)],[1,k]];
      },
      judge([d,j]){
        const [l,r]=levels(d,j),ok=Math.abs(l-goal)+Math.abs(r-goal)<1e-7;
        return [ok,"左 "+F(l)+" lx、右 "+F(r)+" lx。"+(ok?"紙面與油斑等亮，兩側照度都正確。":Math.abs(l-r)<1e-7?"油斑消失，但照度還不對。":Math.abs(l-goal)>1e-7?"移動油斑紙先讓左側達標。":"左側已符合，保持位置再換右燈。")];
      },
      motion:{ms:2700,labels:["先點亮左燈","記下單側油斑","補上右燈再比較"]},
      draw({L,C,R,P,W,blue,gold,mint,bg,dim,steel,ink},[d,j],tested,replay=1){
        const x=X(d),[l,r]=levels(d,j),left=clamp(replay*2,0,1),right=clamp(replay*2-1,0,1);
        const t=replay>0?(r*right-l*left)/(r*right+l*left):0;
        L(22,136,281,136,steel,6);
        for(let i=1;i<2*span;i++)L(X(i/2),139,X(i/2),i%2?144:150,dim,1.5);
        for(const a of [36,268]){
          const c=a<100?blue:gold;
          R(a-7,112,14,24,steel);
          const part=a<100?left:right;
          C(a,106,10,tested&&!part?steel:c,ink);
          if(tested&&part){
            for(const k of [-1,1])L(a,106,x,106+k*24,c,part*2);
            W(a<100?65:240,37,F((a<100?l:r)*part)+" lx",c,17);
          }
        }
        R(x-4,75,8,61,mint,bg);C(x,106,6,bg,mint);
        R(x-11,129,22,16,mint,bg);
        W(150,176,d+" m   |   "+(span-d)+" m",ink,18);
        C(152,37,31,steel,bg);C(152,37,26,tested&&!replay?bg:"#8a9bab");
        if(!tested||Math.abs(t)>1e-7)C(152,37,12,tested?"rgba("+(t>0?"255,255,255":"0,0,0")+","+Math.abs(t)+")":steel);
        L(290,14,290,186,steel,1.5);
        bulbs.forEach((p,i)=>{
          const [u,y]=lamp(i),active=p===j,c=active?gold:dim;
          R(u-38,y-20,76,40,active?"#453825":"#182e42",active?gold:steel,9);
          R(u-28,y+4,11,9,steel);
          C(u-22,y-2,8,active?gold:bg,c);
          W(u+11,y,p,c,17);
        });
        W(422,168,"cd",gold,17);
      }
    };
  });


  kit.field("plane-mirror","在雙鏡夾角裡排出兩個像",v=>{
    const [a,b]=[[80,100],[95,145],[120,180]][v];
    const bearings=(s,q)=>[2*s-q,2*s+q];
    return {
      prompt:"俯視兩片直立鏡，以固定鏡為 0°，逆時針為正。轉動第二鏡和夾角內的小球，讓只經第二鏡的像在 "+a+"°，先經固定鏡再經第二鏡的像在 "+b+"°。",
      hint:"以角度 θ 的鏡面為對稱軸，物點和像點分別在軸兩側相等的角距。第一鏡會先把小球的方位角改成負值。",
      why:"兩次鏡射相當於轉過兩倍鏡間夾角。若把鏡射的順序互換，轉過的角度大小和方向各會怎樣改變？",
      axes:[{label:"鏡面夾角（°）",choices:range(40,80,5),start:3,rail:true},{label:"球的方位（°）",choices:range(5,35,5),start:3,rail:true}],
      gesture:"沿外弧拉動藍色鏡柄，沿內弧轉動金球。綠圈和白圈標出兩個目標。成像後虛線連到固定鏡的第一個像。",
      action:"依序成像",
      aim(x,y,_,g){
        if(g.x>335)return null;
        const i=Math.hypot(g.x-181,g.y-119)<81?1:0;
        const angle=Math.atan2(119-y,x-181)*180/pi;
        return [i,pick((angle-(i?5:40))/5,i?7:9)];
      },
      judge([s,q]){
        const [u,w]=bearings(s,q),ok=u===a&&w===b;
        return [ok,"單次 "+u+"°、兩次 "+w+"°。"+(ok?"兩個像各自落在對應方位。":w-u!==b-a?"兩個像的角距由小球相對固定鏡的角度決定。":"兩像間隔正確，讓第二鏡帶著兩像一起轉。")];
      },
      motion:{ms:3000,labels:["以小球為起點","作兩個單次鏡像","再映射固定鏡像"]},
      draw({L,C,P,W,steel,dim,gold,blue,mint,bg,ink},[s,q],tested,replay=1){
        const at=(d,r=62)=>[181+r*Math.cos(rad(d)),119-r*Math.sin(rad(d))];
        P(line(60,t=>at(-38+237*t)),steel,1.8);
        P(line(26,t=>at(34+50*t,99)),steel,4);
        L(181,119,304,119,dim,6);
        L(181,119,...at(s,99),blue,5);C(...at(s,99),9,blue,ink);
        for(let j=0;j<=180;j+=15)L(...at(j,70),...at(j,75),dim,1.5);
        if(tested){
          const [m,n]=bearings(s,q);
          const reflect=(from,to,part,c)=>{
            const [x,y]=at(from),[u,v]=at(to);
            const a=x+(u-x)*part,b=y+(v-y)*part;
            L(x,y,a,b,c,1.5,true);
            if(part>=.5)C((x+u)/2,(y+v)/2,2,c);
            C(a,b,4,c,bg);
          };
          const step=Math.min(2*replay,1);
          reflect(q,-q,step,gold);reflect(q,m,step,mint);
          if(replay>.5){
            if(s+q>90)L(...at(s,-31),181,119,blue,1.5,true);
            reflect(-q,n,2*replay-1,ink);
          }
        }
        C(...at(a),8,"none",mint,2.5);C(...at(b),8,"none",ink,2.5);
        C(...at(q),7,gold,bg);C(181,119,5,dim,bg);
        W(390,52,"θ = "+s+"°",blue,18);W(390,91,"φ = "+q+"°",gold,18);
        W(390,130,"1  →  "+a+"°",mint,17);W(390,162,"2  →  "+b+"°",ink,17);
      }
    };
  });


  kit.field("shm-energy","讓振動台在途中接貨",v=>{
    const [a,goal,period]=[[10,6,1.2],[11,7,1.6],[13,8,3.2]][v],X=x=>225+14*x;
    const capture=(x,m)=>[Math.sqrt(x*x+(a*a-x*x)/(1+m)),.4*(1+m)];
    return {
      prompt:"1 kg 台車沿水平彈簧振動，k＝100 N/m，振幅 "+a+" cm。從中央向右時接住無水平速度的貨物。取 π²＝10，接後振幅要 "+goal+" cm、T²＝"+period+" s²。",
      hint:"接貨後的總質量決定週期。接貨一瞬水平動量守恆，彈性位能不變，動能會變為原來的幾分之幾？",
      why:"接貨不是彈性碰撞，損失的能量來自動能。若讓車在端點接住同樣的貨物，振幅和週期各會怎樣改變？",
      axes:[{label:"接貨點（cm）",choices:range(0,a-1),start:3,rail:true},{label:"貨物（kg）",choices:range(1,8),start:3,rail:true}],
      gesture:"移動軌道右半的懸吊鉤。左上點選貨物層數，每層 1 kg。試車後比較原振幅與接貨後的兩個端點。",
      action:"接貨試車",
      aim(x,y,_,g){return g.x<198&&g.y<111?[1,pick((90-y)/10,8)]:[0,pick((x-225)/14,a)]},
      judge([x,m]){
        const [z,t]=capture(x,m),ok=Math.abs(z-goal)+Math.abs(period-t)<1e-8;
        return [ok,"A = "+F(z)+" cm、T² = "+F(t)+" s²。"+(ok?"振幅和週期都符合。":Math.abs(period-t)>1e-8?"先由總質量決定週期，接貨位置不會改變週期。":z>goal?"剩下的能量太多，改在動能更多處接貨。":"能量損失太多，往原來的端點移。")];
      },
      motion:{ms:3050,mid:0.4,labels:["空車向右出發","比對接貨瞬間","量載貨後的新振幅"]},
      draw({L,A,R,C,P,S,W,blue,gold,mint,dim,bg,steel,ink},[x,m],tested,replay=1){
        const [z]=capture(x,m),caught=tested&&replay>=.4;
        const before=tested?Math.min(replay/.4,1):0,after=Math.max(0,(replay-.4)/.6);
        const angle=Math.asin(x/z);
        const position=caught?z*Math.sin(angle+(pi/2-angle)*after):a*Math.sin(before*Math.asin(x/a));
        const p=X(tested?position:0);
        L(224,25,416,25,dim,5);
        for(let i=0;i<8;i++)R(50,85-i*10,76,8,i<m?gold:bg,steel,3);
        W(162,55,m+" kg",gold,17);
        R(X(x)-12,17,24,16,gold);L(X(x),33,X(x),114,gold,1.6,true);
        R(31,128,412,10,steel);S(34,116,p-20,116,12,6,blue);
        R(p-20,103,40,16,blue);for(const j of [-1,1])C(p+j*12,123,5,bg,dim);
        R((caught?p:X(x))-15,83+(tested?20*before:0)-4*m,30,4*m,gold,bg,2);
        if(tested){
          const speed=10*Math.sqrt(Math.max(0,(caught?z*z:a*a)-position**2)/(caught?1+m:1));
          A(p,56,p+.8*speed,56,caught?mint:blue,3);
        }
        L(X(-a),151,X(a),151,dim,2.5);
        for(const j of [-1,1])C(X(j*a),151,4,dim);
        if(caught){
          L(X(-z),175,X(z),175,mint,3);
          for(const j of [-1,1])C(X(j*z),175,5,mint);
        }
      }
    };
  });


  kit.field("gas-laws","配一瓶指定分壓的混合氣",v=>{
    const [p,t,q,u,V,T,P,a,b]=[[100,300,200,300,4,300,125,3,2],[100,200,100,400,5,300,120,1,1],[300,300,150,300,6,400,200,2,1]][v];
    const bank=(j,i)=>[86+308*j+58*Math.sin(pi*(i-1)/3),94-58*Math.cos(pi*(i-1)/3)];
    // With a fixed cartridge volume, p/T is proportional to the particle count.
    const particles=p*u<q*t?[1,2]:[2,1];
    const partial=(m,n)=>[p*m*T/(t*V),q*n*T/(u*V)];
    return {
      prompt:"理想氣體匣各 1 L。A、B 壓力 "+p+"、"+q+" kPa，溫度 "+t+"、"+u+" K。全量移入 "+V+" L 真空瓶，"+T+" K 時總壓須 "+P+" kPa，分壓比 "+a+"∶"+b+"。",
      hint:"先用總壓和分壓比找出兩種氣體各自要提供的壓力。單匣的 PV/T 在轉移前後相同，轉移後兩氣體都占整瓶體積。",
      why:"相同體積的氣匣不一定含相同分子數。若保持氣體量與瓶體積不變，整瓶升溫時總壓與分壓比會怎麼變？",
      axes:[{label:"A 匣數",choices:range(1,6),start:3},{label:"B 匣數",choices:range(1,6),start:2}],
      gesture:"點轉盤上第幾匣，就裝到第幾匣。把亮圈拖到另一盤想增加的檔位，可等分子數交換整匣。測壓後比對兩色分壓。",
      action:"合瓶測壓",
      aim(x,y,_,g){
        const j=g.x<240?0:1;
        const slot=k=>1+((6+Math.round(3*Math.atan2(x-86-k*308,94-y)/pi))%6);
        if(g.first){
          const [cx,cy]=bank(j,slot(j));
          if(Math.hypot(x-cx,y-cy)>28)return null;
          g.swap=slot(j)===g.values[j];
        }
        if(g.swap==null)return null;
        const k=1-j;
        if(g.swap&&Math.abs(x-86-308*k)<88){
          const from=particles[k],to=particles[j],a=g.values[j],b=g.values[k];
          const count=clamp(Math.round((slot(k)-b)/to),0,Math.min(Math.floor((a-1)/from),Math.floor((6-b)/to)));
          return [[j,a-count*from-1],[k,b+count*to-1]];
        }
        const r=Math.hypot(x-86-j*308,y-94);
        if(r<25||r>98)return [[0,g.values[0]-1],[1,g.values[1]-1]];
        return [[j,slot(j)-1],[k,g.values[k]-1]];
      },
      judge([m,n]){
        const [x,y]=partial(m,n),ok=Math.abs(x+y-P)+Math.abs(x*b-y*a)<1e-7;
        return [ok,"分壓 "+F(x)+"、"+F(y)+" kPa，合計 "+F(x+y)+" kPa。"+(ok?"總壓與組成都符合。":Math.abs(x*b-y*a)>1e-8?"先比較單匣壓力除以溫度的值。":"比例正確，兩邊的匣數要一起等比例改變。")];
      },
      motion:{ms:3300,labels:["真空瓶準備接氣","先讀 A 的分壓","充入 B 再比較"]},
      draw({L,C,R,P:trace,W,blue,gold,dim,ink,bg,steel},[m,n],tested,replay=1){
        const fraction=[Math.min(2*replay,1),Math.max(0,2*replay-1)];
        const [x,y]=partial(m*fraction[0],n*fraction[1]);
        for(const [j,k] of [m,n].entries()){
          const h=86+308*j,c=j?gold:blue;
          C(h,94,80,"#172b40",steel,2);
          L(h+(j?-74:74),84,240,84,c,3);
          C(h,94,28,bg,c,2);W(h,94,(j?"B×":"A×")+k,c,17);
          for(let i=1;i<=6;i++){
            const [u,v]=bank(j,i),used=tested&&i<=k?clamp(fraction[j]*k-i+1,0,1):0;
            C(u,v,19,i<=k?c:bg,i===k?ink:steel,i===k?3:1.5);
            if(used>0){
              C(u,v,17,bg);
              if(used<1)trace(line(24,r=>[u+15*Math.sin(2*pi*r*(1-used)),v-15*Math.cos(2*pi*r*(1-used))]),c,2.8);
            }
            const tint=i<=k&&!used?bg:i<=k?ink:dim;
            W(u,v-2,i,tint,17);
            for(let n=0;n<particles[j];n++)C(u+(2*n+1-particles[j])*4,v+11,2.4,tint);
          }
          if(!tested)for(let i=0;i<k*particles[j];i++)C(190+9*i,165+14*j,3.4,c);
        }
        R(222,23,36,39,steel);R(175,49,130,101,bg,dim,20);
        if(tested){
          const unit=Math.min(...partial(1,1));
          for(let j=0;j<Math.round((x+y)/unit);j++){
            const slot=(j*13)%48;
            const a=187+15*(slot%8)+2*Math.sin(j+9*replay),b=69+14*Math.floor(slot/8)+2*Math.cos(3*j+9*replay);
            C(a,b,4,j<Math.round(x/unit)?blue:gold);
          }
          W(240,176,F(x)+" / "+F(y)+" kPa",ink,17);
        }else W(240,101,"P = ?",dim,19);
      }
    };
  });


  kit.field("heat-transfer","分開熱像裡的自發光與反光",v=>{
    const [a,b,p,q]=[[200,300,160,186],[200,400,42,186],[100,400,500.2,551.2]][v];
    const read=(t,e,w)=>e*(t/100)**4+(1-e)*(w/100)**4;
    return {
      prompt:"不透明灰板維持定溫。均勻黑壁溫度 "+a+"、"+b+" K 時，相機各讀 "+p+"、"+q+"。黑體讀數為 (T/100)⁴，反射率 ρ＝1−ε。還原板溫和放射率 ε。",
      hint:"相機收到 ε 倍板溫的黑體讀數，加上 (1−ε) 倍牆溫的黑體讀數。兩次相減，哪一項會消掉？",
      why:"相機也會收到被測物反射的周圍輻射。若板溫恰好等於牆溫，能從一筆讀數判斷表面是高放射率還是低放射率嗎？",
      // An isothermal reference makes the second exposure invariant to
      // emissivity. It also keeps one detent of a compensator from
      // answering the inverse problem on an untouched instrument.
      axes:[{label:"板溫（K）",choices:range(200,550,25),start:(b-200)/25,rail:true},{label:"放射率 ε",choices:range(.1,1,.1),start:4,rail:true}],
      gesture:"起初板溫等於下排壁溫。拖左溫控或點灰板改放射率。橫拖一排的藍點改反射率，溫控會盡量維持該筆讀數。試拍比較另一排。",
      action:"更換黑壁",
      aim(x,y,_,g){
        const [t,e]=g.values;
        if(g.x>=19&&g.x<=79&&g.y>=10&&g.y<=186)return [0,pick((165-y)/10,15)];
        if(g.x>=92&&g.x<=278&&g.y>=38&&g.y<=157)return [1,pick((x-107)/17,10)];
        const j=+(g.y>=129),w=j?b:a;
        if(Math.hypot(g.x-(304+160*(1-e)),g.y-81-100*j)>23)return null;
        const step=pick(10*e-1-(x-g.x)/16,10),level=read(t,e,w);
        // Keep this camera exposure as close as possible while varying
        // reflectance. The other wall measurement breaks the ambiguity.
        let best=Infinity,temperature=0;
        for(let i=0;i<15;i++){
          const error=Math.abs(read(200+25*i,(1+step)/10,w)-level);
          if(error<best){best=error;temperature=i;}
        }
        return [[0,temperature],[1,step]];
      },
      judge([t,e]){
        const x=read(t,e,a),y=read(t,e,b),ok=Math.abs(x-p)+Math.abs(y-q)<1e-7;
        const gap=y-x,goal=q-p;
        const clue=ok?"兩次反射差和板溫都重建了。":Math.abs(gap-goal)<1e-7?
          x<p?"反射率合適，板自身輻射不足。":"反射率合適，板溫要再低一些。":
          (x-p)*(y-q)<0?"一張偏暗，一張偏亮。只改板溫會讓兩張一起變化。":
          Math.abs(x-p)<Math.abs(y-q)?"上排較接近。拖上排藍點，試著維持這筆讀數，比較下排的反光。":
          "下排較接近。拖下排藍點，試著維持這筆讀數，比較上排的反光。";
        return [ok,"熱像讀數 "+F(x)+"、"+F(y)+"。換壁後增加 "+F(gap)+"，目標增加 "+F(goal)+"。"+clue];
      },
      motion:{ms:3100,labels:["累積第一張熱像","分看自發光與反光","比對換壁後讀數"]},
      draw({L,C,R,P,A,W,blue,gold,red,dim,bg,steel,ink},[t,e],tested,replay=1){
        const y=165-(t-200)*.4;
        for(let i=0;i<15;i++)L(i%5?35:28,165-10*i,43,165-10*i,dim,1.5);
        R(44,23,12,151,steel);R(44,y,12,174-y,red);R(29,y-6,42,12,gold,bg);
        R(94,40,182,116,"#283748",dim);
        for(let i=0;i<10;i++){
          R(100+i*17,47,15,101,i<e*10?"#101b26":dim);
          if(i<e*10)R(103+i*17,55,9,84,"rgba(255,136,122,"+(.13+.6*(t/550)**4)+")");
        }
        W(184,21,t+" K",red,18);
        W(134,176,"ε "+e,ink,18);W(229,176,"ρ "+F(1-e),blue,18);
        // Within each trial the two exposures have a common linear
        // scale. White hairlines stay fixed while the bars accumulate.
        const warm=e*(t/100)**4,scale=164/Math.max(q,read(t,e,b));
        [a,b].forEach((w,i)=>{
          const z=37+i*100,s=read(t,e,w),reflection=(1-e)*(w/100)**4;
          const part=tested?clamp(2*replay-i,0,1):0,x=304+160*(1-e);
          W(330,z-23,w+" K",dim,16);
          W(423,z-23,part===1?"= "+F(s):"—",ink,17);
          R(296,z-8,164,16,bg,steel);
          if(part>0){
            const k=scale*part,goal=296+(i?q:p)*scale;
            R(296,z-8,warm*k,16,red,"none",0);
            if(reflection)R(296+warm*k,z-8,reflection*k,16,blue,"none",0);
            L(goal,z-11,goal,z+11,bg,4);
            L(goal,z-11,goal,z+11,ink,2);
            if(part===1){
              W(333,z+22,F(warm),red,17);
              W(417,z+22,"+"+F(reflection),blue,17);
            }
          }
          L(304,z+44,448,z+44,steel,3);
          L(304,z+44,x,z+44,blue,3);
          for(let j=0;j<10;j++)C(304+16*j,z+44,2,dim);
          C(x,z+44,7,blue,ink,1.5);
        });
      }
    };
  });


  kit.field("calorimetry-mixing","還原量熱杯吸走的熱",v=>{
    const [a,b]=[[50,60],[40,44],[16,14]][v];
    const final=(w,t,m)=>(w*20+t*m)/(w+m);
    return {
      prompt:"兩只相同的空杯都在 20°C。從同一壺分別倒入 100、200 g 水，無散熱，平衡溫度 "+a+"、"+b+"°C。求壺內原水溫和每只杯的水當量。",
      hint:"杯的水當量 w 是與它熱容量相同的水質量。每次平衡溫度相對 20°C 的變化量，是原溫差的 m/(m+w) 倍。先取兩次變化量的比。",
      why:"杯子和水交換熱，少量水的平衡溫度更容易受杯子影響。若每次先把杯子調到和壺內相同溫度，還能測出杯子的水當量嗎？",
      axes:[{label:"杯的水當量（g）",choices:range(25,250,25),start:2,rail:true},{label:"壺內水溫（°C）",choices:range(4,90,2),start:20,rail:true}],
      gesture:"沿任一只杯的杯底拉寬白色配重，兩杯會同步。上下拖壺內溫度計，分裝後讀兩杯溫度。",
      action:"分裝平衡",
      aim(x,y,_,g){
        if(g.x>161&&g.x<319)return [1,pick((159-y)/3-2,44)];
        const cx=g.x<240?92:388;
        return [0,pick((Math.abs(x-cx)-13)/5,10)];
      },
      judge([w,t]){
        const x=final(w,t,100),y=final(w,t,200),ok=Math.abs(x-a)+Math.abs(y-b)<1e-8;
        return [ok,"兩杯 "+F(x)+"、"+F(y)+"°C。"+(ok?"兩種水量都重現原紀錄。":t===20?"杯與水同溫，看不出水當量的影響。":Math.abs((x-20)*(b-20)-(y-20)*(a-20))>1e-8?"先用杯的水當量調整兩次溫度變化量的比。":"水當量合適，調整壺內原水溫。")];
      },
      motion:{ms:3200,labels:["兩個空杯同溫","邊倒邊量平衡溫度","比較兩杯終溫"]},
      draw({L,C,R,W,P,blue,gold,steel,dim,ink,bg,red},[w,t],tested,replay=1){
        const h=159-1.5*t,d=8+w/5;
        R(193,19,94,148,steel,dim,15);
        R(202,29,76,130,bg,dim,11);
        L(240,33,240,151,dim,7);
        L(240,h,240,154,t<20?blue:red,7);R(222,h-6,36,12,gold);
        W(240,181,t+"°C",ink,17);
        [100,200].forEach((m,i)=>{
          const x=i?388:92,mass=tested?m*replay:0,T=final(w,t,mass);
          P([[x-51,59],[x-44,142],[x+44,142],[x+51,59]],dim,4);
          if(tested&&replay>0){
            const y=140-mass*.36,c=T===20?steel:T<20?"#25658b":"#8e483e";
            R(x-41,y,82,mass*.36,c,"none",0);
            L(x-41,y,x+41,y,T===20?ink:T<20?blue:red,2);
            if(replay<1)L(x,51,x,y,T===20?ink:T<20?blue:red,3);
          }
          R(x-d,145,2*d,13,ink);C(x+d,151,6,gold);
          W(x,32,(tested?+mass.toFixed(1):m)+" g",dim,17);W(x,179,tested?F(T)+"°C":"20°C",ink,17);
        });
      }
    };
  });


  kit.field("heat-conduction","從溫度跳階找出接觸熱阻",v=>{
    const [power,a,b]=[[2,90,62],[4,95,73],[3,90,52]][v],metals=[100,125,150,200,250,300,400];
    const profile=(k,r,x,after=x>10)=>100-power*(100*x/k+(after?r:0));
    const X=x=>41+19.8*x,Y=t=>27+1.03*(100-t);
    return {
      prompt:"兩根同材棒各 10 cm、截面 1 cm²。左端 100°C，穩定導熱 "+power+" W。距左端 5、15 cm 處為 "+a+"、"+b+"°C。側面絕熱。找導熱係數和接觸熱阻。",
      hint:"每段棒的熱阻為 L/(kA)，長度和面積都用公尺換算。用第一個測點求棒的溫度斜率，第二點超出直線的溫降來自接觸面。",
      why:"同材質兩段在穩態下斜率相同，但接觸熱阻形成溫度跳階。若把熱流加倍，跳階和棒內的斜率各會怎樣改變？",
      axes:[{label:"導熱係數（W/(m·K)）",choices:metals,start:3,rail:true},{label:"接觸熱阻（K/W）",choices:range(0,8),start:2,rail:true}],
      gesture:"點下排金屬樣條，沿右側刻度上下拉動金色滑塊。量溫後比對左右溫度線與白色測點。黃線顯示接縫溫降。",
      action:"量溫作圖",
      aim(x,y,_,g){return g.y>155?[0,pick((x-54)/62,7)]:[1,pick((y-42)/12,9)]},
      judge([k,r]){
        const p=profile(k,r,5),q=profile(k,r,15),ok=Math.abs(p-a)+Math.abs(q-b)<1e-8;
        return [ok,"兩點溫度 "+F(p)+"、"+F(q)+"°C。"+(ok?"棒內斜率和接觸面溫降均符合。":Math.abs(p-a)>1e-8?"第一點還在接觸面前，先換金屬。":"第一點正確。比較第二點的差距和接觸面溫降。")];
      },
      motion:{ms:3000,labels:["靠近熱端量溫","比較接觸面兩側","量到第二根末端"]},
      draw({L,C,R,W,P,blue,gold,steel,dim,bg,mint,ink},[k,r],tested,replay=1){
        L(41,22,41,148,dim,2);L(41,148,437,148,steel,2);
        for(let j=0;j<=20;j+=5)L(X(j),28,X(j),145,steel,1,true);
        if(tested){
          const y=Y(profile(k,r,10)),z=Y(profile(k,r,10,true));
          const x=20*replay,stop=Math.min(10,x),temp=profile(k,r,x,x>=10);
          L(X(0),Y(100),X(stop),Y(profile(k,r,stop)),blue,3);
          if(x>=10){
            L(X(10),y,X(10),z,gold,4);L(X(10),z,X(x),Y(temp),mint,3);
            C(X(10),y,4,gold,bg);W(242,13,"ΔT "+power*r+" K",gold,17);
          }
          L(X(x),Y(temp),X(x),148,dim,1.5,true);
          C(X(x),Y(temp),5,x<10?blue:mint,bg);
        }
        C(X(5),Y(a),6,"none",ink,2.5);C(X(15),Y(b),6,"none",ink,2.5);
        L(457,42,457,138,steel,5);
        for(let j=0;j<=8;j++)L(448,42+12*j,457,42+12*j,dim,1.5);
        R(445,35+r*12,22,14,gold);W(453,20,r,gold,17);
        metals.forEach((m,i)=>{
          const x=54+62*i;
          R(x-27,158,54,29,m===k?blue:bg,steel);
          W(x,173,m,m===k?bg:ink,17);
        });
      }
    };
  });


  kit.field("superposition","替雙軸光筆還原封閉軌跡",v=>{
    const [height,y,rising]=[[12,3,false],[8,-2,true],[10,0,true]][v];
    const point=(b,d,t)=>[5*Math.cos(t),b*Math.cos(t+rad(d))];
    return {
      prompt:"光筆兩軸同頻。x＝5 cos θ，y＝B cos(θ＋φ)，單位 mm，θ 隨時間增加。軌跡總高 "+height+" mm，最右端 y＝"+y+" mm，經過時向"+(rising?"上":"下")+"。還原 B 和 φ。",
      hint:"總高度等於兩倍縱向振幅。在最右端 θ＝0，先看 φ 的餘弦，接著想角度再增大一點時，餘弦會上升還是下降。",
      why:"同一條橢圓可能往不同方向描出。若把兩軸的相位一起增加 90°，閉合軌跡和光筆起點各會怎樣改變？",
      axes:[{label:"縱振幅（mm）",choices:range(1,8),start:2,rail:true},{label:"相位 φ（°）",choices:range(0,330,30),start:1,rail:true}],
      gesture:"拖左圖波峰，往左移讓相位超前，往上拉增大振幅。上下拉空心的波谷只改變振幅。試畫後從右圖箭頭判斷起筆方向。",
      action:"描一整圈",
      aim(x,y,_,g){
        if(g.x>230||g.y<24||g.y>177)return null;
        if(g.y>100)return [0,pick((y-100)/8.5-1,8)];
        return [[0,pick((100-y)/8.5-1,8)],[1,pick((218-x)/16,13)%12]];
      },
      judge([b,d]){
        const [,h]=point(b,d,0),up=-Math.sin(rad(d)),ok=height===2*b&&Math.abs(y-h)<1e-8&&(rising?up>0:up<0);
        return [ok,"總高 "+2*b+" mm、起筆 y＝"+F(+h.toFixed(4))+" mm。"+(ok?"筆跡與方向吻合。":height!==2*b?"先從左圖波峰和波谷的距離檢查振幅。":Math.abs(y-h)>1e-8?"總高正確。左右平移波峰，觀察右圖起筆位置。":"起筆點對了。找出經過同樣高度、斜率卻相反的另一段波形。")];
      },
      motion:{ms:3600,labels:["同步讀取兩軸起點","追蹤左端位置","比較起點與走向"]},
      draw({L,P,A,C,W,R,blue,gold,mint,bg,ink,dim,steel},[b,d],tested,replay=1){
        const q=rad(d),X=t=>26+192*t,Y=v=>100-8.5*v,at=f=>point(b,d,2*pi*f);
        const crest=218-16*(d/30),trough=218-16*((d/30+6)%12);
        R(17,24,210,152,bg,steel,6);
        for(let j=0;j<=12;j++)L(X(j/12),27,X(j/12),173,steel,j%3?1:1.8);
        for(const j of [-4,0,4])L(20,Y(j),224,Y(j),j?steel:dim,1.5,!j);
        P(line(96,f=>[X(f),Y(at(f)[0])]),blue,4);
        P(line(96,f=>[X(f),Y(at(f)[1])]),gold,2.6);
        C(crest,Y(b),6.6,gold,bg);
        C(trough,Y(-b),6.6,bg,gold,3);
        W(27,13,"x",blue,17);W(218,13,"y",gold,17);
        W(122,13,"B "+b+" mm · φ "+d+"°",ink,17);
        W(31,187,"0°",dim,17);W(210,187,"360°",dim,17);
        A(57,187,172,187,dim,1.7);
        if(tested){
          const xy=at(replay),u=X(replay);
          L(u,25,u,175,mint,1.8);
          for(const i of [0,1])C(u,Y(xy[i]),i?4:5,i?gold:blue,bg);
        }
        L(233,100,451,100,dim,1.5);L(342,15,342,185,dim,1.5);
        for(const i of [-1,1])L(237,100+i*5*height,447,100+i*5*height,steel,2,true);
        const pos=t=>{const [u,z]=point(b,d,t);return [342+10*u,100-10*z]};
        if(tested){
          const theta=2*pi*replay,[xx,yy]=pos(theta);
          L(xx,100,xx,yy,blue,1.6,true);L(342,yy,xx,yy,gold,1.6,true);
          P(line(88,t=>pos(theta*t)),mint,2.6);
          if(theta>.46){
            const dir=Math.sin(q),start=pos(0)[1];
            if(Math.abs(dir)>1e-8)A(421,start-11*Math.sign(dir),421,start+11*Math.sign(dir),gold,3);
          }
          C(...pos(0),5,gold);C(xx,yy,5,mint,bg);
        }
        C(392,100-10*y,8,"none",ink,2.5);
      }
    };
  });


  kit.field("string-wave-speed","用一段弦消掉接縫回波",v=>{
    const [a,b,T,f]=[[1,16,40,125],[9,1,30,100],[4,9,60,250]][v];
    const X=d=>53+6.8*d;
    const read=(m,d)=>{
      const c=Math.sqrt(1000*T/m),angle=4*pi*f*d/(100*c);
      const u=(Math.sqrt(a)-Math.sqrt(m))/(Math.sqrt(a)+Math.sqrt(m));
      const w=(Math.sqrt(m)-Math.sqrt(b))/(Math.sqrt(m)+Math.sqrt(b));
      const p=Math.hypot(u+w*Math.cos(angle),w*Math.sin(angle))/Math.hypot(1+u*w*Math.cos(angle),u*w*Math.sin(angle));
      return [c,angle,p];
    };
    return {
      prompt:"兩端長弦線密度 "+a+"、"+b+" g/m，共同張力 "+T+" N。中間接一段等張力弦，讓從左入射的 "+f+" Hz 穩態橫波無反射。選最短可行接段。",
      hint:"四分之一波匹配需要中段線密度為兩側的幾何平均。先由 v＝√(張力/線密度) 算中段波速，再讓來回路程等於奇數個半波長。",
      why:"兩道接縫的反射強度要匹配，回程還要多走半個週期才能相消。若頻率加倍，中段不變，回到左側的反射還會抵銷嗎？",
      axes:[{label:"中段線密度（g/m）",choices:range(1,9),start:1,rail:true},{label:"接段長度（cm）",choices:range(5,45),start:10,rail:true}],
      gesture:"從下方弦輪抽出弦，拖到上方刻尺決定接段終點。點弦輪只換材質，拉金色接縫只改長度。量回波時看指針繞了多少圈。",
      action:"量測回波",
      aim(x,y,_,g){
        if(g.first){
          const j=pick((g.x-47)/48,9);
          if(g.y>=130&&g.y<=194&&Math.abs(g.x-47-48*j)<=22)g.spool=j;
          if(g.y>=42&&g.y<=118&&Math.abs(g.x-X(g.values[1]))<=30)g.splice=true;
        }
        if(g.splice)return [1,pick(g.values[1]-5+(x-g.x)/6.8,41)];
        if(g.spool==null)return null;
        return y<=117?[[0,g.spool],[1,pick((x-X(5))/6.8,41)]]:[[0,g.spool],[1,g.values[1]-5]];
      },
      judge([m,d]){
        const [c,q,p]=read(m,d),zero=p<1e-8,ok=zero&&q<2*pi;
        return [ok,"中段 "+F(c)+" m/s，反射 "+(100*p*p).toFixed(3)+"%。"+(ok?"最短接段消除了反射。":zero?"反射已消失，還有更短的等效長度。":m*m!==a*b?"先匹配線密度。左段比中段應等於中段比右段。":"線密度已合適。比較接段長和弦上的四分之一波長。")];
      },
      motion:{ms:3150,labels:["以左接點為基準","累計至右接點","核算穩態回波"]},
      draw({L,C,R,P,A,W,blue,gold,mint,dim,bg,steel,ink},[m,d],tested,replay=1){
        const x=X(d),[c,q,p]=read(m,d);
        L(9,78,X(0),78,blue,3.7*Math.sqrt(a));
        L(X(0),78,x,78,mint,3.7*Math.sqrt(m));
        L(x,78,369,78,blue,3.7*Math.sqrt(b));
        C(X(0),78,8,dim,bg);R(x-7,61,14,34,gold,bg);
        A(8,44,42,44,blue,3);
        L(X(0),56,X(45),56,dim,1.5);
        for(let n=0;n<=45;n++)L(X(n),56,X(n),n%5?53:48,n%5?steel:dim,1.3);
        P([[x-5,47],[x,55],[x+5,47]],gold,1,gold,true);
        if(!tested){
          W(222,25,d+" cm",gold,17);
          P([[47+48*(m-1),135],[47+48*(m-1),114],[X(0),114],[X(0),89]],mint,1.7);
          C(X(0),114,4,mint,bg);
        }
        C(421,76,34,bg,steel);
        if(tested){
          const pos=X(0)+(x-X(0))*(1-Math.abs(2*replay-1));
          const h=replay<.5?66:90,angle=q*replay;
          L(X(0),66,Math.min(1,replay*2)*(x-X(0))+X(0),66,mint,2);
          if(replay>=.5){L(x,66,x,90,mint,2);L(x,90,pos,90,mint,2)}
          C(pos,h,5,ink,bg);
          A(421,76,421+30*Math.cos(angle),76-30*Math.sin(angle),mint,3);
          A(421,76,452,76,blue,2);
          R(28,108,317,11,bg,steel);
          if(replay===1&&p>.001)R(28,108,317*p*p,11,gold);
          W(222,30,F(c)+" m/s",ink,17);
          if(replay===1)W(335,30,(100*p*p).toFixed(3)+"%",gold,17);
        }
        for(let i=1;i<=9;i++){
          const h=47+(i-1)*48;
          C(h,148,17,i===m?"#174a47":"#1b3247",i===m?mint:dim,2);
          C(h,148,6+2*Math.sqrt(i),"none",mint,1.35*Math.sqrt(i));
          C(h,148,3,dim,bg);W(h,181,i,i===m?mint:ink,17);
        }
      }
    };
  });


  kit.field("double-slit","調整條紋的明暗反差",v=>{
    const [bright,dark]=[[19,7],[9,1],[20,20]][v],angles=[0,30,45,60,75,90];
    const levels=(g,d)=>[4+g*g+4*g*Math.cos(rad(d)),4+g*g-4*g*Math.cos(rad(d))];
    return {
      prompt:"相干雙縫單開 A 時強度 4，單開 B 時強度是振幅的平方。調 B 振幅與兩偏振方向夾角，使條紋最亮 "+bright+"、最暗 "+dark+"。忽略繞射包絡。",
      hint:"最亮和最暗的平均值是兩縫強度之和。干涉項振幅為兩縫振幅乘積的兩倍，再乘偏振夾角的餘弦。",
      why:"互相垂直的偏振分量不會產生明暗干涉。若兩縫偏振互相垂直，在屏幕前放一片斜 45° 的偏振片，條紋會怎樣改變？",
      axes:[{label:"B 振幅",choices:range(1,6),start:1},{label:"偏振夾角（°）",choices:angles,start:2}],
      gesture:"拖左下方 B 波形的高度。轉中間偏振箭頭，右上為 0° 到 90°。試照後看整列條紋與強度曲線。",
      action:"記錄反差",
      aim(x,y,_,g){
        if(g.x<160)return g.y<97?null:[0,pick(Math.abs(y-143)/7-1,6)];
        if(g.x>290)return null;
        const a=clamp(Math.atan2(105-y,x-218)*180/pi,0,90);
        return [1,angles.reduce((j,d,i)=>Math.abs(d-a)<Math.abs(angles[j]-a)?i:j,0)];
      },
      judge([g,d]){
        const [a,b]=levels(g,d),ok=Math.abs(a-bright)+Math.abs(b-dark)<1e-7;
        return [ok,"最亮 "+F(a)+"、最暗 "+F(+b.toFixed(4))+"。"+(ok?"背景亮度和反差都吻合。":Math.abs(a+b-bright-dark)>1e-8?"先用 B 振幅調整亮暗平均值。":a-b>bright-dark?"平均值對了，增大偏振夾角會削弱反差。":"平均值對了，兩束光還能多一些共同的偏振分量。")];
      },
      motion:{ms:3200,labels:["從同相處量起","沿屏追蹤光強","比較極大與極小"]},
      draw({L,C,R,A,P,W,blue,gold,mint,bg,steel,dim,ink},[g,d],tested,replay=1){
        for(const [i,r] of [2,g].entries()){
          const y=55+i*88,c=i?gold:blue;
          W(28,y,i?"B":"A",c,17);
          P(line(48,t=>[48+104*t,y-7*r*Math.sin(4*pi*t+(i&&tested?8*pi*replay:0))]),c,2.4);
          if(i&&!tested)C(113,y-7*g,6,c,ink);
        }
        C(218,105,48,bg,steel,4);
        L(175,105,261,105,blue,3);
        const x=44*Math.cos(rad(d)),y=44*Math.sin(rad(d));
        A(218-x,105+y,218+x,105-y,gold,3);C(218+x,105-y,5,gold);
        W(218,177,d+"°",gold,17);
        R(300,19,151,164,bg,steel);
        if(tested){
          const value=t=>4+g*g+4*g*Math.cos(rad(d))*Math.cos(8*pi*t);
          for(let j=0;j<80*replay;j++)R(307,25+1.89*j,48,1.98,"rgba(115,236,203,"+Math.sqrt(value((j+.5)/80)/64)+")","none",0);
          P(line(128,t=>[369+value(t*replay)*1.15,25+151*t*replay]),mint,2.3);
          const h=25+151*replay;
          L(304,h,446,h,dim,1.5,true);C(369+value(replay)*1.15,h,4,mint,bg);
        }
      }
    };
  });


  kit.field("shadow-pinhole","把本影與半影分開調準",v=>{
    const [inner,outer]=[[3,9],[4,16],[8,16]][v],X=b=>174+6.5*b;
    const size=(d,b)=>[4+(4-d)*b/20,4+(4+d)*b/20];
    return {
      prompt:"圓面光源前 20 cm 處有直徑 4 cm 的不透明圓片，三面平行同軸。改光源直徑和圓片到屏的距離，使本影直徑 "+inner+" cm，含半影的外徑 "+outer+" cm。",
      hint:"光源上下緣分別沿圓片同側與對側邊緣射向屏幕。把這兩組直線延長，用相似三角形比較兩種影徑的和與差。",
      why:"本影可隨屏距擴大、維持或縮小，取決於光源和圓片誰較大。若把光源縮到一點，兩種影徑有何關係？",
      axes:[{label:"光源直徑（cm）",choices:range(2,10,2),start:3},{label:"圓片到屏（cm）",choices:range(5,40),start:10,rail:true}],
      gesture:"拖屏旁白環，讓遮片到屏幕的距離跟著影界中線移動。上下拉金色光源，檢查兩界如何一近一遠。也可以左右移屏。",
      action:"劃影界",
      aim(x,y,_,g){
        const [d,b]=g.values;
        if(g.x<102&&Math.abs(g.y-100)<=44)return [0,pick(Math.abs(y-100)/5-1,5)];
        // Mean of the two edge rays = projection of the source centre.
        // This remains a ray construction even beyond the umbra's tip.
        const side=g.y<100?-1:1;
        if(Math.hypot(g.x-X(b)-18,g.y-100-side*(10+.5*b))<15){
          return [1,pick(b-5+side*(y-g.y)/5,36)];
        }
        if(g.x<153||g.y<12||g.y>191)return null;
        return [1,pick((x-174)/6.5-5,36)];
      },
      judge([d,b]){
        const [u,w]=size(d,b),ok=Math.abs(u-inner)+Math.abs(w-outer)<1e-8;
        return [ok,"本影 "+F(Math.max(0,u))+" cm、外徑 "+F(w)+" cm。"+(ok?"兩道影界都準確。":u<=0?"本影已收束，縮小光源或移近屏幕。":Math.abs(u+w-inner-outer)>1e-8?"先調屏距，兩影徑的平均值不受光源大小影響。":"屏距已對。改變光源大小，讓半影寬度吻合。")];
      },
      motion:{ms:2900,labels:["沿光源兩緣取線","核對遮片邊界","對照本影與半影"]},
      draw({L,R,P,W,C,blue,gold,dim,ink,bg,mint,steel},[d,b],tested,replay=1){
        const x=X(b),[u,w]=size(d,b);
        L(28,100,455,100,steel,1.6,true);
        R(x-6,13,12,174,ink);R(39,100-2.5*d,10,5*d,gold);
        for(const j of [-1,1]){
          C(44,100+2.5*d*j,5,gold,bg);
          if(tested){
            const sign=2.5*j,first=Math.min(2*replay,1),last=Math.max(0,2*replay-1);
            for(const s of [-1,1]){
              const c=s>0?blue:gold,start=100+sign*d,edge=100+sign*4*s;
              L(44,start,44+130*first,start+first*(edge-start),c,2);
              if(last>0){
                const tip=100+sign*(s>0?u:-w);
                L(174,edge,174+last*(x-174),edge+last*(tip-edge),c,2);
              }
            }
          }
        }
        if(tested&&replay===1){
          R(x-6,100-2.5*w,12,5*w,dim,"none",0);
          if(u>0)R(x-6,100-2.5*u,12,5*u,bg,"none",0);
        }
        for(const s of [-1,1]){
          const mid=100+s*(10+.5*b);
          L(44,100,174,100+10*s,dim,1.25,true);
          L(174,100+10*s,x,mid,dim,1.25,true);
          L(x+5,mid,x+18,mid,ink,1.6);
          C(x+18,mid,5.5,bg,ink,1.8);
          if(tested&&replay===1){
            for(const n of [u,w])C(x,100+s*2.5*n,3.5,n===u?blue:gold,bg);
          }
        }
        R(169,90,10,20,steel,ink);
        W(106,41,d+" cm",gold,17);W(108,165,20+" cm",dim,17);
        W(174,165,b+" cm",ink,17);
      }
    };
  });


  kit.field("lens-combination","用偏心鏡組移動光軸",v=>{
    const [a,b]=[[2,2],[1,3],[-1.5,-3.5]][v],Y=y=>100-y*3.6;
    const path=(c,d)=>[0,c/2,1.5*c-d,2.5*c-2*d];
    return {
      prompt:"水平細光束從高 0 通過焦距 +20、−10 cm 的兩鏡，鏡距 10 cm。上下移鏡心，讓光在第二鏡後 10、20 cm 高度為 "+a+"、"+b+" mm。向上為正。",
      hint:"近軸時，出射斜率等於入射斜率減掉（光線高度−鏡心高度）除以焦距。先由兩個目標往回找光線在第二鏡的高度。",
      why:"偏移鏡心會改變光束方向。兩片鏡心若同時移動相同距離，出射光的斜率和整條光路的位置會各自怎麼改變？",
      axes:[{label:"凸透鏡中心（mm）",choices:range(-5,5),start:5,rail:true},{label:"凹透鏡中心（mm）",choices:range(-5,5),start:6,rail:true}],
      gesture:"抓住左邊偏心輪的圓點轉動，藍輪調凸透鏡、金輪調凹透鏡。上下拖白色連桿可同升同降。試照看兩個白圈的光高，縱向已放大。",
      action:"追蹤光軸",
      aim(x,y,_,g){
        const [c,d]=g.values;
        if(g.first){
          const i=+(g.y>=100),cy=i?148:52;
          if(Math.abs(g.x-124)<=20&&Math.abs(g.y-(100-4.5*(c+d)))<=24)g.joint=true;
          else if(g.x>=29&&g.x<=105&&Math.abs(Math.hypot(x-55,cy-y)-42)<=18){
            g.cam=i;g.phase=Math.asin(g.values[i]/5);g.last=Math.atan2(cy-y,x-55);
            // A grip close to the pin follows the pointer angle directly.
            // Elsewhere on the rim use relative rotation without a jump.
            g.pin=Math.abs(g.last-g.phase)<.14;
          }
        }
        if(g.joint){
          const dz=clamp(Math.round((g.y-y)/9),-5-Math.min(c,d),5-Math.max(c,d));
          return [[0,c+5+dz],[1,d+5+dz]];
        }
        if(g.cam==null)return null;
        const dy=(g.cam?148:52)-y,dx=x-55,a=Math.atan2(dy,dx);
        if(g.pin){
          if(Math.hypot(x-g.x,y-g.y)<4)return [g.cam,g.values[g.cam]+5];
          g.last=g.phase;g.pin=false;
        }
        if(Math.hypot(dx,dy)<9)g.last=null;
        else{
          if(g.last!=null){
            const delta=Math.atan2(Math.sin(a-g.last),Math.cos(a-g.last));
            if(Math.abs(delta)<.92*pi)g.phase=clamp(g.phase+delta,-pi/2,pi/2);
          }
          g.last=a;
        }
        return [g.cam,pick(5+5*Math.sin(g.phase),11)];
      },
      judge([c,d]){
        const [,h,u,w]=path(c,d),ok=Math.abs(u-a)+Math.abs(w-b)<1e-8;
        return [ok,"兩道光高 "+u+"、"+w+" mm。"+(ok?"光束位置與斜率都吻合。":Math.abs(h-2*a+b)>1e-7?"把兩白圈連線向左延伸，先調凸透鏡使光到達第二鏡所需高度。":"入射到第二鏡的高度對了，只調凹透鏡改變方向。")];
      },
      motion:{ms:2900,mid:0.42295081967213116,labels:["水平光束入射","第二鏡再次折射","核對兩處光高"]},
      draw({L,C,R,P,W,blue,gold,mint,dim,steel,ink,bg},[c,d],tested,replay=1){
        const [z,m,u,w]=path(c,d),at=x=>178+x*88;
        L(121,100,459,100,dim,1.5,true);
        // 凸輪偏心量的鉛直投影決定升降量，刻度並非等角分布。
        for(let i=0;i<2;i++){
          const h=i?d:c,cy=i?148:52,color=i?gold:blue;
          const tip=(n,r=42)=>[55+r*Math.sqrt(1-(n/5)**2),cy-r*n/5];
          C(55,cy,47,"#142a43",steel,2);
          L(55,cy-42,55,cy+42,dim,1.5,true);
          for(let n=-5;n<=5;n++)L(...tip(n,35),...tip(n,45),n?dim:ink,1.7);
          L(55,cy,...tip(h),color,4);
          C(55,cy,5,dim,bg);C(...tip(h),7,color,ink);
          L(14,cy,31,cy,color,3);
          if(!i)L(22,cy-8,22,cy+8,color,3);
        }
        const joint=100-4.5*(c+d);
        L(124,22,266,22,steel,3);L(124,22,124,161,steel,3);
        L(178,22,178,36,steel,3);L(266,22,266,36,steel,3);
        R(114,joint-12,20,24,ink,bg);
        for(const i of [-1,0,1])L(119,joint+i*4,129,joint+i*4,steel,1.8);
        [c,d].forEach((h,i)=>{
          const x=at(i),y=Y(h),color=i?gold:blue;
          L(x,36,x,163,steel,5);
          const side=(t,s)=>[x+s*(i?5+t*t*8:13-11*t*t),y+t*37];
          P([...line(16,t=>side(2*t-1,-1)),...line(16,t=>side(1-2*t,1))],color,2,color+"25",true);
          C(x,y,5,color);W(x,176,h+" mm",color,17);
        });
        const front=tested?137+305*replay:178;
        L(137,100,Math.min(front,178),100,mint,3);
        for(const [i,t] of [a,b].entries()){
          const x=at(i+2);L(x,16,x,184,steel,2);C(x,Y(t),8,"none",ink,2.4);
        }
        if(tested){
          const ys=[z,m,u,w];
          for(let i=1;i<=3;i++){
            if(front<at(i-1))break;
            const h=ys[i-1],part=clamp((front-at(i-1))/88,0,1);
            L(at(i-1),Y(h),Math.min(at(i),front),Y(h+part*(ys[i]-h)),mint,2.8);
            if(part===1)C(at(i),Y(ys[i]),4,mint,bg);
          }
        }
      }
    };
  });

})(window.ProbeLab);
