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

  kit.consequence.add("coulomb","ばねでつるした球はどちらに傾く？",c=>{
    const q=c.sample,d=[6,5,8][c.round],weight=[5,6,4][c.round],F=90*q/(d*d);
    const angle=i=>5*i-70,alpha=Math.atan2(F,weight)/rad,tension=hypot(weight,F);
    const at=(i,j)=>point(256,36,6.4*(10+j),PI/2-angle(i)*rad);
    const paper=grid(28,14,at);
    const angleText=i=>pm(angle(i))+"°",length=j=>10+j+" cm";
    return {
      ask:"左の球の電荷は "+pm(q)+" µC。右側につるした +1 µC の球と同じ高さを保ち、中心間の距離も "+d+" cm に保つ。つるした球の重さは "+weight+" N。球を動かして、つり合う場所を予測しよう。ばねの自然長は 10 cm で、1 N あたり 1 cm 伸びる。角度も長さも最も近い目盛りに合わせよう。",
      hint:"測定で求めた電荷の符号に注目。距離 r を cm で表すと、水平方向の力は 90q/r² N。ばねの力は水平の力と重力の合力につり合う。成分の比から角度、合力の大きさから伸びを求めよう。",
      axes:[axis("鉛直から右への傾き",28,14,angleText),axis("ばねの全長",14,0,length)],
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
        return {ok,note:ok?"電気力の向きが変わっても重力は下向き。ばねの伸びは二つの力の合力の大きさで決まる。":
          angle(i)*F<=0?"左の球の符号を見よう。正に帯電した右の球は、押される？ 引かれる？":
          !tilt?"鉛直から測った角度の正接は、水平の力を重さで割った値になる。":
          "角度は合っている。水平の力と重力は直交するので、それぞれを二乗して足し、平方根を取ろう。"};
      }
    };
  });

  kit.consequence.add("ohms","一つのコイルに二つのタップ",c=>{
    const match=c.anchor.x,load=[1.5,13.5,24][c.round],p=4,s=round(p*sqrt(load/match));
    const tap=i=>76+(i+1)*18,turns=i=>String(i+1);
    const seen=(i,j)=>load*((i+1)/(j+1))**2;
    return {
      ask:"実効値 12 V で内部抵抗が同じ交流電源に替える。負荷 "+load+" Ω を理想的な単巻変圧器につなごう。二つのタップは左端が共通。上の入力と下の出力を動かして、測定した最大の負荷電力を再現しよう。巻数比が同じならどの組でもよい。",
      hint:"電力が最大だった負荷を思い出そう。入力側から見た抵抗は、負荷抵抗に入力巻数を出力巻数で割った比の二乗を掛けたもの。",
      axes:[axis("入力側の巻数",17,12,turns),axis("出力側の巻数",17,16,turns)],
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
        const msg=ok?"両方の巻数を同じ倍率で変えても整合は保たれる。理想変圧器なら電力を保ったまま、電圧と電流の比を変えられる。":
          z<match?"電源から見た抵抗がピーク時より小さい。出力に対する入力の巻数を増やそう。":
          "電源から見た抵抗が大きすぎる。巻数比と抵抗比の関係をもう一度見よう。";
        return {ok,note:msg+"  Rᵢₙ = "+num(z,3)+" Ω    P = "+num(power,4)+" W"};
      }
    };
  });

  kit.consequence.add("closed-circuit-emf","救援用の電池パック",c=>{
    const r=c.sample,I=[2.7,4,6][c.round],V=[9.6,14.7,20][c.round];
    const cell=j=>I/(j+1),volts=(i,j)=>(i+1)*(6-r*cell(j));
    const count=(i,j)=>(i+1)*(j+1);
    const meets=(i,j)=>cell(j)<=1.5+1e-8&&volts(i,j)>=V-1e-8;
    const X=i=>55+29*i,Y=j=>47+25*j,places=grid(7,6,(i,j)=>[X(i),Y(j)]);
    const series=list(7,i=>[X(i)+14,19]),parallel=list(6,j=>[20,Y(j)]);
    const best=places.filter(([,,i,j])=>meets(i,j)).sort((a,b)=>count(a[2],a[3])-count(b[2],b[3]))[0].slice(2);
    return {
      ask:"同じ 6 V の電池で "+I+" A を供給し、端子電圧を "+V+" V 以上に保とう。電池 1 個の内部抵抗は "+r+" Ω、1個につき最大 1.5 A。金色の正極端子で1列に直列につなぐ個数を、青の負極バーで並列につなぐ列数を変えよう。最少の電池で条件を満たせる？",
      hint:"並列にすると電流が分かれる。1 個に流れる電流から端子電圧を求め、横一列の電圧を出そう。直列を 1 個減らして並列を 1 列増やすとどうなる？",
      axes:[axis("直列の個数",7,0,i=>String(i+1)),axis("並列の列数",6,0,j=>String(j+1))],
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
        return {ok,note:ok?"電流を各列に分け、直列で電圧を確保できた。これが両方の条件を満たす最少個数だ。":
          cell(j)>1.5?"電池 1 個あたりの電流が大きすぎる。直列では電流は分かれない。並列の列数を増やそう。":
          !meets(i,j)?"負荷をつなぐと電圧が下がる。直列の個数を増やす方法と、1 個あたりの電流を減らす方法がある。":
          "電流も電圧も条件を満たした。列の長さと列数を変えて電池を減らせる？"};
      }
    };
  });

  kit.consequence.add("kirchhoff","六つの負荷を二つの電源に振り分ける",c=>{
    const R2=[4,8,24][c.round],load=[1,.15,12/R2,.25,12/c.sample,[1.6,.9,1.9][c.round]];
    const names=["R₁","L₁","R₂","L₂","R₃","L₃"],X=k=>43+79*k;
    const amps=v=>num(v)+" A";
    const total=(a,bus)=>a.reduce((s,d,k)=>s+(d===bus?load[k]:0),0);
    const delta=a=>abs(total(a,0)-total(a,1));
    const example=list(63,n=>names.map((_,i)=>(n>>i)&1)).sort((a,b)=>delta(a)-delta(b))[0];
    return {
      ask:"独立した二つの 12 V 電源で負荷を分けよう。R₁ は 12 Ω のまま、R₂ は "+R2+" Ω に交換する。先ほど特定した R₃ は "+c.sample+" Ω。ほかに電流がそれぞれ "+[1,3,5].map(k=>num(load[k])).join("、")+" A のランプがある。各スイッチで A か B を選び、両電源が供給する電流の差を最小にしよう。",
      hint:"各枝はどちらか一方にだけつなぐ。電圧は同じなので、まず抵抗から電流を求めよう。どの枝を足せば全電流の半分に最も近づく？",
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
        const msg=ok?(d<1e-8?"電流がちょうど半分ずつになった。二つの電源を入れ替えても成り立つ。":"枝は分割できない。この差が最小で、二つの電源を入れ替えてもよい。"):
          "まず 12 V を箱の中の抵抗で割ろう。枝を一つ移すと行き過ぎるなら、両側で電流の近い枝を交換してみよう。";
        return {ok,note:msg+"  |ΔI| = "+amps(d)};
      }
    };
  });

  kit.consequence.add("rl-transient","切り替えてから最初の充電ピーク",c=>{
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
      ask:"測定で電力が最大になった "+t0+" ms に、1 H のコイルを未充電の "+cap+" µF のコンデンサーにつなぎ替え、理想的な LC 回路にする。"+(s>0?"電流は最初、上の極板に向かう。":"電流は最初、下の極板に向かう。")+"切り替えた後、左の位相円の光点を動かし、電圧が最初に極値に達する時刻を示そう。右の目盛りで、その瞬間の下極板に対する上極板の電圧を予測しよう。1 ms と 3 V 刻みで最も近い値を選ぶ。",
      hint:"左の横軸は電流と初期電流の比、縦軸は上極板の電荷と最大電荷量の比。切り替え時の電流の大きさは 1 − exp(−t/100) A で、t は元の経過時間を ms で表す。周期は 2π√(LC) 秒。4分の1周期後に ½LI² がすべて ½CU² に変わる。",
      axes:[axis("最初の極値の時刻",36,0,stamp),axis("上の極板の電位 − 下の極板の電位",40,20,value)],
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
        return {ok,note:ok?"最初の充電ピークで電流はゼロになる。電力が最大だった時刻で初期電流が決まり、切り替え後の周期は L と C で決まる。":
          s*v<=0?"矢印が向く極板が先に正に帯電する。上の極板の電位から下の極板の電位を引こう。":
          !when?"切り替えた瞬間、コンデンサーは未充電。電圧ゼロから最初の山か谷に着くまでにどれだけかかる？":
          "時刻は合っている。測定したのはエネルギーの増加率。切り替え時の電流から蓄えたエネルギーを求めよう。"};
      }
    };
  });

  kit.consequence.add("rlc-resonance","共振信号を XY オシロスコープに送る",c=>{
    const h=c.round,f=c.anchor.x,I=c.anchor.ys[0]/1000;
    const sx=[35,45,55][h],sy=[6,4,5][h],sxSign=h===1?-1:1,sySign=h===2?-1:1;
    const Ux=10*I,Uy=I/(2*PI*f*1e-6);
    const rx=sqrt(2)*Ux*sx,ry=sqrt(2)*Uy*sy,clock=sxSign*sySign<0?1:0;
    const length=i=>25+5*i,mm=i=>length(i)+" mm",dirs=["反時計回り","時計回り"];
    return {
      ask:"電流が最大だった "+f+" Hz に保つ。10 Ω の抵抗と 1 µF のコンデンサーの電圧を順に X、Y につなぐ。正接続は電流方向の電圧降下を取る。倍率を見て楕円の二つの半軸を最も近い 5 mm 刻みに合わせ、円形のボタンで回転方向を選ぼう。",
      hint:"電流計が示すのは実効値、画面に必要なのは振幅。コンデンサーの電圧の実効値は I/(2πfC)。電流が正なら電圧は上昇する。片側を逆につなぐと回転方向はどうなる？",
      axes:[axis("水平の半軸",13,0,mm),axis("鉛直の半軸",13,0,mm),choice("光点の回転方向",dirs)],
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
        handle([2],350,182,([i,j,k])=>[i,j,1-k],gold,{tap:true,name:"光点の回転方向"})],
      live:([i,j,k])=>"X "+pm(sxSign*sx)+" mm/V → "+mm(i)+"    Y "+pm(sySign*sy)+" mm/V → "+mm(j)+"    "+dirs[k],
      judge([i,j,k]){
        const a=equal(length(i),rx,2.5),b=equal(length(j),ry,2.5),ok=a&&b&&k===clock;
        return {ok,note:ok?"抵抗の電圧は電流と同位相で、コンデンサーの電圧は 4 分の 1 周期遅れる。一方の符号を反転すると回転方向も逆になる。":
          !a?"横軸は抵抗の電圧降下。実効値を振幅に直し、X の 1 V あたりの長さを掛けよう。":
          !b?"縦軸はコンデンサーの両端の電圧。電源電圧を超えることもある。Y の倍率を確認しよう。":
          "大きさは合っている。右端で本来の電流が正か負かを考え、Y が逆接続かを見よう。"};
      }
    };
  });

  kit.consequence.add("voltage-divider","回転シャッターが光る範囲",c=>{
    const R0=c.sample,phase=[15,50,110][c.round],ratio=R0/(3+2*R0);
    const ref=deg=>(1-cos(rad*(deg-phase)))/2;
    const edge=Math.acos(1-2*ratio)/rad,angle=i=>i*5;
    const delta=(i,d)=>(angle(i)-d+540)%360-180;
    const mark=i=>angle(i)+"°",pos=(d,r)=>point(126,120,r,rad*d-PI/2);
    const open=list(71,i=>pos(angle(i),101)),close=list(71,i=>pos(angle(i),69));
    const X=d=>262+d*190/360,Y=v=>164-106*v;
    return {
      ask:"先ほどの "+R0+" kΩ のセンサーを使う。円板は真上から時計回りに進み、基準電圧がセンサー電圧を下回ると中央のランプが点灯する。緑の弧で点灯区間を予測しよう。外周の青点は点灯、内周の金色の点は消灯を示す。最も近い 5° 刻みを選び、0° をまたいでもよい。",
      hint:"どちらの電圧も入力電圧との比で比べよう。基準曲線は [1 − cos(θ − "+phase+"°)] ÷ 2。分圧の線を下向きに横切る点と、上向きに横切る点を探そう。",
      axes:[axis("時計回りの点灯角",71,36,mark),axis("時計回りの消灯角",71,0,mark)],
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
        return {ok,note:ok?"両端は同じ分圧の線と重なる。回転方向にたどると、基準電圧が低い区間だけ点灯する。":
          !a?"外周は点灯位置。曲線の最も低い所から逆にたどると、基準電圧が分圧の線を上から下へ横切るのはどこ？":
          "点灯位置は合っている。最も低い所から先へ進んで二つ目の交点を探そう。0° でも区間は続くことがある。"};
      }
    };
  });

  kit.consequence.add("resistance-vs-temperature","測温プローブの自己発熱",c=>{
    const k=c.sample,t0=[0,10,20][c.round],T=[40,60,80][c.round];
    const name=["金属","標準抵抗","NTC"][k-1];
    const resistance=k===1?1+.004*(T-25):k===2?1:exp(3500*(1/(T+273.15)-1/298.15));
    const loss=.1*(T-t0),I=sqrt(loss/resistance),V=I*resistance;
    const current=i=>num(i/10)+" mA",volts=i=>num(i/10)+" V";
    const dial=list(65,i=>point(127,153,99,PI+i*PI/65)),Y=j=>194-j*5;
    return {
      ask:name+"の素子は "+T+" °C で "+num(resistance,4)+" kΩ。周囲の温度は "+t0+" °C。周囲より 1 °C 高いごとに 0.10 mW を放熱する。定電流源を回して目標温度を保ち、そのときの端子電圧に印を付けよう。電流は 0.1 mA、電圧は 0.1 V 刻みで最も近い値を選ぶ。",
      hint:"定常状態では I²R と放熱がつり合う。電流を mA、抵抗を kΩ で表せば、電力の単位は mW。電圧には丸める前の電流を使おう。目標温度での抵抗が 1 kΩ とは限らない。",
      axes:[axis("加熱電流",65,0,current),axis("プローブの端子電圧",30,0,volts)],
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
        const msg=ok?"発熱と放熱がつり合った。測温時の電流が大きすぎると、プローブ自体が周囲より熱くなることがある。":
          !a?(i/10<I?"目標温度での放熱を補うには発熱が足りない。まず温度差から放熱を求めよう。":"この電流では発熱が放熱を上回る。電流を半分にすると発熱は何倍になる？"):
          "電流の目盛りは合っている。丸める前の電流と目標温度での抵抗から端子電圧を求めよう。";
        return {ok,note:msg+"  ΔT = "+(T-t0)+" K"};
      }
    };
  });

  kit.consequence.add("electric-potential","谷底から等電位線を探す",c=>{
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
    const markers=["左の球からの距離","谷底からの距離","右の球からの距離"],label=(n,k)=>num(distance(n,k),1)+" cm";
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
      ask:"2 球を結ぶ線上で電位が最も低い点は "+c.anchor.ys[0]+" V。その点から真上に 1 本、各球から斜めに 1 本ずつプローブを動かし、 "+goal+" V の等電位線が通る位置を探そう。各点で 5 V の差まで認める。曲線は中央の探針で測った電位に合わせて変わる。",
      hint:"両側の目盛りは鉛直から内側へ 30° 傾いている。1 本ずつ動かして電位の変化を見よう。線上で最も低い点から上へ動くと、電位は高くなる？",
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
        if(k<0)return {ok:true,note:"3 本とも範囲に入った。線上の谷底から線を離れて上へ動くと、電位はさらに下がる。"};
        return {ok:false,note:markers[k]+"    "+(diff(a[k],k)>0?"電位が高すぎる。目盛りに沿って遠ざけよう。もう一つの正電荷も電位に寄与する。":"電位が低すぎる。目盛りの起点に近づけて、読みを比べよう。")};
      }
    };
  });

  kit.consequence.add("current-field","方位磁針のそばに導線を置く",c=>{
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
      ask:"電流は "+pm(current)+" A。正の向きは紙面の手前で、元の一様な背景磁場は上向きのまま。原点のプローブで合成磁場が "+shown(target)+" となるよう導線を動かそう。成分は右向き、上向きの順。1 目盛りは 1 cm。白は現在の合成磁場、緑は目標。",
      hint:"測定値から元の導線の寄与 20I/r を引いて背景磁場を求めよう。目標から背景を引いたベクトルが必要な導線の磁場。向きは右ねじの法則で決まり、導線から遠いほど弱くなる。",
      axes:[axis("導線の水平座標",20,20,label),axis("導線の鉛直座標",20,20,label)],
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
        if(!b)return {ok:false,note:"プローブと太さのない導線は重ねられない。まず原点から導線を離そう。"};
        const ok=target.every((u,k)=>equal(u,b[k],.01));
        return {ok,note:ok?"導線の磁場は円周の接線方向に生じ、背景磁場と足し合わせると目標に重なる。":
          b[0]*hx<=0?"水平成分が逆向き。導線をプローブの反対側へ移せば、導線による磁場の向きが反転する。":
          "青い矢印は導線の磁場の向き。まずプローブの周りで向きを合わせ、次に距離で強さを調整しよう。"};
      }
    };
  });

  kit.consequence.add("mass-spec","二つのスポットを同時に撮れる？",c=>{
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
      ask:"質量 "+m+" u の同じ 1 価イオンを、最初の二つの速度選別用電場で分けて同時に入射させる。分析用の磁場は "+B+" T に変えた。2 本のビームはそれぞれ半周する。下のシャッターで到着時刻を合わせ、右のフィルムで 2 点の間隔を決めよう。金色の半円が予想する経路。0.05 µs、1 cm 刻みで最も近い値を選ぼう。",
      hint:"同じ磁場では速い方が大きな半円を描く。半周の時間は µs 単位で π × 0.010364 × 質量数 ÷ 分析用磁場。元の直径の差に 0.2 T を新しい磁場で割った比を掛けよう。",
      axes:[axis("半周後の露光時刻",80,0,stamp),axis("2 点の間隔",44,0,space)],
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
        return {ok,note:ok?"速くなると半周の道のりも同じ割合で長くなる。二つのビームは同時に露光でき、着く場所は異なる。":
          !a?"必要なのは半周の時間。質量と電荷の比が同じなら、選別する速さを変えてもサイクロトロン周期は変わらない。":
          "時刻は合っている。元の測定値は二つの直径。その差を取り、分析用磁場の強さに反比例させて間隔を出そう。"};
      }
    };
  });

  kit.consequence.add("coil-torque","回り止めピンの作用線を見つける",c=>{
    const T=c.anchor.ys[0],[fx,fy]=[[-3,5],[5,-3],[-5,-7]][c.round];
    const X=i=>142+10*(i-8),Y=j=>112-10*(j-8),board=grid(16,16,(i,j)=>[X(i),Y(j)]);
    const torque=(i,j)=>((i-8)*fy-(j-8)*fx)/100;
    const best=board.slice().sort((a,b)=>abs(torque(a[2],a[3])-T)-abs(torque(b[2],b[3])-T))[0];
    // Let a real hole capture the pin. Dropping it on the comparison dial
    // must not silently clamp both coordinates to a corner of the plate.
    const pin={...pad(0,1,board,gold),reach:14};
    const label=i=>pm(i-8)+" cm";
    return {
      ask:"正味のトルクが最大だった "+c.anchor.x+"° でコイルを固定した。離すと時計回りに動く。格子の穴にピンを挿し、力 ("+pm(fx)+", "+pm(fy)+") N で回転を抑えよう。トルクの許容差は 0.002 N·m。右と上が正で、1目盛りは 1 cm。板の外に放すとピンは元の穴へ戻る。",
      hint:"軸から作用線までの垂直距離に注目。反時計回りを正とし、穴の座標を cm で表すとトルクは (xFᵧ − yFₓ) ÷ 100。同じ作用線上のほかの穴も試そう。",
      axes:[axis("ピンの水平位置",16,8,label),axis("ピンの鉛直位置",16,8,label)],example:best.slice(2),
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
        return {ok,note:ok?"逆向きで同じ大きさのトルクが得られた。金色の作用線上なら、別の穴を選んでも垂直距離は同じ。":
          u<=0?"まず回転方向を見よう。作用線が軸を通ればトルクはゼロ。軸の反対側へ移してみよう。":
          u<T?"回転方向は合っている。緑の垂直距離が短すぎるので、作用線を軸から離そう。":"逆向きのトルクがコイルの正味のトルクを超えた。緑の垂直距離を短くしよう。"};
      }
    };
  });

  kit.consequence.add("hall-effect","磁気バーコードを複製する",c=>{
    const s=c.sample,level=[-1,-.5,-.4,-.2,0,.2,.4,.5,1],offset=.6;
    const trace=[[1,-2,-1],[-2,1,2],[2,1,-1]][c.round].map(v=>v+offset);
    const X=n=>88+149*n,Y=i=>145-57*level[i];
    const tips=trace.map((_,n)=>level.map((v,i)=>[X(n)+57*sqrt(1-v*v),Y(i)]));
    const b=i=>pm(level[i])+" T",signal=i=>offset+s*level[i];
    return {
      ask:"感度 "+pm(s)+" mV/T の探針で左から右に走査する。磁場が 0 のときの表示は 0.6 mV。各区間で 1 T の磁場を回し、上向きを正として鉛直成分だけを測る。白線の記録 "+trace.map(v=>pm(v,1)).join("、")+" mV を再現しよう。成分の大きさは 0.2、0.4、0.5、1 T から選べる。",
      hint:"各区間の読みから固定のずれを引き、残った電圧を符号付きの感度で割ろう。感度が負なら、電圧差が正のとき磁場はどちら向き？",
      axes:trace.map((_,n)=>axis("磁気片"+" "+(n+1),8,4,b)),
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
        if(n<0)return {ok:true,note:"3 区間とも一致した。磁極は磁場がゼロのときとの差と、感度の符号を組み合わせて判断する。"};
        return {ok:false,note:"● "+(n+1)+"    "+((trace[n]-offset)*s*level[a[n]]<=0?"この区間は磁極が合わない。白線の読みから 0.6 mV を引いて極性を考え直そう。":"この区間の極性は合っている。磁場がゼロのときとの電圧差を比べ、磁場の強さを調整しよう。")};
      }
    };
  });

  kit.consequence.add("eddy-current","トレーを揺らさずに止める",c=>{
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
      ask:"0.45 kg のトレーをばねにつるす。g は 10 m/s² とする。フックで有効巻数 n を変え、つり合い位置での沈み込みを "+num(100*sag)+" cm にしよう。板 1 枚の減衰係数は "+b+" kg/s。自然長から静かに離したときに振動しないよう、下段で最少枚数の板を入れよう。",
      hint:"巻数が多いほどばねは柔らかい。ばね定数は k = 90/n N/m。つり合いでは k と沈み込みの積が重さに等しい。板の減衰係数の合計が 2√(km) 以上なら振動しない。",
      axes:[axis("ばねの有効巻数",11,0,count),axis("ブレーキ板の枚数",11,0,count)],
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
        const msg=ok?"放した後に振動するかは減衰で決まり、最後の高さは重さとばねで決まる。":
          !height?"まずばねを選ぼう。静止時には速さがゼロなので、板の枚数を変えても最後の沈み込みは変わらない。":
          j+1<need(i)?"ばねは合っているが、減衰は臨界値より小さい。わずかな揺り戻しが見えにくくても、2√(km) と比べよう。":
          "振動は止まった。板はまだ 1 枚減らせる。臨界値と 1 枚あたりの減衰係数を比べよう。";
        return {ok,note:msg+"  Δy = "+num(length(i)*100)+" cm"};
      }
    };
  });

  kit.consequence.add("dc-motor","インクが乾いた直後に押せるのはどこ？",c=>{
    const F=[10,6,5][c.round],wait=[.4,.3,.3][c.round],peak=c.anchor;
    const radius=i=>.5+i*.25,torque=i=>F*radius(i)/100;
    const speed=i=>radius(i)*max(0,(6-20*torque(i))*20);
    const X=d=>212+4*d,Y=i=>118-16*radius(i);
    const mark=i=>num(radius(i))+" cm",length=j=>j+" cm";
    return {
      ask:"モーターでフィルムを直接送る。接線方向の抵抗力は "+F+" N で、ローラーは滑らない。青い点で半径を変え、測定で出力が最大だった負荷に合わせよう。インクが乾くまでに "+wait+" s かかる。乾いた直後に押せる位置まで金色の圧着ローラーを動かそう。右は上から見た図。",
      hint:"出力が最大だったときのトルクを抵抗力で割ると半径が分かる。そのときの軸出力は抵抗力と送り速度の積。インクが乾くまでにフィルムが進む距離だけ、印字ヘッドからローラーを離そう。",
      axes:[axis("駆動ローラーの半径",18,14,mark),axis("ヘッドから圧着ローラーまで",60,60,length)],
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
        return {ok,note:ok?"半径でモーターの負荷が決まる。乾燥時間が同じなら、フィルムが速いほど圧着ローラーをヘッドから離す必要がある。":
          !matched?(torque(i)>=.3?"半径が大きすぎて抵抗のトルクが停止トルクに達した。小さくしてみよう。":"まずトルクを比べよう。接線方向の抵抗力と半径の積が最適な負荷と一致するように、cm と m に注意しよう。"):
          j<wait*speed(i)?"出力は最大だが、乾く前にインクがローラーに触れてしまう。":"インクはもう乾いている。ヘッドに近づけて、乾いた直後に押せる位置を探そう。"};
      }
    };
  });

  kit.consequence.add("cyclotron-frequency","円軌道をらせんに伸ばす",c=>{
    const q=c.sample,B=[.5,.4,.8][c.round],along=[.5,.75,1][c.round],across=[1,1.4,1.8][c.round];
    const f=15.25*B/q,pitch=10*along/f,radius=10*across/(2*PI*f);
    const step=i=>.5+i/10,r=j=>.1+.05*j,X=i=>135+78*step(i),Y=j=>112.5-78*r(j);
    const label=i=>num(step(i))+" cm",size=j=>num(r(j))+" cm";
    return {
      ask:"同じイオンを "+B+" T の磁場に入れる。磁場に平行な速さと垂直な速さは順に "+along+"、"+across+"、単位はどちらも 10⁵ m/s。下の端点と最初の山を動かし、横から見た 1 周を描こう。ピッチは 0.1 cm、半径は 0.05 cm 刻みで最も近い値を選ぶ。",
      hint:"陽子に対する質量電荷比の倍率 "+q+" を使おう。サイクロトロン周波数は f = 15.25 B ÷ 倍率、単位は MHz。1 周する間に平行成分は 1 ピッチ進み、垂直成分は円周を 1 周する。",
      axes:[axis("1 周のピッチ",35,30,label),axis("円運動の半径",23,18,size)],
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
        return {ok:a&&b,note:a&&b?"1 周の時間は共通だ。平行な速さを増すとピッチが伸び、半径を変えるのは垂直な成分だ。":
          !a?"まず平行な成分を見よう。磁場に沿って進む距離は平行な速さと周期の積。らせん全体の長さとは異なる。":
          "ピッチは合っている。垂直な成分が 1 周で進むのは円周の長さ。2π で割ると半径になる。"};
      }
    };
  });

  kit.consequence.add("biot-savart-axis","最も強かったコイルを巻き直す",c=>{
    const z=[4,6,12][c.round],stock=50*c.anchor.x;
    const r=i=>i+2,n=j=>5*(j+1),cost=(i,j)=>r(i)*n(j);
    const field=(i,j)=>16*PI*n(j)*r(i)**2/(r(i)**2+z*z)**1.5;
    const choices=list(14,i=>[i,Math.floor(stock/(5*r(i)))-1]);
    const best=choices.sort((a,b)=>field(...b)-field(...a))[0],peak=field(...best);
    const spool=list(34,j=>point(350,106,27+1.6*j,(12*j-240)*rad));
    const label=i=>r(i)+" cm",turns=j=>String(n(j)),size=i=>5.8*r(i);
    return {
      ask:"最大の磁場を生んだ 50 回巻きのコイルをほどく。電流は 0.8 A のまま、プローブを軸上で中心から "+z+" cm の位置に移す。青い点で半径を変え、金色の糸巻きに沿って 5 回ずつ巻こう。線は余ってもよい。使える線で得られる最大磁場の 99% 以上を目指そう。",
      hint:"引き出し線と線の太さを無視すると、必要な長さは半径と巻数の積に比例する。いくつかの半径で何回巻けるか調べ、磁場を比べよう。巻数が不足しても元の半径が最強だろうか？",
      axes:[axis("コイルの半径",14,14,label),axis("総巻数",34,1,turns)],example:best,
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
      live:([i,j])=>"R = "+label(i)+"    N = "+turns(j)+"    "+(cost(i,j)>stock?"線の長さが不足":"B = "+num(field(i,j),3)+" µT"),
      judge([i,j]){
        if(cost(i,j)>stock)return {ok:false,note:"その回数を巻くには線が足りない。半径と巻数の積を、ほどく前と比べよう。"};
        const share=field(i,j)/peak,ok=share>=.99-1e-10;
        return {ok,note:(ok?"線の長さが決まっていると、半径を大きくするほど巻数が減る。両者の最適な組み合わせはプローブの位置にもよる。":
          cost(i,j)+5*r(i)<=stock?"もう 5 回巻ける。この半径で最も強い磁場を出してから、ほかの半径を試そう。":
          "この半径ではこれが限界。別の半径で、元の線をほぼ使い切る巻数を試そう。")+"  B / Bₘₐₓ = "+num(100*share,3)+"%"};
      }
    };
  });

  kit.consequence.add("photoelectric","どの角度の電子まで格子を越える？",c=>{
    const W0=c.sample,U=[.3,.55,.8][c.round],bands=[5.2,5.8],color=[blue,gold];
    const tracks=bands.map((_,k)=>list(28,i=>point(39+235*k,177,103,(3*i-90)*rad)));
    const energy=(k,i)=>(bands[k]-W0)*cos(i*3*rad)**2;
    // A zero normal speed at the mesh does not count as crossing it.
    const through=(k,i)=>energy(k,i)-U>1e-9,angle=i=>3*i+"°";
    const limit=bands.map((_,k)=>list(28,i=>i).filter(i=>through(k,i)).at(-1));
    return {
      ask:"仕事関数 "+W0+" eV の金属を使う。金属面に平行な格子に "+U+" V の逆電圧をかける。左は 5.2 eV、右は 5.8 eV の光子を当て、それぞれ運動エネルギーが最大の電子を考える。法線から右へ回し、通過できる最大の放出角を 3° 刻みで探そう。格子面で止まる場合は除く。",
      hint:"各分度器の右には、電子の板からの高さと時間の関係が描かれる。光子のエネルギーから仕事関数を引いた運動エネルギーのうち、逆電場に逆らえるのは cos²θ の割合だけ。逆電圧の値と比べ、次の目盛りでも網を越えるか試そう。",
      axes:bands.map(E=>axis(E+" eV"+" の放出角",28,0,angle)),example:limit,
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
        if(k<0)return {ok:true,note:"どちらも通過の境界に達した。全体の運動エネルギーが大きくても、格子に沿う成分は通過に使えない。"};
        return {ok:false,note:bands[k]+" eV    "+(through(k,a[k])?"この角度も次の目盛りも通過できる。さらに法線から離し、垂直方向の運動エネルギーの下限を探そう。":
          "法線方向の運動エネルギーが足りない。法線に近づけよう。速度とエネルギーでは成分の割合が異なる。")};
      }
    };
  });

  kit.consequence.add("x-ray-tube","2 回の露光で見るブラッグ反射",c=>{
    const read=[40,50,60][c.round],shift=c.sample,lambda=read-shift;
    const theta=m=>Math.asin(m*lambda/160)/rad,color=[blue,gold];
    const arcs=[159,110].map(r=>list(60,i=>point(191,188,r,-2*i*rad)));
    const mark=i=>2*i+"°";
    return {
      ask:"同じ分光器で新しいスペクトル線を測ると "+read+" pm。ゼロ点のずれは "+pm(shift)+" pm、結晶の面間隔は 80 pm。結晶の向きを変えて 2 回露光しよう。外周の青い検出器は 1 次、内周の金色の検出器は 2 次のピークへ。入射方向から反時計回りに測り、最も近い 2° 刻みに合わせよう。",
      hint:"まず測定値からゼロ点のずれを引こう。ブラッグ条件は 2d sin θ = nλ。θ は光線と結晶面のなす角。入射方向から検出器までの角度はその 2 倍になる。",
      axes:[axis("1 次の散乱角",60,0,mark),axis("2 次の散乱角",60,0,mark)],example:[1,2].map(m=>round(theta(m))),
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
        if(k<0)return {ok:true,note:"2 回とも条件を満たした。波長が同じなら 2 次では sin θ が 2 倍になる。散乱角そのものが 2 倍になるとは限らない。"};
        const i=a[k],m=k+1,implied=160*sin(i*rad)/m;
        return {ok:false,note:"n = "+m+"    λ ≈ "+num(implied,1)+" pm    "+(equal(i*2,theta(m),1)?
          "それは光線と結晶面のなす角。検出器で測るのは進行方向の変化全体だ。":
          "ゼロ点のずれの符号を確かめて、散乱角の半分を式に入れよう。どちらの次数からも同じ波長が得られるはずだ。")};
      }
    };
  });
})(window.ProbeLab);
