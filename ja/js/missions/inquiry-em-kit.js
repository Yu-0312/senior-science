/* First qualifying evidence is stable when another reading arrives.
 * Numerical decisions use only the values visible in the notebook. */
(function(kit){
  "use strict";
  const {L,C,R,W,mint,gold,ink,dim,steel,bg}=kit.art.tools;
  const num=(v,n=2)=>String(+v.toFixed(n));
  const pm=(v,n=2)=>(+v.toFixed(n)>0?"+":"")+num(v,n);
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const snap=(x,n)=>clamp(Math.round(x),0,n);
  const list=(last,f)=>Array.from({length:last+1},(_,i)=>f(i));
  const curve=(last,f)=>list(last,i=>f(i/last));
  function pair(rows,accept=()=>true){
    for(let j=1;j<rows.length;j++)for(let i=0;i<j;i++)if(accept(rows[i],rows[j]))return [rows[i],rows[j]];
  }
  function triple(rows,accept=()=>true){
    for(let k=2;k<rows.length;k++)for(let j=1;j<k;j++)for(let i=0;i<j;i++)
      if(accept(rows[i],rows[j],rows[k]))return [rows[i],rows[j],rows[k]];
  }
  const grid=(u,v,project)=>list(u,i=>list(v,j=>[...project(i,j),i,j])).flat();
  const turn=(cx,cy,r,t)=>[cx+r*Math.cos(t),cy+r*Math.sin(t)];
  const arc=(cx,cy,r,start,end,n=32)=>curve(n,u=>turn(cx,cy,r,start+u*(end-start)));
  function card(x,y,w,h,c=steel){R(x,y,w,h,"#10243a",c,10);}
  function post(x,y,c=gold,r=5){C(x,y,r+1,bg,c,1.6);C(x,y,.46*r,c);}
  function stops(x,y,X,Y,n,jump=5,size=7,c=dim){
    const u=X-x,v=Y-y,d=Math.hypot(u,v)||1;
    for(let i=0;i<=n;i++){
      const a=x+u*i/n,b=y+v*i/n,h=(i%jump?.5:1)*size;
      L(a,b,a-v*h/d,b+u*h/d,c,1.4);
    }
  }
  kit.inquiryEM=Object.freeze({num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops});
})(window.ProbeLab);
