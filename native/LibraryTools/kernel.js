/* Threshold · local numerical instruments, readouts and evidence drawings.
   The native workspace owns the learner's state. The same kernel computes
   on-screen readings, the demonstration and the evidence check. No I/O. */
"use strict";
var window={ProbeLab:{}};
(function(kit) {
  const cases=new Map(),two=m=>m.kind==="D"||m.kind==="R";
  const key=(m,i,j)=>i+(two(m)?j*m.xs.length:0);
  const count=m=>m.xs.length*(two(m)?m.zs.length:1);
  const variants=m=>m.variants;
  function format(n){
    if(!Number.isFinite(n))throw Error("Reading out of range");
    return String(Number(n.toPrecision(4)));
  }
  function read(m,v,k){
    if(!Number.isInteger(k)||k<0||k>=count(m))throw RangeError(m.id);
    const i=k%m.xs.length,j=m.kind==="B"?v:Math.floor(k/m.xs.length);
    const x=m.xs[i].n,z=m.zs?.[j].n;
    const y=m.compute(x,z),ys=Array.isArray(y)?y:[y];
    return {k,i,j,x,z,ys,values:ys.map(format)};
  }
  const palette={mint:"#73eccb",gold:"#ffd27b",blue:"#79caff",red:"#ff887a",violet:"#c1a1ff",
    ink:"#ecf7ff",dim:"#90a8c2",steel:"#334d68",bg:"#0b1624"};
  const {mint,dim,steel,ink}=palette;
  let paper=[];
  function L(x,y,u,v,c=dim,w=2,dash=false){paper.push({p:[x,y,u,v],c,w,dash:!!dash});}
  function P(pts,c=mint,w=2,fill="none",closed=false){
    if(pts.length>1)paper.push({p:pts.flatMap(([x,y])=>[x,y]),c,w,fill,closed});
  }
  function C(x,y,r,fill=mint,c="none",w=2){paper.push({p:[x,y,r],fill,c,w});}
  function R(x,y,width,height,fill=steel,c="none",radius=4){paper.push({p:[x,y,width,height,radius],fill,c,w:1.6});}
  function W(x,y,text,c=ink,size=16){paper.push({p:[x,y],c,w:size,text:String(text)});}
  /*@geometry*/
  function paint(p,a,t){
    paper=[];
    try{p.draw(a.slice(),t);return paper;}finally{paper=[];}
  }
  const art={tools:{...palette,L,P,A,C,R,W,S,wave},paint};
  Object.assign(kit,{art,cases,two,key,count,variants,format,read});
})(window.ProbeLab);
