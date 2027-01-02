// Independent checks of the moving scales, charge records, detector shadows
// and field directions in the electricity and modern physics apparatus.
// Run with node tools/tests/em-appearance-test.js from the project root.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(process.env.PL_ROOT||path.resolve(__dirname,"../.."),"js/missions");
const app={};
for(const name of ["engine","catalog","scene","studio","em-studio","spatial","em-solids"]){
  new Function("window",fs.readFileSync(path.join(root,name+".js"),"utf8"))(app);
}
const {studio:S,spatial:B}=app.ProbeLab;
const {abs,sin,cos,PI,hypot}=Math,rad=a=>PI*a/180;
const near=(x,y)=>abs(x-y)<1e-7;
const close=(x,y,why="calibration")=>assert(near(x,y),why+" "+x+" ≠ "+y);
const states=new Map();
let frames=0;
function build(id,base,phase){
  const lab=S.labs.get(id);
  if(!states.has(id))states.set(id,S.history(lab,lab.example));
  const steps=states.get(id);
  const state=phase==null?steps.at(-1).state:steps.find(s=>s.state.prior.length===phase).state;
  const view=S.frame(lab,base?{base,prior:state.prior}:state);
  const model=B.build(id,view);
  frames++;
  return {...model,view,all:(kind,mat)=>model.forms.filter(f=>f.kind===kind&&(!mat||f.mat===mat))};
}
function meter(m,x,y,z,w,value){
  const pivot=y+w*.64*.31;
  const rods=m.all("rod").filter(f=>near(f.a[0],x)&&near(f.a[1],pivot)&&near(f.a[2],z+3.65));
  if(value==null){
    assert.equal(rods.length,0,"unmeasured quantity has a needle");
    assert(m.all("box","chalk").some(f=>f.at[0]===x&&near(f.at[1],y+.03*w)),"missing shutter");
    return;
  }
  assert.equal(rods.length,1,"ambiguous meter");
  const [u,v]=rods[0].b;
  close(Math.atan2(u-x,pivot-v)/.94,Math.max(-1,Math.min(1,value)),"needle");
  close(hypot(u-x,pivot-v),w*.46*.976,"needle length");
}

// Show a warning on the side of a genuine overrange only. Neither the
// resting shutter nor the roundoff in an exact full-scale reading counts.
{
  const checks=[
    ["current-balance",[1,-7,3,12.5],0],  // +260 μN·cm
    ["current-balance",[1,-8,3,12.5],1],
    ["current-balance",[-1,13,3,15],-1],
    ["motional-emf",[2,1,3,.1*3,-.1*3],0],
    ["meter-loading",[0,3,9,0,0,2,1.5],0],
    ["meter-loading",[0,3,9,0,1,2,1.5],1],
    ["meter-loading",[0,3,9,1,1,2,1.5],0]
  ];
  for(const [id,state,direction]of checks){
    const model=build(id,state);
    const flags=model.all("prism","red");
    assert.equal(flags.length,direction?1:0,id);
    if(direction)assert.equal(Math.sign(flags[0].xy[1][0]-flags[0].xy[0][0]),direction,id);
  }
}
// A rheostat has uniform resistance per turn. Equal current increments
// do not have equal travel, and saved samples must not follow the next move.
for(let n=0;n<=6;n++){
  const i=.5+n/4;
  const m=build("closed-circuit-emf",[i,8,1.5,.5]);
  const x=a=>312+100*((8/a-1.5)-2.5)/12;
  const load=m.parts.find(p=>p.key==="load");
  close(load.at[0],x(i));close(load.points[n][0],x(i));
  const stamps=m.all("box","glow").filter(b=>b.at[1]===199);
  close(stamps[0].at[0],x(1.5));close(stamps[1].at[0],x(.5));
  meter(m,222,113,-3,111,(8-1.5*i)/6-1);
}
for(const voltage of [0,.4,1.6,5.25,8.64,9.8]){
  const m=build("capacitor",[voltage,0,9.8]);
  for(const c of ["laser","ray"])assert.equal(m.all("ball",c).length,Math.round(voltage));
  const peak=m.all("box","sun").find(b=>b.at[2]===56);
  close((peak.at[0]-182)/11.6,9.8);
  const row=m.all("box","glow").find(b=>b.at[2]===54);
  close((row?.w||0)/11.6,voltage);
  meter(m,85,142,22,70,voltage/5-1);
}
// Integrated area on each signed pulse is proportional to transported charge.
{
  const m=build("kirchhoff",[1,1,-2,2,2]);
  const bands=m.all("box").filter(f=>f.at[2]===43);
  assert.equal(bands.length,3);
  const [a,b,c]=bands.map(f=>Math.sign(174-f.at[1])*f.w*f.h);
  assert(a>0);close(a,b);close(a+b+c,0);
}
{
  const m=build("rl-transient"),peak=1-Math.exp(-2);
  for(const [y,value]of [[196,peak],[208,peak*Math.exp(-1.2)]]){
    close(m.all("box").find(b=>b.at[1]===y&&b.at[2]===44).w/102,value);
  }
}
// Enumerate all three timer starts. Compare each live status and actual
// dial to a separate additive current model, including wraparound.
{
  let safe=0;
  for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let c=0;c<6;c++){
    const loads=[4,6,3,2,4,7],m=build("household-circuit",[-1,a,b,c]);
    const add=(at,v)=>v.forEach((i,j)=>loads[3*Math.floor(at/3)+(at+j)%3]+=i);
    add(a,[6,6]);add(b,[5]);add(c,[5,2,2]);
    const ok=loads.every(i=>i<=10);
    // Saved schedules (no reading) replay as won; a live one needs a largest cell read.
    assert.equal(m.view.won,ok);
    const top=Math.max(...loads);
    assert.equal(build("household-circuit",[-1,a,b,c,0]).view.won,false);
    loads.forEach((i,j)=>assert.equal(build("household-circuit",[-1,a,b,c,j+1]).view.won,ok&&i===top));
    safe+=+ok;
    loads.forEach((i,j)=>{
      const x=215+89*(j%3),y=j<3?73:170;
      meter(m,x,y-14,33,65,2*i/24-1);
      const limit=m.all("box","red").find(b=>near(b.at[2],36.5)&&abs(b.at[1]-y)<33&&abs(b.at[0]-x)<35);
      assert(limit,"missing 10 A tick");
      close(Math.atan2(limit.at[0]-x,y-14+65*.64*.31-limit.at[1]),.94*(10/12-1),"10 A");
      const lamp=m.all("rod").find(f=>f.a[0]===x+32&&f.a[1]===y-36);
      assert.equal(lamp.mat,i>10?"laser":i===10?"sun":"glow");
    });
  }
  assert.equal(safe,2);
}
for(let l=1;l<10;l++){
  const m=build("wire-resistivity",[l,1,1]);
  const tips=m.all("rod","mint").filter(f=>!f.end&&f.b[2]===-17);
  assert.equal(tips.length,2);
  close((tips[0].b[0]-149)*l,(tips[1].b[0]-149)*(10-l));
  const end=m.all("rod","copper").filter(f=>f.a[0]===72&&f.a[2]===29);
  assert.equal(end.length,3);
  end.slice(1).forEach((f,i)=>close(f.r*f.r,2*end[i].r**2));
}
// Endpoints on the same contour can be joined by an invalid chord.
{
  const m=build("equipotential-mapping",[80,100,1,1,0,212,60,212,180],0);
  assert(m.all("hoop","laser").some(f=>near(f.at[0],44+.8*212)&&near(f.at[2],0)));
  for(let a=0;a<360;a+=5){
    const v=build("equipotential-mapping",[100,100,1,0,a]);
    const r=d=>Math.sqrt(10400+d*(3200*cos(rad(a))+2400*sin(rad(a))));
    const diff=600/r(1)-600/r(-1);
    const meter=v.all("box").find(f=>f.at[1]===180&&f.at[2]===-49);
    close((meter.at[0]-380)/17,diff);
    assert.equal(meter.mat,abs(diff)<=.4?"glow":"hot");
  }
}
for(const s of [-1,1])for(let d=1;d<=11;d++){
  const m=build("current-field",[d,s,0,0]);
  const dots=m.all("ball","ray").filter(b=>b.at[2]===86);
  const cross=m.all("rod","ray").filter(r=>r.a[2]===86);
  assert.equal(dots.length,s>0?2:1);assert.equal(cross.length,s>0?0:2);
  const tip=m.all("rod","glow").find(f=>!f.end&&f.b[2]===22);
  assert.equal(tip?Math.sign(120-tip.b[1]):0,Math.sign(12-d-2*s*d));
}

// A time gate of zero duration has no mean EMF. Turning through zero
// degrees or reversing the sign of flux change must not reverse the clock.
for(const [a,b]of [[0,0],[30,150],[210,330],[345,60],[180,0]]){
  const m=build("ac-generator",[b,a,b,1]),drop=cos(rad(a))-cos(rad(b));
  const angle=rad((b+360-a)%360);
  meter(m,377,91,34,92,angle?drop/angle:null);
  meter(m,377,170,34,92,drop/2);
}
for(const c of [0,3,7,8])for(let a=0;a<9;a++)for(const b of [0,4,8]){
  const m=build("transformer",[a,b,1,c]);
  for(const [tap,y]of [[a,93],[b,150]]){
    const rel=m.all("box").find(f=>f.at[1]===y&&f.at[2]===30);
    close((rel?.w||0)/7,abs(tap-c));
  }
  meter(m,398,123,28,67,abs(a-b)/4-1);
}
// Count the rays twice: geometrically under the magnet, then as the
// integrated hit multiplicity in the resolved detector. Closed slits are blank.
for(const e of [20,24])for(let w=0;w<=7;w++){
  const left=e*10+5,right=e*10+15,m=build("mass-spec",[right,w,e,left]);
  const arcs=m.all("path").filter(f=>f.points.length===55);
  const expected=w?3*(2*Math.min(3,Math.floor(w/2))+1):0;
  const hits=new Map();
  assert.equal(arcs.length,expected);
  for(const {points:p}of arcs){
    const offset=(p[0][0]-47)/1.22,impact=(p.at(-1)[0]-47)/1.22;
    const mass=(impact-offset)/e*2;
    close(mass,Math.round(mass));
    assert([20,21,22].includes(Math.round(mass)));
    assert(abs(offset)<=w+1e-7);
    const q=Math.round(impact);close(q,impact);
    hits.set(q,(hits.get(q)||0)+1);
  }
  const bars=m.all("box").filter(b=>b.w===4.6&&b.at[2]===0);
  assert.equal(bars.length,hits.size);
  for(const bar of bars){
    const q=Math.round((bar.at[0]-38)/8.6+10*e-9);
    close(bar.h/10.4,hits.get(q));close(bar.at[1]+bar.h/2,6);
    assert.equal(bar.mat,q>=left&&q<=right?"glow":"chalk");
  }
}
for(let i=1;i<=4;i++){
  const m=build("coil-torque",[60,i,1]);
  const read=y=>m.all("box").find(b=>b.at[1]===y&&b.at[2]===31).w/9;
  assert(abs(read(138)-read(151))<.001);
  close(read(138),2*i*cos(rad(read(151)/.05)));
}
for(const s of [-1,1]){
  const m=build("hall-effect",[s,11,-5,3,8]);
  const ends=m.all("rod").filter(r=>r.end===0&&r.b[2]===46);
  assert.equal(ends.length,2);
  close(ends.find(f=>f.mat==="ray").b[0]-178,2.65*s*8);
  close(ends.find(f=>f.mat==="glow").b[0]-178,-2.65*s*8);
}
// XY traces compare the signed instantaneous AC components. Cancellation
// corresponds to a line with slope −1 in coordinates increasing upwards.
for(const [a,d,cancel]of [[65,50,true],[165,100,true],[65,25,false],[65,100,false]]){
  const m=build("em-polarization",[a,0,d]);
  const trace=m.all("path","glow").find(f=>f.points[0][2]===33);
  assert.equal(trace.points.every(([x,y])=>near(x-254,y-164)),cancel);
  assert.equal(m.view.won,cancel);
  const rms=Math.sqrt(trace.points.slice(0,-1).reduce((p,[x,y])=>p+(x-254-y+164)**2,0)/56*2)/4.2;
  meter(m,350,151,41,115,rms/4-1);
}
for(let n=1;n<=4;n++)for(let j=1;j<=10;j++){
  const m=build("electromagnet",[n,1,j,1]),p=2*n*(j/10)**2;
  const heat=m.all("box").find(f=>f.at[1]===154&&f.at[2]===44);
  close(heat.w/12.5,p);
  assert.equal(heat.mat,p>2?"laser":"glow");
}
// A correct direction but wrong magnitude must leave the needle hidden,
// even from the back. Legacy angular-only work has no second measurement.
for(const [args,tone,visible]of [
  [[-150,20,0,-30,20],"rubber",false],
  [[-150,20,1,-15,10],"laser",false],
  [[-150,20,1,-30,20],"glow",true],
  [[-150,-30,1],"rubber",true]
]){
  const m=build("tangent-galvanometer",args);
  assert.equal(m.all("rod").find(f=>f.a[0]===422&&f.a[1]===209&&f.r===5).mat,tone);
  const needle=m.all("rod","red").find(f=>f.a[1]===123&&f.end===0);
  assert.equal(!!needle,visible);
  if(needle)close((needle.b[0]-174)/-needle.b[2],-1.5);
}
{
  const m=build("cyclotron-frequency"),arcs=m.all("path","glow").filter(f=>f.points[0][2]===0);
  assert.equal(arcs.length,3);
  arcs.forEach(({points:p},j)=>{
    const r=(p.at(-1)[1]-p[0][1])/2;
    close(r,(-1)**j*30*Math.sqrt(1.5+j));
    close(p[30][0]-p[0][0],r);
  });
}
for(const [d,e]of [[1,2],[2,6],[4,5],[4,6],[6,7]]){
  const m=build("mutual-induction",[d,4,6,e]);
  const [down,up]=m.all("box").filter(b=>b.at[2]===42);
  close(up.w*up.h,down.w*down.h);
  close(90-down.w-up.w,90*(e-d)/8);
  meter(m,216,177,66,78,-24/(64*d));
  meter(m,423,177,66,78,24/(64*(8-e)));
}
// Jumping the scanner must not invent field samples at intermediate sites.
{
  const log=Array(41).fill(0);
  log[0]=1;log[2]=1;log[20]=3;log[21]=2;
  const m=build("solenoid-field",[0,6,1,1,...log],0);
  assert.equal(m.all("ball","glow").filter(f=>f.at[2]===-45).length,3);
  assert.equal(m.all("box","glow").filter(f=>f.at[1]===114).length,3);
  assert.equal(m.all("box","blue").filter(f=>f.at[1]===119).length,1);
}
for(let n=40;n<=160;n+=5)for(const short of [0,1]){
  const m=build("em-spectrum",[1,9,0,n,short]);
  for(const f of [2,3,4,6,8]){
    const bar=m.all("box").find(b=>b.at[0]===197+28*f&&b.at[2]===47);
    const q=(1+(short?-1:1)*cos(PI*n*f/300))/2;
    close((bar?.h||0)/67,4*q/(1+3*q));
  }
}

// The background witness shows the original trace. Subtraction shifts
// the whole curve without rescaling it or altering the measured half-life.
{
  // Preserve the calibrated net trace in the earlier shutter apparatus.
  const m=build("halflife",[0,24,4,12]);
  const raw=m.all("path","steel")[0].points,net=m.all("path","glow")[0].points;
  net.forEach(([x,y],i)=>{
    close(y-raw[i][1],24*.35);
    close((164-y)/.35,256*2**(-(x-206)/(13.7*4)));
  });
}
for(const v of [120,150,180])for(const test of [0,1]){
  const m=build("millikan",[25,4,v,test,2,134]);
  const drops=m.all("ball","hot").filter(f=>f.at[0]===117);
  assert.equal(drops.length,test);
  if(test)assert.equal(Math.sign(107-drops[0].at[1]),Math.sign(v-150));
}
// A coarse tick every 5 board units, major ticks at 10, true zero on the
// collimator axis. The fine motion still reaches every integer offset.
for(const e of [1,2,3])for(let b=-79;b<=79;b++){
  const m=build("rutherford",[b,e,0]),part=m.parts.find(p=>p.key==="offset");
  const arrow=m.all("prism","hot")[0].xy;
  const scale=m.all("prism","ceramic")[0].xy;
  assert.equal(part.at[1],120-b);close(arrow[0][1],part.at[1]);
  assert.equal(scale.length,4*31+2);
  if(!b){
    for(const y of [41,199])assert(m.all("box","brass").some(f=>f.at[1]===y&&f.at[0]===29));
    for(let i=0;i<=30;i++){
      const [a,p,q]=scale.slice(4*i,4*i+3);
      close((p[1]+q[1])/2,45+i*5);
      close(a[0]-p[0],i%2?12:6.36);
    }
    assert(m.all("box","sun").some(f=>f.at[1]===part.at[1]&&f.at[0]===28));
  }
  const g=20/e,curve=m.all("path","sun")[0].points;
  // Repulsive conic in the nucleus frame. Closest approach occurs at
  // r = g + sqrt(g² + b²), including the head-on limit r = 2g.
  const range=curve.map(([u,v])=>{
    const x=u-231,y=v-120,r=hypot(x,y);
    close(g*(r+x)+b*(y+b),0,"scattering conic");
    return r;
  });
  close(Math.min(...range),g+hypot(g,b));
  const tip=curve.at(-1),prev=curve.at(-2);
  if(b)assert.equal(Math.sign(prev[1]-tip[1]),Math.sign(b));
  else assert(tip[0]<prev[0],"head-on return");
}
// Compare the two detector areas and enlarged count strips against each
// transmission path, moving the clear seam across a non-uniform beam.
{
  const profiles=[[8,12,16,32,48,64,48,28],[36,64,56,40,24,16,12,8]];
  for(let g=0;g<8;g++)for(let a=0;a<=4;a+=.5)for(let b=0;b<=4;b+=.5){
    const m=build("radiation-shielding",[a,b,g,1]);
    const counts=profiles.map((slots,n)=>{
      const mat=n?"sun":"ray",y=n?166:104;
      const sum=slots.reduce((v,f,i)=>v+f*(i===3?1:(n?.25:.5)**a)*(i===g?1:(n?.5:.25)**b),0);
      const disk=m.all("rod",mat).find(f=>f.a[0]===403&&f.a[1]===y);
      const bar=m.all("box",mat).find(f=>f.at[0]>380&&f.at[1]===y+19);
      close((disk.r/9)**2*256,sum);
      close(bar.w/26*64,Math.min(64,sum));
      return sum;
    });
    assert.equal(m.view.won,counts[0]>=27&&counts[1]<=28);
  }
}
for(const [lamps,shift,found]of [[0,0,0],[1,4,4],[5,4,8],[5,3,0]]){
  const m=build("spectroscopy",[lamps,shift]);
  assert.equal(m.all("box","glow").filter(f=>f.at[1]===122).length,found);
}
for(const [r,a,b,c]of [[6,1,0,3],[2,0,0,0],[9,2,4,3],[12,1,3,0]]){
  const m=build("solar-cell",[r,a,b,c,2]);
  const power=[a,b,c].map((link,t)=>{
    const shaded=[1,0,3][t];
    const i=Math.min(shaded&&link!==shaded?1:3,(link?15:20)/r);
    const bar=m.all("box","glow").find(f=>f.at[0]===316&&f.at[2]===-25+42*t);
    close(bar.h*60/42,i*i*r);
    return i*i*r;
  });
  meter(m,384,111,47,88,(power[0]+3*power[1]+power[2])/150-1);
}
{
  const m=build("geiger-statistics",null,0);
  assert(!m.all("ball").some(f=>f.at[2]===49));
  assert(!m.all("box","glow").some(f=>f.at[2]===49));
  const sample=build("geiger-statistics");
  assert.equal(sample.all("ball").filter(f=>f.at[2]===49).length,3);
}
{
  const m=build("bohr-hydrogen");
  const widths=m.all("box").filter(f=>f.at[1]===213&&f.at[2]===0).map(f=>f.w);
  assert.equal(widths.length,3);
  close(widths.reduce((a,b)=>a+b),142);
  widths.forEach((w,j)=>close(w/142*12.75,13.6*((3-j)**-2-(4-j)**-2)));
}
for(const v of [15,20,25,30,35,40,50])for(let i=1;i<=5;i++){
  const m=build("x-ray-tube",[v,i,15,13]),p=m.all("path","ray")[0].points;
  close((p[0][0]-285)*v,1240,"short wavelength cutoff");
  close(p[0][1],143);
  assert.equal(m.all("rod","ray").filter(f=>f.a[0]===93).length,i);
}
for(let j=0;j<=8;j++){
  const m=build("mass-energy",[j*22.5,180-j*22.5,j,0]);
  const pans=m.all("box","brass").filter(f=>f.w===116);
  assert.equal(pans.length,2);
  close(pans[0].at[1]-pans[1].at[1],2*(j-4)*7.2);
  const total=m.all("box").filter(f=>f.at[2]===38&&f.h===5).reduce((t,f)=>t+f.w,0);
  close(total,90);
}
for(const gates of [[0,0,0],[8,8,8],[6,4,2],[2,4,6],[4,4,4]]){
  const m=build("nuclear-chain-reaction",gates);
  let survival=1;
  for(const n of gates.slice().reverse())survival=1-(1-survival*n/8)**2;
  const p=1-(1-survival)**4,bar=m.all("box").find(f=>f.at[2]===69);
  close((bar?.h||0)/100,p);
  let expectation=4;
  for(const [j,n]of [null,...gates].entries()){
    if(j)expectation*=n/4;
    const x=j?161+119*(j-1):54;
    const ring=m.all("hoop","sun").find(f=>f.at[0]===x);
    close((204-ring.at[1])/4.8,expectation);
  }
}

// The colour bands of the removable unknown remain covered until the
// bridge is balanced AND the correct tag is checked. A tag is not a dial.
for(const pack of [1,2])for(const r of [2,3,4.5,6]){
  const unknown=pack===1?6:4;
  const left=6*r/(6+r),right=6*unknown/(8+unknown);
  for(const tag of [4,6]){
    const m=build("wheatstone",[r,pack,3,tag,1]);
    meter(m,238,109,35,87,(left-right)/2);
    const visible=near(left,right)&&tag===unknown;
    assert.equal(m.all("rod","rubber").some(f=>f.r===12),!visible);
    const bars=m.all("box").filter(f=>f.at[2]===9&&f.h===5.5);
    close(bars[0].w/1.1,4*6);close(bars[1].w/1.1,8*r);
  }
}
// Reconstruct each component from the actual oscilloscope samples.
// The DFT sees two low cycles or four high cycles across a screen.
for(let d=0;d<16;d++)for(let g=1;g<=6;g++)for(const pol of [-1,1]){
  const m=build("oscilloscope",[0,4,d,g,pol,0]);
  for(const [col,y]of [["glow",87],["uv",141]]){
    const trace=m.all("path",col)[0].points.slice(0,-1);
    for(const n of [1,2]){
      const ac=fn=>trace.reduce((a,p,i)=>a+(y-p[1])/8*fn(4*PI*n*i/trace.length),0)*2/trace.length;
      const meter=m.all("box",col).find(f=>f.at[0]===240+n*18&&f.at[2]===81);
      close((meter?.h||0)/16,hypot(ac(sin),ac(cos)));
    }
  }
}
{
  const m=build("compass-field");
  const ends=m.all("ball","ray").filter(f=>f.at[1]===108);
  assert.equal(ends.length,16);
  for(const {at:[x,,z]}of ends){
    const a=Math.round((x-356)/13),b=Math.round(-z/13);
    const east=x-356-13*a,north=-z-13*b;
    const u=3*a*b,v=2*b*b-a*a;
    close(east*v,north*u);
    assert(east*u+north*v>0);
    assert(ends.some(f=>near(f.at[0],356-13*a+east)&&near(f.at[2],13*b-north)));
  }
  const magnet=m.all("box").filter(f=>f.h===12&&f.d===19);
  assert(magnet.find(f=>f.mat==="red").at[2]<magnet.find(f=>f.mat==="blue").at[2]);
}
console.log("EM scales, signals and shutters:",states.size,"instruments,",frames,"physical scenes");
