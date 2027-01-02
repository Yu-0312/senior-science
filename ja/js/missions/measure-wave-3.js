/* Geometrical and wave optics. Real rays are drawn through the optics.
   Virtual continuations use individual dashes. Local readout enlargements
   have their own scales and never move the physical input stops. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {pi,tau,rad,range,sample,mix,blend,limit,polar,flat,pin,axle,foot,ruler,arc,dial,film,bath,jar,thermo}=kit.measureWaveTools;
  function rail(k,Y,z=0,x=240,w=392){
    for(const s of [-1,1]){
      k.box([x,Y+5,z+16*s],w,9,9,"steel");
      for(const a of [-1,1])k.box([x+a*(w/2-26),Y+(221-Y)/2,z+16*s],17,221-Y,14,"slate");
    }
  }
  function mount(k,x,y,z=0,bottom=190,w=27){
    k.box([x,bottom-5,z],w,9,46,"slate");
    k.rod([x,bottom-9,z],[x,y,z],3.8,"steel");
    k.rod([x,y+6,z],[x,y-4,z],6,"brass");
  }
  function lens(k,[x,y,z],r,power,frame="chrome"){
    const profile=[],a=Math.abs(power);
    const sag=u=>power>0?1.4+a*(1-u*u):1.4+a*u*u;
    for(let j=0;j<=10;j++)profile.push([r*j/10,-sag(j/10)]);
    for(let j=10;j>=0;j--)profile.push([r*j/10,sag(j/10)]);
    k.lathe([x,y,z],profile,"glass",[1,0,0]);
    k.hoop([x,y,z],r,2.45,frame,[1,0,0]);
  }
  function card(k,x,y,h,w=52,z=0,mat="haze"){
    k.box([x,y,z],4,h,w,mat);
    for(const s of [-1,1]){
      k.box([x,y+s*h/2,z],7,4,w+5,"steel");
      k.box([x,y,z+s*w/2],6,h,3,"slate");
    }
  }
  function broken(k,a,b,mat="steel",r=1.3){
    const n=Math.max(2,Math.round(Math.hypot(...a.map((v,i)=>v-b[i]))/14));
    for(let j=0;j<n;j++)k.rod(blend(a,b,j/n),blend(a,b,(j+.58)/n),r,mat);
  }
  function pulse(k,path,t,mat="sun",thickness=1.7){
    k.path(path,thickness,mat);
    const lengths=path.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-path[i][j])));
    let d=t*lengths.reduce((a,b)=>a+b,0);
    for(const [i,h] of lengths.entries()){
      if((d<=h||i===lengths.length-1)&&h>0){k.ball(blend(path[i],path[i+1],limit(d/h)),3.4,mat);break;}
      d-=h;
    }
  }
  function emitter(k,x,y,z,on,c="laser",label="光源を点灯"){
    k.rod([x-32,y,z],[x-10,y,z],12,"slate");
    k.rod([x-10,y,z],[x,y,z],12,"brass",7);
    k.rod([x,y,z],[x+2,y,z],6,on?c:"glass");
    k.box([x-23,y-12,z],11,8,14,on?"mint":"hot");
    k.mark(label,[x-23,y-16,z],"read");
  }
  // Intensity percentages are linear. Encode for the unlit sRGB display
  // only after interpolation, including values below the sRGB knee.
  function encode(p){
    const f=limit(p/100);
    return Math.round(255*(f<=.0031308?12.92*f:1.055*f**(1/2.4)-.055));
  }
  const pixel=(r,g,b)=>(encode(r)<<16)+(encode(g)<<8)+encode(b);
  const colour=(...channels)=>"#"+pixel(...channels).toString(16).padStart(6,"0");

  solid("measure-mirror",(k,q)=>{
    k.view(-12,15,[238,122,0],461);
    k.baseplate(240,222,432,134);
    const ref=q.reference,x=240,y=108,s=12,h=19,p=q.x*s;
    const at=d=>[x-s*d,169,0];
    rail(k,179,0,148,216);
    k.box(at(q.x),23,18,41,"slate");
    k.rod([x-p,165,0],[x-p,y,0],3,"steel");
    k.arrow([x-p,y,0],[x-p,y-h,0],3.6,"glow");
    pin(k,q,"x","小物を動かす",at);
    foot(k,x,146,-27);
    // Paraxial mirror. The actual reflected ray runs via the focus.
    // For a virtual image outside the tabletop only extend the dashed
    // construction to the edge. The separate finder shows its full size.
    const centre=[x,y,0],aperture=50;
    k.lathe(centre,sample(16,u=>[u*aperture,-((u*aperture)**2)/(4*s*15)]),"chrome",[1,0,0]);
    k.hoop([x-3.5,y,0],aperture,3,"brass",[1,0,0]);
    k.rod([49,y,0],[300,y,0],1.15,"steel");k.ball([x-15*s,y,0],4.7,"ray");
    const mirror=[x,48,0];
    axle(k,mirror,12,33,"steel");k.box([x,48,19],20,8,9,"hot");
    k.mark("鏡のふたを開く",[x,48,19],"read");
    if(q.show){
      const m=q.ys[0],tip=[x-p,y-h,5],v=Math.min(68,p*m);
      pulse(k,[tip,[x,y-h,5],[x-s*15,y,5]],q.t,"sun");
      const run=Math.min(180,p*4.2);
      pulse(k,[tip,[x,y,5],[x-run,y+h*run/p,5]],q.t,"ray");
      broken(k,[x,y-h,5],[x+v,y-h-v*h/(15*s),5],"sun");
      broken(k,[x,y,5],[x+v,y-v*h/p,5],"ray");
      if(p*m<=68)k.arrow([x+v,y,0],[x+v,y-h*m,0],2,"sun");
    }
    foot(k,375,89,-28);
    k.box([375,116,-11],118,155,16,"dark");
    ruler(k,[406,54,1],120,15);
    k.box([368,174,0],77,2,5,"steel");
    k.arrow([347,174,4],[347,166,4],1.5,"glow");
    if(q.show)k.arrow([374,174,5],[374,174-8*q.ys[0],5],2.9,"sun");
    if(ref)k.box([388,174-8*ref.ys[0],9],36,3.4,4,"uv");
  });

  solid("measure-lens",(k,q)=>{
    k.view(-15,15,[240,119,0],471);
    k.baseplate(240,222,435,144);
    const ref=q.reference,p=q.z,f=q.x,objective=208;
    // The upper instrument has a fixed scale for the controls. A lower
    // projection strip fits the ENTIRE conjugate distance (up to 441 cm).
    // Both distances in that strip use the same scale.
    for(const z of [-25,25])k.box([145,119,z],202,7,9,"steel");
    for(const x of [58,230])foot(k,x,113,-25);
    const object=d=>[objective-5.2*d,108,-2];
    k.box(object(p),24,16,58,"blue");
    const X=object(p)[0];
    k.arrow([X,96,1],[X,51,1],4,"sun");
    k.box([X,99,0],9,7,24,"mint");
    k.box([X,108,28],16,9,4,"brass");
    pin(k,q,"z","発光板を移動",v=>[object(v)[0],108,30]);
    lens(k,[objective,68,0],43,84/f);
    k.rod([objective,109,0],[objective,120,0],6,"brass");
    // The six matched lenses in the revolving magazine have different
    // curvatures. The active one is inserted in the beam at the left.
    foot(k,334,69,-32);
    const c=[334,68,-3],pick=(_,i)=>polar([334,68,5],43,i*pi/3+pi);
    axle(k,[334,68,-12],62,17,"dark");
    for(const [i,v] of q.xs.entries()){
      const at=pick(v,i);
      k.hoop(at,15,2.2,i===q.i?"brass":"steel");
      k.ball(at,14,i===q.i?"haze":"glass",14,74/v);
    }
    k.rod(c,pick(f,q.i),2.7,"brass");
    pin(k,q,"x","投影レンズ",pick);
    axle(k,[421,80,-4],18,26,"slate");
    k.rod([421,94,-7],[421,140,-7],5,"steel");
    k.box([421,80,11],16,21,8,q.show?"mint":"hot");
    k.mark("幕で合焦",[421,80,14],"read");
    k.box([237,173,8],407,83,17,"dark");
    k.box([239,176,18],378,1,2,"steel");
    for(const x of [72,402])k.box([x,216,8],34,9,19,"slate");
    if(q.show){
      const m=q.ys[0],W=q.ys[1],u=51+372*p/W,h=Math.min(25,32/m);
      const A=[51,176-h,23],B=[423,176+h*m,23];
      k.box([u,176,20],5,64,6,"ray");
      k.arrow([51,176,23],A,2,"sun");k.arrow([423,176,23],B,2,"glow");
      pulse(k,[A,[u,176-h,23],B],q.t,"sun",1.2);
      k.rod(A,B,1.25,"glow");
      k.ball([u+372*f/W,176,24],3.4,"ray");
      k.box([423,174,18],4,73,4,"steel");
    }
    const distance=v=>55+375*v/450;
    k.box([242,132,23],383,7,8,"slate");
    for(let j=0;j<=9;j++)k.box([distance(j*50),132,28],1.3,8,3,"chrome");
    k.box([distance(80),132,28],3,15,4,"steel");
    if(ref)k.box([distance(ref.ys[1]),128,28],4,11,4,"uv");
    if(q.show)k.box([distance(q.ys[1]),136,29],4,11,4,"sun");
  });

  solid("measure-lens-displacement",(k,q)=>{
    k.view(-17,14,[238,121,0],465);
    k.baseplate(240,222,433,144);rail(k,180);
    const ref=q.reference,x=55,L=3.8,Y=102,h=13;
    const at=p=>[x+p*L,Y,0],X=at(q.x)[0],screen=x+64*L;
    mount(k,x,102,0,180);mount(k,X,148,0,180);mount(k,screen,159,0,180);
    k.arrow([x,Y,0],[x,Y-h,0],2.4,"sun");
    lens(k,at(q.x),48,9);
    card(k,screen,Y,119);
    pin(k,q,"x","凸レンズを移動",at);
    k.rod([48,Y,0],[434,Y,0],1.25,"steel");
    if(ref)k.box([screen+L*ref.ys[0],Y,34],3,133,4,"uv");
    if(q.show){
      const d=q.ys[0],focus=screen+L*d;
      const tip=[x,Y-h,5],B=[focus,Y+h*(focus-X)/(X-x),5];
      // Continue each construction through both the actual focus and
      // the fixed translucent screen, whichever is farther from the lens.
      const last=Math.max(focus,screen),r=(last-X)/(focus-X);
      pulse(k,[tip,[X,Y-h,5],[last,Y-h+(B[1]-Y+h)*r,5]],q.t,"sun");
      k.rod(tip,[last,Y+h*(last-X)/(X-x),5],1.55,"ray");
      k.ball(B,5.4,"glow");
      k.box([focus,Y,25],3,132,4,"mint");
      k.arrow([screen,35,23],[focus,35,23],2,"sun");
    }
    ruler(k,[x,195,19],L*96,24,false,6,12);
    k.box([screen,195,22],3,15,4,"blue");
    const button=[screen,50,31];
    k.box(button,26,14,16,"brass");
    k.mark("ずれの向きを読む",button,"read");
  });

  solid("measure-double-slit",(k,q)=>{
    k.view(-19,16,[240,121,0],465);
    k.baseplate(240,222,434,152);rail(k,169);
    const ref=q.reference,L=q.z,Y=94,X=148,S=d=>X+89*d;
    mount(k,74,Y,0,169);emitter(k,86,Y,0,q.show,"sun","二重スリットを照射");
    mount(k,X,146,0,169);
    const gap=v=>73*v;
    const d=gap(q.x);
    for(const side of [-1,1]){
      k.box([X,Y+side*(d+56)/2,0],6,50-d,67,"slate");
      k.box([X,Y+side*d,31],9,4,9,"brass");
    }
    k.box([X,Y,0],6,2*d-6,67,"dark");
    // A differential screw drives the two apertures symmetrically.
    const handle=v=>[123,Y-2*gap(v)+22,39];
    k.rod([123,22,39],[123,116,39],3.5,"steel");
    k.box(handle(q.x),23,12,17,"brass");
    for(const side of [-1,1])k.rod(handle(q.x),[X,Y+side*d,35],2.3,"chrome");
    pin(k,q,"x","スリット間隔を調整",handle);
    const screen=S(L);
    card(k,screen,Y,119,78,0,"dark");
    mount(k,screen,154,0,169);
    pin(k,q,"z","干渉縞の幕を移動",v=>[S(v),154,0]);
    if(q.show){
      const pitch=4.9*q.ys[0];
      for(const sign of [-1,1]){
        const hole=[X,Y+sign*d,0];
        pulse(k,[[86,Y,0],hole,[screen-3,Y,0]],q.t,"sun",1.55);
        k.rod(hole,[screen-3,Y+pitch,0],1.1,"ray");
      }
      const n=Math.floor(55/pitch);
      for(let j=-n;j<=n;j++)k.box([screen-3,Y+j*pitch,0],2.1,Math.min(4,pitch*.38),65,"sun");
    }
    // Enlarged intensity scan over ±14 mm. The yellow maxima follow
    // λL/d; the violet marks hold the adjacent peaks of the earlier run.
    k.box([242,195,31],379,44,15,"dark");
    if(q.show){
      const f=q.ys[0];
      k.lightStrip([242,191,40],351,18,range(351,j=>{
        const v=100*Math.cos(pi*(j-175)/12.5/f)**2;
        return pixel(v,.49*v,.045*v);
      }));
    }
    ruler(k,[67,208,39],350,28,false,7,10);
    if(ref)for(const s of [-1,1])k.box([242+12.5*s*ref.ys[0],189,44],3,25,4,"uv");
  });

  solid("measure-diffraction",(k,q)=>{
    k.view(-17,14,[240,123,0],472);
    k.baseplate(240,222,438,154);rail(k,165);
    const ref=q.reference,Y=96,S=415,X=v=>S-111*v,x=X(q.z),a=q.x*.209;
    const at=v=>[X(v),155,26];
    mount(k,x,142,0,165);
    for(const side of [-1,1]){
      k.box([x,Y+side*(52+a)/2,0],8,52-a,63,"steel");
      k.box([x,Y+side*(a+2),0],12,4,69,"brass");
    }
    // The articulated blade drive is separate from the sliding optical
    // head. The screen is fixed, with a separate total-flux measurement.
    // The rear edge joins both blades without crossing the optical axis.
    k.rod([x,44,-31],[x,148,-31],3.4,"slate");
    k.rod([x,147,-31],[x,152,-19],4,"steel");
    // Bring the screw onto the slit carriage, clear of the laser trigger.
    const c=[x-31,40,39],screw=v=>polar(c,24,pi*(.7+1.55*(v-60)/120));
    k.rod([x-31,40,21],[x,40,21],4,"steel");
    k.rod([x,40,21],[x,Y-a-2,21],3,"brass");
    axle(k,[x-31,40,28],29,18,"slate");
    k.hoop(c,27,2.3,"chrome");
    for(const v of q.xs)k.rod(screw(v),blend(screw(v),c,.25),1.25,"steel");
    k.rod(c,screw(q.x),3.1,"brass");k.ball(screw(q.x),7.5,"hot");
    pin(k,q,"x","単スリットを開く",screw);
    pin(k,q,"z","スリット台を移動",at);
    k.box([x-35,156,0],96,13,49,"blue");
    k.box([x,155,25],14,10,4,"brass");
    k.rod([x-65,154,0],[x-65,Y,0],4,"steel");
    emitter(k,x-56,Y,0,q.show,"glow","緑の光を当てる");
    card(k,S,Y,118,74,0,"dark");mount(k,S,152,0,165);
    if(q.show){
      const half=1.15*q.ys[0];
      pulse(k,[[x-56,Y,0],[x,Y,0],[S-3,Y,0]],q.t,"glow");
      for(const d of [-1,1])k.rod([x,Y,0],[S-3,Y+d*half,0],1.1,"mint");
      k.box([S-3,Y,0],2,2*half,66,"mint");
      for(const s of [-1,1])k.box([S-3,Y+s*half,0],3,2,69,"glow");
    }
    k.box([235,194,30],375,51,16,"dark");
    if(q.show){
      const half=q.ys[0]/2;
      k.lightStrip([234,184,40],349,19,range(349,j=>{
        const v=pi*(j-174)/(4*half),I=100*(v===0?1:Math.sin(v)/v)**2;
        return pixel(.04*I,I,.48*I);
      }));
      for(const d of [-1,1])k.box([234+d*4*half,184,42],2,24,3,"steel");
      k.box([60+.94*q.ys[1],205,42],1.88*q.ys[1],9,4,"sun");
    }
    if(ref){
      for(const d of [-1,1])k.box([234+d*2*ref.ys[0],184,45],3,23,4,"uv");
      k.box([60+1.88*ref.ys[1],205,45],3,15,3,"uv");
    }
  });

  function polariser(k,x,y,r,degrees,frame,axis){
    // Looking along +x, the reference axis runs horizontally in z.
    const a=degrees*rad,tip=s=>[x,y-s*r*Math.sin(a),s*r*Math.cos(a)];
    k.rod([x-2,y,0],[x+2,y,0],r,"haze");
    k.hoop([x,y,0],r,3.7,frame,[1,0,0]);
    k.rod(tip(-.85),tip(.85),2.2,axis);
    mount(k,x,y+r,0,181);
    return tip(1);
  }

  solid("measure-polarization",(k,q)=>{
    k.view(-42,17,[240,115,0],474);
    k.baseplate(240,222,436,153);rail(k,181);
    const ref=q.reference,Y=94,origin=[238,Y,0],handle=a=>[238,Y-60*Math.sin(a*rad),60*Math.cos(a*rad)];
    polariser(k,114,Y,47,0,"steel","sun");
    polariser(k,238,Y,57,q.x,"brass","glow");
    polariser(k,361,Y,47,90,"steel","ray");
    for(const a of q.xs)k.rod(handle(a),blend(handle(a),origin,.16),1.5,"steel");
    k.ball(handle(q.x),9,"hot");
    pin(k,q,"x","中の偏光板を回す",handle);
    if(ref)k.ball(handle(ref.x),5,"uv");
    mount(k,63,96,0,181);
    emitter(k,80,Y,0,q.show,"sun","偏光を通す");
    card(k,418,Y,78,59,0,"dark");mount(k,418,138,0,181);
    const intermediate=q.x===90?0:Math.cos(rad*q.x)**2;
    if(q.show){
      pulse(k,[[80,Y,0],[114,Y,0],[238,Y,0]],q.t,"sun",3.3);
      if(intermediate>0)pulse(k,[[238,Y,0],[361,Y,0]],q.t,"glow",3.3*Math.sqrt(intermediate));
      const out=q.ys[0];
      if(out>0){
        pulse(k,[[361,Y,0],[415,Y,0]],q.t,"ray",4*Math.sqrt(out/25));
        k.rod([414,Y,0],[410,Y,0],15,colour(out*.45,out*2,out*4));
      }
    }
    k.box([238,202,29],344,22,15,"dark");
    if(q.show&&q.ys[0]>0)k.box([79+6.3*q.ys[0],202,42],12.6*q.ys[0],8,4,"ray");
    if(q.show)k.box([79+12.6*q.ys[0],202,44],4,17,3,"sun");
    if(ref)k.box([79+12.6*ref.ys[0],195,49],4,15,4,"uv");
  });

  solid("measure-dispersion",(k,q)=>{
    k.view(-11,14,[240,122,0],468);
    k.baseplate(240,222,432,149);
    const ref=q.reference,beam=["ray","laser","glow","sun"][q.i];
    const entrance=[176,92,0],src=[115,31,0],exit=a=>polar(entrance,81,pi/2-a*rad);
    foot(k,73,52,-25);
    k.rod([73,53,-25],[103,18,0],5,"steel");
    k.rod([92,8,0],src,13,"slate",10);
    k.rod(src,[121,37,0],10,beam,6);
    k.mark("第一面を照射",src,"read");
    k.prism([[62,92],[315,92],[205,190]],0,39,"glass");
    k.rod([62,92,0],[315,92,0],2.4,"steel");
    for(const s of [[62,92,0],[315,92,0]])k.rod(s,[205,190,0],2.1,"chrome");
    k.box([205,204,0],72,30,35,"slate");
    broken(k,[176,27,-2],[176,182,-2],"steel",1);
    arc(k,entrance,35,-pi*.75,-pi*.5,15,"brass");
    if(q.show){
      const r=q.ys[0]*rad;
      pulse(k,[src,entrance,exit(q.ys[0])],q.t,beam,2.5);
      arc(k,entrance,39,pi/2-r,pi/2,12,"sun",2.1);
    }
    if(ref)k.rod(entrance,exit(ref.ys[0]),1.1,"uv");
    // The full spread is less than a degree. The comparator magnifies
    // 27.95–28.35° without exaggerating the refraction in the glass.
    foot(k,378,84,-33);
    k.box([382,87,-9],81,149,17,"slate");
    ruler(k,[382,27,1],120,16,true,4,25);
    const y=a=>147-300*(a-27.95);
    if(q.show)k.rod([347,y(q.ys[0]),8],[378,y(q.ys[0]),8],6,beam,0);
    if(ref)k.rod([415,y(ref.ys[0]),8],[388,y(ref.ys[0]),8],6,"uv",0);
    for(let i=0;i<4;i++){
      const x=84+102*i,plate=[x,197,54];
      k.box(plate,81,45,33,i===q.i?"blue":"slate");
      k.box([x-17,198,72],26,27,4,["ray","laser","glow","sun"][i]);
      for(let j=0;j<(i===1||i===2?2:1);j++)k.box([x+5+10*j,198,72],6,21,5,"ceramic");
    }
    pin(k,q,"x",["光束 A","光束 B","光束 C","光束 D"][q.i],(_,i)=>[84+102*i,197,54]);
  });

  solid("measure-grating",(k,q)=>{
    k.view(12,13,[239,117,0],478);
    k.baseplate(240,222,443,137);
    const ref=q.reference,origin=[234,116,0],wheel=[118,116,14],r=137;
    const pick=(_,i)=>polar(wheel,59,pi*(.5+i/3));
    const paint=i=>i<3?"ray":i===3?"glow":"laser";
    const order=[1,2,3,2,1,2];
    foot(k,116,113,-35);
    axle(k,[118,116,-11],82,22,"slate");
    axle(k,[118,116,6],75,9,"dark");
    for(const [i,v] of q.xs.entries()){
      const p=pick(v,i),angle=pi*(.5+i/3);
      axle(k,[p[0],p[1],13],18,8,i===q.i?"brass":"steel");
      for(let j=0;j<order[i];j++){
        const a=polar([p[0],p[1],19],7*(j-.5*(order[i]-1)),angle+pi/2);
        k.rod(polar(a,11,angle),polar(a,-11,angle),2.6,paint(i));
      }
    }
    k.rod(wheel,pick(q.x,q.i),4.5,"brass");
    axle(k,[118,116,15],19,12,"steel");
    pin(k,q,"x","波長と次数",pick);
    k.box([212,116,0],30,31,27,"slate");
    k.box([212,101,0],22,12,18,"hot");k.mark("平行光を通す",[212,101,0],"read");
    foot(k,234,64,-15);
    k.box(origin,9,112,36,"glass");
    for(let n=-5;n<=5;n++)k.box([234,116+10*n,0],11,3,43,"steel");
    for(const y of [58,174])k.box([234,y,0],19,6,43,"brass");
    foot(k,375,121,-10);
    arc(k,origin,r,-47*rad,47*rad,54,"chrome",3);
    for(let j=-9;j<=9;j++)k.rod(polar(origin,r,5*rad*j),polar(origin,r+(j%3?7:13),5*rad*j),1.65,"steel");
    k.rod(origin,[371,116,0],1.1,"steel");
    if(ref)for(const s of [-1,1])k.hoop(polar(origin,r,s*rad*ref.ys[0]),9,2.1,"uv");
    if(q.show)for(const s of [-1,1]){
      const p=polar(origin,r,s*rad*q.ys[0]);
      pulse(k,[[219,116,0],origin,p],q.t,paint(q.i));
      k.ball(p,5.4,paint(q.i));
    }
  });

  solid("measure-critical-angle",(k,q)=>{
    k.view(-9,14,[238,120,0],466);
    k.baseplate(240,222,434,146);
    const ref=q.reference,o=[185,95,0],src=polar(o,122,pi*7/6),reflection=polar(o,122,-pi/6);
    k.box([187,64,0],281,62,31,"glass");
    k.box([187,131,0],281,72,31,"haze");
    k.box([187,95,-7],285,1.7,5,"steel");
    k.box([187,168,0],291,8,46,"slate");
    for(const x of [62,307])foot(k,x,165,-16);
    k.rod([185,26,-3],[185,165,-3],1.2,"steel");
    k.rod(polar(o,150,pi*7/6),src,12,"slate",9);
    k.ball(src,8,"hot");k.mark("一定角で入射",src,"read");
    const outgoing=n=>{
      const s=1.52*Math.sin(pi/3)/n;
      return s>1?reflection:[185+137*s,95+137*Math.sqrt(1-s*s),0];
    };
    if(ref)k.rod([185,95,-6],[...outgoing(ref.x).slice(0,2),-6],2,"uv");
    if(q.show){
      const end=outgoing(q.x);
      pulse(k,[src,o,end],q.t,end===reflection?"sun":"glow",2.45);
      if(end!==reflection)broken(k,o,reflection,"steel");
      arc(k,o,39,-pi/2-q.ys[0]*rad,-pi/2,18,"ray",1.75);
    }
    // Liquid cartridges share a manifold. Index is read from the vial
    // being inserted, not from a guessed beam colour.
    const put=(_,i)=>[65+43*i,197,43];
    for(let j=0;j<8;j++){
      const [x,y,z]=put(null,j);
      k.box([x,213,z],39,15,37,"slate");
      k.rod([x,206,z],[x,180,z],13,j===q.i?"water":"glass");
      k.rod([x,182,z],[x,177,z],14,j===q.i?"brass":"steel");
    }
    pin(k,q,"x","外液を替える",put);
    foot(k,396,73,-23);
    k.box([395,109,-11],69,157,13,"dark");ruler(k,[394,43,1],130,14,true,2,21);
    const meter=v=>173-(v-54)*130/14;
    k.box([394,meter(60),5],37,3,4,"ray");
    if(ref)k.rod([424,meter(ref.ys[0]),9],[398,meter(ref.ys[0]),9],5,"uv",0);
    if(q.show)k.rod([361,meter(q.ys[0]),9],[392,meter(q.ys[0]),9],5,"sun",0);
  });

  solid("measure-refraction-slab",(k,q)=>{
    k.view(12,15,[240,117,0],467);
    k.baseplate(240,222,428,122);
    const ref=q.reference,s=5,entry=[151,51,0],source=[113,13,0];
    const bottom=v=>51+s*v;
    const at=v=>[74,bottom(v),18];
    k.box([201,51+2.5*q.x,0],249,5*q.x,52,"glass");
    for(const y of [51,bottom(q.x)])k.box([201,y,-6],253,2,5,"chrome");
    foot(k,60,37,-6);
    k.box([76,48,8],42,11,26,"steel");
    k.box(at(q.x),42,10,28,"brass");
    pin(k,q,"x","平行板の厚さを調整",at);
    k.rod([60,33,-6],[106,11,0],4,"slate");
    k.rod([100,0,0],source,10,"brass");
    k.ball(source,9,"hot");k.mark("レーザーを通す",source,"read");
    broken(k,entry,[306,206,0],"steel");
    if(ref){
      const x=151+s*ref.x-Math.SQRT2*s*ref.ys[0];
      k.rod([x,bottom(ref.x),-8],[306-Math.SQRT2*s*ref.ys[0],206,-8],1.5,"uv");
    }
    if(q.show){
      // Projection onto the unperturbed 45° ray, not the distance
      // between the two intersections with a horizontal screen.
      const sep=q.ys[0]*s,dx=Math.SQRT2*sep;
      const out=[151+s*q.x-dx,bottom(q.x),0],end=[306-dx,206,0];
      pulse(k,[source,entry,out,end],q.t,"laser",2.3);
      const on=[270-dx,170,3];
      k.arrow(on,[270-dx/2,170-dx/2,3],1.7,"sun");
    }
    if(ref)k.box([100,bottom(ref.x),29],17,3,4,"uv");
    foot(k,389,52,-24);
    k.box([383,109,0],72,170,18,"slate");
    ruler(k,[384,39,12],139,18,true,3,23);
    const meter=v=>178-139*v/9;
    if(q.show)k.rod([348,meter(q.ys[0]),16],[381,meter(q.ys[0]),16],6,"sun",0);
    if(ref)k.rod([419,meter(ref.ys[0]),16],[387,meter(ref.ys[0]),16],6,"uv",0);
  });

  solid("measure-optical-instruments",(k,q)=>{
    k.view(-14,16,[240,117,0],470);
    k.baseplate(240,222,433,154);rail(k,140);
    const ref=q.reference,Y=77,X=82,s=.59,F=X+s*q.x;
    const eyepiece=q.show?X+s*q.ys[1]:387;
    lens(k,[X,Y,0],46,1950/q.x);
    lens(k,[eyepiece,Y,0],28,175/q.z,"brass");
    mount(k,X,122,0,140);mount(k,eyepiece,103,0,140);
    k.rod([X,Y,0],[426,Y,0],1.2,"slate");
    // Two separate lens boxes feed the same telescope. An unmeasured
    // eyepiece is parked and cannot give away the required tube length.
    function tray(x,y,count,axis,label,step,material){
      const at=(_,i)=>[x+i*step,y,41];
      k.box([x+step*(count-1)/2,y,25],step*count+3,59,29,"slate");
      for(let i=0;i<count;i++){
        const p=at(0,i),v=(axis==="x"?q.xs:q.zs)[i];
        const scale=axis==="x"?200:20;
        k.hoop(p,step*.405,2,i===(axis==="x"?q.i:q.j)?"glow":material);
        k.ball(p,step*.36,"glass",step*.36,scale/v*10);
        k.box([p[0],y+19,43],step*.61*scale/v,4,4,material);
      }
      pin(k,q,axis,label,at);
    }
    tray(70,191,6,"x","対物レンズを交換",34,"steel");
    tray(291,191,5,"z","接眼レンズを交換",31,"brass");
    if(ref)k.box([X+s*ref.ys[1],130,24],3.5,33,4,"uv");
    if(q.show){
      for(const sign of [-1,1]){
        const y=Y+sign*36,y2=Y-sign*36*q.z/q.x;
        pulse(k,[[38,y,0],[X,y,0],[F,Y,0],[eyepiece,y2,0],[432,y2,0]],q.t,"sun",1.3);
      }
      // Chief ray of a slightly off-axis object. Angular magnification is
      // inverted: emerging slope = −fo/fe × incident slope.
      const slope=.025,y=Y+(eyepiece-X)*slope;
      k.path([[38,Y-(X-38)*slope,5],[X,Y,5],[eyepiece,y,5],[432,y-(432-eyepiece)*slope*q.ys[0],5]],1.6,"glow");
      k.ball([F,Y,0],4,"ray");
    }
    k.rod([X,29,0],[X,20,0],6,"steel");
    k.box([X,21,0],27,10,17,"hot");
    k.mark("遠景に合焦",[X,21,0],"read");
  });

  solid("measure-malus-law",(k,q)=>{
    k.view(12,15,[240,119,0],464);
    k.baseplate(240,222,431,157);
    const ref=q.reference,C=[194,114,9],point=a=>polar(C,82,-rad*a);
    foot(k,194,121,-45);
    // Looking into the analyser, 0° is horizontal and positive angles
    // are counterclockwise. The polariser behind it stays sealed.
    axle(k,[194,114,-34],76,41,"dark");
    axle(k,[194,114,-9],79,8,q.show?colour(q.ys[0],q.ys[0]*.74,q.ys[0]*.21):"rubber");
    axle(k,C,79,6,"glass");
    k.hoop(C,83,3.5,"chrome");
    for(let i=0;i<12;i++)k.rod(polar(C,74,-i*pi/12),polar(C,84,-i*pi/12),1.2,"steel");
    for(const d of [-1,1])k.rod(C,polar(C,73*d,-rad*q.x),2.8,"mint");
    k.ball(point(q.x),9,"hot");
    pin(k,q,"x","回転式の検光子",point);
    if(ref)k.hoop(point(ref.x),8,1.8,"uv");
    k.box([62,155,-2],53,130,66,"slate");
    k.path([[65,125,-33],[65,125,-51],[154,125,-51]],8,"dark");
    axle(k,[62,120,31],15,12,"brass");
    k.box([62,120,41],24,9,10,"hot",q.show?pi/2:0);
    k.mark("偏光源を点灯",[62,120,41],"read");
    foot(k,378,55,-17);
    k.box([376,113,-2],92,178,15,"slate");
    ruler(k,[393,42,10],140,20,true,5);
    if(q.show){
      const I=q.ys[0],A=Math.sqrt(I/100);
      k.box([354,182-.7*I,10],15,1.4*I,7,"sun");
      k.box([371,182-1.4*I,17],36,4,5,"glow");
      // A travelling sample cursor still crosses a dark analyser.
      // Exactly crossed axes produce neither a field nor a luminous spot.
      if(I>0)k.path(sample(49,u=>[181+47*u,115-17*A*Math.sin(tau*(2*u-q.t)),21]),1.35,"sun");
      k.box([181+47*q.t,115,23],2,41,2,"steel");
    }
    if(ref)k.box([404,182-1.4*ref.ys[0],17],24,4,5,"uv");
  });

  solid("measure-thin-film",(k,q)=>{
    k.view(-10,12,[240,121,0],459);
    k.baseplate(240,222,427,136);
    const ref=q.reference,Y=94,d=t=>.456*t,at=t=>[181,Y+d(t),38];
    // A parallel film in air, illuminated normally. Adjacent tracks
    // separate coincident optical paths for inspection; neither is tilted.
    k.box([156,Y+d(q.x)/2,0],188,d(q.x),68,"haze");
    for(const y of [Y,Y+d(q.x)])k.box([156,y,0],191,2.6,72,"chrome");
    for(const x of [57,255])foot(k,x,81,0);
    k.box(at(q.x),43,10,17,"brass");
    pin(k,q,"x","膜厚を替える",at);
    k.box([147,36,0],159,26,57,"slate");
    k.rod([84,39,0],[84,96,0],4,"steel");
    k.rod([94,47,0],[94,60,0],12,"brass");
    k.rod([206,47,0],[206,60,0],12,"brass");
    k.mark("緑の光を通す",[94,44,15],"read");
    if(ref)k.box([234,Y+d(ref.x),42],26,3,7,"uv");
    foot(k,352,81,-33);
    const C=[354,100,-4];
    axle(k,[354,100,-17],74,22,"slate");
    axle(k,C,70,5,"dark");
    k.hoop([354,100,0],67,2.2,"steel");
    const phi=t=>4*pi*1.35*t/540,alpha=-tau*q.t;
    const sum=t=>polar(polar([354,100,5],29,alpha+pi),29,alpha+phi(t));
    if(ref)k.hoop(sum(ref.x),6,2,"uv");
    if(q.show){
      pulse(k,[[94,57,0],[94,Y,0],[102,Y,0],[102,54,0]],q.t,"ray");
      pulse(k,[[206,57,0],[206,Y+d(q.x),0],[214,Y+d(q.x),0],[214,54,0]],q.t,"sun");
      const join=polar([354,100,5],29,alpha+pi),tip=sum(q.x);
      k.arrow([354,100,5],join,2,"ray");k.arrow(join,tip,2,"sun");
      k.arrow([354,100,11],[tip[0],tip[1],11],2.1,"glow");
      k.ball([tip[0],tip[1],11],4.5,"glow");
      k.box([151,35,31],46,18,5,colour(.12*q.ys[0],q.ys[0],.28*q.ys[0]));
    }
    // Expand 90–100% near the interference peak.
    k.box([316,198,7],220,35,16,"slate");
    ruler(k,[219,198,17],194,10,false,5,15);
    const point=v=>219+19.4*(v-90);
    if(q.show&&q.ys[0]>=90)k.box([point(q.ys[0]),191,21],4,17,6,"glow");
    if(ref&&ref.ys[0]>=90)k.box([point(ref.ys[0]),204,22],4,17,6,"uv");
  });

  solid("measure-fizeau-light-speed",(k,q)=>{
    k.view(-8,14,[240,118,0],470);
    k.baseplate(240,222,433,147);
    const ref=q.reference,c=[106,119,11],speed=(_,i)=>polar(c,61,pi*(.73+i*.1925));
    foot(k,105,124,-38);
    axle(k,[106,119,-10],74,24,"slate");
    axle(k,[106,119,3],68,7,"rubber");k.hoop([106,119,7],67,3,"chrome");
    axle(k,c,8,11,"brass");
    for(const [i,f] of q.xs.entries())k.rod(speed(f,i),blend(speed(f,i),c,.21),1.8,"steel");
    k.rod(c,speed(q.x,q.i),4,"brass");
    k.ball(speed(q.x,q.i),9,"hot");
    pin(k,q,"x","歯車の回転数を選ぶ",speed);
    // This is a tangent microscope view of a small arc of the 720-tooth
    // rim. Tooth width = gap width. The ray begins at the gap centre.
    const X=316,pitch=74,shift=q.show?q.ys[0]*q.t:0;
    foot(k,314,55,-37);
    k.box([316,103,-23],234,132,18,"dark");
    k.box([316,119,-7],229,15,14,"slate");
    for(let j=-2;j<=2;j++){
      const x=X+(j-.5+shift)*pitch;
      const lo=Math.max(204,x-pitch*.25),hi=Math.min(428,x+pitch*.25);
      if(hi>lo)k.box([(lo+hi)/2,92,0],hi-lo,49,12,"brass");
    }
    k.rod([X,53,8],[X,143,8],1.1,"steel");
    k.box([X,31,4],64,7,42,"chrome");
    const trigger=[316,166,18];
    axle(k,trigger,14,28,"slate");axle(k,[316,166,35],9,9,"hot");
    k.mark("光を往復させる",[316,166,35],"read");
    if(q.show){
      const returning=q.t>.5,covered=shift>=.25&&shift<=.75;
      const y=returning?31+2*(q.t-.5)*120:151-2*q.t*120;
      // At the wheel the crossing is instantaneous. Shade an intercepted
      // return only when the pulse has travelled back to its plane.
      const hit=returning&&q.t===1&&covered;
      k.rod([X,31,13],[X,hit?65:151,13],2.4,hit?"laser":"sun");
      k.ball([X,hit?65:y,14],5.4,hit?"laser":"sun");
      k.box([X+pitch*(shift-.5),57,14],3.5,14,7,"glow");
    }
    if(ref)k.box([X+pitch*(ref.ys[0]-.5),57,20],3.3,14,5,"uv");
    // 12.0 and 12.1 revolutions/s differ by only .00414 tooth pitches.
    // Magnify 0.48 .. 0.52 while retaining the full-width teeth above.
    k.box([316,199,7],230,34,19,"slate");
    ruler(k,[214,199,18],204,16,false,4,13);
    k.box([316,199,23],2,22,4,"ray");
    const x=v=>214+5100*(v-.48);
    if(q.show&&shift>=.48&&shift<=.52)k.box([x(shift),191,26],4,16,4,"sun");
    if(ref&&ref.ys[0]>=.48&&ref.ys[0]<=.52)k.box([x(ref.ys[0]),206,26],4,16,4,"uv");
  });

  solid("measure-shadow-pinhole",(k,q)=>{
    k.view(-15,15,[240,121,0],470);
    k.baseplate(240,222,439,136);rail(k,195);
    const ref=q.reference,y=115,s=4.31,o=[312,y,0];
    const object=v=>[312-s*v,187,0],screen=v=>[312+s*v,187,0];
    const a=object(q.x)[0],b=screen(q.z)[0];
    mount(k,a,y,0,195);mount(k,b,176,0,195);
    k.arrow([a,y,0],[a,y-12*s,0],4.8,"sun");
    k.box(object(q.x),34,12,59,"mint");
    pin(k,q,"x","矢印を移動",object);
    card(k,b,y,132,84);k.box(screen(q.z),19,13,67,"blue");
    pin(k,q,"z","膜面を移動",screen);
    for(const side of [-1,1])k.box([312,y+side*36,0],9,65,92,"slate");
    for(const side of [-1,1])k.box([312,y,side*25],9,7,42,"slate");
    k.hoop(o,4.1,1.8,"brass",[1,0,0]);
    k.box([312,43,0],25,16,44,q.show?"mint":"hot");
    k.mark("針穴を開く",[312,43,17],"read");
    if(ref){
      k.box([screen(ref.z)[0],y,-35],3,119,3,"uv");
      k.arrow([screen(ref.z)[0],y,-32],[screen(ref.z)[0],y+s*ref.ys[0],-32],2.2,"uv");
    }
    if(q.show){
      const top=[b,y+s*q.ys[0],0];
      pulse(k,[[a,y-12*s,0],o,top],q.t,"sun");
      k.rod([a,y,0],[b,y,0],1.4,"ray");
      k.arrow([b-4,y,0],[b-4,top[1],0],3.9,"glow");
    }
  });

  solid("measure-rgb-color-mixing",(k,q)=>{
    k.view(-7,13,[237,123,0],463);
    k.baseplate(240,222,437,146);
    const ref=q.reference,rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]];
    for(const [i,s] of rgb.entries()){
      const x=70+85*i;
      k.box([x,196,36],73,49,48,i===q.i?"brass":"slate");
      k.box([x,196,62],53,29,5,colour(...s));
    }
    pin(k,q,"x",["色見本 A","色見本 B","色見本 C","色見本 D","色見本 E"][q.i],(_,i)=>[70+85*i,196,62]);
    for(const x of [93,364])foot(k,x,79,-36);
    k.box([235,92,-20],375,131,18,"slate");
    k.box([115,91,-5],112,107,14,"rubber");
    for(const [i,v] of rgb[q.i].entries()){
      const y=58+34*i;
      k.box([115,y,4],96,14,5,"dark");
      k.box([67+.48*v,y,9],.96*v,11,6,["additiveR","additiveG","additiveB"][i]);
    }
    k.box([226,88,0],87,94,21,colour(...rgb[q.i]));
    k.box([366,88,0],96,94,19,"rubber");
    const shutter=[293,90,16];
    axle(k,shutter,16,23,"brass");
    k.box([293,90,31],22,9,6,"chrome",q.show?.92:0);
    k.mark("グレー変換",[293,90,33],"read");
    if(q.show){
      const I=q.ys[0],h=88*q.t;
      k.box([366,44+h/2,13],88,h,7,colour(I,I,I));
      k.box([182+3.84*I,146,-2],7.68*I,8,7,"glow");
    }
    if(ref){
      const y=ref.ys[0];
      k.box([403,88,19],14,88,5,colour(y,y,y));
      k.box([182+7.68*y,146,5],3,14,5,"uv");
    }
  });

  solid("measure-fiber-optics",(k,q)=>{
    k.view(10,13,[240,122,0],472);
    k.baseplate(240,222,438,155);
    const ref=q.reference,X=165,Y=128,head=l=>[X+l*8,Y,0];
    // The closed machine room is identical for all blind samples.
    // Only the replaceable straight section is visible. Its luminous
    // pulse reports the measured power, never a count of hidden bends.
    k.box([105,142,0],119,146,78,"slate");
    k.box([105,141,42],106,134,8,"dark");
    for(const x of [61,149])for(const y of [86,193])axle(k,[x,y,48],4.8,5,"chrome");
    k.box([104,120,49],43,38,8,"rubber");axle(k,[104,120,56],8,11,"brass");
    const send=[104,170,54];
    axle(k,send,14,20,q.show?"mint":"hot");
    k.mark("光パルスを送る",send,"read");
    k.rod([X,Y,0],head(q.x),6.4,"glass");
    const x=head(q.x)[0];
    k.box([x,170,0],13,93,17,"steel");
    k.box([x,211,0],38,18,41,"slate");
    k.rod(head(q.x),[x+28,Y,0],19,"brass",14);
    pin(k,q,"x","直線部を交換",head);
    ruler(k,[165,196,28],240,15,false,5,13);
    if(ref)k.box([head(ref.x)[0],196,34],4,19,4,"uv");
    foot(k,308,57,-39);
    k.box([305,64,-26],244,58,19,"slate");
    ruler(k,[196,49,-15],218,20,false,5,12);
    k.box([305,74,-15],218,17,7,"dark");
    if(q.show){
      const I=q.ys[0];
      k.ball([mix(X,x,q.t),Y,6],4,"glow");
      k.rod([x+28,Y,0],[x+32,Y,0],12,colour(.45*I,I,.64*I));
      k.box([196+1.09*I,74,-9],2.18*I,11,6,"mint");
      k.box([196+2.18*I,64,-5],3,33,5,"glow");
    }
    if(ref)k.box([196+2.18*ref.ys[0],64,1],3.5,37,5,"uv");
  });

  solid("measure-human-eye",(k,q)=>{
    k.view(-10,14,[240,120,0],452);
    k.baseplate(240,222,426,166);
    const ref=q.reference,X=134,Y=105,s=9.6,R=X+20*s;
    // A single equivalent lens, 20 mm in front of the retinal pole.
    // The object is 480 mm away, outside the cutaway.
    k.ball([223,Y,0],103,"glass",83,76);
    k.path(sample(42,u=>[223+103*Math.cos(2*u-1),Y+83*Math.sin(2*u-1),0]),4,"copper");
    for(const sign of [-1,1]){
      k.path(sample(21,u=>[223-103*Math.cos(u+.52),Y+sign*83*Math.sin(u+.52),0]),3,"ceramic");
      k.path([[88,Y+sign*45,0],[107,Y+sign*65,0],[137,Y+sign*66,0]],4,"steel");
      k.rod([106,Y+sign*52,0],[106,Y+sign*66,0],6,"blue");
      k.rod([135,Y+sign*63,0],[X,Y+sign*49,0],3,"brass");
    }
    broken(k,[38,Y,-2],[351,Y,-2]);
    lens(k,[X,Y,0],51,247/q.x,"brass");
    k.rod([223,183,0],[223,220,0],17,"slate",28);
    const pos=(_,i)=>[105+22*i,198,53];
    k.box([205,205,52],243,25,31,"slate");
    for(const [i,f] of q.xs.entries())k.box(pos(f,i),2,13,34,"chrome");
    const handle=pos(q.x,q.i);
    k.box(handle,18,23,41,"brass");
    k.rod(handle,[134,164,14],3.4,"steel");
    pin(k,q,"x","水晶体を調節",pos);
    const lamp=[62,Y,-12];
    foot(k,62,125,-12);axle(k,lamp,18,31,"slate");
    k.box([62,Y,7],21,11,9,q.show?"mint":"hot");
    k.mark("本を照らす",[62,Y,7],"read");
    // Signed scale on the comparator is magnified, with 0 at the retina.
    // Form the numerator before division so f=19.2 coincides exactly.
    const delta=f=>(500*f-9600)/(480-f),mark=f=>106-38*delta(f);
    foot(k,390,113,-31);
    k.box([393,106,-12],67,176,14,"slate");
    ruler(k,[396,30,1],152,20,true,5,21);
    k.box([393,106,5],47,3,3,"ray");
    if(q.show){
      const image=R+s*delta(q.x),last=Math.max(image,R);
      for(const sign of [-1,1]){
        const h=43*sign;
        pulse(k,[[36,Y+h*(1-(X-36)/(480*s)),0],[X,Y+h,0],[last,Y+h*(image-last)/(image-X),0]],q.t,"sun");
      }
      k.ball([image,Y,0],4,"glow");
      k.rod([361,mark(q.x),9],[393,mark(q.x),9],6,"glow",0);
    }
    if(ref)k.rod([426,mark(ref.x),12],[398,mark(ref.x),12],6,"uv",0);
  });

  solid("measure-camera-exposure",(k,q)=>{
    k.view(9,14,[235,122,0],463);
    k.baseplate(240,222,434,150);
    const ref=q.reference,numbers=[2,4,8,2,4,8],times=[2,8,16,4,4,8];
    const c=[128,112,30],r=96/numbers[q.i],d=times[q.i];
    k.box([131,122,-14],181,161,75,"slate");
    k.box([131,209,-10],128,23,66,"rubber");
    axle(k,[128,112,16],85,22,"dark");
    // A fixed focal length makes the aperture radius proportional to 1/N.
    k.hoop(c,84,3,"chrome");
    axle(k,c,76,3,"rubber");
    k.lathe([128,112,33],[[r,1],[71,1],[71,5],[r,5],[r,1]],"steel",[0,0,1]);
    k.hoop([128,112,38],r,1.4,"brass");
    const iris=[128,112,40];
    for(let j=0;j<9;j++){
      const a=tau*j/9;
      k.rod(polar(iris,r,a),polar(iris,70,a+Math.acos(r/70)),1.3,"dark");
    }
    const stop=(_,i)=>polar([128,112,47],82,pi*(.125+i/4));
    for(let j=0;j<6;j++)k.rod(stop(0,j),blend(stop(0,j),iris,.15),2,"chrome");
    k.ball(stop(0,q.i),9,"hot");
    pin(k,q,"x","露出リング",stop);
    k.rod([181,45,-2],[181,31,-2],16,"brass");
    k.rod([181,31,-2],[181,21,-2],13,"hot");
    k.mark("シャッター",[181,21,-2],"read");
    foot(k,339,96,-30);
    k.box([337,115,-12],170,171,17,"slate");
    k.box([302,113,0],74,146,8,"rubber");
    ruler(k,[390,49,0],128,16,true,4,21);
    // Exposure is the area under the pulse. The constant-speed drop
    // leaves 8 units per millisecond in this separately enlarged frame.
    if(q.show){
      const I=q.ys[0],y=49+8*d*q.t;
      const mat=colour(I*20,I*36,I*50);
      k.rod([302,49,5],[302,y,5],6.3,mat);
      k.ball([302,y,5],7.8,mat);
      k.box([365,177-32*I,4],15,64*I,7,"sun");
      k.box([380,177-64*I,8],31,4,4,"glow");
    }
    if(ref){
      k.box([324,49+4*times[ref.i],8],3,8*times[ref.i],3,"uv");
      k.box([324,49+8*times[ref.i],8],18,3,3,"uv");
      k.box([401,177-64*ref.ys[0],9],24,4,4,"uv");
    }
  });

  solid("measure-lens-combination",(k,q)=>{
    k.view(-17,14,[240,118,0],470);
    k.baseplate(240,222,434,157);
    const ref=q.reference,X=224,Y=76;
    rail(k,141);mount(k,X,122,0,141,45);
    lens(k,[X-9,Y,0],46,80/q.x);
    lens(k,[X+9,Y,0],46,80/q.z,"brass");
    mount(k,66,Y,0,141);emitter(k,82,Y,0,q.show,"sun","平行光を入れる");
    k.rod([75,Y,0],[82,Y,0],24,"dark");
    k.rod([82,Y,0],[84,Y,0],21,"glass");
    k.hoop([84,Y,0],23,2,"steel",[1,0,0]);
    broken(k,[86,Y,-2],[423,Y,-2]);
    card(k,417,Y,119,80);mount(k,417,132,0,141);
    function cells(a,key,values,label,mat){
      const at=(_,i)=>[a+37*i,191,47];
      k.box([a+74,191,24],192,55,38,"slate");
      for(const [i,v] of values.entries()){
        const pt=at(v,i),on=i===(key==="x"?q.i:q.j);
        k.hoop(pt,15.8,on?3:1.5,on?"glow":mat);
        // Edge-on cross section of the lens in the storage cell.
        lens(k,pt,12,55/v,mat);
        k.box([pt[0],207,52],11,2,3,mat);
        if(v>0)k.box([pt[0],207,52],2,10,3,mat);
      }
      pin(k,q,key,label,at);
    }
    cells(71,"x",q.xs,"凸レンズを交換","steel");
    cells(258,"z",q.zs,"凹レンズを交換","brass");
    // In the contact limit, both angular changes take place at the
    // shared principal plane. Draw a signed scale in dioptres.
    ruler(k,[89,151,28],288,18,false,3,12);
    const pos=v=>233+16*v;
    k.box([233,151,32],2,18,5,"ray");
    if(ref)k.box([pos(ref.ys[0]),158,35],4,13,5,"uv");
    if(q.show){
      const D=q.ys[0];
      for(const sign of [-1,1]){
        const h=19*sign;
        pulse(k,[[82,Y+h,0],[X,Y+h,0],[414,Y+h*(1-D*(414-X)/700),0]],q.t,"sun");
      }
      k.box([pos(D),145,36],4,17,5,"glow");
    }
  });

  solid("measure-photometry-inverse-square",(k,q)=>{
    k.view(-12,13,[236,120,0],462);
    k.baseplate(240,222,430,151);
    const ref=q.reference,X=82,Y=172,s=44,C=[X+2*s,Y,0],at=h=>[X,Y-h*s,0],src=at(q.x);
    foot(k,X-20,29,-19);
    for(const h of [Y-3*s,Y])k.rod([X-36,h,-16],[X-20,h,-19],2.1,"slate");
    ruler(k,[X-36,Y-3*s,-13],3*s,6,true,2,15);
    k.box([src[0]-20,src[1],-15],23,16,25,"brass");
    const sourceBack=(h,a)=>polar(at(h),-a,Math.atan(h/2));
    k.rod(sourceBack(q.x,22),src,8,"slate",13);
    k.ball(src,8,q.show?"sun":"ceramic");
    pin(k,q,"x","投光器を上下",at);
    k.box([C[0]+4,Y,0],9,92,72,"ceramic");
    k.box([C[0]+11,Y,0],7,94,77,"slate");
    k.rod(C,[C[0]-4,Y,0],10,"dark");
    broken(k,[X,Y,-7],C);
    // Light output is set on the lamp supply. A rotary dial supports
    // nonuniform candela settings without changing the source position.
    const knob=[271,151,31],set=cd=>polar(knob,46,pi*(.78+1.44*(cd-400)/1200));
    k.box([270,152,0],110,128,41,"slate");
    axle(k,[271,151,23],50,9,"dark");
    k.hoop([271,151,27],51,2.1,"chrome");
    axle(k,knob,8,11,"brass");
    for(const cd of q.zs)k.rod(set(cd),blend(set(cd),knob,.22),1.8,"steel");
    k.rod(knob,set(q.z),3.6,"brass");k.ball(set(q.z),8,"hot");
    pin(k,q,"z","光度を調節",set);
    k.box([270,109,-6],78,14,17,"steel");
    k.path([[259,205,0],[259,216,0],[62,216,0],[62,182,-9]],3,"rubber");
    const read=[171,115,13];
    axle(k,read,13,30,"brass");k.box([171,115,31],12,15,7,"hot");
    k.mark("展示面の中心を測る",[171,115,31],"read");
    if(ref)k.rod(at(ref.x),[C[0],Y,-5],1.3,"uv");
    foot(k,385,107,-29);
    k.box([384,108,-7],82,174,17,"slate");
    ruler(k,[394,108-72,4],144,20,true,5,21);
    const meter=lx=>180-.36*lx;
    if(q.show){
      const [E,a]=q.ys;
      pulse(k,[src,C],q.t,"sun",1.3+q.z/1200);
      arc(k,C,28,pi,pi+a*rad,14,"glow",2);
      k.box([364,180-.18*E,7],11,.36*E,6,"sun");
      k.rod([361,meter(E),14],[391,meter(E),14],5.7,"glow",0);
    }
    if(ref)k.rod([422,meter(ref.ys[0]),15],[399,meter(ref.ys[0]),15],5.4,"uv",0);
  });

  solid("measure-prism-spectrometer",(k,q)=>{
    k.view(9,13,[239,124,0],464);
    k.baseplate(240,222,438,151);
    const ref=q.reference,X=236,Y=106,top=21,lower=173,T=a=>Math.tan(a*rad/2);
    const h=(lower-top)*T(q.x),w=(Y-top)*T(q.x);
    const apex=[X,top,0],pick=a=>[X-(lower-top)*T(a),lower,34];
    k.prism([[X,top],[X-h,lower],[X+h,lower]],0,44,"glass");
    for(const s of [-1,1]){
      k.rod(apex,[X+s*h,lower,0],2.5,"chrome");
      k.box([X+s*h,lower,0],17,11,70,"brass");
    }
    k.rod([X-h,lower,0],[X+h,lower,0],2.7,"steel");
    arc(k,apex,55,pi/2-q.x*rad/2,pi/2+q.x*rad/2,22,"brass",2);
    k.box([X,183,0],202,13,68,"slate");
    k.rod([X,219,0],[X,189,0],38,"dark",29);
    pin(k,q,"x","頂角を替える",pick);
    // At minimum deviation the internal ray is parallel to the base.
    // Keep both arms level until measuring to hide the index of refraction.
    const a=q.show?q.ys[0]*rad/2:0;
    for(const side of [-1,1]){
      const p=[X+side*w,Y,0],head=theta=>[X+side*(w+100*Math.cos(theta)),Y+100*Math.sin(theta),0];
      const tube=polar(head(a),side*31,side*a);
      foot(k,tube[0],tube[1],-16);
      k.rod(head(a),tube,12,"slate");
      k.rod(head(a),blend(head(a),tube,.25),14,"brass");
      if(side<0){
        k.box([tube[0],tube[1]-13,0],20,11,17,"hot");
        k.mark("最小偏角を探す",[tube[0],tube[1]-13,0],"read");
      }
      if(ref){
        const h=(Y-top)*T(ref.x),d=ref.ys[0]*rad/2;
        k.rod([X+side*h,Y,-7],[X+side*(h+100*Math.cos(d)),Y+100*Math.sin(d),-7],1.5,"uv");
      }
      if(q.show){
        const theta=q.x*rad/2;
        broken(k,polar(p,side*37,-side*theta),polar(p,-side*37,-side*theta),"steel");
        if(side===1)pulse(k,[[2*X-head(a)[0],head(a)[1],0],[X-w,Y,0],p,head(a)],q.t,"sun");
      }
    }
    // A magnified vernier reports the complete deviation angle.
    k.box([X,200,50],333,33,18,"slate");
    ruler(k,[86,200,62],300,30,false,5,13);
    const vernier=d=>86+5*(d-10);
    if(q.show)k.box([vernier(q.ys[0]),194,67],4,18,4,"glow");
    if(ref)k.box([vernier(ref.ys[0]),206,67],4,18,4,"uv");
  });

  solid("measure-fresnel-diffraction",(k,q)=>{
    k.view(-24,16,[239,118,0],469);
    k.baseplate(240,222,434,153);rail(k,150);
    const ref=q.reference,X=127,Y=81,r=25,L=34,S=d=>X+L*d;
    const screen=S(q.x),at=d=>[S(d),143,29];
    mount(k,62,Y,0,150);emitter(k,81,Y,0,q.show,"glow","円孔を照射");
    k.rod([70,Y,0],[75,Y,0],31,"dark");
    k.rod([75,Y,0],[77,Y,0],29,"glass");
    k.hoop([77,Y,0],30,2,"steel",[1,0,0]);
    mount(k,X,Y+52,0,150,13);
    k.lathe([X,Y,0],[[r,-4],[54,-4],[54,4],[r,4],[r,-4]],"slate",[1,0,0]);
    k.hoop([X,Y,0],r,2.4,"brass",[1,0,0]);
    card(k,screen,Y,113,79);mount(k,screen,138,0,150,13);
    k.box([screen,143,21],13,14,29,"brass");
    pin(k,q,"x","スクリーンを移動",at);
    if(ref)k.box([S(ref.x),143,-31],4,26,5,"uv");
    // The microscope enlarges the aperture in the transverse direction.
    // Only the phase instrument uses a²/(λL), with Δφ≈πN, not the two
    // apparent segment lengths in the non-isometric drawing.
    const centre=[111,205,36],pos=N=>polar(centre,50,pi*(1+N));
    k.box([235,191,19],383,58,19,"slate");
    arc(k,centre,50,pi,tau,30,"chrome",2.1);
    for(let i=0;i<=10;i++)k.rod(pos(i/10),blend(pos(i/10),centre,.15),1.5,"steel");
    k.rod(centre,pos(0),2.1,"sun");
    const meter=N=>196+214*N;
    ruler(k,[196,188,31],214,20,false,2,16);
    k.box([meter(.1),188,36],2.6,29,4,"ray");
    if(ref){
      k.box([meter(ref.ys[0]),197,41],4,16,4,"uv");
      k.hoop(pos(ref.ys[0]),5.5,1.7,"uv");
    }
    if(q.show){
      for(const s of [-1,0,1]){
        const y=Y+r*s;
        k.arrow([75,y,0],[X-6,y,0],1.6,"glow");
        const origin=[X,y,0],target=[screen,Y,0],c=s?"glow":"sun";
        k.path([origin,target],1.3,c);
        // Rays converge onto a single axial detector, not three
        // independently coloured samples at the same point.
        if(q.t<1)k.ball(blend(origin,target,q.t),3.4,c);
        else if(!s)k.ball(target,3.4,"chalk");
      }
      k.arrow(centre,pos(q.ys[0]),2.1,"glow");
      k.box([meter(q.ys[0]),181,41],4,17,4,"glow");
    }
  });

  solid("measure-lens-focal-measurement",(k,q)=>{
    k.view(-18,14,[237,120,0],472);
    k.baseplate(240,222,441,158);rail(k,155);
    const ref=q.reference,P=[24,30,36,60],Q=[40,20,36,12],s=5,X=54,Y=85,h=27;
    const p=P[q.i],d=Q[q.i],lensX=X+s*p,screen=lensX+s*d;
    mount(k,X,91,0,155);mount(k,lensX,129,0,155);mount(k,screen,136,0,155);
    lens(k,[lensX,Y,0],45,7);
    card(k,screen,Y,111,74);
    k.arrow([X,Y,0],[X,Y-h,0],3.8,"sun");
    k.box([X,115,13],27,24,28,"dark");
    axle(k,[X,115,27],9,10,q.show?"mint":"hot");
    k.mark("鮮明な像を再現",[X,115,27],"read");
    broken(k,[X,Y,-1],[428,Y,-1]);
    // These are four distinct records, not four powers of the same lens.
    // Grooves on each holder preserve both calibrated spans.
    for(let i=0;i<4;i++){
      const x=89+99*i;
      k.box([x,196,27],91,41,51,i===q.i?"brass":"slate");
      k.box([x,196,54],77,21,5,"rubber");
      k.box([x-35+P[i]/2,191,58],P[i],5,3,"sun");
      k.box([x-35+Q[i]/2,201,58],Q[i],5,3,"ray");
    }
    pin(k,q,"x",["結像記録 A","結像記録 B","結像記録 C","結像記録 D"][q.i],(_,i)=>[89+99*i,196,54]);
    ruler(k,[X,163,21],360,36,false,6,11);
    for(const x of [X,lensX,screen])k.box([x,158,25],3.5,18,5,x===lensX?"brass":"steel");
    if(ref)k.box([X+s*(P[ref.i]+ref.ys[0]),150,30],4,24,5,"uv");
    if(q.show){
      const tip=[X,Y-h,0],B=[screen,Y+h*d/p,0],F=[lensX+s*q.ys[0],Y,0];
      pulse(k,[tip,[lensX,Y-h,0],B],q.t,"sun");
      k.rod(tip,B,1.5,"glow");
      k.arrow([screen-3,Y,0],[screen-3,B[1],0],2.7,"glow");
      broken(k,F,[F[0],152,0],"ray",1.25);
      k.ball(F,5,"ray");
    }
  });

  solid("measure-apparent-depth",(k,q)=>{
    k.view(9,13,[238,119,0],466);
    k.baseplate(240,222,430,141);
    const ref=q.reference,X=185,Y=72,s=7,D=s*q.x;
    // The liquid, viewing lens and illumination are identical for every
    // blind run. The small paraxial pupil is independent of the sample.
    bath(k,[202,216,0],270,161,93,212-Y,"haze");
    k.rod([68,Y,0],[336,Y,0],1.6,"ray");
    const point=h=>[X,Y+s*h,0],slot=h=>[84,Y+s*h,52];
    k.rod([84,62,43],[84,207,43],3.8,"steel");
    k.box(slot(q.x),28,11,17,"brass");
    k.rod(slot(q.x),point(q.x),2.3,"chrome");
    k.ball(point(q.x),6.3,"sun");
    pin(k,q,"x","目盛板を下ろす",slot);
    foot(k,261,24,-45);
    k.rod([261,27,-45],[185,27,-12],5,"steel");
    k.rod([X,17,0],[X,36,0],17,"slate");
    k.rod([X,36,0],[X,43,0],16,"brass");
    axle(k,[X,26,19],10,15,"hot");
    k.mark("軸付近から観察",[X,26,19],"read");
    ruler(k,[295,Y,51],s*18,18,true,3,20);
    k.box([287,Y+D,55],35,3.5,5,"sun");
    if(ref)k.box([308,Y+s*ref.ys[0],58],31,4,4,"uv");
    // Magnified separation allows adjacent liquids to be compared,
    // without moving the object or overstating the displacement.
    foot(k,399,78,-29);
    k.box([395,114,-8],62,155,23,"slate");
    ruler(k,[396,48,9],133,14,true,2,21);
    const meter=h=>48+9.5*h;
    if(q.show){
      const depth=q.ys[0],v=point(depth);
      for(const sign of [-1,1]){
        const dx=.077*D*sign,b=[X+dx,Y,0];
        pulse(k,[point(q.x),b,[X+dx*(1+(Y-43)/(s*depth)),43,0]],q.t,"sun");
        broken(k,b,v,"glow",1.3);
      }
      k.hoop(v,7,2.4,"glow");
      broken(k,v,[267,v[1],41],"glow",1.05);
      k.box([287,v[1],58],35,3.5,5,"glow");
      k.rod([364,meter(depth),15],[393,meter(depth),15],5,"glow",0);
    }
    if(ref)k.rod([425,meter(ref.ys[0]),15],[398,meter(ref.ys[0]),15],5,"uv",0);
  });

  solid("measure-plane-mirror",(k,q)=>{
    k.view(-14,11,[237,118,0],471);
    k.baseplate(240,222,437,147);
    const ref=q.reference,X=82,M=233,V=2*M-X,floor=216,H=h=>floor-h,Y=H(q.x),top=Y-q.z;
    const eye=[X,H(168),0];
    k.box([225,floor+2,0],355,5,43,"steel");
    function person(x,ghost){
      const coat=ghost?"haze":"blue",body=ghost?"glass":"ceramic";
      k.ball([x,H(166),-6],12,body,14,11);
      k.ball([x+(ghost?-10:10),H(164),-6],4.5,body,3,4);
      k.rod([x,H(153),-6],[x,H(141),-6],6,body);
      k.rod([x,H(145),-6],[x,H(89),-6],16,coat,12);
      for(const d of [-1,1]){
        k.path([[x,H(141),-6+d*6],[x+20*d,H(118),-6+d*8],[x+24*d,H(98),-6+d*8]],5,coat);
        k.ball([x+24*d,H(94),-6+d*8],5,body,7,5);
        k.rod([x,H(90),-6+d*6],[x+9*d,H(6),-6+d*8],7,ghost?"glass":"slate",5);
        k.ball([x+9*d,H(4),-6+d*8],8,ghost?"glass":"dark",4,5);
      }
      if(!ghost){
        axle(k,eye,6.8,25,"brass");axle(k,[x,H(168),17],4,10,"hot");
        k.mark("目の高さで確認",[x,H(168),17],"read");
      }
    }
    person(X,false);
    k.box([M+11,117,-26],6,199,8,"slate");
    k.box([M+6,Y-q.z/2,0],9,q.z,46,"glass");
    k.box([M+1,Y-q.z/2,0],2,q.z,45,"chrome");
    for(const a of [Y,top])k.box([M+9,a,-4],18,4,52,"brass");
    // Separate magnified fine drives. Raising the mount translates
    // both edges; the upper screw extends only the upper edge.
    const low=v=>[191,191-3*(v-70),31],high=v=>[286,90-3.7*(v-80),25];
    for(const [at,vs,active,a] of [[low,q.xs,q.x,Y],[high,q.zs,q.z,top]]){
      const u=at(vs[0]),v=at(vs[vs.length-1]);
      k.rod(u,v,3.2,"chrome");
      for(const n of vs)k.box(at(n),15,2,7,"steel");
      k.box(at(active),23,11,19,"brass");
      k.rod(at(active),[M+8,a,19],2,"steel");
    }
    pin(k,q,"x","鏡の台を上下",low);pin(k,q,"z","鏡を伸縮",high);
    if(ref)for(const h of [ref.x,ref.x+ref.z])k.box([M+6,H(h),24],29,3,5,"uv");
    if(q.show){
      // The faint full-height silhouette is a construction behind the
      // mirror. Continue a dashed line only for rays the eye can receive.
      person(V,true);
      for(const [i,h] of [0,180].entries()){
        const a=[X,H(h),0],b=[M,H((168+h)/2),0],within=q.ys[i]>=0;
        if(within){
          pulse(k,[a,b,eye],q.t,i?"sun":"glow");
          broken(k,b,[V,a[1],0],i?"sun":"glow");
          k.hoop([M,b[1],25],5,1.65,"glow");
        }else{
          pulse(k,[a,b],q.t,"steel");
          for(const side of [-1,1])k.rod([M-6,b[1]+side*6,25],[M+6,b[1]-side*6,25],1.9,"laser");
        }
      }
    }
  });

  solid("measure-brewster-angle",(k,q)=>{
    k.view(9,14,[239,119,0],464);
    k.baseplate(240,222,435,144);
    const ref=q.reference,X=183,Y=138,C=[X,Y,0],at=angle=>polar(C,112,-pi/2-angle*rad);
    bath(k,[X,218,0],291,95,74,214-Y,"haze");
    k.rod([39,Y,0],[327,Y,0],1.6,"ray");
    broken(k,[X,20,-2],[X,208,-2]);
    for(const angle of [-81,81]){
      const p=at(angle);
      k.rod(p,[p[0],Y-15,-37],3.8,"slate");
      k.box([p[0],Y-15,-37],19,6,11,"brass");
    }
    arc(k,C,112,-pi*.95,-pi*.05,52,"chrome",2.4);
    for(let i=-8;i<=8;i++){
      k.rod(at(10*i),blend(at(10*i),C,.08),1.6,"steel");
    }
    const src=at(q.x),sensor=at(-q.x);
    k.rod(src,blend(src,C,-.155),11,"brass",13);
    k.ball(src,7,"hot");pin(k,q,"x","偏光源を回す",at);
    k.rod(sensor,blend(sensor,C,-.155),13,"dark",10);
    k.hoop(sensor,12,2.6,"chrome",[C[0]-sensor[0],C[1]-sensor[1],0]);
    k.box([sensor[0],sensor[1],17],17,12,9,"mint");
    k.mark("反射光を測る",[sensor[0],sensor[1],17],"read");
    foot(k,389,117,-29);
    k.box([385,111,-7],81,179,19,"slate");
    // Seven equal decades from 10⁻⁵ to 10² percent. At 53° there
    // is still a residual reflection; no setting is exactly Brewster's.
    ruler(k,[396,39,6],147,14,true,2,21);
    const meter=v=>39+21*(2-Math.log10(v));
    if(ref){
      k.rod([420,meter(ref.ys[0]),15],[397,meter(ref.ys[0]),15],5.2,"uv",0);
      k.hoop(at(-ref.x),7,1.8,"uv");
    }
    if(q.show){
      const R=q.ys[0],r=Math.asin(.75*Math.sin(q.x*rad));
      pulse(k,[src,C,[X+65*Math.tan(r),Y+65,0]],q.t,"sun");
      if(R<.1)broken(k,C,sensor,"steel",1.25);
      else k.rod(C,sensor,.9+.68*Math.sqrt(R),"laser");
      // The logarithmic instrument is the low-light witness. The
      // detector's optical face itself uses linear reflected power.
      k.rod(sensor,blend(sensor,C,.025),9,colour(R,.14*R,.04*R));
      k.box([362,(186+meter(R))/2,10],10,186-meter(R),4,"laser");
      k.box([378,meter(R),13],38,4,4,"glow");
    }
  });
})(window.ProbeLab);
