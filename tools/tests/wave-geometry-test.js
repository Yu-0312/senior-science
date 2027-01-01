/* Portable test for the scientific conventions and moving parts introduced
 * in the R43 wave set. Run from a site root. Uses no renderer or screenshots.
 * node qa/wave-geometry-test.js  (or tools/tests/wave-geometry-test.js)
 */
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({window:{}});
for(const file of ["engine","scene","studio","spatial","wave-studio","wave-solids","focus-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+file+".js","utf8"),ctx,{filename:file});
}
const {spatial:B,studio:S}=ctx.window.ProbeLab;
const rad=Math.PI/180,near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" differs from "+b);
const covered=new Set();
let checks=0;
function lab(id,stage=0){
  const spec=S.labs.get(id),seed=S.history(spec,spec.example).find(row=>row.state.prior.length===stage).state;
  return (base=seed.base)=>{
    covered.add(id);checks++;
    const values=Object.assign([...seed.base],base);
    const frame=S.frame(spec,{base:values,prior:seed.prior});
    return B.build(id,frame).forms;
  };
}
{
  const draw=lab("damped-oscillation");
  for(let mask=0;mask<16;mask++){
    const switches=Array.from({length:4},(_,i)=>(mask>>i)&1);
    const forms=draw(switches),traces=forms.filter(o=>o.kind==="path"&&["red","blue"].includes(o.mat));
    assert.equal(traces.length,4);
    let amplitude=16;
    for(const [i,f]of traces.entries()){
      assert.equal(f.mat,switches[i]?"red":"blue");
      near(f.points[0][1],109-3.6*amplitude);
      if(switches[i])amplitude/=2;
      near(f.points.at(-1)[1],109-3.6*amplitude);
    }
  }
}
{
  const draw=lab("spring-measure-k");
  for(let peak=0;peak<=7;peak++)for(let force=0;force<=peak;force++){
    const rods=draw([force,peak,0,0,0,0,0,0]).filter(f=>f.kind==="rod"&&f.a[0]===89);
    const pan=rods.find(f=>f.r===18&&f.mat==="brass");
    const discs=rods.filter(f=>f.r===14);
    assert.equal(discs.length,force);
    near(pan.a[1],86+3.7*(force*4+2*Math.max(0,peak-4)));
    assert(pan.b[1]<220);
    for(const r of discs)assert(r.a[1]<pan.a[1]&&r.b[1]<r.a[1]);
  }
}
{
  const draw=lab("gas");
  for(let n=1;n<=11;n++)for(const T of [300,600,900])for(const open of [0,1]){
    const forms=draw([n,T,open]);
    const cloud=forms.filter(f=>f.kind==="ball"&&[8,11].includes(f.r));
    assert.equal(cloud.length,12);assert.equal(cloud.filter(f=>f.at[0]<240).length,n);
    for(const f of cloud){
      const [x,y,z]=f.at;
      assert(x>47&&x<433&&Math.abs(x-240)>f.r&&y>47&&y<172&&Math.abs(z)<53);
    }
    if(!open&&n===6)for(const side of [-1,1]){
      const particles=cloud.filter(f=>(f.at[0]-240)*side>0);
      assert(particles.some(f=>f.at[1]>130)&&particles.some(f=>f.at[1]<80));
    }
  }
}
{
  const draw=lab("continuity-hydraulic");
  for(let t=0;t<=8;t++){
    const forms=draw([0,t,t,0,0]);
    const [input,load]=forms.filter(f=>f.kind==="rod"&&f.mat==="water"&&f.a[1]===200);
    near((load.r/input.r)**2,2);
    near((input.b[1]-109)*input.r**2,(185-load.b[1])*load.r**2);
  }
}
{
  const draw=lab("u-tube-manometer");
  for(let oil=0;oil<=5;oil++)for(let p=0;p<=1500;p+=50){
    const forms=draw([oil,p,800]);
    const [left,right]=forms.filter(f=>f.kind==="hoop"&&f.r===15.3);
    const dh=left.at[1]-right.at[1];
    near(dh,(oil*800-p)/25);
    const arrows=forms.filter(f=>f.kind==="rod"&&f.end===0&&f.a[0]===182);
    assert.equal(arrows.length,dh===0?0:2);
    if(dh)near(arrows[0].b[1]-arrows[1].b[1],dh);
  }
}
{
  const draw=lab("four-stroke-engine");
  for(const gear of [1,2,3])for(let turn=0;turn<=180;turn+=15){
    const forms=draw([gear,turn,0,0,0,0]),shafts=forms.filter(f=>f.kind==="rod"&&f.mat==="sun"&&f.a[1]===103&&f.a[2]===14);
    assert.equal(shafts.length,2);
    for(const [j,rod]of shafts.entries()){
      const x=rod.b[0]-rod.a[0],y=rod.a[1]-rod.b[1];
      const r=j?16*gear:16,angle=rad*turn/(j?gear:1);
      near(x,r*Math.sin(angle));near(y,r*Math.cos(angle));
    }
  }
}
{
  const forms=lab("double-slit")();
  const rays=forms.filter(f=>f.kind==="rod"&&[215,272].includes(f.a[0])&&[272,382].includes(f.b[0]));
  assert.equal(rays.length,8);assert(rays.every(f=>f.mat==="sun"));
  const peak=forms.find(f=>f.kind==="lightStrip").pixels[36];
  assert.equal(peak,0xffc446);
}
{
  for(const [stage,apex] of [8,10].entries()){
    const forms=lab("dispersion",stage)();
    const lines=forms.filter(f=>f.kind==="rod"&&f.a[0]>135&&f.a[0]<150&&f.b[0]===205);
    assert.equal(lines.length,4);
    for(const [j,line]of lines.entries()){
      const [x,y]=line.a;
      near(x,135+(y-43)*Math.tan(rad*apex/2));
      const angle=Math.atan2(line.b[1]-y,205-x)/rad;
      near(angle,[.5*apex-.2,.5*apex,.55*apex,.55*apex+.2][j]);
      if(j===1||j===2)assert.equal(line.mat,j===1?"laser":"ray");
      if(stage)assert(!forms.some(o=>o.kind==="rod"&&o.a[0]===205&&o.b[0]===310));
    }
  }
}
{
  const draw=lab("critical-angle");
  for(const n of [100,133])for(let angle=15;angle<=75;angle++){
    const forms=draw([n,angle,20,-1,-1,280,42,-1,-1,0]);
    const s=150*Math.sin(rad*angle)/n,tip=forms.find(f=>f.kind==="rod"&&f.mat==="ray"&&f.end===0);
    assert.equal(!!tip,s<=1);
    if(tip)near((tip.b[0]-240)/86,s);
  }
}
{
  const draw=lab("rgb-color-mixing");
  for(let r=0;r<=12;r++)for(let g=0;g<=12-r;g++){
    const forms=draw([r,g,4,0,0]),filter=forms.filter(f=>f.kind==="rod"&&f.mat.startsWith("#"));
    assert.equal(filter.length,3);assert.equal(filter[0].mat,filter[1].mat);
    const spot=filter[0].b,axis=spot.map((v,i)=>v-filter[0].a[i]);
    const rays=forms.filter(f=>f.kind==="rod"&&["laser","glow","ray"].includes(f.mat)&&f.b[1]>120&&f.b[1]<160&&f.a[1]<93);
    assert.equal(rays.length,[r,g,12-r-g].filter(v=>v>0).length);
    for(const ray of rays)near(ray.b.reduce((sum,v,i)=>sum+(v-spot[i])*axis[i],0),0);
  }
}
{
  const draw=lab("brewster-angle"),matches=[];
  for(let i=15;i<=78;i++){
    const forms=draw([i,90,0,0]);
    const mark=forms.filter(f=>f.kind==="path"&&f.points[0][0]>233&&["sun","chalk"].includes(f.mat));
    assert.equal(mark.length,1);
    const theta=180-i-Math.asin(Math.sin(i*rad)/1.5)/rad;
    const corner=mark[0].points.length===3;
    assert.equal(corner,Math.abs(theta-90)<=2);
    if(corner)matches.push(i);
    const unit=([x,y])=>[(x-233)/Math.hypot(x-233,y-154),(y-154)/Math.hypot(x-233,y-154)];
    const [a,b]=[unit(mark[0].points[0]),unit(mark[0].points.at(-1))];
    near(a[0]*b[0]+a[1]*b[1],Math.cos(rad*theta));
  }
  assert.deepEqual(matches,[55,56,57]);
}
console.log("Wave apparatus geometry",covered.size,"labs,",checks,"configurations");
