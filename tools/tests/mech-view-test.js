// Mechanical controls whose old pickup points or labels were hidden.
// Run node tools/tests/mech-view-test.js from the repository root.
// The actual software renderer projects all the grips, with no browser,
// special camera formula, profile or downloadable test assets.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd();
const load=file=>fs.readFileSync(path.join(root,"js",file+".js"),"utf8");
const surface={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const document={createElement(){return {dataset:{},getContext:key=>key==="2d"?surface:null};}};
const window={};
function run(src){return new Function("window","self","document",src)(window,window,document);}
window.THREE=run(load("vendor/three-lab.min")+"\nreturn THREE;");
for(const name of ["engine","catalog","scene","studio","mech","mech-studio","spatial","hardware","mech-solids",
  "field",...["control","limit","signal"].flatMap(type=>["field-mech-"+type,"field-mech-"+type+"-solids"])])
  run(load("missions/"+name));
const {studio:S,spatial:B,fieldwork:F,inputs}=window.ProbeLab;
const {min,max,abs,hypot,sqrt,PI,sin,cos}=Math;
const display=B.create();
function studio(id,base,prior=[]){
  const spec=S.labs.get(id);
  return B.build(id,S.frame(spec,base?{base,prior}:spec.initial));
}
function field(id,v,pick){
  const spec=F.labs.get(id).scenarios[v],q=inputs(spec,pick);
  const controls=new Map(spec.axes.map((a,i)=>["a"+i,{label:a.label,kind:"drag",apply:true,index:i}]));
  return B.build("field-"+id,{state:{base:{v,q,sent:false,t:0},prior:[]},controls});
}
function project(m,width=277,height=248){
  const {az,el}=m.camera;
  display.paint(m,{width,height,dpr:1,az,el});
  return p=>{
    const [x,y]=display.project(p);
    return [x*width,y*height];
  };
}
const grip=(m,key)=>m.parts.find(g=>g.key===key);
const close=(x,y)=>assert(abs(x-y)<1e-7,x+" ≠ "+y);
function unique(m,fn){
  const found=m.forms.filter(fn);assert.equal(found.length,1,m.id+" "+fn);
  return found[0];
}
// The cursor moves by the same number of centimetres as the suspended
// mass. At zero travel the fixed fork and cursor have distinct surfaces.
for(const n of [1,6,10,15]){
  const m=studio("table-hanger",[n,1]);
  const pin=unique(m,o=>o.kind==="box"&&o.mat==="mint"&&o.at[1]===84);
  const fork=m.forms.filter(o=>o.kind==="box"&&o.mat==="blue"&&o.at[1]===84);
  assert.equal(fork.length,2);
  assert(fork.every(o=>o.at[2]+o.d/2<=pin.at[2]-pin.d/2));
  close(pin.at[0]-79,.48*50*max(0,.49*(n-5))*.8**2);
}
// Weight and the balancing friction share one scale in newtons.
for(const n of [0,1,2,3]){
  const m=studio("wall-friction",[80,n]);
  const head=mat=>unique(m,o=>o.kind==="rod"&&o.end===0&&o.mat===mat&&o.b[2]>70).b;
  close((head("sun")[1]-head("mint")[1])/3.4,20+5*n);
}
// A negative second force need not produce negative final velocity.
for(const [a,b] of [[2,-2],[-8,-4],[4,6]]){
  const m=studio("impulse",[a,b]);
  for(const [c,v]of [["sun",3+a*.5],["glow",3+(a+b)*.5]]){
    const tip=unique(m,o=>o.kind==="rod"&&o.end===0&&o.mat===c&&o.b[2]===-16);
    close((tip.b[0]-154)/16,v);
  }
}
// Project the worst triangular profile in front of its impulse graph.
// The leftmost grid column must remain clear of every possible peak.
{
  const m=studio("force-time-profile",[2.5,10,5]),xy=project(m,299,268);
  const trace=unique(m,o=>o.kind==="path"&&o.mat==="glow").points;
  const follower=grip(m,"peak"),x=xy(follower.at)[0],origin=xy(trace[0]);
  assert(origin[0]>x+26,"spring or cam can obscure J(t)");
  close(trace.at(-1)[1],trace[0][1]-4*25); // triangle area in N·s
  const sample=unique(m,o=>o.kind==="ball"&&o.mat==="sun");
  close((sample.at[0]-trace[0][0])/(trace.at(-1)[0]-trace[0][0]),2/5);
}
for(const bulb of [0,1])for(let m=0;m<=100;m+=5){
  const board=studio("energy-forms",[m,bulb]);
  for(const [material,joules] of [["mint",m*.8],["sun",(100-m)*(bulb?.4:.2)],["copper",m*.2+(100-m)*(bulb?.6:.8)]]){
    const bar=board.forms.find(o=>o.kind==="box"&&o.mat===material&&o.w===36&&o.at[2]===35);
    close((bar?.h||0)/.7,joules);
  }
}
// The area disc and the adjustable blade must have the same radius.
// Check both extreme yaw angles, not just the front view.
for(const yaw of [-80,-30,0,45,80])for(const r of [1,2,3,4]){
  const m=studio("wind-turbine",[yaw,r]);
  const disc=unique(m,o=>o.kind==="rod"&&o.mat==="haze"&&o.r===21*r);
  const rim=unique(m,o=>o.kind==="hoop"&&o.mat==="blue"&&o.r===disc.r);
  const tip=grip(m,"blade").at.map((p,i)=>p-rim.at[i]);
  close(hypot(...tip),disc.r);
  close(tip.reduce((s,v,i)=>s+v*rim.normal[i],0),0);
  close(rim.normal[0],-cos(yaw*PI/180));
  close(rim.normal[2],-sin(yaw*PI/180));
}

// Project a possible end pose while the camera remains on the start pose.
// The two foci, total cord length and the semiminor rule are independent
// checks. Compare legal one-stroke changes of a or c, never both at once.
const states=[];
for(let c=.5;c<=3;c+=.5)for(let a=max(2,c+1);a<=4.5;a+=.25){
  const b=sqrt(a*a-c*c),h=sqrt(19*19-9*9),samples=[];
  for(let deg=0;deg<360;deg+=3){
    const t=deg*PI/180,x=173+19*c+19*a*cos(t),y=123-9*b*sin(t),z=-h*b*sin(t);
    samples.push([x,y,z]);
    if(deg>=42&&deg<=138)samples.push([x,y-h*45/19,z+9*45/19]);
  }
  states.push({a,c,b,samples});
}
let edge=Infinity;
for(const {a,c,b} of states){
  const m=studio("kepler-orbits",[a-c,a+c,90,42]);
  const pencil=grip(m,"string");
  const cord=x=>hypot(x-pencil.at[0],123-pencil.at[1],pencil.at[2]);
  close(cord(173)+cord(173+38*c),38*a);
  const tips=m.forms.filter(o=>o.kind==="rod"&&o.mat==="blue"&&o.r===1.38);
  assert.equal(tips.length,2);
  close(hypot(...tips[0].a.map((v,i)=>v-tips[1].a[i])),38*b);
  for(const [w,h] of [[299,268],[540,310]]){
    const xy=project(m,w,h);
    for(const next of states)if(next.a===a||next.c===c){
      for(const pt of next.samples){
        const [x,y]=xy(pt);
        edge=min(edge,x,w-x,y,h-y);
      }
    }
  }
}
assert(edge>9,"an allowed reach of the drawing compass leaves the frame");
// On a narrow screen an adjacent sampling interval once put both grips
// under the same fingertip. Also check all orientations of the linked
// inner and outer probes without changing their physical separation.
function separation(m){
  const xy=project(m),[a,b]=m.parts.filter(p=>p.kind).map(p=>xy(p.at));
  return hypot(a[0]-b[0],a[1]-b[1]);
}
for(const v of [0,1,2])for(let i=0;i<12;i++){
  const m=field("water-rocket",v,[i,i+1]);
  assert(separation(m)>40,"water rocket sampling grips too close");
}
for(let i=0;i<14;i++){
  const m=field("centripetal",0,[4,i]);
  const [p,q]=m.parts.filter(o=>o.key==="a0");
  close(hypot(p.at[0]-q.at[0],p.at[2]-q.at[2]),30);
  assert(separation(m)>14,"linked probes cover one another");
}
for(let i=0;i<9;i++){
  const m=field("angular-momentum",0,[i,i]);
  for(const p of m.parts){
    const [x,y,z]=p.at;
    close(hypot(y-112,z+16),79);
    assert(x>(p.key==="a0"?145:329),"hand behind flywheel");
    for(const [j,mark] of p.points.entries()){
      close(mark[3],j);
      if(j===i)assert(mark.slice(0,3).every((u,n)=>u===p.at[n]));
    }
  }
}
display.release();
console.log("Mechanics projection checks passed",states.length,"orbit settings, minimum centre clearance",edge.toFixed(2),"px");
