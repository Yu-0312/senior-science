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
  lab("uniform-accel","畫出試車曲線",
    "金線是舊車。由原點向右畫到 4 秒，使新車從靜止等加速走完同樣的 16 m。移動下方光閘，讓新車恰在上次取樣的時刻通過。每秒取整數速度。",
    "等加速時，每秒速度增加量相同。兩車雖然跑完同樣距離，舊車先加速較快。取樣線左邊的面積較大，所以取樣時舊車領先。",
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
          u.trace("record","試車記錄筆",64,200,pts=>[...sample(pts),gate]);
          u.drag("fork","取樣光閘",rail(gate),222,x=>[a,b,t,c,d1,k,snap((x-105)/20,1,16)],gate+" m");
          u.legacyTrace("sketch","畫速度線",64,200,sample);
          const read="x₀("+at+" s) = "+old+" m · x = "+area+" m · D = "+gate+" m";
          const status=!seen?"":hit?" · 同步":delta>0?" · 已通過":" · 未到達";
          const hint=k<4?"照金線的取樣時刻對準光閘。從原點畫過四秒線，注意取樣線左方的面積。":
            !straight?"每隔一秒讀一次速度。相鄰兩筆的速度差都相同嗎？":
            area!==16?"光閘只看一個時刻。再用整條線下的面積檢查終點。":
            "藍點是快門開啟時的新車。用取樣線左邊的三角形面積求車位，與舊車比較。";
          return [straight&&area===16&&hit,read+status,hint];
        }
        u.archive?.("由原點向右畫到 4 s 線，每秒取整數速度。讓車從靜止等加速走完相同的 16 m。金線是舊紀錄，Δx 顯示新車在 2 s 時領先多少，負值為落後。","兩段斜率相同才是等加速。速度圖下兩塊面積相加，就是四秒的位移。");
        u.trace("sketch","畫速度線",64,200,sample);
        return [straight&&area===16,
          "v = "+v.slice(0,k+1).join(" / ")+" m/s · x = "+area+" m"+(k>=2?" · Δx(2 s) = "+difference+" m":""),
          k<4?"畫過右端 4 s 線，沿途會在整秒刻度取樣。":
          straight?"比較兩次圖形的面積，調整直線的斜率。":
          "比較相鄰讀數的差。等加速時這個差應固定。"];
      }
      P([[64,200],[x,y],[x,200]],mint,2,"#1e4450",true);
      P([[x,200],[x,y],[404,z],[404,200]],gold,2,"#493e31",true);
      for(let j=1;j<=4;j++){
        const X=64+85*j,Y=j<=2?200-8.5*j*a:y-8.5*(j-2)*(b-a);
        if(j%2){L(X,Y,X,200,dim,1,true);C(X,Y,3,j<2?mint:gold)}
        if(j===t)C(X,200,4,ink);
      }
      u.drag("mid","第 2 秒速度",x,y,(p,q)=>[snap((200-q)/17,0,10),b,t],a+" m/s");
      u.drag("end","第 4 秒速度",404,z,(p,q)=>[a,snap((200-q)/17,0,10),t],b+" m/s");
      const s=t<=2?a*t*t/4:a+a*(t-2)+(b-a)*(t-2)**2/4;
      L(64+85*t,32,64+85*t,199,ink,2,true);
      for(let j=1;j<=4;j++)u.tap("t"+j,"取樣 "+j+" s",64+85*j+23,222,()=>[a,b,j]);
      return [d===16&&b===2*a&&t===2,(t===4?"":"x("+t+" s) = "+n(s)+" m · ")+"x(4 s) = "+d+" m · a₁ = "+a/2+" · a₂ = "+(b-a)/2+" m/s²",b===2*a?"斜率一致了，檢查面積。":"先讓三個點排成直線。"];
    });

  lab("freefall","雙塔合奏",
    "拍一張最後半秒的合照。金閘在高塔球通過時放開低塔球。把藍色快門移到任一塔，球通過後曝光半秒。讓兩球在曝光結束時同時首次觸地。",
    "同一拍內兩球下落的距離不同。高塔球先加速了一段時間，所以最後半秒的光跡更長。",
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
          const key=i?"low":"high",label=i?"放開低塔球":"放開高塔球";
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
        u.drag("relay","低塔放球光閘",211,slit,(_,y)=>[-1,-1,stop(0,y),side,frame]);
        u.drag("shutter","雙塔相機快門",eyeX,eye,(x,y)=>{
          const i=Number(x>=173);
          return [-1,-1,gate,i,stop(i,y)];
        });
        u.btn("expose","放球拍照",()=>[opens+1,max(-1,opens+1-gate),gate,side,frame]);
        u.tap("lift","收回兩球",240,26,()=>[-1,-1]);
        if(release==null){
          u.legacy("gate","光閘觸發放球",(_,y)=>[stop(0,y),0]);
          u.legacy("step","前進半秒",()=>[-1,-1],"btn");
        }
        W(358,56,"A → B  "+gate/2+" s",gold,16);
        W(358,84,(side?"B":"A")+" + "+frame/2+" s",blue,16);
        const won=a===4&&b===elapsed;
        const result=!shot?"灰點保留上一輪的高塔球影像。兩座塔的刻痕都相隔半秒。":
          gate+elapsed!==4?gate+elapsed>4?"低塔球會較晚到。先調金閘，讓兩塔的觸地時刻一致。":
          "低塔球先到。金閘讓它提早了多久？":
          a>4?"曝光結束前已經觸地。快門要往較高處移。":
          "快門開啟時，兩球還各剩多少落距？";
        const seen=i=>n(max(0,Y(i, min(i?2:4,opens+1-i*gate))-Y(i,min(i?2:4,opens-i*gate)))/7.5,3);
        return [won,"前次 B 落地"+" "+elapsed/2+" s · A → B "+gate/2+" s · "+(side?"B ":"A ")+"曝光"+" "+opens/2+"–"+(opens+1)/2+" s"+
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
          if(b<=0)u.drag("gate","光閘觸發放球",211,gate,(_,y)=>{
            const time=2*sqrt(max(0,y-top)/(7.5*4.9));
            return [snap(time,0,4),0];
          });
        }
        if(a>=0&&b>=0)W(354,128,"Δt = "+n((a-b)/2)+" s",blue,16);
      }
      const next=v=>v<0?-1:min(v+1,9),miss=a>4||b>2;
      u.btn("step","前進半秒",miss?null:()=>[next(a),next(b)]);
      u.tap("lift","收回兩球",240,26,()=>[-1,-1]);
      const sec=(v,limit)=>v<0?"—":min(v,limit)/2+" s / "+n(4.9*min(v,limit)**2/4,3)+" m";
      return [a===4&&b===2,(archive?"舊題用半秒連拍，讓兩球同拍落地。"+" · ":"")+"A · "+sec(a,4)+"    B · "+sec(b,2),miss?"已錯過同步時刻，收球再試。":"把兩張半秒照片之間的落距和前一拍比較。為什麼高塔落下一半時才放低塔球，兩球不會同步？"];
    });

  // In both views the tracked point can graze either edge of the opening.
  // Moving a constrained apex and back may leave a few ulps of difference.
  function windowShot(vx,vy){
    const range=vx*vy/5,h=vy*10/vx-500/(vx*vx);
    return {range,h,pass:abs(h-5)<=.5+1e-10};
  }
  kit.studio.windowShot=windowShot;
  lab("projectile","穿窗進籃",
    "沿藍箭頭拉動初速，只改速率。再上下拖動頂點，裝置會保持無牆射程並調整仰角。試投，讓球穿過 10 m 處的窗，落在 20 m 靶心前後半公尺內。",
    "仰角不變時，速率改變會同時移動頂點和落點。鎖定射程後，降低頂點會縮短飛行時間，水平分速就必須加大。",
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
      W(377,226,retry?"靶心 20 ± 0.5 m":"無牆 R₀ 20–22 m",band,18);
      if(!shown)W(379,174,"靶心 20 m",gold,17);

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
        W(69,17,range<10?"未到牆":(hit?"撞牆 y=":"過窗 y=")+wallHeight+" m",contact,17);
        if(hit||retry){
          const trial=retry&&(!f||!hit),color=hit?blue:dim;
          const distance=trial?u.prior[0][0]*u.prior[0][1]/5:range;
          L(281,17,292,17,color,2.6);L(299,17,310,17,color,2.6);
          W(389,17,(trial?"試投 R₀ ":"無牆 R₀ ")+n(distance)+" m",color,17);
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
          u.drag("apex","移動軌跡頂點",39+8.5*range,203-17*H,former);
        }else{
          // The pneumatic lever scales the measured velocity vector.
          // The apex linkage changes angle at fixed vx*vy, so it cannot
          // repair an incorrect range by moving towards the target.
          const tip=[39+10*vx,203-10*vy];
          A(39,203,...tip,blue,2.4);
          u.drag("aim","沿原方向改速",...tip,(x,y)=>{
            const ratio=((x-39)*vx+(203-y)*vy)/(10*mag*mag);
            const lo=max(5/vx,8/vy,sqrt(12/range)),hi=min(14/vx,14/vy,sqrt(24/range));
            const scale=trim(max(0,ratio),lo,hi);
            return [vx*scale,vy*scale,0,1];
          },n(mag)+" m/s");
          if(rig==null)u.legacy("apex","移動軌跡頂點",former);
          else{
            const X=39+8.5*range,Y=203-17*H;
            L(X,35,X,155,violet,1.3,true);C(X,Y,6,violet,ink);
            u.drag("apex","定射程調頂點",X,Y,(_,y)=>{
              const speed=trim(sqrt(max(0,(203-y)*20/17)),max(8,5*range/14),min(14,range));
              return [5*range/speed,speed,0,1];
            },n(H)+" m");
          }
          u.btn("shoot","投球",f?null:()=>[vx,vy,1,1]);
          return [!!f&&pass&&abs(range-20)<=.500001,
            "vₓ = "+n(vx)+" · vᵧ = "+n(vy)+" m/s · R₀ = "+n(range,3)+" m · H = "+n(H)+" m · y₁₀ = "+wallHeight+" m",
            range<19.499999?"射程不足。沿箭頭向外拉，若已到限位，先用頂點調整仰角。":
            abs(range-20)>.500001?"沿初速箭頭往回拉，整條弧會縮短。頂點在無牆射程的中點。":
            !pass?"射程已合適。上下拖頂點時，水平分速和飛行時間如何互補？":
            "弧線是預覽，試投後再比對上次的軌跡。"];
        }
        return [!!f&&pass&&abs(range-20)<=.500001,
          "H = "+n(H)+" m · y₁₀ = "+wallHeight+" m · R₀ = "+n(range)+" m",
          pass?"比較落點和頂點的水平位置，左右移動頂點。":
          "頂點在理想射程的中間。先調頂點左右，再看球經過牆時的高度。"];
      }
      L(39,203,39+vx*10,203,dim,1.4);
      L(39+vx*10,203-vy*10,39+vx*10,203,dim,1.4);
      P([[31+vx*10,203],[31+vx*10,195],[39+vx*10,195]],dim,1);
      A(39,203,39+vx*10,203-vy*10,blue);
      u.drag("aim","調整初速向量",39+vx*10,203-vy*10,(x,y)=>[snap((x-39)/10,5,14),snap((203-y)/10,4,14),0],"("+vx+", "+vy+") m/s");
      u.btn("shoot","投球",()=>[vx,vy,1]);
      return [!!f&&pass&&abs(range-20)<=.5,"vₓ = "+vx+" · vᵧ = "+vy+" m/s"+(f?" · x = "+n(min(range,pass?range:10))+" m · R₀ = "+n(range)+" m"+(range>=10?" · y₁₀ = "+wallHeight+" m":""):""),!f?"拖動箭頭後試投。":!pass?"先調整抵達窗口所需的時間和高度。":"已穿窗，再調整水平射程。"];
    });

  lab("relative-motion","繞過沙洲",
    "畫藍色對水航線。從碼頭拖到河心虛線，轉向再拖到對岸，可分兩筆。橫渡分速 4 m/s，水平分速 −6～0 m/s，水流和前輪相同。讓實際航線全程離沙洲中心至少 7 m，回到正對岸。",
    "落腳點由兩段對水位移和水流合成。先順流再逆流，或先逆流再順流都能過河。半途沒撞上，還得檢查兩段最靠近沙洲的位置。",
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
        C(...v,6,mint);u.tap("again","返回碼頭",57,207,()=>[0,0,0,z,1]);
        if(leg<2)u.trace("pilot","畫對水航線",leg?water:240,leg?120:200,pts=>{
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
          "最近"+" "+(leg===2?n(d):"—")+" m",hit?"航線進了金圈。轉折點看似安全，整段航線也安全嗎？":
          leg===2?"藍線的水平位移要抵銷兩段水流。返回碼頭可重畫。":
          "金色虛線是前輪的實際航線。每 5 秒，水流把藍線終點往右推多少？"];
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
        const key=["left","hold","right"][i],label="水平分速"+vx+" m/s";
        if(leg&&u.phase===1&&i===1){
          u.legacy(key,label,()=>[2,p,p+d,z],"tap");u.tap("coast",label,x,y,()=>[2,p,p+d,z,1]);
        }else u.tap(key,label,x,y,()=>leg?[2,p,p+d,z]:[1,d,0,z]);
      });
      u.tap("again","返回碼頭",57,207,()=>[0,0,0,z]);
      L(130,224,310,224,dim);for(let i=0;i<=12;i++)L(130+15*i,220,130+15*i,228,dim);
      if(!leg)u.drag("drift","預測水平漂移",220+3*z,224,x=>[0,0,0,snap((x-220)/15,-6,6)*5]);
      else C(220+3*z,224,6,gold);
      W(58,61,"Δx* = "+z+" m",gold,15);
      return [leg===2&&q===0&&z===q,(u.final?"舊題用底尺預測，分兩段選航向。"+" · ":"")+"Δx* = "+z+" m · t = "+leg*5+" s · Δx = "+(leg===2?q:p)+" m",leg===1&&!p?"藍箭頭表示相對水的位移，金箭頭表示水流帶走的距離。兩者合成後正好撞上沙洲，下一段會從哪裡出發？":"要改預測先返回碼頭。船對水的水平分速還要加上河水速度。"];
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
        const suffix=right?"B":"A",name=right?"對摺右邊缺口":"對摺左邊缺口";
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
    u.drag("snip","紙帶裁刀",head,23,(x,y)=>{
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
    u.drag("overlay","右段紙帶 B",...handle,(x,y)=>{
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
      u.drag("guess","缺孔預測針",X(pos),216,x=>{
        const mark=snap((x-48)/14,0,25)||26;
        return [...s.slice(0,3),mark,...s.slice(4)];
      },pos?"x* = "+pos+" cm":"x* = —");
    }
    const read="A = "+a+" cm · B = "+b+" cm";
    if(!valid)return [false,read+" · "+cut+" cm · "+"切口沒有打點，不能直接讀出用時。",""];
    if(!on)return [false,read+" · "+"兩段各用 0.20 s，將 B 放到 A 下方。",""];
    if(!joined)return [false,read+" · "+"B 相對 A 的首尾偏移"+" "+(shift-(b-a)/2)+" / "+(shift+(b-a)/2)+" cm",""];
    return [false,(start?"起點對齊":"終點對齊")+" · B − A = "+gap+" cm · "+"平均速度"+" A "+a/duration+" cm/s · B "+b/duration+" cm/s",""];
  }

  lab("ticker-tape","紙帶補點師",
    "第一段孔距是 1 cm，之後的孔距每拍增加 Δd。轉動進紙輪，讓 B 比 A 多出的長度和剛量到的一樣，並對準全部舊孔。把光閘移到下一拍。",
    "兩段用時相同，較長的那段平均速度較大。等加速度下，兩段的平均速度就是各段正中時刻的速度。紙帶正在加速，前一拍走得較短，所以缺孔落在距離中點之前。",
    [0,0,0,26,29,0,0,2,13],[["feed",110,148],["advance",406,20]],(state,u)=>{
      const [left,right,acc,v1=26,next=29,c1=left?5:3,c2=right?17:21,scale=0]=state;
      const edition=u.final?u.prior[0]?.[7]:scale;
      if(!u.final&&edition===2)return cutSamples(state,u);
      if(edition===1)u.archiveRecent?.();
      else if(!edition)u.archive?.();
      if(u.final&&!u.prior[0]?.[7])u.archive?.("每 0.10 s 打一孔。拖模板，左右改加速度 a，上下改 0.10 s 時的速度 v₁。對準 1、9、25 cm 舊孔，金圈是摺痕，紫線保留先前的預測。把光閘移到下一拍的打點處。");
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
          const label=i?"對摺右邊缺口":"對摺左邊缺口";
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
          u.drag("guess","缺孔預測針",x(pos),216,X=>abs(X-x(pos))<5?state:[left,right,0,snap((X-46)/10,1,25),29,c1,c2,...(scale?[1]:[])]);
        }
        return [false,"x / cm · 0, 1, 9, 25 · "+(left?"40":"—")+" / "+(right?"80":"—")+" cm/s",
          "每個缺口橫跨兩拍。平均速度是全段位移除以兩拍的時間。"];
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
      const gate=value=>u.drag("advance","下一拍光閘",x(next),20,X=>[left,right,acc,v1,snap((X-46)/10,26,40)],value);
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
        u.drag("feed","進紙輪",...tip,(x,y)=>{
          const r=hypot(x-68,y-172);
          if(r<12||r>83)return state;
          const angle=(Math.atan2(y-172,x-68)*180/pi+230)%360;
          const d=angle>320?0:snap(angle/10,0,28)/10;
          return [left,right,d,10+5*d,next];
        },"Δd = "+acc+" cm");
        gate("x₆ = "+next+" cm");
        const target=aligned&&extra===gap;
        return [target&&matched,"Δd = "+acc+" cm · a = "+acc+" m/s² · x / cm · "+p.join(", ")+" · x₆ = "+next+" cm · "+compare,
          target?"比較最後三段點距。每拍多走幾公分？光閘要放在從原點量起的下一孔。":"兩段各用兩拍，兩段的中間時刻又相隔兩拍。比較第二、三格與第四、五格的孔距，兩段長度差包含幾份 Δd？"];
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
        u.drag("spacing","末段紙條與斜尺",end,Y(4),X=>{
          const d=snap((X-88)/9.6,0,28)/10;
          return [left,right,d,10+5*d,next];
        });
        return [matched,"Δd = "+acc+" cm · a = "+acc+" m/s² · x / cm · "+p.join(", ")+" · x₆ = "+next+" cm",
          aligned?"比較最後三段點距。每拍多走幾公分？光閘要放在從原點量起的下一孔。":"摺痕平分距離。兩段平均速度相差多少？兩段的中央時刻相隔兩拍，把速度差分成兩份，換算成每拍多走的距離。"];
      }
      R(106,130,270,90,steel,dim);
      for(let i=0;i<=28;i++)L(106+270*i/28,i%4?214:130,106+270*i/28,220,dim,1,true);
      for(let i=0;i<=10;i++)L(106,130+9*i,i%2?114:376,130+9*i,dim,1,true);
      const x0=106+270*acc/2.8,y0=220-4.5*(v1-14);
      L(106,y0,x0,y0,gold,2);L(x0,220,x0,y0,mint,2);
      W(50,155,"v₁ ↑",gold);W(50,187,v1+" cm/s",gold,15);
      W(429,155,"a →",mint);W(429,187,acc+" m/s²",mint,15);
      u.drag("pitch","速度與加速度模板",x0,y0,(x,y)=>[left,right,snap((x-106)*28/270,0,28)/10,14+2*snap((220-y)/9,0,10),next]);
      return [matched,"v₁ = "+v1+" cm/s · a = "+acc+" m/s² · x / cm · "+p.join(", ")+" · x₆ = "+next+" cm",
        aligned?"比較最後三段點距。每拍多走幾公分？光閘要放在從原點量起的下一孔。":
        "兩段平均速度就是 0.20 s 和 0.40 s 當下的速度。先算這兩拍之間的加速度，別忘了把 cm 換成 m。再往回推一拍求 v₁。"];
    });

  lab("measurement-error","校正雙旋鈕",
    "右座換回 100 mm。兩旋鈕從剛才的設定算起，連桿保持先前短量塊的示值。校正兩盤，實測閉合與 100 mm 都要準。",
    "零點修正固定偏移，第二個標準件才能檢查倍率。換設定後必須重測兩端。",
    [2,98,0,100],[["balance",240,161],["empty"],["gauge"]],([o,k,m,length],u)=>{
      // The knobs show *changes* relative to the reference trial. Their
      // absolute error and gain must be inferred from the two contacts.
      const [oldO,oldK,mask,cal=100]=u.prior[0]||[2,98];
      const live=length!=null,ref=length??100;
      if(!live)u.archive?.(u.final?"兩盤刻度以剛才的設定為零。調旋鈕，或移動中央連桿讓長件示值不變。重測兩端，讓閉合與 100 mm 量塊都讀準。":"可以調整零點與倍率。找出一組讓長件剛好讀準、短件卻不準的設定。兩端都要實測。",null,u.final?null:"先驗兩端再調旋鈕，兩種偏差可能剛好相消。");
      const O=live&&u.final?oldO:0,K=live&&u.final?oldK:100;
      const read0=()=>[o,k,m|1],read1=()=>[o,k,m|2];
      const zero=x=>[snap((x-132)/15,-5,5),k,0];
      const gain=x=>[o,100+snap((x-348)/15,-5,5),0];
      if(live&&!u.final){
        u.legacy("short","校驗 0 mm",read0,"tap");u.legacy("long","校驗 100 mm",read1,"tap");
        u.legacy("zero","零點",zero);u.legacy("gain","倍率",gain);
        Lmark();
      }
      function Lmark(){
        L(462,24,462,105,dim,3);
        for(let j=0;j<=3;j++)L(450,24+j*27,464,24+j*27,dim,2);
        const y=132-ref*1.08;
        R(451,y-6,21,12,gold,bg);
        u.drag("blocks","量塊架",462,y,(_,q)=>{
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
        if(steps.length>1)u.drag("balance","反向連桿",240,y,(_,q)=>{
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
        if(lo<hi)u.drag("link","保住長件示值",240,y,(_,q)=>{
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
          u.tap(i?"gauge":"empty",i?"接觸量塊":"閉合量爪",x+62,62,()=>[o,k,m|1<<i,ref]);
          marks(x-75,x+75,153,2,j=>signed(-5+5*j));
          W(x,210,(i?"Δk ":"Δz ")+signed(diff)+(i?" %":" mm"),i?gold:mint);
          u.drag(i?"span":"tare",i?"倍率":"零點",x+15*diff,153,p=>{
            const value=snap((p-x)/15,-5,5);
            return value===diff?[o,k,m,ref]:i?[o,K+value,0,ref]:[O+value,k,0,ref];
          },signed(diff)+(i?"%":" mm"));
          continue;
        }
        u.tap(i?"long":"short","校驗"+" "+i*100+" mm",x+62,62,()=>[o,k,m|1<<i]);
        marks(x-75,x+75,153,2,j=>signed((i?95-oldK:-5-oldO)+5*j));
        W(x,210,(i?"Δk ":"Δz ")+signed(shifts[i])+(i?" %":" mm"),i?gold:mint);
        u.drag(i?"gain":"zero",i?"倍率":"零點",x+15*(i?k-100:o),153,a=>i?[o,100+snap((a-x)/15,-5,5),0]:[snap((a-x)/15,-5,5),k,0]);
      }
      return [m===3&&o===0&&k===100,(live?"L = "+ref+" mm · ":"")+"Δz = "+signed(shifts[0])+" mm · Δk = "+signed(shifts[1])+"%"+(m?" · "+(m&1?o:"—")+" / "+(m&2?o+k*ref/100:"—")+" mm":""),m===3?"先看短件偏多少，再處理長件的額外誤差。":"換了旋鈕設定，兩塊標準件都要重驗。"];
    });

  lab("terminal-velocity","貨傘接力區",
    "離地 6 m 以下仍有同一陣側風。選傘、設開傘高度，沿上軌移動投放點。讓貨物在 4 s 著地，鉛直降速不超過 2 m/s，水平落點離原點不超過 0.25 m。",
    "風只吹最下方 6 m。開傘位置若在風層中，先後兩段都會漂移。用上次的漂移量和受風時間就能估出風速。",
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
        u.drag("rail","沿軌移動吊鉤",X(launch),20,p=>[h,k,0,snap((p-133)/3,-20,0)/4]);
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
      if(u.final)u.drag("cord","開傘高度",200,198-10*h,(_,y)=>prepare(snap((198-y)/10,1,16),k));
      [1,2,3].forEach((m,i)=>{
        const x=251+i*83;
        R(x-36,22,72,126,m===k?steel:bg,m===k?mint:dim);
        const c=m===k?mint:dim;
        P(Array.from({length:21},(_,j)=>[x-10*m*cos(pi*j/20),59-19*sin(pi*j/20)]),c,2,m===k?"#155856":steel,true);
        for(const d of [-1,1])L(x+10*d*m,59,x,71,c,1);
        L(x,40,x,58,c,1);
        W(x,85,"b × "+m*m,ink,14);
        u.tap("canopy"+i,"阻力係數 × "+m*m,x,120,()=>prepare(h,m));
      });
      let prior="";
      if(u.final){
        if(x==null)u.legacy("drop","試降",f?null:()=>[h,k,1],"btn");
        u.btn("dispatch","試降",f?null:()=>[h,k,1,launch]);
        const trial=chuteFlight({final:false},...u.prior[0]);
        prior="前次受風"+" "+trial.low+" s → "+trial.drift+" m · x₀ = "+launch+" m · ";
      }else u.btn("drop","試降",f?null:()=>[h,k,1]);
      if(f){W(278,177,n(total)+" s",gold);W(388,177,n(speed)+" m/s",mint);
        if(!old)W(331,207,n(low)+" s → "+n(drift)+" m",blue,16)}
      return [!!f&&near(total,4)&&speed<=2&&abs(landing)<=.25,
        prior+"h = "+h+" m · b × "+k*k+(f?" · t = "+n(total)+" s · v = "+n(speed)+" m/s · "+(u.final?"":"受風"+" "+n(low)+" s · ")+"x = "+n(landing)+" m":""),
        !f?"高度線以上用收傘速率，以下改用開傘速率。":speed>2?"先換一頂能把著地速率降到限制內的傘。":
        !near(total,4)?"開傘越早，慢速下降的路程越長。":
        "下方藍區才有側風。比較總時間和受風時間，位移該用哪一個算？"];
    });

  lab("motion-sensor","定位舞台上的演員",
    "紅圈標出上一輪的估計位置。沿舞台上緣和右緣移動接收站，把時窗對準實測脈衝，避開估計位置的預測回音。將演員放到兩站都吻合的格點。每格 1 m，聲速 340 m/s。",
    "兩個候選點在第一站的回音重疊。第二站若也在兩點的中垂線上，移動時窗仍然分不出哪個是真的。",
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
          u.drag("receiver","周界聲納",X,Y,(p,r)=>{
            const z=384-p>r-16?5+snap((384-p)/36,0,3):snap((196-r)/36,0,5);
            return [x,y,z,q];
          });
          u.drag("scope","接收時窗 ±1.5 ms",pos(q),216,p=>[x,y,j,snap((p-36)/3.5,0,100)/2]);
          u.drag("target","定位演員",px,py,(p,r)=>[snap((p-96)/36,1,7),snap((196-r)/36,1,4),m,...(delay!=null?[delay]:[])]);
          if(delay==null)for(let i=0;i<3;i++)u.legacy("station"+i,"聲納 "+"BCD"[i],()=>[x,y,i],"tap");
          return [right&&inGate&&reject,"A "+echo(0,0,3,4)+" ms · "+"紅圈"+" "+other+" · "+"實測"+" "+time+" · "+"演員"+" ("+x+", "+y+") "+signal+" · "+"時窗"+" "+q+" ± 1.5 ms",
            time===other?"兩個脈衝對齊了，沿邊移站拉開它們。":
            !reject?"藍框內還有紅圈的預測回音。換個測站位置，或把時窗移開。":
            !inGate?"時窗只接收中心前後 1.5 ms。用實測脈衝決定接收時間。":
            "保留第一站的距離，再看哪一格的第二站回音落在框內。"];
        }
        W(118,220,echo(0,0,3,4)+" ms",mint,14);
        for(const [i,[a,b]] of stations.entries()){
          const X=96+36*a,Y=196-36*b;
          if(i!==1){
            for(let j=0;j<2;j++)path(12,q=>[X-(15+8*j)*cos(q-.5),Y+(15+8*j)*sin(q-.5)],i===m?gold:dim,1.5);
          }
          W(X+(i===1?-31:32),Y,["B","C","D"][i],i===m?gold:dim);
          u.tap("station"+i,"聲納 "+["B","C","D"][i],X,Y,()=>[x,y,i]);
        }
        L(px-16,py,px+16,py,ink);L(px,py-16,px,py+16,ink);
        u.drag("target","定位演員",px,py,(a,b)=>[snap((a-96)/36,1,7),snap((196-b)/36,1,4),m]);
        const first="A · "+echo(0,0,x,y)+" / "+echo(0,0,3,4)+" ms";
        if(m<0)return [false,first,"找一座離兩個候選點距離不同的聲納。"];
        const [a,b]=stations[m],actual=echo(a,b,3,4),same=actual===echo(a,b,sx,sy);
        W(345,220,["B","C","D"][m]+" · "+actual+" ms",gold,14);
        L(96+36*a,196-36*b,px,py,gold,1,true);
        return [!same&&x*x+y*y===25&&echo(a,b,x,y)===actual,
          "舊題選第二站對照回音，無須設時窗。"+" · "+"推算／實測 "+first+" · "+["B","C","D"][m]+" · "+echo(a,b,x,y)+" / "+actual+" ms",
          same?"這個站到兩個候選點一樣遠，換個觀測位置。":"沿著第一條圓弧，找出到第二站的來回時間也吻合的格點。"];
      }
      {
        const a=96,r=5,c=mint;
        u.tap("left","左側聲納",a,196,()=>[x,y,1]);
        if(m){
          W(a,225,n(2000*r/340)+" ms",c);
          path(40,f=>[a+36*r*cos(f*pi/2),196-36*r*sin(f*pi/2)],c);
        }
      }
      L(px-23,py,px+23,py,dim);L(px,py-19,px,py+19,dim);
      u.drag("target","定位演員",px,py,(a,b)=>[snap((a-96)/36,1,7),snap((196-b)/36,1,4),m]);
      return [false,"x = "+x+" m · y = "+y+" m"+(m?" · A "+n(10000/340)+" ms":""),"單一回音只決定距離，還得從另一側測一次。"];
    });

  lab("reaction-time","提前送出煞車訊號",
    "模型車載著玻璃，以原速通過 19 m 測速門，停在 35 ± 1 m。減速度不能超過 4 m/s²。調煞車桿，再移光柵或逐拍發訊。延遲和上輪相同。",
    "等間距的印記量出反應距離。減速開始得太早會在測速門前失速，開始得太晚又得急煞。減速度變小時，只有藍段變長。",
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
          if(b<0)u.drag("pressure","煞車桿",X(brake),53,x=>[t,b,2+snap((x-339)/7,0,16)/4]);
        }
        if(b<0){
          const x=46+7*d;
          L(46,81,46+70*limit,81,dim,1,true);
          for(let i=0;i<=2*limit;i++)L(46+35*i,77,46+35*i,85,dim,1.5);
          L(x,81,x,129,mint,1.5,true);
          R(x-12,75,24,12,steel,mint);
          u.drag("trip","移動發訊光柵",x,81,p=>{
            const when=freight?snap((p-46)/7,0,20)/10:snap((p-46)/35,0,7)/2;
            return freight?[when,when,j]:[when,when];
          });
        }
      }else if(done){
        const x=46+7*(j??10);
        ribbon(46,207,film,j??10);
        if(split){
          C(x,207,8,"none",gold,2);
          u.drag("seam","反應段終點",x,207,p=>[t,b,snap((p-46)/7,0,20)]);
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
      if(b<0&&t<=limit)u.tap("brake","發出煞車訊號",95,36,()=>state(t,t));
      u.btn("tick","前進半秒",b<0&&t<limit?()=>state(t+.5,b):null);
      if(u.final)u.btn("finish","模擬到停車",b>=0?()=>state(b+delay+run,b):null);
      else {
        u.btn("print","模擬到停車",b>=0&&!done?()=>[b+3,b,0]:null);
        if(!split)u.legacy("finish","模擬到停車",b>=0?()=>[b+3,b]:null,"btn");
      }
      u.tap("resetCar","回發車點",422,196,()=>state(0,-1));
      const info="t = "+n(t)+" s · x = "+n(d)+" m";
      if(!u.final){
        const why=!split?"":j===10?"最後一段等距印記後，間隔開始縮短。":j<10?"分界後還有等速段。":"分界前已經減速。";
        return [false,info+(split?" · "+"反應段"+" "+j+" m · "+why:""),"比對印記"];
      }
      const pass=done&&near(d,35,1);
      if(!freight)return [pass,"舊題空車以 5 m/s² 煞停，目標 35 ± 1 m。"+" · "+info,"原試車紀錄的減速度固定為 5 m/s²。"];
      return [pass&&speed===10&&brake<=4,info+" · "+brake+" m/s²"+(done?" · v₁₉ = "+n(speed)+" m/s · Δx = "+n(d-35)+" m":""),
        !done?"比較下方的黃色反應距離與測速門位置。":
        speed<10?"車還沒過門就開始減速。能把發訊推遲，並保留足夠的煞車距離嗎？":
        brake>4?"急煞會損壞玻璃。降低減速度，重新估算藍段。":
        d>36?"煞停太晚。提早發訊和加強煞車，哪種會縮短藍段？":
        "比較反應距離和實際煞車距離。"];
    });

  lab("chase-and-meet","行進間交棒",
    "乙的起跑架留在原地。轉右下發令盤，決定乙比甲早或晚幾秒起跑。每格 ⅛ 秒。拖甲手中的接力棒，選擇兩人同位置且同速的交棒點。",
    "相遇需要位置相同，平順交棒還要速度相同。速度差積出的面積決定起跑間距。",
    [4,2,0],[["startDelay",421,162],["relay",224,201]],([d,t,m,e],u)=>{
      const timed=e!=null,age=t+(e||0)/8;
      if(u.final&&!timed)u.archive?.("甲從 0 m 以 8 m/s 等速跑。乙從你標的位置靜止起跑，加速度 2 m/s²。兩人同時出發，調整交棒時刻，須同位置又同速。");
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
        u.drag("relay","選交棒點",X,201,x=>[d,snap((x-38)/6,8,40)/8,0,e],a+" m");
        u.drag("startDelay","乙提前秒數",...arm(e),(x,y)=>{
          if(hypot(x-411,193-y)<12)return [d,t,0,e];
          return [d,t,0,snap(Math.atan2(x-411,193-y)*10/pi,-8,8)];
        },e/8+" s");
        u.legacy("lead","移動乙起跑點",x=>[snap((x-38)/6,0,24),2,0]);
        u.legacy("clock","交棒時刻",x=>[4,snap((x-98)/57+1,1,6),0]);
        return [a===b&&age===4,"d = "+d+" m · t₁ / t₂ = "+t+" / "+age+" s · Δx = "+n(b-a,3)+" m · Δv = "+(2*age-8)+" m/s","乙加速多久才會與甲同速？把這段位移加上原來的起跑間距，再找甲何時跑到這裡。"];
      }
      marks(98,383,201,5,i=>i+1+" s");L(38,89,182,89,dim);
      if(!u.final)u.legacy("lead","移動乙起跑點",x=>[snap((x-38)/6,0,24),t,0]);
      u.drag(u.final?"lead":"blocks","移動乙起跑點",38+6*d,89,x=>{
        const p=snap((x-38)/6,0,24);return [p,t,!u.final&&p===d?m:0];
      },d+" m");
      u.drag("clock","交棒時刻",98+57*(t-1),201,a=>[d,snap((a-98)/57+1,1,6),m],t+" s");
      if(m)L(38+48*m,22,38+48*m,161,gold,2,true);
      u.btn("mark","超車留影",a===b&&2*t<8&&!m?()=>[d,t,t]:null);
      return [a===b&&8===2*t,(m?"t₁ = "+m+" s · ":"")+"t = "+t+" s · d = "+d+" m · Δx = "+(b-a)+" m · Δv = "+(2*t-8)+" m/s",a===b?"兩人並排了，箭頭是否一樣長？":u.final?"紫線是剛才兩次相遇的位置。交棒時兩排足跡要對齊，前後一秒的間距也要能反映兩人此刻同速。":"兩排足跡每秒記一次。找甲第一次追上時乙的足跡間隔，再留影看看間隔如何變。"];
    });

  lab("vernier-micrometer","藏在零點裡的直徑",
    "夾住軸心，先用右側補償螺桿抵銷剛量到的零差。每格 0.1 mm。再按主尺填整數，讓比線鏡的兩條短線對齊，登錄直徑。",
    "補償螺桿只挪動游標尺，不改變夾口間隙。閉合多讀多少，刻度就要反向移動多少。",
    [0,3,7],[["seat"],["comp",451,118],["main",280,145],["scope",250,108]],([m,a,b,z],u)=>{
      const live=z!=null,raw=m===2?6.5:.2;
      const base=52+22*(raw+(z||0)/10);
      const value=(m,a,b)=>live?[m,a,b,z]:[m,a,b];
      if(u.final&&!live)u.archive?.("夾住軸心，拖游標下的比線鏡找重合刻線，右上放大刻線間的偏差。游標每格 0.1 mm。用先前的閉合示值修正，再登錄直徑。","夾口閉合時已多讀 0.2 mm，要從夾軸時的 6.5 mm 扣掉偏差。");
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
        u.drag("scope","比線鏡與小數盤",cursor,108,x=>value(m,a,snap((x-base)/19.8,0,9)),b+" × 0.1 mm");
      }
      if(live){
        u.legacy("check","閉合檢查",()=>[1,a,b],"tap");
        u.tap("closeJaws","閉合檢查",27,79,()=>value(1,a,b));
        u.btn("seat","夾住軸心",m===2?null:()=>value(2,a,b));
        L(451,55,451,145,steel,4);
        for(let j=-5;j<=5;j++)L(442,100-9*j,454,100-9*j,j?dim:gold,1.6);
        W(452,47,"+",dim,15);W(452,158,"−",dim,15);
        R(444,96-9*z,14,8,gold,bg);
        u.drag("comp","補償螺桿",451,100-9*z,(_,y)=>[m,a,b,snap((100-y)/9,-5,5)],z/10+" mm");
      }else{
      u.tap("check","閉合檢查",27,79,()=>[1,a,b]);
      u.btn("clamp","夾住軸心",m?()=>[2,a,b]:null);
      }
      for(let i=0;i<2;i++){const y=145+52*i;W(436,y,i?"×0.1":"×1",i?mint:gold,14);marks(40,400,y,9,k=>k);u.drag(i?"fine":"main",i?"小數位":"整數位",40+40*(i?b:a),y,x=>i?value(m,a,snap((x-40)/40,0,9)):value(m,snap((x-40)/40,0,9),b),(i?b/10:a)+" mm");}
      if(live){
        const p=u.prior[0][2],correct=z===-p;
        const read="D₀ = "+p/10+" mm · Δ = "+z/10+" mm · D = "+a+"."+b+" mm";
        return [m===2&&correct&&10*a+b===63,read,m!==2?"閉合時可先試調補償量，再按夾住軸心。":!correct?"夾口不動。補償量要讓閉合示值加上修正後剛好為零。":"再找一次重合線。修正已經加到尺上，不要扣兩次。"];
      }
      return [m===2&&10*a+b===63,(u.final&&u.prior.length?"D₀ = "+u.prior[0][1]+"."+u.prior[0][2]+" mm · ":"")+"D = "+a+"."+b+" mm",m===2?"找重合的刻線，再扣除閉合讀數。":"先記下夾口閉合時的零點偏移。"];
    });

  lab("inertia","冰上搬運員",
    "冰橇繼續滑行。左圖從岸上設定球的初速，讓它回到原高度時由原車在 8 m 接回，兩者容許 0.1 m。右圖調跟拍車速，試拋時要拍到直上直下的球路。g＝10。",
    "球離手時已經跟著冰橇往右運動。空中沒有水平力，地面上的人會看見球保留這個速度，車上的人則看見它直上直下。",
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
          u.drag("camera","跟拍車速",361+29*cam,201,x=>{
            const c=snap((x-361)/29,-1,3);
            return [p,v,t,a,b,c===cam?f:0,c];
          },cam+" m/s");
          u.drag("launch","岸上看出手速度",tip,Y,(x,y)=>{
            const z=snap((x-px(p))/4,0,20)/5-v,h=snap((175-y)/5.5,5,28)/2;
            return [p,v,t,z,h,z===a&&h===b?f:0,cam];
          },n(ground)+", "+b+" m/s");
          u.btn("try","試拋",f?null:()=>[p,v,t,a,b,1,cam]);
          u.legacy("toss","車上拋球向量",(x,y)=>[p,v,t,snap((x-60-26*p)/4.8,-10,10)/5,snap((175-y)/5.5,5,28)/2,0]);
          return [!!f&&near(X,8,.1)&&near(cartX,8,.1)&&near(drift,0),
            "v₀ = ("+n(ground)+", "+b+") m/s"+(f?" · x = "+n(X)+" / "+n(cartX)+" m · Δxc = "+n(drift*T)+" m":""),
            "左圖在岸上，右圖跟著相機。先比球和冰橇的水平速度，再看相機要追上誰，才能讓球在畫面中不偏移。"];
        }
        u.archive?.("沿用第 2 秒末的冰橇速度。從車上看，拖出拋球的相對初速再試拋。冰橇持續滑行，球落回原高度時，要在 8 m 處由原車接回。兩個位置各容許 0.1 m，g＝10。");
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
        u.drag("toss","車上拋球向量",pos(p)+24*a,175-11*b,(x,y)=>[p,v,t,
          snap((x-pos(p))/4.8,-10,10)/5,snap((175-y)/5.5,5,28)/2,0]);
        u.btn("try","試拋",f?null:()=>[p,v,t,a,b,1]);
        return [!!f&&near(X,8,.1)&&near(cartX,8,.1),
          "u = ("+a+", "+b+") m/s"+(f?" · x = "+n(X)+" / "+n(cartX)+" m":""),
          "箭頭是相對於冰橇的速度。落下時先比球和冰橇誰在前，再比車和金框的位置。"];
      }
      const x=trim(102+28*p,40,435);
      R(22,97,437,30,"#16324a",dim);
      for(let j=0;j<11;j++)L(32+38*j,114,44+38*j,106,steel,1.4);
      rail(121);marks(102,438,135,6,i=>i*2);sled(x,121,mint);
      for(let j=0;j<6;j++)R(150+27*j,24,21,5,j<t?mint:steel);
      R(314,43,24,78,"none",gold);if(v)A(x,70,trim(x+14*v,20,458),70,mint);
      if(t<6)for(let i=0;i<3;i++)W(136+104*i,222,["−2 m/s","0","+2 m/s"][i],dim,14);
      if(t<6)[-1,0,1].forEach((a,i)=>u.tap(["left","glide","right"][i],["向左推","放手滑行","向右推"][i],136+104*i,197,()=>[p+v+2*a,v+2*a,t+1]));
      u.tap("return","回起點",42,39,()=>[0,0,0]);
      return [p===8&&v===0,"x = "+p+" m · v = "+v+" m/s · "+t+"/6",p===8?"位置正確了，檢查速度是否為零。":"每拍先改速度再滑行，不必每次都推。"];
    });

  // A shutter uncovers whole ports supplied at a regulated pressure.
  // Half of a former thrust setting is one port. Keep the measured forces
  // intact when the two shutters are locked for the load experiment.
  function thrustShutters(state,u){
    const [,a,b]=state,f=8*a-6*b;
    if(!a&&!b){
      u.legacy("east","右推力加 8 N",()=>[0,1,0],"tap");
      u.legacy("west","左推力加 6 N",()=>[0,0,1],"tap");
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
      u.drag(d<0?"portsR":"portsL",d<0?"左閘片，向右推":"右閘片，向左推",x,Y(opened),(X,y)=>{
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

  lab("newton2","組裝推進車",
    "兩噴嘴共用 26 N，載貨車由靜止出發。分流使加速度達上輪的五倍，過閘時同時熄火。移動光閘、試車，讓車在第 2 秒末到達 3 m。",
    "兩股推力的大小相加是噴嘴總出力，相減才是車的合力。載重後 5 kg 要有向右 10 N 的合力。",
    [0,0,0,1],[["divide",315,42],["cut",96,179],["run"]],(state,u)=>{
      const [m,a,b,gate,trial=0]=state;
      if(!u.phase&&state.length===4)return thrustShutters(state,u);
      const shutters=u.prior[0]?.length===4;
      const locked=shutters&&u.phase===1;
      if(!shutters)u.archiveRecent?.();
      if(u.final&&gate==null)u.archive?.("載貨後，兩噴嘴的推力大小合計 26 N。可各拉一支箭頭，也可移動底部的分流閥，在總出力不變下調整比例。讓車向右加速 2 m/s²。");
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
        if(!shutters)u.legacy("cargo","把貨物移到車上",(x,y)=>[mounted(x,y),a,b]);
        u.drag("hoist","把貨物移到車上",m?240:64,m?104:50,(x,y)=>mounted(x,y)===m?state:[mounted(x,y),a,b,gate??2,...(trial?[trial]:[])]);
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
        u.drag("divide","雙噴嘴分流閥",cut,42,x=>{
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
        u.drag("cut","熄火光閘",X(gate),179,x=>{
          const next=snap((x-48)/12,1,16)/4;
          return next===gate?state:[m,a,b,next];
        });
        C(430,120,18,trial?blue:mint);
        P([[426,112],[438,120],[426,128]],bg,1,bg,true);
        u.tap("run","從靜止試車",430,120,()=>[m,a,b,gate,1]);
        const read="xᵍ = "+gate+" m · ";
        return [trial&&near(acc,5*old)&&near(end,3),read+(trial?"a = "+n(acc)+" m/s² · tᵍ = "+(acc<=0||s+1e-7<gate?"—":n(t,3)+" s")+" · x₂ = "+n(end,3)+" m":"x₂ = —"),"熄火後保留過閘速率。先用上次的加速度算需要的合力，分流後再比較加速段與滑行段的長度。"];
      }
      if(u.final&&u.prior.length){
        const diff=a-b,total=a+b,lo=max(0,total-23),hi=min(23,total);
        if(hi>lo){
          const cut=90+300*a/total;
          L(90,221,cut,221,mint,8);L(cut,221,390,221,gold,8);
          W(55,221,"F₁",mint);W(424,221,"F₂",gold);
          u.drag("bypass","總推力分流閥",cut,221,x=>{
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
        u.drag("jetR","右推力",296+a*7,78,x=>[m,snap((x-296)/7,0,23),b]);
        u.drag("jetL","左推力",184-b*7,78,x=>[m,a,snap((184-x)/7,0,23)]);
        A(240,196,240+7*diff,196,blue);
        return [a+b===26&&diff===10,"F₁ + F₂ = "+(a+b)+" N · ΣF = "+diff+" N · a = "+n(diff/5)+" m/s²",
          "將總出力和合力分開看。向右的推力要多多少？"];
      }
      if(!u.phase)for(let i=0;i<2;i++){let d=i?-1:1,x=240-155*d;W(x,66,i?6*b+" N":8*a+" N");u.tap(i?"west":"east",i?"左推力加 6 N":"右推力加 8 N",240-90*d,121,()=>i?[m,a,(b+1)%4]:[m,(a+1)%4,b]);}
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
          if(!shutters)u.legacy("arrival","兩秒後的光閘位置",arrival);
          u.drag("timer","兩秒後的光閘位置",x,192,X=>abs(X-x)<6?state:[...arrival(X),1],p+" m");
        }
        W(locked?422:370,46,p+" m",blue,15);
        W(locked?422:370,73,gate==null&&m?"—":n(sqrt(2*p/accel),3)+" s",mint,15);
        if(shutters)return [false,"ΣF = "+f+" N · a = "+n(accel)+" m/s² · "+p+" m · "+n(sqrt(2*p/accel),3)+" s"];
      }else A(240,196,240+7*f,196,mint);
      return [false,"ΣF = "+f+" N · a = "+n(f/(2+3*m))+" m/s²","推進器有四檔，按到最高再按即關閉。先算載重後所需合力。"];
    });

  lab("incline","斜坡接平地",
    "把上次的墊子接在後段。選前段墊面，移接縫、調坡高，讓入後墊的速率和上次相差不超過 0.1 m/s，並停在 4 ± 0.1 m。亮點是等時照片。",
    "以相同速率進入同一塊墊子，滑停距離也相同。先用上次的距離定位接縫，再補回前段消耗的能量。",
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
          u.drag("splice","滑動接縫",seam,134,x=>[h,k,0,snap((x-184)/12.7,2,15)/4]);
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
        u.drag("height","拖動坡頂",21,Y,(_,b)=>[snap((178-b)/3,6,40)/2,k,0,joint],h/10+" m");
        u.tap("mat","更換墊面",165,35,()=>[h,1-k,0,joint]);
        u.btn("release","放車",()=>[h,k,1,joint]);
        const dv=speed-ref,ok=near(dv,0,.1);
        return [!!f&&ok&&near(d,4,.1),"h = "+h/10+" m · μ = "+mu+" · "+"接縫"+" "+joint+" m · "+
          (f?"v = "+(d+1e-9<joint?"—":n(speed,3)+" m/s")+" · d = "+n(d,3)+" m":"v = — · d = —"),
          !f?"紫色短尺記錄上次的滑停距離。若以原速進入後墊，接縫應在金線前多遠？":
          speed===0?"車已在前墊停下。增加落差或減少前段的摩擦損失。":
          !ok?dv<0?"到接縫時太慢。前墊消耗的能量尚未補足。":
          "到接縫時太快，和上次相比，進入後墊的動能更多。":
          "速率已吻合，再把上次的滑停距離從金線往回量。"];
      }
      W(267,101,"μ = "+(u.final?mu:"?"),gold);
      u.drag("rise","拖動坡頂",21,Y,(a,b)=>[snap((178-b)/6,3,20),k,0]);
      u.tap("mat","更換墊面",267,145,()=>[h,(k+1)%3,0]);
      if(u.final)u.btn("release","放車",()=>[h,k,1]);
      else{
        u.legacy("release","放車",()=>[h,k,1],"btn");
        u.btn("sample","放車",()=>[h,k,2]);
      }
      return [u.final&&f===1&&near(d,4,.1),(u.final?"舊題只用一塊墊面，停在 4 ± 0.1 m。"+" · ":"")+"h = "+h/10+" m · v = "+n(start,3)+" m/s · d = "+(f?n(d,3):"—")+" m","同一高度下，粗糙的墊面會讓車提早停下。"];
    });

  lab("incline-applied-force","不動的拔河",
    "鎖住上次的拉力。把外圈感測夾放在幾乎不需摩擦的位置（0.25 N 內），再轉板拍照，讓終點靜摩擦力與上次反向，大小相差不到 0.4 N。",
    "重力沿板分量等於拉力時，靜摩擦才是零。繼續降低右端，摩擦會先反向，接著拉力和重力改為朝同一端作用。",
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
          u.drag("sensor","摩擦換向感測夾",x,y,(x,y)=>[f,0,theta,snap(Math.atan2(120-y,x-220)*180/pi,-21,21)]);
          W(296,25,"φ = "+clip+"°",violet,16);
        }
        camera(40,120,m);
        block(p,0,49,35);A(...p(10,14),...p(10+11*f,14),gold);
        A(...p(0,46),...p(7*fr,46),abs(fr)>limit?red:mint,3);
        W(65,26,"F = "+f+" N",gold);
        W(145,211,"f₁ = +"+n(old)+" N",mint);
        W(319,211,"f₂ = "+(abs(fr)>limit?"×":n(fr)+" N"),abs(fr)>limit?red:blue);
        const rest=clip==null?[]:[clip];
        u.drag("tilt","升降右板端",...p(164),(x,y)=>[f,0,snap(Math.atan2(120-y,x-220)*180/pi,-32,32),...rest]);
        u.btn("photo","拍照存證",abs(fr)<=limit&&!m?()=>[f,1,theta,...rest]:null);
        if(clip!=null){
          const at=19.6*sin(rad(clip))-f,seen=clip>=theta;
          return [!!m&&seen&&abs(at)<=.25&&fr<0&&abs(old+fr)<.4,"θ = "+theta+"° · f = +"+n(old)+" → "+(abs(fr)>limit?"×":n(fr)+" N")+" · φ = "+clip+"° · f(φ) = "+(m&&seen?n(at,3)+" N":"—"),
            abs(fr)>limit?"需要的摩擦力超過靜摩擦上限，終點會滑動。":
            !m?"板從 30° 掃到終點，路過感測夾才讀取摩擦力。沿板向右為正。":
            !seen?"還沒轉到感測夾就停了。":
            abs(at)>.25?at>0?"經過感測夾時重力沿板分量仍較大。往哪個方向轉會減小它？":
            "經過感測夾時拉力已經占上風。水平板上還有什麼力沿板？":
            "感測夾已經對準，現在比較起終點的摩擦力。"];
        }
        return [!!m&&fr<0&&abs(old+fr)<.4,"舊題只拍終點，讓摩擦力反向等大。"+" · θ = "+theta+"° · fₛ max = "+n(limit)+" N · "+(m?"✓":"—"),
          "沿板朝右為正。試著讓板跨過水平位置，再比較重力沿板的分量和金色拉力。"];
      }
      const p=ramp(30,321,47,212),fr=9.8-f,ok=abs(fr)<=4.9*cos(pi/6)*2;
      block(p,105,56,39);A(...p(105,15),...p(105+6*f,15),gold);
      A(...p(105,47),...p(105+fr*7,47),ok?mint:red);
      L(...p(133,18),...p(152+7*f,18),gold);
      S(...p(134,18),...p(147+7*f,18),7,5,ink);
      camera(384,74,m);
      for(let i=0;i<2;i++)W(386,124+i*34,(m&1<<i?"✓ ":"")+"f "+(i?"↙":"↗"),m&1<<i?mint:dim);
      u.drag("ring","沿坡拉環",...p(152+7*f,18),(a,b)=>{
        const next=snap(((a-47)*cos(pi/6)+(212-b)*.5-152)/7,0,22);
        return [next,m>=4&&next!==f?0:m];
      });
      u.legacy("photo","拍照存證",ok?()=>[f,m|(fr>0?1:2)]:null,"btn");
      u.btn("record","拍照存證",ok?()=>[f,fr>0?5:6]:null);
      return [m===3,"F = "+f+" N · "+(ok?"f = "+n(fr)+" N":"|f| > fₛ max"),"靜止時才能拍照，綠箭頭是靜摩擦力。"];
    });

  lab("table-hanger","從車上移砝碼",
    "總質量 5 kg、每片 0.2 kg，μₛ＝0.3、μₖ＝0.25。下方分隔線左側留在車上，右側轉入懸籃。分好砝碼，再沿尺放置光電門，讓車放手後恰在 1 秒以 1.96 m/s 通過。",
    "移砝碼同時增加驅動力、減少桌面摩擦，整體慣性卻沒變。",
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
        u.drag("split","分隔砝碼",60+(15-k)*22,204,x=>[15-snap((x-60)/22,0,14),f],n(h)+" kg");
        u.drag("gate","光電門位置",x,138,x=>[k,snap((x-44)/2,0,190)],f+" cm");
        return [near(t,1,.01)&&near(v,1.96,.01),
          "a = "+n(a)+"g · t = "+(a>0?n(t,3)+" s":"—")+" · v = "+n(v,3)+" m/s",
          "車子起動後，先由速率和時間核對加速度，再看金門位置。起步的速率是零。"];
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
        u.legacy("up","移回桌上",()=>[max(1,k-1),0],"tap");
        u.legacy("down","移到懸籃",()=>[min(15,k+1),0],"tap");
        u.tap("return","移回桌上",151,65,()=>[max(1,k-1),0,pin]);
        u.tap("load","移到懸籃",394,169,()=>[min(15,k+1),0,pin]);
        u.drag("switch","張力開關",X(pin),210,x=>[k,f,snap((x-49)/2.4,0,150)/5],pin+" N");
        u.btn("go","放手",()=>[k,1,pin]);
        return [false,"T = "+n(high,3)+(f?" → "+n(low,3):"")+" N · "+(on?"燈亮":"燈滅")+" · a = "+(f?n(a)+"g":"—"),"鎖車時，繩張力等於懸籃重量。放手後懸籃若向下加速，張力會變大或變小？金色接點要落在兩次張力之間。"];
      }
      u.archive?.("系統總質量 5 kg，μₛ＝0.3，μₖ＝0.25。每塊砝碼 0.2 kg。從原配置找出能讓車剛開始加速的最小懸掛質量並放手。",null,"用懸籃重力和桌上物體的最大靜摩擦比較，別用動摩擦判斷起動。");
      u.tap("up","移回桌上",151,65,()=>[max(1,k-1),0]);
      u.tap("down","移到懸籃",394,169,()=>[min(15,k+1),0]);
      u.btn("go","放手",()=>[k,1]);
      return [f===1&&near(a,.2),"m₂ = "+h+" kg · a = "+(f?n(a)+"g":"—"),"先超過最大靜摩擦，再用動摩擦計算淨力。"];
    });

  lab("rope-over-edge","繩鏈連續快照",
    "沿用剛才垂下的長度，從靜止釋放。沿繩設定第一台相機的觸發位置，轉盤設定第二台的延遲。試拍，讓兩張照片的加速度分別為 0.50g 與 0.75g，各容許差 0.02g。",
    "第一張由位置觸發，第二張由時間觸發。垂下越長，驅動整條繩的重力分量越大。後段即使滑出更長一截，也可能用時更短。",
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
        u.drag("beam","第一相機光束",260,Y(gate),(_,y)=>[h,snap((y-42)/2.2,30,60),read,0],n(gate)+" m");
        u.drag("lag","第二快門延遲",...dial(read),(x,y)=>[h,m,snap(30+Math.atan2(x-381,132-y)*45/pi,0,60),0],read/100+" s");
        camera(82,199,shot);
        u.tap("shoot","釋放試拍",82,199,()=>[h,m,read,1]);
        const ok=near(gate/4,.5,.02);
        return [!!shot&&ok&&!miss&&near(length/4,.75,.02),
          "h₀ = "+start+" m · a₀ = "+n(start/4,3)+"g · h₁ = "+gate+" m · Δt = "+read/100+" s"+(shot?" · t₁ = "+n(first,3)+" s · a₁ = "+n(gate/4,3)+"g · a₂ = "+(miss?"—":n(length/4,3)+"g"):""),
          !shot?"藍線是上次的繩端。先用垂下比例定位第一張，第二張要等多久？":
          !ok?"第一張的加速度與垂下長度成正比，調延遲不會改變這張照片。":
          miss?"第二次曝光前整條繩已離開桌面，縮短延遲再試。":
          "比較兩張照片的垂長變化和時間差。第二段開始時繩已經在動了。"];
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
          u.drag(i?"last":"first",i?"第二個快門時刻":"第一個快門時刻",64+3*t,y,x=>{
            const q=snap((x-64)/3,0,120);return i?[h,m,q]:[h,q,read];
          });
        });
        // An interval camera can run at t and 2t. With an accelerating
        // chain this is different from photographing equal changes of h.
        const period=min(60,m),paired=read===2*m;
        L(143,221,423,221,dim,3);
        for(let j=0;j<=6;j++)L(143+280*j/6,215,143+280*j/6,227,steel,1.5);
        W(80,221,"t / 2t",paired?mint:dim,16);
        u.drag("interval","等時連拍",143+280*period/60,221,x=>{
          const t=snap((x-143)*60/280,0,60);return [h,t,2*t];
        });
        return [near(a/4,.5,.02)&&near(b/4,.75,.02),
          "舊題從垂下 1 m 處釋放，兩台相機都設時刻。"+" · a₁ = "+n(a/4,3)+"g · a₂ = "+n(b/4,3)+"g · Δt = "+n((read-m)/100)+" s",
          "下方長條代表垂下的比例。試把第二台相機延後和第一台一樣長的時間，是否太晚？"];
      }
      R(58,49,202,21,steel,dim);L(260,49,260,216,dim);
      for(const x of [65,228])R(x,70,13,146,steel,dim);
      L(65,143,228,79,steel,4);L(49,217,281,217,dim,2);
      for(let j=0;j<=16;j++)L(282,42+11*j,j%4?286:293,42+j*11,dim,1);
      L(282,42,282,42+11*h,gold,1.5);
      for(let j=0;j<=16;j++){let d=j-16+h;const x=268+11*min(0,d),y=42+11*max(0,d);C(x,y,5,d>0?gold:mint);C(x,y,2,bg)}
      W(378,81,"h = "+h/4+" m",gold);W(378,116,n((16-h)/4)+" m",mint);
      W(378,152,read?h/16+"g":"—",ink);
      u.drag("end","拉動繩端",268,42+h*11,(a,b)=>[snap((b-42)/11,1,15),m]);
      u.legacy("meter","讀加速度計",read?null:()=>[h,m,1],"btn");
      u.btn("chip","讀加速度計",read?null:()=>[h,m,1,0]);
      return [false,"L = 4 m · h = "+h/4+" m"+(read?" · a = "+h/16+"g":""),"把懸空繩節數除以整條的 16 節。"];
    });

  lab("friction","封條先破還是先滑",
    "沿用剛才的滑動瞬間。把拉環往右上方斜拉，拍下箱子等速、地板仍負擔至少半個箱重的一刻。箱重 10 N，μₖ＝0.4，封條最多承受 8 N。",
    "起動時要超過最大靜摩擦，等速時只須抵銷動摩擦。",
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
        u.legacyTrace("pull","調整拉力",40+40*f,72,pts=>{
          const loads=pts.slice(1).map(([x])=>snap((x-40)/40,0,10));
          return [loads.at(-1),max(...loads)>8||m===2?2:1,0];
        });
        u.legacy("repair","重貼封條",()=>[0,0,0],"btn");
        u.drag("sling","斜拉吊環",x,y,(X,Y)=>{
          const a=snap((X-155)/8,0,20)/2,b=snap((184-Y)/8,0,20)/2;
          return a===f&&b===lift?[f,m,c,lift]:[a,torn||hypot(a,b)>8?2:1,0,b];
        },f+" / "+lift+" N");
        u.btn("photo","拍照",torn?null:()=>[f,m,1,lift]);
        u.btn("rewind","回到滑動照",()=>[u.prior[1][0],1,0,0]);
        return [!torn&&lift>0&&N>=5&&level&&c===1,
          "Fₓ = "+f+" N · Fᵧ = "+lift+" N · |F| = "+n(T)+" N"+(torn?" · "+"封條已斷":" · f = "+n(r)+" N"),
          torn?"合拉力超過 8 N。先回到滑動照，試試收短拉力箭頭。":N<5?"地板承重不足一半。把環放低一點，看看摩擦力怎麼變。":level&&!lift?"水平方向已平衡。試著把環上提，讓箱底減輕負擔。":"斜拉時用整股拉力檢查封條。向上的分力讓正向力減少，要讓向右分力恰好抵銷新的動摩擦力。"];
      }
      if(u.final)u.archive?.("箱重 10 N，μₖ＝0.4。箱子仍在滑動，把拉力降到能讓它等速的值，最後拍照。封條承受上限仍為 8 N。");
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
      u.trace("pull","調整拉力",40+40*f,72,points=>{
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
      u.btn("photo","拍照",m===1?()=>[f,m,1]:null);u.btn("repair","重貼封條",()=>[0,0,0]);
      return [m===1&&f===4&&c===1,m===2?"封條已斷":("F = "+f+" N · f = "+r+" N"+(m?" · 滑動":" · 靜止")),m===2?"超過 8 N，重貼封條再試。":m?"趁箱子仍在滑動，讓兩股力相等。":"剛好等於最大靜摩擦力，箱子仍可不動。"];
    });

  lab("wall-friction","看板承重測試",
    "掛上第三件，另有一支 5 N 斜撐。從水平往上轉斜撐，手輪每格 1 N。撤掉臨時托架測試，找不滑落的最小整數夾力。移動零件時托架會自動復位。",
    "夾力和斜撐的水平分力一起壓牆。斜撐向上分擔部分重量，其餘才由靜摩擦支撐。",
    [40,0],[["brace",251,206],["trim",204,44],["support"]],(state,u)=>{
      const [f,k,share=0,rack=0,test=0]=state;
      const former=!u.final&&!rack&&k>0;
      if(former)u.archive?.("看板重 20 N，展品每件 5 N，μₛ＝0.5。先夾穩再掛兩件展品，找出讓看板剛好不滑的最小夾力。");
      if(u.final&&!rack)u.archive?.("看板重 20 N，μₛ＝0.5，已掛兩件。調整夾力，可下拉右側吊秤逐步把第三件的 5 N 交給看板，也可直接掛上。全掛後讓夾力最小。若滑落須扶正重掛。","每加掛 5 N，保持靜止所需的最小夾力就增加 10 N。");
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
        u.drag("trim","手輪微調",90+6*(f-40),44,x=>{
          const next=snap(40+(x-90)/6,40,90);
          return next===f?state:[next,3,share,1];
        });
        P(Array.from({length:19},(_,i)=>[286-70*cos(rad(i*5)),145+70*sin(rad(i*5))]),dim,3);
        for(let i=0;i<=6;i++)C(286-70*cos(rad(i*15)),145+70*sin(rad(i*15)),2,ink);
        L(x,y,286,145,violet,7);
        L(x,y,286,y,blue,2,true);L(286,y,286,145,gold,2,true);
        A(x,y,286,145,violet,3);
        W(155,174,"5 N · "+share+"°",violet);
        u.drag("brace","移動斜撐腳座",x,y,(x,y)=>{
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
        u.tap("support",test?"扶正並托住":"撤掉臨時托架",440,118,()=>test?[f,3,share,1]:[f,need<=limit?3:-1,share,1,1]);
        const goal=Math.ceil(2*35-hypot(5,10));
        return [test&&!drop&&f===goal,
          "N = "+n(normal,3)+" N · "+(test?"f* = "+n(need,3)+" N · fₛ max = "+n(limit,3)+" N · "+(drop?"滑落":"靜止"):"托架支撐中"),
          "斜撐向上分擔重量，向牆的分力也增加正向力。試水平和鉛直兩個極端，再比較中間角度。"];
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
        u.drag("share","逐步卸下吊秤",443,y,(_,p)=>{
          const j=snap((p-104)/8,0,10);
          return f/2<30+j/2?[f,-1]:j===10?[f,3]:j?[f,2,j]:[f,2];
        });
      }
      marks(90,390,44,5,j=>40+j*10);
      u.drag("press","調整夾力",90+6*(f-40),44,a=>{
        const q=40+5*snap((a-90)/30,0,10);
        return k<0||q/2<load?[q,-1]:rack?[q,k,0,1]:share?[q,k,share]:[q,k];
      });
      const hang=!drop&&k<3?()=>[f,f/2>=25+5*k?k+1:-1]:null;
      if(u.final)u.btn("hang","掛展品",hang);
      else{
        u.legacy("hang","掛展品",hang,"btn");
        if(!drop){
          L(446,78,446,198,dim,3);
          for(let i=0;i<=3;i++)W(420,198-40*i,i,ink,16);
          R(434,191-40*k,24,14,blue,ink);
          u.drag("rack","展品升降架",446,198-40*k,(_,y)=>{
            const j=snap((198-y)/40,0,3);
            return j===k?state:[f,f/2>=20+5*j?j:-1,0,1];
          });
        }
      }
      u.btn("reset","重新扶正",()=>[40,0]);
      return [k===3&&f===70,"N = "+f+" N · fₛ max = "+f/2+" N · "+(drop?"滑落":"f = "+load+" N · "+k+"/3"),drop?"看板滑落了，先扶正再調夾力。":"掛之前先替下一件展品留出摩擦餘量。"];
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
  lab("stacked-block-friction","三拍運貨",
    "沿用剛才沒打滑的兩檔推力。凸輪順時針轉一圈 3 秒，外圈升檔、內圈降檔。從靜止出發，讓三秒後的貨物以 7 m/s 通過 10.5 m 線。高檔可以跨過起點。",
    "最大共同加速度是 0.4g。衝量決定末速，何時加速還會改變三秒內的位移。",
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
        for(const [i,radius,key,label]of [[on,90,"fast","外圈升檔"],[off,50,"slow","內圈降檔"]]){
          const [x,y]=point(radius,i),up=key==="fast";
          C(x,y,9,bg,up?gold:blue,3);
          u.drag(key,label,x,y,(a,b)=>{
            const j=slot(a,b);
            return [-1,up?j:on,up?off:j,j===i?fired:0,0];
          },i/4+" s");
        }
        u.btn("round","跑一圈",()=>[-1,on,off,1,0]);
        u.legacy("limit","預測摩擦需求",x=>[0,0,0,snap((x-145)/20,0,10)/2,0]);
        for(const i of [0,1,2,3])u.legacy("jet"+i,"推一秒"+(i+1)*4+" N",()=>[1,i+1,+(i===3),0,i+1,(i+1)*4],"tap");
        return [!!fired&&speed===7&&x===10.5,"↑ "+on/4+" s · ↓ "+off/4+" s · "+(fired?"v = "+speed+" m/s · x = "+n(x,3)+" m":"Δt = "+seconds+" s"),
          fired&&speed===7&&x!==10.5?"末速正確。位移太遠就把高檔往後移，太近就往前移，保留相同的高檔時間。":"先看高檔佔了幾格，再移動整段。衝量相同時，提早加速和延後加速，哪一種能送得更遠？"];
      }
      if(u.final)u.archive?.("在上方預測這三拍需要的最大靜摩擦力 f*，再逐秒選推力。3 kg 底板載 1 kg 貨物，三秒後達 7 m/s、全程不滑且預測正確。","每秒加速最多 0.4g。選推力時要同時守住瞬時摩擦上限與三秒總衝量。");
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
        u.tap("jet"+i,"推一秒"+f+" N",91+94*i,202,()=>t===3||slip?[1,f/4,+(f>15.68),q,f/4,f]:[t+1,v+f/4,+(f>15.68),q,max(m,f/4),...pulses,f])});
      W(82,22,"f* = "+q+" N",gold);
      L(145,22,345,22,dim);for(let j=0;j<=10;j++)L(145+20*j,17,145+20*j,27,dim);
      if(!u.final)u.legacy("limit","預測摩擦需求",x=>[0,0,0,snap((x-145)/20,0,10)/2,0]);
      u.drag(u.final?"limit":"forecast","預測摩擦需求",145+40*q,22,x=>{
        const next=snap((x-145)/20,0,10)/2;
        return !u.final&&next===q?[t,v,slip,q,m,...pulses]:[0,0,0,next,0];
      },q+" N");
      return [t===3&&v===7&&!slip&&q===m,"f* = "+q+" N · t = "+t+" s · v = "+(slip?"—":v)+" m/s · J = "+4*v+" N·s"+(slip?" · 打滑":"")+(t?" · "+pulses.join(" / ")+" N":""),slip?"上層打滑，下一拍會重新起步。":"每拍所需摩擦等於上層質量乘共同加速度。檢查最大需求，改預測會重新起步。"];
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
  lab("two-rope-equilibrium","拉起懸吊燈",
    "掛點不動，卸下 20 N 配重，移動 40 N 吊燈。左索換成限重 20 N 的細索，右索張力不得超過上輪讀數。讓兩側各向內拉 15 N，誤差 0.2 N 內。",
    "燈具保持平衡時，兩索的水平分力互相抵銷。燈靠近哪個掛點，哪一側就分擔較多重量。",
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
        u.tap("ballast","加卸配重",400,214,()=>[a,b,1-m,h,offset]);
        u.legacy("sag","升降燈具",(_,p)=>[a,b,m,snap((p-67)/3.6,7,36)/10]);
        u.drag("lamp","移動吊燈",x,y+20,(p,q)=>[a,b,m,snap((q-67)/3.6,7,36)/10,snap((p-240)/4.5,-9,9)/8],offset+" / "+h+" m");
        return [!m&&Lt<=20+1e-9&&Rt<=limit+1e-9&&near(H,15,.2),"H = "+n(H,2)+" N · Tₗ = "+n(Lt,2)+" N · Tᵣ = "+n(Rt,2)+" N","兩條索的水平拉力一樣，承重卻可以不同。先把燈移向強索一側，再升降燈具。藍色水平箭頭對準白線就是 15 N。"];
      }
      if(u.final){
        u.archive?.("保留相距 3 m 的掛點，卸下 20 N 配重。上下移動 40 N 吊燈，讓每個掛點受向內 15 N 的水平拉力，誤差 0.2 N 內。測力計顯示整條繩的張力。","兩條索各承受 20 N 的鉛直分力，水平分力必須抵銷，掛點也就左右對稱。");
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
        u.drag("sag","升降燈具",240,y+20,(_,p)=>[a,b,m,snap((p-67)/3.6,7,36)/10],h+" m");
        u.tap("ballast","加卸配重",380,213,()=>[a,b,1-m,h]);
        return [!m&&near(total*a/(2*h),15,.2),"h = "+h+" m · Tₗ = Tᵣ = "+n(T)+" N",
          "每條索向下拉掛點的分量是燈重的一半。把藍色水平箭頭和鉛直分量組成直角三角形，斜邊應該多長？"];
      }
      const total=40+20*m,l=total*b*hypot(3,a)/(3*(a+b)),r=total*a*hypot(3,b)/(3*(a+b));
      R(24,35,432,18,steel,dim);L(25,46,455,46,bg,3);
      for(let j=0;j<=40;j++)L(40+10*j,35,40+10*j,j%4?39:43,dim,1);L(240,47,240,167,dim,1,true);
      for(let i=0;i<2;i++){
        const d=i?1:-1,x=240+40*d*(i?b:a);
        L(x,47,240,167,i?gold:mint,3);u.drag(i?"right":"left",i?"右掛點":"左掛點",x,47,p=>{const h=snap((p-240)*d/10,2,20)/4;return i?[a,h,m]:[h,b,m]});
        W(240+140*d,149,(i?b:a)+" m",i?gold:mint);
      }
      P([[229,167],[251,167],[267,180],[213,180]],gold,2,steel,true);C(240,189,20,gold);
      for(const d of [-1,1])L(240+25*d,192,240+36*d,197,gold,1.5);W(240,190,total+" N",bg,14);
      if(m)R(229,209,22,15,steel,blue);
      W(357,207,"20 N",blue);
      u.tap("ballast","加卸配重",307,207,()=>[a,b,1-m]);
      return [!m&&near(l,25,.2)&&near(r,25,.2),total+" N · Tₗ = "+n(l)+" N · Tᵣ = "+n(r)+" N","先讓兩邊張力相等，再一起改變掛點間隔。"];
    });

  lab("conveyor-friction","雙段輸送交接",
    "箱子以剛才的同步速度上藍帶，帶速 2 m/s，滑動時加速度大小 1 m/s²。選摩擦方向，往左拉下層帶子來快轉，停在擦痕剛不再增長的瞬間。從白線量到痕尾，貼上磁貼。",
    "以地面為基準，箱子在減速，帶子等速前進。兩者位移相減才是擦痕長度。箱子和帶面同步後，擦痕就不再增加。",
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
        u.drag("return","拉動回程帶",drive,209,X=>{
          if(abs(X-drive)<.6)return state;
          const p=snap((380-X)/8,2,28)/8;
          return [i,d,w,p<=2?4*p-p*p/2:2+2*p];
        });
        for(const sign of [-1,1]){
          const a=240+sign*190;
          A(240+sign*145,209,a,209,d===sign?gold:dim,d===sign?4:2);
          u.tap(sign<0?"backward":"forward",sign<0?"摩擦力向左":"摩擦力向右",a,209,()=>[i,sign,w,s]);
        }
        u.legacy("scanner","地面光閘",x=>[i,d,w,snap((x-104)/8,4,36)/4]);
        u.drag("scratch","帶面磁貼",tag,147,x=>[i,d,snap((x-zero)/8,-12,12)/4,s]);
        const hint=d!==-1?"箱子進帶時相對帶面往哪邊滑？動摩擦力要縮小這個速差。":
          offset>0?"擦痕一樣長，箱子已隨帶子走了一段。把下層往右回捲，找最早停止增長的瞬間。":
          "看下層帶子左移了幾格，上層就右移幾格。白線記住最初接觸處。比較前一格、這一格和下一格的擦痕，找剛停止增長的時刻。";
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
      u.drag("force","摩擦力箭頭",p+60*d,67,x=>[i,snap((x-p)/60,-1,1),w]);
      L(176,24,304,24,dim);for(let j=-4;j<=4;j++)L(240+16*j,20,240+16*j,28,dim);
      W(99,24,"Δv = "+w+" m/s");W(356,24,"+ →",mint);
      u.drag("change","預測速度變化",240+16*w,24,x=>[i,d,snap((x-240)/16,-4,4)]);
      return [false,"v = "+v+" m/s · Δv = "+w+" m/s · f "+(d<0?"←":d>0?"→":"—"),"箭頭要縮小速差。速度變化等於帶速減去箱子原速。"];
    });

  lab("atwood","換上有慣量的滑輪",
    "保留兩盤，換半徑 0.20 m、轉動慣量 0.16 kg·m² 的滑輪。兩箭頭預測繩張力，輪緣可分配總張力。按輪心檢驗兩盤與輪緣能否一起加速，繩不打滑。",
    "理想滑輪兩側張力相同。滑輪本身有轉動慣量時，兩側張力的差乘半徑提供力矩。兩盤加速度大小相同，張力卻不必相等。",
    [4,0],[["leftT",142,107],["rightT",338,67],["check"]],(state,u)=>{
      const [a,m,l=0,r=0,read=0]=state;
      const former=!u.final&&!l&&a!==4;
      if(former)u.archive?.("理想滑輪兩側總質量 8 kg，每次移 1 kg。保持兩盤都有砝碼，找出右盤向下加速最快的分配，記下張力。",null,"aₗ 以左盤向下為正。右盤下降最快時，留意左盤加速度的符號。");
      if(u.final&&!m)u.archive?.("保留兩盤，換上半徑 0.20 m、轉動慣量 0.16 kg·m² 的滑輪。繩不打滑。拖箭頭預測兩股張力，也可轉輪緣重新分配張力總和。讓右盤以 0.5g 下行，左盤同步上升，力矩也要帶得動滑輪。");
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
          u.drag("rim","保持張力總和，改變力矩",...p(angle),(x,y)=>{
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
          u.drag(i?"rightT":"leftT",i?"右盤張力預報":"左盤張力預報",b,y,(_,q)=>{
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
          u.tap("check","檢驗繩速約束",240,75,()=>[a,m,l,r,1]);
          W(240,148,"Rα",gold,15);
          W(240,168,read?n(wheel,3)+" g":"—",gold,15);
          return [read&&same,"Tₗ / Tᵣ = "+n(left)+" / "+n(right)+" N · "+(read?"aₗ↑ / aᵣ↓ / Rα = "+[uL,uR,wheel].map(x=>n(x,3)).join(" / ")+" g":"τ = "+n(twist)+" N·m"),
            near(uL,uR)?"左右給出相同的加速度了。兩個張力的差乘輪半徑，夠不夠讓輪緣跟上？":"把兩端的重量和預測張力相減，除以各自質量。兩盤沿繩的加速度要一樣。"];
        }
        return [near(uL,.5,.01)&&near(uR,.5,.01)&&near(twist,needed,.1),
          "aₗ ↑ = "+n(uL,3)+"g · aᵣ ↓ = "+n(uR,3)+"g · τ = "+n(twist)+" N·m",
          near(uL,uR,.01)?"兩盤加速度相同，滑輪真的跟得上嗎？用右張力減左張力，再乘半徑，和 Iα 比較。":"用兩盤的重量分別比較張力，再核對淨力矩。滑輪需要的角加速度是繩加速度除以半徑。"];
      }
      L(183,9,297,9,dim,4);R(233,9,14,55,steel);
      disc(240,67,48);
      for(let i=0;i<2;i++){
        const x=i?288:192,h=i?8-a:a;L(x,67,x,194,ink);R(x-40,187,80,9,steel,dim);
        P([[x-39,187],[x,100],[x+39,187]],dim,1.6);
        C(x,102,3,ink);
        for(let j=0;j<h;j++)R(x-23,176-10*j,46,9,i?gold:mint);
        W(x,216,h+" kg");W(i?387:93,66,h===4?"—":h>4?"↓":"↑",h>4?gold:mint);
        u.legacy(i?"r":"l",i?"移到右盤":"移到左盤",()=>[trim(a+(i?-1:1),1,7),0],"tap");
        u.drag(i?"pileR":"pileL",i?"右盤砝碼堆":"左盤砝碼堆",x,185-10*h,(_,y)=>{
          const mass=snap((185-y)/10,1,7);
          if(mass===h)return state;
          return former?[i?8-mass:mass,0]:[i?8-mass:mass,m,1];
        });
      }
      const ref=m?m*(8-m)*g/4:null;
      W(82,117,"T₀ / N",dim,15);W(82,139,m?n(ref):"—",blue);
      W(397,117,"T / N",dim,15);W(397,139,n(a*(8-a)*g/4),mint);
      C(240,67,10,m?mint:blue,bg);
      u.tap("store","鎖住左重張力",240,67,!former&&a>4?()=>[a,a,1]:null);
      return [false,"aₗ = "+(a-4)/4+"g · T = "+n(a*(8-a)*9.8/4)+" N","以左側向下為正，兩端質量差除以總質量就是 a/g。"];
    });

  lab("newton3","雙車互推攝影棚",
    "保留兩台相機的位置，換上強彈簧。從左到右描出右車受力的三角脈衝，筆尖離中線最遠處決定力峰。設定分離後的曝光延遲，試拍，讓兩車重回上張照片的位置。",
    "同一瞬間，兩車受到的接觸力等大反向，力峰也同時出現。力對時間的面積給出衝量。等大的衝量使較輕的車滑得更遠。",
    [3,7,0],[["trace",214,29,334,65],["delay",202,220],["fire"]],(state,u)=>{
      const [a,b,f,i=6,F=10,delay,drawn=0]=state;
      if(u.final&&delay==null)u.archive?.("兩車質量不變，換用強彈簧。向右取正，左車受力呈 0.40 s 的三角脈衝，在 0.15 s 達 −40 N。拖出右車的力峰，平移雙鏡頭橫桿，拍到分離後 2 秒的兩個車心。");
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
          const label=d>0?"右側相機":"左側相機";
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
          u.trace("trace","描出右車受力",142,65,points=>{
            const top=points.reduce((p,q)=>abs(q[1]-65)>abs(p[1]-65)?q:p);
            const full=points.some(([x])=>x>=321);
            return [...peak(...top),delay,+full];
          });
          u.drag("delay","曝光延遲",102+100*delay,220,X=>{
            const next=snap((X-102)/10,1,25)/10;
            return next===delay?state:[a,b,0,i,F,next,drawn];
          });
          u.tap("fire","釋放彈簧並曝光",240,180,drawn&&!f?()=>[a,b,1,i,F,delay,1]:null);
          u.legacy("reaction","右車力峰",peak);
        }else{
        u.drag("reaction","右車力峰",X,Y,peak);
        u.drag("rig","連動相機橫桿",240+7*(b-a),138,x=>{
          const l=snap((240-x)/14+6,2,10);return [l,12-l,0,i,F];
        });
        u.tap("spring","釋放彈簧",240,180,f?null:()=>[a,b,1,i,F]);
        }
      }
      cart(p,y,mint,48);cart(q,y,gold,48);
      W(p,y-20,"2 kg",ink,15);W(q,y-20,"? kg",ink,15);
      if(!final)return [false,"dₗ = "+a+" m · dᵣ = "+b+" m · tₗ = "+n(a/2)+" s · tᵣ = "+b+" s","先亮燈的相機先拍到自己的車。"];
      const pulse=i===3&&F===40;
      if(timed)return [f&&drawn&&pulse&&p===xL&&q===xR,
        (drawn?"Jᵣ = "+n(.2*F)+" N·s":"Jᵣ = —")+" · t = "+delay+" s · "+(f?"Δdₗ / Δdᵣ = "+n(4*delay-a)+" / "+n(2*delay-b)+" m":"dₗ / dᵣ = "+a+" / "+b+" m"),
        f&&!pulse?"白虛線是右車感測器實測值。除了衝量，還要逐一比較同一瞬間兩車各自受到的力。":"力峰必須同時，大小相等、方向相反。方格橫向每格 0.05 s，縱向 10 N。比較新舊衝量，速度若變為原來兩倍，快門要等多久？"];
      return [!!f&&pulse&&a===8&&b===4,
        "預測 Fᵣ = "+F+" N @ "+n(i/20)+" s · Jᵣ = "+n(.2*F)+" N·s · dₗ = "+a+" m · dᵣ = "+b+" m"+(f&&!pulse?" · 實測 +40 N @ 0.15 s":""),
        f&&!pulse?"白虛線是右車感測器實測值。除了衝量，還要逐一比較同一瞬間兩車各自受到的力。":
        "綠線是左車受力，橙線是右車預測，橫向每格 0.05 s。三角形面積是衝量。用剛才同時拍到兩車的路程比分配 12 m。"];
    });

  lab("torque-equilibrium","鐘樓的三個墜子",
    "三個墜子不動。主支架仍在 +1 m，左邊加一座副支架。手泵調總支撐力，分流桿把部分支撐力交給副架。移動副架，讓兩座一起托住橫桿，既不平移也不轉動。",
    "合力要抵銷總重，兩支撐力的合力作用線也要穿過重心。把副架移遠，相同力矩所需的力就較小。",
    [-3,5,0],[["jack",240,171],["pump",436,156],["transfer",140,210]],(state,u)=>{
      const [a,b,s,F=3,aux,part=0]=state;
      if(u.final&&aux==null)u.archive?.("墜子留在 −4、−1、+3 m。可直接移動支架或在右下調壓，也可用方格同時調兩者。拆掉固定夾後，桿須既不旋轉也不上下移動。向上和逆時針取正。","支點要對準整組的重心，同時支撐力要抵銷三個墜子的總重量。只把合力矩調到零，還不能確定整根桿會靜止。");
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
        u.drag("jack","副架位置放大尺",grip,171,X=>[a,b,s,F,snap((X-324)/42,-6,0)/2,part]);
        L(77,210,cut,210,blue,9);L(cut,210,329,210,gold,9);
        for(let j=0;j<=12;j++)L(77+21*j,201,77+21*j,219,dim,1);
        W(39,210,"Fₗ",blue);W(360,210,"Fᵣ",gold);
        u.drag("transfer","主副架分流桿",cut,210,X=>[a,b,s,F,aux,snap((X-77)/21,0,12)]);
        const height=216-10*F;
        L(436,116,436,216,steel,10);
        for(let j=0;j<=10;j++)L(421,116+10*j,429,116+10*j,dim,1.5);
        W(432,53,F+" N",ink,16);
        u.drag("pump","總力手泵",436,height,(_,y)=>[a,b,s,snap((216-y)/10,0,10),aux,part]);
        u.legacy("bearing","液壓支架調節桿",(x,y)=>[a,b,snap((x-240)/8.4,-20,20)/10,snap((220-y)/8,0,10)]);
        return [near(torque,0)&&F===6&&left>0&&right>0,"xₗ = "+aux+" m · ΣF = "+(F-6)+" N · Στ = "+torque+" N·m","先抵銷總重。以上一輪的主支點取力矩，把原來的力矩交給副架抵銷。若把副架移遠一倍，分給它的力該怎麼變？"];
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
        u.drag("bearing","液壓支架調節桿",X,Y,(x,y)=>[a,b,snap((x-240)/8.4,-20,20)/10,snap((220-y)/8,0,10)]);
        u.drag("carriage","平移液壓支點",pivot,48,x=>[a,b,snap((x-240)/3.8,-20,20)/10,F]);
        u.drag("piston","固定支點調壓",447,Y,(_,y)=>[a,b,s,snap((220-y)/8,0,10)]);
        const hint=F!==6?"先看上下方向。固定夾一鬆開，支撐力要抵銷多少重量？調整力的大小會改變相對支點的力矩嗎？":
          "上下的力已抵銷。從支點量每個力臂，觀察往哪裡平移支架能縮小合力矩。底尺每小格 0.1 m。";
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
        u.archive?.("桿重不計，每格 1 m。固定的 1 N 墜子在 −4，另有 2 N 和 3 N 活動鉤。把支點移到 +1，讓兩鉤距支點等遠，合力矩為逆時針 3 N·m。",null,"點三角形切換支點。三個吊物都要從新支點重新量力臂。");
        u.tap("pivot","移動支點",pivot,119,()=>[a,b,0]);
      }else{
        if(s===0||s===1)u.legacy("pivot","移動支點",()=>[a,b,1-s],"tap");
        // All three lever arms change together on the carriage.
        L(164,129,316,129,dim,3);
        for(let i=-4;i<=4;i++)L(240+19*i,129,240+19*i,i%2?134:139,dim,1.5);
        W(82,14,"τ₁ = "+(s+4)+" N·m",blue,15);
        W(397,14,"Στ = "+m+" N·m",ink,15);
        u.drag("shoe","沿軌移動支點",pivot,124,x=>{
          const p=snap((x-240)/19,-4,4)/2;
          return p===s?state:[a,b,p,3,-2.5];
        });
      }
      if(s===0||s===1)u.legacy("fulcrum","移動支點",()=>[a,b,1-s,3,-2.5],"tap");
      [[-4,1,blue],[a,2,mint],[b,3,violet]].forEach(([p,w,c],i)=>{
        const x=240+38*p;
        L(x,88,x,144,c);C(x,91,5,bg,c,1.3);C(x,142,3,dim);R(x-16,144,32,30,steel,c);W(x,160,w+" N",c,14);A(x,175,x,175+15*w,c);
        if(i)u.drag(i===1?"left":"right",i===1?"左鉤":"右鉤",x,85,x=>[...(i===1?[snap((x-240)/38,-3,-1),b,s]:[a,snap((x-240)/38,1,5),s]),...(aux==null?[]:[F,aux])]);
      });
      return [false, "x₂ = "+a+" m · x₃ = "+b+" m · x₀ = "+s+" m · τ₁ = "+(4+s)+" N·m · Στ = "+m+" N·m","以三角形為支點，計算每個墜子的力臂。逆時針取正。"];
    });

  lab("force-table","三線定心",
    "三個砝碼都沿用剛才的重量。左繩固定，拖左圖上繩的箭尖和右圖下滑輪，只改方向。把 5 N 上繩的箭尖接到黃箭尾，讓合力小於 0.20 N。",
    "把力的箭頭首尾相接，能圍成封閉三角形時，水平與鉛直分量都抵銷。",
    [25,4,1],[["wrap",409,188],["swing",249,69]],(state,u)=>{
      const [a,b,c,lastY=-1,alpha,beta]=state;
      if(u.final&&alpha==null)u.archive?.("讓中央環回到平衡。左繩和上繩各 5 N，上繩限在綠弧方向。從藍箭頭尖端接著畫兩股張力，途中轉一次彎。放手後看合力的水平與鉛直分量。");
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
          u.drag("swing","轉上繩箭尖",...p,(x,y)=>revise(snap(Math.atan2(max(0,177-y),max(0,x-145))*180/pi,20,75),beta));
          u.drag("wrap","下滑輪方向",...rim(beta),(x,y)=>{
            const [X,Y]=rim(beta);
            return hypot(x-X,y-Y)<.78?state:revise(alpha,snap(Math.atan2(max(0,y-119),max(0,x-380))*180/pi,5,90));
          });
          u.legacyTrace("close","接成力三角形",...start,freehand);
          return [d<.2,"F₁ = F₂ = 5 N · F₃ = "+n(load,3)+" N · |ΣF| = "+n(d,3)+" N","右邊小盤保留剛才的三個砝碼。先轉下滑輪，讓黃箭尾靠近綠弧，再移動上繩箭尖。兩個分量都要抵銷。"];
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
        u.trace("close","接成力三角形",...start,freehand);
        const upper=hypot(a-145,b-177),angle=Math.atan2(177-b,a-145)*180/pi;
        const hit=near(upper,150)&&angle>=19.99&&angle<=75.01;
        return [closed&&hit,drawn?"F₂ = "+n(upper/30)+" N · F₃ = "+n(hypot(a-c,b-lastY)/30)+" N · |ΣF| = "+n(hypot(c-295,lastY-177)/30)+" N":"F₁ = 5 N",
          !drawn?"沿用剛才的正方向。如果合力向上，下繩的哪個分量還不夠大？":!hit?"折角要落在綠弧上，才會保留上繩的 5 N 張力。":abs(c-295)>abs(lastY-177)?"合力主要偏向水平方向。只移動末端的左右位置，能把紅色水平分量縮到零嗎？":"合力的鉛直分量反映上下繩出力的差距。讓箭頭首尾相接，再看兩個分量。"];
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
      u.drag("guide","上滑輪",150+18*x,120-18*y,(q,r)=>[snap(Math.atan2(120-r,q-150)*180/pi/5,4,15)*5,b,c]);
      u.drag("lower","下繩",150+16*b,120+16*c,(q,r)=>[a,snap((q-150)/4,0,20)/4,snap((r-120)/4,4,20)/4]);
      return [d<.1,"ΣF = ("+n(x+b-5)+", "+n(y-c)+") N · |ΣF| = "+n(d)+" N","右圖把三股力接起來，縮小金色箭頭尖端與藍色起點的空隙。"];
    });

  lab("hookes-law","稱出包裹的質量",
    "秤盤加了吊袋。沿竿移動刻度尺，讓空袋對準零，也可以掛標準砝碼校正。沿用上次的彈簧刻距，掛上包裹，將游標移到包裹淨質量。",
    "吊袋讓每次讀值多出固定長度，兩個砝碼之間的刻距卻沒有改變。比較兩次伸長量就能消去袋重。",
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
        u.drag("tare","刻度尺零點",177,zero,(_,t)=>[m,k,v,w,25*snap((t-84)/7,0,4)],n((zero-84)/14)+" cm");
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
        u.drag("gauge","搬移砝碼刻距",173,z+14,(_,q)=>[m,k,v,snap((q-98)/7,0,12)]);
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
      if(u.final)u.drag("cursor","秤盤游標",300+.36*v,166,x=>[...move(x),...(bag?[w,offset]:w==null?[]:[w])],v+" g");
      else{
        u.drag("calibrate","秤盤游標",300+.36*v,166,x=>[...move(x),-1],v+" g");
        u.legacy("cursor","秤盤游標",move);
      }
      if(bag){
        const ok=errors.every(error=>error===0);
        const check=marksAt.map((mass,i)=>mass+" g → "+signed(errors[i])+" cm").join(" · ");
        return [m>200&&ok&&m===v,"Δx = "+n((y-zero)/14)+" cm · "+"秤盤游標"+" "+v+" g · 刻度偏差 "+check,
          !ok&&!k?"左圖的藍點記住空袋位置。滑動紫色零線，或再試一個已知砝碼，比較偏差。":
          !ok?"每個藍點旁的短線都一樣長嗎？如果偏差固定，該改刻度間距，還是移動整把尺？":
          m<275?"藍點都對準紫刻線了。掛上包裹，沿用前次砝碼的刻距。":
          "紫色讀值是上次測得的質量與伸長量。現在每公分相當於多少公克？"];
      }
      return [k===3&&m===300&&v===m,(u.final?"舊題不用吊袋，用輕重砝碼標定刻距。"+" · ":"")+"游標 "+v+" g · Δx = "+n(.02*m)+" cm",k<3?"先試完兩個已知質量，觀察藍色記號的間距。":"把包裹的伸長量與藍色標記對照。"];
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
      u.legacy("retry","回到一樓",()=>[0,0,0],"btn");
    }
    if(!met){
      L(191,67,191,110,dim,4);
      L(191,99,191,117,ink,2);
      C(191,117,9,bg,mint,3);
      u.drag("haul","驅動索鉤",191,117,(x,y)=>{
        const at=[0,...driveRadii,...driveRadii.map(z=>-z)].find(z=>{
          const [p,q]=driveSlot(z);
          return abs(x-p)<=19&&abs(y-q)<=20;
        });
        if(at==null)return state;
        return count&&first>0?liftState(2,first,at):liftState(1,at);
      },count?"r = "+abs(r)+" cm":null);
      u.btn("restartLift","回到一樓",count?()=>liftState():null);
    }
    const stamp=count+" s / 2 s · h = "+h+" m · v = "+v+" m/s";
    if(!count)return [false,stamp+" · 490 N",""];
    const force="τ = "+torque+" N·m · Tₗ / Tᵣ = "+car+" / "+counter+" N · ΔT = "+delta+" N";
    const readings=stamp+" · "+[f1,f2].slice(0,count).join(" → ")+" N · "+force;
    const note=blocked?"底擋托住轎廂，乘客沒有減重。改掛另一面重試第一秒。":
      count===1&&!first?"驅動索已脫開，電梯仍靜止。改掛捲筒重試第一秒。":
      count===1?"看秤重和速度的變化。要在下一秒停住，力矩要怎麼變？":
      met?"第二秒秤變輕，電梯仍向上移動，直到停住。":
      !v?"已停住。比較實際高度與 2 m 目標，重試時該換哪個半徑？":
      a>=0?"速度沒有減少。把索鉤換到另一面，重試第二秒。":
      v>0?"還在上升。保持繞向，試著增加煞車力矩。":
      "已經回落。比較兩秒的速度變化量，再修正第二秒。";
    return [false,readings+" · a = "+a+" m/s²"+(support?" · "+"底擋"+" "+support+" N":"")+" · "+note,""];
  }

  lab("apparent-weight","讓電梯停準一層",
    "沿用上次的起步和煞停訊號。移動井道兩側的感應器，左側讓電梯改為等速，右側開始煞停。讓電梯恰好在 3 秒停在 4 m 處。",
    "起步和煞停的加速度大小相等，所需距離也相等。在上次的加速與減速中間加入等速段，就能多走一段而不改變末速。",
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
        u.drag("coastMark","等速感應器",23,p,(_,y)=>move(snap((186-y)/3,2,v),v),h/10+" m");
        u.drag("stopMark","煞停感應器",128,q,(_,y)=>move(h,snap((186-y)/3,h,38)),v/10+" m");
        const same=near(height,4);
        return [same&&near(total,3),"h₁ = "+h/10+" m · h₂ = "+v/10+" m · t = "+n(total,3)+" s · h = "+n(height)+" m · vmax = "+n(peak)+" m/s",
          !same?"從靜止加速的距離，和煞停所需的距離有何關係？金色橫線是停靠樓層。":
          total>3?"高度吻合，耗時太長。把起步和煞停距離一起加長，最高速率會如何改變？":
          "高度吻合。將兩端加減速的距離一起縮短，等速段會怎麼變？"];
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
          u.drag("window","平移等速區間",(p+q)/2,116,x=>{
            const t=snap((x-164)/9-span/2,1,29-span);
            return [t,t+span,k,...log];
          });
        }
        u.drag("steady","恢復正常體重",p,79,x=>[snap((x-164)/9,1,v),v,k,...log]);
        u.drag("decel","開始減重",q,154,x=>[h,snap((x-164)/9,h,29),k,...log]);
        return [near(height,4)&&near(speed,0),"舊題沿時間尺調兩次變速時刻。"+" · t₁ = "+a+" s · t₂ = "+b+" s · h = "+n(height)+" m · v = "+n(speed)+" m/s",
          near(speed,0)?"末速已經是零，改變等速段的長度看看。":"490 N 上下每格都代表 10 N·s。兩邊相抵嗎？看末速判斷還在上行或已經回落。"];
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
      if(k===2&&h===2&&v===0)u.legacy("retry","回到一樓",()=>[0,0,0],"btn");
      else u.btn("retry","回到一樓",()=>[0,0,0]);
      return [k===3&&h===4&&v===0,"h = "+h+" m · v = "+v+" m/s"+(k?" · "+log.slice(0,k).join(" → ")+" N":""),k===3?"重搭一次，試著讓三拍的速度變化相加為零。":"490 N 正好平衡重力。從一樓出發不能往下走。"];
    });

  lab("spring-series-parallel","雙路避震架",
    "兩列相距 30 cm。組裝後記下 3 N 時 2 cm 的伸長量，改掛 6 N，讓板下降 4 cm、左列承擔 2 N。沿板底移動吊眼，讓導軌無須出力防止板旋轉。",
    "同列串聯時伸長量相加，兩列並聯時支持力相加。剛桿在模型中不伸長。",
    [0,6,0],[["a"],["b"],["c"],["force",439,149],["calibrate"],["force",439,104],["eye",230,213]],([m,f,record,eye],u)=>{
      const mobile=eye!=null;
      if(u.final&&!mobile)u.archive?.("組好兩列後，先在 3 N 留下 2 cm 的伸長紀錄。保持同一組裝，改到 6 N 讓板下降 4 cm，左列只承擔 2 N。");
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
        u.drag("eye","載重吊眼",x,y+16,p=>[m,f,record,snap((p-119)*30/166,0,30)],eye+" cm");
      }else{A(202,174+4*h,202,228,gold);W(245,220,f+" N");}
      W(368,47,"Δx",dim);W(370,72,n(h)+" cm",mint,15);
      W(396,210,record?"✓ 3 N":"—",blue);
      for(let i=0;i<f;i++)R(375,166-9*i,26,8,steel,gold,1);
      L(439,59,439,179,dim);for(let j=1;j<=9;j++)L(432,194-j*15,446,194-j*15,dim);
      const lift=(_,y)=>[m,snap((194-y)/15,1,9),record];
      if(mobile)u.legacy("load","測試載重",lift);
      u.drag(mobile?"force":"load","測試載重",439,194-15*f,mobile?(...args)=>[...lift(...args),eye]:lift,f+" N");
      u.btn("calibrate","留下 3 N 伸長量",f===3&&!record?()=>mobile?[m,f,1,eye]:[m,f,1]:null);
      if(mobile)return [f===6&&record===1&&near(h,4)&&l===2&&near(torque,0),
        "Δx = "+n(h)+" cm · "+(right==null?"Fₗ = —":"Fₗ = "+n(f-right)+" N · Fᵣ = "+n(right)+" N")+" · x = "+eye+" cm","導軌讓板保持水平，但不代表兩列受力相等。從左列算力矩，吊眼往承重較多的那側移，讓指針回到零。"];
      return [f===6&&record===1&&near(h,4)&&l===2,f+" N · k = "+(k===Infinity?"∞":n(k))+" N/m · Δx = "+n(h)+" cm"+(l*r?" · Fₗ = "+n(h/l)+" N":""),"改裝會清掉紀錄。兩列下降量相等，承力較小的一側需要較軟。右側滑桿可調載重。"];
    });

  lab("rolling-motion","三道同步衝線",
    "三道同時放手。球道長 6 m、高 2 m。薄環也滾 6 m，調整坡高。圓柱與球同坡度，移動起跑擋片。點球試放，讓最早和最晚抵達的時差小於 0.03 s。",
    "轉動慣量相對越大，同樣位能中拿去轉動的比例越高，沿坡加速度就越小。",
    [0,0,-1],[["height",20,61],["stop",280,67],["roll"]],(state,u)=>{
      const [a,b,k,mixed]=state;
      if(u.final&&!mixed)u.archive?.("三道都同時放手。球滾完全長 6 m、高差 2 m 的斜坡，移動薄環和圓柱的起點，讓三者到達終點的時差小於 0.03 s。");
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
          if(i===2)u.drag("stop","圓柱起跑擋片",x0,y0,x=>{
            const next=snap((X+10*s-x)/(3*c),20,60)/10;
            return next===b?state:[a,next,0,1];
          });
          if(i===1)u.tap("roll","球道同步放行",x0,y0,()=>[a,b,1-k,1]);
          const U=[148,394,342][i];
          W(U,i===1?172:18,i===0?"h = "+a+" m":i===1?"6 m · 2 m":"L = "+b+" m",col,16);
          W(U,i===1?201:42,k?n(times[i],3)+" s":"—",ink,15);
        }
        L(20,22,20,148,dim,3);
        for(let j=0;j<=18;j++)L(16,22+7*j,j%5?24:29,22+7*j,dim,1.5);
        u.drag("height","薄環坡高升降座",20,22+70*(3.4-a),(_,y)=>{
          const next=snap(68-(y-22)/3.5,32,68)/20;
          return next===a?state:[next,b,0,1];
        });
        return [!!k&&span<.03,"h₁ = "+a+" m · L₃ = "+b+" m · Δt = "+(k?n(span,3)+" s":"—"),"先從照片的過線時間扣掉等待。薄環要改坡度，圓柱只改滾動距離。試放會定格在球過線那一刻，再比較三個時刻。"];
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
          if(i!==1)u.drag(i?"cylinderStart":"ringStart",i?"圓柱起點":"薄環起點",x,Y,x=>{
            const L=snap((357-x)/5,20,60)/10;
            return i?[a,L,k]:[L,b,k];
          });
        });
        return [spread<.03,"Δt = "+n(spread,3)+" s",
          "比較上一輪各物體的滾動時間。較慢的物體需要縮短多少坡長？"];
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
        u.tap("gate"+i,["薄環過線","球過線","柱過線"][i],240,y,()=>[a,b,k===i?-1:i,...(mixed?[1]:[])]);
        for(let j=0;j<=8;j++)L(305+18*j,y+10,305+18*j,y+17,dim,1);
        L(305,y+12,449,y+12,dim);C(305+180*v,y+12,5,c);
        if(i){
          const label=i===1?"球延遲":"柱延遲",move=x=>i===1?[snap((x-305)/3.6,0,40)/50,b,-1]:[a,snap((x-305)/3.6,0,40)/50,-1];
          u.legacy(i===1?"orb":"drum",label,move);
          u.drag(i===1?"waitBall":"waitDrum",label,305+180*v,y+12,x=>abs(x-305-180*v)<1.8?state:[...move(x),1],v+" s");
        }
      });
      return [spread<.03&&k===2,(k>=0?"t = "+n(z[k],3)+" s · ":"")+"Δt = "+n(spread,3)+" s · +"+a+" s / +"+b+" s","右側數值是到達時間。球和圓柱哪一個該多等一下？"];
    });

  lab("lever-machine","斜拉艙蓋",
    "改用絞盤抬同一塊 240 N 的艙蓋，左臂長 20 cm。拉力上限是上次手施力的 1.5 倍，一圈可收上次手位移的一半。移動繩扣和絞盤，順時針轉手柄，把艙蓋抬高 10 cm。",
    "直壓時手的力與位移互相補償。改成斜拉，支點到繩子作用線的垂直距離會隨桿轉動而改變。途中拉力過大或捲筒先滿，都無法完成。",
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
        u.drag("clevis","移動繩扣",X,Y,(a,b)=>[snap(((a-100)*c+(b-67)*s)/22,6,12),q,0,0,0,0,0]);
        u.drag("winch","移動絞盤",x,210,a=>[p,snap((a-100)/22,2,11),0,0,0,0,0]);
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
        u.trace("crank","轉動收繩手柄",gx,gy,spin(0));
        u.legacyTrace("wind","轉動收繩手柄",gx,gy,spin(1));
        u.legacy("haul","慢慢收繩",flag?null:()=>haul(Infinity,1),"btn");
        R(32,114,44,22,bg,latched?(flag===1?mint:red):gold,6);
        W(54,125,"艙鎖",latched?(flag===1?mint:red):ink,13);
        u.tap("latch","扣上艙鎖",54,125,()=>[p,q,rise,flag,peak,take,1]);
        const indication=(label,value)=>label+(measure(value)==="<0.01"?" < 0.01":" = "+n(value));
        const note=indication("θ",rise*180/pi)+"° · "+(flag?"Fmax = ":take?"F = ":"F₀ = ")+n(flag?peak:curF)+" N · "+indication("Δℓ",take)+" cm"+
          (flag&&abs(peak-curF)>.005?" · F = "+n(curF)+" N":!flag&&peak-curF>.005?" · Fmax = "+n(peak)+" N":"")+
          " · d⊥ = "+n(arm(rise),1)+" cm · F ≤ "+n(fLim)+" N · Δℓ ≤ "+n(cap)+" cm";
        return [flag===1&&!!latched,note,
          flag===3?"捲筒先滿。看下方收繩條，若讓繩扣靠近支點，上方拉力條會怎麼變？":
          overloaded&&!take?"還沒起轉就需要太大的拉力。移動繩扣或絞盤，怎麼讓藍色力臂變長？":
          flag===2?"再收繩就會超過拉力上限。比較現在和起點的垂直力臂，在哪裡最費力？":
          flag===1&&!latched?"艙蓋已抬高 10 cm，按下扣上艙鎖固定位置並確認結果。":
          flag===1?"比較峰值與現在的拉力。抬升相同高度時，收繩較少一定比較省力嗎？":
          take?"把手停在途中。上條是拉力，下條是收繩量。繼續順轉，哪一項可能先到上限？逆轉可退回。":
          "用上輪讀數換算上限。上條看拉力，下條看收繩量。絞盤低於支點 65 cm。順轉收繩，逆轉放繩。移動接點會復位。"];
      }
      const r=(q-p)/p,d=rise*r,f=240/r,h=112+.8*d;
      const old=!flag&&rise===15;
      crate(16,119-.8*rise,49,65,gold);
      L(40,112-.8*rise,40,119-.8*rise,gold,3);
      L(74,152,238,152,steel,4);
      L(110,64,395,64,steel,1);
      for(let j=2;j<=10;j++)L(40+40*j,57,40+40*j,68,dim,1.4);W(48,204,"240 N",gold);
      L(40,112,440,112,dim,7);L(40,112-.8*rise,40+q*40,h,mint,3);
      u.tap("hatch","切換抬升高度",42,54,()=>[p,q,rise===10?15:10,1]);
      if(!flag)u.legacy("stop","切換抬升高度",()=>[p,q,rise===10?15:10],"tap");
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
      if(q>2)u.drag("pivot","支點",x,159,a=>move(snap((a-40)/40,1,q-1),q));
      if(p<9)u.drag("hand","把手",y,63,a=>move(p,snap((a-40)/40,p+1,10)));
      return [rise===10&&f<=60&&d<=40,(old?"舊題手施力為 40 N。"+" · ":"")+"↑ "+rise+" cm · F = "+n(f)+" N · ↓ "+n(d)+" cm","把手越遠越省力，但金色箭頭尖端也更容易超出紅線。"];
    });

  lab("pulley-system","船塢穿繩工",
    "從左下固定端出發，向右一筆繞過交錯滑輪外槽，從上輪垂下繩尾。向下拉握把，讓 240 N 貨箱升高 1 m。用力不超過 80 N、拉繩最多 3 m。",
    "只數連到下架的受力繩段。每段張力相同，下架上升時每段都會縮短同樣長度。",
    [],[["reeve",67,69,101,35,135,69,135,145,169,179,203,145,203,69,237,35,271,69,271,146],["tail",271,164]],(s,u)=>{
      if(u.final){
        const fresh=s[0]===-1;
        const [n=0,end=0,...xy]=fresh?s.slice(2):s,posts=[];
        if(!fresh)u.archive?.("改從左下固定端拉出繩子，向右一筆繞過交錯的滑輪外側。從上輪垂下自由端。用不超過 80 N、最多拉 3 m，把 240 N 箱子升高 1 m。");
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
          u.drag("tail","下拉自由端",handle,grip,(_,y)=>locked?s:[-1,snap((y-86)/2.6,0,40),n,end],travel+" m");
          u.btn("reset","收繩重穿",()=>[-1,0,0,0]);
          return [!locked&&travel<=3&&near(h,1),"F = "+force+" N · L = "+travel+" m · h = "+Math.round(h*1000)/1000+" m",
            locked?"超過 80 N，煞車鎖住。試著用更多繩段承重。":travel>3?"拉繩已超過 3 m。比較是繩段太多，還是拉過了頭。":"只算同時連接上下架的繩段。下架每升 1 m，這些繩段各縮短多少？如果握把拉不動，可以收繩重穿。"];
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
          u.trace("reeve","沿輪槽穿繩",67,171,p=>{const path=trace(p);return [-1,0,...(path[1]?path.slice(0,2):path)]});
          u.legacyTrace("thread","沿輪槽穿繩",67,171,trace);
        }else u.trace("thread","沿輪槽穿繩",67,171,trace);
        return [!fresh&&n===3&&!!end,"N = "+n+(end?" · F = "+240/n+" N · "+n+" m":""),
          end?"比較省力倍數和自由端必須拉動的距離。":"由左下往上，依序經過第一個輪的左側、頂部和右側，繞下一輪時改從底部經過。"];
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
      [0,1].forEach(i=>u.tap(i?"bottom":"top",i?"下架":"上架",405,39+i*124,()=>i===t?s.slice(0,-1):k<6?[...s,i]:s.slice(0,-1)));
      u.btn("undo","退一段",k?()=>s.slice(0,-1):null);
      return [end&&240/j<=80&&j<=3,end?"F = "+n(240/j)+" N · "+j+" m":"N = "+max(0,j),"下架固定的繩頭也會向上提。點同一架可解開最後一步。"];
    });

  lab("contact-pressure","浮冰上的貨架",
    "把貨物分裝在前後兩條軌道。薄冰每片底板只能承受上次單片負荷的 ¾，厚冰能承受 13/12。搬移底板和兩箱貨物，讓兩腳都安全。架重不計，腳距仍為 8 m。",
    "移動貨物改變兩腳分擔的力，移動底板才會改變總承載力。重箱移動 1 格，輕箱要往反方向移幾格才能維持壓力？",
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
          u.drag(i?"front":"rear",i?"前軌輕箱":"後軌重箱",X,y,r=>{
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
          if(v>1)u.drag("sole"+i,i?"右側底板":"左側底板",z,171,(x,y)=>{
            const t=i?-1:1;
            const moved=abs(x-(480-z))<=84&&abs(y-171)<55?t:0;
            return w==null?[a-moved,b+moved,j]:[a-moved,b+moved,j,w];
          });
        }else u.tap(i?"right":"left",i?"右腳":"左腳",z,134,()=>i?[a,a+b<4?b+1:1,j]:[a+b<4?a+1:1,b,j]);
      });
      if(u.final){
        // Prior single-crate records describe two packages directly behind
        // one another. Moving either package now frees the other one.
        if(w==null)u.legacy("load","貨箱",r=>[a,b,snap((r-100)/8.75,4,28)/4]);
        const capacity=5*(a*limits[0]+b*limits[1]);
        const why=capacity<600?"兩腳總承載力低於總重。移動貨箱也補不回這個差額，先看底板放在哪側。":
          p>limits[0]?"總承載力夠了，但左腳超載。哪一箱往右挪一格的作用較大？":
          "每小格 0.25 m。右腳所受的力由兩箱對左腳的力矩總和決定。";
        return [p<=limits[0]&&q<=limits[1],"450 / 150 N → "+j+" / "+z+" m · "+"前次每片"+" "+unit+" N · "+"總承載"+" "+capacity+" N · "+
          n(left)+" / "+n(right)+" N · "+n(p)+" / "+n(q)+" kPa",why];
      }
      u.drag("load","貨箱",x,67,q=>[a,b,snap((q-100)/35,1,7)]);
      return [false,"x = "+j+" m · "+50*a+" / "+50*b+" cm² · "+n(left)+" / "+n(right)+" N · "+n(p)+" / "+n(q)+" kPa",
        "x 從左腳量起，每小格 0.25 m。同樣一片底板，在兩邊各能分擔幾牛頓？先檢查四片加起來能否承受全部重量。"];
    });

  lab("truss-bridge","淨空下的三角橋",
    "橋跨 10 m，繫桿已裝回。橋頂承重 6 kN，另受水平風力 1.5 kN。移動橋頂，再從兩側分別試吹。兩次的左、右橋台鉛直反力分別不得超過 3 kN 和 4.2 kN，繫桿張力不超過 4.8 kN。",
    "提高橋頂可減少繫桿張力，卻也加長風力對橋台的力臂。左端固定水平位置，右端可平移，風向改變時兩端的鉛直反力也會重分配。",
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
          u.tap(i?"east":"west",i?"向右吹風":"向左吹風",z,61,()=>[h,d,k,load,dir,seen|1<<i]);
        }
        u.drag("joint","移動橋頂接點",x,y,(p,q)=>{
          const H=snap((194-q)/3.2,15,45)/10,X=snap((p-50)/3.8,20,80)/10;
          const mask=H===h&&X===load?seen:wind>0?2:wind<0?1:0;
          return [H,d,k,X,wind,mask];
        });
        return [seen===3&&okL&&okR,
          "x = "+load+" m · h = "+h+" m · ↑ "+n(left)+" / "+n(right)+" kN · T = "+n(tie,3)+" kN",
          !wind?"左端是鉸支承，右端可水平移動。先點一側風扇，觀察兩端向上的反力。":
          !current&&tie>4.800001?"繫桿超載。把橋頂抬高，觀察張力和兩座橋台的鉛直反力。":
          !current?"橋台超載。把載重移離那一端，或縮短風力的力臂。":
          "改動橋頂會清除另一個風向的紀錄。保持橋形，再點另一側試吹。"];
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
        u.drag("jack","橋台千斤頂",...point(J),(p,q)=>{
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
        W(390,84,wind?"卡住":k?"已拆":"",wind?red:mint);
        P([[480-x,195],[240,y],[x,195]],h===3?mint:blue,6);
        A(240,17,240,y-16,gold);W(291,30,"6 kN",gold);
        u.tap("pin","拔插繫桿銷",240,195,()=>[h,d,k?0:+free,J, +(!k&&!free)]);
        u.legacy("tie","拆裝繫桿",()=>[h,d,1-k],"tap");
        u.drag("peak","橋頂",240,y,(_,b)=>{
          const v=snap((195-b)/38,1,3);
          return v===h?state:[v,d,0,J,0];
        },h+" m");
        u.drag("span","跨距",x,195,a=>{
          const v=snap((a-240)/38,2,5);
          return v===d?state:[h,v,0,J,0];
        },2*d+" m");
        return [false,2*d+" × "+h+" m · F = "+n(f)+" kN · J = "+J+" kN · T = "+n(T,2)+" kN","每支斜材向外推橋台。千斤頂太弱時繫桿受拉，太強時受壓。讓接頭卸載再拔銷，調橋形會重新插銷。"];
      }
      u.archive?.("把橋跨拉到 10 m，拆開繫桿讓兩座固定橋台代替它抵抗水平推力。讓每支斜材的軸向壓縮力最小，讀出每個橋台要承受的水平推力。",null,"點底邊中心切換繫桿。跨距不變時，抬高頂點看斜材壓力和水平推力是否都下降。");
      if(k){
        A(480-x,195,445-x,195,gold);A(x,195,x+35,195,gold);
        L(480-x,195,x,195,dim,1,true);
      }else L(480-x,195,x,195,blue,6);
      if(k){
        L(480-x,188,480-x,200,gold,4);L(x,188,x,200,gold,4);
      }
      R(228,191,24,8,steel,dim,2);
      u.tap("tie","拆裝繫桿",240,195,()=>[h,d,1-k]);P([[480-x,195],[240,y],[x,195]],h===3?mint:blue,7);
      A(240,17,240,y-16,gold);W(291,30,"6 kN",gold);W(240,229,d*2+" m");W(87,76,h+" m");
      L(125,81,125,195,dim,1,true);for(let i=0;i<=3;i++)L(118,81+i*38,132,81+i*38,dim,1);
      C(480-x,195,6,steel,dim);
      u.drag("peak","橋頂",240,y,(_,b)=>[snap((195-b)/38,1,3),d,k]);
      u.drag("span","跨距",x,195,a=>[h,snap((a-240)/38,2,5),k]);
      return [!k&&d>=4&&f<=5,2*d+" × "+h+" m · F = "+n(f)+(k?" kN · H = ":" kN · T = ")+n(3*d/h)+" kN","先跨過河道，再增加三角形的高度。"];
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
      u.legacy("lift","調坡",(x,y)=>[snap(Math.atan2(212-y,x-40)*180/pi,5,50),0,90,0]);
      u.legacy("drop","放手",()=>[16,16,90,1],"tap");
      u.legacy("rough","放手",()=>[16,16,90,2],"tap");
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
    u.drag("foot","支腳底距 d",x,207,(X,Y)=>{
      if(abs(Y-207)>33||X<108||X>256)return state;
      const d=snap((X-25)/13,8,16);
      return d===run?state:[d,h,0];
    },run+" cm");
    u.drag("rack","起始高度 h₀",x+26,y,(X,Y)=>{
      if(abs(X-x-26)>42||Y<69||Y>180)return state;
      const z=snap((196-Y)/13,3,8);
      return z===h?state:[run,z,0];
    },h+" cm");
    u.tap("notch","升一齒前後各試一次",378,196,()=>[run,h,1]);
    const a=h+"/"+run,b=(h+1)+"/"+run;
    const range=split?a+" ≤ μₛ < "+b:current.slide?"μₛ < "+a:"μₛ ≥ "+b;
    const observed=t=>test?result(t)+" "+(t.slide?"滑動":"靜止"):"—";
    return [false,"tan θ = "+a+" "+observed(trials[0])+" · "+b+" "+observed(trials[1])+(test?" · "+range:"")];
  }

  lab("incline-friction-coefficient","捕捉第一毫米",
    "同一種接觸面，用斜板和水平拉力交叉檢查。平臺上的木塊重 10 N。分別調坡和拉環，再同時放手。找一滑一靜的組合，讓 tan θ 和 F／(10 N) 相差不超過 0.025。",
    "斜板的沿面力和正向力之比是 tan θ，平臺上則是水平拉力除以重量。兩個比值中，靜止那個提供下限，滑動那個提供上限。",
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
        u.drag("bank","調坡",...tip(a),(x,y)=>{
          const next=snap(Math.atan2(182-y,x-40)*180/pi,5,50);
          return jack&&a===next?state:[next,l,h,0,pull];
        },a+"°");
        u.drag("force","水平拉環",X,133,x=>{
          const next=snap((x-306)/1.6,5,95);
          return jack&&pull===next?state:[a,l,h,0,next];
        },(pull/10).toFixed(1)+" N");
        u.tap("pair","同步放手",240,206,()=>[a,l,h,1,pull]);
        // Retain any tighter limit from the first pair. For example, a
        // 7/12 slip is a better upper limit than a later slip at 5.9 N.
        const lower=jack&&max(jack[1]/jack[0],rampMoves?0:r,flatMoves?0:s);
        const upper=jack&&min((jack[1]+1)/jack[0],rampMoves?r:Infinity,flatMoves?s:Infinity);
        const coarse=jack?jack[1]+"/"+jack[0]+"–"+(jack[1]+1)+"/"+jack[0]:l+"°–"+h+"°";
        const bound=jack?Math.floor(lower*1000)/1000+" ≤ μₛ < "+Math.ceil(upper*1000)/1000:
          split?Math.floor(min(r,s)*1000)/1000+" ≤ μₛ < "+Math.ceil(max(r,s)*1000)/1000:rampMoves?
          "μₛ < "+Math.ceil(min(r,s)*1000)/1000:"μₛ ≥ "+Math.floor(max(r,s)*1000)/1000;
        return [!!k&&split&&abs(r-s)<=.025,"粗測"+" "+coarse+" · "+a+"°"+(k?rampMoves?" ↙":" ✓":"")+" · "+pull/10+" N"+(k?flatMoves?" →":" ✓":"")+" · Δ = "+n(abs(r-s),4)+(k?" · "+bound:""),
          !k?"藍、綠兩點是上次的靜止與滑動角度，兩套器材同時從靜止放手。":
          !split?rampMoves?"兩塊都滑動，只得到上限。減小一邊的沿面力。":
          "兩塊都停住，只得到下限。哪一邊比較接近起滑？":
          "保留兩種不同結果，再讓兩個比值靠近。"];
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
      u.drag("lift","調坡",...p(230),(x,y)=>[snap(Math.atan2(212-y,x-40)*180/pi,5,50),l,h,recorded>=2?3:0],a+"°");
      if(u.final&&h>l&&h<90){
        // Every release keeps the tightest measured limits. This lever
        // magnifies that interval only, down to the last degree.
        const X=d=>212+240*(d-l)/(h-l),base=217;
        L(212,base,452,base,ink,1.5);
        for(let i=l;i<=h;i++)L(X(i),base-4,X(i),base+(i%5?5:10),i===l?blue:i===h?mint:dim,i%5?1:2);
        W(221,190,l+"°",blue,16);W(446,190,h+"°",mint,16);
        C(X(trim(a,l,h)),base,6,mint);
        u.drag("vernier","區間放大尺",X(trim(a,l,h)),base,x=>[snap(l+(h-l)*(x-212)/240,l,h),l,h,0]);
      }
      const record=()=>[a,slide?l:max(l,a),slide?min(a,h):h,1];
      if(u.final)u.tap("drop","放手",375,176,record);
      else{
        // A narrow first pair must not strand a learner in coarse mode.
        // The coarse card keeps the outer observations, the fine readings
        // come from the two independent tests in the next phase.
        u.legacy("drop","放手",record,"tap");
        u.tap("rough","放手",375,191,()=>[a,slide?l:l?min(l,a):a,slide?h===90?a:max(h,a):h,2]);
      }
      if(!u.final&&k===2)return [false,"測試角"+" "+a+"° · "+(slide?"↙":"✓")+" · "+(l||"—")+"° / "+(h<90?h:"—")+"°","藍色記錄尚未滑動的最大角，綠色記錄已滑動的最小角。"];
      return [h-l===1,(u.final?"舊題沿底尺找出相差 1° 的一滑一靜。"+" · ":"")+(Math.floor(Math.tan(rad(l))*1000)/1000)+" ≤ μₛ "+(h===90?"":"< "+Math.ceil(Math.tan(rad(h))*1000)/1000),"藍色記錄尚未滑動的最大角，綠色記錄已滑動的最小角。"];
    });

  lab("collision","頻閃照片裡的碰撞",
    "沿用量到的恢復係數。甲車 1 kg、乙車 2 kg，碰前速度各為 +5、−1 m/s。向右為正。拖動兩張預測帶上的箭頭，標出碰後速度，再試撞驗證。",
    "恢復係數是分離速率除以接近速率。換車後要用新的接近速率，並把各車的速度分別乘上質量，才可核對總動量。",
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
          u.drag(i?"guessB":"guessA",i?"乙車碰後速度":"甲車碰後速度",X,y,x=>{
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
            u.drag("exchange","保持總動量，交換衝量",X(b),154,x=>{
              const q=snap((x-240)/17.5,2*lo,2*hi)/2;
              return [0,P-2*q,q];
            });
          }
        }
        u.btn("test","試撞驗證",f?null:()=>[1,a,b]);
        return [!!f&&match,
          "A / B = "+signed(a)+" / "+signed(b)+" m/s"+(f?" · p′ = "+n(P)+" kg·m/s "+(momentum?"✓":"×")+" · Δv = "+n(spread)+" m/s "+(diff?"✓":"×"):""),
          !f?"先算兩車接近的速率，再用先前的 e 估計兩箭頭的速度差。":
          !momentum?"上方燈號檢查動量。乙車質量是甲車的兩倍，它的速度每改一格，總動量會改變多少？":
          "總動量正確了。拖紫色連桿讓兩車交換等大反向的衝量，能保持動量同時修正分離速率嗎？"];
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
      u.tap("pad","換緩衝片",xb-31,55,()=>[0,0,4,material%3+1]);
      if(!f){
        R(23,40,9,36,steel,dim,1);S(32,56,63,56,4,7,gold);
        W(190,27,"8 m/s",gold,14);
        u.tap("fire","釋放甲車",45,56,()=>[1,a,b,material]);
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
          u.drag(j?"jawB":"jawA",j?"量乙車位移":"量甲車位移",X,y,x=>{
            const d=snap((x-94)/18,0,16)/4;
            return j?[1,a,d,material]:[1,d,b,material];
          },reading+" m");
        }
      }
      for(let i=0;i<=4;i++)W(94+72*i,218,i+" m",dim,14);
      return [false,f?"Δx = "+a+" / "+b+" m · Δxᵣ = "+n(b-a)+" m · e* = "+(b>=a?n((b-a)/4,4):"×"):"A / B = +8 / 0 m/s","兩張底片的零點都是碰撞瞬間各自的車心。"];
    });

  lab("momentum-cons","無煞車編組場",
    "停車後，把上層貨箱移到另一車廂。外部再讓兩車分別以 +3、−2 m/s 發車。預測這次接合損失幾 kJ，拖動底尺後試撞。",
    "重新發車後，兩車的總動量從前次的 5 t·m/s 變成零。每次碰撞各自守恆動量。第一次動能從 17.5 降到 2.5 kJ，第二次從 15 降到零，兩次都損失 15 kJ。",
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
        if(!u.final)u.legacy(i?"east":"west",i?"右廂":"左廂",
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
          u.drag("crate"+i,["第一箱貨","第二箱貨","第三箱貨"][i],x,y,p=>{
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
        u.drag("transfer","移一箱貨物到另一車",pin,121,x=>(left?x>270:x<210)?[b,a,0,w]:[a,b,k,w]);
        u.drag("absorb","預測損失的動能",75+16*(w-5),222,x=>{
          const guess=5+snap((x-75)/8,0,40)/2;
          return [a,b,guess===w?k:0,guess];
        },w+" kJ");
      }else{
        if(k)u.btn("unload","重回裝貨區",()=>[1,1,0,w]);
        u.drag("velocity","預測接合末速",235+80*w,222,x=>{
        const guess=snap((x-235)/16,-10,10)/5;
        return [a,b,guess===w?k:0,guess,...slot];
      },w+" m/s");
      }
      L(75,222,395,222,dim);
      for(let j=0;j<=20;j++)L(75+16*j,217,75+16*j,227,dim);
      W(43,221,u.final?"5":"−2",dim,14);
      W(429,221,u.final?"25":"+2",dim,14);
      W(235,201,(u.final?"E* = ":"v* = ")+predict,k?(match?mint:red):gold,14);
      u.btn("join","發車連結",a+b===5&&!k?()=>[a,b,1,w]:null);
      const speed=k?"v = "+n(v)+" m/s":"p = "+p+" t·m/s";
      const comparison=k?" · "+n(before)+" → "+n(after)+" kJ":"";
      const hint=!swapped?"在碰撞前重新裝車。外部把換過貨的兩車加速到各自原有的速度，總動量要重新計算。":
        "先用總動量算共同速度，再從碰前兩車動能總和扣掉接合後的動能。";
      return [k===1&&swapped&&match,
        a+" + "+b+" t · "+speed+" · "+(u.final?"E* ":"v* ")+predict+comparison,hint];
    });

  lab("impulse","接住再回送",
    "手套在金框內有半秒不施力。移動兩端接點，左右移整段停頓，向上加大該段左推力。讓 1 kg 球從向右 3 m/s 停住半秒，再於第 1 秒末以 2 m/s 向左離手。",
    "上次的速度虛線只在金圈處瞬間過零。這次先用掌根抵銷來球的動量，讓速度在半秒內維持為零，再用指節送回。",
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
          u.drag(end?"fingers":"palm",end?"回送指節":"接球掌根",X,y,(r,s)=>{
            const value=snap((122-s)/5,end?4:6,16);
            return [snap((r-40-200*end)/10,2,18),end?b:value,end?value:after];
          });
        }
        u.drag("gap","移動停頓區",x+100,96,r=>[snap((r-140)/10,2,18),b,after]);
        if(c==null){
          [6,8,10,12,14].forEach((f,i)=>u.legacy("glove"+i,"手套推力 "+f+" N",()=>[a,f],"tap"));
          u.legacy("pause","移動停頓區",x=>[snap((x-140)/20,1,9),b]);
        }
        return [near(enter,0)&&near(leave,-2),"J₀ = "+prior+" N·s · t₀(v=0) = "+first.halt+" s · F = −"+b+" / −"+after+" N · t = "+t+" s · v₁ = "+n(enter,3)+" m/s · v₂ = "+n(leave,3)+" m/s",
          near(leave,-2)&&!near(enter,0)?"末速和上次相同，停頓時球卻還有位移。哪一段衝量分配錯了？":
          near(enter,0)?"球已停穩，剩下的時間和回送力要補足多少衝量？":
          "上方是左推力的大小，下方是速度。框內斜率為零時，速度是否也為零？"];
      }
      const {v,w,end,halt,turn}=catchThrow(a,b);
      [a,b].forEach((f,i)=>{
        const x=60+180*i,y=100-11*f;
        R(x,min(100,y),180,abs(y-100),i?"#4f4033":"#1f434d",i?gold:mint);
        for(let j=0;j<5;j++)L(x+18+36*j,100,x+18+36*j,y,steel,1.5);
        for(let j=-8;j<=6;j++)L(x-4,100-j*11,x+4,100-j*11,dim,1);
        W(x+130,36,f+" N");
        u.drag(i?"send":"catch",i?"回送力":"接球力",x+90,y,(_,q)=>i?[a,snap((100-q)/11,-8,6)]:[snap((100-q)/11,-8,6),b]);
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
      u.trace("scoop","接球再回送",174,219,pts=>{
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
        " · x = 0 → "+(turn==null?"":n(turn,3)+" → ")+n(end,3)+" m","零線下的力向左。先讓第一段衝量與原本的動量相消。"];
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
  lab("collision2d","兩袋一桿",
    "球袋照上次兩個落點上下鏡射。轉紫色碰點規，虛線白球標出接觸位置，桿身跟著瞄準。沿桿拉出速度再出桿，讓兩球在碰後 1 s 各進一袋。",
    "靶球沿球心連線取得法向速度，白球保留切向速度，兩個出射方向垂直。",
    [0,3],[["contact",171,167],["drawBack",49,138],["shoot"]],(state,u)=>{
      const [d,v,f,guide]=state;
      const former=!u.final&&!f&&(d!==0||v!==3);
      if(former)u.archive?.("白球向右正撞或擦撞等質量的靜止球，完全彈性碰撞。讓靶球朝右下方飛，碰後白球速率 3 m/s、靶球 4 m/s。看兩支箭頭和球袋的位置。");
      if(u.final&&!guide)u.archive?.("白球換到下方發球點。拖動球桿尾部，改變角度和拉桿長度，再出桿。兩球等重、完全彈性且無摩擦，讓兩球在碰後 1 s 各進一袋。");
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
          u.drag("contact","轉動碰點規",...at(d),(x,y)=>{
            const next=snap(Math.atan2(120-y,max(1,233-x))*180/pi,-65,40);
            return next===d?state:[next,v,0,1];
          });
          u.drag("drawBack","沿球桿拉回",...handle,(x,y)=>{
            const next=snap(((129-x)*tx+(sy-y)*ty-20)/12,1,6);
            return next===v?state:[d,next,0,1];
          });
          u.tap("shoot","出桿",129,sy,f?null:()=>[d,v,1,1]);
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
          return [score,"φ = "+(-d)+"° · v = "+v+" m/s"+(f?" · v₁ = "+n(v*abs(offset)/30)+" · v₂ = "+n(normal)+" m/s":""),"哪一球沿接觸時的球心連線離開？先把它對準相同顏色的球袋，再用上一次量到的速率檢查桿速。"];
        }
        u.drag("pullCue","拉桿瞄準",...handle,(x,y)=>[
          3*snap(Math.atan2(138-y,max(1,129-x))*60/pi,-6,6),snap(hypot(129-x,138-y)/16,1,6),0
        ]);
        u.btn("strike","出桿",f?null:()=>[d,v,1]);
        return [!!f&&hit&&hypot(X-316.2,Y-57.6)<8&&hypot(x-255.8,y-200.4)<8,
          "θ = "+(-d)+"° · v = "+v+" m/s"+(f?(hit?" · v₁ = "+n(v*abs(offset)/30)+" · v₂ = "+n(normal)+" m/s":" · 未相撞"):""),
          f&&hit?"小直角標出球心連線與白球切線。若出射方向已經對了，兩段箭頭的長度還差多少？":!hit?"調整桿尾，讓虛線從靶球旁擦過。":"比較上一輪的兩個速率。拉桿長度改變入射速率，桿尾上下移動會改變碰撞位置。"];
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
      u.legacy("white","白球準線",aim);u.legacy("cue","桿速",speed);
      u.drag("spot","白球準線",105,y,(p,q)=>abs(q-y)<1.5?state:[...aim(p,q),...(former?[]:[1])],"b / 2r = "+n(b));
      u.drag("springCue","桿速",45+16*v,198,x=>abs(x-45-16*v)<8?state:[...speed(x),...(former?[]:[1])],v+" m/s");
      return [hypot(X-316.2,Y-57.6)<8&&hypot(p-255.8,q-200.4)<8,"b / 2r = "+n(b)+" · v₁ = "+n(v*abs(b))+" · v₂ = "+n(v*a)+" m/s","先由能量守恆推算入射速率，再調白球往哪一側偏。"];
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
  lab("recoil","太空艙分批卸貨",
    "空艙和每包貨各 1 kg。從艙門畫過四包貨，每包按標示的對地動量射出。各次相隔 1 秒，只有第二到第三包的等候時間可調。全程動量不超過 ±3 N·s，卸完要靜止並回到原點 5 cm 內。",
    "反衝動量和貨包的動量正好相反。卸貨順序決定各段速度，等待時間改變位移，最後靜止不表示回到原點。",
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
          u.trace("dispatch","畫卸貨順序",55,144,p=>[-1,tick,...plan(p)]);
          u.legacyTrace("order","規劃卸貨順序",55,144,plan);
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
          u.drag("pause","第三包釋放時刻",X,208,x=>[-1,snap((x-103)*8/58,4,32),m,p,h,...order],tick/8+" s");
          return [m===4&&p===0&&h<=3&&abs(x.at(-1))<=.05,m+"/4 · p = "+p+" N·s · max = "+h+" N·s · Δt = "+tick/8+" s · Δx = "+n(x.at(-1),3)+" m",
            h>3?"先看哪一包讓峰值超標。改變等待時間不會改變反衝動量。":"反衝動量除以當下的剩餘質量，才是漂移速度。看底圖每段斜率。第二包射出後，太空艙要往回漂多久，才能抵消其餘兩段位移？"];
        }
        u.archive?.("從艙門出發，畫一條依序經過四個貨包的卸貨路線。每包按標示的對地動量射出，途中太空艙和剩貨的動量大小不能超過 3 N·s，卸完要靜止。","每次射出都讓剩下的系統得到相反的動量變化。卸貨順序會改變過程中的峰值。");
        L(180,205,300,205,mint,7);A(240,205,240+20*p,205,h>3?red:ink);
        u.trace("order","規劃卸貨順序",55,144,plan);
        return [m===4&&p===0&&h<=3,m+"/4 · p = "+p+" N·s · max = "+h+" N·s · "+order.map(i=>load[i]).join(" → "),
          "細看哪一次卸貨會超出綠條。由艙門重畫時，可繞過還不想卸的包裹。"];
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
      u.btn("again","全部回收",()=>[0,0,0]);
      return [m===15&&p===0&&h<=3,"p = "+p+" N·s · max = "+h+" N·s","綠條是容許範圍。若某包動量過大，先卸另一方向的貨。"];
    });

  lab("ballistic-pendulum","兩道測速閘",
    "黏土以 198 m/s 撞入擺錘。選一塊黏土並調整擺錘質量，讓黏合後升到剛才旗高的兩倍，誤差 0.5 cm 內。先設碰後速度閘，誤差 0.025 m/s 內。",
    "短暫碰撞近似守恆水平動量，黏合時動能會損失。擺升過程才用剩餘動能換算位能。",
    [1,8,0],[["clay3"],["ballast",276,214],["match",167,111],["impact"]],([v,h,f,m=0,mass],u)=>{
      const fresh=u.final&&mass!=null;
      if(u.final&&!fresh)u.archive?.("速度固定為 198 m/s，擺錘重 990 g。從盒中選出一塊黏土，讓它黏入擺錘後升高 20 cm，誤差 0.5 cm 內。先把速度閘設到預期的碰後速率，誤差 0.025 m/s 內。");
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
      if(fresh&&h===20)u.legacy("gate","速度閘",gate);
      u.drag(fresh?"match":"gate","速度閘",55+40*v,111,x=>{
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
          u.drag("ballast","擺錘配重",grip,214,x=>{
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
        u.btn("impact","黏土撞擊",m&&!f?()=>fresh?[v,h,1,m,mass]:[v,h,1,m]:null);
        return [!!f&&near(v,speed,.025)&&near(height,h,.5),(fresh?"M = "+mass+" g · ":"")+"m = "+m+" g · v* = "+v+" m/s"+(f?" · v = "+n(speed)+" m/s · h = "+n(height)+" cm":""),
          fresh?"擺高加倍，底部速率會變成幾倍？先用速度閘預報，再讓黏土和擺錘共享碰後速度。擺錘越重，分到的速率越小。":"用 20 cm 換算擺錘的底部速率。黏土也跟著擺動，要把它算進碰後總質量。"];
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
      u.drag("flag","高度旗",425,y,(_,b)=>[v,snap((183-b)/3.5,0,40),0],h+" cm");
      u.btn("release","從旗高放擺",f===1?null:()=>[v,h,1]);
      return [!!f&&h===10&&accurate,"v* = "+v+" m/s · h = "+h+" cm"+(f?" · v = "+n(speed,3)+" m/s"+(accurate?" · ✓":" · ×"):""),
        "比較放手高度與底部速率。"];
    });

  lab("center-of-mass","無人機吊運板",
    "相機和電池鎖定。把 1 kg 與 2 kg 配重沿板底雙軌移動，拖過中線可交換軌道。每軌一塊，讓質心回到吊點，兩配重繞吊點鉛直軸的轉動慣量合計不得超過 16 kg·格²。",
    "交換前後軌能改變橫向以外的偏移。沿軌移動時，重配重移一格的效果等於輕配重移兩格。",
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
          u.drag(i===1?"lightRail":"heavyRail",i===1?"輕配重滑座":"重配重滑座",x,y,(p,q)=>{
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
        return [dx===0&&dy===0&&I<=16,"原質心"+" ("+ox+", "+oy+") · x₁ / x₂ = "+Lx+" / "+Hx+" · Δx = "+n(dx)+" · Δy = "+n(dy)+" · I = "+I+" "+"kg·格²",
          !dx&&!dy&&I>16?"板已平衡，但配重離心太遠。把兩塊移近中心，保持質量矩不變。轉動慣量是各配重質量乘距離平方的總和。":
          dy?"向下為正。兩軌離中心一樣遠，較重的配重應放在哪一側？":
          "兩軌的前後偏移已抵銷。原來 4 kg 的設備偏了半格，水平質量矩要如何補回？"];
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
          u.drag("clip","安裝配重",240+20*r,120+20*t,(p,q)=>[a,b,j,w,snap((p-240)/20,-8,8),snap((q-120)/20,-4,4)]);
        }
        return [dx===0&&dy===0,"舊題只裝一塊配重，讓質心回到中央。"+" · m = "+w+" kg · Δx = "+n(dx)+" · Δy = "+n(dy),
          "左邊選質量，再移到十字左側的空格。試把較重的配重移近吊點。"];
      }
      for(const z of [-10,10])C(250,120+z,4,"none",mint,1.6);
      u.drag("battery","電池卡槽",240,120+20*j,(_,y)=>[a,b,snap((y-120)/20,-4,-2),...(Lx!=null?[0,0,0,0]:[])]);
      const lens=(q,r)=>[snap((q-240)/20,2,7),snap((r-120)/20,-3,3),j];
      u.legacy("lens","相機",lens);
      u.drag("frame","相機",x,y,(q,r)=>[...lens(q,r),0,0,0,0]);
      return [dx===0&&dy===0,"Δx = "+dx+" · Δy = "+dy,"紅箭頭指向質心。相機移動一格，質心會移動幾格？"];
    });

  lab("force-time-profile","重塑推力脈衝",
    "把銷釘拖到另一根銷釘上，每次轉移 1 N，總衝量不變。每根可調 0～6 N。下尺分出前、後兩秒的衝量。讓 2 kg 靜止小車在第 2 秒末達到 3.5～3.75 m/s，全程推力不超過 5 N。",
    "前、後段銷釘各管一側的面積，中段銷釘的影響則平分在兩側。前兩秒多出的衝量正好從後兩秒移來，所以小車中途變快，末速仍相同。",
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
          u.drag(key,["前段銷釘","中段銷釘","後段銷釘"][i],x,Y(h),p=>{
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
          " · 相對原凸輪 Δv₂ = "+(delta>0?"+":"")+delta+" m/s",
          peak>5&&v>=3.5&&v<=3.75?"第 2 秒末的速率已達標，但推力超過紅線。怎樣降低峰頂，又不把太多衝量移到後兩秒？":
          peak>5?"紅線是推力上限。把過高的銷釘拖到另一根銷釘。下尺的兩段長度和原來各差多少？":
          v<=3?"下尺的白線是原來的分界。前兩秒的衝量有增加嗎？比較從後段移到中段和移到前段的效果。":
          v<3.5?"小車在第 2 秒末已比原來快，還差一點。從哪根銷釘移出 1 N，對前兩秒的衝量影響最大？":
          "上圖細線是原來的推力。第 2 秒末與第 4 秒末，哪一次的累積衝量和原來一樣？"];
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
      u.trace("cam","從起點切出凸輪",24,195,points=>{
        const [x,y]=points.reduce((p,q)=>q[1]<p[1]?q:p);
        const last=points.at(-1)[0];
        if(x<72||y>187||last<=x)return [a,f,d];
        return [...crown(x,y),runout(last)];
      });
      u.drag("end","推力終點",e,195,x=>[a,f,runout(x)]);
      u.drag("peak","推力峰點",x,y,(x,y)=>[...crown(x,y),d]);
      return [false,"F("+a+" s) = "+f+" N · F₂ = "+n(instant)+" N · J₂ = "+n(q)+" N·s · v₂ = "+n(q/2)+" m/s · v("+d+" s) = "+n(p/2)+" m/s · J = "+p+" N·s","先調總面積，再把面積往前或往後挪。"];
    });

  lab("rocket-equation","精密交會點火",
    "從靜止燃掉 3 t，其中 1 t 連續快排氣。移動橙色區塊，再把轉向鈕放到要掉頭反推的耗油刻度。試飛時，轉向速率要在 228–244 m/s，結束速率不超過 12 m/s。",
    "先加速再反推，忽略重力和轉向耗時。試飛時，橙色區間內的排氣速率是其他區間的兩倍。關鍵是兩段速度增量幾乎抵銷。火箭越輕，同樣一噸推進劑產生的速度增量越大。",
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
          W(237,81,"前次增速"+" "+n(ref[1],1)+" m/s",blue,16);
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
        u.drag("burnWindow","快排氣區間",a+60,127,x=>[snap((x-120)/6,0,40),0,q]);
        u.drag("flip","轉向耗油量",b,204,x=>[m,0,snap((x-60)/6,1,59)]);
        u.btn("fly","試飛",v?null:()=>[m,1,q]);
        const settings="快排氣起點 "+z+" t · 轉向 "+t+" t · ";
        return [!!v&&near(peak,236,8)&&abs(end)<=12,
          settings+(v?"vₚ = "+n(peak,1)+" m/s · v = "+n(end,1)+" m/s":
            "前次耗油"+" "+n(10-ref[0],3)+" t"),
          !v?"灰線是前次的增速曲線。這次用完整 3 t。兩排每小格 0.05 t，轉向只改變推力方向，速度不會瞬間反號。":
          abs(end)>12?end>0?"結束時仍向前。試著提早掉頭，讓反推也分到更多推進劑。":"反推過多，火箭已往回走。把轉向鈕往耗油量較大的一側移。":
          "兩段增量已接近抵銷。峰值偏低時把快排氣往後移，偏高就往前。再重新平衡增量。"];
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
      u.btn("refill","重裝燃料",()=>[10,0]);
      if(limit){
        const base=used[0]*Math.log(10/9)+used[1]*Math.log(9/8),set=s[3]??100;
        L(60,206,420,206,steel,4);
        for(let i=0;i<=30;i++)L(60+12*i,199,60+12*i,i%5?208:215,dim,1.6);
        const x=60+1.2*set;
        R(x-7,196,14,20,gold,bg,2);
        u.drag("cutoff","末段增速斷油閥",x,206,p=>{
          const value=2*snap((p-60)/2.4,1,150);
          const left=max(7,8*Math.exp(-value/nozzle));
          return [left,base+nozzle*Math.log(8/left),used[0],used[1],nozzle,value];
        });
        const reason=m!==8&&v>470&&m>=7.04?"":m===8?"最後一段用剩下的噴嘴。移動斷油閥設定這一段的增速上限，放開就能試飛。":
          m<7.04?"預備燃料不足。調低末段增速，或重裝燃料換點火順序。":
          "保留相同的前兩拍，試著把末段增速調高。";
        return [false,"末段噴嘴"+" "+nozzle+" m/s · Δv₃ ≤ "+set+" m/s · ΣΔv = "+n(v,1)+" m/s · "+
          "剩餘配額"+" "+n(1000*(m-7),1)+" kg"+(reason?" · "+reason:""),reason||"✓"];
      }
      const pulses=s.map((e,i)=>n(e*Math.log((10-i)/(9-i)),1));
      const ledger=pulses.length?" · Δv = "+pulses.join(" / ")+" m/s · ΣΔv = "+n(v,1)+" m/s":"";
      return [false,"m = "+m+" t"+ledger,"將同樣幾次點火換個順序，觀察快排氣在哪一拍最有效。"];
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
  lab("multistage-rocket","空桶也有重量",
    "試飛 74 秒。第一級每秒燒 0.10 t，耗盡後可滑行再分離。分離時第二級立即點火。點噴口選引擎，拖時間線設定分離。增速須達 2.13 ± 0.02 km/s，二級至少留油 0.30 t。",
    "分離本身不改速度，卻減少下次燃燒要加速的質量。太早分離會丟掉尚未利用的推進劑。",
    [4,2,0,0],[["engine"],["pin",213,182],["run"]],([a,b,k,v,nozzle],u)=>{
      if(u.final&&nozzle!=null){
        const {t,burn,idle,rate,left,first,second,total,coast}=launchWindow(a,nozzle);
        const X=s=>47+5.2*s,stop=X(t),done=X(74-coast),unused=n(4-burn/10);
        W(108,22,"I · 餘 "+unused+" t",gold,16);W(342,22,"II · 餘 "+left+" t",mint,16);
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
        u.drag("pin","一級分離時刻",stop,182,x=>{
          const q=snap((x-47)/5.2,0,74)/10;
          return q===a?[a,b,k,v,nozzle]:[q,b,0,0,nozzle];
        },t+" s");
        u.tap("engine","更換二級引擎",244,84,()=>[a,b,0,0,nozzle===2?2.5:2]);
        u.btn("run","試飛",k?null:()=>[a,b,1,total,nozzle]);
        // A duration beyond burnout has no matching fuel mass.
        // Enter that mode only from the common starting position.
        if(t===20&&nozzle===2&&!k){
          u.legacy("separateAt","一級分離前消耗量",X=>[snap((X-85)/8,0,40)/10,b,0,0]);
          u.legacy("reserve","二級關機時餘量",X=>[a,snap((X-85)/8,0,40)/20,0,0]);
          u.legacy("mission","試飛",()=>[a,b,1,2*Math.log(10/(10-a))+2*Math.log(4/(2+b))],"btn");
        }
        return [!!k&&left>=.3&&near(total,2.13,.02),
          "t₁ = "+burn+" s · t₂ = "+n(74-t-coast)+" s · "+"II · 餘 "+left+" t · "+
          (k?"Δv = "+n(first,3)+" + "+n(second,3)+" = "+n(total,3)+" km/s":"vₑ₂ = "+nozzle+" km/s · "+rate+" t/s"),
          idle?"第一級已燒完，灰色區段沒有推力。再延後分離只會縮短第二級可用的燃燒時間。":coast?"第二級已經耗盡。空白時段只能滑行，試著縮短第二級點火時間，或改選耗油較慢的引擎。":left<.3?"這次餘油不足。第二級每多燒一秒，要多用多少燃料？":"兩款引擎推力同為 100 kN。排氣越快，每秒需要的燃料越少。晚分離能多用第一級燃料，第二級還能燒多久？"];
      }
      if(u.final){
        u.archive?.("酬載 1 t，兩級乾重各 2、1 t，燃料各 4、2 t。調整一級分離前消耗量與二級關機時餘量。試飛增速須達 2.13 ± 0.02 km/s，二級保留至少 0.30 t。");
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
        u.drag("separateAt","一級分離前消耗量",x,69,X=>[snap((X-85)/8,0,40)/10,b,0,0]);
        u.drag("reserve","二級關機時餘量",y,159,X=>[a,snap((X-85)/8,0,40)/20,0,0]);
        u.btn("mission","試飛",k?null:()=>[a,b,1,first+second]);
        // Compare flight programs with the SAME total burned mass.
        // This shifts both cutoff commands, never fuel between tanks.
        const spent=n(a+2-b),lo=max(0,Math.ceil(n(10*(spent-2)))/10),hi=min(4,Math.floor(n(10*spent))/10);
        if(k&&hi-lo>=.7){
          L(85+80*lo,202,85+80*hi,202,violet,3.4);
          for(let q=0;q<=round((hi-lo)*10);q++){
            const X=85+80*lo+8*q;
            L(X,198,X,q%5?205:208,ink,1.2);
          }
          u.drag("budget","固定耗油總量，改分配",x,202,X=>{
            const q=snap((X-85)/8,round(10*lo),round(10*hi))/10;
            return [q,n(2+q-spent),0,0];
          });
        }
        W(240,227,k?"Δv₁ = "+n(first,3)+" · Δv₂ = "+n(second,3)+" km/s":"m₀ = 10 t · vₑ = 2 km/s",ink,14);
        return [!!k&&b>=.3&&near(v,2.13,.02),"Δv = "+(k?n(v,3)+" km/s":"—")+" · "+"棄油 "+n(drop)+" t · "+b+(b>=.3?" t ✓":" t ×"),
          b<.3?"先替第二級留足返航燃料。第一級有多少燃料還沒做功就被丟掉？":
          k&&hi-lo>=.7?"拖紫色連桿，比較總耗油量不變的飛行計畫。哪一級消耗相同燃料能增加更多速度？留意二級還要留油。":"橙色是第一級燒掉的量，綠色是第二級留下的量。第一級未燒完的部分會隨空桶丟掉。"];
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
        u.drag("sepStylus","分離筆",X(start),Y(lift),x=>redraw(snap((248-x)/9.2,0,20)/5,b),start+" t");
        u.drag("stopStylus","關機筆",X(end),Y(v),x=>redraw(a,snap((432-x)/9.2,0,10)/5),end+" t");
        if(a===4&&!b){
          u.legacy("first","第一級點火",()=>[0,2,0,v1(6)],"tap");
          u.legacy("next","第二級點火",()=>[4,0,0,v1(8)],"tap");
          u.legacy("split","分離第一級",()=>[0,2,1,0],"btn");
          u.legacy("again","重回發射點",()=>[4,2,0,0],"btn");
        }
        return [false,start+" → 4 → "+end+" t · Δv = "+n(lift,3)+" + "+n(v-lift,3)+" = "+n(v,3)+" km/s","分離段"];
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
      if(!k)u.tap("first","第一級點火",123,119,()=>[0,b,k,v+gain(a)]);
      u.tap("next","第二級點火",279,119,()=>[a,0,k,v+gain(b)]);
      u.btn("split","分離第一級",k?null:()=>[0,b,1,v]);
      u.btn("again","重回發射點",()=>[4,2,0,0]);
      return [v>2.3,"m = "+m+" t · Δv = "+n(v,3)+" km/s","每級只能燃燒一次。比較保留空桶與分離空桶後的總質量。"];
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
  lab("water-rocket","水量與氣室",
    "調表壓和水量，按噴口試放。起始向上淨力至少 5 N，持續噴水至少 0.60 秒。試放後可沿時間條回看水位，水噴完時閥門即關。看起始箭頭 F₀ 判斷能否達標。",
    "同一表壓下，多裝水可延長噴水時間，卻增加起始重量。提高表壓可增強推力，也會加快排空。這是外部維持定壓、忽略損耗的試驗台，密閉瓶內的氣體會膨脹降壓。",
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
      u.drag("fill","注水線",176,y,(_,Y)=>change(snap((164-Y)/12,1,9),p),w/10+" L");
      if(u.phase!==1)u.drag("valve","調壓閥",290+55*sin(angle),92-55*cos(angle),(X,Y)=>{
        const a=Math.atan2(X-290,max(0,92-Y));
        return change(w,105+5*snap(a*12/pi,-5,5));
      },p+" kPa");
      if(u.phase)u.tap("release","噴口試放",176,184,f?null:()=>[w,p,1,prevW,prevP]);
      else C(176,184,5,steel,red);
      W(318,169,"Q = "+n(flow,3)+" L/s",blue,16);
      if(u.phase){
        const X=t=>222+150*t;
        R(222,184,225,11,bg,steel);
        if(f){
          R(223,185,150*time,9,mint);
          L(X(frame.at),179,X(frame.at),199,gold,3);
          u.drag("frame","噴水逐格回看",X(frame.at),189,x=>{
            const t=x>=round(X(time))?time:snap((x-222)/1.5,0,150)/100;
            return near(t,frame.at,1e-8)?state:[w,p,f,prevW,prevP,t];
          },n(frame.at,3)+" s");
        }
        if(previous)L(222,202,X(previous.time),202,violet,3);
        if(u.final)L(X(.6),179,X(.6),207,gold,2);
        W(331,222,"t = "+(f?n(time,3)+" s":"—"),ink,16);
      }else W(329,206,"v = "+n(speed)+" m/s",ink,17);
      const instant=f?" · "+n(frame.at,3)+" s → "+n(frame.net,2)+" N":"";
      const history=previous?" · 上次 "+n(previous.force)+" N / "+n(previous.time,3)+" s":"";
      const hint=!f?"先用水量除以流量 Q 預測秒數，再按噴口。空瓶上的綠線記錄起始水位，調整任一設定就能重新裝水。":
        force<5&&time<.6?"兩項都還不夠。試著把表壓調高，再從流量估算要裝多少水才撐得到 0.60 s。":
        force<5?"噴水夠久，起始淨力卻不足。減少初始重量或提高表壓時，留意能撐多久。":
        "起始淨力夠大，但水提早用完了。比照上一次的讀數，增加水量會同時改變哪些量？";
      return [!!f&&force>=5&&time>=.6,w/10+" L · "+p+" kPa · Q = "+n(flow,3)+" L/s · F₀ = "+n(force)+" N"+
        (u.phase?" · t = "+(f?n(time,3)+" s":"—")+history+instant:" · v = "+n(speed)+" m/s"),hint];
    });

  lab("crumple-zone","壓潰試驗台",
    "換成三段式液壓車鼻，色帶從左到右代表壓縮順序。可反裝閥芯、移動兩枚換壓環。讓 10 kJ 撞擊在壓縮 20 cm 時還剩 7.5 kJ，恰在 60 cm 停住。",
    "每段少掉的動能等於阻力乘以這段的壓縮距離。先壓到哪一段會改變中途車速，就算總吸能相同也一樣。",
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
        u.tap("flip","反裝閥芯",26,126,()=>[a,b,1-r]);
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
        if(b>10)u.drag("firstRing","第一換壓環",x(a),165,q=>[5*snap((q-57)/33,1,b/5-1),b,r]);
        if(a<50)u.drag("secondRing","第二換壓環",x(b),165,q=>[a,5*snap((q-57)/33,a/5+1,11),r]);
        return [mid&&near(tail,0),
          a+" / "+b+" cm · E₂₀ = "+n(E)+" kJ · "+(stop==null?"E₆₀ = "+tail+" kJ":"x = "+n(stop)+" cm"),
          !mid?"金線對應上圖的 20 cm。比較線前的各段阻力和距離，反裝後哪一段會先受壓？":
          stop==null?"壓到底還有剩餘動能。保留前段，讓較大的阻力多作用一段距離。":
          "三角形是停住的位置。要善用整段行程，哪一段的壓縮距離可以縮短？"];
      }
      const press=s.length===4;
      if(!press)u.archive?.(u.phase?"讓容量恰好 10 kJ，只有正中間那段超過 20 kN，且兩端都裝相同的緩衝材料。":"車重 200 kg、速率 10 m/s，每段可壓縮 20 cm。先裝三塊相同材料，讓總吸能容量比撞擊動能少 4 kJ。",null,u.phase?null:"每段可壓縮 0.2 m，注意 kN 乘 m 就是 kJ。");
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
        u.trace("form","吸能材壓模",173,153,pts=>{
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
      return [f[2]>0&&f[2]<min(f[0],f[1])&&near(E,10)&&max(...f)<=20,"E = "+n(E)+" / 10 kJ · max = "+max(...f)+" kN · ΔE = "+n(E-10)+" kJ",press?"橫過圓點所在的直線時，壓模高度決定那一格裝幾片。1 kN 作用 1 m 就吸收 1 kJ。":"每點一下切換材質。金線代表初始動能，紅色材料會超出負荷。"];
    });

  // No impulse while the free length is being taken up. Reuse the
  // crossing limit with a longer outward coast, but keep the same deadline.
  function slackTow(j,t,F,d,slack=0){
    const lag=slack/(j/40+j/60),result=tow(j,t+lag,F,d);
    const offset=j*(t+4)-result.J*(4-lag-result.duration/2);
    return {...result,lag,offset};
  }
  kit.studio.slackTow=slackTow;
  lab("skateboard-push","冰場雙人接力",
    "滑行 3 秒後開始計時。繩捲先自由放線，標結通過後才恆力互拉，相遇就鬆手。拖標結調放線長度，拖方角調拉力和時間。4 秒後兩人要同時回到原點，速率和去程相同。",
    "等大的反向衝量先讓兩人減速，再讓他們反向。即使總衝量相同，長時間的弱拉力也會讓兩人比較晚折返。",
    [40,2],[["tug",240,143],["spread",208,20],["knot",39,189]],(state,u)=>{
      const [j,t,F=0,d=0,slack]=state;
      if(u.final&&slack==null)u.archive?.("兩人滑行 3 秒後用輕繩以恆力互拉，相遇就鬆繩。拖方角調力與時間。若有等衝量的組合，能沿上方金點切換。讓兩人從拉繩起算 4 秒後一起回到原點，速率和去程相同。");
      if(u.final){
        const {J,offset,duration,choices,lag}=slackTow(j,t,F,d,slack);
        const keep=(f,s)=>[j,t,f,s,...(slack==null?[]:[slack])];
        if(slack!=null){
          L(39,98,39,202,dim,5);
          for(let i=0;i<=8;i++)L(32,202-13*i,46,202-13*i,i%2?steel:ink,1.7);
          W(39,222,slack+" m",gold,14);
          u.drag("knot","預留鬆繩",39,202-52*slack,(_,y)=>[j,t,F,d,snap((202-y)/13,0,8)/4]);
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
          u.drag("spread","保持衝量改時間",80+160*d,20,x=>{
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
        u.drag("tug","拉力與持續時間",80+160*d,203-F/2,(x,y)=>keep(snap((203-y)/2.5,0,32)*5,snap((x-80)/16,0,20)/10),F+" N · "+d+" s");
        if(duration<d){
          R(80+160*duration,203-F/2,160*(d-duration),F/2,"#47272a",red);
          L(80+160*duration,119,80+160*duration,207,red,2,true);
        }
        if(choices.length>1)for(const [force,dt] of choices)C(80+160*dt,203-force/2,3.7,gold,bg,1);
        return [near(J,2*j)&&near(offset,0),
          (slack==null?"":"t₀ = "+n(lag,2)+" s · ")+"F = "+F+" N · t = "+n(duration,3)+" s · J = "+n(J)+" N·s"+(duration<d?" · 提前相遇，鬆繩":""),
          slack!=null?"兩人分離的速率是去程速率的和。先用鬆繩長度求空等時間。要同速折返需要多少衝量？保持衝量改拉力時間時，回到原點的時刻也會變。":"兩列記號是 4 秒時的位置。先用長方形面積找回程速率，再比較同面積下拉繩時間對位置的影響。"];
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
      u.legacy("push","互推衝量",push);
      u.drag("separate","互推衝量",147+2*j,48,x=>abs(x-147-2*j)<10?state:[...push(x),0,0,1]);
      u.tap("time","滑行秒數",406,48,()=>[j,t%3+1,...(slack==null?[]:[0,0,1])]);
      return [near(a,4.5)&&near(b,3),"← "+n(a)+" m · → "+n(b)+" m","兩人滑行時間相同，先從已知的距離反推平均速率。"];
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
  lab("work-power","牽引機換檔",
    "馬達 240 W，每段 4 m。甲檔用 F₊，乙檔沿用 F₋ 的軸矩。調乙檔捲筒與換檔凸輪，換檔停 1 秒。下拉離合器設定打滑力矩並試車。比單檔快至少 0.75 秒，乙檔能傳動且打滑張力不超過 75 N。",
    "甲檔走完 8 m 再換檔。乙檔捲筒越大，拉力越小、車越快。拉力 60 N 時全程最快 8 秒。離合器要傳得動軸矩，也要在繩子過載前打滑。",
    [0,0,0],[["drum",355,153],["cam",139,121],["trip",412,162]],(state,u)=>{
      const [j,t,e,...f]=state;
      const former=!u.final&&f.length===2;
      if(former)u.archive?.("馬達上限 240 W，每段 4 m。左右選固定牽引力，上下排每段用時。用足以全程通行的最小牽引力，排出不超載的最快班表。","起步就用 180 N，前兩段各需 3 秒。最後一段換成 60 N 只需 1 秒，加上換檔的 1 秒，合計 8 秒。第一段多花的時間，省下了一次換檔。","上方標出各段阻力。調速器吸收多餘的力，低於阻力就停車。每段所需功率等於牽引力乘 4 m 再除以秒數。超載時會自動限速。");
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
        u.drag("cam","換檔凸輪銷",...cam(at),(x,y)=>{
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
        u.drag("drum","乙檔捲筒半徑",355,y(r),(_,q)=>{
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
        u.drag("trip","離合器打滑力矩",412,99,(_,q)=>{
          const setting=snap((q-99)/7,0,16);
          return setting?[r,at,7+setting,-1]:state;
        });
        u.legacyTrace("gearChart","畫換檔路線",72,113,gearChart);
        const first="Ⅰ "+record[6]+" N · Ⅱ₀ "+record[5]+" N · t₀ = "+n(baseline)+" s · ";
        const drive=!shifted?"Ⅰ "+record[6]+" N · "+n(v0,3):slip?"τₘ = "+n(capacity)+" N·m · 0":
          "Ⅱ "+n(force)+" N · "+(blocked?0:n(v,3));
        const result=drive+" m/s · F* = "+n(tripForce)+" N · ";
        const status=slip?" · 打滑":blocked?" · 停車":!safe?" · 保護過遲":!won?" · 超時":"";
        const hint=!run?"原捲筒半徑 6 cm。乙檔軸矩等於 F₋ 乘 0.06 m。換大捲筒後，拉力和車速會各往哪裡變？":
          slip?"紅線的打滑力矩低於乙檔軸矩。換檔時離合器打滑，保護煞車將車停在原地。":
          blocked?"白三角是換檔點，叉號是停車處。用軸矩除以半徑，對照剩餘路段的阻力。":
          !safe?"F* 是離合器打滑時的繩張力。把打滑力矩除以捲筒半徑，看看繩張力到 75 N 時能否獲得保護。":
          !shifted?"這次到終點才換檔。找一段阻力較小的路，提早切到車速較快的檔。":
          "綠線是甲檔，白三角後是乙檔。用 240 W 除以各檔牽引力求車速，別漏算換檔的一秒。";
        return [!!run&&won,run?result+"x = "+n(end)+" m · t = "+n(elapsed,3)+" s"+status:
          first+"τ = "+n(torque)+" N·m · r = "+r+" cm · "+at+" s",hint];
      }
      if(u.final){
        u.archive?.("從左向右畫線，為三段各 4 m 的路選檔，阻力依次是 120、180、60 N。馬達 240 W，起步後最多換一次檔，換檔停 1 s。請在 8 s 內到達。","起步就用 180 N，前兩段各需 3 秒。最後一段換成 60 N 只需 1 秒，加上換檔的 1 秒，合計 8 秒。第一段多花的時間，省下了一次換檔。");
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
        u.trace("gearChart","畫換檔路線",72,113,gearChart);
        const status=e===2?" · 未入檔":e?" · 停車":shifts>1?" · 換檔過多":t>8?" · 超時":"";
        const hint=e===2?"紅圈這一列沒入檔。從左側把線穿過每一段想選的圓圈。":
          e?"紅點代表該檔拉力小於區段阻力。":
          shifts>1?"每段都選剛好夠用的檔，要換兩次。哪兩段合用同一檔比較省時？":
          "每段行駛時間等於牽引力乘 4 m 再除以功率。除了行駛，還得留出換檔的時間。";
        return [j===3&&!e&&shifts<=1&&t<=8,
          "F = "+(f.length?f.join(" / ")+" N":"—")+" · "+shifts+" 次換檔 · t = "+t+" s"+status+(u.prior[0]?.[6]?" · t₀ = "+n(u.prior[0][6]/20)+" s":""),hint];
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
        u.drag("ratio","定功率變速桿",p,q,(x,y)=>{
          const i=snap(((x-76)*18+(199-y)*5)/349,0,18),F=60+10*i;
          if(F===fixed)return state;
          const passed=F<120?0:F<180?1:3;
          return [passed,passed*F/60,+(passed<3),F,F/60,
            passed===1?max(F,lo):lo,passed===3?min(F,hi||Infinity):hi];
        });
        u.legacy("schedule","牽引力與每段秒數",schedule);
      }else u.drag("schedule","牽引力與每段秒數",p,q,schedule);
      // Old fixed-output trials ran exactly at 240 W.
      u.legacy("fixed","固定牽引力",x=>{
        const F=60+10*snap((x-76)/18,0,18),passed=F<120?0:F<180?1:3;
        return [passed,passed*F/60,+(passed<3),F];
      });
      if(joint)return [false,fixed+" N · "+n(slot,3)+" s × "+j+" · "+4*j+" m · F₋ / F₊ = "+(lo||"—")+" / "+(hi||"—")+" N","每多 10 N 是一檔。兩條記號分別保留卡在第二段時的最大拉力和全程通過的最小拉力。若全程時間還能縮短，可再降低拉力試跑。"];
      return [false,fixed+" N · "+n(slot,3)+" s × 3 · P* = "+n(watts)+" W · t = "+n(t,3)+" s · "+4*j+" m"+(e===2?" · 限速":"")+(j<3&&e?" · 停車":""),"上方是阻力，下方是檔位牽引力。比較各檔走完四公尺所需的功。"];
    });

  lab("work-energy","設置緩停區",
    "同一路面分兩次試車，初動能各 30 J。從 0 m 右行，過中央要剩 18 J，停在 8 m。從 10 m 左行，過中央要剩 6 J，停在 2 m。從左下角刷地磚，每格 1 m、阻力 6 N。再刷可移除。",
    "兩次試車都從各自的起點累計阻力做的負功。到中央時耗去的動能決定左右各需鋪幾格，最後耗盡動能的那一格才決定停車位置。",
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
          return {central,at,reading:(d>0?"A → ":"B ← ")+"E₅ = "+measured+" · "+(at==null?"駛出測試段":"x = "+position)};
        };
        const right=trial(1,mint,18,8),left=trial(-1,gold,6,2);
        L(39,210,430,210,dim,1.6,true);
        L(17,230,39,210,gold,5);R(23,202,31,14,steel,gold,5);
        u.trace("paint","刷煞車材",39,210,pts=>{
          // Each cell is toggled once per stroke, independent of sampling
          // density. A learner can repair one gap or paint an entire layout.
          let mask=k;
          for(let i=0;i<10;i++)if(u.trail(pts,X(i)+19,143,16))mask^=1<<i;
          return [a,b,mask];
        });
        const pass=right.central===18&&left.central===6;
        const hint=!k?"從兩端各自數到 5 m 的光閘。一片地磚消耗 6 J。沿前緣虛線繞過空格，回到地磚上的圓點繼續刷。":
          right.central==null||left.central==null?"過閘讀數的破折號代表車未到中央就已停下。從那台車的出發端重新數地磚，每次試車只夠消耗五格。":
          !pass?"比較兩車過 5 m 光閘時的讀數。各自消耗了幾焦耳？右行車看左半段，左行車看右半段。":
          "兩個過閘讀數都對了。從各自的起點數，第五片煞車材的出口在哪裡？在同一半段內換位置可以保留過閘讀數。";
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
      if(inspect)u.legacy("pad","更換煞車材質",()=>[a,b,1-k],"tap");
      else u.archive?.("初動能 30 J。換成 9 N 的強煞車，讓出口在 5 m，且車通過 5 m 和 8 m 時都剩 12 J。",null,"點阻力切換鈕。金圈標示兩座光閘的目標動能，破折號表示車沒到達。兩處讀數相同，表示中間沒有耗能。");
      u.tap(inspect?"surface":"pad","更換煞車材質",110,17,()=>inspect?[a,b,1-k,probe]:[a,b,1-k]);marks(50,430,166,10,i=>i);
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
        u.drag("sample","單格動能量架",q+19,50,x=>[a,b,k,snap((x-69)/38,0,9)],probe+"–"+(probe+1)+" m");
        const delta=stop>=probe+1?E(probe)-E(probe+1):null;
        W(240,220,"ΔE = "+(delta==null?"—":n(delta)+" J")+" / 1 m",violet,16);
        return [false,(k?"B":"A")+" · "+a+"–"+b+" m · E₅ = "+gate(stop,5,E(5))+" · E₈ = "+gate(stop,8,E(8))+
          " · "+gate(stop,probe,E(probe))+" → "+gate(stop,probe+1,E(probe+1)),"點左上角切換材質，拖上方量架查看兩端動能。滑過同樣一公尺，哪種材料消耗的動能較多？兩個光閘間不能繼續減速。"];
      }
      return [false,F+" N · x = "+a+"–"+b+" m · E₅ = "+gate(stop,5,E(5))+" · E₈ = "+gate(stop,8,E(8)),"金圈是兩個動能要求。檢查車有沒有在 8 m 以前就停住。"];
    });

  lab("energy-track","發電輪裝在哪裡？",
    "改以 5.6 m/s 出發。發電輪只在來速 7～8 m/s 時接合，用來吊升 1 kg 砝碼。設定吊高並在下坡、上坡各試車。吊高相同，兩次過峰速率都要在 3～4 m/s，且只有一次谷底速率在 8.7～9 m/s。",
    "理想發電輪把小車的能量轉為砝碼位能。吊高相同，車過峰的速率也相同。谷底讀數卻能分辨能量在哪裡被取走。",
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
          u.drag("hoist","砝碼吊高",437,handle,(_,y)=>{
            const e=snap((212-y)/4,0,24)*5*g/100;
            return e===E?[h,k,i,E,f,left,right]:[h,k,i,e,0,-1,-1];
          });
        }else{
          L(139,57,403,57,bg,6);
          for(let j=0;j<=24;j++)L(139+11*j,57,139+11*j,j%4?61:66,dim,1.6);
          const X=139+22*E;
          R(X-6,44,12,21,gold,bg,2);
          u.drag("capture","回收能量",X,57,x=>[h,k,i,snap((x-139)/11,0,24)/2,0]);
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
        u.drag("wheel","移動發電輪",x,Y,p=>{
          const j=slots.reduce((a,b)=>abs(p-55-31*b)<abs(p-55-31*a)?b:a);
          return [h,k,slots.indexOf(j),E,0,...(linked?[left,right]:[])];
        });
        if(linked){
          const paired=left>=0&&right>=0;
          const speeds=[left,right].map(j=>j<0?null:recovery(h,k,j,E).low);
          const success=paired&&ok2&&speeds.filter(v=>v>=8.7&&v<=9).length===1;
          u.btn("test","試車",f?null:()=>[h,k,i,E,1,on&&s<.5?i:left,on&&s>.5?i:right]);
          return [!!f&&on&&success,"Δh = "+round(100*E/g)+" cm · E = "+n(E)+" J · "+
            "谷底"+" ↘ / ↗ "+speeds.map(v=>v==null?"—":n(v)).join(" / ")+" m/s"+
            (f?" · "+(on?"過峰"+" "+(top<k?"×":n(peak)+" m/s"):"未接合"):""),
            !f?"移吊高會改變回收量並重開比較表。只換裝輪位置，保留另一側的谷底讀數。":
            !on?"發電輪未接合。在較低的位置車速較快，換一個安裝座試試。":
            !ok2?peak>4?"車過峰時仍太快。砝碼要吊得更高還是更低？":
            "回收過多，車過峰時的動能不夠。":
            "保持吊高不變，把輪子移到谷底的另一側試車。"];
        }
        u.btn("run","試車",f?null:()=>[h,k,i,E,1]);
        return [!!f&&on&&ok1&&ok2,
          "舊題只試單側，調回收量讓谷底與峰頂速率都合格。"+" · E = "+E+" J"+(f?" · "+(on?"v = "+n(entry)+" m/s":"未接合")+" · v₁ = "+n(low)+" m/s · v₂ = "+(k>top?"×":n(peak)+" m/s"):""),
          !f?"圓孔是安裝座。放行後，能量旁的 v 顯示接合前的來速。":
          !on?"發電輪未接合。在較低的位置車速較快，換一個安裝座試試。":
          !ok1?"谷底的光閘量到的是回收前還是回收後的速率？試著只換安裝座。":
          "谷底已達標。回收量越多，過峰時能留下的動能越少。"];
      }
      if(h<k){
        const turnaround=1-Math.acos(sqrt(h/k))/pi;
        L(55,y,...track(turnaround),dim,1.5,true);
        path(48,t=>track(t*turnaround),gold,3);
        C(...track(turnaround),6,bg,red,2);
      }
      W(209,151,n(v)+" m/s");W(211,41,h+" / "+k+" m",blue);
      const move=(_,b)=>[snap((200-b)/16,2,10)/2,k];
      u.legacy("start","出發台",move);
      u.drag("platform","出發台",55,y,(x,b)=>[...move(x,b),2]);
      u.drag("hill","第二峰",365,z,(_,b)=>[h,snap((200-b)/16,2,10)/2,...(i===2?[2]:[])]);
      return [false,"v₁ = "+n(v)+" m/s · v₂ = "+(k>h?"無法抵達":n(w)+" m/s"),"先看出發點與谷底的高差，過頂還要留有動能。"];
    });

  lab("potential","彈簧投遞管",
    "保留壓縮量。把上次從放手處量到的升幅改從白線量。調圈數夾讓膠囊到新金線（±2 cm），再把光閘放在動能占這次彈簧初能 50%（±2 個百分點）處。",
    "膠囊從原長線下方出發，離開彈簧後，若仍有一半初始彈簧能量作為動能，表示已走完總上升距離的一半。光閘高度要從原長線重新量起。",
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
        u.drag("gate","光閘高度",182,t,(_,y)=>[d,j,N,0,modern?snap(152-y,0,100):5*snap((152-y)/5,0,20)],H+" cm");
        u.drag("clamp","有效圈數",363,q,(_,y)=>[d,j,modern?snap((y-38)/3.5,12,32)/2:snap((y-38)/7,6,16),0,H],"N = "+N);
        u.btn("fire","釋放膠囊",f?null:()=>[d,j,N,1,H]);
        const fraction=!f?"—":flash?n(ratio*100,1)+"%":"未穿越光閘";
        const hint=!f?(modern?"紫尺比對上次的上升距離。圈數夾能移半圈，圈數少、彈簧硬。光閘從白線向上量，每小格 5 cm，可微調 1 cm。":"有效圈數越少，彈簧越硬。光閘高度 H 從原長線向上量，每格 5 cm。"):
          !near(h,target,2)?"先調圈數。從放手處算起，總上升量要比原長線上方的目標多出壓縮量。":
          !flash?"膠囊到不了這麼高的光閘。把光閘移到原長線與最高點之間。":
          "剩餘動能對應光閘到最高點的高度差。把它和從放手處到最高點的總上升量比較。";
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
      u.drag("push","壓板",286,D,(_,y)=>[11+snap((y-66)/9,0,13),j,...(modern?[-1]:[])]);
      u.drag("magazine","換裝彈簧匣",slot(j),171,x=>[d,snap((x-322)/60,0,2),-1]);
      if(!modern)u.legacy("coil","切換彈簧",()=>[d,(j+1)%3],"tap");
      return [false,(old?"舊題壓縮 20 cm、升高 80 cm。"+" · ":"")+"d = "+d+" cm · k = "+k+" N/m · E = "+n(E)+" J · h = "+n(h,1)+" cm",
        "金點是最高處，金線跟著放手位置走。"];
    });

  lab("conservative","兩條貨運山徑",
    "裝上剛才量過的拖板。把 1 kg 貨物等速送上 3 m 平臺，讓搬運功為 41.4 ± 0.4 J。從左下畫到金圈。每格 1 m，紫色是上次路長和兩次功之差。",
    "同樣的高度差，重力做的功相同。拖板沿路受到固定阻力。用兩次搬運功之差除以路長，就能得到阻力大小。",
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
        u.trace("route","畫搬運山徑",...first,points=>{
          const path=points.slice(1).map(([x,y])=>[trim(x,24,310),trim(y,12,224)]);
          const [x,y]=path.at(-1),arrived=hypot(x-289,y-42)<18;
          if(arrived)path[path.length-1]=last;
          return [+arrived,j,k,...path.flat()];
        });
        return [!!m&&near(work,41.4,.400001),"s = "+n(length)+" m · Wg = "+n(-gravity)+" J · W = "+n(work)+" J",
          !m?"先用量過的功差和路長求出每公尺需多做多少功。畫線時起點固定，金圈是終點。":
          work>41.8?"繞得太遠，增加的搬運功都花在克服阻力。把轉彎處移向對角線試試。":
          work<41?"終點高度已足夠。加長哪段路，可以增加搬運功又不改變重力功？":
          "抵達金圈時，重力功和上一輪相同。把外力多做的功除以阻力，算出理想路長。"];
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
        u.tap(i?"detour":"direct",i?"繞行":"直行",i?54:153,i?71:107,()=>[m|1<<(2*j+i),j,i,...coords]);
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
      u.drag("lining","拖板材質",x(active),209,p=>{
        const next=snap((p-264)/60,0,3);
        if(next===active)return [m,j,k,...coords];
        // Removing a shoe preserves its measurements. Swapping materials
        // keeps the frictionless runs but retires the old gold column.
        return [next&&next!==kind?m&3:m,+!!next,k,next||kind];
      });
      if(!coords.length)u.legacy("shoe","拖曳板",()=>[m,1-j,k],"tap");
      const crossed=(m&3)&&(m&12)&&!((m&5)===5||(m&10)===10);
      return [m===15,(crossed?"需同一路線"+" · ":"")+"Wg = −"+n(e)+" J · W = "+(observed?n(j?work(k):e)+" J":"—"),
        crossed?"兩欄量到的路長不同。先補齊同一列，才能判斷拖板多耗了多少功。":
        "藍欄是沒裝拖板，金欄是選用的拖板。每換一種材質就重測金欄。"];
    });

  lab("work-angle","抵銷橫移的功",
    "拖箭頭合成一個固定力，每格 1 N。從左下走到右上，讓橫向和縱向各自的總功重現上次兩筆紀錄。點彎角翻折路線，沿途累積功的絕對值不超過第一筆功量的三分之一。",
    "固定力的分量乘同方向的總位移，就是這一方向的總功。翻折轉角時，兩段路的先後順序互換。終點的總功不變，但途中一度累積的功會改變。",
    [0,90],[["resultant",139,162],["bend3"],["bend2"],["bend4"]],([a,b,...steps],u)=>{
      const former=!u.final&&!steps.length&&(a!==0||b!==90);
      if(former)u.archive?.("箱子先向右再向上移動。分別旋轉兩支 10 N 的力箭頭，讓它們各自做零功。","固定力的總功只取決於起終點的位移。翻折轉角會交換兩段功的先後順序，所以中途的累積功可能超出限制，即使終點仍然是零。","把拉力從順著路徑轉到逆著路徑，分別看兩個讀數在哪裡變號。");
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
        u.drag("resultant","合成固定力",X,Y,(x,y)=>[snap((x-105)/8.5,-10,10),snap((111-y)/8.5,-10,10),...steps]);
        // A provisional replay still contains the old angle dial.
        u.legacy("linked","轉動固定方向的力",(p,q)=>{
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
            u.tap("bend"+(h+1),"翻折轉角"+" "+(h+1),u1,v,()=>[a,b,target,...next]);
          }
        });
        W(345,230,"max |ΣW| = "+peak+" J",peak>limit?red:match?mint:ink,15);
        const bands="W→ / W↑ = "+horizontal+" / "+vertical+" J · Σ = "+(horizontal+vertical)+" J";
        return [match&&peak<=limit,bands+" · max |ΣW| = "+peak+" J · ±"+limit+" J",
          !match?"星號是兩筆舊紀錄。總功為零還不夠。分別用水平總長和鉛直總長，回推每一方向所需的力。":
            "叉號表示到這一段末端時已超限。最下面一格高 1 m，上面兩格各高 0.5 m。翻折轉角時，哪一步可以先抵銷前一段的功？"];
      }
      if(u.final){
        u.archive?.("俯看水平軌道，每格 1 m。轉動 10 N 固定力，點彎角把它翻到同一方格的對角。從左下到右上，累積功要始終在 ±9 J 內，終點回到零。","固定力的總功只取決於起終點的位移。翻折轉角會交換兩段功的先後順序，所以中途的累積功可能超出限制，即使終點仍然是零。");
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
        u.drag("linked","轉動固定方向的力",X,Y,(p,q)=>{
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
            u.tap("bend"+(h+1),"翻折轉角"+" "+(h+1),...to,()=>[a,b,...next]);
          }
        });
        const zero=near(total,0);
        W(343,226,"ΣW = "+n(total)+" J",zero?mint:ink);
        W(104,225,"max |ΣW| = "+n(peak)+" J",peak>9?red:mint,15);
        return [zero&&peak<=9+1e-8,
          "W→ = "+n(fx)+" J · W↑ = "+n(fy)+" J · Σ = "+n(total)+" J · max |ΣW| = "+n(peak)+" J",
          !zero?"藍線連接起點和終點。總功為零時，施力方向和藍線有什麼關係？":
          "紅邊表示到這一格時累積功超限。翻一個彎角，觀察連續兩步的功如何改變。"];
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
        u.legacy(i?"north":"east",i?"第二股力":"第一股力",(r,s)=>{const t=round(Math.atan2(y-s,r-x)/rad(5))*5;return i?[a,t]:[t,b]});
        if(i){
          L(438,32,438,208,dim,3);
          for(let j=-10;j<=10;j++)L(438,120-8.8*j,j%5?443:451,120-8.8*j,dim,1.4);
          L(X,Y,438,120-8.8*q/2,c,1.6,true);
          u.drag("vertical","鉛直分力尺",438,120-8.8*q/2,(_,Y)=>near(snap((120-Y)/8.8,-10,10),q/2)?[a,b,...steps]:[a,Math.asin(snap((120-Y)/8.8,-10,10)/10)*180/pi,...(former?[]:[1])]);
        }else{
          L(26,53,234,53,dim,3);
          for(let j=-10;j<=10;j++)L(130+10.4*j,53,130+10.4*j,j%5?48:42,dim,1.4);
          L(X,Y,130+10.4*p/3,53,c,1.6,true);
          u.drag("horizontal","水平分力尺",130+10.4*p/3,53,X=>near(snap((X-130)/10.4,-10,10),p/3)?[a,b,...steps]:[Math.acos(snap((X-130)/10.4,-10,10)/10)*180/pi,b,...(former?[]:[1])]);
        }
      });
      // Same width per metre and height per newton. Opposite works
      // occupy opposite sides of the baseline, with no area at zero.
      L(43,23,235,23,dim,1.5);
      for(const [x,w,f,c]of [[52,90,p/3,mint],[161,60,q/2,gold]]){
        if(abs(f)>.01)R(x,min(23,23-1.6*f),w,abs(1.6*f),c,"none",0);
        W(x===52?46:414,225,n(f)+" N",c,15);
      }
      return [near(p,0)&&near(q,0),"W₁ = "+n(p)+" J · W₂ = "+n(q)+" J · Σ = "+n(p+q)+" J","第一支取向右分量，第二支取向上分量。虛線幫你把力投影到各自的路徑。"];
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
      u.legacy("small","輕貨起運",x=>[oldStart(x),1,.25]);
      u.legacy("large","重貨起運",x=>[1,oldStart(x),.25]);
      u.legacy("probe","功率表取樣",x=>[1,1,oldTime(x)]);
      u.legacy("sample","功率表取樣",x=>abs(x-145)<10?[1,1,.25]:[1,1,oldTime(x),1]);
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
    u.drag("relay","重梯上的起運片 D",331,gate,(x,y)=>{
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
    u.drag("shutter","輕梯的取樣臂 h",...pt,(x,y)=>{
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
    u.tap("dispatch","鬆開重貨起運夾",266,200,()=>[D,h,1,-1]);
    const read="D = "+D+" m · h = "+h+" m";
    if(!test)return [false,read];
    const left=4-heights[0],rise=heights[1],compare=left===rise?" = ":left>rise?" > ":" < ";
    const when=left===rise?"重疊中點":left>rise?"取樣太早":"取樣太晚";
    const evidence=!D?"兩梯同時起運":D===4?"兩梯未重疊":
      "重梯還差"+" "+left+" m"+compare+"輕梯已升"+" "+rise+" m · "+when;
    return [false,evidence+" · P("+n(time)+" s) = "+n(power)+" kW · Pmax = "+n(peak)+" kW · "+
      "全程做功"+" "+n(energy)+" kJ · "+"全部到頂"+" "+deadline+" s"];
  }

  lab("power-lab","卸貨月台排程",
    "沿用剛才的完工期限，兩梯改為同時升高 4 m。各自到頂就停，空出的功率不轉供。調總功率和重貨占比，讓兩梯都準時且總功率最低。每格 0.1 kW、1%。",
    "每台都要做完 mgh 的功。平分功率會讓輕貨先到，分得愈接近兩台所需的功之比，就愈能用足兩台的時間。",
    [4,4,0,-1],[["motor",387,189],["differential",158,189]],(state,u)=>{
      const [a,b,t,share,deadline]=state;
      if(!u.final&&share===-1)return freightSwitch(state,u);
      if(u.prior[0]?.[3]!==-1)u.archiveRecent?.();
      const former=!u.final&&!share&&t!==.25;
      if(former)u.archive?.("兩台貨梯各等速工作 2 秒。重貨先出發，輕貨恰在第 4 秒完工。讓任務重疊半秒，再把頂部取樣線拖到重疊區正中量功率。",null,"兩個任務都長 2 秒。從最後完成時間倒推，功率表要同時穿過兩段色條。");
      if(u.final&&!deadline)u.archive?.("兩台貨梯現在同時要求起運，重貨優先。設定最小的功率上限讓兩台在 4 秒內完工。每次調 0.1 kW，若加入另一台會超限，就讓它候車。","錯開任務不改總功，卻可降低同一瞬間需要的功率。平均功率也不等於尖峰值。");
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
        u.drag("differential","重貨功率分配桿",X,189,x=>[a,0,0,40+snap((x-38)/6,0,30),deadline]);
        u.drag("motor","總功率變阻器",Y,189,x=>[15+snap((x-262)/5,0,40),0,0,share,deadline]);
        return [best,a/10+" kW · "+(100-share)+" / "+share+" % · "+n(lanes[0].time,3)+" / "+n(lanes[1].time,3)+" s · t ≤ "+deadline+" s",done?"兩梯都準時了。把兩份功加起來除以期限，看看總功率還能不能再降。":"同一時刻可用的總功率固定。哪台已到頂、哪台還沒到？把空轉的那一份分給較慢的貨梯。"];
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
        u.drag("capacity","機械功率上限",57+10*(a-15),189,x=>[15+snap((x-57)/10,0,40),0,0]);
        u.btn("start","派車",b?null:()=>[a,1,0]);
        return [!!b&&light&&heavy&&limit-.1<big,
          limit+" kW"+(b?" · "+((heavy?1:0)+(light?1:0))+"/2 · "+(heavy&&light?(both?"2 s":"4 s"):"—"):""),
          b&&light&&heavy?"下方兩秒一欄，金色與綠色相疊就是同時供電。比較最高色條與白色虛線，還能再降一格上限嗎？":"單台需要的功率等於重量乘上升速率。上限低於重貨的需求時，就算排在第一位也無法啟動。"];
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
        u.drag(i?"large":"small",i?"重貨起運":"輕貨起運",x,y,x=>{
          const q=snap((x-125)/40,0,4)/2,extra=share?[1]:[];
          return i?[a,q,t,...extra]:[q,b,t,...extra];
        });
      });
      const reading=(t>=a&&t<a+2?p[0]:0)+(t>=b&&t<b+2?p[1]:0);
      const probe=125+80*t;
      L(probe,25,probe,185,mint,2,true);L(125,23,445,23,dim);
      W(60,23,t+" s",mint);
      u.legacy("probe","功率表取樣",x=>[a,b,snap((x-125)/20,0,16)/4]);
      u.drag("sample","功率表取樣",probe,23,x=>abs(x-probe)<10?state:[a,b,snap((x-125)/20,0,16)/4,...(former?[]:[1])]);
      W(286,227,"t = "+(max(a,b)+2)+" s",ink);
      return [peak<=3&&t===b+1,"Pmax = "+n(peak)+" kW · W = "+n(2*(p[0]+p[1]))+" kJ · P("+t+" s) = "+n(reading)+" kW","時間條重疊的區間，兩台貨梯會同時消耗功率。"];
    });

  lab("friction-thermal","熱變色跑道",
    "搬移粗糙貼片，三段都要生熱，每段不超過 9.8 J，最熱段避開中央。把探頭移到最熱段，讓本段從左端起累積的熱量重現上次的警報值，容許差 0.1 J。",
    "四條滑腳各承擔四分之一的正向力。單段的動摩擦力越小，為了產生同樣熱量，木塊就要滑得越遠。",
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
        if(u.final&&s[i])u.drag("strip"+i,["A","B","C"][i]+" · 移一片",x,165,q=>{
          const j=snap((q-100)/140,0,2),next=s.slice();
          if(i!==j&&next[j]<3){next[j]++;next[i]--}
          return [...next,t];
        });
        if(live){
          const y=180-13*s[i];
          L(x+14,141,x+14,180,dim,4);R(x+4,y-5,20,10,ink,dim,2);
          u.drag("rack"+i,["A","B","C"][i]+" 貼片匣",x+14,y,(_,q)=>{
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
        u.drag("scan","滑動木塊量熱",blockX,69,x=>[...s,snap((x-30)/1.4,0,300),1]);
        u.detents("scan",(x,y)=>{
          const mark=30+14*snap((x-30)/14,0,30);
          return [abs(x-mark)<=2?mark:x,y];
        });
        if(!scan)u.legacy("locate","定位熱點",r=>[...s,snap((r-100)/140,0,2)]);
        return [false,map+"Q = "+n(sum)+" J · "+["A","B","C"][zone]+" "+n(d)+" m · Qₓ = "+n(q[zone]*d,3)+" J",
          "木塊速度不變，克服摩擦力的外力仍持續作功。"];
      }
      if(u.final){
        const zone=min(2,Math.floor(t/100)),dx=t/100-zone,x=30+1.4*t,local=q[zone]*dx;
        L(30,127,450,127,dim);L(30+140*zone,127,x,127,red,3);
        A(x,127,x,104,ink,2);
        u.drag("locate","區段生熱探頭",x,127,r=>[...s,snap((r-30)/1.4,0,300)]);
        const card=u.prior[0],alarm=card[4]?card[1]*.5*g*(card[3]/100-1):7.35;
        return [near(sum,19.6)&&min(...q)>0&&max(...q)<=9.8&&zone!==1&&q[zone]===max(...q)&&near(local,alarm,.1),
          map+"警報"+" "+n(alarm,3)+" J · "+["A","B","C"][zone]+" "+n(dx)+" m · Qₓ = "+n(local,3)+" J",
          min(...q)===0||max(...q)>9.8?"有的段落仍然過熱或完全沒生熱。一次搬一片，總熱量不變。":
          zone===1||q[zone]<max(...q)?"探頭要放在熱量最高的外側段。":
          "探頭讀值從每一段的左端重新算。比較走到半公尺時的生熱，推測應該再向哪裡移。"];
      }
      const x=100+140*t;
      L(100,127,380,127,dim,1);
      A(x,127,x,104,ink,2);
      u.drag("locate","定位熱點",x,127,r=>[...s,snap((r-100)/140,0,2)]);
      return [near(sum,19.6)&&min(...q)>0&&max(...q)<=9.8&&t!==1&&q[t]===max(...q),"Q = "+n(sum)+" J · Qmax = "+n(max(...q))+" J · "+["A","B","C"][t]+" = "+n(q[t])+" J","木塊速度不變，克服摩擦力的外力仍持續作功。"];
    });

  lab("energy-forms","救援燈的分流器",
    "用 80% 馬達把 20 N 的救援包升高至少 2 m。選燈泡與定時，讓 2 W 的光維持最久。電池只有 100 J，廢熱上限 40 J。",
    "升高 2 m 有 40 J 機械功，馬達需電 50 J。剩下 50 J 給 40% 的燈泡，能發出 20 J 光能，恰好照明 10 秒。兩者合計廢熱 40 J。",
    [20,0],[["hook",112,139],["lamp",339,84]],([m,j,bulb],u)=>{
      const former=!u.final&&j===1&&bulb==null;
      if(former)u.archive?.("用效率較高的燈泡，讓機械能是光能的 6 倍。比較兩邊實際分到的能量。",null,"輸出量的比例和輸入量的比例不同，要分別乘上兩種效率。");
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
        u.drag("hook","吊鉤停點",112,y,(_,Y)=>[snap((203-Y)/3.2,0,40)/10,j,bulb],m+" m");
        C(235,43,20,lit?gold:steel,ready?dim:red);
        R(226,60,18,11,steel,dim,2);
        S(224,43,246,43,3,5,bg);
        if(lit)for(let i=-3;i<=3;i++){
          const a=.5*i;
          L(235+24*sin(a),43-24*cos(a),235+33*sin(a),43-33*cos(a),gold,1.7);
        }
        u.tap("bulb","更換燈泡",203,59,()=>[m,j,1-bulb]);
        W(359,42,(bulb?40:20)+"% · 2 W · "+j+" s",gold);
        L(235,84,443,84,dim,4);L(235,84,x,84,gold,5);
        for(let i=0;i<=10;i++)L(235+20.8*i,79,235+20.8*i,89,ink);
        u.drag("lamp","照明計時器",x,84,X=>[m,snap((X-235)/5.2,0,40)/2,bulb]);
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
        const status=!powered&&!cool?"缺電、過熱":!powered?"電量不足":!cool?"過熱保護":complete?"✓":
          m<2?"高度不足":"未達最久";
        const hint=!ready&&!bulb?"紅色表示超額。試換燈泡，看哪一種能在相同光功率下減少耗電和廢熱。":
          !ready?"已選高效率燈泡。縮短照明時間，讓紅色區段消失，再比較耗電與廢熱。":
          m<2?"先把救援包升到虛線以上。升得更高會用去多少額外的電能？":
          !bulb?"保留高度和時間，換另一種燈泡。比較剩下的電量和可承受的廢熱。":
          m===2?"現在高度剛好。多亮一秒，耗電與廢熱各增加多少？哪一道上限會先到？":
          "白線是各自的上限。減少額外的升高量，把電能留給燈泡，再嘗試延長時間。";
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
      u.drag("split","分流閥",154,y,(_,r)=>[snap((r-46)/7.4,0,20)*5,j,...(saved?[bulb]:[])]);
      u.legacy("bulb","更換燈泡",()=>[m,1-j],"tap");
      u.tap("exchange","交換燈泡與記錄光能",277,194,()=>j?[m,0]:[m,1,m]);
      return [p>=40&&q>=20&&h<=40,"M = "+n(p)+" J · L = "+(saved?n(light0)+" → ":"")+n(q)+" J · Q = "+(saved?n(heat0)+" → ":"")+n(h)+" J","功率分流不能彌補所有轉換損耗。先檢查燈泡效率。"];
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
  lab("simple-machine-efficiency","井口捲揚",
    "同一只空桶重 20 N、最多裝 100 N 的水。把 140 N 的水分兩趟提上 3 m。每圈 100 J，總共六圈。可潤滑，分好水量，再分整圈數。到井口即停，多給的功不能留給下趟。",
    "有效功要抬高水和空桶。兩次空桶都要做功，若提早到頂，這趟剩下的輸入也不能留到下一趟。",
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
        u.tap("lube","潤滑",338,79,()=>[1-j,k,0,water]);
        u.drag("divide","兩趟分水環",grip,222,x=>[j,k,0,40+5*snap((x-50)/12.5,0,12)],water+" / "+(140-water)+" N");
        u.drag("allocate","第一趟圈數",230+36*k,166,x=>[j,snap((x-230)/36,0,6),0,water],k+" / "+(6-k));
        u.trace("spin","分配手搖圈數",385,79,points=>[j,trim(k+crankLaps(points),0,6),0,water]);
        u.legacy("turns","設定整圈數",x=>[j,snap((x-220)/40,0,5)]);
        u.legacy("oil","潤滑",()=>[1-j,0],"tap");
        u.legacyTrace("charge","手搖設定圈數",385,79,pts=>[j,trim(k+crankLaps(pts),0,5)]);
        return [height.every(h=>h===3),"A / B = "+count.join(" / ")+" · h = "+height.map(v=>n(v,3)).join(" / ")+" m · W = "+n(delivered)+" / 600 J","先加上每趟都得提的空桶重。下方滑環分水，轉柄或刻度盤分圈。兩趟同時到頂才有用，別讓多餘的功耗在已停的桶上。"];
      }
      if(u.final)u.archive?.("搖柄供電給捲揚機，每圈輸入 100 J。井深 3 m，桶重 120 N。決定是否潤滑，用下方刻度或轉動搖柄設定整圈數，讓桶剛好到井口。最多輸入 500 J。","輸入功乘效率才是抬高水桶的有效功。降低摩擦後，同一圈輸入能量能增加較多重力位能。");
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
        u.trace("wind","順時針搖動把手",405,111,points=>{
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
        return [false,"W = "+n(100*k)+" J · h = "+n(h)+" m","沿大圓周順時針轉回起點。"];
      }
      disc(338,79,47);W(338,147,"η = "+n(100*e)+"%");
      const ref=202-34*100*k*.6/120;
      if(j&&k)L(77,ref,191,ref,dim,2,true);
      const used=100*k*e;
      R(75,231,125,5,steel);
      if(k){R(75,231,used/4,5,mint);R(75+used/4,231,(100*k-used)/4,5,gold)}
      L(338,79,385,79,gold,3);
      u.trace("charge","手搖設定圈數",385,79,pts=>{
        return [j,trim(k+crankLaps(pts),0,5)];
      });
      marks(220,420,183,5,i=>i);
      u.drag("turns","設定整圈數",220+40*k,183,x=>[j,snap((x-220)/40,0,5)]);
      u.tap("oil","潤滑",338,79,()=>[1-j,0]);
      return [near(h,3),"W = "+100*k+" J · mgh = "+n(used)+" J · h = "+n(h)+" m",j?"虛線是同樣圈數、沒潤滑時的桶口。下方綠條是有效功，金條是損耗。哪一項縮短了？":"金線是井口。試算一圈的有效功，再決定要不要先潤滑。"];
    });

  lab("hydroelectric-power","水庫早晚兩班",
    "晚班下游水位上升，淨水頭降到 8 m，早班仍是 10 m。效率 80%，共 200 秒。調整兩班時長和閘門，讓早班至少供電 78 kW、晚班至少 130 kW，並從 300 m³ 中留下至少 25 m³。",
    "同一流量在低水頭下發出的功率較小。要維持晚班功率就得開大閘門。縮短高流量的班次，可以在不降低該班功率的情況下節省用水。",
    [2,.5,100],[["am",268,100],["pm",403,185],["shift",372,33]],([a,b,t,timed],u)=>{
      const former=!u.final&&timed;
      if(former)u.archive?.("兩班共 200 秒，各用 150 m³ 水，淨水頭都固定在 10 m，效率 80%。拖動班表和兩個閘門，讓早班功率是晚班的三倍。",null,"流量是每秒用水量。同樣水頭下，三倍功率需要幾倍流量？若兩班取水量相等，各要運轉幾秒？");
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
        u.drag("allot","分水盤",85,Y,(_,y)=>[a,b,10*snap((204-y)/5,5,25)]);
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
          u.drag(i?"dusk":"dawn",i?"晚班閘門":"早班閘門",190+100*(q-.5),y,x=>{
            const rate=.5+snap((x-190)/25,0,10)/4;
            return i?[a,rate,t]:[rate,b,t];
          });
          u.legacy(i?"pm":"am",i?"晚班閘門":"早班閘門",x=>{
            const rate=snap((x-178)/22.5,0,12)/4;
            return i?[a,rate,t,1]:[rate,b,t,1];
          });
        }
        u.legacy("shift","早晚分班時間",x=>[a,b,10*snap((x-132)/16,5,15),1]);
        return [false,n(78.4*t/1000,3)+" / "+n(78.4*(300-t)/1000,3)+" MJ · "+n(78.4*a)+" / "+n(78.4*b)+" kW · Σt = "+n(total)+" s","看水量表上的分界。相同落差下，發電量跟水量成正比，功率則跟流量成正比。每班的秒數怎麼從兩個水量讀數算出來？"];
      }
      // Q in m³/s, net head H in metres. P = ηρgQH / 1000 in kW.
      // Each shift has its own constant head. This is a dispatch plan:
      // overcommitment is displayed as a shortage, never negative storage.
      const h=u.final?8:10,A=.8*g*10*a,B=.8*g*h*b,V=t*a,U=(200-t)*b;
      const left=300-V-U,limit=u.final?25:0;
      const ledger=(left<0?"缺水 ":"餘水 ")+abs(left)+" m³";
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
        u.drag(i?"pm":"am",i?"晚班閘門":"早班閘門",178+90*q,y,x=>{
          const rate=snap((x-178)/22.5,0,12)/4;
          return i?[a,rate,t,...(timed?[1]:[])]:[rate,b,t,...(timed?[1]:[])];
        });
      });
      u.drag("shift","早晚分班時間",cut,33,x=>[a,b,10*snap((x-132)/16,5,15),...(timed?[1]:[])]);
      const before=u.final&&u.prior[0]?.length===3;
      const reading=(before?"P₀ = "+n(78.4*u.prior[0][1])+" kW · ":"")+"AM / PM · "+t+" / "+(200-t)+" s · "+a+" / "+b+" m³/s · "+
        n(A)+" / "+n(B)+" kW · "+V+" / "+U+" m³ · "+ledger;
      const hint=A<78||B<130?"先比較兩班的功率。每秒通過相同水量，晚班的落差較小。用功率 P = 7.84 × 淨水頭 × 流量，估算各班至少要開多大。":
        left<25?"兩班的功率都夠。閘門不動時，延長班次的額外用水量等於流量乘上增加的秒數。把 10 秒從哪一班移給另一班，能多存一些水？":
        "保持兩道閘門的開度，改變上方的分班時間，比較功率和剩餘水量。";
      if(before){
        // Retain the original flow setting alongside its measured power.
        const x=178+90*u.prior[0][1];
        C(x,185,10,"none",ink,1.8);
      }
      return [A>=78&&B>=130&&left>=25,reading,hint];
    });

  lab("wind-turbine","岬角風機迎風試驗",
    "每股風各吹一小時，各需供應 2.8 kW。另有 0.6 kWh 的淡化用電可分給這兩小時。機鼻只能選一個朝向，試吹兩股風，移動分配桿，讓兩段供電都足夠。半徑 3 m，轉換率 40%。",
    "一小時內，功率每差 0.1 kW，發電量就差 0.1 kWh。功率隨正面風速的三次方改變。先顧較弱的風，再把多數淡化工作移給餘裕較大的時段。",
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
        if(!fresh)u.archive?.("葉片半徑固定在 3 m，風速 8 m/s，轉換率 40%。在 10° 與 50° 兩股風下各測一次。用同一機鼻方向，讓兩次輸出都至少 2.8 kW。","功率與正面風速的三次方成正比。兩股風方向不同，讓機鼻對準它們中間，可以提高較差的那次輸出。","虛線垂足標出風速分量，背風時紅點代表沒有正面來風。功率色條要越過 2.8 kW 金線。調過機鼻後重測兩股風。");
        const winds=fresh?[7.8,9]:[8,8],z=[10,50];
        const speed=(i,t)=>winds[i]*max(0,cos(rad(t-z[i]))),power=(i,t=a)=>.24*pi*r*r*speed(i,t)**3/1000;
        C(150,120,84,steel,dim);
        if(remember)L(150,120,150-80*cos(rad(prior)),120-80*sin(rad(prior)),dim,2,true);
        L(150,120,x,y,gold,4);L(150-70*d,120+70*c,150+70*d,120-70*c,mint,6);
        compass();W(fresh?218:150,fresh?22:225,a+"°",gold);
        const angle=(x,y)=>5*snap(Math.atan2(120-y,150-x)/rad(5),-16,16);
        const oldTurn=(x,y)=>[angle(x,y),r,0];
        if(fresh){
          u.drag("yaw","風機機鼻",x,y,(x,y)=>{
            const b=angle(x,y);
            return b===a?[a,r,log,prior,split]:[b,r,0,log===3?a:prior,split];
          },a+"°");
          u.legacy("nose","風機機鼻",oldTurn);
        }else u.drag("nose","風機機鼻",x,y,oldTurn);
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
          const label="測試風向 "+w+"°",sample=()=>[a,r,log|1<<i];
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
          u.drag("dispatch","淡化用電分配桿",42+36*split,220,x=>[a,r,log,prior,snap((x-42)/36,0,6)],split/10+" / "+(6-split)/10+" kWh");
          W(388,222,split/10+" + "+(6-split)/10+" kWh",gold,15);
          const ok=power(0)>=demand(0)&&power(1)>=demand(1);
          return [log===3&&ok,
            a+"° · "+[0,1].map(i=>(log&(1<<i)?n(power(i)):"—")+" / "+demand(i)).join(" · ")+" kWh",
            log!==3?"金線代表需求，白線是上次的發電量。試吹兩股風，看哪一段的餘裕較大。":min(power(0),power(1))<2.8?"先看兩小時各自的基本負載。只有轉機鼻能改變發電量，分配桿只能搬移淡化工作。":"拖動分配桿，把淡化工作從供電不足的一段移到另一段。每格是 0.1 kWh。"];
        }
        W(406,221,"2.8 kW",gold,15);
        return [log===3&&min(power(0),power(1))>=2.8,
          a+"° · "+(log&1?n(power(0)):"—")+" / "+(log&2?n(power(1)):"—")+" kW",
          "金線是門檻，白線記錄上次雙測。試過角平分線後，觀察哪股風較吃虧。轉動機鼻，再開兩台風扇確認。"];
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
      u.drag("nose","風機機鼻",x,y,(x,y)=>{
        const q=Math.atan2(120-y,150-x)/rad(1);
        return [abs(q-a)<.6?a:10*snap(q/10,-8,8),r];
      },a+"°");
      u.drag("blade","葉片長度",360,120-20*r,(_,y)=>[a,snap((120-y)/10,2,8)/2],r+" m");
      return [r<=3&&p>=3.4,"v⊥ = "+n(v)+" m/s · P = "+n(p)+" kW","左圖看風向，右圖調葉長。機鼻朝上風處才有最大的正面風速。"];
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
  lab("loop-track","最矮的迴圈出發台",
    "保留剛才的半徑。找全程貼軌所需的最低出發台，從底部沿右半圈掃到頂部。支持力不可超過車重 6 倍。右方色條依掃描次序排列。",
    "頂端重力剛好提供向心力時，支持力降到零。谷底速率最大，還得額外抵消向下的重力。",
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
      u.drag("height","出發台高度",53,y,(_,p)=>{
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
        u.trace("scan","沿半圈量支持力",319,209,pts=>{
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
          b>6?"底部支持力超出上限。貼軌之外，還要照顧谷底的負荷。":fail?(back?"起點太低，車先停下再倒滑。":"車在金環處失去支持，後面的測點無法貼軌到達。"):"沿半圈掃過六個標記。金線是負荷上限。頂部剛好零支持力可貼軌，叉號代表到不了該點或中途已離軌。"];
      }
      u.drag("radius","圓環半徑",319+R0,209-R0,p=>{
        const v=snap((p-319)/6,5,14)/10;
        return [h,v,v===r?k:0];
      },r+" m");
      u.tap("top","頂部測力計",319,209-2*R0,()=>[h,r,2]);
      u.tap("side","右側測力計",444,121,()=>[h,r,1]);
      if(k===1)L(319+R0,209-R0,444,121,gold,1,true);
      if(k&&broken){
        const x=319+R0*sin(limit),Y=209-R0+R0*cos(limit);
        C(x,Y,10,"none",gold,2.5);
      }
      const side=force(pi/2);
      return [k===2&&r>=1&&h<=2.5&&a>=0&&b<=6,"N↓ / mg = "+n(b)+" · N↑ / mg = "+(a<0?"×":n(a))+(k===1?" · N→ / mg = "+(side<0?"×":n(side)):""),"先算頂部還有多少動能。叉號代表無法到達頂部或提早脫軌。"];
    });

  lab("circular","替頻閃照補箭頭",
    "從標記 1 沿剛才的轉向出發，調兩次曝光的間隔，讓光點到達 2。從方格中心畫出這段時間的速度變化量 Δv，每格 1 m/s。",
    "速度變化量等於末速度減初速度。兩張照片相同，即使中間多走一圈，速度變化量也相同。等待愈久，這段時間的平均加速度大小愈小。",
    [0,-2,2,0,0],[["exposure",50,212],["delta",268,188]],(state,u)=>{
      const [a,b,c,d,k,step]=state;
      const former=!u.final&&!step&&(a!==0||b!==-2||c!==2||d!==0);
      if(former)u.archive?.("半徑 1 m，角速度大小 3 rad/s。切換轉盤為逆時針，再補出最高點和最右點的速度箭頭。",null,"左側按鈕能反轉。最高點切線水平，最右點切線鉛直，每圈刻度代表 1 m/s。");
      if(u.final&&!step)u.archive?.("把剛才的速度箭頭平移到同一個起點。小球逆時針從圓右端到頂端，拖出這四分之一圈內的速度變化量 Δv。每格 1 m/s。","速率不變，速度卻有方向。把兩個速度放在同一起點，從初速度尖端連到末速度尖端，得到指向左下的速度變化量。");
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
        u.drag("exposure","頻閃曝光間隔",18+8*step,212,X=>[a,b,0,0,k,snap((X-18)/8,1,24)]);
        for(let i=-4;i<=4;i++){
          L(x+24*i,20,x+24*i,212,i?steel:dim,1.6);
          L(244,y+24*i,436,y+24*i,i?steel:dim,1.6);
        }
        const X=x+24*a,Y=y+24*b;
        L(x,y,X,y,mint,2,true);L(X,y,X,Y,gold,2,true);
        A(x,y,X,Y,blue,4);C(x,y,5,ink);
        u.drag("delta","畫速度變化量",X,Y,(X,Y)=>[snap((X-x)/24,-4,4),snap((Y-y)/24,-4,4),0,0,k,step]);
        return [hit&&a===dx&&b===dy,
          "Δv = ("+a+", "+-b+") m/s · Δt = "+n(t,3)+" s · |Δv|/Δt = "+n(hypot(a,b)/t)+" m/s²",
          hit?"留意照片 1 和 2 的先後。把兩支速度平移到同一起點，再從第一支的尖端指向第二支的尖端。多走一整圈會改變結果嗎？":"角速度大小 3 rad/s，每一格時間是 π/24 秒。光點多繞一圈，仍能在同一位置拍到它。"];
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
        u.drag("difference","補上速度變化量",X+26*a,Y+26*b,(p,q)=>[snap((p-X)/26,-4,4),snap((q-Y)/26,-1,7),0,0,1]);
        return [a===vx-ux&&b===vy-uy,"Δv = ("+a+", "+-b+") m/s · |Δv| = "+n(hypot(a,b))+" m/s",
          "先找右端的初速度。加上藍色箭頭後，應該要得到最高點的速度。"];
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
      R(57,61,42,39,steel,dim);W(78,117,k?"↺":"↻",gold,18);u.tap("reverse","反轉轉盤",78,81,()=>[a,b,c,d,1-k,...(step?[1]:[])]);W(78,145,"3 rad/s",gold);
      [[210,63,a,b],[282,135,c,d]].forEach(([x,y,h,dy],i)=>{
        L(210,135,x,y,dim,1,true);C(x,y,5,ink);
        for(let j=1;j<5;j++)C(x,y,j*12,"none",dim,1);
        A(x,y,x+12*h,y+12*dy,i?gold:mint);
        W(x+65,y,i?"R":"T",i?gold:mint);
        const tilt=(p,q,size)=>{
          const f=max(size,hypot(p-x,q-y)/4),l=round((p-x)/f),m=round((q-y)/f);
          return i?[a,b,l,m,k]:[l,m,c,d,k];
        };
        const label=i?"右側速度":"頂部速度";
        u.legacy(i?"atRight":"atTop",label,(p,q)=>tilt(p,q,8));
        u.drag(i?"right":"top",label,x+12*h,y+12*dy,(p,q)=>hypot(p-x-12*h,q-y-12*dy)<1?state:[...tilt(p,q,12),...(former?[]:[1])]);
      });
      return [!k&&a===3&&b===0&&c===0&&d===3,(k?"↺ ":"↻ ")+"T = ("+a+", "+-b+") · R = ("+c+", "+-d+") m/s","想像圓盤忽然放開小球，它當下朝哪個方向飛？"];
    });

  lab("centripetal","把墊圈懸在刻線",
    "保留半徑與掛重，拖俯視圖的初速箭頭，使掛架幾乎不升降。徑向速率小於 0.06 m/s，向心力需求與掛重相差小於 0.08 N。可拖時尺逐格看前 0.10 s 的位移。",
    "掛架不升降時，重力與張力相等。這股張力同時提供桌上小球所需的向心力。",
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
        u.drag("strobe","掛架頻閃時尺",29,45+30*frame,(_,y)=>[r,j,a,b,snap((y-45)/30,0,5)],frame*20+" ms");
        u.drag("tangent","俯視起速箭頭",226+scale*a,120-scale*b,(x,y)=>[r,j,
          snap((x-226)*20/scale,-60,60)/20,snap((120-y)*20/scale,-limit,limit)/20,frame],"("+a+", "+b+") m/s");
        return [abs(a)<.06&&near(force,weight,.08),
          "vᵣ = "+a+" · vₜ = "+b+" m/s · Fᶜ = "+n(force)+" / "+n(weight)+" N · Δh = "+n(lift*1000,1)+" mm",
          abs(a)>=.06?"徑向速度一開始就會帶動掛架。即使此刻合力是零，也未必留得住掛架。":
          "掛架的初速看藍箭頭，加速度看金箭頭。調切向速率，並用時尺比對掛架與起始虛線的距離。"];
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
      u.drag("ball","桌上小球",x,53,p=>[snap((p-210)/16,2,8)/10,j],r+" m");
      u.tap("rack","加墊圈",210,y+15,()=>[r,j%8+1]);
      return [near(y,133)&&near(f,z),"Fᶜ = "+n(f)+" N · mg = "+n(z)+" N","金色線要對準掛架頂緣。墊圈加到八片後會回到一片。"];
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
  lab("angular-momentum","鬆繩送球",
    "沿用試放半徑，從最右點開始等速收繩。拖 r–t 圖的終點，設定鬆扣時的半徑與秒數。在收繩途中放球，讓球一秒後落在距金圈中心不足 0.25 m 處。",
    "拉力通過圓心，沒有外力矩，r 乘切向速率維持 4 m²/s。收繩中鬆扣，向心的速度分量也會保留下來。球沿兩個分量的合速度直走。",
    [2,0,0],[["rewind",224,209],["cut"]],(state,u)=>{
      const [r,k,f,at,R0]=state;
      const former=!u.final&&f&&!R0;
      if(former)u.archive?.("球原本在半徑 2 m 處以 2 m/s 逆時針轉動，拉繩時無外力矩。先把半徑設成 1.5 m，在切線速度向左的時刻放球。量一秒後相對目標的水平與鉛直偏差。",null,"沿圓周拖小球，找朝左的切線，再按試放。Δx 正值代表落點在目標右方。");
      if(u.final&&!R0)u.archive?.("球原本在半徑 2 m 處以 2 m/s 逆時針轉動，收繩時外力矩為零。選好半徑，從最右點計時，用右側計時器決定幾秒後鬆繩。讓球離繩 1 秒後抵達金圈，與中心相差小於 0.25 m。","無外力矩時半徑與切向速率的乘積不變。放開後球沿當時切線直走，離中心越近，飛出越快。");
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
        u.drag("rewind","收繩終點與時間",X,Y,(p,q)=>{
          const t=snap((p-74)/3,20,110)/100,R=(17+snap((222-q)*count/58,0,count))/20;
          return R===r&&t===at?state:[R,0,0,t,R0];
        });
        u.btn("cut","收繩途中鬆扣",f?null:()=>[r,0,1,at,R0]);
        return [!!f&&r<R0&&hypot(errorX,errorY)<.25,
          "t = "+at+" s · r = "+r+" m · vr = "+n(radial)+" m/s · vθ = "+n(tangent)+" m/s"+
          (f?" · Δx = "+n(errorX)+" m · Δy = "+n(errorY)+" m":""),"橫軸是時間，縱軸是半徑。線越陡，向心的速度分量就越大。白箭頭合成了它和切向速度。先看飛行距離，再調整放球方向。"];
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
        u.drag("delay","右端起算鬆繩時間",442,tick(seconds),(_,q)=>program(r,snap((q-26)*100*span/162,0,120)/100));
        u.drag("spool","收繩器",62+60*r,190,p=>program(snap((p-62)/15,4,8)/4,min(1.2,seconds)));
        // The old latch fixed an angle, not a delay. Replay that mode
        // with the same angle when its drum radius changes.
        u.legacy("rope","收繩器",p=>[snap((p-62)/15,4,8)/4,k,0]);
      }else{
        u.drag("rope","收繩器",62+60*r,190,p=>{
          const next=snap((p-62)/15,4,8)/4;
          return R0&&next===r?state:[next,k,0];
        });
        u.drag("azimuth","放球位置",x,y,(X,Y)=>{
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
      u.legacy("phase","放球位置",()=>[r,(k+1)%8,0],"tap");
      if(u.final)u.btn("launch","試放一秒",f?null:()=>[r,k,1,...(at==null?[]:[at])]);
      else{
        u.legacy("launch","試放一秒",()=>[r,k,1],"btn");
        u.btn("cast","試放一秒",f?null:()=>[r,k,1,0,1]);
      }
      return [f===1&&hypot(X-115,Y-80)<10,"r = "+r+" m · v = "+n(v)+" m/s · "+n(k*45,1)+"°"+(u.final?" · t = "+n(seconds,3)+" s":"")+(f?" · Δx = "+n((X-115)/40)+" m · Δy = "+n((80-Y)/40)+" m":""),"比較白色舊軌跡。收繩後不只飛得更快，轉過相同角度也花更少時間。試著分開判斷鬆繩方向與飛行距離。"];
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
  lab("rotation","轉盤指針急停",
    "轉動慣量 2 kg·m²。從靜止施加 4 N·m 一秒後空轉。設定煞車半徑和盤邊感應器，觸發後以 10 N 切向力煞車。試轉，讓指針停在 4 rad。紫弧保留上次煞車紀錄。",
    "觸發時角速度是 2 rad/s。煞車塊離軸越遠，同樣的切向力產生越大的反向力矩，減速時間和轉角都會縮短。",
    [0,0],[["trigger",80,49],["trial"],["shoe",360,44],["trial"]],([a,w,...z],u)=>{
      if(u.final){
        const fresh=z.length>1,cm=z[1]??40;
        // A new measurement replaces the reference only when moved away
        // from a completed run. Editing two parts, pausing the strobe, or
        // putting a part back does not invent a second measurement.
        const kept=z.slice(2),reference=w?[a,cm]:kept;
        const old=kept.length?brakeRun(kept[0],kept[1]):null;
        if(!fresh)u.archive?.("轉動慣量 2 kg·m²。從靜止施加 4 N·m 一秒後空轉。移動感應器，讓 −4 N·m 煞車力矩恰在轉過 4 rad 時停住指針。試轉後拖右下時間尺回看角速度。","制動開始時還有角速度。用相反力矩煞停需要一秒，這段時間又轉過 1 rad，所以感應器要放在終點之前。","紅色弧線是減速時掃過的角度。感應器必須比金色目標早多少觸發？");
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
          u.drag("shoe","煞車塊接觸半徑",shoe,44,x=>{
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
          u.drag("strobe","回看指針與角速度",290+166*t/end,211,X=>{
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
          u.drag("trigger","煞車感應器",...pt(a),(x,y)=>{
            const b=move(x,y);
            return b===a?[a,w,...z]:[b,0,-1,cm,...reference];
          },a+" rad");
          u.detents("trigger",(x,y)=>{
            // Only releases on the instrument rim operate the pickup.
            const [cx,cy]=pt(a);
            return abs(hypot(x-156,y-119)-103)<=31?[x,y]:[round(cx),round(cy)];
          });
          u.btn("trial","試轉",w?null:()=>[a,1,-1,cm,...kept]);
          u.legacy("sensor","煞車感應器",oldMove);
          if(!w)u.legacy("spin","試轉",()=>[a,1],"btn");
        }else{
          u.drag("sensor","煞車感應器",...pt(a),oldMove,a+" rad");
          u.btn("spin","試轉",w?null:()=>[a,1]);
        }
        const braking=w&&fresh?" · Δθ = "+n(duration,3)+" rad":"";
        const memory=old?" · 上次煞車 "+kept[1]+" cm · "+kept[0]+" → "+n(old.tip,3)+" rad":"";
        return [!!w&&near(tip,4),"θ* = "+a+" rad · θ = "+(w?n(tip,3):"—")+" rad"+(w?" · θ("+n(t,3)+" s) = "+n(theta,3)+" rad":"")+braking+memory,
          !w&&old?"紫弧記下上次從觸發到停止的轉角。這次留給煞車的角度變了嗎？半徑要怎麼配合？":
          w&&old&&kept[1]===cm?"比對兩次停點。只移感應器，從觸發到停止的轉角會改變嗎？":
          w&&old&&kept[0]===a?"同一個觸發點，紅弧和紫弧各轉過幾弧度？把轉角乘上對應的煞車力矩，比較兩次消耗的動能。":
          "先試轉，再拉下方時尺。紅弧是減速時掃過的角度。若觸發點已經很早還是轉過頭，怎樣加大煞車力矩？"];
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
      W(148,226,"↑ 10 N  ·  10 cm / 格",ink,15);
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
        u.drag(key,side>0?"右推輪 · 正力矩":"左推輪 · 負力矩",start,110,k<3?(x,y)=>{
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
      u.tap("free","空轉一秒",315,210,()=>push(0));
      u.btn("again","回到原點",()=>[0,0]);
      const read=k+" / 3 · θ = "+a+" rad · ω = "+w+" rad/s"+
        (k?" · τ = "+last+" N·m · Δθ = "+n(w-last/4)+" rad":"");
      return [k===3&&w===0&&a===4,read,"金色指針標出目標。最後一拍減速仍會轉動，記得把這段角度算進去。"];
    });

  lab("vertical-circle","繩索的兩個極限",
    "保留試驗繩長，調發射器的高低速限位，至少留 0.06 m/s 的波動範圍。試射兩端，確認全範圍頂部張力至少 1 N，底部張力最多 31 N。",
    "同一繩長下，速率越大，兩處張力都越大。只要最慢時過頂不鬆、最快時底部不超載，中間速率也都在兩個界線內。",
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
          u.drag("lower","低速限位",A,164,x=>[r,min(hi,read(x)),0,hi]);
          u.drag("upper","高速限位",B,199,x=>[r,lo,0,max(lo,read(x))]);
          u.btn("test","測波動兩端",shot?null:()=>[r,lo,1,hi]);
          return [!!shot&&width>=.06&&top(lo)>=1&&base(hi)<=31,
            "r = "+r+" m · v = "+lo+"–"+hi+" m/s · Δv = "+width+" m/s"+
              (shot?" · T↑ min = "+reading(top(lo),1)+" N · T↓ max = "+reading(base(hi),31)+" N":""),
            width<.06?"兩個限位太近，還容不下發射器的波動。":
            !shot?"底尺從剛才的臨界速率起算。要保證不鬆繩，該先看哪一端？":
            top(lo)<1?"慢端的頂部張力不足，必須增加起速。":
            "最高速最容易在底部超載。比較快慢兩次在同一處的張力。"];
        }
        const x=42+(v-7)*980;
        marks(42,434,186,4,i=>n(7+i/10));
        for(let j=0;j<=40;j++)L(42+9.8*j,172,42+9.8*j,j%5?177:184,dim,1);
        L(x-29.4,186,x+29.4,186,gold,5);
        for(const d of [-1,1])L(x+29.4*d,180,x+29.4*d,192,gold,2);
        u.drag("margin","設定起速",x,186,x=>[r,7+snap((x-42)/9.8,0,40)/100,0]);
        u.btn("test","測波動兩端",shot?null:()=>[r,v,1]);
        return [!!shot&&top(lo)>=1&&base(hi)<=31,
          "舊題固定波動範圍，只調中央速率。"+" · "+n(v)+" ± 0.03 m/s"+(shot?" · Tmin = "+(top(lo)<0?"×":n(top(lo),3)+" N")+" · Tmax = "+reading(base(hi),31)+" N":""),
          "慢的一次最容易在頂部鬆弛，快的一次最可能在底部拉斷。比較兩端最小和最大張力。"];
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
      u.legacy("cord","繩長",a=>[snap((a-151)/8.4,5,12)/10,v]);
      u.drag("knot","繩長",x,119,p=>{
        const distance=d=>abs(151+84*d-p);
        return [holes.reduce((a,b)=>distance(a)<distance(b)?a:b),v,2];
      });
      u.drag("launch","起動速率",279+40*(v-5),174,p=>[r,5+snap((p-279)/4,0,40)/10,...(shot===2?[2]:[])]);
      return [r>=1&&a>=1&&b<=31,"r = "+r+" m · v₀ = "+v+" m/s · T↑ = "+(a<0?"×":n(a)+" N")+" · T↓ = "+n(b)+" N","頂部若顯示叉號，表示到達頂部前繩子就會鬆掉或球會折返。"];
    });

  lab("banked-curve","相接的兩處彎道",
    "沿用兩彎坡角。調進入緩彎的速率，在 60 m 直路畫煞車帶（帶上減速 2 m/s²，帶外等速）。前半段至少耗去總煞車能量的一半，兩彎向心加速度誤差都要小於 0.1 m/s²。",
    "同一坡角能提供同樣的向心加速度，入彎速率平方就與半徑成正比。每公尺煞車帶減少相同的動能。把帶往後移，末速可以不變，中點卻會更快。",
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
        u.drag("entry","緩彎車速",140+5*(a-160),43,x=>[snap((x-140)/5+160,160,220),b,0,...lanes]);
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
        u.trace("paint","塗煞車帶",58,112,points=>{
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
          u.legacy("brake","直路煞車點",x=>[a,snap((418-x)/6,0,60),0,-1]);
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
        u.btn("drive","試車",tested?null:()=>[a,b,1,...lanes]);
        const oldNote=old?"舊題只檢查兩處入彎速率。"+" · ":"";
        const coverage="煞車帶"+" "+b+" m · "+"前半段"+" "+first+" m";
        const result=tested?"Δa₁ = "+n(d1,3)+" · Δa₂ = "+n(d2,3)+" m/s² · "+coverage:coverage;
        const hint=!tested?"把筆降到虛線下方，沿路塗過要煞車的路段。移到上方可跳過某一段。重畫會取代舊帶。":
          !even?"煞車帶太集中在後段。兩段減速率相同，前半段每公尺耗掉的動能和後半段相同。":
          "下方指針朝內表示坡角可提供的向心加速度太大，朝外代表車太快。上次急彎的速率能直接用在緩彎嗎？";
        return [!!tested&&even&&abs(d1)<.1&&abs(d2)<.1,oldNote+result,hint];
      }
      const pace=tested||14,carry=(p,q)=>tested?[p,q,pace]:[p,q];
      const err=(z,r)=>g*Math.tan(rad(z))-pace**2/r;
      L(157,22,277,22,steel,4);
      for(let i=0;i<4;i++)L(157+40*i,16,157+40*i,28,dim,1.5);
      u.drag("pace","試駛車速",157+40*(pace-12),22,x=>[a,b,snap(12+(x-157)/40,12,15)],pace+" m/s");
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
        u.drag(i?"tight":"broad",i?"急彎外緣":"緩彎外緣",...p(185),(q,y)=>{
          const d=snap(Math.atan2(192-y,q-x)*180/pi,5,58);return i?carry(a,d):carry(d,b);
        },z+"°");
      });
      return [abs(err(a,40))<.1&&abs(err(b,20))<.1,pace+" m/s · Δa₁ = "+n(err(a,40),3)+" · Δa₂ = "+n(err(b,20),3)+" m/s²","負值表示水平分力不夠，正值表示彎得太急。兩個角度分開調。"];
    });

  // Once the driving torque is switched off, this is the lateral
  // reaction ON the bearing. Y follows the top view (down the page).
  function bearingAt(X,Y,I,phase){
    const a=rad(phase),x=X*cos(a)+Y*sin(a),y=Y*cos(a)-X*sin(a);
    const w=18/I;
    return {x,y,fx:x*w*w,fy:-y*w*w};
  }
  kit.studio.bearingAt=bearingAt;
  lab("rotation-dynamics","偏心飛輪的雙滑臂",
    "橫槽上的配重已套上黃銅套筒，增至 2 kg。沿槽移動它，再拖 1 kg 配重改半徑和方位。讓飛輪不偏心，從靜止施加 9 N·m 力矩 2 秒後，角速度在 2.5～2.7 rad/s。",
    "配平看質量乘半徑，轉動慣量看質量乘半徑平方。兩臂成比例地向外伸，就算仍然平衡，加速也會變慢。",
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
        u.drag("sleeve","黃銅套筒",x,cy,X=>{
          const q=snap(sign*(X-cx)/9,3,10)/4;
          return [m,q,s,d,q===r?f:0];
        },r+" m");
        u.drag("arm","旋轉伸縮臂",p,q,(x,y)=>{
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
        u.tap("spin","通電兩秒",314,191,()=>[m,r,s,d,1]);
        return [!!f&&quiet&&fast,
          "Σmr = ("+n(X)+", "+n(-Y)+") kg·m · I = "+n(I,3)+" kg·m² · ω = "+(f?n(w)+" rad/s":"—"),
          !quiet?"紅箭頭指向偏重的一側。要同時消掉兩個方向的偏移，兩臂應朝哪裡？":
          !f?"兩臂已配平。通電兩秒，量這組半徑能達到的角速度。":
          "平衡不代表轉得合適。保持兩臂半徑的比例，改變它們離軸的距離。"];
      }
      const scope=u.phase===1&&r!=null;
      if(u.phase===1&&!scope)u.archive?.("把兩顆配重裝到讓轉動慣量等於 9 kg·m²，卻仍會偏心的位置。",null,"兩顆都放在外圈不一定能平衡。看質量矩的兩個分量。");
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
        u.drag("phase","軸承頻閃取樣角",...at(r),(x,y)=>{
          const b=Math.atan2(123-y,x-372);
          return [m,15*(round((b<0?b+tau:b)*12/pi)%24)];
        },r+"°");
        return [false,"I = "+I+" kg·m² · ω = "+n(18/I)+" rad/s · F = ("+n(fx)+", "+n(fy)+") N",
          "左圖是安裝位置，右圖顯示飛輪轉過 φ 後的偏重方向。試著讓紅箭頭垂直。此時沒有左右推力，其他方向呢？"];
      }
      W(374,62,k+" / 2");W(374,119,"I = "+I);W(374,179,"Σmr = ("+X+", "+-Y+")",X||Y?red:mint);
      return [k===2&&!X&&!Y&&near(18/I,2),"I = "+I+" kg·m² · ω = "+n(18/I)+" rad/s","亮圈代表已安裝。把兩個質量矩相加，確認結果為零，再核對角速度。"];
    });

  lab("cavendish-balance","反向量測微小扭角",
    "鏡面轉 1 μrad，光束轉 2 μrad。拉左側接收器選鏡面到光屏的垂直距離 L。用下方扭角尺定出零點，調右側狹縫半寬，讓兩側光點都能通過，且在所選距離下開口最窄。",
    "大球換側會使引力力矩反向，零點偏移卻不變。兩次讀值取平均得到偏移，半差才是引力訊號。",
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
      R(292,18,132,78,bg,dim);W(358,36,u.final?"+9 / −5 μrad":"放大讀值",dim,14);
      W(341,69,q+" μrad",gold,17);
      if(u.final&&u.prior.length){
        // D is normal to the nominal mirror plane. A change in
        // separation rescales the slit, never the measured angles.
        const signal=w/(2*D),x=240+13.5*v;
        L(452,26,452,158,dim,3);
        for(let j=3;j<=36;j++)L(j%3?448:441,170-4*j,452,170-4*j,dim,1.4);
        W(358,112,2*D+" μm/μrad",dim,15);W(358,138,"±"+w+" μm",violet);
        u.drag("baseline","反射光接收器",130,L0,(_,y)=>[d,m,v,w,snap((y-55)/15,2,5)/2],D+" m");
        u.drag("slot","狹縫半寬",452,170-4*w,(_,y)=>[d,m,v,snap((170-y)/4,3,36),D],"±"+w+" μm");
        u.drag("tare","狹縫中心零點",x,188,X=>[d,m,snap((X-240)/13.5,-12,12),w,D],v+" μrad");
        // The earlier double cursor's opening was mechanically fixed
        // to the observed half-signal. Retain that physical setting on replay.
        u.legacy("zero","扭角游標",X=>[d,m,snap((X-240)/13.5,-12,12),3*u.prior[0][2]]);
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
      u.tap("flip","交換大球",201,55+32*d,()=>active?[-d,m,v,w,D]:[-d,m,v]);
      if(active)u.legacy("log","記錄平衡值",()=>[d,m,v,w,D],"tap");
      else u.tap("log","記錄平衡值",406,69,()=>[d,m|(d===1?1:2),v]);
      if(!u.final)u.drag("zero","扭角游標",240+13.5*v,188,x=>[d,m,snap((x-240)/13.5,-12,12)],v+" μrad");
      const log=(m&1?"+9":"—")+" / "+(m&2?"−5":"—");
      const pass=w>=max(abs(v-9),abs(v+5))*2*D;
      return [m===3&&v===2&&w===14*D,
        "θ = "+q+" μrad · "+log+" μrad · θ* = "+v+" μrad"+(active?" · "+D+" m · ±"+w+" μm":""),
        active?(pass?"兩點都通過了。開口再收窄，兩側光點會同時被擋住嗎？":v===2?"綠點表示能通過，紅圈表示被擋住。鏡面每轉 1 μrad，光點在屏上移動約 2L μm，L 用公尺。":"兩次讀值的中點對應零偏。下方刻度是鏡面扭角，右側開口用微米量。拉近或推遠接收器，哪一種讀值不變？"):"換側時，引力造成的扭角會變號，儀器本身的偏移也會變嗎？"];
    });

  lab("kepler-orbits","彗星雙閘門",
    "移動太陽，讓兩端速率差除以速率和的比值變成上輪的兩倍。A 從近日點起拍。從遠日點沿上半圈重拍 B，讓曝光時間與 A 相差不超過 8%。同一筆往回拖不會擦掉曝光。",
    "半長軸決定週期。相同時間內，彗星在近日點附近走過的弧較長，卻和遠日點附近較短的弧掃出相同面積。比較的是連到太陽的扇形。",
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
        u.drag("focus","太陽焦點",f,120,x=>{
          const z=snap((x-132)/6.25,4,16);return [z/4,8-z/4,deg];
        },"rₚ = "+p+" AU");
        u.detents("focus",(x,y)=>hypot(x-trim(x,157,232),y-120)<=36?[round(x),120]:[round(f),120]);
        // An exposure always starts at aphelion. Light already on
        // the plate cannot be erased by moving backwards. Releasing
        // and starting another stroke opens a fresh plate.
        u.trace("shutter","從遠日點曝光",332,120,points=>{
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
        return [speed&&match,"上輪"+" Δv/Σv = "+prior+" · vₚ/vₐ = "+n(q/p)+" · A = "+area(M)+" AU² · B = "+area(B)+" AU² · Δt(B) / Δt(A) = "+n(B/M,3)+
          (returned?" · 回拖不會抹去曝光，從右端起筆可重拍。":""),
          !speed?"兩端的距離乘以速率相等。把兩端距離的差除以兩者的和，和速率算出的比值有什麼關係？":
          match?"兩塊亮色小扇形各代表三分之一年。掃過面積相同，為什麼閘門的弧長不同？":
          B>M?"B 已曝光太久。從右端重新起筆，提早停下。每格是三分之一年，兩端的格數接近嗎？":
          "沿上半圈延長綠色曝光。每格從太陽連到相鄰的等時白點，都是三分之一年。"];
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
        u.drag("peri","近日點",156-p*22,120,peri);u.drag("apo","遠日點",156+q*22,120,apo);
      }else{
        u.legacy("peri","近日點",peri);u.legacy("apo","遠日點",apo);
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
        u.drag("tack","第二焦點釘",pin,120,X=>{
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
        u.drag("string","拉緊橢圓繩",px,py,tension,"2a = "+2*a+" AU");
        u.detents("string",(X,Y)=>{
          const [l,r,,d]=tension(X,Y),z=rad(d);
          const dist=hypot(X-x-11*(l+r)*cos(z),Y-120+22*sqrt(l*r)*sin(z));
          return dist<=36?[round(X),round(Y)]:[round(px),round(py)];
        });
      }
      return [false,"rₚ = "+p+" AU · rₐ = "+q+" AU · T = "+n(T)+" yr · vₚ / vₐ = "+n(q/p)+" · Δv/Σv = "+n((q-p)/(q+p),3)+lengths,"兩個距離的和影響週期，兩個距離的比則會改變彗星在兩端的速率比。"];
    });

  lab("satellite-orbit","雙脈衝換軌",
    "上輪已微調成圓軌道。兩次加速合計至多 0.400 km/s，讓新軌道每一點都離地心 13900～14100 km。滑行預覽後，可拖雙色條的分界，保持總量重分兩次加速。",
    "第一次加速把遠地點推高。第二次在這裡加速，會改變軌道另一端的地心距離。加得過多，原來的遠地點反而會變成近地點。",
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
      u.btn("coast","滑行並預覽第二次點火",at?null:()=>[p,q,1]);
      [p,q].forEach((v,i)=>{
        if(i&&!at)return;
        const y=85+i*90;
        L(248,y,428,y,dim,4);
        for(let j=0;j<=30;j++)L(248+6*j,y+5,248+6*j,y+(j%5?9:16),dim,1.5);W(338,i&&u.final?151:y-35,"Δv"+(i+1)+" = "+v+" km/s",i?mint:gold);
        const low=u.final ? .1 : .6,step=u.final ? .005 : .01,stride=3;
        u.drag(i?"round":"kick",i?"遠地點加速":"近地點加速",248+stride*(v-low)/step,y,x=>{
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
        if(lo<hi)u.drag("splitBurn","等總量重分兩次加速",divider,121,x=>{
          const first=snap((x-224)*units/220,lo,hi);
          return [first/200,(units-first)/200,1];
        });
      }
      const status=!at?"Δv₁ = "+p+" km/s":u.final?
        "ΣΔv = "+fuel+" km/s"+(fuel>.4?" · 超額":""):"Δ = "+n(error,4)+" km/s";
      if(at)W(340,214,status,u.final&&fuel>.4?red:ink,14);
      const burn="Δv = "+p+(at?" + "+q:"")+" km/s";
      const radius="rₐ = "+n(R1,1)+" km"+(at?" · r′ = "+n(opposite,1)+" km":"");
      const hint=!at?"先看金色轉移軌道。第一次加速後的遠地點也會落在新軌道上。":
        fuel>.4?"兩次加速總和超額。試著少用一點，保留能同時滿足兩端距離的組合。":
        abs(R1-14000)>100&&fuel>.2?
        "雙色條只在兩次點火間移動加速量。哪一端的地心距離由第一次加速決定？":
        "綠線是第二次加速後的軌道。比較點火處和對面的地心距離，哪一端超出範圍？";
      return [at===1&&inside&&fuel<=.4,radius+" · "+(at?burn+" · ":"")+status,hint];
    });

  lab("conical-pendulum","旋轉傘穿光環",
    "馬達改為 4 rad/s。上下移動懸點，拖座椅調繩長。放手後座椅回到穩定轉動的高度。讓它沿半徑 0.6 m 的金圈轉動，圈在原懸點下方 0.8 m，高度和半徑各容許 0.02 m。",
    "穩定旋轉時，垂直高度由重力加速度與角速度決定。繩長再決定能展開多少半徑。",
    [.8,2.5],[["anchor",172,71],["seat",256,156]],(state,u)=>{
      const [l,w,adjusted,before,rate]=state;
      const former=!u.final&&adjusted==null&&(l!==.8||w!==2.5);
      if(former)u.archive?.("繩長先用 1.2 m，讓座椅旋轉至和光環同高，觀察為何仍穿不到環。",null,"轉速能改變懸點下方的高度。繩長先固定，比較座椅和光環的半徑。");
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
        u.drag("anchor","升降懸點",172,p,(_,q)=>[l,w,snap((q-44)/1.4,-18,35)/100]);
        const tick=52+320*(l-.7);
        L(373,tick,410,tick,blue,3);C(395,tick,5,gold,bg,1);
        W(433,52,"0.7",dim,14);W(433,212,"1.2",dim,14);
        // Pulling the chair specifies the cable length, not two free
        // coordinates. Under rotation the drop is fixed by g / ω².
        u.drag("seat","拖座椅調繩長",x,y,(X,Y)=>[snap(hypot(X-172,Y-p)/1.4,70,120)/100,w,k]);
        u.legacy("cable","微調繩長",(_,q)=>[snap((q-52)/3.2+70,70,120)/100,w,k]);
        return [near(r,.6,.02)&&near(k+h,.8,.02),"h₀ = "+n(k+h,3)+" m · r = "+n(r)+" m · L = "+l+" m",
          "從虛線起算向下為正。固定轉速後，調繩長看看高度會不會改變。"];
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
      u.drag("spin","馬達轉速",...knob(theta),(p,q)=>{
        const j=snap((Math.atan2(p-390,84-q)+2.25)/.18,0,25);
        return retain(l,(25+j)/10);
      });
      u.drag("swing","拖座椅調繩長",x,y,(p,q)=>retain(snap(hypot(p-172,q-44)/6,12,26)/20,w));
      u.tap("photo","光環留影",100,140,()=>[l,w,0,l,w]);
      u.legacy("length","繩長尺",(_,y)=>[snap((y-150)/16+10,6,13)/10,w]);
      u.legacy("motor","馬達轉速",()=>[l,w>=5?2.5:w+.5],"tap");
      return [near(r,.6,.02)&&near(h,.8,.02),"h = "+n(h)+" m · r = "+n(r)+" m"+(before?" · h₀ = "+n(H)+" m · r₀ = "+n(R0)+" m":""),"轉得太慢時繩子會垂直。藍圈代表實際路徑，金圈是要對準的位置。"];
    });

  // Checkpoints and carry rules are experiments the student can reproduce.
  kit.studio.inquire("uniform-accel",
    ["靜止出發，兩段都加速，前段加速較快，4 秒走 16 m。從下方 1、2、3 秒任選一鍵，留下這一刻的車位。",
     "調整中點速度，再用末速修正總面積。取樣線左側的面積才是當時的位移。",[["mid",234,115],["end",404,98],["t3"]],([a,b,t])=>2*a+b===16&&b<2*a&&b>a&&t>=1&&t<=3,()=>[0,0,4,0,0,0,13]]);
  kit.studio.inquire("freefall",
    ["讓兩球同時出發，在其中一球第一次觸地那一拍停下。另一球掉了多少？",
     "放球不推進時間。用地板標記判斷第一次碰地。",[["high"],["low"],["step"],["step"]],([a,b])=>a===2&&b===2]);
  kit.studio.inquire("projectile",
    ["窗在 10 m 處，高度 4.5～5.5 m，取 g＝10。先測一球，讓無牆射程 R₀ 在 20～22 m 內，卻撞到窗戶上方的牆。",
     "先讓水平與鉛直初速的乘積符合射程。再保持射程接近，改用更陡的方向試投。",[["aim",129,83],["shoot"]],([x,y,f])=>f&&x*y>=100&&x*y<=110&&10*y/x-500/x**2>5.5,([a,b])=>[a,b,0]]);
  kit.studio.inquire("relative-motion",
    ["水流向右 3 m/s。先用底尺設定第一段的水平位移預測，再選對水分速，讓船沿直線正對沙洲前進，預測也須符合。",
     "第一段直渡時對地水平速度是零。回碼頭才能修改預測。",[["drift",220,224],["hold"]],([l,p,q,z])=>l===1&&p===0&&z===0],
    ["預測兩段合計的水平位移。從沙洲下游繞，第二段只抵銷水流，讓靠岸漂移符合預測。",
     "下游在右方，每段 5 秒。第二段的水平位移為零，所以要保留第一段的漂移量。",[["drift",265,224],["right"],["coast"]],([l,p,q,z])=>l===2&&p>0&&q===p&&z===q,s=>s[4]?[0,0,0,-10,1]:[0,0,0,-10]]);
  kit.studio.inquire("ticker-tape",
    ["從 0 cm 起每 0.10 s 打一孔，漏了第 2、4 拍。拉下裁刀，將 1 到 25 cm 的副本裁成用時相同的兩段。把 B 疊到 A 下方，對齊兩段的起點或終點。",
     "時間從打點讀取，空白處沒有時標。對齊一端後看另一端多出幾公分，也可用紫針預測缺孔的位置。",
     [["snip",174,69],["overlay",288,166]],s=>s[7]===2?tapeCuts(s).joined:s.length===3?!!(s[0]||s[1]):s[0]===1&&s[1]===1,
     s=>[s[0],s[1],.8,s[7]?14:26,29]]);
  kit.studio.inquire("measurement-error",
    ["上下移動右側量塊架，選比 100 mm 短的量塊。調零點和倍率，使這件讀準，閉合時卻不準。分別按兩座比較器量測。",
     "閉合時的誤差與長度無關。倍率差 1 個百分點，50 mm 量塊會多讀或少讀多少？",[["blocks",462,78],["tare",147,153],["gauge"],["empty"]],([o,k,m,L])=>m===3&&o!==0&&(L==null?k+o===100:L<100&&100*o+L*k===100*L),
     ([o,k,m,L])=>L==null?[2,98,0]:[o,k,0,100]]);
  kit.studio.inquire("terminal-velocity",
    ["貨物從 16 m 以 6 m/s 下降，在 12 m 換傘，立刻達到新終端速率。找出著地降速減半的傘。最下方 6 m 貨物隨風平移，記下受風時間與漂移量。",
     "比較不同阻力係數下的著地速率。空氣阻力與速率平方成正比。",[["canopy1"],["drop"]],([h,k,f])=>f&&k===2,([h,k])=>[h,k,0]]);
  kit.studio.inquire("motion-sensor",
    ["每格 1 m，聲速 340 m/s。只用左側聲納，在水平座標大於鉛直座標的位置找一個符合回音的格點。",
     "回音走了來回兩趟，水平與鉛直座標交換也不改變到左側的距離。",[["left"],["target",240,88]],([x,y,m])=>m===1&&x>y&&x*x+y*y===25,([x,y])=>[x,y,-1]]);
  kit.studio.inquire("reaction-time",
    ["模型車速 10 m/s，以車心定位。任選時機發訊，模擬到停車。下方底片從發訊起每半秒印一次。把分界拖到開始減速處，量出反應距離。",
     "等速時每半秒走多遠？找出間距開始縮短前的最後一個印記。",
     [["brake"],["print"],["seam",116,207]],([t,b,j])=>b>=0&&t===b+3&&(j==null?b===0:j===10),
     ([,,j])=>j==null?[0,-1]:[0,-1,2]]);
  kit.studio.inquire("chase-and-meet",
    ["甲等速 8 m/s，乙在前方從靜止以 2 m/s² 加速。改變乙的起點，找到甲超車的瞬間並留影，再找乙追上的第二次相遇。",
     "兩次相遇位置差都為零，速度差的符號卻相反。保持起點才能留住第一次記錄。",[["blocks",128,89],["clock",212,201],["mark"],["clock",326,201]],([d,t,m])=>m>0&&t>m&&d+t*t===8*t&&2*t>8,([d])=>[d,2,0,0]]);
  kit.studio.inquire("vernier-micrometer",
    ["閉合卡尺，拖比線鏡對準一對刻線。右上放大 5 倍，兩短線重合時差為零。游標每格 0.1 mm，先填閉合示值。",
     "看游標零線前的主尺刻度，再找與主尺重合的那一格。",[["check"],["main",40,145],["fine",120,197]],([m,a,b])=>m===1&&a===0&&b===2,()=>[1,3,7,0]]);
  kit.studio.inquire("inertia",
    ["每拍先改變速度再滑行一秒。前兩拍讓車滑到 4 m，第二拍結束仍向右以 2 m/s 移動。",
     "放手後觀察箭頭。車速不會因為這拍沒推就消失。",[["right"],["glide"]],([p,v,t])=>p===4&&v===2&&t===2,s=>[...s,1,6,0,0]]);
  kit.studio.inquire("newton2",
    ["空車 2 kg。上拉兩側閘片開啟噴孔，左側每孔向右推 4 N，右側每孔向左推 3 N。兩側都要出力，讓車向右加速 1 m/s²。",
     "先看氣流噴向哪邊，車受到的推力方向相反。兩側開相同孔數，合力會是零嗎？試著用不同孔數湊出相同合力。",[["portsR",113,113],["portsL",367,113]],([m,a,b])=>!m&&a>0&&b>0&&8*a-6*b===2,([m,a,b])=>[m,a,b]],
    ["推進器保持原設定，從靜止發車。空車 2 秒到達下方虛線。拖貨物上車，再移動光閘，讓載貨車也在 2 秒時通過。",
     "推力不變，注意空車與載貨車加速度的比值。從靜止經過相同時間，位移也照這個比例變化嗎？",[["hoist",240,104],["timer",192,192]],([m,a,b,gate],p)=>m===1&&a===p[0][1]&&b===p[0][2]&&(gate==null||gate===.8),([m,a,b,,timer])=>timer?[m,13,13,2]:[m,8*a,6*b]]);
  kit.studio.inquire("incline",
    ["選 0.4 到 0.8 m 的落差，讓滑車從光滑斜坡滑下。試出哪種平地墊面讓滑停距離等於落差的 2.5 倍，記下坡腳速率和距離。",
     "金線跟著落差移動。每次換墊面後要再放車，才能比較真實滑停距離。",
     [["rise",21,148],["mat"],["mat"],["sample"]],([h,k,f])=>k===2&&(f===1?h===4:f===2&&h>=4&&h<=8),
     ([,,f])=>f===2?[4,0,0,1]:[4,0,0]]);
  kit.studio.inquire("incline-applied-force",
    ["2 kg 木塊在 30° 坡面，μₛ＝0.5，g＝9.8。讓靜摩擦力沿坡向上且介於 5 到 8 N，拍下拉力和摩擦力。",
     "拉力和摩擦力合起來平衡重力沿板的分量。改變拉力，摩擦力必須跟著改變。",
     [["ring",188,110],["record"]],([f,m])=>m===1?f===2:m===5&&9.8-f>=5&&9.8-f<=8,
     ([f,m])=>m===1?[f,0,30]:[f,0,30,-18]]);
  kit.studio.inquire("table-hanger",
    ["總質量 5 kg，μₛ＝0.3，μₖ＝0.25。每片 0.2 kg。找出能起動的最小懸重。鎖住車時繩拉亮燈，移動金色接點，讓燈在放手後熄滅。",
     "鎖車時，繩張力等於懸籃重量。放手後懸籃若向下加速，張力會變大或變小？金色接點要落在兩次張力之間。",[["load"],["switch",186,210],["go"]],([k,f,pin])=>k===6&&f===1&&
       (pin==null||pin>1.2*g*.95+1e-9&&pin<1.2*g-1e-9),([k])=>[k,0]]);
  kit.studio.inquire("rope-over-edge",
    ["4 m 均勻繩放在光滑桌面上。桌外垂下的繩長是桌上部分的 3/5。把繩端移到這一刻，再讀加速度計。",
     "先把桌上與桌外兩部分合成全長，再求懸空部分占全長的比例。",[["end",268,108],["chip"]],([h,m,r])=>r===1&&h===6,([h,,,j])=>j==null?[4,35,70]:[h,35,14,0]]);
  kit.studio.inquire("friction",
    ["箱重 10 N，μₛ＝0.6，μₖ＝0.4，封條上限 8 N。從靜止開始，找出箱子不動時能承受的最大整數拉力。",
     "靜摩擦能隨拉力一起增大。若已滑動，重貼封條再試。",[["pull",280,72]],([f,m])=>m===0&&f===6,s=>s],
    ["沿拉力尺向右拉再回拉，可以一筆完成。讓箱子滑動後回到剛才的靜止上限並拍照。右邊空圈是前次的拉力和摩擦力，這次還會落在同一點嗎？",
     "要先超過起動門檻才會滑動，不能拉破封條。",[["pull",320,72],["pull",280,72],["photo"]],([f,m,c])=>m===1&&f===6&&c===1,([f,m])=>[f,m,0,0]]);
  kit.studio.inquire("wall-friction",
    ["看板重 20 N，展品每件 5 N，μₛ＝0.5。先夾穩再升起掛架，掛兩件展品，找出讓看板剛好不滑的最小夾力。",
     "夾力的一半是可供支撐的摩擦上限，不要漏掉空板的重量。",[["press",210,44],["rack",446,118]],([f,k])=>f===60&&k===2,s=>s[3]?[s[0],3,0,1]:s]);
  kit.studio.inquire("stacked-block-friction",
    ["3 kg 板載 1 kg 貨物，μₛ＝0.4。兩拍給 20 N·s 衝量，第二拍才打滑。先預測若要全程不滑，最多需要多少摩擦力 f*。",
     "共同加速度是推力除以 4 kg。算出上層所需摩擦力，再拖上方預測尺。改預測會重新起步。",[["forecast",305,22],["jet0"],["jet3"]],([t,v,s,q,m])=>t===2&&s&&4*v===20&&q===m],
    ["仍在兩拍內送出 20 N·s，改成全程不滑，重新預測兩拍所需的最大摩擦力。",
     "讓兩拍都守住摩擦極限。預測值取決於較大的推力，調整預測會重新起步。",[["forecast",265,22],["jet1"],["jet2"]],([t,v,s,q,m])=>t===2&&!s&&4*v===20&&q===m,()=>[-1,1,5,0,0]]);
  kit.studio.inquire("two-rope-equilibrium",
    ["天花板高出吊燈 3 m。加掛 20 N 配重後，讓兩掛點相距 3 m 且張力相等。量出每條繩的負擔。",
     "點吊燈下方的配重開關。吊燈正上方是零點，水平距離相加才是間距。",[["ballast"],["left",180,47],["right",300,47]],([a,b,m])=>a===b&&a+b===3&&m===1,s=>[...s,3,0]]);
  kit.studio.inquire("conveyor-friction",
    ["箱子向右以 1 m/s 滑上向右 4 m/s 的綠色輸送帶。標出箱子受到的摩擦力方向，並預測同步所需的 Δv。",
     "向右取正，Δv 是帶速減去箱子速度。拖動頂部刻度和力箭頭。",[["change",288,24],["force",187,79]],([i,d,w])=>i===0&&d===1&&w===3,()=>[1,0,0,3]]);
  kit.studio.inquire("atwood",
    ["兩盤共 8 kg。上下拖砝碼堆，選左盤較重的一組，按輪心記下張力。改成右盤較重，讓張力回到記錄值。加速度也會一樣嗎？",
     "換一公斤時，另一盤也少一公斤。試把兩邊的質量分配對調，觀察張力和加速度符號。",[["pileL",192,125],["store"],["pileR",288,125]],
     s=>s.length===2?s[0]===1:s[1]>4&&s[0]<4&&s[0]*(8-s[0])===s[1]*(8-s[1]),
     s=>s.length===2?[s[0],0,17.5,17.5]:[s[0],1,2.5*s[0]*(8-s[0]),2.5*s[0]*(8-s[0])]]);
  kit.studio.inquire("newton3",
    ["靜止的兩車互推，各得到大小 4 N·s 的衝量。移動兩台相機，使車心同時到達鏡頭下。左車 2 kg，從路程比推測右車質量。",
     "畫面停在第一台相機觸發時。比較兩台相機各自的觸發時間。從兩車分開開始計時，兩車都做等速度運動。",[["stationL",148,70],["stationR",304,70]],([a,b])=>a===2*b,s=>s[5]?[s[0],s[1],0,6,10,.3,0]:[6,6,0,6,10]]);
  kit.studio.inquire("torque-equilibrium",
    ["桿重不計，每格 1 m。沿軌拖支架，讓 −4 m 處的 1 N 墜子產生 5 N·m 逆時針力矩。移動兩鉤使力臂等長，讓三墜合力矩為逆時針 3 N·m。",
     "先從固定墜子的力矩反推它離支點多遠，再看其他兩鉤。力臂等長時，哪一邊的力矩較大？",[["shoe",278,124],["left",202,85],["right",354,85]],([a,b,s])=>s===1&&s-a===b-s&&4-2*a-3*b+6*s===3,s=>s.length===5?[...s,0]:s]);
  kit.studio.inquire("force-table",
    ["左繩與上繩張力都是 5 N，向右和向上為正。上繩設成 60°，讓合力完全朝上且大於 1 N。觀察右圖箭頭還差哪個方向。",
     "先只把箭頭尖端對準起點的鉛直線，再保留足夠向上的缺口。",[["guide",195,42],["lower",190,168]],([a,b,c])=>abs(5*cos(rad(a))+b-5)<.05&&5*sin(rad(a))-c>1&&a===60,([a,b,c])=>[145,177,145,-1,a,Math.atan2(c,b)*180/pi]]);
  kit.studio.inquire("hookes-law",
    ["用較重的標準砝碼校正秤盤游標，記下它的伸長量。",
     "先把游標移到砝碼的標稱值，從 0 cm 線量伸長。",[["heavy"],["calibrate",372,166]],([m,k,v,w])=>m===200&&(w===-1||k===2)&&v===200,s=>s[3]===-1?[0,0,200,-1,0]:s]);
  kit.studio.inquire("apparent-weight",
    ["轎廂含乘客共 200 kg，對重也是 200 kg。把索鉤拖到捲筒上緣或下緣，馬達每次向右拉 1 秒。讓 50 kg 乘客從靜止上升 2 m，在第 2 秒末停住。",
     "左看正面，右看同軸捲筒側面。忽略輪的慣量，繩不滑動。力矩大小是 1 000 N 乘上 r，也等於兩側繩張力差的大小乘上 25 cm。順時針為正。掛到 0 就脫開。秤比 490 N 多多少，取決於向上的加速度。",
     [["haul",320,77],["haul",320,157]],([h,v,k])=>k===2&&h===2&&v===0,
     ([h,v,k,...log])=>log[2]===1?[4,25,k,...log]:[5,25,k,...log]]);
  kit.studio.inquire("spring-series-parallel",
    ["左列接兩根 100 N/m 串聯彈簧，右列保持剛桿。調到 9 N 載重，看為何有彈簧卻不動。",
     "用右邊滑桿改力。另一列若不伸長，就會限制整片水平導板。",[["a"],["b"],["load",439,59]],([m,f])=>m===3&&f===9],
    ["現在讓兩列承擔同樣的力，且 6 N 載重使水平板下降 3 cm。",
     "兩列並聯承受相同的位移。若再串起兩根，單列剛性會減半。",[["a"],["c"]],([m,f])=>f===6&&!!((m&3)&&(m&12))&&((m&1)+(m>>1&1))===1&&((m>>2&1)+(m>>3&1))===1,()=>[0,6,0,15]]);
  kit.studio.inquire("rolling-motion",
    ["薄環、球、柱從靜止沿同一坡度純滾動。球與柱同時出發，在薄環過線時按該道終點相機，拍到球已到達、柱還沒到。",
     "以右側時刻讓薄環在球與柱之間抵達，再點薄環那一列的方框。相機會自動定格在過線瞬間。",[["waitBall",377,119],["waitDrum",377,191],["gate0"]],([a,b,k])=>a===b&&a>sqrt(72/g)-sqrt(54/g)&&a<sqrt(72/g)-sqrt(50.4/g)&&k===0,s=>s[3]?[2,6,0,1]:[6,6,-1]]);
  kit.studio.inquire("lever-machine",
    ["把 240 N 的艙蓋抬高 15 cm。移支點和把手，讓手施力不超過 48 N、往下移不超過 110 cm。記下這兩個量，下一台絞盤會依它們設定。",
     "點艙蓋或左上開關改抬升量。把手越遠，哪些讀數會變小，哪些會變大？",[["hatch"],["hand",320,63],["pivot",80,159]],([p,q,h,modern])=>{
       const ratio=(q-p)/p;
       return h===15&&(modern?240/ratio<=48&&15*ratio<=110:ratio===6);
     },()=>[9,9,0,0,0,0]]);
  kit.studio.inquire("pulley-system",
    ["先固定在上架，繞出自由端朝下、下架由兩段繩支撐的路線。讀出所需拉力。",
     "跨越上下架的繩段才會縮短。最後的換向不增加承重繩段。",[["top"],["bottom"],["top"]],s=>s.length===3&&s[0]===0,()=>[-1,0,0,0]]);
  kit.studio.inquire("contact-pressure",
    ["兩腳相距 8 m，共有四片 50 cm² 的底板可用。點左右腳增減底板，移動 600 N 貨箱到正中間，讓兩邊壓力都剛好 30 kPa。",
     "重物在正中間時，重量由兩腳各分擔一半。讀數從左到右列出貨箱距左腳的距離、兩腳的面積、支撐力和壓力。",[["left"],["right"],["load",240,67]],([a,b,j])=>a===2&&b===2&&j===4,s=>s]);
  kit.studio.inquire("truss-bridge",
    ["把橋跨拉到 10 m，讓斜材壓縮力最小。轉動左上壓力盤，兩側千斤頂同時向內頂。調到繫桿不拉也不壓，再拔掉底邊接頭。",
     "每支斜材向外推橋台。千斤頂太弱時繫桿受拉，太強時受壓。讓接頭卸載再拔銷，調橋形會重新插銷。",[["span",430,195],["peak",240,81],["jack",53,40],["pin"]],([h,d,k,J])=>d===5&&h===3&&k===1&&(J==null||near(J,3*d/h)),([h,d])=>[h,d,0,d,0,0]]);
  kit.studio.inquire("incline-friction-coefficient",
    ["移動支腳改變底距 d，調整起始高度 h₀。按一次試兩回，每回都從靜止放手。讓木塊先停住，升高 1 cm 後再試就滑動。",
     "看高度除以底距。兩回都不滑，就調高起點或縮短底距。兩回都滑，反向調整。哪一次能給出靜摩擦係數的下限？",
     [["foot",155,207],["rack",181,131],["notch"]],
     s=>s.length===3?ratchet(s).split:s[1]>0&&s[2]<90&&s[2]-s[1]>=20,
     s=>{
       if(s.length!==3)return s[3]>=2?[s[1],s[1],s[2],0,80]:s;
       const [lo,hi]=ratchet(s).trials;
       return [round(lo.angle),lo.angle,hi.angle,0,80];
     }]);
  kit.studio.inquire("collision",
    ["點乙車換上任一緩衝片。甲車以 8 m/s 撞靜止的等質量乙車。每隔 0.25 秒閃光一次，量兩車碰後半秒的位移，估計這片材料的恢復係數。",
     "各從碰撞瞬間的第一點量到第三點。兩段位移相減，再除以半秒，就能求出分離速率。",[["pad"],["fire"],["jawA",130,123],["jawB",346,180]],([f,a,b,j=2])=>f===1&&a===2-j/2&&b===2+j/2,()=>[0,5,-1]]);
  kit.studio.inquire("momentum-cons",
    ["兩輛空車、三箱貨各 1 t。從吊架把三箱貨分裝到兩廂，左車以 +3 m/s、右車以 −2 m/s 發車。拖底尺預測共同速度，接合後要向右且慢於 1.5 m/s。",
     "把貨箱拖向左、右車，拖回中央能卸貨。先比較兩邊相反的動量，再用總質量求接合速度。",[["crate0",102,144],["crate2",378,144],["crate1",102,121],["velocity",315,222],["join"]],([a,b,k,w])=>a===3&&b===2&&k===1&&w===1,([a,b])=>[a,b,0,10]]);
  kit.studio.inquire("impulse",
    ["1 kg 球向右飛來，速率 3 m/s。沿底尺向右接球再往左送，手套按最遠點和放球點配對兩段整數力，也可各調半秒的力。讓兩段力相同，1 秒末向左 2 m/s。",
     "先沿尺往右、再往左，放手後看配對結果。兩段力相同，速度每半秒就改變一樣多。速度為零的那一瞬間，手套有停留嗎？",[["scoop",300,219,244,219]],([a,b])=>a===b&&a+b===-10,()=>[3,6]]);
  kit.studio.inquire("collision2d",
    ["白球向右擦撞等質量的靶球，完全彈性且無摩擦。讓靶球朝右下方飛，碰後兩球一個 3 m/s、另一個 4 m/s。記下各自速率。",
     "先由能量守恆推算入射速率，再調白球往哪一側偏。",[["spot",105,102],["springCue",125,198]],([d,v,m])=>v===5&&(d===-18||m&&d===-24),s=>s[2]?[35,3,0,1]:[-13,3,0]]);
  kit.studio.inquire("recoil",
    ["貨包標的是卸下後相對地面的動量。只卸兩包，讓剩餘系統最後的動量是 −1 N·s，途中動量大小峰值恰為 4 N·s。",
     "帶走負動量會讓太空艙向正方向反衝，先後順序會改變峰值。",[["c"],["b"]],([m,p,h])=>m===6&&p===-1&&h===4,()=>[-1,8,0,0,0]]);
  kit.studio.inquire("ballistic-pendulum",
    ["從 5、10、20 cm 自選一個旗高，預設速度閘，再從旗高放擺。讓擺錘通過最低點時恰好觸發速度閘。g＝9.8。",
     "這次不裝黏土，只從高度換算速率。速度閘和實際速率差需在 0.025 m/s 內。",[["flag",425,113],["gate",135,111],["release"]],([v,h,f])=>[5,10,20].includes(h)&&near(v,sqrt(2*g*h/100),.025)&&f===1,([v,h])=>[v,2*h,0,0,990]]);
  kit.studio.inquire("center-of-mass",
    ["調相機和電池，讓整板質心向右偏半格、同時向上或下偏半格。把紅色箭頭對準任一個小綠圈。",
     "電池和相機可上下調整。相機是單顆電池的兩倍重，位移的效果也不同。",[["battery",240,60],["frame",320,160]],
     ([a,b,j,,,,v])=>v!=null?a===4&&abs(2*b+j+1)===2:2*b+j+1===0&&a===5,
     s=>s[6]!=null?[...s.slice(0,6),5,5,-2]:s]);
  kit.studio.inquire("force-time-profile",
    ["2 kg 小車由靜止出發。從左下角划過峰頂，到底線切出三角凸輪，也可直接調峰和終點。讓推力持續 4 秒、總衝量 12 N·s，前後兩秒各分一半。",
     "從動輪把凸輪高度轉成推力。金色面積決定第 2 秒末的速率，這個速率占末速幾成？",
     [["cam",204,99,348,195]],([a,f,d])=>d===4&&a===2&&f===6,([a,f,d])=>[f/a,f,f/(d-a)]]);
  kit.studio.inquire("rocket-equation",
    ["初始 10 t，有 3 t 燃料可用。快排氣一次、慢排氣兩次，前兩拍各耗 1 t，最後一拍可提前斷油。讓總增速超過 470 m/s，且配額至少留 40 kg。",
     "燃料越少，等量燃料帶來的增速越大。先點兩次噴嘴，再用橙色閥設定末段增速。",
     [["low"],["low"],["cutoff",360,206]],([m,v,...s])=>s.slice(0,3).filter(k=>k===2000).length===1&&
       (s.length===4?m>=7.04&&v>470:m===7&&v>485),()=>[40,0,20]]);
  kit.studio.inquire("multistage-rocket",
    ["測試台可分別點火，兩級乾重 2 t、1 t，酬載 1 t。重現第一份故障紀錄，最後剩 4 t、兩槽都空，究竟發生了什麼事？",
     "兩級都能提供推力。用最後的總質量判斷空桶是否跟著酬載。",[["first"],["next"]],([a,b,k])=>!a&&!b&&!k,()=>[4,0,1,2*Math.log(2),-1]],
    ["排氣速度都是 2 km/s。第二份試飛只留下終點，質量 2.6 t、增速 1.41 ± 0.01 km/s。移動兩支記錄筆重畫航程。水平段丟掉多少質量？",
     "橫軸往右質量遞減。先用綠筆重建關機質量，再調金筆，讓曲線末端碰到十字。水平段只丟質量，沒有推力。",[["stopStylus",404,133],["sepStylus",174,154]],([a,b,k,v,p])=>p===-1?b===.6&&near(v,1.41,.01):k&&b===0&&near(v,2*Math.log(2)),()=>[2,1,0,0,2]]);
  kit.studio.inquire("water-rocket",
    ["瓶容量 1 L，空瓶質量 0.2 kg，噴口 0.5 cm²。外接調壓閥保持定壓，忽略損耗。把表壓調到 100 kPa，找出使起始淨力向下的最小注水刻度。",
     "淨力只計推力與重力，向上為正。壓力相同時，裝水越多、起始重量越大，推力會變嗎？",
     [["valve",276,39],["fill",176,56]],([w,p])=>p===100&&waterJet(w,p).force<0&&waterJet(w-1,p).force>=0,s=>s],
    ["鎖住調壓閥。找出仍能讓起始淨力向上的最大注水刻度，按噴口試放，量出水排空要幾秒。",
     "綠線標記裝水量，每小格 0.1 L。壓力不變時，比較相鄰刻度的淨力方向與流量 Q。",
     [["fill",176,68],["release"]],([w,p,f],prior)=>!!f&&p===prior[0][1]&&waterJet(w,p).force>0&&waterJet(w+1,p).force<=0,
     ([w,p])=>[w,p,0,w,p]]);
  kit.studio.inquire("crumple-zone",
    ["200 kg 的車以 10 m/s 撞牆。三格各可壓縮 20 cm，裝一片提供 10 kN。從左端拖壓模越過三格，讓每格片數相同，總吸能容量比撞擊動能少 4 kJ。",
     "橫過圓點所在的直線時，壓模高度決定那一格裝幾片。1 kN 作用 1 m 就吸收 1 kJ。",[["form",216,122],["form",216,91,346,91],["form",216,122,346,122]],([a,b,c])=>a===1&&a===b&&b===c,s=>s],
    ["仍用三格。用壓模改裝，讓總容量恰好 10 kJ，只有中間那格超過 20 kN，兩端片數相同。沒經過的格子保留原樣。",
     "注意總量相同不保證峰值相同。先找哪一種材料會讓中段變紅。",[["form",216,91,281,122,346,91],["form",216,122,281,60,346,122]],([a,b,c])=>a===1&&b===3&&c===1,()=>[20,40,1]]);
  kit.studio.inquire("skateboard-push",
    ["左側 40 kg、右側 60 kg 的兩人互推。滑行 3 秒，使較輕滑手移動 4.5 m。此時另一人離原點多遠？",
     "先從時間求速率，以較輕者的質量反推衝量。",[["separate",267,48],["time"]],([j,t])=>j===60&&t===3,s=>s]);
  kit.studio.inquire("work-power",
    ["馬達固定輸出 240 W，每段 4 m。沿斜槽變速，留下兩筆試車。一次通過第一段卻停在第二段，一次用能全程通行的最小牽引力。順序不限。",
     "每多 10 N 是一檔。兩條記號分別保留卡在第二段時的最大拉力和全程通過的最小拉力。若全程時間還能縮短，可再降低拉力試跑。",[["ratio",238,154],["ratio",292,139]],s=>s.length<7?s[0]===3&&s[1]===9&&!s[2]:s[5]>=120&&s[6]===180,
     s=>s.length===7?[9,3,0,-1]:[0,0,0]]);
  kit.studio.inquire("work-energy",
    ["初動能 30 J，兩種煞車材的阻力標籤脫落了。選擇材料、調整入口與出口，讓 5 m 和 8 m 兩閘同剩 12 J，用料越短越好。把 1 m 量架夾在能量曲線的降段，留下這種材料的單格讀數。",
     "點左上角切換材質，拖上方量架查看兩端動能。滑過同樣一公尺，哪種材料消耗的動能較多？兩個光閘間不能繼續減速。",[["surface"],["in",164,137],["out",240,137],["sample",183,50]],([a,b,j,q])=>j===1&&(q==null?a===3&&b===5:b<=5&&b-a===2&&q>=a&&q<b),()=>[0,0,0]]);
  kit.studio.inquire("energy-track",
    ["讓第二峰高 3 m。車從靜止滑下，取 g＝9.8。調出發台使谷底速率為 7 m/s，觀察車能否上到第二峰。",
     "從出發台滑到谷底，減少的重力位能全變成動能。叉號表示到不了第二峰。",[["platform",55,120],["hill",365,104]],([h,k])=>h===2.5&&k===3,([h,k,i])=>i===2?[h,k,1,0,0,-1,-1]:[h,k,1,0,0]]);
  kit.studio.inquire("potential",
    ["膠囊質量 0.5 kg。移動彈簧匣選一根彈簧，調壓板讓金點從放手處上升壓縮量 d 的四倍。記下總升幅。白線是彈簧原長時的膠囊中心。",
     "讀數 h 從白線量起。放手位置在白線下方，怎麼用壓縮量算出整段上升距離？",[["magazine",442,171],["push",286,147]],([d,j,m])=>{
       if(m!==-1)return d===20&&j===2;
       return 2*d*d===4*d*[20,8,10][j];
     },s=>s[2]===-1?[s[0],s[1],10]:s]);
  kit.studio.inquire("conservative",
    ["選一條路，點它把 1 kg 貨物等速升高 3 m。拖動下方滑座，在同一路上比較無拖板（−）和任一拖板的搬運功。各拖板的阻力固定。",
     "路長相同的兩次量測，功的差值代表什麼？換算成每公尺要多做多少功。",[["detour"],["lining",324,209],["detour"]],([m,,,pad])=>pad==null?(m&10)===10&&!(m&5):(m&5)===5||(m&10)===10,()=>[0,1,0]]);
  kit.studio.inquire("work-angle",
    ["箱子右移 3 m 再上升 2 m。兩個拉環各用 10 N，沿各自的投影尺每格調 1 N。讓兩段各自的功都不為零，加起來卻剛好抵銷。",
     "橫移取水平分力，升降取鉛直分力。要讓兩個長方形面積相同，較短的路段該配較大還是較小的分力？",[["horizontal",172,53],["vertical",438,173]],([a,b,projection])=>{
       const p=30*cos(rad(a)),q=20*sin(rad(b));
       return projection?abs(p)>.1&&near(p+q,0):near(p,0)&&near(q,0);
     },([a,b,projection])=>projection?[0,0,round(30*cos(rad(a))),0,0,0,1,1,1]:[0,0,0,0,0,1,1,1]]);
  kit.studio.inquire("power-lab",
    ["兩梯各用 2 秒等速升高 4 m。移動起運片 D，讓重梯先走，輕梯在途中啟動。轉動取樣臂 h，鬆夾試車，在兩梯同時上升的正中時刻量功率。",
     "重梯升到 D 時啟動輕梯，輕梯升到 h 時取樣。兩梯速度相同。取樣時，重梯還差多少到頂？和輕梯已升的高度比一比。到頂時就停止做功。",
     [["relay",331,152],["shutter",113,139],["dispatch"]],s=>{
       const [a,b,t,sample]=s;
       return sample===-1?freightPulse(s).met:sample?b===0&&a>0&&a<2&&t===(a+2)/2:a===2&&b===.5&&t===2.25;
     },s=>s[3]?[50,0,0,50,s[3]===-1?freightPulse(s).deadline:s[0]+2]:[50,0,0]]);
  kit.studio.inquire("friction-thermal",
    ["四隻滑腳平均分擔 2 kg 木塊的重量。上下移動貼片匣，在各長 1 m 的三段分配粗糙滑道。總生熱 19.6 J，中央占 ¾。把木塊停在中央段累積產熱 6～9 J 處，存為警報值。",
     "粗糙滑道的動摩擦係數是 1，其餘光滑。每多一片，該段平均摩擦係數增加 0.25。局部讀數由每段左端重新起算。",
     [["rack1",254,141],["rack2",394,167],["scan",240,69]],([a,b,c,t,scan])=>{
       const heat=b*.5*g*(t/100-1);
       return b===3&&a+c===1&&(!scan||heat>=6&&heat<=9);
     },([a,b,c])=>[a,b,c,150]]);
  kit.studio.inquire("energy-forms",
    ["先讓原燈泡亮起，馬達至少輸出 24 J。點燈泡換裝並記下原讀數，再調分流閥。讓兩次光能一樣，總廢熱至少少 20 J。",
     "白線是換燈前的讀數。先讓光能對齊，再比廢熱。若省得不夠，可換回原燈，多分些電給它再試一次。",[["split",154,120],["exchange"],["split",154,157]],([m,j,before])=>{
       if(before==null)return j===1&&m===75;
       const L0=.2*(100-before),L1=.4*(100-m);
       const Q0=100-.8*before-L0,Q1=100-.8*m-L1;
       return j===1&&.8*before>=24&&near(L0,L1)&&Q0-Q1>=20-1e-8;
     },([m,j])=>[m/25,(100-m)/5,j]]);
  kit.studio.inquire("simple-machine-efficiency",
    ["手搖發電機帶動捲揚馬達。先不潤滑，從右側把手順時針轉滿一圈，輸入 100 J。觀察 120 N 的水桶升高多少。",
     "順著圓周繞行，避開轉軸。回到右側起點才是一圈。",[["wind",385,158,338,178,291,158,271,111,291,64,338,44,385,64,405,111]],([j,k])=>!j&&k===1,()=>[0,0,0,60]]);
  kit.studio.inquire("hydroelectric-power",
    ["淨水頭各 10 m，效率 80%。用分水盤分配 300 m³，兩閘依序排完各自的水就停。讓兩班發電量相等、功率不同，總共剛好用 200 秒。",
     "看水量表上的分界。相同落差下，發電量跟水量成正比，功率則跟流量成正比。每班的秒數怎麼從兩個水量讀數算出來？",
     [["allot",85,129],["dawn",440,100],["dusk",240,185]],([a,b,t,timed])=>timed?
       a*t===150&&b*(200-t)===150&&a===3*b:
       t===150&&a!==b&&near(t/a+(300-t)/b,200),
     ([a,b,t,timed])=>[a,b,timed?t:t/a]]);
  kit.studio.inquire("wind-turbine",
    ["來風是 8 m/s。把葉片半徑設成 3 m，讓正面風速恰為來風的一半。比較此時的發電功率。",
     "風速 8 m/s。保持葉長，轉動機鼻直到正面分量符合。",[["nose",110,51],["blade",360,60]],([a,r])=>abs(a)===60&&r===3,([a,r])=>[a,r,0,180,3]]);
  kit.studio.inquire("loop-track",
    ["選半徑 0.5～1.2 m 的圓環，讓出發台與環頂同高。在右側中點測支持力，比較此處和環頂能否貼軌。",
     "拉圓環右邊調半徑，左邊調出發台。右側方框可讀半高的支持力。懸空前，支持力先降到多少？",[["radius",367,161],["height",53,113],["side"]],([h,r,k])=>h===2*r&&r<=1.2&&k===1,([h,r])=>[h,r,0]]);
  kit.studio.inquire("circular",
    ["轉盤半徑 1 m，角速度大小 3 rad/s。可選順時針或逆時針，分別補出圓頂 T 和右端 R 的速度箭頭。每圈刻度是 1 m/s。",
     "留意轉向。想像突然放開小球，球當下朝哪個方向飛？速度大小等於半徑乘角速度大小。",[["reverse"],["top",174,63],["right",282,99]],([a,b,c,d,k,newer])=>{
       const v=k?-3:3;
       return (newer||k===1)&&a===v&&b===0&&c===0&&d===v;
     },([a,b,c,d,k,newer])=>newer?[2,1,0,0,k,1]:[2,1,0,0,1]]);
  kit.studio.inquire("centripetal",
    ["繩長 1 m，球質量 0.2 kg，速率 3.5 m/s。把掛架頂緣對準金線。讓掛重和所需向心力相差 0.98 N，可偏輕或偏重。放開後掛架往哪裡動？",
     "先調桌上半徑，再比較重力和向心力的讀數。每片墊圈的重量是 0.98 N。",[["ball",290,53],["rack"],["rack"]],([r,j])=>r===.5&&abs(j-5)===1,([r,j])=>[r,j,1,2,5]]);
  kit.studio.inquire("angular-momentum",
    ["球原本在半徑 2 m 以 2 m/s 逆時針轉動。拉繩時沒有外力矩。先選一個半徑，保持不變，找切線向左處試放。讓一秒後落點偏向金圈右方，水平誤差大於 0.5 m 且小於 2 m。",
     "沿圓周拖球，讓白箭頭水平向左。每次收短繩子，切向速度會怎麼變？用 Δx 比較落點。",[["rope",152,190],["azimuth",275,60],["cast"]],([r,k,f,at,live])=>
       k===2&&f===1&&(live?4-4/r>.5&&4-4/r<2:r===1.5),s=>s[4]?[s[0],0,0,.35,s[0]]:s]);
  kit.studio.inquire("rotation",
    ["轉盤從靜止出發，轉動慣量 2 kg·m²。將左或右推輪拖到盤上刻度，向上推 10 N 一秒，也可按 0 空轉一秒。用三拍轉過 7 rad，末速 +2 rad/s。",
     "每格 10 cm。哪一側的推輪能讓指針逆時針加速？比較角速度圖每秒新增的面積，想想哪一拍該先用較大的力矩。",[["rightRoll",212,110],["rightRoll",212,110],["leftRoll",84,110]],([a,w,...z])=>z.length===3&&a===7&&w===2,()=>[1,0,-1,10]]);
  kit.studio.inquire("vertical-circle",
    ["球質量 0.5 kg，g＝9.8。從三個金色扣孔中選一個，再調底部起速，找到頂端張力恰為零、繩子剛好繃直的臨界狀態。",
     "叉號代表繩鬆或折返。從足以繞圈的速度逐格減小，找張力為零的界線。",[["knot",235,119],["launch",359,174]],([r,v,k])=>k===2?near(v*v/r,49):r===1&&v===7,s=>s[2]===2?[s[0],s[1],0,n(s[1]+.4)]:s]);
  kit.studio.inquire("banked-curve",
    ["自選試駛速率。兩彎無摩擦，抬兩處外緣到相同坡角，使急彎向心加速度誤差小於 0.1 m/s²。相同速率進緩彎會怎樣？",
     "同速時較小半徑需要較大的向心加速度。兩處角度要先相同。",[["broad",163,61],["tight",397,61]],([a,b,v=14])=>a===b&&abs(g*Math.tan(rad(b))-v**2/20)<.1,()=>[160,20,0]]);
  kit.studio.inquire("rotation-dynamics",
    ["空輪慣量 1 kg·m²，每顆配重 1 kg。從靜止以 9 N·m 力矩驅動 2 秒。用兩顆配重平衡質心，同時讓角速度最大。",
     "先選對稱孔位。配重距離軸越近，增加的轉動慣量越少。",[["innerL"],["innerR"]],([m])=>m===6,()=>[0,0]],
    ["裝兩顆配重，讓轉動慣量達 9 kg·m²，但保持偏心。停止加速後，轉右側頻閃盤，找飛輪對軸承沿 x 方向的力恰為零的瞬間。",
     "左圖是安裝位置，右圖顯示飛輪轉過 φ 後的偏重方向。試著讓紅箭頭垂直。此時沒有左右推力，其他方向呢？",[["peg0"],["peg5"],["phase",333,84]],([m,phase])=>{
       if(![17,24,33,40].includes(m))return false;
       const X=m&1?-2:2,Y=m&16?2:-2;
       return phase==null||abs(bearingAt(X,Y,9,phase).fx)<1e-8;
     },([m])=>[m,2,2,m&16?90:-90,0]]);
  kit.studio.inquire("cavendish-balance",
    ["各記下兩側的平衡值，再用游標標出單邊引力訊號的大小。",
     "兩次讀值相減會去除零偏，但也會把引力訊號放大一倍。",[["log"],["flip"],["log"],["zero",335,188]],([d,m,v])=>m===3&&v===7,s=>[...s,9,1.5]]);
  kit.studio.inquire("kepler-orbits",
    ["太陽是橢圓的一個焦點。移另一枚焦點釘，用筆尖拉繩調長度。讓彗星每 8 年回歸，近日點速率低於遠日點速率的兩倍。白點是等時取樣。",
     "沿弧移筆尖，兩段繩長的和是 2a。若繩長不變，只移動另一枚釘，週期和兩端速率比各自怎麼變？",
     [["tack",200,120],["string",178,35]],([p,q])=>p+q===8&&q/p<2,s=>s.slice(0,2)]);
  kit.studio.inquire("satellite-orbit",
    ["從地心距離 7000 km 的圓軌道出發，調遠地點到 12100 ± 50 km。滑行抵達後再補速，與當地圓軌道速率差小於 0.005 km/s。",
     "第一次點火決定遠地點。滑行後，綠線預覽第二次點火的結果。兩端地心距離接近時，軌道就接近圓形。",[["kick",353,85],["coast"],["round",317,175]],([p,q,k])=>{
       const {far,error}=flight({prior:[],final:false},p,q);
       return k===1&&near(far,12100,50)&&abs(error)<.005;
     },()=>[.1,.1,0]]);
  kit.studio.inquire("conical-pendulum",
    ["轉動馬達、拖吊椅調繩長。點金圈留下一條軌道，再調出第二條。兩條都要與金圈同高（懸點下 0.8 m），半徑一大一小，分別在 0.6 m 金圈內外。",
     "吊椅要先張開。先轉馬達讓軌道與金圈同高，點金圈拍下留影，再只改繩長。留影不合用時，可重新拍攝。",[["spin",371,45],["swing",233,140],["photo"],["swing",271,140]],([l,w,live,L,W])=>{
       if(live==null)return l===1.2&&w===3.5;
       if(!L||w!==3.5||W!==3.5||min(l,L)<=.8)return false;
       return min(l,L)<1&&max(l,L)>1;
     },([l,w,live,L])=>[min(1.2,max(l,L||0)),4,0]]);
})(window.ProbeLab);
