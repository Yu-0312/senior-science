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


  kit.field("relative-motion","車頂的最短雨棚",v=>{
    const [wind,lo,hi]=[[1,-2,5],[-3,-1,5],[4,-4,3]][v];
    // In the moving frame, trace each drop backwards from the detector.
    const hit=u=>(u-wind)/2,X=x=>240+44*x;
    // Each grip sights along a line through the detector. Two distances from
    // the pivot keep both grips reachable even if the bearings coincide.
    const sight=(z,i)=>[240+44*z*(i?.55:1),i?88.6:49];
    return {
      prompt:"雨相對地面向下 4 m/s、向右分量 "+wind+" m/s。試驗車每趟以 "+lo+" 至 "+hi+" m/s 間任一速度等速行駛，向右為正。車上感測點正上方 2 m 有橫軌。裝最短的雨棚，讓每趟都擋住雨。",
      hint:"從車上看，雨的水平速度要減去車速。從感測點沿雨線反推半秒，找出雨通過頂軌的位置。兩種極端車速都要考慮。",
      why:"最短雨棚的長度由車速範圍決定。風再往右加快一些，雨棚要加長還是整片移動？",
      axes:["左緣（m）","右緣（m）"].map((label,i)=>({label,choices:range(19,-4.5,.5),rail:true,start:i?12:5})),
      gesture:"從車頂金點沿兩條斜線反推雨路。抓綠色外環或金色內環轉向，看延長線在頂軌扣住哪一格。",action:"淋雨",
      aim(x,y,values,g){
        const q=g?.values||values,[u,w]=from(g,x,y);
        const handles=q.map(sight),dist=handles.map(([a,b])=>hypot(u-a,w-b));
        const axis=dist[0]<=dist[1]?0:1;
        if(dist[axis]>27)return null;
        const [a,b]=handles[axis],rise=max(17,137-(b+y-w));
        return [axis,tick(9+4*(a+x-u-240)/rise,18)];
      },
      judge([a,b]){
        if(b<=a)return [false,"把兩個棚扣分開，左緣要在右緣左方。"];
        const ok=a===hit(lo)&&b===hit(hi),dry=a<=hit(lo)&&b>=hit(hi);
        if(ok)return [true,"兩種極速下，雨線在頂軌的交點為 "+hit(lo)+"、"+hit(hi)+" m。"+"兩端剛好封住。"];
        return [false,"左右兩端的遮蔽餘量依序為 "+(hit(lo)-a)+"、"+(b-hit(hi))+" m。"+(dry?"能擋雨，但有一段用不到。":"負值表示漏雨。"+"沿漏雨的那條線找棚扣要移動的方向。")];
      },
      motion:{ms:3250,labels:["從感測點回推","車速取下限","車速取上限"]},
      draw({L,R,C,P,A,W,ink,dim,steel,bg,mint,blue,gold,red},[a,b],tested,phase=1){
        R(137,137,206,28,steel,dim,5);for(const x of [174,307])C(x,171,11,bg,ink,3);
        C(240,137,7,gold,ink,2);L(240,49,240,128,dim,1.5,"4 4");
        L(25,49,455,49,dim,4);
        for(const i of range(19,-4.5,.5))C(X(i),49,2,bg);
        if(a<b){
          R(X(a),41,X(b)-X(a),15,blue,ink,3);
          for(let i=0;i<2*(b-a);i++)L(X(a+.5*i)+3,54,X(a+.5*i)+11,43,ink,1.5);
        }
        for(const [i,z]of [a,b].entries()){
          const color=i?gold:mint,[u,w]=sight(z,i);
          L(240,137,X(z),49,color,2.7,i?"5 3":"");
          C(X(z),49,5,color,bg,1.5);
          C(u,w,9,bg,color,3);C(u,w,2.5,color);
          W(102+276*i,21,z+" m",color,19);
        }
        W(240,21,"0",dim,19);
        if(tested)for(const [i,u] of [lo,hi].entries()){
          // Both extremes traced upstream in the car's frame, never through a roof.
          const f=min(1,2*phase-i);
          if(f<=0)continue;
          const x=hit(u),c=a<b&&a<=x&&b>=x?mint:red;
          L(240,137,X(x*f),137-88*f,c,2,"5 4");
          C(X(x*f),137-88*f,5,c,bg,1.5);
          if(f===1)C(X(x),49,9,"none",c,2);
        }
        W(240,154,lo+" 至 "+hi+" m/s",ink,19);
      }
    };
  });

  kit.field("incline","回程測速相機",v=>{
    const [u,mu,s]=[[4,.25,.4],[6,.5,.6],[8,.25,.8]][v];
    const stop=u*u/(2*(6+8*mu)),back=8*s>=6?0:sqrt(2*stop*(6-8*mu));
    const mark=d=>[37+44*d,169-33*d];
    // A lossless guide turns the returning speed into a 0.10 s exposure
    // on a horizontal, frictionless measuring track.
    const exposure=w=>446-30*w;
    return {
      prompt:"滑塊沿斜面以 "+u+" m/s 上衝。sinθ＝0.6，cosθ＝0.8，μₖ＝"+mu+"，μₛ＝"+s+"，g＝10 m/s²。標出最高點沿坡距離，預測回到坡腳速率，容許 0.09 m/s。若不回來設 0。",
      hint:"上坡時重力分力與摩擦力同向。停住後先檢查靜摩擦能否讓它停住。若再下滑，摩擦力方向和上坡時相反。",
      why:"即使上坡的加速度相同，停住後是否返回仍取決於靜摩擦。只測上坡距離能知道最大靜摩擦力嗎？",
      axes:[{label:"沿坡（m）",choices:range(20,.2,.2),rail:true,start:6},{label:"回程（m/s）",choices:range(31,0,.2),rail:true,start:10}],
      gesture:"沿坡插旗，拉開右側兩次曝光的位置。滑塊若回來，等速通過水平測速段，兩張相隔 0.10 s。若停在坡上就設零。",action:"上坡",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y);
        const along=((a-37)*.8+(169-b)*.6)/11;
        if(along>=-1&&along<=22&&abs((a-37)*.6+(b-169)*.8)<26)return [0,tick(((x-37)*.8+(169-y)*.6)/11-1,19)];
        if(a>=250&&a<=463&&b>=61&&b<=122)return [1,tick((446-x)/6,30)];
        return null;
      },
      judge([d,w]){
        const ok=close(d,stop)&&abs(w-back)<=.09+1e-8;
        return [ok,"上行減速 "+fmt(6+8*mu)+" m/s²，最大靜摩擦力除以質量為 "+fmt(8*s)+" m/s²。"+(ok?back?"已拍到回程。":"滑塊能停在坡上。":!close(d,stop)?"先用上行減速度找最高點。":"用靜摩擦上限與 6 m/s² 比較，再決定要不要算回程。")];
      },
      motion:{ms:3200,labels:["滑塊上衝","檢查靜摩擦","核對回程速率"]},
      draw({P,L,C,A,W,R,dim,bg,mint,gold,blue,ink,steel},[d,w],tested,phase=1){
        P([[37,169],[213,37],[213,169]],dim,2,steel,true);
        for(const a of range(21,0,.2)){const [x,y]=mark(a);L(x,y,x+3,y+4,ink,1);}
        const [x,y]=mark(d);
        L(x,y,x,y-20,gold,2.5);P([[x,y-20],[x-17,y-16],[x,y-11]],gold,1,gold,true);C(x,y,6,gold,bg,2);
        W(160,145,d+" m",ink,19);
        const f=min(1,phase*2),q=max(0,2*phase-1);
        if(tested){
          // Rescale each leg separately. The friction direction changes at the apex.
          const [a,b]=mark(stop*(f*(2-f)-(back?q*q:0)));
          const [h,k]=mark(stop);
          if(f===1)C(h,k,9,"none",mint,3);
          P([[a-7.2,b+5.4],[a+7.2,b-5.4],[a-.6,b-15.8],[a-15,b-5]],ink,1.5,mint,true);
          const speed=u*(1-f)-back*q;
          if(abs(speed)>.1)A(a-13,b-18,a-13+6.4*speed,b-18-4.8*speed,mint,2.5);
          if(q>0&&!back){
            // After stopping, static friction exactly balances the downslope force.
            A(h-37,k+43,h-37+24*q,k+43-18*q,mint,2.5);
            A(h-6,k+34,h-6-24*q,k+34+18*q,gold,2.5);
          }
        }
        R(239,44,229,98,bg,steel,9);
        L(266,107,446,107,dim,2);
        for(let i=0;i<=30;i++)L(446-6*i,107,446-6*i,i%5?112:119,dim,1.6);
        const second=exposure(w);
        W(352,24,"Δt = 0.10 s",ink,19);
        R(436,71,20,24,steel,dim,4);C(446,83,4,ink);
        if(w){
          A(446,60,second,60,blue,2);
          R(second-10,71,20,24,bg,blue,4);C(second,83,4,blue);
        }else{
          L(435,72,457,94,blue,2.5);L(435,94,457,72,blue,2.5);
        }
        W(354,129,10*w+" cm",blue,19);
        W(300,167,w+" m/s",blue,19);
        if(tested&&phase===1){
          if(back){C(exposure(back),82,7,mint,ink,1.5);L(exposure(back),85,exposure(back),107,mint,2);}
          W(415,167,fmt(back)+" m/s",mint,19);
        }
      }
    };
  });

  kit.field("stacked-block-friction","滑到板心才同步",v=>{
    const [u,w]=[[5,1],[-1,3],[0,-2]][v],a=Math.sign(u-w),t=abs(u-w)/4;
    const slip=(u-w)*t-2*a*t*t,travel=w*t+a*t*t/2;
    // One position scale from launch through contact loss, including a
    // touch that begins on an already tested drawing.
    const scale=min(59,211/(abs(travel)+2.5)),X=x=>240+x*scale;
    return {
      prompt:"視為質點的 1 kg 小塊以 "+u+" m/s 在長 5 m、3 kg 板上滑動，板初速 "+w+" m/s，桌面光滑，μₖ＝0.3，g＝10 m/s²。板心從原點出發。安排小塊初位，使兩者同速時恰在板心，並在桌上標出當時板心位置。",
      hint:"滑動時小塊和板的摩擦力等大反向，加速度大小卻不同。先找相對速度歸零的時間，再分別算相對滑移和板的位移。",
      why:"同步時相對速度為零，不代表板心停在原地。如果兩者的初速都加 1 m/s，哪個標記必須改變？",
      axes:[{label:"初位（m）",choices:range(11,-2.5,.5),rail:true,start:5},{label:"桌上位置（m）",choices:range(49,-3,.125),rail:true,start:24}],
      gesture:"從板上的小塊起點劃到桌上同步的位置，連起兩個座標。上排只量相對板心的距離，下排可單獨微調。",action:"放手",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        const start=p=>tick(5+2*(p-240)/scale,10),end=p=>tick(24+8*(p-240)/scale,48);
        if(abs(u-240)<=2.5*scale+18&&h>=35&&h<=96){
          return y<113?[0,start(x)]:[[0,start(u)],[1,end(x)]];
        }
        if(abs(u-240)<=3*scale+18&&h>=123&&h<=167)return [1,end(x)];
        return null;
      },
      judge([p,z]){
        const off=p+slip,ok=close(off,0)&&close(z,travel);
        return [ok,"若板夠長，同步需要 "+t+" s，期間相對滑移 "+slip+" m。"+(ok?"感測器和板心對準。":!close(off,0)?abs(off)>2.5?"小塊會先滑出板外，請移動初位。":"先把滑移量反向預留在板上。":"別忘了板也會受摩擦力而變速。")];
      },
      motion:{ms:2900,labels:["比較初速","追蹤相對滑移","核對板心位置"]},
      draw({L,R,A,C,W,ink,steel,blue,mint,gold,dim,bg,red},[p,z],tested,phase=1){
        // Stop the contact model at the edge even when the chosen start is too close.
        const edge=abs(p+slip)>2.5;
        const end=edge?t-sqrt(t*t-(2.5-a*p)/2):t;
        const now=tested?phase*end:0;
        const board=w*now+a*now*now/2,block=p+u*now-1.5*a*now*now;
        if(!tested){
          L(X(p),72,X(z),142,mint,2.5,"6 4");
          W(240,18,"Δx = "+fmt(z-p)+" m",ink,19);
        }
        R(X(board-2.5),72,X(5)-X(0),24,steel,ink,4);
        for(const dx of range(11,-2.5,.5))C(X(board+dx),94,2.4,dim);
        L(240,58,240,156,dim,2,"4 4");
        R(X(block)-14,50,28,22,blue,ink,3);
        const high=u-3*a*now,low=w+a*now;
        if(high)A(X(block),39,min(471,max(9,X(block)+12*high)),39,blue,2);
        if(low)A(X(board),84,X(board)+12*low,84,ink,2);
        L(47,153,433,153,steel,4);for(const [i,d]of range(49,-3,.125).entries())L(X(d),151,X(d),i%2?155:159,dim,i%2?1:1.5);
        R(X(z)-11,142,22,19,gold,ink,4);L(X(z),114,X(z),142,gold,2);
        W(130,179,p+" m",blue,19);W(348,179,z+" m",gold,19);
        if(tested){
          const h=X(board),k=X(block),c=edge&&phase===1?red:blue;
          L(h,68,h,150,mint,2,"3 4");C(h,126,5,mint,ink,2);
          L(h,111,k,111,c,2);C(k,111,6,c,bg,2);
          W(240,18,fmt(now)+" s",ink,19);
          if(edge&&phase===1)C(k,61,18,"none",red,2);
        }
      }
    };
  });

  kit.field("two-rope-equilibrium","陣風中的懸燈淨高",v=>{
    const [weight,low,high,A,B,minT]=[[40,-5,15,35,35,0],[40,-15,10,40,35,0],[30,-10,25,40,35,10]][v];
    const caps=[A,B],offsets=range(17,-2,.25),depth=range(13,.75,.25);
    // The required forces are affine in wind. Their extrema are reached
    // at the two endpoints whenever both support strings remain taut.
    const need=(x,h,f)=>{
      const l=3-x,r=3+x;
      return [(weight*r+f*h)*hypot(l,h)/(6*h),(weight*l-f*h)*hypot(r,h)/(6*h)];
    };
    const valid=(z,i)=>z>0&&z>=minT-1e-8&&z<=caps[i]+1e-8;
    const endpoints=(x,h)=>[need(x,h,low),need(x,h,high)];
    const safe=(x,h)=>endpoints(x,h).every(row=>row.every(valid));
    const best=depth.find(h=>offsets.some(x=>safe(x,h)));
    const out=n=>Number(n.toFixed(2)),pair=z=>z.map(n=>n>0?out(n)+" N":"鬆弛").join("、");
    return {
      prompt:"重 "+weight+" N 的燈要固定在白線上。橫梁兩吊點等高，相距 6 m。移梁、調整兩繩長度後鎖住。向右的風力分量緩慢從 "+low+" 變到 "+high+" N。左、右繩張力上限各 "+A+"、"+B+" N。兩繩全程"+(minT?"至少要有 10 N 張力。":"都得拉緊。")+"把燈掛到最高。",
      hint:"把兩繩的水平分力相減抵消風力，鉛直分力相加托住燈。各繩的水平與鉛直分力比，等於水平跨距與垂降比。固定掛法後，哪一端風力讓左繩最緊？",
      why:"固定幾何形狀時，平衡所需的每條張力都是風力的一次函數。所以只要檢查兩端。若燈可以擺動，這個判斷還能直接用嗎？",
      axes:[{label:"梁中心右移（m）",choices:offsets,rail:true,start:8},{label:"垂降（m）",choices:depth,rail:true,start:4}],
      gesture:"拖任一繩的中點環，同時定位橫梁與燈。也能分開調整。兩條虛線是風力範圍兩端所需的合拉力方向。",action:"掃過風力範圍",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,h]=g?.values||z;
        const top=164+28*a,light=54+28*h;
        if(u>320)return null;
        if(abs(w-42)<=14&&abs(u-top)<=97)return [0,tick(8+4*a+(x-u)/7,16)];
        if(abs(u-164)<20&&w>=light-11&&w<=light+31)return [1,tick(4*h-3+(y-w)/7,12)];
        for(const s of [-1,1]){
          if(hypot(u-164-14*(a+3*s),w-54-14*h)>21)continue;
          if(hypot(x-u,y-w)<3)return [0,4*a+8];
          return [[0,tick((x-164-42*s)/3.5+8,16)],[1,tick((y-54)/3.5-3,12)]];
        }
        return null;
      },
      judge([x,h]){
        const [l,r]=endpoints(x,h),z=[...l,...r],ok=safe(x,h);
        return [ok&&h===best,"兩端風力下所需的左右張力依序為 "+pair(l)+" / "+pair(r)+"。"+
          (ok?(h===best?"兩繩都能承受，燈已掛到最高。":"風力兩端都能承受。把燈再升一格，哪條繩會先到極限？"):
           min(...z)<=0?"平衡需要一條繩推燈或完全不出力。繩只能拉，向相反方向移梁試試。":
           min(...z)<minT?"有一條繩的張力太小。留意換風向後哪邊變鬆。":
           "紅字表示超載。試改變橫跨距離，把一部分重量交給另一條繩。")];
      },
      motion:{ms:3700,labels:["第一種風力","緩慢改變風力","核對兩端張力"]},
      draw({C,R,W,L,A,P,mint,blue,gold,dim,steel,ink,bg,red},[x,h],tested,phase=1){
        const X=164+28*x,Y=54+28*h,f=tested?low+(high-low)*phase:low;
        const now=need(x,h,f),tints=[blue,gold];
        W(74,17,"x = "+x+" m",mint,19);W(230,17,"h = "+h+" m",ink,19);
        L(164,32,164,189,dim,1.5,true);L(14,42,313,42,dim,5);
        R(X-91,35,182,15,steel,ink,5);
        for(let j=0;j<3;j++)L(X-6+j*6,38,X-6+j*6,48,mint,3);
        if(!tested){
          // A positive combination of tensions must lie between their
          // directions. At the beam its intercept is −h F / W.
          for(const wind of [low,high]){
            const z=164-28*h*wind/weight;
            L(164,Y,z,54,dim,1.7,true);C(z,54,3.5,bg,ink,1);
          }
        }
        for(const [j,base]of [X-84,X+84].entries()){
          const color=tints[j],slack=tested&&now[j]<=0;
          C(base,54,7,color,ink);
          if(slack)P([[base,54],[(base+164)/2,(54+Y)/2+14],[164,Y]],red,2);
          else L(base,54,164,Y,tested&&!valid(now[j],j)?red:color,3);
          if(!tested)C((base+164)/2,(54+Y)/2,6.2,bg,color,2.5);
        }
        C(164,Y,6,ink,mint);P([[155,Y+4],[173,Y+4],[181,Y+17],[147,Y+17]],ink,2,steel,true);
        C(164,Y+20,6,gold);
        if(abs(f)>.01)A(164+21*Math.sign(f),Y+11,164+21*Math.sign(f)+3.6*f,Y+11,mint,3);
        L(321,8,321,192,steel,2);
        const prefix=minT?"10–":"≤";
        W(363,18,prefix+caps[0]+" N",blue,19);W(441,18,prefix+B+" N",gold,19);
        for(const [i,g]of [low,high].entries()){
          const y=58+78*i,ready=tested&&(!i||phase===1),row=need(x,h,g);
          R(329,y-19,144,67,bg,ready?dim:steel,6);
          W(401,y,(g>0?"+":"")+g+" N",ink,19);
          for(let j=0;j<2;j++){
            const v=row[j],c=valid(v,j)?tints[j]:red;
            W(363+77*j,y+29,ready?(v>0?out(v):"鬆"):"—",ready?c:tints[j],19);
          }
        }
      }
    };
  });

  kit.field("lever-machine","雙桿壓床的彈簧柱",v=>{
    const [input,output]=[[15,35],[30,20],[28,12]][v];
    const X=x=>80+32*x,Y=z=>65+4*z;
    const torque=(p,d)=>[5*d*p-input*10,5*d*(10-p)-output*10];
    return {
      prompt:"兩無重桿各長 10 格，上桿左端固定軸、下桿右端固定軸。上桿右端下壓 "+input+" N，下桿左端向上受 "+output+" N。移動中間直立彈簧柱，調壓縮量讓兩桿都平衡。k＝5 N/cm。",
      hint:"彈簧柱給上桿向上的力，給下桿同大的向下力。兩桿的力臂需從各自的轉軸量起。先把兩式相加，看看哪個未知數消失。",
      why:"兩段的力矩各自平衡。若把彈簧柱移向上桿支點，同樣輸入力能換得更大還是更小的輸出力？",
      axes:[{label:"距左端（格）",choices:range(9,1),rail:true,start:4},{label:"壓縮（cm）",choices:range(11,2),rail:true,start:3}],
      gesture:"按上桿的一個孔，把彈簧柱往下壓。放手後可沿下桿換孔，保留同一個彈力。",action:"試壓",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[p,d]=g?.values||z;
        if(u<95||u>385)return null;
        if(abs(w-53)<=18){
          const hole=tick((u-112)/32,8);
          if(y-w<12)return [0,hole];
          return [[0,hole],[1,tick((y-w-16)/9,10)]];
        }
        if(abs(w-147)<=18)return [0,tick((x-112)/32,8)];
        if(abs(u-X(p))<=25&&abs(w-Y(d))<=21)return [1,tick(d-2+(y-w)/6,10)];
        return null;
      },
      judge([p,d]){
        const [a,b]=torque(p,d),ok=!a&&!b;
        return [ok,"上、下桿的「彈簧力矩大小減外力矩大小」各為 "+a+"、"+b+" N·格。"+(ok?"兩桿都平衡。":a+b?"兩差相加仍非零，先調壓縮量。":"總和已對，移柱子分配力臂。")];
      },
      motion:{ms:3000,labels:["找出兩根轉軸","量上桿力臂","從右量下桿力臂"]},
      draw({R,L,C,S,W,A,mint,gold,ink,blue,bg,dim,steel},[p,d],tested,phase=1){
        const x=X(p),y=Y(d);
        for(const [i,t]of [[0,53],[10,147]]){
          R(66,t-7,348,14,steel,ink,4);
          for(let j=1;j<=9;j++)C(X(j),t,j===p?6:4,j===p?mint:bg,j===p?ink:dim,1.4);
          C(X(i),t,12,bg,gold,3);C(X(i),t,4,ink);
        }
        L(x,61,x,y,dim,10);
        for(let j=0;j<=10;j++)L(x+15,Y(j+2),x+(j%5?20:25),Y(j+2),j<=d-2?mint:dim,1.8);
        S(x,y,x,139,5,11,mint);R(x-16,y-5,32,10,mint,ink,3);
        A(400,14,400,45,gold,3);W(331,20,input+" N",gold,19);
        A(80,186,80,155,gold,3);W(151,180,output+" N",gold,19);
        const k=x<240?334:148;
        W(k,85,tested&&phase>=.5?5*d+" × "+p:p+"/10",blue,19);
        W(k,115,tested&&phase===1?5*d+" × "+(10-p):d+" cm",mint,19);
        if(tested){
          W(40,100,d*5+" N",ink,19);
          for(const [i,pivot,h,s] of [[0,80,36,-1],[1,400,164,1]]){
            const f=max(0,min(1,phase*2-i)),edge=pivot+f*(x-pivot);
            L(pivot,h-5,pivot,h+5,blue,2);L(pivot,h,edge,h,blue,3);
            if(f)C(edge,h,4,mint);
            if(f===1)A(x+(x<240?-21:21),100+s*6,x+(x<240?-21:21),100+s*38,mint,3);
          }
        }
      }
    };
  });

  kit.field("momentum-cons","冰橇接球的折線",v=>{
    const [u,a,b]=[[3,-3,-7],[-2,4,4],[2,2,-2]][v];
    const first=(2*u+a)/3,last=(3*first+b)/4;
    const Y=x=>123-15*x;
    return {
      prompt:"光滑冰面上，2 kg 冰橇從原點以 "+u+" m/s 出發。第 1、2 秒末各接住一顆 1 kg 球，球原本的水平速度依次為 "+a+"、"+b+" m/s。補上第 2、3 秒末的冰橇位置。",
      hint:"每次接球後總質量都增加。先用水平動量守恆求接球後速度，再將每一秒的位移接到上一秒的位置。",
      why:"折線變平代表什麼？若第二顆球和當時的冰橇同速，第二次接球會在位置圖留下折角嗎？",
      axes:["2 s（m）","3 s（m）"].map(label=>({label,choices:range(11,-4),rail:true,start:4})),
      gesture:"在時間圖後兩條直線上接回軌跡。往上代表位置增加。",action:"接球",
      aim(x,y){return [x<357?0:1,tick((183-y)/15,10)];},
      judge([p,q]){
        const ok=p-u===first&&q-p===last;
        return [ok,"折線推算兩次接球後的動量為 "+3*(p-u)+"、"+4*(q-p)+" kg·m/s。"+(ok?"兩次都符合動量守恆。":p-u!==first?"先把原冰橇和第一球的動量相加。":"第二次要連同接住的第一球計算。")];
      },
      motion:{ms:3450,mid:0.6666666666666666,labels:["冰橇離開原點","接住第二顆球","比較末段位移"]},
      draw({C,L,P,W,blue,mint,gold,ink,bg,steel,dim},[p,q],tested,phase=1){
        for(let i=0;i<=10;i++)L(46,Y(i-4),438,Y(i-4),i===4?dim:steel,1);
        for(let i=0;i<=3;i++){
          const x=57+120*i;L(x,33,x,183,i<2?steel:dim,2);W(x,16,i+" s",ink,19);
        }
        for(const x of [-4,0,6])W(25,Y(x),x,dim,19);
        const p1=[177,Y(u)],p2=[297,Y(p)],p3=[417,Y(q)];
        L(57,Y(0),...p1,blue,3);C(...p1,5,blue,ink,2);P([p1,p2,p3],mint,3);
        for(const k of [p2,p3])C(...k,7,mint,bg,2);
        if(tested){
          const t=3*phase,speeds=[u,first,last];
          let a=57,b=Y(0);
          for(let j=0;j<3&&j<=t;j++){
            const f=min(1,t-j),x=a+120*f,y=b-15*speeds[j]*f;
            W(117+120*j,16,(2+j)+" kg",gold,19);
            L(a,b,x,y,gold,2.5);C(a,b,4,gold,bg,1);
            a=x;b=y;
          }
          C(a,b,6,gold,ink,2);
        }
      }
    };
  });

  kit.field("multistage-rocket","兩次點火之間的空白",v=>{
    // Each stage burns 1 kg/s. Integrate the instantaneous rocket speed
    // exactly. Separation changes the mass but gives no velocity impulse.
    const target=[[30,146],[153,168],[361,2400]][v],tol=[[1,.5],[5,1.5],[8,20]][v];
    const plan=["一級分離時速率 30±1 m/s，二級熄火時速率 146±0.5 m/s。","二級點火高度 153±5 m，二級熄火時速率 168±1.5 m/s。","二級熄火高度 361±8 m，最高點 2400±20 m。"][v];
    const burn=(m,c,t)=>{
      const z=Math.log(m/(m-t));
      return [c*z-5*t,c*(t-(m-t)*z)-2.5*t*t];
    };
    const flight=(a,d)=>{
      const [u,h]=burn(15,180,a),ign=h+d*(u-2.5*d),w=u-5*d;
      const [delta,rise]=burn(7,120,5),V=w+delta,H=ign+5*w+rise,peak=H+V*V/10;
      const read=[[u,V],[ign,V],[H,peak]][v];
      const ok=read.map((z,i)=>abs(z-target[i])<=tol[i]+1e-8);
      return {u,h,ign,w,V,H,peak,read,ok};
    };
    const X=t=>172+20*t,Y=v=>154-.43*v;
    const show=z=>Number(z.toFixed(z<200?3:1));
    return {
      prompt:"從靜止鉛直起飛，無空阻，g＝5 m/s²。總質量 15 kg，一級空艙 2 kg、燃料 6 kg，二級含酬載 7 kg、其中燃料 5 kg。各級每秒耗 1 kg，排氣相對速率依序 180、120 m/s。一級可提早連剩油分離，不改變速度。二級點火後燒完。"+plan,
      hint:"以 kg、m、s 代入。每段從質量 M 開始，排氣速率 c，燃燒 t 秒後增速 c ln[M／(M−t)]−5t。空白段每秒減速 5 m/s。"+
       ["先看第一個轉角，再看空白段損失了多少速度。","速度圖下的面積是高度。點火前沒有推力，這一小段是梯形。","圖下面積是熄火高度。每段從速度 u 開始，燃燒時升高 ut＋c[t−(M−t) ln(M／(M−t))]−2.5t²。熄火後再升末速平方除以 10。"][v],
      why:"二級晚一點才點火，點火時位置更高，速度更低。為什麼在真空中，等久一點也會降低最後能到達的最高點？",
      axes:[{label:"一級燃燒（s）",choices:range(17,2,.25),rail:true,start:8},{label:"分離後等候（s）",choices:range(13,0,.25),rail:true,start:5}],
      action:"試飛讀圖",gesture:"在速度圖的金色曲線上按住分離點，往右拉出無推力的一段。想單獨調整，可移左側金環或上方藍條。橫軸為秒。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,d]=g?.values||z;
        if(u>=18&&u<=116&&w>=86&&w<=174)return [0,tick((y-106)/3.5,16)];
        if(u>=X(a+d)-8&&u<=X(a+d+5)+8&&w>=27&&w<=62)return [1,tick(4*d+(x-u)/5,12)];
        const j=tick((u-X(2))/5,16),fuel=2+j/4;
        if(u<X(2)-12||u>X(6)+12||abs(w-Y(burn(15,180,fuel)[0]))>23)return null;
        return [[0,j],[1,tick((x-X(fuel))/5,12)]];
      },
      judge([a,d]){
        const {u,ign,w,V,H,peak,ok}=flight(a,d),pass=ok.every(Boolean);
        return [pass,"分離速率 "+show(u)+" m/s。二級點火時 "+show(ign)+" m、"+show(w)+" m/s，熄火時 "+show(H)+" m、"+show(V)+" m/s。最高 "+show(peak)+" m。"+
          (pass?"兩個觀測點都符合。":ok[0]?"第一筆在範圍內。等候每多 0.25 s，熄火速率會少 1.25 m/s。":
           ["先找一級分離的速率，藍色條的位置不影響它。","先核對藍色條左端的高度。等候時仍在上升。","先看熄火高度，再分辨還缺多少上升動能。"][v])];
      },
      motion:{ms:4250,labels:["一級燃燒","二級點火","由熄火推算最高點"]},
      draw({R,P,C,L,W,mint,gold,ink,blue,dim,bg,steel,red},[a,d],tested,phase=1){
        const {u,w,V,read,ok}=flight(a,d),b=a+d;
        const t=tested?(phase<=.5?2*b*phase:b+10*(phase-.5)):0;
        const speed=z=>z<a?burn(15,180,z)[0]:z<=b?u-5*(z-a):w+burn(7,120,z-b)[0];
        P([[38,30],[61,9],[84,30]],ink,1.5,steel,true);
        R(38,31,46,41,steel,ink,6);R(44,36,34,31,bg);
        const prop=5-max(0,t-b);
        if(prop>1e-8)R(45,67-6*prop,32,6*prop,blue);
        R(34,75,54,94,steel,ink,6);R(41,78,40,84,bg);
        if(a<6||t<a)R(42,78+14*min(a,t),38,14*(6-min(a,t)),gold);
        const ring=78+14*a;
        L(25,ring,97,ring,gold,5);C(96,ring,7,gold,ink);
        for(let j=0;j<=4;j++)L(13,106+14*j,21,106+14*j,dim,1.6);
        if(tested&&t>=a)L(30,74,92,74,mint,3.5,true);
        W(60,184,a+" s",gold,19);
        W(203,17,"等候 "+d+" s",mint,19);
        W(392,17,show(speed(t))+" m/s",ink,19);
        R(172,36,20*a,14,gold,ink,3);R(X(b),36,100,14,blue,ink,3);
        if(d>0)L(X(a),43,X(b),43,mint,3);
        for(const j of [-1,0,1])L(X(b+2.5)+6*j,38,X(b+2.5)+6*j,48,bg,2);
        L(172,65,172,154,dim,2);
        for(const z of [0,100,200]){L(172,Y(z),454,Y(z),steel,1.5,z>0);W(141,Y(z),z,dim,19);}
        for(let j=0;j<=14;j++)L(X(j),154,X(j),j%5?158:163,dim,1.5);
        for(const h of [a,b,b+5])L(X(h),53,X(h),154,dim,1,true);
        if(!tested){
          P(range(25).map(i=>[X(i/4),Y(burn(15,180,i/4)[0])]),dim,1.5);
          P(range(25).map(i=>[X(a*i/24),Y(burn(15,180,a*i/24)[0])]),gold,2.8);
          for(let i=2;i<=6;i++)C(X(i),Y(burn(15,180,i)[0]),3.6,gold,ink,1);
          L(X(a),Y(u),X(a+3),Y(u-15),mint,1.6,true);
          L(X(a),Y(u),X(b),Y(w),mint,3);
          C(X(a),Y(u),7,gold,ink,1.5);C(X(b),Y(w),4,blue,ink,1.5);
        }
        if(tested){
          const trace=(lo,hi,c)=>{
            if(t<=lo+1e-9||hi<=lo+1e-9)return;
            const pts=range(24).map(k=>{const z=lo+(min(t,hi)-lo)*k/23;return [X(z),Y(speed(z))];});
            P([[X(lo),154],...pts,[X(min(t,hi)),154]],steel,.8,steel,true);
            P(pts,c,3);
          };
          trace(0,a,gold);trace(a,b,mint);trace(b,b+5,blue);
          C(X(t),Y(speed(t)),5,ink);
        }
        const names=[["v₁","v₂"],["hᵢ","v₂"],["h₂","H"]][v];
        for(let j=0;j<2;j++){
          const ready=tested&&t>=(j?b+5:[a,b,b+5][v])-1e-8;
          const val=ready?show(read[j]):target[j]+"±"+tol[j];
          W(199+178*j,184,names[j]+" "+val+(names[j][0]==="v"?" m/s":" m"),ready?(ok[j]?mint:red):dim,19);
        }
      }
    };
  });

  kit.field("crumple-zone","緩衝材留下的凹痕",v=>{
    const [u,f,w]=[[4,160,2],[3,100,1],[5,200,3]][v];
    const X=x=>48+13*x;
    const work=(d,r)=>[f*d/200,f*(d-r)/200];
    return {
      prompt:"2 kg 模型車以 "+u+" m/s 壓入緩衝材。力從零線性升至 "+f+" N，回彈時線性降至零，車以 "+w+" m/s 離開。重建最大壓縮量和永久凹痕，其他損失忽略。",
      hint:"力與壓縮量圖下的面積是功。壓入時吸收原動能，回彈時只退回一部分。哪一個三角形代表這部分？",
      why:"兩條線間的面積對應不能回收的能量。如果永久凹痕變淺而峰值不變，回彈速率會如何改變？",
      axes:[{label:"最大壓縮（cm）",choices:range(26,5),rail:true,start:9},{label:"殘留凹痕（cm）",choices:range(30),rail:true,start:8}],
      gesture:"從左下原點向右壓，往回拉到凹痕深度。圖會記住壓到最深的位置。也可各自拖動峰頂與底端。",action:"壓縮試驗",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[d,r]=g?.values||z,depth=tick((x-48)/13,30);
        if(hypot(u-48,w-154)<21){
          if(!g||g.first)return [0,d-5];
          if(!g.peak&&depth<3)return [0,d-5];
          // A return stroke preserves the deepest indentation reached.
          g.peak=max(5,g.peak||0,depth);
          return [[0,g.peak-5],[1,min(29,depth)]];
        }
        if(hypot(u-X(d),w-40)<24){
          if(y-w>21)return [[0,d-5],[1,min(29,depth)]];
          return [0,max(0,depth-5)];
        }
        if(abs(w-154)<20&&u>=48&&u<=447)return [1,min(29,depth)];
        return null;
      },
      judge([d,r]){
        if(r>=d)return [false,"回彈行程必須大於零。將凹痕點移到最大壓縮量的左邊。"];
        const [a,b]=work(d,r),ok=close(a,u*u)&&close(b,w*w);
        return [ok,"壓入吸收 "+fmt(a)+" J，回彈退回 "+fmt(b)+" J。"+(ok?"差額 "+fmt(a-b)+" J 留在緩衝材。":!close(a,u*u)?"先讓大三角形面積等於原本動能。":"用離開時的動能決定回彈行程。")];
      },
      motion:{ms:3100,labels:["從零壓縮開始","量壓入的功","扣掉回彈的功"]},
      draw({L,C,P,W,A,mint,gold,ink,dim,steel,bg,red},[d,r],tested,phase=1){
        const x=X(d),z=X(r);
        L(48,40,438,40,dim,1,"5 5");L(48,40,48,154,dim,2);L(48,154,438,154,dim,2);
        const load=min(1,2*phase),rebound=max(0,2*phase-1);
        const h=X(d*load),k=154-114*load,z2=X(d-(d-r)*rebound),y2=40+114*rebound;
        if(!tested&&r<d)P([[48,154],[x,40],[z,154]],steel,1,steel,true);
        if(tested){
          P([[48,154],[h,k],[h,154]],steel,1,steel,true);
          if(rebound&&r<d)P([[x,154],[x,40],[z2,y2],[z2,154]],gold,1,bg,true);
        }
        for(let i=0;i<=30;i++)L(X(i),154,X(i),i%5?159:165,dim,1);
        L(48,154,x,40,mint,3);L(x,40,z,154,r<d?gold:red,3);
        C(48,154,8,bg,mint,2);A(42,154,58,154,mint,2.4);
        if(r<d){
          const u=(x+z)/2;
          A(u+(x-z)*.1,85.6,u-(x-z)*.1,108.4,gold,2.8);
        }
        C(x,40,7,mint,ink,2);C(z,154,7,gold,ink,2);
        W(43,20,f+" N",ink,19);W(x,19,d+" cm",mint,19);W(z,180,r+" cm",gold,19);
        if(tested){
          const [a,b]=work(d,r);
          if(rebound&&r<d)C(z2,y2,6,ink,bg,1.5);else C(h,k,6,ink,bg,1.5);
          if(r<d||!rebound)W(x<282?363:185,19,fmt(a*load*load-b*rebound*(2-rebound))+" J",ink,19);
          else{
            const width=11*rebound;
            L(z-width,142,z+width,160,red,3);L(z-width,160,z+width,142,red,3);
          }
        }
      }
    };
  });

  kit.field("energy-forms","把落錘的能量送進電池",v=>{
    const efficiency=[.75,.6,.8][v];
    const start=range(10,.5,.5),stop=range(10,5.5,.5),coils=range(9,25,5);
    const task=["回收 90 J 電能，剛離開發電段時動能 30 J。用最短的線圈。",
      "散熱水杯熱容量 12 J/K，溫升正好 3 K。制動的機械功率不得超過 275 W，出口動能至少 48 J。",
      "最多鋪 3.5 m 線圈。發電段內速率須在 4 到 8.5 m/s 之間。讓電池收到最多電能。"][v];
    const run=(a,b,F)=>{
      // A catch latches the mass if it loses all its kinetic energy
      // inside the active sleeve. Do not count the remaining length.
      const cross=20*b>F*(b-a),s=cross?b:a+20*a/(F-20);
      const work=F*(s-a),E=efficiency*work,Q=work-E;
      const inV=sqrt(20*a),outK=cross?20*b-work:0,outV=sqrt(outK);
      const power=F*inV,len=b-a;
      const ready=cross&&[close(E,90)&&close(outK,30),
        close(Q,36)&&power<=275&&outK>=48,len<=3.5&&inV<=8.5&&outV>=4][v];
      return {s,cross,inV,outV,outK,work,E,Q,power,len,ready};
    };
    const eligible=start.flatMap(a=>stop.flatMap(b=>coils.map(f=>run(a,b,f)))).filter(z=>z.ready);
    const shortest=min(...eligible.map(z=>z.len)),most=max(...eligible.map(z=>z.E));
    const Y=h=>15+16.8*h,X=f=>197+2.2*(f-25);
    return {
      prompt:"2 kg 落錘由靜止下落 10 m，g＝10 m/s²。只有線圈內有恆定向上制動力，制動功的 "+100*efficiency+"% 變電能，其餘變熱。若在出口前或剛到出口停住就會鎖住。必須通過。"+task,
      hint:"落錘每降 1 m 釋出 20 J。進入線圈前全變成動能。在線圈內另扣掉制動力乘已走距離。"+
       ["出口後還會加速，別把抵達底部的動能拿來比。",
        "杯子吸熱量等於熱容量乘溫升。機械功率等於制動力乘當下速率，入口最大。",
        "制動力大於重量，線圈內一路減速。入口和出口都在範圍內，才有機會提高回收量。"][v],
      why:"同樣長的線圈整段往下移，通過時做的制動功相同。那麼入口功率和出口動能呢？為什麼有些位置會讓落錘卡住？",
      axes:[{label:"入口落距（m）",choices:start,rail:true,start:3},
        {label:"出口落距（m）",choices:stop,rail:true,start:6},
        {label:"制動力（N）",choices:coils,rail:true,start:5}],
      action:"釋放落錘",gesture:"上下拖左側金色入口和藍色出口，調整發電段。橫移中間鐵芯調制動力。右側四條是位能、動能、電能與熱。",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>=312)return null;
        if(u>=174)return [2,tick((x-197)/11,8)];
        return h<103?[0,tick((y-15)/8.4-1,9)]:[1,tick((y-15)/8.4-11,9)];
      },
      judge([a,b,f]){
        const z=run(a,b,f),ok=z.ready&&(v===1||(v===0?z.len===shortest:close(z.E,most)));
        if(!z.cross)return [false,"下落 "+fmt(z.s)+" m 時鎖住，實際回收 "+fmt(z.E)+" J。出口處需要正的動能，先讓落錘自由落得更久或減少制動功。"];
        return [ok,"線圈長 "+z.len+" m，回收 "+fmt(z.E)+" J，產熱 "+fmt(z.Q)+" J。出口動能 "+fmt(z.outK)+" J。"+
          ["","水杯升溫 "+fmt(z.Q/12)+" K，入口功率 "+fmt(z.power)+" W。","進、出速率 "+fmt(z.inV)+"、"+fmt(z.outV)+" m/s。"][v]+
          (ok?"每份能量都有去處，條件都符合。":
          [!close(z.E,90)?"先比制動力與長度的乘積。":z.ready?"回收量和出口動能都對，還能縮短線圈。":"保持制動功，試著平移線圈。",
           !close(z.Q,36)?"先由溫升求出要產生的熱。":z.power>275?"入口的制動功率過高，試用較小的力。":"出口動能不足，整段往下試試。",
           z.len>3.5?"線圈不夠長，先縮短發電段。":z.inV>8.5?"太晚開始制動，入口已超速。":z.outV<4?"出口太慢，留一點動能給落錘。":"速率合格，試增加制動功。"][v])];
      },
      motion:{ms:3950,mid:.3,labels:["自由落下","進入發電段","檢查能量去向"]},
      draw({R,L,C,W,A,P,ink,gold,steel,bg,blue,mint,dim,red},[a,b,f],tested,phase=1){
        const z=run(a,b,f),p=tested?phase:0,middle=min(1,max(0,(p-.3)/.45));
        const iv=z.inV,ov=z.outV,kv=sqrt(max(0,200-z.work)),late=max(0,(p-.75)*4);
        const s=p<.3?a*(p/.3)**2:p<.75?a+(z.s-a)*middle*(2*iv+(ov-iv)*middle)/(iv+ov):
          z.s+(z.cross?(10-b)*late*(2*ov+(kv-ov)*late)/(ov+kv):0);
        const work=f*max(0,min(z.s,s)-a),stalled=!z.cross&&p>=.75;
        const kin=stalled?0:max(0,20*s-work),speed=sqrt(kin);
        const E=efficiency*work,Q=work-E;
        const y=Y(s),top=Y(a),base=Y(b),pull=X(f);
        for(const x of [68,115])L(x,12,x,189,steel,4);
        for(let j=0;j<=20;j++)L(65,Y(j/2),69,Y(j/2),dim,1.6);
        R(76,top,30,base-top,steel,ink,3);
        for(let h=top+4;h<base-3;h+=7)L(77,h+2,105,h-2,gold,2);
        L(67,top,114,top,gold,4);C(67,top,6,gold,ink);W(32,top,a+" m",gold,19);
        L(67,base,115,base,blue,4);C(115,base,6,blue,ink);W(149,base,b+" m",blue,19);
        R(80,y-9,22,18,bg,stalled?red:ink,3);C(91,y,5,stalled?red:mint);
        L(72,195,110,195,dim,3);
        W(238,18,f+" N",gold,19);
        R(186,45,116,12,steel,ink,4);R(258,32,42,38,bg,dim,5);
        for(let j=0;j<5;j++)R(262+7*j,35,6,32,gold);
        R(179,45,pull-176,12,dim,ink,3);C(pull,51,8,gold,bg);
        const passed=p>=.75&&z.cross;
        const finalRead=v===2?Number(z.outV.toFixed(2))+" m/s":fmt(z.outK)+" J";
        W(244,94,passed?"出口 "+finalRead:fmt(speed)+" m/s",stalled?red:ink,19);
        const entrance=v===2?Number(z.inV.toFixed(2))+" m/s":Number(z.power.toFixed(1))+" W";
        W(244,131,p>=.3?"入口 "+entrance:"—",gold,19);
        W(238,170,v===1?fmt(Q/12)+" K":fmt(b-a)+" m",v===1?red:dim,19);
        const rows=[["位能 · ",200-20*s,blue],["動能 · ",kin,gold],["電能 · ",E,mint],["熱量 · ",Q,red]];
        for(const [j,[name,n,c]]of rows.entries()){
          const v=20+47*j;
          W(389,v,name+fmt(abs(n)<1e-8?0:n)+" J",c,19);
          R(318,v+15,142,9,steel);if(n>1e-8)R(318,v+15,.71*n,9,c);
        }
      }
    };
  });

  kit.field("rotation","追查三次閃光之間的轉向",v=>{
    const time=[[.25,.5,1],[.5,.75,1],[.25,.75,1]][v];
    const photo=[[67.5,180,180],[0,247.5,180],[135,135,0]][v];
    // The two dials set signed instantaneous speeds. The camera sees
    // orientation modulo one turn, never the accumulated angle.
    const angle=(u,w,t)=>360*(u*t+(w-u)*t*t/2);
    const read=(u,w)=>time.map(t=>(angle(u,w,t)%360+360)%360);
    const hand=(x,y,r,a)=>[x+r*sin(rad(a)),y-r*cos(rad(a))];
    return {
      prompt:"轉盤的記號從正上方出發，一秒內角加速度固定。順時針為正。三次曝光只留下方向。調整起、末轉速，重現三張照片。可在途中反轉。",
      hint:"把起、末轉速連成直線。到各次曝光為止，轉速對時間圖的帶正負號面積就是轉過的圈數。差一整圈，照片上看得出來嗎？",
      why:"記號再次指向原位，可能是多跑了一圈，也可能是折返。想分辨這兩種情形，第四次閃光要排在哪個時刻？",
      axes:["起轉（圈/s）","一秒後（圈/s）"].map(label=>({label,choices:range(13,-3,.5),start:8,rail:true})),
      gesture:"轉內圈設定起轉，轉外圈設定一秒後的轉速。兩圈頂端都是零，向左轉給負值。",
      action:"閃三次",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),r=hypot(u-99,h-97);
        if(r<40||r>99||hypot(x-99,y-97)<18)return null;
        const axis=r<69?0:1;
        let a=atan2(x-99,97-y)*180/PI;
        if(abs(a)>143)a=(z[axis]<0?-1:1)*135;
        return [axis,tick(a/22.5+6,12)];
      },
      judge([u,w]){
        const obs=read(u,w),i=obs.findIndex((a,j)=>a!==photo[j]);
        const result="順時針讀到 "+obs.join("°、")+"°。角加速度 "+(w-u)+" 圈/s²。";
        if(i<0)return [true,result+(u*w<0?"轉向改變時刻為 "+fmt(u/(u-w))+" s。":"方向始終相同，累積轉過 "+(u+w)/2+" 圈。")];
        return [false,result+time[i]+" s 的方向不合。"+
          (obs[2]===photo[2]?"末張雖對齊，檢查提早閃光時少算了哪段轉角。":
           "先用平均轉速檢查一秒的總轉角，別漏掉整圈。")];
      },
      motion:{ms:4100,mid:time[1],labels:["記號朝上","疊上第二張底片","比對三次曝光"]},
      draw({L,R,P,C,A,W,ink,dim,steel,bg,mint,gold,blue,red},[u,w],tested,phase=1){
        const now=tested?phase:0,obs=read(u,w);
        for(const [r,z,c]of [[55,u,mint],[83,w,gold]]){
          const p=(a,d=0)=>hand(99,97,r+d,a);
          P(range(73).map(j=>p(-135+j*3.75)),steel,10);
          for(let j=-6;j<=6;j++)L(...p(22.5*j,-5),...p(22.5*j,j%2?4:8),j?dim:ink,2);
          P(range(33).map(j=>p(z*45*j/32)),c,3);
          C(...p(z*45),7,c,ink,2);
        }
        W(41,177,"−3",ink,19);W(156,177,"+3",ink,19);
        C(99,97,37,bg,dim,1.6);
        for(let a=0;a<360;a+=90)C(...hand(99,97,32,a),2,ink);
        A(99,97,...hand(99,97,29,angle(u,w,now)),blue,4);
        C(99,97,4,ink);W(99,174,Number(now.toFixed(2))+" s",blue,19);
        W(260,18,"ω₀  "+u+" 圈/s",mint,19);W(397,18,"ω₁  "+w+" 圈/s",gold,19);
        for(const [j,t]of time.entries()){
          const y=58+53*j,show=tested&&now>=t,c=obs[j]===photo[j]?mint:red;
          R(194,y-24,277,48,bg,steel,8);
          W(228,y,t+" s",dim,19);
          C(277,y,19,steel,dim,1.3);L(277,y,277,y-17,dim,1.3);
          C(...hand(277,y,15,photo[j]),4,bg,ink,2);
          W(341,y,photo[j]+"°",ink,19);
          if(show){
            A(277,y,...hand(277,y,15,obs[j]),c,2.6);
            W(427,y,obs[j]+"°",c,19);
          }else W(427,y,"—",dim,19);
        }
      }
    };
  });

  kit.field("kepler-orbits","兩釘一線畫行星軌道",v=>{
    const [period2,r]=[[64,3],[27,2.667],[8,.875]][v];
    const orbit=(d,l)=>{
      if(d>=l)return null;
      const a=l/2,c=d/2,b=sqrt(a*a-c*c);
      return {a,c,b,t2:a**3,p:b*b/a};
    };
    const X=x=>139+18*x,Y=y=>100-18*y;
    return {
      prompt:"行星繞左焦點的太陽運動。週期平方 "+period2+" 年²，在太陽正上方通過 "+r+" AU 處，容許 0.005 AU。放第二焦釘，調兩釘到畫筆的總線長，畫出軌道。",
      hint:"用年和 AU 時，週期平方等於半長軸的立方。橢圓上任一點到兩個焦點的距離和固定，經過長軸端點時總和是多少？",
      why:"固定繩長只移動焦點，橢圓會改變形狀。公轉週期和近日點距離各會如何改變？",
      axes:[{label:"焦點距（AU）",choices:range(8,.5,.5),rail:true,start:2},{label:"總線長（AU）",choices:range(11,4,.5),rail:true,start:5}],
      gesture:"拖橢圓最上端的筆尖。左右帶動藍釘，上下牽動線長。也能只動焦釘，或拉右方線頭。",action:"繪軌道",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[d,l]=g?.values||z;
        if(abs(u-337)<24&&w>=46&&w<=192)return [1,tick((y-65)/11,10)];
        if(abs(w-100)<=17&&u>=131&&u<=227)return [0,tick((x-148)/9,7)];
        const o=orbit(d,l);
        if(!o||hypot(u-X(o.c),w-Y(o.b))>25)return null;
        // At the top vertex the pen bisects the foci. Infer the total
        // string length as the sum of the two actual pen-to-pin distances.
        if(hypot(x-u,y-w)<3)return [0,2*d-1];
        const i=tick((x-139)/4.5-1,7),c=(i+1)/4;
        const length=2*hypot(c,max(0,(100-y)/18));
        return [[0,i],[1,tick((length-4)*2,10)]];
      },
      judge([d,l]){
        const q=orbit(d,l);
        if(!q)return [false,"線長不大於兩釘間距，畫不出橢圓。"];
        const ok=close(q.t2,period2)&&abs(q.p-r)<=.00500001;
        return [ok,"週期平方 "+fmt(q.t2)+" 年²，正上方距離 "+fmt(q.p)+" AU。"+(ok?"軌道通過了觀測點。":!close(q.t2,period2)?"先由週期決定總線長。":"把畫筆放在觀測點，算它到藍釘的距離。")];
      },
      motion:{ms:3650,labels:["從長軸端點下筆","量太陽正上方","檢查軌道閉合"]},
      draw({C,L,W,P,blue,gold,ink,steel,bg,mint,dim},[d,l],tested,phase=1){
        const o=orbit(d,l),y=65+(l-4)*22;
        L(40,100,274,100,steel,1);L(139,19,139,178,dim,1.5,"4 4");
        C(139,Y(r),5,bg,mint,2);
        if(o){
          // Pen angle parameterizes the construction, not orbital time.
          const top=Math.acos(-o.c/o.a);
          const end=!tested?2*PI:phase<=.5?2*phase*top:top+(phase*2-1)*(2*PI-top);
          const at=e=>[X(o.c+o.a*cos(e)),Y(o.b*sin(e))];
          P(range(97).map(i=>at(i*end/96)),blue,2.5);
          const pen=at(tested?end:PI/2);
          if(!tested){
            L(pen[0],pen[1],pen[0],100,mint,1.8,true);
            C(...pen,9,bg,mint,1.7);
          }
          P([[139,100],pen,[X(d),100]],ink,1.5);C(...pen,5,ink);
          if(tested&&phase>=.5)C(139,Y(o.p),7,"none",gold,2);
        }else if(tested){
          L(139,83,X(l*phase),83,gold,3);
          C(X(l*phase),83,4,ink);
        }
        C(139,100,8,gold);C(X(d),100,6,blue,ink,2);
        C(316,40,21,steel,ink,2);C(316,40,10,bg,dim,2);L(337,40,337,y,ink,3);C(337,y,8,mint,ink,2);
        W(406,48,l+" AU",mint,19);W(406,100,d+" AU",blue,19);
        if(tested&&o&&phase>=.5)W(406,153,fmt(sqrt(o.t2))+" yr",ink,19);
      }
    };
  });

  kit.field("ticker-tape","對摺底片找回打點節奏",v=>{
    const [lo,end,pairs]=[[14,30,4],[22.32,35.12,4],[15.42,26.76,0]][v];
    const X=x=>24+9.3*x,N=n=>112+40*n;
    // At the turning point the velocity vanishes. Count pairs of punches
    // by reflection in time, not by distances rounded for the display.
    const place=(n,b,ms)=>30+100*(ms/1000)**2*n*(n-2*b);
    const measure=(b,ms)=>{
      const all=range(9).map(n=>place(n,b,ms)),first=min(...all);
      const double=range(9).filter(n=>n<b&&Number.isInteger(2*b-n)&&2*b-n<=8);
      return {all,first,last:all[8],count:double.length};
    };
    const read=x=>Number(x.toFixed(8));
    return {
      prompt:"小車在 30 cm 處向左起步，加速度向右 200 cm/s²。等時打第 0 到 8 孔。復原折返時刻和打點間隔，讓最左孔在 "+lo+" cm，末孔在 "+end+" cm，有 "+pairs+" 處雙孔。",
      hint:"折返前後相隔同樣時間，位置就相同。先把打點編號對摺，檢查有幾對重疊。從靜止的折返點量起，走過的距離是加速度乘時間平方的一半。",
      why:"最靠左的孔只記得打點時的位置。若在兩次打點之間再補一點，在哪些情形能直接記下折返點？",
      axes:[{label:"第幾拍折返",choices:range(9,3,.25),start:1,rail:true},
        {label:"打點間隔（ms）",choices:range(9,60,5),start:2,rail:true}],
      gesture:"移動上方摺線選折返拍。拖下方金色三角形調整每拍時長，三角形指真正折返位置。",
      action:"打孔對摺",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(h<83)return u>170&&u<370?[0,tick((x-N(3))/10,8)]:null;
        if(u>333||h>166)return null;
        const b=(g?.values||z)[0],ms=100*sqrt(max(0,30-(x-24)/9.3))/b;
        return [1,tick((ms-60)/5,8)];
      },
      judge([b,ms]){
        const m=measure(b,ms),ok=close(m.first,lo)&&close(m.last,end)&&m.count===pairs;
        const note="最左孔 "+read(m.first)+" cm，末孔 "+read(m.last)+" cm，雙孔 "+m.count+" 處。";
        if(ok)return [true,note+"真正折返點在 "+read(place(b,b,ms))+" cm。"];
        return [false,note+(m.count!==pairs?"看摺線兩側的點，哪些是一對？":
          !close(m.last,end)&&Math.sign(m.last-30)!==Math.sign(end-30)?"比較起點和末孔到摺線的時間差，哪一端該更靠右？":
          "伸縮打點間隔會改變孔距，不會改變重疊對數。")];
      },
      motion:{ms:4400,mid:.65,labels:["向左出發","打完末孔","對齊折返前後"]},
      draw({L,C,R,P,A,W,ink,bg,dim,steel,mint,blue,red,gold},[b,ms],tested,phase=1){
        const m=measure(b,ms),n=tested?min(8,8*phase/.65):0;
        const fold=tested?max(0,(phase-.65)/.35):0,turn=X(place(b,b,ms));
        const right=N(b+(8-b)*cos(PI*fold));
        R(99,33,N(b)-99,27,steel,dim,4);
        P([[N(b),33+16*fold],[right,33+18*fold],[right,60+18*fold],[N(b),60+16*fold]],gold,1.4,bg,true);
        for(let i=0;i<=8;i++){
          W(N(i),17,i,i<=b?blue:gold,19);
          if(i<=b)C(N(i),47,4,blue);
          else{
            const h=N(b+(i-b)*cos(PI*fold));
            if(fold>.98&&2*b>=i&&Number.isInteger(2*b))L(h,48,h,47+16*fold,mint,2);
            C(h,47+16*fold,4,gold,ink,1);
          }
        }
        L(N(b),27,N(b),79,mint,3);R(N(b)-8,68,16,10,mint,ink,3);
        W(49,17,"n = "+b,mint,19);
        if(fold>.98){
          const pairs=range(9).filter(i=>i<b&&2*b-i<=8&&Number.isInteger(2*b-i)).map(i=>i+" ↔ "+(2*b-i));
          if(!pairs.length)W(387,54,"n₁ + n₂ = "+2*b,gold,19);
          else for(let row=0;row<2;row++)W(387,41+24*row,pairs.slice(row*2,row*2+2).join("  ·  "),gold,19);
        }
        R(16,95,447,34,steel,dim,3);
        for(let i=0;i<=46;i++)L(X(i),128,X(i),i%5?124:120,dim,1.3);
        C(X(lo),110,7,"none",ink,1.5);R(X(end)-7,103,14,14,"none",ink,2);
        C(X(30),110,3.5,blue);
        if(tested){
          for(let i=0;i<=n;i++){
            const h=X(m.all[i]);
            if(i>b&&Number.isInteger(2*b-i)&&2*b>=i)C(h,110,5.5,"none",gold,1.9);
            else C(h,110,2.8,i<=b?blue:gold);
          }
          const x=X(place(n,b,ms));
          L(x,85,x,102,mint,3);C(x,103,3,mint);
        }else A(X(30),87,X(30)-35,87,blue,2);
        P([[turn,129],[turn-9,145],[turn+9,145]],ink,1,gold,true);
        W(turn<174?256:84,145,"x* ≈ "+Number(place(b,b,ms).toFixed(3))+" cm",gold,19);
        W(386,144,ms+" ms",gold,19);
        if(tested&&n===8){
          W(92,176,"○ "+read(m.first)+" cm",close(m.first,lo)?mint:red,19);
          W(263,176,"□ "+read(m.last)+" cm",close(m.last,end)?mint:red,19);
          W(408,176,"◎ × "+m.count,m.count===pairs?mint:red,19);
        }else{
          W(92,176,"○ "+lo+" cm",ink,19);W(263,176,"□ "+end+" cm",ink,19);W(408,176,"◎ × "+pairs,ink,19);
        }
      }
    };
  });

  kit.field("vernier-micrometer","鍍膜後的檢驗環",v=>{
    const [whole,j,coat]=[[5,38,8],[6,46,3],[4,7,11]][v];
    const target=50*whole+j+2*coat,read=(a,b)=>50*a+b;
    const X=i=>34+i*20;
    const edge=i=>[382+65*sin(i*PI/25),100-65*cos(i*PI/25)];
    return {
      prompt:"上方螺旋測微器量裸軸，螺距 0.5 mm，每圈 50 格，零點準確。軸外表面均勻鍍 "+(coat/100).toFixed(2)+" mm。把下方檢驗環內徑設為鍍後直徑。",
      hint:"先看上尺露出的最後一個半毫米刻度，再加上轉套格數。軸心兩側都鍍膜了。跨過第 49 格後主尺如何進位？",
      why:"膜厚改變半徑，檢驗環檢查的卻是直徑。若只比較鍍前後轉套的小數格，跨過半毫米時會漏算多少？",
      axes:[{label:"主尺（mm）",choices:range(11,0,.5),rail:true,start:5},{label:"轉套格數",choices:range(50),rail:true,start:15}],
      gesture:"讀上尺，拉下方套筒快移主尺。順時針轉右盤，每格放大 0.01 mm，跨過零線時套筒也會移動。",action:"試套",
      aim(x,y,z,g){
        const [a,w]=from(g,x,y),[h,b]=g?.values||z;
        const sleeve=X(2*h)+.4*b;
        if(abs(w-148)<32&&a>=19&&a<292){
          const offset=a>=sleeve-9&&a<=sleeve+48?a-sleeve:0;
          return [0,tick((x-offset-X(0)-.4*b)/20,10)];
        }
        if(abs(hypot(a-382,w-100)-65)>25||hypot(x-382,y-100)<16)return null;
        // Accumulate sub-ticks; crossing zero advances the sleeve one
        // full 0.5 mm pitch. The upper and lower stops cannot wrap.
        const phi=atan2(x-382,100-y);
        if(!g||g.first){
          const j=round(50*(1+phi/(2*PI)))%50;
          if(g){g.last=phi;g.diameter=100*h+j;}
          return [1,j];
        }
        const d=phi-g.last;
        g.last=phi;g.diameter=max(0,min(549,g.diameter+25*atan2(sin(d),cos(d))/PI));
        const count=round(g.diameter);
        return [[0,Math.floor(count/50)],[1,count%50]];
      },
      judge([h,b]){
        const d=read(2*h,b),ok=d===target;
        return [ok,"檢驗環直徑 "+(d/100).toFixed(2)+" mm。"+(ok?"鍍膜兩側都已計入。":d<target?"環太小，看看半格與兩側膜厚。":"環太大，核對最後露出的刻度。")];
      },
      motion:{ms:3300,labels:["先讀主尺","加上轉套格數","算進兩側鍍膜"]},
      draw({L,C,R,W,steel,dim,ink,bg,mint,gold},[h,b],tested,phase=1){
        for(const [n,k,y,c] of [[whole,j,55,gold],[2*h,b,148,mint]]){
          // A full turn uncovers one half-millimetre interval.
          const x=X(n)+.2+.4*k;
          R(22,y-12,x-22,24,steel,dim,3);L(22,y,x+15,y,ink,1.5);
          for(let i=0;i<=n;i++){
            const t=X(i);L(t,y,t,y+(i%2?11:-11),ink,2);
            if(!(i%2))W(min(t,x-9),y-26,i/2,ink,19);
          }
          R(x,y-26,42,52,bg,c,4);
          if(!k)L(X(n),y,X(n),y+(n%2?11:-11),ink,2);
          for(const i of [-2,-1,0,1,2])L(x,y+10*i,x+(i?6:11),y+10*i,c,1.5);
          W(x+26,y,k,c,19);
        }
        C(382,100,76,steel,dim,2);C(382,100,57,bg,dim,1);
        for(let i=0;i<50;i++)C(...edge(i),i%5?1.5:3,ink);
        L(382,22,382,41,ink,2.5);
        const p=edge(b);L(382,100,...p,mint,2);C(...p,7,mint,ink,1.5);C(382,100,44,bg);
        W(382,tested?86:100,tested?(h+b/100).toFixed(2):String(b),mint,19);
        if(tested){
          const f=min(1,phase*2),g=max(0,phase*2-1),raw=whole/2+j*f/100;
          const z=raw+2*g*coat/100;
          W(382,114,"mm",dim,19);
          // The diameter grows on both sides of the fixed centre.
          const mid=257,r=8.5*z,a=8.5*raw;
          C(mid,43,r,gold,ink,1);C(mid,43,a,steel,dim,1);
          L(mid-r,43,mid+r,43,ink,2);
          for(const x of [mid-r,mid+r])L(x,39,x,47,gold,3);
          W(mid,91,z.toFixed(2)+" mm",gold,19);
          L(X(whole),69,X(whole)+j*f*.4,69,gold,3);
          if(g>0){
            const d=8.5*(h+b/100);
            for(const x of [mid-d,mid+d])L(x,33,x,53,mint,2);
          }
        }
      }
    };
  });

  kit.field("rope-over-edge","兩側垂下的繩子",v=>{
    const [a,u]=[[2,-50],[-2,-72.5],[0,-40]][v];
    const read=(l,r)=>[r-l,-5*(l*l+r*r)];
    return {
      prompt:"均勻繩長 10 m，每公尺 1 kg，跨在可伸縮光滑桌兩邊。桌面為零位能，g＝10 m/s²。調兩側垂長，讓放手瞬間桌上繩段的加速度（向右為正）為 "+a+" m/s²，總位能 "+u+" J。",
      hint:"垂下的兩段互相拉扯，整條繩都要加速。每一段垂繩的重心在這一段的中點，位能要分段計算。",
      why:"兩段垂長都增加同樣多，初加速度會變嗎？在初加速度一樣的情形下，怎樣判斷哪條繩的重心較低？",
      axes:["左垂長（m）","右垂長（m）"].map(label=>({label,choices:range(8,.5,.5),rail:true,start:4})),
      gesture:"水平拉桌上的金環，把垂長從一端移到另一端。上下推桌腳的雙箭頭會同時收放兩端，也可單拉繩頭。",action:"放繩",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[l,r]=(g?.values||z).map(d=>2*d-1);
        const edge=96+8*(l+r);
        if(abs(u-240)<27&&abs(h-38)<22){
          const shift=max(l-7,-r,min(l,7-r,round((x-u)/16)));
          return [[0,l-shift],[1,r+shift]];
        }
        if(abs(u-240)<25&&abs(h-105)<29){
          const shift=max(-min(l,r),min(7-max(l,r),round((y-h)/16)));
          return [[0,l+shift],[1,r+shift]];
        }
        const side=u>240?1:0;
        if(hypot(u-(side?480-edge:edge),h-54-16*(side?r:l))>28)return null;
        return [side,tick((side?r:l)+(y-h)/16,7)];
      },
      judge([l,r]){
        const [x,y]=read(l,r),ok=close(x,a)&&close(y,u);
        return [ok,"向右加速度 "+x+" m/s²，位能 "+y+" J。"+(ok?"兩個讀數吻合。":x!==a?"先用兩側垂長的差修正加速度。":"保持長度差，同時加長或縮短兩端。")];
      },
      motion:{ms:2900,labels:["從桌邊量垂長","找兩段的重心","比較兩側牽引"]},
      draw({R,C,L,P,A,W,dim,ink,steel,mint,gold,bg,blue},[l,r],tested,phase=1){
        const x=240-(10-l-r)*16,y=480-x;
        R(x+4,42,y-x-8,16,steel,dim,3);R(222,58,36,108,steel,bg,4);
        P([[x,38+l*32],[x,38],[y,38],[y,38+r*32]],ink,4);
        for(let i=0;i<=20;i++){
          const k=.5*i;C(k<l?x:k>10-r?y:x+32*(k-l),38+32*max(0,l-k,k-10+r),2,dim);
        }
        for(const [z,d,c]of [[x,l,blue],[y,r,mint]]){
          C(z,38+d*32,7,c,ink,2);W(z,187,d+" m",c,19);
          if(tested){
            const f=min(1,phase*2),g=max(0,phase*2-1),side=z<240?-1:1;
            // Bisect each hanging segment, then compare the opposing weights.
            const p=38+16*d;
            for(const y of [38+16*d*f,38+16*d*(2-f)])
              L(z-8,y,z+8,y,gold,2);
            if(f===1){
              C(z,p,5,gold,bg,2);
              const h=z+18*side;
              if(g>.05)A(h,p,h,p+13*d*g,c,3);
              W(z+52*side,p,d*10+" N",c,19);
            }
          }
        }
        if(!tested){
          C(240,38,10,bg,gold,3);
          L(224,38,256,38,gold,2);
          for(const d of [-1,1]){
            P([[240+d*12,33],[240+d*17,38],[240+d*12,43]],gold,2);
            P([[233,105+d*10],[240,105+d*17],[247,105+d*10]],ink,2);
          }
          L(240,88,240,122,ink,2);C(240,105,6,gold,bg,2);
        }
        if(tested&&phase>.5){
          const g=2*phase-1;
          if(l!==r)A(240,20,240+35*(r-l)*g,20,gold,3);
          else C(240,20,8*g,"none",gold,3);
        }
      }
    };
  });

  kit.field("force-table","導槽中的測力環",v=>{
    const [a,b,c]=[[7,4,4],[2,10,6],[3,7,-3]][v],x=a-b;
    const load=(p,q)=>[(x*p+c*q)/hypot(p,q),abs(x*q-c*p)/hypot(p,q)];
    // The second dial lies normal to the slot. Its positive ray follows
    // the force applied to the wall (opposite the contact force on the ring).
    const dial=(p,q)=>{
      const s=(x*q-c*p<0?-1:1)/hypot(p,q);
      return [q*s,p*s];
    };
    return {
      prompt:"俯視水平力盤。測力環在盤面內受向右 "+a+" N、向左 "+b+" N 和"+(c>0?"向上 ":"向下 ")+abs(c)+" N。用光滑直槽限制運動。讓環沿槽方向合力為零，並標出槽壁承受的正向力。",
      hint:"先合成三個力。槽壁只能推向垂直導槽的方向，不能消掉沿槽分量。哪個格點和原點連線後剛好垂直合力？",
      why:"只靠光滑導槽也能令圓環平衡。若有一股水平力微微變大，圓環會沿槽滑向哪一端？",
      axes:[{label:"槽孔 x",choices:range(11,-5),rail:true,start:5},{label:"槽孔 y",choices:range(5,1),start:3},{label:"槽壁力（N）",choices:range(13),rail:true,start:3}],
      gesture:"在左盤上半部旋轉導槽並扣入格點。右盤會跟著轉，沿垂直槽壁的虛線拉出環施在槽壁上的力，每格 1 N。",action:"鎖槽",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[p,q]=g?.values||z;
        if(u>=43&&u<=246&&w>=6&&w<=103)
          return [[0,tick((x-65)/16,10)],[1,tick((84-y)/16,4)]];
        const [dx,dy]=dial(p,q);
        if(hypot(u-365,w-88)>89||abs((u-365)*dy-(w-88)*dx)>27)return null;
        return [2,tick(abs((x-365)*dx+(y-88)*dy)/5.5,12)];
      },
      judge([p,q,n]){
        const [t,s]=load(p,q),ok=close(t,0)&&close(s,n);
        return [ok,"指向槽孔的分力 "+fmt(t)+" N，槽壁力 "+fmt(s)+" N。"+(ok?"槽壁剛好承受整個合力。":!close(t,0)?"轉動導槽，讓沿槽分量消失。":"把測力計標在合力大小。")];
      },
      motion:{ms:3450,labels:["先合兩股水平力","畫出外力合力","投影到導槽上"]},
      draw({R,L,W,C,A,mint,gold,bg,dim,ink,blue,steel},[p,q,n],tested,phase=1){
        for(const i of range(11,-5))L(145+16*i,20,145+16*i,180,steel,1);
        for(const j of range(11,-5))L(65,100+16*j,225,100+16*j,steel,1);
        const u=145+16*p,w=100-16*q;
        L(290-u,200-w,u,w,dim,13);L(290-u,200-w,u,w,bg,6);
        C(u,w,7,mint,ink,2);
        A(145,100,145+a*10,100,blue,2.5);A(145,100,145-b*10,100,blue,2.5);A(145,100,145,100-c*10,blue,2.5);
        const [dx,dy]=dial(p,q),at=d=>[365+5.5*d*dx,88+5.5*d*dy];
        C(365,88,76,bg,dim,2);
        L(365-60*dy,88+60*dx,365+60*dy,88-60*dx,steel,14);
        L(...at(-12),...at(12),dim,2,"3 3");
        for(const k of range(25,-12))C(...at(k),k%3?1.8:3,dim);
        if(n)A(365,88,...at(n),gold,3);
        C(...at(n),6,gold,ink,2);
        if(tested){
          const [t,f]=load(p,q),h=145+10*x,b=100-10*c;
          const g=max(0,phase*2-1),k=hypot(p,q);
          if(phase<.5){
            const i=min(1,4*phase),j=max(0,4*phase-1);
            L(145,100,145+10*x*i,100,gold,3);L(h,100,h,100-10*c*j,gold,2);
            C(145+10*x*i,100-10*c*j,5,gold,bg,1);
          }else{
            A(145,100,h,b,gold,3);
            // Project the force tip onto the groove along its normal.
            const a=145+10*t*p/k,y=100-10*t*q/k;
            L(h,b,h+g*(a-h),b+g*(y-b),mint,2.5,"4 3");
            C(h+g*(a-h),b+g*(y-b),4,ink);
            if(g===1&&abs(t)>.01)A(145,100,a,y,ink,2);
            const point=at(f*g);
            L(365,88,...point,mint,3);
            C(...point,7,"none",mint,2.4);
          }
        }
        C(145,100,7,bg,ink,2);
        W(365,183,n+" N",gold,19);
      }
    };
  });

  kit.field("spring-series-parallel","第二根彈簧何時受力",v=>{
    const [x,y,p,q]=[[5,9,9.5,19.5],[7,9,13,19],[1,4,1,11.5]][v];
    const load=(g,k,d)=>d+k*max(d-g,0)/100;
    const Y=d=>108+6*d;
    return {
      prompt:"第一根彈簧 100 N/m，第二根並聯但掛鉤留有空隙。水平板緩慢下降 "+x+"、"+y+" cm 時，總張力各為 "+p+"、"+q+" N。復原間隙和第二根的彈簧常數。",
      hint:"先扣掉第一根彈簧提供的張力。板下降量超過空隙後，第二根才伸長。第二根兩次受力的差能告訴你什麼？",
      why:"一根晚一些才加入的彈簧，會使拉力和位移的圖線在哪裡改變斜率？只測一次總張力，有辦法分辨空隙與軟硬嗎？",
      axes:[{label:"間隙（cm）",choices:range(8,1),rail:true,start:2},{label:"第二根（N/m）",choices:range(6,50,50),start:1}],
      gesture:"把右架的彈簧拖到水平板剛好碰到掛鉤的位置。也能拉板改變接觸時機。左尺兩記號是給定的量測位置。",action:"緩拉",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y);
        const col=tick((u-306)/64,2),row=w>100?1:0;
        const rack=abs(u-306-64*col)<31&&abs(w-57-86*row)<38;
        const gap=tick((y-Y(1))/6,7);
        if(rack){
          const spring=col+3*row;
          if(x<=239&&x>=12&&y>=90&&y<=177)return [[0,gap],[1,spring]];
          return [1,spring];
        }
        if(u>=7&&u<=240&&w>=92&&w<=176)return [0,gap];
        return null;
      },
      judge([g,k]){
        const a=load(g,k,x),b=load(g,k,y),ok=close(a,p)&&close(b,q);
        return [ok,"總張力依序為 "+fmt(a)+"、"+fmt(b)+" N。"+(ok?"兩次負載都吻合。":a===x&&b===y?"第二根還沒受力。":"比較第二根的增力和它真正伸長的距離。")];
      },
      motion:{ms:3200,mid:x/y,labels:["看清掛鉤間隙","記錄第一個張力","檢查第二次增力"]},
      draw({S,R,L,C,W,ink,mint,gold,blue,steel,bg,dim},[g,k],tested,phase=1){
        // The setup shows first contact. It is the displacement at
        // which the second spring takes up the slack, still at zero load.
        const d=tested?phase*y:g;
        const plate=Y(d),h=86+6*max(0,d-g),tip=86+6*(d-g);
        L(30,22,235,22,steel,6);S(80,26,80,plate-1,10,9,blue);S(184,26,184,h-10,8,6+k/60,mint);
        L(184,h-10,184,h,ink,2);L(166,h,202,h,ink,4);
        for(const s of [-1,1]){L(184+22*s,tip,184+14*s,tip,gold,5);L(184+22*s,tip,184+22*s,plate,gold,3);}
        R(39,plate,190,11,steel,ink,2);
        W(127,45,g+" cm",gold,19);
        // Show just the unclosed gap, not the entire travel of the plate.
        if(tip<h){
          L(217,tip,217,h,dim,1.8);
          for(const y of [tip,h])L(211,y,223,y,gold,2);
        }
        L(22,Y(0),22,Y(9),dim,1.6);L(22,Y(0),22,plate,blue,3);
        for(const i of range(10))L(18,Y(i),26,Y(i),dim,1.3);
        for(const a of [x,y])L(12,Y(a),35,Y(a),ink,2.3);
        C(22,plate,4,blue);
        if(!tested){
          L(39,Y(0),229,Y(0),dim,1.4,true);
          C(165,h,4,gold,ink,1);C(203,h,4,gold,ink,1);
        }
        if(tested){
          const current=Number(load(g,k,d).toFixed(2));
          W(136,186,phase===1?fmt(load(g,k,x))+" / "+current+" N":Number(d.toFixed(2))+" cm · "+current+" N",ink,19);
        }
        for(const i of range(6)){
          const x=306+i%3*64,h=i<3?57:143;
          R(x-28,h-35,56,71,bg,(i+1)*50===k?mint:steel,5);
          S(x,h-28,x,h+4,4,6+(i+1)*.85,(i+1)*50===k?mint:dim);
          W(x,h+20,50*(i+1),ink,19);
        }
      }
    };
  });

  kit.field("contact-pressure","環形印章的墨帶",v=>{
    const [force,width,p]=[[80,2,15.9],[44,1,12.7],[60,4,4.8]][v];
    const pressure=(r,s)=>10*force/(PI*(s*s-r*r));
    const edge=(r,t)=>[141+10*r*cos(t),100+10*r*sin(t)];
    return {
      prompt:"垂直以 "+force+" N 總力蓋章，只有環形面著紙且均勻受力。做出寬 "+width+" cm 的墨帶，平均壓力 "+p+"±0.05 kPa。內外兩圈都以半徑標記。",
      hint:"墨帶寬度等於半徑差。著墨面積要從外圓面積扣掉內圓面積。兩圈同時往外移而寬度不變，壓力會怎樣？",
      why:"同樣寬度的環，外徑較大時接觸面積也較大。如果改成實心圓印章，保持外徑和力不變，平均壓力會如何改變？",
      axes:[{label:"內半徑（cm）",choices:range(8),rail:true,start:2},{label:"外半徑（cm）",choices:range(7,2),rail:true,start:2}],
      gesture:"拖左側金色內圈和右側綠色外圈，改變蓋印範圍。",action:"試印",
      aim(x,y,z,g){
        const inside=from(g,x,y)[0]<141,r=hypot(x-141,y-100)/10;
        return inside?[0,tick(r,7)]:[1,tick(r-2,6)];
      },
      judge([r,s]){
        if(r>=s)return [false,"內圈不能比外圈大或相等。"];
        const a=pressure(r,s),ok=s-r===width&&abs(a-p)<=.05000001;
        return [ok,"墨帶寬 "+(s-r)+" cm，平均壓力 "+fmt(a)+" kPa。"+(ok?"印跡和壓力都吻合。":s-r!==width?"先對準兩圈的半徑差。":"保留寬度，一起調整兩圈。")];
      },
      motion:{ms:3000,labels:["量內外兩個半徑","掃出著墨面積","比對整圈壓力"]},
      draw({C,L,R,W,P,gold,mint,blue,bg,ink,steel,red},[r,s],tested,phase=1){
        C(141,100,10*s,s>r?steel:bg,s>r?mint:red,2);
        C(141,100,10*r,s>r?bg:"none",gold,2);
        L(141,100,...edge(r,PI),gold,2);L(141,100,...edge(s,0),mint,2);
        C(...edge(r,PI),7,gold,ink,2);C(...edge(s,0),7,mint,ink,2);
        W(271,56,r+" cm",gold,19);W(271,144,s+" cm",mint,19);
        R(307,28,151,144,bg,ink,5);
        if(tested){
          // Construct the footprint before applying the full load.
          const u=min(1,phase/.8),theta=i=>-PI/2+2*PI*u*i/64;
          const arc=d=>range(65).map(i=>[382+8*d*cos(theta(i)),100+8*d*sin(theta(i))]);
          if(s>r){
            P([...arc(s),...arc(r).reverse()],blue,1.5,blue,true);
            L(382+8*r*cos(theta(64)),100+8*r*sin(theta(64)),382+8*s*cos(theta(64)),100+8*s*sin(theta(64)),ink,2);
            if(u===1)W(382,184,phase===1?fmt(pressure(r,s))+" kPa":force+" N",ink,19);
          }else{
            P(arc(r),gold,3);P(arc(s),red,2);
            if(u===1){L(355,73,409,127,red,3);L(355,127,409,73,red,3);}
          }
        }
      }
    };
  });

  kit.field("impulse","彎管收到的反作用衝量",v=>{
    const [px,py]=[[3,-3],[4,4],[2,-3.46]][v];
    const reaction=(a,n)=>[n*(1-cos(rad(a))),-n*sin(rad(a))];
    const tip=(u,r)=>[303+r*cos(rad(u)),100-r*sin(rad(u))];
    return {
      prompt:"俯視固定光滑彎管。每球 0.25 kg，向右以 4 m/s 入管，轉向時速率不變。以右、上為正，調出口和球數，讓彎管收到的衝量分量依序為 "+px+"、"+py+" N·s，各容許 0.01 N·s。",
      hint:"每球離開前後動量大小相同。彎管給球的是末動量減初動量。現在要量的是球給彎管的衝量。",
      why:"速率不變仍有衝量，因為動量有方向。若球都原路折返，每顆球能給彎管多少水平衝量？",
      axes:[{label:"出口方向（°）",choices:range(11,-150,30),rail:true,start:6},{label:"球數",choices:range(6,1),start:1}],
      gesture:"在左邊料匣裝球，沿圓弧拖動彎管出口。",action:"送球",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<172)return [1,tick((156-y)/22,5)];
        return [0,tick(atan2(100-y,x-303)*6/PI+5,10)];
      },
      judge([a,n]){
        const [x,y]=reaction(a,n),ok=abs(x-px)<=.01000001&&abs(y-py)<=.01000001;
        return [ok,"管收到的衝量分量為 "+fmt(x)+"、"+fmt(y)+" N·s。"+(ok?"兩分量都正確。":y*py<=0?"先讓球離開時的上下分量與目標反向。":"比較分量的比例來調方向，再用球數調大小。")];
      },
      motion:{ms:4050,labels:["小球向右入管","累加彎管衝量","比較出入口動量"]},
      draw({L,C,R,A,P,W,mint,gold,ink,dim,steel,bg,blue},[a,n],tested,phase=1){
        const sent=tested?n*phase:0,count=min(n-1,Math.floor(sent)),left=tested?n-1-count:n;
        R(26,24,46,152,bg,steel,5);
        for(let i=0;i<6;i++)C(49,156-22*i,8,i<left?gold:bg,i<left?ink:dim,1.5);
        W(122,47,n+" ×",gold,19);A(95,100,151,100,gold,3);
        C(303,100,78,"none",steel,2);for(let t=-150;t<=150;t+=30)C(...tip(t,78),3,dim);
        // Equal entrance and exit tangents meet at the dial centre.
        // A circular bend keeps even the sharpest turn wider than the bore.
        const end=tip(a,78),theta=rad(a),r=a?78*cos(theta/2)/sin(theta/2):0;
        const pos=u=>a?[225+r*sin(theta*u),100-r*(1-cos(theta*u))]:[225+156*u,100];
        const line=range(33).map(i=>pos(i/32));
        for(const [c,w]of [[steel,17],[bg,10]]){
          L(174,100,225,100,c,w);P(line,c,w);
        }
        C(...end,8,mint,ink,2);W(427,99,a+"°",mint,19);
        if(tested){
          // Traverse the straight entrance and curved tube at constant speed.
          const len=a?r*theta:156,at=(51+len)*(sent-count);
          const u=max(0,(at-51)/len),h=u*theta;
          const [p,q]=at<51?[174+at,100]:pos(u);
          const [tx,ty]=reaction(a,count),x=tx+1-cos(h),y=ty-sin(h);
          A(p,q,p+16*cos(h),q-16*sin(h),gold,2);C(p,q,5,gold,ink,1.5);
          C(108,152,4,ink);
          if(hypot(x,y)>.05)A(108,152,108+6*x,152-6*y,blue,3);
        }
      }
    };
  });

  kit.field("skateboard-push","三人接力推板",v=>{
    const [d,t,goal]=[[2,4,4],[3,4,6],[2,3,5]][v];
    const run=(j,k)=>{
      const u=j/40,meet=d/u,x=-u*t,back=u-k/40,w=k/80;
      return {meet,x,y:d+back*(t-meet),z:d+w*(t-meet),back,w};
    };
    const X=x=>210+19*x;
    return {
      prompt:"甲乙在原點，丙在右 "+d+" m，三人質量 40、40、80 kg，均靜止。甲乙瞬間互推，乙向右滑到丙再互推。地面光滑。調兩次衝量，讓 "+t+" s 時乙回原點、丙到 "+goal+" m。",
      hint:"第一次給乙的動量決定他多久遇到丙。第二次推開後，乙減少的動量等於丙得到的動量。別忘了兩人只剩下相遇後的時間。",
      why:"三人水平總動量始終是零。當乙回到原點，能不算兩次互推的細節，直接從丙的位移推回甲在哪裡嗎？",
      axes:["甲乙（N·s）","乙丙（N·s）"].map(label=>({label,choices:range(7,20,20),rail:true,start:4})),
      gesture:"把兩組手掌向外拉，分別設定每對收到的衝量大小。",action:"接力",
      aim(x,y,z,g){
        const i=from(g,x,y)[0]<240?0:1;
        return [i,tick(abs(x-120-240*i)/13-1,6)];
      },
      judge([j,k]){
        const {meet,x,y,z,back,w}=run(j,k);
        if(meet>=t)return [false,"乙要 "+fmt(meet)+" s 才遇到丙。第一次互推要更強。"];
        if(back>=w)return [false,"第二次之後乙仍不慢於丙，兩人無法分開。增大第二次衝量。"];
        if(y<=x)return [false,"乙折返太快，又追上了甲。降低第二次衝量。"];
        const ok=close(y,0)&&close(z,goal);
        return [ok,"乙在 "+fmt(meet)+" s 遇到丙。最後乙在 "+fmt(y)+" m、丙在 "+fmt(z)+" m。"+(ok?"兩個位置都吻合。":"先利用三人質心不動推回甲的位置。")];
      },
      motion:{ms:3650,labels:["甲乙互推","檢查相遇時機","核對三人位置"]},
      draw({R,W,C,L,A,blue,mint,gold,ink,steel,dim,bg},[j,k],tested,phase=1){
        for(const [c,m,n,a,b]of [[120,j,1,blue,mint],[360,k,2,mint,gold]]){
          const s=.65*m;
          L(c-92,45,c+92,45,steel,3);C(c,45,5,ink);
          for(const [f,h]of [[-1,a],[1,b]]){
            const x=c+f*s;
            A(c,45,x,45,h,3);R(x-8,32,16,27,h,ink,4);
            for(let i=-1;i<=1;i++)L(x+5*i,23+3*abs(i),x+5*i,39,h,4);
          }
          W(c,79,m+" N·s",ink,19);
        }
        const {meet,x,y,z,back,w}=run(j,k);
        // Never advance a failed trial through the next unmodelled collision.
        const u=j/40,stop=meet>=t?t:back>=w?meet:y<=x?(back*meet-d)/(back+u):t;
        const time=!tested?0:meet>=t?phase*t:phase<.5?2*phase*meet:meet+(2*phase-1)*(stop-meet);
        const dt=max(0,time-meet),z1=-u*time,z2=u*min(meet,time)+back*dt,z3=d+w*dt;
        L(21,153,459,153,dim,3);L(210,105,210,166,dim,2,"4 4");L(X(goal),105,X(goal),166,gold,2,"4 4");
        for(const [p,c,i]of [[z1,blue,0],[z2,mint,1],[z3,gold,2]]){
          const y=142-14*i,x=X(p);
          if(x<31||x>449)A(x<31?57:423,y,x<31?18:462,y,c,3);
          else{R(x-11,y-4,22,8,c,ink,3);C(x-6,y+6,2,c);C(x+6,y+6,2,c);}
        }
        W(210,176,"0",ink,19);W(X(goal),176,goal+" m",gold,19);
        if(tested){
          W(78,176,fmt(time)+" s",mint,19);
          if(close(time,meet))C(X(d),121,16,"none",gold,2);
        }
      }
    };
  });

  kit.field("potential","跨得過中間的山嗎",v=>{
    const [start,k]=[[3,4.5],[7,3],[3,7.5]][v];
    const heights=[10,7,4,1,4,7,4,1,4,7,10];
    const potential=x=>(heights[Math.floor(x)]+heights[Math.ceil(x)])/2;
    const E=potential(start)+k,X=x=>47+39*x,Y=u=>161-13*u;
    const reachable=x=>potential(x)===E&&heights.every((h,i)=>i<min(x,start)||i>max(x,start)||h<=E);
    // On each linear part of U, acceleration is constant. A common
    // sqrt(2/m) in the speed cancels when normalizing each leg's time.
    const stops=range(21,0,.5).filter(reachable);
    const leg=(a,b)=>{
      const segments=[];
      const step=.5*Math.sign(b-a);
      let total=0;
      for(let j=a;j!==b;j+=step){
        const v=sqrt(E-potential(j)),w=sqrt(E-potential(j+step)),dt=1/(v+w);
        segments.push({j,v,w,t:total,dt});total+=dt;
      }
      return f=>{
        if(f<=0)return [a,E-potential(a)];
          if(f>=1)return [b,E-potential(b)];
          const seg=segments.find(s=>s.t+s.dt>=f*total)||segments.at(-1);
        const {j,v,w,t,dt}=seg,u=max(0,min(1,(f*total-t)/dt));
        const speed=v+(w-v)*u;
        return [j+step*u*(v+speed)/(v+w),speed*speed];
      };
    };
    const right=leg(start,stops[1]),left=leg(stops[1],stops[0]);
    return {
      prompt:"圖為質點的位能 U(x)，折線段間線性變化。從 x＝"+start+" m 以動能 "+k+" J 向右出發，無耗散。標出這次運動的最左與最右折返位置。",
      hint:"先從出發點讀出位能，加上初動能。折返時動能為零。若水平能量線有多個交點，沿途有沒有碰到位能更高、不能通過的區段？",
      why:"同一總能量下，可到達的範圍還會受出發點影響。提高初動能後，哪兩段原本分開的範圍能連起來？",
      axes:["最左（m）","最右（m）"].map((label,i)=>({label,choices:range(21,0,.5),rail:true,start:i?14:4})),
      gesture:"在位能折線上按住一點，拉到另一點，畫出可能的折返區間。兩環可分別移動。比較兩端高度，也別漏看中間的山。",action:"放行",
      aim(x,y,[a,b],g){
        const [p,q]=g?.values||[a,b],[u,w]=from(g,x,y);
        const distance=(u,w,z)=>hypot(X(z)-u,Y(potential(z))-w);
        const closest=(u,w)=>range(21).reduce((i,j)=>distance(u,w,j/2)<distance(u,w,i/2)?j:i,0);
        const i=closest(u,w),j=closest(x,y);
        if(distance(u,w,i/2)>23)return null;
        const l=distance(u,w,p),r=distance(u,w,q);
        if(min(l,r)<16)return [l<r||l===r&&x<X(p)?0:1,j];
        if(hypot(x-u,y-w)<7)return [abs(i-2*p)<abs(i-2*q)?0:1,i];
        return [[0,min(i,j)],[1,max(i,j)]];
      },
      judge([a,b]){
        const ok=a<start&&b>start&&reachable(a)&&reachable(b);
        return [ok,"總能量 "+E+" J，兩環位能 "+potential(a)+"、"+potential(b)+" J。"+(ok?"兩處動能都恰為零，途中沒有能障擋住。":a>=start||b<=start?"兩環需分居出發點左右。":potential(a)!==E||potential(b)!==E?"移動兩環到動能剛好用盡處。":"途中還隔著更高的位能，試縮小範圍。")];
      },
      motion:{ms:3900,labels:["讀出總能量","追到右側折返點","沿原路往左找"]},
      draw({L,C,P,A,W,dim,gold,mint,blue,ink,steel,bg},[a,b],tested,phase=1){
        for(const i of range(11)){L(X(i),31,X(i),161,steel,1);if(i%2===0)W(X(i),180,i,dim,19);}
        for(const u of [1,4,7,10]){L(47,Y(u),437,Y(u),steel,1);W(23,Y(u),u,dim,19);}
        W(67,13,"U (J)",dim,19);W(462,180,"m",dim,19);
        P(heights.map((u,i)=>[X(i),Y(u)]),ink,2.5);
        C(X(start),Y(1),5,ink,bg,1);A(X(start)+5,Y(1),X(start)+34,Y(1),ink,2);
        if(!tested){
          const h=Y(potential(a));
          L(X(a),h,X(b),h,mint,1.6,true);
          L(X(b),h,X(b),Y(potential(b)),blue,1.6,true);
          for(let i=0;i<=20;i++)C(X(i/2),Y(potential(i/2)),1.9,ink);
        }
        if(tested){
          const [x,k]=phase<=.5?right(2*phase):left(2*phase-1);
          L(47,Y(E),437,Y(E),gold,1.5,"6 4");
          L(X(phase<=.5?start:x),Y(E),X(phase<=.5?x:stops[1]),Y(E),gold,3);
          L(X(x),Y(E),X(x),Y(E-k),gold,2);
          C(X(x),Y(E-k),5,gold,bg,1);
          W(240,15,"K = "+fmt(k)+" J",gold,19);
        }
        for(const [x,c]of [[a,mint],[b,blue]])C(X(x),Y(potential(x)),8,"none",c,3);
      }
    };
  });

  kit.field("hydroelectric-power","水位下降時的末班電力",v=>{
    const [h,e,p]=[[10,25.6,96],[12,25.2,144],[8,22,48]][v];
    const run=(z,t)=>{
      const V=100*(h-z);
      return {flow:V/t,E:.008*V*(h+z)/2,end:8*V*z/t};
    };
    const X=t=>277+t*.41,Y=h=>164-11*h;
    const dial=(i,r)=>[203+r*cos(rad(-225+270*i/14)),96+r*sin(rad(-225+270*i/14))];
    return {
      prompt:"水庫水平面積 100 m²，初水頭 "+h+" m。等流量放水，無補水，尾水位固定。效率 80%，水密度 1000 kg/m³，g＝10 m/s²。共發電 "+e+" MJ，停機前功率須為 "+p+" kW。",
      hint:"用水面積乘水位下降量求水量。算總發電量要用平均水頭，但停機前功率要用最後水頭。由流量反推時間。",
      why:"等流量不代表等功率。若想在水位下降時維持固定輸出，流量要如何調整？",
      axes:[{label:"末水頭（m）",choices:range(h-1,1),rail:true,start:h/2-1},{label:"時間（s）",choices:range(15,50,25),rail:true,start:2}],
      gesture:"在水庫壁調停機浮標，再轉動中央計時器。一次只改一項，比較右圖斜率與流量。",action:"放水",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y);
        if(u>=14&&u<=142&&w>=Y(h)-6&&w<=166)return [0,tick((153-y)/11,h-2)];
        if(abs(hypot(u-203,w-96)-48)>25||w>155||hypot(x-203,y-96)<13)return null;
        const start=(g?.values||z)[1]/25-2;
        if(hypot(x-u,y-w)<4)return [1,start];
        const dist=i=>{const [a,b]=dial(i,48);return hypot(a-x,b-y);};
        return [1,range(15).reduce((p,i)=>dist(i)<dist(p)?i:p,0)];
      },
      judge([z,t]){
        const {flow,E,end}=run(z,t),ok=close(E,e)&&close(end,p);
        return [ok,"流量 "+fmt(flow)+" m³/s，發電 "+fmt(E)+" MJ，末功率 "+fmt(end)+" kW。"+(ok?"總量和末功率都吻合。":!close(E,e)?"先調末水位改變可用能量。":"保留末水位，用放水時間改變流量。")];
      },
      motion:{ms:3300,labels:["從最高水位放水","標出平均水頭","比較末功率和總電量"]},
      draw({R,C,L,P,W,dim,steel,blue,mint,gold,ink,bg},[z,t],tested,phase=1){
        const x=X(t),y=Y(z),now=tested?h-(h-z)*phase:z;
        R(19,Y(h),112,164-Y(h),steel);R(19,Y(now),112,164-Y(now),blue);
        P([[19,23],[19,164],[131,164],[131,23]],dim,5);
        L(19,Y(h),131,Y(h),ink,2,"4 4");W(74,181,Number(now.toFixed(2))+" m",blue,19);
        for(let i=1;i<h;i++)L(24,Y(i),35,Y(i),ink,1.5);
        C(130,y,8,mint,ink,2);L(110,y,130,y,ink,2);
        const j=t/25-2;
        C(203,96,53,bg,dim,2);
        for(let i=0;i<=14;i++)L(...dial(i,41),...dial(i,51),i<=j?mint:dim,2.5);
        L(203,96,...dial(j,47),mint,3);C(...dial(j,47),6,mint,ink,1.5);C(203,96,5,ink);
        if(tested)L(203,96,...dial(-2+(j+2)*phase,36),ink,2.5);
        W(203,176,t+" s",mint,19);
        if(!tested)W(203,17,fmt(run(z,t).flow)+" m³/s",ink,19);
        for(const i of range(h+1))L(277,Y(i),441,Y(i),steel,1);
        for(let i=0;i<=400;i+=50)L(X(i),164,X(i),171,dim,1.5);
        L(277,Y(h),x,y,blue,3);C(x,y,6,mint,ink,2);L(x,y,x,164,mint,1.5,"3 4");
        W(277,184,"0",dim,19);W(435,184,"400 s",dim,19);
        if(tested){
          const {flow}=run(z,t),k=X(t*phase),a=Y((h+z)/2);
          const energy=.008*flow*phase*t*(h+now)/2;
          P([[277,164],[277,Y(h)],[k,Y(now)],[k,164]],steel,1,steel,true);
          L(277,Y(h),k,Y(now),blue,3);C(k,Y(now),6,mint,ink,1.5);
          if(phase>=.5){L(277,a,x,a,gold,2,"5 4");L(38,a,117,a,gold,2);}
          W(266,14,fmt(energy)+" MJ",gold,19);
          W(398,14,fmt(8*flow*now)+" kW",mint,19);
        }
      }
    };
  });

  kit.field("centripetal","旋轉艙的雙探頭",v=>{
    const [outer,inner]=[[8,6],[6.4,5.12],[9.8,5.88]][v];
    const sensors=(r,w)=>[r*w*w,(r-2)*w*w];
    const point=(r,a)=>[169+12*r*cos(a),172-12*r*sin(a)];
    return {
      prompt:"俯視等速旋轉艙。兩個加速度探頭固定在同一根徑向桿，相距 2 m。調桿長和角速度，讓外、內探頭向心加速度分別為 "+outer+"、"+inner+" m/s²。",
      hint:"兩探頭每秒轉過的角度相同。把兩個向心加速度相減，先用已知的半徑差求角速度，再定外探頭位置。",
      why:"同一艙裡不同半徑有不同的向心加速度。若希望兩探頭讀值更接近但外探頭讀數不變，應該怎樣調整？",
      axes:[{label:"外半徑（m）",choices:range(9,4),rail:true,start:2},{label:"角速度（rad/s）",choices:range(14,.5,.1),rail:true,start:4}],
      gesture:"拉內探頭，兩探頭會保持間距沿臂滑動。沿外圈刻度拖動藍色圓點只調轉角。平面圖上也能抓外探頭，同時調半徑和轉角。",action:"轉一秒",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[r,w]=g?.values||z;
        const dist=d=>{const [a,b]=point(d,w);return hypot(a-u,b-h);};
        const angle=[1,tick((atan2(max(0,172-y),x-169)-.5)*10,13)];
        const d=dist(r),k=dist(r-2);
        if(dist(13)<=min(21,d,k))return angle;
        if(k<d&&k<23){
          // Radial motion of the inner sensor must carry the outer one
          // by the same distance, without changing angular speed.
          const along=((x-u)*cos(w)+(h-y)*sin(w))/12;
          return [0,tick(r-4+along,8)];
        }
        if(d>23)return null;
        if(hypot(x-u,y-h)<4)return [0,r-4];
        return [[0,tick(hypot(x-169,172-y)/12-4,8)],angle];
      },
      judge([r,w]){
        const [a,b]=sensors(r,w),ok=close(a,outer)&&close(b,inner);
        return [ok,"外探頭 "+fmt(a)+" m/s²、內探頭 "+fmt(b)+" m/s²。"+(ok?"兩支讀值都吻合。":!close(a-b,outer-inner)?"先改一秒轉角，讓兩支讀值的差符合要求。":"保持角速度，改變半徑使兩支讀值一起移動。")];
      },
      motion:{ms:2750,labels:["兩探頭對準零度","比較半秒的弧長","核對向心加速度"]},
      draw({L,P,C,A,W,ink,gold,mint,dim,blue,steel,bg},[r,w],tested,phase=1){
        // Radius marks are in metres. The rim is graduated in tenths
        // of a radian for this one-second sweep.
        for(let j=4;j<=12;j++)L(...point(j,0),169+12*j,179,dim,1.5);
        P(range(55).map(j=>point(13,1.84*j/54)),steel,2);
        for(let j=5;j<=18;j++)L(...point(j%5?12.65:12.4,j/10),...point(13.25,j/10),dim,1.5);
        C(...point(13,w),6,blue,ink,1.3);
        L(169,172,...point(r,0),dim,2,"4 4");
        const a=tested?phase*w:w;
        L(169,172,...point(r,a),ink,4);C(169,172,7,steel,ink,2);
        if(!tested){
          for(let i=2;i<=12;i++)C(...point(i,w),2,ink);
          const mark=(d,x)=>{const [u,h]=point(d,w);return [u-x*sin(w),h-x*cos(w)];};
          L(...mark(r-2,13),...mark(r,13),gold,1.8);
          for(const d of [r-2,r])L(...mark(d,9),...mark(d,17),gold,1.6);
        }
        const accel=sensors(r,w);
        for(const [d,c,i]of [[r,mint,0],[r-2,gold,1]]){
          const [h,k]=point(d,a);
          P(range(41).map(j=>point(d,a*j/40)),c,2);C(h,k,7,c,bg,2);
          if(tested){
            const s=i?-12:12,x=h-s*sin(a),y=k-s*cos(a),size=3.5*accel[i];
            L(h,k,x,y,c,1.5);
            if(size<7)L(x,y,x-size*cos(a),y+size*sin(a),c,3);
            else A(x,y,x-size*cos(a),y+size*sin(a),c,2.5);
            W(391,110+i*36,fmt(accel[i])+" m/s²",c,19);
          }
        }
        W(391,35,r+" m",mint,19);W(391,68,w+" rad/s",ink,19);
      }
    };
  });

})(window.ProbeLab);
