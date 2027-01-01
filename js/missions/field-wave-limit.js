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

  kit.field("pendulum","改造長短拍擺鐘",v=>{
    const [side,cycle,extra]=[[1,1,"左拍比右拍長 0.4 s。"],[-1,1.4,"左、右拍時長比 3∶4。"],[1,1.8,"右拍占整個週期的 4/9。"]][v];
    const times=(l,p)=>[Math.sqrt(l-(side<0?p:0))/10,Math.sqrt(l-(side>0?p:0))/10];
    const Y=d=>18+1.54*d;
    return {
      prompt:"小角擺在中央碰到正下方的釘，向"+(side>0?"右":"左")+"擺時改繞釘轉。每側從過中央到返回算一拍。取 π²＝10、g＝10 m/s²。調成週期 "+cycle+" s。"+extra,
      hint:"每拍等於該側單擺週期的一半。先分出兩拍各幾秒，再用拍長 t＝π√(有效擺長/g) 算兩段有效長度。",
      why:"碰釘後，只有釘下的線能擺動。短側走得快，兩側的時間仍要相加。若只把釘往下移，哪一拍會改變？",
      axes:[{label:"全長（cm）",choices:range(49,100,3),start:9,rail:true},{label:"釘距支點（cm）",choices:range(4,40,4),start:4,rail:true}],
      gesture:"上下拉藍色擺錘和金色釘座。兩側弧線放大顯示，試擺後讀取兩拍時長。",
      action:"試擺兩拍",
      aim(x,y,[l,p],g){
        if(g.x>280||g.x<45)return null;
        if(g.first)g.peg=g.x>205||Math.abs(y-Y(p))<Math.abs(y-Y(l));
        return g.peg?[1,pick((y-18)/6.16-1,10)]:[0,pick(((y-18)/1.54-49)/3,18)];
      },
      judge([l,p]){
        const [a,b]=times(l,p),total=Math.abs(a+b-cycle)<1e-8;
        const ok=total&&Math.abs([a-b-.4,4*a-3*b,b*9-4*cycle][v])<1e-8;
        return [ok,"左 "+F(a)+" s、右 "+F(b)+" s、T = "+F(a+b)+" s。"+(ok?"兩拍的長短和總時長都吻合。":total?"總時長對了，重新分配長短拍。":Math.abs(Math.max(a,b)-[.7,.8,1][v])>1e-8?"用全長先定下較長的一拍。":"長拍已對。移動釘座只會改變短拍。")];
      },
      motion:{ms:3650,labels:["中央向左起擺","比對兩拍擺長","回到中央計時"]},
      draw({L,A,C,R,W,P,blue,gold,dim,steel,ink,bg,mint},[l,p],tested,replay=1){
        const X=153,h=Y(l),k=Y(p),t=times(l,p);
        const elapsed=tested?(t[0]+t[1])*replay:0;
        const swing=elapsed<t[0]?-1:1;
        let bob=[X,h];
        R(112,8,82,10,steel,dim);
        L(252,18,252,173,steel,4);
        for(let f=0;f<=100;f+=5)L(252,Y(f),f%10?258:264,Y(f),dim,1.5);
        for(const sign of [-1,1]){
          const pivot=sign===side?k:18,r=h-pivot,a=.35*Math.sqrt((h-18)/r),c=sign===side?gold:blue;
          const at=u=>[X+sign*r*Math.sin(a*u),pivot+r*Math.cos(a*u)];
          if(tested&&sign===swing){
            const progress=sign<0?elapsed/t[0]:(elapsed-t[0])/t[1];
            bob=at(Math.sin(pi*progress));
          }
          L(X,pivot,...at(1),dim,1.6,true);
          P(line(16,at),c,2.5);C(...at(1),5,bg,c);
        }
        const pivot=tested&&swing===side?k:18;
        L(X,18,X,pivot,ink,2);L(X,pivot,...bob,ink,2);C(X,18,4,ink);
        L(X,k,252,k,steel,6);R(221,k-8,23,16,gold);C(X,k,4.5,gold,bg);
        C(...bob,8.5,blue,bg);L(89,h,X-12,h,blue,1.5,true);
        W(54,h,l+" cm",blue,17);W(54,24,p+" cm",gold,17);
        L(289,21,289,179,steel,1.5);
        for(let i=0;i<2;i++){
          const y=74+55*i,c=side===(i?1:-1)?gold:blue;
          W(320,y,i?"R":"L",c,18);R(342,y-10,110,20,bg,steel);
          const read=clamp(elapsed-(i?t[0]:0),0,t[i]);
          if(tested)R(342,y-10,read*110,20,c);
          W(397,y+25,tested?F(read)+" s":"? s",ink,17);
        }
        W(383,28,"T = "+cycle+" s",mint,18);
      }
    };
  });


  kit.field("spring-measure-k","把感測環拉到定位線",v=>{
    const [a,b,target,load]=[[4,2,12,4],[1,3,18,3],[2,1,13,6]][v],X=x=>30+x*14;
    const balance=(l,r)=>{
      const force=(r-l-10)/(2/a+2/b);
      return [l+5+2*force/a,force];
    };
    return {
      prompt:"藍、金兩彈簧原長各 5 cm，各拉長 2 cm 需要 "+a+"、"+b+" N。調兩端支架，使中間無摩擦的小環靜止於 "+target+" cm 刻線，兩側張力各 "+load+" N。遵守虎克定律。",
      hint:"把每支彈簧拉到指定張力，算出各自的伸長量。從小環的位置向左右量時，還要加上什麼長度？",
      why:"小環不加速，兩彈簧的拉力相等。軟的一邊伸得更多。若兩支架都往右挪 1 cm，張力和環的位置各有什麼改變？",
      axes:[{label:"左支架（cm）",choices:range(0,9),start:1,rail:true},{label:"右支架（cm）",choices:range(21,30),start:7,rail:true}],
      gesture:"左右移動兩端的立柱。白圈隨張力平衡移動，試拉後比較刻線和兩側張力。",
      action:"讀取張力",
      aim(x,y,_,g){return g.x<190?[0,pick((x-30)/14,10)]:g.x>290?[1,pick((x-30)/14-21,10)]:null},
      judge([l,r]){
        const [x,f]=balance(l,r),ok=Math.abs(x-target)+Math.abs(f-load)<1e-8;
        return [ok,"x = "+F(x)+" cm、F = "+F(f)+" N。"+(ok?"感測環在刻線上，張力也符合。":Math.abs(f-load)<1e-8?"張力合適。保持兩支架距離，整組平移。":f>load?"張力過大，兩支架要靠近一些。":"張力不足，兩支架還能再分開。")];
      },
      motion:{ms:2850,labels:["由兩簧原長開始","緩拉右支架","檢查兩側張力"]},
      draw({L,A,S,C,R,W,blue,gold,mint,steel,dim,bg,ink},[l,r],tested,replay=1){
        const right=tested?l+10+replay*(r-l-10):r;
        const [p,f]=balance(l,right),x=X(p);
        R(20,121,440,12,steel,dim);L(X(target),57,X(target),146,mint,2,true);
        for(let j=0;j<=30;j++){
          L(X(j),136,X(j),j%5?143:150,dim,1.5);
          if(j%5===0)W(X(j),167,j,ink,17);
        }
        if(tested)L(X(r),55,X(r),135,gold,2,true);
        for(const [edge,sign,c] of [[l,1,blue],[right,-1,gold]]){
          const h=X(edge);
          R(h-10,60,20,69,c,ink);R(h-16,116,32,14,c);
          C(h,89,6,bg,ink);S(h+sign*6,89,x-sign*8,89,8,11,c);
          const marker=sign<0?X(r):h;
          L(marker,57,marker,43,c,2);W(marker,30,sign<0?r:edge,c,17);
          if(tested)A(x-sign*11,66,x-sign*(11+f*5),66,c);
        }
        C(x,89,9,bg,ink,4);L(x,99,x,136,ink,2);
        W(240,20,tested?F(f)+" N":"F = ?",ink,18);
        W(240,43,tested?F(p)+" cm":"x = ? cm",mint,17);
      }
    };
  });


  kit.field("thermo1","用落錘分配內能",v=>{
    const [mass,flow,u,w]=[[2,1,-30,130],[3,1,70,50],[1,-1,120,-20]][v];
    const result=(side,h,q)=>[(1-side)*mass*10*h-flow*q,side*mass*10*h+flow*q];
    return {
      prompt:"兩剛性槽對外絕熱。"+mass+" kg 落錘位能全變成一槽的攪拌功，另有熱從 "+(flow>0?"A 到 B":"B 到 A")+"。取 g＝10 m/s²。讓 A、B 內能依序改變 "+u+"、"+w+" J。",
      hint:"把兩槽視為整體，槽間傳熱會互相抵消。用總內能變化求落距，再看哪一槽只靠傳熱就能達標。",
      why:"外界對系統作的功增加內能。兩槽互傳的熱只改變分配。若錘停下時還有一部分能量留在飛輪，兩槽所得內能會怎樣變？",
      axes:[{label:"攪拌槽",choices:[[0,"A"],[1,"B"]]},{label:"落距（m）",choices:range(1,10),start:1,rail:true},{label:"傳熱（J）",choices:range(10,80,10),start:3,rail:true}],
      gesture:"在 A 或 B 上方放下落錘，向下拖得越遠，攪拌功越多。從下往上點選中間的傳熱格，每格 10 J。",
      action:"放錘傳熱",
      aim(x,y,_,g){
        if(g.x>196&&g.x<284)return [2,pick((139-y)/14,8)];
        return [[0,x<240?0:1],[1,pick((y-21)/8-1,10)]];
      },
      judge([side,h,q]){
        const [a,b]=result(side,h,q),ok=a===u&&b===w;
        return [ok,"ΔUₐ = "+a+" J、ΔUᵦ = "+b+" J。"+(ok?"落錘提供 "+(a+b)+" J，傳熱分配正確。":a+b!==u+w?"兩槽合計還不對，先改落距。":(side?u:-w)*flow>=0||Math.abs(side?u:w)>80?"只靠傳熱的那槽無法達標。改掛另一邊。":"攪拌功合適。比較沒裝落錘那一槽的變化。")];
      },
      motion:{ms:3400,labels:["落錘開始下降","攪拌功進入槽內","核算槽間傳熱"]},
      draw({L,A,C,R,W,P,blue,gold,mint,dim,steel,ink,bg,red},[side,h,q],tested,replay=1){
        const drop=tested?h*Math.min(2*replay,1):h,heat=tested?q*Math.max(2*replay-1,0):q;
        const d=result(side,drop,heat),y=21+8*drop;
        for(let i=0;i<2;i++){
          const x=93+i*294,k=i?-1:1,c=i?gold:blue,a=x+k*60;
          R(x-68,111,136,46,bg,c,10);R(x-63,123,126,29,steel);
          L(x,21,a,21,dim,3);C(x,21,12,steel,c);C(x,21,4,c);
          const angle=tested&&side===i?pi*.4*drop:0;
          L(x,21,x,137,dim,4);
          L(x-25*Math.cos(angle),131,x+25*Math.cos(angle),143,c,7);
          L(x-8*Math.sin(angle),21-8*Math.cos(angle),x+8*Math.sin(angle),21+8*Math.cos(angle),c,2);
          L(a,21,a,102,steel,2,true);
          if(side===i){L(a,21,a,y,ink,2);R(a-14,y-9,28,18,mint,bg);A(a+k*23,20,a+k*23,y,mint,2)}
          W(x-k*35,70,i?"B":"A",c,21);
          W(x,177,tested?(d[i]>.05?"+":"")+(+d[i].toFixed(1))+" J":"ΔU = ?",c,17);
        }
        for(let i=0;i<8;i++){
          const y=134-14*i;
          R(217,y,46,10,bg,i*10<q?red:steel);
          if(heat>i*10){
            const w=46*clamp(heat/10-i,0,1);
            R(flow>0?217:263-w,y,w,10,red);
          }
        }
        A(240-flow*29,22,240+flow*29,22,red);
        W(240,174,(+heat.toFixed(1))+" J",ink,18);
      }
    };
  });


  kit.field("surface-tension","開閥前配平雙泡",v=>{
    const [g1,g2,d,area]=[[30,45,0,52],[40,20,20,32],[30,30,-10,52]][v];
    const pressure=(a,b)=>[4*g1/a,d+4*g2/b];
    const scale=6.5;
    return {
      prompt:"相通管兩端各有一顆球形肥皂泡。A、B 表面張力 "+g1+"、"+g2+" mN/m，外壓 B−A＝"+d+" Pa。調到截面積合計 "+area+"π mm²，開閥瞬間沒有氣流。",
      hint:"肥皂泡有兩個表面，內壓比外壓高 4γ/r。用 mN/m 和 mm 算出 Pa。找半徑平方和正確的配對，再比較內壓。",
      why:"兩泡必須內壓相同，外壓差也要計入。若原本外壓、表面張力和半徑都相同，把一顆泡稍微吹大後打開閥，半徑差會縮小嗎？",
      axes:[{label:"A 半徑（mm）",choices:range(2,10),start:5,rail:true},{label:"B 半徑（mm）",choices:range(2,10),start:1,rail:true}],
      gesture:"從兩顆泡的中心向外拖，調整半徑。開閥時看氣流方向，壓力以 A 的外壓為零。",
      action:"瞬開閥門",
      aim(x,y,_,g){
        const i=g.x>240?1:0;
        return [i,pick(Math.hypot(x-(110+260*i),y-99)/scale-2,9)];
      },
      judge([a,b]){
        const [p,r]=pressure(a,b),size=a*a+b*b,ok=Math.abs(p-r)<1e-8&&size===area;
        return [ok,"pₐ−pᵦ = "+F(p-r)+" Pa、S = "+size+"π mm²。"+(ok?"內壓配平，截面積也正確。":size!==area?"先檢查兩個半徑的平方和。":p>r?"氣體往 B 流。試著把較大半徑留給 A。":"氣體往 A 流。試著把較大半徑留給 B。")];
      },
      motion:{ms:2500,labels:["先量兩泡內壓","比較閥兩側壓力","觀察開閥瞬間"]},
      draw({L,A,C,R,W,P,blue,gold,mint,bg,ink,dim,steel},[a,b],tested,replay=1){
        const p=pressure(a,b);
        R(110,92,260,14,steel,dim);R(230,84,20,30,bg,dim);
        const turn=tested?pi/2*clamp((replay-.5)*3,0,1):0,dx=15*Math.sin(turn),dy=15*Math.cos(turn);
        L(240-dx,99+dy,240+dx,99-dy,mint,5);
        if(tested){
          for(const [i,value]of p.entries()){
            const s=i?-1:1,c=i?gold:blue,reach=Math.min(2*replay,1);
            A(240-s*53,61,240-s*(53-.52*value*reach),61,c,3);
          }
          if(replay>=5/6){
            if(Math.abs(p[0]-p[1])<1e-8)W(240,45,"=",ink,23);
          else{
              const s=Math.sign(p[0]-p[1]);A(240-40*s,99,240+40*s,99,ink,3);
              C(240+23*s*clamp((replay-5/6)*6,0,1),99,4,mint,bg);
            }
          }
        }
        [a,b].forEach((r,i)=>{
          const c=i?gold:blue,x=110+260*i,k=r*scale;
          W(x,20,(i?"B  ":"A  ")+r+" mm",c,17);
          C(x,99,k,bg,c,2.5);C(x,99,k-3,c+"18",c,1);
          P(line(13,t=>[x+(k-6)*Math.cos(3.56+t*.92),99+(k-6)*Math.sin(3.56+t*.92)]),ink,2);
          const tip=x+(i?.8:-.8)*k;
          L(x,99,tip,99+.6*k,c,2);C(x,99,3,c);C(tip,99+.6*k,4,c,ink);
          W(x,179,tested?F(p[i])+" Pa":"? Pa",c,17);
        });
        W(240,148,(a*a+b*b)+"π mm²",ink,17);
      }
    };
  });


  kit.field("wave-types","追蹤縱波裡的粒子",v=>{
    const [u,c,wide]=[[[0,1,3,-1,-2,0,1,0],20,false],[[1,0,-1,-2,3,2,0,1],-10,true],[[0,-2,-1,1,-1,-2,1,0],30,true]][v];
    const du=u.slice(1).map((a,j)=>a-u[j]),X=j=>44+j*56,mid=j=>X(j+.5)+(u[j]+u[j+1])*2.8;
    return {
      prompt:"折線縱波向"+(c<0?"左":"右")+"以 "+Math.abs(c)+" mm/s 傳。原距 10 mm 的各標記水平位移如上圖（mm）。夾住此刻最"+(wide?"疏":"密")+"的一段，畫出段內粒子的瞬時速度。向右為正。",
      hint:"先用右點位移減左點位移，看間距如何改變。波形平移時，固定位置會接到上游的位移。粒子速度＝負的帶號波速乘位移圖斜率。",
      why:"波形往前傳，粒子只在原位附近往復。壓縮看位移的空間變化。若同一張圖其實是向反方向傳的波，哪一段最密？粒子速度呢？",
      axes:[{label:"區段",choices:range(0,6).map(j=>[j,j+"–"+(j+1)]),start:4,rail:true},{label:"粒子速度（mm/s）",choices:range(-15,15),start:15,rail:true}],
      gesture:"從相鄰兩粒子間的空隙拖到下方速度尺，中央是零，向右為正。也可點折線選段、拖金點微調。量測後比較兩支箭頭。",
      action:"追蹤粒子",
      aim(x,y,[j,s],g){
        if(g.first){
          if(g.y>=30&&g.y<=88&&g.x>=34&&g.x<=446)g.segment=pick((g.x-44)/56-.5,7);
          else if(g.y>=99&&g.y<=148&&g.x>=25&&g.x<=455){
            // 用變形後的間隙定位，而不是從原本等距的標號切段。
            const right=u.findIndex((a,i)=>i>0&&g.x<=X(i)+a*5.6);
            g.segment=right<0?6:right-1;
          }else if(g.y>=152&&Math.abs(g.x-240-12*g.values[1])<=27)g.correcting=true;
        }
        if(g.correcting)return [1,pick(15+g.values[1]+(x-g.x)/12,31)];
        if(g.segment==null)return null;
        if(y<152)return [[0,g.segment],[1,15+g.values[1]]];
        return [[0,g.segment],[1,pick((x-240)/12+15,31)]];
      },
      judge([j,s]){
        const best=du[j]===(wide?Math.max(...du):Math.min(...du)),speed=-c*du[j]/10,ok=best&&speed===s;
        return [ok,"Δx = "+(10+du[j])+" mm、v = "+speed+" mm/s。"+(ok?"間距與粒子運動都判對了。":!best?"把位移加到原來位置，再比兩個標記相距多遠。":Math.sign(speed)!==Math.sign(s)?"想像整條折線前進一小格，原地的位移正在增加還是減少？":"方向對了，用每 10 mm 的位移變化量換算速度。")];
      },
      motion:{ms:2950,labels:["鎖定段內粒子","波形平移一小段","比對粒子運動"]},
      draw({L,A,C,R,W,P,blue,gold,mint,steel,dim,ink,bg},[j,s],tested,replay=1){
        const point=i=>[X(i),61-7*u[i]],actual=i=>X(i)+u[i]*5.6;
        const move=tested?Math.sign(c)*.44*replay:0;
        L(27,61,453,61,steel,2,true);
        P(u.map((d,i)=>point(i)),blue,2.5);L(...point(j),...point(j+1),gold,4);
        if(tested){
          const midX=X(j+.5),height=61-7*(u[j]+(.5-move)*du[j]);
          L(midX,32,midX,86,dim,1.5,true);
          L(X(j+move),61-7*u[j],X(j+1+move),61-7*u[j+1],mint,3);
          C(midX,height,5,mint,bg);
        }
        L(26,128,454,128,steel,3);
        for(let i=0;i<8;i++){
          const c=i===j||i===j+1?gold:blue;
          W(X(i),20,u[i],c,17);C(...point(i),4,c,bg);
          W(X(i),99,i,dim,17);L(X(i),111,actual(i),127,dim,1.5,true);
          C(actual(i),128,6,c);
        }
        P([[actual(j),135],[actual(j),145],[actual(j+1),145],[actual(j+1),135]],gold,3);
        const x=mid(j),vel=-c*du[j]/10;
        L(60,179,420,179,steel,2);
        for(let n=-15;n<=15;n++)L(240+n*12,175,240+n*12,n%5?183:188,n%5?steel:dim,1.4);
        L(240,155,240,191,ink,1.5,true);
        C(240,179,4,gold);A(240,179,240+s*12,179,gold,4);C(240+s*12,179,7,gold,ink);
        if(tested){
          const xx=x-5.6*move*du[j];
          C(x,128,4,bg,mint);L(x,128,xx,128,mint,2);C(xx,128,5,mint,bg);
          A(240,161,240+vel*12,161,mint,3);C(240,161,3,mint);
        }
        W(27,178,"v",dim,18);W(451,178,s,ink,17);
      }
    };
  });


  kit.field("resonance-tube","把反射管接成消音器",v=>{
    const [c,off,on]=[[340,425,850],[340,680,340],[320,200,400]][v];
    const length=(a,b,d)=>10+a+b+d;
    const read=(l,end,f)=>2*Math.abs(Math.cos(pi*(2*l*f/(100*c)+end/2)));
    return {
      prompt:"管長 10 cm，可接三段彎管。入口比較原聲與一次等幅反射的聲壓。聲速 "+c+" m/s，忽略端點修正。使 "+off+" Hz 相消、"+on+" Hz 最強。",
      hint:"管內來回走兩倍管長。聲壓在開口端反射會反相，在封閉端不反相。先比較兩頻率的倍數，哪一個走半圈時另一個剛好走一圈？",
      why:"傳播相位和端點反射共同決定相消或增強。若反射波在途中損失部分振幅，原來最安靜的頻率還會完全消失嗎？",
      axes:[5,10,20].map((d,i)=>({label:"+"+d+" cm",choices:[[0,"直通"],[d,"繞行"]],start:i===0?1:0})).concat({label:"管口",choices:[[0,"封閉"],[1,"開放"]]}),
      gesture:"點彎管或直管切換路徑，點最右端裝卸端蓋。數字是繞路增加的公分數。試音後看兩音的合成振幅。",
      action:"發送兩音",
      aim(x,y,_,g){
        if(!g.first||y>137||x<39)return null;
        const i=x>=377?3:pick((x-102)/105,3);
        return [i,g.values[i]===0?1:0];
      },
      judge([a,b,d,e]){
        const l=length(a,b,d),s=read(l,e,off),r=read(l,e,on),ok=s<1e-8&&r>2-1e-8;
        return [ok,l+" cm、"+off+" Hz ×"+F(+s.toFixed(4))+"、"+on+" Hz ×"+F(+r.toFixed(4))+"。"+(ok?"一音消失，另一音加倍。":s>2-1e-8&&r<1e-8?"明顯強弱剛好相反。只換端蓋看看。":s<1e-8?"第一音已消失，檢查第二音回程後相差幾圈。":"先找使第一音來回後與原聲反相的管長和端蓋。")];
      },
      motion:{ms:3600,labels:["從管口送聲","比較開閉端反射","疊加返回聲壓"]},
      draw({L,C,R,W,P,blue,gold,steel,ink,bg,dim,mint},[a,b,d,e],tested,replay=1){
        const l=length(a,b,d),path=[[22,108]];
        L(21,108,425,108,steel,16);
        L(21,108,425,108,blue,6);C(22,108,9,gold,bg);
        [a,b,d].forEach((f,i)=>{
          const x=102+i*105,t=108-17*2**i,c=f?blue:dim;
          const p=[[x-32,108],[x-32,t],[x+32,t],[x+32,108]];
          if(f)path.push(...p);P(p,steel,15);P(p,f?blue:bg,6);L(x-32,108,x+32,108,f?bg:blue,6);
          C(x-32,108,5,c);C(x+32,108,5,c);W(x,t-19,"+"+[5,10,20][i],c,17);
        });
        R(399,94,25,28,bg,dim);L(397,108,424,108,blue,6);
        if(!e)R(419,89,12,38,gold,bg);
        else{L(424,95,439,84,gold,4);L(424,121,439,132,gold,4)}
        if(tested){
          path.push([424,108]);
          let cm=l*(1-Math.abs(2*replay-1));
          for(let i=1;i<path.length;i++){
            const [x,y]=path[i-1],[u,v]=path[i];
            const span=(u-x)*10/402+Math.abs(v-y)*5/34;
            if(cm<=span+1e-8){
              C(x+(u-x)*cm/span,y+(v-y)*cm/span,6,replay<.5?ink:gold,bg);break;
            }
            cm-=span;
          }
        }
        W(415,45,l+" cm",ink,17);
        [off,on].forEach((f,i)=>{
          const x=27+i*231,s=read(l,e,f);
          W(x+42,164,f+" Hz",i?mint:gold,17);
          R(x+114,156,87,16,bg,steel);
          if(tested){
            const phase=2*pi*2*l*f*replay/(100*c)+(replay>=.5?e*pi:0);
            const q=x+91;
            C(q,164,17,bg,dim);L(q,164,q+14,164,dim,3);
            L(q,164,q+14*Math.cos(phase),164-14*Math.sin(phase),i?mint:gold,3);
            if(replay===1&&s>.001)R(x+114,156,s*43,16,i?mint:gold);
          }
        });
      }
    };
  });


  kit.field("air-column-resonance","從音高還原量筒尺寸",v=>{
    const [f,vol,k,after]=[[170,160,1,250],[425,-180,1,170],[125,216,3,510]][v],Y=h=>166-h*1.62;
    const width=a=>12*Math.sqrt(a);
    // Side elevation of a constant-depth transfer chamber. Width scales
    // with cross section; the plunger stroke is the change in water level.
    const corner=a=>[154+8*a,Y(Math.abs(vol)/a)];
    const stops=range(4,20,2).map(corner);
    // Keep the air volume in cubic centimetres until the last division.
    // Subtracting two rounded lengths can move an exact 218.75 Hz below
    // the half-way point in the four-significant-figure readout.
    const hz=n=>F(+n.toPrecision(12));
    const read=(a,h,flow=vol)=>{
      const h2=(a*h+flow)/a,air=(90-h)*a-flow;
      return [8500/(90-h),h2>0&&air>0?8500*k*a/air:0,h2];
    };
    return {
      prompt:"直筒高 90 cm，水封氣柱基頻 "+f+" Hz。"+(vol>0?"加入":"抽出")+Math.abs(vol)+" mL 水後，"+(k===3?"第二個共鳴頻率":"基頻")+"為 "+after+" Hz。聲速 340 m/s，忽略管口修正。還原截面積與原水深。",
      hint:"水面到管口的長度，對基頻是 ¼ 波長，對下一個共鳴頻率是 ¾ 波長。由兩次氣柱長度差和水量變化找截面積。",
      why:"改變固定水量時，細筒水位改變得更多。若每次都忽略同一個管口修正量，推算的截面積和原水深會一樣受影響嗎？",
      axes:[{label:"截面積（cm²）",choices:range(4,20,2),start:2,rail:true},{label:"原水深（cm）",choices:range(10,70,3),start:7,rail:true}],
      gesture:"拖左筒浮標調原水深。沿中間的弧線拉動量水槽右上角，改變截面積，保持移水量不變。右筒顯示移水後的結果。",
      action:"移水試鳴",
      aim(x,y,_,g){
        if(g.x<146)return [1,pick(((166-y)/1.62-10)/3,21)];
        if(g.x>333||g.y<53)return null;
        const dist=stops.map(([u,w])=>(u-x)**2+(w-y)**2);
        return [0,dist.indexOf(Math.min(...dist))];
      },
      judge([a,h]){
        const [x,y,h2]=read(a,h),ok=Math.abs(x-f)+Math.abs(y-after)<1e-7;
        return [ok,"f₁ = "+hz(x)+" Hz。"+(!y?(h2<=0?"水不足，無法保持水封。":"水到筒口，無法保持氣柱。"):"移水後 "+hz(y)+" Hz。"+(ok?"兩次共鳴都重現了。":Math.abs(x-f)>1e-7?"先用原水深決定第一次的基頻。":k===3?"別忘了第二個峰對應三倍基頻，再檢查水位差。":"第一次正確。筒越粗，同樣水量改變的水位越少。"))];
      },
      motion:{ms:3000,labels:["記錄原氣柱","追蹤水位變動","比較共鳴讀數"]},
      draw({L,A,C,R,W,P,blue,gold,mint,dim,steel,bg,ink,red},[a,h],tested,replay=1){
        const request=tested?vol*replay:0,flow=clamp(request,-a*h,a*(90-h));
        const [x,y,h2]=read(a,h,flow),w=width(a);
        for(const i of [0,1]){
          const cx=79+i*322,d=i?h2:h,top=Y(d),c=i?gold:blue;
          const open=!i||tested;
          if(open&&d>0)R(cx-w,top,w*2,Y(0)-top,"#1b516f","none",0);
          P([[cx-w,Y(90)],[cx-w,Y(0)],[cx+w,Y(0)],[cx+w,Y(90)]],open?dim:steel,3);
          for(let z=10;z<=80;z+=10)L(cx-w,Y(z),cx-w+(z%20?7:12),Y(z),dim,1.5);
          if(open){
            L(cx-w,top,cx+w,top,c,3);
            if(i)L(cx-w+3,Y(h),cx+w-3,Y(h),blue,2,true);
            if(tested&&(!i||y)){
              P(line(40,t=>[cx+Math.sin((i?k:1)*pi*t/2)*w*.65,top-(top-Y(90))*t]),mint,3);
            }
            if(!i){
              C(cx,top,8,blue,bg);L(cx-3,top,cx+3,top,bg,2);
            }else if(!y)for(const sign of [-1,1])L(cx-12,90+sign*12,cx+12,90-sign*12,red,3);
          }
          W(cx,185,tested?(i?(y?hz(y)+" Hz":"×"):hz(x)+" Hz"):i?"? Hz":h+" cm",i&&!y&&tested?red:c,17);
        }
        const [right,high]=corner(a),charge=vol>0?vol-flow:-flow,plunger=Y(charge/a);
        // The empty outline still shows the requested stroke during suction.
        R(154,high,8*a,166-high,bg,dim,1);
        if(charge>0)R(154,plunger,8*a,166-plunger,"#286c86","none",0);
        L(154,high,154,166,dim,3);L(right,high,right,166,gold,3);
        L(154,166,right,166,dim,3);
        L(154,plunger,right,plunger,ink,4);
        L(154+4*a,plunger,154+4*a,plunger-18,dim,4);
        L(146+4*a,plunger-18,162+4*a,plunger-18,ink,4);
        P(line(40,t=>corner(4+16*t)),gold,1.6);
        for(const [u,z] of stops)C(u,z,3,bg,gold,1.6);
        C(right,high,7,gold,bg);
        const rounded=(n,scale)=>Math.sign(n)*Math.round(Math.abs(n)*scale+1e-10)/scale;
        const value=tested?rounded(flow,10):vol;
        W(240,21,(value>0?"+":"")+value+" mL",tested&&!y?red:gold,18);
        W(240,185,a+" cm²",ink,17);
        if(tested)W(240,45,"Δh "+rounded(flow/a,100)+" cm",mint,17);
        const sign=Math.sign(vol);
        A(334-11*sign,126,334+11*sign,126,gold,2);
      }
    };
  });


  kit.field("string-harmonic-spectrum","替琴弦找回音準和琴格",v=>{
    const [m,n,f,g]=[[2,1,240,150],[3,2,480,640],[1,3,180,900]][v];
    const tensions=range(4,10).map(k=>k*k),X=x=>28+5.8*x;
    const tones=(t,x)=>[m*20*Math.sqrt(t),n*20*Math.sqrt(t)*50/(50-x)];
    return {
      prompt:"兩端固定的 50 cm 弦，線密度 2.5 g/m。調張力使空弦第 "+m+" 諧波為 "+f+" Hz。再從左按住弦，右段第 "+n+" 諧波須為 "+g+" Hz。按弦不改張力。",
      hint:"第 n 諧波含 n 個半波長。先把兩音都換成各自的基頻。按住後波速 √(張力/線密度) 沒變，基頻與有效弦長成反比。",
      why:"轉弦鈕改變兩種彈法的音高，移琴格只改右段的有效長度。若改用線密度加倍的弦，要保留這兩個音，張力和位置要怎麼改？",
      axes:[{label:"張力（N）",choices:tensions,start:1,rail:true},{label:"距左端（cm）",choices:range(0,30),start:6,rail:true}],
      gesture:"移上弦白點，用脈衝兩毫秒的路程調張力。抓下弦綠色波腹拖到放大尺，讓它帶動按點，也可直接移琴格。試撥後比較節點。",
      action:"輪撥兩音",
      aim(x,y,_,g){
        const stop=g.values[1];
        if(g.first){
          const crest=X(stop+(50-stop)/(2*n));
          if(g.y>=159&&g.y<=198&&g.x>=10&&g.x<=328)g.ruler=true;
          else if(g.y>=22&&g.y<=75&&g.x>88&&g.x<290)g.pulse=true;
          else if(g.y>=102&&g.y<=157&&Math.abs(g.x-crest)<=19&&
            Math.abs(g.x-crest)<Math.abs(g.x-X(stop)))g.crest=true;
          else if(g.y>=102&&g.y<=157&&g.x>=12&&g.x<=217)g.fret=true;
          else if(Math.hypot(g.x-402,g.y-99)<=68&&Math.hypot(g.x-402,g.y-99)>=17)g.peg=true;
        }
        if(g.pulse)return [0,pick((x-28)/23.2-4,7)];
        if(g.ruler||g.crest&&y>=156)return [1,pick((x-21)/10,31)];
        if(g.crest)return [1,pick(stop+(x-g.x)/(5.8*(1-.5/n)),31)];
        if(g.fret)return [1,pick((x-28)/5.8,31)];
        if(g.peg)return [0,pick(Math.atan2(x-402,99-y)/(pi/4)+3,7)];
        return null;
      },
      judge([t,x]){
        const [a,b]=tones(t,x),ok=Math.abs(a-f)+Math.abs(b-g)<1e-7;
        return [ok,"空弦 "+F(a)+" Hz、右段 "+F(b)+" Hz。"+(ok?"兩個指定諧波都準確。":a!==f?"先用空弦的諧波校準張力。":b>g?"空弦已準。右段過短，把琴格移向左端。":"空弦已準。右段還要縮短。")];
      },
      motion:{ms:3900,labels:["同時撥動兩弦","尋找不動的節","比較振動快慢"]},
      draw({L,A,R,P,C,W,blue,gold,steel,bg,mint,ink,dim},[t,x],tested,replay=1){
        const hz=tones(t,x),end=X(50),time=1.12*replay/Math.min(...hz);
        for(let i=0;i<2;i++){
          const y=i?130:50,c=i?gold:blue,l=i?X(x):28;
          P([[20,y-19],[322,y-24],[322,y+24],[20,y+19]],steel,2,"#172b43",true);
          if(i)for(let j=0;j<=30;j+=2)L(X(j),y-18,X(j),y+18,steel,1);
          L(22,y,end,y,dim,2);L(l,y,end,y,c,2.5);
          if(!tested&&!i){
            // 線密度固定，故白點是波速乘以 2 ms，尚未到達右端。
            const d=4*Math.sqrt(t),z=X(d);
            A(34,y,z-10,y,ink,2.2);
            P(line(28,u=>[z-14+28*u,y-13*Math.sin(pi*u)**2]),ink,2.4);
            C(z,y-13,6,ink,bg);
            for(const force of tensions)L(X(4*Math.sqrt(force)),y+4,X(4*Math.sqrt(force)),y+12,blue,2);
          }
          if(i){
            const span=(end-l)/n;
            if(!tested){
              P(line(60,u=>[l+u*(end-l),y-14*Math.sin(pi*n*u)]),gold,2.3);
              for(let j=1;j<n;j++)C(l+j*span,y,3,ink,bg);
            }
            const pin=21+10*x;
            C(l+span/2,y-14,6,mint,bg);
            L(l+span/2,138,pin,170,mint,1.5,true);
            R(10,158,322,29,"#12283c",steel,7);
            L(21,172,321,172,mint,1.4);
            for(let j=0;j<=30;j++)L(21+10*j,172,21+10*j,j%5?178:182,dim,1.4);
            C(pin,172,6,mint,ink);
          }
          if(tested){
            const mode=i?n:m,amp=Math.cos(2*pi*time*hz[i]);
            const shape=f=>line(60,q=>[l+q*(end-l),y+15*f*Math.sin(pi*q*mode)]);
            for(const sign of [-1,1])P(shape(sign),steel,1.5);
            P(shape(amp),mint,3);
            for(let j=1;j<mode;j++)C(l+j*(end-l)/mode,y,3,ink,bg);
          }
          R(l-5,y-24,10,48,c);R(end-5,y-24,10,48,dim);
          if(tested){
            W(i?402:170,y+39,time*hz[i]>=1?F(hz[i])+" Hz":(+((time*1000).toFixed(2)))+" ms",c,17);
            if(i)C(l+(end-l)/(2*n),y-14,5,mint,bg);
          }
          else if(i)W(402,173,x+" cm",gold,17);
          else W(170,89,"2 ms  →  "+4*Math.sqrt(t)+" cm",blue,17);
        }
        C(402,99,49,bg,steel,6);
        for(let z=0;z<7;z++){
          const a=(z-3)*pi/4,s=Math.sin(a),c=Math.cos(a),on=t===tensions[z];
          C(402+59*s,99-59*c,4,on?mint:dim);
          if(on){L(402-30*s,99+30*c,402+42*s,99-42*c,blue,9);C(402+42*s,99-42*c,7,mint)}
        }
        C(402,99,12,steel,ink);W(402,16,t+" N",ink,18);
      }
    };
  });


  kit.field("snell","替光找最快的穿層路線",v=>{
    const n=[[1,1.5,1.33],[1.4,1,1.9],[1.9,1.4,1]][v],X=x=>44+13*x;
    const parts=(a,b)=>[a,b-a,12-b].map((d,i)=>Math.hypot(4,d)*n[i]);
    const path=(a,b)=>parts(a,b).reduce((s,z)=>s+z,0);
    const best=Math.min(...range(0,12).flatMap(a=>range(0,12).map(b=>path(a,b))));
    return {
      prompt:"三層各厚 4 cm，折射率由上到下為 "+n.join("、")+"。A、B 水平相隔 12 cm。兩處交點限整公分格。在所有折線中找傳播時間最短的路徑。",
      hint:"每段長度乘折射率就是光程，總光程越短，時間越少。試走後看周圍八種小改動，先把較多水平距離留給光速快的層。",
      why:"若交點能連續移動，最短光程處各層的 n sin θ 相等。格點只近似這條光路。若每層折射率都乘上同一倍數，最短路徑會改變嗎？",
      axes:[{label:"上界面 x（cm）",choices:range(0,12),start:4,rail:true},{label:"下界面 x（cm）",choices:range(0,12),start:8,rail:true}],
      gesture:"拖動藍、金兩個交點。試走後右側方格比較移動一格的結果，橫向改藍點、縱向往上加大金點 x，綠色代表更快。",
      action:"比較光程",
      aim(x,y,_,g){
        if(g.x>242)return null;
        return [g.y<100?0:1,pick((x-44)/13,13)];
      },
      judge([a,b]){
        const s=path(a,b),ok=s-best<1e-9;
        return [ok,"光程 "+parts(a,b).map(z=>z.toFixed(3)).join(" + ")+" ≈ "+s.toFixed(3)+" cm。"+(ok?"已找到整格路徑中最快的一條。":a>b?"路線折回，多走了一段水平距離。":"試試綠色格對應的改動。斜角格要同時移動兩點。")];
      },
      motion:{ms:3200,labels:["由 A 點出發","逐層累計光程","比較鄰近路線"]},
      draw({L,A,C,R,W,P,blue,gold,steel,bg,dim,ink,mint,red},[a,b],tested,replay=1){
        const t=path(a,b),length=t*replay;
        n.forEach((r,i)=>{
          const y=22+i*52;
          R(35,y,174,52,"rgba(93,176,234,"+(.1+(r-1)*.35)+")",steel,0);
          W(260,y+26,"n="+r,dim,17);
        });
        for(let d=0;d<=12;d++){
          L(X(d),24,X(d),176,steel,1,true);
          for(const h of [74,126])C(X(d),h,2,dim);
        }
        const route=[[44,22],[X(a),74],[X(b),126],[200,178]];
        P(route,ink,3);
        if(tested){
          let left=length;
          for(const [i,p] of parts(a,b).entries()){
            const [x,y]=route[i],[u,v]=route[i+1],f=clamp(left/p,0,1);
            const cx=x+f*(u-x),cy=y+f*(v-y);
            L(x,y,cx,cy,mint,4);
            if(left<=p+1e-8){C(cx,cy,6,mint,bg);break}
            left-=p;
          }
        }
        C(44,22,5,ink);C(200,178,5,ink);W(22,22,"A",ink,17);W(221,178,"B",ink,17);
        C(X(a),74,8,blue,bg);C(X(b),126,8,gold,bg);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          const x=391+31*i,y=93-31*j,u=a+i,w=b+j,valid=u>=0&&u<=12&&w>=0&&w<=12,d=path(u,w)-t;
          const arrived=tested&&(replay===1||length>=t+d);
          R(x-13,y-13,26,26,!i&&!j?ink:!valid?bg:!arrived?steel:d< -1e-8?mint:d>1e-8?red:dim,steel);
          if(arrived&&valid&&(i||j))W(x,y,d< -1e-8?"−":d>1e-8?"+":"=",bg,18);
        }
        A(327,34,455,34,blue,2.5);A(327,137,327,50,gold,2.5);
        W(391,169,tested?length.toFixed(3)+" cm":"Σ nℓ",ink,18);
      }
    };
  });


  kit.field("lens-displacement","把光點投到招牌上",v=>{
    const [D,d,s,y]=[[54,18,20,-2],[45,15,30,4],[64,32,24,3]][v],f=(D*D-d*d)/(4*D);
    const X=p=>227-p*5.5,Y=h=>100-6.6*h;
    const spot=(p,h)=>[f*p/(p-f),-h*s/p,h*(1-s/f)];
    return {
      prompt:"薄凸透鏡在物屏距 "+D+" cm 時有兩個合焦位置，相隔 "+d+" cm。改將招牌固定在鏡後 "+s+" cm。移發光點使像清晰落在高度 "+y+" cm 處，光軸上方為正。",
      hint:"舊光具座上物距和像距的和為全長，差為兩位置間距。先代入薄透鏡公式求焦距，再看通過鏡心的光線如何決定像高。",
      why:"物距決定哪個面合焦，通過鏡心的光線決定倒像的位置。若把招牌移到鏡後一個焦距以內，移動實物還能讓它清楚成像嗎？",
      axes:[{label:"物距（cm）",choices:range(14,36),start:6,rail:true},{label:"光點高度（cm）",choices:range(-5,5),start:6,rail:true}],
      gesture:"在左側方格中拖動藍色光點，右側金圈是招牌上的目標。試投後檢查兩條光線和清晰像面的距離。",
      action:"試投招牌",
      aim(x,y,_,g){return g.x<205?[[0,pick((227-x)/5.5-14,23)],[1,pick((100-y)/6.6+5,11)]]:null},
      judge([p,h]){
        const [q,a]=spot(p,h),focused=Math.abs(q-s)<1e-7,ok=focused&&Math.abs(y-a)<1e-7;
        return [ok,"像距 "+F(q)+" cm、中心光線到屏高 "+F(a)+" cm。"+(ok?"清晰像落在金圈裡。":!focused?q>s?"像面超過招牌，增加物距再試。":"像面還在招牌前，試著縮小物距。":"已經合焦。保持物距，改變光點的高度。")];
      },
      motion:{ms:2600,labels:["光從物點發出","比較兩條入射線","看光斑是否重合"]},
      draw({L,C,R,W,P,blue,gold,dim,bg,steel,mint,ink},[p,h],tested,replay=1){
        const x=X(p),z=Y(h),u=X(-s),[q,a,b]=spot(p,h);
        for(let j=14;j<=36;j++)L(X(j),67,X(j),133,steel,j%5?1:2);
        for(let j=-5;j<=5;j++)L(X(36),Y(j),X(14),Y(j),steel,1);
        L(19,100,418,100,dim,1.5,true);
        R(u-4,21,8,158,steel);L(u,21,u,179,ink,2.5);
        P(line(40,t=>[227+9*Math.cos(2*pi*t),100+55*Math.sin(2*pi*t)]),blue,2,blue+"29",true);
        const enter=tested?Math.min(2*replay,1):1,travel=Math.max(2*replay-1,0);
        const lens=x+(227-x)*enter,screen=227+(u-227)*travel;
        L(x,z,lens,z+(100-z)*enter,blue,2);
        if(tested){
          L(x,z,lens,z,mint,2);
          if(travel>0){
            L(227,100,screen,Y(a*travel),blue,2);
            L(227,z,screen,Y(h+(b-h)*travel),mint,2);
          }
          // Keep both marginal rays visible for an on-axis source.
          if(!h)for(const edge of [-5,5]){
            L(x,100,lens,Y(enter*edge),dim,1.5,true);
            if(travel>0)L(227,Y(edge),screen,Y(edge*(1-travel*s/q)),dim,1.5,true);
          }
          const spread=6.6*5*Math.abs(1-s/q);
          if(travel===1){
            L(u,100-6.6*a-spread,u,100-6.6*a+spread,mint,6);
            C(u,Y(a),4,blue);
          }
        }
        C(u,Y(y),8,"none",gold,3);C(x,z,8,blue,ink);
        W(92,38,p+" cm",blue,18);W(92,164,"h = "+h+" cm",blue,17);
        W(299,25,s+" cm",ink,17);W(280,177,tested&&enter===1?"q = "+F(q)+" cm":"q = ?",mint,17);
        W(438,100,"0",dim,17);
      }
    };
  });


  kit.field("grating","用最窄光束分開雙線",v=>{
    const [w,gap]=[[600,.5],[450,.75],[650,1.25]][v];
    const read=(m,n)=>[m*w/2000,m*n*gap/w];
    const sinc=x=>Math.abs(x)<1e-7?1:(Math.sin(pi*x)/(pi*x))**2;
    return {
      prompt:"光柵間距 2000 nm。正入射雙線平均波長 "+w+" nm，相差 "+gap+" nm。接收器中心限 sin θ ≤ 0.9。用雷利判準找能分辨雙線的最少照明刻線數和級次。",
      hint:"中心方向 sin θ＝mλ/d。照亮 N 條刻線，分辨本領為 mN，至少要達到平均波長除以波長差。適用的最高級次是多少？",
      why:"照亮更多刻線會收窄主峰，提高級次則增加角度差。若只想增大螢幕上兩線的距離，移遠螢幕能改善光柵本身的分辨本領嗎？",
      axes:[{label:"接收級次",choices:range(1,4)},{label:"照明刻線數",choices:range(50,700,50),start:3,rail:true}],
      gesture:"左右推開左方光束的遮板，每格照亮 50 條刻線。點右上方換接收級次。試驗後比較兩峰和合成曲線。",
      action:"分辨雙線",
      aim(x,y,_,g){return g.x<216?[1,pick((x-26)/12-1,14)]:g.y<66?[0,pick((x-252)/60,4)]:null},
      judge([m,n]){
        const [s,r]=read(m,n),ok=s<=.9&&r>=1&&!range(1,4).some(k=>k*w<=1800&&k*(n-50)*gap>=w);
        return [ok,"sin θ = "+F(s)+"、mN = "+m*n+"。"+(ok?"兩峰達到分辨條件，光束已最窄。":s>1?"此級不存在。":s>.9?"此級超出中心轉角限制。":r<1?"分辨本領不夠，比較提高級次與多照幾格的效果。":"已能分辨，試著再少照幾格或改用更高級次。")];
      },
      motion:{ms:3400,labels:["從中央開始掃描","檢查可接收角度","比對峰值與暗點"]},
      draw({L,C,R,W,P,mint,gold,blue,dim,steel,bg,ink,red},[m,n],tested,replay=1){
        const [s,r]=read(m,n),w0=n*12/50;
        for(let j=0;j<14;j++){
          const x=26+j*12;
          if(j*50<n)R(x,40,12,96,blue+"20","none",0);
          for(let k=0;k<4;k++)L(x+3*k,103,x+3*k,138,j*50<n?mint:steel,1.5);
          L(x,84,x+10,84,j*50<n?blue:steel,2);
        }
        L(26,35,26,145,dim,4);
        R(26+w0-4,35,8,106,gold);R(26+w0-10,56,20,19,gold);
        W(110,169,"N = "+n,ink,18);
        for(let k=1;k<=4;k++){
          const x=192+60*k;R(x-24,17,48,34,k===m?blue:bg,steel);
          W(x,34,k,k===m?bg:ink,18);
        }
        L(238,165,448,165,dim,1.5);
        const ratio=s*Math.min(1,s>.9?replay:2*replay);
        if(tested){
          const pos=v=>238+155*v;
          const end=pos(ratio);
          L(238,183,pos(.9),183,mint,3);L(pos(.9),175,pos(.9),192,gold,3);
          L(pos(.9),183,pos(1.3),183,dim,1.5,true);
          P([[end-5,176],[end+5,176],[end,183]],ink,1.5,ink,true);
          C(end,183,4,ratio>.9?red:mint);
        }
        if(!tested||s>.9||replay<=.5)W(343,112,!tested?"?":ratio>.9?"× mλ/d = "+F(s):"sin θ = "+F(ratio),ratio>.9?red:dim,18);
        else{
          const z=1.4+r/2,scan=2*replay-1;
          L(343,64,343,166,steel,1.5,true);
          for(const i of [-1,1,0])P(line(92,t=>{
            const x=(2*t*scan-1)*z;
            const h=i?sinc(x-i*r/2):sinc(x-r/2)+sinc(x+r/2);
            return [238+210*t*scan,165-47*h];
          }),i?i===1?gold:blue:ink,i?1.8:2.6);
        }
      }
    };
  });


  kit.field("camera-exposure","給海岸照片裝漸層減光鏡",v=>{
    const [sky,sea,h,target]=[[8,2,3,12],[2,4,5,10],[8,1,4,8]][v],stops=[2,4,8,-2,-4,-8];
    const rows=(q,y,t)=>range(1,8).map(i=>(i<=h?sky:sea)*t/((q>0?i<=y:i>y)?Math.abs(q):1));
    return {
      prompt:"光圈和感光度固定。取景框由上到下八行，前 "+h+" 行是天空。天空、海面每毫秒各收 "+sky+"、"+sea+" 格。用分區減光鏡和快門讓每行都收到 "+target+" 格。",
      hint:"較暗的一區不需減光。先用它決定快門時間，再比較天空和海面的亮度比。濾鏡邊緣若跨過海平線，哪一行會偏暗？",
      why:"快門影響整張照片，濾鏡只減少遮住的區域。若天空亮度忽然減半，單靠快門能維持原來的亮度分配嗎？",
      axes:[{label:"減光區與透光率",choices:stops.map(q=>[q,(q>0?"上":"下")+" 1/"+Math.abs(q)])},{label:"分界以上行數",choices:range(1,7),start:1,rail:true},{label:"快門（ms）",choices:range(1,12),start:2,rail:true}],
      gesture:"點左側鏡片選上遮或下遮，拖畫面中的金色邊緣。轉右側快門盤，試拍後比較八行的曝光。",
      action:"分區測光",
      aim(x,y,_,g){
        if(g.x<80)return [0,pick((y-30)/27,6)];
        if(g.x<317)return [1,pick((y-31)/17-1,7)];
        return [2,(Math.round(Math.atan2(x-393,94-y)*6/pi)+11)%12];
      },
      judge([q,y,t]){
        const a=rows(q,y,t),ok=a.every(z=>z===target);
        return [ok,"八行曝光 "+a.map(F).join("、")+"。"+(ok?"天空和海面都保留了指定曝光。":(sky>sea)!==(q>0)?"先把減光鏡轉到較亮那側。":y!==h?"同一區有兩種亮度，檢查濾鏡邊緣。":t*Math.min(sky,sea)!==target?"用沒蓋住的一區決定快門。":"快門已對，調整透光率補償亮度差。")];
      },
      motion:{ms:2850,labels:["快門開啟","觀察每行收光","比對海天曝光"]},
      draw({L,C,R,W,blue,gold,dim,steel,bg,ink,mint,red},[q,y,t],tested,replay=1){
        const elapsed=tested?t*replay:t;
        const edge=31+y*17,level=31+h*17,a=rows(q,y,elapsed);
        stops.forEach((d,i)=>{
          const z=31+27*i;
          R(17,z-12,56,24,q===d?blue:bg,steel);
          W(45,z,(d>0?"↑":"↓")+"1/"+Math.abs(d),q===d?bg:ink,17);
        });
        R(90,31,169,138,bg,dim);
        R(93,33,163,level-33,sky>sea?"#448cba":"#22567b","none",0);
        R(93,level,163,167-level,sky>sea?"#174773":"#4086a1","none",0);
        C(217,50,10,gold);
        for(let j=0;j<3;j++)L(117+22*j,level+9+8*j,210-11*j,level+9+8*j,blue,2);
        L(93,level,256,level,ink,1.5);
        R(93,q>0?31:edge,163,q>0?edge-31:167-edge,"rgba(7,12,28,"+(1-1/Math.abs(q))*.76+")","none",0);
        L(82,edge,263,edge,gold,3);C(174,edge,6,gold,bg);
        for(let j=0;j<8;j++){
          const z=39+j*17;
          L(87,z,94,z,ink,1.5);
          R(268,z-5,41,10,bg,steel);
          if(tested)R(268,z-5,Math.min(41,a[j]*25/target),10,a[j]===target?mint:a[j]>target?red:blue);
        }
        L(293,28,293,169,ink,1.5,true);
        C(393,94,47,bg,steel,5);
        for(let k=1;k<=12;k++){
          const s=Math.sin(k*pi/6),c=Math.cos(k*pi/6);
          C(393+56*s,94-56*c,k===t?5:3,k===t?mint:dim);
          if(k===t)L(393,94,393+44*s,94-44*c,tested?dim:mint,tested?2:5);
        }
        if(tested){
          const angle=elapsed*pi/6;
          L(393,94,393+44*Math.sin(angle),94-44*Math.cos(angle),mint,5);
        }
        C(393,94,8,dim);W(393,174,(+elapsed.toFixed(2))+" ms",ink,17);
      }
    };
  });


  kit.field("damped-oscillation","修復轉折點遺失的振動紀錄",v=>{
    const [a,k,t,end]=[[16,3,1.5,-2],[16,2,1.6,9],[25,3,3.6,-12.8]][v],X=x=>39+104*x,Y=z=>94-70*z/a;
    const turn=(d,r)=>[d*k,a*(-r)**k];
    return {
      prompt:"阻尼振子從 +"+a+" cm 靜止釋放，每半週期振幅保留固定比例。釋放後第 "+k+" 次轉向在 "+t+" s，位移 "+end+" cm。找回第一次轉向的時刻與高度。",
      hint:"相鄰轉向點相隔半週期，位移一正一負。末次與初始的振幅比，是每半週期保留比例的幾次方？",
      why:"轉向時速度為零，機械能全是彈性位能。若每半週期保留相同比例的振幅，第二次轉向時還有多少比例的初始能量？",
      axes:[{label:"首次轉向（s）",choices:range(.3,1.5,.1),start:4,rail:true},{label:"振幅保留（%）",choices:range(40,95,5),start:4,rail:true}],
      gesture:"把藍點左右拖到第一次轉向的時刻，再上下調整其深度。金圈是倖存的紀錄，試放後檢查各轉向點。",
      action:"釋放振子",
      aim(x,y){return [[0,pick(((x-39)/104-.3)*10,13)],[1,pick(((y-94)/70*100-40)/5,12)]]},
      judge([d,p]){
        const [s,z]=turn(d,p/100),ok=Math.abs(s-t)+Math.abs(z-end)<1e-8;
        return [ok,"第 "+k+" 次轉向 "+F(s)+" s、"+F(z)+" cm。"+(ok?"時刻與位移都吻合。":Math.abs(s-t)>1e-8?"先把等長的半週期排進紀錄時間。":Math.abs(z)>Math.abs(end)?"衰減不足，減少每次保留的比例。":"振幅掉得太快，增大每次保留的比例。")];
      },
      motion:{ms:3700,labels:["從靜止釋放","追蹤振幅衰減","核對轉向紀錄"]},
      draw({L,P,C,W,steel,ink,bg,blue,gold,mint,dim},[d,p],tested,replay=1){
        const r=p/100,loss=-Math.log(r);
        const f=q=>a*Math.exp(-loss*q)*(Math.cos(pi*q)+loss/pi*Math.sin(pi*q));
        for(let j=0;j<=4;j++){
          L(X(j),19,X(j),168,steel,1);W(X(j),181,j+"s",dim,17);
        }
        L(25,94,462,94,dim,1.5,true);C(X(0),Y(a),5,mint);
        const span=tested?4*replay:d;
        if(tested)for(const s of [-1,1])P(line(48,u=>[X(span*u),Y(s*a*r**(span*u/d)*Math.hypot(1,loss/pi))]),steel,1.5);
        P(line(tested?156:30,u=>[X(span*u),Y(f(span*u/d))]),blue,2.6);
        if(tested){
          for(let j=2;j*d<=span+1e-7;j++)C(X(j*d),Y(a*(-r)**j),5,mint,bg);
          const x=X(span),y=Y(f(span/d));
          L(x,94,x,y,mint,1.5,true);C(x,y,5,mint,bg);
        }
        C(X(t),Y(end),8,"none",gold,3);C(X(d),Y(-a*r),8,blue,ink);
      }
    };
  });


  kit.field("resonance-phase-lag","安排一推一拉的補能脈衝",v=>{
    const [delay,boost]=[[2,true],[3,false],[5,true]][v],X=j=>210+j*20;
    const speed=j=>Math.cos((j-delay)*pi/6),work=(p,q)=>speed(p)-speed(q);
    return {
      prompt:"穩態外力從 0 往上走，位移落後 "+delay+"/12 週期。每週期各給一次等大正、負微小衝量。忽略脈衝對軌跡的影響，選時刻讓振子"+(boost?"吸收最多能量。":"釋出最多能量。"),
      hint:"一次極小衝量做功約為衝量乘當下速度。位移往上穿過零點和往下穿過零點時，各適合哪個方向的衝量？",
      why:"相同的兩個反向衝量加起來是零，卻可能對振子做淨功。把兩道脈衝都移後半個週期，淨功會怎樣改變？",
      axes:[{label:"正衝量（格）",choices:range(0,11),start:1,rail:true},{label:"負衝量（格）",choices:range(0,11),start:7,rail:true}],
      gesture:"從正上方第 0 格順時針數。轉外圈正釘和內圈負釘，每格 1/12 週期。灰線是外力，藍線是施加後顯示的位移，白切線斜率表示速度。",
      action:"施加脈衝",
      aim(x,y,_,g){
        const r=Math.hypot(g.x-100,g.y-100);
        if(r<24||r>99)return null;
        const i=+(r<61);
        if(Math.hypot(x-100,y-100)<20)return [i,g.values[i]];
        const phase=Math.atan2(x-100,100-y)*6/pi;
        return [i,(Math.round(phase)+12)%12];
      },
      judge([p,q]){
        const w=work(p,q),ok=Math.abs(w-(boost?2:-2))<1e-8;
        return [ok,"淨功 / (衝量 × 最大速率) = "+F(+w.toFixed(5))+"。"+(ok?"兩次脈衝都在速度最大時做了所需方向的功。":p===q?"同時施加會彼此抵銷。":Math.abs(p-q)!==6?"正向與反向速率各自最大的時刻相隔半週期。":boost?"在位移上升最快時推，下行最快時拉。":"要抽走能量，脈衝要逆著運動方向。")];
      },
      motion:{ms:3400,labels:["外力由零上升","核對受力時速度","比較推拉做功"]},
      draw({L,A,C,R,P,W,blue,gold,ink,bg,steel,mint,dim},[p,q],tested,replay=1){
        const at=(j,r)=>[100+r*Math.sin(j*pi/6),100-r*Math.cos(j*pi/6)];
        C(100,100,93,"#172c40",steel,2);
        for(const [i,j]of [p,q].entries()){
          const r=i?42:80,c=i?gold:mint;
          C(100,100,r,"none",dim,1.6);
          for(let n=0;n<12;n++)C(...at(n,r),n%3?3:4.5,bg,n%3?steel:dim,1.6);
          const pos=at(j,r);
          C(...pos,12,c,ink);
          L(pos[0]-6,pos[1],pos[0]+6,pos[1],bg,3);
          if(!i)L(pos[0],pos[1]-6,pos[0],pos[1]+6,bg,3);
        }
        L(100,5,100,10,ink,2);
        const end=tested?12*replay:0,Y=j=>100-44*Math.sin((j-delay)*pi/6);
        if(tested)A(100,100,...at(end,76),ink,2);
        C(100,100,7,steel,dim);
        for(let j=0;j<=12;j++){
          L(X(j),46,X(j),154,steel,1.5);
          C(X(j),100,2,dim);
        }
        L(205,100,462,100,dim,1.6,true);
        P(line(72,u=>[X(12*u),100-44*Math.sin(2*pi*u)]),dim,2);
        if(tested){
          P(line(72,u=>[X(end*u),Y(end*u)]),blue,3);
          C(X(end),Y(end),5,blue,ink);
          L(X(end),100,X(end),Y(end),dim,1.5,true);
        }
        for(const [j,s,c] of [[p,1,mint],[q,-1,gold]]){
          const x=X(j),y=100-72*s;
          L(x,46,x,154,c,1.5,true);
          R(x-15,y-12,30,24,c,bg);
          W(x,y,j,bg,17);A(x,100-s*16,x,100-s*48,c,4);
          if(tested&&j<=end){
            const slope=44*pi/120*speed(j),yy=Y(j);
            L(x-12,yy+12*slope,x+12,yy-12*slope,ink,2.5);
            C(x,yy,5,c,bg);
          }
        }
        W(461,28,"+",mint,21);W(461,172,"−",gold,21);
      }
    };
  });


  kit.field("bernoulli","讓水柱穿過兩個環",v=>{
    const gates=[[[4,4],[6,1.5]],[[4,7],[8,4]],[[2,3],[4,0]]][v];
    const X=x=>152+23*x,Y=h=>176-13*h;
    const level=(H,h,x)=>h-x*x/(4*(H-h));
    return {
      prompt:"大水箱開向大氣，右壁小孔水平出水。以孔正下方地面為原點，讓水柱穿過 "+gates.map(g=>"("+g.join(", ")+")").join("、")+" m 兩環。忽略液面下降與能量損失。",
      hint:"水面高 H、孔高 h，出水速率是 √[2g(H−h)]。向前 x 時已下落 x²/[4(H−h)]，兩環的高度差先告訴你什麼？",
      why:"液面與小孔的高度差決定初速，孔離地高度決定落地時間。固定 H，把孔高從 h 改成 H−h，落點會變嗎？",
      axes:[{label:"水面高（m）",choices:range(3,12),start:6,rail:true},{label:"孔高（m）",choices:range(1,10),start:4,rail:true}],
      gesture:"上下拉水箱裡的藍色水面和右壁金色出水口。開閥後看水柱在兩環所在位置的高度，橫縱比例不同。",
      action:"開閥射水",
      aim(x,y,_,g){
        if(g.x>198)return null;
        const i=g.x<119?0:1;
        return [i,pick((176-y)/13-(i?1:3),10)];
      },
      judge([H,h]){
        if(H<=h)return [false,"水頭不足，沒有水平射流。先把孔降到液面下。"];
        const heights=gates.map(([x])=>level(H,h,x)),diff=heights.map((q,i)=>q-gates[i][1]);
        const ok=diff.every(d=>Math.abs(d)<1e-8),flat=Math.abs(diff[1]-diff[0])<1e-8;
        return [ok,"兩處高度 "+heights.map(z=>z< -1e-8?"已落地":F(Math.max(0,z))+" m").join("、")+"。"+(ok?"兩處環心都穿過了。":flat?"下降量的差正確。保持水頭，水面和孔一起移動。":diff[1]<diff[0]?"水柱下降太快，試著增加水頭。":"水柱太平，減少水面和孔的高度差。")];
      },
      motion:{ms:3000,mid:0.37,labels:["開啟水箱小孔","比較液面與孔高","核對水柱去向"]},
      draw({L,C,R,P,W,blue,gold,mint,bg,steel,dim,ink},[H,h],tested,replay=1){
        R(30,Y(H),110,13*H,"#194c72","none",0);L(30,Y(H),140,Y(H),blue,3);
        P([[29,13],[29,176],[140,176],[140,13]],dim,4);L(26,176,451,176,dim,3);
        C(80,Y(H),7,blue,bg);R(132,Y(h)-6,21,12,gold,bg);
        for(let j=1;j<12;j++)L(30,Y(j),j%2?37:44,Y(j),dim,1.5);
        for(const [x,y] of gates){
          L(X(x),Y(y)-11,X(x),Y(y)+11,steel,3);
          C(X(x),Y(y),8,bg,ink,3);
        }
        if(tested){
          const shift=Math.min(1,4*replay);
          L(102,Y(h),102,Y(h)-17*shift,gold,5);
          R(128,Y(h)-6-16*shift,7,12,ink);
          L(105,Y(H),105,Y(H+(h-H)*shift),mint,2);
          L(99,Y(H+(h-H)*shift),111,Y(H+(h-H)*shift),mint,2);
          if(H<=h&&replay>=.5){
            const h0=Y(h),w=13*(2*replay-1);
            L(174-w,h0-w,174+w,h0+w,gold,3);L(174+w,h0-w,174-w,h0+w,gold,3);
          }
        }
        if(tested&&H>h&&replay>.25){
          const far=2*Math.sqrt(h*(H-h))*(replay-.25)/.75;
          P(line(44,t=>[X(t*far),Y(level(H,h,t*far))]),blue,3.5);
          C(X(far),Y(level(H,h,far)),5,mint);
          for(const [x] of gates)if(x<=far+1e-9)C(X(x),Y(level(H,h,x)),4,mint);
        }
        W(264,26,"H = "+H+" m",blue,18);W(393,26,"h = "+h+" m",gold,18);
      }
    };
  });


  kit.field("thermal-expansion","把兩層套環熱裝上軸",v=>{
    const [a,inset,outset]=[[15,10,24],[20,30,28],[25,55,24]][v];
    const gaps=(t,u)=>[.05*a*t-20,1.2*u-.08*a*t];
    return {
      prompt:"軸徑固定 50.02 mm。內環內外徑 50、80 mm，外環內徑 80 mm。線膨脹係數各 "+a+"、15 ppm/K。加熱後內外直徑間隙依序為 "+inset+"、"+outset+" μm。",
      hint:"孔和外徑按相同比例膨脹，1 ppm＝百萬分之一。先看內孔能否套過軸，再把內環外徑增加的部分從外環孔徑增量扣掉。",
      why:"同一內環加熱時，軸側間隙增加，外側間隙減少。若讓兩環同時升高 1 K，兩者的膨脹係數大小如何決定外側間隙的變化？",
      axes:[{label:"內環升溫（K）",choices:range(0,100,5),start:6,rail:true},{label:"外環升溫（K）",choices:range(0,120,5),start:7,rail:true}],
      gesture:"把藍色內環或金色外環拖到右側熱板，選擇升溫格。藍環最多 100 K。試裝時觀察哪層先卡住，縫隙已放大。",
      action:"加熱試裝",
      aim(x,y,_,g){
        const cell=(x,y)=>pick((x-269)/46,5)+5*pick((y-46)/33,5);
        if(g.first){
          const [t,u]=g.values;
          if(g.x<243){
            if(g.y<26||g.y>159)return null;
            g.ring=g.y<65||g.y>104&&Math.abs(g.x-121)>55+.0104*a*t?1:0;
          }else{
            const n=cell(g.x,g.y)*5;
            if(g.y<27||n!==t&&n!==u)return null;
            g.ring=n===t&&n===u?(g.y<46+33*Math.floor(n/25)?1:0):n===u?1:0;
          }
        }
        const i=g.ring;
        if(i==null)return null;
        return [i,x<243||y<27?g.values[i]/5:Math.min(i?24:20,cell(x,y))];
      },
      judge([t,u]){
        const [g,h]=gaps(t,u),ok=Math.abs(g-inset)+Math.abs(h-outset)<1e-8;
        return [ok,"內 "+F(g)+" μm、外 "+F(+h.toFixed(4))+" μm。"+(ok?"軸、內環與外環可以同時套合。":Math.abs(g-inset)>1e-8?"先用內環升溫控制內孔和軸之間的差。":h<outset?"內側已對。外孔還要補上內環外徑的膨脹量。":"內側已對。外孔張得太大，減少外環升溫。")];
      },
      motion:{ms:3150,labels:["冷態比較直徑","檢查內環與軸","核對兩環間隙"]},
      draw({L,R,W,P,gold,blue,ink,steel,red,dim},[t,u],tested,replay=1){
        const temp=tested?[t*clamp(replay/.34,0,1),u*clamp((replay-.5)/.34,0,1)]:[0,0];
        const gap=gaps(...temp),seat=gap[0]>=-1e-8?131:99;
        const y0=tested?82+(seat-82)*clamp((replay-.34)/.16,0,1):82;
        const y1=tested?43+(seat-(gap[1]<-1e-8?29:0)-43)*clamp((replay-.84)/.16,0,1):43;
        // The clearance drawing magnifies changes in diameter. Matching
        // surfaces use the same magnification and align on the same axis.
        const x=121;
        L(x,28,x,163,dim,1.3,true);
        const edges=j=>j?[55+.156*temp[1],81+.2*temp[1]]:[28+.13*gap[0],55+.0104*a*temp[0]];
        for(const dx of [-106,106])L(x+dx,30,x+dx,160,steel,2);
        for(const j of [1,0]){
          const [r,w]=edges(j),c=j?gold:blue,y=j?y1:y0;
          const ring=(u,k)=>[x+u*Math.cos(pi*k),y+2-(u===w?14:10)*Math.sin(pi*k)];
          P([...line(28,t=>ring(w,t)),...line(28,t=>ring(r,1-t))],c,1.6,c+"22",true);
          for(const dx of [-1,1])L(x+106*dx,y+12,x+w*dx,y+12,dim,1.6);
        }
        R(x-28,125,56,38,steel,dim,1);R(x-69,160,138,7,dim);
        for(const j of [0,1]){
          const c=j?gold:blue,dy=j?y1:y0,d=temp[j];
          const [r,outer]=edges(j);
          for(const sign of [-1,1]){
            const left=sign<0?x-outer:x+r;
            R(left,dy,outer-r,24,c+"29",c,3);
            L(x+sign*r,dy+2,x+sign*r,dy+22,c,3);
            for(const p of [5,12,19])L(left+4,dy+p,left+outer-r-4,dy+p,c,1.5);
          }
          const labelX=j?174:60,reading=tested?d:(j?u:t);
          W(labelX,15,(+reading.toFixed(1))+" K",c,17);
          W(labelX,184,tested?F(+gap[j].toFixed(3))+" μm":"? μm",tested&&gap[j]<-1e-8?red:c,17);
        }
        W(361,14,"ΔT   (K)",ink,17);
        for(let j=0;j<25;j++){
          const x=269+46*(j%5),y=46+33*Math.floor(j/5);
          R(x-21,y-15,42,30,["#152e45","#26354b","#403246","#593039","#70342d"][Math.floor(j/5)],steel,5);
          if(5*j===u)L(x-16,y-13,x+16,y-13,gold,3.5);
          if(5*j===t)L(x-16,y+13,x+16,y+13,blue,3.5);
          W(x,y,j*5,ink,17);
        }
      }
    };
  });


  kit.field("u-tube-manometer","把水壓計斜放來放大刻度",v=>{
    const [ratio,full,test]=[[2,800,400],[4,1000,630],[1,1520,640]][v],origin=[206,98],scale=.76;
    const travel=(s,p)=>p/(10*(s+1/ratio));
    return {
      prompt:"左槽截面為斜管 "+ratio+" 倍，水面原等高。g＝10 m/s²。左加 "+full+" Pa，沿管升距不可超過 100 mm。選最靈敏的傾角，再在管上標出 "+test+" Pa。",
      hint:"沿管走 s 毫米，垂直上升 s sin θ，左槽也會下降。兩液面的總高度差每毫米對應 10 Pa。哪個可用角度讓刻度相隔最遠？",
      why:"斜放能把同一段垂直高度展開成更長刻度，但左槽液面也在變。把左槽截面做得更大，斜放的放大效果會怎樣變？",
      axes:[{label:"管與水平夾角 sin θ",choices:range(.1,.9,.1),start:6,rail:true},{label:"沿管標記（mm）",choices:range(10,90,5),start:2,rail:true}],
      gesture:"拉金色管口改傾角。沿管滑動藍色環，從虛線原液面往上讀。試壓後實心點是測試值，空心圈是滿量程。",
      action:"分兩次試壓",
      aim(x,y,[s],g){
        if(g.x<187||g.y>120)return null;
        const dx=x-origin[0],dy=origin[1]-y;
        if(Math.hypot(g.x-origin[0],g.y-origin[1])>73)return [0,pick(dy/Math.max(1,Math.hypot(dx,dy))*10-1,9)];
        return [1,pick(((dx*Math.sqrt(1-s*s)+dy*s)/scale-10)/5,17)];
      },
      judge([s,m]){
        const a=travel(s,full),b=travel(s,test),safe=a<=100+1e-8,sharp=safe&&travel(s-.1,full)>100+1e-8;
        const ok=sharp&&Math.abs(b-m)<1e-8;
        return [ok,"所需升距，滿量程 "+F(a)+" mm、測試 "+F(b)+" mm。"+(ok?"刻度最疏且標記正確。":!safe?"管子不夠長，增大傾角。":!sharp?"滿量程還有餘裕，試著再放平一格。":"傾角合適，標記從原液面沿管量，別量成垂直高度。")];
      },
      motion:{ms:3150,labels:["兩邊原先等高","標出測試壓力","核對滿量程"]},
      draw({L,A,C,W,P,R,steel,bg,blue,mint,dim,ink,gold,red},[s,m],tested,replay=1){
        const w=14*ratio,c=Math.sqrt(1-s*s),at=d=>[206+scale*c*d,98-scale*s*d];
        const pressure=test*Math.min(1,2*replay)+(full-test)*Math.max(0,2*replay-1);
        const a=travel(s,pressure),b=travel(s,test),now=tested?Math.min(100,a):0,top=98+now*scale/ratio;
        L(31,98,292,98,dim,1.5,true);
        R(80-w/2,31,w+6,157,steel,"none",0);R(83-w/2,31,w,154,bg,"none",0);
        P([[83,178],[206,178],origin,at(100)],steel,20);
        P([[83,178],[206,178],origin,at(100)],bg,14);
        R(83-w/2,top,w,185-top,blue,"none",0);
        P([[83,178],[206,178],origin,at(now)],blue,14);
        L(83-w/2,top,83+w/2,top,mint,3);
        A(83,30,83,30+38*(tested?pressure/full:1),gold,3);
        for(let j=0;j<=100;j+=10){
          const [x,y]=at(j);L(x-s*9,y-c*9,x-s*14,y-c*14,dim,1.5);
        }
        C(...at(100),10,gold,bg);
        C(...at(m),9,"none",blue,3);
        if(tested){
          C(...at(Math.min(a,100)),6,"none",a>100+1e-8?red:ink,3);
          if(replay>=.5){
            C(...at(Math.min(100,b)),4,b>100+1e-8?red:mint,bg);
            const y=98+Math.min(100,b)*scale/ratio;
            L(83-w/2,y,83+w/2,y,mint,2,true);
          }
        }
        W(378,44,"sin θ = "+s,gold,18);
        W(378,89,m+" mm",blue,18);
        W(378,136,test+" Pa",mint,17);
        W(378,167,(tested?Math.round(pressure):full)+" Pa",ink,17);
      }
    };
  });


  kit.field("newton-cooling","補上保溫箱遺失的時間軸",v=>{
    const [first,a,b,r]=[[84,36,28,.5],[4,32,34,.5],[80,52,43,.75]][v],X=t=>424+t*6.5,Y=T=>157-T*1.52;
    const spool=(n,r=57)=>[180+r*Math.sin(rad((n-13)*12)),94-r*Math.cos(rad((n-13)*12))];
    const temp=(room,t)=>room+(first-room)*r**(t/5);
    return {
      prompt:"樣品原為 "+first+"°C，放入恆溫室後每 5 分鐘與室溫的溫差剩 "+r*100+"%。記錄器晚啟動，最初兩筆相隔 5 分鐘，為 "+a+"、"+b+"°C。還原室溫和延遲。",
      hint:"兩次讀數減去同一個室溫後，後者是前者的固定倍數。先找出這個基準，再從第一筆往回推至初溫。",
      why:"不論升溫或降溫，按比例縮小的是與室溫的差。如果兩筆讀數都已經非常接近室溫，儀器只差 1°C 會怎麼影響延遲估計？",
      axes:[{label:"室溫（°C）",choices:range(0,40,2),start:6,rail:true},{label:"延遲（min）",choices:range(1,25),start:5,rail:true}],
      gesture:"左圖兩根直棒標出兩筆讀數各自與室溫的差距。上下移動室溫基準線，試配兩段長度的比例。順時針轉紙捲補回遺失的分鐘，回放時比對右圖標出兩筆紀錄的圓圈。",
      action:"回放記錄",
      aim(x,y,_,g){
        if(g.x>=76&&g.x<=111&&Math.abs(g.y-159+2.65*g.values[0])<=19)
          return [0,pick(g.values[0]/2-travel(y,g.y,159-2.65*g.values[0])/10,21)];
        if(g.x>=6&&g.x<=107&&g.y>=11&&g.y<=170)return [0,pick((159-y)/5.3,21)];
        const radius=Math.hypot(g.x-180,g.y-94);
        if(radius<28||radius>72||Math.abs(Math.atan2(g.x-180,94-g.y))>rad(157))return null;
        if(Math.hypot(x-180,y-94)<18)return [1,g.values[1]-1];
        return [1,pick(Math.atan2(x-180,94-y)/rad(12)+12,25)];
      },
      judge([room,t]){
        const u=temp(room,t),w=temp(room,t+5),correct=Math.abs(b-room-(a-room)*r)<1e-8,ok=correct&&Math.abs(a-u)<1e-8;
        return [ok,"重播 "+F(u)+"、"+F(w)+"°C。"+(ok?"溫度和間隔都符合原紀錄。":!correct?"先檢查兩筆已知讀數與室溫的差是否符合比例。":Math.abs(u-room)>Math.abs(a-room)?"樣品變化還不夠久，延長遺失的時間。":"變化太久，縮短遺失的時間。")];
      },
      motion:{ms:3300,labels:["放入恆溫室","追蹤溫差變化","比對記錄紙兩點"]},
      draw({L,R,C,P,W,mint,blue,gold,steel,dim,ink,bg,red},[room,t],tested,replay=1){
        const x=X(-t),stamp=T=>159-2.65*T;
        R(12,13,86,153,"#1a2d43",steel,7);
        for(let i=0;i<=10;i++)L(16,stamp(i*5),22,stamp(i*5),dim,1.3);
        for(const [i,T]of [a,b].entries()){
          const sx=i?74:38;
          L(sx,stamp(room),sx,stamp(T),gold,8);
          C(sx,stamp(T),6,gold,bg);
        }
        L(12,stamp(room),99,stamp(room),red,3);
        C(97,stamp(room),7,red,ink);
        W(55,182,room+"°C",red,17);
        C(180,94,64,"#1a2d43",steel);
        C(180,94,38,bg,dim);
        for(let i=1;i<=25;i++)L(...spool(i,i%5?52:45),...spool(i,60),i%5?dim:ink,i%5?1.6:2.2);
        P(line(48,f=>spool(1+(t-1)*f,44)),blue,2.5);
        C(...spool(t),8,blue,ink);W(180,94,t,ink,20);W(180,182,"min",blue,17);
        R(x,18,468-x,143,"#152944",steel);
        for(let j=-25;j<=5;j+=5){
          L(X(j),21,X(j),161,steel,1);if(j%10===0||j===5)W(X(j),179,j,dim,17);
        }
        L(250,Y(room),468,Y(room),red,1.5,true);
        L(x,18,x,161,blue,3);
        C(x,Y(first),7,blue,ink);
        const elapsed=(t+5)*replay;
        if(tested){
          P(line(60,u=>[X(-t+elapsed*u),Y(temp(room,elapsed*u))]),mint,3);
          const where=X(-t+elapsed),height=Y(temp(room,elapsed));
          L(where,Y(room),where,height,mint,2,true);
          C(where,height,5,mint,bg);
        }
        for(const [j,T] of [[0,a],[5,b]]){
          C(X(j),Y(T),8,"none",gold,3);
          if(tested&&elapsed>=t+j)C(X(j),Y(temp(room,t+j)),4,mint);
        }
      }
    };
  });


  kit.field("echo-ultrasound","補畫板材內的散射帶",v=>{
    const [c,ref,a,b]=[[2,15,23,31],[4,7,16,13],[3,10,16,18]][v],Y=d=>40+3*d;
    const echo=(p,q)=>[2*p+q,p+2*q].map(s=>ref+2*(s/3-12)/c);
    return {
      prompt:"垂直脈衝掃描直線散射帶。聲速 "+c+" mm/μs，12 mm 深的校正點於 "+ref+" μs 回波。板寬三等分點依序讀 "+a+"、"+b+" μs。延遲固定，還原兩端深度。",
      hint:"先算出 12 mm 往返所需時間，把儀器延遲從兩筆回波扣掉。散射帶是直線，相同水平距離的深度變化都相同。",
      why:"兩個等距取樣位置可給出直線的傾斜量。若校正點深度標錯，重建的直線斜率與整體深度各受什麼影響？",
      axes:[{label:"左端深度（mm）",choices:range(6,42,3),start:5,rail:true},{label:"右端深度（mm）",choices:range(6,42,3),start:5,rail:true}],
      gesture:"在板內橫跨兩探頭畫一條斜線，每格深 3 mm。上下拖中央平移，拖端點微調。右圖金線是兩筆記錄。",
      action:"發射脈衝",
      aim(x,y,_,g){
        if(g.x<21||g.x>300||g.y<31||g.y>183)return null;
        const dx=x-g.x,dy=y-g.y,depth=y=>pick((y-Y(6))/9,13);
        if(Math.abs(dx)>=46){
          // Sample the whole straight edge, even for a stroke between A and B.
          const end=u=>depth(g.y+(u-g.x)*dy/dx);
          return [[0,end(42)],[1,end(282)]];
        }
        if(g.x<68||g.x>256)return [g.x<68?0:1,depth(y)];
        const [p,q]=g.values.map(n=>(n-6)/3);
        const d=clamp(Math.round(dy/9),-Math.min(p,q),12-Math.max(p,q));
        return [[0,p+d],[1,q+d]];
      },
      judge([p,q]){
        const [l,r]=echo(p,q),ok=Math.abs(l-a)+Math.abs(r-b)<1e-8;
        return [ok,"回波 "+F(l)+"、"+F(r)+" μs。"+(ok?"兩個取樣點的時間都吻合。":Math.abs(l-r-a+b)>1e-8?"回波的時間差不對，先改變斜率。":"斜率已對。把兩端一起平移，別忘了扣掉儀器延遲。")];
      },
      motion:{ms:3300,labels:["兩支探頭發射","追蹤散射回波","計入儀器延遲"]},
      draw({L,R,C,P,W,blue,gold,steel,mint,dim,ink,bg},[p,q],tested,replay=1){
        const t=echo(p,q),X=x=>308+x*3.2;
        const lag=ref-24/c,elapsed=replay*Math.max(...t);
        R(42,40,240,136,"#172d45",dim);
        for(let j=0;j<=45;j+=3){
          const r=j%15?6:11;
          L(42,Y(j),42+r,Y(j),dim,1.5);L(282-r,Y(j),282,Y(j),dim,1.5);
          if(j%15===0){
            W(18,Y(j),j,dim,17);
            if(j&&j<45)L(54,Y(j),270,Y(j),steel,1.5,true);
          }
        }
        for(const x of [122,202])L(x,35,x,174,dim,1.5,true);
        L(42,Y(p),282,Y(q),blue,5);C(42,Y(p),7,blue,ink);C(282,Y(q),7,blue,ink);
        C(162,Y((p+q)/2),7,bg,blue,3);
        W(82,188,p+" mm",blue,17);W(242,188,q+" mm",blue,17);
        for(let j=0;j<2;j++){
          const x=122+80*j,h=Y((p*(2-j)+q*(1+j))/3),y=70+77*j;
          R(x-17,9,34,25,steel,ink);W(x,21,j?"B":"A",ink,17);
          L(x-11,37,x+11,37,ink,3);C(x,h,4,bg,blue);
          if(tested){
            const duration=t[j]-lag,part=clamp(elapsed/duration,0,1);
            const yy=40+(h-40)*(1-Math.abs(2*part-1));
            L(x,40,x,part<.5?yy:h,mint,2);
            if(part>=.5){L(x,h,x,yy,blue,2.5);C(x,h,4,mint,bg)}
            if(part<1)C(x,yy,4,ink,bg);
            else if(elapsed<t[j])R(x-15,2,30*(elapsed-duration)/lag,4,mint);
          }
          L(304,y,462,y,dim,1.5);L(X(j?b:a),y-36,X(j?b:a),y+7,gold,2,true);
          if(tested){
            L(X(elapsed),y-33,X(elapsed),y+4,dim,1.5);
            const u=X(t[j]);if(elapsed+1e-7>=t[j])P([[u-9,y],[u-4,y+6],[u,y-29],[u+5,y+5],[u+10,y]],mint,2.6);
          }
          W(383,y+21,(j?"B  ":"A  ")+(j?b:a)+" μs",gold,17);
        }
        W(383,15,tested?"t = "+F(elapsed)+" μs":"t = ? μs",dim,17);
      }
    };
  });


  kit.field("ripple-tank","追查被水流帶走的波心",v=>{
    const [l,r,top]=[[-80,120,80],[-230,170,210],[-150,150,190]][v];
    const edges=(x,y,d)=>{const c=100*Math.sqrt(d);return [x-c,x+c,y+c]};
    return {
      prompt:"原點激起圓波，1 s 後 x 範圍 "+l+"、"+r+" mm，最高 y＝"+top+" mm。均勻水流，向右和向上為正。用淺水波速 √(gh)，g＝10 m/s²，還原流速和水深。",
      hint:"圓心隨水流移動，半徑只看波相對水的速率。由左右端的中點和半徑求水平流速及水深，再用最高點求上下方向的流速。",
      why:"圓波向各方向等速擴散，但相對岸邊看，順流與逆流的前緣速度不同。若只記錄最右端，還能分辨流速變大或水變深嗎？",
      axes:[{label:"向右流速（mm/s）",choices:range(-40,40,10),start:4,rail:true},{label:"向上流速（mm/s）",choices:range(-40,40,10),start:4,rail:true},{label:"水深（mm）",choices:range(.5,4.5,.25),start:6,rail:true}],
      gesture:"拖中間的流速箭頭，可斜向。右側上下拉動水槽底板。點水後比較半秒、一秒的圓弧與左圖金色界線。",
      action:"點水追波",
      aim(x,y,_,g){
        if(g.x<205)return null;
        return g.x<387?[[0,pick((x-296)/16+4,9)],[1,pick((100-y)/16+4,9)]]:[2,pick(((y-26)/30-.5)*4,17)];
      },
      judge([x,y,d]){
        const [a,b,h]=edges(x,y,d),ok=Math.abs(l-a)+Math.abs(b-r)+Math.abs(h-top)<1e-8;
        return [ok,"x 左右界 "+F(a)+"、"+F(b)+" mm。最高 y＝"+F(h)+" mm。"+(ok?"同時重現三條界線。":Math.abs(b-a-r+l)>1e-8?"波的直徑不對，改深度會改相對水的波速。":Math.abs(a-l)>1e-8?"大小正確，先把圓心水平移到兩界的中間。":"左右界都對，調整圖上的上下流速。")];
      },
      motion:{ms:3200,labels:["原點激起圓波","標出半秒波面","疊看一秒波面"]},
      draw({L,A,C,R,P,W,blue,gold,mint,bg,dim,steel,ink},[x,y,d],tested,replay=1){
        const X=a=>106+.32*a,Y=b=>100-.32*b;
        R(16,11,180,178,"#132f48",steel);
        L(24,100,188,100,steel,1.5);L(106,17,106,182,steel,1.5);
        for(const a of [l,r])L(X(a),17,X(a),182,gold,1.8,true);
        L(22,Y(top),190,Y(top),gold,1.8,true);
        C(106,100,4,ink);
        if(tested){
          if(replay>=.5){
            C(X(x/2),Y(y/2),16*Math.sqrt(d),"none",blue,2);
            C(X(x/2),Y(y/2),3,blue);
          }
          const u=X(replay*x),v=Y(replay*y),r=32*replay*Math.sqrt(d);
          L(106,100,u,v,dim,2);L(u,v,u+r,v,mint,1.5,true);
          C(u,v,r,"none",mint,2);C(u,v,3,mint);
        }
        for(let j=-4;j<=4;j++){
          L(232,100+16*j,360,100+16*j,j?steel:dim,1.5);
          L(296+16*j,36,296+16*j,164,j?steel:dim,1.5);
        }
        C(296,100,4,dim);A(296,100,296+1.6*x,100-1.6*y,mint,4);C(296+1.6*x,100-1.6*y,7,mint,bg);
        W(296,181,"("+x+", "+y+")",ink,17);
        R(402,26,53,30*d,"#205984",steel,0);L(403,26,454,26,blue,3);
        R(393,22+30*d,71,10,gold);W(429,181,d+" mm",ink,17);
      }
    };
  });


  kit.field("mirror","把擴展光源聚到圓靶",v=>{
    const [s,E,d,p]=[[.02,2,.8,8],[.025,1,1.5,9],[.04,4,2,9]][v];
    const image=(r,a)=>[r*s,E*a*a/4];
    return {
      prompt:"近軸凹球面鏡，入射光錐半角正切 "+s+"，輻照度 "+E+" W/cm²。無損反射。調曲率與圓孔，讓焦面光斑直徑 "+d+" cm，接收總功率 "+p+"π W。",
      hint:"圓孔面積決定總功率。凹面鏡焦距為曲率半徑的一半，從鏡心到焦面的距離配上光錐半角，給出光斑半徑。",
      why:"擴展光源的不同方向會聚在焦面的不同位置。固定入射角範圍，把曲率半徑加倍，光斑面積與平均輻照度各怎麼變？",
      axes:[{label:"曲率半徑（cm）",choices:range(30,70,2),start:2,rail:true},{label:"孔徑（cm）",choices:range(2,8,.5),start:5,rail:true}],
      gesture:"沿底部拖藍色曲率中心。上下拉鏡前兩片金色遮板調圓孔直徑。試照後焦面會顯示最外側光線。縱向放大。",
      action:"聚光試照",
      aim(x,y,_,g){return g.x>=363?[1,pick((Math.abs(100-y)/6.5-2)*2,13)]:g.y>=136?[0,pick(((411-x)/5-30)/2,21)]:null},
      judge([r,a]){
        const [q,w]=image(r,a),ok=Math.abs(q-d)+Math.abs(w-p)<1e-8;
        return [ok,"光斑直徑 "+F(q)+" cm、功率 "+F(w)+"π W。"+(ok?"光斑大小與總功率都合適。":Math.abs(q-d)>1e-8?"先調焦距。改孔徑只改變收到的總功率。":"光斑大小對了。比較圓孔面積和功率的比例。")];
      },
      motion:{ms:2900,labels:["描出光錐邊緣","在凹面鏡反射","測量焦面光斑"]},
      draw({L,C,P,R,W,blue,gold,mint,ink,dim,steel,bg},[r,a],tested,replay=1){
        const cx=411-5*r,fx=411-2.5*r,h=6.5*a,k=6.5*r*s;
        L(25,100,447,100,steel,2,true);
        for(const i of [-1,1]){
          const c=i<0?blue:mint;
          for(const z of [-.7,.7]){
            const y=100+h*z;
            const edge=411-5*(r-Math.sqrt(r*r-(h*z/13)**2)),start=y-i*(edge-31)*s*2.6;
            const enter=tested?Math.min(2*replay,1):1,exit=Math.max(0,2*replay-1);
            L(31,start,31+(edge-31)*enter,start+(y-start)*enter,c,1.8);
            if(tested&&exit>0){
              const x=edge+(fx-edge)*exit,u=y+(100+i*k-y)*exit;
              L(edge,y,x,u,c,2.2);C(x,u,3,c);
            }
          }
          R(385,i<0?20:100+h,17,80-h,gold,bg);
        }
        P(line(36,t=>[411-5*(r-Math.sqrt(r*r-(12*t-6)**2)),22+156*t]),ink,6);
        if(tested&&replay===1){
          L(fx,100-k,fx,100+k,mint,6);C(fx,100,4,ink);
          W(92,15,"P="+F(E*a*a/4)+"π W",gold,17);W(217,15,"d="+F(r*s)+" cm",mint,17);
        }
        L(52,172,270,172,steel,5);L(cx,100,cx,172,dim,1.5,true);C(cx,172,9,blue,ink);
        W(326,175,"R="+r+" cm",blue,17);W(324,28,"Ø "+a+" cm",gold,17);
      }
    };
  });


  kit.field("critical-angle","重建水面的兩個出光圈",v=>{
    const [gap,a,b]=[[3,8,12],[5,10,15],[4,9,12]][v];
    const liquids=[[1.25,"5/4"],[4/3,"4/3"],[Math.sqrt(2),"√2"],[1.5,"3/2"],[5/3,"5/3"]];
    const radii=(i,h)=>[h,h+gap].map(z=>z/Math.sqrt(liquids[i][0]**2-1));
    const edge=i=>24+135/Math.sqrt(liquids[i][0]**2-1);
    return {
      prompt:"兩個點光源在液面下同一鉛直線，相隔 "+gap+" cm。上方空氣折射率為 1。兩源能透出液面的圓區半徑上、下依序為 "+a+"、"+b+" cm。還原液體和上方光源深度。",
      hint:"出光圈邊緣對應臨界角，sin θ＝1/n。半徑是深度乘 tan θ。兩個半徑的差可以先用來推算什麼？",
      why:"超出出光圈的入射光會全反射，並非光沒有到達那裡。若把兩個光源都向下移動相同距離，兩個出光圈的半徑差會改變嗎？",
      axes:[{label:"液體折射率",choices:liquids.map((l,i)=>[i,l[1]]),start:1},{label:"上方光源深度（cm）",choices:range(2,18),start:3,rail:true}],
      gesture:"拖左槽液面上的白圈，選擇讓這條光線恰好掠射的液體。中間拖雙燈調深度，右圖白虛圈是目標。",
      action:"照亮液面",
      aim(x,y,_,g){
        if(g.x<224){
          if(g.x<85||g.y>92)return null;
          const hit=g.y<=54?x:24+(x-24)*135/Math.max(45,169-Math.max(y,34));
          return [0,liquids.reduce((k,_,j)=>Math.abs(edge(j)-hit)<Math.abs(edge(k)-hit)?j:k,0)];
        }
        if(g.x>297||g.y<17||g.y>175)return null;
        if(g.first)g.offset=(y-31)/5.9>g.values[1]+gap/2?gap:0;
        return [1,pick((y-31)/5.9-g.offset-2,17)];
      },
      judge([i,h]){
        const [r,s]=radii(i,h),ok=Math.abs(r-a)+Math.abs(s-b)<1e-8;
        return [ok,"半徑 "+F(r)+"、"+F(s)+" cm。"+(ok?"出光圈大小與半徑差都正確。":Math.abs(s-r-b+a)>1e-8?"半徑差不對，先找出液體。":r<a?"液體正確。兩個光源都要再深一些。":"液體正確，把光源移近液面。")];
      },
      motion:{ms:3150,labels:["光線垂直入射","從法線向外掃","描出臨界圓周"]},
      draw({L,P,C,R,W,A,blue,gold,dim,bg,steel,ink,mint},[i,h],tested,replay=1){
        const n=liquids[i][0],theta=Math.asin(1/n);
        const liquid="rgba(64,150,211,"+(.12+.05*i)+")";
        R(10,34,205,144,liquid,steel);L(10,34,215,34,blue,2);
        L(24,34,24,169,dim,1.5,true);
        for(let j=0;j<5;j++){
          L(24,169,edge(j),34,steel,1.4,true);C(edge(j),34,4,bg,dim);
        }
        L(24,169,edge(i),34,mint,3);A(edge(i),34,edge(i)+14,34,mint,2);
        P(line(24,u=>[24+43*Math.sin(theta*u),169-43*Math.cos(theta*u)]),gold,2);
        C(24,169,6,gold,ink);C(edge(i),34,7,"none",ink,2.5);
        W(59,16,"n = "+liquids[i][1],ink,18);
        W(114,188,tested?"θc = "+F(theta*180/pi)+"°":"θc = ?",gold,17);
        R(228,31,57,145,liquid,steel);L(228,31,285,31,mint,2.5);
        for(let j=1;j<=23;j++)L(231,31+5.9*j,j%5?235:242,31+5.9*j,dim,1.3);
        L(258,31,258,171,dim,1,true);L(258,31+5.9*h,258,31+5.9*(h+gap),ink,3.5);
        W(258,188,h+" cm",blue,17);
        const radii0=radii(i,h);
        C(383,96,84,bg,steel);C(383,96,2.6,dim);
        for(const d of [a,b])for(let u=0;u<12;u++){
          P(line(3,z=>[383+2.6*d*Math.cos((u+.52*z)*pi/6),96+2.6*d*Math.sin((u+.52*z)*pi/6)]),ink,1.6);
        }
        [h,h+gap].forEach((d,j)=>{
          const c=j?gold:blue;
          C(258,31+5.9*d,6,c,ink);
          if(tested){
            const r=2.6*(replay===1?radii0[j]:d*Math.tan(replay*theta));
            if(r>0)C(383,96,r,"none",c,2.4);
          }
        });
      }
    };
  });


  kit.field("fizeau-light-speed","補回齒輪漏記的暗紋",v=>{
    const [D,N,a,b]=[[7500,500,60,100],[6000,1000,50,70],[6000,750,10,30]][v],X=f=>41+3.35*f;
    const spacing=c=>c*1e8/(2*D*N),position=(c,k)=>(k+.5)*spacing(c);
    return {
      prompt:"輪有 "+N+" 齒，齒縫等寬，距鏡 "+D+" m。從靜止加速，記錄可能漏了開頭。最早兩個相鄰全暗點在 "+a+"、"+b+" 轉/秒。還原光速和漏掉的全暗次數。",
      hint:"連續兩次全暗之間，回光多錯開整整一個齒距。齒數乘轉速差，再乘往返時間，剛好等於 1。第一次全暗只要半個齒距。",
      why:"只認出一個暗點，無法知道它是第幾次遮光。若齒數加倍而鏡距減半，整排暗點會怎樣移動？",
      axes:[{label:"光速（10⁸ m/s）",choices:range(1.5,3,.1),start:6,rail:true},{label:"漏記全暗次數",choices:range(0,5),start:3}],
      gesture:"拖上圖藍色的第三個暗點伸縮整列。金線是記下的兩個轉速，底下點選漏記次數。試轉後看完整透光曲線。",
      action:"重播掃速",
      aim(x,y,_,g){
        if(g.y>=145)return [1,pick((x-61)/71,6)];
        const trial=((x-41)/(3.35*2.5*spacing(1))-1.5)*10;
        const first=((g.x-41)/(3.35*2.5*spacing(1))-1.5)*10;
        if(g.y<72||g.y>131||first<-1.5||first>16.5)return null;
        return [0,pick(trial,16)];
      },
      judge([c,k]){
        const x=position(c,k),y=position(c,k+1),ok=Math.abs(x-a)+Math.abs(y-b)<1e-8;
        return [ok,"預測兩暗點 "+F(x)+"、"+F(y)+" 轉/秒。"+(ok?"兩個暗點的間距和序號都正確。":Math.abs(y-x-b+a)>1e-8?"相鄰暗點間距不對，先改光速。":x>a?"間距正確，但漏記次數估得過多。":"間距正確，最早記下的暗點前還有更多次全暗。")];
      },
      motion:{ms:3950,labels:["靜止時齒縫對齊","觀察回程錯位","核對全暗順序"]},
      draw({L,P,C,R,W,mint,dim,ink,blue,gold,bg,steel},[c,k],tested,replay=1){
        const df=spacing(c),rate=120*replay;
        for(let j=0;j<=120;j+=20){
          const x=X(j);L(x,34,x,107,steel,1);W(x,127,j,dim,17);
        }
        L(X(0),102,X(120),102,dim,2);
        for(const f of [a,b])L(X(f),19,X(f),109,gold,3,true);
        if(tested){
          // Two rows of slots, compared at emission and return.
          const pitch=rate/df,shift=Math.abs(pitch-Math.round(pitch))<1e-9?0:40*(pitch-Math.floor(pitch));
          for(let j=0;j<5;j++){
            const x=128+40*j;
            R(x,5,20,5,blue,"none",0);R(x+shift,12,20,5,mint,"none",0);
          }
          const pts=[];
          for(let i=0;i*df/2<=rate;i++)pts.push([X(i*df/2),i%2?102:35]);
          const h=35+134*Math.abs(rate/df-Math.round(rate/df));
          pts.push([X(rate),h]);
          P(pts,mint,2.5);C(X(rate),h,5,mint,bg);
        }
        for(let j=0;position(c,j)<=120;j++){
          const x=X(position(c,j));
          C(x,102,j===2?8:5,j===2?blue:ink,bg);
          if(tested&&position(c,j)<=rate+1e-8&&(j===k||j===k+1))C(x,102,11,"none",gold,2);
        }
        for(let i=0;i<=5;i++){
          const x=61+71*i;R(x-25,151,50,32,i===k?blue:bg,steel);
          W(x,167,i,i===k?bg:ink,18);
        }
      }
    };
  });


  kit.field("fresnel-diffraction","把刀口繞射的兩個基準對上刻線",v=>{
    const [wave,a,b]=[[500,-.75,.25],[625,-.25,1.25],[400,-.9,-.1]][v],X=x=>180+76*x;
    const detail=x=>240+148*x;
    const width=z=>Math.sqrt(wave*z/2000);
    // Half-plane Fresnel intensity, tabulated by midpoint quadrature. The
    // registration test uses the exact scale rather than the plotted samples.
    const dark=[.25],lit=[.25],step=.005;
    let c=0,s=0;
    for(let j=1;j<=2400;j++){
      const theta=pi*((j-.5)*step)**2/2;
      c+=step*Math.cos(theta);s+=step*Math.sin(theta);
      dark.push(((.5-c)**2+(.5-s)**2)/2);lit.push(((.5+c)**2+(.5+s)**2)/2);
    }
    const intensity=u=>(u<0?dark:lit)[Math.round(Math.abs(u)/step)];
    return {
      prompt:wave+" nm 平面波照向遮住左側的刀口。屏距 z，w＝√(λz/2)。調刀口和屏距，讓幾何影邊左右各一個 w 的基準符合條件。"+[
        "兩基準在原點兩側，相距 1 mm。影內基準到原點的距離是受光側的 3 倍。",
        "兩基準在原點兩側，相距 1.5 mm。受光側基準比影內基準離原點遠 1 mm。",
        "兩基準都在原點左側，相距 0.8 mm。兩者到原點的距離和是 1 mm。"
      ][v],
      hint:"先依兩腳相對原點的位置，把距離換成帶正負的座標。兩腳中點是刀口投影，半跨距為 w。屏距和哪一段長度的平方成正比？",
      why:"平面波下平移刀口能平移整張繞射圖，改屏距則改變條紋尺度。若把波長減半，怎樣保持兩個基準位置不動？",
      axes:[{label:"刀口位置（mm）",choices:range(-1,1,.05),start:20,rail:true},{label:"屏距（m）",choices:range(.4,2.4,.1),start:10,rail:true}],
      gesture:"用底部放大尺橫劃兩腳，尺會依中點移刀、依半距平方調屏距。拖上方藍刀或右側綠屏架可分開修正。掃描後比白點與金線。",
      action:"掃描影邊",
      aim(x,y,_,g){
        const index=d=>pick((d-.4)*10,21);
        if(g.first){
          if(g.y>=10&&g.y<=48&&g.x>=18&&g.x<=X(g.values[0])+26)g.knife=true;
          else if(g.y>=143&&g.x>=9&&g.x<=471)g.foot=detail;
          else if(g.x>=26&&g.x<=334&&g.y>=53&&g.y<143)g.foot=X;
          else if(g.x>345&&g.x<=474&&g.y>=18&&g.y<143)g.screen=true;
        }
        if(g.knife)return [0,pick(20+20*g.values[0]+(x-g.x)/11,41)];
        if(g.screen)return [1,pick(index(g.values[1])+(y-g.y)/10,21)];
        if(!g.foot)return null;
        if(Math.abs(x-g.x)<17)return [[0,20+20*g.values[0]],[1,index(g.values[1])]];
        const unit=g.foot(.05)-g.foot(0),read=u=>Math.round((u-g.foot(0))/unit)/20;
        const a=read(g.x),b=read(x);
        const z=2000*((a-b)/2)**2/wave;
        return [[0,pick(20+10*(a+b),41)],[1,index(z)]];
      },
      judge([x,z]){
        const w=width(z),ok=Math.abs(x-w-a)+Math.abs(x+w-b)<1e-8;
        return [ok,"兩基準 "+F(x-w)+"、"+F(x+w)+" mm。"+(ok?"影邊位置和繞射尺度都正確。":Math.abs(2*x-a-b)>1e-8?"先把刀口移到兩線的正中央。":2*w>b-a?"圖樣過寬，試著縮短屏距。":"圖樣過窄，試著把屏幕移遠。")];
      },
      motion:{ms:3250,labels:["從陰影內取樣","通過幾何影邊","核對繞射尺度"]},
      draw({L,A,P,C,R,W,blue,gold,dim,steel,ink,mint,bg},[x,z],tested,replay=1){
        const u=X(x),w=width(z),Y=t=>134-59*t;
        R(29,15,u-29,24,steel,dim);L(u,12,u,43,blue,5);L(u,43,u,134,blue,1.5,true);
        L(28,134,332,134,dim,2);L(28,Y(1),332,Y(1),steel,1,true);
        if(tested)for(const q of [a,b])L(X(q),45,X(q),134,gold,2,true);
        else{
          const left=X(x-w),right=X(x+w);
          L(left,99,right,99,ink,2);
          for(const q of [left,right]){
            L(q,84,q,118,ink,2);
            C(q,99,6,steel,ink);
          }
          C(u,99,7,blue,bg);
          for(let j=-15;j<=15;j++)L(X(j/10),130,X(j/10),134,dim,1);
        }
        if(tested){
          const head=replay<.5?-1.95+(x+1.95)*2*replay:x+(1.95-x)*(2*replay-1);
          P(line(360,t=>{
            const k=(1.95+head)*t-1.95;
            return [X(k),Y(intensity((k-x)/w))];
          }),mint,2.4);
          const xx=X(head),yy=Y(intensity((head-x)/w));
          L(xx,134,xx,yy,mint,1.5);C(xx,yy,4,mint,bg);
          for(const d of [-1,1]){
            if(head<x+d*w)continue;
            const px=X(x+d*w);
            C(px,Y(intensity(d)),5,ink,bg);
          }
        }
        // 兩支弧臂按 w² 正比於 z 展開，屏架的中心始終在刀口投影下方。
        const frame=(d,k)=>[407+k*68*width(d),41+(d-.4)*42];
        R(343,31,128,107,bg,steel);
        for(const k of [-1,1]){
          P(line(44,r=>frame(.4+2*r,k)),dim,1.8);
          for(let j=0;j<=20;j++)C(...frame(.4+j/10,k),j%5?1.5:2.5,dim);
        }
        L(407,35,407,132,blue,1.5,true);
        L(...frame(z,-1),...frame(z,1),mint,5);
        C(...frame(z,-1),5,mint,ink);C(...frame(z,1),5,mint,ink);
        W(407,16,z+" m",ink,17);
        // An expanded central ruler lets small screens address a 0.05 mm
        // division without having to hit the narrower waveform samples.
        R(10,144,460,51,"#142941",steel,6);
        L(18,157,462,157,dim,1.5);
        for(let i=-30;i<=30;i++){
          const p=detail(i/20);
          L(p,157,p,i%5?162:168,i%5?dim:ink,1.4);
          if(i%10===0&&Math.abs(i)<30)W(p,181,i/20,ink,17);
        }
        const left=clamp(detail(x-w),18,462),right=clamp(detail(x+w),18,462);
        L(left,151,right,151,mint,2.5);C(detail(x),151,5,blue,bg);
        for(const dir of [-1,1]){
          const p=dir<0?left:right;
          if(Math.abs(x+dir*w)>1.5)A(p-dir*15,151,p+dir*5,151,ink,2);
          else C(p,151,6,bg,ink,2);
        }
        W(439,181,"mm",dim,17);
      }
    };
  });

})(window.ProbeLab);
