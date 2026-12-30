/* Mechanical parts for the electrical and atomic measurement benches.
   +x is right, +y down, +z towards the observer. Angular controls use
   clockwise bearings from the top. Distances are in instrument units. */
(function(kit){
  "use strict";
  const {PI,cos,sin,min,max,abs}=Math,tau=2*PI;
  const clip=(v,a=0,b=1)=>min(b,max(a,v)),radians=a=>a*PI/180;
  const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
  const polar=(x,y,r,a,z)=>[x+r*sin(a),y-r*cos(a),z];
  const ease=t=>t*t*(3-2*t);
  const sample=(q,n=0)=>q.show?q.ys[n]:null;
  const pin=(q,n=0)=>q.show&&q.reference?q.reference.ys[n]:null;
  // Each control is calibrated at the actual moving contact. Nonlinear
  // scales provide their own physical positions, including endpoints.
  function axis(k,q,name,point,key="x"){
    const i=key==="x"?q.i:q.j,list=key==="x"?q.xs:q.zs;
    const points=list.map((v,j)=>point(v,j));
    k.slide(name,points[i],key,points.map((p,j)=>[...p,j,0]));
    return points[i];
  }
  const cap=(k,x,y,z,r,d,c)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,c);
  function lug(k,x,y,z,c="brass",r=5){
    cap(k,x,y,z+1,r+1.8,3,"rubber");
    cap(k,x,y,z+5,r,7,c);
    cap(k,x,y,z+8.7,.46*r,.9,"dark");
    return [x,y,z+8];
  }
  function wire(k,a,b,c="rubber",drop=14,out=13,r=2.1){
    k.path(steps(14,t=>{
      const [x,y,z]=mix(a,b,t),w=4*t*(1-t);
      return [x,y+drop*w,z+out*w];
    }),r,c);
  }
  // A sealed resistance cartridge. The terminal bands are metal contacts,
  // not value codes. Sliding rheostats expose their winding separately.
  function cartridge(k,a,b,c="ceramic",r=7){
    const p=u=>mix(a,b,u);
    k.rod(a,b,1.8,"copper");k.rod(p(.19),p(.81),r,c);
    for(const d of [.2,.74])k.rod(p(d),p(d+.06),r+.6,"chrome");
  }
  function cell(k,x,y,z,h=88,r=14){
    const a=y-h/2,b=y+h/2;
    k.rod([x,b,z],[x,a,z],r,"slate");
    k.rod([x,a,z],[x,a+.22*h,z],r+.5,"hot");
    k.rod([x,a,z],[x,a-5,z],r*.45,"chrome");
    k.rod([x,b,z],[x,b+3,z],r*.8,"chrome");
    for(const [dy,s]of [[a+.11*h,1],[b-.14*h,-1]])sign(k,[x,dy,z+r+1],s,r*.67,s>0?"dark":"chalk");
  }
  function sign(k,[x,y,z],s,w=11,c="chalk"){
    k.box([x,y,z],w,w*.22,1.5,c);
    if(s>0)k.box([x,y,z],w*.22,w,1.5,c);
  }
  function fixture(k,x,y,z,w,h,d,c="slate"){
    k.box([x,y,z-d/2],w,h,d,c);
    k.box([x,y,z+1],w-5,h-5,2,"dark");
    for(const a of [-1,1])for(const b of [-1,1]){
      const X=x+a*(w/2-8),Y=y+b*(h/2-8);
      cap(k,X,Y,z+2.7,2.3,1.7,"steel");
      k.box([X,Y,z+3.7],3.4,.7,.5,"slate",a*b*.7);
    }
  }
  // Gold pivot, insulated handle and real contact gap.
  function knife(k,label,a,b,closed){
    for(const p of [a,b])cap(k,...p,6,7,"brass");
    const [x,y,z]=b,tip=closed?[x,y,z+4]:[x,y-19,z+16];
    k.beam([a[0],a[1],a[2]+4],tip,5,4,"brass");
    k.rod(mix(a,tip,.71),tip,5.7,closed?"glow":"red");
    k.mark(label,tip,"read");
  }
  function rule(k,a,b,n,step=5,h=8,c="ceramic"){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
    for(let i=0;i<=n;i++){
      const p=mix(a,b,i/n),l=i%step?h*.57:h;
      k.rod(p,[p[0]+dy/d*l,p[1]-dx/d*l,p[2]],i%step?.75:1.05,c);
    }
  }
  function wheel(k,q,label,x,y,z,r,key="x",from=-2.22,to=2.22,c="hot",angle){
    const values=key==="x"?q.xs:q.zs,j=key==="x"?q.i:q.j;
    const a=angle||((_,i)=>from+(to-from)*i/(values.length-1));
    const p=(v,i)=>polar(x,y,.85*r,a(v,i),z+17);
    values.forEach((v,i)=>k.rod(polar(x,y,r+3,a(v,i),z+2),polar(x,y,r+9,a(v,i),z+2),i===j?2:1.1,i===j?c:"ceramic"));
    cap(k,x,y,z+3,r+1,5,"rubber");cap(k,x,y,z+10,r,11,"steel");
    cap(k,x,y,z+15.7,r*.83,2,"slate");
    const grip=axis(k,q,label,p,key);
    k.rod([x,y,z+17],grip,2.1,c);
    k.ball(grip,3.5,"brass");
    return grip;
  }
  // A locked meter has no needle on its scale. Violet rim marks retain
  // earlier measurements without being confused with the live pointer.
  function gauge(k,x,y,z,w,value,lo,hi,reference=null,color="red",div=10){
    const h=w*.611,r=.417*w,py=y+h*.29;
    const p=(v,s,d)=>polar(x,py,r*s,2.3*((v-lo)/(hi-lo)-.5),z+d);
    k.box([x,y,z-6],w,h,15,"slate");
    k.box([x,y,z+2],w-5,h-5,3,"rubber");
    k.box([x,y,z+4],w-9,h-9,2,"ceramic");
    k.path(steps(32,t=>p(lo+(hi-lo)*t,1,5.4)),1.05,"dark");
    for(let i=0;i<=div;i++){
      const v=lo+(hi-lo)*i/div;
      k.rod(p(v,1,5.5),p(v,i%5?.9:.82,5.5),i%5?.85:1.25,"dark");
    }
    if(reference!=null)k.rod(p(reference,.92,7),p(reference,1.065,7),2.3,"violet");
    if(value!=null)k.rod([x,py,z+8],p(value,.94,8),1.65,color);
    cap(k,x,py,z+8,4,3,"brass");
    k.box([x,y,z+11],w-8,h-8,1.5,"glass");
    return p(value??lo,.94,8);
  }
  function flash(k,x,y,z,r,on,c="sun"){
    cap(k,x,y,z+2,r+3,6,"rubber");cap(k,x,y,z+5,r+1,4,"brass");
    k.ball([x,y,z+7],r,on?c:"slate",r,r*.62);
    k.ball([x,y,z+7],r*1.07,"glass",r*1.07,r*.74);
  }
  function field(k,x,y,z,s,r=6,c="ray"){
    k.hoop([x,y,z],r,1.1,c);
    if(s>0)cap(k,x,y,z,r*.37,2,c);
    else for(const d of [-1,1])k.rod([x-r*.65,y-d*r*.65,z],[x+r*.65,y+d*r*.65,z],1.1,c);
  }
  kit.measureEmTools=Object.freeze({tau,clip,radians,steps,mix,polar,ease,sample,pin,axis,cap,lug,wire,cartridge,cell,sign,fixture,knife,rule,wheel,gauge,flash,field});
})(window.ProbeLab);
