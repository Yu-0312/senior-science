/* Components shared by the three independently loaded measurement benches.
   Model coordinates use +y down. The fourth coordinate of a stop is a
   calibration index, never the number printed on the instrument. */
(function(kit){
  "use strict";
  const pi=Math.PI,tau=2*pi,rad=pi/180;
  const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sample=(n,f)=>range(n+1,i=>f(i/n));
  const mix=(a,b,u)=>a+(b-a)*u;
  const blend=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
  const limit=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const polar=([x,y,z],r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
  const flat=([x,y,z],r,a)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
  const pin=(k,q,key,label,at)=>{
    const stops=(key==="x"?q.xs:q.zs).map((v,i)=>at(v,i));
    k.slide(label,stops[key==="x"?q.i:q.j],key,stops.map((p,i)=>[...p,i,0]));
  };
  function axle(k,[x,y,z],r,depth,mat="steel"){
    k.rod([x,y,z-depth/2],[x,y,z+depth/2],r,mat);
  }
  function foot(k,x,y,z,r=10,end=221){
    k.rod([x,end,z],[x,end-4,z],r+2,"rubber",r);
    k.rod([x,end-4,z],[x,end-10,z],r,"slate",r*.52);
    k.rod([x,end-10,z],[x,y,z],Math.min(4.5,r*.4),"chrome");
    k.rod([x,y+6,z],[x,y-4,z],r*.75,"brass");
  }
  function ruler(k,[x,y,z],length,n,vertical=true,stride=5,w=16){
    const at=(a,b,d)=>vertical?[x+a,y+b,z+d]:[x+b,y+a,z+d];
    k.box(at(0,length/2,0),vertical?w:length+8,vertical?length+8:w,4,"ceramic");
    for(let i=0;i<=n;i++){
      const a=i%stride===0||i===n?.82:.45;
      k.box(at(-w*(1-a)/2,i*length/n,2.4),vertical?w*a:1.45,vertical?1.45:w*a,.75,"dark");
    }
  }
  function arc(k,c,r,a,b,n,mat="steel",d=1.15){
    k.path(sample(n,u=>polar(c,r,mix(a,b,u))),d,mat);
  }
  function dial(k,[x,y,z],r,f,ref=null,n=12,zero=0){
    const c=[x,y,z],at=(u,h)=>polar(c,r*h,pi*(.75+1.5*u));
    axle(k,[x,y,z-7],r,12,"slate");
    axle(k,[x,y,z-.8],r*.91,2,"rubber");
    k.hoop(c,r*.95,2,"chrome");
    for(let i=0;i<=n;i++){
      const a=i/n,main=i%5===0||i===n||Math.abs(a-zero)<1e-6;
      k.rod(at(a,main?.62:.74),at(a,.86),main?1.5:1,Math.abs(a-zero)<1e-6?"ray":"steel");
    }
    if(ref!=null)k.rod(at(ref,.49),at(ref,.89),2.3,"uv");
    if(f!=null)k.arrow([x,y,z+2],[...at(f,.77).slice(0,2),z+2],1.7,"sun");
    axle(k,[x,y,z+3],r*.105,6,"brass");
    if(f==null)k.box([x,y+r*.47,z+1],r*.33,3,2,"steel");
  }
  // Recording film in the vertical plane. Graph functions have a common
  // physical scale and a signed ordinate in [-1,1], even on replay.
  function film(k,[x,y,z],w,h,n,live,prior,u=1,steps=84){
    k.box([x+w/2,y,z-6],w+18,h+18,11,"slate");
    k.box([x+w/2,y,z],w+9,h+9,2,"rubber");
    for(let i=0;i<=n;i++)k.box([x+i*w/n,y,z+1.4],i%n===0?1.8:.9,h,1,"dark");
    k.box([x+w/2,y,z+1.7],w,1.2,1,"slate");
    const at=(v,f,d)=>[x+v*w,y-h*.5*f(v),z+d];
    if(prior)k.path(sample(steps,v=>at(v,prior,3)),1.25,"uv");
    if(live){
      k.path(sample(Math.max(1,Math.ceil(steps*u)),v=>at(u*v,live,4)),1.6,"glow");
      k.ball(at(u,live,5),3.3,"sun");
    }
  }
  function bath(k,[x,y,z],w,h,d,level,mat="water"){
    k.box([x,y-2,z],w+5,5,d+5,"slate");
    k.box([x,y-h/2,z],w,h,d,"glass");
    for(const a of [-1,1]){
      k.rod([x-w/2,y-h,z+a*d/2],[x+w/2,y-h,z+a*d/2],1.7,"chrome");
      k.rod([x+a*w/2,y-h,z-d/2],[x+a*w/2,y-h,z+d/2],1.7,"chrome");
    }
    if(level>0){
      k.box([x,y-4-level/2,z],w-4,level,d-4,mat);
      k.box([x,y-4-level,z+d/2-2],w-3,1.5,1.8,"ray");
    }
  }
  function jar(k,[x,y,z],r,h,level,mat="water"){
    k.lathe([x,y,z],[[0,0],[r-3,0],[r,3],[r,h-2],[r+2,h],[r-1,h+1],[r-1,h-3],[r-2,5],[0,5]],"glass");
    k.hoop([x,y-h,z],r+1,1.4,"chrome",[0,1,0]);
    if(level>0){
      k.rod([x,y-5,z],[x,y-5-level,z],r-2.5,mat);
      k.hoop([x,y-5-level,z],r-3,1.1,"ray",[0,1,0]);
    }
  }
  function thermo(k,[x,y,z],h,f,ref=null,mat="laser"){
    k.rod([x,y,z],[x,y-h-6,z],6,"glass");
    k.ball([x,y+4,z],9,"glass");
    ruler(k,[x+15,y-h,z-4],h,10,true,5,12);
    k.ball([x,y+4,z],5.8,mat);
    if(f!=null)k.rod([x,y,z],[x,y-h*f,z],3.6,mat);
    if(ref!=null)k.box([x+11,y-h*ref,z+4],21,3,3,"uv");
    if(f!=null)k.box([x+6,y-h*f,z+4],14,2,2,"sun");
  }
  kit.measureWaveTools={pi,tau,rad,range,sample,mix,blend,limit,polar,flat,pin,axle,foot,ruler,arc,dial,film,bath,jar,thermo};
})(window.ProbeLab);
