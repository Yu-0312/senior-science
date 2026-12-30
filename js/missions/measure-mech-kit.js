/* Machined components shared by the mechanics measuring benches.
   +y runs down the face of the instrument. Angles in the face plane
   are clockwise in radians; calibration curves are in physical units. */
(function(kit){
  "use strict";
  const {PI,sin,cos,min,max}=Math,turn=2*PI,rad=a=>PI*a/180;
  const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const curve=(n,f)=>row(n+1,i=>f(i/n));
  const lerp=(a,b,f)=>a+f*(b-a),clip=f=>min(1,max(0,f));
  const polar=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z];
  function bind(k,q,key,label,at){
    const pts=q[key+"s"].map((v,i)=>[...at(v,i),i,0]);
    k.slide(label,pts[key==="x"?q.i:q.j].slice(0,3),key,pts);
  }
  const disc=(k,x,y,z,r,w,c)=>k.rod([x,y,z-w/2],[x,y,z+w/2],r,c);
  const axle=(k,x,y,z,r,w,c)=>k.rod([x-w/2,y,z],[x+w/2,y,z],r,c);
  function pulley(k,x,y,z,r,a=0){
    disc(k,x,y,z,r-1.3,8,"dark");
    for(const j of [-5,5])disc(k,x,y,z+j,r+1.4,2,"brass");
    for(let j=0;j<4;j++)disc(k,...polar(x,y,z+6,r*.65,a+j*PI/2),r*.14,1,j?"dark":"chalk");
    disc(k,x,y,z,r*.21,17,"chrome");
  }
  function track(k,a,b,y,z){
    k.box([(a+b)/2,y+11,z],b-a,12,52,"slate");
    for(const j of [-14,14])k.rod([a,y+2.8,z+j],[b,y+2.8,z+j],3,"chrome");
    for(const x of [a+13,b-13])k.box([x,y+21,z],19,8,59,"dark");
  }
  // Coordinate is the point of contact with the rail, not the axle.
  function cart(k,[x,y,z],w,c,a=0){
    const pt=(s,h,d=0)=>[x+s*cos(a)+h*sin(a),y+s*sin(a)-h*cos(a),z+d];
    k.box(pt(0,18),w,16,27,c,a);
    k.box(pt(0,27),w-4,3,24,"steel",a);
    for(const d of [-.29*w,.29*w]){
      disc(k,...pt(d,7),2.5,36,"steel");
      for(const z of [-14,14])disc(k,...pt(d,7,z),7,5,"rubber");
      disc(k,...pt(d,7,17),3,2,"brass");
    }
  }
  // The hanger is located by its eye. Keep its standard density by
  // changing the height of the stack, independently of the trolley size.
  function weight(k,x,y,z,r,h,c="brass"){
    k.hoop([x,y+3,z],3,1.5,"steel");
    k.rod([x,y+6,z],[x,y+10,z],3,"steel");
    k.rod([x,y+9,z],[x,y+9+h,z],r,c);
    for(const b of [9,9+h])k.rod([x,y+b-1,z],[x,y+b+1,z],r+1,"dark");
  }
  function scale(k,x,y,z,step,n,major=5,height=10){
    k.box([x+n*step/2,y,z],Math.abs(n*step)+12,height+5,3,"dark");
    for(let i=0;i<=n;i++){
      const h=i%major?height*.46:height;
      k.box([x+i*step,y-(height-h)/2,z+1.9],i%major?1.15:2,h,1,i%major?"steel":"chalk");
    }
  }
  // Dials share a bearing but no inferred values. A violet hairline
  // always belongs to the pinned measurement. An unmeasured dial is blank.
  function dial(k,x,y,z,r,v,lo,hi,n,c="sun",ref=null,start=-PI*1.16,sweep=PI*1.32){
    const arm=(s,d,o)=>polar(x,y,z+o,d*r,start+sweep*(s-lo)/(hi-lo));
    disc(k,x,y,z-6,r+2,11,"steel");disc(k,x,y,z,r,2,"rubber");
    for(let i=0;i<=n;i++){
      const u=lerp(lo,hi,i/n),long=i%5===0||i===n||Math.abs(u)<1e-8;
      k.rod(arm(u,long?.73:.82,1.5),arm(u,.94,1.5),long?1.32:.86,long?"chalk":"steel");
    }
    if(ref!=null)k.rod(arm(ref,.51,2.5),arm(ref,1,2.5),2,"uv");
    if(v!=null)k.rod(arm(v,-.14,4.5),arm(v,.88,4.5),2.45,c,1.15);
    disc(k,x,y,z+5,r*.095+1,5,"brass");
    return v=>arm(v,.88,4.5);
  }
  // A physical setting plate. The angular coordinate is evaluated for
  // each allowed value, so irregularly spaced notches remain accessible.
  function crank(k,q,key,label,x,y,z,r,angle,c="hot"){
    const pos=(v,b=r,s=14)=>polar(x,y,z+s,b,angle(v));
    disc(k,x,y,z-7,r+10,13,"slate");disc(k,x,y,z,r+6,3,"dark");
    for(const v of q[key+"s"])k.rod(pos(v,r-8,2),pos(v,r+4,2),1.8,"chalk");
    if(q.reference)disc(k,...pos(q.reference[key],r+4,3),3.6,2,"uv");
    k.beam([x,y,z+6],pos(q[key],r,6),8,6,c);
    disc(k,x,y,z+6,9,12,"steel");disc(k,...pos(q[key]),8,15,c);
    bind(k,q,key,label,v=>pos(v));
    return v=>pos(v);
  }
  // Fixed-place numerical windows for measured times and fine readings.
  // A centered dash in each place indicates no measurement.
  function windowDigits(k,x,y,z,text,s=1,c="glow"){
    const chars=String(text).split(""),width=chars.reduce((w,d)=>w+(d==="."?5:14),0);
    k.box([x,y,z-5],(width+10)*s,32*s,10,"slate");
    k.box([x,y,z],(width+5)*s,27*s,2,"rubber");
    let left=x-s*width/2;
    for(const ch of chars){
      if(ch==="."){disc(k,left+2.5*s,y+9*s,z+1.7,1.5*s,1,c);left+=5*s;continue;}
      const segments=ch==="-"?64:[63,6,91,79,102,109,125,7,127,111][+ch];
      [[0,-10],[5,-5],[5,5],[0,10],[-5,5],[-5,-5],[0,0]].forEach(([a,b],i)=>{
        if(segments&(1<<i))k.box([left+(7+a)*s,y+b*s,z+1.8],(a?2.2:8.2)*s,(a?8.2:2.2)*s,1.5,c);
      });
      left+=(14*s);
    }
  }
  kit.measureMechTools=Object.freeze({turn,rad,row,curve,lerp,clip,polar,bind,disc,axle,pulley,track,cart,weight,scale,dial,crank,windowDigits});
})(window.ProbeLab);
