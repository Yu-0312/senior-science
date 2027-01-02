/* Laboratory hardware for electricity, magnetism and modern physics.
   Readouts, instrument positions and paths come from the same observation as
   em-studio. The shared parts here use board coordinates with Z toward us. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {sin,cos,PI,sqrt,abs,hypot,min,max,exp,round}=Math,tau=2*PI;
  const rad=a=>a*PI/180,clamp=(v,a,b)=>max(a,min(b,v));
  const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  const blend=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
  const along=(x,y,r,t,z=0)=>[x+r*cos(t),y+r*sin(t),z];
  const X=[1,0,0],Y=[0,1,0];
  const cap=(k,x,y,z,r,d,c)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,c);
  function dial(k,x,y,z,r,a,c="steel"){
    cap(k,x,y,z+2,r+2,5,"rubber");
    cap(k,x,y,z+8,r,12,c);
    // The engraved radial slot reaches the rim. A contrasting enamel
    // pointer remains visible when the turned face reflects a dark wall.
    const u=sin(a),v=-cos(a),p=t=>[x+u*r*t,y+v*r*t,z+14.7];
    k.beam(p(.08),p(.98),max(3,r*.25),2,"rubber");
    k.beam([x+u*r*.61,y+v*r*.61,z+16],[x+u*r*.97,y+v*r*.97,z+16],max(1.9,r*.13),1.1,"chalk");
  }
  // A fixed linear ruler is one moulded part. Its small engraved teeth
  // share an edge and a mesh even while the student moves the cursor.
  function rule(k,[x,y,z],n,pitch,major,length,finish="ceramic",vertical=false,offset=0){
    const point=(u,t)=>vertical?[x-t,y+u]:[x+u,y-t];
    const outline=[];
    for(let i=0;i<=n;i++){
      const large=(i+offset)%major===0,u=i*pitch,w=large?1.1:.74,h=length*(large?1:.53);
      outline.push(point(u-w,0),point(u-w,h),point(u+w,h),point(u+w,0));
    }
    outline.push(point(n*pitch+1.35,-1.05),point(-1.35,-1.05));
    k.prism(outline,z,1.25,finish);
  }
  // Marks sit just outside the knob and follow its calibrated detents.
  function dialScale(k,x,y,z,r,lo,hi,n,color="ceramic"){
    for(let j=0;j<=n;j++){
      const a=lo+(hi-lo)*j/n,t=!j||j===n||n===2*j?7:3.8;
      k.box([x+(r+t/2)*sin(a),y-(r+t/2)*cos(a),z],t>6?2.9:2,t,1.6,color,a);
    }
  }
  function lug(k,x,y,z,c="brass"){
    cap(k,x,y,z+3,7.5,6,"rubber");
    cap(k,x,y,z+9,5.6,9,c);
    cap(k,x,y,z+14,2.7,1,"dark");
  }
  function cable(k,a,b,c,sag=21,depth=28,r=2.4){
    k.path(steps(20,t=>{
      const [x,y,z]=blend(a,b,t),u=4*t*(1-t);
      return [x,y+sag*u,z+depth*u];
    }),r,c);
  }
  function resistor(k,a,b,value,body="ceramic",r=8){
    const p=t=>blend(a,b,t);
    k.rod(a,b,1.8,"chrome");k.rod(p(.18),p(.82),r,body);
    for(const t of [.16,.77])k.rod(p(t),p(t+.07),r+.35,"steel");
    if(value){
      const colors=["rubber","wood","red","hot","sun","mint","blue","violet","slate","chalk"];
      const scale=Math.floor(Math.log10(value))-1,pair=round(value/10**scale);
      const digits=[Math.floor(pair/10),pair%10,scale===-1?"brass":scale];
      digits.forEach((d,j)=>k.rod(p(.29+.115*j),p(.345+.115*j),r+.3,colors[d]||d));
      k.rod(p(.66),p(.7),r+.35,"brass");
    }
  }
  function poleLetter(k,x,y,z,north,size=1){
    const strokes=north?[[-6,8],[-6,-8],[6,8],[6,-8]]:
      [[6,-8],[-4,-8],[-6,-6],[-6,-2],[-4,0],[4,0],[6,2],[6,6],[4,8],[-6,8]];
    k.path(strokes.map(([u,v])=>[x+size*u,y+size*v,z]),1.65*size,"chalk");
  }
  function blade(k,a,b,closed){
    for(const [x,y,z] of [a,b])lug(k,x,y,z);
    const hinge=[a[0],a[1],a[2]+13],tip=blend(hinge,[b[0],b[1],b[2]+13],closed?1:.75);
    if(!closed)tip[2]+=.65*hypot(b[0]-a[0],b[1]-a[1]);
    k.beam(hinge,tip,5,7,"brass");k.rod(tip,[tip[0],tip[1],tip[2]+12],5,"red");
    return tip;
  }
  function lamp(k,x,y,z,r,power,on="sun"){
    const light=power?on:"copper";
    k.rod([x,y,z],[x,y,z+r*.7],r*.72,"ceramic",r*.45);
    for(let i=0;i<3;i++)cap(k,x,y,z+r*(.7+.14*i),r*.44,r*.11,"brass");
    k.ball([x,y,z+1.55*r],r,"glass",r,1.16*r);
    for(const d of [-1,1])k.rod([x,y+d*r*.24,z+r],[x,y+d*r*.3,z+r*1.75],1.2,"steel");
    k.coil([x,y-r*.3,z+r*1.75],[x,y+r*.3,z+r*1.75],2.8,4,power?1.9:.85,light);
    if(power)k.ball([x,y,z+1.75*r],min(.44,sqrt(power)*.16)*r,on);
  }
  function meter(k,x,y,z,w,v,color="red",ticks=8){
    // Normalized needle deflection in [-1,1]. A disconnected probe has no needle.
    const h=w*.64,H=y+h*.31,r=w*.46,face=z+2;
    k.box([x,y,z-w*.14],w,h,w*.28,"dark");
    k.box([x,y,z],w*.94,h*.91,2,"steel");
    k.box([x,y,z+1],w*.89,h*.84,1.1,"ceramic");
    const p=(a,t,d=0)=>[x+sin(a)*r*t,H-cos(a)*r*t,face+d];
    k.path(steps(16,u=>p(1.88*(u-.5),1)),max(.55,w*.006),"slate");
    for(let j=0;j<=ticks;j++){
      const a=1.88*(j/ticks-.5),major=!(j%2)||j===ticks;
      k.box(p(a,major?.89:.945),max(1.4,w*(major?.025:.016)),r*(major?.23:.12),1.15,major?"dark":"slate",a);
    }
    if(v!=null){
      // A broad heel and a fine tip avoid hiding the divisions at the stop.
      const a=.94*clamp(v,-1,1);
      k.rod(p(a,0,1.65),p(a,.976,1.65),max(1.65,w*.021),color,max(.75,w*.009));
      // A needle at the last tick may still be within range. Only a true
      // overrun exposes the outward flag beneath the stop. Ignore roundoff,
      // e.g. a stored 0.30000000000000004 V on the 0.3 V scale.
      if(abs(v)>1+1e-9){
        const d=w*Math.sign(v),u=y+.14*w;
        k.prism([[x+.27*d,u-.077*w],[x+.408*d,u],[x+.27*d,u+.077*w]],face+1.5,1.6,"red");
      }
    }else{
      // An unobserved or disconnected meter exposes its shutter, never
      // a centred pointer that could be mistaken for a reading of zero.
      k.box([x,y+.03*w,face+1],w*.25,w*.077,2,"slate");
      k.box([x,y+.03*w,face+2.5],w*.15,max(1.5,w*.018),1,"chalk");
    }
    cap(k,x,H,face+2,w*.047,4,"brass");
    k.box([x,y,face+5],w*.89,h*.84,1.15,"glass");
  }
  // Insulated rails support a real panel, leaving the lower edge clear for cables.
  function rack(k,x,y,z,w,h,finish="slate"){
    k.box([x,y,z-6],w,h,12,finish);
    for(const s of [-1,1]){
      const a=x+s*(w/2-19),bottom=y+h/2;
      k.box([a,bottom+8,z-10],14,20,41,"steel");
      k.box([a,bottom+19,z+3],35,8,95,"rubber");
      for(const b of [y-h/2+8,bottom-8])cap(k,a,b,z+.5,3,2,"chrome");
    }
  }
  function field(k,x,y,z,s,r=7){
    k.hoop([x,y,z],r,1,"blue");
    if(s>0)k.ball([x,y,z],2.3,"ray");
    else if(s<0)for(const d of [-1,1])k.rod([x-4,y-4*d,z],[x+4,y+4*d,z],1.15,"ray");
  }

  // Project the original controls onto physical rails without changing
  // calibration. A knob follows the actual angular sweep of its pointer.
  const face=(x0,y0,x1,y1,z,u=x0,v=y0,w=x1,h=y1)=>[
    [x0,y0,z,u,v],[x1,y0,z,w,v],[x1,y1,z,w,h],[x0,y1,z,u,h]
  ];
  function knob(k,label,key,x,y,z,r,angle,a,b,low,high){
    const point=t=>[x+r*sin(t),y-r*cos(t),z];
    k.slide(label,point(angle),key,steps(24,u=>[...point(a+u*(b-a)),...blend(low,high,u)]));
  }

  solid("coulomb",(k,[x,y,s,test,...angles])=>{
    const {rod,ball,box,mark}=k;
    k.view(19,14,[240,126,3],443);
    k.baseplate(240,218,406,121);
    for(const [a,r,c] of [[90,23,"red"],[390,30,s>0?"red":"blue"]]){
      rod([a,218,0],[a,211,0],21,"rubber",17);
      rod([a,211,0],[a,123,0],6,"glass");
      for(let j=0;j<4;j++)rod([a,182+j*6,0],[a,185+j*6,0],10,"ceramic");
      ball([a,120,0],r,c);
      // Enamel follows the sphere. The sign extends past the centre
      // grip on the switchable source, including on a narrow display.
      for(const vertical of c==="red"?[false,true]:[false]){
        k.path(steps(10,t=>{
          const u=1.3*r*(t-.5);
          return [a+(vertical?0:u),120+(vertical?u:0),sqrt(r*r-u*u)+.5];
        }),2.15,"chalk");
      }
    }
    // A dielectric gantry moves the small probe in the charge plane.
    for(const a of [50,430])k.stand(a,32,-37,218);
    rod([47,33,-37],[433,33,-37],3.6,"chrome");
    box([x,34,-37],29,19,22,"dark");
    rod([x,34,-37],[x,34,0],4,"brass");
    rod([x,34,0],[x,y-8,0],1.9,"chalk");
    ball([x,y,0],11,"brass");
    for(const [w,h]of [[12,2.4],[2.4,12]])box([x,y,11],w,h,2,"chalk");
    // Read the probe position against the same ruler as the two sources.
    box([240,216,37],321,2,20,"dark");
    for(let j=0;j<=12;j++)box([90+j*25,214,37],j%2?1.7:2.7,2,j%2?8:15,"ceramic");
    k.prism([[x-8,199],[x+8,199],[x,213]],37,5,"brass");
    rod([x,212,37],[x,214,37],3,"hot");
    box([x,34,-23],12,14,7,"brass");
    const force=(u,v,z,length,c)=>{
      let a=0,b=0;
      for(const [x0,q] of [[90,1],[390,4*s]]){
        const g=225000*q/hypot(u-x0,v-120)**3;a+=g*(u-x0);b+=g*(v-120);
      }
      const d=length/(hypot(a,b)+.3);
      k.arrow([u,v,z],[u+a*d,v+b*d,z],2,c);
    };
    force(x,y,11,42,"glow");
    const h=(a,q)=>225000*q*(x-a)/hypot(x-a,y-120)**3;
    const l=h(90,1),r=h(390,4*s),scale=59/max(40,abs(l),abs(r));
    for(const [a,q,c]of [[141,l,"red"],[339,r,s>0?"red":"blue"]]){
      box([a,221,63],135,16,5,"rubber");box([a,221,66],2,15,3,"chalk");
      k.arrow([a,221,69],[a+scale*q,221,69],2,c);
    }
    if(k.tools.has("kick")){
      const point=(i,d,z)=>along(301,120,d,-rad(15*i),z);
      const last=angles.at(-1)??3;
      rod([301,218,30],[301,120,30],3,"chrome");
      cap(k,301,120,40,48,10,"slate");
      k.hoop([301,120,46],47,2,"chrome");
      for(let j=0;j<24;j++)rod(point(j,38,46),point(j,45,46),j%6?1:2,j%6?"steel":"ceramic");
      for(const [j,i] of angles.entries()){
        const a=rad(15*i),X=x+20*cos(a),Y=y-20*sin(a),c=j===angles.length-1?"sun":"ray";
        ball([X,Y,17],4.5,c);force(X,Y,17,32,c);
        rod([301,120,49],point(i,33,49),2.2,c);
      }
      const p=point(last,41,53);
      rod([301,120,50],p,2.6,"brass");ball(p,5,"hot");
      k.pad("変位の方向盤",p,"kick",face(257,76,345,164,53));
    }else if(k.final)for(const [flag,dx,dy,key,c] of [[1,20,0,"right","ray"],[2,0,-20,"up","uv"]]){
      const p=[x+dx,y+dy,16];
      if(test&flag){ball(p,5,c);force(p[0],p[1],16,40,c);}
      else if(k.tools.get(key)?.apply){
        k.hoop(p,6,1.5,c);
        mark(flag===1?"水平方向にずらす":"鉛直方向にずらす",p,key);
      }
    }
    k.pad("正の試験電荷",[x,y,11],"probe",face(145,65,335,175,11));
    mark("符号を替える帯電球",[390,120,30],"sign");
    if(!k.final)mark("絶縁支柱",[90,183,8]);
  });

  solid("ohms",(k,[m,on,v,tie])=>{
    const {box,rod,mark}=k;
    k.view(-20,20,[239,126,0],453);
    rack(k,240,116,0,438,171,"dark");
    const section=[2,3,5].map((r,j)=>m>>j&1?r:0),shared=k.final&&tie!=null;
    const shunt=j=>shared&&j>=min(tie,2)&&j<max(tie,2);
    const g=7.5/(7.5+section.reduce((s,n,j)=>s+(shunt(j)?n:0),0));
    const weight=j=>shunt(j)?g:1;
    const total=2+section.reduce((s,n,j)=>s+n*weight(j),0),I=on*v/total;
    for(const [i,r] of [2,3,5].entries()){
      const x=125+i*108,enabled=!!(m&(1<<i)),a=x-39,b=x+39;
      const hot=shared&&enabled&&r*(weight(i)*I)**2>4;
      const tip=blade(k,[a,68,0],[b,68,0],!enabled);
      for(const h of [a,b])rod([h,68,6],[h,119,6],2.5,"copper");
      resistor(k,[a,119,6],[b,119,6],r,hot?"hot":enabled?"ceramic":"slate",9);
      if(i<2)rod([b,68,6],[a+108,68,6],2.5,"copper");
      mark(r+" Ω",tip,"r"+i);
    }
    if(shared){
      const at=j=>[86+98*j,30,22],clip=at(tie);
      const poles=[86,179,287,380];
      for(let j=0;j<4;j++){
        rod([poles[j],68,6],at(j),1.7,"copper");
        cap(k,...at(j),5,7,"brass");
      }
      const left=[195,10,20],right=[276,10,20];
      resistor(k,left,right,7.5,7.5*(I*(1-g))**2>4?"hot":"ceramic",8);
      cable(k,left,[...clip.slice(0,2),36],"blue",10,11);
      rod(right,at(2),2.6,"brass");
      box([clip[0],30,32],12,11,19,"blue");
      k.slide("分流用クリップ",[clip[0],30,42],"tie",[[86,30,42,86,18],[380,30,42,392,18]]);
    }
    // Same fractions as the voltage strip on the calibrated diagram.
    box([280,144,4],228,13,7,"rubber");
    rule(k,[168,156,6],10,22.4,5,6,"steel");
    let x0=168;
    if(on)for(const [j,value]of [2,3,5,2].entries())if(j===3||m&(1<<j)){
      const w=value*weight(j)*224/total;
      box([x0+w/2,144,9],w-1,6,3,["ray","violet","sun","glow"][j]);x0+=w;
    }
    const power=2*(on*v/total)**2;
    lamp(k,422,116,0,21,power,power>2?"laser":"sun");
    k.path([[380,68,6],[422,68,6],[422,102,6]],2.6,"copper");
    k.path([[422,130,6],[422,172,6],[309,172,6]],2.6,"copper");
    const lever=blade(k,[237,172,0],[309,172,0],!!on);
    box([94,161,13],114,64,37,"slate");
    for(const x of [51,135])lug(k,x,149,31,x<90?"red":"rubber");
    cable(k,[51,149,44],[86,68,11],"red",0,23);
    cable(k,[135,149,44],[237,172,12],"rubber",19);
    dialScale(k,92,162,32,22,-2,2,7);
    dial(k,92,162,32,19,4*(v-8.5)/7);
    knob(k,"電源つまみ",k.tools.has("regulate")?"regulate":"voltage",92,162,48,17,4*(v-8.5)/7,-2,2,[92,218],[372,218]);
    mark("主スイッチ",lever,"power");
  });

  solid("iv-measurement",(k,[p,n,a,ring])=>{
    const {box,rod,mark}=k,xs=[96,216,380],loaded=ring!=null;
    const low=min(p,n),high=max(p,n);
    const r=loaded&&low===0&&high===1?8/3:4,s=loaded&&low===1&&high===2?4:8;
    const I=12/(r+s),v=[12,I*s,0],d=p<0||n<0?null:v[p]-v[n];
    const amps=[I*r/4,I*s/8,I+(low===0&&high===2?1.5:0)][ring];
    k.view(18,25,[235,133,2],468);
    k.baseplate(236,215,437,187);
    box([241,146,-46],369,128,21,"wood");
    for(const x of xs){
      lug(k,x,115,-29);cap(k,x,115,-34,9,4,"ceramic");
    }
    for(const [x1,x2,r] of [[96,216,4],[216,380,8]]){
      resistor(k,[x1,115,-29],[x2,115,-29],r,"ceramic",11);
      if(r===8&&!(k.final&&a&&p===1&&n===2&&(!loaded||ring===1)))rod([x1+21,115,-29],[x2-21,115,-29],12,"slate");
    }
    // Three local voltages share one zero. A disconnected circuit gives
    // three equally high columns even though the probe pair reads zero.
    for(const [j,x]of xs.entries()){
      const h=3*(a?v[j]:12);
      box([x,79,-32],18,46,7,"rubber");
      if(h)box([x,98-h/2,-27],10,h,4,j===p&&j!==n?"red":j===n&&j!==p?"ray":"chalk");
      for(const dy of [0,12,24,36])box([x+8,98-dy,-27],4,1.8,2,"steel");
    }
    if(k.phase){
      box([408,53,-40],47,25,26,"slate");box([407,72,-43],8,20,11,"chrome");
      for(const [x,c] of [[399,"red"],[417,"rubber"]]){
        rod([x,43,-22],[x,57,-22],4,c);rod([x,57,-22],[x,64,-22],2,"chrome");
      }
      const at=(x,y)=>[96+(x-94)*284/298,115+(y-100)*.93,-16,x,y];
      k.pad("プローブホルダー",at(439,33).slice(0,3),loaded?"connect":"pair",[at(70,20),at(460,20),at(460,125),at(70,125)]);
    }
    // One meter in the series break. Only the separate voltmeter leads move.
    box([125,200,26],106,27,71,"slate");
    meter(k,125,157,55,105,loaded?amps*2/3-1:a?2/3:1,"red");
    dial(k,125,200,60,10,a?1.1:-1.1,"brass");
    // An ideal series voltmeter can read a full 12 V while the current
    // is zero. Keep both ranges legible outside the central switch grip.
    for(const x of [97,153]){
      const amps=x>125,selected=amps===!!a,color=selected?"glow":"steel";
      box([x,200,62],23,22,4,selected?"rubber":"dark");
      const top=amps?207:193,bottom=400-top;
      k.path([[x-6,top,65],[x,bottom,65],[x+6,top,65]],1.7,color);
      if(amps)rod([x-4,202,65],[x+4,202,65],1.45,color);
    }
    meter(k,326,159,55,130,d===null?null:a?d/12:0,"blue",12);
    box([326,207,34],130,15,43,"slate");
    if(p<0||n<0){
      k.stand(47,28,-31,214);
      for(const y of [31,73])if((y===31?p:n)<0)rod([47,y,-31],[47,y,23],3,"steel");
    }
    for(const [j,h,c] of [[p,296,"red"],[n,355,"rubber"]]){
      const tip=j<0?[47,c==="red"?31:73,23]:[xs[j],115,-16];
      const back=[tip[0]+(h===296?-31:31),tip[1]-26,31];
      lug(k,h,205,54,c);
      rod(tip,blend(tip,back,.4),2,"chrome");rod(blend(tip,back,.35),back,5,c);
      // Route the flexible leads around both instruments, leaving the
      // needle tips visible even when the probes trade places.
      const edge=c==="red"?54:413,dir=c==="red"?1:-1;
      k.path([back,[back[0]-dir*7,back[1]-5,42],[edge,56,42],[edge-5*dir,115,48],
        [edge-5*dir,193,68],[edge,205,73],[edge+dir*18,213,75],[h-20*dir,214,76],
        [h-6*dir,212,74],[h,205,69]],2.55,c);
      // Grip heights differ from tip heights. Calibrate both the current
      // grip and the row of sockets, including when a probe is on its stand.
      const upper=h===296,from=upper?36:72;
      const pin=(x,y)=>[96+(x-94)*284/298+(upper?-31:31),
        back[1]+(y-from)*(115-back[1])/(100-from),31,x,y];
      if(!k.final)k.pad(upper?"赤端子":"黒端子",back,upper?"plus":"minus",
        [pin(35,from),pin(429,from),pin(429,122),pin(35,122)]);
    }
    box([233,180,-11],49,63,57,"dark");
    for(const x of [217,249])lug(k,x,164,18,x===217?"red":"rubber");
    cable(k,[217,164,31],[96,115,-21],"red",12);
    cable(k,[249,164,31],[155,198,60],"rubber",15);
    if(loaded){
      rod([380,115,-21],[380,151,-21],2.8,"blue");
      cable(k,[380,151,-21],[87,198,58],"blue",42,14);
    }else cable(k,[380,115,-21],[87,198,58],"blue",42,14);
    if(loaded){
      // The third pickup surrounds the blue return wire after the two
      // currents have recombined. Keep the probe pair free to slide.
      const x=[111,232,380][ring],y=ring===2?134:115;
      k.hoop([x,y,ring===2?-21:-29],14,3,"brass",ring===2?Y:X);
      box([x,y-14,-14],12,11,23,"sun");
      k.slide("電流センサー",[x,y-14,-2],"ring",[[111,101,-2,112,100],[232,101,-2,244,100],[380,120,-2,418,100]]);
    }else mark("直列計器の切替",[125,200,75],"meter");
    mark("電圧計",[326,160,56]);
  });

  solid("closed-circuit-emf",(k,[i,b,j,h,resistance])=>{
    const {rod,box,mark}=k,av=t=>8-1.5*t;
    k.view(-19,18,[236,124,0],457);
    k.baseplate(239,216,424,171);
    // A sliding load changes the terminal reading. The two magnetic markers
    // store sampled currents; the independent brass dial is a fitted intercept.
    for(const x of [75,125]){
      rod([x,215,-27],[x,86,-27],23,"slate");
      rod([x,89,-27],[x,69,-27],23,"copper");
      rod([x,69,-27],[x,62,-27],10,"chrome");
      k.hoop([x,91,-27],23,2,"rubber",Y);
    }
    box([222,147,-35],123,133,58,"slate");
    meter(k,222,113,-3,111,av(i)/6-1);
    dialScale(k,204,180,-4,24,-2.025,2.025,9);
    dial(k,204,180,-4,21,(b-6.5)*.45,"brass");
    for(const x of [310,414]){
      k.stand(x,106,-31,215);
      box([x,107,-30],11,81,50,"ceramic");
    }
    rod([310,107,-30],[414,107,-30],21,"slate");
    k.coil([310,107,-30],[414,107,-30],22,19,1.8,"copper");
    rod([305,69,-30],[421,69,-30],3,"steel");
    const pick=q=>312+(1/q-.5)/1.5*100,x=pick(i);
    box([x,76,-30],9,20,16,"brass");
    rod([x,65,-30],[x,57,-30],8,"red");
    cable(k,[75,62,-27],[177,83,-30],"red",-24);
    cable(k,[125,62,-27],[310,107,-30],"rubber",-47,8);
    cable(k,[272,149,-6],[x,69,-30],"copper",18,31);
    for(const [k0,q] of [[0,j],[1,h]]){
      const z=26+29*k0;
      box([363,210,z],121,10,18,"slate");
      // Each row stores a measurement at the wiper position, hence
      // equal increments of current have unequal physical spacing.
      box([363,205,z],108,1.6,13,"rubber");
      for(let n=0;n<=6;n++)box([pick(.5+.25*n),203,z],1.75,2,n%2?7:12,"ceramic");
      if(q)box([pick(q),199,z],6,10,14,"glow");
    }
    cap(k,263,177,-3,12,7,"rubber");
    cap(k,263,177,2,9,9,"mint");
    k.slide("可変負荷",[x,59,-30],"load",steps(6,(_,n)=>[pick(.5+n/4),59,-30,160+40*n,207]));
    if(j&&h&&j!==h){
      // The first chapter compares samples. Once fitting starts, show
      // the prediction error at the older sample, as on the graph.
      const change=k.final?b+(av(h)-b)*j/h-av(j):av(h)-av(j);
      const d=clamp(change*24,-75,75);
      box([188,203,54],166,9,12,"rubber");
      box([188,197,54],2,5,12,"chalk");
      for(const x of [109,267])box([x,197,54],6,3,1.4,"chalk");
      box([267,197,54],1.4,3,6,"chalk");
      if(abs(d)>1e-6)box([188+d/2,197,54],abs(d),4,7,"violet");
      else box([188,197,54],5,6,6,"glow");
    }
    mark("端子電圧",[222,111,0]);
    mark("測定ボタン",[263,177,6],k.final?"save":"sample");
    if(k.final&&resistance!=null){
      // The blue arm is a graphical load template, not a second physical
      // load connected in parallel during acquisition.
      box([94,159,50],119,78,9,"slate");
      const point=(i,v,z)=>[46+48*i,189-5.8*v,z];
      rod(point(0,0,56),point(2,0,56),1.3,"ceramic");
      rod(point(0,0,56),point(0,11,56),1.3,"ceramic");
      rod(point(1.6,0,56),point(1.6,10,56),.8,"steel");
      const s=(av(h)-b)/h,end=min(2,s>0?(11-b)/s:2);
      if(end>0)rod(point(0,b,57),point(end,b+s*end,57),1.5,"sun");
      const tip=point(2,2*resistance,61);
      rod(point(0,0,59),tip,1.8,"ray");
      const q=b/(resistance-s);
      if(q>0&&q<=2)k.hoop(point(q,q*resistance,63),4,1.3,"chalk");
      k.ball(tip,4,"blue");
      k.slide("試算用の抵抗",tip,"line",[[...point(2,10,61),450,36],[...point(2,5,61),450,96]]);
    }
    knob(k,"切片の推定値","fit",204,180,12,20,(b-6.5)*.45,-2.025,2.025,[80,132],[80,24]);
  });

  solid("resistors",(k,[loc,mask,a,b,c,test,split])=>{
    const {box,rod,mark}=k,xs=[164,352,352],ys=[118,66,165],rails=[85,34,197];
    const sites=[[141,178],[91,118],[258,66],[258,165]],ids="ABC";
    k.view(k.final?-15:-29,k.final?11:9,[238,120,8],469);
    rack(k,239,115,-14,464,208,"slate");
    const wire=(x,y,t,s)=>rod([x,y,8],[t,s,8],2.8,"copper");
    wire(42,118,k.final?98:110,118);wire(218,118,232,118);
    const fork=split&&k.final;
    const strip=k.final&&split===2,load=strip?(c>0?b*c/(b+c):-c):0;
    const total=18/(a+load),up=c>0?total*load/b:0,down=c>0?total*load/c:total;
    for(const x of [232,436]){
      if(!fork)wire(x,66,x,165);
      cap(k,x,118,10,6,6,"brass");
    }
    if(fork&&split===2){
      const Y=t=>30+13*t,n=b+c,feed=Y(b),back=Y(n),lo=min(b,n),hi=max(b,n);
      wire(436,30,436,118);wire(329,30,436,30);lug(k,329,30,-4);
      rod([329,30,9],[329,186,9],8,"ceramic");
      for(const [p,q,col] of [[0,lo,c>0?"violet":"slate"],[lo,hi,"copper"],[hi,12,"slate"]])
        if(q>p)k.coil([329,Y(p),9],[329,Y(q),9],9.5,(q-p)*2,1.55,col);
      for(const [x,y,t,col] of [[246,feed,285,"hot"],[418,back,373,"blue"]]){
        wire(x,118,x<329?232:436,118);
        rod([x,43,9],[x,186,9],4,"chrome");
        rod([x,y,9],[x,y,23],4.5,"brass");
        box([x,y,15],13,12,17,"brass");
        rod([x,y,23],[329,y,23],3,"brass");cap(k,329,y,21,5,8,"brass");
        rod([329,y,9],[329,y,22],5,"brass");
        box([t,y,24],25,17,18,col);box([t,y,34],17,2.8,1,"ceramic");
      }
      rule(k,[311,30,2],12,13,3,10,"ceramic",true);
      if(test){
        // Arrows on the live wire indicate the two fractions of source
        // current. Moving the return above the feed bypasses the upper arm.
        const thickness=i=>1.3+1.65*i/total;
        if(c>0){
          k.arrow([345,30,17],[390,30,17],thickness(up),"glow");
          k.arrow([347,feed,30],[347,feed-min(22,13*b),30],thickness(up),"glow");
        }
        if(c)k.arrow([347,feed,30],[347,feed+Math.sign(c)*min(22,13*abs(c)),30],thickness(down),"glow");
        k.arrow([387,back,17],[410,back,17],thickness(down),"glow");
      }
      k.slide("給電クリップ "+b,[285,feed,34],"brush",[1,11].map(j=>[285,Y(j),34,285,Y(j)]));
      k.slide(test?"C の戻り "+Number(down.toFixed(2))+" A":"戻りクリップ "+n,[373,back,34],"returnTap",[1,12].map(j=>[373,Y(j),34,373,Y(j)]));
      if(test)mark("B "+Number(up.toFixed(2))+" A",[409,30,11]);
    }else if(fork){
      const y=39+17*b;
      wire(436,39,436,192);
      for(const t of [39,192]){wire(329,t,436,t);lug(k,329,t,-4);}
      rod([329,39,9],[329,192,9],9,"ceramic");
      k.coil([329,39,9],[329,y,9],10,b*2,1.75,"blue");
      k.coil([329,y,9],[329,192,9],10,c*2,1.75,"copper");
      wire(232,118,251,118);rod([251,39,9],[251,192,9],4,"chrome");
      for(let j=0;j<=9;j++)box([350,39+17*j,-1],14,2.5,2,"ceramic");
      rod([251,y,9],[251,y,22],5,"brass");
      box([251,y,15],14,13,17,"brass");
      rod([251,y,22],[330,y,22],3,"brass");cap(k,329,y,22,6,8,"brass");
      rod([329,y,9],[329,y,22],6,"brass");
      box([293,y,24],30,19,19,"hot");box([293,y,34],22,3,1,"rubber");
      if(test)for(const t of [39,192])k.arrow([343,t,17],[392,t,17],1.9,"glow");
      k.slide("B "+b+" Ω · C "+c+" Ω",[293,y,34],"fork",[[293,56,34,306,56],[293,175,34,306,175]]);
    }else for(const y of [66,165]){wire(232,y,k.final?286:298,y);wire(406,y,436,y);}
    wire(436,118,462,118);wire(462,118,462,215);
    if(k.final){
      wire(462,215,158,215);wire(123,215,42,215);
      wire(42,215,42,193);wire(42,118,42,145);
    }else{
      // The centre lines are 8 units from the jaw axis. The 2.8-radius
      // insulation clears the 13.5-unit bore without joining the leads.
      wire(42,118,42,145);wire(42,145,190,145);wire(190,145,190,170);
      wire(42,158,100,158);wire(100,158,100,170);
      wire(462,215,190,215);wire(190,215,190,186);
      wire(100,186,100,212);wire(100,212,42,212);
      for(const [y,d,color]of [[170,1,"red"],[186,-1,"blue"]]){
        rod([100,y,8],[190,y,8],2.8,color);
        k.arrow([174-12*d,y,14],[174+12*d,y,14],2.1,color==="red"?"laser":"ray");
      }
    }
    const supplyY=k.final?169:185;
    box([42,supplyY,9],42,51,34,"dark");
    // The source polarity and clamp display can be read without labels.
    box([42,supplyY,26],32,44,2,"slate");
    for(const d of [-1,1]){
      box([42,supplyY+12*d,28],14,3,2,d<0?"laser":"ray");
      rod([42,supplyY+22*d,9],[42,supplyY+27*d,9],7,d<0?"red":"rubber");
    }
    box([42,supplyY-12,28],3,14,2,"laser");
    for(let i=0;i<(fork?1:3);i++){
      const x=xs[i],y=ys[i],start=x-54,z=rails[i];
      for(const p of [start-(k.final?12:0),start+108])cap(k,p,y,0,6,30,"brass");
      if(!k.final){
        // Identical sleeves hide the colour code without changing the wiring.
        rod([start,y,8],[start+108,y,8],11,"dark");
        for(const d of [-1,1])rod([x+d*44,y,8],[x+d*50,y,8],12,"chrome");
        const [p,q]=sites[i+1];
        for(const d of [-1,1])rod([p+15*d,q,8],[p+19*d,q,8],5,mask&(1<<i)?"glow":"ceramic");
        mark(ids[i]+(mask&(1<<i)?" · "+[3,2,1][i]+" A":""),[x,y,21]);
      }else{
        // The wiper feeds the other terminal. A one-turn segment remains
        // in circuit even when the slider is at the minimum setting.
        const r=[a,b,c][i],p=start+12*(r-1);
        rod([start-12,y,9],[start+108,y,9],10,"ceramic");
        k.coil([start-12,y,9],[start+108,y,9],11,10,1.8,"copper");
        rod([start,z,17],[start+108,z,17],3.8,"chrome");
        rod([start+108,z,17],[start+108,y,9],2,"copper");
        for(let j=0;j<10;j++)box([start+12*j,z,-2],2,11,2,"ceramic");
        rod([p,z,17],[p,y,21],3.3,"brass");
        box([p,z,21],12,14,19,"hot");
        k.slide(ids[i]+" · "+r+" Ω"+(test&&strip?" · "+Number(total.toFixed(2))+" A":""),[p,z,31],"slide"+ids[i],[[start,z,31,start,z],[start+108,z,31,start+108,z]]);
      }
    }
    if(!k.final){
      const [x,y]=sites[loc];
      // At the dock opposite currents cancel. Each test gate encloses
      // only one wire. The closed jaw is perpendicular to those wires.
      k.hoop([x,y,8],17,3.5,"brass",X);
      box([x,y+(loc?21:26),25],27,loc?32:22,14,"dark");
      box([x,y+(loc?18:23),33],20,loc?12:11,2,"slate");
      if(loc)for(let j=0;j<4-loc;j++)box([x-6+j*6,y+18,35],3.6,8,2,"glow");
      else k.hoop([x,y+23,35],3.65,1.25,"glow");
      cap(k,x,y+(loc?29:32),34,3,2,"red");
      k.pad(k.atlas?"直流クランプメーター":loc?"I "+(4-loc)+" A":"2 本で 0 A",[x,y+(loc||split===1?21:32),35],split===1?"sense":"pickup",face(56,51,297,213,35));
    }else{
      for(const x of [123,158])cap(k,x,215,-9,8,10,"rubber");
      const tip=blade(k,[123,215,-5],[158,215,-5],!!test);
      const load=c>0?b*c/(b+c):-c,V=18*load/(a+load);
      // An ideal voltage monitor senses both ends of the parallel section.
      box([133,38,-10],44,29,10,"rubber");
      meter(k,133,38,11,69,test?V/9-1:null);
      k.path([[167,47,4],[204,47,4],[232,118,10]],2,"red");
      k.path([[156,17,4],[164,9,4],[441,9,4],[450,18,4],[450,106,4],[436,118,10]],2,"rubber");
      mark("通電して比較",tip,"compare");
    }
  });

  solid("capacitor",(k,[v,m,peak,seconds=0,b,r])=>{
    const pair=k.final&&b!=null;
    const {box,rod,mark}=k;
    k.view(22,13,[237,131,3],448);
    k.baseplate(240,221,426,155);
    // The double throw switch connects the plate stack to one of two RC paths.
    for(const d of [-1,1]){
      const x=240+157*d;
      box([x,153,-15],45,133,49,"dark");
      rod([x,90,-13],[x,66,-13],10,"brass");rod([x,66,-13],[x-42*d,66,-13],3,"copper");
      resistor(k,[x-34*d,66,-13],[x-111*d,66,-13],d<0?1000:pair?1000*r:2000,d<0?"hot":"ceramic",10);
      rod([240+d*46,66,-13],[240+d*46,66,21],5,"chrome");
      const key=d<0?k.tools.has("charge")?"charge":"c1":"c2";
      mark(d<0?"充電端子":"放電端子",[240+d*46,66,21],key);
    }
    box([240,142,-49],27,154,14,"slate");
    box([240,66,-40],111,11,12,"ceramic");
    for(const x of [194,286])rod([x,66,-40],[x,66,-10],4,"ceramic");
    rod([240,109,-43],[240,109,22],4,"brass");
    const target=[240+(m===1?-46:m===2?46:0),m?66:48,21];
    rod([240,109,21],target,5,"brass");cap(k,240,109,21,8,9,"chrome");
    cap(k,target[0],target[1],27,9,14,"red");
    rod([240,109,21],[240,144,21],3,"copper");
    for(const s of [-1,1]){
      const y=s<0?144:175;
      box([240,y,6],135,6,86,s<0?"copper":"steel");
      for(let i=0;i<round(v);i++)k.ball([188+i*11.6,y-7*s,47],3.9,s<0?"laser":"ray");
    }
    box([240,160,6],131,23,80,"glass");
    // A continuous witness mark retains sub-volt peaks. The two rows
    // of charge beads match the rounded count on the measuring board.
    box([240,207,6],137,18,93,"dark");
    if(v)box([182+5.8*v,206,54],11.6*v,6,2,"glow");
    rule(k,[182,215,54],10,11.6,5,5,"steel");
    box([182+11.6*peak,206,56],3,13,2,"sun");
    for(const x of [182,298])rod([x,207,5],[x,177,5],6,"ceramic");
    cable(k,[240,175,6],[84,195,5],"blue",9,17);
    if(pair){
      const cursor=290+(r-1)*23;
      rod([290,88,6],[359,88,6],2.3,"chrome");
      rule(k,[290,99,5],6,11.5,2,8);
      rod([cursor,66,-3],[cursor,88,8],3,"brass");
      box([cursor,88,10],12,12,9,"blue");
      k.slide("移送用の抵抗",[cursor,88,14],"couple",[[290,88,14,456,65],[359,88,14,456,125]]);
      for(const s of [-1,1]){
        const y=187+12*s;
        box([349,y,63],64,4,42,s<0?"copper":"steel");
        for(let j=0;j<round(b);j++)k.ball([323+5.8*j,y-6*s,84],2.4,s<0?"laser":"ray");
      }
      box([349,210,64],68,20,42,"dark");
      if(b)box([320+2.9*b,210,86],5.8*b,5,2,"ray");
      cable(k,[240,175,6],[349,199,64],"blue",9,17);
      cable(k,[397,195,5],[349,175,64],"rubber",8,11);
    }else cable(k,[240,175,6],[397,195,5],"rubber",9,17);
    meter(k,85,142,22,70,v/5-1);
    // Clock positions line up with the three one-second releases on the plan.
    const stop=j=>along(396,139,21,PI+j*PI/3,29);
    cap(k,396,139,19,28,8,"steel");cap(k,396,139,24,24,3,"rubber");
    for(let j=0;j<4;j++)cap(k,...stop(j),3,5,m&&j?"hot":"chalk");
    rod([396,139,30],stop(seconds),2,"brass");
    k.ball(stop(0),4.5,"hot");
    k.slide("タイマー",stop(0),"wind",steps(3,(_,j)=>[...stop(j),353+36*cos(PI+j*PI/3),136+36*sin(PI+j*PI/3)]));
    cap(k,396,188,15,12,12,m?"mint":"slate");
    k.hoop([240,48,29],11,1.8,"steel",[0,0,1]);
    mark("開放接点",[240,48,34],"c0");
    mark("1 秒進めるボタン",[396,188,20],"sec");
    k.atlas?.(0,1,3,4,2);
  });

  solid("wheatstone",(k,[r,pack,pred,tag,checked,length=0])=>{
    const {box,rod,mark}=k;
    k.view(-14,14,[237,125,10],447);
    rack(k,237,113,0,409,196,"wood");
    const a=[238,42,15],b=[238,183,15],c=[66,112,15],d=[409,112,15];
    const top=k.phase?8:4,x=pack===1?6:4,connected=!k.phase||pack;
    const upper=length?21-length:6,lower=length||r;
    const verified=!!checked&&tag===x&&lower*top===upper*x;
    for(const [x,y] of [a,b,c,d])lug(k,x,y,0);
    cable(k,[81,39,11],a,"red",-17,9);
    cable(k,[81,179,11],b,"rubber",17,9);
    for(const y of [39,179])lug(k,81,y,1,y===39?"red":"rubber");
    if(k.final){
      const y=212-9*(length||11);
      for(const h of [23,212])lug(k,43,h,-2);
      rod([43,23,12],[43,212,12],3.6,"chrome");
      rule(k,[36,23,3],21,9,3,9,"ceramic",true);
      if(length){
        k.path([a,[193,21,12],[43,23,12]],2.2,"red");
        k.path([b,[193,207,12],[43,212,12]],2.2,"rubber");
        k.path([[43,y,20],[57,y,20],c],2.6,"brass");
      }
      box([43,y,19],23,16,17,"brass");box([43,y,28],20,2,1,"rubber");
      k.slide("抵抗線の接触子",[43,y,28],"jockey",[[43,203,28,length?28:14,172],[43,32,28,length?28:14,20]]);
    }
    if(!length)resistor(k,c,a,6);
    if(length){
      box([109,58,4],94,22,7,"dark");
      for(const [y,v,color]of [[53,upper,"sun"],[63,lower,"ray"]])box([67+2*v,y,9],4*v,5.5,2,color);
      rule(k,[67,59,9],21,4,3,2);
    }else if(k.phase){
      // A paired strip records the first balanced product 4R₁ and
      // the student's proposed 8R₂ on one 0–80 Ω² scale. Neither
      // strip uses the unknown resistance of the inserted cassette.
      const prior=k.prior[0][0];
      box([109,58,4],94,22,7,"dark");
      for(const [y,v,color]of [[53,4*prior,"sun"],[63,8*r,"ray"]]){
        box([109,y,8],90,7,1,"slate");
        box([65+.55*v,y,9],1.1*v,5.5,2,color);
      }
      for(let i=0;i<=10;i++)box([65+i*8.8,58,9],1.25,i%5?2.5:4,1,"ceramic");
    }
    // The right pair is plugged into a common carrier. Neither case color
    // nor resistor bands indicate what was put inside the black sleeve.
    const lift=connected?0:18;
    for(const p of [a,b,d])cap(k,p[0],p[1],17,5,10,"brass");
    const shifted=([x,y,z])=>[x,y,z+lift];
    resistor(k,shifted(a),shifted(d),top,top===8?"mint":"ceramic");
    resistor(k,shifted(b),shifted(d),verified?x:0,verified?"ceramic":"rubber",12);
    for(const p of [a,b,d])cap(k,p[0],p[1],18+lift,3.8,9,"chrome");
    const v=connected?6*lower/(upper+lower)-6*x/(top+x):null;
    k.path([c,[185,112,15],[199,112,34]],2.2,"red");
    k.path([d,[289,112,15],[277,112,34]],2.2,"rubber");
    meter(k,238,109,35,87,v==null?null:v/2);
    cap(k,238,150,17,13,23,"slate");
    cap(k,238,150,32,9,9,checked?verified?"glow":"laser":"mint");
    if(!length){rod(c,[113,142,13],2.3,"chrome");rod([130,151,13],b,2.3,"chrome");}
    const q=132,w=151,t=2.4*(r-5.5)/4.5;
    cap(k,q,w,23,32,26,"slate");
    for(let n=0;n<=18;n++){
      const a=2.4*(n/9-1);
      k.ball([q+28*sin(a),w-28*cos(a),36],n%2?1.1:2,"ceramic");
    }
    dial(k,q,w,36,20,t,"brass");
    knob(k,"左下の可変抵抗","trim",q,w,51,27,t,-2.4,2.4,[30,201],[246,201]);

    box([365,41,9],125,28,16,"dark");
    rod([312,41,18],[418,41,18],3.5,"chrome");
    const lever=[pack===1?312:pack===2?418:365,41,26];
    for(const x of [312,418])cap(k,x,41,19,7,7,"brass");
    box(lever,14,19,13,pack?"mint":"red");
    k.slide("標準抵抗を交換",lever,"lock",[[312,41,26,306,201],[418,41,26,430,201]]);
    if(k.final){
      // The tag ruler is mechanical: moving it must not move the needle.
      box([360,182,13],135,25,17,"dark");
      for(let n=0;n<=10;n++)rod([302+n*11.6,176,22],[302+n*11.6,n%2?185:190,22],1.3,"ceramic");
      const pin=[302+tag*11.6,182,26];box(pin,8,22,7,"violet");
      k.slide("抵抗値ラベル",pin,"tag",[[302,182,26,286,201],[418,182,26,466,201]]);
    }else mark("未知抵抗",shifted(blend(b,d,.5)));
    mark(k.final?"検流計で確認":"ブリッジの検流計",k.final?[238,150,36]:[238,112,40],"check");
  });

  solid("e-deflection",(k,[a,b,open,j,p,q])=>{
    const {box,rod,mark}=k;
    k.view(-17,12,[234,126,-3],463);
    k.baseplate(234,237,443,136);
    rod([9,120,0],[28,120,0],16,"slate",7);
    rod([18,128,0],[18,237,0],5,"chrome");
    rod([28,120,0],[29,120,0],4,"hot");
    rod([5,120,0],[12,120,0],16,"dark");
    k.hoop([26,120,0],7,2,"brass",X);
    for(const [x,s,g] of [[104,a,"a"],[256,b,"b"]]){
      const top=x===104?15:10,bot=x===104?175:230;
      rod([x,top,-43],[x,237,-43],4,"steel");
      for(const y of [top,bot]){
        box([x,y,-43],12,12,17,"ceramic");
        const polarity=s*(y===top?1:-1),col=!polarity?"steel":polarity>0?"red":"blue";
        box([x,y+(y===top?-2.5:2.5),0],152,5,78,col);
        // The shaded electrode edge is seen in profile. Raised terminal
        // flags keep the signs separate from the cyan field arrows.
        box([x-42,y,41],23,16,5,col);
        if(polarity)box([x-42,y,44],13,2.8,1,"chalk");
        if(polarity>0)box([x-42,y,44],2.8,12,1,"chalk");
      }
      if(s)for(const z of [-30,30]){
        const h=(top+bot)/2;
        k.arrow([x,h-s*.53,z],[x,h+s*.53,z],1.4,"ray");
      }
      const a0=g==="a",low=a0?-20:-100,high=a0?40:100;
      const contact=v=>[x+33,111-.72*v,50];
      rod(contact(low),contact(high),2.5,"slate");
      for(const v of [low,high])rod(contact(v),[x+33,v===low?bot:top,37],2,"slate");
      for(let t=low;t<=high;t+=10){
        const [u,v,z]=contact(t);
        box([u+8,v,z],t%50?5:10,t===0?3.4:1.6,2,t===0?"sun":"ceramic");
      }
      box(contact(s),18,10,12,"hot");
      cap(k,x+33,contact(s)[1],57,4,4,"rubber");
      if(!a0||!k.final)k.slide(a0?"第 1 の電極対":"第 2 の電極対",contact(s),g,
        [low,high].map(v=>[...contact(v),x,(a0?60:120)-v]));
    }
    for(const [x,g] of [[180,90],[332,120]]){
      const z=x===332&&open?-73:0;
      box([x,(g+8)/2,z],6,g-24,70,"slate");
      box([x,(g+232)/2,z],6,216-g,70,"slate");
      // The rear spine carries both halves. Keep the near edge open
      // across the aperture, so a passing pencil of electrons is visible.
      box([x,120,z-35],7,213,5,"steel");
      box([x,(g+8)/2,z+35],7,g-24,5,"steel");
      box([x,(g+232)/2,z+35],7,216-g,5,"steel");
      for(const d of [-1,1])box([x,g+d*10,z],8,4,65,"brass");
      rod([x,225,-89],[x,225,48],4,"chrome");
      rod([x,225,45],[x,237,45],5,"steel");
      if(x===332){
        rod([x,15,z],[x,9,z],9,"hot");
        mark("可動スリット",[x,13,z],"gate");
      }
    }
    // A dashed zero-field sight line has no continuation beyond a
    // blocked beam. The bright witness repeats the real impact height
    // on the front edge of the obstructing plate or aperture.
    const witness=([x,y],z)=>{
      rod([x-4,y,0],[x-4,y,z],1.7,"sun");
      cap(k,x,y,z,9,3,"rubber");
      cap(k,x,y,z+2,4.7,2.6,"sun");
      k.hoop([x,y,z+3],8.2,1.7,"laser");
    };
    const baseline=x=>{
      if(!a&&!b)return;
      for(let u=35;u<x-5;u+=17){
        if(u<180&&!a)continue;
        rod([u,120,-8],[min(u+8,x),120,-8],.92,"steel");
      }
    };
    if(q!=null){
      const {time,event,at,point}=kit.studio.labs.get("e-deflection").flight(a,b,open,0);
      const passed=!open&&event==="predict",live=passed&&j===1;
      const through=abs(point(2.25)[1]-p)<=6;
      const end=live?through?2.75:2.25:time;
      for(const [x,y,near] of [[370,p,true],[446,q,false]]){
        const seen=live&&(near||through),dy=point(near?2.25:2.75)[1]-y;
        const col=seen?abs(dy)<=6?"glow":"laser":"brass";
        rod([x,30,-29],[x,237,-29],3.5,"chrome");
        box([x,(y+20)/2,0],4,y-34,53,"slate");
        box([x,(y+232)/2,0],4,218-y,53,"slate");
        k.hoop([x,y,0],7,1.6,col,X);
        if(!near)box([x,y,0],3,12,12,seen&&abs(dy)<=6?"glow":"glass");
        rule(k,[x,35,29],18,10,3,7,"steel",true);
        box([x,y,32],11,9,8,col);
        k.slide(near?"手前のスリット":"奥の蛍光窓",[x,y,37],near?"near":"far",[[x,35,37,x,35],[x,215,37,x,215]]);
      }
      const blocked=event==="plate"||event==="first"||event==="second";
      const stop=point(end);
      baseline(stop[0]);
      if(blocked)witness(stop,41);
      else if(live&&(!through||abs(stop[1]-q)>6))witness(stop,40);
      k.path(steps(64,u=>[...point(u*end),0]),2,"glow");
      k.ball([...point(end),0],4.5,live?"hot":"glow");
      if(passed&&!live)k.arrow([...at,0],[...point(2.13),0],1.6,"violet");
      cap(k,18,120,17,7,7,passed?"hot":"slate");
      mark("電子を発射",[18,120,22],"fire");
      return;
    }
    box([415,120,0],6,196,99,"dark");box([410,120,0],4,186,78,"glass");
    rod([415,218,0],[415,237,0],6,"chrome");
    // A folded return at the screen edge repeats the physical targets
    // on a vertical scale. Only the actual flight can make a hit visible.
    box([427,120,47],28,196,8,"dark");
    rule(k,[422,30,52],12,15,2,9,"steel",true);
    for(let n=1;n<=3;n++){
      const color=n===j?"sun":"steel";
      k.hoop([408,60*n,0],12,2.4,color,X);
      box([431,60*n,52],12,4,3,color);
    }
    const {time,event,at,point,slope}=kit.studio.labs.get("e-deflection").flight(a,b,open,j);
    const impact=event==="plate"||event==="first"||event==="second";
    k.path(steps(56,u=>[...point(u*time),0]),2,"glow");
    if(event==="screen")box([427,at[1],56],22,4,4,"glow");
    k.ball([...at,0],impact?6:4,impact?"sun":"glow");
    baseline(at[0]);
    if(impact)witness(at,41);
    if(event==="predict"){
      const q=Math.min(.21,(at[1]-5)/Math.max(1,-slope));
      k.arrow([...at,0],[...point(2+q),0],1.6,"violet");
    }
    for(let n=1;n<=3;n++)mark("P"+n,[408,60*n,0],(k.final?"spot":"pick")+n);
  });

  solid("circuit-sandbox",(k,[route,m,both,j,installed,miss,second])=>{
    const dual=second!=null,stock=[12,16,24,48];
    const {box,rod,mark}=k,spares=[6,8,12,18,7,9,10,11,13,14,15,16,17],X=[156,278,400];
    k.view(-13,13,[231,120,7],455);
    rack(k,233,110,0,437,202,"slate");
    const mask=(installed?5:m)|(dual&&second>=0?2:0),enabled=k.phase>0&&(dual||!(mask&2)),empty=m===1?2:0;
    for(const y of [30,176]){
      rod([56,y,7],[400,y,7],3.3,"copper");
      lug(k,56,y,0);
    }
    box([56,123,17],52,70,34,"dark");
    cap(k,56,120,35,18,6,"steel");
    cap(k,56,120,39,13,5,enabled?"glow":"laser");
    // The brass tongue physically clears the top breaker contact.
    for(const y of [46,81])cap(k,56,y,6,6.7,11,"ceramic");
    for(const y of [46,81])cap(k,56,y,13,4,6,"brass");
    for(const y of [94,149])box([56,y,35],29,3,2,"steel");
    rod([56,30,7],[56,46,8],3,"red");rod([56,81,8],[56,90,8],3,"red");
    rod([56,157,8],[56,176,7],3,"rubber");
    k.beam([56,81,16],[enabled?56:35,46,16],6,6,"brass");
    cap(k,enabled?56:35,46,21,6,10,"rubber");
    let measured=0;
    for(const [i,x] of X.entries()){
      const on=mask&(1<<i);
      rod([x,30,7],[x,50,7],3,"copper");
      const tip=blade(k,[x,50,0],[x,89,0],on);
      for(const y of [30,176])cap(k,x,y,8,5.8,10,"brass");
      if(i===1&&!dual){
        rod([x,89,7],[x,176,7],4.5,"chrome");
        for(const y of [99,166])rod([x,y-3,7],[x,y+3,7],6,"steel");
      }
      else{
        for(const d of [-1,1])rod([x,d<0?89:176,7],[x,132+12*d,7],2.7,"copper");
        cap(k,x,132,12,20,14,"dark");cap(k,x,132,20,14,4,"brass");
        if(k.final&&!on){
          cap(k,x,132,23,11,3,"rubber");
          k.hoop([x,132,25],20,2.6,"hot");
        }else{
          const ohms=i===1?stock[second]:installed&&empty===i?dual?stock[j]:spares[j]:i?24:12;
          const amps=enabled&&on?6/ohms:0;
          measured+=amps;
          if(k.phase){
            box([x-35,130,4],12,82,8,"dark");
            for(let q=0;q<=4;q++)box([x-40,94+18*q,9],4,2,2,"chrome");
            box([x-34,166-36*amps,10],5,72*amps,5,"glow");
          }
          lamp(k,x,132,20,23,amps*6);
          if(k.final&&(empty===i||i===1))k.hoop([x,132,25],21,2.6,"hot");
        }
      }
      if(k.phase===1)mark("S"+(i+1),tip,"sw"+i);
    }
    if(!k.phase){
      if(route>0){
        const x=X[route-1];
        k.path([[56,30,25],[x,30,25],[x,176,25],[56,176,25]],2,route===2?"glow":"sun");
      }
      k.pad("配線をたどる始点",[56,30,22],"check",face(56,30,400,176,22));
      mark("保護装置",[56,116,39]);mark("負極端子",[56,176,13]);
    }else{
      // The pickup surrounds the common return before the first branch,
      // so it responds to the total current whichever lamp was removed.
      box([215,125,7],46,36,14,"rubber");
      meter(k,215,125,31,66,enabled?measured-1:null);
      k.hoop([106,176,9],10,3.6,"dark",[1,0,0]);
      box([106,166,16],19,12,14,"steel");
      for(const s of [-1,1])k.path([[106,166+s*2,18],[181,166+s*2,20],[211+6*s,146,23]],1.45,s<0?"red":"rubber");
      if(!k.final)mark(enabled?"I = "+round(measured*1000)/1000+" A":"保護回路が作動中",[215,125,36]);
      if(k.final){
        box([236,218,37],429,9,56,"dark");
        for(const x of [62,393])rod([x,203,0],[x,218,43],4,"steel");
        if(dual){
          for(let i=0;i<4;i++){
            const x=97+103*i,n=Number(j===i)+Number(second===i);
            for(let t=0;t<2;t++){
              const p=x-13+26*t;
              rod([p,215,43],[p,209,43],10,t<n?"steel":"brass");
              if(t>=n)lamp(k,p,206,43,10,0);
            }
            for(let j=0;j<=i;j++)box([x-5*i+10*j,216,66],5,7,3,"ceramic");
          }
          cap(k,35,204,46,8,9,"rubber");
          for(const [i,key,n]of [[empty,"replace",j],[1,"repair",second]]){
            k.pad("S"+(i+1)+(n<0?" Ω":" "+stock[n]+" Ω"),[X[i],132,65],key,face(28,64,450,220,65));
          }
          return;
        }
        const slot=r=>74+30*(r-6),load=installed?slot(spares[j]):X[empty];
        for(let r=6;r<=18;r++){
          const x=slot(r),used=installed&&r===spares[j];
          rod([x,215,43],[x,209,43],10,used?"brass":"steel");
          if(!used){
            rod([x,210,43],[x,202,43],6,"brass");
            k.ball([x,194,43],9,"glass",10,9);
            rod([x,201,43],[x,191,43],1.5,"chrome");
          }
        }
        cap(k,36,203,46,8,9,"rubber");
        if(installed)cable(k,[X[empty],151,42],[load,201,45],"brass",10,14,1.8);
        const grip=[load,installed?201:132,53];
        cap(k,...grip,8,10,"brass");
        k.pad("交換用電球の選択端子",grip,"stock",face(28,63,450,215,53,28,64,450,214));
      }
    }
  });

  solid("kirchhoff",(k,[a,b,c,first,second])=>{
    const {box,rod,mark}=k;
    k.view(15,17,[240,125,9],463);
    rack(k,240,115,-3,438,184,"dark");
    const timed=k.final&&(first!=null||c===1);
    const [s,t,r]=k.prior[0]??[1,-1,1];
    const q=timed?6-5*s-3*t-r+6-5*a-3*b-((first??c)+(second??c))/2:6-5*a-3*b-c;
    for(const d of [-1,1]){
      const x=240+142*d;
      rod([x,44,8],[x,186,8],6,"copper");
      for(const [y,n] of [[55,d<0?9:1],[176,d<0?3:7]]){
        const v=y===55?1:-1;
        k.arrow([x+d*(40+26*v),y,14],[x+d*(40-26*v),y,14],1.4+.17*n,v>0?"glow":"sun");
      }
      // A centre-zero indicator shows stored charge after the 1 s observation.
      meter(k,x,115,39,74,-d*q/17);
      box([x,115,6],42,34,20,"slate");
      for(const t of [-1,1])k.ball([x,115+t*35,10],7,"brass");
    }
    for(const [j,i] of [5*a,3*b,c].entries()){
      const y=55+j*60;
      rod([98,y,8],[382,y,8],3,"copper");
      box([239,y,14],131,42,28,"slate");
      if(j<2){
        cap(k,271,y,32,14,8,"rubber");
        const t=[271+12*Math.sign(i),y,52];
        rod([271,y,32],t,4,"chrome");k.ball(t,7,"red");
        mark(j?"3 A":"5 A",t,j?"b":"a");
        k.arrow([216-i*4,y,33],[216+i*4,y,33],2.4,i>0?"glow":"sun");
      }else if(timed){
        const edges=[128,184,240,352],samples=[first??c,second??c,c];
        const p=(x,y)=>[156+.61*(x-102),174+.68*(y-172),44];
        box([235,175,32],164,71,14,"dark");
        // Each shaded area represents signed transported charge. The
        // third interval is twice as long as either of the first two.
        for(let j=-3;j<=3;j++)rod(p(128,172+12*j),p(352,172+12*j),j?.55:1,j?"slate":"ceramic");
        for(let j=0;j<3;j++){
          const y=172-12*samples[j];
          rod(p(edges[j],133),p(edges[j],211),.7,"slate");
          const lo=p(edges[j],y),hi=p(edges[j+1],y);
          if(samples[j])box([(lo[0]+hi[0])/2,(lo[1]+174)/2,43],.96*(hi[0]-lo[0]),abs(lo[1]-174),1.4,samples[j]<0?"copper":"mint");
          rod(lo,hi,1.8,samples[j]<0?"sun":"glow");
          k.ball([(lo[0]+hi[0])/2,lo[1],46],3.3,"chalk");
        }
        rod(p(352,133),p(352,211),.7,"slate");
        k.ball(p(102,172),5,"hot");
        k.pad("第 3 枝の電流 · 上が正",p(102,172),"pulse",[[102,132],[352,132],[352,212],[102,212]].map(([x,y])=>[...p(x,y),x,y]));
      }else{
        rod([184,y,33],[296,y,33],2,"steel");
        for(let u=-3;u<=3;u++)box([240+u*18,y-9,29],2,7,1,"chalk");
        box([240+18*i,y,36],9,22,10,"hot");
        if(i)k.arrow([240,y+15,31],[240+18*i,y+15,31],1.6,i>0?"glow":"sun");
        k.slide("双方向の電流",[240+18*i,y,42],"flow",[[186,y,42,144,169],[294,y,42,336,169]]);
      }
    }
    mark("左の節点の電荷",[98,115,42]);
  });

  solid("meter-loading",(k,state)=>{
    const [m,mask,guess,j,test]=state;
    const {box,rod,mark}=k;
    k.view(-15,15,[236,129,4],452);k.baseplate(238,221,441,156);
    if(!k.final&&state.length>5){
      const [,,,,,n,x,y,na,nb,,used]=state;
      const v=9/(1+1.5*((m&1?1/3:0)+(m&2?1/12:0)));
      const signal=n*((m&1?v/3:0)+(m&2?v/12:0));
      k.view(-10,11,[239,120,14],478);
      box([242,119,-21],446,205,52,"slate");
      box([42,120,11],48,143,16,"dark");
      for(const a of [75,165])lug(k,42,a,19,a<120?"red":"rubber");
      box([42,120,21],39,52,4,"ceramic");
      for(const [y,w]of [[106,30],[115,16]])box([42,y,24],w,3,2,y<110?"red":"dark");
      rod([42,115,24],[42,141,24],1.6,"steel");
      rod([42,123,24],[42,138,24],5.5,"slate");
      // One insulated wire from the positive terminal. All current returns
      // outside the measuring core, including when both meters are in use.
      k.path([[42,75,32],[42,16,34],[233,16,34],[233,120,25]],2.6,"red");
      k.path([[42,165,32],[42,218,26],[464,218,23],[464,60,23]],2.6,"blue");
      for(const [bit,Y,H,d] of [[1,60,43,-1],[2,180,197,1]]){
        const on=m&bit;
        box([390,Y,5],106,66,12,"dark");
        meter(k,390,Y,37,110,on?v/5-1:null,"red",10);
        cap(k,390,Y+27,39,4,4,mask&bit?"glow":"rubber");
        const J=120+d*10;
        k.path([[304,H,11],[324,H,11],[324,J,11],[304,J,11]],2.1,"red");
        rod([324,Y,11],[336,Y,11],2.1,"red");
        rod([444,Y,23],[464,Y,23],2.6,"blue");
        rod([446,Y,23],[450,Y,23],4.4,"steel");
        const l=bit===1?[[-6,6],[0,-6],[6,6]]:[[-5,0],[2,0],[5,-3],[2,-6],[-5,-6],[-5,6],[2,6],[5,3],[2,0]];
        k.path(l.map(([a,b])=>[359+a,Y+b+21,41]),1.3,"dark");
        if(bit===1)rod([356,Y+23,41],[362,Y+23,41],1.3,"dark");
        // The jack mouths sit close to the plug's working plane.
        // Taller posts keep the actual target aligned after orbiting.
        for(const t of [H,J]){
          rod([304,t,11],[304,t,47],6,"rubber");
          lug(k,304,t,47,t===H?"red":"brass");
        }
        for(const u of [324,464])k.ball([u,Y,u===324?11:23],3.5,u===324?"copper":"steel");
      }
      // The middle opening is a pair of isolated contacts. Only this
      // removable blade can join them. There is no permanent crosswire.
      if(m===3)rod([304,110,61],[304,130,61],3.8,"brass");
      const cx=152,cy=120,turns=m?n:n+Math.atan2(y-cy,x-cx)/tau;
      cap(k,cx,cy,8,85,14,"dark");
      for(const r of [51,66,81])k.hoop([cx,cy,15],r,1.2,"slate");
      for(let i=0;i<4;i++)rod(along(cx,cy,70,tau*i/4,17),along(cx,cy,83,tau*i/4,17),1.5,"steel");
      cap(k,cx,cy,30,45,35,"rubber");
      cap(k,cx,cy,48,42,3,"ceramic");
      const needle=(v,r,z=51)=>along(cx,cy,r,Math.atan(v/2)-PI/2,z);
      for(const t of [-8,-4,-2,-1,0,1,2,4,8])
        rod(needle(t,31),needle(t,38),1.25,t?"slate":"dark");
      if(mask&1)k.ball(needle(2*na,40,53),3.8,"violet");
      if(mask&2)k.hoop(needle(nb*2/3,40,53),5.5,1.6,"mint");
      if(m)rod([cx,cy,52],needle(signal,35,52),2.6,"red",1.1);
      cap(k,cx,cy,54,4.5,5,"brass");
      k.path([[140,146,51],[140,132,51],[151,146,51],[151,132,51]],1.6,"slate");
      rod([161,132,51],[161,146,51],1.6,"slate");
      for(const t of [132,146])rod([157,t,51],[165,t,51],1.6,"slate");
      // Offset successive insulated turns in depth as well as radius.
      // The end crosses the windings on the FRONT of the bobbin.
      const point=t=>along(cx,cy,81-2.75*abs(t),tau*t,25+3*abs(t));
      const last=point(turns),end=[x,y,70];
      if(turns)k.path(steps(Math.ceil(abs(turns)*32),u=>point(turns*u)),1.75,"red");
      if(m&&n){
        const d=Math.sign(n);
        k.arrow(point(.22*d),point(.28*d),2.4,"sun");
      }
      rod(last,[last[0],last[1],70],1.8,"red");
      rod([last[0],last[1],70],end,2.3,"red");
      if(m&&n)rod([last[0],last[1],70],blend([last[0],last[1],70],end,.19),3.2,"rubber");
      if(!used){
        const arc=t=>along(cx,cy,86,tau*t,41);
        rod([280,133,57],arc(.08),1.6,"mint");
        for(let i=0;i<8;i++)rod(arc(.08+i*.018),arc(.09+i*.018),1.6,"mint");
        k.arrow(arc(.224),arc(.266),2.1,"mint");
      }
      cap(k,x,y,63,3.5,11,"brass");
      cap(k,x,y,69,8,12,"red");
      cap(k,x,y,75,6,3,"ceramic");
      k.pad("巻き線プラグ"+" · N "+(m?"":"≈ ")+(turns>0?"+":"")+Number(turns.toFixed(2)),[x,y,76],"wind",face(20,20,460,220,76));
      for(const [d,Y,key,label]of [[1,39,"cw","右に 1 巻き"],[-1,201,"ccw","左に 1 巻き"]]){
        cap(k,77,Y,11,17,11,"steel");cap(k,77,Y,19,14,9,"rubber");
        const u=t=>along(77,Y,9,tau*t*d,24);
        k.path(steps(14,t=>u(.62*t)),1.4,"mint");
        k.arrow(u(.62),u(.84),1.8,"mint");
        mark(label,[77,Y,25],key);
      }
      // Fixed faceplates avoid annotation leaders running through the
      // needles at phone widths. Each plate stays with its meter.
      const glyph={
        1:[[-3,-2],[0,-6],[0,6]],2:[[-4,-5],[3,-5],[4,-1],[-4,5],[4,5]],
        3:[[-4,-5],[3,-5],[4,-2],[2,0],[4,2],[3,5],[-4,5]],
        k:[[-3,-6],[-3,6]],
        Ω:[[-6,5],[-2,5],[-5,0],[-4,-4],[0,-6],[4,-4],[5,0],[2,5],[6,5]]
      };
      for(const [h,chars]of [[108,"3kΩ"],[132,"12kΩ"]]){
        box([390,h,16],72,20,17,"dark");
        Array.from(chars).forEach((c,i)=>{
          const x=390+(i-(chars.length-1)/2)*15;
          k.path(glyph[c].map(([a,b])=>[x+a,h+b,26]),1.26,"chalk");
          if(c==="3")rod([x-2,h,26],[x+2,h,26],1.26,"chalk");
          if(c==="k")k.path([[x+3,h-2,26],[x-3,h+2,26],[x+4,h+6,26]],1.26,"chalk");
        });
      }
      k.atlas?.(["A のみ",[304,43,61]],["並列接続",[304,120,76]],["B のみ",[304,197,61]]);
      return;
    }
    if(!k.final){
      // Source with a covered series resistance. The selector connects either
      // meter separately or both at once, never replacing them with ideal probes.
      box([87,144,-13],102,153,90,"dark");
      cap(k,87,93,34,10,8,"hot");
      // A cutaway shows a cell in series with a sealed resistance.
      // There are no code bands or hidden-source values on this sleeve.
      box([87,129,34],72,42,7,"rubber");
      for(const [x,h,c] of [[73,27,"laser"],[82,15,"ray"]])box([x,129,40],3.5,h,4,c);
      for(const [u,v]of [[57,73],[82,118]])rod([u,129,40],[v,129,40],1.8,"steel");
      rod([92,129,40],[111,129,40],5.7,"ceramic");
      for(const d of [-1,1])lug(k,87+25*d,187,33,d<0?"red":"rubber");
      const v=9/(1+1.5*((m&1?1/3:0)+(m&2?1/12:0)));
      for(const [n,x] of [[1,230],[2,378]]){
        box([x,110,-14],135,119,72,"slate");
        box([x,194,-23],34,54,43,"dark");
        meter(k,x,98,27,121,m&n?v/5-1:null);
        for(const d of [-1,1])lug(k,x+38*d,153,23,d<0?"red":"rubber");
        cap(k,x,151,27,7,7,mask&n?"glow":"rubber");
        cable(k,[x-38,153,36],[x-16,179,54],"red",6,5);
        cable(k,[x+38,153,36],[x+19,179,54],"rubber",6,3);
      }
      box([305,197,36],245,44,42,"dark");
      for(const d of [-1,1])cable(k,[87+25*d,187,46],[184,195+7*d,45],d<0?"red":"rubber",13,10);
      for(const [n,x,label] of [[1,221,"A のみ"],[3,305,"並列接続"],[2,389,"B のみ"]]){
        box([x,197,59],40,25,6,"steel");box([x,197,65],31,18,m===n?6:13,m===n?"glow":"dark");
        // Left, right or both meter paths are etched into the keys.
        for(const bit of [1,2])if(n&bit)box([x+(bit===1?-6:6),197,m===n?69:72],5,11,1.8,m===n?"rubber":"ceramic");
        mark(label,[x,197,69],"meter"+n);
      }
    }else{
      const [,,,,,sensitivity,rho=test?1.5:.5]=state;
      const z=sensitivity??2,range=[5,10,15,20,30,50][j],v=9*z*range/(1.5+z*range);
      rack(k,126,128,20,190,146,"slate");
      box([126,132,23],178,152,4,"dark");
      const pt=(r,u,z=29)=>[48+38*r,194-12.5*(u-4),z];
      for(let i=0;i<=4;i++)rod(pt(i,4),pt(i,14),.6,"steel");
      for(let u=4;u<=14;u+=2)rod(pt(0,u),pt(4,u),.6,"steel");
      for(const [i,u,c] of [[2,6,"violet"],[2/3,8,"mint"]]){
        const tip=pt(rho,u+i*rho);
        rod(pt(0,u),tip,1.5,c);
        // Hollow A and solid B remain distinct at the common solution.
        if(c==="violet")k.hoop(tip,9,1.7,c,[0,0,1]);
        else cap(k,...tip,5.8,4,c);
      }
      const point=pt(rho,guess,36);
      rod(pt(rho,4,35),pt(rho,14,35),1.4,"brass");
      rod(pt(0,guess,35),pt(4,guess,35),1.4,"brass");cap(k,...point,3.8,7,"hot");
      k.pad("電源の推定 · 内部抵抗／開放電圧",point,"source",face(48,69,200,194,36,33,35,209,145));
      mark("A 6 V · B 8 V",[122,56,31]);
      box([345,132,-13],192,176,96,"dark");
      meter(k,345,93,41,136,test?2*v/range-1:null,"red",10);
      // Off-scale is distinct from a legal reading at the right stop.
      cap(k,430,69,37,7.2,5,"steel");
      cap(k,430,69,40,5.1,4,test&&v>range?"laser":"rubber");
      for(const row of [2,4])for(let i=0;i<6;i++){
        const x=270+i*29,y=row===2?158:199;
        lug(k,x,y,36,row===2?"blue":"brass");
        if(row===2){
          // The common scale follows the real (unequal) voltage ranges.
          const dx=[5,10,15,20,30,50][i]*.44;
          box([x,178,36],23,6,2,"rubber");
          box([x-11+dx/2,178,38],dx,4,2,"ceramic");
        }
      }
      lug(k,430,111,36,"red");
      const lead=test?[270+29*j,z===2?158:199,53]:[405,81,53];
      if(test)k.path([[430,111,51],[448,120,59],[452,lead[1]+7,65],[439,lead[1]+10,67],
        [lead[0]+10,lead[1]+8,67],[lead[0],lead[1],61]],2.6,"red");
      else cable(k,[430,111,51],lead,"red",3,28);
      cap(k,...lead,6,17,"red");
      k.pad("赤プローブ · 上 2／下 4 kΩ/V",lead,"tip",face(270,81,415,199,53,276,51,446,211));
    }
  });

  solid("electrostatic-shield",(k,[x,y,sealed,right,h,p])=>{
    const scan=k.final&&!(p==null&&h);
    const {box,rod,mark}=k,a=right?435:155;
    k.view(18,16,[243,128,0],470);
    k.baseplate(245,223,457,145);
    for(const c of [38,455])k.stand(c,36,-50,222);
    rod([38,36,-50],[455,36,-50],3,"chrome");
    box([x,36,-50],31,15,19,"brass");
    rod([x,36,-50],[x,y,-50],4,"chrome");
    box([x,y,-47],21,21,19,"dark");
    // Cutaway conductor. The moving cover spans only the gap in the top.
    for(const z of [-39,39]){
      box([x,y,z],222,120,1.5,"glass");
      // Offset, dark rear mesh avoids two nearly superposed gratings.
      const step=z<0?40:20,color=z<0?"slate":"steel";
      for(let t=-100;t<=100;t+=step)rod([x+t,y-61,z],[x+t,y+61,z],.75,color);
      for(let t=-40;t<=40;t+=step)rod([x-112,y+t,z],[x+112,y+t,z],.7,color);
    }
    for(const d of [-1,1]){
      box([x+112*d,y,0],5,124,81,"steel");
      for(const z of [-39,39])rod([x-112,y+61*d,z],[x+112,y+61*d,z],2.5,"steel");
    }
    box([x,y+61,0],224,4,80,"steel");box([x-32,y-61,0],160,4,80,"steel");
    box([x+108,y-61,0],10,4,80,"steel");
    const lid=x+(sealed?76:18);
    box([lid,y-65,0],59,5,82,"brass");
    for(const t of [-1,1])rod([lid+t*17,y-65,1],[lid+t*17,y-76,1],3,"brass");
    rod([lid-19,y-76,1],[lid+19,y-76,1],4,"rubber");
    box([lid,y-64,42],59,8,7,sealed?"mint":"hot");
    for(const u of [x+47,x+105])box([u,y-61,43],4,12,8,"brass");
    const blocked=abs(x-a)<=126&&abs(y-121)<=75;
    for(const [u,v] of [[229,119],[370,163]]){
      const inside=abs(u-x)<100&&abs(v-y)<49;
      rod([u,223,0],[u,v,0],3,"steel");
      rod([u,223,0],[u,216,0],12,"dark",8);
      const clear=sealed&&inside&&!blocked;
      cap(k,u,v,0,15,8,"dark");
      k.hoop([u,v,5],13,2.1,"brass");
      if(clear)k.hoop([u,v,7],7,2.6,"glow");
      else k.ball([u,v,6],8.5,"sun");
    }
    rod([a,220,0],[a,127,0],4,"ceramic");k.ball([a,121,0],15,"red");
    for(const pos of [155,435])rod([pos,223,0],[pos,217,0],10,pos===a?"brass":"rubber");
    for(const t of [0,1])box([a,121,15],t?3:16,t?16:3,2,"chalk");
    if(sealed&&!blocked&&(!scan||p))for(const side of [-1,1]){
      const pos=side===(right?-1:1),p=x+side*112;
      cap(k,p,y+(scan?33:29),43,9,4,pos?"red":"blue");
      box([p,y+(scan?33:29),46],11,2.5,2,"chalk");
      if(pos)box([p,y+(scan?33:29),46],2.5,11,2,"chalk");
    }
    for(const w of [-1,1])box([211+24*w,220,58],14,3,8,h&(w<0?1:2)?"glow":"slate");
    k.pad("導体の覆い",[x,y-61,37],"box",face(137,17,k.phase===1?362:353,98,37));
    mark("スライド式のふた",[lid,y-70,1],"seal");
    mark("外部電荷",[a,121,13],"source");
    if(scan){
      const u=x+112*(p||0),b=y+61;
      rod([x-112,b,49],[x+112,b,49],3,"chrome");
      for(const c of [x-112,x+112])cap(k,c,b,49,7,10,"brass");
      box([u,b,54],32,16,15,"brass");
      box([u,b,63],19,6,4,"dark");
      rod([u,b-7,53],[u,b-18,53],3,"ceramic");
      k.slide("電場の探針",[u,b,63],"scan",[-1,0,1].map(t=>[x+t*112,b,63,x+t*112,b]));
    }else mark("電場の探針",[370,163,9],"inspect");
  });

  solid("rl-transient",(k,[tick,r,last,hold,total,voltage,residual,delay=0,saved=0,gate])=>{
    const probing=!k.final&&gate!==undefined;
    const {box,rod,mark}=k;
    const on=last===tick&&total===10+r&&delay===saved,rise=n=>1-exp(-n/10);
    const worst=max(-voltage,total*hold*exp(-saved/10));
    const tail=n=>hold*exp(-min(n,saved)/10-total*max(0,n-saved)/100);
    k.view(17,16,[238,132,2],449);k.baseplate(240,221,438,179);
    // The left instrument contains a swept trigger and a storage trace. The
    // last discharge stays grey while a new setting is being prepared.
    box([94,137,-4],147,162,91,"slate");
    box([94,107,43],137,91,5,"rubber");
    const x=n=>33+3*n,y=i=>145-76*i;
    for(let n=0;n<=40;n+=5)rod([x(n),70,46],[x(n),146,46],.5,"slate");
    for(let n=0;n<=4;n++)rod([33,y(n/4),46],[153,y(n/4),46],.5,"slate");
    // White dashed graticule for time. It spans the storage screen,
    // never joining the green current trace to the slider or zero.
    for(let u=69;u<145;u+=11)
      rod([x(tick),u,47],[x(tick),min(u+5,145),47],.95,"steel");
    if(k.final){
      box([85,y(.85),46],75,7.6,1,"mint");
      rod([33,y(.27),47],[153,y(.27),47],.85,"hot");
    }
    k.path(steps(42,t=>[x(tick*t),y(rise(tick*t)),49]),1.8,"glow");
    if(last){
      const sweep=probing?min(20,40-last):10;
      k.path(steps(42,t=>[x(last+sweep*t),y(tail(sweep*t)),49]),1.8,
        !on?"steel":k.final&&residual>.27?"laser":"sun");
      k.ball([x(last+(probing?gate:10)),y(residual),49],3,on?"sun":"steel");
      if(probing&&on){
        const p=t=>[x(last+t),y(tail(t)),56],h=p(gate);
        rod([x(last),y(.37*hold),51],[x(last+sweep),y(.37*hold),51],1.1,"ray");
        if(gate)for(let u=h[1]+7;u<143;u+=9)rod([h[0],u,53],[h[0],min(145,u+4),53],.9,"steel");
        cap(k,h[0],h[1],54,4,4,"blue");
        k.slide("Δt "+gate*10+" ms",h,"gate",
          steps(sweep,(_,i)=>[...p(i),258+5*(last+i),135-99*tail(i)]));
      }
    }
    if(k.final){
      const stop=n=>[x(tick+n),y(rise(tick)*exp(-n/10)),54];
      for(let n=0;n<=10;n+=2)k.ball(stop(n),1.2,"ceramic");
      const h=stop(delay);
      if(delay)for(let u=h[1]+7;u<143;u+=9)rod([h[0],u,53],[h[0],min(145,u+4),53],.9,"steel");
      cap(k,h[0],h[1],55,5,5,"brass");
      k.slide("Δt = "+delay*10+" ms",[h[0],h[1],58],"delay",
        steps(10,(_,n)=>[...stop(n).slice(0,2),58,258+5*(tick+n),135-99*rise(tick)*exp(-n/10)]));
    }
    const timer=[x(tick),171,50];
    rod([48,171,46],[123,171,46],4,"rubber");
    for(let n=5;n<=30;n+=5)rod([x(n),179,46],[x(n),184,46],1,"ceramic");
    box(timer,12,14,8,"brass");
    k.prism([[x(tick)-5,165],[x(tick)+5,165],[x(tick),156]],54,3,"hot");
    box([x(tick),171,55],2,10,2,"rubber");
    // Same current scale at the changeover and 100 ms later. A
    // previous trace is kept grey until the trigger is pressed.
    for(const [y,v,c] of [[196,rise(tick),"glow"],[208,residual,on?"sun":"steel"]]){
      box([95,y,42],110,8,3,"dark");
      if(v)box([44+51*v,y,44],102*v,5,2,c);
    }
    if(k.final)for(const [y,v]of [[196,.8],[196,.9],[208,.27]])box([44+102*v,y,46],2,11,1.6,"ceramic");

    // Positive supply -> changeover -> fixed 10 Ω -> inductor -> return.
    // The shunt connects the same return through a sliding wirewound tap.
    for(const x of [235,396])k.stand(x,98,-23,221);
    rod([221,98,-23],[410,98,-23],18,"steel");
    for(const x of [231,397]){
      rod([x-6,98,-23],[x+6,98,-23],41,"dark");
      const positive=(x===231)!==on;
      cap(k,x,98,19,9,8,positive?"red":"blue");
      box([x,98,24],10,2.2,2,"chalk");
      if(positive)box([x,98,24],2.2,10,2,"chalk");
    }
    k.coil([239,98,-23],[389,98,-23],38,18,3,"copper");
    k.arrow([252,97,23],[252+115*rise(tick),97,23],1.85,"ray");
    const origin=[191,42,9],exit=[284,42,9];
    resistor(k,origin,exit,10,"ceramic",9);
    cable(k,exit,[231,98,17],"red",9,14);
    rod([165,124,6],[175,124,6],6,"rubber");
    rod([165,164,21],[175,164,21],6,"red");
    cable(k,[397,98,17],[171,124,6],"rubber",-105,-32);
    box([216,206,45],117,23,60,"slate");
    const pivot=[256,178,48],a=[177,180,48],b=[197,151,48],tap=on?b:a;
    for(const p of [pivot,a,b])rod([p[0],202,p[2]],p,6,"brass");
    rod(pivot,tap,4,"brass");cap(k,tap[0],tap[1],55,7,13,"red");
    cable(k,[165,164,21],a,"red",10,17);
    cable(k,pivot,origin,"red",-8,-31);
    box([366,201,38],150,34,68,"dark");
    rod([304,168,43],[426,168,43],10,"ceramic");
    k.coil([305,168,43],[425,168,43],11,24,1.55,"steel");
    const slider=[425-12*r,149,43];
    rod([300,149,43],[430,149,43],2.7,"chrome");
    box(slider,9,18,26,"brass");
    box([slider[0],159,51],5,17,5,"copper");
    cable(k,[397,98,17],[426,168,43],"rubber",-5,14);
    cable(k,b,slider,"blue",38,24);
    if(delay){
      // A normally closed bypass opens after the preset delay.
      cable(k,slider,[367,131,25],"brass",-13,13,1.8);
      cable(k,[397,131,25],[426,168,43],"brass",-6,11,1.8);
      for(const x of [367,397])cap(k,x,131,25,4,8,"brass");
      rod([397,131,29],on?[371,118,32]:[367,131,29],2,"chrome");
    }
    rule(k,[305,193,73],20,6,2,7,"steel");
    for(let n=0;n<7;n++)box([323+n*14,207,73],9,5,2,!on||worst<(n+1)*1.5?"slate":
      worst>10.5?"laser":"sun");
    mark("コイル電流の切替器",tap,probing?"record":"shunt");
    k.slide("追加抵抗の接点",slider,"extra",[[425,149,43,66,211],[305,149,43,406,211]]);
    k.slide("通電時間",timer,"dt",[[48,171,50,283,149],[123,171,50,408,149]]);
    mark("1 H コイル",[322,93,20]);
  });

  solid("diode-rectifier",(k,[m,h,last,tag,archive,cursor=48,capacitance])=>{
    const {rod,box,mark}=k,bank=capacitance!==undefined;
    if(bank&&k.final&&m===3&&h===3&&tag>=0){
      k.view(-12,12,[238,119,0],450);
      rack(k,235,122,-12,432,210,"slate");
      // A patch board takes the two DC output leads. The resistor and
      // capacitor are in parallel. The old bridge latches remain lit.
      const c=capacitance,beta=PI*c/10,off=PI-Math.atan(beta);
      const v=t=>{
        const phase=t%PI;
        if(!c)return sin(phase);
        const idle=phase>off?phase-off:phase+PI-off;
        return max(sin(phase),sin(off)*exp(-idle/beta));
      };
      for(const y of [46,151]){
        const mat=y<100?"red":"blue";
        for(const x of [56,100,164])lug(k,x,y,-2);
        rod([56,y,12],[164,y,12],2.7,mat);
        cable(k,[164,y,13],[219,y,16],mat,5,17);
        cap(k,55,y,17,6,5,"glow");
      }
      resistor(k,[100,46,13],[100,151,13],1000,"ceramic",10);
      const spot=c?"blue":"slate";
      rod([164,46,13],[164,151,13],1.9,"chrome");
      rod([164,63,13],[164,131,13],19,spot);
      for(const y of [63,131])rod([164,y-2,13],[164,y+2,13],19.5,"chrome");
      for(const y of [114,123])box([164,y,32],13,2.4,1.5,"chalk");
      box([164,78,32],11,2,1.5,"chalk");box([164,78,32],2,11,1.5,"chalk");
      if(c)box([164,106-11*c/100,33],8,22*c/100,1.7,"ray");
      box([325,98,4],218,143,27,"dark");
      box([325,88,19],198,94,3,"rubber");
      for(let j=0;j<=5;j++)box([325,127-15*j,21],190,1,1,j===4?"blue":"slate");
      k.path(steps(88,t=>[230+190*t,127-75*abs(sin(2*PI*t)),23]),1.55,"steel");
      k.path(steps(144,t=>[230+190*t,127-75*v(2*PI*t),26]),1.8,"glow");
      const rise=10*hypot(1,beta);
      box([325,153,20],190,11,2,"rubber");
      box([230+95*rise/320,153,23],190*rise/320,7,2,rise>150?"laser":"sun");
      box([230+190*150/320,153,26],2.7,16,2,"chalk");
      box([230,197,2],390,33,18,"dark");
      rod([50,199,15],[410,199,15],3,"chrome");
      rule(k,[50,192,14],20,18,5,10);
      const x=50+3.6*c;
      box([x,199,20],17,19,16,"brass");box([x,199,29],2.4,14,2,"chalk");
      k.slide("平滑用のコンデンサー",[x,199,30],"bank",[[50,199,30,50,214],[410,199,30,430,214]]);
      mark("1 kΩ",[100,98,23]);mark("C "+c+" µF",[164,89,34]);
      mark("10 Vᵖ  50 Hz",[223,35,24]);
      return;
    }
    k.view(18,12,[240,124,8],434);
    rack(k,240,110,0,390,200,"slate");
    box([240,110,2],355,171,5,"dark");
    const pads=[[72,110,17],[408,110,17],[240,34,17],[240,186,17]];
    for(const [x,y] of pads)lug(k,x,y,4);
    const sample=(mask,side)=>{
      const on=i=>!!(mask&(1<<i)),short=r=>on(side+r)&&!on(1-side+r);
      const top=short(0),bottom=short(2);
      const dir=top||bottom?0:on(side)&&!on(3-side)?1:on(side+2)&&!on(1-side)?-1:0;
      return {top,bottom,dir,c:top||bottom?"laser":dir>0?"glow":dir<0?"ray":"sun"};
    };
    const live=last<0?null:sample(m,last);
    const sealed=k.final&&!k.won;
    box([240,211,22],246,34,17,"rubber");
    const screen=x=>122+236*(x-48)/384;
    rod([122,211,31],[358,211,31],1,"slate");
    for(let j=0;j<2;j++){
      const wave=(dir,z)=>steps(18,t=>[122+118*(j+t),211-11*dir*sin(PI*t),z]);
      k.path(wave(j?-1:1,32),2.1,"steel");
      if(h&(1<<j)){
        const q=sample(m,j);
        k.path(wave(q.dir,34),1.55,q.c);
      }
    }
    const needle=[screen(cursor),211,37];
    box(needle,4,30,3,"brass");
    cap(k,needle[0],211,39,6,5,"sun");
    k.slide("交流波形のカーソル",needle,bank?"scan":"phase",[[122,211,37,48,213],[358,211,37,432,213]]);
    for(let j=0;j<4;j++){
      const a=pads[j%2],b=pads[2+(j>>1)],forward=!!(m&(1<<j));
      const p=t=>blend(a,b,t),raised=t=>[...p(t).slice(0,2),34];
      const lit=live&&(live.dir?((j%2===last)===forward):j<2?live.top:live.bottom);
      rod(p(.05),p(.95),4.2,"steel");
      rod(raised(.26),raised(.74),1,"chrome");
      for(const t of [.23,.77]){
        const [x,y]=p(t);
        cap(k,x,y,12,10,17,"rubber");cap(k,x,y,20,7,7,"brass");
        cap(k,x,y,25,3,3,"chrome");
      }
      rod(p(.28),p(.72),14,"rubber");
      if(sealed){
        const rim=j===tag?"sun":"slate";
        for(const t of [.29,.66])rod(p(t),p(t+.05),15,rim);
        rod(raised(.39),raised(.61),3,j===tag?"hot":"slate");
      }else{
        rod(p(forward?.62:.31),p(forward?.69:.38),14.5,"ceramic");
        k.arrow(raised(forward?.36:.64),raised(forward?.6:.4),2.2,"sun");
      }
      // Symmetrical shrouds hide the cathode in a sealed sample. Only a
      // tested current lights the track; no geometry identifies the fault.
      if(lit){
        for(const t of [0,.78])rod(p(t),p(t+.22),4.9,live.c);
        k.arrow(raised(forward?.04:.2),raised(forward?.2:.04),1.7,live.c);
      }
      mark("D"+(j+1),raised(.5),"d"+j);
    }
    resistor(k,pads[2],pads[3],0,"ceramic",12);
    k.coil([240,75,17],[240,145,17],13,10,1.8,"copper");
    if(live?.dir)k.arrow([269,110-live.dir*30,20],[269,110+live.dir*30,20],2.6,live.c);
    for(let j=0;j<2;j++){
      const x=77+326*j,test=sample(m,j),c=h&(1<<j)?test.c:"slate";
      cable(k,[x,177,9],pads[j],"rubber",0,14);
      cap(k,x,177,9,17,15,"steel");
      cap(k,x,177,18,14,9,"rubber");
      cap(k,x,177,25,10,9,c);
      // Buttons choose a half-cycle. Only the last live test determines
      // the signs across the two input terminals, never two pluses at once.
      const paint=h&(1<<j)?"rubber":"chalk";
      const glyph=j?[[-5,7],[-5,-7],[2,-7],[5,-5],[5,-2],[2,0],[-5,0],[2,0],[6,2],[6,5],[2,7],[-5,7]]:[[-6,7],[0,-7],[6,7]];
      k.path(glyph.map(([u,v])=>[x+u,177+v,31]),1.45,paint);
      if(!j)rod([x-4,179,31],[x+4,179,31],1.45,paint);
      const u=pads[j][0];
      cap(k,u,110,22,12.5,5,live?(j===last?"red":"blue"):"rubber");
      if(live){
        box([u,110,26],15,3,1.6,"chalk");
        if(j===last)box([u,110,26],3,15,1.6,"chalk");
      }else k.path(steps(12,t=>[u-8+16*t,110-3.6*sin(t*tau),26]),1.7,"chalk");
      mark(j?"B ＋":"A ＋",[x,177,30],bank?(j?"peakB":"peakA"):(j?"testB":"testA"));
      // Two small latched pilot lights retain the original fault row.
      const old=archive?sample(archive,j):null;
      for(const [y,bad] of [[42,old?.top],[60,old?.bottom]]){
        cap(k,x,y,8,7.2,5,"steel");cap(k,x,y,12,5.2,4,bad?"laser":"rubber");
      }
    }
    k.atlas?.(1,2,3,4,5,6);
  });

  solid("semiconductor-led",(k,[m,r,q,material,pos,neg,last])=>{
    if(!k.phase&&pos!=null){
      // Separate common rails feed both lamps. The leads to the lower
      // rail cross the upper one on stand-offs, never through it.
      const {box,rod}=k;
      const ir=max(0,pos-10),ig=max(0,neg-12);
      const lit=last>0?ir:last<0?ig:0;
      k.view(-7,10,[240,129,14],462);k.baseplate(240,228,436,134,15);
      box([240,131,-13],422,191,29,"slate");
      box([240,109,3],399,142,8,"dark");
      box([240,53,11],62,34,10,"slate");
      function sign(x,y,z,positive,c="chalk"){
        box([x,y,z],13,3,2,c);if(positive)box([x,y,z],3,13,2,c);
      }
      for(const s of [-1,1]){
        const x=240-s*14;
        if(last)sign(x,49,18,s===last);
        else box([x,49,18],6,6,2,"steel");
        cap(k,x,63,18,5,8,s===last?"hot":"steel");
      }
      resistor(k,[226,63,22],[226,151,22],200,"ceramic",8);
      rod([131,151,22],[295,151,22],3,"chrome");
      rod([185,166,22],[349,166,22],3,"chrome");
      const bridge=(x,y)=>{
        k.path([[x,y,22],[x,140,22],[x,146,32],[x,156,32],[x,166,22]],2.5,"steel");
        // A dark insulating sleeve around the crossover distinguishes it
        // from the brass contacts at real intersections, even head on.
        rod([x,145,32],[x,157,32],4.6,"rubber");
        rod([x,145,36],[x,157,36],1.5,"blue");
        k.ball([x,166,22],4,"brass");
      };
      bridge(254,63);
      // A pair of independent peak memories. Outside the glass covers
      // the black flat and short pin stay visible even when the lamp is off.
      for(const side of [1,-1]){
        const red=side>0,x=red?322:158,on=red?"laser":"glow",tint=red?"red":"mint";
        const i=red?ir:ig,record=red?pos:neg,litNow=last===side&&lit;
        rod([x-27,129,22],[x-27,151,22],2.5,"chrome");
        k.ball([x-27,151,22],4,"brass");bridge(x+27,129);
        for(const d of [-1,1]){
          const u=x+d*13;
          k.path([[x+d*27,130,22],[u,110,22],[u,76,22]],3,"chrome");
          box([u,76,22],d===side?21:7,13,12,"steel");
        }
        rod([x,105,22],[x,72,22],28,"glass");
        k.ball([x,72,22],28,"glass",27,28);
        rod([x,105,22],[x,99,22],31,tint);
        k.ball([x,76,25],litNow?8+min(i*.5,8):5,litNow?on:tint);
        box([x+27*side,102,27],8,9,29,"rubber");
        if(litNow)for(const d of [-1,0,1])k.arrow([x+9*d,49,25],[x+19*d,31-min(i,12),25],1.7,on);
        box([x,127,20],71,23,13,"slate");
        for(const d of [-1,1])cap(k,x+27*d,127,30,7,8,d===side?"rubber":"brass");
        rod([x+27*side,104,31],[x+27*side,127,31],2.4,"rubber");
        k.prism([[x-9*side,119],[x-9*side,135],[x+5*side,127]],29,2,"chalk");
        box([x+8*side,127,29],3,16,2,"chalk");
        k.mark(red?"赤色発光ダイオード":"緑色発光ダイオード",[x+20*side,77,42]);
        const g=240+side*161;
        box([g,104,11],53,126,10,"rubber");
        sign(g,54,18,red,last===side?"sun":"chalk");
        rod([g,68,17],[g,152,17],1.8,"steel");
        box([g,128,17],35,16,2,"slate");
        for(let j=0;j<=20;j+=2){
          const y=152-4*j,limit=j===4||j===8;
          box([g,y,19],limit?36:j%10?13:22,limit?2:1.3,2,limit?"chalk":"steel");
        }
        if(i)box([g,152-2*i,21],7,4*i,3,on);
        if(record)box([g,152-4*i,24],22,4,4,last===side?"sun":"ceramic");
      }
      // A centre-return contact over a tapped, polarity-reversing source.
      // The pointer travels on the physical track in 0.2 V increments.
      const rail=j=>[240+6*j,199,54];
      box([240,198,34],414,51,38,"rubber");
      rod(rail(-30),rail(30),4,"chrome");
      rule(k,[60,196,55],60,6,5,8);
      // Whole volts are printed at every fifth detent on both banks.
      for(const side of [-1,1])for(let v=1;v<=6;v++){
        const cx=240+30*side*v;
        const pixel=n=>[cx+(n%2-.5)*6,179+5*(Math.floor(n/2)-1),56];
        const stroke=ns=>k.path([...ns].map(n=>pixel(+n)),1.1,"ceramic");
        if(v===1)stroke("135");
        if(v===2)stroke("013245");
        if(v===3){stroke("01354");stroke("23");}
        if(v===4){stroke("023");stroke("135");}
        if(v===5)stroke("102354");
        if(v===6)stroke("1024532");
      }
      for(const side of [-1,1])sign(240+side*195,199,55,side>0);
      for(const j of [-neg,pos])if(j){
        const x=rail(j)[0];
        k.prism([[x-6,216],[x,206],[x+6,216]],56,3,j*last>0?"sun":"ceramic");
      }
      box(rail(0),22,30,13,"slate");
      cap(k,240,199,63,12,13,"brass");
      cap(k,240,199,71,8,3,"rubber");
      k.slide("両極性の試験レバー",[240,199,71],"sweepLED",
        [-30,0,30].map(j=>[rail(j)[0],199,71,240+7*j,190]));
      k.atlas?.(0,1,["赤の短い端子",[349,127,35]],["緑の短い端子",[131,127,35]]);
      return;
    }
    const {rod,box,mark}=k,i=m===3?(q*100-4400)/r:0,rh=material?r*1.16:r,hot=m===3?(q*100-4240)/rh:0;
    k.view(-23,23,[238,147,0],402);
    k.baseplate(238,214,370,162);
    box([232,192,-14],326,38,95,"ceramic");
    for(const z of [-48,-29,25])for(let j=0;j<15;j++)
      box([90+20*j,172,z],4,2,6,"dark");
    box([232,146,-59],76,133,36,"slate");
    box([232,111,-39],65,52,4,"dark");
    dial(k,232,111,-36,19,(q-50)*.46);
    k.ball([232,152,-38],6,!i?"rubber":k.final&&hot*hot*rh>8000?"laser":"glow");
    if(k.final)knob(k,"安定化電源","supply",232,111,-18,18,(q-50)*.46,-1.84,2.3,[40,189],[40,45]);
    for(let j=0;j<2;j++){
      const x=160+144*j,s=m&(1<<j)?1:-1,col=j?"mint":"red",on=j?"glow":"laser";
      for(const d of [-1,1]){
        const u=x+d*13;
        rod([u,175,-10],[u,105,-10],3.5,"chrome");
        box([u,104,-10],d===s?25:7,14,16,"steel");
      }
      rod([x,134,-10],[x,85,-10],30,"glass");
      rod([x,135,-10],[x,127,-10],34,col);
      k.ball([x,85,-10],30,"glass",29,30);
      k.ball([x,96,-10],6+min(10,i*.5),i?on:col);
      // A dark flat identifies the cathode even before either lamp lights.
      box([x+29*s,131,-10],8,11,28,"rubber");
      box([x,160,5],68,26,12,"slate");
      for(const d of [-1,1])cap(k,x+24*d,154,12,7,6,d===s?"rubber":"brass");
      rod([x+29*s,132,2],[x+24*s,154,12],2.65,"rubber");
      k.prism([[x-8*s,148],[x-8*s,161],[x+4*s,154.5]],12,2,"chalk");
      box([x+6*s,154.5,12],2.8,14,2,"chalk");
      k.slide(j?"緑の短い端子":"赤の短い端子",[x+24*s,154,16],"flat"+j,
        [-1,1].map(d=>[x+24*d,154,16,195+j*140+33*d,114]));
      if(i)for(let n=-1;n<=1;n++)k.arrow([x+n*10,64,-10],[x+n*19,54-min(29,i),-10],1.5,on);
      mark(j?"緑色発光ダイオード":"赤色発光ダイオード",[x,87,20]);
    }
    if(k.final){
      box([370,117,-47],48,110,24,"dark");
      box([370,114.75,-34],41,13.5,1.5,"mint");
      for(const [x,v,c]of [[360,i,"ray"],[380,hot,"sun"]]){
        const h=min(90,4.5*v);
        box([x,162-h/2,-33],7,h,5,c);
        for(const m of [9,12])box([x,162-4.5*m,-28],15,2,4,"chalk");
      }
    }
    cable(k,[173,172,-10],[291,172,-10],"rubber",-20,24);
    box([236,192,58],152,43,43,"slate");
    const w=[176+(r-20)*1.5,material?205:183,82];
    rod([176,183,81],[296,183,81],3,"chrome");
    rule(k,[176,197,81],16,7.5,4,8);
    if(k.final){
      k.coil([176,205,81],[296,205,81],3,26,1.35,"copper");
      box(w,10,15,13,"hot");
      cable(k,[171,194,81],w,"red",2,6,1.6);
      k.pad("電流制限線 · 合金／銅",w,"wire",face(176,183,296,205,82,130,183,370,218));
    }else{
      box(w,12,29,13,"hot");
      if(k.phase)k.slide("電流制限用のスライダー",w,"limit",[[176,183,82,130,201],[296,183,82,370,201]]);
    }
    cable(k,[147,172,-10],[202,149,-40],"red",-16,10);
    cable(k,[262,149,-40],[163,192,61],"rubber",-3,13);
    cable(k,[317,172,-10],[311,192,61],"blue",-3,10);
    k.atlas?.(1,3,0,2);
  });

  solid("oscilloscope",(k,[a,b,d,g,pol,jack,split])=>{
    const {rod,box,mark}=k;
    k.view(-20,16,[242,124,0],459);
    box([235,121,-12],406,186,140,"slate");
    box([235,122,59],395,171,9,"ceramic");
    for(const x of [68,400])for(const z of [-54,34])box([x,219,z],30,12,30,"rubber");
    for(let j=0;j<10;j++)box([87+j*22,28,-23],7,1,60,"rubber");
    box([177,114,68],260,141,12,"dark");box([177,114,75],238,123,5,"rubber");
    const width=k.final?172:216;
    for(let i=0;i<=8;i++)rod([69+width*i/8,57,78],[69+width*i/8,172,78],.5,"slate");
    for(let i=0;i<=4;i++)rod([62,64+25*i,78],[293,64+25*i,78],.6,"slate");
    const sinus=t=>sin(2*tau*t),angle=d*tau/16;
    if(k.final){
      const mix=t=>sin(t)+.5*sin(2*t);
      for(const [s,y,c,x,key] of [[1,87,"glow",75,"phonesS"],[-1,141,"uv",148,"phonesD"]]){
        if(split)for(const n of [1,2]){
          k.path(steps(176,t=>{
            const u=t*2*tau;
            return [69+t*width,y-8*(sin(n*u)+s*pol*g/5*sin(n*(u-angle)))/n,81];
          }),1.45,n===1?"ray":"sun");
        }else k.path(steps(176,t=>{
          const u=t*2*tau;
          return [69+t*width,y-8*(mix(u)+s*pol*g/5*mix(u-angle)),81];
        }),1.55,c);
        // Low and high component amplitudes share one scale on both
        // channels. A silent component leaves its baseline and ticks.
        rod([69,y,79],[241,y,79],.82,"steel");
        for(const n of [1,2]){
          const x=240+18*n,gain=s*pol*g/5;
          const amplitude=hypot(1+gain*cos(n*angle),gain*sin(n*angle))/n;
          box([x,y-2,79],13,38,1.5,"slate");
          if(amplitude>1e-6)box([x,y+16-amplitude*8,81],9,16*amplitude,2,split?(n===1?"ray":"sun"):c);
          for(let i=0;i<n;i++)box([x+5*(i-(n-1)/2),y+21,81],2.4,3.8,1,"ceramic");
        }
        // Both output sockets remain live. A single lead selects the monitor.
        lug(k,x,195,65,c);
        if(s===jack){
          cap(k,x,195,84,6,11,"brass");
          cable(k,[x,195,89],[209,195,83],"hot",16,27,2.7);
        }
        mark(s>0?"和出力 Σ":"差出力 Δ",[x,195,85],key);
      }
      lug(k,209,195,65);
      for(const [x,s] of [[75,1],[148,-1]]){
        rod([x+13,195,65],[x+23,195,65],1.6,"dark");
        if(s>0)rod([x+18,190,65],[x+18,200,65],1.6,"dark");
      }
      box([273,195,67],39,18,8,"slate");
      for(const s of [-1,1])cap(k,273+10*s,195,75,6,12,s===pol?"red":"blue");
      mark("複製信号の端子",[273,195,82],"polarity");
    }else{
      k.path(steps(128,t=>[69+t*216,114-38*sinus(t),80]),1.6,"glow");
      for(const [n,c,y,key] of [[a,"ray",57,"cursorA"],[b,"sun",172,"cursorB"]]){
        box([69+n*27,y,89],14,11,9,c);
        k.slide(key==="cursorA"?"A":"B",[69+n*27,y,91],key,
          [[69,y,91,40,y===57?51:185],[285,y,91,440,y===57?51:185]]);
        rod([69+n*27,59,82],[69+n*27,171,82],1.3,c);
        k.ball([69+n*27,114-38*sinus(n/8),82],4,c);
        if(n%2===0)k.arrow([61+n*27,114+(n%4?-14:14),83],[77+n*27,114+(n%4?14:-14),83],1.7,c);
      }
      for(const x of [69,285]){cap(k,x,195,71,10,16,"chrome");cap(k,x,195,80,6,4,"dark");}
    }
    box([177,114,86],238,123,3,"glass");
    cap(k,367,114,67,57,9,"dark");
    const r=8.4+7*g;
    for(let n=0;n<16;n++)k.ball([367+54*sin(n*tau/16),114-54*cos(n*tau/16),72],n%4?1.4:2.2,"chalk");
    for(let n=1;n<=6;n++)k.hoop([367,114,72],8.4+7*n,.9,n===g?"uv":"slate");
    rod([367,114,74],[367+51*sin(angle),114-51*cos(angle),74],3,"steel");
    const handle=[367+r*sin(angle),114-r*cos(angle),83];
    cap(k,handle[0],handle[1],83,6,17,"brass");
    cap(k,handle[0],handle[1],92,7,4,"violet");
    if(k.final){
      k.pad("遅延と利得の調整レバー",handle,"phase",
        face(316.6,63.6,417.4,164.4,83,322,42,466,186));
    }
    mark(k.final?"2出力の波形":"信号の波形",[155,k.final?114:104,88],k.final?"harmonics":undefined);
  });

  solid("electrostatic-induction",(k,[p,g,q,s,j,target,link,err,delta=0,first,second,note,parked=240])=>{
    const {rod,box,mark}=k;
    k.view(-12,9,[238,122,1],465);k.baseplate(239,220,452,152);
    const angle=v=>{
      if(!v)return 0;
      let a=0,b=PI/2;
      for(let i=0;i<18;i++){
        const t=(a+b)/2;
        if(Math.tan(t)*sin(t)**2<.04*v*v)a=t;else b=t;
      }
      return (a+b)/2;
    };
    // Fixed-length leaves in identical cases. Neither a colour nor a glyph
    // reveals the unknown sign: the only evidence is a changed opening.
    const scope=(x,v,reference=0)=>{
      rod([x,219,0],[x,124,0],62,"glass");
      rod([x,124,0],[x,119,0],65,"slate");
      for(const y of [128,215])k.hoop([x,y,0],62,2.6,"steel",Y);
      rod([x,143,0],[x,98,0],4,"brass");rod([x,126,0],[x,115,0],10,"ceramic");
      k.ball([x,98,0],16,"brass");
      // The same protractor sits behind either foil. It reports only
      // separation, with no colour or scale cue to the unknown sign.
      const pt=(a,r,z)=>[x+r*sin(a),143+r*cos(a),z];
      const ticks=(u,r)=>pt(PI*(2*u-1)/3,r,-21).slice(0,2);
      k.prism([...steps(32,u=>ticks(u,63)),...steps(32,u=>ticks(1-u,50))],-22,3,"ceramic");
      k.path(steps(32,u=>pt(PI*(2*u-1)/3,60,-18)),1.1,"slate");
      for(let j=-4;j<=4;j++){
        const a=j*PI/12;
        rod(pt(a,j%2?56:53,-18),pt(a,61,-18),1.35,"dark");
      }
      const theta=angle(v);
      for(const d of [-1,1]){
        const tip=pt(d*theta,56,d*2);
        k.beam([x,143,d*2],tip,3.4,15,"brass");
        if(reference)rod([x,143,-16],pt(d*angle(reference),56,-16),2,"violet");
      }
      cap(k,x,143,0,5,22,"brass");
    };
    const stick=(x,y,s)=>{
      rod([x-39,y,0],[x+39,y,0],9,s>0?"red":"blue");
      for(const u of [-22,0,22]){
        box([x+u,y,9],11,2,2,"chalk");
        if(s>0)box([x+u,y,9],2,11,2,"chalk");
      }
    };
    if(k.phase===1&&first!=null){
      // The outer pockets hold the learner's own sign, not the answer.
      // The insulated handle turns independently of the indexed probe.
      k.view(-9,10,[240,120,7],486);
      const y=19+16*target,x=j?240+114*j:parked,X=240+202*j;
      for(const a of [70,410])k.stand(a,61,-42);
      rod([38,61,-42],[442,61,-42],4.2,"chrome");
      for(const a of [-1,1]){
        const h=240+114*a,u=240+202*a;
        scope(h,target*(a+(j===a?1:0)),target);
        mark(a<0?"B":"C",[h,98,19]);
        box([h,61,-42],20,30,16,"slate");
        rod([h,61,-42],[h,61,-22],6,"chrome");
        k.hoop([h,61,-18],15,3,"violet");
        cap(k,h,61,-15,5,7,(a<0?first:second)<0?"rubber":"glow");
        rod([u,26,-42],[u,96,-42],5,"chrome");
        for(const d of [-1,1]){
          const v=d>0?26:96,active=j===a&&note===d;
          rod([u,v,-42],[u,v,5],8,"steel");
          cap(k,u,v,7,17,12,"rubber");k.hoop([u,v,14],15,2,active?"sun":"ceramic");
          box([u,v,14],18,3,2,"chalk");
          if(d>0)box([u,v,14],3,18,2,"chalk");
        }
      }
      box([x,61,-42],12,12,18,"brass");
      rod([x,61,-32],[x,y,-12],5,"ceramic");
      rod([x,y,-14],[x,y,0],3.8,"glass");
      stick(x,y,1);
      const hand=note?[X,note>0?26:96,27]:[x,61,27];
      rod([x,y,10],hand,3.7,"ceramic");
      k.hoop(hand,17,3,"brass");
      k.pad("検電と符号",hand,"compare",face(38,26,442,96,27));
      return;
    }
    if(k.phase===1){
      const y=19+16*target,x=240+114*j;
      for(const a of [68,412])k.stand(a,y,-42);
      rod([68,y,-42],[412,y,-42],4,"chrome");
      for(const a of [126,240,354])box([a,y,-42],9,15,14,"violet");
      for(const a of [-1,1]){
        const x=240+114*a;
        scope(x,target*(a+(j===a?1:0)),target);
        mark(a<0?"B":"C",[x,98,19]);
      }
      rod([x,y,-42],[x,y,0],6,"glass");
      stick(x,y,1);
      k.slide("正の棒をどちらかの上へ",[x,y,11],"rod",[[126,y,11,126,y],[354,y,11,354,y]]);
      return;
    }
    const shared=(q+j*target)/2,local=link?shared:q+s*p;
    const y=19+16*p;
    scope(150,local,k.final&&!link?target:!k.phase&&first>0?first:0);
    k.stand(66,16,-28);
    for(let i=0;i<=3;i++)box([66,19+16*i,-19],18,2,14,"ceramic");
    rod([66,y,-20],[66,y,10],8,"steel");
    rod([66,y,0],[121,y,0],4,"glass");
    stick(150,y,s);
    // The two charging paths cannot close at the same time. The movable
    // lead reaches the other case only after the rod returns to its rack.
    rod([150,108,0],[36,108,-3],2.3,"copper");
    rod([36,108,-3],[36,125,-3],2.3,"copper");
    rod([36,167,-3],[36,219,-3],3,"copper");
    box([36,160,-22],25,114,11,"ceramic");
    // Swing the knife across the front of the plate. An open contact
    // must stay distinct from a closed switch in a head-on projection.
    for(const y of [125,167])lug(k,36,y,-16);
    const lever=g?[36,167,-3]:[60,125+sqrt(42**2-24**2-6**2),3];
    k.beam([36,125,-3],lever,5,6,"brass");
    rod(lever,[lever[0],lever[1],lever[2]+12],5,"red");
    for(let h=0;h<3;h++)rod([20+h*5,190+h*7,-3],[52-h*5,190+h*7,-3],1.7,"brass");
    const flux=link?shared-q:delta;
    if(flux){
      const d=flux*(link?1:-1)>0?1:-1,x=link?255:78,y=link?97:108,z=link?45:12;
      k.arrow([x-32*d,y,z],[x+32*d,y,z],3,"ray");
      cap(k,x,y-13,z,7,3,"blue");box([x,y-13,z+2],10,2,2,"chalk");
    }
    if(!k.phase&&first!=null){
      if(p||q)box([150,98,16],12,2,2,"dark");
      // The slotted switch plate selects a depth on either rail. Two
      // small foil impressions hold matched, independently measured angles.
      const h=54+41*p,point=[g?418:302,h,28];
      box([352,119,-24],204,202,66,"slate");
      box([352,115,9],190,184,6,"dark");
      for(const x of [302,418]){
        rod([x,54,16],[x,177,16],4,x===302?"steel":"brass");
        cap(k,x,33,14,6,5,x===(g?418:302)?"glow":"rubber");
      }
      for(let i=0;i<4;i++){
        const y=54+41*i;
        box([360,y,13],116,5,4,i===p?"mint":"steel");
        for(const x of [302,418])cap(k,x,y,19,7,5,x===418?"brass":"ceramic");
        for(let j=0;j<i;j++)box([273+j*5,y,14],2.5,9,2,"ceramic");
      }
      // Earthing mark on the conducting rail, insulated rod carriage left.
      rod([435,62,14],[435,72,14],1.5,"sun");
      for(let i=0;i<3;i++)box([435,72+4*i,14],15-5*i,1.8,2,"sun");
      cap(k,point[0],h,23,11,13,"brass");cap(k,point[0],h,31,8,6,"glow");
      for(const [x,v,c] of [[302,first,"violet"],[418,second,"sun"]]){
        box([x,201,15],54,30,6,"rubber");
        if(v>0)for(const d of [-1,1]){
          const a=d*angle(v);
          rod([x,191,20],[x+21*sin(a),191+21*cos(a),20],2,c);
        }
      }
      cable(k,[209,207,-6],[253,178,-10],"rubber",10,6);
      k.slide("帯電棒の距離調整台",[66,y,11],"approach",[[66,19,11,66,19],[66,67,11,66,67]]);
      mark("接地スイッチ",lever,"ground");
      mark("金箔の開き角",[150,177,0]);
      mark("集電球",[150,98,17]);
      k.pad("連動レバー",point,"induce",face(302,54,418,177,28));
      k.atlas?.(0,1,2,3);
      return;
    }
    if(!link){
      k.slide("帯電棒の距離調整台",[66,y,11],"rod",[[66,19,11,66,19],[66,67,11,66,67]]);
      mark("接地スイッチ",lever,"earth");
    }
    if(!k.final){
      if(p||q)box([150,98,16],12,2,2,"dark");
      box([340,144,-33],176,152,77,"slate");
      meter(k,340,133,9,156,angle(local)*4/PI-1,"violet");
      const curve=(i,v)=>[292+32*i,208-23*angle(v)/angle(3),10];
      k.path([0,1,2,3].map(i=>curve(i,i)),1.4,"violet");
      for(let n=0;n<4;n++)k.ball(curve(n,n),3,"violet");
      k.ball(curve(p,local),5,"sun");
      cable(k,[209,207,-6],[252,178,-10],"rubber",10,6);
      mark("金箔の開き角",[340,132,15]);
      mark("集電球",[150,98,17]);
      return;
    }
    scope(360,link?shared:j*target);
    const prediction=k.prior[1]?.[11];
    if(prediction){
      // Keep the same tentative tag with the sample until the outcome.
      rod([411,125,-9],[431,73,-9],2.5,"chrome");
      box([422,65,-8],55,35,8,"slate");box([422,65,-3],50,30,3,"rubber");
      k.path([[405,61,0],[405,58,0],[413,58,0],[413,63,0],[409,66,0],[409,68,0]],1.6,"sun");
      k.ball([409,73,0],1.8,"sun");
      box([431,65,0],16,3,2,"sun");
      if(prediction>0)box([431,65,0],3,16,2,"sun");
    }
    box([247,44,-13],58,50,23,"slate");
    k.stand(247,44,-31);
    for(const d of [-1,1])rod([225,44+16*d,2],[269,44+16*d,2],5,d<0?"red":"blue");
    cap(k,247,44,5,8,10,"brass");
    for(const [a,b] of [[150,190],[360,322]]){
      rod([a,98,0],[b,98,15],3,"brass");lug(k,b,98,16);
    }
    const tip=link?[322,98,33]:[190,98,33];
    if(link){
      cable(k,[190,98,29],tip,"copper",25,6);
      box([257,189,10],34,61,30,"dark");
      cap(k,257,172,26,11,8,"red");
      mark("同じ条件の検電器で再試行",[257,172,31],"fresh");
      mark("A",[150,98,17]);mark(j<0?"B":"C",[360,98,17]);
    }else{
      cable(k,[190,98,26],[209,108,31],"copper",19,3);
      rod([209,108,31],tip,3.5,"copper");
      mark(prediction?"棒を交換":"反対の極性の棒に交換",[247,44,11],"swap");
      k.pad(prediction?"接続プラグ":"右の検電器にプラグを接続",[190,98,41],"lead",face(160,61,362,140,41));
    }
    cap(k,tip[0],tip[1],36,6,12,"hot");
  });

  solid("electric-heating",(k,[n,a,b,c,miss,swept=0,...order])=>{
    const {box,rod,mark}=k;
    const pulses=k.final&&(swept||!n&&!miss),scale=pulses?2:1;
    k.view(-18,30,[238,146,0],451);k.baseplate(238,209,410,186);
    box([238,189,28],374,30,114,"dark");
    rod([58,153,-50],[418,153,-50],32,"chalk");
    for(const x of [55,421]){
      box([x,175,-50],11,69,63,"slate");
      rod([x-11,153,-50],[x+11,153,-50],9,"chrome");
    }
    box([238,169,18],362,3,142,"ceramic");
    // Sprocket holes, roller ends and register marks belong to the moving
    // paper. Neither the blank sheet nor the heads show the target pattern.
    for(const x of [65,411]){
      for(let z=-18;z<=67;z+=17)box([x,167,z],6,1.6,6,"rubber");
      rod([x-5,153,-50],[x+5,153,-50],33,"rubber");
    }
    for(const x of [183,293])box([x,165,25],2.3,2.2,81,"slate");
    for(const [i,h] of [a,b,c].entries()){
      const x=128+110*i;
      box([x,166,25],99,2,83,"steel");
      box([x,164,25],94,2,78,h>=18?"rubber":h>=12?"copper":h>3?"hot":h?"sun":"chalk");
      if(h)for(let j=0;j<5;j++)box([x-35+j*17.5,162,20],6,1.6,48,h>=18?"copper":h>9?"wood":"hot");
      for(let j=0;j<h*scale/3;j++)box([x-40+j*7/scale,162,55],4.5/scale,2,12,h>=18?"chalk":"dark");
      if(pulses){
        k.hoop([x,160,24],35,1.5,h?"dark":"mint",Y);
        for(let j=0;j<2;j++){
          const id=order[2*i+j];
          cap(k,x+21*j-11,187,85,6,3,id?id>3?"laser":"sun":"slate");
        }
      }else cap(k,x,187,85,5,3,n>i?"glow":"slate");
    }
    for(const [x,col,key] of [[145,"hot","low"],[331,"red","high"]]){
      k.stand(x,45,-86,207);
      rod([x,45,-86],[x,45,6],4,"steel");
      rod([x,25,6],[x,68,6],17,col);
      for(let j=0;j<(key==="low"?1:2);j++)rod([x,40+9*j,6],[x,44+9*j,6],17.8,"ceramic");
      rod([x,67,6],[x,103,6],7,"chrome");
      k.coil([x,68,6],[x,96,6],10,4,2,"steel");
      box([x,102,6],84,13,69,"dark");
      k.coil([x-30,114,6],[x+30,114,6],8,9,2,"copper");
      box([x,124,6],82,7,69,"brass");
      cable(k,[x,69,1],[x+26,107,-12],"rubber",0,26,1.9);
      if(n<(pulses?6:3))k.pad(key==="low"?"3 V":"6 V",[x,35,23],pulses?(key==="low"?"scan3":"scan6"):key,
        [[73,35,23,45,33],[403,35,23,435,33],[403,213,23,435,197],[73,213,23,45,197]]);
    }
    mark("感熱紙",[237,161,23],"clear");
  });

  solid("household-circuit",(k,[m,...q])=>{
    const {rod,box,mark}=k;
    if(k.final&&(m===-1||(!m&&!q.length))){
      k.view(-9,10,[238,121,8],451);k.baseplate(236,224,433,114);
      box([234,121,-8],429,199,48,"slate");
      box([91,121,18],122,190,12,"dark");
      // One black backplane keeps every lead legible between the modules.
      box([296,122,16.5],280,194,5,"rubber");
      for(const a of [24.7,442.3])for(const b of [34,208])cap(k,a,b,17,2.8,4,"chrome");
      const stops=[4,6,3,2,4,7],tags=["sun","blue","violet"];
      const cell=n=>[215+(n%3)*89,n<3?73:170];
      const live=(n,j)=>q[j]>=0&&Math.floor(n/3)===Math.floor(q[j]/3)&&(n-q[j]+3)%3<[2,1,3][j];
      for(let n=0;n<6;n++){
        const [x,y]=cell(n),load=[6,5,q[2]===n?5:2].map((v,j)=>live(n,j)?v:0);
        const a=stops[n]+load.reduce((sum,v)=>sum+v,0);
        // A raised faceplate in a dark gasket. Its lower edge stops above
        // the leads, which keep a dark ground below the sockets.
        box([x,y,20],82,88,12,"dark");box([x,y-3,26],75,74,4,"slate");
        // The largest possible collision is 23 A. Each small division is
        // 2 A, and the fifth division is the 10 A branch rating.
        meter(k,x,y-14,33,65,2*a/24-1,a>10?"red":"mint",12);
        const limit=1.88*(10/24-.5);
        box([x+30.5*sin(limit),y-14+65*.64*.31-30.5*cos(limit),36.5],2.6,7,1.4,"red",limit);
        cap(k,x+32,y-36,31,4,7,a>10?"laser":a===10?"sun":"glow");
        // The grey portion of the strip is already in use. The other
        // segments show the timer contributions in the plug colours.
        box([x,y+11.5,30],74,8,8,"rubber");
        let left=x-36;
        [stops[n],...load].forEach((v,j)=>{
          if(!v)return;
          box([left+1.5*v,y+11.5,35],3*v,6,2,j?tags[j-1]:"chrome");
          left+=3*v;
        });
        box([x-6,y+11.5,37],2.4,9,2,"red");
        for(let j=0;j<3;j++){
          lug(k,x+21*(j-1),y+24,26,live(n,j)?tags[j]:"steel");
          if(live(n,j))cap(k,x+21*(j-1),y+24,41,3,3,tags[j]);
        }
        // Reading tap on the dial: one slot's current is measured at a time.
        mark((n<3?"I":"II")+"·"+(n%3+1)+" 測定",[x,y-14,40],"read"+n);
        if(q[3]===n+1)cap(k,x+31,y-30,42,4,3,"chrome");
      }
      for(let j=0;j<3;j++){
        const y=59+62*j,c=tags[j],tip=[127,y,44];
        // A plug-in load cartridge: rim, enamel face, recessed window, pull.
        box([88.5,y,25.5],107,52,8,"slate");box([88.5,y,29.5],101,46,3,"ceramic");
        box([75.5,y,31],58,38,4,"steel");box([75.5,y,32],54,34,4,"rubber");
        k.path([[42.5,y-15,30],[42.5,y-15,38],[42.5,y+15,38],[42.5,y+15,30]],1.9,"chrome");
        // The plug profile carries its real 6+6, 5 or 5+2+2 A pattern at the
        // 3 units per amp of the six strips. Ticks mark 2 A and time slots.
        rule(k,[54,y-9,36],3,6,1,5,"ceramic",true);rule(k,[54.5,y+13.5,36],3,15,1,3,"steel");
        [ [6,6],[5],[5,2,2] ][j].forEach((amp,i)=>box([62+i*15,y+9-amp*1.5,36],11,amp*3,4,c));
        cap(k,127,y,33,11,5,"rubber");cap(k,127,y,40,9,12,c);
        if(q[j]>=0){
          const [x,t]=cell(q[j]),end=[x+21*(j-1),t+24,42];
          // Leads run through the side channel and under the sockets so
          // a later timer cannot hide an earlier meter reading.
          const lane=158+5*j,turn=t+37+3.5*j,out=[lane-5,y,53];
          k.path([tip,out,[lane,y+Math.sign(turn-y)*5,54],[lane,turn,53],
            [end[0]-7,turn,55],[end[0],turn-5,53],end],2.05,c);
          // Moulded strain relief at the jack, insulating skirt at the socket.
          rod(blend(tip,out,.2),blend(tip,out,.7),4.6,c,2.4);
          cap(k,end[0],end[1],43,7.4,4,"rubber");
          cap(k,end[0],end[1],47,6,12,c);
          cap(k,end[0],end[1],54,3,3,"chrome");
        }
        k.pad(["A · 2 枠連続","B · 1 枠","C · 急速加熱 3 枠"][j],tip,"plug"+"ABC"[j],
          face(127,47,409,207,44,125,47,451,212));
      }
      return;
    }
    k.view(21,23,[242,135,0],454);
    const load=(m&1?6:0)+(m&2?5:0)+(m&4?3:0);
    box([240,213,0],441,14,179,"wood");box([240,223,0],432,6,169,"dark");
    box([240,128,-78],432,160,12,"ceramic");
    // One breaker, three outlets and independently switched appliance loads.
    for(const [j,x] of [102,239,370].entries()){
      const on=m&(1<<j);
      box([x,94,-65],63,59,12,"steel");
      for(const d of [-1,1])cap(k,x+d*9,99,-56,4,8,"rubber");
      box([x,79,-56],29,10,8,on?"glow":"slate");
      cable(k,[x,100,-52],[x,180,-19],"rubber",0,8);
      if(k.final){
        // All three cams have their own rail. Contact lamps retain the
        // scheduled duty cycle, while the lower switch tests this instant.
        box([x,58,-65],119,26,17,"dark");
        const home=x-49,slot=n=>x-22+34*n,row=55+64*j;
        rod([home,58,-55],[slot(2),58,-55],2.2,"chrome");
        for(let z=0;z<3;z++)cap(k,slot(z),58,-50,7,7,q[z]&1<<j?"glow":"slate");
        const count=[2,1,3][j];
        for(let z=0;z<count;z++)cap(k,x+(z-(count-1)/2)*10,45,-54,4,7,"sun");
        box([home,58,-48],11,18,11,"brass");
        k.slide("ABC"[j]+" · "+count+" 目盛り引く",[home,58,-42],"cam"+j,[
          [home,58,-42,197,row],[slot(0),58,-42,252,row],[slot(2),58,-42,404,row]
        ]);
      }else for(let z=0;z<3;z++)k.ball([x-17+17*z,58,-71],4,q[z]&1<<j?"glow":"slate");
    }
    // A kettle with spout and grip, a two-slot toaster and a ceramic hot plate.
    rod([99,205,21],[99,193,21],48,"dark");
    rod([99,193,21],[99,110,21],43,"steel",32);
    rod([99,109,21],[99,102,21],33,"rubber",16);
    k.path([[133,120,21],[155,123,21],[158,163,21],[135,177,21]],6,"rubber");
    rod([69,139,21],[43,110,21],14,"chrome",8);
    for(const z of [m&1?"sun":"slate"])k.hoop([99,193,21],43,2,z,Y);
    box([232,164,22],104,81,73,"red");
    box([232,125,22],99,6,71,"chrome");
    for(const z of [6,38]){
      box([232,120,z],75,5,13,"rubber");
      box([232,117,z],68,2,4,m&2?"laser":"copper");
    }
    box([289,m&2?172:145,22],18,9,24,"rubber");
    rod([370,205,22],[370,181,22],50,"dark",48);
    for(let j=1;j<5;j++)k.hoop([370,178,22],j*9,3,m&4?"laser":"chrome",Y);
    box([441,110,-61],28,73,23,"dark");
    k.ball([441,89,-47],6,load>10?"laser":load?"glow":"slate");
    rod([441,112,-49],[441,load>10?128:102,-37],5,"red");
    mark("A／6 A",[96,105,20],"a0");mark("B／5 A",[232,141,56],"a1");mark("C／3 A",[371,177,22],"a2");
    // Retain the two atlas button positions, using the centre of this
    // panel to compare the running total against the breaker threshold.
    box([235,208,88],173,33,19,"dark");
    box([235,208,99],78,19,3,"rubber");
    if(load)box([200+load*2.5,208,101],load*5,8,2,load>10?"laser":"glow");
    for(let a=0;a<=14;a+=2)box([200+5*a,214,102],1.7,4,1.2,"steel");
    box([250,207,103],2.8,18,2,"sun");
    for(const [key,x,c] of [["undo",182,"red"],["next",288,"mint"]]){
      cap(k,x,208,99,10,8,k.tools.get(key)?.apply?c:"steel");
      const d=key==="undo"?-1:1;
      k.prism([[x+6*d,208],[x-3*d,203],[x-3*d,213]],104,1.5,"dark");
      mark(key==="undo"?"一つ戻す":"一枠確定",[x,208,105],key);
    }
  });

  solid("rlc-resonance",(k,[n,r,d,hz,c])=>{
    const {rod,box,mark}=k,C=c??[.68,1,1.5][n],f=1/(tau*sqrt(.01*C*1e-6)),level=d/100;
    const width=r*sqrt(1/level**2-1)/(.01*tau),center=hypot(f,width/2);
    k.view(13,12,[240,123,1],457);k.baseplate(239,222,423,163);
    box([170,128,-31],251,183,77,"slate");box([170,123,9],230,151,6,"rubber");
    const x=v=>66+(v-850)/1800*207,y=h=>187-h*120;
    for(let j=0;j<=6;j++)rod([x(850+j*300),62,14],[x(850+j*300),190,14],.6,"slate");
    const gain=q=>r/hypot(r,tau*.01*q-1e6/(tau*q*C));
    k.path(steps(240,t=>[x(850+t*1800),y(gain(850+1800*t)),17]),1.6,"ray");
    box([169,y(level),21],213,2,2,"mint");
    for(const h of [center-width/2,center+width/2])if(h>=850&&h<=2650)k.ball([x(h),y(level),24],3.7,"glow");
    cap(k,57,y(level),25,8,14,"brass");
    for(const u of [318,430]){
      k.stand(u,91,-24,221);box([u,91,-24],9,86,73,"dark");
    }
    rod([318,92,-24],[430,92,-24],17,"steel");
    k.coil([324,92,-24],[424,92,-24],32,17,2.3,"copper");
    if(!k.final)for(const [i,u] of [327,374,421].entries()){
      const top=174-i*11-(i===n?12:0);
      rod([u,218,7],[u,top,7],17,i===n?"blue":"slate");
      rod([u,top,7],[u,top-4,7],16,"steel");
      if(i===n)k.hoop([u,top,7],16,2,"glow",Y);
    }
    cable(k,[314,92,-24],[281,163,1],"red",16);
    if(!k.final){
      cable(k,[432,92,-24],[327+47*n,158-11*n,7],"rubber",0,21);
      cable(k,[327+47*n,208,7],[269,205,42],"red",3,11);
    }else{
      cable(k,[432,92,-24],[427,150,7],"rubber",0,21);
      cable(k,[323,188,7],[269,205,42],"red",3,11);
    }
    box([170,206,39],231,32,52,"dark");
    rod([66,206,67],[273,206,67],4,"steel");
    // Frequency and resistance share the casing but use different
    // graticules, 18 frequency intervals or 26 one-ohm intervals.
    const divisions=k.final?26:18;
    rule(k,[66,202,66],divisions,207/divisions,2,10);
    if(!k.final){
      const h=x(hz),position=[h,206,72];
      box(position,12,23,12,"hot");
      rod([h,64,18],[h,187,18],1.2,"sun");
      rod([h,187,18],[h,194,70],1.1,"brass");
      k.ball([h,y(gain(hz)),25],5,"hot");
      k.slide("振幅の目盛り",[57,y(level),32],"level",[[57,y(.4),32,29,109],[57,y(.95),32,29,43]]);
      k.slide("掃引信号発生器",position,"probe",steps(18,t=>[66+207*t,206,72,68+360*t,213]));
      mark("10 mH",[375,92,9]);mark(C+" μF",[327+47*n,158-11*n,21]);
    }else{
      const q=[66+207*(r-2)/26,206,72];
      box(q,11,24,10,"brass");
      k.slide("直列抵抗",q,"r",steps(26,t=>[66+207*t,206,72,68+312*t,213]));
      rod([x(1590),57,15],[x(1590),190,15],.95,"sun");
      const travel=105*(C-.68)/.82;
      box([375,209,6],125,21,81,"dark");
      for(const y of [150,188])box([375,y,7],105,6,65,"copper");
      // A folded strip unrolls from a cartridge on the left.
      box([314,169,7],17,45,73,"slate");
      if(travel>0)box([322.5+travel/2,169,7],travel,25,59,"blue");
      rule(k,[322.5,195,43],10,10.5,5,9);
      box([322.5+travel,169,44],9,24,11,"brass");
      cap(k,322.5+travel,169,50,4,5,"steel");
      k.slide("コンデンサーの誘電体",[322.5+travel,169,50],"blade",
        [[322.5,169,50,236,23],[427.5,169,50,452,23]]);
      mark("1590 Hz",[x(1590),64,19]);
      // A three-channel detector uses the same fractional power as the
      // calibrated graph, with separate threshold marks for the neighbour.
      const signals=hz<1/(tau*sqrt(.01*.68e-6))?[1500,1680,1300]:[1530,1650,1840];
      box([373,54,47],133,62,17,"dark");
      for(const a of [315,431])rod([a,68,39],[a,82,4],3,"steel");
      signals.forEach((h,i)=>{
        const a=gain(h),z=36+17*i,col=i===2?"laser":"glow";
        k.ball([x(h),y(a),25],3.3,col);
        box([373,z,56],112,9,2,"slate");
        box([317+56*a*a,z,58],112*a*a,7,3,col);
        box([317+112*(i===2?.1:.5),z,60],2,12,2,"chalk");
      });
      mark("側波帯と隣の局",[430,57,60]);
    }
  });

  solid("voltage-divider",(k,[s,r,j,prev,w,light,lit,dimmed])=>{
    const live=k.final&&w!=null,on=live?light:5*(s?1+2*j:r)/(r+1+2*j)>3;
    const {rod,box,mark}=k,l=1+2*j,v=5*(s?l:r)/(r+l);
    k.view(-17,17,[238,128,7],443);
    k.baseplate(238,221,423,129);
    // A ceramic LDR with a serpentine film and a sliding opaque screen.
    box([155,137,-20],190,164,41,"dark");
    box([155,110,3],153,74,7,"ceramic");
    for(let n=0;n<12;n++){
      const x=89+12*n,col=n<j?"wood":"hot";
      rod([x,86,9],[x,134,9],2.7,col);
      if(n<11)rod([x,n%2?86:134,9],[x+12,n%2?86:134,9],2.7,col);
    }
    for(const y of [68,150])rod([70,y,16],[245,y,16],3,"chrome");
    if(j)box([83+6*j,109,20],12*j,78,6,"slate");
    box([83+12*j,109,25],9,93,11,"brass");
    box([350,146,-19],125,146,65,"slate");
    lamp(k,351,129,13,41,on?4:0);
    cap(k,166,183,8,19,12,"steel");
    rod([166,183,14],[166+(s?16:-16),180,37],4,"rubber");
    const pivot=[166+(s?16:-16),180,37];k.ball(pivot,8,"red");
    dial(k,346,193,19,15,(r-5)*.54);
    for(const [y,c,slack]of [[130,"red",36],[180,"rubber",18]]){
      lug(k,236,y,0,c);lug(k,300,y,14,c);
      cable(k,[236,y,13],[300,y,27],c,slack,26);
    }
    for(let a=0;a<=5;a++)box([300+16*a,91,19],2,6,2,"ceramic");
    rule(k,[83,63,2],12,12,3,9,"steel");
    box([340,86,15],100,20,4,"rubber");
    rod([300,86,19],[380,86,19],1.8,"steel");
    if(live){
      for(const d of [-1,1])box([348+1.6*w*d,86,22],1.8,16,3,"sun");
      for(const [n,y,c]of [[lit,65,"glow"],[dimmed,154,"uv"]])if(n>=0)box([83+12*n,y,32],10,8,5,c);
      dialScale(k,394,179,20,19,-1.72,1.72,4);
      dial(k,394,179,23,15,(w-3)*.86);
      knob(k,"比較器のヒステリシス調節","band",394,179,40,15,(w-3)*.86,-1.72,1.72,[162,146],[246,146]);
    }else box([348,86,22],2.2,16,3,"sun");
    if(prev)k.hoop([300+prev*16,86,24],6,1.6,"violet");
    k.ball([300+v*16,86,29],4,on?"glow":"ray");
    k.slide("遮光板",[83+12*j,100,31],k.final&&!live?"shade":"sweep",[[83,100,31,263,127],[227,100,31,455,127]]);
    mark("常夜灯",[350,129,75]);
    if(k.final){
      mark("上下の抵抗を交換",pivot,"swap");knob(k,"固定抵抗","r",346,193,37,14,(r-5)*.54,-2.16,2.16,[53,206],[309,206]);
    }
  });

  solid("rc-timer",(k,[rc,gap,held,level,seen])=>{
    const {rod,box,mark}=k,v=9*(1-exp(-1/rc)),rem=v*exp(-gap/rc),peak=v+rem*exp(-1/rc);
    k.view(-17,15,[242,131,4],458);k.baseplate(241,218,420,145);
    // The roller chart, retained pin and comparator line all use the same scale.
    box([210,130,-40],309,164,56,"slate");
    box([209,126,-5],272,129,4,"ceramic");
    for(const x of [75,348])rod([x,60,0],[x,194,0],8,"chrome");
    const x=t=>81+52*t,y=h=>177-15*h,limit=k.final?4+level/2:2;
    for(let n=1;n<=4;n++)rod([x(n),70,-2],[x(n),177,-2],.7,"steel");
    for(let i=1;i<8;i++)box([88,y(i),0],12,1.45,1,"slate");
    rod([81,177,-2],[341,177,-2],.8,"steel");
    for(let j=81;j<341;j+=12)rod([j,y(limit),-1],[j+7,y(limit),-1],1,"copper");
    const seg=(t,dt,b,c,col)=>k.path(steps(24,p=>[x(t+dt*p),y(b+(c-b)*exp(-dt*p/rc)),1]),1.8,col);
    seg(0,1,9,0,"mint");seg(1,gap,0,v,"slate");seg(1+gap,1,9,rem,"blue");
    if(gap<3)seg(2+gap,3-gap,0,peak,"slate");
    for(const [h,t] of [[v,1],[rem,1+gap],[peak,2+gap]])k.ball([x(t),y(h),1],4.4,"red");
    if(held)k.hoop([x(1+held),y(v*exp(-held/rc)),6],6,1.6,"violet");
    rod([60,52,16],[360,52,16],4,"steel");
    rule(k,[x(0),54,20],20,x(.25)-x(0),4,13,"slate");
    for(const t of [0,1+gap]){
      box([x(t)+26,53,16],52,16,22,t?"blue":"mint");
      box([x(t),53,27],4,20,5,"brass");
    }
    for(const x of [67,354])box([x,56,1],12,26,36,"dark");
    box([398,152,-25],71,125,79,"dark");
    dialScale(k,397,146,15,28,-2.3,2.3,10);
    dial(k,397,146,14,25,4.6*(rc-2.25)/2.5);
    for(let i=0;i<2;i++){
      rod([395,89,4-34*i],[395,53,4-34*i],15,"blue");
      rod([395,53,4-34*i],[395,49,4-34*i],14,"chrome");
    }
    box([247,202,42],220,28,46,"dark");
    resistor(k,[150,195,61],[340,195,61],0,"ceramic",7);
    k.coil([199,195,61],[296,195,61],7.6,18,1.6,"copper");
    box([199+97*(rc-1)/2.5,189,65],8,18,15,"brass");
    k.slide("2 番目のカム",[x(1+gap),53,30],"gap",[[x(1.5),53,30,138,36],[x(4),53,30,288,36]]);
    knob(k,"時定数","rc",397,146,33,23,4.6*(rc-2.25)/2.5,-2.3,2.3,[88,207],[278,207]);
    mark("放電後の残留電圧",[x(1+gap),y(rem),5],k.final?undefined:"hold");
    if(k.final){
      // Rings are measurements. The live graph alone is a preview.
      const result=t=>{
        const sampled=seen&(1<<(4*t-2));
        return !sampled?0:v>=limit?3:v*(1+exp(-(1+t)/rc))>=limit?2:1;
      };
      const colors=["rubber","ray","glow","laser"];
      const tested=[];
      for(let j=0;j<=10;j++){
        const t=.5+.25*j,n=result(t);
        if(n){
          tested.push(t);
          cap(k,x(1+t),65,4,3.2,5,colors[n]);
          k.hoop([x(2+t),y(v*(1+exp(-(1+t)/rc))),6],6,1.5,colors[n]);
        }
      }
      for(const [i,t] of [tested.filter(t=>t<=1).at(-1),tested.find(t=>t>=2)].entries()){
        const n=t?result(t):0;
        cap(k,383+29*i,103,18,9,7,"chrome");
        cap(k,383+29*i,103,22,6,5,colors[n]);
      }
      lamp(k,73,197,3,16,result(gap)>1?8:0,v>=limit?"laser":"sun");
      box([110,198,14],43,34,35,"dark");
      cap(k,110,197,34,12,8,"steel");cap(k,110,197,40,9,7,"red");
      box([397,194,16],53,12,6,"slate");
      for(let i=0;i<3;i++)cap(k,380+i*17,194,21,5,6,i===level?"sun":"rubber");
      mark("点灯しきい値",[380+17*level,194,25],"level");
      mark("試験ボタン",[110,197,43],"test");
    }
  });

  solid("electrolysis",(k,[i,s,qa,qb,absA,absB,pair=0,shared=0])=>{
    const {rod,box,mark}=k;
    const a=(k.final?3:0)+qa/300,b=(k.final?1:0)+qb/300;
    const next=(i?b:a)+s,other=(i?a:b)-s,can=next>=0&&next<=6&&(!pair||other>=0&&other<=6);
    k.view(26,16,[240,127,0],435);
    k.baseplate(239,225,427,178);
    // Dry parking slot to the right of a glass cell, with only one
    // electrical contact on the rotating carrier above the electrolyte.
    box([192,214,0],272,14,131,"slate");
    for(const z of [-54,54])box([191,152,z],255,110,4,"glass");
    for(const x of [64,318])box([x,152,0],4,110,109,"glass");
    for(const z of [-55,55])rod([61,95,z],[321,95,z],3,"steel");
    // Keep the copper visible through the front wall. Most of the depth
    // colour comes from the back and surface of the electrolyte.
    box([191,172,-50],249,68,2,"water");
    box([191,172,1],249,68,100,"haze");
    box([191,138,0],249,2,102,"water");
    if(!pair)box([101,134,0],25,121,38,"copper");
    else{
      box([395,134,0],25,121,38,"copper");
      rod([395,48,0],[395,82,0],4,"chrome");
      rod([101,48,0],[265,48,0],5,"steel");
    }
    box([101,69,0],30,23,43,s>0?"red":"blue");
    cap(k,101,69,22,5,6,"brass");
    // Terminal signs reverse with the switch. The parked workpiece is
    // visually isolated from the live contact on the carousel.
    for(const [x,y,z,p]of [[101,69,28,s],[265,86,15,-s]]){
      box([x,y,z],14,2.7,2,"chalk");
      if(p>0)box([x,y,z],2.7,12,2,"chalk");
    }
    if(!pair)for(const y of [112,124])box([101,y,19],22,1,1,"hot");
    box([394,217,0],85,8,77,"dark");
    k.stand(330,48,-36,224);
    rod([330,48,-36],[330,48,0],7,"chrome");
    rod([258,48,0],[402,48,0],7,"steel");
    rod([330,54,0],[330,32,0],16,"dark");
    rod([330,36,0],[330,30,0],13,"brass");
    box([330,29,0],22,2,4,"dark");
    k.hoop([330,47,0],17,2.2,"chrome",Y);
    for(const [j,n] of [[0,a],[1,b]]){
      const x=i===j?265:pair?101:395,width=j?66:22,depth=3*n/(j?3:1);
      rod([x,46,0],[x,85,0],5,"chrome");
      box([x,137,0],width,110,9,"steel");
      if(x!==101)box([x,86,0],25,15,14,i===j?s>0?"blue":"red":"rubber");
      cap(k,x,86,9,4,4,"brass");
      // The two silver masks expose 1:3 areas. Exaggerate only the
      // thickness perpendicular to the surface, not the plated area.
      box([x,119,5],width,38,2,"slate");
      if(n)box([x,166,4.5+depth/2],width,52,depth,"copper");
      for(let t=0;t<=j;t++)box([x+12*t-6*j,116,7],5,14,2,"brass");
    }
    if(can)for(const y of [153,183]){
      k.arrow([177-32*s,y,24],[177+32*s,y,24],3.05,"dark");
      k.arrow([177-32*s,y,29],[177+32*s,y,29],1.95,"ray");
    }
    for(let j=0;j<8;j++)k.ball([119+16*j,151+(j%3)*20,-18+j%2*18],3,"blue");
    // Polarity and cumulative absolute charge are independent indicators.
    box([180,86,-52],98,107,48,"dark");
    cap(k,178,68,-27,21,9,"steel");
    const tip=[178+15*s,67,-4];
    rod([178,68,-23],tip,4,"chrome");k.ball(tip,8,"red");
    cap(k,178,112,-25,16,12,"rubber");cap(k,178,112,-14,11,14,can?"glow":"slate");
    for(let j=0;j<6;j++)box([149+17*j,214,66],12,5,2,absA+absB-shared>300*j?"sun":"rubber");
    // A pair of equal scales on the rail makes the thickness comparison
    // legible even through the glass. The second gauge divides by area.
    for(const [x,depth] of [[103,a],[274,b/3]]){
      box([x,214,67],67,12,6,"dark");
      if(depth)box([x-30+5*depth,214,71],10*depth,6,2,"hot");
      for(let m=0;m<=6;m++)rod([x-30+10*m,209,72],[x-30+10*m,212,72],.7,"steel");
    }
    cable(k,[101,65,0],[143,42,-39],s>0?"red":"rubber",-21);
    cable(k,[214,42,-39],[265,45,0],s>0?"rubber":"red",-16);
    mark("極性の切り替え",tip,"pol");
    mark("加工物の回転台",[330,30,0],"plate");
    mark("300 C",[178,112,-7],"step");
    mark("銅電極",[pair?395:101,157,20]);
    if(k.final){
      // Clip above the front tank rim and below the polarity mark.
      const x=pair?101:395;
      box([x,85,11],27,9,16,"rubber");
      box([x,85,21],21,8,5,"hot");
      k.slide("対極を交換",[x,85,24],"pair",[[101,85,24,52,103],[395,85,24,337,217]]);
    }
  });

  solid("bode-low-pass",(k,[m,j,test,end=j>100||test?413:67,reel=67])=>{
    const {box,rod,mark}=k,freq=[100,200,500,1000,2000,5000],cuts=[100,500,1000];
    const db=f=>cuts.reduce((v,q,t)=>v-((m>>t)&1)*10*Math.log10(1+(f/q)**2),0);
    k.view(23,15,[234,125,1],449);
    box([235,124,-16],396,184,97,"wood");
    box([235,124,33],386,178,6,"slate");
    for(const x of [75,402])box([x,220,-11],41,12,74,"rubber");
    const phase=-2.45+4.9*(reel-67)/346;
    for(const [x,r] of [[112,42],[228,35]]){
      cap(k,x,104,40,51,11,"steel");
      cap(k,x,104,49,r,12,"wood");cap(k,x,104,56,51,3,"glass");
      for(let n=0;n<3;n++){
        const a=n*tau/3+phase+2.45;
        rod([x,104,58],along(x,104,46,a,58),5,"steel");
      }
      cap(k,x,104,60,10,9,"rubber");cap(k,x,104,65,5,5,"brass");
    }
    const tape=x=>78+315*(x-67)/346;
    if(end>67)rod([78,202,44],[tape(end),202,44],2.4,"glow");
    if(k.final&&k.prior[0])cap(k,78+315*Math.log(k.prior[0][1]/100)/Math.log(50),180,43,4,3,"violet");
    const crank=[112+42*sin(phase),104-42*cos(phase),69];
    cap(k,crank[0],crank[1],63,7,12,"brass");
    knob(k,"テープを巻いて録音","wind",112,104,69,42,phase,-2.45,2.45,[67,60],[413,60]);
    for(const x of [145,196])cap(k,x,159,45,8,19,"chrome");
    // The magnetic tape passes both guides and the read head, clear
    // of the six logarithmically spaced tone selections below it.
    box([170,151,44],27,21,14,"steel");
    box([170,161,49],21,8,9,"rubber");
    k.path([[76,124,49],[137,162,49],[145,166,49],[196,166,49],[204,163,49],[254,127,49]],2.2,"rubber");
    meter(k,353,88,43,102,end>67?2*10**(db(j)/10)-1:null);
    box([353,64,46],3.8,9,2,"hot");
    mark("相対電力、中央で半分",[353,89,52]);
    for(const [i,f] of cuts.entries()){
      const x=315+i*38,y=m&(1<<i)?156:141;
      box([x,148,41],30,43,10,"rubber");
      box([x,y,49],22,20,13,m&(1<<i)?"mint":"ceramic");
      mark(f+" Hz",[x,y,55],"insert"+i);
    }
    const px=i=>78+315*Math.log(i/100)/Math.log(50);
    rod([78,191,43],[393,191,43],3,"rubber");
    for(const i of freq)box([px(i),181,39],2,8,2,"ceramic");
    for(const [x,t,pass] of [[57,1,db(100)>=-1],[413,2,db(5000)<=-32]])k.ball([x,191,43],5,test&t?pass?"glow":"laser":"rubber");
    box([px(j),190,51],9,26,18,"hot");
    k.slide(k.atlas?"試験音のスライダー":"再生ヘッド",[px(j),190,60],"head",[[78,190,60,67,203],[393,190,60,413,203]]);
    k.atlas?.(2,3,4,5,1);
  });

  solid("wire-resistivity",(k,[l,g,m,b])=>{
    const triple=k.final&&b!=null;
    const {box,rod,mark}=k,cut=134+30*l,t=2.7*sqrt([.5,1,2][g]);
    k.view(-20,22,[238,131,0],451);k.baseplate(237,219,429,162);
    k.stand(72,26,-52,218);
    for(let j=0;j<3;j++){
      const y=54+j*60;
      rod([72,y,-53],[72,y,28],5,"chrome");
      for(const z of [-31,20])cap(k,72,y,z,26,5,j===g?"brass":"slate");
      k.coil([72,y,-28],[72,y,17],21,10-2*j,1.65+j*.82,"copper");
      mark([.5,1,2][j]+" mm²",[72,y,24],"g"+j);
    }
    box([284,148,-43],328,135,15,"ceramic");
    for(let j=0;j<3;j++){
      // Cross-sectional area, not radius, doubles between spools.
      cap(k,72,54+60*j,32,4.9*2**(j/2),6,"copper");
    }
    for(const x of [134,434])box([x,116,-28],11,13,12,"dark");
    for(let j=0;j<=10;j++)box([134+j*30,92,-33],2,j%5?11:18,4,"slate");
    if(triple){
      const lengths=[l,b-l,10-b],sum=lengths.reduce((a,n)=>a+1/n,0);
      const colors=["hot","violet","blue"];
      if(!m)cable(k,[72,54+60*g,4],[134,118,-20],"copper",4,19,t);
      if(m)for(const u of [134,434])rod([u,123,-23],[u,193,-23],3.2,"chrome");
      for(let i=0;i<3;i++){
        const y=123+35*i,c=colors[i],n=lengths[i],start=[134,cut,134+30*b][i];
        if(m){
          rod([134,y,-23],[134+30*n,y,-23],t,c);
          rod([134+30*n,y,-23],[434,y,-23],1.7,"chrome");
          cap(k,134+30*n,y,-23,4,8,"brass");
          k.arrow([145,y+11,-16],[145+196/n/sum,y+11,-16],2.15,"mint");
        }else{
          rod([start,118,-20],[start+30*n,118,-20],t,c);
          box([266,138+33*i,-34],259,13,3,"slate");
          box([138+12.8*n,138+33*i,-32],25.6*n,6,2,c);
        }
      }
    }else if(!m){
      cable(k,[72,54+60*g,4],[134,118,-20],"copper",4,19,t);
      rod([134,118,-20],[cut,118,-20],t,"hot");rod([cut,118,-20],[434,118,-20],t,"blue");
      // Project both unconnected lengths onto the two empty cutting
      // channels. The actual bus bars appear only after joining.
      for(const [y,n,c] of [[147,l,"hot"],[183,10-l,"blue"]]){
        box([267,y,-34],258,14,3,"slate");
        box([139+12.8*n,y,-32],25.6*n,6,2,c);
        for(let j=0;j<=10;j++)box([139+25.6*j,y+7,-31],1.8,j%5?4:7,1.5,"dark");
      }
    }else{
      for(const x of [134,434]){
        rod([x,126,-25],[x,185,-25],4,"chrome");
        for(const y of [126,185])lug(k,x,y,-34);
      }
      for(const [y,n,col] of [[126,l,"hot"],[185,10-l,"blue"]]){
        rod([134,y,-25],[134+30*n,y,-25],t,col);
        rod([134+30*n,y,-25],[434,y,-25],1.7,"chrome");
        cap(k,134+30*n,y,-25,4,8,"brass");
        // A common arrow scale compares the two inverse resistances.
        const v=min(l,10-l)/n;
        k.arrow([149,y+13,-17],[149+115*v,y+13,-17],2.15,"mint");
      }
    }
    const s=m?5:16;
    box([431,156,-14],34,36,31,"dark");
    cap(k,431,156,6,11,13,m?"glow":"red");
    for(const d of [-1,1])box([431,156+d*4,13],12,2.1,1.8,"dark");
    mark("切って並列接続",[431,156,14],triple||k.phase===1?"press":"join");
    if(triple){
      for(const [x,key,lo,hi,label] of [[cut,"cut",1,8,"1 本目のはさみ"],[134+30*b,"cut2",2,9,"2 本目のはさみ"]]){
        for(const d of [-1,1]){
          k.hoop([x+d*7.6,52,3],5.7,1.8,"red");
          rod([x+d*7.6,58,3],[x,84,1],2.8,"steel");
          rod([x,84,1],[x-d*(m?3:10),123,-21],4.4,"chrome",1);
        }
        cap(k,x,84,3,5,10,"brass");
        k.slide(label,[x,84,12],key,[lo,hi].map(i=>[134+30*i,84,12,60+36*i,80]));
      }
      return;
    }
    for(const d of [-1,1]){
      k.hoop([cut+d*15,46,1],12,3,"red");
      rod([cut+d*15,58,1],[cut,84,0],3.5,"steel");
      rod([cut,84,0],[cut-s*d,124,-21],5,"chrome",1);
    }
    cap(k,cut,84,3,5,10,"brass");k.slide("はさみ",[cut,84,12],"cut",[[164,84,12,96,80],[404,84,12,384,80]]);
  });

  solid("resistance-vs-temperature",(k,[p,h,on,log,t,mode,s0,s1,origin,...tape])=>{
    const {rod,box,mark}=k,x=89+151*h;
    if(!k.final&&!tape.length)tape.push(origin=2*h+on);
    const lastSource=!k.final&&h===1&&tape.length>1?(tape.at(-2)>>1)-1:0;
    k.view(20,18,[237,134,0],458);
    k.baseplate(240,222,447,164);
    for(const a of [89,240,391]){
      rod([a,220,6],[a,205,6],56,"slate");
      k.hoop([a,205,6],49,3,a===89?"blue":a===391?"red":"mint",Y);
      rod([a,202,6],[a,115,6],45,"glass",49);
      rod([a,200,6],[a,141,6],44,"water",47);
      for(let j=0;j<5;j++)box([a+11,128+14*j,52-j*.55],j%2?7:13,2.5,1.5,"ceramic");
      k.hoop([a,116,6],48,2,"chrome",Y);
      // Opaque floating ice and rising heat name the end baths by shape.
      // Neither adds another transparent layer inside the glass.
      if(a===89)for(const [dx,z,q] of [[-21,11,.31],[3,-17,-.26],[17,24,.14]])box([a+dx,139,z],19,15,18,"chalk",q,.5);
      if(a===391){
        k.coil([a,201,6],[a,187,6],31,2,2.4,"hot");
        for(const d of [-1,1])k.path(steps(8,u=>[a+24*d+3.4*sin(tau*u),137-18*u,6]),1.6,"hot");
      }
    }
    // A post clamp and arm hold the motor can. Three rear struts carry the
    // guard, so nothing crosses the blade outline from the front.
    k.stand(297,42,-58,221);
    box([297,58,-55],14,15,19,"dark");cap(k,297,58,-43,4,5,"brass");
    rod([297,58,-52],[366,58,-52],3.6,"chrome");
    rod([378,58,-42],[378,58,-61],14.5,"dark",11.5);
    k.hoop([378,58,-52],13.5,2,"steel");
    k.hoop([378,58,-33],42.5,2.3,"steel");
    for(let j=0;j<3;j++){
      const a=PI/2+tau*j/3;
      rod(along(378,58,12,a,-43),along(378,58,41.5,a,-34),1.5,"steel");
    }
    cap(k,378,58,-38.5,5,9,"chrome");rod([378,58,-35],[378,58,-24],11,"dark",9.5);
    // [radius, angle] outlines of one clockwise blade, split along its
    // camber. The nearer trailing lip shows pitch without a twisted mesh.
    const leaf=[[9,.42],[13,.74],[18.5,.96],[24,1.06],[28.8,1.02],[31.6,.84],
      [32.2,.58],[31.9,.36],[24,.43],[17,.41],[12,.29],[9,.04]];
    const lip=[[9,-.34],[12,.05],[17,.2],[24,.25],[30.6,.22],[31.9,.4],[24,.47],[17,.45],[12,.33],[9,.08]];
    const wake=[0,.25,.5,.75,1,.75,.5,.25,0].map((u,i)=>[35.8+(i<5?1.9:-1.9)*(1-u),.34-.92*u]);
    const vane=(a,shape,z,c)=>k.prism(shape.map(([r,q])=>along(378,58,r,a+q).slice(0,2)),z,2.4,c);
    for(let j=0;j<5;j++){
      const a=tau*j/5+(on?.5:0);
      vane(a,leaf,-31.6,on?"mint":"ceramic");
      vane(a,lip,-30,on?"glow":"steel");
      // Tapered wakes fill the gap inside the guard only while running. The
      // gap is empty at rest, even in greyscale or behind the hot probe.
      if(on)vane(a,wake,-31,"glow");
    }
    cap(k,378,58,-20,7,12,"brass");
    box([131,55,-55],153,66,28,"dark");
    if(k.final){
      box([175,55,-38],88,61,13,"dark");
      // Sensor current, ON and OFF all share the 1.9–5.9 mA scale.
      // A fixed probe position can therefore retain either fan state.
      const reading=5/(p?1.5*exp(-.5*(h-1)):1+.1*(h-1));
      const needle=142+71*(10*reading-19)/40;
      rod([142,55,-27],[213,55,-27],2.6,"slate");
      box([needle,55,-17],3.9,16,3,"chalk");
      for(const y of [40,70]){
        rod([142,y,-29],[213,y,-29],2,"chrome");
        for(let j=0;j<9;j++)box([142+j*8.875,y-7,-30],1,6,2,"ceramic");
      }
      for(const [row,y,v,c] of [[0,40,s0??2*t+3,"mint"],[1,70,s1??2*t-3,"sun"]]){
        const x=142+71*(v-19)/40;
        box([x,y,-24],9,17,13,"brass");
        box([x,y,-16],4,14,2,c);
        cable(k,[212,y,-36],[x,y,-17],c,0,10,1.6);
        k.slide(row?"OFF · 停止接点":"ON · 起動接点",[x,y,-17],row?"dropOut":"pullIn",
          [[142,y,-17,130,row?80:23],[213,y,-17,350,row?80:23]]);
      }
    }else{
      // A three-position recorder. The voltage supply and current range
      // are fixed in the first investigation. Both thresholds share the
      // same physical scale as the actual current samples.
      box([157,55,-38],125,65,8,"rubber");
      const Y=i=>49-39*(i-5),X=j=>111+46*j;
      for(const [v,c]of [[t/5+.3,"mint"],[t/5-.3,"sun"]]){
        box([157,Y(v),-32],111,2.3,1.5,c);
      }
      const level=r=>Y(5/(1+.1*((r>>1)-1)));
      const samples=tape.map((r,j)=>[X(j),level(r),-29]);
      const stored=!tape.includes(origin);
      if(stored)k.hoop([100,level(origin),-31],3.8,1.35,"sun");
      if(stored||tape.length===3&&(tape[0]>>1)===(tape[2]>>1))
        for(let i=0;i<9;i++)box([117+10*i,stored?level(origin):samples[0][1],-31],6,1.45,1,"chalk");
      for(let j=1;j<samples.length;j++)k.arrow(samples[j-1],samples[j],1.65,"chalk");
      for(const [j,r]of tape.entries()){
        k.ball(samples[j],4.6,r&1?"glow":"sun");
        if(r&1)box([X(j),78,-32],3.5,11,2,"mint");
        else k.hoop([X(j),78,-32],4.8,1.6,"sun");
      }
    }
    cap(k,77,55,-36,15,10,"rubber");cap(k,77,55,-27,10,12,p?"violet":"hot");
    k.hoop([77,55,-31],11.7,1.8,"chrome");
    k.stand(131,75,-55,220);
    if(k.final){
      // Keep both lamps clear of the sliding contact bank (x >= 131).
      k.ball([103,54,-34],6.5,log&2?"sun":"slate");
      k.ball([121,54,-34],6.5,log&1?"glow":"slate");
    }
    // Only recorded returns light a path. I and O indicate the fan state
    // observed at room temperature, irrespective of the probe's current bath.
    if(k.final?log:lastSource){
      cap(k,240,204,63,6,14,"ceramic");
      for(const d of [-1,1]){
        if(k.final?!(log&(d>0?1:2)):lastSource!==d)continue;
        const source=240+d*151,signal=240+d*75,c=d>0?"red":"blue";
        cap(k,source,204,59,4.5,18,c);
        k.arrow([source,204,68],[240+d*10,204,68],2.8,c);
        cap(k,signal,204,68,12,8,"rubber");
        if(k.final?d>0:on)box([signal,204,74],4,15,4,"mint");
        else k.hoop([signal,204,74],6.7,2,"sun");
      }
    }
    rod([x,88,6],[x,165,6],4,"steel");
    rod([x,66,6],[x,101,6],11,p?"violet":"hot");
    k.ball([x,169,6],6,p?"uv":"brass");
    // A boot and ferrule join lead, grip and sheath; a bridge rests on the
    // rim. One or two rubber bands repeat the A or B tag without colour.
    rod([x,67,6],[x,54,6],6.5,"rubber",3);
    rod([x,100,6],[x,108,6],8,"chrome",5);
    for(let j=0;j<=(p?1:0);j++)rod([x,93-7*j,6],[x,96.5-7*j,6],11.6,"rubber");
    box([x,112,6],102,5,12,"slate");
    const lift=k.final?0:11;
    k.path([[x,68,6],[x,34-lift,5],[(x+77)/2,12-lift,-3],[77,18-lift,-12],[77,55,-20]],2.3,"rubber");
    // The classroom challenge retains its calibrated rail. The initial
    // experiment also allows raising the probe over intervening baths.
    if(k.final)k.slide("水槽の温度センサー",[x,82,14],"bathPath",[[89,82,14,89,160],[391,82,14,391,160]]);
    else k.pad("水槽の温度センサー",[x,82,14],"dip",face(48,4,432,96,14,48,82,432,174));
    mark("ファン",[378,58,-11]);
    if(k.final){
      mark("センサーのソケット",[77,55,-20],"plug");
    }
  });

  solid("equipotential-mapping",(k,[near,far,arrived,straight,a,...trace])=>{
    const {rod,box,mark}=k;
    k.view(-8,52,[234,145,2],449);
    k.baseplate(240,213,454,199);
    const point=(x,y,h)=>[44+.8*x,h,(y-120)*.8];
    box([237,200,0],423,13,193,"dark");
    for(let i=0;i<13;i++)rod(point(i*40,240,192.7),point(i*40,0,192.7),i%2?.7:.95,"slate");
    for(let j=0;j<=6;j++)rod(point(0,j*40,192.7),point(480,j*40,192.7),j%2?.7:.95,"slate");
    rod(point(132,120,192),point(132,120,164),8,"ceramic");
    k.ball(point(132,120,155),14,"red");
    for(const d of [0,1])box(point(132,120,141),d?3:16,2,d?16:3,"chalk");
    for(let i=0;i<=12;i++)box(point(40*i,240,192),i%2?2:3,2,i%2?8:15,"steel");
    for(const v of [60,180])k.hoop(point(212,v,190),7,2,"sun",Y);
    const u=trace.at(-2)??212,v=trace.at(-1)??60,x=point(u,v,90)[0],z=point(u,v,90)[2];
    if(trace.length)k.path(Array.from({length:trace.length/2},(_,i)=>point(trace[i*2],trace[i*2+1],188)),2,arrived&&near>=600/6.6&&far<=600/5.4?"glow":"hot");
    // A nearest-approach marker uses segment projection, so an
    // undersampled straight sweep still shows its true peak voltage.
    let showHigh=near<600/6.6,showLow=far>600/5.4;
    for(let i=2;i<trace.length&&(showHigh||showLow);i+=2){
      const a=trace[i-2],b=trace[i-1],dx=trace[i]-a,dy=trace[i+1]-b;
      const t=clamp(((132-a)*dx+(120-b)*dy)/(dx*dx+dy*dy||1),0,1);
      if(showHigh&&abs(hypot(a+t*dx-132,b+t*dy-120)-near)<.011){
        k.hoop(point(a+t*dx,b+t*dy,186),7,1.8,"laser",Y);showHigh=false;
      }
      if(showLow&&abs(hypot(trace[i]-132,trace[i+1]-120)-far)<1e-5){
        k.hoop(point(trace[i],trace[i+1],186),7,1.8,"ray",Y);showLow=false;
      }
    }
    rod([x,129,z],[x,185,z],2.7,"chrome",1);
    rod([x,87,z],[x,138,z],7,"brass",6);
    for(let j=0;j<3;j++)rod([x,107+j*8,z],[x,111+j*8,z],7.4,"rubber");
    k.hoop([x,188,z],5,1.75,"glow",Y);
    box([380,132,-76],121,117,35,"slate");
    cable(k,[x,87,z],[333,80,-53],"rubber",-29,11);
    if(k.final){
      let mid=212;
      for(let i=2;i<trace.length;i+=2){
        const x=trace[i-2],y=trace[i-1],p=trace[i],q=trace[i+1];
        if((y-120)*(q-120)>0||max(x,p)<176||min(x,p)>256)continue;
        const m=q===y?clamp(x,176,256):x+(p-x)*(120-y)/(q-y);
        if(m>=176&&m<=256){mid=m;break;}
      }
      const shoe=point(mid,120,179);
      rod(point(176,120,186),point(256,120,186),2.4,"chrome");
      for(let i=0;i<9;i++)rod(point(176+i*10,120,191),point(176+i*10,i%2?127:133,191),1,"ceramic");
      rod(point(212,60,190),point(212,180,190),1.1,"violet");
      box(shoe,14,10,15,"brass");
      box([shoe[0],173,shoe[2]],2,1.5,12,"rubber");
      k.slide("円弧定規の中点",shoe,"bow",[176,256].map(x=>[...point(x,120,179),x,120]));
      const tip=s=>point(212+s*20*cos(rad(a)),180+s*20*sin(rad(a)),178);
      rod(tip(1),tip(-1),2.5,"chrome");
      for(const s of [-1,1]){
        const p=tip(s);
        rod(p,[p[0],190,p[2]],3.5,s>0?"red":"blue");
        k.ball(p,4.5,s>0?"red":"blue");
      }
      const volts=s=>600/hypot(80+s*20*cos(rad(a)),60+s*20*sin(rad(a)));
      const d=volts(1)-volts(-1);
      // Extend the local null direction just beyond the two contacts.
      if(abs(d)<=.4)for(const s of [-1,1])for(const r of [26,35,44]){
        rod(tip(s*r/20),tip(s*(r+5)/20),1.65,"glow");
      }
      cap(k,380,126,-50,48,10,"steel");cap(k,380,126,-42,44,6,"dark");
      for(let i=0;i<36;i++)rod(along(380,126,38,rad(i*10),-38),along(380,126,43,rad(i*10),-38),.8,"ceramic");
      const arm=(t,r=37)=>along(380,126,r,rad(t),-29);
      rod(arm(a),arm(a+180),3,"brass");
      for(const s of [1,-1])k.ball(arm(s>0?a:a+180),6,s>0?"red":"blue");
      cap(k,380,126,-30,6,10,abs(d)<=.4?"glow":"hot");
      box([380,180,-55],103,13,7,"dark");
      for(const n of [-1,1])box([380+n*17*.4,180,-50],2,13,1,"chalk");
      box([380+17*d,180,-49],5,10,6,abs(d)<=.4?"glow":"hot");
      k.slide("2 本針の回転盤",arm(a),"angle",steps(36,t=>[...arm(360*t),365+65*cos(tau*t),124+65*sin(tau*t)]));
    }else{
      meter(k,380,117,-53,107,100/max(.01,hypot(u-132,v-120))-1);
      for(const [s,val] of [[-1,near],[1,far]]){
        const a=380+27*s;rod([a-20,169,-57],[a+20,169,-57],2,"rubber");
        box([a-20+40*min(1,50/val),169,-54],5,12,4,s<0?"hot":"blue");
        for(const x of [-2,2])box([a+x,169,-57],1.5,15,1.8,"ceramic");
      }
    }
    k.pad("走査プローブ",point(212,60,190),"sweep",
      [[5,0],[310,0],[310,240],[5,240]].map(([a,b])=>[...point(a,b,190),a,b]));
    mark("点電荷",point(132,120,145));if(!k.final)mark("電位の読み",[380,117,-48]);
  });

  solid("electric-potential",(k,[j,peak,bad,n,...log])=>{
    const {rod,box,mark}=k;
    const linked=log[0]===-1,lag=linked?log[1]:0,route=linked?log.slice(2):log;
    // A topographic model: height represents electric potential. All five
    // stations share the same zero, including the low bypass between B and D.
    k.view(-5,22,[238,133,3],461);k.baseplate(239,220,436,185);
    const station=(x,y)=>[x,y,.58*(y-120)];
    const nodes=[[67,177],[142,103],[240,51],[328,129],[408,177]].map(([x,y])=>station(x,y));
    const joins=[[0,1],[1,2],[2,3],[3,4],[1,3]];
    for(const [a,b] of joins){
      const bypass=a===1&&b===3;
      for(let i=1;i<=(bypass?4:2);i++){
        const t=i/(bypass?5:3),[x,y,z]=blend(nodes[a],nodes[b],t);
        box([x,y+3,z+(bypass?19*sin(t*PI):0)],7,5,29,"dark");
      }
      for(const d of [-1,1]){
        const wire=t=>{
          const p=blend(nodes[a],nodes[b],t);
          return [p[0],p[1],p[2]+d*9+(bypass?19*sin(t*PI):0)];
        };
        k.path(steps(24,wire),2.7,bypass?"brass":"steel");
        if(route.some((v,i)=>i&&(v===a&&route[i-1]===b||v===b&&route[i-1]===a)))k.path(steps(24,t=>{
          const [x,y,z]=wire(t);return [x,y-3,z];
        }),1.6,bad?"laser":"glow");
      }
    }
    for(const [i,[x,y,z]] of nodes.entries()){
      rod([x,220,z],[x,211,z],17,"dark",10);
      rod([x,211,z],[x,y,z],5,"chrome");
      // Both endpoint stations are at 2 V. Stack one ceramic collar per
      // extra volt above their common height. D is lower than B.
      const rise=[0,3,5,2,0][i];
      for(let t=0;t<rise;t++){
        const h=177-(177-y)*(t+.5)/rise;
        rod([x,h+4,z],[x,h-4,z],9,"ceramic");
      }
      rod([x,y+5,z],[x,y-3,z],17,"brass");
      if(j===i){
        // A travelling positive test charge on the potential map.
        // The highest station is not a source charge.
        box([x,y-9,z],35,6,23,"slate");
        for(const d of [-1,1]){
          cap(k,x+11*d,y-6,z+11,5.1,6,"rubber");
          cap(k,x+11*d,y-6,z+15,2.4,2,"chrome");
        }
        k.ball([x,y-24,z],13,"red");
        box([x,y-24,z+13],16,3,1,"chalk");box([x,y-24,z+13],3,16,1,"chalk");
        if(i)k.hoop([x,y-24,z],16,1.7,"sun");
      }
    }
    if(!k.final)for(let n=0;n<5;n++)box([182+29*n,218,72],23,3,12,peak>2*n?"hot":"slate");
    else{
      // Ten equal parcels. The brass divider assigns a parcel to a trip.
      box([240,201,79],246,32,29,"dark");
      rod([130,203,95],[350,203,95],2,"steel");
      for(let i=0;i<10;i++){
        const x=141+i*22;
        cap(k,x,201,94,8,6,i<n?"hot":"ray");
        box([x,201,99],9,2,2,"chalk");box([x,201,99],2,9,2,"chalk");
      }
      const x=130+n*22;
      box([x,202,102],5,39,5,"brass");
      k.ball([x,182,102],7,"ceramic");
      k.slide("電荷の分配器",[x,182,102],"divide",[[130,182,102,126,213],[350,182,102,356,213]]);
      const capWork=k.prior[0][1];
      if(linked){
        const height=t=>[0,3,5,2,0][route[clamp(t,0,route.length-1)]??0];
        let peak=0,beat=0;
        for(let t=0;t<route.length+lag;t++){
          const sum=(n*height(t)+(10-n)*height(t-lag))/5;
          if(sum>peak){peak=sum;beat=t;}
        }
        if(route.length)for(const [t,r,c]of [[beat,22,"sun"],[beat-lag,28,"ray"]]){
          const [x,y,z]=nodes[route[clamp(t,0,route.length-1)]];
          k.hoop([x,y,z],r,1.9,c,Y);
        }
        box([240,157,65],187,28,20,"dark");
        rod([158,149,76],[322,149,76],2.2,"chrome");
        for(let j=0;j<=4;j++)cap(k,158+j*41,149,76,4,3,"ceramic");
        const x=158+41*lag;
        box([x,149,82],17,15,9,"blue");
        k.slide("Δt = "+lag,[x,149,87],"release",[[158,149,87,158,152],[322,149,87,322,152]]);
        if(peak)box([158+8.2*peak,164,77],16.4*peak,5,3,peak>capWork?"laser":"glow");
        box([158+16.4*capWork,164,80],2,11,2,"chalk");
      }
      for(const [a,v,c] of [[73,peak*n/10,"hot"],[431,peak*(10-n)/10,"ray"]]){
        box([a,118,-59],37,98,22,"dark");
        box([a,118,-47],25,90,2,"slate");
        if(v)box([a,163-4.5*v,-44],19,9*v,3,v>capWork?"laser":c);
        box([a,163-9*capWork,-41],32,3,2,"chalk");rod([a,167,-59],[a,220,-59],5,"steel");
      }
    }
    k.pad("試験電荷",nodes[0],k.final?"move":"pilot",
      [[42,26],[435,26],[435,203],[42,203]].map(([x,y])=>[...station(x,y),x,y]));
    mark("電位の高い地点",nodes[2]);
    if(!k.final)mark("迂回路",[235,116,17]);
  });

  solid("parallel-plate-capacitor",(k,[d,m,q,w,h,cut,r,mass,bands=8])=>{
    const {box,rod,mark}=k,x=116+d*20,Q=m?16/d:q;
    if(r&&!k.final&&!k.atlas){
      // The step of the bronze scale is one strip. Slide the carriage
      // horizontally to change spacing and vertically to uncover strips.
      const a=69+34*d,b=42+8*bands,F=4*bands/d**2;
      k.view(9,18,[250,118,9],460);
      k.baseplate(246,221,457,167);
      for(const z of [-26,25])rod([83,201,z],[253,201,z],5,"chrome");
      for(let j=0;j<=6;j++)box([137+j*17,203,38],2,7,3,"ceramic");
      box([a,201,0],28,18,64,"slate");
      rod([a,22,-41],[a,195,-41],5,"chrome");
      for(const [p,y,s,c] of [[87,138,"red","copper"],[a,b,"blue","steel"]]){
        box([p,y,0],6,96,79,c);
        box([p,y,41],7,96,3,s);
        for(let j=0;j<=12;j++)box([p,y-48+8*j,43],9,1.2,2,"chalk");
        box([p,y-9,46],17,16,4,s);
        box([p,y-9,49],12,2,2,"chalk");
        if(p===87)box([p,y-9,49],2,12,2,"chalk");
      }
      for(let i=0;i<bands;i++){
        const y=94+8*i;
        box([91,y,1],2,7,75,"brass");
        box([a-4,y,1],2,7,75,"brass");
        if(i%2===1){
          k.arrow([98,y,28],[a-10,y,28],2.4,"dark");
          k.arrow([98,y,32],[a-10,y,32],1.55,"sun");
        }
      }
      box([87,194,0],24,17,69,"slate");
      box([44,137,-23],38,117,41,"slate");
      const lever=blade(k,[42,93,0],[42,134,0],1);
      cap(k,42,178,0,5,10,"rubber");
      cable(k,[42,134,2],[82,132,0],"red",-25);
      cable(k,[42,178,0],[a,b,-43],"rubber",-36,-70);
      box([367,122,-20],169,178,53,"dark");
      box([367,116,8],155,129,6,"ceramic");
      const pos=(d,f,z=14)=>[303+42*(d-2),169-9*f,z];
      for(let n=2;n<=5;n++)rod(pos(n,0),pos(n,12),.65,"steel");
      for(let n=0;n<=12;n+=2)rod(pos(2,n),pos(5,n),n===2?1.2:.7,n===2?"sun":n?"steel":"dark");
      k.path(steps(48,t=>pos(2+3*t,16/(2+3*t)**2,16)),1.1,"slate");
      k.path(steps(48,t=>pos(2+3*t,4*bands/(2+3*t)**2,18)),1.7,"blue");
      const dot=pos(d,F,20);
      cap(k,...dot,4,6,"red");
      const grip=[a,b,57];
      cap(k,...grip,7,10,"brass");
      k.pad("可動極板",grip,"charge",face(137,58,239,138,57,130,61,220,131));
      mark("電池スイッチ",lever);mark("力と極板間隔のグラフ",dot);
      return;
    }
    const gear=r&&(k.final||k.atlas),shift=gear?56:0;
    if(gear)k.view(14,24,[266,134,4],504);else k.view(9,20,[237,130,1],447);
    k.baseplate(239+shift/2,217,421+shift,gear?209:153);
    for(const z of [-18,18])rod([72,185,z],[246,185,z],4,"steel");
    for(const [a,c] of [[116,"copper"],[x,"steel"]]){
      box([a,186,0],25,19,64,"slate");
      box([a,115,0],6,121,102,c);
      for(let i=0;i<round(Q);i++)k.ball([a+(a===116?4:-4),65+i*13,39],2.8,a===116?"laser":"ray");
      box([a,205,0],33,17,68,"dark");
    }
    for(let t=0;t<3;t++){
      const y=85+t*27;
      k.arrow([125,y,-2],[x-9,y,-2],2.4,"dark");
      k.arrow([125,y,2],[x-9,y,2],1.55,"sun");
    }
    box([66,111,-41],43,167,46,"slate");
    const lever=blade(k,[65,66,-18],[65,111,-18],m);
    cap(k,65,172,-15,6.7,9,"rubber");
    for(const [a,y,z,c]of [[116,72,-31,"red"],[x,89,-39,"rubber"]]){
      rod([a,y,z],[a-10,y,z],6,c);
      box([a,78,53],17,16,4,a===116?"red":"blue");
      box([a,78,56],12,2.6,2,"chalk");
      if(a===116)box([a,78,56],2.6,12,2,"chalk");
    }
    cable(k,[65,111,-6],[106,72,-31],"red",-25);
    cable(k,[65,172,-11],[x-8,89,-40],"rubber",-32,-44);
    if(!r||!k.final&&!k.atlas){rod([x,115,-11],[248,115,-11],5,"chrome");k.ball([248,115,-11],12,"brass");}
    box([353+shift,131,-23],171,168,53,"dark");
    box([353+shift,122,6],155,126,6,"ceramic");
    const pos=(u,v,z=11)=>[285+shift+43*u,170-v*8,z];
    for(let n=0;n<=3;n++)rod(pos(n,0),pos(n,12),.7,"steel");
    for(let n=0;n<=12;n+=2)rod(pos(0,n),pos(3,n),.7,n?"steel":"dark");
    for(let i=0;i<=6;i++)box([156+10*i,190,32],1.85,i%2?5:10,2,"ceramic");
    if(r&&(k.final||k.atlas)){
      const axle=251,Y=96,slot=R=>-51+14*(R-6),radius=R=>1.25*R;
      const z=slot(r),t=radius(r),down=w*r/10,PY=152+42*down;
      // The moving plate and the weight unwind on opposite sides of
      // one shared axle. The input drum has a fixed 10 mm radius.
      rod([axle,Y,-77],[axle,Y,99],4,"chrome");
      for(const z0 of [-76,99]){
        box([axle,157,z0],7,120,6,"slate");
        cap(k,axle,Y,z0,7,8,"steel");
      }
      cap(k,axle,Y,-68,12.5,9,"copper");
      rod([x,Y-12.5,-39],[x,Y-12.5,-68],2.6,"steel");
      rod([x,Y-12.5,-68],[axle,Y-12.5,-68],1.6,"brass");
      for(let j=6;j<=16;j++){
        const a=slot(j),b=radius(j);
        cap(k,axle,Y,a,b,11,"steel");
        cap(k,axle,Y,a,b+.45,4,j===r?"sun":"slate");
      }
      const stopPoint=R=>[axle,Y-radius(R)-4,slot(R)];
      k.ball(stopPoint(r),4.4,"hot");
      k.hoop([axle,Y,z],t+1,1.6,"sun");
      rod([axle+t,Y,z],[axle+t,PY,z],1.7,"brass");
      const tray=at=>[axle+t,at,z];
      box(tray(PY),26,4,22,"steel");
      // The frame follows the selected groove. The pan's bottom
      // reaches the top face of the stop at exactly 1 mm of travel.
      box(tray(198),29,4,24,cut&&d<4-1e-9?"red":"slate");
      box(tray(208),14,16,12,"dark");
      let lift=PY-2;
      const alloy=v=>v===1?"copper":v===2?"steel":"brass";
      for(const v of [4,2,1])if(mass&v){
        box(tray(lift-2.2*v),20,4.4*v-.4,17,alloy(v));
        lift-=4.4*v;
      }
      if(k.final){
        k.slide("糸を掛け替える",stopPoint(r),"hoist",steps(10,(t,i)=>[...stopPoint(i+6),254+19*i,153]));
        const clip=cut?112+55*(cut-2):77;
        rod([77,202,63],[201,202,63],3.4,"chrome");
        for(let j=0;j<=3;j++)box([112+j*27.5,203,66],2.6,14,4,"chalk");
        box([clip,201,69],14,17,9,"hot");
        k.slide("切断時の極板間隔",[clip,201,72],"disconnect",[[77,201,72,33,211],[112,201,72,76,211],[194.5,201,72,202,211]]);
        mark("電池スイッチ",lever);
        k.path(steps(46,t=>pos(2*t,32/(2+2*t)**2,15)),1.6,"violet");
        k.hoop(pos(2,2,17),5,1.4,"violet");
        if(cut){
          if(h)box([285+shift+43*(cut-2+w/2),170-4*h,13],43*w,8*h,3,"water");
          rod(pos(cut-2,Q*Q/8,16),pos(d-2,Q*Q/8,16),1.7,"mint");
        }
        for(const [i,v] of [1,2,4].entries()){
          const a=312+shift+i*57;
          box([a,207,56],46,17,38,"slate");
          box([a,197,56],31,3,26,"rubber");
          if(!(mass&v))box([a,195-2.2*v,56],20,4.4*v-.4,17,alloy(v));
          cap(k,a,206,76,5,5,mass&v?"glow":"rubber");
          mark(v+" mN",[a,mass&v?195:195-4.4*v,56],"load"+v);
        }
        return;
      }
    }
    if(k.final){
      const stop=cut??(m?0:16/Q),prev=k.prior[0]?.[0]??4,from=stop||2;
      const right=cut==null&&!m?2+w:d,span=max(0,right-from);
      const clip=stop?120+36*(stop-2):97;
      rod([97,201,43],[228,201,43],3,"chrome");
      for(let j=0;j<=6;j++)box([120+18*j,195,43],2,10,3,"ceramic");
      box([clip,201,47],10,17,14,"brass");
      if(stop)rod([clip,195,43],[clip,177,43],2.5,"hot");
      k.slide("電源遮断ストッパー",[clip,201,54],"cutClip",[[97,201,54,33,211],[120,201,54,64,211],[228,201,54,208,211]]);
      mark("電池スイッチ",lever);
      if(span&&h)box([285+43*(from-2+span/2),170-4*h,13],43*span,8*h,3,"water");
      const grip=pos(right-2,h,20);
      cap(k,...grip,6,10,"hot");
      k.pad("クランプの終点とおもりの張力",grip,"balance",face(285,74,414,170,20,256,36,436,180));
      k.path(steps(48,t=>pos((prev-2)*t,32/(2+(prev-2)*t)**2,15)),1.3,"violet");
      k.hoop(pos(prev-2,32/prev**2,17),5,1.4,"violet");
      if(stop)cap(k,...pos(stop-2,32/stop**2,17),4,5,"sun");
      if(!m&&k.won)rod(pos(from-2,Q*Q/8,16),pos(d-2,Q*Q/8,16),1.9,"mint");
      // A weight tray hangs from the opposing end of the pull cord.
      k.hoop([251,115,0],11,2,"steel");
      k.path([[x,104,0],...steps(10,t=>along(251,115,11,(t-1)*PI/2,0)),[262,175,0]],1.5,"brass");
      box([262,177,0],29,4,28,"steel");
      if(h)rod([262,175,0],[262,175-3*h,0],10,"brass");
      for(let i=2;i<h;i+=2)rod([262,175-3*i,0],[262,174-3*i,0],10.6,"slate");
      return;
    }
    k.path(steps(48,t=>pos(3*t,m?32/(2+3*t)**2:Q*Q/8,15)),1.7,"blue");
    cap(k,...pos(d-2,Q*Q/8,17),4,6,"red");
    k.slide("可動極板",[x,182,28],r?"charge":"gap",[[156,182,28,148,170],[216,182,28,208,170]]);
    if(!k.final){
      mark("電池スイッチ",lever);
      mark("力と極板間隔のグラフ",pos(d-2,Q*Q/8,17));
      if(r)k.atlas?.(0,1,2,["同軸の溝",[251,79,12]],["行程制限付きの皿",[263.5,152,5]]);
    }
  });

  solid("triboelectric",(k,[a,b,m,d,l,nx,ny,err,clip=0])=>{
    const {box,ball,rod,mark}=k;
    k.view(12,13,[238,125,4],461);k.baseplate(235,221,448,139);
    for(const [x,n] of [[251,a],[405,b]]){
      rod([x,219,0],[x,208,0],26,"rubber",20);rod([x,208,0],[x,118,0],8,"glass");
      rod([x,163,0],[x,156,0],11,"brass");
      ball([x,112,0],43,"chrome");
      const count=min(12,Math.ceil(abs(n)));
      for(let j=0;j<count;j++){
        const p=along(x,112,34,tau*j/count,27);
        const r=abs(n)-j<1?3.4:5;
        ball(p,r,n>0?"laser":"ray");box([p[0],p[1],27+r],r*1.3,1.6,1,"chalk");
        if(n>0)box([p[0],p[1],27+r],1.6,r*1.3,1,"chalk");
      }
    }
    // A single conductive runner rides the fabric in either direction;
    // the two uncoated cross rails let it switch specimens at the ends.
    box([95,130,-17],158,181,24,"wood");
    for(const [j,x] of [54,136].entries()){
      box([x,116,1],61,131,12,j?"blue":"ceramic");
      for(let i=0;i<10;i++)rod([x-27,57+i*13,8],[x+27,61+i*13,8],2.1,j?"ray":"brass");
      for(let i=0;i<7;i++)rod([x-24+8*i,53,8],[x-24+8*i,180,8],1.2,j?"slate":"copper");
      for(let i=0;i<min(12,j?3*ny:2*nx);i++){
        const p=[x-17+34*(i%2),81+14*Math.floor(i/2),13];
        box(p,10,3,2,j?"chalk":"laser");if(!j)box(p,3,10,2,"laser");
      }
      for(const s of [-1,1])rod([x+s*31,65,13],[x+s*31,167,13],2.4,"chrome");
      box([x,216,-9],54,10,56,"dark");
      mark(j?"Y":"X",[x,49,9]);
    }
    for(const y of [66,166]){
      rod([21,y,16],[169,y,16],3.1,"chrome");
      for(const x of [54,136])k.hoop([x,y,18],11,2,"brass");
    }
    const x=54+82*l,y=66+100*d;
    box([x,y,21],42,21,15,"copper");
    rod([x,y,28],[x,y,44],8,"rubber");
    // The conductive carriage can cross to the next cloth only on the
    // bare end bars. Its arrow changes with the completed stroke.
    k.arrow([x+15,y+(d?-13:13),30],[x+15,y+(d?-35:35),30],1.8,"glow");
    for(const u of [-1,1])cap(k,x+15*u,y,30,4,5,"brass");
    if(k.final){
      const grip=251+154*clip;
      for(const z of [251,405]){
        rod([z,139,18],[z,175,40],2.2,"copper");
        cap(k,z,175,40,10,11,"brass");
      }
      rod([251,175,37],[405,175,37],2.5,"rubber");
      cable(k,[x+18,y,25],[grip,175,49],"copper",20,25,2.4);
      cap(k,grip,175,52,8,13,"hot");
      k.slide("スライダーを A か B につなぐ",[grip,175,60],"clip",[[251,175,60,251,175],[405,175,60,405,175]]);
    }else cable(k,[x+18,y,25],[214,112,16],"copper",16,27);
    k.pad("摩擦用のスライダー",[x,y,45],"rub",face(54,66,136,166,45));
    if(k.final){
      const end=[m?363:349,m?112:72,0];
      rod([293,112,0],end,4,"brass");ball([293,112,0],6,"brass");
      ball([363,112,0],6,"brass");
      rod(end,[end[0],end[1],19],6,"red");
      mark("金属球をつなぐ・離す",end,"link");
    }else mark("A",[251,112,44]);
  });

  function currentBridge(k,[d,s,a,b,r,side]){
    const {box,rod,arrow}=k,left=70,right=left+18*r,mid=(left+right)/2;
    const j=round(3*d),x=left+6*j,other=3*r-j,i=side?3:6,h=9-i;
    const B1=60*i/j,B2=-60*h/other,B=60*(i*other-h*j)/(j*other);
    const socketX=side?right:left;
    k.view(-11,13,[236,129,0],467);
    k.baseplate(238,219,441,143);
    // The calibration supply is routed behind the observation plane.
    // Both wires come out of that plane, regardless of which one is
    // connected to the removable lead. The dots are on the near ends.
    for(const [t,current,color] of [[left,i,"ray"],[right,h,"sun"]]){
      box([t,133,-48],21,164,19,"ceramic");
      box([t,208,-48],31,15,29,"slate");
      box([t,57,-8],28,29,56,"slate");
      lug(k,t,57,20,color);
      cap(k,t,120,-32,15,14,"rubber");
      rod([t,120,-30],[t,120,43],6,"copper");
      cap(k,t,120,42,12,5,"dark");
      field(k,t,120,45,1,8);
      arrow([t,99,-26],[t,99,29],1.9,color);
      for(const radius of current===6?[26,35]:[26]){
        const arc=angle=>along(t,120,radius,-angle,-10);
        k.hoop([t,120,-10],radius,1.35,color);
        for(const angle of [.8,3.95])arrow(arc(angle-.29),arc(angle+.29),1.55,color);
      }
    }
    rod([left,57,-17],[right,57,-17],4,"steel");
    box([mid,57,-2],45,30,32,"dark");
    for(const dir of [0,1])box([mid,57,15],dir?3:14,dir?14:3,2,"hot");
    cable(k,[mid+(side?16:-16),57,14],[socketX,57,40],"red",-14,9,3);
    cap(k,socketX,57,39,10,13,"red");
    cap(k,socketX,57,46,6,2,"hot");
    // Separate rails let the wire slide while the sensor stays put.
    for(const z of [-48,19]){
      rod([left,207,z],[412,207,z],3.5,"chrome");
      for(const t of [left,412])rod([t,217,z],[t,207,z],6,"dark");
    }
    box([right,202,-11],20,13,76,"slate");
    box([right,184,32],23,27,20,"brass");
    box([right,184,43],3,21,2,"chalk");
    rod([right,133,28],[right,184,28],3,"brass");
    cap(k,right,130,28,6,6,"rubber");
    box([241,168,7],352,15,13,"dark");
    for(const t of [70,412])rod([t,165,7],[t,216,7],4,"slate");
    rule(k,[left,174,14],57,6,3,12);
    rod([x,166,20],[x,120,20],2,"chrome");
    box([x,161,20],16,11,11,"blue");
    k.prism([[x-6,166],[x+6,166],[x,174]],26,2,"chalk");
    cap(k,x,120,21,10,14,"blue");
    cap(k,x,120,29,6,2,"ceramic");
    for(const [t,color]of [[a,"#79CAFF"],[b,"#C1A1FF"]]){
      if(!t)continue;
      const q=left+6*t;
      box([q,184,18],3,26,6,color);
      if(t===a)cap(k,q,194,18,7,9,color);
      else box([q,194,18],13,13,9,color);
    }
    // Project the same signed fields and scale as the flat instrument.
    const gain=35/max(B1,-B2);
    for(const [dx,v,c]of [[-12,B1,"ray"],[12,B2,"sun"],[0,B,"chalk"]]){
      if(!v)continue;
      const y=120-(dx?0:9*Math.sign(v));
      arrow([x+dx,y,33],[x+dx,y-gain*v,33],dx?1.75:2.4,c);
    }
    for(const [t,sign]of [[left-42,-1],[right+42,1]]){
      for(const dx of [-5,5])arrow([t+dx,120+10*sign,5],[t+dx,120-10*sign,5],1.55,dx<0?"ray":"sun");
    }
    k.mark(i+" A",[left,120,45]);
    k.slide("L "+r+" cm · "+h+" A",[right,184,43],"spacing",[[214,184,43,214,184],[412,184,43,412,184]]);
    k.pad("3 A プラグ",[socketX,57,47],"feed",face(left-24,30,right+24,92,47));
    k.slide(+B.toFixed(2)+" μT",[x,120,30],"scan",[[left+36,120,30,left+36,120],[right-36,120,30,right-36,120]]);
  }

  solid("current-field",(k,state)=>{
    const [d,s,p,n,span=0,side]=state;
    if(k.final&&side!=null)return currentBridge(k,state);
    const {box,rod,mark}=k,moving=k.final&&!!span,pitch=moving?16:25,r=moving?span:12;
    const x=90+d*pitch,right=90+r*pitch,B=60/d-120*s/(r-d);
    k.view(-21,19,[238,134,0],462);k.baseplate(238,218,434,172);
    // Both copper wires run through the observation plane. Circulation is
    // oriented with respect to the viewer, including the reversed wire.
    for(const [a,i] of [[90,1],[right,s]]){
      for(const z of [-58,58]){
        box([a,174,z],18,85,21,"ceramic");
        cap(k,a,120,z,17,13,"slate");
      }
      rod([a,120,-81],[a,120,81],a===90?6:9,"copper");
      // A longitudinal arrow through the wire is hidden in copper.
      // Repeat its direction at the near end as a dot or cross.
      cap(k,a,120,82,12.5,5,"rubber");
      field(k,a,120,86,i,8);
      k.arrow([a,98,-46*i],[a,98,54*i],2,"sun");
      for(const r of [40,65]){
        const arc=t=>along(a,120,r,-i*t*tau,-14);
        // Viewed at the marked end, an outward current gives a CCW field.
        k.hoop([a,120,-14],r,1.85,"#2186DF");
        for(const t of [.19,.66])k.arrow(arc(t-.035),arc(t+.035),2.35,"#2186DF");
      }
    }
    rod([117,175,7],[moving?394:364,175,7],4,"steel");
    box([240,188,6],282,14,8,"dark");
    if(moving)rule(k,[138,193,11],16,16,3,11);
    else rule(k,[115,193,11],10,25,2,11,"ceramic",false,1);
    for(const a of [117,364])rod([a,217,7],[a,175,7],5,"slate");
    box([x,175,7],16,16,22,"brass");
    k.prism([[x-6,181],[x+6,181],[x,190]],15,3,"hot");
    rod([x,170,7],[x,120,7],2,"chrome");
    cap(k,x,120,12,14,13,"dark");
    if(abs(B)>.001)k.arrow([x,120,22],[x,120-Math.sign(B)*min(55,13+2*abs(B)),22],2.3,"glow");
    for(const [offset,v,c]of [[-14,60/d,"ray"],[14,-120*s/(r-d),"sun"]])
      k.arrow([x+offset,120,19],[x+offset,120-Math.sign(v)*min(55,3*abs(v)),19],1.5,c);
    for(const [value,c] of [[p,"glow"],[n,"sun"]])if(value)box([90+pitch*value,174,22],7,12,6,c);
    const fork=moving?432:407;
    box([fork,177,31],38,79,32,"slate");
    for(const d of [-1,1])lug(k,fork,177-23*d,47,d>0?"red":"blue");
    rod([fork,177-23*s,59],[fork,177-23*s,78],7,"brass");
    cable(k,[fork,177-23*s,78],[right,120,76],"red",15,7);
    k.slide("磁場のプローブ",[x,120,23],"probe",moving?[[138,120,23,138,120],[186,120,23,186,120]]:[[115,120,23,115,120],[365,120,23,365,120]]);
    k.slide("右の電流を反転",[fork,177-23*s,78],k.tools.has("plug")?"plug":"fork",
      [[fork,154,78,445,154],[fork,200,78,445,212]]);
    if(moving){
      for(const z of [-58,58])rod([218,206,z],[394,206,z],3,"chrome");
      box([right,175,67],21,24,18,"blue");
      box([right,175,77],2,20,1,"chalk");
      k.slide("右の導線の台",[right,175,77],"wire",[[218,175,77,218,170],[394,175,77,394,170]]);
    }else if(k.atlas||k.tools.has("keep"))mark("磁場の印",[x,175,20],"keep");
  });

  solid("lorentz",(k,[s,b,a,shot,angle,aim])=>{
    const {box,rod,mark}=k,sign=(k.final?-1:1)*s,r=315/(b||1);
    k.view(17,12,[232,126,8],451);k.baseplate(235,226,427,115);
    box([202,119,-27],196,213,29,"slate");
    box([202,119,-9],187,207,6,"rubber");
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)field(k,126+i*44,31+j*43,-5,b?s:0);
    // The bevels meet the exact aperture at x = 102. The return wall
    // and field end at the same x as the sampled trajectory.
    box([287,118.5,-5],7,211,9,"steel");
    for(const y of [12,225])box([195,y,-5],182,4,10,"steel");
    for(const x of [110,294])box([x,120,-32],10,213,21,s>0?"red":"blue");
    for(const [y,h] of [[25,23],[118,88],[211,22]])box([92,y,1],7,h,26,"chrome");
    for(const y of [55,181])for(const d of [-1,1]){
      for(const z of [-9,9])rod([90,y+19*d,z],[102,y+7*d,z],2,"chrome");
      rod([102,y+7*d,-9],[102,y+7*d,9],1.3,"chrome");
    }
    const tilt=angle??(k.final&&!shot?30:0),theta=rad(tilt),dy=2*sign*r*cos(theta);
    const muzzle=(d,ang=theta)=>along(102,55,-d,ang,10);
    if(k.final){
      rod([31,55,-18],[103,55,-18],5,"steel");
      k.path(steps(32,t=>muzzle(54,rad(t*80-40))),2.2,"steel");
      for(let n=-4;n<=4;n++){
        const a=rad(n*10);rod(muzzle(54,a),muzzle(n?60:65,a),1.15,"ceramic");
      }
      rod(muzzle(54),muzzle(14),9,"dark",4);
      k.ball(muzzle(54),9,"blue");
      k.slide("入射銃を回転",muzzle(54),"gun",steps(32,t=>{
        const p=muzzle(54,rad(t*80-40));return [...p,p[0],p[1]];
      }));
    }else rod([32,55,0],[91,55,0],14,"dark",4);
    rod([35,221,0],[35,65,0],4,"steel");
    if(!k.final)cap(k,45,52,19,9,15,"red");
    if(!k.final)rod([37,181,0],[94,181,0],16,"steel",6);
    else{
      const rec=aim??-26,phi=rad(rec),cup=(d,ang=phi)=>along(100,181,-d,-ang,2);
      k.path(steps(24,t=>along(100,181,-63,rad(50-100*t),2)),4,"slate");
      rod(cup(63),cup(44),6,"dark",3);
      k.ball(cup(63),7.5,"uv");
      k.slide("検出器を回転",cup(63),"catch",steps(32,t=>{
        const ang=rad(t*80-40),p=cup(63,ang),q=along(102,181,-54,-ang,0);
        return [...p,q[0],q[1]];
      }));
    }
    rod([37,223,0],[37,193,0],6,"slate");
    k.arrow(k.final?muzzle(37):[57,55,0],[102,55,0],1.75,"sun");
    if(shot){
      const pts=steps(160,t=>{
        if(!b)return along(102,55,400*t,theta,0);
        const w=theta+(sign*PI-2*theta)*t;
        return [102+sign*r*(sin(w)-sin(theta)),55+sign*r*(cos(theta)-cos(w)),0];
      });
      const wall=pts.findIndex(([x,y])=>x>283||y<13||y>224),p=wall<0?pts:pts.slice(0,wall);
      const pass=wall<0&&abs(dy-126)<7;
      if(k.final&&angle!=null&&b&&sign>0&&wall<0){
        // The visible chord is shorter than a diameter for an oblique
        // launch. Keep the actual center outside the frame if it lies there.
        const cx=102-r*sin(theta),cy=55+dy/2,px=cx+r;
        rod([102,55,0],[102,55+dy,0],1.5,"blue");
        if(cx>=102){
          if(cx>102){rod([102,cy,0],[cx,cy,0],.9,"ceramic");rod([cx,cy,0],[102,55,0],1.2,"chalk");}
          rod([cx,cy,0],[px,cy,0],1.2,"chalk");
          k.ball([cx,cy,0],2.8,"chalk");
        }else rod([102,cy,0],[px,cy,0],.9,"ceramic");
      }
      k.path(p,2,"sun");k.ball(p.at(-1),5,pass?"glow":"laser");
      if(k.final&&pass)k.arrow([100,55+dy,2],[100-58*cos(theta),55+dy+58*sin(theta),2],1.9,"mint");
    }
    const wide=k.final?145:105;
    box([377,142,-19],wide,159,69,"dark");
    for(const d of [-1,1])box([377+d*(wide/2-16),223.3,-16.5],18,4.6,55,"rubber");
    if(k.final){
      for(let j=0;j<=15;j++)box([98,55+10*j,16],j%5?6:11,1.5,2,"slate");
      const previous=55+630/(k.prior[0]?.[1]??7);
      for(let j=0;j<5;j++)box([108+12*j,previous,10],7,2,2,"violet");
      const x=319+9*b,y=s>0?91:144;
      // Badges repeat the magnet's own notation. A dot faces the student,
      // a cross points away, and an empty ring means there is no field.
      const badge=(u,v,z,r,out,c,disc="rubber")=>{
        cap(k,u,v,z,r,4,disc);k.hoop([u,v,z+1.6],r,.13*r,"steel");
        if(!c)return;
        if(out)cap(k,u,v,z+2.6,.38*r,1.8,c);
        else for(const d of [-1,1])k.beam([u-r/2,v-d*r/2,z+2.6],[u+r/2,v+d*r/2,z+2.6],.3*r,1.8,c);
      };
      for(const u of [307.2,446.8])box([u,117,20],4.4,106,10,"steel");
      for(const row of [91,144]){
        const live=b>0&&row===y,v=row-16.2;
        // One module per field sense: a porcelain socket bar above an
        // inlaid strength wedge. The lit part ends at the tap in use.
        box([377,row-.5,18.5],134,51,7,"slate");box([377,row,22],130,13,5,"ceramic");
        // Give the wedge a raised face. On a low tap the first lit
        // interval stays in front of the plug shoulder in an oblique view.
        const scale=row+17;
        k.prism([[313,scale-3],[441,scale-8],[441,scale+8],[313,scale+3]],26,8.4,"rubber");
        if(live)k.prism([[319,scale-1.5],[x,scale-1.5-.4*b],[x,scale+1.5+.4*b],[319,scale+1.5]],30.5,1.6,"sun");
        for(let j=0;j<14;j++){
          const u=319+9*j;
          cap(k,u,row,25,4.2,5,row===91?"red":"blue");cap(k,u,row,27.3,2,1.6,"rubber");
          box([u,scale,31.2],j%5?1.7:2.8,3+j*.8,2.4,live&&j<b?"dark":"ceramic");
        }
        // A bracket ties the whole row to its badge. The badge in use is
        // inverted, so the active field sense does not rely on hue.
        k.path([[314.5,row-8,22.6],[314.5,v,22.6],[423,v,22.6]],1.1,live?"sun":"steel");
        badge(432,v,23,8,row===91,live?"rubber":"ceramic",live?"sun":"rubber");
      }
      badge(364,199,17,14,s>0,b>0&&"sun");
      // The plug seats on its socket: turned shoulder, grip and ferrule.
      cap(k,x,y,35,7,15,"brass");
      cap(k,x,y,30,8.4,3.4,"chrome");cap(k,x,y,36.8,7.7,4.6,"rubber");
      k.hoop([x,y,42.4],4.2,1.1,"steel");
      cap(k,321,197,18,7.2,7,"rubber");cap(k,321,197,22.5,4.8,5,"brass");
      // A captive lead follows the left guide and pays out above the
      // selected socket bank. It clears the polarity lamp and trigger
      // even with the panel seen from the other side of the bench.
      const lead=[[321,197,24],[321,197,29],[317,197,31],[311,194,30],[307,187,29],
        [307,y-3,29],[310,y-8.5,29]];
      if(b)lead.push([x-13,y-8.5,29]);
      lead.push([x-7,y-8.5,33],[x-4,y-9,42],[x-2,y-7,48],[x,y-3,50],[x,y,49],[x,y,43]);
      k.path(lead,2.1,s>0?"red":"blue");
      k.pad("コイルのプラグ · 向き／強さ",[x,y,43],"coil",face(319,91,436,144,43,323,94,453,149));
      cap(k,414,196,19,17,8,"steel");cap(k,414,196,25,12,9,"hot");
      mark("逆符号のイオンを発射",[414,196,30],"launch");
    }else{
      const tip=along(102,55,39,a*PI/4,24);
      k.hoop([102,55,22],39,1.2,"steel");
      for(let n=0;n<8;n++){
        const a=n*PI/4;
        rod(along(102,55,35,a,22),along(102,55,43,a,22),1.25,"chalk");
      }
      k.arrow([102,55,24],tip,2.7,"uv");
      cap(k,102,55,24,5,6,"brass");
      meter(k,377,124,20,85,.4,"red",10);
      // Do not reveal the direction until the ion has been launched.
      box([377,183,16],64,45,4,"rubber");
      if(shot)k.arrow([377,166,21],[377,200,21],2.8,"glow");
      else box([377,183,19],18,3,2,"slate");
      k.pad("磁気力の予想",tip,"force",face(63,16,141,94,24));
    }
    if(!k.final)mark("イオンの入口",[46,54,24],"fire");
    mark("戻り側のスリット",[98,181,2]);
  });

  solid("induction",(k,[bad,N,...samples])=>{
    const {rod,box,mark}=k,flux=[0,...samples],last=flux.at(-1);
    k.view(18,18,[237,126,4],450);k.baseplate(236,219,429,142);
    // A programmable field surrounds the pickup winding. Each small meter
    // latches the signed average EMF over a different one-second interval.
    for(const x of [73,242]){
      box([x,136,-12],27,151,54,"slate");
      // In the first run the field can be switched off. In the second
      // run the pickup rotates and the field stays fixed even at zero flux.
      const on=k.final||last!==0,north=(k.final||last>0)===(x===73);
      const colour=!on?"steel":north?"red":"blue";
      cap(k,x,77,18,14,16,"chrome");
      rod([x,78,-12],[x+(x===73?23:-23),78,-12],38,colour);
      cap(k,x,77,27,15,5,colour);
      if(on)poleLetter(k,x,77,31,north);
    }
    if(k.final){
      const t=Math.asin(last/4),normal=(r,q=t,z=-12)=>[158+r*sin(q),78-r*cos(q),z];
      rod(normal(-11),normal(11),31,"glass");
      k.coil(normal(-13),normal(13),34,12,1.7,"copper");
      cap(k,158,78,14,6,52,"chrome");
      for(const y of [53,79,105])k.arrow([100,y,-51],[216,y,-51],1.4,"ray");
      // Even at zero flux the field is present. What changes is the
      // projection of the area normal onto the field direction.
      const end=q=>[158+68*sin(q),108-68*cos(q),42];
      k.path(steps(40,t=>end(PI*(t-.5))),1.6,"steel");
      for(let i=-4;i<=4;i++)k.ball(end(Math.asin(i/4)),2.5,"ceramic");
      const handle=end(t);
      rod([158,78,39],[158,108,42],3,"slate");
      k.arrow([158,108,42],[...handle],2,"glow");
      k.ball(handle,7,"brass");
      k.slide("コイルの法線",handle,"rotate",steps(32,u=>{
        const q=PI*(u-.5);
        return [...end(q),228+78*sin(q),150-78*cos(q)];
      }));
    }else{
      rod([120,78,-12],[196,78,-12],25,"glass");
      k.coil([118,78,-12],[198,78,-12],34,20,2.1,"copper");
    }
    if(!k.final)for(let j=0;j<abs(last)*2;j++){
      const y=44+70*(j+.5)/(abs(last)*2);
      k.arrow([last>0?101:214,y,31],[last>0?214:101,y,31],1.3,"ray");
    }
    box([365,122,-11],146,177,73,"dark");
    box([365,119,27],133,129,5,"rubber");
    const py=q=>k.final?107-14*q:163-44*q;
    for(let j=0;j<4;j++)rod([310+j*36,49,31],[310+j*36,171,31],.8,"slate");
    if(!k.final)for(let n=0;n<=2;n++)rod([310,py(n),31],[418,py(n),31],.95,n?"slate":"ceramic");
    for(let i=1;i<=(k.final?3:2);i++)for(let v=k.final?-4:0;v<=(k.final?4:2);v++){
      if(k.final&&v%2)continue;
      box([310+36*i,py(v),32],4,4,1.5,"steel");
    }
    if(k.final){
      for(let j=-4;j<=4;j++)rod([310,py(j),31],[418,py(j),31],.6,j?"slate":"ceramic");
      // A four-position terminal strip reverses the sense of the pickup
      // as well as selecting either the full coil or its centre tap.
      box([43,104,12],39,164,24,"dark");
      const taps=[50,100,-100,-50,0],ys=[34,82,130,178,224],tab=taps.indexOf(N);
      const socket=i=>[43,45+34*i,33];
      for(let i=0;i<4;i++){
        lug(k,43,45+34*i,20,taps[i]>0?"brass":"blue");
        for(let j=0;j<abs(taps[i])/50;j++)cap(k,29,40+34*i+j*9,25,2.5,3,"ceramic");
      }
      rod([62,29,32],[62,183,32],1.9,"chrome");
      const [x,y,z]=socket(tab);
      cap(k,43,181,26,6.5,7,"rubber");
      cap(k,x,y,z+6,8,12,"red");cable(k,[x,y,z+12],[79,198,39],"red",6,31);
      k.slide("巻き線のタップ",[x,y,z+12],"terminal",ys.map((q,i)=>[43,45+34*i,45,48,q]));
    }
    const pts=flux.map((q,i)=>[310+36*i,py(q),34]);
    k.path(pts,2.3,bad?"laser":"sun");
    for(const p of pts)k.ball(p,4,bad?"laser":"hot");
    k.hoop(pts[0],8,2.1,"brass");
    const count=k.final?3:2;
    box([170,188,30],228,59,54,"slate");
    if(!k.final){
      // Two lamps index the stored one-second readings independently.
      box([247,186,58],52,42,5,"dark");
      for(let i=0;i<2;i++)box([234+26*i,186,62],15,18,4,samples.length>i?"glow":"slate");
    }
    for(let j=0;j<count;j++){
      const v=j<samples.length&&N?N*(flux[j]-flux[j+1])/200:null;
      meter(k,94+j*75,184,59,66,v,"red",4);
    }
    for(const [x,t] of [[83,118],[226,199]]){
      const terminal=[x,160,30];
      rod([x,164,30],[x,153,30],6,"brass");
      const lead=k.final?[158+(t<150?-8:8),78,25]:[t,110,-6];
      cable(k,terminal,lead,"rubber",12,16);
      if(!k.final)rod([t,110,-6],[t,103,-1],4,"copper");
    }
    mark("検出コイル",[159,78,22]);
    if(!k.final)k.pad("磁束の入力",pts[0],"write",face(310,75,418,163,34,49,39,430,145));
    mark("区間ごとの電圧",[168,184,61]);
  });

  solid("lenz",(k,[closed,near,force,history,first,s,d])=>{
    const gate=k.final&&d!=null;
    const {box,rod,mark}=k,x=101+96*near;
    k.view(-24,16,[234,132,6],453);k.baseplate(237,218,424,150);
    for(const z of [-19,19]){
      rod([43,170,z],[254,170,z],5,"steel");
      for(const u of [52,244])rod([u,216,z],[u,170,z],7,"slate");
    }
    box([x,162,0],86,17,54,"slate");rod([x,154,0],[x,122,0],10,"rubber");
    for(const d of [-1,1])box([x+26*d,105,0],52,41,41,(d>0)!==!!s?"red":"blue");
    cap(k,x,107,25,11,10,"ceramic");
    for(const d of [-1,1]){
      const n=(d>0)!==!!s,u=x+29*d;
      // Engraved N and S survive projection in greyscale.
      const glyph=n?[[-7,10],[-7,-10],[7,10],[7,-10]]:[[7,-10],[-5,-10],[-7,-8],[-7,-3],[-5,-1],[5,1],[7,3],[7,8],[5,10],[-7,10]];
      k.path(glyph.map(([dx,dy])=>[u+dx,105+dy,23.1]),2.15,"chalk");
    }
    for(const p of [101,197])box([p,172,27],4,14,6,"brass");
    if(force)k.arrow([x,64,0],[x+55*force,64,0],3,"sun");
    for(const x of [284,405]){
      k.stand(x,105,0,217);
      k.hoop([x,105,0],56,5,"slate",X);
    }
    rod([288,105,0],[402,105,0],47,"glass");
    k.coil([289,105,0],[400,105,0],53,13,3.2,"copper");
    if(force){
      const north=(force<0)!==!!s;
      k.hoop([284,105,0],46,3,north?"laser":"ray",X);
      k.arrow([346,105,0],[346+(north?-53:53),105,0],2.4,"glow");
    }
    box([344,197,41],139,35,50,"dark");
    const lever=gate?[344+48*d,204,77]:blade(k,[308,194,64],[377,194,64],!!closed);
    if(gate){
      for(const s of [-1,1]){
        const x=344+48*s;
        k.prism([[x-s*9,179],[x-s*9,195],[x+s*7,187]],68,3,"brass");
        box([x+s*7,187,68],2.8,20,5,"brass");
      }
      rod([296,204,67],[392,204,67],3,"chrome");
      box(lever,24,13,19,near?"steel":"hot");
      box([344+48*d,204,87],4,10,2,"chalk");
    }
    cable(k,[289,158,0],[308,194,66],"red",2);
    cable(k,[400,158,0],[377,194,66],"rubber",2);
    const seen=[first===2?null:first,near||first===2?null:history&2?1:0];
    box([143,200,55],196,41,23,"dark");
    seen.forEach((v,j)=>k.ball([74+31*j,202,69],5,v==null?"slate":v?"hot":"glow"));
    const epsilon=first===2?null:(near?-1:1)*(s?-1:1);
    meter(k,149,201,72,57,epsilon,"hot",4);
    meter(k,208,201,72,57,epsilon==null?null:(near?first:history&2)?epsilon:0,"blue",4);
    mark("移動中の誘導起電力",[149,201,74]);
    mark("移動中の誘導電流",[208,201,74]);
    k.slide("磁石の移動台",[x,155,24],k.phase===1?"stroke":"magnet",[[101,155,24,101,108],[197,155,24,197,108]]);
    mark("磁石の向きを反転",[x,106,32],"flip");
    if(gate)k.slide("ダイオードの向き",lever,"oneWay",[-1,0,1].map(i=>[344+48*i,204,77,348+70*i,220]));
    else mark("コイルのスイッチ",lever,"key");
    mark("コイルの近い側",[284,94,46]);
    k.atlas?.(2,3,4,5,0,1);
  });

  solid("ac-generator",(k,[d,v,b,gate])=>{
    const {box,rod,mark}=k,t=-rad(d);
    k.view(24,14,[235,125,0],449);k.baseplate(236,221,428,162);
    for(const [x,col] of [[53,"red"],[292,"blue"]]){
      box([x,160,-12],32,119,92,"slate");
      box([x,114,-3],36,103,110,col);
      poleLetter(k,x,114,54,x===53,1.2);
    }
    box([172,188,-67],45,64,29,"dark");box([172,145,-67],18,72,24,"steel");
    rod([172,114,-77],[172,114,80],6,"chrome");
    // A rectangular loop rotates about the axle, between two opposing poles.
    const point=(s,z,r=67)=>along(172,114,r*s,t+PI/2,z);
    for(const u of [-1,1])rod([172,114,0],point(u,0),3,"ceramic");
    for(const r of [59,64,69])k.path([point(1,-46,r),point(1,46,r),point(-1,46,r),point(-1,-46,r),point(1,-46,r)],2,"copper");
    const tip=along(172,114,58,t,53);
    k.arrow([172,114,53],tip,3.3,"glow");
    k.hoop([172,114,59],86,2,"steel");
    // Twenty-four encoder detents. The field is horizontal. The angle
    // is swept counter-clockwise from the positive x direction.
    for(let i=0;i<24;i++){
      const a=-i*PI/12;
      rod(along(172,114,i%6?80:76,a,59),along(172,114,87,a,59),i%6?1.15:1.7,i%6?"ceramic":"brass");
    }
    for(const y of [76,152])k.arrow([74,y,-31],[270,y,-31],1.3,"ray");
    const sample=k.final&&(gate||!d&&v<0&&b<0);
    if(sample){
      const a=gate?v:k.prior[0][1],end=gate?b:0,angle=(end-a+360)%360;
      const latch=(d,r,z=77)=>along(172,114,r,-rad(d),z);
      for(const [q,r,c,key] of [[a,94,"brass","begin"],[end,48,"blue","end"]]){
        k.hoop([172,114,76],r,2,"slate");
        const p=latch(q,r,81);
        rod(p,latch(q,72,76),3,c);cap(k,...p,9,9,c);
        const size=key==="begin"?96:48;
        k.pad(key==="begin"?"外周 · 測定開始":"内周 · 測定終了",p,key,
          face(172-r,114-r,172+r,114+r,81,120-size,120-size,120+size,120+size));
      }
      k.hoop([172,114,76],72,2,"steel");
      if(angle){
        k.path(steps(80,t=>latch(a+angle*t,72)),3,"sun");
        const mid=a+angle/2;
        k.arrow(latch(mid-5,72,81),latch(mid+5,72,81),2.1,"dark");
      }
    }else for(const [u,c,z] of [[v,"laser",60],[b,"ray",71]])if(u>=0){
      const p=along(172,114,86,-rad(u),z);
      if(z===71&&v===b)k.hoop(p,10,2.8,c);
      else{k.ball(p,7,c);cap(k,p[0],p[1],56,4,9,"dark");}
    }
    box([377,135,-9],99,163,81,"dark");
    const start=gate?v:k.prior[0]?.[1]??0,end=gate?b:0;
    const arc=rad((end-start+360)%360),delta=cos(rad(start))-cos(rad(end));
    for(const [y,u,c,key] of [[91,sample?(arc?delta/arc:null):sin(-t),"red","volts"],[170,sample?delta/2:cos(t),"blue","mag"]]){
      meter(k,377,y,34,92,u,c);
      if(sample){
        const target=key==="volts"?.82:.75,angle=.94*target;
        box([377+43*sin(angle),y+18-43*cos(angle),37],3,9,1.5,"brass",angle);
      }
      const z=key==="volts"?57:70;
      cap(k,172,114,z,13,8,"brass");
      k.path([[172,126,z],[205,182,z+7],[297,188,z+12],[320,y+16,51],[332,y,23]],2,c);
      if(sample)mark(key==="volts"?"平均誘導起電力":"磁束の減少量",[377,y,36]);
      else mark(key==="volts"?"誘導電圧":"コイルを貫く磁束",[377,y,36],key);
    }
    if(!sample)k.pad("面積ベクトル",tip,"rotor",face(114,56,230,172,53,40,40,200,200));
  });

  solid("transformer",(k,[a,b,h,common])=>{
    const {rod,box,mark}=k;
    k.view(-21,16,[235,132,3],447);k.baseplate(236,219,425,157);
    // Both windings surround the same laminated core. Draw turns in a
    // common scale (one visible loop represents fifteen turns).
    for(const x of [85,202]){
      box([x,129,0],31,167,33,"slate");
      for(const y of [64,187])box([x,y,0],64,5,60,"ceramic");
      k.coil([x,71,0],[x,181,0],30,x===85?16:8,x===85?2.6:3.5,x===85?"copper":"blue");
    }
    for(const y of [48,201])for(let j=0;j<4;j++)box([144,y,12*j-18],173,30,10,"steel");
    for(const x of [73,213])for(const y of [49,202])cap(k,x,y,27,5,7,"brass");
    box([300,128,-11],98,177,27,"dark");
    const y=n=>181-13.75*n;
    const shared=k.final&&(common!=null||a===8&&b===2),c=shared?common??4:0;
    for(let j=0;j<=8;j++){
      rod([228,y(j),0],[330,y(j),9],1.55,"brass");
      box([260,y(j),5],j%4?6:13,j%4?1.9:3.1,2,"ceramic");
      for(const x of shared?[278,301,325]:[278,325]){
        cap(k,x,y(j),7,5,8,"steel");
        if((x===325&&b!==j)||(x===301&&c!==j))cap(k,x,y(j),12,2.5,2,"rubber");
      }
    }
    for(const [x,n,u,c,key] of [[278,a,60,"red","outA"],[325,b,175,"blue","outB"]]){
      cap(k,x,y(n),20,7,23,c);
      // Route red above the tap strip and blue beneath it, leaving the
      // two conductors visible even when both clips use the same turn.
      const y0=x===278?53:201;
      k.path([[x,y(n),31],[x+9,y(n),40],[x+14,y(n)+Math.sign(y0-y(n))*7,41],
        [x+14,y0,42],[361,y0,42],[381,u,38],[385,u,25]],2.55,c);
      const name=key==="outA"?"A":"B",u2=key==="outA"?(shared?297:316):(shared?421:410);
      k.slide(name,[x,y(n),31],shared?"lamp"+name:key,[[x,y(0),31,u2,187],[x,y(8),31,u2,shared?43:35]]);
    }
    if(k.final&&!shared){
      const mid=(a+b)/2;
      for(const [x,n] of [[278,a],[325,b]])rod([x,y(n),28],[355,y(n),33],1.5,"violet");
      rod([355,y(a),33],[355,y(b),33],2.5,"violet");
      cap(k,355,y(mid),36,8,12,"brass");
      if(abs(a-b)<8)k.slide("2 つのタップを連動",[355,y(mid),42],"tie",[[355,181,42,457,187],[355,71,42,457,35]]);
    }
    box([398,133,-4],73,167,61,"slate");
    lamp(k,398,68,25,19,(a-c)**2/4);lamp(k,398,177,25,19,(b-c)**2/4);
    // Relative tap voltages on a common eight-division scale. The meter
    // stays across A and B when the common return moves.
    for(const [y,n,col]of [[93,a,"laser"],[150,b,"ray"]]){
      box([399,y,28],62,6,2,"rubber");
      if(n!==c)box([371+3.5*abs(n-c),y,30],7*abs(n-c),4,2,col);
    }
    meter(k,398,123,28,67,(shared||h)?abs(a-b)/4-1:null,"red",4);
    mark("タップ間の電圧計",[398,123,34],shared?undefined:"checkAB");
    mark("一次巻線",[86,118,30]);
    if(shared){
      cap(k,301,y(c),24,7,30,"ceramic");
      const junction=[338,145,45];
      cable(k,[301,y(c),39],junction,"ceramic",12,27);k.ball(junction,5,"ceramic");
      rod(junction,[338,79,45],2.4,"ceramic");
      for(const h of [68,177])cable(k,[338,h===68?79:145,45],[386,h+13,39],"ceramic",h===68?0:7,2);
      k.slide("共通の戻り線 C",[301,y(c),39],"return",[[301,181,39,359,187],[301,71,39,359,43]]);
    }
  });

  solid("mass-spec",(k,[edge,w,e,left,scale=0,ref=scale?edge+14:0])=>{
    const {rod,box,mark}=k,a=e*10;
    k.view(-10,9,[237,120,4],468);k.baseplate(236,224,446,142);
    box([234,109,-31],427,208,32,"slate");
    box([234,109,-14],418,200,5,"rubber");
    if(!k.final){
      // A crossed-field selector feeds a separate magnetic sector. The
      // fields have opposite signs here: the sector bends positive ions down.
      for(const s of [-1,1]){
        box([143,73+s*40,0],188,9,26,s<0?"red":"blue");
        for(let j=0;j<5;j++){
          const a=[66+j*38,73+s*40,14];
          box(a,9,1.8,1.5,"chalk");if(s<0)box(a,1.8,7,1.5,"chalk");
        }
        box([240,73+s*22,1],11,38,27,"steel");
        rod([143,73+s*40,-5],[143,73+s*52,-14],3,"brass");
      }
      for(const x of [69,110,157,204])field(k,x,73,-6,-1);
      const passed=e===20||e===24;
      for(const x of [302,344,386,423])for(const y of [81,126,169])field(k,x,y,-6,1);
      rod([21,73,1],[47,73,1],11,"chrome",6);
      cap(k,29,73,12,9,4,"dark");
      box([29,73,15],12,2.5,1,"sun");box([29,73,15],2.5,12,1,"sun");
      // The alignment guide stops before the slit. A rejected ion leaves
      // a luminous witness on the first surface, never in the analyser.
      for(let x=49;x<=223;x+=17)rod([x,73,0],[x+8,73,0],1.2,"steel");
      for(const [t,c] of [[20,"glow"],[24,"sun"]]){
        const arc=b=>[46+4.8*(e*b+(t-e)*sin(b)),73+4.8*(e-t)*(1-cos(b)),4];
        let lo=0,hi=3;
        for(let i=0;i<15;i++){
          const m=(lo+hi)/2,[x,y]=arc(m);
          if(x<236&&abs(y-73)<36)lo=m;else hi=m;
        }
        k.path(steps(36,t=>arc(t*lo)),1.55,c);
        if(e===t){
          const r=.26*a;
          rod([236,73,4],[288,73,4],1.4,c);
          k.path(steps(48,s=>[288+r*sin(s*PI),73+r*(1-cos(s*PI)),4]),1.6,c);
          k.ball([288,73+2*r,4],3.4,c);
        }else{
          const [x,y,z]=arc(lo);
          k.ball([x,y,z],3.2,c);
          k.hoop([x,y,16],5.8,1.65,c);
        }
      }
      box([135,173,5],179,77,48,"slate");
      const h=(e-22)*.34;
      for(let i=-6;i<=6;i++)rod(along(92,172,29,.34*i-PI/2,30),along(92,172,34,.34*i-PI/2,30),1.5,"chalk");
      dial(k,92,172,29,23,h);
      knob(k,"速度選別器の電場","field",92,172,46,19,h,-2.04,2.04,[40,149],[268,149]);
      meter(k,173,172,35,77,(e-22)/6,"red",12);
      // The collector light follows the movable ±5 mm cup. The sector is
      // deliberately dark when neither packet passes the velocity selector.
      box([370,33,-4],111,24,14,"slate");
      // Both witness lines and the diameter glyph belong to the live
      // measurement. The analyser's field stays on even for a miss.
      if(passed){
        const center=73+.26*a;
        box([383,center,-2.6],25,.52*a+4,1.2,"rubber");
        box([382,center,-1],43,28,1.8,"slate");
        for(const s of [-1,1]){
          const y=center+s*.26*a;
          for(let x=293;x<369;x+=14)rod([x,y,1],[x+7,y,1],.95,"steel");
          rod([374,y,1],[390,y,1],1.25,"chalk");
          k.arrow([382,center+s*15,1],[382,y,1],1.4,"chalk");
        }
        const glyph=pts=>k.path(pts.map(([x,y])=>[382+1.13*x,center+1.15*y,1.5]),1.55,"chalk");
        glyph([[-14,-5],[-12,-8],[-5,-8],[-3,-6],[-3,-2],[-14,8],[-3,8]]);
        glyph([[3,8],[3,-8],[12,-8],[14,-6],[14,-2],[12,0],[3,0]]);
        glyph([[8,0],[14,8]]);
      }
      for(const [x,on,c] of [[345,passed,"ray"],[395,passed&&abs(edge-a)<=5,"glow"]]){
        cap(k,x,33,4,9,4,"steel");cap(k,x,33,8,6,5,on?c:"rubber");
      }
      k.arrow([358,33,6],[380,33,6],1.6,"chalk");
      const y=mm=>73+.52*mm;
      rod([259,y(175),9],[259,y(285),9],3,"steel");
      for(let i=180;i<=280;i+=10)box([267,y(i),9],i%20?6:11,1,3,"chalk");
      for(const j of [-1,1])box([282,y(edge+5*j),5],18,1.5,24,"brass");
      box([270,y(edge),6],7,11,25,"brass");
      box([260,y(edge),17],14,14,11,"hot");
      k.slide("捕集カップを動かす",[260,y(edge),23],"cup",steps(10,t=>[260,y(180+100*t),23,50+380*t,215]));
      mark("Bₛ 0.10 T",[185,73,10]);
      // Point at the lower field symbol once the ruler is in view. A
      // leader through the glyph obscures its R on a narrow projection.
      mark("Bₐ ≈ 0.207 T",passed?[423,169,1]:[398,126,1]);
      return;
    }
    // Equal speed, charge and field. Entrance offset translates the whole
    // path but never changes the radius. Closed apertures emit no rays.
    const x=q=>47+1.22*q,z=q=>scale?38+6*(q-a+26):38+8.6*(q-a+9);
    for(const u of [135,178,221,264,307])for(const v of [93,137])field(k,u,v,-7,1);
    for(const s of [-1,1])box([47+s*(1.22*w+10),177,0],20,11,33,"steel");
    const spectrum=new Map();
    for(let i=0;i<3;i++)for(let j=-3;j<=3;j++){
      if(!w||2*abs(j)>w)continue;
      const d=(a+i*e/2)*1000/(scale||1000),r=.61*d,q=d+j*2,inside=q>=left&&q<=edge,other=ref&&abs(q-ref)<=4;
      k.path(steps(54,t=>[x(j*2)+r*(1-cos(PI*t)),175-r*sin(PI*t),i*3]),.84,inside?"glow":other?"ray":"ceramic");
      k.ball([x(q),175,10],2.8,inside?"glow":other?"ray":"chalk");
      spectrum.set(q,(spectrum.get(q)||0)+1);
    }
    // The narrow trace at the top is a magnified projection of the same
    // x strip as the two jaw sliders. Coincident impacts add, even when
    // their trajectories would hide one another on the real collector.
    box([214,-6,-13],366,35,17,"slate");
    box([214,-6,-4],358,30,3,"dark");
    box([214,7,-1],357,1.6,1.5,"steel");
    const hits=[];
    for(const [q,n]of [...spectrum].sort(([a],[b])=>a-b)){
      let row=0;
      while(hits[row]>z(q)-6)row++;
      for(let j=0;j<n;j++)hits[row+j]=z(q);
      box([z(q),6-10.4*row-5.2*n,0],4.6,n*10.4,3,q>=left&&q<=edge?"glow":ref&&abs(q-ref)<=4?"ray":"chalk");
    }
    for(const q of [left,edge])box([z(q),-6,-1.6],2.1,26,1.7,"hot");
    box([(z(left)+z(edge))/2,-19,-1.6],z(edge)-z(left),2.1,1.7,"hot");
    for(let j=-3;j<=3;j++)cap(k,416,51+j*9,1,3,5,w&&2*abs(j)<=w?"ray":"slate");
    for(const [q,c] of [[left,"brass"],[edge,"brass"]])box([x(q),180,8],2,13,20,c);
    box([x((left+edge)/2),185,8],1.22*(edge-left),3,20,"brass");
    // The moving iron plate bridges the analyser's two poles. Its right
    // edge is the grip. The separate crossed-field selector stays fixed.
    box([212,207,41],374,40,42,"dark");
    if(scale){
      // Keep the original ²⁰Ne impact visible on both the receiving
      // plate and the enlarged optical image while changing the field.
      box([x(a),180,20],2.1,14,2.4,"violet");
      box([z(a),-6,-1.7],2.1,24,1.5,"violet");
      cap(k,z(a),-19,4,3,3,"violet");
      // A fixed receiving window remains in the previous cup position.
      for(const q of [left,edge])box([z(q),-6,2],2.8,24,3,"brass");
      if(ref){
        // A sliding reference cup follows its handle on the magnified strip.
        // Active widths remain 10 and 8 mm on both scales.
        for(const q of [ref-4,ref+4]){
          box([z(q),-6,2],2.4,24,3,"blue");
          box([x(q),180,8],1.5,13,17,"blue");
        }
        box([x(ref),185,8],1.22*8,3,17,"blue");
        box([z(ref),-18,2],48,3,3,"blue");
        rod([z(edge+5),-18,5],[z(edge+16),-18,5],1.8,"chrome");
        box([z(ref),-18,9],13,9,7,"blue");
        cap(k,z(ref),-18,14,4.2,4,"ray");
        k.slide("比較カップ B",[z(ref),-18,16],"monitor",[edge+5,edge+16].map(q=>[z(q),-18,16,z(q),42]));
        const position=kit.studio.labs.get("mass-spec").shuntPosition;
        const grip=position(scale),tail=grip-168;
        for(const [y,c] of [[194,"red"],[220,"blue"]]){
          box([122,y,67],188,7,10,c);
          box([32,y,67],9,12,10,c);
          box([300,y,65],168,4,6,"rubber");
        }
        rod([42.5,194,67],[42.5,220,67],2.7,"steel");
        k.coil([42.5,199,67],[42.5,215,67],3.9,4,1,"copper");
        k.arrow([32,201,67],[32,213,67],1.45,"glow");
        box([grip-84,207,76],168,29,8,"steel");
        for(const y of [197,217])box([grip-84,y,80.75],166,1.6,1.5,"chrome");
        if(tail<216)box([(tail+216)/2,207,80.4],216-tail,17,.8,"#183658");
        for(let x=60;x<216;x+=24)if(x>tail+4)k.arrow([x,200,81],[x,214,81],1.35,"ray");
        box([grip,207,84],14,32,8,"brass");
        for(const i of [-3,0,3])rod([grip+i,199,88],[grip+i,215,88],1.15,"rubber");
        k.slide("Bₐ / B₀ = "+scale/1000,[grip,207,89],"shunt",steps(40,(_,i)=>{
          const x=position(1000+2*i);
          return [x,207,89,x,166];
        }));
      }else{
        // Earlier single-cup records retain their field scale.
        rod([44,207,65],[380,207,65],2.5,"chrome");
        rule(k,[44,199,65],40,8.4,5,8);
        const cursor=44+4.2*(scale-1000);
        box([cursor,207,69],15,22,13,"brass");box([cursor,207,77],2.2,17,2,"rubber");
        k.slide("Bₐ / B₀ = "+scale/1000,[cursor,207,78],"magnet",[[44,207,78,44,168],[380,207,78,380,168]]);
      }
    }else{
      for(const y of [198,216])rod([38,y,65],[z(a+32),y,65],2.5,"chrome");
      rule(k,[z(a-9),212,65],41,8.6,5,10,"ceramic",false,-9);
      box([(z(edge)+z(left))/2,207,69],z(edge)-z(left),6,2,"water");
      for(const [q,y,b,key,label] of [[left,198,42,"left","捕集カップの左端"],[edge,216,168,"divider","捕集カップの右端"]]){
        const x=z(q);
        box([x,y,70],9,13,12,"brass");cap(k,x,y,78,5,8,"hot");
        k.slide(label,[x,y,82],key,steps(41,(_,i)=>[z(a-9+i),y,82,z(a-9+i),b]));
      }
    }
    box([415,142,1],69,92,28,"slate");
    const h=(w-3.5)*.55;
    dialScale(k,415,141,15,27,-1.925,1.925,7);
    dial(k,415,141,17,23,h);
    knob(k,ref?"±"+w+" mm":"入射スリットの半幅","slit",415,141,34,18,h,-1.925,1.925,[438,112],[438,42]);
    cable(k,[415,187,2],[57,183,4],"rubber",7,9,2);
    mark("入射スリット",[47,177,18]);
  });

  solid("ampere-force",(k,[s,a,b,z,t])=>{
    const {rod,box,mark}=k;
    const loaded=k.final&&t!=null,W0=loaded?160:120,center=loaded?7.5+t/4:10;
    const F=s*10*(b-a),mid=(a+b)/2,Fr=(W0*center-F*mid)/20,Fl=W0-F-Fr;
    // Initial acceleration after release, rescaled for this drawing.
    // For the clamped bare rod keep the familiar reference geometry.
    const gyration=loaded?25+.75*(center-10)**2+.25*(center-t)**2:100/3;
    const acc=q=>W0-F-F*(mid-center)*(q-center)/gyration;
    const scale=Math.min(.2,34/Math.max(1,Math.abs(acc(0)),Math.abs(acc(20))));
    const X=q=>75+16.5*q,Y=q=>117+(z?scale*acc(q):0);
    const x=X,y=Y,L=Fl,R=Fr;
    k.view(-8,10,[240,121,1],451);k.baseplate(240,221,437,139);
    box([240,139,-42],349,143,28,"slate");
    for(let u=0;u<6;u++)for(let j=0;j<3;j++)field(k,108+53*u,93+37*j,-25,-1);
    box([240,181,-24],340,14,4,"ceramic");
    rule(k,[x(0),185,-21],20,16.5,5,10,"dark");
    for(const [t,p] of [[0,L],[20,R]]){
      const X=x(t);
      k.stand(X,43,-38,221);rod([X,43,-38],[X,43,0],5,"chrome");
      box([X,38,0],80,54,36,"slate");meter(k,X,38,21,72,z?null:p/(loaded?210:160));
      const h=z?78:117;
      rod([X,63,0],[X,h-10,0],2,"steel");
      if(!z){
        rod([X,65,0],[X,99,0],5,"slate");
        k.coil([X,65,0],[X,99,0],6,6,1.65,"brass");
      }
      box([X,h-11,0],18,5,26,"steel");
      for(const v of [-1,1])box([X,h,9*v],14,19,6,"brass");
    }
    rod([x(0),y(0),0],[x(20),y(20),0],6.5,"steel");
    rod([x(a),y(a),0],[x(b),y(b),0],7,"copper");
    for(const [t,col,key] of [[a,s>0?"red":"rubber","left"],[b,s>0?"rubber":"red","right"]]){
      const p=[x(t),y(t),0];
      box(p,13,23,22,col);
      cap(k,x(t),y(t),12,4,3,"chrome");
      cap(k,t<10?136:335,194,67,7,6,col);
      cable(k,[x(t),y(t)+10,0],[t<10?136:335,194,69],col,9,26);
      const range=t<10?[0,9]:[11,20];
      k.slide(t<10?"左の接点":"右の接点",p,key,
        range.map(j=>[x(j),y(j),0,x(j),t<10?66:169]));
    }
    k.arrow([x(mid)-18*s,y(mid)-17,6],[x(mid)+18*s,y(mid)-17,6],2,"sun");
    k.arrow([x(mid),y(mid),11],[x(mid),y(mid)-.23*F,11],2.5,"glow");
    if(loaded){
      // A drop hanger keeps the contact accessible at the very same
      // station. The weight acts vertically at x(t), so its arm is unchanged.
      const grip=q=>[x(q),y(q)+36,28];
      for(const d of [-1,1]){
        const px=x(t)+9*d;
        rod([px,y(t),0],[px,y(t)+9,15],1.7,"chrome");
        rod([px,y(t)+9,15],[px,y(t)+32,18],1.7,"chrome");
      }
      box([x(t),y(t)+36,18],24,21,16,"violet");
      for(const d of [-1,1])box([x(t)+7*d,y(t)+36,27],2,17,3,"brass");
      k.slide("棒に沿っておもりを動かす",grip(t),"load",[[...grip(4),x(4),211],[...grip(18),x(18),211]]);
    }
    const depth=loaded?28:12;
    k.arrow([x(center),y(center),depth],[x(center),y(center)+.23*W0,depth],2.5,"laser");
    // Sight the centre of gravity against the thrust centre. These brass
    // and green fiducials separate even if the two forces have equal size.
    if(!z){
      box([x(center),173,-17],4,9,4,"brass");
      box([x(mid),187,-16],3,10,4,"glow");
    }
    box([238,204,40],247,30,47,"dark");
    cap(k,226,202,65,9,6,"steel");
    rod([226,202,65],[226+s*16,202,81],5,"red");
    for(const d of [-1,1])k.arrow([226+d*32,202,65],[226+d*67,202,65],1.9,d===s?"sun":"slate");
    for(const u of [136,335])cap(k,u,194,64,9,2,"brass");
    mark("導線の電流を反転",[226+s*16,202,81],k.final?"polarity":"reverse");
    if(k.final)mark("両端のクランプ",[75,43,20],"free");
  });

  solid("motional-emf",(k,[n,s,v,a,b,newRun])=>{
    const {rod,box,mark}=k,x=n===1?404:154;
    k.view(-18,19,[226,126,0],468);k.baseplate(227,222,455,159);
    box([270,158,-35],265,117,25,"slate");
    for(let j=0;j<5;j++)for(let u=0;u<2;u++)field(k,177+50*j,128+52*u,-19,-1);
    for(const y of [100,207])rod([115,y,0],[423,y,0],4,"chrome");
    for(const a of [115,423]){
      // Each ceramic standoff carries two separate contact seats.
      // The support at the open end must not look like a wire.
      box([a,217,-20],23,9,33,"slate");
      rod([a,219,-20],[a,96,-20],6,"ceramic");
      for(const y of [100,207]){
        rod([a,y,-20],[a,y,-3],7,"ceramic");
        cap(k,a,y,-11,10,3,"ceramic");
        cap(k,a,y,0,6,9,"steel");
      }
    }
    rod([x,89,0],[x,215,0],7,"brass");
    for(const y of [100,207])box([x,y,0],22,13,22,"copper");
    k.arrow([x,151,16],[x+(n===1?-1:1)*v*20,151,16],2.5,"sun");
    // The red lead stays on the same load terminal. In the return
    // configuration the two insulated cables cross at different depths.
    box([65,124,-20],97,185,19,"slate");
    resistor(k,[38,100,0],[38,207,0],0,"ceramic",11);
    const lever=[67+18*s,59,31];
    box([67,59,-2],73,40,19,"dark");
    rod([67,59,6],lever,5,"chrome");k.ball(lever,8,"red");
    for(const d of [-1,1]){
      const l=[38,153.5+53.5*d,0],r=[115,153.5+53.5*d*s,0],c=d<0?"red":"rubber";
      cap(k,l[0],l[1],-3,8,15,c);cap(k,r[0],r[1],0,7,14,c);
      cable(k,l,r,c,3,d<0?23:9,3.1);
    }
    box([269,58,-28],268,64,49,"dark");
    meter(k,184,56,0,83,n?a/.3:null,"red",6);meter(k,281,56,0,83,n===2?b/.3:null,"red",6);
    // Two peak-hold meters retain distinct directions of bar travel.
    // The colour and terminal of each test lead stay fixed on reversal.
    for(const [u,d]of [[184,1],[281,-1]])
      k.arrow([u-17*d,87,4],[u+17*d,87,4],1.25,"sun");
    for(const d of [-1,1]){
      const t=67+21*d;
      for(const h of [-1,1])rod([t-7,59+6*h,8.5],[t+7,59+6*h*d,8.5],1.3,d===s?"sun":"steel");
    }
    dialScale(k,366,53,-2,24,-1.6,1.6,2);
    dial(k,366,53,0,20,(v-2)*1.6);
    k.hoop([n===1?154:404,151,16],15,2.8,"glow");
    if(k.final&&newRun){
      box([260,200,49],215,51,7,"dark");
      for(const [j,i] of [a,b].entries()){
        const x=158+104*j;
        box([x+48,200,54],96,2,2,"steel");
        for(let u=0;u<=6;u++)box([x+16*u,200,55],1.5,6,2,"chalk");
        if(i){
          const width=9.6/abs(i),height=65*i;
          box([x+width/2,200-height/2,57],width,abs(height),3,i>0?"laser":"ray");
        }
      }
    }
    k.slide(n===1?"導体棒を引き戻す":"導体棒を押し出す",[x,151,16],k.final?"traverse":"stroke",[[154,151,16,156,98],[404,151,16,407,98]]);
    knob(k,"移動の速さ","speed",366,53,14,18,(v-2)*1.6,-1.6,1.6,[238,206],[436,206]);
    mark("配線を入れ替え",lever,"swap");
  });

  solid("rail-rods",(k,[d,j,t,mask=0,direct=0])=>{
    const {rod,box,mark}=k,g=[.5,2/3,.75,1,1.25,4/3][j],stop=k.final?t:6;
    const manual=k.final&&t<0;
    const shift=q=>{
      if(!manual)return g*min(q,stop)+max(0,q-stop);
      let sum=0;
      for(let i=0;i<6;i++)sum+=clamp(q-i,0,1)*(mask&(1<<i)?1:g);
      return sum;
    },engaged=manual?direct:k.final&&d>=t;
    const x=114+26*d,y=218+26*shift(d);
    k.view(14,19,[242,126,0],455);k.baseplate(243,218,452,148);
    // The polished rails span both field blocks. In the second trial the
    // double row of crosses marks a stronger field, not a larger loop.
    for(const s of [-1,1]){
      const w=s<0?173:226;
      box([218+s*w/2,119,-26],w-2,128,30,s>0&&k.final?"blue":"slate");
      for(let i=0;i<(s<0?6:8);i++)for(const row of s>0&&k.final?[92,146]:[119])field(k,218+s*(13+26*i),row,-6,-1);
      k.stand(s<0?52:435,53,-26,218);
      rod([42,119+s*50,0],[447,119+s*50,0],4,"chrome");
    }
    for(const [lo,hi,c] of [[x,218,"hot"],[max(x,218),y,"mint"]])if(hi>lo){
      box([(lo+hi)/2,119,-9],hi-lo,99,1,"haze");
      for(const h of [69,169])rod([lo,h,4],[hi,h,4],2.3,c);
    }
    for(let i=0;i<=14;i++)box([62+26*i,58,-9],2,7,2,"ceramic");
    for(let h=77;h<=163;h+=12)box([218,h,-3],2,7,2,"uv");
    for(const [a,c] of [[x,"brass"],[y,"mint"]]){
      rod([a,55,0],[a,182,0],6,c);
      for(const u of [69,169]){
        box([a,u,0],16,15,16,c);
        cap(k,a,u,10,4,4,"steel");
      }
    }
    rod([53,38,-24],[435,38,-24],4,"steel");
    for(const u of [53,435])rod([u,56,-24],[u,38,-24],3.4,"chrome");
    for(const [a,c] of [[x,"brass"],[y,"mint"]])box([a,38,-24],18,15,16,c);
    rod([x,64,0],[x,38,-24],3,"brass");rod([y,64,0],[y,38,-24],3,"mint");
    if(manual){
      for(const h of [97,145]){
        rod([114,h,9],[270,h,9],1.3,h<120?"blue":"brass");
        for(let i=0;i<6;i++)cap(k,127+26*i,h,10,3,4,h<120?"ray":"sun");
      }
      for(let i=0;i<6;i++)box([127+26*i,19,-20],20,9,9,i<d?mask&(1<<i)?"ray":"sun":"slate");
    }else if(k.final){
      // An adjustable trip dog throws the linkage into direct drive.
      for(const u of [107,277])rod([u,38,-24],[u,14,-21],3,"steel");
      rod([107,14,-21],[277,14,-21],3.8,"chrome");
      rule(k,[114,18,-17],12,13,2,10);
      const a=114+26*t;
      box([a,14,-19],14,16,16,"violet");
      rod([a,18,-18],[a+(engaged?16:0),engaged?24:35,-17],3.4,engaged?"glow":"uv");
      cap(k,a,14,-9,5,9,"brass");
      k.slide("等速切替ストッパー",[a,14,-4],"trip",[[127,14,-4,127,64],[270,14,-4,270,64]]);
    }
    // The driving pitch radius is proportional to v₂/v₁. Wheel angles
    // integrate both distances, so shifting never resets their travel.
    const radius=17*(engaged?1:g);
    box([246,197,40],164,39,43,"dark");
    for(const [r,u,c,s] of [[radius,231-radius,"brass",d],[17,249,"steel",-shift(d)]]){
      cap(k,u,194,67,r,11,c);cap(k,u,194,73,min(4,r*.36),5,"dark");
      const N=round(12*r/17);
      for(let n=0;n<N;n++){
        const angle=tau*n/N+26*s/17;
        box(along(u,194,r,angle,67),4,5,8,c,angle);
      }
    }
    dialScale(k,303,197,62,15,-1.63,1.62,5);
    dial(k,303,197,61,13,j*.65-1.63);
    knob(k,"右の棒の初期速度比","gear",303,197,77,12,j*.65-1.63,-1.63,1.62,[60,195],[420,195]);
    if(manual){
      const y=direct?97:145;
      box([x,y,11],17,18,15,"dark");cap(k,x,y,22,8,12,"brass");
      k.pad("2 段切替の取っ手",[x,y,28],"haul",face(114,97,270,145,28));
    }else{
      cap(k,x,126,9,8,13,"brass");
      const end=k.final?270:218;
      k.slide("左の棒を引く",[x,126,16],k.final?"tow":"calibrate",[[114,126,16,114,126],[end,126,16,end,126]]);
    }
    mark(engaged?"等速":"連動する棒",[y,131,0]);
    if(!k.final)mark("伝動歯車",[249,194,75]);
    // Trace of the actual flux excursion. The final point may be back
    // on the zero line while an earlier excursion remains visible.
    const delta=q=>max(0,4-q)+(k.final?2:1)*(shift(q)-max(0,q-4))-4;
    const xs=manual?Array.from({length:d+1},(_,i)=>i):[0,min(stop,d),min(4,d),d].sort((a,b)=>a-b);
    const scale=max(1,Math.ceil(max(...xs.map(q=>abs(delta(q))))));
    const p=q=>[58+16*q,197-13*delta(q)/scale,62];
    box([106,198,34],112,42,49,"dark");
    for(const u of [184,210])box([106,u,59],95,1.4,1,"slate");
    for(let q=0;q<=6;q++)box([58+16*q,197,59],q===4?2.3:1.3,q===4?29:6,1,q===4&&k.final?"violet":"steel");
    rod([58,197,60],[154,197,60],1,"mint");
    k.path(xs.map(p),1.5,"sun");k.ball(p(d),2.6,"hot");
  });

  solid("coil-torque",(k,[a,i,released,bias])=>{
    const dual=k.final&&bias!=null,pre=dual?bias:0;
    const {box,rod,mark}=k;
    k.view(16,27,[235,129,11],422);k.baseplate(236,219,414,134);
    const equilibrium=amps=>{
      let lo=0,hi=90;
      for(let j=0;j<32;j++){
        const t=(lo+hi)/2;
        if(2*amps*cos(rad(t))>.05*(t+pre))lo=t;else hi=t;
      }
      return lo;
    };
    const lo=equilibrium(i);
    const angle=released?lo:a,tip=(t,r,z)=>along(176,130,r,rad(t-90),z);
    for(const [x,col] of [[91,"red"],[257,"blue"]]){
      box([x,155,-7],29,124,61,"slate");box([x,131,-7],38,67,76,col);
      poleLetter(k,x,x===91?131:146,33,x===91,1.18);
    }
    box([175,165,-53],47,111,24,"dark");
    rod([176,130,-54],[176,130,65],5,"chrome");
    for(const r of [48,53,58]){
      const p=(s,z)=>tip(angle+90,s*r,z);
      k.path([p(1,-36),p(-1,-36),p(-1,33),p(1,33),p(1,-36)],2.4,"copper");
    }
    k.path(steps(160,t=>along(176,130,5+15*t,t*4*tau+rad(angle)*(1-t)-rad(pre)*t,44)),1.25,"chrome");
    rod([176,28,-53],[176,109,-53],3.2,"steel");
    rod([176,28,-53],[176,28,56],3.2,"steel");
    k.path(steps(40,t=>tip(t*90,102,56)),4,"steel");
    for(let q=0;q<=90;q+=5)rod(tip(q,93,61),tip(q,104,61),q===60?2.5:1,q===60?"hot":"slate");
    if(released)rod([176,130,59],tip(a,92,59),1.5,"haze");
    k.arrow([176,130,60],tip(angle,95,60),2.25,released?"uv":"glow");
    if(dual){
      k.path(steps(8,u=>tip(40+4*u,101,62)),2.8,"ray");
      if(released)k.arrow([176,130,65],tip(equilibrium(i/2),88,65),1.85,"ray");
      rod([330,204,32],[402,204,32],2.8,"chrome");
      for(let j=0;j<=6;j++)box([330+12*j,197,31],2,6,2,"brass");
      const slider=330+2.4*pre;
      box([slider,204,38],12,15,14,"hot");
      k.slide("ばねの初期ねじり角",[slider,204,46],"preload",[[330,204,46,318,185],[402,204,46,444,185]]);
      const pin=along(176,130,20,-rad(pre),44);
      cap(k,pin[0],pin[1],44,4,9,"brass");
    }
    box([366,146,-5],95,141,65,"slate");
    dialScale(k,366,104,28,25,-1.65,1.65,3);
    dial(k,366,104,27,22,(i-2.5)*1.1);
    // Opposed torque strips share the same 0 … 8 mN·m scale. The two
    // moving tips meet vertically at the equilibrium deflection.
    for(const [y,t,c] of [[138,2*i*cos(rad(angle)),"glow"],[151,.05*(angle+pre),"sun"]]){
      box([366,y,29],76,8,3,"rubber");
      if(t>1e-6)box([330+4.5*t,y,31],9*t,5,2,c);
    }
    if(released)for(const [y,t]of [[138,2*i*cos(rad(a))],[151,.05*(a+pre)]]){
      box([330+9*t,y,34],1.7,9,2,"chalk");
    }
    for(let j=0;j<=8;j++)box([330+9*j,144.5,31],j%2?1.25:1.8,j%2?3:5,1,"ceramic");
    cap(k,366,177,29,18,6,"steel");
    cap(k,366,177,31,14,10,released?"mint":"red");
    cable(k,[324,190,15],[176,130,-34],"rubber",41,-14);
    k.slide("法線を示す針",tip(a,90,60),"turn",
      steps(18,u=>[...tip(90*u,90,60),...along(154,146,105,rad(90*u-90)).slice(0,2)]));
    mark("ねじりばね",[177,112,43]);
    knob(k,"コイルの電流","amps",366,104,43,20,(i-2.5)*1.1,-1.65,1.65,[317,54],[440,54]);mark("解放ボタン",[366,177,35],k.final?"release":"rest");
  });

  // The black common and red signal leads stay on the same two edges
  // during a field reversal. Ceramic rims separate the dark insulation
  // from the benchtop and the voltage sign is moulded into the meter.
  function hallJack(k,x,y,z,d){
    cap(k,x,y,z+1,9,3,"ceramic");
    cap(k,x,y,z+5,6.5,8,d>0?"red":"rubber");
    cap(k,x,y,z+10,3.5,3,"brass");
    return [x,y,z+11];
  }
  function hallComparator(k,s,a,b,mid,half){
    const {box,rod,mark}=k,live=a||b;
    k.view(-8,9,[240,121,11],459);
    box([240,120,-15],456,223,33,"dark");
    box([76,47,4],126,77,6,"slate");
    const throwZ=d=>live?21.5-3.5*s*d:21.5;
    k.beam([43,42,throwZ(1)-6],[109,42,throwZ(-1)-6],13,7,"steel");
    cap(k,76,42,14,7,16,"brass");
    for(const [d,x,v,col]of [[1,43,a,"ray"],[-1,109,b,"violet"]]){
      const h=throwZ(d);
      cap(k,x,42,11,25,10,"rubber");
      cap(k,x,42,h-5,21,11,v?col:"steel");
      cap(k,x,42,h+1,18,2,"dark");
      k.hoop([x,42,h+3],13,1.75,col);
      if(d>0)cap(k,x,42,h+3,5,3,col);
      else for(const r of [-1,1])rod([x-7,42-7*r,h+3],[x+7,42+7*r,h+3],2.4,col);
      box([x,76,9],33,5,4,v?col:"rubber");
      mark(d>0?"⊙ 手前向きで測る":"⊗ 奥向きで測る",[x,42,h+4],d>0?"out":"in");
    }
    box([219,46,5],142,76,8,"rubber");
    cap(k,219,46,10,37,6,live?s>0?"ray":"violet":"steel");
    box([219,46,17],125,46,9,"slate");
    for(const x of [155,283])box([x,46,19],10,50,12,"copper");
    k.arrow([169,46,25],[219,46,25],2.5,"sun");
    field(k,258,46,24,live?s:0,10);
    box([391,46,6],147,79,14,"slate");
    meter(k,408,46,35,109,live?(s>0?a:b)/17:null);
    for(const d of [-1,1]){
      const y=46+23*d;
      const lead=hallJack(k,235,y,18,d),jack=hallJack(k,329,y,13,d);
      cable(k,lead,jack,d>0?"red":"rubber",5*d,9,3.2);
      box([347,y,16],11,2.4,2,"chalk");
      if(d>0)box([347,y,16],2.4,11,2,"chalk");
    }
    mark("ホール電圧計",[439,73,40]);

    // Each division is 1 mV. The sliding carriage and the two telescoping
    // arms keep the tips on that scale even when only one stop is present.
    box([240,159,4],450,138,7,"slate");
    box([240,109,10],439,33,6,"rubber");
    rule(k,[40,121,14],40,10,5,10);
    box([240,110,15],2.8,27,2,"sun");
    for(const d of [-1,1]){
      box([240+d*166,102,15],15,3,2,"chalk");
      if(d>0)box([240+d*166,102,15],3,15,2,"chalk");
    }
    const pos=v=>240+10*v,x=pos(mid),y=121+10*half;
    for(const [v,col]of [[a,"ray"],[b,"violet"]])if(v){
      box([pos(v),111,16],6,30,3,col);
      cap(k,pos(v),121,19,4,3,col);
    }
    box([240,219,10],223,8,4,"rubber");
    box([x,175,14],15,109,5,"steel");
    box([x,175,17],2,109,1,"brass");
    rule(k,[x,131,17],9,10,5,6,"chalk",true,1);
    for(const tip of [mid-half,mid+half]){
      const z=pos(tip),hit=tip===a&&a||tip===b&&b;
      const p=[z,121,23],q=[x,y,23];
      rod(blend(p,q,7/(half*10*Math.SQRT2)),q,2.8,"steel");
      rod(blend(p,q,.45),q,4.1,"brass");
      k.hoop(p,7,2.3,hit?"glow":"sun");
    }
    cap(k,x,y,25,11,10,"dark");
    cap(k,x,y,33,9.3,7,"brass");
    cap(k,x,y,37,6,2,"sun");
    k.pad("コンパスの軸",[x,y,38],"divider",face(140,131,340,221,38));
    k.atlas?.(["磁場の極性",[76,42,22]],2);
  }

  solid("hall-effect",(k,[s,a,b,c,q,top=-c,mid,half])=>{
    if(!k.final&&mid!=null)return hallComparator(k,s,a,b,mid,half);
    const {box,rod,mark}=k;
    k.view(18,15,[228,134,3],444);k.baseplate(235,217,426,171);
    for(const x of [52,255]){
      k.stand(x,119,-37,216);
      box([x,124,-8],19,95,52,"ceramic");
      box([x,119,7],26,73,18,"brass");
    }
    box([151,123,-39],150,145,36,"dark");
    cap(k,151,118,-23,66,14,s>0?"red":"blue");
    for(const y of [64,174])field(k,151,y,-13,s,8);
    box([151,119,6],179,68,11,"slate");
    k.arrow([87,108,14],[205,108,14],2.7,"sun");
    for(const [x,c] of [[52,"red"],[255,"rubber"]])cap(k,x,119,20,6,12,c);
    if(k.final){
      for(let n=-14;n<=14;n+=2)box([152+n*5.5,124,13],n===0?2.4:1.45,n%4?5:8,1.5,n===0?"chalk":"steel");
      cap(k,152+q*5.5,130,16,4.4,7,"brass");
    }
    if(k.final&&q){
      // Show the student's proposed carriers, never the hidden sign beforehand.
      k.arrow([152,130,16],[152+q*5.5,130,16],2,"glow");
      for(let j=0;j<8;j++)for(const d of [-1,1])
        k.ball([79+j*21,119+d*29,13],3.6,s*d*q>0?"laser":"ray");
    }
    box([370,138,-7],117,153,88,"slate");
    meter(k,370,108,38,105,(3+s*8-c)/17);
    for(const d of [-1,1]){
      const col=d>0?"red":"rubber";
      const y=119+37*d;
      if(k.final){
        const x=152+12*(d>0?top+2*c:top),h=119+45*d;
        rod([80,y,7],[224,y,7],2,"slate");
        rule(k,[80,y+3,9],12,12,3,5);
        rod([x,y,6],[x,h,21],4,"brass");
        const plug=hallJack(k,x,h,20,d),jack=hallJack(k,320,121+52*d,37,d);
        cable(k,plug,jack,col,d*18,8,3.1);
        box([337,121+52*d,38],12,2.8,2,"chalk");
        if(d>0)box([337,121+52*d,38],2.8,12,2,"chalk");
        const key=d>0?"lower":"upper",sy=d>0?166:62;
        k.slide(d>0?"下側の赤い接点":"上側の黒い接点",[x,h,31],key,[[80,h,31,62,sy],[224,h,31,242,sy]]);
      }else{
        rod([207,y,5],[227,y,5],4,"copper");
        cable(k,[222,y,6],[315,122+50*d,33],col,d*25,8);
      }
      k.ball([370+d*35,164,38],5,(d>0?a:b)?"glow":"rubber");
    }
    if(!k.final)dial(k,370,183,37,16,0);
    else{
      rod([332,184,40],[408,184,40],2,"rubber");
      rule(k,[334,181,41],24,3,4,6);
      box([370+6*c,184,43],4,11,4,"brass");
    }
    box([80,195,40],73,39,46,"dark");rod([80,193,62],[80+18*s,193,76],5,"red");
    if(k.final){
      const x=80-16*s;
      k.hoop([x,193,65],11,1.7,"chalk");
      if(s>0)cap(k,x,193,65,4.7,3,"ray");
      else for(const d of [-1,1])rod([x-6,193-6*d,65],[x+6,193+6*d,65],2,"violet");
    }
    mark(k.final?s>0?"反転（現在 ⊙）":"反転（現在 ⊗）":"磁場の極性",[80+18*s,193,76],"field");
    mark("ホール電圧計",k.final?[399,133,43]:[370,108,43],k.final?undefined:"sample");
    if(k.final){
      box([178,195,29],116,41,26,"dark");
      for(const [y,v,col]of [[186,3+s*8-c,"ray"],[204,-s*q,"glow"]]){
        rod([129,y,43],[227,y,43],1.4,"slate");
        box([178,y,46],2,9,3,"chalk");
        for(const sign of [-1,1])for(const h of [8,16])
          box([178+sign*h*2.65,y,44],1.4,6,2,"steel");
        if(v)k.arrow([178,y,46],[178+2.65*v,y,46],1.45,col);
      }
      k.slide("担体の速度",[152+q*5.5,130,16],"drift",[[75,130,16,54,110],[229,130,16,250,110]]);
    }
  });

  solid("current-balance",(k,[s,d,i,arm])=>{
    const {rod,box,mark}=k,x=240+10*d,L=arm??10,bx=240-10*L,t=40+12*L*s-10*d;
    k.view(-29,25,[237,129,0],434);
    k.baseplate(238,222,421,158);
    k.prism([[193,216],[240,78],[287,216]],-14,28,"slate");
    cap(k,240,78,0,14,43,"brass");
    box([240,78,13],380,14,14,"chrome");
    rule(k,[60,82,21],36,10,5,11,"dark",false,-18);
    box([x,64,12],19,28,18,"brass");
    cap(k,x,64,23,6,4,"rubber");
    // A hairline on the rider reaches the zero edge of the beam.
    k.prism([[x-5,68],[x+5,68],[x,81]],24,2,"dark");
    box([240,91,15],3,10,8,"chalk");
    if(k.final)box([240+k.prior[0][1]*10,68,19],6,30,5,"ray");
    for(const [y,sign] of [[130,1],[190,s]]){
      rod([bx,y,-69],[bx,y,69],7,"copper");
      for(const z of [-51,51]){
        rod([bx,y,z],[bx,y===130?77:218,z],3,"ceramic");
        cap(k,bx,y,z,10,7,"steel");
      }
      k.arrow([bx-22,y,-57*sign],[bx-22,y,58*sign],2.65,"sun");
      cap(k,bx,y,70,10,3,"dark");
      if(sign>0)k.ball([bx,y,72],3.8,"sun");
      else for(const d of [-1,1])box([bx,y,72.5],3,14,2,"sun",d*PI/4);
    }
    rod([bx,77,-51],[bx,77,51],3,"ceramic");
    // Offset the force vector clear of the nearer suspension cord.
    k.arrow([bx+42,130,11],[bx+42,130+s*34,11],2.65,"glow");
    box([357,160,-17],119,121,79,"slate");
    meter(k,357,144,24,99,t/260);
    if(k.final)dialScale(k,357,198,24,16,-2,2,10);
    dial(k,357,198,24,14,(i-2.5)*.8);
    box([79,200,0],53,37,72,"dark");
    cap(k,79,200,37,7,5,"steel");
    rod([79,200,36],[79+s*14,194,45],4,"red");
    // The two insulating feedthroughs travel with the lower conductor.
    for(const d of [-1,1])cable(k,[79,201,d*33],[bx,190,d*54],d>0?"red":"rubber",16,0,1.9);
    k.slide("移動おもり",[x,62,19],"weight",[[60,62,19,60,61],[420,62,19,420,61]]);mark("トルクの針",[357,144,31]);
    if(k.final){
      const y=s<0?157:205;
      for(const h of [157,205]){
        rod([90,h,76],[215,h,76],2,"chrome");
        for(let j=0;j<6;j++)cap(k,90+25*j,h,79,4,6,h===157?"blue":"red");
      }
      const plug=[bx,y,87];
      rod([bx,190,67],plug,3,"chrome");k.ball(plug,7,"brass");
      k.pad("導線台 · 上は逆向き／下は同じ向き",plug,"carriage",face(90,157,215,205,87,90,151,215,210));
      const pred=k.prior[0][1]+.4*i*(10+s*L);
      box([240+10*clamp(pred,-18,18),88,23],5,10,7,"violet");
      knob(k,"磁力のモーメントの校正尺","caliper",357,198,39,13,(i-2.5)*.8,-2,2,[285,211],[435,211]);
    }
  });

  solid("eddy-current",(k,[n,...settings])=>{
    const {box,rod,mark}=k;
    if(k.final){
      k.view(-8,54,[239,133,3],463);
      k.baseplate(240,190,454,184);
      const pt=(x,y)=>[39+(x-22)*402/435,120,y-115];
      const old=settings.length===3,z=settings.slice(0,3).map(q=>old?q*10:q);
      const x=settings[3]??22+145*n,y=settings[4]??115,px=pt(x,y);
      const gate=j=>95+145*j,depth=q=>60+5.5*q;
      let E=16;
      for(const v of [-55,0,55])rod([32,138,v],[448,138,v],1.3,"chrome");
      for(const x of [40,440]){
        rod([x,141,-62],[x,141,62],3.2,"steel");
        for(const d of [-1,1])rod([x,144,60*d],[x,189,60*d],4,"slate");
      }
      for(let j=0;j<3;j++){
        const X=106+134*j,h=j<n?E*z[j]/40:0;E-=h;
        // The gap stays clear of the aluminium carriage. Increasing
        // overlap along z is encoded by the widening pole faces.
        rod([X,190,-79],[X,80,-79],7,"slate");
        for(const sign of [-1,1]){
          const level=107+sign*37;
          rod([X,level,-80],[X,level,60],4,"steel");
          for(let i=0;i<11;i++){
            const z=-55+i*11;
            const width=7+4.9*i;
            if(sign>0)box([X,level,z],width,11,10,"blue");
            else{
              // Cutaway upper face: the moving sheet remains visible.
              box([X,level,z],width,10,9,"glass");
              for(const d of [-1,1])box([X+d*(width-3)/2,level,z],3.5,11,10,"red");
            }
          }
        }
        // Each window reads heat dissipated at this gate, with 6 J
        // marked on the same 0–8 J scale. It is not a cumulative meter.
        box([X,167,65],65,13,11,"dark");
        box([X+15,167,73],2,13,2,"ceramic");
        if(h>0)box([X-30+30*h/8,167,72],60*h/8,8,4,h>6?"laser":"sun");
        if(j<(settings[5]??1))k.hoop(pt(gate(j),depth(settings[6+j]??20)),8,1.4,"violet",Y);
      }
      k.path([pt(22,115),...z.slice(0,n).map((q,i)=>pt(gate(i),depth(q))),px],2,"glow");
      box(px,34,5,29,"chrome");k.ball([px[0],111,px[2]],8,"brass");
      if(n<3)k.pad("アルミ板を磁場に通す",px,"course",[[22,60],[457,60],[457,170],[22,170]].map(([x,y])=>[...pt(x,y),x,y]));
      box([44,168,71],48,32,27,"dark");cap(k,44,168,88,10,10,"red");
      mark("入口に戻す",[44,168,94],"retryCourse");
      return;
    }
    k.view(-14,17,[239,127,7],474);
    k.baseplate(240,220,450,129);
    let E=16;
    for(const [j,a] of settings.entries()){
      const x=106+134*j,heat=j<n?E*a/4:0;
      E-=heat;
      box([x,127,-44],82,184,25,"slate");
      for(const s of [-1,1]){
        const X=x+34*s;
        rod([X,23,-45],[X,34,-45],4,"chrome");
        rod([X,23,-45],[X,23,5],3.6,"steel");
        rod([X,23,5],[X,41+9*a,5],4,"brass");
        rod([X,201-9*a,5],[X,218,5],4,"brass");
      }
      for(const d of [-1,1]){
        const y=121+(80-9*a)*d;
        box([x,y,-8],84,35,91,"steel");
        box([x,y-d*26,7],62,24,59,a?(d<0?"red":"blue"):"slate");
      }
      for(let q=0;q<2;q++)box([x-16+32*q,41+9*a,40],23,10,4,a>q?"sun":"rubber");
      if(heat){
        k.hoop([x,125,0],23,2.2,heat>6?"laser":"hot",Y);
        box([x-36+4.5*heat,201-9*a,40],min(72,heat*9),7,3,heat>6?"laser":"sun");
      }
      box([x,201-9*a,38],76,11,2,"dark");
      box([x+18,201-9*a,42],2,12,2,"ceramic");
      if(j>=n)k.slide("B"+(j+1)+" · "+a*25+"%",[x,41+9*a,43],"jaw"+j,
        [[x,41,43,95+145*j,36],[x,59,43,95+145*j,80]]);
    }
    for(const z of [-26,26]){
      rod([24,132,z],[456,132,z],3,"chrome");
      for(const x of [30,450])rod([x,132,z],[x,219,z],4,"slate");
    }
    const x=39+134*n;
    box([x,123,3],49,9,64,"steel");
    rod([x,118,3],[x,100,3],5,"rubber");
    k.ball([x,100,3],9,"brass");
    if(E)k.arrow([x,123,40],[x+13*sqrt(E),123,40],2,"glow");
    if(n<3)k.slide("アルミ板の台車",[x,106,19],"roll",[[x,106,19,22+145*n,110],[441,106,19,457,110]]);
    box([62,189,46],43,34,22,"dark");
    cap(k,62,189,61,11,10,"red");
    mark("入口に戻す",[62,189,68],"rewind");
  });

  solid("em-polarization",(k,[a,test,delay])=>{
    const {box,rod,mark}=k,E=k.final?25:0,X=4*cos(rad(a-E)),power=5*X*X;
    k.view(-13,9,[237,121,1],451);
    k.baseplate(235,222,431,121);
    const p=(angle,r,z=19)=>[139+r*sin(rad(angle)),113-r*cos(rad(angle)),z];
    // The red arm and its cable determine which end is positive. The
    // protractor is stationary; the field reference turns with the source.
    k.stand(139,112,-22,222);
    cap(k,139,113,-9,14,35,"dark");cap(k,139,113,9,9,13,"brass");
    k.hoop([139,113,3],96,4.5,"slate");
    for(const s of [-1,1]){
      rod([139+57*s,191,3],[139+57*s,220,3],5,"steel");
      box([139+57*s,219,3],30,6,37,"rubber");
      rod(p(a,s*9),p(a,s*84),4.7,"chrome",3.3);
      rod(p(a,s*55),p(a,s*84),4.1,s>0?"red":"blue");
      k.ball(p(a,s*84),6,s>0?"red":"blue");
    }
    for(let d=0;d<=180;d+=5)rod(p(d,96,7),p(d,d%15?92:87,7),d%15?.9:1.4,"ceramic");
    if(k.phase===1)rod(p(k.prior[0][0],-83,12),p(k.prior[0][0],83,12),1.6,"violet");
    cap(k,139,113,20,11,15,"dark");cap(k,139,113,29,6,4,"brass");
    k.arrow(p(E,12,31),p(E,70,31),2,"sun");
    for(const d of [-1,1])rod(p(a,d*46),p(a,d*53),5.6,"brass");
    // The foot of the perpendicular moves to the blue arm on sign
    // reversal. Its sign and size agree with the in-phase instrument.
    const foot=p(a,70*X/4,31),tip=p(E,70,31);
    if(abs(X)<3.99)rod(foot,tip,1.1,"ray");
    k.ball(foot,3.5,"glow");
    // A phase-sensitive centre-zero meter reports the signed projection.
    // The second instrument switches from power to the bridge residual.
    box([350,124,-3],148,195,75,"slate");
    const bridge=k.final&&!test,seen=!bridge,d=delay??25;
    const source=4*cos(rad(k.prior[0]?.[0]??0)),phase=tau*d/100;
    const residual=hypot(source+X*cos(phase),X*sin(phase));
    meter(k,350,72,41,115,X/4,"red");
    meter(k,350,151,41,115,bridge?residual/4-1:2*power/80-1,"mint");
    lug(k,299,204,35);
    cable(k,[139,113,-23],[299,204,50],"rubber",48,2,3);
    if(bridge){
      // A compact XY phase display. With a common time base the pair
      // of waves traces an ellipse. Exact cancellation lies on the
      // descending line with equal horizontal and vertical extent.
      cap(k,254,164,7,30,39,"slate");
      cap(k,254,164,28,27,4,"dark");
      k.hoop([254,164,31],27,2.5,"chrome");
      for(const s of [0,1])box([254,164,31],s?46:1.3,s?1.3:46,1,"steel");
      k.path(steps(56,t=>[254+4.2*source*sin(t*tau),164-4.2*X*sin(t*tau-phase),33]),1.6,"glow");
      rod([254,190,6],[254,220,6],6,"steel");
      const tip=298+(d-25)*1.08;
      box([351,204,39],124,25,10,"dark");
      rod([298,204,47],[406,204,47],2,"steel");
      rule(k,[298,200,45],20,5.4,5,8);
      k.coil([298,204,49],[tip,204,49],3,8,1.3,"copper");
      box([tip,204,54],9,18,14,"brass");
      k.slide("同期遅延線",[tip,204,61],"delay",[[298,204,61,282,204],[406,204,61,442,204]]);
    }else{
      cap(k,397,204,37,11,8,"dark");cap(k,397,204,43,8,6,seen?"glow":"hot");
    }
    k.slide("受信ダイポールの赤い端",p(a,84),k.final?"receive":"dipole",steps(36,u=>{
      const t=u*PI;
      return [...p(u*180,84),132+87*sin(t),120-87*cos(t)];
    }));
    mark("同期検波の出力電圧"+(seen?" "+(X>.005?"+":"")+round(X*100)/100+" V":""),[350,72,45]);
    mark(bridge?"Σ "+round(residual*100)/100+" V":"受信電力"+(seen?" "+round(10*power)/10+" mW":""),[350,151,45]);
    if(k.final)mark("① "+round(source*100)/100+" V",[318,32,39]);
    else mark("基準電場",p(E,43,31));
  });

  solid("antenna-resonance",(k,[a,b,h,pos,mode,last])=>{
    const {box,rod,mark}=k,x=240-6*a,y=240+6*b,feed=240+6*h;
    // Fit both telescoping tips even while a drag freezes the camera.
    k.view(24,15,[248,119,1],493);
    // A rooftop mast carries the two separate sliding arms and a coax feeder.
    k.prism([[62,216],[240,164],[418,216]],0,155,"slate");
    for(const d of [-1,1]){
      k.beam([240,162,0],[240+d*185,216,0],7,162,"wood");
      for(let j=-5;j<=5;j++)rod([240,157,j*14],[240+d*185,211,j*14],3.9,"copper");
    }
    box([240,161,0],102,17,56,"dark");
    // A fixed mast defines x = 0, while the feed shoe slides along
    // its crossbar. The two antenna endpoints do not follow the shoe.
    rod([240,162,0],[240,116,0],7,"steel");
    for(const d of [-1,1])rod([240+d*39,154,0],[240,128,0],2.6,"steel");
    box([240,118,0],93,11,13,"dark");
    rule(k,[204,122,7],12,6,3,9);
    rod([feed,117,0],[feed,78,0],6,"chrome");
    box([feed,117,0],12,14,19,"brass");
    rod([175,183,43],[175,162,43],6,"steel");
    cable(k,[feed,93,9],[175,162,43],"rubber",10,10,3);
    box([feed,88,0],20,24,25,"ceramic");
    for(const [u,d,key] of [[x,-1,"endL"],[y,1,"endR"]]){
      const center=(u+feed)/2;
      rod([feed+6*d,85,0],[u,85,0],3.6,"chrome");
      rod([feed+6*d,85,0],[center,85,0],5,"steel");
      rod([center-3*d,85,0],[center+3*d,85,0],6.2,"brass");
      k.ball([u,85,0],6,"brass");
      k.slide(d<0?"左の素子":"右の素子",[u,85,0],key,
        steps(14,(_,i)=>[240+6*(8+2*i)*d,85,0,240+6*(8+2*i)*d,112]));
    }
    const envelope=(m,c,r,z)=>{
      for(const s of [-1,1])k.path(steps(90,t=>[x+t*(y-x),85+s*55*sin(m*PI*t),z]),r,c);
    };
    if(mode===3)envelope(1,"steel",1,-4);
    envelope(mode,mode===3?"uv":"glow",1.6,10);
    k.ball([(x+y)/2,30,10],5,"sun");
    k.slide("給電点",[feed,89,10],"feed",[[204,89,10,204,182],[276,89,10,276,182]]);
    if(!k.final){
      mark("電流の腹",[(x+y)/2,30,10]);
      return;
    }
    // The split ferrite ring follows the radiator, independently of the
    // telescoping tips. Its meter displays |I(x)| / Imax for the chosen mode.
    const q=240+6*pos,I=abs(sin(mode*PI*(a+pos)/(a+b)));
    k.hoop([q,85,0],18,4,"brass",X);
    rod([q,67,0],[q,50,0],3,"brass");
    box([q,47,0],17,10,23,"brass");
    const sample=t=>(mode===1?1:-1)*sin(mode*PI*(a+t)/(a+b));
    if(last!=null)k.hoop([240+6*last,85-55*sample(last),14],6,1.4,"ceramic");
    for(let i=0;i<mode;i++){
      const sign=mode===1||i===1?1:-1,u=x+(y-x)*(i+.5)/mode,r=min(19,(y-x)/mode*.3);
      k.arrow([u-r*sign,85-34*sign,12],[u+r*sign,85-34*sign,12],1.75,mode===1?"glow":"uv");
    }
    k.ball([q,85-55*sample(pos),15],5,"sun");
    box([129,181,70],104,70,36,"dark");
    meter(k,146,180,91,60,I*2-1);
    cap(k,98,180,93,13,11,"steel");
    cap(k,98,180,101,9,11,mode===3?"uv":"glow");
    cable(k,[q,88,19],[145,147,78],"rubber",26,24,1.6);
    k.slide("電流プローブ",[q,47,12],"probe",steps(16,p=>[x+p*(y-x),47,12,x+p*(y-x),29]));
    mark("周波数切り替え",[98,180,107],"mode");
  });

  solid("compass-field",(k,[a,b,h,cx,cy])=>{
    const {rod,box,mark}=k,plate=k.final&&(cx!=null||a===3&&b===0);
    const xm=cx??3,ym=cy??3,r=hypot(xm,ym),scale=r>=2?848/r**5:0;
    const u=15+(plate?scale*3*xm*ym:-5*a),v=15+(plate?scale*(2*ym*ym-xm*xm):5*b);
    const t=Math.atan2(u,v);
    k.view(16,40,[237,139,0],450);k.baseplate(233,215,425,177);
    const x=153,point=(angle,r,y)=>[x+r*sin(angle),y,-r*cos(angle)];
    rod([x,212,0],[x,132,0],67,"slate");
    rod([x,133,0],[x,126,0],81,"ceramic");k.hoop([x,129,0],82,5,"brass",Y);
    for(let j=0;j<72;j++){
      const a=j*tau/72,r=j%2?73:j%6?69:63;
      const width=j===0?4.6:j%2?1.6:2.4;
      box(point(a,(77+r)/2,124),width,1.75,77-r,j?"slate":"red",0,-a);
    }
    // The north index stays fixed while the compensating bearing moves.
    for(const s of [-1,1])rod([153,124,-59],[153+7*s,124,-46],2.1,"red");
    if(u||v)for(const d of [-1,1])rod([x,117,0],point(t,63*d,117),6,d>0?"red":"blue",0);
    k.ball([x,116,0],5,"brass");
    const pin=point(rad(h),79,119);k.ball(pin,6,"ray");
    // Orthogonal trim windings are insulated from the compass and each other.
    for(const d of [-1,1]){
      k.coil([153+89*d,150,0],[153+105*d,150,0],35,4,2,"copper");
      k.coil([153,150,86*d],[153,150,100*d],35,4,2,"copper");
      box([153+98*d,197,0],22,34,15,"slate");
      box([153,197,84*d],15,34,27,"slate");
    }
    box([356,163,-4],140,103,151,"dark");
    for(let j=-4;j<=4;j++){
      rod([304,110,j*13],[408,110,j*13],j?.7:1.3,j?"slate":"ceramic");
      rod([356+j*13,110,-52],[356+j*13,110,52],j?.7:1.3,j?"slate":"ceramic");
    }
    const tip=plate?[356+13*xm,100,-13*ym]:[356-13*a,87,-13*b];
    if(plate){
      // The dial at left repeats the sensor beneath the right-hand plate.
      rod([356,111,0],[356,107,0],25,"slate");
      k.hoop([356,106,0],25,1.3,"steel",Y);
      if(r>=2){
        const m=hypot(u-15,v-15);
        k.arrow([356,104,0],[356+22*(u-15)/m,104,-22*(v-15)/m],1.6,"mint");
      }
      // Each blue end shows the direction a north-pointing dipole in
      // that grid cell would produce AT THE CENTRE. Opposite cells agree.
      for(const a of [-3,-1,0,1,3])for(const b of [-3,-1,0,1,3]){
        if(abs(a)!==3&&abs(b)!==3)continue;
        const p=3*a*b,q=2*b*b-a*a,k0=5.4/hypot(p,q);
        const at=s=>[356+13*a+s*p*k0,108,-13*b-s*q*k0];
        rod(at(-1),at(1),1.1,"steel");k.ball(at(1),2.2,"ray",1.6);
      }
      // Extend the pole colours beyond the handle by an equal amount.
      for(const s of [-1,1])box([tip[0],99,tip[2]+s*9.5],13,12,19,s<0?"red":"blue");
      box([tip[0],99,tip[2]],14,13,4,"brass");
    }else{
      rod([tip[0],111,tip[2]],tip,3,"chrome");k.ball(tip,8,"blue");
      if(!k.final){
        // The handle moves on a 13-unit grid (5 µT per division).
        const collinear=a===-b,back=collinear&&a>0;
        const field=(x0,z0,x1,z1,d,mat)=>{
          const p=[x0+d,104,z0+d],q=[x1+d,104,z1+d];
          if(d){
            rod([x0,104,z0],p,.65,"steel");
            rod([x1,104,z1],q,.65,"steel");
          }
          k.arrow(p,q,1.45,mat);
        };
        field(317,39,356,0,0,"sun");
        if(a||b)field(356,0,tip[0],tip[2],back?5:0,"ray");
        if(u||v)field(317,39,tip[0],tip[2],collinear?-5:0,"mint");
        k.hoop([317,104,39],u||v?3.5:7,1.2,u||v?"sun":"mint",Y);
      }else{
        if(a&&b){
          const corner=[tip[0],107,0];
          rod([356,107,0],corner,1.3,"sun");
          rod(corner,[tip[0],107,tip[2]],1.3,"sun");
        }
        if(a||b)k.arrow([356,104,0],[tip[0],104,tip[2]],2,"ray");
      }
    }
    meter(k,356,164,74,87,hypot(u,v)/25-1);
    k.pad("方位の印",pin,"bearing",
      [[74,119,-79,60,36],[232,119,-79,226,36],[232,119,79,226,202],[74,119,79,60,202]]);
    const z=tip[1];
    k.pad(k.final?"磁石の位置 · 赤い端は北向き":"補償磁場のレバー",tip,k.final?"trimMagnet":"pad",
      [[304,z,-52,285,45],[408,z,-52,429,45],[408,z,52,429,189],[304,z,52,285,189]]);
    mark("合成磁場の強さ",[356,164,77]);
  });

  solid("electromagnet",(k,[n,core,j,lift,start])=>{
    const {rod,box,mark}=k,B=4*PI*.1*n*j/10*(core?10:1),P=2*n*(j/10)**2;
    const hold=k.final&&start!=null,raised=hold?start>0:lift&&B>=20;
    const y=raised?176:211;
    k.view(-20,16,[236,132,0],412);k.baseplate(230,220,400,148);
    k.stand(59,42,-30,220);
    rod([59,42,-30],[200,42,-30],5,"steel");rod([190,42,-30],[190,42,16],6,"brass");
    rod([174,43,0],[174,154,0],36,"glass");
    for(const u of [46,156])rod([174,u,0],[174,u+6,0],46,"slate");
    // Winding from the bottom upward places both integer-turn tails
    // at +x beside the feedthroughs, rather than inside the opposite wall.
    k.coil([174,154,0],[174,54,0],38,n*5,2.4,"copper");
    const x=core?174:98;
    rod([x,42,-30],[x,42,0],6,"brass");
    rod([x,28,0],[x,170,0],16,"steel");rod([x,23,0],[x,36,0],21,"rubber");
    rod([174,208,0],[174,218,0],39,"dark");
    box([174,y,0],107,12,73,"chrome");
    box([345,144,-9],125,148,96,"slate");
    meter(k,345,113,41,107,hold?B*(raised?2:1)/52.5-1:B/25-1,"red",10);
    // Flux density and coil heating have different dependencies on
    // turns and current. Keep the power strip live even before a trial.
    box([345,154,41],105,10,3,"dark");
    box([295+6.25*P,154,44],12.5*P,6,3,P>2?"laser":"glow");
    box([320,154,47],2,12,2,"ceramic");
    dialScale(k,372,183,40,21,-1.98,1.98,9);
    dial(k,372,183,43,19,(j-5.5)*.44);
    cap(k,307,184,42,10,11,lift?raised?"glow":"laser":"rubber");
    if(hold&&raised){
      const a=(start-5.5)*.44;
      cap(k,372+25*sin(a),183-25*cos(a),48,3.4,8,"uv");
      k.hoop([174,169,0],20,2.8,"glow",Y);
      // Each segment shows joules. The white line marks the shared
      // 3.5 J budget; the strip stops at 8 J on an overload.
      const first=2*n*(start/10)**2,span=min(8-first,4*P);
      box([345,76,42],105,8,3,"dark");
      box([295+6.25*first,76,46],12.5*first,5,2,"uv");
      if(span>0)box([295+12.5*(first+span/2),76,46],12.5*span,5,2,first+4*P>3.5?"laser":"glow");
      box([338.75,76,48],2,10,2,"chalk");
    }
    k.ball([342,184,42],5,P>2?"laser":"glow");
    for(const [t,h] of [[54,100],[154,148]]){
      const c=t===54?"red":"rubber";
      rod([212,t,0],[222,t,0],4.5,"brass");
      rod([274,h,12],[284,h,12],7,"brass");
      cable(k,[222,t,0],[274,h,12],c,16);
    }
    box([172,203,50],114,24,20,"dark");
    for(let t=1;t<=4;t++)cap(k,110+t*24,202,64,6,11,t===n?"hot":"steel");
    k.slide("着脱式鉄心",[x,30,15],"insert",[[98,30,15,42,25],[174,30,15,164,25]]);
    k.slide("巻線端子",[110+24*n,202,70],"turns",[[134,202,70,97,168],[206,202,70,247,168]]);
    knob(k,"励磁電流","power",372,183,59,18,(j-5.5)*.44,-1.98,1.98,[95,206],[410,206]);mark("つり上げ試験ボタン",[307,184,49],k.final?"lift":"pull");
  });

  solid("dc-motor",(k,[e,r,n,...history])=>{
    const trip=history[0]===-1?history[1]:0,bypass=trip&&e>=trip;
    const pair=k.final&&history[0]===-2,cams=pair?history.slice(1,3):[],events=pair?history.slice(3,5):[],closed=events.map(t=>t>=0&&e>=t);
    const series=pair?r*(2-Number(closed[0])-Number(closed[1]))/2:bypass?0:r;
    const {rod,box,mark}=k,i=(12-e)/(2+series);
    if(pair)history=history.slice(5);
    else if(trip)history=history.slice(2);
    else if(history.at(-1)===-2)history.pop();
    k.view(20,20,[238,138,0],442);k.baseplate(240,218,425,147);
    // Cutaway stator, armature, split commutator and starting rheostat.
    for(const x of [64,261]){
      box([x,165,0],21,102,55,"slate");rod([x-15,112,0],[x+15,112,0],18,"steel");
    }
    rod([37,112,0],[283,112,0],7,"chrome");
    box([136,112,-45],94,137,14,"slate");box([136,191,-45],47,46,15,"slate");
    for(const s of [-1,1]){
      box([136,112+s*59,0],94,21,78,s<0?"red":"blue");
      poleLetter(k,136,112+s*59,41,s<0,.86);
    }
    for(let j=0;j<3;j++){
      const a=tau*j/3+e*.17,y=112+23*sin(a),z=23*cos(a);
      rod([94,y,z],[181,y,z],13,"steel");
      k.coil([98,y,z],[176,y,z],14,11,2.4,"copper");
    }
    for(const x of [197,222])k.hoop([x,112,0],17,3,"copper",X);
    rod([197,112,0],[222,112,0],17,"copper");box([210,112,0],25,2,36,"rubber");
    for(const d of [-1,1])box([208,112+28*d,0],20,23,23,"rubber");
    if(e)k.path(steps(32,t=>[40,112+35*cos(4*t),35*sin(4*t)]),2,"ray");
    if(e)k.arrow([40,112+35*cos(4),35*sin(4)],[40,112+35*cos(4.45),35*sin(4.45)],1.8,"ray");
    box([368,131,-14],116,167,81,"dark");meter(k,368,92,29,103,i/3-1,"red",6);
    box([368,150,28],100,34,2,"rubber");
    // Each previous entry keeps the current before that 2 V rise.
    // The live bar is underlined. The 2 and 3 A limits stay fixed.
    box([329+9.5*e,170,30],16,3,2,"sun");
    for(let j=0;j<5;j++){
      const u=history[j]??(j===e/2?i:0);
      box([329+19*j,165-u*2.5,30],12,u*5,5,u>=2&&u<=3&&!(pair&&j&&u-history[j-1]>.5)?"mint":"red");
    }
    for(const y of [150,155])box([367,y,34],94,1.1,1,"chalk");
    cap(k,340,190,32,11,11,(pair||trip?!n:i>=2&&i<=3&&e<8)?"mint":"slate");cap(k,399,190,32,10,11,"red");
    k.prism([[337,185],[337,195],[345,190]],39,2,"chalk");
    box([399,190,39],8,8,2,"chalk");
    box([175,205,42],210,21,49,"dark");
    if(pair){
      // Ganged, equal rheostats with separate bypass contacts. The supply
      // enters the left of the upper coil, then flows through the lower one.
      const x=93+r*31;
      for(const [j,y] of [172,199].entries()){
        const col=closed[j]?"slate":"copper";
        rod([90,y,55],[251,y,55],8,"ceramic");
        k.coil([93,y,55],[248,y,55],9,20,1.45,col);
        rod([93,y-11,69],[248,y-11,69],1.9,"steel");
        rod([x,y-11,69],[x,y,64],3,"brass");
        box([x,y,65],10,14,12,"brass");
        for(const t of [93,248])cap(k,t,y-11,70,3,4,"brass");
        if(r)rod([93,y-11,73],[x,y-11,73],1.6,closed[j]?"glow":"hot");
      }
      // Insulating linkage moves both wipers without shorting them together.
      rod([x,172,76],[x,199,76],4,"ceramic");
      box([x,185,80],16,21,11,"hot");
      for(let j=0;j<=5;j++)box([93+31*j,214,67],2.5,9,2,"ceramic");
      cable(k,[208,140,6],[93,172,55],"rubber",8,25);
      cable(k,[248,161,69],[93,199,55],"rubber",10,-18);
      cable(k,[248,188,69],[302,175,0],"rubber",12);
      cable(k,[208,84,0],[302,92,0],"red",12);
      for(const y of [92,175])rod([302,y,0],[312,y,0],6,"brass");
      k.slide("R "+r+" Ω",[x,185,86],"rheostat",[[93,185,86,106,215],[248,185,86,301,215]]);
    }else{
      rod([90,189,55],[251,189,55],9,"ceramic");k.coil([93,189,55],[248,189,55],10,20,1.45,"steel");
      const slider=[93+r*31,183,61];
      box(slider,11,24,16,"brass");
      // The resistor is in series with both brushes. The wiper selects
      // the length from the left terminal and is wired to a fixed bus.
      for(let j=0;j<=5;j++)box([93+31*j,206,67],2.5,10,2,"ceramic");
      rod([93,197,69],[248,197,69],2.1,"steel");
      box([slider[0],193,69],10,11,6,"brass");
      if(r)rod([93,197,72],[slider[0],197,72],1.7,"sun");
      cable(k,[208,140,6],[93,189,57],"rubber",8,31);
      for(const [p,y,c]of [[[208,84,0],92,"red"],[[248,197,69],175,"rubber"]]){
        rod([302,y,0],[312,y,0],6,"brass");
        cable(k,p,[302,y,0],c,12);
      }
    }
    if(k.final){
      if(pair){
        box([177,39,46],224,57,17,"dark");
        for(const [j,y] of [26,51].entries()){
          rod([90,y,56],[234,y,56],2.6,"chrome");
          rule(k,[90,y+5,59],30,4.8,5,11);
          const x=90+4.8*cams[j],col=closed[j]?"glow":"brass";
          box([x,y,64],15,16,12,col);box([x,y,71],2,12,1,"rubber");
          const a=[248,y,60],b=[276,y,60];
          for(const t of [248,276])cap(k,t,y,58,3.8,6,"brass");
          rod(a,closed[j]?b:[273,y-9,60],2.3,closed[j]?"glow":"steel");
          // Bypass each winding independently. The incoming lead reaches
          // the fixed end, and the return reaches the matching wiper bus.
          const left=63-12*j,right=271+12*j,Y=172+27*j,Z=28-8*j;
          const wire=closed[j]?"mint":"rubber";
          k.path([[248,y,56],[248,y,Z],[left,y,Z],[left,Y,Z],[93,Y,55]],1.8,wire);
          k.path([[276,y,56],[276,y,Z],[right,y,Z],[right,Y-11,Z],[248,Y-11,69]],1.8,wire);
          k.slide((j?"B ":"A ")+cams[j]/10+" A",[x,y,71],j?"tripB":"tripA",[[90,y,71,144,149+32*j],[234,y,71,324,149+32*j]]);
          if(closed[j])box([329+9.5*events[j],139+6*j,35],7,3,1,"sun");
        }
      }else{
        // The back-EMF relay has a manual detent and four sample thresholds.
        box([186,35,28],174,30,17,"dark");
        rod([114,35,38],[258,35,38],2.8,"chrome");
        for(let j=0;j<=4;j++)box([114+j*36,35,40],3,14,2,"ceramic");
        const p=[114+18*trip,35,47];
        box(p,16,20,14,"brass");box([p[0],35,55],2,14,1,"rubber");
        k.slide("短絡リレー",[p[0],35,55],"relay",[[114,35,55,148,149],[258,35,55,316,149]]);
        const a=[146,163,65],b=[196,163,65];
        rod([93,189,57],a,2,"brass");rod(b,[248,197,69],2,"brass");
        for(const x of [146,196])cap(k,x,163,65,4.5,6,"brass");
        rod(a,bypass?b:[190,146,65],2.4,bypass?"glow":"steel");
      }
      for(const [index,c]of [[0,"violet"],[1,"ray"]]){
        const [stop,r]=k.prior[index];
        for(let j=0;j<=stop/2;j++)box([325+19*j+8*index,165-5*(12-j*2)/(2+r),35],6,1.5,2,c);
      }
    }
    if(!pair&&(trip||e<8))k.slide("始動抵抗",[93+r*31,183,61],"rheostat",[[93,183,61,106,215],[248,183,61,301,215]]);
    mark("始動ボタン",[340,190,39],k.tools.has("coast")?"coast":"run");mark("リセットボタン",[399,190,39],"stop");
    mark("整流子",[209,114,15]);
  });

  solid("tangent-galvanometer",(k,[I,m,test,east,north])=>{
    const {rod,box,mark}=k,t=I/100,q=m/20;
    const bx=east??m,by=north??20;
    const hit=abs(Math.atan(bx/by)-Math.atan(t))<=rad(1.5);
    const pass=hit&&(east==null||abs(hypot(bx,by)-hypot(20,I/5))<=1.5);
    const visible=!k.final||test&&pass,side=test&&!hit?Math.sign(t-bx/by):0;
    const x=r=>174+78*r,ray=(r,d,y)=>{
      const l=d/hypot(1,r);return [174+l*r,y,-l];
    };
    k.view(k.final?21:33,k.final?51:56,[235,128,2],458);k.baseplate(239,222,454,211);
    // The winding is vertical in the north-south plane. Its axis lies
    // east-west. The red needle moves in the horizontal plane at its centre.
    rod([174,222,0],[174,136,0],15,"brass");
    rod([174,139,0],[174,130,0],69,"dark");
    rod([174,130,0],[174,127,0],65,"ceramic");
    k.hoop([174,126,0],66,3,"brass",Y);
    for(let j=0;j<36;j++){
      const p=r=>[174+r*sin(j*tau/36),126,-r*cos(j*tau/36)];
      rod(p(63),p(j%3?59:54),j?1:2,j?"slate":"red");
    }
    for(const d of [-1,1])k.hoop([174+d*10,124,0],94,2.5,"dark",X);
    k.coil([166,124,0],[182,124,0],96,5,1.9,"copper");
    box([174,218,0],36,9,56,"slate");
    if(visible){
      for(const d of [-1,1])rod(ray(t,0,123),ray(t,d*54,123),5,d>0?"red":"blue",0);
      k.ball([174,123,0],5,"brass");
    }else{
      // Omit the needle entirely until the sight agrees, even if the camera
      // is turned underneath. Only the two differential lamps can respond.
      rod([174,126,0],[174,117,0],55,"slate");
      for(const d of [-1,1]){
        rod([174+d*24,117,21],[174+d*24,114,21],7,"dark");
        k.ball([174+d*24,114,21],5,d===side?"laser":"smoke",3,5);
      }
    }
    // The rule is one height h north of the pivot. The movable line and
    // angular scale use the same projection as the plan view.
    if(k.final){
      // Horizontal card. North points away from the student, east right.
      const p=(x,y)=>[174+x*3,101,-y*3],tip=p(bx,by);
      for(const d of [-1,1])k.stand(174+d*146,106,-64,222);
      box([174,106,-54],308,3,112,"glass");
      for(let j=-5;j<=5;j++)rod(p(10*j,0),p(10*j,35),j?.65:1.15,j?"steel":"mint");
      for(let j=0;j<4;j++)rod(p(-50,10*j),p(50,10*j),j?.65:1.15,j?"steel":"blue");
      rod(p(0,0),p(bx,0),1.8,"blue");rod(p(bx,0),tip,1.8,"mint");
      k.arrow([174,99,0],tip,2,"sun");k.ball(tip,5,"hot");
      k.pad("合成磁場の矢印 · 東／北",tip,"fieldTip",
        [[27,101,-105,27,30],[321,101,-105,321,30],[321,101,-6,321,129],[27,101,-6,27,129]]);
      mark("Bc "+k.prior.map(([i])=>i/5).join(" / ")+" μT",[393,161,68]);
      cap(k,393,210,64,9,10,pass&&test?"glow":"brass");
      mark("磁針と磁場計で照合",[393,210,70],"compare");
    }else{
    for(const a of [29,319])k.stand(a,116,-78,222);
    box([174,114,-78],320,7,18,"dark");
    for(const z of [-87,-69])rod([14,112,z],[334,112,z],1.65,"steel");
    for(let j=-10;j<=10;j++)box([x(j/5),110,-78],1.6,1,j%5?8:16,"ceramic");
    for(const [,m] of k.prior)k.ball([x(m/20),109,-84],3.4,"violet");
    const head=[x(q),106,-78];
    rod([174,127,0],[174,105,0],3,"chrome");
    rod([174,106,0],head,1.8,"brass");box(head,10,10,21,"hot");
    }
    k.arrow([48,218,49],[48,218,-30],2.5,"mint");
    box([393,168,-5],105,106,130,"slate");
    meter(k,393,166,66,94,I/200);
    [50,75,100,150].forEach((i,j)=>{
      const a=393,z=-48+32*j,selected=i===abs(I);
      rod([a,116,z],[a,109,z],10,selected?"brass":"rubber");
      if(selected)rod([a,109,z],[a,99,z],7,I>0?"red":"blue");
      if(selected&&k.phase===1){
        cable(k,[a,99,z],[341,136,34],"red",-16,6);
        k.slide("校正用の電流プラグ",[a,99,z],"plug",[[393,99,-48,25,218],[393,99,48,271,218]]);
      }
      if(k.phase===1)box([a+20,115,z],7+2*j,5,12,selected?"sun":"steel");
    });
    for(const s of [-1,1]){
      const p=[174+8*s,207,47*s],c=s>0?"red":"rubber";
      k.ball(p,4.4,"brass");
      rod([334,175,35*s],[341,175,35*s],6,"brass");
      cable(k,p,[334,175,35*s],c,18,4*s);
    }
    if(k.final){
      // Shrouded-needle comparisons report a strength mismatch as
      // well as an angular error. No undisclosed field magnitude leaks.
      const m=abs(hypot(bx,by)-hypot(20,I/5));
      for(const [u,good]of [[364,hit],[422,east==null?null:m<=1.5]]){
        cap(k,u,209,62,7,5,"dark");
        cap(k,u,209,66,5,5,test&&good!==null?(good?"glow":"laser"):"rubber");
      }
    }
    if(k.phase===0){
      k.slide("正接目盛りの照準線",[x(q),106,-78],"sight",[[18,106,-78,18,57],[330,106,-78,330,57]]);
      mark((I>0?"+":"")+I+" mA",[393,161,68]);
      mark("磁針の N 極",ray(t,52,123));
    }
  });

  solid("cyclotron-frequency",(k,[p,s,launched,delay])=>{
    const timed=k.final&&delay!=null;
    const {box,rod,mark}=k,v=t=>s*cos((t+(timed?delay:0))*tau/p),initial=abs(v(0))<1e-8?0:Math.sign(v(0));
    k.view(-17,15,[231,132,0],454);k.baseplate(237,222,434,136);
    cap(k,140,119,-39,108,36,"dark");
    // Split D electrodes sit inside one magnetic pole face. Field dots
    // are behind both trajectories. The ion sees the electric impulse
    // in the gap, not along the semicircular trajectories.
    k.hoop([140,119,-18],106,4,"steel");
    for(const d of [-1,1])box([140+62*d,211,-35],18,20,50,"slate");
    for(const d of [-1,1]){
      const arc=steps(64,u=>along(140+d*7,119,96*d,PI*(u-.5),-3));
      k.prism(arc.map(([x,y])=>[x,y]),-14,10,"copper");
      k.prism(arc.map(([x,y])=>[x,y]),13,3,"glass");
      k.path(arc,4.6,"brass");
      rod([140+d*7,23,-6],[140+d*7,215,-6],2,!initial?"slate":d*initial>0?"blue":"red");
      for(const y of [83,155])field(k,140+d*59,y,-7,1,6);
      const x=140+d*27;
      if(initial)box([x,48,-5],12,2.3,2,"ceramic");
      if(d*initial<0)box([x,48,-5],2.3,12,2,"ceramic");
    }
    // Same three thin-gap impulses and radii as on the phase chart.
    let E=.5,y=69,spot=[133,y,0];
    for(let j=0;j<3&&launched;j++){
      const d=(-1)**j,w=d*v(4*j),c=w>.999?"glow":w< -1e-8?"laser":"sun";
      E+=w;
      if(E<=1e-8){k.ball(spot,8,c);break;}
      const r=30*sqrt(E),x=140+d*7;
      rod(spot,[x,y,0],2,c);
      k.path(steps(60,t=>[x+d*r*sin(t*PI),y+d*r*(1-cos(t*PI)),0]),2,c);
      y+=2*d*r;spot=[x,y,0];
    }
    k.ball(spot,5,"chalk");
    box([357,124,-6],149,185,96,"slate");box([357,88,42],132,89,6,"rubber");
    for(let j=0;j<=8;j++)box([300+j*14.25,88,45.5],j%4?1:1.6,j%4?13:72,1,j%4?"slate":"steel");
    rod([300,88,46],[414,88,46],1,"steel");
    if(k.final){
      const [last,sign]=k.prior[1]||[6,1];
      k.path(steps(64,t=>[300+114*t,88-30*sign*cos(8*t*tau/last),46]),1.2,"violet");
    }
    k.path(steps(64,t=>[300+114*t,88-30*v(8*t),48]),1.6,"glow");
    for(let i=0;i<3;i++)k.ball([300+57*i,88-30*v(4*i),49],4,"sun");
    if(timed){
      box([357,36,40],141,18,9,"dark");
      rod([302,36,50],[414,36,50],3,"chrome");
      for(let i=0;i<8;i++)box([302+16*i,31,53],2,7,2,"chalk");
      const x=286+16*delay;
      box([x,36,59],13,17,13,"hot");
      k.slide("入射を遅らせる",[x,36,67],"delay",[[302,36,67,36,224],[414,36,67,204,224]]);
    }
    dialScale(k,334,171,43,26,-2,2,8);
    dial(k,334,171,43,22,(p-8)*.5);
    const flip=[384+s*9,152,59];rod([384,152,42],flip,5,"red");
    cap(k,387,189,47,12,11,launched?"mint":"brass");
    // Separate AC feedthroughs on the two curved edges. The insulation
    // identifies a lead, not a permanently positive or negative electrode.
    for(const y of [142,181])rod([273,y,12],[284,y,12],6,"brass");
    const a=96/sqrt(2),x=133-a,port=119+a;
    for(const [u,h] of [[243,119],[x,port]]){
      cap(k,u,h,2,8,24,"ceramic");cap(k,u,h,15,5,6,"brass");
    }
    cable(k,[243,119,18],[273,142,12],"rubber",6,3);
    k.path([[x,port,18],[x-5,port+11,30],[x,207,42],[82,214,46],[207,214,46],
      [237,206,34],[254,191,17],[273,181,12]],2.65,"red");
    knob(k,"交流周期","rf",334,171,60,20,(p-8)*.5,-2,2,[275,194],[451,194]);mark("初めの極性",flip,"phase");
    mark("イオンの入射",[387,189,52],k.phase===1?"inject":"launch");
    mark("加速ギャップ",[140,113,0]);
  });

  solid("mutual-induction",(k,[d,j,m,end])=>{
    const {rod,box,mark}=k,x=386-15*(m-4);
    k.view(-19,18,[238,123,2],457);k.baseplate(241,220,446,142);
    // Each glass sits inside one continuous metal bezel.
    const bezel=(l,t,r,b,z,w)=>k.path([[l,t,z],[r,t,z],[r,b,z],[l,b,z],[l,t,z]],w,"steel");
    box([106,138,-22],125,153,96,"dark");
    for(const t of [60,152])box([t,216.7,-21],22,5.4,82,"rubber");
    box([106,118,29.7],111,101,9.6,"rubber");
    bezel(48,65.5,164,170.5,32,3.6);box([106,192,26.6],117,33,3.6,"slate");
    const awaiting=k.final&&end==null&&d===4&&j===8;
    const N=end!=null||awaiting?8:6,e=end??(awaiting?d+2:d);
    const peak=[58+96*d/N,160-10*j,37],tail=[58+96*e/N,160-10*j,37],phi=m*j/2;
    k.path([[58,160,37],peak,tail,[154,160,37]],2.2,"sun");k.ball(peak,5,"hot");
    if(e>d)k.ball(tail,5,"hot");
    for(let q=2;q<phi;q+=2){
      const r=q/phi,yk=160-10*j*r,x1=58+96*d/N*r,x2=154-96*(N-e)/N*r;
      rod([x1,yk,36.2],[x2,yk,36.2],.45,"glow");
      k.ball([x1,yk,39.6],1.6,"glow");k.ball([x2,yk,39.6],1.6,"glow");
    }
    for(let j=0;j<=N;j++)rod([58+j*96/N,80,35],[58+j*96/N,160,35],.7,"slate");
    for(let j=0;j<=4;j++)box([106,80+20*j,35.5],96,1.2,1,j===2&&k.final?"red":"slate");
    // Equal-linkage lines can coincide with the 2 A limit. Keep their
    // actual height and extend the limit onto the bezel at both ends.
    if(k.final)for(const [u,s] of [[58,-1],[154,1]]){
      const wing=[[0,0],[8,-5.8],[8,-1.9],[15,-1.9],[15,1.9],[8,1.9],[8,5.8]];
      k.prism(wing.map(([x,y])=>[u+s*x,120+y]),37,2.8,"laser");
    }
    rod([195,87,-25],[456,87,-25],13,"steel");
    // The illuminated strip reads peak linkage. The physical core
    // keeps its radius as the sliding winding moves.
    box([(228+x)/2,87,-12],x-228,18*phi/32,1.4,"glow");
    for(const t of [266,454])rod([t,34,-25],[t,87,-25],1.8,"steel");
    // A hooded ivory face carries bold teeth, one per four units of peak
    // linkage. It lies level with the lit channel and fine divisions below,
    // so one hairline reads both with little parallax.
    box([358,30,-30],208,23,7,"slate");box([358,19,-27.4],210,3.2,14.8,"steel");
    box([358,24.8,-24.1],200,8.6,5,"ceramic");
    const comb=[];
    for(let q=0;q<=8;q++){
      const u=262+24*q,w=q%2?1:1.8,top=q%2?24.6:21.8;
      comb.push([u-w,28.2],[u-w,top],[u+w,top],[u+w,28.2]);
    }
    k.prism([...comb,[456,29.3],[260,29.3]],-21.2,1.4,"dark");
    box([358,34,-25],196,10,5,"dark");
    box([262+3*phi,34,-22],6*phi,6,2.2,"glow");
    for(let q=0;q<=16;q++)box([262+12*q,34,-20.8],1,q%4?7.5:10.5,1.4,"ceramic");
    box([262+6*phi,30.1,-19.2],2.2,18.6,1.4,"hot");
    for(const [u,col,seat] of [[228,"copper","slate"],[x,"blue","steel"]]){
      for(const v of [u-32,u+32]){
        rod([v-4,87,-25],[v+4,87,-25],42,"slate");k.hoop([v,87,-25],42,1.5,"steel",X);
      }
      // A closed former backs the turns. A broad seat carries both cheeks.
      rod([u-29,87,-25],[u+29,87,-25],32.4,"dark");
      k.coil([u-30,87,-25],[u+30,87,-25],35,11,2.5,col);
      box([u,143,-36],18,82,25,"steel");box([u,198,-36],84,40,37,"dark");
      box([u,136,-38],72,15,30,seat);
    }
    // The fixed coil clamps the core. The other slides along it on a bushing.
    rod([188.5,87,-25],[193,87,-25],15.5,"steel");
    rod([x-38,87,-25],[x-35,87,-25],16.5,"brass");
    for(const a of [216,423]){
      const p=a===216?213:208,q=421-p;
      box([a,181,41],87,72,48,"slate");bezel(a-40.5,150.5,a+40.5,203.5,66,2.2);
      meter(k,a,177,66,78,(a===216?-m*j/d:m*j/(N-e))/64);
      // The ramp under each dial shows which current change it reads.
      k.path([[a-19,p,65.8],[a-8,p,65.8],[a+8,q,65.8],[a+19,q,65.8]],1.3,"sun");
    }
    rod([303,86,25],[446,86,25],2,"chrome");
    // Four long teeth line up with the four real stops on the slide.
    // The shorter half divisions show where it snaps to the next stop.
    for(let j=0;j<=6;j++)box([326+15*j,96,25],j%2?1.6:3.4,j%2?3.6:10,2,"ceramic");
    // The scale bar and its offset brackets stand on the front cabinets.
    // The coil and carriage clear them over the full travel.
    box([372,99.5,23.4],160,6,3.6,"slate");
    for(const [t,u,v] of [[303,284,135.5],[446,457,145.5]])k.path([[t,86,25],[u,110,25],[u,v,25]],2.4,"steel");
    rod([x,87,-25],[x,87,25],2.8,"brass");
    box([x,86,25],16,15,21,"brass");
    rod([x-12.5,86,25],[x+12.5,86,25],5.2,"steel");cap(k,x,86,37.5,5,5,"chrome");
    cap(k,152,190,28,6,6,"brass");
    cap(k,60,190,28,6,6,"rubber");
    // Both primary leads run in front of the generator, then pass
    // around its right edge. They meet separate ends of the winding.
    k.path([[152,190,30],[152,190,37],[157,189,40],[162,185,41],[163,178,41],[163,145,41],
      [166,137,40],[174,131,38],[195,128,24],[204,125,13],[204,129,-5],
      [198,129,-16],[198,122,-25]],2.3,"red");
    k.path([[60,190,30],[60,190,37],[65,196,43],[76,202,48],[91,204,51],[143,204,54],
      [154,202,55],[164,194,55],[168,183,55],[168,149,55],[174,138,53],[186,134,47],
      [235,133,24],[247,130,19],[253,125,11],[253,129,-5],
      [258,129,-16],[258,122,-25]],2.3,"rubber");
    // The sliding secondary has two flexible leads. Their sockets sit
    // on top of the meter housing, clear of the moving carriage.
    for(const [sign,p,color] of [[-1,401,"blue"],[1,438,"rubber"]]){
      const tip=x+30*sign,u=x+25*sign;
      rod([p,145,40],[p,141,40],6,"rubber");
      rod([p,141,40],[p,137,40],4.5,"brass");
      k.path([[tip,122,-25],[tip,129,-16],[u,129,-5],[u,124,13],[u,123,30],[.65*u+.35*p,118,42],
        [.25*u+.75*p,121,47],[p,130,45],[p,138,40]],2.3,color);
    }
    const h=51/max(12,m*j/d,m*j/(N-e)),u=274+90*d/N,v=274+90*e/N;
    box([319,179,22],111,88,37,"dark");
    box([319,178,40.3],104,80,1.4,"rubber");bezel(267,138,371,218,42,2.8);
    // One common time grid for the two areas. A plateau at constant
    // current contributes zero area in the interval between them.
    for(let j=0;j<=N;j++)box([274+90*j/N,178,41],1.1,75,1,"slate");
    box([319,178,43],96,1.6,1,"ceramic");
    const down=m*j/d*h*.65,up=m*j/(N-e)*h*.65;
    box([(274+u)/2,178+down/2,42],u-274,down,2,"wood");
    box([(364+v)/2,178-up/2,42],364-v,up,2,"slate");
    k.path([[274,178,44],[274,178+m*j/d*h*.65,44],[u,178+m*j/d*h*.65,44],
      [u,178,44],[v,178,44],[v,178-up,44],[364,178-up,44],[364,178,44]],1.6,"glow");
    if(!k.final)k.pad("一次電流のピーク",peak,"peak",face(74,80,138,150,37,76,49,200,185.5));
    else{
      cap(k,58,160,42,6,12,"brass");
      k.pad("電流波形の平らな区間を描く",[58,160,48],"plateau",face(58,80,154,160,48,45,49,231,205));
      k.slide("二次コイル",[x,86,40],"link",[[326,86,40,326,47],[416,86,40,416,47]]);
    }
    mark("誘導電圧の波形",[319,178,46]);
  });

  solid("biot-savart-axis",(k,[a,b,s,h=3,raw=0])=>{
    const {box,rod,mark}=k;
    k.view(-26,14,[235,127,0],429);k.baseplate(239,218,419,164);
    const X0=t=>240+9*t,B=z=>[a,b].reduce((r,v)=>r+(v>0?s:1)*50/(1+((z-v)/10)**2)**1.5,0);
    for(let j=-14;j<=14;j++)box([X0(j),216,53],1.2,2,j%5?7:14,"ceramic");
    rod([66,206,0],[414,206,0],6,"chrome");
    for(const [v,key,d] of [[a,"ringL",1],[b,"ringR",s]]){
      const x=X0(v);
      for(const q of [-6,6])k.hoop([x+q,108,0],88,5,"slate",X);
      k.hoop([x,108,0],90,6,"copper",X);
      box([x,199,0],24,32,51,"dark");
      // Current arrows sit in front of the winding, clear of its end flanges.
      k.arrow([x,111-23*d,100],[x,111+23*d,100],2.6,d>0?"sun":"ray");
      box([x,211,35],4,9,29,"brass");
      const left=v<0;
      if(left&&k.phase)mark("左の円形コイル",[x,108,90]);
      else k.slide(left?"左の円形コイル":"右の円形コイル",[x,108,90],k.phase?"spread":key,
        (left?[-14,-2]:[2,14]).map(t=>[X0(t),108,90,240+12*t,168]));
    }
    // Probe spacing can be changed independently of the linked ring supports.
    rod([62,108,0],[417,108,0],2.4,"ceramic");
    for(const x of [62,417])k.stand(x,108,0,216);
    for(const t of [-h,0,h]){
      const x=X0(t),v=B(t),y=t<0?54:t>0?86:70;
      box([x,108,0],8,18,17,t?"brass":"blue");
      rod([x,99,-1],[x,y,1],1,"steel");
      if(abs(v)>.01)k.arrow([x,y,8],[x+.54*v,y,8],2.3,v>0?"glow":"laser");
    }
    box([387,202,44],67,30,52,"slate");
    rod([387,201,69],[387+15*s,196,81],4.6,"red");
    mark("右コイルの反転",[387+15*s,196,81],k.final?"flipRight":"reverse");
    if(k.final){
      // Paired guard probes sit one centimetre past the two cursors.
      for(const t of [-h-1,h+1])k.hoop([X0(t),108,0],11,2.2,s<0?"steel":abs(B(t)/B(0)-1)>.01?"laser":"glow",X);
      const relative=s>0&&!raw;
      box([150,184,80],164,56,16,"dark");
      const point=t=>[139+4*t,184-(relative?clamp(100*(B(t)/B(0)-1),-2.2,2.2)*10:B(t)*.22),90];
      for(const d of [-1,1])if(relative)rod([75,184+10*d,89],[203,184+10*d,89],1.3,"ray");
      k.path(steps(96,u=>point(32*u-16)),1.65,"glow");
      for(const d of [-1,1]){
        k.ball(point(h*d),3,"sun");
        k.hoop(point((h+1)*d),3,1,"ceramic");
      }
      cap(k,219,184,90,10,11,relative?"ray":"steel");
      mark("相対偏差に切り替える",[219,184,97],"scale");
    }
    if(k.final)k.slide("端のプローブ",[X0(h),108,0],"span",[[249,108,0,252,110],[330,108,0,360,110]]);
  });

  solid("solenoid-field",(k,[z,h,r,on,...log])=>{
    const {box,rod,mark}=k;
    k.view(-10,14,[k.final?237:260,133,0],k.final?448:498);
    k.baseplate(k.final?237:260,220,k.final?433:480,163);
    // Opaque tube. Only the measured interval is charted. In the final view
    // the exposed winding is the student's fit, never the hidden specimen.
    const side=(x,r)=>x/hypot(x,r),B=(x,l,t)=>40*(side(x+l,t)-side(x-l,t)),X0=u=>240+9.4*u;
    box([240,74,-63],398,98,17,"slate");
    box([240,74,-52],387,89,5,"rubber");
    // An empty graticule and a linked cursor let students line up the
    // scanner and graph without displaying any unmeasured field values.
    for(let u=-20;u<=20;u+=5)rod([X0(u),34,-48],[X0(u),107,-48],.65,"slate");
    for(let j=0;j<=5;j++)rod([52,106-13.6*j,-48],[428,106-13.6*j,-48],j?.65:1.1,j?"slate":"steel");
    if(!k.final)rod([X0(z),34,-46],[X0(z),106,-46],1.2,"sun");
    const offset=log.length===42,mid=offset?log.pop():0,west=mid-h,east=mid+h;
    const actual=u=>B(u-(offset?3:0),10,2),fit=u=>B(u-mid,h,r);
    const ambient=u=>16+.6*u,raw=u=>ambient(u)+actual(u),Y0=v=>106-.68*v;
    const hasSlope=log.filter(v=>v&2).length>=2;
    if(hasSlope)rod([52,Y0(ambient(-20)),-46],[428,Y0(ambient(20)),-46],.8,"blue");
    log.forEach((v,j)=>{
      const u=j-20;
      if(v&1&&k.final&&abs(actual(u)-fit(u))>2)
        rod([X0(u),Y0(actual(u)),-46],[X0(u),Y0(fit(u)),-46],.85,"steel");
      if(v&1)k.ball([X0(u),Y0(k.final?raw(u)-ambient(u):raw(u)),-45],!k.final&&on&&u===z?3.7:2.2,"glow");
      if(v&2)k.ball([X0(u),Y0(ambient(u)),-44],!k.final&&!on&&u===z?3.7:2.3,"blue");
    });
    for(const x of [67,413]){
      box([x,171,-49],15,96,18,"slate");
      k.stand(x,171,0,218);
    }
    rod([69,165,0],[411,165,0],34,"dark");
    // Uniform sealed cover, with no seam at a hidden winding end.
    // Only the student's later fitted coil may have visible turns.
    for(const d of [-1,1])rod([69,165+21*d,27],[411,165+21*d,27],1.3,"steel");
    for(const x of [76,404]){
      rod([x-2,165,0],[x+2,165,0],34.5,"slate");
      for(const d of [-1,1])cap(k,x,165+21*d,28,3,4,"chrome");
    }
    for(const x of [69,411]){
      k.hoop([x,165,0],32,4,"steel",X);
      rod([x-1.5,165,0],[x+1.5,165,0],13,"rubber");
    }
    if(!k.final){
      // A sliding contact outside the housing drives a probe inside the bore.
      box([240,198,45],390,17,9,"ceramic");
      rule(k,[X0(-20),202,51],40,9.4,5,12,"dark");
      rod([46,169,47],[434,169,47],3,"chrome");
      for(const u of [46,434])rod([u,218,47],[u,169,47],4,"slate");
      k.hoop([X0(z),165,0],39,4,"brass",X);
      box([X0(z),169,47],22,31,17,"blue");
      k.prism([[X0(z)-7,182],[X0(z)+7,182],[X0(z),197]],55,4,"sun");
      box([X0(z),126,0],18,12,26,"brass");
      k.ball([X0(z),121,0],4,"glow");
      // Separate the supply from the entire scan track, including +20.
      box([469,171,4],47,86,63,"slate");
      for(const d of [-1,1]){
        const y=165+17*d;
        rod([443,y,-10],[450,y,-10],5,"brass");
        k.path([[413,165+6*d,-8],[428,y,-20],[443,y,-10]],2.1,d<0?"red":"rubber");
      }
      // Two independent registers show exactly which positions have
      // been sampled with the current on and off. Jumps leave gaps.
      for(const [mask,y,c]of [[1,114,"glow"],[2,119,"blue"]]){
        box([240,y,-48],382,3.8,1,"dark");
        let start=null;
        for(let q=0;q<=log.length;q++){
          if(log[q]&mask){start??=q;continue;}
          if(start==null)continue;
          box([X0((start+q-1)/2-20),y,-46],(q-start)*9.4-1,3.5,1.5,c);
          start=null;
        }
      }
      const lever=blade(k,[469,195,37],[469,153,37],on);
      cap(k,469,137,36,4,4,on?"glow":"blue");
      mark("コイル電源",lever,offset?"power":"supply");
      k.slide("軸上の走査プローブ",[X0(z),169,56],offset?"traverse":"probe",[[52,169,56,40,174],[428,169,56,440,174]]);
    }else{
      k.path(steps(90,t=>[X0(t*40-20),Y0(fit(t*40-20)),-43]),1.3,"sun");
      rod([49,166,68],[429,166,68],2,"ceramic");
      for(const u of [49,429])rod([u,166,68],[u,218,68],4,"slate");
      for(const end of [west,east]){
        const x=X0(end);
        k.hoop([x,166,68],9.4*r,2.3,"steel",X);
        box([x,206,68],4,18,9,"brass");
      }
      box([240,214,69],380,7,11,"dark");
      for(let j=-4;j<=4;j++)box([X0(5*j),214,75],1.9,6,1,"ceramic");
      k.coil([X0(west),166,68],[X0(east),166,68],9.4*r,2*h,1.9,"brass");
      const ref=t=>(actual(Math.floor(t))+actual(Math.ceil(t)))/2;
      for(const v of [west,east]){
        rod([X0(v),37,-40],[X0(v),106,-40],.92,"violet");
        cap(k,X0(v),Y0(ref(v)),-39,3.5,2,"violet");
      }
      for(const v of [east-r,east+r])if(v<=20){
        rod([X0(v),Y0(ref(v)),-38],[X0(v),106,-38],.86,"ray");
        cap(k,X0(v),Y0(ref(v)),-37,3.4,3,"ray");
      }
      rod([X0(west),79,-37],[X0(east),79,-37],1.25,"violet");
      box([X0(east),79,-31],11,13,9,"brass");
      if(offset){
        box([X0(west),79,-31],11,13,9,"brass");
        rod([X0(mid),Y0(ref(mid)),-36],[X0(mid),106,-36],.9,"brass");
        cap(k,X0(mid),Y0(ref(mid)),-35,3,2,"sun");
        k.slide("左端のカーソル",[X0(west),79,-26],"west",[-18,-3].map(x=>[X0(x),79,-26,240+10*x,80]));
        k.slide("右端のカーソル",[X0(east),79,-26],"east",[3,18].map(x=>[X0(x),79,-26,240+10*x,80]));
      }else k.slide("半値幅の測定子",[X0(east),79,-26],"ends",[[X0(3),79,-26,270,80],[X0(18),79,-26,420,80]]);
      const y=219-28*r;
      rod([435,135,75],[435,205,75],3,"chrome");
      rule(k,[429,135,75],5,14,2,6,"ceramic",true,1);
      box([435,y,77],15,12,16,"brass");
      // The right-hand magnifier drives the narrow jaw on the actual coil.
      rod([X0(east),166-9.4*r,68],[419,166-9.4*r,68],1.6,"brass");
      rod([419,166-9.4*r,68],[435,y,75],1.7,"steel");
      k.slide("半径用ノギス",[435,y,85],"caliper",[[435,135,85,462,135],[435,205,85,462,205]]);
    }
    mark("不透明な外装",[91,145,24]);
    mark("走査記録",[X0(z),Y0(k.final?actual(z):on?raw(z):ambient(z)),-45]);
  });

  // Each raised numeral is a physical socket address, in 100 MHz units.
  // Stagger the two banks so a cable can be picked up at phone size.
  const portNumbers=[
    [], [[-3,-4],[1,-8],[1,8]],
    [[-5,-5],[-3,-8],[3,-8],[5,-6],[5,-3],[-5,6],[-5,8],[5,8]],
    [[-5,-8],[4,-8],[4,-3],[1,0],[-3,0],[1,0],[5,2],[5,6],[2,8],[-5,8]],
    [[4,8],[4,-8],[-5,3],[7,3]],
    [[5,-8],[-4,-8],[-5,-1],[3,-1],[5,1],[5,6],[3,8],[-5,8]],
    [[4,-8],[0,-8],[-5,-2],[-5,6],[-3,8],[3,8],[5,6],[5,1],[3,-1],[-5,-1]],
    [[-5,-8],[5,-8],[-2,8]],
    [[-3,0],[-5,-2],[-5,-6],[-3,-8],[3,-8],[5,-6],[5,-2],[3,0],[-3,0],[-5,2],[-5,6],[-3,8],[3,8],[5,6],[5,2],[3,0]],
    [[-4,8],[0,8],[5,2],[5,-6],[3,-8],[-3,-8],[-5,-6],[-5,-1],[-3,1],[5,1]]
  ];
  function referenceBench(k,a,b){
    const {box}=k,x=z=>48*z,y=z=>z%2?165:210;
    const low=min(a,b),high=max(a,b);
    k.view(-8,18,[240,125,8],480);
    k.baseplate(240,242,454,122);
    box([240,124,-7],464,227,52,"slate");
    box([240,123,19],458,217,4,"dark");
    for(const t of [0,1]){
      const start=26+236*t,lambda=t?37.5:75,z=t?b:a,c=t?"sun":"glow";
      box([start+96,49,22],216,73,5,"steel");
      box([start+96,49,25],209,66,4,"rubber");
      for(let j=0;j<=4;j++)box([start+48*j,49,27],1,57,1,"slate");
      box([start+96,49,27],199,1,1,"slate");
      const curve=(l,depth)=>steps(96,q=>[start+192*q,49-22*sin(tau*150*q/l),depth]);
      // The brighter reference trace retains its white centre when
      // both wavelengths match. Neither trace is scaled to fit a period.
      k.path(curve(300/z,31),3.1,c);
      k.path(curve(lambda,34),1.45,"chalk");
      k.mark(t?"B · 37.5 cm":"A · 75 cm",[start+96,13,26]);
    }
    box([240,109,23],432,39,5,"rubber");
    box([(x(low)+x(high))/2,124,27],x(high)-x(low),3,3,"ray");
    for(const z of [a,b])box([x(z),109,28],2.2,32,3,"blue");
    for(const [j,z]of [2,3,4,6,8].entries()){
      const h=[72,42,90,55,76][j]/3;
      box([x(z),123-h/2,31],19,h,4,z>=low&&z<=high?"glow":"slate");
    }
    for(let z=1;z<=9;z++){
      const p=x(z),q=y(z);
      cap(k,p,q,25,12,7,"steel");
      cap(k,p,q,29,9,3,"brass");
      cap(k,p,q,31,6,2,"rubber");
      k.path(portNumbers[z].map(([u,v])=>[p+u,q-23+v,23]),1.55,"chalk");
    }
    for(const [t,z,c]of [[0,a,"glow"],[1,b,"sun"]]){
      const edge=t?464:16,level=t?234:225,dir=t?-1:1,Z=t?49:41;
      cap(k,edge,78,31,8,13,"steel");cap(k,edge,78,39,5,9,c);
      const wire=[[edge,78,41],[edge,level-12,Z],[edge+4*dir,level-4,Z],
        [edge+12*dir,level,Z],[x(z)-9*dir,level,Z],[x(z),level-5,Z],[x(z),y(z),45]];
      k.path(wire,2.7,t?"brass":"mint");
      cap(k,x(z),y(z),37,7,12,"rubber");
      cap(k,x(z),y(z),45,10,8,c);
      cap(k,x(z),y(z),50,5,3,"dark");
      k.pad((t?"B ":"A ")+z*100+" MHz",[x(z),y(z),51],t?"refB":"refA",
        face(20,135,460,233,51));
    }
    k.atlas?.(...[3,4,6].map(z=>[z*100+" MHz",[x(z),y(z),32]]),
      ["低周波側の境界",[x(a),y(a),51]],["高周波側の境界",[x(b),y(b),51]]);
  }

  solid("em-spectrum",(k,[lo,hi,notch,n=0,short=0,panel])=>{
    if(panel&&!k.final)return referenceBench(k,lo,hi);
    const {rod,box}=k,x=f=>197+28*f;
    k.view(-8,18,[242,132,0],449);
    k.baseplate(240,219,433,160);
    // The brace meets the boom. One split receiving element, isolated
    // from the support, sits between the reflector and the directors.
    k.stand(114,61,-12,219);
    rod([114,133,-12],[78,67,-12],3.5,"chrome");
    rod([54,71,-12],[174,51,-12],3.5,"steel");
    for(let j=0;j<7;j++){
      const u=60+18*j,h=70-3*j,half=[65,59,54,51,49,47,45][j];
      box([u,h-5,-12],8,11,12,"ceramic");
      if(j===1){
        for(const dir of [1,-1])rod([u,h-9,-12+dir*5],[u,h-9,-12+dir*half],3,"brass");
        box([u,h-9,-12],9,9,10,"rubber");
      }else rod([u,h-9,-12-half],[u,h-9,-12+half],2.8,"chrome");
    }
    box([78,61,-6],9,8,6,"rubber");
    cable(k,[78,62,-5],[197,138,8],"rubber",82,24);
    rod([196,138,8],[203,138,8],5,"brass");
    box([334,137,-14],265,156,104,"dark");
    for(const a of [229,439])for(const z of [-54,26])box([a,216,z],25,5,19,"rubber");
    box([334,116,39],245,93,5,"rubber");
    // In the survey the five transmitters have different input levels,
    // as on the flat receiver. The filter stage compares transmitted fractions.
    const freqs=[2,3,4,6,8],filtered=k.final||notch;
    box([323,152,43],236,2,1,"steel");
    for(let f=1;f<=9;f++){
      box([x(f),164,43],f%2?1.8:2.6,f%2?6:10,3,"ceramic");
      if(filtered)k.path(portNumbers[f].map(([u,v])=>[x(f)+u*.8,203+v*.8,40]),1.35,"chalk");
    }
    box([(x(lo)+x(hi))/2,157,43],x(hi)-x(lo),3,2,"ray");
    freqs.forEach((f,j)=>{
      const pass=lo<=f&&f<=hi&&f!==notch;
      const h=filtered?67:.82*[72,42,90,55,76][j];
      const phase=PI*n*f/600,q=(short?sin(phase):cos(phase))**2;
      const power=pass?(n?4*q/(1+3*q):1):0;
      const keep=f===3||f===6;
      // The white cap is the level before rejection. Leave space between
      // the cap and the signal so it remains visible for a full-scale bar.
      box([x(f),149-h,45],17,2,2,"steel");
      box([x(f),152-h/2,44],13,h,4,"slate");
      if(power>1e-9)box([x(f),152-h*power/2,47],13,h*power,3,
        n&&(keep?power<.30:power>.10)?"sun":"glow");
      if(j>0&&j<4){
        // Recessed signal lamps remain at the historical trap sockets.
        cap(k,x(f),185,43,9,5,"steel");
        cap(k,x(f),185,46,6,3,notch===f?"laser":power>1e-9?"glow":"rubber");
        if(notch===f)box([x(f),115,50],3,54,4,"laser",.22);
      }
    });
    if(filtered){
      // All five bands now share one full-scale gain. The 10 % and
      // 30 % rules let the class compare leakage to wanted power.
      for(const t of [.1,.3])for(const f of freqs)
        box([x(f),152-67*t,49],19,1.25,1,"ceramic");
      const lineX=t=>208+(t-68)*244/384,y=d=>24+31*d;
      box([332,39,27],270,61,15,"dark");
      const end=lineX(n?92+3*(n-40):68);
      for(const d of [0,1]){
        for(const h of [-5,5]){
          rod([lineX(92),y(d)+h,36],[lineX(452),y(d)+h,36],1.7,"steel");
          if(n&&short===d)rod([lineX(92),y(d)+h,39],[end,y(d)+h,39],2.1,"brass");
        }
        if(d)rod([452,y(d)-5,36],[452,y(d)+5,36],1.7,"steel");
        rule(k,[lineX(92),y(d)-6,36],30,lineX(104)-lineX(92),5,7);
      }
      if(n&&short)rod([end,y(1)-5,39],[end,y(1)+5,39],2.4,"brass");
      box([end,y(short),45],11,17,8,"hot");
      k.pad(n?(short?"短絡 ":"開放 ")+n/4+" cm":"分岐線の接点 · 上は開放／下は短絡",[end,y(short),50],"line",
        face(208,24,452,55,50,68,29,452,77));
    }
    for(const [f,key] of [[lo,"low"],[hi,"high"]]){
      const u=x(f)+(key==="low"?-9:9);
      k.path([[x(f),76,47],[u,76,47],[u,156,47],[x(f),156,47]],1.8,"hot");
      box([x(f),156,52],10,15,11,"brass");
      k.slide(k.final?f*100+" MHz":key==="low"?"低周波側の境界":"高周波側の境界",[x(f),156,58],key,
        [[x(1),156,58,48,185],[x(9),156,58,432,185]]);
    }
    k.atlas?.(...[3,4,6].map(f=>[f*100+" MHz",[x(f),185,50]]),0,1);
  });

  function isotopeDisplay(k,state){
    const {box,rod,hoop,ball,path,mark}=k;
    const [,,,,slot,blank,n,h,first]=state;
    const {sample,predict,residual,times,active,ready}=kit.studio.mixture(state);
    k.view(-12,10,[238,117,8],470);
    k.baseplate(235,218,445,157);
    box([77,130,-32],82,167,42,"slate");
    const on=(a,r,z)=>[81+r*sin(a),119-r*cos(a),z];
    rod([81,119,-17],[81,119,18],64,"dark");
    rod([81,119,18],[81,119,24],61,"steel");
    hoop([81,119,25],60,3,"chrome");
    for(let j=0;j<3;j++){
      const p=(r,z)=>on((slot-j)*tau/3,r,z);
      rod(p(33,23),p(33,26),21,"dark");
      hoop(p(33,27),21,2,j===slot?"mint":"chrome");
      if(j){
        rod(p(33,26),p(33,29),15,"water");
        for(let a=0;a<8;a++){
          const [x,y]=p(33,30);
          ball([x+10*cos(tau*a/8),y+10*sin(tau*a/8),31],3.3,j===2&&a%2?"sun":"ray");
        }
      }
    }
    rod([81,119,25],[81,119,36],7,"chrome");
    const at=t=>on((t-1)*tau/3,54,36);
    ball(at(slot),7.5,"brass");
    k.slide("試料台を回す",at(slot),"carousel",steps(36,t=>{
      const a=(2*t-1)*tau/3;
      return [...at(2*t),75+54*sin(a),94-54*cos(a)];
    }));
    box([81,23,4],33,14,100,"slate");
    rod([81,27,46],[81,54,46],11,"chrome");
    rod([81,54,46],[81,60,46],9,"blue");
    ball([81,62,46],4,blank?"glow":"rubber");
    box([81,198,11],75,22,24,"dark");
    for(let j=0;j<3;j++)ball([61+20*j,198,24],5,slot===j?"glow":"slate");
    box([306,117,0],286,196,35,"slate");
    box([306,100,19],276,151,6,"dark");
    const X=t=>181+10.5*t,Y=c=>163-.465*c;
    for(let j=0;j<=6;j++)box([X(j*4),99,23],1.2,130,1,"slate");
    for(let j=0;j<=4;j++)box([307,Y(64*j),23],252,1.3,1,"slate");
    if(blank)path(steps(56,t=>[X(t*24),Y(256*2**(-6*t)),25]),1.5,"steel");
    if(active){
      path(steps(64,t=>[X(24*t),Y(predict(24*t)),28]),1.9,"sun");
      rod([181,Y(n),31],[X(h),Y(n),31],1.25,"ray");
      rod([X(h),Y(n),31],[X(h),163,31],1.25,"ray");
      box([X(h),Y(n),34],11,11,5,"brass");
      k.pad("混合モデルの角を動かす",[X(h),Y(n),38],"compose",
        [[5,240],[16,240],[16,16],[5,16]].map(([u,v])=>[X(u),Y(v),38,181+11*u,158-.47*v]));
    }
    for(const t of slot===2?[0,...times,...(first?[24]:[])]:[0,4,8,12,16,20,24])
      ball([X(t),Y(sample(t)),31],4,"chalk");
    for(const [j,t] of [...times,24].entries()){
      const x=201+55*j;
      box([x,193,22],43,28,8,"dark");
      if(t===24&&!first){
        box([x,193,28],35,22,5,"brass");
        rod([x,193,29],[x,193,35],7,ready?"mint":"red");
        if(ready)mark("翌日の封を開く",[x,193,36],"unseal");
      }else if(active){
        const error=residual(t),y=193-clamp(error*3,-10,10);
        box([x,193,28],37,5,1,"steel");
        box([x,y,31],29,3,3,abs(error)<=1?"glow":"hot");
      }
    }
  }
  solid("halflife",(k,state)=>{
    if(state.length>4)return isotopeDisplay(k,state);
    const [m,b,j,l]=state;
    const {box,rod,mark}=k;
    k.view(17,19,[237,130,0],465);k.baseplate(235,218,448,150);
    const X0=t=>206+13.7*t,Y0=t=>164-.35*(24+(m?0:256*2**(-t/4))-b);
    box([316,127,-12],265,178,97,"slate");
    box([316,115,39],244,129,8,"rubber");
    rule(k,[X0(0),177,44],16,13.7,4,11);
    // Fixed 64-count divisions: subtracting the stored background
    // lowers the trace rather than changing the vertical scale.
    for(let j=0;j<=4;j++)box([315.6,164-22.4*j,44],220,1.5,1,j?"slate":"steel");
    for(let t=0;t<=16;t+=4)box([X0(t),112,44],1.4,102,1,"slate");
    if(b)k.path(steps(80,t=>[X0(16*t),Y0(t*16)-.35*b,46]),1.2,"steel");
    k.path(steps(80,t=>[X0(16*t),Y0(t*16),47]),2,"glow");
    for(const [a,d,col] of [[0,j,"hot"],[j,l,"ray"]]){
      if(d>a)rod([X0(a),Y0(a),48],[X0(d),Y0(a),48],.9,col);
      if(Y0(a)!==Y0(d))rod([X0(d),Y0(a),48],[X0(d),Y0(d),48],1.15,col);
    }
    for(const [t,c,key] of [[j,"hot","first"],[l,"ray","second"]]){
      rod([X0(t),Y0(t),48],[X0(t),185,48],1.4,c);
      k.ball([X0(t),Y0(t),48],4,c);box([X0(t),188,52],12,14,13,c);
      k.slide(t+" h",[X0(t),188,57],key,[[X0(0),188,57,78,185],[X0(16),188,57,398,185]]);
    }
    // A stand behind the shutter frees the entire sample-to-detector
    // path. Previously the support passed through the lead screen.
    rod([106,218,-45],[106,61,-45],5,"steel");
    rod([106,63,-45],[106,63,0],4,"chrome");
    rod([106,63,0],[189,63,0],4,"chrome");
    rod([106,64,0],[106,113,0],20,"dark");rod([106,106,0],[106,121,0],23,"chrome",29);
    rod([106,217,0],[106,186,0],35,"slate");rod([106,186,0],[106,180,0],26,"brass");
    for(let j=0;j<5;j++)k.ball([89+j*8,176,0],3,"hot");
    box([m?105:51,148,0],61,8,64,"steel");
    box([m?69:28,148,0],19,16,20,"red");
    for(const z of [-34,34])rod([31,149,z],[160,149,z],2,"chrome");
    for(const x of [39,152])rod([x,149,-34],[x,218,-34],4,"slate");
    for(const d of [-1,1])rod([106+11*d,173,0],[106+7*d,m?153:121,0],1.35,"sun");
    // Mount the background memory above the display. The cursors may
    // pass eight hours independently without hiding or pressing the key.
    box([318,49,41],43,18,10,"dark");
    box([318,49,49],35,13,8,b?"glow":"steel");
    for(const dx of [-5,0,5])box([318+dx,49,54],2,8,2,"rubber");
    k.slide("試料の遮蔽板をスライド",[m?69:28,148,10],"slide",[[28,148,10,19,108],[69,148,10,67,108]]);
    mark(b?"総計数に戻す":"バックグラウンドの記録",[318,49,53],b?"raw":"base");
  });

  solid("millikan",(k,[g,n,v,test,tag,lost,d=0,frame=-1])=>{
    const {box,rod,mark}=k,shown=!k.final||test;
    const target=(d||60)*20,net=k.final?((n+4)*v-target)/target:0;
    const limit=d?min(43,d*1.2-15):43,dy=clamp(net*225,-limit,limit);
    k.view(-12,11,[235,124,1],460);k.baseplate(236,222,445,147);
    for(const x of [50,184])k.stand(x,37,-36,222);
    const half=k.final?(d||60)*1.2:48,top=107-half,bottom=107+half;
    for(const [y,c] of [[top,"copper"],[bottom,"steel"]]){
      box([117,y,0],156,9,108,c);
      box([117,y+3,54],150,4,4,y===top?"laser":"ray");
      box([64,y,57],15,2.4,2,"chalk");
      if(y===top)box([64,y,57],2.4,11,2,"chalk");
    }
    rod([117,top+5,0],[117,bottom-5,0],51,"glass");
    rod([117,top-14,0],[117,top+6,0],6,"brass",3);
    for(const x of [79,155])k.arrow([x,top+12,-23],[x,bottom-12,-23],1.35,"ray");
    for(let i=-3;i<=3;i++)box([184,107+24*i,-29],12,2,6,"ceramic");
    // Optical axis, focus mark and a real shutter. No hidden drop in the
    // model before exposure; orbiting cannot show its displacement.
    rod([51,107,-36],[184,107,-36],1.1,"ceramic");
    k.stand(33,107,0,222);
    rod([13,107,0],[52,107,0],19,"dark",15);
    rod([52,107,0],[67,107,0],13,"chrome");
    rod([66,107,0],[69,107,0],11,"glass");
    if(shown){
      k.ball([117,107-dy,0],8,"hot");
      if(abs(dy)>2)k.arrow([145,107,10],[145,107-dy,10],1.7,abs(net)<=.020001?"glow":"laser");
    }else{
      const aperture=min(55,half-6);
      cap(k,117,107,54,aperture,6,"dark");
      for(let j=0;j<8;j++)rod(along(117,107,18,j*tau/8,58),along(117,107,aperture-3,(j+1)*tau/8,58),1.8,"slate");
    }
    box([341,130,-7],222,181,81,"slate");
    cable(k,[193,top,8],[244,50,16],"red",-13);
    cable(k,[193,bottom,8],[239,206,17],"rubber",12);
    if(!k.final){
      // Three frames of a single drop on an illuminated film strip.
      for(let j=0;j<3;j++){
        const x=273+68*j;
        box([x,82,36],k.phase?45:61,65,6,"dark");
        for(const s of [-1,1])box([x,82+18*s,40],k.phase?37:46,4,3,s<0?"copper":"steel");
        box([x,82,40],k.phase?35:44,1,2,"ceramic");k.ball([x,82,43],5,"hot");
        if(k.phase){
          const V=800/[4,5,7][j],guess=200*n/(n+j+(tag>0&&j>=tag?1:0));
          // Paired bars directly below each photograph use one voltage
          // scale. The two insertion rails now stay clear at every setting.
          box([x,132,37],23,30,5,"dark");
          for(const [u,e,c] of [[x-5,V,"mint"],[x+5,guess,"violet"]]){
            const h=.13*e;
            box([u,146-h/2,41],6,h,3,c);
          }
          for(const d of [-1,1])box([x+10*d,133,40],3,2,2,"steel");
          if(j)mark("ABC"[j]+"* "+round(10*guess)/10+" V",[x+5,146-.13*guess,43]);
        }else{
          // All three exposures show the same suspended drop. Only
          // the recorded voltage varies between photographs.
          const value=800/[4,5,7][j];
          box([x,123,37],58,10,6,"dark");
          box([x-26+.13*value,123,41],.26*value,5,2,"ray");
          mark("ABC"[j]+" "+round(10*value)/10+" V",[x,82,43]);
        }
      }
      if(!k.phase){
        const x=r=>246+(r-4)*31,b=x(5+g/20),last=x(5+3*g/20);
        box([341,185,38],198,18,6,"dark");
        rule(k,[x(4),194,42],24,7.75,4,11);
        for(const j of [0,1,3])k.ball([x(5+1.25*j),179,45],3.4,"mint");
        rod([x(5),146,48],[last,146,48],3,"brass");
        for(let j=0;j<4;j++){
          const a=x(5+j*g/20);
          rod([a,146,48],[a,174,48],2.6,"brass",.7);
          cap(k,a,146,47,4,8,"chrome");
        }
        cap(k,b,146,53,7,7,"hot");
        k.slide("電圧の逆数の等間隔目盛り",[b,146,57],"gap",[[x(5.5),146,57,137,148],[x(6.6),146,57,211.8,148]]);
      }else{
        // An exposure stamp on a calibrated pair of voltage scales.
        const x=u=>307+(u-159)*68/161,y=v=>49+(v-37)*.9;
        for(const u of [307,375]){
          rod([u,49,40],[u,139,40],2.8,"steel");
          for(let i=0;i<=10;i++)box([u,49+9*i,43],i%5?8:14,1.3,2,"ceramic");
        }
        const u=tag===1?307:375,v=y(tag?237-lost:153);
        box([u,v,48],19,16,10,"blue");
        for(const d of [-1,1])box([u,v+5*d,54],15,2,2,d<0?"copper":"steel");
        k.ball([u,v,54],2.8,"hot");
        k.pad("撮り逃した電圧を補う",[u,v,56],"restore",face(x(100),y(37),x(380),y(153),56,100,37,380,153));
        const a=(n-5)*.55;
        for(let j=-4;j<=4;j++)rod(along(307,179,33,.55*j-PI/2,38),along(307,179,37,.55*j-PI/2,38),1.5,"ceramic");
        dial(k,307,179,36,28,a,"brass");
        knob(k,"電子数のダイヤル","count",307,179,53,22,a,-2.2,2.2,[56,185],[424,185]);
      }
    }else{
      if(d){
        const y=40+3.5*(d-40);
        rod([211,40,37],[211,180,37],3.6,"chrome");rule(k,[207,40,41],40,3.5,5,8,"ceramic",true);
        for(const h of [top,bottom])rod([191,h,8],[211,y,37],1.8,"brass");
        box([211,y,44],17,16,17,"brass");box([211,y,53],14,2,2,"rubber");
        k.slide("極板間隔の調整棒"+" · "+d/10+" mm",[211,y,53],"spacing",[[211,40,53,256,30],[211,180,53,256,170]]);
        meter(k,341,94,44,142,frame<0?null:(v-160)/100,"red",10);
        rod([248,171,39],[424,171,39],4,"rubber");
        for(let i=0;i<4;i++){
          box([274+50*i,171,40],31,28,5,"dark");
          for(const j of [-1,1])box([274+50*i,171+j*8,44],21,3,3,j<0?"red":"blue");
          cap(k,274+50*i,171,45,3,4,"hot");
          const x=274+50*i;
          if(i===2){
            for(const t of [0,PI/3,2*PI/3])rod(along(x,150,5,t,44),along(x,150,-5,t,44),1.3,"sun");
          }else for(let j=0;j<(i===3?3:i+1);j++)box([x+5*j-(i===3?5:2.5*i),150,44],2.4,6,2,"ceramic");
        }
        const p=frame<0?248:274+50*frame;
        box([p,191,48],19,12,7,"brass");
        k.slide(frame<0?"写真から電圧を選ぶ":"AB*C"[frame]+" "+round(v*10)/10+" V",[p,191,52],"film",[-1,0,1,2,3].map(i=>[i<0?248:274+50*i,191,52,i<0?32:65+115*i,203]));
      }else{
        const a=(v-160)*.021;
        meter(k,341,94,44,142,(v-160)/100,"red",10);
        dial(k,341,179,35,29,a);
        for(let j=-5;j<=5;j++)rod(along(341,179,34,.42*j-PI/2,36),along(341,179,38,.42*j-PI/2,36),1.2,"ceramic");
        knob(k,"極板間の電圧を設定","preset",341,179,52,23,a,-2.1,2.1,[40,203],[440,203]);
      }
      rod([33,92,0],[33,84,0],6,"chrome");rod([33,86,0],[33,81,0],7,test?"glow":"red");
      if(!test&&(!d||frame>=0))mark("シャッターを切る",[33,81,0],"expose");
      mark(d?"V":round(v*10)/10+" V",[341,94,47]);
      mark(test?"4 枚目の油滴の写真":"シャッターは閉じています",test?[117,107-dy,9]:[117,107,58]);
    }
  });

  solid("rutherford",(k,[b,e,h,prev,energy])=>{
    const masked=k.final&&prev!=null,same=masked&&b===prev&&e===energy;
    const {rod,box,mark}=k;
    k.view(-17,17,[238,124,7],452);
    k.baseplate(239,222,424,149);
    cap(k,231,120,-37,100,22,"slate");
    k.hoop([231,120,-20],97,5,"steel");
    k.ball([231,120,0],9,"red");
    for(const [w,h]of [[12,2.4],[2.4,12]])box([231,120,9],w,h,1.5,"chalk");
    // An undeflected incoming guide and a real vertical traveller let
    // students read the impact parameter before any hit is registered.
    box([29,120,3],17,175,8,"dark");
    // The two stops are at ±79. Only the interior multiples of five
    // are full detents, just as on the planar scale.
    rule(k,[34,45,8],30,5,2,12,"ceramic",true,-15);
    for(const y of [41,199])box([29,y,8],11,2,1.6,"brass");
    box([28,120,9],12,2.2,1,"sun");
    for(const y of [34,206])rod([29,y,4],[57,y,-18],2.1,"steel");
    k.prism([[29,120-b],[46,116-b],[46,124-b]],15,2.5,"hot");
    rod([66,120,-5],[220,120,-5],.9,"steel");
    for(let j=0;j<18;j++){
      const a=tau*j/18;
      rod(along(231,120,88,a,-19),along(231,120,96,a,-19),1,"ceramic");
    }
    for(const [j,t] of [[1,-PI/2],[2,PI/4]]){
      // The outgoing asymptote is displaced from the nucleus by the
      // impact parameter. Mount each detector on that line, not a radius.
      const shift=j===1?20:-10/Math.tan(PI/8);
      const detector=r=>along(231+shift*sin(t),120-shift*cos(t),r,t,0);
      rod(detector(94),detector(113),9,"dark",13);
      rod(detector(87),detector(94),8,h&j?"glow":"brass");
    }
    rod([57,32,-18],[57,218,-18],4,"chrome");
    rod([36,120-b,0],[89,120-b,0],14,"dark",6);
    box([57,120-b,-13],19,24,20,"slate");
    const path=(b,e,preview)=>{
      const g=20/e,D=hypot(g,b);
      return steps(preview?100:200,t=>{
        const q=exp((preview?5:10)*t-5);
        return [231+(b*b-g*g)*q/(2*D)-g-D/(2*q),120-b-g*b*q/D,0];
      }).filter(([x,y])=>x>=88&&x<=(masked?344:441)&&y>=12&&y<=220);
    };
    if(masked&&!same){
      const ghost=path(prev,energy,false);
      k.path(ghost,1.8,"uv");
      if(ghost.length>6)k.arrow(ghost.at(-6),ghost.at(-1),2.2,"uv");
    }
    const curve=path(b,e,masked&&!same),color=same?"uv":"sun";
    k.path(curve,1.9,color);k.ball(curve.at(-1),4,"glow");
    if(curve.length>6)k.arrow(curve.at(-6),curve.at(-1),2.2,color);
    box([400,145,-43],114,145,62,"dark");
    // A centered trim lever adds a small correction to the vertical stage.
    rod([438,101,-5],[438,185,-5],3.5,"chrome");
    for(let j=-3;j<=3;j++)box([438,143-j*14,-8],18,1.5,5,"ceramic");
    box([438,143,-3],21,12,14,"brass");
    k.slide("入射位置の微調整",[438,143,5],"fine",[[438,101,5,415,82],[438,185,5,415,160]]);
    dialScale(k,389,113,-11,25,-1.4,1.4,2);
    dial(k,389,113,-10,21,1.4*(e-2));
    for(const [i,j]of [1,2].entries()){
      cap(k,371+36*i,203,-10,7,5,"steel");
      cap(k,371+36*i,203,-5,5,6,h&j?"glow":"rubber");
    }
    cap(k,389,174,-8,12,10,"red");
    k.slide("入射ビームのコリメーター",[62,120-b,10],"offset",[[62,41,10,54,41],[62,199,10,54,199]]);
    mark("入射時の運動エネルギー",[389,113,8],"energy");
    mark("散乱の観測",[389,174,1],"shoot");
    mark("原子核",[231,120,10]);
    k.atlas?.(1,2,3,4,0);
  });

  solid("blackbody",(k,[d,lambda,T,r,test,lo=lambda,hi=lambda])=>{
    const {box,rod,mark}=k;
    k.view(-13,14,[236,122,0],451);
    k.baseplate(238,222,432,158);
    if(!k.phase){
      // Both comparison spheres have the same physical radius. A second,
      // calibrated rail represents the observer's distance to the hot star.
      for(const [x,hot] of [[124,false],[337,true]]){
        k.stand(x,97,-24,222);
        k.ball([x,85,-24],60,hot?"chalk":"hot");
        k.ball([x,85,-24],63,"glass");
        k.hoop([x,85,-24],63,1.9,"slate",[-.22,-.24,.94]);
        for(let i=0;i<8;i++){
          const t=i*2.39996,q=53*sqrt((i+.5)/8);
          k.ball([x+q*cos(t),85+q*sin(t),-24+sqrt(3600-q*q)],i%2?2.8:1.9,hot?"ceramic":"sun");
        }
      }
      for(const z of [34,61])rod([64,206,z],[416,206,z],4,"chrome");
      for(const x of [64,416])box([x,214,47],24,16,42,"dark");
      const x=65+68*(d-1);
      const flux=16/(d*d);
      k.stand(230,98,-12,218);
      meter(k,230,82,10,82,(flux-1)/(flux+1));
      // Matched apertures integrate the two fluxes on the same gain.
      // Each luminous semicircle has area proportional to its flux.
      cap(k,230,134,0,25,26,"slate");
      cap(k,230,134,14,21,4,"rubber");
      for(const [v,s,c]of [[1,-1,"sun"],[flux,1,"ray"]]){
        const r=19*sqrt(v/max(1,flux));
        k.prism(steps(18,t=>[230+s*(1+r*sin(PI*t)),134-r*cos(PI*t)]),17,2,c);
      }
      rule(k,[65,209,67],20,17,4,9);
      box([x,202,47],30,13,48,"brass");
      rod([x,202,47],[x,175,47],4,"chrome");
      rod([x-20,176,47],[x+22,176,47],11,"steel",17);
      rod([x+21,176,47],[x+25,176,47],14,"glass");
      rod([x-31,176,47],[x-19,176,47],7,"dark");
      k.prism([[x-5,193],[x+5,193],[x,204]],72,2,"hot");
      k.slide("観測距離を変える台車",[x,184,52],lo===-1?"baseline":"distance",[[65,184,52,65,187],[405,184,52,405,187]]);
      mark("3000 K",[124,85,35]);mark("6000 K",[337,85,35]);
      return;
    }
    if(!k.final){
      // A scanning spectrograph with a fixed disperser and a moving slit.
      // Only the wavelength currently sampled has a detector needle.
      for(const x of [46,435])k.stand(x,48,-29,222);
      rod([46,49,-29],[435,49,-29],3,"steel");
      rod([58,76,-15],[139,76,-15],19,"dark",13);
      rod([139,76,-15],[146,76,-15],11,"glass");
      rod([89,76,-15],[89,49,-29],4,"chrome");
      k.prism([[177,51],[237,51],[199,100]],-15,41,"glass");
      rod([204,49,-29],[204,57,-20],4,"brass");
      rod([146,76,-15],[199,76,-15],2.5,"chalk");
      const mid=clamp(lambda,390,1290),x=48+.4*(mid-360);
      const lightAt=nm=>{
        const q=724.5/nm;
        return q**5*Math.expm1(4.965114)/Math.expm1(4.965114*q);
      };
      const short=lightAt(mid-30),long=lightAt(mid+30);
      const spectrum=["violet","blue","ray","mint","sun","hot","laser"];
      for(let j=0;j<spectrum.length;j++){
        const target=56+j*24;
        rod([199,76,-15],[target,163,26],1.65,spectrum[j]);
        box([target,164,26],22,3,8,spectrum[j]);
      }
      // Wavelengths beyond red remain invisible. The detector still responds.
      box([241,169,25],402,8,17,"dark");
      rule(k,[48,179,35],24,16,3,10);
      for(const a of [52,424])box([a,197,22],18,49,21,"steel");
      rod([48,191,30],[432,191,30],5,"chrome");
      box([x,185,40],34,28,18,"brass");
      for(const s of [-1,1]){
        for(const d of [-1,1])box([x+12*s+5*d,159,29],7,27,13,"dark");
        k.ball([x+12*s,165,31],2.9,"glass");
        box([x+12*s,175,49],8,4,2,s<0?"ray":"laser");
      }
      if(hi>lo)rod([48+.4*(lo-360),197,36],[48+.4*(hi-360),197,36],2.3,"violet");
      box([357,89,-38],136,108,24,"slate");
      meter(k,357,86,-20,117,5*(long-short),"red",10);
      for(const [y,signal,c]of [[126,short,"ray"],[136,long,"laser"]]){
        box([357,y,-23],112,9,3,"dark");
        box([303+54*signal,y,-20],108*signal,4,2,c);
      }
      k.slide("二つのスリットで測光",[x,185,49],"bands",[[60,185,49,60,184],[420,185,49,420,184]]);
      mark("分光プリズム",[202,66,6]);
      mark("スペクトルの信号",[357,85,-13]);
      return;
    }
    // A model iris and a separate parallax rail. The two sets of points
    // use the same angular scale as the flat view.
    const seasonal=k.prior[1]?.[0]===4;
    const step=seasonal?7:8,size=seasonal?76:90;
    const radius=step*r,light=T<=3000?"hot":T<=4000?"sun":T<=5500?"ceramic":T<=6500?"chalk":"ray";
    const cx=132,cy=seasonal?87:106;
    for(const x of [92,172])k.stand(x,142,-18,222);
    cap(k,cx,cy,-12,size,54,"dark");
    cap(k,cx,cy,15,radius,4,light);
    k.hoop([cx,cy,17],size-2,4.4,"chrome");
    for(let j=0;j<12;j++){
      const a=j*tau/12,b=a+tau/12;
      const blade=[[radius,a],[size-4,a+.38],[size-4,b+.38],[radius,b]];
      k.prism(blade.map(([r,t])=>along(cx,cy,r,t).slice(0,2)),19,3,j%2?"slate":"steel");
    }
    k.hoop([cx,cy,21],radius,1.8,"brass");
    const edge=[cx+radius,cy,24];k.ball(edge,6,"hot");
    for(let j=1;j<=10;j++)box([cx+step*j,cy+10,25],1.8,j%2?4:7,1.5,"brass");
    k.slide("模型星の半径を変える絞り",edge,"iris",seasonal?
      [[cx+7,cy,24,113,85],[cx+70,cy,24,167,85]]:
      [[cx+8,cy,24,115,109],[cx+80,cy,24,187,109]]);
    if(seasonal){
      const pos=42+36*(d-1);
      box([132,196,42],204,48,23,"slate");
      box([132,184,54],194,19,3,"dark");
      for(const sign of [-1,1]){
        cap(k,132+44*sign,184,57,4.8,4,"violet");
        k.hoop([132+88*sign/d,184,60],7,1.7,abs(1/d-.5)<=.03?"mint":"sun");
      }
      rod([132,178,57],[132,190,57],.9,"steel");
      rod([42,206,56],[222,206,56],3,"chrome");
      rule(k,[42,213,55],20,9,4,6);
      box([pos,206,60],13,14,11,"brass");
      k.prism([[pos-4,211],[pos+4,211],[pos,216]],66,2,"hot");
      k.slide("視差による測距スライダー",[pos,206,67],"parallax",[[42,206,67,27,215],[222,206,67,187,215]]);
    }
    box([342,131,-12],179,178,100,"dark");
    const flux=(r/8)**2*(T/3000)**4/(d*d);
    meter(k,342,103,43,152,test?Math.log2(flux/(4/9))/8:null,"red");
    const a=(T-5000)/1250;
    dial(k,318,181,41,23,a);
    for(let j=-5;j<=5;j++)rod(along(318,181,30,.4*j-PI/2,43),along(318,181,35,.4*j-PI/2,43),1.5,"ceramic");
    knob(k,"模型星の表面温度","heater",318,181,58,18,a,-2,2,[239,194],[449,194]);
    cap(k,396,182,43,14,7,"slate");cap(k,396,182,48,10,8,test?"glow":"hot");
    mark("露光して比較",[396,182,53],"expose");
    mark("フラックスの差を示す針",[342,104,46]);
  });

  solid("radiation-shielding",(k,[a,b,g,profile,mask=0])=>{
    const {rod,box,mark}=k;
    const bridge=k.final&&(profile==null||profile===2);
    const src=[[8,12,16,32,48,64,48,28],[36,64,56,40,24,16,12,8]];
    const flux=(j,z)=>profile||g===3?src[z<0?0:1][j]:32;
    k.view(23,k.final?41:31,[237,138,4],443);k.baseplate(237,217,421,152);
    for(const [x,t,c,key] of [[145,a,"blue","wedgeA"],[274,b,"hot","wedgeB"]]){
      const y=116-17*t;
      // Both beams are at the same height but separated in depth. Raising
      // the prism adds exactly the same thickness to each optical path.
      const wedge=(s,e)=>k.prism([[x,y],[x-33,y+68],[x+33,y+68]],(s+e)/2,e-s,c==="blue"?"water":"glass");
      if(k.final){
        const j=key==="wedgeA"?3:g;
        for(const z of [-26,26]){
          const gap=z+(j-3.5)*5;
          wedge(z-23,gap-2.4);wedge(gap+2.4,z+23);
          for(const u of [-2.4,2.4])k.path([[x-33,y+68,gap+u],[x,y,gap+u],[x+33,y+68,gap+u]],.95,"chalk");
        }
        if(key==="wedgeB"){
          const p=(j-3.5)*16;
          rod([307,54,-56],[307,54,56],2,"chrome");
          for(let z=-56;z<=56;z+=16)rod([305,54,z],[310,54,z],1.6,"brass");
          for(const side of [-26,26])rod([307,54,p],[274,y,side+(j-3.5)*5],1.3,"ceramic");
          k.ball([307,54,p],5,"hot");
          k.slide("B の継ぎ目を光路に合わせる",[307,54,p],bridge?"balanceSeam":"windowB",[[307,54,-56,217,29],[307,54,56,217,148]]);
        }
      }else wedge(-49.5,49.5);
      for(const z of [-50,50])k.path([[x,y,z],[x-33,y+68,z],[x+33,y+68,z],[x,y,z]],1.75,c);
      rod([x,y,-50],[x,y,50],2,c);
      // A front sight spans the actual illuminated chord. At zero
      // insertion the two ends coincide and the beam grazes the apex.
      const reach=33*t/4;
      if(t>0){
        rod([x-reach,116,52],[x+reach,116,52],2.3,"dark");
        rod([x-reach,116,54],[x+reach,116,54],1.4,"chalk");
      }
      for(const d of t?[-1,1]:[0])cap(k,x+d*reach,116,55,3.3,4,c);
      // Graduation marks remain outside the paths of both beams.
      rod([x,216,-56],[x,35,-56],4,"chrome");
      // Only the outside edges carry weight. Even at full insertion
      // the two runners stay clear of all sixteen incident ray centres.
      for(const side of [-1,1])box([x,y+69,side*48],66,3,3.5,"slate");
      box([x,y+74,0],74,7,119,"slate");
      box([x,y+74,63],21,15,14,c);
      for(let j=0;j<8;j++)rod([x-j*4.125,y+8.5*j,50],[x+5-j*4.125,y+8.5*j,50],.9,"ceramic");
      const u=key==="wedgeA"?40:280;
      k.slide(key==="wedgeA"?"A":"B",[x,y+74,67],key,[[x,190,67,u,191],[x,122,67,u+160,191]]);
    }
    for(const [z,c,one,two] of [[-26,"ray",a,2*b],[26,"sun",2*a,b]]){
      rod([40,116,z],[74,116,z],17,"dark",10);
      rod([56,216,z],[56,127,z],6,"steel");
      const count=k.final?8:1;
      for(let j=0;j<count;j++){
        const h=z+5*(j-(count-1)/2),w=k.final?2.1*sqrt(flux(j,z)/64):4.7;
        const tA=k.final&&j===3?0:one,tB=k.final&&j===g?0:two;
        rod([74,116,h],[145,116,h],w,c);
        rod([145,116,h],[274,116,h],max(.24,w*2**(-tA/2)),c);
        rod([274,116,h],[373,116,h],max(.24,w*2**(-(tA+tB)/2)),c);
      }
      if(k.final){
        for(const x of [74,365])box([x,116,z],6,10,41,"slate");
        // The incident profile on the source collimator shows the count
        // in every lane, aligned with the two moving seams.
        for(let j=0;j<8;j++){
          const h=.45*flux(j,z);
          box([74,111-h/2,z+5*(j-3.5)],4,h,3.2,c);
        }
      }
      rod([365,116,z],[391,116,z],15,"slate",19);
      rod([365,116,z],[368,116,z],10,c);
    }
    box([403,141,0],36,150,99,"dark");
    for(const [y,p,q,c] of [[104,a,2*b,"ray"],[166,2*a,b,"sun"]]){
      const A=2**-p,B=2**-q;
      const z=c==="ray"?-26:26;
      let transmission=k.final?0:A*B;
      let difference=0;
      if(k.final)for(let j=0;j<8;j++){
        const n=flux(j,z)*(j===3?1:A)*(j===g?1:B);
        transmission+=n/256;
        difference+=n*((mask>>(j>>1))&1?1:-1)*(j%2?-1:1);
      }
      cap(k,403,y,52,10,8,"rubber");cap(k,403,y,58,9*sqrt(transmission),6,c);
      // The magnified strip is linear up to 64 counts. The full-range
      // circular detector above it remains proportional in area.
      const n=min(64,256*transmission),limit=c==="ray"?27:28;
      box([403,y+19,52],30,9,4,"rubber");
      if(bridge){
        // The two disks report total flux. The strips below them are
        // signed bridge outputs on different, centre-zero scales.
        const scale=c==="ray"?40:2,dx=13*clamp(difference/scale,-1,1);
        if(abs(dx)>.001)box([403+dx/2,y+19,55],abs(dx),6,2,c);
        box([403,y+19,57],1,11,1,"steel");
        for(const t of c==="ray"?[22]:[-1,1])box([403+13*t/scale,y+19,57],1.3,12,1,"ceramic");
      }else{
        box([390+13*n/64,y+19,55],26*n/64,6,2,c);
        if(k.final)box([390+26*limit/64,y+19,57],1.6,11,1,"ceramic");
      }
    }
    mark("2 チャンネルの検出器",[391,116,28]);
    if(bridge||k.atlas){
      const bank=[148,200,76];
      box(bank,216,31,31,"dark");
      box([148,200,92],210,26,2,"slate");
      for(let i=0;i<4;i++){
        const x=67+54*i,s=mask>>i&1?1:-1;
        const tip=[x+10*s,187,104];
        cap(k,x,200,95,10,5,"rubber");
        rod([x,200,96],tip,2.8,"chrome");
        k.ball(tip,6,s>0?"blue":"hot");
        for(const dir of [-1,1]){
          const px=x+dir*19;
          box([px,201,94],7,1.8,2,"chalk");
          if(dir>0)box([px,201,94],1.8,7,2,"chalk");
        }
        if(bridge)mark([1,3,5,7][i]+" / "+[2,4,6,8][i],tip,"invert"+(i+1));
      }
      k.atlas?.(0,1,2,["4 組の極性切替器",[148,200,98]]);
    }
  });

  solid("cathode-ray-em",(k,[j,m,r,h,strong,lift=0,saved=0])=>{
    const paired=k.final&&m&&strong!=null;
    const {box,rod,mark}=k;
    k.view(-18,13,[233,127,3],449);k.baseplate(230,224,428,140);
    const origin=m?48+7.2*lift:90;
    box([209,119,-39],273,201,23,"slate");
    for(let n=0;n<5;n++)for(let q=0;q<3;q++)field(k,114+47*n,53+67*q,-23,-1);
    rod([31,origin,0],[m?126:87,origin,0],13,"dark",6);
    rod([53,219,0],[53,origin+10,0],4,"steel");
    box([396,142,-16],78,157,91,"dark");
    if(!paired){
      dialScale(k,396,111,30,25,-2,2,k.phase?10:15);
      dial(k,396,111,32,22,k.phase?2*(j-9):4*j/15-2);
    }
    if(m){
      const radius=strong?57.6:72,center=origin+radius;
      const p=t=>along(128,center,radius,PI*(t-.5),0);
      if(paired){
        const rx=128+14.4*r,Bm=strong?1.25:1,shared=abs(center-120)<2.88,aligned=shared&&abs(r-radius/14.4)<.2;
        // The selector now changes B. Its two detents replace the voltage
        // dial beneath the Br comparison strips. Follow the moving grip.
        const switchX=strong?411:381;
        box([396,113,31.5],65,33,5,"steel");
        box([396,113,34.5],58,24,3,"rubber");
        box([switchX,113,40],25,22,10,strong?"ray":"steel");
        for(const dx of [-6,0,6])box([switchX+dx,113,46],2,12,2,"rubber");
        for(const x of [381,408,414])box([x,91,30.5],2.8,7,2,"ceramic");
        mark("偏向磁場を切り替える",[switchX,113,47],"field");
        rod([86,120,2],[128,120,2],1,"brass");
        rod([128,120,0],[128,120,11],1,"steel");
        k.hoop([96,120,2],5.2,1.1,"sun");
        rod([86,center,2],[106,center,2],1.6,"glow");
        rod([106,center,2],[128,center,2],.9,"glow");
        k.ball([96,center,2],3.1,"glow");
        k.ball([128,center,0],3,"glow");
        rod([128,center,0],[128+radius,center,0],1.05,"glow");
        rod([rx,120,0],[rx,120,12],.85,"hot");
        if(abs(center-120)>.5){
          rod([96,120,2],[96,center,2],1.2,"glow");
          rod([rx,120,0],[rx,center,0],.95,"sun");
          k.ball([rx,center,0],2.6,"sun");
        }
        box([396,71,30.5],56,4.5,2,"slate");
        if(saved)box([382,71,32],28,3.6,2.4,"uv");
        box([396,79,30.5],56,4.5,2,"slate");
        if(strong&&aligned){
          const w=clamp(5.6*Bm*r,0,56);
          box([368+w/2,79,32],w,3.6,2.4,"glow");
        }
        if(strong){
          if(saved)k.path(steps(65,t=>along(128,120,72,PI*(t-.5),-3)),1.55,"uv");
          rod([31,43,-12],[31,113,-12],4,"chrome");
          rule(k,[44,48,-9],8,7.2,2,10,"slate",true);
          k.slide("電子銃の高さ",[31,origin,13],"gun",[[31,48,13,26,48],[31,105.6,13,26,105.6]]);
        }
      }
      k.path(steps(65,p),2,"glow");k.ball(p(1),5,"glow");
      box([128+7.2*r,120,8],14.4*r,12,7,"brass");
      for(let i=0;i<=2*r;i++)box([128+7.2*i,116,13],1,i%2?4:9,2,"dark");
      k.ball([128,120,11],4,"ceramic");
      box([128+14.4*r,120,12],3.2,21,5,"hot");
      rod([128,55,-4],[128,185,-4],1.1,"steel");
      k.slide("曲率半径の定規",[128+14.4*r,120,12],"ruler",[[156.8,120,12,156.8,120],[257.6,120,12,257.6,120]]);
    }else{
      for(const [y,c] of [[25,"red"],[155,"blue"]]){
        box([212,y,0],231,6,69,j?c:"steel");
        for(const x of [119,298])rod([x,y,-29],[x,y,0],7,"steel");
        if(j)for(const x of [135,212,289]){
          box([x,y,36],12,2,2,"chalk");
          if(y===25)box([x,y,36],2,10,2,"chalk");
        }
      }
      // The reference line is the incoming beam height. The second
      // range enlarges the vertical displacement sevenfold.
      const gain=k.phase?7:1,end=z=>90-gain*6*(z-8.8);
      box([332,90,-8],15,123,9,"dark");
      const stops=k.phase?8:9;
      const step=k.phase?7:6;
      rule(k,[346,90-stops*step,-2],2*stops,step,3,11,"steel",true,-stops);
      box([341,90,0],11,2,2,"sun");
      rod([94,90,-8],[332,90,-8],.9,"steel");
      k.path(steps(52,t=>[88+244*t,90+(end(j)-90)*t*t,0]),1.7,"glow");
      k.ball([332,end(j),0],3.2,"glow");
      // At the entrance v points right and B into the screen. For an
      // electron, qE points up and q(v × B) down. Use a common force scale.
      const originForce=[98,90,4];
      if(j)k.arrow(originForce,[98,90-3*j,4],1.95,"hot");
      k.arrow(originForce,[98,90+3*8.8,4],1.95,"ray");
      k.ball(originForce,3,"glow");
      for(const [z] of k.prior){
        k.ball([319,end(z),0],3.4,"ray");
        rod([319,end(z),0],[331,end(z),0],.8,"ray");
      }
      if(h)k.hoop([332,end(j),0],6,1.5,"sun");
      cap(k,383,171,31,9,10,h?"mint":"slate");
      knob(k,"偏向電場","plates",396,111,49,20,k.phase?2*(j-9):4*j/15-2,-2,2,[90,204],[390,204]);mark("ビームの印",[383,171,39],"mark");
    }
    const p=[408,m?185:158,53];
    rod([408,171,31],p,5,"chrome");k.ball(p,7,"red");
    mark("電場スイッチ",p,k.final&&!m?"quench":"off");
  });

  solid("spectroscopy",(k,[m,d,zero])=>{
    const drift=k.final&&zero!=null;
    const {rod,box,mark}=k,refs=[[410,434,486,656],[405,436,546,578],[447,502,588,668]];
    k.view(18,17,[241,126,1],467);k.baseplate(241,218,441,133);
    const target=[...refs[0],...refs[2]].map(h=>h*(k.final?204:200)-(drift?800:0));
    const sample=refs.flatMap((z,i)=>m&(1<<i)?z:[]).map(h=>k.final?h*(200+d)+(drift?200*zero:0):200*(h+d-6));
    for(const [j,hue] of ["uv","ray","hot"].entries()){
      const x=54+41*j;
      for(const y of [65,178])rod([x,y-13,0],[x,y+13,0],15,"slate");
      rod([x,53,0],[x,35,0],5,"brass");rod([x,186,0],[x,218,0],15,"dark");
      rod([x,78,0],[x,165,0],12,"glass");
      for(const d of [-1,1])rod([x+d*11.6,78,0],[x+d*11.6,165,0],1.6,"slate");
      for(const y of [79,164])k.hoop([x,y,0],12,1.7,"steel",Y);
      rod([x,78,0],[x,165,0],5,m&(1<<j)?hue:"slate");
      cap(k,x,195,16,8,6,m&(1<<j)?hue:"steel");
      mark(["H","Hg","He"][j],[x,195,20],"lamp"+j);
    }
    rod([54,35,0],[134,35,0],4,"chrome");
    box([305,130,-14],270,171,97,"dark");
    for(const [y,list,other] of [[90,target,sample],[154,sample,target]]){
      box([296,y,37],230,54,6,"rubber");
      for(const q of list){
        const h=q/200,x=192+.7*(h-400);
        box([x,y,42],2.6,44,3,h<450?"uv":h<505?"ray":h<565?"glow":h<630?"sun":"laser");
        if(!other.includes(q))k.ball([x,y+(y<100?-26:26),43],2.8,y<100?"sun":"laser");
      }
    }
    // A shared wavelength scale sits between the two detector strips.
    // A short bridge only joins lines that coincide at full precision.
    rule(k,[192,126,37],15,14,5,8,"steel");
    for(const q of sample)if(target.includes(q))box([192+.7*(q/200-400),122,42],2.2,17,2,"glow");
    for(let i=0;i<8;i++)box([208+23*i,44,-9],11,1,49,"rubber");
    if(drift){
      for(const [origin,lambda,c]of [[222,410,"uv"],[347,656,"laser"]]){
        const blue=lambda===410,x=blue?241:366;
        box([x,199,39],118,31,7,"dark");
        const ref=origin+1.8*(lambda*.02-4),live=origin+1.8*(lambda*d/200+zero);
        box([ref,188,44],2.3,7,4,"sun");
        if(m&1)box([live,196,44],2.3,8,4,abs(live-ref)<1e-6?"glow":c);
        rod([x-47,207,46],[x+47,207,46],2,"chrome");
        const fraction=blue?(zero+8)/16:(d+4)/12,u=x-47+94*fraction;
        box([u,207,51],10,13,8,"brass");
        k.slide(blue?"一律のずれ δ":"波長の伸縮率",[u,207,56],blue?"datum":"edge",
          [[x-47,207,56,blue?68:287,220],[x+47,207,56,blue?212:443,220]]);
      }
    }else if(k.final){
      for(const [origin,lambda,c] of [[229,410,"uv"],[342,656,"laser"]]){
        const q=7*lambda/656,current=origin+d*q;
        box([origin+14,200,39],108,26,7,"dark");
        for(let i=-4;i<=8;i++)box([origin+7*i,201,43],1,6,2,"steel");
        if(m&1){
          box([origin+4*q,191,44],2.2,7,3,d===4?"glow":"sun");
          box([current,204,45],3,14,4,c);
        }
        if(lambda===656){
          box([current,202,50],9,17,9,"brass");
          k.slide("赤側のスペクトル定規",[current,202,55],"edge",[[314,202,55,287,210],[398,202,55,443,210]]);
        }
      }
    }else{
      dialScale(k,414,192,35,18,-2,2,10);
      dial(k,414,192,35,16,d*.2);
      knob(k,"波長補正","calibrate",414,192,52,15,d*.2,-2,2,[140,207],[340,207]);
    }
  });

  solid("solar-cell",(k,[r,a,b,c,hour,day])=>{
    const {box,rod,mark}=k;
    k.view(-18,k.final?16:23,[236,k.final?136:129,k.final?21:1],k.final?486:453);
    // One panel string at three times, with a second preset for midday. The bypass is a real
    // conductor around the selected module, never a matching hint.
    k.baseplate(239,220,425,k.final?252:158,k.final?39:0);
    let sum=0;
    const links=[a,b,c],powers=[];
    for(const [j,shadow] of [1,0,3].entries()){
      const y=60+j*59,z=-39+j*42,bridge=links[j],limit=shadow&&bridge!==shadow?1:3;
      const R=day&&j===1?day:r,i=min(limit,(bridge?15:20)/R);
      powers.push(i*i*R);sum+=(j===1?3:1)*i*i*R;
      box([178,y,z],270,51,11,"steel",0,0,-.23);
      for(let n=1;n<=4;n++){
        const x=18+n*63;
        box([x,y,z+7],58,47,6,n===shadow?"rubber":"blue",0,0,-.23);
        for(let t=-1;t<=1;t++)rod([x+14*t,y-21,z+6],[x+14*t,y+21,z+16],.65,"ceramic");
        if(n===shadow)box([x,y,z+9],57,44,5,"smoke",0,0,-.23);
      }
      const x=bridge?18+bridge*63:53;
      if(bridge)k.path([[x-30,y,z+8],[x-30,y-18,z+22],[x+30,y-18,z+22],[x+30,y,z+8]],3,"sun");
      const pin=[x,y-18,z+22];
      box(pin,13,10,10,"brass");
      if(k.final)k.slide(["朝の迂回","昼の迂回","夕方の迂回"][j],pin,"bridge"+j,
        [0,1,2,3,4].map(n=>[n?18+n*63:53,y-18,z+22,74+n*66,24+j*47]));
    }
    for(const x of [67,282]){
      rod([x,217,-64],[x,47,-64],5,"steel");
      rod([x,51,-65],[x,181,37],4,"slate");
    }
    box([384,144,3],106,146,83,"dark");
    if(day){
      // Both presets are on the same regulator. The upper strip is
      // calibrated for 300 Wh. The three array meters still show power.
      box([384,79,47],88,9,2,"rubber");
      box([342+42*sum/300,79,49],84*sum/300,5,1.7,"glow");
      box([398,79,50],1.6,10,1.4,"chalk");
    }else{
      meter(k,384,111,47,88,sum/150-1,"red",10);
      dialScale(k,384,177,45,24,-2.2,2.2,11);
    }
    // The three module powers use a common 60 W range. The upper
    // integrator still weights the midday sample by three hours.
    powers.forEach((p,j)=>{
      const y=60+j*59,z=-39+j*42;
      box([316,y,z+8],11,49,8,"dark");
      box([316,y+21-21*p/60,z+14],6,42*p/60,3,"glow");
      box([316,y-7,z+16],11,1.6,1,"ceramic");
    });
    if(!day)dial(k,384,177,46,20,(r-6.5)*.4);
    if(!k.final){
      mark("朝の影",[81,60,-26]);
      mark("正午の直列パネル",[207,119,17]);
      mark("夕方の影",[207,178,58]);
    }
    for(let j=0;j<3;j++)cable(k,[313,65+59*j,-39+42*j],[335,115+30*j,13],"rubber",10,5);
    const h=k.final?157:207;
    if(day){
      for(let j=0;j<2;j++){
        const y=j?112:177,set=j?day:r,theta=q=>4.4*((q-1)/23-.5);
        const p=q=>[384+18*sin(theta(q)),y-18*cos(theta(q)),63];
        dialScale(k,384,y,45,24,-2.2,2.2,23);
        dial(k,384,y,46,20,theta(set),j?"brass":"blue");
        const label=j?"R₂ "+day+" Ω":k.atlas?"共通の負荷":"R₁ "+r+" Ω";
        k.slide(label,p(set),j?"noon":"dawn",steps(23,(_,i)=>{
          const q=i+1,power=min((j?9:1)*q,400/q);
          return [...p(q),47+240*j+7*i,k.final?157:219-power*(j?.7:2)];
        }));
      }
      k.atlas?.(0,1,2,3);
    }else knob(k,"共通の負荷","load",384,177,63,18,(r-6.5)*.4,-2.2,2.2,[77,h],[385,h]);
    if(k.final){
      // The carriage spans four quarter-hour intervals exactly.
      box([238,202,133],361,35,44,"dark");
      let stock=10;
      const [am,mid,pm]=powers;
      for(const [j,p] of [am,mid,mid,mid,pm].entries()){
        const x=95+72*j;
        let lack=false;
        for(let i=0;i<4;i++){
          const t=j+i/4,next=stock+(p-40-(hour<=t&&t<hour+1?20:0))/4;
          if(next<0)lack=true;
          stock=clamp(next,0,15);
          const u=68+72*j+18*i;
          box([u,186,155],11,13,2,"slate");
          if(stock)box([u,192-stock*.4,157],10,stock*.8,1.8,next>15?"ray":"glow");
          if(next<0)box([u,186,157],9,10,2,"laser");
        }
        for(let i=0;i<4;i++){
          const t=j+i/4;
          box([68+72*j+18*i,196,157],13,3,1,hour<=t&&t<hour+1?"sun":"rubber");
        }
        box([x,205,156],65,10,4,"rubber");
        if(stock>0)box([x-30+2*stock,205,159],4*stock,6,3,"glow");
        if(lack)box([x,205,159],10,6,3,"laser");
      }
      rod([59,218,156],[419,218,156],3,"chrome");
      const p=[95+72*hour,218,162];
      box(p,72,10,9,"brass");
      for(const t of [-27,-9,9,27])box([p[0]+t,218,167],13,5,2,"sun");
      k.slide("1 時間の送信枠",[p[0],218,168],"airtime",[[95,218,168,54,223],[383,218,168,426,223]]);
      rod([410,73,9],[427,18,9],1.8,"chrome");
      k.ball([427,18,9],4,"brass");
    }
  });

  solid("geiger-statistics",(k,state)=>{
    const [j,h]=state;
    const {heights,bins,width,n}=kit.studio.labs.get("geiger-statistics").profile(state);
    const old=state.length===21,predict=k.final&&!old,bound=state[21];
    const {rod,box,mark}=k;
    k.view(-17,16,[237,129,4],447);k.baseplate(239,220,428,154);
    // Both displays use the same local axes as the measuring surface.
    for(const [x,c] of [[77,"mint"],[158,"brass"]]){
      rod([x,214,0],[x,183,0],30,"slate");
      rod([x,183,0],[x,178,0],21,c);
      k.stand(x,63,-39,215);rod([x,65,-39],[x,65,0],5,"chrome");
      rod([x,65,0],[x,147,0],17,"steel");
      rod([x,144,0],[x,161,0],17,"dark",20);
      for(let l=0;l<3;l++)k.hoop([x,88+9*l,0],17,2,"rubber",Y);
      cable(k,[x,66,0],[253,73,-20],c,-39,8);
    }
    box([316,139,-17],213,154,115,"slate");
    box([272,111,43],104,80,6,"rubber");
    box([370,111,43],81,80,6,"rubber");
    for(let t=0;t<=4;t++)rod([227,79+16*t,47],[317,79+16*t,47],.6,t===4?"steel":"slate");
    const p=t=>[237+35*t,143-64*heights[t],49];
    for(let t=0;t<3;t++){
      if(heights[t]==null){
        if(j+t>1&&j+t<21)k.hoop([237+35*t,111,49],5,1.4,"steel");
        continue;
      }
      if(t&&heights[t-1]!=null)rod(p(t-1),p(t),1.3,"mint");
      k.ball(p(t),t===1?4.4:3.4,t===1?"sun":"glow");
    }
    rod([335,143,47],[405,143,47],.8,"steel");
    for(let t=1;t<=3;t++)box([370,143-t*16,46.7],70,1.25,1,"slate");
    // Register zero at both ends of the middle bin, never behind the
    // sample bars. A tall centre bin must not erase its reference.
    if(n)for(const y of [77,145])box([370,y,52],7,3,2,"brass");
    for(let t=0;t<=12;t+=3)box([340+5*t,147,47],1.8,5,1,"steel");
    const peak=max(1,...bins);
    bins.forEach((count,t)=>{
      const height=count*60/peak;
      if(height)box([340+5*t,143-height/2,49],4,height,2,"glow");
    });
    const x=233+7*j;
    // Each detent transfers half a second between sample and background.
    // The three graticule positions above denote the local comparison.
    if(predict){
      if(bound>=0){
        const d=2.5*bound/width;
        for(const z of new Set([370-d,370+d]))rod([z,79,52],[z,143,52],1,"sun");
        if(d>0)rod([370-d,79,52],[370+d,79,52],1,"sun");
      }
      box([303,184,45],149,55,5,"dark");
      for(let i=1;i<=19;i++)box([233+7*i,184,48],1,42,1,"slate");
      for(let i=0;i<=8;i+=2){
        const y=204-5*i;
        box([303,y,48],128,1,1,"steel");
        box([232,y,48],i%4?4:8,1.6,1.5,"chalk");
      }
      const y=204-5*Math.max(0,bound);
      box([x,184,50],1.8,42,2,"glow");
      if(bound>=0)box([303,y,50],128,1.8,2,"sun");
      k.hoop([x,y,54],5,1.8,"ceramic");
      cap(k,x,y,50,3,5,bound>=0?"brass":"mint");
      k.pad("配分と上限を選ぶ",[x,y,55],"bracket",face(240,164,366,204,55,78,178,402,226));
    }else{
      box([303,177,45],149,17,5,"dark");
      rule(k,[233,194,48],20,7,2,9);
      box([233+3.5*j,177,50],7*j,9,4,"mint");box([x+(20-j)*3.5,177,50],7*(20-j),9,4,"brass");
      box([x,177,56],7,28,10,"ceramic");
      k.slide("計時の境界",[x,177,61],"split",[[240,177,61,78,193],[366,177,61,402,193]]);
    }
    for(let i=1;i<20;i++)if(h&(1<<i))cap(k,233+7*i,155,47,2,2,"glow");
    cap(k,396,177,44,16,6,"steel");
    cap(k,396,177,48,12,12,n?"mint":"red");
    k.prism([[392,173],[392,181],[402,177]],55,1.5,"chalk");
    mark("計数ボタン",[396,177,55],old||predict?"sample":"baseline");
    if(predict){
      box([303,48,29],169,24,26,"slate");
      rod([240,48,46],[366,48,46],2.5,"chrome");
      for(let t=1;t<=19;t++)cap(k,233+7*t,42,44,2,3,h&(1<<t)?"glow":"rubber");
      box([x,48,52],11,18,10,"brass");
      box([x,48,58],2,15,2,"rubber");
      k.slide("連続測定レバー",[x,48,58],"scan",[[240,48,58,78,158],[366,48,58,402,158]]);
    }
    mark("試料と背景",[77,176,10]);mark("背景の測定",[158,176,10]);
  });

  solid("atom-structure",(k,[p,n,e,count,slot])=>{
    const {rod,box,mark}=k,total=p+n;
    k.view(18,15,[228,127,0],460);k.baseplate(237,220,427,157);
    // A counting model. Nucleons occupy a compact lattice; the electron
    // hoops represent shell populations, not measured particle trajectories.
    const cells=[];
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let l=-2;l<=2;l++)
      if((i+j+l)%2===0)cells.push([i,j,l]);
    cells.sort((a,b)=>hypot(...a)-hypot(...b));
    for(let j=0;j<total;j++){
      const [u,v,w]=cells[j];
      k.ball([150+11*u,112+11*v,11*w],8.3,(j*p)%total<p?"red":"steel");
    }
    for(const [j,r] of [47,71,96].entries()){
      const theta=[.7,-.5,.12][j],normal=[0,sin(theta),cos(theta)];
      k.hoop([150,112,0],r,2.1,"steel",normal);
      const q=min([2,8,6][j],max(0,e-[0,2,10][j]));
      for(let h=0;h<q;h++){
        const t=tau*h/q+j*.81;
        k.ball([150+r*cos(t),112+r*sin(t)*cos(theta),-r*sin(t)*sin(theta)],5.8,"ray");
      }
    }
    rod([150,220,0],[150,138,0],3,"glass");rod([150,219,0],[150,208,0],24,"slate");
    // The movable intersection is mounted on a calibrated Z/N lattice.
    // A sloping isobar guide and a horizontal isotope guide cross there.
    const X=q=>292+15*(q-7),Y=q=>156-13*(q-7);
    const lo=max(7,total-16),hi=min(16,total-7);
    box([359,120,-19],167,198,63,"slate");
    box([359,97,13],152,133,6,"dark");
    for(let i=7;i<=16;i++){
      rod([X(i),Y(7),18],[X(i),Y(16),18],.68,"steel");
      rod([X(7),Y(i),18],[X(16),Y(i),18],.68,"steel");
    }
    rod([X(7),Y(p),19],[X(16),Y(p),19],1.3,"red");
    rod([X(n),Y(7),19],[X(n),Y(16),19],.9,"steel");
    if(lo<hi)rod([X(lo),Y(total-lo),21],[X(hi),Y(total-hi),21],1.45,"sun");
    if(k.final)k.hoop([X(13),Y(11),24],4,1.25,"violet");
    const saved=slot==null&&count===2?3:count;
    for(let j=0;j<2;j++)if(saved&(1<<j))box([X(12+j),Y(12),23],9,9,5,"glow");
    cap(k,X(n),Y(p),26,7,10,"brass");
    k.pad("核図表・陽子と中性子",[X(n),Y(p),31],"nuclide",face(X(7),Y(16),X(16),Y(7),31,288,19,450,154));
    rod([292,189,17],[427,189,17],2,"chrome");
    for(let v=7;v<=16;v++)k.ball([X(v),189,17],4.7,v<=e?"ray":"rubber");
    cap(k,X(e),189,23,8,9,"blue");k.hoop([X(e),189,29],7,1.6,"brass");
    // Compare protons and electrons on a common number line.
    // The residual length is |q/e|, with the gold tooth at Z.
    box([359.5,172,15],145,9,4,"dark");
    if(p!==e)rod([X(p),172,19],[X(e),172,19],2.2,p>e?"laser":"ray");
    box([X(p),172,21],3,13,4,"brass");
    k.slide("電子の数",[X(e),189,29],"e",[[292,189,29,288,216],[427,189,29,450,216]]);
    if(k.final){
      // Assign a model to a nominal A/z reading. A miss never erases
      // an earlier, correctly matched isotope.
      const q=p-e;
      box([150,211,74],189,20,26,"slate");
      for(let j=0;j<2;j++){
        const x=99+102*j;
        const miss=slot===j&&(e!==k.prior[0][2]||q<=0||2*total!==q*(24+j));
        box([x,207,84],76,25,14,"dark");
        // The two positive-ion windows have distinct nominal readings.
        // A moving peak gives the signed offset in a ±½ unit window.
        const lit=saved&(1<<j);
        box([x,207,92],64,3,2,"steel");
        box([x,207,94],3,17,2,lit?"glow":"ceramic");
        if(q>0&&!lit){
          const delta=total/q-(12+j/2);
          box([x+60*clamp(delta,-.5,.5),207,96],5,13,2,miss?"laser":"sun");
        }
        cap(k,x-31,200,94,3.4,5,lit?"glow":miss?"laser":"rubber");
      }
      const tip=[150,112,39];
      rod([150,112,19],[150,112,37],3.5,"glass");
      k.hoop(tip,11,2.5,"brass");
      k.pad("モデルを測定値に対応させる",tip,"assign",[[60,112,39,21,111],[240,112,39,201,111],[240,218,99,201,229],[60,218,99,21,229]]);
      for(let j=0;j<2;j++)mark("A/z "+(12+j/2),[99+j*102,207,92]);
    }else if(k.atlas){
      box([255,193,-4],42,52,49,"dark");
      cap(k,255,193,23,12,9,count===2?"mint":"brass");
      mark("イオンの保存枠",[255,193,28],"store");
    }
    k.atlas?.(["陽子数の軸",[X(7),Y(p),18]],["中性子数の軸",[X(n),Y(16),18]],1,["イオンの保存枠",[255,193,28]],0,["原子核",[150,112,10]]);
  });

  solid("bohr-hydrogen",(k,[n,error,...emitted])=>{
    const {box,rod,mark}=k,E=q=>-13.6/(q*q);
    k.view(18,15,[233,119,2],449);
    k.baseplate(236,220,417,163);
    if(k.final&&n===4&&(error===0||error>=4)){
      // Real energy coordinates. The dotted rail marks the two-photon
      // sum equal to the measured visible line, independent of the cursor.
      const [p=31,q=17]=emitted,pair=k.prior[1]?.[2]??E(4)-E(2),sum=k.prior[0]?.[2]??E(4)-E(1);
      const x=e=>46+100*e,y=e=>198-60*e,px=x(p/20),py=y(q/20);
      box([186,114,-23],308,198,42,"slate");
      box([186,114,0],286,174,8,"rubber");
      for(let j=1;j<6;j++){
        const e=j/2,c=j%2?"dark":"steel";
        box([x(e),114,5],1.4,168,2,c);box([186,y(e),5],280,1.4,2,c);
      }
      for(let i=0;i<12;i++){
        const a=i*pair/12,b=(i+.6)*pair/12;
        rod([x(a),y(pair-a),7],[x(b),y(pair-b),7],1.6,"ray");
      }
      rod([px,30,9],[px,198,9],1.8,"laser");rod([46,py,11],[326,py,11],1.8,"sun");
      cap(k,px,py,13,13,7,"brass");cap(k,px,py,18,8,6,"glass");
      k.pad("2光子の照準",[px,py,21],"sync",[[46,30,21,36,33],[326,30,21,316,33],[326,198,21,316,201],[46,198,21,36,201]]);
      box([398,114,-24],98,196,46,"dark");
      [p/20,q/20,sum-(p+q)/20].forEach((gate,i)=>{
        const h=40+39*i,e=E(4-i)-E(3-i),pos=x=>395+34*(2*x/(i===2?13:2.8)-1);
        rod([361,h,1],[429,h,1],2.3,"steel");
        box([pos(gate),h,5],8,16,7,["laser","sun","uv"][i]);
        if(error===5){
          const ok=Math.abs(e-gate)<=.15+1e-8;
          cap(k,ok?395:e>gate?429:361,h+12,6,4,4,ok?"glow":"laser");
        }
      });
      cap(k,401,173,3,20,11,"steel");cap(k,401,173,11,14,11,"brass");
      mark("試験発光",[401,173,17],"burst");
      cap(k,227,212,16,10,12,"red");mark("再励起",[227,212,22],"excite");
      return;
    }
    // Radii follow the Bohr model, r_n = n² a₀. Particle sizes are
    // diagrammatic. The spectrometer logs only photons actually emitted.
    const radius=j=>5.5*j*j;
    cap(k,142,114,-22,99,24,"slate");
    cap(k,142,114,-9,94,3,"rubber");
    k.hoop([142,114,-7],95,3,"steel");
    for(const x of [82,202])box([x,190,-25],14,58,24,"steel");
    k.ball([142,114,5],3,"red");
    for(let j=1;j<=4;j++){
      const r=radius(j);
      k.hoop([142,114,5],r,j===1?1:n===j?2.3:1.5,n===j?"sun":"chrome");
      if(j>1)for(const a of [0,PI])cap(k,142+r*cos(a),114,-1,1.8,13,"brass");
      const pos=along(142,114,r,-1.23*j,5);
      if(n===j)k.ball(pos,j===1?2.6:6.2,"ray");
    }
    const refresh=k.final?194:39;
    cap(k,224,refresh,-17,13,38,"dark");cap(k,224,refresh,9,10,15,"red");
    box([346,120,-37],170,192,61,"dark");
    if(k.final){
      rod([244,42,2],[244,191,2],3,"brass");
      for(let j=1;j<=4;j++){
        const y=50+44*(4-j);
        box([244,y,4],26,9,13,n===j?"hot":"steel");
        for(let q=0;q<j;q++)box([244+4*q-2*(j-1),y,12],2,5,1,"chalk");
      }
    }
    const band=e=>1240/e>750?0:1240/e>=380?1:2;
    const captured=k.final&&n===1&&emitted.length===3;
    const channels=captured?emitted:k.final?[[2,1],[4,2],[4,3],[3,2]].map(([a,b])=>E(a)-E(b)):
      [0,1,2].map(j=>emitted.find(e=>band(e)===j));
    channels.forEach((e,j)=>{
      const h=k.final&&!captured?50+44*j:60+59*j,b=e?band(e):j,c=["laser","sun","uv"][b];
      const lit=!!e&&emitted.includes(e);
      rod([286,h,-1],[410,h,-1],14,"glass");
      for(const d of [-1,1])rod([282,h+13*d,2],[407,h+13*d,2],1.3,"steel");
      for(const x of [277,412])rod([x-5,h,0],[x+5,h,0],16,"steel");
      if(e)k.path(steps(60,t=>[286+113*t,h+7*sin(t*tau*(b*2+2)),7]),lit?2.5:1.6,c);
      cap(k,415,h,15,6,10,lit?"glow":"rubber");
      if(k.final&&!lit&&n>1)k.pad(round(1240/e)+" nm",[402,h,12],"line"+j,
        [[244,50,12,215,27],[402,50,12,440,31],[402,182,12,440,202],[244,182,12,215,195]]);
    });
    if(!k.final){
      const energy=error<0?(-1-error)/20:emitted.at(-1)??5;
      const x=57+26*energy;
      box([234,211,45],384,24,24,"dark");
      rod([57,211,59],[410.6,211,59],2,"chrome");
      for(let j=0;j<=27;j++)box([57+13*j,211,58],1.4,j%2?8:15,3,"ceramic");
      box([x,211,62],8,19,11,n===1?"glow":"brass");
      if(n>1)k.slide("光子エネルギーの定規",[x,211,68],"gap",[[57,211,68,38,206],[410.6,211,68,446,206]]);
    }
    // The energy strips have their own common 12.75 eV scale.
    // They include direct transitions that skip an intermediate shell.
    const rows=[...k.prior.map(row=>row.slice(2)),emitted];
    for(const [j,log]of rows.entries()){
      const y=213-6*(rows.length-1-j);
      let x=275;
      box([346,y,-4],146,6,3,"slate");
      for(const photon of log){
        const span=142*photon/12.75;
        box([x+span/2,y,0],span,4,2,["laser","sun","uv"][band(photon)]);
        x+=span;
      }
    }
    if(error)k.ball([349,29,2],6,"laser");
    mark("再励起",[224,refresh,17],"excite");
    k.atlas?.(...[1,2,3].map(j=>["n = "+j,along(142,114,radius(j),-1.23*j,5)]),1,0);
  });

  solid("matter-wave",(k,[v,j,measured])=>{
    const {box,rod,mark}=k,f=2*sqrt(v),fraction=max(0,j)/12;
    const matched=v===measured,closed=abs(f-round(f))<1e-9;
    k.view(13,14,[226,126,6],455);k.baseplate(233,224,431,140);
    const p=(t,r,z)=>along(145,116,r,-tau*t,z);
    for(const x of [78,212]){
      k.stand(x,169,-11,222);rod([x,169,-11],[x,169,0],4,"brass");
    }
    k.hoop([145,116,0],85,5,"slate");
    k.hoop([145,116,0],100,1.7,"steel");
    for(let i=0;i<12;i++)rod(p(i/12,77,0),p(i/12,101,0),i%3?1.4:2.2,"brass");
    // Axial and radial components preserve phase. A half-integral trial
    // has separate end caps; no short line closes the gap artificially.
    const wave=t=>p(t,85+16*cos(tau*f*t),22+15*sin(tau*f*t));
    // Tethers at the sampling marks join each phase to the circular
    // carrier. The displaced curve is a wave, not a particle path.
    for(let i=0;i<12;i++)rod(p(i/12,85,0),wave(i/12),1.1,"steel");
    k.path(steps(240,wave),2.1,"glow");
    for(const t of [0,1])k.ball(wave(t),3.5,closed?"glow":"laser");
    if(j>0)k.path(steps(100,t=>p(fraction*t,100,7)),2.6,matched?"sun":"steel");
    k.ball(p(0,100,7),6,"brass");
    k.ball(p(fraction,100,7),5,j<0?"laser":matched?"hot":"slate");

    // Two stacked phase traces share one reference, sampled by the same arc.
    box([354,134,-16],149,177,78,"slate");
    box([354,104,25],134,103,7,"rubber");
    for(const [i,n,color] of [[0,6,"ray"],[1,2*sqrt(measured),"sun"]]){
      const y=80+48*i;
      for(let h=0;h<=4;h++)rod([297+28*h,y-20,29],[297+28*h,y+20,29],.65,"dark");
      rod([296,y,29],[410,y,29],.75,"slate");
      k.path(steps(56,t=>[297+112*t,y-16*cos(tau*t),31]),2.2,"glow");
      if(j>0){
        const at=t=>[297+112*t,y-16*cos(tau*(t+fraction*n)),34];
        const c=matched?color:"steel";
        k.path(steps(56,at),1.25,c);
        for(let m=0;m<=4;m++)k.ball(at(m/4),2.6,c);
      }
    }
    // A movable caliper spans adjacent crests of the trial wave. The two
    // traces above remain frozen at the last detector reading.
    box([354,188,25],134,50,7,"rubber");
    const span=112*6/f;
    rod([297,188,29],[409,188,29],.8,"steel");
    k.path(steps(80,t=>[297+112*t,188-11*cos(tau*112*t/span),31]),1.7,"glow");
    rod([297,170,34],[297+span,170,34],1.7,"brass");
    for(const q of [297,297+span])rod([q,170,34],[q,179,34],1.75,"brass");
    for(let i=12;i<=24;i++){
      const x=297+1344/i;
      rod([x,204,29],[x,204+(i%2?2:5),29],.7,i%2?"slate":"ceramic");
    }
    for(let i=0;i<2;i++)cap(k,280,179+i*18,27,4,8,i?closed?"glow":"laser":matched?"ray":"slate");
    cable(k,[291,62,2],[212,70,0],"rubber",-24,4);
    if(k.final){
      const phase=j>0?j/12:.25;
      rod(p(phase,77,43),p(phase,101,43),2.4,"brass");
      rod(p(phase,101,7),p(phase,101,43),2.4,"brass");
      k.ball(p(phase,91,43),6,matched?"sun":"steel");
      k.slide("終点プローブ",p(phase,91,43),"gate",steps(66,t=>{
        const a=(1+11*t)/12;
        return [...p(a,91,43),120+80*cos(tau*a),120-80*sin(tau*a)];
      }));
      k.ball([297+span,177,35],4.6,"sun");
      k.slide("隣の山",[297+span,177,35],"pitch",[[353,177,35,351,181],[409,177,35,454,181]]);
    }else k.pad("円形の経路",p(0,100,7),"arc",face(45,16,245,216,7,40,40,200,200));
    mark("始点と終点の位相",[354,79,35]);
  });

  solid("x-ray-tube",(k,[v,i,n,width])=>{
    const {box,rod,mark}=k;
    k.view(-14,18,[233,124,2],443);k.baseplate(234,220,431,142);
    // Schematic cutaway, with the spectral cutoff linked to the simulated tube.
    for(const x of [51,228]){
      box([x,161,0],17,112,27,"slate");
      rod([x-17,113,0],[x+17,113,0],26,"steel");
      k.hoop([x,113,0],26,3,"rubber",X);
    }
    rod([66,113,0],[211,113,0],26,"glass");
    k.ball([149,113,0],72,"glass",59,57);
    k.coil([66,113,0],[93,113,0],9,6,1.9,"hot");
    rod([182,113,0],[211,113,0],10,"copper");
    box([178,113,0],15,55,38,"steel",-.63);
    // The tube voltage sets the shortest possible wavelength. Increasing
    // current strengthens the electron beam without moving the cutoff.
    for(const [x,positive]of [[51,false],[228,true]]){
      cap(k,x,155,16,9,6,positive?"red":"blue");
      box([x,155,20],12,2.4,2,"chalk");
      if(positive)box([x,155,20],2.4,12,2,"chalk");
    }
    for(let j=0;j<i;j++)rod([93,106+4*j,0],[170,113,0],1.35,"ray");
    for(let j=0;j<3;j++)rod([170,113,0],[119+25*j,178,0],1.5,"uv");
    box([146,187,0],117,12,52,"dark");
    box([146,204,0],34,23,42,"slate");
    box([354,127,-13],169,179,81,"slate");box([354,101,30],150,107,8,"rubber");
    for(let q=0;q<=6;q++)box([285+20*q,99,35],1.3,89,1,"slate");
    for(let j=0;j<=4;j++)box([352.5,143-21*j,35],135,1.4,1,j?"slate":"steel");
    const curve=(z,a,t)=>{
      const l=1.24/z,u=l+t*(.135-l),w=l/u;
      return [285+1000*u,143-118*a*w*w*(1-w),37];
    };
    for(const [z,a] of k.prior)k.path(steps(70,t=>curve(z,a,t)),1.3,"steel");
    k.path(steps(75,t=>curve(v,i,t)),1.8,"ray");
    k.ball(curve(v,i,0),4,"sun");
    dialScale(k,318,186,28,21,-2.125,2.125,10);
    dialScale(k,391,186,28,21,-2.02,2.02,4);
    dial(k,318,186,28,18,(v-40)*.085);dial(k,391,186,28,18,(i-3)*1.01);
    knob(k,"管電圧","kv",318,186,44,16,(v-40)*.085,-2.125,2.125,[66,202],[386,202]);
    knob(k,"管電流","ma",391,186,44,16,(i-3)*1.01,-2.02,2.02,[430,65],[430,165]);
    if(k.final){
      const x=285+5*n,w=width??4,y=141-4.2*w;
      if(!width&&n!==15)rod([x,y,42],[x,143,42],1.6,"sun");
      else{
        for(const d of [-1,1]){
          rod([x+d*w,y,42],[x+d*w,143,42],1.1,"sun");
          box([x+d*w,143,42],3,6,8,"hot");
        }
        box([x,(143+y)/2,40],2*w,143-y,2,"glass");
        rod([x-w,y,42],[x+w,y,42],1.6,"brass");
      }
      cap(k,x,y,45,5,8,"hot");
      k.pad("波長窓",[x,y,49],"film",face(320,57,400,136.8,49,124.95,43,314.55,138));
    }else mark("短波長端",curve(v,i,0));
    mark("金属ターゲット",[178,113,15]);
  });

  solid("mass-energy",(k,[a,b,r,n,Q,T])=>{
    const sealed=k.final&&Q!=null;
    const {box,rod,mark}=k,dy=(a-b)*.16,x=310-17.5*r,pulses=(a+b)/90;
    k.view(0,13,[240,134,6],449);k.baseplate(239,220,417,160);
    k.prism([[194,219],[240,150],[286,219]],0,33,"slate");
    // Both light boxes begin empty and level. A fixed centre line
    // is independent of the amplified movement of the balance beam.
    for(let j=-4;j<=4;j++){
      const u=240+15*j;
      if(j)rod([u-4,149,10],[u+4,149,10],1.4,"chalk");
    }
    rod([94,149+dy,0],[386,149-dy,0],5,"steel");cap(k,240,149,0,10,32,"brass");
    for(const [u,v,w,s] of [[94,a,r,1],[386,b,8-r,-1]]){
      const y=149+dy*s;
      box([u,y-6,0],116,6,84,"brass");
      box([u,y-39,0],106,60,70,"glass");
      box([u,y-39,-35],102,60,4,"dark");
      for(const d of [-1,1]){
        box([u+52*d,y-39,0],5,62,70,"chrome");
        box([u+47*d,y-38,31],4,48,3,"steel");
      }
      // The occupancy strip spans both 90 MJ pulses. Opposed rays
      // represent zero net momentum inside each reflective chamber.
      box([u,y-62,35],94,7,3,"slate");
      const heat=sealed?(s>0?Q:T):0;
      if(v>heat)box([u-45+(v-heat)/4,y-62,38],(v-heat)/2,5,2,s>0?"sun":"ray");
      if(heat){
        box([u-45+v/2-heat/4,y-62,38],heat/2,5,2,"laser");
        for(let i=0;i<4;i++)box([u-39+26*i,y-17,12],19,4,40,"hot");
      }
      box([u,y-62,40],1.8,9,2,"chalk");
      if(v>heat){
        k.arrow([u-40,y-51,34],[u+40,y-51,34],2.2,"sun");
        k.arrow([u+40,y-32,34],[u-40,y-32,34],2.2,"ray");
      }
      box([u,y-70,0],103,3,65,"chrome");
      cap(k,u,y-72,0,5,13,"brass");
      if(sealed){
        const p=[u+46*s,68,9];
        rod([u,y-72,0],[u,68,0],3,"chrome");
        rod([u,68,0],[u+46*s,68,0],3,"chrome");
        cap(k,p[0],68,9,10,17,r>0&&v-heat>=11.25*r?s>0?"sun":"ray":"slate");
        k.arrow([u+58*s,68,10],[u+86*s,68,10],1.9,s>0?"sun":"ray");
        mark(s>0?"左から右へ送る":"右から左へ送る",p,s>0?"fromL":"fromR");
      }
      if(w&&pulses<2)rod([x,47,0],[u,y-72,0],.65+w*.3,s>0?"sun":"ray");
      // Every 7.2 units indicates ½ μg of imbalance. The index
      // follows the pan, while the reference scale stays vertical.
      const X=u+68*s;
      rod([u+59*s,149,-49],[X,149,-18],2.7,"steel");
      box([X,149,-12],17,71,15,"dark");
      for(let j=-4;j<=4;j++)box([X,149+7.2*j,-3],j%2?7:12,j?1.5:2,2,j?"steel":"ceramic");
      k.prism([[X+5*s,y],[X-12*s,y-5],[X-12*s,y+5]],8,3,"hot");
    }
    for(const u of [153,327])k.stand(u,37,-49,218);
    rod([152,37,-49],[330,37,-49],4,"steel");
    for(let j=0;j<=8;j++)box([170+17.5*j,37,-44],j%2?2:3,j%2?11:17,3,"ceramic");
    box([x,16,0],18,10,14,"dark");
    if(pulses<2)rod([x,21,0],[x,34,0],2,"chalk");
    rod([x,37,-49],[x,37,0],4,"steel");
    box([x,38,0],25,25,25,"glass",PI/4);
    rod([x-10,30,13],[x+10,49,13],2.1,"chrome");
    for(const d of [-1,1])cap(k,240+12*d,173,19,5,10,pulses>(d<0?0:1)?"glow":"rubber");
    cap(k,240,200,24,11,16,pulses<2?"mint":"slate");
    if(sealed){
      rod([145,68,-7],[335,68,-7],2.6,"glass");
      k.slide("光エネルギーの転送量",[x,36,16],"portion",[[170,36,16,130,44],[310,36,16,350,44]]);
      box([240,108,48],42,34,11,"rubber");
      cap(k,240,108,55,12,8,"dark");
      k.pad("黒い板で光を熱に変える",[240,108,60],"absorb",face(38,55,442,187,60,46,67,434,196));
      cap(k,293,205,27,13,14,"dark");cap(k,293,205,37,8,8,"red");
      mark("等量の光に戻す",[293,205,42],"restart");
      return;
    }
    if(a+b<180)k.slide("分光器",[x,36,16],"split",[[170,36,16,130,44],[310,36,16,350,44]]);mark("光パルスのボタン",[240,200,32],k.final?"pulse":"flash");
    cap(k,293,205,27,13,14,"dark");cap(k,293,205,37,8,8,"red");
    mark("箱を空にする",[293,205,42],"empty");
    mark("反射箱",[94,110+dy,33]);
  });

  // A tabletop probability demonstrator. Each movable board is an 8×8
  // sample space. The two cursors cross at the movable brass handle.
  function branchBoards(k,s){
    const {box,rod}=k;
    const {plates,pitch,top,bottom,size,alive,rate}=kit.studio.labs.get("nuclear-chain-reaction").grid(s,k.final);
    const end=plates.at(-1).right;
    k.view(-7,11,[241,120,2],482);
    k.baseplate(245,220,478,119);
    // Identical scales across generations. Prominent ticks are four
    // events apart, and even the largest possible mean (32) fits.
    function column(x,n){
      rod([x,216,0],[x,47,0],7,"glass");
      rod([x,218,0],[x,204,0],9,"dark");
      rod([x,204,0],[x,204-4.8*n,0],5.5,"mint");
      k.hoop([x,204-4.8*n,0],6.5,1.6,"sun",Y);
      rod([x,50,0],[x,45,0],8,"brass");
      for(let i=0;i<=8;i++)box([x,204-19.2*i,8],i%2?6:12,1.3,1,"ceramic");
    }
    column(23,4);
    if(k.final){
      for(const y of [top-10,bottom+10])rod([70,y,-12],[end+6,y,-12],3,"chrome");
    }
    const dots=[];
    for(const {j,a,b,x,y,left,right,mid,mean} of plates){
      column(right+16,mean);
      box([mid,192,-11],34,54,20,"slate");
      box([mid,217,-11],59,5,34,"dark");
      box([mid,top+size/2,-5],size+11,size+11,12,"dark");
      // The four tinted patches contain exactly the same cells as the
      // flat board. Raised pins distinguish singles and pairs by shape.
      for(const [u,v,w,h,n] of [[left,top,x-left,y-top,1],[x,top,right-x,y-top,0],
        [left,y,x-left,bottom-y,2],[x,y,right-x,bottom-y,1]]){
        box([u+w/2,v+h/2,2],w,h,2,["slate","blue","mint"][n]);
      }
      for(let t=0;t<=8;t++){
        for(const [u,v,w,h] of [[left+t*pitch,top+size/2,1.3,size],[mid,top+t*pitch,size,1.3]]){
          box([u,v,3.6],w,h,1.2,t===0||t===8?"chrome":"dark");
        }
      }
      for(let row=0;row<8;row++)for(let col=0;col<8;col++){
        const n=Number(col<a)+Number(row<b);
        for(let i=0;i<n;i++){
          const px=left+pitch*(col+.5+(2*i+1-n)*.18),py=bottom-pitch*(row+.5);
          box([px,py,4.45],pitch*.23,pitch*.23,2.9,"rubber");
        }
      }
      for(const side of [-1,1]){
        const cy=side<0?top-5:bottom+5;
        rod([left-4,cy,6],[right+4,cy,6],2,"steel");
        box([x,cy,6],10,6,9,"brass");
        const cx=side<0?left-5:right+5;
        box([cx,y,8],6,10,12,"brass");
      }
      rod([x,top-5,9],[x,bottom+5,9],1.8,"sun");
      rod([left-5,y,12],[right+5,y,12],1.8,"sun");
      cap(k,x,y,14,7.8,12,"brass");cap(k,x,y,20,6,3,"hot");
      const at=[x,y,22];
      dots.push(["G"+(j+1),at]);
      const track=face(k.final?plates[0].left:left,top,k.final?end:right,bottom,22);
      k.pad("G"+(j+1)+"  A"+a+"  B"+b,at,"tile"+j,track);
    }
    // A separate brush can set the two cursors to the same division.
    const pen=[53,204,22];
    rod([53,218,22],pen,3,"steel");
    box([53,218,22],25,4,17,"slate");
    cap(k,53,204,19,8.5,8,"ray");
    k.pad("同率ペン",pen,"twin",face(53,top,end,204,22));
    if(k.final){
      box([51,129,-7],21,172,12,"dark");
      box([51,157-50*alive,1],12,100*alive,3,alive>=.93?"glow":"sun");
      box([51,64,4],19,2,2,"ceramic");
      k.mark("P(N ≥ 1) "+rate,[51,64,5]);
    }
    k.atlas?.(dots[0],dots[1],["初めの事象数",[23,184.8,7]],["右へ描いてゲートの高さを決める",pen]);
  }
  solid("nuclear-chain-reaction",(k,s)=>{
    if(s.length===6)return branchBoards(k,s);
    const {box,rod,mark}=k;
    // Probability demonstrator only. The eight slots show candidate fractions,
    // and the analogue columns show expectations (not actual event samples).
    k.view(-14,11,[k.final?235:181,128,0],k.final?446:363);k.baseplate(k.final?238:182,219,k.final?426:314,149);
    let value=4;
    const column=(x,v)=>{
      rod([x,213,46],[x,49,46],12,"glass");
      rod([x,216,46],[x,204,46],15,"dark");
      rod([x,204,46],[x,204-4.8*v,46],9,"mint");
      k.hoop([x,204-4.8*v,46],11,1.8,"sun",Y);
      rod([x,54,46],[x,48,46],13,"brass");
      rule(k,[x+13,50.4,58],8,19.2,2,10,"ceramic",true);
    };
    column(54,4);
    for(let j=0;j<(k.final?3:2);j++){
      const x=111+j*119,n=s[j],h=179-15*n;
      const y=121;
      box([x,y,-34],73,147,18,"dark");box([x,199,-34],34,39,24,"slate");
      for(const u of [-1,1]){
        box([x+u*36,y,-24],3,148,4,"steel");
        box([x,y+u*73,-24],74,3,4,"steel");
      }
      for(let t=0;t<8;t++){
        const u=171.5-15*t;
        const c=t<n?"glow":"steel";
        k.path([[x-52,y,-34],[x-28,u,-17],[x+9,u,-17]],1.4,c);
        k.ball([x+9,u,-17],3.8,c);
      }
      // The gate lies between consecutive lanes, not on a branch.
      // A thin line sets the boundary. The tab is outside the dots.
      box([x-8,h,-12],58,3.4,5,"brass");
      box([x+18,h,-2],11,9,21,"brass");
      cap(k,x+18,h,13,7,10,"hot");
      if(j===0)rod([x-52,y,-34],[54,y,46],2,"brass");
      value*=n/4;
      column(x+50,value);
      k.path([[x+35,y,-34],[x+51,y,-34],[x+51,159,33]],2,"brass");
      if(j<(k.final?2:1))rod([x+51,y,-34],[x+67,y,-34],2,"brass");
      if(k.final){
        for(const z of [-1,1])box([x+18+8*z,h,16],6,3,5,"hot");
        k.pad("G"+(j+1)+" · 開度と順序",[x+18,h,18],"card"+j,
          face(129,59,367,179,18,164,56,408,184));
      }else k.slide("G"+(j+1),[x+18,h,18],"gate"+j,[[x+18,179,18,164+122*j,184],[x+18,59,18,164+122*j,56]]);
    }
    if(k.final){
      for(const h of [36,203])rod([94,h,-38],[384,h,-38],3,"chrome");
      for(const x of [111,230,349])rod([x,36,-38],[x,50,-38],5,"slate");
      let q=0;
      for(let j=2;j>=0;j--)q=(1-s[j]/8*(1-q))**2;
      const p=1-q**4;
      box([54,148,63],18,111,10,"dark");
      if(p)box([54,198-50*p,69],11,100*p,3,p>=.93?"glow":"sun");
      box([54,105,71],17,2,2,"ceramic");
      mark("P(N₃ ≥ 1) "+round(10000*p)/100+"%",[54,101,73]);
    }
    // The drawing plane runs through the three gate handles.
    const X=q=>129+(q-164)*119/122,last=k.final?434:312;
    rod([X(72),217,18],[X(72),179,18],3.5,"steel");
    k.ball([X(72),179,18],7,"ray");
    k.pad("右へ描いてゲートの高さを決める",[X(72),179,18],"sweep",face(X(72),59,X(last),179,18,72,56,last,184));
    k.atlas?.(0,1,["初めの事象数",[54,184,46]],2);
  });
})(window.ProbeLab);
