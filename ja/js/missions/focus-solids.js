/* Instruments where a second view makes an invisible path measurable. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const sin=Math.sin, cos=Math.cos, tau=2*Math.PI;

  solid("projectile",(k,[vx,vy,f])=>{
    const {box,rod,hoop,ball,path,arrow,mark}=k;
    k.view(-22,16,[226,126,0],462);
    k.baseplate(234,204,458,134);
    // The launch point and the zero of the upright ruler share the same
    // ground plane. A metre is 17 units in both views.
    box([243,202.7,52],425,1.3,21,"dark");
    for(let i=0;i<=24;i++){
      box([39+i*17,201.7,53],i%5===0?2.6:1.3,1,i%5===0?16:8,i%5===0?"hot":"chalk");
      if(i<24)box([47.5+i*17,201.7,55],1,1,4,"steel");
    }
    box([124,202.4,40],170,1.2,1.5,"chalk");
    for(const x of [39,209])box([x,202.2,39],2,1.6,12,"chalk");
    // The two inner edges sit exactly on the height limits.
    box([209,64.25,0],7,90.5,104,"smoke");
    box([209,164.75,0],7,76.5,104,"slate");
    for(const z of [-54,54]){
      box([209,111,z],12,184,5,"steel");
      box([209,63,z],8,74,6,"dark");
      box([209,161,z],8,58,6,"dark");
      box([209,199,z],29,8,13,"dark");
      for(const x of [199,219])rod([x,196,z],[x,193,z],3,"chrome");
      rod([209,19,z],[209,13,z],3,"brass");
      for(const y of [22,104,132,192]){
        rod([203,y,z],[215,y,z],2.8,"brass");
        rod([202,y,z],[204,y,z],1.5,"dark");
      }
    }
    for(const y of [19,108,128])box([209,y,0],9,3,106,"brass");
    for(let i=1;i<=10;i++){
      box([209,203-17*i,58],i%5===0?12:7,1.45,1,i%5?"chalk":"sun");
    }
    // A shadow edge keeps the exact opening readable on a white page.
    for(const [z,r,c] of [[55,3.1,"dark"],[58,1.6,"sun"]]){
      for(const y of [109.5,126.5])rod([209,y,z],[229,y,z],r,c);
      rod([225,109.5,z],[225,126.5,z],r,c);
    }

    const {range:distance,h:height,pass:clear}=kit.studio.windowShot(vx,vy);
    const impact=!clear&&distance>=10;
    const far=Math.min(distance,clear?24:10),retry=k.final&&k.prior.length>0;
    const onScale=r=>r<=24+1e-9;
    const p=(d,x=vx,y=vy,z=0)=>[39+17*d,203-17*(y*d/x-5*(d/x)**2),z];
    const xy=(a,b,c,d)=>[[a,b,0,a,b],[c,b,0,c,b],[c,d,0,c,d],[a,d,0,a,d]];
    // Separate the gold bullseye from the bracket on the measuring rail.
    rod([379,203,0],[379,201.7,0],15.5,"rubber");
    for(const sign of [-1,1]){
      box([379+sign*18,202,0],8,1.8,1.8,"chalk");
      box([379,202,sign*18],1.8,1.8,8,"chalk");
    }
    for(const r of [4,8.5,12])hoop([379,201.1,0],r,1.3,r===8.5?"hot":"ceramic",[0,1,0]);
    const left=retry?370.5:379,right=retry?387.5:413,tint=retry?"sun":"ray";
    box([(left+right)/2,202.5,37],right-left+12,1.1,29,"rubber");
    box([(left+right)/2,201.3,41],right-left,2.6,4,tint);
    for(const x of [left,right])box([x,201.3,38],3,2.6,26,tint);

    // The brass quadrant measures the direction of launch. The velocity
    // triangle has its own scale (10 units per m/s), separate from the
    // distance ruler along the near edge (17 units per metre).
    const unit=Math.hypot(vx,vy),angle=Math.atan2(vy,vx);
    const dial=(r,a,z)=>[39+r*cos(a),203-r*sin(a),z];
    const barrel=(r,z=0)=>dial(r,angle,z);
    const quadrant=r=>steps(24,t=>dial(r,t*tau/4,-16));
    k.prism([[39,203],...quadrant(53).map(a=>a.slice(0,2))],-16,4,"dark");
    path(quadrant(53),1.7,"chrome");
    for(let i=0;i<=18;i++){
      const a=i*tau/72;
      rod(dial(51,a,-13),dial(i%3?47:42,a,-13),i%3?.7:1.1,i===9?"sun":"chalk");
    }
    rod(barrel(16,-12),barrel(49,-12),1.6,"hot");
    box([44,201,0],51,5,43,"rubber");
    box([39,198,0],28,5,32,"slate");
    for(const x of [24,64])for(const z of [-16,16])rod([x,199,z],[x,197,z],2.5,"brass");
    rod(barrel(5),barrel(34),7.5,"chrome",5.1);
    for(const [d,r,mat] of [[10,9,"dark"],[14,8,"brass"],[27,6.4,"slate"],[32,7,"brass"]]){
      rod(barrel(d),barrel(d+3.5),r,mat);
    }
    rod(barrel(35.5),barrel(36.2),4.4,"rubber");
    rod([39,198,-11],[39,198,13],8.5,"steel");
    rod([39,198,13],[39,198,17],7,"dark");
    rod([39,198,17],[39,198,19],4.9,"hot");
    // The first throw is a measurement. Show only the chosen components
    // and the protractor until release, never a predicted range or apex.
    if(!retry){
      const [x,y]=[39+10*vx,203-10*vy];
      rod([39,202,-3],[x,202,-3],1.15,"blue");
      for(let i=1;i<=vx;i++)box([39+10*i,201,-3],1.45,2,i%5?5:10,"ray");
      for(let i=0;i<vy;i++){
        const h=203-i*10;
        rod([x,h-1.5,0],[x,h-8.5,0],1.05,"ray");
        if(i%5===0&&i)rod([x-4,h,0],[x+4,h,0],.97,"ray");
      }
      path([[x-8,202,0],[x-8,194,0],[x,194,0]],1.1,"blue");
    }

    // Impact is a fixed contact record, independent of the moving apex
    // control. Only the path beyond a collision is hypothetical.
    function trace(x,y,r,stop,hit,old){
      const at=d=>p(d,x,y,old?-1.8:0),dash=old?"steel":"ray",color=old?"steel":"glow";
      path(steps(40,q=>at(stop*q)),old?1:1.8,color);
      if(hit&&r>10){
        const limit=Math.min(24,r),pieces=Math.ceil((limit-10)*1.16);
        for(let i=0;i<pieces;i++)path(steps(3,q=>at(10+(limit-10)*(i+.2+.56*q)/pieces)),old?1.05:1.65,dash);
        if(onScale(r)){
          const [end,,z]=at(r);
          path([[end-8,200,z],[end,200,z-8],[end+8,200,z],[end,200,z+8],[end-8,200,z]],1.25,dash);
        }
      }
      if(!onScale(r))arrow(at(23.4),at(24),1.5,hit?dash:color);
      if(hit){
        const spot=at(10);
        hoop(spot,8,1.55,old?"red":"laser");
        hoop([205,spot[1],spot[2]],8,1.55,old?"red":"laser",[1,0,0]);
        if(!old)ball(spot,5.5,"laser");
      }else if(onScale(r))ball([at(r)[0],198.2,0],4.8,"ceramic");
    }
    if(retry&&f){
      const [x,y]=k.prior[0];
      trace(x,y,x*y/5,10,true,true);
      const oldHeight=y*10/x-500/(x*x);
      if(!impact||Math.abs(oldHeight-height)>1)mark("試投時 y="+Number(oldHeight.toFixed(2))+" m",p(10,x,y,-1.8));
    }
    if(f||retry){
      trace(vx,vy,distance,far,impact,false);
      const atWall=Number(height.toFixed(Math.abs(Math.abs(height-5)-.5)<.005?3:2)),land=Number(distance.toFixed(2));
      mark(impact?"衝突 y="+atWall+" m":!onScale(distance)?"目盛りの先へ":"着地 x="+land+" m",p(far));
      if(k.tools.has("apex")){
        const high=p(distance/2);
        if(retry&&k.tools.has("aim")){
          // The constrained lift always sits halfway between the launch
          // point and the free landing. Its front post clears the window;
          // a depth pointer links the material slider to the actual arc.
          const x=high[0],y=high[1],z=73;
          const minV=Math.max(8,5*distance/14),maxV=Math.min(14,distance);
          const low=203-17*minV*minV/20,top=203-17*maxV*maxV/20;
          rod([x,202,z],[x,top-4,z],1.4,"steel");
          box([x,201,z],16,3,14,"slate");
          for(const y of [top,low])rod([x-5,y,z],[x+5,y,z],1.8,"uv");
          for(let h=4;h<=9;h++){
            const edge=203-17*h;
            if(edge<low-3&&edge>top+3)rod([x-5,edge,z],[x,edge,z],.85,"chalk");
          }
          box([x,y,z],11,9,10,"violet");
          rod([x,y,z-5],high,1,"uv");
          ball(high,4.3,"hot");
          k.slide("飛距離を保って頂点を調整",[x,y,z],"apex",[[x,top,z,x,top],[x,low,z,x,low]]);
        }else{
          // The first saved version of the inquiry had a free 2-D apex.
          ball(high,4,"hot");
          k.pad("最高点",high,"apex",xy(141,33,243,169));
        }
      }
    }
    if(k.tools.has("aim")){
      const tip=[39+10*vx,203-10*vy,0];
      arrow([39,203,0],tip,2.4,"ray");
      ball([39,198,19],3.6,"hot");
      if(retry){
        // Calibrate the pickup along the measured velocity vector. The
        // input coordinates stay in the original 480 × 240 frame.
        const lo=Math.max(5/vx,8/vy,Math.sqrt(12/distance));
        const hi=Math.min(14/vx,14/vy,Math.sqrt(24/distance));
        const edge=q=>[39+10*vx*q,203-10*vy*q,0];
        const stop=q=>{const a=edge(q);return [...a,a[0],a[1]];};
        const a=edge(lo),b=edge(hi);
        if(hi-lo>1e-8)rod([a[0],a[1],-6],[b[0],b[1],-6],2.3,"steel");
        for(const [x,y] of [a,b]){
          const dx=6*vy/unit,dy=6*vx/unit;
          rod([x-dx,y-dy,-6],[x+dx,y+dy,-6],1.9,"sun");
        }
        rod([tip[0],tip[1],-6],tip,2.6,"brass");
        ball(tip,4.8,"mint");
        k.slide("方向を保って速さを調整",tip,"aim",[stop(lo),stop(hi)]);
      }else k.pad("初速度ベクトル",tip,"aim",xy(89,63,179,163));
      mark("発射台",[39,198,20],"shoot");
    }
    mark("窓 x=10 m · 4.5–5.5 m",retry?[209,118,-54]:[225,118,57]);
    mark(retry?"的 20 ± 0.5 m":"的 20 m · R₀ 20–22 m",[379,202,0]);
  });

  solid("pendulum",(k,[count,first,second,gap=1,mode=0,start=-1])=>{
    const {rod,box,ball,arrow,path,mark,hoop}=k;
    const live=k.final&&mode>=0;
    k.view(16,12,[live?239:206,live?134:121,0],live?480:410);
    k.baseplate(240,214,320,108);
    // A common rear frame holds the quarter-turn escapement clear of
    // the pendulum. The suspension point and the sensor share x and z.
    for(const x of [118,362]){
      box([x,210,-17],36,7,48,"dark");
      rod([x,210,-17],[x,18,-17],4.2,"chrome");
      rod([x,199,-17],[x,207,-17],8.8,"steel");
      rod([x,23,-17],[x,35,-17],8.6,"brass");
      rod([x,15,-17],[x,21,-17],5.4,"dark");
      for(const dx of [-12,12])rod([x+dx,208,-28],[x+dx,204,-28],2.6,"chrome");
    }
    rod([108,28,-17],[372,28,-17],4.6,"steel");
    box([240,29,-17],28,20,18,"dark");
    rod([240,31,-28],[240,31,10],10.5,"chrome");
    hoop([240,31,9],9,1.5,"brass");
    rod([240,31,9],[240,31,12],5.8,"brass");
    box([240,31,12],7,1.8,1,"rubber",-.65);
    if(live&&start<0)count=k.prior[0][2];
    const angle=-.68*cos(tau*count/4);
    const position=(a,r=134)=>[240+r*sin(a),31+r*cos(a),0];
    const bob=position(angle),crossing=count%2===1;
    // The bail is outside the sphere. String length is measured to the
    // centre of mass, including the portion taken up by the fitting.
    path(steps(64,t=>position(1.36*t-.68)),.86,"haze");
    // Braided cord with a light strand along the front edge. Both follow
    // the same radius; the bob's suspension and centre stay unchanged.
    rod([240,31,0],position(angle,115),1.8,"slate");
    const strand=position(angle,115);strand[2]=1.55;
    rod([240,31,1.55],strand,.79,"chalk");
    rod(position(angle,113),position(angle,123),3.2,"dark",6);
    ball(bob,14.5,"brass");
    hoop(bob,14.25,1,"copper",[sin(angle),cos(angle),0]);
    for(const z of [-24,24]){
      box([240,184,z],17,45,8,"dark");
      box([240,185,z],10,30,9,"slate");
      rod([240,165,z],[240,165,.72*z],5.3,"chrome");
      rod([240,165,.72*z],[240,165,.68*z],3.5,"laser");
      // An interrupted beam cannot pass through the brass bob.
      rod([240,165,.68*z],[240,165,crossing?Math.sign(z)*14:0],1.1,"laser");
    }
    box([240,209,0],35,9,61,"dark");
    box([240,205,0],26,3,42,"steel");
    ball([240,184,29],4.6,crossing?"glow":"rubber",4.6,2.3);
    if(crossing)arrow([240,129,0],[240+58*sin(tau*count/4),129,0],2.2,"glow");
    [first,second].forEach((t,i)=>{
      const x=i?332:145,d=i?1:-1;
      const present=t>=0&&(!live||t%2===1),dir=t%4===1?1:-1;
      path([[240+15*d,209,11],[240+26*d,210,11],[240+39*d,209,3],[x,210,5],[x,206,20]],1.8,"rubber");
      box([x,202,31],53,22,32,"dark");
      box([x,202,47],47,15,3,"slate");
      box([x,192,32],45,4,10,"rubber");
      ball([x-16,202,49],3.1,present?"glow":"rubber",3.1,1.8);
      // One/two small stripes identify the printer. A large punched
      // arrow on the upright ticket records the actual crossing direction.
      for(let j=0;j<=i;j++)box([x+9+j*5,202,49],2.7,9,1.5,"ceramic");
      if(present){
        box([x,177,32],41,34,2,"chalk");
        box([x,163,33.4],41,4,.8,"blue");
        arrow([x-15*dir,176,35],[x+15*dir,176,35],2.85,"rubber");
        for(let j=0;j<4;j++)box([x-12+8*j,187,33.4],5,3,.9,j===t%4?"blue":"steel");
      }
    });
    if(!live||k.atlas){
      box([188,207,32],24,12,24,"dark");
      rod([188,202,32],[188,199,32],9,"chrome");
      rod([188,199,32],[188,196,32],7.3,"red");
    }
    mark("おもり",bob);mark("支点",[240,31,10]);
    const notch=(j,r=48,z=23)=>[75+r*sin(tau*j/4),87-r*cos(tau*j/4),z];
    rod([118,78,-17],[118,96,-17],7.7,"brass");
    rod([75,87,-17],[118,87,-17],5,"steel");
    rod([75,87,-20],[75,87,2],13,"chrome");
    rod([75,87,-4],[75,87,11],59,"dark");
    rod([75,87,10],[75,87,13],56,"slate");
    hoop([75,87,14],57,2.3,"chrome");
    hoop([75,87,13],31,1.4,"dark");
    if(live){
      const origin=k.prior[0][2],X=i=>40+25*i,Y=i=>221+12*cos(tau*(origin+i)/4);
      box([240,221,74],435,40,8,"slate");
      for(const x of [115,365])rod([x,213,49],[x,221,75],4,"chrome");
      for(let i=0;i<=16;i++){
        ball([X(i),Y(i),79],3.5,"chalk");
        if(i){
          const crossing=i-i%2;
          const hue=start<0?null:crossing===start?"sun":crossing===start+gap?"violet":null;
          rod([X(i-1),Y(i-1),79],[X(i),Y(i),79],hue?2.1:1,hue||"steel");
        }
      }
      const slot=Math.max(0,start);
      for(let i of [slot,slot+gap]){
        box([X(i),221,84],13,41,3,"glass");
        for(const s of [-1,1])box([X(i)+s*7,221,86],2,41,2,i===slot?"brass":"violet");
        ball([X(i),Y(i),88],4.6,i===slot?"sun":"violet");
        if(i===slot||start>=0){
          const grip=[X(i),i===slot?202:240,93];
          box([grip[0],grip[1],87],18,9,7,"steel");
          ball(grip,6,i===slot?"sun":"violet");
        }
      }
      for(let j=1;j<=8;j++)ball(notch(j/2,48,16),5,j===gap?"hot":"steel");
      const at=notch(gap/2);
      rod([75,87,15],at,2.7,"brass");ball(at,7,"sun");
      k.pad("時刻ダイヤル",at,"gap",[[17,29],[133,29],[133,145],[17,145]].map(([x,y])=>[x,y,23,x,y]));
      k.slide("フォトゲート",[X(slot),202,93],"reader",[[40,202,93,40,182],[240,202,93,240,182]]);
      if(k.atlas)mark("記録を消す",[188,196,32]);
      if(start>=0)k.slide("フィルム上の第2ヘッドを移動",[X(slot+gap),240,93],"exposure",
        Array.from({length:8},(_,i)=>[X(slot+i+1),240,93,X(slot+i+1),226]));
      k.atlas?.(0,1,3,4,2);
      return;
    }
    for(let j=0;j<4;j++){
      const [x,y]=notch(j);
      rod([x,y,13],[x,y,18],8.4,"steel");
      rod([x,y,17],[x,y,22],6.8,j===count%4?"brass":"dark");
      for(let i=1;i<=3;i++){
        const q=j+i/4;
        rod(notch(q,50,14),notch(q,i===2?56:54,14),1.1,"chalk");
      }
      path(steps(8,t=>notch(j+.17+.41*t,43,15)),1.35,"ray");
      arrow(notch(j+.55,43,15),notch(j+.78,43,15),1.99,"ray");
    }
    rod([75,87,15],notch(count),2.65,"brass");
    ball([75,87,15],8,"dark");
    ball([75,87,22],4.3,"chrome");
    ball(notch(count),5.3,"hot",5.3,3);
    k.pad("時刻ダイヤル",notch(count),"wind",[[17,29],[133,29],[133,145],[17,145]].map(([x,y])=>[x,y,23,x,y]));
    mark("フォトゲート",[240,165,26],"stamp");mark("記録を消す",[188,196,32],"clear");
    k.atlas?.(0,1,3,4,2);
  });

  function contactInstrument(k,state){
    const {rod,box,hoop,ball,path,mark}=k,{rows,ready}=kit.studio.contactPair(state);
    k.view(-11,11,[239,117,9],458);
    k.baseplate(238,221,445,165);
    box([231,113,-30],403,199,45,"dark");
    const meter=(x,y,value)=>{
      rod([x,y,-6],[x,y,13],21,"slate");
      rod([x,y,13],[x,y,15],18,"dark");
      hoop([x,y,15],19,1.6,"chrome");
      for(let j=0;j<=4;j++){
        const a=tau*j/8;
        rod([x-16*cos(a),y-16*sin(a),16],[x-12*cos(a),y-12*sin(a),16],1.2,"ceramic");
      }
      if(value!==null){
        const a=tau*value/200;
        rod([x,y+3,17],[x-15*cos(a),y+3-15*sin(a),17],1.7,"hot");
        ball([x,y+3,18],2.8,"brass");
        ball([x,y+12,17],3,value>0?"glow":"sun");
      }else box([x,y+4,17],10,2,2,"steel");
    };
    for(const [j,{q,low,high,current,ok}] of rows.entries()){
      const y=49+57*j,c=["ray","uv","sun"][j],X=n=>132+10*n;
      box([226,y,-5],382,54,6,"slate");
      box([212,y,1],192,46,8,"dark");
      rod([43,y,15],[106,y,15],14,"glass");
      for(const x of [49,98]){
        rod([x-5,y,15],[x+5,y,15],15,"steel");
        hoop([x,y,15],15,1.4,"brass",[1,0,0]);
        rod([x,y,0],[x,y,10],6,"dark");
      }
      // Visible even without colour. One to three grooves identify the source.
      for(let a=0;a<=j;a++)hoop([60+6*a,y,15],14.5,1.35,c,[1,0,0]);
      rod([55,y,15],[93,y,15],j===2&&!state[9]?2.7:4.5,c);
      path([[98,y,16],[108,y,16],[115,y+16,16],[124,y+16,16]],1.6,"rubber");
      rod([125,y+16,15],[320,y+16,15],1.4,"chrome");
      for(let i=0;i<=18;i++){
        const a=current(i),x=X(i);
        box([x,y+18,16],1,i%3?4:7,2,"steel");
        if(a==null)continue;
        if(a>0){
          rod([x,y+13,14],[x,y+13-.25*a,14],1.3,c);
          ball([x,y+13-.25*a,14],3.2,c);
        }else hoop([x,y+13,14],3.1,1.3,"mint");
      }
      const u=X(q-.5);
      for(const x of [u-5,u+5]){
        rod([x,y-18,18],[x,y-8,18],2,"brass");
        rod([x,y-8,18],[x,y-4,18],2,"chrome",.6);
      }
      box([u,y-18,18],21,8,9,"brass");
      ball([u,y-18,24],3.5,ok?"glow":"slate");
      if(j===2)k.slide("D の阻止電圧を予測",[u,y-18,24],"forecast",[[137,y-18,24,237,195],[307,y-18,24,407,195]]);
      else k.slide(j?"C の二接点":"B の二接点",[u,y-18,24],j?"pairC":"pairB",[[137,y-18,24,113.5,21+70*j],[307,y-18,24,334.5,21+70*j]]);
      meter(344,y,low);meter(393,y,high);
    }
    box([230,201,40],377,34,66,"rubber");
    box([147,201,75],186,22,4,"slate");
    rod([79,201,79],[222,201,79],3.2,"chrome");
    for(const [j,x] of [134,197].entries()){
      box([x,201,79],17,23,6,"brass");
      ball([x,201,84],4,rows.slice(0,2).every(a=>(j?a.high:a.low)!=null)?"glow":"dark");
    }
    box([79,201,81],18,27,13,"blue");
    ball([79,201,91],8,"steel");
    k.slide("レバーを二段引く",[79,201,91],"rock",[[79,201,91,36,203],[223,201,91,180,203]]);
    for(const x of [271,305])rod([x,201,75],[x,201,83],6,x===271?"red":"dark");
    path([[271,201,83],[277,215,89],[297,215,89],[305,201,83]],2.8,"red");
    rod([376,201,71],[376,201,81],14,"steel");
    rod([376,201,81],[376,201,state[9]?83:88],10,ready?"mint":"rubber");
    if(ready)mark("D を検証",[376,201,89],"flash");
  }
  solid("photoelectric",(k,state)=>{
    if(state.length>4)return contactInstrument(k,state);
    const [v,mask,pick,guess]=state;
    const {box,rod,hoop,ball,path,mark}=k;
    const seen=!!(mask&(1<<v)),opaque=k.phase===0||!seen;
    k.view(21,11,[228,116,1],427);
    k.baseplate(230,221,416,162);
    // Three isolated channels. A shutter blocks sight of emitted electrons
    // until the student has excluded the retarding field as the sole cause.
    for(const x of [91,284]){
      box([x,217,-7],39,9,81,"dark");
      box([x,119,-20],17,194,18,"steel");
      rod([x,216,20],[x,211,20],4,"brass");
    }
    // A bank of three independent meters. The panel has separate black
    // inputs from the collectors and a common return to the bias supply.
    box([372,119,-3],90,201,70,"dark");
    box([372,117,33],83,192,4,"slate");
    for(const x of [336,408])for(const y of [27,210]){
      rod([x,y,35],[x,y,37],2.2,"steel");
      box([x,y,37],2.7,.8,.9,"dark",.7);
    }
    for(const y of [37,94,151,205]){
      box([415,y,-3],5,6,51,"rubber");
    }
    box([59,121,-35],14,187,16,"slate");
    box([59,216,-35],36,8,43,"steel");
    // The red bus joins the emitting electrodes. Retarding voltage puts
    // the collectors at a lower potential, independent of lamp colour.
    rod([91,39,-40],[91,185,-40],2.4,"red");
    const caps=(x,y,z,mat)=>{
      rod([x,y,z],[x,y,z+2],5.3,"steel");
      rod([x,y,z+2],[x,y,z+6],3.4,mat);
    };
    const {photoEnergies,photoStop,photoSample,photocurrent}=kit.studio;
    for(let j=0;j<3;j++){
      const y=45+57*j,color=["laser","ray","uv"][j],stop=photoStop(j);
      const current=photocurrent(j,v)/100;
      // Each clamp holds a cylindrical illuminator above a quartz window.
      rod([59,y-6,-34],[59,y-6,39],5,"steel");
      rod([59,y-6,-24],[59,y-6,-14],7.5,"brass");
      rod([42,y-6,41],[79,y-6,39],12,"dark");
      for(const x of [44,49,68,75]){
        rod([x,y-6,41-(x-42)/18.5],[x+2,y-6,41-(x-40)/18.5],12.4,x===68?"brass":"slate");
      }
      rod([76,y-6,39],[89,y-5,34],11,"steel",7);
      rod([89,y-5,34],[91,y-4,33],6,color);
      rod([91,y-4,33],[118,y,0],1.8,color);
      rod([96,y-3,27],[110,y-1,10],4.1,"haze",6.8);
      ball([112,y-1,8],3,color);
      for(const x of [91,284]){
        rod([x-6,y,0],[x+6,y,0],24,"steel");
        rod([x-9,y,0],[x+9,y,0],19,"dark");
        rod([x,y,0],[x===91?118:257,y,0],4,"steel");
      }
      rod([114,y,0],[118,y,0],16,"chrome");
      rod([257,y,0],[262,y,0],16,"brass");
      rod([96,y,0],[279,y,0],20,"glass");
      for(const x of [106,268])hoop([x,y,0],20,1.7,"brass",[1,0,0]);
      if(opaque){
        // All shutters close together. The chopper never reveals which
        // of three equal zero readings is due to an absent emitter.
        rod([123,y,0],[252,y,0],21.5,"slate");
        for(const x of [125,243]){
          rod([x,y,0],[x+6,y,0],21.9,x===125?color:"dark");
        }
        // An opaque sliding sleeve, not an empty or inactive tube. Closed
        // hardware is identical on all three channels before observation.
        for(const x of [135,239])hoop([x,y,0],21.7,1.4,"steel",[1,0,0]);
        for(const dy of [-11,11])rod([135,y+dy,18.5],[239,y+dy,18.5],1.3,"steel");
        box([191,y,22],36,14,3,"dark");
        for(let n=0;n<3;n++)box([183+8*n,y,24],3,10,1.5,"steel",.28);
        if(pick===j)hoop([227,y,0],22,1.8,"chalk",[1,0,0]);
        if(k.phase===0&&seen&&!v)mark(["光電管 A","光電管 B","光電管 C"][j],[172,y,21],"dark"+j);
      }else if(stop){
        // The uppermost ray has the maximum normal kinetic energy.
        // At equality the marker touches the plate at zero speed. A return
        // arrow on the same horizontal line is visible on a paused display.
        for(let i=0;i<5;i++){
          const energy=photoSample(j,i),turn=v>=energy;
          const x=119+137*(turn?energy/v:1),h=y-12+6*i;
          rod([119,h,0],[x,h,0],.86,turn?"brass":"glow");
          if(turn)k.arrow([x,h,0],[Math.max(119,x-16),h,0],1.13,"sun");
          ball([x,h,0],2.15,turn?"hot":"glow");
        }
      }
      // After unblinding, show only actual scans on the two memory rails.
      // A light bead means transmitted current, a ring means none.
      // The brass cursor is the student's prediction, never the cutoff itself.
      if(k.final&&j){
        const r=y-28.5,x=q=>119+7.5*q,estimate=Math.max(0,photoEnergies[j]-guess);
        box([186.5,r,10],162,10,9,"dark");
        for(let q=0;q<=18;q++)if(mask&(1<<q)){
          if(q<stop)ball([x(q),r,16],2.8,"glow");
          else hoop([x(q),r,16],2.4,.8,"ceramic",[0,0,1]);
        }
        if(estimate<=18){
          box([x(estimate),r-4.4,17],6,2,5,"brass");
          box([x(estimate),r+4.4,17],6,2,5,"brass");
        }else k.arrow([255,r,16],[266,r,16],1.5,"brass");
      }
      box([372,y+1,37],76,49,5,"rubber");
      box([372,y+1,40],70,43,4,seen?"ceramic":"dark");
      ball([344,y+3,43],3,color);
      if(seen){
        // Ten equal divisions cover the full 0–100 nA scale on every meter.
        const face=(a,r)=>[372+r*sin(a),y+14-r*cos(a),42.6];
        path(steps(32,q=>face((q-.5)*1.6,30)),.71,"slate");
        for(let i=0;i<=10;i++){
          const a=(i-5)*.16;
          rod(face(a,30),face(a,i%5?26.8:24),i%5?.69:.96,"dark");
        }
        const a=1.6*current-.8;
        rod([372,y+14,44],[372+25*sin(a),y+14-25*cos(a),44],1.22,"red",.86);
        ball([372,y+14,44],3.65,"slate",3.65,1.8);
        rod([372,y+14,45],[372,y+14,47],1.9,"brass");
      }else{
        box([372,y,42.7],12,2,.8,"steel");
      }
      rod([326,y+11,0],[320,y+11,0],5.6,"chrome");
      rod([324,y+11,0],[320,y+11,0],3.9,"rubber");
      path([[286,y,0],[300,y,0],[307,y+8,0],[312,y+11,0],[325,y+11,0]],2.35,"rubber");
      path([[91,y,-20],[91,y,-40]],2.3,"red");
    }
    // Separate terminals put the emitter at the higher potential. The
    // return lead reaches the bottom edge, clear of the work-function rail.
    box([186,202,46],132,35,50,"dark");
    box([186,202,71],129,32,2,"slate");
    for(let i=0;i<=18;i++){
      const a=4.6*(i/18-.5);
      ball([174+16*sin(a),202-16*cos(a),73],1.35,(mask&(1<<i))?"glow":"ceramic");
    }
    rod([174,202,72],[174,202,78],13,"rubber");
    rod([174,202,78],[174,202,82],11.7,"chrome");
    const theta=4.6*(v/18-.5);
    rod([174,202,83],[174+10*sin(theta),202-10*cos(theta),83],1.48,"rubber");
    rod([228,201,71],[228,201,75],11.5,"dark");
    rod([228,201,74],[228,201,77],9,seen?"slate":"mint");
    caps(133,202,71,"red");caps(202,202,71,"rubber");
    for(const x of [133,202])box([x,192,72.7],7,1.6,1,"ceramic");
    box([133,192,72.7],1.6,7,1,"ceramic");
    caps(372,210,35,"rubber");
    path([[133,202,77],[128,204,81],[99,208,76],[76,203,51],[78,200,-24],[86,196,-39],[91,185,-40]],2.5,"red");
    path([[202,202,77],[205,210,83],[231,216,83],[291,217,66],[346,217,57],[370,214,53],[372,210,41]],2.5,"rubber");
    if(k.final){
      box([372,193,38],68,15,9,"dark");
      for(let i=0;i<=18;i++)box([341+62*i/18,190,43],1,i%3===0?6:3,1,"ceramic");
      const g=341+62*(guess-13)/18;
      box([g,194,46],7,14,9,"brass");
      box([g,193,50],1.55,12,1.6,"rubber");
      k.slide("仕事関数の推定値",[g,193,50],"guess",[[341,193,50,130,37],[403,193,50,418,37]]);
    }else if(k.phase||!seen||v)mark("光電流計",[372,103,45]);
    if(k.phase||!seen||v)mark("3色の光源",[68,39,41]);
    k.slide("逆電圧",[174+16*sin(theta),202-16*cos(theta),83],"bias",steps(36,u=>{
      const a=4.6*(u-.5);
      return [174+16*sin(a),202-16*cos(a),83,48+324*u,207];
    }));
    mark("同時測定",[228,201,77],"scan");
  });

  solid("double-slit",(k,[pitch,shift,b,exposed,cursor,down])=>{
    const roller=k.final&&cursor!=null;
    const {box,rod,ball,mark}=k, first=k.phase===0;
    k.view(13,10,[238,127,0],464);
    k.baseplate(238,222,446,124);
    // Darkroom comparator. The teeth move on the same ruler in both views.
    const x=v=>138+20*v;
    for(const i of [62,424]){
      box([i,194,-9],18,51,25,"steel");
      box([i,214,-10],44,10,75,"dark");
    }
    box([240,106,-14],430,175,21,"steel");
    box([240,106,-3],425,168,6,"dark");
    for(const i of [35,444])for(const y of [30,180])rod([i,y,-1],[i,y,3],3.2,"brass");
    function film(y,period,offset,material,sealed=false){
      box([252,y,1],412,40,4,"rubber");
      if(sealed){
        box([252,y,6],406,32,5,"slate");
        for(const i of [67,437])box([i,y,10],4,24,4,"chrome");
        return;
      }
      // Use the same small-angle irradiance as the measuring view.
      // Samples line up exactly with 0, A, B and the midpoint minima:
      // one-eighth millimetre per strip, including the two cut edges.
      // Transfer to the display only once, after linear-light mixing.
      const peak={sun:[255,196,70],ray:[80,185,255],glow:[76,247,186]}[material];
      const dark=[6,14,25];
      const linear=b=>{const s=b/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;};
      const encoded=s=>Math.round(255*(s<.0031308?12.92*s:1.055*s**(1/2.4)-.055));
      const colors=Array.from({length:4*period+1},(_,i)=>{
        const intensity=cos(Math.PI*i/(8*period))**2;
        return peak.reduce((rgb,v,j)=>256*rgb+encoded(linear(v)*intensity+linear(dark[j])*(1-intensity)),0);
      });
      const pixels=Array.from({length:164},(_,i)=>{
        const phase=Math.abs(i-36-8*offset)%(8*period);
        return colors[Math.min(phase,8*period-phase)];
      });
      k.lightStrip([251.75,y,4.5],410,28,pixels);
      // Registration holes and clear stock edges do not carry intensity.
      for(const s of [-16,16]){
        box([252,y+s,4],406,1.7,1.6,"slate");
        for(let i=0;i<26;i++)box([62+15.2*i,y+s,5],5,1.7,1,"dark");
      }
    }
    if(first){
      // A small laser and slit cartridge are parked above the reference.
      for(const x of [130,175]){
        box([x,65,1],13,46,12,"slate");
        for(const y of [45,85])rod([x,y,6],[x,y,10],2.9,"brass");
      }
      rod([102,65,12],[201,65,12],16,"slate");
      for(const pos of [105,112,120,187,192])rod([pos,65,12],[pos+2,65,12],17,"chrome");
      rod([201,65,12],[215,65,8],9,"brass");
      for(const y of [59,71])rod([215,65,8],[272,y,8],1.55,"sun");
      for(const y of [50,65,80])box([272,y,8],6,11,27,"steel");
      for(const y of [59,71])for(const end of [45,65,85])rod([272,y,8],[382,end,8],1.05,"sun");
      box([385,65,8],5,56,23,"chalk");
      for(const end of [45,65,85])box([385,end,20],6,4,3,"sun");
      film(129,6,0,"sun");
      mark("基準フィルム R",[76,129,9]);
    }else if(!k.final){
      film(68,6,0,"sun");
      film(129,b?6:3,b?2:0,"ray");
      rod([39,92,4],[39,92,22],13,"brass");
      rod([39,92,22],[39,92,25],10,b?"blue":"hot");
      mark("フィルム "+(b?"B":"A"),[39,92,24],"swap");
      mark("基準フィルム R",[393,68,10]);
    }else{
      film(48,3,0,"sun");film(89,6,2,"ray");
      film(130,3,1,"glow",!exposed);
      mark("A",[66,48,8]);mark("B",[435,89,8]);
      if(!roller){
        box([56,205,23],47,29,30,"rubber");
        rod([56,203,37],[56,203,47],12,exposed?"mint":"red");
        mark("露光",[56,203,48],"print");
      }
    }
    box([251,163,2],410,19,6,"ceramic");
    for(let v=-4;v<=14;v++){
      if(v<14)box([x(v+.5),159,6],.8,3,2,"slate");
      box([x(v),161,6],1,v%2===0?11:6,2,"dark");
      if(v%2===0)box([x(v),169,6],2,2,2,"brass");
    }
    if(roller){
      // The cutter follows the pressure stroke. Hinged pointers remain at
      // both extremes even if the carriage reverses before it is lifted.
      const right=shift+2*pitch,h=down?130:205,bx=x(cursor);
      // The alignment datum has to survive the change of tools. A zero
      // and a double stroke are readable without distinguishing the hues.
      box([x(0),161,8],2.7,16,2,"red");
      for(const s of [-1,1])box([x(0)+s*3,163,8],1,9,2,"dark");
      k.hoop([x(0),175,9],3.4,1.15,"sun");
      box([238,205,15],378,20,16,"slate");
      rod([55,205,24],[422,205,24],3.1,"chrome");
      for(let j=-4;j<=14;j++)box([x(j),198,26],1.6,j%2?4:8,2,"chalk");
      for(const end of [58,418]){
        box([end,205,26],12,25,11,"rubber");
        rod([end,205,31],[end,205,34],3,"brass");
      }
      if(down||exposed){
        box([x(shift+pitch),181,18],40*pitch+2,5,6,"sun");
        for(const d of [shift,right]){
          const dark=Math.abs(Math.cos(Math.PI*(d-1)/3))<1e-7;
          const color=exposed?dark?"mint":"red":"brass";
          box([x(d),155,17],2.3,52,3,color);
          k.prism([[x(d)-6,144],[x(d),132],[x(d)+6,144]],17,3,color);
        }
        if(exposed)k.hoop([x(shift+pitch),130,17],6,1.3,"chalk");
      }
      box([bx,205,37],20,21,9,"brass");
      rod([bx,205,43],[bx,h,43],2,"steel");
      rod([bx-10,h,38],[bx+10,h,38],8,"rubber");
      for(const i of [-1,1])rod([bx+10*i,h,38],[bx+12*i,h,38],9,"chrome");
      box([bx,h,46],14,10,6,down?"mint":"sun");
      k.pad("現像ローラー",[bx,h,49],"roller",[[58,130,49,58,124],[418,130,49,418,124],[418,205,49,418,207],[58,205,49,58,207]]);
      return;
    }
    // Fixed zero and slider bearings stay on the board when the
    // photographic pair or the moving three-tooth mask changes.
    for(const sign of [-1,1]){
      const u=sign<0?51:452;
      box([u,184,8],12,19,27,"steel");
      rod([u,184,21],[u,184,25],3.6,"brass");
    }
    box([x(0),162,7],2.8,18,2,"red");
    rod([49,184,18],[453,184,18],3,"chrome");
    box([x(shift+pitch),179,21],40*pitch+9,7,4,"brass");
    for(let i=0;i<3;i++){
      const t=shift+pitch*i;
      const m=!exposed?"brass":(t-1)%3===0?"mint":"red";
      box([x(t),158,17],3,40,3,m);
      box([x(t),181,17],12,12,9,"steel");
      rod([x(t),181,21],[x(t),181,24],3.1,"dark");
      k.hoop([x(t),130,17],9,2.1,m);
    }
    if(first||k.final){
      const end=x(shift+2*pitch),stop=p=>[x(shift+2*p),130,18,x(shift+2*p),102];
      k.hoop([end,130,18],12,2.1,"blue");
      for(const d of [-1,1])box([end+d*14,130,18],7,2,2,"chrome");
      k.slide("歯のピッチ",[end,130,18],"spacing",[stop(1.5),stop(6.5)]);
    }
    if(!first){
      const fine=248+64*shift;
      box([248,204,18],336,18,20,"slate");
      rod([88,204,30],[408,204,30],3,"chrome");
      for(let i=-10;i<=10;i++)box([248+16*i,200,32],1.3,i%4?6:11,2,"chalk");
      box([fine,204,33],14,13,17,"mint");
      k.path([[x(shift),184,21],[x(shift),191,34],[fine,191,34],[fine,204,34]],1.6,"brass");
      k.slide("平行移動",[fine,204,34],k.final?"register":"offset",[[88,204,34,88,204],[408,204,34,408,204]]);
    }
  });
})(window.ProbeLab);
