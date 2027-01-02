/* Mechanics workshops. Distances and forces on the diagrams use local scales. */
(function(kit){
  "use strict";
  const {lab}=kit.studio;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const g=9.8, pi=Math.PI, tau=2*pi, rad=a=>a*pi/180;
  const {abs,sqrt,min,max,round,hypot,sin,cos}=Math;
  const trim=(x,a,b)=>max(a,min(b,x)), snap=(x,a,b)=>trim(round(x),a,b);
  const n=(x,d=2)=>Number(x.toFixed(d)), near=(a,b,tol=.001)=>abs(a-b)<=tol;
  // One physical state feeds the prediction, the drawing and the solid.
  // Masses are in tonnes, so momentum and kinetic energy are in t·m/s and kJ.
  function coupling(a,b){
    const p=3*a-2*b,v=p/(a+b),before=(9*a+4*b)/2,after=p*v/2;
    return {p,v,before,after,loss:before-after};
  }
  // A one-kilo ball arrives at +3 m/s. The two force settings last
  // half a second each. Its first zero speed may lie in either interval.
  function catchThrow(a,b){
    const v=3+a/2,w=v+b/2,x=.75+v/4,end=x+(v+w)/4;
    const halt=v<=0?-3/a:w<=0 ? .5-v/b : null;
    const turn=halt==null?null:v<=0?1.5*halt:x+v*(halt-.5)/2;
    return {v,w,end,halt,turn};
  }
  kit.studio.catchThrow=catchThrow;
  function runout(k,h,pad,joint){
    const H=h/10,first=[.15,.25,.4][pad],mixed=k.final&&joint!=null;
    const [h0=0,p0=0]=k.prior[0]??[],ref=h0/10,old=ref/[.15,.25,.4][p0];
    const second=mixed?ref/old:first;
    // Energy per unit weight is a height. Never let the second mat
    // brake a cart that already stopped before it reached the joint.
    const start=sqrt(2*g*H),remaining=mixed?max(0,H-first*joint):0;
    const speed=sqrt(2*g*remaining),target=sqrt(2*g*ref);
    const d=remaining>0?joint+remaining/second:H/first;
    const t1=(start-speed)/(g*first),t2=speed/(g*second);
    const photo=u=>{
      const t=u*(t1+t2),s=t-t1;
      return s<=0?start*t-g*first*t*t/2:joint+speed*s-g*second*s*s/2;
    };
    return {mixed,first,second,start,speed,target,d,old,photo};
  }
  kit.studio.runout=runout;
  function rescue(height,seconds,bulb=1){
    const motor=20*height,light=2*seconds;
    const drive=motor/.8,feed=light/(bulb ? .4 : .2);
    const need=drive+feed,heat=need-motor-light;
    const powered=need<=100,cool=heat<=40,ready=powered&&cool;
    // The longest feasible run uses the least permissible lift and the
    // more efficient lamp. At the limit both constraints can bind at once.
    const lift=20*2/.8,watts=2/.4;
    const longest=min((100-lift)/watts,(40-(lift-20*2))/(watts-2));
    return {motor,light,drive,feed,need,heat,powered,cool,ready,lit:ready&&seconds>0,
      complete:ready&&height>=2&&seconds>=longest};
  }
  // Idealized, piecewise terminal descent. In the lowest 6 m the
  // package follows the air horizontally without a transition time.
  function chuteFlight(k,h,c,f,x){
    const rate=6/c,time=y=>max(0,y-h)/6+min(y,h)/rate;
    const low=time(6),total=time(16),old=k.final&&x==null&&f;
    const wind=old?0:1.5,drift=wind*low,r=x??0;
    const at=h=>r+wind*(low-time(min(h,6)));
    return {rate,total,old,drift,at,landing:at(0),low,r};
  }
  kit.studio.chuteFlight=chuteFlight;
  function flight(k,p,q){
    const mu=398600,first=sqrt(mu/7000)+(k.prior[0]?.[0]??0);
    const start=k.final?2/(2/7000-first*first/mu)-7000:7000;
    const speed=sqrt(mu/start)+p,a=1/(2/start-speed*speed/mu),far=2*a-start;
    // Angular momentum fixes the pre-burn tangential velocity. The same
    // point may become the NEAR apsis when the second burn overshoots.
    const arrival=speed*start/far+q,error=arrival-sqrt(mu/far);
    const opposite=2/(2/far-arrival*arrival/mu)-far;
    const fuel=n(p+q,3),inside=min(far,opposite)>=13900&&max(far,opposite)<=14100;
    return {start,far,opposite,a,error,fuel,inside};
  }
  // Equal and opposite impulses act until the rope is released. Along
  // parallel, closely spaced lanes the skaters pass freely once it is slack.
  function tow(j,t,F,d){
    const early=F*d*d/2>j*(t+d);
    const duration=early?(j+sqrt(j*j+2*F*j*t))/F:d,J=F*duration;
    const choices=[];
    if(J>0&&!early){
      for(let i=1;i<=20;i++){
        const s=i/10,f=5*round(J/s/5);
        if(f>=5&&f<=160&&near(f*s,J)&&f*s*s/2<=j*(t+s))choices.push([f,s]);
      }
    }
    return {duration,J,offset:j*(t+4)-J*(4-duration/2),choices};
  }
  // A massless inextensible cord ties radial motion to the vertical
  // motion of the rack. Integrate the first 0.10 s only; all allowed
  // initial conditions keep both masses clear of either end stop.
  function liftTrip(k,h,v){
    const [,,,start,stop]=k.prior[0],up=(start-490)/50,down=(490-stop)/50;
    const lower=h/10,upper=v/10,a=sqrt(2*lower/up),peak=up*a;
    const b=a+(upper-lower)/peak,total=b+peak/down;
    const height=upper+peak*peak/(2*down);
    return {start,stop,a,b,peak,total,height};
  }
  kit.studio.liftTrip=liftTrip;
  function hanger(r,n,v,b){
    const m=.2,M=n/10,L=r*b,dt=.002,points=[];
    const accel=q=>(m*L*L/q**3-M*g)/(m+M);
    let phi=0;
    for(let i=1;i<=50;i++){
      const u=v+dt*accel(r)/2,q=r+dt*u;
      v=u+dt*accel(q)/2;
      phi+=dt*L*(1/(r*r)+1/(q*q))/2;
      r=q;
      if(i%10===0)points.push([r*cos(phi),-r*sin(phi),r]);
    }
    return points;
  }
  // A strobe records the car centre at half-second intervals. Changing
  // the pressure affects the braking run, never the electronics delay.
  function stopRun(k,t,b,j){
    const measured=k.prior[0]?.[2],freight=k.final&&measured!=null;
    const brake=freight?j:5,delay=freight?measured/10:1,run=10/brake;
    const onset=10*(b+delay),past=max(0,b<0?0:t-b-delay);
    const d=10*t-.5*brake*past*past,done=b>=0&&near(t,b+delay+run);
    const speed=sqrt(max(0,100-2*brake*max(0,19-onset)));
    const film=[0,5,10];
    for(let i=1;i<2*run;i++)film.push(10+5*i-brake*i*i/8);
    film.push(10+50/brake);
    return {freight,brake,delay,run,onset,d,done,speed,film,limit:freight?2:3.5};
  }
  kit.studio.mechanics=Object.freeze({coupling,rescue,flight,tow,hanger,stopRun});
  const path=(N,p,c=mint,w=2)=>P(Array.from({length:N+1},(_,i)=>p(i/N)),c,w);
  function rail(y,x=24,e=456){
    R(x,y,e-x,6,steel,"none",1);
    L(x,y,e,y,dim,2);L(x,y+4,e,y+4,bg,1);
    for(let a=x+8;a<e;a+=32){
      C(a,y+3,1,dim);L(a+2,y+6,a-3,y+10,steel,2);
    }
  }
  function cart(x,y,c=mint,w=54){
    R(x-w/2,y-29,w,17,steel,c,3);
    L(x-w/2+3,y-26,x+w/2-3,y-26,dim,1);
    L(x-w/2+3,y-12,x+w/2-3,y-12,c,3);
    for(let d of [-1,1]){
      const q=x+d*w*.3;
      C(q,y-6,5.5,bg,c);C(q,y-6,2,dim);
      L(q,y-6,q+4*cos(x/6),y-6+4*sin(x/6),ink,1);
      L(x+d*(w/2-3),y-24,x+d*(w/2-3),y-17,c,2);
    }
  }
  function marks(a,b,y,N,fn){
    L(a,y,b,y,dim);
    for(let i=0;i<=N;i++){const x=a+i*(b-a)/N;L(x,y-5,x,y+5,dim);W(x,y+24,fn(i),dim,14)}
  }
  function disc(x,y,r,c=blue){
    C(x,y,r,steel,c);C(x,y,r*.84,bg,dim,1);
    C(x,y,4,ink);C(x,y,2,steel);
    for(let k=0;k<4;k++){
      const a=k*pi/2;L(x+.18*r*cos(a),y+.18*r*sin(a),x+.84*r*cos(a),y+.84*r*sin(a),c,2.2);
    }
  }
  function ramp(a,h=160,x=154,y=200){
    const c=cos(rad(a)),d=sin(rad(a)),p=(b,k=0)=>[x+b*c-k*d,y-b*d-k*c];
    P([[x,y],p(h),[x+h*c,y]],dim,2,"#162f46",true);
    for(let i=1;i<=4;i++){
      const [X,Y]=p(h*i/5);
      L(X,Y,X,y,steel,2);
      if(i>1)L(X,Y,X-h*c/5,y,steel,2);
    }
    L(x,y,...p(h),ink,3);C(x+h*c,y,4,steel,dim,1);return p;
  }
  function block(p,b,w=36,h=30,c=mint){
    P([p(b-w/2),p(b+w/2),p(b+w/2,h),p(b-w/2,h)],c,2,steel,true);
    for(const d of [-1,1])L(...p(b+d*w*.32,2),...p(b+d*w*.32,h-2),dim,2);
    L(...p(b-w*.46,2),...p(b+w*.46,2),c,2);
  }

  function sled(x,y,c){
    L(x-18,y-10,x-14,y-2,dim,3);L(x+18,y-10,x+14,y-2,dim,3);
    P([[x-29,y-9],[x-23,y-2],[x+24,y-2],[x+30,y-11]],ink,2.5);
    R(x-24,y-14,48,5,c,"none",1);
    R(x-13,y-30,26,15,steel,c,2);
    for(const d of [-1,1])L(x+d*8,y-28,x+d*8,y-16,c,1.7);
  }
  function crate(x,y,w,h,c){
    R(x,y,w,h,steel,c,2);
    for(const d of [.16,.84]){
      const X=x+d*w;
      L(X,y+1,X,y+h-1,c,2);
      C(X,y+4,1.1,bg);C(X,y+h-4,1.1,bg);
    }
    L(x+.22*w,y+h-4,x+.78*w,y+4,dim,1.7);
  }
  function camera(x,y,lit=false){
    R(x-20,y-13,40,26,steel,dim,3);R(x-11,y-19,14,7,dim);
    C(x,y,10,bg,dim);C(x,y,6,blue);C(x+14,y-8,2,lit?mint:red);
    for(const d of [-1,1])L(x,y+13,x+12*d,y+27,dim,2);
  }

  function shaft(x,top,w,h,y){
    for(const X of [x+7,x+w-7]){
      L(X,top+4,X,top+h-4,bg,3);
      for(let j=1;j<=8;j++)L(X-2,top+22*j,X+2,top+22*j,dim,1);
    }
    for(const d of [-1,1])L(x+w/2+d*14,top+2,x+w/2+d*14,max(top+2,y),ink,1.5);
  }
  function poolTable(target=[316.2,57.6],cue=[255.8,200.4]){
    R(26,15,428,210,"#144940","#a98162",13);
    R(34,22,412,196,"none","#487e76",9);
    for(const y of [18,222])for(let i=0;i<=6;i++)C(60+60*i,y,1.9,gold);
    for(const x of [30,450])for(let j=0;j<3;j++)C(x,71+49*j,2,dim);
    if(target){C(...target,14,bg,gold);C(...cue,14,bg,mint)}
  }
  // Space stroboscopic images uniformly in time, not by polar angle.
  // The focus is to the left of the centre, with periapsis at E = 0.
  function channel(p,q){
    // The danger zone includes the hull clearance. Test the full legs,
    // not just the midway waypoint. Coordinates here are metres.
    const distance=(a,b,y)=>{
      const dx=b-a,s=trim(-(dx*a+20*y)/(dx*dx+400),0,1);
      return hypot(a+dx*s,y+20*s);
    };
    return min(distance(0,p,-20),distance(p,q,0));
  }
  kit.studio.channel=channel;
  function orbitDots(x,a,b,e,count,half=false){
    for(let i=1;i<count;i++){
      const mean=(half?pi:tau)*i/count;
      let E=mean;
      for(let j=0;j<7;j++)E-=(E-e*sin(E)-mean)/(1-e*cos(E));
      C(x-a*cos(E),120+(half?-1:1)*b*sin(E),i%3?1.8:2.5,i%3?dim:ink);
    }
  }
  // Two runs use the same generator and lift. A sensor at the bottom
  // must see different speeds while the peak receives the same energy.
  function recovery(h,k,i,E){
    const slots=[2,3,4,6,7,8],s=slots[i]/10;
    const grade=(s<.5?h:k)*cos(pi*s)**2;
    const speed2=5.6**2+2*g*h,entry=sqrt(speed2-2*g*grade);
    const on=entry>=7&&entry<=8,take=on?E:0;
    const low=sqrt(speed2-(s<.5?2*take:0)),top=(speed2-2*take)/(2*g);
    return {slots,s,entry,on,low,top,peak:sqrt(2*g*max(0,top-k))};
  }
  kit.studio.recovery=recovery;
  function sun(x){
    C(x,120,10,gold);
    for(let j=0;j<8;j++){
      const a=pi*j/4;
      L(x+12*cos(a),120+12*sin(a),x+16*cos(a),120+16*sin(a),gold,1.5);
    }
  }
  lab("uniform-accel","試走曲線を描く",
    "金線は前の車です。原点から右へ4秒まで線を描き、新しい車を静止から等加速度で16 m走らせます。下の光電ゲートを動かし、前回の記録時刻に通過させます。速度は毎秒、整数で読み取ります。",
    "等加速度運動では毎秒の速度の増分が一定です。走行距離は同じでも、初めに大きく加速した前の車は、記録線の左の面積が大きく、この時点では先にいます。",
    [6,2,4],[["record",149,166,234,132,319,98,404,64],["fork",285,222]],([a,b,t,c=0,d1=0,k=0,gate],u)=>{
      const x=234,y=200-17*a,z=200-17*b,d=2*a+b,linked=u.final&&gate!=null;
      for(let i=0;i<=10;i+=2){L(64,200-i*17,429,200-i*17,steel,1);W(43,200-i*17,i,dim,14)}
      for(let j=0;j<=10;j++)L(60,200-j*17,66,200-j*17,dim,1.5);
      L(64,30,64,200,dim,1);L(404,30,404,200,dim,1,true);
      W(137,18,"v (m/s)",ink,15);L(64,201,404,201,dim);if(!linked)for(let j=1;j<=4;j++)W(64+j*85-7,225,j+" s",dim,15);
      if(u.final&&u.prior.length){
        const [prev,tip,at]=u.prior[0],v=[0,c,a,d1,b],area=v.slice(1,k+1).reduce((s,h,i)=>s+(h+v[i])/2,0);
        for(let i=1;i<=4;i++){
          const x=64+85*i,y=200-17*v[i];
          L(x,28,x,200,steel,1,true);
          if(k>=i){
            const Y=200-17*v[i-1];
            P([[x-85,200],[x-85,Y],[x,y],[x,200]],steel,1,"#1e4450",true);
            L(x-85,Y,x,y,mint,3);C(x,y,4,mint);
          }
        }
        // The earlier run must remain visible when the new one encloses it.
        L(64,200,234,200-17*prev,gold,2,true);
        L(234,200-17*prev,404,200-17*tip,gold,2,true);
        const difference=c+a/2-prev;
        if(!linked&&k>=2)W(323,18,"Δx(2 s) = "+difference+" m",gold,15);
        const sample=points=>{
          const speeds=[];
          for(let i=1;i<=4;i++){
            const col=64+85*i;
            let q=points.findIndex(p=>p[0]>=col);
            if(q<0&&i===4&&points.at(-1)[0]>=col-12)q=points.length-1;
            if(q<1)break;
            const [x0,y0]=points[q-1],[x1,y1]=points[q];
            const value=x1<=col?y1:y0+(y1-y0)*(col-x0)/(x1-x0);
            speeds.push(snap((200-value)/17,0,10));
          }
          const [c=0,a=0,d=0,b=0]=speeds;
          return [a,b,4,c,d,speeds.length];
        };
        const straight=k===4&&v.every((value,i)=>value===c*i);
        if(linked){
          // The lamp on the sliding gate is read at the retained shutter
          // instant. Position comes from the integrated, sampled polyline.
          const distance=v.slice(1,at+1).reduce((s,h,i)=>s+(h+v[i])/2,0);
          const old=at<=2?prev*at*at/4:2*prev+(tip-prev)/4;
          const seen=k>=at,delta=distance-gate,hit=seen&&delta===0;
          const x0=64+85*at,rail=m=>105+20*m;
          W(311,15,"x₀("+at+" s) = "+old+" m",gold,15);
          L(x0,30,x0,200,gold,2,true);
          for(let j=1;j<=4;j++)W(64+85*j-8,187,j+" s",ink,14);
          L(rail(0),222,rail(16),222,dim,3);
          for(let j=0;j<=16;j++)L(rail(j),216,rail(j),j%4?225:231,ink,1.8);
          W(65,222,"m",dim,16);W(453,222,"16",dim,15);
          R(rail(gate)-11,212,22,20,steel,hit?mint:gold);
          if(seen){
            const atX=rail(min(16,distance));
            C(atX,208,4,hit?mint:blue);
            if(!hit)A(rail(gate),209,atX,209,blue,2);
          }
          u.trace("record","試走の記録ペン",64,200,pts=>[...sample(pts),gate]);
          u.drag("fork","計測用光電ゲート",rail(gate),222,x=>[a,b,t,c,d1,k,snap((x-105)/20,1,16)],gate+" m");
          u.legacyTrace("sketch","速度の線を描く",64,200,sample);
          const read="x₀("+at+" s) = "+old+" m · x = "+area+" m · D = "+gate+" m";
          const status=!seen?"":hit?" · 同期":delta>0?" · 通過済み":" · 未到達";
          const hint=k<4?"金線の記録時刻にゲートを合わせます。原点から4秒の線まで描き、記録線の左側の面積に注目します。":
            !straight?"1秒ごとに速度を読むと、隣り合う2点の速度の差はどこも同じですか？":
            area!==16?"ゲートが見るのは一瞬だけです。線全体の下の面積で終点も確かめます。":
            "青い点は撮影時の新しい車です。記録線の左にある三角形の面積から位置を求め、前の車と比べます。";
          return [straight&&area===16&&hit,read+status,hint];
        }
        u.archive?.("原点から 4 s の線まで描こう。毎秒、速度を整数で記録します。静止から等加速度で同じ 16 m を進ませよう。金色の線は前の記録です。Δx は 2 s 時点の新しい車のリードで、負は遅れを表します。","両区間の傾きが同じなら等加速度だ。速度グラフの二つの面積の和が４秒間の変位になる。");
        u.trace("sketch","速度の線を描く",64,200,sample);
        return [straight&&area===16,
          "v = "+v.slice(0,k+1).join(" / ")+" m/s · x = "+area+" m"+(k>=2?" · Δx(2 s) = "+difference+" m":""),
          k<4?"右の 4 s の線まで描くと、途中の各秒の速さを記録できる。":
          straight?"前の図と面積を比べ、直線の傾きを調整しよう。":
          "隣り合う速さの差を比べよう。等加速度なら差が一定になる。"];
      }
      P([[64,200],[x,y],[x,200]],mint,2,"#1e4450",true);
      P([[x,200],[x,y],[404,z],[404,200]],gold,2,"#493e31",true);
      for(let j=1;j<=4;j++){
        const X=64+85*j,Y=j<=2?200-8.5*j*a:y-8.5*(j-2)*(b-a);
        if(j%2){L(X,Y,X,200,dim,1,true);C(X,Y,3,j<2?mint:gold)}
        if(j===t)C(X,200,4,ink);
      }
      u.drag("mid","２秒後の速度",x,y,(p,q)=>[snap((200-q)/17,0,10),b,t],a+" m/s");
      u.drag("end","４秒後の速度",404,z,(p,q)=>[a,snap((200-q)/17,0,10),t],b+" m/s");
      const s=t<=2?a*t*t/4:a+a*(t-2)+(b-a)*(t-2)**2/4;
      L(64+85*t,32,64+85*t,199,ink,2,true);
      for(let j=1;j<=4;j++)u.tap("t"+j,"測定 "+j+" s",64+85*j+23,222,()=>[a,b,j]);
      return [d===16&&b===2*a&&t===2,(t===4?"":"x("+t+" s) = "+n(s)+" m · ")+"x(4 s) = "+d+" m · a₁ = "+a/2+" · a₂ = "+(b-a)/2+" m/s²",b===2*a?"傾きは一致した。面積を確認しよう。":"まず３点を直線上に並べよう。"];
    });

  lab("freefall","二つの塔で合奏",
    "最後の 0.5 秒を 1 枚に写します。高い塔の球が金色のゲートを通ると低い塔の球が離れます。青いシャッターをどちらかの塔に移します。球が通ってから 0.5 秒間露光し、終了時に両方の球が初めて床に触れるようにします。",
    "同じ 1 コマでも落下距離は異なります。高い塔の球は先に加速しているので、最後の 0.5 秒の光跡が長くなります。",
    [-1,-1],[["relay",211,91],["shutter",291,173],["expose"]],([a,b,release,side=0,frame=4],u)=>{
      const archive=u.final&&release==null&&(a>=0||b>=0),studio=u.final&&!archive;
      const gate=release??0,opens=frame+side*gate,shot=studio&&a>=0;
      const Y=(i,t)=>201-7.5*4.9*((i?2:4)**2-max(0,t)**2)/4;
      rail(211);
      [a,b].forEach((v,i)=>{
        const x=119+236*i,h=i?4.9:19.6,y=201-7.5*max(0,h-4.9*max(0,v)**2/4);
        const home=201-7.5*h,c=i?gold:mint,limit=i?2:4,hit=v===limit,past=v>limit;
        R(x-38,home-13,12,224-home,steel,dim,2);
        for(let j=0;j<=h;j+=1)L(x-37,201-7.5*j,x-(j%5?32:27),201-7.5*j,ink,1);
        R(x-41,home-18,54,7,steel,dim,2);
        R(x-9,home-15,18,6,v<0?c:steel);
        L(x-25,home,x+25,home,dim,1,true);
        R(x-23,209,46,6,hit?gold:past?dim:steel,dim,2);
        if(v<0&&!studio){
          P([[x+8,home-14],[x+44,home-14],[x+44,104],[x+55,104]],dim,1.5);
          C(x+40,104,3,c);
        }
        for(let k=0;k<min(v,i?2:4);k++)C(x,201-7.5*(h-4.9*k*k/4),3,"none",dim,1);
        if(shot&&v>0&&v<=(i?2:4)){
          L(x,Y(i,v-1),x,y,c,7);C(x,Y(i,v-1),6,"none",c,2);
        }
        C(x,y,9,i?gold:mint);W(x-18,26,h+" m",ink);
        if(hit)for(let d of [-1,1])A(x+d*13,199,x+d*36,185,gold);
        if(past)for(let d of [-1,1])R(x+(d<0?-23:12),204,11,3,ink);
        const st=[a,b];st[i]=0;
        if(v<0){
          const key=i?"low":"high",label=i?"低い塔から放す":"高い塔から放す";
          if(studio){if(release==null)u.legacy(key,label,()=>st,"tap");}
          else u.tap(key,label,x+54,104,()=>st);
        }
      });
      // The upper gate is positioned by fall distance. A pulse on the
      // camera clock opens the second magnet when the high ball arrives.
      if(studio){
        // The camera may be fired by either ball. Its clock starts at
        // that tower's release, not at the release of the first ball.
        const slit=Y(0,gate),eye=Y(side,frame),eyeX=55+236*side;
        for(const i of [0,1]){
          const X=55+236*i;
          L(X,Y(i,0)-5,X,208,steel,4);
          for(let j=0;j<=(i?2:4);j++)L(X-7,Y(i,j),X+7,Y(i,j),ink,1.5);
        }
        L(eyeX,eye,119+236*side,eye,blue,2,true);
        R(eyeX-13,eye-8,26,16,blue,ink,3);
        L(211,50,211,207,steel,4);
        for(let j=0;j<=4;j++)L(203,Y(0,j),220,Y(0,j),dim,1.8);
        L(129,slit,211,slit,gold,2,true);
        R(201,slit-7,20,14,gold,ink,2);
        const elapsed=u.prior[0][1];
        for(let j=0;j<=elapsed;j++)C(151,Y(0,j),3,dim);
        const stop=(i,y)=>snap(2*sqrt(max(0,(y-Y(i,0))/(7.5*4.9))),0,i?2:4);
        u.drag("relay","低い塔の放球ゲート",211,slit,(_,y)=>[-1,-1,stop(0,y),side,frame]);
        u.drag("shutter","両塔のカメラのシャッター",eyeX,eye,(x,y)=>{
          const i=Number(x>=173);
          return [-1,-1,gate,i,stop(i,y)];
        });
        u.btn("expose","落下を撮影",()=>[opens+1,max(-1,opens+1-gate),gate,side,frame]);
        u.tap("lift","両方を戻す",240,26,()=>[-1,-1]);
        if(release==null){
          u.legacy("gate","光ゲートで放す",(_,y)=>[stop(0,y),0]);
          u.legacy("step","0.5 秒進める",()=>[-1,-1],"btn");
        }
        W(358,56,"A → B  "+gate/2+" s",gold,16);
        W(358,84,(side?"B":"A")+" + "+frame/2+" s",blue,16);
        const won=a===4&&b===elapsed;
        const result=!shot?"灰色の点は前回の高い塔の球の像です。どちらの塔の目盛りも 0.5 秒刻みです。":
          gate+elapsed!==4?gate+elapsed>4?"低い塔の球の方が遅く着きます。金色のゲートで両塔の着地時刻をそろえます。":
          "低い塔の球が先に着きます。金色のゲートでどれだけ早まったのでしょうか。":
          a>4?"露光終了前に着地しました。シャッターをもう少し上に移します。":
          "シャッターが開くとき、各球の残りの落下距離はどれだけですか。";
        const seen=i=>n(max(0,Y(i, min(i?2:4,opens+1-i*gate))-Y(i,min(i?2:4,opens-i*gate)))/7.5,3);
        return [won,"前回の B の着地"+" "+elapsed/2+" s · A → B "+gate/2+" s · "+(side?"B ":"A ")+"露光"+" "+opens/2+"–"+(opens+1)/2+" s"+
          (shot?" · A / B "+seen(0)+" / "+seen(1)+" m":""),result];
      }
      if(u.final){
        const top=201-7.5*19.6,Y=i=>top+7.5*4.9*i*i/4;
        const beat=trim(b<0?max(0,a):a-b,0,4),gate=Y(beat);
        L(216,top,216,201,steel,4);
        for(let j=0;j<=4;j++){
          const y=Y(j);L(208,y,224,y,dim,1.5);
          if(!(j%2))W(258,y,j/2+" s",dim,15);
        }
        if(b<=0||a>=b){
          L(129,gate,209,gate,blue,1.5,true);R(201,gate-6,18,12,blue);
          if(b<=0)u.drag("gate","光ゲートで放す",211,gate,(_,y)=>{
            const time=2*sqrt(max(0,y-top)/(7.5*4.9));
            return [snap(time,0,4),0];
          });
        }
        if(a>=0&&b>=0)W(354,128,"Δt = "+n((a-b)/2)+" s",blue,16);
      }
      const next=v=>v<0?-1:min(v+1,9),miss=a>4||b>2;
      u.btn("step","0.5 秒進める",miss?null:()=>[next(a),next(b)]);
      u.tap("lift","両方を戻す",240,26,()=>[-1,-1]);
      const sec=(v,limit)=>v<0?"—":min(v,limit)/2+" s / "+n(4.9*min(v,limit)**2/4,3)+" m";
      return [a===4&&b===2,(archive?"以前の課題では 0.5 秒ごとに撮り、同じコマで着地させます。"+" · ":"")+"A · "+sec(a,4)+"    B · "+sec(b,2),miss?"同時に着けない。両方を戻して再試行しよう。":"隣り合う 0.5 秒ごとの写真で落下距離を比べよう。高い塔の球が半分落ちてからもう一方を放すと、なぜ同時に着かないのでしょう。"];
    });

  // In both views the tracked point can graze either edge of the opening.
  // Moving a constrained apex and back may leave a few ulps of difference.
  function windowShot(vx,vy){
    const range=vx*vy/5,h=vy*10/vx-500/(vx*vx);
    return {range,h,pass:abs(h-5)<=.5+1e-10};
  }
  kit.studio.windowShot=windowShot;
  lab("projectile","窓を通してゴールへ",
    "青い矢印に沿って初速度を引き、速さだけを変えます。次に頂点を上下に引くと、装置が壁のない場合の飛距離を保ちながら角度を調整します。投げて 10 m 地点の窓を通し、20 m の的の前後 0.5 m 以内に落とします。",
    "角度が一定なら速さを変えると頂点も着地点も動きます。飛距離を保って頂点を下げると飛行時間が短くなり、水平方向の速度を増やす必要があります。",
    [6,5,0],[["aim",126,88],["apex",209,118],["shoot"]],([vx,vy,f,rig],u)=>{
      const {range,h,pass}=windowShot(vx,vy);
      const end=min(range,24,pass?24:10),pt=(p,a=vx,b=vy)=>[39+p*17,203-17*(b*p/a-5*(p/a)**2)];
      const retry=u.final&&u.prior.length>0,shown=!!f||retry,hit=!pass&&range>=10;
      // Show enough digits to distinguish an impact from grazing the edge.
      const wallHeight=n(h,hit&&abs(abs(h-5)-.5)<.005?3:2);
      // The ball is a point in the model. The lower and upper inside edges
      // of the brass strips are exactly 4.5 and 5.5 m above the launch line.
      rail(203);
      for(let i=0;i<=24;i++)L(39+i*17,203,39+i*17,i%5?198:194,i%5?dim:ink,1.5);
      for(const [y,b] of [[19,109.5],[126.5,203]]){
        R(202,y,14,b-y,steel,dim,2);
        for(let v=y+12;v<b-7;v+=13)L(202,v,216,v,dim,1);
        for(const v of [y+6,b-6])C(209,v,1.7,ink);
      }
      for(const b of [108,128])R(196,b-1.5,26,3,gold,"none",0);
      for(const y of [109.5,126.5])L(222,y,271,y,gold,1.6);
      L(266,109.5,266,126.5,gold,2.4);
      W(209,226,"10 m",ink,19);W(39,226,"0 m",dim,18);

      // A gold target at 20 m and a separate measuring bracket. The first
      // stage measures free range; the second scores the actual landing.
      for(const d of [-1,1])P([[379+8.5*d,202],[379+14*d,195],[379+14*d,189]],gold,2);
      R(370.5,200,17,6,gold,"none",1);L(379,194,379,206,ink,1.8);
      const from=retry?370.5:379,to=retry?387.5:413,band=retry?gold:blue;
      L(from,210,to,210,band,3);
      for(const x of [from,to])L(x,205,x,214,band,2.5);
      W(377,226,retry?"的 20 ± 0.5 m":"壁なし R₀ 20–22 m",band,18);
      if(!shown)W(379,174,"的 20 m",gold,17);

      const mag=hypot(vx,vy),dx=vx/mag,dy=-vy/mag;
      R(21,201,37,7,steel,dim,2);
      L(39,203,39+29*dx,203+29*dy,steel,11);
      L(39,203,39+29*dx,203+29*dy,dim,4);
      L(39+29*dx-5*dy,203+29*dy+5*dx,39+29*dx+5*dy,203+29*dy-5*dx,ink,2);
      C(39,203,8,bg,blue);C(39,203,3,blue);

      // A continuous trace stops at the wall. Only the counterfactual
      // continuation is dashed. A short shot never acquires an impact.
      const plotted=[];
      // Reconstructing a 24 m throw from its apex can give 24 + 4e-15.
      const onScale=r=>r<=24+1e-9;
      function trace(a,b,r,stop,impact,old){
        const at=p=>pt(p,a,b),color=old?dim:mint,dash=old?dim:blue;
        plotted.push([at,r]);
        path(44,q=>at(q*stop),color,old?1.7:3);
        if(impact&&r>10){
          const limit=min(r,24),pieces=Math.ceil((limit-10)*1.16);
          for(let i=0;i<pieces;i++)path(3,q=>at(10+(limit-10)*(i+.2+.56*q)/pieces),dash,old?1.6:2.6);
          if(onScale(r)){
            const [x,y]=at(r);
            P([[x,y-7],[x+6,y],[x,y+7],[x-6,y]],dash,2,bg,true);
          }
        }
        // Some allowed velocity vectors carry the ball beyond this ruler.
        if(!onScale(r))A(...at(23.4),...at(24),impact?dash:color,2.8);
        if(impact){
          const [x,y]=at(10);
          C(x,y,old?8:9,bg,old?dim:red,2);
          for(const s of [-1,1])L(x-5,y-5*s,x+5,y+5*s,red,old?2:3);
          for(const s of [-1,1])L(x+s*13,y,x+s*22,y,red,2.5);
        }else if(onScale(r)){
          C(...at(r),6,bg,mint,2.4);C(...at(r),2.5,mint);
        }
      }
      if(retry&&f){
        const [a,b]=u.prior[0];
        trace(a,b,a*b/5,10,true,true);
      }
      if(shown){
        trace(vx,vy,range,end,hit,false);
        const contact=hit?red:pass?mint:ink;
        W(69,17,range<10?"壁の手前":(hit?"衝突 y=":"通過 y=")+wallHeight+" m",contact,17);
        if(hit||retry){
          const trial=retry&&(!f||!hit),color=hit?blue:dim;
          const distance=trial?u.prior[0][0]*u.prior[0][1]/5:range;
          L(281,17,292,17,color,2.6);L(299,17,310,17,color,2.6);
          W(389,17,(trial?"試投時 R₀ ":"壁なし R₀ ")+n(distance)+" m",color,17);
        }
        const progress=min(1,1.6*u.t);
        if(f&&(progress<1||(!hit&&onScale(range))))C(...pt(end*progress),5,ink,bg,1);
      }

      // Keep the dimension attached to the opening, offsetting its number
      // only when an observed trajectory would run through the lettering.
      const freeHeight=x=>[118,151,85,58].find(y=>plotted.every(([at,r])=>{
        const left=(x-54-39)/17,right=min((x+54-39)/17,r,24);
        if(right<left)return true;
        const top=at(trim(r/2,left,right))[1],bottom=max(at(left)[1],at(right)[1]);
        return y+20<top||y-20>bottom;
      }));
      const nearWall=freeHeight(337),heightX=nearWall?337:408,heightY=nearWall||freeHeight(408)||118;
      L(266,118,heightX-55,heightY,gold,1.6);
      W(heightX,heightY,"4.5–5.5 m",gold,19);
      if(retry){
        const H=vy*vy/20;
        const former=(x,y)=>{
          const Y=snap((203-y)/3.4,10,50)/5,D=snap((x-39)/4.25,24,48)/2,V=sqrt(20*Y);
          return [5*D/V,V,1];
        };
        if(rig==null&&f){
          u.drag("apex","軌道の頂点を移動",39+8.5*range,203-17*H,former);
        }else{
          // The pneumatic lever scales the measured velocity vector.
          // The apex linkage changes angle at fixed vx*vy, so it cannot
          // repair an incorrect range by moving towards the target.
          const tip=[39+10*vx,203-10*vy];
          A(39,203,...tip,blue,2.4);
          u.drag("aim","方向を保って速さを調整",...tip,(x,y)=>{
            const ratio=((x-39)*vx+(203-y)*vy)/(10*mag*mag);
            const lo=max(5/vx,8/vy,sqrt(12/range)),hi=min(14/vx,14/vy,sqrt(24/range));
            const scale=trim(max(0,ratio),lo,hi);
            return [vx*scale,vy*scale,0,1];
          },n(mag)+" m/s");
          if(rig==null)u.legacy("apex","軌道の頂点を移動",former);
          else{
            const X=39+8.5*range,Y=203-17*H;
            L(X,35,X,155,violet,1.3,true);C(X,Y,6,violet,ink);
            u.drag("apex","飛距離を保って頂点を調整",X,Y,(_,y)=>{
              const speed=trim(sqrt(max(0,(203-y)*20/17)),max(8,5*range/14),min(14,range));
              return [5*range/speed,speed,0,1];
            },n(H)+" m");
          }
          u.btn("shoot","投げる",f?null:()=>[vx,vy,1,1]);
          return [!!f&&pass&&abs(range-20)<=.500001,
            "vₓ = "+n(vx)+" · vᵧ = "+n(vy)+" m/s · R₀ = "+n(range,3)+" m · H = "+n(H)+" m · y₁₀ = "+wallHeight+" m",
            range<19.499999?"飛距離が足りません。矢印を伸ばします。限界なら先に頂点で角度を調整します。":
            abs(range-20)>.500001?"初速度の矢印を手前に引くと弧全体が縮みます。頂点は壁がないときの飛距離の中点です。":
            !pass?"飛距離は合っています。頂点を上下させると水平速度と飛行時間はどう補い合いますか。":
            "弧は予想経路です。投げた後に前回の軌道と比べます。"];
        }
        return [!!f&&pass&&abs(range-20)<=.500001,
          "H = "+n(H)+" m · y₁₀ = "+wallHeight+" m · R₀ = "+n(range)+" m",
          pass?"着地点と頂点の横位置を比べ、頂点を左右に動かそう。":
          "頂点は障害物がない場合の射程の中点。左右を合わせて、壁での高さを調べよう。"];
      }
      L(39,203,39+vx*10,203,dim,1.4);
      L(39+vx*10,203-vy*10,39+vx*10,203,dim,1.4);
      P([[31+vx*10,203],[31+vx*10,195],[39+vx*10,195]],dim,1);
      A(39,203,39+vx*10,203-vy*10,blue);
      u.drag("aim","初速度ベクトルを調整",39+vx*10,203-vy*10,(x,y)=>[snap((x-39)/10,5,14),snap((203-y)/10,4,14),0],"("+vx+", "+vy+") m/s");
      u.btn("shoot","投げる",()=>[vx,vy,1]);
      return [!!f&&pass&&abs(range-20)<=.5,"vₓ = "+vx+" · vᵧ = "+vy+" m/s"+(f?" · x = "+n(min(range,pass?range:10))+" m · R₀ = "+n(range)+" m"+(range>=10?" · y₁₀ = "+wallHeight+" m":""):""),!f?"矢印を動かして試そう。":!pass?"窓に届く時刻と高さを調整しよう。":"窓は通れた。飛距離を調整しよう。"];
    });

  lab("relative-motion","中州を回り込む",
    "青い対水航路を描きます。桟橋から川の中央の破線まで引き、向きを変えて対岸へ進みます。2 回に分けても構いません。横断方向は 4 m/s、水平方向は −6～0 m/s で、流れは前回と同じです。実際の航路は砂州の中心から常に 7 m 以上離し、真向かいの岸に着けます。",
    "到着点は 2 区間の対水変位と流れの合成で決まります。流れに乗る区間と逆らう区間はどちらが先でも渡れます。中間点だけでなく各区間で砂州に最も近づく位置も確認します。",
    [0,0,0,-10],[["pilot",240,120,120,40]],([leg,p,q,z,draw],u)=>{
      R(18,36,444,168,"#17405b");
      for(const y of [36,204]){
        L(20,y,460,y,dim,3);
        for(let j=0;j<6;j++)R(206+j*12,y-4,11,8,"#7c6751",gold,1);
      }
      for(let j=0;j<11;j++){
        const a=29+(17*u.t+j*113)%404,b=56+(j*37)%131;
        L(a,b,a+15,b,"#2d6381",2);L(a+11,b+5,a+19,b+5,"#2d6381",1.5);
      }
      for(let k=0;k<6;k++){let x=25+(k*61+50*u.t)%372;A(x,k%2?83:165,x+29,k%2?83:165,dim,2)}
      P([[218,110],[233,104],[253,108],[261,119],[253,135],[230,137],[219,128]],gold,2,"#b17852",true);
      C(236,114,5,mint);C(246,120,7,"#427764");C(239,126,5,"#67b084");C(240,40,10,"none",mint,3);W(56,117,"40 m",ink,14);
      const a=[240,200],b=[240+4*p,120],c=[240+4*q,40],v=[a,b,c][leg];
      if(u.prior.length){
        const [steps,m,f]=u.prior.at(-1);
        const old=[a,[240+4*m,120],[240+4*f,40]];
        for(let i=1;i<=steps;i++)L(...old[i-1],...old[i],gold,1.7,true);
      }
      // Draw the part of the last leg made through the water, then add
      // the 15 m carried by the current. All arrows share the same scale.
      if(u.final&&draw){
        const drift=u.prior[1][1],water=240+4*(p-drift),d=channel(p,q);
        L(28,120,445,120,dim,1.5,true);C(240,120,28,"none",gold,1.5);
        W(396,64,"+"+drift+" m / 5 s",gold,15);
        W(395,217,"4 m/s ↑",blue,15);
        if(leg){
          const elbow=[water,120],finish=[240+4*(q-2*drift),40];
          P([a,elbow,finish].slice(0,leg+1),blue,3);
          A(...elbow,...b,gold,1.6);
          if(leg===2)A(...finish,...c,gold,1.6);
          P([a,b,c].slice(0,leg+1),leg===2&&d<7?red:mint,3);
        }
        C(...v,6,mint);u.tap("again","船着き場へ戻る",57,207,()=>[0,0,0,z,1]);
        if(leg<2)u.trace("pilot","対水航路を描く",leg?water:240,leg?120:200,pts=>{
          let segment=leg,first=p,last=q;
          for(let i=1;i<pts.length&&segment<2;i++){
            const [x0,y0]=pts[i-1],[x1,y1]=pts[i];
            while(segment<2){
              const y=120-80*segment;
              if(y0<y||y1>y+3||y1>=y0)break;
              const x=x0+(x1-x0)*min(1,(y0-y)/(y0-y1));
              const dx=snap((x-(segment?240+4*(first-drift):240))/5,-24,0)*1.25;
              if(segment)last=first+dx+drift;else first=drift+dx;
              segment++;
            }
          }
          return [segment,first,last,z,1];
        });
        const hit=leg===2&&d<7;
        return [leg===2&&q===0&&!hit,"Δx₁ = "+(leg?p:"—")+" m · Δx = "+(leg===2?q:"—")+" m · "+
          "最短"+" "+(leg===2?n(d):"—")+" m",hit?"航路が金色の円内に入っています。折れ点が安全そうでも、区間全体が安全でしょうか。":
          leg===2?"青い線の水平変位で 2 区間の流れを打ち消します。桟橋に戻ると描き直せます。":
          "金色の破線は前回の実際の航路です。5 秒ごとに流れが青い線の終点を右にどれだけ動かしますか。"];
      }
      if(leg){
        const start=leg===1?a:b,X=v[0]-60;
        A(...start,X,v[1],blue,2);
        A(X,v[1],...v,gold,2);
        P([a,b,c].slice(0,leg+1),mint,3);
      }
      const [X,Y]=v;
      const angle=leg?Math.atan2(4*(leg===1?p:q-p)-60,80):0;
      const hull=(dx,dy)=>[X+dx*cos(angle)-dy*sin(angle),Y+dx*sin(angle)+dy*cos(angle)];
      P([hull(0,-14),hull(-8,-1),hull(-7,9),hull(7,9),hull(8,-1)],ink,2,blue,true);
      C(X,Y,4,steel);L(...hull(-7,6),...hull(7,6),red,2);W(394,220,"3 m/s →",blue);
      if(!leg||leg===1&&p!==0)[-6,-3,0].forEach((vx,i)=>{
        const d=(vx+3)*5,x=v[0]+4*d,y=v[1]-80;
        L(...v,x,y,dim,1,true);W(x,y-25,vx+"",ink,14);
        const key=["left","hold","right"][i],label="水平成分"+vx+" m/s";
        if(leg&&u.phase===1&&i===1){
          u.legacy(key,label,()=>[2,p,p+d,z],"tap");u.tap("coast",label,x,y,()=>[2,p,p+d,z,1]);
        }else u.tap(key,label,x,y,()=>leg?[2,p,p+d,z]:[1,d,0,z]);
      });
      u.tap("again","船着き場へ戻る",57,207,()=>[0,0,0,z]);
      L(130,224,310,224,dim);for(let i=0;i<=12;i++)L(130+15*i,220,130+15*i,228,dim);
      if(!leg)u.drag("drift","横ずれを予測",220+3*z,224,x=>[0,0,0,snap((x-220)/15,-6,6)*5]);
      else C(220+3*z,224,6,gold);
      W(58,61,"Δx* = "+z+" m",gold,15);
      return [leg===2&&q===0&&z===q,(u.final?"以前の課題では下の目盛りで予測し、2 区間の進路を選びます。"+" · ":"")+"Δx* = "+z+" m · t = "+leg*5+" s · Δx = "+(leg===2?q:p)+" m",leg===1&&!p?"青は水に対する変位、金は水に流された距離です。合成するとちょうど中州にぶつかります。次の区間はどこから出発するでしょうか。":"予測を変えるには桟橋に戻ろう。水に対する水平速度には流速を加える。"];
    });

  // A cut copies paper, not time. Only an actual perforation can date
  // the common end of two samples. Both ways of registering the edges
  // on the light table must preserve the same measured overhang.
  const tapeBeats=new Map([[0,0],[1,1],[9,3],[25,5]]);
  function tapeCuts(s){
    const [,on,,guess,,cut,shift,,blade]=s,A=cut?cut-1:0,B=cut?25-cut:0;
    const beat=tapeBeats.get(cut),beats=beat?beat-tapeBeats.get(1):0;
    const valid=beats>0&&beats===tapeBeats.get(25)-beat;
    const joined=valid&&!!on&&abs(shift)===(B-A)/2;
    const tapeX=p=>48+14*p,stripX=d=>232+14*d;
    return {A,B,cut,blade,on,valid,joined,shift,guess,duration:valid?beats/10:null,tapeX,stripX,
      handle:[stripX(shift),on?166:210],gap:joined?B-A:null,
      start:shift>0,reach:Math.floor((208-7*B)/14)};
  }
  function tapeDial(d){
    const a=rad(130+100*d);
    return [68+48*cos(a),172+48*sin(a)];
  }
  kit.studio.tapeCuts=tapeCuts;
  kit.studio.tapeDial=tapeDial;
  function cutSamples(s,u){
    const {A:a,B:b,duration,cut,blade,on,valid,joined,shift,guess,tapeX:X,stripX:F,handle,gap,start,reach}=tapeCuts(s);
    if(!cut&&blade===13){
      // The first old operation identifies the physical device being
      // restored. An active cutter cannot be mixed with the folding jig.
      for(const right of [false,true]){
        const suffix=right?"B":"A",name=right?"右の欠損部を二つ折り":"左の欠損部を二つ折り";
        u.legacy(right?"rhs":"lhs",name,()=>right?[0,1,0]:[1,0,0],"tap");
        const fold=x=>{
          const p=snap((x-46)/10,right?11:2,right?23:8);
          return right?[0,+(p===17),0,26,29,3,p]:[+(p===5),0,0,26,29,p,21];
        };
        u.legacy("fold"+suffix,name,fold);
        u.legacy("crease"+suffix,name,x=>abs(x-(right?256:76))<5?[0,0,0]:[...fold(x),1]);
      }
    }
    const dots=[...tapeBeats.keys()];
    L(47,23,401,23,steel,8);L(47,21,401,21,dim,1);
    for(const x of [35,414])R(x-11,12,22,24,steel,dim,4);
    R(20,51,412,36,ink,steel,3);
    for(let p=0;p<=25;p++){
      const x=X(p);
      L(x,52,x,p%5?57:62,steel,1.4);
      if(p<25)R(x+4,79,6,4,steel);
    }
    for(const p of dots){
      C(X(p),69,4.5,bg);
      W(X(p),100,p,ink,16);
    }
    W(448,100,"cm",dim,16);
    const head=X(blade);
    L(head,28,head,88,cut===blade&&!valid?red:gold,1.7,true);
    C(head,23,15,bg,gold,2);C(head,23,10,steel,ink);C(head,23,4,gold);
    P([[head-6,39],[head,48],[head+6,39]],gold,1.5,gold,true);
    if(cut){
      L(X(cut),52,X(cut),86,valid?bg:red,2);
      if(valid)C(X(cut),69,7,"none",bg,2);
    }
    u.drag("snip","テープカッター",head,23,(x,y)=>{
      const p=snap((x-48)/14,1,25);
      if(x<X(1)-7||x>X(25)+7||y>110)return s;
      if(y<49)return p===blade?s:[...s.slice(0,8),p];
      if(p===cut||p===1||p===25)return s;
      return [+tapeBeats.has(p),0,0,26,29,p,0,2,p];
    },blade+" cm");
    R(14,114,452,72,"#152e42",steel,7);
    for(let j=-15;j<=15;j++)L(F(j),147,F(j),j%5?151:156,j%5?steel:dim,1.3);
    if(!cut){
      // The uncut tracing begins at the first beat, not at the origin.
      R(F(-12),122,336,19,blue,bg,2);
      for(const p of [1,9,25])C(F(p-13),131,4,bg);
      L(F(-12),171,F(12),171,dim,1.6,true);
      W(232,212,"1 → 25 cm   ·   4 × 0.10 s",ink,18);
      return [false,"x / cm · 0, 1, 9, 25 · Δt = 0.10 s",""];
    }
    const upper=F(-a/2),lower=F(shift-b/2);
    for(const [origin,first,len,y,col]of [[upper,1,a,132,blue],[lower,cut,b,handle[1],mint]]){
      R(origin-4,y-10,14*len+8,20,col,bg,3);
      for(const p of dots)if(p>=first&&p<=first+len)C(origin+14*(p-first),y,3.8,bg);
      for(let j=1;j<len;j++)L(origin+14*j,y-10,origin+14*j,y-6,steel,1.4);
    }
    if(!valid)for(const [x,y]of [[upper+14*a,132],[lower,handle[1]]])L(x,y-10,x,y+10,red,3.5);
    W(28,132,"A",blue,16);W(28,166,"B",mint,16);
    for(const x of [upper,upper+14*a])L(x,117,x,181,ink,1.3,true);
    if(valid&&on){
      if(joined){
        const x=start?upper:upper+14*a,d=start?1:-1;
        L(x,121,x,177,gold,2);
        for(const y of [132,166])C(x,y,5.5,bg,gold,2);
        L(x+d*14*a,153,x+d*14*b,153,gold,3);
        for(const p of [(1+cut)/2,(cut+25)/2])C(X(p),69,5,"none",steel,2);
      }else for(const x of [lower,lower+14*b])C(x,166,5.5,bg,red,2);
    }
    R(handle[0]-10,handle[1]-11,20,22,steel,mint,3);
    for(let i=-1;i<=1;i++)L(handle[0]-5,handle[1]+4*i,handle[0]+5,handle[1]+4*i,ink,1.3);
    u.drag("overlay","右側のテープ B",...handle,(x,y)=>{
      if(y<116||y>237)return s;
      const q=snap((x-232)/14,-reach,reach),at=+(y<=188);
      return [s[0],at,0,guess,29,cut,q,2,blade];
    },"B · "+(shift-(b-a)/2)+" / "+(shift+(b-a)/2)+" cm");
    if(joined){
      // The purple pointer rests off the forecast scale until placed.
      const pos=guess===26?0:guess;
      L(X(0),216,X(25),216,dim,2);
      for(let j=1;j<=25;j++)L(X(j),211,X(j),222,steel,1.4);
      L(X(pos),214,X(pos),190,violet,2);
      if(pos){
        L(X(pos),57,X(pos),87,violet,2);C(X(pos),69,5,"none",violet,1.5);
      }
      W(439,216,"x* "+(pos||"—"),violet,17);
      u.drag("guess","穴の予測ピン",X(pos),216,x=>{
        const mark=snap((x-48)/14,0,25)||26;
        return [...s.slice(0,3),mark,...s.slice(4)];
      },pos?"x* = "+pos+" cm":"x* = —");
    }
    const read="A = "+a+" cm · B = "+b+" cm";
    if(!valid)return [false,read+" · "+cut+" cm · "+"切り口に打点がないため、時間を直接読み取れません。",""];
    if(!on)return [false,read+" · "+"どちらも 0.20 s です。B を A の下に並べてください。",""];
    if(!joined)return [false,read+" · "+"A に対する B の始点と終点のずれ"+" "+(shift-(b-a)/2)+" / "+(shift+(b-a)/2)+" cm",""];
    return [false,(start?"始点が一致":"終点が一致")+" · B − A = "+gap+" cm · "+"平均の速度"+" A "+a/duration+" cm/s · B "+b/duration+" cm/s",""];
  }

  lab("ticker-tape","記録テープの復元",
    "最初の穴の間隔は 1 cm で、その後は Δd ずつ広がります。送り車を回し、B と A の長さの差を実測値に合わせて、元の穴すべてと重ねます。次の打点に光ゲートを置いてください。",
    "同じ時間なら、長い方が平均の速さは大きくなります。等加速度運動では、各区間の平均速度はその区間の中間時刻の速度に等しくなります。加速中は前半の移動距離が短く、抜けた打点は距離の中点より手前にあります。",
    [0,0,0,26,29,0,0,2,13],[["feed",110,148],["advance",406,20]],(state,u)=>{
      const [left,right,acc,v1=26,next=29,c1=left?5:3,c2=right?17:21,scale=0]=state;
      const edition=u.final?u.prior[0]?.[7]:scale;
      if(!u.final&&edition===2)return cutSamples(state,u);
      if(edition===1)u.archiveRecent?.();
      else if(!edition)u.archive?.();
      if(u.final&&!u.prior[0]?.[7])u.archive?.("0.10 秒ごとに穴が開きます。型板を左右に動かすと加速度 a、上下で 0.10 秒の速度 v₁ が変わります。1、9、25 cm の元の穴に合わせよう。金の輪は折り目で、紫の線は前の予想を残します。次の打点に光ゲートを置こう。");
      const x=p=>46+10*p;
      R(20,44,440,69,ink);
      if(edition===2)R(22,42,436,18,bg,"none",2);
      for(let i=0;i<24;i++){
        const u=29+18*i;
        R(u,104,5,5,steel,"none",1);
      }
      for(const x of [20,454])for(let i=0;i<8;i++)L(x,48+8*i,x+6,51+8*i,dim,2);
      for(let i=0;i<=40;i++)if(edition!==2&&(!u.final||i%5))L(x(i),45,x(i),i%5?51:60,dim,1);
      for(const p of [0,1,9,25])C(x(p),84,4,bg);
      for(let p=0;p<=40;p+=5)W(x(p),u.final?52:26,p+"",edition===2?ink:u.final?bg:dim,15);
      const guess=u.final?u.prior[0]?.[3]:v1;
      if(!u.final){
        // A paper gauge compares the two halves on the same origin.
        // A crease tells the midpoint in space, not in elapsed time.
        [[1,9,c1,left],[9,25,c2,right]].forEach(([l,r,p,fold],i)=>{
          const q=x(p),a=x(l),b=x(r),u1=q-a,u2=b-q;
          L(q,59,q,151,fold?gold:violet,2,true);
          R(a,114,u1,9,mint,bg);R(a,125,u2,9,blue,bg);
          L(a,142,b,142,dim,1.6);
          for(let j=l;j<=r;j++)L(x(j),139,x(j),145,dim,1.4);
          if(fold)C(q,84,5,gold,bg);
          W((a+b)/2,180,fold?(r-l)*5+" cm/s":(p-l)+" · "+(r-p)+" cm",fold?mint:ink,15);
          const label=i?"右の欠損部を二つ折り":"左の欠損部を二つ折り";
          u.legacy(i?"rhs":"lhs",label,()=>i?[left,1-right,0]:[1-left,right,0],"tap");
          const crease=X=>{
            const z=snap((X-46)/10,i?11:2,i?23:8);
            return i?[left,+(z===17),0,v1,29,c1,z]:[+(z===5),right,0,v1,29,z,c2];
          };
          u.legacy(i?"foldB":"foldA",label,crease);
          u.drag(i?"creaseB":"creaseA",label,q,149,X=>abs(X-q)<5?state:[...crease(X),1]);
        });
        W(382,139,"Δt = 0.20 s",ink,16);
        if(left||right){
          // An erasable forecast on the original strip. The 0.1 s
          // midpoint is not generally the midpoint of the two holes.
          L(x(1),216,x(25),216,dim,2);
          for(let j=1;j<=25;j++)L(x(j),211,x(j),221,steel,1.3);
          const pos=guess===26?(left?5:17):guess;
          L(x(pos),95,x(pos),165,violet,1.7,true);
          W(380,214,"x* = "+pos+" cm",violet,16);
          u.drag("guess","穴の予測ピン",x(pos),216,X=>abs(X-x(pos))<5?state:[left,right,0,snap((X-46)/10,1,25),29,c1,c2,...(scale?[1]:[])]);
        }
        return [false,"x / cm · 0, 1, 9, 25 · "+(left?"40":"—")+" / "+(right?"80":"—")+" cm/s",
          "穴が抜けた区間は、それぞれ打点 2 回分の時間です。区間の変位をその時間で割ると平均速度になります。"];
      }
      // A mark is punched every 0.10 s. In centimetres, the increment
      // of successive gaps is 100 × a × (0.10 s)², numerically equal to a.
      const p=[0];
      for(const [fold,pos] of [[left,5],[right,17]])if(fold){
        C(x(pos),84,5,"none",gold,2);L(x(pos),74,x(pos),94,gold,1.5,true);
      }
      for(let i=0;i<5;i++){
        const a=p[i],b=n(a+v1/10+(i-.5)*acc);
        p.push(b);R(x(a),60,x(b)-x(a),12,i%2?blue:mint,bg);
        C(x(b),68,4.5,bg);L(x(b),73,x(b),100,red,1,true);
        if(!(i%2))C(x(b),99,4,p[i+1]===(i+1)**2?mint:red,bg);
      }
      if(guess!=null&&guess!==26){
        L(x(guess),73,x(guess),111,violet,2);
        C(x(guess),96,6,"none",violet,1.5);
      }
      const aligned=p[1]===1&&p[3]===9&&p[5]===25,future=n(p[5]+v1/10+4.5*acc);
      const matched=aligned&&near(next,future);
      W(132,20,"x₆ = "+next+" cm",matched?mint:gold,16);
      L(x(26),20,x(40),20,dim,4);
      for(let i=26;i<=40;i++)L(x(i),14,x(i),26,dim,1);
      R(x(next)-9,30,18,11,steel,matched?mint:gold,2);
      L(x(next),42,x(next),83,matched?mint:gold,2,true);
      if(matched)C(x(next),84,5,mint,bg);
      const gate=value=>u.drag("advance","次の打点の光ゲート",x(next),20,X=>[left,right,acc,v1,snap((X-46)/10,26,40)],value);
      if(edition!==2)gate();
      if(edition===2){
        const {gap,start}=tapeCuts(u.prior[0]),X=t=>start?149+13.5*t:440-13.5*t;
        // Use the very same end that was registered on the light table.
        // The two reconstructed strips contain gaps 2+3 and 4+5. Their
        // length difference is four times the increase per beat.
        const al=n(p[3]-p[1]),bl=n(p[5]-p[3]),extra=n(bl-al);
        const compare="B − A = "+extra+" cm"+(extra===gap?"":(extra<gap?" < ":" > ")+gap+" cm");
        R(136,115,317,112,bg,steel);
        for(let j=0;j<=21;j++)L(X(j),119,X(j),j%5?123:129,dim,1.4);
        for(const [i,y,col]of [[1,140,blue],[3,169,mint]]){
          const d=n(p[i+2]-p[i]),x=start?X(0):X(d);
          R(x,y-9,13.5*d,18,col);
          for(const v of [0,d])C(x+13.5*v,y,3,bg);
          C(x+13.5*(p[i+1]-p[i]),y,3.5,bg,ink);
          W(465,y,i===1?"A":"B",col,16);
        }
        L(X(al),126,X(al),198,ink,1.4,true);
        L(X(bl),163,X(bl),198,extra===gap?mint:red,2);
        L(X(al),191,X(al+gap),191,gold,4);
        for(const x of [X(al),X(al+gap)])C(x,191,4,gold);
        W(293,212,compare,ink,17);
        C(68,172,52,bg,steel,4);
        for(let i=0;i<=28;i++){
          const [x,y]=tapeDial(i/10),f=i%5?.92:.82;
          L(x,y,68+(x-68)*f,172+(y-172)*f,dim,i%5?1.5:2.4);
        }
        const tip=tapeDial(acc);
        L(68,172,...tip,gold,4);
        C(68,172,12,steel,ink,2);C(68,172,5,gold);
        W(68,226,acc+" cm",gold,16);
        u.drag("feed","送り車",...tip,(x,y)=>{
          const r=hypot(x-68,y-172);
          if(r<12||r>83)return state;
          const angle=(Math.atan2(y-172,x-68)*180/pi+230)%360;
          const d=angle>320?0:snap(angle/10,0,28)/10;
          return [left,right,d,10+5*d,next];
        },"Δd = "+acc+" cm");
        gate("x₆ = "+next+" cm");
        const target=aligned&&extra===gap;
        return [target&&matched,"Δd = "+acc+" cm · a = "+acc+" m/s² · x / cm · "+p.join(", ")+" · x₆ = "+next+" cm · "+compare,
          target?"最後の 3 区間の間隔を比べると、毎回何 cm ずつ伸びていますか？ 次の穴の位置を原点から測って光ゲートを置いてください。":"どちらの区間も 0.20 s で、両区間の中間時刻の差も 0.20 s です。2、3 個目の間隔と 4、5 個目の間隔を比べると、長さの差は Δd の何倍ですか。"];
      }
      if(u.prior[0]?.[7]){
        // With the first 1 cm interval pinned, rotating one straightedge
        // varies the common difference between successive paper strips.
        // In cm per beat the horizontal scale reads 100 × a × (0.10)².
        const X=d=>64+24*d,Y=i=>124+22*i;
        R(53,114,325,110,bg,steel);
        for(let d=0;d<=13;d++)L(X(d),116,X(d),221,d%5?steel:dim,1,true);
        for(let i=0;i<5;i++){
          const d=n(p[i+1]-p[i]),y=Y(i);
          W(27,y,i+1,dim,15);
          R(X(0),y-6,24*d,12,i%2?blue:mint);
          W(426,y,d+" cm",ink,15);
        }
        const end=X(1+4*acc);
        L(X(1),Y(0),end,Y(4),gold,3);
        C(X(1),Y(0),5,bg,gold);C(end,Y(4),7,gold,bg);
        u.drag("spacing","最後のテープと定規の端",end,Y(4),X=>{
          const d=snap((X-88)/9.6,0,28)/10;
          return [left,right,d,10+5*d,next];
        });
        return [matched,"Δd = "+acc+" cm · a = "+acc+" m/s² · x / cm · "+p.join(", ")+" · x₆ = "+next+" cm",
          aligned?"最後の 3 区間の間隔を比べると、毎回何 cm ずつ伸びていますか？ 次の穴の位置を原点から測って光ゲートを置いてください。":"折り目は距離を二等分します。二区間の平均速度の差はどれだけですか。中央の時刻は 2 拍ずれているので、速度差の半分から、1 拍ごとに距離がどれだけ増えるかを考えます。"];
      }
      R(106,130,270,90,steel,dim);
      for(let i=0;i<=28;i++)L(106+270*i/28,i%4?214:130,106+270*i/28,220,dim,1,true);
      for(let i=0;i<=10;i++)L(106,130+9*i,i%2?114:376,130+9*i,dim,1,true);
      const x0=106+270*acc/2.8,y0=220-4.5*(v1-14);
      L(106,y0,x0,y0,gold,2);L(x0,220,x0,y0,mint,2);
      W(50,155,"v₁ ↑",gold);W(50,187,v1+" cm/s",gold,15);
      W(429,155,"a →",mint);W(429,187,acc+" m/s²",mint,15);
      u.drag("pitch","速度と加速度の調整板",x0,y0,(x,y)=>[left,right,snap((x-106)*28/270,0,28)/10,14+2*snap((220-y)/9,0,10),next]);
      return [matched,"v₁ = "+v1+" cm/s · a = "+acc+" m/s² · x / cm · "+p.join(", ")+" · x₆ = "+next+" cm",
        aligned?"最後の 3 区間の間隔を比べると、毎回何 cm ずつ伸びていますか？ 次の穴の位置を原点から測って光ゲートを置いてください。":
        "2 区間の平均速度はそれぞれ 0.20 s と 0.40 s での瞬間速度です。cm を m に直してこの間の加速度を求め、打点 1 回分だけさかのぼって v₁ を出します。"];
    });

  lab("measurement-error","二つのつまみで校正",
    "右は100 mmに戻ります。つまみは前回からの変化量です。連動棒は前の短いブロックの読みを保ちます。閉じた状態と100 mmの両方を校正し、実測します。",
    "ゼロ点で一定のずれを補い、もう一つの標準片で倍率を確かめる。設定変更後は両端を再測定する。",
    [2,98,0,100],[["balance",240,161],["empty"],["gauge"]],([o,k,m,length],u)=>{
      // The knobs show *changes* relative to the reference trial. Their
      // absolute error and gain must be inferred from the two contacts.
      const [oldO,oldK,mask,cal=100]=u.prior[0]||[2,98];
      const live=length!=null,ref=length??100;
      if(!live)u.archive?.(u.final?"二つの目盛りは前回の設定をゼロとします。つまみを調節するか、中央の連結レバーで長い方の指示値を保ったまま調整しよう。両端を再測定し、閉じたときと 100 mm のブロックの両方で正しく読めるようにします。":"ゼロ点と倍率を調節できる。長い標準器だけが正しく読める設定を探そう。両端とも実測すること。",null,u.final?null:"まず両端を調べよう。二つのずれが相殺する場合がある。");
      const O=live&&u.final?oldO:0,K=live&&u.final?oldK:100;
      const read0=()=>[o,k,m|1],read1=()=>[o,k,m|2];
      const zero=x=>[snap((x-132)/15,-5,5),k,0];
      const gain=x=>[o,100+snap((x-348)/15,-5,5),0];
      if(live&&!u.final){
        u.legacy("short","0 mmを検査",read0,"tap");u.legacy("long","100 mmを検査",read1,"tap");
        u.legacy("zero","ゼロ点",zero);u.legacy("gain","倍率",gain);
        Lmark();
      }
      function Lmark(){
        L(462,24,462,105,dim,3);
        for(let j=0;j<=3;j++)L(450,24+j*27,464,24+j*27,dim,2);
        const y=132-ref*1.08;
        R(451,y-6,21,12,gold,bg);
        u.drag("blocks","ブロック台",462,y,(_,q)=>{
          const s=25*snap((132-q)/27,1,4);
          return s===ref?[o,k,m,ref]:[o,k,0,s];
        },ref+" mm");
      }
      const shifts=live?[o-O,k-K]:[o-oldO,k-oldK];
      const signed=v=>(v>0?"+":"")+v;
      if(u.final&&live){
        // The fulcrum ratio is set by the retained length. Solutions
        // on the screw detents keep 100 Δz + calibration Δk = 0.
        const dz=cal===75?3:1,dk=100*dz/cal;
        const ok=i=>abs(o-O+dz*i)<=5&&abs(k-K-dk*i)<=5;
        const steps=Array.from({length:11},(_,j)=>j-5).filter(ok);
        const level=i=>153-8*(o-O+dz*i);
        for(const i of steps)R(232,level(i)-1,16,2,dim);
        const y=level(0);
        L(240,level(steps[0]),240,level(steps.at(-1)),dim,2);
        L(132+15*(o-O),153,240,y,blue,1.6,true);
        L(348+15*(k-K),153,240,y,blue,1.6,true);
        C(240,y,9,steel,mint);W(240,212,cal+" mm",blue,14);
        if(steps.length>1)u.drag("balance","逆動レバー",240,y,(_,q)=>{
          const i=snap((y-q)/(8*dz),steps[0],steps.at(-1));
          return i?[o+dz*i,k-dk*i,0,ref]:[o,k,m,ref];
        },n(o+cal*k/100)+" mm");
      }else if(u.final){
        // Opposed screws keep y(100) = offset + gain unchanged.
        const lo=max(-5,o+k-105),hi=min(5,o+k-95),y=153-8*o;
        L(240,153-hi*8,240,153-lo*8,dim,3);
        for(let j=lo;j<=hi;j++)L(235,153-j*8,245,153-j*8,dim,1);
        L(132+15*o,153,240,y,blue,1.6,true);
        L(348+15*(k-100),153,240,y,blue,1.6,true);
        C(240,y,9,steel,mint);
        if(lo<hi)u.drag("link","長い方の指示値を固定",240,y,(_,q)=>{
          const offset=snap((153-q)/8,lo,hi);
          return [offset,k+o-offset,0];
        });
      }
      for(let i=0;i<2;i++){
        const x=132+216*i,v=o+i*k*ref/100;
        const read=m&1<<i,center=x-52;
        R(x-91,18,182,93,steel,dim);
        R(x-19,65,66,30,bg,dim);W(x+14,42,i*ref+" mm");W(x+14,80,read?v+" mm":"—",read&&v===ref*i?mint:gold,15);
        C(center,54,29,bg,dim);
        for(let j=-5;j<=5;j++){
          const a=.38*j;
          L(center+19*sin(a),54-19*cos(a),center+25*sin(a),54-25*cos(a),j?dim:gold,j?1:2);
        }
        if(u.final){
          const a=(live?.095:.19)*(oldO+i*(oldK-100));
          L(center+7*sin(a),54-7*cos(a),center+23*sin(a),54-23*cos(a),dim,1.5,true);
        }
        if(read){
          const a=(live&&u.final?.095:.19)*(v-i*ref);
          L(center,54,center+22*sin(a),54-22*cos(a),mint,2.5);
        }
        C(center,54,3,ink);L(center,83,center,94-i*7,dim,3);
        if(i)R(center-9,96-ref*.09,18,ref*.09,blue,bg,1);
        L(center-17,96,center+17,96,ink,3);
        for(let j=0;j<=10;j++)L(x-75+15*j,141,x-75+15*j,j%5?146:150,dim,1.5);
        if(live){
          const diff=i?k-K:o-O;
          u.tap(i?"gauge":"empty",i?"ブロックに接触":"測定面を閉じる",x+62,62,()=>[o,k,m|1<<i,ref]);
          marks(x-75,x+75,153,2,j=>signed(-5+5*j));
          W(x,210,(i?"Δk ":"Δz ")+signed(diff)+(i?" %":" mm"),i?gold:mint);
          u.drag(i?"span":"tare",i?"倍率":"ゼロ点",x+15*diff,153,p=>{
            const value=snap((p-x)/15,-5,5);
            return value===diff?[o,k,m,ref]:i?[o,K+value,0,ref]:[O+value,k,0,ref];
          },signed(diff)+(i?"%":" mm"));
          continue;
        }
        u.tap(i?"long":"short","検査"+" "+i*100+" mm",x+62,62,()=>[o,k,m|1<<i]);
        marks(x-75,x+75,153,2,j=>signed((i?95-oldK:-5-oldO)+5*j));
        W(x,210,(i?"Δk ":"Δz ")+signed(shifts[i])+(i?" %":" mm"),i?gold:mint);
        u.drag(i?"gain":"zero",i?"倍率":"ゼロ点",x+15*(i?k-100:o),153,a=>i?[o,100+snap((a-x)/15,-5,5),0]:[snap((a-x)/15,-5,5),k,0]);
      }
      return [m===3&&o===0&&k===100,(live?"L = "+ref+" mm · ":"")+"Δz = "+signed(shifts[0])+" mm · Δk = "+signed(shifts[1])+"%"+(m?" · "+(m&1?o:"—")+" / "+(m&2?o+k*ref/100:"—")+" mm":""),m===3?"短い方のずれから、長い方の余分な誤差を考えよう。":"つまみを動かしたら両方とも再確認しよう。"];
    });

  lab("terminal-velocity","パラシュートの通過区間",
    "高さ 6 m より下には前回と同じ横風が吹きます。傘と開く高さを決め、上のレールで投下点を動かします。4 秒で着地し、終端の降下速度が 2 m/s 以下、水平の着地点が原点から 0.25 m 以内になるようにします。",
    "風が吹くのは下の 6 m だけです。その中で傘を開くと開く前後の両方で流されます。前回のずれと風を受けた時間から風速が分かります。",
    [12,1,0],[["canopy2"],["cord",200,158],["rail",91,20],["dispatch"]],([h,k,f,x],u)=>{
      const {rate:speed,total,old,drift,at,landing,low,r:launch}=chuteFlight(u,h,k,f,x),elapsed=f?u.t*total:0;
      const arm=f&&elapsed>=(16-h)/6,y=198-10*max(0,arm?h-(elapsed-(16-h)/6)*speed:16-6*elapsed);
      rail(216,26,211);
      const X=v=>133+12*v;
      if(!old){
        R(73,138,133,76,"#172c43",blue,2);
        for(let i=0;i<3;i++)A(77,150+i*22,101,150+i*22,blue,1.6);
        L(133,138,133,216,dim,1,true);L(129,214,137,214,mint,3);
      }
      if(u.final){
        L(73,20,133,20,steel,4);
        for(let i=-5;i<=0;i++)L(X(i),16,X(i),24,ink,1);
        R(X(launch)-9,16,18,8,steel,mint);
        u.drag("rail","レール上のフック",X(launch),20,p=>[h,k,0,snap((p-133)/3,-20,0)/4]);
      }
      if(f&&!old){
        path(32,u=>[X(at(16-16*u)),38+160*u],gold,1.8);
        C(X(landing),211,4,abs(landing)<=.25?mint:gold);
      }
      for(let i=0;i<=16;i+=4){L(74,198-10*i,186,198-10*i,steel,1,true);W(44,198-i*10,i+" m",dim,14)}
      L(72,198-10*h,187,198-10*h,gold,3);
      const cx=X(at((198-y)/10)),r=arm?10*k:12;
      for(let j=0;j<=16;j++)L(71,198-10*j,j%4?75:82,198-10*j,dim,1);
      L(71,38,71,198,dim,1);
      if(f){
        const canopy=q=>[cx-r*cos(pi*q),y-14-13*sin(pi*q)];
        P(Array.from({length:23},(_,j)=>canopy(j/22)),mint,2,"#155856",true);
        for(const d of [-1,1]){
          path(10,q=>[cx+.5*d*r*cos(pi*q/2),y-14-13*sin(pi*q/2)],ink,1);
          L(cx+d*r,y-14,cx,y,mint);
        }
      }else{
        R(cx-12,y-6,24,6,mint,ink);
        if(u.final)L(cx,20,cx,y-6,gold,1.7);
      }
      R(cx-15,y,30,17,steel,gold);
      for(const d of [-1,1])L(cx+7*d,y,cx+7*d,y+17,gold,2);
      if(!arm)A(cx+18,y-10,cx+18,y+14,dim,2);
      const prepare=(a,b)=>x==null?[a,b,0]:[a,b,0,x];
      if(u.final)u.drag("cord","傘を開く高度",200,198-10*h,(_,y)=>prepare(snap((198-y)/10,1,16),k));
      [1,2,3].forEach((m,i)=>{
        const x=251+i*83;
        R(x-36,22,72,126,m===k?steel:bg,m===k?mint:dim);
        const c=m===k?mint:dim;
        P(Array.from({length:21},(_,j)=>[x-10*m*cos(pi*j/20),59-19*sin(pi*j/20)]),c,2,m===k?"#155856":steel,true);
        for(const d of [-1,1])L(x+10*d*m,59,x,71,c,1);
        L(x,40,x,58,c,1);
        W(x,85,"b × "+m*m,ink,14);
        u.tap("canopy"+i,"抵抗係数 × "+m*m,x,120,()=>prepare(h,m));
      });
      let prior="";
      if(u.final){
        if(x==null)u.legacy("drop","降下させる",f?null:()=>[h,k,1],"btn");
        u.btn("dispatch","降下させる",f?null:()=>[h,k,1,launch]);
        const trial=chuteFlight({final:false},...u.prior[0]);
        prior="前回の風"+" "+trial.low+" s → "+trial.drift+" m · x₀ = "+launch+" m · ";
      }else u.btn("drop","降下させる",f?null:()=>[h,k,1]);
      if(f){W(278,177,n(total)+" s",gold);W(388,177,n(speed)+" m/s",mint);
        if(!old)W(331,207,n(low)+" s → "+n(drift)+" m",blue,16)}
      return [!!f&&near(total,4)&&speed<=2&&abs(landing)<=.25,
        prior+"h = "+h+" m · b × "+k*k+(f?" · t = "+n(total)+" s · v = "+n(speed)+" m/s · "+(u.final?"":"風を受けた時間"+" "+n(low)+" s · ")+"x = "+n(landing)+" m":""),
        !f?"設定した高度より上は傘を閉じた速さ、下は傘を開いた速さで時間を求めよう。":speed>2?"まず着地速度を制限内に抑えられる傘を選ぼう。":
        !near(total,4)?"傘を早く開くほど低速で降下する距離が長くなります。":
        "横風は下の青い領域だけです。横の変位を求めるには全時間と風を受けた時間のどちらを使いますか。"];
    });

  lab("motion-sensor","舞台上の人を探す",
    "赤い輪は前に推定した位置です。舞台の上端と右端に沿って受信局を動かし、予測エコーが入らないように時間窓を実測パルスに合わせます。両局の測定に合う格子点に演者を置きます。1マスは 1 m、音速は 340 m/s です。",
    "最初の局では候補 2 点の反射音が重なります。第 2 局も 2 点の垂直二等分線上にあれば、時間窓を動かしても見分けられません。",
    [5,1,0],[["receiver",384,16],["scope",246,216],["target",204,52]],([x,y,m,delay],u)=>{
      for(let k=0;k<=8;k++)L(96+k*36,16,96+k*36,196,steel,1);
      for(let k=0;k<=5;k++)L(96,16+36*k,384,16+36*k,steel,1);
      const px=96+36*x,py=196-36*y;
      for(let j=1;j<8;j++)for(let h=1;h<5;h++)C(96+j*36,196-h*36,1.5,dim);
      const sonar=(x,y,c,sign)=>{
        R(x+(sign>0?-39:13),y-10,26,20,steel,dim,2);
        L(x-13*sign,y-7,x-13*sign,y+7,c,3);
        for(let i=0;i<2;i++)path(10,q=>[x+sign*(13+7*i)*cos(q-0.5),y+(13+7*i)*sin(q-0.5)],c,1.3);
      };
      sonar(96,196,m||u.final?mint:dim,1);
      C(px,py,14,"none",blue,1);
      if(u.final&&u.prior.length){
        const [sx,sy]=u.prior[0],stations=[[8,0],[5,5],[8,5]];
        const echo=(a,b,p,q)=>n(2000*hypot(a-p,b-q)/340);
        C(96+sx*36,196-sy*36,10,"none",red);C(96,196,7,mint);
        path(40,f=>[96+180*cos(pi*f/2),196-180*sin(pi*f/2)],mint);
        if(delay!=null||m<0){
          // The second station slides along the stage perimeter, from B
          // to D and on to C. Red is a prediction, never another actor.
          const j=m<0?8:m,a=8-max(0,j-5),b=min(5,j),X=96+36*a,Y=196-36*b;
          const q=delay??0,time=echo(a,b,3,4),other=echo(a,b,sx,sy),signal=echo(a,b,x,y);
          const inGate=near(time,q,1.5),reject=!near(other,q,1.5),right=x*x+y*y===25&&time===signal;
          P([[276,16],[384,16],[384,196]],gold,3);
          for(const [i,[v,w]]of stations.entries())W(96+36*v+(i===1?-29:30),16+36*(5-w),"BCD"[i],dim,16);
          L(X,Y,96+sx*36,196-sy*36,red,1.5,true);L(X,Y,px,py,gold,1.6,true);
          R(X-10,Y-9,20,18,gold,ink,3);L(px-14,py,px+14,py,ink);L(px,py-14,px,py+14,ink);
          const pos=v=>36+7*v;
          L(pos(0),222,pos(50),222,dim,1);
          for(let i=0;i<=50;i+=5)L(pos(i),221,pos(i),i%10?225:231,dim,1);
          L(pos(other),222,pos(other),235,red,3.8);L(pos(time),221,pos(time),195,gold,3.8);
          C(pos(time),195,3.5,gold);C(pos(other),235,3.5,red);
          R(pos(q)-10.5,198,21,35,"none",inGate&&reject?mint:blue,2);
          W(434,224,q+" ms",blue,14);
          u.drag("receiver","周辺のソナー",X,Y,(p,r)=>{
            const z=384-p>r-16?5+snap((384-p)/36,0,3):snap((196-r)/36,0,5);
            return [x,y,z,q];
          });
          u.drag("scope","受信窓 ±1.5 ms",pos(q),216,p=>[x,y,j,snap((p-36)/3.5,0,100)/2]);
          u.drag("target","位置を推定",px,py,(p,r)=>[snap((p-96)/36,1,7),snap((196-r)/36,1,4),m,...(delay!=null?[delay]:[])]);
          if(delay==null)for(let i=0;i<3;i++)u.legacy("station"+i,"ソナー "+"BCD"[i],()=>[x,y,i],"tap");
          return [right&&inGate&&reject,"A "+echo(0,0,3,4)+" ms · "+"赤丸"+" "+other+" · "+"実測"+" "+time+" · "+"役者"+" ("+x+", "+y+") "+signal+" · "+"時間窓"+" "+q+" ± 1.5 ms",
            time===other?"二つのパルスがそろっています。辺に沿って局を動かすと離れます。":
            !reject?"青い枠に赤丸の予想反射音がまだ入っています。局の位置か時間窓をずらします。":
            !inGate?"受信窓は中心の前後 1.5 ms です。実測パルスから受信時間を決めます。":
            "最初の局からの距離を保ち、第 2 局の反射音が枠に入る格子点を探します。"];
        }
        W(118,220,echo(0,0,3,4)+" ms",mint,14);
        for(const [i,[a,b]] of stations.entries()){
          const X=96+36*a,Y=196-36*b;
          if(i!==1){
            for(let j=0;j<2;j++)path(12,q=>[X-(15+8*j)*cos(q-.5),Y+(15+8*j)*sin(q-.5)],i===m?gold:dim,1.5);
          }
          W(X+(i===1?-31:32),Y,["B","C","D"][i],i===m?gold:dim);
          u.tap("station"+i,"ソナー "+["B","C","D"][i],X,Y,()=>[x,y,i]);
        }
        L(px-16,py,px+16,py,ink);L(px,py-16,px,py+16,ink);
        u.drag("target","位置を推定",px,py,(a,b)=>[snap((a-96)/36,1,7),snap((196-b)/36,1,4),m]);
        const first="A · "+echo(0,0,x,y)+" / "+echo(0,0,3,4)+" ms";
        if(m<0)return [false,first,"候補点までの距離がそれぞれ異なるソナーを探そう。"];
        const [a,b]=stations[m],actual=echo(a,b,3,4),same=actual===echo(a,b,sx,sy);
        W(345,220,["B","C","D"][m]+" · "+actual+" ms",gold,14);
        L(96+36*a,196-36*b,px,py,gold,1,true);
        return [!same&&x*x+y*y===25&&echo(a,b,x,y)===actual,
          "以前の課題は 2 局目の反射音を比較します。時間窓の設定はありません。"+" · "+"予測／測定 "+first+" · "+["B","C","D"][m]+" · "+echo(a,b,x,y)+" / "+actual+" ms",
          same?"この観測点から候補の二点は等距離だ。観測点を変えよう。":"初めの円弧上で、2 台目までの往復時間にも合う格子点を探そう。"];
      }
      {
        const a=96,r=5,c=mint;
        u.tap("left","左ソナー",a,196,()=>[x,y,1]);
        if(m){
          W(a,225,n(2000*r/340)+" ms",c);
          path(40,f=>[a+36*r*cos(f*pi/2),196-36*r*sin(f*pi/2)],c);
        }
      }
      L(px-23,py,px+23,py,dim);L(px,py-19,px,py+19,dim);
      u.drag("target","位置を推定",px,py,(a,b)=>[snap((a-96)/36,1,7),snap((196-b)/36,1,4),m]);
      return [false,"x = "+x+" m · y = "+y+" m"+(m?" · A "+n(10000/340)+" ms":""),"一つの反射音で分かるのは距離だけ。反対側でも測ろう。"];
    });

  lab("reaction-time","先に制動信号を出す",
    "ガラスを積んだ模型車が 19 m 地点を元の速さで通過し、35 ± 1 m で止まるようにします。減速度の上限は 4 m/s² です。ブレーキレバーを調整し、光電ゲートを動かすか、コマ送りで合図を出します。遅れは前回と同じです。",
    "等間隔の印から反応距離が分かります。減速が早いとゲートの手前で速度が落ち、遅いと急ブレーキが必要です。減速度を小さくすると青い区間だけが延びます。",
    [0,-1],[["pressure",381,53],["trip",116,81],["finish"]],([t,b,j],u)=>{
      const {freight,brake,delay,run,onset,d,done,speed,film,limit}=stopRun(u,t,b,j);
      const a=46+7*min(d,55),split=!u.final&&j!=null;

      rail(135);marks(46,431,151,11,i=>5*i);
      R(75,13,40,71,bg,dim,6);
      C(95,35,12,b<0?steel:red);C(95,65,10,b<0?mint:steel);
      L(86,84,86,134,steel,5);
      for(let j=0;j<=11;j++)L(46+j*35,138,46+j*35,145,dim,1);
      L(291,34,291,143,red,3);
      P([[a-22,115],[a-14,101],[a+7,101],[a+17,112],[a+25,115]],mint,2,steel,true);
      L(a,102,a+3,111,mint,2);cart(a,135,mint);
      C(a-23,115,3,b>=0&&t>=b+1?red:dim);C(a+23,115,3,gold);W(291,20,"35 m",red);
      // Withhold the colour break until the student has interpreted the
      // even spacing on the film. The first pulse is at the signal.
      const ribbon=(X,y,stamps,seam)=>{
        L(X,y,X+7*seam,y,gold,5);L(X+7*seam,y,X+7*stamps.at(-1),y,blue,5);
        for(const d of stamps)L(X+7*d,y-7,X+7*d,y+7,ink,1.6);
      };
      if(u.final){
        const [t0,b0,j0=10]=u.prior[0],trial=stopRun({prior:[],final:false},t0,b0);
        ribbon(46,207,trial.film,j0);
        W(81,226,j0+" m",gold,15);W(151,226,n(trial.d-10*b0-j0)+" m",blue,15);
        if(freight){
          L(179,96,179,137,blue,2,true);W(179,b<0?40:57,"19 m",blue,15);
          W(390,22,brake+" m/s²",brake>4?red:ink,16);
          L(339,53,451,53,steel,6);
          for(let i=0;i<=16;i++)L(339+7*i,53,339+7*i,i%4?59:65,dim,1.3);
          const X=v=>339+28*(v-2);
          L(X(4),47,X(6),47,red,2);
          L(X(brake),53,392,87,steel,5);C(X(brake),53,7,gold);
          if(b<0)u.drag("pressure","ブレーキレバー",X(brake),53,x=>[t,b,2+snap((x-339)/7,0,16)/4]);
        }
        if(b<0){
          const x=46+7*d;
          L(46,81,46+70*limit,81,dim,1,true);
          for(let i=0;i<=2*limit;i++)L(46+35*i,77,46+35*i,85,dim,1.5);
          L(x,81,x,129,mint,1.5,true);
          R(x-12,75,24,12,steel,mint);
          u.drag("trip","信号用の光センサー",x,81,p=>{
            const when=freight?snap((p-46)/7,0,20)/10:snap((p-46)/35,0,7)/2;
            return freight?[when,when,j]:[when,when];
          });
        }
      }else if(done){
        const x=46+7*(j??10);
        ribbon(46,207,film,j??10);
        if(split){
          C(x,207,8,"none",gold,2);
          u.drag("seam","反応区間の終点",x,207,p=>[t,b,snap((p-46)/7,0,20)]);
          W(296,207,j+" m  |  "+(20-j)+" m",ink,16);
        }
      }
      if(b>=0){
        const p=46+70*b;
        L(p,87,p,136,gold,1.8,true);
        W(183,31,"t₀ = "+b+" s",gold,16);
        if(done&&u.final){
          ribbon(p,90,film,10*delay);
          for(const r of [onset,d])L(46+7*r,93,46+7*r,135,dim,1,true);
        }
      }
      const state=(time,signal)=>freight?[time,signal,j]:[time,signal];
      if(b<0&&t<=limit)u.tap("brake","制動信号",95,36,()=>state(t,t));
      u.btn("tick","0.5 秒進める",b<0&&t<limit?()=>state(t+.5,b):null);
      if(u.final)u.btn("finish","停止まで進む",b>=0?()=>state(b+delay+run,b):null);
      else {
        u.btn("print","停止まで進む",b>=0&&!done?()=>[b+3,b,0]:null);
        if(!split)u.legacy("finish","停止まで進む",b>=0?()=>[b+3,b]:null,"btn");
      }
      u.tap("resetCar","出発点へ",422,196,()=>state(0,-1));
      const info="t = "+n(t)+" s · x = "+n(d)+" m";
      if(!u.final){
        const why=!split?"":j===10?"等間隔の最後の印から先で、間隔が狭くなります。":j<10?"境界の後にも等速区間が残っています。":"境界の前から減速しています。";
        return [false,info+(split?" · "+"反応区間"+" "+j+" m · "+why:""),"印を比較"];
      }
      const pass=done&&near(d,35,1);
      if(!freight)return [pass,"以前の課題では空車を 5 m/s² で減速し、35 ± 1 m で止めます。"+" · "+info,"以前の試走記録では減速度は 5 m/s² で一定です。"];
      return [pass&&speed===10&&brake<=4,info+" · "+brake+" m/s²"+(done?" · v₁₉ = "+n(speed)+" m/s · Δx = "+n(d-35)+" m":""),
        !done?"下の黄色い反応距離と速度ゲートの位置を比べます。":
        speed<10?"ゲートの手前で減速が始まりました。合図を遅らせても制動距離を確保できますか。":
        brake>4?"急ブレーキでガラスが破損します。減速度を下げて青い区間を見積もり直します。":
        d>36?"停止が遅すぎます。合図を早めるのと制動を強めるのとでは、どちらで青い区間が短くなりますか。":
        "反応距離と実際の制動距離を比べます。"];
    });

  lab("chase-and-meet","走りながらバトンを渡す",
    "乙のスタート台は固定です。右下の合図盤を回して乙が何秒先に、または後に出るか決めます。1目盛りは⅛秒です。甲のバトンを動かし、位置も速さも一致する地点を選びます。",
    "追いつくには位置が一致し、滑らかな受け渡しには速度も一致する。速度差の面積がスタートの間隔になる。",
    [4,2,0],[["startDelay",421,162],["relay",224,201]],([d,t,m,e],u)=>{
      const timed=e!=null,age=t+(e||0)/8;
      if(u.final&&!timed)u.archive?.("甲は原点から 8 m/s で等速、乙は指定位置から静止して 2 m/s² で加速。同時に出発し、同じ位置・速度で受け渡そう。");
      const a=8*t,b=d+age*age;rail(71);rail(158);
      // Paired footprints compare positions at equal one-second intervals.
      for(let j=1;j<=6;j++){
        const X=38+48*j,Y=38+6*(d+(j+(e||0)/8)**2);
        if(timed&&j>5)continue;
        C(X,69,3.1,j===t?mint:dim,bg,1);
        C(Y,156,3.1,j===t?gold:dim,bg,1);
        if(u.final&&u.prior.length){
          const [lead,last,first]=u.prior[0];
          if(j===first||j===last){
            L(X,17,X,161,violet,1.4,true);
            C(38+6*(lead+j*j),156,6,"none",violet,1.8);
          }
        }
      }
      if(a!==b){
        A(38+6*a,177,38+6*b,177,b<a?red:blue,2.3);
      }
      for(let i=0;i<2;i++){
        const x=38+6*(i?b:a),y=i?158:71,c=i?gold:mint,v=i?2*age:8;
        const p=sin(x*.13),r=11*p;
        for(let j=0;j<=10;j++)L(38+36*j,y-4,38+36*j,y,dim,1);
        for(const d of [-1,1]){
          const foot=x+d*r-3;
          P([[x,y-21],[x+d*r+3,y-12],[foot,y-3],[foot+6,y-3]],d===1?c:dim,3.4);
        }
        L(x,y-21,x+5,y-34,c,7);C(x+8,y-41,5.8,ink);
        P([[x+3,y-31],[x-8,y-31],[x-12,y-21]],dim,3);
        P([[x+5,y-31],[x+11,y-24],[x+18,y-31]],c,3);
        if(!i||a===b&&v===8)L(x+17,y-26,x+21,y-37,ink,4);
        A(x,y-57,x+5*v,y-57,c);
      }
      L(38+6*d,93,38+6*d,158,gold,1,true);
      for(let j=0;j<=6;j++)L(38+24*j,85,38+24*j,93,dim,1);
      if(timed){
        // The starter advances B by e/8 seconds. The relay stick
        // still travels with A, at 8 m/s or one metre per click.
        const arm=(j,r=33)=>[411+r*sin(j*pi/8*0.8),193-r*cos(j*pi/8*0.8)];
        C(411,193,39,bg,steel);
        for(let j=-8;j<=8;j++)L(...arm(j,28),...arm(j,37),j%4?dim:ink,1.6);
        L(411,193,...arm(e),gold,3);
        W(355,210,"−",dim,16);W(467,210,"+",dim,16);
        W(411,190,(e>0?"+":"")+e,ink,14);
        L(86,201,278,201,steel,4);
        for(let i=0;i<=32;i++)L(86+6*i,196,86+6*i,i%8?202:207,ink,1.3);
        for(let i=1;i<=5;i++)W(38+48*i,224,8*i+" m",dim,14);
        const X=38+6*a;
        L(X,179,X,210,mint,2);
        u.drag("relay","受け渡し位置",X,201,x=>[d,snap((x-38)/6,8,40)/8,0,e],a+" m");
        u.drag("startDelay","乙が先に出る秒数",...arm(e),(x,y)=>{
          if(hypot(x-411,193-y)<12)return [d,t,0,e];
          return [d,t,0,snap(Math.atan2(x-411,193-y)*10/pi,-8,8)];
        },e/8+" s");
        u.legacy("lead","乙の出発位置",x=>[snap((x-38)/6,0,24),2,0]);
        u.legacy("clock","受け渡し時刻",x=>[4,snap((x-98)/57+1,1,6),0]);
        return [a===b&&age===4,"d = "+d+" m · t₁ / t₂ = "+t+" / "+age+" s · Δx = "+n(b-a,3)+" m · Δv = "+(2*age-8)+" m/s","乙は何秒加速すれば甲と同じ速さになりますか？その間の変位に出発位置の差を加え、甲がそこに来る時刻を求めます。"];
      }
      marks(98,383,201,5,i=>i+1+" s");L(38,89,182,89,dim);
      if(!u.final)u.legacy("lead","乙の出発位置",x=>[snap((x-38)/6,0,24),t,0]);
      u.drag(u.final?"lead":"blocks","乙の出発位置",38+6*d,89,x=>{
        const p=snap((x-38)/6,0,24);return [p,t,!u.final&&p===d?m:0];
      },d+" m");
      u.drag("clock","受け渡し時刻",98+57*(t-1),201,a=>[d,snap((a-98)/57+1,1,6),m],t+" s");
      if(m)L(38+48*m,22,38+48*m,161,gold,2,true);
      u.btn("mark","追越しを撮影",a===b&&2*t<8&&!m?()=>[d,t,t]:null);
      return [a===b&&8===2*t,(m?"t₁ = "+m+" s · ":"")+"t = "+t+" s · d = "+d+" m · Δx = "+(b-a)+" m · Δv = "+(2*t-8)+" m/s",a===b?"横に並んだ。矢印も同じ長さだろうか。":u.final?"紫色は先ほどの 2 回の出会いの位置です。受け渡しの時に並ぶだけでなく、前後 1 秒ずつの足跡の間隔からも同じ速さか確かめよう。":"足跡は 1 秒ごとです。甲が初めて追いつくときの乙の足跡の間隔を見て記録し、その後の変化も調べよう。"];
    });

  lab("vernier-micrometer","ゼロ点に潜む直径",
    "軸を挟み、右の補正ねじで先ほどのゼロ点のずれを打ち消します。1目盛り0.1 mmです。本尺の整数を入力し、拡大鏡の2本の線を重ねて直径を記録します。",
    "補正ねじで動くのは副尺だけで、測定面の間隔は変わりません。閉じたときに読みが大きく出た分だけ目盛りを逆にずらします。",
    [0,3,7],[["seat"],["comp",451,118],["main",280,145],["scope",250,108]],([m,a,b,z],u)=>{
      const live=z!=null,raw=m===2?6.5:.2;
      const base=52+22*(raw+(z||0)/10);
      const value=(m,a,b)=>live?[m,a,b,z]:[m,a,b];
      if(u.final&&!live)u.archive?.("軸を挟み、副尺の下の照合レンズを動かして一致する目盛りを探そう。右上にずれを拡大表示します。副尺は 1 目盛り 0.1 mm です。先ほど閉じて読んだ値で補正し、直径を記入します。","閉じた時点で 0.2 mm 多く表示するので、軸を挟んだときの 6.5 mm から差し引く。");
      R(36,41,404,24,"#1a364e",dim,1);
      for(let i=0;i<=17;i++){const x=52+22*i;L(x,64,x,i%2?52:45,ink,1.6);if(i%2===0&&(!m||i<10))W(x,27,i,ink,15)}
      const edge=52+22*(raw-.2);
      P([[36,64],[52,64],[52,122],[43,115],[36,91]],dim,1.5,steel,true);
      if(m===2){
        R(52,106,edge-52,15,blue,dim,2);
        for(let j=0;j<9;j++)L(59+15*j,107,63+15*j,120,steel,1);
      }
      P([[edge,87],[edge+24,88],[edge+10,116],[edge,122]],dim,1.5,steel,true);
      R(base-4.4,65,212,36,steel,dim,2);
      for(let i=0;i<=10;i++)L(base+19.8*i,65,base+19.8*i,88,i?mint:gold,i?1.5:3);
      if(m){
        // One main division is 22 px. The secondary scale advances 19.8
        // px. Magnify their signed separation without snapping to a match.
        const cursor=base+19.8*b,main=52+22*round((cursor-52)/22);
        const dx=5*(cursor-main);
        R(271,5,184,31,bg,dim,5);
        W(300,20,"×5",ink,16);L(377,7,377,21,gold,3);
        L(377+dx,21,377+dx,34,mint,3);
        L(main,42,main,65,gold,2.4);
        L(cursor,66,cursor,100,mint,2.4);
        C(cursor,65,10,"none",ink,1.5);
        u.drag("scope","照合レンズと小数盤",cursor,108,x=>value(m,a,snap((x-base)/19.8,0,9)),b+" × 0.1 mm");
      }
      if(live){
        u.legacy("check","閉じて確認",()=>[1,a,b],"tap");
        u.tap("closeJaws","閉じて確認",27,79,()=>value(1,a,b));
        u.btn("seat","軸を挟む",m===2?null:()=>value(2,a,b));
        L(451,55,451,145,steel,4);
        for(let j=-5;j<=5;j++)L(442,100-9*j,454,100-9*j,j?dim:gold,1.6);
        W(452,47,"+",dim,15);W(452,158,"−",dim,15);
        R(444,96-9*z,14,8,gold,bg);
        u.drag("comp","補正ねじ",451,100-9*z,(_,y)=>[m,a,b,snap((100-y)/9,-5,5)],z/10+" mm");
      }else{
      u.tap("check","閉じて確認",27,79,()=>[1,a,b]);
      u.btn("clamp","軸を挟む",m?()=>[2,a,b]:null);
      }
      for(let i=0;i<2;i++){const y=145+52*i;W(436,y,i?"×0.1":"×1",i?mint:gold,14);marks(40,400,y,9,k=>k);u.drag(i?"fine":"main",i?"小数部":"整数部",40+40*(i?b:a),y,x=>i?value(m,a,snap((x-40)/40,0,9)):value(m,snap((x-40)/40,0,9),b),(i?b/10:a)+" mm");}
      if(live){
        const p=u.prior[0][2],correct=z===-p;
        const read="D₀ = "+p/10+" mm · Δ = "+z/10+" mm · D = "+a+"."+b+" mm";
        return [m===2&&correct&&10*a+b===63,read,m!==2?"閉じたまま補正を試してから軸を挟めます。":!correct?"測定面は動かしません。閉じたときの値と補正量の和がゼロになるようにします。":"重なる目盛りを探し直します。副尺は補正済みなので、補正量は再び引きません。"];
      }
      return [m===2&&10*a+b===63,(u.final&&u.prior.length?"D₀ = "+u.prior[0][1]+"."+u.prior[0][2]+" mm · ":"")+"D = "+a+"."+b+" mm",m===2?"一致する目盛を探し、閉じたときの値を引こう。":"まず閉じたときのゼロ点のずれを覚えよう。"];
    });

  lab("inertia","氷上の運び屋",
    "そりは滑り続けます。左の地上から見た初速度を設定し、球が元の高さに戻るとき8 mでそりに戻します。両方の許容差は0.1 mです。右の追跡カメラの速度を調整し、試投で鉛直に上下する軌道を撮ります。g＝10。",
    "手を離れた瞬間、球はそりと一緒に右へ進んでいます。水平方向に力がないため地上からはその速さを保つように、そりからは真上に上がって戻るように見えます。",
    [0,0,0],[["launch",132,65],["camera",419,201],["try"]],([p,v,t,a=0,b=0,f=0,cam],u)=>{
      if(u.final&&u.prior.length){
        const T=b/5,X=p+(v+a)*T,cartX=p+v*T;
        if(cam!=null){
          // Keep a in the cart frame. The left instrument commands
          // ground speed, the right film projects in a third frame.
          const ground=v+a,drift=ground-cam,px=m=>16+19*m,py=h=>175-13*h;
          const height=q=>b*q-5*q*q;
          const P=q=>[px(p+ground*q*T),py(height(q*T))];
          rail(207,15,307);
          for(let i=0;i<=14;i+=2){L(px(i),207,px(i),214,ink);W(px(i),225,i,dim,14)}
          W(292,226,"m",dim,14);
          R(px(8)-14,166,28,40,"none",gold);
          sled(px(p),207,f?steel:mint);
          R(320,21,146,156,steel,dim,6);
          W(392,39,"vc = "+cam+" m/s",ink,14);
          L(393,54,393,158,dim,1,true);L(328,158,458,158,dim,1);
          if(f){
            path(42,P,blue,2);sled(px(cartX),207,mint);C(...P(1),6,gold);
            const film=q=>[393+4.5*drift*q*T,158-10*height(q*T)];
            path(42,film,gold,2);
            for(let i=0;i<=6;i++)C(...film(i/6),3,gold,bg);
            W(254,24,"T = "+n(T)+" s",ink,15);
          }
          W(59,24,"v = "+v+" m/s",mint,15);
          const tip=px(p)+20*ground,Y=175-11*b;
          A(px(p),175,tip,Y,gold,4);
          for(let i=0;i<=4;i++){
            L(332+29*i,194,332+29*i,208,dim,2);W(332+29*i,222,i-1,dim,14);
          }
          u.drag("camera","追跡カメラの速度",361+29*cam,201,x=>{
            const c=snap((x-361)/29,-1,3);
            return [p,v,t,a,b,c===cam?f:0,c];
          },cam+" m/s");
          u.drag("launch","地上から見た初速度",tip,Y,(x,y)=>{
            const z=snap((x-px(p))/4,0,20)/5-v,h=snap((175-y)/5.5,5,28)/2;
            return [p,v,t,z,h,z===a&&h===b?f:0,cam];
          },n(ground)+", "+b+" m/s");
          u.btn("try","投げてみる",f?null:()=>[p,v,t,a,b,1,cam]);
          u.legacy("toss","そりから投げる速度",(x,y)=>[p,v,t,snap((x-60-26*p)/4.8,-10,10)/5,snap((175-y)/5.5,5,28)/2,0]);
          return [!!f&&near(X,8,.1)&&near(cartX,8,.1)&&near(drift,0),
            "v₀ = ("+n(ground)+", "+b+") m/s"+(f?" · x = "+n(X)+" / "+n(cartX)+" m · Δxc = "+n(drift*T)+" m":""),
            "左は地上、右はカメラから見た図です。球とそりの水平速度を比べ、誰を追えば球が横にずれないか考えます。"];
        }
        u.archive?.("2 秒後のそりの速さを保ちます。そりから見たボールの初速度を描いて投げ、元の高さに戻ったときに 8 m 地点で同じそりが受け取るようにします。位置の誤差はそれぞれ 0.1 m 以内、g＝10 です。");
        const pos=x=>60+26*x,above=t=>175-13*(b*t-5*t*t);
        rail(207,26,452);
        for(let i=0;i<=12;i+=2){L(pos(i),207,pos(i),214,ink);W(pos(i),226,i+"",dim,14)}
        R(pos(8)-15,167,30,39,"none",gold);
        W(63,36,"v = "+v+" m/s",mint,14);W(385,28,"8 m",gold);
        sled(pos(p),207,f?steel:mint);
        for(let j=0;j<7;j++)L(33+56*j,201,40+56*j,195,steel,1);
        if(!f)C(pos(p),172,5,gold);
        if(f){
          path(45,q=>[pos(p+(v+a)*q*T),above(q*T)],blue,2);
          sled(pos(cartX),207,mint);C(pos(X),175,7,gold);
          W(373,66,"t = "+n(T)+" s",ink);
        }
        A(pos(p),175,pos(p)+24*a,175-11*b,gold,4);
        u.drag("toss","そりから投げる速度",pos(p)+24*a,175-11*b,(x,y)=>[p,v,t,
          snap((x-pos(p))/4.8,-10,10)/5,snap((175-y)/5.5,5,28)/2,0]);
        u.btn("try","投げてみる",f?null:()=>[p,v,t,a,b,1]);
        return [!!f&&near(X,8,.1)&&near(cartX,8,.1),
          "u = ("+a+", "+b+") m/s"+(f?" · x = "+n(X)+" / "+n(cartX)+" m":""),
          "矢印はそりに対する速度です。着地時に球とそりのどちらが先にあるか、次にそりと金枠の位置を比べます。"];
      }
      const x=trim(102+28*p,40,435);
      R(22,97,437,30,"#16324a",dim);
      for(let j=0;j<11;j++)L(32+38*j,114,44+38*j,106,steel,1.4);
      rail(121);marks(102,438,135,6,i=>i*2);sled(x,121,mint);
      for(let j=0;j<6;j++)R(150+27*j,24,21,5,j<t?mint:steel);
      R(314,43,24,78,"none",gold);if(v)A(x,70,trim(x+14*v,20,458),70,mint);
      if(t<6)for(let i=0;i<3;i++)W(136+104*i,222,["−2 m/s","0","+2 m/s"][i],dim,14);
      if(t<6)[-1,0,1].forEach((a,i)=>u.tap(["left","glide","right"][i],["左へ押す","手を離す","右へ押す"][i],136+104*i,197,()=>[p+v+2*a,v+2*a,t+1]));
      u.tap("return","出発点へ",42,39,()=>[0,0,0]);
      return [p===8&&v===0,"x = "+p+" m · v = "+v+" m/s · "+t+"/6",p===8?"位置は合った。速度がゼロか確かめよう。":"各拍で速度を変えてから滑る。毎回押す必要はない。"];
    });

  // A shutter uncovers whole ports supplied at a regulated pressure.
  // Half of a former thrust setting is one port. Keep the measured forces
  // intact when the two shutters are locked for the load experiment.
  function thrustShutters(state,u){
    const [,a,b]=state,f=8*a-6*b;
    if(!a&&!b){
      u.legacy("east","右向きに 8 N 追加",()=>[0,1,0],"tap");
      u.legacy("west","左向きに 6 N 追加",()=>[0,0,1],"tap");
    }
    const locked=u.phase===1;
    if(!locked){rail(159);cart(240,159,mint,193);}
    for(const d of [-1,1]){
      const x=240+(locked?90:127)*d,opened=2*(d<0?a:b),F=opened*(d<0?4:3),c=d<0?mint:gold;
      const Y=j=>145-16*j;
      R(x+(d<0?-10:-50),42,60,104,steel,dim,4);
      for(let j=0;j<6;j++){
        const y=Y(j)-8,hot=j<opened;
        L(x-41*d,y,x-12*d,y,hot?c:dim,5);
        C(x-37*d,y,5,bg,hot?c:dim);
        if(hot){
          P([[x+4*d,y-5],[x+43*d,y],[x+4*d,y+5]],c,1,c,true);
          L(x+6*d,y,x+24*d,y,ink,1.5);
        }
        P([[x-11*d,y-3],[x+3*d,y-6],[x+3*d,y+6],[x-11*d,y+3]],dim,1.7,hot?c:steel,true);
      }
      if(opened<6)R(x+3*d-5,44,10,Y(opened)-44,steel,dim,2);
      R(x-18,Y(opened)-4,36,8,c,ink,2);
      W(x,19,d<0?F+" N →":"← "+F+" N",c,18);
      if(locked)continue;
      if(F)A(240+61*d,d<0?68:99,240+(61-4*F)*d,d<0?68:99,c,4);
      u.drag(d<0?"portsR":"portsL",d<0?"左のシャッターで右に押す":"右のシャッターで左に押す",x,Y(opened),(X,y)=>{
        if(abs(X-x)>48||y<25||y>170)return state;
        const next=snap((145-y)/16,0,6)/2;
        return d<0?[0,next,b,1]:[0,a,next,1];
      },opened+" × "+(d<0?4:3)+" N");
    }
    if(locked)return;
    W(240,139,"2 kg",mint,15);
    L(48,196,432,196,dim,1.8);
    for(let i=-24;i<=24;i++){
      const x=240+8*i;
      L(x,198,x,i%6?204:210,dim,i%6?1.1:2);
      if(!(i%6))W(x,223,String(i),i?dim:ink,15);
    }
    W(24,196,"N",ink,15);
    if(f)A(240,185,240+8*f,185,f>0?mint:gold,3);
    L(240+8*f,182,240+8*f,202,blue,3);
    return [false,"→ "+8*a+" N · ← "+6*b+" N · ΣF = "+f+" N · a = "+f/2+" m/s²"];
  }

  lab("newton2","推進車を組み立てる",
    "2 本のノズルの推力は合計 26 N。荷を積んで静止状態から出発し、ゲートで両方を止めます。配分で加速度を前回の 5 倍にし、ゲートを動かして試走し、2 秒後に 3 m 地点に着くようにします。",
    "二つの推力の大きさの和がノズルの総出力で、差が車に働く合力になる。荷物を載せた 5 kg の車には右向き 10 N の合力が必要だ。",
    [0,0,0,1],[["divide",315,42],["cut",96,179],["run"]],(state,u)=>{
      const [m,a,b,gate,trial=0]=state;
      if(!u.phase&&state.length===4)return thrustShutters(state,u);
      const shutters=u.prior[0]?.length===4;
      const locked=shutters&&u.phase===1;
      if(!shutters)u.archiveRecent?.();
      if(u.final&&gate==null)u.archive?.("積載後、二つの噴射口の推力の大きさの和を 26 N にします。矢印を別々に動かすか、下の分配弁で合計を保ったまま配分を変えよう。右向きに 2 m/s² で加速させます。");
      const f=8*a-6*b;
      rail(159);cart(240,159,mint,132);
      if(locked)thrustShutters(state,u);
      else for(const d of [-1,1]){
        const F=d>0?(u.final?b:6*b):(u.final?a:8*a),x=240+66*d,c=d<0?mint:gold;
        R(x-5,108,10,30,steel,dim,2);
        L(x,122,x+23*d,122,dim,12);
        P([[x+18*d,117],[x+34*d,111],[x+34*d,133],[x+18*d,127]],dim,1.5,steel,true);
        for(let j=0;j<4;j++)L(x+4*d*j,114,x+4*d*j,130,gold,1.8);
        if(F)P([[x+36*d,116],[x+(39+2.4*F)*d,122],[x+36*d,128]],c,1.5,"#926343",true);
        if(!u.phase)for(let j=0;j<3;j++)R(220+d*155+15*j,88,10,7,j<(d>0?b:a)?c:steel);
      }
      L(62,196,418,196,steel,1);L(240,191,240,201,dim);
      W(240,139,"2 kg",mint,14);
      if(m){
        R(209,81,62,49,steel,gold);
        W(240,u.final?104:60,"3 kg",gold);
      }else if(u.phase===1)W(locked?64:124,locked?14:49,"3 kg",gold);
      if(u.phase===1){
        if(!m)crate(35,28,58,44,gold);
        R(208,80,64,50,"none",blue);
        const mounted=(x,y)=>+(abs(x-240)<66&&y>67&&y<159);
        // Old recordings compared the loaded and unloaded accelerations
        // without a time gate. They retain the original observation.
        if(!shutters)u.legacy("cargo","荷物を車に載せる",(x,y)=>[mounted(x,y),a,b]);
        u.drag("hoist","荷物を車に載せる",m?240:64,m?104:50,(x,y)=>mounted(x,y)===m?state:[mounted(x,y),a,b,gate??2,...(trial?[trial]:[])]);
      }
      if(u.final&&gate!=null){
        // A real cutoff leaves the cart coasting at its crossing speed.
        // A nonpositive thrust can never trigger a gate on the right.
        const acc=(a-b)/5,prev=u.prior[1],old=(8*prev[1]-6*prev[2])/5;
        const t=acc>0?min(2,sqrt(2*gate/acc)):2,s=acc*t*t/2,end=s+acc*t*(2-t);
        const X=d=>48+48*d,cut=90+15*(a-3);
        L(90,42,390,42,steel,12);
        L(90,42,cut,42,mint,8);L(cut,42,390,42,gold,8);
        for(let i=0;i<=20;i++)L(90+15*i,49,90+15*i,i%5?54:59,dim,1.6);
        W(44,42,a+" N",mint);W(435,42,b+" N",gold);
        W(143,18,"ΣF = "+(a-b)+" N",ink);
        W(339,18,"a₀ = "+old+" m/s²",blue);
        u.drag("divide","推力の配分弁",cut,42,x=>{
          const right=snap(3+(x-90)/15,3,23);
          return right===a?state:[m,right,26-right,gate];
        });
        for(let i=0;i<=8;i++){
          L(X(i),184,X(i),203,i===3?gold:dim,i===3?3:1.5);
          W(X(i),220,i+"",i===3?gold:dim,15);
        }
        W(458,220,"m",dim,15);
        L(X(0),193,X(8),193,steel,3);
        if(trial){
          if(end<0)A(X(0),193,12,193,red,4);
          else{
            L(X(0),193,X(s),193,mint,6);
            L(X(s),193,X(end),193,blue,6);
            C(X(end),193,6,ink,bg);
          }
        }
        R(X(gate)-8,171,16,12,steel,gold);
        L(X(gate),183,X(gate),205,gold,2,true);
        u.drag("cut","噴射を止める光ゲート",X(gate),179,x=>{
          const next=snap((x-48)/12,1,16)/4;
          return next===gate?state:[m,a,b,next];
        });
        C(430,120,18,trial?blue:mint);
        P([[426,112],[438,120],[426,128]],bg,1,bg,true);
        u.tap("run","静止状態から試走",430,120,()=>[m,a,b,gate,1]);
        const read="xᵍ = "+gate+" m · ";
        return [trial&&near(acc,5*old)&&near(end,3),read+(trial?"a = "+n(acc)+" m/s² · tᵍ = "+(acc<=0||s+1e-7<gate?"—":n(t,3)+" s")+" · x₂ = "+n(end,3)+" m":"x₂ = —"),"噴射を止めた後はゲート通過時の速さを保ちます。前回の加速度から必要な合力を求め、加速中と惰性で走った距離を比べます。"];
      }
      if(u.final&&u.prior.length){
        const diff=a-b,total=a+b,lo=max(0,total-23),hi=min(23,total);
        if(hi>lo){
          const cut=90+300*a/total;
          L(90,221,cut,221,mint,8);L(cut,221,390,221,gold,8);
          W(55,221,"F₁",mint);W(424,221,"F₂",gold);
          u.drag("bypass","推力分配弁",cut,221,x=>{
            const right=snap(total*(x-90)/300,lo,hi);
            return [m,right,total-right];
          });
        }
        W(351,52,a+" N",mint);W(131,52,b+" N",gold);
        for(const d of [-1,1]){
          const x=240+56*d;
          L(x,78,x+161*d,78,steel,1);
          for(let i=0;i<=23;i++)L(x+7*i*d,82,x+7*i*d,i%5?87:92,dim,1);
        }
        A(296,78,296+a*7,78,mint,5);A(184,78,184-b*7,78,gold,5);
        u.drag("jetR","右向きの推力",296+a*7,78,x=>[m,snap((x-296)/7,0,23),b]);
        u.drag("jetL","左向きの推力",184-b*7,78,x=>[m,a,snap((184-x)/7,0,23)]);
        A(240,196,240+7*diff,196,blue);
        return [a+b===26&&diff===10,"F₁ + F₂ = "+(a+b)+" N · ΣF = "+diff+" N · a = "+n(diff/5)+" m/s²",
          "総出力と合力を区別しよう。右向きの力は左向きよりどれだけ大きい？"];
      }
      if(!u.phase)for(let i=0;i<2;i++){let d=i?-1:1,x=240-155*d;W(x,66,i?6*b+" N":8*a+" N");u.tap(i?"west":"east",i?"左向きに 6 N 追加":"右向きに 8 N 追加",240-90*d,121,()=>i?[m,a,(b+1)%4]:[m,(a+1)%4,b]);}
      if(u.phase===1){
        const accel=f/(2+3*m),p=gate??2;
        for(let j=0;j<=24;j++)L(96+12*j,191,96+12*j,j%5?201:206,dim,1.4);
        const x=96+p*120;
        L(336,179,336,207,dim,2,true);W(37,195,"m",dim,15);
        for(let j=0;j<=4;j++)W(96+60*j,222,j/2+"",dim,14);
        if(m&&gate==null){
          // Passive marker for a recording from the acceleration-only rig.
          C(96+240*accel,196,5,mint);
        }else{
          L(x,178,x,207,blue,3);R(x-7,176,14,7,steel,blue);
          const arrival=X=>[m,a,b,snap((X-96)/12,0,24)/10];
          if(!shutters)u.legacy("arrival","2 秒後の光ゲート位置",arrival);
          u.drag("timer","2 秒後の光ゲート位置",x,192,X=>abs(X-x)<6?state:[...arrival(X),1],p+" m");
        }
        W(locked?422:370,46,p+" m",blue,15);
        W(locked?422:370,73,gate==null&&m?"—":n(sqrt(2*p/accel),3)+" s",mint,15);
        if(shutters)return [false,"ΣF = "+f+" N · a = "+n(accel)+" m/s² · "+p+" m · "+n(sqrt(2*p/accel),3)+" s"];
      }else A(240,196,240+7*f,196,mint);
      return [false,"ΣF = "+f+" N · a = "+n(f/(2+3*m))+" m/s²","推進器は４段階で最大の次はオフ。積載後の合力を求めよう。"];
    });

  lab("incline","斜面の先の停車場",
    "前回のマットを後半に使います。前半のマットを選び、継ぎ目と坂の高さを調整します。後半のマットに入る速さを前回の値の ±0.1 m/s 以内にして、4 ± 0.1 m で止めます。光点は等時間隔の写真です。",
    "同じマットに同じ速さで入れば停止距離も同じです。前回の距離から継ぎ目の位置を決め、前半で失ったエネルギーを補います。",
    [4,0,0],[["splice",324,139],["height",21,124],["release"]],([h,k,f,joint],u)=>{
      const {mixed,first:mu,start,speed,target:ref,d,old,photo}=runout(u,h,k,joint);
      const Y=178-6*h;
      R(42,48,10,142,steel,dim);
      for(let j=0;j<=20;j++)L(36,178-6*j,j%5?41:48,178-6*j,dim,1);
      L(40,190,171,190,dim,3);L(48,Y+4,145,189,steel,4);
      const seam=mixed?184+50.8*joint:457;
      for(const [a,b,i] of [[184,seam,k],[seam,457,2]]){
        if(a>=b)continue;
        R(a,178,b-a,13,[steel,blue,violet][i]);
        for(let x=a+4;x<b-5;x+=[22,13,7][i])L(x,187,x+4,180,bg,1.4);
      }
      L(47,Y,184,178,ink,4);
      for(let j=0;j<(mixed?2:3);j++)R(244+j*18,mixed?46:114,14,5,j===k?gold:steel);
      marks(184,438,203,5,i=>i);
      const target=184+50.8*(u.final?4:2.5*h/10);
      if(target<=457)L(target,119,target,189,gold,3,true);
      if(u.final&&u.prior.length){
        const last=184+50.8*old;
        L(last,158,last,189,dim,2,true);C(last,168,10,"none",dim,1.7);
        if(mixed){
          L(184,102,last,102,violet,5);L(184,95,184,109,violet,2);L(last,95,last,109,violet,2);
          W(184+25.4*old,81,n(old)+" m",violet,16);
          W(371,82,n(ref)+" m/s",violet,16);
          L(seam,123,seam,194,ink,2.2,true);R(seam-12,126,24,15,steel,ink,2);
          W(373,31,joint+" m",ink,16);
          u.drag("splice","継ぎ目を動かす",seam,134,x=>[h,k,0,snap((x-184)/12.7,2,15)/4]);
        }
      }
      if(f){
        const cx=184+min(d,5.3)*50.8;
        L(184,157,cx,157,mint,1.6,true);
        for(let j=0;j<=4;j++){
          const x=184+photo(j/4)*50.8;
          if(x<455)C(x,157,3,mint,bg,.8);
        }
        if(d>5.3)A(434,168,469,168,mint,3);
        else R(cx-11,165,22,12,mint,bg,2);
      }else{
        const a=Math.atan2(6*h,137),dx=11*cos(a),dy=11*sin(a);
        L(47-dx,Y-dy,47,Y,ink,4);
        L(47-dx+8*sin(a),Y-dy-8*cos(a),47+dx+8*sin(a),Y+dy-8*cos(a),mint,12);
      }
      if(mixed){
        W(251,28,"μ = "+mu,gold,16);
        u.drag("height","斜面の高さ",21,Y,(_,b)=>[snap((178-b)/3,6,40)/2,k,0,joint],h/10+" m");
        u.tap("mat","敷物を交換",165,35,()=>[h,1-k,0,joint]);
        u.btn("release","車を放す",()=>[h,k,1,joint]);
        const dv=speed-ref,ok=near(dv,0,.1);
        return [!!f&&ok&&near(d,4,.1),"h = "+h/10+" m · μ = "+mu+" · "+"継ぎ目"+" "+joint+" m · "+
          (f?"v = "+(d+1e-9<joint?"—":n(speed,3)+" m/s")+" · d = "+n(d,3)+" m":"v = — · d = —"),
          !f?"紫の短い物差しは前回の停止距離です。前回と同じ速さで後半に入るなら、継ぎ目は金線の何 m 手前でしょうか。":
          speed===0?"前のマットで停止しています。落差を増やすか、前半の摩擦損失を減らします。":
          !ok?dv<0?"継ぎ目で遅すぎます。前のマットで失ったエネルギーを補い切れていません。":
          "継ぎ目で速すぎます。後ろのマットに入るときの運動エネルギーが前回より大きくなっています。":
          "速さが合いました。前回の停止距離を金線から逆向きに測ります。"];
      }
      W(267,101,"μ = "+(u.final?mu:"?"),gold);
      u.drag("rise","斜面の高さ",21,Y,(a,b)=>[snap((178-b)/6,3,20),k,0]);
      u.tap("mat","敷物を交換",267,145,()=>[h,(k+1)%3,0]);
      if(u.final)u.btn("release","車を放す",()=>[h,k,1]);
      else{
        u.legacy("release","車を放す",()=>[h,k,1],"btn");
        u.btn("sample","車を放す",()=>[h,k,2]);
      }
      return [u.final&&f===1&&near(d,4,.1),(u.final?"以前の課題ではマットを 1 枚使い、4 ± 0.1 m で止めます。"+" · ":"")+"h = "+h/10+" m · v = "+n(start,3)+" m/s · d = "+(f?n(d,3):"—")+" m","高さが一定なら粗い面ほど早く止まる。"];
    });

  lab("incline-applied-force","動かない綱引き",
    "前回の引く力を固定します。外側のセンサーを摩擦がほぼ不要な角度（0.25 N 以内）に置き、板を回して撮影します。終点の静止摩擦力は前回と逆向きで、大きさの差が 0.4 N 未満になるようにします。",
    "重力の斜面方向の成分が引く力と等しくなると静止摩擦力はゼロです。右端をさらに下げると摩擦の向きが変わり、やがて引く力と重力の成分が同じ向きになります。",
    [0,0],[["sensor",439,85],["tilt",381,151],["photo"]],([f,m,theta=30,clip],u)=>{
      if(u.final){
        const a=rad(theta),fr=19.6*sin(a)-f,limit=9.8*cos(a),old=9.8-f;
        const p=(s,h=0)=>[220+s*cos(a)-h*sin(a),120-s*sin(a)-h*cos(a)];
        L(28,120,424,120,dim,1,true);
        P([[220,120],[202,159],[238,159]],dim,2,steel,true);
        L(...p(-164),...p(164),ink,8);
        for(let j=-3;j<=3;j++)L(...p(44*j,-4),...p(44*j,4),steel);
        C(220,128,5,bg,dim);
        path(32,q=>[220+164*cos(rad(q*64-32)),120-164*sin(rad(q*64-32))],dim,1.6);
        for(let j=-3;j<=3;j++){
          const a=rad(j*10);
          L(220+165*cos(a),120-165*sin(a),220+172*cos(a),120-172*sin(a),dim,2);
        }
        if(clip!=null){
          const tip=v=>[220+222*cos(rad(v)),120-222*sin(rad(v))];
          path(32,v=>tip(-21+42*v),steel,4);
          for(let v=-20;v<=20;v+=5){
            const [x,y]=tip(v);
            L(x-5,y,x+6,y,dim,1.5);
          }
          const [x,y]=tip(clip);
          C(x,y,9,violet,ink,1.5);
          L(x,y,220+164*cos(rad(clip)),120-164*sin(rad(clip)),violet,1.5,true);
          u.drag("sensor","摩擦反転センサー",x,y,(x,y)=>[f,0,theta,snap(Math.atan2(120-y,x-220)*180/pi,-21,21)]);
          W(296,25,"φ = "+clip+"°",violet,16);
        }
        camera(40,120,m);
        block(p,0,49,35);A(...p(10,14),...p(10+11*f,14),gold);
        A(...p(0,46),...p(7*fr,46),abs(fr)>limit?red:mint,3);
        W(65,26,"F = "+f+" N",gold);
        W(145,211,"f₁ = +"+n(old)+" N",mint);
        W(319,211,"f₂ = "+(abs(fr)>limit?"×":n(fr)+" N"),abs(fr)>limit?red:blue);
        const rest=clip==null?[]:[clip];
        u.drag("tilt","板の右端を上下",...p(164),(x,y)=>[f,0,snap(Math.atan2(120-y,x-220)*180/pi,-32,32),...rest]);
        u.btn("photo","写真を撮る",abs(fr)<=limit&&!m?()=>[f,1,theta,...rest]:null);
        if(clip!=null){
          const at=19.6*sin(rad(clip))-f,seen=clip>=theta;
          return [!!m&&seen&&abs(at)<=.25&&fr<0&&abs(old+fr)<.4,"θ = "+theta+"° · f = +"+n(old)+" → "+(abs(fr)>limit?"×":n(fr)+" N")+" · φ = "+clip+"° · f(φ) = "+(m&&seen?n(at,3)+" N":"—"),
            abs(fr)>limit?"必要な摩擦力が静止摩擦力の上限を超えるので終点で滑ります。":
            !m?"板は 30° から終点へ回り、センサーを通るときの摩擦力を記録します。板に沿って右向きを正とします。":
            !seen?"センサーに届く前に停止しました。":
            abs(at)>.25?at>0?"通過時も重力の斜面方向の成分が大きいままです。どちらに回すと小さくなりますか。":
            "通過時には引く力が上回っています。板が水平のときも板に沿って働く力は何ですか。":
            "センサーの位置は合いました。始点と終点の摩擦力を比べます。"];
        }
        return [!!m&&fr<0&&abs(old+fr)<.4,"以前の課題では終点だけを撮影し、摩擦力を同じ大きさで逆向きにします。"+" · θ = "+theta+"° · fₛ max = "+n(limit)+" N · "+(m?"✓":"—"),
          "板に沿って右向きを正とします。板の傾きを水平の反対側まで変え、重力の斜面方向成分と金色の力を比べます。"];
      }
      const p=ramp(30,321,47,212),fr=9.8-f,ok=abs(fr)<=4.9*cos(pi/6)*2;
      block(p,105,56,39);A(...p(105,15),...p(105+6*f,15),gold);
      A(...p(105,47),...p(105+fr*7,47),ok?mint:red);
      L(...p(133,18),...p(152+7*f,18),gold);
      S(...p(134,18),...p(147+7*f,18),7,5,ink);
      camera(384,74,m);
      for(let i=0;i<2;i++)W(386,124+i*34,(m&1<<i?"✓ ":"")+"f "+(i?"↙":"↗"),m&1<<i?mint:dim);
      u.drag("ring","斜面の輪",...p(152+7*f,18),(a,b)=>{
        const next=snap(((a-47)*cos(pi/6)+(212-b)*.5-152)/7,0,22);
        return [next,m>=4&&next!==f?0:m];
      });
      u.legacy("photo","写真を撮る",ok?()=>[f,m|(fr>0?1:2)]:null,"btn");
      u.btn("record","写真を撮る",ok?()=>[f,fr>0?5:6]:null);
      return [m===3,"F = "+f+" N · "+(ok?"f = "+n(fr)+" N":"|f| > fₛ max"),"静止時だけ撮影できる。緑の矢印は静止摩擦力だ。"];
    });

  lab("table-hanger","おもりを移そう",
    "総質量 5 kg、分銅は 1 個 0.2 kg、μₛ＝0.3、μₖ＝0.25。下の仕切りの左側は台車、右側はつりかごです。分銅を分け、光電ゲートを移動して、手を離して 1 秒後に 1.96 m/s で通過させます。",
    "おもりを移すと駆動力が増え机の摩擦は減るが、全体の慣性は変わらない。",
    [5,0,6],[["split",192,204],["gate",240,138]],([k,f,pin],u)=>{
      const h=k/5,m=5-h,a=h>.3*m?(h-.25*m)/5:0;
      if(u.final){
        const t=a>0?sqrt(2*f/(100*g*a)):0,v=g*a*t,x=44+2*f;
        rail(103,44,424);
        const at=a>0?44+2*f*u.t*u.t:44;
        cart(at,103,mint,46);
        R(x-4,55,8,48,"none",gold);L(x,103,x,138,gold);
        L(44,138,424,138,dim,2);
        for(let i=0;i<20;i++)L(44+20*i,132,44+20*i,144,dim);
        W(83,29,n(m)+" kg",mint);W(239,29,f+" cm",gold);W(397,29,n(h)+" kg",blue);
        for(let j=0;j<15;j++){
          const left=60+22*j;
          R(left,191,19,25,j<15-k?mint:blue,bg);
          C(left+9.5,197,2.6,steel);L(left+3,210,left+16,210,steel,1);
        }
        for(const d of [-1,1])R(x-5,77+10*d,10,6,gold,bg,1);
        L(60+(15-k)*22,177,60+(15-k)*22,225,ink,3);
        u.drag("split","おもりの仕切り",60+(15-k)*22,204,x=>[15-snap((x-60)/22,0,14),f],n(h)+" kg");
        u.drag("gate","光電ゲートの位置",x,138,x=>[k,snap((x-44)/2,0,190)],f+" cm");
        return [near(t,1,.01)&&near(v,1.96,.01),
          "a = "+n(a)+"g · t = "+(a>0?n(t,3)+" s":"—")+" · v = "+n(v,3)+" m/s",
          "動き出したら速さと時間で加速度を確かめ、金色のゲートの位置を見直そう。初速はゼロです。"];
      }
      const coupled=pin!=null;
      for(const x of [69,273]){
        R(x,134,12,46,steel,dim);L(x-6,180,x+19,180,dim,4);
      }
      R(58,119,238,18,steel);disc(302,106,16);
      L(301,106,278,129,dim,3);C(301,106,4,bg,dim);
      for(let j=0;j<10;j++)L(71+j*22,133,64+j*22,126,dim,1);
      const slide=coupled&&f?.15*50*a*g*.8**2:0,Y=142+slide;
      P([[283,Y],[318,Y-15],[352,Y]],gold,2);L(190+slide,90,302,90,ink);L(318,106,318,Y,ink);
      L(98,77,98,118,dim,1.4,true);L(275,142,352,142,dim,1.4,true);
      R(98+slide,83,98,35,steel,mint);R(281,Y,74,25,steel,gold);
      for(let i=0;i<15;i++)if(i<k)R(283+i*4.5,Y+4,3,17,gold);else R(109+slide+i*5,88,4,23,mint);
      W(153,37,n(m)+" kg");W(404,147,h+" kg");
      if(coupled){
        // The cart, not the basket, starts clamped. The cord switch
        // is normally open. Give equal readings no switching margin.
        const high=h*g,low=high*(1-a),live=f?low:high,X=v=>49+12*v;
        const on=live>pin+1e-9;
        L(X(0),211,X(30),211,dim,2);
        for(let j=0;j<=30;j++)L(X(j),207,X(j),j%5?215:221,dim);
        W(25,212,"N",ink);W(444,213,n(pin)+"",gold);
        L(X(0),202,X(live),202,on?mint:blue,5);
        L(X(high),192,X(high),207,ink,2);L(X(pin),196,X(pin),226,gold,3);
        C(237,62,10,on?gold:steel,ink);L(237,73,237,88,dim,2);
        u.legacy("up","机に戻す",()=>[max(1,k-1),0],"tap");
        u.legacy("down","かごに移す",()=>[min(15,k+1),0],"tap");
        u.tap("return","机に戻す",151,65,()=>[max(1,k-1),0,pin]);
        u.tap("load","かごに移す",394,169,()=>[min(15,k+1),0,pin]);
        u.drag("switch","張力スイッチ",X(pin),210,x=>[k,f,snap((x-49)/2.4,0,150)/5],pin+" N");
        u.btn("go","放す",()=>[k,1,pin]);
        return [false,"T = "+n(high,3)+(f?" → "+n(low,3):"")+" N · "+(on?"点灯":"消灯")+" · a = "+(f?n(a)+"g":"—"),"固定中の張力はかごの重さと同じです。解放してかごが下向きに加速すると、張力はどう変わりますか。金色の接点を二つの張力の間に置きます。"];
      }
      u.archive?.("全質量 5 kg、μₛ＝0.3、μₖ＝0.25。おもりは 1 個 0.2 kg。台車が動き始める最小のつり下げ質量を見つけ、手を放そう。",null,"つり下げた重さを台車の最大静止摩擦力と比べよう。動摩擦で発進は決まらない。");
      u.tap("up","机に戻す",151,65,()=>[max(1,k-1),0]);
      u.tap("down","かごに移す",394,169,()=>[min(15,k+1),0]);
      u.btn("go","放す",()=>[k,1]);
      return [f===1&&near(a,.2),"m₂ = "+h+" kg · a = "+(f?n(a)+"g":"—"),"最大静止摩擦を超えたら動摩擦で合力を求めよう。"];
    });

  lab("rope-over-edge","鎖の連続写真",
    "前回の垂れ下がり長さで静かに放します。鎖に沿って最初のカメラの作動位置を決め、ダイヤルで次の撮影までの遅れを設定します。試し撮りで加速度を 0.50g と 0.75g に合わせます。許容差は各 0.02g です。",
    "最初の撮影は位置で、次の撮影は時間で決まります。垂れ下がるほど鎖を動かす重力の成分が増します。後半では長い距離でも短時間で進むことがあります。",
    [2,0,0],[["beam",260,130],["lag",393,77],["shoot"]],([h,m,read,shot],u)=>{
      if(u.final&&shot!=null){
        const {start,gate,first,last,off,length}=chainCamera(h,m,read);
        const miss=last>off,Y=v=>42+44*v,X=220;
        R(24,49,186,14,steel,dim);L(210,49,210,220,dim,2);
        R(81,63,15,120,steel);L(89,114,182,63,dim,3);
        for(let i=0;i<=16;i++)L(227,42+11*i,i%4?233:242,42+11*i,dim,1.5);
        const draw=(v,c,r)=>{
          const x=X-44*(4-v);
          P([[x,42],[X,42],[X,Y(v)]],c,r);
          for(let i=0;i<=16;i++){
            const d=44*(i/4-4+v);
            C(X+min(d,0),42+max(d,0),r+1,c,bg,1);
          }
        };
        if(shot)draw(length,gold,3);
        draw(shot?gate:start,mint,3);
        L(194,Y(start),236,Y(start),blue,2,true);
        L(X,Y(gate),267,Y(gate),mint,3);R(248,Y(gate)-10,25,20,steel,dim);
        if(shot&&!miss)L(X,Y(length),244,Y(length),gold,3);
        const dial=d=>[381+56*sin(rad(4*d-120)),132-56*cos(rad(4*d-120))];
        path(40,q=>dial(60*q),dim,2);C(381,132,43,"none",steel,2);
        for(let i=0;i<=60;i+=5)C(...dial(i),i%10?2:3,steel);
        L(381,132,...dial(read),gold,3);C(...dial(read),6,gold);
        W(381,37,"Δt = "+read/100+" s",gold,16);
        W(381,204,shot?(miss?"×":n(length,2)+" m"):"—",gold,16);
        W(91,21,"h₁ = "+n(gate)+" m",mint,16);
        u.drag("beam","最初のカメラの光線",260,Y(gate),(_,y)=>[h,snap((y-42)/2.2,30,60),read,0],n(gate)+" m");
        u.drag("lag","次の撮影までの遅れ",...dial(read),(x,y)=>[h,m,snap(30+Math.atan2(x-381,132-y)*45/pi,0,60),0],read/100+" s");
        camera(82,199,shot);
        u.tap("shoot","放して試し撮り",82,199,()=>[h,m,read,1]);
        const ok=near(gate/4,.5,.02);
        return [!!shot&&ok&&!miss&&near(length/4,.75,.02),
          "h₀ = "+start+" m · a₀ = "+n(start/4,3)+"g · h₁ = "+gate+" m · Δt = "+read/100+" s"+(shot?" · t₁ = "+n(first,3)+" s · a₁ = "+n(gate/4,3)+"g · a₂ = "+(miss?"—":n(length/4,3)+"g"):""),
          !shot?"青線は前回の鎖の端です。垂れ下がる割合で最初の撮影位置を決めます。次の撮影まで何秒待ちますか。":
          !ok?"最初の加速度は垂れ下がる長さに比例します。遅れを変えても最初の写真は変わりません。":
          miss?"次の撮影前に鎖がすべて机から離れました。遅れを短くして再試行します。":
          "写真 2 枚の長さの変化と時間差を比べます。第 2 区間の初めには鎖はすでに動いています。"];
      }
      if(u.final){
        // Until the last link leaves the table, h'' = gh/L and h(0) = 1 m.
        const lens=t=>Math.cosh(sqrt(g/4)*t/100),a=lens(m),b=lens(read);
        [m,read].forEach((t,i)=>{
          const y=63+101*i,c=i?gold:mint,z=lens(t);
          camera(32,y+1,t>0);
          L(64,y,424,y,dim);
          for(let j=0;j<=6;j++)L(64+60*j,y-6,64+60*j,y+6,dim);
          R(64,y+27,360,10,steel);R(64,y+27,90*z,10,c);
          for(let j=1;j<16;j++)L(64+22.5*j,y+27,64+22.5*j,y+37,bg,j%4?1:2);
          W(107,y-33,t/100+" s",c);W(236,y-33,n(z,2)+" m",ink);W(365,y-33,n(z/4,3)+"g",c);
          u.drag(i?"last":"first",i?"第 2 シャッターの時刻":"第 1 シャッターの時刻",64+3*t,y,x=>{
            const q=snap((x-64)/3,0,120);return i?[h,m,q]:[h,q,read];
          });
        });
        // An interval camera can run at t and 2t. With an accelerating
        // chain this is different from photographing equal changes of h.
        const period=min(60,m),paired=read===2*m;
        L(143,221,423,221,dim,3);
        for(let j=0;j<=6;j++)L(143+280*j/6,215,143+280*j/6,227,steel,1.5);
        W(80,221,"t / 2t",paired?mint:dim,16);
        u.drag("interval","等間隔で連写",143+280*period/60,221,x=>{
          const t=snap((x-143)*60/280,0,60);return [h,t,2*t];
        });
        return [near(a/4,.5,.02)&&near(b/4,.75,.02),
          "以前の課題では 1 m 垂らして放し、両方のカメラに撮影時刻を設定します。"+" · a₁ = "+n(a/4,3)+"g · a₂ = "+n(b/4,3)+"g · Δt = "+n((read-m)/100)+" s",
          "下の棒は垂れた部分の割合。第 2 シャッターまでさらに同じ時間を加えると遅すぎないだろうか。"];
      }
      R(58,49,202,21,steel,dim);L(260,49,260,216,dim);
      for(const x of [65,228])R(x,70,13,146,steel,dim);
      L(65,143,228,79,steel,4);L(49,217,281,217,dim,2);
      for(let j=0;j<=16;j++)L(282,42+11*j,j%4?286:293,42+j*11,dim,1);
      L(282,42,282,42+11*h,gold,1.5);
      for(let j=0;j<=16;j++){let d=j-16+h;const x=268+11*min(0,d),y=42+11*max(0,d);C(x,y,5,d>0?gold:mint);C(x,y,2,bg)}
      W(378,81,"h = "+h/4+" m",gold);W(378,116,n((16-h)/4)+" m",mint);
      W(378,152,read?h/16+"g":"—",ink);
      u.drag("end","端を引く",268,42+h*11,(a,b)=>[snap((b-42)/11,1,15),m]);
      u.legacy("meter","加速度計を読む",read?null:()=>[h,m,1],"btn");
      u.btn("chip","加速度計を読む",read?null:()=>[h,m,1,0]);
      return [false,"L = 4 m · h = "+h/4+" m"+(read?" · a = "+h/16+"g":""),"垂れた節の数を全体の 16 で割ろう。"];
    });

  lab("friction","封が切れるか滑るか",
    "直前の滑走中の一瞬を使います。リングを斜め右上に引き、床が箱の重さの半分以上を支え、箱が等速で動くときに撮影します。重さは 10 N、μₖ＝0.4、封の耐力は 8 N です。",
    "始動時は最大静止摩擦を超え、等速では動摩擦とつり合わせる。",
    [0,0,0],[["sling",203,144],["photo"]],([f,m,c,lift],u)=>{
      if(u.final&&lift!=null){
        // A snapshot of a moving crate. Every trial starts with the
        // same non-zero speed, so friction uses the kinetic branch.
        const T=hypot(f,lift),torn=m===2,N=10-lift,r=.4*N,level=near(f,r);
        const X=v=>155+16*v,Y=v=>184-16*v,x=X(f),y=Y(lift);
        rail(211,46,333);crate(55,154,90,55,torn?red:ink);
        for(let i=0;i<=10;i++){
          L(X(i),24,X(i),184,i%5?steel:dim,1);
          L(155,Y(i),315,Y(i),i%5?steel:dim,1);
          if(i%5===0){W(X(i),198,i,dim,14);W(137,Y(i),i||"",dim,14);}
        }
        P(Array.from({length:25},(_,i)=>[X(8*sin(i*pi/48)),Y(8*cos(i*pi/48))]),red,2);
        W(284,47,"8 N",red,15);W(179,13,"Fᵧ (N)",ink,14);W(349,188,"Fₓ",mint,16);
        W(80,24,"N",blue);W(80,46,n(torn?10:N)+" N",blue);
        W(80,89,"f",red);W(80,112,n(torn?4:r)+" N",red);
        const plot=(a,b)=>[359+10*a,157-11*b];
        L(...plot(0,6),...plot(0,0),dim);L(...plot(0,0),...plot(10,0),dim);
        for(let i=1;i<=6;i++)L(355,157-11*i,363,157-11*i,dim);
        for(const [i,[a,m]]of u.prior.entries())C(...plot(a,m?4:a),6,"none",i?gold:blue,2);
        W(355,75,"f",red,16);W(459,174,"Fₓ",mint,15);camera(411,31,c);
        if(torn){P([[143,175],[155,181],[146,187],[156,194]],red,3);C(x,y,7,bg,red);}
        else{
          L(155,184,x,184,gold,1.7,true);L(x,184,x,y,gold,1.7,true);A(155,184,x,y,mint,3);
          A(55,185,55-10*r,185,red);A(100,209,100,209-6*N,blue);
          C(...plot(f,r),4,ink);C(x,y,6,bg,mint,2);
        }
        u.legacyTrace("pull","引く力",40+40*f,72,pts=>{
          const loads=pts.slice(1).map(([x])=>snap((x-40)/40,0,10));
          return [loads.at(-1),max(...loads)>8||m===2?2:1,0];
        });
        u.legacy("repair","封を貼り直す",()=>[0,0,0],"btn");
        u.drag("sling","斜めに引くリング",x,y,(X,Y)=>{
          const a=snap((X-155)/8,0,20)/2,b=snap((184-Y)/8,0,20)/2;
          return a===f&&b===lift?[f,m,c,lift]:[a,torn||hypot(a,b)>8?2:1,0,b];
        },f+" / "+lift+" N");
        u.btn("photo","撮影",torn?null:()=>[f,m,1,lift]);
        u.btn("rewind","滑走時の写真に戻す",()=>[u.prior[1][0],1,0,0]);
        return [!torn&&lift>0&&N>=5&&level&&c===1,
          "Fₓ = "+f+" N · Fᵧ = "+lift+" N · |F| = "+n(T)+" N"+(torn?" · "+"封印が破れた":" · f = "+n(r)+" N"),
          torn?"引く力が 8 N を超えました。滑走時の写真に戻し、力の矢印を短くします。":N<5?"床が支える力が半分を下回っています。リングを少し下げると、摩擦力はどう変わりますか。":level&&!lift?"水平方向は釣り合っています。リングを持ち上げて、箱の底にかかる力を減らします。":"封には引く力全体がかかります。上向きの成分は垂直抗力を減らします。右向きの成分と新しい動摩擦力を釣り合わせます。"];
      }
      if(u.final)u.archive?.("重さ 10 N の箱がまだ滑っている。μₖ＝0.4。等速になるまで引く力を下げて撮影しよう。封の限界は引き続き 8 N。");
      const r=m===1?4:m===2?0:min(f,6);
      rail(180);crate(137,121,120,57,m===2?red:ink);
      if(m===2){
        P([[207,122],[199,139],[209,144],[197,159],[202,177]],red,3);
        P([[257,141],[274,146],[264,153]],gold,2);
        C(296,146,7,bg,red);
      }else{
        R(192,123,12,53,gold,steel,1);
        L(193,147,204,147,bg,1);
        C(264,141,6,bg,dim);
        if(m)for(let j=0;j<3;j++)L(77+u.t*18,124+10*j,128,124+10*j,mint,1+j*.4);
      }
      camera(412,32,c);
      for(let j=0;j<=10;j++)L(40+40*j,53,40+40*j,59,j>8?red:dim,1.8);
      if(m!==2)A(256,141,256+10*f,141,mint);A(138,163,138-10*r,163,red);
      marks(40,440,72,10,j=>j);W(198,30,"F (N)",ink);
      // A slow pull can cross the static threshold, then return to
      // the same reading. A broken seal cannot be repaired by unloading.
      u.trace("pull","引く力",40+40*f,72,points=>{
        const loads=points.slice(1).map(([x])=>snap((x-40)/40,0,10));
        const q=loads.at(-1),peak=max(...loads);
        return [q,peak>8||m===2?2:peak>6?1:m,0];
      });
      const point=(F,M)=>[351+11*F,206-12*(M===1?4:min(F,6))];
      L(351,120,351,206,dim,1.4);L(351,206,461,206,dim,1.4);
      W(336,114,"f",red,16);W(461,224,"F",mint,16);
      for(let j=1;j<=10;j++)L(351+j*11,202,351+j*11,210,dim,1.2);
      for(let j=1;j<=6;j++)L(347,206-j*12,355,206-j*12,dim,1.2);
      for(const [i,[F,M]] of u.prior.entries())C(...point(F,M),7,"none",i?gold:blue,2);
      if(m!==2){
        const [x,y]=point(f,m);
        L(x,206,x,y,mint,1.3,true);L(x,y,351,y,red,1.3,true);C(x,y,4,ink);
      }
      u.btn("photo","撮影",m===1?()=>[f,m,1]:null);u.btn("repair","封を貼り直す",()=>[0,0,0]);
      return [m===1&&f===4&&c===1,m===2?"封印が破れた":("F = "+f+" N · f = "+r+" N"+(m?" · 滑走中":" · 静止")),m===2?"8 N を超えた。封を貼り直そう。":m?"滑っているうちに二つの力をそろえよう。":"最大静止摩擦力と同じならまだ静止できる。"];
    });

  lab("wall-friction","掲示板の荷重試験",
    "3 個目を掛け、5 N のつっかえ棒を水平から上向きに傾けます。ハンドルの 1 目盛は 1 N。仮の台を外し、滑り落ちない最小の整数の力を探します。操作すると台は元に戻ります。",
    "ハンドルの力と棒の水平成分の両方が壁を押します。棒が支えきれない重さを静止摩擦力が支えます。",
    [40,0],[["brace",251,206],["trim",204,44],["support"]],(state,u)=>{
      const [f,k,share=0,rack=0,test=0]=state;
      const former=!u.final&&!rack&&k>0;
      if(former)u.archive?.("看板は 20 N、展示品は各 5 N、μₛ＝0.5。まず挟んでから展示品を 2 個掛け、看板が滑らない最小の挟む力に調整しよう。");
      if(u.final&&!rack)u.archive?.("重さ 20 N、μₛ＝0.5 の看板に二つ掛かっています。締め付けを調節し、右のつりばかりを下げて三つ目の 5 N を徐々に板に移すか、直接掛けよう。全部掛けたときの締め付けを最小にします。滑り落ちたら立て直して掛け直します。","荷重を 5 N 増やすたび、静止に必要な最小の押し付け力は 10 N 増す。");
      const drop=k<0,v=drop?62:0;R(358,83,47,137,steel,dim);
      for(let j=0;j<10;j++){
        const y=87+j*13;
        L(359,y,403,y,bg,1.5);L(372+19*(j%2),y,372+19*(j%2),y+12,bg,1);
        L(353,y,358,y+4,dim,1.5);
      }
      const hand=rad(3*f),p=120+(f-40)*1.6;
      R(55,125,13,89,steel,dim);L(36,215,90,215,dim,5);
      C(62,118,23,bg,dim,3);C(62,118,4,gold);
      for(let i=0;i<3;i++){
        const a=hand+i*tau/3;
        L(62,118,62+22*cos(a),118+22*sin(a),gold,2.5);
      }
      L(85,118,p,118,steel,7);S(p,118,279,118,9,6,dim);
      R(278,91,9,48,steel,dim);
      crate(289,77+v,68,69,gold);
      for(let i=0;i<3;i++)C(300+22*i,148+v,4,bg,dim,1);
      if(!drop)A(286-f*2,94,286,94,mint);
      for(let i=0;i<max(0,k);i++){
        const x=291+i*22;
        R(x,151,19,32,steel,[blue,mint,violet][i]);
        L(x+5,157,x+14,157,dim,2);
      }
      if(u.final&&rack){
        // The sliding shoe compresses a 5 N strut. The vertical
        // component lifts the panel, the horizontal one adds grip.
        const theta=rad(share),normal=f+5*cos(theta),need=35-5*sin(theta);
        const limit=normal/2,x=286-70*cos(theta),y=145+70*sin(theta);
        marks(90,390,44,5,j=>40+j*10);
        for(let j=0;j<=50;j++)L(90+6*j,48,90+6*j,j%5?52:56,dim,1);
        W(44,43,f+" N",mint,16);
        u.drag("trim","ハンドルの微調整",90+6*(f-40),44,x=>{
          const next=snap(40+(x-90)/6,40,90);
          return next===f?state:[next,3,share,1];
        });
        P(Array.from({length:19},(_,i)=>[286-70*cos(rad(i*5)),145+70*sin(rad(i*5))]),dim,3);
        for(let i=0;i<=6;i++)C(286-70*cos(rad(i*15)),145+70*sin(rad(i*15)),2,ink);
        L(x,y,286,145,violet,7);
        L(x,y,286,y,blue,2,true);L(286,y,286,145,gold,2,true);
        A(x,y,286,145,violet,3);
        W(155,174,"5 N · "+share+"°",violet);
        u.drag("brace","つっかえ棒の脚",x,y,(x,y)=>{
          const angle=Math.atan2(max(0,y-145),max(0,286-x));
          const next=5*snap(angle*36/pi,0,18);
          return next===share?state:[f,3,next,1];
        });
        if(!test){
          R(292,185,61,8,blue);L(322,193,322,226,dim,8);
        }else{
          A(373,150,373,150+1.6*need,gold,3);
          A(391,150,391,150-1.6*min(need,limit),mint,3);
          L(381,150-1.6*limit,402,150-1.6*limit,ink,2,true);
        }
        C(440,118,18,test?steel:blue,dim);
        A(440,test?127:109,440,test?109:127,ink,3);
        u.tap("support",test?"台に戻す":"仮の台を外す",440,118,()=>test?[f,3,share,1]:[f,need<=limit?3:-1,share,1,1]);
        const goal=Math.ceil(2*35-hypot(5,10));
        return [test&&!drop&&f===goal,
          "N = "+n(normal,3)+" N · "+(test?"f* = "+n(need,3)+" N · fₛ max = "+n(limit,3)+" N · "+(drop?"落下":"静止"):"台で支持中"),
          "棒の上向きの成分は重さを支え、壁向きの成分は垂直抗力を増やします。水平と鉛直で試し、その中間の角度と比べます。"];
      }
      // The spring scale carries whatever part of the third exhibit
      // has not yet been transferred. Friction supplies only the load.
      const load=20+5*k+share/2;
      if(!drop){
        A(373,153,373,153+1.6*load,gold,3);
        A(390,153,390,153-1.6*load,mint,3);
        L(381,153-.8*f,401,153-.8*f,ink,1.8,true);
      }
      if(u.final&&k===2){
        const y=104+8*share;
        L(443,93,443,184,dim,2);for(let j=0;j<=10;j++)L(431,104+8*j,436,104+8*j,dim);
        // Lower the top of the gauge while the exhibit stays supported.
        S(443,y+7,443,202,6,6,gold);R(428,y-7,30,14,steel,ink);
        R(432,202,22,26,violet,ink);L(437,208,449,208,bg,2);
        W(442,75,n(5-share/2)+" N",gold,16);
        u.drag("share","はかりの負担を減らす",443,y,(_,p)=>{
          const j=snap((p-104)/8,0,10);
          return f/2<30+j/2?[f,-1]:j===10?[f,3]:j?[f,2,j]:[f,2];
        });
      }
      marks(90,390,44,5,j=>40+j*10);
      u.drag("press","押し付け力",90+6*(f-40),44,a=>{
        const q=40+5*snap((a-90)/30,0,10);
        return k<0||q/2<load?[q,-1]:rack?[q,k,0,1]:share?[q,k,share]:[q,k];
      });
      const hang=!drop&&k<3?()=>[f,f/2>=25+5*k?k+1:-1]:null;
      if(u.final)u.btn("hang","展示物を掛ける",hang);
      else{
        u.legacy("hang","展示物を掛ける",hang,"btn");
        if(!drop){
          L(446,78,446,198,dim,3);
          for(let i=0;i<=3;i++)W(420,198-40*i,i,ink,16);
          R(434,191-40*k,24,14,blue,ink);
          u.drag("rack","展示品の昇降台",446,198-40*k,(_,y)=>{
            const j=snap((198-y)/40,0,3);
            return j===k?state:[f,f/2>=20+5*j?j:-1,0,1];
          });
        }
      }
      u.btn("reset","立て直す",()=>[40,0]);
      return [k===3&&f===70,"N = "+f+" N · fₛ max = "+f/2+" N · "+(drop?"落下":"f = "+load+" N · "+k+"/3"),drop?"滑り落ちた。立て直して調整しよう。":"次の品を掛ける前に摩擦力の余裕を確保しよう。"];
    });

  // Two safe force levels are taken from the learner's own non-slip
  // run. One cam revolution lasts three seconds. Each constant-force
  // sector advances the cargo by its exact uniform-acceleration motion.
  function deliveryCam(previous,on,off){
    const a=previous[5],b=previous[6],lo=min(a,b),hi=max(a,b);
    let x=0,speed=0,seconds=0;
    const bands=Array.from({length:12},(_,i)=>{
      const high=on<=off?i>=on&&i<off:i>=on||i<off,F=high?hi:lo;
      x+=speed/4+F/128;speed+=F/16;
      if(high)seconds+=.25;
      return F;
    });
    return {bands,lo,hi,x,speed,seconds};
  }
  kit.studio.deliveryCam=deliveryCam;
  lab("stacked-block-friction","３拍の運搬",
    "直前の滑らなかった 2 段の推力を使います。カムは時計回りに 3 秒で 1 周します。外周で高出力に、内周で低出力に切り替えます。静止から 3 秒後に 10.5 m の線を 7 m/s で通過させます。高出力の区間は開始点をまたげます。",
    "一体で動く最大加速度は 0.4g です。力積で最終速度が決まり、加速の時機で 3 秒間の変位が変わります。",
    [0,0,0,0,0],[["round"],["fast",447,159],["slow",323,141],["round"]],([t,v,slip,q,m,...pulses],u)=>{
      if(u.final&&t===-1){
        const on=v,off=slip,fired=q,{bands,lo,hi,x,speed,seconds}=deliveryCam(u.prior[1],on,off);
        const center=where=>44+13*where,at=center(fired?x:0),target=center(10.5);
        rail(83,16,250);cart(at,83,mint,44);crate(at-13,31,26,22,gold);
        L(target,20,target,101,gold,1.7,true);
        W(target,11,"10.5 m",gold,15);
        L(44,95,220,95,dim,1.5);
        for(let i=0;i<=13;i++)L(center(i),91,center(i),i%5?99:103,dim);
        W(33,117,"N",ink,16);W(33,145,hi,gold,15);W(33,165,lo,blue,15);
        for(const [i,f]of bands.entries()){
          const h=5*f;
          R(49+15*i,205-h,14,h,f===hi?gold:blue);
        }
        for(let i=0;i<=3;i++)W(49+60*i,219,i+" s",ink,14);
        const point=(r,j)=>[369+r*sin(j*pi/6),114-r*cos(j*pi/6)];
        C(369,114,90,bg,dim);C(369,114,50,bg,dim);
        for(let i=0;i<12;i++){
          const color=bands[i]===hi?gold:blue;
          path(5,t=>point(69,i+t),color,12);
          L(...point(43,i),...point(95,i),ink,i%4?1:2);
        }
        W(369,11,"0",ink,16);W(369,106,seconds+" s",gold,15);W(369,125,"↑ "+hi+" N",gold,14);
        const slot=(x,y)=>((round(Math.atan2(x-369,114-y)*6/pi)%12)+12)%12;
        for(const [i,radius,key,label]of [[on,90,"fast","外周で高出力に切替"],[off,50,"slow","内周で低出力に切替"]]){
          const [x,y]=point(radius,i),up=key==="fast";
          C(x,y,9,bg,up?gold:blue,3);
          u.drag(key,label,x,y,(a,b)=>{
            const j=slot(a,b);
            return [-1,up?j:on,up?off:j,j===i?fired:0,0];
          },i/4+" s");
        }
        u.btn("round","1 周させる",()=>[-1,on,off,1,0]);
        u.legacy("limit","必要な摩擦力を予測",x=>[0,0,0,snap((x-145)/20,0,10)/2,0]);
        for(const i of [0,1,2,3])u.legacy("jet"+i,"１秒押す "+(i+1)*4+" N",()=>[1,i+1,+(i===3),0,i+1,(i+1)*4],"tap");
        return [!!fired&&speed===7&&x===10.5,"↑ "+on/4+" s · ↓ "+off/4+" s · "+(fired?"v = "+speed+" m/s · x = "+n(x,3)+" m":"Δt = "+seconds+" s"),
          fired&&speed===7&&x!==10.5?"最終速度は合っています。遠すぎる場合は高出力の区間を遅らせ、近すぎる場合は早めます。高出力の時間は変えません。":"先に高い推力の区間が何目盛りあるかを見て、次に区間全体をずらします。力積が同じとき、加速が早い場合と遅い場合のどちらが遠くまで運べますか。"];
      }
      if(u.final)u.archive?.("3 拍に必要な静止摩擦力の最大値 f* を上で予測し、毎秒の押す力を選ぼう。3 kg の板と 1 kg の荷物が滑らず 3 秒後に 7 m/s になり、予測も当たること。","加速度の上限は 0.4g。摩擦の上限を守りながら３秒間の力積をそろえる。");
      rail(120);R(113,91,176,28,steel,blue);
      L(115,93,286,93,gold,2);
      for(let i=0;i<16;i++)L(120+i*10.5,95,117+i*10.5,99,dim,1);
      crate(182-44*slip,48,51,42,gold);
      L(62,104,113,104,steel,12);
      S(68,104,103,104,5,10,gold);
      R(58,91,8,27,steel,dim,2);
      // After slip, v stores J / M, which is no longer a common speed.
      // Use the recorded sequence to mark only the pulse that broke grip.
      for(let i=0;i<3;i++){
        const x=370+i*31,F=pulses[i],c=F>15.68?red:mint;
        R(x-9,44,18,66,steel,dim);
        if(F){
          R(x-9,110-4*F,18,4*F,c);
          W(x,26,F,c,15);
        }
      }
      if(t)L(356,110-4*15.68,448,110-4*15.68,gold,1.7,true);
      if(!slip){A(293,91,293+6*v,91,mint);W(319,60,"v",mint);}
      else W(305,63,"×",red,22);
      [4,8,12,16].forEach((f,i)=>{W(91+94*i,162,f+" N");
        for(let j=0;j<=i;j++)R(86+94*i-6*i+12*j,178,10,5,[mint,blue,gold,red][i]);
        u.tap("jet"+i,"１秒押す "+f+" N",91+94*i,202,()=>t===3||slip?[1,f/4,+(f>15.68),q,f/4,f]:[t+1,v+f/4,+(f>15.68),q,max(m,f/4),...pulses,f])});
      W(82,22,"f* = "+q+" N",gold);
      L(145,22,345,22,dim);for(let j=0;j<=10;j++)L(145+20*j,17,145+20*j,27,dim);
      if(!u.final)u.legacy("limit","必要な摩擦力を予測",x=>[0,0,0,snap((x-145)/20,0,10)/2,0]);
      u.drag(u.final?"limit":"forecast","必要な摩擦力を予測",145+40*q,22,x=>{
        const next=snap((x-145)/20,0,10)/2;
        return !u.final&&next===q?[t,v,slip,q,m,...pulses]:[0,0,0,next,0];
      },q+" N");
      return [t===3&&v===7&&!slip&&q===m,"f* = "+q+" N · t = "+t+" s · v = "+(slip?"—":v)+" m/s · J = "+4*v+" N·s"+(slip?" · 滑り発生":"")+(t?" · "+pulses.join(" / ")+" N":""),slip?"滑った。次の拍で出発し直そう。":"必要な摩擦力は上の荷物の質量と共通の加速度の積。最大値を調べよう。予測を変えると最初に戻る。"];
    });

  // The left cable supports a fraction of the weight proportional
  // to the horizontal distance from the right support and vice versa.
  function fixtureLoad(prev,h,offset,m){
    const [a,b,p]=prev,W=40+20*m,H=W*(a+offset)*(b-offset)/((a+b)*h);
    const V=d=>W*(d<0?b-offset:a+offset)/(a+b);
    const limit=(40+20*p)*a*hypot(3,b)/(3*(a+b));
    return {H,V,Lt:hypot(H,V(-1)),Rt:hypot(H,V(1)),limit};
  }
  kit.studio.fixtureLoad=fixtureLoad;
  lab("two-rope-equilibrium","照明をつり上げる",
    "支点を固定し、20 N のおもりを外して 40 N の照明を動かします。左は耐力 20 N の細いロープ、右は前回の張力が上限です。各支点を内向きに引く力を 15 N にします。誤差は 0.2 N 以内です。",
    "照明が静止すると両側の水平成分は打ち消し合います。照明を寄せた側の支点がより多くの重さを支えます。",
    [4,1,0],[["ballast"],["lamp",267,121]],([a,b,m,h=3,offset],u)=>{
      if(u.final&&offset!=null){
        const x=240+36*offset,y=47+36*h;
        const {H,Lt,Rt,limit,V}=fixtureLoad(u.prior[0],h,offset,m);
        R(161,31,158,16,steel,dim);L(186,47,x,y,mint,2);L(294,47,x,y,gold,4);
        C(186,47,5,mint);C(294,47,6,gold);
        L(240,47,240,182,dim,1,true);
        for(let i=-9;i<=9;i++)L(240+4.5*i,34,240+4.5*i,i%4?40:45,dim,1);
        for(const d of [-1,1]){
          const a=d<0?Lt:Rt,b=d<0?20:limit,col=d<0?mint:gold;
          const X=d<0?34:446,M=d<0?80:400,Z=X-1.9*d*H;
          W(M,28,n(a,2)+" N",a>b+1e-9?red:col);
          R(M-43,46,86,8,steel);R(M-43,46,min(a/b,1)*86,8,a>b+1e-9?red:col);
          L(X-28.5*d,68,X-28.5*d,91,ink,2);
          A(X,80,Z,80,blue,2);A(Z,80,Z,80+1.9*V(d),dim,2);A(X,80,Z,80+1.9*V(d),col,2);
        }
        C(x,y,5,steel,dim);C(x,y+25,12,gold);
        P([[x-7,y+7],[x+7,y+7],[x+29,y+28],[x-29,y+28]],gold,2,steel,true);
        if(m)R(x-14,y+40,28,13,steel,blue);
        W(80,197,"h = "+h+" m",ink);
        W(400,185,m?"−20 N":"+20 N",blue);
        u.tap("ballast","おもりを着脱",400,214,()=>[a,b,1-m,h,offset]);
        u.legacy("sag","照明の上下",(_,p)=>[a,b,m,snap((p-67)/3.6,7,36)/10]);
        u.drag("lamp","照明を移動",x,y+20,(p,q)=>[a,b,m,snap((q-67)/3.6,7,36)/10,snap((p-240)/4.5,-9,9)/8],offset+" / "+h+" m");
        return [!m&&Lt<=20+1e-9&&Rt<=limit+1e-9&&near(H,15,.2),"H = "+n(H,2)+" N · Tₗ = "+n(Lt,2)+" N · Tᵣ = "+n(Rt,2)+" N","水平成分が同じでも、支える重さは異なります。まず強いロープの側に寄せ、それから高さを変えます。青い水平矢印が白線に届くと 15 N です。"];
      }
      if(u.final){
        u.archive?.("間隔 3 m の取付点を保ち、20 N の重りを外します。40 N のランプを上下させ、各取付点で内向きの水平な力を 15 N にしよう。許容差は 0.2 N です。力計は張力全体を示します。","左右の鉛直成分は各 20 N。水平成分は打ち消し合うので取り付け点は左右対称になる。");
        const y=47+36*h,total=40+20*m,T=total*hypot(h,a)/(2*h);
        R(43,34,394,16,steel,dim);
        L(43,40,437,40,bg,2);
        for(const sign of [-1,1]){
          const x=240+sign*36*a;
          const c=sign>0?gold:mint;
          C(x,47,6,c);L(x,47,240,y,c,3);
          // At the ceiling the string pulls towards the centre.
          const X=240+143*sign,base=115;
          const dx=-sign*.93*total*a/(2*h),dy=.93*total/2;
          A(X,base,X+dx,base,blue,2.3);
          A(X+dx,base,X+dx,base+dy,dim,1.7);
          A(X,base,X+dx,base+dy,c,2.7);
          W(240+sign*143,93,n(T)+" N",ink);
        }
        L(240,47,240,y,dim,1,true);
        for(let j=1;j<=7;j++)L(227,47+18*j,233,47+18*j,dim,1);
        C(240,y,5,steel,dim);
        C(240,y+28,12,gold);
        P([[233,y+7],[247,y+7],[269,y+28],[211,y+28]],gold,2,steel,true);
        for(const d of [-1,1])L(240+30*d,y+33,240+42*d,y+39,gold,1.5);
        if(m)R(226,y+40,28,13,steel,blue);
        W(84,177,"h = "+h+" m",ink);W(380,184,m?"−20 N":"+20 N",blue);
        u.drag("sag","照明の上下",240,y+20,(_,p)=>[a,b,m,snap((p-67)/3.6,7,36)/10],h+" m");
        u.tap("ballast","おもりを着脱",380,213,()=>[a,b,1-m,h]);
        return [!m&&near(total*a/(2*h),15,.2),"h = "+h+" m · Tₗ = Tᵣ = "+n(T)+" N",
          "取付点を下に引く成分はランプの重さの半分です。青い水平矢印と鉛直成分で直角三角形を作ると、斜辺の長さはどれだけでしょうか。"];
      }
      const total=40+20*m,l=total*b*hypot(3,a)/(3*(a+b)),r=total*a*hypot(3,b)/(3*(a+b));
      R(24,35,432,18,steel,dim);L(25,46,455,46,bg,3);
      for(let j=0;j<=40;j++)L(40+10*j,35,40+10*j,j%4?39:43,dim,1);L(240,47,240,167,dim,1,true);
      for(let i=0;i<2;i++){
        const d=i?1:-1,x=240+40*d*(i?b:a);
        L(x,47,240,167,i?gold:mint,3);u.drag(i?"right":"left",i?"右の固定点":"左の固定点",x,47,p=>{const h=snap((p-240)*d/10,2,20)/4;return i?[a,h,m]:[h,b,m]});
        W(240+140*d,149,(i?b:a)+" m",i?gold:mint);
      }
      P([[229,167],[251,167],[267,180],[213,180]],gold,2,steel,true);C(240,189,20,gold);
      for(const d of [-1,1])L(240+25*d,192,240+36*d,197,gold,1.5);W(240,190,total+" N",bg,14);
      if(m)R(229,209,22,15,steel,blue);
      W(357,207,"20 N",blue);
      u.tap("ballast","おもりを着脱",307,207,()=>[a,b,1-m]);
      return [!m&&near(l,25,.2)&&near(r,25,.2),total+" N · Tₗ = "+n(l)+" N · Tᵣ = "+n(r)+" N","張力をそろえてから、両方の固定点の間隔を変えよう。"];
    });

  lab("conveyor-friction","2 本のコンベヤーで荷物を受け渡す",
    "箱は先ほどの同期速度で青いベルトに移ります。ベルトは 2 m/s、滑る間の加速度の大きさは 1 m/s²。摩擦の向きを選び、下側を左に引いて擦れ跡が伸びなくなった瞬間で止め、白線から測って跡の端に磁石を置きます。",
    "地上から見ると、箱は減速し、ベルトは等速で進みます。2 つの変位の差がこすれた跡の長さです。箱とベルトの速度が一致すると、跡はもう伸びません。",
    [0,0,0],[["backward"],["return",252,209],["scratch",296,147]],(state,u)=>{
      const [i,d,w,s=3]=state;
      if(u.final){
        // Ground-fixed gate at s. Show the instant the crate crosses it.
        // The white line on the moving belt was beneath the crate at t = 0.
        const t=s<=6?4-sqrt(16-2*s):2+(s-6)/2;
        const v=4-min(2,t),x=104+32*s,zero=104+64*t,tag=zero+32*w;
        const belt=2*t,offset=t-2,slip=h=>h<2?2*h-h*h/2:2;
        R(16,111,448,64,"#193654",blue,13);
        for(let j=-12;j<=14;j++){
          const p=zero+32*j;
          if(p<22||p>458)continue;
          L(p,114,p,169,steel,2);
          if(abs(j)<=3)L(p,159,p,169,blue,2);
        }
        for(const z of [30,450])for(const y of [124,161])C(z,y,5,bg,dim,1.2);
        for(let j=0;j<10;j++)A(39+j*41,124,61+j*41,124,blue,1.7);
        // Survey marks are fixed to the floor; the magnetic marker rides the belt.
        L(98,40,435,40,dim,3);
        for(let m=0;m<=10;m++){
          const X=104+32*m;
          L(X,39,X,m%2?34:31,ink,1.5);
          if(!(m%2))W(X,15,m,dim,14);
        }
        W(54,31,"x / m",ink,15);
        const cyan=violet;
        R(x-17,36,34,10,steel,cyan,3);R(x-9,46,18,16,steel,cyan,2);
        R(x-27,73,54,37,steel,mint,3);
        L(x-19,75,x-19,108,dim);L(x+19,75,x+19,108,dim);
        W(x,91,n(v,2)+"",ink,15);W(54,106,"m/s",ink,15);
        L(zero,111,zero,177,ink,2);
        L(zero,137,x,137,mint,4);
        R(tag-11,141,22,13,gold,bg,2);
        L(x,53,x,74,cyan,1.9,true);L(x,110,x,164,cyan,2,true);
        C(x,166,4.5,ink,bg,1.5);
        // Pulling the return run left moves the upper belt right.
        // Side-by-side rubbings are one metre of belt travel apart.
        W(53,182,"f₀",gold,16);W(429,182,"f₀",gold,16);
        for(const j of [-1,0,1]){
          const h=t+.5*j,y=49+17*(j+1);
          W(21,y,j<0?"−":j?"+" :"t",dim,14);
          L(40,y,80,y,steel,2);
          if(h>=0)L(40,y,40+19*slip(h),y,j?dim:mint,j?3:5);
        }
        W(240,187,"←   "+n(belt,3)+" m",blue,15);
        R(138,201,250,16,steel,blue);
        for(let i=0;i<=7;i++)L(380-32*i,203,380-32*i,214,dim,1.5);
        const drive=380-32*belt;
        u.drag("return","戻り側のベルトを引く",drive,209,X=>{
          if(abs(X-drive)<.6)return state;
          const p=snap((380-X)/8,2,28)/8;
          return [i,d,w,p<=2?4*p-p*p/2:2+2*p];
        });
        for(const sign of [-1,1]){
          const a=240+sign*190;
          A(240+sign*145,209,a,209,d===sign?gold:dim,d===sign?4:2);
          u.tap(sign<0?"backward":"forward",sign<0?"摩擦力は左向き":"摩擦力は右向き",a,209,()=>[i,sign,w,s]);
        }
        u.legacy("scanner","地上の光ゲート",x=>[i,d,w,snap((x-104)/8,4,36)/4]);
        u.drag("scratch","ベルトの磁石",tag,147,x=>[i,d,snap((x-zero)/8,-12,12)/4,s]);
        const hint=d!==-1?"乗った直後、箱はベルトに対してどちらに滑りますか？ 動摩擦力はその速度差を小さくする向きに働きます。":
          offset>0?"跡が同じ長さなら、箱は同期してからしばらく進んでいます。下側を右に戻し、最初に伸びが止まる瞬間を探します。":
          "下側が左に動いた目盛と同じだけ上側は右に動きます。白線は最初の接触位置です。前、今、次の擦れ跡を比べ、伸びが止まった瞬間を探します。";
        return [d===-1&&s===6&&near(tag,x,1),
          "x = "+n(s,3)+" m · t = "+n(t,3)+" s · v = "+n(v,3)+" m/s · Δx = "+w+" m · f₀ "+(d<0?"←":d>0?"→":"—"),hint];
      }
      for(let j=0;j<2;j++){
        const p=133+211*j;R(p-97,139,194,34,steel,j?blue:mint,17);
        for(const x of [p-80,p+80]){
          C(x,156,12,bg,dim);C(x,156,4,j?blue:mint);
          for(let i=0;i<3;i++){
            const a=u.t*tau*(j?1:2)+i*tau/3;
            L(x,156,x+10*cos(a),156+10*sin(a),dim,1.3);
          }
        }
        for(let i=0;i<7;i++){
          const X=p-66+((i+(j?1:2)*u.t*4)%7)*19;
          L(X,140,X+1,146,dim,1.2);
        }
        A(p-50,155,p-50+(j?45:90),155,ink);
        W(p,199,(j?2:4)+" m/s");
      }
      const p=133,v=1;
      R(p-30,96,60,42,steel,gold);W(p,117,v+" m/s");
      A(p,67,p+60*d,67,gold);
      u.drag("force","摩擦力の矢印",p+60*d,67,x=>[i,snap((x-p)/60,-1,1),w]);
      L(176,24,304,24,dim);for(let j=-4;j<=4;j++)L(240+16*j,20,240+16*j,28,dim);
      W(99,24,"Δv = "+w+" m/s");W(356,24,"+ →",mint);
      u.drag("change","速度変化を予測",240+16*w,24,x=>[i,d,snap((x-240)/16,-4,4)]);
      return [false,"v = "+v+" m/s · Δv = "+w+" m/s · f "+(d<0?"←":d>0?"→":"—"),"速度差が縮む向きに矢印を置こう。速度変化はベルトの速度から箱の元の速度を引いた値。"];
    });

  lab("atwood","慣性をもつ滑車に交換",
    "両方の皿を残し、半径 0.20 m、慣性モーメント 0.16 kg·m² の滑車に交換します。矢印で張力を予測し、縁で配分も変えられます。軸を押して、糸が滑らず両皿と縁が同じ加速度で動けるかを検証します。",
    "理想滑車では両側の張力が等しくなります。滑車自体に慣性モーメントがあると、張力の差に半径を掛けたものが回転のトルクになります。両皿の加速度の大きさが同じでも、張力は等しいとは限りません。",
    [4,0],[["leftT",142,107],["rightT",338,67],["check"]],(state,u)=>{
      const [a,m,l=0,r=0,read=0]=state;
      const former=!u.final&&!l&&a!==4;
      if(former)u.archive?.("理想滑車の両側の合計は 8 kg、1 回に 1 kg 動かせます。両方におもりを残して右の下降加速度が最大になる配分を探し、張力を記録します。",null,"aₗ は左皿の下向きが正。右皿が最も速く加速するときの符号に注目しよう。");
      if(u.final&&!m)u.archive?.("おもりの配分はそのまま、半径 0.20 m、慣性モーメント 0.16 kg·m² の滑車に交換します。糸は滑りません。矢印で張力を予想し、外輪で張力の合計を保ったまま配分を変えられます。右は 0.5g で下降、左は同じ加速度で上昇し、トルクも滑車の運動に合わせよう。");
      if(u.final){
        const left=l*.98,right=r*.98,uL=left/(a*g)-1,uR=1-right/((8-a)*g);
        const twist=.2*(right-left),needed=.16*(.5*g/.2);
        R(234,9,12,66,steel,dim);
        L(195,10,285,10,dim,4);
        disc(240,75,57,blue);L(183,75,183,192,ink);L(297,75,297,192,ink);
        C(240,75,47,"none",gold,5);
        const total=l+r,room=min(total,100-total);
        if(room>=10){
          // A common force sets the sum, while an equal and opposite
          // transfer changes only the difference and hence the torque.
          const angle=1.23*(r-l)/room,p=t=>[240+45*sin(t),75-45*cos(t)];
          for(let j=-4;j<=4;j++){
            const t=j*1.23/4,[x,y]=p(t);
            L(x,y,x-7*sin(t),y+7*cos(t),ink,1.5);
          }
          L(240,75,...p(angle),gold,3.5);
          u.drag("rim","張力の和を保ちトルクを変える",...p(angle),(x,y)=>{
            const q=trim(Math.atan2(x-240,75-y)/1.23,-1,1);
            if(m){
              const [X,Y]=p(angle);
              if(hypot(x-X,y-Y)<.78)return state;
              // A carried ideal tension may sit half a notch from the
              // 1/6-weight grid. Keep that remainder on the same side
              // when only one arrow has moved. Never round the sum.
              const units=round(1.2*total),odd=units%2&&round(1.2*r)%2;
              const lo=Math.ceil((max(0,units-60)-odd)/2),hi=Math.floor((min(60,units)-odd)/2);
              const j=2*snap(.3*(total+q*room)-odd/2,lo,hi)+odd;
              return j===round(1.2*r)?state:[a,m,(units-j)*5/6,j*5/6];
            }
            const j=snap((total+q*room)/2,max(0,total-50),min(50,total));
            return [a,m,total-j,j];
          });
        }
        for(const [i,value] of [l,r].entries()){
          const x=i?297:183,b=i?338:142,y=187-3*value;
          R(x-19,162,38,30,steel,i?gold:mint);
          for(let j=0;j<(i?8-a:a);j++)L(x-12,166+3*j,x+12,166+3*j,i?gold:mint,1.5);
          P([[x,142],[x-18,162],[x+18,162],[x,142]],dim,1.4);
          for(let j=0;j<=10;j++)L(b-8,187-15*j,b+8,187-15*j,steel,1);W(x,213,(i?8-a:a)+" kg");
          A(b,187,b,y,i?gold:mint,4);
          W(i?404:74,99,n(.98*value)+" N",i?gold:mint,15);
          if(!m||read)W(i?404:74,134,n(i?uR:uL,3)+" g",blue,15);
          u.drag(i?"rightT":"leftT",i?"右皿の張力予測":"左皿の張力予測",b,y,(_,q)=>{
            if(m&&abs(q-y)<1)return state;
            const z=m?snap((187-q)/5,0,30)*5/3:snap((187-q)/3,0,50);
            if(z===value)return state;
            return i?[a,m,l,z]:[a,m,z,r];
          });
        }
        if(m){
          const wheel=twist*.2/(.16*g);
          const same=near(uL,uR)&&near(uL,wheel);
          C(240,75,10,read?(same?mint:red):blue,bg);
          u.tap("check","糸の拘束条件を確かめる",240,75,()=>[a,m,l,r,1]);
          W(240,148,"Rα",gold,15);
          W(240,168,read?n(wheel,3)+" g":"—",gold,15);
          return [read&&same,"Tₗ / Tᵣ = "+n(left)+" / "+n(right)+" N · "+(read?"aₗ↑ / aᵣ↓ / Rα = "+[uL,uR,wheel].map(x=>n(x,3)).join(" / ")+" g":"τ = "+n(twist)+" N·m"),
            near(uL,uR)?"左右の加速度は一致しました。張力の差と半径の積で、滑車の縁も同じ加速度になりますか。":"各皿の重力と予測した張力の差を質量で割ります。糸に沿った両皿の加速度は等しくなります。"];
        }
        return [near(uL,.5,.01)&&near(uR,.5,.01)&&near(twist,needed,.1),
          "aₗ ↑ = "+n(uL,3)+"g · aᵣ ↓ = "+n(uR,3)+"g · τ = "+n(twist)+" N·m",
          near(uL,uR,.01)?"両側の加速度が同じでも、滑車の回転は追いつきますか。右の張力から左を引き、半径を掛けて Iα と比べよう。":"各皿の重力と張力を比べ、合計トルクを確認します。滑車の角加速度はひもの加速度を半径で割った値です。"];
      }
      L(183,9,297,9,dim,4);R(233,9,14,55,steel);
      disc(240,67,48);
      for(let i=0;i<2;i++){
        const x=i?288:192,h=i?8-a:a;L(x,67,x,194,ink);R(x-40,187,80,9,steel,dim);
        P([[x-39,187],[x,100],[x+39,187]],dim,1.6);
        C(x,102,3,ink);
        for(let j=0;j<h;j++)R(x-23,176-10*j,46,9,i?gold:mint);
        W(x,216,h+" kg");W(i?387:93,66,h===4?"—":h>4?"↓":"↑",h>4?gold:mint);
        u.legacy(i?"r":"l",i?"右皿へ":"左皿へ",()=>[trim(a+(i?-1:1),1,7),0],"tap");
        u.drag(i?"pileR":"pileL",i?"右皿のおもり":"左皿のおもり",x,185-10*h,(_,y)=>{
          const mass=snap((185-y)/10,1,7);
          if(mass===h)return state;
          return former?[i?8-mass:mass,0]:[i?8-mass:mass,m,1];
        });
      }
      const ref=m?m*(8-m)*g/4:null;
      W(82,117,"T₀ / N",dim,15);W(82,139,m?n(ref):"—",blue);
      W(397,117,"T / N",dim,15);W(397,139,n(a*(8-a)*g/4),mint);
      C(240,67,10,m?mint:blue,bg);
      u.tap("store","左が重いときの張力を記録",240,67,!former&&a>4?()=>[a,a,1]:null);
      return [false,"aₗ = "+(a-4)/4+"g · T = "+n(a*(8-a)*9.8/4)+" N","左の下向きを正とする。質量差を合計で割ると a/g になる。"];
    });

  lab("newton3","２台の反動を撮る",
    "カメラを動かさず、強いばねに交換します。左から右へ右車の力を三角形で描きます。中心線から最も遠い点が力のピークです。分離後の撮影時刻を決めて試し撮りし、前の写真と同じ車の位置を再現します。",
    "同じ瞬間に 2 台が受ける力は、大きさが等しく逆向きで、ピークの時刻も一致します。力と時間のグラフの符号付き面積が力積です。同じ大きさの力積なら、同じ時間では軽い台車の方が遠くまで進みます。",
    [3,7,0],[["trace",214,29,334,65],["delay",202,220],["fire"]],(state,u)=>{
      const [a,b,f,i=6,F=10,delay,drawn=0]=state;
      if(u.final&&delay==null)u.archive?.("2 台の質量は変えずに強いばねに交換します。右を正とすると、左の台車に働く力は幅 0.40 s の三角波で、0.15 s に −40 N です。右の台車の力の頂点を動かし、カメラの連結棒をずらして、離れて 2 秒後の両車の中心を撮影してください。");
      // Both stations measure from the respective centre at separation.
      // The force prediction never drives the actual carts.
      const final=u.final,xL=204-14*a,xR=276+14*b,t0=min(a/2,b);
      const timed=final&&delay!=null,run=final?f*(timed?2*delay:4):t0,p=204-28*run,q=276+14*run;
      const y=final?200:157;
      rail(y,22,458);
      if(!final){
        W(124,20,"tₗ = "+n(a/2)+" s",mint);
        W(356,20,"tᵣ = "+n(b)+" s",gold);
        R(56,41,156,7,steel,dim,1);R(268,41,156,7,steel,dim,1);
        marks(64,204,181,5,j=>10-2*j);marks(276,416,181,5,j=>2*j);
        W(240,205,"m",dim,15);
        for(const [d,x] of [[-1,xL],[1,xR]]){
          const lit=d<0?t0===a/2:t0===b;
          L(x,48,x,57,dim,5);L(x,87,x,155,lit?mint:red,1.6,true);
          R(x-21,56,42,28,steel,dim);R(x-15,83,30,6,bg,dim,1);
          C(x,70,10,bg,dim);C(x,70,6,blue);C(x+15,62,3,lit?mint:red);
          const move=X=>{
            const v=snap((X-(d<0?204:276))*d/14,1,10);
            return d>0?[a,v,0]:[v,b,0];
          };
          const label=d>0?"右カメラ":"左カメラ";
          u.legacy(d>0?"camR":"camL",label,move);
          u.drag(d>0?"stationR":"stationL",label,x,70,X=>abs(X-x)<7?state:[...move(X),6,10,1]);
        }
        for(const [start,end,c] of [[204,p,mint],[276,q,gold]]){
          L(start,111,start,157,dim,1,true);
          A(start,112,end,112,c,2);
        }
      }else{
        const X=142+24*i,Y=65-.9*F;
        R(139,12,199,105,"#132739",steel,5);
        for(let j=0;j<=8;j++)L(142+24*j,18,142+24*j,110,steel,1);
        for(let m=-5;m<=5;m++)L(142,65+9*m,334,65+9*m,m?steel:dim,m?1:1.7);
        P([[142,65],[214,101],[334,65]],mint,2.6,"#184344",true);
        if(!timed||drawn)P([[142,65],[X,Y],[334,65]],gold,3);
        if(f){
          L(142,65,214,29,ink,2,true);L(214,29,334,65,ink,2,true);
          C(214,29,4,ink);
        }
        W(67,28,"Fₗ",mint);W(67,55,"−40 N",mint,16);W(67,83,"0.15 s",ink);
        W(411,28,"Fᵣ",gold);W(411,55,timed&&!drawn?"—":(F>0?"+":"")+F+" N",gold,16);
        if(!timed||drawn)W(411,83,n(i/20)+" s",ink);
        L(xL,138,xR,138,mint,5);
        for(const [x,spot] of [[xL,p],[xR,q]]){
          R(x-17,124,34,25,steel,dim,3);C(x,137,7,bg,blue);
          R(x-8,148,16,4,bg,dim,1);
          L(x,153,x,199,f?(spot===x?mint:red):dim,1.6,true);
        }
        if(timed){
          W(55,222,a+" m",mint);W(423,222,b+" m",gold);
          L(112,220,352,220,dim,2);
          for(let j=0;j<=24;j++)L(112+10*j,216,112+10*j,j%5===4?229:224,dim,1);
          W(66,101,delay.toFixed(1)+" s",gold,16);
        }else{
          W(128,222,a+" m",mint);W(353,222,b+" m",gold);
        }
        if(!f)S(228,179,252,179,5,6,gold);
        for(const [start,end,c] of [[204,p,mint],[276,q,gold]])if(f){
          L(start,164,start,205,dim,1,true);
          A(start,165,end,165,c,2);
        }
        const peak=(x,y)=>[a,b,0,snap((x-142)/24,1,7),10*snap((65-y)/9,-5,5)];
        if(timed){
          // A triangular recording needs just one crest. A straight stroke
          // to that crest and back works with a keyboard or a quick swipe.
          u.trace("trace","右の車が受ける力を描く",142,65,points=>{
            const top=points.reduce((p,q)=>abs(q[1]-65)>abs(p[1]-65)?q:p);
            const full=points.some(([x])=>x>=321);
            return [...peak(...top),delay,+full];
          });
          u.drag("delay","撮影までの時間",102+100*delay,220,X=>{
            const next=snap((X-102)/10,1,25)/10;
            return next===delay?state:[a,b,0,i,F,next,drawn];
          });
          u.tap("fire","ばねを放して撮影",240,180,drawn&&!f?()=>[a,b,1,i,F,delay,1]:null);
          u.legacy("reaction","右の台車の力のピーク",peak);
        }else{
        u.drag("reaction","右の台車の力のピーク",X,Y,peak);
        u.drag("rig","カメラの固定棒",240+7*(b-a),138,x=>{
          const l=snap((240-x)/14+6,2,10);return [l,12-l,0,i,F];
        });
        u.tap("spring","ばねを放す",240,180,f?null:()=>[a,b,1,i,F]);
        }
      }
      cart(p,y,mint,48);cart(q,y,gold,48);
      W(p,y-20,"2 kg",ink,15);W(q,y-20,"? kg",ink,15);
      if(!final)return [false,"dₗ = "+a+" m · dᵣ = "+b+" m · tₗ = "+n(a/2)+" s · tᵣ = "+b+" s","先にランプが点いた側の台車が、先にカメラの下へ来ています。"];
      const pulse=i===3&&F===40;
      if(timed)return [f&&drawn&&pulse&&p===xL&&q===xR,
        (drawn?"Jᵣ = "+n(.2*F)+" N·s":"Jᵣ = —")+" · t = "+delay+" s · "+(f?"Δdₗ / Δdᵣ = "+n(4*delay-a)+" / "+n(2*delay-b)+" m":"dₗ / dᵣ = "+a+" / "+b+" m"),
        f&&!pulse?"白い破線は右の台車の実測値です。力積に加えて、同じ瞬間に 2 台が受ける力も比べてください。":"力のピークは同時で、大きさは等しく向きは逆です。横は 1 目盛 0.05 s、縦は 10 N。力積を比べ、速さが 2 倍なら撮影まで何秒待つかを考えます。"];
      return [!!f&&pulse&&a===8&&b===4,
        "予測 Fᵣ = "+F+" N @ "+n(i/20)+" s · Jᵣ = "+n(.2*F)+" N·s · dₗ = "+a+" m · dᵣ = "+b+" m"+(f&&!pulse?" · 実測 +40 N @ 0.15 s":""),
        f&&!pulse?"白い破線は右の台車の実測値です。力積に加えて、同じ瞬間に 2 台が受ける力も比べてください。":
        "緑は左の台車に働く力、オレンジは右の台車の予測です。横 1 目盛りは 0.05 s、三角形の面積は力積です。2 台を同時に撮ったときの距離の比で 12 m を分けてみてください。"];
    });

  lab("torque-equilibrium","時計塔の三つのおもり",
    "おもりは動かしません。主支点を +1 m に残し、左に補助の支えを置きます。ポンプで支持力の合計を決め、レバーで一部を補助側に分けます。補助の位置を変え、棒の並進と回転を両方止めます。",
    "支持力の合計は全重量とつり合い、その合力の作用線は重心を通ります。補助の支えを遠くすると同じモーメントに必要な力は小さくなります。",
    [-3,5,0],[["jack",240,171],["pump",436,156],["transfer",140,210]],(state,u)=>{
      const [a,b,s,F=3,aux,part=0]=state;
      if(u.final&&aux==null)u.archive?.("重りは −4、−1、+3 m に固定します。支えを直接動かしたり、右下で油圧を変えたり、格子で両方を調整したりできます。固定具を外しても棒が回転も上下動もしないようにしよう。上向きと反時計回りが正です。","支点を全体の重心に合わせ、上向きの力で 3 個のおもりの重さの合計を支える必要があります。力のモーメントの和がゼロでも、それだけでは静止するとは限りません。");
      const m=n(4-2*a-3*b+6*s),pivot=240+s*38;
      if(u.final&&aux!=null){
        const x=240+38*aux,share=part/12,left=F*share,right=F-left;
        const torque=n(m-left*(s-aux));
        R(31,90,418,10,steel,dim);
        for(let j=-5;j<=5;j++){
          const X=240+38*j;
          W(X,79,j,dim,14);L(X,90,X,96,ink,1.2);
        }
        for(const [p,w,c]of [[-4,1,blue],[a,2,mint],[b,3,violet]]){
          const X=240+38*p;
          L(X,54,X,91,c,2);
          R(X-22,27,44,28,steel,c);W(X,41,w+" N",ink,15);
          A(X,54,X,54+6*w,c,2);
        }
        for(const [X,v,c]of [[x,left,blue],[pivot,right,gold]]){
          P([[X,100],[X-13,114],[X+13,114]],c,2,steel,true);
          L(X,115,X,143,steel,9);
          if(v)A(X,142,X,142-4*v,c,3);
        }
        if(torque)W(250,39,torque>0?"↺":"↻",red,18);
        W(103,12,"Fₗ "+n(left,3)+" N",blue,15);W(374,12,"Fᵣ "+n(right,3)+" N",gold,15);
        // The second support travels on a magnified rail. Splitting
        // the flow changes the torque, never the total vertical force.
        L(72,171,324,171,dim,3);
        for(let i=0;i<=6;i++){
          const X=72+42*i;
          L(X,166,X,176,ink,1.5);if(!(i%2))W(X,153,-3+i/2,dim,14);
        }
        const grip=324+84*aux,cut=77+21*part;
        L(grip,169,x,141,blue,2,true);
        u.drag("jack","補助の支えの拡大目盛",grip,171,X=>[a,b,s,F,snap((X-324)/42,-6,0)/2,part]);
        L(77,210,cut,210,blue,9);L(cut,210,329,210,gold,9);
        for(let j=0;j<=12;j++)L(77+21*j,201,77+21*j,219,dim,1);
        W(39,210,"Fₗ",blue);W(360,210,"Fᵣ",gold);
        u.drag("transfer","支持力の配分レバー",cut,210,X=>[a,b,s,F,aux,snap((X-77)/21,0,12)]);
        const height=216-10*F;
        L(436,116,436,216,steel,10);
        for(let j=0;j<=10;j++)L(421,116+10*j,429,116+10*j,dim,1.5);
        W(432,53,F+" N",ink,16);
        u.drag("pump","合計を調整するポンプ",436,height,(_,y)=>[a,b,s,snap((216-y)/10,0,10),aux,part]);
        u.legacy("bearing","油圧支柱のレバー",(x,y)=>[a,b,snap((x-240)/8.4,-20,20)/10,snap((220-y)/8,0,10)]);
        return [near(torque,0)&&F===6&&left>0&&right>0,"xₗ = "+aux+" m · ΣF = "+(F-6)+" N · Στ = "+torque+" N·m","まず全重量を支えます。前の支点のまわりで、補助の支えが元のモーメントを打ち消します。距離が 2 倍なら必要な力はどう変わりますか。"];
      }
      if(u.final){
        // The same joystick controls the position and pressure of an ideal
        // hydraulic support. All readings exclude the removable bench clamps.
        R(36,42,408,10,steel,dim);
        for(let j=0;j<=10;j++)L(50+38*j,43,50+38*j,49,ink,1.4);
        R(pivot-8,72,16,27,steel,dim,3);
        R(pivot-17,97,34,6,steel,dim);
        P([[pivot,53],[pivot-18,75],[pivot+18,75]],gold,2,steel,true);
        A(pivot,41,pivot,41-3.7*F,gold,3);
        W(84,19,"x₀ = "+s+" m",blue,16);W(395,19,"F = "+F+" N",gold,16);
        for(const [p,w,c] of [[-4,1,blue],[a,2,mint],[b,3,violet]]){
          const x=240+38*p;
          L(x,45,x,67,c,2);C(x,52,4,bg,c,1.3);
          R(x-19,66,38,26,steel,c,3);W(x,79,w+" N",ink,15);
          A(x,92,x,92+8*w,c,2);
        }
        const X=240+84*s,Y=220-8*F;
        R(67,134,346,91,"#163047",steel,5);
        for(let j=0;j<=10;j++)L(72,140+8*j,408,140+8*j,j%5?steel:dim,1);
        for(let j=-20;j<=20;j++)L(240+8.4*j,j%5?214:140,240+8.4*j,220,j%10?steel:dim,1);
        for(let i=-2;i<=2;i++)W(240+84*i,116,i>0?"+"+i:i,dim,15);
        for(let i=0;i<=10;i+=5)W(34,220-8*i,i+" N",ink,14);
        L(447,140,447,220,gold,4);for(let j=0;j<=10;j++)L(438,140+8*j,456,140+8*j,dim,1);
        L(X,140,X,220,blue,2);L(72,Y,408,Y,gold,2);
        u.drag("bearing","油圧支柱のレバー",X,Y,(x,y)=>[a,b,snap((x-240)/8.4,-20,20)/10,snap((220-y)/8,0,10)]);
        u.drag("carriage","油圧支点の移動",pivot,48,x=>[a,b,snap((x-240)/3.8,-20,20)/10,F]);
        u.drag("piston","支点を固定し油圧調整",447,Y,(_,y)=>[a,b,s,snap((220-y)/8,0,10)]);
        const hint=F!==6?"まず上下の力を考えます。固定具を外したとき、支柱はどれだけの重さを支えますか？ 支える力の大きさは、支点まわりの力のモーメントに影響しますか？":
          "上下の力はつり合いました。支点から各おもりまでの距離を測り、支柱をどちらにずらすと力のモーメントの和がゼロに近づくか調べてください。下の小目盛りは 0.1 m です。";
        return [near(m,0)&&F===6,"x₀ = "+s+" m · F = "+F+" N · ΣF = "+(F-6)+" N · Στ = "+m+" N·m",hint];
      }
      marks(50,430,36,10,i=>i-5);R(36,81,408,10,steel,dim);
      for(let j=0;j<=10;j++)L(50+38*j,82,50+38*j,89,ink,1.6);
      L(68,129,412,129,steel,4);
      R(pivot-24,121,48,11,steel,gold);
      P([[pivot,92],[pivot-20,122],[pivot+20,122]],gold,2,steel,true);
      C(pivot,91,5,bg,gold,1.6);
      if(m)W(pivot,14,m>0?"↺":"↻",m>0?mint:red,19);
      if(s===1&&aux==null){
        u.archive?.("棒の重さは無視し、1 目盛りは 1 m です。1 N のおもりは −4 に固定し、2 N と 3 N のフックは動かせます。支点を +1 に移し、2 つのフックを支点から等距離にして、力のモーメントの和を反時計回りに 3 N·m にしてください。",null,"三角をタップして支点を切り替え、三つの荷重の腕を新しい支点から測ろう。");
        u.tap("pivot","支点を移動",pivot,119,()=>[a,b,0]);
      }else{
        if(s===0||s===1)u.legacy("pivot","支点を移動",()=>[a,b,1-s],"tap");
        // All three lever arms change together on the carriage.
        L(164,129,316,129,dim,3);
        for(let i=-4;i<=4;i++)L(240+19*i,129,240+19*i,i%2?134:139,dim,1.5);
        W(82,14,"τ₁ = "+(s+4)+" N·m",blue,15);
        W(397,14,"Στ = "+m+" N·m",ink,15);
        u.drag("shoe","レールに沿って支点を移動",pivot,124,x=>{
          const p=snap((x-240)/19,-4,4)/2;
          return p===s?state:[a,b,p,3,-2.5];
        });
      }
      if(s===0||s===1)u.legacy("fulcrum","支点を移動",()=>[a,b,1-s,3,-2.5],"tap");
      [[-4,1,blue],[a,2,mint],[b,3,violet]].forEach(([p,w,c],i)=>{
        const x=240+38*p;
        L(x,88,x,144,c);C(x,91,5,bg,c,1.3);C(x,142,3,dim);R(x-16,144,32,30,steel,c);W(x,160,w+" N",c,14);A(x,175,x,175+15*w,c);
        if(i)u.drag(i===1?"left":"right",i===1?"左フック":"右フック",x,85,x=>[...(i===1?[snap((x-240)/38,-3,-1),b,s]:[a,snap((x-240)/38,1,5),s]),...(aux==null?[]:[F,aux])]);
      });
      return [false, "x₂ = "+a+" m · x₃ = "+b+" m · x₀ = "+s+" m · τ₁ = "+(4+s)+" N·m · Στ = "+m+" N·m","三角の支点から各おもりまでの腕の長さを数えよう。反時計回りを正とする。"];
    });

  lab("force-table","３本の糸で中心に",
    "三つのおもりは替えません。左の糸を固定し、左図の上の糸の矢先と右図の下の滑車で向きだけを変えます。5 N の矢先を黄色の矢の根元に合わせ、合力を 0.20 N 未満にします。",
    "力の矢印をつないで閉じた三角形ができると、水平成分と鉛直成分がどちらも打ち消し合う。",
    [25,4,1],[["wrap",409,188],["swing",249,69]],(state,u)=>{
      const [a,b,c,lastY=-1,alpha,beta]=state;
      if(u.final&&alpha==null)u.archive?.("中央の輪をつり合わせよう。左と上の張力は各 5 N、上糸の方向は緑の弧の範囲です。青い矢印の先から二つの張力を続けて描き、途中で一度折り返します。離したら合力の水平・鉛直成分を見よう。");
      if(u.final){
        const start=[145,177],end=[295,177],tip=[a,b],last=[c,lastY];
        const drawn=lastY>=0,closed=c===295&&lastY===177;
        const arc=q=>[145+150*cos(rad(q)),177-150*sin(rad(q))];
        const freehand=points=>{
          const [x,y]=points.reduce((p,q)=>q[1]<p[1]?q:p),[ex,ey]=points.at(-1);
          const angle=Math.atan2(177-y,x-145)*180/pi;
          const snapArc=angle>16&&angle<79&&abs(hypot(x-145,y-177)-150)<=16;
          const vertex=snapArc?arc(trim(angle,20,75)):[trim(x,30,323),trim(y,5,235)];
          return [...vertex,...(hypot(ex-295,ey-177)<=17?end:[trim(ex,30,323),trim(ey,5,235)])];
        };
        if(alpha!=null){
          // Both radii are fixed by the weights. The two free tips must
          // coincide, so changing the preliminary load changes both angles.
          const [,b0,c0]=u.prior[0],load=hypot(b0,c0);
          const p=arc(alpha),q=[295-30*load*cos(rad(beta)),177-30*load*sin(rad(beta))];
          const fx=(p[0]-q[0])/30,fy=(q[1]-p[1])/30,d=hypot(fx,fy);
          for(let i=0;i<=5;i++){
            L(145,177-30*i,295,177-30*i,steel,1,true);
            L(145+30*i,27,145+30*i,177,steel,1,true);
          }
          path(32,u=>arc(20+55*u),mint,2);
          A(...end,...start,blue,4);A(...start,...p,mint,4);
          A(...q,...end,gold,4);C(...q,6,bg,gold,2);
          if(d>=.2)A(...q,...p,red,2.4);
          C(380,119,78,"#193149",dim);
          const rim=v=>[380+75*cos(rad(v)),119+75*sin(rad(v))];
          for(let j=0;j<36;j++)C(...rim(10*j),j%3?1:2,dim);
          for(const [angle,col]of [[180,blue],[-alpha,mint],[beta,gold]]){
            L(380,119,...rim(angle),col,2);C(...rim(angle),5,bg,col);
          }
          C(380,119,6,bg,ink);
          W(375,20,n(load,3)+" N",gold,16);W(365,217,n(beta,1)+"°",gold);
          W(69,34,alpha+"°",mint);W(69,58,"5 N",mint);
          W(68,100,"ΣFₓ / N",dim,15);W(68,121,n(fx,3),ink,16);
          W(68,150,"ΣFᵧ / N",dim,15);W(68,171,n(fy,3),ink,16);
          W(216,207,"5 N",blue,16);
          const revise=(v,w)=>[a,b,c,lastY,v,w];
          u.drag("swing","上の糸の矢先",...p,(x,y)=>revise(snap(Math.atan2(max(0,177-y),max(0,x-145))*180/pi,20,75),beta));
          u.drag("wrap","下の滑車の向き",...rim(beta),(x,y)=>{
            const [X,Y]=rim(beta);
            return hypot(x-X,y-Y)<.78?state:revise(alpha,snap(Math.atan2(max(0,y-119),max(0,x-380))*180/pi,5,90));
          });
          u.legacyTrace("close","力の三角形を描く",...start,freehand);
          return [d<.2,"F₁ = F₂ = 5 N · F₃ = "+n(load,3)+" N · |ΣF| = "+n(d,3)+" N","右の円盤には前の三つのおもりが掛かっています。下の滑車を回し、黄色の矢の根元を緑の弧に近づけてから、上の糸の矢先を動かします。両方向の成分を打ち消します。"];
        }
        for(let j=0;j<=5;j++){
          const Y=177-30*j;
          L(145,Y,295,Y,steel,1,true);
          L(145+j*30,27,145+j*30,177,steel,1,true);
        }
        path(32,q=>arc(20+55*q),mint,4);
        for(let j=4;j<=15;j++){
          const [x,y]=arc(5*j);
          L(x,y,x+6*cos(rad(5*j)),y-6*sin(rad(5*j)),mint,1.5);
        }
        W(358,52,"5 N",mint);W(220,208,"5 N",blue);
        // The tension diagram sets the cord directions on the table itself.
        const [theta,fx,fy]=u.prior[0],priorX=150*cos(rad(theta)),priorY=-150*sin(rad(theta));
        const vectors=[[-150,0,blue],drawn?[a-145,b-177,mint]:[priorX,priorY,mint],
          drawn?[c-a,lastY-b,gold]:[30*fx,30*fy,gold]];
        C(396,137,55,"#193149",dim);
        for(let i=0;i<24;i++){
          const t=tau*i/24;
          L(396+49*cos(t),137+49*sin(t),396+55*cos(t),137+55*sin(t),steel,1.3);
        }
        for(const [x,y,col] of vectors){
          const d=hypot(x,y);
          if(d>0){
            L(396,137,396+54*x/d,137+54*y/d,col,2);
            C(396+54*x/d,137+54*y/d,4,bg,col);
          }
        }
        C(396,137,6,steel,ink);
        if(drawn){
          if(!closed){
            L(...end,c,177,red,1.8,true);
            L(c,177,...last,red,1.8,true);
            A(...end,...last,red,2.3);
          }
          // Screen Y grows downward. The force table uses positive upward.
          W(68,77,"ΣFₓ / N",dim,15);W(68,100,n((c-295)/30),closed?mint:red,17);
          W(68,139,"ΣFᵧ / N",dim,15);W(68,162,n((177-lastY)/30),closed?mint:red,17);
        }
        A(...end,...start,blue,4);C(...end,12,"none",gold,2);
        if(drawn){A(...start,...tip,mint,4);A(...tip,...last,gold,4)}
        u.trace("close","力の三角形を描く",...start,freehand);
        const upper=hypot(a-145,b-177),angle=Math.atan2(177-b,a-145)*180/pi;
        const hit=near(upper,150)&&angle>=19.99&&angle<=75.01;
        return [closed&&hit,drawn?"F₂ = "+n(upper/30)+" N · F₃ = "+n(hypot(a-c,b-lastY)/30)+" N · |ΣF| = "+n(hypot(c-295,lastY-177)/30)+" N":"F₁ = 5 N",
          !drawn?"先ほどの正の向きで考えます。合力が上向きなら下の張力のどの成分が足りませんか。":!hit?"緑の弧上で曲げると、上の糸の張力が 5 N に保たれる。":abs(c-295)>abs(lastY-177)?"合力は主に横にずれています。終点を左右に動かして赤い水平成分をゼロにできますか。":"合力の鉛直成分は上下の糸が鉛直に引く力の差です。矢印の先と始点を合わせ、両成分を確かめよう。"];
      }
      const x=5*cos(rad(a)),y=5*sin(rad(a)),d=hypot(x+b-5,y-c);
      C(150,120,94,"#193149",dim);
      for(let j=0;j<72;j++){
        const q=j*tau/72,r=j%3?89:84;
        L(150+r*cos(q),120+r*sin(q),150+94*cos(q),120+94*sin(q),dim,j%3?1:2);
      }
      C(150,120,11,bg,ink);C(57,120,7,steel,blue);
      C(150,120,3,gold);
      A(137,120,70,120,blue);A(150,120,150+16*x,120-16*y,mint);A(150,120,150+16*b,120+16*c,gold);
      A(390,140,310,140,blue);A(310,140,310+16*x,140-16*y,mint);
      A(310+16*x,140-16*y,310+16*(x+b),140-16*(y-c),gold);
      W(365,30,a+"° · "+n(hypot(b,c))+" N");
      u.drag("guide","上の滑車",150+18*x,120-18*y,(q,r)=>[snap(Math.atan2(120-r,q-150)*180/pi/5,4,15)*5,b,c]);
      u.drag("lower","下の糸",150+16*b,120+16*c,(q,r)=>[a,snap((q-150)/4,0,20)/4,snap((r-120)/4,4,20)/4]);
      return [d<.1,"ΣF = ("+n(x+b-5)+", "+n(y-c)+") N · |ΣF| = "+n(d)+" N","右図で金の矢印の先と青の矢印の始点の隙間を縮めよう。"];
    });

  lab("hookes-law","小包の質量を量る",
    "はかりに袋を付けました。物差しを動かして空の袋をゼロに合わせるか、分銅で調整します。前回のばねの目盛りを使い、荷物を掛けてカーソルを正味質量に合わせます。",
    "袋を付けるとどの読みも一定の長さだけ増えますが、分銅 2 個の目盛りの間隔は変わりません。伸びの差を取ると袋の重さを除けます。",
    [0,0,100],[["light"],["tare",181,98],["parcel"],["cursor",399,166]],([m,k,v,w,offset],u)=>{
      const bag=offset!=null,y=84+.28*(m+(bag?50:0)),zero=84+.28*(offset??0);
      // A witness pin remembers each actual extension. The violet comb
      // follows only the tare slide, not the moving spring. Never mark an
      // untried mass, or the parcel whose mass is being inferred.
      const marksAt=[0,100,200].filter((_,j)=>!j||k&1<<(j-1));
      const errors=bag?marksAt.map(mass=>n((98+.28*mass-zero)/14-.02*mass)):[];
      const signed=x=>(x>0?"+":"")+x;
      R(40,22,11,201,steel,dim);L(24,223,212,223,dim,4);
      L(49,71,89,28,steel,5);L(47,23,190,23,steel,8);
      C(125,25,5,bg,dim);
      L(216,zero,216,zero+112,dim);
      for(let j=0;j<=16;j++)L(j%4?210:205,zero+7*j,216,zero+7*j,dim,1);
      S(125,25,125,y,9,11,gold);L(80,84,216,84,dim,1,true);
      L(125,y,206,y,mint,1,true);C(125,y,4,steel,gold);
      if(m){R(99,y,52,26,steel,mint);W(125,y+13,m>200?"?":m+" g",ink,14)}
      if(bag){
        P([[125,y],[94,y+9],[98,y+33],[152,y+33],[156,y+9],[125,y]],gold,2);
        L(177,84,177,112,steel,4);L(177,zero,216,zero,violet,3);
        u.drag("tare","物差しのゼロ点",177,zero,(_,t)=>[m,k,v,w,25*snap((t-84)/7,0,4)],n((zero-84)/14)+" cm");
        const bare=u.prior[0][0];
        W(372,112,bare+" g  ↔  "+n(.02*bare)+" cm",violet,16);
        W(371,137,"ε = "+signed(errors[0])+" cm",errors[0]?gold:mint,16);
        W(19,72,"g",dim,16);
        L(69,zero,69,zero+.28*marksAt.at(-1),steel,5);
        for(const mass of marksAt){
          const pin=98+.28*mass,scale=zero+.28*mass;
          W(19,pin,mass,ink,15);
          L(49,pin,87,pin,blue,2);C(84,pin,4,blue,bg,1);
          L(84,pin,84,scale,gold,2);
          L(59,scale,77,scale,violet,4);
          P([[76,scale-5],[84,scale],[76,scale+5]],violet,1,violet,true);
          if(pin===scale)C(84,pin,6,"none",mint,1.8);
        }
      }
      for(let i=0;i<=4;i++){
        L(212,zero+28*i,222,zero+28*i,dim);W(249,zero+28*i,i*2+" cm",dim,14);
        if(i<2&&(k&1<<i))L(180,112+28*i+(bag?14:0),208,112+28*i+(bag?14:0),blue,4);
      }
      if(u.final&&k===3&&m===300){
        const z=84+7*(w??4);
        P([[207,z],[173,z],[173,z+28],[207,z+28]],violet,3);
        u.drag("gauge","目盛りの間隔を移す",173,z+14,(_,q)=>[m,k,v,snap((q-98)/7,0,12)]);
      }
      ["100 g","200 g","?"].forEach((z,i)=>{
        const x=312+60*i;
        C(x,52,8,bg,dim);
        const mass=bag&&i===2?275:100*(i+1);
        if(m===mass){
          P([[x-20,66],[x-20,95],[x+20,95],[x+20,66]],dim,2);
          L(x-17,93,x+17,66,dim,1.5,true);
        }else if(i===2)crate(x-18,62,36,33,gold);
        else R(x-14-4*i,57,28+8*i,24+9*i,steel,i?gold:blue);
        W(x,33,z);u.tap(["light","heavy","parcel"][i],z,x,62,()=>{
          const next=bag&&mass===m?0:mass,st=[next,i<2?k|1<<i:k,v];
          return bag?[...st,w,offset]:!u.final&&w===-1?[...st,-1]:st;
        });
      });
      marks(300,444,187,4,i=>100*i);
      L(300,166,444,166,dim,2);
      for(let i=0;i<=16;i++)L(300+9*i,175,300+9*i,i%4?181:187,dim,1);
      const move=x=>[m,k,25*snap((x-300)/9,0,16)];
      if(u.final)u.drag("cursor","目盛りのカーソル",300+.36*v,166,x=>[...move(x),...(bag?[w,offset]:w==null?[]:[w])],v+" g");
      else{
        u.drag("calibrate","目盛りのカーソル",300+.36*v,166,x=>[...move(x),-1],v+" g");
        u.legacy("cursor","目盛りのカーソル",move);
      }
      if(bag){
        const ok=errors.every(error=>error===0);
        const check=marksAt.map((mass,i)=>mass+" g → "+signed(errors[i])+" cm").join(" · ");
        return [m>200&&ok&&m===v,"Δx = "+n((y-zero)/14)+" cm · "+"目盛りのカーソル"+" "+v+" g · 目盛りのずれ "+check,
          !ok&&!k?"左の青い点は空の袋の位置です。紫のゼロ線を動かすか、質量のわかる分銅を掛けて、ずれを比べましょう。":
          !ok?"青い点の横の短い線はどれも同じ長さですか。ずれが一定なら、目盛りの間隔を変えますか、それとも物差し全体を動かしますか。":
          m<275?"青い点がすべて紫の目盛りに重なりました。小包を掛けて、前回の分銅で調べた目盛りの間隔を使いましょう。":
          "紫の値は前回の質量と伸びです。1 cm は何 g に当たりますか。"];
      }
      return [k===3&&m===300&&v===m,(u.final?"以前の課題では袋を使わず、大小の分銅で目盛りを合わせます。"+" · ":"")+"指針 "+v+" g · Δx = "+n(.02*m)+" cm",k<3?"まず２種類の分銅を使い、青い印の間隔を確認しよう。":"小包をつるしたときの伸びを青い印と比べよう。"];
    });

  // Left side is the car and its passenger, right side the counterweight.
  // An ideal drum shares the traction sheave's shaft. The 1 kN line
  // pulls right at its top or bottom tangent, including while paying out.
  const driveRadii=[12,16,20,24,28,32];
  function liftPull(count,first,second){
    const r=count===2?second:count?first:0;
    const torque=1000*r/100,delta=torque/.25;
    const blocked=count===1&&r<0;
    const a=blocked?0:delta/400;
    const counter=n(200*(g-a)),car=n(counter+delta);
    const support=blocked?-delta:0,scale=n(50*(g+a));
    const prior=count===2?first/10:0;
    const v=n(prior+a),h=n(prior/2+(prior+v)/2);
    const met=count===2&&v===0&&h===2;
    return {r,torque,delta,blocked,support,car,counter,a,scale,prior,h,v,met};
  }
  function liftState(count=0,first=0,second=0){
    const {h,v,scale}=liftPull(count,first,second);
    const start=count===2?490+5*first:count?scale:0;
    return [h,v,count,start,count===2?scale:0,1,1,first,second];
  }
  function driveSlot(r){
    return r?[240+10*(abs(r)-12),117-2*r]:[191,178];
  }
  Object.assign(kit.studio,{liftPull,driveRadii,driveSlot});

  function liftBench(state,u){
    const [h,v,count,f1,f2,,,first,second]=state;
    const {r,torque,delta,blocked,support,a,met,car,counter}=liftPull(count,first,second);
    const colour=r<0?blue:r>0?gold:dim;
    // Fixed front view. The car is on the left. Both ends of the
    // inextensible rope move by the same distance in opposite senses.
    const y=210-12.5*h,b=87+12.5*h,angle=h/.25;
    for(const x of [39,99,135])L(x,68,x,212,steel,3);
    for(let i=0;i<=6;i++){
      const Y=210-12.5*i;
      L(32,Y,39,Y,dim,1.4);
      if(i===2||i===4)W(18,Y,i+" m",i===2?gold:dim,14);
    }
    L(33,185,135,185,gold,1.8,true);
    L(69,48,69,y-45,ink,2.1);L(117,48,117,b,ink,2.1);
    R(42,y-45,54,45,bg,blue,3);
    R(50,y-7,38,6,steel,mint,2);
    C(69,y-34,5,mint);L(69,y-29,69,y-18,mint,5);
    for(const s of [-1,1]){
      L(69,y-18,69+6*s,y-8,mint,3);
      L(69,y-25,69+8*s,y-20,mint,2);
    }
    R(104,b,26,28,steel,dim,2);
    for(let i=0;i<3;i++)R(106,b+3+8*i,22,6,gold);
    R(39,211,96,5,steel);
    if(blocked)for(const x of [49,89])A(x,224,x,208,red,3);
    if(v)A(149,y-22,149,y-22-8*v,mint,3.2);else C(149,y-22,2.8,mint);
    if(a)A(23,102,23,102-10*a,colour,3);else C(23,102,2.8,dim);
    W(11,97,"a",ink,15);W(149,y-10,"v",mint,15);
    C(93,48,24,steel,ink,2);
    for(let i=0;i<4;i++){
      const t=angle+i*pi/2;
      L(93,48,93+21*cos(t),48+21*sin(t),i?dim:mint,2.7);
    }
    C(93,48,5,blue);
    if(r){
      C(93,48,abs(r)*.96,"none",colour,1.8);
      A(93,48-r*.96,160,48-r*.96,colour,3.5);
    }else if(!count){
      A(93,24,152,24,gold,2);A(93,72,152,72,blue,2);
    }
    W(89,230,"R = 25 cm",ink,15);

    // The side elevation shows each winding radius on the same shaft.
    // Moving the hook to the opposite tangent reverses the torque.
    W(250,21,"r / cm",ink,16);
    W(382,21,"F = 1 000 N",ink,16);
    L(214,117,466,117,steel,11);
    for(const radius of driveRadii){
      const [x,Y]=driveSlot(radius),height=4*radius;
      const active=count&&abs(r)===radius;
      R(x-15,Y,30,height,steel,active?colour:dim,6);
      for(const s of [-1,1])L(x+13*s,Y+3,x+13*s,Y+height-3,dim,2);
      L(x-10,Y+7,x+10,Y+7,dim,1.3);L(x-10,227-Y,x+10,227-Y,dim,1.3);
      for(const z of [-radius,radius]){
        const [p,q]=driveSlot(z),c=z>0?gold:blue;
        C(p,q,7,r===z?c:bg,c,2);
        if(count===2&&first===z)C(p,q,11,"none",ink,1.8);
      }
      W(x,117,radius,ink,16);
    }
    const [zero,rest]=driveSlot(0);
    C(zero,rest,14,!r&&count?steel:bg,ink,1.8);W(zero,rest,"0",ink,16);
    for(const [i,F] of [f1,f2].entries()){
      const x=254+142*i;
      R(x-62,202,124,31,bg,steel,4);
      W(x,217,(i+1)+" · "+(F?F+" N":"—"),i<count?(F>490?gold:F<490?blue:ink):dim,16);
    }
    if(!count){
      const enter=force=>{
        const q=(force-490)/50;
        return q<0?[0,0,0]:[q/2,q,1,force];
      };
      for(const [key,f] of [["down",390],["lighter",390],["hold",490],["up",590]])
        u.legacy(key,f+" N",()=>enter(f),"tap");
      u.legacy("retry","１階に戻る",()=>[0,0,0],"btn");
    }
    if(!met){
      L(191,67,191,110,dim,4);
      L(191,99,191,117,ink,2);
      C(191,117,9,bg,mint,3);
      u.drag("haul","駆動ロープのフック",191,117,(x,y)=>{
        const at=[0,...driveRadii,...driveRadii.map(z=>-z)].find(z=>{
          const [p,q]=driveSlot(z);
          return abs(x-p)<=19&&abs(y-q)<=20;
        });
        if(at==null)return state;
        return count&&first>0?liftState(2,first,at):liftState(1,at);
      },count?"r = "+abs(r)+" cm":null);
      u.btn("restartLift","１階に戻る",count?()=>liftState():null);
    }
    const stamp=count+" s / 2 s · h = "+h+" m · v = "+v+" m/s";
    if(!count)return [false,stamp+" · 490 N",""];
    const force="τ = "+torque+" N·m · Tₗ / Tᵣ = "+car+" / "+counter+" N · ΔT = "+delta+" N";
    const readings=stamp+" · "+[f1,f2].slice(0,count).join(" → ")+" N · "+force;
    const note=blocked?"底のストッパーがかごを支え、体重計の値は減らなかった。反対側に掛けて最初の1秒をやり直そう。":
      count===1&&!first?"駆動ロープが外れ、かごは止まったまま。巻き胴に掛けて最初の1秒をやり直そう。":
      count===1?"体重計の値と速度の変化に注目。次の一秒で止まるにはトルクをどう変えればいい？":
      met?"次の一秒では体重計の値が減っても、かごは止まるまで上昇を続けた。":
      !v?"止まった高さを目標の 2 m と比べよう。次はどの半径に変える？":
      a>=0?"速度が下がっていない。フックを反対側に掛け、後半の1秒をやり直そう。":
      v>0?"まだ上昇中。巻く向きは変えず、ブレーキのトルクを大きくしてみよう。":
      "下降に転じた。1秒ごとの速度の変化量を比べ、後半の1秒を調整しよう。";
    return [false,readings+" · a = "+a+" m/s²"+(support?" · "+"ストッパーの力"+" "+support+" N":"")+" · "+note,""];
  }

  lab("apparent-weight","次の階にぴたりと止める",
    "前回の発進と制動の信号を使います。昇降路の左右のセンサーを移します。左で等速運動に切り替え、右で制動を開始します。ちょうど 3 秒で高さ 4 m に停止させます。",
    "発進と制動で加速度の大きさが等しければ必要な距離も同じです。前回の加速と減速の間に等速区間を挟むと、終速度を変えずに距離を延ばせます。",
    liftState(),[["coastMark",23,156],["stopMark",128,96]],(s,u)=>{
      if(!u.final&&s[6])return liftBench(s,u);
      if(!u.final||!u.prior[0]?.[6])u.archive?.();
      const [h,v,k,...log]=s;
      if(u.final&&log[2]===1){
        const {start,stop,a,b,peak,total,height}=liftTrip(u,h,v);
        const Y=x=>186-30*x,p=Y(h/10),q=Y(v/10),end=trim(Y(height),40,186);
        R(43,16,64,177,steel,dim);shaft(43,16,64,177,end-22);
        L(15,Y(4),139,Y(4),gold,2.5,true);
        R(50,end-22,50,22,bg,mint);L(53,end-1,97,end-1,mint,2);
        C(75,end-14,3,gold);L(75,end-10,75,end-4,gold,4);
        if(height>4.86)A(116,55,116,16,mint);
        for(let i=0;i<=40;i++){
          const y=Y(i/10);L(37,y,i%5?40:46,y,dim,1.2);L(104,y,i%5?108:115,y,dim,1.2);
        }
        L(23,p,105,p,gold,1.5,true);L(43,q,128,q,blue,1.5,true);
        for(const [x,y,c] of [[23,p,gold],[128,q,blue]])R(x-9,y-6,18,12,c,dim,2);
        W(77,213,n(height)+" m",mint,16);
        const X=t=>173+266*t/5;
        marks(173,439,186,5,i=>i+" s");
        const P1=X(a),P2=X(min(b,5)),P3=X(min(total,5));
        L(173,114,439,114,dim,1,true);L(X(3),54,X(3),188,gold,2,true);
        R(173,77,P1-173,37,"#564022");R(P2,114,P3-P2,37,"#223956");
        P([[173,77],[P1,77],[P1,114],[P2,114]],mint,3);
        if(b<5)P([[P2,114],[P2,151],[P3,151]],mint,3);
        if(total<=5)P([[P3,151],[P3,114],[439,114]],mint,3);
        else A(434,b<5?151:114,465,b<5?151:114,mint);
        W(193,33,start+" N",gold,16);W(302,33,"490 N",dim,16);W(414,33,stop+" N",blue,16);
        W(397,65,n(peak)+" m/s",mint,15);
        const move=(p,q)=>[p,q,k,...log];
        u.drag("coastMark","等速センサー",23,p,(_,y)=>move(snap((186-y)/3,2,v),v),h/10+" m");
        u.drag("stopMark","制動センサー",128,q,(_,y)=>move(h,snap((186-y)/3,h,38)),v/10+" m");
        const same=near(height,4);
        return [same&&near(total,3),"h₁ = "+h/10+" m · h₂ = "+v/10+" m · t = "+n(total,3)+" s · h = "+n(height)+" m · vmax = "+n(peak)+" m/s",
          !same?"静止から加速する距離と制動距離にはどんな関係がありますか。金色の横線が停止階です。":
          total>3?"高さは合いましたが時間が長すぎます。加速と制動の距離を一緒に延ばすと最高速度はどうなりますか。":
          "高さは合いました。両端の加速と制動の距離を一緒に短くすると、等速区間はどうなりますか。"];
      }
      if(u.final&&u.prior.length){
        const [, , ,start,stop]=u.prior[0],a=h/10,b=v/10;
        const up=(start-490)/50,down=(stop-490)/50;
        const speed=up*a+down*(3-b),height=up*a*(3-a/2)+down*(3-b)**2/2;
        const y=trim(196-29*height,49,220);
        R(26,19,96,206,steel,dim);shaft(26,19,96,206,y-31);L(13,80,140,80,gold,3,true);
        R(38,y-31,72,31,bg,mint);W(76,y-15,n(height)+" m",ink,14);
        const p=164+90*a,q=164+90*b;
        for(let j=0;j<=30;j++){
          const X=164+9*j;
          L(X,188,X,j%5?183:175,dim,1);
        }
        // Equal-sized cells above and below the 490 N baseline have
        // equal and opposite impulse, even if both boundaries move.
        for(let j=0;j<30;j++){
          if(j<h)R(165+9*j,80,7,35,steel);
          if(j>=v)R(165+9*j,118,7,35,steel);
        }
        L(p,79,p,188,gold,1.5,true);L(q,154,q,188,blue,1.5,true);
        L(164,116,434,116,dim,1,true);P([[164,79],[p,79],[p,116],[q,116],[q,154],[434,154]],mint,3);
        W(190,40,start+" N",gold);W(300,40,"490 N",dim);W(409,40,stop+" N",blue);
        marks(164,434,193,3,i=>i+" s");
        C(p,79,13,"none",gold);C(q,154,13,"none",blue);
        if(v-h<=24){
          const span=v-h;
          L(p,116,q,116,ink,4);R((p+q)/2-15,108,30,16,bg,ink,4);
          u.drag("window","等速区間を移動",(p+q)/2,116,x=>{
            const t=snap((x-164)/9-span/2,1,29-span);
            return [t,t+span,k,...log];
          });
        }
        u.drag("steady","通常の重さに戻す",p,79,x=>[snap((x-164)/9,1,v),v,k,...log]);
        u.drag("decel","軽くなり始める時刻",q,154,x=>[h,snap((x-164)/9,h,29),k,...log]);
        return [near(height,4)&&near(speed,0),"以前の課題では時間軸で 2 回の切り替え時刻を決めます。"+" · t₁ = "+a+" s · t₂ = "+b+" s · h = "+n(height)+" m · v = "+n(speed)+" m/s",
          near(speed,0)?"終速度はゼロだ。等速区間の長さを変えてみよう。":"490 N の上下で 1 マスは 10 N·s です。打ち消し合っていますか。最後の速度から上昇中か下降中か確かめよう。"];
      }
      const y=trim(194-26*h,46,212);
      R(44,12,106,213,steel,dim);shaft(44,12,106,213,y-38);L(33,90,168,90,gold,3,true);
      R(56,y-38,82,38,bg,blue);C(97,y-26,6,mint);L(97,y-20,97,y-5,mint,6);L(72,y-3,122,y-3,gold);
      W(185,71,"4 m",gold);W(337,42,k+" / "+(k===3?3:2));
      [390,490,590].forEach((f,i)=>{
        const x=253+i*83,a=(f-490)/50,hh=h+v+a/2;
        R(x-30,114,60,26,bg,dim);
        if(i!==1)A(x+21,127+(i-1)*6,x+21,127-(i-1)*6,i?gold:blue,1.5);
        else L(x+16,127,x+24,127,ink,1.5);
        W(x,90,f+" N",ink,15);
        const press=modern=>{
          if(k>=3||hh<0)return [h,v,k,...log];
          const next=[hh,v+a,k+1,...log.slice(0,k),f];
          return modern&&k===1&&hh===2&&v+a===0?[...next,1]:next;
        };
        const key=["down","hold","up"][i];
        if(!i)u.legacy(key,f+" N",()=>press(false),"tap");
        if(k>=2)u.legacy(i?key:"lighter",f+" N",()=>press(true),"tap");
        else u.tap(i?key:"lighter",f+" N",x,124,()=>press(true));
        if(i===2&&k<3)return;
        R(x-34,169,68,33,steel,dim);W(x,186,i<k?log[i]:"–",gold);
      });
      if(k===2&&h===2&&v===0)u.legacy("retry","１階に戻る",()=>[0,0,0],"btn");
      else u.btn("retry","１階に戻る",()=>[0,0,0]);
      return [k===3&&h===4&&v===0,"h = "+h+" m · v = "+v+" m/s"+(k?" · "+log.slice(0,k).join(" → ")+" N":""),k===3?"乗り直して３拍の速度変化の合計をゼロにしよう。":"490 N で重力とつり合う。１階から下には行けない。"];
    });

  lab("spring-series-parallel","二列の緩衝器",
    "左右の列は 30 cm 離れています。組み立てて 3 N で 2 cm の伸びを記録し、6 N で板が 4 cm 下がり左列が 2 N 支えるようにします。板の下のつり金具を動かし、ガイドが回転を抑えずに済む位置を探します。",
    "直列なら伸びを、並列なら支える力を足し合わせる。この模型の剛体棒は伸びない。",
    [0,6,0],[["a"],["b"],["c"],["force",439,149],["calibrate"],["force",439,104],["eye",230,213]],([m,f,record,eye],u)=>{
      const mobile=eye!=null;
      if(u.final&&!mobile)u.archive?.("2 列を組み、まず 3 N で 2 cm 伸びることを記録しよう。組み方を保ったまま 6 N で板を 4 cm 下げ、左列が 2 N を支えるようにしよう。");
      const l=(m&1)+(m>>1&1),r=(m>>2&1)+(m>>3&1),k=l*r?100/l+100/r:Infinity,h=100*f/k;
      rail(22,68,336);
      for(const x of [77,327]){
        R(x-3,32,6,160,steel,dim,2);
        R(x-6,160+4*h,12,17,steel,dim);
      }
      L(68,163,336,163,dim,1,true);
      if(record)L(66,163+1200/k,338,163+1200/k,blue,1.6,true);
      R(68,163+4*h,268,11,steel,ink);
      for(let i=0;i<4;i++){
        // A rigid link retains its unloaded length. Only the springs in
        // each series branch share the extension of the common plate.
        const x=i<2?119:285,extra=4*h/((i<2?l:r)||1);
        const y=i%2?92.5+(m&1<<(i-1)?extra:0):22,e=y+70.5+(m&1<<i?extra:0);
        if(m&1<<i)S(x,y,x,e,7,10,mint);else L(x,y,x,e,dim,6);
        R(x-8,y-2,16,6,steel,dim);
        R(x-8,e-3,16,6,steel,dim);
        L(x+11,(y+e)/2,x+27,(y+e)/2,steel,1.8);
        C(x,e,3,ink);u.tap("abcd"[i],["A","B","C","D"][i],x+39,(y+e)/2,()=>mobile?[m^1<<i,f,0,eye]:[m^1<<i,f,0]);
      }
      // The guides keep the plate level even off centre. An indicator
      // measures the couple they must supply, not a fabricated slope.
      const right=l*r?h/r:l?f:r?0:null,torque=right==null?null:.3*right-f*(eye??15)/100;
      if(mobile){
        const x=119+166*eye/30,y=174+4*h;
        if(right!=null){
          const a=1.28*torque/2.7;
          path(20,t=>[202+42*sin(2.56*t-1.28),91-42*cos(2.56*t-1.28)],dim,2);
          L(202,41,202,54,mint,2);A(202,91,202+37*sin(a),91-37*cos(a),near(torque,0)?mint:gold);
          W(202,111,n(torque,3)+" N·m",ink,15);
        }else W(202,85,"—",dim);
        for(let i=0;i<=15;i++)L(119+166*i/15,y-10,119+166*i/15,i%5?y-6:y-1,dim);
        C(x,y+3,6,"none",gold,2);L(x,y+8,x,y+17,gold,2);
        R(x-13,y+12,26,13,steel,gold);W(439,32,f+" N",gold);
        u.drag("eye","荷重のつり金具",x,y+16,p=>[m,f,record,snap((p-119)*30/166,0,30)],eye+" cm");
      }else{A(202,174+4*h,202,228,gold);W(245,220,f+" N");}
      W(368,47,"Δx",dim);W(370,72,n(h)+" cm",mint,15);
      W(396,210,record?"✓ 3 N":"—",blue);
      for(let i=0;i<f;i++)R(375,166-9*i,26,8,steel,gold,1);
      L(439,59,439,179,dim);for(let j=1;j<=9;j++)L(432,194-j*15,446,194-j*15,dim);
      const lift=(_,y)=>[m,snap((194-y)/15,1,9),record];
      if(mobile)u.legacy("load","試験荷重",lift);
      u.drag(mobile?"force":"load","試験荷重",439,194-15*f,mobile?(...args)=>[...lift(...args),eye]:lift,f+" N");
      u.btn("calibrate","3 N での伸びを記録",f===3&&!record?()=>mobile?[m,f,1,eye]:[m,f,1]:null);
      if(mobile)return [f===6&&record===1&&near(h,4)&&l===2&&near(torque,0),
        "Δx = "+n(h)+" cm · "+(right==null?"Fₗ = —":"Fₗ = "+n(f-right)+" N · Fᵣ = "+n(right)+" N")+" · x = "+eye+" cm","ガイドが板を水平に保っていても、左右の支える力は同じとは限りません。左列を中心にモーメントを考え、力を多く受け持つ側へ金具を動かして針をゼロに戻します。"];
      return [f===6&&record===1&&near(h,4)&&l===2,f+" N · k = "+(k===Infinity?"∞":n(k))+" N/m · Δx = "+n(h)+" cm"+(l*r?" · Fₗ = "+n(h/l)+" N":""),"組み替えると記録は消える。両列の伸びは同じなので、小さな力を支える側を柔らかくしよう。右の目盛で荷重を変更できる。"];
    });

  lab("rolling-motion","３レーン同時ゴール",
    "3つを同時に放します。球の坂は長さ 6 m、高さ 2 m。輪も 6 m 転がるようにして、坂の高さを調整します。円柱は球と同じ傾斜で出発位置を動かします。球を押して試し、最初と最後の到着時刻の差を 0.03 s 未満にします。",
    "相対的な慣性モーメントが大きいほど位置エネルギーのうち回転に回る割合が高く、斜面での加速度は小さい。",
    [0,0,-1],[["height",20,61],["stop",280,67],["roll"]],(state,u)=>{
      const [a,b,k,mixed]=state;
      if(u.final&&!mixed)u.archive?.("3 レーンとも同時に放す。球は長さ 6 m、高低差 2 m の斜面全体を転がる。輪と円柱の出発点を動かし、到着の差を 0.03 s 未満にしよう。");
      if(u.final&&mixed){
        // Two changes with opposite effects on gravitational energy:
        // the ring keeps its length, the cylinder keeps its angle.
        const h=[a,2,2],length=[6,6,b],times=[1,.4,.5].map((q,i)=>sqrt(12*length[i]*(1+q)/(g*h[i])));
        const span=max(...times)-min(...times);
        for(let i=0;i<3;i++){
          const len=length[i],s=h[i]/6,c=sqrt(1-s*s),col=[violet,mint,gold][i];
          const X=[225,322,435][i],Y=i===1?223:132;
          const at=(d,R=0)=>[X-30*c*d+R*s,Y-30*s*d-R*c];
          L(...at(6),X,Y,dim,3);
          for(let j=0;j<=6;j++)L(...at(j),...at(j,-7),steel,2);
          L(...at(6),at(6)[0],Y,steel,2);
          L(at(6)[0],Y,X,Y,steel,2);
          L(...at(0,-3),...at(0,27),dim,1.4,true);
          const t=k?times[1]:0,d=len*min(1,t/times[i])**2;
          const [x,y]=at(len-d,10),[x0,y0]=at(len,10);
          C(x0,y0,10,"none",col,1.3);
          C(x,y,10,i?steel:bg,col,i?2:4);
          L(x,y,x+8*sin(3*d),y-8*cos(3*d),ink,2);
          if(i===2)u.drag("stop","円柱のストッパー",x0,y0,x=>{
            const next=snap((X+10*s-x)/(3*c),20,60)/10;
            return next===b?state:[a,next,0,1];
          });
          if(i===1)u.tap("roll","球の位置で同時に放す",x0,y0,()=>[a,b,1-k,1]);
          const U=[148,394,342][i];
          W(U,i===1?172:18,i===0?"h = "+a+" m":i===1?"6 m · 2 m":"L = "+b+" m",col,16);
          W(U,i===1?201:42,k?n(times[i],3)+" s":"—",ink,15);
        }
        L(20,22,20,148,dim,3);
        for(let j=0;j<=18;j++)L(16,22+7*j,j%5?24:29,22+7*j,dim,1.5);
        u.drag("height","輪の斜面の高さ",20,22+70*(3.4-a),(_,y)=>{
          const next=snap(68-(y-22)/3.5,32,68)/20;
          return next===a?state:[next,b,0,1];
        });
        return [!!k&&span<.03,"h₁ = "+a+" m · L₃ = "+b+" m · Δt = "+(k?n(span,3)+" s":"—"),"写真の到着時刻から待ち時間を引きます。輪は傾斜を、円柱は距離だけを変えます。球がゴールした瞬間の写真と 3 台の時刻を比べます。"];
      }
      if(u.final){
        const lengths=[a,6,b],times=[1,.4,.5].map((q,i)=>sqrt(6*lengths[i]*(1+q)/g));
        const spread=max(...times)-min(...times);
        times.forEach((T,i)=>{
          const l=lengths[i],y=38+i*71,c=[violet,mint,gold][i];
          const x=357-50*l,Y=y+36-6*l;
          for(let j=0;j<=6;j++){
            const x=57+50*j;
            L(x,y+10+6*j,x,y+18+6*j,steel,2);
          }
          L(52,y+12,364,y+49,dim,3);
          R(351,y,12,7,steel,dim);C(357,y+3,2,c);
          L(357,y-4,357,y+51,ink,1,true);
          C(x,Y,11,"none",c,1);
          const f=min(1,u.t*3.3/T)**2,p=x+50*l*f,h=Y+6*l*f;
          C(p,h,10,i?steel:bg,c,i?2:4);L(p,h,p+9*cos(f*l*5),h+9*sin(f*l*5),ink);
          W(417,y+3,l+" m",c);W(417,y+29,n(T,3)+" s",ink,14);
          if(i!==1)u.drag(i?"cylinderStart":"ringStart",i?"円柱の出発点":"輪の出発点",x,Y,x=>{
            const L=snap((357-x)/5,20,60)/10;
            return i?[a,L,k]:[L,b,k];
          });
        });
        return [spread<.03,"Δt = "+n(spread,3)+" s",
          "前の実験の所要時間を比べよう。遅い物体の斜面をどれだけ短くすればよい？"];
      }
      const t=[1,.4,.5].map(q=>sqrt(36*(1+q)/g)),z=t.map((T,i)=>T+[0,a,b][i]),spread=max(...z)-min(...z);
      t.forEach((T,i)=>{
        const y=35+72*i,v=[0,a,b][i],c=[violet,mint,gold][i],f=trim(((k<0?u.t*3.3:z[k])-v)/T,0,1)**2;
        L(26,y-5,229,y+35,dim,3);
        L(27,y-5,27,y+35,steel,3);L(88,y+7,88,y+35,steel,3);
        L(27,y+35,229,y+35,steel);
        const X=36+180*f,Y=y-14+36*f;
        C(X,Y,10,i===1?mint:i===2?steel:bg,c,i?2:4);
        if(i!==1)L(X,Y,X+8*cos(18*f),Y+8*sin(18*f),ink,1.6);
        L(216,y-11,216,y+35,dim,1,true);
        R(226,y-12,26,24,steel,dim);
        W(277,y,["1","0.4","0.5"][i],dim,14);W(382,y-12,n(z[i],3)+" s",c);
        if(i===k)L(234,y-19,234,y+34,gold,3);
        u.tap("gate"+i,["輪の到着","球の到着","円柱の到着"][i],240,y,()=>[a,b,k===i?-1:i,...(mixed?[1]:[])]);
        for(let j=0;j<=8;j++)L(305+18*j,y+10,305+18*j,y+17,dim,1);
        L(305,y+12,449,y+12,dim);C(305+180*v,y+12,5,c);
        if(i){
          const label=i===1?"球の遅延":"円柱の遅延",move=x=>i===1?[snap((x-305)/3.6,0,40)/50,b,-1]:[a,snap((x-305)/3.6,0,40)/50,-1];
          u.legacy(i===1?"orb":"drum",label,move);
          u.drag(i===1?"waitBall":"waitDrum",label,305+180*v,y+12,x=>abs(x-305-180*v)<1.8?state:[...move(x),1],v+" s");
        }
      });
      return [spread<.03&&k===2,(k>=0?"t = "+n(z[k],3)+" s · ":"")+"Δt = "+n(spread,3)+" s · +"+a+" s / +"+b+" s","右の数値は到着時刻。球と円柱のどちらを長く待たせるとよいだろう。"];
    });

  lab("lever-machine","斜めに引いてハッチを開く",
    "同じ 240 N のふたを、左腕の長さが 20 cm の巻上げ装置で動かします。張力の上限は前回の手の力の 1.5 倍、1 回転で巻ける長さは手の移動距離の半分。留め具とドラムを動かし、ハンドルを時計回りに回してふたを 10 cm 上げます。",
    "真下に押すときは手の力が小さいほど移動距離が長くなります。斜めに引くと、支点からロープの作用線までの垂直距離が回転とともに変わります。途中で張力か巻取り量が上限を超えると止まります。",
    [4,8,10],[["clevis",342,67],["winch",210,210],["crank",454,120,416,158,378,120,416,82],["latch"]],([p,q,rise,flag=0,peak=0,take=0,latched=0],u)=>{
      if(u.final){
        // Lengths in cm, tension in N. The load hangs vertically from a
        // freely sliding pin. The line to the fixed winch changes direction.
        const len=10*p,offset=10*q,H=65,rope=t=>hypot(len*cos(t)-offset,H-len*sin(t));
        const arm=t=>len*(H*cos(t)-offset*sin(t))/rope(t);
        const load=t=>240*20*cos(t)/arm(t),wound=t=>rope(0)-rope(t);
        const [fulcrum,grip,stroke]=u.prior[0],bench=(grip-fulcrum)/fulcrum;
        const force=240/bench,travel=bench*stroke,cap=travel/2;
        // One revolution is the physical drum capacity. A traced partial
        // turn can be inspected or unwound. The motor runs the same model.
        function haul(target=Infinity,done=0){
          if(target<=0)return [p,q,0,0,0,0,0];
          const limit=t=>load(t)>1.5*force+1e-7?2:wound(t)>cap+1e-7?3:wound(t)>target?4:0;
          let highest=load(0);
          for(let j=0;j<=120;j++){
            const theta=rad(j/4);
            if(limit(theta)){
              let lo=rad(max(0,j-1)/4),hi=theta;
              for(let z=0;z<18;z++){
                const mid=(lo+hi)/2;
                if(limit(mid))hi=mid;else lo=mid;
              }
              // The hand can stop before the drum fills or the force
              // limit trips inside this same quarter-degree interval.
              // Report the first crossing, not the far sample's fault.
              const trip=limit(hi);
              return [p,q,lo,trip===4?0:trip,max(highest,load(lo)),wound(lo),done];
            }
            highest=max(highest,load(theta));
          }
          return [p,q,pi/6,1,highest,wound(pi/6),done];
        }
        const c=cos(rise),s=sin(rise),dy=20*s,pt=l=>[100+2.2*l*c,67+2.2*l*s];
        const [X,Y]=pt(len),[l,y]=pt(-20),x=100+2.2*offset;
        const dx=x-X,ddy=210-Y,ratio=((100-X)*dx+(67-Y)*ddy)/(dx*dx+ddy*ddy);
        const xn=X+ratio*dx,yn=Y+ratio*ddy;
        L(12,209,365,209,dim,5);L(13,209,13,101,steel,5);
        L(90,209,90,101,steel,5);crate(19,140-2.2*dy,65,60,gold);
        L(18,118,88,118,gold,1.5,true);W(51,172-2.2*dy,"240 N",ink,14);
        P([[95,207],[100,67],[121,207]],dim,2,steel,true);
        L(l,y,l,140-2.2*dy,ink,3);L(37,140-2.2*dy,72,140-2.2*dy,dim,4);
        L(100,67,100+264*cos(pi/6),199,dim,1.7,true);
        L(56,67,364,67,dim,1,true);
        L(l,y,...pt(120),steel,12);L(l,y,...pt(120),mint,3);
        C(100,67,9,steel,ink);C(l,y,4,gold);
        for(let j=1;j<=12;j++)C(...pt(10*j),j<6?2:4,bg,dim,1);
        const fLim=1.5*force,curF=load(rise),hiF=max(peak,curF),turn=tau*take/cap;
        // Equality is admissible. Red means already overloaded, or a
        // physical stop was reached before the requested handle position.
        const overloaded=curF>fLim+1e-7,locked=flag===2||overloaded,full=flag===3;
        // Do not turn a small, real residual into a zero indication.
        const measure=z=>z>0&&n(z)===0?"<0.01":n(z);
        const fc=locked?red:gold,lc=full?red:mint;
        L(X,Y,x,210,fc,3);
        const rp=hypot(dx,ddy),da=hypot(100-xn,67-yn),ux=dx/rp,uy=ddy/rp;
        if(rp>56)A(X+15*ux,Y+15*uy,X+37*ux,Y+37*uy,fc,2.8);
        // The foot may lie beyond either end of the rope. Keep the
        // direction exact when its projection crosses the readout margin.
        const corner=(x,y,size,w)=>{
          const ax=(100-xn)/da,ay=(67-yn)/da;
          const facing=ratio>.5?-size:size;
          const a=x+facing*ux,b=y+facing*uy,c=x+size*ax,d=y+size*ay;
          L(a,b,a+c-x,b+d-y,blue,w);L(c,d,a+c-x,b+d-y,blue,w);
        };
        const ray=(a,b,color)=>{
          const cut=trim(yn,35,233),s=yn===cut?1:(cut-b)/(yn-b);
          L(a,b,a+s*(xn-a),cut,color,1.8,true);
        };
        if(ratio<0||ratio>1)ray(ratio<0?X:x,ratio<0?Y:210,dim);
        ray(100,67,blue);
        if(yn>=43&&yn<=224){
          corner(xn,yn,8,1.8);C(xn,yn,3,blue);
        }
        C(X,Y,9,steel,fc);
        // The inset shows the complete projection, including a foot that
        // is off the main board. Its three sides use one common scale.
        R(6,30,84,82,bg,dim,5);
        const inset=(a,b)=>[14+(a-100)*.215,52+.215*b];
        const [fx,fy]=inset(xn,yn),joint=inset(X,Y),base=inset(100,67);
        L(...base,...joint,mint,2.6);
        L(...joint,...inset(x,210),fc,1.8);
        if(ratio<0||ratio>1)L(...(ratio<0?joint:inset(x,210)),fx,fy,dim,1.6);
        L(...base,fx,fy,blue,2);
        corner(fx,fy,4,1.3);C(...base,2.5,ink);C(...joint,2.7,fc);
        W(48,42,"⊥ "+n(arm(rise),1)+" cm",blue,15);
        for(let j=2;j<=11;j++)L(100+j*22,201,100+j*22,217,dim,1.5);
        R(x-17,199,34,22,steel,full?red:blue,4);disc(x,210,10,full?red:blue);
        L(x,210,x+7*sin(turn),210-7*cos(turn),lc,2);
        W(70,14,"r "+len+" cm",gold,16);W(193,14,"x "+offset+" cm",blue,16);
        W(307,14,"↑ "+measure(dy)+" cm",ink,16);
        // Both scales align at 100%. Mark a clipped overflow explicitly.
        const meter=(y,value,limit,high,color)=>{
          const pos=q=>min(1.22,q/limit)*72,w=pos(value);
          R(378,y,88,7,bg,dim,2);
          if(w>.5)R(378,y,w,7,color,color,min(2,w/2));
          if(high>value+.5)L(378+pos(high),y-3,378+pos(high),y+10,ink,2.2);
          L(450,y-3,450,y+10,violet,2.3);
          if(value>1.22*limit)P([[468,y-1],[474,y+3.5],[468,y+8]],red,2);
        };
        W(422,13,n(force)+" N × 1.5",violet,15);
        W(422,32,"F "+n(curF)+" N",fc,16);
        W(422,50,"≤ "+n(fLim)+" N",ink,16);
        meter(63,curF,fLim,hiF,fc);
        meter(170,take,cap,take,lc);
        W(422,191,"Δℓ "+measure(take)+" cm",lc,16);
        W(422,209,"≤ "+n(cap)+" cm",ink,16);
        W(422,228,n(travel)+" cm ÷ 2",violet,15);
        const wheel=a=>[416+38*sin(a),120-38*cos(a)];
        C(416,120,38,steel,full?red:dim);
        for(let j=0;j<16;j++){
          const [x,y]=wheel(j*tau/16);
          C(x,y,j%4?1.8:3,j*tau/16<turn?lc:dim);
        }
        const [gx,gy]=wheel(turn);
        L(416,120,gx,gy,gold,5);
        C(416,120,8,bg,gold);C(gx,gy,7,gold,ink);
        A(447,96,454,111,mint,2);
        u.drag("clevis","ロープ留めを移動",X,Y,(a,b)=>[snap(((a-100)*c+(b-67)*s)/22,6,12),q,0,0,0,0,0]);
        u.drag("winch","ウインチを移動",x,210,a=>[p,snap((a-100)/22,2,11),0,0,0,0,0]);
        const spin=done=>points=>{
          let theta=0;
          for(let i=1;i<points.length;i++){
            const a=points[i-1][0]-416,b=points[i-1][1]-120;
            const c=points[i][0]-416,d=points[i][1]-120;
            // A chord across the axle is not a half turn.
            const arc=Math.atan2(a*d-b*c,a*c+b*d);
            if(min(hypot(a,b),hypot(c,d))>=10&&abs(arc)<.9*pi)theta+=arc;
          }
          const target=take+theta*cap/tau;
          if(abs(theta)<.0001)return [p,q,rise,flag,peak,take,0];
          return haul(target>=cap-.001?Infinity:target,done);
        };
        u.trace("crank","巻上げハンドルを回す",gx,gy,spin(0));
        u.legacyTrace("wind","巻上げハンドルを回す",gx,gy,spin(1));
        u.legacy("haul","ゆっくり巻き取る",flag?null:()=>haul(Infinity,1),"btn");
        R(32,114,44,22,bg,latched?(flag===1?mint:red):gold,6);
        W(54,125,"ロック",latched?(flag===1?mint:red):ink,13);
        u.tap("latch","ハッチを固定",54,125,()=>[p,q,rise,flag,peak,take,1]);
        const indication=(label,value)=>label+(measure(value)==="<0.01"?" < 0.01":" = "+n(value));
        const note=indication("θ",rise*180/pi)+"° · "+(flag?"Fmax = ":take?"F = ":"F₀ = ")+n(flag?peak:curF)+" N · "+indication("Δℓ",take)+" cm"+
          (flag&&abs(peak-curF)>.005?" · F = "+n(curF)+" N":!flag&&peak-curF>.005?" · Fmax = "+n(peak)+" N":"")+
          " · d⊥ = "+n(arm(rise),1)+" cm · F ≤ "+n(fLim)+" N · Δℓ ≤ "+n(cap)+" cm";
        return [flag===1&&!!latched,note,
          flag===3?"先にドラムがいっぱいになりました。下の巻き取り量を見ましょう。ロープ留めを支点に近づけると、上の張力の目盛りはどう変わりますか？":
          overloaded&&!take?"動かす前から必要な張力が上限を超えています。留め具やウインチをどう動かせば、青い線で示した力の腕が長くなりますか？":
          flag===2?"これ以上巻くと張力が上限を超えます。今と巻き始めで力の腕を比べてみましょう。どこで最も大きな力が必要ですか？":
          flag===1&&!latched?"ハッチが10 cm上がった。ハッチを固定を押して位置を固定し確かめよう。":
          flag===1?"最大の張力と今の張力を比べましょう。同じ高さまで上げるなら、巻き取る長さが短いほど小さな力ですみますか？":
          take?"ハンドルは途中で止まっています。上は張力、下は巻き取り量です。右に回すと、どちらが先に上限に届きそうですか？左に回すと戻せます。":
          "前回の値から上限を求めます。上は張力、下は巻き取り量です。ドラムは支点の65 cm下です。右回りで巻き、左回りで戻します。接続位置を動かすと初めに戻ります。"];
      }
      const r=(q-p)/p,d=rise*r,f=240/r,h=112+.8*d;
      const old=!flag&&rise===15;
      crate(16,119-.8*rise,49,65,gold);
      L(40,112-.8*rise,40,119-.8*rise,gold,3);
      L(74,152,238,152,steel,4);
      L(110,64,395,64,steel,1);
      for(let j=2;j<=10;j++)L(40+40*j,57,40+40*j,68,dim,1.4);W(48,204,"240 N",gold);
      L(40,112,440,112,dim,7);L(40,112-.8*rise,40+q*40,h,mint,3);
      u.tap("hatch","持ち上げ高さを切替",42,54,()=>[p,q,rise===10?15:10,1]);
      if(!flag)u.legacy("stop","持ち上げ高さを切替",()=>[p,q,rise===10?15:10],"tap");
      W(64,22,rise+" cm",blue,14);
      for(let i=0;i<=10;i++)C(40+i*40,112,3,ink);
      const x=40+40*p,y=40+40*q;
      P([[x,112],[x-22,149],[x+22,149]],blue,2,steel,true);C(x,112,5,bg,blue);
      const end=old?40:110,z=112+.8*end;
      L(y,74,y,112,gold,1,true);A(y,112,y,h,gold);
      L(85,z,458,z,red,1.5,true);W(old?355:160,z+18,end+" cm",red);
      W(192,22,"F = "+n(f)+" N",f>(old?40:48)?red:mint);
      W(360,22,"↓ "+n(d)+" cm",d>end?red:mint);
      const move=(x,y)=>flag?[x,y,rise,flag]:[x,y,rise];
      if(q>2)u.drag("pivot","支点",x,159,a=>move(snap((a-40)/40,1,q-1),q));
      if(p<9)u.drag("hand","取っ手",y,63,a=>move(p,snap((a-40)/40,p+1,10)));
      return [rise===10&&f<=60&&d<=40,(old?"以前の課題の力は 40 N です。"+" · ":"")+"↑ "+rise+" cm · F = "+n(f)+" N · ↓ "+n(d)+" cm","手が遠いと必要な力は減るが、金の矢印の先が赤線を越えやすい。"];
    });

  lab("pulley-system","ドックのロープ掛け",
    "左下の固定端から右へ、上下の滑車の外側の溝に沿って一筆でロープを通し、上の滑車から端を垂らします。取っ手を下に引いて 240 N の箱を 1 m 上げます。力は 80 N 以下、引く長さは 3 m 以内です。",
    "下枠を引く部分だけを数える。各部分の張力は等しく、下枠が上がると同じ長さずつ短くなる。",
    [],[["reeve",67,69,101,35,135,69,135,145,169,179,203,145,203,69,237,35,271,69,271,146],["tail",271,164]],(s,u)=>{
      if(u.final){
        const fresh=s[0]===-1;
        const [n=0,end=0,...xy]=fresh?s.slice(2):s,posts=[];
        if(!fresh)u.archive?.("左下の固定端からロープを引き、右に向かって交互に滑車の外側を一筆で回そう。上の滑車から先端を下に垂らし、80 N 以下で 3 m 以内引いて 240 N の箱を 1 m 上げよう。");
        if(fresh&&end){
          const pulled=s[1]/10,force=240/n,locked=force>80,travel=locked?0:pulled;
          const h=travel/n,rise=26*h,handle=67+68*n,grip=86+26*travel;
          R(54,9,384,12,steel,dim);R(54,190-rise,384,12,steel,dim);
          L(54,190,438,190,dim,1.4,true);
          crate(193,202-rise,102,32,gold);R(218,204-rise,53,28,bg);
          W(244,220-rise,"240 N",gold,16);
          for(let i=0;i<n;i++){
            const x=101+68*i,d=i%2?1:-1,y=d===1?145-rise:69;
            L(x,y,x,i%2?190-rise:18,dim,4);disc(x,y,33,mint);
            path(20,q=>[x-34*cos(pi*q),y+d*34*sin(pi*q)],gold,3);
            const angle=-(i+1)*rise*d/34;
            L(x,y,x+22*cos(angle),y+22*sin(angle),ink,2);
            L(x-34,69,x-34,i?145-rise:190-rise,gold,3);
          }
          for(let i=0;i<=8;i++)L(handle+11,86+13*i,handle+(i%2?18:24),86+13*i,i>6?red:ink,1.5);
          L(handle,69,handle,grip,gold,3);
          R(handle-13,grip-7,26,14,locked||travel>3?red:gold,ink);
          R(16,15,26,139,steel,dim);C(29,32,7,locked?red:mint);W(28,65,n,ink,18);
          L(44,190,44,138,dim);for(let j=0;j<3;j++)L(33,190-j*26,55,190-j*26,ink);
          L(34,190-rise,61,190-rise,gold,3);
          u.drag("tail","自由端を下に引く",handle,grip,(_,y)=>locked?s:[-1,snap((y-86)/2.6,0,40),n,end],travel+" m");
          u.btn("reset","ロープを掛け直す",()=>[-1,0,0,0]);
          return [!locked&&travel<=3&&near(h,1),"F = "+force+" N · L = "+travel+" m · h = "+Math.round(h*1000)/1000+" m",
            locked?"80 N を超え、ブレーキが掛かりました。支えるロープの本数を増やします。":travel>3?"引いた長さが 3 m を超えました。支える本数が多すぎるのか、引き過ぎなのかを見分けます。":"上下の枠をつなぐ部分だけを数えます。下枠が 1 m 上がると、それぞれどれだけ短くなりますか。取っ手を引けないときはロープを掛け直せます。"];
        }
        R(54,9,384,12,steel,dim);R(54,190,384,12,steel,dim);
        for(const x of [60,430])R(x-3,22,6,167,steel,dim,1);
        crate(193,202,102,32,gold);R(218,204,53,28,bg);
        for(let i=0;i<5;i++){
          const x=101+68*i,y=i%2?145:69,d=i%2?1:-1;
          L(x,y,x,i%2?192:19,dim,5);disc(x,y,33,i<n?mint:blue);
          path(16,q=>[x-34*cos(pi*q),y+d*34*sin(pi*q)],i<n?mint:gold,3);
          posts.push([x-34,y],[x,y+d*34],[x+34,y]);
        }
        const saved=[[67,171]];for(let i=0;i<xy.length;i+=2)saved.push([xy[i],xy[i+1]]);
        if(xy.length)P(saved,end?mint:red,3);
        L(67,190,67,171,ink,4);W(243,222,"240 N",gold);
        const trace=points=>{
          let hit=0;
          for(let j=1;j<points.length&&hit<posts.length;j++){
            const [x,y]=points[j-1],[a,b]=points[j],parts=max(1,Math.ceil(hypot(a-x,b-y)/6));
            for(let k=0;k<=parts&&hit<posts.length;k++){
              const [tx,ty]=posts[hit];
              if(hypot(x+(a-x)*k/parts-tx,y+(b-y)*k/parts-ty)<23)hit++;
            }
          }
          const count=Math.floor(hit/3),[x,y]=points.at(-1);
          const free=count%2===1&&abs(x-(67+68*count))<=28&&y>=125;
          return [count,+free,...points.slice(1).flat().map((v,i)=>trim(v,2,i%2?238:478))];
        };
        if(fresh){
          u.trace("reeve","滑車の溝に通す",67,171,p=>{const path=trace(p);return [-1,0,...(path[1]?path.slice(0,2):path)]});
          u.legacyTrace("thread","滑車の溝に通す",67,171,trace);
        }else u.trace("thread","滑車の溝に通す",67,171,trace);
        return [!fresh&&n===3&&!!end,"N = "+n+(end?" · F = "+240/n+" N · "+n+" m":""),
          end?"力の倍率とロープを引く距離を比べよう。":"左下から上へ、最初の滑車の左、上、右を通る。次は下側を回ろう。"];
      }
      const k=s.length,t=s[k-1],j=k-1,end=k>=3&&t===0;
      for(const x of [48,338]){
        R(x-6,26,12,192,steel,dim);L(x-20,218,x+20,218,ink,4);
      }
      R(39,32,309,11,steel,dim);R(39,157,309,11,steel,dim);
      for(let j=0;j<5;j++){
        const x=82+j*54;
        if(j>=max(0,k-1)){
          L(x,44,x,61,steel,2);C(x,73,12,"none",steel);C(x,73,3,dim);
        }
      }
      for(const y of [39,163])L(348,y,405,y,dim,1,true);
      crate(145,168,110,44,blue);R(171,178,58,24,bg);W(200,190,"240 N");
      s.forEach((d,i)=>{
        const x=i?70+42*i-21:70,y=d?136:64;
        if(i){disc(x,y,21);L(x-21,y,x-21,d?64:136,gold,3);path(18,q=>[x+21*cos(pi*q),y+(d?21:-21)*sin(pi*q)],gold,3)}
        else {L(x,y,x,d?157:43,ink,4);C(x,y,7,gold)}
        if(end&&i===j)A(x+21,y,x+21,131,gold);
      });
      [0,1].forEach(i=>u.tap(i?"bottom":"top",i?"下枠":"上枠",405,39+i*124,()=>i===t?s.slice(0,-1):k<6?[...s,i]:s.slice(0,-1)));
      u.btn("undo","１区間戻す",k?()=>s.slice(0,-1):null);
      return [end&&240/j<=80&&j<=3,end?"F = "+n(240/j)+" N · "+j+" m":"N = "+max(0,j),"下枠に結んだ端も上に引く。同じ枠を押すと最後の操作を戻せる。"];
    });

  lab("contact-pressure","氷の上の荷台",
    "荷物を前後 2 本のレールに分けます。底板 1 枚の耐荷重は前回に対して薄い氷で ¾ 倍、厚い氷で 13/12 倍です。底板と荷物 2 箱を移して両脚を安全にします。台の重さは無視し、脚の間隔は 8 m のままです。",
    "荷物の移動で両脚が負担する力が変わり、底板の移動で全体の耐荷重が変わります。重い箱を 1 目盛り動かすと、圧力を保つには軽い箱を反対向きに何目盛り動かす必要がありますか。",
    [1,1,3],[["sole0",380,170],["rear",345,32],["front",275,76]],([a,b,j,w],u)=>{
      const z=w??j,x=100+35*j,center=(3*j+z)/4,left=75*(8-center),right=75*center,p=left/(5*a),q=right/(5*b);
      const unit=u.final?75*(8-u.prior[0][2])/u.prior[0][0]:150;
      const limits=u.final?[unit*.75/5,unit*13/60]:[30,30];
      for(let i=0;i<2;i++){
        const h=!u.final?36:i?49:30;
        R(21+219*i,181,219,h,i&&u.final?"#294f72":"#244665",blue);
        for(let j=1;j<=3;j++)L(21+219*i+55*j,181+h,13+219*i+55*j,186+h,blue,1);
      }
      R(60,100,360,11,steel,ink);
      if(u.final){
        for(const [v,y,c,i] of [[j,32,gold,0],[z,76,violet,1]]){
          L(100,y+18,380,y+18,dim,3);
          const X=100+35*v;
          for(let r=0;r<=8;r++)L(100+35*r,y+13,100+35*r,y+19,steel,1.4);
          const h=i?21:30;
          crate(X-h,y-14,2*h,30,c);
          W(51,y,i?"150 N":"450 N",c,15);
          W(425,y,v+" m",c,15);
          u.drag(i?"front":"rear",i?"手前の軽い箱":"奥の重い箱",X,y,r=>{
            const value=snap((r-100)/8.75,4,28)/4;
            return i?[a,b,j,value]:[a,b,value,z];
          });
        }
      }else crate(x-38,40,76,60,gold);
      for(let j=0;j<=32;j++)if(u.final||!(j%4)){
        const X=100+8.75*j;
        L(X,100,X,j%4?104:110,j%4?dim:ink,j%4?1:1.6);
      }
      if(!u.final)W(x,24,"600 N",gold);
      L(100+35*center,110,100+35*center,118,gold,1.8);
      W(240,158,(u.final?"xG = ":"x = ")+n(center,3)+" m",gold,16);
      [a,b].forEach((v,i)=>{
        const z=100+280*i;L(z,111,z,166,dim,12);
        L(z+(i?-38:38),112,z,148,steel,4);
        R(z-8,155,16,9,steel,dim);
        const reaction=i?right:left,X=z+(i?67:-67);
        A(X,171,X,171-.125*reaction,blue,2.5);
        W(z+(i?-71:71),129,n(reaction)+" N",blue,14);
        if([p,q][i]>limits[i])for(const d of [-1,1])
          P([[z+39*d,181],[z+48*d,190],[z+56*d,185],[z+69*d,205]],blue,1.6);

        for(let k=0;k<v;k++)R(z+(k-v/2)*36,165,35,15,steel,[p,q][i]>limits[i]?red:mint);
        W(z,197,n([p,q][i])+" kPa",[p,q][i]>limits[i]?gold:ink,16);
        if(u.final){
          if(v>1)u.drag("sole"+i,i?"右脚の底板":"左脚の底板",z,171,(x,y)=>{
            const t=i?-1:1;
            const moved=abs(x-(480-z))<=84&&abs(y-171)<55?t:0;
            return w==null?[a-moved,b+moved,j]:[a-moved,b+moved,j,w];
          });
        }else u.tap(i?"right":"left",i?"右脚":"左脚",z,134,()=>i?[a,a+b<4?b+1:1,j]:[a+b<4?a+1:1,b,j]);
      });
      if(u.final){
        // Prior single-crate records describe two packages directly behind
        // one another. Moving either package now frees the other one.
        if(w==null)u.legacy("load","荷箱",r=>[a,b,snap((r-100)/8.75,4,28)/4]);
        const capacity=5*(a*limits[0]+b*limits[1]);
        const why=capacity<600?"両脚の耐荷重の合計が総重量に届きません。荷物の移動では補えないので、底板の配分を確認します。":
          p>limits[0]?"耐荷重の合計は十分ですが左脚が過負荷です。右に 1 目盛り移す効果が大きいのはどちらの箱ですか。":
          "最小目盛りは 0.25 m です。右脚にかかる力は左脚まわりの 2 箱の力のモーメントの和で決まります。";
        return [p<=limits[0]&&q<=limits[1],"450 / 150 N → "+j+" / "+z+" m · "+"前回の 1 枚分"+" "+unit+" N · "+"総耐荷重"+" "+capacity+" N · "+
          n(left)+" / "+n(right)+" N · "+n(p)+" / "+n(q)+" kPa",why];
      }
      u.drag("load","荷箱",x,67,q=>[a,b,snap((q-100)/35,1,7)]);
      return [false,"x = "+j+" m · "+50*a+" / "+50*b+" cm² · "+n(left)+" / "+n(right)+" N · "+n(p)+" / "+n(q)+" kPa",
        "x は左の脚からの距離で、小目盛りは 0.25 m です。同じ敷板 1 枚でも左右で何 N ずつ支えられますか？ まず 4 枚で全体の重さを支えられるか確かめてください。"];
    });

  lab("truss-bridge","高さ制限のある三角橋",
    "支間 10 m の橋に水平材を戻した。頂点に下向き 6 kN、風で水平に 1.5 kN がかかる。頂点を動かし、左右から風を当てよう。両方の試験で鉛直反力を左 3 kN、右 4.2 kN 以下、水平材の張力を 4.8 kN 以下に保とう。",
    "頂点を高くすると水平材の張力は減るが、風の力の腕は長くなる。左端の水平位置は固定、右端は水平に動けるので、風が逆になると両端の鉛直反力も変わる。",
    [1,3,0,0,0],[["west"],["joint",278,79],["east"]],(state,u)=>{
      const [h,d,k,load=5,wind=0,seen=0]=state;
      for(const x of [13,392]){
        const b=u.final?x:x===13?240-38*d-37:240+38*d-38;
        R(b,196,75,26,steel,dim);
        for(let j=0;j<3;j++)L(b+16+j*21,197,b+9+j*21,220,dim,1.5);
        C(b+37,195,6,bg,dim);
      }
      for(let j=0;j<10;j++){
        const x=91+j*30;
        L(x,204,x+14,204,steel,2);L(x+9,208,x+21,208,steel,1);
      }
      if(u.final){
        // Left pin, right roller. The right reaction follows from
        // moments about the pin, including the horizontal load's arm h.
        const reactions=w=>{
          const right=(6*load+1.5*w*h)/10;
          return [6-right,right,right*(10-load)/h];
        };
        const safe=([l,r,t])=>l<=3.000001&&r<=4.200001&&t<=4.800001;
        const x=50+38*load,y=194-32*h,[left,right,tie]=reactions(wind);
        const okL=safe(reactions(-1)),okR=safe(reactions(1));
        const current=safe([left,right,tie]);
        for(const dx of [-13,0,13])C(430+dx,202,4,bg,ink,1);
        P([[50,191],[38,207],[62,207]],dim,2,steel,true);
        L(50,194,430,194,tie>4.800001?red:blue,6);
        for(let j=0;j<=10;j++)L(50+38*j,191,50+38*j,197,ink,1.4);
        P([[50,194],[x,y],[430,194]],ink,6);
        A(50,194,50,194-13*left,left>3.000001?red:mint,4);
        A(430,194,430,194-13*right,right>4.200001?red:gold,4);
        if(wind){
          A(x-77*wind,y,x-16*wind,y,blue,3);
          A(50,186,50-36*wind,186,blue,2.5);
        }
        L(x,y+15,x,190,dim,2,true);A(x,9,x,y-15,red,3);
        W(x<240?296:184,16,"6 kN",red,15);
        W(240,218,"T = "+n(tie,3)+" kN",tie>4.800001?red:blue);
        for(let i=0;i<2;i++){
          const z=i?50:430,dir=i?1:-1,reaction=i?left:right;
          const color=reaction>(i?3:4.2)+1e-6?red:i?mint:gold;
          W(z,19,n(reaction)+" kN",color);
          C(z,61,21,steel,wind===dir?blue:dim);
          for(let j=0;j<6;j++){
            const a=j*pi/3;
            L(z+13*cos(a),61+13*sin(a),z+19*cos(a+.25),61+19*sin(a+.25),blue,2.5);
          }
          A(z+17*dir,61,z+40*dir,61,wind===dir?blue:dim,3);
          W(z,99,!(seen&1<<i)?"—":(i?okR:okL)?"✓":"×",!(seen&1<<i)?dim:(i?okR:okL)?mint:red,18);
          u.tap(i?"east":"west",i?"右向きの風":"左向きの風",z,61,()=>[h,d,k,load,dir,seen|1<<i]);
        }
        u.drag("joint","橋頂の節点を移動",x,y,(p,q)=>{
          const H=snap((194-q)/3.2,15,45)/10,X=snap((p-50)/3.8,20,80)/10;
          const mask=H===h&&X===load?seen:wind>0?2:wind<0?1:0;
          return [H,d,k,X,wind,mask];
        });
        return [seen===3&&okL&&okR,
          "x = "+load+" m · h = "+h+" m · ↑ "+n(left)+" / "+n(right)+" kN · T = "+n(tie,3)+" kN",
          !wind?"左端はピン、右端は水平方向に動ける。片側の送風機を押して両端の上向きの反力を見よう。":
          !current&&tie>4.800001?"水平材が過負荷だ。頂点を上げて張力と両端の鉛直反力を観察しよう。":
          !current?"橋台が過負荷だ。荷重をその端から遠ざけるか、風の力の腕を短くしよう。":
          "頂点を動かすと逆向きの記録が消える。同じ形のまま反対の風も試そう。"];
      }
      const f=3*hypot(h,d)/h,x=240+38*d,y=195-38*h;

      const mobile=state.length>3;
      if(mobile){
        // J is the inward force at EACH support. The removable bar
        // can carry tension or compression until its pin comes free.
        const H=3*d/h,J=load,T=H-J,free=near(T,0);
        const point=t=>[79+39*sin((t-7.5)*.29),69-39*cos((t-7.5)*.29)];
        C(79,69,44,steel,dim);
        for(let j=0;j<=15;j++)C(...point(j),j%5?1.7:3,dim);
        L(79,69,...point(J),gold,3);W(79,69,J+"",ink,18);W(79,104,"kN",gold,14);
        u.drag("jack","橋台ジャッキ",...point(J),(p,q)=>{
          const j=snap(Math.atan2(p-79,69-q)/.145+15,0,30)/2;
          return j===J?state:[h,d,0,j,0];
        },J+" kN");
        for(const side of [-1,1]){
          const a=240+side*38*d;
          A(a,173,a+side*H*2.3,173,gold,2.5);
          A(a,212,a-side*J*2.3,212,mint,2.5);
        }
        if(!k)L(480-x,195,x,195,free?mint:T>0?blue:red,5);
        else L(480-x,195,x,195,dim,1.5,true);
        R(221,186,38,18,steel,wind||!free?red:mint,2);
        if(!k)L(240,184,240,206,free?mint:ink,4);
        W(240,224,"T = "+n(T,2)+" kN",free?mint:T>0?blue:red,16);
        W(390,62,2*d+" × "+h+" m",ink);
        W(390,84,wind?"固着":k?"取外し済み":"",wind?red:mint);
        P([[480-x,195],[240,y],[x,195]],h===3?mint:blue,6);
        A(240,17,240,y-16,gold);W(291,30,"6 kN",gold);
        u.tap("pin","つなぎ材のピンを抜き差し",240,195,()=>[h,d,k?0:+free,J, +(!k&&!free)]);
        u.legacy("tie","下弦材を着脱",()=>[h,d,1-k],"tap");
        u.drag("peak","頂点",240,y,(_,b)=>{
          const v=snap((195-b)/38,1,3);
          return v===h?state:[v,d,0,J,0];
        },h+" m");
        u.drag("span","支間",x,195,a=>{
          const v=snap((a-240)/38,2,5);
          return v===d?state:[h,v,0,J,0];
        },2*d+" m");
        return [false,2*d+" × "+h+" m · F = "+n(f)+" kN · J = "+J+" kN · T = "+n(T,2)+" kN","斜材は橋台を外に押します。ジャッキが弱いとつなぎ材に引張力、強いと圧縮力がかかります。力を抜いてからピンを外します。橋の形を変えるとピンが戻ります。"];
      }
      u.archive?.("支間を 10 m に広げて水平材を外し、固定した両橋台で横向きの力を受ける。各斜材の軸方向の圧縮力を最小にして、各橋台にかかる水平力を読もう。",null,"底辺の中央で下弦材を切り替えよう。スパンを固定し、頂点を上げると圧縮力と水平力はどうなる？");
      if(k){
        A(480-x,195,445-x,195,gold);A(x,195,x+35,195,gold);
        L(480-x,195,x,195,dim,1,true);
      }else L(480-x,195,x,195,blue,6);
      if(k){
        L(480-x,188,480-x,200,gold,4);L(x,188,x,200,gold,4);
      }
      R(228,191,24,8,steel,dim,2);
      u.tap("tie","下弦材を着脱",240,195,()=>[h,d,1-k]);P([[480-x,195],[240,y],[x,195]],h===3?mint:blue,7);
      A(240,17,240,y-16,gold);W(291,30,"6 kN",gold);W(240,229,d*2+" m");W(87,76,h+" m");
      L(125,81,125,195,dim,1,true);for(let i=0;i<=3;i++)L(118,81+i*38,132,81+i*38,dim,1);
      C(480-x,195,6,steel,dim);
      u.drag("peak","頂点",240,y,(_,b)=>[snap((195-b)/38,1,3),d,k]);
      u.drag("span","支間",x,195,a=>[h,snap((a-240)/38,2,5),k]);
      return [!k&&d>=4&&f<=5,2*d+" × "+h+" m · F = "+n(f)+(k?" kN · H = ":" kN · T = ")+n(3*d/h)+" kN","まず川を渡れる幅を確保し、次に三角形を高くしよう。"];
    });

  // One tooth of the jack is one centimetre. Both drops start at rest.
  // Compare the actual height/run, never rounded values on the protractor.
  function ratchet([run,h,test]){
    const trials=[h,h+1].map(height=>{
      const ratio=height/run;
      return {height,angle:Math.atan(ratio)*180/pi,ratio,slide:!!test&&ratio>.58};
    });
    const [low,high]=trials;
    return {trials,current:test?high:low,split:!!test&&!low.slide&&high.slide};
  }
  kit.studio.ratchet=ratchet;

  function tryRatchet(state,u){
    const [run,h,test]=state,{trials,current,split}=ratchet(state);
    if(run===16&&h===3&&!test){
      u.legacy("lift","傾斜を調整",(x,y)=>[snap(Math.atan2(212-y,x-40)*180/pi,5,50),0,90,0]);
      u.legacy("drop","放す",()=>[16,16,90,1],"tap");
      u.legacy("rough","放す",()=>[16,16,90,2],"tap");
    }
    const X=d=>25+13*d,Y=h=>196-13*h,x=X(run),y=Y(h);
    const board=deg=>{
      const a=rad(deg),c=cos(a),s=sin(a);
      return (l,b=0)=>[25+l*c-b*s,196-l*s-b*c];
    };
    const p=board(current.angle);
    L(25,196,268,196,dim,3);
    for(let i=8;i<=16;i++){
      L(X(i),197,X(i),i%2?203:207,ink,1.6);
      if(!(i%2))W(X(i),229,i+"",dim,15);
    }
    W(77,228,"d (cm)",dim,15);
    R(x-18,199,36,14,steel,mint,3);
    R(x-9,y,18,196-y,steel,dim,2);
    L(x,192,x,Y(current.height),gold,5);
    for(let j=1;j<=h;j++)L(x-10,Y(j),x+9,Y(j),ink,1.5);
    if(test){
      L(25,196,...board(trials[0].angle)(242),blue,2,true);
      L(x+13,y,x+13,y-13,ink,2);
    }
    L(x,y,x+26,y,gold,4);R(x+17,y-6,18,12,steel,gold,2);
    P([p(0),p(242),p(242,7),p(0,7)],ink,1.5,steel,true);
    C(25,196,7,steel,gold);C(x,Y(current.height),4,gold);
    if(current.slide){
      P([p(70,7),p(106,7),p(106,33),p(70,33)],dim,1.8);
      A(...p(88,20),...p(57,20),gold,3);
    }
    block((l,b=0)=>p(l,b+7),current.slide?34:88,36,26);
    W(76,24,"h₀ = "+h+" cm",gold,17);
    W(76,51,"d = "+run+" cm",mint,17);
    const result=t=>!test?"—":t.slide?"↙":"✓";
    for(const [j,t]of trials.entries()){
      const cy=40+70*j,c=j?mint:blue;
      R(289,cy-28,174,60,steel,c,5);
      W(350,cy-11,t.height+" / "+run,c,19);
      W(350,cy+14,n(t.angle,2)+"°",ink,17);
      W(426,cy+1,result(t),test&&t.slide?gold:ink,24);
    }
    L(316,211,445,211,steel,5);
    L(316,190,343,190,blue,4);
    L(415,177,445,177,mint,4);
    L(435,190,435,177,mint,2);
    C(378,196,24,steel,gold,3);
    W(378,157,"+1 cm",gold,16);
    u.drag("foot","脚までの距離 d",x,207,(X,Y)=>{
      if(abs(Y-207)>33||X<108||X>256)return state;
      const d=snap((X-25)/13,8,16);
      return d===run?state:[d,h,0];
    },run+" cm");
    u.drag("rack","最初の高さ h₀",x+26,y,(X,Y)=>{
      if(abs(X-x-26)>42||Y<69||Y>180)return state;
      const z=snap((196-Y)/13,3,8);
      return z===h?state:[run,z,0];
    },h+" cm");
    u.tap("notch","2 回続けて測る",378,196,()=>[run,h,1]);
    const a=h+"/"+run,b=(h+1)+"/"+run;
    const range=split?a+" ≤ μₛ < "+b:current.slide?"μₛ < "+a:"μₛ ≥ "+b;
    const observed=t=>test?result(t)+" "+(t.slide?"すべる":"静止"):"—";
    return [false,"tan θ = "+a+" "+observed(trials[0])+" · "+b+" "+observed(trials[1])+(test?" · "+range:"")];
  }

  lab("incline-friction-coefficient","最初の１ミリを捉える",
    "同じ接触面を傾斜と水平な引く力で調べます。水平な台の木片の重さは 10 N です。傾斜とリングを調整し、同時に放します。一方だけが滑り、tan θ と F／(10 N) の差が 0.025 以下になる組を探します。",
    "接線方向の力と垂直抗力の比は斜面で tan θ、水平面で引く力を重さで割った値です。止まった方が下限、滑った方が上限を示します。",
    [16,3,0],[["bank",213,82],["force",400,133],["pair"]],(state,u)=>{
      if(!u.phase&&state.length===3)return tryRatchet(state,u);
      const [a,l,h,recorded,pull]=state;
      const jack=u.prior[0]?.length===3?u.prior[0]:null;
      if(!jack){
        if(u.final?pull==null:recorded===1)u.archive?.();
        else u.archiveRecent?.();
      }
      // A student may adjust the slope again to check the outer marks
      // before continuing. Keep the paired apparatus even if untested.
      const k=recorded===3?0:recorded;
      if(u.final&&pull!=null){
        const angle=rad(a),r=Math.tan(angle),s=pull/100;
        const rampMoves=r>.58,flatMoves=s>.58,split=rampMoves!==flatMoves;
        const p=(d,b=0)=>[40+d*cos(angle)-b*sin(angle),182-d*sin(angle)-b*cos(angle)];
        const tip=theta=>[40+200*cos(rad(theta)),182-200*sin(rad(theta))];
        P([[40,182],p(200),[p(200)[0],182]],dim,1.4,bg,true);
        L(...p(0),...p(200),ink,5);block(p,k&&rampMoves?37:120,34,26);
        path(45,q=>tip(5+45*q),steel,2);
        for(let j=5;j<=50;j++)L(...tip(j),40+(j%5?205:211)*cos(rad(j)),182-(j%5?205:211)*sin(rad(j)),dim,1.2);
        for(const [v,c]of [[l,blue],[h,mint]]){
          const t=rad(v),d=jack?(v===l?180:222):200;
          const x=40+d*cos(t),y=182-d*sin(t);
          if(jack)L(x,y,...tip(v),c,1.7);
          if(jack&&v===h)P([[x-6,y],[x,y-6],[x+6,y],[x,y+6]],c,1,c,true);
          else C(x,y,5,c);
        }
        W(60,33,a+"°",gold,16);W(64,61,n(r,4)+"",ink,16);
        R(262,146,197,10,steel,dim);const x=k&&flatMoves?333:287;
        R(x-17,120,34,26,mint,dim,2);L(304,133,447,133,dim,1.5,true);
        const X=306+1.6*pull;
        if(x+17<X)S(x+17,133,X,133,6,4,ink);
        C(X,133,8,bg,gold,2);
        if(k&&flatMoves)A(287,101,333,101,gold,2.5);
        W(366,38,pull/10+" N",gold,16);W(366,66,s+"",ink,16);
        W(121,210,k?rampMoves?"↙":"✓":"—",k&&rampMoves?gold:mint,21);
        W(359,210,k?flatMoves?"→":"✓":"—",k&&flatMoves?gold:mint,21);
        u.drag("bank","傾斜を調整",...tip(a),(x,y)=>{
          const next=snap(Math.atan2(182-y,x-40)*180/pi,5,50);
          return jack&&a===next?state:[next,l,h,0,pull];
        },a+"°");
        u.drag("force","水平に引くリング",X,133,x=>{
          const next=snap((x-306)/1.6,5,95);
          return jack&&pull===next?state:[a,l,h,0,next];
        },(pull/10).toFixed(1)+" N");
        u.tap("pair","同時に放す",240,206,()=>[a,l,h,1,pull]);
        // Retain any tighter limit from the first pair. For example, a
        // 7/12 slip is a better upper limit than a later slip at 5.9 N.
        const lower=jack&&max(jack[1]/jack[0],rampMoves?0:r,flatMoves?0:s);
        const upper=jack&&min((jack[1]+1)/jack[0],rampMoves?r:Infinity,flatMoves?s:Infinity);
        const coarse=jack?jack[1]+"/"+jack[0]+"–"+(jack[1]+1)+"/"+jack[0]:l+"°–"+h+"°";
        const bound=jack?Math.floor(lower*1000)/1000+" ≤ μₛ < "+Math.ceil(upper*1000)/1000:
          split?Math.floor(min(r,s)*1000)/1000+" ≤ μₛ < "+Math.ceil(max(r,s)*1000)/1000:rampMoves?
          "μₛ < "+Math.ceil(min(r,s)*1000)/1000:"μₛ ≥ "+Math.floor(max(r,s)*1000)/1000;
        return [!!k&&split&&abs(r-s)<=.025,"概測"+" "+coarse+" · "+a+"°"+(k?rampMoves?" ↙":" ✓":"")+" · "+pull/10+" N"+(k?flatMoves?" →":" ✓":"")+" · Δ = "+n(abs(r-s),4)+(k?" · "+bound:""),
          !k?"青と緑の点は前回の静止角と滑った角度です。両方とも静止状態から同時に放します。":
          !split?rampMoves?"両方滑ったので上限しか分かりません。片方の面に沿う力を小さくします。":
          "両方止まったので下限しか分かりません。滑り始めに近いのはどちらですか。":
          "異なる結果を保ったまま二つの比を近づけます。"];
      }
      const p=ramp(a,230,40,212),slide=Math.tan(rad(a))>.58;
      const point=(q,r=230)=>[40+r*cos(rad(q)),212-r*sin(rad(q))];
      path(30,q=>point(5+q*45),dim,1.5);
      for(let j=5;j<=50;j++)L(...point(j,232),...point(j,j%5?236:243),j%5?steel:dim,1.3);
      C(40,212,6,bg,dim);if(l)C(...point(l,250),4,blue);if(h<90)C(...point(h,260),4,mint);
      if(k&&slide){
        P([p(120),p(156),p(156,30),p(120,30)],dim,1.4);
        A(...p(108,17),...p(59,17),mint,2.5);
      }
      block(p,k&&slide?32:138);
      R(105,187,54,22,bg);W(132,198,a+"°",gold);
      for(let i=0;i<2;i++){
        R(311,36+71*i,128,42,steel,i?mint:blue);
        L(319,42+71*i,429,42+71*i,dim,1);
      }
      W(375,58,"✓ "+(l?l+"°":"—"),blue,18);W(375,129,"↙ "+(h<90?h+"°":"—"),mint,18);
      u.drag("lift","傾斜を調整",...p(230),(x,y)=>[snap(Math.atan2(212-y,x-40)*180/pi,5,50),l,h,recorded>=2?3:0],a+"°");
      if(u.final&&h>l&&h<90){
        // Every release keeps the tightest measured limits. This lever
        // magnifies that interval only, down to the last degree.
        const X=d=>212+240*(d-l)/(h-l),base=217;
        L(212,base,452,base,ink,1.5);
        for(let i=l;i<=h;i++)L(X(i),base-4,X(i),base+(i%5?5:10),i===l?blue:i===h?mint:dim,i%5?1:2);
        W(221,190,l+"°",blue,16);W(446,190,h+"°",mint,16);
        C(X(trim(a,l,h)),base,6,mint);
        u.drag("vernier","範囲拡大目盛り",X(trim(a,l,h)),base,x=>[snap(l+(h-l)*(x-212)/240,l,h),l,h,0]);
      }
      const record=()=>[a,slide?l:max(l,a),slide?min(a,h):h,1];
      if(u.final)u.tap("drop","放す",375,176,record);
      else{
        // A narrow first pair must not strand a learner in coarse mode.
        // The coarse card keeps the outer observations, the fine readings
        // come from the two independent tests in the next phase.
        u.legacy("drop","放す",record,"tap");
        u.tap("rough","放す",375,191,()=>[a,slide?l:l?min(l,a):a,slide?h===90?a:max(h,a):h,2]);
      }
      if(!u.final&&k===2)return [false,"試験角"+" "+a+"° · "+(slide?"↙":"✓")+" · "+(l||"—")+"° / "+(h<90?h:"—")+"°","青は滑らなかった最大角、緑は滑った最小角だ。"];
      return [h-l===1,(u.final?"以前の課題では下の目盛りを使い、滑る角度と滑らない角度を 1° 差まで絞ります。"+" · ":"")+(Math.floor(Math.tan(rad(l))*1000)/1000)+" ≤ μₛ "+(h===90?"":"< "+Math.ceil(Math.tan(rad(h))*1000)/1000),"青は滑らなかった最大角、緑は滑った最小角だ。"];
    });

  lab("collision","ストロボ写真で見る衝突",
    "先ほど測った反発係数を使います。台車 A は 1 kg、B は 2 kg で、衝突前の速度はそれぞれ +5、−1 m/s です。右向きを正として、2 本の予測目盛りの矢印を衝突後の速度に合わせ、実際に衝突させて確かめます。",
    "反発係数は遠ざかる速さを近づく速さで割った値です。台車が変われば近づく速さも変わります。各車の速度にそれぞれの質量を掛けて、運動量の合計を確かめます。",
    [0,0,4,2],[["guessA",170,121],["guessB",328,186],["test"]],([f,a,b,material=2],u)=>{
      if(u.final){
        const [,pa,pb]=u.prior[0],e=(pb-pa)/4,spread=b-a,P=a+2*b;
        const diff=near(spread,6*e),momentum=near(P,3),match=diff&&momentum;
        const signed=v=>(v>0?"+":"")+v;
        rail(72,36,445);
        const actual=[1-4*e,1+2*e],xs=f?[226+27*actual[0],298+27*actual[1]]:[116,320];
        for(const [i,x] of xs.entries()){
          const c=i?blue:mint,V=f?actual[i]:i?-1:5;
          cart(x,72,c,59);
          for(let j=0;j<=i;j++)R(x-19,36-10*j,38,9,steel,c,1);
          W(i?439:41,15,(i+1)+" kg",c);
          const start=x+31*Math.sign(V);
          if(i)R(x-36,48,6,14,[gold,red,blue,violet][u.prior[0][3]??2]);
          A(start,47,start+14*V,47,gold,3);
          W(x,f?85:15,f?(i?"B":"A"):signed(V)+" m/s",gold,15);
          const y=121+65*i,v=i?b:a,X=240+35*v;
          R(54,y-19,372,38,steel,dim,3);
          for(let j=-10;j<=10;j++)L(240+17.5*j,y+6,240+17.5*j,y+(j%2?10:15),dim,1.3);
          L(65,y,415,y,dim,1);L(240,y-17,240,y+17,ink,1.5);
          A(240,y,X,y,c,3);W(27,y,i?"B":"A",c);
          u.drag(i?"guessB":"guessA",i?"B の衝突後の速度":"A の衝突後の速度",X,y,x=>{
            const s=snap((x-240)/17.5,-10,10)/2;
            return i?[0,a,s]:[0,s,b];
          },signed(v)+" m/s");
        }
        for(let j=-4;j<=4;j+=2)W(240+35*j,223,signed(j),dim,14);
        W(437,223,"m/s",dim,14);W(238,17,"e = "+n(e),ink);
        if(f){
          C(446,121,6,momentum?mint:red);C(446,186,6,diff?mint:red);
          // Exchange equal and opposite momenta without altering the
          // prediction's total. B takes half the change in speed of A.
          const lo=max(-5,Math.ceil(P-5)/2),hi=min(5,Math.floor(P+5)/2);
          if(hi-lo>=2){
            const X=v=>240+35*v;
            L(X(lo),154,X(hi),154,violet,3.2);
            for(let j=lo;j<=hi;j+=.5)L(X(j),148,X(j),160,violet,1.2);
            L(X(b),154,X(b),186,violet,1.2,true);
            L(X(b),154,X(a),121,violet,1.2,true);
            u.drag("exchange","全運動量を保ち力積を交換",X(b),154,x=>{
              const q=snap((x-240)/17.5,2*lo,2*hi)/2;
              return [0,P-2*q,q];
            });
          }
        }
        u.btn("test","衝突させて検証",f?null:()=>[1,a,b]);
        return [!!f&&match,
          "A / B = "+signed(a)+" / "+signed(b)+" m/s"+(f?" · p′ = "+n(P)+" kg·m/s "+(momentum?"✓":"×")+" · Δv = "+n(spread)+" m/s "+(diff?"✓":"×"):""),
          !f?"2 台が近づく速さを求め、先ほどの e から 2 本の矢印が表す速度の差を見積もります。":
          !momentum?"上のランプは運動量を判定します。B の質量は A の 2 倍です。B の速度を 1 目盛り変えると、運動量の合計はどれだけ変わりますか。":
          "全運動量は合っています。紫色の棒で両車に大きさが同じで逆向きの力積を与え、全運動量を保ったまま離れる速さを直せますか。"];
      }
      // Both photo strips start at the centre of their own cart at contact.
      // They measure displacements, not the separation of the two bumpers.
      const grade=material/4,dA=2*(1-grade),dB=2*(1+grade);
      const xa=f?180+40*dA:91,xb=f?238+40*dB:241;
      rail(75,22,452);
      for(const [i,x] of [xa,xb].entries()){
        cart(x,75,i?blue:mint);
        W(x,24,"1 kg",ink,14);
        if(f||!i)A(x+27,55,x+27+(f?12*(i?dB:dA):96),55,gold);
      }
      const pad=[gold,red,blue,violet][material];
      R(xb-34,47,7,20,pad);W(f?xb-54:357,25,["","Ⅰ","Ⅱ","Ⅲ"][material],pad,16);
      u.tap("pad","緩衝材を交換",xb-31,55,()=>[0,0,4,material%3+1]);
      if(!f){
        R(23,40,9,36,steel,dim,1);S(32,56,63,56,4,7,gold);
        W(190,27,"8 m/s",gold,14);
        u.tap("fire","台車 A を放す",45,56,()=>[1,a,b,material]);
      }
      W(381,99,"Δt = 0.25 s",dim,14);
      for(let j=0;j<2;j++){
        const y=123+57*j,c=j?blue:mint,reading=j?b:a;
        R(70,y-15,350,30,bg,steel,4);W(36,y,j?"B":"A",c);
        L(94,y,382,y,dim,1);L(94,y-14,94,y+14,c,1.5);
        for(let i=0;i<=16;i++)L(94+18*i,y+8,94+18*i,y+(i%4?11:15),dim,1);
        if(f){
          for(let i=0;i<3;i++){
            const x=94+36*i*(j?dB:dA);
            C(x,y,7,bg,c,1.8);C(x,y,3,c);
          }
          const X=94+72*reading;
          L(94,y-12,X,y-12,gold,2);L(X,y-15,X,y+15,gold,2);
          u.drag(j?"jawB":"jawA",j?"B の変位を測る":"A の変位を測る",X,y,x=>{
            const d=snap((x-94)/18,0,16)/4;
            return j?[1,a,d,material]:[1,d,b,material];
          },reading+" m");
        }
      }
      for(let i=0;i<=4;i++)W(94+72*i,218,i+" m",dim,14);
      return [false,f?"Δx = "+a+" / "+b+" m · Δxᵣ = "+n(b-a)+" m · e* = "+(b>=a?n((b-a)/4,4):"×"):"A / B = +8 / 0 m/s","2 枚の写真の原点は、どちらも衝突した瞬間の各台車の中心です。"];
    });

  lab("momentum-cons","ブレーキのない操車場",
    "いったん停止し、上の荷箱を隣の車両に移そう。外力で２両を再び +3、−2 m/s まで加速する。連結で失う運動エネルギーを下の目盛りで予測し、衝突を試そう。",
    "発車し直すと、全運動量は前回の 5 t·m/s からゼロに変わる。それぞれの衝突の前後では運動量が保存される。運動エネルギーは初回が 17.5 から 2.5 kJ、今回は 15 から 0 kJ に減り、損失はどちらも 15 kJ だ。",
    [1,1,0,-.4],[["transfer",373,129],["absorb",235,222],["join"]],([a,b,k,w,...slot],u)=>{
      const carrier=slot.length===3;
      const arrange=carrier?slot:[0,1,2].map(i=>i<a-1?-1:i<a+b-2?1:0);
      const {p,v,before,after,loss}=coupling(a,b);
      const ref=u.prior[0],swapped=ref&&a===ref[1]&&b===ref[0];
      const predict=u.final?w+" kJ":w+" m/s";
      const match=near(w,u.final?loss:v);
      rail(186);
      [a,b].forEach((m,i)=>{
        const x=k?240+43*(2*i-1):102+276*i,c=i?gold:blue;
        cart(x,186,c,84);
        for(let j=1;j<m;j++)crate(x-28,157-24*j,56,23,c);
        const d=i?-1:1;
        L(x+35*d,164,x+47*d,164,c,5);C(x+47*d,164,4,bg,c);
        if(k)L(235,164,245,164,mint,5);
        if(!k){
          A(x,64,x+(i?-54:81),64,c);
          W(u.final?x:i?416:64,30,(i?"−2":"+3")+" m/s",c);
          W(x+(i?59:-59),100,m+" t",c,16);
        }
        if(!u.final)u.legacy(i?"east":"west",i?"右の車両":"左の車両",
          ()=>i?[a,a+b===5?1:b+1,0,w]:[a+b===5?1:a+1,b,0,w],"tap");
      });
      if(k){
        W(240,26,"K = "+n(before)+" → "+n(after)+" kJ",ink,17);
        if(v)A(240,55,240+39*v,55,mint);
        else C(240,55,5,steel,mint);
        W(240,73,"v = "+n(v)+" m/s",mint,15);
      }else if(u.final){
        const old=coupling(ref[0],ref[1]);
        W(240,26,n(old.before)+" → "+n(old.after)+" kJ",dim,14);
        W(240,69,"K = "+n(before)+" kJ",ink,15);
      }else{
        // The three independent crates are interchangeable. Leaving a
        // crate on the gantry does not silently add it to the train.
        L(131,9,349,9,dim,4);
        for(const [i,d]of arrange.entries()){
          const position=arrange.slice(0,i).filter(k=>d===k).length;
          const x=d?240+138*d:164+76*i,y=d?145-24*position:30;
          if(!d){L(x,9,x,20,dim);crate(x-27,y-11,54,22,gold)}
          u.drag("crate"+i,["荷物 1","荷物 2","荷物 3"][i],x,y,p=>{
            const place=p<156?-1:p>324?1:0;
            if(place===d)return [a,b,0,w,...slot];
            const next=arrange.map((j,n)=>i===n?place:j);
            return [1+next.filter(d=>d===-1).length,1+next.filter(d=>d===1).length,0,w,...next];
          },"1 t");
        }
        W(240,61,(a+b-2)+" / 3",ink,15);
        // A pair of signed bars uses one common momentum scale.
        const q=3*a,r=2*b;
        L(240,91,240,155,dim,1.5);
        A(240,107,240+7*q,107,blue,4);A(240,135,240-7*r,135,gold,4);
        W(212,107,"+"+q,blue,15);W(268,135,"−"+r,gold,15);
        W(240,86,"t·m/s",dim,14);
      }
      if(u.final){
        const left=a===3,pin=k?(left?197:283):(left?102:378);
        u.drag("transfer","荷物を 1 箱もう一台へ",pin,121,x=>(left?x>270:x<210)?[b,a,0,w]:[a,b,k,w]);
        u.drag("absorb","失う運動エネルギーの予測",75+16*(w-5),222,x=>{
          const guess=5+snap((x-75)/8,0,40)/2;
          return [a,b,guess===w?k:0,guess];
        },w+" kJ");
      }else{
        if(k)u.btn("unload","積み込みに戻る",()=>[1,1,0,w]);
        u.drag("velocity","連結後の速度を予測",235+80*w,222,x=>{
        const guess=snap((x-235)/16,-10,10)/5;
        return [a,b,guess===w?k:0,guess,...slot];
      },w+" m/s");
      }
      L(75,222,395,222,dim);
      for(let j=0;j<=20;j++)L(75+16*j,217,75+16*j,227,dim);
      W(43,221,u.final?"5":"−2",dim,14);
      W(429,221,u.final?"25":"+2",dim,14);
      W(235,201,(u.final?"E* = ":"v* = ")+predict,k?(match?mint:red):gold,14);
      u.btn("join","発車・連結",a+b===5&&!k?()=>[a,b,1,w]:null);
      const speed=k?"v = "+n(v)+" m/s":"p = "+p+" t·m/s";
      const comparison=k?" · "+n(before)+" → "+n(after)+" kJ":"";
      const hint=!swapped?"衝突前に荷物を移そう。外力で各車両を前回と同じ速さまで加速し直すので、全運動量も計算し直そう。":
        "全運動量から共通の速度を求めよう。衝突前の２両の運動エネルギーの和から、連結後の運動エネルギーを引いてみよう。";
      return [k===1&&swapped&&match,
        a+" + "+b+" t · "+speed+" · "+(u.final?"E* ":"v* ")+predict+comparison,hint];
    });

  lab("impulse","受け止めて送り返す",
    "金枠内の 0.5 秒はグローブが力を加えません。両端の接点を左右に動かすと休止区間が移り、上に動かすとその区間の左向きの力が強くなります。質量 1 kg、右向き 3 m/s の球を 0.5 秒間止め、1 秒後に左向き 2 m/s で放します。",
    "前回の速度を示す破線は金色の丸で一瞬だけゼロになります。今度は手のひらで球の運動量を打ち消し、0.5 秒間静止させてから指で返します。",
    [2,-2],[["palm",140,62],["fingers",340,82]],([a,b,c],u)=>{
      if(u.final){
        // Each cam sets the force in one contact. Both share the same
        // 0.5 s dead band. A return with the right speed can still spill.
        const after=c??b,t=a/(c==null?20:40),x=40+400*t;
        const enter=3-b*t,leave=enter-after*(.5-t);
        const [p,q]=u.prior[0],prior=(p+q)/2,first=catchThrow(p,q);
        const Y=f=>122-5*f,V=v=>169-8*v;
        R(x,36,200,172,"#203951",gold);
        for(let i=0;i<=10;i++)L(40+40*i,34,40+40*i,210,steel,1,true);
        R(40,Y(b),x-40,5*b,"#134039",mint);
        R(x+200,Y(after),240-x,5*after,"#493b2b",gold);
        L(40,122,440,122,ink,1.5);L(40,V(0),440,V(0),dim,1.5,true);
        // The earlier straight line crossed zero once. The present
        // experiment needs a plateau there for the entire contact gap.
        L(40,V(3),440,V(first.w),dim,1.6,true);
        C(40+400*first.halt,V(0),5,"none",gold,1.75);
        P([[40,V(3)],[x,V(enter)],[x+200,V(enter)],[440,V(leave)]],mint,3);
        W(123,17,"−"+b+" N",mint,16);W(350,17,"−"+after+" N",gold,16);
        W(21,151,"v",ink,15);
        for(let i=0;i<=4;i++)W(40+100*i,226,i/4+" s",dim,14);
        W(x+100,49,"Δx = "+n(enter/2,3)+" m",near(enter,0)?mint:gold,15);
        R(x+45,89,110,14,steel,gold,3);
        for(const end of [0,1]){
          const X=x+200*end,y=Y(end?after:b);
          C(X,y,7,steel,end?gold:mint,2);
          u.drag(end?"fingers":"palm",end?"返球側の接点":"捕球側の接点",X,y,(r,s)=>{
            const value=snap((122-s)/5,end?4:6,16);
            return [snap((r-40-200*end)/10,2,18),end?b:value,end?value:after];
          });
        }
        u.drag("gap","休止区間を移動",x+100,96,r=>[snap((r-140)/10,2,18),b,after]);
        if(c==null){
          [6,8,10,12,14].forEach((f,i)=>u.legacy("glove"+i,"グローブの力 "+f+" N",()=>[a,f],"tap"));
          u.legacy("pause","休止区間を移動",x=>[snap((x-140)/20,1,9),b]);
        }
        return [near(enter,0)&&near(leave,-2),"J₀ = "+prior+" N·s · t₀(v=0) = "+first.halt+" s · F = −"+b+" / −"+after+" N · t = "+t+" s · v₁ = "+n(enter,3)+" m/s · v₂ = "+n(leave,3)+" m/s",
          near(leave,-2)&&!near(enter,0)?"終速度は前回と同じでも休止中に球が動いています。力積の配分をどこで変えればよいでしょうか。":
          near(enter,0)?"球は止まりました。残りの時間と返球の力でどれだけの力積を与えますか。":
          "上は左向きの力の大きさ、下は速度です。枠内の傾きがゼロなら、速度もゼロでしょうか。"];
      }
      const {v,w,end,halt,turn}=catchThrow(a,b);
      [a,b].forEach((f,i)=>{
        const x=60+180*i,y=100-11*f;
        R(x,min(100,y),180,abs(y-100),i?"#4f4033":"#1f434d",i?gold:mint);
        for(let j=0;j<5;j++)L(x+18+36*j,100,x+18+36*j,y,steel,1.5);
        for(let j=-8;j<=6;j++)L(x-4,100-j*11,x+4,100-j*11,dim,1);
        W(x+130,36,f+" N");
        u.drag(i?"send":"catch",i?"返す力":"受ける力",x+90,y,(_,q)=>i?[a,snap((100-q)/11,-8,6)]:[snap((100-q)/11,-8,6),b]);
      });
      L(46,100,446,100,dim);L(60,22,60,185,dim);L(240,47,240,187,dim,1,true);
      for(let i=0;i<3;i++)W(60+180*i,193,i/2+" s",dim,14);
      const X=x=>174+140*trim(x,-1,2);
      L(34,219,454,219,steel,4);
      for(let j=-10;j<=20;j++)L(X(j/10),215,X(j/10),j%5?222:227,dim,1.4);
      W(42,230,"−1 m",ink,14);W(442,230,"2 m",ink,14);
      if(turn!=null){
        L(174,212,X(turn),212,gold,3);C(X(turn),212,4,gold);
        L(X(turn),212,X(turn),221,dim);
        A(X(turn),221,X(end),221,mint,2.7);
      }else A(174,212,X(end),212,blue,2.7);
      u.trace("scoop","受けて返す",174,219,pts=>{
        // Inverse calibration of the two detented drives. Pointer speed
        // is irrelevant. Only the turning point and the release matter.
        const reach=trim(max(...pts.map(p=>p[0])),174,454);
        const release=trim(pts.at(-1)[0],34,454);
        if(reach===174||release>=reach)return [a,b];
        let pair=[a,b],best=Infinity;
        for(let i=-8;i<0;i++)for(let j=-8;j<0;j++){
          const r=catchThrow(i,j);
          if(r.w>=0)continue;
          const d=(reach-X(r.turn))**2+(release-X(r.end))**2;
          if(d<best){best=d;pair=[i,j]}
        }
        return pair;
      });
      return [false,"v(0.5) = "+v+" m/s · v(1) = "+w+" m/s · t(v=0) = "+(halt==null?"—":n(halt,3)+" s")+
        " · x = 0 → "+(turn==null?"":n(turn,3)+" → ")+n(end,3)+" m","ゼロ線より下は左向きの力だ。まず初めの運動量を前半の力積で打ち消そう。"];
    });

  // A ghost ball one diameter from the object ball sets the contact
  // normal. The cue still acts along the line from the tee to that ghost.
  function mirrorShot(old,d){
    const b=-old[0]/30,c=sqrt(1-b*b),v=old[1];
    const upper=[233+26*v*c*c,120-26*v*c*b];
    const lower=[233-30*c+26*v*b*b,120+30*b+26*v*c*b];
    const sy=120-old[0],x=233-30*cos(rad(d)),y=120-30*sin(rad(d));
    return {sy,upper,lower,angle:Math.atan2(y-sy,x-129)};
  }
  kit.studio.mirrorShot=mirrorShot;
  lab("collision2d","一打で二つのポケットへ",
    "ポケットは前の二つの到達点を上下に反転した位置です。紫のガイドを回すと、白い輪で接触時の白球の位置を示し、キューがそちらを向きます。キューを引いて突き、衝突の 1 秒後に両方を入れます。",
    "的球は球心を結ぶ方向の速度を得て、白球は接線方向の速度を保つ。２球が直角に分かれる。",
    [0,3],[["contact",171,167],["drawBack",49,138],["shoot"]],(state,u)=>{
      const [d,v,f,guide]=state;
      const former=!u.final&&!f&&(d!==0||v!==3);
      if(former)u.archive?.("右へ進む手球が等質量の静止球に完全弾性衝突する。的球を右下へ飛ばし、衝突後の速さを手球 3 m/s、的球 4 m/s にしよう。矢印とポケットの位置は？");
      if(u.final&&!guide)u.archive?.("白球を下側の発射点に替えた。キューの後端で角度と引く長さを決めてから突こう。等質量で摩擦のない完全弾性衝突で、衝突の 1 秒後に 2 球を別々のポケットに入れよう。");
      if(u.final){
        // Project the relative velocity onto the line joining the centers at first contact.
        const j=guide?mirrorShot(u.prior[0],d):null;
        const sy=j?.sy??138,angle=j?.angle??rad(d),tx=cos(angle),ty=sin(angle);
        const along=104*tx+(120-sy)*ty,offset=(120-sy)*tx-104*ty;
        const hit=abs(offset)<=30,t=along-sqrt(max(0,900-offset*offset)),px=129+t*tx,py=sy+t*ty;
        const nx=(233-px)/30,ny=(120-py)/30,normal=v*(tx*nx+ty*ny);
        const X=233+26*normal*nx,Y=120+26*normal*ny,x=px+26*(v*tx-normal*nx),y=py+26*(v*ty-normal*ny);
        poolTable(j?.upper,j?.lower);
        const reach=guide?20+12*v:16*v;
        const handle=[129-reach*tx,sy-reach*ty];
        L(...handle,129,sy,gold,6);
        L(...handle,handle[0]+5*v*tx,handle[1]+5*v*ty,dim,8);C(233,120,15,gold);
        L(129,sy,129+(hit?t:205)*tx,sy+(hit?t:205)*ty,dim,2,true);
        if(guide){
          const at=a=>[233-78*cos(rad(a)),120-78*sin(rad(a))];
          path(24,t=>at(-65+105*t),violet,1.5);
          L(...at(d),233,120,violet,1.7,true);
          C(px,py,15,"none",ink,1.5);
          u.drag("contact","接触ガイドを回す",...at(d),(x,y)=>{
            const next=snap(Math.atan2(120-y,max(1,233-x))*180/pi,-65,40);
            return next===d?state:[next,v,0,1];
          });
          u.drag("drawBack","キューに沿って引く",...handle,(x,y)=>{
            const next=snap(((129-x)*tx+(sy-y)*ty-20)/12,1,6);
            return next===v?state:[d,next,0,1];
          });
          u.tap("shoot","突く",129,sy,f?null:()=>[d,v,1,1]);
        }
        C(f&&hit?px:129,f&&hit?py:sy,15,ink);
        if(f&&hit){
          const ray=(a,b,x,y,c)=>{
            const q=max(1,(x-a)/(453-a),(x-a)/(26-a),(y-b)/(225-b),(y-b)/(15-b));
            A(a,b,a+(x-a)/q,b+(y-b)/q,c);
          };
          // Both arrows show one second after contact. The line of
          // centers gives the normal, perpendicular to the cue ball's exit.
          L(px-21*nx,py-21*ny,233+21*nx,120+21*ny,ink,1.8,true);
          if(abs(offset)>1){
            const s=-Math.sign(offset),a=-s*ny,b=s*nx;
            P([[px+8*nx,py+8*ny],[px+8*(a+nx),py+8*(b+ny)],[px+8*a,py+8*b]],bg,1.6);
          }
          ray(px,py,x,y,mint);ray(233,120,X,Y,gold);
        }
        W(104,40,-d+"° · "+v+" m/s");
        if(guide){
          const score=f&&hit&&hypot(X-j.upper[0],Y-j.upper[1])<8&&hypot(x-j.lower[0],y-j.lower[1])<8;
          return [score,"φ = "+(-d)+"° · v = "+v+" m/s"+(f?" · v₁ = "+n(v*abs(offset)/30)+" · v₂ = "+n(normal)+" m/s":""),"接触時に中心を結ぶ線に沿って進むのはどちらですか。その球を同じ色のポケットに向け、前に測った速さからキューの引き具合を確かめます。"];
        }
        u.drag("pullCue","キューを引いて狙う",...handle,(x,y)=>[
          3*snap(Math.atan2(138-y,max(1,129-x))*60/pi,-6,6),snap(hypot(129-x,138-y)/16,1,6),0
        ]);
        u.btn("strike","突く",f?null:()=>[d,v,1]);
        return [!!f&&hit&&hypot(X-316.2,Y-57.6)<8&&hypot(x-255.8,y-200.4)<8,
          "θ = "+(-d)+"° · v = "+v+" m/s"+(f?(hit?" · v₁ = "+n(v*abs(offset)/30)+" · v₂ = "+n(normal)+" m/s":" · 衝突なし"):""),
          f&&hit?"直角の印は中心線と白球の接線です。向きが合っていれば、二つの矢印の長さはそれぞれどれだけ足りませんか。":!hit?"破線が的球のそばを通るようにキューを動かそう。":"前の二つの速さと比べよう。引く長さが入射速度を、後端の上下動が衝突位置を変える。"];
      }
      const b=d/30,a=sqrt(1-b*b),x=233-a*30,y=120+d;
      const X=233+26*v*a*a,Y=120-26*v*a*b,p=x+26*v*b*b,q=y+26*v*a*b;
      poolTable(former?undefined:null);
      L(51,y,96,y,gold,6);
      for(let i=-3;i<=3;i++)L(79,120+9*i,85,120+9*i,dim,1);
      L(98,y,x,y,dim,1,true);C(x,y,15,ink);C(233,120,15,gold);// One-second light traces carry a one-metre graduation. Stop the
      // drawing at the table edge without changing either velocity.
      const ray=(x,y,X,Y,c)=>{
        const u=X-x,w=Y-y,h=hypot(u,w);
        if(h<.5)return;
        const clip=max(1,u/(443-x),u/(36-x),w/(215-y),w/(25-y));
        A(x,y,x+u/clip,y+w/clip,c,3);
        for(let i=26;i<h/clip-5;i+=26){
          const a=x+u*i/h,b=y+w*i/h;
          L(a-5*w/h,b+5*u/h,a+5*w/h,b-5*u/h,ink,1.7);
        }
      };
      ray(233,120,X,Y,gold);ray(x,y,p,q,mint);
      if(!former){
        L(58,66,84,66,dim,2);
        for(const j of [58,84])L(j,62,j,70,dim,1.3);
        W(123,66,"1 m/s",ink,14);
      }
      W(115,39,v+" m/s");L(47,198,175,198,dim,5);
      const aim=(_,r)=>[snap((r-120)/3,-9,9)*3,v],speed=a=>[d,snap((a-45)/16,1,7)];
      u.legacy("white","白球の進路",aim);u.legacy("cue","キューの速さ",speed);
      u.drag("spot","白球の進路",105,y,(p,q)=>abs(q-y)<1.5?state:[...aim(p,q),...(former?[]:[1])],"b / 2r = "+n(b));
      u.drag("springCue","キューの速さ",45+16*v,198,x=>abs(x-45-16*v)<8?state:[...speed(x),...(former?[]:[1])],v+" m/s");
      return [hypot(X-316.2,Y-57.6)<8&&hypot(p-255.8,q-200.4)<8,"b / 2r = "+n(b)+" · v₁ = "+n(v*abs(b))+" · v₂ = "+n(v*a)+" m/s","まずエネルギー保存から入射の速さを求め、手球をずらす側を選ぼう。"];
    });

  function bayDrift(tick,order){
    // Every projectile has a prescribed GROUND momentum. Between
    // ejections, divide the remaining momentum by the remaining mass.
    const t=[0],x=[0];let p=0;
    for(const [i,j]of order.slice(0,3).entries()){
      p-=[-3,5,-4,2][j];
      const dt=i===1?tick/8:1;
      t.push(t[i]+dt);x.push(x[i]+dt*p/(4-i));
    }
    // Retain one vertical scale for the chosen order, including both
    // extremes of the time slider, so a longer wait preserves slopes.
    const rate=t.length>2?(x[2]-x[1])/(tick/8):0;
    const extent=x.flatMap((v,i)=>i<2?[v]:[v+(.5-tick/8)*rate,v+(4-tick/8)*rate]);
    const scale=21/max(1,...extent.map(abs));
    return {t,x,plot:t.map((v,i)=>[45+58*v,205-scale*x[i]])};
  }
  kit.studio.bayDrift=bayDrift;
  lab("recoil","宇宙船の荷降ろし",
    "空の船と荷物は各 1 kg。ハッチから 4 個を線で結び、表示された地上基準の運動量で放出します。間隔は 1 秒で、2 個目と 3 個目の間だけ調整できます。常に運動量を ±3 N·s 以内に保ち、原点から 5 cm 以内で静止させます。",
    "反動による運動量は荷物の運動量と逆向きです。放出順で各区間の速度が決まり、待ち時間で変位が変わります。最後に静止しても原点に戻るとは限りません。",
    [0,0,0],[["dispatch",104,78,316,78,206,146,400,146],["pause",255,208]],(state,u)=>{
      const fresh=u.final&&state[0]===-1,[m,p,h,...order]=fresh?state.slice(2):state;
      const limit=u.final?3:4;
      if(!fresh)for(let j=-limit;j<=limit;j++)L(240+20*j,192,240+20*j,213,j?steel:ink,1.5);
      if(u.final){
        const sites=[[104,78],[316,78],[206,146],[400,146]],load=[-3,5,-4,2];
        R(20,16,440,159,"#173551",dim,30);
        for(let j=0;j<9;j++){
          const x=52+44*j;
          L(x,20,x+15,20,steel,4);L(x,171,x+15,171,steel,4);
        }
        R(30,117,40,48,steel,dim,7);
        for(let i=0;i<4;i++)C(151+i*42,29,4,i<m?mint:steel,dim,1);W(55,105,"↗",mint);
        if(order.length)P([[55,144],...order.map(i=>sites[i])],h>3?red:mint,4);
        sites.forEach(([x,y],i)=>{
          const pos=order.indexOf(i);
          R(x-30,y-20,60,40,bg,pos<0?dim:mint,8);
          for(const d of [-1,1])L(x+18*d,y-19,x+18*d,y+19,pos<0?gold:dim,2);
          W(x,y,pos<0?"~":pos+1,ink);
          W(x,y-35,load[i]+" N·s",load[i]>0?mint:gold,15);
        });
        const plan=points=>{
          const route=[];let p=0,peak=0;
          for(let j=1;j<points.length;j++){
            const [x,y]=points[j-1],[a,b]=points[j],r=a-x,s=b-y;
            const hits=[];
            sites.forEach(([X,Y],i)=>{
              if(route.includes(i))return;
              const q=trim(((X-x)*r+(Y-y)*s)/(r*r+s*s||1),0,1);
              if(hypot(X-x-q*r,Y-y-q*s)<=27)hits.push([i,q]);
            });
            hits.sort((a,b)=>a[1]-b[1]);
            for(const [i] of hits){route.push(i);p-=load[i];peak=max(peak,abs(p))}
          }
          return [route.length,p,peak,...route];
        };
        if(fresh){
          const tick=state[1],{x,plot}=bayDrift(tick,order);
          u.trace("dispatch","放出順を線で結ぶ",55,144,p=>[-1,tick,...plan(p)]);
          u.legacyTrace("order","放出順を描く",55,144,plan);
          const time=1+tick/8,X=45+58*time;
          L(45,205,393,205,dim);L(45,179,45,229,dim);
          for(let j=0;j<=6;j++)L(45+58*j,200,45+58*j,210,dim);
          W(20,205,"x",ink);W(406,211,"t",dim,14);
          if(m){
            P(plot,h>3?red:mint,2.5);
            for(const [x,y]of plot.slice(1))C(x,y,3.6,bg,h>3?red:mint,1.3);
          }
          L(X,178,X,228,gold,2.1);C(X,208,6,bg,gold,2);
          W(439,187,tick/8+" s",gold,14);
          W(439,226,n(x.at(-1),3)+" m",abs(x.at(-1))>.05?gold:mint,14);
          u.drag("pause","3 個目の放出時刻",X,208,x=>[-1,snap((x-103)*8/58,4,32),m,p,h,...order],tick/8+" s");
          return [m===4&&p===0&&h<=3&&abs(x.at(-1))<=.05,m+"/4 · p = "+p+" N·s · max = "+h+" N·s · Δt = "+tick/8+" s · Δx = "+n(x.at(-1),3)+" m",
            h>3?"どの荷物で上限を超えたか確認します。待ち時間を変えても反動の運動量は変わりません。":"反動の運動量をそのときの残りの質量で割ると漂う速度になります。下のグラフの傾きを見ます。ほかの 2 区間の変位を打ち消すには、2 個目の放出後に何秒間戻りますか。"];
        }
        u.archive?.("ハッチから出発し、四つの荷物を順に通る経路を描こう。各荷物は表示の対地運動量で放出する。宇宙船と残りの荷物の運動量の大きさは常に 3 N·s 以内で、最後は静止させる。","射出するたび残った系の運動量は逆向きに変化する。順番によって途中の最大値が変わる。");
        L(180,205,300,205,mint,7);A(240,205,240+20*p,205,h>3?red:ink);
        u.trace("order","放出順を描く",55,144,plan);
        return [m===4&&p===0&&h<=3,m+"/4 · p = "+p+" N·s · max = "+h+" N·s · "+order.map(i=>load[i]).join(" → "),
          "どの放出で緑の範囲を超えるか見よう。ハッチから描き直し、後で出す荷物をよけて通れる。"];
      }
      R(43,83,394,75,steel,ink,30);
      for(const d of [-1,1]){
        const p=240+195*d;
        P([[p,101],[p+20*d,110],[p+20*d,130],[p,140]],dim,2,bg,true);
        R(p-4,103,8,34,steel,dim);
      }
      for(let j=0;j<4;j++)C(108+88*j,89,3,blue);
      [-3,5,-4,2].forEach((z,i)=>{
        const x=105+90*i,c=m&1<<i?dim:z>0?mint:gold;
        A(x,62,x+z*8,62,c);W(x,34,z+" N·s",c,14);
        if(!(m&1<<i))crate(x-28,96,56,50,c);
        else R(x-28,96,56,50,bg,dim);
        u.tap("abcd"[i],z+" N·s",x,121,()=>m&1<<i?[m,p,h]:[m|1<<i,p-z,max(h,abs(p-z))]);
      });
      L(160,201,320,201,mint,6);A(240,201,240+20*p,201,h>4?red:ink);
      u.btn("again","全て戻す",()=>[0,0,0]);
      return [m===15&&p===0&&h<=3,"p = "+p+" N·s · max = "+h+" N·s","緑が許容範囲だ。大きな運動量の荷物の前に逆向きの荷物を放そう。"];
    });

  lab("ballistic-pendulum","二つの速度計",
    "粘土が 198 m/s で振り子に当たります。粘土を選んで振り子の質量を調整し、一体になってから先ほどの旗の 2 倍の高さまで上げます。高さの誤差は 0.5 cm 以内。衝突直後の速度ゲートも誤差 0.025 m/s 以内に設定します。",
    "短い衝突では水平運動量がほぼ保存されるが、付着で運動エネルギーは減る。その後の上昇で残った運動エネルギーが位置エネルギーに変わる。",
    [1,8,0],[["clay3"],["ballast",276,214],["match",167,111],["impact"]],([v,h,f,m=0,mass],u)=>{
      const fresh=u.final&&mass!=null;
      if(u.final&&!fresh)u.archive?.("入射速度は 198 m/s、おもりは 990 g。粘土を一つ選び、衝突してくっついた後 20 cm 上がるようにしよう。高さの許容差は 0.5 cm。衝突直後の予想速度も 0.025 m/s 以内に設定しよう。");
      R(227,14,212,10,steel,dim);
      L(434,24,434,203,steel,6);L(414,203,452,203,dim,4);
      R(243,22,16,16,steel,dim);
      for(let j=0;j<=10;j++){
        const a=j*.15;
        L(251+151*sin(a),33+151*cos(a),251+157*sin(a),33+157*cos(a),steel,2);
      }
      R(35,92,194,67,"#193149",steel,6);
      R(55,107,160,9,bg,dim,2);
      for(let j=0;j<=16;j++)L(55+j*10,116,55+j*10,j%4?121:126,dim,1);
      marks(55,215,130,4,i=>i);
      const gate=x=>[snap((x-55)/4,0,40)/10,h,0,...(u.final?[m]:[])];
      if(fresh&&h===20)u.legacy("gate","速度計",gate);
      u.drag(fresh?"match":"gate","速度計",55+40*v,111,x=>{
        const s=gate(x);
        return fresh?[s[0],h,s[0]===v?f:0,m,mass]:s;
      },v+" m/s");
      if(u.final){
        const speed=198*m/((mass??990)+m),height=100*speed**2/(2*g),y=183-2.4*height;
        path(35,t=>[251+150*sin(t*1.51),33+150*cos(t*1.51)],dim);
        const Y=f?y:183,X=251+sqrt(max(0,150**2-(Y-33)**2));
        L(251,33,X,Y,blue);C(251,33,6,ink);C(X,Y,17,gold);
        for(const x of [62,159]){
          L(x,189,x,210,dim,5);L(x-13,210,x+13,210,dim,4);
        }
        R(26,171,168,24,steel,dim,4);
        R(31,176,163,14,bg,steel);
        R(187,168,11,30,steel,ink,2);
        for(let x=36;x<146;x+=12)L(x,174,x+6,192,dim,1.5);
        if(m){
          C(f?X-13:202,f?Y:183,4+m*.2,red);
          if(!f)A(210,183,232,183,red,2);
        }
        if(f)L(251,33,251,183,dim,1,true);
        const goal=183-2.4*h;
        L(261,goal,429,goal,mint,2,true);W(336,45,h+" cm",mint);
        if(fresh){
          // Slide equal 10 g weights into the bob. All mass is
          // modelled at its centre, so the pendulum length is unchanged.
          const grip=261+(mass-810)/2;
          L(261,214,421,214,dim,3);
          for(let i=0;i<=32;i++)L(261+5*i,208,261+5*i,i%4?214:219,dim,1.4);
          L(261,214,grip,214,gold,6);R(grip-6,204,12,20,steel,gold);
          W(332,190,mass+" g",gold,16);
          u.drag("ballast","振り子のおもり",grip,214,x=>{
            const M=810+10*snap((x-261)/5,0,32);
            return [v,h,M===mass?f:0,m,M];
          },mass+" g");
        }
        [6,8,10,12,14].forEach((q,i)=>{
          const x=37+44*i;
          C(x,43,13+q/4,q===m?"#664323":steel,q===m?gold:dim);
          W(x,75,q+" g",q===m?gold:ink,14);
          u.tap("clay"+i,q+" g",x,43,()=>fresh?[v,h,0,q,mass]:[v,h,0,q]);
        });
        u.btn("impact","粘土を衝突させる",m&&!f?()=>fresh?[v,h,1,m,mass]:[v,h,1,m]:null);
        return [!!f&&near(v,speed,.025)&&near(height,h,.5),(fresh?"M = "+mass+" g · ":"")+"m = "+m+" g · v* = "+v+" m/s"+(f?" · v = "+n(speed)+" m/s · h = "+n(height)+" cm":""),
          fresh?"高さが 2 倍になると最下点での速さは何倍ですか。まず速度ゲートで予測し、衝突後は粘土と振り子が一緒に動くことを考えます。振り子が重いほど一体になった速さは小さくなります。":"20 cm から最下点での速さを求めよう。衝突後は粘土も振り子の質量に含めよう。"];
      }
      const speed=sqrt(2*g*h/100),accurate=near(v,speed,.025),y=183-3.5*h;
      const x=251+sqrt(max(0,150**2-(y-33)**2));
      path(35,t=>[251+150*sin(t*1.51),33+150*cos(t*1.51)],dim);
      L(250,y,429,y,mint,2,true);P([[432,y],[451,y-9],[451,y+9]],mint,2,mint,true);
      L(251,33,x,y,f?dim:blue,f?1.5:2,!!f);
      if(f){
        C(x,y,16,"none",dim,1.5);
        L(251,33,251,183,blue,2);
        if(speed)A(232,183,232-44*speed,183,accurate?mint:red,3);
        W(112,213,"v = "+n(speed,3)+" m/s",accurate?mint:red);
      }else{
        const q=Math.atan2(x-251,y-33);
        if(h)A(x-20*cos(q)-15,y+20*sin(q),x-39*cos(q)-15,y+39*sin(q),dim,2);
      }
      C(251,33,6,ink);C(f?251:x,f?183:y,17,gold);
      W(125,37,"h = "+h+" cm");W(125,69,"990 g",gold);
      u.drag("flag","高さの旗",425,y,(_,b)=>[v,snap((183-b)/3.5,0,40),0],h+" cm");
      u.btn("release","旗から振り子を放す",f===1?null:()=>[v,h,1]);
      return [!!f&&h===10&&accurate,"v* = "+v+" m/s · h = "+h+" cm"+(f?" · v = "+n(speed,3)+" m/s"+(accurate?" · ✓":" · ×"):""),
        "放す高さと最下点の速さを比べよう。"];
    });

  lab("center-of-mass","ドローンのつり板",
    "カメラと電池は固定です。1 kg と 2 kg のおもりを板の下の 2 本のレールに沿って動かします。中央を越えて引くとレールを交換できます。各レールに 1 個載せ、重心をつり点に戻します。おもり 2 個のつり点を通る鉛直軸まわりの慣性モーメントの合計を 16 kg·目盛り² 以下にします。",
    "手前と奥のレールを入れ替えると奥行き方向のずれが変わります。レールに沿って重い方を 1 目盛り動かすと、軽い方を 2 目盛り動かすのと同じ効果があります。",
    [5,2,-2],[["lightRail",200,160],["heavyRail",240,80]],([a,b,j,w=0,r=0,t=0,Lx,Hx,side],u)=>{
      R(52,20,376,200,"#17344e",dim,10);
      for(const x of [64,416])for(const y of [32,208]){
        C(x,y,6,steel,dim,1);L(x-3,y+2,x+3,y-2,ink,1.5);
      }
      L(240,40,240,200,steel,6);L(80,120,400,120,steel,6);
      for(let i=-8;i<=8;i++)L(240+20*i,40,240+20*i,200,dim,1,true);
      for(let i=-4;i<=4;i++)L(80,120+20*i,400,120+20*i,dim,1,true);
      [[-6,1],[0,j]].forEach(([x,y])=>{R(219+20*x,108+20*y,42,24,bg,blue);
        for(const d of [-1,1])R(237+20*x+d*13,104+20*y,6,5,d<0?dim:red);
        if(!u.final)W(x===0?196:240+20*x,120+20*y,"1 kg",blue,15)});
      const x=240+20*a,y=120+20*b,pair=side!=null;
      const dx=pair?(2*a-6+Lx+2*Hx)/7:(2*a-6+w*r)/(4+w);
      const dy=pair?(2*b+j+1-side)/7:(2*b+j+1+w*t)/(4+w);
      C(x,y,30,bg,gold);C(x,y-6,14,steel,dim);C(x,y-6,9,bg);C(x-4,y-9,3,blue);if(!u.final)W(x,y+24,"2 kg",gold,15);C(240,120,9,bg,mint);A(240,120,240+20*dx,120+20*dy,red);
      if(u.final&&pair){
        const ox=(2*a-6)/4,oy=(2*b+j+1)/4;
        for(const sign of [-1,1]){
          L(80,120+40*sign,400,120+40*sign,dim,4);
          for(let j=0;j<=16;j++)C(80+20*j,120+40*sign,2,bg);
        }
        for(const [i,v,c]of [[1,Lx,gold],[2,Hx,violet]]){
          const x=240+v*20,y=120+20*side*(i===1?1:-1);
          W(27,y,i+" kg",c,14);R(x-13,y-13,26,26,"none",c,3);
          if(i===2)R(x-17,y-17,34,34,"none",c,1.6);
          u.drag(i===1?"lightRail":"heavyRail",i===1?"軽いおもりの台":"重いおもりの台",x,y,(p,q)=>{
            const slot=snap((p-240)/20,-8,8),which=q===120?side:(q>120?2:-2)*(i===1?1:-1);
            return [a,b,j,0,0,0,i===1?slot:Lx,i===2?slot:Hx,which];
          });
        }
        C(240+20*ox,120+20*oy,6,"none",dim,1.6);
        C(240+20*dx,120+20*dy,4,red,ink,1);
        // The clips are point loads, two grid units from the centre
        // rail. Cancelling first moments need not keep yaw inertia low.
        const I=12+Lx*Lx+2*Hx*Hx;
        for(const [u,v]of [[Lx,side],[Hx,-side]])L(240,120,240+20*u,120+20*v,I>16?red:mint,1.2,true);
        return [dx===0&&dy===0&&I<=16,"元の重心"+" ("+ox+", "+oy+") · x₁ / x₂ = "+Lx+" / "+Hx+" · Δx = "+n(dx)+" · Δy = "+n(dy)+" · I = "+I+" "+"kg·目盛り²",
          !dx&&!dy&&I>16?"板はつり合いましたが、おもりが中心から遠すぎます。質量モーメントを保って 2 個を中心に近づけます。慣性モーメントは質量と距離の 2 乗の積の和です。":
          dy?"下向きを正とします。両レールは中心から等距離です。重い方をどちらに置きますか。":
          "奥行きのずれは消えました。元の 4 kg の機材が半目盛りずれていた分の水平方向の質量モーメントをどう補いますか。"];
      }
      if(u.final){
        W(128,11,"2 × 1 kg",blue,15);W(356,11,"2 kg",gold,15);
        const old=[240+20*(2*a-6)/4,120+20*(2*b+j+1)/4];
        C(...old,5,bg,dim,1.5);
        if(w){
          L(...old,240+20*r,120+20*t,dim,1.8,true);
          C(240+20*dx,120+20*dy,6,red,ink,1);
        }
        [1,2].forEach((m,i)=>{
          W(27,54+i*105,m+" kg",w===m?gold:dim,15);
          u.tap("weight"+m,m+" kg",27,82+i*105,()=>[a,b,j,m,r,t]);
        });
        if(w){
          R(229+r*20,109+t*20,22,22,gold,bg);
          u.drag("clip","おもりの取り付け",240+20*r,120+20*t,(p,q)=>[a,b,j,w,snap((p-240)/20,-8,8),snap((q-120)/20,-4,4)]);
        }
        return [dx===0&&dy===0,"以前の課題ではおもり 1 個で重心を中央に戻します。"+" · m = "+w+" kg · Δx = "+n(dx)+" · Δy = "+n(dy),
          "左側で質量を選び、十字の左の格子点へ。重いおもりほどつり点の近くに置いてみよう。"];
      }
      for(const z of [-10,10])C(250,120+z,4,"none",mint,1.6);
      u.drag("battery","電池ホルダー",240,120+20*j,(_,y)=>[a,b,snap((y-120)/20,-4,-2),...(Lx!=null?[0,0,0,0]:[])]);
      const lens=(q,r)=>[snap((q-240)/20,2,7),snap((r-120)/20,-3,3),j];
      u.legacy("lens","カメラ",lens);
      u.drag("frame","カメラ",x,y,(q,r)=>[...lens(q,r),0,0,0,0]);
      return [dx===0&&dy===0,"Δx = "+dx+" · Δy = "+dy,"赤い矢印は重心を指す。カメラを１目盛り動かすと重心はいくつ動くだろう。"];
    });

  lab("force-time-profile","推力パルスを設計する",
    "ピンを別のピンへ重ねると、1 N ずつ移り、力積の合計は変わりません。各ピンは 0～6 N。下の目盛は前半と後半の各 2 秒間の力積です。静止した 2 kg の台車を 2 秒後に 3.5～3.75 m/s まで加速し、推力は常に 5 N 以下に抑えてください。",
    "両端のピンを動かすと、それぞれ片側の面積だけが変わります。中央のピンを動かすと、両側の面積が同じだけ変わります。前半で増えた力積の分だけ後半で減るので、途中で速くなっても最後の速さは変わりません。",
    [2,3,5],[["shear",149,77],["late",149,66]],([a,f,d],u)=>{
      if(u.final){
        // F is piecewise linear on a 1 s grid. Shifting one interior
        // ordinate by 1 N transfers exactly 1 N·s across its two ramps.
        const values=[a,f,d],F=[0,...values,0],J=[0];
        for(let i=1;i<5;i++)J.push(J[i-1]+(F[i-1]+F[i])/2);
        const X=t=>65+84*t,Y=v=>110-11*v,Z=v=>188-4.25*v;
        const force=F.map((v,i)=>[X(i),Y(v)]);
        for(let i=0;i<=4;i++){
          L(X(i),27,X(i),110,steel,1);L(X(i),134,X(i),188,steel,1);
          W(X(i),122,i+" s",dim,14);
        }
        for(let j=0;j<=3;j++){
          L(X(0),Y(j*2),X(4),Y(j*2),steel,1);
          L(X(0),Z(j*4),X(4),Z(j*4),steel,1);
        }
        P(force,mint,2.7,"#153e40",true);
        P([force[0],force[1],force[2],[X(2),Y(0)]],gold,2.7,"#4a3925",true);
        L(X(2),25,X(2),110,gold,1,true);L(X(2),134,X(2),188,gold,1,true);
        L(X(0),Y(5),X(4),Y(5),red,1.8,true);
        const [time,force0,width]=u.prior[0];
        const prior=t=>force0*(t<time?t/time:(width-t)/(width-time));
        const impulse=t=>t<time?t*t*force0/(2*time):force0*(width-(width-t)**2/(width-time))/2;
        // Hatch only the change from the cam the learner actually cut.
        // The upper trace is force. The lower trace is its time integral.
        for(let i=0;i<4;i++)for(let j=1;j<12;j++){
          const t=i+j/12,h=F[i]+(F[i+1]-F[i])*j/12,p=prior(t);
          if(abs(h-p)>.12)L(X(t),Y(h),X(t),Y(p),h>p?mint:blue,1.35);
        }
        P([[65,110],[X(time),Y(force0)],[X(width),110]],ink,1.6);
        path(42,t=>[X(4*t),Z(impulse(4*t))],dim,1.7);
        C(X(2),Z(impulse(2)),4.5,bg,ink,1.5);
        W(30,54,"N",gold);W(435,Y(5),"5 N",red);
        W(29,151,"N·s",blue,15);
        for(let i=0;i<4;i++)path(12,t=>[
          X(i+t),Z(J[i]+t*F[i]+t*t*(F[i+1]-F[i])/2)
        ],i<2?gold:blue,3);
        W(443,Z(12),"J₄ "+J[4],blue);W(443,Z(6),"J₂ "+J[2],gold);
        L(X(2),Z(J[2]),403,Z(J[2]),gold,1,true);L(403,Z(J[2]),414,Z(6),gold,1.4);
        C(X(2),Z(J[2]),4.5,gold,bg,1.3);
        // The strip is an impulse budget, not a second time axis.
        // Its fixed total makes a half N·s shift legible even at 320 px.
        const B=q=>65+336*q/J[4],mid=B(J[2]),ref=B(impulse(2));
        const v=J[2]/2,peak=max(...values),delta=v-impulse(2)/2;
        for(const [x,y,j,c,word] of [[65,mid,J[2],gold,"0–2 s"],[mid,401,J[4]-J[2],blue,"2–4 s"]]){
          R(x,204,y-x,28,x===65?"#523d1b":"#163b59",c,3);
          W((x+y)/2,218,j+" N·s",ink,16);
          W(x===65?32:443,218,word,c,14);
        }
        for(let j=0;j<=J[4];j++)L(B(j),196,B(j),201,dim,j%2?1:1.6);
        // Previous and current split: a fixed witness mark on the
        // scale and a moving black stop at the join of the two colours.
        L(mid,201,mid,235,bg,3);
        L(ref,201,ref,235,ink,1.8,true);
        P([[mid-6,194],[mid+6,194],[mid,202]],ink,1,ink,true);
        for(let i=0;i<3;i++){
          const h=F[i+1],x=X(i+1),key=["early","shear","late"][i];
          W(x,16,h+" N",h>5?red:ink,15);
          C(x,Y(h),7,bg,h>5?red:i===1?gold:mint,2.3);
          u.drag(key,["前半のピン","中央のピン","後半のピン"][i],x,Y(h),p=>{
            const dest=snap((p-X(1))/84,0,2),next=values.slice();
            if(i!==dest&&h>0&&values[dest]<6){next[i]--;next[dest]++}
            return next;
          },h+" N · v₂ "+v+" m/s");
          // Only a physical pin catches a drop. The integral chart
          // underneath is a readout, never a force control. Saved
          // actions and keyboard steps retain their original semantics.
          u.detents(key,(p,q)=>{
            const j=snap((p-X(1))/84,0,2),target=force[j+1];
            return hypot(p-target[0],q-target[1])<=36?target:[x,Y(h)];
          });
        }
        return [v>=3.5&&v<=3.75&&peak<=5&&J[4]===12,
          "F₂ = "+f+" N · J₂ = "+J[2]+" N·s · v₂ = "+v+" m/s · Fmax = "+peak+" N · J₄ = "+J[4]+" N·s · v₄ = "+J[4]/2+" m/s"+
          " · 元のカムとの差 Δv₂ = "+(delta>0?"+":"")+delta+" m/s",
          peak>5&&v>=3.5&&v<=3.75?"2 秒後の速さは目標範囲ですが、推力が赤線を超えています。後半に力積を移しすぎずに山を低くするにはどうしますか？":
          peak>5?"赤線は推力の上限です。高すぎるピンを別のピンに重ねましょう。下の目盛の 2 区間はそれぞれ元の長さからどれだけ変わりましたか？":
          v<=3?"下の目盛の白線は元の境目です。前半の力積は増えましたか？後ろのピンから中央のピンへ移す場合と、前のピンへ移す場合を比べましょう。":
          v<3.5?"2 秒後の速さは元より大きくなりましたが、もう少しです。前半の力積を最も増やすには、どのピンから 1 N 移せばよいでしょうか？":
          "上のグラフの細い線は元の推力です。力積の累計が元と同じなのは 2 秒後と 4 秒後のどちらですか？"];
      }
      const p=d*f/2,q=a>2?2*f/a:p-f/2*(d-2)**2/(d-a),x=60+72*a,y=195-16*f,e=60+72*d;
      for(let j=0;j<=10;j+=2){
        L(60,195-16*j,420,195-16*j,steel,1);
        if(j)W(34,195-16*j,j,dim,14);
      }
      W(36,14,"N",gold,14);
      for(let i=0;i<=5;i++)L(60+72*i,35,60+72*i,195,steel,1);
      marks(60,420,195,5,i=>i+" s");
      P([[60,195],[x,y],[e,195]],mint,3,steel,true);
      const instant=f*(a>=2?2/a:(d-2)/(d-a)),z=195-16*instant;
      P(a<2?[[60,195],[x,y],[204,z],[204,195]]:[[60,195],[204,z],[204,195]],gold,2);
      L(204,25,204,195,dim,1,true);W(352,19,a+" s · "+f+" N");
      // Cut the two faces of a triangular cam in one stroke. Its
      // follower travels at constant speed. The spring lift and runout
      // set force and duration, even when the tool revisits the peak.
      const runout=x=>snap((x-60)/72,3,5);
      const crown=(x,y)=>[snap((x-60)/18,1,10)/4,snap((195-y)/8,2,20)/2];
      L(24,195,60,195,steel,5);A(29,195,55,195,gold,1.6);
      u.trace("cam","始点からカムを削る",24,195,points=>{
        const [x,y]=points.reduce((p,q)=>q[1]<p[1]?q:p);
        const last=points.at(-1)[0];
        if(x<72||y>187||last<=x)return [a,f,d];
        return [...crown(x,y),runout(last)];
      });
      u.drag("end","推力の終点",e,195,x=>[a,f,runout(x)]);
      u.drag("peak","推力の頂点",x,y,(x,y)=>[...crown(x,y),d]);
      return [false,"F("+a+" s) = "+f+" N · F₂ = "+n(instant)+" N · J₂ = "+n(q)+" N·s · v₂ = "+n(q/2)+" m/s · v("+d+" s) = "+n(p/2)+" m/s · J = "+p+" N·s","全体の面積を合わせてから、面積を前か後ろへ移そう。"];
    });

  lab("rocket-equation","ランデブー噴射",
    "静止状態から推進剤を 3 t 使い、うち 1 t は連続して高速噴射します。オレンジの区間を動かし、逆噴射に切り替える消費量にピンを合わせてください。試験飛行で反転時の速さを 228～244 m/s、終了時を 12 m/s 以下にします。",
    "加速してから逆噴射します。重力と向きを変える時間は無視します。オレンジの区間の噴射速度は他の区間の 2 倍です。前後の速度変化がほぼ打ち消し合うようにします。ロケットが軽いほど、同じ 1 t でも速度は大きく変わります。",
    [10,0],[["burnWindow",222,126],["flip",240,203],["fly"]],([m,v,...s],u)=>{
      if(u.final){
        const ref=u.prior[0],pulses=ref.slice(2,5);
        const gain0=x=>{
          let v=0;
          for(let i=0;i<3;i++)v+=pulses[i]*Math.log((10-i)/(10-i-trim(x-i,0,1)));
          return v;
        };
        // m and q index 50 kg divisions. Changing thrust direction changes
        // the sign of subsequent velocity increments, not the velocity itself.
        const q=s[0],z=m/20,t=q/20,a=60+120*z,b=60+120*t;
        const gain=x=>1000*Math.log(10/(10-x))+1000*Math.log((10-z)/(10-trim(x,z,z+1)));
        const peak=gain(t),back=gain(3)-peak,end=peak-back;
        const velocity=x=>x<t?gain(x):2*peak-gain(x);
        R(60,9,360,94,"#122539",steel,5);
        L(60,56,420,56,dim,1.3);
        for(let i=1;i<6;i++)L(60+60*i,10,60+60*i,102,steel,1.4);
        W(33,30,"+",mint);W(33,56,"v",ink,18);W(33,83,"−",red);
        L(b,95,b,109,violet,2);
        L(b,183,b,190,violet,2);
        if(v){
          L(b,9,b,103,violet,1.6,true);
          path(60,t=>[60+360*t,56-.084*velocity(3*t)],ink,2.5);
          C(b,56-.084*peak,4,gold);C(420,56-.084*end,4,abs(end)<=12?mint:red);
        }else{
          // Preview the measured previous flight up to its cutoff.
          // Neither the untested turn nor its final velocity is known.
          const fuel=10-ref[0];
          path(54,t=>[60+120*fuel*t,56-.084*gain0(fuel*t)],dim,2.5);
          C(60+120*fuel,56-.084*ref[1],4,blue);
          W(237,81,"前回の増速"+" "+n(ref[1],1)+" m/s",blue,16);
        }
        R(60,110,360,35,steel,mint,4);R(a,110,120,35,gold,bg,5);
        for(const X of [a+8,a+112]){
          R(X-3,113,6,29,steel);C(X,118,1.5,ink);C(X,138,1.5,ink);
        }
        for(let j=0;j<=60;j++)L(60+6*j,146,60+6*j,j%10?151:157,dim,1);
        for(let j=0;j<=6;j++)W(60+60*j,172,j/2+"",ink,14);
        W(447,172,"t",ink,16);
        L(60,204,420,204,steel,6);
        A(60,204,b,204,mint,3);A(420,204,b,204,violet,3);
        L(b,187,b,222,violet,3);
        u.drag("burnWindow","高速噴射の区間",a+60,127,x=>[snap((x-120)/6,0,40),0,q]);
        u.drag("flip","反転時の推進剤消費量",b,204,x=>[m,0,snap((x-60)/6,1,59)]);
        u.btn("fly","試飛行",v?null:()=>[m,1,q]);
        const settings="高速噴射の開始 "+z+" t · 反転 "+t+" t · ";
        return [!!v&&near(peak,236,8)&&abs(end)<=12,
          settings+(v?"vₚ = "+n(peak,1)+" m/s · v = "+n(end,1)+" m/s":
            "前回の燃料消費"+" "+n(10-ref[0],3)+" t"),
          !v?"灰線は前回の増速曲線です。今回は 3 t を使い切ります。両目盛りは 0.05 t 刻みです。向きを変えると推力の向きだけが変わり、速度の符号はすぐには逆になりません。":
          abs(end)>12?end>0?"終了時にまだ前進しています。少し早めに向きを変えて、逆噴射に使う推進剤を増やしてみてください。":"逆噴射が強すぎて、ロケットは引き返しています。反転ピンを消費量の大きい方へ移してみてください。":
          "前後の速度変化がほぼ打ち消し合いました。最高速度が低ければ高速噴射を遅らせ、高ければ早めて、もう一度前後のバランスを取ってください。"];
      }
      const limit=m===8||s.length===4,used=s.slice(0,3);
      const nozzle=used.slice(0,2).includes(2000)?1000:2000;
      R(135,64,221,70,steel,ink,22);
      for(const d of [-1,1]){
        const y=99+16*d;
        P([[147,y-6],[109,y-13],[109,y+13],[147,y+6]],dim,2,steel,true);
        L(113,y-8,113,y+8,ink,2);
        if(s.length&&((used.at(-1)===1000)===(d>0))){
          const c=d>0?mint:gold;
          P([[108,y-7],[108-(d>0?34:66),y],[108,y+7]],c,2,c,true);
        }
      }
      for(let j=0;j<2;j++)R(158+155*j,60,8,78,steel,dim,2);
      P([[355,64],[418,99],[355,134]],blue,2,steel,true);C(371,99,10,bg,blue);
      C(368,96,3,dim);
      for(let i=0;i<5;i++){
        R(159+35*i,79,28,40,bg,dim);
        const filled=trim(m-9+i,0,1);
        R(159+35*i+28*(1-filled),79,28*filled,40,mint);
      }
      W(252,36,n(m,3)+" t · Δv = "+n(v,1)+" m/s");
      [1000,2000].forEach((e,i)=>{
        const allowed=used.filter(w=>w===e).length<(i?1:2);
        const fire=allowed?()=>[m-1,v+e*Math.log(m/(m-1)),...s,e]:null;
        const key=i?"high":"low";
        if(limit){
          if(m===8)u.legacy(key,e+" m/s",fire,"tap");
        }else{
          W(160+i*185,204,e+" m/s",i?gold:mint);
          u.tap(key,e+" m/s",84+i*185,204,fire);
        }
      });
      for(let i=0;i<3;i++){
        const x=91+149*i,e=s[i],c=e===2000?gold:mint;
        R(x-59,145,118,30,bg,e?c:steel,5);
        W(x,160,e?"+"+n(e*Math.log((10-i)/(i===2?m:9-i)),1)+" m/s":String(i+1),e?c:dim,14);
      }
      u.btn("refill","燃料を再装填",()=>[10,0]);
      if(limit){
        const base=used[0]*Math.log(10/9)+used[1]*Math.log(9/8),set=s[3]??100;
        L(60,206,420,206,steel,4);
        for(let i=0;i<=30;i++)L(60+12*i,199,60+12*i,i%5?208:215,dim,1.6);
        const x=60+1.2*set;
        R(x-7,196,14,20,gold,bg,2);
        u.drag("cutoff","最終増速の遮断弁",x,206,p=>{
          const value=2*snap((p-60)/2.4,1,150);
          const left=max(7,8*Math.exp(-value/nozzle));
          return [left,base+nozzle*Math.log(8/left),used[0],used[1],nozzle,value];
        });
        const reason=m!==8&&v>470&&m>=7.04?"":m===8?"最後は残ったノズルを使います。遮断弁でこの区間の増速の上限を決め、離すと試せます。":
          m<7.04?"予備燃料が不足しています。最後の増速を抑えるか、再給油して順番を変えます。":
          "最初の 2 回を保ち、最後の増速を大きくします。";
        return [false,"最終ノズル"+" "+nozzle+" m/s · Δv₃ ≤ "+set+" m/s · ΣΔv = "+n(v,1)+" m/s · "+
          "残りの燃料枠"+" "+n(1000*(m-7),1)+" kg"+(reason?" · "+reason:""),reason||"✓"];
      }
      const pulses=s.map((e,i)=>n(e*Math.log((10-i)/(9-i)),1));
      const ledger=pulses.length?" · Δv = "+pulses.join(" / ")+" m/s · ΣΔv = "+n(v,1)+" m/s":"";
      return [false,"m = "+m+" t"+ledger,"同じ噴射の順番を変え、速い排気がいつ最も効くか調べよう。"];
    });

  // Constant thrust on stage II. A higher exhaust velocity lowers
  // the required mass flow. A depleted tank contributes no thrust.
  function launchWindow(a,nozzle){
    // The pin schedules separation, not depletion. Carrying
    // the dry stage after burnout costs time but adds no impulse.
    const t=round(10*a),burn=min(t,40),idle=t-burn;
    const rate=.1/nozzle,coast=max(0,74-t-2/rate);
    const left=n(max(0,2-(74-t)*rate),2);
    const first=2*Math.log(10/(10-burn/10)),second=nozzle*Math.log(4/(2+left));
    return {t,burn,idle,rate,left,coast,first,second,total:first+second};
  }
  kit.studio.launchWindow=launchWindow;
  lab("multistage-rocket","空のタンクにも質量がある",
    "試験飛行は74秒です。第1段は毎秒0.10 tを消費し、燃料切れの後も惰性で進んでから分離できます。分離と同時に第2段に点火します。ノズルでエンジンを選び、時間軸で分離時刻を決めます。速度増分は2.13 ± 0.02 km/s、第2段の残量は0.30 t以上です。",
    "切り離しそのものでは速度は変わらないが、次に加速する質量が減る。早過ぎる切り離しでは未使用の推進剤を捨ててしまう。",
    [4,2,0,0],[["engine"],["pin",213,182],["run"]],([a,b,k,v,nozzle],u)=>{
      if(u.final&&nozzle!=null){
        const {t,burn,idle,rate,left,first,second,total,coast}=launchWindow(a,nozzle);
        const X=s=>47+5.2*s,stop=X(t),done=X(74-coast),unused=n(4-burn/10);
        W(108,22,"I · 残 "+unused+" t",gold,16);W(342,22,"II · 残 "+left+" t",mint,16);
        const shift=k?16:0,Y=84+shift;
        P([[47,Y-10],[21,Y-22],[21,Y+22],[47,Y+10]],dim,2,steel,true);
        R(47,Y-28,156,56,steel,gold,6);R(54,Y-19,36*(k?unused:4),38,gold);
        L(54+36*unused,Y-22,54+36*unused,Y+22,ink,2);
        for(let i=0;i<=4;i++)L(54+36*i,Y+12,54+36*i,Y+22,ink);
        const r=nozzle===2?17:27;
        P([[272,75],[226,84-r],[226,84+r],[272,93]],gold,2,steel,true);
        R(267,59,115,50,steel,mint,6);R(377-53*(k?left:2),65,53*(k?left:2),38,mint);
        L(377-53*left,62,377-53*left,106,ink,2);
        P([[383,60],[449,84],[383,108]],blue,2,steel,true);
        W(112,46,"vₑ = 2 km/s",ink,14);W(332,44,"vₑ = "+nozzle+" km/s",ink,14);
        W(107,149,"0.10 t/s",gold,16);W(342,149,rate+" t/s",mint,16);
        L(X(0),182,X(74),182,steel,8);L(X(0),182,X(burn),182,gold,7);
        L(stop,182,done,182,mint,7);
        for(const i of [0,20,40,60,74]){
          L(X(i),177,X(i),192,ink);W(X(i),211,i+" s",dim,14);
        }
        for(let j=0;j<=74;j++)L(X(j),164,X(j),j%5?168:173,dim,1);
        R(stop-5,167,10,29,steel,gold);
        u.drag("pin","第 1 段の分離時刻",stop,182,x=>{
          const q=snap((x-47)/5.2,0,74)/10;
          return q===a?[a,b,k,v,nozzle]:[q,b,0,0,nozzle];
        },t+" s");
        u.tap("engine","第 2 段のエンジンを交換",244,84,()=>[a,b,0,0,nozzle===2?2.5:2]);
        u.btn("run","試飛行",k?null:()=>[a,b,1,total,nozzle]);
        // A duration beyond burnout has no matching fuel mass.
        // Enter that mode only from the common starting position.
        if(t===20&&nozzle===2&&!k){
          u.legacy("separateAt","第 1 段の分離前消費量",X=>[snap((X-85)/8,0,40)/10,b,0,0]);
          u.legacy("reserve","第 2 段の停止時残量",X=>[a,snap((X-85)/8,0,40)/20,0,0]);
          u.legacy("mission","試飛行",()=>[a,b,1,2*Math.log(10/(10-a))+2*Math.log(4/(2+b))],"btn");
        }
        return [!!k&&left>=.3&&near(total,2.13,.02),
          "t₁ = "+burn+" s · t₂ = "+n(74-t-coast)+" s · "+"II · 残 "+left+" t · "+
          (k?"Δv = "+n(first,3)+" + "+n(second,3)+" = "+n(total,3)+" km/s":"vₑ₂ = "+nozzle+" km/s · "+rate+" t/s"),
          idle?"第1段の燃料が尽き、灰色の区間では推力がありません。これ以上分離を遅らせると、第2段の燃焼に使える時間が短くなるだけです。":coast?"第 2 段の燃料が尽きました。空白の時間は惰性で進みます。燃焼時間を短くするか、燃料消費の少ないエンジンに切り替えます。":left<.3?"残量が足りません。第 2 段の燃焼時間が 1 秒延びると、燃料はどれだけ余分に必要ですか。":"どちらも推力は 100 kN です。排気が速いほど毎秒必要な燃料は少なくなります。分離を遅らせて第 1 段の燃料を多く使うと、第 2 段は何秒間燃やせますか。"];
      }
      if(u.final){
        u.archive?.("積載物は 1 t、各段の乾燥質量は順に 2 t、1 t、燃料は 4 t、2 t です。第 1 段の分離前消費量と第 2 段の停止時残量を調整し、試験飛行で速度増分を 2.13 ± 0.02 km/s にして第 2 段に 0.30 t 以上残してください。");
        const drop=4-a,second=2*Math.log(4/(2+b)),first=2*Math.log(10/(10-a));
        const x=85+80*a,y=85+160*b;
        W(240,24,"I · "+a+" t / 4 t",gold);
        W(240,114,"II · "+b+" t / 2 t",mint);
        for(const Y of [69,159]){
          const X=Y===69?38:410,c=Y===69?gold:mint;
          R(X,Y-17,27,34,steel,c,4);
          P([[X+27,Y-16],[X+45,Y],[X+27,Y+16]],c,1.5,steel,true);
          P([[X,Y-5],[X-10,Y-9],[X-10,Y+9],[X,Y+5]],dim,1.5,steel,true);
          R(85,Y-17,320,34,steel,dim,7);
          for(let i=0;i<=20;i++)L(85+16*i,Y+11,85+16*i,Y+20,dim,1);
        }
        R(85,56,80*a,26,gold);R(85,146,160*b,26,mint);
        for(const y of [69,159])for(let j=0;j<=40;j++)
          L(85+8*j,y-14,85+8*j,y-(j%5?10:6),bg,1.4);
        u.drag("separateAt","第 1 段の分離前消費量",x,69,X=>[snap((X-85)/8,0,40)/10,b,0,0]);
        u.drag("reserve","第 2 段の停止時残量",y,159,X=>[a,snap((X-85)/8,0,40)/20,0,0]);
        u.btn("mission","試飛行",k?null:()=>[a,b,1,first+second]);
        // Compare flight programs with the SAME total burned mass.
        // This shifts both cutoff commands, never fuel between tanks.
        const spent=n(a+2-b),lo=max(0,Math.ceil(n(10*(spent-2)))/10),hi=min(4,Math.floor(n(10*spent))/10);
        if(k&&hi-lo>=.7){
          L(85+80*lo,202,85+80*hi,202,violet,3.4);
          for(let q=0;q<=round((hi-lo)*10);q++){
            const X=85+80*lo+8*q;
            L(X,198,X,q%5?205:208,ink,1.2);
          }
          u.drag("budget","燃料の総消費量を保ち配分を変更",x,202,X=>{
            const q=snap((X-85)/8,round(10*lo),round(10*hi))/10;
            return [q,n(2+q-spent),0,0];
          });
        }
        W(240,227,k?"Δv₁ = "+n(first,3)+" · Δv₂ = "+n(second,3)+" km/s":"m₀ = 10 t · vₑ = 2 km/s",ink,14);
        return [!!k&&b>=.3&&near(v,2.13,.02),"Δv = "+(k?n(v,3)+" km/s":"—")+" · "+"廃棄燃料 "+n(drop)+" t · "+b+(b>=.3?" t ✓":" t ×"),
          b<.3?"まず第 2 段に帰路の燃料を残してください。第 1 段で使わずに切り離した量はどれだけですか。":
          k&&hi-lo>=.7?"紫色の棒を動かし、総消費量が同じ飛行計画を比べよう。同じ燃料を使ってどの段で速度がより大きく増しますか。二段目の予備燃料にも注意。":"橙色は第 1 段で使う量、緑色は第 2 段に残す量です。第 1 段の燃え残りはタンクごと切り離されます。"];
      }
      if(!u.final&&nozzle===-1){
        // Redraw the lost mass trace of a flight with identical exhaust
        // speeds. Shedding the lower stage costs mass but not speed.
        const X=m=>64+46*(10-m),Y=x=>190-66*x;
        const v1=m=>2*Math.log(10/m),v2=m=>2*Math.log(4/m);
        const start=6+a,end=2+b,lift=v1(start);
        const trace=(a,b,ink,motion)=>P(Array.from({length:41},(_,j)=>{
          const m=a+(b-a)*j/40;return [X(m),Y(motion(m))];
        }),ink,3.3);
        L(65,190,449,190,dim,1.6);L(64,23,64,198,dim,1.6);
        W(68,13,"Δv / km·s⁻¹",ink,14);
        W(250,229,"m / t",dim,15);
        for(let i=0;i<=40;i++){
          const m=10-i/5,x=X(m);
          L(x,190,x,i%5?194:198,dim,1.4);
          if(i%5===0){
            W(x,209,m,ink,14);
            if(i)L(x,34,x,189,steel,1,true);
          }
        }
        for(let i=0;i<=4;i++){
          W(41,Y(i/2),i/2,dim,14);
          if(i)L(65,Y(i/2),440,Y(i/2),steel,1,true);
        }
        const tx=X(2.6),ty=Y(1.41);
        L(tx,ty-22,tx,188,dim,1.4,true);
        L(78,ty,tx+20,ty,dim,1.4,true);
        L(tx-9,ty,tx+9,ty,ink,2.4);L(tx,ty-9,tx,ty+9,ink,2.4);
        trace(10,start,gold,v1);
        L(X(start),Y(lift),X(4),Y(lift),violet,3.5);
        C(X(4),Y(lift),3.2,violet);
        trace(4,end,mint,m=>lift+v2(m));
        W(204,20,"I · "+start+" t",gold,16);
        W(366,20,"II · "+end+" t",mint,16);
        W((X(start)+X(4))/2,Y(lift)-15,"−"+n(2+a)+" t",violet,14);
        const redraw=(u,w)=>[u,w,1,v1(6+u)+v2(2+w),-1];
        u.drag("sepStylus","分離ペン",X(start),Y(lift),x=>redraw(snap((248-x)/9.2,0,20)/5,b),start+" t");
        u.drag("stopStylus","停止ペン",X(end),Y(v),x=>redraw(a,snap((432-x)/9.2,0,10)/5),end+" t");
        if(a===4&&!b){
          u.legacy("first","１段目噴射",()=>[0,2,0,v1(6)],"tap");
          u.legacy("next","２段目噴射",()=>[4,0,0,v1(8)],"tap");
          u.legacy("split","１段目を分離",()=>[0,2,1,0],"btn");
          u.legacy("again","出発点に戻る",()=>[4,2,0,0],"btn");
        }
        return [false,start+" → 4 → "+end+" t · Δv = "+n(lift,3)+" + "+n(v-lift,3)+" = "+n(v,3)+" km/s","分離区間"];
      }
      if(u.prior.length&&!u.final)u.archive?.();
      const m=2+b+(k?0:a+2),gain=f=>f?2*Math.log(m/(m-f)):0;
      if(!k){
        P([[42,102],[14,92],[14,148],[42,138]],dim,2,steel,true);
        R(42,77,172,86,steel,gold,10);R(59,94,34*a,52,gold);W(125,53,"I · "+a+" t")}
      if(!k){
        for(const X of [52,199])R(X,74,8,92,steel,dim,2);
        R(210,88,12,64,steel,ink,2);
      }else P([[218,103],[179,92],[179,148],[218,137]],dim,2,steel,true);
      R(218,90,123,60,steel,mint);R(235,103,44*b,34,mint);
      P([[341,90],[431,120],[341,150]],blue,2,steel,true);
      C(366,120,11,bg,blue);C(362,116,3,dim);R(331,88,9,65,steel,dim,1);
      W(279,64,"II · "+b+" t");W(293,195,"Δv = "+n(v,3)+" km/s");
      if(u.prior.length){
        const prev=u.prior[0][3];
        W(293,222,"Δv₀ = "+n(prev,3)+" km/s",dim,15);
      }
      if(!k)u.tap("first","１段目噴射",123,119,()=>[0,b,k,v+gain(a)]);
      u.tap("next","２段目噴射",279,119,()=>[a,0,k,v+gain(b)]);
      u.btn("split","１段目を分離",k?null:()=>[0,b,1,v]);
      u.btn("again","出発点に戻る",()=>[4,2,0,0]);
      return [v>2.3,"m = "+m+" t · Δv = "+n(v,3)+" km/s","各段の噴射は１回。空のタンクを残すときと捨てるときの全質量を比べよう。"];
    });

  // The regulator supplies a constant gauge pressure during the water
  // phase. The tank scale uses decilitres, pressure kPa, flow L/s.
  function chainCamera(h,q,d){
    // Before the final link comes off, h'' = gh/L. The optical trip
    // measures length, while the second shutter uses a relative delay.
    const start=h/4,gate=q/20,rate=sqrt(g/4);
    const first=Math.acosh(gate/start)/rate,last=first+d/100;
    const off=Math.acosh(4/start)/rate;
    const length=min(4,start*Math.cosh(rate*last));
    return {start,gate,first,last,off,length};
  }
  kit.studio.chainCamera=chainCamera;
  function waterJet(w,p){
    const speed=sqrt(2*p),flow=.05*speed;
    return {speed,flow,force:flow*speed-(.2+w/10)*g,time:w/10/flow};
  }
  // Review a test without changing its initial force, prediction,
  // or captured duration. The supply valve closes at water depletion.
  function waterFrame([w,p,f,,,stamp]){
    const {flow,time}=waterJet(w,p);
    const at=f?min(time,stamp??time):0;
    const cup=at>=time?w/10:at*flow,tank=w/10-cup;
    return {at,cup,tank,net:(tank>0?.1*p:0)-g*(.2+tank)};
  }
  kit.studio.waterFrame=waterFrame;
  lab("water-rocket","水量と空気室",
    "ゲージ圧と水量を調整し、ノズルを押して試します。最初の上向きの合力は 5 N 以上、噴射時間は 0.60 秒以上です。試した後に時間軸で水位を見直せます。水が尽きると弁が閉じます。判定には最初の矢印 F₀ を使います。",
    "ゲージ圧が同じなら、水を多く入れるほど噴射が長く続きますが、初めの重量も増えます。圧力を上げると推力は強まる一方、水は早くなくなります。この試験台では外から圧力を一定に保ち、損失は無視します。密閉したボトルでは気体が膨張して圧力が下がります。",
    [8,80,0,0,0],[["release"],["frame",312,189],["fill",176,92],["valve",343,78],["release"]],(state,u)=>{
      const [w,p,f,prevW,prevP]=state,{speed,flow,force,time}=waterJet(w,p);
      const previous=prevW?waterJet(prevW,prevP):null;
      const frame=waterFrame(state);
      const y=164-12*w,angle=(p-105)*pi/60,sign=force>0?"↑":"↓",c=force>0?mint:red;
      // The orange hose feeds the gas space, not the nozzle. After a test
      // the ring stays at the initial water mark; the water is in the cup.
      P([[113,34],[113,16],[213,16],[213,93],[232,93]],steel,6);
      P([[113,34],[113,16],[213,16],[213,93],[232,93]],gold,2);
      R(101,26,24,14,steel,dim,2);
      R(59,35,108,131,"#163347",ink,12);
      if(frame.tank>0)R(64,164-120*frame.tank,98,120*frame.tank,blue,"none",3);
      for(let i=0;i<=10;i++){
        L(64,164-12*i,i%5?74:84,164-12*i,ink,1.4);
        if(i%5===0)W(26,164-12*i,i/10,dim,14);
      }
      W(26,25,"L",ink,15);
      for(const x of [86,141])L(x,43,x,158,dim,1.1);
      L(53,y,182,y,mint,2.5,f);
      for(const d of [-1,1])P([[113+d*54,131],[113+d*54,165],[113+d*75,186],[113+d*75,171]],dim,1.6,steel,true);
      R(99,166,28,11,steel,dim);R(105,177,16,9,gold,dim);
      L(128,173,176,184,steel,6);
      R(58,192,110,36,"#10253b",dim,4);
      if(frame.cup>0)R(61,225-32*frame.cup,104,32*frame.cup,blue,"none",2);
      if(f&&frame.tank>0)L(113,186,113,225-32*frame.cup,blue,3);
      for(let j=0;j<=5;j++)L(60,225-6.4*j,72,225-6.4*j,ink,1.3);
      R(84,199,62,22,bg,steel,4);W(115,210,n(frame.cup,3)+" L",ink,15);
      // A calibrated regulator and a force snapshot referenced to ignition.
      C(290,92,61,"#142b40",steel,3);
      for(let j=-5;j<=5;j++){
        const a=j*pi/12;
        L(290+45*sin(a),92-45*cos(a),290+58*sin(a),92-58*cos(a),j%2?dim:ink,j%2?1.4:2.2);
      }
      L(290,92,290+55*sin(angle),92-55*cos(angle),gold,3);
      C(290,92,6,steel,gold);W(290,120,p+" kPa",gold,16);
      W(413,20,"F₀ "+sign,c,17);W(f?389:412,148,n(force)+" N",c,16);
      L(386,111,441,111,dim,2);
      if(u.final)L(386,76,441,76,gold,1.5,true);
      const peg=f?400:413;
      A(peg,111,peg,111-7*force,c,3);
      C(peg,111-7*force,3,c);
      if(f){
        A(436,111,436,111-7*frame.net,gold,3);C(436,111-7*frame.net,3,gold);
        W(450,151,"F(t)",gold,14);
      }
      const change=(v,q)=>w===v&&p===q?state:[v,q,0,f?w:prevW,f?p:prevP];
      u.drag("fill","水位",176,y,(_,Y)=>change(snap((164-Y)/12,1,9),p),w/10+" L");
      if(u.phase!==1)u.drag("valve","調圧弁",290+55*sin(angle),92-55*cos(angle),(X,Y)=>{
        const a=Math.atan2(X-290,max(0,92-Y));
        return change(w,105+5*snap(a*12/pi,-5,5));
      },p+" kPa");
      if(u.phase)u.tap("release","試験噴射",176,184,f?null:()=>[w,p,1,prevW,prevP]);
      else C(176,184,5,steel,red);
      W(318,169,"Q = "+n(flow,3)+" L/s",blue,16);
      if(u.phase){
        const X=t=>222+150*t;
        R(222,184,225,11,bg,steel);
        if(f){
          R(223,185,150*time,9,mint);
          L(X(frame.at),179,X(frame.at),199,gold,3);
          u.drag("frame","噴射のコマ送り",X(frame.at),189,x=>{
            const t=x>=round(X(time))?time:snap((x-222)/1.5,0,150)/100;
            return near(t,frame.at,1e-8)?state:[w,p,f,prevW,prevP,t];
          },n(frame.at,3)+" s");
        }
        if(previous)L(222,202,X(previous.time),202,violet,3);
        if(u.final)L(X(.6),179,X(.6),207,gold,2);
        W(331,222,"t = "+(f?n(time,3)+" s":"—"),ink,16);
      }else W(329,206,"v = "+n(speed)+" m/s",ink,17);
      const instant=f?" · "+n(frame.at,3)+" s → "+n(frame.net,2)+" N":"";
      const history=previous?" · 前回 "+n(previous.force)+" N / "+n(previous.time,3)+" s":"";
      const hint=!f?"まず水量を流量 Q で割って何秒続くか予測し、ノズルを押してください。空のボトルの緑線は初めの水位です。設定を変えると再び水が入ります。":
        force<5&&time<.6?"合力も噴射時間も足りません。ゲージ圧を上げてから、流量をもとに 0.60 s 続けるにはどれだけ水が必要か見積もってください。":
        force<5?"噴射時間は十分ですが、初めの合力が足りません。初めの重量を減らしたり、ゲージ圧を上げたりすると、噴射時間はどうなりますか？":
        "初めの合力は十分ですが、水が早くなくなりました。水を増やすと何が同時に変わるか、前回の値と比べてみてください。";
      return [!!f&&force>=5&&time>=.6,w/10+" L · "+p+" kPa · Q = "+n(flow,3)+" L/s · F₀ = "+n(force)+" N"+
        (u.phase?" · t = "+(f?n(time,3)+" s":"—")+history+instant:" · v = "+n(speed)+" m/s"),hint];
    });

  lab("crumple-zone","衝撃吸収試験台",
    "車の前部を 3 段式の油圧緩衝器に交換します。色帯は左から順に圧縮の進み方を表します。弁を反転させたり、圧力を切り替える 2 個のリングを動かしたりして、衝突時の 10 kJ のうち 20 cm 圧縮した時点で 7.5 kJ が残り、60 cm でちょうど止まるようにしてください。",
    "各区間で減る運動エネルギーは抵抗力と圧縮距離の積です。吸収できるエネルギーの合計が同じでも、どの区間から圧縮するかで途中の速さが変わります。",
    [0,0,0,1],[["flip"],["firstRing",156,165],["secondRing",387,165]],(s,u)=>{
      if(u.final){
        // A hydraulic cartridge changes its relief pressure at two adjustable
        // depths. At each depth only one section resists the moving piston.
        const [a,b,r]=s,force=r?[15,20,10]:[10,20,15],edges=[0,a,b,60];
        const x=d=>57+6.6*d,color=F=>F===10?blue:F===15?violet:mint;
        const spent=d=>force.reduce((w,F,i)=>w+F*trim(d-edges[i],0,edges[i+1]-edges[i])/100,0);
        const E=10-spent(20),tail=n(10-spent(60)),F=force.findIndex((_,i)=>spent(edges[i+1])>=10-1e-8);
        const stop=F<0?null:edges[F]+100*(10-spent(edges[F]))/force[F],mid=near(E,7.5);
        // The upper exposure catches the piston at 20 cm. The pressure
        // profile underneath is a depth scale, not a time axis.
        rail(96,44,452);cart(144,96,blue,100);
        P([[93,64],[111,39],[159,39],[179,64]],ink,2,steel,true);
        L(133,40,133,63,dim,2);R(104,67,82,13,steel);
        A(53,54,89,54,gold);R(397,18,29,78,steel,dim,2);
        for(let j=0;j<5;j++)L(399,28+14*j,423,20+14*j,dim,2);
        L(195,72,313,72,ink,10);R(264,50,130,40,steel,dim,4);
        R(275,57,108,28,bg,"none",2);
        R(315,57,68,28,color(force[a>20?0:b>20?1:2]));
        R(305,55,10,32,ink);
        L(235,45,235,90,dim,1,true);L(235,47,310,47,gold,2);
        W(266,27,"20 cm · "+n(E)+" kJ",mid?mint:gold);
        W(62,126,"↔",gold,22);
        u.tap("flip","弁を反転",26,126,()=>[a,b,1-r]);
        for(let i=0;i<3;i++){
          const z=139+116*i,c=color(force[i]);
          R(z-51,113,102,25,bg,c,4);W(z,126,force[i]+" kN",c,15);
          R(x(edges[i]),153,x(edges[i+1])-x(edges[i]),22,c,"none",0);
        }
        for(let j=0;j<=60;j+=5)L(x(j),177,x(j),j%10?182:188,ink,1.5);
        L(x(20),143,x(20),189,gold,2,true);
        if(stop!=null)P([[x(stop)-6,141],[x(stop)+6,141],[x(stop),150]],tail?red:gold,1,tail?red:gold,true);
        for(const d of [a,b]){R(x(d)-7,149,14,31,steel,ink,3);L(x(d),152,x(d),177,dim,1.5)}
        for(let j=0;j<=60;j+=10)W(x(j),206,j,dim,14);
        W(23,205,"cm",dim,14);
        if(b>10)u.drag("firstRing","第 1 切替リング",x(a),165,q=>[5*snap((q-57)/33,1,b/5-1),b,r]);
        if(a<50)u.drag("secondRing","第 2 切替リング",x(b),165,q=>[a,5*snap((q-57)/33,a/5+1,11),r]);
        return [mid&&near(tail,0),
          a+" / "+b+" cm · E₂₀ = "+n(E)+" kJ · "+(stop==null?"E₆₀ = "+tail+" kJ":"x = "+n(stop)+" cm"),
          !mid?"金色の線は上の図の 20 cm に対応します。線までの各区間の抵抗力と距離を比べます。弁を反転すると、最初に圧縮されるのはどこですか。":
          stop==null?"最後まで圧縮しても運動エネルギーが残っています。最初の区間はそのままにして、大きい抵抗力が働く距離を延ばします。":
          "三角印は止まった位置です。全行程を使い切るには、どの区間の圧縮距離を短くすればよいでしょうか。"];
      }
      const press=s.length===4;
      if(!press)u.archive?.(u.phase?"合計 10 kJ ちょうどで、中央だけが 20 kN を超え、両端は同じ緩衝材になるようにしよう。":"車は 200 kg、速さは 10 m/s、各区間は 20 cm つぶれる。同じ材料を 3 個使い、吸収容量の合計を衝突エネルギーより 4 kJ 少なくしよう。",null,u.phase?null:"各部分は 0.2 m つぶれる。kN と m の積は kJ。");
      const f=s.slice(0,3).map(j=>[0,10,20,30][j]),E=.2*f.reduce((a,b)=>a+b,0);
      rail(177);cart(117,177,blue,130);R(55,73,109,74,steel,blue,14);
      R(61,76,92,10,bg,dim);L(63,136,158,136,dim,2);
      for(const x of [69,149])C(x,129,3,dim);
      P([[425,92],[454,176],[425,176]],dim,2,steel,true);
      R(393,32,33,145,steel,dim);
      for(let j=0;j<9;j++)L(396,45+15*j,409,36+15*j,j%2?gold:bg,4);
      L(188,148,391,148,dim,5);
      W(112,104,"200 kg");A(80,56,154,56,gold);
      if(press){
        // A continuous die controls the number of parallel layers in
        // every bay it actually crosses, independent of sample rate.
        const stage=(i,j)=>[216+65*i,153-31*j];
        for(let j=0;j<4;j++){
          L(181,153-31*j,376,153-31*j,dim,1,true);
          W(441,153-31*j,j,ink,15);
        }
        for(const [i,z]of s.slice(0,3).entries()){
          const x=216+65*i;
          L(x,57,x,157,steel,4);
          for(let j=0;j<z;j++){
            R(x-27,128-31*j,54,21,steel,[dim,blue,mint,red][z]);
            S(x-24,138-31*j,x+24,138-31*j,4,7,ink,1.4);
          }
          W(x,26,10*z+" kN",z===3?red:ink,14);
          C(...stage(i,z),6,z===3?red:gold,ink,2);
        }
        P(s.slice(0,3).map((j,i)=>stage(i,j)),gold,2.3);
        R(162,142,23,20,bg,gold);L(151,171,172,153,gold,5);
        u.trace("form","吸収材の成形型",173,153,pts=>{
          const next=s.slice();
          for(let j=1;j<pts.length;j++){
            const [x,y]=pts[j-1],[a,b]=pts[j];
            for(let i=0;i<3;i++){
              const target=216+65*i;
              if(target<min(x,a)-6||target>max(x,a)+6)continue;
              const t=x===a?1:trim((target-x)/(a-x),0,1);
              next[i]=snap((153-y-(b-y)*t)/31,0,3);
            }
          }
          return next;
        });
        ["one","two","three"].forEach((key,i)=>u.legacy(key,["I","II","III"][i],()=>s.slice(0,3).map((a,j)=>j===i?(a+1)%4:a),"tap"));
      }else f.forEach((p,i)=>{
        const x=216+65*i,c=[dim,blue,mint,red][p/10];
        R(x-30,95,60,56,steel,c);
        if(p)for(let j=-1;j<=1;j++)S(x-27,123+j*15,x+27,123+j*15,2+p/10,5,c);
        else L(x-19,123,x+19,123,dim,1,true);
        for(const d of [-1,1])L(x+27*d,99,x+27*d,147,c,2);
        W(x,73,p+" kN",c,14);
        u.tap(["one","two","three"][i],["I","II","III"][i],x,123,()=>s.map((a,j)=>j===i?(a+1)%4:a));
      });
      R(50,205,380,12,steel);R(50,205,380*E/18,12,max(...f)>20?red:mint);for(let j=0;j<=9;j++)L(50+380*j/9,218,50+380*j/9,223,dim,1);
      L(50+380*10/18,196,50+380*10/18,226,gold,3);
      return [f[2]>0&&f[2]<min(f[0],f[1])&&near(E,10)&&max(...f)<=20,"E = "+n(E)+" / 10 kJ · max = "+max(...f)+" kN · ΔE = "+n(E-10)+" kJ",press?"丸印がある縦線を横切るときの型の高さで、その区画に入る板の枚数が決まります。1 kN の力が 1 m にわたって働くと 1 kJ を吸収します。":"押すたびに材質が変わる。金の線は初期運動エネルギーで、赤い材料は許容荷重を超える。"];
    });

  // No impulse while the free length is being taken up. Reuse the
  // crossing limit with a longer outward coast, but keep the same deadline.
  function slackTow(j,t,F,d,slack=0){
    const lag=slack/(j/40+j/60),result=tow(j,t+lag,F,d);
    const offset=j*(t+4)-result.J*(4-lag-result.duration/2);
    return {...result,lag,offset};
  }
  kit.studio.slackTow=slackTow;
  lab("skateboard-push","リンクの二人組",
    "3 秒滑った時点で計時を始めます。糸は印が通るまで自由に繰り出し、その後は一定の力で引き合い、出会うと放します。印で繰り出す長さを、図の角で力と時間を調整し、4 秒後に行きと同じ速さで原点に戻します。",
    "大きさが等しく向きが逆の力積で二人は減速してから引き返します。同じ力積でも弱い力を長く加えると折り返しが遅くなります。",
    [40,2],[["tug",240,143],["spread",208,20],["knot",39,189]],(state,u)=>{
      const [j,t,F=0,d=0,slack]=state;
      if(u.final&&slack==null)u.archive?.("3 秒滑った後に軽い綱を一定の力で引き合い、出会ったら綱を緩めます。角を動かし、力と時間を設定しよう。同じ力積になる組合せがあれば上の金の点で切り替えられます。引き始めから 4 秒後に二人とも行きと同じ速さで原点へ戻そう。");
      if(u.final){
        const {J,offset,duration,choices,lag}=slackTow(j,t,F,d,slack);
        const keep=(f,s)=>[j,t,f,s,...(slack==null?[]:[slack])];
        if(slack!=null){
          L(39,98,39,202,dim,5);
          for(let i=0;i<=8;i++)L(32,202-13*i,46,202-13*i,i%2?steel:ink,1.7);
          W(39,222,slack+" m",gold,14);
          u.drag("knot","糸のたるみ",39,202-52*slack,(_,y)=>[j,t,F,d,snap((202-y)/13,0,8)/4]);
        }
        if(choices.length>1){
          // Discrete hooks on the constant-area curve. Keep the measured
          // impulse, change the duration, then compare the return position.
          L(80,20,400,20,steel,3);
          for(const [f,s] of choices){
            C(80+160*s,20,4,gold);
            C(80+160*s,203-f/2,4,"none",gold,1.5);
          }
          W(38,20,"J",gold,17);
          W(439,20,"Δt",dim,15);
          u.drag("spread","力積を保ち時間を調整",80+160*d,20,x=>{
            const [f,s]=choices.reduce((a,b)=>abs(80+160*b[1]-x)<abs(80+160*a[1]-x)?b:a);
            return keep(f,s);
          });
        }
        L(240,34,240,103,dim,1,true);
        [40,60].forEach((m,i)=>{
          const dir=i?1:-1,x=dir*offset/m,z=240+14*dir*j*t/m,q=240+14*x,y=i?96:69,c=i?gold:mint;
          L(31,y,449,y,steel,3);C(z,y,7,"none",c);A(z,y,q,y,c,2);C(q,y,7,c);
          W(i?350:130,choices.length>1?46:23,n(x)+" m · "+n(dir*(j-J)/m)+" m/s",c,14);
        });
        for(let j=0;j<=4;j++)L(80+80*j,123,80+80*j,203,steel,1);
        for(let j=0;j<=4;j++)L(80,123+20*j,400,123+20*j,steel,1);
        L(80,123,80,203,dim);L(80,203,400,203,dim);
        R(80,203-F/2,160*d,F/2,"#22506d",blue);
        for(let i=0;i<d*10-1;i++)L(88+i*16,204-F/2,88+i*16,202,steel,1);
        W(slack==null?37:437,slack==null?155:133,F+" N",blue,14);W(437,166,d+" s",ink,14);
        for(let i=0;i<=4;i++)W(80+80*i,227,i/2+" s",dim,15);
        u.drag("tug","引く力と時間",80+160*d,203-F/2,(x,y)=>keep(snap((203-y)/2.5,0,32)*5,snap((x-80)/16,0,20)/10),F+" N · "+d+" s");
        if(duration<d){
          R(80+160*duration,203-F/2,160*(d-duration),F/2,"#47272a",red);
          L(80+160*duration,119,80+160*duration,207,red,2,true);
        }
        if(choices.length>1)for(const [force,dt] of choices)C(80+160*dt,203-force/2,3.7,gold,bg,1);
        return [near(J,2*j)&&near(offset,0),
          (slack==null?"":"t₀ = "+n(lag,2)+" s · ")+"F = "+F+" N · t = "+n(duration,3)+" s · J = "+n(J)+" N·s"+(duration<d?" · 先に出会い、綱が緩む":""),
          slack!=null?"離れる速さは二人の速さの和です。たるみがなくなるまでの時間と、同じ速さで折り返すための力積を求めます。同じ力積でも引く時間を変えると原点に戻る時刻が変わります。":"2 列の印は 4 秒後の位置です。長方形の面積で帰りの速さを合わせ、同じ面積でも引く時間で位置が変わるか比べます。"];
      }
      const a=j*t/40,b=j*t/60;
      R(22,148,434,33,"#17394f",dim);
      for(let j=0;j<8;j++)L(31+j*54,168,43+j*54,157,steel,2);
      rail(176);
      for(let i=0;i<10;i++)L(167+20*i,40,167+20*i,55,dim,1);
      for(let i=0;i<3;i++)C(390+16*i,24,4,i<t?gold:steel);
      [0,1].forEach(i=>{
        const x=265+26*(i?3:-4.5),z=265+26*(i?b:-a),c=i?gold:mint;
        L(x,100,x,176,c);P([[x,100],[x+23,109],[x,118]],c,2,c,true);
        const s=i?1:-1;
        P([[z-19,167],[z-17,171],[z+17,171],[z+19,167]],ink,2.5);
        for(const dir of [-1,1]){
          P([[z,150],[z+6*dir,157],[z+9*dir,168]],dim,4);
          P([[z+4*s,137],[z-8*dir,141],[z-14*dir,137+6*dir]],c,3.5);
        }
        L(z,150,z+5*s,135,c,9);C(z+7*s,124,i?9:7,ink);
        W(x,200,i?"60 kg":"40 kg",c);
      });
      L(265,88,265,174,dim,1,true);L(148,48,345,48,dim);W(76,48,j+" N·s");W(406,89,t+" s");
      const push=x=>[snap((x-147)/20,1,10)*10,t];
      u.legacy("push","押す力積",push);
      u.drag("separate","押す力積",147+2*j,48,x=>abs(x-147-2*j)<10?state:[...push(x),0,0,1]);
      u.tap("time","滑走秒数",406,48,()=>[j,t%3+1,...(slack==null?[]:[0,0,1])]);
      return [near(a,4.5)&&near(b,3),"← "+n(a)+" m · → "+n(b)+" m","滑走時間は２人とも同じだ。まず距離から必要な平均の速さを逆算しよう。"];
    });

  // The two recorded settings were measured with a 6 cm drum.
  // Each ratio fixes its output shaft speed and torque at 240 W.
  // The regulator absorbs surplus tractive force. During the shift
  // a brake holds the cart still for one second. All sections are 4 m.
  function winchRun(record,r,at,setting){
    const incoming=record[6],other=record[5],torque=.06*other;
    const force=100*torque/r,v=240/force,v0=240/incoming;
    const start=at*v0,baseline=12/v0;
    const shifted=at<baseline;
    // The clutch must carry rated shaft torque. An independent
    // overload test must make it slip by a rope tension of 75 N.
    const capacity=.6*setting,tripForce=100*capacity/r;
    const slip=shifted&&capacity+1e-8<torque,safe=tripForce<=75+1e-8;
    let end=slip?start:12,blocked=0;
    if(shifted&&!slip)for(const [i,load]of [120,180,60].entries()){
      // At an exact boundary the old section is already behind the car.
      if(start<4*(i+1)-1e-8&&force<load-1e-8){
        blocked=i+1;end=max(start,4*i);break;
      }
    }
    const elapsed=shifted?at+1+(end-start)/v:baseline;
    const won=safe&&!slip&&!blocked&&baseline-elapsed>=.75-1e-8;
    return {capacity,tripForce,slip,safe,torque,force,v,v0,shifted,start,end,elapsed,baseline,blocked,won};
  }
  kit.studio.winchRun=winchRun;
  lab("work-power","牽引機のギア操作",
    "モーターは 240 W、各区間は 4 m です。Ⅰ速は F₊、Ⅱ速は F₋ の軸トルクを使います。Ⅱ速のドラムと変速カムを調整し、変速で 1 秒停止します。クラッチを引き下げて滑り始めるトルクを決め、試走します。固定ギアより 0.75 秒以上速く、Ⅱ速で動き、張力 75 N までに滑る設定を探します。",
    "Ⅰ速で 8 m 進んでから変速します。Ⅱ速のドラムが大きいほど力は弱く、速度は上がります。60 N で最短の 8 秒です。クラッチは軸トルクを伝え、ロープに過大な力がかかる前に滑る必要があります。",
    [0,0,0],[["drum",355,153],["cam",139,121],["trip",412,162]],(state,u)=>{
      const [j,t,e,...f]=state;
      const former=!u.final&&f.length===2;
      if(former)u.archive?.("モーターは最大 240 W。各区間は 4 m です。左右で一定の牽引力、上下で各区間の所要時間を決めます。完走に必要な最小の牽引力で、過負荷にならない最速の運転を計画しよう。","初めから 180 N なら最初の２区間は各３秒。最後だけ 60 N にすると１秒で進める。変速の１秒を加えて８秒だ。第１区間に時間をかけた分、変速を１回減らせる。","上に各区間の抵抗を示します。余分な力は調速機が吸収し、抵抗に負けると止まります。必要な出力は牽引力に 4 m を掛けて秒数で割った値です。過負荷のときは自動で速度を制限します。");
      const gearChart=pts=>{
        const resistance=[120,180,60],x=[142,262,382],y=F=>215-.85*F;
        // Select the first detent that the stroke actually enters.
        // Overshooting a column between detents leaves that gear unset.
        const gears=[];
        let time=0,fail=0,front=72;
        for(let i=1;i<pts.length&&gears.length<3;i++){
          const [from,to]=[pts[i-1],pts[i]];
          // Allow a small hand tremor, but not reversing the gearbox
          // through a stage that the vehicle has already crossed.
          if(to[0]<front-20){fail=2;break}
          front=max(front,to[0]);
          if(to[0]<from[0])continue;
          while(gears.length<3){
            const gate=gears.length,col=x[gate];
            const force=[60,120,180].find(h=>u.trail([from,to],col,y(h),18));
            if(!force){if(to[0]>col+18)fail=2;break}
            if(gears.length&&gears.at(-1)!==force)time++;
            gears.push(force);
            if(force<resistance[gate]){fail=1;break}
            time+=force/60;
          }
          if(gears.length<3&&(to[1]<38||to[1]>188))fail=2;
          if(fail)break;
        }
        return [gears.length,time,fail,...gears];
      };
      if(u.final&&f[0]===-1){
        const record=u.prior[0],r=j,at=t,run=e;
        const {capacity,tripForce,slip,safe,torque,force,v,v0,shifted,start,end,elapsed,baseline,blocked,won}=winchRun(record,r,at,run);
        const color=run?(blocked||slip||!safe?red:won?mint:gold):dim;
        const X=s=>48+32*s;
        for(const [i,load]of [120,180,60].entries()){
          const x=X(i*4);
          R(x,58,128,11,steel,dim);
          for(let p=0;p<load/30;p++)L(x+16+17*p,59,x+12+17*p,68,bg,2.5);
          W(x+64,14,load+" N",run&&blocked===i+1?red:ink,16);
        }
        for(let i=0;i<=3;i++)L(X(4*i),22,X(4*i),76,steel,1.6,true);
        L(X(0),56,X(12),56,dim,3);
        if(run){
          L(X(0),74,X(start),74,mint,4);
          if(shifted){
            L(X(start),74,X(end),74,gold,4);
            L(X(start),46,X(start),81,ink,2,true);
            P([[X(start)-6,82],[X(start),74],[X(start)+6,82]],ink,1,ink,true);
          }
        }
        const cartX=run?X(end):X(0);
        cart(cartX,56,run?color:mint,37);
        C(cartX,35,4,run?color:ink);
        if(run&&(blocked||slip)){
          const x=cartX+28;
          L(x-5,30,x+5,40,red,3);L(x+5,30,x-5,40,red,3);
        }
        // A 30°/s cam disengages the low gear when its pin meets
        // the dog. The time setting remains independent of drum size.
        const cam=(s,R=56)=>[99+R*cos(rad(135+30*s)),161+R*sin(rad(135+30*s))];
        C(99,161,61,"#132739",steel,3);
        path(36,q=>cam(9*q),dim,1.5);
        for(let i=0;i<=36;i++)L(...cam(i/4),...cam(i/4,i%4?52:47),i%4?steel:ink,1.6);
        for(let i=0;i<=9;i+=3)W(...cam(i,77),i+"",dim,15);
        L(...cam(at,34),...cam(at),gold,4);C(...cam(at),7,gold,bg);
        W(99,159,at+" s",gold,17);W(99,181,"Ⅰ→Ⅱ",dim,15);
        u.drag("cam","変速カムのピン",...cam(at),(x,y)=>{
          if(hypot(x-99,y-161)<18)return state;
          const a=(Math.atan2(y-161,x-99)*180/pi+225)%360;
          const s=a>315?0:snap(a/7.5,0,36)/4;
          return s===at?state:[r,s,0,-1];
        });
        // The caliper touches the edge of a single-layer rope drum.
        // A lever enlarges its displacement onto the right-hand scale.
        const y=z=>216-7*(z-6),radial=2.28*r,top=160-radial;
        W(257,93,"τ = "+n(torque)+" N·m",blue,16);
        C(259,160,53,"#122737",steel);
        disc(259,160,radial,blue);
        C(259,160,6*2.28,"none",ink,1.4);
        L(259,160,259,top,gold,3);
        L(226,top,323,top,ink,3);
        L(323,top,355,y(r),gold,2.4);
        L(355,y(22),355,y(6),steel,6);
        for(let k=6;k<=22;k++)L(345,y(k),k%4===2?365:357,y(k),dim,1.4);
        R(346,y(r)-5,18,10,gold,bg);
        W(259,225,"r = "+r+" cm",gold,15);
        u.drag("drum","Ⅱ速のドラム半径",355,y(r),(_,q)=>{
          const d=6+snap((216-q)/7,0,16);
          return d===r?state:[d,at,0,-1];
        });
        // Spring-return setting lever. Pulling once loads the limiter,
        // tests the drive and leaves a witness on the torque scale.
        const Y=k=>99+7*(k-7);
        L(412,99,412,211,steel,6);
        for(let i=8;i<=23;i++)L(410,Y(i),i%5?420:426,Y(i),dim,1.5);
        for(const i of [8,15,23])W(448,Y(i),n(.6*i),dim,14);
        if(run){
          S(397,94,397,Y(e),4,6,color);
          R(402,Y(e)-3,20,6,color);
        }
        R(400,92,24,14,mint,bg);
        W(425,229,(run?n(capacity):"—")+" N·m",ink,14);
        u.drag("trip","クラッチが滑り始めるトルク",412,99,(_,q)=>{
          const setting=snap((q-99)/7,0,16);
          return setting?[r,at,7+setting,-1]:state;
        });
        u.legacyTrace("gearChart","変速経路を描く",72,113,gearChart);
        const first="Ⅰ "+record[6]+" N · Ⅱ₀ "+record[5]+" N · t₀ = "+n(baseline)+" s · ";
        const drive=!shifted?"Ⅰ "+record[6]+" N · "+n(v0,3):slip?"τₘ = "+n(capacity)+" N·m · 0":
          "Ⅱ "+n(force)+" N · "+(blocked?0:n(v,3));
        const result=drive+" m/s · F* = "+n(tripForce)+" N · ";
        const status=slip?" · 滑り発生":blocked?" · 停止":!safe?" · 保護が遅い":!won?" · 時間超過":"";
        const hint=!run?"元のドラムの半径は 6 cm。Ⅱ速の軸トルクは F₋ × 0.06 m です。ドラムを大きくすると、牽引力と車の速さはそれぞれどう変わりますか。":
          slip?"赤線の滑り始めるトルクがⅡ速の軸トルクより小さいため、変速時にクラッチが滑り、保護ブレーキで停止しました。":
          blocked?"白い三角は変速位置、× は停止位置です。軸トルクを半径で割り、残りの各区間の抵抗と比べます。":
          !safe?"F* はクラッチが滑り始める張力です。そのトルクをドラムの半径で割り、張力が 75 N になるまでに保護が働くか調べます。":
          !shifted?"今回はゴールまでギアが変わりません。抵抗の小さい区間を探し、もっと早く高速側へ切り替えます。":
          "緑の線はⅠ速、白い三角の後がⅡ速です。240 W を各ギアの牽引力で割って速度を求め、変速の 1 秒も加えます。";
        return [!!run&&won,run?result+"x = "+n(end)+" m · t = "+n(elapsed,3)+" s"+status:
          first+"τ = "+n(torque)+" N·m · r = "+r+" cm · "+at+" s",hint];
      }
      if(u.final){
        u.archive?.("左から右に線を引き、４ m ずつの３区間にギアを割り当てよう。抵抗は順に 120、180、60 N。モーターは 240 W。発車後の変速は１回までで、変速中は 1 s 停止する。8 s 以内に着けるだろうか。","初めから 180 N なら最初の２区間は各３秒。最後だけ 60 N にすると１秒で進める。変速の１秒を加えて８秒だ。第１区間に時間をかけた分、変速を１回減らせる。");
        const resistance=[120,180,60],x=[142,262,382],y=F=>215-.85*F;
        const shifts=f.filter((F,i)=>i&&F!==f[i-1]).length;
        R(58,38,376,150,"#142942",dim,11);
        for(const x of [67,425])for(const y of [46,180])C(x,y,2,dim);
        [60,120,180].forEach(F=>{L(72,y(F),433,y(F),steel,3);W(39,y(F),F+"",dim,14)});
        W(35,24,"N");const path=[[72,113]];
        x.forEach((q,i)=>{
          W(q,24,resistance[i]+" N",ink);L(q,40,q,182,dim,1,true);
          for(const h of [60,120,180]){C(q,y(h),18,bg,dim);C(q,y(h),11,steel);C(q,y(h),4,dim);
            for(const j of [-1,1])L(q+14*j,y(h),q+21*j,y(h),dim,2)}
          if(i<f.length){
            path.push([q,y(f[i])]);C(q,y(f[i]),10,f[i]>=resistance[i]?mint:red);
            W(q,209,f[i]<resistance[i]?"×":n(f[i]/60)+" s",ink);
          }
        });
        if(e===2&&j<3){
          for(const h of [60,120,180])C(x[j],y(h),18,"none",red);
          W(x[j],207,"×",red);
        }
        for(let i=1;i<f.length;i++)if(f[i]!==f[i-1]){
          const px=x[i]-60;
          W(px,209,"+1 s",shifts>1&&i===2?red:gold,14);
        }
        if(path.length>1)P(path,e||shifts>1?red:mint,3);
        u.trace("gearChart","変速経路を描く",72,113,gearChart);
        const status=e===2?" · ギア未選択":e?" · 停止":shifts>1?" · 変速回数超過":t>8?" · 時間超過":"";
        const hint=e===2?"赤い丸の列でギアが入りませんでした。左から順に、選ぶギアの丸を通ります。":
          e?"赤い点はそのギアの力が抵抗より小さいことを表す。":
          shifts>1?"各区間でぎりぎりのギアを使うと変速は２回。どの２区間を同じギアで走れば早いだろう。":
          "各区間の所要時間は、牽引力に 4 m を掛けて出力で割った値だ。変速の時間も確保しよう。";
        return [j===3&&!e&&shifts<=1&&t<=8,
          "F = "+(f.length?f.join(" / ")+" N":"—")+" · "+shifts+" 回変速 · t = "+t+" s"+status+(u.prior[0]?.[6]?" · t₀ = "+n(u.prior[0][6]/20)+" s":""),hint];
      }
      const joint=f.length!==2,lo=f[2]||0,hi=f[3]||0;
      const fixed=f[0]??60,slot=f[1]??fixed/60;
      rail(71,38,444);
      [120,180,60].forEach((v,i)=>{
        const x=105+i*135;
        R(x-62,77,124,10,i<j?mint:steel,dim);
        for(let p=0;p<v/30;p++)L(x-43+17*p,78,x-47+17*p,86,bg,2.5);
        L(x+62,23,x+62,71,steel,1.5,true);
        W(x,14,!joint||i<j?v+" N":"?",i===j?gold:dim);
      });
      const X=48+128*j;
      cart(X,71,e?red:mint,44);R(X-14,24,28,19,steel,dim,3);
      C(X,33,7,bg,gold,1.5);C(X,33,3,dim);
      const p=76+1.8*(fixed-60),q=229-30*slot,watts=4*fixed/slot;
      for(let j=0;j<=18;j++)L(76+18*j,109,76+18*j,199,steel,1,j%3!==0);
      for(let i=1;i<=4;i++){
        const y=229-30*i;
        L(76,y,400,y,steel,1);W(44,y,i+" s",dim,14);
      }
      marks(76,400,199,6,i=>60+i*30);
      W(440,222,"N",dim,15);
      L(76,q,p,q,blue,2.5);L(p,199,p,q,gold,2.5);
      if(watts>240)L(p,q,p,229-fixed/2,red,3,true);
      const schedule=(x,y)=>{
        const F=60+10*snap((x-76)/18,0,18),target=snap((229-y)/3,10,40)/10;
        const passed=F<120?0:F<180?1:3,over=4*F>240*target+1e-8;
        return [passed,passed*max(target,F/60),over?2:+(passed<3),F,target];
      };
      if(joint){
        // At full power the two displayed quantities are linked. Detents
        // are selected by orthogonal projection onto this physical rail.
        const point=i=>[76+18*i,199-5*i];
        L(...point(0),...point(18),mint,3);
        for(let i=0;i<=18;i++)C(...point(i),3,bg,mint,1.4);
        for(const [force,col]of [[lo,red],[hi,gold]])if(force)C(...point((force-60)/10),9,"none",col,3);
        u.drag("ratio","定出力の変速レバー",p,q,(x,y)=>{
          const i=snap(((x-76)*18+(199-y)*5)/349,0,18),F=60+10*i;
          if(F===fixed)return state;
          const passed=F<120?0:F<180?1:3;
          return [passed,passed*F/60,+(passed<3),F,F/60,
            passed===1?max(F,lo):lo,passed===3?min(F,hi||Infinity):hi];
        });
        u.legacy("schedule","牽引力と区間の秒数",schedule);
      }else u.drag("schedule","牽引力と区間の秒数",p,q,schedule);
      // Old fixed-output trials ran exactly at 240 W.
      u.legacy("fixed","固定牽引力",x=>{
        const F=60+10*snap((x-76)/18,0,18),passed=F<120?0:F<180?1:3;
        return [passed,passed*F/60,+(passed<3),F];
      });
      if(joint)return [false,fixed+" N · "+n(slot,3)+" s × "+j+" · "+4*j+" m · F₋ / F₊ = "+(lo||"—")+" / "+(hi||"—")+" N","1 目盛は 10 N です。二つの印は第 2 区間で止まった最大の力と、完走した最小の力を記録します。もっと速く完走できそうなら、力を下げて試します。"];
      return [false,fixed+" N · "+n(slot,3)+" s × 3 · P* = "+n(watts)+" W · t = "+n(t,3)+" s · "+4*j+" m"+(e===2?" · 速度制限":"")+(j<3&&e?" · 停止":""),"上は抵抗力、下は牽引力だ。各ギアで４メートル進む仕事を比べよう。"];
    });

  lab("work-energy","制動区間を設ける",
    "同じ路面を別々に走らせます。初めの運動エネルギーは各 30 J。0 m から右に進む車は中央で 18 J を残して 8 m で停止、10 m から左に進む車は中央で 6 J を残して 2 m で停止させます。左下から 1 枚 1 m のタイルに制動力 6 N の素材を塗ります。もう一度塗ると消えます。",
    "2 回の試走では、それぞれの出発点から抵抗力のした負の仕事を積算します。中央までに失った運動エネルギーから左右に必要な枚数が決まり、運動エネルギーを使い切る最後の 1 枚で停止位置が決まります。",
    [1,6,0,8],[["paint",107,210,107,143,145,143,145,210,259,210,259,143,373,143]],([a,b,k,probe],u)=>{
      if(u.final){
        // The same floor is tested twice, with a fresh kinetic energy budget
        // at each end. A missing gate reading must not be treated as zero.
        const X=i=>50+38*i,Y=e=>108-2.5*e;
        for(let i=0;i<=10;i++){
          L(X(i),33,X(i),108,i===5?dim:steel,i===5?1.8:1);
          if(i===10)break;
          const pad=k&1<<i,x=X(i)+19;
          R(x-17,128,34,30,pad?red:steel,dim);
          C(x,143,4,pad?bg:dim);
          if(pad)for(const d of [-1,1])L(x+d*11,130,x+d*11,156,bg,2);
        }
        for(let e=0;e<=30;e+=6)L(50,Y(e),430,Y(e),e?steel:dim,1);
        for(const e of [0,6,18,30])W(24,Y(e)+(e===0?4:0),e,dim,15);
        W(24,14,"J",dim,14);
        marks(50,430,162,10,i=>i);W(457,186,"m",dim,15);
        const trial=(d,color,target,stop)=>{
          const path=[],start=d>0?0:10;
          let i=start,e=30,central;
          for(;;){
            path.push([X(i),Y(e)]);
            if(i===5)central=e;
            if(!e||i===start+10*d)break;
            if(k&1<<min(i,i+d))e-=6;
            i+=d;
          }
          P(path,color,d>0?4.4:2.7);
          A(X(start),Y(30),X(start+d*.5),(path[1][1]+Y(30))/2,color,2.8);
          if(central!=null)C(X(5),Y(central),3.6,color,bg,1);
          const at=e?null:i;
          if(at!=null){
            L(X(i),109,X(i),125,color,2.2);C(X(i),108,4,color,bg,1);
          }
          C(X(5),Y(target),6.6,"none",color,1.8);
          C(X(stop),108,6.6,"none",color,1.8);
          const measured=central==null?"—":central+" J",position=at==null?"—":i+" m";
          W(d>0?138:340,15,(d>0?"A → ":"B ← ")+measured+" · "+position,color,15);
          return {central,at,reading:(d>0?"A → ":"B ← ")+"E₅ = "+measured+" · "+(at==null?"測定区間を通過":"x = "+position)};
        };
        const right=trial(1,mint,18,8),left=trial(-1,gold,6,2);
        L(39,210,430,210,dim,1.6,true);
        L(17,230,39,210,gold,5);R(23,202,31,14,steel,gold,5);
        u.trace("paint","制動材を塗る",39,210,pts=>{
          // Each cell is toggled once per stroke, independent of sampling
          // density. A learner can repair one gap or paint an entire layout.
          let mask=k;
          for(let i=0;i<10;i++)if(u.trail(pts,X(i)+19,143,16))mask^=1<<i;
          return [a,b,mask];
        });
        const pass=right.central===18&&left.central===6;
        const hint=!k?"両端からそれぞれ 5 m の光ゲートまで数えてください。制動材 1 枚で 6 J 減ります。手前の破線に沿って空けたい場所を通り過ぎ、タイルの丸印に戻って塗り続けられます。":
          right.central==null||left.central==null?"光ゲートの表示が横線なら、車は中央に来る前に止まっています。その車の出発点から数え直してください。1 回の試走で走り切れる制動材は 5 枚です。":
          !pass?"5 m の光ゲートでの値を比べてください。各車は何 J ずつ失いましたか？ 右へ進む車では左半分、左へ進む車では右半分に注目します。":
          "どちらの光ゲートの測定値も目標どおりです。それぞれの出発点から数えて 5 枚目の出口はどこですか？ 同じ側の中で場所を替えれば、中央の測定値は変わりません。";
        return [pass&&right.at===8&&left.at===2,right.reading+" | "+left.reading,hint];
      }
      for(let i=0;i<=10;i++)L(50+38*i,27,50+38*i,102,steel,1);
      for(let j=0;j<=5;j++)L(50,27+15*j,430,27+15*j,steel,1);
      W(27,27,"30",dim,15);W(27,102,"0",dim,15);
      const gate=(at,x,energy)=>at<x?"—":n(energy)+" J";
      const stopDot=at=>{if(at<=10){L(50+38*at,102,50+38*at,123,mint,2);C(50+38*at,102,3.6,mint,bg,1);}};
      const F=k?9:6,E=x=>max(0,30-F*trim(x-a,0,b-a)),x=50+38*a,y=50+38*b;
      R(x,127,y-x,35,steel,red);
      for(let j=a;j<b;j++)for(let i=0;i<2+k;i++)
        L(56+38*j+10*i,156,62+38*j+10*i,135,k?red:dim,2);
      const inspect=probe!=null;
      W(170,15,inspect?(k?"B":"A"):F+" N",gold,14);
      if(inspect)u.legacy("pad","ブレーキ材を替える",()=>[a,b,1-k],"tap");
      else u.archive?.("初めの運動エネルギーは 30 J。9 N の強いブレーキに替え、出口を 5 m に置こう。5 m と 8 m の両方で 12 J 残せるかな。",null,"抵抗力の切り替えボタンを押してください。金色の輪は各光ゲートでの運動エネルギーの目標値、横線は未到達を表します。2 か所の測定値が同じなら、その間にエネルギーは失われていません。");
      u.tap(inspect?"surface":"pad","ブレーキ材を替える",110,17,()=>inspect?[a,b,1-k,probe]:[a,b,1-k]);marks(50,430,166,10,i=>i);
      // A stopped car never reaches a later gate. End its trace at the
      // fractional stopping position instead of drawing fictional zeroes.
      const stop=E(b)>0?Infinity:a+30/F,end=min(b,stop);
      L(50,102,430,102,dim);
      P([0,a,end,...(stop>10?[10]:[])].map(i=>[50+38*i,102-2.5*E(i)]),mint,3);
      for(const X of [240,354])C(X,72,6,"none",gold);
      stopDot(stop);W(397,14,"E / J",ink,15);
      const retain=(x,y)=>inspect?[x,y,k,probe]:[x,y,k];
      u.drag("in","入口",x,137,p=>retain(snap((p-50)/38,0,b-1),b),a+" m");
      u.drag("out","出口",y,137,p=>retain(a,snap((p-50)/38,a+1,10)),b+" m");
      if(inspect){
        const q=50+38*probe;
        // A stopped vehicle at a gate reads zero. After the stop
        // there is no observation, even if a tile is still covered.
        for(let i=0;i<=1;i++){
          const X=q+38*i,pos=probe+i;
          L(X,31,X,100,violet,1.6);
          if(pos<=stop)C(X,102-2.5*E(pos),4,violet,ink,1.2);
        }
        L(q,50,q+38,50,violet,3);R(q+10,44,18,12,steel,violet,3);
        u.drag("sample","1 区画の測定枠",q+19,50,x=>[a,b,k,snap((x-69)/38,0,9)],probe+"–"+(probe+1)+" m");
        const delta=stop>=probe+1?E(probe)-E(probe+1):null;
        W(240,220,"ΔE = "+(delta==null?"—":n(delta)+" J")+" / 1 m",violet,16);
        return [false,(k?"B":"A")+" · "+a+"–"+b+" m · E₅ = "+gate(stop,5,E(5))+" · E₈ = "+gate(stop,8,E(8))+
          " · "+gate(stop,probe,E(probe))+" → "+gate(stop,probe+1,E(probe+1)),"左上で材料を替え、上の測定枠を動かして両端の運動エネルギーを調べます。1 m あたりの消費が大きい材料はどちらですか。2 ゲート間では減速できません。"];
      }
      return [false,F+" N · x = "+a+"–"+b+" m · E₅ = "+gate(stop,5,E(5))+" · E₈ = "+gate(stop,8,E(8)),"金の輪が目標だ。8 m より手前で停止していないか確認しよう。"];
    });

  lab("energy-track","発電ローラーをどこに付ける？",
    "初速を 5.6 m/s に変えます。発電輪は進入速度 7～8 m/s で作動し、1 kg のおもりを上げます。高さを設定し、下りと上りで試走します。高さを同じに保ち、両方の山頂速度を 3～4 m/s、片方だけ谷底の速度を 8.7～9 m/s にします。",
    "理想的な発電輪は台車のエネルギーをおもりの位置エネルギーに変えます。上げる高さが同じなら山頂の速さも同じです。谷底の測定値からはエネルギーを取り出した場所が分かります。",
    [2,1],[["hoist",437,172],["test"],["wheel",272,167],["test"]],([h,k,i=1,E=0,f=0,left,right],u)=>{
      const v=sqrt(2*g*h),w=sqrt(2*g*max(0,h-k)),y=200-32*h,z=200-32*k;
      const track=t=>[55+310*t,200-32*(t<.5?h:k)*cos(pi*t)**2];
      rail(201);
      for(let j=0;j<=10;j++){
        const [x,y]=track(j/10);
        L(x,y,x,201,steel,3);
        if(j<10)L(x,y,x+31,201,steel,1.3);
      }
      for(const X of [197,222]){
        R(X-2,179,4,21,steel,dim,1);
        C(X,180,3,blue);
      }
      path(50,track,mint,4);
      for(let j=0;j<=20;j++){
        const [x,y]=track(j/20);
        L(x,y,x,y+4,ink,1.3);
      }
      for(let i=0;i<5;i++)L(19,200-32*i,30,200-32*i,dim);
      L(280,104,442,104,gold,1,true);W(440,91,"3 m",gold);
      if(u.final){
        // Treat the wheel as a short regenerative contact. Its *incoming*
        // speed controls engagement, before any energy can be extracted.
        const linked=left!=null;
        const {slots,s,entry,on,low,top,peak}=recovery(h,k,i,E);
        const [x,Y]=track(s),ok1=low>=8.7&&low<=9,ok2=peak>=3&&peak<=4;
        const reach=H=>H>=k?1:1-Math.acos(sqrt(H/k))/pi;
        L(55,y,365,y,dim,1,true);C(...track(reach(h)),5,"none",red);
        R(35,y-20,34,14,steel,blue,3);
        C(42,y-4,4,bg,dim);C(62,y-4,4,bg,dim);
        A(35,82,106,82,blue,3);W(68,58,"5.6 m/s",blue,14);
        R(123,11,296,64,steel,dim,6);
        W(192,29,"E = "+n(E)+" J",gold,16);
        W(337,29,"v = "+(f?n(entry)+" m/s":"—"),f&&!on?red:ink,15);
        if(linked){
          const H=round(100*E/g),handle=212-.8*H;
          for(const [j,x,t] of [[left,195,"↘"],[right,341,"↗"]]){
            const val=j<0?"—":n(recovery(h,k,j,E).low)+" m/s";
            W(x,55,t+" "+val,j<0?dim:ink,15);
          }
          L(437,115,437,215,steel,3);C(437,114,7,steel,dim);
          for(let j=0;j<=12;j++)L(448,212-8*j,j%5?453:459,212-8*j,dim,1.2);
          R(427,handle-7,20,14,gold,bg);
          L(395,200,455,200,steel,2);
          u.drag("hoist","おもりの上昇高",437,handle,(_,y)=>{
            const e=snap((212-y)/4,0,24)*5*g/100;
            return e===E?[h,k,i,E,f,left,right]:[h,k,i,e,0,-1,-1];
          });
        }else{
          L(139,57,403,57,bg,6);
          for(let j=0;j<=24;j++)L(139+11*j,57,139+11*j,j%4?61:66,dim,1.6);
          const X=139+22*E;
          R(X-6,44,12,21,gold,bg,2);
          u.drag("capture","回収エネルギー",X,57,x=>[h,k,i,snap((x-139)/11,0,24)/2,0]);
        }
        if(f){
          path(48,q=>track(reach(top)*q),gold,3);
          C(...track(reach(top)),6,ink);
          W(202,140,n(low)+" m/s",ok1?mint:red);
          W(365,86,k>top?"×":n(peak)+" m/s",ok2?mint:red);
        }
        for(const [j,at]of slots.entries())C(...track(at/10),5,bg,j===left||j===right?mint:dim,1.8);
        const c=f?on?mint:red:gold;
        C(x,Y,14,steel,c,2.5);C(x,Y,4,c);
        for(let j=0;j<5;j++){
          const a=tau*j/5;L(x+5*cos(a),Y+5*sin(a),x+12*cos(a),Y+12*sin(a),c,2.5);
        }
        for(const X of [203,217])R(X,173,5,29,steel,dim,1);
        L(205,181,220,181,!f?dim:ok1?mint:red,1.7);
        u.drag("wheel","発電ローラーを移動",x,Y,p=>{
          const j=slots.reduce((a,b)=>abs(p-55-31*b)<abs(p-55-31*a)?b:a);
          return [h,k,slots.indexOf(j),E,0,...(linked?[left,right]:[])];
        });
        if(linked){
          const paired=left>=0&&right>=0;
          const speeds=[left,right].map(j=>j<0?null:recovery(h,k,j,E).low);
          const success=paired&&ok2&&speeds.filter(v=>v>=8.7&&v<=9).length===1;
          u.btn("test","試走",f?null:()=>[h,k,i,E,1,on&&s<.5?i:left,on&&s>.5?i:right]);
          return [!!f&&on&&success,"Δh = "+round(100*E/g)+" cm · E = "+n(E)+" J · "+
            "谷底"+" ↘ / ↗ "+speeds.map(v=>v==null?"—":n(v)).join(" / ")+" m/s"+
            (f?" · "+(on?"山頂"+" "+(top<k?"×":n(peak)+" m/s"):"かみ合わず"):""),
            !f?"上げる高さを変えると回収量が変わり、比較表はリセットされます。位置だけを変えると反対側の谷底の値が残ります。":
            !on?"ローラーがかみ合いませんでした。低い位置ほど台車は速くなります。取り付け位置を変えてみます。":
            !ok2?peak>4?"山頂でまだ速すぎます。おもりを上げる高さは高くしますか、低くしますか。":
            "回収しすぎて山頂で台車の運動エネルギーが足りません。":
            "高さを保って発電輪を谷底の反対側に移し、試走します。"];
        }
        u.btn("run","試走",f?null:()=>[h,k,i,E,1]);
        return [!!f&&on&&ok1&&ok2,
          "以前の課題では片側だけで回収量を調整し、谷底と山頂の速さを合わせます。"+" · E = "+E+" J"+(f?" · "+(on?"v = "+n(entry)+" m/s":"かみ合わず")+" · v₁ = "+n(low)+" m/s · v₂ = "+(k>top?"×":n(peak)+" m/s"):""),
          !f?"丸い穴が取り付け位置です。試走すると、エネルギーの横の v にローラーに入る直前の速さが表示されます。":
          !on?"ローラーがかみ合いませんでした。低い位置ほど台車は速くなります。取り付け位置を変えてみます。":
          !ok1?"谷底の光電ゲートが測ったのは回収前の速さでしょうか、回収後の速さでしょうか。取り付け位置だけ変えてみます。":
          "谷底の条件は満たしました。回収量が多いほど、山頂に着いたときの運動エネルギーは少なくなります。"];
      }
      if(h<k){
        const turnaround=1-Math.acos(sqrt(h/k))/pi;
        L(55,y,...track(turnaround),dim,1.5,true);
        path(48,t=>track(t*turnaround),gold,3);
        C(...track(turnaround),6,bg,red,2);
      }
      W(209,151,n(v)+" m/s");W(211,41,h+" / "+k+" m",blue);
      const move=(_,b)=>[snap((200-b)/16,2,10)/2,k];
      u.legacy("start","出発台",move);
      u.drag("platform","出発台",55,y,(x,b)=>[...move(x,b),2]);
      u.drag("hill","第２の山",365,z,(_,b)=>[h,snap((200-b)/16,2,10)/2,...(i===2?[2]:[])]);
      return [false,"v₁ = "+n(v)+" m/s · v₂ = "+(k>h?"到達不可":n(w)+" m/s"),"まず出発点と谷底の高低差を見よう。頂上でも運動エネルギーが必要だ。"];
    });

  lab("potential","ばね式配送管",
    "圧縮量はそのまま。前回の出発点からの上昇距離を、今度は白線から測ります。巻数を変えて新しい金の線まで上げ（±2 cm）、運動エネルギーが今回のばねの初期エネルギーの 48～52% になる位置に光電ゲートを置きます。",
    "カプセルは自然長の基準線より下から出発します。ばねを離れた後、初めの弾性エネルギーの半分が運動エネルギーとして残っていれば、上昇距離の半分を進んでいます。光ゲートの高さは基準線から測り直します。",
    [14,0],[["clamp",363,94],["gate",182,122],["fire"]],([d,j,turns=10,f=0,H=65],u)=>{
      // All heights use the capsule centre. Two different cartridges
      // can lift it four compression lengths, measured from release.
      const modern=u.final?u.prior[0][2]===-1:turns===-1,old=!modern&&(u.final||j!==0);
      const target=old?80:4*d;
      const N=u.final?turns:[20,8,10][j],k=1960/N,E=k*(d/100)**2/2;
      // E = m g Δh, m = 0.5 kg and k = 1960/N. Cancel units before
      // dividing: at the exact turning point there is no crossing.
      const rise=2*d*d/N,h=rise-d,release=152+d,top=152-h,goal=(u.final?152:release)-target;
      const Y=f?152:release,flash=f&&h>H,ratio=1-(d+H)/rise;
      R(55,13,94,214,"#1b3247",dim,15);
      for(const x of [65,139])L(x,25,x,214,steel,3);
      for(let a=-2;a<=12;a++)L(56,152-10*a,a%2?64:70,152-10*a,dim,1.5);
      L(37,152,159,152,ink,1.7,true);W(22,152,"0",ink);
      L(38,goal,157,goal,gold,3);
      for(const x of [48,156])R(x-4,goal-6,8,12,steel,gold,1);
      R(73,215,58,7,steel,dim,1);
      S(102,216,102,Y+12,N,17,blue);
      R(78,Y+11,48,5,steel,dim,1);
      const y=f?top:release;
      R(91,y-11,22,22,mint,ink,9);
      C(102,y,3,bg);
      if(f||!u.final){
        L(80,release,80,top,blue,1.4,true);
        L(93,top,111,top,gold,3);
        if(!f)C(102,top,6,gold,bg);
        else C(102,release,6,"none",dim,1.4);
      }
      if(u.final){
        const t=152-H,q=38+7*turns;
        L(182,52,182,152,steel,6);
        for(let i=0;i<=20;i++)L(178,52+5*i,i%2?186:192,52+5*i,dim,1);
        for(const x of [53,151])R(x-6,t-8,12,16,steel,flash?mint:violet,2);
        L(59,t,145,t,flash?mint:violet,2,true);
        L(157,t,181,t,violet,3);
        W(238,t,H+" cm",violet);
        W(233,22,"+"+target+" cm",gold,15);
        if(modern){
          const high=release-target;
          L(45,release,45,high,violet,2);
          L(39,high,68,high,violet,2);L(39,release,68,release,violet,2);
        }
        W(362,18,"k = "+n(k,1)+" N/m",blue,16);
        R(313,31,100,129,bg,steel,8);
        for(let i=1;i<=16;i++){
          const y=38+7*i;
          L(327,y-7,399,y,i<=turns?blue:steel,1.8);
          L(327,y,399,y,i<=turns?mint:steel,3);
        }
        L(313,q,413,q,gold,4);W(439,q,N,gold);
        W(344,184,"K / E",violet,14);
        R(253,200,182,13,bg,dim);
        if(flash)R(254,201,180*ratio,11,mint);
        L(344,195,344,218,gold,2);
        u.drag("gate","光ゲートの高さ",182,t,(_,y)=>[d,j,N,0,modern?snap(152-y,0,100):5*snap((152-y)/5,0,20)],H+" cm");
        u.drag("clamp","有効巻数",363,q,(_,y)=>[d,j,modern?snap((y-38)/3.5,12,32)/2:snap((y-38)/7,6,16),0,H],"N = "+N);
        u.btn("fire","カプセルを放す",f?null:()=>[d,j,N,1,H]);
        const fraction=!f?"—":flash?n(ratio*100,1)+"%":"ゲートを通過せず";
        const hint=!f?(modern?"紫の目盛りは前回の上昇距離です。半巻きずつ調整でき、巻数を減らすほどばねが硬くなります。光電ゲートの高さは白線から上向きに測ります。小目盛りは 5 cm で 1 cm ずつ調整できます。":"有効な巻き数が少ないほど、ばねは硬くなります。光ゲートの高さ H は自然長の基準線から上向きに測ります。1 目盛りは 5 cm です。"):
          !near(h,target,2)?"まず巻き数を調整します。手を離す位置からの上昇距離には、自然長の基準線から目標までの高さに、ばねを縮めた長さを足す必要があります。":
          !flash?"光ゲートが高すぎてカプセルが通りません。自然長の基準線と最高点の間に移してみてください。":
          "残っている運動エネルギーは、光ゲートと最高点の高さの差に対応します。手を離してから最高点までの上昇距離と比べてみてください。";
        // 48% ≤ K/E ≤ 52%. N changes by half turns, so both endpoints
        // remain exact after multiplying by the common denominator.
        const halfEnergy=abs(d*d-N*(d+H))*25<=d*d;
        return [!!flash&&near(h,target,2)&&halfEnergy,
          "N = "+N+" · k = "+n(k,1)+" N/m · E = "+n(E)+" J · H = "+H+" cm · h = "+(f?n(h,1)+" cm":"—")+" · K / E = "+fraction,hint];
      }
      // This benchmark follows the release point, unlike the fixed ring in the second run.
      W(218,goal,old?"↑ 80 cm":"↑ 4d",gold,16);
      if(!old){
        L(32,release,32,goal,mint,1.5);
        for(let i=0;i<=4;i++)L(25,release-i*d,39,release-i*d,mint,2);
      }
      W(226,152,"h = 0",ink,15);
      W(334,24,"d = "+d+" cm",mint,17);
      const D=66+9*(d-11);
      L(286,66,286,183,dim,4);
      for(let i=0;i<=13;i++)L(278,66+9*i,297,66+9*i,dim,1.5);
      L(132,release+13,266,release+13,mint,2);
      L(266,release+13,286,D,mint,2);
      const slot=i=>322+i*60;
      L(317,171,447,171,steel,6);
      [20,8,10].forEach((count,i)=>{
        const x=slot(i),c=[blue,gold,mint][i];
        R(x-21,47,42,108,"#14293d",i===j?c:steel,5);
        S(x,56,x,145,count,15,i===j?c:dim);
        for(const y of [52,144])R(x-17,y,34,5,steel,c);
      });
      R(slot(j)-18,160,36,21,steel,[blue,gold,mint][j]);
      W(382,208,k+" N/m",blue);
      u.drag("push","押さえ板",286,D,(_,y)=>[11+snap((y-66)/9,0,13),j,...(modern?[-1]:[])]);
      u.drag("magazine","ばねの交換台",slot(j),171,x=>[d,snap((x-322)/60,0,2),-1]);
      if(!modern)u.legacy("coil","ばねを切り替える",()=>[d,(j+1)%3],"tap");
      return [false,(old?"以前の課題は 20 cm 圧縮し 80 cm 上げます。"+" · ":"")+"d = "+d+" cm · k = "+k+" N/m · E = "+n(E)+" J · h = "+n(h,1)+" cm",
        "金色の点は最高点です。金色の線は手を離す位置に合わせて動きます。"];
    });

  lab("conservative","二つの運搬路",
    "先ほど測ったそりを装着。1 kg の荷物を高さ 3 m の台に等速で運び、仕事を 41.4 ± 0.4 J にします。左下から金の輪まで描きます。1 マスは 1 m。紫は前の道のりと仕事の差です。",
    "高さの差が同じなら重力のする仕事も同じです。そりに働く抵抗は一定なので、2 回の運搬の仕事の差を道のりで割ると抵抗の大きさが求まります。",
    [0,0,0],[["route",73,61,289,42]],([m,j,k,...coords],u)=>{
      const e=3*g,kind=(u.final?u.prior[0][3]:coords[0])??2;
      const drag=[0,1.8,2,2.2][kind],letter="–ABC"[kind],pad=[dim,violet,gold,mint][kind];
      if(u.final){
        // Credit an actual pair: direct and detour measurements may coexist.
        // If both qualify, carry the last matched route onto the sketch.
        const [mask,,via]=u.prior[0],long=(mask&10)===10&&(via||(mask&5)!==5);
        const old=long?7:5,loss=old*drag;
        const first=[73,204],last=[289,42],pts=[first];
        for(let x=0;x<=4;x++)L(73+54*x,42,73+54*x,204,steel);
        for(let y=0;y<=3;y++)L(73,42+54*y,289,42+54*y,steel);
        for(const x of [73,289])for(const y of [42,204])C(x,y,4,bg,dim);
        L(41,217,124,217,dim,4);L(270,55,315,55,dim,4);
        P([first,[73,42],last],dim,2);L(...first,...last,dim,1,true);
        C(...last,16,"none",gold);
        for(let i=0;i<coords.length;i+=2)pts.push([coords[i],coords[i+1]]);
        if(pts.length>1)P(pts,mint,4);C(...pts.at(-1),6,ink);
        const length=pts.slice(1).reduce((sum,[x,y],i)=>sum+hypot(x-pts[i][0],y-pts[i][1])/54,0);
        const gravity=g*(204-pts.at(-1)[1])/54,work=gravity+drag*length;
        L(320,39,320,203,steel,1.5);
        W(393,35,letter+"  ·  "+old+" m",violet);
        W(393,64,"ΔW = "+n(loss)+" J",violet);
        L(338,84,447,84,steel);
        W(393,111,n(length)+" m",mint);
        W(393,151,"Wg = "+n(-gravity)+" J",blue);
        W(393,191,"W = "+n(work)+" J",gold);
        u.trace("route","運搬経路を描く",...first,points=>{
          const path=points.slice(1).map(([x,y])=>[trim(x,24,310),trim(y,12,224)]);
          const [x,y]=path.at(-1),arrived=hypot(x-289,y-42)<18;
          if(arrived)path[path.length-1]=last;
          return [+arrived,j,k,...path.flat()];
        });
        return [!!m&&near(work,41.4,.400001),"s = "+n(length)+" m · Wg = "+n(-gravity)+" J · W = "+n(work)+" J",
          !m?"測った仕事の差と道のりから、1 m 当たりの余分な仕事を求めます。始点は固定、終点は金の輪です。":
          work>41.8?"遠回りで増えた仕事は抵抗に使われました。曲がり角を対角線に近づけてみます。":
          work<41?"終点の高さは十分です。重力の仕事を変えずに運搬の仕事を増やすには、どこで迂回しますか。":
          "金の輪に着くと重力の仕事は前と同じ。余分にした仕事を抵抗の大きさで割って目標の距離を出そう。"];
      }
      const active=j?kind:0,observed=!!(m&1<<(2*j+k));
      const work=i=>e+drag*(i?7:5);
      for(let j=0;j<=4;j++)L(54+47*j,40,54+47*j,181,steel,1);
      for(let j=0;j<=3;j++)L(54,40+47*j,242,40+47*j,steel,1);
      for(let j=0;j<4;j++)L(54+j*47,181-j*35.25,101+j*47,181,steel,2);
      P([[54,181],[242,40],[54,40],[54,181]],dim,3);L(54,181,242,40,mint,4);W(152,26,"4 m");W(25,110,"3 m");
      for(const [x,y] of [[54,40],[54,181],[242,40]]){C(x,y,9,bg,dim);C(x,y,3,gold)}
      crate(m?220:32,m?23:163,35,25,mint);
      if(j)R(m?216:28,m?45:185,43,5,pad,pad);
      for(let i=0;i<2;i++){
        const y=78+65*i;W(298,y,i?"7 m":"5 m",i?gold:mint);
        W(359,y,m&1<<i?n(e):"—",blue);W(421,y,m&4<<i?n(work(i)):"—",gold);
        u.tap(i?"detour":"direct",i?"迂回":"直行",i?54:153,i?71:107,()=>[m|1<<(2*j+i),j,i,...coords]);
      }
      L(321,54,451,54,steel);L(321,109,451,109,steel);
      L(390,47,390,160,steel);
      W(292,34,"W / J",dim);W(359,34,"W₀",blue);W(421,34,j||m&12?"W"+letter:"W?",gold);
      const x=i=>264+60*i;
      L(258,215,449,215,steel,5);
      for(let i=0;i<=3;i++){
        const color=[dim,violet,gold,mint][i];
        W(x(i),184,"–ABC"[i],color);
        R(x(i)-19,203,38,10,steel,color);
        for(let k=0;k<i;k++)L(x(i)-10+k*8,211,x(i)-6+k*8,206,color,2);
      }
      R(x(active)-23,199,46,20,"none",ink);
      u.drag("lining","そりの材質",x(active),209,p=>{
        const next=snap((p-264)/60,0,3);
        if(next===active)return [m,j,k,...coords];
        // Removing a shoe preserves its measurements. Swapping materials
        // keeps the frictionless runs but retires the old gold column.
        return [next&&next!==kind?m&3:m,+!!next,k,next||kind];
      });
      if(!coords.length)u.legacy("shoe","抵抗板",()=>[m,1-j,k],"tap");
      const crossed=(m&3)&&(m&12)&&!((m&5)===5||(m&10)===10);
      return [m===15,(crossed?"同じ経路で比較"+" · ":"")+"Wg = −"+n(e)+" J · W = "+(observed?n(j?work(k):e)+" J":"—"),
        crossed?"2 列の道のりが違います。同じ行を埋めると、そりで増えた仕事を比べられます。":
        "青の列はそりなし、金の列は選んだそりです。材質を変えたら金の列だけ測り直します。"];
    });

  lab("work-angle","横移動の仕事を相殺",
    "矢印を動かし、1 目盛 1 N で一定の力を作ります。左下から右上へ進み、横と縦の仕事の合計をそれぞれ前の記録と合わせます。角を押して経路を折り替え、途中の累積仕事の絶対値を最初の仕事の大きさの 3 分の 1 以下に抑えます。",
    "一定の力の成分にその方向の変位の合計を掛けると、その方向の仕事が求まります。角を折り替えると、二つの区間の順番が入れ替わります。終点の仕事は同じでも、途中までの累積は変化します。",
    [0,90],[["resultant",139,162],["bend3"],["bend2"],["bend4"]],([a,b,...steps],u)=>{
      const former=!u.final&&!steps.length&&(a!==0||b!==90);
      if(former)u.archive?.("箱は右、次に上に動く。10 N の力の矢印をそれぞれ回し、各区間の仕事をゼロにしよう。","一定の力の全仕事は始点から終点までの変位で決まる。角を反転させると２区間の仕事の順が入れ替わり、終点でゼロでも途中で範囲を外れることがある。","引く力を進行方向から逆向きまで回し、それぞれの仕事の符号がどこで変わるか観察しよう。");
      if(u.final&&steps.length===7){
        // Keep the two measured works, not the directions of the two
        // old handles. A single constant force must account for both.
        const [target,...route]=steps,limit=abs(target)/3;
        const horizontal=3*a,vertical=2*b,match=horizontal===target&&vertical===-target;
        const X=105+8.5*a,Y=111-8.5*b;
        R(20,26,170,170,"#142f42",steel);
        for(let i=-10;i<=10;i++){
          const x=105+8.5*i,y=111+8.5*i;
          L(x,26,x,196,i%5?steel:dim,i?1:2);
          L(20,y,190,y,i%5?steel:dim,i?1:2);
        }
        W(105,12,"F↑ = "+b+" N",gold,15);
        W(105,219,"F→ = "+a+" N",mint,15);
        if(a)A(105,111,X,111,mint,3);
        if(b)A(X,111,X,Y,gold,3);
        if(a&&b)A(105,111,X,Y,ink,3.1);
        C(105,111,4,ink);C(X,Y,6,bg,ink);
        u.drag("resultant","一定の力を合成",X,Y,(x,y)=>[snap((x-105)/8.5,-10,10),snap((111-y)/8.5,-10,10),...steps]);
        // A provisional replay still contains the old angle dial.
        u.legacy("linked","一定の力の向きを回す",(p,q)=>{
          const t=round(Math.atan2(100-q,p-104)/rad(15))*15;
          return [t,t,...route];
        });
        const H=[0,1,1.5,2],xy=(i,j)=>[245+68*i,188-68*H[j]];
        W(349,13,"W* = "+target+" / "+(-target)+" J",ink,15);
        W(215,31,"m",dim,14);
        for(let i=0;i<=3;i++){
          L(...xy(0,i),...xy(3,i),steel,1.8);L(...xy(i,0),...xy(i,3),steel,1.8);
          W(214,xy(0,i)[1],H[i],dim,14);W(xy(i,0)[0],211,i,dim,14);
        }
        C(...xy(3,3),9,bg,gold);C(...xy(0,0),7,bg,ink);
        let i=0,j=0,peak=0;
        route.forEach((up,h)=>{
          const [x,y]=xy(i,j);
          if(up)j++;else i++;
          const [u1,v]=xy(i,j),w=i*a+H[j]*b,excess=abs(w)>limit;
          peak=max(peak,abs(w));
          const delta=up?b:a,c=excess?red:delta===0?dim:delta>0?mint:gold;
          L(x,y,u1,v,c,4);
          A(x,y,(x+2*u1)/3,(y+2*v)/3,c,3.3);
          C(u1,v,5,bg,c,2.5);
          if(excess){
            const m=(x+u1)/2+(up?10:0),n=(y+v)/2+(up?0:-10);
            L(m-3,n-3,m+3,n+3,red,2.4);L(m+3,n-3,m-3,n+3,red,2.4);
          }
          if(h<5&&route[h+1]!==up){
            const next=route.slice();
            [next[h],next[h+1]]=[next[h+1],next[h]];
            u.tap("bend"+(h+1),"角を反転"+" "+(h+1),u1,v,()=>[a,b,target,...next]);
          }
        });
        W(345,230,"max |ΣW| = "+peak+" J",peak>limit?red:match?mint:ink,15);
        const bands="W→ / W↑ = "+horizontal+" / "+vertical+" J · Σ = "+(horizontal+vertical)+" J";
        return [match&&peak<=limit,bands+" · max |ΣW| = "+peak+" J · ±"+limit+" J",
          !match?"星印は前の二つの記録です。合計がゼロでも、各方向の仕事が違う場合があります。横と縦の長さから必要な力をそれぞれ求めます。":
            "× 印の区間の終わりで上限を超えています。下の 1 マスは高さ 1 m、上の 2 マスは各 0.5 m です。角を折り替えると、どこで前の区間の仕事を先に打ち消せますか。"];
      }
      if(u.final){
        u.archive?.("水平なレールを上から見る。１目盛りは 1 m。10 N の一定の力を回し、曲がり角を押して同じマスの対角へ移そう。左下から右上まで仕事の累計を常に ±9 J 以内に保ち、最後はゼロにしよう。","一定の力の全仕事は始点から終点までの変位で決まる。角を反転させると２区間の仕事の順が入れ替わり、終点でゼロでも途中で範囲を外れることがある。");
        // Each bend exchanges adjacent orthogonal displacements. Work
        // is affine on a straight link, so extrema occur at the nodes.
        const theta=rad(a),fx=10*cos(theta),fy=10*sin(theta);
        const x=104,y=100,X=x+7*fx,Y=y-7*fy;
        C(x,y,70,"#142f42",steel,3);
        for(let j=0;j<24;j++){
          const z=pi*j/12,r=j%6?65:59;
          L(x+r*cos(z),y+r*sin(z),x+70*cos(z),y+70*sin(z),dim,1.7);
        }
        L(x-64,y,x+64,y,steel,1);L(x,y-64,x,y+64,steel,1);
        A(x,y,X,y,mint,2);A(X,y,X,Y,gold,2);A(x,y,X,Y,ink,3);C(x,y,4,gold);
        W(104,201,"10 N · "+a+"°",ink);
        if(u.prior[0]?.[2])W(104,13,"W₁* = "+n(30*cos(rad(u.prior[0][0])))+" J",dim,15);
        u.drag("linked","一定の力の向きを回す",X,Y,(p,q)=>{
          const t=round(Math.atan2(y-q,p-x)/rad(15))*15;
          return [t,t,...steps];
        });
        const xy=(x,y)=>[254+58*x,201-58*y];
        for(let j=0;j<=3;j++){
          L(...xy(0,j),...xy(3,j),steel,1.8);L(...xy(j,0),...xy(j,3),steel,1.8);
          for(let l=0;l<=3;l++)C(...xy(j,l),3,dim);
        }
        L(...xy(0,0),...xy(3,3),blue,1.7,true);
        C(...xy(3,3),11,bg,gold);C(...xy(0,0),8,bg,ink);
        let i=0,j=0,total=0,peak=0;
        steps.forEach((up,h)=>{
          const from=xy(i,j);
          if(up)j++;else i++;
          const to=xy(i,j),w=up?fy:fx;
          total+=w;peak=max(peak,abs(total));
          const c=abs(total)>9+1e-8?red:w>=0?mint:gold;
          L(...from,...to,c,4);
          A(...from,from[0]*.34+to[0]*.66,from[1]*.34+to[1]*.66,c,4.5);
          C(...to,6,bg,c,2.5);
          if(h<5&&steps[h+1]!==up){
            const next=steps.slice();
            [next[h],next[h+1]]=[next[h+1],next[h]];
            u.tap("bend"+(h+1),"角を反転"+" "+(h+1),...to,()=>[a,b,...next]);
          }
        });
        const zero=near(total,0);
        W(343,226,"ΣW = "+n(total)+" J",zero?mint:ink);
        W(104,225,"max |ΣW| = "+n(peak)+" J",peak>9?red:mint,15);
        return [zero&&peak<=9+1e-8,
          "W→ = "+n(fx)+" J · W↑ = "+n(fy)+" J · Σ = "+n(total)+" J · max |ΣW| = "+n(peak)+" J",
          !zero?"青い線は始点と終点を結んでいる。全仕事がゼロなら、力の向きと青い線にはどんな関係があるだろう。":
          "赤い辺の終わりで仕事の累計が範囲を外れる。角を一つ反転させて、続く２歩の仕事がどう変わるか見よう。"];
      }
      const p=30*cos(rad(a)),q=20*sin(rad(b));
      P([[130,163],[343,163],[343,19]],steel,3);
      for(let i=0;i<=6;i++)L(130+34*i,163,130+34*i,168,steel,2);
      for(let i=0;i<=4;i++)L(343,155-34*i,348,155-34*i,steel,2);
      A(130,155,334,155,dim,4);A(334,155,334,19,dim,4);
      W(226,182,"3 m");W(377,26,"2 m");
      [a,b].forEach((z,i)=>{
        const x=i?334:130,y=i?120:155,X=x+71*cos(rad(z)),Y=y-71*sin(rad(z)),c=i?gold:mint;
        C(x,y,71,"none",steel);
        for(let j=0;j<24;j++){
          const a=pi*j/12,r=j%6?67:62;
          L(x+r*cos(a),y+r*sin(a),x+71*cos(a),y+71*sin(a),dim,1.3);
        }
        R(x-12,y-10,24,20,steel,c,2);C(x,y,4,bg,dim);
        A(x,y,X,Y,c);L(X,Y,i?x:X,i?Y:y,c,1,true);
        u.legacy(i?"north":"east",i?"２番目の力":"最初の力",(r,s)=>{const t=round(Math.atan2(y-s,r-x)/rad(5))*5;return i?[a,t]:[t,b]});
        if(i){
          L(438,32,438,208,dim,3);
          for(let j=-10;j<=10;j++)L(438,120-8.8*j,j%5?443:451,120-8.8*j,dim,1.4);
          L(X,Y,438,120-8.8*q/2,c,1.6,true);
          u.drag("vertical","鉛直成分の目盛",438,120-8.8*q/2,(_,Y)=>near(snap((120-Y)/8.8,-10,10),q/2)?[a,b,...steps]:[a,Math.asin(snap((120-Y)/8.8,-10,10)/10)*180/pi,...(former?[]:[1])]);
        }else{
          L(26,53,234,53,dim,3);
          for(let j=-10;j<=10;j++)L(130+10.4*j,53,130+10.4*j,j%5?48:42,dim,1.4);
          L(X,Y,130+10.4*p/3,53,c,1.6,true);
          u.drag("horizontal","水平成分の目盛",130+10.4*p/3,53,X=>near(snap((X-130)/10.4,-10,10),p/3)?[a,b,...steps]:[Math.acos(snap((X-130)/10.4,-10,10)/10)*180/pi,b,...(former?[]:[1])]);
        }
      });
      // Same width per metre and height per newton. Opposite works
      // occupy opposite sides of the baseline, with no area at zero.
      L(43,23,235,23,dim,1.5);
      for(const [x,w,f,c]of [[52,90,p/3,mint],[161,60,q/2,gold]]){
        if(abs(f)>.01)R(x,min(23,23-1.6*f),w,abs(1.6*f),c,"none",0);
        W(x===52?46:414,225,n(f)+" N",c,15);
      }
      return [near(p,0)&&near(q,0),"W₁ = "+n(p)+" J · W₂ = "+n(q)+" J · Σ = "+n(p+q)+" J","最初は右向き成分、次は上向き成分を見る。破線は各経路への射影を示す。"];
    });

  // Two independently geared lifts share a motor at fixed fractions.
  // The first lift to dock does not release its share to the other.
  function freight(limit,share,deadline){
    const lanes=[100,150].map((m,i)=>{
      const power=limit*(i?share:100-share)/1000,work=m*g*4/1000;
      const time=work/power;
      return {power,time,h:min(4,4*deadline/time)};
    });
    const done=lanes.every(q=>q.time<=deadline+1e-8);
    // At the 3:2 work split both lifts finish at once, so conservation
    // of energy is also a tight lower bound on the discrete ratings.
    return {lanes,done,best:done&&(limit-1)*deadline/10<g-1e-8};
  }
  kit.studio.freight=freight;
  // In the independent lift test, the heavy car trips the light car's
  // relay at D metres. A pickup photographs both platforms when the light
  // one passes h metres. The switches take effect at the crossing itself.
  function freightPulse([D,h,test]){
    const start=D/2,time=start+h/2,deadline=start+2;
    const heights=test?[min(4,D+h),h]:[0,0];
    const energy=(150+100)*g*4/1000;
    const power=test?((time<2?150:0)+(time<deadline?100:0))*g*2/1000:null;
    const peak=test?(start<2?250:150)*g*2/1000:null;
    return {start,time,deadline,heights,energy,power,peak,
      met:!!test&&start>0&&start<2&&heights[0]<4&&4-heights[0]===heights[1]};
  }
  kit.studio.freightPulse=freightPulse;

  // The pickup swings across the outer lip of the light car. Its sensor
  // sees the shelf in depth, not the cargo on top of it.
  const pickup=h=>[37+sqrt(77**2-(52-26*h)**2),178-26*h];
  kit.studio.freightPickup=pickup;
  function freightSwitch(state,u){
    const [D,h,test]=state,{start,time,deadline,heights,energy,power,peak}=freightPulse(state);
    if(D===4&&h===4&&!test){
      const oldStart=x=>snap((x-125)/40,0,4)/2,oldTime=x=>snap((x-125)/20,0,16)/4;
      u.legacy("small","軽い荷の開始",x=>[oldStart(x),1,.25]);
      u.legacy("large","重い荷の開始",x=>[1,oldStart(x),.25]);
      u.legacy("probe","電力計の測定時刻",x=>[1,1,oldTime(x)]);
      u.legacy("sample","電力計の測定時刻",x=>abs(x-145)<10?[1,1,.25]:[1,1,oldTime(x),1]);
    }
    const Y=z=>178-26*z;
    for(const [i,z] of heights.entries()){
      const x=i?155:389,y=Y(z),c=i?mint:gold;
      W(x,16,(i?100:150)+" kg",c,17);
      for(const d of [-1,1])L(x+d*41,38,x+d*41,184,dim,3);
      R(x-48,31,96,10,steel,dim);
      C(x,37,8,bg,c);C(x,37,3,c);
      L(x+9,37,x+9,y-24,ink,2);
      for(let j=0;j<=4;j++){
        L(x-48,Y(j),x+42,Y(j),steel,1.3,true);
        if(!(j%2))W(x+56,Y(j),j+"",dim,14);
      }
      if(test){
        // Equal lengths of these two sight lines mark mid-overlap.
        const from=Y(i?0:4),s=x+32;
        L(s,from,s,y,c,4);
        for(const r of [from,y])L(s-5,r,s+5,r,c,2);
      }
      crate(x-20,y-25,40,25,c);
      R(x-(i?67:58),y,i?110:101,6,steel,c,2);
    }
    const gate=Y(D);
    L(331,Y(4),331,Y(0),steel,5);
    for(let j=0;j<=4;j++)L(324,Y(j),337,Y(j),gold,2);
    R(323,gate-8,17,16,bg,gold);
    W(388,216,"D = "+D+" m",gold,17);
    u.drag("relay","起動センサー D",331,gate,(x,y)=>{
      if(abs(x-331)>44||y<52||y>199)return state;
      const next=snap((178-y)/26,0,4);
      return next===D?state:[next,h,0,-1];
    },D+" m");
    const pt=pickup(h);
    path(36,t=>pickup(4*t),dim,1.5);
    for(let j=0;j<=8;j++){
      const [x,y]=pickup(j/2);
      L(x,y,x-8,y,j%2?dim:mint,1.8);
    }
    L(37,126,...pt,mint,5);C(37,126,10,steel,dim);C(...pt,8,bg,mint);
    W(145,216,"h = "+h+" m",mint,17);
    u.drag("shutter","測定アーム h",...pt,(x,y)=>{
      const r=hypot(x-37,y-126);
      if(x<=49||r<42||r>115)return state;
      const next=snap((52-77*(y-126)/r)/13,0,8)/2;
      return next===h?state:[D,next,0,-1];
    },h+" m");
    R(223,44,87,116,bg,dim,5);
    W(266,64,test?n(power)+" kW":"— kW",test?ink:dim,16);
    W(266,88,test?n(time)+" s":"— s",test?ink:dim,16);
    const X=t=>230+18*t;
    for(const y of [115,138])L(X(0),y,X(4),y,steel,9);
    if(test){
      L(X(0),115,X(2),115,gold,8);
      L(X(start),138,X(deadline),138,mint,8);
      L(X(time),102,X(time),150,ink,2.5);
    }
    L(331,181,331,200,dim,3);L(331,200,266,200,dim,3);
    R(325,177,13,11,steel,gold);
    C(266,200,23,steel,gold,2);
    u.tap("dispatch","重い方の留め具を外す",266,200,()=>[D,h,1,-1]);
    const read="D = "+D+" m · h = "+h+" m";
    if(!test)return [false,read];
    const left=4-heights[0],rise=heights[1],compare=left===rise?" = ":left>rise?" > ":" < ";
    const when=left===rise?"同時上昇の中間":left>rise?"測定が早すぎます":"測定が遅すぎます";
    const evidence=!D?"2 台が同時に始動":D===4?"同時に動く時間なし":
      "重い方は残り"+" "+left+" m"+compare+"軽い方の上昇距離"+" "+rise+" m · "+when;
    return [false,evidence+" · P("+n(time)+" s) = "+n(power)+" kW · Pmax = "+n(peak)+" kW · "+
      "全仕事"+" "+n(energy)+" kJ · "+"両方が到着"+" "+deadline+" s"];
  }

  lab("power-lab","荷役の時間割",
    "先ほどの期限までに 2 台を同時に出発させて 4 m 上げる。到着した台は停止し、余った出力は回さない。総出力と重い荷物への配分を調整し、間に合う最小出力を探す。1 目盛は 0.1 kW と 1%。",
    "どちらの台も mgh の仕事が必要。出力を等分すると軽い方が先に着く。仕事の比に合わせて出力を分けると、両方とも時間を有効に使える。",
    [4,4,0,-1],[["motor",387,189],["differential",158,189]],(state,u)=>{
      const [a,b,t,share,deadline]=state;
      if(!u.final&&share===-1)return freightSwitch(state,u);
      if(u.prior[0]?.[3]!==-1)u.archiveRecent?.();
      const former=!u.final&&!share&&t!==.25;
      if(former)u.archive?.("2 台の荷物用エレベーターがそれぞれ 2 秒間等速で動く。重い荷物を先に運び、軽い荷物が 4 秒ちょうどで終わるようにしよう。作業を 0.5 秒重ね、上の測定線を重なりの中央に動かして出力を測ろう。",null,"どちらも 2 秒かかる。終了時刻から逆算し、測定線が両方の色帯を通るようにしよう。");
      if(u.final&&!deadline)u.archive?.("今度は二つのリフトが同時に起動を要求し、重い荷物が優先される。4 秒以内に両方が完了する最小の上限を 0.1 kW 刻みで決めよう。もう一台を加えると超過する場合は待機する。","開始時刻をずらしても全仕事は同じで、必要な瞬間出力が下がる。平均出力と最大出力も異なる。");
      if(u.final&&deadline){
        const {lanes,done,best}=freight(a,share,deadline);
        for(const [i,{power,time,h}]of lanes.entries()){
          const x=72+i*121,c=i?gold:mint,y=145-21*h,Y=32+68*i;
          const arrived=time<=deadline+1e-8;
          W(x,18,(i?150:100)+" kg",c);
          for(let j=0;j<=4;j++)L(x-40,145-21*j,x+40,145-21*j,j===4?ink:steel,1.4,true);
          for(const d of [-1,1])L(x+41*d,31,x+41*d,145,dim,2.2);
          C(x,32,6,bg,dim);L(x+6,32,x+6,y-20,dim,2);
          crate(x-19,y-20,38,19,c);
          R(x-35,y,70,5,arrived?c:red);
          W(x,162,n(h)+" m",arrived?c:ink,15);
          W(362,Y,n(power,3)+" kW · "+n(time,3)+" s",c,15);
          const q=min(180,135*time/deadline);
          R(273,Y+12,180,13,bg,steel);
          R(273,Y+12,q,13,c);
          L(408,Y+5,408,Y+32,ink,2);
          if(time/deadline>4/3)A(449,Y+18,469,Y+18,red,2.5);
        }
        W(367,160,"t ≤ "+deadline+" s",ink);
        L(38,189,218,189,dim,2);L(262,189,462,189,dim,2);
        for(let j=0;j<=30;j++)L(38+6*j,189,38+6*j,j%5?185:178,dim,1.4);
        for(let j=0;j<=40;j++)L(262+5*j,189,262+5*j,j%5?185:178,dim,1.4);
        const X=38+6*(share-40),Y=262+5*(a-15);
        C(X,189,7,gold);C(Y,189,7,mint);
        W(128,220,"150 kg · "+share+" %",gold);
        W(362,220,a/10+" kW",mint);
        u.drag("differential","重量物側の出力配分レバー",X,189,x=>[a,0,0,40+snap((x-38)/6,0,30),deadline]);
        u.drag("motor","総出力の調整器",Y,189,x=>[15+snap((x-262)/5,0,40),0,0,share,deadline]);
        return [best,a/10+" kW · "+(100-share)+" / "+share+" % · "+n(lanes[0].time,3)+" / "+n(lanes[1].time,3)+" s · t ≤ "+deadline+" s",done?"2 台とも間に合った。仕事の合計を制限時間で割ると、出力はさらに下げられそう？":"合計出力は一定。先に到着して出力が余る方から、遅い方へ少し配分を移す。"];
      }
      if(u.final){
        const limit=a/10,big=.15*g*2,small=.1*g*2,heavy=limit>=big,light=limit>=small,both=limit>=big+small;
        const begin=heavy&&!both?2:0;
        for(let i=0;i<2;i++){
          const y=57+i*55,x=98+82*(i?begin:0),f=i?small:big;
          W(50,y,i?"100 kg":"150 kg",dim,14);

          R(98,y-19,328,38,bg,steel);
          for(let j=0;j<=4;j++)L(98+82*j,y-19,98+82*j,y+19,steel,1);

          if(b&&limit>=f){
            R(x,y-18,164,36,steel,i?mint:gold);
            crate(x+7,y-11,23,22,i?mint:gold);W(x+91,y,n(f)+" kW",ink);
          }else W(260,y,b?"×":"—",b?red:dim);
        }
        if(b){
          // Height encodes instantaneous power on the same scale for both
          // time blocks. The dashed line is the supply limit.
          for(let j=0;j<2;j++){
            const x=98+164*j;
            let y=165;
            if(heavy&&j===0){y-=5*big;R(x,y,163,5*big,gold)}
            if(light&&j===begin/2){y-=5*small;R(x,y,163,5*small,mint)}
          }
          W(49,151,"kW",dim,14);L(98,165,426,165,dim,1.3);
          L(98,165-5*limit,426,165-5*limit,ink,1.8,true);
        }
        for(let i=0;i<=4;i++)W(98+82*i,21,i+" s",dim,14);
        for(let j=0;j<=40;j++)L(57+10*j,171,57+10*j,j%5?176:182,dim,1);
        marks(57,457,189,8,i=>1.5+i*.5);
        u.drag("capacity","機械的出力の上限",57+10*(a-15),189,x=>[15+snap((x-57)/10,0,40),0,0]);
        u.btn("start","運転",b?null:()=>[a,1,0]);
        return [!!b&&light&&heavy&&limit-.1<big,
          limit+" kW"+(b?" · "+((heavy?1:0)+(light?1:0))+"/2 · "+(heavy&&light?(both?"2 s":"4 s"):"—"):""),
          b&&light&&heavy?"下の 1 列は 2 秒で、金と緑の重なりは同時給電です。最も高い棒と白い破線を比べ、上限をもう 1 目盛り下げられるか考えよう。":"必要な出力は重さと上昇速度の積だ。重い荷物の必要量を下回ると、優先されても動けない。"];
      }
      const p=[.1,.15].map(m=>m*g*2),peak=abs(a-b)<2?p[0]+p[1]:p[1];
      marks(125,445,186,4,i=>i+" s");
      for(let j=0;j<=16;j++){
        const X=125+20*j;
        L(X,26,X,j%4?31:179,steel,1);
      }
      [a,b].forEach((start,i)=>{
        const y=65+i*60,x=125+start*80;
        W(62,y,(i?150:100)+" kg",dim);
        L(125,y+20,445,y+20,dim,1);
        R(x,y-15,160,30,steel,i?gold:mint);
        for(const X of [x+17,x+140])C(X,y+17,4,bg,dim,1);W(x+90,y,n(p[i])+" kW");
        u.drag(i?"large":"small",i?"重い荷の開始":"軽い荷の開始",x,y,x=>{
          const q=snap((x-125)/40,0,4)/2,extra=share?[1]:[];
          return i?[a,q,t,...extra]:[q,b,t,...extra];
        });
      });
      const reading=(t>=a&&t<a+2?p[0]:0)+(t>=b&&t<b+2?p[1]:0);
      const probe=125+80*t;
      L(probe,25,probe,185,mint,2,true);L(125,23,445,23,dim);
      W(60,23,t+" s",mint);
      u.legacy("probe","電力計の測定時刻",x=>[a,b,snap((x-125)/20,0,16)/4]);
      u.drag("sample","電力計の測定時刻",probe,23,x=>abs(x-probe)<10?state:[a,b,snap((x-125)/20,0,16)/4,...(former?[]:[1])]);
      W(286,227,"t = "+(max(a,b)+2)+" s",ink);
      return [peak<=3&&t===b+1,"Pmax = "+n(peak)+" kW · W = "+n(2*(p[0]+p[1]))+" kJ · P("+t+" s) = "+n(reading)+" kW","時間帯が重なる間は２台が同時に出力を必要とする。"];
    });

  lab("friction-thermal","熱で色が変わる走路",
    "粗いシートを移して全区間で発熱させ、各区間を 9.8 J 以下にします。発熱が最大の区間を中央以外に置き、その区間の左端からの累積発熱量が前回の警報値の ±0.1 J になる場所にセンサーを移します。",
    "4 本の滑り脚には垂直抗力が均等に分かれます。その区間の動摩擦力が小さいほど、同じ熱量を生じるまでに長い距離を滑る必要があります。",
    [0,0,0,1],[["strip1",100,165],["strip1",380,165],["locate",415,126]],([a,b,c,t,scan],u)=>{
      const s=[a,b,c];
      const q=s.map(v=>v*.5*g),sum=q.reduce((a,b)=>a+b,0);
      const map="A / B / C = "+q.map(v=>n(v)).join(" / ")+" J · ";
      const live=!u.final&&(scan||!a&&!b&&!c&&t===1);
      L(22,87,458,87,dim,3);
      for(let j=0;j<3;j++){
        const x=100+140*j;
        R(x-48,146,96,38,"#1b3449",steel);
        for(let h=0;h<s[j];h++)R(x-43,171-10*h,29,7,[dim,blue,gold,red][s[j]]);
        if(!live)for(let h=0;h<s[j];h++)path(12,v=>[x+14*(h-1)+2*sin(9*v+u.t*tau),78-19*v],[dim,blue,gold,red][s[j]],1.5);
      }
      q.forEach((h,i)=>{
        const x=100+140*i;
        R(x-64,93,128,24,steel,[dim,blue,gold,red][s[i]]);
        for(let j=0;j<s[i]*5;j++)L(x-58+j*8,114,x-54+j*8,96,dim,1);
        W(x,38,n(h)+" J",h>9.8?red:mint);W(x,207,"μ = "+s[i]/4);
        if(u.final&&s[i])u.drag("strip"+i,["A","B","C"][i]+" · 1 枚移す",x,165,q=>{
          const j=snap((q-100)/140,0,2),next=s.slice();
          if(i!==j&&next[j]<3){next[j]++;next[i]--}
          return [...next,t];
        });
        if(live){
          const y=180-13*s[i];
          L(x+14,141,x+14,180,dim,4);R(x+4,y-5,20,10,ink,dim,2);
          u.drag("rack"+i,["A","B","C"][i]+" シートホルダー",x+14,y,(_,q)=>{
            const count=snap((180-q)/13,0,3);
            return [...s.map((v,j)=>j===i?count:v),scan?t:0,1];
          });
          if(!scan)u.legacy("s"+i,["A","B","C"][i],()=>[...s.map((v,j)=>j===i?(v+1)%4:v),t],"tap");
        }else if(!u.final)u.tap("s"+i,["A","B","C"][i],x,165,()=>[...s.map((v,j)=>j===i?(v+1)%4:v),t]);
      });
      // Sliding skids, not rolling wheels. Each added strip replaces
      // one frictionless lane under one quarter of the normal force.
      const t0=live?(scan?t:0):300*u.t,blockX=30+1.4*t0;
      R(blockX-19,56,38,27,steel,mint,3);
      for(let i=0;i<4;i++)R(blockX-18+9*i,83,7,4,mint);
      if(live){
        const zone=min(2,Math.floor(t0/100)),d=t0/100-zone;
        L(30+140*zone,126,blockX,126,gold,3);L(blockX,83,blockX,129,gold,1.8,true);
        for(let j=0;j<=30;j++)L(30+j*14,88,30+j*14,j%5?93:98,j%5?dim:ink,1.4);
        u.drag("scan","木片を滑らせて測定",blockX,69,x=>[...s,snap((x-30)/1.4,0,300),1]);
        u.detents("scan",(x,y)=>{
          const mark=30+14*snap((x-30)/14,0,30);
          return [abs(x-mark)<=2?mark:x,y];
        });
        if(!scan)u.legacy("locate","発熱箇所を特定",r=>[...s,snap((r-100)/140,0,2)]);
        return [false,map+"Q = "+n(sum)+" J · "+["A","B","C"][zone]+" "+n(d)+" m · Qₓ = "+n(q[zone]*d,3)+" J",
          "木片の速さが変わらなくても摩擦に逆らう外力は仕事を続ける。"];
      }
      if(u.final){
        const zone=min(2,Math.floor(t/100)),dx=t/100-zone,x=30+1.4*t,local=q[zone]*dx;
        L(30,127,450,127,dim);L(30+140*zone,127,x,127,red,3);
        A(x,127,x,104,ink,2);
        u.drag("locate","区間ごとの発熱センサー",x,127,r=>[...s,snap((r-30)/1.4,0,300)]);
        const card=u.prior[0],alarm=card[4]?card[1]*.5*g*(card[3]/100-1):7.35;
        return [near(sum,19.6)&&min(...q)>0&&max(...q)<=9.8&&zone!==1&&q[zone]===max(...q)&&near(local,alarm,.1),
          map+"警報値"+" "+n(alarm,3)+" J · "+["A","B","C"][zone]+" "+n(dx)+" m · Qₓ = "+n(local,3)+" J",
          min(...q)===0||max(...q)>9.8?"過熱している区間か、全く発熱していない区間があります。1 枚ずつ移しても総熱量は変わりません。":
          zone===1||q[zone]<max(...q)?"センサーは最も発熱する外側の区間に置きます。":
          "探針の値は各区間の左端から測ります。0.5 m での発熱を比べ、どちらへ動かすか考えます。"];
      }
      const x=100+140*t;
      L(100,127,380,127,dim,1);
      A(x,127,x,104,ink,2);
      u.drag("locate","発熱箇所を特定",x,127,r=>[...s,snap((r-100)/140,0,2)]);
      return [near(sum,19.6)&&min(...q)>0&&max(...q)<=9.8&&t!==1&&q[t]===max(...q),"Q = "+n(sum)+" J · Qmax = "+n(max(...q))+" J · "+["A","B","C"][t]+" = "+n(q[t])+" J","木片の速さが変わらなくても摩擦に逆らう外力は仕事を続ける。"];
    });

  lab("energy-forms","救助灯の電力分配",
    "効率 80% のモーターで 20 N の救助バッグを 2 m 以上持ち上げよう。電球と点灯時間を選び、2 W の光をできるだけ長く保とう。電池は 100 J、排熱は 40 J まで。",
    "2 m 持ち上げる仕事は 40 J。モーターには 50 J の電気エネルギーが必要だ。残りの 50 J を効率 40% の電球に使うと光は 20 J で、ちょうど 10 秒間照らせる。排熱は合計 40 J だ。",
    [20,0],[["hook",112,139],["lamp",339,84]],([m,j,bulb],u)=>{
      const former=!u.final&&j===1&&bulb==null;
      if(former)u.archive?.("効率のよい電球を使い、力学的エネルギーを光のエネルギーの 6 倍にしよう。各入力はいくら？",null,"出力の比と入力の比は違う。それぞれの効率を掛けよう。");
      if(bulb==null&&u.final)bulb=1;
      if(u.final){
        const {drive,feed,need,heat,powered,cool,ready,lit,complete}=rescue(m,j,bulb);
        const y=203-32*m,x=235+j*10.4;
        L(47,36,47,214,steel,8);L(47,36,122,36,steel,8);
        disc(112,36,18);L(112,51,112,y,dim,2);
        R(91,y-2,42,22,ready?steel:bg,ready?mint:red);
        L(59,139,163,139,gold,1,true);
        W(163,36,"20 N",mint);W(62,221,m+" m");
        for(let i=0;i<=4;i++)L(52,203-32*i,67,203-32*i,dim);
        u.drag("hook","フックの停止点",112,y,(_,Y)=>[snap((203-Y)/3.2,0,40)/10,j,bulb],m+" m");
        C(235,43,20,lit?gold:steel,ready?dim:red);
        R(226,60,18,11,steel,dim,2);
        S(224,43,246,43,3,5,bg);
        if(lit)for(let i=-3;i<=3;i++){
          const a=.5*i;
          L(235+24*sin(a),43-24*cos(a),235+33*sin(a),43-33*cos(a),gold,1.7);
        }
        u.tap("bulb","ランプを交換",203,59,()=>[m,j,1-bulb]);
        W(359,42,(bulb?40:20)+"% · 2 W · "+j+" s",gold);
        L(235,84,443,84,dim,4);L(235,84,x,84,gold,5);
        for(let i=0;i<=10;i++)L(235+20.8*i,79,235+20.8*i,89,ink);
        u.drag("lamp","照明タイマー",x,84,X=>[m,snap((X-235)/5.2,0,40)/2,bulb]);
        // Both bars reserve the final fifth for excess demand.
        const gauge=(y,symbol,limit,a,b,ok)=>{
          const h=164/limit,x=235+h*a;
          W(339,y-19,symbol+" = "+n(a+b)+" / "+limit+" J",ok?mint:red);
          R(235,y,205,13,bg,dim,2);
          if(a>0)R(235,y,h*a,13,blue,"none",1);
          if(b>0)R(x,y,min(440-x,h*b),13,gold,"none",1);
          if(!ok)R(399,y,min(41,h*(a+b-limit)),13,red,"none",1);
          L(399,y-4,399,y+17,ink,2);
        };
        gauge(140,"E",100,drive,feed,powered);
        gauge(197,"Q",40,drive-20*m,feed-2*j,cool);
        const status=!powered&&!cool?"電力不足・過熱":!powered?"電池残量不足":!cool?"過熱保護":complete?"✓":
          m<2?"高さ不足":"最長未達";
        const hint=!ready&&!bulb?"赤は上限を超えた印。光の出力を保ちながら、電池の消費と排熱を抑えられる電球を試そう。":
          !ready?"すでに効率の高い電球を使っている。点灯時間を短くして赤い部分をなくし、消費した電気エネルギーと排熱を比べよう。":
          m<2?"まずバッグを破線の高さまで上げよう。さらに上げると、どれだけ余分な電気エネルギーが必要だろう。":
          !bulb?"高さと時間を変えずに電球を交換しよう。電池の残量と、排熱の上限まであとどれだけ余裕があるかを比べてみよう。":
          m===2?"高さはちょうどいい。1 秒長く照らすと、電池の消費と排熱はそれぞれどれだけ増える？ どちらが先に上限に達するだろう。":
          "白線はそれぞれの上限だ。余分な持ち上げを減らし、電球に使えるエネルギーを増やして点灯時間を延ばそう。";
        return [complete,m+" m · "+(bulb?40:20)+"% · "+j+" s · E "+n(need)+" J · Q "+n(heat)+" J · "+status,hint];
      }
      const p=.8*m,q=(100-m)*(.2+.2*j),h=100-p-q,y=46+m*1.48;
      R(25,97,90,46,steel,dim);
      for(const x of [45,90])R(x-7,91,14,8,x<60?dim:red);
      for(let i=0;i<6;i++)R(31+i*13,134,10,5,mint);W(70,120,"100 J");
      for(let i=0;i<=20;i++)L(144,46+7.4*i,i%5?149:153,46+7.4*i,dim,1);
      L(115,120,154,120,dim,6);L(154,46,154,194,dim,6);
      L(154,46,277,46,blue,1+m/10);L(154,194,277,194,gold,1+(100-m)/10);
      disc(277,46,23);C(277,194,23,q?j?gold:steel:bg,q?gold:dim);R(266,215,22,9,steel,dim,1);
      S(258,194,296,194,4,6,q?j?bg:gold:dim);W(367,46,"80%",blue);W(367,194,(20+20*j)+"%",gold);
      W(226,87,m+" J");W(226,153,100-m+" J");
      // With equal light and equal input the heat saved must appear
      // as additional motor work. The markers are a physical before-image.
      const saved=bulb!=null,light0=(100-(bulb??m))*.2,heat0=100-.8*(bulb??m)-light0;
      for(const [Y,label,value,ref,limit,c]of [[94,"L",q,light0,40,gold],[148,"Q",h,heat0,80,mint]]){
        W(381,Y-20,label+" = "+n(value)+" J",c,15);
        R(304,Y,154,12,steel,dim,2);
        if(value>0)R(304,Y,154*value/limit,12,c,"none",0);
        if(saved){
          const X=304+154*ref/limit;
          L(X,Y-5,X,Y+17,ink,3);
        }
      }
      W(70,171,"M = "+n(p)+" J",mint,15);
      u.drag("split","分配弁",154,y,(_,r)=>[snap((r-46)/7.4,0,20)*5,j,...(saved?[bulb]:[])]);
      u.legacy("bulb","ランプを交換",()=>[m,1-j],"tap");
      u.tap("exchange","電球を交換し光エネルギーを記録",277,194,()=>j?[m,0]:[m,1,m]);
      return [p>=40&&q>=20&&h<=40,"M = "+n(p)+" J · L = "+(saved?n(light0)+" → ":"")+n(q)+" J · Q = "+(saved?n(heat0)+" → ":"")+n(h)+" J","配分の変更だけでは変換損失を補いきれない。まずランプの効率を確認しよう。"];
    });

  function crankLaps(pts){
    let phase=0;
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[X,Y]=pts[i],a=x-338,b=y-79,c=X-338,d=Y-79;
      const q=Math.atan2(a*d-b*c,a*c+b*d);
      if(min(hypot(a,b),hypot(c,d))<21||abs(q)>1.9)break;
      phase+=q;
    }
    const turns=Math.sign(phase)*Math.floor((abs(phase)+.33)/tau);
    return turns;
  }
  lab("simple-machine-efficiency","井戸の巻き上げ",
    "空のバケツは 20 N、水は最大 100 N 入ります。140 N の水を 2 回に分けて 3 m 上げます。1 回転 100 J、合計 6 回転です。注油や水量、整数回転の配分を選びます。上端に届くと停止し、余分な仕事は次に回せません。",
    "有効な仕事で水とバケツを持ち上げます。2 回ともバケツを持ち上げる必要があり、途中で上端に着いても、残りの入力は次に回せません。",
    [0,0],[["lube"],["divide",200,222],["allocate",374,166]],([j,k,angle=0,water],u)=>{
      if(u.final&&water!=null){
        const eta=j?.9:.6,F=[20+water,160-water],count=[k,6-k],height=F.map((w,i)=>min(3,100*eta*count[i]/w));
        const at=v=>50+2.5*(v-40),grip=at(water),delivered=F[0]*height[0]+F[1]*height[1];
        R(29,87,196,119,"#183048",dim);
        L(19,91,231,91,gold,2,true);
        for(let i=0;i<=3;i++)L(29,187-32*i,46,187-32*i,dim);
        for(const [i,X]of [80,172].entries()){
          const y=187-32*height[i],color=i?blue:mint;
          L(X,39,X,y,dim,3);disc(X,35,16,color);
          P([[X-18,y],[X,y-11],[X+18,y]],ink,2);
          R(X-23,y,46,18,bg,color);R(X-20,y+15-(F[i]-20)*.13,40,(F[i]-20)*.13,color);
          W(X,65,(F[i]-20)+" N",color,15);
          W(X+26,29,count[i],color);
        }
        L(97,35,154,35,steel,5);P([[188,35],[228,35],[228,79],[290,79]],steel,3);
        disc(338,79,47);L(338,79,385,79,gold,3);
        W(338,142,"η = "+n(100*eta)+"%",ink);
        marks(230,446,166,6,i=>i);
        L(50,222,200,222,steel,9);L(50,222,grip,222,mint,7);L(grip,222,200,222,blue,7);
        for(let i=0;i<=12;i++)L(50+12.5*i,216,50+12.5*i,i%2?219:225,dim,1.4);
        R(grip-6,211,12,20,steel,gold);
        const origin=260;
        L(origin,221,440,221,steel,9);
        L(origin,221,origin+delivered*.3,221,mint,7);L(origin+delivered*.3,221,440,221,gold,7);
        u.tap("lube","注油",338,79,()=>[1-j,k,0,water]);
        u.drag("divide","給水の配分リング",grip,222,x=>[j,k,0,40+5*snap((x-50)/12.5,0,12)],water+" / "+(140-water)+" N");
        u.drag("allocate","1 回目の回転数",230+36*k,166,x=>[j,snap((x-230)/36,0,6),0,water],k+" / "+(6-k));
        u.trace("spin","手回しで回転数を配分",385,79,points=>[j,trim(k+crankLaps(points),0,6),0,water]);
        u.legacy("turns","回転数の設定",x=>[j,snap((x-220)/40,0,5)]);
        u.legacy("oil","注油",()=>[1-j,0],"tap");
        u.legacyTrace("charge","ハンドルで回転数を設定",385,79,pts=>[j,trim(k+crankLaps(pts),0,5)]);
        return [height.every(h=>h===3),"A / B = "+count.join(" / ")+" · h = "+height.map(v=>n(v,3)).join(" / ")+" m · W = "+n(delivered)+" / 600 J","空のバケツの重さを毎回加えます。下のリングで水を配分し、ハンドルか目盛りで回転数を配分します。どちらの回も上端まで上げ、停止後の仕事を無駄にしないようにします。"];
      }
      if(u.final)u.archive?.("ハンドルから巻き上げ機に給電し、1 回転の入力は 100 J。井戸の深さは 3 m、バケツの重さは 120 N。注油するか決め、下の目盛りかハンドルで回転数を設定してちょうど井戸の口まで上げよう。入力は 500 J までです。","入力の仕事に効率を掛けたものが桶を上げる仕事だ。摩擦が減ると同じ１回転で位置エネルギーがより多く増える。");
      const e=.6+.3*j,h=100*k*e/120,y=202-34*h;
      R(58,98,141,124,"#183048",dim);
      for(let j=0;j<=6;j++)L(58,202-17*j,j%2?65:75,202-17*j,dim,1.5);
      for(const X of [53,194]){
        R(X,83,10,141,steel,dim,1);
        for(let i=0;i<=4;i++)L(X,89+29*i,X+9,84+29*i,bg,1);
      }
      R(49,92,159,10,steel,dim,1);
      L(33,100,241,100,gold,3,true);L(131,39,131,y,ink);P([[103,y],[131,y-10],[159,y]],ink,2);
      R(103,y,56,22,bg,blue);L(107,y+6,155,y+6,blue);
      for(const d of [-1,1])L(131+19*d,y+3,131+17*d,y+20,dim,2);
      disc(163,39,32);
      // The generator powers a separate motor, so drum turns are not
      // constrained to match input turns when drivetrain losses change.
      L(195,39,216,39,dim,5);R(212,24,36,30,steel,dim);W(230,39,"M",mint,16);
      P([[248,39],[255,39],[255,17],[338,17],[338,39]],gold,1.9);
      W(73,48,"120 N",gold);
      if(!u.final){
        C(338,111,78,"#193550",dim);
        for(let j=0;j<24;j++){
          const a=tau*j/24;
          L(338+70*cos(a),111+70*sin(a),338+78*cos(a),111+78*sin(a),dim,1.5);
          if(!(j%6))L(338,111,338+56*cos(a),111+56*sin(a),steel,3);
        }
        C(338,111,10,ink);
        path(30,q=>[338+67*cos(q*angle),111+67*sin(q*angle)],mint,3);
        L(338,111,338+67*cos(angle),111+67*sin(angle),gold,4);
        W(338,210,n(angle/tau,2)+" · 60%");
        u.trace("wind","時計回りに回す",405,111,points=>{
          let sum=0;
          for(let i=1;i<points.length;i++){
            const [x,y]=points[i-1],[X,Y]=points[i];
            const a=x-338,b=y-111,c=X-338,d=Y-111;
            const turn=Math.atan2(a*d-b*c,a*c+b*d);
            if(min(hypot(a,b),hypot(c,d))<29||abs(turn)>1.9)break;
            sum=trim(sum+turn,0,tau);
          }
          if(sum>tau-.28)sum=tau;
          return [0,sum/tau,sum];
        });
        return [false,"W = "+n(100*k)+" J · h = "+n(h)+" m","円周に沿って時計回りに出発点まで戻ろう。"];
      }
      disc(338,79,47);W(338,147,"η = "+n(100*e)+"%");
      const ref=202-34*100*k*.6/120;
      if(j&&k)L(77,ref,191,ref,dim,2,true);
      const used=100*k*e;
      R(75,231,125,5,steel);
      if(k){R(75,231,used/4,5,mint);R(75+used/4,231,(100*k-used)/4,5,gold)}
      L(338,79,385,79,gold,3);
      u.trace("charge","ハンドルで回転数を設定",385,79,pts=>{
        return [j,trim(k+crankLaps(pts),0,5)];
      });
      marks(220,420,183,5,i=>i);
      u.drag("turns","回転数の設定",220+40*k,183,x=>[j,snap((x-220)/40,0,5)]);
      u.tap("oil","注油",338,79,()=>[1-j,0]);
      return [near(h,3),"W = "+100*k+" J · mgh = "+n(used)+" J · h = "+n(h)+" m",j?"破線は同じ回転数で注油しない場合の位置です。下の緑は有効な仕事、金色は損失です。どちらが短くなりましたか。":"金の線が井戸の口。１回転の有効な仕事を求め、先に注油するか考えよう。"];
    });

  lab("hydroelectric-power","朝と夕方の水力発電",
    "夕方は下流の水位が上がり、有効落差が 8 m になります。朝は 10 m のままです。効率は 80%、運転時間は計 200 秒。各時間帯の長さと水門を調整して朝は 78 kW 以上、夕方は 130 kW 以上を供給し、300 m³ のうち 25 m³ 以上を残してください。",
    "同じ流量なら、落差が小さいほど出力が下がります。夕方の出力を維持するには、水門をもっと開く必要があります。流量の大きい時間帯を短くすれば、その時間帯の出力を下げずに節水できます。",
    [2,.5,100],[["am",268,100],["pm",403,185],["shift",372,33]],([a,b,t,timed],u)=>{
      const former=!u.final&&timed;
      if(former)u.archive?.("朝夕の運転は合計 200 秒で、水は各 150 m³ 使います。有効落差はどちらも 10 m で一定、効率は 80% です。運転時間の配分と 2 つの水門を調整し、朝の出力を夕方の 3 倍にしてください。",null,"流量は毎秒使う水量です。落差が同じとき、出力を 3 倍にするには何倍の流量が必要ですか？ 使う水量が等しいなら、朝夕それぞれ何秒運転すればよいですか？");
      // A volume stop, not a clock. The gates drain their assigned
      // volumes consecutively. Equal heads make energy proportional to
      // volume, irrespective of the individual opening times.
      if(!u.final&&!timed){
        const seconds=[t/a,(300-t)/b],total=seconds[0]+seconds[1],Y=204-.5*t;
        R(19,50,85,158,"#19344d",dim,6);
        R(23,54,77,Y-54,blue);R(23,Y,77,204-Y,mint);
        for(let i=0;i<=30;i++)L(23,54+i*5,i%5?30:38,54+i*5,bg,1.5);
        L(18,Y,112,Y,ink,3);
        W(62,24,t+" m³",mint,15);
        W(62,224,(300-t)+" m³",blue,15);
        u.drag("allot","分水器",85,Y,(_,y)=>[a,b,10*snap((204-y)/5,5,25)]);
        W(288,17,"Σt = "+n(total)+" s",near(total,200)?mint:ink);
        const cut=132+320*seconds[0]/total;
        R(132,33,320,11,blue);
        R(132,33,cut-132,11,mint);L(cut,28,cut,48,ink,2);
        for(const [i,q]of [a,b].entries()){
          const y=100+85*i,c=i?blue:mint,w=78.4*q,tank=i?300-t:t;
          W(163,y-33,(i?"PM ":"AM ")+n(seconds[i])+" s",c,14);
          W(276,y-33,n(w)+" kW",ink,15);
          W(397,y-33,n(78.4*tank/1000,3)+" MJ",c,15);
          L(103,y,146,y,steel,12);L(103,y,146,y,c,1.5+2*q);
          C(146,y,20,steel,c);C(146,y,15,bg,dim,1);
          for(let j=0;j<6;j++){
            const r=j*pi/3+q*u.t*2;
            L(146+4*cos(r),y+4*sin(r),146+13*cos(r+.3),y+13*sin(r+.3),c,3);
          }
          C(146,y,3,ink);
          R(190,y-6,250,12,bg,steel,3);L(190,y,190+100*(q-.5),y,c,5);
          for(let j=0;j<=10;j++)L(190+25*j,y+7,190+25*j,j%2?y+11:y+15,dim,1.5);
          W(314,y+27,q+" m³/s",c,15);
          u.drag(i?"dusk":"dawn",i?"夕方の水門":"朝の水門",190+100*(q-.5),y,x=>{
            const rate=.5+snap((x-190)/25,0,10)/4;
            return i?[a,rate,t]:[rate,b,t];
          });
          u.legacy(i?"pm":"am",i?"夕方の水門":"朝の水門",x=>{
            const rate=snap((x-178)/22.5,0,12)/4;
            return i?[a,rate,t,1]:[rate,b,t,1];
          });
        }
        u.legacy("shift","朝夕の切替時刻",x=>[a,b,10*snap((x-132)/16,5,15),1]);
        return [false,n(78.4*t/1000,3)+" / "+n(78.4*(300-t)/1000,3)+" MJ · "+n(78.4*a)+" / "+n(78.4*b)+" kW · Σt = "+n(total)+" s","水量計の境目に注目。同じ落差では発電量は水量に、電力は流量に比例する。水量と流量から各シフトの秒数をどう求める？"];
      }
      // Q in m³/s, net head H in metres. P = ηρgQH / 1000 in kW.
      // Each shift has its own constant head. This is a dispatch plan:
      // overcommitment is displayed as a shortage, never negative storage.
      const h=u.final?8:10,A=.8*g*10*a,B=.8*g*h*b,V=t*a,U=(200-t)*b;
      const left=300-V-U,limit=u.final?25:0;
      const ledger=(left<0?"不足 ":"残り ")+abs(left)+" m³";
      const cut=132+1.6*t;
      W(168,14,"AM "+t+" s",mint,15);W(410,14,"PM "+(200-t)+" s",blue,15);
      R(132,26,320,14,blue,steel,5);R(132,26,cut-132,14,mint,bg,4);
      for(let i=1;i<20;i++)L(132+16*i,27,132+16*i,i%5?32:39,bg,1.3);
      // Stack withdrawals from the bottom; the unallocated top band is
      // real reserve. The gold rule represents the minimum reserve.
      const H=q=>.5*min(300,q),Y=q=>204-H(q);
      R(19,50,85,158,"#19344d",dim,6);
      R(23,54,77,150,"#53452d");
      if(V)R(23,Y(V),77,H(V),mint);
      if(U&&V<300)R(23,Y(V+U),77,H(V+U)-H(V),blue);
      for(let i=0;i<=12;i++)L(23,54+i*12.5,i%2?32:42,54+i*12.5,bg,1.7);
      if(u.final)L(13,Y(275),110,Y(275),gold,2.8,true);
      if(left<0)for(let i=0;i<6;i++)L(25+12*i,62,29+12*i,54,red,3);
      W(62,23,ledger,left<limit?red:gold,15);
      W(62,224,"300 m³",ink,15);
      [a,b].forEach((q,i)=>{
        const y=100+85*i,c=i?blue:mint,p=i?B:A;
        const short=u.final&&p<(i?130:78);
        W(153,y-34,(i?h:10)+" m",dim,14);
        W(232,y-34,q+" m³/s",ink,15);
        W(330,y-34,(i?U:V)+" m³",c,15);
        W(423,y-34,n(p)+" kW",short?gold:c,15);
        L(103,y,141,y,steel,12);
        if(q)L(103,y,141,y,c,1.5+2*q);
        C(141,y,21,steel,c);C(141,y,16,bg,dim,1);
        for(let j=0;j<6;j++){
          const r=j*pi/3+q*u.t*2;
          L(141+4*cos(r),y+4*sin(r),141+14*cos(r+.3),y+14*sin(r+.3),c,3);
        }
        C(141,y,3.5,ink);
        R(178,y-6,270,12,bg,steel,3);
        if(q)L(178,y,178+90*q,y,c,7);
        for(let j=0;j<=12;j++){
          const x=178+22.5*j;
          L(x,y+7,x,j%4?y+12:y+16,dim,1.4);
          if(!(j%4))W(x,y+27,j/4,ink,14);
        }
        u.drag(i?"pm":"am",i?"夕方の水門":"朝の水門",178+90*q,y,x=>{
          const rate=snap((x-178)/22.5,0,12)/4;
          return i?[a,rate,t,...(timed?[1]:[])]:[rate,b,t,...(timed?[1]:[])];
        });
      });
      u.drag("shift","朝夕の切替時刻",cut,33,x=>[a,b,10*snap((x-132)/16,5,15),...(timed?[1]:[])]);
      const before=u.final&&u.prior[0]?.length===3;
      const reading=(before?"P₀ = "+n(78.4*u.prior[0][1])+" kW · ":"")+"AM / PM · "+t+" / "+(200-t)+" s · "+a+" / "+b+" m³/s · "+
        n(A)+" / "+n(B)+" kW · "+V+" / "+U+" m³ · "+ledger;
      const hint=A<78||B<130?"まず朝夕の出力を比べます。毎秒同じ量の水を通しても、夕方は落差が小さくなります。出力 P = 7.84 × 有効落差 × 流量 を使って、各水門で必要な最低流量を見積もってください。":
        left<25?"朝夕とも出力は十分です。水門を動かさずに運転を延長すると、流量と延長した秒数の積だけ水を余分に使います。どちらからどちらへ 10 秒移すと、より多く水を残せますか？":
        "両方の水門の開き方はそのままにして、上の切替時刻を変え、出力と残りの水量を比べてください。";
      if(before){
        // Retain the original flow setting alongside its measured power.
        const x=178+90*u.prior[0][1];
        C(x,185,10,"none",ink,1.8);
      }
      return [A>=78&&B>=130&&left>=25,reading,hint];
    });

  lab("wind-turbine","岬の風車の風向試験",
    "各風は 1 時間ずつ吹き、毎時の基本負荷は 2.8 kW です。さらに淡水化に使う 0.6 kWh を 2 時間に配分できます。風車の向きを一つ選んで両方の風を試し、配分レバーを動かして、どちらも電力不足にならないようにします。半径は 3 m、変換効率は 40% です。",
    "1 時間では、出力が 0.1 kW 違うと発電量は 0.1 kWh 変わります。出力は正面からの風速の 3 乗に比例します。弱い風を先に考え、余裕の大きい時間帯に淡水化を多く割り振ります。",
    [45,2],[["yaw",81,80],["fan0"],["fan1"],["yaw",75,93],["fan1"],["fan0"],["dispatch",114,220]],([a,r,log=0,prior,split=3],u)=>{
      const compass=()=>{
        for(let j=0;j<36;j++){
          const a=rad(j*10);
          L(150+76*cos(a),120+76*sin(a),150+82*cos(a),120+82*sin(a),j%9?dim:gold,j%9?1.2:2.5);
        }
        C(150,120,6,bg,dim);
      };
      if(u.final){
        const c=cos(rad(a)),d=sin(rad(a)),x=150-80*c,y=120-80*d;
        const fresh=prior!=null,remember=fresh&&prior<=80;
        const demand=i=>fresh?(28+(i?6-split:split))/10:2.8;
        if(!fresh)u.archive?.("半径 3 m、風速 8 m/s、変換効率 40%。風向 10° と 50° で一度ずつ測り、風車の向きを変えずにどちらでも 2.8 kW 以上にしよう。","出力は正面からの風速の 3 乗に比例する。二つの風向の中間に風車を向けると、低い方の出力を高められる。","垂線の足が風速成分です。赤い点は後ろからの風で正面成分ゼロ。出力の棒が 2.8 kW の金線に届くように向きを変え、両方の風を測り直そう。");
        const winds=fresh?[7.8,9]:[8,8],z=[10,50];
        const speed=(i,t)=>winds[i]*max(0,cos(rad(t-z[i]))),power=(i,t=a)=>.24*pi*r*r*speed(i,t)**3/1000;
        C(150,120,84,steel,dim);
        if(remember)L(150,120,150-80*cos(rad(prior)),120-80*sin(rad(prior)),dim,2,true);
        L(150,120,x,y,gold,4);L(150-70*d,120+70*c,150+70*d,120-70*c,mint,6);
        compass();W(fresh?218:150,fresh?22:225,a+"°",gold);
        const angle=(x,y)=>5*snap(Math.atan2(120-y,150-x)/rad(5),-16,16);
        const oldTurn=(x,y)=>[angle(x,y),r,0];
        if(fresh){
          u.drag("yaw","風車の機首",x,y,(x,y)=>{
            const b=angle(x,y);
            return b===a?[a,r,log,prior,split]:[b,r,0,log===3?a:prior,split];
          },a+"°");
          u.legacy("nose","風車の機首",oldTurn);
        }else u.drag("nose","風車の機首",x,y,oldTurn);
        z.forEach((w,i)=>{
          const X=cos(rad(w)),Y=sin(rad(w)),h=52+98*i,col=i?mint:blue;
          const from=92+4*winds[i];
          A(150-from*X,120-from*Y,150-92*X,120-92*Y,col,3);
          const seen=log&1<<i,dot=c*X+d*Y,rate=power(i);
          W(379,h-22,w+"° · "+winds[i]+" m/s",col);
          W(379,h+1,"v⊥ = "+(seen?n(speed(i,a))+" m/s":"—"),ink,15);
          W(379,h+23,(seen?n(rate):"—")+(fresh?" / "+demand(i)+" kWh":seen?" kW":""),col,16);
          L(278,h+42,453,h+42,steel,8);
          if(seen&&rate)L(278,h+42,278+35*rate,h+42,col,7);
          if(fresh){
            L(376,h+48,278+35*demand(i),h+48,gold,2);
            L(376,h+38,376,h+46,ink,1.3);
          }
          const threshold=278+35*demand(i);
          L(threshold,h+34,threshold,h+50,gold,2.4);
          if(remember){
            const ref=278+35*power(i,prior);
            L(ref,h+34,ref,h+48,ink,2.1);
          }
          if(seen){
            const len=7*winds[i],px=150-len*dot*c,py=120-len*dot*d;
            L(150-len*X,120-len*Y,px,py,col,1.5,true);
            C(px,py,4,dot<0?red:col,bg);
          }
          const label="風向の試験 "+w+"°",sample=()=>[a,r,log|1<<i];
          if(fresh){
            u.tap("fan"+i,label,283,h,()=>[...sample(),prior,split]);
            u.legacy("gust"+i,label,sample,"tap");
          }else u.tap("gust"+i,label,283,h,sample);
        });
        if(fresh){
          // Each tab moves 0.1 kWh from one hour to the other.
          for(let j=0;j<6;j++){
            R(45+36*j,212,30,16,j<split?blue:mint,steel,2);
            L(52+36*j,220,68+36*j,220,bg,1.2);
          }
          W(22,220,"Ⅰ",blue,16);W(282,220,"Ⅱ",mint,16);
          u.drag("dispatch","淡水化の配分レバー",42+36*split,220,x=>[a,r,log,prior,snap((x-42)/36,0,6)],split/10+" / "+(6-split)/10+" kWh");
          W(388,222,split/10+" + "+(6-split)/10+" kWh",gold,15);
          const ok=power(0)>=demand(0)&&power(1)>=demand(1);
          return [log===3&&ok,
            a+"° · "+[0,1].map(i=>(log&(1<<i)?n(power(i)):"—")+" / "+demand(i)).join(" · ")+" kWh",
            log!==3?"金色の線は需要、白線は前回の発電量です。両方の風を試し、どちらの時間帯に余裕があるか比べます。":min(power(0),power(1))<2.8?"まず各時間帯の基本負荷を確認します。発電量を変えられるのは風車の向きだけです。配分レバーは淡水化の時間を移すだけです。":"配分レバーを動かし、電力が不足する時間帯からもう一方へ淡水化の作業を移します。1 目盛は 0.1 kWh です。"];
        }
        W(406,221,"2.8 kW",gold,15);
        return [log===3&&min(power(0),power(1))>=2.8,
          a+"° · "+(log&1?n(power(0)):"—")+" / "+(log&2?n(power(1)):"—")+" kW",
          "金の線は目標値、白い線は前回の両方の測定値です。中間の角度でどちらが不利か確かめてから、風車の向きを変えて2台で再測定します。"];
      }
      const c=cos(rad(a)),d=sin(rad(a)),v=8*c,p=.24*pi*r*r*v**3/1000;
      for(let j=0;j<5;j++)A(22,49+35*j,83,49+35*j,blue);
      const x=150-80*c,y=120-80*d;
      C(150,120,82,steel,dim);L(150,120,x,y,gold,4);L(150-72*d,120+72*c,150+72*d,120-72*c,mint,6);
      compass();L(360,120,360,190,dim,5);L(341,190,379,190,dim,4);
      C(360,120,r*20,"none",dim);
      for(let i=0;i<3;i++){const z=tau*(u.t+i/3),x=360+20*r*cos(z),y=120+20*r*sin(z);
        P([[360-6*sin(z),120+6*cos(z)],[x,y],[360+5*sin(z),120-5*cos(z)]],mint,1.5,"#267a79",true);
        L(x,y,x-5*cos(z),y-5*sin(z),gold,3)}
      C(360,120,9,ink);W(151,225,a+"°");W(360,217,r+" m");
      u.drag("nose","風車の機首",x,y,(x,y)=>{
        const q=Math.atan2(120-y,150-x)/rad(1);
        return [abs(q-a)<.6?a:10*snap(q/10,-8,8),r];
      },a+"°");
      u.drag("blade","羽根の長さ",360,120-20*r,(_,y)=>[a,snap((120-y)/10,2,8)/2],r+" m");
      return [r<=3&&p>=3.4,"v⊥ = "+n(v)+" m/s · P = "+n(p)+" kW","左は風向、右は羽根の長さだ。機首を風上に向けると正面の風速が最大になる。"];
    });

  // Moving up the loop, either the tangential speed vanishes
  // before mid-height, or the inward reaction first reaches zero.
  // A contact that is just critical at the top still completes the loop.
  function loopRun(h,r){
    const q=h/r,back=q<=1,critical=back?1-q:(2-2*q)/3;
    const limit=Math.acos(trim(critical,-1,1));
    const load=t=>n(2*q-2+3*cos(t),8);
    return {q,back,limit,load,broken:q<2.5-1e-8};
  }
  kit.studio.loopRun=loopRun;
  lab("loop-track","最も低いループ発車台",
    "半径はそのままにします。下から右半分を頂点までなぞり、全区間で接触を保てる最低の出発台を探します。垂直抗力の上限は重さの6倍です。右の棒は測った順です。",
    "頂点で重力だけが向心力を供給すれば垂直抗力はゼロ。底では速さが最大で、下向きの重力も補う必要がある。",
    [1.5,.7,0],[["scan",343,203,361,185,367,161,361,137,343,119,319,113],["height",53,89],["scan",343,203,361,185,367,161,361,137,343,119,319,113]],([h,r,k],u)=>{
      const {q,back,limit,load:force,broken}=loopRun(h,r);
      const a=force(pi),b=force(0),y=209-h*60,R0=60*r;
      const track=t=>[53+266*t,y+30*h*(1-cos(pi*t))];
      L(34,217,450,217,steel,5);
      for(let j=0;j<7;j++){
        const [x,z]=track(j/7);
        L(x,z,x,217,steel,3);L(x,z,x+38,217,steel,1.5);
      }
      path(40,track,blue,4);
      for(let j=0;j<=20;j++){
        const [x,z]=track(j/20);L(x,z,x,z+5,dim,1.5);
      }
      C(54,y-12,8,bg,blue);C(54,y-12,3,ink);
      if(u.final&&round(r*10)%2)for(let j=0;j<20;j++)L(36,32+6*j,38,32+6*j,dim);
      for(let j=0;j<=20;j++)L(36,29+6*j,j%5?40:45,29+6*j,dim,1);
      C(319,209-R0,R0,"none",mint,4);C(319,209-R0,R0-6,"none",steel,2);
      for(let j=0;j<24;j++){
        const t=tau*j/24,p=r=>[319+r*cos(t),209-R0+r*sin(t)];
        L(...p(R0-7),...p(R0+2),dim,1.4);
      }
      C(319,209-R0,4,steel,dim);L(319,209,447,209,mint,4);L(319,209-R0,319+R0,209-R0,gold);
      W(175,37,h+" m",blue);W(417,42,r+" m",gold);
      C(319,209-2*R0,6,u.final&&!k?steel:a<0?red:mint);
      const per=u.final&&round(r*10)%2?20:10;
      u.drag("height","発車台の高さ",53,y,(_,p)=>{
        const v=snap((209-p)*per/60,per,3*per)/per;
        return [v,r,v===h?k:0];
      },h+" m");
      if(u.final){
        const at=i=>[319+R0*sin(pi*i/6),209-R0+R0*cos(pi*i/6)];
        const fail=broken&&pi*k/6>limit+1e-8,unit=min(11,75/b);
        W(205,66,"h/R = "+n(q,3),ink,15);
        if(fail)C(319+R0*sin(limit),209-R0+R0*cos(limit),9,"none",gold,3);
        L(399,164,469,164,dim,1.6);
        W(434,75,"6 mg",gold,15);
        L(399,164-6*unit,469,164-6*unit,gold,1.8,true);
        for(let i=0;i<=6;i++){
          const [x,y]=at(i),load=force(pi*i/6),X=404+10*i;
          const c=load<0||load>6?red:load===0?mint:gold;
          C(x,y,5,k>=i?c:steel,dim,1);
          if(k>=i){
            if(load<0){
              L(X-3,169,X+3,175,red,2);L(X+3,169,X-3,175,red,2);
            }else if(load===0)C(X,164,3.6,mint);
            else R(X-3.5,164-load*unit,7,load*unit,c);
          }
        }
        u.trace("scan","半円に沿った垂直抗力の測定",319,209,pts=>{
          let i=0;
          for(let j=1;j<pts.length&&i<6;j++){
            const [x,y]=pts[j-1],[X,Y]=pts[j];
            const count=max(1,Math.ceil(hypot(X-x,Y-y)/7));
            for(let p=1;p<=count&&i<6;p++){
              const [a,b]=at(i+1);
              if(hypot(x+(X-x)*p/count-a,y+(Y-y)*p/count-b)<=20)i++;
            }
          }
          return [h,r,i];
        });
        const current=force(pi*k/6);
        return [k===6&&a>=0&&b<=6,
          "N₀ / mg = "+n(b)+" · "+k*30+"° · N / mg = "+(current<0?"×":n(current))+(fail?" · θ* = "+n(limit*180/pi,1)+"°":""),
          b>6?"最下点の垂直抗力が上限を超えます。接触と谷底の荷重の両方に注目します。":fail?(back?"出発点が低く、車は途中で止まり、逆向きに滑ります。":"金の輪の位置で車がレールを離れ、以後は接触したまま測定点に届きません。"):"半円に沿って6個の印を通ります。金の線は荷重の上限です。頂点で抗力がちょうどゼロなら接触は続きます。×は届かないか、途中で離れた印です。"];
      }
      u.drag("radius","ループの半径",319+R0,209-R0,p=>{
        const v=snap((p-319)/6,5,14)/10;
        return [h,v,v===r?k:0];
      },r+" m");
      u.tap("top","上部の力計",319,209-2*R0,()=>[h,r,2]);
      u.tap("side","右側の力計",444,121,()=>[h,r,1]);
      if(k===1)L(319+R0,209-R0,444,121,gold,1,true);
      if(k&&broken){
        const x=319+R0*sin(limit),Y=209-R0+R0*cos(limit);
        C(x,Y,10,"none",gold,2.5);
      }
      const side=force(pi/2);
      return [k===2&&r>=1&&h<=2.5&&a>=0&&b<=6,"N↓ / mg = "+n(b)+" · N↑ / mg = "+(a<0?"×":n(a))+(k===1?" · N→ / mg = "+(side<0?"×":n(side)):""),"まず頂点で残る運動エネルギーを求めよう。×は頂点に届かないか、途中で離れることを示す。"];
    });

  lab("circular","ストロボ写真に矢印を補う",
    "印 1 から先ほどの向きに進む。光点が 2 に届くように撮影間隔を調節する。この間の速度変化 Δv を方眼の中心から描く。1 目盛は 1 m/s。",
    "速度変化は最後の速度から最初の速度を引いたもの。2 枚の写真が同じなら、途中でもう 1 周しても速度変化は同じ。長く待つほど、その間の平均加速度は小さくなる。",
    [0,-2,2,0,0],[["exposure",50,212],["delta",268,188]],(state,u)=>{
      const [a,b,c,d,k,step]=state;
      const former=!u.final&&!step&&(a!==0||b!==-2||c!==2||d!==0);
      if(former)u.archive?.("半径 1 m、角速度の大きさは 3 rad/s。盤を反時計回りに切り替え、最上点と右端の速度の矢印を描こう。",null,"左で反転できる。最上点の接線は水平、右端は鉛直だ。目盛 1 周は 1 m/s。");
      if(u.final&&!step)u.archive?.("先ほどの速度を共通の始点に移す。球が右端から上端まで反時計回りに進む間の速度変化 Δv を描こう。1 目盛り 1 m/s。","速さが同じでも、速度には向きがある。同じ始点にそろえ、初速度の先から終速度の先へ結ぶと左下向きの速度変化になる。");
      if(u.final&&step){
        // Angular speed is 3 rad/s. A shutter detent of π/24 s
        // advances the image by π/8; a full revolution is 16 detents.
        const [topX,topY,rightX,rightY]=u.prior[0],dir=k?1:-1;
        const t=step*pi/24,angle=(k?0:pi/2)+3*t*dir,hit=step%16===4;
        const dx=dir*(topX-rightX),dy=dir*(topY-rightY);
        const x=340,y=116;
        C(106,93,57,"#1a354e",dim);
        for(let j=0;j<16;j++){
          const theta=j*pi/8;
          C(106+57*cos(theta),93-57*sin(theta),j%4?2:3.5,dim);
        }
        const px=106+57*cos(angle),py=93-57*sin(angle);
        L(106,93,px,py,dim,2);
        A(163,93,163+15*rightX,93+15*rightY,gold,3.5);
        A(106,36,106+15*topX,36+15*topY,mint,3.5);
        W(190,93,k?"1":"2",gold);W(106,16,k?"2":"1",mint);
        W(105,94,k?"↺":"↻",ink,22);
        C(px,py,8,"none",hit?mint:blue,3);
        W(110,178,"Δt = "+step+"π/24 s",ink);
        L(26,212,210,212,dim,2);
        for(let j=1;j<=24;j++)L(18+8*j,212,18+8*j,j%4?207:199,dim,1.6);
        C(18+8*step,212,6,blue);
        u.drag("exposure","ストロボの撮影間隔",18+8*step,212,X=>[a,b,0,0,k,snap((X-18)/8,1,24)]);
        for(let i=-4;i<=4;i++){
          L(x+24*i,20,x+24*i,212,i?steel:dim,1.6);
          L(244,y+24*i,436,y+24*i,i?steel:dim,1.6);
        }
        const X=x+24*a,Y=y+24*b;
        L(x,y,X,y,mint,2,true);L(X,y,X,Y,gold,2,true);
        A(x,y,X,Y,blue,4);C(x,y,5,ink);
        u.drag("delta","速度の変化を描く",X,Y,(X,Y)=>[snap((X-x)/24,-4,4),snap((Y-y)/24,-4,4),0,0,k,step]);
        return [hit&&a===dx&&b===dy,
          "Δv = ("+a+", "+-b+") m/s · Δt = "+n(t,3)+" s · |Δv|/Δt = "+n(hypot(a,b)/t)+" m/s²",
          hit?"写真の 1 と 2 の順序に注意。2 本の速度を同じ始点に平行移動し、最初の矢印の先から次の矢印の先へ向かう。もう 1 周したら結果は変わる？":"角速度の大きさは 3 rad/s。時間の 1 目盛は π/24 秒。光点はさらに 1 周しても同じ位置で撮影できる。"];
      }
      if(u.final&&u.prior.length){
        const [vx,vy,ux,uy]=u.prior[0],x=314,y=122;
        C(107,121,68,"#1a354e",dim);
        for(let i=0;i<=8;i++){
          const t=i*pi/16;
          C(107+68*cos(t),121-68*sin(t),i%8?3.5:6,i%8?dim:ink);
        }
        L(107,54,107,102,dim,1,true);L(126,121,175,121,dim,1,true);
        A(175,121,175,67,gold,4);A(107,53,53,53,mint,4);
        W(107,120,"↺",ink,22);
        for(let i=-4;i<=4;i++){
          L(x+26*i,18,x+26*i,226,steel,1);
          L(210,y+26*i,418,y+26*i,steel,1);
        }
        A(x,y,x+26*vx,y+26*vy,mint,4);A(x,y,x+26*ux,y+26*uy,gold,4);
        const X=x+26*ux,Y=y+26*uy;
        A(X,Y,X+26*a,Y+26*b,blue,4);
        u.drag("difference","速度変化を描く",X+26*a,Y+26*b,(p,q)=>[snap((p-X)/26,-4,4),snap((q-Y)/26,-1,7),0,0,1]);
        return [a===vx-ux&&b===vy-uy,"Δv = ("+a+", "+-b+") m/s · |Δv| = "+n(hypot(a,b))+" m/s",
          "右端での初速度に青い矢印を足すと、頂点での速度になるはずだ。"];
      }
      C(210,135,72,"#1a354e",dim);C(210,135,5,ink);
      for(let j=0;j<32;j++){
        const a=j*pi/16;
        C(210+72*cos(a),135+72*sin(a),j%8?2.3:3.5,j%8?dim:ink);
      }
      for(let i=1;i<=6;i++){
        const t=i*pi/14;
        C(210+72*cos(t),135-72*sin(t),4,blue);
      }
      L(210,135,210+56*cos(2.4),135-56*sin(2.4),steel,5);
      R(57,61,42,39,steel,dim);W(78,117,k?"↺":"↻",gold,18);u.tap("reverse","回転を反転",78,81,()=>[a,b,c,d,1-k,...(step?[1]:[])]);W(78,145,"3 rad/s",gold);
      [[210,63,a,b],[282,135,c,d]].forEach(([x,y,h,dy],i)=>{
        L(210,135,x,y,dim,1,true);C(x,y,5,ink);
        for(let j=1;j<5;j++)C(x,y,j*12,"none",dim,1);
        A(x,y,x+12*h,y+12*dy,i?gold:mint);
        W(x+65,y,i?"R":"T",i?gold:mint);
        const tilt=(p,q,size)=>{
          const f=max(size,hypot(p-x,q-y)/4),l=round((p-x)/f),m=round((q-y)/f);
          return i?[a,b,l,m,k]:[l,m,c,d,k];
        };
        const label=i?"右端の速度":"上端の速度";
        u.legacy(i?"atRight":"atTop",label,(p,q)=>tilt(p,q,8));
        u.drag(i?"right":"top",label,x+12*h,y+12*dy,(p,q)=>hypot(p-x-12*h,q-y-12*dy)<1?state:[...tilt(p,q,12),...(former?[]:[1])]);
      });
      return [!k&&a===3&&b===0&&c===0&&d===3,(k?"↺ ":"↻ ")+"T = ("+a+", "+-b+") · R = ("+c+", "+-d+") m/s","円盤から球を急に放した瞬間、どちらへ飛ぶだろう。"];
    });

  lab("centripetal","ワッシャーを目盛りに止める",
    "半径と重さを保ち、上から見た初速度の矢印を引いて、おもり受けがほぼ上下しないようにします。半径方向の速さは0.06 m/s未満、必要な向心力と重さの差は0.08 N未満です。時間軸で最初の0.10秒をコマ送りできます。",
    "つり具が上下しなければ重力と張力がつり合う。同じ張力が机上の球の向心力を供給する。",
    [.3,2],[["tangent",256,26],["strobe",29,105],["tangent",226,26]],([r,j,a,b,frame=5],u)=>{
      if(u.final){
        const force=.2*b*b/r,weight=j*g/10,scale=j===6?25:30;
        const limit=j===6?84:70;
        C(151,120,75,"#193755",dim);
        for(let j=0;j<16;j++){
          const q=tau*j/16;
          L(151+68*cos(q),120+68*sin(q),151+75*cos(q),120+75*sin(q),dim,1.4);
        }

        L(151,120,226,120,mint,3);C(151,120,5,ink);
        C(226,120,8,mint);
        const preview=[[r,0,r],...hanger(r,j,a,b)],lift=preview[frame][2]-r;
        for(const [i,[x,y]]of preview.entries())if(i){
          C(151+150*x,120+150*y,i===frame?6:3.4,i===frame?gold:mint,bg,1);
        }
        L(226,15,226,225,dim,1.5,true);
        if(a||b)A(226,120,226+scale*a,120-scale*b,gold,4);
        W(126,164,r+" m",ink,14);
        W(106,221,j*100+" g",blue);
        const end=101-150*lift;
        L(350,101,430,101,gold,2,true);
        L(357,29,427,29,dim,4);L(392,29,392,end,mint,3);
        R(368,end,48,29,steel,blue);
        for(let i=0;i<j;i++)R(373+20*(i%2),end+4+7*Math.floor(i/2),18,6,gold,bg,1);
        W(343,29,"a₀",gold,16);W(445,29,"v₀",blue,16);
        if(abs(weight-force)>.005)A(343,101,343,101+9*(weight-force)/(.2+j/10),gold,3);
        else C(343,101,3,gold);
        if(a)A(445,101,445,101-18*a,blue,3);else C(445,101,3,blue);
        W(393,205,"Δh = "+n(1000*lift,1)+" mm",ink,15);
        W(100,19,frame*20+" ms",gold,16);
        L(29,45,29,195,steel,6);
        for(let i=0;i<=5;i++)C(29,45+30*i,4.5,i===frame?gold:dim);
        u.drag("strobe","おもり受けの時間軸",29,45+30*frame,(_,y)=>[r,j,a,b,snap((y-45)/30,0,5)],frame*20+" ms");
        u.drag("tangent","真上から見た初速度",226+scale*a,120-scale*b,(x,y)=>[r,j,
          snap((x-226)*20/scale,-60,60)/20,snap((120-y)*20/scale,-limit,limit)/20,frame],"("+a+", "+b+") m/s");
        return [abs(a)<.06&&near(force,weight,.08),
          "vᵣ = "+a+" · vₜ = "+b+" m/s · Fᶜ = "+n(force)+" / "+n(weight)+" N · Δh = "+n(lift*1000,1)+" mm",
          abs(a)>=.06?"半径方向の初速度があると、おもり受けも動き出します。その瞬間の合力がゼロでも、同じ高さにとどまるとは限りません。":
          "おもり受けの初速度は青い矢印、加速度は金の矢印です。接線方向の速さを変え、時間軸でおもり受けと最初の破線の間隔を比べます。"];
      }
      const x=210+160*r,y=53+160*(1-r),f=.2*3.5**2/r,z=j*g/10;
      rail(66);R(39,76,15,143,steel,dim);R(426,76,15,143,steel,dim);
      for(const X of [46,433])R(X-18,217,36,7,steel,dim);
      for(let i=0;i<=10;i++)L(210+16*i,64,210+16*i,i%5?60:56,dim,1.5);L(210,53,x,53,mint,3);L(210,53,210,y,mint,3);C(210,59,7,bg,ink);
      L(104,133,332,133,gold,1,true);W(370,133,"0.5 m",gold);
      R(185,y,50,33,steel,blue);
      for(let i=0;i<j;i++){
        const x=189+23*(i%2);
        R(x,y+3+7*Math.floor(i/2),18,6,gold,bg,1);
      }W(90,99,100*j+" g");W(305,23,r+" m");
      const imbalance=z-f;
      if(!near(imbalance,0))A(145,y,145,trim(y+7*imbalance,20,215),imbalance>0?gold:mint,4);
      u.drag("ball","机上の球",x,53,p=>[snap((p-210)/16,2,8)/10,j],r+" m");
      u.tap("rack","ワッシャー追加",210,y+15,()=>[r,j%8+1]);
      return [near(y,133)&&near(f,z),"Fᶜ = "+n(f)+" N · mg = "+n(z)+" N","つり具の上端を金線に合わせよう。ワッシャーは８枚の次に１枚に戻る。"];
    });

  // A servo initially tugs the string radially, then withdraws it
  // at constant speed until the latch opens. The impulse and tension
  // have zero torque. Integrating h/r² gives θ(t)=h t/(R r(t)).
  // The radial velocity remains present at release.
  function winding(R,r,t){
    const radial=(r-R)/t,tangent=4/r,theta=4*t/(R*r);
    const c=cos(theta),s=sin(theta),vx=radial*c-tangent*s,vy=radial*s+tangent*c;
    return {radial,tangent,theta,vx,vy,errorX:r*c+vx+4,errorY:r*s+vy-1};
  }
  kit.studio.winding=winding;
  lab("angular-momentum","糸を放して球を送る",
    "試した半径のまま右端から一定の速さでひもを巻く。r–t 図の終点を動かし、放すときの半径と時刻を決める。巻き取り中に球を放し、1 秒後に的の中心から 0.25 m 未満に入れる。",
    "ひもの張力は中心を通り、力のモーメントはゼロ。r と接線方向の速さの積は 4 m²/s で一定。巻き取り中に放すと中心方向の速度成分も残り、球は合成速度の向きに直進する。",
    [2,0,0],[["rewind",224,209],["cut"]],(state,u)=>{
      const [r,k,f,at,R0]=state;
      const former=!u.final&&f&&!R0;
      if(former)u.archive?.("球は半径 2 m で反時計回りに 2 m/s で回る。糸を引くとき外力のモーメントはゼロ。まず半径を 1.5 m にし、接線速度が左向きの瞬間に放そう。1 秒後の目標からの横と縦のずれを測ろう。",null,"円周に沿って球を動かして左向きの接線を探し、試しに放そう。Δx が正なら目標の右側に着きます。");
      if(u.final&&!R0)u.archive?.("初めは半径 2 m、速さ 2 m/s で反時計回り。糸を巻く間、外力のモーメントはゼロです。半径を決め、右端の通過から糸を離すまでの秒数を右のタイマーで設定しよう。離して 1 秒後、金の輪の中心から 0.25 m 未満なら成功です。","外力モーメントがなければ半径と接線方向の速さの積が一定だ。放すと接線上を直進し、中心に近いほど速く飛び出す。");
      if(u.final&&R0){
        const {radial,tangent,theta,vx,vy,errorX,errorY}=winding(R0,r,at);
        const atTime=q=>{
          const radius=R0+radial*q,a=4*q/(R0*radius);
          return [297+30*radius*cos(a),78-30*radius*sin(a)];
        };
        const [x,y]=atTime(at),dx=30*vx,dy=-30*vy;
        const clipLine=max(1,dx/(462-x),dx/(134-x),dy/(146-y),dy/(11-y));
        C(297,78,30*R0,"none",steel);C(297,78,30*r,"none",dim);
        L(297,78,x,y,mint,2);C(297,78,5,steel,dim);
        C(177,48,7.5,"none",gold,2);
        L(160,48,194,48,gold,1.4);L(177,31,177,65,gold,1.4);
        L(297,78-30*R0,297-120/R0,78-30*R0,dim,1.8,true);
        C(297-120/R0,78-30*R0,4,"none",dim);
        path(64,p=>atTime(at*p),mint,2.5);
        C(x,y,5,mint);
        if(f){
          A(x,y,x+dx/clipLine,y+dy/clipLine,gold,3.1);
          const q=min(1/clipLine,1.5*u.t);
          C(x+q*dx,y+q*dy,5,ink);
          if(clipLine===1)C(x+dx,y+dy,3,gold);
        }else{
          const h=min(.22,1/clipLine);
          const X=x+h*30*radial*cos(theta),Y=y-h*30*radial*sin(theta);
          L(x,y,X,Y,gold,3,true);L(X,Y,x+h*dx,y+h*dy,blue,3,true);
          A(x,y,x+h*dx,y+h*dy,ink,2.8);
        }
        W(68,19,n(theta*180/pi,1)+"°",mint,15);
        W(68,48,"vθ "+n(tangent)+" m/s",blue,15);
        W(68,77,"vr "+n(radial)+" m/s",gold,15);
        W(68,106,n(at)+" s",ink,16);W(68,133,n(r)+" m",ink,16);
        const range=R0-.85,X=74+300*at,Y=222-58*(r-.85)/range;
        for(let i=0;i<=11;i++)L(74+30*i,164,74+30*i,222,i<2?steel:dim,1.4,true);
        const count=round(range*20);
        for(let j=0;j<=count;j++)L(74,222-58*j/count,404,222-58*j/count,steel,1.3);
        L(74,164,74,222,dim,2);L(74,222,404,222,dim,2);
        W(37,164,R0+" m",mint,14);W(37,222,"0.85 m",dim,14);
        W(438,222,"1.1 s",dim,14);
        L(74,164,X,Y,mint,3.4);C(74,164,4,mint);C(X,Y,6,ink);
        u.drag("rewind","巻き取り終了時の半径と時刻",X,Y,(p,q)=>{
          const t=snap((p-74)/3,20,110)/100,R=(17+snap((222-q)*count/58,0,count))/20;
          return R===r&&t===at?state:[R,0,0,t,R0];
        });
        u.btn("cut","巻き取り中に放す",f?null:()=>[r,0,1,at,R0]);
        return [!!f&&r<R0&&hypot(errorX,errorY)<.25,
          "t = "+at+" s · r = "+r+" m · vr = "+n(radial)+" m/s · vθ = "+n(tangent)+" m/s"+
          (f?" · Δx = "+n(errorX)+" m · Δy = "+n(errorY)+" m":""),"横軸は時間、縦軸は半径。線が急なほど中心方向の速度成分が大きい。白い矢印はこの成分と接線速度の合成。飛距離を見てから放す向きを調整する。"];
      }
      const a=pi*k/4,x=275+40*r*cos(a),y=120-40*r*sin(a),v=4/r,X=x-40*v*sin(a),Y=y-40*v*cos(a);
      C(275,120,r*40,"none",dim);
      for(let j=0;j<8;j++){
        const t=j*pi/4;
        L(275+(40*r-5)*cos(t),120+(40*r-5)*sin(t),275+(40*r+5)*cos(t),120+(40*r+5)*sin(t),dim,2);
      }
      C(275,120,14,steel,dim);C(275,120,6,ink);L(275,120,x,y,mint);C(x,y,8,mint);
      C(115,80,13,steel,gold);
      C(115,80,6,bg,gold,1);L(94,80,136,80,gold,1);L(115,59,115,101,gold,1);
      for(let i=0;i<=4;i++)L(122+15*i,185,122+15*i,195,ink,1.5);
      const seconds=at??a*r*r/4,span=max(1.2,seconds);
      if(u.final){
        const tick=t=>26+162*t/span;
        L(442,26,442,188,dim,3);
        for(let j=0;j<=12;j++)L(j%2?434:429,tick(j/10),442,tick(j/10),dim,1.7);
        W(423,214,n(seconds,3)+" s",gold,16);
        W(78,24,"ω = "+n(4/(r*r))+" rad/s",mint,15);
        // Clock starts at the rightmost position after the radius is set.
        path(50,t=>[275+40*r*cos(a*t),120-40*r*sin(a*t)],mint,2.6);
        C(275+40*r,120,4,gold);
        const program=(d,t)=>[d,16*t/(pi*d*d),0,t];
        u.drag("delay","右端から糸を離すまでの時間",442,tick(seconds),(_,q)=>program(r,snap((q-26)*100*span/162,0,120)/100));
        u.drag("spool","巻き取り",62+60*r,190,p=>program(snap((p-62)/15,4,8)/4,min(1.2,seconds)));
        // The old latch fixed an angle, not a delay. Replay that mode
        // with the same angle when its drum radius changes.
        u.legacy("rope","巻き取り",p=>[snap((p-62)/15,4,8)/4,k,0]);
      }else{
        u.drag("rope","巻き取り",62+60*r,190,p=>{
          const next=snap((p-62)/15,4,8)/4;
          return R0&&next===r?state:[next,k,0];
        });
        u.drag("azimuth","放す位置",x,y,(X,Y)=>{
          if(hypot(X-275,Y-120)<18)return state;
          const next=(round(Math.atan2(120-Y,X-275)*4/pi)+8)%8;
          return R0&&next===k?state:[r,next,0];
        });
      }
      if(u.final&&u.prior.length){
        const [old]=u.prior[0];
        L(275,120-40*old,275-160/old,120-40*old,dim,2,true);
        C(275-160/old,120-40*old,5,"none",dim);
      }
      const t=min(1,(Y>y?228-y:y-12)/(abs(Y-y)+.001),(X>x?468-x:x-12)/(abs(X-x)+.001));
      if(f){
        A(x,y,x+(X-x)*t,y+(Y-y)*t,gold);
        const dt=min(t,1.5*u.t);C(x+dt*(X-x),y+dt*(Y-y),6,ink);
        if(t===1)C(X,Y,4,gold);
      }else A(x,y,x+(X-x)*.22,y+(Y-y)*.22,ink);
      L(62,190,182,190,dim);W(118,161,r+" m");W(366,22,n(k*45,1)+"°");
      u.legacy("phase","放す位置",()=>[r,(k+1)%8,0],"tap");
      if(u.final)u.btn("launch","1 秒間放す",f?null:()=>[r,k,1,...(at==null?[]:[at])]);
      else{
        u.legacy("launch","1 秒間放す",()=>[r,k,1],"btn");
        u.btn("cast","1 秒間放す",f?null:()=>[r,k,1,0,1]);
      }
      return [f===1&&hypot(X-115,Y-80)<10,"r = "+r+" m · v = "+n(v)+" m/s · "+n(k*45,1)+"°"+(u.final?" · t = "+n(seconds,3)+" s":"")+(f?" · Δx = "+n((X-115)/40)+" m · Δy = "+n((80-Y)/40)+" m":""),"白い前回の軌跡と比べよう。糸を短くすると速さが増し、同じ角度を回る時間も短くなります。糸を離す方向と飛距離を分けて考えよう。"];
    });

  // At the end of the one-second drive the rotor has turned
  // one radian and spins at 2 rad/s. A tangential 10 N brake
  // acts at the selected radius only after crossing the sensor.
  function brakeRun(angle,radius=40,s=-1){
    const torque=radius/10,start=(angle+1)/2,duration=4/torque;
    const end=start+duration,tip=angle+duration,t=s<0?end:min(s,end);
    const theta=t<1?t*t:t<start?2*t-1:tip-(end-t)**2/duration;
    const omega=t<1?2*t:t<start?2:2*(end-t)/duration;
    return {torque,start,duration,end,tip,t,theta,omega};
  }
  kit.studio.brakeRun=brakeRun;
  lab("rotation","回転台の針を止める",
    "慣性モーメントは 2 kg·m²。静止状態から 4 N·m のトルクを 1 秒間加え、あとは惰性で回します。ブレーキの半径と円周上のセンサー位置を決め、検知したら接線方向に 10 N の力で制動します。試運転で針を 4 rad で止めましょう。紫の弧は前回の制動記録です。",
    "作動時の角速度は2 rad/sです。ブレーキを軸から離すほど、同じ接線力でも逆向きのトルクが大きくなり、減速時間と回転角が小さくなります。",
    [0,0],[["trigger",80,49],["trial"],["shoe",360,44],["trial"]],([a,w,...z],u)=>{
      if(u.final){
        const fresh=z.length>1,cm=z[1]??40;
        // A new measurement replaces the reference only when moved away
        // from a completed run. Editing two parts, pausing the strobe, or
        // putting a part back does not invent a second measurement.
        const kept=z.slice(2),reference=w?[a,cm]:kept;
        const old=kept.length?brakeRun(kept[0],kept[1]):null;
        if(!fresh)u.archive?.("慣性モーメント 2 kg·m²。静止から 4 N·m を 1 秒加え、その後は空転させます。センサーを動かし、−4 N·m の制動トルクでちょうど 4 rad 回って止めよう。試してから右下の時間軸で角速度を振り返れます。","制動を始めたときはまだ角速度がある。逆のトルクで止まるまでの 1 秒間にさらに 1 rad 回るので、センサーは目標の手前に置く。","赤い弧は減速中に回った角度だ。金色の目標よりどれだけ手前でセンサーを作動させればよい？");
        const {torque,start,duration,end,tip,t,theta,omega}=brakeRun(a,cm,z[0]);
        const pt=(q,r=103)=>[156+r*cos(q),119-r*sin(q)];
        C(156,119,103,"#183750",dim);
        for(let i=0;i<=60;i++)L(...pt(i/10,99),...pt(i/10,103),dim,1);
        for(let i=0;i<3;i++){
          const c=[red,gold,mint][i];
          L(299,77+40*i,315,77+40*i,c,4);
        }
        C(156,119,6,ink);
        for(let i=0;i<=6;i++)L(...pt(i,92),...pt(i,103),dim);
        path(40,x=>pt(x,89),mint,4);L(156,119,...pt(4,88),gold,5);
        L(...pt(a,85),...pt(a,103),red,4);
        if(fresh){
          const shoe=260+4*cm;
          L(281,44,460,44,steel,10);
          for(let j=10;j<=50;j+=5)L(260+4*j,38,260+4*j,j%10?46:51,dim,1.4);
          R(shoe-8,35,16,18,steel,gold);
          W(378,17,cm+" cm · −"+n(torque)+" N·m",gold,16);
          if(!w&&!old)C(156,119,cm*1.75,"none",dim,1.25);
          C(...pt(5.65,cm*1.75),4.5,gold);
          u.drag("shoe","ブレーキの接触半径",shoe,44,x=>{
            const v=5*snap((x-260)/20,2,10);
            return v===cm?[a,w,...z]:[a,0,-1,v,...reference];
          },cm+" cm");
          u.detents("shoe",(x,y)=>abs(y-44)<=31&&x>=278?[x,y]:[shoe,44]);
        }
        if(old){
          // Both arcs begin at the measured trigger and end exactly at
          // rest. Compare angular spans, never the lengths at two radii.
          path(40,q=>pt(kept[0]+old.duration*q,39),violet,3);
          C(...pt(kept[0],39),3.8,bg,violet,1.8);
          C(...pt(old.tip,39),4,violet);
        }
        if(w){
          path(32,q=>pt(a+duration*q,56),red,3);
          for(let j=0;j<=4;j++){
            const q=j/4;
            C(...pt(a+duration*(2*q-q*q),56),3,gold,bg,1);
          }
          for(let j=0;j<=Math.floor(end*20);j++){
            const x=290+166*j/(end*20);
            L(x,207,x,j%10?211:219,dim,1.4);
          }
          L(290,211,456,211,dim,1.7);
          W(372,184,n(t)+" s · "+n(omega)+" rad/s",violet,15);
          L(290+166*start/end,204,290+166*start/end,220,red,2);
          u.drag("strobe","指針と角速度を振り返る",290+166*t/end,211,X=>{
            const s=snap((X-290)*20*end/166,0,round(end*20))/20;
            return fresh?[a,1,X>=456?-1:s,cm,...kept]:[a,1,s];
          },n(t,3)+" s");
        }
        A(156,119,...pt(w?theta:1,84),w&&t<end?violet:mint,4);
        for(let i=0;i<=6;i++){
          const p=pt(i,72);C(...p,10,"#183750");W(...p,i+"",ink,15);
        }
        W(374,77,a+" rad",red);
        W(351,117,"4 rad",gold);
        W(374,157,w?n(tip,3)+" rad":"—",mint);
        if(old){
          L(297,97,313,97,violet,4);
          W(391,97,kept[1]+" cm · "+n(old.duration,3)+" rad",violet,14);
        }
        if(w)W(390,137,cm+" cm · "+n(duration,3)+" rad",red,14);
        const move=(x,y)=>{
          const t=Math.atan2(119-y,x-156);
          return snap((t<0?t+tau:t)*10,10,50)/10;
        };
        const oldMove=(x,y)=>[move(x,y),0];
        if(fresh){
          u.drag("trigger","ブレーキセンサー",...pt(a),(x,y)=>{
            const b=move(x,y);
            return b===a?[a,w,...z]:[b,0,-1,cm,...reference];
          },a+" rad");
          u.detents("trigger",(x,y)=>{
            // Only releases on the instrument rim operate the pickup.
            const [cx,cy]=pt(a);
            return abs(hypot(x-156,y-119)-103)<=31?[x,y]:[round(cx),round(cy)];
          });
          u.btn("trial","試運転",w?null:()=>[a,1,-1,cm,...kept]);
          u.legacy("sensor","ブレーキセンサー",oldMove);
          if(!w)u.legacy("spin","試運転",()=>[a,1],"btn");
        }else{
          u.drag("sensor","ブレーキセンサー",...pt(a),oldMove,a+" rad");
          u.btn("spin","試運転",w?null:()=>[a,1]);
        }
        const braking=w&&fresh?" · Δθ = "+n(duration,3)+" rad":"";
        const memory=old?" · 前回の制動 "+kept[1]+" cm · "+kept[0]+" → "+n(old.tip,3)+" rad":"";
        return [!!w&&near(tip,4),"θ* = "+a+" rad · θ = "+(w?n(tip,3):"—")+" rad"+(w?" · θ("+n(t,3)+" s) = "+n(theta,3)+" rad":"")+braking+memory,
          !w&&old?"紫の弧は前回、センサーが反応してから止まるまでに回った角度です。今回は制動に使える角度が変わりましたか？半径をどう調整しますか？":
          w&&old&&kept[1]===cm?"2 回の停止位置を比べましょう。センサーだけを動かすと、検知してから止まるまでに回る角度は変わりますか？":
          w&&old&&kept[0]===a?"検知位置は同じです。赤と紫の弧の角度はそれぞれ何 rad ですか？角度に制動トルクの大きさを掛けて、失われた運動エネルギーを比べましょう。":
          "試運転後に下の時間軸を動かします。赤い弧は減速中に回った角度です。早めに作動させても行き過ぎるとき、制動トルクをどう増やせますか。"];
      }
      // A powered roller presses upwards on the horizontal diameter for
      // exactly one second. Its signed lever arm determines the torque.
      // Keep the three historical commands replayable at their old radii.
      const k=z.length,last=z.at(-1)??0;
      const push=f=>k<3?[a+w+f/4,w+f/2,...z,f]:[a,w,...z];
      const point=(q,r)=>[148+r*cos(q),110-r*sin(q)];
      disc(148,110,102,"#43627c");
      for(let j=0;j<=60;j++){
        const major=j%10===0;
        L(...point(j/10,major?87:95),...point(j/10,101),major?ink:dim,major?2:1);
      }
      if(abs(a)>=tau){
        C(148,110,75,"none",gold,2);
        if(abs(a)>=2*tau)C(148,110,68,"none",gold,2);
        path(30,t=>point(t*(a%tau),61),blue,3);
      }
      L(...point(7,75),...point(7,104),gold,5);
      if(abs(sin(a))>.18)L(148,110,...point(a,74),ink,1.7,true);
      W(246,25,"7 rad",gold,15);
      // Each 10 cm stop produces 1 N·m. The two opposed tracks
      // share a zero but have a separate resting dock at either end.
      L(20,110,276,110,steel,8);
      for(const side of [-1,1]){
        const c=side>0?mint:red,start=148+side*128;
        for(let j=1;j<=6;j++){
          const x=148+side*16*j;
          C(x,110,3.5,bg,c,1.6);
          L(x,117,x,j%2?122:125,dim,1.4);
          if(!(j%2)){
            R(x-10,127,20,18,bg,"none",3);
            W(x,136,j*10,ink,14);
          }
        }
        A(start+side*7,156,start-side*13,156,c,2.5);
        W(start,178,side>0?"+τ":"−τ",c,17);
        C(start,110,10,steel,c,2.5);C(start,110,3,c);
      }
      W(148,226,"↑ 10 N  ·  1 目盛 10 cm",ink,15);
      // Keep the angular tip in the rim and separate from the force
      // arrow on the contact rail, even when the pointer reads zero.
      A(...point(a,76),...point(a,99),ink,3.8);
      C(148,110,6,ink,steel);
      if(last){
        const x=148+16*last,col=last>0?mint:red;
        C(x,110,6,bg,col,2);
        A(x,105,x,60,col,3.5);
      }
      for(const side of [1,-1]){
        const key=side>0?"rightRoll":"leftRoll",start=148+side*128;
        const read=(x,y)=>{
          const r=(x-148)*side;
          return abs(y-110)<=34&&r>=8&&r<=104?round(r/16):0;
        };
        u.drag(key,side>0?"右ローラー · 正のトルク":"左ローラー · 負のトルク",start,110,k<3?(x,y)=>{
          const j=read(x,y);return j?push(side*j):[a,w,...z];
        }:null,side*last>0?abs(last)*10+" cm · "+last+" N·m":"10–60 cm");
        u.detents(key,(x,y)=>{
          const j=read(x,y);
          return [j?148+side*16*j:start,110];
        });
      }
      // Signed area under ω(t) is the angle, even when a segment
      // crosses zero. Split that trapezoid into its two triangles.
      const x=t=>312+49*t,y=v=>95-7*v;
      W(385,13,"ω  (rad/s)",ink);
      for(const r of [-8,-4,0,2,4,8]){
        L(312,y(r),459,y(r),r===2?gold:r?steel:dim,r?1:1.7,r===2);
        if(r!==4)W(298,y(r)+(r===2?-4:r===0?2:0),r,r===2?gold:dim,14);
      }
      for(let i=0;i<=3;i++){
        L(x(i),32,x(i),158,steel,1.4);
        W(x(i),174,i+" s",dim,14);
      }
      let speed=0;
      for(let j=0;j<k;j++){
        const v=speed+z[j]/2;
        const area=(a,b,u,v)=>{
          if(u||v)P([[x(a),95],[x(a),y(u)],[x(b),y(v)],[x(b),95]],"none",0,u+v>0?"#20534f":"#552b39",true);
        };
        if(speed*v<0){
          const cross=j+speed/(speed-v);
          area(j,cross,speed,0);area(cross,j+1,0,v);
        }else area(j,j+1,speed,v);
        L(x(j),y(speed),x(j+1),y(v),mint,3);speed=v;
      }
      L(312,y(2),459,y(2),gold,1.45,true);
      C(x(k),y(w),4.5,ink,bg);
      R(297,190,61,40,steel,dim,6);
      W(345,210,"0",ink,19);
      W(415,201,k?last+" N·m":"τ",last<0?red:mint,16);
      W(415,223,k?"Δθ "+n(w-last/4)+" rad":"Δθ",gold,15);
      u.legacy("plus","4 N·m",()=>push(4),"tap");
      u.legacy("minus","-4 N·m",()=>push(-4),"tap");
      u.tap("free","1 秒間の空転",315,210,()=>push(0));
      u.btn("again","原点に戻る",()=>[0,0]);
      const read=k+" / 3 · θ = "+a+" rad · ω = "+w+" rad/s"+
        (k?" · τ = "+last+" N·m · Δθ = "+n(w-last/4)+" rad":"");
      return [k===3&&w===0&&a===4,read,"金色の針が目標だ。最後の減速中にも回るので、その角度も加えよう。"];
    });

  lab("vertical-circle","糸の二つの限界",
    "試した糸の長さを保ち、発射装置の低速と高速のストッパーを調整します。0.06 m/s 以上の幅を確保します。両端で試し、全範囲で頂点の張力が 1 N 以上、底の張力が 31 N 以下になることを確かめます。",
    "同じ長さでは速さが増すほど両方の張力が増します。最も遅いときの頂点と最も速いときの底で条件を満たせば、中間の速さでも条件を満たします。",
    [.7,5],[["lower",189,164],["upper",258,199],["test"]],([r,v,shot=0,upper],u)=>{
      if(u.final){
        const base=q=>.5*(q*q/r+g),top=q=>near(base(q),3*g,1e-10)?0:base(q)-3*g;
        // E.g. at 7.225 m/s and r = 1 m the load is 31.0003125 N.
        // Do not round a failed test down to the printed safety limit.
        const reading=(v,limit)=>n(v,abs(v-limit)<.0005?4:3);
        const pair=upper!=null;
        const lo=pair?v:v-.03,hi=pair?upper:v+.03;
        [lo,hi].forEach((speed,i)=>{
          const X=135+210*i;
          R(X-94,20,188,124,steel,dim);
          R(X-84,64,168,68,bg);
          for(const y of [77,119])C(X-73,y,3,shot?(y===77?top(speed)>=1:base(speed)<=31)?mint:red:dim);
          W(X,45,n(speed,3)+" m/s",ink);
          W(X,83,shot?"↑ "+(top(speed)<0?"×":reading(top(speed),1)+" N"):"—",shot&&top(speed)<1?red:mint);
          W(X,113,shot?"↓ "+reading(base(speed),31)+" N":"—",shot&&base(speed)>31?red:mint);
        });
        if(pair){
          const zero=u.prior[0][1],pos=v=>42+980*(v-zero),width=n(hi-lo,3);
          const A=pos(lo),B=pos(hi);
          for(const y of [164,199]){
            L(42,y,434,y,dim,2);
            for(let i=0;i<=40;i++)L(42+9.8*i,y-4,42+9.8*i,y+(i%5?3:7),dim,1.4);
          }
          R(A,176,B-A,10,width>=.06?mint:gold);
          L(A,164,A,187,gold,2);L(B,175,B,199,blue,2);
          for(let j=0;j<=4;j++)W(42+98*j,224,n(zero+j/10),dim,14);
          const read=x=>n(zero+.005*snap((x-42)/4.9,0,80),3);
          u.drag("lower","低速ストッパー",A,164,x=>[r,min(hi,read(x)),0,hi]);
          u.drag("upper","高速ストッパー",B,199,x=>[r,lo,0,max(lo,read(x))]);
          u.btn("test","変動の両端を試す",shot?null:()=>[r,lo,1,hi]);
          return [!!shot&&width>=.06&&top(lo)>=1&&base(hi)<=31,
            "r = "+r+" m · v = "+lo+"–"+hi+" m/s · Δv = "+width+" m/s"+
              (shot?" · T↑ min = "+reading(top(lo),1)+" N · T↓ max = "+reading(base(hi),31)+" N":""),
            width<.06?"両端が近すぎて発射装置のばらつきを収められません。":
            !shot?"下の目盛りは先ほどの限界速度から始まります。糸が緩まないことを確かめるにはどちらの端を見ますか。":
            top(lo)<1?"低速側で頂点の張力が不足しています。初速を増やす必要があります。":
            "最も速いとき、底で過負荷になりやすくなります。速いときと遅いときの同じ位置での張力を比べます。"];
        }
        const x=42+(v-7)*980;
        marks(42,434,186,4,i=>n(7+i/10));
        for(let j=0;j<=40;j++)L(42+9.8*j,172,42+9.8*j,j%5?177:184,dim,1);
        L(x-29.4,186,x+29.4,186,gold,5);
        for(const d of [-1,1])L(x+29.4*d,180,x+29.4*d,192,gold,2);
        u.drag("margin","初速度の設定",x,186,x=>[r,7+snap((x-42)/9.8,0,40)/100,0]);
        u.btn("test","変動の両端を試す",shot?null:()=>[r,v,1]);
        return [!!shot&&top(lo)>=1&&base(hi)<=31,
          "以前の課題ではばらつき幅を固定し、中央の速さを調整します。"+" · "+n(v)+" ± 0.03 m/s"+(shot?" · Tmin = "+(top(lo)<0?"×":n(top(lo),3)+" N")+" · Tmax = "+reading(base(hi),31)+" N":""),
          "遅い側では頂点の緩みに、速い側では最下点の張力に注意し、最小値と最大値を比べよう。"];
      }
      const x=151+84*r,b=.5*(v*v/r+g),a=near(b,3*g,1e-10)?0:b-3*g;
      C(151,119,r*84,"none",dim);
      L(151,119,151,225,steel,6);L(103,225,199,225,dim,4);
      L(151,119,151,119-r*84,dim,1,true);
      C(151,119,13,steel,dim);
      for(let j=0;j<=20;j++)L(279+8*j,157,279+8*j,j%5?162:169,dim,1.3);
      R(151-r*10,119+r*84-10,r*20,20,bg,blue,3);
      L(151,119,x,119,mint,3);C(151,119,5,ink);
      for(let j of [-1,1])C(151,119+j*r*84,9,j>0?blue:a>=0?mint:red);
      W(358,49,r+" m");W(358,93,v+" m/s");L(279,174,439,174,dim,3);
      const holes=[.64,.81,1];
      for(const length of holes)C(151+84*length,119,3,gold);
      u.legacy("cord","糸の長さ",a=>[snap((a-151)/8.4,5,12)/10,v]);
      u.drag("knot","糸の長さ",x,119,p=>{
        const distance=d=>abs(151+84*d-p);
        return [holes.reduce((a,b)=>distance(a)<distance(b)?a:b),v,2];
      });
      u.drag("launch","初速",279+40*(v-5),174,p=>[r,5+snap((p-279)/4,0,40)/10,...(shot===2?[2]:[])]);
      return [r>=1&&a>=1&&b<=31,"r = "+r+" m · v₀ = "+v+" m/s · T↑ = "+(a<0?"×":n(a)+" N")+" · T↓ = "+n(b)+" N","頂点で×なら、頂点に届く前に糸が緩むか球が引き返す。"];
    });

  lab("banked-curve","連続する二つのカーブ",
    "前回と同じ傾斜で、緩いカーブの進入速度を調整します。60 m の直線に制動帯を描きます。帯の上では 2 m/s² で減速し、それ以外は等速です。直線の前半で制動による全損失の半分以上を失い、両カーブの向心加速度の誤差を 0.1 m/s² 未満にします。",
    "傾斜が同じなら得られる向心加速度も同じなので、進入速度の 2 乗は半径に比例します。制動帯では 1 m ごとに同じだけ運動エネルギーが減ります。帯を後ろにずらすと終速は同じでも、中点では速くなることがあります。",
    [10,10],[["entry",330,43],["paint",58,157,352,157],["drive"]],([a,b,tested=0,...lanes],u)=>{
      if(u.final){
        const speed=a/10,exit=sqrt(speed**2-4*b),limit=g*Math.tan(rad(u.prior[0][0]));
        const d1=limit-speed**2/40,d2=limit-exit**2/20,old=lanes[0]===-1;
        const front=lanes.length&&!old?lanes[0]:(1<<max(0,b-30))-1;
        let first=0;
        for(let i=0;i<30;i++)if(front&(1<<i))first++;
        const even=old||first*2>=b;
        W(71,42,speed+" m/s",blue);
        L(140,43,440,43,dim,5);
        for(let j=0;j<=30;j++)L(140+10*j,50,140+10*j,j%5?54:61,dim,1);
        u.drag("entry","緩いカーブでの速さ",140+5*(a-160),43,x=>[snap((x-140)/5+160,160,220),b,0,...lanes]);
        for(const d of [-1,1]){
          path(20,t=>[58-(36+7*d)*cos(t*pi/2),121+(36+7*d)*sin(t*pi/2)],steel,2);
          path(20,t=>[418+(18+7*d)*sin(t*pi/2),139+(18+7*d)*cos(t*pi/2)],steel,2);
          L(58,157+d*7,418,157+d*7,steel,2);
        }
        for(let j=0;j<=12;j++)L(58+30*j,164,58+30*j,171,dim,1);
        path(20,t=>[58-36*cos(t*pi/2),121+36*sin(t*pi/2)],blue,6);
        path(20,t=>[418+18*sin(t*pi/2),139+18*cos(t*pi/2)],gold,6);
        L(58,157,418,157,steel,8);
        for(let j=0;j<60;j++){
          const on=lanes.length&&!old?lanes[j<30?0:1]&(1<<(j%30)):j>=60-b;
          if(on)L(58+6*j,157,64+6*j,157,red,5);
        }
        L(238,135,238,179,gold,2);L(58,144,418,144,dim,1,true);
        L(58,112,58,141,red,5);
        P([[52,131],[64,131],[58,144]],red,2,red,true);
        const car=tested?406:108;
        cart(car,148);
        W(66,80,"40 m",blue);W(407,80,"20 m",gold);
        W(234,81,(u.prior[0][2]??14)+" m/s · "+u.prior[0][0]+"°",violet);
        W(167,116,first+" m",even?mint:red);
        W(307,116,(b-first)+" m",gold);
        u.trace("paint","制動帯を描く",58,112,points=>{
          // A 1 m cell is painted where the pen crosses its centre below
          // the dashed line. Sampling density, going backwards and painting
          // the same cell twice do not change the effective coverage.
          const strips=[0,0];
          let length=0;
          for(let j=0;j<60;j++){
            const x=61+6*j;
            for(let i=1;i<points.length;i++){
              const [p,h]=points[i-1],[q,k]=points[i];
              if(p===q||x<min(p,q)||x>max(p,q))continue;
              if(h+(k-h)*(x-p)/(q-p)<144)continue;
              strips[j<30?0:1]|=1<<(j%30);
              length++;
              break;
            }
          }
          return [a,length,0,...strips];
        });
        if((!lanes.length||old)&&!u.prior[0][2])
          u.legacy("brake","直線の制動開始点",x=>[a,snap((418-x)/6,0,60),0,-1]);
        if(tested){
          for(const [x,D,sign,c] of [[106,d1,1,blue],[367,d2,-1,gold]]){
            L(x-59,204,x+59,204,steel,2);
            L(x,195,x,213,dim,2);
            // Positive reserve points into the turn. Its direction
            // in the plan view reverses on the other side of the track.
            if(abs(D)<.1)C(x,204,5,mint);
            else A(x,204,x+sign*trim(7*D,-55,55),204,c,3);
            W(x,226,sign===1?"Δa₁":"Δa₂",c,15);
          }
        }
        W(241,207,tested?n(exit)+" m/s":"? m/s",gold);
        u.btn("drive","試走",tested?null:()=>[a,b,1,...lanes]);
        const oldNote=old?"以前の課題は二つの進入速度だけを調べます。"+" · ":"";
        const coverage="制動帯"+" "+b+" m · "+"前半"+" "+first+" m";
        const result=tested?"Δa₁ = "+n(d1,3)+" · Δa₂ = "+n(d2,3)+" m/s² · "+coverage:coverage;
        const hint=!tested?"ペンを破線より下に置き、制動する区間を道に沿って塗ります。破線より上に上げると区間を飛ばせます。描き直すと前の帯を置き換えます。":
          !even?"制動帯が後半に偏っています。減速度は同じなので、1 m ごとに失う運動エネルギーは前半も後半も同じです。":
          "下の指針が内向きなら傾斜による向心加速度が大きすぎ、外向きなら車が速すぎます。前回の急カーブの速さを緩いカーブにも使えますか。";
        return [!!tested&&even&&abs(d1)<.1&&abs(d2)<.1,oldNote+result,hint];
      }
      const pace=tested||14,carry=(p,q)=>tested?[p,q,pace]:[p,q];
      const err=(z,r)=>g*Math.tan(rad(z))-pace**2/r;
      L(157,22,277,22,steel,4);
      for(let i=0;i<4;i++)L(157+40*i,16,157+40*i,28,dim,1.5);
      u.drag("pace","試走速度",157+40*(pace-12),22,x=>[a,b,snap(12+(x-157)/40,12,15)],pace+" m/s");
      W(222,52,pace+" m/s",violet);
      [a,b].forEach((z,i)=>{
        const x=32+234*i,r=i?20:40,p=ramp(z,185,x,192);
        for(const d of [-1,1])C(...p(78+19*d,6),6,bg,dim);
        P([p(48,11),p(108,11),p(102,28),p(54,28)],mint,2,steel,true);
        P([p(57,28),p(64,39),p(92,39),p(99,28)],blue,1.5,"#203957",true);
        A(...p(78,24),...p(78,80),gold);
        path(22,t=>[x+185*cos(rad(5+53*t)),192-185*sin(rad(5+53*t))],dim,1);
        for(let j=1;j<6;j++)L(x+185*cos(rad(10*j)),192-185*sin(rad(10*j)),x+192*cos(rad(10*j)),192-192*sin(rad(10*j)),dim,1);
        W(x+144,216,z+"°");
        W(x+67,22,r+" m",blue);
        u.drag(i?"tight":"broad",i?"急カーブ外縁":"緩いカーブ外縁",...p(185),(q,y)=>{
          const d=snap(Math.atan2(192-y,q-x)*180/pi,5,58);return i?carry(a,d):carry(d,b);
        },z+"°");
      });
      return [abs(err(a,40))<.1&&abs(err(b,20))<.1,pace+" m/s · Δa₁ = "+n(err(a,40),3)+" · Δa₂ = "+n(err(b,20),3)+" m/s²","負は水平成分の不足、正は曲がり過ぎを表す。角度を別々に合わせよう。"];
    });

  // Once the driving torque is switched off, this is the lateral
  // reaction ON the bearing. Y follows the top view (down the page).
  function bearingAt(X,Y,I,phase){
    const a=rad(phase),x=X*cos(a)+Y*sin(a),y=Y*cos(a)-X*sin(a);
    const w=18/I;
    return {x,y,fx:x*w*w,fy:-y*w*w};
  }
  kit.studio.bearingAt=bearingAt;
  lab("rotation-dynamics","偏ったはずみ車と 2 本の可動アーム",
    "横溝にあるおもりは真ちゅうの筒をかぶせて 2 kg にしました。溝に沿って動かし、1 kg のおもりをドラッグして半径と向きを調節します。はずみ車の重心を軸上に合わせ、静止状態から 9 N·m のトルクを 2 秒間加えた後の角速度を 2.5～2.7 rad/s にしてください。",
    "釣り合いには質量と半径の積、慣性モーメントには質量と半径の 2 乗の積が関係します。両方のアームを同じ割合で伸ばすと、釣り合いを保ったまま角加速度が小さくなります。",
    [0],[["sleeve",121,120],["arm",229,120],["spin"]],([m,r,s=2,d=0,f=0],u)=>{
      if(u.final){
        // The horizontal slider carries the extra sleeve. The hinged arm
        // can sweep over the opposite semicircle as well as change radius.
        const sign=m&1?-1:1,a=rad(d),cx=157,cy=120;
        const X=sign*(2*r-s*cos(a)),Y=s*sin(a),I=1+2*r*r+s*s,w=18/I;
        const quiet=hypot(X,Y)<.001,fast=w>=2.5&&w<=2.7;
        const x=cx+36*r*sign,p=cx-36*s*sign*cos(a),q=cy+36*s*sin(a);
        C(cx,cy,105,steel,dim,2);C(cx,cy,100,bg,dim,1.4);
        for(let j=1;j<=5;j++)C(cx,cy,18*j,"none",steel,1);
        for(let i=-6;i<=6;i++){
          const b=rad(15*i),X=-sign*cos(b),Y=sin(b);
          L(cx+93*X,cy+93*Y,cx+100*X,cy+100*Y,dim,i%3?1.2:2.6);
        }
        for(const [dx,dy,c] of [[sign,0,gold],[-sign*cos(a),sin(a),mint]]){
          L(cx,cy,cx+94*dx,cy+94*dy,steel,14);
          L(cx,cy,cx+94*dx,cy+94*dy,c,2);
          for(let j=3;j<=10;j++)C(cx+9*j*dx,cy+9*j*dy,2.6,bg,dim,1);
        }
        C(cx,cy,9,dim,bg);C(cx,cy,4,bg);
        C(x,cy,17,steel,gold,3);C(x,cy,12,gold);
        C(p,q,13,mint,bg);
        u.drag("sleeve","真ちゅうの筒",x,cy,X=>{
          const q=snap(sign*(X-cx)/9,3,10)/4;
          return [m,q,s,d,q===r?f:0];
        },r+" m");
        u.drag("arm","回転・伸縮アーム",p,q,(x,y)=>{
          const dx=max(0,-sign*(x-cx)),dy=y-cy;
          const R=snap(hypot(dx,dy)/9,3,10)/4,D=15*snap(Math.atan2(dy,dx)*12/pi,-6,6);
          return [m,r,R,D,R===s&&D===d?f:0];
        },s+" m · "+d+"°");
        W(366,24,"2 kg · "+r+" m",gold);W(366,51,"1 kg · "+s+" m",mint);
        R(285,72,164,78,steel,dim,6);C(327,111,30,bg,dim,1);
        L(303,111,351,111,dim,1);L(327,87,327,135,dim,1);
        if(quiet)C(327,111,5,mint);else A(327,111,327+5*X,111+5*Y,red,2.5);
        W(403,94,"I",dim);W(403,122,n(I,3),ink);
        R(283,169,62,45,steel,f?mint:dim,5);W(393,178,"2 s",dim);
        W(395,207,f?n(w)+" rad/s":"—",f&&fast?mint:gold,15);
        u.tap("spin","2 秒間通電",314,191,()=>[m,r,s,d,1]);
        return [!!f&&quiet&&fast,
          "Σmr = ("+n(X)+", "+n(-Y)+") kg·m · I = "+n(I,3)+" kg·m² · ω = "+(f?n(w)+" rad/s":"—"),
          !quiet?"赤い矢印は重心が偏っている向きを示します。縦横両方のずれをなくすには、アームをどの向きにすればよいでしょうか。":
          !f?"両方のアームが釣り合いました。2 秒間通電し、この半径の組み合わせでの角速度を測ります。":
          "釣り合っていても、目標の角速度になるとは限りません。半径の比を保ったまま、軸からの距離を変えます。"];
      }
      const scope=u.phase===1&&r!=null;
      if(u.phase===1&&!scope)u.archive?.("おもり 2 個で慣性モーメントを 9 kg·m² にしながら、重心は軸からずらしてみよう。",null,"両方とも外側でも、バランスが取れるとは限らない。質量モーメントの両成分を見よう。");
      let I=1,X=0,Y=0,k=0;
      C(171,120,104,"#17324a",dim);C(171,120,90,"none",steel,6);
      for(let j=0;j<8;j++){
        const a=j*pi/4;
        L(171+12*cos(a),120+12*sin(a),171+88*cos(a),120+88*sin(a),steel,6);
        if(j%2){C(171+96*cos(a),120+96*sin(a),5,bg,dim,1);C(171+96*cos(a),120+96*sin(a),2,dim)}
      }
      C(171,120,46,"none",dim);C(171,120,19,bg,dim);C(171,120,9,gold);
      const holes=[[-2,0],[-1,0],[1,0],[2,0],[0,2],[0,-2]];
      holes.forEach(([x,y],i)=>{
        const a=171+x*46,b=120+y*46,t=!!(m&1<<i);
        if(t){X+=x;Y+=y;I+=x*x+y*y;k++}
        C(a,b,17,t?mint:bg,t?mint:dim);
        if(t)C(a,b,8,bg,gold);
        else C(a,b,12,"none",steel,1);
        const click=["outerL","innerL","innerR","outerR","base","top"][i],label="("+x+", "+-y+")";
        if(scope){
          u.tap("peg"+i,label,a,b,()=>[m^1<<i,r]);
          u.legacy(click,label,()=>[m^1<<i],"tap");
        }else u.tap(click,label,a,b,()=>[m^1<<i]);
      });
      if(X||Y)A(171,120,171+12*X,120+12*Y,red);
      if(scope){
        const at=(angle,d=55)=>[372+d*cos(rad(angle)),123-d*sin(rad(angle))];
        const {x,y,fx,fy}=bearingAt(X,Y,I,r);
        W(372,22,k+" / 2 · I = "+I,ink,16);
        W(372,45,"φ = "+r+"°",gold,16);
        C(372,123,56,steel,dim);
        for(let j=0;j<24;j++)L(...at(j*15,49),...at(j*15),dim,j%3?1:2.4);
        L(330,123,414,123,blue,1.8);L(372,81,372,165,dim,1.4,true);
        W(454,123,"x",blue,15);
        if(X||Y)A(372,123,372+11*x,123+11*y,red,3);else C(372,123,5,mint);
        L(...at(r,44),...at(r,61),gold,4);
        W(373,205,"Fₓ = "+n(fx)+" N",abs(fx)<1e-8?mint:blue);
        u.drag("phase","軸受のストロボ位相",...at(r),(x,y)=>{
          const b=Math.atan2(123-y,x-372);
          return [m,15*(round((b<0?b+tau:b)*12/pi)%24)];
        },r+"°");
        return [false,"I = "+I+" kg·m² · ω = "+n(18/I)+" rad/s · F = ("+n(fx)+", "+n(fy)+") N",
          "左は取り付け位置、右はφだけ回転したときに重い側が向く方向です。赤い矢印を縦に向けます。左右の力がなくても、他の方向はどうですか。"];
      }
      W(374,62,k+" / 2");W(374,119,"I = "+I);W(374,179,"Σmr = ("+X+", "+-Y+")",X||Y?red:mint);
      return [k===2&&!X&&!Y&&near(18/I,2),"I = "+I+" kg·m² · ω = "+n(18/I)+" rad/s","光る輪がおもりだ。２個の質量モーメントの和がゼロか確認してから角速度を確かめよう。"];
    });

  lab("cavendish-balance","向きを替えて微小なねじれを測る",
    "鏡が1 μrad回ると光は2 μrad向きを変えます。左の受光器を動かし、鏡面からスクリーンまでの垂直距離Lを選びます。下の角度目盛でゼロ点を決め、両側の光点が通る最小のスリット半幅に調整します。",
    "大球の入れ替えで重力のモーメントは逆転するが、ゼロ点のずれは変わらない。平均がずれで、差の半分が重力信号になる。",
    [1,0,0],[["slot",452,86],["baseline",130,115],["tare",267,188],["slot",452,58]],([d,m,v,w=9,D=1.5],u)=>{
      const q=2+d*7;
      // Plan view. Reflected and incident rays are indistinguishable
      // at this scale. Draw a separate, calibrated angular ruler below.
      const L0=55+30*D,x0=130-30*D*Math.tan(14e-6*d);
      const dx=71*cos(d*7e-6),dy=71*sin(d*7e-6);
      for(const j of [-1,1]){
        L(130+71*j,23,130+71*j,87,steel,6);
        C(130+71*j,55+32*j*d,17,steel,blue);
        C(130+dx*j,55+dy*j,8,gold);
      }
      L(130-dx,55-dy,130+dx,55+dy,ink,2.6);
      W(130,20,"L = "+D+" m",gold,16);
      R(115,48,30,11,steel,dim);
      L(114,59,146,59,blue,3);
      L(130,59,x0,L0,red,2);
      L(108,76,108,139,steel,4);
      for(let j=0;j<4;j++)L(97,85+15*j,112,85+15*j,dim,1.7);
      R(107,L0-6,47,14,steel,gold,3);
      C(x0,L0,4,red);
      const active=u.final&&u.prior.length;
      if(active)W(211,132,"Δx = "+28*D+" μm",ink,15);
      else C(240+13.5*q,182,4,red);
      R(292,18,132,78,bg,dim);W(358,36,u.final?"+9 / −5 μrad":"拡大表示",dim,14);
      W(341,69,q+" μrad",gold,17);
      if(u.final&&u.prior.length){
        // D is normal to the nominal mirror plane. A change in
        // separation rescales the slit, never the measured angles.
        const signal=w/(2*D),x=240+13.5*v;
        L(452,26,452,158,dim,3);
        for(let j=3;j<=36;j++)L(j%3?448:441,170-4*j,452,170-4*j,dim,1.4);
        W(358,112,2*D+" μm/μrad",dim,15);W(358,138,"±"+w+" μm",violet);
        u.drag("baseline","反射光の受光器",130,L0,(_,y)=>[d,m,v,w,snap((y-55)/15,2,5)/2],D+" m");
        u.drag("slot","スリットの半幅",452,170-4*w,(_,y)=>[d,m,v,snap((170-y)/4,3,36),D],"±"+w+" μm");
        u.drag("tare","スリット中心のゼロ点",x,188,X=>[d,m,snap((X-240)/13.5,-12,12),w,D],v+" μrad");
        // The earlier double cursor's opening was mechanically fixed
        // to the observed half-signal. Retain that physical setting on replay.
        u.legacy("zero","ねじれ角のカーソル",X=>[d,m,snap((X-240)/13.5,-12,12),3*u.prior[0][2]]);
        L(max(7,x-13.5*signal),170,min(473,x+13.5*signal),170,dim,1.6);
        L(x,170,x,197,gold,2);
        for(const side of [9,-5]){
          const hit=abs(side-v)<=signal+1e-8;
          C(240+13.5*side,184,5.2,hit?mint:bg,hit?mint:red,2.2);
        }
        for(const j of [-1,1]){
          const c=j>0?mint:blue,X=x+j*13.5*signal;
          if(X<9||X>471){
            A(240+200*j,170,240+226*j,170,red);continue;
          }
          C(X,170,6,bg,c,2);L(X,176,X,194,c,1.4,true);
        }
      }
      if(m&1)L(351.5,189,371.5,189,mint,2);
      if(m&2)L(162.5,189,182.5,189,blue,2);
      if(!u.final){W(360,113,m&1?"+9 μrad":"—",mint);W(360,141,m&2?"−5 μrad":"—",blue)}
      marks(78,402,201,12,i=>2*i-12);
      u.tap("flip","大球を入れ替える",201,55+32*d,()=>active?[-d,m,v,w,D]:[-d,m,v]);
      if(active)u.legacy("log","平衡値を記録",()=>[d,m,v,w,D],"tap");
      else u.tap("log","平衡値を記録",406,69,()=>[d,m|(d===1?1:2),v]);
      if(!u.final)u.drag("zero","ねじれ角のカーソル",240+13.5*v,188,x=>[d,m,snap((x-240)/13.5,-12,12)],v+" μrad");
      const log=(m&1?"+9":"—")+" / "+(m&2?"−5":"—");
      const pass=w>=max(abs(v-9),abs(v+5))*2*D;
      return [m===3&&v===2&&w===14*D,
        "θ = "+q+" μrad · "+log+" μrad · θ* = "+v+" μrad"+(active?" · "+D+" m · ±"+w+" μm":""),
        active?(pass?"両方の光点が通りました。さらに狭めると、両方とも同時に遮られますか。":v===2?"緑の点は光が通り、赤い輪は遮られる印です。Lをmで表すと、鏡が1 μrad回るたびに光点は約2L μm移動します。":"2つの読みの中点がゼロ点のずれです。下は鏡の角度、右の開口はμmです。受光器を近づけたり遠ざけたりしたとき、変わらないのはどちらですか。"):"入れ替えで重力によるねじれは逆になる。装置のずれも逆になるだろうか。"];
    });

  lab("kepler-orbits","彗星の二つの観測点",
    "太陽を動かし、両端の速さの差をその和で割った値を前回の 2 倍にします。A は近日点から撮影しています。B は遠日点から上半分をなぞって撮り直し、露光時間を A の ±8 % 以内にします。指を戻しても露光した部分は消えません。",
    "周期は軌道長半径で決まります。同じ時間なら、近日点付近では遠日点付近より長い弧を進みますが、太陽と彗星を結ぶ線分が掃く面積は同じです。",
    [1,4],[["focus",182,120],["shutter",330,102,323,85,313,69,306,62]],([p,q,deg=90,pen],u)=>{
      if(u.final){
        // E is eccentric anomaly. Equal swept areas are equal increments
        // of E − e sin E, including for sectors crossing the aphelion.
        const a=4,b=sqrt(p*q),e=(q-p)/8,f=132+25*p,phi=rad(deg);
        const point=E=>[232-100*cos(E),120+25*b*sin(E)];
        const M=pi/2-e,B=phi+e*sin(phi),area=v=>n(a*b*v/2);
        const v=pi*sqrt(q/p),w=pi*sqrt(p/q);
        // Keep the measured major axis fixed while moving the focus.
        const [p0,q0]=u.prior[0],b0=sqrt(p0*q0);
        if(p!==p0){
          path(72,t=>[232-100*cos(tau*t),120+25*b0*sin(tau*t)],steel,1.2);
          C(132+25*p0,120,4,"none",dim,1.5);
        }
        for(const [start,span,c,fill] of [[0,pi/2,gold,"#463d2d"],[pi,phi,mint,"#133e43"]]){
          const arc=Array.from({length:41},(_,j)=>point(start+span*j/40));
          P([[f,120],...arc],c,1.5,fill,true);
          // Constant mean anomaly, not constant polar angle, gives
          // equal time and equal area. Keep the last fraction unrounded.
          const elapsed=start===0?M:B;
          for(let j=1;j*tau/24<elapsed-1e-8;j++){
            const mean=start+j*tau/24;
            let E=mean;
            for(let r=0;r<8;r++)E-=(E-e*sin(E)-mean)/(1-e*cos(E));
            if(j===1){
              const edge=Array.from({length:13},(_,i)=>point(start+(E-start)*i/12));
              P([[f,120],...edge],"none",0,start===0?"#73542a":"#205e5d",true);
            }
            L(f,120,...point(E),c,j===1?2.4:1.25);
            C(...point(E),3.3,ink,bg,1);
          }
          P(arc,c,5);
        }
        path(96,t=>point(tau*t),blue,1.7);
        orbitDots(232,100,b*25,e,24);
        L(132,120,332,120,dim,1,true);
        C(f,120,15,gold,bg);sun(f);
        const end=point(pi+phi);
        C(...point(pi/2),6,gold,bg);
        C(...end,8,mint,bg);
        // A hollow cursor follows a return stroke. The exposed area
        // and the filled stop remain at the furthest point on this film.
        const returned=pen!=null&&pen<deg;
        if(returned)C(...point(pi+rad(pen)),5.8,bg,ink,2.4);
        L(118,120,132,120,gold,1.6);L(332,120,346,120,mint,1.6);
        A(118,120,118,120+10*v,gold,3);A(346,120,346,120-10*w,mint,3);
        C(332,120,7,bg,mint,2.4);
        // These are angles at the Sun, not the eccentric anomaly
        // used internally to parameterize the ellipse.
        const sweep=[Math.atan2(b,-a*e),Math.atan2(b*sin(phi),a*(cos(phi)+e))];
        for(const [i,X,c] of [[0,63,gold],[1,408,mint]]){
          W(X,50,i?"B":"A",c,20);
          W(X,79,(i?q:p)+" AU",ink,15);
          W(X,108,n(i?w:v)+" AU/yr",c,15);
          W(X,151,area(i?B:M)+" AU²",c,16);
          W(X,182,n(4*(i?B:M)/pi)+" yr",ink,15);
          W(X,210,"∠ "+n(sweep[i]*180/pi,1)+"°",dim,15);
        }
        u.drag("focus","太陽の焦点",f,120,x=>{
          const z=snap((x-132)/6.25,4,16);return [z/4,8-z/4,deg];
        },"rₚ = "+p+" AU");
        u.detents("focus",(x,y)=>hypot(x-trim(x,157,232),y-120)<=36?[round(x),120]:[round(f),120]);
        // An exposure always starts at aphelion. Light already on
        // the plate cannot be erased by moving backwards. Releasing
        // and starting another stroke opens a fresh plate.
        u.trace("shutter","遠日点から露光",332,120,points=>{
          let furthest=0,cursor=0;
          for(let i=1;i<points.length;i++){
            const [x,y]=points[i];
            const a=Math.atan2(max(0,120-y)/(25*b),(x-232)/100);
            const d=3*snap(a*60/pi,4,48),[X,Y]=point(pi+rad(d));
            // A single terminal point is a complete old recording
            // and is also how a keyboard can place a stop directly.
            if(points.length===2||hypot(x-X,y-Y)<=36){
              cursor=d;furthest=max(furthest,d);
            }
          }
          return cursor<furthest?[p,q,furthest,cursor]:[p,q,furthest||deg];
        });

        // vₚ rₚ = vₐ rₐ, so the relative speed difference equals c/a.
        // V11's only valid first orbit (3, 5) still gives vₚ/vₐ = 3.
        const prior=(q0-p0)/(q0+p0),contrast=(v-w)/(v+w);
        const match=near(B/M,1,.08),speed=near(contrast,2*prior);
        return [speed&&match,"前回"+" Δv/Σv = "+prior+" · vₚ/vₐ = "+n(q/p)+" · A = "+area(M)+" AU² · B = "+area(B)+" AU² · Δt(B) / Δt(A) = "+n(B/M,3)+
          (returned?" · 指を戻しても露光した部分は消えません。右端から撮り直せます。":""),
          !speed?"両端で距離と速さの積は等しくなります。距離の差を和で割ると、速さから求めた値とどんな関係になりますか。":
          match?"明るい 2 つの小さな扇形はそれぞれ 3 分の 1 年に相当します。掃いた面積が同じなのに弧の長さが違うのはなぜでしょう。":
          B>M?"B の露光時間が長すぎます。右端からもう一度なぞり、早めに止めましょう。1 目盛りは 3 分の 1 年です。両端で目盛りの数は近いですか。":
          "軌道の上半分に沿って緑の露光区間を延ばします。太陽と隣り合う白い点を結んだ 1 区間は 3 分の 1 年です。"];
      }
      const a=(p+q)/2,b=sqrt(p*q),x=156+11*(q-p),T=a**1.5;
      path(90,t=>[x+22*a*cos(tau*t),120+22*b*sin(tau*t)],blue,2);
      orbitDots(x,a*22,b*22,(q-p)/(q+p),24);
      L(156-p*22,120,156+q*22,120,dim,1,true);sun(156);
      W(max(41,156-p*22-31),157,p+" AU",ink,15);W(min(338,156+q*22+31),196,q+" AU",ink,15);
      W(402,87,"a = "+a,ink);W(402,114,n(T)+" yr",gold);
      let lengths="";
      const peri=x=>[snap((156-x)/11,2,6)/2,q,-1],apo=x=>[p,snap((x-156)/11,7,16)/2,-1];
      if(deg===-1){
        u.drag("peri","近日点",156-p*22,120,peri);u.drag("apo","遠日点",156+q*22,120,apo);
      }else{
        u.legacy("peri","近日点",peri);u.legacy("apo","遠日点",apo);
        const pencil=pen??90,c=(q-p)/2,pin=156+44*c,theta=rad(pencil);
        const px=x+22*a*cos(theta),py=120-22*b*sin(theta);
        const left=n(a+c*cos(theta)),right=n(2*a-left);
        L(156,120,px,py,gold,2.4);L(pin,120,px,py,mint,2.4);
        C(pin,120,6,violet,ink);C(px,py,6,gold);
        W(403,29,"ℓ₁ = "+left+" AU",gold,15);
        W(403,53,"ℓ₂ = "+right+" AU",mint,15);
        lengths=" · ℓ₁ + ℓ₂ = "+left+" + "+right+" AU";
        W(404,141,"2a = "+2*a,gold,16);W(404,170,"2c = "+2*c,violet,16);
        // String length between tacks over the pencil is 2a. Moving
        // a tack alone keeps that length, not the semiminor axis.
        const last=min(6,Math.floor((a-1)*2));
        u.drag("tack","第 2 焦点のピン",pin,120,X=>{
          const next=snap((X-156)/22,1,last)/2;
          return [a-next,a+next,90,pencil];
        },"2c = "+2*c+" AU");
        u.detents("tack",(x,y)=>hypot(x-trim(x,178,156+22*last),y-120)<=36?[round(x),120]:[round(pin),120]);
        // The stylus can move along an arc at constant length or draw
        // more cord. Measure both legs, then project onto the snapped
        // ellipse. The short stops at either end keep the tacks clear.
        const tension=(X,Y)=>{
          const dx=(X-x)/22,dy=max(0,120-Y)/22;
          const sum=hypot(dx+c,dy)+hypot(dx-c,dy);
          const next=snap(2*sum,4*max(2,c+1),18)/4;
          const angle=Math.atan2(dy/sqrt(next*next-c*c),dx/next);
          return [next-c,next+c,90,3*snap(angle*60/pi,14,46)];
        };
        u.drag("string","楕円の糸を張る",px,py,tension,"2a = "+2*a+" AU");
        u.detents("string",(X,Y)=>{
          const [l,r,,d]=tension(X,Y),z=rad(d);
          const dist=hypot(X-x-11*(l+r)*cos(z),Y-120+22*sqrt(l*r)*sin(z));
          return dist<=36?[round(X),round(Y)]:[round(px),round(py)];
        });
      }
      return [false,"rₚ = "+p+" AU · rₐ = "+q+" AU · T = "+n(T)+" yr · vₚ / vₐ = "+n(q/p)+" · Δv/Σv = "+n((q-p)/(q+p),3)+lengths,"距離の和が周期に関係し、距離の比が両端の速さの比を変える。"];
    });

  lab("satellite-orbit","２回の噴射で軌道変更",
    "前回の軌道は微調整して円にしました。2 回分の加速の合計を 0.400 km/s 以内にして、新軌道全体を地心距離 13900～14100 km に収めます。飛行予測後、2 色の帯の境界を動かせば合計を変えずに配分し直せます。",
    "１回目の加速で遠地点が上がる。そこでの２回目の加速は、反対側の地心距離を変える。加速しすぎると、元の遠地点が近地点に変わる。",
    [.7,.6,0],[["kick",290,85],["coast"],["round",326,175],["splitBurn",337,121]],([p,q,at],u)=>{
      const {start:r,far:R1,opposite,a,error,fuel,inside}=flight(u,p,q);
      const k=.00555,x=119+(R1-r)*k/2,target=u.final?14000:12100;
      C(119,120,target*k,"none",steel,5);
      C(119,120,k*r,"none",blue);C(119,120,27,steel,blue);
      L(92,120,146,120,blue,1);
      path(32,t=>[119+11*cos(t*tau),120+27*sin(t*tau)],dim,1);
      path(72,t=>[x+a*k*cos(tau*t),120+sqrt(r*R1)*k*sin(tau*t)],gold);
      W(119,14,"rₐ = "+n(R1,0)+" km",gold,15);
      if(at){
        // The two conics share one focus AND the burn point. Keeping
        // both distances visible makes an overshoot distinguishable.
        const center=119+(R1-opposite)*k/2;
        path(96,t=>[center+(R1+opposite)*k/2*cos(tau*t),120+sqrt(opposite*R1)*k*sin(tau*t)],mint,2.6);
        C(119-opposite*k,120,4,mint,ink,1);
        W(119,226,"r′ = "+n(opposite,0)+" km",mint,15);
      }
      orbitDots(x,a*k,sqrt(r*R1)*k,(R1-r)/(R1+r),10,true);
      const X=at?119+R1*k:119-r*k;
      for(const d of [-1,1]){
        const y=120+12*d;
        L(X,120,X,y,dim,1.8);R(X-8,y-4,16,8,steel,blue,1);
        for(const s of [-1,1])L(X+s*3,y-4,X+s*3,y+4,blue,1);
      }
      R(X-6,114,12,12,gold,ink,2);
      A(X+10,120,X+10,120+(at?1:-1)*(14+(at?q:p)*24),at?mint:gold,2);
      u.btn("coast","惰性飛行と２回目の噴射予測",at?null:()=>[p,q,1]);
      [p,q].forEach((v,i)=>{
        if(i&&!at)return;
        const y=85+i*90;
        L(248,y,428,y,dim,4);
        for(let j=0;j<=30;j++)L(248+6*j,y+5,248+6*j,y+(j%5?9:16),dim,1.5);W(338,i&&u.final?151:y-35,"Δv"+(i+1)+" = "+v+" km/s",i?mint:gold);
        const low=u.final ? .1 : .6,step=u.final ? .005 : .01,stride=3;
        u.drag(i?"round":"kick",i?"遠地点で加速":"近地点で加速",248+stride*(v-low)/step,y,x=>{
          const z=n(low+snap((x-248)/stride,0,180/stride)*step,3);
          return i?[p,z,1]:[z,low,0];
        },v+" km/s");
      });
      if(u.final&&at){
        // A planning slider reallocates a fixed Δv budget, not propellant
        // mass. Recompute both impulses and the coast from the start.
        const units=round(200*fuel),lo=max(20,units-80),hi=min(80,units-20);
        const X=j=>224+220*j/units,divider=X(round(200*p));
        R(224,116,divider-224,10,gold);R(divider,116,444-divider,10,mint);
        for(const j of [lo,hi])L(X(j),110,X(j),132,ink,1.6);
        if(lo<hi)u.drag("splitBurn","加速の合計を保って再配分",divider,121,x=>{
          const first=snap((x-224)*units/220,lo,hi);
          return [first/200,(units-first)/200,1];
        });
      }
      const status=!at?"Δv₁ = "+p+" km/s":u.final?
        "ΣΔv = "+fuel+" km/s"+(fuel>.4?" · 予算超過":""):"Δ = "+n(error,4)+" km/s";
      if(at)W(340,214,status,u.final&&fuel>.4?red:ink,14);
      const burn="Δv = "+p+(at?" + "+q:"")+" km/s";
      const radius="rₐ = "+n(R1,1)+" km"+(at?" · r′ = "+n(opposite,1)+" km":"");
      const hint=!at?"まず金色の遷移軌道を見よう。１回目の加速で決まる遠地点は、新しい軌道上にもある。":
        fuel>.4?"２回の加速の合計が上限を超えた。少し抑えて、両端の距離が条件を満たす組み合わせを探そう。":
        abs(R1-14000)>100&&fuel>.2?
        "2 色の帯は加速の配分だけを変えます。どちらの地心距離が最初の加速で決まりますか。":
        "緑の線は２回目の加速後の軌道だ。噴射位置と反対側の地心距離を比べよう。どちらが範囲から外れているかな。";
      return [at===1&&inside&&fuel<=.4,radius+" · "+(at?burn+" · ":"")+status,hint];
    });

  lab("conical-pendulum","回転ブランコを光の輪に合わせる",
    "回転を 4 rad/s に変えます。支点を上下し、椅子を引いて糸の長さを変えよう。離すと椅子は安定して回る高さに戻ります。もとの支点から下へ 0.8 m、半径 0.6 m の金の輪に合わせます。高さと半径の誤差はそれぞれ 0.02 m 以内です。",
    "安定回転時の鉛直の高さは重力加速度と角速度で決まる。糸の長さから半径が求まる。",
    [.8,2.5],[["anchor",172,71],["seat",256,156]],(state,u)=>{
      const [l,w,adjusted,before,rate]=state;
      const former=!u.final&&adjusted==null&&(l!==.8||w!==2.5);
      if(former)u.archive?.("糸を 1.2 m にし、座席が輪と同じ高さで回るようにしよう。なぜまだ輪と合わない？",null,"角速度でつり点からの高さが変わる。糸の長さを一定にして座席と輪の半径を比べよう。");
      const k=adjusted??0;
      const mast=(Y)=>{
        L(120,15,226,15,steel,6);L(172,15,172,Y,dim,4);
        R(157,Y-14,30,14,steel,dim,2);C(172,Y,6,gold);
      };
      const chair=(x,y)=>{
        R(x-12,y-6,24,12,steel,mint,3);R(x+4,y-16,8,16,steel,mint,2);
        C(x-5,y,3,gold);
      };
      if(u.final){
        const h=g/w**2,r=sqrt(l*l-h*h),p=44+140*k,y=p+140*h,x=172+140*r;
        L(172,17,172,100,dim,6);mast(p);
        for(let i=0;i<=25;i++)L(381,52+6.4*i,i%5?386:394,52+6.4*i,dim,1);L(120,44,226,44,dim,1,true);
        const [last,,,shot]=u.prior[0]??[];
        for(const R of shot?[last,shot].map(L=>sqrt(max(0,L*L-.64))):[sqrt(.8)]){
          path(48,t=>[172+140*R*cos(t*tau),156+25*R*sin(t*tau)],dim,1);
        }
        path(48,t=>[172+84*cos(t*tau),156+15*sin(t*tau)],gold,3);
        path(48,t=>[172+140*r*cos(t*tau),y+25*r*sin(t*tau)],blue);
        L(172,p,172,y,dim,1,true);L(172,y,x,y,dim,1,true);L(172,p,x,y,ink,3);chair(x,y);
        W(65,36,w+" rad/s");W(65,85,(k>0?"+":"")+k+" m",blue);
        W(395,25,l+" m");L(395,52,395,212,dim,4);
        u.drag("anchor","支点を上下",172,p,(_,q)=>[l,w,snap((q-44)/1.4,-18,35)/100]);
        const tick=52+320*(l-.7);
        L(373,tick,410,tick,blue,3);C(395,tick,5,gold,bg,1);
        W(433,52,"0.7",dim,14);W(433,212,"1.2",dim,14);
        // Pulling the chair specifies the cable length, not two free
        // coordinates. Under rotation the drop is fixed by g / ω².
        u.drag("seat","椅子を引いて長さを変える",x,y,(X,Y)=>[snap(hypot(X-172,Y-p)/1.4,70,120)/100,w,k]);
        u.legacy("cable","ひもの長さを微調整",(_,q)=>[snap((q-52)/3.2+70,70,120)/100,w,k]);
        return [near(r,.6,.02)&&near(k+h,.8,.02),"h₀ = "+n(k+h,3)+" m · r = "+n(r)+" m · L = "+l+" m",
          "破線から下向きが正です。角速度を固定してひもの長さを変えると、座席の高さは変わるでしょうか。"];
      }
      const h=min(l,g/w**2),r=sqrt(max(0,l*l-h*h)),x=172+120*r,y=44+120*h;
      const H=before?min(before,g/rate**2):0,R0=before?sqrt(max(0,before**2-H**2)):0;
      if(before){
        const cx=172+120*R0,cy=44+120*H;
        if(R0)path(48,t=>[172+120*R0*cos(t*tau),cy+24*R0*sin(t*tau)],dim,1.75);
        L(172,44,cx,cy,dim,1.6,true);
        C(cx,cy,7,"none",ink,1.5);
      }
      path(40,t=>[172+72*cos(t*tau),140+14*sin(t*tau)],gold);
      path(40,t=>[172+120*r*cos(t*tau),y+24*r*sin(t*tau)],blue);
      L(172,44,172,y,dim,1,true);L(172,44,x,y,ink,3);mast(44);chair(x,y);
      W(390,18,w+" rad/s",ink);
      const knob=t=>[390+43*sin(t),84-43*cos(t)],theta=(w-3.75)*1.8;
      C(390,84,43,steel,dim);C(390,84,8,bg,dim);
      for(let j=0;j<=25;j++){
        const a=-2.25+.18*j;
        L(390+(j%5?39:32)*sin(a),84-(j%5?39:32)*cos(a),...knob(a),dim,1.7);
      }
      L(390,84,...knob(theta),gold,3.5);
      W(391,151,"L = "+l+" m",ink);
      W(391,183,"h = "+n(h)+" m",blue,16);W(391,209,"r = "+n(r)+" m",blue,16);
      L(26,140,172,140,gold,1.2,true);L(26,y,172,y,blue,1.6,true);
      L(172,y,x,y,blue,1.6,true);
      if(before){
        W(92,220,"h₀ = "+n(H)+" m",dim,15);
        W(235,220,"r₀ = "+n(R0)+" m",dim,15);
      }
      // The camera preserves both readings. Changing either control
      // moves only the live image, so either order of measurement works.
      const retain=(L,W)=>L===l&&W===w?state:former?[L,W]:[L,W,0,...(before?[before,rate]:[])];
      u.drag("spin","モーターの回転",...knob(theta),(p,q)=>{
        const j=snap((Math.atan2(p-390,84-q)+2.25)/.18,0,25);
        return retain(l,(25+j)/10);
      });
      u.drag("swing","椅子を引いて長さを変える",x,y,(p,q)=>retain(snap(hypot(p-172,q-44)/6,12,26)/20,w));
      u.tap("photo","軌道を撮影",100,140,()=>[l,w,0,l,w]);
      u.legacy("length","糸の長さ",(_,y)=>[snap((y-150)/16+10,6,13)/10,w]);
      u.legacy("motor","モーターの回転",()=>[l,w>=5?2.5:w+.5],"tap");
      return [near(r,.6,.02)&&near(h,.8,.02),"h = "+n(h)+" m · r = "+n(r)+" m"+(before?" · h₀ = "+n(H)+" m · r₀ = "+n(R0)+" m":""),"回転が遅過ぎると糸は鉛直になる。青は実際の軌道、金は目標だ。"];
    });

  // Checkpoints and carry rules are experiments the student can reproduce.
  kit.studio.inquire("uniform-accel",
    ["静止から出発し、前半と後半で加速します。前半の加速度を大きくして4秒で16 m進め、下の1、2、3秒のどれかを押してその瞬間の位置を記録します。",
     "中点の速度を決め、終速度で全体の面積を調整しよう。測定線の左側の面積がその時点の変位。",[["mid",234,115],["end",404,98],["t3"]],([a,b,t])=>2*a+b===16&&b<2*a&&b>a&&t>=1&&t<=3,()=>[0,0,4,0,0,0,13]]);
  kit.studio.inquire("freefall",
    ["2 球を同時に放し、先に着地した瞬間に止めよう。もう一方はどれだけ落ちた？",
     "放すだけでは時間は進まない。床の印で最初の着地を見よう。",[["high"],["low"],["step"],["step"]],([a,b])=>a===2&&b===2]);
  kit.studio.inquire("projectile",
    ["窓は 10 m 先、高さ 4.5～5.5 m、g＝10 です。まず壁がなければ飛距離 R₀ が 20～22 m になるのに窓の上で壁に当たるように投げてみます。",
     "まず初速度の水平成分と鉛直成分の積から飛距離を合わせます。次に飛距離をほぼ保ちながら、より高い角度で投げてみます。",[["aim",129,83],["shoot"]],([x,y,f])=>f&&x*y>=100&&x*y<=110&&10*y/x-500/x**2>5.5,([a,b])=>[a,b,0]]);
  kit.studio.inquire("relative-motion",
    ["流れは右へ 3 m/s。下の目盛で最初の横ずれを予測し、水に対する速度を選ぼう。中州に向けて真っすぐ進み、予測を当てよう。",
     "真っすぐ横断するとき岸から見た水平速度はゼロ。予測を直すには桟橋に戻ろう。",[["drift",220,224],["hold"]],([l,p,q,z])=>l===1&&p===0&&z===0],
    ["2 区間の横ずれの合計を予測しよう。中州の下流側を通り、後半だけ流れを打ち消して着岸時の予測を当てよう。",
     "下流は右。各区間は 5 秒。後半の横ずれがゼロなら前半の分だけが残る。",[["drift",265,224],["right"],["coast"]],([l,p,q,z])=>l===2&&p>0&&q===p&&z===q,s=>s[4]?[0,0,0,-10,1]:[0,0,0,-10]]);
  kit.studio.inquire("ticker-tape",
    ["0 cm から 0.10 s ごとに打つはずが、0.20 s と 0.40 s の打点が抜けました。カッターを引き下ろし、1～25 cm の複製を所要時間が等しい 2 区間に切り分けます。B を A の下に並べ、始点か終点をそろえてください。",
     "打点から時間を読みます。空白には時刻の印がありません。片端をそろえ、反対側が何 cm はみ出すかを見ます。紫の針で抜けた打点の位置も予想できます。",
     [["snip",174,69],["overlay",288,166]],s=>s[7]===2?tapeCuts(s).joined:s.length===3?!!(s[0]||s[1]):s[0]===1&&s[1]===1,
     s=>[s[0],s[1],.8,s[7]?14:26,29]]);
  kit.studio.inquire("measurement-error",
    ["右のブロック台を上下に動かし、100 mmより短いブロックを選びます。ゼロ点と倍率を変えて、ブロックだけが正しく読めるように両方の比較器を押して測ります。",
     "閉じたときの誤差は長さによりません。倍率が1ポイントずれると、50 mmの読みはどれだけ変わりますか？",[["blocks",462,78],["tare",147,153],["gauge"],["empty"]],([o,k,m,L])=>m===3&&o!==0&&(L==null?k+o===100:L<100&&100*o+L*k===100*L),
     ([o,k,m,L])=>L==null?[2,98,0]:[o,k,0,100]]);
  kit.studio.inquire("terminal-velocity",
    ["荷物は高さ 16 m から 6 m/s で降下し、高さ 12 m で傘を替えるとすぐに新しい終端速度になります。着地時の降下速度が半分になる傘を探します。下の 6 m では風に流されるので、時間とずれを記録します。",
     "抵抗係数を変えて着地速度を比べよう。空気抵抗は速さの 2 乗に比例する。",[["canopy1"],["drop"]],([h,k,f])=>f&&k===2,([h,k])=>[h,k,0]]);
  kit.studio.inquire("motion-sensor",
    ["1 マスは 1 m、音速は 340 m/s。左のソナーだけを使い、横座標が縦座標より大きく、反響に合う格子点を探そう。",
     "音は往復する。横と縦の座標を入れ替えても左端からの距離は変わらない。",[["left"],["target",240,88]],([x,y,m])=>m===1&&x>y&&x*x+y*y===25,([x,y])=>[x,y,-1]]);
  kit.studio.inquire("reaction-time",
    ["模型車の速さは 10 m/s で、位置は車体の中心で測ります。好きな時に合図を出し、停止まで進めます。下のフィルムには合図から 0.5 秒ごとに印が付きます。境界を減速開始点に合わせて反応距離を測ります。",
     "等速なら 0.5 秒で進む距離はどれだけですか。間隔が狭くなる直前の印を探します。",
     [["brake"],["print"],["seam",116,207]],([t,b,j])=>b>=0&&t===b+3&&(j==null?b===0:j===10),
     ([,,j])=>j==null?[0,-1]:[0,-1,2]]);
  kit.studio.inquire("chase-and-meet",
    ["甲は 8 m/s の等速、前方の乙は静止から 2 m/s² で加速する。乙の出発点を変え、甲が追い越す瞬間を撮影し、乙が追い付く 2 回目の出会いも探そう。",
     "どちらの出会いでも位置の差はゼロだが、速度差は逆符号。出発点を変えると写真は消える。",[["blocks",128,89],["clock",212,201],["mark"],["clock",326,201]],([d,t,m])=>m>0&&t>m&&d+t*t===8*t&&2*t>8,([d])=>[d,2,0,0]]);
  kit.studio.inquire("vernier-micrometer",
    ["ノギスを閉じて照合レンズを一組の目盛りに合わせます。右上の 5 倍拡大図で二つの短い線のずれをなくそう。副尺は 1 目盛り 0.1 mm です。まず閉じたときの値を記録します。",
     "副尺のゼロの手前の本尺目盛と、ぴったり重なる副尺目盛を読もう。",[["check"],["main",40,145],["fine",120,197]],([m,a,b])=>m===1&&a===0&&b===2,()=>[1,3,7,0]]);
  kit.studio.inquire("inertia",
    ["各拍で先に速度を変え、1 秒間滑る。最初の 2 拍で 4 m 進み、2 拍目の終わりも右向きに 2 m/s で滑ろう。",
     "手を離した後の矢印を見よう。押さない拍でも速さは消えない。",[["right"],["glide"]],([p,v,t])=>p===4&&v===2&&t===2,s=>[...s,1,6,0,0]]);
  kit.studio.inquire("newton2",
    ["空の台車は 2 kg。左右のシャッターを上げて噴射口を開きます。1 つ開くごとに左側は右へ 4 N、右側は左へ 3 N の力を加えます。両側から噴射し、右向きの加速度を 1 m/s² にしてください。",
     "台車が受ける力は噴射と逆向きです。左右に同じ数の噴射口を開けると、合力はゼロになりますか。開ける数を変えて同じ合力を出せますか。",[["portsR",113,113],["portsL",367,113]],([m,a,b])=>!m&&a>0&&b>0&&8*a-6*b===2,([m,a,b])=>[m,a,b]],
    ["推力を変えずに静止から出発します。空車は 2 秒で下の破線に到着します。荷物を台車に載せ、積載時も 2 秒で通過するように光ゲートを動かそう。",
     "推力は一定です。空車と積載時の加速度の比を見よう。静止から同じ時間進むと変位も同じ割合で変わりますか。",[["hoist",240,104],["timer",192,192]],([m,a,b,gate],p)=>m===1&&a===p[0][1]&&b===p[0][2]&&(gate==null||gate===.8),([m,a,b,,timer])=>timer?[m,13,13,2]:[m,8*a,6*b]]);
  kit.studio.inquire("incline",
    ["落差を 0.4～0.8 m にして滑らかな坂を滑らせます。水平面の停止距離が落差の 2.5 倍になるマットを探し、坂の下での速さと停止距離を記録します。",
     "金線は落差とともに動きます。マットを替えたらもう一度滑らせ、実際の停止距離を比べます。",
     [["rise",21,148],["mat"],["mat"],["sample"]],([h,k,f])=>k===2&&(f===1?h===4:f===2&&h>=4&&h<=8),
     ([,,f])=>f===2?[4,0,0,1]:[4,0,0]]);
  kit.studio.inquire("incline-applied-force",
    ["質量 2 kg の木片を 30° の斜面に置きます。μₛ＝0.5、g＝9.8 です。静止摩擦力を斜面上向きの 5～8 N にして、引く力と摩擦力を撮影します。",
     "引く力と摩擦力の和が重力の斜面方向の成分とつり合います。引く力を変えると摩擦力も変わります。",
     [["ring",188,110],["record"]],([f,m])=>m===1?f===2:m===5&&9.8-f>=5&&9.8-f<=8,
     ([f,m])=>m===1?[f,0,30]:[f,0,30,-18]]);
  kit.studio.inquire("table-hanger",
    ["全質量は 5 kg、μₛ＝0.3、μₖ＝0.25。分銅は 1 枚 0.2 kg。動き出す最小のつり下げ質量を探します。台車の固定中に点灯し、解放後に消灯するよう金色の接点を動かします。",
     "固定中の張力はかごの重さと同じです。解放してかごが下向きに加速すると、張力はどう変わりますか。金色の接点を二つの張力の間に置きます。",[["load"],["switch",186,210],["go"]],([k,f,pin])=>k===6&&f===1&&
       (pin==null||pin>1.2*g*.95+1e-9&&pin<1.2*g-1e-9),([k])=>[k,0]]);
  kit.studio.inquire("rope-over-edge",
    ["長さ 4 m の一様なロープを滑らかな机に置く。垂れた部分が机上の長さの 3/5 になるように端を動かし、加速度計を読もう。",
     "机上と机外の長さを合わせ、全長のうち垂れた割合を求めよう。",[["end",268,108],["chip"]],([h,m,r])=>r===1&&h===6,([h,,,j])=>j==null?[4,35,70]:[h,35,14,0]]);
  kit.studio.inquire("friction",
    ["箱の重さは 10 N、μₛ＝0.6、μₖ＝0.4、封印の限界は 8 N。静止から始め、箱が動かずに耐えられる最大の整数の引く力を探そう。",
     "静止摩擦は引く力とともに増える。滑ったら封印を貼り直そう。",[["pull",280,72]],([f,m])=>m===0&&f===6,s=>s],
    ["力の目盛りを右に引いてから戻します。一筆でも操作できます。箱を滑らせた後に先ほど静止できた上限に戻して撮影しよう。右の白抜きの輪は前の引く力と摩擦力です。今回は同じ点になるでしょうか。",
     "滑り出すには限界を超える必要がある。封印は破らないようにしよう。",[["pull",320,72],["pull",280,72],["photo"]],([f,m,c])=>m===1&&f===6&&c===1,([f,m])=>[f,m,0,0]]);
  kit.studio.inquire("wall-friction",
    ["看板の重さは 20 N、展示品は 1 個 5 N、μₛ＝0.5。看板を押さえ、昇降台で 2 個掛けて、滑らずに済む最小の押す力を探します。",
     "挟む力の半分が摩擦力の上限。看板自体の重さを忘れずに。",[["press",210,44],["rack",446,118]],([f,k])=>f===60&&k===2,s=>s[3]?[s[0],3,0,1]:s]);
  kit.studio.inquire("stacked-block-friction",
    ["3 kg の板に荷物 1 kg、μₛ＝0.4。2 拍で 20 N·s を与え、後半だけ滑らせよう。滑らせないために必要な摩擦力の最大値 f* を先に予測しよう。",
     "共通の加速度は押す力を 4 kg で割った値。上の荷物に必要な摩擦力を計算し、上の目盛で予測しよう。変更すると最初に戻る。",[["forecast",305,22],["jet0"],["jet3"]],([t,v,s,q,m])=>t===2&&s&&4*v===20&&q===m],
    ["同じ 2 拍で 20 N·s を与え、今度は滑らせずに運ぼう。必要な摩擦力の最大値も改めて予測しよう。",
     "両方の拍で摩擦の限界内にしよう。大きいほうの力から予測し、変更すると最初に戻る。",[["forecast",265,22],["jet1"],["jet2"]],([t,v,s,q,m])=>t===2&&!s&&4*v===20&&q===m,()=>[-1,1,5,0,0]]);
  kit.studio.inquire("two-rope-equilibrium",
    ["天井はランプの 3 m 上。20 N のおもりを加え、取付点を 3 m 離して張力を等しくしよう。各張力はいくら？",
     "ランプの下のスイッチでおもりを足そう。真上を基準に、左右の水平距離を足した値が間隔。",[["ballast"],["left",180,47],["right",300,47]],([a,b,m])=>a===b&&a+b===3&&m===1,s=>[...s,3,0]]);
  kit.studio.inquire("conveyor-friction",
    ["右へ 1 m/s で滑る箱が、右へ 4 m/s で進む緑のベルトに乗ります。箱に働く摩擦力の向きを示し、速度が一致するまでの Δv を予測してください。",
     "右を正にして、ベルトの速度から箱の速度を引こう。上の目盛と力の矢印を動かそう。",[["change",288,24],["force",187,79]],([i,d,w])=>i===0&&d===1&&w===3,()=>[1,0,0,3]]);
  kit.studio.inquire("atwood",
    ["2 枚の皿に合計 8 kg。おもりの山を上下に動かし、左を重くして軸を押すと張力を記録できます。右を重くして同じ張力に戻すと、加速度も同じですか。",
     "片方に 1 kg 移すと、反対側は 1 kg 減ります。左右の質量を入れ替え、張力と加速度の符号を比べます。",[["pileL",192,125],["store"],["pileR",288,125]],
     s=>s.length===2?s[0]===1:s[1]>4&&s[0]<4&&s[0]*(8-s[0])===s[1]*(8-s[1]),
     s=>s.length===2?[s[0],0,17.5,17.5]:[s[0],1,2.5*s[0]*(8-s[0]),2.5*s[0]*(8-s[0])]]);
  kit.studio.inquire("newton3",
    ["静止していた 2 台の台車が押し合い、それぞれ大きさ 4 N·s の力積を受けます。両車の中心が同時にカメラの下に来るよう 2 台のカメラを動かします。左の台車は 2 kg です。移動距離の比から右の台車の質量を推定してください。",
     "映像は最初のカメラが作動した瞬間で止まります。各カメラの作動時刻を比べてください。2 台が離れた瞬間から時間を測り、その後はどちらも等速運動をします。",[["stationL",148,70],["stationR",304,70]],([a,b])=>a===2*b,s=>s[5]?[s[0],s[1],0,6,10,.3,0]:[6,6,0,6,10]]);
  kit.studio.inquire("torque-equilibrium",
    ["棒の重さは無視し、1 目盛を 1 m とします。支点を動かし、−4 m の 1 N のおもりで反時計回りに 5 N·m のモーメントを作ります。残りの二つの腕の長さをそろえ、合計を反時計回りに 3 N·m にします。",
     "動かないおもりのモーメントから支点までの距離を求め、ほかの二つを見ます。腕が同じ長さのとき、モーメントはどちらが大きいですか。",[["shoe",278,124],["left",202,85],["right",354,85]],([a,b,s])=>s===1&&s-a===b-s&&4-2*a-3*b+6*s===3,s=>s.length===5?[...s,0]:s]);
  kit.studio.inquire("force-table",
    ["左と上の糸の張力は各 5 N。右と上を正とする。上の糸を 60° にし、合力が真上を向き 1 N を超えるようにしよう。右図のずれはどちら向き？",
     "矢印の先を始点と縦にそろえ、上向きのずれを十分に残そう。",[["guide",195,42],["lower",190,168]],([a,b,c])=>abs(5*cos(rad(a))+b-5)<.05&&5*sin(rad(a))-c>1&&a===60,([a,b,c])=>[145,177,145,-1,a,Math.atan2(c,b)*180/pi]]);
  kit.studio.inquire("hookes-law",
    ["重い方の分銅ではかりのカーソルを調整し、伸びを記録します。",
     "表示質量にカーソルを合わせ、0 cm の線から伸びを読もう。",[["heavy"],["calibrate",372,166]],([m,k,v,w])=>m===200&&(w===-1||k===2)&&v===200,s=>s[3]===-1?[0,0,200,-1,0]:s]);
  kit.studio.inquire("apparent-weight",
    ["かごは乗客込みで 200 kg、釣り合いおもりも 200 kg。フックを巻き胴の上端か下端にドラッグすると、モーターが右へ1秒引く。静止した 50 kg の乗客を 2 m 上昇させ、2秒後に止めよう。",
     "左は正面、右は同じ軸の巻き胴の側面。輪の慣性は無視し、ロープは滑らない。トルクの大きさは 1 000 N × r で、両側の張力の差の大きさ × 25 cm に等しい。時計回りを正とし、0 に掛けると駆動が切れる。体重計の値と 490 N の差は上向きの加速度で決まる。",
     [["haul",320,77],["haul",320,157]],([h,v,k])=>k===2&&h===2&&v===0,
     ([h,v,k,...log])=>log[2]===1?[4,25,k,...log]:[5,25,k,...log]]);
  kit.studio.inquire("spring-series-parallel",
    ["左に 100 N/m のばね 2 本を直列につなぎ、右に剛体棒を残そう。荷重を 9 N にしても動かないのはなぜ？",
     "右の目盛で力を変えよう。一方の列が伸びないと水平な板全体の動きが制限される。",[["a"],["b"],["load",439,59]],([m,f])=>m===3&&f===9],
    ["次は両列に等しく荷重を分け、6 N で板を 3 cm 下げよう。",
     "並列の 2 列は変位が等しい。ばね 2 本を直列にすると、その列のばね定数は半分になる。",[["a"],["c"]],([m,f])=>f===6&&!!((m&3)&&(m&12))&&((m&1)+(m>>1&1))===1&&((m>>2&1)+(m>>3&1))===1,()=>[0,6,0,15]]);
  kit.studio.inquire("rolling-motion",
    ["輪・球・円柱が同じ傾斜を静止から滑らずに転がる。球と円柱を同時に放し、輪のゴールカメラで、球だけがすでに着いて円柱はまだの瞬間を撮ろう。",
     "到着時刻を比べ、輪が球と円柱の間に着くように調整しよう。輪の列の四角を押すと通過時に自動で静止する。",[["waitBall",377,119],["waitDrum",377,191],["gate0"]],([a,b,k])=>a===b&&a>sqrt(72/g)-sqrt(54/g)&&a<sqrt(72/g)-sqrt(50.4/g)&&k===0,s=>s[3]?[2,6,0,1]:[6,6,-1]]);
  kit.studio.inquire("lever-machine",
    ["240 N のふたを 15 cm 上げます。支点と取っ手を動かし、手の力を 48 N 以下、下向きの移動距離を 110 cm 以下にします。次の巻上げ装置はこの 2 値で設定されます。",
     "ふた、または左上のスイッチで高さを変えます。取っ手を遠ざけると、どの値が減り、どの値が増えますか。",[["hatch"],["hand",320,63],["pivot",80,159]],([p,q,h,modern])=>{
       const ratio=(q-p)/p;
       return h===15&&(modern?240/ratio<=48&&15*ratio<=110:ratio===6);
     },()=>[9,9,0,0,0,0]]);
  kit.studio.inquire("pulley-system",
    ["上枠に固定して、下枠を 2 本のロープが支え、自由端が下向きになるように通そう。引く力は？",
     "上下の枠を結ぶ部分だけが短くなる。最後に向きを変えても支える本数は増えない。",[["top"],["bottom"],["top"]],s=>s.length===3&&s[0]===0,()=>[-1,0,0,0]]);
  kit.studio.inquire("contact-pressure",
    ["脚の間隔は 8 m、敷板は 1 枚 50 cm² で計 4 枚あります。左右の脚を押して枚数を調整し、600 N の箱を中央に置いて、両側の圧力をちょうど 30 kPa にしてください。",
     "箱が中央にあれば、両脚で重さを半分ずつ支えます。表示は左から、左脚から箱までの距離、両脚の面積、支える力、圧力の順です。",[["left"],["right"],["load",240,67]],([a,b,j])=>a===2&&b===2&&j===4,s=>s]);
  kit.studio.inquire("truss-bridge",
    ["支間を 10 m に広げ、斜材の圧縮力を最小にします。左上の圧力計を回すと両側のジャッキが内向きに押します。つなぎ材に引張力も圧縮力もかからないようにして、下のピンを抜きます。",
     "斜材は橋台を外に押します。ジャッキが弱いとつなぎ材に引張力、強いと圧縮力がかかります。力を抜いてからピンを外します。橋の形を変えるとピンが戻ります。",[["span",430,195],["peak",240,81],["jack",53,40],["pin"]],([h,d,k,J])=>d===5&&h===3&&k===1&&(J==null||near(J,3*d/h)),([h,d])=>[h,d,0,d,0,0]]);
  kit.studio.inquire("incline-friction-coefficient",
    ["脚を動かして支点との水平距離 d を変え、最初の高さ h₀ を調節します。ボタンを押すと、静止した木片を 2 回放します。初めは動かず、1 cm 上げると滑るようにしてください。",
     "高さを水平距離で割った値に注目します。どちらも滑らないときは、最初の高さを上げるか、脚を支点に近づけます。両方滑るときは逆です。静止摩擦係数の下限が分かるのはどちらですか。",
     [["foot",155,207],["rack",181,131],["notch"]],
     s=>s.length===3?ratchet(s).split:s[1]>0&&s[2]<90&&s[2]-s[1]>=20,
     s=>{
       if(s.length!==3)return s[3]>=2?[s[1],s[1],s[2],0,80]:s;
       const [lo,hi]=ratchet(s).trials;
       return [round(lo.angle),lo.angle,hi.angle,0,80];
     }]);
  kit.studio.inquire("collision",
    ["乙車を押して緩衝材を選びます。甲車が 8 m/s で同じ質量の静止した乙車に衝突します。0.25 秒ごとのストロボ写真から衝突後 0.5 秒間の各車の変位を測り、反発係数を求めます。",
     "各写真で衝突した瞬間の 1 点目から 3 点目までを測ります。2 台の変位の差を 0.5 秒で割ると、遠ざかる速さが求まります。",[["pad"],["fire"],["jawA",130,123],["jawB",346,180]],([f,a,b,j=2])=>f===1&&a===2-j/2&&b===2+j/2,()=>[0,5,-1]]);
  kit.studio.inquire("momentum-cons",
    ["空車 2 両と荷物 3 箱はそれぞれ 1 t です。つり台から荷物を振り分け、左を +3 m/s、右を −2 m/s で発車させます。下の目盛りで連結後の速度を予測し、右向きで 1.5 m/s 未満にします。",
     "荷物を左右の車両に引き、中央に戻すと降ろせます。逆向きの運動量を比べてから全質量を使って連結後の速度を求めます。",[["crate0",102,144],["crate2",378,144],["crate1",102,121],["velocity",315,222],["join"]],([a,b,k,w])=>a===3&&b===2&&k===1&&w===1,([a,b])=>[a,b,0,10]]);
  kit.studio.inquire("impulse",
    ["1 kg の球が右向きに 3 m/s で来ます。下の目盛りに沿って右に受けて左に返します。折り返しと放球の位置から 2 区間の力を整数値で近似します。0.5 秒ずつ別々に調整することもできます。同じ力を 1 秒加えて左向きに 2 m/s で返します。",
     "目盛りに沿って右から左へ折り返し、手を離して結果を読みます。同じ力なら 0.5 秒ごとの速度変化も同じです。速度がゼロになった瞬間、グローブは止まり続けますか。",[["scoop",300,219,244,219]],([a,b])=>a===b&&a+b===-10,()=>[3,6]]);
  kit.studio.inquire("collision2d",
    ["右向きの白球を同じ質量の的球に斜めに当てます。摩擦のない完全弾性衝突です。的球が右下へ進み、速さが一方は 3 m/s、もう一方は 4 m/s になるようにし、それぞれの速さを記録します。",
     "まずエネルギー保存から入射の速さを求め、手球をずらす側を選ぼう。",[["spot",105,102],["springCue",125,198]],([d,v,m])=>v===5&&(d===-18||m&&d===-24),s=>s[2]?[35,3,0,1]:[-13,3,0]]);
  kit.studio.inquire("recoil",
    ["表示は放出後の荷物の地面に対する運動量。荷物を 2 個だけ放し、残る系の運動量を −1 N·s、途中の絶対値の最大を 4 N·s にしよう。",
     "負の運動量を放出すると船は正方向に反動を受ける。順序によって最大値が変わる。",[["c"],["b"]],([m,p,h])=>m===6&&p===-1&&h===4,()=>[-1,8,0,0,0]]);
  kit.studio.inquire("ballistic-pendulum",
    ["5、10、20 cm から旗の高さを選び、速度ゲートを設定して、旗の高さから振り子を放します。最下点を通過したときにゲートが反応するようにします。g＝9.8 です。",
     "今回は粘土を使わず、高さから速さを求める。速度ゲートの許容差は 0.025 m/s。",[["flag",425,113],["gate",135,111],["release"]],([v,h,f])=>[5,10,20].includes(h)&&near(v,sqrt(2*g*h/100),.025)&&f===1,([v,h])=>[v,2*h,0,0,990]]);
  kit.studio.inquire("center-of-mass",
    ["カメラと電池を動かし、重心を右に半目盛り、上下どちらかにも半目盛りずらします。赤い矢印をどちらかの小さな緑の円に合わせます。",
     "電池とカメラは上下に動く。カメラは電池 1 個の 2 倍の質量なので、移動の効果も違う。",[["battery",240,60],["frame",320,160]],
     ([a,b,j,,,,v])=>v!=null?a===4&&abs(2*b+j+1)===2:2*b+j+1===0&&a===5,
     s=>s[6]!=null?[...s.slice(0,6),5,5,-2]:s]);
  kit.studio.inquire("force-time-profile",
    ["2 kg の台車が静止から出発します。左下から頂点を通って基線まで引き、三角カムを削ります。頂点と終点を直接調整することもできます。4 秒間に合計 12 N·s の力積を与え、前後 2 秒で等分します。",
     "従動輪がカムの高さを推力に変えます。金色の面積で 2 秒後の速さが決まります。終速度の何割ですか。",
     [["cam",204,99,348,195]],([a,f,d])=>d===4&&a===2&&f===6,([a,f,d])=>[f/a,f,f/(d-a)]]);
  kit.studio.inquire("rocket-equation",
    ["初めの質量は 10 t、使用可能な燃料は 3 t です。高速排気 1 回と低速排気 2 回のうち、最初の 2 回は各 1 t、最後は途中で止められます。増速の合計を 470 m/s 超にし、燃料枠を少なくとも 40 kg 残します。",
     "燃料が少なくなるほど同量の燃料による増速が大きくなります。ノズルを 2 回押してからオレンジの弁で最後の増速を設定します。",
     [["low"],["low"],["cutoff",360,206]],([m,v,...s])=>s.slice(0,3).filter(k=>k===2000).length===1&&
       (s.length===4?m>=7.04&&v>470:m===7&&v>485),()=>[40,0,20]]);
  kit.studio.inquire("multistage-rocket",
    ["試験台で各段を独立して点火できます。乾燥質量は 2 t と 1 t、積み荷は 1 t。最後に 4 t 残り、両タンクが空になった最初の故障を再現しよう。何が起きたのでしょう。",
     "両方の段で推力を出せます。最後の質量から、空のタンクを積んだままか判断しよう。",[["first"],["next"]],([a,b,k])=>!a&&!b&&!k,()=>[4,0,1,2*Math.log(2),-1]],
    ["排気速度はどちらも 2 km/s です。2 回目の飛行には終点の質量 2.6 t と速度の増加 1.41 ± 0.01 km/s だけが残っています。2 本の記録ペンで飛行を再現します。水平な区間でどれだけ質量を捨てましたか。",
     "横軸は右ほど質量が減ります。緑のペンで停止時の質量を合わせ、金色のペンで曲線の終点を十字に合わせます。水平部では質量を捨てるだけで、推力はありません。",[["stopStylus",404,133],["sepStylus",174,154]],([a,b,k,v,p])=>p===-1?b===.6&&near(v,1.41,.01):k&&b===0&&near(v,2*Math.log(2)),()=>[2,1,0,0,2]]);
  kit.studio.inquire("water-rocket",
    ["容量 1 L、空の質量 0.2 kg、ノズルの面積 0.5 cm² のボトルです。外部の調圧弁で圧力を一定に保ち、損失は無視します。ゲージ圧を 100 kPa に合わせ、初めの合力が下向きになる最小の水量の目盛りを探してください。",
     "推力と重力だけを考え、上向きを正とします。圧力が同じなら、水を増やすほど初めの重量は増えます。推力も変わりますか？",
     [["valve",276,39],["fill",176,56]],([w,p])=>p===100&&waterJet(w,p).force<0&&waterJet(w-1,p).force>=0,s=>s],
    ["調圧弁を固定しました。初めの合力が上向きになる最大の水量の目盛りを探し、ノズルを押して水がなくなるまでの時間を測ってください。",
     "緑線は入れた水の量で、小目盛りは 0.1 L です。圧力を変えず、隣り合う目盛りで合力の向きと流量 Q を比べてください。",
     [["fill",176,68],["release"]],([w,p,f],prior)=>!!f&&p===prior[0][1]&&waterJet(w,p).force>0&&waterJet(w+1,p).force<=0,
     ([w,p])=>[w,p,0,w,p]]);
  kit.studio.inquire("crumple-zone",
    ["200 kg の車が 10 m/s で壁に衝突します。各区画の圧縮距離は 20 cm、板 1 枚の抵抗は 10 kN です。左から型を 3 区画に通し、同じ枚数ずつ入れて、吸収容量を衝突時の運動エネルギーより 4 kJ 小さくします。",
     "丸印がある縦線を横切るときの型の高さで、その区画に入る板の枚数が決まります。1 kN の力が 1 m にわたって働くと 1 kJ を吸収します。",[["form",216,122],["form",216,91,346,91],["form",216,122,346,122]],([a,b,c])=>a===1&&a===b&&b===c,s=>s],
    ["3 区画を型で組み替えて吸収容量を 10 kJ にし、中央だけ 20 kN を超えるようにします。両端は同じ枚数にします。通らなかった区画は元のままです。",
     "総量が同じでも最大の力は同じとは限らない。中央が赤くなる材料を探そう。",[["form",216,91,281,122,346,91],["form",216,122,281,60,346,122]],([a,b,c])=>a===1&&b===3&&c===1,()=>[20,40,1]]);
  kit.studio.inquire("skateboard-push",
    ["左が 40 kg、右が 60 kg の 2 人が押し合う。3 秒間で軽い人が 4.5 m 進むようにしよう。もう一人は出発点からどれだけ離れる？",
     "まず時間から速さを求め、軽い人の質量を使って力積を逆算しよう。",[["separate",267,48],["time"]],([j,t])=>j===60&&t===3,s=>s]);
  kit.studio.inquire("work-power",
    ["モーターの出力は一定の 240 W、各区間は 4 m です。斜めの溝で変速し、最初の区間を通って次で止まる設定と、全区間を通れる最小の牽引力を記録します。順番は自由です。",
     "1 目盛は 10 N です。二つの印は第 2 区間で止まった最大の力と、完走した最小の力を記録します。もっと速く完走できそうなら、力を下げて試します。",[["ratio",238,154],["ratio",292,139]],s=>s.length<7?s[0]===3&&s[1]===9&&!s[2]:s[5]>=120&&s[6]===180,
     s=>s.length===7?[9,3,0,-1]:[0,0,0]]);
  kit.studio.inquire("work-energy",
    ["初期運動エネルギーは 30 J。2 種類の制動材の抵抗値の表示が消えました。材料、入口、出口を選び、5 m と 8 m のゲートでともに 12 J 残る最短の区間を探します。グラフが下がる部分に幅 1 m の測定枠を合わせ、1 区画の値を記録します。",
     "左上で材料を替え、上の測定枠を動かして両端の運動エネルギーを調べます。1 m あたりの消費が大きい材料はどちらですか。2 ゲート間では減速できません。",[["surface"],["in",164,137],["out",240,137],["sample",183,50]],([a,b,j,q])=>j===1&&(q==null?a===3&&b===5:b<=5&&b-a===2&&q>=a&&q<b),()=>[0,0,0]]);
  kit.studio.inquire("energy-track",
    ["2 つ目の山の高さを 3 m にします。台車は静止状態から滑り出します。g＝9.8 として、谷底で 7 m/s になるよう出発台を調節し、2 つ目の山の頂上まで行けるか観察します。",
     "谷底までに減った重力による位置エネルギーはすべて運動エネルギーになります。× は 2 つ目の山頂に届かないことを表します。",[["platform",55,120],["hill",365,104]],([h,k])=>h===2.5&&k===3,([h,k,i])=>i===2?[h,k,1,0,0,-1,-1]:[h,k,1,0,0]]);
  kit.studio.inquire("potential",
    ["カプセルの質量は 0.5 kg です。交換台でばねを選び、出発点から金の点までの上昇距離が圧縮量 d の 4 倍になるように押し板を動かします。上昇距離を記録します。白線はばねが自然長のときのカプセルの中心です。",
     "表示の h は白線から測った高さです。手を離す位置は白線の下です。ばねを縮めた長さをどう使えば、上昇距離全体を出せますか？",[["magazine",442,171],["push",286,147]],([d,j,m])=>{
       if(m!==-1)return d===20&&j===2;
       return 2*d*d===4*d*[20,8,10][j];
     },s=>s[2]===-1?[s[0],s[1],10]:s]);
  kit.studio.inquire("conservative",
    ["道を一つ選んで押し、1 kg の荷物を等速で 3 m 上げます。下のつまみを動かし、同じ道でそりなし（−）と好きなそりの仕事を比べます。各そりの抵抗は一定です。",
     "道のりが等しい 2 回の測定で、仕事の差は何を表しますか。1 m ごとに余分な仕事がどれだけ要るか調べます。",[["detour"],["lining",324,209],["detour"]],([m,,,pad])=>pad==null?(m&10)===10&&!(m&5):(m&5)===5||(m&10)===10,()=>[0,1,0]]);
  kit.studio.inquire("work-angle",
    ["箱を右へ 3 m、上へ 2 m 動かします。引く力はどちらも 10 N。各目盛で分力を 1 N ずつ調整します。各区間の仕事をどちらもゼロ以外にして、合計をゼロにします。",
     "横は水平成分、上下移動は鉛直成分を使います。長方形の面積をそろえるには、短い区間の分力は大きくしますか、小さくしますか。",[["horizontal",172,53],["vertical",438,173]],([a,b,projection])=>{
       const p=30*cos(rad(a)),q=20*sin(rad(b));
       return projection?abs(p)>.1&&near(p+q,0):near(p,0)&&near(q,0);
     },([a,b,projection])=>projection?[0,0,round(30*cos(rad(a))),0,0,0,1,1,1]:[0,0,0,0,0,1,1,1]]);
  kit.studio.inquire("power-lab",
    ["リフトはそれぞれ 2 秒で 4 m 等速で上がります。起動センサー D を動かし、重い方の上昇中に軽い方を始動させます。測定アーム h を回して留め具を外し、2 台が同時に上がっている時間の中間で出力を測ってください。",
     "重い方が D まで上がると軽い方が始動し、軽い方が h まで上がると測定します。2 台の速さは同じです。測定時に重い方があと何 m 上がるか、軽い方が上がった距離と比べてください。到着したリフトは仕事をしません。",
     [["relay",331,152],["shutter",113,139],["dispatch"]],s=>{
       const [a,b,t,sample]=s;
       return sample===-1?freightPulse(s).met:sample?b===0&&a>0&&a<2&&t===(a+2)/2:a===2&&b===.5&&t===2.25;
     },s=>s[3]?[50,0,0,50,s[3]===-1?freightPulse(s).deadline:s[0]+2]:[50,0,0]]);
  kit.studio.inquire("friction-thermal",
    ["2 kg の木片の重さは 4 本の脚に均等にかかります。ホルダーを上下させ、1 m ずつの 3 区間に粗いレーンを配分します。総発熱量は 19.6 J、中央はその ¾ です。中央の累積発熱が 6～9 J の所に木片を止めて警報値とします。",
     "粗いレーンの動摩擦係数は 1、ほかは滑らかです。シート 1 枚につき平均動摩擦係数が 0.25 増えます。局所の読みは各区間の左端から測ります。",
     [["rack1",254,141],["rack2",394,167],["scan",240,69]],([a,b,c,t,scan])=>{
       const heat=b*.5*g*(t/100-1);
       return b===3&&a+c===1&&(!scan||heat>=6&&heat<=9);
     },([a,b,c])=>[a,b,c,150]]);
  kit.studio.inquire("energy-forms",
    ["最初の電球を点灯し、モーターの仕事を 24 J 以上にする。電球を押して交換し、元の値を記録する。配分を調整し、同じ光エネルギーで排熱の合計を 20 J 以上減らす。",
     "白線は交換前の値。先に光エネルギーを合わせてから排熱を比べる。減り方が足りなければ元の電球に戻し、電球への配分を増やして再測定する。",[["split",154,120],["exchange"],["split",154,157]],([m,j,before])=>{
       if(before==null)return j===1&&m===75;
       const L0=.2*(100-before),L1=.4*(100-m);
       const Q0=100-.8*before-L0,Q1=100-.8*m-L1;
       return j===1&&.8*before>=24&&near(L0,L1)&&Q0-Q1>=20-1e-8;
     },([m,j])=>[m/25,(100-m)/5,j]]);
  kit.studio.inquire("simple-machine-efficiency",
    ["手回し発電機で巻き上げモーターを動かします。注油せずに右のハンドルを時計回りに 1 回転させ、100 J を入力しよう。120 N のバケツはどれだけ上がりますか。",
     "回転軸を避けて円周に沿って回す。右の出発点に戻ると 1 回転になる。",[["wind",385,158,338,178,291,158,271,111,291,64,338,44,385,64,405,111]],([j,k])=>!j&&k===1,()=>[0,0,0,60]]);
  kit.studio.inquire("hydroelectric-power",
    ["有効落差はどちらも 10 m、効率は 80%。分水器で 300 m³ を分け、順番に各ゲートで配分した分だけ放流する。電力は異なっても発電量を同じにし、合計時間をちょうど 200 秒にする。",
     "水量計の境目に注目。同じ落差では発電量は水量に、電力は流量に比例する。水量と流量から各シフトの秒数をどう求める？",
     [["allot",85,129],["dawn",440,100],["dusk",240,185]],([a,b,t,timed])=>timed?
       a*t===150&&b*(200-t)===150&&a===3*b:
       t===150&&a!==b&&near(t/a+(300-t)/b,200),
     ([a,b,t,timed])=>[a,b,timed?t:t/a]]);
  kit.studio.inquire("wind-turbine",
    ["風速は 8 m/s。半径を 3 m にし、正面からの風速が元の半分になるようにしよう。このときの出力は？",
     "風速は 8 m/s。半径を固定し、正面成分が合うまで機首を回そう。",[["nose",110,51],["blade",360,60]],([a,r])=>abs(a)===60&&r===3,([a,r])=>[a,r,0,180,3]]);
  kit.studio.inquire("loop-track",
    ["半径0.5～1.2 mのループを選び、出発台を頂点と同じ高さにします。右端で垂直抗力を測り、そこでも頂点でもレールに接していられるかを比べます。",
     "ループの右端で半径、左の台で高さを変えます。右の枠で中間点の垂直抗力を読みます。レールを離れる瞬間、垂直抗力はいくらですか。",[["radius",367,161],["height",53,113],["side"]],([h,r,k])=>h===2*r&&r<=1.2&&k===1,([h,r])=>[h,r,0]]);
  kit.studio.inquire("circular",
    ["回転盤の半径は 1 m、角速度の大きさは 3 rad/s。時計回りか反時計回りを選び、上端 T と右端 R の速度を矢印で描く。輪の間隔は 1 m/s。",
     "回転方向に注意。急に球を放したら、どちらへ飛ぶ？ 速さは半径と角速度の大きさの積。",[["reverse"],["top",174,63],["right",282,99]],([a,b,c,d,k,newer])=>{
       const v=k?-3:3;
       return (newer||k===1)&&a===v&&b===0&&c===0&&d===v;
     },([a,b,c,d,k,newer])=>newer?[2,1,0,0,k,1]:[2,1,0,0,1]]);
  kit.studio.inquire("centripetal",
    ["糸は1 m、球は0.2 kg、速さは3.5 m/sです。おもり受けの上端を金の線に合わせ、重さを必要な向心力より0.98 Nだけ軽くするか、重くします。手を離すとどちらへ動きますか。",
     "まず卓上の半径を決め、重力と必要な向心力を比べよう。ワッシャー 1 枚の重さは 0.98 N。",[["ball",290,53],["rack"],["rack"]],([r,j])=>r===.5&&abs(j-5)===1,([r,j])=>[r,j,1,2,5]]);
  kit.studio.inquire("angular-momentum",
    ["球は初め、半径 2 m を 2 m/s で反時計回りに回る。ひもを引く際に外力のモーメントはない。半径を選んで固定し、接線が左を向く位置で球を放す。1 秒後の位置を的の中心から右へ 0.5 m 超、2 m 未満にする。",
     "円周に沿って球を動かし、白い矢印を真左に向ける。ひもを短くすると接線方向の速さはどうなる？ Δx で比べる。",[["rope",152,190],["azimuth",275,60],["cast"]],([r,k,f,at,live])=>
       k===2&&f===1&&(live?4-4/r>.5&&4-4/r<2:r===1.5),s=>s[4]?[s[0],0,0,.35,s[0]]:s]);
  kit.studio.inquire("rotation",
    ["慣性モーメント 2 kg·m² の円盤は初め静止しています。左右のローラーの一方を目盛に合わせ、上向きに 10 N の力を 1 秒間加えます。0 を押すと 1 秒間空転します。3 回で 7 rad 回し、最後の角速度を +2 rad/s に合わせてください。",
     "1 目盛は 10 cm です。どちらのローラーで反時計回りに加速しますか？角速度のグラフで 1 秒ごとの面積を比べ、大きなトルクをいつ加えるか考えましょう。",[["rightRoll",212,110],["rightRoll",212,110],["leftRoll",84,110]],([a,w,...z])=>z.length===3&&a===7&&w===2,()=>[1,0,-1,10]]);
  kit.studio.inquire("vertical-circle",
    ["質量 0.5 kg、g＝9.8 の球です。金色の留め穴を 3 個から選び、底での速さを調整して、頂点の張力がゼロで糸がたるまない限界を探します。",
     "× は糸のたるみか途中での折り返し。十分な速さから少しずつ下げて限界を探そう。",[["knot",235,119],["launch",359,174]],([r,v,k])=>k===2?near(v*v/r,49):r===1&&v===7,s=>s[2]===2?[s[0],s[1],0,n(s[1]+.4)]:s]);
  kit.studio.inquire("banked-curve",
    ["試走速度を選びます。摩擦のない二つのカーブの外側を同じ角度まで上げ、急カーブの向心加速度の誤差を 0.1 m/s² 未満にします。同じ速さで緩いカーブに入るとどうなりますか。",
     "同じ速さなら半径が小さいほど大きな向心加速度が必要だ。まず傾斜をそろえよう。",[["broad",163,61],["tight",397,61]],([a,b,v=14])=>a===b&&abs(g*Math.tan(rad(b))-v**2/20)<.1,()=>[160,20,0]]);
  kit.studio.inquire("rotation-dynamics",
    ["空の回転体の慣性モーメントは1 kg·m²、おもりは各1 kgです。静止から9 N·mのトルクを2秒加えます。2個のおもりで重心を軸に合わせ、角速度を最大にします。",
     "対称な穴を選ぼう。軸に近いほど慣性モーメントの増加が小さい。",[["innerL"],["innerR"]],([m])=>m===6,()=>[0,0]],
    ["おもりを2個取り付け、慣性モーメントを9 kg·m²にし、重心は軸から外します。加速後、右のストロボ盤を回し、回転体が軸受に及ぼす力のx成分がゼロになる瞬間を探します。",
     "左は取り付け位置、右はφだけ回転したときに重い側が向く方向です。赤い矢印を縦に向けます。左右の力がなくても、他の方向はどうですか。",[["peg0"],["peg5"],["phase",333,84]],([m,phase])=>{
       if(![17,24,33,40].includes(m))return false;
       const X=m&1?-2:2,Y=m&16?2:-2;
       return phase==null||abs(bearingAt(X,Y,9,phase).fx)<1e-8;
     },([m])=>[m,2,2,m&16?90:-90,0]]);
  kit.studio.inquire("cavendish-balance",
    ["両側の平衡値を記録し、片側の引力による信号の大きさにカーソルを合わせよう。",
     "読みの差はゼロ点のずれを消すが、引力の信号は 2 倍になる。",[["log"],["flip"],["log"],["zero",335,188]],([d,m,v])=>m===3&&v===7,s=>[...s,9,1.5]]);
  kit.studio.inquire("kepler-orbits",
    ["太陽は楕円の一方の焦点です。もう一つの焦点のピンを動かし、鉛筆で糸を張り、長さを調整します。周期を 8 年、近日点の速さを遠日点の 2 倍未満にします。白点は等時間隔の記録です。",
     "弧に沿って鉛筆を動かしても、糸の長さの和は 2a です。糸の長さを保ってピンを動かすと、周期と両端の速さの比はそれぞれどう変わりますか。",
     [["tack",200,120],["string",178,35]],([p,q])=>p+q===8&&q/p<2,s=>s.slice(0,2)]);
  kit.studio.inquire("satellite-orbit",
    ["地心距離 7000 km の円軌道から遠地点を 12100 ± 50 km に調整しよう。到着してから加速し、円軌道の速さとの差を 0.005 km/s 未満にしよう。",
     "最初の噴射で遠地点が決まる。惰性飛行後の緑の線は２回目の噴射結果の予測だ。両端の地心距離が近いほど円に近い。",[["kick",353,85],["coast"],["round",317,175]],([p,q,k])=>{
       const {far,error}=flight({prior:[],final:false},p,q);
       return k===1&&near(far,12100,50)&&abs(error)<.005;
     },()=>[.1,.1,0]]);
  kit.studio.inquire("conical-pendulum",
    ["モーターを回し、座席を動かしてひもの長さを変える。金のリングを押して軌道を記録し、次の軌道を作る。両方ともリングと同じ高さ（支持点の 0.8 m 下）にし、半径 0.6 m のリングの内外に 1 本ずつ円を作る。",
     "まず座席を広げる。モーターでリングと同じ高さにし、リングを押して撮影する。次にひもの長さだけを変える。記録は何度でも撮り直せる。",[["spin",371,45],["swing",233,140],["photo"],["swing",271,140]],([l,w,live,L,W])=>{
       if(live==null)return l===1.2&&w===3.5;
       if(!L||w!==3.5||W!==3.5||min(l,L)<=.8)return false;
       return min(l,L)<1&&max(l,L)>1;
     },([l,w,live,L])=>[min(1.2,max(l,L||0)),4,0]]);
})(window.ProbeLab);
