/* Geometry and notebook helpers. First usable evidence wins even if more
   measurements are made later. All the decisions stay with each instrument. */
(function(kit){
  "use strict";
  const {L,C,P,mint,gold,dim,steel,bg}=kit.art.tools;
  const pi=Math.PI,tau=2*pi,deg=pi/180;
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const round=(v,last)=>clamp(Math.round(v),0,last);
  const num=(v,d=2)=>String(+v.toFixed(d));
  const mix=(a,b,t)=>a+(b-a)*t;
  const pts=(last,point)=>Array.from({length:last+1},(_,i)=>point(i,i/last));
  const polar=(x,y,r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t)];
  const arc=(x,y,r,a,b,col=dim,w=2,n=40)=>P(pts(n,(_,u)=>polar(x,y,r,mix(a,b,u))),col,w);
  function scale(x1,y1,x2,y2,n,stride,h=7,col=dim){
    const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy);
    if(!d)return;
    L(x1,y1,x2,y2,col,1.5);
    for(let i=0;i<=n;i++){
      const x=x1+i*dx/n,y=y1+i*dy/n,f=(i%stride===0||i===n?1:.52)*h/d;
      L(x,y,x-f*dy,y+f*dx,col,i%stride?1.1:1.8);
    }
  }
  function diamond(x,y,r=5,c=gold){
    P([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],c,1,c,true);
  }
  function mark(x,y,c=mint,r=5){C(x,y,r+1,bg,c,1.5);C(x,y,.65*r,c);}
  function duo(c,test=()=>true){
    const a=c.rows;
    for(let j=1;j<a.length;j++)for(let i=0;i<j;i++)if(test(a[i],a[j]))return [a[i],a[j]];
    return null;
  }
  function triple(c,test){
    const a=c.rows;
    for(let k=2;k<a.length;k++)for(let j=1;j<k;j++)for(let i=0;i<j;i++){
      const rows=[a[i],a[j],a[k]].sort((v,w)=>v.i-w.i);
      if(test(...rows))return rows;
    }
    return null;
  }
  const keys=rows=>rows.map(r=>r.k);
  const reading=r=>r.ys[0];
  const near=(a,b,e)=>Math.abs(a-b)<=e+1e-9;
  const unit=(v,s,d=2)=>num(v,d)+" "+s;
  const verdict=(ok,value,note)=>({ok,note:value+" · "+note});
  kit.inquiryWave={pi,tau,deg,clamp,round,num,mix,pts,polar,arc,scale,diamond,mark,duo,triple,keys,reading,near,unit,verdict};
})(window.ProbeLab);
