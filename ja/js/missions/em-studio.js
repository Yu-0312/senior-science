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

lab("coulomb","二球の間で静止",
  "右の球の極性を変え、試験電荷を合力がゼロの位置へ。方向盤で直交する 2 方向を選び、毎回 4 mm ずらして放す。直近 2 回の変位方向の力 Fᵣ が、片方では引き戻し、もう片方では押し出すようにする。",
  "合力がゼロの位置から右の球までの距離は、左までの 2 倍だ。両球を結ぶ直線に沿うと引き戻され、直角にずらすと 2 力の垂直成分はともに外を向く。斜めのときは変位方向への力の射影を見る。正なら外向き、負なら復元力になる。",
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
    u.drag("probe","探針",x,y,(a,b)=>[5*rnd(a/5,29,67),5*rnd(b/5,13,35),s,0],(x-90)/5+" / "+(120-y)/5+" mm");
    u.tap("sign","右球の極性を反転",390,57,()=>[x,y,-s,0]);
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
      u.drag("kick","変位の方向盤",...point(last,44),(a,b)=>{
        const i=(24+Math.round(Math.atan2(120-b,a-301)*12/Math.PI))%24;
        return [x,y,s,4,...angles.slice(-1),i];
      },last*15+"°");
      if(!test){
        u.legacy("right","右へ 4 mm ずらす",()=>[x,y,s,1],"tap");
        u.legacy("up","上へ 4 mm ずらす",()=>[x,y,s,2],"tap");
      }
      return [rightAngle&&values[0]*values[1]<0,read,
        !rightAngle?"右は 0°、上は 90°。毎回中心から出発し、2 回の方向を 4 分の 1 回転ずらしてみよう。":
        "押した方向の力の成分に注目しよう。一方を両球を結ぶ直線に沿って、もう一方を直角に選ぶとどうなる？"];
    }
    if(u.final&&test){
      u.archive?.("右の球の符号を変え、試験電荷を力がゼロの点へ動かそう。次に右と上へ少しずらし、それぞれの瞬間の力を調べよう。どちらで元の位置に戻る向きの力が働くだろう。","つり合い点から右の球までの距離は左までの 2 倍。直線上のずれには元に戻す力が働き、線に垂直なずれには両方の力が外向きの成分を持つ。力がゼロでも安定とは限らない。",null);
      for(const [n,c,key,a,b] of [[1,blue,"right",x+20,y],[2,violet,"up",x,y-20]]){
        const label=n===1?"右へ 4 mm ずらす":"上へ 4 mm ずらす";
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
    return [stable&&test===3,read,stable?"下の L と R は、左右の球が及ぼす力の水平成分。四角い二つの操作点を押して、同じつり合いの位置から少しずつずらしてみよう。":
      s<0?"まず二つの力の水平成分の向きを確かめよう。":"合力の矢印が短くなる位置に動かそう。"];
  });

lab("ohms","電流調整板を組む",
  "電源を 10 V に戻し、フィラメントは 2 W に保つ。今度は各抵抗の許容電力が 4 W。バイパスを切り替えるか、7.5 Ω の枝のクリップを別の端子に動かす。最初の 2 回の合成抵抗を思い出し、発熱を分散しよう。",
  "フィラメントに 1 A 必要なので、電流制限部の合成抵抗は 8 Ω。3 Ω と 5 Ω の直列でも点灯するが、5 Ω の抵抗は 5 W を消費する。手前の 2 枚を合わせても 5 Ω だ。どちらに並列の抵抗をつなげば、過熱した抵抗を保護できる？",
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
      u.drag("tie","分流用クリップ",x,18,a=>[m,on,v,rnd((a-86)/102,0,3)],"U "+f(load*fraction*i)+" V");
    }
    bulb(429,130,!!on,p>2?red:gold);W(377,151,"2 Ω");
    L(178,181,244,181,bg,6);L(178,181,244,on?181:154,gold,4);
    u.tap("power","主スイッチ",244,181,()=>wire(m,1-on));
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
      u.drag("regulate","電源電圧",92+(v-5)*40,218,x=>[m,on,tune(x),select],v+" V");
      if(!shared)u.legacy("voltage","電源電圧",x=>[m,on,tune(x)]);
    }else u.drag("voltage","電源電圧",92+(v-5)*40,218,x=>[m,on,tune(x)],v+" V");
    if(shared)return [v===10&&Math.abs(p-2)<1e-8&&!hot,
      "I = "+f(i)+" A · P = "+f(p)+" W · ΣR = "+f(r)+" Ω · "+[...watts,spare].map(w=>f(w)).join(" / ")+" W",
      !on?"主スイッチを閉じて電力を確認しよう。":v!==10?"電源を 10 V に戻し、フィラメントと 4 枚の抵抗の消費電力を比べよう。":
      hot?"明るさが同じでも、過熱しているのはどの抵抗？ 7.5 Ω の枝を左右それぞれに並列につなぎ、電流がどこで分かれるか比べよう。":
      "クリップと固定端が等電位なら分流しない。合成抵抗を確認し、フィラメントの I²R から必要な電流を逆算しよう。"];
    if(u.final)u.archive?.("フィラメントは 2 Ω で一定。前の回路の電源を 10 V に戻そう。抵抗のバイパスだけを変え、フィラメントの電力を 2 W に保とう。","直列の電流は共通。ランプは 1 A で 2 W になるので、合成抵抗にランプも含める。",null);
    return [v===10&&p===2,"I = "+f(i)+" A   ·   P = "+f(p)+" W   ·   ΣR = "+r+" Ω",v!==10?"今度は 10 V に戻し、抵抗で電力を調節しよう。":!on?"主スイッチを閉じて電力を確認しよう。":p>2?"電流が大きい。短絡中の抵抗を確認しよう。":"ランプの I²R から必要な電流を求めよう。"];
  });

lab("iv-measurement","測定リードをつなぎ直す",
  "内部抵抗 8 Ω の電圧計に交換した。元の回路で 4 Ω の抵抗の 2 倍の電力を消費していた抵抗を探す。右上から赤、黒の順にプローブをつなぎ、電流センサーを動かしてその抵抗だけを流れる電流を測る。ΔV を正にし、ΔV/I が真の抵抗値になるようにする。",
  "理想的な電圧計を直列に入れると両抵抗で電圧降下がなく、上の 3 点はすべて 12 V。電流計に替えると手前では 4 W、次は 8 W を消費する。プローブを入れ替えても電圧の符号が変わるだけで消費電力は同じだ。8 Ω の電圧計には電流が流れる。全電流で割ると並列の計器まで含むため、電流センサーは分岐後の導線に通す。",
  [0,2,0],[["connect",220,100,392,100],["ring",244,100]],([p,n,a,ring],u)=>{
    // A finite-resistance voltmeter shunts whichever section lies
    // between its probes. A non-contact ammeter measures one wire.
    const loaded=ring!=null,first=Math.min(p,n),last=Math.max(p,n);
    if(u.final&&!loaded)u.archive?.("回路には引き続き 1 A が流れている。右上の2本のプローブの台から、赤、黒の順に接続したい白い穴を一筆でなぞろう。消費電力が前の抵抗のちょうど2倍になる抵抗を1個見つけ、電圧計の針を正側に振らせよう。","理想的な電圧計を直列につなぐと両方の抵抗で電圧降下がなくなり、上の 3 点はすべて 12 V。電流計に替えると一つ目は 4 W、二つ目は 8 W を消費する。プローブを逆にすると表示の符号が変わるが、消費電力は変わらない。",null);
    const r4=loaded&&first===0&&last===1?8/3:4;
    const r8=loaded&&first===1&&last===2?4:8;
    const I=12/(r4+r8),total=I+(loaded&&first===0&&last===2?1.5:0);
    const currents=[I*r4/4,I*r8/8,total],amps=currents[ring];
    const xs=[94,220,392],v=a?[12,I*r8,0]:[12,12,12];
    P(loaded?[[50,100],[435,100],[435,234],[50,234],[50,100]]:[[50,100],[435,100],[435,207],[250,207],[250,234],[50,234],[50,100]],dim,2);battery(50,150,"12 V");
    part(157,100,"4 Ω");part(307,100,u.final&&a&&p===1&&n===2&&(!loaded||ring===1)?"8 Ω":"R ?",mint);
    const selector=()=>[p,n,1-a];
    if(loaded){
      u.legacy("meter","直列計器の切替",selector,"tap");
      W(310,25,"Rᵥ = 8 Ω",blue,16);
      const x=[112,244,418][ring];
      for(const k of [112,244,418])L(k,87,k,113,dim,1.8);
      R(x-10,82,20,36,"none",gold,7);
      u.drag("ring","電流センサー",x,100,t=>[p,n,a,t<178?0:t<331?1:2],f(amps,3)+" A");
      part(336,207,"I  "+f(amps,3)+" A",gold,118);
    }else{
      R(259,186,82,42,bg,steel);
      L(360,188,360,226,steel,7);
      part(300,207,a?"A":"V",blue);
      u.tap("meter","直列計器の切替",360,207,selector);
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
      const label=k==="plus"?"赤端子":"黒端子";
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
        u.legacyTrace("pair","プローブを赤、黒の順に接続",439,33,pair);
        u.trace("connect","プローブを赤、黒の順に接続",439,33,pts=>[...pair(pts),ring]);
      }else u.trace("pair","プローブを赤、黒の順に接続",439,33,pair);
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
      d<=0?"電圧計は赤から黒の電位を引く。赤を高い電位につないでみよう。":p!==1?
      "元の回路では直列なので電力は抵抗に比例する。前回の負の読みから、どちらで消費電力が大きいか考えよう。":
      "合流後の電流センサーを、分岐点と抵抗の間に移そう。電圧が同じでも、どこでは計器に流れる電流も測られる？"];
    return [a===1&&d===8,"I = "+a+" A   ·   ΔV = "+reading+(a&&d!==null?"   ·   P = "+Math.abs(d)+" W":""),d===null?"プローブがきちんと接続されていない。右上のプローブ台から白い穴を2つ続けてなぞろう。":!a?"直列の計器が電流を止めていないか調べよう。":d<0?"端子の極性を入れ替えよう。":"隣り合う端子の電位差を比べよう。直列全体と抵抗 1 個では消費電力は同じ？"];
  });

lab("closed-circuit-emf","縦軸の切片を復元",
  "最後に記録した 2 点の電流を 1 A 以上離し、切片を動かして直線を両点に通す。次に試算用の抵抗を動かし、原点からの負荷線と近似直線が 1.60 A で交わるようにする。試算用の抵抗は測定用スライダーとは独立している。",
  "2 つの動作点で電池の端子電圧の直線が決まる。傾きは内部抵抗に負号をつけた値、電流ゼロでの切片は起電力だ。外付け抵抗の負荷線は原点を通る。交点では電池と抵抗がそれぞれ要求する端子電圧と電流が一致する。",
  [1,4,0,0],[["load",160,196],["save"],["fit",80,60],["line",450,72]],([i,b,j,k,resistance],u)=>{
    const overlay=u.final&&resistance!=null;
    if(u.final&&!overlay)u.archive?.("前の測定値を引き継ぐ。負荷の電流を変えて測定し直し、最後の 2 点を 1 A 以上離そう。左の切片を動かして直線を 2 点に通そう。","端子電圧を電流ゼロまで外挿すると起電力が分かり、傾きは内部抵抗の負の値となる。",null);
    const keep=(I,B,J,K)=>[I,B,J,K,...(resistance==null?[]:[resistance])];
    const v=q=>8-1.5*q,p=q=>[80+160*q,156-12*v(q)];
    cart(80,24,422,156);W(48,32,"V");W(445,157,"A");
    ticks(80,156,432,156,11,2);ticks(80,156,80,24,11,2);
    for(const y of [4,8])W(44,156-12*y,y,dim,13);
    for(const n of [0,1,2])W(80+160*n,174,n,dim,16);
    if(k){const end=overlay?2:Math.max(j,k),slope=(v(k)-b)/k,last=Math.min(end,slope>0?(12-b)/slope:slope<0?-b/slope:end);L(80,156-b*12,80+160*last,156-12*(b+slope*last),gold,2);}
    // Before fitting, compare the two actual samples. The challenge
    // pivots on the latest sample, so its residual is at the earlier one.
    const comparison=u.final?"近似値 − 実測値":"V₂ − V₁";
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
      u.drag("line","試算用の抵抗",450,156-24*r,(_,y)=>[i,b,j,k,rnd((156-y)/6,10,20)/4],r+" Ω");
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
    u.drag("fit","電流ゼロの切片",80,156-b*12,(x,y)=>keep(i,rnd((156-y)/12,2,11),j,k),b+" V");
    u.drag("load","負荷電流",80+160*i,207,x=>keep(rnd((x-80)/40,2,8)/4,b,j,k),i+" A");
    const save=()=>[i,b,k,i];
    if(u.final)u.btn("save","電圧を記録",()=>keep(i,b,k,i));
    else{
      u.btn("sample","電圧を記録",()=>[...save(),5]);
      u.legacy("save","電圧を記録",save,"btn");
    }
    if(overlay)return [Math.abs(j-k)>=1&&b===8&&working===1.6,
      "I "+i+" A · V "+f(v(i),3)+" V · ε ? "+b+" V · "+comparison+" "+(diff==null?"—":f(diff,3)+" V")+" · R "+resistance+" Ω · Iᵣ "+(working?f(working,3)+" A":"—"),
      Math.abs(j-k)<1?"負荷を大小に変えて十分離れた二点を記録しよう。":
      b!==8?"右側は試算用の抵抗だけを動かす。先に左の切片を調整して両方の測定点を直線に重ねよう。":
      "青い線の傾きが急なほど、同じ電流に高い電圧が必要だ。交点は左右どちらへ動く？"];
    return [j>0&&Math.abs(j-k)>=1&&b===8,"I = "+i+" A   ·   V = "+f(v(i),3)+" V   ·   ε ? "+b+" V"+(diff==null?"":"   ·   "+comparison+" = "+f(diff,3)+" V"),!j||Math.abs(j-k)<1?"負荷を大小に変えて十分離れた二点を記録しよう。":"直線を回すとき、最後に測った点は固定される。紫の線は予測値から先に測った値を引いた差。2 点の間隔を狭くすると、この差は大きくなる？小さくなる？"];
  });

lab("resistors","分流を調べて箱の中の回路を再現しよう",
  "1 目盛り 1 Ω、全 12 目盛りの抵抗線で回路を再現する。上端は負極につながっている。左クリップから A を通った電流を入れ、右クリップで負極へ戻す位置を選ぶ。電流が両側へ分かれるようにし、18 V をかけてクランプメーターの値と並列部分の電圧を比べよう。",
  "左クリップから流れ込む電流は、上端と右クリップを通って負極へ戻る。両経路の電圧は等しく、電流の比は抵抗の逆比になる。右クリップを左より上に動かすと、上端から右クリップまでの両端が等電位になり、電流は分かれなくなる。",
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
      u.legacy("clamp","直流クランプメーター",read);
      const old=(a,b)=>[...read(a,b).slice(0,4),4,0,1];
      if(wire===1)u.drag("sense","直流クランプメーター",x,y+21,old,loc?ids[loc-1]:"—");
      else{
        u.legacy("sense","直流クランプメーター",old);
        u.drag("pickup","直流クランプメーター",x,grip,(a,b)=>[...read(a,b).slice(0,4),7,0,2],
          (loc?ids[loc-1]:"2 本")+" · "+current+" A");
      }
      return [false,evidence+(loc?"":" · 2 本の電流の和 "+current+" A"),""];
    }
    if(!wire)u.archive?.("先ほどの測定値を基に三つの可変抵抗を調整し、箱の中の回路を再現します。18 V をかけて、全電流、各枝の電流、並列部分の電圧が元の回路と一致するか確かめます。紫色は元の記録です。調整時には電源が切れます。","上下の枝にはともに 6 V がかかり、電流の合計は 3 A です。直列の A には残りの 12 V がかかります。各部分の電圧をそこに流れる電流で割ると、A、B、C の抵抗は順に 4、3、6 Ω と求まります。",null);
    if(wire===1)u.archive?.("箱の中の回路を再現しよう。両端をつないだ 9 Ω の抵抗線は 1 区間 1 Ω。途中の接点から上下に電流が分かれる。接点と A を動かして 18 V につなぎ、測った電流と並列部分の電圧を再現できるかな？","上下の枝にはともに 6 V がかかり、電流の合計は 3 A です。直列の A には残りの 12 V がかかります。各部分の電圧をそこに流れる電流で割ると、A、B、C の抵抗は順に 4、3、6 Ω と求まります。",null);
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
      u.drag("brush","左クリップから給電",285,feed,(_,y)=>move(rnd((y-30)/13,1,11),n),"↓ "+b+" Ω");
      u.drag("returnTap","右クリップを負極へ",373,back,(_,y)=>move(b,rnd((y-30)/13,1,12)),"↓ "+n+" Ω");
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
      u.drag("fork","電流の分岐点",306,y,(_,t)=>{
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
    W(164,20,strip?"元の回路 U∥ 6 V":"U∥ 6 V",violet);
    if(!strip)W(wire?385:336,116,test?"U∥ "+f(V)+" V":"U∥  —",mint,wire?13:16);
    L(123,221,158,221,test?mint:bg,5);
    L(123,221,158,test?221:199,test?mint:gold,3);
    for(const x of [123,158])socket(x,221,gold,4);
    R(131,181,22,22,test?mint:steel,dim,6);
    u.tap("compare","通電して比較",142,192,test?null:()=>[loc,mask,a,b,c,1,...(wire?[wire]:[])]);
    const matched=amps.every((i,j)=>Math.abs(i-observed[j])<1e-6)&&Math.abs(V-6)<1e-6;
    const actual="A/B/C  "+amps.map(i=>f(i)).join(" / ")+" A · U∥ "+f(V)+" V";
    const taps=strip?" · 左 / 右クリップ "+b+" / "+(b+c)+" · A "+a+" Ω":"";
    return [!!test&&matched,strip?"元の回路 "+evidence+(test?" · 今回 "+actual:"")+taps:test?actual:evidence+" · "+[a,b,c].join(" / ")+" Ω",
      !split?(c===0?"両クリップが同じ位置にあり、抵抗線は短絡している。電流が通る抵抗は A だけだ。並列部分の電圧をもう一度測ってみよう。":"右クリップが左より上にあり、上端と右クリップの間に電位差がない。左クリップを 2 つの戻り口の間に移してみよう。"):
      !test?"A の電圧降下は電源電圧から並列部分の電圧を引いた値です。片方の枝の電流が不明なら、全電流からもう一方の電流を引いてみます。":
      Math.abs(I-3)>.001?"まず A にかかる電圧を調べます。電流はすべて A を通ってから二つに分かれます。":
      Math.abs(V-6)>.001?"全電流は同じでも並列部分の電圧が違います。直列の A にかかる電圧が元と同じか確かめます。":"合成抵抗は合っていますが、電流の分かれ方が違います。抵抗の小さい枝により多くの電流が流れます。"];
  });

lab("capacitor","フラッシュの予備充電",
  "A は先ほどの電荷を保ち、B は空。ともに 1 mF。左端で A を 8 V 以上に充電し、右端の可変抵抗を通して B に電荷を移す。1 秒ずつ進めるかタイマーを回し、最後に切り離して A を 5.1～5.4 V、B を 4 ± 0.2 V にする。",
  "同じ容量の 2 個のコンデンサーを抵抗だけでつなぐと、A と B の電圧の和は一定で、差は時定数 RC/2 で減衰する。電荷は保存されるが、電気エネルギーの一部は抵抗の熱に変わる。切り離したときの電荷がそれぞれに残る。",
  [0,0,0],[["c1"],["wind",371,105],["c2"],["couple",440,85],["wind",371,105],["c0"]],([v,m,h,seconds=0,b,r],u)=>{
    const pair=u.final&&b!=null;
    if(u.final&&!pair)u.archive?.("1 秒ずつ進めるか、右側のタイマーを半円に沿って 1 目盛り 1 秒で回す。空の 1 mF のコンデンサーを 1 kΩ で 8 V 以上まで充電し、2 kΩ で放電して 5.1～5.4 V で切り離そう。","充放電の速さはそれぞれの RC で決まる。回路を開くと理想コンデンサーの電圧は保たれる。",null);
    const state=(q,s,h,n=0)=>[q,s,h,n,...(pair?[m===2?b+(v-q):b,r]:b===-1?[-1]:[])];
    [240,82,398].forEach((x,i)=>{
      W(x,23,["OFF","10 V · 1 kΩ",pair?"B  ·  "+r+" kΩ":"0 V · 2 kΩ"][i],m===i?mint:dim);
      if(!u.final&&i===1){
        u.tap("charge","充電",x,59,()=>[v,1,h,0,-1]);
        u.legacy("c1","充電",()=>[v,1,h],"tap");
      }else u.tap("c"+i,pair&&i===2?"電荷を移す":["開放","充電","放電"][i],x,59,()=>state(v,i,h));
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
      u.drag("couple","移送用の抵抗",456,y,(_,y)=>[v,m,h,seconds,b,rnd((y-45)/10,2,8)/2],r+" kΩ");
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
    u.btn("sec","一秒進める",m?()=>state(step(v),m,Math.max(h,step(v))):null);
    u.drag("wind","タイマーは左端から",...clock(0),m?(a,b)=>{
      const d=[0,1,2,3].map(j=>{const [x,y]=clock(j);return Math.hypot(x-a,y-b);});
      const n=d.indexOf(Math.min(...d)),q=after(n);
      return n?state(q,m,Math.max(h,q),n):state(v,m,h);
    }:null,seconds+" s");
    if(pair)return [m===0&&h>=8&&v>=5.1&&v<=5.4&&Math.abs(b-4)<=.2,
      "A "+f(v,3)+" V · B "+f(b,3)+" V · ΣQ "+f(v+b,3)+" mC · Iₐ "+f(current,3)+" mA · Uₚ "+f(h)+" V",
      h<8?"A には前回の電荷が残っている。左端で充電するとき、B の電荷も増えるだろうか？":v+b<8.9?"電荷の合計が足りない。まず目標とする 2 つの電圧の和を見積もろう。":
      v+b>9.6?"電荷の合計が目標を超えた。A と B をつなぐだけで電荷の合計は減らせる？ 早めに充電を切り上げてみよう。":
      v<5.1||b>4.2?"B に移しすぎた。移す前に戻り、時間を短くするか抵抗を大きくしよう。":
      v>5.4||b<3.8?"移している間、A の電圧の減少と B の電圧の増加を比べよう。抵抗を変えると主に変わるのは速さと電荷の合計のどちらだろう？":"接点を開いて、今の電荷を両方のコンデンサーに保とう。"];
    return [m===0&&h>=8&&v>=5.1&&v<=5.4,"V = "+f(v)+" V   ·   Vₘₐₓ = "+f(h)+" V   ·   I = "+f(current)+" mA",h<8?"左の電源につなぎ、一秒ごとの増加を見よう。":v>5.4?"右側の放電経路に移ろう。":"保持電圧を確認し、必要なら再充電。"];
  });

lab("wheatstone","ブリッジの未知抵抗カートリッジ",
  "取り付けたカセットをそのまま使う。左端の接触子を動かすと、左の二つの抵抗を 21 目盛りの一様な抵抗線に交換できる。元の可変抵抗に戻してもよい。針をゼロに合わせ、右下の抵抗値を記入して検流計で確かめよう。",
  "針がゼロのとき、左右で下の抵抗と上の抵抗の比が等しい。一様な線では抵抗は長さに比例するから、接触子の上下の目盛りの比でも確かめられる。",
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
      u.drag("jockey","抵抗線の接触子",rail,y,(_,b)=>[r,pack,pred,tag,0,rnd((180-b)/8,1,20)],length?lower+" : "+upper:"—");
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
    u.drag("trim","左下の抵抗",30+24*(r-1),201,a=>{
      const q=1+rnd((a-30)/12,0,18)/2;
      return preview&&q!==r?[q,0,0,0,0]:[q,pack,pred,tag,!length&&q===r?checked:0];
    },r+" Ω");
    if(preview){
      R(282,187,177,31,steel,bg,8);
      L(306,201,430,201,bg,8);
      for(const a of [306,368,430])socket(a,201,blue,6);
      W(306,173,"A",blue);W(430,173,"B",blue);
      u.drag("lock","A か B を接続",pack===1?306:pack===2?430:368,201,a=>{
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
      u.drag("tag","抵抗値ラベル",286+18*tag,201,a=>[r,pack,pred,rnd((a-286)/18,0,10),0,...(length?[length]:[])],tag?tag+" Ω":"—");
      C(170,134,14,bg,checked&&tag===x&&nullAt?mint:steel);
      u.tap("check","検流計で確認",170,134,()=>[r,pack,pred,tag,1,...(length?[length]:[])]);
    }else{
      W(370,195,"Rₓ = ?",violet,20);
      W(370,220,"ΔV = Vₗ − Vᵣ",dim,16);
    }
    const trial="   ·   "+name+"   ΔV = "+v;
    const won=!!checked&&nullAt&&upper*tag===top*lower;
    const status=preview&&pack&&!forecast?"元の比と不一致":checked&&!nullAt?"針がゼロ以外":checked&&tag!==x?"ラベルを再確認":"";
    const readout=(length?"R↓ / R↑ = "+lower+" / "+upper:"R = "+r+" Ω")+trial+(u.final?"   ·   X = "+(tag||"?")+" Ω   ·   事前設定 "+pred+" Ω  "+volts(delta(pred)):"")+(status?"   ·   "+status:"");
    return [won,readout,!nullAt?d>0?"左の中点の電位が高い。左下の抵抗にかかる電圧を下げてみよう。":"左の中点の電位が低い。左下の抵抗にかかる電圧を上げてみよう。":
      "右の 2 行目を見よう。右上の抵抗に、左下と左上の抵抗の比を掛ける。接触子を動かすと左上も変わるよ。"];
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
lab("e-deflection","二段偏向の電子線",
  "2 番目のスリットを戻す。第 1 段を固定し、第 2 段で電子を通す。近い穴と遠いスクリーンは出口から極板 1 段の長さの ¼ と ¾ の位置にある。接線に沿って 2 つの窓を動かし、左の電子銃を押す。下向きを正として、各窓の許容差は上下 6 目盛り。",
  "両電場を通る時間は同じだ。等しい逆向きの偏向では鉛直速度だけが打ち消され、変位は残る。元の高さに戻るときには下向きの速度がある。電場を出た後は接線に沿って直進し、鉛直変位は飛行距離に比例する。出口からの高さの差を 2 つの窓で比べよう。",
  [0,0,0,0],[["gate"],["b",256,210],["near",370,150],["far",446,210],["fire"]],([a,b,open,j,p,q],u)=>{
    const targets=u.final&&q!=null;
    if(u.final&&!targets)u.archive?.("最初の偏向はそのままにしよう。2 番目のスリットを戻し、後半の偏向を調節して電子線を通す。電場を出た後の到達点を右の検出器で予想しよう。","二つの電場を通る時間は同じ。逆向きで同じ強さの偏向では鉛直速度がゼロになるだけで、変位は残る。元の高さに戻った電子には下向きの速度が残り、電場の外を接線方向に直進する。",null);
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
    if(!u.final)u.drag("a","第一段の偏向",104,60-a,(x,h)=>[10*rnd((60-h)/10,-2,4),b,open,0],"Δ₁ "+a);
    u.drag("b","第二段の偏向",256,120-b,(x,h)=>change(10*rnd((120-h)/10,-10,10),open),"Δ₂ "+b);
    u.tap("gate",open?"第 2 スリットを戻す":"第 2 スリットを外す",332,25,()=>change(b,1-open));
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
        u.drag(near?"near":"far",near?"手前のスリット":"奥の蛍光窓",x,y,(_,v)=>{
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
      u.tap("fire","電子を発射",19,120,passed?()=>[a,b,open,1,p,q]:null);
      const label=live?(!through?"手前で遮断":Math.abs(fy-q)<=6?"奥の窓に命中":"奥の窓から外れた"):passed?"発射可能":open?"第 2 スリットは外れている":"電子が通らない";
      return [live&&through&&Math.abs(fy-q)<=6,
        "Δ₁ "+a+" · Δ₂ "+b+" · y₁ "+p+" · y₂ "+q+" · "+label+
        (live?" · y "+f(point(end)[1]):""),
        !passed?open?"まず第 2 スリットを元に戻そう。":"第二段の初めには傾きがある。出口の向きに注目。":
        !live?"出口で元の高さに戻った。速度も水平だろうか？ 紫の矢印は出口での速度の向きだ。":
        !through?"手前の穴に注目。粒子が穴の下に当たったら、鉛直速度を小さく見積もったのか、大きく見積もったのか？":
        "手前の穴から出口までの距離は奥の窓の 3 分の 1。電場を出てからも加速度があるだろうか？"];
    }
    R(400,27,16,186,steel,dim);
    ticks(395,30,395,210,18,3);
    L(408,27,408,213,dim,2);
    for(let k=1;k<=3;k++){
      C(408,k*60,9,"none",k===j?gold:dim,2);
      W(426,k*60,k,k===j?gold:ink,14);
      const label=["","上を予測","中央を予測","下を予測"][k],old=()=>[a,b,open,k];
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
    const impact=event==="plate"?"第2区間の正極板に衝突":event==="first"?"第1スリットで遮られた":
      event==="second"?"第2スリットで遮られた":event==="outside"?"蛍光面の外に出た":
      slope===0?"水平に出射":slope<0?"斜め上に出射":"斜め下に出射";
    const result=event==="screen"?hit?" ✓":at[1]<j*60?" · 予測より上に到達":" · 予測より下に到達":"";
    return [!open&&hit,"Δ₁ = "+a+"   ·   Δ₂ = "+b+"   ·   "+impact+result,
      open?"まず第 2 スリットを元に戻そう。":event==="first"?"まず最初の上側の穴を通そう。":
      event==="plate"?"電子は正極板に引き寄せられる。第2区間で下向きに曲げて軌道を確かめよう。":
      event==="second"?"第二段の初めには傾きがある。出口の向きに注目。":"二つ目の穴での軌道の傾きを右へ延ばし、検出点を選ぼう。"];
  });
kit.studio.labs.get("e-deflection").flight=electronFlight;

lab("circuit-sandbox","一方の電球が消えたら、もう一方の電流は？",
  "点灯していた電球は残す。短絡した導線と切れた電球の代わりに 1 個ずつ電球を入れる。金色の 2 つのソケットから下段へドラッグ。4 種類それぞれに 2 個ある。3 個とも点灯させて合計 6 W にし、同じ全電流を別の分け方でも作ってみよう。",
  "3 つの枝には各 6 V かかる。必要な全電流から元の電球の電流を引き、残りを 2 個の電球に分ける。抵抗値を足しても並列の合成抵抗にはならない。",
  [0,7,0,-1,0,0],[["replace",97,204],["repair",303,204]],([route,m,both,j,installed,miss,second],u)=>{
    const dual=second!=null,stock=[12,16,24,48];
    if(u.final&&!dual)u.archive?.("先ほど切り離した電球のフィラメントが切れた。電球の横の電流バーと電流計から、不足する電力を考えよう。金色のソケットの接続子を下段の抵抗値に動かし、両方の電球をつけて合計消費電力を 6 W にしよう。交換中はその枝が自動的に切り離される。","並列の電球にはどちらも 6 V がかかります。1 A から点灯中の枝の電流を引くと、新しい電球に必要な電流が求まります。どちらの電球を切り離したかによって、選ぶべき予備の電球の抵抗も変わります。",null);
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
      u.trace("check","枝をたどって短絡を探す",56,30,points=>{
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
        route<0?"導線から外れている":"保護回路が作動中";
      W(240,212,read,route===2?mint:gold);
      return [false,read,""];
    }
    if(!u.final){
      const read=short?"保護回路が作動中":"I = "+amps+" A";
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
    if(dual)u.legacy("stock","交換用電球の選択端子",change);
    else u.drag("stock","交換用電球の選択端子",installed?x(Rnew):socketX,installed?200:132,change,installed?Rnew+" Ω":"—");
    spares.slice(0,4).forEach((v,i)=>{
      const inUse=installed&&i===j,target=inUse?[59+112*i,210]:[socketX,132];
      u.legacy("spare"+i,(inUse?"電球を外す":"予備の電球")+" "+v+" Ω",(a,b)=>{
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
        miss?"下段の電球台に合わせよう":second<0||!installed?"6 W を 6 V で割り、元の電球の電流を引こう。下段の各組には同じ電球が 2 個ずつある。":
        total>6?"新しい枝に電流が流れすぎた。抵抗の大きな電球に替え、どの電流の棒が短くなるか見よう。":
        "あとどれだけの電流が必要？ 同じ電球 2 個と別々の電球 2 個で同じ不足分を補えるだろうか？"];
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
    return [installed&&Math.abs(amps-1)<1e-6,(empty?"A   ":"B   ")+left+" A"+chosen+" · I = "+f(amps,3)+" A"+(miss?" · "+"下段の電球台に合わせよう":""),
      !installed?"目標の合計電力を 6 V で割り、点灯している電球の電流を引こう。さらに 6 V をその差で割ると何が求まる？":
      amps>1?"新しい電球に流れる電流が大きすぎる。端子をもっと抵抗の大きい電球に動かそう。左端の空き位置に戻すと電球が外れる。":"全電流が足りません。新しい電球に同じ 6 V がかかるなら、どの抵抗を選ぶともっと電流が流れますか。"];
  });

lab("kirchhoff","二つの節点の収支",
  "前回たまった電荷を引き継ぎます。上の 2 本はタップで反転し、左下から第 3 枝の電流を描きます。初めの 2 枠は各 0.5 秒で、両端の電荷を 0 に戻します。最後の 1 枠は 1 秒間、両端に電荷がたまらないようにします。",
  "前回は左に 3 C 余り、右は 3 C 不足しました。まず余った電荷を戻し、その後で両端の流入と流出を等しくします。電流と時間の積の和が同じなら、初めの 0.5 秒と次の 0.5 秒で補い合えます。",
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
        u.tap(key,i*i===25?"5 A を反転":"3 A を反転",324,y,()=>key==="a"?keep(-a,b):keep(a,-b));
      }
      if(first==null)u.legacy("flow","微調整用の電流を変える",x=>[a,b,rnd((x-240)/8,-12,12)/4]);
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
      u.trace("pulse","第 3 枝の電流 · 上が正",102,172,path=>{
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
        change?"上向きは左から右への電流です。最後の 1 秒は流入と流出を等しくするために、第 3 枝の向きを考えましょう。":
        "流入と流出をつり合わせるだけでは電荷は変わりません。前回たまった電荷を戻すには、初めの 2 枠で合計どれだけ余分に流せばよいでしょうか。"];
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
    u.tap("a","5 A を反転",324,55,()=>[-a,b,c]);
    u.tap("b","3 A を反転",324,112,()=>[a,-b,c]);
    for(let j=-12;j<=12;j++)L(240+8*j,169-(j%4?4:8),240+8*j,169+(j%4?4:8),dim,1.5);
    u.drag("flow","微調整用の電流を変える",240+8*c*4,169,x=>[a,b,rnd((x-240)/8,-12,12)/4]);
    return [!left,"I → = "+total+" A    ·    ΔQ₁ = "+left+" C    ΔQ₂ = "+(-left)+" C",
      "節点を 3 本の枝が結んでいる。左から右へ毎秒渡せる電荷を先に求め、打ち消し合う矢印を探そう。"];
  });

lab("meter-loading","二つの電圧計の値が同じなら、正しく測れた？",
  "左の図で電源を推定します。横に内部抵抗、縦に開放電圧をとり、両計器から別々に求めた電圧との差を各 0.2 V 以内にします。赤いプローブを右下のレンジ端子に挿し、半目盛を超え、振り切れず、開放電圧からの低下が 5% 未満になるようにします。",
  "2 台を並列につなぐと同じ端子電圧を測ります。単独では A に 2 mA、B に約 0.667 mA が流れ、電源の内部抵抗は 1.5 kΩ、開放電圧は 9 V と分かります。感度にレンジの電圧を掛けた値が計器の内部抵抗です。同じレンジなら内部抵抗の大きいほうが電流を取りません。",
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
      if(!used)for(const [a,label]of [[1,"A のみ"],[3,"並列接続"],[2,"B のみ"]])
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
      u.trace("wind","赤いプラグで巻き、端子に挿す",x,y,pts=>{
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
      for(const [d,Y,key,label]of [[1,38,"cw","右に 1 巻き"],[-1,202,"ccw","左に 1 巻き"]]){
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
      const issue=error===1?"磁心を横切らず、外周に沿って巻こう。":error===2?"最大 12 巻き。逆に回してほどこう。":
        !m?"プラグを A か B の赤い端子に挿そう。":m!==3&&!n?"電流は流れているが、巻き数はゼロだ。":"";
      // Keep 8 V / 12 kΩ exact. Rounding to 0.667 mA before multiplying
      // by three would make a real null appear to miss by 0.001 mA·turn.
      const current=m===3?"I(A) ≈ "+f(ia,3)+" mA · I(B) ≈ "+f(ib,3)+" mA · ΣI ≈ "+f(ia+ib,3)+" mA":
        m===1?"I(A) "+f(ia)+" mA":m===2?"I(B) 2/3 mA":"I 0 mA";
      const reading=m?(Math.abs(Number(f(signal))-signal)>1e-9?"≈ ":"")+signed(signal):"—";
      return [false,(issue?issue+" ":"")+(m===3?"A ∥ B "+fmt(v)+" · ":"")+saved+
        " · "+current+" · N "+(m?"":"≈ ")+signed(turns)+" · NI "+reading+" mA·巻"+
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
      for(const [n,x,txt] of [[1,85,"A のみ"],[3,240,"並列接続"],[2,395,"B のみ"]]){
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
      u.legacy("estimate","開放電圧の推定値",x=>{
        const g=4+rnd((x-38)/10,0,20)/2;return [0,mask,g,j,g===guess?test:0];
      });
      u.legacy("scale","3 台目の測定レンジ",x=>{
        const next=rnd((x-276)/34,0,5);return [0,mask,guess,next,next===j?test:0];
      });
      u.legacy("probe",test?"テスト棒を離す":"3 台目をつなぐ",()=>[0,mask,guess,j,1-test],"tap");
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
    u.drag("source","電源の推定 · 内部抵抗／開放電圧",X(rho),Y(guess),(x,y)=>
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
    u.drag("tip","赤プローブ · 上 2／下 4 kΩ/V",px,py,(x,y)=>{
      if(y<84)return [0,mask,guess,j,0,z,rho];
      if(x<260||x>462||y<135||y>229)return [0,mask,guess,j,test,z,rho];
      return [0,mask,guess,rnd((x-276)/34,0,5),1,y<182?2:4,rho];
    });
    const result=test?(ratio>1?"レンジ超過":read+" · "+f(100*ratio,1)+"%")+(match?"":" · "+"開放電圧の推定値を見直そう"):"—";
    return [test&&match&&accurate&&ratio>.5&&ratio<=1,(test&&match?"U₀ ≈ ":"U₀ ? ")+fmt(guess)+" · r ? "+f(rho)+" kΩ · A "+fmt(A)+" / B "+fmt(B)+" · "+range+" V / "+r+" kΩ · "+result,
      !test||!match?"各計器を単独でつないだ電流は U/R です。それぞれに選んだ内部抵抗を掛け、電圧降下を足し戻します。2 色の推定値が一致するのはいつですか。電圧感度にレンジの電圧を掛けた値が計器の内部抵抗です。":
      ratio>1?"測定範囲を超えました。レンジを上げて、指示値と開放電圧の推定値を比べます。":
      !accurate?"電圧計の内部抵抗がまだ小さく、つなぐだけで端子電圧が 5% 以上低下しています。":"負荷による影響は小さいものの、針が目盛の半分を超えていません。両方の条件を満たすレンジを探します。"];
  });

lab("electrostatic-shield","センサーを空洞に収める",
  "導体カバーを移して閉じ、正電荷を左右に移しても両方のプローブが電場ゼロを示すようにしよう。自由電子はどちらに引かれる？ 下のレールでセンサーを滑らせ、移す前と後で負の外壁を探そう。カバーを動かすか開けると記録は消える。",
  "もとの導体は電気的に中性。外の正電荷が近い壁に自由電子を引き寄せ、遠い壁は電子が不足する。両側の電荷分布が変わっても、閉じた空洞内に電荷がなければ内部の電場はどこでもゼロ。",
  [200,87,0,0,0],[["box",300,84],["seal"],["scan",188,206],["source"],["scan",412,206]],([x,y,m,k,h,p],u)=>{
    const old=p==null&&h!==0,scan=u.final&&!old;
    if(old)u.archive?.("二つのプローブを閉じた導体の中に入れよう。正電荷を外に置いて電場を調べ、反対側へ移してもう一度調べよう。両方とも 2 か所で電場ゼロが必要だ。カバーや扉を動かすと記録は消える。","閉じた導体の電荷のない空洞では静電平衡時の電場はゼロ。電荷も入れるとこの保証はない。",null);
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
    u.drag("box","導体を移動",x,y-61,(a,b)=>[rnd(a,137,u.phase===1?362:353),rnd(b+61,78,159),m,k,0]);
    u.tap("seal","扉を開閉",x+76,Math.max(17,y-70),()=>[x,y,1-m,k,0]);
    u.btn("source","正電荷を反対側へ",()=>[x,y,m,1-k,h,...(scan&&p!=null?[0]:[])]);
    if(scan){
      const valid=n===2&&m&&!q,near=k?1:-1,side=p||0;
      const pos=x+112*side,slot=y+61;
      L(x-112,slot,x+112,slot,gold,3);
      for(const d of [-1,1])C(x+112*d,slot,7,bg,gold,3);
      R(pos-15,slot-7,30,14,gold,bg,2);
      if(side)L(pos,slot-8,pos,slot-18,gold,4);
      u.drag("scan","外壁電荷センサー",pos,slot,(a)=>{
        const d=rnd((a-x)/148,-1,1);
        return [x,y,m,k,valid&&d===near?h|(1<<k):h,d];
      },side?(side<0?"L":"R"):"—");
      u.legacy("inspect","電場を調べる",valid?()=>[x,y,m,k,h|(1<<k)]:null,"btn");
      return [h===3,"電場ゼロの探針   "+(m&&!q?n:0)+"/2    "+(h&1?"L ✓":"L –")+"    "+(h&2?"R ✓":"R –")+"   σ "+(m&&!q&&side?(side===near?"−":"+ "):"…"),
        q?"正電荷をどちらの壁からも離そう。左右の電荷位置が両方とも外になるようにカバーを動かそう。":!valid?"両方の点を壁から離し、閉じて確認しよう。":side&&side!==near?"こちらは電子が不足している。電子を引き寄せる正電荷に近いのはどちらの壁？":h&(1<<k)?"カバーを動かさず、外の電荷だけを反対側へ移そう。もう一度内と外の値を比べよう。":"下のスライダーを電子が集まる側へ押し、両方のプローブが変化するか見よう。"];
    }
    u.btn("inspect","電場を調べる",n===2&&m&&!q?()=>[x,y,m,k,h|(1<<k)]:null);
    return [h===3,"電場ゼロの探針   "+(m&&!q?n:0)+"/2    "+(h&1?"L ✓":"L –")+"    "+(h&2?"R ✓":"R –"),q?"正電荷をどちらの壁からも離そう。左右の電荷位置が両方とも外になるようにカバーを動かそう。":m&&n===2?"電場を記録し、電荷を反対側にしてもう一度測ろう。":"両方の点を壁から離し、閉じて確認しよう。"];
  });

lab("rl-transient","コイルの逆電圧と残留電流",
  "切替時の電流を 0.80～0.90 A、逆電圧を常に 10.5 V 以下、100 ms 後の電流を 0.27 A 以下にする。点線に沿って接点を動かすと、電流が減ってから追加抵抗を入れられる。スイッチを押して記録しよう。",
  "電流は瞬時には変わらないが、コイルの電圧はすぐ反転する。切替時の逆電圧の大きさは I₀R で、その後の電流は I₀ exp(−Rt/L) に従う。抵抗を後から入れるときは区間ごとに計算し、2 回の切替時の逆電圧のうち大きいほうを採る。",
  [25,0,0,0,0,0,0,0,0,0],[["dt",358,149],["extra",202,211],["delay",383,83],["shunt"]],([tick,r,last,hold,total,voltage,residual,delay=0,saved=0,gate],u)=>{
    const probing=!u.final&&gate!==undefined;
    if(!u.final&&!probing)u.archive?.("10 V、10 Ω、1 H を直列に接続。時間カーソルを動かし、切り替え直前の電流を約 0.63 A にしよう。切替器を押して電圧の反転を観察し、0.1 s 後の電流 I₁ を記録する。",null,"電流ゼロから時定数に等しい時間がたつと、電流は定常値の約 63% に達する。切替器を押すと切り替えの直前、直後、0.1 s 後の状態を一度に記録できる。");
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
      u.legacy("shunt","切り替えて記録",capture,"tap");
      u.tap("record","切り替えて記録",114,34,()=>[tick,r,tick,i,10,-edge,i,0,0,0]);
    }else u.tap("shunt","切り替えて記録",114,34,capture);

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
      u.drag("delay","抵抗を入れる時刻",p,Math.round(q),(a,b)=>{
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
      u.drag("extra","環流経路の追加抵抗",66+34*r,211,a=>shift(tick,rnd((a-66)/17,0,20)/2),r+" Ω");
    }else if(probing){
      // The scope stores the discharge. Move a read cursor on that same
      // trace, including after a sparse pointer or a keyboard jump.
      if(captured){
        const limit=Math.min(20,40-last),at=t=>[x(last+t),y(tailAt(t))];
        const row=t=>[tick,r,last,hold,total,voltage,tailAt(t),0,0,t];
        L(x(last),y(.37*hold),x(last+limit),y(.37*hold),blue,1.5,true);
        u.drag("gate","減衰の読取カーソル",...at(gate),(a,b)=>{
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
    const status=!u.final||!captured||ok?"":last===u.prior[0]?.[2]&&total===10?"基準条件":!initial?"切替電流が範囲外":!peak?"逆電圧超過":"残留電流が多い";
    const reading=captured?setup+"   ·   I₀ = "+f(hold,3)+" A   Uₗ = +"+f(10*(1-hold),3)+" → "+record:
      setup+"   ·   I₀ = "+f(i,3)+" A"+(old?"   ·   前回 "+record:"");
    if(probing&&captured)return [false,
      "t = "+tick*10+" ms · I₀ = "+f(hold,3)+" A · Uₗ = +"+f(10*(1-hold),3)+" → "+f(voltage,3)+" V · Δt "+gate*10+" ms · I "+f(residual,3)+" A · I/I₀ "+f(residual/hold,3),""];
    return [ok,reading+(status?"   ·   "+status:""),!captured?
      "通電時間と追加抵抗を調整しよう。元の減衰曲線に沿って接点を動かし、抵抗をいつ入れるか決めてからスイッチを押す。":
      !initial?"まず切り替える時刻を調整しよう。緑の帯が電流の目標範囲。":
      !peak?"どちらの切替でも電流は瞬時には変わらない。それぞれの電流に切替後の合成抵抗を掛けると、どちらの逆電圧が大きい？":
      "残留電流と黄色の破線を比べよう。抵抗が大きいほど電流は早く減るが、切り替えた瞬間はどうなる？"];
  });

lab("diode-rectifier","ブリッジ整流器の故障表示灯",
  "封入したブリッジのダイオードが 1 本だけ逆向きだ。正負のピークを調べて短絡を探し、1 本を直して両ピークを再測定する。両半周期とも下向きに流れると平滑回路につながる。並列コンデンサーを調整し、定常時の最低電圧を 8 V 以上、電圧ゼロから起動したときの最大電流を 150 mA 以下にする。",
  "上段から負荷へ電流を送り、下段から負極へ戻す。50 Hz の入力を全波整流すると毎秒 100 回充電する。容量が大きいほどピーク間の放電はゆっくりになるが、初回の充電電流は大きくなる。理想ダイオード、ピーク 10 V の正弦波電源、1 kΩ の負荷を用いる。",
  [5,0,-1,-1,0,48,0],[["scan",336,213],["d1"],["scan",336,213],["bank",202,214]],([m,h,last,tag,archive,cursor=48,capacitance],u)=>{
    const bank=capacitance!==undefined;
    if(u.final&&!bank)u.archive?.("封入されたダイオードのうち一つが逆向きだ。下の正負のピークをなぞり、入力と R の波形を比べて短絡した列を見つけよう。一本を押して向きを直し、もう一周期測る。選び直すと前の一本は元に戻る。","上段は負荷の上端へ、下段は負極へ電流を導く。短絡した段で1本だけ電流を逆に通すダイオードがある。修理後も両方の半周期を測り、負荷を流れる電流の向きがそろったことを確かめる。",null);
    // A bit means input -> output. A direct path across one row bypasses
    // the resistor. Only the presently tested half-cycle energizes the leads.
    const inspect=(mask,j)=>{
      const on=i=>!!(mask&(1<<i)),direct=k=>on(j+k)&&!on(1-j+k);
      const top=direct(0),bottom=direct(2);
      const dir=top||bottom?0:on(j)&&!on(3-j)?1:on(j+2)&&!on(1-j)?-1:0;
      return {top,bottom,dir,color:top||bottom?red:dir>0?mint:dir<0?blue:gold,
        result:top&&bottom?"両段短絡":top?"上段短絡":bottom?"下段短絡":dir>0?"I ↓":dir<0?"I ↑":"開放"};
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
      u.drag("bank","並列の平滑コンデンサー",50+3.8*c,214,x=>[m,h,last,tag,archive,cursor,5*rnd((x-50)/19,0,20)],c+" µF");
      return [pass,"D"+(tag+1)+" · A＋ ↓ / B＋ ↓ · C "+c+" µF · Vₘᵢₙ "+f(valley,3)+" V · Iₚ "+f(peak,2)+" mA"+"   ·   修理前 "+read(archive,3),
        peak>150?"負荷電圧は平らになったが、初回の充電電流が大きすぎる。白い目盛りと電流の棒を比べ、電圧の谷も支えられる容量を探そう。":
        "灰色は平滑前の全波出力、緑はコンデンサーを並列につないだ後の定常電圧。ピーク間の最低点と 8 V の目盛りを比べよう。"];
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
      u.trace("scan","交流波形のカーソル",cursor,213,points=>[...sweep(points),0]);
      if(!u.final)u.legacyTrace("phase","交流波形のカーソル",cursor,213,sweep);
    }else u.trace("phase","交流波形のカーソル",cursor,213,sweep);
    const log=(trial?"仮修理 D"+(tag+1)+"   ":"")+read(m,h)+(trial?"   ·   修理前 "+read(archive,3):"");
    return [!!trial&&ready,log,!archive?"カーソルがピークを通ると、その半周期の導通状態が記録される。A＋、B＋を別々に押してもよい。光っているのは最後に測った経路だよ。":
      !trial?"短絡電流は正極から同じ段を横切る。先ほどの透明なブリッジと向きが逆なのはどの1本だろう？":
      h!==3?"修理前の記録と比べよう。向きを変えるたびに、正負のピークをどちらも測り直す。":
      m===0||m===15?"短絡は消えたが、どちらの半周期も電流が流れない。同じ段のもう1本に注目しよう。":
      "短絡の表示灯に注目。電流は上段で入力端子から負荷に集まり、下段で負荷から左右の端子へ戻る。"];
  });

lab("semiconductor-led","二色の直列点灯",
  "60°C で各 LED の電圧降下が 0.08 V 減ります。下段の銅線の抵抗は 16% 増え、上段の合金はほぼ一定です。接点で材質と抵抗値を選び、電源を調節して 20°C と 60°C で 9～12 mA、高温時の直列抵抗の消費電力を 8 mW 以下にします。",
  "温度が上がると直列抵抗にかかる電圧が増えます。銅線は抵抗も増えるため、室温で同じ抵抗値の合金に比べ、高温での電流が小さくなります。線材を替えて元の電源を使う方法と、電源を調節して発熱を抑える方法があります。",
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
      u.trace("sweepLED","両極性の試験レバー",240,190,points=>{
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
        u.legacy("flat"+j,j?"緑の短い端子":"赤の短い端子",(x,y)=>
          [Math.abs(x-(228+j*140))<=22&&Math.abs(y-114)<=33?1<<j:0,100,q]);
      }
      const plus=pos?"+"+volts(pos)+"  "+ir+" mA":"+ —",minus=neg?"−"+volts(neg)+"  "+ig+" mA":"− —";
      const result=!last?"両側とも未測定":
        last>0?ir?"赤は点灯、緑は逆方向":"赤は順方向でも 2 V 以下、緑は逆方向":
        ig?"緑は点灯、赤は逆方向":"緑は順方向でも 2.4 V 以下、赤は逆方向";
      const drop=last?" · |Uᵣ| = "+volts(on):"";
      return [false,last?plus+"    "+minus+" · "+result+drop:result,""];
    }
    if(!u.phase)u.archive?.("電源の正極から回路をたどろう。短い端子を反対側の穴に差し替えて、最初の LED を順方向にし、2 個目だけが電流を遮るようにしよう。なぜ両方とも光らない？",null,
      "記号の棒と黒い平面が、短い端子のある陰極を示す。電流が流れるときは長い端子から短い端子へ向かうよ。");
    // Use integer millivolts before dividing, including both temperature shifts.
    const rh=r*(material?1.16:1);
    const i=m===3?(100*q-4400)/r:0,hot=m===3?(100*q-4240)/rh:0,heat=hot*hot*rh/1000;
    const withWire=(m,r,q)=>[m,r,q,...(material==null?[]:[material])];
    R(105,65,316,90,"none",dim);battery(105,106,"");W(105,44,q/10+" V",ink,16);
    if(u.final){
      L(40,45,40,189,steel,5);
      for(let j=0;j<10;j++)L(34,45+j*16,46,45+j*16,dim);
      u.drag("supply","安定化電源",40,45+16*(55-q),(_,y)=>withWire(m,r,rnd(55-(y-45)/16,46,55)));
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
      u.drag("flat"+j,j?"緑の短い端子":"赤の短い端子",a+33*s,114,(x,y)=>{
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
      if(material==null)u.legacy("limit","制限抵抗",x=>[m,rnd((x-70)/15,4,20)*5,q]);
      u.drag("wire","電流制限線 · 合金／銅",70+3*r,material?218:183,(x,y)=>[m,rnd((x-70)/15,4,20)*5,q,y>200?1:0]);
    }else if(u.phase){
      W(90,201,"20 Ω",dim,16);W(425,201,"100 Ω",dim,16);
      L(130,201,370,201,steel,5);
      for(let j=0;j<=16;j++)L(130+15*j,195,130+15*j,207,dim);
      u.drag("limit","制限抵抗",70+3*r,201,x=>[m,rnd((x-70)/15,4,20)*5,q]);
    }
    const reading="20°C  "+f(i)+" mA"+(!u.phase?(m&1?m&2?" · 両方とも順方向":" · 緑が逆方向":" · 赤が逆方向"):"")+(u.final?"    60°C  "+f(hot)+" mA    Pᵣ = "+f(heat)+" mW":"");
    return [i>=9&&i<=12&&hot>=9&&hot<=12&&heat<=8,reading+(u.final?" · R "+r+" → "+f(rh,1)+" Ω":""),
      !i?"正極から負極へたどり、逆向きのランプを探そう。":
      heat>8?"抵抗の消費電力は電流と抵抗にかかる電圧の積。明るさを保ちながらこの電圧を下げられるかな。":
      "電源を固定し、抵抗を変えて二つの温度での電流を比べよう。先に範囲を外れるのはどちらかな。"];
  });

lab("oscilloscope","遅延回路で二つの音を分ける",
  "低音に周波数が 2 倍、振幅が半分の高音が混ざり、コピー B は 8 割に減衰する。画面の中央線で基本波と高調波を分けて見られる。右のつまみを回して遅延、半径方向に動かして利得を調整。B の極性も反転できる。Σ と Δ にそれぞれ一音だけ残し、ヘッドホンには低音だけを送ろう。",
  "低音の半周期だけ遅らせると、低音は逆位相になるが、高音はちょうど1周期遅れる。複製信号の振幅を元に戻すと、二つの音は別々の出力で打ち消される。複製信号の極性を反転すれば出力が入れ替わる。",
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
      u.drag("cursorA","上の時間カーソル A",x(a),51,z=>[rnd((z-40)/50,0,8),b,d,g,pol,jack],a+" ms");
      u.drag("cursorB","下の時間カーソル B",x(b),185,z=>[a,rnd((z-40)/50,0,8),d,g,pol,jack],b+" ms");
      W(240,20,"1 ms / div",dim,16);
      return [false,"A = "+a+" ms   B = "+b+" ms   Δt = "+(b-a)+" ms",
        "どちらも右上がりで中心線を通る点を選ぼう。"];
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
      u.tap(j?"phonesD":"phonesS",j?"ヘッドホンを差出力 Δ に接続":"ヘッドホンを和出力 Σ に接続",26,h,()=>[a,b,d,g,pol,s,split]);
    }
    u.tap("harmonics",split?"合成波に戻す":"基本波と高調波を分ける",151,101,()=>[a,b,d,g,pol,jack,1-split]);
    W(211,101,split?"f | 2f":"f + 2f",ink,15);
    P(path(20,v=>at(110,217,12,Math.PI*(1+v))),gold,3);
    for(const i of [-1,1])R(107+11*i,214,6,12,gold);
    W(146,217,jack===1?"Σ":jack===-1?"Δ":"—",gold,18);
    W(226,217,pol>0?"B +":"B −",violet,17);
    u.tap("polarity","複製信号の配線を反転",268,217,()=>[a,b,d,g,-pol,jack,split]);
    const q=(n,r)=>at(394,114,r,n*tau/16-Math.PI/2),radius=12+10*g;
    for(let j=6;j>=1;j--)C(394,114,12+10*j,"none",j===g?violet:steel,1.5);
    for(let j=0;j<16;j++)L(...q(j,65),...q(j,72),dim,j%4?1:3);
    L(394,114,...q(d,radius),blue,3);C(394,114,4,blue);
    W(394,18,"T = "+T+" ms",mint);W(394,216,"G × "+g/4,violet);
    u.drag("phase","角度で遅延、半径で利得を調整",...q(d,radius),(x,y)=>
      [a,b,(Math.round(Math.atan2(x-394,114-y)*16/tau)+16)%16,rnd((Math.hypot(x-394,y-114)-12)/10,1,6),pol,jack,split],f(T*d/16)+" ms ×"+g/4);
    const pair=j=>f(lows[j])+" / "+f(highs[j]);
    return [!!jack&&clean(jack===1?0:1),"Δt "+f(T*d/16)+" ms · G "+g/4+(pol>0?" · B +":" · B −")+(split?" · f | 2f":" · f + 2f")+" · 低音／高音の振幅 · Σ "+pair(0)+" · Δ "+pair(1)+" · ヘッドホン "+(jack===1?"Σ":jack===-1?"Δ":"—"),
      !clean(0)&&!clean(1)?g!==5?"二つの出力の低音の振幅を比べよう。減衰した複製信号を増幅して元の波と同じ振幅にできるかな？":
      "遅延を変えて、どちらの出力で低音の振幅がゼロになるか見よう。その間に高音は何周期進むかな？":
      "同じ時間に繰り返す回数が少ないのはどちらの波形？ その出力にヘッドホンをつないでみよう。"];
  });

lab("electrostatic-induction","未知の電荷を打ち消す相手を探す",
  "帯電棒と接地線で、右の試料を中和できる電荷を A に与えよう。青い矢印は直前の操作で電子が導線を移動した向き。棒を離し、接地を切った状態で A のプラグをドラッグして両方をつなぎ、すべての箔を閉じよう。",
  "正の棒を近づけると電子が上の球に移り、負の箔は閉じ始め、正の箔はさらに開く。接地時の ΔQ と開き角を比べよう。接地を先に切って棒を離すと、棒とは反対の電荷が残る。2 台をつなぐと全電荷を等分する。",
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
      u.legacy("rod","帯電棒の距離調整台",(_,a)=>[rnd((a-19)/16,0,3),0,0,1,0,0,0,0,0]);
      u.legacy("earth","接地スイッチ",()=>[0,1,0,1,0,0,0,0,0],"tap");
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
      u.trace("compare","正の棒で両方を調べ、符号の札に置く",...at(j,note),pts=>{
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
        " · B₊ "+recorded(first)+" · C₊ "+recorded(second)+" · 予想 "+(note?sample+" "+sign(note):"—"),""];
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
      u.drag("rod","正の棒をどちらかの上へ",x,y,a=>[0,0,0,1,rnd((a-240)/114,-1,1),target,0,0],j?sample:"—");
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
      u.trace("induce","上下に棒を動かす。右で接地、左で切る",...grip,move);
      u.drag("approach","帯電棒の距離調整台",66,y,(_,a)=>move([grip,[X(g),Y(rnd((a-19)/16,0,3))]]),"p "+p);
      u.tap("ground","接地スイッチ",36,146,()=>move([grip,[X(1-g),Y(p)]]));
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
        " · 中性 "+keep(first)+" · 棒を離した後 "+keep(second),""];
    }
    if(!link){
      u.drag("rod","帯電棒の距離調整台",66,y,(_,a)=>{
        const h=rnd((a-19)/16,0,3);
        return [h,g,g?-s*h:q,s,j,target,0,0,g?-s*h-q:0];
      },"p "+p);
      u.tap("earth","接地スイッチ",36,146,()=>[p,1-g,g?q:-s*p,s,j,target,0,0,g?0:-s*p-q]);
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
      u.tap("swap","反対の極性の棒に交換",249,44,()=>[p,g,g?s*p:q,-s,j,target,0,0,g?s*p-q:0]);
      u.drag("lead","右の検電器にプラグを接続",190,98,(a,b)=>{
        const miss=Math.hypot(a-322,b-98)>32?1:g||p?2:0;
        return [p,g,q,s,j,target,+!miss,miss];
      });
    }else{
      L(190,98,322,98,mint,5);
      R(238,155,38,33,bg,steel,6);
      W(257,142,"↺",ink,19);
      u.tap("fresh","同じ条件の検電器で再試行",257,172,()=>[0,0,0,s,j,target,0,0]);
    }
    const info=err===1?"右の端子に合わせる":err===2?"接地を外し、棒を遠ざける":link?"接続後":"接続前";
    const charge=link?"":("A "+sign(q)+" · "+(g?"GND":"OFF")+ " · p "+(p?sign(s)+p:"0")+" · ");
    const record=prediction?" · B₊ "+degrees(kept[9])+" · C₊ "+degrees(kept[10])+
      " · 予想 "+sample+" "+sign(prediction)+(link&&!shared?" · 中和で確認 "+sample+" "+sign(-q):""):"";
    return [!!link&&shared===0,charge+sample+"  "+info+" "+degrees(link?shared:target)+" · A "+degrees(local)+change+record,
      link?"金箔がまだ開いている。同じ条件の検電器でつなぐ前の開き角を比べて、どちらの棒で帯電させればよいか考え直そう。":
      g?"接地したまま棒を遠ざけると、電荷は接地線を通って戻れる。どちらを先に行うとよいかな。":
      "正の棒を近づけたときの開き角を思い出そう。金箔から電子が上の球へ移ると、金箔の正味の電荷の大きさは増えたかな、減ったかな。"];
  });

lab("electric-heating","三秒の熱スタンプ",
  "今度は半秒ずつ通電する。ヘッドを動かして紙の円に入るたびに半秒加熱。止まっていても加熱は続かない。3 秒間で計 18 J、両端に同じ濃さの印を付け、中央はより濃くしよう。",
  "抵抗が同じなら、発熱量は電圧の二乗と通電時間の積に比例する。3 秒を二つの電圧にどう配分するかで総熱量が決まり、ヘッドの経路で各マスへの配分が変わる。",
  [0,0,0,0,0],[["scan3",110,151,370,151,240,151],["scan6",240,151],["scan6",240,151]],([n,a,b,c,miss,swept=0,...order],u)=>{
    const q=[a,b,c],sum=a+b+c;
    // Prior three-stamp sheets keep their one-second contacts.
    const pulses=u.final&&(swept||!n&&!miss),limit=pulses?6:3;
    if(u.final&&!pulses)u.archive?.("二つのこてはどちらも 3 Ω。マスまで動かすと 1 秒通電し、重ねると熱量が加算される。3 回で計 18 J、両端は同じ濃さで中央をそれより濃くしよう。",
      "1 秒間の発熱量は電圧の 2 乗に比例する。強いこての 1 回と弱いこての 4 回は同じ濃さでも、かかる時間が違う。",null);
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
      if(!pulses)u.drag(k,v+" V "+"こて",x,33,n===3?null:stamp,v+" V");
      else{
        if(!swept)u.legacy(k,v+" V "+"こて",stamp);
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
    u.btn("clear","紙を交換",n||miss?()=>[0,0,0,0,0]:null);
    return [n===limit&&sum===18&&a===c&&b>a&&a>0,"Q = "+sum+" J   ·   "+(pulses?n/2:n)+" s   ·   "+q.join(" / ")+" J",
      miss?"上のこてを紙のマスに入れると発熱する。":
      pulses?sum>18?"熱量を超えたので紙を交換しよう。前の紙を見て、強い印の半秒分は弱い印の何回分か計算できるかな？":n===6?"総熱量から各ヘッドの使用時間を確認し、紙の端の文字から通ったマスを確かめよう。":"一列なぞると中央にも印が付くよ。通りたくないマスは紙の外を回って避けられる。":
      n===3?"各マスの熱量を比べ、紙を交換して強いこての場所を変えてみよう。":
      "同じ場所に重ねると、ほかのマスを押す時間が足りなくなるかもしれない。"];
  });

lab("household-circuit","三枠の電力計画",
  "2 回路の上限は各 10 A。表示値は他の負荷です。プラグを開始枠にドラッグ。3 枠目の次は 1 枠目です。A は連続 2 枠、B は 1 枠。C は急速加熱で最初 5 A、続く 2 枠は各 2 A。どう組めば遮断されませんか。組めたら、6 枠のうち電流が最大の枠をタップしてください。",
  "同じ回路の電流は加算されます。先ほどの A と B だけで 10 A を超えました。C は平均 3 A でも最初は 5 A。A に 6 A を 2 枠連続で供給できる回路を探し、C のピークと B をずらします。2 通りの組み方があります。プラグを動かすたびに最大電流の枠は変わるので、組み終えてから測ります。",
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
        u.drag("plug"+label,["A · 2 枠連続","B · 1 枠","C · 急速加熱 3 枠"][j],116,y,move(false));
        u.legacy("timer"+label,label,move(true));
        if(!m){
          u.legacy("a"+j,label,()=>[1<<j],"tap");
          u.legacy("cam"+j,label+" · "+profile[j].length+" 目盛り引く",(x,t)=>{
            if(x<214||x>448||Math.abs(t-(55+64*j))>31)return [0];
            const start=rnd((x-252)/76,0,2);
            const next=[0,1,2].map(h=>(h-start+3)%3<profile[j].length?1<<j:0);
            while(!next.at(-1))next.pop();
            return [1<<j,...next];
          });
        }
      }
      if(!m){
        u.legacy("next","一枠確定",null,"btn");u.legacy("undo","一枠戻す",null,"btn");
      }
      for(let h=0;h<3;h++)W(245+92*h,16,h+1,ink,16);
      for(let n=0;n<6;n++){
        const x=245+92*(n%3),y=n<3?74:176,a=loads[n],c=a>10?red:a===10?gold:mint;
        if(!(n%3))W(191,y,n?"II":"I",ink,17);
        R(x-41,y-44,82,88,bg,c,9);
        W(x,y-26,a+" A",c,18);
        u.tap("read"+n,(n<3?"I":"II")+"·"+(n%3+1)+" 測定",x,y,()=>[-1,...pos,n+1]);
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
        occupied===3&&trip<0?read?"この枠は 6 枠の中で電流が最大ですが、10 A 以内です。":
          probe?"測った枠は最大電流ではありません。6 つの値を比べて、最大の枠をタップしてください。":
          "計画は安全です。6 枠のうち電流が最大の枠をタップして、10 A まであとどれだけか測ります。":
        trip<0?"上下の回路には別々の遮断器があります。同じ段で連続して 6 A を足せる枠はどこですか。左に戻すとプラグを抜けます。":
        lit[trip]&4?"赤枠に C があります。急速加熱の開始枠や回路を変えると、後の 2 枠にも各 2 A の余裕がありますか。":
        "赤枠はこの時間帯に流れる予定の電流です。別の回路の余裕と比べたり、同じ回路の使用時間をずらしたりしてください。"];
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
        u.drag("cam"+j,"ABC"[j]+" · "+count+" 目盛り引く",197,y,(x,t)=>{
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
    u.btn("next","一枠確定",i&&i<=10&&q.length<3?()=>[m,...q,m]:null);
    u.btn("undo","一枠戻す",q.length?()=>[m,...q.slice(0,-1)]:null);
    return [ok,"I = "+i+" A   ·   "+q.filter(Boolean).length+"/3"+(u.final&&i>10?" · 過負荷、予定は変更なし":""),
      i>10?"赤は試した組み合わせ。別の機器のピンを動かして、負荷が大きな機器の時間帯をずらそう。":"上段は各コマの合計電流。ピンの上の金色の点は連続して動くコマ数で、3 コマ目の次は最初に戻る。"];
  });

lab("rlc-resonance","側波帯を通し、隣の局を抑える",
  "先ほど測った側に隣の局を加えます。青い誘電体をコンデンサーに差し込み、ピークを 1590 Hz（±20 Hz）に合わせます。直列抵抗で緑の両側波帯の電力は各 50% 以上、赤の隣接局は 10% 以下にします。基準は今回の共振電力です。",
  "入力電圧が同じなら、抵抗で消費する電力の比は電流の振幅比の 2 乗になる。半電力点での電圧と電流の位相差は ±45°。直列回路のピーク位置は LC で決まり、帯域幅は R/(2πL) になる。狭すぎると側波帯まで削られ、広すぎると隣の局の信号も通ってしまう。",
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
      u.drag("level","振幅の目盛り",29,y(level),(_,b)=>{
        const next=ticks.reduce((v,t)=>Math.abs(b-y(t/100))<Math.abs(b-y(v/100))?t:v);
        return [n,r,next,hz];
      });
      u.drag("probe","掃引信号発生器",h,213,p=>[n,r,k,850+10*rnd((p-68)/2,0,180)]);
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
    if(!cap)u.legacy("c","容量切替",()=>[(n+1)%3,r,k,hz],"tap");
    u.drag("blade","コンデンサーの誘電体",tip,23,x=>[n,r,k,hz,(68+rnd((x-236)*82/216,0,82))/100]);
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
    u.drag("r","直列抵抗",44+12*r,213,p=>[n,rnd((p-44)/12,2,28),k,hz,...(cap?[cap]:[])]);
    const tuned=Math.abs(p-1590)<=20,keep=Math.min(power[0],power[1])>=.5,block=power[2]<=.1;
    return [tuned&&keep&&block,"C "+c+" μF · R "+r+" Ω · Δf "+f(gap,1)+" Hz · "+signals.map((h,j)=>h+" Hz "+f(100*power[j],1)+"%").join(" / "),
      !tuned?"青いピークと金色の搬送波の線を比べます。深く差し込むほど静電容量が増えます。ピークはどちらへ移りますか。":
      !keep?"少なくとも一方の側波帯が半電力の線を下回っている。二つの交点の間を少し広げ、赤い棒の変化を見よう。":"隣の局が白い目印を超えている。両方の側波帯を保ちながら、帯域幅を狭めてみよう。"];
  });

lab("voltage-divider","暗くなると点く照明",
  "5 目盛りまで遮ると点灯し、2 目盛りに戻るまで消えない常夜灯を作ろう。薄雲でちらつかないように上下の抵抗を入れ替え、抵抗値を選んでつまみで比較器のヒステリシスを調節。遮光板を往復させ、点灯と消灯の位置を記録しよう。回路を変えたら測り直そう。",
  "比較器には 2 つのしきい値がある。3 V に設定値を足した電圧を超えると点灯し、引いた電圧を下回ると消灯する。その間は直前の状態を保つ。同じ遮光量でも往きと帰りでランプの状態が変わる。",
  [0,4,0,0],[["swap"],["band",204,146],["r",181,206],["sweep",407,127],["sweep",279,127]],([s,r,j,prev,w,light,lit,dimmed],u)=>{
    const live=u.final&&w!=null;
    if(u.final&&!live)u.archive?.("上下の抵抗を入れ替え、固定抵抗を調節しよう。4 目盛り隠したときは 3 V ちょうどで消灯、さらに右へ 1 目盛り動かすと点灯させよう。","比較器は電圧を読み取るだけで、常夜灯の電源は別にある。光センサーを遮ると抵抗が増える。下側に入れると、遮光板を右に動かすほど出力電圧は高くなる。",null);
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
      u.legacy("shade","遮光板を動かす",move);
      u.drag("sweep","遮光板を動かす",263+j*16,127,x=>[...move(x),1,0,-1,-1],j+" / 12");
    }else if(live){
      L(162,146,246,146,steel,5);
      for(let i=0;i<=4;i++)L(162+21*i,138,162+21*i,154,dim,2);
      W(204,173,"±"+w/10+" V",gold,15);
      u.drag("band","比較器のヒステリシス調節",141+21*w,146,x=>reset(s,r,rnd((x-141)/21,1,5)),"±"+w/10+" V");
      for(const [n,c] of [[lit,mint],[dimmed,violet]])if(n>=0)R(257+16*n,c===mint?51:108,12,9,c,bg,2);
      u.drag("sweep","遮光板を動かす",263+j*16,127,x=>{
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
    }else u.drag("shade","遮光板を動かす",263+j*16,127,move,j+" / 12");
    if(u.final){
      L(198,30,198,61,steel,5);L(181,46,215,46,steel,5);
      u.tap("swap","上下交換",198,46,()=>live?reset(1-s,r,w):[1-s,r,j,0]);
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
      u.drag("r","固定抵抗",21+r*32,206,x=>live?reset(s,rnd((x-21)/32,1,9),w):[s,rnd((x-21)/32,1,9),j,0],r+" kΩ");
    }
    if(live){
      const mark=x=>x<0?"—":x;
      return [s&&lit===5&&dimmed===2,
        f(v,3)+" V · "+(on?"ON":"OFF")+" · "+f(3-w/10)+" / "+f(3+w/10)+" V · ON "+mark(lit)+" · OFF "+mark(dimmed),
        !s?"暗くすると逆に早く消えてしまう。遮光したとき、下側の抵抗の電圧は上がるべき？ 下がるべき？":
        lit<0||dimmed<0?"遮光板を往復させ、2 つのしきい値を通過しよう。点灯と消灯の位置は遮光板の上下に残る。":
        dimmed>2?"戻すとすぐに消えてしまう。しきい値の間隔を広げ、点灯と消灯の印がどう離れるか見よう。":
        "しきい値の間隔を固定し、上側の抵抗だけを変えよう。もう一度往復すると、2 つの印は同じ向きに動く？"];
    }
    return [s&&r===6&&prev===3&&j===5&&on,(prev?f(prev)+" → ":"")+f(v)+" V    ·    "+(on?"ON":"OFF"),
      !s?"出力は下側の電圧だ。光センサーにかかる電圧を見よう。":
      j===4&&v===3?"抵抗を保ち、覆いを右へもう 1 目盛り進めよう。":
      "まず覆いを 4 目盛りにし、固定抵抗を決めよう。最後に覆いを動かし、二つの値を残そう。"];
  });

// Each trial starts with an empty capacitor. Both switch positions use
// the same time constant. A comparator lights at V >= threshold.
function doublePress(rc,gap){
  const decay=Math.exp(-1/rc),first=9*(1-decay),left=first*Math.exp(-gap/rc);
  return [first,left,first+decay*left];
}
lab("rc-timer","素早く二度押したときだけ光るランプ",
  "毎回 0 V から始め、9 V を 1 秒ずつ 2 回つなぐ。τ としきい値を調節し、間隔 0.5～1 秒では 2 回目だけ点灯、2～3 秒では両方とも消灯させよう。試すと第 2 ピークに輪が残る。両区間で最も失敗しやすい間隔を測ろう。設定を変えたら再測定。",
  "残留電圧が低いほど第 2 ピークも低い。速い連打で必ず点灯するには、しきい値はその区間の最低ピーク以下。遅い連打で消灯を保つには、最高ピークよりも高くする。2 列の記録には各区間の測定結果で最も失敗しやすい 1 件ずつが残る。",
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
    u.drag("gap","2 回目の開始位置",x(until),36,a=>adjust(rc,rnd((a-108)/15,2,12)/4),gap+" s");
    L(88,207,278,207,steel,5);
    for(let j=0;j<=10;j++)L(88+j*19,201,88+j*19,213,dim);
    W(40,211,"τ / s",mint);
    for(let j=0;j<=2;j++)W(88+76*j,231,j+1,dim,13);
    W(322,211,rc+" s",mint,15);
    u.drag("rc","時定数",88+76*(rc-1),207,a=>adjust(1+rnd((a-88)/19,0,10)/4,gap),rc+" s");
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
      u.tap("hold","残留電圧を記録",x(until),y(rem),()=>[rc,gap,gap,level,0]);
      return [false,read+" · ① "+(held?held+" s / "+f(saved)+" V":"—")+" · ② "+f(rem)+" V","隣り合う目盛りで残留電圧を比べよう。"];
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
    const status=n=>["—","消灯","2回目に点灯","1回目に点灯"][n];
    const color=n=>[dim,blue,mint,red][n];
    W(398,71,threshold+" V",gold,16);
    for(let j=0;j<3;j++)C(382+j*16,88,3,j===level?gold:steel);
    u.tap("level","点灯しきい値を切り替え",449,72,()=>[rc,gap,0,(level+1)%3,0]);
    for(const [i,t] of hardest.entries()){
      const n=t?measured(t):0;
      W(403,116+33*i,t?t+" s":i?"2–3":"0.5–1",dim,14);
      W(448,116+33*i,["—","○","②","①"][n],color(n),19);
    }
    L(379,167,461,167,steel);
    bulb(398,195,measured(gap)>1,!measured(gap)?dim:result===3?red:gold);
    u.tap("test","二度押しを試して記録",449,195,()=>[rc,gap,0,level,seen|(1<<(4*gap-2))]);
    const passed=short===2&&long===1;
    const trace=t=>t?t+" s "+f(doublePress(rc,t)[2],3)+" V "+status(measured(t)):"—";
    return [passed,read+" · しきい値 "+threshold+" V · 今回 "+status(measured(gap))+" · 0.5–1 s  "+trace(hardest[0])+" · 2–3 s  "+trace(hardest[1]),
      !measured(gap)?"曲線は予測。試し押しをして初めて記録される。輪の高さと金色のしきい値の線を比べよう。":
      result===3?"1回目でしきい値を超えた。しきい値を上げる？ それともコンデンサーの充電を遅くする？":
      short===1?"短い間隔でも2回目のピークがしきい値に届かない。しきい値か時定数を変えたら両方とも測り直そう。":
      long===2?"長い間隔でも点灯した。2回目のピークを両方の試行で比べると、どのしきい値で区別できるかな？":
      "短い間隔では残留電圧が最も低い場合を、長い間隔では最も高い場合を選び、同じ設定で両方を試そう。"];
  });

lab("electrolysis","めっき回転台で比べる2種類の電気量",
  "A、B の面積は 1、3 cm² で、銅は 3、1 単位付いている。銅の総量を保って同じ厚さにしよう。交互にめっきするほか、待機中の試料を左の銅電極と交換できる。電源を流れた電気量を比べてみよう。",
  "厚さは単位面積あたりの銅の量で決まる。二つの試料を同じ槽につなぐと、同じ電流で一方の銅が溶け、もう一方に銅が付く。電源に 300 C 流すと両方で 300 C ずつ反応する。別々に操作したときと何が違う？",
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
      u.drag("pair","対極を交換",pair?52:337,pair?103:217,(x,y)=>{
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
    W(61,217,s>0?"銅めっき":"めっき除去",gold,16);
    C(254,61,13,bg,gold);
    u.tap("pol","極性反転",133,34,()=>[i,-s,qa,qb,absA,absB,...mode()]);
    u.tap("plate","回転台で交換",254,61,()=>[1-i,s,qa,qb,absA,absB,...mode()]);
    u.tap("step","300 C 流す",243,217,can?()=>{
      const qaStep=i?-pair*s:s,qbStep=i?s:-pair*s;
      return [i,s,qa+300*qaStep,qb+300*qbStep,absA+300*Math.abs(qaStep),absB+300*Math.abs(qbStep),...mode(pair,shared+300*pair)];
    }:null);
    const won=a+b===4&&3*a===b;
    // At 0.1 mg precision, 296.2 + 98.7 and 197.4 + 197.4 appear unequal.
    // Two decimal places preserve the sum for all six possible doses.
    const readout=active+(s>0?" 銅めっき":" めっき除去")+"   ·   A "+f(a*dose,2)+" mg ("+signed(qa)+" C)   B "+f(b*dose,2)+" mg ("+signed(qb)+" C)   ·   ΣQ = "+signed(q)+" C   Σ|Q| = "+(absA+absB)+" C"+(u.final?"   電源 "+pass+" C":"");
    // Unlike the coating, the charge counter cannot be reversed. Tell a
    // student how to restore the comparison if the 600 C budget was spent.
    const status=!u.final&&absB?"「一つ戻す」で B の通電前まで戻ろう。":
      !u.final&&pass>600?"600 C を超えた。「一つ戻す」で振り返ろう。":
      !u.final&&pass===600?qa?"600 C 流れても質量が元に戻っていない。「一つ戻す」でやり直そう。":"質量が元に戻った":
      !can&&pair?"一方の銅膜が限界に達した":!can?s>0?"厚さの上限":"銅の層なし":won&&u.final&&pass>1200?"節約可能 "+(pass-1200)+" C":won&&u.final&&pass>600?"同じ槽なら電気量をさらに減らせる":"";
    return [won,readout+(status?"   ·   "+status:""),!can?"加工物を替えるか極性を反転しよう。下地は反応せず、銅は1枚につき最大6単位まで。":
      pair&&q?"同じ槽では銅の総量は変わらない。総量を変えるには左の試料を右下に戻して銅電極に換えよう。":
      q?"両方の加工物の電気量を符号付きで足してみよう。増えた銅はどこから来た？ 減った銅はどこへ行った？":
      "300 C で約 98.72 mg の銅が移る。断面図を比べよう。同じ質量の銅が違う広さの面に分布しても、厚さは同じかな？"];
  });

lab("bode-low-pass","録音機のフィルター選び",
  "独立した低域通過モジュールを直列につなぎ、5 kHz まで録音。100 Hz で −1 dB 以上、5 kHz で −32 dB 以下にする。再生ヘッドで新しい半電力点（−3 ± 0.4 dB）を探そう。紫の線は前のテープだ。",
  "各段を分離すると利得の積はデシベルでは和になる。低音の保持と高音の抑制を両方検査する。",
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
    u.drag("wind","テープを巻いて録音",reel,60,a=>{
      const x=clamp(a>=400?413:a,67,413),stop=Math.max(end,x);
      return [m,j,u.final?(stop>67?1:0)|(stop===413?2:0):0,stop,x];
    },f(hz(reel),0)+" Hz");
    const maximum=10*Math.floor((hz(end)+1e-7)/10);
    u.drag("head","再生ヘッド",p,203,end>67?x=>[m,Math.min(maximum,nearest(x)),k,end,reel]:null,end>67?j+" Hz":"—");
    if(prior)L(px(prior[1]),182,px(prior[1]),193,violet,3);
    if(u.final){
      for(const [x,b,ok] of [[40,1,bass],[440,2,treble]])W(x,203,k&b?(ok?"✓":"×"):"?",k&b?(ok?mint:red):dim);
      u.legacyTrace("tone","試験周波数",p,203,pts=>[m,nearest(pts[pts.length-1][0]),
        k|(pts.some(([x])=>x<=82)?1:0)|(pts.some(([x])=>x>=398)?2:0)]);
    }else u.legacy("tone","試験周波数",x=>[m,nearest(x),0]);
    const side=(b,t)=>k&b?f(gain(t))+" dB":"—";
    if(end===67)return [false,"REC —   ·   P/P₀ —","テープを巻いて録音し、録音できた周波数帯を再生しよう。"];
    const tape=end>67?"   ·   REC ≤ "+Math.round(hz(end))+" Hz":"";
    const pair=!u.final&&end>=271?"   ·   200 Hz "+f(100*10**(gain(200)/10),1)+"%   1 kHz "+f(100*10**(gain(1000)/10),1)+"%":"";
    return [k===3&&bass&&treble&&Math.abs(g+3)<=.4,h+" Hz   ·   "+f(g)+" dB"+(u.final?"   ·   100 Hz "+side(1,100)+"   5 kHz "+side(2,5000):"")+tape+pair,
      k&1&&!bass?"低音の損失が大きい。遮断周波数の最も低い段を外そう。":
      k&2&&!treble?"高音がまだ強い。もう 1 段加えたときに低音がどれだけ残るか調べよう。":
      k===3?"紫の目印と比べよう。再生ヘッドを動かし、電力計の針が中央を指す周波数を探そう。":
      "モジュールを換えると録音をやり直す。上のカーソルか左リールの取っ手を終点まで動かし、下のヘッドで再生しよう。"];
  });

lab("wire-resistivity","一回の切断で分流器を作る",
  "今度ははさみが 2 本。長さ 10 m の線を残さず使い、1 本 1 m 以上で 3 本に切って並列につなごう。どれか 1 本に全電流の半分、ほかの 2 本には残りを等分。合成抵抗は 2 Ω にしよう。",
  "3 本の両端の電圧は等しく、電流は長さに反比例する。まず 2 本を同じ長さにして、3 本目をどれだけの長さにすればその 2 本分の電流が流れるか考えよう。太さを変えると、分流比と合成抵抗のどちらが変わる？",
  [5,0,0],[["cut2",276,88],["cut",132,80],["g0"],["press"]],([l,g,m,b],u)=>{
    const triple=u.final&&b!=null;
    if(u.final&&!triple)u.archive?.("10 m の合金線を選び、はさみを動かして二本に切り並列につなぐ。合成抵抗を 1.60 Ω、電流比を 4 対 1 にする。","断面積が同じなら抵抗比と長さの比は等しい。短い線に多くの電流が流れ、合成抵抗は短い線の抵抗より小さい。",null);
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
      u.drag("cut","1 本目のはさみ",x,80,X=>[rnd((X-60)/36,1,b-1),g,0,b],l+" m");
      u.drag("cut2","2 本目のはさみ",z,80,X=>[l,g,0,rnd((X-60)/36,l+1,9)],b+" m");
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
      u.tap("press","切って並列接続",436,173,()=>[l,g,1,b]);
      const ok=shares.slice().sort((a,b)=>b-a).every((q,i)=>Math.abs(q-(i ? .25 : .5))<1e-8);
      return [!!m&&ok&&Math.abs(1/sum-2)<1e-8,lengths.join(" + ")+" m · "+a+" mm²"+(m?" · R "+f(1/sum,3)+" Ω · "+shares.map(t=>f(t*100,1)).join(" / ")+" %":""),
        !m?"2 か所の切り口と線の太さを決めてから、右の接点で 3 本を並列につなごう。":ok?"電流の比は合っている。半分に切ったときのことを思い出そう。どの線に替えれば合成抵抗が増える？":"どの 2 本が等分する？ 同じ電圧なら、長さを半分にした線の電流は何倍になる？"];
    }
    L(60,80,x,80,gold,7*Math.sqrt(a));L(x,80,420,80,blue,7*Math.sqrt(a));
    for(const d of [-1,1]){
      C(x+d*14,108,7,bg,red);
      L(x+d*11,102,x,86,dim,3);
      L(x,86,x-d*(m?4:15),68,ink,2);
    }
    u.drag("cut","はさみを動かす",x,80,b=>[rnd((b-60)/36,1,9),g,0],l+" m");
    for(let j=0;j<3;j++){
      const y=116+44*j;C(48,y,5*2**(j/2),g===j?gold:dim);
      u.tap("g"+j,[.5,1,2][j]+" mm²",82,y,()=>[l,j,0]);
    }
    // The relay closes the two branches on the same bus bars. The
    // coloured portions are resistive wire, grey portions are leads.
    L(380,169,430,169,steel,4);C(430,169,21,"none",m?mint:gold,3);
    if(u.phase===1){
      u.legacy("join","切って並列接続",()=>[l,g,1],"tap");
      u.tap("press","切って並列接続",430,169,()=>[l,g,1,7]);
    }else u.tap("join","切って並列接続",430,169,()=>[l,g,1]);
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
    return [!!m&&i===4&&Math.abs(r*h/(r+h)-1.6)<.001,m?"R = "+f(r*h/(r+h))+" Ω    I   "+f(i)+" ∶ 1":l+" m  +  "+(10-l)+" m",i===4?"切断位置を保とう。太い線なら両方の抵抗が下がる。":"まず長さの比を決め、次に断面積を見よう。"];
  });

lab("resistance-vs-temperature","冷却ファンの両端試験",
  "温浴でファンを起動し、氷浴で止めます。センサーは交換できます。ON と OFF の接点を別々に動かします。ON が左なら低電流で、右なら高電流で起動します。温浴と氷浴からそれぞれ別の一筆で室温に戻り、どちらでも直前の状態を保ちます。順序は問いません。",
  "加熱で電流が減る A では低電流で、増える B では高電流で起動します。どちらも室温の電流を起動と停止のしきい値の間に置くと、同じ電流でも 2 つの状態を保てます。",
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
        W(55,68,"開始時 "+25*(origin>>1)+"°C",dim,14);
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
        u.legacy("sensor","センサー交換",()=>reset(1-p,t),"tap");
        u.legacy("threshold","起動と停止のしきい値を同時に調整",a=>reset(p,rnd((a-10)/12,10,26)));
      }
      const trial=(type,a,b)=>{
        const direction=a<b?-1:1;
        return [type,1,+(direction*(amps(1,type)-a/10)>=0),0,t,direction,a,b];
      };
      const from=Math.round(start*10),to=Math.round(stop*10),x0=v=>130+(v-19)*5.5;
      u.tap("plug","センサー交換",87,36,()=>trial(1-p,from,to));
      for(const [row,y,v,col] of [[0,23,from,mint],[1,80,to,gold]]){
        L(130,y,350,y,steel,4);
        for(let j=0;j<=40;j++)L(130+5.5*j,y-6,130+5.5*j,y+(j%5?1:6),dim,1.2);
        L(x0(v)-4,y,x0(v)+4,y,col,8);
        u.drag(row?"dropOut":"pullIn",row?"OFF · 停止接点":"ON · 起動接点",x0(v),y,x=>{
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
      u.legacyTrace("dip","センサーを水槽の中心に通す",x(h),160,sweep(false));
      u.trace("bathPath","センサーを水槽の中心に通す",x(h),160,sweep(true));
    }else u.trace("dip","センサーを水槽の中心に通す",x(h),160,sweep(false));
    // A displayed equality can imply a switch that never occurred. Keep
    // the usual precision unless rounding changes the indicated contact.
    const current=amps(h),contact=i=>sign*(i-start)>=0?1:sign*(i-stop)<=0?-1:0;
    let digits=2,shown=f(current);
    while(digits<6&&contact(+shown)!==contact(current))shown=f(current,++digits);
    const limits=(sign>0?"ON ≥ ":"ON ≤ ")+f(start,1)+(sign>0?" · OFF ≤ ":" · OFF ≥ ")+f(stop,1)+" mA";
    const sample=r=>25*(r>>1)+"°C "+f(amps(r>>1))+" mA "+(r&1?"ON":"OFF");
    const read=u.final?"I = "+shown+" mA    "+(on?"ON":"OFF")+" · "+limits+" · 25°C   ON "+(log&1?"✓":"—")+"   OFF "+(log&2?"✓":"—"):
      (reference?"開始時 "+sample(origin)+" · ":"")+tape.map(sample).join(" → ")+" · "+limits;
    const hot=sign*(amps(2)-start)>=0,cold=sign*(amps(0)-stop)<=0;
    const inside=sign*(amps(1)-start)<0&&sign*(amps(1)-stop)>0;
    const won=h===1&&log===3&&(mode?hot&&cold&&inside:p&&!on);
    return [won,read,
      start===stop?"接点が重なり、状態を保つ区間がありません。離してみましょう。":
      sign*(amps(2)-amps(0))<0?"両端の浴で電流を比べます。温浴で電流が小さいとき、ON は OFF のどちら側に置きますか。":
      !inside?"室温の電流を起動と停止のしきい値の間に置きます。設定を変えると試運転の記録が消えます。":
      !hot||!cold?"両端の浴を確認してください。温浴では起動、氷浴では停止のしきい値を越える必要があります。":
      "同じセンサーで中央に戻ったときの電流とファンの動きを比べよう。戻り方は別々の一筆にします。"];
  });

lab("equipotential-mapping","プローブで等電位線を描く",
  "B の 2 本の針を回し、電位差を 0.4 V 以下にすると、接線の向きが破線で現れる。直線での最大値を参考に円弧定規の中点を動かすか、A から B までなぞり、経路全体を 6 ± 0.6 V に保とう。先に経路を描いてもよい。",
  "二本の針が正電荷から等距離なら等電位で、結ぶ線は半径に垂直な B の接線方向を示す。弧全体で等電位を保つには進む向きを変え続ける必要がある。",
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
      u.drag("angle","B の二本の針を回す",...arm(1,65),(x,y)=>[lo,hi,arrived,straight,10*Math.round(Math.atan2(y-124,x-365)*18/Math.PI),...trace],a+"°");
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
    u.trace("sweep","A から B へ探針を動かす",...start,measure);
    if(u.final){
      // A circular guide of adjustable sagitta, pinned at both ends.
      // The same finite-width segments are tested as on a freehand sweep.
      const x=mid??212;
      R(x-8,113,16,14,steel,mint,3);
      u.drag("bow","円弧定規の中点",Math.round(x),120,p=>{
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
      !zero?"B の両側の赤と青の針先から正電荷までの距離を比べよう。どう回せば等電位になる？":
      !arrived?"B の近くで破線に沿うように弧を描き、レール上の Vₘ と直線での最大値を比べてみよう。自由になぞるときは B の円内で指を離す。":600/lo>6.6?
      "最大電圧が範囲を超えた。正電荷に近づくと電圧は高くなるので、外側にふくらませよう。":
      "最低電圧が低すぎる。正電荷から離れすぎたところを探そう。"];
  });

lab("electric-potential","高電位を経由する仕事の収支",
  "山頂 C を通り、+2 μC を 2 台に分ける。同じ経路を 1 拍で 1 駅ずつ進み、下りではすぐにエネルギーを回収する。2 台目の出発を遅らせ、どの瞬間でも蓄えるエネルギーの合計が前の最大値以内で、E 到着時の正味の外力の仕事がゼロになるようにしよう。",
  "出発点と終点は等電位で、正味の仕事はどちらもゼロ。各区間を等速で進み電位は線形に変わるため、合計が最大になるのは駅に着く瞬間のどこかだ。片方が下る間に他方が上れば、回収したエネルギーをすぐに使える。",
  [0,0,0,10],[["move",142,103,240,51,328,129,408,177],["release",240,152]],([j,peak,bad,n,...log],u)=>{
    // Slow, independent trips. Returned work is available again on the
    // next trip, so the energy bank is rated for the larger peak, not their sum.
    const limit=u.prior[0]?.[1]??6,one=peak*n/10,two=peak-one;
    const linked=log[0]===-1,lag=linked?log[1]:0,route=linked?log.slice(2):log;
    if(u.final&&!linked)u.archive?.("今度は頂上 C を通る。先ほど測った最大の蓄積エネルギーが供給の上限だ。下の分配器で +2 μC を二回に分けて同じ道をたどろう。下りで毎回回収し、E に着いたときの外力の仕事を二回の合計でゼロにする。",
      "どちらも始点と終点は等電位で、正味の仕事は同じ。山頂経由では一時的に蓄えるエネルギーが大きい。電荷を分ければ一回目に回収した分を二回目に使える。",null);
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
      u.drag("divide","二回分の電荷を分ける",126+n*23,213,x=>[j,peak,bad,rnd((x-126)/23,0,10),...gate,...route],n/5+" / "+(10-n)/5+" μC");
      if(linked){
        L(158,152,322,152,steel,5);
        for(let i=0;i<=4;i++){
          const x=158+41*i;socket(x,152,blue,4);W(x,174,i,dim,13);
        }
        u.drag("release","2 台目の遅れ（拍）",158+41*lag,152,x=>[j,peak,bad,n,-1,rnd((x-158)/41,0,4),...route],"Δt = "+lag);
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
    if(u.final)u.trace("move","道に沿って正電荷を運ぶ",...pts[0],travel);
    else{
      u.legacyTrace("move","道に沿って正電荷を運ぶ",...pts[0],travel);
      u.trace("pilot","道に沿って正電荷を運ぶ",...pts[0],points=>{
        const result=travel(points);
        result[3]=-1;
        return result;
      });
    }
    const itinerary=route.slice(-8).map(t=>"ABCDE"[t]).join(" → ");
    const read=u.final?"W₁,₂ "+f(one)+" / "+f(two)+" μJ   ·   ≤ "+limit+" μJ":itinerary+"  Wₘₐₓ = "+peak+" μJ";
    const joint=linked?"   Δt "+lag+"   ·   Wₘₐₓ("+beat+") = "+f(combined,1)+" μJ":"";
    return [!bad&&j===4&&peak===10&&viable,read+joint+(bad?"   ×":"")+"   ΣW = "+work(j)+" μJ",
      bad?"電荷が線路を外れたか、駅を通り損ねた。A から灰色の線路に沿って描き直し、E で止まろう。":
      j!==4||peak!==10?"A から C を経て E へ進む軌道を描こう。二本の目盛りに各回で必要な最大の仕事が記録される。":
      linked&&combined>limit?"二つの輪は合計が最大のときの位置だよ。両方とも高ければ出発をずらそう。1 台だけで上限を超えるなら、その電荷を減らしてみよう。":
      "白線を越えた方は必要なエネルギーが多い。電荷をもう一方に移し、二つのピークが上限以内になるか比べよう。"];
  });

lab("parallel-plate-capacitor","おもりの行程は 1 mm",
  "電源を切る間隔を決め、糸の溝を選んでおもりを載せよう。前回の 4 mm までゆっくり引く。おもりは 1 mm までしか下がらない。手で補う力を ±0.10 mN 以内にして両方の糸の移動距離を比べよう。",
  "電源を切ると電荷と引力が一定になる。極板側の半径は 10 mm。おもり側の半径を大きくすると引く力も増すが、極板を同じ距離だけ動かすのに必要な落下距離も増す。理想的な輪軸では両側の仕事が等しい。",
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
      u.legacy("gap","極板間隔",x=>[rnd((x-108)/20,2,5),1,8,1,3]);
      u.drag("charge","極板間隔と重なりの本数",a,b,(i,j)=>{
        const gap=rnd((i-70)/15,4,10)/2,overlap=rnd((j-47)/7,2,12);
        return [gap,1,2*overlap/gap,0,0,0,r,0,overlap];
      },f(d)+" mm · "+bands+"/12");
      return [false,"Q = "+f(charge)+" μC   U = "+f(2*charge)+" μJ   F = "+f(force)+" mN",
        Math.abs(charge-4)>.001?"向かい合う帯の本数に注目。間隔を広げた後、電荷を元に戻すには重なりをどう変えますか。":"電気量は同じです。右図で引力と金色の破線を比べてから、極板の間隔を確認します。"];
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
      u.drag("gap","極板間隔",x,170,previous);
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
      u.drag("disconnect","切断時の極板間隔",p(cut),211,x=>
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
      u.drag("hoist","糸を掛け替える",track(r),153,x=>setup(cut,6+rnd((x-254)/19,0,10),mass),"R "+r+" mm");
      for(const [i,t] of [1,2,4].entries()){
        const x=267+i*80;
        R(x-32,193,64,44,mass&t?steel:bg,mass&t?gold:dim,6);
        W(x,228,t+" mN",mass&t?gold:ink,13);
        if(mass&t)C(x-21,207,3.5,t===4?gold:t===2?blue:red);
        u.tap("load"+t,"おもりの着脱"+" "+t+" mN",x,207,()=>setup(cut,r,mass^t));
      }
      return [!!cut&&!limit&&Math.abs(residual)<=.1+1e-9,
        "d₀ "+(cut?cut:"—")+" → "+f(d,3)+" mm · Q "+f(Q)+" μC · "+mass+" mN × "+r+"/10"+
        (cut?" · ↓ "+f(down,3)+" mm · ΔF "+f(residual,3)+" mN · W "+f(mass*down,3)+" μJ · ΔU "+f(force*w,3)+" μJ":""),
        !cut?"まず遮断ストッパーを置こう。接点が開いた後も電池から電荷が流れ込むだろうか？":limit?"おもりが先に底に着いた。溝の半径を小さくするか、電源を切る位置を変えて残りの移動距離を短くしよう。":residual>0?"両側の力のモーメントを比べよう。外向きに力を補うなら、おもりを増やすか半径を大きくしよう。":"おもりの引く力が引力より大きい。おもりを減らすか小さな溝に掛け、仕事がどう変わるか見よう。"];
    }
    if(u.final&&cut==null){
      u.legacy("gap","極板間隔",a=>[rnd((a-108)/20,2,5),m,q,w,h]);
      u.legacy("open","電池の接続切替",()=>[d,1-m,Q,w,h],"tap");
      u.legacy("work","仕事の面積を囲む",(a,b)=>[d,m,q,rnd((a-256)/60,1,3),rnd((180-b)/12,1,12)]);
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
      u.drag("cutClip","電源遮断ストッパー",stop?pos(stop):33,211,x=>run(x<48?0:2+rnd((x-64)/24,0,6)/2,d,h));
      const start=stop||2,right=old&&!m?2+w:d,span=Math.max(0,right-start),tx=X(start-2);
      if(span&&h)R(tx,Y(h),60*span,12*h,steel,gold,0);
      for(let n=6;n<60*span;n+=12)L(tx+n,Y(h)+4,tx+n,177,dim,1,true);
      P(path(48,t=>[X(t*(prev-2)),Y(32/(2+t*(prev-2))**2)]),violet,2.4);
      C(X(prev-2),Y(32/prev**2),5,bg,violet,2);
      if(stop){
        C(tx,Y(32/stop**2),4,gold);
        L(tx,Y(32/stop**2),tx,180,gold,1.5,true);
      }
      u.drag("balance","クランプの終点とおもりの張力",X(right-2),Y(h),(a,b)=>
        run(stop,2+rnd((a-256)/6,0,30)/10,rnd((180-b)/1.2,0,120)/10));
      const residual=e/d-h,delta=(d-start)*e/d;
      const balanced=!m&&stop<prev&&d>stop&&Math.abs(d-prev)<=.1+1e-9&&Math.abs(residual)<=.2+1e-9;
      const won=old?!m&&Q===8&&d===4&&w===2&&h===8:balanced;
      if(!m&&won)L(tx,Y(e/d),X(d-2),Y(e/d),mint,3);
      const read="d₀ "+(stop?f(stop):"—")+" → "+d+" mm · Q "+f(Q)+" μC · F* "+f(h)+" mN"+
        (m?"":" · W* "+f(h*span)+" μJ · ΔU "+f(delta)+" μJ · ΔF "+f(residual)+" mN");
      return [won,read,
        !stop||stop>=prev?"左下のストッパーで電源を切る位置を決めます。紫の終点を探し、それより小さい極板間隔に取り付けましょう。":
        m||d<=start?"まだストッパーを通過していません。右の図の終点を間隔の大きい方へ移します。":
        Math.abs(d-prev)>.1+1e-9?"色面の右端を前回の極板間隔に合わせましょう。":
        residual>0?"まだ外向きに引く必要があります。おもりの張力を増やし、色面の仕事と蓄積エネルギーの増加を比べます。":
        "内向きに押す必要があります。おもりの張力を減らし、色面の仕事と蓄積エネルギーの増加を比べます。"];
    }
    // F = U/d in this ideal parallel-plate model, in mN for µJ and mm.
    P(path(48,t=>[X(3*t),Y(m?32/(2+3*t)**2:Q*Q/8)]),mint,3);
    L(X(d-2),40,X(d-2),180,dim,2,true);
    C(X(d-2),Y(e/d),4,mint,bg,1.4);
    const label="Q = "+f(Q)+" μC   U = "+f(e)+" μJ   F = "+f(e/d)+" mN";
    return [false,label,"引力と極板間隔を比べましょう。"];
  });

lab("triboelectric","摩擦で正負一対の電荷を作る",
  "中性の材料に替え、X と Y をこすって 2 球の電荷を等量で逆符号にしよう。各球は 3 nC 以上、布 2 枚の合計はゼロ。下のクリップでつなぐ球を選び、中央の連結棒で電荷を等分できる。2 通りの方法を探そう。",
  "X をこすると、スライダーにつないだ球は電子を受け取り、Y では失う。連結棒を閉じると全電荷を 2 球で等分する。開いたままクリップを移せば、元の球の電荷は残る。布 2 枚と 2 球の全電荷は常にゼロ。",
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
      u.drag("clip","スライダーを A か B につなぐ",grip,175,x=>[a,b,m,d,l,nx,ny,0,+(x>=328)],clip?"B":"A");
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
      u.tap("link","金属球をつなぐ・離す",328,112,()=>m?[a,b,0,d,l,nx,ny,0,clip]:[(a+b)/2,(a+b)/2,1,d,l,nx,ny,0,clip]);
    }
    W(327,25,"Σq   "+signed(a+b+cloth[0]+cloth[1])+" nC",ink);
    W(326,50,"X + Y   "+signed(cloth[0]+cloth[1])+" nC",mint,15);
    if(u.final&&!m&&a!==b){
      const avg=(a+b)/2;
      W(328,142,"½ Σ",violet,14);
      W(328,158,signed(avg),violet,14);
    }
    W(327,226,m?"A ↔ B":"A   /   B",dim,14);
    u.trace("rub","布をこすり、端で横に移る",cx,cy,points=>{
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
    const notes=err?"上端か下端で横に移動しよう":known?"Δ(A+B)   X −2 / Y +3 nC":"Δ(A+B)   X "+(nx?"−2":"—")+" / Y "+(ny?"+3":"—")+" nC";
    return [a+b===0&&Math.abs(a)>=3,"A "+signed(a)+" · B "+signed(b)+" nC · X + Y "+signed(cloth[0]+cloth[1])+" nC · "+notes+(u.final?(m?" · A ↔ B":clip?" · → B":" · → A"):""),
      m?"接続中は 2 球で等分する。どの時点で片方の電荷を保つとよい？":
      Math.min(Math.abs(a),Math.abs(b))<3?"布ごとに 1 回で移る電荷を思い出そう。X が何回、Y が何回なら打ち消し合う？ 球の切り替えは下のクリップだけでもできる。":"布 2 枚の合計をゼロに戻せる材料を選ぼう。紫の小さな数値は今つなぐと各球が持つ電荷。"];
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
  u.drag("scan","プローブを移動",x,120,t=>take(rnd((t-left)/6,6,3*r-6),r,side),cm(j)+" cm");
  u.drag("feed","3 A のプラグを差し替える",socketX,57,(t,y)=>
    take(j,r,Math.hypot(t-(side?left:right),y-57)<=35?1-side:side),i+" / "+h+" A");
  u.drag("spacing","右の導線の台",right,184,t=>{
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
    a&&b?"印が二つ残っています。今の電流で磁場がゼロになる位置にプローブを戻してください。":
    (side?a:b)?"最初の印は残ります。上の赤いプラグを反対側に差し替え、同じ位置で磁場を比べてから、プローブを動かしてください。":
    a||b?"導線の間隔はそのままで、左右の電流の大きさが入れ替わりました。先ほどの印を基準にすると、左右の導線までの距離はどう変わりますか？":
    "小さい目盛りは ⅓ cm です。プローブか右の導線を動かして、二つの磁場を比べます。打ち消し合う条件は何ですか？"];
}

lab("current-field","磁針でゼロ磁場を探す",
  "両方の導線に手前向きに 3 A ずつ流れ、赤いプラグをつないだ側にはさらに 3 A が流れます。プローブか右の導線を動かして磁場がゼロになる点を探し、プラグを差し替えてもう一度探します（許容差 0.5 μT）。導線の間隔を変えると測り直しです。",
  "同じ向きの電流がつくる磁場は、2 本の導線の外側では同じ向きです。打ち消し合うのは導線の間だけです。長い直線電流がつくる磁場の大きさは I/r に比例します。磁場がゼロになる点では左右の導線までの距離の比が電流の比に等しく、電流を入れ替えるとこの点も左右対称の位置に移ります。",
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
        u.legacy("probe","プローブを移動",probe);
        u.legacy("wire","右の導線の台",wire);
        u.legacy("plug","右の導線の反転プラグ",plug);
        u.legacy("fork","右の導線の反転プラグ",flip);
        u.legacy("flip","右側を反転",()=>[d,-s,0,0],"tap");
      }
      return shareCurrent(state,u);
    }
    if(moving)u.archiveRecent?.();
    if(u.final&&!moving)u.archive?.("2 本の長い直線導線の間隔は 12 cm。スライダーの記録ボタンで、絶対値が 7 μT 未満の正と負の値を 1 つずつ記録しよう。最後にその間の磁場がゼロになる位置に探針を置こう。許容誤差は 0.5 μT。電流を反転すると記録は消える。",
      "向きは右ねじの法則で決まる。同方向の電流なら間の磁場は逆向きで、弱い電流側に打ち消し合う点がある。",null);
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
      u.drag("probe","プローブを移動",x,120,probe,d+" cm");
      u.drag("wire","右の導線の台",right,170,wire,r+" cm");
      for(const [t,c]of [[p,mint],[n,gold]])if(t)L(90+pitch*t,136,90+pitch*t,158,c,3);
    }else u.drag("probe","プローブを移動",x,120,a=>[rnd((a-90)/25,1,11),s,p,n,...(span?[span]:[])],d+" cm");
    u.legacy("flip","右側を反転",()=>[d,-s,0,0],"tap");
    if(u.final&&!moving)u.drag("fork","右の導線の反転プラグ",445,fork,flip,6*s+" A");
    else{
      u.legacy("fork","右の導線の反転プラグ",flip);
      u.drag("plug","右の導線の反転プラグ",445,fork,plug,6*s+" A");
    }
    if(moving){
      const now=t=>t?f(60/d-120*s/(t-d)):"—";
      return [p&&n&&n<r&&r<p&&Math.abs(b)<=.5,"B = "+f(b)+" μT   ·   "+d+" / "+(r-d)+" cm   ·   B− "+now(n)+"   B+ "+now(p)+" μT",
        s<0?"位置を変えても針が同じ側を向くなら電流を反転。":!p||!n?"右の導線を近づけたときと遠ざけたときの値を比べよう。正負それぞれ絶対値が 4 μT 以下の値だけを残すよ。":"右の電流の方が強い。左の磁場を打ち消すには、探針からどこまで離せばいいかな？"];
    }
    for(const [x,c] of [[p,mint],[n,gold]])if(x)L(90+25*x,134,90+25*x,158,c,3);
    // The weak-field counter and its key belong to the fixed-spacing
    // archive. A new student has no observations to mark in this phase.
    const reading="B = "+f(b)+" μT   ·   "+d+" / "+(12-d)+" cm";
    if(!u.final&&(span||s<0))return [false,reading,""];
    if(u.final&&b&&Math.abs(b)<7)
      u.tap("keep","磁場を記録",x,170,()=>[d,s,b>0?d:p,b<0?d:n]);
    else u.btn("keep","磁場を記録",!span&&b&&Math.abs(b)<7?()=>[d,s,b>0?d:p,b<0?d:n]:null);
    return [p&&n&&p<d&&d<n&&Math.abs(b)<.5,reading+"   "+(+!!p+ +!!n)+"/2",s<0?"位置を変えても針が同じ側を向くなら電流を反転。":"電流の違いを距離で補おう。"];
  });

lab("lorentz","半円軌道でゲートを通す",
  "逆符号のイオンに替え、運動量の大きさと |q| は変えません。入射銃を回転し、コイルプラグを適切な磁場の向きと強さに差し込み、戻り側の検出器を出射角に向けて、イオンが入口から 12.6 cm 下のスリットから戻るようにします。斜めに入射してもよいでしょうか。",
  "電荷と磁場を同時に反転すると曲がる向きは変わりません。前回の直径から新しい半径 r を求めます。斜め入射では入口から出口までが弦長 2r cos α になり、水平入射より磁場を弱くできます。円弧は対称なので出射角は入射角と対称になります。",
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
        u.legacy("field","磁場の強さ",x=>[s,rnd((x-317)/23+4,4,10),a,0]);
        u.legacy("pole","磁場反転",()=>[-s,b,a,0],"tap");
        u.legacy("fire","イオンを発射",()=>[s,b,a,2],"tap");
      }
      u.legacy("send","逆符号のイオンを発射",()=>[s,b,a,2,tilt,rec],"tap");
      u.drag("gun","入射銃を回転",...muzzle(54),(x,y)=>[s,b,a,0,rnd(Math.atan2(55-y,Math.max(1,102-x))*360/tau,-40,40),rec]);
      u.drag("catch","検出器を回転",...cup(54),(x,y)=>[s,b,a,0,tilt,rnd(Math.atan2(y-181,Math.max(1,102-x))*360/tau,-40,40)]);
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
      u.drag("force","入射時の磁力を予想する",...arrow,(x,y)=>[s,b,Math.round(Math.atan2(y-55,x-102)*4/Math.PI),0]);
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
      u.drag("coil","コイルのプラグ · 向き／強さ",323+10*b,s>0?94:149,(x,y)=>
        [y<121?1:-1,rnd((x-323)/10,0,13),a,0,tilt,rec]);
      R(393,188,56,36,bg,gold,8);u.tap("launch","逆符号のイオンを発射",421,206,()=>[s,b,a,1,tilt,rec]);
      const report=!shot||!b?"":sign<0?" · ↑":wall>=0?" · 壁に衝突":(" · ↓ "+f(dy/10)+" cm"+(pass?"":" · Δ "+f((dy-126)/10)+" cm"));
      return [shot&&pass&&(shot>1||caught),"α "+tilt+"° · B "+(b?(s>0?"⊙ ":"⊗ "):"")+f(b/10)+" T"+report,
        !shot?"まず入射方向を比べます。斜め入射でも入口から出口までの距離は直径でしょうか。":
        !b?"磁場が 0 なら磁力は働かず、イオンは入射方向へ直進します。":
        sign<0?"上にそれました。上下の端子の磁場の向きと電荷の符号を比べましょう。":
        wall>=0?"先に壁にぶつかりました。磁場が弱すぎると円弧全体が磁場の領域に収まりません。":
        dy<126?"入口側へ戻るのが早すぎます。半径を大きくするか、水平に近づけましょう。":
        !pass?"スリットを通り過ぎました。磁場を保ったまま入射角を変えると弦を直径より短くできます。":
        "イオンはスリットを通ったが、検出器に入っていない。円弧の両端が壁となす角には、どんな関係があるだろう。"];
    }
    u.tap("fire","イオンを発射",26,55,()=>[s,b,a,1]);
    return [false,shot?"2r = "+f(2*r/10)+" cm    ·    ↓":f(b/10)+" T","磁力は速度に垂直で、円弧の中心を向きます。"];
  });

lab("induction","磁束で三拍の信号を書く",
  "左のリードをタップにつなぐ（負号は逆接続）。磁場は一定で、コイルは 0 μWb から回す。法線を一つの目盛りに動かすたびに 1 秒分を記録する。3 拍を −2、+1、+1 mV にしよう。もう一度回すと録り直せる。",
  "各秒の平均誘導起電力は、1 巻きあたりの磁束の変化量に巻数と負号を掛けて 1 秒で割った値。法線が磁場と同じ向きなら磁束は最大、垂直ならゼロ。巻数が倍なら必要な磁束の変化は半分。逆接続では反対側に回すと同じ信号を得られる。",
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
      u.drag("terminal","タップに端子を接続",48,py[slots.indexOf(N)],(a,b)=>[bad,slots[py.reduce((q,v,i)=>Math.abs(v-b)<Math.abs(py[q]-b)?i:q,0)],...s],N?(N>0?"+":"")+N:"—");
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
      u.drag("rotate","コイルの法線",Math.round(px),Math.round(py),(a,b)=>{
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
    if(final)u.legacyTrace("write","磁束の時間変化を描く",116,95,sketch);
    else u.trace("write","磁束の時間変化を描く",x(0),y(0),sketch);
    return [!bad&&s.length===3&&volts.every((v,j)=>v===target[j]),
      (bad?"時間が逆行している":N?"N = "+N+"    "+volts.join(" / ")+" mV":"—")+"    ·    Φ = "+[0,...s].map(t=>10*t).join(" → ")+" μWb",
      !N?"タップの数字は巻数。磁束は 1 目盛り 10 μWb で、リードをつないで初めて電圧が読める。":
      bad?"時間は右へ進む。原点からもう一度描こう。":
      "枠内は測定値と目標値。初めの傾斜を振り返ると、逆接続ではどちらに回す？ 接続を変えても 3 拍は残る。4 回目はゼロから録り直すよ。"];
  });

lab("lenz","戻るときだけブレーキをかける",
  "スイッチを理想ダイオードに替えよう。右下のつまみで I＋ または I− を選択。中央では回路が開く。磁石が遠くにある間は極とつまみの位置を変更できる。途中で配線を変えず、往きは抵抗なし、帰りだけ引力が働くようにしよう。",
  "右向きの磁束が正。N 極が近づくと磁束が増え、離れると減るので誘導起電力の符号が逆になる。理想ダイオードは一方向だけ電流を通す。磁極を反転しても同じ行程でブレーキをかけるには、ダイオードも反転させる。",
  [1,0,0,0,2,0],[["oneWay",418,220],["magnet",197,108],["magnet",101,108]],([m,x,k,z,h,s,d],u)=>{
    const gate=u.final&&d!=null;
    if(u.final&&!gate)u.archive?.("N 極をコイルに向け、磁石を右に近づけてから左へ引こう。スイッチを使い、往路は抵抗がなく復路は引き合うようにしよう。","上段は直前に磁石を動かしたときの記録。右向きの磁束を正とする。開回路では誘導起電力が生じても電流は流れ続けない。磁石を引き離すとき回路が閉じていると、磁束の減少を妨げるように磁石を引く力が働く。",null);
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
      u.drag("oneWay","ダイオードの向き",348+70*d,220,x?null:(p)=>{
        const q=rnd((p-348)/70,-1,1);
        return q===d?[m,x,k,z,h,s,d]:[0,0,0,0,2,s,q];
      },d<0?"I −":d?"I +":"OFF");
      u.tap("flip","磁石を裏返す",a+52,150,x?null:()=>[0,0,0,0,2,1-s,d]);
      u.drag("magnet","磁石を押し引きする",a+52,108,t=>{
        const near=+(t>=149);
        if(near===x)return [m,x,k,z,h,s,d];
        const emf=(near?-1:1)*(s?-1:1),load=+(emf===d);
        return near?[0,1,load?-1:0,1-load,load?-1:0,s,d]:[0,0,load,z+2*load,h,s,d];
      },x?"→":"←");
      const v=h===2?"—":(x?-1:1)*(s?-1:1)>0?"+":"−";
      return [z===3&&k===1,(s?"S":"N")+" · ε "+v+" · "+(d<0?"I −":d?"I +":"OFF")+" · F₁ "+(h===2?"–":h?"←":"0")+" · F₂ "+(x||h===2?"–":z&2?"→":"0"),
        x?"つまみは固定された。今の誘導起電力の符号を記録してから、磁石を引き戻そう。":
        !d?"中央は回路が開いていて電流が流れない。帰りの誘導起電力はどちら向き？":
        h?"往きにブレーキがかかった。磁極だけ、またはダイオードだけを反転すると、どちらの行程で電流が流れる？":"どちらの磁極でもよい。同じ磁極が往復するとき、往きと帰りで誘導起電力にどんな違いがあった？"];
    }
    u.tap("key","コイルのスイッチ",348,202,()=>[1-m,x,0,z,h,s]);
    u.tap("flip","磁石を裏返す",a+52,150,x?null:()=>[m,0,0,0,2,1-s]);
    const move=t=>{
      const near=+(t>=149);
      if(near===x)return [m,x,k,z,h,s];
      return near?[m,1,-m,1-m,-m,s]:[m,0,m,z+2*m,h,s];
    };
    if(u.phase===1){
      u.legacy("magnet","磁石を押し引きする",move);
      u.drag("stroke","磁石を押し引きする",a+52,108,t=>[...move(t),0],x?"→":"←");
    }else u.drag("magnet","磁石を押し引きする",a+52,108,move,x?"→":"←");
    return [z===3&&k===1&&!s,(s?"S   ":"N   ")+"F₁  "+(h===2?"–":h?"←":"0")+"   F₂  "+(x||h===2?"–":z&2?"→":"0")+"     ·     "+(m?"●──●":"I = 0"),x?"離すとき、引力にはコイルの電流が必要。":"近づけるときに反発させないなら電流の経路を見よう。"];
  });

lab("ac-generator","回転子にセンサーを取り付ける",
  "回転子は一定の速さで反時計回りに回ります。外周の金色のセンサーで測定を始め、内周の青いセンサーで終えます。2 つを回して、磁束の減少量をその最大値の 1.5 倍以上、平均電圧を正の最大値の 82% 以上にしてください。",
  "前回は磁束が増えながらゼロを通り、電圧は最小でした。今度は磁束が最も速く減る位置を探してください。測定時間が短いと磁束の減少量が足りず、長いと低い電圧まで平均に入ります。",
  [0,-1,-1],[["begin",203,72],["end",78,96]],([d,a,b,gate],u)=>{
    const point=(k,r=80)=>at(120,120,r,-deg(k));
    const read=(x,y)=>(Math.round(Math.atan2(120-y,x-120)*12/Math.PI)*15+360)%360;
    if(u.final&&(gate||!d&&a<0&&b<0)){
      if(!gate){
        u.legacy("rotor","面積ベクトルを回転",(x,y)=>[read(x,y),a,b]);
        u.legacy("volts","電圧の印を設置",()=>[d,d,b],"tap");
        u.legacy("mag","磁束の印を設置",()=>[d,a,d],"tap");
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
      u.drag("begin","外周 · 測定開始",...point(first,96),(x,y)=>[read(x,y),read(x,y),last,1]);
      u.drag("end","内周 · 測定終了",...point(last,48),(x,y)=>[read(x,y),first,read(x,y),1]);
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
        !span?"センサーが同じ角度にあります。外周の金色の点から内周の青い点まで、反時計回りに進む角度で測定時間が決まります。":
        loss<=0?"測定開始時よりも終了時の磁束が小さくなるようにします。前の実験で磁束が増えながらゼロを通過したとき、誘導電圧の符号はどうでしたか。":
        loss<1.5?"磁束の減少量がまだ足りません。磁束が減る区間で、2つの測定点の間隔を広げてみましょう。":
        "回転が一定の速さなら、電圧と回転角のグラフの符号付き面積を測定区間の角度幅で割ると、平均誘導電圧が求まります。両端の電圧が低い部分を避けても、磁束の減少量を十分に確保できますか。"];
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
    u.drag("rotor","面積ベクトルを回転",...point(d),(x,y)=>[read(x,y),a,b]);
    u.tap("volts","電圧の印を設置",250,32,()=>[d,d,b]);
    u.tap("mag","磁束の印を設置",250,142,()=>[d,a,d]);
    return [a>=0&&b>=0&&v(a)>.99&&q(b)<-.99,d+"°    U/Uₘ = "+f(v(d))+"    Φ/Φₘ = "+f(q(d)),"反時計回りに青線の下降が最も急な点と谷底を探そう。"];
  });

lab("transformer","二つの電圧のタップ",
  "2 つのランプの戻り線を白い 1 本にまとめます。3 つのプラグを動かし、A は 1 回目の中点と 0 巻端子の間の電圧、B は 2 回目のタップ間の電圧を再現します。白い線も移動できます。電圧計は引き続き A と B のプラグ間を測ります。",
  "各ランプは自分のプラグと白い戻り線の間につながっています。戻り線を動かすと、電圧計の値を変えずに両方の電圧が変わります。2 つのプラグが戻り線の同じ側なら電圧計の値は両ランプの電圧の差の絶対値、反対側なら和になります。",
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
        u.legacy("outA","電球 A のタップ",(_,t)=>[rnd((187-t)/19,0,8),b,h]);
        u.legacy("outB","電球 B のタップ",(_,t)=>[a,rnd((187-t)/19,0,8),h]);
        u.legacy("checkAB","タップ間電圧を測る",null,"btn");
        u.legacy("tie","2 つのタップを連動",(_,t)=>{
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
        u.drag("lamp"+label,"電球 "+label+" のタップ",x,Y(n),(_,t)=>{
          const w=rnd((187-t)/18,0,8);
          return [label==="A"?w:a,label==="B"?w:b,h,c];
        });
      }
      L(346,Y(c),372,Y(c),ink,6);
      u.drag("return","共通の戻り線 C",359,Y(c),(_,t)=>[a,b,h,rnd((187-t)/18,0,8)]);
      const reading="AC "+A+" V · BC "+B+" V · AB "+V+" V · C "+c*15+" / 120";
      return [A===first&&B===second,reading,
        !A||!B?"一方のランプの両端が同じタップにつながっています。白い戻り線をたどると、このランプは何巻分につながっていますか。":
        (a-c)*(b-c)<0?"白い線が 2 つのプラグの間にあると、両方の電圧の和は巻線全体の電圧を超えません。2 つの目標電圧の和と比べてみましょう。":
        A!==first?"① は 1 回目に測った中点の電圧です。A と C の間は何目盛り必要ですか。白い線を上側につないでも構いません。":
        "A と C の間隔を保ち、B と C の間の巻数を 2 回目に測ったときと同じにしてください。3 つのプラグの配置を上下反転しても構いません。"];
    }
    for(let j=0;j<=8;j++){
      L(225,y(j),234,y(j));W(258,y(j),j*15+"",dim,13);
      L(278,y(j),410,y(j),j?steel:dim,1);
      for(const x of [316,410])C(x,y(j),3,dim);
    }
    for(const [d,x,letter,c] of [[a,316,"A",gold],[b,410,"B",blue]]){
      P([[x,y(d)],[x+23,y(d)+6],[x+23,198],[x,198]],c,1.7);
      L(x-14,y(d),x+14,y(d),c,6);W(x,215,letter+(h?"":"  "+d*1.5+" V"),c,15);
      u.drag("out"+letter,"電球 "+letter+" のタップ",x,y(d),(_,t)=>[letter==="A"?rnd((187-t)/19,0,8):a,letter==="B"?rnd((187-t)/19,0,8):b,h]);
    }
    u.btn("checkAB","タップ間電圧を測る",h?null:()=>[a,b,1]);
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
      if(Math.abs(a-b)<8)u.drag("tie","2 つのタップを連動",457,mid,(_,t)=>{
        const z=rnd((mid-t)/19,-Math.min(a,b),8-Math.max(a,b));
        return [a+z,b+z,h];
      });
    }
    return [h&&a===4&&b===6,"A  "+a*15+" → "+a*1.5+" V    B  "+b*15+" → "+b*1.5+" V"+(h?"    UAB = "+V+" V":""),
      V===3?"3 V の差になるつなぎ方はいくつもある。各電球の 0 V 端子に対する電圧は何 V かな。":
      "プラグの 1 目盛りは 15 巻。一次側の巻数と電圧から 1 目盛りの電圧を求めよう。"];
  });

// Analyser only. A finite common reluctance feeds the working gap and
// a parallel shunt. The latter's permeance scales with the overlap p.
// With fixed excitation and a linear core, 1/Ba is affine in p. Calibrate
// the fully covered and uncovered poles to B0 and 1.08 B0 respectively.
function neonShunt(scale){
  return 384-168*clamp((1080/scale-1)/.08,0,1);
}
lab("mass-spec","ネオンの光点から希少な同位体を選び出す",
  "速さとカップ A は固定です。磁気分路板を出し入れして分析磁場 Bₐ を調整し、スリットとカップ B を動かします。1 価のネオンイオン各 7 個のうち、A に ²¹Ne だけを 5 個以上、B に ²²Ne だけを 4 個以上集めます。縁も含みます。紫線は元の磁場 B₀ での ²⁰Ne の中心です。",
  "速度選別器を直進する条件は v = E/Bₛ です。分路板が両磁極を覆う面積が大きいほど、板を通る磁束が増え、分析磁場 Bₐ は弱まります。入射点からの距離 2R = 2mv/(qBₐ) と 2 本のビームの間隔の変化を比べます。スリットを狭めると、混入は減りますが、集めたいイオンも遮られます。",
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
      u.drag("field","速度選別器の電場",b,149,x=>[edge,w,16+rnd((x-40)/19,0,12),left,...(scale?[scale]:[])],field+" kV/m");
      W(394,150,"x  "+cm(edge),gold);
      L(31,195,449,195,steel,5);
      for(let q=180;q<=280;q+=20){L(X(q),190,X(q),201,dim);W(X(q),176,q/10,ink,14);}
      if(open){L(X(a),187,X(a),209,beam,2);C(X(a),195,5,beam);}
      P([[X(edge-5),193],[X(edge-5),215],[X(edge+5),215],[X(edge+5),193]],gold,4);
      u.drag("cup","捕集カップを動かす",X(edge),215,x=>[rnd(180+(x-50)/3.8,180,280),w,e,left,1000],edge+" mm");
      // Only the engraved two-centimetre divisions catch the handle.
      // All intermediate millimetres remain reachable by pointer and key.
      u.detents("cup",(x,y)=>{
        const stop=X(180+20*rnd((x-50)/76,0,5));
        return [Math.abs(stop-x)<=2?stop:x,y];
      });
      u.legacy("divider","捕集カップを動かす",x=>[rnd(180+(x-50)/3.8,180,280),w,e,left]);
      return [false,"E "+field+" kV/m · v "+(open?e*5+" km/s":"—")+" · ²⁰Ne⁺ "+(open?"2R "+cm(a):"—")+" · x "+cm(edge)+" · N "+(hit?1:0),""];
    }
    if(!scale)u.archive?.("先ほどの速さと分析磁場のまま、電荷の等しい 3 種類のネオンイオンを 7 個ずつ入射する。金色の捕集カップの両端を動かし、必要なら入射スリットを狭めよう。²¹Ne だけを 5 個以上集めるのが目標。縁に乗った点も含める。",
      "速度選別器で電気力と磁気力がつり合うとき、v = E/B となる。分析磁場に入ると半円の直径は質量に比例する。到達位置の中心は質量と速さで決まり、入射位置をずらすと軌道全体が平行移動する。スリットを狭めると重なりは減るが、通るイオンも減る。",null);
    if(scale&&!ref)u.archive?.("先ほどの捕集カップと速さを固定する。3 種の 1 価ネオンイオンは各 7 個。分析磁場 Bₐ と入射スリットを調節し、²¹Ne だけを 5 個以上集めよう。縁に当たる分も含める。B₀ は元の磁場で、紫の線はそのときの ²⁰Ne の到達位置を示す。","速度選別器で電気力と磁力がつり合うと v = E/B。分析磁場で描く半円の直径は質量に比例する。磁場を強めると直径が小さくなり、重いほど到達点は大きく動く。入射位置の変化は軌道全体を平行移動させる。入口を狭めると重なりが減り、計数も減る。",null);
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
      u.drag("monitor","比較用カップ B を動かす",x(ref),42,p=>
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
        u.drag("shunt","磁気分路板を動かす",grip,166,x=>{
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
      u.drag("left","捕集カップの左端",lo,42,p=>[edge,w,e,rnd(a-9+(p-38)/8.6,a-9,edge-1)],left+" mm");
      u.drag("divider","捕集カップの右端",hi,168,p=>[rnd(a-9+(p-38)/8.6,left+1,a+32),w,e,left],edge+" mm");
    }
    const gap=w*10;
    R(402,26,67,171,bg,steel,7);
    for(const s of [-1,1]){
      R(409,s<0?32:112+gap,53,s<0?80-gap:78-gap,steel);
      L(409,112+s*gap,462,112+s*gap,blue,3);
    }
    for(let j=-3;j<=3;j++)C(417,112+20*j,3.7,admit(j)?blue:bg,dim,1);
    u.drag("slit","入射スリットの半幅",438,112-gap,(_,y)=>[edge,rnd((112-y)/10,0,7),e,left,...(scale?[scale,ref]:[])],"±"+w+" mm");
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
        w<4?"スリットを通れる光点を数えてみよう。両方のカップで十分な数が必要だ。":
        !counts[1]?"到達距離は質量に比例し、分析磁場に反比例する。重いイオンを同じカップに入れるには、どの量を増やせばよいかな？":
        dirtyA?"違う種類のイオンもカップに入ることがある。入射スリットを狭め、左右の同位体の計数を見てみよう。":
        counts[1]<5?"ほかの同位体は混じっていないが、²¹Ne の一部がカップから外れている。両端近くの短い棒を比べてみよう。":
        dirtyB?"2 個目のカップに軽いイオンが混じっている。左端が隣の束にかかっているのか、束自体が重なっているのかを見分けよう。":
        "質量数の差は 1。最初のカップで測った軌道の直径から隣の束までの間隔を見積もり、2 個目のカップを目盛りに沿って動かそう。"];
    }
    for(let j=0;j<3;j++){
      const x=84+122*j,c=j===1?mint:counts[j]?red:dim;
      R(x-55,193,110,35,bg,c,7);W(x,211,["²⁰Ne","²¹Ne","²²Ne"][j]+"   "+counts[j],c);
    }
    const mixed=counts[0]+counts[2];
    return [!mixed&&counts[1]>=5,(scale?"Bₐ / B₀ "+f(scale/1000,3)+"   ·   ":"")+"x "+f(left/10,1)+" – "+cm(edge)+" · ±"+w+" mm · ²⁰Ne / ²¹Ne / ²²Ne   "+counts.join(" / "),
      w<4?"入射口で遮られる粒子が多すぎる。通過できる光点を数えてみよう。":
      scale&&!counts[1]?"到達距離は質量に比例し、分析磁場に反比例する。重いイオンを同じカップに入れるには、どの量を増やせばよいかな？":
      scale&&mixed?"違う種類のイオンもカップに入ることがある。入射スリットを狭め、左右の同位体の計数を見てみよう。":
      !counts[1]?"速さと電荷が同じなら、半円の直径は質量に比例する。紫の線が ²⁰Ne の中心なら、²¹Ne の中心はどこかな。":
      mixed?"高い棒は複数のイオンが同じ位置に届いたことを示す。両側の同位体の個数を見ながら、カップの縁を動かすか入射スリットを狭めてみよう。":"ほかの同位体は混じっていないが、²¹Ne の一部がカップから外れている。両端近くの短い棒を比べてみよう。"];
  });

kit.studio.labs.get("mass-spec").shuntPosition=neonShunt;

lab("ampere-force","固定具を外しても傾かない導線",
  "20 cm の横棒は重さ 120 mN。さらに 40 mN の紫のおもりを棒に沿って動かし、電流が流れる区間の両端を調整しよう。電流は 2 A、磁場は奥向きに 0.5 T。両端のクランプの値をゼロにしてから外そう。おもりが中央になくてもできる？",
  "上向きの磁力と棒とおもりの重さの合計が等しくなる必要がある。磁力は電流が流れる区間の中点、重力は新しい重心に働く。おもりを右へ 4 cm 動かすと、重心は右へ 1 cm だけ移る。外したときの傾きは動き始める向きを示す。",
  [-1,2,12,0],[["load",306,211],["left",125,66],["right",389,169],["free"]],([s,a,b,z,t],u)=>{
    const loaded=u.final&&t!=null,W0=loaded?160:120,center=loaded?7.5+t/4:10;
    const F=s*10*(b-a),mid=(a+b)/2,Fr=(W0*center-F*mid)/20,Fl=W0-F-Fr;
    // Initial acceleration after release, rescaled for this drawing.
    // For the clamped bare rod keep the familiar reference geometry.
    const gyration=loaded?25+.75*(center-10)**2+.25*(center-t)**2:100/3;
    const acc=q=>W0-F-F*(mid-center)*(q-center)/gyration;
    const scale=Math.min(.2,34/Math.max(1,Math.abs(acc(0)),Math.abs(acc(20))));
    const X=q=>75+16.5*q,Y=q=>117+(z?scale*acc(q):0);
    if(u.final&&!loaded)u.archive?.("長さ 20 cm、重さ 120 mN の一様な棒に 2 A を流す。磁場は紙面の奥へ 0.5 T。接点を動かして両方の固定具にかかる力をゼロにし、固定具を外そう。","磁力は二つの接点の間に分布し、合力はその中央に働く。重力とつり合わせるには磁力の作用線も棒の重心を通る必要がある。",null);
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
      u.drag("load","棒に沿っておもりを動かす",X(t),211,x=>[s,a,b,0,rnd((x-75)/16.5,4,18)],t+" cm");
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
    u.drag("left","左の接点",X(a),66,x=>state(s,rnd((x-75)/16.5,0,9),b,0),a+" cm");
    u.drag("right","右の接点",X(b),169,x=>state(s,a,rnd((x-75)/16.5,11,20),0),b+" cm");
    W(240,24,a+" – "+b+" cm");if(!loaded)W(240,214,"I = 2 A");
    if(u.final)u.tap("polarity","導線の電流を反転",65,208,()=>state(-s,a,b,0));
    else{
      u.legacy("polarity","導線の電流を反転",()=>[-s,a,b,0],"tap");
      u.tap("reverse","導線の電流を反転",65,208,()=>[-s,a,b,0,8]);
    }
    if(u.final)u.btn("free",z?"水平に固定し直す":"両端を外す",()=>state(s,a,b,1-z));
    if(loaded)return [z&&Fr===0&&Fl===0,"F ↑ "+F+" mN · W ↓ "+W0+" mN · τ "+f(F*(mid-center))+" mN·cm · "+t+" cm",
      F!==W0?"まず左右のクランプの読みの合計をゼロにしよう。磁力はおもりも支える必要がある。":
      Fr!==0?"赤い重力の合力と緑の磁力は同じ大きさ。作用線は重なっている？ おもりか通電区間をずらしてみよう。":"両端を外し、水平のままか確かめよう。"];
    return [z&&Fr===0&&Fl===0,"F ↑ = "+F+" mN   ·   F − W = "+(F-120)+" mN   ·   τ = "+f(F*(mid-10))+" mN·cm",
      F!==120?"電流が流れる長さで磁力が決まる。まず重力と同じ大きさで逆向きにしよう。":
      "両端の値が正と負に分かれたら、電流が流れる区間を平行移動してみよう。"];
  });

lab("motional-emf","往復とも同じ向きに給電",
  "毎回、長さ 0.50 m の磁場を横切る。B は 0.5 T、負荷は 1 Ω。速さを決めて棒を反対側へ動かそう。往復とも負荷の正端子へ 50 mC ずつ送り、合計 25 mJ の熱を発生させよう。折り返すときに配線と速さを変えられる。",
  "棒の起電力 Bℓv は速いほど大きいが、磁場を通る時間は短くなる。電流と時間の積が送った電荷。電流の 2 乗に抵抗と時間を掛けた量が熱。配線を逆にすると電流の向きだけが変わる。",
  [0,1,1,0,0],[["speed",337,206],["traverse",407,98],["swap"],["speed",436,206],["traverse",156,98]],([n,s,v,a,b,newRun],u)=>{
    const pulse=u.final&&newRun;
    if(u.final&&!pulse)u.archive?.("導体棒が 0.5 T の磁場を等速で 1 往復する。速さを決め、金色の棒をレールに沿って反対の端までドラッグしよう。磁場の外では出発前に接続を切り替えられる。往復とも負荷に +0.2 V を送ろう。","運動起電力は速度とともに反転。帰りに負荷の配線を入れ替えると負荷側の極性がそろう。",null);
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
    u.drag("speed","移動の速さ",139+99*v,206,p=>[n,s,rnd((p-139)/99,1,3),a,b,...options],v+" m/s");
    u.tap("swap","配線を入れ替え",68,177,()=>[n,-s,v,a,b,...options]);
    const cross=()=>n===1?[2,s,v,a,e]:[1,s,v,e,0];
    if(!pulse)u.legacy("go",n===1?"復路":"往路",cross,"btn");
    // The regulator fixes the speed. Fingers control the rail travel,
    // so a slow swipe has identical physics to keyboard or touch input.
    const travel=(p,t)=>(n===1?p<=190:p>=373)&&Math.abs(t-98)<=66?cross():[n,s,v,a,b];
    const label=n===1?"導体棒を引き戻す":"導体棒を押し出す";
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
        !n?"横軸は磁場を通る時間。まず一度横切り、電流パルスの高さと幅を見よう。":
        a<0||b<0?"パルスが軸より下にある。次に横切る前に、速度の向きと負荷の正端子を確かめよう。":
        n===1?"折り返すと電流の向きが変わる。速くすればパルスの面積も熱も増える？":
        "同じ 50 mC を送るなら電流が大きいほど発熱量も大きい。往復の電流を比べよう。"];
    }
    return [n===2&&a===.2&&b===.2,"→  "+f(a)+" V     ←  "+f(b)+" V     ·    "+v+" m/s",n===1?"速度反転後どちらが正になるだろう。":"まず Bℓv で必要な速さを求めよう。"];
  });

lab("rail-rods","移動中の磁束を一定に保つ",
  "右の磁場が 2 倍になった。歯車を選び、左の棒を右の領域へ 1 マス以上進めよう。取っ手が下段なら歯車、上段なら等速で、各マスの中央でそのマスの伝達比が決まる。全行程で磁束を一定に保とう。左端へ戻すとやり直せる。",
  "二つの領域をまたいでいる間は、左の棒が 1 目盛り進むごとに右の棒が半目盛り進めば、失った磁束を補える。左の棒も強い磁場に入ったら等速に切り替える。始点と終点だけを比べると、途中で流れる誘導電流を見落とすことがある。",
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
    if(u.final&&!manual)u.archive?.("右側の磁場の強さが 2 倍になった。右の棒の初期速度比を選び、紫のストッパーで、左の棒がどこまで進んだら 2 本を等速にするか決めよう。左の棒を右の領域へ 1 目盛り以上引き入れ、途中もずっと磁束を一定に保つ。設定を変えると出発点に戻る。",null,null);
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
      u.drag("trip","等速切替ストッパー",X(t),64,a=>{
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
      u.trace("haul","2 段切替の取っ手",x,direct?97:145,pts=>{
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
    }else if(u.final)u.drag("tow","左の棒を引く",x,126,tow,"x₁ "+d);
    else{
      u.legacy("tow","左の棒を引く",tow);
      u.drag("calibrate","左の棒を引く",x,126,a=>[tow(a)[0],k,-1],"x₁ "+d);
    }
    L(60,195,420,195,steel,6);
    ratios.forEach((ratio,j)=>{
      const cx=60+72*j,r=10+gears[j]*5;
      C(cx,195,r,bg,j===k?gold:dim,3);
      W(cx,224,ratio,j===k?gold:dim,15);
      for(let z=0;z<8;z++)L(...at(cx,195,r-2,z*tau/8),...at(cx,195,r+3,z*tau/8),j===k?gold:dim,2.3);
    });
    u.drag("gear","右の棒の初期速度比",60+72*k,195,p=>{
      const next=rnd((p-60)/72,0,5);
      return [next===k?d:0,next,t,...(manual&&next===k?[mask,direct]:[])];
    },ratios[k]);
    const trip=manual?"":u.final?" · "+"ストッパー "+t+" · "+(d>=t?"等速":"初期速度比"):"";
    return [d>=5&&peak<1e-8,"x₁ "+d+" · x₂ "+f(travel(d))+" · ℓ "+f(4+travel(d)-d)+" · v₂/v₁ "+((manual?direct:d>=stop)?"1":ratios[k])+trip,
      manual&&d<5?"1 マス進む間に両方の棒が掃く面積は？ 両側の磁場の強さを比べよう。区切りの線で取っ手を上下に動かしてから、右に引くこともできる。":
      d<5?"紫のストッパーの位置に注目しよう。左の棒を引くと、磁束の変化が黄色い線に記録される。":
      Math.abs(delta)<1e-8?"終点では元の値に戻ったが、途中でグラフがゼロの線から外れている。どこからずれ始めたかな。":
      Math.abs(B*g-1)>1e-8?"2 本の棒が異なる磁場にあるとき、それぞれの磁場の強さを掛けた値が等しくなるのは、どの二つの面積だろう。":"初めは磁束が一定だね。左の棒と境界線の位置を見て、いつ等速に戻せばよいか考えよう。"];
  });

lab("coil-torque","ばね指針の 60 度目盛り",
  "2 つの目盛りを校正しよう。最大電流を選び、右下でばねの初期ねじり角を調節。法線を 60° に保って手を離す。最大電流で 60°、自動で半分に切り替わると 40°～44° が目標。初期角を含めて 1 度あたりの復元トルクは 0.05 mN·m。",
  "法線の回転角は鉛直から測り、磁場は水平です。磁気トルクは回転角の余弦に比例し、復元トルクは回転角と初期ねじり角の和で決まる。電流が半分になると針は戻るが、余弦は大きくなる。最大目盛りを単純に半分にはできない。",
  [15,1,0],[["preload",402,185],["turn",245,94],["release"]],([a,i,m,bias],u)=>{
    const dual=u.final&&bias!=null,extra=dual?[bias]:[],pre=dual?bias:0;
    if(u.final&&!dual)u.archive?.("コイルの法線をドラッグし、電流を変えて、60° で磁気トルクと復元トルクがつり合うようにしよう。ばねの中央を押して手を放そう。復元トルクは 1° あたり 0.05 mN·m。","鉛直からの回転角に対し法線と水平磁場の角はその余角。磁気トルクは回転角の余弦に比例して減り、ばねのトルクは直線的に増える。",null);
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
      u.drag("preload","ばねの初期ねじり角",318+4.2*pre,185,x=>[a,i,0,5*rnd((x-318)/21,0,6)],pre+"°");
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
    u.drag("turn","法線を回転",...p(a,105),(x,y)=>[5*rnd(Math.atan2(x-154,146-y)*36/Math.PI,0,18),i,0,...extra],a+"°");
    u.drag("amps","コイル電流を切り替え",317+41*(i-1),54,x=>[a,1+rnd((x-317)/41,0,3),0,...extra],i+" A");
    if(u.final)u.tap("release","手を離し確認",154,146,()=>[a,i,1,...extra]);
    else{
      u.legacy("release","手を離し確認",()=>[a,i,1],"tap");
      u.tap("rest","手を離し確認",154,146,()=>[a,i,1,10]);
    }
    if(dual)return [!!m&&a===60&&Math.abs(h-k)<.02&&half>=40&&half<=44,
      a+"° · τB "+f(h)+" · τs "+f(k)+" mN·m · +"+pre+"°"+(m?" · I "+f(lo,1)+"° · ½ I "+f(half,1)+"°":""),
      m?"白線は手を離す直前のトルク。紫は最大電流、青は半分の電流でのつり合い。紫の針の角度が足りなければ、電流と初期角のどちらを増やす？":"まず金色の目盛りに合わせて支えよう。2 本のトルクの棒のどちらが初期角で変わる？"];
    return [!!m&&a===60&&Math.abs(h-k)<.02,"τB = "+f(h)+"    τs = "+f(k)+" mN·m"+(m?"   θ → "+f(lo,1)+"°":""),
      m?"紫の矢印は手を離してから静止した角度だ。支えていたときと何度違うかな。":
      "目標角で二色の棒を比較し、電流で変わるトルクを探そう。"];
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
    u.legacy("field","B を反転",()=>[-s,0,0,0,0],"tap");
    u.legacy("sample","生の値を記録",()=>[s,hallRaw(s),0,0,0],"tap");
  }
  R(6,4,132,84,"#16293f",steel,9);
  L(39,42,105,42,dim,7);C(72,42,6,steel,dim);
  for(const [d,t,v,col] of [[1,39,a,blue],[-1,105,b,violet]]){
    const on=live&&s===d;
    W(t,15,d>0?"⊙ +B":"⊗ −B",col,17);
    C(t,42,17,on?steel:bg,on?col:dim,2);
    W(t,73,v?signed(v):"–",col);
    u.tap(d>0?"out":"in",d>0?"⊙ 手前向きで測る":"⊗ 奥向きで測る",t,42,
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
  W(54,190,"中点",gold,16);W(54,213,signed(mid)+" mV",ink);
  W(426,190,"幅の半分",gold,15);W(426,213,half+" mV",ink);
  u.drag("divider","コンパスの中点と幅の半分",x,y,(px,py)=>{
    const m=rnd((px-240)/10,-10,10),h=rnd((py-121)/10,1,10);
    return m===mid&&h===half?[s,a,b,0,0,0,mid,half,used]:keep(s,a,b,m,h);
  },signed(mid)+" / "+half+" mV");
  return [false,"+B "+(a?signed(a):"–")+"   −B "+(b?signed(b):"–")+" mV   "+
    "中点 "+signed(mid)+" mV · 幅の半分 "+half+" mV   "+"両脚 "+signed(left)+" / "+signed(right)+" mV"];
}

lab("hall-effect","ホール計のゼロ点補正",
  "試料の幅は 2 cm、磁場は 0.20 T。電流に沿って右に 1 目盛り（1 mm）進むと電位は 0.5 mV 下がる。上下の接点をずらしてゼロ点を補正し、つり合うときのドリフト速度を示そう。速度は右向きを正とする。E と −vB の目盛りでは右側が上向きの成分を表す。",
  "ゼロ点のずれも接点のずれによる電圧降下も、磁場を反転しても変わらない。上下の接点を 6 mm ずらすと 3 mV の電圧降下で補正できる。対称になった値は ±8 mV で、正のキャリアが右へ 2 m/s で動くことに対応する。",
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
    if(u.final)u.drag("drift","担体の移動速度",152+7*q,110,z=>[s,a,b,c,rnd((z-152)/7,-14,14),top],q/4+" m/s");
    if(q)for(let j=0;j<4;j++)for(const h of [-1,1])
      W(85+j*43,110+h*25,h*s*q>0?"+":"−",h*s*q>0?red:blue);
    u.tap("field","B を反転",u.final?35:135,u.final?23:39,()=>[-s,a,b,c,q,...(u.final?[top]:[])]);
    if(u.final){
      if(previous)u.legacy("null","ゼロ点を引く",t=>[s,a,b,rnd((t-240)/24,-6,6),0]);
      const shift=z=>rnd((z-152)/15,-6,6);
      u.drag("upper","上側の黒い接点",point(top),62,z=>[s,a,b,(bottom-shift(z))/2,q,shift(z)],top+" mm");
      u.drag("lower","下側の赤い接点",point(bottom),166,z=>[s,a,b,(shift(z)-top)/2,q,top],bottom+" mm");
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
      u.tap("sample","生の値を記録",391,185,()=>s>0?[s,v,b,c,q]:[s,a,v,c,q]);
    }
    const field=(v-c)*.05,magnetic=s*q*.05;
    const pair="+B  "+(a?x:"–")+"   −B  "+(b?y:"–")+" mV";
    const read=pair+(u.final?"   Δx "+2*c+" mm · ΔU "+(-c)+" mV   v "+f(q/4)+" m/s   "+
      (cal?"E":"Ê")+" = "+f(field)+"   −vB = "+f(-magnetic)+" V/m":"");
    return [cal&&Math.abs(field-magnetic)<1e-5,read,
      !cal?"まず二つの測定値を平均しよう。下側の赤い接点を右に動かすと、二つの値はともに上がる？ 下がる？":q<0?"図は選んだ電荷分布を示す。計器の赤端子がつながる下端の電位と矛盾しないだろうか。":
      "上端に対する下端の電圧を幅で割ると、上向きの電場成分が求まる。つり合いの条件は E = vB だ。"];
  });

lab("current-balance","電流を反転して未知の電流を量る",
  "導線台を下段に移し電流を反転します。左右で新しい腕の長さを選び、10 μN の分銅でつり合わせます。前回の腕は 10 cm。1 A あたり 4 μN の磁力です。右下の校正尺で、2 回のつり合いから電流を求めます。",
  "反転すると磁力のモーメントは符号が逆になり、ゼロ点のずれは変わりません。2 回の分銅のモーメントの差は、磁力と新旧の腕の長さの和の積です。単に差を 2 で割れるのは腕の長さが等しいときだけです。",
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
    u.drag("weight","分銅を移動",x(d),61,a=>[s,rnd((a-240)/10,-18,18),i,...(arm?[arm]:[])]);
    if(u.final){
      const old=u.prior[0]?.[1]??0;
      L(x(old),36,x(old),91,blue,3,true);
      W(413,24,"Δ "+(d-old)+" cm",blue,14);
      if(arm==null){
        u.legacy("lower","下の電流を反転",()=>[-s,d,i],"tap");
        u.legacy("guess","下の電流を見積もる",a=>[s,d,rnd((a-257)/34,1,5)]);
      }
      for(const y of [151,210]){
        mark(66,y,y===151?-1:1,dim);L(90,y,215,y,steel,3);
        for(let j=0;j<6;j++)socket(90+25*j,y,dim,4);
      }
      u.drag("carriage","導線台 · 上は逆向き／下は同じ向き",bx,s<0?151:210,(x,y)=>
        [y<181?-1:1,d,i,2.5*rnd((240-x)/25,1,6)]);
      const predicted=old+.4*i*(10+s*L0);
      const cursor=x(clamp(predicted,-18,18));
      L(cursor,82,cursor,98,violet,3);C(cursor,99,4,violet);
      L(285,211,435,211,steel,4);ticks(285,211,435,211,10,2);
      W(250,211,i+" A",gold,15);
      u.drag("caliper","磁力のモーメントの校正尺",285+30*i,211,a=>[s,d,rnd((a-285)/15,0,10)/2,L0]);
      const read="Στ = "+f(t)+" μN·cm · x "+old+" → "+d+" cm · L "+L0+" cm · Δx "+(d-old)+" cm · I₂ ? "+i+" A";
      return [s===1&&!t&&i===3,read,
        s<0?"導線台を下段に移すと 2 本の電流が同じ向きになります。反転前後の磁力を比べましょう。":
        t>0&&d===18?"右端まで動かしてもつり合いません。腕を短くすると磁力のモーメントはどう変わりますか。":
        t?"分銅で針を 0 に戻し、2 回のつり合いの位置の差を調べましょう。":
        "紫の点は校正尺から予測した分銅の位置です。10 μN に 2 回の位置の差を掛け、磁力が働く 2 回の腕の長さの和で割ります。"];
    }
    return [false,"Στ = "+t+" μN·cm   x = "+d+" cm","天びんのゼロ点のずれは不明です。"];
  });

lab("eddy-current","渦電流の減速路",
  "アルミ板が 16 J で進入します。右へドラッグして 3 つの磁場を通します。下ほど制動が強く、3 本の横線ではその時点の運動エネルギーを 0、25、50% 奪います。各区間の吸熱は 6 J 以下、出口で 4.5 ± 0.1 J にしてください。途中で止めても構いません。",
  "アルミ板が磁場に出入りすると渦電流による制動で運動エネルギーが熱に変わります。同じ深さでも運動エネルギーが大きいほど発熱します。経路の高さと発熱量を比べ、強い制動を後半に残してください。",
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
        u.legacy("roll","アルミ板を進める",n<3?x=>[rnd((x-22)/145,n,3),...s.slice(1)]:null);
        u.legacy("rewind","入口に戻す",()=>[0,...s.slice(1)],"btn");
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
      u.trace("course","アルミ板を磁場に通す",px,py,n===3?null:points=>{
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
      u.btn("retryCourse","入口に戻す",()=>[0,0,0,0,22,115,n,...z]);
      const note=z.slice(0,n).map(v=>f(v*2.5,1)+"%").join(" / ");
      const good=n===3&&h<=6&&(old?e===4.5:Math.abs(e-4.5)<=.1+1e-9);
      return [good,"K = "+f(e,3)+" J · Qₘₐₓ = "+f(h,3)+" J · "+n+"/3"+(note?" · "+note:""),
        h>6?"この区間が過熱しました。入口に戻し、紫の円より上を通して制動を後半に回します。":
        n<3?"紫の円は前回の通過位置です。各区間の中心を通るときだけ測ります。区間の間で止めることもできます。":
        e>4.5?"出口の運動エネルギーが大きすぎます。次は後半で紫の円の少し下を通し、制動を強くします。":
        "出口の運動エネルギーが小さすぎます。次はどこかの区間で紫の円の少し上を通し、損失を減らします。"];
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
    u.drag("roll","アルミ板を進める",22+145*n,110,n<3?x=>[rnd((x-22)/145,n,3),...s.slice(1)]:null);
    u.btn("rewind","入口に戻す",()=>[0,...s.slice(1)]);
    return [n===3&&e===4.5&&h<=6,"K = "+f(e,3)+" J     Qₘₐₓ = "+f(h,3)+" J",h>6?"過熱した区間がある。入口に戻して熱負荷を分散。":"毎回残ったエネルギーに対する割合で減速する。"];
  });

lab("em-polarization","電力は同じ。波の山はどこへ？",
  "送信電場が時計回りに 25° 回転しました。金色は最初の波の同期再生、緑色は今の受信波です。赤い端で投影を調節し、右下の遅延線を引いて合成波の実効値を 0.30 V 以下にしてください。",
  "ダイポールが受けるのは軸方向の電場成分です。実効値で校正した位相検出電圧は X = 4 cos(θ − θE) V で、負号は逆相を表します。電力計は正負を区別しません。同振幅で同相なら半周期、逆相なら 1 周期遅らせると打ち消し合います。",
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
      u.legacy("dipole","受信ダイポールの赤い端",(x,y)=>{
        const next=orient(x,y);return [next,next===a?test:0];
      });
      u.legacy("sample","同期検波で測定",test?null:()=>[a,1],"btn");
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
      u.drag("receive","受信ダイポールの赤い端",...pos(a,87),(x,y)=>[orient(x,y),0,d]);
      u.drag("delay","同期遅延線",282+1.6*(d-25),204,x=>[a,0,rnd((x-282)/1.6+25,25,125)]);
      return [residual<=.3,"θ "+angle(a)+" · ① "+volts(source)+" · X "+volts(X)+" · Δt "+f(d/100)+" T · Σ "+f(residual)+" V",
        delta>.3?"まず波の高さを比べます。赤い端を回して、最初の電圧と同じ値か、符号だけ逆の値を探してください。":
        "波の高さは近づきました。遅延線を引き、緑の山を金色の谷に重ねます。初めから逆相でも半周期の遅れが必要ですか。"];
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
    if(!u.final)u.drag("dipole","受信ダイポールの赤い端",...pos(a,87),(x,y)=>[orient(x,y),0]);
    else u.drag("receive","受信ダイポールの赤い端",...pos(a,87),(x,y)=>[orient(x,y),0,25]);
    return [!!test&&Math.abs(X)<=.30,"E "+angle(E)+" · θ "+angle(a)+" · X "+value+" · P "+watts+(reference?"  ① "+reference:""),
      !test?"電場をアンテナの軸に投影してみます。同位相と逆位相の境目はどの向きでしょうか。":
      X>0?"まだ同位相の成分が残っています。金色と緑色の波の山の位置を比べます。":"二つの波は逆位相です。同位相だった向きに少し戻してみます。"];
  });

lab("antenna-resonance","アンテナの静かな場所を探す",
  "左右の長さを等しくして基本周波数を 250 ± 3 MHz に合わせよう。上のレールでクランプを動かし、節の前後で電流が逆向きになる様子を見る。基本波の振幅を最大値の 8 割以上、第 3 高調波を 2 割以下にし、第 3 高調波に切り替えて確かめよう。",
  "アンテナ中央の電流が右を向く瞬間を基準にすると、第 3 高調波では左右両側の電流は左を向く。クランプを動かすと前の測定位置に白い輪が残る。両端も節だが基本波も弱い。端効果と負荷は無視する。",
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
    u.drag("endL","左の素子",x,112,k=>changing(rnd((240-k)/6,8,36),b),(a+h)+" cm");
    u.drag("endR","右の素子",y,112,k=>changing(a,rnd((k-240)/6,8,36)),(b-h)+" cm");
    L(204,182,276,182,dim);
    u.drag("feed","給電点を動かす",p,182,k=>[a,b,rnd((k-240)/6,-6,6),pos,mode],h+" cm");
    const reading="L "+(a+h)+" cm · R "+(b-h)+" cm · f₀ "+f(freq,1)+" MHz";
    if(!u.final){
      W(240,24,"I / Iₘ = "+f(I(h,1),3),mint);
      return [false,reading+" · RF "+h+" cm · I / Iₘ "+f(I(h,1),3),"全長が変わらなくても給電点は腹からずれることがある。"];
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
    u.drag("probe","アンテナに沿って電流プローブを移動",q,29,k=>[a,b,h,rnd((k-240)/6,-a,b),mode,pos],pos+" cm");
    W(93,221,harmonic?"3 f₀":"f₀",col,17);
    u.tap("mode","基本波と第3高調波を切り替え",49,219,()=>[a,b,h,pos,harmonic?1:3]);
    const sample=t=>f(signed(t)*100,1)+"%";
    W(399,222,sample(pos),col);
    const record=(last==null?"":sample(last)+" → ")+sample(pos);
    const symmetric=a+h===b-h,tuned=Math.abs(freq-250)<=3;
    return [tuned&&symmetric&&low>=.8&&high<=.2&&harmonic,reading+(harmonic?" · 3 f₀":" · f₀")+" · プローブ  f₀ "+f(low*100,1)+"% / 3 f₀ "+f(high*100,1)+"% · I(t) "+record,
      !tuned?"基本周波数を下げると、両端の間に収まる半波長は長くなる？ 短くなる？":
      !symmetric?"給電点を動かすと、一方が伸びてもう一方が縮み、合計が変わらないのはどの二つの長さかな？":
      !harmonic?"第3高調波に切り替え、二つの定常波の節を比べよう。":
      low<.8?"両端ではどちらの電流も小さい。紫の線はアンテナの途中でも交わるかな？":
      "前後で符号が異なれば間に節がある。クランプをその間に戻し、基本波の振幅も確かめよう。"];
  });

lab("compass-field","羅針盤の偏りを補正",
  "コイルを切り、必要な補償磁場の方向を方位目盛に 3° 以内で示します。右の盤で赤い端を北に固定した小磁石を動かします。中心の磁針を北 ±3° に、合成磁場を 25 ± 1 μT に戻します。灰色の円内には磁石を置けません。",
  "2 回目は西向きに 15 μT 補いました。針は北を向いても 10 μT 足りません。小磁石の向きを固定すると、中心に対して対称な 2 点が同じ磁場を作ります。同じ方向から近づけると磁場は急に強くなります。",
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
    if(u.final&&cx==null)u.legacy("pad","コイルの磁場の成分",mount);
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
        u.drag("pad","コイルの磁場の成分",sx,sy,mount);
      }else{
        P([[357,117],[sx,117],[sx,sy]],gold,2);
        if(a||b)A(357,117,sx,sy,blue,4);
      }
    }
    if(u.final)u.drag("trimMagnet","磁石の位置 · 赤い端は北向き",357+18*(plate?mx:-a),117-18*(plate?my:b),(p,q)=>{
      const x=rnd((p-357)/9,-8,8)/2,y=rnd((117-q)/9,-8,8)/2;
      if(Math.hypot(x,y)<2)return cx==null?[a,b,h]:[a,b,h,cx,cy];
      return [a,b,h,x,y];
    });
    const target=Math.atan2(-15,10)*360/tau,correct=Math.abs(h-target)<=3;
    L(...at(143,119,75,deg(h-90)),...at(143,119,90,deg(h-90)),blue,4);
    u.drag("bearing","補正磁場の方位",...at(143,119,83,deg(h-90)),(p,q)=>[a,b,5*rnd(Math.atan2(p-143,119-q)*36/Math.PI,-36,36),...(cx==null?[]:[cx,cy])]);
    if(plate){
      const northOK=Math.abs(angle)<=deg(3),strength=Math.abs(r-25)<=1;
      return [northOK&&strength&&correct,
        "θ "+f(angle*360/tau,1)+"° · B "+f(r)+" μT · θc "+h+"° · E "+f(east)+" / N "+f(north)+" μT",
        !northOK?"灰色の円の中心が測定点です。右の小さな青い点は、そこに磁石を置いたときに中心で生じる磁場の向きを示します。北西と南東を試してみましょう。":
        !strength?"針は北を向きましたが、強さが違います。同じ方向に沿って遠ざけたり近づけたりすると強さが変わります。":
        "方位目盛の青い点を補償磁場の方向に移します。右の盤で東と北の成分を読み、磁石の位置と作り出す磁場の向きの違いに注目してください。"];
    }
    // The chart shows only the coil. Report the resultant components too.
    // The blue target mark is independent of the field and belongs to the last stage.
    const componentReadout="θ = "+(r?f(angle*360/tau,1)+"°":"–")+"    B = "+f(r)+" μT";
    const detail=u.final?"   θc = "+h+"°":" · E "+f(x)+" / N "+f(y)+" μT";
    return [x===0&&y===25&&correct,componentReadout+detail,!x&&y===25&&!correct?"補正コイルの合成磁場は北西向き。北から西は負の角度で、東西成分と南北成分の大きさの比が正接の絶対値になる。":x?"東西のコイルで針を北に戻そう。":"北を向いても弱ければ南北方向を補おう。"];
  });

lab("electromagnet","鉄片を持ち上げる省電力コイル",
  "コイルの長さは 10 cm。巻数を替え、鉄心を入れて吊り上げよう。吊り上げと保持には各 20 mT 以上が必要。吸着後は電流を下げられる。各段階は 2 W 以下、吊り上げ 1 秒と保持 4 秒の合計は 3.5 J 以下。実効比透磁率は空心で 1、鉄心入りで 10、吸着後は 20。",
  "鉄片が密着すると空隙が減り、同じ電流でも磁場が強くなる。ここで電流を下げれば、後半 4 秒の I²R による消費を大きく減らせる。落ちたら再び吊り上げ電流で空隙を越える必要がある。",
  [1,0,4,0],[["insert",164,25],["turns",250,168],["power",235,206],["lift"],["power",130,206]],([n,c,j,k,start],u)=>{
    const hold=u.final&&start!=null,clear=hold?[0]:[];
    if(u.final&&!hold)u.archive?.("上のレールに沿って鉄心をコイルの中に入れたり外したりし、巻き数と電流を変えよう。磁場が 20 mT 以上、消費電力が 2 W 以下になるようにして、持ち上げてみよう。コイルの長さは 10 cm、鉄心の実効比透磁率は 10。","理想長コイルの磁場は透磁率、巻き数、電流に比例する。巻き数を増やすと抵抗は増すが、小さな電流で目標を達成できる。",null);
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
    if(!hold)u.legacy("core","鉄心を出し入れ",()=>[n,1-c,j,0],"tap");
    u.drag("insert","鉄心のスライダー",core,25,(x,y)=>{
      if(Math.abs(y-25)>40||Math.abs(x-(c?42:164))>42)return [n,c,j,k,...(hold?[start]:[])];
      return [n,1-c,j,0,...clear];
    });
    for(let m=1;m<=4;m++){
      const x=47+50*m;
      if(m===n)L(x,153,x,167,blue,3);
      socket(x,168,steel,6);
      C(x,168,4,m===n?gold:dim);
    }
    u.drag("turns","巻き数を変える",47+50*n,168,x=>[rnd((x-47)/50,1,4),c,j,0,...clear],"N = "+n*100);
    u.drag("power","励磁電流",60+j*35,206,t=>{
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
      u.tap("lift","試し吊り",408,173,()=>[n,c,j,1,b>=20?j:0]);
      return [pass,"μᵣ "+(lifted?20:c?10:1)+" · B "+f(B)+" mT · "+f(w)+" W"+(lifted?" · "+f(start/10)+" A → "+i+" A · "+f(pick)+" + "+f(4*w)+" = "+f(total)+" J":""),
        k===2?"保持電流が小さすぎて鉄片が落ちた。吊り上げ電流に戻してからもう一度試そう。":
        !lifted?"まだ空隙がある。巻数と電流の積を増やすか、鉄心を入れ、鉄片が吸着するまで試そう。":
        pick>2?"吊り上げ時点で 2 W を超えた。巻数を増やし、吊り上げ電流を下げてやり直そう。":
        "紫の印は吊り上げ時の電流。鉄片が密着したので、電流だけを下げて鉄片と消費エネルギーを見よう。"];
    }
    R(306,155,130,36,bg,k?lifted&&ok?mint:red:steel,9);
    W(351,173,k?lifted?w>2?"P > 2 W":"↑":"—":"↑ ?",k?lifted&&ok?mint:red:ink,16);
    if(u.final)u.tap("lift","試し吊り",408,173,()=>[n,c,j,1]);
    else{
      u.legacy("lift","試し吊り",()=>[n,c,j,1],"tap");
      u.tap("pull","試し吊り",408,173,()=>[n,c,j,1,0]);
    }
    return [!!k&&ok,"B = "+f(b)+" mT    P = "+f(w)+" W",b<20?"鉄心を入れるかアンペア回数を増やして磁場を観察。":"I²R を比べ、電流を下げて節電しよう。"];
  });

lab("dc-motor","始動抵抗の引き継ぎ",
  "始動抵抗 R を 2 等分する。電流がしきい値以下になると、まず A を短絡し、新しい電流で B を判定する。R と 2 つの電流しきい値を選び試運転する。0、2、4、6、8 V の各点で、切替後の電流は 2～3 A、直前の点からの増加は 0.5 A 以下にする。",
  "電源電圧から逆起電力を引いた分が抵抗にかかる。磁束一定ならトルクは電流に比例する。2 段を同時に短絡すると、電流が範囲内でもトルクが急増することがある。ここで比べるのは隣り合う測定点で、途中の瞬間的なピークは測っていない。",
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
      u.archive?.("始動抵抗を選び、リレーを動かして逆起電力がどこまで上がったら抵抗を短絡するか決める。0 に置いて手動で 1 回切り替えてもよい。0、2、4、6、8 V の 5 点で電流を 2～3 A に保とう。","電源電圧から逆起電力を引いた分が抵抗にかかる。2 回の試運転で回転が速くなると電流が減ることが分かった。2 Ω の始動抵抗なら初めの 3 点は範囲に収まり、その後に短絡するとトルクが回復する。",null);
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
      u.drag("relay","短絡リレー",148+21*trip,149,x=>{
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
        u.drag(j?"tripB":"tripA",j?"B 段の短絡しきい値":"A 段の短絡しきい値",144+6*t,y,x=>{
          const v=rnd((x-144)/6,0,30);
          return v===t?[e,r,n,...data]:armed(r,j?cams[0]:v,j?v:cams[1]);
        },t/10+" A");
      }
      u.drag("rheostat","始動抵抗の合計",106+39*r,215,x=>{
        const value=rnd((x-106)/39,0,5);
        return value===r?[e,r,n,...data]:armed(value,...cams);
      },r+" Ω");
      u.btn("run","2 段短絡で試運転",n?null:()=>{
        const saved=[],latches=[-1,-1];let stage=0;
        for(let z=0;z<=8;z+=2){
          const current=()=>(12-z)/(2+r*(2-stage)/2);
          while(stage<2&&current()<=cams[stage]/10)latches[stage++]=z;
          const value=current(),step=value-(saved.at(-1)??value);
          saved.push(value);
          if(!safe(value)||step>.5||z===8)return [z,r,1,-2,...cams,...latches,...saved];
        }
      });
      u.btn("stop","再始動",n?()=>armed(r,...cams):null);
      const jump=rise(e/2),step=n&&e?f(i-hist[e/2-1],3)+" A":"—";
      const pre=(12-e)/(2+series(e-1)),before=events.includes(e)?f(pre,3)+" → ":"";
      return [e===8&&safe(i)&&!jump,
        "R "+r+" Ω · A / B "+cams.map(x=>x/10).join(" / ")+" A · E "+e+" V · Rₛ "+series(e)+" Ω · I "+before+f(i,3)+" A · ΔI "+step,
        !n?"短い線は前の試運転での電流。リレーが閉じるのが遅すぎたら、しきい値をどちらへ動かす？ 閉じると再始動まで短絡を保つ。":
        !safe(i)?i<2?"電流が足りない。次のリレーのしきい値を上げると、早く短絡できるだろうか？ A が閉じると B が測る電流も変わる。":
        e?"この点の電流が大きすぎる。外したばかりの抵抗をもう 1 点分残せるだろうか？":"電流が大きい。直列抵抗を増やそう。":
        "電流は範囲内だが、直前の点からの増加が大きすぎる。隣り合う棒を比べ、2 段の短絡をずらすか、片方を早めてみよう。"];
    }
    u.drag("rheostat","始動抵抗を微調整",106+39*r,215,trip||e<8?x=>{
      const value=rnd((x-106)/39,0,5);
      return trip&&value!==r?reset(value):[e,value,n,...data];
    }:null,r+" Ω");
    if(trip)u.btn("run","自動短絡で試運転",n?null:()=>{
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
        u.legacy("run","次の停止まで加速",advance,"btn");
        u.btn("coast","次の停止まで加速",advance?()=>[...advance(),-2]:null);
      }else u.btn("run","次の停止まで加速",advance);
    }
    u.btn("stop","再始動",e||trip&&n?()=>reset(r):null);
    const mode=trip?"Eᵣ "+trip+" V   ·   "+(short(e)?"短絡済み":"直列接続"):Math.max(0,n-1)+" / 1";
    return [e===8&&safe(i)&&n===(trip?1:2),"E = "+e+" V     I = "+f(i)+" A   ·   "+mode,
      trip&&n?(short(e)?"短絡後の電流は内部抵抗で決まる。その位置で短絡するのは早すぎなかったかな？":"前の 2 回の試運転の目印を比べよう。短絡前に止まったなら、始動抵抗と設定値のどちらを先に確認すればいいかな？"):
      n>2||e===8&&!safe(i)?"終点の電流と途中変更の回数を調べ、始動から別の組み合わせを試そう。":
      i>3?"電流が大きい。直列抵抗を増やそう。":
      i<2?"どの目盛りから電流が不足したかな。始動抵抗を小さくしてみよう。":
      "今なら加速できる。各目盛りは区間の始めの電流を示す。"];
  });

lab("tangent-galvanometer","磁針を隠して N 極の方位を予測しよう",
  "−150 mA に切り替え、磁針を隠します。2 回の校正から地磁気とコイルの磁場を推定し、金の矢印で合成磁場を描いて確かめます。右が東、上が北。許容差は方位 1.5°、大きさ 1.5 μT です。",
  "地磁気の水平成分 Bₕ は北向き、コイルの磁場 Bc は東西向きです。磁針は合成磁場に沿い、tan θ = Bc/Bₕ は電流に比例します。電流を逆にすると東西成分だけが反転します。合成磁場の大きさは直交する 2 成分の二乗和の平方根です。",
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
        u.legacy("sight","正接目盛りの照準線",x=>{
          const n=rnd((x-174)*20/78,-40,40);return [I,n,n===m?test:0];
        });
        u.legacy("inspect","方位を確認",test?null:()=>[I,m,1],"btn");
      }
      u.drag("fieldTip","合成磁場の矢印 · 東／北",tx(bx),ty(by),(x,y)=>{
        const a=rnd((x-174)/3,-49,49),b=rnd((135-y)/3,2,35);
        return [I,m,a===bx&&b===by&&!old?test:0,a,b];
      });
      u.btn("compare","磁針と磁場計で照合",test?null:()=>[I,m,1,bx,by]);
      const diff=!test||pass?"":!alignment?(bx/by>t?"N 極は照準線の左側です":"N 極は照準線の右側です"):
        norm>expected?"方向は正しく、矢印が長すぎます":"方向は正しく、矢印が短すぎます";
      return [test&&pass,current(I)+" · E "+signed(bx)+" μT · N "+by+" μT · θ* "+angle(bx/by)+" · "+f(norm,1)+" μT"+(diff?" · "+diff:""),
        diff&&alignment?"向きが同じでも長さは違います。どちらかの Bc を x/h で割って地磁気の水平成分を求めます。":
        "紫は校正電流です。Bc は電流に比例し、地磁気の水平成分は一定です。Bc と x/h から北向きの成分を求めましょう。"];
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
      u.drag("plug","校正用の電流プラグ",live,218,(x,y)=>{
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
    if(u.phase!==1)u.drag("sight","正接目盛りの照準線",x(q),57,x=>{
      const n=rnd((x-174)*20/78,-40,40);
      return [I,n,n===m?test:0];
    });

    return [false,current(I)+" · Bc "+signed(I/5)+" μT · θ "+angle(t)+" · θ* "+angle(q)+" · x/h "+signed(q,2),
      "二つの電流と正接の値を比べます。負の電流に切り替えると、N 極は磁北のどちら側を向くでしょうか。"];
  });

lab("cyclotron-frequency","イオンの加速位相を保つ",
  "交流電源が先に始動し、正イオンは 1～8 μs 遅れて入る。スライダーで遅延を選び、スイッチで電源の初期極性を切り替えよう。右図は入射時刻が時間の起点で、紫は前回の記録。周期と入射時刻を合わせ、3 回の通過で毎回 1 目盛りずつ加速させよう。",
  "周期で半周後の電場が反転するかが決まる。入射を遅らせると 3 つの測定点が一緒に別の位相へ移る。毎回電場がピークで、かつイオンの運動方向と同じ向きでなければならない。",
  [12,-1,0],[["rf",363,194],["phase"],["delay",108,224],["launch"]],([p,s,launched,delay],u)=>{
    const timed=u.final&&delay!=null,extra=timed?[delay]:[];
    if(u.final&&!timed)u.archive?.("2 回目に半目盛りしか増えなかった先ほどの波形と比べよう。逆方向に隙間を通るときにも最も強い加速電場に出合うように交流周期と初期極性を調整し、イオンを注入しよう。3 回とも 1 目盛りずつ増やそう。","非相対論的な回転周期は速さに依存しない。半周ごとに電場が反転し、正電荷はすき間を通るたびにエネルギーを得る。",null);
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
      u.drag("delay","入射を遅らせる",12+24*delay,224,x=>[p,s,0,rnd((x-12)/24,1,8)],delay+" μs");
      W(235,182,"+"+delay+" μs",gold,15);
    }else W(120,227,"K₀ = 0.5",ink,14);
    L(275,194,451,194);for(let j=0;j<=8;j++)L(275+22*j,188,275+22*j,200,dim);
    W(363,223,p+" μs");
    u.drag("rf","交流周期",275+22*(p-4),194,x=>[rnd((x-275)/22+4,4,12),s,0,...extra],p+" μs");
    R(92,14,62,14,bg,steel,5);
    for(const d of [-1,1])C(123+d*23,21,4,d*s>0?blue:red);
    u.tap("phase","初期極性を交換",123,21,()=>[p,-s,0,...extra]);
    P([[28,45],[28,70],[103,70]],gold,2.5);
    if(u.phase===1){
      u.legacy("launch","イオンを入れる",launched?null:()=>[p,s,1],"tap");
      u.tap("inject","イオンを入れる",28,45,launched?null:()=>[p,s,1,3]);
    }else u.tap("launch","イオンを入れる",28,45,launched?null:()=>[p,s,1,...extra]);
    return [energy.length===3&&K>3.499,"T = "+p+ " μs    E₀ "+(s>0?"→":"←")+(timed?" · t₀ "+delay+" μs · E(t₀)/Eₘ "+f(v(0)):"")+"    K  "+[.5,...energy].map(z=>f(z)).join(" → "),
      launched&&!energy.length?"最初の電場が進行方向と逆で、イオンはすき間を通り抜けられない。":
      timed&&launched&&energy.length<3?"次のすき間の通過中に運動エネルギーが尽きた。周期を変えて、電場の反転が早すぎないか見よう。":
      timed?"まず 3 点を山と谷に交互に合わせよう。次に最初の点を見ると、入射時に必要な力はどちら向き？":
      "三つの点は順に右、左、右へ進むときの電場だ。運動エネルギーの増加量を比べよう。"];
  });

lab("mutual-induction","一つの電流ピークと二つの誘導電圧",
  "一次電流の上限は 2 A。左下から電流波形の平らな区間の両端を描きます。始点と終点は自動で 0 につながります。二次コイルを動かし、−6 mV が 2 秒、0 V が 1 秒、+12 mV が 1 秒となるようにします。",
  "平らな区間でも電流は流れますが、磁束が変化しないので誘導電圧はありません。増加時と減少時の電流変化は逆で、電圧を時間で積分した値は打ち消し合います。相互インダクタンスを大きくすると低いピーク電流でも同じ波形が作れます。",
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
    if(!u.final)u.drag("peak","三角波の頂点",x,y,peak);
    else{
      if(!flat)u.legacy("peak","三角波の頂点",peak);
      // Use the first and last contact with the highest current tick.
      // The pulse generator connects the two ends to zero automatically.
      u.trace("plateau","電流波形の平らな区間を描く",45,205,points=>{
        const ticks=points.slice(1).map(([x,y])=>[rnd((x-45)*8/186,1,7),rnd((205-y)/19.5,1,8)]);
        const top=Math.max(...ticks.map(p=>p[1])),crest=ticks.filter(p=>p[1]===top).map(p=>p[0]);
        return [Math.min(...crest),top,m,Math.max(...crest)];
      });
      u.drag("link","二次コイルを動かす",386-15*(m-4),47,p=>[d,j,2*rnd(2+(386-p)/30,1,4),...(flat?[end]:[])]);
    }
    const read="Iₘ = "+i+" A · U₂ "+f(a)+(flat||awaiting?" / 0":"")+" / +"+f(b)+" mV · "+m+" mH"+
      (flat||awaiting?" · Δt "+f(t)+" / "+f((e-d)/2)+" / "+f((N-e)/2)+" s":"");
    const matched=d===4&&a===-6&&b===12&&i<=2&&(flat?end===6:m===6);
    return [matched,read,
      !flat?"左下から最初の頂点に移り、水平に次の頂点まで描きます。指を離すと信号源が 4 秒の波形を完成させます。":
      e===d?"頂点が 1 つだけです。同じ高さを横にたどると電圧 0 の区間ができます。":
      i>2?"赤線は電流の上限だ。コイルを近づけると、小さい電流でも同じ電圧を得られるかな。":
      "1 目盛は 0.5 秒です。2 つの頂点の水平距離が無電圧の時間を決め、コイルの間隔が両区間の電圧を同時に変えます。"];
  });

lab("biot-savart-axis","二つの円環で作る一様磁場",
  "半径各 10 cm の同じ向きに電流が流れる 2 つのループの間隔を調整し、最も広い一様磁場を探そう。中心から 2 つの金色の境界まで、1 cm ごとの値が中心の ±1% 以内で、外側の次の目盛りは範囲外。グラフ脇のボタンで磁場と拡大した相対偏差を切り替えられる。",
  "近すぎると中央が山、遠すぎると谷になる。間隔が半径に近いとき、中央付近で両ループの曲率が打ち消し合う。離れた位置と中心の値が同じでも、その間に山があるかもしれない。1 目盛りずつ確かめよう。",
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
      u.drag("spread","間隔を左右対称に変える",x(b),168,t=>{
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
      u.tap("scale","相対偏差に切り替える",419,18,s>0?()=>[a,b,s,h,1-raw]:null);
      W(76,116,"±"+h+" cm",gold,14);
      u.drag("span","一様な範囲の半幅",end,110,t=>[a,b,s,rnd((t-240)/12,1,10),raw],"±"+h+" cm");
    }
    if(u.final){
      u.legacy("reverse",s>0?"右のコイルを逆につなぐ":"同じ向きに戻す",()=>[a,b,-s],"btn");
      u.btn("flipRight",s>0?"右のコイルを逆につなぐ":"同じ向きに戻す",()=>[a,b,-s,h,raw]);
    }else u.btn("reverse",s>0?"右のコイルを逆につなぐ":"同じ向きに戻す",()=>[a,b,-s]);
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
        s<0?"逆接続で中心の磁場がゼロになると、割合の基準にできない。":
        !flat?"偏差が青枠の外なら 1% を超えている。定規を短くするか、ループの間隔を調整して中央が山か谷か見よう。":
        outside<=1?"外側の白い輪がまだ範囲内にある。定規を延ばそう。":
        "次の目盛りは範囲外。ループの間隔を変え、中央の曲線を平らにして枠内により多くの目盛りが入るか試そう。"];
    }
    return [false,v.map(q=>f(q,2)).join(" / ")+" μT","左右対称に置き、間隔を変えて中央の曲線の曲がり方を見よう。"];
  });

lab("solenoid-field","ケース越しにコイルの長さを測る",
  "コイルの中心は外筒の中央とは限らない。背景を引いた緑の点がピークの半分まで下がるのはどこ？ 左右のカーソルを両端に合わせ、半径用ノギスで右端の内外の磁場の差を調べる。電流と単位長さあたりの巻数を固定し、金の曲線と実測値の差の二乗平均平方根を 1 μT 未満にする。",
  "電源を切って 2 点で測ると、軸に沿って直線的に変わる背景磁場がわかる。背景を引き、磁場がピークの約半分になる 2 点を探す。その中点がコイルの中心、間隔が長さの目安になる。端での磁場の減り方は半径にもよる。",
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
      const move=t=>rnd((t-240)/10,-20,20),label=on?"電源を切って背景を測る":"電源を入れて全磁場を測る";
      u.drag(offset?"traverse":"probe","軸に沿って走査する",X(z),174,t=>sample(move(t),on),z+" cm");
      u.tap(offset?"power":"supply",label,450,24,()=>sample(z,1-on));
      if(offset){
        u.legacy("probe","軸に沿って走査する",t=>sample(move(t),on,false));
        u.legacy("supply",label,()=>sample(z,1-on,false),"tap");
      }
      return [false,"x = "+z+" cm   B = "+f(raw(z,on),1)+" μT   ·   I  "+n+"/41   ·   0 A  "+dark.length+"/41",""];
    }
    const error=Math.sqrt(sum/n);
    P(path(92,t=>[X(t*40-20),Y(fit(t*40-20))]),gold,2);
    loop(X(west),168,20*h,r*20,2*h,gold);
    W(239,14,"B − B₀    /    μT",mint,14);
    if(!offset)u.archive?.("緑の点は青い背景を引いた値。両側で磁場が中央の約半分になる位置を測り、半径用ノギスで端の内外の磁場差を比べよう。電流と単位長さあたりの巻数を保ち、金色の線と測定値の二乗平均平方根誤差を 1 μT 未満にする。","背景磁場は軸上で直線的に変わるため、電源を切って二か所で測れば推定できる。差し引いた後の急な変化の位置は主にコイルの長さ、傾きは半径にも依存する。ケースの両端で磁場がゼロになるとは限らない。",null);
    if(!offset)u.legacy("model","予測用コイルを伸縮する",(t,v)=>[z,rnd((t-240)/10,3,18),rnd((168-v)/5,1,6)/2,on,...log]);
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
      u.drag("west","左端のカーソル",X(west),80,t=>fitEnds(rnd((t-240)/10,-18,-3),east),west+" cm");
      u.drag("east","右端のカーソル",X(east),80,t=>fitEnds(west,rnd((t-240)/10,3,18)),east+" cm");
    }else u.drag("ends","半値幅の測定子",X(h),80,t=>[z,rnd((t-240)/10,3,18),r,on,...log],2*h+" cm");
    u.drag("caliper","半径用ノギス",462,219-28*r,(_,y)=>[z,h,rnd((219-y)/14,1,6)/2,on,...log,...(offset?[mid]:[])],r+" cm");
    if(offset)return [error<1,
      "x₁ / xₘ / x₂ = "+west+" / "+mid+" / "+east+" cm · L = "+2*h+" cm · r = "+r+" cm · RMS = "+f(error,2)+" μT · B₁ / Bₘ / B₂ ≈ "+f(point(west),1)+" / "+f(value(mid),1)+" / "+f(point(east),1)+" μT · ΔB ≈ "+gap+" μT",
      Math.abs(point(west)-point(east))>4?"カーソル位置の B₁ と B₂ を比べよう。片側だけ高い場合は、その側を外へ動かしてみよう。":
      "両端がともに中点 Bₘ の約半分になる位置を探そう。長いコイルで右端から半径分だけ内外に離れた 2 点の磁場の差は、中点の約 7 割。目盛りの中間では両隣の値で見積もる。"];
    return [error<1, "L = "+2*h+" cm   r = "+r+" cm    ·    RMS = "+f(error,2)+" μT   ·   B(0) = "+f(point(0),1)+"   B(L/2) = "+f(point(h),1)+" μT   ·   ΔB ≈ "+gap+" μT",
      "まず端の B(L/2) を中央の B(0) の半分に近づけよう。長いコイルでは、端から内外に半径ずつ離れた 2 点の差が中央の値の約 7 割になる。半目盛りは両隣の測定値から見積もる。"];
  });

// Compare spatial snapshots at a common phase origin, not time traces.
// At c = 3×10^8 m/s a reference on socket z has wavelength 300/z cm.
// Each display spans the same 150 cm. The two reference sockets also
// set the edges of the ideal receiver used in the following experiment.
function tuneReferences([a,b,k,n,short,panel],u){
  const x=z=>48*z,y=z=>z%2?165:210,lo=Math.min(a,b),hi=Math.max(a,b);
  const channels=[2,3,4,6,8],on=z=>lo<=z&&z<=hi;
  if(panel===1){
    u.legacy("low","下限周波数",t=>[rnd(t/48,1,b-1),b,0]);
    u.legacy("high","上限周波数",t=>[a,rnd(t/48,a+1,9),0]);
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
    u.drag(t?"refB":"refA",t?"B の校正ケーブル":"A の校正ケーブル",x(z),y(z),(p,q)=>connect(t,p,q),z*100+" MHz");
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
  return [false,"基準 A "+reference(a)+" · 基準 B "+reference(b)+" · 受信 "+channels.filter(on).map(z=>100*z).join(" / ")+" MHz",""];
}

lab("em-spectrum","観測局の二つの周波数窓",
  "波長 1 m と 0.5 m の電力は各 30% 以上、他の 3 局は各 10% 以下にします。上の接点を動かして分岐線の長さを選択。上段が開放、下段が短絡です。通過帯域も調節できます。",
  "通過帯域内の 400 MHz は先ほど測った 75 cm に対応します。開放端なら 4 分の 1 波長、短絡端なら半波長で、その周波数の接続点電圧が 0 になります。隣の局の電力も変化します。",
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
      if(!n&&!u.prior[0]?.[5])u.legacy("stub","4 分の 1 波長のノッチ用スタブ",(t,v)=>{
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
      u.drag("line","分岐線の接点 · 上は開放／下は短絡",tip,short?77:29,(t,v)=>{
        if(t<56||v>106)return n?[a,b,0,n,short]:[a,b,k];
        if(t<78)return [a,b,0];
        return [a,b,0,rnd((t-92)/3+40,40,160),v>53?1:0];
      },n?(short?"短絡 ":"開放 ")+f(n/4)+" cm":"OFF");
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
    u.drag("low","下限周波数",x(a),185,t=>band(rnd((t-48)/48+1,1,b-1),b),a*100+" MHz");
    u.drag("high","上限周波数",x(b),185,t=>band(a,rnd((t-48)/48+1,a+1,9)),b*100+" MHz");
    const read=a*100+"–"+b*100+" MHz";
    if(!u.final||k)return [active.join()==="3,6",read+"   × "+(k?k*100:"–")+" MHz   ·   "+active.length+"/5"+(k?" · ℓ = "+f(75/k)+" cm":""),"光速を波長で割って周波数にし、間にある妨害を探そう。"];
    const observed=u.prior[0]?300/u.prior[0][0]:75;
    const result=freq.map(z=>z*100+" · "+f(100*ratio(z),1)+"%").join("  /  ");
    return [freq.every(ok),read+" · "+(n?(short?"短絡 ":"開放 ")+f(n/4)+" cm":"OFF")+"   "+result,
      !ok(3)||!ok(6)?"両方の目標が通過帯域内にあることを確かめます。分岐線で隣の局も弱まります。もう一方の接続も試してください。":
      "先ほどの通過帯域の下限に対応する波長は "+f(observed)+" cm。開放端から最初の電圧の節までは 4 分の 1 波長、短絡端から次の節までは半波長です。"];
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
  u.legacy("bias","逆電圧",x=>[rnd((x-48)/18,0,18),mask,-1,guess]);
  u.legacy("guess","仕事関数の推定値",x=>[v,mask,pick,rnd((x+78)/16,13,31)]);
  if(!(mask&(1<<v)))u.legacy("scan","同時測定",()=>[v,mask|(1<<v),-1,guess],"btn");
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
    u.drag(j?"pairC":"pairB",j?"C の二接点":"B の二接点",x(q-.5),h-18,p=>{
      const k=rnd((p-107)/13+.5,1,18);
      if(k===q)return s;
      return [...old,j?b:k,j?k:c,mb,mc,d,0];
    });
    reading.push(name+" · "+volts(q-1)+" / "+volts(q)+" V · "+amps(low)+" / "+amps(high)+" nA");
  }
  const at=i=>237+10*(i-1),left=91,right=154;
  R(13,150,187,81,steel,dim,6);
  for(const [i,x] of [left,right].entries()){
    W(x,165,i?"次の目盛":"前の目盛",ink,15);
    C(x,203,11,bg,rows.slice(0,2).every(p=>(i?p.high:p.low)!=null)?mint:gold,3);
  }
  L(36,203,180,203,dim,3);
  C(36,203,13,gold,bg);
  u.trace("rock","レバーを二段引く",36,203,points=>{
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
  u.drag("forecast","D の阻止電圧を予測",at(d),195,x=>{
    const k=rnd(1+(x-237)/10,1,18);
    return [...s.slice(0,8),k,d===k?checked:0];
  });
  R(424,184,34,36,ready?mint:steel,dim,4);W(441,202,"D",bg,17);
  if(ready)u.tap("flash","D を検証",441,202,()=>[...s.slice(0,9),1]);
  const value=checked?amps(low)+" / "+amps(high)+" nA":"待機中";
  W(324,217,value,pass?mint:ink,15);reading.push("D 3.3 eV · "+volts(d)+" V · "+value);
  return [pass,reading.join(" · "),!ready?
    rows.slice(0,2).some(p=>p.low===null||p.high===null)?
    "接点の間隔は 0.1 V です。左から最後まで引くと、一段目で前、二段目で次の目盛を測ります。塗りつぶした点には電流が流れ、白抜きの丸はゼロです。":
    "両方で電流が流れたら右へ、両方ともゼロなら左へ動かします。各管で、電流が流れた次の目盛がゼロになる位置を探します。":
    !checked?"B と C の光子エネルギーの差を求め、阻止電圧の差と比べます。D が初めてゼロになる位置を予測します。":
    low===0?"D は一つ前の目盛ですでにゼロです。前の目盛で電子が届くまで電圧を下げましょう。":
    !pass?"D の次の目盛でも電流が流れています。B か C の光子エネルギーから阻止に必要なエネルギーを引き、D での値を計算します。":
    "二つの予測は D の測定結果と一致しています。光子数だけを増やすと、最初にゼロになる目盛は変わりますか。"];
}
lab("photoelectric","三つの光で二つの停止電圧を探る",
  "B と C の接点をそれぞれ電流が最後に流れる目盛と最初にゼロになる目盛に合わせます。レバーを二段引き、左右両方を実測します。同じ金属に 3.3 eV の D 光を当てたときの阻止電圧を予測し、D で検証します。1 目盛は 0.1 V、仕事関数は 0.1 eV の整数倍です。",
  "阻止電圧で光子のエネルギーから電子の最大運動エネルギーを引くと仕事関数が得られます。B と C はともに 2.1 eV。光子のエネルギーがその間の D では 1.1 V でまだ電流が流れ、1.2 V で初めてゼロになります。",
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
        u.tap("dark"+j,["A で放出なしと予想","B で放出なしと予想","C で放出なしと予想"][j],408,y,seen&&!v?()=>[v,mask,j,guess]:null);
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
      u.drag("guess","仕事関数の推定値",16*guess-78,37,x=>[v,mask,pick,rnd((x+78)/16,13,31)]);
    }
    R(36,185,349,43,bg,steel,9);
    W(20,207,"0",dim,14);
    L(48,207,372,207,steel,4);
    for(let j=0;j<=18;j++)L(48+18*j,196,48+18*j,218,mask&(1<<j)?mint:dim,mask&(1<<j)?4:1);
    W(428,207,(v/10).toFixed(1)+" V",gold);
    u.drag("bias","逆電圧",48+18*v,207,x=>[rnd((x-48)/18,0,18),mask,-1,guess]);
    u.btn("scan",seen?"測定済み":"同時測定",seen?null:()=>[v,mask|(1<<v),-1,guess]);
    // The label records a hypothesis. Feedback uses the measured current
    // at this bias, without naming a different channel as the solution.
    const feedback=!u.phase&&seen&&v===0&&pick>=0?(measured[pick]>0?
      (pick===1?"B を選んだが B の電流は":"C を選んだが C の電流は")+" "+f(measured[pick],1)+" nA"+"で、電子が届いている。":
      "逆電圧がゼロでも A の電流はゼロ。")+" ":"";
    const reading=feedback+(v/10).toFixed(1)+" V · "+readings.join(" · ")+(u.final?" · φ ≈ "+f(guess/10)+" eV":"");
    return [pairs.every(Boolean)&&guess===21,reading,pairs.every(Boolean)?
      "各光子のエネルギーから、電子がちょうど止まるときに必要なエネルギーを引こう。二つの値は一致する。":
      "塗りつぶした点では電流が流れ、白抜きの丸では電流はゼロ。点の間の空いた目盛りを測定し、電流が流れる最後の電圧と、最初にゼロになる電圧の差を 0.1 V にしよう。"];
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
  const label=["空の穴","A","A+B"][slot];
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
  u.drag("carousel","試料台を回す",...tip,(x,y)=>{
    if(Math.hypot(x-75,y-94)<20)return s;
    const t=rnd(1+3*Math.atan2(x-75,94-y)/tau,0,2);
    return [m,b,j,k,t,t===0?24:blank,n,h,first,period];
  });
  W(76,170,"空の穴"+" "+(blank||"—"),blank?mint:ink,14);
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
    u.drag("compose","混合モデルの角を動かす",X(h),Y(n),(x,y)=>[m,b,j,k,slot,blank,
      16*rnd((158-y)/(.47*16),1,15),rnd((x-181)/11,5,16),first,period]);
  }
  for(const [i,t] of [...times,24].entries()){
    const x=190+58*i,hidden=t===24&&!first;
    const col=!active||hidden?dim:Math.abs(residual(t))<=1?mint:gold;
    R(x-26,182,53,49,steel,col,4);
    W(x,195,t+" h",ink,14);
    W(x,216,hidden?ready?"":"?":active?(residual(t)>0?"+":"")+f(residual(t),Math.abs(residual(t))<1?3:2):f(sample(t),1),col,13);
    if(hidden&&ready)u.tap("unseal","翌日の封を開く",x,217,()=>[m,b,j,k,slot,blank,n,h,n,h]);
  }
  const outcome=active?"A "+(256-n)+" · B "+n+" / "+h+" h · "+"当日の最大誤差"+" "+f(loss,3)+" · 24 h "+"予測"+" "+
    f(predict(24))+(first?" · "+f(initial)+" → "+f(sample(24)):""):
    label+" · N₀ = "+sample(0)+" · "+(blank?"背景差引済み"+" "+blank:"—");
  u.legacy("slide","試料の遮蔽板をスライド",(x,y)=>[Math.abs(y-108)<=42?x<37?0:x>49?1:m:m,b,j,k]);
  u.legacy("cover","遮蔽を開閉",()=>[1-m,b,j,k],"tap");
  u.legacy("first","一つ目の時間尺",x=>[m,b,rnd((x-78)/20,0,k-2),k]);
  u.legacy("second","二つ目の時間尺",x=>[m,b,j,rnd((x-78)/20,j+2,16)]);
  return [pass,outcome,!blank?"空の穴を固定した検出器の下に回します。試料がないので残った計数は環境によるものです。":
    !active?"背景を記録しました。A+B に回して、先ほどの A の曲線と比べましょう。灰色の線と白い点は初め重なり、その後なぜ離れますか。":
    !ready?"白い点が混合試料、金色の線があなたのモデルです。B の割合が増えるか半減期が延びると、後半が高くなります。各欄はモデルと測定値の差です。":
    !first?"24 時間後の予測を記録してから封を開きましょう。四回分の結果が合っても、五回目が合うとは限りません。":
    !pass?"翌日の計数は予測より小さくなりました。B の半減期を短くし、初期の割合も増やして初めの値を保ちましょう。":
    "初めは両方の成分が寄与します。翌日の計数はどちらの半減期に敏感でしょうか。"];
}
lab("halflife","混合試料の翌日の予測",
  "回転台の空の穴を検出器の下に置いて背景を測り、混合試料に替えます。A の半減期は先の値です。十字の角を右へ動かすと B の半減期が延び、上へ動かすと B の初期正味計数が増えます。各時刻の誤差を 1 以内にし、翌日の封を開けて検証します。",
  "二つの試料の初期正味計数は同じです。混合試料では A と B がそれぞれの半減期で減衰し、計数を足し合わせます。初めの四つの記録には二通りの説明がありますが、翌日の値で区別できます。一定時間の期待計数を比べ、ランダムな揺らぎは含めません。",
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
    u.drag("slide","試料の遮蔽板をスライド",m?67:19,108,(a,h)=>[Math.abs(h-108)<=42?a<37?0:a>49?1:m:m,b,j,k]);
    u.legacy("cover","遮蔽を開閉",()=>[1-m,b,j,k],"tap");
    const store=m?()=>[m,24,j,k]:null;
    if(b){
      u.legacy("base","背景を記録",store,"btn");
      u.btn("raw","総計数に戻す",()=>[m,0,j,k]);
    }else u.btn("base","背景を記録",store);
    u.drag("first","一つ目の時間尺",x(j),185,a=>[m,b,rnd((a-78)/20,0,k-2),k]);
    u.drag("second","二つ目の時間尺",x(k),185,a=>[m,b,j,rnd((a-78)/20,j+2,16)]);
    return [!m&&b>0&&c(j)*2===c(0)&&c(k)*8===c(0),"B = "+b+"   N₀ = "+c(0)+"   N₁ = "+f(c(j),1)+"   N₂ = "+f(c(k),1)+"   ·   "+drop,b?"灰色の曲線は総計数。開始から1本目の定規までと、そこから2本目の定規までに、それぞれ何回半減したか比べよう。":"閉じると背景だけが残る。まずその値を記録。"];
  });

lab("millikan","撮り逃した油滴の変化を読み取る",
  "C の後、同じ油滴が電子をもう 1 個捕らえた。下の写真から電圧を一つ選ぼう。星印は自分が補った推定値。極板間隔を調整してシャッターを切り、電気力と有効な重力との差を 2% 以内にする。",
  "静止条件は neV/d = W。極板間隔が一定なら 1/V の 1 目盛りが電子 1 個に相当し、A、B、C の余分な電子は 4、5、7 個。欠けたのは 6 個、約 133.3 V の状態だ。次は 8 個なので nV/d を一定にすれば静止する。B の 160 V を使うなら間隔を 4 mm から 6.4 mm に広げればよい。",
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
        u.drag("gap","電圧の逆数の等間隔目盛り",x(5+delta),148,a=>[rnd((a-103)/3.4,10,32),n,v,0,tag,lost],f(delta)+" kV⁻¹");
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
      u.legacy("jump","撮り逃した電圧を補う",insert);
      u.drag("restore","撮り逃した電圧を補う",px,py,(x,y)=>{
        const result=insert(x,y);
        return result[4]?[...result,60]:result;
      },tag?voltage(lost):"—");
      L(56,185,424,185,steel,5);
      for(let j=1;j<=9;j++){
        const x=56+46*(j-1);
        C(x,185,5,j===n?gold:dim,bg);
        W(x,212,j,j===n?gold:ink);
      }
      u.drag("count","1 枚目の余分な電子の数",56+46*(n-1),185,x=>[g,rnd((x-56)/46+1,1,9),v,0,tag,lost,...(d?[d]:[])],"n = "+n);
      return [false,gap+" · nV   A "+200*n+" V · "+(tag===1?"A–B":tag===2?"B–C":"?")+"   "+(tag?(n+tag)+" × "+voltage(lost)+" = "+voltage((n+tag)*lost):"—"),""];
    }
    if(!d)u.archive?.("同じ油滴がもう 1 個の電子を捕らえた。極板間隔は 4 mm から 6 mm に変わるが、浮力を差し引いた重さは変わらない。4 枚目の電圧を設定してからシャッターを切り、電気力とこの重さの差を 2% 以内にしよう。",
      "静止浮遊の条件は neV/d = W。極板間隔が一定の写真では、1/V の 1 目盛りが電子 1 個に対応する。余分な電子は A、B、C で順に 4、5、7 個。撮り逃したのは 6 個で約 133.3 V の状態だった。4 枚目は 8 個で極板間隔も広がる。nV/d を一定に保つには 150 V が必要になる。",null);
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
      u.drag("spacing","極板間隔の調整棒",256,position(d),(_,y)=>{
        const next=rnd(40+(y-30)/3.5,40,80);
        return [g,n,v,next===d?test:0,tag,lost,next,frame];
      },d/10+" mm");
      L(32,203,410,203,steel,5);
      values.forEach((value,j)=>{
        const x=65+115*j;
        socket(x,203,frame===j?gold:dim,6);
        W(x,226,"AB*C"[j]+" "+voltage(value),frame===j?gold:dim,15);
      });
      u.drag("film","写真から電圧を選ぶ",frame<0?32:65+115*frame,203,x=>{
        const j=rnd((x-65)/115,0,3);
        return [g,n,values[j],j===frame?test:0,tag,lost,d,j];
      },frame<0?"—":voltage(v));
    }else{
      W(145,175,"d    4 mm  →  6 mm",gold,15);
      L(40,203,440,203,steel,6);ticks(40,203,440,203,40,4);
      for(let i=60;i<=260;i+=40)W(40+2*(i-60),229,i,dim,14);
      R(40+2*(v-60)-6,194,12,18,gold,bg,2);
      u.drag("preset","極板間の電圧を設定",40+2*(v-60),203,x=>{
        const next=rnd((x-40)/2+60,60,260);
        return [g,n,next,next===v?test:0,tag,lost];
      },voltage(v));
    }
    if(!test&&(!d||frame>=0))u.tap("expose","シャッターを切る",143,92,()=>[g,n,v,1,tag,lost,...(d?[d,frame]:[])]);
    return [!!test&&hit,"A "+n+" × 200 V / 4 mm · D "+(n+4)+" × "+(d&&frame<0?"—":voltage(v))+" / "+(d||60)/10+" mm · (Fₑ − W)/W "+(test?(net>0?"+":"")+f(net*100,2)+"%":"—"),
      d&&frame<0?"まず写真の電圧を一つ選ぶ。A と新しい写真で nV/d が等しくなるよ。":
      !test?"電場の強さは電圧を極板間隔で割った値。A と D で、何と何の積を一定にすればよいかな。":
      hit?"油滴はまだ中心線の近くにある。極板間隔を変えた後の nV/d は元の値とのずれが 2% 以内だ。":
      net>0?"油滴が上がった。電気力が浮力を差し引いた重さを上回っている。電子がさらに 1 個増えると、浮遊に必要な電場の強さはどう変わるかな。":"油滴が下がった。電気力が足りない。極板間隔が変わると、nV が同じでも電気力が変わる。"];
  });

lab("rutherford","散乱ビームを横の検出器へ",
  "紫は前回の軌跡、金色は今回の入射側の予測。コリメーターの高さと運動エネルギーを調節して発射し、上側 90°（K₀）と下側 45°（2K₀）の検出器に当てよう。許容差は 2°。右の微調整レバーで修正できる。",
  "同じ高さなら速いほど曲がりにくく、同じ運動エネルギーなら核から離れるほど曲がりにくい。2 回の出射方向を比べてどちら側から近づけるかを決め、偏角の大きさから次の高さを考えよう。",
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
    u.drag("offset","入射位置",54,y,(x,z)=>[rnd(120-z,-79,79),e,k,...keep],"b = "+b);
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
    u.drag("fine","入射位置の微調整",415,121,(x,z)=>{
      const n=Math.abs(x-415)<=58&&Math.abs(z-121)<=58?rnd((121-z)/13,-3,3):0;
      return [clamp(b+n,-79,79),e,k,...keep];
    },"b = "+b);
    u.btn("energy","エネルギーを変更",()=>[b,e%3+1,k,...keep]);u.btn("shoot","検出器へ発射",()=>[b,e,k|ok,...(masked?[b,e]:[])]);
    if(masked){
      const last=2*Math.atan2(20/energy,Math.abs(prev))*360/tau*(prev<0?-1:1);
      const error=energy===1?last-90:last+45;
      return [k===3,"K = "+e+" K₀ · b = "+b+" · "+(k===3?2:k?1:0)+"/2 · 前回 "+energy+" K₀ · b = "+prev+" · θ "+f(last,1)+"°"+(energy<3?" · Δθ "+f(error,1)+"°":""),
        !same?"出射角は発射後に記録される。微調整は 1 目盛り 1 単位で、離すと中央に戻る。":
        energy===3?"まず運動エネルギーを目標の倍率に合わせよう。高さを保ったままエネルギーを下げると、もっと曲がる？":
        energy===1&&last<0||energy===2&&last>0?"反対側に散乱した。核の中心を越えて入射ビームを移してみよう。":
        Math.abs(error)<=2?"こちらには命中した。反対側も試そう。":
        "前回の偏角と比べよう。曲がりすぎるときは核の中心から離そう。"];
    }
    return [k===3,"K = "+e+" K₀    ·    b = "+b+"    ·    θ = "+f(t,1)+"°    ·    "+(k===3?2:k?1:0)+"/2","まず、原子核のどちら側を通すかを決めよう。右の微調整レバーは1目盛りで高さが1単位変わり、離すと中央に戻る。角度は遠方での散乱方向から求める。"];
  });

lab("blackbody","星の光からその大きさを求めよう",
  "基準星は 3000 K、年周視差は p₀。紫の点は半年を隔てた X 星の見かけの位置の両端、金の輪は模型です。下のスライダーで両者を重ね、視差の差を 0.03 p₀ 以内に。ピークから温度を推定し、絞りで露光を合わせます。ピークの差は 25 nm 以内、全放射束の比と 0.444 の差は 0.02 以内です。",
  "基線が同じなら年周視差は距離に反比例します。紫の 2 点の間隔は年周視差の 2 倍です。X 星の年周視差は基準星の半分なので距離は 2 倍。ピークは約 725 nm、温度は約 4000 K。受け取る全放射束は T⁴(R/d)² に比例するため、実際の半径を求めるには距離が必要です。",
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
        u.drag("baseline","観測距離を変える台車",x(d),187,t=>[...distance(t),-1],d+" d₀");
        u.legacy("distance","観測距離を変える台車",distance);
      }else u.drag("distance","観測距離を変える台車",x(d),187,distance,d+" d₀");
      u.legacy("range","観測距離を変える台車",t=>[rnd((t-65)/68+1,1,6),lambda,T,r,0]);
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
      if(d===2)u.archive?.("X 星までの距離は 2 d₀。二つのスリットを動かし、中心波長の両側 30 nm の信号を比べる。右側が強いところから弱くなるまで測り、ほぼつり合う位置に戻って、ピークを誤差 25 nm 以内で探そう。",null,null);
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
      u.legacy("slit","分光器のスリットを動かす",t=>[d,360+10*rnd((t-48)/4,0,96),T,r,0]);
      u.trace("bands","二つのスリットで測光",p,184,points=>{
        const values=points.map(([a])=>360+10*rnd((a-48)/4,3,93));
        const l=Math.min(clamp(lo,390,1290),...values),h=Math.max(clamp(hi,390,1290),...values);
        return [d,values.at(-1),T,r,0,l,h,+(gradient(l)>0&&gradient(h)<0)];
      });
      return [false,mid+" nm · S− "+f(intensity(mid-30,measured),4)+" · S+ "+f(intensity(mid+30,measured),4)+" · ΔS "+f(delta,4)+" · F/F₀ 0.444",""];
    }
    // The seasonal positions are at opposite extrema for a source at
    // the ecliptic pole. All angles use the same small-angle scale.
    const seasonal=u.prior[1]?.[0]===4;
    if(!seasonal)u.archive?.("基準星は 3000 K です。星 X はその 2 倍の距離にあり、受け取る総放射フラックスの比は 0.444 です。測ったピーク波長から模型の温度を決め、絞りを動かして半径を調整し、露光して比べます。ピーク波長の差は 25 nm 以内、フラックス比の差は 0.02 以内にします。","ピーク波長が約 725 nm なら温度は 4000 K です。距離が 2 倍なので、光度比はフラックス比の 4 倍で約 1.78 です。L ∝ R²T⁴ より、星 X の半径は基準星の 0.75 倍と求まります。",null);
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
      u.drag("parallax","視差による測距スライダー",xp,215,x=>{
        const t=1+rnd((x-27)/8,0,20)/4;
        return [t,lambda,T,r,d===t?test:0];
      },d+" d₀");
    }
    u.drag("iris","模型星の半径を変える絞り",cx+radius,cy,(x,y)=>{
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
    u.tap("expose","露光して比較",434,150,test?null:()=>[d,lambda,T,r,1]);
    L(239,194,449,194,steel,6);ticks(239,194,449,194,10,2);
    const tx=239+21*(T-2500)/500;
    R(tx-6,186,12,16,steel,gold);
    W(344,221,T+" K",gold);
    u.drag("heater","模型星の表面温度",tx,194,x=>{
      const t=2500+500*rnd((x-239)/21,0,10);
      return [d,lambda,t,r,T===t?test:0];
    },T+" K");
    const spectral=Math.abs(peak-lambda)<=25,fit=Math.abs(flux-4/9)<=.02;
    const setting=T+" K · "+f(r/8,3)+" R₀"+(seasonal?" · d "+d+" d₀ · p/p₀ "+f(1/d,3):"");
    return [test&&aligned&&spectral&&fit,setting+(test?" · "+f(peak,1)+" nm · F/F₀ "+f(flux,3)+(spectral&&fit?" · L/L₀ "+f(lum,3):""):" · X "+lambda+" nm · F/F₀ 0.444"),
      !aligned?spectral&&test&&fit?"スペクトルも全放射束も一致したのに、星の位置がずれています。半径と距離を同時に変えても、同じ放射束になることはありますか。":"見かけの位置の両端の間隔は年周視差の 2 倍です。近い星ほど天球上の動きは大きくなりますか、小さくなりますか。":
      !test?"ピーク波長と温度の積が約 2.898 × 10⁶ nm·K になることから温度を求めます。距離が異なる場合、まずフラックス比を光度比に換算します。":
      !spectral?peak>lambda?"緑で示した模型のピークが長波長側にずれています。基準星と較正用の星では、どちらのピーク波長が短かったでしょうか。":"緑で示した模型のピーク波長が短すぎます。絞りを変えるとピークの位置は動くでしょうか。":
      flux>4/9?"スペクトルは一致しましたが、模型は明るすぎます。二つの星までの距離を比べて、光を放つ面積を調整します。":"ピークは一致しましたが、模型は暗すぎます。フラックスは光を放つ球の半径の 2 乗に比例します。"];
  });

lab("radiation-shielding","差動計で背景を打ち消す",
  "校正した A は固定。B の継ぎ目と厚さを動かし、下の四つの切替器で各組の引き算の向きを決めよう。差の合計を青は +22 以上、金は −1〜+1 に。",
  "各色の入射カウントの期待値は 256。光路ごとに透過率を掛け合わせ、継ぎ目はそのまま通す。切替器は引き算の順だけを変える。金の差がほぼゼロでも、両側に強い金色の光が届く場合がある。",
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
        if(!profile)u.legacy("seam","B の継ぎ目を移動",(x,y)=>[a,b,rnd((y-30)/8,0,7),0]);
        if(bridge){
          u.legacy("windowB","B の継ぎ目を光路に合わせる",move);
          u.legacy("wedgeA","A ↔",t=>[rnd((t-40)/20,0,8)/2,b,g,0]);
        }
      }
      if(old){
        u.archive?.();
        u.drag("windowB","B の継ぎ目を光路に合わせる",217,Y(g),move);
      }else{
        u.drag("balanceSeam","B の継ぎ目を光路に合わせる",217,Y(g),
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
          u.tap("invert"+(i+1),"引く順を切り替える"+" "+polarity(i),X,190,()=>[a,b,g,2,mask^(1<<i)]);
        }
        seamReading="B "+f(b,1)+" · A4 / B"+(g+1)+" · Σ "+f(h,1)+" / "+f(v,1)+" · Δ "+signed(x)+" / "+signed(y)
          +" · "+pair.map(([p,q],i)=>polarity(i)+"  "+signed(p)+" / "+signed(q)).join("   ");
        // All transmissions are model expectations. Test the unrounded
        // difference, with tolerance only for floating point addition.
        const ok=x>=22-1e-9&&Math.abs(y)<=1+1e-9;
        const hint=g===3?"まず継ぎ目をずらそう。左端の棒で青が強く金が弱い光路はどれ？":
          x<0?"青の差の絶対値が一番大きい組を探そう。引く順を変えると、負の寄与は正になる。":
          x<22?"継ぎ目の光路は B の厚さに影響されない。B を調整して、どの値が変わるか見よう。":
          "各キーの下の金の値を見よう。1 組の符号を反転すると、差の合計はその値の 2 倍だけ変わる。";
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
    return [h>=27&&v<=28,"A "+a+"    B "+b+(u.final?" · Σ ":"   ·   ")+f(h)+" / "+f(v)+(u.final?"   ·   "+(g===3?"継ぎ目が重なる":"継ぎ目がずれる")+seamReading:""),
      g===3?"最も明るい直線を見よう。二枚とも厚くしても、この光路はどれだけの材料を通る？":
      h<27?"上の分数を比べよう。青を金より大きく弱めるのはどちらの材料だろう。":
      "左端の色の棒は各光路への入射量、右下は B の継ぎ目を通る光路の出力です。金の漏れが少なく、青を多く残せるのはどの光路でしょうか。"];
  });

lab("cathode-ray-em","速度選別から比電荷へ",
  "電場を調節してビームを直進させよう。電場を切り、定規の先を 1 mT の円弧に合わせる。磁場を 1.25 mT に替え、電子銃を動かして新しい弧を紫の弧と同心にし、2 回目の半径を測ろう。中心と定規の先はそれぞれ誤差 0.2 cm 以内。",
  "直進時は交差場の E/B で速さが決まる。曲げる磁場を変えても電子の速さは変わらない。中心を合わせると 2 回の Br は等しくなり、比電荷の大きさはどちらも v/(Br)。",
  [5,0,3,0],[["plates",210,204],["quench"],["ruler",200,120],["field"],["gun",26,62],["ruler",186,120]],([j,m,r,h,strong,lift=0,saved=0],u)=>{
    const paired=u.final&&m&&strong!=null;
    if(u.final&&m&&!paired)u.archive?.("電子線を 1 mT の磁場と電場が直交する領域に通す。電場を調節して直進させたら、電場を切って定規で軌道半径を測ろう。定規の先と軌道のずれが 0.2 cm 未満なら比電荷の値を採用する。","直進時は v = E/B。電場を切ると磁力が向心力となるので比電荷の大きさは v/(Br)。",null);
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
        u.drag("gun","電子銃の高さ",26,h0,(_,p)=>[j,m,r,h,strong,rnd((p-48)/7.2,0,8),saved],lift/2+" cm");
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
      u.tap("field","偏向磁場を切り替える",421,58,()=>[j,m,r,h,1-strong,0,saved]);
      u.drag("ruler","半径の定規",128+14.4*r,120,t=>{
        const z=rnd((t-128)/7.2,4,18)/2;
        return [j,m,z,h,strong,lift,+(saved||!strong&&Math.abs(z-r0)<.2)];
      },r+" cm");
      u.btn("off","電場を戻す",()=>[j,0,3,0]);
      return [!!strong&&!!saved&&aligned,"B "+Bm+" mT · r "+r+" cm · |e|/m "+(aligned?"≈ "+f((E/B)/(Bm*.001*r*.01)/1e11,3)+" × 10¹¹ C/kg":"—"),
        !saved?"まず 1 mT で定規の先を円弧の右端まで伸ばし、最初の測定を残そう。":
        !strong?"右のスイッチで偏向磁場を切り替え、同じ速さで磁場が強くなるとどうなるか見よう。":
        !shared?"電子銃の移動で変わるのは中心の位置だけ。左の電子銃をドラッグして緑の短い線を定規の軸に合わせよう。":"中心が合った。磁場が違うので定規の先も緑の円弧に合わせ直そう。"];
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
    if(m)u.drag("ruler","半径の定規",128+14.4*r,120,t=>[j,m,rnd((t-128)/7.2,4,18)/2,0],r+" cm");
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
        u.drag("plates","電場を調整",90+150*(j-8),204,x=>[8+rnd((x-90)/15,0,20)/10,0,r,0],j+" kV/m");
      }else{
        ticks(90,204,390,204,15);
        u.drag("plates","電場を調整",90+20*j,204,x=>[rnd((x-90)/2,0,150)/10,0,r,0],j+" kV/m");
      }
      u.btn("mark","ビームの端に印を付ける",()=>[j,0,r,1]);
    }
    if(u.final&&!m){
      u.legacy("off","電場を切る",()=>[j,+(Math.abs(d)<1),r,h],"btn");
      u.btn("quench","電場を切る",()=>Math.abs(d)<1?[j,1,3,h,0,0,0]:[j,0,r,h]);
    }else u.btn("off",m?"電場を戻す":"電場を切る",()=>[j,m?0:+(Math.abs(d)<1),r,h]);
    const aligned=Math.abs(r-r0)<.2;
    const reading=m?"r = "+f(r,1)+" cm   ·   e/m "+(aligned?"≈ "+f(E/(B*B*r*.01)/1e11,3)+" × 10¹¹ C/kg":"—"):
      "E = "+f(E/1000,1)+" kV/m   ·   B = 1 mT   Δy = "+f(.006*d,1)+(h?" ✓":"");
    return [!!m&&aligned,reading,m?"中心から右端の軌道までを測ろう。":"出口を入口の高さに戻し、速さを確定して電場を切ろう。"];
  });

lab("spectroscopy","混合スペクトルの残線を消す",
  "遠方の気体のスペクトルには赤方偏移と装置のゼロ点のずれが重なっている。ランプを選び、左の窓で一律のずれ δ を nm 単位で、右の窓で伸縮率 z を調節。水素の 410 と 656 nm の両端を比べ、上下の線を余りなく一致させよう。",
  "観測波長は元の波長に (1+z) を掛け、装置のずれ δ を加えたもの。先に 2 本の線の差を取ると一定のずれが消える。間隔で伸縮率を調整してから、全体を平行移動しよう。",
  [0,0],[["lamp1"],["edge",391,220],["datum",104,220]],([m,d,zero],u)=>{
    const drift=u.final&&zero!=null,keep=zero==null?[]:[zero];
    if(u.final&&!drift)u.archive?.("上段は遠方の気体のスペクトル。ランプの組み合わせを選び、赤側の定規を動かして伸縮率 z を調節しよう。紫と赤の両端がどれだけ動くかを観察し、上下のすべての線を余分な線が残らないように合わせよう。","装置のずれはどの波長でも同じ nm 数だけ補正する。遠くの気体では全波長に 2% の赤方偏移があり、長波長の線ほど移動量が大きい。",null);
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
      u.drag("datum","一律のずれ δ",140+9*zero,220,x=>[m,d,2*rnd((x-140)/18,-4,4)],zero+" nm");
      u.drag("edge","波長の伸縮率",339+13*d,220,x=>[m,rnd((x-339)/13,-4,8),zero],d/2+" %");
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
      u.drag("edge","赤側のスペクトル定規",339+13*d,210,x=>[m,rnd((x-339)/13,-4,8)]);
      u.legacy("stretch","波長の伸縮率",t=>[m,rnd((t-240)/16,-4,8)]);
    }else{
      ticks(140,207,340,207,20);
      W(95,207,"nm",dim,14);
      L(140,207,340,207);
      u.legacy("align","波長補正",a=>[m,rnd((a-240)/10,-10,10)]);
      u.drag("calibrate","波長補正",240+10*d,207,a=>[m,rnd((a-240)/10,-10,10),0],d+" nm");
    }
    const n=meas.filter(h=>target.includes(h)).length;
    if(drift){
      const residual=h=>f(h*.02-4-h*d/200-zero,2);
      return [n===target.length&&n===meas.length,"δ "+zero+" nm · z "+d/2+" % · "+n+"/8 + "+(meas.length-n)+(m&1?" · Δ 410 / 656   "+residual(410)+" / "+residual(656)+" nm":""),
        !(m&1)?"水素ランプを選び、拡大窓に両端の基準線を出そう。":
        n===8?"下段で赤い点が残る線を探し、その光源が必要か考えよう。":
        d===4?"両端の残差が等しく、間隔は正しい。左の窓で共通のずれを取り除こう。":
        "上の金色は観測、下の色付きは当てはめた線。両端の残差が異なれば右の窓で間隔を変えよう。左の窓は両端を同じだけ動かす。"];
    }
    const shifts=u.final&&(m&1)?"   ·   Δλ  "+f(410*d/200)+" / "+f(656*d/200)+" nm":"";
    return [n===target.length&&n===meas.length,(u.final?"z = "+f(d/2)+" %":"Δλ = "+d+" nm")+"    ·    "+n+"/"+target.length+"   +   "+(meas.length-n)+shifts,
      n===8?"下段で赤い点が残る線を探し、その光源が必要か考えよう。":
      "金色の点は上段で対応する線がない位置、赤い点は下段の余分な線。水素ランプをつけ、2つの拡大窓で 410 nm、656 nm の線の移動と金色の目標位置を比べよう。"];
  });

lab("solar-cell","日没まで屋上の気象観測所に電力を供給",
  "気象観測所は 40 W、送信時はさらに 20 W を使う。電池は初め 10 Wh、上限 15 Wh。各列で 1 枚をバイパスできる。まず元の負荷で試し、次にバイパスに合わせて朝夕の R₁ と昼の R₂ を調整する。1 時間の送信枠は 1 目盛り 15 分。電力を切らさず、最後に 5 Wh 以上残そう。",
  "直列のパネルでは最も弱い 1 枚が電流を制限する。日陰の 1 枚をバイパスすると、電圧の上限は 20 V から 15 V に下がるが、電流の上限は 1 A から 3 A に上がる。元の負荷では一部の電流しか使えないことがある。発電量が十分でも、満充電になると夕方の送信用にそれ以上は蓄えられない。",
  [9,0,0,0,0,9,9,9,9,9],[["bridge0",140,24],["bridge2",272,118],["dawn",82,157],["airtime",195,223]],([r,a,b,c,hour,day,...seen],u)=>{
    if(!day)u.archive?.(u.final?"観測所は 40 W、送信中はさらに 20 W。電池の初期量は 10 Wh、上限は 15 Wh。各列で 1 枚を迂回できる。共通の負荷を選び、送信する 1 時間を 15 分単位でずらそう。停電せず最後に 5 Wh 以上残す。":"各列は同じ4枚の直列パネルを朝夕各1時間、正午前後の3時間に分けて示す。各パネルは最大 5 V、日陰のパネルは 1 A、他は 3 A が上限。まずバイパスを使わずに変換器の等価負荷を調整し、一日の発電量を 185 Wh より多くしよう。","日陰のパネルをバイパスすると直列回路の電流を増やせるが、電圧はパネル1枚分下がる。総発電量が同じでも満充電後の余剰分は蓄えられない。送信が早すぎると電力が不足し、遅すぎると再充電が間に合わない。",u.final?null:"各列の電力に供給時間を掛けると電力量になる。理想的な変換器に損失はなく、直列回路の電流は最も弱いパネルの上限を超えられない。");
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
      if(u.final)u.drag("bridge"+n,["朝の迂回","昼の迂回","夕方の迂回"][n],X(bridge),h,t=>{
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
        const key=j?"noon":"dawn",label=j?"昼の負荷 R₂":"朝夕の負荷 R₁";
        const snap=t=>rnd(1+(t-x(1))/7,1,24);
        if(u.final)u.drag(key,label,x(set),157,t=>[j?r:snap(t),a,b,c,hour,j?snap(t):day],set+" Ω");
        else u.trace(key,label,x(set),y(set),path=>{
          const stops=path.map(p=>snap(p[0])),marks=seen.slice(),value=stops.at(-1);
          marks[2*j]=Math.min(...stops,marks[2*j]);
          marks[2*j+1]=Math.max(...stops,marks[2*j+1]);
          return [j?r:value,a,b,c,hour,j?value:day,...marks];
        });
      }
      if(!u.final)u.legacy("load","共通の負荷",x=>[rnd((x-49)/28,1,12),...links,hour]);
    }else{
      L(77,rail,385,rail,dim,4);
      for(let k=1;k<=12;k++)L(49+k*28,rail-7,49+k*28,rail+7,dim);
      W(435,rail,r+" Ω",gold);
      u.drag("load","共通の負荷",49+28*r,rail,x=>[rnd((x-49)/28,1,12),...links,hour],r+" Ω");
    }
    const read=(day?"R₁ / R₂ "+r+" / "+day:"R "+r)+" Ω · "+powers.map(p=>f(p,1)).join(" / ")+" W · Σ "+f(sum,1)+" Wh";
    if(!u.final)return [false,read,"各列の電力量は電力に時間を掛けて求める。"];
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
      if(!day)u.legacy("send"+j,["1時間目に送信","2時間目に送信","3時間目に送信","4時間目に送信","5時間目に送信"][j],()=>[r,a,b,c,j],"tap");
      return lack?"!":f(stock,1);
    });
    L(8,223,472,223,steel,6);
    for(let j=0;j<=20;j++)L(8+j*23.2,216,8+j*23.2,229,dim,j%4?1:2);
    const start=8+92.8*hour;
    R(start,217,92.8,12,"none",gold,2);
    u.drag("airtime","1 時間の送信枠",Math.round(start+46.4),223,x=>[r,a,b,c,rnd((x-54.4)/23.2,0,16)/4,...(day?[day]:[])],hour+"–"+(hour+1)+" h");
    return [cut===0&&stock>=5,read+" · 送信 "+hour+"–"+(hour+1)+" h"+" · 残量 "+store.join("→")+" Wh · 不足 "+f(cut,1)+" Wh · 余剰 "+f(lost,1)+" Wh",
      day&&cut&&(a===1||c===3)&&r>8?"日陰の 1 枚をバイパスした後も、朝夕の負荷は元のままでいい？ 電圧の上限は 15 V。実際に取り出せる電流を計算してみよう。":
      day&&cut&&mid<40?"昼は 3 時間続く。影のないときも、バイパスで直列回路の電流を増やせるだろうか？":
      cut?(a!==1||c!==3?"各列のクリップを左の輪に戻すとバイパスは外れる。直列回路の電流を制限するのはどのパネル？ まず朝と夕方の列に注目しよう。":
      "感嘆符は電力が足りなくなった時刻。1 目盛りずらすと、送信前にどれだけ追加で充電できるかな？"):
      "棒はその時刻の残量。満充電のプラス印は余った電力を蓄えきれないという意味だよ。送信後に充電し直す時間はあるかな？"];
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

lab("geiger-statistics","計数器の十秒を配分",
  "試料と背景で毎秒 36 回、背景だけで毎秒 4 回。上のレバーで測り、左右の記録を使って予想 σ が最小になる配分を探そう。下の図の横軸は試料の秒数。縦軸は正味計数率 32 に σ を足し、0.5 回／秒単位で最も近い値に合わせよう。",
  "独立な計数率の差を取ると分散は足し合わされる。時間を計数率の平方根に比例させると合計の分散が最小になる。測定ごとに正味計数率は変わっても、予想標準偏差は時間配分で決まる。",
  [4,0],[["scan",348,158],["bracket",330,196]],(state,u)=>{
    const [j,hist]=state,counts=state.slice(2,21),bound=state[21];
    // The original recorder stored only 19 counts and no rate window.
    const old=state.length===21,predict=u.final&&!old;
    if(old)u.archive?.();
    const {values,min,step,heights,best,bins,width,n,inside,last}=counterProfile(state);
    const x=k=>60+18*k;
    R(8,7,228,141,bg,steel,10);
    W(122,22,"予想 σ (s⁻¹)",mint,16);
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
    W(337,22,"正味計数率 (s⁻¹)",ink,16);W(442,22,"×"+n,gold,15);
    L(262,116,455,116,dim,1.5);
    if(n)L(358,39,358,117,gold,1.5,true);
    if(!n)W(358,79,"計数ボタンで測定",dim,15);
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
      u.drag("bracket","配分と上限を選ぶ",x(j),Y,(X,y)=>[rnd((X-60)/18,1,19),hist,...counts,rnd((226-y)/6,0,8)],j/2+" s｜"+(bound>=0?32+bound/2:"—")+" s⁻¹");
      // Each newly visited detent represents an independent ten-second trial.
      L(78,158,402,158,dim,1.6);
      for(let k=1;k<=19;k++)C(x(k),158,3,hist&(1<<k)?ink:steel);
      u.trace("scan","連続測定レバー",x(j),158,pts=>{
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
      u.drag("split","計時の境界",x(j),193,t=>[rnd((t-60)/18,1,19),...state.slice(1)],j/2+" s / "+(10-j/2)+" s");
    }
    const sample=()=>{
      const next=Array.from({length:19},(_,k)=>counts[k]||0);
      next[j-1]++;
      return [j,hist|(1<<j),...next];
    };
    const label=n?"もう一度測定":"1 回数える";
    u.btn(old||predict?"sample":"baseline",label,old?sample:()=>[...sample(),bound??-1]);
    if(state.length===2)u.legacy("sample",label,sample,"btn");
    const measured=n?" · ("+last.a+"/"+(j/2)+" − "+last.b+"/"+(10-j/2)+") = "+f(last.net)+" s⁻¹":"";
    const window=bound>=0?" · "+(32-bound/2)+" … "+(32+bound/2)+" s⁻¹ · 範囲内 "+inside+"/"+n:" · 上限 —";
    const correct=best&&(old||Math.abs(bound/2-values[1])<=.25);
    return [correct,"σ = "+values.map(v=>v==null?"—":f(v,4)).join(" / ")+" s⁻¹"+measured+(predict?" · "+j/2+" s + "+(10-j/2)+" s"+window+" · Σt "+counts.reduce((s,n)=>s+10*n,0)+" s":""),
      "上のレバーで 1 目盛り進むたびに 10 秒ずつ測る。下の照準を左右に動かして左の 3 点を比べよう。中央が一番低くなったら照準を上げ、右の金線を 32 ± σ に合わせよう。再測定して線の間に入る回数を確かめよう。"];
  });
kit.studio.labs.get("geiger-statistics").profile=counterProfile;

lab("atom-structure","同位体イオンの二組",
  "2 つの同位体の陽イオンは中性子の数が 1 個だけ違い、電子の数は先ほどのナトリウムイオンと同じです。下の 2 つの値は質量数 A を正の電荷数 z で割ったものです。核図表でモデルを作り、原子核を対応する欄へドラッグします。どちらから始めても構いません。",
  "中性子が 1 個増えると、A は 1 増えますが、A/z は 0.5 しか増えません。したがって、どちらも 2 価の陽イオンです。ナトリウムイオンと同じく電子は 10 個なので、陽子は 12 個です。2 つの信号はマグネシウム 24 と 25 に由来します。",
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
    u.drag("nuclide","核図表・陽子と中性子",X(n),Y(p),(x,y)=>tune(7+rnd((154-y)/15,0,9),7+rnd((x-288)/18,0,9),e));
    if(slot==null){
      u.legacy("p","陽子の数",x=>[7+rnd((x-288)/18,0,9),n,e,k]);
      u.legacy("n","中性子の数",x=>[p,7+rnd((x-288)/18,0,9),e,k]);
    }
    L(288,216,450,216,steel,4);
    for(let j=7;j<=16;j++)C(X(j),216,4,j<=e?blue:bg,blue,1);
    W(244,216,"e⁻ "+e,blue);
    u.drag("e","電子の数",X(e),216,x=>tune(p,n,7+rnd((x-288)/18,0,9)));
    const save=k<2?()=>[p,n,e,k+ +(p===12&&z===2&&a===24+k)]:null;
    if(slot==null)u.legacy("store","イオンを保存",save,"btn");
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
    u.drag("assign","モデルを測定値に対応させる",111,111,(x,y)=>{
      const j=x<111?0:1;
      if(y<193||Math.abs(x-(60+102*j))>50)return [p,n,e,saved,-2];
      return [p,n,e,saved|(correct(j)?1<<j:0),j];
    });
    const hint=slot===-2?"中央の原子核をつかんで下のどちらかの欄に置きます。":
      z<=0?"どちらの信号も陽イオンによるものです。陽子と電子の数を比べると、どちらが多いはずですか。":
      e!==electrons?"質量数と電荷数の比が同じでも、同じ種類のイオンとは限りません。前の電子数と比べましょう。":
      slot>=0&&!correct(slot)?"分母は陽子の数から電子の数を引いた値です。分子が 1 増えると比は 0.5 増えます。分母はいくつでしょう。":
      saved?"緑の枠は対応が確認できたモデルです。もう一方は中性子が 1 個違います。図のどちらの方向を探しますか。":
      "紫の円は前のナトリウムイオンの位置です。どちらも電子が 1 個足りないだけなら、中性子が 1 個違うと 2 つの値の差はいくつでしょう。";
    return [saved===3,read+" · A/z "+(z>0?f(a/z,3):"—")+" · "+(saved&1?"✓ ":"○ ")+"12   "+(saved&2?"✓ ":"○ ")+"12.5",hint];
  });

lab("bohr-hydrogen","水素原子一個で三つの光",
  "電子が n = 4 から一段ずつ基底状態に戻る。十字カーソルで最初の2個の光子のエネルギーを予想すると、3個目は実測した総量から決まる。試しに発光させ、3つの検出窓にそれぞれ誤差 0.15 eV 以内で光子をとらえよう。",
  "光子のエネルギーは準位の差。水素の低い準位は間隔が広く、最後に基底状態へ戻ると最大エネルギーの紫外光子が出る。",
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
      u.drag("sync","2光子の照準",px,py,(a,b)=>[4,4,rnd((a-36)/5,2,56),rnd((201-b)/3,2,56)],f(e1)+"/"+f(e2)+" eV");
      const gates=[e1,e2,total-e1-e2],truth=[4,3,2].map(i=>energy(i)-energy(i-1));
      const result=truth.map((e,i)=>Math.abs(e-gates[i])<=.15+1e-8?"✓":e>gates[i]?"↑":"↓");
      W(404,20,"E / eV",ink,16);
      gates.forEach((value,i)=>{
        const h=53+43*i,c=colors[i];
        R(335,h-18,134,36,bg,steel,6);
        W(357,h,"E"+["₁","₂","₃"][i],c,16);W(402,h,f(value),ink,16);
        W(451,h,error===5?result[i]:"·",c,19);
      });
      u.tap("burst","試験発光",401,202,()=>result.every(s=>s==="✓")?[1,0,...truth]:[4,5,p,q]);
      u.btn("excite","再励起",()=>[4,0]);
      return [false,"ΣE = "+f(total)+" eV · "+gates.map((e,i)=>"E"+["₁","₂","₃"][i]+" "+f(e)+(error===5?result[i]:"")).join(" / ")+" eV"+(error===5?" · ↑ 上げる　↓ 下げる":""),
        "破線上では2個のエネルギーの和が前の可視光に等しい。n = 4 の −0.85 eV から n = 3 の −1.51 eV を引いて1個目を見積もり、3個目で前と同じ紫外線をとらえられるか確かめよう。"];
    }
    if(u.final&&(n>1||v.length!==3))u.archive?.("n = 4 から始めて、右の光子を遷移先の準位へ運ぼう。赤外、可視、紫外の順で 1 個ずつ放出する。エネルギー差は 1240 を波長（nm）で割って見積もろう。",null,null);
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
      if(n>1)u.drag("gap","光子エネルギーの定規",x(measured),206,(a,b)=>{
        if(Math.abs(b-206)>36||a<24||a>460)return [n,error,...v];
        const ticks=rnd((a-38)/1.5,0,272);
        for(let to=1;to<n;to++){
          const e=energy(n)-energy(to);
          if(Math.abs(20*e-ticks)<=4+1e-8)return [to,0,...v,e];
        }
        return [n,-ticks-1,...v];
      },f(measured)+" eV");
    }
    u.btn("excite","再励起",()=>[4,0]);
    const message=error<0?f(measured)+" eV · "+"対応する下向きの遷移はない":["","下の準位に合わせよう","光子のエネルギーが大きすぎる","光子のエネルギーが足りない"][error];
    const reading="n = "+n+"   ΣE = "+f(v.reduce((a,b)=>a+b,0),3)+" eV   "+v.map(t=>f(w(t),0)+" nm").join(" → ");
    return [n===1&&v.length===3&&v.every((h,j)=>band(h)===j),reading+(message?" · "+message:""),
      n+v.length<4?"一つ飛ばした。もう一度励起し、3 個の光子にエネルギーを分けよう。":
      "最も小さいエネルギー差に対応するのは最も長い波長だ。光子を遷移先の横線に運ぼう。"];
  });

lab("matter-wave","電子波の2つの継ぎ目",
  "右下の山を動かして電圧を 9 V より高くしよう。終点プローブを動かして、1 周より短い弧を選ぶ。両方の波が弧の両端でも 1 周後でも同位相になり、高電圧側だけが弧の中にちょうど 1 波長多く入るようにする。",
  "環の長さは一定で、波長は加速電圧の平方根に反比例する。弧の中で波の数が整数個違えば、2つの波の位相差は両端で同じになる。ただし、各波の両端が同位相とは限らない。環の境界条件を満たすには、試した波が1周してつながる必要もある。",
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
    W(120,120,whole(n)?"1周で接続":"1周でずれ",whole(n)?ink:red,15);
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
      u.legacy("voltage","加速電圧",a=>[(12+rnd((a-250)/17,0,12))**2/16,k,measured]);
      u.legacyTrace("arc","環をなぞる",200,120,scanArc);
      u.drag("pitch","隣の山",248+span,181,x=>[rnd(2472/Math.max(1,x-248),12,24)**2/16,k,measured]);
      const gate=k>0?k:3;
      L(...ring(gate/12,66),...ring(gate/12,98),current?gold:dim,3);
      u.drag("gate","終点プローブ",...ring(gate/12),(x,y)=>{
        const r=Math.hypot(x-120,120-y);
        if(r<58||r>110)return [v,-1,v];
        const angle=(Math.atan2(120-y,x-120)+tau)%tau;
        return [v,Math.round(12*angle/tau)||12,v];
      });
    }else{
      u.trace("arc","環をなぞる",200,120,scanArc);
      W(353,193,"2.454 nm",ink,17);
      W(353,220,"λ ≈ 1.227 / √V  nm",dim,16);
    }
    const log=v+" V   λ ≈ "+f(l,3)+" nm   ·   "+f(n,1)+" λ";
    const scan=k<0?(u.final?"プローブを環の上に戻そう。":"中心を通らず、環に沿って反時計回りになぞろう。"):k===0?"環の右端から弧を測ろう。":
      (!current?"前回の測定 "+measured+" V   ":"")+k+"/12   "+f(lo,3)+" λ → "+f(hi,3)+" λ";
    return [success,log+"   ·   "+scan,!current?"環は新しい電圧の波、右の画面は前回の測定値。プローブを弧の終点に動かすと、両方の波を同時に測れる。":
      v===9?"円周は 2.454 nm、λ ≈ 1.227／√V nm。1周に入る波の数を変えてみよう。":
      !whole(n)?"環の右端にある隙間を見よう。弧の両端が同位相でも、1周したら重なるかな？":
      !valid?"1周する手前で止め、始点と終点を別の場所にしよう。":
      !whole(lo)||!whole(hi)?"上下の波形をそれぞれ比べよう。各波形の終点が緑の始点と重なるようにする。":
      "1周で増えた波の数に、弧の長さが円周に占める割合を掛けよう。弧の中でちょうど1波長分だけ多くなるかな？"];
  });

lab("x-ray-tube","短波長端を合わせる",
  "80 W のまま短波長端の波長を半分にします。金色の検出器を左右に動かして中心波長を選び、上に引いて窓を広げます。新しいスペクトルの総面積の 20% 以上、元の 1% 以下を受け取ります。総面積は図の外の長波長の裾も含みます。",
  "電子は最大で eV のエネルギーを 1 個の光子に渡せます。電流はスペクトルの高さを変え、管電圧が短波長端を決めます。ピークが高くても窓が狭すぎると十分な信号を受け取れません。広げるときは元のスペクトルの始点に注目してください。",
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
    u.drag("kv","管電圧",66+6.4*(v-15),202,t=>set(5*rnd((t-66)/32+3,3,13),i),v+" kV");
    L(430,65,430,165,steel,4);
    for(let j=0;j<5;j++)L(424,65+25*j,436,65+25*j,dim);
    u.drag("ma","管電流を変更",430,40+25*i,(_,y)=>set(v,rnd((y-40)/25,1,5)),i+" mA");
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
    if(!width)u.legacy("detector","検出する波長を選ぶ",a=>[v,i,rnd((a-42)/11.85,5,25)]);
    u.drag("film","中心波長と窓幅",x(probe),arm,(a,b)=>
      [v,i,rnd((a-42)/2.37,35,115)/5,rnd((143-b)/5,1,20)],band);
    const correct=v===2*oldV&&w===80;
    const oldOk=prev<=.01+1e-9,newOk=now>=.2-1e-9;
    const accepted=width?oldOk&&newOk:
      !response(old,probe)&&response(l,probe)*27/4>=.98;
    if(point)return [correct&&accepted,read+" · λ = "+f(probe,3)+" nm · "+f(675*response(old,probe),1)+"% → "+f(675*response(l,probe),1)+"%",
      "百分率は各スペクトルのピークを基準にした値だよ。検出器をドラッグして、波長帯全体の面積を測ろう。"];
    // Rounded 1.004% and 19.999% would both appear to meet the limits.
    // Keep the usual precision everywhere else.
    const percent=(value,limit,ok)=>{
      let digits=2,rounded=f(100*value);
      while(!ok&&+rounded===limit&&digits<7)rounded=f(100*value,++digits);
      return rounded;
    };
    return [correct&&accepted,read+" · "+band+" · 変更前 "+percent(prev,1,oldOk)+"% → 変更後 "+percent(now,20,newOk)+"%",
      !correct?"灰色と青の線の始点を比べよう。管電圧と管電流をどう変えれば電力を保てるかな。":
      prev>.01?"元のスペクトルも入っています。窓の右端を灰色の線の始点に近づけ、2 つの割合を見直してください。":
      "青い線の下の面積を比べます。上に引いて窓を広げ、ピークの両側の信号を取り込んでみましょう。"];
  });

lab("mass-energy","てんびんの箱に光を閉じ込める",
  "各箱には前の光が 90 MJ ずつ残っている。上で転送量を決め、箱の上の出口を押すと光が反対の箱へ移る。中央の黒い板を箱にドラッグすると、箱の光を熱に変えられる。左の箱は光ったまま右より 1 μg 重く、右の箱は暗くてもエネルギーを蓄えたままにしよう。c = 3×10⁸ m/s。",
  "光が熱になっても箱の中に残れば、その箱の総質量は変わらない。光を移すと一方で増え他方で減るため、エネルギーの差は転送量の 2 倍変わる。総エネルギーは常に 180 MJ。",
  [0,0,0,0],[["portion",240,44],["fromR"],["absorb",378,120]],([a,b,r,s,Q,T],u)=>{
    const sealed=u.final&&Q!=null;
    if(u.final&&!sealed)u.archive?.("初めは二つの反射箱の質量が等しい。分光器を動かし、対称な光パルス 90 MJ を 2 回分配する。両方に光を入れ、左を右より 1 μg 重くしよう。c = 3×10⁸ m/s とする。","光子に静止質量はなくても、閉じた系の静止エネルギーが増えると質量も増す。二箱のエネルギー差を c² で割ると質量差になる。",null);
    const n=(a+b)/90,m=(a-b)/90,dy=12*m,split=350-27.5*r;
    R(split-14,12,28,13,steel,dim);
    L(split,25,split,44,ink,3);
    P([[split-17,44],[split,27],[split+17,44],[split,61]],dim,2,bg,true);
    L(130,44,350,44,steel,5);
    for(let j=0;j<=8;j++)L(130+27.5*j,37,130+27.5*j,51,dim);
    if(sealed){
      W(66,44,11.25*r+" MJ",gold,15);W(414,44,"Σ 180 MJ",ink,15);
      u.drag("portion","光エネルギーの転送量",split,44,x=>[a,b,rnd((350-x)/27.5,0,8),s,Q,T],11.25*r+" MJ");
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
        u.tap(left?"fromL":"fromR",left?"左から右へ送る":"右から左へ送る",x+dir*78,78,active?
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
      u.drag("absorb","黒い板で光を熱に変える",240,115,(x,y)=>{
        const hit=(z,d)=>Math.abs(x-z)<=71&&Math.abs(y-128-d)<=47;
        return [a,b,r,s,hit(102,dy)?a:Q,hit(378,-dy)?b:T];
      });
      u.btn("restart","等量の光に戻す",()=>[90,90,2,0,0,0]);
      return [m===1&&a>Q&&b>0&&b===T,
        "Δm "+m+" μg · 光 "+(a-Q)+" / "+(b-T)+" MJ · 熱 "+Q+" / "+T+" MJ",
        b===T&&m<1?"右の箱の残りはすでに熱なので出口から転送できない。等量の光に戻し、先に両方の質量差を比べよう。":
        m===1?"質量差は合っている。右の箱を暗くしても、エネルギーを中に残すにはどうする？":
        "転送の前後で質量差がどれだけ変わるか見よう。出口が灰色なら転送に必要な光が足りない。"];
    }
    W(240,117,n+"/2");
    u.drag("split","分光器",split,44,n<2?t=>[a,b,rnd((350-t)/27.5,0,8),s]:null,r*12.5+" %");
    const pulse=()=>[a+11.25*r,b+11.25*(8-r),r,s+ +(r===0||r===8)];
    if(u.final)u.btn("pulse","光パルスを送る",n<2?pulse:null);
    else{
      u.legacy("pulse","光パルスを送る",n<2?pulse:null,"btn");
      u.btn("flash","光パルスを送る",n<2?()=>[...pulse(),0,0]:null);
    }
    u.btn("empty","箱を空にする",n?()=>[0,0,r,0]:null);
    return [n===2&&a>0&&b>0&&m===1,"ΔE = "+(a-b)+" MJ    Δm = "+m+" μg","1 μg に対応するエネルギーを求め、二箱の差を合わせよう。"];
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
    u.legacyTrace("sweep","右へ描いてゲートの高さを決める",72,184,points=>branchSweep(points,s.slice(0,3),[164,286],184,16));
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
  u.trace("twin","同率ペン",53,204,points=>branchSweep(points,s,plates.map(p=>p.mid),bottom,pitch));
  const settings=plates.map(p=>"("+p.a+", "+p.b+")").join(" → ");
  const read="N "+means.join(" → ")+(u.final?" · Σ "+sum:"")+" · (A, B) "+settings+" · P(N ≥ 1) "+rate;
  if(!u.final)return [false,read,""];
  return [won,read,
    means[3]!==3?"まず第 3 世代の平均に注目します。パネルの順番を変えるのと、一つのゲートで残す割合を変えるのとでは、各世代の倍率の積が変わるのはどちらですか？":
    sum>15?"第 3 世代の平均を変えずに、平均で残る数が少ないパネルを前に移します。3 世代の合計はどうなりますか？":
    "空のマスでは、どちらの候補も残りません。A を 1 マス増やし、B を 1 マス減らすと、平均が同じでも空のマスの数や最後の確率はどう変わりますか？"];
}

lab("nuclear-chain-reaction","世代リレーを安定させる",
  "第 3 世代は平均 3 件、1 件以上残る確率は 93% 以上。第 1～3 世代の平均の合計は 15 件までです。十字で A と B を調整し、別のパネルに移すと順番が変わります。ペンを右に引くと A と B が同率になります。",
  "各パネルの平均の倍率は A と B が残る確率の和です。パネルを入れ替えても最後の平均は変わりませんが、途中で全部途切れると次はありません。空のマスと点が二つのマスを比べると、同じ平均でも途切れる確率が違うことがわかります。",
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
        u.drag("card"+j,"G"+(j+1)+" · 開度と順序",x,y,(a,b)=>{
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
    u.trace("sweep","右へ描いてゲートの高さを決める",72,184,points=>branchSweep(points,s,u.final?[164,286,408]:[164,286],184,16));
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
        z[3]!==3?"まず第 3 世代の平均数です。1 つのゲートの開度を変えると後の世代も変わります。順序を入れ替えると最後の平均数も変わるでしょうか。":
        +total>15?"初めの世代の平均数が大きすぎます。狭いゲートを手前に動かし、右端の平均と確率を見ましょう。":
        "第 3 世代の平均数が同じでも、全部の枝が途絶える確率は違うことがあります。狭いゲートを後ろに移し、P の変化を見ましょう。"];
    }
    return [z.join()==="4,6,6,3","N   "+z.map(q=>f(q,4)).join(" → ")+(u.final?"   ·   Σ "+total:""),
      "ゲートの下には残す割合を示した。各世代で候補は2倍になる。いくつ残せば同数になるだろうか。右端のゲートを動かしてから左端を試そう。"];
  });

kit.studio.labs.get("nuclear-chain-reaction").grid=branchGrid;

// Students collect evidence here before attempting each final challenge.
kit.studio.inquire("coulomb",
  ["二つの球の間隔は 6 cm。+1 μC の試験電荷を中点に置き、右の球の極性を選んで左向きに 30 N の合力を作ろう。",
   "中点は両方の球から 3 cm。強い方の力は試験電荷をどちらに押すだろう。",
   [["probe",240,120],["sign"]], ([x,y,s])=>x===240&&y===120&&s>0,s=>s],
  ["試験電荷を同じ中点に置き、合力の向きが逆になり、大きさが 20 N 増す条件を探そう。",
   "下の矢印は左右の球がそれぞれ及ぼす力の水平成分。極性を替えると、向きだけが逆になるのはどちら？変わらないのはどちら？",
   [["sign"]], ([x,y,s],[[a,b]])=>x===a&&y===b&&s<0,s=>s]);

kit.studio.inquire("ohms",
  ["10 V の電源に 2 Ω のフィラメントを直列につなぐ。バイパスを切り替えて抵抗を 1 枚だけ入れ、主スイッチを閉じ、フィラメントの電力を 4～4.2 W にしよう。",
   "全抵抗にはフィラメントの 2 Ω も含む。まず I²R で必要な電流を見積もろう。",
   [["r2"],["power"]], ([m,on,v])=>v===10&&m===4&&on,s=>s],
  ["10 V に固定しよう。今度は 2 枚で前と同じ電流を流そう。",
   "色の帯は電源電圧が各抵抗とフィラメントにどう分かれるかを示す。右端の緑の部分が前回と同じ長さになるのはどの 2 枚？",
   [["r2"],["r0"],["r1"]], ([m,on,v])=>v===10&&m===3&&on,s=>s],
  ["3 枚全てをつなぎ、下のスライダーで電圧を変えてフィラメントの電力をちょうど 2 W にしよう。",
   "全ての抵抗に同じ電流が流れる。フィラメントの電力から電流を求め、全抵抗を掛けよう。",
   [["r2"],["regulate",372,218]], ([m,on,v])=>m===7&&on&&v===12,s=>s]);

kit.studio.inquire("iv-measurement",
  ["主回路に直列に入れた電圧計をそのままにし、未知の抵抗の左端に赤、右端に黒のプローブをつなぐ。白い 3 点の負極を基準にした電位を見よう。電源には電圧があるのに、なぜ表示はゼロ？",
   "プローブを白い丸穴に差し込もう。外すと左上に戻る。理想電圧計の内部抵抗は無限大だ。主回路に電流は流れるかな。",
   [["plus",220,100]], ([p,n,a])=>!a&&p===1&&n===2,s=>s],
  ["4 Ω の電圧を測るときにプローブを逆につないだ。電流が 1 A で電圧が負になる状態を再現しよう。",
   "右上のホルダーから赤をつなぐ端子、黒をつなぐ端子の順になぞるか、それぞれのプローブを動かそう。表示は赤の電位から黒の電位を引いた値。",
   [["meter"],["pair",220,100,94,100]], ([p,n,a])=>a&&p===1&&n===0,s=>[...s,2]]);

kit.studio.inquire("closed-circuit-emf",
  ["切片は動かさずに、電流の小さい順に 0.5 A 離れた 2 点を記録し、端子電圧の変化を調べよう。",
   "青い輪を動かすだけでは記録されません。記録ボタンで点を残すと、V₁ は一つ前の測定値、V₂ は最新の測定値を表します。",
   [["sample"],["load",320,196],["sample"]], ([i,b,j,k])=>b===4&&j>0&&k-j===.5,s=>s]);

kit.studio.inquire("resistors",
  ["電源は 18 V、B と C の並列部分は 6 V です。最初はクランプで 2 本の線を挟んでいます。A の手前と片方の枝の白い印で、1 本ずつ測ります。最初の値だけで電流が流れていないと言えますか？",
   "クランプの中の線と矢印に注目します。白い印から外れて手を離すと、2 本を挟む位置に戻ります。片方の枝の電流を測れば、もう一方の電流も求められますか？",
   [["pickup",91,139],["pickup",258,87]], ([,m])=>(m&1)&&(m&6),s=>s]);

kit.studio.inquire("capacitor",
  ["空のコンデンサーを 1 秒充電し、すぐに放電側に切り替えて 1 秒放電する。時間が同じなら出入りする電気量も同じ？緑の棒と最高値を表す金色の印を比べよう。",
   "最大電圧から充電しすぎていないか確認しよう。右側の抵抗では充電時より変化が遅い。",
   [["charge"],["sec"],["c2"],["sec"]], ([v,m,h])=>m===2&&v>=3.8&&v<=3.9&&Math.abs(h-10+10/Math.E)<1e-6,([v,,,t,tag])=>tag===-1?[v,0,v,0,0,4]:[0,0,0]]);

kit.studio.inquire("wheatstone",
  ["最初のブリッジは左上が 6 Ω、右上が 4 Ω。左下を調整して両方の中点を等電位にし、つり合ったときの測定値を残そう。",
   "検流計の値は左の中点の電位から右の中点の電位を引いたもの。左下の抵抗値を増やすと、左の中点の電位も上がる。まず針の振れを見よう。",
   [["trim",150,201]],([r])=>r===6,s=>s],
  ["どちらのカートリッジも右上は 8 Ω で、右下は交換されているかもしれない。右下が同じと仮定して左下を先に調整し、接点を左の A か右の B に動かそう。接続時の ΔV₀ を記録する。",
   "右下が同じなら、つり合ったときの右上と左下の抵抗値の積も元と同じになる。事前設定を変えると接続が外れる。接点を戻せば再測定できる。",
   [["trim",78,201],["lock",306,201]],([r,pack,pred],prior)=>!!pack&&pred===r&&8*pred===4*prior[0][0],s=>s]);

kit.studio.inquire("e-deflection",
  ["第 2 スリットを上のスイッチで外そう。電子を最初の穴に通し、同じ強さで逆向きに曲げて出口で軌道を水平にし、右の予測点を選ぼう。",
   "二つの区間の通過時間は等しい。鉛直速度の変化を打ち消し合わせよう。",
   [["gate"],["a",104,30],["b",256,150],["pick1"]], ([a,b,open,j])=>open&&a===30&&a+b===0&&j===1,([a,b,open,,mark])=>mark===-1?[a,b,open,0,85,85]:[a,b,open,0]]);

kit.studio.inquire("circuit-sandbox",
  ["保護回路が作動し、スイッチは故障時のままです。左上から一つの枝を通って左下の負極までたどり、抵抗がほぼゼロの枝を探します。測定器はその枝だけを調べます。スイッチは自動で切り替わりません。",
   "上の導線に沿って進み、一つの枝を下って、下の導線に沿って戻ります。正常なフィラメントの抵抗はゼロには近くありません。",
   [["check",278,30,278,176,56,176]], ([route])=>route===2,s=>s],
  ["見つけた故障箇所を切り離し、電球を両方とも点灯させます。次に一方を切り離し、残った電流から、点灯中の電球が 12 Ω と 24 Ω のどちらかを判断します。フィラメントの抵抗は一定とします。",
   "保護回路が復帰すると、両方の電球が点灯したときの電流が記録されます。どちらか一方だけを切り離します。次の課題にもその選択が引き継がれます。",
   [["sw1"],["sw0"]], ([,m,both])=>both&&(m===1||m===4),s=>[...s,-1]]);

kit.studio.inquire("kirchhoff",
  ["電荷を一時的にためる 2 点を 1 秒間観察しよう。上の 2 本を押して向きを変え、下の矢印を左右に動かす。左で 3 C 増え、右で 3 C 減ったとき、全体の電荷は変わるかな。",
   "左端の外部からの流入と流出の差から、右へ流れる電流の合計を引こう。",
   [["a"],["flow",272,169]], ([a,b,c])=>5*a+3*b+c===3,s=>s]);

kit.studio.inquire("meter-loading",
  ["中央のプラグを点線に沿って動かし、左の円盤に線を巻いて、A か B の横の赤い端子に挿そう。1 台ずつ測り、巻き数を変えて磁気センサーの読みをゼロ以外の同じ値にそろえよう。",
   "直流用センサーが示すのは巻き数と電流の積 NI。導線の抵抗は無視する。まず 1 巻きで試し、各電圧計の U/R から、どちらに何巻き足すか考えよう。何回かに分けても、つまみを押してもよい。上限は 12 巻き。つまみを押すとプラグが抜け、黄色い端子に戻すと並列になる。",
   [["wind",152,201,71,120,152,39,233,120,304,43],
    ["wind",233,120,152,201,71,120,152,39,233,120,152,201,71,120,152,39,233,120,304,197]],
   // Equal signed magnetic readings: Nₐ × (6 / 3) = Nᵦ × (8 / 12).
   s=>s[1]===3&&(s.length===5||s[8]!==0&&s[9]===3*s[8]),
   s=>s.length===5?[0,s[1],s[2],s[3],0]:[0,s[1],s[2],s[3],0,2,.5]]);

kit.studio.inquire("electrostatic-shield",
  ["正電荷を左に置こう。まず左上のプローブだけを遮蔽し、右下のプローブは全体をカバーの下に残そう。",
   "プローブの高さの違いを利用しよう。カバーを右上に動かし、正電荷を外に残してすき間を閉じよう。",
   [["box",300,20],["seal"]], ([x,y,m,k])=>m&&!k&&x>281&&x<329&&y<=90],
  ["正電荷を左に置き、導体のカバーを動かして扉を閉めよう。左上のプローブは完全に外に残し、右下だけを遮蔽しよう。",
   "上の取っ手でカバーを水平に動かそう。左のプローブが壁の外に完全に出るのはいつ？",
   [["box",359,84],["seal"]], ([x,y,m,k])=>m&&!k&&x>=352&&Math.abs(163-y)<49]);

kit.studio.inquire("rl-transient",
  ["10 V、10 Ω、1 H を直列につなぐ。時間カーソルを動かし、切替直前の電流を約 0.63 A にする。スイッチで減衰曲線を記録し、電流が約 37% まで下がる位置へ曲線に沿って読取カーソルを動かす。経過時間と通電時間にはどんな関係がある？",
   "切替前、電流はゼロから定常値の約 63% まで上がる。切替後は青の破線と I/I₀ を使い、約 37% が残る時点を探そう。時間を比べるときはそれぞれの開始点から測る。",
   [["dt",308,149],["record"],["gate",358,112]],([tick,r,last,hold,total,voltage,residual])=>tick===last&&!r&&total===10&&
     Math.abs(hold-.63)<.005&&Math.abs(voltage+10*hold)<1e-7&&Math.abs(residual-hold/Math.E)<1e-7,s=>s.slice(0,7)]);

kit.studio.inquire("diode-rectifier",
  ["三角形の先がカソードで、横線や明るい環が目印。D1～D4 を押して向きを変え、下の灰色の波の両ピークをなぞろう。R の両方の波を上向きにし、電流をどちらも下向きにできるかな？",
   "上段は正極から R へ、下段は R から負極へ電流を流す。接続を変えたら再測定しよう。表示灯に残るのは測定済みの半周期だけ。",
   [["d1"],["d2"],["scan",336,213]], ([m,h])=>m===3&&h===3,
   // The last cartridge and polarity used in calibration select one of four
   // reproducible cases. Replaying a transcript never picks a fresh fault.
   ([,,last,tag,,,c])=>[3^(1<<(2*(tag&1)+last)),0,-1,-1,0,...(c===undefined?[]:[48,0])]]);

kit.studio.inquire("semiconductor-led",
  ["逆並列の LED に 200 Ω の抵抗を直列につないでいます。±2.2 V で光らないのは、逆向きだからですか、電圧が足りないからですか？中央から左右に動かすと、両側のピーク値を別々に記録します。1 目盛は 0.2 V。2 色を交互に点灯させ、電流の大きさを 4～8 mA の範囲でそろえられますか？",
   "レバーは離すと中央に戻ります。片側だけ測り直しても、反対側の記録は残ります。抵抗にかかる電圧を比べると、どちらの側により高い電源電圧が必要ですか？",
   [["sweepLED",366,190,100,190]], ([m,,,,pos,neg])=>{
     if(pos==null)return m===1; // Series orientation in a prior recording.
     const ir=Math.max(0,pos-10),ig=Math.max(0,neg-12);
     return ir>=4&&ir<=8&&ir===ig;
   },()=>[1,100,50]],
  ["2 個の LED を直列につなぎ替えました。短い脚の位置を直すと、両方に電流が流れます。20°C で必要な電圧はそれぞれ 2 V と 2.4 V。電源は 5 V です。直列抵抗を調整して電流を 8 mA にできますか？",
   "抵抗に残る電圧から電流を計算しよう。",
   [["flat1",368,114],["limit",295,201]], ([m,r])=>m===3&&r===75,s=>s]);

kit.studio.inquire("oscilloscope",
  ["まず低音の周期を測る。波形が下から上へゼロを通過する連続した2点に、左から順に上の青いカーソル A と下の金色のカーソル B を合わせよう。その時間差が遅延ダイヤルの1回転に当たる。",
   "隣り合うゼロ交差の向きは同じとは限らない。ゼロを通るとき、カーソルの矢印は両方とも波形に沿って上を向いている？",
   [["cursorA",40,51],["cursorB",240,185]], ([a,b])=>a>=0&&a%4===0&&b-a===4,s=>s]);

kit.studio.inquire("electrostatic-induction",
  ["左のレールに沿って正の棒を中性の A に近づけ、金箔の開き角を記録しよう。右に動かすと接地する。いつ左に戻して接地を切れば、棒を 0 に戻しても電荷が残り、同じ開き角になるかな。",
   "右のレールで接地したとき、電子がどちらへ動くか見よう。棒を離すと電荷が消えるなら、元の目盛りで先に接地を切ってみよう。A を中性に戻すには、0 で接地してから切る。",
   [["induce",302,136,418,136,302,136,302,54]],
   ([p,g,q,,,,,,,neutral,isolated])=>neutral==null?p>0&&!g&&q===0:
     !g&&neutral>0&&neutral===isolated&&(!p&&q===-neutral||p===neutral&&!q),
   ([p,,,,,,,,,neutral])=>neutral==null?[0,0,0,1,0,p,0,0]:[0,0,0,1,0,neutral,0,0,0,-1,-1,0]],
  ["B と C の初めの開き角は同じ。同じ正の棒を両方の輪まで動かし、それぞれの開き角を紫の線と比べよう。1 台を選び、その電荷の符号を予想して、横の ＋ か − の札に取っ手を置こう。",
   "正の棒の高さは前と同じ。どちらの金箔が閉じ、どちらがさらに開くかな。符号の札は予想の記録。次は中性の A に取り替えて確かめよう。",
   [["compare",354,61,126,61,38,96]],
   ([,,,,j,,,,,b,c,note])=>b==null?j!==0:!!j&&!!note&&b>=0&&c>=0,s=>s]);

kit.studio.inquire("electric-heating",
  ["2 本のヘッドで 1 秒ずつ押して、中央を空白にし、両端に跡を残そう。紙のふちの短い線 1 本は 3 J。電圧を 2 倍にすると、線は何倍になる？",
   "取っ手をそれぞれ別のマスに動かそう。電圧が 2 倍になると熱量も 2 倍だろうか。",
   [["high",110,160],["low",370,160]], ([n,a,b,c])=>n===2&&!b&&a*c===36]);

kit.studio.inquire("household-circuit",
  ["シミュレーションの上限は 10 A。上限を最もわずかに超える組み合わせを探そう。予定には入れなくてよい。",
   "同時に使う機器の電流を足して、2 台ずつ比べよう。",
   [["a0"],["a1"]], ([m,...s])=>m===3&&!s.length]);

kit.studio.inquire("rlc-resonance",
  ["直列回路のインダクタンスは 10 mH。左の目盛りを電力が半分になる高さに動かし、下の信号発生器をドラッグして黄色い点でも半電力（45%～55%）を測ろう。左右どちらでもよい。電流が進むか遅れるかを記録しよう。",
   "目盛りが示すのは電流の振幅。上の P/P₀ を見ると、電力比は振幅比の 2 乗になっている。黄色い点をどちらかの交点に合わせよう。φ が正なら電流が電圧より進んでいる。",
   [["level",29,72],["probe",248,213]], ([,r,k,hz])=>{
     const z=tau*.01*hz-1e6/(tau*hz*.68);
     return Math.abs((k/100)**2-.5)<.01&&Math.abs(r*r/(r*r+z*z)-.5)<=.05;
   },s=>s]);

kit.studio.inquire("voltage-divider",
  ["光センサーは上側にあり、1 目盛り覆うごとに抵抗が 2 kΩ 増す。点灯条件は出力が 3 V を超えること。覆いを右に動かし、初めて消える目盛りを探そう。",
   "出力は下側の抵抗の両端から取り出す。黄色の三角は比較器だよ。上側の抵抗が増えると、下側にかかる電圧はどう変わる？",
   [["sweep",279,127]], ([s,r,j])=>j===1,s=>s]);

kit.studio.inquire("rc-timer",
  ["9 V を1秒ずつ2回かける。τ は 1.5 秒に固定し、青いカムを動かして間隔を変える。曲線の谷をタップして残留電圧を記録し、カムを1目盛り動かそう。片方が 2 V 以上、もう片方が 2 V 未満になる組を探す。",
   "電圧は順に1回目のピーク、残留電圧、2回目のピーク。カムは1目盛り 0.25 秒。①は記録した残留電圧、②は現在の残留電圧。",
   [["gap",183,36],["hold"],["gap",168,36]], ([rc,gap,held])=>rc===1.5&&held>0&&Math.abs(gap-held)===.25&&
     (doublePress(rc,held)[1]>=2)!==(doublePress(rc,gap)[1]>=2),
   ([rc,gap,held])=>[rc,Math.min(gap,held),0,0,0]]);

kit.studio.inquire("electrolysis",
  ["A だけを使い、電源に合計 600 C を流して加工物を元の質量に戻そう。銅めっきを正、除去を負とすると、ΣQ と Σ|Q| はどう違う？",
   "通電1回で 300 C。加工物を負極につなぐと銅が析出し、正極につなぐと銅の層が溶ける。回転台は加工物を交換するだけ。",
   [["step"],["pol"],["step"]],([,,qa,,absA,absB])=>qa===0&&absA===600&&absB===0,
   ([,s])=>[0,s,0,0,0,0]]);

kit.studio.inquire("bode-low-pass",
  ["モジュールを一つ選び、上のカーソルか左リールで少なくとも 1 kHz まで録音。電力は 200 Hz で 80% 以上、1 kHz で 25% 以下。下のヘッドで半電力点（−3 ± 0.4 dB）を探そう。",
   "テープを巻いたところまで録音される。1 kHz まで録って二つの電力を比べ、下のヘッドを電力計の針が中央を指す位置に移そう。",
   [["insert1"],["wind",281,60],["head",209,203]], ([m,j,,end])=>m===2&&(end==null||end>=271)&&Math.abs(3-10*Math.log10(1+(j/500)**2))<=.4,s=>s.length<4?s:[s[0],100,0,67,67]]);

kit.studio.inquire("wire-resistivity",
  ["線材を 1 巻選び、はさみを中央に合わせたら、右の接点を押して切断し並列につなごう。電流が等しく分かれ、合成抵抗が 2.50 Ω になるようにしよう。",
   "同じ長さの 2 本を並列につなぐと、抵抗は元の 1 本の 4 分の 1 になる。",
   [["g1"],["join"]], ([l,g,m])=>l===5&&g===1&&m,s=>s],
  ["切る位置を変えず、電流を等分したまま、合成抵抗が前の半分になる線を探そう。",
   "材料と長さが同じなら、断面積を大きくすると抵抗は小さくなる。",
   [["g2"],["press"]], ([l,g,m],[[old]])=>l===old&&g===2&&m,s=>s.length===3?s:[3,s[1],0,7]]);

kit.studio.inquire("resistance-vs-temperature",
  ["プローブ A を 5 V の回路につなぎます。左右どちらかの水槽の中心を通って室温に戻し、同じ電流でもファンが回り続ける経路を探します。どの測定値が始動の線を越えましたか？",
   "プローブが内側の円に入ると記録されます。持ち上げると途中の水槽を飛ばせます。直近の 3 回が左から順に並びます。25°C を離れる前と戻ったときの値を比べてください。",
   [["dip",89,160,240,160]], ([p,h,on,log])=>!p&&h===1&&on&&log]);

kit.studio.inquire("equipotential-mapping",
  ["A と B はどちらも 6 V。A から B へ真下に直線を引くと、途中で 7 V を超える？ 高すぎる最大値に赤い輪、低すぎる最小値に青い輪が付くよ。",
   "横位置を変えず、B の円内で離そう。",
   [["sweep",212,180]], ([lo,hi,arrived,line])=>arrived&&line&&600/lo>=7]);

kit.studio.inquire("electric-potential",
  ["A から E まで、つながる駅を一筆でたどって +2 μC を運ぼう。最高電位が 5 V の道を選び、途中で蓄えるエネルギーと終点の正味の仕事を見よう。",
   "B と D の間には山腹を横切る近道がある。",
   [["pilot",142,103,328,129,408,177]], ([j,peak,bad])=>!bad&&j===4&&peak===6,([,,,n])=>n<0?[0,0,0,5,-1,0]:[0,0,0,10]]);

kit.studio.inquire("parallel-plate-capacitor",
  ["4 V の電池につないだまま、左右に動かして極板の間隔を、上下に動かして重なりを変えます。最初は帯 4 本が重なり、電気量は 4 μC、極板に垂直な引力は 4 mN です。電気量が 4 μC のままで、引力が半分になる位置を探します。",
   "間隔を広げても電気量を保つには、向かい合う面積も増やします。灰色の曲線は帯 4 本が重なったときの引力、金色の破線は目標です。",
   [["charge",190,75],["charge",190,103]], ([d,m,q,,,,r,,bands])=>m&&d===4&&(!r||bands===8&&q===4),s=>s[6]?[2,1,8,0,0,0,10,0]:[2,1,8,1,3]]);

kit.studio.inquire("triboelectric",
  ["スライダーを上の輪から下の輪へ動かして布をこすろう。逆向きでもよい。上下の横レールで隣の布に移り、各布を少なくとも 1 回こすろう。球 A の電荷が 1 回ごとにどれだけ増減するか見てみよう。",
   "ひと筆で全経路を描ける。片方の布の輪から反対の端までまっすぐ進み、横レールで隣の布に移って戻ろう。布と球の電荷の変化は正反対になる。",
   [["rub",54,166,136,166,136,66]], ([,,,,,nx,ny])=>nx>0&&ny>0]);

kit.studio.inquire("current-field",
  ["間隔 12 cm の直線導線に逆向きの電流が流れる。導線の間を 1 目盛りずつ調べ、磁場が最も弱く 29.2 μT 未満になる位置を探そう。",
   "電流が逆向きなら、間の磁場は強め合う。電流の大きい右側に近づくとどうなるだろう。",
   [["probe",215,120]], ([d,s])=>s===-1&&60/d+120/(12-d)<29.2,s=>s],
  ["探針を磁場が最も弱い目盛りに残し、右下のプラグをもう一方の穴に差し替えて針を観察しよう。上の 2 つの成分は μT 単位。どちらの向きが変わった？",
   "距離を変えずに電流の向きを変えて、磁場の符号を観察しよう。",
   [["plug",445,154]], ([d,s],[[a]])=>s===1&&d===a,s=>s.length===5?[...s,1,0]:s]);

kit.studio.inquire("lorentz",
  ["正イオンが紙面の手前向きの磁場に右向きに入る。紫の矢印を回して入射直後の磁力の向きを予想し、発射して軌道を確かめよう。",
   "磁力は速度に垂直で円弧の中心を向く。矢印を直したらもう一度発射しよう。",
   [["force",102,94],["fire"]], ([s,b,a,m])=>a===2&&m,s=>[s[0],s[1],s[2],0]]);

kit.studio.inquire("induction",
  ["左下から 2 秒目まで右に描こう。最初の 1 秒の平均誘導電圧は −1 mV、次の 1 秒はゼロで磁束は残る。コイルは 100 巻き、縦は 1 目盛り 10 μWb。",
   "2 秒まで一筆で描ける。各秒の値は縦軸の近くの目盛りに合う。まず上げ、次は高さを保とう。",
   [["write",176,92,303,92]], ([bad,N,...s])=>N===100&&!bad&&s.join()==="1,1",()=>[0,0]]);

kit.studio.inquire("lenz",
  ["まず S 極をコイルに向けよう。往復の両方でコイルが動きを妨げるようにし、コイルの手前の磁極を観察しよう。",
   "回路が閉じていれば誘導電流が流れる。磁石が引き返すと、手前の磁極も入れ替わる。",
   [["flip"],["magnet",197,108],["magnet",101,108]], ([m,x,k,z,h,s])=>s&&h===-1&&!x&&k>0,s=>s],
  ["今度は N 極を向けて、両方の区間で誘導電流を流さず、同じ往復運動をさせよう。",
   "回路が開いていれば、誘導電圧が生じても電流は一周できない。",
   [["flip"],["key"],["stroke",197,108],["stroke",101,108]], ([m,x,k,z,h,s])=>!s&&h===0&&!x&&z===1&&!m,s=>s]);

kit.studio.inquire("ac-generator",
  ["回転子を反時計回りに回し、誘導電圧 U と磁束 Φ を見比べます。磁束がゼロで電圧が最も低い位置を探し、電圧と磁束をそれぞれ選んで同じ角度に2つの印を付けます。",
   "磁束は1回転で2度ゼロになります。そのときの電圧を比べましょう。平面図で磁束の曲線に引いた接線の向きはどう違いますか。",
   [["rotor",120,200],["volts"],["mag"]], ([d,a,b])=>a===270&&b===270]);

kit.studio.inquire("transformer",
  ["二次側の中央のタップに A と B を両方つなぎ、間の電圧を測ろう。共通端との間に電圧のある二点の間では何 V だろう。",
   "二次側は 0～120 巻。同電位の二点の間には電位差がない。",
   [["outA",316,111],["outB",410,111],["checkAB"]], ([a,b,h])=>a===4&&b===4&&h,s=>s],
  ["A は最も高いタップに、B は共通端からの電圧が A の 4 分の 1 になるタップにつなごう。B を基準に A の電圧を測ろう。",
   "15 巻ごとに同じ電圧が加わる。タップ間では途中の巻線の電圧だけを測る。",
   [["outA",316,35],["outB",410,149]], ([a,b,h])=>a===8&&b===2&&h,s=>s]);

kit.studio.inquire("mass-spec",
  ["²⁰Ne⁺ の二つのビームが 100 km/s と 120 km/s で入射する。片方が速度選別器を直進するよう電場を調整し、下の捕集カップを動かして受け止めよう。速さと分析磁場での到達位置を記録しよう。",
   "速度選別器では下向きの電気力と上向きの磁気力がつり合うと E = vBₛ になる。通過後に別の磁場 Bₐ に入り、半円を描いてカップに届く。目盛りの単位は cm。",
   [["field",116,149],["cup",126,215]], ([edge,,e])=>(e===20||e===24)&&Math.abs(edge-10*e)<=5,([edge,w,e,,scale])=>scale?[edge+5,w,e,edge-5,scale]:[edge+5,w,e,Math.max(e*10-9,edge-5)]]);

kit.studio.inquire("ampere-force",
  ["重さ 120 mN の棒を使う。奥向き 0.5 T の磁場中で 2 A の電流により重力と同じ大きさの上向きの磁力を作り、左の固定具がまだ下向きに 12 mN 押す位置を探そう。上向きを正とする。",
   "電流の向きを変え、左の接点を保ったまま右を動かそう。左の値が負なら固定具は下向きに押している。",
   [["reverse"],["right",306,169]], ([s,a,b])=>s===1&&a===2&&b===14,s=>s]);

kit.studio.inquire("motional-emf",
  ["下の調速器で速さを決め、金色の棒をレールに沿って反対の端の円までドラッグしよう。接続と速さは変えず、往復とも電圧の大きさを 0.3 V にし、符号を逆にしよう。",
   "速度の向きに注目しよう。速度だけを反転させると正電荷に働く磁力も反転する。",
   [["speed",436,206],["stroke",407,98],["stroke",156,98]], ([n,s,v,a,b])=>n===2&&Math.abs(a-.3)<1e-6&&a===-b,s=>[0,1,1,0,0,...s.slice(5)]]);

kit.studio.inquire("rail-rods",
  ["左右の磁場の強さは同じ。下の歯車で左の棒に対する右の棒の速度比を選び、金色の左の棒を引こう。回路の幅が左右 2 目盛りずつ（許容誤差 0.1 目盛り）になるようにして、上のグラフで磁束の変化を見よう。",
   "x₁、x₂ は各棒が出発点から進んだ目盛りの数。Φ₁ は左の領域の 1 目盛り分の磁束。両側が 2 目盛りずつになったとき、各棒はどれだけ進んだかな。",
   [["gear",276,195],["calibrate",166,126]], ([d,k])=>k===3&&Math.abs(d-2)<.11,([,k,t])=>[0,k,t]]);

kit.studio.inquire("coil-torque",
  ["電流を最大にして法線を回し、磁気トルクがゼロになる位置で解放ボタンを押そう。そのとき、ばねのトルクもゼロかな？",
   "磁場と法線が平行になると、コイルを回す磁気トルクは消える。",
   [["amps",440,54],["turn",259,146],["rest"]], ([a,i,m])=>m&&a===90&&i===4,s=>s.length===3?s:[s[0],s[1],0,s[3]]]);

kit.studio.inquire("hall-effect",
  ["電流は右向き、赤の端子は下側、黒は上側です。⊙ と ⊗ を押して一度ずつ測ります。コンパスの軸を左右に動かし、上下で開きを調節して両脚を印に合わせます。電圧のどの成分が一定で、どの成分の符号が逆になりますか？",
   "磁場は ⊙ が手前向き、⊗ が奥向きです。左右に動かすと中点が移り、上下に動かすと両脚の間隔が変わります。1 目盛りは 1 mV です。中点からそれぞれの脚まで何目盛りありますか？",
   [["out"],["in"],["divider",270,201]], ([,a,b,,,,m,h])=>a&&b&&(m==null||m-h===Math.min(a,b)&&m+h===Math.max(a,b)),
   ([s,a,b])=>[s,a,b,0,0]]);

kit.studio.inquire("current-balance",
  ["2 本の電流は逆向きで、天びんのゼロ点のずれは未知だ。上の分銅を左右に動かし、モーメントの和がゼロになる位置を探そう。",
   "分銅は支点を越えられる。左側の目盛りは負だ。",
   [["weight",160,61]], ([s,d])=>s===-1&&d===-8,s=>s]);

kit.studio.inquire("eddy-current",
  ["第 1 区間の上の磁極を押し下げ、板を第 1 区間だけ通過させよう。運動エネルギーが半分になるようにし、発熱量を読み取ろう。",
   "入口での運動エネルギーは 16 J。減った分は全て第 1 区間の熱に変わる。",
   [["jaw0",95,80],["roll",167,110]], ([n,a])=>n===1&&a===2]);

kit.studio.inquire("em-polarization",
  ["右側の目盛りに沿ってダイポールの赤い端を回し、電力が 32～52 mW で同期検波の出力 X が正になる向きを探します。金色の電場と緑色の受信波の山はそろっていますか。",
   "角度は鉛直上向きから時計回りに測ります。同期検波の基準は金色の波です。二つの波の山が同時に現れると X は正になります。",
   [["dipole",188,53]], ([a])=>{const c=Math.cos(deg(a));return c>0&&80*c*c>=32&&80*c*c<=52;},s=>s],
  ["紫色は先ほどの記録です。受信波が逆位相になり、電力と紫色の記録との差が 5 mW 以内に収まる別の向きを探します。",
   "逆位相では、一方の山がもう一方の谷に重なります。X の符号と電力の変化を比べてみます。",
   [["dipole",188,187]], ([a],[[b]])=>Math.cos(deg(a))<0&&80*Math.abs(Math.cos(deg(a))**2-Math.cos(deg(b))**2)<=5,s=>s]);

kit.studio.inquire("antenna-resonance",
  ["給電点を破線上に保ち、左の腕を右より 20 cm 短くしながら、基本周波数を 300 MHz の前後 3 MHz に合わせよう。電流の腹はどちらへずれるだろう。",
   "まず全長を決める。片方を短くした分だけ、もう一方を伸ばそう。",
   [["endL",150,112],["endR",450,112]], ([a,b,h])=>!h&&b-a===20&&Math.abs(15000/(a+b)-300)<=3,s=>s]);

kit.studio.inquire("compass-field",
  ["磁場を 25 μT に戻すだけで針は北を指すだろうか。東向き 15 μT のずれを残したまま試そう。",
   "右の盤は 1 目盛り 5 μT。右が東、上が北です。小さな輪から金色の矢印で中心へ、青い矢印でレバーへ進みます。始点から終点へ直に引いた矢印が合成磁場です。",
   [["pad",357,99]], ([a,b])=>a===0&&b===1,s=>s],
  ["針を真北に向けたまま、磁場を 15 μT にしよう。針の向きだけを見ていると何を見落とすだろう。",
   "元の磁場は東向きと北向きに各 15 μT です。右の盤の縁にある数値はコイルの成分、下の E、N は合成磁場の成分です。針が真北を指すには、どの成分をゼロにしますか？",
   [["pad",303,117]], ([a,b])=>a===3&&b===0,s=>s]);

kit.studio.inquire("electromagnet",
  ["空心のまま 200 巻のコイルを使い、消費電力が 2 W を超えない最大の電流を探そう。計器の下の試験ボタンを押して鉄板を観察しよう。",
   "200 巻の抵抗値を図で読もう。電流は 0.1 A 刻みだ。",
   [["turns",147,168],["power",305,206],["pull"]], ([n,c,j,k])=>k&&!c&&n===2&&j===7,s=>s.length===4?s:[2,0,7,0,0]]);

kit.studio.inquire("dc-motor",
  ["12 V のモーターの内部抵抗は 2 Ω。始動電流がちょうど 2 A になる抵抗を選び、1 段進めよう。なぜ次は 2 A を下回るだろう。",
   "始動時はちょうど 2 A。回り始めると逆起電力が生じる。どの量が小さくなるだろう。",
   [["rheostat",262,215],["run"]], ([e,r,n])=>e===2&&r===4&&n===1,([,r])=>[0,r,0]],
  ["今度は 2.4 A で始動し、初めて止まるところまで自動で加速しよう。2 A を保てたのはどの目盛りかな。",
   "電源電圧から逆起電力を引き、全抵抗で割ろう。",
   [["rheostat",223,215],["coast"]], ([e,r,n])=>e===4&&r===3&&n===1,s=>s.at(-1)===-2?[0,s[1],0,-2,0,0,-1,-1]:[0,s[1],0]]);

kit.studio.inquire("tangent-galvanometer",
  ["コイルに +50 mA を流します。金色の照準線を目盛りに沿って動かし、磁針の赤い N 極の延長線に合わせます。振れ角 θ と水平方向のずれの比 x/h を記録します。",
   "磁針の中心から赤い端を通る線を上の定規まで延ばします。中心から定規までの高さが h で、水平方向のずれ x は東向きが正です。θ* は照準線の角度です。",
   [["sight",213,57]], ([,m])=>Math.abs(m-10)<=1,([i])=>[i,i/5,0]],
  ["照準線は磁針に自動で合う。下のプラグを別の電流端子（mA）に差し替えて、x/h を 0.50 から 1.00 にしよう。電流と偏角を比べると、どちらがちょうど 2 倍になる？",
   "右側の x/h が振れ角の正接です。今回の振れ角は、紫色で示した前回の値の 2 倍になっていますか。",
   [["plug",189,218]], ([i])=>i===100,([,m])=>[-150,m,0]]);

kit.studio.inquire("cyclotron-frequency",
  ["初めの運動エネルギーは 0.5 目盛り、半周にかかる時間は 4 μs。上のスイッチで初期極性を選び、左の注入ボタンを押そう。正イオンが最初に右向きに加速し、次に隙間を通るときその 1 目盛り分をすべて失う周期を探そう。",
   "半周するとイオンは逆向きに進む。その間に緑の波は 1 周期進んだかな。",
   [["rf",275,194],["phase"],["launch"]], ([p,s,n])=>p===4&&s>0&&n,([p,s])=>[p,s,0]],
  ["1、2 回目は加速するが 2 回目は 0.5 目盛りしか増えず、3 回目は減速する周期を探そう。軌道の半径を比べよう。",
   "電場の向きが合っていても最大とは限らない。4 μs と 8 μs の緑の曲線の高さを読もう。",
   [["rf",319,194],["inject"]], ([p,s,n])=>p===6&&s>0&&n,([p,s,n,d])=>[p,s,0,...(d==null?[]:[d])]]);

kit.studio.inquire("mutual-induction",
  ["相互インダクタンスは 4 mH。一次電流の三角波の頂点を動かし、最初の 1 秒を −8 mV にしよう。下降時の電圧も読もう。",
   "電圧の負号は一次電流が増えていることを示す。",
   [["peak",107,127]], ([d,j])=>d===2&&j===4,s=>s],
  ["上昇時間を 2 倍にして、その間の電圧を −8 mV に保とう。後半の電圧も維持できるだろうか。",
   "時間が 2 倍でも傾きを同じにするには、電流の変化量をどうすればよいだろう。",
   [["peak",169,49]], ([d,j],[[t,k]])=>d===4&&j/d===k/t,s=>s]);

kit.studio.inquire("biot-savart-axis",
  ["半径 10 cm のコイルを 12 cm 離して左右対称に配置しよう。電流の向きを変え、中心がゼロで左右が同じ強さの逆向きになるようにしよう。",
   "電流を逆向きにすると、中央で二つのコイルが作る磁場は大きさが等しく向きが逆になる。",
   [["ringL",168,168],["ringR",312,168],["reverse"]], ([a,b,s])=>a===-6&&b===6&&s<0,s=>s],
  ["2 個のコイルを左右対称に置き、中心を 85 μT より強く、左右を中心より弱くしよう。曲線の曲がり方を見よう。",
   "同じ向きに戻して右のコイルを動かそう。連動した二つのコイルは同時に中央に近づいたり遠ざかったりする。",
   [["reverse"],["spread",276,168]], ([a,b,s])=>s>0&&a===-b&&100/(1+(b/10)**2)**1.5>85,s=>s],
  ["左右対称のまま中央を谷底に変え、中心の磁場を 45～50 μT にしよう。",
   "間隔を広げると中央の値が小さくなる。3 点の高低を比べよう。",
   [["spread",336,168]], ([a,b,s])=>s>0&&a===-b&&b===8,([a,b,s])=>[a,b,s,6]]);

kit.studio.inquire("solenoid-field",
  ["ケース内には位置とともに直線的に変わる背景磁場もある。通電して管全体を走査し、電源を切って任意の二か所で背景を測ろう。プローブを動かすと途中も記録し、右上のスイッチで同じ場所のまま切り替えられる。",
   "緑は通電時、青は電源を切ったときの測定値。両端の青は同じ高さだろうか。一定の値を引くだけならどちらが高めに残る？",
   [["traverse",440,174],["power"],["traverse",40,174]], ([,,,,...log])=>log.slice(0,41).every(v=>v&1)&&log.slice(0,41).filter(v=>v&2).length>=2,s=>s]);

kit.studio.inquire("em-spectrum",
  ["白い線は 150 cm の区間で見た A と B の波形です。2 本の校正ケーブルを端子（番号 × 100 MHz）につなぎ、色の付いた波形をそれぞれ白い線に重ねます。二つの周波数の間で、ほかにどの局を受信しますか？",
   "白い波形が何周期分あるか数えてください。同じ距離なら周波数が高いほど山の間隔は狭くなります。一つの端子に挿せるケーブルは 1 本です。",
   [["refA",192,210],["refB",384,210]], ([a,b,k])=>300/a===75&&300/b===37.5&&!k,s=>s[5]?s.slice(0,3):s]);

kit.studio.inquire("photoelectric",
  ["同じ金属に三つの光を当てると、初めは三つの電流計がすべてゼロ。逆電圧をゼロにして同時に走査し、三つの電流を比べて電子が出ていないと思う管を選ぼう。",
   "電場が電子を押し戻す可能性を先に取り除こう。目盛りを動かしたら同時測定で記録できる。",
   [["bias",48,207],["scan"],["dark0"]], ([v,mask,pick])=>v===0&&(mask&1)&&pick===0,s=>s],
  ["管内が見えるようになった。逆電圧を変えて同時測定し、B の電子が戻り、C には電流が流れる状態を探そう。同じゼロを示す A と B を比べよう。",
   "逆電圧を大きくすると電場を通り抜ける電子が減る。走査済みの電圧に戻ると測定値を見直せる。",
   [["bias",210,207],["scan"]], ([v,mask])=>v>=9&&v<15&&!!(mask&(1<<v)),s=>[...s,s[0]-3,s[0]+2,s[1],s[1],5,0]]);

kit.studio.inquire("halflife",
  ["試料は遮蔽せず、バックグラウンドも引かない。2本の定規を動かし、開始から1本目までと、1本目から2本目までを等しい時間幅にして、前半の減少量が後半の2倍になるようにしよう。総計数も各区間でちょうど半分になるだろうか。",
   "隣り合う区間の減少量 Δ₁ と Δ₂ を比べよう。一定のバックグラウンドは差を取ると打ち消し合うが、個々の総計数には含まれる。",
   [["first",158,185],["second",238,185]], ([m,b,j,k])=>!m&&!b&&j===4&&k===8,s=>[...s,1,0,64,12,0,0]]);

kit.studio.inquire("millikan",
  ["極板間隔 4 mm で、同じ油滴が静止浮遊する写真を 3 枚撮った。撮影の合間に計 3 個の電子を捕らえ、各区間で少なくとも 1 個増えた。金色の定規の 2 番目の歯を動かして、緑の 3 点を歯先に合わせ、どこで 1 枚撮り逃したか探そう。",
   "緑の点は電圧の逆数 1/V を示す。最初の歯は A に固定され、1 区間が電子 1 個の増加に対応する。B と C の両方を説明できる間隔を探してみよう。",
   [["gap",188,148]], ([g])=>Math.abs(g-25)<=1,s=>s],
  ["写真が 1 枚抜けた区間の目盛りに青いフィルムをドラッグし、上下に動かしてその電圧を推定しよう（100～200 V、誤差 4% 以内）。1 枚目の電子数を調整し、紫で示す予測電圧も B、C と一致させよう。",
   "ゼロから A の 5 kV⁻¹ までは何目盛り分かな。撮り逃した写真の電圧の逆数も歯先の位置に来る。下の表示でその写真と A の nV を比べられる。",
   [["restore",320,107],["count",194,185]], ([,n,,,tag,lost])=>n===4&&tag===2&&Math.abs(6*lost-800)<=32,s=>s]);

kit.studio.inquire("rutherford",
  ["初めの運動エネルギーの 3 倍で、入射粒子を元の経路に沿って引き返させよう。散乱角は 180° だ。",
   "左のコリメーターは 1 目盛り 5 単位、右の微調整レバーは 1 目盛り 1 単位。正面衝突では斥力はすべて運動軸に沿って働く。",
   [["energy"],["energy"],["offset",54,120]], ([b,e])=>b===0&&e===3,([b,e])=>[b,e,0]],
  ["運動エネルギーは 3 倍のまま、上向き 35～39° に散乱させよう。",
   "入射位置を少しずつ上げ、距離による散乱角の変化を追おう。右の微調整レバーは1目盛りで高さが1単位変わる。",
   [["offset",54,100]], ([b,e])=>e===3&&b>=19&&b<=21,([b,e])=>[b,e,0,b,e]]);

kit.studio.inquire("blackbody",
  ["基準星は 3000 K で、距離は d₀ です。較正用の星は半径が同じで、温度は 2 倍、光度は 16 倍です。観測台車を動かして、受け取る総放射フラックスを基準星と同じにします。",
   "距離が2倍になると、放射照度は4分の1になる。光度計の針を中央に合わせると、平面図の左右の半円が同じ明るさになる。",
   [["baseline",269,187]], ([d])=>d===4,([,w,t,r,,version])=>[version===-1?4:2,w,t,r,0]],
  ["X 星までの距離は未知です。二重スリットを動かし、中心波長の両側 30 nm の信号を比べます。右側の強度が優勢な位置から逆転するまで走査し、ほぼ等しくなる位置に戻してピークを 25 nm 以内で求めます。",
   "ΔS は長波長側から短波長側を引いた差。正負の両側を探し、値がほぼ等しい位置に戻ろう。スリットに間隔があるため、推定したピークは少しずれることがある。",
   [["bands",270,184,192,184]], ([,lambda,,,,,,both])=>(both==null||both===1)&&Math.abs(lambda-724.5)<=25,s=>s]);

kit.studio.inquire("radiation-shielding",
  ["下の二つのくさび目盛りで継ぎ目のない A、B の厚さを変え、各 256 カウントの二つの光をともに 32 にしよう。",
   "上の分数は順に青と金の単位厚さあたりの透過率だ。二つの材料の違いを打ち消せるかな。",
   [["wedgeA",80,191],["wedgeB",320,191]], ([a,b])=>a===1&&b===1,s=>s]);

kit.studio.inquire("cathode-ray-em",
  ["電場と磁場を直交させたまま、初期値より電場を強くする。電子線の終点が入口より少し下で、ずれの絶対値が3以下になるところに印を付けよう。",
   "電場を 1 kV/m 強くするごとに、ずれの表示は6増える。まず中心線に近づけて、変位の符号を見よう。",
   [["plates",260,204],["mark"]], ([j,m,r,h])=>!m&&h&&j>=8.3&&j<8.8,s=>s],
  ["中心線の反対側にも印を付けよう。今度は終点が入口より高く、ずれの表示が3以下になる位置だ。前回とは何が違うだろうか。",
   "電場の目盛りは 0.1 kV/m 刻みで、縦のずれは7倍に拡大している。青い点が前回の位置だ。磁場を変えずに両側の電場を比べよう。",
   [["plates",240,204],["mark"]], ([j,m,r,h])=>!m&&h&&j>8.8&&j<=9.3,s=>s]);

kit.studio.inquire("spectroscopy",
  ["水素ランプだけで校正しよう。水素の 4 本を全て一致させ、余分な線がないときにあと何本足りないか調べよう。",
   "最も右の水素の線は 656 nm。水素の線をまとめてずらそう。",
   [["lamp0"],["calibrate",300,207]], ([m,d])=>m===1&&d===6,s=>s],
  ["先ほどの補正量で未知の 8 本を全て一致させ、さらに余分な線を 4 本残そう。疑わしいランプはどれだろう。",
   "一致数の右にあるプラス記号を確認しよう。余分な参照線も判定に関わる。",
   [["lamp1"],["lamp2"]], ([m,d],[[,old]])=>m===7&&d===old,([m,d,b])=>[m,0,...(b==null?[]:[0])]]);

kit.studio.inquire("solar-cell",
  ["4 枚を直列につなぎ、朝夕は各 1 時間、昼は 3 時間。1 枚の上限は 5 V、日陰なら 1 A、他は 3 A。まずはバイパスなしで、下のグラフ上で朝夕の負荷 R₁ と昼の負荷 R₂ を左右に動かし、1 日の発電量を 200 Wh より大きくする。",
   "各目盛りの電力が 2 つのグラフに記録される。縦軸の目盛りは異なる。電流が制限されている間は抵抗を増やすほど電力が増す。電圧が上限に達するとどうなる？ 昼は 3 時間分で計算しよう。",
   [["dawn",208,186,180,179],["noon",378,199,294,206,329,179]], ([r,,,,,d])=>d?2*Math.min(r,400/r)+3*Math.min(9*d,400/d)>200:r===7,s=>s.slice(0,6)]);

kit.studio.inquire("geiger-statistics",
  ["まず 10 秒を二つの測定に等分し、正味の計数率の標準偏差の見積もりを記録しよう。",
   "下の境界を動かして計数ボタンを押そう。左図に予想標準偏差、右図に毎回の正味計数率が出る。",
   [["split",240,193],["baseline"]], ([j,h])=>j===10&&!!(h&(1<<j)),s=>s]);

kit.studio.inquire("atom-structure",
  ["核図表で左右に動かすと中性子数、上下に動かすと陽子数が変わる。下側で電子数を調節し、質量数24、電子数10のナトリウムイオンを作ろう。ナトリウムの陽子数は11。電荷はいくつだろうか。",
   "斜線上の原子核は質量数が同じだ。線に沿って動かし、陽子が1個増えたときの中性子数の変化を見よう。模型の輪は各電子殻の電子数だけを表す。",
   [["nuclide",360,94],["nuclide",396,94],["e",342,216]], ([p,n,e])=>p===11&&n===13&&e===10,([p,n,e])=>[p,n,e,0]]);

kit.studio.inquire("bohr-hydrogen",
  ["定規を動かして光子のエネルギーを予想し、離して確かめよう。模型では下向きの遷移のエネルギーとの差が 0.2 eV 以内のときだけ遷移する。光子を1個だけ放出して基底状態に戻そう。",
   "準位の間隔や輪の半径は模式図だ。始めのエネルギーから終わりのエネルギーを引こう。途中の準位に止まったら、もう一度励起して試そう。",
   [["gap",421,206]], ([n,error,...v])=>n===1&&v.length===1],
  ["同じ基底状態に今度は 2 個の光子で戻ろう。最初は可視光、次は紫外線。エネルギーの合計は変わるだろうか。",
   "可視光に対応する準位差は赤外線より大きく、紫外線より小さい。下の2本の色帯で、それぞれの試行で放出したエネルギーの合計を比べよう。",
   [["gap",115,206],["gap",344,206]], ([n,error,...v])=>n===1&&v.length===2&&v[0]>1.65&&v[0]<3.26]);

kit.studio.inquire("matter-wave",
  ["どちらも 9 V で、1周が6波長分になる。環の右端から反時計回りに 1.5 波長分をなぞろう。右の波形を見ると、終点は山と谷のどちらかな？",
   "環は12等分されている。半波長ずれると、同じ位置で山と谷が入れ替わる。",
   [["arc",189,80,160,51,120,40]],([v,k])=>v===9&&k===3,s=>s]);

kit.studio.inquire("x-ray-tube",
  ["仮想スペクトルで表示電力が 80 W、最短波長が 0.05 nm より長い状態を探そう。短波長端の位置を覚えておこう。",
   "同じ電力でも電子の数は変えられる。電子 1 個のエネルギーが短波長端にどう影響するかを見よう。",
   [["kv",98,202],["ma",430,140]], ([v,i])=>v*i===80&&1.24/v>.05,s=>s]);

kit.studio.inquire("mass-energy",
  ["光パルスは 1 回あたり 90 MJ。各回で全てをどちらか一方の箱に入れよう。2 回で両方が 90 MJ ずつ得たとき天秤はどうなるだろう。",
   "二つのパルスは別々の箱へ送ろう。質量差がゼロでもエネルギーは蓄えられる。",
   [["flash"],["split",130,44],["flash"]], ([a,b,r,s])=>a===90&&b===90&&s===2,([a,b,r,s,t])=>t==null?[0,0,r,0]:[a,b,2,0,0,0]]);

kit.studio.inquire("nuclear-chain-reaction",
  ["各事象の候補 A と B は独立です。十字を右に動かすと A、上なら B が残りやすくなります。64 マスは同じ確率で、点の数が残る個数です。4 件から始め、平均を第 1 世代で半分にし、第 2 世代で 4 件に戻します。",
   "各パネルの下には、点が 0、1、2 個のマスの数が並びます。まず平均で半分が残る組み合わせを探し、第 2 世代で元に戻します。最後に 1 件以上残る確率 P はどの組み合わせでも同じですか？",
   [["tile0",120,140],["tile1",420,38]], ([a,b,,c=a,d=b])=>a+c===4&&b+d===16,s=>s]);

})(window.ProbeLab);
