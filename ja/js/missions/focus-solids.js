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
    for(let i=0;i<=24;i++)box([39+i*17,202.5,53],i%5===0?2:1,1,i%5===0?16:7,i%5===0?"brass":"steel");
    box([124,202.4,40],170,1.2,1.5,"chalk");
    for(const x of [39,209])box([x,202.2,39],2,1.6,12,"chalk");
    // Each inside edge sits on its limit, leaving a truly open interval.
    box([209,64.25,0],7,90.5,104,"smoke");
    box([209,164.75,0],7,76.5,104,"slate");
    for(const z of [-54,54]){
      box([209,111,z],9,184,5,"steel");
      box([209,199,z],29,8,13,"dark");
      rod([209,19,z],[209,13,z],3,"brass");
    }
    for(const y of [19,108,128])box([209,y,0],9,3,106,"brass");
    for(let i=1;i<=10;i++)box([209,203-17*i,57],i%5===0?9:5,1.4,1,"dark");
    for(const y of [109.5,126.5])rod([209,y,57],[229,y,57],1.5,"sun");
    rod([225,109.5,57],[225,126.5,57],1.5,"sun");

    const distance=vx*vy/5,height=vy*10/vx-500/(vx*vx);
    const clear=height>=4.5&&height<=5.5,impact=!clear&&distance>=10;
    const far=Math.min(distance,clear?24:10),retry=k.final&&k.prior.length>0;
    const onScale=r=>r<=24+1e-9;
    const p=(d,x=vx,y=vy,z=0)=>[39+17*d,203-17*(y*d/x-5*(d/x)**2),z];
    const xy=(a,b,c,d)=>[[a,b,0,a,b],[c,b,0,c,b],[c,d,0,c,d],[a,d,0,a,d]];
    // Separate the gold bullseye from the bracket on the measuring rail.
    rod([379,203,0],[379,201.7,0],14,"dark");
    for(const r of [4,8.5,12])hoop([379,201.1,0],r,1.3,r===8.5?"hot":"ceramic",[0,1,0]);
    const left=retry?370.5:379,right=retry?387.5:413,tint=retry?"sun":"ray";
    box([(left+right)/2,202.5,37],right-left+12,1.1,29,"rubber");
    box([(left+right)/2,201.3,41],right-left,2.6,4,tint);
    for(const x of [left,right])box([x,201.3,38],3,2.6,26,tint);

    const unit=Math.hypot(vx,vy),barrel=d=>[39+d*vx/unit,203-d*vy/unit,0];
    box([39,201,0],31,5,34,"dark");
    rod(barrel(0),barrel(26),5.7,"chrome",4.1);
    rod(barrel(24),barrel(28),5.5,"brass");
    for(const z of [-9,9])rod([39,203,z],[39,198,z],6,"slate");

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
      ball([39,198,0],6,"hot");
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
      mark("発射台",[39,196,0],"shoot");
    }
    mark("窓 x=10 m · 4.5–5.5 m",[225,118,57]);
    mark(retry?"的 20 ± 0.5 m":"的 20 m · R₀ 20–22 m",[379,202,0]);
  });

  solid("pendulum",(k,[count,first,second])=>{
    const {rod,box,ball,arrow,path,mark}=k;
    k.view(18,14,[209,126,0],403);
    k.baseplate(240,214,320,108);
    for(const x of [118,362]){
      box([x,210,-17],36,7,48,"dark");
      rod([x,210,-17],[x,18,-17],4,"chrome");
      rod([x,24,-17],[x,34,-17],8,"brass");
      for(const z of [-29,0])rod([x,208,z],[x,204,z],3,"steel");
    }
    rod([110,28,-17],[370,28,-17],4,"steel");
    rod([240,31,-29],[240,31,9],9,"dark");
    rod([240,31,5],[240,31,11],5,"brass");
    const position=a=>[240+134*sin(a),31+134*cos(a),0];
    const bob=position(-.68*cos(tau*count/4));
    path(steps(64,t=>position(1.36*t-.68)),.75,"haze");
    rod([240,31,0],bob,.95,"chalk");
    ball(bob,14.5,"brass");
    for(const z of [-22,22]){
      box([240,183,z],15,47,8,"dark");
      rod([240,165,z],[240,165,.77*z],4.5,"blue");
    }
    box([240,209,0],31,8,55,"slate");
    rod([240,165,-18],[240,165,18],1,"laser");
    if(count%2)arrow([240,129,0],[240+58*sin(tau*count/4),129,0],2,"glow");
    [first,second].forEach((t,i)=>{
      const x=i?329:151;
      box([x,203,32],42,18,28,"slate");
      ball([x,193,32],5,t>=0?"glow":"rubber",2.6,5);
      box([x,203,46],31,6,1.2,"dark");
      if(t>=0){
        box([x,203,57],28,1,20,"chalk");
        for(let i=0;i<5;i++)box([x-9+4*i,202,61],i%2?1:2,.6,6,"dark");
        const dir=t%4===1?1:-1;
        arrow([x-6*dir,202,54],[x+6*dir,202,54],.6,"blue");
      }
    });
    box([188,209,32],23,8,22,"dark");
    rod([188,205,32],[188,201,32],6.5,"laser");
    mark("おもり",bob);mark("支点",[240,31,10]);
    const notch=j=>[75+48*sin(tau*j/4),87-48*cos(tau*j/4),23];
    rod([75,87,-4],[75,87,11],58,"slate");
    k.hoop([75,87,14],48,3,"chrome");
    for(let j=0;j<4;j++){
      const [x,y]=notch(j);
      rod([x,y,11],[x,y,22],7,j===count%4?"brass":"dark");
      arrow(notch(j+.2),notch(j+.65),1.8,"blue");
    }
    rod([75,87,14],notch(count),2,"brass");ball([75,87,14],6,"chrome");
    k.pad("時刻ダイヤル",notch(count),"wind",[[17,29],[133,29],[133,145],[17,145]].map(([x,y])=>[x,y,23,x,y]));
    mark("フォトゲート",[240,165,26],"stamp");mark("記録を消す",[188,201,32],"clear");
    k.atlas?.(0,1,3,4,2);
  });

  solid("photoelectric",(k,[v,mask,pick,guess])=>{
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
    box([372,119,-3],90,201,70,"dark");
    box([372,117,33],83,191,4,"slate");
    box([59,121,-35],14,187,16,"slate");
    box([59,216,-35],36,8,43,"steel");
    for(let j=0;j<3;j++){
      const y=45+57*j,color=["laser","ray","uv"][j],stop=[0,9,15][j];
      const current=stop?Math.max(0,1-v/stop):0;
      const lamp=[76,y-6,40];
      // Clamped lamps illuminate the active surface through a side window.
      rod([59,y-6,-34],[59,y-6,39],5,"steel");
      rod([48,y-6,41],[79,y-6,39],12,"dark");
      rod([76,y-6,39],[89,y-5,34],11,"steel",7);
      rod([89,y-5,34],[91,y-4,33],6,color);
      rod([91,y-4,33],[118,y,0],1.8,color);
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
        rod([123,y,0],[252,y,0],21.5,"slate");
        rod([125,y,0],[132,y,0],22,color);
        if(pick===j)hoop([227,y,0],22,1.8,"chalk",[1,0,0]);
        if(k.phase===0&&seen&&!v)mark(["光電管 A","光電管 B","光電管 C"][j],[172,y,21],"dark"+j);
      }else if(stop){
        // Upper path is the fastest electron. At K = eV it stops at
        // the gate with zero energy and contributes no photocurrent.
        for(const i of [0,1,2]){
          const energy=stop*(1-.35*i),turn=v>=energy;
          const x=119+137*(turn?energy/v:1),h=y-10+10*i;
          rod([119,h,0],[x,h,0],.89,turn?"hot":"glow");
          ball([x,h,0],2.6,turn?"hot":"glow");
          if(turn)k.arrow([x,h+3,0],[x-15,h+3,0],1.2,"hot");
        }
      }
      // After unblinding, show only actual scans on the two memory rails.
      // A light bead means transmitted current, a ring means none.
      // The brass cursor is the student's prediction, never the cutoff itself.
      if(k.final&&j){
        const r=y-28.5,x=q=>119+7.5*q,estimate=Math.max(0,(j===1?30:36)-guess);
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
      const m=seen?"ceramic":"rubber";
      box([372,y+1,38],70,43,6,m);
      ball([344,y+3,42],2.7,color);
      if(seen){
        for(let i=0;i<=8;i++){
          const a=(i-4)*.2;
          rod([372+29*sin(a),y+14-29*cos(a),42],[372+25*sin(a),y+14-25*cos(a),42],.85,"slate");
        }
        const a=1.6*current-.8;
        rod([372,y+14,43],[372+24*sin(a),y+14-24*cos(a),43],1.3,"red");
        ball([372,y+14,43],3.5,"steel");
      }
      path([[286,y,0],[300,y,0],[307,y+8,0],[312,y+11,0],[327,y+11,0]],2,"rubber");
      path([[91,y-8,-18],[91,y-10,-49],[101,y-11,-57],[342,y-11,-57],[354,y,-35]],2.1,"red");
    }
    // A common bias supply, a graduated drum and a synchronized scan switch.
    box([186,202,46],132,35,50,"dark");
    for(let i=0;i<=18;i++){
      const a=4.6*(i/18-.5);
      ball([174+16*sin(a),202-16*cos(a),72],1.4,(mask&(1<<i))?"glow":"steel");
    }
    rod([174,202,68],[174,202,82],12,"chrome");
    const theta=4.6*(v/18-.5);
    rod([174,202,83],[174+10*sin(theta),202-10*cos(theta),83],1.45,"rubber");
    rod([228,201,70],[228,201,77],9,seen?"slate":"mint");
    path([[138,202,70],[131,204,76],[82,206,76],[69,194,44],[81,185,0],[92,181,0]],2.4,"red");
    path([[246,204,51],[291,215,52],[351,212,69],[370,196,60],[370,193,34]],2.5,"rubber");
    if(k.final){
      box([372,193,38],68,15,10,"steel");
      const g=341+62*(guess-13)/18;
      box([g,193,46],7,18,9,"brass");
      k.slide("仕事関数の推定値",[g,193,50],"guess",[[341,193,50,130,37],[403,193,50,418,37]]);
    }else if(k.phase||!seen||v)mark("光電流計",[372,103,45]);
    if(k.phase||!seen||v)mark("3色の光源",[68,39,41]);
    k.slide("逆電圧",[174+16*sin(theta),202-16*cos(theta),83],"bias",steps(36,u=>{
      const a=4.6*(u-.5);
      return [174+16*sin(a),202-16*cos(a),83,48+324*u,207];
    }));
    mark("同時測定",[228,201,77],"scan");
  });

  solid("double-slit",(k,[pitch,shift,b,exposed])=>{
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
      // Constant spacing on each emulsion, with optical falloff toward the edges.
      for(let i=-3;i<=6;i++){
        const center=x(offset+i*period);
        for(const [f,d,m] of [[.7,4,"smoke"],[.47,5,material],[.23,6,"ceramic"],[.11,7,material]]){
          const left=Math.max(49,center-f*10*period),right=Math.min(455,center+f*10*period);
          if(right>left)box([(right+left)/2,y,d],right-left,29,1,m);
        }
      }
      for(let i=0;i<28;i++)for(const s of [-16,16])box([69+13.5*i,y+s,5],6,1.4,1,"steel");
    }
    if(first){
      // A small laser and slit cartridge are parked above the reference.
      rod([102,65,8],[201,65,8],16,"slate");
      for(const pos of [105,112,120,187,192])rod([pos,65,8],[pos+2,65,8],17,"chrome");
      rod([201,65,8],[215,65,8],9,"brass");
      for(const y of [59,71])rod([215,65,8],[272,y,8],1.35,"laser");
      for(const y of [50,65,80])box([272,y,8],6,11,27,"steel");
      for(const y of [59,71])for(const end of [45,65,85])rod([272,y,8],[382,end,8],.8,"laser");
      box([385,65,8],5,56,23,"chalk");
      for(const end of [45,65,85])box([385,end,20],6,4,3,"laser");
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
      box([56,205,23],47,29,30,"rubber");
      rod([56,203,37],[56,203,47],12,exposed?"mint":"red");
      mark("露光",[56,203,48],"print");
    }
    box([251,163,2],410,19,6,"ceramic");
    for(let v=-4;v<=14;v++){
      box([x(v),161,6],1,v%2===0?11:6,2,"dark");
      if(v%2===0)box([x(v),169,6],2,2,2,"brass");
    }
    rod([49,184,18],[453,184,18],3,"chrome");
    box([x(shift+pitch),179,21],40*pitch+9,7,4,"brass");
    for(let i=0;i<3;i++){
      const t=shift+pitch*i;
      const m=!exposed?"brass":(t-1)%3===0?"mint":"red";
      box([x(t),158,17],3,40,3,m);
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
      k.slide("平行移動",[fine,204,34],"register",[[88,204,34,88,204],[408,204,34,408,204]]);
    }
  });
})(window.ProbeLab);
