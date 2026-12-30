/* Shared geometry and observation helpers. The inquiry sees only displayed readings. */
(function(kit){
  "use strict";
  const {L,C,R,P,W,dim,steel,bg,ink,mint}=kit.art.tools;
  const {axis,handle}=kit.inquiry;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const snap=(v,last)=>clamp(Math.round(v),0,last);
  const seq=(last,f)=>Array.from({length:last+1},(_,i)=>f(i));
  const n=(v,d=2)=>Number(v.toFixed(d));
  const text=(s,...v)=>s.replace(/@(\d+)/g,(_,i)=>v[i]);
  const deg=d=>d*Math.PI/180;
  const arc=(last,x,y,r,a,b)=>seq(last,i=>{
    const u=deg(a+(b-a)*i/last);
    return [x+r*Math.cos(u),y+r*Math.sin(u)];
  });
  // Earliest complete pair stays in use when another reading is recorded.
  function pair(rows,ok=()=>true){
    for(let j=1;j<rows.length;j++)for(let i=0;i<j;i++){
      const a=rows[i],b=rows[j];
      if(ok(a,b))return [a,b];
      if(ok(b,a))return [b,a];
    }
  }
  // A dense rectangular instrument can be reached without allocating a pad
  // with thousands of sample points on every pointer movement.
  function xy(a,i,j,X,Y,x0,y0,dx,dy,color=mint){
    return handle([i,j],x0+dx*a[i],y0+dy*a[j],(v,[x,y],[u,w])=>{
      v[i]=snap(v[i]+(x-u)/dx,X);
      v[j]=snap(v[j]+(y-w)/dy,Y);
      return v;
    },color);
  }
  // Unit labels and integer index rounding are shared by all input methods.
  const scale=(label,last,start,v,unit="")=>axis(label,last,start,i=>n(v(i),4)+unit);
  function ticks(points,every=1,major=5,size=5,color=dim){
    for(let i=0;i<points.length;i+=every){
      const [x,y]=points[i],[a,b]=points[Math.max(0,i-1)],[u,v]=points[Math.min(points.length-1,i+1)];
      const f=(i%major?size*.52:size)/(Math.hypot(u-a,v-b)||1);
      L(x-f*(v-b),y+f*(u-a),x+f*(v-b),y-f*(u-a),color,i%major?1:1.8);
    }
  }
  function dial(points,x,y,index,step,color=mint){
    P(points,steel,7);P(points,dim,1.5);ticks(points,1,step,6);
    const [u,v]=points[index];
    L(x,y,u,v,color,3);C(x,y,7,steel,color);C(x,y,2,ink);
  }
  function cart(x,y,color=mint,w=34){
    R(x-w/2,y-17,w,11,steel,color,3);
    for(const u of [x-.28*w,x+.28*w])C(u,y-4,4,bg,color,1.8);
  }
  kit.inquiryMech={clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart};
})(window.ProbeLab);
