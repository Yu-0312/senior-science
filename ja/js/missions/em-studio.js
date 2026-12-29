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
  "右の球の符号を変え、試験電荷を力がゼロの点へ動かそう。次に右と上へ少しずらし、それぞれの瞬間の力を調べよう。どちらで元の位置に戻る向きの力が働くだろう。",
  "つり合い点から右の球までの距離は左までの 2 倍。直線上のずれには元に戻す力が働き、線に垂直なずれには両方の力が外向きの成分を持つ。力がゼロでも安定とは限らない。",
  [240,160,-1,0],[["sign"],["probe",190,120],["right"],["up"]],([x,y,s,test],u)=>{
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
    u.drag("probe","探針",x,y,(a,b)=>[5*rnd(a/5,29,67),5*rnd(b/5,13,35),s,0]);
    u.tap("sign","右球の極性を反転",390,57,()=>[x,y,-s,0]);
    W(237,212,"q = +1 μC",gold);
    let read="F = "+f(m)+" N";
    if(u.final){
      for(const [n,c,key,a,b] of [[1,blue,"right",x+20,y],[2,violet,"up",x,y-20]]){
        u.btn(key,n===1?"右へ 4 mm ずらす":"上へ 4 mm ずらす",stable&&!(test&n)?()=>[x,y,s,test|n]:null);
        if(test&n){
          const [fx,fy]=force(a,b),r=43/Math.hypot(fx,fy);
          C(a,b,6,c);A(a,b,a+r*fx,b+r*fy,c,4);
          read+=n===1?"   Δx →    Fₓ = "+f(fx)+" N":"   Δy ↑    Fᵧ ↑ = "+f(-fy)+" N";
        }
      }
    }
    return [stable&&test===3,read,stable?"力の向きとずらした向きを比べよう。どちらも同じつり合い点から調べる。":
      s<0?"まず二つの力の水平成分の向きを確かめよう。":"合力の矢印が短くなる位置に動かそう。"];
  });

lab("ohms","電流調整板を組む",
  "フィラメントは 2 Ω で一定。前の回路の電源を 10 V に戻そう。抵抗のバイパスだけを変え、フィラメントの電力を 2 W に保とう。",
  "直列の電流は共通。ランプは 1 A で 2 W になるので、合成抵抗にランプも含める。",
  [0,0,10],[["r0"],["voltage",292,218]],([m,on,v],u)=>{
    let r=2;
    R(54,66,375,125,"none",dim);battery(54,121,v+" V");
    [2,3,5].forEach((ohm,i)=>{
      const a=132+109*i,open=m>>i&1;
      if(open)r+=ohm;
      for(const end of [a-42,a+42])C(end,66,4,open?gold:mint);
      P([[a-42,66],[a-42,117],[a+42,117],[a+42,66]],open?gold:steel);
      part(a,117,ohm+" Ω",open?gold:dim);
      L(a-29,66,a+29,66,bg,6);L(a-29,66,a+29,open?40:66,open?dim:mint,3);
      socket(a-29,66,dim,5);socket(a+29,66,dim,5);
      if(on&&open)for(const x of [a-42,a+42])A(x,x<a?79:103,x,x<a?103:79,gold,2);
      u.tap("r"+i,ohm+" Ω",a,66,()=>[m^(1<<i),on,v]);
    });
    const i=on*v/r,p=2*i*i;
    bulb(429,130,!!on,p>2?red:gold);W(377,151,"2 Ω");
    L(178,191,244,191,bg,6);L(178,191,244,on?191:162,gold,4);
    u.tap("power","主スイッチ",244,191,()=>[m,1-on,v]);
    R(85,211,294,14,bg,steel);
    L(92,218,372,218,steel,4);
    W(54,217,"5 V",dim,13);W(418,217,"12 V",dim,13);
    socket(178,191,gold);
    for(let n=0;n<=7;n++)L(92+40*n,213,92+40*n,223,dim);
    u.drag("voltage","電源電圧",92+(v-5)*40,218,x=>[m,on,5+rnd((x-92)/40,0,7)]);
    return [v===10&&p===2,"I = "+f(i)+" A   ·   P = "+f(p)+" W",v!==10?"今度は 10 V に戻し、抵抗で電力を調節しよう。":!on?"主スイッチを閉じて電力を確認しよう。":p>2?"電流が大きい。短絡中の抵抗を確認しよう。":"ランプの I²R から必要な電流を求めよう。"];
  });

lab("iv-measurement","測定リードをつなぎ直す",
  "直列につないだ計器はそのままで、テスターの端子を移し、8 Ω の抵抗の電圧と電流を正の値で同時に測ろう。",
  "電流計は直列の隙間に、電圧計は抵抗の両端に接続する。電圧計を直列にすると電流が流れない。",
  [0,2,0],[["minus",392,100]],([p,n,a],u)=>{
    const xs=[94,220,392],v=a?[12,8,0]:[12,12,12];
    R(50,100,385,107,"none",dim);battery(50,150,"12 V");
    part(157,100,"4 Ω");part(307,100,"8 Ω",mint);
    R(259,186,82,42,bg,steel);
    L(360,188,360,226,steel,7);
    part(300,207,a?"A":"V",blue);
    u.tap("meter","直列計器の切替",360,207,()=>[p,n,1-a]);
    xs.forEach(q=>socket(q,100,ink,8));
    for(const [k,i,c,h] of [["plus",p,red,36],["minus",n,dim,72]]){
      const x=i<0?42:xs[i];
      if(i>=0){
        L(x,h,x,100,ink,3);C(x,100,3,c);
        L(x-9,h+13,x+9,h+13,c,4);
      }else C(x,h,14,bg,c,2);
      L(x,h+2,x,h+11,c,8);
      u.drag(k,k==="plus"?"赤端子":"黒端子",x,h,(q,t)=>{
        const j=xs.findIndex(z=>Math.abs(z-q)<=34&&Math.abs(t-100)<=42);
        return k==="plus"?[j,n,a]:[p,j,a];
      });
    }
    const d=p<0||n<0?null:v[p]-v[n],reading=d===null?"—":d+" V";
    R(150,140,146,35,bg,d===null?steel:d>0?mint:dim);
    W(223,158,"ΔV = "+reading,d>0?mint:dim);
    return [a===1&&d===8,"I = "+a+" A   ·   ΔV = "+reading,d===null?"端子が差し込まれていない。左上のプローブを白い丸穴に移そう。":!a?"直列の計器が電流を止めていないか調べよう。":d<0?"端子の極性を入れ替えよう。":"4 Ω の電圧降下を含めないように。"];
  });

lab("closed-circuit-emf","縦軸の切片を復元",
  "前の測定値を引き継ぐ。負荷の電流を変えて測定し直し、最後の 2 点を 1 A 以上離そう。左の切片を動かして直線を 2 点に通そう。",
  "端子電圧を電流ゼロまで外挿すると起電力が分かり、傾きは内部抵抗の負の値となる。",
  [1,4,0,0],[["load",160,196],["save"],["fit",80,60]],([i,b,j,k],u)=>{
    const v=q=>8-1.5*q,p=q=>[80+160*q,156-12*v(q)];
    cart(80,24,422,156);W(48,32,"V");W(445,157,"A");
    ticks(80,156,432,156,11,2);ticks(80,156,80,24,11,2);
    for(const y of [4,8])W(44,156-12*y,y,dim,13);
    for(const n of [0,1,2])W(80+160*n,174,n,dim,13);
    if(k){const end=Math.max(j,k),slope=(v(k)-b)/k,last=Math.min(end,slope>0?(12-b)/slope:slope<0?-b/slope:end);L(80,156-b*12,80+160*last,156-12*(b+slope*last),gold,2);}
    for(const q of [j,k])if(q)C(...p(q),6,mint);
    C(...p(i),8,"none",blue);
    R(154,188,252,17,bg,steel);
    for(let n=0;n<=6;n++)L(160+40*n,191,160+40*n,201,dim);
    L(160,196,400,196,steel,3);
    for(const q of [j,k])if(q)C(80+160*q,215,4,mint);
    R(13,184,116,44,bg,steel);S(24,206,118,206,8,6,gold);
    L(24+94*(2-i)/1.5,189,24+94*(2-i)/1.5,206,mint,4);
    u.drag("fit","電流ゼロの切片",80,156-b*12,(x,y)=>[i,rnd((156-y)/12,2,11),j,k]);
    u.drag("load","負荷電流",80+160*i,196,x=>[rnd((x-80)/40,2,8)/4,b,j,k]);
    u.btn("save","電圧を記録",()=>[i,b,k,i]);
    return [j>0&&Math.abs(j-k)>=1&&b===8,"I = "+i+" A   ·   V = "+f(v(i),3)+" V   ·   ε = "+b+" V",!j||Math.abs(j-k)<1?"負荷を大小に変えて十分離れた二点を記録しよう。":"最後の点を支点に直線を動かそう。"];
  });

lab("resistors","分流を調べて箱の中の回路を再現しよう",
  "先ほどの測定値を基に三つの可変抵抗を調整し、箱の中の回路を再現します。18 V をかけて、全電流、各枝の電流、並列部分の電圧が元の回路と一致するか確かめます。紫色は元の記録です。調整時には電源が切れます。",
  "上下の枝にはともに 6 V がかかり、電流の合計は 3 A です。直列の A には残りの 12 V がかかります。各部分の電圧をそこに流れる電流で割ると、A、B、C の抵抗は順に 4、3、6 Ω と求まります。",
  [0,0,5,5,5,0],[["slideA",146,85],["slideB",322,34],["slideC",358,197],["compare"]],([loc,mask,a,b,c,test],u)=>{
    const sites=[[141,178],[91,118],[258,66],[258,165]],ids="ABC";
    const parallel=b*c/(b+c),I=18/(a+parallel),V=parallel*I,amps=[I,V/b,V/c];
    const observed=[3,2,1],numbers=observed.map((v,i)=>mask&(1<<i)?v+" A":"—");
    const evidence=ids[0]+" "+numbers[0]+" · B "+numbers[1]+" · C "+numbers[2]+" · U∥ 6 V";
    // Same conductor layout on the sealed reference and on the adjustable copy.
    // The supply switch opens while the sliders move.
    P([[42,159],[42,118],[232,118]],dim,3);
    R(232,66,204,99,"none",dim,2);
    P([[436,118],[462,118],[462,221],[42,221],[42,179]],dim,3);
    L(27,159,57,159,red,3);L(34,179,50,179,blue,5);
    W(19,159,"+",red);W(19,179,"−",blue);W(79,170,"18 V",ink);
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
      // The Hall clamp closes around a single wire. It measures only at
      // the release point and never interrupts or reconnects the network.
      const [x,y]=sites[loc];
      R(x-11,y+9,22,27,steel,gold,4);
      P(path(32,t=>at(x,y,17,tau*(.8+.9*t))),gold,6);
      C(x,y+21,4,gold);
      u.drag("clamp","直流クランプメーター",x,y+21,(a,b)=>{
        const n=sites.findIndex(([p,q],i)=>i&&Math.hypot(a-p,Math.max(0,Math.abs(b-q-10)-11))<=25);
        return [Math.max(0,n),n<0?mask:mask|(1<<(n-1)),5,5,5,0];
      });
      return [false,evidence,""];
    }
    // The three sliders are real resistances. No guessed branch current
    // is ever presented as a measurement.
    for(const [i,[x,y]] of pieces.entries()){
      const r=[a,b,c][i],z=[85,34,197][i],start=x-54,p=start+12*(r-1);
      part(x,y,ids[i]+"   "+r+" Ω",gold,92);
      L(start,z,start+108,z,steel,6);
      for(let j=0;j<10;j++)L(start+12*j,z-5,start+12*j,z+5,dim,1.4);
      R(p-5,z-7,10,14,gold,bg,2);
      W(i?231:164,i?z:53,ids[i]+"  "+numbers[i],violet,15);
      u.drag("slide"+ids[i],ids[i]+" Ω",p,z,t=>{
        const resistances=[a,b,c],n=rnd((t-start)/12+1,1,10);
        resistances[i]=n;
        return [loc,mask,...resistances,r===n?test:0];
      });
    }
    W(164,20,"U∥ 6 V",violet);
    W(336,116,test?"U∥ "+f(V)+" V":"U∥  —",mint);
    L(123,221,158,221,test?mint:bg,5);
    L(123,221,158,test?221:199,test?mint:gold,3);
    for(const x of [123,158])socket(x,221,gold,4);
    R(131,181,22,22,test?mint:steel,dim,6);
    u.tap("compare","通電して比較",142,192,test?null:()=>[loc,mask,a,b,c,1]);
    const matched=amps.every((i,j)=>Math.abs(i-observed[j])<1e-6)&&Math.abs(V-6)<1e-6;
    const actual="A/B/C  "+amps.map(i=>f(i)).join(" / ")+" A · U∥ "+f(V)+" V";
    return [!!test&&matched,test?actual:evidence+" · "+[a,b,c].join(" / ")+" Ω",
      !test?"A の電圧降下は電源電圧から並列部分の電圧を引いた値です。片方の枝の電流が不明なら、全電流からもう一方の電流を引いてみます。":
      Math.abs(I-3)>.001?"まず A にかかる電圧を調べます。電流はすべて A を通ってから二つに分かれます。":
      Math.abs(V-6)>.001?"全電流は同じでも並列部分の電圧が違います。直列の A にかかる電圧が元と同じか確かめます。":"合成抵抗は合っていますが、電流の分かれ方が違います。抵抗の小さい枝により多くの電流が流れます。"];
  });

lab("capacitor","フラッシュの予備充電",
  "接点を切り替えて一秒ずつ進める。空の 1 mF を 1 kΩ で 8 V 以上に充電し、2 kΩ で放電後、切り離して 5.1～5.4 V を保つ。",
  "充放電の速さはそれぞれの RC で決まる。回路を開くと理想コンデンサーの電圧は保たれる。",
  [0,0,0],[["c1"],["sec"],["sec"],["c2"],["sec"],["c0"]],([v,m,h],u)=>{
    [240,82,398].forEach((x,i)=>{
      W(x,23,["OFF","10 V · 1 kΩ","0 V · 2 kΩ"][i],m===i?mint:dim);
      u.tap("c"+i,["開放","充電","放電"][i],x,59,()=>[v,i,h]);
    });
    P([[82,59],[43,59],[43,173],[181,173]],m===1?gold:steel,2);
    P([[398,59],[439,59],[439,173],[299,173]],m===2?blue:steel,2);
    battery(43,125,"");
    for(const [x,c] of [[43,gold],[439,blue]]){
      L(x,63,x,100,bg,6);
      S(x,63,x,100,5,6,c);
    }
    socket(240,119,mint);
    L(240,119,[240,82,398][m],m?59:80,mint,4);
    L(240,119,240,148);L(181,148,299,148,red,5);L(181,173,299,173,blue,5);
    for(let j=0;j<Math.round(v);j++){
      C(187+j*11.6,155,2.7,red);C(187+j*11.6,166,2.7,blue);
    }
    bar(104,211,272,v/10);
    ticks(104,223,376,223,10);
    L(104+27.2*h,201,104+27.2*h,222,gold,2);W(361,151,"1 mF",dim);
    const q=m===1?10-(10-v)/Math.E:v*Math.exp(-.5);
    u.btn("sec","一秒進める",m?()=>[q,m,Math.max(h,q)]:null);
    return [m===0&&h>=8&&v>=5.1&&v<=5.4,"V = "+f(v)+" V   ·   Vₘₐₓ = "+f(h)+" V",h<8?"左の電源につなぎ、一秒ごとの増加を見よう。":v>5.4?"右側の放電経路に移ろう。":"保持電圧を確認し、必要なら再充電。"];
  });

lab("wheatstone","ブリッジの未知抵抗カートリッジ",
  "今つないだカートリッジを使う。左下の抵抗を調整して針をゼロに戻し、ラベルを動かして右下の抵抗値を記入し、検流計を押して確かめよう。右下の値は元と同じかな？",
  "針がゼロなら両方の中点は等電位。2回のつり合いで、それぞれ右上と左下の抵抗値の積を左上の 6 Ω で割る。結果を比べれば、交換時に右下の抵抗値が変わったかどうかが分かる。",
  [2,0,0,0,0],[["trim",114,201],["tag",394,201],["check"]],([r,pack,pred,tag,checked],u)=>{
    // A high-impedance bridge detector measures V(left) - V(right).
    // The two opaque cassettes have the same standard arm and different
    // resistors underneath. A prediction is recorded before closing the circuit.
    const first=!u.phase,preview=u.phase===1,connected=first||!!pack;
    const top=first?4:8,x=pack===1?6:4;
    const delta=q=>6*q/(6+q)-6*x/(top+x);
    const d=delta(r),nullAt=top*r===6*x,old=u.prior[0]?.[0],forecast=pack&&8*pred===4*old;
    const volts=z=>(z>1e-9?"+":"")+f(z,3)+" V";
    const v=connected?volts(d):"—",name=first?"I":pack===1?"II A":pack===2?"II B":"II";
    const tint=!connected?dim:nullAt?mint:Math.abs(d)>.6?red:gold;
    P([[170,20],[29,92],[170,164],[311,92]],dim,3,"none",true);
    for(const [a,b,value,c] of [[99,56,6,ink],[241,56,top,blue],[99,128,r,gold],[241,128,checked&&nullAt&&tag===x?x:"?",violet]])part(a,b,value+" Ω",c,76);
    W(109,19,"+6 V",red);W(113,164,"0 V",blue);
    L(29,92,311,92,steel,3);
    for(const p of [[170,20],[29,92],[170,164],[311,92]])socket(...p,dim,5);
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
    W(401,90,"I    4 × "+(first?nullAt?r:"—":old),ink,16);
    W(401,117,"II   8 × "+(first?"—":r),blue,16);
    W(401,143,pack?"ΔV₀ "+volts(delta(pred)):first?"Ω × Ω":"—",pack?gold:dim,14);

    // The two records show the products before division by the same 6 Ω arm.
    R(23,187,243,28,bg,steel,6);L(30,201,246,201,steel,5);
    for(let j=0;j<=18;j++){
      const a=30+12*j;
      L(a,201-(j%2?4:8),a,201+(j%2?4:8),dim,1.5);
      if(j%6===0)W(a,228,1+j/2,dim,14);
    }
    u.drag("trim","左下の抵抗",30+24*(r-1),201,a=>{
      const q=1+rnd((a-30)/12,0,18)/2;
      return preview&&q!==r?[q,0,0,0,0]:[q,pack,pred,tag,q===r?checked:0];
    });
    if(preview){
      R(282,187,177,31,steel,bg,8);
      L(306,201,430,201,bg,8);
      for(const a of [306,368,430])socket(a,201,blue,6);
      W(306,173,"A",blue);W(430,173,"B",blue);
      u.drag("lock","A か B を接続",pack===1?306:pack===2?430:368,201,a=>{
        const pick=a<337?1:a>399?2:0;
        return [r,pick,pick?r:0,0,0];
      });
    }else if(u.final){
      R(277,187,194,28,bg,violet,7);
      for(let j=0;j<=10;j++){
        const a=286+18*j;
        L(a,195,a,207,j?violet:dim,1.5);
        if(!(j%2))W(a,228,j||"?",j?violet:dim,13);
      }
      W(280,164,"X = "+(tag||"?")+" Ω",violet,15);
      u.drag("tag","抵抗値ラベル",286+18*tag,201,a=>[r,pack,pred,rnd((a-286)/18,0,10),0]);
      C(170,134,14,bg,checked&&tag===x&&nullAt?mint:steel);
      u.tap("check","検流計で確認",170,134,()=>[r,pack,pred,tag,1]);
    }else{
      W(370,195,"Rₓ = ?",violet,20);
      W(370,220,"ΔV = Vₗ − Vᵣ",dim,16);
    }
    const trial="   ·   "+name+"   ΔV = "+v;
    const won=!!checked&&nullAt&&6*tag===top*r;
    const status=preview&&pack&&!forecast?"元の比と不一致":checked&&!nullAt?"針がゼロ以外":checked&&tag!==x?"ラベルを再確認":"";
    const readout="R = "+r+" Ω"+trial+(u.final?"   ·   X = "+(tag||"?")+" Ω   ·   事前設定 "+pred+" Ω  "+volts(delta(pred)):"")+(status?"   ·   "+status:"");
    return [won,readout,!nullAt?d>0?"左の中点の電位が高い。左下の抵抗にかかる電圧を下げてみよう。":"左の中点の電位が低い。左下の抵抗にかかる電圧を上げてみよう。":
      "右の2行はそれぞれ右上と左下の抵抗値の積。両方を左上の 6 Ω で割ると、それぞれの右下の抵抗値が求まる。"];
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
  "最初の偏向はそのままにしよう。2 番目のスリットを戻し、後半の偏向を調節して電子線を通す。電場を出た後の到達点を右の検出器で予想しよう。",
  "二つの電場を通る時間は同じ。逆向きで同じ強さの偏向では鉛直速度がゼロになるだけで、変位は残る。元の高さに戻った電子には下向きの速度が残り、電場の外を接線方向に直進する。",
  [0,0,0,0],[["gate"],["b",256,210],["spot3"]],([a,b,open,j],u)=>{
    const {time,event,at,slope,point,hit}=electronFlight(a,b,open,j);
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
    if(!u.final)u.drag("a","第一段の偏向",104,60-a,(x,h)=>[10*rnd((60-h)/10,-2,4),b,open,0]);
    u.drag("b","第二段の偏向",256,120-b,(x,h)=>[a,10*rnd((120-h)/10,-10,10),open,0]);
    u.tap("gate",open?"第 2 スリットを戻す":"第 2 スリットを外す",332,25,()=>[a,b,1-open,0]);
    R(400,27,16,186,steel,dim);
    ticks(395,30,395,210,18,3);
    L(408,27,408,213,dim,2);
    for(let k=1;k<=3;k++){
      C(408,k*60,9,"none",k===j?gold:dim,2);
      W(426,k*60,k,k===j?gold:ink,14);
      u.tap("spot"+k,["","上を予測","中央を予測","下を予測"][k],448,k*60,()=>[a,b,open,k]);
    }
    P(path(56,r=>point(r*time)),mint,3);
    C(...point(u.t*time),5,mint);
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
  "先ほど切り離した電球のフィラメントが切れました。点灯中の電球の電流を基に、予備の電球を金色のソケットにドラッグします。両方が点灯し、全電流が 1 A になるようにします。交換する枝は自動的に切り離されます。",
  "並列の電球にはどちらも 6 V がかかります。1 A から点灯中の枝の電流を引くと、新しい電球に必要な電流が求まります。どちらの電球を切り離したかによって、選ぶべき予備の電球の抵抗も変わります。",
  [0,7,0,-1,0,0],[["spare1",156,132]],([route,m,both,j,installed,miss],u)=>{
    // Bits 1 and 4 are the lamps. Bit 2 is the failed low-resistance branch.
    // The continuity tester isolates one path without changing any switch.
    const X=[156,278,400],spares=[6,8,12,18],Rnew=spares[j];
    const empty=m===1?2:0,mask=installed?5:m,short=!!(mask&2),live=!short&&u.phase>0;
    const current=i=>live&&(mask&(1<<i))?6/(installed&&empty===i?Rnew:i?24:12):0;
    const amps=current(0)+current(2),left=m===1?.5:.25;
    L(56,30,400,30,dim,3);L(56,176,400,176,dim,3);
    if(route>0&&!u.phase){
      const x=X[route-1];P([[56,30],[x,30],[x,176],[56,176]],route===2?mint:gold,4);
    }
    L(56,30,56,54);L(56,84,56,176);
    L(56,84,live?56:33,54,live?mint:red,4);
    for(const y of [54,84])C(56,y,4,gold);
    L(56,119,56,135,bg,10);
    L(40,119,72,119,red,3);L(47,135,65,135,blue,5);
    W(31,119,"+",red,15);W(31,135,"−",blue,15);
    W(96,127,"6 V",ink,15);
    R(11,57,13,24,steel);C(17.5,69,5,live?mint:red);
    X.forEach((x,i)=>{
      const on=mask&(1<<i);
      L(x,30,x,50);L(x,89,x,176);L(x,50,on?x:x+26,89,on?mint:gold,4);
      for(const y of [30,176])socket(x,y,dim,5);
      for(const y of [50,89])C(x,y,4,gold);
      W(x-31,68,"S"+(i+1),ink,15);
      if(i===1){
        L(x,112,x,151,steel,9);L(x,112,x,151,ink,3);
        if(route===2)W(320,131,"≈0 Ω",violet,14);
      }else{
        const out=u.final&&empty===i&&!installed;
        L(x,113,x,151,bg,8);
        if(out)C(x,132,18,bg,dim);
        else bulb(x,132,!!current(i),gold);
        if(u.final&&empty===i)C(x,132,21,"none",gold,3);
        for(const y of [111,153])L(x-9,y,x+9,y,dim,3);
        const known=!u.phase&&route===i+1;
        W(x+47,132,installed&&empty===i?Rnew+" Ω":known?(i?"24 Ω":"12 Ω"):i?"B":"A",known?mint:ink,14);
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
    // The disconnected socket depends on the learner's previous choice.
    // A different surviving lamp requires a different replacement.
    spares.forEach((v,i)=>{
      const x=59+112*i,inUse=installed&&i===j;
      R(x-23,191,93,37,bg,inUse?gold:steel,8);
      if(!inUse){C(x,206,10,steel,dim);R(x-5,214,10,6,gold);}
      W(x+39,210,v+" Ω",inUse?gold:ink,15);
      const target=inUse?[x,210]:[X[empty],132],p=inUse?[X[empty],132]:[x,210];
      u.drag("spare"+i,(inUse?"電球を外す":"予備の電球")+" "+v+" Ω",...p,(a,b)=>{
        if(Math.hypot(a-target[0],b-target[1])>35)return [route,m,both,j,installed,1];
        return [route,m,both,inUse?-1:i,inUse?0:1,0];
      });
    });
    const chosen=installed?" · "+Rnew+" Ω":"";
    return [installed&&Math.abs(amps-1)<1e-6,(empty?"A   ":"B   ")+left+" A"+chosen+" · I = "+f(amps,3)+" A"+(miss?" · "+"ソケットか元の置き場所に合わせます":""),
      !installed?"まず目標の全電流から点灯中の枝の電流を引き、その差で 6 V を割ってみます。":
      amps>1?"新しい電球に電流が流れすぎています。抵抗の大きい予備の電球を金色のソケットに直接ドラッグしてみます。":"全電流が足りません。新しい電球に同じ 6 V がかかるなら、どの抵抗を選ぶともっと電流が流れますか。"];
  });

lab("kirchhoff","二つの節点の収支",
  "外側の電流は固定する。5 A と 3 A の枝を押すと向きが反転する。下の矢印をゼロの反対側まで動かすと逆向きに流れる。両端で電荷がたまらないようにしよう。",
  "各節点で流入と流出は等しい。中央の電流は左では流出、右では流入になる。",
  [-1,-1,0],[["b"],["flow",176,169]],([a,b,c],u)=>{
    const total=5*a+3*b+c,left=6-total;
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
      if(i)A(240-10*i,y,240+10*i,y,i>0?mint:gold,4);
      W(239,y-23,Math.abs(i)+" A",i?ink:dim);
    }
    u.tap("a","5 A を反転",324,55,()=>[-a,b,c]);
    u.tap("b","3 A を反転",324,112,()=>[a,-b,c]);
    for(let j=-12;j<=12;j++)L(240+8*j,169-(j%4?4:8),240+8*j,169+(j%4?4:8),dim,1.5);
    u.drag("flow","微調整用の電流を変える",240+8*c*4,169,x=>[a,b,rnd((x-240)/8,-12,12)/4]);
    return [!left,"I → = "+total+" A    ·    ΔQ₁ = "+left+" C    ΔQ₂ = "+(-left)+" C",
      "節点を 3 本の枝が結んでいる。左から右へ毎秒渡せる電荷を先に求め、打ち消し合う矢印を探そう。"];
  });

lab("meter-loading","二つの電圧計の値が同じなら、正しく測れた？",
  "A（3 kΩ）と B（12 kΩ）を別々につないだときの値から、開放電圧を誤差 0.2 V 以内で推定します。3 台目の内部抵抗は測定レンジ 1 V あたり 2 kΩ です。レンジを選んでからつなぎ、目盛を振り切らずに針が半分を超え、開放電圧からの低下が 5% 未満になるようにします。",
  "並列につないだとき、2 台は同じ端子電圧を測っています。単独でつなぐと、A には 2 mA、B には約 0.667 mA が流れます。ここから電源の内部抵抗は 1.5 kΩ、開放電圧は 9 V と求まります。15 V レンジなら内部抵抗は 30 kΩ で、指示値は約 8.57 V です。",
  [3,0,7,4,0],[["estimate",138,136],["scale",344,184],["probe"]],([m,mask,guess,j,test],u)=>{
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
    if(!u.final){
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
    const ranges=[5,10,15,20,30,50],range=ranges[j],r=2*range,v=volts(r),ratio=v/range;
    const match=Math.abs(guess-emf)<=.2,accurate=(emf-v)/emf<.05;
    R(15,13,242,216,bg,steel,9);
    for(const [txt,y] of [["A   3 kΩ",35],["B   12 kΩ",63]]){
      W(78,y,txt,violet);W(198,y,fmt(y===35?A0:B0),violet);
    }
    L(31,83,241,83,steel);
    W(137,106,"U₀ "+(test&&guess===emf?"=":"?")+"   "+fmt(guess),gold);
    L(38,136,238,136,steel,5);ticks(38,136,238,136,20,2);
    for(const v of [4,6,8,10,12,14])W(38+20*(v-4),160,v,dim,14);
    const hx=38+20*(guess-4);
    R(hx-6,127,12,18,gold,bg,2);
    u.drag("estimate","開放電圧の推定値",hx,136,x=>{
      const g=4+rnd((x-38)/10,0,20)/2;
      return [0,mask,g,j,g===guess?test:0];
    });
    L(31,207,85,207,red,3);L(174,207,271,207,dim,3);
    L(85,207,174,test?207:181,test?mint:gold,4);
    for(const x of [85,174])socket(x,207,dim,6);
    u.tap("probe",test?"テスト棒を離す":"3 台目をつなぐ",130,test?207:194,()=>[0,mask,guess,j,1-test]);
    const read=!test?"—":ratio>1?"> "+range+" V":fmt(v);
    meter(362,79,64,test?ratio:null,read);
    W(286,117,"0",dim,14);W(442,117,range+" V",ink,14);
    W(362,157,r+" kΩ",mint,15);
    L(276,184,446,184,steel,5);
    ranges.forEach((v,i)=>{
      C(276+34*i,184,5,j===i?gold:dim);
      W(276+34*i,213,v,j===i?gold:ink,15);
    });
    u.drag("scale","3 台目の測定レンジ",276+34*j,184,x=>{
      const next=rnd((x-276)/34,0,5);
      return [0,mask,guess,next,next===j?test:0];
    });
    const result=test?(ratio>1?"レンジ超過":read+" · "+f(100*ratio,1)+"%")+(match?"":" · "+"開放電圧の推定値を見直そう"):"—";
    return [test&&match&&accurate&&ratio>.5&&ratio<=1,(test&&match?"U₀ = ":"U₀ ? ")+fmt(guess)+" · "+range+" V / "+r+" kΩ · "+result,
      !test||!match?"各電圧計に流れる電流を U/R で求めます。端子電圧の差を電流の差の大きさで割ると電源の内部抵抗が求まります。内部での電圧降下を端子電圧に足してみます。":
      ratio>1?"測定範囲を超えました。レンジを上げて、指示値と開放電圧の推定値を比べます。":
      !accurate?"電圧計の内部抵抗がまだ小さく、つなぐだけで端子電圧が 5% 以上低下しています。":"負荷による影響は小さいものの、針が目盛の半分を超えていません。両方の条件を満たすレンジを探します。"];
  });

lab("electrostatic-shield","センサーを空洞に収める",
  "二つのプローブを閉じた導体の中に入れよう。正電荷を外に置いて電場を調べ、反対側へ移してもう一度調べよう。両方とも 2 か所で電場ゼロが必要だ。カバーや扉を動かすと記録は消える。",
  "閉じた導体の電荷のない空洞では静電平衡時の電場はゼロ。電荷も入れるとこの保証はない。",
  [200,87,0,0,0],[["box",300,84],["seal"],["inspect"],["source"],["inspect"]],([x,y,m,k,h],u)=>{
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
    C(source,121,12,red);W(source,121,"+",bg);
    for(const [a,b] of [[229,119],[370,163]]){C(a,b,10,inside(a,b)&&m&&!q?mint:gold);W(a,b+23,"E");}
    u.drag("box","導体を移動",x,y-61,(a,b)=>[rnd(a,137,353),rnd(b+61,78,159),m,k,0]);
    u.tap("seal","扉を開閉",x+76,y-61,()=>[x,y,1-m,k,0]);
    u.btn("source","正電荷を反対側へ",()=>[x,y,m,1-k,h]);
    u.btn("inspect","電場を調べる",n===2&&m&&!q?()=>[x,y,m,k,h|(1<<k)]:null);
    return [h===3,"E = 0   ·   "+(m&&!q?n:0)+"/2    "+(h&1?"L ✓":"L –")+"    "+(h&2?"R ✓":"R –"),q?"正電荷をどちらの壁からも離そう。左右の電荷位置が両方とも外になるようにカバーを動かそう。":m&&n===2?"電場を記録し、電荷を反対側にしてもう一度測ろう。":"両方の点を壁から離し、閉じて確認しよう。"];
  });

lab("rl-transient","コイルの逆電圧と残留電流",
  "通電時間と追加抵抗を設定し、切替器を押そう。切り替え時の電流は 0.80〜0.90 A、逆電圧の大きさは 10.5 V 以下、0.1 s 後の電流は 0.27 A 以下とする。",
  "電流は瞬時に変われなくても、コイルの電圧はすぐに反転できる。切り替え時の逆電圧の大きさは I₀R で、その後の電流は I₀ exp(−Rt/L) に従って減衰する。環流経路の合成抵抗 R を増やすほど電流は早く減るが、瞬間的な逆電圧も大きくなる。",
  [25,0,0,0,0,0,0],[["extra",134,211],["dt",358,149],["shunt"]],([tick,r,last,hold,total,voltage,residual],u)=>{
    // A trigger starts a fresh charge from zero, changes the circuit at the
    // selected delay, then captures both sides of that edge and the 100 ms tail.
    const rise=n=>1-Math.exp(-n/10),i=rise(tick);
    const captured=last===tick&&total===10+r,old=!!last&&!captured;
    const initial=hold>=.8&&hold<=.9,peak=-voltage<=10.5,tail=residual<=.27;
    const ok=captured&&initial&&peak&&tail;
    const shift=(t,q)=>[t,q,last,hold,total,voltage,residual];
    const edge=(10+r)*i;
    u.tap("shunt","切り替えて記録",114,34,()=>[tick,r,tick,i,10+r,-edge,i*Math.exp(-(10+r)*.1)]);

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
    W(285,22,"I / A",ink,15);W(396,22,"I₀ = "+f(i,3),mint,15);
    if(u.final){
      R(258,y(.9),150,9.9,"#1c4849","none",1);
      L(258,y(.27),458,y(.27),gold,1,true);
    }
    for(let n=0;n<=40;n+=5)L(x(n),36,x(n),135,steel,1,true);
    L(258,36,258,135,dim,1.6);L(258,135,458,135,dim,1.6);
    if(last){
      const c=old?dim:!tail&&u.final?red:gold;
      P(path(36,z=>[x(last+10*z),y(hold*Math.exp(-total*z*.1))]),c,old?1.5:3);
      C(x(last+10),y(residual),4,c);
      L(x(last+10),y(residual),x(last+10),135,c,1,true);
    }
    P(path(48,z=>[x(tick*z),y(rise(tick*z))]),mint,3);
    L(x(tick),y(i),x(tick),149,mint,1.6,true);
    C(x(tick),y(i),4,mint);
    L(x(5),149,x(30),149,steel,5);
    for(let n=5;n<=30;n++)L(x(n),149-(n%5?3:6),x(n),155,dim,1);
    W(354,183,"t = "+f(tick/100)+" s",ink,16);
    u.drag("dt","通電時間",x(tick),149,a=>shift(rnd((a-258)/5,5,30),r));
    if(u.final){
      R(56,198,360,26,bg,steel,7);L(66,211,406,211,steel,4);
      for(let j=0;j<=20;j++)L(66+17*j,211-(j%2?3:7),66+17*j,211+(j%2?3:7),dim,1.6);
      W(28,211,"0 Ω",dim,15);W(445,211,"10 Ω",dim,15);
      u.drag("extra","環流経路の追加抵抗",66+34*r,211,a=>shift(tick,rnd((a-66)/17,0,20)/2));
    }else W(241,211,"ΔR = 0 Ω   ·   τ = L/R = 0.1 s",dim);
    const setup="t = "+f(tick/100)+" s   ΔR = "+r+" Ω";
    const record=f(voltage,3)+" V   ·   I₁ = "+f(residual,3)+" A";
    const status=!u.final||!captured||ok?"":last===u.prior[0]?.[2]&&total===10?"基準条件":!initial?"切替電流が範囲外":!peak?"逆電圧超過":"残留電流が多い";
    const reading=captured?setup+"   ·   I₀ = "+f(hold,3)+" A   Uₗ = +"+f(10*(1-hold),3)+" → "+record:
      setup+"   ·   I₀ = "+f(i,3)+" A"+(old?"   ·   前回 "+record:"");
    return [ok,reading+(status?"   ·   "+status:""),!captured?
      "グラフ下の通電時間を調整し、環流経路の抵抗を決めよう。切替器を押すと測定する。灰色の線は前回の減衰曲線。":
      !initial?"まず切り替える時刻を調整しよう。緑の帯が電流の目標範囲。":
      !peak?"切り替えた瞬間の電流は変わらず、逆電圧の大きさはその電流と環流経路の合成抵抗の積になる。":
      "残留電流と黄色の破線を比べよう。抵抗が大きいほど電流は早く減るが、切り替えた瞬間はどうなる？"];
  });

lab("diode-rectifier","ブリッジ整流器の故障表示灯",
  "負荷に下向きの電流を流すブリッジで、ダイオードが1本だけ逆向きになっている。まず A＋と B＋でどの段が負荷を迂回するか調べ、1本をタップして向きを直す。両方の半周期を再測定しよう。選び直すと前の1本は元に戻る。",
  "上段は負荷の上端へ、下段は負極へ電流を導く。短絡した段で1本だけ電流を逆に通すダイオードがある。修理後も両方の半周期を測り、負荷を流れる電流の向きがそろったことを確かめる。",
  [5,0,-1,-1,0],[["testB"],["testA"],["d1"],["testA"],["testB"]],([m,h,last,tag,archive],u)=>{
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
      u.tap("d"+j,"D"+(j+1),cx,cy,!u.final?()=>[m^(1<<j),0,-1,j,0]:!archive?null:
        ()=>selected?[archive,3,-1,-1,archive]:[archive^(1<<j),0,-1,j,archive]);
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
      u.tap(j?"testB":"testA",j?"B ＋":"A ＋",x,99,()=>[m,h|side,j,tag,u.final&&(h|side)===3&&!archive?m:archive]);
    }
    R(22,196,436,37,bg,steel,8);
    W(81,214,trial?"故障記録":"半周期試験",trial?gold:dim,15);
    W(284,214,trial?read(archive,3):read(m,h),ink,16);
    const log=(trial?"仮修理 D"+(tag+1)+"   ":"")+read(m,h)+(trial?"   ·   修理前 "+read(archive,3):"");
    return [!!trial&&ready,log,!archive?"2個の表示灯に A と B をそれぞれ正にしたときの結果が残る。光る線は直前に測った半周期の電流経路。":
      !trial?"短絡電流は正極から同じ段を横切る。先ほどの透明なブリッジと向きが逆なのはどの1本だろう？":
      h!==3?"下に残る修理前の記録と比べよう。向きを直すたびに両方の半周期を測り直す。":
      m===0||m===15?"短絡は消えたが、どちらの半周期も電流が流れない。同じ段のもう1本に注目しよう。":
      "短絡の表示灯に注目。電流は上段で入力端子から負荷に集まり、下段で負荷から左右の端子へ戻る。"];
  });

lab("semiconductor-led","二色の直列点灯",
  "60°C では各 LED の順方向電圧が 0.08 V 下がる。左の電源と下の直列抵抗を調整し、20°C でも 60°C でも電流を 9～12 mA に保とう。高温での抵抗の消費電力は 8 mW 以下とする。",
  "二つの LED を流れる電流は等しい。温度が上がると直列抵抗にかかる電圧が増え、電流も発熱も増す。電源電圧を下げれば抵抗の負担は減るが、低温時の明るさも確認しよう。",
  [0,100,50],[["supply",40,141],["limit",235,201]],([m,r,q],u)=>{
    // Use integer millivolts before dividing, including both temperature shifts.
    const i=m===3?(100*q-4400)/r:0,hot=m===3?(100*q-4240)/r:0,heat=hot*hot*r/1000;
    R(105,65,316,90,"none",dim);battery(105,106,q/10+" V");
    if(u.final){
      L(40,45,40,189,steel,5);
      for(let j=0;j<10;j++)L(34,45+j*16,46,45+j*16,dim);
      u.drag("supply","安定化電源",40,45+16*(55-q),(_,y)=>[m,r,rnd(55-(y-45)/16,46,55)]);
    }
    [195,335].forEach((a,j)=>{
      const c=j?mint:red,s=m&(1<<j)?1:-1;
      R(a-39,40,78,49,bg,c,19);
      L(a-39,65,a+39,65,dim,1.5);
      A(a-28*s,65,a+28*s,65,c,5);
      L(a+30*s,51,a+30*s,79,c,3);W(a,22,j?"2.4 V":"2 V",c);
      if(i)for(let n=0;n<2;n++)A(a+16*n,59,a+16*n+15,42,c,2);
      u.tap("led"+j,"LED "+(j+1),a,105,()=>[m^(1<<j),r,q]);
    });
    for(const [dx,val,c] of [[0,i,blue],[10,hot,gold]]){
      if(!u.final&&dx)continue;
      L(434+dx,156,434+dx,66,steel,6);
      if(val)L(434+dx,156,434+dx,156-Math.min(90,4.5*val),c,5);
    }
    part(255,155,r+" Ω",u.final&&heat>8?red:gold);
    if(u.phase){
      W(90,201,"20 Ω",dim,13);W(413,201,"100 Ω",dim,13);
      L(130,201,370,201,steel,5);
      for(let j=0;j<=16;j++)L(130+15*j,195,130+15*j,207,dim);
      u.drag("limit","制限抵抗",70+3*r,201,x=>[m,rnd((x-70)/15,4,20)*5,q]);
    }
    const reading="20°C  "+f(i)+" mA"+(u.final?"    60°C  "+f(hot)+" mA    Pᵣ = "+f(heat)+" mW":"");
    return [i>=9&&hot<=12&&heat<=8,reading,
      !i?"正極から負極へたどり、逆向きのランプを探そう。":
      heat>8?"抵抗の消費電力は電流と抵抗にかかる電圧の積。明るさを保ちながらこの電圧を下げられるかな。":
      "電源を固定し、抵抗を変えて二つの温度での電流を比べよう。先に範囲を外れるのはどちらかな。"];
  });

lab("oscilloscope","遅延回路で二つの音を分ける",
  "低音に周波数が2倍で振幅が半分の高音を加えた。複製信号 B は元の振幅の8割。右の円盤で角度を変えると遅延、半径を変えると利得が変わる。B の極性も反転できる。和出力 Σ と差出力 Δ に一音ずつ残し、ヘッドホンには低音だけを送ろう。",
  "低音の半周期だけ遅らせると、低音は逆位相になるが、高音はちょうど1周期遅れる。複製信号の振幅を元に戻すと、二つの音は別々の出力で打ち消される。複製信号の極性を反転すれば出力が入れ替わる。",
  [1,7,2,3,1,0],[["phase",394,176],["phonesD"]],([a,b,d,g,pol,jack],u)=>{
    const x=i=>40+50*i,y=i=>120-43*Math.sin(Math.PI*i/2);
    if(!u.final){
      R(16,20,448,210,bg,steel,12);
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
      }
      u.drag("cursorA","上の時間カーソル A",x(a),51,z=>[rnd((z-40)/50,0,8),b,d,g,pol,jack]);
      u.drag("cursorB","下の時間カーソル B",x(b),185,z=>[a,rnd((z-40)/50,0,8),d,g,pol,jack]);
      W(240,31,"1 ms / div",dim,14);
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
    for(let n=0;n<=8;n++)L(63+29*n,17,63+29*n,186,steel,1);
    L(54,101,303,101,dim,1);
    if(jack)P([[26,jack===1?57:146],[26,214],[95,214]],gold,3);
    for(const [j,s,c] of [[0,1,mint],[1,-1,violet]]){
      const h=57+j*89,on=jack===s;
      L(63,h,295,h,dim,1,true);
      P(path(160,t=>[63+232*t,h-13*channel(s,2*tau*t)]),c,2.6);
      W(26,h-29,j?"Δ":"Σ",c,18);
      C(26,h,15,bg,on?gold:c,3);
      u.tap(j?"phonesD":"phonesS",j?"ヘッドホンを差出力 Δ に接続":"ヘッドホンを和出力 Σ に接続",26,h,()=>[a,b,d,g,pol,s]);
    }
    P(path(20,v=>at(110,217,12,Math.PI*(1+v))),gold,3);
    for(const i of [-1,1])R(107+11*i,214,6,12,gold);
    W(146,217,jack===1?"Σ":jack===-1?"Δ":"—",gold,18);
    W(226,217,pol>0?"B +":"B −",violet,17);
    u.tap("polarity","複製信号の配線を反転",268,217,()=>[a,b,d,g,-pol,jack]);
    const q=(n,r)=>at(394,114,r,n*tau/16-Math.PI/2),radius=12+10*g;
    for(let j=6;j>=1;j--)C(394,114,12+10*j,"none",j===g?violet:steel,1.5);
    for(let j=0;j<16;j++)L(...q(j,65),...q(j,72),dim,j%4?1:3);
    L(394,114,...q(d,radius),blue,3);C(394,114,4,blue);
    W(394,18,"T = "+T+" ms",mint);W(394,216,"G × "+g/4,violet);
    u.drag("phase","角度で遅延、半径で利得を調整",...q(d,radius),(x,y)=>
      [a,b,(Math.round(Math.atan2(x-394,114-y)*16/tau)+16)%16,rnd((Math.hypot(x-394,y-114)-12)/10,1,6),pol,jack]);
    const pair=j=>f(lows[j])+" / "+f(highs[j]);
    return [!!jack&&clean(jack===1?0:1),"Δt "+f(T*d/16)+" ms · G "+g/4+(pol>0?" · B +":" · B −")+" · 低音／高音の振幅 · Σ "+pair(0)+" · Δ "+pair(1)+" · ヘッドホン "+(jack===1?"Σ":jack===-1?"Δ":"—"),
      !clean(0)&&!clean(1)?g!==5?"二つの出力の低音の振幅を比べよう。減衰した複製信号を増幅して元の波と同じ振幅にできるかな？":
      "遅延を変えて、どちらの出力で低音の振幅がゼロになるか見よう。その間に高音は何周期進むかな？":
      "同じ時間に繰り返す回数が少ないのはどちらの波形？ その出力にヘッドホンをつないでみよう。"];
  });

lab("electrostatic-induction","未知の電荷を打ち消す相手を探す",
  "右は先ほど調べた検電器。正か負に帯電した棒と接地を使い、この電荷を打ち消すように A を帯電させよう。試験時には棒を遠ざけ、接地を外しておく。A のプラグを右の端子にドラッグし、同じ型の 2 台をつないだときに両方の金箔が閉じれば成功。",
  "正の棒を近づけると電子は上の金属球へ移る。負に帯電していた金箔はまず閉じ、正に帯電していた金箔はさらに開く。静電誘導で帯電させるときは、先に接地を外してから棒を離すと、棒とは逆符号の電荷が残る。2 台の電荷の合計がゼロなら、つないだときに両方の金箔が閉じる。",
  [0,0,0,1,0,0,0,0],[["swap"],["rod",66,51],["earth"],["earth"],["rod",66,19],["lead",322,98]],([p,g,q,s,j,target,link,err],u)=>{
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
      u.drag("rod","正の棒をどちらかの上へ",x,y,a=>[0,0,0,1,rnd((a-240)/114,-1,1),target,0,0]);
      return [false,"α₀ "+degrees(target)+" · B "+degrees(j===-1?0:target)+" · C "+degrees(j===1?2*target:target),""];
    }
    const shared=(q+j*target)/2,local=link?shared:q+s*p;
    const y=19+16*p;
    scope(150,"A",local);
    L(66,19,66,67,steel,5);
    for(let h=0;h<4;h++)L(52,19+16*h,81,19+16*h,dim,1.5);
    L(66,y,114,y,dim,5);
    stick(150,y,s);
    P([[133,98],[36,98],[36,126]],dim,2);
    L(36,126,g?36:59,167,g?mint:ink,3);
    for(const z of [126,167])socket(36,z,g?mint:gold,4);
    for(let h=0;h<3;h++)L(16+h*5,173+h*7,56-h*5,173+h*7,dim);
    if(!link){
      u.drag("rod","帯電棒の距離調整台",66,y,(_,a)=>{
        const h=rnd((a-19)/16,0,3);
        return [h,g,g?-s*h:q,s,j,target,0,0];
      });
      u.tap("earth","接地スイッチ",36,146,()=>[p,1-g,g?q:-s*p,s,j,target,0,0]);
    }
    if(!u.final){
      W(150,98,p||q?"−":"0",bg,19);
      R(240,20,224,185,bg,steel,9);
      W(352,45,"A    Q "+(q?"< 0":"= 0"),ink);
      W(352,79,"α   "+degrees(local),gold);
      L(255,101,449,101,steel);
      W(351,125,g?"GND":"OFF",g?mint:dim);
      for(let i=0;i<4;i++){
        const x=280+48*i;
        C(x,160,8,i===p?gold:steel,dim);W(x,185,i,ink,15);
      }
      if(local)for(const d of [-1,1])W(150+d*49,146,sign(local),local>0?red:blue,17);
      return [false,"A   Q "+(q<0?"< 0":"= 0")+" · α "+degrees(local)+" · "+(g?"GND":"OFF")+" · p "+p,""];
    }
    scope(360,sample,link?shared:j*target);
    W(370,20,sample+"    "+degrees(target)+" → "+degrees((j+1)*target),violet,15);
    W(372,53,"p₊ = "+target,red,15);
    R(221,19,55,49,bg,steel,7);
    R(227,25,43,7,red);R(227,55,43,7,blue);
    L(167,98,190,98,dim,3);L(322,98,343,98,dim,3);
    for(const a of [190,322])socket(a,98,link?mint:gold,7);
    if(!link){
      P([[190,98],[220,114],[250,114],[278,97],[300,97]],dim,2,true);
      u.tap("swap","反対の極性の棒に交換",249,44,()=>[p,g,g?s*p:q,-s,j,target,0,0]);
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
    const charge=link?"":("A "+sign(q)+" · "+(g?"GND":"OFF")+" · p "+sign(s)+p+" · ");
    return [!!link&&shared===0,charge+sample+"  "+info+" "+degrees(link?shared:target)+" · A "+degrees(local),
      link?"金箔がまだ開いている。同じ条件の検電器でつなぐ前の開き角を比べて、どちらの棒で帯電させればよいか考え直そう。":
      g?"接地したまま棒を遠ざけると、電荷は接地線を通って戻れる。どちらを先に行うとよいかな。":
      "正の棒を近づけたときの開き角を思い出そう。金箔から電子が上の球へ移ると、金箔の正味の電荷の大きさは増えたかな、減ったかな。"];
  });

lab("electric-heating","三秒の熱スタンプ",
  "二つのこてはどちらも 3 Ω。マスまで動かすと 1 秒通電し、重ねると熱量が加算される。3 回で計 18 J、両端は同じ濃さで中央をそれより濃くしよう。",
  "1 秒間の発熱量は電圧の 2 乗に比例する。強いこての 1 回と弱いこての 4 回は同じ濃さでも、かかる時間が違う。",
  [0,0,0,0,0],[["low",110,160],["low",370,160],["high",240,160]],([n,a,b,c,miss],u)=>{
    const q=[a,b,c],sum=a+b+c;
    R(38,89,404,119,bg,steel,9);
    for(const x of [46,434])for(let j=0;j<7;j++)C(x,100+16*j,3,steel);
    q.forEach((h,j)=>{
      const x=110+130*j;
      R(x-55,105,110,92,steel,dim);if(h)R(x-49,111,98,80,h>12?red:h===12?"#d27930":h>=6?"#ffb552":"#ffdf97");
      if(h)for(let t=0;t<5;t++){
        const px=x-36+18*t;
        L(px,116,px,131,h>9?red:gold,5);
        L(px,169,px,184,h>9?red:gold,5);
      }
      W(x,151,h+" J",h?bg:dim);W(x,215,"ABC"[j],ink,14);
    });
    for(const [x,v,k] of [[130,3,"low"],[350,6,"high"]]){
      R(x-42,56,84,13,v===3?gold:red);L(x,54,x,42,dim,7);W(x+69,35,v+" V");
      S(x-38,77,x+38,77,10,4,v===3?gold:red);
      for(const p of [-1,1])C(x+36*p,62,3,steel);
      u.drag(k,v+" V "+ "こて",x,33,n===3?null:(px,py)=>{
        const j=rnd((px-110)/130,0,2);
        if(Math.abs(px-110-130*j)>61||Math.abs(py-151)>53)return [n,...q,1];
        const next=q.slice();next[j]+=v*v/3;
        return [n+1,...next,0];
      });
    }
    u.btn("clear","紙を交換",n||miss?()=>[0,0,0,0,0]:null);
    return [n===3&&sum===18&&a===c&&b>a&&a>0,"Q = "+sum+" J   ·   "+n+" s   ·   "+q.join(" / ")+" J",
      miss?"上のこてを紙のマスに入れると発熱する。":
      n===3?"各マスの熱量を比べ、紙を交換して強いこての場所を変えてみよう。":
      "同じ場所に重ねると、ほかのマスを押す時間が足りなくなるかもしれない。"];
  });

lab("household-circuit","三枠の電力計画",
  "上限 10 A の模擬回路。同時使用する機器を選んで一枠進める。三枠で A を二枠、B を一枠、C を三枠使う。",
  "並列負荷の電流は加算される。大きな二台を別の時間に使えば三台目を連続運転できる。",
  [0],[["a0"],["a2"],["next"],["next"],["a0"],["a1"],["next"]],([m,...q],u)=>{
    let i=0,ok=true;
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
      for(let h=0;h<3;h++){
        R(222+h*76,y-19,60,38,(q[h]&b)?mint:steel,h===q.length?gold:"none");
        if(!j)W(252+76*h,18,h+1,h===q.length?gold:dim,14);
        if(h<q.length)W(252+76*h,y,q[h]&b?"✓":"–",q[h]&b?bg:dim);
      }
      ok=ok&&q.filter(n=>n&b).length===[2,1,3][j];
    });
    bar(84,219,310,i/14,i>10?red:mint);
    L(84+3100/14,209,84+3100/14,231,gold,3);
    W(429,219,"10 A",gold,14);
    u.btn("next","一枠確定",i&&i<=10&&q.length<3?()=>[m,...q,m]:null);
    u.btn("undo","一枠戻す",q.length?()=>[m,...q.slice(0,-1)]:null);
    return [ok,"I = "+i+" A   ·   "+q.length+"/3",i>10?"赤は過負荷。一台切ろう。":"毎枠必要な機器から考えよう。"];
  });

lab("rlc-resonance","側波帯を通し、隣の局を抑える",
  "先ほど測った側に隣の局の信号が加わる。コンデンサーを切り替えてピークを 1590 Hz（±20 Hz）に合わせ、直列抵抗を調整しよう。緑の二つの側波帯はそれぞれ 50% 以上、赤い隣の局は 10% 以下が目標。割合はその設定での共振時の電力を基準とする。",
  "入力電圧が同じなら、抵抗で消費する電力の比は電流の振幅比の 2 乗になる。半電力点での電圧と電流の位相差は ±45°。直列回路のピーク位置は LC で決まり、帯域幅は R/(2πL) になる。狭すぎると側波帯まで削られ、広すぎると隣の局の信号も通ってしまう。",
  [0,24,50,1450],[["c"],["r",188,213]],([n,r,k,hz],u)=>{
    const c=[.68,1,1.5][n],p=1/(tau*Math.sqrt(.01*c*1e-6)),level=k/100;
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
    W(152,21,"f₀  "+f(p,1)+" Hz",gold);
    R(308,6,158,34,bg,steel,6);W(373,23,c+" μF",gold);
    u.tap("c","容量切替",443,23,()=>[(n+1)%3,r,k,hz]);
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
    u.drag("r","直列抵抗",44+12*r,213,p=>[n,rnd((p-44)/12,2,28),k,hz]);
    const tuned=Math.abs(p-1590)<=20,keep=Math.min(power[0],power[1])>=.5,block=power[2]<=.1;
    return [tuned&&keep&&block,"C "+c+" μF · R "+r+" Ω · Δf "+f(gap,1)+" Hz · "+signals.map((h,j)=>h+" Hz "+f(100*power[j],1)+"%").join(" / "),
      !tuned?"まず青い曲線の頂点と金色の搬送波の線を比べよう。どの部品を変えるとピークが動くかな。":
      !keep?"少なくとも一方の側波帯が半電力の線を下回っている。二つの交点の間を少し広げ、赤い棒の変化を見よう。":"隣の局が白い目印を超えている。両方の側波帯を保ちながら、帯域幅を狭めてみよう。"];
  });

lab("voltage-divider","暗くなると点く照明",
  "上下の抵抗を入れ替え、固定抵抗を調節しよう。4 目盛り隠したときは 3 V ちょうどで消灯、さらに右へ 1 目盛り動かすと点灯させよう。",
  "光を遮ると光センサーの抵抗が大きくなる。下側に置くと、覆いを右に動かすほど出力電圧が高くなる。",
  [0,4,0,0],[["swap"],["r",213,206],["shade",327,127],["shade",343,127]],([s,r,j,prev],u)=>{
    const l=1+2*j,v=5*(s?l:r)/(l+r),on=v>3;
    L(110,25,110,164);L(110,94,222,94);part(110,50,(s?r:l)+" kΩ",s?gold:blue);
    part(110,141,(s?l:r)+" kΩ",s?blue:gold);W(44,27,"5 V");W(44,166,"0 V");
    for(const h of [25,94,164])socket(110,h,mint,5);
    R(255,52,209,64,bg,steel,8);
    bulb(222,94,on);W(354,31,"LDR "+l+" kΩ",blue);
    for(let i=0;i<12;i++)R(263+16*i,60,14,50,i<j?steel:gold);
    const h=s?141:50;
    for(const off of [0,11])A(51+off,h-10,69+off,h+5,j===12?dim:gold,2);
    if(j)R(263,58,16*j,54,steel,dim);
    L(263,127,455,127);for(let i=0;i<=12;i++)L(263+i*16,117,263+i*16,139,dim);
    W(359,157,j+" / 12",blue);
    u.drag("shade","遮光板を動かす",263+j*16,127,x=>[s,r,rnd((x-263)/16,0,12),v]);
    if(u.final){
      u.tap("swap","上下交換",166,94,()=>[1-s,r,j,0]);
      for(let n=0;n<9;n++)L(53+32*n,199,53+32*n,213,dim);
      L(53,206,309,206,dim,4);W(383,206,r+" kΩ",gold);
      u.drag("r","固定抵抗",21+r*32,206,x=>[s,rnd((x-21)/32,1,9),j,0]);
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
  "各試行は 0 V から始め、9 V を1秒ずつ2回かける。τ としきい値を調整し、間隔が 0.5～1 秒なら2回目だけ、2～3 秒なら一度も点灯しないようにする。両範囲で最も見分けにくい間隔を一つずつ試そう。τ かしきい値を変えたら再測定する。",
  "間隔が長いほど残留電圧が下がり、2回目のピークも低くなる。短い間隔で最も点灯しにくいのは1秒、長い間隔で最も誤点灯しやすいのは2秒。しきい値は後者のピークより高く、前者のピーク以下にする。",
  [1.5,2,0,0,0],[["rc",164,207],["level"],["test"],["gap",228,36],["test"]],([rc,gap,held,level,seen],u)=>{
    const [v,rem,peak]=doublePress(rc,gap),threshold=4+level/2,until=1+gap;
    const x=t=>48+60*t,y=a=>172-16*a,limit=u.final?threshold:2;
    R(36,20,324,32,bg,steel,8);
    for(let n=0;n<=20;n++)L(x(n/4),27,x(n/4),n%4?30:44,n%4?steel:dim,1);
    for(const [a,c] of [[0,mint],[until,blue]]){
      R(x(a),27,60,18,c);
      for(let i=1;i<4;i++)L(x(a)+15*i,28,x(a)+15*i,32,bg,1);
    }
    W(78,36,"9 V",bg,14);
    L(48,172,348,172,dim);L(48,60,48,172,dim);
    for(let n=0;n<=5;n++){
      L(x(n),58,x(n),172,steel,1,true);W(x(n),185,n+" s",dim,13);
    }
    for(let h=2;h<7;h+=2){
      L(48,y(h),348,y(h),steel,1);W(23,y(h),h+" V",dim,13);
    }
    L(48,y(limit),348,y(limit),gold,2,true);
    const seg=(t,dt,b,start,c)=>dt&&P(path(32,d=>[x(t+dt*d),y(b+(start-b)*Math.exp(-dt*d/rc))]),c,3);
    seg(0,1,9,0,mint);seg(1,gap,0,v,dim);seg(until,1,9,rem,blue);seg(until+1,3-gap,0,peak,dim);
    L(x(until),45,x(until),y(rem),blue,1,true);
    L(x(until+1),45,x(until+1),y(peak),blue,1,true);
    for(const [t,a,c] of [[1,v,mint],[until,rem,ink],[until+1,peak,blue]])C(x(t),y(a),4,c);
    const adjust=(r,t)=>[r,t,r===rc?held:0,level,r===rc?seen:0];
    u.drag("gap","2 回目の開始位置",x(until),36,a=>adjust(rc,rnd((a-108)/15,2,12)/4));
    L(88,207,278,207,steel,5);
    for(let j=0;j<=10;j++)L(88+j*19,201,88+j*19,213,dim);
    W(40,211,"τ / s",mint);
    for(let j=0;j<=2;j++)W(88+76*j,227,j+1,dim,13);
    W(322,211,rc+" s",mint,15);
    u.drag("rc","時定数",88+76*(rc-1),207,a=>adjust(1+rnd((a-88)/19,0,10)/4,gap));
    const read="τ "+rc+" s · Δt "+gap+" s · "+[v,rem,peak].map(t=>f(t)).join(" → ")+" V";
    R(367,16,106,208,bg,steel,11);
    W(420,35,"Δt "+gap+" s",blue,15);
    if(!u.final){
      const saved=held?doublePress(rc,held)[1]:0;
      W(420,75,"2 V",gold,17);L(378,95,462,95,steel);
      W(420,119,"① "+(held?held+" s":"—"),violet,15);W(420,142,held?f(saved)+" V":"—",violet,17);
      W(420,174,"② "+gap+" s",ink,15);W(420,197,f(rem)+" V",ink,17);
      if(held){
        L(x(1+held),172,x(1+held),y(saved),violet,1,true);
        C(x(1+held),y(saved),6,"none",violet,2);
      }
      u.tap("hold","残留電圧を記録",x(until),y(rem),()=>[rc,gap,gap,level,0]);
      return [false,read+" · ① "+(held?held+" s / "+f(saved)+" V":"—")+" · ② "+f(rem)+" V","隣り合う目盛りで残留電圧を比べよう。"];
    }
    // 0 = no trial, 1 = dark, 2 = lit on the second press, 3 = premature.
    const measured=t=>seen&(1<<(4*t-2))?v>=threshold?3:doublePress(rc,t)[2]>=threshold?2:1:0;
    const result=v>=threshold?3:peak>=threshold?2:1,short=measured(1),long=measured(2);
    for(let j=0;j<=10;j++){
      const t=.5+.25*j,z=x(1+t),flag=measured(t);
      if(flag)C(z,52,3.4,[dim,blue,mint,red][flag],ink,1);
    }
    const status=n=>["—","消灯","2回目に点灯","1回目に点灯"][n];
    const color=n=>[dim,blue,mint,red][n];
    W(398,71,threshold+" V",gold,16);
    for(let j=0;j<3;j++)C(382+j*16,88,3,j===level?gold:steel);
    u.tap("level","点灯しきい値を切り替え",449,72,()=>[rc,gap,0,(level+1)%3,0]);
    for(const [i,n] of [short,long].entries()){
      W(388,116+33*i,(i+1)+" s",dim,14);
      W(435,116+33*i,["—","○","②","①"][n],color(n),20);
    }
    L(379,167,461,167,steel);
    bulb(398,195,result>1,result===3?red:gold);
    u.tap("test","二度押しを試して記録",449,195,()=>[rc,gap,0,level,seen|(1<<(4*gap-2))]);
    const passed=short===2&&long===1;
    return [passed,read+" · しきい値 "+threshold+" V · 今回 "+status(measured(gap))+" · 1 s "+status(short)+" · 2 s "+status(long),
      result===3?"1回目でしきい値を超えた。しきい値を上げる？ それともコンデンサーの充電を遅くする？":
      short===1?"短い間隔でも2回目のピークがしきい値に届かない。しきい値か時定数を変えたら両方とも測り直そう。":
      long===2?"長い間隔でも点灯した。2回目のピークを両方の試行で比べると、どのしきい値で区別できるかな？":
      "短い間隔では残留電圧が最も低い場合を、長い間隔では最も高い場合を選び、同じ設定で両方を試そう。"];
  });

lab("electrolysis","めっき回転台で比べる2種類の電気量",
  "新しい加工物 A、B のめっき面積はそれぞれ 1、3 cm² で、銅の初期量は 3、1 単位。銅電極のある槽に交互に浸し、銅の合計質量を変えずに厚さをそろえよう。通電回数は減らせるかな？",
  "同じ電気量で同じ量の銅が析出したり溶けたりする。加工物と槽内の銅電極の間で銅が移り、単位面積当たりの銅の量で厚さが決まる。めっきを落とすときと補うときは電気量の符号が逆でも、電源を通過した電気量の合計は増え続ける。",
  [0,1,0,0,0,0],[["step"],["step"],["plate"],["pol"],["step"],["step"]],([i,s,qa,qb,absA,absB],u)=>{
    // qa/qb are signed charges in coulombs, positive for plating. The two
    // absolute totals cannot be reconstructed by taking |qa| + |qb|.
    const a=(u.final?3:0)+qa/300,b=(u.final?1:0)+qb/300,current=i?b:a;
    const dose=300*63500/(2*96485),thickness=(n,area)=>n*dose*10/(8.96*area);
    const pass=absA+absB,q=qa+qb,can=current+s>=0&&current+s<=6;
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
    R(40,76,24,101,cu,dim,2);
    W(52,63,"Cu",cu);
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
      R(275,top,196,92,bg,i===j?mint:steel,9);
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
    u.tap("pol","極性反転",133,34,()=>[i,-s,qa,qb,absA,absB]);
    u.tap("plate","回転台で交換",254,61,()=>[1-i,s,qa,qb,absA,absB]);
    u.tap("step","300 C 流す",243,217,can?()=>i?[i,s,qa,qb+300*s,absA,absB+300]:[i,s,qa+300*s,qb,absA+300,absB]:null);
    const won=a+b===4&&3*a===b;
    // At 0.1 mg precision, 296.2 + 98.7 and 197.4 + 197.4 appear unequal.
    // Two decimal places preserve the sum for all six possible doses.
    const readout=active+(s>0?" 銅めっき":" めっき除去")+"   ·   A "+f(a*dose,2)+" mg ("+signed(qa)+" C)   B "+f(b*dose,2)+" mg ("+signed(qb)+" C)   ·   ΣQ = "+signed(q)+" C   Σ|Q| = "+pass+" C";
    // Unlike the coating, the charge counter cannot be reversed. Tell a
    // student how to restore the comparison if the 600 C budget was spent.
    const status=!u.final&&absB?"「一つ戻す」で B の通電前まで戻ろう。":
      !u.final&&pass>600?"600 C を超えた。「一つ戻す」で振り返ろう。":
      !u.final&&pass===600?qa?"600 C 流れても質量が元に戻っていない。「一つ戻す」でやり直そう。":"質量が元に戻った":
      !can?s>0?"厚さの上限":"銅の層なし":won&&u.final&&pass>1200?"節約可能 "+(pass-1200)+" C":"";
    return [won,readout+(status?"   ·   "+status:""),!can?"加工物を替えるか極性を反転しよう。下地は反応せず、銅は1枚につき最大6単位まで。":
      q?"両方の加工物の電気量を符号付きで足してみよう。増えた銅はどこから来た？ 減った銅はどこへ行った？":
      "300 C で約 98.72 mg の銅が移る。断面図を比べよう。同じ質量の銅が違う広さの面に分布しても、厚さは同じかな？"];
  });

lab("bode-low-pass","録音機のフィルター選び",
  "両端まで走査して 100 Hz で −1 dB 以上、5 kHz で −32 dB 以下にする。直列全体の新しい半電力点（−3 ± 0.4 dB）で試験音のつまみを止めよう。交換すると前の記録は消える。",
  "各段を分離すると利得の積はデシベルでは和になる。低音の保持と高音の抑制を両方検査する。",
  [0,100,0],[["f2"],["tone",67,203,413,203,194,203]],([m,j,k],u)=>{
    const freq=[100,200,500,1000,2000,5000],cuts=[100,500,1000],gain=h=>cuts.reduce((v,c,n)=>v-((m>>n)&1)*10*Math.log10(1+(h/c)**2),0);
    cuts.forEach((c,n)=>{const a=96+n*147;part(a,33,c+" Hz",(m>>n)&1?mint:dim,91);u.tap("f"+n,c+" Hz",a+64,33,()=>[m^(1<<n),j,0]);});
    cart(67,76,413,176);P(path(65,t=>[67+346*t,76-gain(100*50**t)*1.45]),mint,3);
    const h=j,g=gain(h),px=i=>67+346*Math.log(i/100)/Math.log(50),p=px(j);
    for(const db of [0,20,40,60]){
      const y=76+db*1.45;
      W(36,y,db?"−"+db:"dB",dim,13);
      L(61,y,67,y,dim,2);
    }
    for(const i of freq){
      L(px(i),75,px(i),176,steel,1,true);
      W(px(i),224,i<1000?i:(i/1000)+"k",dim,13);
    }
    L(67,80.35,413,80.35,dim,1,true);
    L(p,76,p,186,gold,1,true);C(p,76-g*1.45,5,gold);
    L(67,203,413,203,steel,4);
    const nearest=x=>10*rnd(10*50**((x-67)/346),10,500);
    const bass=gain(100)>=-1,treble=gain(5000)<=-32;
    freq.forEach(i=>L(px(i),198,px(i),208,dim));
    if(u.final){
      for(const [x,b,ok] of [[40,1,bass],[440,2,treble]])W(x,203,k&b?(ok?"✓":"×"):"?",k&b?(ok?mint:red):dim);
      u.trace("tone","試験周波数",p,203,pts=>[m,nearest(pts[pts.length-1][0]),
        k|(pts.some(([x])=>x<=82)?1:0)|(pts.some(([x])=>x>=398)?2:0)]);
    }else u.drag("tone","試験周波数",p,203,x=>[m,nearest(x),0]);
    const side=(b,t)=>k&b?f(gain(t))+" dB":"—";
    return [k===3&&bass&&treble&&Math.abs(g+3)<=.4,h+" Hz   ·   "+f(g)+" dB"+(u.final?"   ·   100 Hz "+side(1,100)+"   5 kHz "+side(2,5000):""),
      k&1&&!bass?"低音の損失が大きい。遮断周波数の最も低い段を外そう。":
      k&2&&!treble?"高音がまだ強い。もう 1 段加えたときに低音がどれだけ残るか調べよう。":
      k===3?"半電力点は元の位置のままかな。つまみを動かして全体の利得が −3 dB に近い周波数を探そう。":
      "段を替えたら両端を再検査しよう。"];
  });

lab("wire-resistivity","一回の切断で分流器を作る",
  "10 m の合金線を選び、はさみを動かして二本に切り並列につなぐ。合成抵抗を 1.60 Ω、電流比を 4 対 1 にする。",
  "断面積が同じなら抵抗比と長さの比は等しい。短い線に多くの電流が流れ、合成抵抗は短い線の抵抗より小さい。",
  [5,0,0],[["g1"],["cut",132,85],["join"]],([l,g,m],u)=>{
    const a=[.5,1,2][g],r=l/a,h=(10-l)/a,i=Math.max(r/h,h/r),x=60+36*l;
    W(240,25,"ρ = 1 Ω·mm²/m      A = "+a+" mm²");
    for(let j=0;j<=10;j++){L(60+j*36,55,60+j*36,64);W(60+j*36,48,j+"",dim,14);}
    L(60,80,x,80,gold,5+3*g);L(x,80,420,80,blue,5+3*g);
    for(const d of [-1,1]){
      C(x+d*14,108,7,bg,red);
      L(x+d*11,102,x,86,dim,3);
      L(x,86,x-d*(m?4:15),68,ink,2);
    }
    u.drag("cut","はさみを動かす",x,80,b=>[rnd((b-60)/36,1,9),g,0]);
    for(let j=0;j<3;j++){
      const y=116+44*j;C(48,y,5*2**(j/2),g===j?gold:dim);
      u.tap("g"+j,[.5,1,2][j]+" mm²",82,y,()=>[l,j,0]);
    }
    u.btn("join","切って並列接続",()=>[l,g,1]);
    for(let j=0;j<2;j++){
      const y=138+j*62;L(124,y,380,y,m?ink:steel);part(240,y,f(j?h:r)+" Ω",j?blue:gold);
      if(m){socket(124,y,mint,5);socket(380,y,mint,5);}
      if(m){L(124,169,124,y);L(380,169,380,y);A(128,y,128+65/(j?h:r)*Math.min(r,h),y,mint,3);}
    }
    return [!!m&&i===4&&Math.abs(r*h/(r+h)-1.6)<.001,m?"R = "+f(r*h/(r+h))+" Ω    I   "+f(i)+" ∶ 1":l+" m  +  "+(10-l)+" m",i===4?"切断位置を保とう。太い線なら両方の抵抗が下がる。":"まず長さの比を決め、次に断面積を見よう。"];
  });

lab("resistance-vs-temperature","冷却ファンの両端試験",
  "センサーを B に替え、上のスライダーで起動と停止のしきい値を調整する。温水から室温に戻すと回り続け、次に氷水から室温に戻すと止まったままになるようにしよう。一筆で通ってもよい。センサーや設定を変えると試験は初めからになる。",
  "B は温めると抵抗が下がり電流が増す。起動と停止のしきい値は異なる。室温の電流はその中間にあるため、ファンは前の状態を保つ。",
  [0,1,0,0,25],[["sensor"],["threshold",214,80],["dip",391,160,240,160,89,160,240,160]],([p,h,on,log,t],u)=>{
    // B has a different room-temperature resistance as well as the opposite slope.
    const amps=(j,type=p)=>5/(type?1.5*Math.exp(-.5*(j-1)):1+.1*(j-1));
    const start=t/5+.3,stop=t/5-.3,x=j=>89+151*j;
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
    W(45,36,p?"B":"A",p?violet:gold,21);
    W(219,23,"ON ≥ "+f(start,1)+" mA",mint);W(219,48,"OFF ≤ "+f(stop,1)+" mA",gold);
    if(u.final){
      u.tap("sensor","センサー交換",87,36,()=>reset(1-p,t));
      L(130,80,322,80,steel,5);
      for(let j=0;j<=16;j++)L(130+12*j,74,130+12*j,86,dim);
      u.drag("threshold","起動と停止のしきい値を同時に調整",10+t*12,80,a=>reset(p,rnd((a-10)/12,10,26)));
    }
    for(const z of [-1,1]){
      const x=240+z*81;
      C(x,161,3,dim);C(x+12*z,161,2,dim);
    }
    C(391,52,38,bg,on?mint:steel);
    for(let j=0;j<4;j++)L(391,52,...at(391,52,26,tau*(j/4+(on?u.t:0))),on?mint:dim,11);
    C(391,52,6,bg,on?mint:dim);
    R(x(h)-8,114,16,42,steel,p?violet:gold);
    u.trace("dip","センサーを水槽の中心に通す",x(h),160,points=>{
      let pos=h,run=on,record=log;
      // Visit disjoint baths in geometric order, even when a single segment
      // spans all three. Leaving the water does not generate a sample.
      for(let n=1;n<points.length;n++){
        const [a,b]=points[n-1],[d,e]=points[n];
        const entries=[0,1,2].filter(j=>u.trail([[a,b],[d,e]],x(j),160,34));
        if(d<a)entries.reverse();
        for(const j of entries){
          if(j===pos)continue;
          const i=amps(j);
          run=i>=start?1:i<=stop?0:run;
          if(j===1){
            if(!u.final&&run)record=1;
            if(u.final&&pos===2&&run)record=1;
            if(u.final&&pos===0&&!run&&record===1)record=3;
          }
          pos=j;
        }
      }
      return [p,pos,run,record,t];
    });
    const read="I = "+f(amps(h))+" mA    "+(on?"ON":"OFF")+(u.final?"   ·   25°C   ON "+(log&1?"✓":"—")+"   OFF "+(log&2?"✓":"—"):"");
    return [p&&h===1&&log===3&&!on,read,
      !p?"別のセンサーを試そう。交換すると記録は消える。":
      amps(1)<=stop?"室温で既にファンが止まるほど電流が小さい。停止のしきい値をどちらに動かせばよいかな。":
      amps(1)>=start?"室温でも起動する。温水でだけ回り始めるようにするにはどうすればよいかな。":
      "同じセンサーで中央に戻ったときの電流とファンの動きを 2 回分比べよう。"];
  });

lab("equipotential-mapping","プローブで等電位線を描く",
  "二本の針のダイヤルを回し、B の両側の針先の電位差を 0.4 V 以内にしよう。A から B まで 6 ± 0.6 V を保って描く。針と経路は別々に調整できる。",
  "二本の針が正電荷から等距離なら等電位で、結ぶ線は半径に垂直な B の接線方向を示す。弧全体で等電位を保つには進む向きを変え続ける必要がある。",
  [100,100,0,0,0],[["angle",324,173],["sweep",227,89,232,120,227,151,212,180]],([lo,hi,arrived,straight,a,...trace],u)=>{
    const ok=arrived&&600/lo<=6.6&&600/hi>=5.4,start=[212,60],end=[212,180];
    // Opposite ends of a rigid pair, centred on B. A local null
    // never substitutes for checking the potential over the whole path.
    const tip=s=>at(...end,20*s,deg(a)),potential=([x,y])=>600/Math.hypot(x-132,y-120);
    const dv=potential(tip(1))-potential(tip(-1)),zero=Math.abs(dv)<=.4;
    const pts=Array.from({length:trace.length/2},(_,i)=>trace.slice(2*i,2*i+2));
    const [px,py]=pts.at(-1)||start;
    R(14,9,248,222,"none",steel);
    for(let i=0;i<=11;i++)for(let j=0;j<=10;j++)C(32+20*i,20+20*j,1.1,steel);
    R(285,39,161,175,bg,steel,15);
    for(const x of [298,433])for(const y of [53,200])C(x,y,3,dim);
    C(132,120,17,red);W(132,120,"+",bg,18);
    if(ok)C(132,120,100,"none",mint);
    for(const p of [start,end])L(132,120,...p,steel,1,true);
    W(185,47,"A");W(u.final?169:185,u.final?213:196,"B");C(...end,16,"none",gold,2);
    if(trace.length){
      P(pts,ok?mint:gold,3);L(132,120,px,py,dim,2,true);C(px,py,5,mint);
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
      L(...tip(1),...tip(-1),c,3);L(...arm(1,56),...arm(-1,56),c,6);
      for(let j=0;j<36;j++)L(...at(365,124,58,deg(10*j)),...at(365,124,65,deg(10*j)),dim,j%3?1:2);
      for(const s of [1,-1]){
        C(...tip(s),5,s>0?red:blue,bg,1);
        C(...arm(s,43),7,s>0?red:blue,bg,1);
      }
      socket(365,124,c);
      W(363,20,"ΔV = "+f(dv,2)+" V",c);
      W(367,226,f(600/hi,1)+" – "+f(600/lo,1)+" V",ok?mint:dim,14);
      u.drag("angle","B の二本の針を回す",...arm(1,65),(x,y)=>[lo,hi,arrived,straight,10*Math.round(Math.atan2(y-124,x-365)*18/Math.PI),...trace]);
    }
    u.trace("sweep","A から B へ探針を動かす",...start,points=>{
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
    });
    return [ok&&zero,(u.final?"ΔV = "+f(dv)+" V   ":"")+"V = "+f(V)+" V   ·   "+f(600/hi)+" – "+f(600/lo)+" V",
      !zero?"B の両側の赤と青の針先から正電荷までの距離を比べよう。どう回せば等電位になる？":
      !arrived?"A から始めて、B の円内で離そう。":600/lo>6.6?
      "最大電圧が範囲を超えた。正電荷に近づくと電圧は高くなるので、外側にふくらませよう。":
      "最低電圧が低すぎる。正電荷から離れすぎたところを探そう。"];
  });

lab("electric-potential","高電位を経由する仕事の収支",
  "今度は頂上 C を通る。先ほど測った最大の蓄積エネルギーが供給の上限だ。下の分配器で +2 μC を二回に分けて同じ道をたどろう。下りで毎回回収し、E に着いたときの外力の仕事を二回の合計でゼロにする。",
  "どちらも始点と終点は等電位で、正味の仕事は同じ。山頂経由では一時的に蓄えるエネルギーが大きい。電荷を分ければ一回目に回収した分を二回目に使える。",
  [0,0,0,10],[["divide",229,213],["move",142,103,240,51,328,129,408,177]],([j,peak,bad,n,...route],u)=>{
    // Slow, independent trips. Returned work is available again on the
    // next trip, so the energy bank is rated for the larger peak, not their sum.
    const limit=u.prior[0]?.[1]??6,one=peak*n/10,two=peak-one;
    const viable=Math.max(one,two)<=limit&&n>0&&n<10;
    const pts=[[67,177],[142,103],[240,51],[328,129],[408,177]],v=[2,5,7,4,2];
    const work=t=>2*(v[t]-v[0]),edges=[[0,1],[1,2],[2,3],[3,4],[1,3]];
    const rails=edges.map(([a,b])=>[pts[a],pts[b]]);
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
      u.drag("divide","二回分の電荷を分ける",126+n*23,213,x=>[j,peak,bad,rnd((x-126)/23,0,10),...route]);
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
    u.trace("move","道に沿って正電荷を運ぶ",...pts[0],points=>{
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
      return [stops.at(-1),high,off,n,...stops];
    });
    const itinerary=route.slice(-8).map(t=>"ABCDE"[t]).join(" → ");
    const read=u.final?"W₁,₂ "+f(one)+" / "+f(two)+" μJ   ·   ≤ "+limit+" μJ":itinerary+"  Wₘₐₓ = "+peak+" μJ";
    return [!bad&&j===4&&peak===10&&viable,read+(bad?"   ×":"")+"   ΣW = "+work(j)+" μJ",
      bad?"電荷が線路を外れたか、駅を通り損ねた。A から灰色の線路に沿って描き直し、E で止まろう。":
      j!==4||peak!==10?"A から C を経て E へ進む軌道を描こう。二本の目盛りに各回で必要な最大の仕事が記録される。":
      "白線を越えた方は必要なエネルギーが多い。電荷をもう一方に移し、二つのピークが上限以内になるか比べよう。"];
  });

lab("parallel-plate-capacitor","極板を引き離す仕事に色を塗る",
  "間隔が 2 mm のときに電池を外し、極板を 4 mm まで引き離そう。右の力と距離のグラフで色付き部分の角を動かし、引く力のした仕事を囲もう。",
  "電池を外すと電荷が一定になり、引力は 8 mN のまま。ゆっくり 2 mm 離す仕事は 16 μJ で、電場のエネルギーの増加分に等しい。電池につながっている場合は電池に戻るエネルギーもある。",
  [2,1,8,1,3],[["open"],["gap",188,118],["work",376,84]],([d,m,q,w,h],u)=>{
    const c=4/d,x=108+20*d,Q=m?4*c:q,e=Q*Q/(2*c);
    P([[108,47],[28,47],[28,181],[x,181],[x,164]],steel,3);battery(28,115,"4 V");
    L(38,47,92,47,bg,7);L(38,47,92,m?47:19,mint,3);
    for(const a of [38,92])socket(a,47,mint,4);
    for(let k=0;k<3;k++)A(116,74+k*33,x-8,74+k*33,gold,1.5);
    R(137,166,86,9,bg,steel);R(x-10,162,20,15,steel,dim);
    L(108,47,108,164,red,8);L(x,47,x,164,blue,8);
    for(let j=0;j<Math.round(Q);j++)for(const [a,s] of [[97,red],[x+11,blue]])C(a,53+107*(j+.5)/Q,2.8,s);
    W(163,26,d+" mm");W(105,215,f(c)+" μF   "+f(Q/c)+" V",gold,15);
    u.drag("gap","極板間隔",x,118,a=>[rnd((a-108)/20,2,5),m,q,w,h]);
    if(u.final)u.tap("open","電池の接続切替",65,47,()=>[d,1-m,Q,w,h]);
    const X=t=>256+60*t,Y=v=>180-12*v;
    cart(256,36,446,180);W(267,16,"F / mN",dim,14);
    for(const n of [0,4,8,12])W(241,Y(n),n,dim,12);
    for(let j=0;j<=3;j++)W(X(j),200,j+2,ink,14);
    W(352,224,"d / mm",dim,14);
    if(u.final){
      R(256,Y(h),60*w,12*h,steel,gold,0);
      for(let t=0;t<60*w-8;t+=12)L(260+t,Y(h)+5,260+t,175,dim,1,true);
      u.drag("work","仕事の面積を囲む",X(w),Y(h),(a,b)=>[d,m,q,rnd((a-256)/60,1,3),rnd((180-b)/12,1,12)]);
    }
    // F = U/d in this ideal parallel-plate model, in mN for µJ and mm.
    P(path(48,t=>[X(3*t),Y(m?32/(2+3*t)**2:Q*Q/8)]),mint,3);
    L(X(d-2),40,X(d-2),180,dim,2,true);
    const label="Q = "+f(Q)+" μC   U = "+f(e)+" μJ   F = "+f(e/d)+" mN";
    return [!m&&Q===8&&d===4&&w===2&&h===8,label+(u.final?"    ·    "+h+" mN × "+w+" mm = "+(h*w)+" μJ":""),
      m||Q!==8?"まず 2 mm で電池につなぎ、電荷が 8 μC になったら外そう。":
      "色の幅は間隔の変化量、高さはゆっくり引くのに必要な力だ。"];
  });

lab("triboelectric","摩擦で正負一対の電荷を作る",
  "中性の材料に交換した。X、Y の布をこすり、中央の金属棒で同じ大きさの金属球をつないだり離したりしよう。電荷の大きさが同じで符号が逆になり、それぞれが 3 nC 以上になるようにする。正の球はどちらでもよい。布 2 枚の全電荷もゼロにしよう。",
  "1 回こするごとに電荷が移る向きは、材料で決まる。X では金属球が電子を受け取り、Y では電子を失う。つなぐと全電荷を二等分し、離すと A の電荷だけが変化する。布も含めた全電荷は常にゼロ。",
  [0,0,0,0,0,0,0,0],[["rub",54,166,54,66,54,166],["link"],["link"],["rub",136,166,136,66,136,166]],([a,b,m,d,l,nx,ny,err],u)=>{
    // The slider is connected to A. The two samples were calibrated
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
    P([[cx+19,cy],[177,cy],[206,112]],dim,2);
    A(cx,d?143:89,cx,d?89:143,mint,3);
    for(const [t,q,n] of [[251,a,"A"],[405,b,"B"]]){
      R(t-7,148,14,27,bg,dim);R(t-25,172,50,7,steel,dim);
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
      u.tap("link","金属球をつなぐ・離す",328,112,()=>m?[a,b,0,d,l,nx,ny,0]:[(a+b)/2,(a+b)/2,1,d,l,nx,ny,0]);
    }
    W(327,25,"Σq   "+signed(a+b+cloth[0]+cloth[1])+" nC",ink);
    W(326,50,"X + Y   "+signed(cloth[0]+cloth[1])+" nC",mint,15);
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
      return [a+(m?dq/2:dq),b+(m?dq/2:0),m,side,lane,xx,yy,bad];
    });
    const notes=err?"上端か下端で横に移動しよう":known?"Δ(A+B)   X −2 / Y +3 nC":"Δ(A+B)   X "+(nx?"−2":"—")+" / Y "+(ny?"+3":"—")+" nC";
    return [a+b===0&&Math.abs(a)>=3,"A "+signed(a)+" · B "+signed(b)+" nC · X + Y "+signed(cloth[0]+cloth[1])+" nC · "+notes,
      m?"つないでいる間は電荷が二等分される。どの時点で B を切り離せば、その電荷を残せるかな。":
      Math.abs(b)<3?"同じ布で十分に帯電させてから、電荷を二等分してみよう。球を離した後、A の電荷だけを変えるにはどうすればよいかな。":"布 2 枚の全電荷を見よう。B を切り離したまま、合計がゼロに戻るような布を選ぼう。"];
  });

lab("current-field","磁針でゼロ磁場を探す",
  "2 本の直線電流は 12 cm 離れている。磁場の絶対値が 7 μT 未満の点を正負一つずつ記録し、間の磁場ゼロの位置で止めよう。誤差は 0.5 μT 以内。電流を反転すると記録は消える。",
  "向きは右ねじの法則で決まる。同方向の電流なら間の磁場は逆向きで、弱い電流側に打ち消し合う点がある。",
  [6,-1,0,0],[["keep"],["probe",165,120],["keep"],["probe",190,120]],([d,s,p,n],u)=>{
    const x=90+d*25,b=60/d-120*s/(12-d);
    for(const [a,i] of [[90,3],[390,6*s]]){
      for(let j=1;j<=3;j++)C(a,120,j*25,"none",steel);
      mark(a,120,i);W(a,23,i+" A",blue);
      const t=u.t*tau*Math.sign(-i);A(...at(a,120,50,t-.2*Math.sign(-i)),...at(a,120,50,t),blue);
    }
    R(77,170,326,10,steel,dim);
    ticks(90,170,390,170,12,3);
    R(x-7,156,14,28,bg,mint);
    L(x,120,x,156,mint,2);
    R(417,184,36,39,bg,steel,8);
    L(435,212,435+12*s,190,red,4);
    L(90,120,390,120,dim,1,true);W(x,211,d+" cm",gold);
    if(Math.abs(b)>.01)A(x,120,x,120-Math.sign(b)*Math.min(69,13+2*Math.abs(b)),mint,4);
    u.tap("flip","右側を反転",435,205,()=>[d,-s,0,0]);
    u.drag("probe","プローブを移動",x,120,a=>[rnd((a-90)/25,1,11),s,p,n]);
    for(const [x,c] of [[p,mint],[n,gold]])if(x)L(90+25*x,134,90+25*x,158,c,3);
    u.btn("keep","磁場を記録",b&&Math.abs(b)<7?()=>[d,s,b>0?d:p,b<0?d:n]:null);
    return [p&&n&&p<d&&d<n&&Math.abs(b)<.5,"B = "+f(b)+" μT   ·   "+d+" / "+(12-d)+" cm   "+(+!!p+ +!!n)+"/2",s<0?"位置を変えても針が同じ側を向くなら電流を反転。":"電流の違いを距離で補おう。"];
  });

lab("lorentz","半円軌道でゲートを通す",
  "運動量と電荷の大きさが同じで、電荷の符号が逆のイオンに替えた。磁極を反転させ、入射口の 12.6 cm 下の隙間から戻るよう磁場を調節して発射しよう。",
  "電荷の符号と磁場を同時に反転すると向心力の向きは変わらない。出入口の間は半径ではなく直径 2mv／|qB| に等しい。",
  [1,7,0,0],[["pole"],["field",340,125],["fire"]],([s,b,a,shot],u)=>{
    const sign=(u.final?-1:1)*s,r=315/b,dy=2*r*sign;
    const orbit=t=>[102+r*Math.sin(Math.PI*t),55+sign*r*(1-Math.cos(Math.PI*t))];
    R(102,13,181,211,"#152a3f",steel);
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)mark(126+i*44,31+j*43,s,dim);
    R(10,41,30,28,steel,dim);L(18,45,18,65,gold,5);
    for(const h of [55,181]){
      L(90,h-11,101,h-11,ink,3);
      L(90,h+11,101,h+11,ink,3);
    }
    A(26,55,97,55,gold,4);L(92,70,92,174,steel,7);L(92,188,92,218,steel,7);
    W(33,91,u.final?"q < 0":"q > 0",gold);
    A(92,181,32,181,mint,2);W(374,37,"mv/|q| = 3.15",ink,14);W(374,59,"T·cm",dim,14);
    if(shot){
      P(path(80,orbit).filter(p=>p[1]>=8),gold,2);
      if(orbit(u.t)[1]>12)C(...orbit(u.t),6,mint);
      if(sign>0)C(...orbit(1),6,Math.abs(dy-126)<7?mint:red);
    }
    if(!u.final){
      const arrow=at(102,55,39,a*Math.PI/4);
      C(102,55,39,"none",dim);
      for(let n=0;n<8;n++)L(...at(102,55,35,n*tau/8),...at(102,55,43,n*tau/8),dim,2);
      A(102,55,...arrow,violet,4);C(102,55,6,gold);
      u.drag("force","入射時の磁力を予想する",...arrow,(x,y)=>[s,b,Math.round(Math.atan2(y-55,x-102)*4/Math.PI),0]);
      W(376,121,"B = 0.7 T",blue);W(376,162,"F ?",violet,21);
    }else{
      ticks(317,125,455,125,6,3);
      L(317,125,455,125);W(387,153,f(b/10)+" T",gold);mark(356,196,s);
      u.drag("field","磁場の強さ",317+(b-4)*23,125,x=>[s,rnd((x-317)/23+4,4,10),a,0]);
      u.tap("pole","磁場反転",400,196,()=>[-s,b,a,0]);
    }
    u.btn("fire","イオンを発射",()=>[s,b,a,1]);
    const read=shot?"2r = "+f(2*r/10)+" cm    ·    "+(sign>0?"↓":"↑"):f(b/10)+" T";
    return [shot&&Math.abs(dy-126)<7,read,sign<0?"上に曲がるなら磁場を反転。":
      "前に測った直径と磁場で見積もろう。今度の直径は大きくなるかな。"];
  });

lab("induction","磁束で三拍の信号を書く",
  "左の端子をいずれかのタップにつなぐ。数字は巻き数で、負号は逆接続。0 μWb から右に一巻きあたりの磁束を描き、各秒の平均電圧を −2、+1、+1 mV にしよう。逆接続なら波形はどう変わる？",
  "各秒の平均誘導起電力は、一巻きの磁束変化に巻き数を掛け、符号を反転して時間で割った値。巻き数が二倍なら必要な変化は半分。逆接続では曲線を上下反転すると同じ信号になる。",
  [0,100],[["terminal",48,130],["write",224,129,332,112,440,95]],([bad,N,...s],u)=>{
    const final=u.final,target=final?[-2,1,1]:[-1,0];
    const x=j=>final?116+j*108:49+j*127,y=q=>final?95-17*q:145-53*q;
    const low=final?-4:0,high=final?4:2;
    if(final){
      R(9,14,65,199,bg,steel,8);
      for(const [v,y0] of [[50,34],[100,82],[-100,130],[-50,178]]){
        const on=N===v;
        socket(27,y0,v>0?gold:blue);
        W(45,y0+22,v>0?"+"+v:v,on?mint:dim,14);
        if(on)L(28,y0,48,y0,mint,4);
      }
      const py=[34,82,130,178,224];
      const slots=[50,100,-100,-50,0];
      u.drag("terminal","タップに端子を接続",48,py[slots.indexOf(N)],(a,b)=>[bad,slots[py.reduce((q,v,i)=>Math.abs(v-b)<Math.abs(py[q]-b)?i:q,0)],...s]);
    }
    for(let k=low;k<=high;k++){
      L(x(0),y(k),x(3),y(k),k===0?dim:steel);
      if(!final||!(k%2))W(x(0)-22,y(k),10*k,dim,14);
    }
    W(x(0)+25,final?13:14,"μWb",dim,14);
    for(let j=0;j<4;j++){L(x(j),y(high),x(j),y(low),dim,1,true);W(x(j),final?181:166,j+" s",dim,14);}
    R(x(0)-10,y(high)-6,x(3)-x(0)+20,y(low)-y(high)+12,"none",steel,8);
    for(let i=1;i<=target.length;i++)for(let j=low;j<=high;j++)C(x(i),y(j),3.3,bg,dim,1);
    const points=[0,...s].map((v,k)=>[x(k),y(v)]);
    if(s.length)P(points,bad?red:gold,3);
    for(const [a,b] of points.slice(1))C(a,b,5,bad?red:gold);
    const volts=s.map((v,k)=>N?N*((k?s[k-1]:0)-v)/100:null);
    target.forEach((t,n)=>{
      const v=volts[n],c=v===t?mint:v==null?dim:gold;
      const a=(x(n)+x(n+1))/2;
      if(v)A(a-19*Math.sign(v),final?194:182,a+19*Math.sign(v),final?194:182,c,2);
      part(a,final?216:206,(v==null?"?":v)+" / "+t+" mV",c,final?105:111);
    });
    u.trace("write","磁束の時間変化を描く",x(0),y(0),stroke=>{
      // Interpolate sparse pointer events. Only the flux at each second
      // boundary determines the mean EMF, not the shape in between.
      const sample=b=>rnd((y(0)-b)/(y(0)-y(1)),low,high);
      let fail=0;
      const z=[];
      for(let k=1;k<stroke.length;k++){
        const [a,b]=stroke[k-1],[p,q]=stroke[k];
        if(p<x(z.length)-24)fail=1;
        while(z.length<target.length&&p>=x(z.length+1)-6){
          const t=clamp((x(z.length+1)-a)/(p-a||1),0,1);
          z.push(sample(b+(q-b)*t));
        }
      }
      if(z.length<target.length&&stroke.at(-1)[0]>=x(z.length+1)-21)z.push(sample(stroke.at(-1)[1]));
      return [fail,N,...z];
    });
    return [!bad&&s.length===3&&volts.every((v,j)=>v===target[j]),
      (bad?"時間が逆行している":N?"N = "+N+"    "+volts.join(" / ")+" mV":"—")+"    ·    Φ = "+[0,...s].map(t=>10*t).join(" → ")+" μWb",
      !N?"タップにつなぐと電圧が読める。描いた曲線は残るので、つなぎ替えて比べよう。":
      bad?"時間は右へ進む。原点からもう一度描こう。":
      "枠内は測定値と目標値。同じ曲線でタップを変え、電圧の大きさを変える接続と向きを変える接続を見分けよう。"];
  });

lab("lenz","戻るときだけブレーキをかける",
  "N 極をコイルに向け、磁石を右に近づけてから左へ引こう。スイッチを使い、往路は抵抗がなく復路は引き合うようにしよう。",
  "開回路では誘導起電力があっても電流は続かない。磁石が離れるときに閉じると、磁束の減少を妨げる引力が生じる。",
  [1,0,0,0,2,0],[["magnet",197,108],["key"],["magnet",101,108]],([m,x,k,z,h,s],u)=>{
    const a=49+96*x;R(a,84,52,48,s?red:blue);R(a+52,84,52,48,s?blue:red);W(a+26,108,s?"N":"S");W(a+78,108,s?"S":"N");
    R(42,139,211,14,bg,steel);
    L(45,151,251,151,dim,3);
    R(a+2,132,100,10,steel,dim);
    for(const d of [-1,1])socket(a+52+32*d,145,dim,6);
    for(const x of [284,404])R(x,51,8,113,steel,dim);
    P([[294,84],[314,82],[323,91],[346,84],[399,84]],steel,2);
    loop(290,108,113,94,10,k?gold:dim);
    P([[295,155],[295,202],[401,202],[401,155]],steel);L(326,202,369,202,bg,6);L(326,202,369,m?202:179,mint,3);
    if(k){A(a+54,65,a+54+k*50,65,red,4);W(273,108,(k>0)!==!!s?"S":"N",gold);}
    R(42,172,210,39,bg,steel);
    for(const x of [326,369])socket(x,202,mint,5);
    W(146,191,"1 "+(h===2?"–":h?"←":"0")+"      2 "+(x||h===2?"–":z&2?"→":"0"));
    u.tap("key","コイルのスイッチ",348,202,()=>[1-m,x,0,z,h,s]);
    u.tap("flip","磁石を裏返す",a+52,150,x?null:()=>[m,0,0,0,2,1-s]);
    u.drag("magnet","磁石を押し引きする",a+52,108,t=>{
      const near=+(t>=149);
      if(near===x)return [m,x,k,z,h,s];
      return near?[m,1,-m,1-m,-m,s]:[m,0,m,z+2*m,h,s];
    });
    return [z===3&&k===1&&!s,(s?"S   ":"N   ")+"F₁  "+(h===2?"–":h?"←":"0")+"   F₂  "+(x||h===2?"–":z&2?"→":"0")+"     ·     "+(m?"●──●":"I = 0"),x?"離すとき、引力にはコイルの電流が必要。":"近づけるときに反発させないなら電流の経路を見よう。"];
  });

lab("ac-generator","回転子にセンサーを取り付ける",
  "回転子を回し、正電圧が最大の位置と磁束が最小の位置にセンサーを装着。面積ベクトルが右向きなら磁束は正。",
  "磁束は角度の余弦に従い、誘導起電力はその負の微分に比例する。目印は 4 分の 1 回転ずれる。",
  [0,-1,-1],[["rotor",120,40],["volts"],["rotor",40,120],["mag"]],([d,a,b],u)=>{
    const point=(k,r=80)=>at(120,120,r,-deg(k));
    R(7,50,19,140,red);R(214,50,19,140,blue);
    W(16,120,"N",bg,14);W(224,120,"S",bg,14);
    for(let j=0;j<5;j++)A(30,62+j*29,210,62+j*29,steel);
    C(120,120,80,"none",dim);L(...point(d+90,64),...point(d-90,64),gold,6);
    for(let n=0;n<24;n++)L(...point(15*n,76),...point(15*n,n%6?81:86),dim,1);
    for(const s of [-1,1])socket(...point(d+s*90,64),gold,6);
    C(120,120,7,steel,dim);
    A(120,120,...point(d,62),mint,4);
    for(const [k,c] of [[a,red],[b,blue]])if(k>=0)C(...point(k,97),6,c);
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
      C(273+178*d/360,y-36*fn(d),5,gold);
    }
    u.drag("rotor","面積ベクトルを回転",...point(d),(x,y)=>[(Math.round(Math.atan2(120-y,x-120)*12/Math.PI)*15+360)%360,a,b]);
    u.btn("volts","電圧の印を設置",()=>[d,d,b]);u.btn("mag","磁束の印を設置",()=>[d,a,d]);
    return [a>=0&&b>=0&&v(a)>.99&&q(b)<-.99,d+"°    U/Uₘ = "+f(v(d))+"    Φ/Φₘ = "+f(q(d)),"反時計回りに青線の下降が最も急な点と谷底を探そう。"];
  });

lab("transformer","二つの電圧のタップ",
  "一次側は 240 巻、交流 24 V。2 列の端子に沿ってプラグを動かし、A を 6 V、B を 9 V にしよう。プラグ間の電圧を確かめよう。",
  "同じ鉄心では 1 巻あたりの誘導電圧が等しい。二つの電球は同相の巻線につながり、0 V の端子を共有する。プラグ間では、その間の巻線の電圧を測る。",
  [2,7,0],[["outA",316,111],["outB",409,73]],([a,b,h],u)=>{
    const y=j=>187-19*j,V=1.5*Math.abs(a-b);
    R(56,35,154,152,"none",steel);R(72,51,122,120,"none",steel);
    for(const u of [60,65,70]){
      L(u,38,u+136,38,steel,3);
      L(u,182,u+136,182,steel,3);
    }
    for(const x of [64,202])L(x,36,x,181,steel,9);
    for(let j=0;j<12;j++)R(41,37+j*12,46,10,"none",gold);
    for(let j=0;j<8;j++)R(179,y(j)-16,46,13,"none",blue);
    W(73,215,"24 V ∿");W(133,111,"240");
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
    return [h&&a===4&&b===6,"A  "+a*15+" → "+a*1.5+" V    B  "+b*15+" → "+b*1.5+" V"+(h?"    UAB = "+V+" V":""),
      V===3?"3 V の差になるつなぎ方はいくつもある。各電球の 0 V 端子に対する電圧は何 V かな。":
      "プラグの 1 目盛りは 15 巻。一次側の巻数と電圧から 1 目盛りの電圧を求めよう。"];
  });

lab("mass-spec","ネオンの光点から希少な同位体を選び出す",
  "先ほどの速さと分析磁場のまま、電荷の等しい 3 種類のネオンイオンを 7 個ずつ入射する。金色の捕集カップの両端を動かし、必要なら入射スリットを狭めよう。²¹Ne だけを 5 個以上集めるのが目標。縁に乗った点も含める。",
  "速度選別器で電気力と磁気力がつり合うとき、v = E/B となる。分析磁場に入ると半円の直径は質量に比例する。到達位置の中心は質量と速さで決まり、入射位置をずらすと軌道全体が平行移動する。スリットを狭めると重なりは減るが、通るイオンも減る。",
  [180,6,17,175],[["slit",438,72],["divider",244,168],["left",158,42]],([edge,w,e,left],u)=>{
    // The selector passes either packet at 0.10 T. In the analyser a
    // central ²⁰Ne⁺ impact is 200 mm at 100 km/s and 240 mm at 120 km/s.
    const a=e*10,cm=q=>f(q/10,1)+" cm";
    if(!u.final){
      const X=q=>50+3.8*(q-180),open=e===20||e===24,hit=open&&Math.abs(edge-a)<=5;
      const field=e/2,b=40+(e-16)*19;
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
        if(t===e)A(273,77,316,77,color,3);
      }
      W(41,118,"km/s",dim,13);
      R(325,34,138,86,bg,steel,8);
      W(393,51,"²⁰Ne⁺",ink);
      W(393,79,open?cm(a):"—",open?mint:dim);
      W(393,103,"N = "+(hit?1:0),gold);
      L(40,149,268,149,steel,6);
      for(let j=0;j<=12;j++)L(40+19*j,139,40+19*j,j%2?145:151,dim,1.5);
      R(b-6,139,12,20,gold,bg);
      u.drag("field","速度選別器の電場",b,149,x=>[edge,w,16+rnd((x-40)/19,0,12),left]);
      W(394,150,"x  "+cm(edge),gold);
      L(31,195,449,195,steel,5);
      for(let q=180;q<=280;q+=20){L(X(q),190,X(q),201,dim);W(X(q),176,q/10,ink,14);}
      if(open){L(X(a),187,X(a),209,mint,2);C(X(a),195,5,mint);}
      P([[X(edge-5),193],[X(edge-5),215],[X(edge+5),215],[X(edge+5),193]],gold,4);
      u.drag("divider","捕集カップを動かす",X(edge),215,x=>[rnd(180+(x-50)/3.8,180,280),w,e,left]);
      return [false,"E "+field+" kV/m · v "+(open?e*5+" km/s":"—")+" · ²⁰Ne⁺ "+(open?cm(a):"—")+" · x "+cm(edge)+" · N "+(hit?1:0),""];
    }
    // The readout magnifies the same physical strip. Colours distinguish
    // the two jaws, not mass. Where rays coincide their counts add.
    const x=q=>38+8.6*(q-a+9),admit=j=>w>0&&Math.abs(j*2)<=w;
    const counts=[0,0,0],spectrum=new Map();
    for(let i=0;i<3;i++)for(let j=-3;j<=3;j++)if(admit(j)){
      const at=a+i*e/2+j*2;
      spectrum.set(at,(spectrum.get(at)||0)+1);
      if(at>=left&&at<=edge)counts[i]++;
    }
    W(107,15,"²⁰Ne⁺   "+cm(a),violet);
    W(292,15,e*5+" km/s",blue);
    const lo=x(left),hi=x(edge);
    R(lo,57,hi-lo,60,"#304054","none",0);
    L(x(a),50,x(a),122,violet,2,true);
    L(38,116,x(a+32),116,dim,3);
    for(let q=a-5;q<=a+30;q+=5){
      L(x(q),116,x(q),123,dim,1.5);W(x(q),135,q/10,dim,13);
    }
    for(const [q,n] of spectrum){
      const color=q>=left&&q<=edge?mint:ink;
      L(x(q),114,x(q),113-n*21,color,3);
      for(let j=1;j<=n;j++)C(x(q),113-j*21,4,color);
    }
    for(const [x,y] of [[lo,42],[hi,168]]){
      L(x,y<100?42:53,x,y<100?118:120,gold,2);
      if(y>100)L(x,148,x,168,gold,3);
      R(x-7,y-7,14,14,gold,bg);
    }
    P([[lo,48],[lo,53],[hi,53],[hi,48]],gold,2);
    u.drag("left","捕集カップの左端",lo,42,p=>[edge,w,e,rnd(a-9+(p-38)/8.6,a-9,edge-1)]);
    u.drag("divider","捕集カップの右端",hi,168,p=>[rnd(a-9+(p-38)/8.6,left+1,a+32),w,e,left]);
    const gap=w*10;
    R(402,26,67,171,bg,steel,7);
    for(const s of [-1,1]){
      R(409,s<0?32:112+gap,53,s<0?80-gap:78-gap,steel);
      L(409,112+s*gap,462,112+s*gap,blue,3);
    }
    for(let j=-3;j<=3;j++)C(417,112+20*j,3.7,admit(j)?blue:bg,dim,1);
    u.drag("slit","入射スリットの半幅",438,112-gap,(_,y)=>[edge,rnd((112-y)/10,0,7),e,left]);
    W(435,216,"±"+w+" mm",blue,14);
    for(let j=0;j<3;j++){
      const x=84+122*j,c=j===1?mint:counts[j]?red:dim;
      R(x-55,193,110,35,bg,c,7);W(x,211,["²⁰Ne","²¹Ne","²²Ne"][j]+"   "+counts[j],c);
    }
    const mixed=counts[0]+counts[2];
    return [!mixed&&counts[1]>=5,"x "+f(left/10,1)+" – "+cm(edge)+" · ±"+w+" mm · ²⁰Ne / ²¹Ne / ²²Ne   "+counts.join(" / "),
      w<4?"入射口で遮られる粒子が多すぎる。通過できる光点を数えてみよう。":
      !counts[1]?"速さと電荷が同じなら、半円の直径は質量に比例する。紫の線が ²⁰Ne の中心なら、²¹Ne の中心はどこかな。":
      mixed?"高い棒は複数のイオンが同じ位置に届いたことを示す。両側の同位体の個数を見ながら、カップの縁を動かすか入射スリットを狭めてみよう。":"ほかの同位体は混じっていないが、²¹Ne の一部がカップから外れている。両端近くの短い棒を比べてみよう。"];
  });

lab("ampere-force","固定具を外しても傾かない導線",
  "長さ 20 cm、重さ 120 mN の一様な棒に 2 A を流す。磁場は紙面の奥へ 0.5 T。接点を動かして両方の固定具にかかる力をゼロにし、固定具を外そう。",
  "磁力は二つの接点の間に分布し、合力はその中央に働く。重力とつり合わせるには磁力の作用線も棒の重心を通る必要がある。",
  [-1,2,12,0],[["left",141,66],["right",339,169],["free"]],([s,a,b,z],u)=>{
    const F=s*10*(b-a),mid=(a+b)/2,Fr=60-F*mid/20,Fl=120-F-Fr;
    const X=q=>75+16.5*q,Y=q=>117+(z?.22*(Fl+(Fr-Fl)*q/20):0);
    for(let i=1;i<=7;i++)for(let j=1;j<=3;j++)mark(42+i*50,31+j*43,-1,steel);
    L(75,Y(0),405,Y(20),dim,8);L(X(a),Y(a),X(b),Y(b),gold,8);
    A(X(mid)-24*s,Y(mid)-14,X(mid)+24*s,Y(mid)-14,gold,3);
    A(240,Y(10),240,Y(10)+27.6,red,4);A(X(mid),Y(mid),X(mid),Y(mid)-.23*F,mint,4);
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
    u.drag("left","左の接点",X(a),66,x=>[s,rnd((x-75)/16.5,0,9),b,0]);
    u.drag("right","右の接点",X(b),169,x=>[s,a,rnd((x-75)/16.5,11,20),0]);
    W(240,24,a+" – "+b+" cm");W(240,214,"I = 2 A");
    u.tap("polarity","導線の電流を反転",65,208,()=>[-s,a,b,0]);
    if(u.final)u.btn("free",z?"水平に固定し直す":"両端を外す",()=>[s,a,b,1-z]);
    return [z&&Fr===0&&Fl===0,"F ↑ = "+F+" mN   ·   F − W = "+(F-120)+" mN   ·   τ = "+f(F*(mid-10))+" mN·cm",
      F!==120?"電流が流れる長さで磁力が決まる。まず重力と同じ大きさで逆向きにしよう。":
      "両端の値が正と負に分かれたら、電流が流れる区間を平行移動してみよう。"];
  });

lab("motional-emf","往復とも同じ向きに給電",
  "導体棒を 0.5 T の中で一往復させる。各行程前に領域外で配線を切り替え、両方で負荷に +0.2 V を送る。",
  "運動起電力は速度とともに反転。帰りに負荷の配線を入れ替えると負荷側の極性がそろう。",
  [0,1,1,0,0],[["speed",337,206],["go"],["swap"],["go"]],([n,s,v,a,b],u)=>{
    const x=n===1?407:156,e=(n===1?-1:1)*s*v*.1;
    for(let i=0;i<5;i++)for(let j=0;j<2;j++)mark(181+49*i,77+j*43,-1,blue);
    P([[426,45],[68,45],[68,151],[426,151]],dim,4);part(68,99,"R",s>0?gold:violet);
    for(const h of [45,151]){
      for(const t of [145,418])R(t-5,h-9,10,18,steel,dim);
      R(x-12,h-8,24,16,bg,gold);
    }
    L(x,37,x,159,gold,8);W(279,24,"ℓ = 0.20 m");
    A(265,98,n===1?207:323,98,mint,4);W(127,98,s>0?"+":"−",red);
    for(let j=0;j<3;j++)L(238+99*j,196,238+99*j,216,dim,2);
    for(const [i,q] of [a,b].entries()){
      const u=174+126*i;
      L(u,173,u+102,173,steel,5);
      L(u+51,164,u+51,182,dim,2);
      if(q)L(u+51,173,u+51+165*q,173,q>0?red:blue,5);
    }
    L(238,206,436,206);W(159,206,v+" m/s");
    u.drag("speed","移動の速さ",139+99*v,206,p=>[n,s,rnd((p-139)/99,1,3),a,b]);
    u.tap("swap","配線を入れ替え",68,177,()=>[n,-s,v,a,b]);
    u.btn("go",n===1?"復路":"往路",()=>n===1?[2,s,v,a,e]:[1,s,v,e,0]);
    return [n===2&&a===.2&&b===.2,"→  "+f(a)+" V     ←  "+f(b)+" V     ·    "+f(e)+" V",n===1?"速度反転後どちらが正になるだろう。":"まず Bℓv で必要な速さを求めよう。"];
  });

lab("rail-rods","移動中の磁束を一定に保つ",
  "右側の磁場の強さが 2 倍になった。右の棒の初期速度比を選び、紫のストッパーで、左の棒がどこまで進んだら 2 本を等速にするか決めよう。左の棒を右の領域へ 1 目盛り以上引き入れ、途中もずっと磁束を一定に保つ。設定を変えると出発点に戻る。",
  "二つの領域をまたいでいる間は、左の棒が 1 目盛り進むごとに右の棒が半目盛り進めば、失った磁束を補える。左の棒も強い磁場に入ったら等速に切り替える。始点と終点だけを比べると、途中で流れる誘導電流を見落とすことがある。",
  [0,1,2],[["gear",60,195],["trip",218,64],["tow",270,126]],([d,k,t],u)=>{
    const gears=[.5,2/3,.75,1,1.25,4/3],ratios=["1/2","2/3","3/4","1","5/4","4/3"];
    const g=gears[k],B=u.final?2:1,stop=u.final?t:6,travel=q=>g*Math.min(q,stop)+Math.max(0,q-stop);
    const X=q=>114+26*q,x=X(d),y=218+26*travel(d);
    // In units of one weak-field cell. The two breakpoints, left bar
    // crossing the interface and trip engagement, suffice for the exact
    // maximum on this piecewise-linear path, even for a single long pull.
    const change=q=>Math.max(0,4-q)+B*(travel(q)-Math.max(0,q-4))-4;
    const pathD=[0,Math.min(d,stop),Math.min(d,4),d].sort((a,b)=>a-b);
    const peak=Math.max(...pathD.map(q=>Math.abs(change(q)))),delta=change(d);
    const hi=Math.max(1,Math.ceil(peak)),cy=q=>29-change(q)*20/hi;
    R(103,5,178,48,bg,steel,4);
    for(let i=0;i<=6;i++)L(X(i),8,X(i),50,steel,1);
    L(107,29,276,29,mint,1.5,true);
    P(pathD.map(q=>[X(q),cy(q)]),gold,3);C(x,cy(d),4,gold);
    W(51,17,"ΔΦ/Φ₁",dim,15);W(51,43,(delta>0?"+":"")+f(delta),gold);
    W(377,17,"max |ΔΦ|",dim,15);W(377,43,f(peak)+" Φ₁",peak>1e-8?red:mint);
    if(u.final){
      L(X(0),64,X(6),64,steel,5);
      for(let j=0;j<=12;j++)L(X(j/2),60,X(j/2),j%2?68:72,dim,1.5);
      R(X(t)-6,57,12,14,violet,bg,2);
      L(X(t),72,X(t),82,violet,3);
      u.drag("trip","等速切替ストッパー",X(t),64,a=>{
        const n=rnd((a-114)/13,1,12)/2;
        return [n===t?d:0,k,n];
      });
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
    u.drag("tow","左の棒を引く",x,126,a=>[rnd((a-114)*10/26,0,u.final?60:40)/10,k,t]);
    L(60,195,420,195,steel,6);
    ratios.forEach((ratio,j)=>{
      const cx=60+72*j,r=10+gears[j]*5;
      C(cx,195,r,bg,j===k?gold:dim,3);
      W(cx,224,ratio,j===k?gold:dim,15);
      for(let z=0;z<8;z++)L(...at(cx,195,r-2,z*tau/8),...at(cx,195,r+3,z*tau/8),j===k?gold:dim,2.3);
    });
    u.drag("gear","右の棒の初期速度比",60+72*k,195,p=>{
      const next=rnd((p-60)/72,0,5);
      return [next===k?d:0,next,t];
    });
    const trip=u.final?" · "+"ストッパー "+t+" · "+(d>=t?"等速":"初期速度比"):"";
    return [d>=5&&peak<1e-8,"x₁ "+d+" · x₂ "+f(travel(d))+" · ℓ "+f(4+travel(d)-d)+" · v₂/v₁ "+(d>=stop?"1":ratios[k])+trip,
      d<5?"紫のストッパーの位置に注目しよう。左の棒を引くと、磁束の変化が黄色い線に記録される。":
      Math.abs(delta)<1e-8?"終点では元の値に戻ったが、途中でグラフがゼロの線から外れている。どこからずれ始めたかな。":
      Math.abs(B*g-1)>1e-8?"2 本の棒が異なる磁場にあるとき、それぞれの磁場の強さを掛けた値が等しくなるのは、どの二つの面積だろう。":"初めは磁束が一定だね。左の棒と境界線の位置を見て、いつ等速に戻せばよいか考えよう。"];
  });

lab("coil-torque","ばね指針の 60 度目盛り",
  "コイルの法線を動かし電流を変え、60° で磁気トルクと復元トルクをつり合わせて手を離す。復元トルクは 1 度当たり 0.05 mN·m。",
  "鉛直からの回転角に対し法線と水平磁場の角はその余角。磁気トルクは回転角の余弦に比例して減り、ばねのトルクは直線的に増える。",
  [15,1,0],[["amps",397,54],["turn",245,94],["release"]],([a,i,m],u)=>{
    const p=(t,r)=>at(154,146,r,deg(t-90)),h=2*i*Math.cos(deg(a)),k=.05*a;
    R(16,43,21,145,red);R(282,43,21,145,blue);
    W(26,112,"N",bg,14);W(292,112,"S",bg,14);
    P(path(45,t=>p(90*t,117)),steel,3);
    for(let n=0;n<4;n++)A(42,57+n*39,281,57+n*39,steel);
    for(let j=0;j<=90;j+=5)L(...p(j,113),...p(j,120),j===60?gold:dim,j===60?5:1);
    L(...p(a+90,71),...p(a-90,71),gold,8);A(154,146,...p(a,87),mint,3);
    for(const s of [-1,1])socket(...p(a+s*90,71),gold,6);
    P(path(55,t=>at(154,146,4+t*19,3*tau*t+deg(a))),ink);
    L(317,54,440,54,dim,4);
    for(let j=0;j<4;j++)L(317+j*41,46,317+j*41,62,dim);
    W(383,23,i+" A");bar(320,103,126,h/8,mint);bar(320,143,126,k/8,gold);
    for(const [y,s,c] of [[103,"τᴮ",mint],[143,"τₛ",gold]]){
      ticks(320,y+13,446,y+13,8,4);W(383,y-16,s,c,14);
    }
    let lo=0,hi=90;
    for(let j=0;j<15;j++){
      const mid=(lo+hi)/2;
      if(2*i*Math.cos(deg(mid))>.05*mid)lo=mid;else hi=mid;
    }
    if(m){
      P(path(32,t=>p(a+(lo-a)*t,74)),violet,2,true);
      A(154,146,...p(lo,78),violet,4);
    }
    W(386,182,"mN·m",dim);W(77,194,a+"°",mint);
    u.drag("turn","法線を回転",...p(a,105),(x,y)=>[5*rnd(Math.atan2(x-154,146-y)*36/Math.PI,0,18),i,0]);
    u.drag("amps","コイル電流を切り替え",317+41*(i-1),54,x=>[a,1+rnd((x-317)/41,0,3),0]);u.btn("release","手を離し確認",()=>[a,i,1]);
    return [!!m&&a===60&&Math.abs(h-k)<.02,"τB = "+f(h)+"    τs = "+f(k)+" mN·m"+(m?"   θ → "+f(lo,1)+"°":""),
      m?"紫の矢印は手を離してから静止した角度だ。支えていたときと何度違うかな。":
      "目標角で二色の棒を比較し、電流で変わるトルクを探そう。"];
  });

lab("hall-effect","ホール計のゼロ点補正",
  "試料の幅は 2 cm、磁場は 0.20 T。ゼロ点を補正して値を対称にしよう。電流の軸上で右を正として担体の移動速度を決め、横向きの電気力と磁気力をつり合わせよう。",
  "磁場を反転してもゼロ点のずれは変わらない。平均を引くとホール電圧は ±8 mV。手前向きの磁場で下端の電位が高いので、正の担体が右へ移動する場合に合う。",
  [1,0,0,0,0],[["null",312,205],["drift",208,110]],([s,a,b,c,q],u)=>{
    const v=3+s*8,x=a-c,y=b-c,cal=!!a&&!!b&&x===-y;
    P([[23,111],[38,111],[38,164],[23,164]],dim,3);
    R(37,79,11,63,steel,gold);
    R(256,79,11,63,steel,gold);
    R(48,74,208,72,"#1b3452",blue);A(72,111,222,111,gold,4);
    W(47,39,"+I →",gold);W(177,39,"B",blue);mark(101,39,s);
    L(252,74,299,74,dim);L(252,146,299,146,red);
    W(311,74,"−",ink);W(311,146,"+",red);
    R(321,25,141,129,bg,steel,12);
    socket(280,74,dim,5);socket(280,146,red,5);
    for(const y of [42,137])for(const x of [333,450])C(x,y,3,dim);
    dial(385,106,(v-c)/17,(v-c)+" mV");
    if(u.final)ticks(54,119,250,119,28,7);
    if(u.final)u.drag("drift","担体の移動速度",152+7*q,110,z=>[s,a,b,c,rnd((z-152)/7,-14,14)]);
    if(q)for(let j=0;j<4;j++)for(const h of [-1,1])
      W(85+j*43,110+h*25,h*s*q>0?"+":"−",h*s*q>0?red:blue);
    u.tap("field","B を反転",135,39,()=>[-s,a,b,c,q]);
    if(u.final){
      L(96,205,384,205);W(56,205,"−6");W(421,205,"+6");
      for(let j=-6;j<=6;j++)L(240+24*j,199,240+24*j,211,dim);
      u.drag("null","ゼロ点を引く",240+24*c,205,t=>[s,a,b,rnd((t-240)/24,-6,6),0]);
      if(q)A(152,110,152+7*q,110,mint,4);
      W(149,168,"v = "+q/4+" m/s",mint,14);
    }else{
      W(240,200,"+B  "+(a?a+" mV":"—")+"    −B  "+(b?b+" mV":"—"));
      u.btn("sample","生の値を記録",()=>s>0?[s,v,b,c,q]:[s,a,v,c,q]);
    }
    const field=(v-c)*.05,magnetic=s*q*.05;
    return [cal&&Math.abs(field-magnetic)<1e-5,"+B  "+(a?x:"–")+"   −B  "+(b?y:"–")+"   Δ = "+c+" mV"+(u.final?"    E = "+f(field)+"   vB = "+f(magnetic)+" V/m":""),
      !cal?"補正後の値を足すと理想的にはゼロ。":q<0?"図は選んだ電荷分布を示す。計器の赤端子がつながる下端の電位と矛盾しないだろうか。":
      "上端に対する下端の電圧を幅で割ると、上向きの電場成分が求まる。つり合いの条件は E = vB だ。"];
  });

lab("current-balance","電流を反転して未知の電流を量る",
  "下の電流を反転させ、10 μN の分銅を動かして再びつり合わせよう。2 回の位置を比べ、下の電流を推定する。上の導線の腕は 10 cm、下の電流が 1 A なら磁力は 4 μN だ。",
  "電流を反転させても天びんのゼロ点のずれは変わらず、磁力のモーメントは符号が逆になる。二つのつり合い位置の差は、片向きの磁力だけに対応する移動距離の 2 倍だ。",
  [-1,4,1],[["lower"],["weight",400,61],["guess",359,211]],([s,d,i],u)=>{
    const F=4*3*s,t=40+F*10-10*d,x=q=>240+10*q;
    R(204,116,72,8,steel,dim);
    R(115,206,51,6,steel,dim);
    L(140,198,140,206,dim,4);
    P([[214,116],[240,78],[266,116]],dim,3,steel,true);L(48,78,432,78,ink,5);
    socket(240,78,dim,5);
    for(let j=-18;j<=18;j++)L(x(j),69,x(j),j%5?76:87,gold);
    L(140,78,140,130);mark(140,130,1);mark(140,190,s);W(88,130,"4 A");W(88,190,"? A");
    for(const a of [130,190])C(140,a,18,"none",steel);
    A(166,130,166,130+s*36,mint,3);
    W(240,22,(d>0?"+":"")+d+" cm",gold);
    R(x(d)-12,45,24,31,gold);
    dial(348,152,t/260,"τ",t?gold:mint,43);
    W(66,24,"10 μN",dim,14);
    u.drag("weight","分銅を移動",x(d),61,a=>[s,rnd((a-240)/10,-18,18),i]);
    if(u.final){
      const old=u.prior[0]?.[1]??0;
      L(x(old),36,x(old),91,blue,3,true);
      W(413,24,"Δ "+(d-old)+" cm",blue,14);
      u.tap("lower","下の電流を反転",196,190,()=>[-s,d,i]);
      ticks(291,211,427,211,4,1);
      L(291,211,427,211,steel,4);
      W(256,211,i+" A",gold);
      u.drag("guess","下の電流を見積もる",257+34*i,211,a=>[s,d,rnd((a-257)/34,1,5)]);
    }
    return [s===1&&!t&&i===3,"Στ = "+t+" μN·cm   x = "+d+" cm"+(u.final?"    I₂ ?  "+i+" A":""),
      "天びんのゼロ点はずれている。分銅のモーメントの差は、片向きの磁力によるモーメントの何倍になるかな。"];
  });

lab("eddy-current","渦電流の減速路",
  "アルミ板は 16 J で進入する。各区間を押して、その時点の運動エネルギーの 0%、25%、50% から制動量を選ぼう。板をコース上で動かし、各区間の発熱量は 6 J 以下、出口で 4.5 J を残そう。",
  "渦電流の負の仕事で運動エネルギーが熱に変わる。同じ設定でも高速ほど発熱するため最強のブレーキは最初を避ける。",
  [0,0,0,0],[["zone0"],["zone1"],["zone2"],["zone2"],["roll",457,110]],(s,u)=>{
    const n=s[0];let e=16,h=0;
    for(let j=0;j<3;j++){
      const x=95+145*j,a=s[j+1],q=j<n?e*a/4:0;e-=q;h=Math.max(q,h);
      for(const [y,c,t] of [[53,red,"N"],[143,blue,"S"]]){
        R(x-46,y,92,26,a?c:steel);W(x,y+13,t);
      }
      if(a)for(const d of [-1,1]){
        const h=111+5*d;
        P(path(24,t=>at(x+d*28,h,10,t*tau)),steel,2);
        A(x+d*28-3,h+10*d,x+d*28+5,h+10*d,j<n&&q?gold:dim,1.5);
      }
      bar(x-44,181,88,q/8,q>6?red:gold);
      W(x,28,a*25+"%",gold);W(x,201,j<n?f(q,3)+" J":"–",q>6?red:mint);
      u.tap("zone"+j,"B"+(j+1),x,111,()=>s.map((v,l)=>l===j+1&&j>=n?(v+1)%3:v));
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
  "送信側の電場 E を鉛直上向きから時計回りに 25° 傾け、受信側の測定を止めました。信号が消える向きを予測し、赤い端を回してから測定します。目標は |X| が 0.30 V 以下です。",
  "ダイポールが受け取るのは、電場のうちアンテナの軸に沿う成分です。実効値を基準とした同期検波の出力は X = 4 cos(θ − θE) V で、負号は逆位相を表します。200 Ω の負荷で消費する電力は X²/R なので、電力計では符号を見分けられません。",
  [0,0],[["dipole",211,157],["sample"]],([a,test],u)=>{
    // X is a signed in-phase component in RMS units, not a negative RMS magnitude.
    const E=u.final?25:0,seen=!u.final||test,cos=d=>Math.cos(deg(d)),X=4*cos(a-E),power=5*X*X;
    const pos=(d,r)=>at(132,120,r,deg(d-90)),angle=d=>d+"°";
    const volts=v=>(v>.005?"+":"")+f(v)+" V",value=seen?volts(X):"—",watts=seen?f(power,1)+" mW":"—";
    C(132,120,100,bg,steel,4);
    P(path(48,t=>pos(t*180,100)),dim,2);
    for(let d=0;d<=180;d+=5)L(...pos(d,d%15?95:90),...pos(d,100),d%15?dim:ink,1.6);
    for(const d of [0,90])L(...pos(d,-94),...pos(d,94),steel,1,true);
    W(43,23,"E "+angle(E),gold);W(53,216,"θ "+angle(a),red);
    W(103,17,"0°",dim,14);W(248,120,"90°",dim,14);W(109,224,"180°",dim,14);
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
    u.drag("dipole","受信ダイポールの赤い端",...pos(a,87),(x,y)=>{
      const next=rnd(Math.atan2(Math.max(0,x-132),120-y)*360/tau,0,180);
      return [next,next===a?test:0];
    });
    if(u.final)u.btn("sample","同期検波で測定",test?null:()=>[a,1]);
    return [!!test&&Math.abs(X)<=.30,"E "+angle(E)+" · θ "+angle(a)+" · X "+value+" · P "+watts+(reference?"  ① "+reference:""),
      !test?"電場をアンテナの軸に投影してみます。同位相と逆位相の境目はどの向きでしょうか。":
      X>0?"まだ同位相の成分が残っています。金色と緑色の波の山の位置を比べます。":"二つの波は逆位相です。同位相だった向きに少し戻してみます。"];
  });

lab("antenna-resonance","アンテナの静かな場所を探す",
  "左右の腕を等しい長さにし、基本周波数を 250 ± 3 MHz にする。電流プローブを動かし、基本波の電流が最大値の8割以上、第3高調波が最大値の2割以下になる位置を探そう。第3高調波に切り替えて確認する。端効果とプローブの影響は無視する。",
  "理想的な半波長ダイポールで基本波の電流の節は両端だけだが、第3高調波では内側にも二つできる。中央で給電すると両方の定常波を励起でき、プローブを内側の節に近づけると主に基本波を検出する。",
  [10,30,0,0,1],[["endL",90,112],["feed",270,182],["mode"],["probe",330,29]],([a,b,h,pos,mode],u)=>{
    // Coordinates are cm from the fixed mast. Sliding the feed leaves
    // both tips stationary. The pickup can move only along the radiator.
    const axis=t=>240+6*t,x=axis(-a),y=axis(b),p=axis(h),q=axis(pos),len=a+b,freq=15000/len;
    const I=(t,m)=>Math.abs(Math.sin(m*Math.PI*(t+a)/len));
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
    W(75,197,(a+h)+" cm",gold,16);W(404,197,(b-h)+" cm",blue,16);
    W(240,220,"RF   "+(h>0?"+":"")+h+" cm",gold,15);
    u.drag("endL","左の素子",x,112,k=>changing(rnd((240-k)/6,8,36),b));
    u.drag("endR","右の素子",y,112,k=>changing(a,rnd((k-240)/6,8,36)));
    L(204,182,276,182,dim);
    u.drag("feed","給電点を動かす",p,182,k=>[a,b,rnd((k-240)/6,-6,6),pos,mode]);
    const reading="L "+(a+h)+" cm · R "+(b-h)+" cm · f₀ "+f(freq,1)+" MHz";
    if(!u.final){
      W(240,24,"I / Iₘ = "+f(I(h,1),3),mint);
      return [false,reading+" · RF "+h+" cm · I / Iₘ "+f(I(h,1),3),"全長が変わらなくても給電点は腹からずれることがある。"];
    }
    // In the third mode the thin reference is the first-mode envelope.
    // The two normalized pickup readings refer to separate excitations.
    L(x,29,y,29,steel,4);
    for(let i=-a;i<=b;i++)L(axis(i),29,axis(i),i%5?25:21,dim,1);
    R(q-9,24,18,12,steel,gold);L(q,34,q,98,gold,2,true);
    R(q-6,98,12,28,"none",gold,3);C(q,112-55*I(pos,mode),4,gold);
    u.drag("probe","アンテナに沿って電流プローブを移動",q,29,k=>[a,b,h,rnd((k-240)/6,-a,b),mode]);
    W(93,221,harmonic?"3 f₀":"f₀",col,17);
    u.tap("mode","基本波と第3高調波を切り替え",49,219,()=>[a,b,h,pos,harmonic?1:3]);
    W(399,222,f(I(pos,mode)*100,1)+" %",col);
    const symmetric=a+h===b-h,tuned=Math.abs(freq-250)<=3;
    return [tuned&&symmetric&&low>=.8&&high<=.2&&harmonic,reading+(harmonic?" · 3 f₀":" · f₀")+" · プローブ  f₀ "+f(low*100,1)+"% / 3 f₀ "+f(high*100,1)+"%",
      !tuned?"基本周波数を下げると、両端の間に収まる半波長は長くなる？ 短くなる？":
      !symmetric?"給電点を動かすと、一方が伸びてもう一方が縮み、合計が変わらないのはどの二つの長さかな？":
      !harmonic?"第3高調波に切り替え、二つの定常波の節を比べよう。":
      low<.8?"両端ではどちらの電流も小さい。紫の線はアンテナの途中でも交わるかな？":
      "紫の定常波で電流の小さい場所を探しながら、基本波の電流が何割残るか見よう。"];
  });

lab("compass-field","羅針盤の偏りを補正",
  "船体によるずれは東に 15 μT、南に 10 μT。青い印で補正磁場の向きを示し、両方のコイルで真北と 25 μT を取り戻そう。方位角の誤差は 3° 以内。",
  "方位が合っても磁場の大きさは別。東西成分を消し、南北成分も元の強さに戻す必要がある。",
  [0,0,90],[["bearing",74,71],["pad",303,81]],([a,b,h],u)=>{
    const x=15-5*a,y=15+5*b,r=Math.hypot(x,y),angle=Math.atan2(x,y);
    C(143,119,90,bg,dim);for(let j=0;j<24;j++)L(...at(143,119,82,j*tau/24),...at(143,119,90,j*tau/24),dim);
    for(let n=0;n<72;n++)if(n%3)L(...at(143,119,87,n*tau/72),...at(143,119,90,n*tau/72),steel,1);
    L(143,36,143,201,steel,1,true);
    L(61,119,225,119,steel,1,true);
    W(143,224,"S",dim,14);W(34,119,"W",dim,14);
    W(143,15,"N");W(250,119,"E");
    if(r)for(const s of [-1,1])A(143,119,...at(143,119,74*s,angle-Math.PI/2),s>0?red:blue,6);
    C(143,119,5,ink);
    R(276,36,162,162,bg,steel,9);
    for(let j=-4;j<=4;j++){
      L(285,117+18*j,429,117+18*j,j?steel:ink);
      L(357+18*j,45,357+18*j,189,j?steel:ink);
    }
    W(357,21,"N  "+5*b+" μT",gold);W(357,216,"E  "+(-5*a)+" μT",gold);
    W(452,117,"E",ink);
    const sx=357-18*a,sy=117-18*b;
    P([[357,117],[sx,117],[sx,sy]],gold,2,true);
    if(a||b)A(357,117,sx,sy,blue,4);
    u.drag("pad","コイルの磁場の成分",sx,sy,(t,v)=>[rnd((357-t)/18,-4,4),rnd((117-v)/18,-4,4),h]);
    const target=Math.atan2(-15,10)*360/tau,correct=Math.abs(h-target)<=3;
    L(...at(143,119,75,deg(h-90)),...at(143,119,90,deg(h-90)),blue,4);
    u.drag("bearing","補正磁場の方位",...at(143,119,83,deg(h-90)),(p,q)=>[a,b,5*rnd(Math.atan2(p-143,119-q)*36/Math.PI,-36,36)]);
    return [x===0&&y===25&&correct,"θ = "+(r?f(angle*360/tau,1)+"°":"–")+"    B = "+f(r)+" μT   θc = "+h+"°",!x&&y===25&&!correct?"補正コイルの合成磁場は北西向き。北から西は負の角度で、東西成分と南北成分の大きさの比が正接の絶対値になる。":x?"東西のコイルで針を北に戻そう。":"北を向いても弱ければ南北方向を補おう。"];
  });

lab("electromagnet","鉄片を持ち上げる省電力コイル",
  "巻き数、鉄心、電流を変え、20 mT 以上かつ 2 W 以下で試し吊り。コイル長 10 cm、模型の鉄心の実効比透磁率は 10。",
  "理想長コイルの磁場は透磁率、巻き数、電流に比例する。巻き数を増やすと抵抗は増すが、小さな電流で目標を達成できる。",
  [1,0,4,0],[["core"],["turns",250,138],["power",235,206],["lift"]],([n,c,j,k],u)=>{
    const i=j/10,b=4*Math.PI*.1*n*i*(c?10:1),r=2*n,w=i*i*r,ok=b>=20&&w<=2;
    R(292,39,160,109,bg,steel,12);
    for(const x of [298,446])for(const y of [45,142])C(x,y,2,dim);
    R(88,177,166,6,steel,dim);
    for(const x of [103,235])R(x,39,8,82,bg,dim);
    if(c)R(90,57,163,44,dim);loop(110,79,123,77,n*5);W(169,25,n*100+"   ·   "+r+" Ω");
    R(108,k&&b>=20?119:158,127,16,steel,ink);bar(310,93,121,b/35);W(370,62,f(b,1)+" mT",mint);W(370,126,f(w)+" W",w>2?red:ink);
    ticks(95,206,410,206,9,3);
    ticks(310,104,431,104,7,2);
    L(310+121*20/35,82,310+121*20/35,102,gold,2);
    L(95,206,410,206);W(51,206,i+" A",gold);
    u.tap("core","鉄心を出し入れ",65,79,()=>[n,1-c,j,0]);
    for(let m=1;m<=4;m++){
      const x=47+50*m;
      if(m===n)L(x,116,x,138,blue,3);
      socket(x,138,steel,6);
      C(x,138,4,m===n?gold:dim);
    }
    u.drag("turns","巻き数を変える",47+50*n,138,x=>[rnd((x-47)/50,1,4),c,j,0]);
    u.drag("power","励磁電流",60+j*35,206,t=>[n,c,rnd((t-60)/35,1,10),0]);
    u.btn("lift","試し吊り",()=>[n,c,j,1]);
    return [!!k&&ok,"B = "+f(b)+" mT    P = "+f(w)+" W",b<20?"鉄心を入れるかアンペア回数を増やして磁場を観察。":"I²R を比べ、電流を下げて節電しよう。"];
  });

lab("dc-motor","始動抵抗の引き継ぎ",
  "逆起電力が 2 V 上がるごとに電流を確認し、2～3 A を外れると一時停止する。静止から始め、抵抗の途中変更は 1 回だけ。終点の 8 V でも範囲を守ろう。",
  "電源から逆起電力を引いた分が抵抗にかかる電圧だ。始動抵抗 2 Ω で 3 区間進み、その後外すとトルクを補える。",
  [0,0,0],[["rheostat",184,215],["run"],["rheostat",106,215],["run"]],([e,r,n,...hist],u)=>{
    const amps=z=>(12-z)/(2+r),i=amps(e),safe=x=>x>=2&&x<=3;
    R(69,45,327,144,"none",dim);battery(69,117,"12 V");part(208,45,r+" Ω");
    for(const y of [65,169])R(363,y-4,66,8,y===65?red:blue);
    for(const x of [345,445])R(x-4,96,8,42,dim);
    C(396,117,52,bg,blue);
    for(let j=0;j<3;j++)L(396,117,...at(396,117,35,tau*(j/3+u.t*e/2)),blue,9);
    socket(396,117,gold,7);
    W(396,211,"2 Ω");W(230,161,"E = "+e+" V",gold);
    for(let j=0;j<5;j++){
      const a=hist[j]||((e===j*2)?i:0),x=132+j*42;
      R(x,75,33,62,steel);R(x,137-10*a,33,10*a,safe(a)?mint:red);
      for(const h of [107,117])L(x-2,h,x+35,h,dim,1,true);
      if(e===j*2)L(x,143,x+33,143,gold,3);
      if(a)W(x+16,94,f(a,1),ink,14);
    }
    R(93,202,221,26,bg,steel);
    L(106,215,301,215,steel,4);
    for(let j=0;j<=5;j++)L(106+39*j,208,106+39*j,222,dim);
    u.drag("rheostat","始動抵抗を微調整",106+39*r,215,e<8?x=>[e,rnd((x-106)/39,0,5),n,...hist]:null);
    u.btn("run","次の停止まで加速",e<8&&safe(i)?()=>{
      const saved=hist.slice();let z=e;
      while(z<8&&safe(amps(z))){saved.push(amps(z));z+=2;}
      return [z,r,n+1,...saved];
    }:null);
    u.btn("stop","再始動",e?()=>[0,r,0]:null);
    return [e===8&&safe(i)&&n===2,"E = "+e+" V     I = "+f(i)+" A   ·   "+Math.max(0,n-1)+" / 1",
      n>2||e===8&&!safe(i)?"終点の電流と途中変更の回数を調べ、始動から別の組み合わせを試そう。":
      i>3?"電流が大きい。直列抵抗を増やそう。":
      i<2?"どの目盛りから電流が不足したかな。始動抵抗を小さくしてみよう。":
      "今なら加速できる。各目盛りは区間の始めの電流を示す。"];
  });

lab("tangent-galvanometer","磁針を隠して N 極の方位を予測しよう",
  "コイルの電流を −150 mA に変えて磁針を隠しました。二つの校正記録を使って N 極の向きを予測し、照準線を合わせてから方位を確認します。許容誤差は 1.5° です。外れたときは N 極のある側のランプが点灯します。",
  "地磁気の水平成分 Bₕ は北向きで、コイルの磁場 Bc は東西方向です。磁針は合成磁場の向きにそろうので、tan θ = Bc/Bₕ は電流に比例します。電流を逆にすると針の振れる側も逆になります。",
  [50,0,0],[["sight",57,57],["inspect"]],([I,m,test],u)=>{
    // North is one ruler height above the pivot. A sight at x/h = m/20
    // therefore picks an azimuth without requiring a degree protractor.
    const q=m/20,t=I/100,theta=v=>Math.atan(v)*360/tau;
    const hit=Math.abs(theta(q)-theta(t))<=1.5,visible=!u.final||test&&hit;
    const side=test&&!hit?Math.sign(t-q):0;
    const x=r=>174+78*r,p=(a,d)=>at(174,135,d,deg(a-90));
    const signed=(a,n=1)=>(a>0?"+":"")+f(a,n),angle=r=>signed(theta(r))+"°";
    const current=i=>signed(i)+" mA";
    // Tangent rule fixed to the magnetic meridian. Purple dots are earlier
    // sightings; no component arrow or scale reading reveals the hidden needle.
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
    if(visible)for(const s of [-1,1]){
      const a=theta(t);
      P([p(a+90,7),p(a,54*s),p(a-90,7)],s>0?red:blue,1,s>0?red:blue,true);
    }
    else{
      C(174,135,54,steel,dim);
      for(const d of [-1,1]){
        C(174+d*25,157,8,side===d?red:bg,dim);
        W(174+d*25,177,d<0?"←":"→",side===d?red:dim,14);
      }
      W(174,157,"N",ink,14);
    }
    L(174,135,x(q),57,gold,2);
    R(x(q)-6,42,12,15,gold,bg,2);socket(174,135,ink);
    if(u.phase===1){
      // Four fixed test currents also allow a return to the first observation.
      [50,75,100,150].forEach((i,j)=>{
        const x=25+82*j;
        R(x-14,205,73,27,i===I?steel:bg,i===I?mint:dim,5);
        socket(x,218,i===I?mint:dim);
        W(x+35,218,i,i===I?mint:ink);
        u.tap("jack"+i,current(i),x,218,()=>[i,i/5,0]);
      });
    }else W(174,221,"θ* = "+angle(q),gold);
    R(348,13,119,214,bg,steel,9);
    W(407,33,current(I),mint);
    W(407,61,"θ "+(visible?angle(t):"—"),red);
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
    if(u.final)u.btn("inspect","方位を確認",test?null:()=>[I,m,1]);
    const note=side<0?"N 極は照準線の左側です":side>0?"N 極は照準線の右側です":"";
    return [!!test&&hit,current(I)+" · θ "+(visible?angle(t):"—")+" · θ* "+angle(q)+" · x/h "+signed(q,2)+(note?" · "+note:""),
      side?note+"。"+(q>=0?"電流が逆になるとコイルの磁場はどちらを向くでしょうか。":"校正時の正接の値に電流の比を掛けて、照準線の向きを修正します。"):
      "二つの電流と正接の値を比べます。負の電流に切り替えると、N 極は磁北のどちら側を向くでしょうか。"];
  });

lab("cyclotron-frequency","イオンの加速位相を保つ",
  "正イオンの旋回周期は 8 μs。交流の周期と最初の極性を決めてイオンを入れよう。3 回ともすき間を通るたびに運動エネルギーを 1 目盛り増やそう。",
  "非相対論的な回転周期は速さに依存しない。半周ごとに電場が反転し、正電荷はすき間を通るたびにエネルギーを得る。",
  [12,-1,0],[["rf",363,194],["launch"]],([p,s,launched],u)=>{
    // Ideal thin gap. Each crossing contributes qU, signed by the travel direction.
    // The half-turn time is fixed, but the orbit radius grows as sqrt(K).
    const v=t=>s*Math.cos(t*tau/p),energy=[],x=t=>275+20*t,y=z=>91-40*z;
    for(const j of [-1,1])P(path(50,t=>at(123+7*j,120,98*j,Math.PI*(t-.5))),dim,2,steel,true);
    for(const d of [-1,1]){
      L(123+d*7,34,123+d*7,207,d*s>0?blue:red,3);
      W(123+d*38,108,d*s>0?"−":"+",d*s>0?blue:red,20);
      for(const y of [84,120,156])mark(123+d*77,y,1,dim);
    }
    R(257,38,201,105,"none",steel,9);
    for(const val of [1,-1])L(268,y(val),450,y(val),steel,1,true);
    L(269,91,451,91,dim);P(path(90,t=>[x(8*t),y(v(8*t))]),mint,3);
    let K=.5,b=70;
    for(let j=0;j<3;j++){
      const sign=(-1)**j,t=4*j,w=sign*v(t),c=w>.999?mint:w<0?red:gold;
      L(x(t),39,x(t),143,dim,1,true);C(x(t),y(v(t)),5,launched?c:dim);
      W(x(t),23,t+" μs",ink,14);
      if(!launched)continue;
      K+=w;
      if(K<=0){W(x(t),157,"×",red);break;}
      energy.push(K);W(x(t),157,f(K),c,15);
      const r=30*Math.sqrt(K),a=123+sign*7;
      A(123-sign*8,b,a,b,c,3);
      P(path(45,z=>[a+sign*r*Math.sin(z*Math.PI),b+sign*r*(1-Math.cos(z*Math.PI))]),c,3);
      b+=2*sign*r;
    }
    C(116+(energy.length%2)*14,b,5,gold);W(120,222,"K₀ = 0.5",ink,14);
    L(275,194,451,194);for(let j=0;j<=8;j++)L(275+22*j,188,275+22*j,200,dim);
    W(363,223,p+" μs");
    u.drag("rf","交流周期",275+22*(p-4),194,x=>[rnd((x-275)/22+4,4,12),s,0]);
    u.btn("phase","初期極性を交換",()=>[p,-s,0]);
    u.btn("launch","イオンを入れる",launched?null:()=>[p,s,1]);
    return [energy.length===3&&K>3.499,"T = "+p+" μs    E₀ "+(s>0?"→":"←")+"    K  "+[.5,...energy].map(z=>f(z)).join(" → "),
      launched&&!energy.length?"最初の電場が進行方向と逆で、イオンはすき間を通り抜けられない。":
      "三つの点は順に右、左、右へ進むときの電場だ。運動エネルギーの増加量を比べよう。"];
  });

lab("mutual-induction","一つの電流ピークと二つの誘導電圧",
  "一次電流の上限は 2 A。三角波の頂点を動かし、右のコイルをずらして相互インダクタンスを変えよう。二次電圧が最初の 2 秒は −6 mV、次の 1 秒は +12 mV になる最小の値を探そう。",
  "電流の増加量と減少量は等しい。減少にかける時間が半分なので、後半は逆向きで 2 倍の電圧になる。電流の上限が低いときはコイルの結合を強めて補える。",
  [3,3,4],[["peak",169,127],["link",355,47]],([d,j,m],u)=>{
    const t=d/2,i=j/2,a=-m*j/d,b=m*j/(6-d),x=45+31*d,y=205-19.5*j;
    R(247,52,216,13,steel,dim);
    loop(257,58,58,53,6);loop(386-15*(m-4),58,53,53,5,blue);
    for(const x of [326,356,386,416])C(x,92,3,x===386-15*(m-4)?blue:dim);
    cart(45,43,231,205);W(130,23,"I₁  "+i+" A",gold,15);
    ticks(45,205,45,49,8,2);
    for(let j=1;j<=4;j++)W(24,205-39*j,j,dim,13);
    for(let k=1;k<6;k++)L(45+31*k,49,45+31*k,205,steel,1);
    if(u.final)L(45,127,231,127,red,2,true);
    P([[45,205],[x,y],[231,205]],gold,3);
    W(140,226,"Δt  "+f(t)+" s  /  "+f(3-t)+" s",ink,14);
    W(356,114,"M = "+m+" mH",blue,15);
    const mid=266+31*d,Y=v=>177-43*v/Math.max(12,Math.abs(a),Math.abs(b));
    R(257,125,205,104,"none",steel);
    for(let n=1;n<6;n++)L(266+31*n,126,266+31*n,228,steel,1,true);
    L(266,177,452,177,dim);P([[266,177],[266,Y(a)],[mid,Y(a)],[mid,Y(b)],[452,Y(b)],[452,177]],mint,3);
    u.drag("peak","三角波の頂点",x,y,(p,q)=>[rnd((p-45)/31,1,5),rnd((205-q)/19.5,1,8),m]);
    if(u.final)u.drag("link","二次コイルを動かす",386-15*(m-4),47,p=>[d,j,2*rnd(2+(386-p)/30,1,4)]);
    return [d===4&&a===-6&&b===12&&i<=2&&m===6,"Iₘ = "+i+" A    U₂ = "+f(a)+" / +"+f(b)+" mV   ·   "+m+" mH",
      i>2?"赤線は電流の上限だ。コイルを近づけると、小さい電流でも同じ電圧を得られるかな。":
      a===-6&&b===12?"波形は合っている。相互インダクタンスを 1 段下げてピーク電流を上げる余地はあるかな。":
      "まず頂点を左右に動かして時間を配分し、それから前後の傾きを比べよう。"];
  });

lab("biot-savart-axis","二つの円環で作る一様磁場",
  "半径 10 cm の 2 個のコイルに同じ向きで等しい電流を流す。間隔を調整して中央を 71～72 μT にし、上の定規で両側のずれが 1% 以内の最大の半幅を 1 cm 刻みで求めよう。",
  "二つの磁場は重ね合わせられる。間隔を半径にして対称に置くと中心で曲率がゼロになり、その近くはほぼ一様になる。",
  [-9,2,1],[["spread",300,168],["span",276,110]],([a,b,s,h=3],u)=>{
    const x=z=>240+12*z,B=z=>[a,b].reduce((r,h)=>r+(h>0?s:1)*50/(1+((z-h)/10)**2)**1.5,0),v=[-h,0,h].map(B);
    cart(44,24,436,130);L(44,41.25,436,41.25,dim,1,true);L(44,77,436,77,ink,1);P(path(72,t=>[x(32*t-16),77-B(32*t-16)/2]),mint,3);
    ticks(72,199,408,199,28,4);
    for(const t of [-1,0,1])W(25,77-36*t,t?72*t:0,dim,12);
    L(44,167,436,167,dim,1,true);
    [-h,0,h].forEach((z,j)=>{C(x(z),77-v[j]/2,4,gold);C(x(z),167,3,dim);});
    for(const [z,k] of [[a,"L"],[b,"R"]]){
      const d=z>0?s:1;
      A(x(z)-14,157-8*d,x(z)-14,157+8*d,gold,2);
      R(x(z)-8,126,16,82,"none",gold,8);W(x(z),222,z+" cm",ink,14);
      if(!u.phase)u.drag("ring"+k,k+" ↔",x(z),168,t=>z<0?[rnd((t-240)/12,-14,-2),b,s]:[a,rnd((t-240)/12,2,14),s]);
    }
    if(u.phase){
      L(x(a),168,x(b),168,dim,2);
      u.drag("spread","間隔を左右対称に変える",x(b),168,t=>{
        const k=rnd((t-240)/12,2,14);return [-k,k,s,h];
      });
    }
    if(u.final){
      const end=x(h);L(x(-h),110,end,110,gold,2);
      for(const z of [-h,h])L(x(z),77-B(z)/2,x(z),110,gold,1,true);
      W(82,110,"±"+h+" cm",gold,14);
      u.drag("span","一様な範囲の半幅",end,110,t=>[a,b,s,rnd((t-240)/12,1,10)]);
    }
    u.btn("reverse",s>0?"右のコイルを逆につなぐ":"同じ向きに戻す",()=>[a,b,-s]);
    W(57,15,s>0?"→ →":"→ ←",gold,15);
    const dev=k=>Math.abs(B(k)/v[1]-1)*100,center=v[1]>=71&&v[1]<=72;
    return [center&&dev(h)<=1&&dev(h+1)>1,v.map(h=>f(h,2)).join("   /   ")+" μT"+(u.final&&v[1]?"   ±"+h+" cm   Δ = "+f(dev(h))+"%":""),
      center?"定規を広げて、ずれが初めて 1% を超える目盛りを探そう。":
      "左右対称に置き、間隔を変えて中央の曲線の曲がり方を見よう。"];
  });

lab("solenoid-field","ケース越しにコイルの長さを測る",
  "青線は電源を切った測定から推定した背景、緑の点は背景を引いた値。電流と単位長さ当たりの巻き数を保ち、金色のコイルの右上を動かす。長さと半径を調整し、予測と緑の点の差の二乗平均平方根を 1 μT 未満にしよう。",
  "背景磁場は軸上で直線的に変わるため、電源を切って二か所で測れば推定できる。差し引いた後の急な変化の位置は主にコイルの長さ、傾きは半径にも依存する。ケースの両端で磁場がゼロになるとは限らない。",
  [-20,6,1,1,1,...Array(40).fill(0)],[["model",340,148]],([z,h,r,on,...log],u)=>{
    // One bit per switch position at each centimetre. A jump between
    // disjoint scans must not invent samples between them.
    const side=(x,t)=>x/Math.hypot(x,t),B=(x,d,t)=>40*(side(x+d,t)-side(x-d,t));
    const raw=(x,p)=>16+.6*x+p*B(x,10,2);
    const dark=log.flatMap((v,j)=>v&2?[j-20]:[]),n=log.filter(v=>v&1).length;
    const lo=dark[0],hi=dark.at(-1),m=dark.length>1?(raw(hi,0)-raw(lo,0))/(hi-lo):0;
    const ref=x=>raw(lo,0)+(x-lo)*m;
    const X=x=>240+10*x,Y=v=>128-v;
    cart(40,24,440,128);
    for(let j=0;j<=100;j+=50)W(19,Y(j),j,dim,14);
    R(40,148,400,42,steel,dim);L(40,174,440,174,ink,1,true);
    for(let j=-20;j<=20;j+=5){L(X(j),183,X(j),195);W(X(j),214,j+"",dim,14);}
    ticks(40,190,440,190,40);
    R(33,145,13,48,bg,dim);R(434,145,13,48,bg,dim);
    for(const x of [39,440])for(const y of [153,183])C(x,y,2.5,dim);
    if(u.final||dark.length>1)L(40,Y(ref(-20)),440,Y(ref(20)),blue,2,true);
    let sum=0;
    log.forEach((bits,j)=>{
      const x=j-20;
      if(bits&1){
        const v=raw(x,1)-(u.final?ref(x):0);
        C(X(x),Y(v),3,mint);
        sum+=(v-B(x,h,r))**2;
      }
      if(bits&2)C(X(x),Y(raw(x,0)),3.2,blue);
    });
    if(!u.final){
      R(X(z)-8,145,16,46,bg,blue);
      L(X(z),Y(raw(z,on)),X(z),168,on?mint:blue,2,true);
      R(358,7,108,40,bg,steel,8);L(385,33,412,33,steel);
      L(385,33,412,on?33:16,on?mint:blue,4);W(372,27,on?"I":"0",on?mint:blue,14);
      W(118,14,"B / μT",dim,14);
      const sample=(t,p)=>[t,h,r,p,...log.map((v,i)=>i-20>=Math.min(z,t)&&i-20<=Math.max(z,t)?v|(p?1:2):v)];
      u.drag("probe","軸に沿って走査する",X(z),174,t=>sample(rnd((t-240)/10,-20,20),on));
      u.tap("supply",on?"電源を切って背景を測る":"電源を入れて全磁場を測る",435,27,()=>sample(z,1-on));
      return [false,"x = "+z+" cm   B = "+f(raw(z,on),1)+" μT   ·   I  "+n+"/41   ·   0 A  "+dark.length+"/41",""];
    }
    const error=Math.sqrt(sum/n);
    P(path(92,t=>[X(t*40-20),Y(B(t*40-20,h,r))]),gold,2);
    loop(X(-h),168,20*h,r*20,2*h+1,gold);
    W(239,14,"B − B₀    /    μT",mint,14);
    u.drag("model","予測用コイルを伸縮する",X(h),168-r*10,(t,v)=>[z,rnd((t-240)/10,3,18),rnd((168-v)/5,1,6)/2,on,...log]);
    return [error<1, "L = "+2*h+" cm   r = "+r+" cm    ·    RMS = "+f(error,2)+" μT",
      "長さで斜面の位置、半径で傾きが変わる。"];
  });

lab("em-spectrum","観測局の二つの周波数窓",
  "通過帯域の下限と上限を動かし、除去する周波数を一つ選ぶ。波長 1 m と 0.5 m を受信し、ほかの三つの局を除く。",
  "波長と周波数は反比例。二つの信号の間にも別の局があり、両端の調節に加えて間を除去する必要がある。",
  [1,9,0],[["low",144,185],["high",288,185],["notch2"]],([a,b,k],u)=>{
    const x=v=>48+48*(v-1),freq=[2,3,4,6,8],active=freq.filter(z=>z>=a&&z<=b&&z!==k);
    R(29,33,423,130,bg,steel,9);
    R(x(a),39,x(b)-x(a),117,"#15363d");L(47,156,435,156);
    for(let n=1;n<=9;n++)L(x(n),38,x(n),156,steel,1,true);
    for(const z of [a,b])L(x(z),38,x(z),185,gold,2);
    L(48,185,432,185,steel,4);
    ticks(48,185,432,185,8,2);
    freq.forEach((z,j)=>{
      const h=[72,42,90,55,76][j];R(x(z)-9,156-h,18,h,active.includes(z)?mint:dim);
      R(x(z)-16,128-h,32,18,bg);
      W(x(z),137-h,z*100+"",ink,14);
      if(j>0&&j<4)u.tap("notch"+j,z*100+" MHz",x(z),23,()=>[a,b,k===z?0:z]);
      if(z===k)L(x(z)-12,41,x(z)+12,150,red,4);
    });
    W(240,216,"MHz",gold);
    W(48,216,"100",dim,13);W(432,216,"900",dim,13);
    u.drag("low","下限周波数",x(a),185,t=>[rnd((t-48)/48+1,1,b-1),b,k]);
    u.drag("high","上限周波数",x(b),185,t=>[a,rnd((t-48)/48+1,a+1,9),k]);
    return [active.join()==="3,6",a*100+"–"+b*100+" MHz    × "+(k?k*100:"–")+" MHz   ·   "+active.length+"/5","光速を波長で割って周波数にし、間にある妨害を探そう。"];
  });

// Shared by the shuttered cover experiment and the full measurement.
const photoEnergies=[18,30,36];
function photoStop(j){return Math.max(photoEnergies[j]-21,0);}
function photocurrent(j,v,flux=1){
  const stop=photoStop(j);
  return stop?100*flux*Math.max(0,1-v/stop):0;
}
kit.studio.photocurrent=photocurrent;

lab("photoelectric","三つの光で二つの停止電圧を探る",
  "B、C の光子エネルギーはそれぞれ 3.0、3.6 eV。走査記録を使い、両方の管で電流がある点とゼロになる点が隣り合う区間を探そう。仕事関数の推定値を調整する。この金属の仕事関数は 0.1 eV の整数倍。",
  "A の光子は仕事関数に届かない。B と C は光子のエネルギーから停止電圧で分かる最大運動エネルギーを引くと、同じ 2.1 eV になる。電流は集電板に届く電子の割合で決まる。",
  [18,1<<18,-1,28],[["bias",192,207],["scan"],["bias",300,207],["scan"],["bias",318,207],["scan"],["guess",258,37]],([v,mask,pick,guess],u)=>{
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
      W(46,y,name+"  "+(energy/10).toFixed(1)+" eV",c,14);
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
          const t=(u.t+.21*k)%1,K=stop*(k+.95)/5,r=v/K;
          const s=t/(1+Math.sqrt(Math.max(0,1-r)));
          const frac=r>=1?4*t*(1-t)/r:2*s-r*s*s;
          C(129+87*frac,y-12+k*6,2.4,mint);
        }
      }
      W(299,y-2,seen?f(i,1)+" nA":"—",seen?ink:dim,14);
      if(u.phase&&j)W(408,y,pair+" V",ready?mint:c,14);
      if(seen)measured[j]=i;
      readings.push(name+" "+(energy/10).toFixed(1)+" eV  "+(seen?f(i,1)+" nA":"—")+(u.phase&&j?" ["+pair+" V]":""));
    }
    if(u.final){
      W(70,37,"φ ≈ "+f(guess/10)+" eV",gold);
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
      "各行は、電流が流れた最大電圧とゼロになった最小電圧。差を 0.1 V まで縮めよう。"];
  });

lab("halflife","減衰曲線を半分に折る",
  "定規を動かさず試料を遮って背景を記録し、遮蔽を外そう。左の正味計数は初めの半分に保ち、右を初めの 8 分の 1 になる時刻へ動かそう。値は統計的な揺らぎを含まない期待値とする。",
  "一定の背景は試料とともに減衰しない。差し引けば同じ時間間隔ごとに残りが半分になる。",
  [0,0,2,13],[["cover"],["base"],["cover"],["second",318,186]],([m,b,j,k],u)=>{
    const x=t=>78+20*t,c=t=>24+(m?0:256*2**(-t/4))-b;
    cart(78,26,410,158);P(path(72,t=>[x(16*t),158-c(16*t)*.45]),mint,3);
    ticks(78,158,398,158,16,4);
    for(const z of [64,128,192,256]){
      const y=158-.45*z;
      L(72,y,78,y,dim,2);
      W(435,y,z,dim,13);
      L(79,y,410,y,steel,1,true);
    }
    R(71,177,334,16,bg,steel);
    L(78,185,398,185,dim,1.5);
    W(243,20,"N₀ = "+c(0)+"   ·   B = "+b);
    for(const [t,h] of [[j,gold],[k,blue]]){
      L(x(t),158-c(t)*.45,x(t),185,h,2,true);C(x(t),158-c(t)*.45,5,h);W(x(t),215,t+" h",h);
    }
    R(23,39,27,132,bg,dim);
    R(19,42,35,13,steel,dim);
    R(19,154,35,13,steel,dim);
    if(!m)for(let p=0;p<4;p++)C(28+p*5,60+90*((u.t+p/4)%1),2.5,mint);
    R(29,66,15,79,m?steel:gold);u.tap("cover","遮蔽を開閉",37,104,()=>[1-m,b,j,k]);
    u.btn("base","背景を記録",m?()=>[m,24,j,k]:null);
    u.drag("first","一つ目の時間尺",x(j),185,a=>[m,b,rnd((a-78)/20,0,k-2),k]);
    u.drag("second","二つ目の時間尺",x(k),185,a=>[m,b,j,rnd((a-78)/20,j+2,16)]);
    return [!m&&b>0&&c(j)*2===c(0)&&c(k)*8===c(0),"B = "+b+"    N₁ = "+f(c(j),1)+"    N₂ = "+f(c(k),1),b?"開始から最初の印と次の区間を比べよう。":"閉じると背景だけが残る。まずその値を記録。"];
  });

lab("millikan","撮り逃した油滴の変化を読み取る",
  "同じ油滴がもう 1 個の電子を捕らえた。極板間隔は 4 mm から 6 mm に変わるが、浮力を差し引いた重さは変わらない。4 枚目の電圧を設定してからシャッターを切り、電気力とこの重さの差を 2% 以内にしよう。",
  "静止浮遊の条件は neV/d = W。極板間隔が一定の写真では、1/V の 1 目盛りが電子 1 個に対応する。余分な電子は A、B、C で順に 4、5、7 個。撮り逃したのは 6 個で約 133.3 V の状態だった。4 枚目は 8 個で極板間隔も広がる。nV/d を一定に保つには 150 V が必要になる。",
  [15,1,114,0,0,0],[["preset",220,203],["expose"]],([g,n,v,test,tag,lost],u)=>{
    // Wd/e = 800 V for the three calibration photographs. The new gap
    // is 3/2 as wide; an unchanged nV would no longer suspend this drop.
    const delta=g/20,net=((n+4)*v-1200)/1200,hit=Math.abs((n+4)*v-1200)<=24;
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
        u.drag("gap","電圧の逆数の等間隔目盛り",x(5+delta),148,a=>[rnd((a-103)/3.4,10,32),n,v,0,tag,lost]);
        return [false,gap+" · A/B/C  5, 6.25, 8.75 kV⁻¹ · d = 4 mm",""];
      }
      // Restore the missing exposure in both sequence and voltage.
      // Keep the measured originals untouched while n and the film move.
      const px=tag===1?159:320,py=tag?237-lost:153;
      for(const [i,x] of [159,320].entries()){
        W(x,14,"200",dim,14);
        L(x,37,x,137,steel,5);
        for(let j=0;j<=10;j++)L(x-(j%5?6:11),37+10*j,x+7,37+10*j,dim,1.6);
        if(tag===i+1)W(x,158,voltage(lost),mint,14);
        else if(i===0||tag)W(x,158,"100",dim,14);
      }
      R(px-16,py-10,32,20,blue,ink,3);
      for(const d of [-1,1])L(px+12*d,py-6,px+12*d,py+6,bg,2);
      u.drag("jump","撮り逃した電圧を補う",px,py,(x,y)=>{
        const next=x<240?1:2;
        if(Math.abs(x-(next===1?159:320))>48)return [g,n,v,0,tag,lost];
        return [g,n,v,0,next,2*rnd((237-y)/2,50,100)];
      });
      L(56,185,424,185,steel,5);
      for(let j=1;j<=9;j++){
        const x=56+46*(j-1);
        C(x,185,5,j===n?gold:dim,bg);
        W(x,212,j,j===n?gold:ink);
      }
      u.drag("count","1 枚目の余分な電子の数",56+46*(n-1),185,x=>[g,rnd((x-56)/46+1,1,9),v,0,tag,lost]);
      return [false,gap+" · nV   A "+200*n+" V · "+(tag===1?"A–B":tag===2?"B–C":"?")+"   "+(tag?(n+tag)+" × "+voltage(lost)+" = "+voltage((n+tag)*lost):"—"),""];
    }
    // No position, force or drift reading exists until the next exposure.
    const dy=clamp(net*225,-43,43);
    for(const x of [24,262])R(x-3,24,6,136,steel,dim);
    for(const [h,c,t] of [[25,red,"+"],[159,blue,"−"]]){
      R(31,h-5,223,10,c);W(12,h,t,c);
    }
    for(let j=0;j<5;j++)A(53+j*44,40,53+j*44,144,steel,1.5);
    L(33,92,252,92,dim,1.5,true);ticks(236,142,236,42,10);
    C(143,92,58,test?"none":bg,steel,4);
    if(test){
      C(143,92-dy,10,gold);W(143,91-dy,"−",bg);
      if(Math.abs(dy)>2)A(174,92,174,92-dy,hit?mint:red);
    }else{
      for(let i=0;i<8;i++)L(...at(143,92,21,i*tau/8),...at(143,92,56,(i+1)*tau/8),steel,3);
      C(143,92,17,steel,dim);
    }
    R(278,15,188,153,bg,steel,9);
    for(let j=0;j<4;j++){
      const y=35+j*37,c=j===3?gold:ink;
      W(296,y,"ABCD"[j],c);W(339,y,"n="+electrons(j),c);W(413,y,voltage(j===3?v:history[j]),c);
    }
    L(287,127,455,127,steel);
    W(145,180,"d    4 mm  →  6 mm",gold,15);
    L(40,203,440,203,steel,6);ticks(40,203,440,203,40,4);
    for(let i=60;i<=260;i+=40)W(40+2*(i-60),225,i,dim,14);
    R(40+2*(v-60)-6,194,12,18,gold,bg,2);
    u.drag("preset","極板間の電圧を設定",40+2*(v-60),203,x=>{
      const next=rnd((x-40)/2+60,60,260);
      return [g,n,next,next===v?test:0,tag,lost];
    });
    if(!test)u.tap("expose","シャッターを切る",143,92,()=>[g,n,v,1,tag,lost]);
    return [!!test&&hit,"A "+n+" × 200 V / 4 mm · D "+(n+4)+" × "+voltage(v)+" / 6 mm · (Fₑ − W)/W "+(test?(net>0?"+":"")+f(net*100,2)+"%":"—"),
      !test?"電場の強さは電圧を極板間隔で割った値。A と D で、何と何の積を一定にすればよいかな。":
      net>0?"油滴が上がった。電気力が浮力を差し引いた重さを上回っている。電子がさらに 1 個増えると、浮遊に必要な電場の強さはどう変わるかな。":"油滴が下がった。電気力が足りない。極板間隔が変わると、nV が同じでも電気力が変わる。"];
  });

lab("rutherford","散乱ビームを横の検出器へ",
  "入射ビームの高さと運動エネルギーを変え、上 90°（K₀）と下 45°（2K₀） の検出器を別々に狙う。角度の許容差は 2°。",
  "クーロン斥力で粒子は核から離れる。衝突パラメーターや運動エネルギーを増やすと散乱角は小さくなる。上下の標的には別の側から入る必要がある。",
  [45,1,0],[["energy"],["shoot"],["energy"],["offset",54,144],["shoot"]],([b,e,k],u)=>{
    const a=2*Math.atan2(20/e,Math.abs(b))*(b<0?-1:1),t=a*360/tau,ok=e===1&&Math.abs(t-90)<=2?1:e===2&&Math.abs(t+45)<=2?2:0;
    // Parametric repulsive hyperbola, including head-on reflection at b = 0.
    const y=120-b,g=20/e,h=Math.hypot(g,b);
    const orbit=path(150,p=>{
      const q=Math.exp(10*p-5);
      return [231+(b*b-g*g)*q/(2*h)-g-h/(2*q),120-b-g*b*q/h];
    }).filter(([x,y])=>x>49&&x<452&&y>16&&y<224);
    C(231,120,100,"none",steel,2);
    for(let j=0;j<36;j++)L(...at(231,120,100,j*tau/36),...at(231,120,j%3?104:109,j*tau/36),dim,1);
    R(17,31,14,178,bg,dim);
    ticks(32,41,32,199,16,4);
    R(25,y-8,44,16,steel,dim);
    L(69,y,107,y,gold,1,true);
    C(231,120,11,red);W(231,120,"+",bg);L(44,120,454,120,steel,1,true);
    P(orbit,gold,3);C(...orbit[Math.floor(u.t*(orbit.length-1))],5,mint);
    for(const [i,r,q] of [[1,90,90],[2,-45,93]]){
      const t=-deg(r),shift=i===1?20:-10/Math.tan(Math.PI/8);
      const [x0,y0]=at(231+shift*Math.sin(t),120-shift*Math.cos(t),q,t);
      L(...at(x0,y0,13,t+Math.PI/2),...at(x0,y0,13,t-Math.PI/2),k&i?mint:gold,4);
      part(x0+55,y0,r+"°",k&i?mint:dim);
    }
    W(392,38,"K = "+e+" K₀");W(388,77,"b = "+b);
    u.drag("offset","入射位置",54,y,(x,z)=>[rnd(120-z,-79,79),e,k]);
    u.btn("energy","エネルギーを変更",()=>[b,e%3+1,k]);u.btn("shoot","検出器へ発射",()=>[b,e,k|ok]);
    return [k===3,"θ = "+f(t,1)+"°    ·    "+(k===3?2:k?1:0)+"/2","核のどちら側を通るか決めて距離を調整。角度は遠方の出射方向で判定する。"];
  });

lab("blackbody","星の光からその大きさを求めよう",
  "基準星は 3000 K です。星 X はその 2 倍の距離にあり、受け取る総放射フラックスの比は 0.444 です。測ったピーク波長から模型の温度を決め、絞りを動かして半径を調整し、露光して比べます。ピーク波長の差は 25 nm 以内、フラックス比の差は 0.02 以内にします。",
  "ピーク波長が約 725 nm なら温度は 4000 K です。距離が 2 倍なので、光度比はフラックス比の 4 倍で約 1.78 です。L ∝ R²T⁴ より、星 X の半径は基準星の 0.75 倍と求まります。",
  [1,420,6000,8,0],[["heater",302,194],["iris",155,109],["expose"]],([d,lambda,T,r,test],u)=>{
    const color=t=>t<=3000?"#ffac69":t<=4000?"#ffd3a4":t<=5000?"#fff1ce":t<=6000?"#fff7e9":"#d5e6ff";
    if(!u.phase){
      const flux=16/(d*d),x=h=>65+68*(h-1);
      for(const [cx,t,c] of [[67,3000,gold],[189,6000,blue]]){
        C(cx,75,43,color(t),c,2);
        for(let j=0;j<16;j++)C(...at(cx,75,35*Math.sqrt((j+.5)/16),2.4*j),1+j%2,j%2?"#ffffff77":"#93493333");
        W(cx,138,t+" K",c);W(cx,16,"R₀",dim,14);
      }
      W(354,28,"F / F₀",ink);
      // The area under the spectrum is bolometric flux. The reference
      // and calibration star are shown to physical radius, not angular size.
      for(const [y,v,c] of [[67,1,gold],[110,flux,blue]]){
        bar(264,y,136,v/16,c);W(435,y,f(v),c);
      }
      L(272.5,51,272.5,126,ink,1,true);
      L(65,187,405,187,steel,7);
      for(let i=1;i<=6;i++){L(x(i),177,x(i),197,dim);W(x(i),216,i+" d₀",dim,14);}
      R(x(d)-14,175,28,23,steel,blue);
      L(x(d)-8,168,x(d)+11,168,ink,10);L(x(d)-10,160,x(d)-10,176,blue,5);
      u.drag("range","観測距離を変える台車",x(d),187,t=>[rnd((t-65)/68+1,1,6),lambda,T,r,0]);
      return [false,"d = "+d+" d₀ · L / L₀ = 16 · F / F₀ = "+f(flux,3),""];
    }
    // Planck spectra are normalised separately at their wavelength peaks.
    const intensity=(nm,peak)=>{
      const q=peak/nm;
      return q**5*Math.expm1(4.965114)/Math.expm1(4.965114*q);
    };
    const measured=2898000/4000,peak=2898000/T,lum=(r/8)**2*(T/3000)**4,flux=lum/(d*d);
    if(!u.final){
      const x=nm=>48+(nm-360)*.4,y=v=>151-103*v,p=x(lambda);
      cart(48,39,432,151);
      for(let j=0;j<8;j++)R(x(380)+j*20,154,20,7,[violet,"#736eff",blue,mint,"#bbd779",gold,"#ffa16b",red][j],"none",0);
      for(const t of [360,600,840,1080,1320]){
        L(x(t),41,x(t),151,steel,1,true);W(x(t),219,t,dim,14);
      }
      W(111,20,"X  ·  2 d₀",blue);W(328,20,"F / F₀ = 0.444",mint);
      P(path(110,t=>[x(360+960*t),y(intensity(360+960*t,measured))]),violet,3);
      L(p,40,p,179,gold,2);C(p,y(intensity(lambda,measured)),5,gold);
      L(48,184,432,184,steel,7);ticks(48,184,432,184,24,3);
      R(p-8,171,16,25,bg,gold);
      W(458,218,"nm",dim,13);
      u.drag("slit","分光器のスリットを動かす",p,184,t=>[d,360+10*rnd((t-48)/4,0,96),T,r,0]);
      return [false,lambda+" nm · S / Sₘ = "+f(intensity(lambda,measured),4)+" · F / F₀ = 0.444",""];
    }
    // A comparison source at the same model distance as X. The circular
    // iris changes its emitting area. The unknown star is never drawn to scale.
    const cx=107,cy=109,radius=8*r;
    C(cx,cy,94,steel,dim,4);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      L(...at(cx,cy,radius,a),...at(cx,cy,88,a+.48),bg,3);
    }
    C(cx,cy,radius,color(T),gold,2);
    for(const s of [-1,1])L(cx+radius*s,cy-6,cx+radius*s,cy+6,bg,2);
    W(cx,221,f(r/8,3)+" R₀",gold);
    u.drag("iris","模型星の半径を変える絞り",cx+radius,cy,(x,y)=>{
      const n=rnd(Math.hypot(x-cx,y-cy)/8,1,10);
      return [d,lambda,T,n,r===n?test:0];
    });
    const X=w=>231+222*(w-360)/960,Y=h=>117-73*h;
    W(341,20,"X   "+lambda+" nm   ·   "+d+" d₀",violet);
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
    });
    const spectral=Math.abs(peak-lambda)<=25,fit=Math.abs(flux-4/9)<=.02;
    const setting=T+" K · "+f(r/8,3)+" R₀";
    return [test&&spectral&&fit,setting+(test?" · "+f(peak,1)+" nm · F/F₀ "+f(flux,3)+(spectral&&fit?" · L/L₀ "+f(lum,3):""):" · X "+lambda+" nm · F/F₀ 0.444"),
      !test?"ピーク波長と温度の積が約 2.898 × 10⁶ nm·K になることから温度を求めます。距離が異なる場合、まずフラックス比を光度比に換算します。":
      !spectral?peak>lambda?"緑で示した模型のピークが長波長側にずれています。基準星と較正用の星では、どちらのピーク波長が短かったでしょうか。":"緑で示した模型のピーク波長が短すぎます。絞りを変えるとピークの位置は動くでしょうか。":
      flux>4/9?"スペクトルは一致しましたが、模型は明るすぎます。二つの星までの距離を比べて、光を放つ面積を調整します。":"ピークは一致しましたが、模型は暗すぎます。フラックスは光を放つ球の半径の 2 乗に比例します。"];
  });

lab("radiation-shielding","透過信号を選別する",
  "各ビームは同じ強さの八本に分かれ、二枚の板には光を弱めない継ぎ目が一本ずつ重なっている。B の継ぎ目をずらし、青の期待計数が 27 以上、金が 28 以下になるよう厚さを調整しよう。",
  "重なった継ぎ目だけで 32 カウントが通る。ずらせば各光路は少なくとも一枚を通過する。同じ光路では透過率を掛け、別の光路の計数は足し合わせる。",
  [0,0,3],[["seam",228,80],["wedgeA",120,191]],([a,b,g],u)=>{
    let h=256*2**(-a-2*b),v=256*2**(-2*a-b);
    if(u.final){
      // Each uniform sub-beam starts with 32 counts. A seam bypasses
      // the corresponding material entirely, independently in both colours.
      for(const [y,c,p,q] of [[30,blue,a,2*b],[103,gold,2*a,b]]){
        let total=0;
        R(10,y-3,19,63,steel,c);R(353,y-3,14,63,steel,c);
        for(let j=0;j<8;j++){
          const z=y+j*8,t=2**(j===3?0:-p),w=t*2**(j===g?0:-q);
          total+=32*w;
          for(const [x,r] of [[108,j===3?0:a],[293,j===g?0:b]]){
            if(r)R(x-8*r,z-3,16*r,6,steel,"none",0);
          }
          L(29,z,108,z,c,3.5);L(108,z,293,z,c,3.5*t**.5);
          L(293,z,353,z,c,Math.max(.45,3.5*w**.5));
          if(j===3&&j===g)C(343,z,3,red);
        }
        if(c===blue)h=total;else v=total;
        for(const [x,r,j] of [[108,a,3],[293,b,g]]){
          const z=y+8*j;
          L(x-8*r-4,z-4,x+8*r+4,z-4,ink,2);
          L(x-8*r-4,z+4,x+8*r+4,z+4,ink,2);
        }
        part(420,y+26,f(total,1),c);
      }
      W(108,13,"A   ½   ¼",blue,14);W(293,13,"B   ¼   ½",gold,14);
      L(228,30,228,86,dim);L(228,30+8*g,279-8*b,30+8*g,ink,2);
      u.drag("seam","B の継ぎ目を移動",228,30+8*g,(x,y)=>[a,b,rnd((y-30)/8,0,7)]);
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
    for(const [x,q,l,col] of [[40,a,"A",blue],[280,b,"B",gold]]){
      P([[x,190],[x+160,156],[x+160,190],[x,190]],col,2);
      L(x+40*q,190,x+40*q,190-8.5*q,col,4);
      for(let j=0;j<=8;j++)L(x+j*20,187,x+j*20,193,dim);
      W(x+80,220,l+"  "+f(q),col);
      u.drag("wedge"+l,l+" ↔",x+40*q,191,t=>{
        const k=rnd((t-x)/20,0,8)/2;return l==="A"?[k,b,g]:[a,k,g];
      });
    }
    return [h>=27&&v<=28,"A "+a+"    B "+b+"   ·   "+f(h)+" / "+f(v),
      g===3?"最も明るい直線を見よう。二枚とも厚くしても、この光路はどれだけの材料を通る？":
      h<27?"上の分数を比べよう。青を金より大きく弱めるのはどちらの材料だろう。":
      "二枚を通る六本と一枚だけを通る二本を分けて見よう。どちらの板を厚くすると金の計数が速く減る？"];
  });

lab("cathode-ray-em","速度選別から比電荷へ",
  "電子線を 1 mT の直交場に通す。電場を調節して直進させ、その後電場を切り、曲率半径を誤差 0.2 cm 以内で測って比電荷を求める。",
  "直進時は v = E/B。電場を切ると磁力が向心力となるので比電荷の大きさは v/(Br)。",
  [5,0,3,0],[["plates",210,204],["off"],["ruler",200,120]],([j,m,r,h],u)=>{
    const E=j*1000,B=.001,speed=8.8e6,r0=speed/(1.76e11*B)*100,d=E-speed*B;
    const h0=m?48:90;
    R(10,h0-16,31,32,steel,dim);
    L(20,h0-9,20,h0+9,gold,3);
    R(39,h0-7,15,14,steel,dim);
    for(let i=0;i<6;i++)for(let h=0;h<3;h++)mark(120+i*46,43+h*55,-1,steel);
    if(!m){
      for(const y of [25,155])L(100,y,376,y,y===25?red:blue,6);
      R(358,32,10,117,bg,dim);
      ticks(371,36,371,144,18,3);
      P(path(42,p=>[88+p*275,90-.006*d*p*p]),mint,3);A(29,90,86,90,gold);
      L(90,204,390,204);W(240,180,f(E/1000,1)+" kV/m");
    }else{
      A(31,48,128,48,gold);P(path(47,p=>at(128,120,72,(p-.5)*Math.PI)),mint,3);
      R(128,114,14.4*r,13,bg,gold);
      ticks(128,120,128+14.4*r,120,2*r,2);
      socket(128,120,ink,5);
      L(128,120,128+14.4*r,120,gold,3);W(311,120,f(r,1)+" cm");
    }
    if(m)u.drag("ruler","半径の定規",128+14.4*r,120,t=>[j,m,rnd((t-128)/7.2,4,18)/2,0]);
    else{
      const z=.006*d;
      W(420,85,"Δy",ink,15);W(420,106,f(z,1),h?mint:gold,16);
      L(90,90,370,90,dim,1,true);
      if(h)C(363,90-z,7,"none",gold,2);
      if(u.phase){
        for(let t=0;t<=20;t++)L(90+15*t,199,90+15*t,209,dim);
        for(const [old] of u.prior)C(363,90-6*(old-8.8),3,blue);
        u.drag("plates","電場を調整",90+150*(j-8),204,x=>[8+rnd((x-90)/15,0,20)/10,0,r,0]);
      }else{
        ticks(90,204,390,204,15);
        u.drag("plates","電場を調整",90+20*j,204,x=>[rnd((x-90)/2,0,150)/10,0,r,0]);
      }
      u.btn("mark","ビームの端に印を付ける",()=>[j,0,r,1]);
    }
    u.btn("off",m?"電場を戻す":"電場を切る",()=>[j,m?0:+(Math.abs(d)<1),r,h]);
    return [!!m&&Math.abs(r-r0)<.2,m?"e/m ≈ "+f(E/(B*B*r*.01)/1e11,3)+" × 10¹¹ C/kg":"E = "+f(E/1000,1)+" kV/m   ·   B = 1 mT   Δy = "+f(.006*d,1)+(h?" ✓":""),m?"中心から右端の軌道までを測ろう。":"出口を入口の高さに戻し、速さを確定して電場を切ろう。"];
  });

lab("spectroscopy","混合スペクトルの残線を消す",
  "校正は完了した。上段は遠くの気体から来た光だ。光源の組み合わせを選び、全波長の伸縮率 z を調節して、上下の線を過不足なく重ねよう。",
  "装置のずれはどの波長でも同じ nm 数だけ補正する。遠くの気体では全波長に 2% の赤方偏移があり、長波長の線ほど移動量が大きい。",
  [0,0],[["lamp1"],["stretch",304,207]],([m,d],u)=>{
    const refs=[[410,434,486,656],[405,436,546,578],[447,502,588,668]];
    const target=[...refs[0],...refs[2]].map(h=>h*(u.final?204:200));
    const meas=refs.flatMap((z,i)=>m&(1<<i)?z:[]).map(h=>u.final?h*(200+d):200*(h+d-6));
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
    ["H","Hg","He"].forEach((k,i)=>{W(89+i*143,168,k,m&(1<<i)?mint:dim);u.tap("lamp"+i,k,128+i*143,168,()=>[m^(1<<i),d]);});
    if(u.final){
      L(175,207,368,207);W(95,207,"z = "+f(d/2)+" %",blue,15);
      for(let j=-4;j<=8;j++)L(240+16*j,201,240+16*j,213,dim);
      u.drag("stretch","波長の伸縮率",240+16*d,207,t=>[m,rnd((t-240)/16,-4,8)]);
    }else{
      ticks(140,207,340,207,20);
      W(95,207,"nm",dim,14);
      L(140,207,340,207);
      u.drag("align","波長補正",240+10*d,207,a=>[m,rnd((a-240)/10,-10,10)]);
    }
    const n=meas.filter(h=>target.includes(h)).length;
    return [n===target.length&&n===meas.length,(u.final?"z = "+f(d/2)+" %":"Δλ = "+d+" nm")+"    ·    "+n+"/"+target.length+"   +   "+(meas.length-n),
      n===8?"下段で赤い点が残る線を探し、その光源が必要か考えよう。":
      "上段で対応する線がない所が金の点、下段で余った線が赤い点だ。伸縮率の 1 目盛りは 0.5%。"];
  });

lab("solar-cell","日没まで屋上の気象観測所に電力を供給",
  "観測所は常に 40 W、送信時はさらに 20 W を使う。蓄電池は最初に 10 Wh、満充電で 15 Wh。各列でパネルを1枚バイパスできる。共通負荷を調整し、送信する1時間を選ぼう。5時間ずっと電力を供給し、最後に 5 Wh 以上残す。",
  "日陰のパネルをバイパスすると直列回路の電流を増やせるが、電圧はパネル1枚分下がる。総発電量が同じでも満充電後の余剰分は蓄えられない。送信が早すぎると電力が不足し、遅すぎると再充電が間に合わない。",
  [9,0,0,0,0],[["bridge0",140,24],["bridge2",272,118],["load",217,157],["send2"]],([r,a,b,c,hour],u)=>{
    const X=j=>74+j*66,links=[a,b,c];
    const powers=[1,0,3].map((shadow,n)=>{
      const bridge=links[n],cap=shadow&&bridge!==shadow?1:3;
      // An ideal converter presents R to the panels. Its output feeds the
      // station, then the store. Array V and I are upper limits, not grants.
      const i=Math.min(cap,(bridge?15:20)/r),power=i*i*r;
      const h=u.final?24+n*47:38+n*55,duration=n===1?3:1;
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
        return [r,...next,hour];
      });
      return power;
    });
    const [am,mid,pm]=powers,sum=am+3*mid+pm,rail=u.final?157:207;
    L(77,rail,385,rail,dim,4);
    for(let k=1;k<=12;k++)L(49+k*28,rail-7,49+k*28,rail+7,dim);
    W(435,rail,r+" Ω",gold);
    u.drag("load","共通の負荷",49+28*r,rail,x=>[rnd((x-49)/28,1,12),...links,hour]);
    const read="R "+r+" Ω · "+powers.map(p=>f(p,1)).join(" / ")+" W · Σ "+f(sum,1)+" Wh";
    if(!u.final)return [false,read,"各列の電力量は電力に時間を掛けて求める。"];
    let stock=10,lost=0,cut=0;
    const store=[am,mid,mid,mid,pm].map((p,j)=>{
      const next=stock+p-40-(j===hour?20:0),lack=next<0,on=j===hour;
      lost+=Math.max(0,next-15);cut+=Math.max(0,-next);
      stock=clamp(next,0,15);
      const x=12+93*j,col=lack?red:mint;
      R(x,180,85,50,bg,on?gold:steel,8);
      R(x+33,188,41,18,"none",dim,3);R(x+74,194,4,6,dim);
      if(stock)R(x+36,191,35*stock/15,12,col);
      if(lack)W(x+54,197,"!",red,16);
      W(x+55,217,f(stock,1),col,14);
      W(x+16,189,j+1,on?gold:dim,14);
      if(on)L(x+10,230,x+75,230,gold,4);
      u.tap("send"+j,["1時間目に送信","2時間目に送信","3時間目に送信","4時間目に送信","5時間目に送信"][j],x+16,214,
        ()=>[r,a,b,c,j]);
      return lack?"!":f(stock,1);
    });
    return [cut===0&&stock>=5,read+" · 送信 "+(hour+1)+" · 残量 "+store.join("→")+" Wh · 不足 "+f(cut,1)+" Wh · 余剰 "+f(lost,1)+" Wh",
      cut?(a!==1||c!==3?"各列のクリップを左の輪に戻すとバイパスは外れる。直列回路の電流を制限するのはどのパネル？ まず朝と夕方の列に注目しよう。":
      "感嘆符はその時間の電力不足を表す。送信直前の残量はいくら？ 別の時間を選び、残量の変化を見よう。"):
      "各欄はその時間が終わった時点の残量を示す。満充電後の余剰分は蓄えられない。送信後に再充電する時間はあるかな？"];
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
  return {values,min,step,heights,best,bins,width,n,last:samples.at(-1)};
}

lab("geiger-statistics","計数器の十秒を配分",
  "試料と背景を合わせて毎秒36回、背景だけで毎秒4回。10秒をどう配分すると正味計数率の予想標準偏差が最小になるかな？ 前後0.5秒の配分も記録して確かめよう。",
  "独立な計数率の差を取ると分散は足し合わされる。時間を計数率の平方根に比例させると合計の分散が最小になる。測定ごとに正味計数率は変わっても、予想標準偏差は時間配分で決まる。",
  [4,0],[["split",312,193],["sample"],["split",348,193],["sample"],["split",330,193],["sample"]],(state,u)=>{
    const [j,hist,...counts]=state;
    const {values,min,step,heights,best,bins,width,n,last}=counterProfile(state);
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
    R(46,151,388,32,bg,steel,9);
    R(60,161,x(j)-60,12,mint);R(x(j),161,420-x(j),12,gold);
    for(let k=1;k<20;k++){
      L(x(k),186,x(k),200,dim,1);
      if(hist&(1<<k))C(x(k),178,3,ink);
    }
    W(126,220,"36/s   "+j/2+" s",mint);W(357,220,"4/s   "+(10-j/2)+" s",gold);
    u.drag("split","計時の境界",x(j),193,t=>[rnd((t-60)/18,1,19),hist,...counts]);
    u.btn("sample",n?"もう一度測定":"1 回数える",()=>{
      const next=Array.from({length:19},(_,k)=>counts[k]||0);
      next[j-1]++;
      return [j,hist|(1<<j),...next];
    });
    const measured=n?" · ("+last.a+"/"+(j/2)+" − "+last.b+"/"+(10-j/2)+") = "+f(last.net)+" s⁻¹":"";
    return [best,"σ = "+values.map(v=>v==null?"—":f(v,4)).join(" / ")+" s⁻¹"+measured,
      "左図は現在と前後の配分の予想標準偏差を拡大したもの。36/t₁ + 4/t₂ の変化を比べよう。右図は測定ごとの正味計数率。同じ配分で何度か測り、ばらつきを見よう。"];
  });
kit.studio.labs.get("geiger-statistics").profile=counterProfile;

lab("atom-structure","同位体イオンの二組",
  "先ほどのナトリウムイオンの構成から模型の粒子を入れ替えよう。質量数 24、25 の順にマグネシウムイオンを保存する。電荷はいずれも +2e。マグネシウムの原子番号は 12 だ。",
  "陽子数が元素を決め、陽子と中性子の合計が質量数。同じ元素の同位体イオンは電荷が等しくても質量が異なる。",
  [10,11,11,0],[["p",378,53],["n",378,111],["store"],["n",396,111],["store"]],([p,n,e,k],u)=>{
    const a=p+n,z=p-e;
    for(const r of [59,78,99])C(141,120,r,"none",steel);
    for(let i=0;i<e;i++){
      const j=i<2?0:i<10?1:2,h=[2,8,e-10][j];
      C(...at(141,120,[59,78,99][j],tau*((i-[0,2,10][j])/h+u.t)),5,blue);
    }
    for(let j=0;j<a;j++)C(...at(141,120,8*Math.sqrt(j),j*2.4),6,(j*p)%a<p?red:dim,bg,1);
    for(const [i,t,v,c] of [[0,"p",p,red],[1,"n",n,dim],[2,"e",e,blue]]){
      const y=53+58*i;
      W(369,y-25,t+"   "+v,c);W(288,y-25,"7",dim,13);W(450,y-25,"16",dim,13);
      L(288,y,450,y,steel,4);
      for(let j=0;j<10;j++)C(288+18*j,y,5,j+7<=v?c:bg,c,1);
      u.drag(t,["陽子の数","中性子の数","電子の数"][i],288+18*(v-7),y,x=>[p,n,e,k].map((a,j)=>j===i?rnd((x-288)/18,0,9)+7:a));
    }
    for(let j=0;j<2;j++){
      R(33+35*j,202,31,24,bg,k>j?mint:steel);
      if(k>j)W(48+35*j,214,24+j,mint,14);
    }
    W(373,211,"A = "+a+"   q/e = "+z,gold);
    u.btn("store","イオンを保存",k<2?()=>[p,n,e,k+ +(p===12&&z===2&&a===24+k)]:null);
    return [k===2,"Z = "+p+"     A = "+a+"     q/e = "+z+"   ·   "+k+"/2",k?"質量数だけを変える粒子はどれ？":"まず元素と電荷を合わせ、次に質量数を調整しよう。"];
  });

lab("bohr-hydrogen","水素原子一個で三つの光",
  "n = 4 から始めて、右の光子を遷移先の準位へ運ぼう。赤外、可視、紫外の順で 1 個ずつ放出する。エネルギー差は 1240 を波長（nm）で割って見積もろう。",
  "光子のエネルギーは準位の差。水素の低い準位は間隔が広く、最後に基底状態へ戻ると最大エネルギーの紫外光子が出る。",
  [4,0],[["line2",215,83],["line3",215,139],["line0",215,195]],([n,error,...v],u)=>{
    const energy=j=>-13.6/(j*j),w=j=>1240/j,band=h=>w(h)>750?0:w(h)>=380?1:2,y=j=>251-j*56;
    for(let j=1;j<=4;j++){
      const h=y(j);L(53,h,242,h,n===j?gold:dim,3);W(137,h-15,"n="+j+"  "+f(energy(j))+" eV",ink,14);
      if(n===j)C(220,h,7,gold);
      if(!u.final)u.tap("to"+j,"n = "+j,30,h,j<n?()=>[j,0,...v,energy(n)-energy(j)]:null);
      else if(j<n)C(220,h,14,"none",dim,2);
    }
    for(let h=4,j=0;j<v.length;j++){
      const dest=Math.round(Math.sqrt(-13.6/(energy(h)-v[j])));
      A(68+12*j,y(h)+4,68+12*j,y(dest)-6,[red,gold,violet][band(v[j])],2);
      h=dest;
    }
    if(u.final){
      // Each offered photon is a real hydrogen line, including a transition that skips a level.
      [[2,1],[4,2],[4,3],[3,2]].forEach(([a,b],j)=>{
        const e=energy(a)-energy(b),c=[red,gold,violet][band(e)],h=31+57*j;
        const used=v.includes(e);
        R(254,h-17,69,34,bg,steel,11);
        for(const x of [258,319])L(x,h-10,x,h+10,dim,3);
        wave(263,317,h,6,2+band(e)*2,u.t*tau,used?steel:c);
        W(371,h,f(w(e),0)+" nm",used?dim:c);
        u.drag("line"+j,f(w(e),0)+" nm",440,h,!used&&n>1?(x,t)=>{
          const dest=rnd((251-t)/56,1,4);
          if(x<42||x>258||Math.abs(t-y(dest))>27||dest>=n)return [n,1,...v];
          const required=energy(n)-energy(dest);
          if(Math.abs(e-required)>.0001)return [n,e>required?2:3,...v];
          return [dest,0,...v,e];
        }:null);
      });
    }else{
      ["IR","VIS","UV"].forEach((name,j)=>{
        const h=54+j*68,c=[red,gold,violet][j],e=v.find(k=>band(k)===j);
        part(347,h,name,e?c:dim,50);
        if(e){wave(259,316,h,6,2+j*2,u.t*tau,c);W(417,h,f(w(e),0)+" nm",c,14);}
      });
    }
    u.btn("excite","再励起",()=>[4,0]);
    const message=["","下の準位に合わせよう","光子のエネルギーが大きすぎる","光子のエネルギーが足りない"][error];
    const reading="n = "+n+"   ΣE = "+f(v.reduce((a,b)=>a+b,0),3)+" eV   "+v.map(t=>f(w(t),0)+" nm").join(" → ");
    return [n===1&&v.length===3&&v.every((h,j)=>band(h)===j),reading+(message?" · "+message:""),
      n+v.length<4?"一つ飛ばした。もう一度励起し、3 個の光子にエネルギーを分けよう。":
      "最も小さいエネルギー差に対応するのは最も長い波長だ。光子を遷移先の横線に運ぼう。"];
  });

lab("matter-wave","電子波の2つの継ぎ目",
  "9 V より高い電圧を選び、反時計回りに1周未満の弧をなぞろう。どちらの波も弧の両端が同位相になり、高い電圧の方がちょうど1波長分多くなるようにする。さらに両方の波が1周してもつながること。",
  "環の長さは一定で、波長は加速電圧の平方根に反比例する。弧の中で波の数が整数個違えば、2つの波の位相差は両端で同じになる。ただし、各波の両端が同位相とは限らない。環の境界条件を満たすには、試した波が1周してつながる必要もある。",
  [9,0,9],[["voltage",318,199],["arc",189,80,160,51,120,40,80,51,51,80,40,120]],([v,k,measured],u)=>{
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
    u.trace("arc","環をなぞる",200,120,points=>{
      let turn=0,back=0;
      for(let j=1;j<points.length;j++){
        const prev=points[j-1],[x,y]=points[j],a=prev[0]-120,b=prev[1]-120;
        if(Math.hypot(x-120,y-120)>110||u.trail([prev,points[j]],120,120,58))return [v,-1,v];
        const step=Math.atan2(b*(x-120)-a*(y-120),a*(x-120)+b*(y-120));
        turn+=step;
        if(step<0)back-=step;
      }
      return [v,back>.55||turn<-.12||turn>tau+.23?-1:rnd(12*turn/tau,0,12),v];
    });
    if(u.final){
      L(250,199,454,199,steel,6);
      for(let j=0;j<=12;j++)L(250+j*17,192,250+j*17,206,j%2?dim:ink,1.5);
      W(266,226,"9 V",dim,14);W(353,226,f(v,4)+" V",gold,17);W(437,226,"36 V",dim,14);
      u.drag("voltage","加速電圧",250+17*(4*Math.sqrt(v)-12),199,a=>[(12+rnd((a-250)/17,0,12))**2/16,k,measured]);
    }else{
      W(353,193,"2.454 nm",ink,17);
      W(353,220,"λ ≈ 1.227 / √V  nm",dim,16);
    }
    const log=v+" V   λ ≈ "+f(l,3)+" nm   ·   "+f(n,1)+" λ";
    const scan=k<0?"中心を通らず、環に沿って反時計回りになぞろう。":k===0?"環の右端から弧を測ろう。":
      (!current?"前回の測定 "+measured+" V   ":"")+k+"/12   "+f(lo,3)+" λ → "+f(hi,3)+" λ";
    return [success,log+"   ·   "+scan,!current?"環には新しい電圧での波、右側には前の測定結果が残っている。弧をもう一度なぞると2つの波を同時に測定できる。":
      v===9?"円周は 2.454 nm、λ ≈ 1.227／√V nm。1周に入る波の数を変えてみよう。":
      !whole(n)?"環の右端にある隙間を見よう。弧の両端が同位相でも、1周したら重なるかな？":
      !valid?"1周する手前で止め、始点と終点を別の場所にしよう。":
      !whole(lo)||!whole(hi)?"上下の波形をそれぞれ比べよう。各波形の終点が緑の始点と重なるようにする。":
      "1周で増えた波の数に、弧の長さが円周に占める割合を掛けよう。弧の中でちょうど1波長分だけ多くなるかな？"];
  });

lab("x-ray-tube","短波長端を合わせる",
  "電力を 80 W に保ち、短波長端の波長を元の半分にする。金色の検出器を動かし、灰色の元のスペクトルに信号がなく、青い新しいスペクトルがピークの 98% 以上になる波長を探そう。",
  "電子が一個の光子に渡せるエネルギーの上限 eV で最短波長が決まる。電流は電子数と電力を変えるが短波長端は動かない。",
  [25,3,15],[["kv",226,202],["ma",430,90],["detector",149,158]],([v,i,n],u)=>{
    // Schematic continuum with the physical cutoff hc/eV. Peak-normalized
    // readings compare shapes, while the plotted heights scale with current.
    const l=1.24/v,w=i*v,x=t=>42+2370*t,probe=n/200;
    const response=(start,q)=>q<=start?0:(start/q)**2*(1-start/q);
    cart(42,31,364,158);
    for(const t of [.025,.05,.075,.1,.125]){
      L(x(t),32,x(t),158,steel,1,true);
      W(x(t),179,f(t,3),dim,13);
    }
    R(420,57,20,116,bg,steel,8);
    for(const [kv,ma,col] of [...u.prior.map(([z,b])=>[z,b,dim]),[v,i,blue]]){
      const start=1.24/kv;
      P(path(100,t=>{const q=start+t*(.135-start);return [x(q),158-154*ma*response(start,q)];}),col,3);
      C(x(start),158,4,col);
    }
    W(205,18,"λ / nm",dim);
    R(57,190,338,24,bg,steel);
    L(66,202,386,202);W(431,202,v+" kV");W(430,30,i+" mA",gold);
    for(let j=0;j<=10;j++)L(66+32*j,196,66+32*j,208,dim);
    u.drag("kv","管電圧",66+6.4*(v-15),202,t=>[5*rnd((t-66)/32+3,3,13),i,n]);
    L(430,65,430,165,steel,4);
    for(let j=0;j<5;j++)L(424,65+25*j,436,65+25*j,dim);
    u.drag("ma","管電流を変更",430,40+25*i,(_,y)=>[v,rnd((y-40)/25,1,5),n]);
    const read="λₘᵢₙ = "+f(l,4)+" nm    P = "+w+" W";
    if(!u.final)return [false,read,""];
    const [oldV,oldI]=u.prior[0],old=1.24/oldV;
    const prev=response(old,probe),now=response(l,probe),ratio=now*27/4;
    L(x(probe),31,x(probe),158,gold,2,true);
    for(const [ma,y,c] of [[oldI,prev,dim],[i,now,blue]])C(x(probe),158-154*ma*y,5,c);
    u.drag("detector","検出する波長を選ぶ",x(probe),158,a=>[v,i,rnd((a-42)/11.85,5,25)]);
    return [v===2*oldV&&w===80&&!prev&&ratio>=.98,
      read+"    λ = "+f(probe,3)+" nm    "+f(675*prev,1)+"% → "+f(ratio*100,1)+"%",
      v!==2*oldV||w!==80?"灰色と青の線の始点を比べよう。管電圧と管電流をどう変えれば電力を保てるかな。":
      prev?"灰色の線にも信号がある。検出器をどちらに動かすと元の信号を避けられるかな。":
      "百分率はこの波長での信号をそれぞれのピークと比べた値。青い線が最も高い所を探そう。"];
  });

lab("mass-energy","てんびんの箱に光を閉じ込める",
  "初めは二つの反射箱の質量が等しい。分光器を動かし、対称な光パルス 90 MJ を 2 回分配する。両方に光を入れ、左を右より 1 μg 重くしよう。c = 3×10⁸ m/s とする。",
  "光子に静止質量はなくても、閉じた系の静止エネルギーが増えると質量も増す。二箱のエネルギー差を c² で割ると質量差になる。",
  [0,0,0,0],[["split",185,44],["pulse"],["pulse"]],([a,b,r,s],u)=>{
    const n=(a+b)/90,m=(a-b)/90,dy=12*m,split=350-27.5*r;
    R(split-14,12,28,13,steel,dim);
    L(split,25,split,44,ink,3);
    P([[split-17,44],[split,27],[split+17,44],[split,61]],dim,2,bg,true);
    L(130,44,350,44,steel,5);
    for(let j=0;j<=8;j++)L(130+27.5*j,37,130+27.5*j,51,dim);
    W(68,44,r*12.5+" %",gold);W(414,44,(8-r)*12.5+" %",blue);
    P([[214,209],[240,165],[266,209],[214,209]],ink,3);
    L(102,165+dy,378,165-dy,dim,5);C(240,165,6,gold);
    for(const [x,v,d,w,c] of [[102,a,dy,r,gold],[378,b,-dy,8-r,blue]]){
      if(w)L(split,44,x,94+d,c,w*.8);
      R(x-60,96+d,120,65,bg,ink);W(x,117+d,v+" MJ",c,15);
      for(const s of [-1,1])L(x+54*s,99+d,x+54*s,157+d,dim,3);
      R(x-6,90+d,12,8,c);
      for(let j=1;j<=v/11.25;j++)L(x-54+j*6,134+d,x-49+j*6,151+d,c,2);
    }
    for(const d of [-1,1])C(240+14*d,136,6,n>(d<0?0:1)?mint:steel);
    L(194,215,286,215,steel,8);
    W(240,117,n+"/2");
    u.drag("split","分光器",split,44,n<2?t=>[a,b,rnd((350-t)/27.5,0,8),s]:null);
    u.btn("pulse","光パルスを送る",n<2?()=>[a+11.25*r,b+11.25*(8-r),r,s+ +(r===0||r===8)]:null);
    u.btn("empty","箱を空にする",n?()=>[0,0,r,0]:null);
    return [n===2&&a>0&&b>0&&m===1,"ΔE = "+(a-b)+" MJ    Δm = "+m+" μg","1 μg に対応するエネルギーを求め、二箱の差を合わせよう。"];
  });

lab("nuclear-chain-reaction","世代リレーを安定させる",
  "抽象的な枝分かれの図で、最初の事象は 4 個。それぞれから候補が 2 個ずつ出る。各世代のゲートを上下に動かし、続く 3 世代の期待値を順に 6、6、3 にしよう。前の世代を変えたときに後の世代を観察しよう。",
  "世代ごとの事象数に平均の後続数を掛ける。一より大きければ増加、等しければ維持、小さければ減少。世代平均の模型である。",
  [3,5,4],[["gate0",164,88],["gate1",286,120],["gate2",408,152]],(s,u)=>{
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
      W(x-14,28,f(z[j+1],3),ink);W(x-13,212,a+" / 8",gold,15);
      u.drag("gate"+j,"G"+(j+1),x,y,(_,t)=>s.map((v,h)=>h===j?rnd((184-t)/16,0,8):v));
    }
    if(!u.final){
      cart(354,58,451,175);
      const p=z.map((v,j)=>[363+40*j,175-7*v]);
      P(p,mint,2);
      p.forEach(([x,y],j)=>{C(x,y,4,j?mint:gold);W(x,196,j,dim,14);});
    }
    return [z.join()==="4,6,6,3","N   "+z.map(q=>f(q,3)).join(" → "),
      "各ゲートの下は残す割合だ。右端だけを動かした後、左端だけを動かそう。どの世代の値が一緒に変わるかな。"];
  });

// Students collect evidence here before attempting each final challenge.
kit.studio.inquire("coulomb",
  ["二つの球の間隔は 6 cm。+1 μC の試験電荷を中点に置き、右の球の極性を選んで左向きに 30 N の合力を作ろう。",
   "中点は両方の球から 3 cm。強い方の力は試験電荷をどちらに押すだろう。",
   [["probe",240,120],["sign"]], ([x,y,s])=>x===240&&y===120&&s>0,s=>s],
  ["試験電荷を同じ中点に置き、合力の向きが逆になり、大きさが 20 N 増す条件を探そう。",
   "二つの力が同じ向きなら、大きさは足し算になる。",
   [["sign"]], ([x,y,s],[[a,b]])=>x===a&&y===b&&s<0,s=>s]);

kit.studio.inquire("ohms",
  ["10 V の電源に 2 Ω のフィラメントを直列につなぐ。バイパスを切り替えて抵抗を 1 枚だけ入れ、主スイッチを閉じ、フィラメントの電力を 4～4.2 W にしよう。",
   "全抵抗にはフィラメントの 2 Ω も含む。まず I²R で必要な電流を見積もろう。",
   [["r2"],["power"]], ([m,on,v])=>v===10&&m===4&&on,s=>s],
  ["10 V に固定しよう。今度は 2 枚で前と同じ電流を流そう。",
   "バイパスが閉じている抵抗には電圧がかからない。",
   [["r2"],["r0"],["r1"]], ([m,on,v])=>v===10&&m===3&&on,s=>s],
  ["3 枚全てをつなぎ、下のスライダーで電圧を変えてフィラメントの電力をちょうど 2 W にしよう。",
   "全ての抵抗に同じ電流が流れる。フィラメントの電力から電流を求め、全抵抗を掛けよう。",
   [["r2"],["voltage",372,218]], ([m,on,v])=>m===7&&on&&v===12,s=>s]);

kit.studio.inquire("iv-measurement",
  ["主回路に直列に入った電圧計はそのままにし、赤を 8 Ω の左端、黒を右端につなごう。電源に電圧があるのに表示はなぜゼロだろう。",
   "プローブを白い丸穴に差し込もう。外すと左上に戻る。理想電圧計の内部抵抗は無限大だ。主回路に電流は流れるかな。",
   [["plus",220,100]], ([p,n,a])=>!a&&p===1&&n===2,s=>s],
  ["4 Ω の電圧を測るときにプローブを逆につないだ。電流が 1 A で電圧が負になる状態を再現しよう。",
   "電圧の表示は赤の電位から黒の電位を引いた値。4 Ω の両端を使おう。",
   [["meter"],["minus",94,100]], ([p,n,a])=>a&&p===1&&n===0,s=>s]);

kit.studio.inquire("closed-circuit-emf",
  ["切片は動かさずに、電流の小さい順に 0.5 A 離れた 2 点を記録し、端子電圧の変化を調べよう。",
   "青い輪はプレビュー。塗りつぶした点が記録だ。",
   [["save"],["load",320,196],["save"]], ([i,b,j,k])=>b===4&&j>0&&k-j===.5,s=>s]);

kit.studio.inquire("resistors",
  ["三つの抵抗の表示が消えています。電源は 18 V で、B と C の並列部分には 6 V がかかっています。直流クランプメーターを A の手前と片方の枝の白枠に移して、全電流と枝の電流を記録します。",
   "一度にはさむ導線は 1 本です。A は分岐点の手前にあります。片方の枝を測ったら、もう片方を測る前にその電流を予測できますか。",
   [["clamp",91,139],["clamp",258,87]], ([,m])=>(m&1)&&(m&6),s=>s]);

kit.studio.inquire("capacitor",
  ["1 秒だけ充電し、放電側へ切り替えよう。さらに 1 秒放電した後に 3.8～3.9 V 残ることを確かめよう。",
   "最大電圧から充電しすぎていないか確認しよう。右側の抵抗では充電時より変化が遅い。",
   [["c1"],["sec"],["c2"],["sec"]], ([v,m,h])=>m===2&&v>=3.8&&v<=3.9&&Math.abs(h-10+10/Math.E)<1e-6]);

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
   [["gate"],["a",104,30],["b",256,150],["spot1"]], ([a,b,open,j])=>open&&a===30&&a+b===0&&j===1,([a,b,open])=>[a,b,open,0]]);

kit.studio.inquire("circuit-sandbox",
  ["保護回路が作動し、スイッチは故障時のままです。左上から一つの枝を通って左下の負極までたどり、抵抗がほぼゼロの枝を探します。測定器はその枝だけを調べます。スイッチは自動で切り替わりません。",
   "上の導線に沿って進み、一つの枝を下って、下の導線に沿って戻ります。正常なフィラメントの抵抗はゼロには近くありません。",
   [["check",278,30,278,176,56,176]], ([route])=>route===2,s=>s],
  ["見つけた故障箇所を切り離し、電球を両方とも点灯させます。次に一方を切り離し、残った電流から、点灯中の電球が 12 Ω と 24 Ω のどちらかを判断します。フィラメントの抵抗は一定とします。",
   "保護回路が復帰すると、両方の電球が点灯したときの電流が記録されます。どちらか一方だけを切り離します。次の課題にもその選択が引き継がれます。",
   [["sw1"],["sw0"]], ([,m,both])=>both&&(m===1||m===4),s=>s]);

kit.studio.inquire("kirchhoff",
  ["電荷を一時的にためる 2 点を 1 秒間観察しよう。上の 2 本を押して向きを変え、下の矢印を左右に動かす。左で 3 C 増え、右で 3 C 減ったとき、全体の電荷は変わるかな。",
   "左端の外部からの流入と流出の差から、右へ流れる電流の合計を引こう。",
   [["a"],["flow",272,169]], ([a,b,c])=>5*a+3*b+c===3,s=>s]);

kit.studio.inquire("meter-loading",
  ["A（3 kΩ）と B（12 kΩ）を並列につなぐと針は同じ値を指します。接続を切り替え、それぞれ単独で同じ電源の電圧を測ります。左右の表示灯に単独での測定値が記録されます。",
   "A の内部抵抗は 3 kΩ、B は 12 kΩ です。2 台を同時につなぐと、1 台だけのときと比べて全電流はどう変わりますか。",
   [["meter1"],["meter2"]], ([,mask])=>mask===3,([,mask,v,j])=>[0,mask,v,j,0]]);

kit.studio.inquire("electrostatic-shield",
  ["正電荷を左に置こう。まず左上のプローブだけを遮蔽し、右下のプローブは全体をカバーの下に残そう。",
   "プローブの高さの違いを利用しよう。カバーを右上に動かし、正電荷を外に残してすき間を閉じよう。",
   [["box",300,20],["seal"]], ([x,y,m,k])=>m&&!k&&x>281&&x<329&&y<=90],
  ["正電荷を左に置き、導体のカバーを動かして扉を閉めよう。左上のプローブは完全に外に残し、右下だけを遮蔽しよう。",
   "上辺の取っ手でカバーを右端に寄せよう。左のプローブは壁から完全に出す。",
   [["box",353,84],["seal"]], ([x,y,m,k])=>m&&!k&&x>=352&&Math.abs(163-y)<49]);

kit.studio.inquire("rl-transient",
  ["10 V、10 Ω、1 H を直列に接続。時間カーソルを動かし、切り替え直前の電流を約 0.63 A にしよう。切替器を押して電圧の反転を観察し、0.1 s 後の電流 I₁ を記録する。",
   "電流ゼロから時定数に等しい時間がたつと、電流は定常値の約 63% に達する。切替器を押すと切り替えの直前、直後、0.1 s 後の状態を一度に記録できる。",
   [["dt",308,149],["shunt"]],([tick,r,last,hold,total,voltage,residual])=>tick===last&&!r&&total===10&&
     Math.abs(hold-.63)<.005&&Math.abs(voltage+10*hold)<1e-7&&Math.abs(residual-hold/Math.E)<1e-7,s=>s]);

kit.studio.inquire("diode-rectifier",
  ["三角形の先がカソードを指す。横線や明るい帯がその目印。D1〜D4 をタップして向きを変え、A＋と B＋のどちらでも R に下向きの電流を流そう。",
   "上段は正極から R へ、下段は R から負極へ電流を流す。接続を変えたら再測定しよう。表示灯に残るのは測定済みの半周期だけ。",
   [["d1"],["d2"],["testA"],["testB"]], ([m,h])=>m===3&&h===3,
   // The last cartridge and polarity used in calibration select one of four
   // reproducible cases. Replaying a transcript never picks a fresh fault.
   ([,,last,tag])=>[3^(1<<(2*(tag&1)+last)),0,-1,-1,0]]);

kit.studio.inquire("semiconductor-led",
  ["電源は 5 V、直列抵抗は 100 Ω。赤い LED だけを順方向にし、どちらも光らない理由を考えよう。",
   "電池の正極から負極までたどろう。電流は二つ目の LED を迂回できない。",
   [["led0"]], ([m])=>m===1,s=>s],
  ["両方を順方向にしよう。20°C で二つの LED にかかる電圧は 2 V と 2.4 V。電源は 5 V のまま、直列抵抗で電流を 8 mA に合わせよう。",
   "抵抗に残る電圧から電流を計算しよう。",
   [["led1"],["limit",295,201]], ([m,r])=>m===3&&r===75,s=>s]);

kit.studio.inquire("oscilloscope",
  ["まず低音の周期を測る。波形が下から上へゼロを通過する連続した2点に、左から順に上の青いカーソル A と下の金色のカーソル B を合わせよう。その時間差が遅延ダイヤルの1回転に当たる。",
   "隣の交点が同じ向きとは限らない。下から上へ中線を横切るところを探そう。",
   [["cursorA",40,51],["cursorB",240,185]], ([a,b])=>a>=0&&a%4===0&&b-a===4,s=>s]);

kit.studio.inquire("electrostatic-induction",
  ["A の全電荷をゼロに保ち、正の棒を金箔が開く好きな位置に動かして、開き角を記録しよう。接地の有無を切り替え、金箔が閉じているときの全電荷がゼロかどうかも比べてみよう。",
   "接地を外しても、電子は上の球と金箔の間を移動できる。すでに接地しているなら、そのまま棒を遠ざけてから接地を外し、もう一度観察しよう。",
   [["rod",66,51]], ([p,g,q])=>p>0&&!g&&q===0,([p])=>[0,0,0,1,0,p,0,0]],
  ["B と C の電荷の符号は逆で、どちらも初めの開き角は先ほどの値と同じ。正の棒を片方の上に動かし、紫で示す元の開き角と比べよう。棒の真下にある方を次の中和実験に使う。",
   "棒の高さは前回と同じ。正の棒は電子を上の球へ引き寄せる。2 台の金箔は同じ動きをするだろうか。",
   [["rod",126,51]], ([,,,,j])=>j!==0,s=>s]);

kit.studio.inquire("electric-heating",
  ["両方のこてを 1 秒ずつ使い、中央は空けて両端に印を付けよう。両端の熱量を比べよう。",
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
   "0 と 1 の目盛りを比べ、しきい値を超えなくなる位置を探そう。",
   [["shade",279,127]], ([s,r,j])=>j===1,s=>s]);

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
  ["500 Hz のフィルターだけをつなぐ。試験音を半電力点（−3 ± 0.4 dB）に合わせ、このときの周波数を記録しよう。",
   "電力が半分になると、利得は約 −3 dB になる。",
   [["f1"],["tone",209,203]], ([m,j])=>m===2&&Math.abs(3-10*Math.log10(1+(j/500)**2))<=.4,s=>s]);

kit.studio.inquire("wire-resistivity",
  ["半分に切って並列につなぐと、電流が等分され、合成抵抗が 2.50 Ω になる線を探そう。",
   "同じ長さの 2 本を並列につなぐと、抵抗は元の 1 本の 4 分の 1 になる。",
   [["g1"],["join"]], ([l,g,m])=>l===5&&g===1&&m,s=>s],
  ["切る位置を変えず、電流を等分したまま、合成抵抗が前の半分になる線を探そう。",
   "材料と長さが同じなら、断面積を大きくすると抵抗は小さくなる。",
   [["g2"],["join"]], ([l,g,m],[[old]])=>l===old&&g===2&&m,s=>s]);

kit.studio.inquire("resistance-vs-temperature",
  ["5 V の回路にセンサー A をつないだ。室温から別の水槽の中心を通り、中央に戻そう。25°C に戻ってもファンが回るのはどちらを通ったときかな。",
   "内側の円を通ると検出する。電流が増す水槽を探し、中央に戻ったときの回転を見よう。",
   [["dip",89,160,240,160]], ([p,h,on,log])=>!p&&h===1&&on&&log]);

kit.studio.inquire("equipotential-mapping",
  ["A と B はどちらも 6 V。A から真下の B まで直線でたどろう。途中で 7 V を超えるだろうか。",
   "横位置を変えず、B の円内で離そう。",
   [["sweep",212,180]], ([lo,hi,arrived,line])=>arrived&&line&&600/lo>=7]);

kit.studio.inquire("electric-potential",
  ["A から E まで、つながる駅を一筆でたどって +2 μC を運ぼう。最高電位が 5 V の道を選び、途中で蓄えるエネルギーと終点の正味の仕事を見よう。",
   "B と D の間には山腹を横切る近道がある。",
   [["move",142,103,328,129,408,177]], ([j,peak,bad])=>!bad&&j===4&&peak===6]);

kit.studio.inquire("parallel-plate-capacitor",
  ["4 V の電池をつないだまま極板の間隔を 2 mm から 4 mm に広げよう。緑の線で引力の変化を見て、電荷とエネルギーも比べよう。",
   "電池が一定に保つのは電圧で、極板の電荷は電池に戻れる。",
   [["gap",188,118]], ([d,m])=>m&&d===4]);

kit.studio.inquire("triboelectric",
  ["スライダーを上の輪から下の輪へ動かして布をこすろう。逆向きでもよい。上下の横レールで隣の布に移り、各布を少なくとも 1 回こすろう。球 A の電荷が 1 回ごとにどれだけ増減するか見てみよう。",
   "ひと筆で全経路を描ける。片方の布の輪から反対の端までまっすぐ進み、横レールで隣の布に移って戻ろう。布と球の電荷の変化は正反対になる。",
   [["rub",54,166,136,166,136,66]], ([,,,,,nx,ny])=>nx>0&&ny>0]);

kit.studio.inquire("current-field",
  ["間隔 12 cm の直線導線に逆向きの電流が流れる。導線の間を 1 目盛りずつ調べ、磁場が最も弱く 29.2 μT 未満になる位置を探そう。",
   "電流が逆向きなら、間の磁場は強め合う。電流の大きい右側に近づくとどうなるだろう。",
   [["probe",215,120]], ([d,s])=>s===-1&&60/d+120/(12-d)<29.2,s=>s],
  ["左から 5 cm にプローブを置き、針の向きが逆転する電流の向きを探そう。",
   "距離を変えずに電流の向きを変えて、磁場の符号を観察しよう。",
   [["flip"]], ([d,s],[[a]])=>s===1&&d===a,s=>s]);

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
   [["flip"],["key"],["magnet",197,108],["magnet",101,108]], ([m,x,k,z,h,s])=>!s&&h===0&&!x&&z===1&&!m,s=>s]);

kit.studio.inquire("ac-generator",
  ["磁束がゼロで電圧が最も低い位置を探し、そこに両方の印を付けよう。",
   "磁束は 2 回ゼロになる。青い線が下から上にゼロを横切る方を探そう。",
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
   [["field",116,149],["divider",126,215]], ([edge,,e])=>(e===20||e===24)&&Math.abs(edge-10*e)<=5,([edge,w,e])=>[edge+5,w,e,Math.max(e*10-9,edge-5)]]);

kit.studio.inquire("ampere-force",
  ["重さ 120 mN の棒を使う。奥向き 0.5 T の磁場中で 2 A の電流により重力と同じ大きさの上向きの磁力を作り、左の固定具がまだ下向きに 12 mN 押す位置を探そう。上向きを正とする。",
   "電流の向きを変え、左の接点を保ったまま右を動かそう。左の値が負なら固定具は下向きに押している。",
   [["polarity"],["right",306,169]], ([s,a,b])=>s===1&&a===2&&b===14,s=>s]);

kit.studio.inquire("motional-emf",
  ["配線を変えずに同じ速さで往復しよう。電圧の大きさがどちらも 0.3 V で符号が逆になるようにしよう。",
   "速度の向きに注目しよう。速度だけを反転させると正電荷に働く磁力も反転する。",
   [["speed",436,206],["go"],["go"]], ([n,s,v,a,b])=>n===2&&Math.abs(a-.3)<1e-6&&a===-b]);

kit.studio.inquire("rail-rods",
  ["左右の磁場の強さは同じ。下の歯車で左の棒に対する右の棒の速度比を選び、金色の左の棒を引こう。回路の幅が左右 2 目盛りずつ（許容誤差 0.1 目盛り）になるようにして、上のグラフで磁束の変化を見よう。",
   "x₁、x₂ は各棒が出発点から進んだ目盛りの数。Φ₁ は左の領域の 1 目盛り分の磁束。両側が 2 目盛りずつになったとき、各棒はどれだけ進んだかな。",
   [["gear",276,195],["tow",166,126]], ([d,k])=>k===3&&Math.abs(d-2)<.11,([,k,t])=>[0,k,t]]);

kit.studio.inquire("coil-torque",
  ["電流を最大にして法線を回し、磁気トルクがゼロの位置で手を離そう。ばねのトルクもゼロだろうか。",
   "磁場と法線が平行になると、コイルを回す磁気トルクは消える。",
   [["amps",440,54],["turn",259,146],["release"]], ([a,i,m])=>m&&a===90&&i===4,s=>s]);

kit.studio.inquire("hall-effect",
  ["計器の赤端子は下端につなぐ。電流は右向きのまま磁場を反転し、両方の電圧を記録しよう。絶対値が違うのはなぜかな。",
   "点は手前向き、十字は紙面の奥向きの磁場を表す。電圧計のゼロ点にはずれがあるかもしれない。",
   [["sample"],["field"],["sample"]], ([s,a,b])=>a&&b,s=>s]);

kit.studio.inquire("current-balance",
  ["2 本の電流は逆向きで、天びんのゼロ点のずれは未知だ。上の分銅を左右に動かし、モーメントの和がゼロになる位置を探そう。",
   "分銅は支点を越えられる。左側の目盛りは負だ。",
   [["weight",160,61]], ([s,d])=>s===-1&&d===-8,s=>s]);

kit.studio.inquire("eddy-current",
  ["最初の区間の制動を調整し、アルミ板をその区間だけ通そう。運動エネルギーが半分になったときの発熱量を読もう。",
   "入口での運動エネルギーは 16 J。減った分は全て第 1 区間の熱に変わる。",
   [["zone0"],["zone0"],["roll",167,110]], ([n,a])=>n===1&&a===2]);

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
   "右の格子は 1 目盛り 5 μT。右が東、上が北だ。合成した磁場の 2 乗は二つの成分の 2 乗の和になる。",
   [["pad",357,99]], ([a,b])=>a===0&&b===1,s=>s],
  ["針を真北に向けたまま、磁場を 15 μT にしよう。針の向きだけを見ていると何を見落とすだろう。",
   "北向きの成分は最初から 15 μT ある。東西成分をゼロにしよう。",
   [["pad",303,117]], ([a,b])=>a===3&&b===0,s=>s]);

kit.studio.inquire("electromagnet",
  ["鉄心なしで 200 巻のコイルを使おう。電力 2 W 以下の最大電流で、持ち上がるか試そう。",
   "200 巻の抵抗値を図で読もう。電流は 0.1 A 刻みだ。",
   [["turns",147,138],["power",305,206],["lift"]], ([n,c,j,k])=>k&&!c&&n===2&&j===7,s=>s]);

kit.studio.inquire("dc-motor",
  ["12 V のモーターの内部抵抗は 2 Ω。始動電流がちょうど 2 A になる抵抗を選び、1 段進めよう。なぜ次は 2 A を下回るだろう。",
   "始動時はちょうど 2 A。回り始めると逆起電力が生じる。どの量が小さくなるだろう。",
   [["rheostat",262,215],["run"]], ([e,r,n])=>e===2&&r===4&&n===1,([,r])=>[0,r,0]],
  ["今度は 2.4 A で始動し、初めて止まるところまで自動で加速しよう。2 A を保てたのはどの目盛りかな。",
   "電源電圧から逆起電力を引き、全抵抗で割ろう。",
   [["rheostat",223,215],["run"]], ([e,r,n])=>e===4&&r===3&&n===1,([,r])=>[0,r,0]]);

kit.studio.inquire("tangent-galvanometer",
  ["コイルに +50 mA を流します。金色の照準線を目盛りに沿って動かし、磁針の赤い N 極の延長線に合わせます。振れ角 θ と水平方向のずれの比 x/h を記録します。",
   "磁針の中心から赤い端を通る線を上の定規まで延ばします。中心から定規までの高さが h で、水平方向のずれ x は東向きが正です。θ* は照準線の角度です。",
   [["sight",213,57]], ([,m])=>Math.abs(m-10)<=1,([i])=>[i,i/5,0]],
  ["今度は照準線が自動で磁針に追従します。下の電流端子（mA）を選んで x/h を 0.50 から 1.00 にします。電流と振れ角のうち、どちらがちょうど 2 倍になりますか。",
   "右側の x/h が振れ角の正接です。今回の振れ角は、紫色で示した前回の値の 2 倍になっていますか。",
   [["jack100"]], ([i])=>i===100,([,m])=>[-150,m,0]]);

kit.studio.inquire("cyclotron-frequency",
  ["初めの運動エネルギーは 0.5 目盛り。正イオンを最初は右に加速し、半周後に同じ分だけ減速させよう。交流周期を半周分の 4 μs にしてイオンを入れてみよう。",
   "半周するとイオンは逆向きに進む。その間に緑の波は 1 周期進んだかな。",
   [["rf",275,194],["phase"],["launch"]], ([p,s,n])=>p===4&&s>0&&n,([p,s])=>[p,s,0]],
  ["1、2 回目は加速するが 2 回目は 0.5 目盛りしか増えず、3 回目は減速する周期を探そう。軌道の半径を比べよう。",
   "電場の向きが合っていても最大とは限らない。4 μs と 8 μs の緑の曲線の高さを読もう。",
   [["rf",319,194],["launch"]], ([p,s,n])=>p===6&&s>0&&n,([p,s])=>[p,s,0]]);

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
   [["probe",440,174],["supply"],["probe",40,174]], ([,,,,...log])=>log.every(v=>v&1)&&log.filter(v=>v&2).length>=2,s=>s]);

kit.studio.inquire("em-spectrum",
  ["まずはノッチを使わず、400 MHz と 800 MHz が入る最も狭い周波数帯を探そう。余分に入るのはどのチャンネルかな。",
   "境界線上の周波数も通過する。",
   [["low",192,185],["high",384,185]], ([a,b,k])=>a===4&&b===8&&!k,s=>s]);

kit.studio.inquire("photoelectric",
  ["同じ金属に三つの光を当てると、初めは三つの電流計がすべてゼロ。逆電圧をゼロにして同時に走査し、三つの電流を比べて電子が出ていないと思う管を選ぼう。",
   "電場が電子を押し戻す可能性を先に取り除こう。目盛りを動かしたら同時測定で記録できる。",
   [["bias",48,207],["scan"],["dark0"]], ([v,mask,pick])=>v===0&&(mask&1)&&pick===0,s=>s],
  ["管内が見えるようになった。逆電圧を変えて同時測定し、B の電子が戻り、C には電流が流れる状態を探そう。同じゼロを示す A と B を比べよう。",
   "逆電圧を大きくすると電場を通り抜ける電子が減る。走査済みの電圧に戻ると測定値を見直せる。",
   [["bias",210,207],["scan"]], ([v,mask])=>v>=9&&v<15&&!!(mask&(1<<v)),s=>s]);

kit.studio.inquire("halflife",
  ["試料を隠さず、背景も差し引かずに、最初の目盛りを 4 h、次を 8 h に合わせよう。表示は本当に半分ずつになるだろうか。",
   "初期値と二つの読みを比べよう。時間がたっても減らない成分は何だろう。",
   [["first",158,185],["second",238,185]], ([m,b,j,k])=>!m&&!b&&j===4&&k===8,s=>s]);

kit.studio.inquire("millikan",
  ["極板間隔 4 mm で、同じ油滴が静止浮遊する写真を 3 枚撮った。撮影の合間に計 3 個の電子を捕らえ、各区間で少なくとも 1 個増えた。金色の定規の 2 番目の歯を動かして、緑の 3 点を歯先に合わせ、どこで 1 枚撮り逃したか探そう。",
   "緑の点は電圧の逆数 1/V を示す。最初の歯は A に固定され、1 区間が電子 1 個の増加に対応する。B と C の両方を説明できる間隔を探してみよう。",
   [["gap",188,148]], ([g])=>Math.abs(g-25)<=1,s=>s],
  ["写真が 1 枚抜けた区間の目盛りに青いフィルムをドラッグし、上下に動かしてその電圧を推定しよう（100～200 V、誤差 4% 以内）。1 枚目の電子数を調整し、紫で示す予測電圧も B、C と一致させよう。",
   "ゼロから A の 5 kV⁻¹ までは何目盛り分かな。撮り逃した写真の電圧の逆数も歯先の位置に来る。下の表示でその写真と A の nV を比べられる。",
   [["jump",320,103],["count",194,185]], ([,n,,,tag,lost])=>n===4&&tag===2&&Math.abs(6*lost-800)<=32,s=>s]);

kit.studio.inquire("rutherford",
  ["初めの運動エネルギーの 3 倍で、入射粒子を元の経路に沿って引き返させよう。散乱角は 180° だ。",
   "入射方向と原子核中心の位置関係を見よう。正面衝突では斥力が全て運動軸に沿う。",
   [["energy"],["energy"],["offset",54,120]], ([b,e])=>b===0&&e===3,([b,e])=>[b,e,0]],
  ["運動エネルギーは 3 倍のまま、上向き 35～39° に散乱させよう。",
   "入射位置を少しずつ上げて、距離とともに散乱角がどう変わるか追おう。",
   [["offset",54,100]], ([b,e])=>e===3&&b>=19&&b<=21,([b,e])=>[b,e,0]]);

kit.studio.inquire("blackbody",
  ["基準星は 3000 K で、距離は d₀ です。較正用の星は半径が同じで、温度は 2 倍、光度は 16 倍です。観測台車を動かして、受け取る総放射フラックスを基準星と同じにします。",
   "光度は星が 1 秒間に放つエネルギーの総量を表します。受け取るフラックスは距離の 2 乗に反比例します。観測距離を変えても星そのものが小さくなるわけではありません。",
   [["range",269,187]], ([d])=>d===4,([,w,t,r])=>[2,w,t,r,0]],
  ["見かけの大きさを測れない星 X に切り替えます。距離は 2 d₀ です。スペクトルに沿ってスリットを動かし、信号が最も強くなる波長を誤差 25 nm 以内で求めます。次に温度を推定するので、測定値を記録してください。",
   "縦軸は単位波長あたりの信号の強さです。紫の曲線の頂点を探し、左右に少しずつ動かして信号が弱くなるか確かめます。",
   [["slit",192,184]], ([,lambda])=>Math.abs(lambda-724.5)<=25,s=>s]);

kit.studio.inquire("radiation-shielding",
  ["下の二つのくさび目盛りで継ぎ目のない A、B の厚さを変え、各 256 カウントの二つの光をともに 32 にしよう。",
   "上の分数は順に青と金の単位厚さあたりの透過率だ。二つの材料の違いを打ち消せるかな。",
   [["wedgeA",80,191],["wedgeB",320,191]], ([a,b])=>a===1&&b===1,s=>s]);

kit.studio.inquire("cathode-ray-em",
  ["交差場を保とう。初めより電場を強くし、電子ビームの端が入口より下に 3 目盛り以内だけずれる点を探し、印を付けよう。",
   "電場を 1 kV/m 強くすると端は 6 目盛り上がる。中央に近づけてから変位の符号を見よう。",
   [["plates",260,204],["mark"]], ([j,m,r,h])=>!m&&h&&j>=8.3&&j<8.8,s=>s],
  ["今度は中央線の反対側で印を付けよう。端が入口より上に 3 目盛り以内だけずれる点を探そう。先ほどと何が違うだろう。",
   "1 目盛り 0.1 kV/m に拡大した。青い点は前の端点だ。磁場を保ち、両側での電場を比べよう。",
   [["plates",240,204],["mark"]], ([j,m,r,h])=>!m&&h&&j>8.8&&j<=9.3,s=>s]);

kit.studio.inquire("spectroscopy",
  ["水素ランプだけで校正しよう。水素の 4 本を全て一致させ、余分な線がないときにあと何本足りないか調べよう。",
   "最も右の水素の線は 656 nm。水素の線をまとめてずらそう。",
   [["lamp0"],["align",300,207]], ([m,d])=>m===1&&d===6,s=>s],
  ["先ほどの補正量で未知の 8 本を全て一致させ、さらに余分な線を 4 本残そう。疑わしいランプはどれだろう。",
   "一致数の右にあるプラス記号を確認しよう。余分な参照線も判定に関わる。",
   [["lamp1"],["lamp2"]], ([m,d],[[,old]])=>m===7&&d===old,([m])=>[m,0]]);

kit.studio.inquire("solar-cell",
  ["各列は同じ4枚の直列パネルを朝夕各1時間、正午前後の3時間に分けて示す。各パネルは最大 5 V、日陰のパネルは 1 A、他は 3 A が上限。まずバイパスを使わずに変換器の等価負荷を調整し、一日の発電量を 185 Wh より多くしよう。",
   "各列の電力に供給時間を掛けると電力量になる。理想的な変換器に損失はなく、直列回路の電流は最も弱いパネルの上限を超えられない。",
   [["load",245,207]], ([r])=>r===7,s=>s]);

kit.studio.inquire("geiger-statistics",
  ["まず 10 秒を二つの測定に等分し、正味の計数率の標準偏差の見積もりを記録しよう。",
   "下の境界を動かして計数ボタンを押そう。左図に予想標準偏差、右図に毎回の正味計数率が出る。",
   [["split",240,193],["sample"]], ([j,h])=>j===10&&!!(h&(1<<j)),s=>s]);

kit.studio.inquire("atom-structure",
  ["3 列の数え玉を動かして、質量数 24、電子数 10 のナトリウムイオンを作ろう。ナトリウムの陽子は 11 個だ。電荷は素電荷の何倍かな。",
   "質量数には陽子と中性子の数を足す。電子は数えない。",
   [["p",360,53],["n",396,111],["e",342,169]], ([p,n,e])=>p===11&&n===13&&e===10,([p,n,e])=>[p,n,e,0]]);

kit.studio.inquire("bohr-hydrogen",
  ["光子を 1 個だけ放出して基底状態に戻ろう。このときの光子 1 個の最大エネルギーを読み取ろう。",
   "光子のエネルギーは出発点と到着点のエネルギー差だ。",
   [["to1"]], ([n,error,...v])=>n===1&&v.length===1],
  ["同じ基底状態に今度は 2 個の光子で戻ろう。最初は可視光、次は紫外線。エネルギーの合計は変わるだろうか。",
   "可視光のエネルギー差は赤外線より大きく、紫外線より小さい。",
   [["to2"],["to1"]], ([n,error,...v])=>n===1&&v.length===2&&v[0]>1.65&&v[0]<3.26]);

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
   [["pulse"],["split",130,44],["pulse"]], ([a,b,r,s])=>a===90&&b===90&&s===2,([,,r])=>[0,0,r,0]]);

kit.studio.inquire("nuclear-chain-reaction",
  ["事象 4 個から始め、それぞれに候補が 2 個ある。二つのゲートを上下に動かして残す割合を変え、最初の世代で半減させて次の世代で初めの数に戻そう。",
   "世代ごとの倍率を掛け合わせよう。最初に 2 分の 1 を掛けたら、元に戻すには次にいくつを掛ければよいだろう。",
   [["gate0",164,152],["gate1",286,56]], ([a,b])=>a===2&&b===8,s=>s]);

})(window.ProbeLab);
