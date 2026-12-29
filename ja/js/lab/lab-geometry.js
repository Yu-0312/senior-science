/* A side elevation of the user's board. Units and all connection points
   come from the editor. Depth belongs to the hardware, not to the solver. */
(function(LAB,B) {
  "use strict";
  const T=LAB.types, U=LAB.util, tau=2*Math.PI;
  const color=nm=>!nm?"chalk":nm<452?"uv":nm<502?"ray":nm<563?"glow":nm<586?"sun":nm<614?"hot":"laser";

  // Clip an exiting ray at the working area. Its far endpoint in the solver
  // intentionally lies well beyond the board and must not set the camera.
  function clip(ray,b) {
    const {x1,y1,x2,y2}=ray, dx=x2-x1,dy=y2-y1;
    let lo=0,hi=1;
    for(const [p,d,m,M] of [[x1,dx,b.x0,b.x1],[y1,dy,b.y0,b.y1]]) {
      if(!d){if(p<m||p>M)return null;continue;}
      const a=(m-p)/d,c=(M-p)/d;
      lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
    }
    return lo<hi?[lo,hi].map(t=>[x1+t*dx,y1+t*dy,0]):null;
  }

  B.solid("lab-board",(k,{state,rays,bounds:b,world,endsOf,terms,termPos,inspect})=>{
    const W=b.x1-b.x0,H=b.y1-b.y0,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
    const f=420/Math.max(W,1.65*H,100);
    const point=([x,y,z=0])=>[240+(x-cx)*f,120+(y-cy)*f,z*f];
    const box=(at,w,h,d,m,roll=0)=>k.box(point(at),w*f,h*f,d*f,m,roll);
    const ball=(at,r,m)=>k.ball(point(at),r*f,m);
    const rod=(a,b,r,m,e=r)=>k.rod(point(a),point(b),r*f,m,e*f);
    const hoop=(a,r,t,m)=>k.hoop(point(a),r*f,t*f,m);
    const path=(p,r,m)=>k.path(p.map(point),r*f,m);
    const prism=(list,z,d,m)=>k.prism(list.map(p=>point(p).slice(0,2)),z*f,d*f,m);
    const loc=(e,z=0)=>[e.x,e.y,z];
    const items=state.items,detail=items.length<45;
    k.view(21,14,[240,120,-3*f],440);
    if(items.some(it=>T[it.type].cat==="mech")){
      k.baseplate(240,point([cx,world.floor])[1],W*f,Math.min(130,62*f));
    }
    if(items.some(it=>["elec","optics"].includes(T[it.type].cat))){
      box([cx,cy,-14],W,H,3,"dark");
      for(const x of [b.x0+5,b.x1-5])for(const y of [b.y0+5,b.y1-5])
        rod([x,y,-13],[x,y,-11.7],1.6,"steel");
    }
    const labels=items.filter(it=>it.id===inspect);
    const highlighted=new Set(labels.concat(items.filter(it=>T[it.type].cat!=="tool"),items)
      .filter((it,i,list)=>list.indexOf(it)===i).slice(0,3));
    for(const it of items){
      const d=T[it.type], {type:t,x,y,p,rt={}}=it, a=it.a||0;
      const {w,h}=d.size?.(it)||{};
      const L=(u=0,v=0,z=0)=>loc(U.local(it,u,v),z);
      const E=endsOf(it).map(e=>loc(e));
      const [A,D]=E;
      const at=(s,z=0)=>[A[0]*(1-s)+D[0]*s,A[1]*(1-s)+D[1]*s,z];
      const base=(ww,hh)=>box(L(0,0,-7.7),ww,hh,9.6,"slate",a);
      let labelPoint=d.connector&&t!=="sensor"?(D?at(.5):A):L();
      if(d.card&&y<world.floor&&items.some(obj=>T[obj.type].cat==="mech")){
        rod([x,y,-10],[x,world.floor,-10],1.08,"slate");
        rod([x,y,-11],[x,y,0],1.58,"steel");
        rod([x,world.floor-1,-10],[x,world.floor,-10],6,"dark");
      }
      if(d.circuit){
        base(w+3,h+2);
        for(const [idx,e] of terms(it).entries()){
          rod(loc(e,-3),loc(e,2),1.7,idx===0?"red":"rubber");
          rod(loc(e,2),loc(e,4),1,"brass");
        }
      }else if(d.cat==="optics"){
        rod(L(0,0,-13),L(0,0,-4),2,"slate");
      }
      switch(t){
        case "ball":
          ball(L(),p.r,"mint");
          if(detail)rod(L(0,0,p.r*.95),L(0,0,p.r*1.01),p.r*.22,"ceramic");
          break;
        case "block":case "plank":{
          const depth=t==="block"?Math.min(w,22):26;
          box(L(),w,h,depth,t==="block"?"wood":"steel",a);
          if(detail)box(L(0,h*.3,depth/2),w*.89,h*.07,.3,t==="block"?"brass":"slate",a);
          break;
        }
        case "cart":
          box(L(0,-1.5),w,8.8,12,"blue",a);
          box(L(0,-5.2),w*.82,1.4,11,"steel",a);
          for(const side of [-1,1])for(const z of [-6,6]){
            const u=w*.32*side;
            rod(L(u,2.7,z-1.1),L(u,2.7,z+1.1),3.3,"rubber");
            if(detail)rod(L(u,2.7,z-1.35),L(u,2.7,z+1.35),1.6,"brass");
          }
          break;
        case "weight":
          rod(L(0,-h*.5),L(0,h*.5),w*.48,"steel");
          rod(L(0,-h*.32),L(0,h*.28),w*.502,"brass");
          hoop(L(0,-h*.53),w*.12,.45,"dark");break;
        case "ramp":{
          const v=d.verts(it).map(q=>L(q.x,q.y));
          prism(v,0,25,"wood");
          path(v.concat([v[0]]).map(p=>[p[0],p[1],12.6]),.66,"brass");
          break;
        }
        case "hook":case "pulley":{
          if(y<world.floor)k.stand(point([x,y])[0],point([x,y])[1],-20*f,point([x,world.floor])[1]);
          rod([x,y,-20],[x,y,4],1.6,"chrome");
          if(t==="hook"){
            box(L(0,-3),14,3,8,"steel",a);hoop(L(),2,.76,"brass");break;
          }
          const r=p.r;
          rod(L(0,0,-2.5),L(0,0,2.5),r*.96,"slate");
          for(const z of [-2.5,2.5])hoop(L(0,0,z),r,.7,"brass");
          rod(L(0,0,2.5),L(0,0,3.8),r*.28,"steel");
          for(let j=0;j<4;j++){
            const g=tau*j/4+(rt.spin||0);
            rod(L(0,0,2.7),L(r*Math.cos(g),r*Math.sin(g),2.7),.64,"brass");
          }
          const arc=Array.from({length:25},(_,i)=>[x-r*Math.cos(i*Math.PI/24),y-r*Math.sin(i*Math.PI/24),0]);
          path([A,...arc,D],.46,"ceramic");labelPoint=L();break;
        }
        case "rope":
          rod(A,D,.5,"ceramic");break;
        case "spring":case "gauge":{
          const gauge=t==="gauge";
          rod(A,at(.1),.58,"steel");rod(at(.9),D,.58,"steel");
          k.coil(point(at(.1)),point(at(.9)),f*2.2,gauge?7:12,.47*f,gauge?"hot":"copper");
          if(gauge){
            rod(at(.08),at(.92),3,"glass");
            rod(at(.78),at(.88),2.82,"red");
          }
          break;
        }
        case "force":{
          const q=p.dir*U.DEG,len=Math.min(70,10+8*p.F);
          if(p.F>0)k.arrow(point([A[0],A[1],9]),point([A[0]+len*Math.cos(q),A[1]-len*Math.sin(q),9]),1.3*f,"laser");
          break;
        }
        case "battery":
          rod(L(-9),L(9),4.6,rt.short?"red":"blue");
          rod(L(-9),L(-4),4.72,"copper");rod(L(-10),L(-9),1.5,"steel");
          break;
        case "bulb":{
          box(L(0,4),12,4,6,"brass",a);
          ball(L(0,-2,1),6,rt.burnt?"smoke":"glass");
          if(!rt.burnt){
            const power=Math.max(0,Math.min(1,(rt.P||0)/p.Pr));
            path([L(-2,2,2),L(-1,-3,2),L(1,-3,2),L(2,2,2)],.48,power>.01?"sun":"steel");
            if(power>.005)ball(L(0,-2,2),4.5*Math.sqrt(power),power>.5?"sun":"hot");
          }
          break;
        }
        case "resistor":
          rod(L(-12),L(12),.65,"steel");rod(L(-7),L(7),3,"ceramic");
          if(detail)k.coil(point(L(-6)),point(L(6)),3.05*f,6,.4*f,"copper");break;
        case "rheostat":{
          const pos=-11+22*p.frac;
          rod(L(-12),L(12),3,"ceramic");
          k.coil(point(L(-11)),point(L(11)),3*f,15,.49*f,"copper");
          rod(L(-12,-4,2),L(12,-4,2),.78,"steel");
          box(L(pos,-2,3.7),2.5,7,2,"mint",a);break;
        }
        case "switch":
          rod(L(-10,0,2),L(p.closed?10:7,p.closed?0:-8,2),.97,"brass");
          ball(L(p.closed?9:6,p.closed?0:-7.5,2),1.7,"mint");break;
        case "ammeter":case "voltmeter":{
          const val=t==="ammeter"?rt.I:rt.V;
          const g=-2.49+1.84*Math.max(-.08,Math.min(1.05,(val||0)/Number(p.range)));
          rod(L(0,-1,-3),L(0,-1,2),8.3,"ceramic");
          hoop(L(0,-1,2),8.4,.6,t==="ammeter"?"mint":"hot");
          rod(L(0,2,2.5),L(8*Math.cos(g),2+8*Math.sin(g),2.5),.39,"red");
          break;
        }
        case "laser":
          rod(L(-11),L(9),2.6,"steel");rod(L(7),L(11),2.9,"rubber",1.3);
          box(L(0,-2.45),4,1.2,1.4,"red",a);break;
        case "beam":
          box(L(),10,h,7,"slate",a);
          for(let j=0;j<p.n;j++)rod(L(4,-p.width/2+j*p.width/(p.n-1)),L(6,-p.width/2+j*p.width/(p.n-1)),.89,"brass");
          break;
        case "point":
          ball(L(),3.7,"glass");ball(L(),1.9,"sun");break;
        case "convex":case "concave":{
          // The ray solver uses an ideal thin lens centred on this plane.
          const curve=side=>Array.from({length:25},(_,j)=>{
            const q=(j-12)/12;
            return L(side*(.9+2.7*(t==="convex"?1-q*q:q*q)),q*h/2);
          });
          const lens=curve(1).concat(curve(-1).reverse());
          prism(lens,0,11,"glass");
          path(lens.concat([lens[0]]).map(v=>[v[0],v[1],5.5]),.43,"ray");
          for(const y of [-h/2,h/2])box(L(0,y),8,1.7,13,"steel",a);
          break;
        }
        case "mirror":case "cmirror":case "vmirror":{
          const side=t==="cmirror"?-1:t==="vmirror"?1:0;
          const R=Math.max(2*(p.f||10),h*.6);
          const curve=offset=>Array.from({length:19},(_,i)=>{
            const v=(i/18-.5)*h;
            return L(offset+side*(R-Math.sqrt(R*R-v*v)),v);
          });
          prism(curve(0).concat(curve(1.9).reverse()),0,14,"chrome");
          prism(curve(1.9).concat(curve(3.1).reverse()),0,13,"slate");
          break;
        }
        case "prism":case "slab":case "semi":{
          const pts=d.polyLocal(it).map(q=>L(q.x,q.y));
          prism(pts,0,16,"glass");
          for(const z of [-8,8])path(pts.concat([pts[0]]).map(v=>[v[0],v[1],z]),.47,z>0?"ray":"steel");
          if(detail)for(const v of pts.length>5?[pts[0],pts.at(-1)]:pts)
            rod([v[0],v[1],-8],[v[0],v[1],8],.48,"steel");
          break;
        }
        case "screen":
          box(L(),1.4,h,15,"ceramic",a);
          for(const v of [-h/2,h/2])box(L(0,v),4,2,17,"steel",a);
          for(const hit of (rt.hits||[]).slice(0,80))
            if(Number.isFinite(hit.x)&&Number.isFinite(hit.y))ball(loc(hit),1.3,color(hit.nm));
          break;
        case "ruler":{
          const length=Math.hypot(D[0]-A[0],D[1]-A[1]);
          k.beam(point(at(0,13)),point(at(1,13)),5*f,1.2*f,"brass");
          const r=Math.atan2(D[1]-A[1],D[0]-A[0]);
          if(detail)for(let j=0;j<=length;j+=length>350?10:5){
            const c=at(j/Math.max(.01,length),13.7);
            box(c,.47,j%10===0?4.2:2,.22,"dark",r);
          }
          labelPoint=at(.5,14);break;
        }
        case "protractor":{
          const q=Math.atan2(A[1]-y,A[0]-x);
          const u=Math.atan2(D[1]-y,D[0]-x)-q;
          const turn=Math.atan2(Math.sin(u),Math.cos(u));
          const r=Math.min(22,Math.hypot(A[1]-y,A[0]-x),Math.hypot(D[1]-y,D[0]-x));
          rod([x,y,10],[A[0],A[1],10],.59,"ceramic");
          rod([x,y,10],[D[0],D[1],10],.59,"brass");
          path(Array.from({length:25},(_,i)=>[x+r*Math.cos(q+i*turn/24),y+r*Math.sin(q+i*turn/24),10]),.69,"sun");
          break;
        }
        case "stopwatch":{
          const angle=(rt.elapsed||0)*tau/60;
          rod(L(0,0,-3),L(0,0,2),11,"ceramic");
          hoop(L(0,0,2),11,.9,"brass");
          rod(L(0,-10),L(0,-13),1.7,"steel");
          rod(L(0,0,2.4),L(8*Math.sin(angle),-8*Math.cos(angle),2.4),.6,"red");
          if(detail)for(let j=0;j<12;j++)ball(L(9*Math.sin(j*tau/12),-9*Math.cos(j*tau/12),2.1),.55,"slate");
          break;
        }
        case "sensor":{
          box(L(),48,28,5,"slate",a);box(L(0,0,2.5),44,24,1,"rubber",a);
          if(A){
            path([L(0,14),[A[0],A[1],11]],.47,"mint");ball([A[0],A[1],11],1.6,"glow");
          }
          const data=(rt.samples||[]).slice(-100).map(s=>s[p.mode]).filter(Number.isFinite);
          const low=Math.min(...data,0),height=Math.max(...data,0)-low||1;
          if(data.length>1)path(data.map((v,j)=>L(-20+40*j/(data.length-1),10-20*(v-low)/height,3.4)),.56,"glow");
          break;
        }
        case "energy":{
          box(L(),44,28,5,"slate",a);box(L(0,0,2.5),40,24,1,"rubber",a);
          if(rt.E){
            const values=[rt.E.K,rt.E.Ug,rt.E.Us],max=Math.max(.001,...values.map(Math.abs));
            const base=Math.min(...values)<0?0:9;
            values.forEach((v,j)=>{
              const bar=(base===0?9:18)*v/max;
              box(L(-10+10*j,base-bar/2,3.3),6,Math.abs(bar),.9,["mint","hot","violet"][j],a);
            });
          }
          break;
        }
      }
      if(highlighted.has(it)&&labelPoint)k.mark(d.name,point(labelPoint));
    }
    for(const wire of state.wires){
      const a=termPos(wire.a),d=termPos(wire.b);if(!a||!d)continue;
      const r=Math.max(3,Math.min(16,Math.hypot(d.x-a.x,d.y-a.y)*.21));
      const pts=Array.from({length:11},(_,i)=>{
        const t=i/10;
        return [a.x+t*(d.x-a.x),a.y+t*(d.y-a.y),4+4*r*t*(1-t)];
      });
      path(pts,.72,Math.abs(wire.I)>1e-5?"mint":"copper");
    }
    // Coincident inputs in a spectrum represent white light. Draw them
    // only once, before the dispersive surface separates the wavelengths.
    const paths=new Map();
    for(const ray of rays){
      const pts=clip(ray,b);if(!pts)continue;
      const key=pts.flat().map(n=>n.toFixed(3)).join(",");
      const old=paths.get(key);
      paths.set(key,{pts,mat:old&&old.mat!==color(ray.nm)?"chalk":color(ray.nm)});
    }
    for(const {pts,mat} of paths.values())rod(pts[0],pts[1],.53,mat);
  });
})(window.PhysicsLabLab,window.ProbeLab.spatial);
