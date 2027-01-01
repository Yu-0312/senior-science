/* After a confirmed sample or measured extremum. Read only the certified
   context. A demonstration is a manipulable proposal, never a grade. */
(function(kit){
  "use strict";
  const {axis,choice,line,rail,pad,handle}=kit.inquiry;
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,abs,min,max,sin,cos,sqrt,hypot,exp,round}=Math,rad=PI/180;
  const num=(x,n=2)=>String(+x.toFixed(n)),pm=(x,n=2)=>(+x.toFixed(n)>0?"+":"")+num(x,n);
  const list=(end,f)=>Array.from({length:end+1},(_,k)=>f(k));
  const point=(x,y,r,t)=>[x+r*cos(t),y+r*sin(t)];
  const curve=(n,f)=>list(n,i=>f(i/n));
  const grid=(n,m,f)=>list(n,i=>list(m,j=>[...f(i,j),i,j])).flat();
  const equal=(x,y,d=0)=>abs(x-y)<=d+1e-8;
  function dot(x,y,col=ink,d=4){C(x,y,d,col,bg,1);}
  function port(x,y,col=ink){C(x,y,5,bg,col,2);C(x,y,1.5,col);}
  function strip(x,y,u,v,n,major=5,h=7){
    const dx=u-x,dy=v-y,D=h/(hypot(dx,dy)||1);
    L(x,y,u,v,dim,1.5);
    for(let k=0;k<=n;k++){
      const a=x+k*dx/n,b=y+k*dy/n,z=k%major?D*.5:D;
      L(a,b,a-dy*z,b+dx*z,dim,1.4);
    }
  }

  kit.consequence.add("coulomb","彈簧懸球偏向哪裡？",c=>{
    const q=c.sample,d=[6,5,8][c.round],weight=[5,6,4][c.round],F=90*q/(d*d);
    const angle=i=>5*i-70,alpha=Math.atan2(F,weight)/rad,tension=hypot(weight,F);
    const at=(i,j)=>point(256,36,6.4*(10+j),PI/2-angle(i)*rad);
    const paper=grid(28,14,at);
    const angleText=i=>pm(angle(i))+"°",length=j=>10+j+" cm";
    return {
      ask:"左球帶 "+pm(q)+" µC，跟著右方的 +1 µC 懸球等高移動，球心距固定 "+d+" cm。懸球重 "+weight+" N。拖懸球預測平衡位置。彈簧原長 10 cm，每牛頓伸長 1 cm，取最近的角度和長度。",
      hint:"沿用量測的正負號。水平力是 90q/r² 牛頓，r 用公分。彈簧要同時平衡水平力和重量。角度看分量比，伸長看合力大小。",
      axes:[axis("偏離鉛直向右",28,14,angleText),axis("彈簧全長",14,0,length)],
      example:[round((alpha+70)/5),round(tension)],
      draw([i,j],t){
        const [x,y]=at(i,j),u=angle(i)*rad,left=x-d*6.4;
        W(92,19,pm(q)+" µC   ·   "+d+" cm",blue,18);W(389,19,"mg = "+weight+" N",ink,18);
        for(let k=0;k<=14;k+=2)P(list(28,n=>at(n,k)),steel,1.1);
        L(256,34,256,200,dim,1.5,true);
        for(let n=0;n<=28;n+=2)L(...at(n,0),...at(n,14),steel,1.2);
        R(225,27,62,9,steel,dim,2);port(256,36,ink);
        S(256,38,x,y,11,5,gold);
        L(left,y,x,y,blue,1.6,true);
        C(left,y,12,blue,ink,1.5);W(left,y-1,q>0?"+":"−",bg,19);
        C(x,y,14,gold,ink,1.8);
        const arrow=(theta,value,col)=>{
          const p=h=>point(x,y,h,theta);
          A(...p(15),...p(15+3.7*value),col,3);
        };
        A(x,y+17,x+3.7*F,y+17,blue,3);A(x+17,y,x+17,y+3.7*weight,ink,3);arrow(-PI/2-u,j,mint);
        W(126,222,angleText(i),gold,19);W(345,222,length(j),gold,19);
      },
      grips:()=>[pad(0,1,paper,gold)],
      live:([i,j])=>angleText(i)+"    "+length(j)+"    T = "+j+" N",
      judge([i,j]){
        const tilt=equal(angle(i),alpha,2.5),ok=tilt&&equal(j,tension,.5);
        return {ok,note:ok?"水平電力改變方向，重量仍朝下。彈簧長度反映的是兩力的合力。":
          angle(i)*F<=0?"先看左球的正負。右球帶正電，水平力會推還是拉？":
          !tilt?"從鉛直量起，偏角的正切是水平力除以重量。":
          "偏角對了。水平力和重量互相垂直，拉力大小要用平方和開根號。"};
      }
    };
  });

  kit.consequence.add("ohms","一組線圈，兩個抽頭",c=>{
    const match=c.anchor.x,load=[1.5,13.5,24][c.round],p=4,s=round(p*sqrt(load/match));
    const tap=i=>76+(i+1)*18,turns=i=>String(i+1);
    const seen=(i,j)=>load*((i+1)/(j+1))**2;
    return {
      ask:"換成有效值 12 V、內阻相同的交流源。把 "+load+" Ω 負載接上理想自耦變壓器。兩抽頭共用左端，拖上方輸入和下方輸出，重現量過的最高負載功率。匝比相同的接法都算。",
      hint:"用功率峰值找到電源需要看見的負載。從輸入端看，等效電阻是負載乘上輸入匝數與輸出匝數之比的平方。",
      axes:[axis("輸入匝數",17,12,turns),axis("輸出匝數",17,16,turns)],
      example:[p-1,s-1],
      draw([i,j],t){
        const a=tap(i),b=tap(j);
        W(59,18,"6 Ω",dim,17);W(248,18,"N₁ = "+(i+1),blue,19);W(413,18,"12 V ∿",ink,18);
        L(27,49,43,49,dim);S(43,49,79,49,4,5,ink);L(79,49,a,49,blue,3);
        P([[27,49],[27,118],[76,118]],dim,2.8);C(27,83,14,bg,blue,2);
        P(curve(20,u=>[17+20*u,83-5*sin(2*PI*(u+t))]),blue,2);
        R(70,112,340,20,steel,dim,5);
        for(let k=0;k<18;k++){
          const x=76+18*k;
          P(curve(12,u=>[x+18*u,118-18*sin(PI*u)]),ink,2.4);
          C(x+18,118,3,dim);
          if(k%3===2&&k!==j)W(x+18,148,k+1,dim,16);
        }
        P([[76,118],[76,223],[451,223],[451,215]],dim,2.8);
        L(b,183,451,183,gold,3);S(451,183,451,215,4,6,gold);
        A(a,49,a,115,blue,3);A(b,183,b,121,gold,3);
        port(76,118);dot(a,118,blue);dot(b,118,gold);
        for(let k=0;k<18;k++)for(const y of [49,183])C(tap(k),y,2.3,dim);
        W(35,151,"0",dim,16);W(165,207,"N₂ = "+(j+1),gold,18);
        W(366,207,load+" Ω",gold,18);
      },
      grips:()=>[rail(0,line(17,tap(0),49,tap(17),49),blue),rail(1,line(17,tap(0),183,tap(17),183),gold)],
      live:([i,j])=>"N₁ / N₂ = "+(i+1)+" / "+(j+1)+"    R = "+load+" Ω",
      judge([i,j]){
        const z=seen(i,j),ok=equal(z,match),power=144*z/(6+z)**2;
        const msg=ok?"匝數能一起放大，阻抗匹配仍成立。理想變壓器只改變電壓和電流的比例。":
          z<match?"電源看到的等效電阻小於峰值檔。增加輸入相對於輸出的匝數。":
          "電源看到的等效電阻偏大。比較兩端的匝數比，別把電阻比當成匝數比。";
        return {ok,note:msg+"  Rᵢₙ = "+num(z,3)+" Ω    P = "+num(power,4)+" W"};
      }
    };
  });

  kit.consequence.add("closed-circuit-emf","救援電池匣",c=>{
    const r=c.sample,I=[2.7,4,6][c.round],V=[9.6,14.7,20][c.round];
    const cell=j=>I/(j+1),volts=(i,j)=>(i+1)*(6-r*cell(j));
    const count=(i,j)=>(i+1)*(j+1);
    const meets=(i,j)=>cell(j)<=1.5+1e-8&&volts(i,j)>=V-1e-8;
    const X=i=>55+29*i,Y=j=>47+25*j,places=grid(7,6,(i,j)=>[X(i),Y(j)]);
    const series=list(7,i=>[X(i)+14,19]),parallel=list(6,j=>[20,Y(j)]);
    const best=places.filter(([,,i,j])=>meets(i,j)).sort((a,b)=>count(a[2],a[3])-count(b[2],b[3]))[0].slice(2);
    return {
      ask:"用相同的 6 V 電池供應 "+I+" A，端電壓至少 "+V+" V。每顆內阻 "+r+" Ω，每顆最多 1.5 A。移金色正極接片，選每列串聯的顆數。拉藍色負極排，接通並聯的各列。用最少的電池達標。",
      hint:"並聯分掉總電流，先算每顆分到的電流，再由單顆端電壓算整列。少一顆串聯時，能不能換成多一列並聯？",
      axes:[axis("每列串聯顆數",7,0,i=>String(i+1)),axis("並聯列數",6,0,j=>String(j+1))],
      example:best,
      draw([i,j],t){
        R(34,33,249,179,"#11273e",steel,8);
        const x=X(i)+14,y=Y(j),over=cell(j)>1.5;
        for(const [a,h]of series){L(a,h,a,h+10,steel,3);port(a,h,dim);}
        for(const [a,h]of parallel){L(a,h,34,h,steel,3);port(a,h,dim);}
        for(let row=0;row<=6;row++)for(let k=0;k<=7;k++){
          const a=X(k),h=Y(row),on=k<=i&&row<=j,col=on?mint:steel;
          R(a-12,h-8,21,16,on?"#175453":bg,col,3);
          R(a+9,h-3,2.6,6,col,"none",1);
          if(on){
            L(a-9,h,a-3,h,ink,1.5);L(a+1,h,a+7,h,gold,1.6);L(a+4,h-3,a+4,h+3,gold,1.6);
            if(k<i)L(a+11,h,a+17,h,ink,2.2);
          }
        }
        for(let row=0;row<=j;row++){
          const h=Y(row);
          L(31,h,43,h,blue,3);L(x-3,h,x,h,gold,2.5);
          L(X(0)-11,h+10,x-2,h+10,over?red:steel,1.8);
          dot(44+t*(x-46),h+10,over?red:mint,2.3);
        }
        L(31,19,31,y,blue,4);L(20,y,31,y,blue,4);
        L(x,19,x,y,gold,4);
        for(let r=0;r<=j;r++){dot(31,Y(r),blue,3);dot(x,Y(r),gold,3);}
        L(12,19,31,19,blue,3);L(x,19,x,9,gold,2.2);L(x,9,294,9,gold,2.2);
        W(45,18,"−",blue,21);W(298,16,"+",gold,19);
        W(383,26,"6 V   ·   "+r+" Ω",ink,17);
        W(383,66,(i+1)+" × "+(j+1)+" = "+count(i,j),mint,20);
        W(383,103,"I = "+I+" A",blue,18);
        W(383,133,"I₁ = "+num(cell(j),2)+" A",over?red:ink,18);
        W(383,173,over?"— V":num(volts(i,j),2)+" V",gold,20);
        W(383,210,"≥ "+V+" V",dim,17);
      },
      grips:()=>[rail(0,series,gold),rail(1,parallel,blue)],
      live:([i,j])=>(i+1)+" × "+(j+1)+"    I₁ = "+num(cell(j),3)+" A    "+(cell(j)>1.5?"— V":num(volts(i,j),3)+" V"),
      judge([i,j]){
        const ok=meets(i,j)&&count(i,j)===count(...best);
        return {ok,note:ok?"每列分擔電流，串聯補足電壓。這已是符合兩個條件的最少顆數。":
          cell(j)>1.5?"每顆分到的電流太大。串聯不會分掉電流，試著增加並聯列數。":
          !meets(i,j)?"負載一接上就掉壓。既能增加串聯顆數，也能讓每顆分到較小的電流。":
          "電流和電壓都合格。能否用較少的電池，改變每列長度和列數？"};
      }
    };
  });

  kit.consequence.add("kirchhoff","六路負載分給兩個電源",c=>{
    const R2=[4,8,24][c.round],load=[1,.15,12/R2,.25,12/c.sample,[1.6,.9,1.9][c.round]];
    const names=["R₁","L₁","R₂","L₂","R₃","L₃"],X=k=>43+79*k;
    const amps=v=>num(v)+" A";
    const total=(a,bus)=>a.reduce((s,d,k)=>s+(d===bus?load[k]:0),0);
    const delta=a=>abs(total(a,0)-total(a,1));
    const example=list(63,n=>names.map((_,i)=>(n>>i)&1)).sort((a,b)=>delta(a)-delta(b))[0];
    return {
      ask:"兩台獨立的 12 V 電源要平分負載。原支路 R₁ 為 12 Ω，R₂ 換成 "+R2+" Ω，剛認出的 R₃ 是 "+c.sample+" Ω。另有三盞燈，各需 "+[1,3,5].map(k=>num(load[k])).join("、")+" A。點各路刀閘選 A 或 B，使兩台供應的總電流相差最小。",
      hint:"每支路只能選一邊，兩台電源的電壓相同。先把電阻換算成電流，找出哪幾路加起來最接近總電流的一半。",
      axes:names.map(name=>choice(name,["A","B"])),example,
      draw(a,t){
        const all=total(a,0)+total(a,1);
        for(let s=0;s<2;s++){
          const y=s?216:23,col=s?gold:blue,x=62+303*total(a,s)/all;
          W(27,y,s?"B":"A",col,20);
          L(62,y,365,y,steel,10);L(62,y,x,y,col,10);
          L(213.5,y-10,213.5,y+10,ink,1.8);
          W(421,y,amps(total(a,s)),col,18);
        }
        for(const [k,h] of a.entries()){
          const x=X(k),u=h?145:97,col=h?gold:blue;
          R(x-33,43,66,153,"#12283b",steel,7);
          W(x-12,62,names[k],ink,17);
          if(k%2){
            C(x+13,62,8,"#573c18",gold,1.5);
            L(x+9,58,x+17,66,gold,2);L(x+17,58,x+9,66,gold,2);
          }else S(x+4,62,x+23,62,3,4.5,ink);
          L(x,97,x,145,steel,8);port(x,97,blue);port(x,145,gold);
          L(x,121,x,u,col,6);dot(x,121+(u-121)*t,ink,3);
          W(x-20,97,"A",blue,16);W(x-20,145,"B",gold,16);
          W(x,177,k%2?amps(load[k]):num(12/load[k])+" Ω",ink,16);
        }
      },
      grips:a=>a.map((v,k)=>handle([k],X(k),121,(b,[,y])=>{
        b[k]=y<108?0:y>134?1:1-b[k];return b;
      },v?gold:blue,{tap:true,name:names[k]})),
      live:a=>"A  "+amps(total(a,0))+"     B  "+amps(total(a,1)),
      judge(a){
        const d=delta(a),ok=equal(d,delta(example));
        const msg=ok?(d<1e-8?"兩邊恰好平分總電流，對調兩台電源也成立。":"支路不能拆開。這已是最小的餘差，對調兩台仍成立。"):
          "先算 12 V 除以盒內電阻。若搬一整路會過頭，可以把兩邊大小接近的支路互換。";
        return {ok,note:msg+"  |ΔI| = "+amps(d)};
      }
    };
  });

  kit.consequence.add("rl-transient","換接後第一次蓄滿電能",c=>{
    const t0=c.anchor.x,cap=[100,225,400][c.round],s=c.round===1?-1:1;
    const C0=cap*1e-6,current=1-exp(-t0/100);
    const first=PI/2*sqrt(C0)*1000,peak=s*current/sqrt(C0);
    // The trace is normalized. Voltage magnitude is the student's separate
    // prediction. Reversing the first current reverses the arc, not the period.
    const voltage=j=>3*(j-20),Y=j=>119-4.5*(j-20);
    const phase=i=>-s*i/sqrt(cap),phaseAt=i=>point(107,118,82,phase(i));
    const path=list(36,phaseAt);
    const stamp=i=>i+" ms",value=j=>pm(voltage(j))+" V";
    return {
      ask:"在量到最高功率的 "+t0+" ms 把 1 H 線圈改接未充電的 "+cap+" µF 電容，形成理想 LC 回路。"+(s>0?"電流先流向上板。":"電流先流向下板。")+"換接後，沿左圖相位圓移動光點，標出電容電壓首次達極值的時刻。拖右側電壓游標，預測此時上板相對下板的電壓。取最近的 1 ms 與 3 V。",
      hint:"左圖橫軸是電流相對於初值的比，縱軸是上板電荷相對於最大電荷量的比。切換時電流大小為 1 − exp(−t/100) A，t 用原本的毫秒數。四分之一週期後，½LI² 全變成 ½CU²，週期是 2π√(LC) 秒。",
      axes:[axis("第一次極值時刻",36,0,stamp),axis("上板減下板",40,20,value)],
      example:[round(first),20+round(peak/3)],
      draw([i,j],t){
        const [x,y]=phaseAt(i),v=voltage(j);
        C(107,118,82,"#122639",steel,2);
        L(20,118,200,118,steel,1.6);L(107,31,107,205,steel,1.6);
        W(109,16,"t₀ "+t0+" ms",ink,16);W(105,224,stamp(i),mint,18);
        P(path,dim,2);for(let k=0;k<=36;k++)dot(...path[k],k%5?steel:ink,k%5?1.6:2.6);
        if(i)P(path.slice(0,i+1),mint,3);
        L(x,y,x,118,dim,1.6,true);L(x,y,107,y,dim,1.6,true);
        L(107,118,x,118,blue,3.5);L(107,118,107,y,gold,3.5);
        L(107,118,x,y,mint,1.8);port(107,118);dot(...phaseAt(i*t),ink);
        W(210,119,"I",blue,16);W(122,66,"Q",gold,16);
        W(312,19,"1 H   ·   "+cap+" µF",ink,17);
        P([[365,90],[365,48],[242,48],[242,75]],ink,2.6);
        P([[242,161],[242,188],[365,188],[365,146]],ink,2.6);
        for(let k=0;k<6;k++)P(curve(10,u=>[242+18*sin(PI*u),75+86*(k+u)/6]),blue,3.3);
        A(307-24*s,48,307+24*s,48,mint,3.5);
        for(const sign of [-1,1]){
          const y=118-sign*28,q=sign*v;
          L(331,y,399,y,gold,5);
          if(q)W(366,y+sign*13,q>0?"+":"−",q>0?red:blue,19);
          if(q)R(334,y+(sign>0?5:-14),63*abs(q)/60,9,q>0?red:blue,"none",1);
        }
        W(303,119,"Q",gold,17);
        strip(438,Y(0),438,Y(40),40,5,8);L(438,Y(20),438,Y(j),mint,5);
        W(411,17,"+",red,18);W(406,224,"−",blue,18);
        W(309,218,value(j)+"    "+pm(v*cap/1000,3)+" mC",gold,16);
      },
      grips:()=>[rail(0,path,mint),rail(1,line(40,438,Y(0),438,Y(40)),gold)],
      live:([i,j])=>"t = "+stamp(i)+"    U = "+value(j),
      judge([i,j]){
        const when=equal(i,first,.5),v=voltage(j),ok=when&&equal(v,peak,1.5);
        return {ok,note:ok?"電容第一次蓄滿時電流為零。峰值功率時刻只決定初始電流，換接後的週期取決於 L 和 C。":
          s*v<=0?"箭頭指向的那一板先得到正電荷。讀數取上板減下板。":
          !when?"換接時電容還沒充電。從零電壓出發，走到第一個波峰或波谷要多久？":
          "時刻相符。原本量到的是能量的增加率，需要先求切換電流才能算儲能。"};
      }
    };
  });

  kit.consequence.add("rlc-resonance","把共振訊號接到 XY 示波器",c=>{
    const h=c.round,f=c.anchor.x,I=c.anchor.ys[0]/1000;
    const sx=[35,45,55][h],sy=[6,4,5][h],sxSign=h===1?-1:1,sySign=h===2?-1:1;
    const Ux=10*I,Uy=I/(2*PI*f*1e-6);
    const rx=sqrt(2)*Ux*sx,ry=sqrt(2)*Uy*sy,clock=sxSign*sySign<0?1:0;
    const length=i=>25+5*i,mm=i=>length(i)+" mm",dirs=["逆時針","順時針"];
    return {
      ask:"保持量到峰值的 "+f+" Hz。把 10 Ω 電阻和 1 µF 電容的電壓接到 X、Y。正接時都取沿電流方向的壓降。照倍率拉出橢圓兩個半軸，取最近的 5 mm，點環形鍵選轉向。",
      hint:"電流表讀有效值，畫面要用峰值。電容電壓的有效值是 I/(2πfC)。電流為正時電容電壓上升，反接一路會怎麼改變轉向？",
      axes:[axis("水平半軸",13,0,mm),axis("鉛直半軸",13,0,mm),choice("光點轉向",dirs)],
      example:[round(rx/5)-5,round(ry/5)-5,clock],
      draw([i,j,k],t){
        const x=length(i),y=length(j),pos=u=>[123+x*cos(2*PI*u),120+(k?1:-1)*y*sin(2*PI*u)];
        R(14,12,218,216,"#102b30",dim,14);
        for(let d=-90;d<=90;d+=15){
          const col=d?steel:dim;
          L(123+d,24,123+d,216,col,1.3);L(27,120+d,219,120+d,col,1.3);
        }
        P(curve(96,pos),mint,3.2);
        L(123,120,123+x,120,blue,3);L(123,120,123,120-y,gold,3);
        dot(...pos(t),ink,5);A(...pos(.36),...pos(.41),ink,2.8);
        W(348,22,f+" Hz",ink,19);
        W(350,55,"X   "+pm(sxSign*sx)+" mm/V",blue,19);
        W(350,85,"Y   "+pm(sySign*sy)+" mm/V",gold,19);
        W(350,122,mm(i)+" × "+mm(j),mint,17);
        const sign=k?1:-1;
        P(curve(32,a=>point(350,182,28,sign*(a-.5)*5)),dim,3);
        A(...point(350,182,28,sign*2.06),...point(350,182,28,sign*2.55),gold,3.5);
      },
      grips:()=>[rail(0,line(13,148,120,213,120),blue),rail(1,line(13,123,95,123,30),gold),
        handle([2],350,182,([i,j,k])=>[i,j,1-k],gold,{tap:true,name:"光點轉向"})],
      live:([i,j,k])=>"X "+pm(sxSign*sx)+" mm/V → "+mm(i)+"    Y "+pm(sySign*sy)+" mm/V → "+mm(j)+"    "+dirs[k],
      judge([i,j,k]){
        const a=equal(length(i),rx,2.5),b=equal(length(j),ry,2.5),ok=a&&b&&k===clock;
        return {ok,note:ok?"電阻電壓與電流同相，電容電壓慢四分之一週期。改變一路正負號會翻轉軌跡。":
          !a?"水平軸看電阻壓降。有效值轉成峰值，再乘 X 每伏的毫米數。":
          !b?"鉛直軸看電容兩端。電容電壓可以比電源電壓大，注意 Y 的倍率。":
          "大小正確。在最右端先判斷真實電流是正還是負，再看 Y 是否反接。"};
      }
    };
  });

  kit.consequence.add("voltage-divider","旋轉光閘的亮弧",c=>{
    const R0=c.sample,phase=[15,50,110][c.round],ratio=R0/(3+2*R0);
    const ref=deg=>(1-cos(rad*(deg-phase)))/2;
    const edge=Math.acos(1-2*ratio)/rad,angle=i=>i*5;
    const delta=(i,d)=>(angle(i)-d+540)%360-180;
    const mark=i=>angle(i)+"°",pos=(d,r)=>point(126,120,r,rad*d-PI/2);
    const open=list(71,i=>pos(angle(i),101)),close=list(71,i=>pos(angle(i),69));
    const X=d=>262+d*190/360,Y=v=>164-106*v;
    return {
      ask:"沿用原來的 "+R0+" kΩ 感測器。轉盤從正上方順時針走，參考電壓低於感測器電壓時中央燈亮。拖出預測的綠弧，外環藍點標開燈、內環金點標關燈。取最近的 5°，可跨過零度。",
      hint:"比較兩個電壓和輸入的比。參考曲線為 [1 − cos(θ − "+phase+"°)] ÷ 2。沿曲線找出降到分壓線、升回分壓線的交點。",
      axes:[axis("順時針開燈角",71,36,mark),axis("順時針關燈角",71,0,mark)],
      example:[-1,1].map(h=>round((phase+h*edge+360)%360/5)%72),
      draw([i,j],t){
        const a=angle(i),b=angle(j),arc=(b-a+360)%360;
        C(126,120,102,"#122338",dim,2);C(126,120,68,bg,dim,2);
        for(let n=0;n<360;n+=5)L(...pos(n,n%30?92:86),...pos(n,99),dim,1.4);
        if(arc)P(curve(90,u=>pos(a+arc*u,80)),mint,8);
        L(...pos(a,63),...open[i],blue,3);L(...pos(b,63),...pos(b,104),gold,3);
        // The lamp follows the measured threshold, not the proposed arc.
        const on=ref(360*t)<ratio;
        C(126,120,34,on?gold:steel,ink,2);
        W(126,120,arc+"°",on?bg:ink,17);
        dot(...pos(360*t,80),ink);
        W(354,22,"R = "+R0+" kΩ",ink,18);
        R(254,47,206,128,"#11283e",steel,5);
        P(curve(90,u=>[X(360*u),Y(ref(360*u))]),ink,2.6);
        L(X(0),Y(ratio),X(360),Y(ratio),mint,2.5);
        for(const [d,col]of [[a,blue],[b,gold]]){
          L(X(d),53,X(d),168,col,1.8,true);dot(X(d),Y(ref(d)),col,4.5);
        }
        dot(X(360*t),Y(ref(360*t)),ink);
        W(267,188,"0°",dim,16);W(443,188,"360°",dim,16);
        W(303,218,mark(i),blue,19);W(421,218,mark(j),gold,19);
      },
      grips:()=>[rail(0,open,blue),rail(1,close,gold)],
      live:([i,j])=>"Uₒ / Uᵢ = "+num(ratio,3)+"    "+mark(i)+" → "+num(ref(angle(i)),3)+"    "+mark(j)+" → "+num(ref(angle(j)),3),
      judge([i,j]){
        const a=equal(delta(i,phase-edge),0,2.5),b=equal(delta(j,phase+edge),0,2.5),ok=a&&b;
        return {ok,note:ok?"兩端碰到同一條分壓線。順著轉動方向看，參考電壓較低的那段才亮。":
          !a?"外環標開燈。從曲線最低處往回找，參考電壓在哪裡由上往下穿過分壓線？":
          "開燈位置相符。從最低處向前找第二個交點，別把零度當成截止點。"};
      }
    };
  });

  kit.consequence.add("resistance-vs-temperature","探頭也能替自己加熱",c=>{
    const k=c.sample,t0=[0,10,20][c.round],T=[40,60,80][c.round];
    const name=["金屬","定值標準件","NTC"][k-1];
    const resistance=k===1?1+.004*(T-25):k===2?1:exp(3500*(1/(T+273.15)-1/298.15));
    const loss=.1*(T-t0),I=sqrt(loss/resistance),V=I*resistance;
    const current=i=>num(i/10)+" mA",volts=i=>num(i/10)+" V";
    const dial=list(65,i=>point(127,153,99,PI+i*PI/65)),Y=j=>194-j*5;
    return {
      ask:name+"元件在 "+T+" °C 時為 "+num(resistance,4)+" kΩ。環境 "+t0+" °C，每高一度散熱 0.10 mW。轉定電流源讓探頭維持目標溫度，再標出此時的端電壓。分別取最近的 0.1 mA 與 0.1 V。",
      hint:"穩定時，I²R 正好抵銷散熱。電流用 mA、電阻用 kΩ，功率便是 mW。用未取整的電流算電壓。目標溫度下的電阻不一定是 1 kΩ。",
      axes:[axis("加熱電流",65,0,current),axis("探頭端電壓",30,0,volts)],
      example:[round(10*I),round(10*V)],
      draw([i,j],t){
        W(126,24,"I",blue,19);
        P(dial,steel,7);
        for(let n=0;n<=65;n++){
          const h=PI+n*PI/65;
          L(...point(127,153,n%10?92:83,h),...dial[n],dim,n%10?1.4:2.5);
        }
        L(127,153,...dial[i],blue,3.5);port(127,153,ink);
        W(127,188,current(i),blue,20);
        W(127,218,num(resistance,4)+" kΩ",dim,17);
        W(308,26,T+" °C",gold,18);
        R(287,47,42,113,"#553228",gold,19);
        S(308,62,308,141,7,11,gold);
        for(const m of [-1,1])for(const y of [75,103,131]){
          const x=308+m*32;
          A(x,y,x+19*m,y,red,2.7);dot(x+19*m*t,y,red,3);
        }
        W(305,188,t0+" °C",dim,18);
        strip(409,194,409,44,30,5,8);
        L(390,Y(j),433,Y(j),mint,3);
        W(425,21,"3 V",ink,17);W(425,219,volts(j),mint,18);
      },
      grips:()=>[rail(0,dial,blue),rail(1,line(30,426,Y(0),426,Y(30)),mint)],
      live:([i,j])=>current(i)+"    "+volts(j)+"    I²R = "+num((i/10)**2*resistance,3)+" mW",
      judge([i,j]){
        const a=equal(i/10,I,.05),ok=a&&equal(j/10,V,.05);
        const msg=ok?"發熱和散熱平衡。量溫時若用太大的電流，探頭本身就可能比環境熱。":
          !a?(i/10<I?"在目標溫度下，電流提供的熱功率還不夠。先算溫差造成的散熱。":"這股電流的熱功率超過散熱。電流減半，熱功率會少到多少？"):
          "電流檔正確。用目標溫度下的電阻，把取整前的電流換成端電壓。";
        return {ok,note:msg+"  ΔT = "+(T-t0)+" K"};
      }
    };
  });

  kit.consequence.add("electric-potential","離開谷底，沿等位線走",c=>{
    const goal=c.anchor.ys[0]-[0,20,70][c.round],colors=[blue,gold,mint],last=[18,24,32];
    const distance=(n,k)=>[1.2,0,1.3][k]+.2*n;
    function position(n,k){
      const r=distance(n,k);
      if(k===1)return [4,r];
      return [k===0?r/2:12-r/2,r*sqrt(.75)];
    }
    function voltage(n,k){
      const [x,y]=position(n,k);
      return 900/hypot(x,y)+3600/hypot(12-x,y);
    }
    const diff=(n,k)=>voltage(n,k)-goal;
    const markers=["左球起算","谷底起算","右球起算"],label=(n,k)=>num(distance(n,k),1)+" cm";
    const best=last.map((m,k)=>list(m,j=>j).sort((a,b)=>abs(diff(a,k))-abs(diff(b,k)))[0]);
    const tracks=last.map((m,k)=>list(m,j=>{
      const [x,y]=position(j,k);return [34+x*25,198-y*25];
    }));
    // Trace the measured level of the central probe, never the task's
    // target. Above the two positive charges V decreases with height.
    const contours=[];
    function contour(n){
      if(contours[n])return contours[n];
      const reference=voltage(n,1),curve=[];
      for(let i=0;i<=48;i++){
        const x=i/4;let low=0,high=7;
        const value=y=>900/hypot(x,y)+3600/hypot(12-x,y);
        if(value(high)>reference)continue;
        for(let j=0;j<13;j++){
          const mid=(low+high)/2;
          if(value(mid)>reference)low=mid;else high=mid;
        }
        curve.push([34+25*x,198-25*(low+high)/2]);
      }
      return contours[n]=curve;
    }
    return {
      ask:"沿連線最低讀值是 "+c.anchor.ys[0]+" V。從這一點往上、從兩球沿斜尺各自出發，移動三枚探針，找出 "+goal+" V 等位線通過的位置。每點容許相差 5 V。曲線跟著中央探針的實測電位走。",
      hint:"兩支斜尺都從鉛直向內傾 30°。逐支移動，看電位如何變化。沿線走到最低的地方，往連線上方移，讀值反而會更高嗎？",
      axes:last.map((m,k)=>axis(markers[k],m,m,n=>label(n,k))),example:best,
      draw(a,t){
        R(22,17,323,190,"#10243a",steel,7);
        for(let x=34;x<=334;x+=25)L(x,23,x,198,steel,1.2);
        for(let y=23;y<=198;y+=25)L(34,y,334,y,steel,1.2);
        P(contour(a[1]),gold,2.1);
        for(const [k,base] of [34,134,334].entries()){
          const col=colors[k],end=tracks[k].at(-1),[x,y]=tracks[k][a[k]];
          L(base,198,...end,col,2.5,true);
          for(let i=0;i<=last[k];i+=5)dot(...tracks[k][i],col,2.6);
          L(x-10,y,x+10,y,col,2);
          W(410,80+45*k,num(voltage(a[k],k),1)+" V",col,18);
        }
        for(const [x,q] of [[34,1],[334,4]]){
          C(x,198,15,red,ink,1.6);W(x,198,"+"+q,bg,17);
        }
        W(411,28,goal+" V",ink,20);
        W(135,222,"4 cm",gold,16);W(309,222,"12 cm",dim,16);
        W(411,217,"± 5 V",dim,16);
      },
      grips:()=>tracks.map((points,k)=>rail(k,points,colors[k])),
      live:a=>a.map((i,k)=>label(i,k)+"\u202f→\u202f"+num(voltage(i,k),2)+" V").join("    "),
      judge(a){
        const k=a.findIndex((n,i)=>abs(diff(n,i))>5+1e-8);
        if(k<0)return {ok:true,note:"三枚探針量到的電位都在範圍內。沿線走到谷底，再往連線外側移，電位還會繼續下降。"};
        return {ok:false,note:markers[k]+"    "+(diff(a[k],k)>0?"這裡電位太高。沿尺往外，留意另一顆正電荷也貢獻電位。":"這裡電位偏低。往尺的起點靠近，再比較讀值。")};
      }
    };
  });

  kit.consequence.add("current-field","把導線移到羅盤旁",c=>{
    const current=c.sample,[hx,hy]=[[4,8],[8,-4],[-6,2]][c.round];
    // Remove the known field of the first measured wire, then keep that
    // measured background fixed while the wire moves around the compass.
    const first=c.rows[0],base=first.ys[0]-20*current/first.x;
    const target=[hx,base+hy],f=20*current/(hx*hx+hy*hy);
    const X=i=>139+8.5*(i-10),Y=j=>119-8.5*(j-10);
    const board=grid(20,20,(i,j)=>[X(i),Y(j)]),label=i=>pm(i-10)+" cm";
    function field(i,j){
      const x=i-10,y=j-10;
      if(!x&&!y)return null;
      const k=20*current/(x*x+y*y);
      return [k*y,base-k*x];
    }
    const shown=h=>h?"("+pm(h[0],2)+", "+pm(h[1],2)+") µT":"—";
    return {
      ask:"電流 "+pm(current)+" A，正號朝紙外。保持原來的均勻背景場朝上。移動導線，讓原點探頭的合場為 "+shown(target)+"。分量依序向右、向上，每格 1 cm。白色是目前的合場，綠色是目標。",
      hint:"先從量測扣掉導線原來的 20I/r，求出背景。所需的導線磁場是目標向量減背景。用右手定則找圓周上的方向，離線越遠，磁場越弱。",
      axes:[axis("導線的水平座標",20,20,label),axis("導線的鉛直座標",20,20,label)],
      example:[round(10-hy*f),round(10+hx*f)],
      draw([i,j],t){
        const x=X(i),y=Y(j),b=field(i,j);
        R(45,25,188,188,"#10243a",steel,7);
        for(let k=0;k<=20;k++){
          const col=k===10?dim:steel;
          L(X(k),34,X(k),204,col,k===10?1.8:1.1);L(54,Y(k),224,Y(k),col,k===10?1.8:1.1);
        }
        for(let k of [2,10,18]){W(X(k),227,k-10,ink,16);W(24,Y(k),k-10,ink,16);}
        // The circular field line through the probe is centred on
        // the wire. Crop it at the edges of the field map.
        if(b){
          const radius=hypot(x-139,y-119),edge=u=>point(x,y,radius,u);
          const inside=([a,b])=>a>=48&&a<=230&&b>=28&&b<=210;
          let row=[];
          for(let k=0;k<=96;k++){
            const q=edge(k*PI/48);
            if(inside(q))row.push(q);
            if(!inside(q)||k===96){if(row.length>1)P(row,blue,1.9);row=[];}
          }
        }
        L(x,y,139,119,dim,1.6,true);C(139,119,7,bg,mint,2.3);
        C(x,y,13,bg,gold,2);
        if(b){
          const d=hypot(i-10,j-10),tangent=[(j-10)/d,(10-i)/d],sgn=current>0?1:-1;
          A(139,119,139+29*sgn*tangent[0],119-29*sgn*tangent[1],blue,2.8);
        }
        W(358,19,pm(current)+" A   "+(current>0?"⊙":"⊗"),gold,19);
        C(357,117,70,"#132b3e",steel,1.8);
        L(357,50,357,184,dim,1.3,true);L(290,117,424,117,dim,1.3,true);
        const scale=68/max(36,b?hypot(...b):0);
        const arrow=([u,v],col,w)=>A(357,117,357+scale*u,117-scale*v,col,w);
        if(b){
          L(357,117,357,117-base*scale,dim,2.7);
          L(357,117-base*scale,357+scale*b[0],117-scale*b[1],blue,2.1,true);
        }
        arrow(target,mint,5);
        if(b)arrow(b,ink,2.6);
        dot(357,117,dim);W(357,212,shown(b),ink,17);
      },
      grips:()=>[pad(0,1,board,gold)],
      live:([i,j])=>"("+label(i)+", "+label(j)+")    B = "+shown(field(i,j)),
      judge([i,j]){
        const b=field(i,j);
        if(!b)return {ok:false,note:"探頭不能和理想細導線重疊。先把導線移離原點。"};
        const ok=target.every((u,k)=>equal(u,b[k],.01));
        return {ok,note:ok?"磁場沿繞線圓周的切線，和背景向量相加後指向目標。":
          b[0]*hx<=0?"水平分量方向不對。導線移到探頭另一側，繞線磁場方向就會翻轉。":
          "藍箭頭是導線磁場的方向。先轉到正確方位，再沿半徑調節場強。"};
      }
    };
  });

  kit.consequence.add("mass-spec","兩道斑點能共用快門嗎？",c=>{
    const m=c.sample,B=[.16,.25,.32][c.round],[p,q]=c.rows;
    // For a singly charged ion, m/e is approximated here by 1.0364e-8
    // times its mass in u, exactly as in the original film calibration.
    const time=PI*.010364*m/B,gap=.010364*m*abs(p.x-q.x)/B;
    const observed=.2*abs(p.ys[0]-q.ys[0])/B;
    // Start the uncalibrated gap at the nearer landing spot, inferred
    // from its own earlier measurement. The other arc is the proposal.
    const start=26,base=177,first=.2*min(p.ys[0],q.ys[0])/B;
    const X=i=>start+i*4.08,Y=j=>184-3.8*j;
    const when=i=>1+i*.05,stamp=i=>num(when(i))+" µs",space=j=>j+" cm";
    return {
      ask:"同一批 "+m+" u 一價離子用前兩個選速電場同時出發。分析磁場改為 "+B+" T。兩束各走半圈。移下方快門設定共同到達時間，再沿右側底片拉開兩道斑點。金色半圓是預測路徑。取最近的 0.05 µs、1 cm。",
      hint:"同一磁場中，快的一束繞更大的半圓。半圈時間是 π × 0.010364 × 質量數 ÷ 分析磁場，單位 µs。把原本兩直徑之差乘上 0.2 T 和新磁場的比。",
      axes:[axis("半圈快門時間",80,0,stamp),axis("兩點間距",44,0,space)],
      example:[round((time-1)*20),round(gap)],
      draw([i,j],t){
        const scale=276/max(22,first+j),radius=first*scale/2;
        W(64,16,p.x+"/"+q.x+" kV/m",ink,16);
        W(159,16,m+" u",dim,16);W(229,16,B+" T",ink,16);
        W(315,16,stamp(i),blue,18);
        for(let n=0;n<7;n++)for(let k=0;k<3;k++){
          C(39+46*n,56+43*k,6,"none",steel,1.35);
          C(39+46*n,56+43*k,1.6,dim);
        }
        // The two semicircles are played over the same proposed exposure.
        // The student's gap, never the solved second diameter, sets the arc.
        for(const [d,col] of [[radius+j*scale/2,gold],[radius,ink]]){
          const at=u=>point(start+d,base,d,PI*(1+u));
          P(curve(60,at),col,col===gold?3.7:1.9);
          dot(...at(t),col,col===gold?5.5:3);
          dot(...at(1),col,4.5);
        }
        L(11,base,353,base,steel,2,true);
        L(start-11,175,start-11,193,steel,3);L(start+11,175,start+11,193,steel,3);
        A(start,194,start,164,mint,2.5);port(start,177,mint);
        const near=start+first*scale;
        if(j)L(near,188,near+j*scale,188,gold,2.6);
        for(const i of [near,near+j*scale])L(i,184,i,192,gold,1.8);
        const s=X(i);
        R(20,199,339,19,"#183751",steel,3);
        strip(X(0),218,X(80),218,80,10,9);
        L(start,208,s,208,blue,5);
        R(s-4,194,8,31,blue,"none",2);
        R(372,8,92,187,"#273442",dim,6);
        for(let n=0;n<12;n++)R(379,14+15*n,8,7,bg,"none",1);
        strip(438,Y(0),438,Y(44),44,5,10);
        L(411,Y(0),411,Y(j),gold,2.1);
        for(const [k,col]of [[0,ink],[j,gold]]){
          L(394,Y(k),437,Y(k),col,2);
          C(411,Y(k),6,col);
        }
        W(416,220,space(j),gold,19);
      },
      grips:()=>[rail(0,line(80,X(0),208,X(80),208),blue),rail(1,line(44,411,Y(0),411,Y(44)),gold)],
      live:([i,j])=>stamp(i)+"    ΔD = "+space(j),
      judge([i,j]){
        const a=equal(when(i),time,.025),b=equal(j,gap,.5)||equal(j,observed,.5),ok=a&&b;
        return {ok,note:ok?"速率變大，半圈路程也按同一比例變長。兩束能同時曝光，落點卻分開。":
          !a?"要算的是半圈，不是整圈。兩批質荷比相同，換選速檔不會改變迴旋週期。":
          "時間對了。原本量的是兩個直徑，落點間距取它們的差，再按分析磁場反比縮放。"};
      }
    };
  });

  kit.consequence.add("coil-torque","找到止轉銷的作用線",c=>{
    const T=c.anchor.ys[0],[fx,fy]=[[-3,5],[5,-3],[-5,-7]][c.round];
    const X=i=>142+10*(i-8),Y=j=>112-10*(j-8),board=grid(16,16,(i,j)=>[X(i),Y(j)]);
    const torque=(i,j)=>((i-8)*fy-(j-8)*fx)/100;
    const best=board.slice().sort((a,b)=>abs(torque(a[2],a[3])-T)-abs(torque(b[2],b[3])-T))[0];
    // Let a real hole capture the pin. Dropping it on the comparison dial
    // must not silently clamp both coordinates to a corner of the plate.
    const pin={...pad(0,1,board,gold),reach:14};
    const label=i=>pm(i-8)+" cm";
    return {
      ask:"線圈鎖在量過的最高檔 "+c.anchor.x+"°，放開時會順時針轉。把止轉銷插在方格孔，讓力 ("+pm(fx)+", "+pm(fy)+") N 抵銷淨力矩，誤差不超過 0.002 N·m。向右、上為正，每格 1 cm。拖出孔板會回到原位。",
      hint:"力矩看的是軸心到作用線的垂距。逆時針為正，孔位用公分時可算 (xFᵧ − yFₓ) ÷ 100。沿同一作用線移動插銷，試試還有沒有別的解。",
      axes:[axis("銷孔水平位置",16,8,label),axis("銷孔鉛直位置",16,8,label)],example:best.slice(2),
      draw([i,j],t){
        const cx=X(8),cy=Y(8),x=X(i),y=Y(j);
        R(46,16,192,192,"#293f55",dim,12);
        for(let k=0;k<=16;k++){
          const col=k===8?dim:steel;
          L(X(k),Y(0),X(k),Y(16),col,1.2);L(X(0),Y(k),X(16),Y(k),col,1.2);
          if(k%4===0){W(X(k),226,k-8,ink,16);W(23,Y(k),k-8,ink,16);}
          for(let u=0;u<=16;u++)C(X(k),Y(u),k%4||u%4?1.8:2.8,bg);
        }
        for(const a of [54,230])for(const b of [24,200])dot(a,b,dim,3);
        C(cx,cy,7,bg,ink,2);dot(cx,cy,ink,2);
        const f=hypot(fx,fy),dx=fx/f,dy=-fy/f;
        const h=(cx-x)*dx+(cy-y)*dy,p=d=>[x+dx*d,y+dy*d];
        const reach=k=>min(((k*dx>0?249:41)-x)/(k*dx),((k*dy>0?207:10)-y)/(k*dy));
        L(...p(-reach(-1)),...p(reach(1)),gold,1.7,true);
        L(cx,cy,...p(h),mint,3.5);dot(...p(h),mint);
        const lead=reach(1)>=29?31:-11;
        A(...p(lead-30),...p(lead),gold,3.5);
        const net=torque(i,j)-T,phase=t*max(-.56,min(.56,-net*3));
        C(357,102,50,"#1b3549",steel,3);
        for(let k=0;k<6;k++)L(357,102,...point(357,102,49,k*PI/3+phase),dim,2);
        C(357,102,32,bg,steel,2);
        const arc=(radius,a,b,col)=>{
          const at=u=>point(357,102,radius,a+(b-a)*u);
          P(curve(28,k=>at(.88*k)),col,3.5);A(...at(.88),...at(1),col,3.5);
        };
        arc(63,PI*.52,PI*1.48,red);
        if(abs(torque(i,j))>1e-8){
          const sense=torque(i,j)>0?1:-1,span=min(.48,abs(torque(i,j))/T*.46)*PI;
          arc(63,sense*span,-sense*span,gold);
        }
        W(357,18,"F = ("+pm(fx)+", "+pm(fy)+") N",ink,17);
        W(357,102,c.anchor.x+"°",ink,18);
        W(357,190,"−"+num(T,4)+" N·m",red,17);
        W(357,220,pm(torque(i,j),3)+" N·m",gold,17);
      },
      grips:()=>[pin],
      live:([i,j])=>"("+label(i)+", "+label(j)+")    τ = "+pm(torque(i,j),3)+" N·m",
      judge([i,j]){
        const u=torque(i,j),ok=equal(u,T,.002);
        return {ok,note:ok?"止轉銷給出相等的反向力矩。沿金色作用線的其他孔位也能維持同一垂距。":
          u<=0?"先看轉向。力的作用線若穿過軸心，力矩是零。移到另一側試試。":
          u<T?"轉向對了。綠色垂距太短，讓力的作用線離軸心更遠。":"反向力矩已經超過線圈的淨力矩，縮短綠色垂距。"};
      }
    };
  });

  kit.consequence.add("hall-effect","複製一條磁性條碼",c=>{
    const s=c.sample,level=[-1,-.5,-.4,-.2,0,.2,.4,.5,1],offset=.6;
    const trace=[[1,-2,-1],[-2,1,2],[2,1,-1]][c.round].map(v=>v+offset);
    const X=n=>88+149*n,Y=i=>145-57*level[i];
    const tips=trace.map((_,n)=>level.map((v,i)=>[X(n)+57*sqrt(1-v*v),Y(i)]));
    const b=i=>pm(level[i])+" T",signal=i=>offset+s*level[i];
    return {
      ask:"用同一支靈敏度 "+pm(s)+" mV/T 的探頭由左向右掃，零場仍讀 0.6 mV。轉動三區各 1 T 的磁場，探頭只讀鉛直分量，向上為正。重現白色紀錄 "+trace.map(v=>pm(v,1)).join("、")+" mV。分量由弱到強有 0.2、0.4、0.5、1 T。",
      hint:"先從每一段讀值扣掉固定偏移，剩下的電壓除以帶正負號的靈敏度。探頭若是負靈敏度，正電壓差來自哪個方向的磁場？",
      axes:trace.map((_,n)=>axis("磁條"+" "+(n+1),8,4,b)),
      example:trace.map(v=>level.findIndex(z=>equal(z*s+offset,v))),
      draw(a,t){
        const H=v=>53-4.1*(v-offset);
        L(19,H(offset),461,H(offset),dim,1.5,true);
        for(let n=0;n<3;n++){
          const x=X(n),k=a[n];
          W(x,17,pm(trace[n],1)+" mV",ink,18);
          L(x-72,H(trace[n]),x+72,H(trace[n]),ink,3.2);
          if(n)L(x-75,H(trace[n-1]),x-75,H(trace[n]),ink,2);
          L(x-72,H(signal(k)),x+72,H(signal(k)),mint,2.5,true);
          const col=k<4?blue:k>4?red:dim;
          const [dx,dy]=tips[n][k];
          R(x-63,78,132,134,"#14253a",steel,8);
          L(x-40,145,x+59,145,dim,1.5,true);
          P(curve(44,u=>point(x,145,57,PI*(.5-u))),steel,4);
          for(const g of tips[n])dot(...g,dim,2.5);
          L(x,88,x,202,steel,1.8);
          if(k!==4){
            L(x-17,dy,dx,dy,col,2,true);
            A(x-17,145,x-17,dy,col,3.4);
          }
          for(const [u,s]of [[95,"+"],[195,"−"]])W(x-35,u,s,dim,19);
          L(x,145,dx,dy,gold,4);port(x,145,ink);
          W(x,227,b(k),k===4?ink:col,17);
        }
        const sweep=22+436*t;
        L(sweep,30,sweep,76,gold,2.3);dot(sweep,H(trace[min(2,Math.floor(t*3))]),gold);
      },
      grips:()=>tips.map((points,n)=>rail(n,points,gold)),
      live:a=>a.map(i=>b(i)+"\u202f→\u202f"+pm(signal(i),1)+" mV").join("   "),
      judge(a){
        const n=a.findIndex((i,k)=>!equal(signal(i),trace[k]));
        if(n<0)return {ok:true,note:"三段都吻合。判定磁極要看相對零場的差值，再看靈敏度的正負。"};
        return {ok:false,note:"● "+(n+1)+"    "+((trace[n]-offset)*s*level[a[n]]<=0?"這一段磁極不對。先把 0.6 mV 從白線讀數扣掉，再判斷極性。":"這一段極性對了。比較相對零場的電壓差，調磁場強弱。")};
      }
    };
  });

  kit.consequence.add("eddy-current","托盤要停穩，不能來回晃",c=>{
    const sag=[.1,.2,.4][c.round],b=c.anchor.x,m=.45;
    const k=i=>90/(i+1),plates=j=>b*(j+1),length=i=>m*10/k(i);
    const threshold=i=>2*sqrt(k(i)*m),need=i=>Math.ceil(threshold(i)/b-1e-8);
    const first=round(90*sag/(m*10))-1,X=j=>155+j*24,Y=i=>142-i*9;
    // Exact step response for a mass released from the unstretched spring.
    function drop(i,j,t){
      const a=plates(j)/(2*m),h=a*a-k(i)/m,z=length(i);
      if(abs(h)<1e-8)return z*(1-(1+a*t)*exp(-a*t));
      const w=sqrt(abs(h));
      if(h<0)return z*(1-exp(-a*t)*(cos(w*t)+a*sin(w*t)/w));
      return z*(1-((a+w)*exp(-(a-w)*t)-(a-w)*exp(-(a+w)*t))/(2*w));
    }
    const count=i=>String(i+1);
    return {
      ask:"把 0.45 kg 托盤掛在彈簧下，g 取 10 m/s²。調掛鉤選有效圈數 n，使平衡時下沉 "+num(100*sag)+" cm。每片板沿用 "+b+" kg/s 的阻尼。拖下排插入最少片數，讓托盤從原長靜放後不振盪。",
      hint:"每多一圈，彈簧越軟。彈性係數 k = 90/n N/m，靜止時 k 乘下沉量等於重量。各片阻尼相加，至少要達 2√(km) 才不振盪。",
      axes:[axis("彈簧有效圈數",11,0,count),axis("煞車板片數",11,0,count)],
      example:[first,need(first)-1],
      draw([i,j],t){
        const y=Y(i),H=z=>28+118*z;
        for(let n=0;n<12;n++)P(curve(17,z=>[68-20*sin(2*PI*z),Y(n)+9*z]),n<=i?blue:steel,2.4);
        L(24,y,105,y,blue,4);R(27,151,81,17,steel,dim,4);
        W(67,190,"n = "+count(i),blue,18);W(67,216,"0.45 kg",ink,16);
        R(137,15,325,154,"#132338",steel,6);
        const sample=s=>[150+298*s,H(drop(i,j,3*s))];
        for(let q=0;q<=4;q++)L(150,H(q*.2),448,H(q*.2),steel,1.2);
        L(150,H(sag),448,H(sag),gold,2,true);
        P(curve(126,sample),mint,2.8);dot(...sample(t),ink);
        W(224,150,"0 – 3 s",ink,16);W(374,150,num(100*sag)+" cm",gold,17);
        for(let z=0;z<12;z++)R(X(z)-7,183,14,23,z<=j?gold:steel,dim,3);
        L(X(0),195,X(j),195,gold,3);
        W(287,225,count(j)+" × "+b+" kg/s",gold,17);
      },
      grips:()=>[rail(0,line(11,32,Y(0),32,Y(11)),blue),rail(1,line(11,X(0),195,X(11),195),gold)],
      live:([i,j])=>"k = "+num(k(i),2)+" N/m    b = "+num(plates(j),2)+" kg/s",
      judge([i,j]){
        const height=equal(length(i),sag),ok=height&&j+1===need(i);
        const msg=ok?"阻尼決定鬆手後會不會振盪，最後的靜止高度則由重量與彈簧決定。":
          !height?"先配彈簧。靜止時速度為零，阻尼板無法改變最後的下沉量。":
          j+1<need(i)?"彈簧對了，阻尼卻低於臨界值。就算圖上難看見微幅回彈，也要比較 2√(km)。":
          "已經不會振盪，還能再拿掉一片。比較臨界阻尼與每片的阻尼。";
        return {ok,note:msg+"  Δy = "+num(length(i)*100)+" cm"};
      }
    };
  });

  kit.consequence.add("dc-motor","印墨何時能再過一道輪？",c=>{
    const F=[10,6,5][c.round],wait=[.4,.3,.3][c.round],peak=c.anchor;
    const radius=i=>.5+i*.25,torque=i=>F*radius(i)/100;
    const speed=i=>radius(i)*max(0,(6-20*torque(i))*20);
    const X=d=>212+4*d,Y=i=>118-16*radius(i);
    const mark=i=>num(radius(i))+" cm",length=j=>j+" cm";
    return {
      ask:"用馬達直接帶動薄膜，切向阻力 "+F+" N，輪面不打滑。拉藍點換輪徑，讓負載回到量過的最大功率檔。印墨需 "+wait+" s 才乾，將金色壓輪移到第一個能壓印的位置。右圖為俯視圖。",
      hint:"用原來的峰值力矩除以阻力求半徑。到達峰值功率時，阻力乘帶速就是軸功率。壓輪離印頭的距離等於這段時間內薄膜前進的長度。",
      axes:[axis("主動輪半徑",18,14,mark),axis("印頭到壓輪",60,60,length)],
      example:[round((100*peak.x/F-.5)*4),round(100*peak.ys[0]*wait/F)],
      draw([i,j],t){
        const r=radius(i)*16,v=speed(i),d=v*wait;
        C(100,118,r,steel,blue,3);
        const a=t*d/radius(i);
        for(let n=0;n<6;n++)L(100,118,...point(100,118,r-2,n*PI/3+a),bg,2.5);
        L(100,118,100,Y(i),blue,3);
        port(100,118);dot(...point(100,118,.8*r,a),ink,3.5);
        A(187,Y(i),114,Y(i),red,3.2);
        W(48,19,"F = "+F+" N",red,17);W(100,220,"r = "+mark(i),blue,18);
        W(330,19,num(v,1)+" cm/s",mint,19);
        if(v>0)A(213,49,456,49,mint,2.4);else L(213,49,456,49,dim,1.5,true);
        R(200,70,265,83,"#1e3751",dim,5);
        for(const y of [79,144])for(let k=0;k<=19;k++)R(207+(k*13+t*4*d)%251,y-3,6,6,bg,"none",1);
        R(207,64,10,96,mint,ink,3);
        L(212,113,X(d*t),113,mint,8);dot(X(d*t),113,ink,5);
        R(X(j)-6,67,12,93,gold,ink,5);
        strip(X(0),178,X(60),178,60,5,7);
        L(X(j),148,X(j),178,gold,3);
        W(252,219,wait+" s",mint,18);W(395,219,length(j),gold,18);
      },
      grips:()=>[rail(0,line(18,100,Y(0),100,Y(18)),blue),rail(1,line(60,X(0),178,X(60),178),gold)],
      live:([i,j])=>"r = "+mark(i)+"    τ = "+num(torque(i),4)+" N·m    d = "+length(j),
      judge([i,j]){
        const matched=equal(torque(i),peak.x),ok=matched&&equal(j,wait*speed(i));
        return {ok,note:ok?"輪徑決定馬達的負載。乾燥時間固定時，薄膜越快，壓輪就得離印頭越遠。":
          !matched?(torque(i)>=.3?"輪子太大，阻力矩已達堵轉力矩。縮小半徑再試。":"先比力矩。切向阻力乘半徑要等於原本的最佳負載，注意公分和公尺。"):
          j<wait*speed(i)?"馬達輸出已最大，但墨還沒乾就會碰到壓輪。":"墨已經乾了。再靠近印頭，找出不用多走的第一個位置。"};
      }
    };
  });

  kit.consequence.add("cyclotron-frequency","把迴旋軌道拉成螺線",c=>{
    const q=c.sample,B=[.5,.4,.8][c.round],along=[.5,.75,1][c.round],across=[1,1.4,1.8][c.round];
    const f=15.25*B/q,pitch=10*along/f,radius=10*across/(2*PI*f);
    const step=i=>.5+i/10,r=j=>.1+.05*j,X=i=>135+78*step(i),Y=j=>112.5-78*r(j);
    const label=i=>num(step(i))+" cm",size=j=>num(r(j))+" cm";
    return {
      ask:"同一批離子在 "+B+" T 磁場中沿場、垂直場的速率分別是 "+along+"、"+across+"，單位均為 10⁵ m/s。拖下方端點與第一個波峰，畫出側面的一整圈。進距與半徑分別取最近的 0.1、0.05 cm。",
      hint:"用質荷比倍數 "+q+" 算迴旋頻率 f = 15.25 B ÷ 倍數，單位 MHz。一圈時間內，沿場分量走一個進距，垂直分量繞完一個圓周。",
      axes:[axis("一圈進距",35,30,label),axis("迴旋半徑",23,18,size)],
      example:[round((pitch-.5)*10),round((radius-.1)*20)],
      draw([i,j],t){
        const end=X(i),top=Y(j),p=u=>[135+(end-135)*u,112.5-(112.5-top)*sin(2*PI*u)];
        const x=p(.25)[0];
        W(64,24,num(f,3)+" MHz",ink,17);
        W(64,55,B+" T",mint,18);
        W(64,166,"r",gold,18);W(64,188,size(j),gold,18);
        W(64,220,label(i),blue,18);
        A(23,112.5,462,112.5,mint,2.3);
        W(62,94,"B",mint,18);
        L(135,112.5,135,221,dim,1.5,true);
        L(end,112.5,end,221,blue,2,true);
        L(x,112.5,x,top,gold,2.6);
        P(curve(42,u=>p(.25*u)),ink,3.1);
        P(curve(84,u=>p(.25+.5*u)),blue,2.5);
        P(curve(42,u=>p(.75+.25*u)),ink,3.1);
        dot(...p(0),ink);dot(...p(1),blue);dot(...p(t),gold,5);
        strip(135,221,X(35),221,40,5,6);L(135,221,end,221,blue,4.2);
      },
      grips:([i])=>[rail(0,line(35,X(0),221,X(35),221),blue),
        rail(1,line(23,135+19.5*step(i),Y(0),135+19.5*step(i),Y(23)),gold)],
      live:([i,j])=>"p = "+label(i)+"    r = "+size(j)+"    2πr = "+num(2*PI*r(j))+" cm",
      judge([i,j]){
        const a=equal(step(i),pitch,.05),b=equal(r(j),radius,.025);
        return {ok:a&&b,note:a&&b?"一圈所需時間相同。增加沿場速率能拉長進距，垂直分量才會改變半徑。":
          !a?"先看平行分量。沿磁場走的距離是平行速率乘週期，不是整條螺線的長度。":
          "進距正確。垂直分量在一圈內走的是圓周長，還要除以 2π 才是半徑。"};
      }
    };
  });

  kit.consequence.add("biot-savart-axis","拆掉最強的線圈再繞一次",c=>{
    const z=[4,6,12][c.round],stock=50*c.anchor.x;
    const r=i=>i+2,n=j=>5*(j+1),cost=(i,j)=>r(i)*n(j);
    const field=(i,j)=>16*PI*n(j)*r(i)**2/(r(i)**2+z*z)**1.5;
    const choices=list(14,i=>[i,Math.floor(stock/(5*r(i)))-1]);
    const best=choices.sort((a,b)=>field(...b)-field(...a))[0],peak=field(...best);
    const spool=list(34,j=>point(350,106,27+1.6*j,(12*j-240)*rad));
    const label=i=>r(i)+" cm",turns=j=>String(n(j)),size=i=>5.8*r(i);
    return {
      ask:"把上次最強檔的 50 匝線圈拆開，電流仍是 0.8 A。探頭移到軸上 "+z+" cm 處。拉藍點換半徑，沿金色線軸每次繞 5 匝。線長有限，可留餘線。磁場要達可行最大值的 99%。",
      hint:"忽略引線和線徑，線長與半徑乘匝數成正比。先比較幾個半徑各自能繞幾匝，再看磁場。若匝數不夠，原本最強的半徑還會勝出嗎？",
      axes:[axis("線圈半徑",14,14,label),axis("總匝數",34,1,turns)],example:best,
      draw([i,j],t){
        const R0=size(i),use=cost(i,j)/stock;
        C(112,107,94,"#122940",steel,2);
        for(let k=0;k<16;k++)L(...point(112,107,6,k*PI/8),...point(112,107,90,k*PI/8),steel,1.5);
        C(112,107,R0,"none",gold,2+min(j/4,6));
        L(112,107,112+R0,107,blue,3);
        port(112,107);dot(...point(112,107,R0,-2*PI*t),ink,4);
        W(112,222,"R = "+label(i),blue,19);
        P(spool,steel,6);P(spool.slice(0,j+1),gold,3.5);
        for(let k=0;k<spool.length;k+=5)dot(...spool[k],dim,3);
        W(350,106,turns(j),gold,18);W(346,23,"z = "+z+" cm",ink,18);
        L(243,194,457,194,steel,9);
        L(243,194,243+214*min(1,use),194,use>1?red:mint,8);
        W(350,220,"NR = "+cost(i,j)+" / "+stock+" cm",use>1?red:mint,17);
      },
      grips:()=>[rail(0,line(14,112+size(0),107,112+size(14),107),blue),rail(1,spool,gold)],
      live:([i,j])=>"R = "+label(i)+"    N = "+turns(j)+"    "+(cost(i,j)>stock?"線長不足":"B = "+num(field(i,j),3)+" µT"),
      judge([i,j]){
        if(cost(i,j)>stock)return {ok:false,note:"繞不到這麼多匝。把半徑和匝數的乘積跟拆下前比較。"};
        const share=field(i,j)/peak,ok=share>=.99-1e-10;
        return {ok,note:(ok?"線長固定，增加半徑會犧牲匝數。探頭的位置也會改變兩者的取捨。":
          cost(i,j)+5*r(i)<=stock?"還能繞一組。先讓這個半徑發揮最大磁場，再試其他線筒。":
          "這個半徑已繞滿。換一個線筒，再用接近原線長的匝數比較。")+"  B / Bₘₐₓ = "+num(100*share,3)+"%"};
      }
    };
  });

  kit.consequence.add("photoelectric","哪些角度的電子能越網？",c=>{
    const W0=c.sample,U=[.3,.55,.8][c.round],bands=[5.2,5.8],color=[blue,gold];
    const tracks=bands.map((_,k)=>list(28,i=>point(39+235*k,177,103,(3*i-90)*rad)));
    const energy=(k,i)=>(bands[k]-W0)*cos(i*3*rad)**2;
    // A zero normal speed at the mesh does not count as crossing it.
    const through=(k,i)=>energy(k,i)-U>1e-9,angle=i=>3*i+"°";
    const limit=bands.map((_,k)=>list(28,i=>i).filter(i=>through(k,i)).at(-1));
    return {
      ask:"沿用功函數 "+W0+" eV 的金屬。在與金屬平行的電網上加 "+U+" V 反向電壓。左右分別照射 5.2、5.8 eV 的光子，各取逸出動能最大的電子，從法線向右轉，找出仍能穿網的最大發射角。每格 3°，恰好停在網面不算。",
      hint:"每張角度盤右側的小圖畫電子離板高度隨時間的變化。光子能量扣掉功函數後，所得動能只有 cos²θ 的比例能用來克服逆場。比較它與反向電壓的數值，再試下一格還能不能越網。",
      axes:bands.map(E=>axis(E+" eV"+" 發射角",28,0,angle)),example:limit,
      draw(a,t){
        L(240,13,240,228,steel,2);
        for(let k=0;k<2;k++){
          const x=39+k*235,col=color[k],track=tracks[k],i=a[k];
          W(x+34,18,bands[k]+" eV",col,18);
          W(x+143,18,"−"+U+" V",ink,17);
          L(x-25,43,x+186,43,dim,3.4);
          for(let n=0;n<=17;n++)L(x-24+12*n,38,x-24+12*n,48,dim,1.7);
          L(x,175,x,51,dim,1.5,true);
          R(x-25,177,133,12,steel,ink,2);
          if(i)P([[x,177],...track.slice(0,i+1)],col,1.6,k?"#403422":"#113956",true);
          P(track,dim,2.2);
          for(let d=0;d<=28;d+=2){
            const u=(3*d-90)*rad;
            L(...point(x,177,d%10?97:90,u),...track[d],dim,d%10?1.4:2.5);
          }
          A(x-28,102,x-3,172,violet,2.7);
          dot(x-28+25*t,102+70*t,violet,4);
          L(x,177,...track[i],col,4);port(x,177);
          // Height versus time, not a bent spatial path. Distances
          // are in grid gaps. Both charts share the same time scale.
          // Outside the retarding region the normal speed is constant.
          const ratio=energy(k,i)/U,u=sqrt(ratio),passes=through(k,i);
          const w=sqrt(max(0,ratio-1)),cross=1/(u+w);
          const limit=passes?min(2,cross+.04/w):abs(ratio-1)<1e-9?1:2*u;
          const at=z=>{
            const h=passes&&z>cross?1+2*w*(z-cross):z*(2*u-z);
            return [x+118+34*z,177-134*h];
          };
          L(x+118,177,x+118,49,steel,1.8);A(x+118,177,x+193,177,dim,1.5);
          P(curve(56,f=>at(limit*f)),col,2.7);
          dot(...at(t*limit),ink,3.5);
          dot(...at(passes?cross:min(u,limit)),col,4);
          W(x+188,193,"t",dim,16);
          W(x+18,214,angle(i),col,19);
          W(x+128,214,"K⊥ "+num(energy(k,i),4)+" eV",ink,16);
        }
      },
      grips:()=>tracks.map((track,k)=>rail(k,track,color[k])),
      live:a=>a.map((v,k)=>angle(v)+"\u202fK⊥\u202f=\u202f"+num(energy(k,v),4)+" eV").join("      "),
      judge(a){
        const k=a.findIndex((i,n)=>!through(n,i)||through(n,i+1));
        if(k<0)return {ok:true,note:"兩個角度都在通過的邊界。即使動能足夠，沿網面滑行的部分也無法幫電子越網。"};
        return {ok:false,note:bands[k]+" eV    "+(through(k,a[k])?"能過網，下一格也能。繼續偏離法線，測試垂直動能的下限。":
          "法線方向的動能不足。朝法線靠近，留意速度分量和動能分量的比例不同。")};
      }
    };
  });

  kit.consequence.add("x-ray-tube","兩次曝光的布拉格反射",c=>{
    const read=[40,50,60][c.round],shift=c.sample,lambda=read-shift;
    const theta=m=>Math.asin(m*lambda/160)/rad,color=[blue,gold];
    const arcs=[159,110].map(r=>list(60,i=>point(191,188,r,-2*i*rad)));
    const mark=i=>2*i+"°";
    return {
      ask:"同一台光譜儀把新譜線讀成 "+read+" pm，零偏為 "+pm(shift)+" pm。晶面間距 80 pm。分兩次轉晶體，把外環藍探頭放在一階峰、內環金探頭放在二階峰。從入射方向逆時針量到反射束，取最近的 2°。",
      hint:"先從讀值扣掉零偏。布拉格條件是 2d sin θ = nλ。θ 是光束與晶面的夾角，探測器相對入射方向要轉過兩倍的角度。",
      axes:[axis("一階散射角",60,0,mark),axis("二階散射角",60,0,mark)],example:[1,2].map(m=>round(theta(m))),
      draw(a,t){
        W(54,29,read+" pm",ink,18);
        W(54,62,"Δλ",dim,17);W(54,85,pm(shift)+" pm",dim,17);
        A(16,188,163,188,violet,3.5);
        L(191,188,364,188,dim,1.5,true);
        for(let k=0;k<2;k++){
          const arc=arcs[k],i=a[k],r=k?110:159,col=color[k];
          P(arc,dim,1.8);
          for(let j=0;j<=60;j+=2)L(...point(191,188,r-(j%10?5:11),-2*j*rad),...arc[j],dim,1.7);
          L(191,188,...arc[i],col,k?2.4:3.4,!!k);
          W(419,54+94*k,"n = "+(k+1),col,17);
          W(419,84+94*k,mark(i),col,20);
        }
        C(191,188,26,"#0e192a",steel,2);
        const active=t<.5?0:1,beta=-a[active]*rad;
        for(const h of [-8,0,8]){
          const [x,y]=point(191,188,h,beta+PI/2);
          L(...point(x,y,-18,beta),...point(x,y,18,beta),color[active],2.8);
        }
        dot(...point(191,188,(active?110:159)*(t*2-active),2*beta),ink);
        W(65,219,"d = 80 pm",ink,17);
        W(319,218,"2θ",dim,19);
      },
      grips:()=>arcs.map((a,k)=>rail(k,a,color[k])),
      live:a=>a.map((i,k)=>"n = "+(k+1)+"    2θ = "+mark(i)+"    θ = "+i+"°").join("      "),
      judge(a){
        const k=a.findIndex((n,i)=>!equal(n,theta(i+1),.5));
        if(k<0)return {ok:true,note:"兩次曝光都符合。同一波長下，二階峰把 sin θ 變成兩倍，散射角本身不一定是兩倍。"};
        const i=a[k],m=k+1,implied=160*sin(i*rad)/m;
        return {ok:false,note:"n = "+m+"    λ ≈ "+num(implied,1)+" pm    "+(equal(i*2,theta(m),1)?
          "這是光束和晶面的夾角。探測器讀的是改變方向的總角度。":
          "檢查零偏的正負，再用散射角的一半代入公式。兩階推回的波長應相同。")};
      }
    };
  });
})(window.ProbeLab);
