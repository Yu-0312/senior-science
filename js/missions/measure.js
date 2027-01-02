/* Map a lab's public dial settings to the hardware. The sample selector in
   an identification problem is private even after taking a measurement.
   Only free exploration exposes the sample selector on the apparatus. */
(function(kit){
  "use strict";
  function device(m){
    const twin=kit.two(m),blind=m.kind==="B"&&m.zs?.length>1;
    const xs=m.xs.map(a=>a.n),zs=twin?m.zs.map(a=>a.n):[],vs=blind?m.zs.map(a=>a.n):[];
    const controls=new Map();
    function bind(key,kind,i,map=controls){
      map.set(key,{key,kind,apply:true,i,stops:kind==="drag"&&key!=="xz"});
    }
    for(const key of ["x",...(twin?["z","xz"]:[])])bind(key,"drag");
    for(const [key,steps] of [["x",xs],["z",zs]])steps.forEach((_,i)=>bind(key+i,"step",i));
    bind("read","read");
    const freeControls=blind?new Map(controls):controls;
    if(blind){
      bind("v","drag",undefined,freeControls);
      vs.forEach((_,i)=>bind("v"+i,"step",i,freeControls));
    }
    const shortVName=blind&&!/\/\s*[（(][^）)]*[）)]\s*$/.test(m.z)?m.z.replace(/\s*[（(][^）)]*[）)]\s*$/,"").trim():m.z;
    const limit=(u,n)=>Math.max(0,Math.min(n-1,Math.round(u)));
    function from(k){
      const i=k%xs.length,j=twin?Math.floor(k/xs.length):0;
      return {i,j,x:xs[i],z:twin?zs[j]:null};
    }
    function select(k,key,value){
      let {i,j}=from(k);
      const c=controls.get(key);
      if(!c||key==="read")return k;
      const point=value?.[0]??c.i;
      if(key[0]==="z")j=point??((j+1)%zs.length);
      else i=point??((i+1)%xs.length);
      if(key==="xz"&&value)j=value[1];
      if(!Number.isFinite(i)||!Number.isFinite(j))return k;
      return kit.key(m,limit(i,xs.length),twin?limit(j,zs.length):0);
    }
    function selectVariant(v,key,value){
      if(!blind)return v;
      const c=freeControls.get(key);
      if(!c||key[0]!=="v")return v;
      const point=value?.[0]??c.i;
      const next=point??((v+1)%vs.length);
      if(!Number.isFinite(next))return v;
      return limit(next,vs.length);
    }
    function frame(s,k,t=1,free=false){
      const show=free||s.rows.includes(k),ref=s.reference;
      const reference=s.rows.includes(ref)?{...from(ref),ys:kit.read(m,s.v,ref).ys.slice()}:null;
      const base={...from(k),xs:xs.slice(),zs:zs.slice(),show,ys:show?kit.read(m,s.v,k).ys.slice():null,t:show?t:0,reference};
      const reveal=free===true&&blind;
      if(reveal){
        base.v=s.v;
        base.vs=vs.slice();
        base.vLabel=m.z+" · "+m.zs[s.v].text;
        base.vShort=shortVName+" "+m.zs[s.v].text;
      }
      const reading=m.x+" "+m.xs[base.i].text+(twin?" · "+m.z+" "+m.zs[base.j].text:reveal?" · "+m.z+" "+m.zs[s.v].text:"");
      return {state:{base,prior:[]},controls:reveal?freeControls:controls,reading};
    }
    return {frame,select,selectVariant,from,controls};
  }
  // Registration order is shared with catalog.js. Each file covers
  // one contiguous class set. Only the requested set needs to be read.
  function source(id){
    const i=kit.catalog.findIndex(row=>row[0]===id);
    if(i<0)return null;
    const [team,at,size]=i<72?["mech",i,24]:i<155?["wave",i-72,28]:["em",i-155,24];
    const prefix="js/missions/measure-"+team+"-";
    return {team,kit:prefix+"kit.js",module:prefix+(1+Math.floor(at/size))+".js"};
  }
  kit.measure={device,source};
})(window.ProbeLab);
