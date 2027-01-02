(function(kit){
"use strict";
const {lab}=kit.studio;
const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
const tau=2*Math.PI, clamp=(q,l,h)=>Math.max(l,Math.min(h,q)), rnd=(q,l,h)=>clamp(Math.round(q),l,h);
const f=(x,n=2)=>String(+x.toFixed(n)),deg=a=>a*Math.PI/180, at=(a,b,r,t)=>[a+r*Math.cos(t),b+r*Math.sin(t)];
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function part(a,b,s,c=gold,w=66){R(a-w/2,b-14,w,28,bg,c);W(a,b,s,c,15);}
function battery(a,b,text){
  L(a,b-12,a,b+12,bg,9);L(a-16,b-8,a+16,b-8,red,3);L(a-9,b+8,a+9,b+8,blue,5);
  W(a+26,b-9,"+",red);W(a+26,b+10,"−",blue);W(a,b+35,text,ink,14);
}
function bulb(a,b,on,c=gold){
  C(a,b,17,on?c:bg,c);
  for(const d of [-1,1])L(a-11,b-11*d,a+11,b+11*d,on?bg:c);
  if(on)for(let j=0;j<8;j++)L(...at(a,b,22,tau*j/8),...at(a,b,28,tau*j/8),c);
}
function dial(a,b,k,label,c=mint,r=50){
  const p=(u,d)=>at(a,b,d,1.3*u-Math.PI/2);
  P(path(36,u=>p(u*2-1,r)),steel,6);
  for(let j=-5;j<=5;j++)L(...p(j/5,r-7),...p(j/5,r+3),j?dim:ink,2);
  L(a,b,...p(clamp(k,-1,1),r-3),c,3); C(a,b,5,c);W(a,b+22,label,c);
}
function bar(a,b,w,v,c=mint){
  R(a,b-6,w,12,steel);
  if(v>0)R(a,b-6,w*clamp(v,0,1),12,c);
}
function loop(a,b,w,h,n,c=gold){for(let j=0;j<n;j++)R(a+j*(w-10)/(n-1),b-h/2,10,h,"none",c,5);}
function mark(x,y,s,c=blue){
  C(x,y,9,bg,c);
  if(s>0)C(x,y,3,c);else if(s<0)for(const v of [-1,1])L(x-4,y+v*4,x+4,y-v*4,c);
}
function cart(a,b,c,d){
  L(a,d,c,d,dim,1.5);L(a,d,a,b,dim,1.5);
  for(let j=1;j<5;j++)L(a,b+(d-b)*j/5,c,b+(d-b)*j/5,steel,1,true);
}

// Small hardware details on the calibrated 2D diagrams.
function socket(x,y,c=gold,r=7){
  C(x,y,r,steel,c,2);C(x,y,r*.45,bg);
}
function ticks(x1,y1,x2,y2,n,major=5,c=dim){
  const d=Math.hypot(x2-x1,y2-y1);
  if(!d)return;
  for(let i=0;i<=n;i++){
    const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n,h=i%major?3:6;
    L(x,y,x+h*(y2-y1)/d,y-h*(x2-x1)/d,c,i%major?1:1.6);
  }
}

lab("coulomb","懸在兩球之間",
  "調右球極性，把探球放到零力點。用方向盤選兩個互相垂直的方向，每次偏移 4 mm 後放手。讓最近兩次的沿程電力 Fᵣ 一次拉回、一次推遠。",
  "零力點到右球的距離是到左球的兩倍。沿連線偏移，電力把探球拉回。垂直偏移，兩個垂直分量都向外。斜推時只看電力在偏移方向上的投影，正值推遠，負值拉回。",
  [240,160,-1,0],[["sign"],["probe",190,120],["kick",345,120],["kick",301,76]],([x,y,s,test,...angles],u)=>{
    const force=(a,b)=>{
      let h=0,v=0;
      for(const [cx,q] of [[90,1],[390,4*s]]){
        const d=Math.hypot(a-cx,b-120),k=90*q*2500/d**3;
        h+=k*(a-cx);v+=k*(b-120);
      }
      return [h,v];
    };
    const [h,v]=force(x,y),m=Math.hypot(h,v),stable=m<.2;
    R(66,26,347,10,steel,dim);
    ticks(90,32,390,32,30);
    R(x-13,22,26,18,steel,gold);
    L(x,40,x,y-21,gold,2);
    for(const a of [90,390]){
      R(a-22,186,44,10,steel,dim);
      R(a-5,143,10,43,bg,dim);
      for(let i=0;i<3;i++)L(a-9,162+6*i,a+9,162+6*i,dim,3);
    }
    for(const [a,q,c] of [[90,1,red],[390,4*s,s>0?red:blue]]){
      C(a,120,26,bg,c);C(a,120,22,c);W(a,120,q>0?"+"+q:q,bg,19);
      L(a,120,x,y,c,1,true);
    }
    L(90,120,390,120,dim,1,true);
    const k=50/(m+6);
    C(x,y,21,"none",gold);A(x,y,x+h*k,y+v*k,mint,4);
    u.drag("probe","探球",x,y,(a,b)=>[5*rnd(a/5,29,67),5*rnd(b/5,13,35),s,0],(x-90)/5+" / "+(120-y)/5+" mm");
    u.tap("sign","右球換極",390,57,()=>[x,y,-s,0]);
    // Two signed components on one scale. At the middle stop, flipping the
    // right sphere reverses just one arrow, leaving the left one unchanged.
    const horizontal=(cx,q)=>225000*q*(x-cx)/Math.hypot(x-cx,y-120)**3;
    const left=horizontal(90,1),right=horizontal(390,4*s);
    const scale=70/Math.max(40,Math.abs(left),Math.abs(right));
    R(10,201,460,35,"#10253a",steel,7);
    for(const [x,q,c,tag]of [[92,left,red,"L"],[389,right,s>0?red:blue,"R"]]){
      L(x-72,212,x+72,212,steel,2);L(x,206,x,218,ink,1.6);
      A(x,212,x+q*scale,212,c,3.4);
      W(x,226,tag+" "+(q>0?"+":"")+f(q,1)+" N",ink,15);
    }
    W(240,218,"Fₓ · +1 μC",gold,16);
    let read="F = "+f(m)+" N   ·   Fₓ = "+f(h)+" N";
    if(u.final&&stable&&(test===0||test===4)){
      // Resolve the actual vector along the chosen displacement, with
      // positive angles counterclockwise in the physical plane.
      const radial=i=>{
        const t=deg(15*i),d=[Math.cos(t),-Math.sin(t)];
        const X=x+20*d[0],Y=y+20*d[1],[p,q]=force(X,Y);
        return {d,X,Y,p,q,z:p*d[0]+q*d[1]};
      };
      const point=(i,r)=>at(301,120,r,-deg(i*15)),last=angles.at(-1)??3;
      C(301,120,48,bg,steel,3);
      for(let j=0;j<24;j++)L(...point(j,40),...point(j,j%6?45:50),j%6?dim:ink,1.7);
      for(const d of [-1,1])L(...point(3+3*d,36),...point(15+3*d,36),steel,1.4,true);
      W(300,48,"Δr = 4 mm",gold,15);
      const values=angles.map((i,j)=>{
        const {d,X,Y,p,q,z}=radial(i),c=j===angles.length-1?gold:blue;
        const k=32/Math.hypot(p,q);
        L(x,y,X,Y,c,2,true);C(X,Y,4,c);A(X,Y,X+p*k,Y+q*k,c,3);
        L(301,120,...point(i,35),c,3);
        read+="   ·   "+15*i+"° Fᵣ "+(z>0?"+":"")+f(z)+" N";
        return z;
      });
      const rightAngle=angles.length===2&&Math.abs(angles[1]-angles[0])%12===6;
      if(angles.length)W(298,184,"Fᵣ "+(values.at(-1)>0?"+":"")+f(values.at(-1))+" N",gold,15);
      L(301,120,...point(last,44),gold,3);socket(301,120,gold,5);
      u.drag("kick","試推方向盤",...point(last,44),(a,b)=>{
        const i=(24+Math.round(Math.atan2(120-b,a-301)*12/Math.PI))%24;
        return [x,y,s,4,...angles.slice(-1),i];
      },last*15+"°");
      if(!test){
        u.legacy("right","向右偏移 4 mm",()=>[x,y,s,1],"tap");
        u.legacy("up","向上偏移 4 mm",()=>[x,y,s,2],"tap");
      }
      return [rightAngle&&values[0]*values[1]<0,read,
        !rightAngle?"方向盤右方為 0°，上方為 90°。兩次都從中心出發，試著讓兩次方向相差四分之一圈。":
        "看電力在推出方向上的分量。選一個沿兩球連線、另一個垂直連線的方向試試。"];
    }
    if(u.final&&test){
      u.archive?.("調右球極性並移動探球到零力點。再分別向右、向上輕推探球做瞬時測試。哪一次的電力會將它推回？","平衡點到右球的距離是左球的兩倍。沿連線偏移時合力指回原位，垂直偏移時兩力的垂直分量都指向外側。零力不保證穩定。",null);
      for(const [n,c,key,a,b] of [[1,blue,"right",x+20,y],[2,violet,"up",x,y-20]]){
        const label=n===1?"向右偏移 4 mm":"向上偏移 4 mm";
        if(stable&&!(test&n)){
          const X=n===1?259:190,Y=n===1?120:65;
          L(x,y,X,Y,c,2,true);C(a,b,6,bg,c,2);
          A(a,b,X+(n===1?-17:0),Y+(n===1?0:17),c,2.4);
          u.tap(key,label,X,Y,()=>[x,y,s,test|n]);
        }else u.btn(key,label,null);
        if(test&n){
          const [fx,fy]=force(a,b),r=43/Math.hypot(fx,fy);
          C(a,b,6,c);A(a,b,a+r*fx,b+r*fy,c,4);
          read+=n===1?"   Δx →    Fₓ = "+f(fx)+" N":"   Δy ↑    Fᵧ ↑ = "+f(-fy)+" N";
        }
      }
    }
    return [stable&&test===3,read,stable?"下方 L、R 為左右球各自的水平分力。點兩個方形把手試推，每次都從相同的零力點出發。":
      s<0?"先看兩球對探球的水平分力是否同向。":"看合力箭頭，移向讓它縮短的位置。"];
  });

lab("ohms","替燈絲配限流片",
  "電源調回 10 V，燈絲仍要 2 W。現在每片限流電阻都只能耗散 4 W。可切換旁路，或把 7.5 Ω 支路的活動夾拖到其他接點。想想前兩次的等效阻值，試著分攤發熱。",
  "燈絲需要 1 A，所以限流部分要 8 Ω。用 3 Ω 串 5 Ω 雖能點亮燈絲，5 Ω 片卻耗散 5 W。前兩片合起來也是 5 Ω。分流片接在哪一組上，才會把原本過熱的那一片也保護好？",
  [0,0,10],[["regulate",292,218],["tie",392,18]],([m,on,v,tie],u)=>{
    const shared=u.final&&tie!=null,select=tie??2;
    const wire=(mask=m,sw=on,V=v)=>[mask,sw,V,...(tie==null?[]:[tie])];
    const section=[2,3,5].map((r,j)=>m>>j&1?r:0);
    // The fixed lead is between the 3 Ω and 5 Ω elements. Leaving the
    // sliding lead there gives zero potential difference across the spare.
    const bridged=j=>j>=Math.min(2,select)&&j<Math.max(2,select);
    const load=section.reduce((s,n,j)=>s+(bridged(j)?n:0),0);
    const fraction=7.5/(7.5+load);
    const drops=section.map((r,j)=>r*(bridged(j)?fraction:1)).concat(2);
    const r=drops.reduce((s,v)=>s+v,0),i=on*v/r,p=2*i*i;
    const watts=section.map((r,j)=>r*(i*(bridged(j)?fraction:1))**2);
    const spare=7.5*(i*(1-fraction))**2,hot=Math.max(...watts,spare)>4+1e-8;
    R(54,66,375,115,"none",dim);battery(54,121,v+" V");
    [2,3,5].forEach((ohm,i)=>{
      const a=132+109*i,open=m>>i&1;
      const excess=shared&&watts[i]>4;
      for(const end of [a-42,a+42])C(end,66,4,open?gold:mint);
      P([[a-42,66],[a-42,117],[a+42,117],[a+42,66]],open?gold:steel);
      part(a,117,ohm+" Ω",excess?red:open?gold:dim);
      if(shared&&on)W(a,90,f(watts[i],1)+" W",excess?red:dim,14);
      L(a-29,66,a+29,66,bg,6);L(a-29,66,a+29,open?40:66,open?dim:mint,3);
      socket(a-29,66,dim,5);socket(a+29,66,dim,5);
      if(on&&open)for(const x of [a-42,a+42])A(x,x<a?79:103,x,x<a?103:79,gold,2);
      u.tap("r"+i,ohm+" Ω",a,66,()=>wire(m^(1<<i)));
    });
    if(shared){
      const x=86+102*tie;
      for(const a of [86,188,290,392]){
        L(a,18,a,66,steel,2);socket(a,18,dim,5);
      }
      const center=(x+290)/2;
      if(tie!==2){
        L(x,18,290,18,spare>4?red:mint,3);
        part(center,18,"7.5 Ω",spare>4?red:mint,57);
      }else W(217,18,"7.5 Ω",mint,15);
      socket(290,18,gold,5);
      u.drag("tie","分流片活動夾",x,18,a=>[m,on,v,rnd((a-86)/102,0,3)],"U "+f(load*fraction*i)+" V");
    }
    bulb(429,130,!!on,p>2?red:gold);W(377,151,"2 Ω");
    L(178,181,244,181,bg,6);L(178,181,244,on?181:154,gold,4);
    u.tap("power","總開關",244,181,()=>wire(m,1-on));
    // Compare the same source voltage divided across the actual series path.
    // Bypassed sections vanish. The lamp's share always remains the last one.
    // Width is proportional to voltage drop, including shunt current.
    let u0=96;
    for(const [j,n]of drops.entries()){
      const w=285*n/r;
      if(w&&on)R(u0,136,w,9,j===3?mint:[blue,violet,gold][j],bg,1);
      u0+=w;
    }
    if(on)W(134,159,"U = "+f(2*i,1)+" V",mint,16);
    R(85,211,294,14,bg,steel);
    L(92,218,372,218,steel,4);
    W(54,217,"5 V",dim,13);W(418,217,"12 V",dim,13);
    socket(178,181,gold);
    for(let n=0;n<=7;n++)L(92+40*n,213,92+40*n,223,dim);
    const tune=x=>5+rnd((x-92)/40,0,7);
    if(u.phase===2||shared){
      u.drag("regulate","電源電壓",92+(v-5)*40,218,x=>[m,on,tune(x),select],v+" V");
      if(!shared)u.legacy("voltage","電源電壓",x=>[m,on,tune(x)]);
    }else u.drag("voltage","電源電壓",92+(v-5)*40,218,x=>[m,on,tune(x)],v+" V");
    if(shared)return [v===10&&Math.abs(p-2)<1e-8&&!hot,
      "I = "+f(i)+" A · P = "+f(p)+" W · ΣR = "+f(r)+" Ω · "+[...watts,spare].map(w=>f(w)).join(" / ")+" W",
      !on?"合上電源才能檢查功率。":v!==10?"把電源調回 10 V，比較燈絲和四片電阻各自的耗電。":
      hot?"燈絲亮度正確還不夠。過熱的片是哪一片？比較 7.5 Ω 支路跨在左、右兩組時，哪邊的電流會分開。":
      "夾子和固定端同電位時沒有分流。先看接入的總阻值，再用燈絲的 I²R 反推目標電流。"];
    if(u.final)u.archive?.("模型燈絲固定 2 Ω。沿用剛才的電路，把電源調回 10 V。只靠改變電阻旁路讓燈絲保持 2 W。","串聯電流相同。燈絲在 1 A 時才有 2 W，所需總阻值也必須算進燈絲。",null);
    return [v===10&&p===2,"I = "+f(i)+" A   ·   P = "+f(p)+" W   ·   ΣR = "+r+" Ω",v!==10?"這次要回到 10 V，改由電阻調節功率。":!on?"合上電源才能檢查功率。":p>2?"電流太強，檢查哪些電阻仍被短接。":"用燈絲的 I²R 求所需電流。"];
  });

lab("iv-measurement","重接量測線",
  "換成內阻 8 Ω 的電壓表。找出原先功率是 4 Ω 電阻兩倍的那一顆。從右上角先紅後黑接表筆，再移動電流環，只量穿過這顆電阻的電流。讓 ΔV 為正，ΔV/I 也要讀出它的真實阻值。",
  "串入理想電壓表時，兩顆電阻都沒有壓降，頂端三點同為 12 V。換成電流表後，第一顆耗 4 W，第二顆耗 8 W。調換表筆只改讀值正負，不改消耗的功率。換上 8 Ω 的電壓表後，表本身也吸取電流。用總電流相除會把並聯的表算進去，電流環必須放在分流點之後。",
  [0,2,0],[["connect",220,100,392,100],["ring",244,100]],([p,n,a,ring],u)=>{
    // A finite-resistance voltmeter shunts whichever section lies
    // between its probes. A non-contact ammeter measures one wire.
    const loaded=ring!=null,first=Math.min(p,n),last=Math.max(p,n);
    if(u.final&&!loaded)u.archive?.("回路仍為 1 A。從右上角的雙筆架出發，一筆依序接觸紅筆孔、黑筆孔。找出功率恰為上一顆兩倍的單一電阻，讓電壓表正向偏轉。","串入理想電壓表時，兩顆電阻都沒有壓降，頂端三點同為 12 V。換成電流表後，第一顆耗 4 W，第二顆耗 8 W。調換表筆只改讀值正負，不改消耗的功率。",null);
    const r4=loaded&&first===0&&last===1?8/3:4;
    const r8=loaded&&first===1&&last===2?4:8;
    const I=12/(r4+r8),total=I+(loaded&&first===0&&last===2?1.5:0);
    const currents=[I*r4/4,I*r8/8,total],amps=currents[ring];
    const xs=[94,220,392],v=a?[12,I*r8,0]:[12,12,12];
    P(loaded?[[50,100],[435,100],[435,234],[50,234],[50,100]]:[[50,100],[435,100],[435,207],[250,207],[250,234],[50,234],[50,100]],dim,2);battery(50,150,"12 V");
    part(157,100,"4 Ω");part(307,100,u.final&&a&&p===1&&n===2&&(!loaded||ring===1)?"8 Ω":"R ?",mint);
    const selector=()=>[p,n,1-a];
    if(loaded){
      u.legacy("meter","串聯表切換",selector,"tap");
      W(310,25,"Rᵥ = 8 Ω",blue,16);
      const x=[112,244,418][ring];
      for(const k of [112,244,418])L(k,87,k,113,dim,1.8);
      R(x-10,82,20,36,"none",gold,7);
      u.drag("ring","電流環",x,100,t=>[p,n,a,t<178?0:t<331?1:2],f(amps,3)+" A");
      part(336,207,"I  "+f(amps,3)+" A",gold,118);
    }else{
      R(259,186,82,42,bg,steel);
      L(360,188,360,226,steel,7);
      part(300,207,a?"A":"V",blue);
      u.tap("meter","串聯表切換",360,207,selector);
    }
    xs.forEach(q=>socket(q,100,ink,8));
    for(const [k,i,c,h] of [["plus",p,red,36],["minus",n,dim,72]]){
      const x=i<0?42:xs[i];
      if(i>=0){
        L(x,h,x,100,ink,3);C(x,100,3,c);
        L(x-9,h+13,x+9,h+13,c,4);
      }else C(x,h,14,bg,c,2);
      L(x,h+2,x,h+11,c,8);
      const move=(q,t)=>{
        const j=xs.findIndex(z=>Math.abs(z-q)<=34&&Math.abs(t-100)<=42);
        return k==="plus"?[j,n,a]:[p,j,a];
      };
      const label=k==="plus"?"紅表筆":"黑表筆";
      if(u.final)u.legacy(k,label,move);
      else u.drag(k,label,x,h,move,i<0?"—":v[i]+" V");
    }
    // The order in which the two contact points are visited fixes polarity.
    // The individual leads remain replayable after the paired yoke is fitted.
    if(u.phase){
      R(408,12,63,42,bg,steel,8);
      for(const [x,c] of [[416,red],[462,dim]]){
        L(x,23,x,38,c,5);L(x,38,x,46,ink,2);
      }
      const pair=points=>{
        let first=-1;
        for(let k=1;k<points.length&&first<0;k++){
          const [x,y]=points[k-1],[a,b]=points[k],dx=a-x,dy=b-y;
          let best=2;
          xs.forEach((u,j)=>{
            const t=clamp(((u-x)*dx+(100-y)*dy)/(dx*dx+dy*dy||1),0,1);
            if(t<best&&Math.hypot(x+dx*t-u,y+dy*t-100)<=19){first=j;best=t;}
          });
        }
        const [x,y]=points.at(-1),last=xs.findIndex(a=>Math.hypot(a-x,100-y)<=25);
        return first<0||last<0?[p,n,a]:[first,last,a];
      };
      if(loaded){
        u.legacyTrace("pair","雙筆架，先紅後黑",439,33,pair);
        u.trace("connect","雙筆架，先紅後黑",439,33,pts=>[...pair(pts),ring]);
      }else u.trace("pair","雙筆架，先紅後黑",439,33,pair);
    }
    // Node heights are relative to the negative pole. With the series
    // voltmeter open, all three nodes are at +12 V even though ΔV is zero.
    const h=i=>146-2.5*v[i];
    for(const [j,x] of xs.entries()){
      const c=j===p&&j!==n?red:j===n&&j!==p?blue:dim;
      L(x,111,x,146,steel,4);L(x,h(j),x,146,c,5);
      C(x,h(j),4,c,bg,1.2);W(j?x:114,163,v[j]+" V",c,16);
    }
    for(let j=0;j<2;j++)L(xs[j]+6,h(j),xs[j+1]-6,h(j+1),dim,1.6,true);
    const d=p<0||n<0?null:v[p]-v[n],reading=d===null?"—":d+" V";
    R(97,183,144,40,bg,d===null?steel:d>0?mint:dim);
    W(169,203,"ΔV = "+reading,d>0?mint:dim,18);
    if(loaded)return [p===1&&n===2&&ring===1,
      "ΔV = "+reading+" · I "+f(amps,3)+" A · ΔV/I "+f(d/amps,2)+" Ω · Iₛ "+f(total,3)+" A",
      d<=0?"電壓表算紅端減黑端。先讓紅端在高電位。":p!==1?
      "原先兩片串聯，功率和電阻成正比。先由上次的負讀數判斷哪一段功率較大。":
      "把電流環從兩路匯合後移到分岔處之後、電阻之前。電壓不變時，哪一處還量到流入表內的電流？"];
    return [a===1&&d===8,"I = "+a+" A   ·   ΔV = "+reading+(a&&d!==null?"   ·   P = "+Math.abs(d)+" W":""),d===null?"表筆還沒接好。用右上雙筆架依序掃過兩個白孔。":!a?"檢查回路中的表是否阻擋電流。":d<0?"交換表筆的高低電位。":"比較相鄰兩孔的電位差。整串和單顆的耗電功率一樣嗎？"];
  });

lab("closed-circuit-emf","找回縱軸截距",
  "保持最後兩個記錄點的電流相差至少 1 A，調整截距讓直線穿過兩點。再拖動試載電阻，讓從原點出發的負載線和擬合線交在 1.60 A。試載支路獨立於取樣滑片。",
  "兩個工作點確定電池的端電壓直線。斜率是內電阻的負值，零電流截距是電動勢。外接電阻的負載線從原點出發。兩條線相交時，電池和電阻要求的端電壓與電流才一致。",
  [1,4,0,0],[["load",160,196],["save"],["fit",80,60],["line",450,72]],([i,b,j,k,resistance],u)=>{
    const overlay=u.final&&resistance!=null;
    if(u.final&&!overlay)u.archive?.("沿用剛才的兩筆讀數。拖負載電流重新取樣，讓最後兩筆間隔至少 1 A，再拖左端截距讓直線穿過兩點。","端電壓對電流的直線外推至零電流，就能估出電動勢，斜率則是負的內電阻。",null);
    const keep=(I,B,J,K)=>[I,B,J,K,...(resistance==null?[]:[resistance])];
    const v=q=>8-1.5*q,p=q=>[80+160*q,156-12*v(q)];
    cart(80,24,422,156);W(48,32,"V");W(445,157,"A");
    ticks(80,156,432,156,11,2);ticks(80,156,80,24,11,2);
    for(const y of [4,8])W(44,156-12*y,y,dim,13);
    for(const n of [0,1,2])W(80+160*n,174,n,dim,16);
    if(k){const end=overlay?2:Math.max(j,k),slope=(v(k)-b)/k,last=Math.min(end,slope>0?(12-b)/slope:slope<0?-b/slope:end);L(80,156-b*12,80+160*last,156-12*(b+slope*last),gold,2);}
    // Before fitting, compare the two actual samples. The challenge
    // pivots on the latest sample, so its residual is at the earlier one.
    const comparison=u.final?"擬合 − 實測":"V₂ − V₁";
    let diff=null;
    if(j&&k&&j!==k){
      const [x,y]=p(j),[x2,y2]=p(k);
      if(u.final){
        const pred=b+(v(k)-b)*j/k,z=clamp(156-12*pred,24,155);
        diff=pred-v(j);
        L(x,y,x,z,violet,3,true);L(x-7,z,x+7,z,violet,2.5);
      }else{
        diff=v(k)-v(j);
        L(x,y,x2,y,violet,1.8,true);L(x2,y,x2,y2,violet,3);
      }
      W(272,20,comparison+" = "+f(diff,3)+" V",violet,17);
    }
    // Intersect the load ray V = IR with the current fit, even while the
    // estimated battery parameters are still wrong. Do not draw a negative
    // or out-of-range solution inside the plotting area.
    let working;
    if(overlay){
      const r=resistance,slope=(v(k)-b)/k;
      const x=80+160*1.6;
      L(x,35,x,156,dim,1.4,true);W(x,174,"1.6",gold,14);
      L(80,156,400,156-24*r,blue,2.8);
      L(450,36,450,96,steel,6);ticks(450,36,450,96,10,2);
      L(400,156-24*r,450,156-24*r,blue,1.5,true);
      if(r>slope){
        const q=b/(r-slope);
        if(q<=2&&q*r<=11){
          working=q;
          C(80+160*q,156-12*q*r,9,"none",ink,2.2);
        }
      }
      W(449,122,f(r)+" Ω",blue,14);
      u.drag("line","試載電阻",450,156-24*r,(_,y)=>[i,b,j,k,rnd((156-y)/6,10,20)/4],r+" Ω");
    }
    for(const q of [j,k])if(q)C(...p(q),6,mint);
    if(j&&j===k)C(...p(k),13,"none",violet,2);
    C(...p(i),8,"none",blue);
    R(144,193,272,28,bg,steel);
    for(let n=0;n<=6;n++)L(160+40*n,198,160+40*n,216,dim);
    L(160,207,400,207,steel,3);
    for(const q of [j,k])if(q)C(80+160*q,229,4,mint);
    R(13,188,116,48,bg,steel);S(24,220,118,220,8,6,gold);
    // The rheostat has a fixed series 2.5 Ω section and a variable 12 Ω.
    const at=24+94*(1/i-.5)/1.5;
    L(at,211,at,221,mint,4);
    W(71,200,f(v(i)/i)+" Ω",ink,15);
    u.drag("fit","零電流截距",80,156-b*12,(x,y)=>keep(i,rnd((156-y)/12,2,11),j,k),b+" V");
    u.drag("load","負載電流",80+160*i,207,x=>keep(rnd((x-80)/40,2,8)/4,b,j,k),i+" A");
    const save=()=>[i,b,k,i];
    if(u.final)u.btn("save","記下電壓",()=>keep(i,b,k,i));
    else{
      u.btn("sample","記下電壓",()=>[...save(),5]);
      u.legacy("save","記下電壓",save,"btn");
    }
    if(overlay)return [Math.abs(j-k)>=1&&b===8&&working===1.6,
      "I "+i+" A · V "+f(v(i),3)+" V · ε ? "+b+" V · "+comparison+" "+(diff==null?"—":f(diff,3)+" V")+" · R "+resistance+" Ω · Iᵣ "+(working?f(working,3)+" A":"—"),
      Math.abs(j-k)<1?"用一大一小兩個負載，記下相距夠遠的讀數。":
      b!==8?"右側只改試載電阻。先把左側截距調到兩個實測點都貼在線上。":
      "藍線越陡，代表相同電流需要越高電壓。交點會往左還是往右？"];
    return [j>0&&Math.abs(j-k)>=1&&b===8,"I = "+i+" A   ·   V = "+f(v(i),3)+" V   ·   ε ? "+b+" V"+(diff==null?"":"   ·   "+comparison+" = "+f(diff,3)+" V"),!j||Math.abs(j-k)<1?"用一大一小兩個負載，記下相距夠遠的讀數。":"轉動直線時最後一點固定。紫線是預測值減去較早的讀數。兩點相隔太近，差值會被放大還是縮小？"];
  });

lab("resistors","看分流，重建密封電路",
  "用 12 格電阻線重建電路，每格 1 Ω。上端接回負極。左夾從 A 送電，右夾決定從哪一格接回負極。讓電流往兩邊分，再接上 18 V，比對鉤表和並聯端電壓。",
  "電流從左夾流入電阻線，分別經上端和右夾回到負極。兩條路的電壓相同，電流比等於電阻的反比。若右夾越過左夾，上端到右夾之間的電阻線兩端等電位，原來的分流就消失了。",
  [0,0,5,5,5,0],[["slideA",146,85],["returnTap",373,147],["brush",285,69],["compare"]],([loc,mask,a,b,c,test,wire],u)=>{
    const sites=[[141,178],[91,118],[258,66],[258,165]],ids="ABC";
    // The supply clip is b divisions from the fixed return, the other
    // return is at b+c. If the clips cross, the top segment is shunted
    // and the active length is the distance between the two clips.
    const strip=wire===2,split=c>0;
    const parallel=split?b*c/(b+c):-c,I=18/(a+parallel),V=parallel*I,amps=split?[I,V/b,V/c]:[I,0,I];
    const upper=6/3,lower=6/6;
    const observed=[upper+lower,upper,lower],numbers=observed.map((v,i)=>mask&(1<<i)?v+" A":"—");
    const evidence=ids[0]+" "+numbers[0]+" · B "+numbers[1]+" · C "+numbers[2]+" · U∥ 6 V";
    // Both insulated supply leads pass through the parking jaw. There is
    // still a single conductor in each of the three measurement windows.
    if(!u.final){
      P([[42,175],[100,175],[100,170],[190,170],[190,145],[42,145],[42,118],[232,118]],dim,3);
      P([[436,118],[462,118],[462,221],[190,221],[190,186],[100,186],[100,195],[42,195]],dim,3);
      L(100,170,190,170,red,3);L(100,186,190,186,blue,3);
      A(162,170,184,170,red,2.8);A(184,186,162,186,blue,2.8);
    }else{
      P([[42,159],[42,118],[232,118]],dim,3);
      P([[436,118],[462,118],[462,221],[42,221],[42,179]],dim,3);
    }
    if(!u.final||!wire)R(232,66,204,99,"none",dim,2);
    const supplyY=u.final?169:185;
    L(27,supplyY-10,57,supplyY-10,red,3);L(34,supplyY+10,50,supplyY+10,blue,5);
    W(19,supplyY-10,"+",red);W(19,supplyY+10,"−",blue);W(78,supplyY,"18 V",ink);
    for(const x of [232,436])socket(x,118,dim,5);
    const pieces=[[164,118],[352,66],[352,165]];
    if(!u.final){
      W(141,28,"U∥ = 6 V",mint);
      for(const [i,[x,y]] of pieces.entries()){
        const [p,q]=sites[i+1],on=!!(mask&(1<<i));
        R(x-46,y-15,92,30,steel,dim,6);
        for(const d of [-1,1])L(x+35*d,y-12,x+35*d,y+12,dim,2);
        W(x,y,ids[i],ink);
        R(p-18,q-13,36,26,"none",on?mint:ink,6);
        W(x,[68,26,197][i],ids[i]+"  "+numbers[i],on?mint:dim);
      }
      // A DC clamp senses the signed sum through its aperture. The
      // spring return brings a missed drop back to the two-lead dock.
      const [x,y]=sites[loc],grip=y+(loc||wire===1?21:32);
      const enclosed=loc?[observed[loc-1]]:[observed[0],-upper-lower];
      const current=enclosed.reduce((sum,i)=>sum+i,0);
      R(x-11,y+14,22,loc?21:30,steel,gold,4);
      C(x,y,17,"none",gold,5);
      L(x-3,y-17,x+3,y-17,steel,5);
      C(x,grip,4,gold);
      R(194,190,41,24,bg,gold,5);W(214,202,current+" A",gold,16);
      if(loc)A(x-13,y,x+13,y,mint,2.5);
      const read=(a,b)=>{
        const n=sites.findIndex(([p,q],i)=>i&&Math.hypot(a-p,Math.max(0,Math.abs(b-q-10)-11))<=25);
        return [Math.max(0,n),n<0?mask:mask|(1<<(n-1)),5,5,5,0];
      };
      u.legacy("clamp","直流鉤表",read);
      const old=(a,b)=>[...read(a,b).slice(0,4),4,0,1];
      if(wire===1)u.drag("sense","直流鉤表",x,y+21,old,loc?ids[loc-1]:"—");
      else{
        u.legacy("sense","直流鉤表",old);
        u.drag("pickup","直流鉤表",x,grip,(a,b)=>[...read(a,b).slice(0,4),7,0,2],
          (loc?ids[loc-1]:"雙線")+" · "+current+" A");
      }
      return [false,evidence+(loc?"":" · 雙線淨電流 "+current+" A"),""];
    }
    if(!wire)u.archive?.("按剛才的量測調整三個變阻器，重建密封電路。接上 18 V 比對，讓總電流、支路分流和並聯端電壓都與原件相同。紫色保留原件讀數，調整時會先斷電。","上、下支路電壓同為 6 V，電流合起來是 3 A。串聯的 A 分到其餘 12 V。將各段電壓除以該段電流，可求出 A、B、C 分別是 4、3、6 Ω。",null);
    if(wire===1)u.archive?.("重建密封電路。兩端相連的 9 Ω 電阻線，每段 1 Ω。移動分流接點，電流會分別往上、往下流。配合 A 調整，接上 18 V，重現鉤表讀數和並聯端電壓。","上、下支路電壓同為 6 V，電流合起來是 3 A。串聯的 A 分到其餘 12 V。將各段電壓除以該段電流，可求出 A、B、C 分別是 4、3、6 Ω。",null);
    // In the split wire both free ends are bonded to the return.
    // A tap exchanges one ohm between parallel branches, not in series.
    if(strip){
      const Y=t=>30+13*t,n=b+c,feed=Y(b),back=Y(n);
      P([[232,118],[246,118],[246,feed],[329,feed]],gold,3);
      P([[329,30],[436,30],[436,118]],dim,3);
      P([[329,back],[418,back],[418,118],[436,118]],blue,3);
      for(let j=0;j<12;j++){
        const col=j<Math.min(b,n)?split?violet:steel:j<Math.max(b,n)?gold:steel,t=Y(j);
        P([[329,t],[336,t+3],[322,t+10],[329,t+13]],col,3);
        C(329,t,2.5,col);
        L(308,t,313,t,dim,1.5);
      }
      C(329,186,2.5,steel);
      for(const [x,y,col] of [[285,feed,gold],[373,back,blue]]){
        R(x-13,y-8,26,16,steel,col,4);socket(329,y,col,4);
      }
      if(test){
        if(split)A(342,feed,342,feed-Math.min(22,13*b),mint,2+2*amps[1]/I);
        if(c)A(342,feed,342,feed+Math.sign(c)*Math.min(22,13*Math.abs(c)),mint,2+2*amps[2]/I);
        A(389,back,412,back,mint,2.5);
      }
      // Values printed next to the new resistances must be live readings.
      // Keep the original clamp log separate, including any unmeasured arm.
      W(328,13,"B   "+(split?b+" Ω":"—")+"    ·    "+(test?f(amps[1])+" A":"—"),violet,15);
      W(328,210,"C   "+Math.abs(c)+" Ω    ·    "+(test?f(amps[2])+" A":"—"),gold,15);
      W(157,149,test?"U∥ "+f(V)+" V":"U∥  —",mint,14);
      // Sliding one contact never drags the other. Unused wire beyond
      // both brushes is an open tail and carries no current.
      const move=(j,t)=>[loc,mask,a,j,t-j,j===b&&n===t?test:0,2];
      u.drag("brush","左夾送電",285,feed,(_,y)=>move(rnd((y-30)/13,1,11),n),"↓ "+b+" Ω");
      u.drag("returnTap","右夾接回負極",373,back,(_,y)=>move(b,rnd((y-30)/13,1,12)),"↓ "+n+" Ω");
    }else if(wire){
      const y=39+17*b;
      P([[232,118],[245,118],[245,y],[329,y]],gold,3);
      P([[329,39],[436,39],[436,192],[329,192]],dim,3);
      for(let j=0;j<9;j++){
        const col=j<b?blue:gold,t=39+17*j;
        P([[329,t],[337,t+4],[321,t+12],[329,t+17]],col,3);
        C(329,t,3,col);
      }
      C(329,192,3,gold);
      for(const [i,r,t] of [[1,b,69],[2,c,164]]){
        W(386,t,ids[i]+"  "+r+" Ω",i===1?blue:gold);
        W(386,t+(i===1?-51:42),ids[i]+"  "+numbers[i],violet,15);
      }
      if(test){
        for(const d of [-1,1])A(349,y,349,y+12*d,mint,3);
      }
      R(288,y-10,34,20,steel,gold,4);socket(329,y,mint,5);
      u.drag("fork","分流接點",306,y,(_,t)=>{
        const r=rnd((t-39)/17,1,8);
        return [loc,mask,a,r,9-r,r===b?test:0,1];
      },b+" / "+c+" Ω");
    }
    for(const [i,[x,y]] of pieces.entries()){
      if(wire&&i)continue;
      const r=[a,b,c][i],z=[85,34,197][i],start=x-54,p=start+12*(r-1);
      part(x,y,ids[i]+"   "+r+" Ω",gold,92);
      L(start,z,start+108,z,steel,6);
      for(let j=0;j<10;j++)L(start+12*j,z-5,start+12*j,z+5,dim,1.4);
      R(p-5,z-7,10,14,gold,bg,2);
      W(i?231:164,i?z:53,ids[i]+"  "+(strip?(test?f(I)+" A":"—"):numbers[i]),violet,15);
      u.drag("slide"+ids[i],ids[i]+" Ω",p,z,t=>{
        const resistances=[a,b,c],n=rnd((t-start)/12+1,1,10);
        resistances[i]=n;
        return [loc,mask,...resistances,r===n?test:0,...(wire?[wire]:[])];
      },r+" Ω");
    }
    W(164,20,strip?"原件 U∥ 6 V":"U∥ 6 V",violet);
    if(!strip)W(wire?385:336,116,test?"U∥ "+f(V)+" V":"U∥  —",mint,wire?13:16);
    L(123,221,158,221,test?mint:bg,5);
    L(123,221,158,test?221:199,test?mint:gold,3);
    for(const x of [123,158])socket(x,221,gold,4);
    R(131,181,22,22,test?mint:steel,dim,6);
    u.tap("compare","接電比對",142,192,test?null:()=>[loc,mask,a,b,c,1,...(wire?[wire]:[])]);
    const matched=amps.every((i,j)=>Math.abs(i-observed[j])<1e-6)&&Math.abs(V-6)<1e-6;
    const actual="A/B/C  "+amps.map(i=>f(i)).join(" / ")+" A · U∥ "+f(V)+" V";
    const taps=strip?" · 左 / 右夾 "+b+" / "+(b+c)+" · A "+a+" Ω":"";
    return [!!test&&matched,strip?"原件 "+evidence+(test?" · 本次 "+actual:"")+taps:test?actual:evidence+" · "+[a,b,c].join(" / ")+" Ω",
      !split?(c===0?"兩夾同點，電阻線被短接。電流只流過 A，再量一次並聯端電壓。":"右夾在左夾上方，上端和右夾之間沒有電壓。把左夾放到兩個回流點之間。"):
      !test?"A 的壓降是電源電壓減去並聯端電壓。若少一筆支路電流，從總電流扣掉另一支就能得到。":
      Math.abs(I-3)>.001?"先檢查 A 分到多少電壓。總電流經過 A 才會分流。":
      Math.abs(V-6)>.001?"總電流相同，但並聯端電壓不同。檢查串聯的 A 是否分到相同的電壓。":"總阻值正確，但分流有差異。阻值小的支路應分得較多電流。"];
  });

lab("capacitor","閃光燈預充",
  "A 留著剛才的電，B 是空的，兩顆各 1 mF。用左端把 A 充到至少 8 V，再用右端經可調電阻送電給 B。按秒或轉輪計時。最後斷開，讓 A 保留 5.1 至 5.4 V，B 達 4 ± 0.2 V。",
  "兩個等容量的電容只透過電阻相連時，A、B 的電壓和不變，差值按時間常數 RC/2 衰減。電荷守恆，但部分電能變成電阻的熱。斷開時兩顆分別保留當時的電荷。",
  [0,0,0],[["c1"],["wind",371,105],["c2"],["couple",440,85],["wind",371,105],["c0"]],([v,m,h,seconds=0,b,r],u)=>{
    const pair=u.final&&b!=null;
    if(u.final&&!pair)u.archive?.("可逐秒推進，或沿右側半圈轉動計時輪，每格一秒。空電容 1 mF 經 1 kΩ 充至 8 V 以上，再經 2 kΩ 放電，最後斷開保留 5.1 至 5.4 V。","充放電速度取決於各自的 RC。斷路後理想電容能保留最後的電壓。",null);
    const state=(q,s,h,n=0)=>[q,s,h,n,...(pair?[m===2?b+(v-q):b,r]:b===-1?[-1]:[])];
    [240,82,398].forEach((x,i)=>{
      W(x,23,["OFF","10 V · 1 kΩ",pair?"B  ·  "+r+" kΩ":"0 V · 2 kΩ"][i],m===i?mint:dim);
      if(!u.final&&i===1){
        u.tap("charge","充電",x,59,()=>[v,1,h,0,-1]);
        u.legacy("c1","充電",()=>[v,1,h],"tap");
      }else u.tap("c"+i,pair&&i===2?"移交電荷":["斷路","充電","放電"][i],x,59,()=>state(v,i,h));
    });
    P([[82,59],[43,59],[43,173],[181,173]],m===1?gold:steel,2);
    if(pair){
      P([[398,59],[439,59],[439,149]],m===2?mint:steel,2);
      P([[439,177],[439,191],[299,191],[299,173]],blue,2);
      L(412,149,466,149,red,4);L(412,177,466,177,blue,4);
      for(let j=0;j<Math.round(b);j++){
        C(415+5.3*j,157,2.2,red);C(415+5.3*j,169,2.2,blue);
      }
      W(432,217,"B "+f(b)+" V",blue,15);
    }else P([[398,59],[439,59],[439,173],[299,173]],m===2?blue:steel,2);
    battery(43,125,"");
    for(const [x,c] of [[43,gold],[439,blue]]){
      L(x,63,x,100,bg,6);
      S(x,63,x,100,5,6,c);
    }
    if(pair){
      ticks(456,65,456,125,6,2);L(456,65,456,125,dim,2);
      L(439,103,439,127,bg,6);S(439,100,439,128,4,5,blue);
      const y=45+20*r;
      L(456,y,439,y,mint,3);
      u.drag("couple","移交電阻",456,y,(_,y)=>[v,m,h,seconds,b,rnd((y-45)/10,2,8)/2],r+" kΩ");
    }
    socket(240,119,mint);
    L(240,119,[240,82,398][m],m?59:80,mint,4);
    L(240,119,240,148);L(181,148,299,148,red,5);L(181,173,299,173,blue,5);
    for(let j=0;j<Math.round(v);j++){
      C(187+j*11.6,155,2.7,red);C(187+j*11.6,166,2.7,blue);
    }
    bar(104,211,272,v/10);
    ticks(104,223,376,223,10);
    L(104+27.2*h,201,104+27.2*h,222,gold,2);
    // Clockwork releases for whole seconds. Repeated one-second actions
    // agree bit-for-bit with an equivalent multi-second sweep.
    // For equal C the sum stays fixed. The voltage difference decays
    // with the series equivalent C/2, not the capacitance of either cell.
    const mean=pair?(v+b)/2:0;
    const step=q=>m===1?10-(10-q)/Math.E:pair?mean+(q-mean)*Math.exp(-2/r):q*Math.exp(-.5);
    const after=n=>{let z=v;for(let j=0;j<n;j++)z=step(z);return z;};
    const clock=n=>at(353,136,36,Math.PI+n*Math.PI/3);
    const arm=seconds?gold:dim;
    P(path(30,t=>clock(3*t)),steel,6);
    for(let j=0;j<=3;j++){
      C(...clock(j),5,j&&m?gold:dim,bg,1.5);
      L(...at(353,136,27,Math.PI+j*Math.PI/3),...clock(j),dim,2);
    }
    L(353,136,...clock(seconds),arm,3);C(353,136,5,arm);
    W(353,160,seconds?seconds+" s":"1–3 s",m?ink:dim,16);
    W(127,142,pair?"A · 1 mF":"1 mF",dim,16);
    const current=m===1?10-v:m===2?pair?(b-v)/r:-v/2:0;
    W(127,120,(current>0?"+":"")+f(current)+" mA",m===2?blue:gold,16);
    u.btn("sec","經過一秒",m?()=>state(step(v),m,Math.max(h,step(v))):null);
    u.drag("wind","計時輪，從左起算",...clock(0),m?(a,b)=>{
      const d=[0,1,2,3].map(j=>{const [x,y]=clock(j);return Math.hypot(x-a,y-b);});
      const n=d.indexOf(Math.min(...d)),q=after(n);
      return n?state(q,m,Math.max(h,q),n):state(v,m,h);
    }:null,seconds+" s");
    if(pair)return [m===0&&h>=8&&v>=5.1&&v<=5.4&&Math.abs(b-4)<=.2,
      "A "+f(v,3)+" V · B "+f(b,3)+" V · ΣQ "+f(v+b,3)+" mC · Iₐ "+f(current,3)+" mA · Uₚ "+f(h)+" V",
      h<8?"A 還留著上次的電。左端充電時，B 是否也增加？":v+b<8.9?"兩顆的總電量還不夠。先估計目標電壓相加應有多少。":
      v+b>9.6?"兩顆總電量超出目標。只把 A、B 相連能減少總電量嗎？試著回到更早的充電時刻。":
      v<5.1||b>4.2?"B 分到太多。可以退回移交前，縮短時間或增大移交電阻。":
      v>5.4||b<3.8?"移交時比較 A 少掉的電壓和 B 增加的電壓。改電阻主要影響速度還是總電量？":"斷開接點，保留此刻兩顆電容的電荷。"];
    return [m===0&&h>=8&&v>=5.1&&v<=5.4,"V = "+f(v)+" V   ·   Vₘₐₓ = "+f(h)+" V   ·   I = "+f(current)+" mA",h<8?"先接左側電源，觀察每秒增加的量。":v>5.4?"換到右側的放電路徑。":"檢查保留電壓，必要時重新充電。"];
  });

lab("wheatstone","電橋的匿名電阻匣",
  "沿用剛接上的匣。移動最左側滑針，改用 21 格均勻電阻線作為左臂，或轉回原來的可調臂。找出零點，給右下電阻貼標，按檢流計驗證。",
  "零點時左右兩邊下臂和上臂的阻值比相同。均勻線的電阻和長度成正比，量出滑針兩側的格數比，就能與原橋的電阻比互相驗證。",
  [2,0,0,0,0],[["jockey",28,108],["tag",394,201],["check"]],([r,pack,pred,tag,checked,length=0],u)=>{
    // A high-impedance bridge detector measures V(left) - V(right).
    // The two opaque cassettes have the same standard arm and different
    // resistors underneath. A prediction is recorded before closing the circuit.
    const first=!u.phase,preview=u.phase===1,connected=first||!!pack;
    const top=first?4:8,x=pack===1?6:4;
    const upper=length?21-length:6,lower=length||r;
    const delta=q=>6*q/(6+q)-6*x/(top+x);
    const d=6*lower/(upper+lower)-6*x/(top+x),nullAt=top*lower===upper*x,old=u.prior[0]?.[0],forecast=pack&&8*pred===4*old;
    const volts=z=>(z>1e-9?"+":"")+f(z,3)+" V";
    const v=connected?volts(d):"—",name=first?"I":pack===1?"II A":pack===2?"II B":"II";
    const tint=!connected?dim:nullAt?mint:Math.abs(d)>.6?red:gold;
    if(u.final){
      // A uniform 21 Ω slide wire can replace BOTH left arms. Its
      // jockey samples the divider potential without loading the wire.
      const y=180-8*(length||11),t=length?gold:dim;
      const rail=length?28:14;
      L(rail,12,rail,180,t,4);
      for(let j=0;j<=21;j++)L(rail-9,180-j*8,j%3?rail+4:rail+10,180-j*8,t,j%3?1:2);
      if(length){
        P([[28,12],[170,20],[311,92],[170,164],[28,180]],dim,3);
        P([[28,y],[51,y],[51,92],[138,92]],gold,3);
      }
      R(rail-12,y-7,24,14,steel,gold,3);
      u.drag("jockey","比例線滑針",rail,y,(_,b)=>[r,pack,pred,tag,0,rnd((180-b)/8,1,20)],length?lower+" : "+upper:"—");
    }
    if(!length)P([[170,20],[29,92],[170,164],[311,92]],dim,3,"none",true);
    for(const [a,b,value,c] of [[99,56,upper,ink],[241,56,top,blue],[99,128,lower,gold],[241,128,checked&&nullAt&&tag===x?x:"?",violet]])part(a,b,value+" Ω",c,76);
    W(109,length?32:19,"+6 V",red);W(113,length?154:164,"0 V",blue);
    L(length?51:29,92,311,92,steel,3);
    for(const p of [[170,20],[length?51:29,92],[170,164],[311,92]])socket(...p,dim,5);
    if(!connected){
      L(180,25,202,36,bg,10);L(180,25,203,20,blue,3);
      for(const p of [[180,25],[202,36]])C(...p,3,blue);
    }
    R(138,60,64,55,bg,steel,9);
    P(path(30,q=>at(170,98,27,-Math.PI/2+1.05*(q*2-1))),dim,1.5);
    for(let j=-4;j<=4;j++){
      const a=-Math.PI/2+1.05*j/4;
      L(...at(170,98,j?23:20,a),...at(170,98,29,a),j?dim:ink,j?1:2);
    }
    if(connected)L(170,98,...at(170,98,25,-Math.PI/2+1.05*clamp(d/2,-1,1)),tint,3);
    C(170,98,3,tint);W(149,103,"−",dim,13);W(191,103,"+",dim,13);
    R(331,12,141,150,bg,steel,10);
    W(401,30,"ΔV",dim,14);W(401,53,v,tint,19);L(344,72,459,72,steel,1);
    W(401,90,"I    4 × "+(first?nullAt?r:"—":old)+(u.final?" / 6":""),ink,16);
    W(401,117,"II   8 × "+(first?"—":lower)+(u.final?" / "+upper:""),blue,u.final?14:16);
    W(401,143,pack?"ΔV₀ "+volts(delta(pred)):first?"Ω × Ω":"—",pack?gold:dim,14);

    // Moving the original rheostat reconnects the original 6 Ω upper arm.
    R(23,187,243,28,bg,steel,6);L(30,201,246,201,steel,5);
    for(let j=0;j<=18;j++){
      const a=30+12*j;
      L(a,201-(j%2?4:8),a,201+(j%2?4:8),dim,1.5);
      if(j%6===0)W(a,228,1+j/2,dim,14);
    }
    u.drag("trim","左下臂",30+24*(r-1),201,a=>{
      const q=1+rnd((a-30)/12,0,18)/2;
      return preview&&q!==r?[q,0,0,0,0]:[q,pack,pred,tag,!length&&q===r?checked:0];
    },r+" Ω");
    if(preview){
      R(282,187,177,31,steel,bg,8);
      L(306,201,430,201,bg,8);
      for(const a of [306,368,430])socket(a,201,blue,6);
      W(306,173,"A",blue);W(430,173,"B",blue);
      u.drag("lock","接入 A 或 B 匣",pack===1?306:pack===2?430:368,201,a=>{
        const pick=a<337?1:a>399?2:0;
        return [r,pick,pick?r:0,0,0];
      },pack===1?"A":pack===2?"B":"—");
    }else if(u.final){
      R(277,187,194,28,bg,violet,7);
      for(let j=0;j<=10;j++){
        const a=286+18*j;
        L(a,195,a,207,j?violet:dim,1.5);
        if(!(j%2))W(a,228,j||"?",j?violet:dim,13);
      }
      W(280,164,"X = "+(tag||"?")+" Ω",violet,15);
      u.drag("tag","阻值標籤",286+18*tag,201,a=>[r,pack,pred,rnd((a-286)/18,0,10),0,...(length?[length]:[])],tag?tag+" Ω":"—");
      C(170,134,14,bg,checked&&tag===x&&nullAt?mint:steel);
      u.tap("check","檢流計驗標",170,134,()=>[r,pack,pred,tag,1,...(length?[length]:[])]);
    }else{
      W(370,195,"Rₓ = ?",violet,20);
      W(370,220,"ΔV = Vₗ − Vᵣ",dim,16);
    }
    const trial="   ·   "+name+"   ΔV = "+v;
    const won=!!checked&&nullAt&&upper*tag===top*lower;
    const status=preview&&pack&&!forecast?"預調與原橋比例不符":checked&&!nullAt?"指針還未歸零":checked&&tag!==x?"標值與平衡不符":"";
    const readout=(length?"R↓ / R↑ = "+lower+" / "+upper:"R = "+r+" Ω")+trial+(u.final?"   ·   X = "+(tag||"?")+" Ω   ·   預調 "+pred+" Ω  "+volts(delta(pred)):"")+(status?"   ·   "+status:"");
    return [won,readout,!nullAt?d>0?"左中點電位較高，試減少左下臂分到的電壓。":"左中點電位較低，試增加左下臂分到的電壓。":
      "沿右側第二列，將右上阻值乘左下與左上的阻值比。改用滑針後，左上也會跟著改變。"];
  });

// One trajectory for the diagram, the solid and the verdict. Each stage
// takes one time unit. Stop on the first contact, not the next frame.
// The last half unit is a straight, field-free flight, hidden until a guess.
function electronFlight(a,b,open,j) {
  const slope=-2*(a+b), exit=120-3*a-b;
  function point(t){
    const u=t-1;
    return [28+152*t,t<=1?120-a*t*t:t<=2?120-a-2*a*u-b*u*u:exit+slope*(t-2)];
  }
  function stop(time,event){
    const at=point(time);
    return {time,event,at,slope,point,hit:event==="screen"&&Math.abs(at[1]-j*60)<=6};
  }
  // The first set of allowed voltages never reaches its plates.
  if(Math.abs(120-a-90)>5)return stop(1,"first");
  // For y = 120−a−2au−bu² solve b u² + 2a u + a + y − 120 = 0.
  // Rationalize the earlier root to avoid cancellation when b is small.
  let time=Infinity;
  for(const y of [10,230]){
    const d=120-a-y,det=a*a+b*d;
    if(det<0)continue;
    for(const root of [a+Math.sqrt(det),a-Math.sqrt(det)]){
      const u=d/root;
      if(u>0&&u<=1)time=Math.min(time,u);
    }
  }
  if(time<=1)return stop(1+time,"plate");
  if(!open&&Math.abs(exit-120)>5)return stop(2,"second");
  if(!j)return stop(2,"predict");
  const y=exit+.5*slope;
  if(y<27||y>213){
    const edge=y<27?7:233;
    return stop(2+Math.min(.5,(edge-exit)/slope),"outside");
  }
  return stop(2.5,"screen");
}
lab("e-deflection","兩段偏轉的電子束",
  "放回第二道狹縫，固定第一段，調第二段讓束流通過。近孔和遠幕離出口各為一段板長的 ¼、¾。沿出射切線移動兩個接收窗，再按左側電子槍。各窗上下容許 6 格，向下為正。",
  "兩段電場作用時間相同。相反等強的偏轉只能消去垂直速度，不能消去位移。回到原高度時，電子仍有向下的速度，離開電場後就沿切線直行。出射後沒有電場，垂直位移便和飛行距離成正比。比較兩個窗相對於出口的高度差。",
  [0,0,0,0],[["gate"],["b",256,210],["near",370,150],["far",446,210],["fire"]],([a,b,open,j,p,q],u)=>{
    const targets=u.final&&q!=null;
    if(u.final&&!targets)u.archive?.("第一段偏轉保持原樣。放回第二道狹縫，調第二段讓電子束通過，再點右側偵測點預測離場後的落點。","兩段電場作用時間相同。相反等強的偏轉只能消去垂直速度，不能消去位移。回到原高度時，電子仍有向下的速度，離開電場後就沿切線直行。",null);
    const {time,event,at,slope,point,hit}=electronFlight(a,b,open,targets?0:j);
    const change=(B,O)=>[a,B,O,0,...(targets?[p,q]:[])];
    L(28,120,408,120,steel,1,true);
    for(const [x,g] of [[180,90],[332,120]]){
      if(x===332&&open)L(x,16,x,224,dim,1,true);
      else{R(x-3,16,6,g-24);R(x-3,g+8,6,216-g);}
    }
    R(6,103,22,34,steel,dim);L(10,119,23,119,red,4);L(28,114,28,126,bg,4);
    for(const [x,s,lo,hi] of [[104,a,15,175],[256,b,10,230]]){
      for(const [h,v] of [[lo,s],[hi,-s]]){
        const c=!v?dim:v>0?red:blue;
        R(x-76,h===lo?h-5:h,152,5,c,"none",1);
        if(v)for(const d of [-1,1])W(x+43*d,h+(h===lo?12:-12),v>0?"+":"−",c,13);
      }
      L(x,20,x,x===104?80:220,steel,1,true);
    }
    if(!u.final)u.drag("a","第一段偏轉",104,60-a,(x,h)=>[10*rnd((60-h)/10,-2,4),b,open,0],"Δ₁ "+a);
    u.drag("b","第二段偏轉",256,120-b,(x,h)=>change(10*rnd((120-h)/10,-10,10),open),"Δ₂ "+b);
    u.tap("gate",open?"放回第二道狹縫":"移開第二道狹縫",332,25,()=>change(b,1-open));
    if(targets){
      const passed=!open&&event==="predict",live=passed&&j===1;
      const ny=point(2.25)[1],fy=point(2.75)[1],through=Math.abs(ny-p)<=6;
      const end=live?(through?2.75:2.25):time;
      for(const [x,y,near] of [[370,p,true],[446,q,false]]){
        const visible=live&&(near||through),center=near?ny:fy;
        const c=visible?Math.abs(y-center)<=6?mint:red:gold;
        L(x,32,x,y-7,steel,5);L(x,y+7,x,224,steel,5);
        ticks(x+12,35,x+12,215,18,3);
        R(x-7,y-7,14,14,"none",c,2);
        W(x+18,12,near?"¼":"¾",dim,16);
        u.drag(near?"near":"far",near?"近端狹縫":"遠端螢光窗",x,y,(_,v)=>{
          const z=5*rnd(v/5,7,43);
          return [a,b,open,0,near?z:p,near?q:z];
        },"y "+y);
      }
      L(332,120,453,120,dim,1,true);
      P(path(64,r=>point(end*r)),mint,3);
      C(...point(u.t*end),5,mint);
      if(live)C(...point(end),5,through&&Math.abs(fy-q)<=6?mint:red);
      else if(passed)A(...at,...point(2.13),violet,3.2);
      else C(...at,6,bg,gold,2);
      u.tap("fire","送出電子",19,120,passed?()=>[a,b,open,1,p,q]:null);
      const label=live?(!through?"近孔擋住":Math.abs(fy-q)<=6?"遠幕命中":"遠幕偏離"):passed?"可以發射":open?"第二道狹縫已移開":"束流未通過";
      return [live&&through&&Math.abs(fy-q)<=6,
        "Δ₁ "+a+" · Δ₂ "+b+" · y₁ "+p+" · y₂ "+q+" · "+label+
        (live?" · y "+f(point(end)[1]):""),
        !passed?open?"先恢復第二道狹縫。":"第二段起點的軌跡已經傾斜，注意出射方向。":
        !live?"出口回到原高度，速度也水平嗎？紫箭頭是出射速度方向。":
        !through?"先看近孔。若電子撞在孔下方，代表你低估還是高估了垂直速度？":
        "近孔到出口距離只有遠幕的三分之一。離開電場後還有加速度嗎？"];
    }
    R(400,27,16,186,steel,dim);
    ticks(395,30,395,210,18,3);
    L(408,27,408,213,dim,2);
    for(let k=1;k<=3;k++){
      C(408,k*60,9,"none",k===j?gold:dim,2);
      W(426,k*60,k,k===j?gold:ink,14);
      const label=["","預測上方","預測中央","預測下方"][k],old=()=>[a,b,open,k];
      if(u.final)u.tap("spot"+k,label,448,k*60,old);
      else{
        u.tap("pick"+k,label,448,k*60,()=>[a,b,open,k,-1]);
        u.legacy("spot"+k,label,old,"tap");
      }
    }
    P(path(56,r=>point(r*time)),mint,3);
    C(...point(u.t*time),5,mint);
    if(event==="predict"){
      // A short tangent shows the outgoing velocity without exposing the hit.
      const q=Math.min(.21,(at[1]-5)/Math.max(1,-slope));
      A(...at,...point(2+q),violet,3.2);
    }
    if(event==="plate"||event==="first"||event==="second"){
      C(...at,8,bg,gold,2);
      for(const d of [-1,1])L(at[0]-3,at[1]-3*d,at[0]+3,at[1]+3*d,gold,2);
    }else if(event==="outside")A(...point(time-.12),...at,gold,3);
    else if(event==="screen")C(...at,5,mint,ink,1);
    const impact=event==="plate"?"撞上第二段正極板":event==="first"?"第一道狹縫擋住電子":
      event==="second"?"第二道狹縫擋住電子":event==="outside"?"飛出螢光幕範圍":
      slope===0?"水平出射":slope<0?"斜向上出射":"斜向下出射";
    const result=event==="screen"?hit?" ✓":at[1]<j*60?" · 落點比預測高":" · 落點比預測低":"";
    return [!open&&hit,"Δ₁ = "+a+"   ·   Δ₂ = "+b+"   ·   "+impact+result,
      open?"先恢復第二道狹縫。":event==="first"?"先讓第一段軌跡穿過上方小孔。":
      event==="plate"?"電子會被正極板吸引。把第二段改為向下偏轉，再看軌跡。":
      event==="second"?"第二段起點的軌跡已經傾斜，注意出射方向。":"看第二個孔旁的軌跡斜率，延伸到右邊，再點選偵測點。"];
  });
kit.studio.labs.get("e-deflection").flight=electronFlight;

lab("circuit-sandbox","一盞燈熄了，另一盞還剩多少電流？",
  "保持剛才仍亮的燈。拆掉短路銅線與斷絲燈，各補一盞燈。從兩個金色燈座分別拖到下排四種燈，每種有兩盞。三燈都要亮，合計 6 W。試著讓同樣的總電流有不同的分法。",
  "三條支路都承受 6 V。先從所需總電流扣掉舊燈的電流，再把餘額分給兩盞新燈。兩個阻值相加不會得到並聯的等效電阻。",
  [0,7,0,-1,0,0],[["replace",97,204],["repair",303,204]],([route,m,both,j,installed,miss,second],u)=>{
    const dual=second!=null,stock=[12,16,24,48];
    if(u.final&&!dual)u.archive?.("剛才切離的燈已斷絲。從燈旁的電流柱和電流表判斷還差多少功率。將金色燈座的選燈接頭拖到下排對應的阻值，讓兩燈同時亮，合計消耗 6 W。換燈時該支路會自動斷開。","並聯的兩燈各承受 6 V。從 1 A 扣掉仍亮著的支路電流，才是新燈所需的電流。切離不同的燈，合適的備燈阻值也會不同。",null);
    // Bits 1 and 4 are the lamps. Bit 2 is the failed low-resistance branch.
    // The continuity tester isolates one path without changing any switch.
    const X=[156,278,400],spares=[6,8,12,18,7,9,10,11,13,14,15,16,17],Rnew=spares[j];
    const empty=m===1?2:0,mask=(installed?5:m)|(dual&&second>=0?2:0);
    const short=!dual&&!!(mask&2),live=!short&&u.phase>0;
    const bulbR=i=>i===1?stock[second]:installed&&empty===i?dual?stock[j]:Rnew:i?24:12;
    const current=i=>live&&(mask&(1<<i))?6/bulbR(i):0;
    const amps=current(0)+current(2)+(dual?current(1):0),left=m===1?.5:.25;
    L(56,30,400,30,dim,3);L(56,176,400,176,dim,3);
    if(route>0&&!u.phase){
      const x=X[route-1];P([[56,30],[x,30],[x,176],[56,176]],route===2?mint:gold,4);
    }
    L(56,30,56,54);L(56,84,56,176);
    L(56,84,live?56:33,54,live?mint:red,4);
    for(const y of [54,84])C(56,y,4,gold);
    L(56,119,56,135,bg,10);
    L(40,119,72,119,red,3);L(47,135,65,135,blue,5);
    W(31,115,"+",red,16);W(31,139,"−",blue,16);
    W(96,127,"6 V",ink,17);
    R(11,57,13,24,steel);C(17.5,69,5,live?mint:red);
    X.forEach((x,i)=>{
      const on=mask&(1<<i);
      L(x,30,x,50);L(x,89,x,176);L(x,50,on?x:x+26,89,on?mint:gold,4);
      for(const y of [30,176])socket(x,y,dim,5);
      for(const y of [50,89])C(x,y,4,gold);
      W(x-31,68,"S"+(i+1),ink,15);
      if(dual)W(x,13,on?bulbR(i)+" Ω":"—",on?ink:gold,15);
      if(i===1&&!dual){
        L(x,112,x,151,steel,9);L(x,112,x,151,ink,3);
        if(route===2)W(320,131,"≈0 Ω",violet,14);
      }else{
        const out=u.final&&!on;
        L(x,113,x,151,bg,8);
        if(out)C(x,132,18,bg,dim);
        else bulb(x,132,!!current(i),gold);
        if(u.final&&(empty===i||i===1))C(x,132,21,"none",gold,3);
        for(const y of [111,153])L(x-9,y,x+9,y,dim,3);
        // Equal scale, 1 A full deflection. The dots indicate conventional
        // current, the height encodes the current even on a still frame.
        if(u.phase){
          const h=72*current(i);
          L(x-31,94,x-31,166,steel,5);
          for(let q=0;q<=4;q++)L(x-41,94+18*q,x-36,94+18*q,dim,1.5);
          if(h){
            L(x-31,166-h,x-31,166,mint,5);
            C(x-31,166-h*(1-u.t),3.2,ink);
          }
        }
        const known=!u.phase&&route===i+1;
        if(!dual)W(x+47,132,installed&&empty===i?Rnew+" Ω":known?(i?"24 Ω":"12 Ω"):i?"B":"A",known?mint:ink,16);
      }
      if(u.phase===1)u.tap("sw"+i,"S"+(i+1),x,70,()=>{
        const next=m^(1<<i);
        return [route,next,next&2?0:next===5?1:both,j,0,0];
      });
    });
    if(!u.phase){
      C(56,176,14,"none",gold);W(29,176,"−",gold);
      u.trace("check","沿一條支路查短路",56,30,points=>{
        const fail=[-1,m,0,j,0,0],index=X.findIndex(x=>u.trail(points,x,115,22));
        if(index<0||Math.hypot(points.at(-1)[0]-56,points.at(-1)[1]-176)>26)return fail;
        const x=X[index];
        for(let k=1;k<points.length;k++){
          const [a,b]=points[k-1],dx=points[k][0]-a,dy=points[k][1]-b;
          const n=Math.ceil(Math.hypot(dx,dy)/6);
          for(let h=1;h<=n;h++){
            const px=a+dx*h/n,py=b+dy*h/n;
            if(px<32||px>x+24||py<6||py>200||Math.min(Math.abs(px-x),Math.abs(py-30),Math.abs(py-176))>24)return fail;
          }
        }
        return [index+1,m,0,j,0,0];
      });
      const read=route>0?"S"+route+" · "+(route===2?"R ≈ 0 Ω":route===1?"R = 12 Ω":"R = 24 Ω"):
        route<0?"路徑偏離導線":"保護器已斷電";
      W(240,212,read,route===2?mint:gold);
      return [false,read,""];
    }
    if(!u.final){
      const read=short?"保護器已斷電":"I = "+amps+" A";
      W(127,213,read,short?red:mint);
      W(355,213,both?"A + B   0.75 A":"A + B   —",violet);
      return [false,read+(both?" · A + B  0.75 A":""),""];
    }
    // Only the previous single-holder rack had a continuous 6–18 Ω row.
    const x=r=>74+30*(r-6),socketX=X[empty];
    const change=(a,b)=>{
      if(Math.abs(b-200)<=32){
        if(a>=15&&a<55)return [route,m,both,-1,0,0];
        if(a>=59&&a<=449){
          const ohms=6+rnd((a-74)/30,0,12);
          return [route,m,both,spares.indexOf(ohms),1,0];
        }
      }
      return [route,m,both,j,installed,1];
    };
    if(dual)u.legacy("stock","備燈選擇接頭",change);
    else u.drag("stock","備燈選擇接頭",installed?x(Rnew):socketX,installed?200:132,change,installed?Rnew+" Ω":"—");
    spares.slice(0,4).forEach((v,i)=>{
      const inUse=installed&&i===j,target=inUse?[59+112*i,210]:[socketX,132];
      u.legacy("spare"+i,(inUse?"取下燈泡":"備燈")+" "+v+" Ω",(a,b)=>{
        if(Math.hypot(a-target[0],b-target[1])>35)return [route,m,both,j,installed,1];
        return [route,m,both,inUse?-1:i,inUse?0:1,0];
      });
    });

    if(dual){
      R(12,184,451,52,bg,steel,7);
      socket(35,204,dim,7);W(35,223,"×",dim,15);
      for(let i=0;i<4;i++){
        const p=97+103*i,taken=Number(j===i)+Number(second===i);
        for(let k=0;k<2;k++){
          const x=p+23*k-11.5;
          C(x,199,8,taken>k?bg:steel,dim);R(x-5,207,10,4,gold);
        }
        W(p,224,stock[i]+" Ω",ink,15);
      }
      for(const [i,key,z]of [[empty,"replace",j],[1,"repair",second]]){
        u.drag(key,"S"+(i+1)+" · Ω",X[i],132,(x,y)=>{
          const t=x<58?-1:rnd((x-97)/103,0,3),ok=y>=176;
          const tag=key==="replace"&&ok?t:j;
          return [route,m,both,tag,+(tag>=0),+!ok,key==="repair"&&ok?t:second];
        },z<0?"—":stock[z]+" Ω");
      }
      const total=amps*6;
      return [installed&&second>=0&&Math.abs(total-6)<1e-9,
        "S1 / S2 / S3   "+[0,1,2].map(q=>f(current(q),3)).join(" / ")+" A · I "+f(amps,3)+" A · P "+f(total,3)+" W · 12 / 16 / 24 / 48 Ω",
        miss?"對準下排燈架":second<0||!installed?"用 6 W 除以 6 V，扣掉原燈的電流。下排每一組有兩盞相同的燈。":
        total>6?"新支路取的電流太多。改用阻值較大的燈泡，再看哪一根電流柱變短。":
        "比較還差多少電流。兩盞相同的燈和兩盞不同的燈，能補出相同的差額嗎？"];
    }
    R(12,184,451,52,bg,steel,7);
    socket(36,200,dim,7);W(36,226,"Ω",dim,15);
    for(let r=6;r<=18;r++){
      const inUse=installed&&r===Rnew;
      if(!inUse){
        C(x(r),198,7,steel,dim);R(x(r)-5,205,10,5,gold);
      }
      W(x(r),226,r,inUse?gold:ink,15);
    }
    if(installed)P([[socketX,155],[socketX,181],[x(Rnew),181],[x(Rnew),200]],gold,2);
    const chosen=installed?" · "+Rnew+" Ω":"";
    return [installed&&Math.abs(amps-1)<1e-6,(empty?"A   ":"B   ")+left+" A"+chosen+" · I = "+f(amps,3)+" A"+(miss?" · "+"對準下排燈架":""),
      !installed?"先把目標總功率除以 6 V，再扣掉仍亮著的支路電流。將 6 V 除以差值，會得到什麼？":
      amps>1?"新燈取的電流太大。把接頭移到阻值較大的備燈，或移到最左側空位取下燈泡。":"總電流不足。若新燈兩端仍是 6 V，哪一種阻值能讓它多取些電流？"];
  });

lab("kirchhoff","兩個節點的電流帳",
  "保留上次累積的電荷。點上兩路換向，從左下描出第三路電流。前兩格各半秒，先把兩端的餘額清零。最後一格持續一秒，讓兩端都不再累積。",
  "上次左端多了 3 C，右端少了 3 C。先把多餘電荷送回去，再維持兩端收支相等。前半秒和後半秒可以互補，只要電流乘時間的總和相同。",
  [-1,-1,0],[["b"],["pulse",156,148,212,172,296,196]],([a,b,c,first,second],u)=>{
    const total=5*a+3*b+c,left=6-total;
    if(u.final&&(first!=null||c===1)){
      const [s,t,l]=u.prior[0]??[1,-1,1],charge=6-5*s-3*t-l;
      const levels=[first??c,second??c,c],steady=5*a+3*b;
      const after=charge+6-steady-(levels[0]+levels[1])/2;
      const change=6-steady-c,states=[charge,after,after+change];
      const signed=v=>(v>0?"+":"")+f(v);
      for(const [x,d] of [[102,1],[378,-1]]){
        const h=x-58*d;
        L(x,43,x,172,ink,3);
        A(x-77*d,43,x-7*d,43,mint,3);A(x-7*d,91,x-77*d,91,gold,3);
        W(h,22,(d>0?9:1)+" A",mint,15);W(h,69,(d>0?3:7)+" A",gold,15);
        for(const y of [43,91,172])socket(x,y,ink,5);
        const X=x-52*d;
        W(X,124,signed(d*charge)+" C",violet,15);
        W(X,151,signed(d*after)+" C",after?gold:mint,16);
        W(X,204,signed(d*(after+change))+" C",after+change?gold:mint,16);
        A(X,166,X,188,change?gold:mint,2);
      }
      const keep=(s,t)=>first==null?[s,t,c]:[s,t,c,first,second];
      for(const [y,i,key] of [[43,5*a,"a"],[91,3*b,"b"]]){
        L(102,y,378,y,steel,3);
        A(240-10*i,y,240+10*i,y,i>0?mint:gold,4);
        W(240,y-22,Math.abs(i)+" A",ink,15);
        u.tap(key,i*i===25?"反轉 5 A":"反轉 3 A",324,y,()=>key==="a"?keep(-a,b):keep(a,-b));
      }
      if(first==null)u.legacy("flow","微調雙向支路電流",x=>[a,b,rnd((x-240)/8,-12,12)/4]);
      const edges=[128,184,240,352],samples=[156,212,296],Y=i=>172-12*i;
      R(118,121,246,103,bg,steel,7);
      for(let i=-3;i<=3;i++)L(126,Y(i),354,Y(i),i?steel:ink,1.3,true);
      for(let j=0;j<3;j++){
        const x=edges[j],w=edges[j+1]-x,v=levels[j],col=v>=0?mint:gold;
        L(x,127,x,218,j===2?ink:dim,1.3);
        if(v)R(x,Math.min(172,Y(v)),w,Math.abs(v)*12,v>0?"#18443f":"#443a27","none",0);
        L(x,Y(v),x+w,Y(v),col,2.5);C(samples[j],Y(v),4,col);
        W(samples[j],112,signed(v)+" A",col,14);
      }
      edges.forEach((x,j)=>W(x,231,j===3?"2 s":j/2,dim,13));
      u.trace("pulse","第三路電流 · 向上為正",102,172,path=>{
        const next=levels.slice();
        for(let j=1;j<path.length;j++){
          const [x,y]=path[j-1],[u,v]=path[j];
          samples.forEach((s,k)=>{
            // A dot is a four-unit-wide contact on either side of its
            // centre. A stroke ending on the dot still reaches that bin.
            // Between contacts, sample the actual interpolated crossing.
            const in0=Math.abs(x-s)<=4,in1=Math.abs(u-s)<=4;
            if(!in0&&!in1&&(x===u||(s-x)*(s-u)>0))return;
            const z=in1?v:in0?y:y+(v-y)*(s-x)/(u-x);
            next[k]=rnd((172-z)/6,-6,6)/2;
          });
        }
        return [a,b,next[2],next[0],next[1]];
      });
      return [after===0&&change===0,"I₃ "+levels.map(signed).join(" / ")+" A · Q₁ "+states.map(signed).join(" → ")+" C · ΔQ₂ "+signed(-change)+" C",
        change?"上方是由左到右的電流。最後一秒要維持收支相等，先找出第三路應該往哪邊流。":
        "收支平衡只能讓電荷不再改變。上一次的餘額還在，前兩格一共要多送回多少電荷？"];
    }
    for(const [x,t,d] of [[102,9,left],[378,1,-left]]){
      const y=x===102?3:7,sg=x===102?1:-1;
      A(x-76*sg,55,x-8*sg,55,mint,3);W(x-40*sg,33,t+" A");
      A(x-8*sg,169,x-76*sg,169,gold,3);W(x-40*sg,146,y+" A");
      L(x,55,x,169,ink,4);C(x,112,9,d?gold:mint);
      for(const y of [55,169])socket(x,y,ink,5);
      const a=x-68*sg;
      L(a,83,a,141,steel,10);
      L(a-8,112,a+8,112,dim,2);
      if(d)L(a,112,a,112-28*d/17,d>0?gold:blue,6);
      W(x,213,"ΔQ = "+(d>0?"+":"")+d+" C",d?gold:mint);
    }
    for(const [y,i] of [[55,5*a],[112,3*b],[169,c]]){
      L(102,y,378,y,steel,4);C(102,y,3,ink);C(378,y,3,ink);
      if(i){
        const c=i>0?mint:gold;
        A(240-10*i,y,240+10*i,y,c,4);
        // One charge marker per ampere, with the fractional part shown
        // by area. The branch control still crosses a real zero.
        const m=Math.abs(i);
        for(let n=0;n<m;n++){
          const x=118+244*((u.t+n/m)%1);
          C(i>0?x:480-x,y,3.8*Math.sqrt(Math.min(1,m-n)),c,bg,1);
        }
      }
      W(239,y-29,Math.abs(i)+" A",i?ink:dim,17);
    }
    u.tap("a","反轉 5 A",324,55,()=>[-a,b,c]);
    u.tap("b","反轉 3 A",324,112,()=>[a,-b,c]);
    for(let j=-12;j<=12;j++)L(240+8*j,169-(j%4?4:8),240+8*j,169+(j%4?4:8),dim,1.5);
    u.drag("flow","微調雙向支路電流",240+8*c*4,169,x=>[a,b,rnd((x-240)/8,-12,12)/4]);
    return [!left,"I → = "+total+" A    ·    ΔQ₁ = "+left+" C    ΔQ₂ = "+(-left)+" C",
      "兩個節點相隔三條支路。先算左邊每秒能撥給右邊多少電荷，再看哪些箭頭會抵銷。"];
  });

lab("meter-loading","兩表讀數相同，就量準了嗎？",
  "在左圖試配電源。橫向改內阻，縱向估開路電壓，與兩表各自推算的電壓相差皆不超過 0.2 V。紅表筆插入右下量程孔，讀值要過半、不超量程，且比開路電壓低不到 5%。",
  "兩表並接時量的是同一端電壓。單接時，A 取 2 mA，B 取約 0.667 mA，反推電源內阻 1.5 kΩ、開路電壓 9 V。每伏量程的內阻乘上量程就是表內阻。同樣量程下，內阻越大，電表分走的電流越小。",
  [3,0,7,4,0,0,304,120,0,0,0,0],[["source",99,90],["tip",344,153]],(state,u)=>{
    const [m,mask,guess,j,test]=state;
    // Internal resistance in kΩ. A meter is a load, even on a voltage range.
    const emf=9,rs=1.5,volts=r=>emf*r/(rs+r),fmt=v=>f(v)+" V";
    const A0=volts(3),B0=volts(12),saved="A 3 kΩ "+(mask&1?fmt(A0):"—")+" · B 12 kΩ "+(mask&2?fmt(B0):"—");
    const meter=(x,y,r,ratio,label)=>{
      C(x,y,r,bg,steel,4);
      const p=(n,z)=>at(x,y+r*.2,z*r,deg(-144+n*108));
      for(let n=0;n<=10;n++)L(...p(n/10,n%5?.9:.8),...p(n/10,1),n%5?dim:ink,1.6);
      if(ratio!=null)L(x,y+.2*r,...p(Math.min(1,ratio),.92),ratio>1?red:mint,3);
      C(x,y+.2*r,4,gold);W(x,y+.58*r,label,ratio>1?red:ink,15);
    };
    if(!u.final&&state.length>5){
      // A red lead, not an extra resistance: an ideal DC magnetic sensor
      // reads signed ampere-turns. A split jack closes both branches only
      // while the plug physically bridges the contacts.
      const [,,,,,n,x,y,na,nb,error,used]=state;
      const cx=152,cy=120,J=[[1,43],[3,120],[2,197]];
      const v=m?volts(m===1?3:m===2?12:2.4):0;
      const ia=m&1?v/3:0,ib=m&2?v/12:0,signal=n*(ia+ib);
      const turns=m?n:n+Math.atan2(y-cy,x-cx)/tau;
      const signed=t=>(t>0?"+":"")+f(t);
      const signalA=na*A0/3,signalB=nb*B0/12;
      if(!used)for(const [a,label]of [[1,"只接 A"],[3,"兩表並接"],[2,"只接 B"]])
        u.legacy("meter"+a,label,()=>[a,a===3?0:a,guess,j,0],"tap");
      const fail=why=>[m,mask,guess,j,0,n,x,y,na,nb,why,1];
      function land(w,a,b){
        const hole=J.find(([,h])=>Math.hypot(a-304,b-h)<=32);
        // A loose end rests in the outer groove instead of covering a
        // meter or one of the two winding knobs. Keep its angular bearing.
        const theta=Math.atan2(b-cy,a-cx),mode=hole?.[0]||0;
        const px=mode?304:cx+Math.round(81*Math.cos(theta));
        const py=mode?hole[1]:cy+Math.round(81*Math.sin(theta));
        if(Math.abs(mode?w:w+Math.atan2(py-cy,px-cx)/tau)>12)return fail(2);
        return [mode,mode===3?mask:mask|mode,guess,j,0,w,px,py,
          mode===1?w:na,mode===2?w:nb,0,1];
      }
      u.trace("wind","紅插頭繞磁芯，接上單表或並聯孔",x,y,pts=>{
        // Count oriented crossings of the left ray. Endpoints on the
        // ray belong to the same half-plane as atan2(+0, negative).
        // The return lead stays outside the pickup. Reversals cancel,
        // and the user may put down the free end between partial turns.
        if(u.trail(pts,cx,cy,39))return fail(1);
        let w=n;
        for(let i=1;i<pts.length;i++){
          const [x0,y0]=pts[i-1],[x1,y1]=pts[i];
          if((y0<cy)!==(y1<cy)&&x0+(x1-x0)*(cy-y0)/(y1-y0)<cx)
            w+=y1<cy?1:-1;
        }
        const [a,b]=pts.at(-1);
        return land(w,clamp(a,20,460),clamp(b,20,220));
      });
      // The winding arm disengages the plug first. One full turn takes
      // a free end back to its bearing. It can never record a voltage.
      const turn=d=>land(n+d,m?246:x,m?cy:y);
      for(const [d,Y,key,label]of [[1,38,"cw","順繞 1 匝"],[-1,202,"ccw","逆繞 1 匝"]]){
        R(43,Y-16,58,32,bg,steel,9);
        W(84,Y,d>0?"↻":"↺",mint,22);
        u.tap(key,label,59,Y,()=>turn(d));
      }
      // The outgoing and return conductors are separate. Only the red
      // lead wraps the core. Its other end remains fixed at three o'clock.
      P([[26,104],[26,10],[233,10],[233,120]],red,3);
      P([[26,128],[26,237],[456,237],[456,60]],dim,3);
      L(10,104,42,104,red,3);L(17,128,35,128,blue,5);
      W(49,103,"+",red,16);W(49,128,"−",blue,16);
      R(12,34,28,45,bg,gold,4);W(26,56,"r",gold,17);W(26,158,"? V",ink,16);
      for(const [bit,Y,H,d] of [[1,60,43,-1],[2,180,197,1]]){
        const on=m&bit;
        P([[304,H],[335,H],[335,120+d*10],[304,120+d*10]],on?red:dim,2.5);
        L(335,Y,354,Y,on?red:dim,3);L(426,Y,456,Y,dim,3);
        socket(304,H,red,9);socket(304,120+d*10,gold,6);
        C(335,Y,4,on?red:dim);
        W(390,d<0?15:224,bit===1?"A   3 kΩ":"B   12 kΩ",ink,16);
        meter(390,Y,36,on?v/10:null,on?fmt(v):"—");
      }
      W(391,120,"A ∥ B",ink,16);
      C(cx,cy,81,bg,steel,2);
      for(let i=0;i<4;i++)L(...at(cx,cy,69,tau*i/4),...at(cx,cy,84,tau*i/4),dim,2);
      if(!used){
        const arc=t=>at(cx,cy,89,tau*t);
        L(281,134,...arc(.09),mint,2,true);
        for(let i=0;i<8;i++)L(...arc(.09+.018*i),...arc(.099+.018*i),mint,2);
        kit.art.tools.A(...arc(.234),...arc(.276),mint,2);
      }
      C(cx,cy,44,bg,dim,3);
      // Same compressed scale on both sights. Parallel mode senses the
      // sum, and the outer markers remember each isolated measurement.
      const needle=(value,r)=>at(cx,cy,r,Math.atan(value/2)-Math.PI/2);
      for(const value of [-8,-4,-2,-1,0,1,2,4,8])L(...needle(value,31),...needle(value,38),value?dim:ink,2);
      if(mask&1)C(...needle(signalA,41),4,violet);
      if(mask&2)C(...needle(signalB,41),6,"none",mint,2);
      if(m)L(cx,cy,...needle(signal,36),gold,3);
      C(cx,cy,4,gold);
      W(cx,141,"NI "+(m?signed(signal):"—"),ink,15);
      W(cx,25,"N "+(m?"":"≈ ")+signed(turns),gold,16);
      W(132,219,"A "+(mask&1?signed(signalA):"—"),violet,15);
      W(202,219,"B "+(mask&2?signed(signalB):"—"),mint,15);
      const point=t=>at(cx,cy,81-2.75*Math.abs(t),tau*t);
      if(turns)P(path(Math.ceil(Math.abs(turns)*32),u=>point(turns*u)),red,2.1);
      if(m&&n)kit.art.tools.A(...point(.22*Math.sign(n)),...point(.28*Math.sign(n)),gold,3);
      const end=point(turns);
      L(...end,x,y,bg,6);L(...end,x,y,red,3);
      C(x,y,11,red,bg,2);
      const issue=error===1?"避開磁芯，讓線沿外圈繞。":error===2?"線槽最多 12 匝，試著反繞。":
        !m?"把插頭接到 A 或 B 的紅孔。":m!==3&&!n?"電流通過，但導線還沒繞圈。":"";
      // Keep 8 V / 12 kΩ exact. Rounding to 0.667 mA before multiplying
      // by three would make a real null appear to miss by 0.001 mA·turn.
      const current=m===3?"I(A) ≈ "+f(ia,3)+" mA · I(B) ≈ "+f(ib,3)+" mA · ΣI ≈ "+f(ia+ib,3)+" mA":
        m===1?"I(A) "+f(ia)+" mA":m===2?"I(B) 2/3 mA":"I 0 mA";
      const reading=m?(Math.abs(Number(f(signal))-signal)>1e-9?"≈ ":"")+signed(signal):"—";
      return [false,(issue?issue+" ":"")+(m===3?"A ∥ B "+fmt(v)+" · ":"")+saved+
        " · "+current+" · N "+(m?"":"≈ ")+signed(turns)+" · NI "+reading+" mA·匝"+
        (mask?" · N(A) "+(mask&1?signed(na):"—")+" · N(B) "+(mask&2?signed(nb):"—"):""),""];
    }
    if(!u.final){
      u.archive?.();
      const v=volts(m===1?3:m===2?12:2.4);
      P([[48,96],[48,37],[399,37]],dim,3);
      P([[48,115],[48,176],[399,176]],dim,3);
      L(32,96,64,96,red,3);L(39,115,57,115,blue,5);
      W(23,96,"+",red,15);W(23,115,"−",blue,15);
      W(89,106,"? V",ink,16);part(126,37,"r  ? Ω",gold,83);
      for(const [n,x] of [[1,242],[2,399]]){
        const on=m&n;
        L(x,37,x,49);L(x,72,x,176);
        L(x,49,on?x:x+22,72,on?mint:gold,4);
        for(const y of [49,72])socket(x,y,dim,4);
        W(x,17,n===1?"A   3 kΩ":"B   12 kΩ",ink,15);
        meter(x,122,43,on?v/10:null,on?fmt(v):"—");
        C(x+51,122,6,mask&n?mint:steel);
      }
      for(const [n,x,txt] of [[1,85,"只接 A"],[3,240,"兩表並接"],[2,395,"只接 B"]]){
        R(x-66,192,132,36,m===n?steel:bg,m===n?mint:dim,7);
        W(x+16,210,txt,m===n?mint:ink,15);
        u.tap("meter"+n,txt,x-44,210,()=>[n,n===3?mask:mask|n,guess,j,0]);
      }
      return [false,(m===3?"A ∥ B "+fmt(v)+" · ":"")+saved,""];
    }
    const [,,,,,sensitivity,rho=test?1.5:.5]=state;
    const ranges=[5,10,15,20,30,50],range=ranges[j],z=sensitivity??2,r=z*range,v=volts(r),ratio=v/range;
    const A=A0*(1+rho/3),B=B0*(1+rho/12),accurate=(emf-v)/emf<.05;
    const match=sensitivity==null?Math.abs(guess-emf)<=.2:Math.max(Math.abs(guess-A),Math.abs(guess-B))<=.2+1e-9;
    if(sensitivity==null){
      u.legacy("estimate","開路電壓估值",x=>{
        const g=4+rnd((x-38)/10,0,20)/2;return [0,mask,g,j,g===guess?test:0];
      });
      u.legacy("scale","第三支表量程",x=>{
        const next=rnd((x-276)/34,0,5);return [0,mask,guess,next,next===j?test:0];
      });
      u.legacy("probe",test?"移開表筆":"接入第三支表",()=>[0,mask,guess,j,1-test],"tap");
    }
    // Each measured (V,I) implies its own possible source E = V + I r.
    // Show only the explored portion. Agreement requires a common source,
    // not merely two identical pointers when the meters are in parallel.
    const X=r=>33+44*r,Y=v=>189-11*v;
    R(9,12,226,218,bg,steel,8);
    cart(X(0),Y(14),X(4),Y(4));
    for(let i=0;i<=8;i++)L(X(i/2),145,X(i/2),149,dim,1);
    for(const [i,u0,c] of [[A0/3,A0,violet],[B0/12,B0,mint]]){
      L(X(0),Y(u0),X(rho),Y(u0+i*rho),c,2.6);
      C(X(rho),Y(u0+i*rho),4,c,bg);
    }
    L(X(0),Y(guess),X(4),Y(guess),gold,1,true);
    L(X(rho),Y(4),X(rho),Y(14),gold,1,true);
    W(62,172,"r "+f(rho)+" kΩ",ink,14);W(164,172,"U₀ "+fmt(guess),gold,15);
    W(120,194,"A   "+fmt(A0)+" → "+fmt(A),violet,15);
    W(120,215,"B   "+fmt(B0)+" → "+fmt(B),mint,15);
    u.drag("source","電源試配 · 內阻／開路電壓",X(rho),Y(guess),(x,y)=>
      [0,mask,rnd((189-y)/1.1,40,140)/10,j,test,z,rnd((x-33)/4.4,0,40)/10]);
    const read=!test?"—":ratio>1?"> "+range+" V":fmt(v);
    meter(353,67,53,test?ratio:null,read);
    W(270,97,"0",dim,14);W(438,97,range+" V",ink,14);
    W(354,128,"kΩ/V · "+z+"   /   "+r+" kΩ",blue,15);
    for(const [row,y] of [[2,153],[4,211]]){
      W(251,y,row,blue,16);
      ranges.forEach((s,i)=>{
        socket(276+34*i,y,j===i&&z===row?gold:dim,7);
        if(row===2)W(276+34*i,182,s,j===i?gold:ink,15);
      });
    }
    const px=test?276+34*j:435,py=test?(z===2?153:211):51;
    P([[410,49],[447,34],[467,51],[467,py],[px,py]],red,2.5);
    u.drag("tip","紅表筆 · 上 2／下 4 kΩ/V",px,py,(x,y)=>{
      if(y<84)return [0,mask,guess,j,0,z,rho];
      if(x<260||x>462||y<135||y>229)return [0,mask,guess,j,test,z,rho];
      return [0,mask,guess,rnd((x-276)/34,0,5),1,y<182?2:4,rho];
    });
    const result=test?(ratio>1?"超量程":read+" · "+f(100*ratio,1)+"%")+(match?"":" · "+"開路估值不符"):"—";
    return [test&&match&&accurate&&ratio>.5&&ratio<=1,(test&&match?"U₀ ≈ ":"U₀ ? ")+fmt(guess)+" · r ? "+f(rho)+" kΩ · A "+fmt(A)+" / B "+fmt(B)+" · "+range+" V / "+r+" kΩ · "+result,
      !test||!match?"兩筆單表電流是 U/R。各自把電流乘上你選的內阻，補回電壓降。兩色估值何時相遇？每伏量程的內阻乘上量程就是表內阻。":
      ratio>1?"已超量程。先換較高檔，再比較讀值和估計的開路電壓。":
      !accurate?"表內阻仍太小，電表本身就讓端電壓下降了至少 5%。":"負載效應雖小，指針卻沒過半。試找能兼顧兩項要求的檔位。"];
  });

lab("electrostatic-shield","讓感測器躲進空腔",
  "移罩閉門，讓兩支探針在左右換邊時都測到零場。外面的正電荷會把自由電子拉到哪邊？沿罩子下緣滑動拾電頭，分別在換邊前後找出帶負電的外壁。移罩或開門會清除記錄。",
  "導體原來電中性，外面的正電荷把自由電子吸向近壁，遠壁便缺少電子。兩壁的電荷分布改變，封閉的無電荷空腔內仍處處零場。",
  [200,87,0,0,0],[["box",300,84],["seal"],["scan",188,206],["source"],["scan",412,206]],([x,y,m,k,h,p],u)=>{
    const old=p==null&&h!==0,scan=u.final&&!old;
    if(old)u.archive?.("讓兩支探針都在封閉的導體罩內。正電荷留在罩外，先在一側驗場，再把電荷換到另一側驗場，兩次都要測到兩處零場。移罩或開門會清空記錄。","完整導體包圍的無電荷空腔在靜電平衡時內部場為零。把場源一起包住就沒有這項保證。",null);
    const source=k?435:155,inside=(a,b)=>Math.abs(a-x)<100&&Math.abs(b-y)<49;
    const n=Number(inside(229,119))+Number(inside(370,163)),q=Math.abs(x-source)<=126&&Math.abs(y-121)<=75;
    for(const j of [-1,1]){
      const a=j<0?155:435;
      L(a,217,a,136,(k?1:-1)===j?dim:steel,3,true);
      R(a-12,216,24,9,h&(j<0?1:2)?mint:steel,dim);
    }
    for(let n=-5;n<=5;n++)L(x+n*20,y-61,x+n*20,y+61,steel,1);
    for(let n=-2;n<=2;n++)L(x-112,y+n*20,x+112,y+n*20,steel,1);
    R(x-22,y-69,44,12,bg,blue);
    P([[x-112,y-61],[x+112,y-61],[x+112,y+61],[x-112,y+61],[x-112,y-23]],blue,6);
    L(x-112,y-61,x-112,y-23,blue,6);L(x+47,y-61,x+105,y-61,m?gold:bg,8);
    // The active pole can slide under the lid's hit target. Keep the
    // field source distinct from the lid and show redistribution only
    // when the charge-free cavity is closed.
    C(source,121,12,red);L(source-6,121,source+6,121,bg,3);L(source,115,source,127,bg,3);
    if(m&&!q&&(!scan||p))for(const side of [-1,1]){
      const pos=side===(k?-1:1),a=x+side*112,b=y+(scan?33:29);
      C(a,b,9,pos?red:blue,bg,1);
      L(a-5,b,a+5,b,bg,2.5);if(pos)L(a,b-5,a,b+5,bg,2.5);
    }
    for(const [a,b] of [[229,119],[370,163]]){
      const safe=inside(a,b)&&m&&!q;
      C(a,b,12,safe?mint:gold,bg,1.5);
      W(a,b+(b===119?3:0),safe?"0":"E",bg,15);
    }
    u.drag("box","平移導體罩",x,y-61,(a,b)=>[rnd(a,137,u.phase===1?362:353),rnd(b+61,78,159),m,k,0]);
    u.tap("seal","開合罩門",x+76,Math.max(17,y-70),()=>[x,y,1-m,k,0]);
    u.btn("source","正電荷換邊",()=>[x,y,m,1-k,h,...(scan&&p!=null?[0]:[])]);
    if(scan){
      const valid=n===2&&m&&!q,near=k?1:-1,side=p||0;
      const pos=x+112*side,slot=y+61;
      L(x-112,slot,x+112,slot,gold,3);
      for(const d of [-1,1])C(x+112*d,slot,7,bg,gold,3);
      R(pos-15,slot-7,30,14,gold,bg,2);
      if(side)L(pos,slot-8,pos,slot-18,gold,4);
      u.drag("scan","外壁拾電頭",pos,slot,(a)=>{
        const d=rnd((a-x)/148,-1,1);
        return [x,y,m,k,valid&&d===near?h|(1<<k):h,d];
      },side?(side<0?"L":"R"):"—");
      u.legacy("inspect","驗場",valid?()=>[x,y,m,k,h|(1<<k)]:null,"btn");
      return [h===3,"零場探針   "+(m&&!q?n:0)+"/2    "+(h&1?"L ✓":"L –")+"    "+(h&2?"R ✓":"R –")+"   σ "+(m&&!q&&side?(side===near?"−":"+ "):"…"),
        q?"正電荷必須遠離兩側罩壁。移動罩子，讓左右兩個電荷位置都留在罩外。":!valid?"兩個圓點都要遠離罩壁，封口後再檢查。":side&&side!==near?"這面外壁缺電子。哪一面更靠近吸引電子的正電荷？":h&(1<<k)?"保留罩的位置，只把外部電荷換邊。再比較內外讀數。":"把下緣滑塊推向電子聚集的一邊，觀察兩支探針會不會改變。"];
    }
    u.btn("inspect","驗場",n===2&&m&&!q?()=>[x,y,m,k,h|(1<<k)]:null);
    return [h===3,"零場探針   "+(m&&!q?n:0)+"/2    "+(h&1?"L ✓":"L –")+"    "+(h&2?"R ✓":"R –"),q?"正電荷必須遠離兩側罩壁。移動罩子，讓左右兩個電荷位置都留在罩外。":m&&n===2?"先驗場記錄，換邊再測一次。":"兩個圓點都要遠離罩壁，封口後再檢查。"];
  });

lab("rl-transient","線圈的反壓與殘流",
  "讓切換電流達 0.80 至 0.90 A，全程反壓不超過 10.5 V，100 ms 後殘流不超過 0.27 A。可沿虛線拖動接點，等電流降低再接入附加電阻。按開關取樣。",
  "電流來不及跳變，電感電壓卻能立即反向。切換時反壓大小為 I₀R，之後電流按 I₀ exp(−Rt/L) 衰減。延後接入電阻時，要分段計算衰減，並比較兩次換路的反壓，較大的一次才是峰值。",
  [25,0,0,0,0,0,0,0,0,0],[["dt",358,149],["extra",202,211],["delay",383,83],["shunt"]],([tick,r,last,hold,total,voltage,residual,delay=0,saved=0,gate],u)=>{
    const probing=!u.final&&gate!==undefined;
    if(!u.final&&!probing)u.archive?.("10 V、10 Ω、1 H 串聯。拖時間游標，讓換路前電流約為 0.63 A。按續流開關取樣，看電壓如何反向，並記下 0.1 s 後的殘流 I₁。",null,"從零電流開始，經過一個時間常數，電流約達穩定值的 63%。按開關會一次拍下切換前後及 0.1 s 後的狀態。");
    // A trigger starts a fresh charge from zero, changes the circuit at the
    // selected delay, then captures both sides of that edge and the 100 ms tail.
    const rise=n=>1-Math.exp(-n/10),i=rise(tick);
    // The relay bypasses only ΔR. Inductor current is continuous at
    // both contacts. Check the peak at EACH interval's leading edge.
    const captured=last===tick&&total===10+r&&saved===delay,old=!!last&&!captured;
    const worst=Math.max(-voltage,total*hold*Math.exp(-saved/10));
    const tailAt=n=>hold*Math.exp(-Math.min(n,saved)/10-total*Math.max(n-saved,0)/100);
    const times=(a,b)=>a||b?[a,b]:[];
    const initial=hold>=.8&&hold<=.9,peak=worst<=10.5,tail=residual<=.27;
    const ok=captured&&initial&&peak&&tail;
    const shift=(t,q,w=delay)=>[t,q,last,hold,total,voltage,residual,...(probing?[0,0,gate]:times(w,saved))];
    const edge=(delay?10:10+r)*i;
    const capture=()=>[tick,r,tick,i,10+r,-edge,i*Math.exp(-delay/10-(10+r)*(10-delay)/100),...times(delay,delay)];
    if(probing){
      u.legacy("shunt","啟動換路取樣",capture,"tap");
      u.tap("record","啟動換路取樣",114,34,()=>[tick,r,tick,i,10,-edge,i,0,0,0]);
    }else u.tap("shunt","啟動換路取樣",114,34,capture);

    // The series 10 Ω remains in the loop. The lower contact adds the
    // rheostat only after disconnecting the supply.
    P([[73,34],[27,34],[27,166],[212,166],[212,34],[114,34]],captured?steel:mint,3);
    L(27,81,27,111,bg,8);L(10,84,44,84,red,4);L(17,106,37,106,blue,5);
    W(49,57,"10 V",ink,15);W(12,73,"+",red);W(12,117,"−",blue);
    part(162,34,"10 Ω",ink,62);
    const line=captured?mint:steel;
    P([[73,166],[73,67]],line,3);
    if(captured)P([[73,166],[212,166],[212,34],[194,34]],mint,3);
    L(114,34,73,captured?67:34,gold,4);
    for(const [x,y] of [[73,34],[73,67],[114,34],[73,166]])socket(x,y,dim,5);
    part(73,122,r+" Ω",u.final?gold:dim,69);
    if(u.final&&delay){
      P([[73,89],[112,89],[112,155],[73,155]],dim,2);
      L(112,115,112,132,bg,6);L(112,132,captured?122:112,115,gold,3);
      for(const y of [115,132])socket(112,y,dim,3);
    }
    L(212,65,212,123,bg,7);
    for(let j=0;j<7;j++)R(197,64+8*j,30,12,"none",gold,6);
    W(151,78,"1 H",ink);
    W(148,105,captured?f(voltage,2)+" V":"+"+f(10*(1-i),2)+" V",captured&&!peak?red:gold,15);
    // Keep polarity signs clear of the vertical wire: a minus superimposed
    // on a lead would read as a plus.
    W(185,58,captured?"−":"+",captured?blue:red,18);
    W(185,131,captured?"+":"−",captured?red:blue,18);
    A(159,129,159,154,mint,3);
    W(143,142,"I",mint);

    const x=n=>258+5*n,y=n=>135-99*n;
    R(242,8,229,162,bg,steel,10);
    W(285,22,"I / A",ink,15);W(375,17,"I₀ = "+f(i,3),mint,15);
    if(u.final){
      R(258,y(.9),150,9.9,"#1c4849","none",1);
      L(258,y(.27),458,y(.27),gold,1,true);
    }
    for(let n=0;n<=40;n+=5)L(x(n),36,x(n),135,steel,1,true);
    L(258,36,258,135,dim,1.6);L(258,135,458,135,dim,1.6);
    if(last){
      const c=old?dim:!tail&&u.final?red:gold;
      const sweep=probing?Math.min(20,40-last):10,mark=probing?gate:10;
      P(path(48,z=>[x(last+sweep*z),y(tailAt(sweep*z))]),c,old?1.5:3);
      C(x(last+mark),y(residual),4,c);
      if(saved)C(x(last+saved),y(tailAt(saved)),3.5,c);
      L(x(last+mark),y(residual),x(last+mark),135,c,1,true);
    }
    P(path(48,z=>[x(tick*z),y(rise(tick*z))]),mint,3);
    L(x(tick),y(i),x(tick),149,mint,1.6,true);
    C(x(tick),y(i),4,mint);
    L(x(5),149,x(30),149,steel,5);
    for(let n=5;n<=30;n++)L(x(n),149-(n%5?3:6),x(n),155,dim,1);
    W(354,183,"t = "+f(tick/100)+" s",ink,16);
    u.drag("dt","通電時間",x(tick),149,a=>shift(rnd((a-258)/5,5,30),r),tick*10+" ms");
    if(u.final){
      const arc=n=>[x(tick+n),y(i*Math.exp(-n/10))];
      for(let n=0;n<10;n++)L(...arc(n),...arc(n+.6),dim,1.7);
      for(let n=0;n<=10;n+=2)C(...arc(n),2,dim);
      const [p,q]=arc(delay);
      L(p,q,p,135,gold,1,true);
      u.drag("delay","延後接入電阻",p,Math.round(q),(a,b)=>{
        let best=Infinity,n=0;
        for(let j=0;j<=10;j++){
          const [x,y]=arc(j),d=Math.hypot(a-x,b-y);
          if(d<best){best=d;n=j;}
        }
        return shift(tick,r,n);
      },delay*10+" ms");
      R(56,198,360,26,bg,steel,7);L(66,211,406,211,steel,4);
      for(let j=0;j<=20;j++)L(66+17*j,211-(j%2?3:7),66+17*j,211+(j%2?3:7),dim,1.6);
      W(28,211,"0 Ω",dim,15);W(445,211,"10 Ω",dim,15);
      u.drag("extra","續流附加電阻",66+34*r,211,a=>shift(tick,rnd((a-66)/17,0,20)/2),r+" Ω");
    }else if(probing){
      // The scope stores the discharge. Move a read cursor on that same
      // trace, including after a sparse pointer or a keyboard jump.
      if(captured){
        const limit=Math.min(20,40-last),at=t=>[x(last+t),y(tailAt(t))];
        const row=t=>[tick,r,last,hold,total,voltage,tailAt(t),0,0,t];
        L(x(last),y(.37*hold),x(last+limit),y(.37*hold),blue,1.5,true);
        u.drag("gate","衰減讀值游標",...at(gate),(a,b)=>{
          let n=0,best=Infinity;
          for(let j=0;j<=limit;j++){
            const [s,v]=at(j),d=Math.hypot(s-a,v-b);
            if(d<best){best=d;n=j;}
          }
          return row(n);
        },gate*10+" ms");
      }
      W(235,212,captured?"Δt = "+10*gate+" ms   ·   I/I₀ = "+f(residual/hold,3):"I∞ = 1 A   ·   ΔR = 0 Ω",captured?blue:dim,16);
    }else W(241,211,"ΔR = 0 Ω   ·   τ = L/R = 0.1 s",dim);
    const setup="t = "+f(tick/100)+" s   ΔR = "+r+" Ω"+(u.final?"   Δt = "+delay*10+" ms":"");
    const record=f(voltage,3)+" V   ·   "+(probing?"I("+10*gate+" ms)":"I₁")+" = "+f(residual,3)+" A"+(saved?"   |U|max = "+f(worst,3)+" V":"");
    const status=!u.final||!captured||ok?"":last===u.prior[0]?.[2]&&total===10?"參考組":!initial?"切換電流超出範圍":!peak?"反壓超限":"殘流偏高";
    const reading=captured?setup+"   ·   I₀ = "+f(hold,3)+" A   Uₗ = +"+f(10*(1-hold),3)+" → "+record:
      setup+"   ·   I₀ = "+f(i,3)+" A"+(old?"   ·   上次 "+record:"");
    if(probing&&captured)return [false,
      "t = "+tick*10+" ms · I₀ = "+f(hold,3)+" A · Uₗ = +"+f(10*(1-hold),3)+" → "+f(voltage,3)+" V · Δt "+gate*10+" ms · I "+f(residual,3)+" A · I/I₀ "+f(residual/hold,3),""];
    return [ok,reading+(status?"   ·   "+status:""),!captured?
      "先調通電時間和附加電阻。沿原來的衰減曲線移動接點，選擇電阻何時接入，再按開關取樣。":
      !initial?"先調整切換時刻。綠色帶內的電流才符合要求。":
      !peak?"兩次切換時的電流都不會跳變。分別乘上切換後的總電阻，哪一次反壓比較大？":
      "比較殘流和黃虛線。較大的電阻會讓電流消退更快，切換瞬間又會怎樣？"];
  });

lab("diode-rectifier","封裝整流橋的故障燈",
  "封裝橋有一管裝反。掃正負峰找短路，翻修一管後再掃兩峰。兩個半週都向下送電才會接上濾波板。調並聯電容，讓穩態谷值至少 8 V，從零電壓起動的峰值電流不超過 150 mA。",
  "上排送電到負載，下排把電流送回負端。全波整流後，50 Hz 輸入每秒補電 100 次。電容越大，兩峰間放電越慢，但初次充電需要的電流越大。模型用理想二極體、峰值 10 V 的正弦電源與 1 kΩ 負載。",
  [5,0,-1,-1,0,48,0],[["scan",336,213],["d1"],["scan",336,213],["bank",202,214]],([m,h,last,tag,archive,cursor=48,capacitance],u)=>{
    const bank=capacitance!==undefined;
    if(u.final&&!bank)u.archive?.("封裝橋有一管裝反。沿底部掃過正、負波峰，比較輸入與 R 上的波形，找出哪排短路。點一管翻修，再掃一週驗證。改選會先復原前一管。","上排應把電流送到負載上端，下排應把電流送回負端。短路那一排有一管把電流送錯方向。只有再測兩個半週，才能確認修好後的負載電流方向一致。",null);
    // A bit means input -> output. A direct path across one row bypasses
    // the resistor. Only the presently tested half-cycle energizes the leads.
    const inspect=(mask,j)=>{
      const on=i=>!!(mask&(1<<i)),direct=k=>on(j+k)&&!on(1-j+k);
      const top=direct(0),bottom=direct(2);
      const dir=top||bottom?0:on(j)&&!on(3-j)?1:on(j+2)&&!on(1-j)?-1:0;
      return {top,bottom,dir,color:top||bottom?red:dir>0?mint:dir<0?blue:gold,
        result:top&&bottom?"兩排短路":top?"上排短路":bottom?"下排短路":dir>0?"I ↓":dir<0?"I ↑":"斷路"};
    };
    const measured=(mask,bits,j)=>bits&(1<<j)?inspect(mask,j).result:"—";
    const read=(mask,bits)=>"A＋ "+measured(mask,bits,0)+"   B＋ "+measured(mask,bits,1);
    const active=last<0?null:inspect(m,last),ready=m===3&&h===3;
    const trial=u.final&&tag>=0,sealed=u.final&&!ready;
    if(trial&&ready&&bank){
      // 50 Hz, 10 V peak. For a 1 kΩ load, RC in ms equals C in µF.
      // During conduction i = v/R + C dv/dt. Release occurs just after
      // the crest where i reaches zero, NOT at the crest. The next rising
      // sine intersects this exponential at the steady-state minimum.
      const c=capacitance,beta=Math.PI*c/10,off=Math.PI-Math.atan(beta);
      const decay=t=>c?Math.sin(off)*Math.exp(-(t+Math.PI-off)/beta):0;
      let lo=0,hi=Math.PI/2;
      for(let j=0;j<35;j++){
        const t=(lo+hi)/2;
        if(Math.sin(t)<decay(t))lo=t;else hi=t;
      }
      const valley=c?10*Math.sin(lo):0,peak=10*Math.hypot(1,beta);
      const line=t=>Math.max(Math.sin(t),decay(t),t>off?decay(t-Math.PI):0);
      const pass=valley>=8&&peak<=150;
      W(101,16,"D"+(tag+1)+"    A＋ ↓    B＋ ↓",mint,15);
      W(345,16,"10 Vᵖ    50 Hz",ink,15);
      // The two load branches share exactly the rectified output nodes.
      R(18,36,164,108,bg,steel,8);
      L(39,56,155,56,mint,3);L(39,119,155,119,blue,3);
      W(29,56,"+",mint,15);W(29,119,"−",blue,15);
      S(68,56,68,119,5,9,ink);
      L(137,56,137,82,gold,3);L(137,93,137,119,gold,3);
      for(const y of [82,93])L(118,y,156,y,c?gold:dim,4);
      W(61,165,"1 kΩ",ink,15);W(141,165,c+" µF",gold,15);
      const Y=v=>129-8.4*v,X=t=>212+244*t/(2*Math.PI);
      cart(212,Y(10),456,Y(0));
      for(const v of [0,8,10])W(197,Y(v),v,dim,13);
      L(212,Y(8),456,Y(8),blue,1.6,true);
      P(path(96,p=>[X(2*Math.PI*p),Y(10*Math.abs(Math.sin(2*Math.PI*p)))]),dim,3);
      P(path(160,p=>[X(2*Math.PI*p),Y(10*line(2*Math.PI*p%Math.PI))]),mint,2.6);
      for(const t of [lo,lo+Math.PI])C(X(t),Y(valley),4.8,valley>=8?mint:red,bg,1);
      W(333,148,"Vₘᵢₙ   "+f(valley,2)+" V     ·     20 ms",mint,14);
      L(209,177,455,177,steel,7);
      L(209,177,209+246*peak/320,177,peak<=150?gold:red,7);
      L(324.3,169,324.3,184,ink,2.5);W(325,191,"150 mA",ink,13);
      W(117,187,"Iₚ   "+f(peak,1)+" mA",peak<=150?gold:red,15);
      L(50,214,430,214,steel,5);ticks(50,214,430,214,20,5);
      W(21,214,"C",gold,16);W(458,214,"µF",dim,14);
      u.drag("bank","並聯濾波電容",50+3.8*c,214,x=>[m,h,last,tag,archive,cursor,5*rnd((x-50)/19,0,20)],c+" µF");
      return [pass,"D"+(tag+1)+" · A＋ ↓ / B＋ ↓ · C "+c+" µF · Vₘᵢₙ "+f(valley,3)+" V · Iₚ "+f(peak,2)+" mA"+"   ·   原橋 "+read(archive,3),
        peak>150?"負載電壓變平了，但初次充電的電流過大。比較白色刻線與電流條，哪些電容仍能撐過波谷？":
        "灰線是未濾波的全波輸出，綠線是並聯電容後的穩態電壓。看兩峰間最低點與 8 V 刻線的距離。"];
    }
    const pads=[[49,99],[431,99],[240,22],[240,176]];
    R(22,10,436,178,"#102a36",steel,14);
    for(const x of [36,444])for(const y of [24,174])socket(x,y,steel,4);
    for(let j=0;j<4;j++){
      const [x,y]=pads[j%2],[a,b]=pads[2+(j>>1)],p=t=>[x+(a-x)*t,y+(b-y)*t];
      const on=!!(m&(1<<j)),selected=trial&&tag===j;
      const live=active&&(active.dir?((j%2===last)===on):j<2?active.top:active.bottom);
      const color=live?active.color:dim;
      L(x,y,a,b,steel,7);L(x,y,a,b,color,live?4:1.6);
      if(live)C(...p(on?.08+.2*u.t:.28-.2*u.t),3.6,ink);
      const [cx,cy]=p(.39);
      W(cx,j<2?cy-32:cy+32,"D"+(j+1),selected?gold:ink,16);
      if(sealed){
        L(...p(.53),...p(.79),selected?gold:steel,20);
        L(...p(.54),...p(.78),bg,14);
        for(const t of [.56,.76])C(...p(t),3,selected?gold:dim);
      }else{
        // Draw a diode triangle and cathode bar, with the direction defined
        // along the physical lead even for the mirrored right-hand sockets.
        const [tx,ty]=p(on?.73:.58),[bx,by]=p(on?.58:.73);
        const dx=(a-x)*.051,dy=(b-y)*.051;
        P([[bx-dy,by+dx],[bx+dy,by-dx],[tx,ty]],gold,1,gold,true);
        L(tx-dy,ty+dx,tx+dy,ty-dx,gold,3);
      }
      const reset=bank?[48,0]:[];
      u.tap("d"+j,"D"+(j+1),cx,cy,!u.final?()=>[m^(1<<j),0,-1,j,0,...reset]:!archive?null:
        ()=>selected?[archive,3,-1,-1,archive,...reset]:[archive^(1<<j),0,-1,j,archive,...reset]);
    }
    const c=active?.dir?active.color:dim;
    L(240,22,240,176,c,3);
    R(221,65,38,68,bg,c,6);S(240,71,240,126,5,10,c);
    W(205,99,"R",ink);
    if(active?.dir)A(278,99-active.dir*24,278,99+active.dir*24,c,4);
    for(const p of pads)socket(...p,mint,6);
    for(let j=0;j<2;j++){
      const x=pads[j][0],side=1<<j,test=inspect(m,j),lit=!!(h&side);
      C(x,99,18,bg,last===j?ink:steel);
      W(x,64,j?"B＋":"A＋",ink,16);
      C(x,142,12,bg,lit?test.color:steel);
      W(x,142,lit?test.top||test.bottom?"!":test.dir>0?"↓":test.dir<0?"↑":"0":"–",lit?test.color:dim);
      const testPeak=()=>[m,h|side,j,tag,u.final&&(h|side)===3&&!archive?m:archive];
      const key=j?"testB":"testA",label=j?"B ＋":"A ＋";
      if(bank){
        u.tap(j?"peakB":"peakA",label,x,99,()=>[...testPeak(),48,0]);
        if(!u.final)u.legacy(key,label,testPeak,"tap");
      }else u.tap(key,label,x,99,testPeak);
    }
    // A peak-hold sweep samples the two source polarities. For ideal
    // diodes the measured state extends to the entire nonzero half-wave.
    R(22,191,436,45,bg,steel,7);
    L(48,213,432,213,steel);
    W(24,212,"~",ink,17);W(457,212,"R",mint,16);
    for(let j=0;j<2;j++){
      const curve=dir=>path(30,t=>[48+192*(j+t),213-15*dir*Math.sin(Math.PI*t)]);
      P(curve(j?-1:1),dim,5);
      if(h&(1<<j)){
        const q=inspect(m,j);
        P(curve(q.dir),q.color,2.4);
      }
    }
    L(cursor,195,cursor,231,gold,2);
    const sweep=points=>{
      let side=last,bits=h;
      for(let i=1;i<points.length;i++){
        const a=points[i-1][0],b=points[i][0];
        for(const j of a<b?[0,1]:[1,0]){
          const crest=144+192*j;
          if(Math.min(a,b)>crest+25||Math.max(a,b)<crest-25)continue;
          side=j;bits|=1<<j;
        }
      }
      return [m,bits,side,tag,u.final&&bits===3&&!archive?m:archive,clamp(points.at(-1)[0],48,432)];
    };
    if(bank){
      u.trace("scan","交流掃描游標",cursor,213,points=>[...sweep(points),0]);
      if(!u.final)u.legacyTrace("phase","交流掃描游標",cursor,213,sweep);
    }else u.trace("phase","交流掃描游標",cursor,213,sweep);
    const log=(trial?"試修 D"+(tag+1)+"   ":"")+read(m,h)+(trial?"   ·   原橋 "+read(archive,3):"");
    return [!!trial&&ready,log,!archive?"游標掃過波峰，儀器就保留該半週的導通狀態。也能分別按 A＋、B＋取樣。亮線是最後一筆。":
      !trial?"短路電流從正端橫越同一排。哪一管的方向和剛才的透明橋相反？":
      h!==3?"對照讀數裡的原橋紀錄。每次翻修後，兩側波峰都要重新取樣。":
      m===0||m===15?"短路消失，兩端卻都斷路。想想同一排的另一管。":
      "看短路燈。上排要從輸入端匯向負載，下排則從負載分回兩端。"];
  });

lab("semiconductor-led","雙色串燈的方向",
  "60°C 時每顆 LED 壓降少 0.08 V。下排銅線的電阻增 16%，上排合金近似不變。滑動接點選材質、阻值，再配電源，讓 20°C 和 60°C 都有 9 至 12 mA，且熱時串阻耗電不超過 8 mW。",
  "升溫後，串阻分到更多電壓。銅線本身也會增阻，所以和室溫阻值相同的合金相比，熱時電流較小。換線材能保留原電源，也能調電源減少發熱。",
  [1,200,50,0,0,0,0],[["wire",265,218]],([m,r,q,material,pos,neg,last],u)=>{
    // A centre-return tester samples the largest magnitude on each side
    // of neutral in this stroke. A repeat on just one side replaces only
    // that measurement. The supply holds the most recent peak, never both.
    if(!u.phase&&pos!=null){
      const current=(p,drop)=>Math.max(0,p-drop); // 0.2 V / 200 Ω = 1 mA
      const ir=current(pos,10),ig=current(neg,12);
      const x=p=>240+7*p,volts=p=>f(p/5)+" V";
      const hold=last>0?pos:last<0?-neg:0,on=last>0?ir:last<0?ig:0;
      const reverse=last<0,hot=on?reverse?mint:red:dim;
      // Both branches span the same pair of nodes. The 200 Ω resistor
      // limits either polarity; no individual diode sees a reverse 6 V.
      L(42,139,42,23,dim,2.4);L(42,23,136,23,dim,2.4);
      L(42,139,295,139,dim,2.4);L(295,139,295,36,dim,2.4);
      L(136,23,136,100,dim,2.4);
      part(90,23,"200 Ω",gold,66);
      C(42,80,29,bg,ink,2);
      W(42,67,last?(reverse?"−":"+"):"",reverse?blue:red,19);
      W(42,93,last?(reverse?"+":"−"):"",reverse?red:blue,19);
      if(!last)W(42,80,"0 V",ink,16);
      else W(101,80,volts(Math.abs(hold)),ink,15);
      if(on)A(reverse?59:109,139,reverse?109:59,139,hot,3);
      for(const sign of [1,-1]){
        const plus=sign>0,y=plus?36:100,c=plus?red:mint;
        const sample=plus?pos:neg,i=plus?ir:ig,active=sign===last;
        const l=136,h=295,a=188;
        L(l,y,h,y,active&&i?c:dim,active&&i?3:2);
        for(const j of [l,h])C(j,y,4,ink);
        C(a,y,22,bg,active?c:steel,2.2);
        P([[a-11*sign,y-12],[a-11*sign,y+12],[a+7*sign,y]],c,2,active&&i?c:bg,true);
        L(a+9*sign,y-13,a+9*sign,y+13,c,3);
        W(251,y-14,plus?"2.0 V":"2.4 V",c,15);
        if(active&&i){
          for(let j=0;j<2;j++)A(a+16+8*j,y-15+6*j,a+27+8*j,y-26+6*j,c,1.8);
          A(253-20*sign,y,253+20*sign,y,c,3);
        }
        // Peak meters remember separate tests. They are never a claim
        // that the opposing lamps conducted together.
        R(313,y-28,157,57,bg,active?c:steel,8);
        W(352,y-12,(plus?"+":"−")+(sample?volts(sample):""),ink,15);
        W(430,y-12,sample?i+" mA":"—",c,16);
        L(327,y+11,455,y+11,steel,7);
        R(327+4*6.4,y+4,4*6.4,14,dim,"none",1);
        if(i)L(327,y+11,327+i*6.4,y+11,c,5);
        for(const n of [4,8])L(327+n*6.4,y+2,327+n*6.4,y+20,ink,1.6);
        if(sample)C(327+i*6.4,y+11,4,ink,bg,1.4);
      }
      W(391,143,"4 – 8 mA",ink,15);
      // Stops cover −4…+6 V. The spring returns the handle to the
      // middle; the two tabs and the circuit show the latched results.
      L(30,190,450,190,steel,8);
      for(let j=-30;j<=30;j++){
        const a=x(j),major=j%5===0;
        L(a,197,a,major?209:203,major?ink:dim,major?2:1.3);
        if(major)W(a,223,j?(j<0?"−":"+")+Math.abs(j/5):"0 V",ink,15);
      }
      for(const j of [-neg,pos])if(j){
        const a=x(j),c=j<0?mint:red;
        P([[a-6,171],[a+6,171],[a,182]],c,2,j===hold?c:bg,true);
      }
      C(240,190,11,steel,ink,2);C(240,190,4,bg);
      A(208,170,176,170,dim,2);A(272,170,304,170,dim,2);
      u.trace("sweepLED","雙向試燈測柄",240,190,points=>{
        let a=0,b=0,s=0;
        for(const [x,y] of points){
          if(Math.abs(y-190)>38)continue;
          const v=rnd((x-240)/7,-30,30);
          if(v>0){a=Math.max(a,v);s=1;}
          if(v<0){b=Math.max(b,-v);s=-1;}
        }
        return [m,r,q,material,a||pos,b||neg,s||last];
      });
      // An older save started with two reversed lamps in series.
      // Only replay may enter that instrument; no new proof can use it.
      if(!pos&&!neg)for(let j=0;j<2;j++){
        u.legacy("led"+j,"LED "+(j+1),()=>[1<<j,100,q],"tap");
        u.legacy("flat"+j,j?"綠燈短腳":"紅燈短腳",(x,y)=>
          [Math.abs(x-(228+j*140))<=22&&Math.abs(y-114)<=33?1<<j:0,100,q]);
      }
      const plus=pos?"+"+volts(pos)+"  "+ir+" mA":"+ —",minus=neg?"−"+volts(neg)+"  "+ig+" mA":"− —";
      const result=!last?"兩側尚未測試":
        last>0?ir?"紅燈亮，綠燈逆向":"紅燈順向但未超過 2 V，綠燈逆向":
        ig?"綠燈亮，紅燈逆向":"綠燈順向但未超過 2.4 V，紅燈逆向";
      const drop=last?" · |Uᵣ| = "+volts(on):"";
      return [false,last?plus+"    "+minus+" · "+result+drop:result,""];
    }
    if(!u.phase)u.archive?.("從電源正極沿線檢查。把短腳移到另一個孔，讓第一顆燈順向、只有第二顆阻擋電流。觀察為何兩顆都不亮。",null,
      "橫線與黑色平邊標示短腳所在的陰極。若能通電，電流會從長腳流向短腳。");
    // Use integer millivolts before dividing, including both temperature shifts.
    const rh=r*(material?1.16:1);
    const i=m===3?(100*q-4400)/r:0,hot=m===3?(100*q-4240)/rh:0,heat=hot*hot*rh/1000;
    const withWire=(m,r,q)=>[m,r,q,...(material==null?[]:[material])];
    R(105,65,316,90,"none",dim);battery(105,106,"");W(105,44,q/10+" V",ink,16);
    if(u.final){
      L(40,45,40,189,steel,5);
      for(let j=0;j<10;j++)L(34,45+j*16,46,45+j*16,dim);
      u.drag("supply","穩壓電源",40,45+16*(55-q),(_,y)=>withWire(m,r,rnd(55-(y-45)/16,46,55)));
    }
    [195,335].forEach((a,j)=>{
      const c=j?mint:red,s=m&(1<<j)?1:-1;
      R(a-39,40,78,49,bg,c,19);
      L(a-39,65,a+39,65,dim,1.5);
      A(a-28*s,65,a+28*s,65,c,5);
      L(a+30*s,51,a+30*s,79,c,3);W(a,22,j?"2.4 V":"2 V",c);
      if(i)for(let n=0;n<2;n++)A(a+16*n,59,a+16*n+15,42,c,2);
      // The black flat on the lamp denotes the cathode. Reinsert it in
      // the other hole to turn the lamp around. Existing switch records replay.
      L(a-33,114,a+33,114,steel,4);
      for(const d of [-1,1])socket(a+33*d,114,d===s?dim:c,7);
      L(a+33*s,89,a+33*s,114,c,3);
      u.drag("flat"+j,j?"綠燈短腳":"紅燈短腳",a+33*s,114,(x,y)=>{
        const side=Math.sign(x-a);
        if(Math.abs(Math.abs(x-a)-33)>22||Math.abs(y-114)>33)return withWire(m,r,q);
        return withWire(side>0?m|(1<<j):m&~(1<<j),r,q);
      });
      u.legacy("led"+j,"LED "+(j+1),()=>[m^(1<<j),r,q],"tap");
    });
    if(u.final){
      // Both columns share the same 9–12 mA window.
      R(426,102,36,13.5,mint,"none",0);
      for(const m of [9,12])L(425,156-4.5*m,464,156-4.5*m,ink,1.6);
    }
    for(const [dx,val,c] of [[0,i,blue],[18,hot,gold]]){
      if(!u.final&&dx)continue;
      L(434+dx,156,434+dx,66,steel,6);
      if(val)L(434+dx,156,434+dx,156-Math.min(90,4.5*val),c,5);
    }
    part(255,152,r+" Ω",u.final&&heat>8?red:gold);
    if(u.final){
      // Equal cold resistances need not give equal hot currents.
      for(const [y,c] of [[183,dim],[218,gold]]){
        L(130,y,370,y,c,4);
        for(let j=0;j<=16;j++)L(130+j*15,y-6,130+j*15,y+6,ink,j%4?1:2);
        W(91,y,y===183?"+0%":"+16%",c,15);
        W(421,y,f(r*(y===183?1:1.16),1)+" Ω",c,15);
      }
      if(material==null)u.legacy("limit","限流電阻",x=>[m,rnd((x-70)/15,4,20)*5,q]);
      u.drag("wire","限流線材 · 合金／銅",70+3*r,material?218:183,(x,y)=>[m,rnd((x-70)/15,4,20)*5,q,y>200?1:0]);
    }else if(u.phase){
      W(90,201,"20 Ω",dim,16);W(425,201,"100 Ω",dim,16);
      L(130,201,370,201,steel,5);
      for(let j=0;j<=16;j++)L(130+15*j,195,130+15*j,207,dim);
      u.drag("limit","限流電阻",70+3*r,201,x=>[m,rnd((x-70)/15,4,20)*5,q]);
    }
    const reading="20°C  "+f(i)+" mA"+(!u.phase?(m&1?m&2?" · 兩燈順向":" · 綠燈反向":" · 紅燈反向"):"")+(u.final?"    60°C  "+f(hot)+" mA    Pᵣ = "+f(heat)+" mW":"");
    return [i>=9&&i<=12&&hot>=9&&hot<=12&&heat<=8,reading+(u.final?" · R "+r+" → "+f(rh,1)+" Ω":""),
      !i?"追蹤正極到負極，檢查哪盞燈擋住通路。":
      heat>8?"串阻消耗的功率等於電流乘以它分到的電壓。要維持亮度，能讓它少分一點電壓嗎？":
      "固定電源，比較改變串阻時兩個溫度的電流。哪一端先超出範圍？"];
  });

lab("oscilloscope","用延遲線分開兩個音",
  "低音混入兩倍頻率、一半振幅的高音。副本 B 衰減至八成。點螢幕中線可拆看基音與倍音。轉右盤調延遲，沿半徑調增益，也可反接 B。讓 Σ、Δ 各剩一個音，耳機只收到低音。",
  "延遲半個低音週期，低音反相，高音卻剛好晚了一個週期。補足副本振幅，兩個音就會在不同輸出端相消。反接副本能對調兩個輸出。",
  [1,7,2,3,1,0],[["harmonics"],["phase",394,176],["harmonics"],["phonesD"]],([a,b,d,g,pol,jack,split=0],u)=>{
    const x=i=>40+50*i,y=i=>120-43*Math.sin(Math.PI*i/2);
    if(!u.final){
      R(16,5,448,225,bg,steel,12);
      for(let j=0;j<=8;j++)L(x(j),47,x(j),193,steel,1);
      for(const h of [77,163])L(x(0),h,x(8),h,steel,1);
      ticks(40,120,440,120,40);
      L(40,120,440,120,dim);
      P(path(124,t=>[x(8*t),y(8*t)]),mint,3);
      for(let j=0;j<=8;j++){
        const c=a===j?blue:b===j?gold:dim;
        W(x(j),214,j,c,15);
      }
      for(const [j,h,c] of [[a,51,blue],[b,185,gold]]){
        L(x(j),51,x(j),185,c,2);
        C(x(j),y(j),6,bg,c);C(x(j),y(j),2,c);
        R(x(j)-13,h-7,26,14,c);
        if(j%2===0)A(x(j)-11,120+(j%4?-13:13),x(j)+11,120+(j%4?13:-13),c,3);
      }
      u.drag("cursorA","上方時間游標 A",x(a),51,z=>[rnd((z-40)/50,0,8),b,d,g,pol,jack],a+" ms");
      u.drag("cursorB","下方時間游標 B",x(b),185,z=>[a,rnd((z-40)/50,0,8),d,g,pol,jack],b+" ms");
      W(240,20,"1 ms / div",dim,16);
      return [false,"A = "+a+" ms   B = "+b+" ms   Δt = "+(b-a)+" ms",
        "兩個過零點的斜率都要向上。"];
    }
    // The two inputs contain f and 2f. A time shift rotates the second
    // phasor through twice the angle, whereas swapping leads flips both.
    const T=b-a,phase=tau*d/16,gain=.8*g/4;
    const mix=t=>Math.sin(t)+.5*Math.sin(2*t);
    const channel=(s,t)=>mix(t)+s*pol*gain*mix(t-phase);
    const amplitude=(s,n)=>Math.hypot(1+s*pol*gain*Math.cos(n*phase),gain*Math.sin(n*phase))/n;
    const lows=[amplitude(1,1),amplitude(-1,1)],highs=[amplitude(1,2),amplitude(-1,2)];
    const clean=j=>highs[j]<1e-6&&lows[1-j]<1e-6&&lows[j]>1&&highs[1-j]>.5;
    R(53,10,251,183,bg,steel,10);
    for(let n=0;n<=8;n++)L(63+22*n,17,63+22*n,186,steel,1);
    L(54,101,303,101,dim,1);
    if(jack)P([[26,jack===1?57:146],[26,214],[95,214]],gold,3);
    for(const [j,s,c] of [[0,1,mint],[1,-1,violet]]){
      const h=57+j*89,on=jack===s;
      L(63,h,239,h,dim,1,true);
      if(split)for(const n of [1,2]){
        const component=t=>(Math.sin(n*t)+s*pol*gain*Math.sin(n*(t-phase)))/n;
        P(path(160,t=>[63+176*t,h-13*component(2*tau*t)]),n===1?blue:gold,2.5);
      }else P(path(160,t=>[63+176*t,h-13*channel(s,2*tau*t)]),c,2.6);
      for(const n of [1,2]){
        const x=238+22*n,r=25*amplitude(s,n),tone=n===1?blue:gold;
        R(x-5,h-28,10,56,steel);
        if(r>1e-5)R(x-5,h+28-r,10,r,tone);
        L(x-8,h+28,x+8,h+28,tone,2);
        if(!j)W(x,101,n,tone,15);
      }
      W(26,h-29,j?"Δ":"Σ",c,18);
      C(26,h,15,bg,on?gold:c,3);
      u.tap(j?"phonesD":"phonesS",j?"耳機接差端 Δ":"耳機接和端 Σ",26,h,()=>[a,b,d,g,pol,s,split]);
    }
    u.tap("harmonics",split?"疊回合成波":"拆看基音與倍音",151,101,()=>[a,b,d,g,pol,jack,1-split]);
    W(211,101,split?"f | 2f":"f + 2f",ink,15);
    P(path(20,v=>at(110,217,12,Math.PI*(1+v))),gold,3);
    for(const i of [-1,1])R(107+11*i,214,6,12,gold);
    W(146,217,jack===1?"Σ":jack===-1?"Δ":"—",gold,18);
    W(226,217,pol>0?"B +":"B −",violet,17);
    u.tap("polarity","對調副本引線",268,217,()=>[a,b,d,g,-pol,jack,split]);
    const q=(n,r)=>at(394,114,r,n*tau/16-Math.PI/2),radius=12+10*g;
    for(let j=6;j>=1;j--)C(394,114,12+10*j,"none",j===g?violet:steel,1.5);
    for(let j=0;j<16;j++)L(...q(j,65),...q(j,72),dim,j%4?1:3);
    L(394,114,...q(d,radius),blue,3);C(394,114,4,blue);
    W(394,18,"T = "+T+" ms",mint);W(394,216,"G × "+g/4,violet);
    u.drag("phase","角度調延遲，半徑調增益",...q(d,radius),(x,y)=>
      [a,b,(Math.round(Math.atan2(x-394,114-y)*16/tau)+16)%16,rnd((Math.hypot(x-394,y-114)-12)/10,1,6),pol,jack,split],f(T*d/16)+" ms ×"+g/4);
    const pair=j=>f(lows[j])+" / "+f(highs[j]);
    return [!!jack&&clean(jack===1?0:1),"Δt "+f(T*d/16)+" ms · G "+g/4+(pol>0?" · B +":" · B −")+(split?" · f | 2f":" · f + 2f")+" · 低／高振幅 · Σ "+pair(0)+" · Δ "+pair(1)+" · 耳機 "+(jack===1?"Σ":jack===-1?"Δ":"—"),
      !clean(0)&&!clean(1)?g!==5?"比較兩個輸出的低音振幅。副本經過衰減再放大，振幅能和原波相等嗎？":
      "改變延遲時，看哪個輸出的低音振幅降到零。這段時間高音走了幾個週期？":
      "同一段時間，哪條波形重複的次數比較少？耳機接上那個輸出端。"];
  });

lab("electrostatic-induction","替未知電荷找另一半",
  "用電棒和地線讓 A 得到能中和右邊樣本的電荷。藍箭頭記下上次操作時導線內電子移動的方向。電棒移遠且地線斷開後，拖動 A 的插頭接通兩台，讓金箔一起合攏。",
  "靠近正棒時，電子移往頂球，負電箔片先合攏，正電箔片張得更開。接地時比較 ΔQ 與開角，先斷地再移棒才能留下與電棒相反的電荷。兩台接通後平分總電荷。",
  [0,0,0,1,0,0,0,0,0,-1,0],[["swap"],["rod",66,51],["earth"],["earth"],["rod",66,19],["lead",322,98]],([p,g,q,s,j,target,link,err,delta=0,first,second,note,parked=240],u)=>{
    // p is a calibrated induction setting, not a linear distance law.
    // q is the net charge in these units. In a linear capacitance model
    // the field-shielded leaves respond to q + s*p and relax on earthing.
    const angle=v=>{
      if(!v)return 0;
      let a=0,b=Math.PI/2;
      for(let i=0;i<18;i++){
        const t=(a+b)/2;
        if(Math.tan(t)*Math.sin(t)**2<.04*v*v)a=t;else b=t;
      }
      return (a+b)/2;
    };
    const degrees=v=>f(angle(v)*720/tau,1)+"°",sample=j<0?"B":"C";
    const sign=q=>q>0?"+":q<0?"−":"0";
    const scope=(x,name,v,reference=0)=>{
      R(x-68,124,136,86,"none",steel,10);
      R(x-63,120,126,8,steel,dim);R(x-61,207,122,6,steel);
      C(x,98,17,gold);L(x,114,x,143,gold,5);
      const end=(a,d)=>[x+d*56*Math.sin(a),143+56*Math.cos(a)];
      for(const d of [-1,1]){
        if(reference)L(x,143,...end(angle(reference),d),violet,2,true);
        L(x,143,...end(angle(v),d),gold,4);
      }
      W(x,226,name+"   "+degrees(v),ink,15);
    };
    const stick=(x,y,s)=>{
      R(x-39,y-9,78,18,s>0?red:blue,bg,6);
      for(let i=-1;i<=1;i++)if(i||u.phase!==1)W(x+23*i,y,sign(s),bg,16);
    };
    // The old slide and switch were independent. A notebook can reopen
    // either of them, but cannot cross into it after using the new carriage.
    const archive=first==null;
    if(!u.final&&archive)u.archive?.();
    if(!u.phase&&first===-1){
      u.legacy("rod","電棒距離滑座",(_,a)=>[rnd((a-19)/16,0,3),0,0,1,0,0,0,0,0]);
      u.legacy("earth","地線開關",()=>[0,1,0,1,0,0,0,0,0],"tap");
    }
    if(u.phase===1&&!archive){
      // Both windows use the depth the learner calibrated. The two side
      // catches carry paper labels only. Picking a label never changes
      // either charge, nor is a correct guess required to test the sample.
      const x=a=>a?240+114*a:parked,tag=a=>240+202*a,Y=h=>h>0?26:96;
      const at=(a,h)=>h?[tag(a),Y(h)]:[x(a),61];
      const opening=a=>Math.abs(a+1)*target,y=19+16*target;
      const recorded=v=>v<0?"—":degrees(v);
      L(126,61,354,61,steel,5);
      for(const a of [-1,1]){
        const v=j===a?opening(a):target;
        scope(x(a),a<0?"B":"C",v,target);
        L(x(a),61,x(a),y,dim,3);
        for(const h of [-1,1]){
          const c=j===a&&note===h?gold:dim;
          L(x(a),61,tag(a),Y(h),steel,3);
          C(tag(a),Y(h),18,bg,c,2.5);
          W(tag(a),Y(h),sign(h),c,23);
        }
        C(x(a),61,14,bg,violet,3);
        C(x(a),61,4,a<0?first<0?dim:mint:second<0?dim:mint);
      }
      if(note)L(x(j),y,...at(j,note),gold,3);
      stick(x(j),y,1);
      W(240,96,"α₀ "+degrees(target),violet,15);
      L(201,123,279,123,steel);
      for(const [name,v,b] of [["B₊",first,143],["C₊",second,166]])
        W(240,b,name+" "+recorded(v),v<0?dim:ink,15);
      W(240,200,note?sample+" ? "+sign(note):"± ?",gold,16);
      u.trace("compare","正棒測兩台，停在正負標籤上",...at(j,note),pts=>{
        const [a,b]=pts.at(-1);
        let which=0,label=0;
        for(const d of [-1,1]){
          if(Math.hypot(a-x(d),b-61)<=32||(a-240)*d>114&&b<=126)which=d;
          for(const h of [-1,1])if(Math.hypot(a-tag(d),b-Y(h))<=34){
            which=d;label=h;
          }
        }
        const read=(d,last)=>which===d||u.trail(pts,x(d),61,32)?opening(d):last;
        return [0,0,0,1,which,target,0,0,0,read(-1,first),read(1,second),label,which?240+114*which:clamp(a,178,302)];
      });
      return [false,"α₀ "+degrees(target)+" · B "+degrees(j===-1?0:target)+" · C "+degrees(j===1?2*target:target)+
        " · B₊ "+recorded(first)+" · C₊ "+recorded(second)+" · 初判 "+(note?sample+" "+sign(note):"—"),""];
    }
    if(u.phase===1){
      // A parked probe sits behind the screen. The two mechanical stops
      // reproduce the calibration height. The charge signs stay hidden.
      const y=19+16*target,x=240+114*j;
      L(126,y,354,y,steel,6);
      for(const a of [-1,1]){
        const v=target*(a+(j===a?1:0));
        scope(240+114*a,a<0?"B":"C",v,target);
        L(240+114*a,y-12,240+114*a,y+12,violet,3);
      }
      W(240,99,"α₀ "+degrees(target),violet,15);
      stick(x,y,1);
      u.drag("rod","正棒移到任一樣本上方",x,y,a=>[0,0,0,1,rnd((a-240)/114,-1,1),target,0,0],j?sample:"—");
      return [false,"α₀ "+degrees(target)+" · B "+degrees(j===-1?0:target)+" · C "+degrees(j===1?2*target:target),""];
    }
    const shared=(q+j*target)/2,local=link?shared:q+s*p;
    const y=19+16*p;
    scope(150,"A",local,u.final&&!link?target:!u.phase&&first>0?first:0);
    L(66,19,66,67,steel,5);
    for(let h=0;h<4;h++)L(52,19+16*h,81,19+16*h,dim,1.5);
    L(66,y,114,y,dim,5);
    stick(150,y,s);
    P([[133,98],[36,98],[36,126]],dim,2);
    L(36,126,g?36:59,167,g?mint:ink,3);
    for(const z of [126,167])socket(36,z,g?mint:gold,4);
    for(let h=0;h<3;h++)L(16+h*5,173+h*7,56-h*5,173+h*7,dim);
    // Change in A's net charge, in calibration units. A negative
    // increment means electrons entered A, from the left or the right.
    const flux=link?shared-q:delta,change=" · ΔQₐ "+(flux>0?"+":"")+f(flux);
    if(flux){
      const dir=flux*(link?1:-1)>0?1:-1,x=link?255:78;
      A(x-dir*32,link?84:98,x+dir*32,link?84:98,blue,4);
      W(x,115,"e⁻",blue,16);
    }
    if(!u.phase&&!archive){
      // A two-rail carriage. Vertical travel sets rod proximity. Crossing
      // the blade switches the ground *at the current height*. Intersect
      // each swept segment with the blade even on sparse keyboard strokes.
      // Thus lifting first and disconnecting first have different outcomes.
      const X=g=>g?418:302,Y=p=>54+41*p,level=y=>rnd((y-54)/41,0,3);
      function move(points){
        let h=p,earth=g,charge=q,neutral=Math.max(0,first),isolated=second;
        const sample=()=>{
          if(!earth&&!charge&&h)neutral=h;
          if(!earth&&charge<0&&!h)isolated=-charge;
        };
        for(let i=1;i<points.length;i++){
          const [x0,y0]=points[i-1],[x1,y1]=points[i],next=+(x1>=360);
          if(next!==earth){
            h=level(y0+(y1-y0)*(360-x0)/(x1-x0));
            if(earth)charge=-h;
            sample();
            earth=next;
            if(earth)charge=-h;
            sample();
          }
          h=level(y1);
          if(earth)charge=-h;
          sample();
        }
        return [h,earth,charge,1,0,0,0,0,charge-q,neutral,isolated];
      }
      const grip=[X(g),Y(p)];
      u.trace("induce","上下移棒，右接地、左斷地",...grip,move);
      u.drag("approach","電棒距離滑座",66,y,(_,a)=>move([grip,[X(g),Y(rnd((a-19)/16,0,3))]]),"p "+p);
      u.tap("ground","地線開關",36,146,()=>move([grip,[X(1-g),Y(p)]]));
      W(150,98,p||q?"−":"0",bg,19);
      if(local)for(const d of [-1,1])W(150+d*49,146,sign(local),local>0?red:blue,17);
      R(237,6,235,228,bg,steel,10);
      for(const side of [0,1]){
        W(X(side),23,side?"GND":"OFF",g===side?mint:dim,16);
        L(X(side),54,X(side),177,side?gold:dim,5);
      }
      L(360,40,360,188,dim,1.2,true);
      for(let h=0;h<4;h++){
        const y=Y(h);
        L(X(0),y,X(1),y,h===p?mint:steel,h===p?4:2);
        W(256,y,h,h===p?mint:dim,16);
        for(const side of [0,1])socket(X(side),y,side?gold:dim,6);
      }
      C(...grip,13,mint,ink,2);
      const keep=n=>n>0?degrees(n):"—";
      for(const [x,v,t] of [[302,first,"Q = 0"],[418,second,"Q < 0"]]){
        W(x,203,t,dim,15);W(x,222,keep(v),v>0?x===302?violet:gold:dim,16);
      }
      return [false,"A   Q "+(q<0?"< 0":"= 0")+" · α "+degrees(local)+" · "+(g?"GND":"OFF")+" · p "+p+change+
        " · 中性 "+keep(first)+" · 移遠後 "+keep(second),""];
    }
    if(!link){
      u.drag("rod","電棒距離滑座",66,y,(_,a)=>{
        const h=rnd((a-19)/16,0,3);
        return [h,g,g?-s*h:q,s,j,target,0,0,g?-s*h-q:0];
      },"p "+p);
      u.tap("earth","地線開關",36,146,()=>[p,1-g,g?q:-s*p,s,j,target,0,0,g?0:-s*p-q]);
    }
    if(!u.final){
      W(150,98,p||q?"−":"0",bg,19);
      R(240,20,224,185,bg,steel,9);
      W(352,45,"A    Q "+(q?"< 0":"= 0"),ink);
      W(352,79,"α   "+degrees(local),gold);
      L(255,101,449,101,steel);
      W(280,112,g?"GND":"OFF",g?mint:dim,15);
      // Purple is the initial neutral, isolated calibration. Repeating the
      // same approach while earthed closes the leaves despite a non-zero Q.
      const chart=(i,v)=>[280+48*i,169-45*angle(v)/angle(3)];
      P([0,1,2,3].map(i=>chart(i,i)),violet,2.5);
      L(270,169,435,169,dim,1.5);
      for(let i=0;i<4;i++){
        const x=280+48*i;
        C(...chart(i,i),4,violet);
        W(x,187,i,ink,15);
      }
      C(...chart(p,local),7,gold,bg,1.5);
      if(local)for(const d of [-1,1])W(150+d*49,146,sign(local),local>0?red:blue,17);
      return [false,"A   Q "+(q<0?"< 0":"= 0")+" · α "+degrees(local)+" · "+(g?"GND":"OFF")+" · p "+p+change,""];
    }
    scope(360,sample,link?shared:j*target);
    W(370,20,sample+"    "+degrees(target)+" → "+degrees((j+1)*target),violet,15);
    const kept=u.prior[1],prediction=kept?.[11];
    W(372,53,"p₊ = "+target,red,15);
    if(prediction)W(436,53,sample+" ? "+sign(prediction),gold,15);
    R(221,19,55,49,bg,steel,7);
    R(227,25,43,7,red);R(227,55,43,7,blue);
    L(167,98,190,98,dim,3);L(322,98,343,98,dim,3);
    for(const a of [190,322])socket(a,98,link?mint:gold,7);
    if(!link){
      P([[190,98],[220,114],[250,114],[278,97],[300,97]],dim,2);
      u.tap("swap","換另一種電棒",249,44,()=>[p,g,g?s*p:q,-s,j,target,0,0,g?s*p-q:0]);
      u.drag("lead","把插頭接到右邊樣本",190,98,(a,b)=>{
        const miss=Math.hypot(a-322,b-98)>32?1:g||p?2:0;
        return [p,g,q,s,j,target,+!miss,miss];
      });
    }else{
      L(190,98,322,98,mint,5);
      R(238,155,38,33,bg,steel,6);
      W(257,142,"↺",ink,19);
      u.tap("fresh","換同組樣本重試",257,172,()=>[0,0,0,s,j,target,0,0]);
    }
    const info=err===1?"對準右側接點":err===2?"先斷地線並移走電棒":link?"接通後":"原樣本";
    const charge=link?"":("A "+sign(q)+" · "+(g?"GND":"OFF")+ " · p "+(p?sign(s)+p:"0")+" · ");
    const record=prediction?" · B₊ "+degrees(kept[9])+" · C₊ "+degrees(kept[10])+
      " · 初判 "+sample+" "+sign(prediction)+(link&&!shared?" · 中和驗證 "+sample+" "+sign(-q):""):"";
    return [!!link&&shared===0,charge+sample+"  "+info+" "+degrees(link?shared:target)+" · A "+degrees(local)+change+record,
      link?"兩片金箔仍分開。換一組相同樣本，先比對連接前的開角，再檢查用哪種棒感應。":
      g?"接地時移走電棒，電荷可以沿地線流回去。想想哪個動作要先做。":
      "回想正棒靠近樣本時的開角。箔片的電子移向頂球後，箔片上的淨電荷量值是變大還是變小？"];
  });

lab("electric-heating","三秒熱印章",
  "改用半秒脈衝。拖印頭掃過紙上圓圈，每進一圈印半秒，停著不會重印。用滿 3 秒、共 18 J。首尾兩格要有印記且等熱，中央格更深。",
  "電阻相同時，發熱量正比於電壓平方乘通電時間。在 3 秒內分配兩個電壓的時間能控制總熱量，改變走紙路徑則會重新分配各格熱量。",
  [0,0,0,0,0],[["scan3",110,151,370,151,240,151],["scan6",240,151],["scan6",240,151]],([n,a,b,c,miss,swept=0,...order],u)=>{
    const q=[a,b,c],sum=a+b+c;
    // Prior three-stamp sheets keep their one-second contacts.
    const pulses=u.final&&(swept||!n&&!miss),limit=pulses?6:3;
    if(u.final&&!pulses)u.archive?.("每個印頭都是 3 Ω。拖任一印頭到一格，通電 1 秒，重印會累積熱量。三印共 18 J，首尾格等熱，中央格要比兩側深。",
      "一秒內發熱量與電壓平方成正比。相同的深色可以用一次強印或四次弱印做出來，但耗時不同。",null);
    R(38,89,404,119,bg,steel,9);
    for(const x of [46,434])for(let j=0;j<7;j++)C(x,100+16*j,3,steel);
    q.forEach((h,j)=>{
      const x=110+130*j;
      R(x-55,105,110,92,steel,dim);if(h)R(x-49,111,98,80,h>12?red:h===12?"#d27930":h>=6?"#ffb552":"#ffdf97");
      if(h)for(let t=0;t<5;t++){
        const px=x-36+18*t;
        L(px,116,px,131,h>9?red:gold,5);
        L(px,169,px,176,h>9?red:gold,5);
      }
      // Each mark is one 3 V exposure (3 J, or 1.5 J per half-pulse). A strong
      // pulse covers four marks. Repeated exposures fill the same scale.
      const scale=pulses?2:1;
      for(let n=0;n<h*scale/3;n++){
        const px=x-44+7.5*n/scale;
        L(px,182,px,190,bg,4/scale);
      }
      if(pulses)C(x,151,44,"none",h?bg:mint,1.7);
      if(pulses)W(x,222,"ABC"[j]+"   "+h+" J",ink,17);
      else{W(x,151,h+" J",h?bg:ink,20);W(x,222,"ABC"[j],ink,16);}
    });
    if(pulses){
      for(let j=0;j<6;j++){
        const id=order[j];
        C(185+j*22,72,9,id?(id>3?red:gold):steel,dim,1);
        if(id)W(185+j*22,72,"ABC"[(id-1)%3],bg,12);
      }
    }else for(let j=0;j<3;j++)C(218+22*j,71,5,j<n?mint:steel,dim,1.5);
    for(const [x,v,k] of [[130,3,"low"],[350,6,"high"]]){
      R(x-42,56,84,13,v===3?gold:red);L(x,54,x,42,dim,7);W(x+69,35,v+" V");
      S(x-38,77,x+38,77,10,4,v===3?gold:red);
      for(const p of [-1,1])C(x+36*p,62,3,steel);
      const stamp=(px,py)=>{
        const j=rnd((px-110)/130,0,2);
        if(Math.abs(px-110-130*j)>61||Math.abs(py-151)>53)return [n,...q,1];
        const next=q.slice();next[j]+=v*v/3;
        return [n+1,...next,0];
      };
      if(!pulses)u.drag(k,v+" V "+"印頭",x,33,n===3?null:stamp,v+" V");
      else{
        if(!swept)u.legacy(k,v+" V "+"印頭",stamp);
        // A detent fires a single half-second pulse on entry. Intersect
        // each entire segment so fast drags and keyboard traces agree.
        u.trace("scan"+v,v+" V · 0.5 s",x,33,n===6?null:points=>{
          const next=q.slice(),seq=order.slice(),hot=[false,false,false];
          for(let i=1;i<points.length&&seq.length<6;i++){
            const [px,py]=points[i-1],end=points[i];
            for(const j of px<end[0]?[0,1,2]:[2,1,0]){
              const cx=110+130*j;
              if(Math.hypot(px-cx,py-151)>52)hot[j]=false;
              if(hot[j]||!u.trail([[px,py],end],cx,151,44))continue;
              hot[j]=true;
              next[j]+=v*v/6;seq.push(j+(v===3?1:4));
              if(seq.length===6)break;
            }
          }
          return [seq.length,...next,+(seq.length===n),1,...seq];
        });
      }
    }
    u.btn("clear","換新紙",n||miss?()=>[0,0,0,0,0]:null);
    return [n===limit&&sum===18&&a===c&&b>a&&a>0,"Q = "+sum+" J   ·   "+(pulses?n/2:n)+" s   ·   "+q.join(" / ")+" J",
      miss?"要把上方的印頭拖到紙格內才會加熱。":
      pulses?sum>18?"熱量已超出，換新紙。從前一張紙算算強印半秒相當於幾次弱印。":n===6?"先用總熱量檢查兩個印頭各用了多久，再用紙邊的字母檢查經過哪些格。":"掃過一排也會印到中間。要跳過某一格，可以從紙外繞過去。":
      n===3?"查看三格各自的熱量。換新紙後，試把強印移到另一格。":
      "同一格上重印，別格就可能來不及印。"];
  });

lab("household-circuit","三格用電排班",
  "兩排迴路各限 10 A，表上已有其他負載。拖插頭到起始格，第三格後接第一格。A 連開兩格，B 一格。C 改用快熱模式，首格 5 A，接著兩格各 2 A，怎麼排才不跳電？排好後，點選六格中電流最大的一格。",
  "同一迴路的電流相加。剛才 A、B 合用就超過 10 A。C 平均仍是 3 A，但快熱的第一格要 5 A。先找連續兩格能讓 A 再取 6 A 的迴路，再讓 C 的高峰避開 B。兩種排法都能供電。每次移動插頭，最大電流的那格都可能換，所以要在排定後再量。",
  [0],[["plugC",337,176],["plugA",429,74],["plugB",245,176],["read0"]],([m,...q],u)=>{
    let i=0,ok=true;
    const amps=b=>(b&1?6:0)+(b&2?5:0)+(b&4?3:0);
    // The two rows are independent simulated branches. Each patch chooses
    // both a timer and the supply, so the overload is local to one cell.
    if(u.final&&(m===-1||(!m&&!q.length))){
      const pos=[0,1,2].map(i=>q[i]??-1),fixed=[4,6,3,2,4,7],loads=fixed.slice(),lit=loads.map(()=>0);
      const profile=[[6,6],[5],[5,2,2]],colors=[gold,blue,violet];
      const parts=fixed.map(a=>[a,0,0,0]);
      pos.forEach((start,j)=>{
        if(start<0)return;
        profile[j].forEach((amps,i)=>{
          const cell=3*Math.floor(start/3)+(start+i)%3;
          loads[cell]+=amps;lit[cell]|=1<<j;
          parts[cell][j+1]=amps;
        });
      });
      const occupied=pos.filter(i=>i>=0).length,trip=loads.findIndex(n=>n>10);
      // A reading only counts for the schedule it was taken on: any plug move
      // returns it to 0. It names cell n+1 and must be a largest-current cell.
      const probe=q[3]??0,peak=Math.max(...loads),read=q.length===3||probe>0&&loads[probe-1]===peak;
      W(85,20,"A + B = "+amps(u.prior[0]?.[0]??3)+" A",red,15);
      L(149,8,149,24,ink,2);W(176,16,"10 A",ink,15);
      for(let j=0;j<3;j++){
        const label="ABC"[j],y=62+68*j,c=colors[j],v=pos[j];
        R(10,y-25,136,51,bg,steel,8);
        W(53,y-10,label+" "+(j===2?"5·2·2":profile[j][0])+" A",c,j===2?15:16);
        profile[j].forEach((v,h)=>R(47+(h-(profile[j].length-1)/2)*14,y+19-v*2.5,10,v*2.5,c,"none",1));
        L(87,y,117,y,dim,6);socket(116,y,c);
        if(v>=0){
          L(125,y,142,y,c,3);
          W(162,y,(v<3?"I":"II")+"·"+(v%3+1),c,14);
        }
        // Keep the patch lead on its rack so no two grips can overlap.
        // Saved schedules moved the plugs with "timer" and had no reading. They
        // still replay (three slots, no reading needed); live plugs are "plug".
        const move=old=>(x,z)=>{
          const next=pos.slice();
          if(x<148)next[j]=-1;
          else if(x>199&&z>=28&&z<=224)
            next[j]=rnd((x-245)/92,0,2)+(z<125?0:3);
          return old?[-1,...next]:[-1,...next,0];
        };
        u.drag("plug"+label,["A · 連開兩格","B · 開一格","C · 快熱三格"][j],116,y,move(false));
        u.legacy("timer"+label,label,move(true));
        if(!m){
          u.legacy("a"+j,label,()=>[1<<j],"tap");
          u.legacy("cam"+j,label+" · "+profile[j].length+" 格",(x,t)=>{
            if(x<214||x>448||Math.abs(t-(55+64*j))>31)return [0];
            const start=rnd((x-252)/76,0,2);
            const next=[0,1,2].map(h=>(h-start+3)%3<profile[j].length?1<<j:0);
            while(!next.at(-1))next.pop();
            return [1<<j,...next];
          });
        }
      }
      if(!m){
        u.legacy("next","排入一格",null,"btn");u.legacy("undo","撤回一格",null,"btn");
      }
      for(let h=0;h<3;h++)W(245+92*h,16,h+1,ink,16);
      for(let n=0;n<6;n++){
        const x=245+92*(n%3),y=n<3?74:176,a=loads[n],c=a>10?red:a===10?gold:mint;
        if(!(n%3))W(191,y,n?"II":"I",ink,17);
        R(x-41,y-44,82,88,bg,c,9);
        W(x,y-26,a+" A",c,18);
        u.tap("read"+n,(n<3?"I":"II")+"·"+(n%3+1)+" 量測",x,y,()=>[-1,...pos,n+1]);
        if(probe===n+1)C(x+31,y-30,5,ink,"none");
        // All six strips have the same 0–24 A range. Even a 7+6+5+5 A
        // collision fits, and the pale tick stays at 10 A as plugs move.
        let left=x-36;
        R(left,y-10,72,14,steel,"none",1);
        parts[n].forEach((v,j)=>{
          if(!v)return;
          R(left,y-10,3*v,14,j?colors[j-1]:dim,"none",0);
          if(j)L(left,y-10,left,y+4,bg,1);
          left+=3*v;
        });
        L(x-6,y-13,x-6,y+7,bg,4);L(x-6,y-13,x-6,y+7,ink,2);
        for(let j=0;j<3;j++){
          const on=lit[n]&(1<<j),p=x+23*(j-1);
          C(p,y+24,10,on?colors[j]:steel,pos[j]===n?ink:"none");
          W(p,y+24,"ABC"[j],on?bg:dim,13);
        }
      }
      const note=trip<0?"":" · "+(trip<3?"I":"II")+" · "+(trip%3+1)+" → "+loads[trip]+" A > 10 A";
      return [occupied===3&&trip<0&&read,
        "I  "+loads.slice(0,3).join(" / ")+" A  ·  II  "+loads.slice(3).join(" / ")+" A  ·  "+occupied+"/3"+note+
          (probe?" · "+(probe<4?"I":"II")+"·"+((probe-1)%3+1)+" = "+loads[probe-1]+" A":""),
        occupied===3&&trip<0?read?"這格是六格中電流最大的一格，仍在 10 A 內。":
          probe?"你量的這格不是最大電流。逐格比較六個讀值，再點最大的那一格。":
          "排班已安全。點選六格中電流最大的一格，量出它離 10 A 還差多少。":
        trip<0?"上排、下排各有自己的斷路器。橫向看同一排，哪兩格能再加 6 A？拖回左側可拔下插頭。":
        lit[trip]&4?"紅框內有 C。把快熱的第一格移開，或換到另一排，後兩格還各有 2 A 的餘裕嗎？":
        "紅框顯示這一格的預計電流。比較另一排的餘裕，或讓同一排的負載在不同時段運轉。"];
    }
    [6,5,3].forEach((v,j)=>{
      const y=55+64*j,b=1<<j;
      if(m&b)i+=v;
      R(17,y-23,67,46,bg,m&b?mint:steel,10);
      if(!j){
        R(31,y-9,32,24,steel,dim,8);
        P([[31,y],[22,y-11],[34,y-6]],dim,2);
        R(61,y-7,13,17,"none",dim);
        L(37,y-14,57,y-14,dim,4);
      }else if(j===1){
        R(24,y-12,51,29,steel,red,9);
        for(let k=-1;k<=0;k++)L(32,y+9*k,69,y+9*k,m&b?red:bg,4);
      }else for(const r of [9,14,19])C(50,y,r,"none",m&b?red:dim);
      u.tap("a"+j,"ABC"[j],55,y,()=>[m^b,...q]);
      part(136,y,"ABC"[j]+" "+v+" A",m&b?gold:dim,74);
      if(u.final){
        // A mechanical time switch closes adjacent contacts on a repeating
        // three-position drum. Moving a cam replaces just that appliance's row.
        const count=[2,1,3][j];
        for(let k=0;k<count;k++)C(197+(k-(count-1)/2)*10,y-23,3.5,gold);
        L(173,y,215,y,steel,4);
        u.drag("cam"+j,"ABC"[j]+" · "+count+" 格",197,y,(x,t)=>{
          if(x<214||x>448||Math.abs(t-y)>31)return [m,...q];
          const start=rnd((x-252)/76,0,2);
          const next=[0,1,2].map(h=>(q[h]&~b)|((h-start+3)%3<count?b:0));
          const trip=next.find(bits=>amps(bits)>10);
          if(trip)return [trip,...q];
          while(next.length&&!next.at(-1))next.pop();
          return [next[start],...next];
        });
      }
      for(let h=0;h<3;h++){
        R(222+h*76,y-19,60,38,(q[h]&b)?mint:steel,h===q.length?gold:"none");
        if(!j)W(252+76*h,18,q[h]?amps(q[h])+" A":h+1,h===q.length?gold:dim,16);
        if(h<q.length)W(252+76*h,y,q[h]&b?"✓":"–",q[h]&b?bg:dim);
      }
      ok=ok&&q.filter(n=>n&b).length===[2,1,3][j];
    });
    bar(84,219,310,i/14,i>10?red:mint);
    L(84+3100/14,209,84+3100/14,231,gold,3);
    W(429,219,"10 A",gold,14);
    u.btn("next","排入一格",i&&i<=10&&q.length<3?()=>[m,...q,m]:null);
    u.btn("undo","撤回一格",q.length?()=>[m,...q.slice(0,-1)]:null);
    return [ok,"I = "+i+" A   ·   "+q.filter(Boolean).length+"/3"+(u.final&&i>10?" · 超載，排班未變":""),
      i>10?"紅色是剛試的組合。移開另一台的插銷，讓大負載在不同時段啟動。":"上方是各格的總電流。插銷上的金點數代表連開幾格，第三格之後接回第一格。"];
  });

lab("rlc-resonance","收進側帶，擋住鄰台",
  "在你剛量的那側加入鄰台干擾。把藍色介電片推入電容器，讓峰值對準 1590 Hz（±20 Hz），調串阻讓兩個綠色側帶各保留至少 50% 功率，紅色鄰台最多 10%。百分比都以本次共振功率為準。",
  "同一輸入電壓下，電阻的耗散功率比等於電流振幅比的平方。半功率點的電流相位差為 ±45°。串聯電路的峰位由 LC 決定，頻寬為 R/(2πL)。過窄會切掉側帶，過寬會放進鄰台。",
  [0,24,50,1450],[["blade",320,23],["r",200,213]],([n,r,k,hz,cap],u)=>{
    const c=cap??[.68,1,1.5][n],p=1/(tau*Math.sqrt(.01*c*1e-6)),level=k/100;
    const react=q=>tau*.01*q-1e6/(tau*q*c),gain=q=>r/Math.hypot(r,react(q));
    const gap=r*Math.sqrt(1/level**2-1)/(tau*.01),mid=Math.hypot(p,gap/2);
    const half=Math.abs(level**2-.5)<.01,low=hz<1/(tau*Math.sqrt(.01*.68e-6));
    const x=q=>u.final?44+(q-850)*240/1800:68+(q-850)/5;
    const y=v=>157-(u.final?104:120)*v,top=y(1);
    cart(x(850),top,x(2650),157);
    if(u.final)L(x(1590),top-8,x(1590),157,gold,2,true);
    P(path(300,t=>[x(850+1800*t),y(gain(850+1800*t))]),blue,3);
    L(u.final?37:29,y(level),x(2650),y(level),half?mint:dim,2,true);
    for(const q of [mid-gap/2,mid+gap/2])if(q>=850&&q<=2650){
      C(x(q),y(level),4,mint);
      L(x(q),y(level),x(q),157,mint,1,true);
    }
    for(const q of [900,1300,1700,2100,2500]){
      L(x(q),157,x(q),163,dim,2);W(x(q),176,q,dim,14);
    }
    if(!u.final){
      // Independent controls. The horizontal rule measures amplitude, while
      // the oscillator samples the actual current and its signed phase.
      const ticks=[40,45,50,55,60,65,100/Math.SQRT2,75,80,85,90,95];
      for(const q of ticks)L(49,y(q/100),61,y(q/100),dim);
      const a=gain(hz),phase=Math.atan2(-react(hz),r)*360/tau,h=x(hz);
      L(h,top,h,157,gold,2);
      C(h,y(a),5,gold,bg);
      W(95,17,"I/I₀  "+f(level,3),mint);
      W(240,17,"P/P₀  "+f(level**2,3),mint);
      W(389,17,"φ  "+(phase>0?"+":"")+f(phase,1)+"°",gold);
      W(29,216,"Hz",dim);
      L(68,213,428,213,steel,6);
      for(let q=850;q<=2650;q+=50)L(x(q),202,x(q),q%100?207:210,dim,1);
      R(h-6,204,12,18,gold,bg,3);
      u.drag("level","振幅讀尺",29,y(level),(_,b)=>{
        const next=ticks.reduce((v,t)=>Math.abs(b-y(t/100))<Math.abs(b-y(v/100))?t:v);
        return [n,r,next,hz];
      });
      u.drag("probe","掃頻訊號源",h,213,p=>[n,r,k,850+10*rnd((p-68)/2,0,180)]);
      return [false,"P/P₀ "+f(100*level**2,1)+"% · "+f(gap,1)+" Hz   |   "+hz+" Hz · "+f(100*a*a,1)+"% · φ "+(phase>0?"+":"")+f(phase,1)+"°",""];
    }
    // A low-side and a high-side calibration lead to different stations.
    // Both sidebands must survive. A bandwidth alone cannot certify this.
    const signals=low?[1500,1680,1300]:[1530,1650,1840];
    const power=signals.map(q=>gain(q)**2);
    // The covered and uncovered plate areas act as capacitors in
    // parallel. Travel therefore sets the capacitance linearly.
    const travel=(c-.68)/.82,tip=236+216*travel;
    W(65,23,"f₀ "+f(p,1)+" Hz",gold,15);
    W(165,23,f(c,2)+" μF",blue,16);
    for(const y of [10,36])L(231,y,458,y,steel,5);
    if(tip>236)R(236,15,tip-236,16,"#245978",blue,1);
    for(let i=0;i<=20;i++)L(236+10.8*i,34,236+10.8*i,i%5?30:26,dim,1);
    if(!cap)u.legacy("c","更換電容",()=>[(n+1)%3,r,k,hz],"tap");
    u.drag("blade","插入電容器的介電片",tip,23,x=>[n,r,k,hz,(68+rnd((x-236)*82/216,0,82))/100]);
    W(20,93,"I",blue);W(19,172,"Hz",dim,13);
    for(const [i,q] of signals.entries()){
      const a=gain(q),t=i===2?.1:.5,z=57+46*i,color=i===2?red:mint;
      L(x(q),157,x(q),y(a),color,1.7,true);C(x(q),y(a),4,color,bg,1.5);
      W(347,z,q+" Hz",color,14);W(430,z,f(100*power[i],1)+"%",ink,14);
      bar(314,z+17,143,power[i],color);
      L(314+143*t,z+7,314+143*t,z+27,ink,2);
    }
    L(68,213,380,213,steel,6);
    for(let j=2;j<=28;j++)L(44+12*j,j%5?203:198,44+12*j,218,dim,1.4);
    R(38+12*r,204,12,18,gold,bg,2);W(430,213,r+" Ω");
    u.drag("r","串聯電阻",44+12*r,213,p=>[n,rnd((p-44)/12,2,28),k,hz,...(cap?[cap]:[])]);
    const tuned=Math.abs(p-1590)<=20,keep=Math.min(power[0],power[1])>=.5,block=power[2]<=.1;
    return [tuned&&keep&&block,"C "+c+" μF · R "+r+" Ω · Δf "+f(gap,1)+" Hz · "+signals.map((h,j)=>h+" Hz "+f(100*power[j],1)+"%").join(" / "),
      !tuned?"比較藍色峰頂和金色載波線。插入越深，兩板間的電容越大，峰位往哪裡移？":
      !keep?"至少一個側帶落到半功率尺下方。把兩個交點拉遠一些，觀察紅條。":"鄰台超過白色門檻。試著縮窄頻寬，同時保住兩個側帶。"];
  });

lab("voltage-divider","夜燈的亮暗邏輯",
  "讓夜燈在遮光 5 格時亮起，回拉到 2 格才熄滅，避免薄雲一過就閃爍。交換上下臂、選電阻、拖動滑鈕調比較器的回差。往返掃過遮片，記錄亮、滅各是第幾格。改電路後請重測。",
  "比較器有兩道門檻。電壓高於 3 V 加上設定值時開燈，低於 3 V 減去設定值時關燈。兩者之間保留原狀。同一格遮光量，來回的燈況可以不同。",
  [0,4,0,0],[["swap"],["band",204,146],["r",181,206],["sweep",407,127],["sweep",279,127]],([s,r,j,prev,w,light,lit,dimmed],u)=>{
    const live=u.final&&w!=null;
    if(u.final&&!live)u.archive?.("交換上下臂，調固定電阻。讓遮住 4 格時電壓恰好 3 V、燈仍熄滅。再把遮片往右加 1 格，讓燈亮起。","比較器只讀電壓，夜燈另有電源。光敏電阻被遮住時阻值增加。若把它接在下臂，遮片越往右推，輸出電壓就越高。",null);
    const l=1+2*j,v=5*(s?l:r)/(l+r),on=live?light:v>3;
    // Compare exact integer cross-products. The strip travels through
    // every detent, even if one gesture jumps from full light to shade.
    const trigger=(a,b,c,d,was)=>{
      const n=1+2*c,t=50*(a?n:b);
      return t>(30+d)*(n+b)?1:t<(30-d)*(n+b)?0:was;
    };
    const reset=(a,b,d)=>a===s&&b===r&&d===w?[s,r,j,prev,w,light,lit,dimmed]:[a,b,j,0,d,trigger(a,b,j,d,light),-1,-1];
    L(110,25,110,164);L(110,94,222,94);part(110,50,(s?r:l)+" kΩ",s?gold:blue);
    part(110,141,(s?l:r)+" kΩ",s?blue:gold);W(44,27,"5 V");W(44,166,"0 V");
    for(const h of [25,94,164])socket(110,h,mint,5);
    R(255,52,209,64,bg,steel,8);
    // An ideal comparator senses the divider without loading it. The
    // lamp is driven by its output instead of drawing divider current.
    P([[145,72],[145,116],[190,94]],gold,2,bg,true);
    W(162,94,live?"±":">3",gold,15);
    bulb(222,94,on);W(354,31,"LDR "+l+" kΩ",blue);
    for(let i=0;i<12;i++)R(263+16*i,60,14,50,i<j?steel:gold);
    const h=s?141:50;
    for(const off of [0,11])A(51+off,h-10,69+off,h+5,j===12?dim:gold,2);
    if(j)R(263,58,16*j,54,steel,dim);
    L(263,127,455,127);for(let i=0;i<=12;i++)L(263+i*16,117,263+i*16,139,dim);
    W(359,151,j+" / 12",blue);
    const move=x=>[s,r,rnd((x-263)/16,0,12),v];
    if(!u.final){
      u.legacy("shade","滑動遮光片",move);
      u.drag("sweep","滑動遮光片",263+j*16,127,x=>[...move(x),1,0,-1,-1],j+" / 12");
    }else if(live){
      L(162,146,246,146,steel,5);
      for(let i=0;i<=4;i++)L(162+21*i,138,162+21*i,154,dim,2);
      W(204,173,"±"+w/10+" V",gold,15);
      u.drag("band","比較器回差調節",141+21*w,146,x=>reset(s,r,rnd((x-141)/21,1,5)),"±"+w/10+" V");
      for(const [n,c] of [[lit,mint],[dimmed,violet]])if(n>=0)R(257+16*n,c===mint?51:108,12,9,c,bg,2);
      u.drag("sweep","滑動遮光片",263+j*16,127,x=>{
        const to=move(x)[2],d=Math.sign(to-j);
        let a=light,b=lit,c=dimmed;
        for(let i=j;i!==to;){
          i+=d;
          const z=trigger(s,r,i,w,a);
          if(a!==z){if(z)b=i;else c=i;}
          a=z;
        }
        return [s,r,to,v,w,a,b,c];
      },j+" / 12");
    }else u.drag("shade","滑動遮光片",263+j*16,127,move,j+" / 12");
    if(u.final){
      L(198,30,198,61,steel,5);L(181,46,215,46,steel,5);
      u.tap("swap","交換上下臂",198,46,()=>live?reset(1-s,r,w):[1-s,r,j,0]);
      // Yellow is 3 V. The old sample is hollow so an exact threshold
      // can be distinguished from either side even on a monochrome display.
      L(263,177,455,177,steel,5);
      for(let t=0;t<=5;t++)L(263+38.4*t,171,263+38.4*t,184,dim,1.4);
      const voltage=z=>263+38.4*z;
      if(prev)C(voltage(prev),177,8,"none",violet,2.5);
      if(live)R(voltage(3-w/10),169,7.68*w,16,"none",gold,2);
      else L(voltage(3),166,voltage(3),188,gold,2.5);
      C(voltage(v),177,5,on?mint:blue,bg,1.5);
      for(let n=0;n<9;n++)L(53+32*n,199,53+32*n,213,dim);
      L(53,206,309,206,dim,4);W(383,206,r+" kΩ",gold);
      u.drag("r","固定電阻",21+r*32,206,x=>live?reset(s,rnd((x-21)/32,1,9),w):[s,rnd((x-21)/32,1,9),j,0],r+" kΩ");
    }
    if(live){
      const mark=x=>x<0?"—":x;
      return [s&&lit===5&&dimmed===2,
        f(v,3)+" V · "+(on?"ON":"OFF")+" · "+f(3-w/10)+" / "+f(3+w/10)+" V · ON "+mark(lit)+" · OFF "+mark(dimmed),
        !s?"越暗反而越早熄燈。遮住時，下臂分到的電壓要升還是降？":
        lit<0||dimmed<0?"把遮片往返掃過兩道門檻。亮滅的格數會留在遮片上下兩側。":
        dimmed>2?"回拉時太早熄燈。試著加大門檻間距，看亮和滅的兩個記號如何分開。":
        "固定門檻間距，只改上臂電阻。再掃一次，兩個記號是否一起移動？"];
    }
    return [s&&r===6&&prev===3&&j===5&&on,(prev?f(prev)+" → ":"")+f(v)+" V    ·    "+(on?"ON":"OFF"),
      !s?"先看光敏電阻分到的電壓，輸出在下臂。":
      j===4&&v===3?"保持電阻，將遮片再向右推一格。":
      "先把遮片移到第 4 格，再調固定電阻。最後要留下遮片的兩次讀數。"];
  });

// Each trial starts with an empty capacitor. Both switch positions use
// the same time constant. A comparator lights at V >= threshold.
function doublePress(rc,gap){
  const decay=Math.exp(-1/rc),first=9*(1-decay),left=first*Math.exp(-gap/rc);
  return [first,left,first+decay*left];
}
lab("rc-timer","只在快速連按時亮燈",
  "每組從 0 V 起，兩次各接通 9 V 一秒。調 τ 和門檻，讓空檔 0.5～1 秒的第二次才亮，2～3 秒的兩次都不亮。試按會在第二峰留下圓環。請各測最容易出錯的一組。改 τ 或門檻要重測。",
  "殘壓越低，第二峰越低。要讓所有快連按都亮，門檻不能高於最低的快連按峰值。又要讓慢連按都不亮，門檻必須高於最高的慢連按峰值。兩排記錄只保留各段已測中最接近失敗的一筆。",
  [1.5,2,0,0,0],[["rc",164,207],["level"],["test"],["gap",228,36],["test"]],([rc,gap,held,level,seen],u)=>{
    const [v,rem,peak]=doublePress(rc,gap),threshold=4+level/2,until=1+gap;
    const x=t=>48+60*t,y=a=>160-14*a,limit=u.final?threshold:2;
    R(36,20,324,32,bg,steel,8);
    for(let n=0;n<=20;n++)L(x(n/4),27,x(n/4),n%4?30:44,n%4?steel:dim,1);
    for(const [a,c] of [[0,mint],[until,blue]]){
      R(x(a),27,60,18,c);
      for(let i=1;i<4;i++)L(x(a)+15*i,28,x(a)+15*i,32,bg,1);
    }
    W(78,36,"9 V",bg,14);
    L(48,160,348,160,dim);L(48,60,48,160,dim);
    for(let n=0;n<=5;n++){
      L(x(n),58,x(n),160,steel,1,true);W(x(n),178,n+" s",dim,15);
    }
    for(let h=2;h<7;h+=2){
      L(48,y(h),348,y(h),steel,1);W(23,y(h),h+" V",dim,15);
    }
    L(48,y(limit),348,y(limit),gold,2,true);
    const seg=(t,dt,b,start,c)=>dt&&P(path(32,d=>[x(t+dt*d),y(b+(start-b)*Math.exp(-dt*d/rc))]),c,3);
    seg(0,1,9,0,mint);seg(1,gap,0,v,dim);seg(until,1,9,rem,blue);seg(until+1,3-gap,0,peak,dim);
    L(x(until),45,x(until),y(rem),blue,1,true);
    L(x(until+1),45,x(until+1),y(peak),blue,1,true);
    for(const [t,a,c] of [[1,v,mint],[until,rem,ink],[until+1,peak,blue]])C(x(t),y(a),4,c);
    const adjust=(r,t)=>[r,t,r===rc?held:0,level,r===rc?seen:0];
    u.drag("gap","第二次按鍵的起點",x(until),36,a=>adjust(rc,rnd((a-108)/15,2,12)/4),gap+" s");
    L(88,207,278,207,steel,5);
    for(let j=0;j<=10;j++)L(88+j*19,201,88+j*19,213,dim);
    W(40,211,"τ / s",mint);
    for(let j=0;j<=2;j++)W(88+76*j,231,j+1,dim,13);
    W(322,211,rc+" s",mint,15);
    u.drag("rc","時間常數",88+76*(rc-1),207,a=>adjust(1+rnd((a-88)/19,0,10)/4,gap),rc+" s");
    const read="τ "+rc+" s · Δt "+gap+" s · "+[v,rem,peak].map(t=>f(t)).join(" → ")+" V";
    R(367,16,106,208,bg,steel,11);
    W(420,35,"Δt "+gap+" s",blue,15);
    if(!u.final){
      const saved=held?doublePress(rc,held)[1]:0;
      W(420,75,"2 V",gold,17);L(378,95,462,95,steel);
      W(420,119,"① "+(held?held+" s":"—"),violet,15);W(420,142,held?f(saved)+" V":"—",violet,17);
      W(420,174,"② "+gap+" s",ink,15);W(420,197,f(rem)+" V",ink,17);
      if(held){
        L(x(1+held),160,x(1+held),y(saved),violet,1,true);
        C(x(1+held),y(saved),6,"none",violet,2);
      }
      u.tap("hold","留下殘壓讀數",x(until),y(rem),()=>[rc,gap,gap,level,0]);
      return [false,read+" · ① "+(held?held+" s / "+f(saved)+" V":"—")+" · ② "+f(rem)+" V","比較相鄰兩格的殘壓。"];
    }
    // 0 = no trial, 1 = dark, 2 = lit on the second press, 3 = premature.
    const measured=t=>seen&(1<<(4*t-2))?v>=threshold?3:doublePress(rc,t)[2]>=threshold?2:1:0;
    const result=v>=threshold?3:peak>=threshold?2:1,short=measured(1),long=measured(2);
    const tested=[0,1,2,3,4,5,6,7,8,9,10].map(i=>.5+.25*i).filter(measured);
    const hardest=[tested.filter(t=>t<=1).at(-1),tested.find(t=>t>=2)];
    for(const t of tested){
      const flag=measured(t),c=[dim,blue,mint,red][flag];
      C(x(1+t),52,3.4,c,ink,1);
      C(x(2+t),y(doublePress(rc,t)[2]),6,"none",c,2);
    }
    const status=n=>["—","不亮","第二次亮","第一次亮"][n];
    const color=n=>[dim,blue,mint,red][n];
    W(398,71,threshold+" V",gold,16);
    for(let j=0;j<3;j++)C(382+j*16,88,3,j===level?gold:steel);
    u.tap("level","切換亮燈門檻",449,72,()=>[rc,gap,0,(level+1)%3,0]);
    for(const [i,t] of hardest.entries()){
      const n=t?measured(t):0;
      W(403,116+33*i,t?t+" s":i?"2–3":"0.5–1",dim,14);
      W(448,116+33*i,["—","○","②","①"][n],color(n),19);
    }
    L(379,167,461,167,steel);
    bulb(398,195,measured(gap)>1,!measured(gap)?dim:result===3?red:gold);
    u.tap("test","試按一組並記錄",449,195,()=>[rc,gap,0,level,seen|(1<<(4*gap-2))]);
    const passed=short===2&&long===1;
    const trace=t=>t?t+" s "+f(doublePress(rc,t)[2],3)+" V "+status(measured(t)):"—";
    return [passed,read+" · 門檻 "+threshold+" V · 本次 "+status(measured(gap))+" · 0.5–1 s  "+trace(hardest[0])+" · 2–3 s  "+trace(hardest[1]),
      !measured(gap)?"曲線是預估，按試按鍵才會記錄。比較各次圓環的高度和金色門檻線。":
      result===3?"第一次就越過門檻。要把門檻提高，還是讓電容充慢一點？":
      short===1?"快連按的第二次峰值仍低於門檻。調整門檻或時間常數後，兩組都要重測。":
      long===2?"慢連按也觸發了燈。比較兩組的第二次峰值，哪個門檻能分開它們？":
      "快連按挑殘壓最低的那組，慢連按挑殘壓最高的那組。兩次都用同一組元件試按。"];
  });

lab("electrolysis","電鍍轉盤的兩種電量",
  "A、B 鍍面為 1、3 cm²，已有 3、1 份銅。保持兩件總銅量並讓鍍層同厚。可輪流鍍，或把備用工件拖到左側取代銅電極。比較電源通過的電量。",
  "厚度取決於每單位面積的銅量。兩工件同槽時，同一股電流在一邊溶銅、另一邊鍍銅。電源通過一次 300 C，兩工件各有 300 C 的反應，和分開操作有何差別？",
  [0,1,0,0,0,0],[["pair",52,103],["step"],["step"]],([i,s,qa,qb,absA,absB,pair=0,shared=0],u)=>{
    // qa/qb are signed charges in coulombs, positive for plating. The two
    // absolute totals cannot be reconstructed by taking |qa| + |qb|.
    const a=(u.final?3:0)+qa/300,b=(u.final?1:0)+qb/300,current=i?b:a;
    const dose=300*63500/(2*96485),thickness=(n,area)=>n*dose*10/(8.96*area);
    // With the two workpieces facing each other one pulse drives BOTH
    // half-reactions. Count supply charge once, cumulative electrode
    // throughput separately, including any previously unpaired pulses.
    const pass=absA+absB-shared,q=qa+qb,other=i?a:b;
    const can=current+s>=0&&current+s<=6&&(!pair||other-s>=0&&other-s<=6);
    const mode=(p=pair,h=shared)=>p||h?[p,h]:[];
    const signed=z=>(z>0?"+":"")+z,cu="#e5966e";
    const active=i?"B":"A";
    // Only the submerged workpiece contacts the supply. Both thickness
    // gauges show a cross section after its latest 300 C pulse.
    P([[17,78],[17,195],[259,195],[259,78]],dim,4);
    R(22,107,232,83,"#133754",blue,3);
    P(path(54,t=>[23+230*t,108+1.7*Math.sin(6*t*tau+u.t*tau)]),blue,1.5);
    P([[52,94],[52,34],[213,34],[213,94]],dim,3);
    R(87,13,92,42,bg,steel,9);
    for(const d of [-1,1])C(133+33*d,34,6,d*s>0?blue:red);
    W(33,34,s>0?"+":"−",s>0?red:blue,19);
    W(233,34,s>0?"−":"+",s>0?blue:red,19);
    if(pair){
      const w=i?18:54;
      R(52-w/2,76,w,101,"#58778c",dim,2);
      if(other)R(52-w/2,113,w,63,cu);
      W(52,63,i?"A":"B",gold,18);
    }else{
      R(40,76,24,101,cu,dim,2);
      W(52,63,"Cu",cu);
    }
    if(u.final){
      R(302,201,148,33,steel,dim,6);
      W(376,217,pair?"Cu":i?"A":"B",pair?cu:gold,18);
      u.drag("pair","更換對電極",pair?52:337,pair?103:217,(x,y)=>{
        const p=x<147&&y<194?1:x>280&&y>170?0:pair;
        return [i,s,qa,qb,absA,absB,...mode(p)];
      },pair?(i?"A":"B"):"Cu");
    }
    const width=i?54:18;
    R(213-width/2,76,width,101,"#58778c",dim,2);
    if(current)R(213-width/2,113,width,63,cu);
    W(213,63,active,gold,18);
    for(const x of [52,213]){
      R(x-9,74,18,12,steel,dim);socket(x,79,gold,4);
    }
    for(let j=0;j<8;j++){
      const x=77+96*((j/8+(can?s*u.t*.25:0)+1)%1);
      C(x,j%2?175:120,3,blue);
    }
    W(126,137,"Cu²⁺",blue,17);
    if(can)A(126-36*s,157,126+36*s,157,mint,3);
    for(const [j,n,z,area] of [[0,a,qa,1],[1,b,qb,3]]){
      const top=8+97*j,w=47*area,dh=6*n/area,x=374-w/2;
      R(275,top,196,92,bg,i===j||pair?mint:steel,9);
      W(323,top+16,(j?"B":"A")+" · "+area+" cm²",ink,15);
      W(424,top+16,signed(z)+" C",z>0?mint:z<0?gold:dim,15);
      R(x,top+60,w,7,steel,dim,1);
      if(n)R(x,top+60-dh,w,dh,cu,"none",1);
      W(373,top+80,f(thickness(n,area),1)+" μm",cu,15);
    }
    R(221,201,43,33,bg,can?mint:steel,8);
    W(166,217,"300 C",can?mint:dim,17);
    W(61,217,s>0?"鍍銅":"退鍍",gold,16);
    C(254,61,13,bg,gold);
    u.tap("pol","交換正負極",133,34,()=>[i,-s,qa,qb,absA,absB,...mode()]);
    u.tap("plate","轉盤換工件",254,61,()=>[1-i,s,qa,qb,absA,absB,...mode()]);
    u.tap("step","通過 300 C",243,217,can?()=>{
      const qaStep=i?-pair*s:s,qbStep=i?s:-pair*s;
      return [i,s,qa+300*qaStep,qb+300*qbStep,absA+300*Math.abs(qaStep),absB+300*Math.abs(qbStep),...mode(pair,shared+300*pair)];
    }:null);
    const won=a+b===4&&3*a===b;
    // At 0.1 mg precision, 296.2 + 98.7 and 197.4 + 197.4 appear unequal.
    // Two decimal places preserve the sum for all six possible doses.
    const readout=active+(s>0?" 鍍銅":" 退鍍")+"   ·   A "+f(a*dose,2)+" mg ("+signed(qa)+" C)   B "+f(b*dose,2)+" mg ("+signed(qb)+" C)   ·   ΣQ = "+signed(q)+" C   Σ|Q| = "+(absA+absB)+" C"+(u.final?"   電源 "+pass+" C":"");
    // Unlike the coating, the charge counter cannot be reversed. Tell a
    // student how to restore the comparison if the 600 C budget was spent.
    const status=!u.final&&absB?"按「上一步」退回 B 通電前。":
      !u.final&&pass>600?"超過 600 C，按「上一步」回看。":
      !u.final&&pass===600?qa?"已通過 600 C，質量仍有變化。按「上一步」重試。":"質量已回到起點":
      !can&&pair?"一側銅層已到極限":!can?s>0?"已達鍍層上限":"銅層已退盡":won&&u.final&&pass>1200?"還可省下 "+(pass-1200)+" C":won&&u.final&&pass>600?"兩件同槽還能省電量":"";
    return [won,readout+(status?"   ·   "+status:""),!can?"更換工件或反轉極性。基材不參與反應，每件最多容納六份銅。":
      pair&&q?"同槽時總銅量固定。要改總量，先把左邊工件拖回右下角，換回銅電極。":
      q?"檢查兩工件帶符號的電量之和。多出的銅從哪裡來？少掉的銅去了哪裡？":
      "每 300 C 約轉移 98.72 mg 銅。比較截面圖，同樣質量分布在不同面積上，厚度會相同嗎？"];
  });

lab("bode-low-pass","替錄音機挑濾波模組",
  "串接獨立低通模組，捲帶錄到 5 kHz。驗收 100 Hz 至少 −1 dB、5 kHz 至多 −32 dB。移回放磁頭找新半功率點（−3 ± 0.4 dB）。紫線保留前一卷。",
  "隔離良好的各級增益相乘，換成分貝就是相加。保留低音和壓制高音都要驗收。",
  [0,100,0],[["insert2"],["wind",413,60],["head",194,203]],([m,j,k,end=j>100||k?413:67,reel=67],u)=>{
    const freq=[100,200,500,1000,2000,5000],cuts=[100,500,1000],gain=h=>cuts.reduce((v,c,n)=>v-((m>>n)&1)*10*Math.log10(1+(h/c)**2),0);
    cuts.forEach((c,n)=>{
      const a=96+n*147;part(a,26,c+" Hz",(m>>n)&1?mint:dim,91);
      u.tap("insert"+n,c+" Hz",a+64,26,()=>[m^(1<<n),100,0,67,67]);
      u.legacy("f"+n,c+" Hz",()=>[m^(1<<n),j,0],"tap");
    });
    cart(67,76,413,176);
    // A logarithmic chirp writes the tape from left to right. Rewinding
    // does not erase the captured region. A different stack does.
    const hz=x=>100*50**((x-67)/346);
    const prior=u.prior[0];
    if(prior){
      const stop=prior[3]??413;
      P(path(48,t=>{const x=67+t*(stop-67);return [x,76+14.5*Math.log10(1+(hz(x)/500)**2)];}),violet,2);
    }
    if(end>67)P(path(65,t=>{const x=67+(end-67)*t;return [x,76-gain(hz(x))*1.45];}),mint,3);
    L(67,60,413,60,steel,6);
    if(end>67)L(67,60,end,60,mint,4);
    L(reel,52,reel,68,gold,4);
    for(const x of [67,413])C(x,60,6,steel,dim);
    const h=j,g=gain(h),px=i=>67+346*Math.log(i/100)/Math.log(50),p=px(j);
    for(const db of [0,20,40,60]){
      const y=76+db*1.45;
      W(36,y,db?"−"+db:"dB",dim,13);
      L(61,y,67,y,dim,2);
    }
    for(const i of freq){
      L(px(i),75,px(i),176,steel,1,true);
      W(px(i),229,i<1000?i:(i/1000)+"k",dim,15);
    }
    L(67,80.35,413,80.35,dim,1,true);
    if(end>67){L(p,76,p,186,gold,1,true);C(p,76-g*1.45,5,gold);}
    // A linear power meter resolves the shallow top of the dB curve.
    // Its centre tick is half power, not half the signal amplitude.
    const power=10**(g/10);
    R(82,116,149,56,bg,steel,7);
    W(156,133,end>67?"P/P₀  "+f(100*power,1)+"%":"P/P₀  —",ink,16);
    bar(96,155,120,end>67?power:0,blue);
    L(156,146,156,164,gold,2.5);
    L(67,203,413,203,steel,4);
    const nearest=x=>10*rnd(10*50**((x-67)/346),10,500);
    const bass=gain(100)>=-1,treble=gain(5000)<=-32;
    freq.forEach(i=>L(px(i),198,px(i),208,dim));
    u.drag("wind","捲帶錄音",reel,60,a=>{
      const x=clamp(a>=400?413:a,67,413),stop=Math.max(end,x);
      return [m,j,u.final?(stop>67?1:0)|(stop===413?2:0):0,stop,x];
    },f(hz(reel),0)+" Hz");
    const maximum=10*Math.floor((hz(end)+1e-7)/10);
    u.drag("head","回放磁頭",p,203,end>67?x=>[m,Math.min(maximum,nearest(x)),k,end,reel]:null,end>67?j+" Hz":"—");
    if(prior)L(px(prior[1]),182,px(prior[1]),193,violet,3);
    if(u.final){
      for(const [x,b,ok] of [[40,1,bass],[440,2,treble]])W(x,203,k&b?(ok?"✓":"×"):"?",k&b?(ok?mint:red):dim);
      u.legacyTrace("tone","試音頻率",p,203,pts=>[m,nearest(pts[pts.length-1][0]),
        k|(pts.some(([x])=>x<=82)?1:0)|(pts.some(([x])=>x>=398)?2:0)]);
    }else u.legacy("tone","試音頻率",x=>[m,nearest(x),0]);
    const side=(b,t)=>k&b?f(gain(t))+" dB":"—";
    if(end===67)return [false,"REC —   ·   P/P₀ —","先捲帶錄音，再回放已錄好的頻段。"];
    const tape=end>67?"   ·   REC ≤ "+Math.round(hz(end))+" Hz":"";
    const pair=!u.final&&end>=271?"   ·   200 Hz "+f(100*10**(gain(200)/10),1)+"%   1 kHz "+f(100*10**(gain(1000)/10),1)+"%":"";
    return [k===3&&bass&&treble&&Math.abs(g+3)<=.4,h+" Hz   ·   "+f(g)+" dB"+(u.final?"   ·   100 Hz "+side(1,100)+"   5 kHz "+side(2,5000):"")+tape+pair,
      k&1&&!bass?"低音損失太多，先移除截止頻率最低的模組。":
      k&2&&!treble?"高音還太強。串入另一級後，看看低音還能保留多少。":
      k===3?"對照紫色刻痕。移動回放磁頭，找出功率表指向中央的頻率。":
      "換模組會重新錄音。把上方捲帶游標或左盤把手推到終點，再用下方磁頭回放。"];
  });

lab("wire-resistivity","一刀剪出分流器",
  "現在有兩把剪刀。用完一整捲 10 m 線，每段至少 1 m。剪成三段並聯，讓任一支路分走一半總電流，另兩路平分剩下的電流。合起來要 2 Ω。",
  "三段兩端電壓相同，電流比是長度比的倒數。先讓兩段等長，想想第三段多長才能分走它們合起來的電流。換粗細時，分流比和總電阻哪一個會變？",
  [5,0,0],[["cut2",276,88],["cut",132,80],["g0"],["press"]],([l,g,m,b],u)=>{
    const triple=u.final&&b!=null;
    if(u.final&&!triple)u.archive?.("選一捲 10 m 合金線，拖剪刀設定切點，切成兩段並聯。讓等效電阻是 1.60 Ω，兩支路電流比為 4 比 1。","兩段的截面積相同，電阻比就是長度比。短線分得較大的電流，並聯電阻比短線的電阻還小。",null);
    const a=[.5,1,2][g],r=l/a,h=(10-l)/a,i=Math.max(r/h,h/r),x=60+36*l;
    W(240,25,"ρ = 1 Ω·mm²/m      A = "+a+" mm²");
    for(let j=0;j<=10;j++){L(60+j*36,55,60+j*36,64);W(60+j*36,48,j+"",dim,14);}
    if(triple){
      const lengths=[l,b-l,10-b],sum=lengths.reduce((t,n)=>t+a/n,0),z=60+36*b;
      const colors=[gold,violet,blue],shares=lengths.map(n=>a/n/sum);
      for(const [k,n] of lengths.entries()){
        const start=[60,x,z][k];
        L(start,80,start+36*n,80,colors[k],7*Math.sqrt(a));
      }
      for(const p of [x,z])for(const t of [-1,1]){
        C(p+11*t,103,5,bg,red,2);L(p+11*t,98,p,84,dim,2.6);L(p,84,p-t*(m?3:10),68,ink,2.2);
      }
      u.drag("cut","第一把剪刀",x,80,X=>[rnd((X-60)/36,1,b-1),g,0,b],l+" m");
      u.drag("cut2","第二把剪刀",z,80,X=>[l,g,0,rnd((X-60)/36,l+1,9)],b+" m");
      for(let i=0;i<3;i++){
        const y=134+39*i;
        C(48,y,5*2**(i/2),g===i?gold:dim);
        u.tap("g"+i,[.5,1,2][i]+" mm²",82,y,()=>[l,i,0,b]);
        const n=lengths[i],c=colors[i];
        L(122,y,386,y,m?ink:steel,2);
        L(122,y,122,173,steel,3);L(386,y,386,173,steel,3);
        if(m){
          socket(122,y,mint,4);socket(386,y,mint,4);
          A(126,y,126+123*shares[i],y,mint,3.5);
        }
        const end=122+26.4*n;
        L(122,y+17,386,y+17,steel,2);L(122,y+17,end,y+17,c,6*Math.sqrt(a));
        part(256,y,n/a+" Ω",c,66);
        W(340,y,m?f(100*shares[i],1)+" %":n+" m",ink,15);
      }
      L(386,173,422,173,steel,4);C(436,173,20,"none",m?mint:gold,3);
      u.tap("press","剪開並聯",436,173,()=>[l,g,1,b]);
      const ok=shares.slice().sort((a,b)=>b-a).every((q,i)=>Math.abs(q-(i ? .25 : .5))<1e-8);
      return [!!m&&ok&&Math.abs(1/sum-2)<1e-8,lengths.join(" + ")+" m · "+a+" mm²"+(m?" · R "+f(1/sum,3)+" Ω · "+shares.map(t=>f(t*100,1)).join(" / ")+" %":""),
        !m?"先定好兩處剪口和線徑，再按右邊接點把三段並聯。":ok?"各段的電流比例對了。回想先前對半剪時，換哪種線會讓總電阻變大？":"哪兩段要平分？在相同電壓下，把其中一段縮短一半，通過的電流會變成幾倍？"];
    }
    L(60,80,x,80,gold,7*Math.sqrt(a));L(x,80,420,80,blue,7*Math.sqrt(a));
    for(const d of [-1,1]){
      C(x+d*14,108,7,bg,red);
      L(x+d*11,102,x,86,dim,3);
      L(x,86,x-d*(m?4:15),68,ink,2);
    }
    u.drag("cut","移動剪刀",x,80,b=>[rnd((b-60)/36,1,9),g,0],l+" m");
    for(let j=0;j<3;j++){
      const y=116+44*j;C(48,y,5*2**(j/2),g===j?gold:dim);
      u.tap("g"+j,[.5,1,2][j]+" mm²",82,y,()=>[l,j,0]);
    }
    // The relay closes the two branches on the same bus bars. The
    // coloured portions are resistive wire, grey portions are leads.
    L(380,169,430,169,steel,4);C(430,169,21,"none",m?mint:gold,3);
    if(u.phase===1){
      u.legacy("join","剪開並聯",()=>[l,g,1],"tap");
      u.tap("press","剪開並聯",430,169,()=>[l,g,1,7]);
    }else u.tap("join","剪開並聯",430,169,()=>[l,g,1]);
    for(let j=0;j<2;j++){
      const y=140+j*60,n=j?10-l:l,c=j?blue:gold;
      L(124,y,380,y,m?ink:steel);
      const end=124+25.6*n;
      L(124,y+19,380,y+19,steel,3);
      L(124,y+19,end,y+19,c,4*Math.sqrt(2*a));C(end,y+19,4,c,bg,1.5);
      part(240,y,f(j?h:r)+" Ω",c);
      if(m){socket(124,y,mint,5);socket(380,y,mint,5);}
      if(m){L(124,169,124,y);L(380,169,380,y);A(128,y,128+65/(j?h:r)*Math.min(r,h),y,mint,3);}
    }
    return [!!m&&i===4&&Math.abs(r*h/(r+h)-1.6)<.001,m?"R = "+f(r*h/(r+h))+" Ω    I   "+f(i)+" ∶ 1":l+" m  +  "+(10-l)+" m",i===4?"保留切點。較粗的線會讓兩段電阻一起變小。":"先決定兩段長度比，再看截面積。"];
  });

lab("resistance-vs-temperature","冷熱兩端的風扇試車",
  "讓熱浴啟動風扇，冰浴關掉風扇。可換探頭。分別移動 ON 和 OFF 接點。ON 放在左邊就由低電流啟動，右邊則由高電流啟動。熱浴和冰浴各用獨立的一筆路徑回到室溫，都要保持剛才的狀態，順序不限。",
  "A 受熱時電流下降，要用低電流啟動。B 受熱時電流上升，要用高電流啟動。兩者都要讓室溫電流落在啟停門檻之間，這樣同一個電流就能保留兩種狀態。",
  [0,1,0,0,25],[["pullIn",284,23],["dropOut",317,80],["bathPath",391,160,240,160],["bathPath",89,160,240,160]],([p,h,on,log,t,mode,s0,s1,origin,...tape],u)=>{
    // B has a different room-temperature resistance as well as the opposite slope.
    const amps=(j,type=p)=>5/(type?1.5*Math.exp(-.5*(j-1)):1+.1*(j-1));
    const sign=mode||1,start=mode?s0/10:t/5+.3,stop=mode?s1/10:t/5-.3,x=j=>89+151*j;
    const reset=(type,a)=>[type,1,+(amps(1,type)>=a/5+.3),0,a];
    for(let j=0;j<3;j++){
      C(x(j),160,51,["#203954","#21373a","#493338"][j],[blue,dim,red][j],2);
      C(x(j),160,34,"none",dim);
      if(!j){
        for(const d of [-1,1])R(85+d*19,155,9,10,bg,blue);
      }else if(j===2)for(const d of [-1,1])
        P(path(12,t=>[391+20*d+2*Math.sin((t+u.t)*tau),168-24*t]),red,1.6);
      if(j===h)C(x(j),160,44,"none",on?mint:p?violet:gold,2);
      W(x(j),225,25*j+"°C");
    }
    // One fix per newly visited bath. Each sample holds the bath index
    // and the actual latched relay output, not the final fan state.
    if(!u.final&&!tape.length)tape.push(origin=2*h+on);
    const lastSource=!u.final&&h===1&&tape.length>1?(tape.at(-2)>>1)-1:0;
    const reference=!u.final&&!tape.includes(origin);
    if(!u.final){
      const Y=i=>33-38*(i-5),X=j=>150+76*j;
      R(109,4,234,98,"#10253a",steel,8);
      if(reference){
        // The first comparison must survive an extended, exploratory
        // journey even after its point scrolls off the three-sample tape.
        W(55,68,"起點 "+25*(origin>>1)+"°C",dim,14);
        W(55,89,f(amps(origin>>1))+" mA "+(origin&1?"ON":"OFF"),gold,15);
        L(111,Y(amps(origin>>1)),341,Y(amps(origin>>1)),ink,1.5,true);
      }else W(55,80,"A · 5 V",gold,16);
      for(const [v,tag,col]of [[start,"ON ≥ ",mint],[stop,"OFF ≤ ",gold]]){
        W(55,Y(v),tag+f(v,1),col,15);
        L(111,Y(v),341,Y(v),col,1.7,true);
      }
      const levels=tape.map(r=>Y(amps(r>>1)));
      if(!reference&&tape.length===3&&(tape[0]>>1)===(tape[2]>>1))
        L(X(0),levels[0],X(2),levels[2],ink,1.5,true);
      for(let j=1;j<tape.length;j++){
        const x0=X(j-1),y0=levels[j-1],x1=X(j),y1=levels[j];
        A(x0,y0,x1-6,y1+(y0-y1)*6/76,ink,2.5);
      }
      tape.forEach((sample,j)=>{
        const bath=sample>>1,running=sample&1,col=running?mint:gold,y=levels[j];
        C(X(j),y,5,col,bg,1.5);
        W(X(j),69,f(amps(bath))+" mA",ink,15);
        W(X(j),91,25*bath+"°C "+(running?"ON":"OFF"),col,14);
      });
    }else W(45,36,p?"B":"A",p?violet:gold,21);
    if(u.final){
      if(!mode){
        u.legacy("sensor","換探頭",()=>reset(1-p,t),"tap");
        u.legacy("threshold","連動啟停門檻",a=>reset(p,rnd((a-10)/12,10,26)));
      }
      const trial=(type,a,b)=>{
        const direction=a<b?-1:1;
        return [type,1,+(direction*(amps(1,type)-a/10)>=0),0,t,direction,a,b];
      };
      const from=Math.round(start*10),to=Math.round(stop*10),x0=v=>130+(v-19)*5.5;
      u.tap("plug","換探頭",87,36,()=>trial(1-p,from,to));
      for(const [row,y,v,col] of [[0,23,from,mint],[1,80,to,gold]]){
        L(130,y,350,y,steel,4);
        for(let j=0;j<=40;j++)L(130+5.5*j,y-6,130+5.5*j,y+(j%5?1:6),dim,1.2);
        L(x0(v)-4,y,x0(v)+4,y,col,8);
        u.drag(row?"dropOut":"pullIn",row?"OFF · 停止接點":"ON · 啟動接點",x0(v),y,x=>{
          const next=rnd((x-130)/5.5+19,19,59);
          return row?trial(p,from,next):trial(p,next,to);
        });
      }
      W(176,52,(sign>0?"ON ≥ ":"ON ≤ ")+f(start,1),mint,15);
      W(280,52,(sign>0?"OFF ≤ ":"OFF ≥ ")+f(stop,1),gold,15);
    }
    for(const z of [-1,1]){
      const x=240+z*81;
      C(x,161,3,dim);C(x+12*z,161,2,dim);
    }
    // The two bits record returns to the same bath, not the entire
    // curve. A new contact setting clears them in trial() above.
    if(u.final?log:lastSource){
      const y=184;
      for(const d of [-1,1]){
        if(u.final?!(log&(d>0?1:2)):lastSource!==d)continue;
        const x=240+d*75,c=d>0?red:blue,running=u.final?d>0:on;
        L(240+d*110,y,x+d*21,y,c,3);
        R(x-21,y-11,42,22,bg,c,6);
        W(x,y,running?"ON":"OFF",running?mint:gold,15);
        A(x-d*23,y,240+d*7,y,c,3);
      }
      C(240,y,4,bg,ink,2);
    }
    C(391,52,38,bg,on?mint:steel);
    for(let j=0;j<4;j++)L(391,52,...at(391,52,26,tau*(j/4+(on?u.t:0))),on?mint:dim,11);
    C(391,52,6,bg,on?mint:dim);
    R(x(h)-8,114,16,42,steel,p?violet:gold);
    // The final stage counts one return per path. The earlier "dip" path,
    // which could earn both returns in a single stroke, stays replay-only.
    const sweep=once=>points=>{
      let pos=h,run=on,record=log,credited=false;
      const samples=tape.slice();
      // Visit disjoint baths in geometric order, even when a single segment
      // spans all three. Leaving the water does not generate a sample.
      for(let n=1;n<points.length;n++){
        const [a,b]=points[n-1],[d,e]=points[n];
        const entries=[0,1,2].filter(j=>u.trail([[a,b],[d,e]],x(j),160,34));
        if(d<a)entries.reverse();
        for(const j of entries){
          if(j===pos)continue;
          const i=amps(j);
          run=sign*(i-start)>=0?1:sign*(i-stop)<=0?0:run;
          if(!u.final){
            samples.push(2*j+run);
            if(samples.length>3)samples.shift();
          }
          if(j===1){
            if(!u.final&&run)record=1;
            // With both contacts set, one stroke earns only one return. The
            // other return must come from a separate path.
            if(u.final&&pos===2&&run&&!(once&&credited)){record=mode?record|1:1;credited=true;}
            if(u.final&&pos===0&&!run&&(mode||record===1)&&!(once&&credited)){record=mode?record|2:3;credited=true;}
          }
          pos=j;
        }
      }
      if(!u.final&&samples.length>1)return [p,pos,run,record,t,0,0,0,origin,...samples];
      return mode?[p,pos,run,record,t,mode,s0,s1]:[p,pos,run,record,t];
    };
    if(u.final){
      u.legacyTrace("dip","帶探頭穿過水浴中心",x(h),160,sweep(false));
      u.trace("bathPath","帶探頭穿過水浴中心",x(h),160,sweep(true));
    }else u.trace("dip","帶探頭穿過水浴中心",x(h),160,sweep(false));
    // A displayed equality can imply a switch that never occurred. Keep
    // the usual precision unless rounding changes the indicated contact.
    const current=amps(h),contact=i=>sign*(i-start)>=0?1:sign*(i-stop)<=0?-1:0;
    let digits=2,shown=f(current);
    while(digits<6&&contact(+shown)!==contact(current))shown=f(current,++digits);
    const limits=(sign>0?"ON ≥ ":"ON ≤ ")+f(start,1)+(sign>0?" · OFF ≤ ":" · OFF ≥ ")+f(stop,1)+" mA";
    const sample=r=>25*(r>>1)+"°C "+f(amps(r>>1))+" mA "+(r&1?"ON":"OFF");
    const read=u.final?"I = "+shown+" mA    "+(on?"ON":"OFF")+" · "+limits+" · 25°C   ON "+(log&1?"✓":"—")+"   OFF "+(log&2?"✓":"—"):
      (reference?"起點 "+sample(origin)+" · ":"")+tape.map(sample).join(" → ")+" · "+limits;
    const hot=sign*(amps(2)-start)>=0,cold=sign*(amps(0)-stop)<=0;
    const inside=sign*(amps(1)-start)<0&&sign*(amps(1)-stop)>0;
    const won=h===1&&log===3&&(mode?hot&&cold&&inside:p&&!on);
    return [won,read,
      start===stop?"兩個接點重合，沒有保持狀態的區間。先把它們分開。":
      sign*(amps(2)-amps(0))<0?"比較兩端水浴的電流。熱浴的電流較小時，ON 應在 OFF 的哪一側？":
      !inside?"室溫電流要夾在啟動與停止門檻之間。改設定會清除試車紀錄。":
      !hot||!cold?"檢查兩端水浴。熱浴要越過啟動門檻，冰浴要越過停止門檻。":
      "比對同一支探頭兩次回到中央圈的電流和轉動狀態。兩次要分成兩筆路徑。"];
  });

lab("equipotential-mapping","探針畫等位弧",
  "轉動 B 的雙針，讓電位差不超過 0.4 V。虛線提示切向。參考直線峰值，拉動圓弧尺中點或從 A 描到 B，讓全程維持 6 ± 0.6 V。可先描線再調雙針。",
  "兩針到正電荷等距時電位相等，連線垂直於半徑，指出 B 處的切線方向。沿整條弧還要一直轉向，才能一路等電位。",
  [100,100,0,0,0],[["angle",324,173],["bow",232,120]],([lo,hi,arrived,straight,a,...trace],u)=>{
    const ok=arrived&&600/lo<=6.6&&600/hi>=5.4,start=[212,60],end=[212,180];
    // Opposite ends of a rigid pair, centred on B. A local null
    // never substitutes for checking the potential over the whole path.
    const tip=s=>at(...end,20*s,deg(a)),potential=([x,y])=>600/Math.hypot(x-132,y-120);
    const dv=potential(tip(1))-potential(tip(-1)),zero=Math.abs(dv)<=.4;
    const pts=Array.from({length:trace.length/2},(_,i)=>trace.slice(2*i,2*i+2));
    const [px,py]=pts.at(-1)||start;
    // Read the first intersection with the transverse rail. A fast
    // sweep may reach B without a single pointer sample on the rail.
    let mid;
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[p,q]=pts[i];
      if((y-120)*(q-120)>0||Math.max(x,p)<176||Math.min(x,p)>256)continue;
      const m=q===y?clamp(x,176,256):x+(p-x)*(120-y)/(q-y);
      if(m>=176&&m<=256){mid=m;break;}
    }
    R(14,9,248,222,"none",steel);
    for(let i=0;i<=11;i++)for(let j=0;j<=10;j++)C(32+20*i,20+20*j,1.1,steel);
    R(285,39,161,175,bg,steel,15);
    for(const x of [298,433])for(const y of [53,200])C(x,y,3,dim);
    C(132,120,17,red);W(132,120,"+",bg,18);
    if(u.final){
      L(174,120,255,120,dim,2);
      ticks(176,120,256,120,8,2);
      L(212,60,212,180,violet,1.5,true);
      W(122,170,"AB "+f(600/u.prior[0][0])+" V",violet,15);
    }
    if(ok)C(132,120,100,"none",mint);
    for(const p of [start,end])L(132,120,...p,steel,1,true);
    W(185,47,"A");W(u.final?228:185,u.final?213:196,"B");C(...end,16,"none",gold,2);
    if(trace.length){
      // Clip excursions to the field plate without changing the measured
      // path. The closest point may lie between two pointer samples.
      const inMap=([a,b])=>a>=14&&a<=262&&b>=9&&b<=231;
      const line=([a,b],[c,d],color,width,dash)=>{
        let p=0,q=1;
        for(const [s,t]of [[14-a,c-a],[a-262,a-c],[9-b,d-b],[b-231,b-d]]){
          if(t>0)p=Math.max(p,s/t);else if(t<0)q=Math.min(q,s/t);else if(s>0)return;
        }
        if(q>p)L(a+p*(c-a),b+p*(d-b),a+q*(c-a),b+q*(d-b),color,width,dash);
      };
      let closest=start,farthest=start;
      for(let j=1;j<pts.length;j++){
        const [a,b]=pts[j-1],[x,y]=pts[j],dx=x-a,dy=y-b;
        const t=clamp(((132-a)*dx+(120-b)*dy)/(dx*dx+dy*dy||1),0,1);
        const p=[a+dx*t,b+dy*t];
        if(potential(p)>potential(closest))closest=p;
        if(potential([x,y])<potential(farthest))farthest=[x,y];
        line(pts[j-1],pts[j],ok?mint:gold,3);
      }
      line([132,120],[px,py],dim,2,true);
      if(inMap([px,py]))C(px,py,5,mint);
      if(600/lo>6.6&&inMap(closest))C(...closest,8,"none",red,3);
      if(600/hi<5.4&&inMap(farthest))C(...farthest,8,"none",blue,3);
    }
    const V=600/Math.max(.01,Math.hypot(px-132,py-120));
    if(!u.final){
      dial(364,128,V/6-1,f(V)+" V",V>6.6||V<5.4?gold:mint,54);
      L(312,166,416,166,steel,4);
      for(const [r,c] of [[hi,blue],[lo,gold]]){
        const a=312+104*Math.min(1,50/r);
        L(a,161,a,171,c,3);
      }
      W(364,185,f(600/hi)+" – "+f(600/lo)+" V",dim,14);
    }else{
      const arm=(s,r)=>at(365,124,r*s,deg(a)),c=zero?mint:gold;
      C(365,124,64,"none",steel,3);
      if(zero)for(const s of [-1,1]){
        L(...at(...end,26*s,deg(a)),...at(...end,47*s,deg(a)),mint,2.2,true);
      }
      L(...tip(1),...tip(-1),c,3);L(...arm(1,56),...arm(-1,56),c,6);
      for(let j=0;j<36;j++)L(...at(365,124,58,deg(10*j)),...at(365,124,65,deg(10*j)),dim,j%3?1:2);
      for(const s of [1,-1]){
        C(...tip(s),5,s>0?red:blue,bg,1);
        C(...arm(s,43),7,s>0?red:blue,bg,1);
      }
      socket(365,124,c);
      W(363,20,"ΔV = "+f(dv,2)+" V",c);
      W(367,226,trace.length?f(600/hi,1)+" – "+f(600/lo,1)+" V":"V(A) = V(B) = 6 V",ok?mint:dim,14);
      u.drag("angle","旋轉 B 的雙針",...arm(1,65),(x,y)=>[lo,hi,arrived,straight,10*Math.round(Math.atan2(y-124,x-365)*18/Math.PI),...trace],a+"°");
    }
    const measure=points=>{
      // Evaluate the closest approach on each segment, even when only its endpoints were supplied.
      let near=100,far=100,line=1;
      for(let i=1;i<points.length;i++){
        const [a,b]=points[i-1],[x,y]=points[i],dx=x-a,dy=y-b;
        const t=clamp(((132-a)*dx+(120-b)*dy)/(dx*dx+dy*dy||1),0,1);
        near=Math.min(near,Math.hypot(a+dx*t-132,b+dy*t-120));
        far=Math.max(far,Math.hypot(x-132,y-120));
        if(Math.abs(x-212)>10)line=0;
      }
      const [x,y]=points.at(-1);
      return [Math.max(.01,near),far,+(Math.hypot(x-212,y-180)<=17),line,a,...points.flat()];
    };
    u.trace("sweep","探針從 A 掃到 B",...start,measure);
    if(u.final){
      // A circular guide of adjustable sagitta, pinned at both ends.
      // The same finite-width segments are tested as on a freehand sweep.
      const x=mid??212;
      R(x-8,113,16,14,steel,mint,3);
      u.drag("bow","圓弧尺中點",Math.round(x),120,p=>{
        const d=clamp(p,176,256)-212;
        if(!d)return measure([start,end]);
        const radius=(3600+d*d)/(2*Math.abs(d)),sign=Math.sign(d);
        return measure(path(48,t=>{
          const z=120*t-60,dx=radius-Math.sqrt(radius*radius-z*z);
          return [212+d-sign*dx,120+z];
        }));
      },mid==null?"—":f(600/(mid-132))+" V");
    }
    const reading=!trace.length?"V(A) = V(B) = 6 V":
      (u.final&&mid!=null?"Vₘ = "+f(600/(mid-132)):"V = "+f(V))+" V   ·   "+f(600/hi)+" – "+f(600/lo)+" V";
    return [ok&&zero,(u.final?"ΔV = "+f(dv)+" V   ·   ":"")+reading,
      !zero?"比較 B 兩側紅、藍針尖到正電荷的距離。怎樣旋轉能讓兩針等電位？":
      !arrived?"讓弧線在 B 附近順著虛線彎過去。對照導軌上量到的 Vₘ 與直線最高值。在 B 圈內結束自由描線。":600/lo>6.6?
      "最高電壓超出範圍。靠近正電荷時讀值變大，試著把軌跡往外彎。":
      "最低電壓太低，表示有一段離正電荷太遠。"];
  });

lab("electric-potential","繞過高地的搬運帳",
  "改走山頂 C，把 +2 μC 分給兩車。兩車沿同一路線每拍走一站，下坡立即回收。調第二車晚幾拍出發，讓兩車同一時刻的儲能和都不超過上次峰值，抵達 E 時淨外功為零。",
  "起終點等電位，兩車淨外功都為零。沿每段等速、電位線性改變，兩車合計儲能的峰值會出現在某一拍的站點。讓一車下坡時另一車上坡，就能立刻再用回收的能量。",
  [0,0,0,10],[["move",142,103,240,51,328,129,408,177],["release",240,152]],([j,peak,bad,n,...log],u)=>{
    // Slow, independent trips. Returned work is available again on the
    // next trip, so the energy bank is rated for the larger peak, not their sum.
    const limit=u.prior[0]?.[1]??6,one=peak*n/10,two=peak-one;
    const linked=log[0]===-1,lag=linked?log[1]:0,route=linked?log.slice(2):log;
    if(u.final&&!linked)u.archive?.("改走山頂 C。沿用剛才量到的最高儲能作為供能上限。拖動下方分配器，把 +2 μC 分成兩趟走同一路。每趟下坡都回收能量，抵達 E 時兩趟淨外功合計要是零。",
      "兩條路的起終點都等電位，淨外功相同。翻越山頂時需要暫存的能量較大。把電荷分批，第一趟回收的能量就能接著用在第二趟。",null);
    const gate=linked?[-1,lag]:[];
    const pts=[[67,177],[142,103],[240,51],[328,129],[408,177]],v=[2,5,7,4,2];
    const work=t=>2*(v[t]-v[0]),edges=[[0,1],[1,2],[2,3],[3,4],[1,3]];
    const rails=edges.map(([a,b])=>[pts[a],pts[b]]);
    // The potential changes linearly during each beat. With matched
    // one-beat motions the extrema of the SUM are at beat boundaries.
    // Before launch a cart waits at A, after arrival it stays at E.
    let combined=0,beat=0;
    const atBeat=t=>work(route[clamp(t,0,route.length-1)]??0);
    if(linked)for(let t=0;t<route.length+lag;t++){
      const v=(atBeat(t)*n+atBeat(t-lag)*(10-n))/10;
      if(v>combined){combined=v;beat=t;}
    }
    const viable=(linked?combined:Math.max(one,two))<=limit&&n>0&&n<10;
    for(const [a,b] of rails){
      L(...a,...b,steel,10);L(...a,...b,bg,4);
      const dx=(b[0]-a[0])/18,dy=(b[1]-a[1])/18;
      for(let j=2;j<18;j+=2)L(a[0]+j*dx-dy,a[1]+j*dy+dx,a[0]+j*dx+dy,a[1]+j*dy-dx,dim,1.5);
    }
    if(route.length>1)P(route.map(n=>pts[n]),bad?red:mint,4);
    pts.forEach(([x,y],n)=>{C(x,y,8,bg,gold);W(x,y-28,"ABCDE"[n]+"   "+v[n]+" V");});
    C(...pts[j],8,red);
    const [tx,ty]=pts[j];
    L(tx-5,ty,tx+5,ty,ink);L(tx,ty-5,tx,ty+5,ink);
    if(u.final){
      for(let i=0;i<10;i++){
        const color=i<n?gold:blue;
        R(126+i*23,203,21,21,bg,color);
        C(136+i*23,213,5,color);
      }
      W(66,213,f(n/5,1)+" μC",gold);
      W(414,213,f((10-n)/5,1)+" μC",blue);
      L(126+n*23,191,126+n*23,232,ink,2);
      u.drag("divide","分配兩趟電荷",126+n*23,213,x=>[j,peak,bad,rnd((x-126)/23,0,10),...gate,...route],n/5+" / "+(10-n)/5+" μC");
      if(linked){
        L(158,152,322,152,steel,5);
        for(let i=0;i<=4;i++){
          const x=158+41*i;socket(x,152,blue,4);W(x,174,i,dim,13);
        }
        u.drag("release","第二車延遲拍數",158+41*lag,152,x=>[j,peak,bad,n,-1,rnd((x-158)/41,0,4),...route],"Δt = "+lag);
        bar(164,188,152,combined/10,combined>limit?red:mint);
        L(164+limit*15.2,179,164+limit*15.2,196,ink,2);
        if(route.length)for(const [t,c,dy] of [[beat,gold,0],[beat-lag,blue,7]]){
          const [x,y]=pts[route[clamp(t,0,route.length-1)]];
          C(x,y,12+dy,"none",c,2);
        }
      }
      for(const [v,x,c] of [[one,68,gold],[two,412,blue]]){
        R(x-44,28,88,14,steel);
        bar(x-44,35,88,v/10,v>limit?red:c);
        L(x-44+limit*8.8,21,x-44+limit*8.8,48,ink,2);
        W(x,62,f(v,1)+" μJ",v>limit?red:c,15);
      }
    }else{
      for(let n=0;n<5;n++)R(160+32*n,226,29,6,peak>2*n?gold:steel);
      W(239,211,"W = "+work(j)+" μJ     Wₘₐₓ = "+peak+" μJ",gold);
    }
    C(...pts[j],14,"none",bad?red:mint,3);
    // A stroke follows consecutive connected stations. Reversing over a station
    // undoes its contribution to net work but preserves the largest stored energy.
    const travel=points=>{
      const stops=[0];
      let high=0,off=0;
      for(let k=1;k<points.length;k++){
        const [x,y]=points[k-1],dx=points[k][0]-x,dy=points[k][1]-y,n=Math.ceil(Math.hypot(dx,dy)/6);
        for(let p=1;p<=n;p++){
          const a=x+dx*p/n,b=y+dy*p/n;
          if(!off&&!rails.some(rail=>u.trail(rail,a,b,35)))off=1;
          const next=pts.findIndex(([t,h])=>Math.hypot(a-t,b-h)<=30);
          if(next>=0&&next!==stops.at(-1)){
            if(!edges.some(e=>e.includes(next)&&e.includes(stops.at(-1)))||stops.length>120)off=1;
            if(stops.length<122)stops.push(next);
            high=Math.max(high,work(next));
          }
        }
      }
      if(Math.hypot(points.at(-1)[0]-pts[stops.at(-1)][0],points.at(-1)[1]-pts[stops.at(-1)][1])>30)off=1;
      return [stops.at(-1),high,off,n,...gate,...stops];
    };
    if(u.final)u.trace("move","沿路搬運正電荷",...pts[0],travel);
    else{
      u.legacyTrace("move","沿路搬運正電荷",...pts[0],travel);
      u.trace("pilot","沿路搬運正電荷",...pts[0],points=>{
        const result=travel(points);
        result[3]=-1;
        return result;
      });
    }
    const itinerary=route.slice(-8).map(t=>"ABCDE"[t]).join(" → ");
    const read=u.final?"W₁,₂ "+f(one)+" / "+f(two)+" μJ   ·   ≤ "+limit+" μJ":itinerary+"  Wₘₐₓ = "+peak+" μJ";
    const joint=linked?"   Δt "+lag+"   ·   Wₘₐₓ("+beat+") = "+f(combined,1)+" μJ":"";
    return [!bad&&j===4&&peak===10&&viable,read+joint+(bad?"   ×":"")+"   ΣW = "+work(j)+" μJ",
      bad?"電荷離軌或錯過了車站。從 A 沿灰色軌道重畫，最後停在 E。":
      j!==4||peak!==10?"沿 A 到 E 畫出經過 C 的軌道。兩條儲能尺會分別記下這條路上兩趟需要的最大外功。":
      linked&&combined>limit?"兩圈標出合計儲能最高時的車位。若兩車都在高處，試著錯開出發。若只有一車超限，就減少那車的電荷。":
      "超過白線的那趟需要較多能量。把一部分電荷移給另一趟，觀察兩個峰值是否都在上限內。"];
  });

lab("parallel-plate-capacitor","只有一毫米的配重行程",
  "選擇斷電板距，再把線移到輪槽、點選砝碼。慢拉到上次的 4 mm，砝碼最多下降 1 mm，手補的力須在 ±0.10 mN 內。比較兩條繩子的移動距離。",
  "斷電後電荷固定，吸力也固定。極板繩繞在半徑 10 mm 的輪上。砝碼繞的半徑越大，能提供的拉力越大，但每拉開相同板距，就得下降更多。理想輪軸兩側的功相等。",
  [2,1,4,0,0,0,10,0,4],[["disconnect",76,211],["load4"],["load1"],["hoist",444,153],["hoist",273,153],["disconnect",160,211]],
  ([d,m,q,w,h,cut,r,mass,bands=8],u)=>{
    // A recorded pull with no pulley must retain the original rectangle
    // integrator. The retired plate control selects it on replay only.
    if(!r)u.archive?.();
    if(!u.final&&r){
      // The plates overlap by strips of equal area. C·d is 0.5 μF mm
      // per strip. Show only the normal component of their attraction.
      const a=70+30*d,b=47+7*bands,area=bands/8;
      const charge=16*area/d,force=2*charge/d;
      const v=89+7*bands;
      P([[66,103],[57,103],[57,42],[21,42],[21,188],[a+8,188],[a+8,b+22],[a,b+22]],steel,3);
      battery(21,93,"4 V");
      R(66,89,a-66,7*bands,steel);
      for(let i=0;i<bands;i++){
        const y=92.5+7*i;
        L(70,y,a-4,y,dim,1);
        if(i%3===1)A(78,y,a-13,y,gold,1.4);
      }
      L(66,89,66,173,red,10);L(a,b-42,a,b+42,blue,10);
      for(let i=0;i<=12;i++){
        L(60,89+7*i,70,89+7*i,bg,1);
        L(a-4,b-42+7*i,a+6,b-42+7*i,bg,1);
      }
      L(77,89,77,v,mint,2);
      L(73,89,81,89,mint,1.8);L(73,v,81,v,mint,1.8);
      W(67,211,bands+" / 12",mint,16);
      W(153,12,"d = "+f(d)+" mm",ink,15);
      L(130,200,220,200,steel,3);
      for(let j=0;j<=6;j++)L(130+15*j,195,130+15*j,205,dim);
      C(a,200,4,mint);
      for(let j=0;j<=3;j++)W(130+30*j,221,2+j,dim,14);
      const X=x=>270+56*(x-2),Y=F=>180-12*F;
      cart(270,36,444,180);W(270,16,"F / mN",dim,14);
      for(const n of [0,4,8,12])W(254,Y(n),n,dim,14);
      for(let j=0;j<=3;j++)W(X(j+2),200,j+2,ink,14);
      W(354,223,"d / mm",dim,14);
      P(path(48,t=>[X(2+3*t),Y(16/(2+3*t)**2)]),dim,1.7);
      P(path(48,t=>[X(2+3*t),Y(32*area/(2+3*t)**2)]),mint,2.6);
      L(X(2),Y(2),X(5),Y(2),gold,1.5,true);
      C(X(2),Y(4),4.2,bg,dim,1.6);
      C(X(d),Y(force),4.4,mint,bg,1.4);
      u.legacy("gap","極板間距",x=>[rnd((x-108)/20,2,5),1,8,1,3]);
      u.drag("charge","板距與重疊條數",a,b,(i,j)=>{
        const gap=rnd((i-70)/15,4,10)/2,overlap=rnd((j-47)/7,2,12);
        return [gap,1,2*overlap/gap,0,0,0,r,0,overlap];
      },f(d)+" mm · "+bands+"/12");
      return [false,"Q = "+f(charge)+" μC   U = "+f(2*charge)+" μJ   F = "+f(force)+" mN",
        Math.abs(charge-4)>.001?"看正對的條數。拉遠後，重疊區要怎樣改變才能把電量補回來？":"電量相同了。比較右圖的吸力和金色虛線，再看板距。"];
    }
    const c=4/d,x=108+20*d,Q=m?4*c:q,e=Q*Q/(2*c);
    P([[108,47],[28,47],[28,181],[x,181],[x,164]],steel,3);battery(28,115,"4 V");
    L(38,47,92,47,bg,7);L(38,47,92,m?47:19,mint,3);
    for(const a of [38,92])socket(a,47,mint,4);
    for(let k=0;k<3;k++)A(116,74+k*33,x-8,74+k*33,gold,1.5);
    R(137,166,86,9,bg,steel);R(x-10,162,20,15,steel,dim);
    L(108,47,108,164,red,8);L(x,47,x,164,blue,8);
    for(let j=0;j<Math.round(Q);j++)for(const [a,s] of [[97,red],[x+11,blue]])C(a,53+107*(j+.5)/Q,2.8,s);
    W(163,26,f(d,3)+" mm");if(!u.final)W(105,215,f(c)+" μF   "+f(Q/c)+" V",gold,15);
    if(!u.final){
      const previous=a=>[rnd((a-108)/20,2,5),m,q,1,3];
      u.drag("gap","極板間距",x,170,previous);
    }
    if(u.final&&r){
      // Inextensible cords on a lossless compound drum. The learner's hand
      // supplies the residual force as the clamp moves quasistatically.
      const target=u.prior[0][0],ratio=r/10,down=w*ratio;
      const setup=(s,R,W)=>{
        const delta=s?Math.min(target-s,10/R):0;
        return [s?s+delta:2,s?0:1,s?16/s:8,delta,W*R/10,s,R,W];
      };
      const p=s=>s?76+84*(s-2):33,track=R=>254+19*(R-6);
      const limit=target-1e-9>d,force=Q*Q/8,residual=force-h;
      L(33,211,202,211,steel,4);
      for(const v of [2,2.5,3,3.5]){
        socket(p(v),211,dim,5);W(p(v),232,f(v),ink,14);
      }
      if(cut)L(p(cut),198,p(cut),190,gold,2);
      u.drag("disconnect","設定斷電板距",p(cut),211,x=>
        setup(x<54?0:2+rnd((x-76)/42,0,3)/2,r,mass),cut?f(cut)+" mm":"—");
      // The curve is the connected field. The shade is work since release
      // only, and the hollow point remembers the previous endpoint.
      const X=x=>245+71*(x-2),Y=y=>123-9*y;
      cart(245,18,394,123);
      for(const v of [2,4,6,8,10])L(242,Y(v),246,Y(v),dim);
      W(258,11,"mN",dim,13);
      for(const v of [2,3,4])W(X(v)-7,136,v,dim,13);
      P(path(38,t=>[X(2+t*2),Y(32/(2+t*2)**2)]),violet,2.3);
      L(X(target),16,X(target),123,dim,1.2,true);
      C(X(target),Y(32/target**2),4,bg,violet,2);
      if(cut){
        if(h)R(X(cut),Y(h),71*w,9*h,steel,gold,0);
        L(X(cut),Y(force),X(d),Y(force),mint,2.8);
        C(X(cut),Y(force),3.1,mint);
      }
      // The falling pan and its 1 mm end stop share the same stroke.
      const y=58+48*down;
      R(405,12,63,111,steel,dim,5);
      L(436,17,436,y,ink,1.7);L(412,y,460,y,ink,4);
      let top=y;
      for(const v of [4,2,1])if(mass&v){
        top-=v*5;
        R(420,top,32,5*v-1,v===4?gold:v===2?blue:red,dim,1);
      }
      L(411,109,461,109,limit&&cut?red:dim,3);
      W(436,11,"1 mm",ink,14);
      for(let i=0;i<=10;i++){
        const x=track(i+6),a=3+i*.9;
        R(x-8,153-a,16,2*a,steel,dim,2);
      }
      W(347,180,"R "+r+" / 10 mm",gold,14);
      u.drag("hoist","移動繩圈",track(r),153,x=>setup(cut,6+rnd((x-254)/19,0,10),mass),"R "+r+" mm");
      for(const [i,t] of [1,2,4].entries()){
        const x=267+i*80;
        R(x-32,193,64,44,mass&t?steel:bg,mass&t?gold:dim,6);
        W(x,228,t+" mN",mass&t?gold:ink,13);
        if(mass&t)C(x-21,207,3.5,t===4?gold:t===2?blue:red);
        u.tap("load"+t,"加減砝碼"+" "+t+" mN",x,207,()=>setup(cut,r,mass^t));
      }
      return [!!cut&&!limit&&Math.abs(residual)<=.1+1e-9,
        "d₀ "+(cut?cut:"—")+" → "+f(d,3)+" mm · Q "+f(Q)+" μC · "+mass+" mN × "+r+"/10"+
        (cut?" · ↓ "+f(down,3)+" mm · ΔF "+f(residual,3)+" mN · W "+f(mass*down,3)+" μJ · ΔU "+f(force*w,3)+" μJ":""),
        !cut?"先安裝斷電擋塊。接點斷開後，極板還能從電池取得電荷嗎？":limit?"砝碼先觸底了。試較小的輪槽，或改變斷電板距，讓斷電後要拉的路程短一點。":residual>0?"比較兩側的力矩。手要向外補力，可增加砝碼或移到較大的半徑。":"配重拉力大於吸力。少放一些砝碼或改繞小輪，看看做的功怎麼變。"];
    }
    if(u.final&&cut==null){
      u.legacy("gap","極板間距",a=>[rnd((a-108)/20,2,5),m,q,w,h]);
      u.legacy("open","切換電池",()=>[d,1-m,Q,w,h],"tap");
      u.legacy("work","框出力做的功",(a,b)=>[d,m,q,rnd((a-256)/60,1,3),rnd((180-b)/12,1,12)]);
    }
    const X=t=>256+60*t,Y=v=>180-12*v;
    cart(256,36,446,180);W(u.final?223:267,16,"F / mN",dim,14);
    for(const n of [0,4,8,12])W(u.final?229:241,Y(n),n,dim,15);
    for(let j=0;j<=3;j++)W(X(j),u.final?206:200,j+2,ink,14);
    W(352,224,"d / mm",dim,14);
    if(u.final){
      const old=cut==null,stop=old?(m?0:16/Q):cut,prev=u.prior[0]?.[0]??4;
      // A fresh pull starts on the battery at d=2. A movable limit switch
      // releases the lead at d₀. The clamp takes the residual force, so
      // the student's weight need not be exactly balanced to measure work.
      const run=(s,end,F)=>{
        const connected=!s||end<s,charge=16/(connected?end:s);
        return [end,+connected,charge,connected?0:end-s,F,s];
      };
      const pos=d=>64+48*(d-2);
      L(33,211,208,211,steel,5);
      for(let j=0;j<7;j++)socket(64+24*j,211,dim,5);
      if(stop)W(118,186,"d₀ = "+f(stop)+" mm",gold,15);
      u.drag("cutClip","電池斷電擋塊",stop?pos(stop):33,211,x=>run(x<48?0:2+rnd((x-64)/24,0,6)/2,d,h));
      const start=stop||2,right=old&&!m?2+w:d,span=Math.max(0,right-start),tx=X(start-2);
      if(span&&h)R(tx,Y(h),60*span,12*h,steel,gold,0);
      for(let n=6;n<60*span;n+=12)L(tx+n,Y(h)+4,tx+n,177,dim,1,true);
      P(path(48,t=>[X(t*(prev-2)),Y(32/(2+t*(prev-2))**2)]),violet,2.4);
      C(X(prev-2),Y(32/prev**2),5,bg,violet,2);
      if(stop){
        C(tx,Y(32/stop**2),4,gold);
        L(tx,Y(32/stop**2),tx,180,gold,1.5,true);
      }
      u.drag("balance","夾具終點與配重拉力",X(right-2),Y(h),(a,b)=>
        run(stop,2+rnd((a-256)/6,0,30)/10,rnd((180-b)/1.2,0,120)/10));
      const residual=e/d-h,delta=(d-start)*e/d;
      const balanced=!m&&stop<prev&&d>stop&&Math.abs(d-prev)<=.1+1e-9&&Math.abs(residual)<=.2+1e-9;
      const won=old?!m&&Q===8&&d===4&&w===2&&h===8:balanced;
      if(!m&&won)L(tx,Y(e/d),X(d-2),Y(e/d),mint,3);
      const read="d₀ "+(stop?f(stop):"—")+" → "+d+" mm · Q "+f(Q)+" μC · F* "+f(h)+" mN"+
        (m?"":" · W* "+f(h*span)+" μJ · ΔU "+f(delta)+" μJ · ΔF "+f(residual)+" mN");
      return [won,read,
        !stop||stop>=prev?"左下的擋塊決定何時斷電。先找紫色終點，再把擋塊裝在較小的板距。":
        m||d<=start?"夾具還沒越過斷電擋塊。把右圖的終點往大板距移。":
        Math.abs(d-prev)>.1+1e-9?"先讓色塊的右緣對齊上次的板距。":
        residual>0?"手還得向外拉。增加配重拉力，再比對色塊的功和儲能增加量。":
        "手得向內推。降低配重拉力，再比較色塊的功和儲能增加量。"];
    }
    // F = U/d in this ideal parallel-plate model, in mN for µJ and mm.
    P(path(48,t=>[X(3*t),Y(m?32/(2+3*t)**2:Q*Q/8)]),mint,3);
    L(X(d-2),40,X(d-2),180,dim,2,true);
    C(X(d-2),Y(e/d),4,mint,bg,1.4);
    const label="Q = "+f(Q)+" μC   U = "+f(e)+" μJ   F = "+f(e/d)+" mN";
    return [false,label,"比較吸力和板距。"];
  });

lab("triboelectric","摩擦出一對相反的電荷",
  "換上中性材料。沿 X、Y 摩擦，讓兩球帶等量異號的電荷，每球至少 3 nC，兩塊布合計中性。下方夾頭選擇滑塊接哪一球，中間連桿能讓兩球平分電荷。試著找出兩種做法。",
  "X 讓接觸滑塊的球得到電子，Y 讓它失去電子。若連桿接通，兩球均分總電荷。連桿分離，換到另一球不會帶走原先那一球的電荷。兩塊布和兩球的總電荷一直是零。",
  [0,0,0,0,0,0,0,0],[["rub",54,166],["rub",54,66,54,166],["clip",405,175],["rub",136,166,136,66,136,166]],([a,b,m,d,l,nx,ny,err,clip=0],u)=>{
    // The slider starts on A. The two samples were calibrated
    // against the same slider. Each traversal transfers charge between
    // the chosen cloth and the conductor, independent of stroke direction.
    const x=j=>54+82*j,y=i=>66+100*i,signed=q=>(q>0?"+":"")+f(q,1);
    const cloth=[2*nx,-3*ny],known=u.final||nx&&ny;
    for(let j=0;j<2;j++){
      const X=x(j),q=cloth[j],c=j?blue:red;
      R(X-29,50,58,132,j?"#1a455c":"#553826",j?blue:gold,5);
      for(let i=0;i<10;i++)L(X-27,54+13*i,X+27,58+13*i,j?blue:gold,1);
      for(let i=0;i<7;i++)L(X-24+8*i,52,X-24+8*i,180,j?blue:gold,1);
      W(X,19,j?"Y":"X",ink);
      for(let i=0;i<Math.min(12,Math.abs(q));i++){
        const h=X-16+32*(i%2),k=79+14*Math.floor(i/2);
        C(h,k,6,bg);L(h-4,k,h+4,k,c,2.4);
        if(q>0)L(h,k-4,h,k+4,c,2.4);
      }
      W(X,205,signed(q)+" nC",q?c:dim,15);
      W(X,226,"× "+(j?ny:nx),mint,14);
    }
    for(const z of [66,166]){
      L(29,z,160,z,steel,6);
      for(const h of [54,136])C(h,z,13,"none",ink,2);
    }
    const cx=x(l),cy=y(d);
    R(cx-23,cy-10,46,20,steel,ink);
    if(u.final){
      const grip=251+154*clip;
      P([[cx+19,cy],[175,cy],[187,175],[grip,175]],gold,2.6);
      L(251,175,405,175,steel,1.8,true);
      u.drag("clip","把滑塊接到 A 或 B",grip,175,x=>[a,b,m,d,l,nx,ny,0,+(x>=328)],clip?"B":"A");
    }else P([[cx+19,cy],[177,cy],[206,112]],dim,2);
    A(cx,d?143:89,cx,d?89:143,mint,3);
    for(const [t,q,n] of [[251,a,"A"],[405,b,"B"]]){
      R(t-7,148,14,27,bg,dim);R(t-25,172,50,7,steel,dim);
      if(u.final){L(t,150,t,175,gold,3);socket(t,175,(t===405)===!!clip?gold:dim,7);}
      C(t,112,45,steel,ink);W(t,112,n,ink,20);
      W(t,201,signed(q)+" nC",q<0?blue:q>0?red:dim,15);
      const count=Math.min(12,Math.ceil(Math.abs(q))),c=q<0?blue:red;
      for(let i=0;i<count;i++){
        const [p,r]=at(t,112,34,tau*i/count);
        const z=Math.abs(q)-i<1?2.5:4;
        C(p,r,z+2,bg);L(p-z,r,p+z,r,c,2.4);
        if(q>0)L(p,r-z,p,r+z,c,2.4);
      }
    }
    if(u.final){
      L(296,112,310,112,steel,4);L(347,112,360,112,steel,4);
      L(310,112,347,m?112:80,mint,4);
      for(const h of [310,347])socket(h,112,mint,4);
      u.tap("link","連接或分離兩球",328,112,()=>m?[a,b,0,d,l,nx,ny,0,clip]:[(a+b)/2,(a+b)/2,1,d,l,nx,ny,0,clip]);
    }
    W(327,25,"Σq   "+signed(a+b+cloth[0]+cloth[1])+" nC",ink);
    W(326,50,"X + Y   "+signed(cloth[0]+cloth[1])+" nC",mint,15);
    if(u.final&&!m&&a!==b){
      const avg=(a+b)/2;
      W(328,142,"½ Σ",violet,14);
      W(328,158,signed(avg),violet,14);
    }
    W(327,226,m?"A ↔ B":"A   /   B",dim,14);
    u.trace("rub","沿布面摩擦，在兩端換道",cx,cy,points=>{
      // Sample the swept segments so keyboard corners and fast pointer
      // strokes count the same. A diagonal jump is not a completed rub.
      let side=d,lane=l,track=-1,bad=0,xx=nx,yy=ny;
      for(let i=1;i<points.length&&!bad;i++){
        const [p,q]=points[i-1],dx=points[i][0]-p,dy=points[i][1]-q;
        const N=Math.ceil(Math.hypot(dx,dy)/4);
        for(let h=1;h<=N;h++){
          const u=p+dx*h/N,v=q+dy*h/N,near=+(u>95);
          if(u<20||u>170||v<34||v>198){bad=1;break;}
          if(Math.abs(v-y(side))<=24){
            track=-1;
            if(Math.abs(u-x(near))<=31)lane=near;
          }else if(Math.abs(u-x(lane))>31){bad=1;break;}
          else if(Math.abs(v-116)<=22)track=lane;
          else if(Math.abs(v-y(1-side))<=24&&track===lane){
            if(lane)yy++;else xx++;
            side=1-side;track=-1;
          }
        }
      }
      const dq=-2*(xx-nx)+3*(yy-ny);
      return [a+(m?dq/2:clip?0:dq),b+(m?dq/2:clip?dq:0),m,side,lane,xx,yy,bad,clip];
    });
    const notes=err?"請在上端或下端橫移換道":known?"Δ(A+B)   X −2 / Y +3 nC":"Δ(A+B)   X "+(nx?"−2":"—")+" / Y "+(ny?"+3":"—")+" nC";
    return [a+b===0&&Math.abs(a)>=3,"A "+signed(a)+" · B "+signed(b)+" nC · X + Y "+signed(cloth[0]+cloth[1])+" nC · "+notes+(u.final?(m?" · A ↔ B":clip?" · → B":" · → A"):""),
      m?"接通時兩球會均分，什麼時候該讓其中一球保留現有的電荷？":
      Math.min(Math.abs(a),Math.abs(b))<3?"回想兩種布各一趟能移多少電荷。幾趟 X 和幾趟 Y 剛好抵消？換球時可以只移下方的夾頭。":"看兩塊布的總電荷，選能讓總量回到零的材料。紫色小數字是假如現在接通，兩球各會帶的電荷量。"];
  });

// For the same two parallel wires, keep total current and separation
// fixed while interchanging the 3 A and 6 A supplies. The index j is
// in thirds of a centimetre, so every spacing has both exact nulls.
function shareCurrent([d,s,a,b,r,side,started],u){
  const left=70,right=left+18*r,j=Math.round(3*d),x=left+6*j;
  const i=side?3:6,h=9-i,socketX=side?right:left;
  const cm=t=>Math.floor(t/3)+["","⅓","⅔"][t%3];
  const field=(t,l,w)=>{
    const v=3*l-t;
    return 60*((w?3:6)*v-(w?6:3)*t)/(t*v);
  };
  const B=field(j,r,side),B1=60*i/j,B2=-60*h/(3*r-j);
  // Store only readings actually taken at this separation. After a
  // change of spacing the carriage pushes the sensor clear if needed.
  function take(t,l,w){
    if(t===j&&l===r&&w===side)return [d,s,a,b,r,side,started];
    const zero=Math.abs(field(t,l,w))<=.5;
    return [t/3,s,w&&zero?t:l===r?a:0,!w&&zero?t:l===r?b:0,l,w,1];
  }
  // The upper patch lead changes neither the separation nor the probe.
  // Dropping short of the other socket leaves the same circuit connected.
  const value=f(B)+" μT",distance=cm(j)+" / "+cm(3*r-j);
  u.drag("scan","滑動探針",x,120,t=>take(rnd((t-left)/6,6,3*r-6),r,side),cm(j)+" cm");
  u.drag("feed","換接 3 A 插頭",socketX,57,(t,y)=>
    take(j,r,Math.hypot(t-(side?left:right),y-57)<=35?1-side:side),i+" / "+h+" A");
  u.drag("spacing","右導線滑座",right,184,t=>{
    const l=rnd((t-left)/18,8,19);
    return take(Math.min(j,3*l-6),l,side);
  },"L "+r+" cm");

  // The two outer arrows point in the same direction as the field of
  // *each* wire on that side. Only between the wires can they cancel.
  for(const [t,sign]of [[left-42,-1],[right+42,1]]){
    for(const dx of [-5,5])A(t+dx,120+10*sign,t+dx,120-10*sign,dx<0?mint:gold,2);
  }
  const mid=(left+right)/2;
  for(const [t,current,color]of [[left,i,mint],[right,h,gold]]){
    L(t,58,t,120,steel,6);socket(t,57,color,11);
    C(t,120,25,"none",steel,2);
    const angle=-tau*u.t;
    A(...at(t,120,25,angle+.38),...at(t,120,25,angle),color,2.5);
    mark(t,120,1,color);
    W(t+(t===left?-31:31),86,current+" A",color,17);
  }
  P(path(18,t=>[mid+t*(socketX-mid),57-46*t*(1-t)]),red,4);
  part(mid,57,"+3 A",red,60);
  C(socketX,57,11,red,bg,2);C(socketX,57,4,ink);
  L(left,120,right,120,dim,1,true);
  L(x,125,x,152,steel,2);
  // All three arrows at the sensor use the same linear scale.
  const gain=35/Math.max(B1,-B2);
  for(const [dx,v,c]of [[-12,B1,mint],[12,B2,gold],[0,B,ink]]){
    if(!v)continue;
    const y=120-(dx?0:9*Math.sign(v));
    A(x+dx,y,x+dx,y-gain*v,c,dx?2:3);
  }
  for(const [q,v,c]of [[78,B1,mint],[402,B2,gold],[240,B,ink]]){
    R(q-68,4,136,30,bg,c,5);
    W(q,19,(v>0?"↑ ":v<0?"↓ ":"")+f(Math.abs(v))+" μT",c,17);
  }
  R(left-6,169,354,9,steel,dim,3);
  ticks(left,169,right,169,3*r,3,ink);
  L(left,133,left,175,mint,3);L(right,133,right,184,gold,3);
  R(right-12,174,24,20,steel,gold,4);
  L(right,177,right,191,gold,3);
  C(x,120,6,blue,ink,2);
  P([[x-7,151],[x+7,151],[x,159],[x-7,151]],blue,3);
  for(const [q,t,label,color] of [[99,a,"3∶6",blue],[285,b,"6∶3",violet]]){
    if(t){
      const pos=left+6*t;
      L(pos,162,pos,194,color,3);
      if(t===a)C(pos,192,6,color);else R(pos-6,186,12,12,color,color,1);
    }
    R(q-89,203,178,31,bg,t?color:steel,6);
    W(q,218,label+" → "+(t?cm(t)+"/"+cm(3*r-t)+" cm":"—"),t?color:dim,16);
  }
  W(428,218,"L "+r+" cm",gold);
  const pair=t=>t?cm(t)+" / "+cm(3*r-t)+" cm":"—";
  return [a&&b&&Math.abs(B)<=.5,
    "B = "+value+" · "+i+" / "+h+" A · "+distance+" cm · L "+r+" cm · 3∶6 → "+pair(a)+" · 6∶3 → "+pair(b),
    a&&b?"兩個記號都在。把探頭移回目前這組電流的零場位置。":
    (side?a:b)?"第一個記號會保留。把上方紅色插頭移到另一孔，比較原位置的磁場，再移探頭。":
    a||b?"線距不變，電流大小對調。看先前的記號，兩段距離會怎麼變？":
    "每小格 ⅓ cm。移動探頭或右線，比較兩個磁場分量。它們要滿足什麼條件才能抵銷？"];
}

lab("current-field","把磁針放回零場",
  "兩線原各通 3 A，方向朝外。紅插頭接哪條，哪條就多 3 A。移動探頭或右線找零場，再換接插頭找另一個零場（容差 0.5 μT）。比較時線距要相同，改變線距會重測。",
  "同向電流在兩線外側產生的磁場同向，只有兩線之間能抵銷。長直導線的磁場大小與 I/r 成正比。零場處的左右距離比等於電流比，兩線電流對調，零場位置也跟著左右對調。",
  [6,-1,0,0],[["spacing",340,184],["feed",70,57],["scan",250,120]],(state,u)=>{
    const [d,s,p,n,span=0,side,started]=state;
    const moving=u.final&&!!span,pitch=moving?16:25,r=moving?span:12;
    // The two older challenges can only be entered by a verified old
    // transcript. Do not let a modern null count as a weak-field stop.
    const probe=a=>{
      const q=rnd((a-90)/pitch,3,6);
      return q===d?[d,s,p,n,r]:[q,s,0,0,r];
    };
    const wire=a=>{
      const q=rnd((a-90)/pitch,8,19),v=60/d-120*s/(q-d);
      return [d,s,v>0&&v<=4?q:p,v<0&&v>=-4?q:n,q];
    };
    const switched=(a,b)=>Math.abs(a-445)<=32&&Math.abs(b-(183+29*s))<=25;
    const flip=(a,b)=>switched(a,b)?[d,-s,0,0]:[d,s,p,n];
    const plug=(a,b)=>switched(a,b)?[d,-s,0,0,r]:[d,s,p,n,...(span?[r]:[])];
    if(u.final&&side!=null){
      if(!started){
        u.legacy("probe","滑動探針",probe);
        u.legacy("wire","右導線滑座",wire);
        u.legacy("plug","右線換向插頭",plug);
        u.legacy("fork","右線換向插頭",flip);
        u.legacy("flip","反轉右線",()=>[d,-s,0,0],"tap");
      }
      return shareCurrent(state,u);
    }
    if(moving)u.archiveRecent?.();
    if(u.final&&!moving)u.archive?.("兩條長直線相隔 12 cm。用滑座上的標記鍵記下正、負各一筆絕對值小於 7 μT 的讀數，最後把探針停在兩者之間的零場，容許 0.5 μT 誤差。換向會清空取樣。",
      "方向由右手定則決定。同向電流在兩線之間的磁場相反，抵銷點靠近電流較小的線。",null);
    const x=90+d*pitch,right=90+r*pitch,b=60/d-120*s/(r-d);
    for(const [a,i] of [[90,3],[right,6*s]]){
      for(let j=1;j<=3;j++)C(a,120,j*pitch,"none",steel);
      mark(a,120,i);W(a,moving&&a===right?56:23,i+" A",blue);
      const t=u.t*tau*Math.sign(-i);A(...at(a,120,2*pitch,t-.2*Math.sign(-i)),...at(a,120,2*pitch,t),blue);
    }
    // Show signed components on the same scale. The second trial flips
    // one contribution only. A near-zero total can hide two strong fields.
    for(const [a,v,c]of [[190,60/d,mint],[288,-120*s/(r-d),gold]]){
      const text=(v>0?"↑ ":"↓ ")+f(Math.abs(v),u.final?1:2);
      R(a-43,8,86,32,bg,c,6);W(a,24,text,c,16);
    }
    R(77,170,326,10,steel,dim);
    ticks(90,170,moving?394:390,170,moving?19:12,3);
    R(x-7,156,14,28,bg,mint);
    L(x,120,x,156,mint,2);
    // Reversing the supply crosses the two leads on the right wire.
    R(421,133,49,99,bg,steel,8);
    const fork=183-29*s;
    for(const d of [-1,1]){
      socket(445,183-29*d,d>0?red:blue,8);
      L(445,183-29*d,445+9*d,183,dim,2);
    }
    L(411,154,433,fork+8*s,red,3);
    L(411,213,433,fork-8*s,blue,3);
    L(90,120,right,120,dim,1,true);W(x,211,d+" cm",gold);
    if(Math.abs(b)>.01)A(x,120,x,120-Math.sign(b)*Math.min(69,13+2*Math.abs(b)),mint,4);
    if(moving){
      // Moving only the right wire leaves the left field unchanged.
      // Each stop is a measurement. Changing probe position discards
      // samples from the previous measurement line.
      R(right-10,158,20,24,steel,blue,4);
      L(right,133,right,158,blue,4);
      W(302,211,"L = "+r+" cm",blue);
      u.drag("probe","滑動探針",x,120,probe,d+" cm");
      u.drag("wire","右導線滑座",right,170,wire,r+" cm");
      for(const [t,c]of [[p,mint],[n,gold]])if(t)L(90+pitch*t,136,90+pitch*t,158,c,3);
    }else u.drag("probe","滑動探針",x,120,a=>[rnd((a-90)/25,1,11),s,p,n,...(span?[span]:[])],d+" cm");
    u.legacy("flip","反轉右線",()=>[d,-s,0,0],"tap");
    if(u.final&&!moving)u.drag("fork","右線換向插頭",445,fork,flip,6*s+" A");
    else{
      u.legacy("fork","右線換向插頭",flip);
      u.drag("plug","右線換向插頭",445,fork,plug,6*s+" A");
    }
    if(moving){
      const now=t=>t?f(60/d-120*s/(t-d)):"—";
      return [p&&n&&n<r&&r<p&&Math.abs(b)<=.5,"B = "+f(b)+" μT   ·   "+d+" / "+(r-d)+" cm   ·   B− "+now(n)+"   B+ "+now(p)+" μT",
        s<0?"試移探針，若指針總朝同向就改變電流方向。":!p||!n?"比較右線靠近和遠離探頭的兩次讀數。只留下絕對值不超過 4 μT 的兩個方向。":"右線電流較強，要離探頭多遠才能與左線抵銷？"];
    }
    for(const [x,c] of [[p,mint],[n,gold]])if(x)L(90+25*x,134,90+25*x,158,c,3);
    // The weak-field counter and its key belong to the fixed-spacing
    // archive. A new student has no observations to mark in this phase.
    const reading="B = "+f(b)+" μT   ·   "+d+" / "+(12-d)+" cm";
    if(!u.final&&(span||s<0))return [false,reading,""];
    if(u.final&&b&&Math.abs(b)<7)
      u.tap("keep","標記磁場",x,170,()=>[d,s,b>0?d:p,b<0?d:n]);
    else u.btn("keep","標記磁場",!span&&b&&Math.abs(b)<7?()=>[d,s,b>0?d:p,b<0?d:n]:null);
    return [p&&n&&p<d&&d<n&&Math.abs(b)<.5,reading+"   "+(+!!p+ +!!n)+"/2",s<0?"試移探針，若指針總朝同向就改變電流方向。":"距離要補償兩線不同的電流強度。"];
  });

lab("lorentz","半圓回旋門",
  "換成反號離子，動量大小與 |q| 不變。轉動入射槍，將線圈插頭接到合適的磁場方向和強度，並將回程接收器對準出射角，讓離子從入口下方 12.6 cm 的狹縫返回。能斜著射入嗎？",
  "電荷和磁場同時換向，彎曲方向不變。從上次的直徑推算新半徑 r。斜射時入口到出口是弦長 2r cos α，和水平射入相比，磁場可以較弱；圓弧對稱，出射角與入射角對稱。",
  [1,7,0,0],[["gun",59,87],["coil",363,149],["catch",59,149],["launch"]],([s,b,a,shot,angle,aim],u)=>{
    const sign=(u.final?-1:1)*s,r=315/(b||1);
    const tilt=angle??(u.final&&!shot?30:0),alpha=deg(tilt),dy=2*r*sign*Math.cos(alpha);
    // A tilted launch traces the arc up to the next intersection with
    // the field boundary, which need not be half a revolution.
    const orbit=t=>{
      if(!b)return at(102,55,400*t,alpha);
      const w=alpha+(sign*Math.PI-2*alpha)*t;
      return [102+sign*r*(Math.sin(w)-Math.sin(alpha)),55+sign*r*(Math.cos(alpha)-Math.cos(w))];
    };
    const trace=path(160,orbit),wall=trace.findIndex(([x,y])=>x>283||y<13||y>224);
    const pass=wall<0&&Math.abs(dy-126)<7;
    R(102,13,181,211,"#152a3f",steel);
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)mark(126+i*44,31+j*43,b?s:0,dim);
    if(!u.final){R(10,41,30,28,steel,dim);L(18,45,18,65,gold,5);}
    // The entrance and return slits are narrowest at the measured
    // plane x=102. Bevel the outer edges for both oblique approaches.
    for(const h of [55,181])for(const sign of [-1,1])
      L(90,h+19*sign,102,h+7*sign,ink,3);
    L(92,74,92,162,steel,7);L(92,200,92,218,steel,7);
    if(u.final){
      const muzzle=d=>at(102,55,-d,alpha);
      P(path(20,t=>at(102,55,-54,deg(t*80-40))),steel,6);
      L(...muzzle(54),...muzzle(19),dim,10);A(...muzzle(42),102,55,gold,3.5);
      W(338,206,"q < 0",gold);
      if(shot&&pass)A(102,55+dy,102-38*Math.cos(alpha),55+dy+38*Math.sin(alpha),mint,3);
      const rec=aim??-26,beta=deg(rec),caught=Math.abs(rec-tilt)<=5;
      const cup=d=>at(102,181,-d,-beta);
      P(path(20,t=>at(102,181,-54,deg(t*80-40))),steel,5);
      L(...cup(54),...cup(36),dim,8);
      C(...cup(36),5,shot&&pass&&(shot>1||caught)?mint:violet);
      if(angle==null){
        u.legacy("field","調整磁場",x=>[s,rnd((x-317)/23+4,4,10),a,0]);
        u.legacy("pole","磁場換向",()=>[-s,b,a,0],"tap");
        u.legacy("fire","發射離子",()=>[s,b,a,2],"tap");
      }
      u.legacy("send","發射反號離子",()=>[s,b,a,2,tilt,rec],"tap");
      u.drag("gun","旋轉入射槍",...muzzle(54),(x,y)=>[s,b,a,0,rnd(Math.atan2(55-y,Math.max(1,102-x))*360/tau,-40,40),rec]);
      u.drag("catch","旋轉接收器",...cup(54),(x,y)=>[s,b,a,0,tilt,rnd(Math.atan2(y-181,Math.max(1,102-x))*360/tau,-40,40)]);
    }else{
      A(26,55,97,55,gold,4);W(33,91,"q > 0",gold);A(92,181,32,181,mint,2);
    }
    if(u.final){
      // Retain the previous return height as a witness line. The new
      // diameter is read against the slit rather than a guessed radius.
      const previous=55+630/(u.prior[0]?.[1]??7);
      L(78,previous,167,previous,violet,2,true);
      // The gun and the receiver sweep the left margin above and below this
      // gap. Keep the old reading inside it, tied to its witness line.
      const tag=Math.min(130,Math.max(106,previous));
      if(tag!==previous)L(58,tag,78,previous,violet,1.2);
      W(36,tag,f((previous-55)/10)+" cm",violet,15);
      for(let j=0;j<=15;j++)L(77,55+10*j,77-(j%5?4:9),55+10*j,dim,1.6);
    }
    W(377,24,"mv/|q| = 3.15 T·cm",ink,14);
    if(shot){
      const pts=wall<0?trace:trace.slice(0,wall);
      if(u.final&&angle!=null&&b&&sign>0&&wall<0){
        // The visible chord is shorter than a diameter for an oblique
        // launch. Keep the actual center outside the frame if it lies there.
        const cx=102-r*Math.sin(alpha),cy=55+dy/2,px=cx+r;
        L(102,55,102,55+dy,blue,2.5);
        if(cx>=102){
          if(cx>102){L(102,cy,cx,cy,ink,1.5,true);L(cx,cy,102,55,ink,1.8);}
          L(cx,cy,px,cy,ink,1.8);
          C(cx,cy,3.5,ink);
        }else L(102,cy,px,cy,ink,1.5,true);
        W(374,173,"r = "+f(r/10)+" cm",ink,14);
      }
      P(pts,gold,2);
      C(...orbit(u.t*(pts.length-1)/160),6,mint);
      C(...pts.at(-1),6,pass?mint:red);
    }
    if(!u.final){
      const arrow=at(102,55,39,a*Math.PI/4);
      C(102,55,39,"none",dim);
      for(let n=0;n<8;n++)L(...at(102,55,35,n*tau/8),...at(102,55,43,n*tau/8),dim,2);
      A(102,55,...arrow,violet,4);C(102,55,6,gold);
      u.drag("force","預測入射瞬間的磁力",...arrow,(x,y)=>[s,b,Math.round(Math.atan2(y-55,x-102)*4/Math.PI),0]);
      W(376,121,"B = 0.7 T",blue);W(376,162,shot?"F ↓":"F ?",shot?mint:violet,21);
    }else{
      W(380,53,"α "+tilt+"°",gold,17);
      for(const row of [1,-1]){
        const y=row>0?94:149;
        mark(301,y,row);
        L(323,y,453,y,steel,3);
        for(let j=0;j<14;j++)socket(323+10*j,y,j===b&&s===row?gold:dim,4);
      }
      W(390,121,"|B| "+f(b/10)+" T",blue,15);
      const rec=aim??-26,caught=Math.abs(rec-tilt)<=5;
      u.drag("coil","線圈插頭 · 方向／強度",323+10*b,s>0?94:149,(x,y)=>
        [y<121?1:-1,rnd((x-323)/10,0,13),a,0,tilt,rec]);
      R(393,188,56,36,bg,gold,8);u.tap("launch","發射反號離子",421,206,()=>[s,b,a,1,tilt,rec]);
      const report=!shot||!b?"":sign<0?" · ↑":wall>=0?" · 撞壁":(" · ↓ "+f(dy/10)+" cm"+(pass?"":" · Δ "+f((dy-126)/10)+" cm"));
      return [shot&&pass&&(shot>1||caught),"α "+tilt+"° · B "+(b?(s>0?"⊙ ":"⊗ "):"")+f(b/10)+" T"+report,
        !shot?"先比較入射方向。斜射時入口和出口之間還是直徑嗎？":
        !b?"零場中沒有磁力，離子沿入射方向直行。":
        sign<0?"往上偏離了。比較兩排插孔的場向和電荷的正負。":
        wall>=0?"離子先撞到腔壁。磁場太弱時，整段圓弧放不進磁區。":
        dy<126?"回到入口這側太早。試著加大半徑，或讓入射更接近水平。":
        !pass?"越過狹縫了。保持磁場，改變入射角可以讓弦比直徑短。":
        "離子穿過狹縫，卻沒進接收器。圓弧兩端和腔壁的夾角有什麼關係？"];
    }
    u.tap("fire","發射離子",26,55,()=>[s,b,a,1]);
    return [false,shot?"2r = "+f(2*r/10)+" cm    ·    ↓":f(b/10)+" T","磁力與速度垂直，指向圓弧的圓心。"];
  });

lab("induction","用磁通量寫三拍訊號",
  "把左表筆接上抽頭（負號是反接）。磁場固定，線圈從 0 μWb 起轉。每次把法線轉到一個刻度，記錄 1 秒。讓三拍電壓為 −2、+1、+1 mV。再轉可重錄。",
  "每秒的平均感應電壓等於每匝磁通變化量乘上負的匝數再除以一秒。法線與磁場平行時磁通最大，垂直時為零。匝數加倍只需一半的磁通變化。反接時改往另一邊轉，能得到同一訊號。",
  [0,100],[["terminal",48,130],["rotate",189,82],["rotate",209,74],["rotate",228,72]],([bad,N,...s],u)=>{
    const final=u.final,target=final?[-2,1,1]:[-1,0];
    const x=j=>final?344+j*36:49+j*127,y=q=>final?95-17*q:145-53*q;
    const low=final?-4:0,high=final?4:2;
    if(final){
      R(9,14,65,199,bg,steel,8);
      for(const [v,y0] of [[50,34],[100,82],[-100,130],[-50,178]]){
        const on=N===v;
        socket(27,y0,v>0?gold:blue);
        W(v===-50?29:45,v===-50?y0+23:y0+24,v>0?"+"+v:v,on?mint:dim,14);
        if(on)L(28,y0,48,y0,mint,4);
      }
      const py=[34,82,130,178,224];
      const slots=[50,100,-100,-50,0];
      u.drag("terminal","沿端子排接表筆",48,py[slots.indexOf(N)],(a,b)=>[bad,slots[py.reduce((q,v,i)=>Math.abs(v-b)<Math.abs(py[q]-b)?i:q,0)],...s],N?(N>0?"+":"")+N:"—");
    }
    if(final){
      // The normal rotates in a fixed horizontal field. The rotor
      // detents are uniform in projected area, not in angle.
      const q=s.at(-1)||0,arm=(r,v=q)=>at(228,150,r,Math.asin(v/4)-Math.PI/2);
      P(path(64,t=>at(228,150,78,-Math.PI+Math.PI*t)),steel,5);
      for(let j=-4;j<=4;j++)L(...arm(70,j),...arm(84,j),j===0?ink:dim,2);
      for(const i of [-2,0,2])W(...arm(107,i),10*i,dim,14);
      W(150,175,"−40",dim,14);W(306,175,40,dim,14);
      A(115,93,143,93,blue,3);W(114,75,"B",blue,17);
      W(214,19,"Φ = "+10*q+" μWb",gold,17);
      const t=Math.asin(q/4);
      L(...at(228,150,-31,t),...at(228,150,31,t),gold,7);
      A(228,150,...arm(58),mint,3);
      socket(228,150,gold,4);
      const [px,py]=arm(78);
      u.drag("rotate","線圈法線",Math.round(px),Math.round(py),(a,b)=>{
        const x=a-228,y=Math.max(0,150-b);
        const value=rnd(4*x/(Math.hypot(x,y)||1),-4,4);
        return [0,N,...(s.length===3?[]:s),value];
      },10*q+" μWb");
    }
    for(let k=low;k<=high;k++){
      L(x(0),y(k),x(3),y(k),k===0?dim:steel);
      if(!final)W(x(0)-22,y(k),10*k,dim,14);
    }
    W(x(0)+25,final?13:14,"μWb",dim,14);
    for(let j=0;j<4;j++){L(x(j),y(high),x(j),y(low),dim,1,true);W(x(j),final?181:173,j+" s",dim,15);}
    R(x(0)-10,y(high)-6,x(3)-x(0)+20,y(low)-y(high)+12,"none",steel,8);
    for(let i=1;i<=target.length;i++)for(let j=low;j<=high;j++)C(x(i),y(j),3.3,bg,dim,1);
    const points=[0,...s].map((v,k)=>[x(k),y(v)]);
    if(s.length)P(points,bad?red:gold,3);
    for(const [a,b] of points.slice(1))C(a,b,5,bad?red:gold);
    const volts=s.map((v,k)=>N?N*((k?s[k-1]:0)-v)/100:null);
    target.forEach((t,n)=>{
      const v=volts[n],c=v===t?mint:v==null?dim:gold;
      const a=final?163+113*n:(x(n)+x(n+1))/2;
      if(v)A(a-19*Math.sign(v),final?194:182,a+19*Math.sign(v),final?194:182,c,2);
      part(a,final?216:206,(v==null?"?":v)+" / "+t+" mV",c,final?105:111);
    });
    const sketch=stroke=>{
      // Interpolate sparse pointer events. Only the flux at each second
      // boundary determines the mean EMF, not the shape in between.
      const sample=b=>rnd((y(0)-b)/(y(0)-y(1)),low,high);
      let fail=0;
      const z=[];
      for(let k=1;k<stroke.length;k++){
        const [a,b]=stroke[k-1],[p,q]=stroke[k];
        const stop=n=>final?116+108*n:x(n);
        if(p<stop(z.length)-24)fail=1;
        while(z.length<target.length&&p>=stop(z.length+1)-6){
          const t=clamp((stop(z.length+1)-a)/(p-a||1),0,1);
          z.push(sample(b+(q-b)*t));
        }
      }
      if(z.length<target.length&&stroke.at(-1)[0]>=(final?116+108*(z.length+1):x(z.length+1))-21)z.push(sample(stroke.at(-1)[1]));
      return [fail,N,...z];
    };
    if(final)u.legacyTrace("write","畫磁通量對時間圖",116,95,sketch);
    else u.trace("write","畫磁通量對時間圖",x(0),y(0),sketch);
    return [!bad&&s.length===3&&volts.every((v,j)=>v===target[j]),
      (bad?"時間軸倒退":N?"N = "+N+"    "+volts.join(" / ")+" mV":"—")+"    ·    Φ = "+[0,...s].map(t=>10*t).join(" → ")+" μWb",
      !N?"抽頭數字表示匝數。每格磁通差 10 μWb，接上表筆才能讀到電壓。":
      bad?"時間要向右推進，請從零點重新描一次。":
      "框中是實測值和目標值。對照第一段的斜坡，反接時要往哪邊轉？換接會保留三拍，轉第四次從零重錄。"];
  });

lab("lenz","只在回程踩煞車",
  "把開關換成理想二極體。右下滑片選通 I＋ 或 I−，中間是斷路。磁鐵從遠處出發前可換極性和滑片位置。讓去程無阻力、回程有吸力，途中不能改接線。",
  "向右磁通為正。N 極靠近時磁通增加，離開時減少，兩次感應電壓反號。理想二極體只讓一種方向的電流通過。若磁極反轉，要保留同一段的煞車效果，二極體也得反接。",
  [1,0,0,0,2,0],[["oneWay",418,220],["magnet",197,108],["magnet",101,108]],([m,x,k,z,h,s,d],u)=>{
    const gate=u.final&&d!=null;
    if(u.final&&!gate)u.archive?.("讓 N 極朝向線圈，抓住磁鐵向右推近再往左拉遠。利用線圈的開關，使去程沒有感應阻力、回程受到吸力。","上排記錄剛才移動時的讀數，以向右磁通為正。開路有感應電壓，卻沒有持續電流。磁鐵退開時閉合電路會產生吸力，阻礙磁通量減少。",null);
    const a=49+96*x;R(a,84,52,48,s?red:blue);R(a+52,84,52,48,s?blue:red);W(a+26,108,s?"N":"S");W(a+78,108,s?"S":"N");
    R(42,139,211,14,bg,steel);
    L(45,151,251,151,dim,3);
    R(a+2,132,100,10,steel,dim);
    for(const d of [-1,1])socket(a+52+32*d,145,dim,6);
    for(const x of [284,404])R(x,51,8,113,steel,dim);
    P([[294,84],[314,82],[323,91],[346,84],[399,84]],steel,2);
    loop(290,108,113,94,10,k?gold:dim);
    P([[295,155],[295,202],[401,202],[401,155]],steel);
    if(!gate){L(326,202,369,202,bg,6);L(326,202,369,m?202:179,mint,3);}
    if(k){A(a+54,65,a+54+k*50,65,red,4);W(273,108,(k>0)!==!!s?"S":"N",gold);}
    // Positive flux passes through the coil to the right. Report the
    // most recent stroke, never imply a stationary magnet sustains current.
    if(h!==2){
      const sign=(x?1:-1)*(s?-1:1),loaded=x?!!h:!!(z&2);
      R(62,9,353,31,bg,steel,7);
      W(119,24,x?"→":"←",ink,21);
      W(201,24,sign>0?"ΔΦ +":"ΔΦ −",blue,17);
      W(285,24,sign>0?"ε −":"ε +",gold,17);
      W(365,24,loaded?sign>0?"I −":"I +":"I = 0",loaded?mint:dim,17);
    }
    R(42,172,210,39,bg,steel);
    if(!gate)for(const x of [326,369])socket(x,202,mint,5);
    W(146,191,"F₁ "+(h===2?"–":h?"←":"0")+"   ·   F₂ "+(x||h===2?"–":z&2?"→":"0"));
    if(gate){
      // Positive current through this lower lead points right. The
      // winding develops a rightward field for positive current.
      L(278,203,418,203,bg,10);
      R(264,186,168,42,bg,steel,6);
      for(const i of [-1,1]){
        const t=348+70*i;
        W(t+12*i,171,i>0?"I +":"I −",gold,15);
        P([[t-10*i,193],[t-10*i,211],[t+8*i,202]],gold,2,gold,true);
        L(t+8*i,191,t+8*i,213,gold,2.5);
      }
      L(285,220,411,220,steel,4);
      R(335+70*d,214,26,12,x?steel:mint,ink,2);
      u.drag("oneWay","選擇二極體方向",348+70*d,220,x?null:(p)=>{
        const q=rnd((p-348)/70,-1,1);
        return q===d?[m,x,k,z,h,s,d]:[0,0,0,0,2,s,q];
      },d<0?"I −":d?"I +":"OFF");
      u.tap("flip","翻轉磁鐵",a+52,150,x?null:()=>[0,0,0,0,2,1-s,d]);
      u.drag("magnet","推拉磁鐵",a+52,108,t=>{
        const near=+(t>=149);
        if(near===x)return [m,x,k,z,h,s,d];
        const emf=(near?-1:1)*(s?-1:1),load=+(emf===d);
        return near?[0,1,load?-1:0,1-load,load?-1:0,s,d]:[0,0,load,z+2*load,h,s,d];
      },x?"→":"←");
      const v=h===2?"—":(x?-1:1)*(s?-1:1)>0?"+":"−";
      return [z===3&&k===1,(s?"S":"N")+" · ε "+v+" · "+(d<0?"I −":d?"I +":"OFF")+" · F₁ "+(h===2?"–":h?"←":"0")+" · F₂ "+(x||h===2?"–":z&2?"→":"0"),
        x?"滑片已鎖定。先記下這次感應電壓的正負，再把磁鐵拉回。":
        !d?"中間斷路，電流不能流通。試看回程的感應電壓朝哪一邊。":
        h?"煞車出現在去程。只換磁極或只換二極體方向，哪一段會導通？":"兩個磁極都可以。回想同一磁極在去、回兩段的感應電壓有何不同。"];
    }
    u.tap("key","線圈開關",348,202,()=>[1-m,x,0,z,h,s]);
    u.tap("flip","翻轉磁鐵",a+52,150,x?null:()=>[m,0,0,0,2,1-s]);
    const move=t=>{
      const near=+(t>=149);
      if(near===x)return [m,x,k,z,h,s];
      return near?[m,1,-m,1-m,-m,s]:[m,0,m,z+2*m,h,s];
    };
    if(u.phase===1){
      u.legacy("magnet","推拉磁鐵",move);
      u.drag("stroke","推拉磁鐵",a+52,108,t=>[...move(t),0],x?"→":"←");
    }else u.drag("magnet","推拉磁鐵",a+52,108,move,x?"→":"←");
    return [z===3&&k===1&&!s,(s?"S   ":"N   ")+"F₁  "+(h===2?"–":h?"←":"0")+"   F₂  "+(x||h===2?"–":z&2?"→":"0")+"     ·     "+(m?"●──●":"I = 0"),x?"拉開時需要線圈有電流，才能提供吸力。":"想讓磁鐵靠近時沒有推力，先檢查電流路徑。"];
  });

lab("ac-generator","在轉子上裝感測器",
  "轉子等速逆時針轉。外圈金色感測器開始取樣，內圈藍色感測器結束。轉動兩個感測器，讓這一段的磁通降幅至少是峰值的 1.5 倍，平均電壓至少是正峰值的 82%。",
  "上一次磁通量向上過零，電壓最負。反過來找磁通量下降最快的位置。取樣太短時電壓雖高，磁通量降得不夠。取樣太長又會把低電壓一起平均進去。",
  [0,-1,-1],[["begin",203,72],["end",78,96]],([d,a,b,gate],u)=>{
    const point=(k,r=80)=>at(120,120,r,-deg(k));
    const read=(x,y)=>(Math.round(Math.atan2(120-y,x-120)*12/Math.PI)*15+360)%360;
    if(u.final&&(gate||!d&&a<0&&b<0)){
      if(!gate){
        u.legacy("rotor","旋轉面積向量",(x,y)=>[read(x,y),a,b]);
        u.legacy("volts","裝電壓標記",()=>[d,d,b],"tap");
        u.legacy("mag","裝磁通標記",()=>[d,a,d],"tap");
      }
      const first=gate?a:u.prior[0][1],last=gate?b:0,span=(last-first+360)%360;
      const V=k=>Math.sin(deg(k)),flux=k=>Math.cos(deg(k));
      // Constant angular speed. The mean over the conductive arc follows
      // directly from the two observed flux values, including a wrap.
      const loss=flux(first)-flux(last),avg=span?loss/deg(span):0;
      for(const i of [-1,1]){
        const x=120+107*i;
        R(x-7,51,14,138,i<0?red:blue);
        W(x,39,i<0?"N":"S",i<0?red:blue,14);
      }
      for(let j=0;j<5;j++)A(28,62+j*29,212,62+j*29,steel,1.5);
      for(const r of [48,78,96])C(120,120,r,"none",steel,2);
      for(let j=0;j<24;j++)L(...point(15*j,79),...point(15*j,j%6?84:90),dim,1.6);
      L(...point(d+90,66),...point(d-90,66),dim,6);
      for(const i of [-1,1])socket(...point(d+90*i,66),gold,6);
      A(120,120,...point(d,60),mint,3.5);C(120,120,5,ink);
      if(span){
        P(path(90,t=>point(first+span*t,75)),gold,6);
        A(...point(first+span*.5-4,75),...point(first+span*.5+4,75),ink,2.5);
      }
      for(const [angle,r,c] of [[first,96,gold],[last,48,blue]]){
        L(...point(angle,75),...point(angle,r),c,4);
        C(...point(angle,r),9,bg,c,3);
      }
      u.drag("begin","外圈 · 開始取樣",...point(first,96),(x,y)=>[read(x,y),read(x,y),last,1]);
      u.drag("end","內圈 · 結束取樣",...point(last,48),(x,y)=>[read(x,y),first,read(x,y),1]);
      const X=k=>252+208*k/360,ranges=span?(last>first?[[first,last]]:[[first,360],[0,last]]):[];
      W(353,15,first+"° → "+last+"°  ("+span+"°)",ink,15);
      for(const [fn,c,y] of [[V,red,70],[flux,blue,175]]){
        const Y=k=>y-33*fn(k);
        L(X(0),y,X(360),y,dim);
        for(let k=0;k<=360;k+=90)L(X(k),y-36,X(k),y+36,steel,1.2,true);
        P(path(90,t=>[X(t*360),Y(t*360)]),c,2);
        for(const [l,h] of ranges){
          if(h<=l)continue;
          if(fn===V){
            for(let k=l+2;k<h;k+=5)L(X(k),y,X(k),Y(k),"#e675704f",2.6);
            L(X(l),y-33*avg,X(h),y-33*avg,avg>=.82?mint:ink,2,true);
          }
          P(path(40,t=>{const k=l+(h-l)*t;return [X(k),Y(k)];}),c,4);
        }
        for(const [k,col] of [[first,gold],[last,blue]]){
          L(X(k),y-36,X(k),y+36,col,1.5,true);
          C(X(k),Y(k),5,col,bg);
        }
      }
      W(356,122,"Ū / Uₘ   "+(span?f(100*avg,1)+"%":"—"),avg>=.82?mint:red,16);
      W(356,226,"−ΔΦ / Φₘ   "+f(loss,3),loss>=1.5?mint:blue,16);
      return [loss>=1.5&&avg>=.82,first+"° → "+last+"° · −ΔΦ "+f(loss,3)+" Φₘ · Ū "+(span?f(100*avg,1)+"% Uₘ":"—"),
        !span?"兩個感測器重合了。從外圈金點沿逆時針走到內圈藍點，這段角度決定取樣時間。":
        loss<=0?"要讓磁通量從取樣開始到結束有所下降。上次磁通量向上過零時，感應電壓是哪個符號？":
        loss<1.5?"磁通降幅還不夠。沿著磁通量下降的那一段，把兩個取樣點拉開試試。":
        "轉子等速時，把電壓對轉角的有號面積除以取樣角度，就得到平均感應電壓。能避開兩端較低的電壓，又保留足夠的磁通降幅嗎？"];
    }
    R(7,50,19,140,red);R(214,50,19,140,blue);
    W(16,35,"N",red,16);W(224,35,"S",blue,16);
    for(let j=0;j<5;j++)A(30,62+j*29,210,62+j*29,steel);
    C(120,120,80,"none",dim);L(...point(d+90,64),...point(d-90,64),gold,6);
    for(let n=0;n<24;n++)L(...point(15*n,76),...point(15*n,n%6?81:86),dim,1);
    for(const s of [-1,1])socket(...point(d+s*90,64),gold,6);
    C(120,120,7,steel,dim);
    A(120,120,...point(d,62),mint,4);
    // The two sensors can occupy the same angle. Use concentric
    // indicators rather than painting the later marker over the first.
    if(a>=0)C(...point(a,105),5.5,red,bg,1);
    if(b>=0)C(...point(b,105),a===b?8:6,"none",blue,3);
    const v=k=>Math.sin(deg(k)),q=k=>Math.cos(deg(k));
    for(const [fn,c,y,txt] of [[v,red,64,"U"],[q,blue,174,"Φ"]]){
      W(249,y,txt,c);L(273,y,451,y,steel);P(path(60,t=>[273+178*t,y-36*fn(360*t)]),c,3);
      for(let j=0;j<=4;j++)L(273+44.5*j,y-42,273+44.5*j,y+42,steel,1,true);
      const pin=txt==="U"?a:b;
      if(pin>=0){
        const u=273+178*pin/360;
        L(u,y-42,u,y+42,c,1.5,true);
        C(u,y-36*fn(pin),8,"none",c,2);
      }
      if(txt==="Φ"){
        // Tangent to Φ, with angular advance measured counterclockwise.
        const tangent=k=>[273+178*k/360,y-36*(q(d)-v(d)*deg(k-d))];
        L(...tangent(Math.max(0,d-35)),...tangent(Math.min(360,d+35)),violet,2.5);
      }
      C(273+178*d/360,y-36*fn(d),5,gold);
    }
    u.drag("rotor","旋轉面積向量",...point(d),(x,y)=>[read(x,y),a,b]);
    u.tap("volts","裝電壓標記",250,32,()=>[d,d,b]);
    u.tap("mag","裝磁通標記",250,142,()=>[d,a,d]);
    return [a>=0&&b>=0&&v(a)>.99&&q(b)<-.99,d+"°    U/Uₘ = "+f(v(d))+"    Φ/Φₘ = "+f(q(d)),"沿逆時針找藍線下降最快的點，再找它的谷底。"];
  });

lab("transformer","雙電壓繞組抽頭",
  "兩盞燈改接同一條白色回線。把三個插頭接到抽頭排，讓 A 燈重現第一次中點對零端的電壓，B 燈重現第二次跨兩抽頭的電壓。白線可以移動，跨接電表仍然量 A、B 兩個插頭。",
  "燈的兩端是它自己的插頭與白色回線。移白線會改變兩盞燈的電壓，跨接電表卻不動。燈接在白線的同側時，跨接讀數是兩燈電壓的差值大小。分居兩側時，讀數則是兩者的和。",
  [2,7,0],[["return",359,61],["lampA",297,133],["lampB",421,169]],([a,b,h,common],u)=>{
    const y=j=>187-19*j,V=1.5*Math.abs(a-b);
    R(56,35,154,152,"none",steel);R(72,51,122,120,"none",steel);
    for(const u of [60,65,70]){
      L(u,38,u+136,38,steel,3);
      L(u,182,u+136,182,steel,3);
    }
    for(const x of [64,202])L(x,36,x,181,steel,9);
    for(let j=0;j<16;j++)R(41,36+j*9.5,46,7,"none",gold);
    for(let j=0;j<8;j++)R(179,y(j)-16,46,13,"none",blue);
    W(73,215,"24 V ∿");W(133,111,"240");
    const shared=u.final&&(common!=null||a===8&&b===2);
    if(shared){
      // The same neutral lug is the reference for both lamps. Moving
      // this one conductor never changes the voltage across the two taps.
      const c=common??4,first=u.prior[0][0]*1.5,second=Math.abs(u.prior[1][0]-u.prior[1][1])*1.5;
      const A=1.5*Math.abs(a-c),B=1.5*Math.abs(b-c);
      if(common==null){
        u.legacy("outA","燈 A 抽頭",(_,t)=>[rnd((187-t)/19,0,8),b,h]);
        u.legacy("outB","燈 B 抽頭",(_,t)=>[a,rnd((187-t)/19,0,8),h]);
        u.legacy("checkAB","量兩抽頭間的電壓",null,"btn");
        u.legacy("tie","連動兩個抽頭",(_,t)=>{
          const z=rnd((y((a+b)/2)-t)/19,-Math.min(a,b),8-Math.max(a,b));
          return [a+z,b+z,h];
        });
      }
      const Y=j=>187-18*j;
      W(133,77,"① "+first+" V",violet,15);W(133,145,"② "+second+" V",violet,15);
      W(191,215,"UAB "+V+" V",mint,15);
      for(let j=0;j<=8;j++){
        L(225,y(j),234,Y(j));W(255,Y(j),j*15,dim,13);
        L(272,Y(j),444,Y(j),j?steel:dim,1.4);
        for(const x of [297,359,421])socket(x,Y(j),dim,4);
      }
      W(359,14,"C",ink,15);
      P([[359,Y(c)],[375,Y(c)+6],[375,218]],ink,3);
      L(323,218,395,218,ink,3);
      for(const [n,x,voltage,col,label] of [[a,297,A,gold,"A"],[b,421,B,blue,"B"]]){
        W(x,14,label+" "+voltage+" V",col,15);
        const k=x<359?1:-1,X=x+25*k;
        P([[x,Y(n)],[x-16*k,Y(n)+6],[x-16*k,218],[X,218]],col,3);
        C(X,218,11,bg,voltage?col:steel,2);
        if(voltage)C(X,218,3+voltage*.45,col);
        L(x-12,Y(n),x+12,Y(n),col,6);
        u.drag("lamp"+label,"燈 "+label+" 抽頭",x,Y(n),(_,t)=>{
          const w=rnd((187-t)/18,0,8);
          return [label==="A"?w:a,label==="B"?w:b,h,c];
        });
      }
      L(346,Y(c),372,Y(c),ink,6);
      u.drag("return","兩燈共用回線 C",359,Y(c),(_,t)=>[a,b,h,rnd((187-t)/18,0,8)]);
      const reading="AC "+A+" V · BC "+B+" V · AB "+V+" V · C "+c*15+" / 120";
      return [A===first&&B===second,reading,
        !A||!B?"有一盞燈的兩個接點搭在同一抽頭。沿白線往回找，這盞燈實際跨過幾匝？":
        (a-c)*(b-c)<0?"白線在兩插頭之間，兩段電壓相加最多只有整個繞組的電壓。兩筆目標加起來有多大？":
        A!==first?"① 是第一次量到的中點電壓。A 和 C 之間要隔幾格？白線可以接在上方。":
        "保持 A、C 距離，讓 B、C 跨過和第二次量測相同的匝數。也可以把三個插頭一起上下對調。"];
    }
    for(let j=0;j<=8;j++){
      L(225,y(j),234,y(j));W(258,y(j),j*15+"",dim,13);
      L(278,y(j),410,y(j),j?steel:dim,1);
      for(const x of [316,410])C(x,y(j),3,dim);
    }
    for(const [d,x,letter,c] of [[a,316,"A",gold],[b,410,"B",blue]]){
      P([[x,y(d)],[x+23,y(d)+6],[x+23,198],[x,198]],c,1.7);
      L(x-14,y(d),x+14,y(d),c,6);W(x,215,letter+(h?"":"  "+d*1.5+" V"),c,15);
      u.drag("out"+letter,"燈 "+letter+" 抽頭",x,y(d),(_,t)=>[letter==="A"?rnd((187-t)/19,0,8):a,letter==="B"?rnd((187-t)/19,0,8):b,h]);
    }
    u.btn("checkAB","量兩抽頭間的電壓",h?null:()=>[a,b,1]);
    if(h){
      const hi=y(Math.max(a,b)),lo=y(Math.min(a,b));
      P([[332,y(a)],[362,y(a)],[362,y(b)],[394,y(b)]],mint,3);
      if(lo!==hi)L(233,lo,233,hi,mint,4);
      W(363,215,V+" V",mint);
    }
    if(u.final){
      // The linkage changes both tap voltages by the same increment.
      // At either end stop, never let one plug slide past the other.
      const mid=y((a+b)/2);
      P([[433,y(a)],[457,y(a)],[457,y(b)],[433,y(b)]],violet,3);
      C(457,mid,14,bg,violet,2);
      if(Math.abs(a-b)<8)u.drag("tie","連動兩個抽頭",457,mid,(_,t)=>{
        const z=rnd((mid-t)/19,-Math.min(a,b),8-Math.max(a,b));
        return [a+z,b+z,h];
      });
    }
    return [h&&a===4&&b===6,"A  "+a*15+" → "+a*1.5+" V    B  "+b*15+" → "+b*1.5+" V"+(h?"    UAB = "+V+" V":""),
      V===3?"相差 3 V 的接法很多。兩燈各自對零端是多少伏特？":
      "插頭每移一格就相差 15 匝。請從一次側的匝數和電壓估算每格電壓。"];
  });

// Analyser only. A finite common reluctance feeds the working gap and
// a parallel shunt. The latter's permeance scales with the overlap p.
// With fixed excitation and a linear core, 1/Ba is affine in p. Calibrate
// the fully covered and uncovered poles to B0 and 1.08 B0 respectively.
function neonShunt(scale){
  return 384-168*clamp((1080/scale-1)/.08,0,1);
}
lab("mass-spec","從氖光點裡選出稀有同位素",
  "速率和 A 杯固定。抽拉磁分路片改變分析磁場 Bₐ，調整狹縫和 B 杯。三種一價氖離子各七顆，A 只收 ²¹Ne 至少五顆，B 只收 ²²Ne 至少四顆。杯緣也算。紫線是原磁場 B₀ 下的 ²⁰Ne 中心。",
  "選速器直通時 v = E/Bₛ。分路片覆住兩磁極的面積越大，分走的磁通越多，分析磁場 Bₐ 越弱。比較落點距離 2R = 2mv/(qBₐ) 和兩束間距的變化。收窄狹縫能減少混入，也會攔下想收的離子。",
  [180,6,17,175],[["shunt",324,166],["slit",438,72],["monitor",254,42]],([edge,w,e,left,scale=0,ref=scale?edge+14:0],u)=>{
    // The selector passes either packet at 0.10 T. In the analyser a
    // central ²⁰Ne⁺ impact is 200 mm at 100 km/s and 240 mm at 120 km/s.
    const a=e*10,cm=q=>f(q/10,1)+" cm";
    if(!u.final){
      const X=q=>50+3.8*(q-180),open=e===20||e===24,hit=open&&Math.abs(edge-a)<=5;
      const field=e/2,b=40+(e-16)*19,beam=e===20?mint:gold;
      W(125,16,"E "+field+" kV/m",gold);
      W(281,16,"Bₛ 0.10 T",blue,15);W(403,16,"Bₐ ≈ 0.207 T",dim,15);
      for(const s of [-1,1]){
        const y=77+s*42;L(85,y,272,y,s<0?red:blue,10);
        for(let j=0;j<5;j++){
          const p=102+38*j;
          L(p-4,y,p+4,y,bg,2);if(s<0)L(p,y-3.8,p,y+3.8,bg,2);
        }
      }
      for(let j=0;j<4;j++)mark(112+45*j,77,-1);
      for(const z of [55,99])R(275,z-19,12,38,steel,dim);
      // Exact uniform crossed-field trajectories. Separate the E/B
      // drift from the cyclotron motion, stopping at the plate or exit.
      for(const [t,color] of [[20,mint],[24,gold]]){
        const arc=b=>[85+4.8*(e*b+(t-e)*Math.sin(b)),77+4.8*(e-t)*(1-Math.cos(b))];
        let lo=0,hi=3;
        for(let i=0;i<15;i++){
          const m=(lo+hi)/2,[x,y]=arc(m);
          if(x<275&&Math.abs(y-77)<37)lo=m;else hi=m;
        }
        W(42,t===20?58:94,(t===20?"100":"120"),color,15);
        L(23,77,85,77,color,2);
        P(path(36,h=>arc(h*lo)),color,3);
        if(t===e){A(273,77,297,77,color,3);L(297,77,318,77,color,3);}
      }
      W(41,118,"km/s",dim,13);
      mark(332,47,1);
      if(open){
        // Only a transmitted beam defines the diameter. The independent
        // collector scale below magnifies the same measured distance.
        const r=a/8,m=77+r;
        P(path(36,t=>[318+r*Math.sin(Math.PI*t),m-r*Math.cos(Math.PI*t)]),beam,3);
        C(318,m+r,4,beam);
        for(const s of [-1,1]){
          const y=m+s*r;
          L(301,y,314,y,dim,1.5);A(305,m+9*s,305,y,dim,1.5);
        }
        W(305,m,"2R",ink,15);
      }
      R(361,34,103,86,bg,steel,8);
      W(412,51,"²⁰Ne⁺",ink);
      W(412,79,open?cm(a):"—",open?beam:dim);
      W(412,103,"N = "+(hit?1:0),gold);
      L(40,149,268,149,steel,6);
      for(let j=0;j<=12;j++)L(40+19*j,139,40+19*j,j%2?145:151,dim,1.5);
      R(b-6,139,12,20,gold,bg);
      u.drag("field","選速器電場",b,149,x=>[edge,w,16+rnd((x-40)/19,0,12),left,...(scale?[scale]:[])],field+" kV/m");
      W(394,150,"x  "+cm(edge),gold);
      L(31,195,449,195,steel,5);
      for(let q=180;q<=280;q+=20){L(X(q),190,X(q),201,dim);W(X(q),176,q/10,ink,14);}
      if(open){L(X(a),187,X(a),209,beam,2);C(X(a),195,5,beam);}
      P([[X(edge-5),193],[X(edge-5),215],[X(edge+5),215],[X(edge+5),193]],gold,4);
      u.drag("cup","移動集電杯",X(edge),215,x=>[rnd(180+(x-50)/3.8,180,280),w,e,left,1000],edge+" mm");
      // Only the engraved two-centimetre divisions catch the handle.
      // All intermediate millimetres remain reachable by pointer and key.
      u.detents("cup",(x,y)=>{
        const stop=X(180+20*rnd((x-50)/76,0,5));
        return [Math.abs(stop-x)<=2?stop:x,y];
      });
      u.legacy("divider","移動集電杯",x=>[rnd(180+(x-50)/3.8,180,280),w,e,left]);
      return [false,"E "+field+" kV/m · v "+(open?e*5+" km/s":"—")+" · ²⁰Ne⁺ "+(open?"2R "+cm(a):"—")+" · x "+cm(edge)+" · N "+(hit?1:0),""];
    }
    if(!scale)u.archive?.("沿用剛才的速率和分析磁場，送入三種等電荷的氖離子，每種七顆。拖動金色杯口兩緣，必要時收窄入射狹縫。只收 ²¹Ne，至少五顆，杯緣上的點也算。",
      "選速器內電力與磁力抵銷時，v = E/B。進入分析磁場後，半圓直徑與質量成正比。中心落點由質量和速率決定，入射位置會平移整條軌跡。收窄狹縫能減少重疊，也會損失計數。",null);
    if(scale&&!ref)u.archive?.("鎖住剛才的集電杯，沿用選定速率。三種一價氖離子各七顆。改變分析磁場 Bₐ 與入射狹縫，只收 ²¹Ne 至少五顆，杯緣也算。B₀ 是原磁場，紫線保留當時的 ²⁰Ne 落點。","選速器內電力與磁力抵銷時，v = E/B。進入分析磁場後，半圓直徑與質量成正比。增加分析磁場會縮小直徑，質量越大、落點移動越多。入射位置則平移整條軌跡。收窄狹縫能減少重疊，也會損失計數。",null);
    // The new instrument has a second, independently movable cup, 8 mm
    // across. The mechanical stop leaves at least 1 mm between the rims.
    // The readout magnifies the same physical strip. Colours distinguish
    // the two jaws, not mass. Where rays coincide their counts add.
    const x=q=>scale?38+6*(q-a+26):38+8.6*(q-a+9),admit=j=>w>0&&Math.abs(j*2)<=w;
    const counts=[0,0,0],witness=[0,0,0],spectrum=new Map();
    for(let i=0;i<3;i++)for(let j=-3;j<=3;j++)if(admit(j)){
      const at=(a+i*e/2)*1000/(scale||1000)+j*2;
      spectrum.set(at,(spectrum.get(at)||0)+1);
      if(at>=left&&at<=edge)counts[i]++;
      if(ref&&Math.abs(at-ref)<=4)witness[i]++;
    }
    W(107,15,(ref?"²⁰Ne⁺  2R₀ ":"²⁰Ne⁺   ")+cm(a),violet);
    W(292,15,e*5+" km/s",blue);
    if(scale)W(ref?79:116,36,"Bₐ / B₀ = "+f(scale/1000,3),gold,15);
    const lo=x(left),hi=x(edge);
    if(ref){
      const l=x(ref-4),h=x(ref+4);
      // The moving cup can cover any graduation. Label the right end
      // of its track, clear of both the handle and the speed above.
      W((lo+hi)/2,36,"A",gold,14);W(x(edge+16)+26,42,"B",blue,14);
      R(l,57,h-l,60,"#183658","none",0);
      P([[l,117],[l,52],[h,52],[h,117]],blue,2);
      L(x(edge+5),42,x(edge+16),42,steel,4);
      ticks(x(edge+5),42,x(edge+16),42,11,5);
      R(x(ref)-6,37,12,13,blue,bg);
      u.drag("monitor","移動對照杯 B",x(ref),42,p=>
        [edge,w,e,left,scale,rnd(a-26+(p-38)/6,edge+5,edge+16)],ref+" mm");
    }
    R(lo,57,hi-lo,60,"#304054","none",0);
    L(x(a),50,x(a),122,violet,2,true);
    L(38,116,x(a+32),116,dim,3);
    for(let q=a-(scale?20:5);q<=a+30;q+=scale?10:5){
      L(x(q),116,x(q),123,dim,1.5);W(x(q),135,q/10,dim,13);
    }
    // Display nearby hits on staggered rows while retaining their exact
    // horizontal coordinates. The jaw test is made before display.
    const rows=[];
    for(const [q,n] of [...spectrum].sort(([a],[b])=>a-b)){
      const color=q>=left&&q<=edge?mint:ref&&Math.abs(q-ref)<=4?blue:ink;
      for(let j=0;j<n;j++){
        let row=0;
        while(rows[row]>x(q)-9)row++;
        rows[row]=x(q);
        L(x(q),114,x(q),92-row*21,color,2);
        C(x(q),92-row*21,4,color);
      }
    }
    if(!scale)for(const [x,y] of [[lo,42],[hi,168]]){
      L(x,y<100?42:53,x,y<100?118:120,gold,2);
      if(y>100)L(x,148,x,168,gold,3);
      R(x-7,y-7,14,14,gold,bg);
    }
    P([[lo,48],[lo,53],[hi,53],[hi,48]],gold,2);
    if(scale){
      for(const x of [lo,hi])L(x,53,x,117,gold,2);
      const setField=(x,b)=>[edge,w,e,left,1000+2*rnd((x-44)/8.4,0,40),b];
      const value="Bₐ/B₀ "+f(scale/1000,3);
      if(ref){
        // The iron plate slides in front of both poles. Only the strip
        // over the pole faces carries the diverted flux.
        const grip=neonShunt(scale),tail=grip-168;
        R(48,151,336,30,bg,steel,4);
        for(const [y,c] of [[151,red],[181,blue]]){
          L(17,y,216,y,c,5);R(9,y-4,19,8,c);
        }
        W(19,166,"Bₐ",gold,14);
        L(39,151,39,181,dim,8);
        for(let i=0;i<4;i++)L(33,158+5*i,45,156+5*i,gold,2.5);
        R(tail,153,168,26,steel,dim,3);
        if(tail<216)R(tail,155,216-tail,22,"#183658","none",0);
        for(let x=60;x<216;x+=24)if(x>tail+4)A(x,158,x,174,blue,2);
        R(grip-7,151,14,30,gold,bg,3);
        for(const i of [-3,0,3])L(grip+i,159,grip+i,173,bg,1.5);
        u.drag("shunt","抽拉磁分路片",grip,166,x=>{
          const p=clamp((384-x)/168,0,1);
          return [edge,w,e,left,1000+2*rnd((1080/(1+.08*p)-1000)/2,0,40),ref];
        },value);
        u.legacy("sector","分析磁場",x=>setField(x,ref));
        u.legacy("magnet","分析磁場",x=>setField(x,0));
      }else{
        L(44,168,380,168,steel,5);
        ticks(44,168,380,168,40,5);
        W(20,167,"Bₐ",gold,14);
        u.drag("magnet","分析磁場",44+4.2*(scale-1000),168,x=>setField(x,0),value);
      }
    }else{
      u.drag("left","集電杯左緣",lo,42,p=>[edge,w,e,rnd(a-9+(p-38)/8.6,a-9,edge-1)],left+" mm");
      u.drag("divider","集電杯右緣",hi,168,p=>[rnd(a-9+(p-38)/8.6,left+1,a+32),w,e,left],edge+" mm");
    }
    const gap=w*10;
    R(402,26,67,171,bg,steel,7);
    for(const s of [-1,1]){
      R(409,s<0?32:112+gap,53,s<0?80-gap:78-gap,steel);
      L(409,112+s*gap,462,112+s*gap,blue,3);
    }
    for(let j=-3;j<=3;j++)C(417,112+20*j,3.7,admit(j)?blue:bg,dim,1);
    u.drag("slit","入射狹縫半寬",438,112-gap,(_,y)=>[edge,rnd((112-y)/10,0,7),e,left,...(scale?[scale,ref]:[])],"±"+w+" mm");
    W(435,216,"±"+w+" mm",blue,14);
    if(ref){
      const dirtyA=counts[0]+counts[2],dirtyB=witness[0]+witness[1];
      for(let j=0;j<3;j++){
        const x=74+122*j;
        W(x,196,["²⁰Ne","²¹Ne","²²Ne"][j],ink,15);
        W(x-38,221,"A",gold,15);
        W(x-18,221,counts[j],j===1?mint:counts[j]?red:dim,17);
        W(x+15,221,"B",blue,15);
        W(x+37,221,witness[j],j===2?blue:witness[j]?red:dim,17);
        L(x,214,x,228,steel,2);
      }
      L(19,207,371,207,steel,1);
      const pair="A "+cm(edge-5)+" · B "+cm(ref)+" · Δx "+(ref-edge+5)+" mm";
      return [!dirtyA&&!dirtyB&&counts[1]>=5&&witness[2]>=4,
        "Bₐ / B₀ "+f(scale/1000,3)+" · ±"+w+" mm · "+pair+" · ²⁰Ne / ²¹Ne / ²²Ne · A "+counts.join(" / ")+" · B "+witness.join(" / "),
        w<4?"數一數還能通過狹縫的光點。兩杯都要有足夠的離子。":
        !counts[1]?"原落點正比於質量，反比於分析磁場。要把較重的離子移回同一個杯口，哪個量要變大？":
        dirtyA?"不同顆粒可能同時到達杯口。試縮窄入射狹縫，再看左右兩種氖的計數。":
        counts[1]<5?"杯內沒有其他同位素，卻漏接了部分 ²¹Ne。比較兩緣旁的短柱。":
        dirtyB?"第二杯混入較輕的離子。看它的左緣是否切進第一束，或兩束本身已經重疊。":
        "兩種離子只差一個質量單位。用第一杯測得的軌道直徑估算相鄰兩束的間距，沿刻度移動第二杯。"];
    }
    for(let j=0;j<3;j++){
      const x=84+122*j,c=j===1?mint:counts[j]?red:dim;
      R(x-55,193,110,35,bg,c,7);W(x,211,["²⁰Ne","²¹Ne","²²Ne"][j]+"   "+counts[j],c);
    }
    const mixed=counts[0]+counts[2];
    return [!mixed&&counts[1]>=5,(scale?"Bₐ / B₀ "+f(scale/1000,3)+"   ·   ":"")+"x "+f(left/10,1)+" – "+cm(edge)+" · ±"+w+" mm · ²⁰Ne / ²¹Ne / ²²Ne   "+counts.join(" / "),
      w<4?"入射孔已遮掉太多粒子。數一數仍能通過的光點。":
      scale&&!counts[1]?"原落點正比於質量，反比於分析磁場。要把較重的離子移回同一個杯口，哪個量要變大？":
      scale&&mixed?"不同顆粒可能同時到達杯口。試縮窄入射狹縫，再看左右兩種氖的計數。":
      !counts[1]?"同速同電荷時，半圓直徑正比於質量。紫線是 ²⁰Ne 的中心，²¹Ne 的中心在哪裡？":
      mixed?"高柱表示多顆離子落在同一位置。看兩側計數，試著移動杯緣或收窄入射狹縫。":"杯內沒有其他同位素，卻漏接了部分 ²¹Ne。比較兩緣旁的短柱。"];
  });

kit.studio.labs.get("mass-spec").shuntPosition=neonShunt;

lab("ampere-force","鬆開夾具也不翻轉的導線",
  "20 cm 橫桿重 120 mN，另加 40 mN 可移動配重。沿桿移動紫色配重，調整通電區兩端。2 A，磁場 0.5 T 向內。讓兩端夾具都讀零，再鬆開。配重不在正中央也能做到嗎？",
  "向上磁力要等於桿與配重的總重。磁力作用在通電區中點，重力作用在新的重心。把配重往右移 4 cm，總重心只往右移 1 cm。鬆夾後的傾斜表示剛放手的運動趨勢。",
  [-1,2,12,0],[["load",306,211],["left",125,66],["right",389,169],["free"]],([s,a,b,z,t],u)=>{
    const loaded=u.final&&t!=null,W0=loaded?160:120,center=loaded?7.5+t/4:10;
    const F=s*10*(b-a),mid=(a+b)/2,Fr=(W0*center-F*mid)/20,Fl=W0-F-Fr;
    // Initial acceleration after release, rescaled for this drawing.
    // For the clamped bare rod keep the familiar reference geometry.
    const gyration=loaded?25+.75*(center-10)**2+.25*(center-t)**2:100/3;
    const acc=q=>W0-F-F*(mid-center)*(q-center)/gyration;
    const scale=Math.min(.2,34/Math.max(1,Math.abs(acc(0)),Math.abs(acc(20))));
    const X=q=>75+16.5*q,Y=q=>117+(z?scale*acc(q):0);
    if(u.final&&!loaded)u.archive?.("20 cm 均勻橫桿重 120 mN。調整兩個通電接點，讓兩端夾具都不用施力，再鬆開夾具。電流 2 A，磁場 0.5 T 向內。","磁力分布在兩接點間，合力作用在這一段的中點。要抵銷重力，磁力還必須穿過棒的重心，否則鬆開後仍有轉動。",null);
    const state=(s,a,b,z)=>[s,a,b,z,...(t==null?[]:[t])];
    for(let i=1;i<=7;i++)for(let j=1;j<=3;j++)mark(42+i*50,31+j*43,-1,steel);
    L(75,Y(0),405,Y(20),dim,8);L(X(a),Y(a),X(b),Y(b),gold,8);
    A(X(mid)-24*s,Y(mid)-14,X(mid)+24*s,Y(mid)-14,gold,3);
    if(loaded){
      L(X(4),211,X(18),211,steel,4);
      for(let i=4;i<=18;i++)L(X(i),205,X(i),217,dim,i%2?1:2);
      L(X(t),Y(t),X(t),200,gold,1.5,true);
      R(X(t)-10,Y(t)-11,20,22,violet,bg,3);
      L(X(center),Y(center)+6,X(center),187,red,1.5,true);
      W(236,43,"40 mN · "+t+" cm",violet,15);
      u.drag("load","沿桿移動配重",X(t),211,x=>[s,a,b,0,rnd((x-75)/16.5,4,18)],t+" cm");
    }
    A(X(center),Y(center),X(center),Y(center)+.23*W0,red,4);A(X(mid),Y(mid),X(mid),Y(mid)-.23*F,mint,4);
    for(const [t,val] of [[0,Fl],[20,Fr]]){
      R(X(t)-10,44,20,27,steel);
      for(const s of [-1,1])L(X(t)+s*7,66,X(t)+s*7,z?84:111,gold,2);
      if(!z)L(X(t),71,X(t),117,ink,3);
      W(X(t),22,z?"—":f(val,1)+" mN",val?gold:mint,15);
    }
    for(const t of [a,b])socket(X(t),Y(t),gold,6);
    ticks(75,187,405,187,20,5);
    R(26,193,78,30,bg,steel);
    A(65-s*28,208,65+s*28,208,gold,2);
    L(X(a),66,X(a),Y(a),dim,2,true);L(X(b),Y(b),X(b),169,dim,2,true);
    u.drag("left","左接點",X(a),66,x=>state(s,rnd((x-75)/16.5,0,9),b,0),a+" cm");
    u.drag("right","右接點",X(b),169,x=>state(s,a,rnd((x-75)/16.5,11,20),0),b+" cm");
    W(240,24,a+" – "+b+" cm");if(!loaded)W(240,214,"I = 2 A");
    if(u.final)u.tap("polarity","反轉導線電流",65,208,()=>state(-s,a,b,0));
    else{
      u.legacy("polarity","反轉導線電流",()=>[-s,a,b,0],"tap");
      u.tap("reverse","反轉導線電流",65,208,()=>[-s,a,b,0,8]);
    }
    if(u.final)u.btn("free",z?"夾回水平位置":"鬆開兩端",()=>state(s,a,b,1-z));
    if(loaded)return [z&&Fr===0&&Fl===0,"F ↑ "+F+" mN · W ↓ "+W0+" mN · τ "+f(F*(mid-center))+" mN·cm · "+t+" cm",
      F!==W0?"先讓左右夾具的讀數相加為零。注意磁力要連配重一起托住。":
      Fr!==0?"紅色合重力與綠色磁力大小相等，作用線重合嗎？可以挪配重，或平移通電區。":"鬆開兩端，檢查是否仍然水平。"];
    return [z&&Fr===0&&Fl===0,"F ↑ = "+F+" mN   ·   F − W = "+(F-120)+" mN   ·   τ = "+f(F*(mid-10))+" mN·cm",
      F!==120?"通電長度決定磁力大小。先讓磁力和重力等大反向。":
      "若夾具仍有一正一負兩個讀數，試著平移整段通電區。"];
  });

lab("motional-emf","往返都替同一端送電",
  "每趟穿越 0.50 m 長的磁區，B = 0.5 T，負載 1 Ω。調速後把導棒拉到對面。兩趟各向負載正端送入 50 mC，合計釋放 25 mJ 熱量。可以在折返點換線和改速。",
  "棒的電動勢 Bℓv 隨速率增大，通過磁區的時間卻縮短。電流乘時間就是送入的電荷，電流平方乘電阻和時間是熱量。反轉接線只會改變送電方向。",
  [0,1,1,0,0],[["speed",337,206],["traverse",407,98],["swap"],["speed",436,206],["traverse",156,98]],([n,s,v,a,b,newRun],u)=>{
    const pulse=u.final&&newRun;
    if(u.final&&!pulse)u.archive?.("導棒在 0.5 T 磁區中等速往返各一次。調速後沿軌道拖動金色導棒到對面。每趟開始前可在區外切換接線，讓兩趟都向負載送出 +0.2 V。","動生電動勢的方向隨速度反轉。回程交換負載接線，便可讓負載兩端的極性保持一致。",null);
    const x=n===1?407:156,e=(n===1?-1:1)*s*v*.1;
    for(let i=0;i<5;i++)for(let j=0;j<2;j++)mark(181+49*i,77+j*43,-1,blue);
    // Fixed reference at the load. Swapping the leads changes which
    // rail drives the red terminal, never the motional EMF in the bar.
    for(const d of [-1,1]){
      const y=98+d*53,y2=98+d*s*53;
      L(145,y,426,y,dim,4);L(68,y,68,99,dim,3);
      const c=d<0?red:blue;
      L(68,y,145,y2,bg,7);L(68,y,145,y2,c,3);
      socket(68,y,c,5);W(39,y,d<0?"+":"−",c,18);
    }
    part(68,99,pulse?"1 Ω":"R",s>0?gold:violet,47);
    for(const h of [45,151]){
      for(const t of [145,418])R(t-5,h-9,10,18,steel,dim);
      R(x-12,h-8,24,16,bg,gold);
    }
    L(x,37,x,159,gold,8);W(279,24,"ℓ = 0.20 m");
    A(265,98,265+(n===1?-1:1)*(23+15*v),98,mint,4);
    C(n===1?156:407,98,17,"none",mint,2.5);
    for(let j=0;j<3;j++)L(238+99*j,196,238+99*j,216,dim,2);
    for(const [i,q] of [a,b].entries()){
      const u=174+126*i;
      if(pulse){
        L(u,174,u+102,174,steel,2);
        for(let j=0;j<=6;j++)L(u+17*j,171,u+17*j,177,dim,1);
        if(q){
          const height=q*52;
          R(u,174-Math.max(0,height),10.2/Math.abs(q),Math.abs(height),q>0?red:blue);
        }
        continue;
      }
      L(u,173,u+102,173,steel,5);
      L(u+51,164,u+51,182,dim,2);
      if(q)L(u+51,173,u+51+165*q,173,q>0?red:blue,5);
    }
    L(238,206,436,206);W(159,206,v+" m/s");
    const options=newRun?[1]:[];
    u.drag("speed","行進速率",139+99*v,206,p=>[n,s,rnd((p-139)/99,1,3),a,b,...options],v+" m/s");
    u.tap("swap","對調引線",68,177,()=>[n,-s,v,a,b,...options]);
    const cross=()=>n===1?[2,s,v,a,e]:[1,s,v,e,0];
    if(!pulse)u.legacy("go",n===1?"走回程":"走去程",cross,"btn");
    // The regulator fixes the speed. Fingers control the rail travel,
    // so a slow swipe has identical physics to keyboard or touch input.
    const travel=(p,t)=>(n===1?p<=190:p>=373)&&Math.abs(t-98)<=66?cross():[n,s,v,a,b];
    const label=n===1?"拖動導棒回程":"拖動導棒去程";
    if(!u.final){
      u.legacy("traverse",label,travel);
      u.drag("stroke",label,x,98,(p,t)=>[...travel(p,t),1],n===1?"←":"→");
    }else u.drag("traverse",label,x,98,(p,t)=>[...travel(p,t),...options],n===1?"←":"→");
    if(pulse){
      // In a 1 Ω load each voltage reading is numerically the current.
      // The full signed area is constant for fixed swept flux.
      const time=i=>i ? .05/Math.abs(i):0,charge=i=>Math.round(1000*i*time(i));
      const heat=1000*(a*a*time(a)+b*b*time(b));
      const trial=i=>i?f(i)+" A × "+f(time(i),3)+" s · "+charge(i)+" mC":"—";
      return [n===2&&a>0&&b>0&&Math.abs(heat-25)<1e-8,"→ "+trial(a)+" · ← "+trial(b)+" · "+f(heat,2)+" mJ",
        !n?"橫軸表示通過磁區的時間。先走一趟，看電流脈衝的高度和寬度。":
        a<0||b<0?"脈衝落在軸下方。下次通過磁區前，先看速度和負載的正端。":
        n===1?"折返會改變電流方向。若調得更快，脈衝的面積與熱量都會變大嗎？":
        "同樣送入 50 mC，電流越大，這趟產生的熱越多。比較兩趟各自的電流。"];
    }
    return [n===2&&a===.2&&b===.2,"→  "+f(a)+" V     ←  "+f(b)+" V     ·    "+v+" m/s",n===1?"先想速度換向後，哪一端會累積正電荷。":"先用 Bℓv 算出每趟需要的速率。"];
  });

lab("rail-rods","讓磁通量一路保持不變",
  "右區磁場加倍。選齒輪，牽引左棒深入右區至少一格。把手在下排時靠齒輪，上排時兩棒等速，每格中點決定該格檔位。讓磁通量全程不變。向左拉回起點可重跑。",
  "跨在兩區時，左棒每走一格，右棒只需走半格就能補回磁通量。左棒也進入強場後要改成等速。只比較起終點，會漏掉途中出現的感應電流。",
  [0,1,2],[["gear",60,195],["haul",218,145,218,97,270,97]],([d,k,t,mask=0,direct=0],u)=>{
    const gears=[.5,2/3,.75,1,1.25,4/3],ratios=["1/2","2/3","3/4","1","5/4","4/3"];
    const g=gears[k],B=u.final?2:1,manual=u.final&&t<0,stop=u.final?t:6;
    const travel=q=>{
      if(!manual)return g*Math.min(q,stop)+Math.max(0,q-stop);
      let sum=0;
      for(let j=0;j<6;j++)sum+=clamp(q-j,0,1)*(mask&(1<<j)?1:g);
      return sum;
    };
    const X=q=>114+26*q,x=X(d),y=218+26*travel(d);
    // In units of one weak-field cell. The two breakpoints, left bar
    // crossing the interface and trip engagement, suffice for the exact
    // maximum on this piecewise-linear path, even for a single long pull.
    const change=q=>Math.max(0,4-q)+B*(travel(q)-Math.max(0,q-4))-4;
    if(u.final&&!manual)u.archive?.("右側變成兩倍強的磁場。選右棒的起始速比，拖動紫色擋塊，設定左棒走多遠後讓兩棒等速，再牽引左棒進入右區至少一格。全程磁通量都要不變，換設定會回到起點。",null,null);
    const pathD=manual?Array.from({length:d+1},(_,i)=>i):[0,Math.min(d,stop),Math.min(d,4),d].sort((a,b)=>a-b);
    const peak=Math.max(...pathD.map(q=>Math.abs(change(q)))),delta=change(d);
    const hi=Math.max(1,Math.ceil(peak)),cy=q=>29-change(q)*20/hi;
    R(103,5,178,48,bg,steel,4);
    for(let i=0;i<=6;i++)L(X(i),8,X(i),50,steel,1);
    L(107,29,276,29,mint,1.5,true);
    P(pathD.map(q=>[X(q),cy(q)]),gold,3);C(x,cy(d),4,gold);
    W(51,17,"ΔΦ/Φ₁",dim,15);W(51,43,(delta>0?"+":"")+f(delta),gold);
    W(377,17,"max |ΔΦ|",dim,15);W(377,43,f(peak)+" Φ₁",peak>1e-8?red:mint);
    if(manual){
      for(let i=0;i<6;i++){
        const c=mask&(1<<i)?blue:gold;
        R(X(i)+2,56,22,17,bg,i<d?c:dim,3);
        if(i<d)W(X(i)+13,64,mask&(1<<i)?1:ratios[k],c,12);
      }
      W(22,97,"1",blue);W(22,145,ratios[k],gold,15);
    }else if(u.final){
      L(X(0),64,X(6),64,steel,5);
      for(let j=0;j<=12;j++)L(X(j/2),60,X(j/2),j%2?68:72,dim,1.5);
      R(X(t)-6,57,12,14,violet,bg,2);
      L(X(t),72,X(t),82,violet,3);
      u.drag("trip","等速擋塊",X(t),64,a=>{
        const n=rnd((a-114)/13,1,12)/2;
        return [n===t?d:0,k,n];
      },"x₁ "+t);
    }
    R(45,83,173,77,"#1f3448");R(218,83,226,77,u.final?"#2c4960":"#1f3448");
    for(let j=-2;j<=12;j++)L(X(j),79,X(j),166,steel,1,true);
    W(72,65,"B",ink);W(392,66,u.final?"2B":"B",ink);
    for(const z of [83,160])L(45,z,444,z,dim,4);
    L(218,78,218,170,violet,2,true);
    if(x<218)R(x,84,218-x,75,"#194650");
    R(Math.max(218,x),84,y-Math.max(218,x),75,"#334363");
    for(let j=-2;j<12;j++){
      const z=X(j+.5);
      for(const row of z>218&&B===2?[104,139]:[121])mark(z,row,-1,z>x&&z<y?z<218?mint:blue:dim);
    }
    for(const [a,c] of [[x,gold],[y,mint]]){
      L(a,79,a,169,c,7);
      for(const b of [83,160])socket(a,b,c,6);
    }
    const tow=a=>[rnd((a-114)*10/26,0,u.final?60:40)/10,k,t];
    if(manual){
      // A detent indexes the linkage one cell at a time. Sample the
      // clutch at each centre even on a single sparse keyboard segment.
      for(const [h,c] of [[97,blue],[145,gold]]){
        L(X(0),h,X(6),h,c,1.6,true);
        for(let i=0;i<6;i++)C(X(i+.5),h,3,bg,c,1);
      }
      u.trace("haul","雙檔牽引把手",x,direct?97:145,pts=>{
        let at=d,bits=mask;
        for(let j=1;j<pts.length;j++){
          const [a,b]=pts[j-1],[p,q]=pts[j];
          if(p<=126&&at){at=0;bits=0;}
          while(at<6&&p>a&&p>=X(at+.5)){
            const y=b+(q-b)*clamp((X(at+.5)-a)/(p-a),0,1);
            if(y<121)bits|=1<<at;
            at++;
          }
        }
        return [at,k,-1,bits,+(pts.at(-1)[1]<121)];
      });
    }else if(u.final)u.drag("tow","牽引左棒",x,126,tow,"x₁ "+d);
    else{
      u.legacy("tow","牽引左棒",tow);
      u.drag("calibrate","牽引左棒",x,126,a=>[tow(a)[0],k,-1],"x₁ "+d);
    }
    L(60,195,420,195,steel,6);
    ratios.forEach((ratio,j)=>{
      const cx=60+72*j,r=10+gears[j]*5;
      C(cx,195,r,bg,j===k?gold:dim,3);
      W(cx,224,ratio,j===k?gold:dim,15);
      for(let z=0;z<8;z++)L(...at(cx,195,r-2,z*tau/8),...at(cx,195,r+3,z*tau/8),j===k?gold:dim,2.3);
    });
    u.drag("gear","右棒起始速比",60+72*k,195,p=>{
      const next=rnd((p-60)/72,0,5);
      return [next===k?d:0,next,t,...(manual&&next===k?[mask,direct]:[])];
    },ratios[k]);
    const trip=manual?"":u.final?" · "+"擋塊 "+t+" · "+(d>=t?"等速":"起始速比"):"";
    return [d>=5&&peak<1e-8,"x₁ "+d+" · x₂ "+f(travel(d))+" · ℓ "+f(4+travel(d)-d)+" · v₂/v₁ "+((manual?direct:d>=stop)?"1":ratios[k])+trip,
      manual&&d<5?"在一格內兩棒各掃過多少？比較兩側磁場強度。可在格線上先把把手上下移動，再向右拉。":
      d<5?"看紫色擋塊的位置。牽引左棒時，黃線會記錄磁通量的每次變化。":
      Math.abs(delta)<1e-8?"終點回到原值，但圖中有一段偏離了零線。在哪個位置開始偏離？":
      Math.abs(B*g-1)>1e-8?"兩棒分處不同磁場時，要讓哪兩塊面積乘上各自的磁場後相等？":"起初磁通量不變。觀察左棒和分界線的位置，再決定何時切回等速。"];
  });

lab("coil-torque","彈簧指針的 60 度刻線",
  "校準兩個刻度。選滿量程電流、調右下扭簧預緊量，把法線扶在 60° 再放手。滿量程要停在 60°，自動切半電流時要在 40°～44°。每度回復力矩 0.05 mN·m，包含預緊的角度。",
  "法線從鉛直線起算，磁場水平。磁力矩隨轉角的餘弦變化，回復力矩看轉角加預緊角。電流減半時指針往回走，餘弦卻變大，所以不能把滿量程刻度直接對半。",
  [15,1,0],[["preload",402,185],["turn",245,94],["release"]],([a,i,m,bias],u)=>{
    const dual=u.final&&bias!=null,extra=dual?[bias]:[],pre=dual?bias:0;
    if(u.final&&!dual)u.archive?.("拖動線圈法線，切換電流，讓磁力矩與回復力矩在 60° 抵銷。按扭簧中央放手驗證。每度回復力矩為 0.05 mN·m。","轉角由豎直線起算，法線與水平磁場夾角為 90° 減去轉角。因此磁力矩隨轉角餘弦減小，彈簧力矩則線性增加。",null);
    const p=(t,r)=>at(154,146,r,deg(t-90)),h=2*i*Math.cos(deg(a)),k=.05*(a+pre);
    R(16,43,21,145,red);R(282,43,21,145,blue);
    W(26,112,"N",bg,14);W(292,112,"S",bg,14);
    P(path(45,t=>p(90*t,117)),steel,3);
    for(let n=0;n<4;n++)A(42,57+n*39,281,57+n*39,steel);
    for(let j=0;j<=90;j+=5)L(...p(j,113),...p(j,120),j===60?gold:dim,j===60?5:1);
    L(...p(a+90,71),...p(a-90,71),gold,8);A(154,146,...p(a,87),mint,3);
    for(const s of [-1,1])socket(...p(a+s*90,71),gold,6);
    P(path(55,t=>at(154,146,4+t*19,3*tau*t+deg(a*(1-t)-pre*t))),ink);
    L(317,54,440,54,dim,4);
    for(let j=0;j<4;j++)L(317+j*41,46,317+j*41,62,dim);
    W(383,23,i+" A");
    for(const [y,s,c] of [[103,"τᴮ",mint],[143,"τₛ",gold]]){
      ticks(320,y+13,446,y+13,8,4);W(383,y-16,s,c,14);
    }
    // A stop at zero carries any excess spring preload. The remaining
    // interval is strictly monotone for either the full or test current.
    const rest=amps=>{
      let lo=0,hi=90;
      for(let j=0;j<32;j++){
        const mid=(lo+hi)/2;
        if(2*amps*Math.cos(deg(mid))>.05*(mid+pre))lo=mid;else hi=mid;
      }
      return lo;
    };
    const lo=rest(i),half=rest(i/2);
    // The bars follow the live needle. White hairlines retain the
    // torques immediately before release at the marked angle a.
    for(const [y,t,q,c] of [[103,h,2*i*Math.cos(deg(lo)),mint],[143,k,.05*(lo+pre),gold]]){
      bar(320,y,126,(m?q:t)/8,c);
      if(m)L(320+15.75*t,y-8,320+15.75*t,y+7,ink,2.2);
    }
    if(dual){
      P(path(8,t=>p(40+4*t,117)),blue,5);
      L(318,185,444,185,steel,4);
      for(let j=0;j<=6;j++)L(318+21*j,178,318+21*j,192,dim,2);
      u.drag("preload","扭簧預緊角",318+4.2*pre,185,x=>[a,i,0,5*rnd((x-318)/21,0,6)],pre+"°");
      W(229,217,"+"+pre+"°",gold,16);
      if(m){
        A(154,146,...p(half,92),blue,3);
        W(382,218,"½ I   "+f(half,1)+"°",blue,16);
      }
    }
    if(m){
      P(path(32,t=>p(a+(lo-a)*t,74)),violet,2);
      A(154,146,...p(lo,78),violet,4);
    }
    if(!dual)W(386,182,"mN·m",dim);W(77,194,a+"°",mint);
    if(m&&!dual)W(386,214,"θ → "+f(lo,1)+"°",violet,17);
    u.drag("turn","轉動法線",...p(a,105),(x,y)=>[5*rnd(Math.atan2(x-154,146-y)*36/Math.PI,0,18),i,0,...extra],a+"°");
    u.drag("amps","切換線圈電流",317+41*(i-1),54,x=>[a,1+rnd((x-317)/41,0,3),0,...extra],i+" A");
    if(u.final)u.tap("release","放手檢驗",154,146,()=>[a,i,1,...extra]);
    else{
      u.legacy("release","放手檢驗",()=>[a,i,1],"tap");
      u.tap("rest","放手檢驗",154,146,()=>[a,i,1,10]);
    }
    if(dual)return [!!m&&a===60&&Math.abs(h-k)<.02&&half>=40&&half<=44,
      a+"° · τB "+f(h)+" · τs "+f(k)+" mN·m · +"+pre+"°"+(m?" · I "+f(lo,1)+"° · ½ I "+f(half,1)+"°":""),
      m?"白線記下放手前的力矩。紫針是滿電流，藍針是半電流。若紫針偏小，該加電流還是加預緊？":"先扶在金色刻線上。觀察兩條力矩柱，哪一條會隨預緊改變？"];
    return [!!m&&a===60&&Math.abs(h-k)<.02,"τB = "+f(h)+"    τs = "+f(k)+" mN·m"+(m?"   θ → "+f(lo,1)+"°":""),
      m?"紫色箭頭是放手後的穩定角度，和你扶住的角度差多少？":
      "在目標角度比較兩色長條，先辨認哪個力矩隨電流改變。"];
  });

// The Hall bar is wired lower minus upper. Reversing B changes the
// transverse voltage, not the meter's additive offset.
const hallRaw=s=>3+8*s;
function hallPair(s,a,b,mid,half,used,u){
  const signed=v=>v>0?"+"+v:String(v),live=a||b;
  const pos=v=>240+10*v,x=pos(mid),y=121+10*half;
  const left=mid-half,right=mid+half;
  const keep=(polarity,lo,hi,m,h)=>[polarity,lo,hi,0,0,0,m,h,1];
  // The old lesson used a separate reversing switch and store button.
  // Only a recording starting with one of those keys opens that lesson.
  if(!used){
    u.legacy("field","反轉 B",()=>[-s,0,0,0,0],"tap");
    u.legacy("sample","取原始值",()=>[s,hallRaw(s),0,0,0],"tap");
  }
  R(6,4,132,84,"#16293f",steel,9);
  L(39,42,105,42,dim,7);C(72,42,6,steel,dim);
  for(const [d,t,v,col] of [[1,39,a,blue],[-1,105,b,violet]]){
    const on=live&&s===d;
    W(t,15,d>0?"⊙ +B":"⊗ −B",col,17);
    C(t,42,17,on?steel:bg,on?col:dim,2);
    W(t,73,v?signed(v):"–",col);
    u.tap(d>0?"out":"in",d>0?"⊙ 朝外取樣":"⊗ 朝內取樣",t,42,
      ()=>keep(d,d>0?hallRaw(d):a,d<0?hallRaw(d):b,mid,half));
  }
  // The two field keys do not swap the voltmeter leads.
  R(151,22,134,48,"#1b3452",blue);
  for(const t of [146,285])R(t,25,8,42,steel,gold);
  A(162,46,227,46,gold,3);
  W(174,11,"+I",gold,14);
  mark(260,46,live?s:0,s>0?blue:violet);
  R(339,4,134,84,bg,steel,9);
  for(const [t,col,sign] of [[22,dim,"−"],[70,red,"+"]]){
    L(236,t,339,t,col,3);
    C(236,t,7,t===22?"#101520":red,ink,1.5);
    socket(339,t,col,5);W(317,t+(t===22?12:-12),sign,t===22?ink:red,18);
  }
  if(live)dial(405,54,hallRaw(s)/17,signed(hallRaw(s))+" mV",mint,39);
  else{
    P(path(28,t=>at(405,54,39,1.3*(2*t-1)-Math.PI/2)),steel,6);
    W(405,64,"— mV",dim);
  }
  // A sliding, symmetric divider. Each arm follows a 45 degree guide
  // and terminates on the same scale as the two measured stops.
  R(8,92,464,144,"#10253a",steel,9);
  L(40,121,440,121,dim,2);ticks(40,121,440,121,40,5);
  for(let n=-20;n<=20;n+=5)W(pos(n),103,signed(n),n?ink:gold,15);
  W(22,138,"mV",dim,14);
  for(const [v,col]of [[a,blue],[b,violet]])if(v){
    R(pos(v)-5,114,10,14,col,ink,2);
    L(pos(v),129,pos(v),144,col,2);
  }
  L(x,121,x,y,gold,2,true);
  for(const tip of [left,right]){
    const z=pos(tip),hit=tip===a&&a||tip===b&&b,col=hit?mint:gold;
    L(z,121,x,y,steel,8);
    L(z,121,x,y,col,3);
    C(z,121,7,"none",col,2.5);
  }
  C(x,y,10,steel,gold,2);C(x,y,4,gold);
  W(54,190,"中點",gold,16);W(54,213,signed(mid)+" mV",ink);
  W(426,190,"間距的一半",gold,15);W(426,213,half+" mV",ink);
  u.drag("divider","分規中點／間距的一半",x,y,(px,py)=>{
    const m=rnd((px-240)/10,-10,10),h=rnd((py-121)/10,1,10);
    return m===mid&&h===half?[s,a,b,0,0,0,mid,half,used]:keep(s,a,b,m,h);
  },signed(mid)+" / "+half+" mV");
  return [false,"+B "+(a?signed(a):"–")+"   −B "+(b?signed(b):"–")+" mV   "+
    "中點 "+signed(mid)+" mV · 間距的一半 "+half+" mV   "+"兩腳 "+signed(left)+" / "+signed(right)+" mV"];
}

lab("hall-effect","消掉霍爾電表的零偏",
  "薄片寬 2 cm、磁場 0.20 T。沿電流向右每格 1 mm，電位降 0.5 mV。錯開上下接點抵銷零偏，再拖出平衡時的漂移速度，向右為正。E、−vB 兩尺的右半邊代表向上。",
  "零偏和接點錯位帶來的壓降都不隨磁場反轉。上下接點錯開 6 mm，能用 3 mV 壓降抵銷零偏。對稱後的讀數為正負 8 mV，對應向右 2 m/s 的正載子。",
  [1,0,0,0,0,0,0,4,0],[["upper",122,62],["lower",212,166],["drift",208,110]],([s,a,b,c,q,top=-c,mid,half,used],u)=>{
    if(!u.final&&mid!=null)return hallPair(s,a,b,mid,half,used,u);
    const previous=!u.final||u.prior[0]?.length===5;
    if(previous)u.archive?.();
    // The meter reads lower minus upper. A rightward shift of the
    // lower contact contributes −0.5 mV/mm with either field polarity.
    const bottom=top+2*c,point=t=>152+15*t;
    const v=hallRaw(s),x=a-c,y=b-c,cal=!!a&&!!b&&x===-y;
    P([[23,111],[38,111],[38,164],[23,164]],dim,3);
    R(37,79,11,63,steel,gold);
    R(256,79,11,63,steel,gold);
    R(48,74,208,72,"#1b3452",blue);A(72,u.final?100:111,222,u.final?100:111,gold,3.5);
    W(u.final?232:47,u.final?21:39,"+I →",gold);
    W(u.final?75:177,u.final?23:39,u.final?(s>0?"+B":"−B"):"B",blue);mark(u.final?102:101,u.final?23:39,s);
    if(!u.final){L(252,74,299,74,dim);L(252,146,299,146,red);}
    else for(const [x,y,h,c] of [[point(top),74,62,dim],[point(bottom),146,166,red]]){
      if(c===dim)L(x,y,299,y,ink,5);
      L(x,y,299,y,c===dim?"#101520":c,3);
      for(let n=-6;n<=6;n++)L(point(n),y-3,point(n),y+3,c,1.4);
      L(x,h,x,y,c,3);
      socket(x,y,c,5);
      C(x,h,16,c===dim?"#101520":red,c===dim?ink:red,2.5);
    }
    W(311,74,"−",ink);W(311,146,"+",red);
    R(321,25,141,129,bg,steel,12);
    socket(280,74,dim,5);socket(280,146,red,5);
    for(const y of [42,137])for(const x of [333,450])C(x,y,3,dim);
    dial(385,106,(v-c)/17,(v-c)+" mV");
    if(u.final)ticks(54,121,250,121,28,7);
    if(u.final)u.drag("drift","載子漂移速度",152+7*q,110,z=>[s,a,b,c,rnd((z-152)/7,-14,14),top],q/4+" m/s");
    if(q)for(let j=0;j<4;j++)for(const h of [-1,1])
      W(85+j*43,110+h*25,h*s*q>0?"+":"−",h*s*q>0?red:blue);
    u.tap("field","反轉 B",u.final?35:135,u.final?23:39,()=>[-s,a,b,c,q,...(u.final?[top]:[])]);
    if(u.final){
      if(previous)u.legacy("null","扣除零偏",t=>[s,a,b,rnd((t-240)/24,-6,6),0]);
      const shift=z=>rnd((z-152)/15,-6,6);
      u.drag("upper","上緣黑接點",point(top),62,z=>[s,a,b,(bottom-shift(z))/2,q,shift(z)],top+" mm");
      u.drag("lower","下緣紅接點",point(bottom),166,z=>[s,a,b,(shift(z)-top)/2,q,top],bottom+" mm");
      W(144,208,"Δx = "+2*c+" mm",cal?mint:ink,16);
      if(q)A(152,110,152+7*q,110,mint,4);
      W(363,211,"v = "+q/4+" m/s",mint,16);
      // Vertical forces per unit positive charge. The electric and
      // magnetic terms point in opposite directions at equilibrium.
      for(const [y,label,value,col]of [[161,cal?"E":"Ê",s*8+3-c,blue],[181,"−vB",-s*q,mint]]){
        W(278,y,label,col,14);L(303,y,452,y,steel,2);
        L(378,y-5,378,y+5,dim,1.5);
        if(value)A(378,y,378+4*value,y,col,2.5);
      }
    }else{
      W(240,200,"+B  "+(a?a+" mV":"—")+"    −B  "+(b?b+" mV":"—"));
      u.tap("sample","取原始值",391,185,()=>s>0?[s,v,b,c,q]:[s,a,v,c,q]);
    }
    const field=(v-c)*.05,magnetic=s*q*.05;
    const pair="+B  "+(a?x:"–")+"   −B  "+(b?y:"–")+" mV";
    const read=pair+(u.final?"   Δx "+2*c+" mm · ΔU "+(-c)+" mV   v "+f(q/4)+" m/s   "+
      (cal?"E":"Ê")+" = "+f(field)+"   −vB = "+f(-magnetic)+" V/m":"");
    return [cal&&Math.abs(field-magnetic)<1e-5,read,
      !cal?"先找兩個原始值的平均。下緣紅接點向右移，會讓兩筆讀數一起上升還是下降？":q<0?"圖中是你選的電荷分布。電表紅端接在下緣，電位高低和這個分布一致嗎？":
      "下緣相對上緣的電壓除以寬度，得到向上的電場分量。平衡時應滿足 E = vB。"];
  });

lab("current-balance","反轉電流秤出未知安培數",
  "把線架移到下排反轉電流。左右選新力臂，再移動 10 μN 游碼至平衡。上次力臂 10 cm，每 1 A 產生 4 μN 磁力。調右下校正尺，從兩次平衡推算電流。",
  "反轉後磁力矩換號，零偏沒變。兩次游碼的力矩差，等於磁力乘上新舊力臂的和。只有兩次力臂相等，才可以直接把力矩差除以二。",
  [-1,4,1],[["carriage",190,210],["weight",340,61],["caliper",375,211]],([s,d,i,arm],u)=>{
    const L0=arm??10,F=4*3*s,t=40+F*L0-10*d,x=q=>240+10*q,bx=x(-L0);
    R(204,116,72,8,steel,dim);
    if(!u.final){R(115,206,51,6,steel,dim);L(140,198,140,206,dim,4);}
    P([[214,116],[240,78],[266,116]],dim,3,steel,true);L(48,78,432,78,ink,5);
    socket(240,78,dim,5);
    for(let j=-18;j<=18;j++)L(x(j),69,x(j),j%5?76:87,gold);
    L(bx,78,bx,126);mark(bx,126,1);mark(bx,178,s);
    W(39,126,"4 A");W(39,178,"? A");
    for(const y of [126,178])C(bx,y,15,"none",steel);
    A(bx+21,126,bx+21,126+s*30,mint,3);
    W(240,22,(d>0?"+":"")+d+" cm",gold);
    R(x(d)-12,45,24,31,gold);
    dial(348,152,t/260,"τ",t?gold:mint,43);
    W(66,24,"10 μN",dim,14);
    u.drag("weight","移動游碼",x(d),61,a=>[s,rnd((a-240)/10,-18,18),i,...(arm?[arm]:[])]);
    if(u.final){
      const old=u.prior[0]?.[1]??0;
      L(x(old),36,x(old),91,blue,3,true);
      W(413,24,"Δ "+(d-old)+" cm",blue,14);
      if(arm==null){
        u.legacy("lower","下導線換向",()=>[-s,d,i],"tap");
        u.legacy("guess","推算下線電流",a=>[s,d,rnd((a-257)/34,1,5)]);
      }
      for(const y of [151,210]){
        mark(66,y,y===151?-1:1,dim);L(90,y,215,y,steel,3);
        for(let j=0;j<6;j++)socket(90+25*j,y,dim,4);
      }
      u.drag("carriage","線架 · 上反向／下同向",bx,s<0?151:210,(x,y)=>
        [y<181?-1:1,d,i,2.5*rnd((240-x)/25,1,6)]);
      const predicted=old+.4*i*(10+s*L0);
      const cursor=x(clamp(predicted,-18,18));
      L(cursor,82,cursor,98,violet,3);C(cursor,99,4,violet);
      L(285,211,435,211,steel,4);ticks(285,211,435,211,10,2);
      W(250,211,i+" A",gold,15);
      u.drag("caliper","磁力矩校正尺",285+30*i,211,a=>[s,d,rnd((a-285)/15,0,10)/2,L0]);
      const read="Στ = "+f(t)+" μN·cm · x "+old+" → "+d+" cm · L "+L0+" cm · Δx "+(d-old)+" cm · I₂ ? "+i+" A";
      return [s===1&&!t&&i===3,read,
        s<0?"線架移到下排時，兩條導線的電流同向。比較換向前後的磁力。":
        t>0&&d===18?"游碼到最右端仍無法平衡。縮短力臂，看看磁力矩怎麼變。":
        t?"先用游碼讓指針歸零，再看兩次平衡位置的差。":
        "紫點是校正尺預測的游碼位置。用 10 μN 乘上兩次位置差，再除以兩次磁力臂長的和。"];
    }
    return [false,"Στ = "+t+" μN·cm   x = "+d+" cm","天平的零偏未知。"];
  });

lab("eddy-current","渦電流緩降跑道",
  "鋁片帶 16 J 進站。向右拖鋁片穿過三道磁區，越靠下煞車越強。三條橫線分別移除當下動能的 0、25、50%。讓每區吸熱不超過 6 J，出口剩 4.5 ± 0.1 J。可分段推。",
  "鋁片進出磁區時，渦電流煞車讓動能轉成熱。穿過同一深度，動能越大，放熱越多。比較路徑上的高度和各區發熱量，將較強的煞車留在後段。",
  [0,0,0,0],[["course",95,115,240,115,385,170,457,170]],(s,u)=>{
    const n=s[0];let e=16,h=0;
    if(u.final){
      const old=s.length===4,z=s.slice(1,4).map(q=>old?q*10:q);
      const px=s[4]??22+145*n,py=s[5]??115,gate=j=>95+145*j,y=b=>60+5.5*b;
      if(old){
        for(let j=0;j<3;j++){
          u.legacy("zone"+j,"B"+(j+1),()=>s.map((v,l)=>l===j+1&&j>=n?(v+1)%3:v),"tap");
          if(j>=n)u.legacy("jaw"+j,"B"+(j+1)+" · "+s[j+1]*25+"%",(_,y)=>
            s.map((v,l)=>l===j+1?rnd((y-36)/22,0,2):v));
        }
        u.legacy("roll","推送鋁片",n<3?x=>[rnd((x-22)/145,n,3),...s.slice(1)]:null);
        u.legacy("rewind","送回入口",()=>[0,...s.slice(1)],"btn");
      }
      // A field map calibrated with this sheet. Transverse position
      // measures overlap. Steering does no work along the direction of travel.
      R(9,45,462,139,bg,steel,10);
      for(let j=0;j<3;j++){
        const x=gate(j),loss=j<n?e*z[j]/40:0;e-=loss;h=Math.max(h,loss);
        for(let i=0;i<=10;i++){
          const w=3+i*2.6;
          L(x-w,60+i*11,x+w,60+i*11,i>7?red:i>3?blue:steel,6);
        }
        W(x,23,"B"+(j+1)+"   "+(j<n?f(z[j]*2.5,1)+"%":"—"),gold,16);
        bar(x-44,199,88,loss/8,loss>6?red:gold);L(x+22,191,x+22,207,ink);
        W(x,222,j<n?f(loss,3)+" J":"—",loss>6?red:mint);
      }
      for(let k=0;k<=20;k+=10)L(19,y(k),461,y(k),dim,1.4,true);
      const ghost=s[6]??1;
      for(let j=0;j<ghost;j++){
        const x=gate(j),p=y(s[7+j]??20);
        C(x,p,8,"none",violet,2);
        if(j)L(gate(j-1),y(s[6+j]),x,p,violet,1.5,true);
      }
      const pts=[[22,115]];
      for(let j=0;j<n;j++){pts.push([gate(j),y(z[j])]);C(gate(j),y(z[j]),5,gold);}
      pts.push([px,py]);P(pts,mint,2.5);
      R(px-11,py-13,22,26,ink,dim,4);
      u.trace("course","推鋁片穿越磁區",px,py,n===3?null:points=>{
        let a=px,b=py,k=n;
        const next=z.slice();
        // Interpolate where the actual stroke intersects each centreline.
        // An irreversible crossing can't be counted again on a backtrack.
        for(const [x,t] of points.slice(1)){
          const end=clamp(x,22,457),level=clamp(t,60,170);
          while(k<3&&a<gate(k)&&end>=gate(k)){
            const at=b+(level-b)*(gate(k)-a)/(end-a);
            next[k++]=rnd((at-60)/5.5,0,20);
          }
          a=k===3?457:Math.max(k?gate(k-1):22,end);
          b=level;
        }
        return [k,...next,a,b,ghost,...[0,1,2].map(j=>s[7+j]??(j?0:20))];
      });
      u.btn("retryCourse","送回入口",()=>[0,0,0,0,22,115,n,...z]);
      const note=z.slice(0,n).map(v=>f(v*2.5,1)+"%").join(" / ");
      const good=n===3&&h<=6&&(old?e===4.5:Math.abs(e-4.5)<=.1+1e-9);
      return [good,"K = "+f(e,3)+" J · Qₘₐₓ = "+f(h,3)+" J · "+n+"/3"+(note?" · "+note:""),
        h>6?"這一區過熱。送回入口，讓鋁片通過紫圈上方，把部分煞車移到後段。":
        n<3?"紫圈保留上次的通過位置。每一區只在穿過中心時取樣，可以在兩區之間停下。":
        e>4.5?"出口動能偏大。再試時，讓後段比紫圈稍低，增加渦電流煞車。":
        "出口動能偏小。再試時，讓某一段比紫圈稍高，減少損失。"];
    }
    for(let j=0;j<3;j++){
      const x=95+145*j,a=s[j+1],q=j<n?e*a/4:0;e-=q;h=Math.max(q,h);
      // These are calibrated magnet settings, not a universal law
      // equating the gap itself to a fraction of kinetic energy.
      L(x,36,x,80,steel,5);
      for(let k=0;k<=2;k++)L(x-14,36+22*k,x+14,36+22*k,dim,2);
      for(const [y,c,t] of [[36+22*a,red,"N"],[162-10*a,blue,"S"]]){
        R(x-42,y-11,84,22,a?c:steel);
        W(x+26,y,t,a?bg:ink,16);
      }
      if(a)for(const d of [-1,1]){
        const h=111+5*d;
        P(path(24,t=>at(x+d*28,h,10,t*tau)),steel,2);
        A(x+d*28-3,h+10*d,x+d*28+5,h+10*d,j<n&&q?gold:dim,1.5);
      }
      bar(x-44,184,88,q/8,q>6?red:gold);
      W(x-50,20,a*25+"%",gold,15);W(x,205,j<n?f(q,3)+" J":"–",q>6?red:mint);
      u.legacy("zone"+j,"B"+(j+1),()=>s.map((v,l)=>l===j+1&&j>=n?(v+1)%3:v),"tap");
      if(j>=n)u.drag("jaw"+j,"B"+(j+1)+" · "+a*25+"%",x,36+22*a,(_,y)=>
        s.map((v,l)=>l===j+1?rnd((y-36)/22,0,2):v));
    }
    L(22,132,457,132,dim);R(12+n*145,90,21,39,ink);A(16+n*145,80,34+n*145,80,mint);
    for(const d of [-1,1])socket(22+145*n+8*d,133,dim,4);
    L(22,223,457,223,steel,4);
    L(22,223,22+435*e/16,223,mint,4);
    u.drag("roll","推送鋁片",22+145*n,110,n<3?x=>[rnd((x-22)/145,n,3),...s.slice(1)]:null);
    u.btn("rewind","送回入口",()=>[0,...s.slice(1)]);
    return [n===3&&e===4.5&&h<=6,"K = "+f(e,3)+" J     Qₘₐₓ = "+f(h,3)+" J",h>6?"一區過熱。回到入口，分散熱負荷。":"每次扣除剩餘能量的比例，並非扣除固定焦耳數。"];
  });

lab("em-polarization","功率相同，波峰去了哪裡？",
  "發射場順時針轉到 25°。金線同步重播第一筆訊號，綠線是新接收波。轉紅端調整投影，再拉右下延遲線，讓兩波相加後的有效值不超過 0.30 V。",
  "偶極只接收電場沿天線的投影。以有效值標定的相敏電壓 X = 4 cos(θ − θE) V，負號表示反相。功率表看不出正負。同相的等幅訊號要延遲半週期才抵消，已反相的等幅訊號可以延遲整週期。",
  [0,0],[["receive",211,83],["delay",322,204]],([a,test,delay],u)=>{
    // X is a signed in-phase component in RMS units, not a negative RMS magnitude.
    const E=u.final?25:0,seen=!u.final||test,cos=d=>Math.cos(deg(d)),X=4*cos(a-E),power=5*X*X;
    const pos=(d,r)=>at(132,120,r,deg(d-90)),angle=d=>d+"°";
    const volts=v=>(v>.005?"+":"")+f(v)+" V",value=seen?volts(X):"—",watts=seen?f(power,1)+" mW":"—";
    C(132,120,100,bg,steel,4);
    P(path(48,t=>pos(t*180,100)),dim,2);
    for(let d=0;d<=180;d+=5)L(...pos(d,d%15?95:90),...pos(d,100),d%15?dim:ink,1.6);
    for(const d of [0,90])L(...pos(d,-94),...pos(d,94),steel,1,true);
    W(43,23,"E "+angle(E),gold);W(53,216,"θ "+angle(a),red);
    W(103,17,"0°",dim,14);W(248,120,"90°",dim,14);W(99,228,"180°",dim,14);
    const orient=(x,y)=>rnd(Math.atan2(Math.max(0,x-132),120-y)*360/tau,0,180);
    if(u.final&&delay==null){
      u.legacy("dipole","接收偶極紅端",(x,y)=>{
        const next=orient(x,y);return [next,next===a?test:0];
      });
      u.legacy("sample","相敏取樣",test?null:()=>[a,1],"btn");
    }
    const bridge=u.final&&!test;
    // Preserve the actual reference orientation, including an off-centre first trial.
    if(u.phase===1){
      const [d]=u.prior[0];
      L(...pos(d,-83),...pos(d,83),violet,2,true);C(...pos(d,83),4,violet);
    }
    for(const [s,c] of [[1,red],[-1,blue]]){
      L(...pos(a,s*8),...pos(a,s*87),steel,11);
      L(...pos(a,s*13),...pos(a,s*87),c,6);
      L(...pos(a,s*14),...pos(a,s*52),ink,1.6);
      C(...pos(a,s*87),7,c,bg);
    }
    A(...pos(E,12),...pos(E,70),gold,3.5);
    socket(132,120,ink,9);
    if(bridge){
      // Coherent replay of the recorded first trace. X is the red arm's
      // signed voltage BEFORE an ideal delay, not its projection after it.
      const source=4*cos(u.prior[0]?.[0]??0),d=delay??25,phase=tau*d/100;
      const inPhase=source+X*Math.cos(phase),quad=X*Math.sin(phase);
      const residual=Math.hypot(inPhase,quad),delta=Math.abs(source-Math.abs(X));
      R(269,12,199,217,bg,steel,10);
      W(368,32,"① "+volts(source)+"   X "+volts(X),ink,15);
      R(277,47,183,83,"none",steel,4);
      for(let i=1;i<8;i++)L(278+i*22.6,48,278+i*22.6,129,steel,1);
      L(278,88,459,88,dim,1);
      wave(278,459,88,34*source/4,2,-tau*u.t,gold,3.5);
      wave(278,459,88,34*X/4,2,-tau*u.t-phase,mint,2.5);
      W(368,149,"Σ "+f(residual)+" V",residual<=.3?mint:gold,18);
      W(368,174,"Δt = "+f(d/100)+" T",ink,16);
      L(282,204,442,204,steel,6);
      for(let i=0;i<=20;i++)L(282+8*i,203,282+8*i,i%5?209:216,i%5?dim:ink,2);
      u.drag("receive","接收偶極紅端",...pos(a,87),(x,y)=>[orient(x,y),0,d]);
      u.drag("delay","同步延遲線",282+1.6*(d-25),204,x=>[a,0,rnd((x-282)/1.6+25,25,125)]);
      return [residual<=.3,"θ "+angle(a)+" · ① "+volts(source)+" · X "+volts(X)+" · Δt "+f(d/100)+" T · Σ "+f(residual)+" V",
        delta>.3?"先比較兩條波的高度。轉動紅端，找到和第一筆相同或相反的電壓。":
        "波高已接近。拉動延遲線，把綠色波峰移到金色波谷。電壓本來就反相時，需要再延遲半週期嗎？"];
    }
    // A common time base makes a sign reversal visible even when paused.
    R(268,15,199,210,bg,steel,11);
    W(294,33,"E",gold);W(322,33,"X",mint);W(421,33,"200 Ω",dim,14);
    R(277,48,181,76,"none",steel,4);
    for(let i=1;i<8;i++)L(277+i*22.6,49,277+i*22.6,123,steel,1);
    L(278,86,457,86,dim,1);
    wave(278,457,86,31,2,-tau*u.t,gold,4);
    if(seen)wave(278,457,86,31*X/4,2,-tau*u.t,mint,2.5);
    W(367,144,"X = "+value,mint);
    W(367,170,"P = "+watts);
    if(seen)bar(285,193,165,power/80,mint);
    else{L(285,193,450,193,dim,1,true);W(367,211,"?",dim);}
    let reference="";
    if(u.phase===1){
      const ref=4*cos(u.prior[0][0]);
      reference=volts(ref)+" · "+f(5*ref*ref,1)+" mW";
      W(367,211,reference,violet,14);
    }else if(seen){W(288,211,"0",dim,13);W(426,211,"80 mW",dim,13);}
    if(!u.final)u.drag("dipole","接收偶極紅端",...pos(a,87),(x,y)=>[orient(x,y),0]);
    else u.drag("receive","接收偶極紅端",...pos(a,87),(x,y)=>[orient(x,y),0,25]);
    return [!!test&&Math.abs(X)<=.30,"E "+angle(E)+" · θ "+angle(a)+" · X "+value+" · P "+watts+(reference?"  ① "+reference:""),
      !test?"想像電場在天線軸上的投影。哪個方向是同相和反相之間的分界？":
      X>0?"紅端還接收到同相分量。比較金色與綠色波峰的位置。":"現在兩條波形反相，往同相的方向轉回一些。"];
  });

lab("antenna-resonance","在天線上找一個安靜點",
  "調成左右等臂，基頻 250 ± 3 MHz。沿上軌滑動感應夾，觀察電流在節點兩側如何反向。讓夾口的基頻振幅至少達峰值八成，三倍頻至多兩成。切至三倍頻檢查。",
  "以天線中央電流向右的瞬間為準，三倍頻時兩側電流往左。移動夾頭後，空心記號留下上次讀數供對照。兩端雖也有節點，基頻卻一樣微弱。這裡忽略端點和負載效應。",
  [10,30,0,0,1],[["endL",90,112],["feed",270,182],["mode"],["probe",312,29],["probe",348,29],["probe",330,29]],([a,b,h,pos,mode,last],u)=>{
    // Coordinates are cm from the fixed mast. Sliding the feed leaves
    // both tips stationary. The pickup can move only along the radiator.
    const axis=t=>240+6*t,x=axis(-a),y=axis(b),p=axis(h),q=axis(pos),len=a+b,freq=15000/len;
    const I=(t,m)=>Math.abs(Math.sin(m*Math.PI*(t+a)/len));
    // Fix an instant by making the central lobe positive. The
    // normalized amplitude and instantaneous sign are distinct readings.
    const signed=t=>{
      const z=(mode===1?1:-1)*Math.sin(mode*Math.PI*(t+a)/len);
      return Math.abs(z)<1e-8?0:z;
    };
    const low=I(pos,1),high=I(pos,3),antinode=(x+y)/2,harmonic=mode===3;
    const changing=(l,r)=>[l,r,h,clamp(pos,-l,r),mode];
    const col=harmonic?violet:mint;
    L(240,36,240,182,dim,1,true);
    P([[p-5,201],[p-5,112],[x,112]],gold,6);P([[p+5,201],[p+5,112],[y,112]],blue,6);
    for(const [w,c] of [[x,gold],[y,blue]]){
      L(w,99,w,125,c,4);
      L(w,112,(w+p)/2,112,c,9);
      R((w+p)/2-4,104,8,16,steel,c);
    }
    R(p-16,143,32,19,bg,dim);C(p,152,5,gold);
    ticks(204,181,276,181,12,3);
    const draw=(m,c,r)=>{
      for(const s of [-1,1])P(path(120,t=>[x+(y-x)*t,112+s*55*Math.sin(m*t*Math.PI)]),c,r);
    };
    if(harmonic)draw(1,steel,1.5);
    draw(mode,col,2.5);C(antinode,57,5,col);
    W(91,189,(a+h)+" cm",gold,16);W(397,189,(b-h)+" cm",blue,16);
    W(240,220,"RF   "+(h>0?"+":"")+h+" cm",gold,15);
    u.drag("endL","左臂",x,112,k=>changing(rnd((240-k)/6,8,36),b),(a+h)+" cm");
    u.drag("endR","右臂",y,112,k=>changing(a,rnd((k-240)/6,8,36)),(b-h)+" cm");
    L(204,182,276,182,dim);
    u.drag("feed","移動饋入點",p,182,k=>[a,b,rnd((k-240)/6,-6,6),pos,mode],h+" cm");
    const reading="L "+(a+h)+" cm · R "+(b-h)+" cm · f₀ "+f(freq,1)+" MHz";
    if(!u.final){
      W(240,24,"I / Iₘ = "+f(I(h,1),3),mint);
      return [false,reading+" · RF "+h+" cm · I / Iₘ "+f(I(h,1),3),"總長不變時，饋入點仍能偏離波腹。"];
    }
    // In the third mode the thin reference is the first-mode envelope.
    // The two normalized pickup readings refer to separate excitations.
    L(x,29,y,29,steel,4);
    for(let i=-a;i<=b;i++)L(axis(i),29,axis(i),i%5?25:21,dim,1);
    if(last!=null){
      L(axis(last),37,axis(last),112-55*signed(last),dim,1.5,true);
      C(axis(last),112-55*signed(last),6,"none",ink,2);
    }
    for(let i=0;i<mode;i++){
      const sign=mode===1||i===1?1:-1,u=x+(y-x)*(i+.5)/mode,r=Math.min(19,(y-x)/mode*.3);
      A(u-r*sign,sign===1?76:147,u+r*sign,sign===1?76:147,col,3);
    }
    R(q-9,24,18,12,steel,gold);L(q,34,q,98,gold,2,true);
    R(q-6,98,12,28,"none",gold,3);C(q,112-55*signed(pos),5,gold);
    u.drag("probe","感應夾沿天線滑動",q,29,k=>[a,b,h,rnd((k-240)/6,-a,b),mode,pos],pos+" cm");
    W(93,221,harmonic?"3 f₀":"f₀",col,17);
    u.tap("mode","切換基頻與三倍頻",49,219,()=>[a,b,h,pos,harmonic?1:3]);
    const sample=t=>f(signed(t)*100,1)+"%";
    W(399,222,sample(pos),col);
    const record=(last==null?"":sample(last)+" → ")+sample(pos);
    const symmetric=a+h===b-h,tuned=Math.abs(freq-250)<=3;
    return [tuned&&symmetric&&low>=.8&&high<=.2&&harmonic,reading+(harmonic?" · 3 f₀":" · f₀")+" · 夾口  f₀ "+f(low*100,1)+"% / 3 f₀ "+f(high*100,1)+"% · I(t) "+record,
      !tuned?"基頻比原先低，兩端之間要容納的半個波長會變長還是變短？":
      !symmetric?"移動饋入點時，哪兩段長度一增一減，總長卻不變？":
      !harmonic?"切到三倍頻，比較兩條駐波的節點。":
      low<.8?"在最外端兩種電流都很小。紫線在天線中段還有沒有別的交點？":
      "若前後兩次讀值異號，代表之間隔著節點。試著把夾頭移回中間，並檢查基頻振幅。"];
  });

lab("compass-field","校正偏航的羅盤",
  "關掉線圈。羅盤圈上標出所需補償場方向，誤差限 3°。在右盤移動小磁鐵，紅端固定向北。讓中心磁針回到正北 ±3°，合場回到 25 ± 1 μT。灰圈內不放磁鐵。",
  "第二次補了向西 15 μT，磁針雖指北，仍少 10 μT。小磁鐵不轉向，在中心對稱的兩點會提供相同磁場。移到同側更近的位置，場會迅速增強。",
  [0,0,90],[["bearing",74,71],["trimMagnet",312,54]],([a,b,h,cx,cy],u)=>{
    // A fixed north-pointing dipole on the chart. Field at its centre
    // scales as 1/r³ and is even under reversal of the displacement.
    const dipole=(x,y)=>{
      const r=Math.hypot(x,y),k=r>=2?848/r**5:0;
      return [k*3*x*y,k*(2*y*y-x*x)];
    };
    const plate=u.final&&(cx!=null||a===3&&b===0);
    const mx=cx??3,my=cy??3;
    const [east,north]=plate?dipole(mx,my):[-5*a,5*b];
    const x=15+east,y=15+north,r=Math.hypot(x,y),angle=Math.atan2(x,y);
    C(143,119,90,bg,dim);for(let j=0;j<24;j++)L(...at(143,119,82,j*tau/24),...at(143,119,90,j*tau/24),dim);
    for(let n=0;n<72;n++)if(n%3)L(...at(143,119,87,n*tau/72),...at(143,119,90,n*tau/72),steel,1);
    L(143,36,143,201,steel,1,true);
    L(61,119,225,119,steel,1,true);
    W(143,228,"S",dim,14);W(34,119,"W",dim,14);
    W(143,11,"N",ink,14);W(250,119,"E");
    if(r)for(const s of [-1,1])A(143,119,...at(143,119,74*s,angle-Math.PI/2),s>0?red:blue,6);
    C(143,119,5,ink);
    R(276,36,162,162,bg,steel,9);
    for(let j=-4;j<=4;j++){
      L(285,117+18*j,429,117+18*j,j?steel:ink);
      L(357+18*j,45,357+18*j,189,j?steel:ink);
    }
    W(357,18,"N  "+f(north,1)+" μT",u.final?gold:blue);W(357,219,"E  "+f(east,1)+" μT",u.final?gold:blue);
    W(452,117,"E",ink);
    const mount=(t,v)=>[rnd((357-t)/18,-4,4),rnd((117-v)/18,-4,4),h];
    if(u.final&&cx==null)u.legacy("pad","線圈磁場分量",mount);
    if(plate){
      const px=357+18*mx,py=117-18*my;
      for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
        const [u,v]=dipole(a,b),m=Math.hypot(u,v);
        if(!m)continue;
        const x=357+18*a,y=117-18*b;
        L(x-u*5/m,y+v*5/m,x+u*5/m,y-v*5/m,dim,1.4);
        C(x+u*5/m,y-v*5/m,2,blue);
      }
      C(357,117,34,steel,dim);socket(357,117,ink);
      const mag=Math.hypot(east,north);
      if(mag)A(357,117,357+29*east/mag,117-29*north/mag,mint,3);
      L(px,py-16,px,py,red,8);L(px,py,px,py+16,blue,8);
    }else{
      const sx=357-18*a,sy=117-18*b;
      if(!u.final){
        // One scale. The background field ends at the origin of the coil.
        // On a straight line use parallel dimension lines with short witness marks.
        const collinear=a===-b, back=collinear&&a>0;
        const field=(x0,y0,x1,y1,d,c,w)=>{
          if(d){
            L(x0,y0,x0+d,y0+d,dim,1);
            L(x1,y1,x1+d,y1+d,dim,1);
          }
          A(x0+d,y0+d,x1+d,y1+d,c,w);
        };
        field(303,171,357,117,0,gold,3);
        if(a||b)field(357,117,sx,sy,back?6:0,blue,3.5);
        if(r)field(303,171,sx,sy,collinear?-6:0,mint,3);
        C(303,171,4,bg,r?gold:mint,2);
        if(!r)C(303,171,8,"none",mint,2);
        u.drag("pad","線圈磁場分量",sx,sy,mount);
      }else{
        P([[357,117],[sx,117],[sx,sy]],gold,2);
        if(a||b)A(357,117,sx,sy,blue,4);
      }
    }
    if(u.final)u.drag("trimMagnet","磁鐵位置 · 紅端向北",357+18*(plate?mx:-a),117-18*(plate?my:b),(p,q)=>{
      const x=rnd((p-357)/9,-8,8)/2,y=rnd((117-q)/9,-8,8)/2;
      if(Math.hypot(x,y)<2)return cx==null?[a,b,h]:[a,b,h,cx,cy];
      return [a,b,h,x,y];
    });
    const target=Math.atan2(-15,10)*360/tau,correct=Math.abs(h-target)<=3;
    L(...at(143,119,75,deg(h-90)),...at(143,119,90,deg(h-90)),blue,4);
    u.drag("bearing","補償場方位",...at(143,119,83,deg(h-90)),(p,q)=>[a,b,5*rnd(Math.atan2(p-143,119-q)*36/Math.PI,-36,36),...(cx==null?[]:[cx,cy])]);
    if(plate){
      const northOK=Math.abs(angle)<=deg(3),strength=Math.abs(r-25)<=1;
      return [northOK&&strength&&correct,
        "θ "+f(angle*360/tau,1)+"° · B "+f(r)+" μT · θc "+h+"° · E "+f(east)+" / N "+f(north)+" μT",
        !northOK?"灰圈中心是感測點。右盤的小藍點表示磁鐵放在那裡時，中心磁場的指向。試試西北和東南。":
        !strength?"磁針指北，但場強還不對。沿同一方向移近或移遠，磁場大小會改變。":
        "把羅盤圈的藍點移到補償場方向。讀右盤的東、北分量，留意磁鐵的位置和它產生的場方向不同。"];
    }
    // The chart shows only the coil. Report the resultant components too.
    // The blue target mark is independent of the field and belongs to the last stage.
    const componentReadout="θ = "+(r?f(angle*360/tau,1)+"°":"–")+"    B = "+f(r)+" μT";
    const detail=u.final?"   θc = "+h+"°":" · E "+f(x)+" / N "+f(y)+" μT";
    return [x===0&&y===25&&correct,componentReadout+detail,!x&&y===25&&!correct?"補償線圈合成的是西北向磁場。由北偏西記負角，兩分量的比值是這個偏角正切的絕對值。":x?"先用東西線圈把磁針轉回正北。":"指北後若總強度不足，還要補回南北分量。"];
  });

lab("electromagnet","吊起鐵片的省電線圈",
  "線圈長 10 cm。換匝數、插鐵芯並試吊，起吊和保持都至少要 20 mT。吸合後可降低電流。每段不超過 2 W，起吊 1 秒加保持 4 秒合計不超過 3.5 J。有效相對磁導率空心為 1、插芯為 10、吸合為 20。",
  "鐵片貼上後，氣隙減小，同樣的電流能產生更強的磁場。這時調低電流，能大幅減少後面四秒的 I²R 耗能。若鐵片已掉落，就要重新用起吊電流克服氣隙。",
  [1,0,4,0],[["insert",164,25],["turns",250,168],["power",235,206],["lift"],["power",130,206]],([n,c,j,k,start],u)=>{
    const hold=u.final&&start!=null,clear=hold?[0]:[];
    if(u.final&&!hold)u.archive?.("沿上軌將鐵芯移入或抽離線圈，換繞組、調電流。讓磁場達 20 mT 以上且耗電不超過 2 W，再試吊。線圈長 10 cm，示範鐵芯有效相對磁導率為 10。","理想長線圈磁場與磁導率、匝數及電流成正比。增加匝數雖會增加電阻，卻能用更小的電流達到門檻。",null);
    const i=j/10,b=4*Math.PI*.1*n*i*(c?10:1),r=2*n,w=i*i*r,ok=b>=20&&w<=2;
    R(292,39,160,109,bg,steel,12);
    for(const x of [298,446])for(const y of [45,142])C(x,y,2,dim);
    // The core enters the centre of the vertical winding. In both
    // views the pole face, not the side of a winding, attracts the plate.
    W(244,22,n*100+" · "+r+" Ω",ink,16);
    L(42,25,164,25,steel,7);
    for(const x of [42,164])socket(x,25,dim,7);
    const core=c?164:42;
    R(core-13,25,26,97,dim,steel,5);
    R(core-19,17,38,16,steel,dim,4);
    R(112,42,104,78,"none",dim,10);
    for(const y of [42,118])R(106,y-3,116,7,steel,dim,3);
    for(let t=0;t<n*5;t++){
      const y=48+t*63/(n*5-1);
      L(110,y,218,y+3,gold,n===4?1.9:2.5);
    }
    const lifted=hold?start>0:k&&b>=20;
    const B=hold&&lifted?2*b:b,range=hold?105:35;
    R(99,lifted?122:139,130,10,steel,lifted?w>2?red:mint:ink,4);
    if(lifted)for(const x of [84,244])A(x,145,x,125,mint,2.5);
    bar(310,93,121,B/range);W(370,62,f(B,1)+" mT",mint);W(370,126,f(w)+" W",w>2?red:ink);
    ticks(95,206,410,206,9,3);
    ticks(310,104,431,104,7,2);
    L(310+121*20/range,82,310+121*20/range,102,gold,2);
    L(95,206,410,206);W(51,206,i+" A",gold);
    if(!hold)u.legacy("core","插拔鐵芯",()=>[n,1-c,j,0],"tap");
    u.drag("insert","鐵芯滑座",core,25,(x,y)=>{
      if(Math.abs(y-25)>40||Math.abs(x-(c?42:164))>42)return [n,c,j,k,...(hold?[start]:[])];
      return [n,1-c,j,0,...clear];
    });
    for(let m=1;m<=4;m++){
      const x=47+50*m;
      if(m===n)L(x,153,x,167,blue,3);
      socket(x,168,steel,6);
      C(x,168,4,m===n?gold:dim);
    }
    u.drag("turns","換繞組",47+50*n,168,x=>[rnd((x-47)/50,1,4),c,j,0,...clear],"N = "+n*100);
    u.drag("power","勵磁電流",60+j*35,206,t=>{
      const q=rnd((t-60)/35,1,10);
      if(!hold)return [n,c,q,0];
      if(!start)return [n,c,q,0,0];
      const remains=8*Math.PI*.1*n*(q/10)*(c?10:1)>=20;
      return [n,c,q,remains?1:2,remains?start:0];
    },i+" A");
    if(hold){
      const pick=r*(start/10)**2,total=pick+4*w,pass=lifted&&pick<=2&&w<=2&&total<=3.5;
      R(306,155,130,36,bg,!k?steel:pass?mint:red,9);
      W(349,173,lifted?f(total)+" J":k===2?"↓":k?"—":"↑ ?",!k?ink:pass?mint:red,15);
      if(lifted){
        L(60+35*start,192,60+35*start,201,violet,3);
        L(60+35*start,211,60+35*start,220,violet,3);
        L(104,121,224,121,mint,3);
      }
      u.tap("lift","試吊",408,173,()=>[n,c,j,1,b>=20?j:0]);
      return [pass,"μᵣ "+(lifted?20:c?10:1)+" · B "+f(B)+" mT · "+f(w)+" W"+(lifted?" · "+f(start/10)+" A → "+i+" A · "+f(pick)+" + "+f(4*w)+" = "+f(total)+" J":""),
        k===2?"保持電流太小，鐵片掉下來了。先調回起吊電流，再試吊。":
        !lifted?"氣隙還在。增加安匝數或插入鐵芯，先試到鐵片吸合。":
        pick>2?"起吊時已超過 2 W。增加匝數、降低起吊電流後重新試吊。":
        "紫線保留起吊電流。現在鐵片已貼緊，只調低電流，觀察鐵片和總耗能。"];
    }
    R(306,155,130,36,bg,k?lifted&&ok?mint:red:steel,9);
    W(351,173,k?lifted?w>2?"P > 2 W":"↑":"—":"↑ ?",k?lifted&&ok?mint:red:ink,16);
    if(u.final)u.tap("lift","試吊",408,173,()=>[n,c,j,1]);
    else{
      u.legacy("lift","試吊",()=>[n,c,j,1],"tap");
      u.tap("pull","試吊",408,173,()=>[n,c,j,1,0]);
    }
    return [!!k&&ok,"B = "+f(b)+" mT    P = "+f(w)+" W",b<20?"插入鐵芯或增加安匝數，觀察磁場。":"比較 I²R，嘗試以較小的電流取代部分耗電。"];
  });

lab("dc-motor","起動電阻交棒",
  "總起動電阻 R 平分兩段。電流不高於門檻時，先短接 A，再用新電流判斷 B。選 R 和兩個電流門檻後試車。在 0、2、4、6、8 V 各點，切換後電流須為 2 至 3 A，比前一點增加不超過 0.5 A。",
  "電源扣掉反電動勢，才是電阻分到的電壓。固定磁通時，轉矩與電流成正比。一次短接兩段，電流即使仍在範圍內，轉矩也可能突然增加。這裡比的是相鄰取樣，沒有量到兩點間的瞬間峰值。",
  [0,0,0],[["rheostat",184,215],["tripA",276,149],["tripB",252,181],["run"]],([e,r,n,...data],u)=>{
    // In the two-section starter, rising back EMF lowers the current.
    // At each sample a low-current contact can latch, changing the
    // current seen by the next contact. Measure AFTER those closures.
    // These are five discrete current tests, not a continuous guarantee.
    const pair=u.final&&data[0]===-2,trip=data[0]===-1?data[1]:0;
    const hist=pair?data.slice(5):trip?data.slice(2):data.at(-1)===-2?data.slice(0,-1):data;
    const cams=pair?data.slice(1,3):[],events=pair?data.slice(3,5):[];
    const closed=(i,z)=>events[i]>=0&&z>=events[i];
    const short=z=>trip>0&&z>=trip;
    const series=z=>pair?r*(2-Number(closed(0,z))-Number(closed(1,z)))/2:short(z)?0:r;
    const amps=z=>(12-z)/(2+series(z)),i=amps(e),safe=x=>x>=2&&x<=3;
    const rise=j=>j>0&&hist[j]-hist[j-1]>.5;
    const reset=(value,t=trip)=>t?[0,value,0,-1,t]:[0,value,0];
    R(69,45,327,144,"none",dim);battery(69,pair?95:117,"12 V");
    if(pair){
      for(const [j,x] of [155,268].entries()){
        const on=closed(j,e),col=on?mint:dim;
        part(x,45,r/2+" Ω",on?dim:gold,76);
        P([[x-46,45],[x-46,15],[x-16,15]],col,2);
        P([[x+16,15],[x+46,15],[x+46,45]],col,2);
        L(x-16,15,x+16,on?15:4,col,3);
        for(const d of [-1,1])socket(x+16*d,15,col,4);
        W(x-56,15,j?"B":"A",col,14);
      }
      W(396,21,"E = "+e+" V",gold,15);
    }else part(208,45,r+" Ω");
    if(u.final&&!pair){
      u.archive?.("選起動電阻。拖動繼電器，設定反電動勢達哪一格時短接電阻，或留在 0 手動換一次。只驗收 0、2、4、6、8 V 五個取樣點，每點 2 至 3 A。","電源扣掉反電動勢後才是電阻分到的電壓。兩次試車都因轉速上升而減流。2 Ω 起動電阻能通過前三個取樣點，之後短接它，轉矩就能回升。",null);
      P([[143,45],[143,14],[187,14]],gold,2);
      P([[229,14],[273,14],[273,45]],gold,2);
      L(187,14,229,short(e)?14:4,short(e)?mint:dim,3);
      for(const x of [187,229])socket(x,14,dim,4);
      W(352,19,trip?"E ≥ "+trip+" V":"MAN",gold,15);
    }
    for(const y of [65,169])R(363,y-4,66,8,y===65?red:blue);
    for(const x of [345,445])R(x-4,96,8,42,dim);
    C(396,117,52,bg,blue);
    for(let j=0;j<3;j++)L(396,117,...at(396,117,35,tau*(j/3+u.t*e/2)),blue,9);
    socket(396,117,gold,7);
    W(396,211,"2 Ω");if(!pair)W(230,u.final?176:161,"E = "+e+" V",gold);
    for(let j=0;j<5;j++){
      const a=hist[j]||((e===j*2)?i:0),x=132+j*42;
      R(x,75,33,62,steel);R(x,137-10*a,33,10*a,safe(a)&&!rise(j)?mint:red);
      for(const h of [107,117])L(x-2,h,x+35,h,dim,1,true);
      if(u.final){
        for(const [m,c]of [[0,violet],[1,blue]]){
          const [stop,r]=u.prior[m];
          if(j*2<=stop){
            const y=137-10*(12-2*j)/(2+r);
            L(x+3+15*m,y,x+14+15*m,y,c,3);
          }
        }
      }
      if(e===j*2)L(x,143,x+33,143,gold,3);
      if(a)W(x+16,92,f(a,2),ink,13);
      if(pair&&events.includes(2*j)){
        const first=events[0]===2*j,second=events[1]===2*j;
        W(x+16,67,first&&second?"AB":first?"A":"B",mint,12);
      }
      if(pair&&rise(j))A(x-7,126,x-7,108,red,2);
    }
    if(u.final&&!pair){
      L(148,149,316,149,steel,4);
      for(let j=0;j<5;j++)socket(148+42*j,149,dim,4);
      u.drag("relay","短接繼電器",148+21*trip,149,x=>{
        const t=2*rnd((x-148)/42,0,4);
        return t===trip?[e,r,n,...data]:reset(r,t);
      },trip?trip+" V":"—");
    }
    R(93,202,221,26,bg,steel);
    L(106,215,301,215,steel,4);
    for(let j=0;j<=5;j++)L(106+39*j,208,106+39*j,222,dim);
    if(pair){
      const armed=(value,a,b)=>[0,value,0,-2,a,b,-1,-1];
      for(const [j,y] of [149,181].entries()){
        const t=cams[j];
        W(104,y,(j?"B ":"A ")+(t?t/10+"A":"–"),closed(j,e)?mint:gold,13);
        L(144,y,324,y,steel,4);ticks(144,y,324,y,30,5);
        u.drag(j?"tripB":"tripA",j?"B 段短接門檻":"A 段短接門檻",144+6*t,y,x=>{
          const v=rnd((x-144)/6,0,30);
          return v===t?[e,r,n,...data]:armed(r,j?cams[0]:v,j?v:cams[1]);
        },t/10+" A");
      }
      u.drag("rheostat","總起動電阻",106+39*r,215,x=>{
        const value=rnd((x-106)/39,0,5);
        return value===r?[e,r,n,...data]:armed(value,...cams);
      },r+" Ω");
      u.btn("run","兩段短接試車",n?null:()=>{
        const saved=[],latches=[-1,-1];let stage=0;
        for(let z=0;z<=8;z+=2){
          const current=()=>(12-z)/(2+r*(2-stage)/2);
          while(stage<2&&current()<=cams[stage]/10)latches[stage++]=z;
          const value=current(),step=value-(saved.at(-1)??value);
          saved.push(value);
          if(!safe(value)||step>.5||z===8)return [z,r,1,-2,...cams,...latches,...saved];
        }
      });
      u.btn("stop","重新起動",n?()=>armed(r,...cams):null);
      const jump=rise(e/2),step=n&&e?f(i-hist[e/2-1],3)+" A":"—";
      const pre=(12-e)/(2+series(e-1)),before=events.includes(e)?f(pre,3)+" → ":"";
      return [e===8&&safe(i)&&!jump,
        "R "+r+" Ω · A / B "+cams.map(x=>x/10).join(" / ")+" A · E "+e+" V · Rₛ "+series(e)+" Ω · I "+before+f(i,3)+" A · ΔI "+step,
        !n?"短線記下先前試車的電流。若繼電器太晚閉合，門檻要往哪邊移？閉合後保持短接，直到重新起動。":
        !safe(i)?i<2?"電流不足。提高下一支繼電器的門檻，能否提早短接？留意 A 閉合後，B 看到的電流已經改變。":
        e?"這一格電流過大。剛退出的電阻能否再多留一格？":"電流過大，先提高串聯電阻。":
        "電流還在範圍內，卻比上一格跳升太多。比較相鄰的長條，試著錯開兩段短接或提前分擔。"];
    }
    u.drag("rheostat","細調起動電阻",106+39*r,215,trip||e<8?x=>{
      const value=rnd((x-106)/39,0,5);
      return trip&&value!==r?reset(value):[e,value,n,...data];
    }:null,r+" Ω");
    if(trip)u.btn("run","自動短接試車",n?null:()=>{
      const saved=[];
      for(let z=0;z<=8;z+=2){
        saved.push(amps(z));
        if(!safe(amps(z))||z===8)return [z,r,1,-1,trip,...saved];
      }
    });
    else{
      const advance=e<8&&safe(i)?()=>{
        const saved=hist.slice();let z=e;
        while(z<8&&safe(amps(z))){saved.push(amps(z));z+=2;}
        return [z,r,n+1,...saved];
      }:null;
      // The second reference run records the starter type for replay.
      // Old trials retain the single contact and manual bypass option.
      if(!u.final&&u.phase===1){
        u.legacy("run","加速到下一次暫停",advance,"btn");
        u.btn("coast","加速到下一次暫停",advance?()=>[...advance(),-2]:null);
      }else u.btn("run","加速到下一次暫停",advance);
    }
    u.btn("stop","重新起動",e||trip&&n?()=>reset(r):null);
    const mode=trip?"Eᵣ "+trip+" V   ·   "+(short(e)?"已短接":"串聯中"):Math.max(0,n-1)+" / 1";
    return [e===8&&safe(i)&&n===(trip?1:2),"E = "+e+" V     I = "+f(i)+" A   ·   "+mode,
      trip&&n?(short(e)?"短接後的電流由內阻決定。剛短接的那一格是否太早？":"對照前兩次試車的短線。還沒短接就停住，應先檢查起動電阻還是門檻？"):
      n>2||e===8&&!safe(i)?"檢查終點電流與中途換檔次數，重新起動試別的組合。":
      i>3?"電流過大，先提高串聯電阻。":
      i<2?"哪一格開始電流不足？先試著降低起動電阻。":
      "目前可以加速。注意每一格記下的是該段開始時的電流。"];
  });

lab("tangent-galvanometer","遮住磁針，預報北端的方位",
  "改通 −150 mA，遮住磁針。用兩筆校正推算地磁與線圈場。拖金箭頭畫出合場，橫向為東，縱向為北，再揭開檢查。方位容許差 1.5°，大小容許差 1.5 μT。",
  "地磁水平分量 Bₕ 向北，線圈磁場 Bc 沿東西向。磁針順著合場，tan θ = Bc/Bₕ，與電流成正比。電流反向時只有東西分量反向。合場的大小是兩個垂直分量的平方和開根號。",
  [50,0,0],[["fieldTip",84,75],["compare"]],([I,m,test,east,north],u)=>{
    // North is one ruler height above the pivot. A sight at x/h = m/20
    // therefore picks an azimuth without requiring a degree protractor.
    const q=m/20,t=I/100,theta=v=>Math.atan(v)*360/tau;
    const x=r=>174+78*r,p=(a,d)=>at(174,135,d,deg(a-90));
    const signed=(a,n=1)=>(a>0?"+":"")+f(a,n),angle=r=>signed(theta(r))+"°";
    const current=i=>signed(i)+" mA";
    if(u.final){
      // The direction of a sight is not a field strength. A second sensor
      // compares the length of the reconstructed vector in microteslas.
      // A stored sight without vector data keeps its old angular test.
      const old=east==null,bx=east??m,by=north??20;
      const expected=Math.hypot(I/5,20),norm=Math.hypot(bx,by);
      const alignment=Math.abs(theta(bx/by)-theta(t))<=1.5;
      const magnitude=Math.abs(norm-expected)<=1.5,pass=alignment&&(old||magnitude);
      const reveal=test&&pass,tx=v=>174+3*v,ty=v=>135-3*v;
      R(10,12,327,214,bg,steel,10);
      for(let j=-5;j<=5;j++)L(tx(10*j),28,tx(10*j),135,j?steel:dim,j?1:2);
      for(let j=0;j<=3;j++)L(tx(-50),ty(10*j),tx(50),ty(10*j),j?steel:dim,j?1:2);
      C(174,135,46,steel,dim,2);
      if(reveal)for(const d of [-1,1]){
        const point=(a,l)=>at(174,135,l,deg(a-90));
        const a=theta(t);
        P([point(a+90,5),point(a,41*d),point(a-90,5)],d>0?red:blue,1,d>0?red:blue,true);
      }
      L(tx(bx),135,tx(bx),ty(by),blue,2,true);L(174,ty(by),tx(bx),ty(by),mint,2,true);
      A(174,135,tx(bx),ty(by),gold,4);socket(174,135,ink);
      W(62,160,"W −",dim);W(281,160,"+ E",dim);
      W(174,162,"N ↑",ink,14);
      W(90,188,"E "+signed(bx)+" μT",blue,16);W(250,188,"N "+by+" μT",mint,16);
      W(174,211,"θ* "+angle(bx/by)+"  ·  "+f(norm,1)+" μT",gold,16);
      R(348,13,119,214,bg,steel,9);
      W(407,33,current(I),mint);
      W(407,58,"θ "+(reveal?angle(t):"—"),red);
      u.prior.forEach(([i],j)=>{
        const y=90+j*72;
        L(359,y-17,456,y-17,steel);
        W(407,y,current(i),violet,15);W(407,y+21,"Bc "+signed(i/5)+" μT",ink,15);
        W(407,y+42,"x/h "+signed(i/100,2),gold,15);
      });
      if(old){
        u.legacy("sight","正切尺瞄準線",x=>{
          const n=rnd((x-174)*20/78,-40,40);return [I,n,n===m?test:0];
        });
        u.legacy("inspect","檢查方位",test?null:()=>[I,m,1],"btn");
      }
      u.drag("fieldTip","合場箭頭 · 東／北",tx(bx),ty(by),(x,y)=>{
        const a=rnd((x-174)/3,-49,49),b=rnd((135-y)/3,2,35);
        return [I,m,a===bx&&b===by&&!old?test:0,a,b];
      });
      u.btn("compare","比對磁針與場強計",test?null:()=>[I,m,1,bx,by]);
      const diff=!test||pass?"":!alignment?(bx/by>t?"北端在瞄準線左側":"北端在瞄準線右側"):
        norm>expected?"方向正確，箭頭太長":"方向正確，箭頭太短";
      return [test&&pass,current(I)+" · E "+signed(bx)+" μT · N "+by+" μT · θ* "+angle(bx/by)+" · "+f(norm,1)+" μT"+(diff?" · "+diff:""),
        diff&&alignment?"同一條瞄準線可以有不同長度。用任一筆 Bc 除以 x/h 求出地磁水平分量。":
        "紫色是校正電流。Bc 隨電流等比例改變，地磁水平分量不變。先由 Bc 與 x/h 找北向分量。"];
    }
    // Tangent rule fixed to the magnetic meridian. Purple dots are earlier sightings.
    R(14,39,320,18,steel,dim,3);
    for(let j=-20;j<=20;j++)L(x(j/10),57,x(j/10),j%5?50:42,j%5?dim:ink,1.5);
    for(let j=-2;j<=2;j++)W(x(j),22,signed(j),ink);
    for(const [,m] of u.prior)C(x(m/20),47,4,violet);
    L(174,57,174,135,dim,1,true);L(174,135,324,135,steel,1,true);
    L(324,57,324,135,dim,1.5);
    for(const y of [57,135])L(318,y,330,y,dim,2);
    W(310,96,"h",dim);
    A(48,162,48,99,mint);W(48,86,"N",mint);W(48,178,"Bₕ",mint);
    C(174,135,65,bg,steel,5);
    for(let j=0;j<36;j++)L(...p(j*10,63),...p(j*10,j%3?59:54),j%3?dim:ink,1.5);
    W(93,135,"W",dim);W(255,135,"E",dim);
    for(const s of [-1,1]){
      const a=theta(t);
      P([p(a+90,7),p(a,54*s),p(a-90,7)],s>0?red:blue,1,s>0?red:blue,true);
    }
    L(174,135,x(q),57,gold,2);
    R(x(q)-6,42,12,15,gold,bg,2);socket(174,135,ink);
    if(u.phase===1){
      // Four fixed test currents also allow a return to the first observation.
      const currents=[50,75,100,150];
      const live=25+82*currents.indexOf(I);
      P([[64,184],[64,196],[live,196],[live,218]],red,2.5);
      currents.forEach((i,j)=>{
        const x=25+82*j;
        R(x-14,205,73,27,i===I?steel:bg,i===I?mint:dim,5);
        socket(x,218,i===I?mint:dim);
        W(x+35,218,i,i===I?mint:ink);
        u.legacy("jack"+i,current(i),()=>[i,i/5,0],"tap");
      });
      u.drag("plug","校正電流插頭",live,218,(x,y)=>{
        const j=currents.findIndex((_,n)=>Math.hypot(x-25-82*n,y-218)<=30);
        if(j<0)return [I,m,test];
        const i=currents[j];
        return [i,i/5,0];
      });
    }else W(174,221,"θ* = "+angle(q),gold);
    R(348,13,119,214,bg,steel,9);
    W(407,33,current(I),mint);
    W(407,61,"θ "+angle(t),red);
    W(407,90,"x/h "+signed(q,2),gold);
    L(359,109,456,109,steel);
    if(!u.phase){
      W(407,145,"x/h",gold);W(407,178,"= tan θ*",ink);
    }
    u.prior.forEach(([i],j)=>{
      W(407,131+52*j,current(i),violet,15);
      W(407,152+52*j,angle(i/100),violet,15);
    });
    if(u.phase!==1)u.drag("sight","正切尺瞄準線",x(q),57,x=>{
      const n=rnd((x-174)*20/78,-40,40);
      return [I,n,n===m?test:0];
    });

    return [false,current(I)+" · Bc "+signed(I/5)+" μT · θ "+angle(t)+" · θ* "+angle(q)+" · x/h "+signed(q,2),
      "比較兩筆電流和正切值。改成負電流時，磁針北端會落在地磁北的哪一邊？"];
  });

lab("cyclotron-frequency","替離子守住加速相位",
  "交流電源先啟動，正離子延後 1～8 μs 注入。拖動滑座選延遲，也可切換電源起始極性。右圖從注入時刻起算，紫線是上次紀錄。調好週期和注入時機，讓三次過隙各增加 1 格。",
  "週期決定相隔半圈的兩次電場是否反向。延後注入會把三個取樣點一起移到不同相位。每次電場都要達峰值，方向還要和離子運動一致。",
  [12,-1,0],[["rf",363,194],["phase"],["delay",108,224],["launch"]],([p,s,launched,delay],u)=>{
    const timed=u.final&&delay!=null,extra=timed?[delay]:[];
    if(u.final&&!timed)u.archive?.("對照剛才第二次只加半格的波形。調交流週期和起始極性，讓反向跨隙時也遇到最強的加速電場，再注入離子，三次都要增加 1 格。","非相對論下迴旋週期不隨速率改變。每過半圈電場反向，正電荷每次穿越間隙都獲得能量。",null);
    // Ideal thin gap. Each crossing contributes qU, signed by the travel direction.
    // The half-turn time is fixed, but the orbit radius grows as sqrt(K).
    const v=t=>s*Math.cos((t+(timed?delay:0))*tau/p),initial=Math.abs(v(0))<1e-8?0:Math.sign(v(0)),energy=[],x=t=>275+20*t,y=z=>91-40*z;
    for(const j of [-1,1])P(path(50,t=>at(123+7*j,120,98*j,Math.PI*(t-.5))),dim,2,steel,true);
    for(const d of [-1,1]){
      L(123+d*7,34,123+d*7,207,!initial?dim:d*initial>0?blue:red,3);
      W(123+d*38,108,!initial?"0":d*initial>0?"−":"+",!initial?dim:d*initial>0?blue:red,20);
      for(const y of [84,120,156])mark(123+d*77,y,1,dim);
    }
    R(257,38,201,105,"none",steel,9);
    for(const val of [1,-1])L(268,y(val),450,y(val),steel,1,true);
    L(269,91,451,91,dim);
    if(u.final){
      const [last,sign]=u.prior[1]||[6,1];
      P(path(90,t=>[x(8*t),y(sign*Math.cos(8*t*tau/last))]),violet,1.8);
    }
    P(path(90,t=>[x(8*t),y(v(8*t))]),mint,3);
    let K=.5,b=70;
    for(let j=0;j<3;j++){
      const sign=(-1)**j,t=4*j,w=sign*v(t),c=w>.999?mint:w< -1e-8?red:gold;
      L(x(t),39,x(t),143,dim,1,true);C(x(t),y(v(t)),5,launched?c:dim);
      W(x(t),23,t+" μs",ink,14);
      if(!launched)continue;
      K+=w;
      if(K<=1e-8){W(x(t),157,"×",red);break;}
      energy.push(K);W(x(t),157,f(K),c,15);
      const r=30*Math.sqrt(K),a=123+sign*7;
      A(123-sign*8,b,a,b,c,3);
      P(path(45,z=>[a+sign*r*Math.sin(z*Math.PI),b+sign*r*(1-Math.cos(z*Math.PI))]),c,3);
      b+=2*sign*r;
    }
    C(116+(energy.length%2)*14,b,5,gold);if(timed){
      L(36,224,204,224,steel,4);
      for(let j=1;j<=8;j++)L(12+24*j,218,12+24*j,230,dim,2);
      u.drag("delay","延後注入",12+24*delay,224,x=>[p,s,0,rnd((x-12)/24,1,8)],delay+" μs");
      W(235,182,"+"+delay+" μs",gold,15);
    }else W(120,227,"K₀ = 0.5",ink,14);
    L(275,194,451,194);for(let j=0;j<=8;j++)L(275+22*j,188,275+22*j,200,dim);
    W(363,223,p+" μs");
    u.drag("rf","交流週期",275+22*(p-4),194,x=>[rnd((x-275)/22+4,4,12),s,0,...extra],p+" μs");
    R(92,14,62,14,bg,steel,5);
    for(const d of [-1,1])C(123+d*23,21,4,d*s>0?blue:red);
    u.tap("phase","交換起始極性",123,21,()=>[p,-s,0,...extra]);
    P([[28,45],[28,70],[103,70]],gold,2.5);
    if(u.phase===1){
      u.legacy("launch","注入離子",launched?null:()=>[p,s,1],"tap");
      u.tap("inject","注入離子",28,45,launched?null:()=>[p,s,1,3]);
    }else u.tap("launch","注入離子",28,45,launched?null:()=>[p,s,1,...extra]);
    return [energy.length===3&&K>3.499,"T = "+p+ " μs    E₀ "+(s>0?"→":"←")+(timed?" · t₀ "+delay+" μs · E(t₀)/Eₘ "+f(v(0)):"")+"    K  "+[.5,...energy].map(z=>f(z)).join(" → "),
      launched&&!energy.length?"第一次的電場和離子運動方向相反，離子沒能穿過間隙。":
      timed&&launched&&energy.length<3?"動能在後一次過隙時耗盡了。調整週期，看下一次電場有沒有太早反向。":
      timed?"先讓三點交替落在波峰和波谷。再看第一點，注入時離子需要哪個方向的力？":
      "三個圓點依序是離子向右、向左、再向右時的電場。比較動能增加多少。"];
  });

lab("mutual-induction","一個電流峰，兩段感應電壓",
  "一次電流上限 2 A。從左下畫電流平台的兩個頂角，兩端自動接零。移動二次線圈，讓電壓先 −6 mV 持續 2 秒，安靜 1 秒，再 +12 mV 持續 1 秒。",
  "電流在平台上仍然流動，但磁通量不變，所以沒有感應電壓。上升和下降的電流差相反，兩段電壓的時間積分互相抵銷。加大互感可以用較低峰值達成相同波形。",
  [3,3,4],[["plateau",138,127,185,127],["link",356,47]],([d,j,m,end],u)=>{
    const t=d/2,i=j/2,flat=end!=null,awaiting=u.final&&!flat&&d===4&&j===8,N=flat||awaiting?8:6,dx=186/N,e=end??(awaiting?d+2:d);
    // Each pair of dots crosses the same value of peak linkage on the
    // two ramps. A constant current has linkage, but induces no voltage.
    const a=-m*j/d,b=m*j/(N-e),x=45+dx*d,y=205-19.5*j,sx=386-15*(m-4),phi=m*j/2,bh=11*phi/32;
    W(353,12,"M·Iₘ = "+f(phi,1)+" mWb",mint,13);
    R(257,21,192,6,bg,"none",0);R(257,21,6*phi,6,mint,"none",0);
    for(let k=1;k<16;k++)L(257+12*k,21,257+12*k,27,2*k<=phi?bg:steel,k%4?1:1.6);
    R(257,21,192,6,"none",steel);W(249,24,"0",dim,11);W(463,24,"32",dim,11);
    R(247,52,216,13,steel,dim);
    R(257,58.5-bh/2,sx-231,bh,"#50eed199","none",0);L(257,58.5,sx+26,58.5,mint,1);
    loop(257,58,58,53,6);loop(sx,58,53,53,5,blue);
    for(const x of [326,356,386,416])C(x,92,3,x===sx?blue:dim);
    cart(45,43,231,205);W(130,23,"I₁  "+i+" A",gold,15);
    ticks(45,205,45,49,8,2);
    for(let j=1;j<=4;j++)W(24,205-39*j,j,dim,13);
    for(let k=1;k<N;k++)L(45+dx*k,49,45+dx*k,205,steel,1);
    for(let q=2;q<phi;q+=2){
      const r=q/phi,yk=205-19.5*j*r;
      L(45+dx*d*r,yk,231-dx*(N-e)*r,yk,"#50eed166",1);
    }
    if(u.final)L(45,127,231,127,red,2,true);
    P([[45,205],[x,y],[45+dx*e,y],[231,205]],gold,3);
    for(let q=2;q<phi;q+=2){
      const r=q/phi,yk=205-19.5*j*r;
      C(45+dx*d*r,yk,2,mint);C(231-dx*(N-e)*r,yk,2,mint);
    }
    if(flat)for(const k of [d,e])C(45+dx*k,y,5,gold,bg);
    W(146,226,"Δt "+f(t)+(flat||awaiting?" / "+f((e-d)/2):"")+" / "+f((N-e)/2)+" s",ink,14);
    const full=Math.max(12,Math.abs(a),Math.abs(b));
    W(309,113,"M = "+m+" mH",blue,15);W(416,113,"±"+f(full,1)+" mV",dim,14);
    const mid=266+dx*d,rise=266+dx*e,Y=v=>177-43*v/full;
    R(257,125,205,104,"none",steel);
    // Both rectangles have the same volt-second area. The labelled
    // vertical range scales them together, including off-limit trials.
    R(266,177,mid-266,Y(a)-177,"#efb95942","none",0);
    R(rise,Y(b),452-rise,177-Y(b),"#50eed135","none",0);
    for(let n=1;n<N;n++)L(266+dx*n,126,266+dx*n,228,steel,1,true);
    L(266,177,452,177,dim);P([[266,177],[266,Y(a)],[mid,Y(a)],[mid,177],[rise,177],[rise,Y(b)],[452,Y(b)],[452,177]],mint,3);
    const peak=(p,q)=>[rnd((p-45)/31,1,5),rnd((205-q)/19.5,1,8),m];
    if(!u.final)u.drag("peak","三角波頂點",x,y,peak);
    else{
      if(!flat)u.legacy("peak","三角波頂點",peak);
      // Use the first and last contact with the highest current tick.
      // The pulse generator connects the two ends to zero automatically.
      u.trace("plateau","描出電流平台",45,205,points=>{
        const ticks=points.slice(1).map(([x,y])=>[rnd((x-45)*8/186,1,7),rnd((205-y)/19.5,1,8)]);
        const top=Math.max(...ticks.map(p=>p[1])),crest=ticks.filter(p=>p[1]===top).map(p=>p[0]);
        return [Math.min(...crest),top,m,Math.max(...crest)];
      });
      u.drag("link","移動二次線圈",386-15*(m-4),47,p=>[d,j,2*rnd(2+(386-p)/30,1,4),...(flat?[end]:[])]);
    }
    const read="Iₘ = "+i+" A · U₂ "+f(a)+(flat||awaiting?" / 0":"")+" / +"+f(b)+" mV · "+m+" mH"+
      (flat||awaiting?" · Δt "+f(t)+" / "+f((e-d)/2)+" / "+f((N-e)/2)+" s":"");
    const matched=d===4&&a===-6&&b===12&&i<=2&&(flat?end===6:m===6);
    return [matched,read,
      !flat?"從左下角拉到第一個頂角，再水平移到第二個頂角。放手後，訊號源把四秒波形接完。":
      e===d?"只有一個頂點。沿最高的同一格再橫畫一段，才會有零電壓的間隔。":
      i>2?"紅線是電流上限。靠近兩線圈，能不能用更小的電流做到同樣的電壓？":
      "半秒一格。兩個頂角的水平距離控制安靜時段，線圈間距則同時改變兩段電壓。"];
  });

lab("biot-savart-axis","兩環夾出的均勻磁區",
  "兩環半徑各 10 cm。調整同向電流環間距，找出最寬的均勻區。從中點到兩個金色邊界，每公分的讀值都要在中央值的 ±1% 內，外側一格要超出。點圖旁的按鈕可切換磁場或放大的相對偏差。",
  "太靠近時曲線中央凸起，太遠時中央下凹。當間距約等於半徑，兩環在中央的曲率互相補償。要逐格檢查，因為遠處和中央讀到相同數值時，中間仍可能有個峰。",
  [-9,2,1],[["spread",300,168],["span",276,110]],([a,b,s,h=3,raw=0],u)=>{
    const x=z=>240+12*z,B=z=>[a,b].reduce((r,h)=>r+(h>0?s:1)*50/(1+((z-h)/10)**2)**1.5,0),v=[-h,0,h].map(B);
    const zoom=u.final&&s>0&&!raw,delta=t=>v[1]?100*(B(t)/v[1]-1):0;
    const plot=t=>zoom?65-17*clamp(delta(t),-2.2,2.2):77-B(t)/2;
    cart(44,24,436,130);
    if(zoom){
      R(44,48,392,34,"none",blue,2);
      L(44,65,436,65,steel,1,true);
      for(const n of [-1,0,1])W(22,65-17*n,n>0?"+1":n,dim,13);
    }else{
      L(44,41,436,41,dim,1,true);
      L(44,77,436,77,ink,1);
      for(const t of [-1,0,1])W(25,77-36*t,t?72*t:0,dim,12);
    }
    P(path(160,t=>[x(32*t-16),plot(32*t-16)]),mint,2.5);
    ticks(72,199,408,199,28,4);
    L(44,167,436,167,dim,1,true);
    [-h,0,h].forEach((z,j)=>{C(x(z),plot(z),4,gold);C(x(z),167,3,dim);});
    for(const [z,k] of [[a,"L"],[b,"R"]]){
      const d=z>0?s:1;
      A(x(z)-14,157-8*d,x(z)-14,157+8*d,gold,2);
      R(x(z)-8,126,16,82,"none",gold,8);W(x(z),222,z+" cm",ink,14);
      if(!u.phase)u.drag("ring"+k,k+" ↔",x(z),168,t=>z<0?[rnd((t-240)/12,-14,-2),b,s]:[a,rnd((t-240)/12,2,14),s],z+" cm");
    }
    if(u.phase){
      L(x(a),168,x(b),168,dim,2);
      u.drag("spread","對稱調整間距",x(b),168,t=>{
        const k=rnd((t-240)/12,2,14);return [-k,k,s,h,raw];
      },b-a+" cm");
    }
    if(u.final){
      const end=x(h);L(x(-h),110,end,110,gold,2);
      for(const z of [-h,h]){
        L(x(z),plot(z),x(z),110,gold,1,true);
        const other=z+Math.sign(z);
        C(x(other),plot(other),5,bg,s<0?dim:Math.abs(delta(other))>1?red:mint,2);
      }
      if(zoom)for(let t=1-h;t<h;t++)if(t)C(x(t),plot(t),3,Math.abs(delta(t))>1?red:mint,bg,1);
      W(330,14,zoom?"Δ % (±2.2)":"B · μT",ink,15);
      u.tap("scale","切換相對偏差",419,18,s>0?()=>[a,b,s,h,1-raw]:null);
      W(76,116,"±"+h+" cm",gold,14);
      u.drag("span","均勻區半寬",end,110,t=>[a,b,s,rnd((t-240)/12,1,10),raw],"±"+h+" cm");
    }
    if(u.final){
      u.legacy("reverse",s>0?"反接右環":"恢復同向",()=>[a,b,-s],"btn");
      u.btn("flipRight",s>0?"反接右環":"恢復同向",()=>[a,b,-s,h,raw]);
    }else u.btn("reverse",s>0?"反接右環":"恢復同向",()=>[a,b,-s]);
    W(57,15,s>0?"→ →":"→ ←",gold,15);
    if(u.final){
      const worst=Math.max(...Array.from({length:h},(_,j)=>Math.abs(delta(j+1))));
      const outside=Math.abs(delta(h+1)),flat=s>0&&worst<=1;
      // A local boundary can be correct while another spacing would
      // give one more full centimetre. Check those alternatives too.
      const wider=r=>{
        const sum=t=>(1+((t-r)/10)**2)**-1.5+(1+((t+r)/10)**2)**-1.5;
        const center=sum(0);
        for(let n=1;n<=h+1;n++)if(Math.abs(sum(n)/center-1)>.01)return false;
        return true;
      };
      const broadest=flat&&outside>1&&!Array.from({length:13},(_,i)=>i+2).some(wider);
      return [broadest,v.map(q=>f(q,2)).join(" / ")+" μT"+(s>0?" · ±"+h+" cm · max "+f(worst)+"% · ±"+(h+1)+" cm "+f(outside)+"%":""),
        s<0?"反接使中央磁場為零，無法拿它作百分比基準。":
        !flat?"偏差圖在藍框外就超過 1%。先縮短量尺，或調整環距，觀察中央是峰還是谷。":
        outside<=1?"外側空心點還在範圍內，把量尺向外移。":
        "外側一格已超出。試著改變環距，看看怎樣把中央曲線調得更平，讓更多格留在框內。"];
    }
    return [false,v.map(q=>f(q,2)).join(" / ")+" μT","先把兩環對稱放置，再改變間距觀察中央曲線的彎曲方向。"];
  });

lab("solenoid-field","不拆外殼量線圈長度",
  "線圈可能偏離外殼中心。已扣除背景的綠點在哪裡降到峰值一半？把兩支游標分別移到左右邊緣，再調半徑卡鉗比較右端內外場差。電流和單位長度匝數固定，金線須與實測相差不到 1 μT（均方根）。",
  "斷電量兩點就能推算沿軸線性變化的背景場。扣掉背景後，找場強降到峰值約一半的兩點。兩點的平均位置估線圈中心，間距估長度。端部場強下降的快慢還跟半徑有關。",
  [-20,6,1,1,1,...Array(40).fill(0),0],[["west",170,80],["east",370,80],["caliper",462,163]],([z,h,r,on,...log],u)=>{
    // One bit per switch position at each centimetre. A jump between
    // disjoint scans must not invent samples between them.
    const side=(x,t)=>x/Math.hypot(x,t),B=(x,d,t)=>40*(side(x+d,t)-side(x-d,t));
    // The original centred specimen has only 41 cells. A separate
    // carriage coordinate lets both jaws move on the new specimen.
    const offset=log.length===42,mid=offset?log.pop():0;
    const actual=offset?3:0,west=mid-h,east=mid+h;
    const raw=(x,p)=>16+.6*x+p*B(x-actual,10,2);
    const fit=x=>B(x-mid,h,r);
    const dark=log.flatMap((v,j)=>v&2?[j-20]:[]),n=log.filter(v=>v&1).length;
    const lo=dark[0],hi=dark.at(-1),m=dark.length>1?(raw(hi,0)-raw(lo,0))/(hi-lo):0;
    const ref=x=>raw(lo,0)+(x-lo)*m;
    const X=x=>240+10*x,Y=v=>120-v;
    cart(40,20,440,120);
    for(let j=0;j<=100;j+=50)W(19,Y(j),j,dim,14);
    R(40,148,400,42,steel,dim);L(40,174,440,174,ink,1,true);
    for(let j=-20;j<=20;j+=5){L(X(j),183,X(j),195);W(X(j),u.final?218:214,j+"",dim,14);}
    ticks(40,190,440,190,40);
    R(33,145,13,48,bg,dim);R(434,145,13,48,bg,dim);
    for(const x of [39,440])for(const y of [153,183])C(x,y,2.5,dim);
    if(u.final||dark.length>1)L(40,Y(ref(-20)),440,Y(ref(20)),blue,2,true);
    let sum=0;
    log.forEach((bits,j)=>{
      const x=j-20;
      if(bits&1){
        const v=raw(x,1)-(u.final?ref(x):0);
        if(u.final&&Math.abs(v-fit(x))>2)L(X(x),Y(v),X(x),Y(fit(x)),steel,2);
        C(X(x),Y(v),3,mint);
        sum+=(v-fit(x))**2;
      }
      if(bits&2)C(X(x),Y(raw(x,0)),3.2,blue);
    });
    if(!u.final){
      R(X(z)-8,145,16,46,bg,blue);
      L(X(z),Y(raw(z,on)),X(z),168,on?mint:blue,2,true);
      R(386,6,83,35,bg,steel,8);L(407,31,426,31,steel);
      L(407,31,426,on?31:14,on?mint:blue,4);W(397,23,on?"I":"0",on?mint:blue,14);
      W(118,14,"B / μT",dim,14);
      const sample=(t,p,shifted=offset)=>[t,h,r,p,...log.map((v,i)=>i-20>=Math.min(z,t)&&i-20<=Math.max(z,t)?v|(p?1:2):v),...(shifted?[mid]:[])];
      const move=t=>rnd((t-240)/10,-20,20),label=on?"斷電量背景":"接電量總場";
      u.drag(offset?"traverse":"probe","沿軸掃描並記錄",X(z),174,t=>sample(move(t),on),z+" cm");
      u.tap(offset?"power":"supply",label,450,24,()=>sample(z,1-on));
      if(offset){
        u.legacy("probe","沿軸掃描並記錄",t=>sample(move(t),on,false));
        u.legacy("supply",label,()=>sample(z,1-on,false),"tap");
      }
      return [false,"x = "+z+" cm   B = "+f(raw(z,on),1)+" μT   ·   I  "+n+"/41   ·   0 A  "+dark.length+"/41",""];
    }
    const error=Math.sqrt(sum/n);
    P(path(92,t=>[X(t*40-20),Y(fit(t*40-20))]),gold,2);
    loop(X(west),168,20*h,r*20,2*h,gold);
    W(239,14,"B − B₀    /    μT",mint,14);
    if(!offset)u.archive?.("綠點已扣掉藍色背景。用跨尺找兩側場強約為中央一半的位置，再用半徑卡鉗比較端點內外的場差。維持電流與單位長度匝數，讓金線與實測的均方根差小於 1 μT。","背景場沿軸線性變化，用兩處斷電讀數就能推算。扣掉背景後，兩端附近的陡坡位置主要反映線圈長度，坡度還受半徑影響。外殼兩端的磁場不一定都是零。",null);
    if(!offset)u.legacy("model","伸縮預測線圈",(t,v)=>[z,rnd((t-240)/10,3,18),rnd((168-v)/5,1,6)/2,on,...log]);
    // Estimate the fringe from captured samples only. A half-centimetre
    // position interpolates adjacent samples. Never extrapolate past ±20.
    const point=t=>raw(t,1)-ref(t),value=t=>(point(Math.floor(t))+point(Math.ceil(t)))/2;
    const gap=east+r<=20?f(value(east-r)-value(east+r),1):"—";
    for(const end of [west,east]){
      const x=X(end);
      L(x,38,x,121,violet,1.5,true);
      C(x,Y(point(end)),5,"none",violet,2);
    }
    for(const t of [east-r,east+r])if(t<=20){
      const p=X(t),y=Y(value(t));
      L(p,y,p,120,blue,1.7);C(p,y,5,blue);
    }
    L(X(west),80,X(east),80,violet,1.7,true);
    if(offset){
      L(X(mid),Y(value(mid)),X(mid),120,gold,1.4,true);
      W(133,131,"B₁ "+f(point(west),1)+"    Bₘ "+f(value(mid),1)+"    B₂ "+f(point(east),1),mint,14);
    }else W(128,130,"B(0) "+f(point(0),1)+"   B(L/2) "+f(point(h),1),mint,14);
    W(341,131,"ΔB ≈ "+gap+" μT",blue,14);
    L(462,135,462,205,steel,5);
    ticks(462,205,462,135,5);
    L(X(east),168-r*10,444,168-r*10,gold,1,true);
    if(offset){
      const fitEnds=(a,b)=>[z,(b-a)/2,r,on,...log,(a+b)/2];
      u.drag("west","左端游標",X(west),80,t=>fitEnds(rnd((t-240)/10,-18,-3),east),west+" cm");
      u.drag("east","右端游標",X(east),80,t=>fitEnds(west,rnd((t-240)/10,3,18)),east+" cm");
    }else u.drag("ends","半高跨尺",X(h),80,t=>[z,rnd((t-240)/10,3,18),r,on,...log],2*h+" cm");
    u.drag("caliper","半徑卡鉗",462,219-28*r,(_,y)=>[z,h,rnd((219-y)/14,1,6)/2,on,...log,...(offset?[mid]:[])],r+" cm");
    if(offset)return [error<1,
      "x₁ / xₘ / x₂ = "+west+" / "+mid+" / "+east+" cm · L = "+2*h+" cm · r = "+r+" cm · RMS = "+f(error,2)+" μT · B₁ / Bₘ / B₂ ≈ "+f(point(west),1)+" / "+f(value(mid),1)+" / "+f(point(east),1)+" μT · ΔB ≈ "+gap+" μT",
      Math.abs(point(west)-point(east))>4?"比較游標下的 B₁ 與 B₂。若只有一側偏高，試著把那一側往外移。":
      "找兩端都約為中點 Bₘ 一半的位置。長線圈右端內、外各一個半徑的場差，約為中點的七成。半格用鄰點估算。"];
    return [error<1, "L = "+2*h+" cm   r = "+r+" cm    ·    RMS = "+f(error,2)+" μT   ·   B(0) = "+f(point(0),1)+"   B(L/2) = "+f(point(h),1)+" μT   ·   ΔB ≈ "+gap+" μT",
      "先讓端點 B(L/2) 約為中央 B(0) 的一半。長線圈端點內外各一個半徑，場差約為中央場的七成。半格用相鄰讀數估算。"];
  });

// Compare spatial snapshots at a common phase origin, not time traces.
// At c = 3×10^8 m/s a reference on socket z has wavelength 300/z cm.
// Each display spans the same 150 cm. The two reference sockets also
// set the edges of the ideal receiver used in the following experiment.
function tuneReferences([a,b,k,n,short,panel],u){
  const x=z=>48*z,y=z=>z%2?165:210,lo=Math.min(a,b),hi=Math.max(a,b);
  const channels=[2,3,4,6,8],on=z=>lo<=z&&z<=hi;
  if(panel===1){
    u.legacy("low","最低頻率",t=>[rnd(t/48,1,b-1),b,0]);
    u.legacy("high","最高頻率",t=>[a,rnd(t/48,a+1,9),0]);
    for(const [j,z]of [[1,3],[2,4],[3,6]])u.legacy("notch"+j,z*100+" MHz",()=>[a,b,z],"tap");
  }
  function connect(from,p,q){
    // Real sockets are exclusive. A miss, or a lead already occupying
    // that socket, cannot change the measured reference on either side.
    for(let z=1;z<=9;z++){
      if(z===a||z===b||Math.hypot(x(z)-p,y(z)-q)>32)continue;
      return [from?a:z,from?z:b,0,0,0,2];
    }
    return [a,b,k,n,short,panel];
  }
  for(const [t,z,lambda,c]of [[0,a,75,mint],[1,b,37.5,gold]]){
    const start=24+236*t,channel=t?"B":"A";
    R(start-12,4,216,82,bg,steel,7);
    for(let j=0;j<=4;j++)L(start+48*j,29,start+48*j,81,steel,1);
    L(start,55,start+192,55,steel,1);
    const curve=h=>path(96,v=>[start+192*v,55-21*Math.sin(tau*150*v/h)]);
    P(curve(300/z),c,5);P(curve(lambda),ink,2);
    W(start+40,17,channel+"  "+lambda+" cm",ink,16);
    W(start+148,17,z*100+" MHz",c,16);
    u.drag(t?"refB":"refA",t?"B 校準線":"A 校準線",x(z),y(z),(p,q)=>connect(t,p,q),z*100+" MHz");
  }
  R(26,91,428,40,bg,steel,6);
  R(x(lo),93,x(hi)-x(lo),36,"#15363d");
  for(const z of [lo,hi])L(x(z),92,x(z),130,blue,2);
  for(const [j,z]of channels.entries()){
    const height=[72,42,90,55,76][j]/3;
    R(x(z)-10,126-height,20,height,on(z)?mint:steel);
  }
  for(let z=1;z<=9;z++){
    W(x(z),y(z)-22,String(z),ink,17);
    socket(x(z),y(z),blue,10);
  }
  // Route each insulated lead below the bank so it never crosses a
  // number or the moving spectral display.
  for(const [t,z,c]of [[0,a,mint],[1,b,gold]]){
    const edge=t?465:15,level=t?233:225,dir=t?-1:1;
    const points=[[edge,79],[edge,level-7],[edge+7*dir,level],[x(z)-7*dir,level],[x(z),level-7],[x(z),y(z)]];
    P(points,bg,8);P(points,c,4);
    C(edge,79,5,c,bg,1.2);C(x(z),y(z),11,c,bg,2);
  }
  const reference=z=>z*100+" MHz ("+f(300/z)+" cm)";
  return [false,"參考 A "+reference(a)+" · 參考 B "+reference(b)+" · 接收 "+channels.filter(on).map(z=>100*z).join(" / ")+" MHz",""];
}

lab("em-spectrum","替觀測站開兩扇頻窗",
  "收下波長 1 m 和 0.5 m 的訊號，各留至少 30% 功率，其餘三臺各不超過 10%。拖上方接頭選支管長度，上排開路，下排短路。也可再調通帶。",
  "通帶內的 400 MHz 對應先前量到的 75 cm。開路支管在四分之一波長、短路支管在半波長，會把該頻率的接點電壓壓到零。鄰臺功率也會改變。",
  [1,9,0,0,0,1],[["low",144,185],["high",288,185],["line",197,29]],(state,u)=>{
    const [a,b,k,n=0,short=0,panel]=state;
    if(!u.final&&panel)return tuneReferences(state,u);
    if(!u.final)u.archive?.();
    const x=v=>48+48*(v-1),freq=[2,3,4,6,8];
    // Lossless shunt of matching characteristic impedance. T = 4/(4+B²)
    // with B = tan(βl) for an open end or −cot(βl) for a short. Use
    // the bounded form at resonance. n is measured in quarter centimetres.
    const ratio=z=>{
      if(z<a||z>b||z===k)return 0;
      if(!n)return 1;
      const phase=Math.PI*n*z/600,q=(short?Math.sin(phase):Math.cos(phase))**2;
      return 4*q/(1+3*q);
    };
    const target=z=>z===3||z===6,ok=z=>target(z)?ratio(z)>=.30:ratio(z)<=.10;
    const active=freq.filter(z=>ratio(z)>1e-9);
    if(u.final||k){
      // Old recordings have an ideal discrete trap. A new line replaces
      // it, never reinterprets an archived length as a lossy reading.
      const stubs=[0,6,4,3],pos=z=>z?50+1020/z:50;
      if(!n&&!u.prior[0]?.[5])u.legacy("stub","四分之一波長陷波支管",(t,v)=>{
        const z=stubs.find(z=>Math.hypot(pos(z)-t,22-v)<=39);
        return [a,b,z??k];
      });
      const tip=n?92+3*(n-40):68;
      for(const end of [0,1]){
        const y=29+48*end,on=short===end&&n;
        R(8,y-20,462,40,bg,steel,7);
        for(const d of [-1,1]){
          L(16,y+d*7,43,y+d*7,ink,2);
          C(43,y+d*7,3,bg,ink);
          L(90,y+d*6,452,y+d*6,steel,3);
          if(on)L(90,y+d*6,tip,y+d*6,gold,3);
        }
        if(end)L(43,y-7,43,y+7,ink,2.5);
        if(on&&end)L(tip,y-6,tip,y+6,gold,4);
        for(let i=0;i<=30;i++)L(92+12*i,y-7,92+12*i,y+(i%5?-2:7),i%5?dim:ink,1);
      }
      u.drag("line","支管接頭 · 上開路／下短路",tip,short?77:29,(t,v)=>{
        if(t<56||v>106)return n?[a,b,0,n,short]:[a,b,k];
        if(t<78)return [a,b,0];
        return [a,b,0,rnd((t-92)/3+40,40,160),v>53?1:0];
      },n?(short?"短路 ":"開路 ")+f(n/4)+" cm":"OFF");
    }
    const top=u.final||k?103:34;
    R(25,top,430,163-top,bg,steel,8);
    R(x(a),top+2,x(b)-x(a),157-top,"#15363d");L(47,159,435,159);
    for(let g=1;g<=9;g++)L(x(g),top+1,x(g),159,steel,1,true);
    for(const z of [a,b])L(x(z),top+1,x(z),185,gold,2);
    L(48,185,432,185,steel,4);
    ticks(48,185,432,185,8,2);
    freq.forEach((z,j)=>{
      const h=(u.final||k)?30:[72,42,90,55,76][j],t=ratio(z);
      R(x(z)-10,159-h,20,h,steel);
      if(t)R(x(z)-10,159-h*t,20,h*t,u.final&&n&&!ok(z)?gold:mint);
      if(z===k)L(x(z)-12,159-h,x(z)+12,157,red,4);
      R(x(z)-18,131-h,36,21,bg);
      W(x(z),142-h,z*100+"",ink,15);
      if(!n&&!u.prior[0]?.[5]&&j>0&&j<4)u.legacy("notch"+j,z*100+" MHz",()=>[a,b,k===z?0:z],"tap");
    });
    W(240,218,n?"ℓ = "+f(n/4)+" cm":k?"× "+k*100+" MHz":"MHz",gold);
    W(48,218,"100",dim,14);W(432,218,"900",dim,14);
    const band=(l,h)=>n?[l,h,0,n,short]:[l,h,k];
    u.drag("low","最低頻率",x(a),185,t=>band(rnd((t-48)/48+1,1,b-1),b),a*100+" MHz");
    u.drag("high","最高頻率",x(b),185,t=>band(a,rnd((t-48)/48+1,a+1,9)),b*100+" MHz");
    const read=a*100+"–"+b*100+" MHz";
    if(!u.final||k)return [active.join()==="3,6",read+"   × "+(k?k*100:"–")+" MHz   ·   "+active.length+"/5"+(k?" · ℓ = "+f(75/k)+" cm":""),"先以光速除以波長換成頻率，再找出夾在中間的干擾。"];
    const observed=u.prior[0]?300/u.prior[0][0]:75;
    const result=freq.map(z=>z*100+" · "+f(100*ratio(z),1)+"%").join("  /  ");
    return [freq.every(ok),read+" · "+(n?(short?"短路 ":"開路 ")+f(n/4)+" cm":"OFF")+"   "+result,
      !ok(3)||!ok(6)?"確認兩個目標都在通帶裡。支管也會削弱鄰臺，試試另一種接法。":
      "剛才通帶下限的波長是 "+f(observed)+" cm。開路端到第一個電壓節點是四分之一波長，短路端到下一個節點是半波長。"];
  });

// Shared by the shuttered cover experiment and the full measurement.
const photoEnergies=Object.freeze([18,30,36,33]);
function photoStop(j){return Math.max(photoEnergies[j]-21,0);}
function photocurrent(j,v,flux=1){
  const stop=photoStop(j);
  return stop?100*flux*Math.max(0,1-v/stop):0;
}
// Both views draw the same five sample trajectories. Keep their
// energies in tenths until the division so a just-stopped track never
// becomes a collected electron through rounding.
function photoSample(j,k){return photoStop(j)*(5-k)/5;}
Object.assign(kit.studio,{photocurrent,photoEnergies,photoStop,photoSample});

// Two neighbouring contacts sample only the voltages the lever visited.
// The illumination on D is specified before a trial, never its current.
kit.studio.contactPair=function(s){
  const [,,,,b,c,mb,mc,d,checked]=s;
  const rows=[b,c,d].map((q,j)=>{
    const mask=j===0?mb:j===1?mc:checked?(3<<(q-1)):0;
    const current=v=>!(mask&(1<<v))?null:photocurrent(j+1,v);
    const low=current(q-1),high=current(q);
    return {q,mask,current,low,high,ok:low>0&&high===0};
  });
  return {rows,ready:rows[0].ok&&rows[1].ok};
};
function contactBench(s,u){
  const [v,mask,pick,guess,b,c,mb,mc,d,checked]=s;
  const {rows,ready}=kit.studio.contactPair(s),pass=ready&&rows[2].ok;
  const old=s.slice(0,4),volts=i=>(i/10).toFixed(1),amps=v=>v===null?"—":f(v,1);
  u.legacy("bias","反向電壓",x=>[rnd((x-48)/18,0,18),mask,-1,guess]);
  u.legacy("guess","估計逸出功",x=>[v,mask,pick,rnd((x+78)/16,13,31)]);
  if(!(mask&(1<<v)))u.legacy("scan","同步掃描",()=>[v,mask|(1<<v),-1,guess],"btn");
  const reading=[];
  for(let j=0;j<2;j++){
    const {q,low,high,current,ok}=rows[j],h=39+70*j,y=h+16,x=a=>107+13*a;
    const name=j?"C 3.6 eV":"B 3.0 eV",col=j?violet:blue;
    R(9,h-30,461,66,bg,ok?mint:steel,5);
    W(56,h-12,name,col,15);
    W(56,h+13,volts(q-1)+"–"+volts(q),ink,15);
    L(104,y,347,y,steel,1.7);
    for(let i=0;i<=18;i++){
      const p=x(i),a=current(i);
      L(p,y,p,y+(i%3?4:8),dim,1);
      if(a==null)continue;
      const v=y-.36*a;
      if(a)L(p,y,p,v,col,2);
      C(p,v,4,a?col:bg,a?bg:mint,1.6);
    }
    for(const i of [q-1,q])L(x(i),h-17,x(i),y+6,gold,1.4,true);
    L(x(q-1),h-18,x(q),h-18,gold,5);
    W(405,h-14,amps(low)+" nA",ink,15);W(405,h+12,amps(high)+" nA",high===0?mint:ink,15);
    u.drag(j?"pairC":"pairB",j?"C 雙接點":"B 雙接點",x(q-.5),h-18,p=>{
      const k=rnd((p-107)/13+.5,1,18);
      if(k===q)return s;
      return [...old,j?b:k,j?k:c,mb,mc,d,0];
    });
    reading.push(name+" · "+volts(q-1)+" / "+volts(q)+" V · "+amps(low)+" / "+amps(high)+" nA");
  }
  const at=i=>237+10*(i-1),left=91,right=154;
  R(13,150,187,81,steel,dim,6);
  for(const [i,x] of [left,right].entries()){
    W(x,165,i?"後格":"前格",ink,15);
    C(x,203,11,bg,rows.slice(0,2).every(p=>(i?p.high:p.low)!=null)?mint:gold,3);
  }
  L(36,203,180,203,dim,3);
  C(36,203,13,gold,bg);
  u.trace("rock","拉過兩段接桿",36,203,points=>{
    const tap=i=>(u.trail(points,left,203,19)?1<<(i-1):0)|(u.trail(points,right,203,19)?1<<i:0);
    return [...old,b,c,mb|tap(b),mc|tap(c),d,checked];
  });
  R(210,150,260,81,bg,ready?mint:steel,7);
  W(260,167,"D 3.3 eV",gold,15);
  const {low,high}=rows[2];
  W(382,167,volts(d-1)+" / "+volts(d)+" V",ink,16);
  L(at(1),195,at(18),195,steel,4);
  for(let a=1;a<=18;a++)L(at(a),190,at(a),200,dim,1.5);
  C(at(d),195,7,gold,ink);
  u.drag("forecast","預測 D 截止",at(d),195,x=>{
    const k=rnd(1+(x-237)/10,1,18);
    return [...s.slice(0,8),k,d===k?checked:0];
  });
  R(424,184,34,36,ready?mint:steel,dim,4);W(441,202,"D",bg,17);
  if(ready)u.tap("flash","驗證 D",441,202,()=>[...s.slice(0,9),1]);
  const value=checked?amps(low)+" / "+amps(high)+" nA":"待測";
  W(324,217,value,pass?mint:ink,15);reading.push("D 3.3 eV · "+volts(d)+" V · "+value);
  return [pass,reading.join(" · "),!ready?
    rows.slice(0,2).some(p=>p.low===null||p.high===null)?
    "兩個接點相差 0.1 V。把接桿從左邊拉到底，第一段量前格，第二段量後格。實心點有電流，空心圈是零。":
    "若兩格都有電流，向右移。兩格都是零就向左移。每支管都要一格有電流，下一格剛好歸零。":
    !checked?"B、C 的光子能量相差多少？再看兩個截止電壓的差，預測 D 的第一個零點。":
    low===0?"D 的前一格已經是零。往較低電壓找，直到前一格仍有電子通過。":
    !pass?"D 的後一格還有電流。用 B 或 C 的光子能量扣掉它的截止能量，再推算 D。":
    "兩個預測讀數都與 D 的實測一致。若只增加光子數，第一個零點會改變嗎？"];
}
lab("photoelectric","三束光的雙重截止",
  "把 B、C 兩對接點各夾在最後有電流與第一個零點。拉過兩段接桿，左右兩格都要實測。預測同種金屬換成 3.3 eV 的 D 光時，哪一格剛好截止，再按 D 驗證。每格 0.1 V，逸出功為 0.1 eV 的整數倍。",
  "截止時，光子能量減掉電場最多能攔住的電子動能就是逸出功。B 與 C 各得到 2.1 eV。D 的光子能量在兩者之間，1.1 V 時仍有電流，1.2 V 剛好歸零。",
  [18,1<<18,-1,28],[["pairB",218,21],["pairC",296,91],["rock",171,203],["forecast",347,195],["flash"]],(s,u)=>{
    if(s.length>4)return contactBench(s,u);
    if(u.final)u.archive?.(null,null,null);
    const [v,mask,pick,guess]=s;
    // All energies and retarding voltages are stored in tenths. Normal kinetic
    // energies are uniformly distributed on (0, Kmax) in this ideal tube.
    const seen=!!(mask&(1<<v)),pairs=[],readings=[],measured=[];
    for(let j=0;j<3;j++){
      const energy=photoEnergies[j],stop=photoStop(j),y=37+j*57,c=[red,blue,violet][j];
      const name="ABC"[j],i=photocurrent(j,v);
      let lo=-1,hi=99;
      for(let q=0;q<=18;q++)if(mask&(1<<q)){
        if(q<stop)lo=q;else hi=Math.min(hi,q);
      }
      const ready=lo>=0&&hi-lo===1;
      if(j)pairs.push(ready);
      if(u.final&&!j)continue;
      const pair=(lo<0?"?":f(lo/10))+" / "+(hi>18?"?":f(hi/10));
      if(u.final){
        // Each scan is an observed point, never an interpolated response.
        // The two gold cursors use the learner's proposed work function;
        // neither unmeasured currents nor the actual cutoffs are exposed.
        const X=q=>48+18*q,Y=amps=>y+17-35*amps/100;
        R(39,y-24,342,48,bg,steel,6);
        for(let q=0;q<=18;q+=3)L(X(q),y-19,X(q),y+18,steel,1);
        W(18,y-14,"100",dim,14);W(18,y+14,"0",dim,14);
        L(X(0),Y(0),X(18),Y(0),dim,1.5);
        if(lo>=0&&hi<=18)R(X(lo),y-19,X(hi)-X(lo),37,ready?"#53dfb336":"#536a853e","none",0);
        const pred=Math.max(0,energy-guess);
        if(pred<=18){
          L(X(pred),y-20,X(pred),y+19,gold,2.5);
          P([[X(pred)-5,y-19],[X(pred)+5,y-19],[X(pred),y-12]],gold,1,gold,true);
        }else A(351,y-7,375,y-7,gold,2.5);
        L(X(v),y-19,X(v),y+18,dim,1,true);
        for(let q=0;q<=18;q++)if(mask&(1<<q)){
          const amps=photocurrent(j,q),x=X(q),h=Y(amps);
          if(amps)L(x,h,x,Y(0),c,1.4);
          if(q===v)C(x,h,6.6,bg,ink,1.5);
          C(x,h,4,amps?c:bg,amps?bg:mint,amps?1:2);
        }
        W(429,y-19,name+" "+(energy/10).toFixed(1)+" eV",c,15);
        W(429,y,seen?f(i,1)+" nA":"—",seen?ink:dim,15);
        W(429,y+19,pair+" V",ready?mint:c,14);
        readings.push(name+" "+(energy/10).toFixed(1)+" eV  "+(seen?f(i,1)+" nA":"—")+" ["+pair+" V]");
        continue;
      }
      W(46,y,name+"  "+(energy/10).toFixed(1)+" eV",c,15);
      R(100,y-22,145,44,bg,dim,12);R(119,y-15,6,30,c);R(220,y-15,6,30,gold);
      for(const a of [122,223]){
        L(a,y+15,a,y+23,dim,2);
        C(a,y+23,2.5,a===122?c:gold);
      }
      R(253,y-20,94,40,bg,steel,7);
      R(261,y+10,78,4,steel);
      if(seen&&i)R(261,y+10,78*i/100,4,mint);
      if(u.phase&&j){
        L(365,y+15,451,y+15,steel,3);
        for(const [q,d] of [[lo,blue],[hi,gold]])if(q>=0&&q<=18){
          const a=365+86*q/18;
          L(a,y+10,a,y+20,ready?mint:d,2);
        }
      }
      wave(88,119,y,4,j+2,u.t*tau,c);
      if(!u.phase){
        R(132,y-18,80,36,steel);W(172,y,pick===j?(j?"×":"✓"):"?",pick===j?(j?red:mint):dim);
        u.tap("dark"+j,["推測 A 未逸出","推測 B 未逸出","推測 C 未逸出"][j],408,y,seen&&!v?()=>[v,mask,j,guess]:null);
      }else if(!seen){
        R(132,y-18,80,36,steel);
        W(172,y,"?",dim,15);
      }else if(stop){
        for(let k=0;k<5;k++){
          // Accelerated flight along the plate normal, each duration normalized.
          const t=(u.t+.21*k)%1,K=photoSample(j,k),r=v/K;
          const s=t/(1+Math.sqrt(Math.max(0,1-r)));
          const frac=r>=1?4*t*(1-t)/r:2*s-r*s*s;
          const h=y-12+k*6;
          // A contact at zero speed carries no current. A short arrow
          // makes a reflected electron readable in a stationary frame.
          if(r>=1){
            const end=129+87/r;
            L(129,h,end,h,"#a8864669",1.2);
            if(k===0||k===4)A(end,h,Math.max(129,end-12),h,gold,1.7);
          }else L(129,h,216,h,"#61dac64c",1.2);
          C(129+87*frac,h,2.6,r>=1?gold:mint);
        }
      }
      W(299,y-2,seen?f(i,1)+" nA":"—",seen?ink:dim,16);
      if(u.phase&&j)W(408,y,pair+" V",ready?mint:c,14);
      if(seen)measured[j]=i;
      readings.push(name+" "+(energy/10).toFixed(1)+" eV  "+(seen?f(i,1)+" nA":"—")+(u.phase&&j?" ["+pair+" V]":""));
    }
    if(u.final){
      W(59,37,"φ ≈ "+f(guess/10)+" eV",gold,16);
      L(130,37,418,37,steel,5);
      for(let j=13;j<=31;j++)L(16*j-78,30,16*j-78,44,dim);
      u.drag("guess","估計逸出功",16*guess-78,37,x=>[v,mask,pick,rnd((x+78)/16,13,31)]);
    }
    R(36,185,349,43,bg,steel,9);
    W(20,207,"0",dim,14);
    L(48,207,372,207,steel,4);
    for(let j=0;j<=18;j++)L(48+18*j,196,48+18*j,218,mask&(1<<j)?mint:dim,mask&(1<<j)?4:1);
    W(428,207,(v/10).toFixed(1)+" V",gold);
    u.drag("bias","反向電壓",48+18*v,207,x=>[rnd((x-48)/18,0,18),mask,-1,guess]);
    u.btn("scan",seen?"已掃描":"同步掃描",seen?null:()=>[v,mask|(1<<v),-1,guess]);
    // The label records a hypothesis. Feedback uses the measured current
    // at this bias, without naming a different channel as the solution.
    const feedback=!u.phase&&seen&&v===0&&pick>=0?(measured[pick]>0?
      (pick===1?"你選 B，但 B 表仍有":"你選 C，但 C 表仍有")+" "+f(measured[pick],1)+" nA"+"，已有電子抵達。":
      "零偏壓下 A 表仍為零。")+" ":"";
    const reading=feedback+(v/10).toFixed(1)+" V · "+readings.join(" · ")+(u.final?" · φ ≈ "+f(guess/10)+" eV":"");
    return [pairs.every(Boolean)&&guess===21,reading,pairs.every(Boolean)?
      "把每束光的光子能量減去電子剛好被擋住時需要的能量。兩者應該一致。":
      "實心點表示有電流，空心圈表示零電流。掃描兩點間的空格，讓最後有電流和最先歸零的電壓只差 0.1 V。"];
  });

// The two samples start with the same net count in each equal exposure.
// The following day's reading is a held-out point, not another fit slider.
kit.studio.mixture=function([,,,,slot,blank,n,h,first,period]){
  const curve=(t,k,p)=>(256-k)*2**(-t/4)+k*2**(-t/p);
  const sample=t=>24-blank+(slot===0?0:slot===1?curve(t,0,4):curve(t,112,8));
  const predict=t=>curve(t,n,h);
  const residual=t=>predict(t)-sample(t);
  const times=[4,8,12,16],loss=Math.max(...times.map(t=>Math.abs(residual(t))));
  const active=slot===2&&blank===24,ready=active&&loss<=1;
  return {sample,predict,residual,times,loss,active,ready,initial:first?curve(24,first,period):null,
    pass:!!first&&ready&&Math.abs(residual(24))<=1};
};
function isotopes(s,u){
  const [m,b,j,k,slot,blank,n,h,first,period]=s;
  const {sample,predict,residual,times,loss,active,ready,initial,pass}=kit.studio.mixture(s);
  const X=t=>181+11*t,Y=v=>158-.47*v;
  const polar=(a,r)=>[75+r*Math.sin(a),94-r*Math.cos(a)];
  const label=["空槽","A","A+B"][slot];
  W(72,13,label,ink,15);
  C(75,94,60,steel,dim,2);
  for(let a=0;a<3;a++){
    const [p,q]=polar((slot-a)*tau/3,33);
    C(p,q,19,bg,a===slot?mint:dim,2);
    W(p,q,["∅","A","A+B"][a],a===slot?mint:ink,a===2?13:16);
  }
  C(75,94,6,ink);
  const tip=polar((slot-1)*tau/3,54);
  A(75,24,75,44,mint,2.5);C(...tip,8,gold,bg);
  u.drag("carousel","轉動樣品盤",...tip,(x,y)=>{
    if(Math.hypot(x-75,y-94)<20)return s;
    const t=rnd(1+3*Math.atan2(x-75,94-y)/tau,0,2);
    return [m,b,j,k,t,t===0?24:blank,n,h,first,period];
  });
  W(76,170,"空槽"+" "+(blank||"—"),blank?mint:ink,14);
  if(active){
    W(78,193,"A  "+(256-n)+" · 4 h",dim,14);
    W(78,216,"B  "+n+" · "+h+" h",gold,14);
  }
  R(166,10,302,163,bg,steel,5);
  for(let t=0;t<=24;t+=4)L(X(t),19,X(t),158,steel,1);
  for(let v=0;v<=256;v+=64){
    L(181,Y(v),449,Y(v),steel,1,true);
    W(157,Y(v),v,dim,13);
  }
  if(blank)P(path(72,t=>[X(24*t),Y(256*2**(-6*t))]),dim,1.8);
  const signal=slot===2?[0,...times,...(first?[24]:[])]:[0,4,8,12,16,20,24];
  if(active)P(path(72,t=>[X(24*t),Y(predict(24*t))]),gold,2.7);
  for(const t of signal)C(X(t),Y(sample(t)),4.4,ink,bg,1.4);
  if(active){
    L(181,Y(n),X(h),Y(n),blue,2,true);
    L(X(h),158,X(h),Y(n),blue,2,true);
    R(X(h)-5,Y(n)-5,10,10,gold,ink,2);
    u.drag("compose","拖曳混合模型方角",X(h),Y(n),(x,y)=>[m,b,j,k,slot,blank,
      16*rnd((158-y)/(.47*16),1,15),rnd((x-181)/11,5,16),first,period]);
  }
  for(const [i,t] of [...times,24].entries()){
    const x=190+58*i,hidden=t===24&&!first;
    const col=!active||hidden?dim:Math.abs(residual(t))<=1?mint:gold;
    R(x-26,182,53,49,steel,col,4);
    W(x,195,t+" h",ink,14);
    W(x,216,hidden?ready?"":"?":active?(residual(t)>0?"+":"")+f(residual(t),Math.abs(residual(t))<1?3:2):f(sample(t),1),col,13);
    if(hidden&&ready)u.tap("unseal","揭開隔天的封條",x,217,()=>[m,b,j,k,slot,blank,n,h,n,h]);
  }
  const outcome=active?"A "+(256-n)+" · B "+n+" / "+h+" h · "+"當日最大誤差"+" "+f(loss,3)+" · 24 h "+"預測"+" "+
    f(predict(24))+(first?" · "+f(initial)+" → "+f(sample(24)):""):
    label+" · N₀ = "+sample(0)+" · "+(blank?"已扣背景"+" "+blank:"—");
  u.legacy("slide","推拉樣品遮板",(x,y)=>[Math.abs(y-108)<=42?x<37?0:x>49?1:m:m,b,j,k]);
  u.legacy("cover","開合遮板",()=>[1-m,b,j,k],"tap");
  u.legacy("first","第一時間尺",x=>[m,b,rnd((x-78)/20,0,k-2),k]);
  u.legacy("second","第二時間尺",x=>[m,b,j,rnd((x-78)/20,j+2,16)]);
  return [pass,outcome,!blank?"先把空槽轉到固定探頭下。這時沒有任何樣品，剩下的計數來自環境。":
    !active?"背景已記錄。轉到 A+B 槽，和剛才的 A 曲線比較。灰線和白點在起點重合，後來為何分開？":
    !ready?"白點是混合樣品，金線是你的模型。B 佔得越多或半衰期越長，後段會越高。每欄顯示模型與實測的差。":
    !first?"先記下 24 小時的預測，再揭開封條。前四次符合不保證第五次也符合。":
    !pass?"隔天的計數低於預測。試著縮短 B 的半衰期，同時提高 B 的初始比例，讓早期讀數仍然符合。":
    "兩種成分在早期都還有貢獻。隔天的讀數對哪一種的半衰期比較敏感？"];
}
lab("halflife","混合樣品的隔日預測",
  "轉盤送空槽到探頭下量背景，再換混合樣品。A 的半衰期沿用剛才結果。拖十字的方角，向右加長 B 的半衰期，向上增加 B 的初始淨計數。每個時刻誤差都不超過 1，再用隔天的封條驗證。",
  "兩份樣品的初始淨計數相同，混合樣品中 A 和 B 各自按半衰期減少，再把兩者相加。前四筆資料容許兩種解釋，隔天的讀數能區分它們。這裡比較固定時間內的期望計數，不含隨機起伏。",
  [0,0,2,13],[["carousel",28,121],["carousel",122,121],["compose",280,113],["unseal"],["compose",269,105]],(s,u)=>{
    if(s.length>4)return isotopes(s,u);
    if(u.final)u.archive?.(null,null,null);
    const [m,b,j,k]=s;
    const x=t=>78+20*t,c=t=>24+(m?0:256*2**(-t/4))-b;
    const drop="Δ₁ = "+f(c(0)-c(j),1)+"   Δ₂ = "+f(c(j)-c(k),1);
    cart(78,26,410,158);
    if(b)P(path(72,t=>[x(16*t),158-(c(16*t)+b)*.45]),dim,1.6);
    P(path(72,t=>[x(16*t),158-c(16*t)*.45]),mint,3);
    ticks(78,158,398,158,16,4);
    for(const z of [64,128,192,256]){
      const y=158-.45*z;
      L(72,y,78,y,dim,2);
      W(435,y,z,dim,13);
      L(79,y,410,y,steel,1,true);
    }
    R(71,177,334,16,bg,steel);
    L(78,185,398,185,dim,1.5);
    W(127,14,"N₀ = "+c(0)+"   B = "+b,ink,15);
    W(338,14,drop,ink,15);
    for(const [l,r,col] of [[0,j,gold],[j,k,blue]]){
      const y=158-.45*c(l),p=158-.45*c(r);
      L(x(l),y,x(r),y,col,1.8,true);
      if(p>y)L(x(r),y,x(r),p,col,2.6);
    }
    for(const [t,h] of [[j,gold],[k,blue]]){
      L(x(t),158-c(t)*.45,x(t),185,h,2,true);C(x(t),158-c(t)*.45,5,h);W(x(t),215,t+" h",h);
    }
    // Slide a shield between the source and the detector. A second
    // channel shows the raw trace while the stored background is removed.
    R(38,44,29,117,bg,dim,9);
    R(32,42,41,21,steel,dim);
    R(33,149,39,15,steel,dim);
    for(let p=0;p<4;p++){
      const h=147-84*((u.t+p/4)%1);
      if(!m||h>110)C(45+p*5,h,2.7,mint);
    }
    L(14,108,68,108,dim,3);
    R(m?32:2,102,m?40:21,12,m?steel:gold);
    u.drag("slide","推拉樣品遮板",m?67:19,108,(a,h)=>[Math.abs(h-108)<=42?a<37?0:a>49?1:m:m,b,j,k]);
    u.legacy("cover","開合遮板",()=>[1-m,b,j,k],"tap");
    const store=m?()=>[m,24,j,k]:null;
    if(b){
      u.legacy("base","記錄背景",store,"btn");
      u.btn("raw","還原總計數",()=>[m,0,j,k]);
    }else u.btn("base","記錄背景",store);
    u.drag("first","第一時間尺",x(j),185,a=>[m,b,rnd((a-78)/20,0,k-2),k]);
    u.drag("second","第二時間尺",x(k),185,a=>[m,b,j,rnd((a-78)/20,j+2,16)]);
    return [!m&&b>0&&c(j)*2===c(0)&&c(k)*8===c(0),"B = "+b+"   N₀ = "+c(0)+"   N₁ = "+f(c(j),1)+"   N₂ = "+f(c(k),1)+"   ·   "+drop,b?"灰線保留總計數。比較起點到第一尺、第一尺到第二尺各經過幾次減半。":"遮板關上時只剩背景，先存下這個值。"];
  });

lab("millikan","讀出油滴漏拍的一次變化",
  "同一油滴在 C 之後又捕獲一個電子。從下方任選一張底片的電壓，星號是剛才補拍的估值。拉動板距微調桿再開快門，讓電力與有效重量相差不超過 2%。",
  "懸浮時 neV/d = W。固定板距的照片中，1/V 的每一格代表一個電子。A、B、C 各有 4、5、7 個多餘電子。漏拍的是 6 個電子、約 133.3 V 的狀態。下一張有 8 個，讓 nV/d 保持不變即可懸浮。若沿用 B 的 160 V，板距就要從 4 mm 加大到 6.4 mm。",
  [15,1,114,0,0,0],[["film",295,203],["spacing",256,72],["expose"]],([g,n,v,test,tag,lost,d=0,frame=-1],u)=>{
    // W/e = 200 V/mm. The interchangeable supply stores the actual
    // voltage of the student's restored exposure, not the ideal solution.
    const target=(d||60)*20,delta=g/20,net=((n+4)*v-target)/target;
    const hit=Math.abs((n+4)*v-target)<=.02*target+1e-10;
    const voltage=a=>f(a,1)+" V",gap="Δ(1/V) "+f(delta)+" kV⁻¹";
    const history=[200,160,800/7],electrons=j=>n+j+(tag>0&&j>=tag?1:0);
    if(!u.final){
      history.forEach((V,j)=>{
        const x=79+j*161;
        R(x-57,11,114,88,bg,steel,7);
        for(const [h,c,t] of [[24,red,"+"],[65,blue,"−"]]){
          R(x-33,h-3,66,6,c);W(x+44,h,t,c,14);
        }
        L(x-33,44,x+33,44,dim,1,true);
        C(x,44,8,gold);W(x,43,"−",bg,14);
        W(x-43,44,"ABC"[j],ink);
        W(x,84,voltage(V),ink);
        if(j<2&&!u.phase){
          A(x+63,62,x+97,62,violet,2);
          W(x+80,35,"? e⁻",violet,14);
        }
        if(!u.phase)W(x,117,f(1000/V)+" kV⁻¹",mint);
        else{
          W(x,117,voltage(200*n/electrons(j)),violet);
          W(x,145,"n = "+electrons(j),gold);
        }
      });
      if(!u.phase){
        // An adjustable four-tooth comb. The unoccupied tooth identifies
        // a missing single-electron state, not a missing equal voltage step.
        const x=r=>35+(r-4)*68;
        L(35,186,443,186,steel,6);ticks(35,186,443,186,24,4);
        for(let i=4;i<=10;i++)W(x(i),210,i,dim);
        for(const V of history)C(x(1000/V),186,5,mint,bg);
        L(x(5),148,x(5+3*delta),148,gold,4);
        for(let j=0;j<4;j++){
          const p=x(5+j*delta);
          L(p,148,p,174,gold,3);C(p,148,5,gold,bg);
        }
        W(54,154,"1/V",mint);
        u.drag("gap","電壓倒數等距尺",x(5+delta),148,a=>[rnd((a-103)/3.4,10,32),n,v,0,tag,lost],f(delta)+" kV⁻¹");
        return [false,gap+" · A/B/C  5, 6.25, 8.75 kV⁻¹ · d = 4 mm",""];
      }
      // Restore the missing exposure in both sequence and voltage.
      // Keep the measured originals untouched while n and the film move.
      const px=tag===1?159:320,py=tag?237-lost:153;
      for(const [i,x] of [159,320].entries()){
        W(x,12,"200",dim,14);
        L(x,37,x,137,steel,5);
        for(let j=0;j<=10;j++)L(x-(j%5?6:11),37+10*j,x+7,37+10*j,dim,1.6);
        if(tag===i+1)W(x,161,voltage(lost),mint,14);
        else if(i===0||tag)W(x,161,"100",dim,14);
      }
      R(px-16,py-10,32,20,blue,ink,3);
      for(const d of [-1,1])L(px+12*d,py-6,px+12*d,py+6,bg,2);
      const insert=(x,y)=>{
        const next=x<240?1:2;
        if(Math.abs(x-(next===1?159:320))>48)return [g,n,v,0,tag,lost];
        return [g,n,v,0,next,2*rnd((237-y)/2,50,100)];
      };
      u.legacy("jump","補上漏拍的電壓",insert);
      u.drag("restore","補上漏拍的電壓",px,py,(x,y)=>{
        const result=insert(x,y);
        return result[4]?[...result,60]:result;
      },tag?voltage(lost):"—");
      L(56,185,424,185,steel,5);
      for(let j=1;j<=9;j++){
        const x=56+46*(j-1);
        C(x,185,5,j===n?gold:dim,bg);
        W(x,212,j,j===n?gold:ink);
      }
      u.drag("count","第一張的多餘電子數",56+46*(n-1),185,x=>[g,rnd((x-56)/46+1,1,9),v,0,tag,lost,...(d?[d]:[])],"n = "+n);
      return [false,gap+" · nV   A "+200*n+" V · "+(tag===1?"A–B":tag===2?"B–C":"?")+"   "+(tag?(n+tag)+" × "+voltage(lost)+" = "+voltage((n+tag)*lost):"—"),""];
    }
    if(!d)u.archive?.("同一滴油又捕獲一個電子，板距從 4 mm 改為 6 mm，有效重量不變。先預設第四張的電壓，再開快門。讓電力與有效重量相差不超過 2%。",
      "懸浮時 neV/d = W。固定板距的照片中，1/V 的每一格代表一個電子。A、B、C 各有 4、5、7 個多餘電子。漏拍的是 6 個電子、約 133.3 V 的狀態。第四張有 8 個，板距也變大，必須讓 nV/d 保持不變，所以需要 150 V。",null);
    // No position, force or drift reading exists until the next exposure.
    const half=d ? .94*d : 67,aperture=Math.min(58,half-7),clear=aperture-11;
    const dy=clamp(net*225,-clear,clear);
    for(const x of [24,262])R(x-3,14,6,156,steel,dim);
    for(const [h,c,t] of [[92-half,red,"+"],[92+half,blue,"−"]]){
      R(31,h-5,223,10,c);W(12,h,t,c);
    }
    for(let j=0;j<5;j++)A(53+j*44,102-half,53+j*44,82+half,steel,1.5);
    L(33,92,252,92,dim,1.5,true);ticks(236,142,236,42,10);
    C(143,92,aperture,test?"none":bg,steel,4);
    if(test){
      C(143,92-dy,10,gold);W(143,91-dy,"−",bg);
      if(Math.abs(dy)>2)A(174,92,174,92-dy,hit?mint:red);
    }else{
      for(let i=0;i<8;i++)L(...at(143,92,aperture*.38,i*tau/8),...at(143,92,aperture-2,(i+1)*tau/8),steel,3);
      C(143,92,aperture*.33,steel,dim);
    }
    R(278,15,188,153,bg,steel,9);
    for(let j=0;j<4;j++){
      const y=35+j*37,c=j===3?gold:ink;
      W(296,y,"ABCD"[j],c);W(339,y,"n="+electrons(j),c);W(413,y,d&&j===3&&frame<0?"—":voltage(j===3?v:history[j]),c);
    }
    L(287,127,455,127,steel);
    if(d){
      const values=[...history.slice(0,2),lost,history[2]];
      W(136,181,"d = "+d/10+" mm",gold,15);
      L(256,30,256,170,steel,7);
      ticks(256,170,256,30,40,5);
      const position=t=>30+3.5*(t-40);
      u.drag("spacing","板距微調桿",256,position(d),(_,y)=>{
        const next=rnd(40+(y-30)/3.5,40,80);
        return [g,n,v,next===d?test:0,tag,lost,next,frame];
      },d/10+" mm");
      L(32,203,410,203,steel,5);
      values.forEach((value,j)=>{
        const x=65+115*j;
        socket(x,203,frame===j?gold:dim,6);
        W(x,226,"AB*C"[j]+" "+voltage(value),frame===j?gold:dim,15);
      });
      u.drag("film","取底片電壓",frame<0?32:65+115*frame,203,x=>{
        const j=rnd((x-65)/115,0,3);
        return [g,n,values[j],j===frame?test:0,tag,lost,d,j];
      },frame<0?"—":voltage(v));
    }else{
      W(145,175,"d    4 mm  →  6 mm",gold,15);
      L(40,203,440,203,steel,6);ticks(40,203,440,203,40,4);
      for(let i=60;i<=260;i+=40)W(40+2*(i-60),229,i,dim,14);
      R(40+2*(v-60)-6,194,12,18,gold,bg,2);
      u.drag("preset","預設板間電壓",40+2*(v-60),203,x=>{
        const next=rnd((x-40)/2+60,60,260);
        return [g,n,next,next===v?test:0,tag,lost];
      },voltage(v));
    }
    if(!test&&(!d||frame>=0))u.tap("expose","開快門拍照",143,92,()=>[g,n,v,1,tag,lost,...(d?[d,frame]:[])]);
    return [!!test&&hit,"A "+n+" × 200 V / 4 mm · D "+(n+4)+" × "+(d&&frame<0?"—":voltage(v))+" / "+(d||60)/10+" mm · (Fₑ − W)/W "+(test?(net>0?"+":"")+f(net*100,2)+"%":"—"),
      d&&frame<0?"先把底片選擇器移到一個電壓。A 和新照片的 nV/d 要相等。":
      !test?"電場強度是電壓除以板距。比較 A 與 D，要讓哪一個乘積保持不變？":
      hit?"油滴仍在中心線附近，改變板距後的 nV/d 與原值相差不超過 2%。":
      net>0?"油滴上移，電力超過有效重量。多捕獲一個電子時，維持懸浮所需的電場強度如何變化？":"油滴下移，電力不足。板距改變後，即使 nV 相同，電力也會變。"];
  });

lab("rutherford","把散射束送進側門",
  "紫線留下上一束，金線只預覽這次的入射段。調準直器高度和動能，再發射，分別命中上方 90°（K₀）與下方 45°（2K₀）探測器，容許差 2°。可用右側微調桿修正。",
  "同一高度時，粒子越快越不容易轉彎。同一動能時，離核越遠偏轉越小。比較兩次出射方向，先判斷要從哪一側靠近，再用偏角大小決定下一次調高或調低。",
  [45,1,0],[["energy"],["shoot"],["energy"],["offset",54,145],["shoot"]],([b,e,k,prev,energy],u)=>{
    const masked=u.final&&prev!=null,keep=masked?[prev,energy]:[],same=masked&&b===prev&&e===energy;
    const a=2*Math.atan2(20/e,Math.abs(b))*(b<0?-1:1),t=a*360/tau,ok=e===1&&Math.abs(t-90)<=2?1:e===2&&Math.abs(t+45)<=2?2:0;
    // Parametric repulsive hyperbola, including head-on reflection at b = 0.
    const y=120-b;
    const trace=(b,e,before)=>{
      const g=20/e,h=Math.hypot(g,b);
      return path(before?75:150,p=>{
        const q=Math.exp((before?5:10)*p-5);
        return [231+(b*b-g*g)*q/(2*h)-g-h/(2*q),120-b-g*b*q/h];
      }).filter(([x,y])=>x>49&&x<350&&y>16&&y<224);
    };
    const orbit=trace(b,e,masked&&!same);
    C(231,120,100,"none",steel,2);
    for(let j=0;j<36;j++)L(...at(231,120,100,j*tau/36),...at(231,120,j%3?104:109,j*tau/36),dim,1);
    R(17,31,14,178,bg,dim);
    for(let i=-15;i<=15;i++)L(30,120+5*i,i%2?34:37,120+5*i,i%2?dim:ink,1.1);
    R(25,y-8,44,16,steel,dim);
    L(69,y,107,y,gold,1,true);
    C(231,120,11,red);W(231,120,"+",bg);L(44,120,454,120,steel,1,true);
    if(masked){
      const earlier=trace(prev,energy,false);
      P(earlier,violet,2.7);
      if(earlier.length>5)A(...earlier.at(-5),...earlier.at(-1),violet,3);
    }
    P(orbit,masked&&same?violet:gold,3);C(...orbit[Math.floor(u.t*(orbit.length-1))],5,mint);
    for(const [i,r,q] of [[1,90,90],[2,-45,93]]){
      const t=-deg(r),shift=i===1?20:-10/Math.tan(Math.PI/8);
      const [x0,y0]=at(231+shift*Math.sin(t),120-shift*Math.cos(t),q,t);
      L(...at(x0,y0,13,t+Math.PI/2),...at(x0,y0,13,t-Math.PI/2),k&i?mint:gold,4);
      part(x0+55,y0,r+"°",k&i?mint:dim);
    }
    u.drag("offset","入射偏移",54,y,(x,z)=>[rnd(120-z,-79,79),e,k,...keep],"b = "+b);
    u.detents("offset",(x,z)=>[x,120-clamp(5*Math.round((120-z)/5),-79,79)]);
    // A spring-loaded fine adjustment adds 1–3 impact-parameter steps.
    // The very narrow 90° window is reachable even on a phone screen.
    R(357,19,109,159,bg,steel,7);
    W(412,36,"K = "+e+" K₀");W(412,60,"b = "+b);
    W(408,195,"Δb  5 / 1",dim,13);
    L(415,82,415,160,dim,4);
    for(let j=-3;j<=3;j++)L(400,121-13*j,430,121-13*j,j?steel:gold,2);
    W(381,82,"+",mint);W(381,160,"−",blue);
    R(401,116,28,10,gold,ink,3);
    u.drag("fine","入射高度微調",415,121,(x,z)=>{
      const n=Math.abs(x-415)<=58&&Math.abs(z-121)<=58?rnd((121-z)/13,-3,3):0;
      return [clamp(b+n,-79,79),e,k,...keep];
    },"b = "+b);
    u.btn("energy","切換動能",()=>[b,e%3+1,k,...keep]);u.btn("shoot","打入探測器",()=>[b,e,k|ok,...(masked?[b,e]:[])]);
    if(masked){
      const last=2*Math.atan2(20/energy,Math.abs(prev))*360/tau*(prev<0?-1:1);
      const error=energy===1?last-90:last+45;
      return [k===3,"K = "+e+" K₀ · b = "+b+" · "+(k===3?2:k?1:0)+"/2 · 上一束 "+energy+" K₀ · b = "+prev+" · θ "+f(last,1)+"°"+(energy<3?" · Δθ "+f(error,1)+"°":""),
        !same?"發射後才會記下出射角。微調桿每格一單位，放手會回中。":
        energy===3?"先把動能切到目標指定的倍率。保持剛才的高度，動能變小時會偏得更多嗎？":
        energy===1&&last<0||energy===2&&last>0?"散射到另一側了。把入射束移過核中心試試。":
        Math.abs(error)<=2?"這一門已命中，試試另一側。":
        "比較上一束的偏角大小。偏轉太大時要往遠離核中心的方向移動。"];
    }
    return [k===3,"K = "+e+" K₀    ·    b = "+b+"    ·    θ = "+f(t,1)+"°    ·    "+(k===3?2:k?1:0)+"/2","先決定從原子核哪側通過。右邊微調桿每格改變一單位高度，放手會回中。角度由遠處的出射方向判定。"];
  });

lab("blackbody","從一束星光還原星體大小",
  "參考星 3000 K，年視差 p₀。紫點是 X 星相隔半年的兩個極端視位置，金環是模型。移動下方測距滑座讓兩對星點重合，視差相差不超過 0.03 p₀。用峰值估溫，再調光圈比對曝光。峰值相差不超過 25 nm，通量比和 0.444 相差不超過 0.02。",
  "同一基線下，年視差和距離成反比。兩個紫點的間距是年視差的兩倍。X 星年視差只有參考星的一半，所以距離加倍。峰值約 725 nm，對應約 4000 K。總通量正比於 T⁴(R/d)²，知道距離才能從通量推回實際半徑。",
  [1,420,6000,8,0,-1],[["parallax",59,215],["heater",302,194],["iris",143,85],["expose"]],([d,lambda,T,r,test,lo=lambda,hi=lambda],u)=>{
    const color=t=>t<=3000?"#ffac69":t<=4000?"#ffd3a4":t<=5000?"#fff1ce":t<=6000?"#fff7e9":"#d5e6ff";
    if(!u.phase){
      const flux=16/(d*d),x=h=>65+68*(h-1);
      for(const [cx,t,c] of [[67,3000,gold],[189,6000,blue]]){
        C(cx,75,43,color(t),c,2);
        for(let j=0;j<16;j++)C(...at(cx,75,35*Math.sqrt((j+.5)/16),2.4*j),1+j%2,j%2?"#ffffff77":"#93493333");
        W(cx,138,t+" K",c);W(cx,16,"R₀",dim,14);
      }
      // Split-field photometer. Each half receives the same gain; the
      // lighter side changes when unequal sources reach equal irradiance.
      const gray=v=>{
        const q=Math.round(228*Math.sqrt(v/Math.max(1,flux)));
        return "rgb("+q+","+q+","+q+")";
      };
      R(253,10,207,139,bg,steel,8);
      C(316,78,46,gray(1),steel,3);
      P(path(44,p=>at(316,78,46,Math.PI*(p-.5))),gray(flux),.1,gray(flux),true);
      C(316,78,46,"none",steel,3);
      W(288,138,"F₀",gold,15);W(344,138,"F",blue,15);
      // The null pointer reads a symmetric difference, not luminosity.
      dial(408,89,(flux-1)/(flux+1),f(flux,3),blue,34);
      W(408,30,"F / F₀",ink,15);
      L(65,187,405,187,steel,7);
      ticks(65,187,405,187,20,4);
      for(let i=1;i<=6;i++){L(x(i),177,x(i),197,dim);W(x(i),216,i+" d₀",dim,14);}
      R(x(d)-14,175,28,23,steel,blue);
      L(x(d)-8,168,x(d)+11,168,ink,10);L(x(d)-10,160,x(d)-10,176,blue,5);
      const distance=t=>[rnd((t-65)/17+4,4,24)/4,lambda,T,r,0];
      if(lo===-1){
        u.drag("baseline","觀測距離滑座",x(d),187,t=>[...distance(t),-1],d+" d₀");
        u.legacy("distance","觀測距離滑座",distance);
      }else u.drag("distance","觀測距離滑座",x(d),187,distance,d+" d₀");
      u.legacy("range","觀測距離滑座",t=>[rnd((t-65)/68+1,1,6),lambda,T,r,0]);
      return [false,"d = "+d+" d₀ · L / L₀ = 16 · F / F₀ = "+f(flux,3),""];
    }
    // Planck spectra are normalised separately at their wavelength peaks.
    const intensity=(nm,peak)=>{
      const q=peak/nm;
      return q**5*Math.expm1(4.965114)/Math.expm1(4.965114*q);
    };
    const measured=2898000/4000,peak=2898000/T,lum=(r/8)**2*(T/3000)**4,flux=lum/(d*d);
    if(!u.final){
      const x=nm=>48+(nm-360)*.4,y=v=>151-103*v,mid=clamp(lambda,390,1290),p=x(mid);
      cart(48,39,432,151);
      for(let j=0;j<8;j++)R(x(380)+j*20,154,20,7,[violet,"#736eff",blue,mint,"#bbd779",gold,"#ffa16b",red][j],"none",0);
      for(const t of [360,600,840,1080,1320]){
        L(x(t),41,x(t),151,steel,1,true);W(x(t),219,t===840?"840 nm":t,dim,14);
      }
      if(d===2)u.archive?.("X 星距離 2 d₀。拖動雙狹縫，比較中央波長左右各 30 nm 的訊號。掃到右側由強轉弱，再回到接近平衡的位置。找出峰值，誤差在 25 nm 內。",null,null);
      W(111,20,d===2?"X  ·  2 d₀":"X  ·  ? d₀",blue);W(328,20,"F / F₀ = 0.444",mint);
      // Two narrow bands sample the slope without drawing an unmeasured
      // maximum. With a 60 nm separation their balance is an estimate.
      const gradient=n=>intensity(n+30,measured)-intensity(n-30,measured);
      for(const s of [-1,1]){
        const t=mid+30*s,c=s<0?blue:red;
        if(hi>lo)P(path(56,q=>{
          const w=lo+(hi-lo)*q+30*s;
          return [x(w),y(intensity(w,measured))];
        }),violet,2.4);
        L(x(t),40,x(t),179,c,1.7);
        C(x(t),y(intensity(t,measured)),5,c);
      }
      L(p-12,174,p+12,174,gold,3);
      const delta=gradient(mid);
      L(309,118,411,118,steel,5);L(360,111,360,125,ink,1.5);
      C(360+clamp(delta*250,-51,51),118,5,delta>0?red:blue);
      W(360,139,"ΔS "+f(delta,4),gold,15);
      L(48,184,432,184,steel,7);ticks(48,184,432,184,24,3);
      R(p-8,171,16,25,bg,gold);
      u.legacy("slit","移動光譜狹縫",t=>[d,360+10*rnd((t-48)/4,0,96),T,r,0]);
      u.trace("bands","雙狹縫測光",p,184,points=>{
        const values=points.map(([a])=>360+10*rnd((a-48)/4,3,93));
        const l=Math.min(clamp(lo,390,1290),...values),h=Math.max(clamp(hi,390,1290),...values);
        return [d,values.at(-1),T,r,0,l,h,+(gradient(l)>0&&gradient(h)<0)];
      });
      return [false,mid+" nm · S− "+f(intensity(mid-30,measured),4)+" · S+ "+f(intensity(mid+30,measured),4)+" · ΔS "+f(delta,4)+" · F/F₀ 0.444",""];
    }
    // The seasonal positions are at opposite extrema for a source at
    // the ecliptic pole. All angles use the same small-angle scale.
    const seasonal=u.prior[1]?.[0]===4;
    if(!seasonal)u.archive?.("參考星是 3000 K。X 星距離是它的 2 倍，接收的總通量比是 0.444。按剛才量到的峰值設定模型溫度，拉動光圈模擬半徑，再比對曝光。峰值相差不超過 25 nm，通量比相差不超過 0.02。","峰值約 725 nm 對應 4000 K。距離加倍，光度比是通量比的四倍，約 1.78。再用 L ∝ R²T⁴，得到 X 星半徑是參考星的 0.75 倍。",null);
    const aligned=!seasonal||Math.abs(1/d-.5)<=.03;
    const cx=107,cy=seasonal?85:109,step=seasonal?6:8,radius=step*r;
    C(cx,cy,seasonal?65:94,steel,dim,4);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      L(...at(cx,cy,radius,a),...at(cx,cy,seasonal?62:88,a+.48),bg,3);
    }
    C(cx,cy,radius,color(T),gold,2);
    for(const s of [-1,1])L(cx+radius*s,cy-6,cx+radius*s,cy+6,bg,2);
    W(cx,seasonal?11:221,f(r/8,3)+" R₀",gold,seasonal?15:16);
    if(seasonal){
      const xp=27+32*(d-1);
      W(cx,163,"p / p₀ = "+f(1/d,3),gold,15);
      L(27,184,187,184,steel,2);
      for(const s of [-1,1]){
        L(cx+80*s,178,cx+80*s,190,dim,2);
        C(cx+40*s,184,5,violet);
        C(cx+80*s/d,184,8,"none",aligned?mint:gold,2.5);
      }
      L(cx,176,cx,192,dim,1.5);
      L(27,215,187,215,steel,5);ticks(27,215,187,215,20,4);
      R(xp-7,205,14,20,steel,gold);
      u.drag("parallax","視差測距滑座",xp,215,x=>{
        const t=1+rnd((x-27)/8,0,20)/4;
        return [t,lambda,T,r,d===t?test:0];
      },d+" d₀");
    }
    u.drag("iris","模型星半徑光圈",cx+radius,cy,(x,y)=>{
      const n=rnd(Math.hypot(x-cx,y-cy)/step,1,10);
      return [d,lambda,T,n,r===n?test:0];
    },f(r/8,3)+" R₀");
    const X=w=>231+222*(w-360)/960,Y=h=>117-73*h;
    W(341,20,seasonal?lambda+" nm  ·  d = "+d+" d₀":"X   "+lambda+" nm   ·   "+d+" d₀",violet,16);
    cart(231,38,453,117);
    const curve=(nm,col)=>P(path(80,u=>[X(360+960*u),Y(intensity(360+960*u,nm))]),col,3);
    curve(measured,violet);L(X(lambda),39,X(lambda),117,violet,1.6,true);
    if(test){curve(peak,mint);C(X(peak),44,5,mint);}
    W(316,137,"F / F₀ = 0.444",violet,15);
    W(316,160,test?f(flux,3):"—",mint);
    R(416,133,36,33,test?mint:steel,dim,6);
    u.tap("expose","比對曝光",434,150,test?null:()=>[d,lambda,T,r,1]);
    L(239,194,449,194,steel,6);ticks(239,194,449,194,10,2);
    const tx=239+21*(T-2500)/500;
    R(tx-6,186,12,16,steel,gold);
    W(344,221,T+" K",gold);
    u.drag("heater","模型表面溫度",tx,194,x=>{
      const t=2500+500*rnd((x-239)/21,0,10);
      return [d,lambda,t,r,T===t?test:0];
    },T+" K");
    const spectral=Math.abs(peak-lambda)<=25,fit=Math.abs(flux-4/9)<=.02;
    const setting=T+" K · "+f(r/8,3)+" R₀"+(seasonal?" · d "+d+" d₀ · p/p₀ "+f(1/d,3):"");
    return [test&&aligned&&spectral&&fit,setting+(test?" · "+f(peak,1)+" nm · F/F₀ "+f(flux,3)+(spectral&&fit?" · L/L₀ "+f(lum,3):""):" · X "+lambda+" nm · F/F₀ 0.444"),
      !aligned?spectral&&test&&fit?"光譜和通量都吻合，兩對星點卻沒對齊。同時改變半徑和距離，可能得到相同的通量嗎？":"兩個極端視位置的間距等於年視差的兩倍。距離較近的星在天空中移動得多還是少？":
      !test?"用峰值波長乘以溫度約為 2.898 × 10⁶ nm·K 的關係估溫。距離不同時，先把通量比換成光度比。":
      !spectral?peak>lambda?"綠色模型峰值偏向長波端。想想參考星與校正星中，哪一顆的峰值波長較短。":"綠色模型峰值波長太短。改變光圈能移動峰值嗎？":
      flux>4/9?"光譜已吻合，模型卻太亮。比較兩星距離，再調整發光面積。":"峰值已吻合，模型卻偏暗。通量和發光半徑的平方成正比。"];
  });

lab("radiation-shielding","讓背景在差動表上歸零",
  "鎖住校準好的 A。移動 B 的接縫和厚度，點下方四個換向鍵，決定每對光路誰減誰。把四對的差相加，藍光至少 +22，金光落在 −1 到 +1。",
  "兩個顏色各有 256 個入射期望計數。每條光路的透射率相乘，接縫讓光直通。換向只改變相減的順序。金光的差幾乎抵銷時，兩側仍可能各自收到很強的金光。",
  [0,0,3],[["balanceSeam",217,114],["invert4"],["wedgeB",380,191],["invert2"]],([a,b,g,profile,mask=0],u)=>{
    let h=256*2**(-a-2*b),v=256*2**(-2*a-b);
    const source=[[8,12,16,32,48,64,48,28],[36,64,56,40,24,16,12,8]];
    // The old uniform and profiled receivers integrated all eight lanes.
    // Only their retired controls can select those receivers in a replay.
    const old=u.final&&(profile===0||profile===1);
    const bridge=u.final&&!old,known=!!profile||g===3;
    const state=(x,y)=>profile===2?[x,y,g,2,mask]:old?[x,y,g,profile]:[x,y,g];
    const pair=Array.from({length:4},()=>[0,0]);
    const sign=i=>(mask>>i)&1?1:-1;
    const polarity=i=>sign(i)>0?(2*i+1)+"−"+(2*i+2):(2*i+2)+"−"+(2*i+1);
    const signed=n=>(n>0?"+":"")+f(n,2);
    let seamReading="";
    if(u.final){
      const Y=j=>29+17*j;
      const move=(_,y)=>[a,b,rnd((y-29)/17,0,7),1];
      if(profile!==2){
        if(!profile)u.legacy("seam","滑動 B 的接縫",(x,y)=>[a,b,rnd((y-30)/8,0,7),0]);
        if(bridge){
          u.legacy("windowB","B 接縫對準光路",move);
          u.legacy("wedgeA","A ↔",t=>[rnd((t-40)/20,0,8)/2,b,g,0]);
        }
      }
      if(old){
        u.archive?.();
        u.drag("windowB","B 接縫對準光路",217,Y(g),move);
      }else{
        u.drag("balanceSeam","B 接縫對準光路",217,Y(g),
          (_,y)=>[a,b,rnd((y-29)/17,0,7),2,mask],"B"+(g+1)+"  "+source[0][g]+" / "+source[1][g]);
      }
      const count=[0,0],slot=[0,0];
      W(113,12,bridge?"A = 1   ½   ¼":"A   ½   ¼",blue,14);W(293,12,"B   ¼   ½",gold,14);
      R(8,21,35,135,steel,dim,4);R(352,21,bridge?24:15,135,steel,dim,4);
      for(let j=0;j<8;j++){
        const y=Y(j);
        if(j===g)R(47,y-8,300,16,"none",j===3?red:ink,3);
        if(bridge){
          W(364,y,((j%2?-1:1)*sign(j>>1)>0?"+":"−")+(j+1),ink,13);
          if(j%2&&j<7)L(351,y+8.5,376,y+8.5,dim,1.5);
        }
        for(const [x,r,s] of [[113,a,3],[293,b,g]]){
          if(j!==s&&r)R(x-8*r,y-7,16*r,14,steel,"none",1);
          if(j===s)for(const t of [-7,7])L(x-8*r-4,y+t,x+8*r+4,y+t,ink,2);
        }
        for(const n of [0,1]){
          const z=y+(n?3.2:-3.2),c=n?gold:blue,start=known?source[n][j]:32;
          const mid=start*2**(j===3?0:-(n?2*a:a)),end=mid*2**(j===g?0:-(n?b:2*b));
          const width=v=>Math.max(.38,5*Math.sqrt(v/64));
          L(13,z,13+25*start/64,z,c,3);L(43,z,113,z,c,width(start));
          L(113,z,293,z,c,width(mid));L(293,z,352,z,c,width(end));
          count[n]+=end;if(j===g)slot[n]=end;
          pair[j>>1][n]+=(j%2?-1:1)*sign(j>>1)*end;
        }
      }
      [h,v]=count;
      L(217,29,217,148,dim,1);L(217,Y(g),277-8*b,Y(g),ink,1.5);
      if(bridge){
        const [x,y]=[0,1].map(n=>pair.reduce((s,r)=>s+r[n],0));
        W(427,17,"Δ",ink,16);
        for(const [n,d,col] of [[0,x,blue],[1,y,gold]]){
          W(427,40+n*25,signed(d),col,17);
          const z=108+24*n,scale=n?2:40,dx=39*clamp(d/scale,-1,1);
          L(389,z,465,z,steel,6);
          L(427,z,427+dx,z,col,5);
          for(const t of n?[-1,1]:[22])L(427+39*t/scale,z-7,427+39*t/scale,z+7,ink,1.6);
          L(427,z-8,427,z+8,dim,1.4);
        }
        W(390,84,"−",dim,14);W(427,84,"0",dim,13);W(464,84,"+",dim,14);
        for(let i=0;i<4;i++){
          const X=34+i*62;
          R(X-28,160,56,75,bg,steel,8);
          W(X,173,polarity(i),ink,15);
          for(const n of [0,1])W(X,207+n*18,signed(pair[i][n]),n?gold:blue,13);
          u.tap("invert"+(i+1),"切換相減方向"+" "+polarity(i),X,190,()=>[a,b,g,2,mask^(1<<i)]);
        }
        seamReading="B "+f(b,1)+" · A4 / B"+(g+1)+" · Σ "+f(h,1)+" / "+f(v,1)+" · Δ "+signed(x)+" / "+signed(y)
          +" · "+pair.map(([p,q],i)=>polarity(i)+"  "+signed(p)+" / "+signed(q)).join("   ");
        // All transmissions are model expectations. Test the unrounded
        // difference, with tolerance only for floating point addition.
        const ok=x>=22-1e-9&&Math.abs(y)<=1+1e-9;
        const hint=g===3?"先把兩道接縫錯開。看左端色條，哪一路藍光強，金光又弱？":
          x<0?"找出藍光差值最大的一對。換向後，原本為負的貢獻會變成正值。":
          x<22?"接縫所在那一路不受 B 厚度影響。調 B，觀察哪些數字跟著改變。":
          "看四個鍵下的金光數字。翻轉一對會讓它從加變減，總差會改變這個數字的兩倍。";
        thickness(280,b,"B",gold);
        return [ok,seamReading,hint];
      }
      W(421,22,"Σ",ink);
      for(const n of [0,1])W(421,45+n*24,f(count[n],1),n?gold:blue,18);
      L(378,84,464,84,steel,2);W(421,100,"B · "+(g+1),ink,15);
      for(const n of [0,1])W(421,121+n*20,f(slot[n],1),n?gold:blue,15);
      seamReading=" · A4 / B"+(g+1)+(known?" · B"+(g+1)+"  "+source[0][g]+" / "+source[1][g]+" → "+f(slot[0],1)+" / "+f(slot[1],1):"");
    }else{
      for(const [y,c,n,u0] of [[59,blue,h,256*2**(-a)],[118,gold,v,256*2**(-2*a)]]){
        R(8,y-13,28,26,steel,c,6);L(15,y-10,15,y+10,c,3);
        R(358,y-15,15,30,bg,c);
        L(26,y,114,y,c,12);L(114,y,299,y,c,1+11*u0/256);L(299,y,373,y,c,1+11*n/256);
        part(412,y,f(n,1),c);
      }
      for(const [x,q,l,col] of [[114,a,"A",blue],[299,b,"B",gold]]){
        W(x,22,l+(l==="A"?"   ½   ¼":"   ¼   ½"),col);
        if(q)R(x-8*q,37,16*q,105,bg,col);
        if(q)for(let j=.25;j<q;j+=.5){
          const a=x-8*q+16*j;
          L(a,41,a,76,steel,1);L(a,101,a,137,steel,1);
        }
        W(x,89,f(q),col,14);
      }
    }
    function thickness(x,q,l,col){
      P([[x,190],[x+160,156],[x+160,190],[x,190]],col,2);
      L(x+40*q,190,x+40*q,190-8.5*q,col,4);
      for(let j=0;j<=8;j++)L(x+j*20,187,x+j*20,193,dim);
      W(x+80,220,l+"  "+f(q),col);
      u.drag("wedge"+l,l+" ↔",x+40*q,191,t=>{
        const k=rnd((t-x)/20,0,8)/2;return l==="A"?state(k,b):state(a,k);
      },l+" "+f(q));
    }
    thickness(40,a,"A",blue);
    thickness(280,b,"B",gold);
    return [h>=27&&v<=28,"A "+a+"    B "+b+(u.final?" · Σ ":"   ·   ")+f(h)+" / "+f(v)+(u.final?"   ·   "+(g===3?"接縫重疊":"接縫錯開")+seamReading:""),
      g===3?"觀察最亮的直線。即使加厚兩片，這條光路還穿過多少材料？":
      h<27?"看上方兩組分數，哪種材料會讓藍束比金束損失更多？":
      "左端色條是各路入射量，右下是 B 接縫那一路的輸出。哪一條讓金光漏得少，藍光卻保留得多？"];
  });

lab("cathode-ray-em","先選速度，再量比荷",
  "調電場使束流不偏，關電場後把尺端拉到 1 mT 的圓弧上。再把磁場切到 1.25 mT，移動電子槍讓新圓弧和紫線同心，量第二次半徑。圓心和尺端各容許 0.2 cm 以內的偏差。",
  "直進時用交叉場的 E/B 選出速度。改變彎轉磁場時，電子速率不變。圓心對齊後，兩次的 Br 應相同，比荷大小都是 v/(Br)。",
  [5,0,3,0],[["plates",210,204],["quench"],["ruler",200,120],["field"],["gun",26,62],["ruler",186,120]],([j,m,r,h,strong,lift=0,saved=0],u)=>{
    const paired=u.final&&m&&strong!=null;
    if(u.final&&m&&!paired)u.archive?.("電子束通過 1 mT 交叉場。調電場使束流不偏，再關電場，以尺量轉彎半徑。尺端與軌跡的距離小於 0.2 cm 才採用比荷讀數。","直進時 v = E/B。關電場後磁力提供向心力，因此量到的比荷大小為 v/(Br)。",null);
    const E=j*1000,B=.001,speed=8.8e6,r0=speed/(1.76e11*B)*100,d=E-speed*B;
    // Δy is a signed reading in screen units. Magnify the vertical
    // channel with the field range so consecutive spots remain distinct.
    const h0=m?48+7.2*lift:90,gain=u.phase?7:1;
    R(10,h0-16,31,32,steel,dim);
    L(20,h0-9,20,h0+9,gold,3);
    R(39,h0-7,15,14,steel,dim);
    for(let i=0;i<6;i++)for(let h=0;h<3;h++)mark(120+i*46,43+h*55,-1,steel);
    if(paired){
      const Bm=strong?1.25:1,radius=r0/Bm,cy=h0+14.4*radius;
      const shared=Math.abs(cy-120)<2.88,aligned=shared&&Math.abs(r-radius)<.2;
      if(strong){
        L(26,48,26,106,dim,3);
        for(let n=0;n<=8;n++)L(46,48+7.2*n,n%2?51:56,48+7.2*n,steel,1.8);
        u.drag("gun","移動電子槍高度",26,h0,(_,p)=>[j,m,r,h,strong,rnd((p-48)/7.2,0,8),saved],lift/2+" cm");
        if(saved)P(path(55,p=>at(128,120,72,(p-.5)*Math.PI)),violet,2);
      }
      A(51,h0,128,h0,gold);
      P(path(55,p=>at(128,cy,14.4*radius,(p-.5)*Math.PI)),mint,3);
      const rx=128+14.4*r,ax=128+14.4*radius;
      L(128,31,128,214,dim,1,true);
      L(86,120,128,120,gold,1.4,true);
      L(106,cy,ax,cy,mint,1.5,true);
      if(Math.abs(cy-120)>.5){
        L(96,120,96,cy,mint,2);
        L(rx,120,rx,cy,gold,1.5,true);
      }
      L(86,cy,106,cy,mint,2.6);
      C(96,120,5.2,bg,gold,1.8);
      C(96,cy,3.1,mint);
      C(128,cy,3.2,mint);
      R(128,114,14.4*r,13,bg,gold);
      ticks(128,120,rx,120,2*r,2);socket(128,120,ink,5);
      L(128,120,rx,120,gold,3);
      L(rx,110,rx,130,gold,2);
      if(Math.abs(cy-120)>.5)C(rx,cy,3.2,bg,gold,1.8);
      W(295,120,f(r,1)+" cm",gold);
      R(274,36,181,45,bg,steel,8);
      W(345,59,Bm+" mT",strong?blue:ink);
      R(335,85,137,64,bg,steel,8);
      W(360,99,"mT",ink,13);
      W(424,99,"Br (mT·cm)",ink,13);
      W(360,117,"1",violet,14);
      R(390,113,46,8,bg,dim,3);
      if(saved)R(390,113,clamp(4.6*r0,0,46),8,violet,violet,3);
      W(454,117,saved?r0.toFixed(1):"—",saved?violet:dim,14);
      W(360,135,"1.25",strong?blue:dim,14);
      R(390,131,46,8,bg,dim,3);
      if(strong&&aligned)R(390,131,clamp(4.6*Bm*r,0,46),8,mint,mint,3);
      W(454,135,strong&&aligned?(Bm*r).toFixed(1):"—",strong&&aligned?mint:dim,14);
      W(364,166,"v = "+f(E/B/1e6,1)+" × 10⁶ m/s",ink,15);
      if(saved)W(364,196,"1 mT · 5.0 cm",violet,15);
      u.tap("field","切換彎轉磁場",421,58,()=>[j,m,r,h,1-strong,0,saved]);
      u.drag("ruler","半徑尺",128+14.4*r,120,t=>{
        const z=rnd((t-128)/7.2,4,18)/2;
        return [j,m,z,h,strong,lift,+(saved||!strong&&Math.abs(z-r0)<.2)];
      },r+" cm");
      u.btn("off","重新開電場",()=>[j,0,3,0]);
      return [!!strong&&!!saved&&aligned,"B "+Bm+" mT · r "+r+" cm · |e|/m "+(aligned?"≈ "+f((E/B)/(Bm*.001*r*.01)/1e11,3)+" × 10¹¹ C/kg":"—"),
        !saved?"先用 1 mT，把尺端拉到圓弧最右側，保留第一次量測。":
        !strong?"切換右側的彎轉磁場，觀察速度相同時磁場增強會怎樣。":
        !shared?"電子槍移動只改變圓心位置。拖左邊電子槍，讓綠色短線對準尺的軸心。":"圓心已對齊。磁場不同時，尺端也要重新對準綠色圓弧。"];
    }
    if(!m){
      for(const y of [25,155])L(100,y,376,y,y===25?red:blue,6);
      R(358,32,10,117,bg,dim);
      if(u.phase)ticks(371,34,371,146,16,2);
      else ticks(371,36,371,144,18,3);
      P(path(42,p=>[88+p*275,90-gain*.006*d*p*p]),mint,3);A(29,90,86,90,gold);
      L(90,204,390,204);W(240,180,f(E/1000,1)+" kV/m");
    }else{
      A(31,48,128,48,gold);P(path(47,p=>at(128,120,72,(p-.5)*Math.PI)),mint,3);
      R(128,114,14.4*r,13,bg,gold);
      ticks(128,120,128+14.4*r,120,2*r,2);
      socket(128,120,ink,5);
      L(128,120,128+14.4*r,120,gold,3);W(311,120,f(r,1)+" cm");
    }
    if(m)u.drag("ruler","半徑尺",128+14.4*r,120,t=>[j,m,rnd((t-128)/7.2,4,18)/2,0],r+" cm");
    else{
      const z=.006*d;
      W(420,85,"Δy",ink,15);W(420,106,f(z,1),h?mint:gold,16);
      L(90,90,370,90,dim,1,true);
      W(421,129,"× "+gain,dim,14);
      C(363,90-gain*z,3.5,mint);
      if(h)C(363,90-gain*z,7,"none",gold,2);
      if(u.phase){
        for(let t=0;t<=20;t++)L(90+15*t,199,90+15*t,209,dim);
        u.prior.forEach(([old])=>{
          const end=90-gain*6*(old-8.8);
          L(352,end,366,end,blue,1.5);
          C(345,end,4,blue,bg);
        });
        u.drag("plates","調整電場",90+150*(j-8),204,x=>[8+rnd((x-90)/15,0,20)/10,0,r,0],j+" kV/m");
      }else{
        ticks(90,204,390,204,15);
        u.drag("plates","調整電場",90+20*j,204,x=>[rnd((x-90)/2,0,150)/10,0,r,0],j+" kV/m");
      }
      u.btn("mark","標記束流端點",()=>[j,0,r,1]);
    }
    if(u.final&&!m){
      u.legacy("off","關電場",()=>[j,+(Math.abs(d)<1),r,h],"btn");
      u.btn("quench","關電場",()=>Math.abs(d)<1?[j,1,3,h,0,0,0]:[j,0,r,h]);
    }else u.btn("off",m?"重新開電場":"關電場",()=>[j,m?0:+(Math.abs(d)<1),r,h]);
    const aligned=Math.abs(r-r0)<.2;
    const reading=m?"r = "+f(r,1)+" cm   ·   e/m "+(aligned?"≈ "+f(E/(B*B*r*.01)/1e11,3)+" × 10¹¹ C/kg":"—"):
      "E = "+f(E/1000,1)+" kV/m   ·   B = 1 mT   Δy = "+f(.006*d,1)+(h?" ✓":"");
    return [!!m&&aligned,reading,m?"用尺比對圓心到右側軌跡的距離。":"先讓束流端點回到入口的高度，鎖定速度才能關電場。"];
  });

lab("spectroscopy","消除混合光譜的殘線",
  "遠方氣體的光譜同時有紅移與儀器零點偏移。選燈組，用左窗調每條線平移的奈米數 δ，右窗調伸縮率 z。比較氫的 410、656 nm 兩端，再讓上下排完全吻合，沒有多餘的線。",
  "接收到的波長為原波長乘上 (1+z)，再加儀器偏移 δ。先相減，固定偏移就會消掉。用譜線間距調伸縮率，再做整排平移。",
  [0,0],[["lamp1"],["edge",391,220],["datum",104,220]],([m,d,zero],u)=>{
    const drift=u.final&&zero!=null,keep=zero==null?[]:[zero];
    if(u.final&&!drift)u.archive?.("上排換成遠方氣體的譜線。選出燈組，拖紅端量尺調整伸縮率 z，觀察紫、紅兩端移動距離。讓上下排全部亮線吻合，沒有多餘的線。","儀器的固定偏移用相同奈米數校正。遠方氣體的譜線則整組紅移 2%，波長越長，位移也越大。",null);
    const refs=[[410,434,486,656],[405,436,546,578],[447,502,588,668]];
    const target=[...refs[0],...refs[2]].map(h=>h*(u.final?204:200)-(drift?800:0));
    const meas=refs.flatMap((z,i)=>m&(1<<i)?z:[]).map(h=>u.final?h*(200+d)+(drift?200*zero:0):200*(h+d-6));
    const x=h=>50+1.32*(h-400);
    R(16,12,448,138,bg,steel,10);
    for(const x of [22,458])for(const y of [30,133])C(x,y,2.5,dim);
    for(const [y,arr,other] of [[45,target,meas],[119,meas,target]]){
      R(28,y-22,424,44,"#0a1024");
      for(const value of arr){
        const h=value/200,z=x(h),matched=other.includes(value);
        L(z,y-19,z,y+19,h<450?violet:h<505?blue:h<565?mint:h<630?gold:red,3);
        if(!matched)C(z,y+(y<60?-26:26),3.5,y<60?gold:red);
      }
    }
    ticks(x(400),70,x(700),70,30,10);
    for(let j=0;j<3;j++){
      const x=89+143*j;
      R(x-28,154,56,28,bg,m&(1<<j)?mint:steel,10);
      for(const d of [-1,1])L(x+23*d,161,x+23*d,175,dim,2);
    }
    for(let j=0;j<4;j++)W(x(400+100*j),83,j*100+400+"",dim,14);
    ["H","Hg","He"].forEach((k,i)=>{W(89+i*143,168,k,m&(1<<i)?mint:dim);u.tap("lamp"+i,k,128+i*143,168,()=>[m^(1<<i),d,...keep]);});
    if(drift){
      // Top and bottom strokes share 3 scene units per nanometre.
      // Upper gold is the raw reading, lower colour is the live fit.
      for(const [origin,lambda,c] of [[112,410,violet],[346,656,red]]){
        const blueEnd=lambda===410,start=blueEnd?53:273;
        R(start,188,184,46,bg,steel,5);
        W(start-23,209,lambda,c,15);
        for(let i=-6;i<=9;i++){
          const t=origin+12*i;
          if(t>=start+5&&t<=start+178)L(t,193,t,i?197:204,dim,i?1.5:2.6);
        }
        const ref=origin+3*(lambda*.02-4),live=origin+3*(lambda*d/200+zero);
        L(ref,188,ref,199,gold,3);
        if(m&1){
          L(live,199,live,209,c,3.5);
          if(Math.abs(ref-live)<1e-6)C(ref,198,4,mint);
        }
        const a=blueEnd?68:287,b=blueEnd?212:443;
        L(a,220,b,220,dim,2);
        for(let t=a;t<=b;t+=blueEnd?18:13)L(t,216,t,224,dim,1.5);
      }
      u.drag("datum","整排偏移 δ",140+9*zero,220,x=>[m,d,2*rnd((x-140)/18,-4,4)],zero+" nm");
      u.drag("edge","波長伸縮率",339+13*d,220,x=>[m,rnd((x-339)/13,-4,8),zero],d/2+" %");
    }else if(u.final){
      // The two magnifiers share one scale (nm per division), not one
      // displacement. Each slider moves by z times its rest wavelength.
      for(const [origin,lambda,c] of [[112,410,violet],[339,656,red]]){
        const s=13*lambda/656,start=origin-58,mid=origin+4*s,t=origin+s*d;
        R(start,190,182,40,bg,steel,5);
        L(start+6,210,start+176,210,dim,1.5);
        for(let i=-4;i<=8;i++)L(origin+i*13,207,origin+i*13,213,steel,2);
        W(start-24,210,lambda,c,15);
        if(m&1){
          L(mid,188,mid,200,gold,3);
          L(t,205,t,227,c,3);
          if(d===4)C(mid,193,4,mint);
        }
        if(lambda===656||(m&1))R(t-4,205,8,10,c);
      }
      u.drag("edge","紅端譜線量尺",339+13*d,210,x=>[m,rnd((x-339)/13,-4,8)]);
      u.legacy("stretch","波長伸縮率",t=>[m,rnd((t-240)/16,-4,8)]);
    }else{
      ticks(140,207,340,207,20);
      W(95,207,"nm",dim,14);
      L(140,207,340,207);
      u.legacy("align","波長校正",a=>[m,rnd((a-240)/10,-10,10)]);
      u.drag("calibrate","波長校正",240+10*d,207,a=>[m,rnd((a-240)/10,-10,10),0],d+" nm");
    }
    const n=meas.filter(h=>target.includes(h)).length;
    if(drift){
      const residual=h=>f(h*.02-4-h*d/200-zero,2);
      return [n===target.length&&n===meas.length,"δ "+zero+" nm · z "+d/2+" % · "+n+"/8 + "+(meas.length-n)+(m&1?" · Δ 410 / 656   "+residual(410)+" / "+residual(656)+" nm":""),
        !(m&1)?"先找出氫燈，讓放大窗出現兩端的參考線。":
        n===8?"找出下排仍有紅點的那組譜線，檢查這盞燈是否必要。":
        d===4?"兩端的殘差相同，間距已經正確。用左窗補掉共同的偏移。":
        "金線在上，擬合線在下。若兩端殘差不同，先用右窗改間距。左窗只能讓兩端一起平移。"];
    }
    const shifts=u.final&&(m&1)?"   ·   Δλ  "+f(410*d/200)+" / "+f(656*d/200)+" nm":"";
    return [n===target.length&&n===meas.length,(u.final?"z = "+f(d/2)+" %":"Δλ = "+d+" nm")+"    ·    "+n+"/"+target.length+"   +   "+(meas.length-n)+shifts,
      n===8?"找出下排仍有紅點的那組譜線，檢查這盞燈是否必要。":
      "金點是上排沒配對的線，紅點是下排多出的線。開氫燈，在兩個放大窗比較 410、656 nm 的位移與金色目標。"];
  });

lab("solar-cell","讓屋頂氣象站撐到日落",
  "氣象站用 40 W，發報多用 20 W。電池初存 10 Wh、上限 15 Wh。各列可旁路一片。試試原負載，再配合旁路重調早晚 R₁ 與正午 R₂。移動一小時發報窗，每格 15 分鐘。全程供足，最後至少留 5 Wh。",
  "串聯面板受最弱一片限流。旁路暗片，電壓上限從 20 V 降為 15 V，電流上限卻從 1 A 升到 3 A。原本合適的負載可能只用到一小部分電流。即使發電量夠，電池存滿後也無法替晚上的發報多留電。",
  [9,0,0,0,0,9,9,9,9,9],[["bridge0",140,24],["bridge2",272,118],["dawn",82,157],["airtime",195,223]],([r,a,b,c,hour,day,...seen],u)=>{
    if(!day)u.archive?.(u.final?"氣象站用 40 W，發報再加 20 W。電池起始 10 Wh、上限 15 Wh。每列可旁路一片。選共用負載，拖動一小時發報窗，每小格 15 分鐘。全程供足，最後至少留 5 Wh。":"每列是同一串四片面板。早晚各一小時，正午三小時。每片電壓最高 5 V，暗片限流 1 A，其餘 3 A。先不旁路，調轉換器的等效負載，使全天電能超過 185 Wh。","繞過陰影裡的面板能提高串聯電流，卻少了一片的電壓。即使總電能相同，滿電後多出的能量存不下來。發報太早可能斷電，太晚則來不及補回存量。",u.final?null:"每列的功率乘以供電時數才是電能。理想轉換器沒有損耗，整串的電流不能超過最弱一片的上限。");
    const X=j=>74+j*66,links=[a,b,c];
    const powers=[1,0,3].map((shadow,n)=>{
      const bridge=links[n],cap=shadow&&bridge!==shadow?1:3;
      // An ideal converter presents R to the panels. Its output feeds the
      // station, then the store. Array V and I are upper limits, not grants.
      const Rn=day&&n===1?day:r,i=Math.min(cap,(bridge?15:20)/Rn),power=i*i*Rn;
      const h=day||u.final?24+n*47:38+n*55,duration=n===1?3:1;
      W(33,h,duration+" h",dim,14);
      L(115,h,366,h,dim);
      for(const x of [110,368])socket(x,h,dim,4);
      if(!bridge)R(60,h-4,28,8,gold);
      C(74,h,15,"none",steel);
      for(let j=1;j<=4;j++){
        const x=X(j),shaded=j===shadow;
        R(x-23,h-16,46,32,shaded?steel:"#234970",shaded?dim:blue);
        for(const t of [-1,1]){
          L(x+17*t,h-15,x+17*t,h+15,shaded?dim:blue,1);
          L(x-22,h+12*t,x+22,h+12*t,shaded?dim:blue,1);
        }
        if(shaded)L(x-21,h+12,x+19,h-12,bg,2);
        if(j!==bridge)W(x,h,shaded?"1 A":"3 A",ink,14);
      }
      if(bridge)P([[X(bridge)-26,h],[X(bridge)-26,h-21],[X(bridge)+26,h-21],[X(bridge)+26,h]],gold,3);
      R(388,h+12,73,5,steel);
      R(388,h+12,73*power/60,5,mint);
      W(424,h,f(power,1)+" W",mint,14);
      if(u.final)u.drag("bridge"+n,["早上旁路","正午旁路","傍晚旁路"][n],X(bridge),h,t=>{
        const next=links.slice();next[n]=rnd((t-74)/66,0,4);
        return [r,...next,hour,...(day?[day]:[])];
      },bridge?"#"+bridge:"—");
      return power;
    });
    const [am,mid,pm]=powers,sum=am+3*mid+pm,rail=u.final?157:207;
    if(day){
      // The two presets live on one converter. A sweep samples each
      // intervening resistance but leaves unseen parts of the graph blank.
      for(let j=0;j<2;j++){
        const x=q=>47+240*j+7*(q-1),set=j?day:r,col=j?gold:blue;
        const power=q=>Math.min((j?9:1)*q,400/q);
        const y=q=>u.final?157:219-power(q)*(j?.7:2);
        W(22+240*j,u.final?157:194,j?"R₂":"R₁",col,15);
        if(!u.final){
          const lo=seen[2*j],hi=seen[2*j+1];
          W(123+240*j,153,set+" Ω   ·   "+f(power(set),1)+" W",col,14);
          L(x(1),168,x(1),219,dim,1);
          L(x(1),219,x(24),219,dim,1);
          ticks(x(1),219,x(24),219,23,5);
          if(lo<hi)P(Array.from({length:hi-lo+1},(_,i)=>[x(lo+i),y(lo+i)]),col,2.5);
        }else{
          L(x(1),157,x(24),157,steel,5);ticks(x(1),157,x(24),157,23,5);
        }
        C(x(set),y(set),6,col);
        const key=j?"noon":"dawn",label=j?"正午負載 R₂":"早晚負載 R₁";
        const snap=t=>rnd(1+(t-x(1))/7,1,24);
        if(u.final)u.drag(key,label,x(set),157,t=>[j?r:snap(t),a,b,c,hour,j?snap(t):day],set+" Ω");
        else u.trace(key,label,x(set),y(set),path=>{
          const stops=path.map(p=>snap(p[0])),marks=seen.slice(),value=stops.at(-1);
          marks[2*j]=Math.min(...stops,marks[2*j]);
          marks[2*j+1]=Math.max(...stops,marks[2*j+1]);
          return [j?r:value,a,b,c,hour,j?value:day,...marks];
        });
      }
      if(!u.final)u.legacy("load","全天負載",x=>[rnd((x-49)/28,1,12),...links,hour]);
    }else{
      L(77,rail,385,rail,dim,4);
      for(let k=1;k<=12;k++)L(49+k*28,rail-7,49+k*28,rail+7,dim);
      W(435,rail,r+" Ω",gold);
      u.drag("load","全天負載",49+28*r,rail,x=>[rnd((x-49)/28,1,12),...links,hour],r+" Ω");
    }
    const read=(day?"R₁ / R₂ "+r+" / "+day:"R "+r)+" Ω · "+powers.map(p=>f(p,1)).join(" / ")+" W · Σ "+f(sum,1)+" Wh";
    if(!u.final)return [false,read,"每列的電能等於功率乘上時數。"];
    let stock=10,lost=0,cut=0;
    const store=[am,mid,mid,mid,pm].map((p,j)=>{
      // A mobile one-hour transmit window can straddle an hour
      // boundary. Saturation or depletion applies each quarter-hour.
      const x=12+93*j;
      let lack=false,on=false;
      for(let i=0;i<4;i++){
        const t=j+i/4,live=t>=hour&&t<hour+1;
        const next=stock+(p-40-(live?20:0))/4;
        lost+=Math.max(0,next-15);cut+=Math.max(0,-next);
        stock=clamp(next,0,15);
        if(next<0)lack=true;
        if(live)on=true;
        const u=x+6+19*i;
        R(u,179,15,24,steel);
        if(stock)R(u,203-24*stock/15,15,24*stock/15,next>15?blue:mint);
        if(next<0)W(u+7.5,194,"!",red,15);
        if(next>15)W(u+7.5,191,"+",bg,14);
      }

      L(x,207,x+85,207,on?gold:steel,2.5);
      if(!day)u.legacy("send"+j,["第一小時發報","第二小時發報","第三小時發報","第四小時發報","第五小時發報"][j],()=>[r,a,b,c,j],"tap");
      return lack?"!":f(stock,1);
    });
    L(8,223,472,223,steel,6);
    for(let j=0;j<=20;j++)L(8+j*23.2,216,8+j*23.2,229,dim,j%4?1:2);
    const start=8+92.8*hour;
    R(start,217,92.8,12,"none",gold,2);
    u.drag("airtime","一小時發報窗",Math.round(start+46.4),223,x=>[r,a,b,c,rnd((x-54.4)/23.2,0,16)/4,...(day?[day]:[])],hour+"–"+(hour+1)+" h");
    return [cut===0&&stock>=5,read+" · 發報 "+hour+"–"+(hour+1)+" h"+" · 存量 "+store.join("→")+" Wh · 缺 "+f(cut,1)+" Wh · 溢 "+f(lost,1)+" Wh",
      day&&cut&&(a===1||c===3)&&r>8?"旁路暗片後，原本的早晚負載還合適嗎？可用電壓只剩 15 V，算一算此刻真正抽到的電流。":
      day&&cut&&mid<40?"正午連續三小時。沒有陰影時，旁路還能提高串聯電流嗎？":
      cut?(a!==1||c!==3?"每列夾子移到左圈就不旁路。哪片限制整串電流？先看早晚兩列。":
      "驚嘆號標出缺電的那一刻。往旁邊挪一小格，發報前能多存多少電？"):
      "每根柱是該刻電量。滿格的加號代表有多餘電能存不下。發報後還有時間回充嗎？"];
  });

// The uncertainty is a property of the chosen exposure times. Repeats
// populate a separate distribution of observed rates and never decide a win.
const countsBySplit=new Map();
function counterTrial(j,i){
  // Give each exposure and trial number a repeatable stream of uniforms.
  // A view switch, undo or reload must reproduce the same sample.
  let seed=(j<<16)+i+1;
  function random(){
    seed=(seed+0x9e3779b9)|0;
    let t=Math.imul(seed^(seed>>>16),0x21f0aaad);
    t=Math.imul(t^(t>>>15),0x735a2d97);
    return ((t^(t>>>15))>>>0)/4294967296;
  }
  function poisson(mean){
    // The largest supported mean is 342, within the product method's range.
    const limit=Math.exp(-mean);
    let p=random(),n=0;
    while(p>limit){p*=random();n++;}
    return n;
  }
  const a=poisson(18*j),b=poisson(2*(20-j));
  return {a,b,net:2*a/j-2*b/(20-j)};
}
function counterProfile([j,hist,...counts]){
  const sigma=k=>Math.sqrt(72/k+8/(20-k));
  const seen=k=>!!(hist&(1<<k));
  const values=[j-1,j,j+1].map(k=>seen(k)?sigma(k):null);
  const known=values.filter(v=>v!=null);
  // Compare only recorded neighbors. Label the local axis so that even
  // the difference between 7, 7.5 and 8 seconds is visible.
  const lo=known.length?Math.min(...known):2.5,hi=known.length?Math.max(...known):8.5;
  const step=known.length===1 ? .1 : Math.max(.01,Math.ceil(50*(hi-lo))/100);
  const min=Math.floor(lo/step-(known.length===1?1.5:.5))*step;
  const heights=values.map(v=>v==null?null:(v-min)/(4*step));
  const best=known.length===3&&values[0]>values[1]&&values[1]<values[2];
  const n=counts[j-1]||0;
  if(!countsBySplit.has(j))countsBySplit.set(j,[]);
  const cached=countsBySplit.get(j);
  while(cached.length<n)cached.push(counterTrial(j,cached.length));
  const samples=cached.slice(0,n);
  // Center on the net rate (36−4) and expand the bin width to include
  // every observation, even for a short sample window.
  const span=Math.max(6,...samples.map(q=>Math.abs(q.net-32)));
  const width=Math.ceil(span/6),bins=Array(13).fill(0);
  for(const q of samples)bins[6+Math.round((q.net-32)/width)]++;
  // Use the original rates, not the bin centers of the histogram.
  const inside=samples.filter(q=>Math.abs(q.net-32)<=counts[19]/2+1e-9).length;
  return {values,min,step,heights,best,bins,width,n,inside,last:samples.at(-1)};
}

lab("geiger-statistics","分配計數器的十秒鐘",
  "樣品加背景每秒 36 次，背景每秒 4 次。用上桿掃描，找出預估 σ 最小的分配，兩側各要有一筆。下圖左右選樣品秒數，上下標出預期淨率 32 加一個 σ 的位置，取最接近的 0.5 次／秒。",
  "兩個獨立計數率相減，變異數相加。時間按計數率的平方根分配時，總變異數最小。重測會改變單次淨率，預估標準差仍由時間分配決定。",
  [4,0],[["scan",348,158],["bracket",330,196]],(state,u)=>{
    const [j,hist]=state,counts=state.slice(2,21),bound=state[21];
    // The original recorder stored only 19 counts and no rate window.
    const old=state.length===21,predict=u.final&&!old;
    if(old)u.archive?.();
    const {values,min,step,heights,best,bins,width,n,inside,last}=counterProfile(state);
    const x=k=>60+18*k;
    R(8,7,228,141,bg,steel,10);
    W(122,22,"預估 σ (s⁻¹)",mint,16);
    for(let i=0;i<=4;i++){
      const y=116-i*19;
      L(57,y,228,y,i?steel:dim,1,!!i);
      if(i%2===0&&values.some(v=>v!=null))W(32,y,f(min+step*i),dim,14);
    }
    for(let i=0;i<3;i++){
      const k=j-1+i,X=78+64*i,h=heights[i],c=i===1?gold:mint;
      if(k<1||k>19)continue;
      W(X,133,k/2+" s",i===1?gold:ink,14);
      if(h==null){W(X,78,"?",dim,18);continue;}
      const y=116-76*h;
      if(i>0&&heights[i-1]!=null)L(X-64,116-76*heights[i-1],X,y,mint,2);
      C(X,y,i===1?6:4.5,c);
    }
    R(245,7,227,141,bg,steel,10);
    W(337,22,"實測淨率 (s⁻¹)",ink,16);W(442,22,"×"+n,gold,15);
    L(262,116,455,116,dim,1.5);
    if(n)L(358,39,358,117,gold,1.5,true);
    if(!n)W(358,79,"按計數鍵取樣",dim,15);
    const peak=Math.max(1,...bins);
    for(let i=0;i<13;i++){
      const p=274+i*14,h=72*bins[i]/peak;
      if(h)R(p-5,116-h,10,h,mint,"none",2);
      if(i%3===0)W(p,133,32+(i-6)*width,i===6?gold:dim,14);
    }
    if(predict){
      // Keep the readings fixed as the prediction window or split changes.
      if(bound>=0){
        const d=7*bound/width;
        for(const z of new Set([358-d,358+d]))L(z,37,z,117,gold,2);
        if(d>0)L(358-d,37,358+d,37,gold,2);
      }
      R(70,171,340,61,bg,steel,5);
      for(let i=0;i<=8;i+=2){
        const y=226-6*i;
        L(78,y,402,y,i%4?steel:dim,1,true);
        if(i%4===0)W(49,y,32+i/2,ink,14);
      }
      for(let i=1;i<=19;i++){
        const X=x(i);
        L(X,178,X,226,i===j?mint:steel,i===j?2:1);
        C(X,168,2,hist&(1<<i)?mint:steel);
      }
      const Y=226-6*Math.max(0,bound);
      if(bound>=0)L(78,Y,402,Y,gold,2);
      W(443,189,j/2+" s",mint,15);
      W(443,215,bound>=0?32+bound/2:"—",gold,15);
      u.drag("bracket","選取分配與上界",x(j),Y,(X,y)=>[rnd((X-60)/18,1,19),hist,...counts,rnd((226-y)/6,0,8)],j/2+" s｜"+(bound>=0?32+bound/2:"—")+" s⁻¹");
      // Each newly visited detent represents an independent ten-second trial.
      L(78,158,402,158,dim,1.6);
      for(let k=1;k<=19;k++)C(x(k),158,3,hist&(1<<k)?ink:steel);
      u.trace("scan","逐格計數掃描桿",x(j),158,pts=>{
        const next=counts.slice();
        let index=j,bits=hist,seen=1<<j;
        for(const [p]of pts){
          const goal=rnd((p-60)/18,1,19);
          while(index!==goal){
            index+=Math.sign(goal-index);
            const bit=1<<index;
            if(!(seen&bit)){next[index-1]++;bits|=bit;seen|=bit;}
          }
        }
        return [index,bits,...next,-1];
      });
    }else{
      R(46,151,388,32,bg,steel,9);
      R(60,161,x(j)-60,12,mint);R(x(j),161,420-x(j),12,gold);
      for(let k=1;k<20;k++){
        L(x(k),186,x(k),200,dim,1);
        if(hist&(1<<k))C(x(k),178,3,ink);
      }
      W(126,220,"36/s   "+j/2+" s",mint);W(357,220,"4/s   "+(10-j/2)+" s",gold);
      u.drag("split","計時分界",x(j),193,t=>[rnd((t-60)/18,1,19),...state.slice(1)],j/2+" s / "+(10-j/2)+" s");
    }
    const sample=()=>{
      const next=Array.from({length:19},(_,k)=>counts[k]||0);
      next[j-1]++;
      return [j,hist|(1<<j),...next];
    };
    const label=n?"重測一次":"計數一次";
    u.btn(old||predict?"sample":"baseline",label,old?sample:()=>[...sample(),bound??-1]);
    if(state.length===2)u.legacy("sample",label,sample,"btn");
    const measured=n?" · ("+last.a+"/"+(j/2)+" − "+last.b+"/"+(10-j/2)+") = "+f(last.net)+" s⁻¹":"";
    const window=bound>=0?" · "+(32-bound/2)+" … "+(32+bound/2)+" s⁻¹ · 窗內 "+inside+"/"+n:" · 上界 —";
    const correct=best&&(old||Math.abs(bound/2-values[1])<=.25);
    return [correct,"σ = "+values.map(v=>v==null?"—":f(v,4)).join(" / ")+" s⁻¹"+measured+(predict?" · "+j/2+" s + "+(10-j/2)+" s"+window+" · Σt "+counts.reduce((s,n)=>s+10*n,0)+" s":""),
      "掃描桿每跨一格計數十秒。左右移動下圖的準星，比較左圖三點。中央最低時，把準星向上抬，讓右圖的金線標出 32 ± σ。重測可以檢查有幾筆落在兩線之間。"];
  });
kit.studio.labs.get("geiger-statistics").profile=counterProfile;

lab("atom-structure","同位素離子雙胞胎",
  "兩個同位素正離子只差一個中子，電子數都和剛才的鈉離子相同。下方兩格是質量數 A 除以正電荷數 z 的讀數。從核種圖找出兩個模型，把各自的原子核拖到相符的格子，順序不限。",
  "多一個中子，A 增加 1，A/z 卻只增加 0.5，所以兩個離子都帶兩個正電荷。沿用鈉離子的 10 個電子，質子就有 12 個。兩筆訊號來自鎂 24 和鎂 25。",
  [10,11,11,0],[["nuclide",396,79],["assign",162,217],["nuclide",378,79],["assign",60,217]],([p,n,e,k,slot],u)=>{
    const a=p+n,z=p-e,shells=[48,65,82];
    W(111,15,"Z = "+p+"   N = "+n+"   e⁻ = "+e,ink,15);
    for(const r of shells)C(111,111,r,"none",steel);
    for(let i=0;i<e;i++){
      const j=i<2?0:i<10?1:2,h=[2,8,e-10][j];
      C(...at(111,111,shells[j],tau*((i-[0,2,10][j])/h+u.t)),4.5,blue);
    }
    for(let j=0;j<a;j++)C(...at(111,111,6.9*Math.sqrt(j),j*2.4),5.2,(j*p)%a<p?red:dim,bg,1);
    if(!u.final)W(111,217,"A = "+a+"   q/e = "+z,gold);
    // A nuclide chart makes the two distinct comparisons visible:
    // constant mass number along a diagonal and isotopes along a row.
    const X=N=>288+18*(N-7),Y=Z=>154-15*(Z-7);
    const lo=Math.max(7,a-16),hi=Math.min(16,a-7);
    R(269,4,199,166,bg,steel,7);
    for(let i=7;i<=16;i++){
      L(X(i),Y(16),X(i),Y(7),steel,1.1);
      L(X(7),Y(i),X(16),Y(i),steel,1.1);
    }
    L(X(7),Y(p),X(16),Y(p),red,2);
    L(X(n),Y(16),X(n),Y(7),dim,1.8,true);
    L(X(lo),Y(a-lo),X(hi),Y(a-hi),gold,2.5);
    if(u.final)C(X(13),Y(11),5,bg,violet,2);
    const saved=slot==null&&k===2?3:k;
    for(let j=0;j<2;j++)if(saved&(1<<j))R(X(12+j)-6,Y(12)-6,12,12,bg,mint,2);
    W(245,19,"16",dim,14);W(245,86,"Z",red,16);W(245,154,"7",dim,14);
    W(288,181,"7",dim,14);W(369,181,"N",dim,15);W(450,181,"16",dim,14);
    R(X(n)-5,Y(p)-5,10,10,gold);
    const tune=(p,n,e)=>slot==null?[p,n,e,k]:[p,n,e,k,-1];
    u.drag("nuclide","核種圖 · 質子與中子",X(n),Y(p),(x,y)=>tune(7+rnd((154-y)/15,0,9),7+rnd((x-288)/18,0,9),e));
    if(slot==null){
      u.legacy("p","質子數",x=>[7+rnd((x-288)/18,0,9),n,e,k]);
      u.legacy("n","中子數",x=>[p,7+rnd((x-288)/18,0,9),e,k]);
    }
    L(288,216,450,216,steel,4);
    for(let j=7;j<=16;j++)C(X(j),216,4,j<=e?blue:bg,blue,1);
    W(244,216,"e⁻ "+e,blue);
    u.drag("e","電子數",X(e),216,x=>tune(p,n,7+rnd((x-288)/18,0,9)));
    const save=k<2?()=>[p,n,e,k+ +(p===12&&z===2&&a===24+k)]:null;
    if(slot==null)u.legacy("store","收藏離子",save,"btn");
    const read="Z = "+p+"   N = "+n+"   e⁻ = "+e+"   A = "+a+"   q/e = "+z;
    if(!u.final)return [false,read,""];
    // The detector uses nominal A/z rather than exact isotopic masses.
    // The peak separation gives the charge. The previous electron count
    // distinguishes different ions with the same nominal A/z.
    const electrons=u.prior[0][2],correct=j=>e===electrons&&z>0&&2*a===z*(24+j);
    for(let j=0;j<2;j++){
      const x=60+102*j,inSlot=saved&(1<<j),miss=slot===j&&!correct(j);
      const col=miss?red:inSlot?mint:dim;
      R(x-45,199,90,36,bg,col,8);
      W(x,217,(miss?"× ":inSlot?"✓ ":"")+"A/z "+(12+j/2),col,14);
    }
    u.drag("assign","將模型配對到讀數",111,111,(x,y)=>{
      const j=x<111?0:1;
      if(y<193||Math.abs(x-(60+102*j))>50)return [p,n,e,saved,-2];
      return [p,n,e,saved|(correct(j)?1<<j:0),j];
    });
    const hint=slot===-2?"抓中央的原子核，放到下方任一格。":
      z<=0?"這兩筆訊號都來自帶正電的離子。數一數質子和電子，哪一種要比較多？":
      e!==electrons?"質量數與電荷的比值相同，未必就是同一種離子。比對上一筆的電子數。":
      slot>=0&&!correct(slot)?"分母是質子比電子多出的數量。兩格只差半格，分子增加一時，分母要是多少？":
      saved?"綠框是已配對的模型。另一個模型只差一個中子，在圖上應往哪個方向找？":
      "紫圈保留上次的鈉離子。若兩個正離子都只少一個電子，相差一個中子時，兩格讀數會差多少？";
    return [saved===3,read+" · A/z "+(z>0?f(a/z,3):"—")+" · "+(saved&1?"✓ ":"○ ")+"12   "+(saved&2?"✓ ":"○ ")+"12.5",hint];
  });

lab("bohr-hydrogen","一顆氫原子，三色接力",
  "這次電子從 n = 4 逐階回到基態。拖十字準星預測第一、二顆光子的能量，第三顆由實測總能量扣除。試放光，讓三道偵測窗都收到光子，容許誤差各 0.15 eV。",
  "每次光子能量是兩能階之差。氫原子低能階間距大，最後回到基態放出能量最高的紫外光子。",
  [4,0],[["sync",101,87],["burst"]],([n,error,...v],u)=>{
    const energy=j=>-13.6/(j*j),w=j=>1240/j,band=h=>w(h)>750?0:w(h)>=380?1:2;
    const y=j=>u.final?251-j*56:195-j*42;
    const colors=[red,gold,violet];
    const lines=[[2,1],[4,2],[4,3],[3,2]];
    const catches=e=>(x,t)=>{
      const dest=rnd((251-t)/56,1,4);
      if(x<42||x>258||Math.abs(t-y(dest))>27||dest>=n)return [n,1,...v];
      const required=energy(n)-energy(dest);
      if(Math.abs(e-required)>.0001)return [n,e>required?2:3,...v];
      return [dest,0,...v,e];
    };
    // The first two detector windows share a coincidence map. The third
    // draws on the remaining measured energy, not an independent setting.
    if(u.final&&n===4&&(error===0||error>=4)){
      if(!error)lines.forEach(([a,b],i)=>{
        const e=energy(a)-energy(b);
        u.legacy("line"+i,f(w(e),0)+" nm",catches(e));
      });
      const [p=31,q=17]=v,e1=p/20,e2=q/20;
      const total=u.prior[0]?.[2]??energy(4)-energy(1),pair=u.prior[1]?.[2]??energy(4)-energy(2);
      const x=e=>36+100*e,Y=e=>201-60*e,px=x(e1),py=Y(e2);
      R(36,33,280,168,bg,steel);
      for(let i=1;i<=5;i++){
        const m=i/2;
        L(x(m),33,x(m),201,steel,1.5);
        L(36,Y(m),316,Y(m),steel,1.5);
        if(i%2===0){W(x(m),217,m,ink,15);W(18,Y(m),m,ink,15);}
      }
      W(107,16,"E₂ ↑ · eV",gold,15);W(280,220,"E₁ →",red,16);
      L(36,Y(pair),x(pair),201,blue,2.4,true);
      W(246,16,"Σ₁₂ = "+f(pair),blue,15);
      L(px,33,px,201,red,2);L(36,py,316,py,gold,2);
      C(px,py,12,"none",ink,2);
      u.drag("sync","雙光子準星",px,py,(a,b)=>[4,4,rnd((a-36)/5,2,56),rnd((201-b)/3,2,56)],f(e1)+"/"+f(e2)+" eV");
      const gates=[e1,e2,total-e1-e2],truth=[4,3,2].map(i=>energy(i)-energy(i-1));
      const result=truth.map((e,i)=>Math.abs(e-gates[i])<=.15+1e-8?"✓":e>gates[i]?"↑":"↓");
      W(404,20,"E / eV",ink,16);
      gates.forEach((value,i)=>{
        const h=53+43*i,c=colors[i];
        R(335,h-18,134,36,bg,steel,6);
        W(357,h,"E"+["₁","₂","₃"][i],c,16);W(402,h,f(value),ink,16);
        W(451,h,error===5?result[i]:"·",c,19);
      });
      u.tap("burst","試放光",401,202,()=>result.every(s=>s==="✓")?[1,0,...truth]:[4,5,p,q]);
      u.btn("excite","重新激發",()=>[4,0]);
      return [false,"ΣE = "+f(total)+" eV · "+gates.map((e,i)=>"E"+["₁","₂","₃"][i]+" "+f(e)+(error===5?result[i]:"")).join(" / ")+" eV"+(error===5?" · ↑ 調高　↓ 調低":""),
        "虛線上兩顆的能量和等於上次的可見光。用 n = 4 的 −0.85 eV 減去 n = 3 的 −1.51 eV 估第一顆，再看第三顆是否仍能接住上次的紫外光。"];
    }
    if(u.final&&(n>1||v.length!==3))u.archive?.("從 n = 4 出發，把右邊的光子拖到每次躍遷的落點。依序放出紅外、可見、紫外光各一顆。能量差以 1240 除以波長（nm）估算。",null,null);
    for(let j=1;j<=4;j++){
      const h=y(j);
      L(23,h,242,h,n===j?gold:dim,3);W(137,h-15,"n="+j+"  "+f(energy(j))+" eV",ink,14);
      if(n===j)C(220,h,7,gold);
      if(!u.final)u.legacy("to"+j,"n = "+j,j<n?()=>[j,0,...v,energy(n)-energy(j)]:null,"tap");
      else if(j<n)C(220,h,14,"none",dim,2);
    }
    for(let h=4,j=0;j<v.length;j++){
      const dest=Math.round(Math.sqrt(-13.6/(energy(h)-v[j])));
      A(34+11*j,y(h)+4,34+11*j,y(dest)-6,colors[band(v[j])],2);
      h=dest;
    }
    // The bars share one energy scale despite the schematic level spacing.
    const logs=[...u.prior.map(row=>row.slice(2)),v];
    logs.forEach((events,j)=>{
      const y=u.final?211+10*j:169+10*j;
      let x=24;
      R(x,y,216,6,steel);
      for(const e of events){
        const width=216*e/12.75;
        R(x,y,width-1,6,colors[band(e)]);x+=width;
      }
    });
    const measured=error<0?(-1-error)/20:v.at(-1)??5;
    if(u.final&&n===1&&v.length===3){
      // The detected triplet, in time order. A bright unused 486 nm
      // reference line would suggest that a fourth photon was emitted.
      v.forEach((e,j)=>{
        const h=57+57*j,c=colors[band(e)];
        R(256,h-20,212,40,bg,steel,9);
        W(277,h,"E"+["₁","₂","₃"][j],c,16);
        wave(301,358,h,8,2+band(e)*2,u.t*tau,c);
        W(410,h,f(w(e),0)+" nm",c,16);
      });
    }else if(u.final){
      // Each offered photon is a real hydrogen line, including a transition that skips a level.
      lines.forEach(([a,b],j)=>{
        const e=energy(a)-energy(b),c=[red,gold,violet][band(e)],h=31+57*j;
        const used=v.includes(e);
        R(254,h-17,69,34,bg,steel,11);
        for(const x of [258,319])L(x,h-10,x,h+10,dim,3);
        wave(263,317,h,6,2+band(e)*2,u.t*tau,used?steel:c);
        W(371,h,f(w(e),0)+" nm",used?dim:c);
        u.drag("line"+j,f(w(e),0)+" nm",440,h,!used&&n>1?catches(e):null,f(w(e),0)+" nm");
      });
    }else{
      ["IR","VIS","UV"].forEach((name,j)=>{
        const h=32+j*51,c=colors[j],e=v.find(k=>band(k)===j);
        part(347,h,name,e?c:dim,50);
        if(e){wave(259,316,h,6,2+j*2,u.t*tau,c);W(417,h,f(w(e),0)+" nm",c,14);}
      });
      // A missed estimate remains a prediction, never lost energy.
      const x=q=>38+30*q;
      W(366,173,"Eγ = "+f(measured)+" eV",error<0?red:gold,16);
      L(x(0),206,x(13.6),206,steel,6);
      for(let j=0;j<=27;j++){
        const h=j%2?4:8;
        L(x(j/2),206-h,x(j/2),206+h,dim,1.5);
        if(j%4===0)W(x(j/2),230,j/2,dim,14);
      }
      R(x(measured)-4,197,8,18,n===1?mint:gold);
      if(n>1)u.drag("gap","光子能量尺",x(measured),206,(a,b)=>{
        if(Math.abs(b-206)>36||a<24||a>460)return [n,error,...v];
        const ticks=rnd((a-38)/1.5,0,272);
        for(let to=1;to<n;to++){
          const e=energy(n)-energy(to);
          if(Math.abs(20*e-ticks)<=4+1e-8)return [to,0,...v,e];
        }
        return [n,-ticks-1,...v];
      },f(measured)+" eV");
    }
    u.btn("excite","重新激發",()=>[4,0]);
    const message=error<0?f(measured)+" eV · "+"沒有相符的向下躍遷":["","請放到較低的能階","光子能量太大","光子能量不足"][error];
    const reading="n = "+n+"   ΣE = "+f(v.reduce((a,b)=>a+b,0),3)+" eV   "+v.map(t=>f(w(t),0)+" nm").join(" → ");
    return [n===1&&v.length===3&&v.every((h,j)=>band(h)===j),reading+(message?" · "+message:""),
      n+v.length<4?"已經跨過一階。按重新激發，讓三顆光子分攤總能量。":
      "最小的能階差對應最長的波長。把光子拖到目標能階的橫線上。"];
  });

lab("matter-wave","電子波的雙重接縫",
  "拖動右下方的波峰，讓電壓高於 9 V。沿環移動終點探頭，找一段短於整圈的弧。兩路在弧上和整圈都要首尾同相，高電壓那一路在弧上恰好多一個波長。",
  "環長固定，波長與加速電壓的平方根成反比。弧上相差整數個波長，兩路的相對相位在起點與終點相同，但每一路未必首尾同相。試波繞完整圈也要能接上，才符合環形邊界條件。",
  [9,0,9],[["pitch",403,181],["gate",40,120]],([v,k,measured],u)=>{
    // A 2.454 nm ring and the model λ = 1.227 / √V nm give n = 2√V.
    // The supply is calibrated in half-wave increments. In particular
    // 14.0625 V permits a local match at 8/12 but fails full-ring closure.
    const whole=q=>Math.abs(q-Math.round(q))<1e-9;
    const n=2*Math.sqrt(v),l=1.227/Math.sqrt(v),current=v===measured;
    const ratio=Math.max(0,k)/12,lo=6*ratio,hi=2*Math.sqrt(measured)*ratio;
    const valid=k>0&&k<12,success=current&&valid&&v>9&&whole(n)&&whole(lo)&&whole(hi)&&Math.abs(hi-lo-1)<1e-9;
    const ring=(t,r=80)=>at(120,120,r,-tau*t);
    for(const r of [61,103])C(120,120,r,"none",steel,1.5);
    C(120,120,80,"none",steel);
    for(let j=0;j<12;j++)L(...ring(j/12,64),...ring(j/12,99),dim,1);
    // A cosine makes a half-integral trial wave end at the trough instead
    // of hiding the phase discontinuity at a pair of zero crossings.
    P(path(252,t=>ring(t,80+17*Math.cos(tau*n*t))),mint,2.4);
    if(!whole(n)){
      // Keep both ends outside the central drag target, even on phones.
      L(...ring(0,63),...ring(0,97),red,3,true);
      for(const r of [63,97])C(...ring(0,r),4,red);
    }
    if(k>0){
      P(path(120,t=>ring(t*ratio,103)),current?gold:dim,5);
      L(...ring(ratio,61),...ring(ratio,100),current?gold:dim,2.5);
      C(...ring(ratio),5,current?gold:dim);
    }
    W(120,94,f(n,1)+" λ",mint,18);
    W(120,120,whole(n)?"整圈閉合":"試波未閉合",whole(n)?ink:red,15);
    W(120,146,k<0?"×":k+"/12",current?gold:dim,17);

    // Trigger both channels on the same scan. Changing the supply alone
    // cannot rewrite a waveform already captured with the moving probe.
    for(const [idx,total,volts] of [[0,lo,9],[1,hi,measured]]){
      const top=7+82*idx,y=top+49,trace=!current?dim:idx?gold:blue;
      R(235,top,236,77,bg,steel,8);
      W(295,top+16,f(volts,4)+" V",trace,15);
      W(416,top+16,k>0?f(total,3)+" λ":"—",trace,16);
      for(let n=0;n<=4;n++)L(250+51*n,y-19,250+51*n,y+19,steel,1,true);
      L(250,y,454,y,steel,1);
      P(path(64,t=>[250+204*t,y-17*Math.cos(t*tau)]),mint,3);
      if(k>0){
        P(path(64,t=>[250+204*t,y-17*Math.cos((t+total)*tau)]),trace,1.7);
        for(let n=0;n<=4;n++)C(250+n*51,y-17*Math.cos((n/4+total)*tau),3.1,trace);
      }
    }
    const scanArc=points=>{
      let turn=0,back=0;
      for(let j=1;j<points.length;j++){
        const prev=points[j-1],[x,y]=points[j],a=prev[0]-120,b=prev[1]-120;
        if(Math.hypot(x-120,y-120)>110||u.trail([prev,points[j]],120,120,58))return [v,-1,v];
        const step=Math.atan2(b*(x-120)-a*(y-120),a*(x-120)+b*(y-120));
        turn+=step;
        if(step<0)back-=step;
      }
      return [v,back>.55||turn<-.12||turn>tau+.23?-1:rnd(12*turn/tau,0,12),v];
    };
    if(u.final){
      // The adjacent crest marks one actual wavelength at a fixed spatial
      // scale. A longer pitch requires a smaller accelerating voltage.
      const span=206*6/n;
      L(248,193,454,193,steel,1.6);
      P(path(80,t=>[248+206*t,193-12*Math.cos(206*t*tau/span)]),mint,2.5);
      for(let h=12;h<=24;h++){
        const x=248+2472/h;
        L(x,209,x,h%2?212:216,h%2?dim:ink,1.3);
      }
      L(248,177,248+span,177,gold,1.7);C(248,181,3,gold);
      W(289,226,f(l,4)+" nm",mint,15);W(410,226,f(v,4)+" V",gold,15);
      u.legacy("voltage","加速電壓",a=>[(12+rnd((a-250)/17,0,12))**2/16,k,measured]);
      u.legacyTrace("arc","沿環掃描",200,120,scanArc);
      u.drag("pitch","相鄰波峰",248+span,181,x=>[rnd(2472/Math.max(1,x-248),12,24)**2/16,k,measured]);
      const gate=k>0?k:3;
      L(...ring(gate/12,66),...ring(gate/12,98),current?gold:dim,3);
      u.drag("gate","終點探頭",...ring(gate/12),(x,y)=>{
        const r=Math.hypot(x-120,120-y);
        if(r<58||r>110)return [v,-1,v];
        const angle=(Math.atan2(120-y,x-120)+tau)%tau;
        return [v,Math.round(12*angle/tau)||12,v];
      });
    }else{
      u.trace("arc","沿環掃描",200,120,scanArc);
      W(353,193,"2.454 nm",ink,17);
      W(353,220,"λ ≈ 1.227 / √V  nm",dim,16);
    }
    const log=v+" V   λ ≈ "+f(l,3)+" nm   ·   "+f(n,1)+" λ";
    const scan=k<0?(u.final?"把探頭放回環上。":"沿環逆時針掃描，別穿過圓心。"):k===0?"從環的右端開始量弧。":
      (!current?"上次掃描 "+measured+" V   ":"")+k+"/12   "+f(lo,3)+" λ → "+f(hi,3)+" λ";
    return [success,log+"   ·   "+scan,!current?"環上是新電壓的試波，右側保留上次讀數。把探頭移到弧的終點，兩路就會一起取樣。":
      v===9?"周長 2.454 nm，λ ≈ 1.227／√V nm。試著改變整圈的波長數。":
      !whole(n)?"看看環右端的缺口。弧內同相，繞完整圈後還能重合嗎？":
      !valid?"選兩個不同的端點，不要繞滿一圈。":
      !whole(lo)||!whole(hi)?"分別對照上下兩條軌跡。每一路的終點波形都要和綠色起點波形重合。":
      "把整圈多出的波長數乘上弧長占的比例。弧內恰好多出一個嗎？"];
  });

lab("x-ray-tube","校對光譜的短波端",
  "保持 80 W，讓短波端波長減半。左右移動金色探測器選中心波長，往上拉開頻窗。要收下新譜總面積至少 20%，舊譜最多 1%。分母各自包含圖外的長波尾端。",
  "電子最多把 eV 的能量交給一個光子。電流改變光譜高度，管電壓決定短波端。峰值再高，頻窗太窄也收不到足夠訊號。加寬時要留意舊譜的起點。",
  [25,3,15],[["kv",226,202],["ma",430,90],["film",153,78]],([v,i,n,width],u)=>{
    // Schematic continuum with the physical cutoff hc/eV. The plotted
    // heights scale with current, the passband percentages compare shapes.
    const l=1.24/v,w=i*v,x=t=>42+2370*t,probe=n/200;
    const response=(start,q)=>q<=start?0:(start/q)**2*(1-start/q);
    cart(42,31,364,158);
    for(const t of [.025,.05,.075,.1,.125]){
      L(x(t),32,x(t),158,steel,1,true);
      W(x(t),175,f(t,3),ink,16);
    }
    R(420,57,20,116,bg,steel,8);
    for(const [kv,ma,col] of [...u.prior.map(([z,b])=>[z,b,dim]),[v,i,blue]]){
      const start=1.24/kv;
      P(path(100,t=>{const q=start+t*(.135-start);return [x(q),158-154*ma*response(start,q)];}),col,3);
      C(x(start),158,4,col);
    }
    W(u.final?56:205,17,"λ (nm)",ink,18);
    R(57,190,338,24,bg,steel);
    L(66,202,386,202);W(431,202,v+" kV");W(430,30,i+" mA",gold);
    for(let j=0;j<=10;j++)L(66+32*j,196,66+32*j,208,dim);
    const set=(a,b)=>width?[a,b,n,width]:[a,b,n];
    u.drag("kv","管電壓",66+6.4*(v-15),202,t=>set(5*rnd((t-66)/32+3,3,13),i),v+" kV");
    L(430,65,430,165,steel,4);
    for(let j=0;j<5;j++)L(424,65+25*j,436,65+25*j,dim);
    u.drag("ma","切換管電流",430,40+25*i,(_,y)=>set(v,rnd((y-40)/25,1,5)),i+" mA");
    const read="最短波長 "+f(l,4)+" nm    P = "+w+" W";
    if(!u.final)return [false,read,""];
    const [oldV,oldI]=u.prior[0],old=1.24/oldV;
    // For this illustrative continuum the area above the cutoff is
    // integral(response) = l/2. Integrate each finite passband against
    // the full continuum, so zooming the plot never changes the verdict.
    const span=(width??4)/1000,lo=probe-span,hi=probe+span;
    const fraction=start=>{
      const cdf=q=>q>start?(1-start/q)**2:0;
      return cdf(hi)-cdf(lo);
    };
    const prev=fraction(old),now=fraction(l);
    const arm=143-5*(width??4),point=!width&&n!==15;
    const band=(point?f(probe,3):f(lo,3)+"–"+f(hi,3))+" nm";
    W(237,17,band,gold,18);
    if(point){
      // The archived detector recorded relative peak heights at a single
      // wavelength. Never report those values as integrated fractions.
      L(x(probe),arm,x(probe),158,gold,2,true);
      for(const [start,ma,col] of [[old,oldI,dim],[l,i,blue]])C(x(probe),158-154*ma*response(start,probe),5,col);
    }else{
      for(const [kv,ma,c] of [[oldV,oldI,dim],[v,i,blue]]){
        const start=1.24/kv;
        for(let j=0;j<=16;j++){
          const q=lo+(hi-lo)*j/16;
          L(x(q),158,x(q),158-154*ma*response(start,q),c,1.35);
        }
      }
      L(x(lo),arm,x(lo),158,gold,1.8,true);L(x(hi),arm,x(hi),158,gold,1.8,true);
      L(x(lo),arm,x(hi),arm,gold,4);
    }
    if(!width)u.legacy("detector","選取檢測波長",a=>[v,i,rnd((a-42)/11.85,5,25)]);
    u.drag("film","中心波長與窗寬",x(probe),arm,(a,b)=>
      [v,i,rnd((a-42)/2.37,35,115)/5,rnd((143-b)/5,1,20)],band);
    const correct=v===2*oldV&&w===80;
    const oldOk=prev<=.01+1e-9,newOk=now>=.2-1e-9;
    const accepted=width?oldOk&&newOk:
      !response(old,probe)&&response(l,probe)*27/4>=.98;
    if(point)return [correct&&accepted,read+" · λ = "+f(probe,3)+" nm · "+f(675*response(old,probe),1)+"% → "+f(675*response(l,probe),1)+"%",
      "百分比是訊號相對於各自峰值的比例。拉動探測器，改量整個頻窗。"];
    // Rounded 1.004% and 19.999% would both appear to meet the limits.
    // Keep the usual precision everywhere else.
    const percent=(value,limit,ok)=>{
      let digits=2,rounded=f(100*value);
      while(!ok&&+rounded===limit&&digits<7)rounded=f(100*value,++digits);
      return rounded;
    };
    return [correct&&accepted,read+" · "+band+" · 舊譜 "+percent(prev,1,oldOk)+"% → 新譜 "+percent(now,20,newOk)+"%",
      !correct?"對照灰線起點和藍線起點。管電壓和管電流如何互相補償？":
      prev>.01?"舊譜也收進來了。讓頻窗右緣靠近灰線的起點，再看兩個百分比。":
      "比較藍線下方的面積。試著向上拉開頻窗，保留高點兩側的訊號。"];
  });

lab("mass-energy","把光鎖進天平盒",
  "兩盒保留剛才的光，各 90 MJ。上方調每次轉送量，點任一盒上方的出口把光送到另一盒。把中間黑片拖進盒內，可將該盒的光變成熱。左盒要發光並比右盒多 1 μg，右盒全暗但仍有儲能。c = 3×10⁸ m/s。",
  "光變熱仍留在盒內，盒子的總質量不變。轉送光時，一盒增加、另一盒減少，兩盒能量差改變了轉送量的兩倍。總儲能始終是 180 MJ。",
  [0,0,0,0],[["portion",240,44],["fromR"],["absorb",378,120]],([a,b,r,s,Q,T],u)=>{
    const sealed=u.final&&Q!=null;
    if(u.final&&!sealed)u.archive?.("兩個反射盒原本一樣重。滑動分光器，把兩次各 90 MJ 的理想對稱光脈衝分給兩盒。讓左盒比右盒多 1 μg 的質量，兩盒都須有光。取 c = 3×10⁸ m/s。","盒內光子沒有靜止質量，但封閉系統增加的靜止能量使質量上升。兩盒儲能差除以 c² 就是質量差。",null);
    const n=(a+b)/90,m=(a-b)/90,dy=12*m,split=350-27.5*r;
    R(split-14,12,28,13,steel,dim);
    L(split,25,split,44,ink,3);
    P([[split-17,44],[split,27],[split+17,44],[split,61]],dim,2,bg,true);
    L(130,44,350,44,steel,5);
    for(let j=0;j<=8;j++)L(130+27.5*j,37,130+27.5*j,51,dim);
    if(sealed){
      W(66,44,11.25*r+" MJ",gold,15);W(414,44,"Σ 180 MJ",ink,15);
      u.drag("portion","轉送光能",split,44,x=>[a,b,rnd((350-x)/27.5,0,8),s,Q,T],11.25*r+" MJ");
    }else{
      W(68,44,r*12.5+" %",gold);W(414,44,(8-r)*12.5+" %",blue);
    }
    P([[214,209],[240,165],[266,209],[214,209]],ink,3);
    L(102,165+dy,378,165-dy,dim,5);C(240,165,6,gold);
    for(const [x,v,d,w,c] of [[102,a,dy,r,gold],[378,b,-dy,8-r,blue]]){
      if(w&&n<2)L(split,44,x,94+d,c,w*.8);
      R(x-60,96+d,120,65,bg,ink);W(x,117+d,v+" MJ",c,15);
      for(const s of [-1,1])L(x+54*s,99+d,x+54*s,157+d,dim,3);
      R(x-6,90+d,12,8,n===2?steel:c);
      const heat=sealed?(x<240?Q:T):0;
      if(v>heat){
        // Opposing rays denote a stored packet with zero net momentum.
        A(x-39,135+d,x+39,135+d,c,1.8);A(x+39,148+d,x-39,148+d,c,1.8);
      }
      if(sealed){
        const left=x<240,dir=left?1:-1;
        if(heat)R(x-45,153+d,90*heat/180,5,red);
        if(heat===v&&heat>0)W(x,139+d,"Q",red,17);
        const open=left?a-Q:b-T,amount=r*11.25,active=amount>0&&open>=amount;
        R(x-6,90+d,12,8,active?c:steel);
        L(x,90+d,x,78,active?c:steel,2);L(x,78,x+dir*68,78,c,2);
        A(x+dir*90,78,x+dir*119,78,active?c:steel,3);
        u.tap(left?"fromL":"fromR",left?"由左送到右":"由右送到左",x+dir*78,78,active?
          ()=>[a-dir*amount,b+dir*amount,r,s,Q,T]:null);
      }
      W(x,191+d,"+"+v/90+" μg",c,15);
    }
    for(const d of [-1,1])C(240+14*d,136,6,n>(d<0?0:1)?mint:steel);
    L(194,215,286,215,steel,8);
    if(sealed){
      // The absorber converts the packet already inside a chamber.
      // No stored heat leaves when the next packet is redirected.
      R(217,98,46,35,"#070b14",red,6);
      u.drag("absorb","黑片吸光轉熱",240,115,(x,y)=>{
        const hit=(z,d)=>Math.abs(x-z)<=71&&Math.abs(y-128-d)<=47;
        return [a,b,r,s,hit(102,dy)?a:Q,hit(378,-dy)?b:T];
      });
      u.btn("restart","回到等量儲光",()=>[90,90,2,0,0,0]);
      return [m===1&&a>Q&&b>0&&b===T,
        "Δm "+m+" μg · 光 "+(a-Q)+" / "+(b-T)+" MJ · 熱 "+Q+" / "+T+" MJ",
        b===T&&m<1?"右盒剩下的能量已經是熱，無法再由出口轉送。回到等量儲光，先比較兩盒的質量差。":
        m===1?"兩盒的質量差已正確。怎樣讓右盒不再發光，卻讓能量留在裡面？":
        "先看轉送前後的質量差變了多少。灰色的出口表示該盒沒有足夠的光可供轉送。"];
    }
    W(240,117,n+"/2");
    u.drag("split","分光器",split,44,n<2?t=>[a,b,rnd((350-t)/27.5,0,8),s]:null,r*12.5+" %");
    const pulse=()=>[a+11.25*r,b+11.25*(8-r),r,s+ +(r===0||r===8)];
    if(u.final)u.btn("pulse","送入光脈衝",n<2?pulse:null);
    else{
      u.legacy("pulse","送入光脈衝",n<2?pulse:null,"btn");
      u.btn("flash","送入光脈衝",n<2?()=>[...pulse(),0,0]:null);
    }
    u.btn("empty","清空兩盒",n?()=>[0,0,r,0]:null);
    return [n===2&&a>0&&b>0&&m===1,"ΔE = "+(a-b)+" MJ    Δm = "+m+" μg","先算 1 μg 對應多少焦耳，再讓兩盒能量的差符合這個值。"];
  });

// Independent Bernoulli candidates. One cell represents an ordered pair
// of independent draws, not a single observed trajectory or a percentage.
// State holds the three A thresholds followed by the three B thresholds.
const gridStart=[3,5,4,3,5,4];
function branchGrid(s,final){
  const pitch=final?13:17,top=final?56:38,size=8*pitch,bottom=top+size;
  const means=[4],plates=[];
  for(let j=0;j<(final?3:2);j++){
    const a=s[j],b=s[j+3],left=final?82+j*136:86+j*198;
    const counts=[(8-a)*(8-b),a*(8-b)+b*(8-a),a*b];
    const mean=means[j]*(a+b)/8;
    means.push(mean);
    plates.push({j,a,b,counts,mean,left,right:left+size,mid:left+size/2,
      x:left+pitch*a,y:bottom-pitch*b});
  }
  // Work backwards from the last generation. An empty cell contributes
  // one, a single dot q, and two dots q² to the failure probability.
  let q=0;
  for(let j=plates.length-1;j>=0;j--){
    const [empty,one,two]=plates[j].counts;
    q=(empty+q*(one+q*two))/64;
  }
  const alive=1-q**4,sum=means.slice(1).reduce((a,b)=>a+b,0);
  let digits=2,num=f(100*alive);
  while(alive<.93&&+num===93&&digits<8)num=f(100*alive,++digits);
  const rate=(q>0&&+num===100?"≈":"")+num+"%";
  const won=final&&means[3]===3&&sum<=15&&alive>=.93;
  return {plates,pitch,top,bottom,size,means,sum,alive,rate,won};
}
// Interpolate crossings even on sparse keyboard paths. The brush is a
// shortcut for locking A and B to the same setting on the plates it spans.
function branchSweep(points,s,stops,bottom,pitch){
  const next=s.slice();
  for(let k=1;k<points.length;k++){
    const [a,b]=points[k-1],[x,y]=points[k];
    if(x<=a)continue;
    for(let j=0;j<stops.length;j++){
      const stop=stops[j];
      if(a>stop||x<stop)continue;
      const h=b+(y-b)*(stop-a)/(x-a);
      next[j]=rnd((bottom-h)/pitch,0,8);
      if(s.length===6)next[j+3]=next[j];
    }
  }
  return next;
}
function branchPlates(s,u){
  const {plates,pitch,top,bottom,size,means,sum,alive,rate,won}=branchGrid(s,u.final);
  if(s===gridStart){
    // Only the very first command can open an archived three-value gate.
    for(const j of [0,1])u.legacy("gate"+j,"G"+(j+1),(_,y)=>
      s.slice(0,3).map((n,k)=>k===j?rnd((184-y)/16,0,8):n));
    u.legacyTrace("sweep","向右畫開閘高度",72,184,points=>branchSweep(points,s.slice(0,3),[164,286],184,16));
  }
  const colors=[steel,blue,mint],pins=[];
  W(36,21,"N 4",gold,17);
  if(u.final)W(37,51,"Σ "+f(sum,2),sum>15?gold:mint,15);
  W(34,86,"P(N≥1)",dim,14);
  W(34,107,rate,u.final&&alive<.93?gold:ink,14);
  for(let n=0;n<3;n++){
    R(4+20*n,132,18,22,colors[n],"none",3);
    W(13+20*n,143,n,n?bg:ink,16);
  }
  for(const p of plates){
    const {j,a,b,counts,x,y,left,mid,right,mean}=p;
    W(mid,u.final?19:14,"G"+(j+1)+"   "+f(mean,4),ink,17);
    if(u.final&&j){
      L(left-29,24,left-3,24,dim,2);
      for(const d of [-1,1])for(const r of [-1,1])
        L(left-16+13*d,24,left-16+7*d,24+5*r,dim,2);
    }
    // Each equally likely cell contains zero, one or two physical marks.
    // Dot count, not colour alone, identifies the outcome.
    for(let row=0;row<8;row++)for(let col=0;col<8;col++){
      const n=Number(col<a)+Number(row<b),cx=left+pitch*(col+.5),cy=bottom-pitch*(row+.5);
      R(cx-pitch/2+1,cy-pitch/2+1,pitch-2,pitch-2,colors[n],"none",0);
      for(let k=0;k<n;k++)pins.push([cx+(2*k+1-n)*pitch*.18,cy]);
    }
    R(left-2,top-2,size+4,size+4,"none",dim,2);
    L(x,top-6,x,bottom+6,gold,3);L(left-6,y,right+6,y,gold,3);
    W(mid,199,"A "+a+"/8   B "+b+"/8",gold,16);
    for(let t=0;t<3;t++){
      const z=mid+39*(t-1);
      R(z-18,215,36,19,colors[t],"none",3);
      W(z,224,counts[t],t?bg:ink,15);
    }
    u.drag("tile"+j,"G"+(j+1),x,y,(qx,qy)=>{
      if(u.final){
        const near=clamp(qx,plates[0].left,plates.at(-1).right);
        const slot=plates.findIndex(g=>near>=g.left-6&&near<=g.right+6);
        if(slot!==j){
          if(slot<0||Math.abs(qx-near)>6||qy<top-12||qy>bottom+12)return s.slice();
          // A whole plate travels. Keep its two candidate settings paired.
          const order=[0,1,2];
          order.splice(j,1);order.splice(slot,0,j);
          return [...order.map(i=>s[i]),...order.map(i=>s[i+3])];
        }
      }
      const next=s.slice();
      next[j]=rnd((qx-left)/pitch,0,8);
      next[j+3]=rnd((bottom-qy)/pitch,0,8);
      return next;
    },"A "+a+"/8 · B "+b+"/8");
  }
  L(30,174,53,204,blue,4);A(40,224,67,224,blue,2);
  // Keep the variable-length dot list last so a drag reuses the SVG grid.
  for(const [x,y] of pins)C(x,y,pitch*.12,bg);
  u.trace("twin","等比例畫筆",53,204,points=>branchSweep(points,s,plates.map(p=>p.mid),bottom,pitch));
  const settings=plates.map(p=>"("+p.a+", "+p.b+")").join(" → ");
  const read="N "+means.join(" → ")+(u.final?" · Σ "+sum:"")+" · (A, B) "+settings+" · P(N ≥ 1) "+rate;
  if(!u.final)return [false,read,""];
  return [won,read,
    means[3]!==3?"先看第三代平均數。移動整塊格板和只改一道閘的保留比例，哪一種會改變各代倍率的乘積？":
    sum>15?"第三代平均數不變時，把平均留下較少事件的格板往前移，注意三代合計。":
    "空格代表兩個候選都沒留下。讓 A 多一格、B 少一格，平均數相同時，空格數和最後的機率怎麼變？"];
}

lab("nuclear-chain-reaction","讓世代接力穩定下來",
  "讓第三代平均有 3 個事件、至少有一個的機率達 93%，後三代平均合計不超過 15。拖十字改 A、B，拖到另一塊格板就把整板插到那裡。也可用畫筆從左向右設定相同比例。",
  "每塊格板的平均倍率是 A、B 兩個保留機率的和。交換格板不改變最後的平均數，但早期若整批中斷，後面就沒有機會。比較空格和雙點格，能看出同樣的平均數背後有不同的中斷風險。",
  gridStart,[["tile1",296,82],["tile0",406,108]],(s,u)=>{
    if(s.length===6)return branchPlates(s,u);
    // The earlier three-value apparatus kept both candidates identical.
    u.archive?.();
    const z=[4];
    C(45,119,26,bg,gold);W(45,119,"4",gold);
    for(let j=0;j<(u.final?3:2);j++){
      const a=s[j],x=164+122*j,y=184-16*a;
      z.push(z[j]*a/4);
      R(x-76,46,92,148,bg,steel,9);
      L(x-(j?101:93),120,x-70,120,dim,2);
      const height=z[j+1]*4;
      R(x+22,54,16,132,bg,steel,8);
      if(height)R(x+25,182-height,10,height,mint);
      for(let t=0;t<9;t++)L(x+33,182-t*16,x+39,182-t*16,dim,1.3);
      for(let i=0;i<8;i++){
        const h=176-16*i,c=i<a?mint:steel;
        L(x-70,120,x-33,h,c,1.5);
        L(x-33,h,x-8,h,c,2);C(x-33,h,3,c);
      }
      L(x,56,x,184,dim,3);L(x-44,y,x+8,y,gold,3);
      W(x-14,28,f(z[j+1],4),ink);W(x-13,212,a+" / 8",gold,15);
      const set=(_,t)=>s.map((v,h)=>h===j?rnd((184-t)/16,0,8):v);
      if(!u.final)u.drag("gate"+j,"G"+(j+1),x,y,set);
      else{
        u.legacy("gate"+j,"G"+(j+1),set);
        u.drag("card"+j,"G"+(j+1)+" · 開度與順序",x,y,(a,b)=>{
          const slot=rnd((a-164)/122,0,2);
          if(slot===j)return set(a,b);
          // Insert this entire independent gate, shifting the other two.
          const order=s.slice();order.splice(j,1);order.splice(slot,0,s[j]);
          return order;
        });
      }
    }
    if(!u.final){
      cart(354,58,451,175);
      const p=z.map((v,j)=>[363+40*j,175-7*v]);
      P(p,mint,2);
      p.forEach(([x,y],j)=>{C(x,y,4,j?mint:gold);W(x,196,j,dim,14);});
    }
    u.trace("sweep","向右畫開閘高度",72,184,points=>branchSweep(points,s,u.final?[164,286,408]:[164,286],184,16));
    L(41,156,72,184,blue,3);
    A(56,199,79,207,blue,2);
    const total=f(z.slice(1).reduce((a,v)=>a+v,0),4);
    if(u.final){
      // Each event has two independent candidates with pass probability p.
      // Work backwards: both candidates fail to leave a descendant with
      // probability (1-p + p q)^2, where q describes the later gates.
      let q=0;
      for(let j=2;j>=0;j--){const p=s[j]/8;q=(1-p+p*q)**2;}
      const alive=1-q**4;
      W(50,22,"Σ "+total,+total>15?gold:mint,15);
      W(49,48,"P(N₃ ≥ 1)",dim,14);
      W(49,69,f(alive*100,1)+"%",alive<.93?gold:mint,16);
      for(const x of [220,342]){
        L(x-15,26,x+15,26,dim,1.5);
        for(const sign of [-1,1])for(const d of [-1,1])L(x+15*sign,26,x+9*sign,26+d*5,dim,1.5);
      }
      const read="N   "+z.map(q=>f(q,4)).join(" → ")+" · Σ "+total+" · P(N₃ ≥ 1) "+f(100*alive,2)+"%";
      return [z[3]===3&&+total<=15&&alive>=.93,read,
        z[3]!==3?"先看第三代平均數。改一閘的開度會改變後代，交換順序會改變最後的平均數嗎？":
        +total>15?"前幾代的平均數太大。把較窄的閘往前移，再看右端平均數和機率。":
        "第三代的平均數相同，整批中斷的機率卻可能不同。把較窄的閘往後移，觀察 P 的變化。"];
    }
    return [z.join()==="4,6,6,3","N   "+z.map(q=>f(q,4)).join(" → ")+(u.final?"   ·   Σ "+total:""),
      "每個閘門下方是保留比例。每代有兩倍的候選數，保留多少就能持平？先試最右的閘門，再試最左的。"];
  });

kit.studio.labs.get("nuclear-chain-reaction").grid=branchGrid;

// Students collect evidence here before attempting each final challenge.
kit.studio.inquire("coulomb",
  ["兩球相距 6 cm。把 +1 μC 探球放在連線中點，調整右球極性，讓合力朝左、大小 30 N。",
   "中點離兩球各 3 cm。較強的力應該把探球推向哪邊？",
   [["probe",240,120],["sign"]], ([x,y,s])=>x===240&&y===120&&s>0,s=>s],
  ["保持探球在同一中點，找出合力反向且增加 20 N 的情況。",
   "下方兩支箭頭是左右球各自的水平分力。比較換極前後，哪一支只改方向、哪一支完全沒變？",
   [["sign"]], ([x,y,s],[[a,b]])=>x===a&&y===b&&s<0,s=>s]);

kit.studio.inquire("ohms",
  ["10 V 電源串聯 2 Ω 燈絲。點旁路讓一片電阻接入，合上總開關，找出使燈絲功率介於 4 和 4.2 W 的接法。",
   "總電阻包含 2 Ω 燈絲。先從 I²R 估算所需電流。",
   [["r2"],["power"]], ([m,on,v])=>v===10&&m===4&&on,s=>s],
  ["固定 10 V。改用兩片，讓電流和上次一樣。",
   "彩條把電源電壓分給各片和燈絲。哪兩片一起接入時，右端綠段和上一組一樣長？",
   [["r2"],["r0"],["r1"]], ([m,on,v])=>v===10&&m===3&&on,s=>s],
  ["三片都接入，改用下方的電壓滑桿。讓燈絲剛好達到 2 W。",
   "電源現在要推動所有串聯電阻。由燈絲功率算出電流，再乘以總電阻。",
   [["r2"],["regulate",372,218]], ([m,on,v])=>m===7&&on&&v===12,s=>s]);

kit.studio.inquire("iv-measurement",
  ["保留串在主路上的電壓表。把紅、黑表筆分別接到未知電阻的左、右端。觀察三個白孔對負極的電位，為什麼電源仍有電壓，表卻讀零？",
   "把表筆拖進白色圓孔，沒插好就會回到左上方。理想電壓表內阻無限大，主路還有電流嗎？",
   [["plus",220,100]], ([p,n,a])=>!a&&p===1&&n===2,s=>s],
  ["要讀出 4 Ω 的壓降，卻把表筆接反了。重現有 1 A 電流、電壓讀值為負的狀況。",
   "從右上角的雙筆架拉線，依序經過紅筆孔、黑筆孔，或分別移動兩筆。電表算的是紅端電位減黑端電位。",
   [["meter"],["pair",220,100,94,100]], ([p,n,a])=>a&&p===1&&n===0,s=>[...s,2]]);

kit.studio.inquire("closed-circuit-emf",
  ["先不調截距。依電流由小到大，取兩個相隔 0.5 A 的點，觀察端電壓改變多少。",
   "移動藍圈只能預覽。按取樣鍵留下實心點，V₁ 是較早的一筆，V₂ 是最新的一筆。",
   [["sample"],["load",320,196],["sample"]], ([i,b,j,k])=>b===4&&j>0&&k-j===.5,s=>s]);

kit.studio.inquire("resistors",
  ["電源 18 V，B、C 並聯端電壓 6 V。鉤表起初套住兩條線。移到 A 前和任一支路的白色標記，各量一條線。起初的讀數能證明沒有電流嗎？",
   "看鉤口內的導線和箭頭。放開時沒對準白色標記，鉤表會回到雙線處。量完一條支路後，能推算另一條的電流嗎？",
   [["pickup",91,139],["pickup",258,87]], ([,m])=>(m&1)&&(m&6),s=>s]);

kit.studio.inquire("capacitor",
  ["空電容先充電一秒，隨即改接放電端一秒。時間相同，流入和流出的電量也一樣多嗎？比較綠條與金色最高刻度。",
   "用最高電壓檢查有沒有多充。右邊的電阻讓放電比充電慢。",
   [["charge"],["sec"],["c2"],["sec"]], ([v,m,h])=>m===2&&v>=3.8&&v<=3.9&&Math.abs(h-10+10/Math.E)<1e-6,([v,,,t,tag])=>tag===-1?[v,0,v,0,0,4]:[0,0,0]]);

kit.studio.inquire("wheatstone",
  ["原橋左上 6 Ω，右上 4 Ω。調左下臂讓兩個中點等電位，保留這一組平衡讀數。",
   "檢流計量左中點減右中點。左下電阻增加，左中點電位也升高。先看指針偏哪邊。",
   [["trim",150,201]],([r])=>r===6,s=>s],
  ["兩個封裝匣的右上都是 8 Ω，右下可能已換掉。先假設右下不變，預調左下臂，再將接點滑向左側 A 匣或右側 B 匣。記下接入時的 ΔV₀。",
   "右下若沒換，平衡時右上乘左下的積應和原橋相同。改動預調值會退出匣，推回接點就能重測。",
   [["trim",78,201],["lock",306,201]],([r,pack,pred],prior)=>!!pack&&pred===r&&8*pred===4*prior[0][0],s=>s]);

kit.studio.inquire("e-deflection",
  ["點第二道狹縫上方開關把它移開。讓電子先穿過第一孔，再用等強反向的第二段偏轉使末端軌跡水平，點右側預測落點。",
   "兩段飛行時間相同。讓兩次垂直速度的變化互相抵銷。",
   [["gate"],["a",104,30],["b",256,150],["pick1"]], ([a,b,open,j])=>open&&a===30&&a+b===0&&j===1,([a,b,open,,mark])=>mark===-1?[a,b,open,0,85,85]:[a,b,open,0]]);

kit.studio.inquire("circuit-sandbox",
  ["保護器跳脫，開關仍在故障時的位置。從左上沿一條支路畫到左下負極，找出接近零歐姆的一路。測試器會單獨量這條路，開關不會自動切換。",
   "先沿上方橫線走，選一條支路往下，再沿下方橫線返回。完整燈絲的電阻不會接近零。",
   [["check",278,30,278,176,56,176]], ([route])=>route===2,s=>s],
  ["親手切離剛找到的故障支路，讓兩燈同時亮。再選一盞切離，用剩下的電流判斷仍亮著的是 12 Ω 還是 24 Ω 的燈。燈絲電阻視為固定。",
   "保護器恢復後會記住兩燈一起亮時的電流。只切離其中一盞，下一步會沿用你的選擇。",
   [["sw1"],["sw0"]], ([,m,both])=>both&&(m===1||m===4),s=>[...s,-1]]);

kit.studio.inquire("kirchhoff",
  ["兩個暫存節點只觀察 1 秒。點上兩路換向、拖下路箭頭左右調節。讓左側多 3 C、右側少 3 C，總量會變嗎？",
   "左側外接電流一進一出，差額要扣去三支路向右的淨電流。",
   [["a"],["flow",272,169]], ([a,b,c])=>5*a+3*b+c===3,s=>s]);

kit.studio.inquire("meter-loading",
  ["沿虛線拖出中間的插頭，繞左邊的圓盤，再插進 A 或 B 旁的紅孔。兩表各自單獨量一次，改變匝數，讓磁感測器的讀數相同且不為零。",
   "直流感測器讀的是匝數乘電流 NI，線阻忽略不計。先試一匝，從單表的 U/R 判斷哪支要多繞幾匝。可分次繞或按轉輪，最多 12 匝。轉輪會先拔插頭，插回黃孔可恢復並聯。",
   [["wind",152,201,71,120,152,39,233,120,304,43],
    ["wind",233,120,152,201,71,120,152,39,233,120,152,201,71,120,152,39,233,120,304,197]],
   // Equal signed magnetic readings: Nₐ × (6 / 3) = Nᵦ × (8 / 12).
   s=>s[1]===3&&(s.length===5||s[8]!==0&&s[9]===3*s[8]),
   s=>s.length===5?[0,s[1],s[2],s[3],0]:[0,s[1],s[2],s[3],0,2,.5]]);

kit.studio.inquire("electrostatic-shield",
  ["正電荷留在左側，先只屏蔽左上探針，右下探針要完整地留在罩子下方。",
   "兩支探針的高度不同。把罩子往右上方移，讓電荷在外面，然後封閉缺口。",
   [["box",300,20],["seal"]], ([x,y,m,k])=>m&&!k&&x>281&&x<329&&y<=90],
  ["正電荷放在左邊，移動導體罩並關門，讓左上探針完全露在罩外，只屏蔽右下探針。",
   "抓住上緣把手，試著改變罩子的水平位置。觀察左探針何時完全越過罩壁。",
   [["box",359,84],["seal"]], ([x,y,m,k])=>m&&!k&&x>=352&&Math.abs(163-y)<49]);

kit.studio.inquire("rl-transient",
  ["10 V、10 Ω、1 H 串聯。移動時間游標，讓換路前的電流約為 0.63 A。按開關擷取衰減曲線，再沿曲線拖讀值游標到電流剩下約 37% 的位置。這段時間和通電時間有何關係？",
   "換路前，電流由零上升到穩定值的約 63%。換路後，用藍虛線和 I/I₀ 找出剩下約 37% 的時刻。比較兩段時間時，要從各自的起點算起。",
   [["dt",308,149],["record"],["gate",358,112]],([tick,r,last,hold,total,voltage,residual])=>tick===last&&!r&&total===10&&
     Math.abs(hold-.63)<.005&&Math.abs(voltage+10*hold)<1e-7&&Math.abs(residual-hold/Math.E)<1e-7,s=>s.slice(0,7)]);

kit.studio.inquire("diode-rectifier",
  ["三角形尖端指向陰極，橫線或亮環標出陰極。點 D1 至 D4 調方向，沿下方灰色交流波掃過兩個波峰。能讓 R 的兩個半波都朝上，電流都向下嗎？",
   "上排要讓電流從正端流到 R，下排要讓電流回到負端。改動接法後重新測試，燈號只記錄已測的半週。",
   [["d1"],["d2"],["scan",336,213]], ([m,h])=>m===3&&h===3,
   // The last cartridge and polarity used in calibration select one of four
   // reproducible cases. Replaying a transcript never picks a fresh fault.
   ([,,last,tag,,,c])=>[3^(1<<(2*(tag&1)+last)),0,-1,-1,0,...(c===undefined?[]:[48,0])]]);

kit.studio.inquire("semiconductor-led",
  ["兩燈反向並聯，共用 200 Ω 電阻。試 ±2.2 V，燈不亮是接反還是電壓不夠？從中央向兩側拖，每格 0.2 V，各記峰值。讓兩色分別亮，電流一樣大且都在 4～8 mA。",
   "放手後測柄回到中央。只重試一側，另一側的紀錄會保留。比較電阻分到的電壓，哪一側的電源電壓要更高？",
   [["sweepLED",366,190,100,190]], ([m,,,,pos,neg])=>{
     if(pos==null)return m===1; // Series orientation in a prior recording.
     const ir=Math.max(0,pos-10),ig=Math.max(0,neg-12);
     return ir>=4&&ir<=8&&ir===ig;
   },()=>[1,100,50]],
  ["兩燈改成串聯。調整短腳位置，讓電流能通過兩燈。20°C 時，兩燈分別需要 2 V 和 2.4 V。電源為 5 V，調整串阻使電流為 8 mA。",
   "用電阻兩端剩下的電壓計算電流。",
   [["flat1",368,114],["limit",295,201]], ([m,r])=>m===3&&r===75,s=>s]);

kit.studio.inquire("oscilloscope",
  ["先量出低音的週期。把上方藍色游標 A 和下方金色游標 B 由左至右對準相鄰的兩次上升過零。這段時間就是延遲盤的一圈。",
   "相鄰過零點不一定同向。過零時看游標旁的箭頭，兩支是否都順著波形往上？",
   [["cursorA",40,51],["cursorB",240,185]], ([a,b])=>a>=0&&a%4===0&&b-a===4,s=>s]);

kit.studio.inquire("electrostatic-induction",
  ["沿左軌把正棒移近中性的 A，記下開角。右移接地，試試何時往左斷地，才能在棒回到 0 時留下電荷，重現剛才的開角。",
   "右軌接地時看電子往哪裡走。若移遠後電荷消失，試著在原來的刻度先斷地。想重新讓 A 中性，可在 0 接地再斷地。",
   [["induce",302,136,418,136,302,136,302,54]],
   ([p,g,q,,,,,,,neutral,isolated])=>neutral==null?p>0&&!g&&q===0:
     !g&&neutral>0&&neutral===isolated&&(!p&&q===-neutral||p===neutral&&!q),
   ([p,,,,,,,,,neutral])=>neutral==null?[0,0,0,1,0,p,0,0]:[0,0,0,1,0,neutral,0,0,0,-1,-1,0]],
  ["B 和 C 原本開角相同。用同一正棒滑過兩台的圓環，對照紫線和兩筆開角。選一台，將把手停在它旁邊的 ＋ 或 −，留下你對樣本電性的判斷。",
   "正棒高度沿用上一節。觀察哪台的金箔合攏、哪台張得更開。正負標籤只記下推測，下一節換一台中性的 A 來驗證。",
   [["compare",354,61,126,61,38,96]],
   ([,,,,j,,,,,b,c,note])=>b==null?j!==0:!!j&&!!note&&b>=0&&c>=0,s=>s]);

kit.studio.inquire("electric-heating",
  ["用兩個印頭各印 1 秒，讓左右兩格都留下印記，中央留白。紙緣每一短線代表 3 J。電壓加倍，線數變成幾倍？",
   "各把手拖到不同的紙格。電壓加倍時，熱量也只是加倍嗎？",
   [["high",110,160],["low",370,160]], ([n,a,b,c])=>n===2&&!b&&a*c===36]);

kit.studio.inquire("household-circuit",
  ["這條模擬迴路的上限是 10 A。找出剛超過上限、超出幅度最小的設備組合，不必排入時段。",
   "同時運轉的設備電流相加，逐對檢查。",
   [["a0"],["a1"]], ([m,...s])=>m===3&&!s.length]);

kit.studio.inquire("rlc-resonance",
  ["串聯電路的電感為 10 mH。把左邊的尺移到半功率高度，再拖下方訊號源，讓黃點也量到半功率（45% 到 55%）。任選一側，記下電流超前或落後。",
   "尺讀的是電流振幅。先看上方 P/P₀，功率比是振幅比的平方。再把黃點移到任一交點，φ 為正表示電流超前電壓。",
   [["level",29,72],["probe",248,213]], ([,r,k,hz])=>{
     const z=tau*.01*hz-1e6/(tau*hz*.68);
     return Math.abs((k/100)**2-.5)<.01&&Math.abs(r*r/(r*r+z*z)-.5)<=.05;
   },s=>s]);

kit.studio.inquire("voltage-divider",
  ["光敏電阻在上臂，每遮 1 格增加 2 kΩ。把遮片往右推，讓原本亮著的燈剛好熄滅。亮燈條件為輸出高於 3 V，找出第一個熄滅格。",
   "輸出取自下臂，黃線三角形是比較器。上臂阻值增加時，下臂分到的電壓怎麼變？",
   [["sweep",279,127]], ([s,r,j])=>j===1,s=>s]);

kit.studio.inquire("rc-timer",
  ["兩次接通 9 V 各一秒。固定 τ 為 1.5 秒，拖藍色凸輪改變空檔。點曲線谷底留下殘壓，再移一格。讓這兩筆殘壓一筆至少 2 V、一筆低於 2 V。",
   "三個電壓依序是第一次峰值、殘壓、第二次峰值。凸輪每格 0.25 秒。① 是留下的殘壓，② 是目前的殘壓。",
   [["gap",183,36],["hold"],["gap",168,36]], ([rc,gap,held])=>rc===1.5&&held>0&&Math.abs(gap-held)===.25&&
     (doublePress(rc,held)[1]>=2)!==(doublePress(rc,gap)[1]>=2),
   ([rc,gap,held])=>[rc,Math.min(gap,held),0,0,0]]);

kit.studio.inquire("electrolysis",
  ["只用 A。讓電源共通過 600 C，讓工件最後回到原質量。觀察鍍銅記正、退鍍記負時，ΣQ 與 Σ|Q| 有什麼不同。",
   "每次通電 300 C。工件接負極時析出銅，接正極時鍍層溶解。轉盤只負責更換工件。",
   [["step"],["pol"],["step"]],([,,qa,,absA,absB])=>qa===0&&absA===600&&absB===0,
   ([,s])=>[0,s,0,0,0,0]]);

kit.studio.inquire("bode-low-pass",
  ["選一個模組。拖上方捲帶游標或轉左盤，至少錄到 1 kHz。200 Hz 功率要留八成以上、1 kHz 剩四分之一以下。用下方磁頭回放，找半功率點（−3 ± 0.4 dB）。",
   "捲帶只錄下走過的頻段。錄到 1 kHz 後比較兩筆功率，再將下方磁頭移到功率表指向中央的位置。",
   [["insert1"],["wind",281,60],["head",209,203]], ([m,j,,end])=>m===2&&(end==null||end>=271)&&Math.abs(3-10*Math.log10(1+(j/500)**2))<=.4,s=>s.length<4?s:[s[0],100,0,67,67]]);

kit.studio.inquire("wire-resistivity",
  ["選一捲線，將剪刀對準中點，按右側接點剪開並聯。讓電流平分、總電阻為 2.50 Ω。",
   "兩段一樣長時並聯阻值只有整條的四分之一。",
   [["g1"],["join"]], ([l,g,m])=>l===5&&g===1&&m,s=>s],
  ["切點不變，再找一捲讓電流仍然平分、總阻值只有上一捲一半的線。",
   "材料和長度都固定，截面積增加會讓電阻減小。",
   [["g2"],["press"]], ([l,g,m],[[old]])=>l===old&&g===2&&m,s=>s.length===3?s:[3,s[1],0,7]]);

kit.studio.inquire("resistance-vs-temperature",
  ["探頭 A 接在 5 V 電路。拖過一端水浴中心再回室溫，找出風扇在同樣電流下仍轉動的路線。哪一筆越過啟動線？",
   "探頭進入內圈才取樣。往上提可以跨過水浴。圖上從左到右保留最近三筆，比較離開和回到 25°C 時的讀數。",
   [["dip",89,160,240,160]], ([p,h,on,log])=>!p&&h===1&&on&&log]);

kit.studio.inquire("equipotential-mapping",
  ["A 和 B 都是 6 V。從 A 向下沿直線描到 B，途中會超過 7 V 嗎？紅圈標出過高的峰值，藍圈標出過低的谷值。",
   "保持左右位置不變，到達 B 圈內再放手。",
   [["sweep",212,180]], ([lo,hi,arrived,line])=>arrived&&line&&600/lo>=7]);

kit.studio.inquire("electric-potential",
  ["從 A 帶 +2 μC 到 E，一筆畫過相連的站。挑一條最高只到 5 V 的路，觀察途中儲存的能量與終點的淨外功。",
   "B 和 D 之間有一條橫跨山腰的捷徑。",
   [["pilot",142,103,328,129,408,177]], ([j,peak,bad])=>!bad&&j===4&&peak===6,([,,,n])=>n<0?[0,0,0,5,-1,0]:[0,0,0,10]]);

kit.studio.inquire("parallel-plate-capacitor",
  ["接著 4 V 電池。左右拉開兩板、上下移動右板改變重疊面積。起初重疊 4 條，電量 4 μC，垂直板面的吸力 4 mN。找出電量仍為 4 μC、吸力減半的位置。",
   "板距變大，正對面積也得增加才能維持原本的電量。灰線是起初重疊 4 條的吸力曲線，金色虛線標出目標。",
   [["charge",190,75],["charge",190,103]], ([d,m,q,,,,r,,bands])=>m&&d===4&&(!r||bands===8&&q===4),s=>s[6]?[2,1,8,0,0,0,10,0]:[2,1,8,1,3]]);

kit.studio.inquire("triboelectric",
  ["把滑塊從上圈擦到下圈，或反過來。沿上下橫軌換道，兩塊布各試至少一趟。看球 A 在每趟得到或失去多少電荷。",
   "一次可以畫完整條路。從一塊布的圓圈直走到另一端，沿橫軌換到另一塊布再回來。布與球的電荷變化正好相反。",
   [["rub",54,166,136,166,136,66]], ([,,,,,nx,ny])=>nx>0&&ny>0]);

kit.studio.inquire("current-field",
  ["兩條直導線相距 12 cm，電流反向。沿兩線之間逐格找磁場最弱的位置，殘場須小於 29.2 μT。",
   "反向電流使兩線之間的磁場疊加。靠近較強的右線會不會更好？",
   [["probe",215,120]], ([d,s])=>s===-1&&60/d+120/(12-d)<29.2,s=>s],
  ["把探針留在最弱的那一格。把右下插頭改接另一個孔，觀察指針。上方兩個分量以 μT 為單位，哪一個變了方向？",
   "保持距離，觀察改變電流方向時磁場的正負號。",
   [["plug",445,154]], ([d,s],[[a]])=>s===1&&d===a,s=>s.length===5?[...s,1,0]:s]);

kit.studio.inquire("lorentz",
  ["正離子向右射入朝外的磁場。沿圓周轉動紫色箭頭，預測剛入射時的磁力方向，再發射核對軌跡。",
   "磁力與速度垂直，指向圓弧的圓心。可調箭頭後再發射。",
   [["force",102,94],["fire"]], ([s,b,a,m])=>a===2&&m,s=>[s[0],s[1],s[2],0]]);

kit.studio.inquire("induction",
  ["從左下角向右畫到第 2 秒。第 1 秒平均感應電壓為 −1 mV，第 2 秒為零，但磁通量不為零。線圈有 100 匝，縱軸每格 10 μWb。",
   "可以一筆畫到兩秒。各秒取最接近的縱軸刻度，先往上，再讓高度不變。",
   [["write",176,92,303,92]], ([bad,N,...s])=>N===100&&!bad&&s.join()==="1,1",()=>[0,0]]);

kit.studio.inquire("lenz",
  ["先讓 S 極朝向線圈。完成一個來回，讓線圈在兩段都阻礙磁鐵，觀察線圈近端的磁極。",
   "閉合電路可讓感應電流流通，磁鐵換向時近端磁極也會換。",
   [["flip"],["magnet",197,108],["magnet",101,108]], ([m,x,k,z,h,s])=>s&&h===-1&&!x&&k>0,s=>s],
  ["換 N 極朝向線圈，讓兩段都無感應電流，完成同樣的來回。",
   "迴路斷開時即使有感應電壓，電流仍無法繞行。",
   [["flip"],["key"],["stroke",197,108],["stroke",101,108]], ([m,x,k,z,h,s])=>!s&&h===0&&!x&&z===1&&!m,s=>s]);

kit.studio.inquire("ac-generator",
  ["逆時針轉動轉子，對照感應電壓 U 和磁通量 Φ。找出磁通量為零且電壓最負的位置，分別點選電壓和磁通量，把兩個標記裝在同一角度。",
   "磁通量每圈兩次通過零點。比較兩次的電壓，平面圖上磁通量曲線的切線方向有何不同？",
   [["rotor",120,200],["volts"],["mag"]], ([d,a,b])=>a===270&&b===270]);

kit.studio.inquire("transformer",
  ["將 A、B 兩支插頭都移到二次側正中央的同一個抽頭。跨插頭量電壓，兩個對零端都有電壓的插頭之間讀多少？",
   "二次側從 0 到 120 匝，兩個電位相同的點之間沒有電位差。",
   [["outA",316,111],["outB",410,111],["checkAB"]], ([a,b,h])=>a===4&&b===4&&h,s=>s],
  ["讓 A 接最高抽頭，B 對零端的電壓只有 A 的四分之一。量 A 相對 B 的電壓。",
   "每 15 匝對應相同的電壓，電表跨兩抽頭只量中間那一段。",
   [["outA",316,35],["outB",410,149]], ([a,b,h])=>a===8&&b===2&&h,s=>s]);

kit.studio.inquire("mass-spec",
  ["兩束 ²⁰Ne⁺ 以 100 和 120 km/s 入射。調電場讓其中一束直穿選速器，再移動下方的集電杯接住它。記下速率和在分析磁場中的落點。",
   "選速器內電力向下、磁力向上，抵銷時 E = vBₛ。通過後才進入另一個磁場 Bₐ，走半圓落入杯中。刻度單位是 cm。",
   [["field",116,149],["cup",126,215]], ([edge,,e])=>(e===20||e===24)&&Math.abs(edge-10*e)<=5,([edge,w,e,,scale])=>scale?[edge+5,w,e,edge-5,scale]:[edge+5,w,e,Math.max(e*10-9,edge-5)]]);

kit.studio.inquire("ampere-force",
  ["橫桿重 120 mN，磁場向內。用 2 A 電流在 0.5 T 中產生恰好抵銷重量的磁力，卻讓左端夾具仍向下壓 12 mN。夾具向上施力為正。",
   "先調電流方向，再固定左接點調右端。左端受力負值代表夾具向下施力。",
   [["reverse"],["right",306,169]], ([s,a,b])=>s===1&&a===2&&b===14,s=>s]);

kit.studio.inquire("motional-emf",
  ["先用下方調速器設定速率，再沿軌道拖金色導棒到對端圓圈。維持原接線和速率，讓去回兩筆電壓都達 0.3 V、符號相反。",
   "比較速度向量。只反轉速度，正電荷受到的磁力也反向。",
   [["speed",436,206],["stroke",407,98],["stroke",156,98]], ([n,s,v,a,b])=>n===2&&Math.abs(a-.3)<1e-6&&a===-b,s=>[0,1,1,0,0,...s.slice(5)]]);

kit.studio.inquire("rail-rods",
  ["兩區磁場相同。下方齒輪設定右棒與左棒的速比。換檔後牽引金色左棒，讓迴路左右各占兩格（容許誤差 0.1 格），觀察上方磁通量變化圖。",
   "x₁、x₂ 表示兩根棒從起點移動的格數。Φ₁ 是左區一格的磁通量。兩邊各兩格時，兩棒走了多遠？",
   [["gear",276,195],["calibrate",166,126]], ([d,k])=>k===3&&Math.abs(d-2)<.11,([,k,t])=>[0,k,t]]);

kit.studio.inquire("coil-torque",
  ["以最大電流轉動法線，找出磁力矩為零的位置，按下釋放鍵。此時彈簧力矩也是零嗎？",
   "磁場與法線平行時，線圈不再受到使它轉動的磁力矩。",
   [["amps",440,54],["turn",259,146],["rest"]], ([a,i,m])=>m&&a===90&&i===4,s=>s.length===3?s:[s[0],s[1],0,s[3]]]);

kit.studio.inquire("hall-effect",
  ["電流向右，紅端接下緣、黑端接上緣。按 ⊙、⊗ 各取一筆。拖分規下端，左右移、上下開合，讓兩腳對準刻痕。哪部分電壓固定，哪部分反號？",
   "⊙ 表示磁場朝你，⊗ 表示朝內。左右拖動會移動中點，上下拖動會改變兩腳間距。看中點到每一腳各有幾格，每格 1 mV。",
   [["out"],["in"],["divider",270,201]], ([,a,b,,,,m,h])=>a&&b&&(m==null||m-h===Math.min(a,b)&&m+h===Math.max(a,b)),
   ([s,a,b])=>[s,a,b,0,0]]);

kit.studio.inquire("current-balance",
  ["兩條導線的電流反向，天平有未知的零偏。左右移動上方的游碼，找出力矩總和為零的位置。",
   "游碼可以越過支點，左側的讀數為負。",
   [["weight",160,61]], ([s,d])=>s===-1&&d===-8,s=>s]);

kit.studio.inquire("eddy-current",
  ["把第一區的上磁極往下推，再拖鋁片只通過第一區，讓它在這裡損失一半動能，讀出熱負荷。",
   "入口動能 16 J，減少的能量都轉成第一區的熱。",
   [["jaw0",95,80],["roll",167,110]], ([n,a])=>n===1&&a===2]);

kit.studio.inquire("em-polarization",
  ["沿右側刻度轉動偶極的紅端，找一筆功率 32 至 52 mW、相敏電壓 X 為正的讀數。看金色電場與綠色接收波形是否同步。",
   "由鉛直向上順時針量角。相敏接收器以金色波形為基準，波峰同時出現時 X 為正。",
   [["dipole",188,53]], ([a])=>{const c=Math.cos(deg(a));return c>0&&80*c*c>=32&&80*c*c<=52;},s=>s],
  ["紫色是剛才的紀錄。找另一個方向，讓接收波形反相，功率與紫色讀數相差不超過 5 mW。",
   "反相時，一條波形的波峰對上另一條的波谷。比較 X 的正負與功率的變化。",
   [["dipole",188,187]], ([a],[[b]])=>Math.cos(deg(a))<0&&80*Math.abs(Math.cos(deg(a))**2-Math.cos(deg(b))**2)<=5,s=>s]);

kit.studio.inquire("antenna-resonance",
  ["饋入點保持在虛線上，左臂比右臂短 20 cm，基頻仍在 300 MHz 附近，容許誤差 3 MHz。觀察電流峰偏到哪邊。",
   "先固定總長，再把一側減少的長度補到另一側。",
   [["endL",150,112],["endR",450,112]], ([a,b,h])=>!h&&b-a===20&&Math.abs(15000/(a+b)-300)<=3,s=>s]);

kit.studio.inquire("compass-field",
  ["只要磁場大小回到 25 μT，磁針就會指北嗎？保留向東 15 μT 的偏差，找出這個反例。",
   "右盤每格 5 μT，右為東，上為北。從小圓圈沿金箭頭到盤心，再沿藍箭頭到控制桿。直接從起點連到終點的箭頭表示合場。",
   [["pad",357,99]], ([a,b])=>a===0&&b===1,s=>s],
  ["把羅盤調回正北，但讓總磁場只有 15 μT。看看光靠磁針方向會漏掉什麼。",
   "原磁場向東、向北各 15 μT。右盤邊緣的數字是線圈分量，底下的 E、N 是合場分量。要讓磁針指北，哪個分量要歸零？",
   [["pad",303,117]], ([a,b])=>a===3&&b===0,s=>s]);

kit.studio.inquire("electromagnet",
  ["保留空心線圈，使用 200 匝繞組。找出不超過 2 W 時能用的最大電流，按表下方的試吊鍵觀察鐵片。",
   "200 匝繞組的電阻可從圖讀出，每次電流只能改 0.1 A。",
   [["turns",147,168],["power",305,206],["pull"]], ([n,c,j,k])=>k&&!c&&n===2&&j===7,s=>s.length===4?s:[2,0,7,0,0]]);

kit.studio.inquire("dc-motor",
  ["12 V 馬達內阻 2 Ω。選剛好能以 2 A 起步的起動電阻，推進一段。為何之後電流低於 2 A？",
   "起步剛好 2 A，轉起後多了反電動勢。觀察哪個量變小了。",
   [["rheostat",262,215],["run"]], ([e,r,n])=>e===2&&r===4&&n===1,([,r])=>[0,r,0]],
  ["重新起動，改用 2.4 A 的起動電流。讓馬達自動加速到第一次暫停，哪一格還有 2 A？",
   "可以從電源電壓扣去反電動勢，再除以總電阻。",
   [["rheostat",223,215],["coast"]], ([e,r,n])=>e===4&&r===3&&n===1,s=>s.at(-1)===-2?[0,s[1],0,-2,0,0,-1,-1]:[0,s[1],0]]);

kit.studio.inquire("tangent-galvanometer",
  ["線圈通 +50 mA。把金色瞄準線沿刻度尺移到紅色磁針北端的延長線上。記下偏角 θ 和水平位移比 x/h。",
   "由磁針中心朝紅端看，延長到上方的尺。尺離中心的高度是 h，水平位移 x 向東為正。θ* 表示瞄準線的角度。",
   [["sight",213,57]], ([,m])=>Math.abs(m-10)<=1,([i])=>[i,i/5,0]],
  ["瞄準線現在自動對準磁針。把下方的插頭移到另一個電流孔（mA），讓 x/h 從 0.50 增至 1.00。比較兩次電流與偏角，哪一項也剛好加倍？",
   "讀取右側的 x/h，它是磁針偏角的正切。再看這次的偏角是否為紫色讀數的兩倍。",
   [["plug",189,218]], ([i])=>i===100,([,m])=>[-150,m,0]]);

kit.studio.inquire("cyclotron-frequency",
  ["初始動能 0.5 格，每半圈需 4 μs。用上方開關選起始極性，按左側注入鍵。找出讓正離子先向右加速、下一次跨隙又失去這整格能量的週期。",
   "離子半圈後反向。這段時間，綠色波形走完一個週期了嗎？",
   [["rf",275,194],["phase"],["launch"]], ([p,s,n])=>p===4&&s>0&&n,([p,s])=>[p,s,0]],
  ["再找一個週期，使第一、二次都加速，第二次只增加半格，第三次反而減速。觀察半徑。",
   "電場方向對了也可能沒到峰值。讀取 4 μs 與 8 μs 時綠線的高度。",
   [["rf",319,194],["inject"]], ([p,s,n])=>p===6&&s>0&&n,([p,s,n,d])=>[p,s,0,...(d==null?[]:[d])]]);

kit.studio.inquire("mutual-induction",
  ["互感 4 mH。拖動一次電流三角波的頂點，讓前 1 秒的感應電壓為 −8 mV。觀察下降時的電壓。",
   "電壓前的負號表示一次電流正在增加。",
   [["peak",107,127]], ([d,j])=>d===2&&j===4,s=>s],
  ["把上升時間加倍，讓這一段的電壓仍是 −8 mV。後一段也能不變嗎？",
   "時間加倍，斜率要不變。該怎麼調整電流差？",
   [["peak",169,49]], ([d,j],[[t,k]])=>d===4&&j/d===k/t,s=>s]);

kit.studio.inquire("biot-savart-axis",
  ["兩環半徑都是 10 cm。讓兩環對稱且間距 12 cm，調整繞向，使中央磁場為零、兩側讀值大小相等而方向相反。",
   "相反方向的電流能讓兩環在中央產生大小相同、方向相反的磁場。",
   [["ringL",168,168],["ringR",312,168],["reverse"]], ([a,b,s])=>a===-6&&b===6&&s<0,s=>s],
  ["把兩環對稱放置，讓中央讀數大於 85 μT，左右都比中央低。觀察曲線如何彎曲。",
   "點按恢復同向，再拖右環。兩環已連動，會同時靠近或遠離中央。",
   [["reverse"],["spread",276,168]], ([a,b,s])=>s>0&&a===-b&&100/(1+(b/10)**2)**1.5>85,s=>s],
  ["仍然左右對稱，但讓中央變成谷底，中央讀數落在 45 至 50 μT 之間。",
   "增大間距，中央讀數會減少。請比較三個測點的相對高低。",
   [["spread",336,168]], ([a,b,s])=>s>0&&a===-b&&b===8,([a,b,s])=>[a,b,s,6]]);

kit.studio.inquire("solenoid-field",
  ["外殼裡另有隨位置線性變化的背景磁場。通電時掃完整根管，斷電時任選兩處量背景。拖探頭會記下沿途讀數，點右上開關能在原地換測。",
   "綠點是通電讀數，藍點是斷電讀數。兩端的藍點一樣高嗎？若只扣掉一個固定值，哪一側仍會偏高？",
   [["traverse",440,174],["power"],["traverse",40,174]], ([,,,,...log])=>log.slice(0,41).every(v=>v&1)&&log.slice(0,41).filter(v=>v&2).length>=2,s=>s]);

kit.studio.inquire("em-spectrum",
  ["白線是 A、B 在 150 cm 內的波形。拖兩條校準線到插孔（孔號 × 100 MHz），讓各自的彩色波形和白線重合。兩個頻率之間還收到哪一臺？",
   "數一數白線有幾個週期。相同距離內，頻率越高，波峰越密。每孔只能接一條線。",
   [["refA",192,210],["refB",384,210]], ([a,b,k])=>300/a===75&&300/b===37.5&&!k,s=>s[5]?s.slice(0,3):s]);

kit.studio.inquire("photoelectric",
  ["三束光照同種金屬，起初三表都指零。把反向電壓降到零，按同步掃描。比較三支電流表，再選你推測沒有電子逸出的光管。",
   "先排除電場把電子擋回去的可能。移動刻度後，按同步掃描才會留下讀數。",
   [["bias",48,207],["scan"],["dark0"]], ([v,mask,pick])=>v===0&&(mask&1)&&pick===0,s=>s],
  ["現在能看見管內。調反向電壓再同步掃描，讓 B 的電子折返、C 仍有電流。在相同的零讀數下比較 A 和 B。",
   "反向電壓越大，能穿過電場的電子越少。回到已掃描的電壓，就能回看該次讀數。",
   [["bias",210,207],["scan"]], ([v,mask])=>v>=9&&v<15&&!!(mask&(1<<v)),s=>[...s,s[0]-3,s[0]+2,s[1],s[1],5,0]]);

kit.studio.inquire("halflife",
  ["先保持樣品開放，不扣背景。移動兩把時間尺，讓起點到第一尺和兩尺之間一樣久，前段少掉的計數是後段的兩倍。每段結束時，總讀數也剛好減半嗎？",
   "比較相鄰兩段的減少量 Δ₁、Δ₂。固定背景會在相減時抵消，但仍在每次的總讀數中。",
   [["first",158,185],["second",238,185]], ([m,b,j,k])=>!m&&!b&&j===4&&k===8,s=>[...s,1,0,64,12,0,0]]);

kit.studio.inquire("millikan",
  ["同一油滴在 4 mm 板距下拍了三張懸浮照。兩段間隔共捕獲三個電子，每段至少一個。拖金尺第二齒，讓三個綠點都對到齒尖，看看哪裡缺一張。",
   "綠點是電壓倒數 1/V。第一齒固定在 A，每一格代表多一個電子。找能同時解釋 B、C 的間距。",
   [["gap",188,148]], ([g])=>Math.abs(g-25)<=1,s=>s],
  ["把藍色底片拖到缺一張照片的那段刻度上，上下移動來估計這一張的電壓（100 到 200 V，誤差 4% 內）。調整第一張的電子數，讓紫色電壓與 B、C 也吻合。",
   "從零到 A 的 5 kV⁻¹ 能放幾個間距？漏拍照片的電壓倒數也要落在尺齒上。下方會比較這張照片與 A 的 nV。",
   [["restore",320,107],["count",194,185]], ([,n,,,tag,lost])=>n===4&&tag===2&&Math.abs(6*lost-800)<=32,s=>s]);

kit.studio.inquire("rutherford",
  ["用三倍初始動能，讓入射粒子沿原路折返。偏角要達 180°。",
   "左側準直器每格 5 單位，右側微調桿每格 1 單位。正碰時的斥力全沿運動軸。",
   [["energy"],["energy"],["offset",54,120]], ([b,e])=>b===0&&e===3,([b,e])=>[b,e,0]],
  ["保持三倍動能，讓散射方向偏向上方，角度調到 35° 至 39°。",
   "逐漸增加入射高度，留意偏轉角隨距離怎麼變。右邊微調桿每格改變一單位高度。",
   [["offset",54,100]], ([b,e])=>e===3&&b>=19&&b<=21,([b,e])=>[b,e,0,b,e]]);

kit.studio.inquire("blackbody",
  ["參考星為 3000 K，距離 d₀。校正星半徑相同，溫度加倍，光度是 16 倍。移動觀測滑座，讓收到的總通量和參考星相同。",
   "距離加倍時，通量剩四分之一。把光度計的指針調回中央，平面圖上的左右半圓就會一樣亮。",
   [["baseline",269,187]], ([d])=>d===4,([,w,t,r,,version])=>[version===-1?4:2,w,t,r,0]],
  ["X 星的距離未知。拖動雙狹縫，比較中央波長左右各 30 nm 的訊號。掃到右側由強轉弱，再回到接近平衡的位置。找出峰值，誤差在 25 nm 內。",
   "ΔS 是長波側減短波側。先找到正、負兩側，回到兩者近似相等處。雙狹縫有間隔，估得的峰值可能略有偏移。",
   [["bands",270,184,192,184]], ([,lambda,,,,,,both])=>(both==null||both===1)&&Math.abs(lambda-724.5)<=25,s=>s]);

kit.studio.inquire("radiation-shielding",
  ["滑動下方兩個楔形刻度，調整完整的 A、B 濾片。把兩束各 256 的模擬訊號都降到 32 計數。",
   "上方分數依序是每單位厚度的藍、金透射率。試著讓兩者互相補償。",
   [["wedgeA",80,191],["wedgeB",320,191]], ([a,b])=>a===1&&b===1,s=>s]);

kit.studio.inquire("cathode-ray-em",
  ["保持交叉場。找一個比起始值更強的電場，使電子束末端仍稍低於入口，偏移讀數的大小不超過 3，按下標記。",
   "場強每增加 1 kV/m，偏移讀數增加 6。先逼近中線，再看位移符號。",
   [["plates",260,204],["mark"]], ([j,m,r,h])=>!m&&h&&j>=8.3&&j<8.8,s=>s],
  ["在中線另一側標記一點。這次末端比入口高，偏移讀數不超過 3，和上次的差異在哪？",
   "現在電場每格 0.1 kV/m，垂直偏移放大七倍顯示，藍點標出上一筆位置。磁場不變，比較兩側的電場。",
   [["plates",240,204],["mark"]], ([j,m,r,h])=>!m&&h&&j>8.8&&j<=9.3,s=>s]);

kit.studio.inquire("spectroscopy",
  ["只用氫燈校正。讓四條氫線全部吻合，沒有多餘的線，看看還缺幾條。",
   "最右邊的氫線在 656 nm。把整組氫線一起平移。",
   [["lamp0"],["calibrate",300,207]], ([m,d])=>m===1&&d===6,s=>s],
  ["用剛才的校正量，讓全部八條未知譜線吻合，卻保留四條多餘的線。找出可疑的燈。",
   "檢查吻合數右邊的加號。多餘的參考線也會改變判斷。",
   [["lamp1"],["lamp2"]], ([m,d],[[,old]])=>m===7&&d===old,([m,d,b])=>[m,0,...(b==null?[]:[0])]]);

kit.studio.inquire("solar-cell",
  ["同一串四片面板，早晚各一小時，正午三小時。每片最高 5 V，暗片限 1 A，其餘 3 A。先不旁路。沿下方兩張圖左右掃早晚負載 R₁ 和正午負載 R₂，讓全天發電超過 200 Wh。",
   "兩張圖分別記下各檔的功率，縱軸尺度不同。限流時加大電阻能提高功率，碰到電壓上限後還會如此嗎？正午要算三小時。",
   [["dawn",208,186,180,179],["noon",378,199,294,206,329,179]], ([r,,,,,d])=>d?2*Math.min(r,400/r)+3*Math.min(9*d,400/d)>200:r===7,s=>s.slice(0,6)]);

kit.studio.inquire("geiger-statistics",
  ["先把十秒平均分給兩種計數，記下淨率的預估標準差。",
   "拖下方分界，再按計數鍵。左圖看預估標準差，右圖記下每次的淨率。",
   [["split",240,193],["baseline"]], ([j,h])=>j===10&&!!(h&(1<<j)),s=>s]);

kit.studio.inquire("atom-structure",
  ["在核種圖上左右換中子、上下換質子，下方單獨調電子。做出質量數 24、電子數 10 的鈉離子。鈉有 11 個質子，觀察電荷。",
   "斜線上的原子核質量數相同。沿線移動，看看質子多一個時中子如何改變。模型中的電子環只表示各層數量。",
   [["nuclide",360,94],["nuclide",396,94],["e",342,216]], ([p,n,e])=>p===11&&n===13&&e===10,([p,n,e])=>[p,n,e,0]]);

kit.studio.inquire("bohr-hydrogen",
  ["拖能量尺預測光子的能量，放手檢驗。模型只接受與向下躍遷相差不超過 0.2 eV 的預測。試著只發出一顆光子就回到基態。",
   "能階間距與圓環半徑是示意圖。用起點能量減去終點能量。若提早停在中途，按重新激發再試。",
   [["gap",421,206]], ([n,error,...v])=>n===1&&v.length===1],
  ["回到同一基態，這次只用兩個光子，第一個在可見光，第二個在紫外光。能量總和改變了嗎？",
   "可見光對應的能階差比紅外光大，比紫外光小。下方兩條色帶比較兩次放出的總能量。",
   [["gap",115,206],["gap",344,206]], ([n,error,...v])=>n===1&&v.length===2&&v[0]>1.65&&v[0]<3.26]);

kit.studio.inquire("matter-wave",
  ["兩路都設為 9 V，每圈六個波長。從環的右端逆時針掃過一個半波長。看右側波形，終點對應的是波峰還是波谷？",
   "全環分成十二格。相差半個波長，兩個波形在同一位置的峰、谷就會對調。",
   [["arc",189,80,160,51,120,40]],([v,k])=>v===9&&k===3,s=>s]);

kit.studio.inquire("x-ray-tube",
  ["在虛擬圖上找一條連續譜，使顯示功率為 80 W、最短波長大於 0.05 nm。記住短波端的位置。",
   "相同的功率可以分配給不同數量的電子，觀察每個電子的能量對短波端有何影響。",
   [["kv",98,202],["ma",430,140]], ([v,i])=>v*i===80&&1.24/v>.05,s=>s]);

kit.studio.inquire("mass-energy",
  ["每個光脈衝帶 90 MJ，每次只送入其中一盒。送兩次，最後兩盒各得 90 MJ，天平應該如何？",
   "第一個脈衝和第二個脈衝要送往不同的盒子。質量差為零不代表沒有儲能。",
   [["flash"],["split",130,44],["flash"]], ([a,b,r,s])=>a===90&&b===90&&s===2,([a,b,r,s,t])=>t==null?[0,0,r,0]:[a,b,2,0,0,0]]);

kit.studio.inquire("nuclear-chain-reaction",
  ["每個事件有 A、B 兩個獨立候選。拖十字，往右多留 A，往上多留 B。64 格等可能，點數是留下的個數。從 4 個事件出發，讓第一代平均減半，第二代回到 4。",
   "每板下方列出零點、單點、雙點各幾格。先找平均留下半個的組合，再讓第二代追上。比較 P，最後至少有一個事件的機率會一樣嗎？",
   [["tile0",120,140],["tile1",420,38]], ([a,b,,c=a,d=b])=>a+c===4&&b+d===16,s=>s]);

})(window.ProbeLab);
