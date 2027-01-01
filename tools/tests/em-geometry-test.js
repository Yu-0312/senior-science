// Regression checks for field directions, particle destinations and visual
// readouts. May also run as tools/tests/em-geometry-test.js from a site root.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const folder=path.resolve(process.env.PL_ROOT||path.join(__dirname,"../.."),"js/missions");
const app={};
for(const name of ["engine","catalog","scene","studio","em-studio","spatial","em-solids","focus-solids","field-em-limit-solids","field-em-signal-solids","field-em-control-solids"])
  new Function("window",fs.readFileSync(path.join(folder,name+".js"),"utf8"))(app);
const {spatial:B,studio:S}=app.ProbeLab;
const logs=new Map(),ids=new Set(),eps=(x,y)=>Math.abs(x-y)<1e-7;
const close=(x,y)=>assert(eps(x,y),x+" != "+y);
let frames=0;
function draw(id,base,phase=0){
  ids.add(id);frames++;
  const lab=S.labs.get(id);
  if(!logs.has(id))logs.set(id,S.history(lab,lab.example));
  const rows=logs.get(id),r=phase===-1?rows.at(-1):rows.find(x=>x.state.prior.length===phase);
  const model=B.build(id,S.frame(lab,{base,prior:r.state.prior}));
  return (kind,mat)=>model.forms.filter(f=>f.kind===kind&&(!mat||f.mat===mat));
}
// The near and far boards must show the true clipped coordinate. A dashed
// horizontal guide is not an extension of a blocked or a predicted flight.
for(const a of [-20,0,20,40])for(const b of [-100,-50,0,50,100])for(const gate of [0,1]){
  const id="e-deflection",f=draw(id,[a,b,gate,0]);
  for(const [x,s]of [[104,a],[256,b]]){
    const plates=f("box").filter(o=>o.at[0]===x&&o.w===152);
    assert.deepEqual(plates.map(p=>p.mat),!s?["steel","steel"]:s>0?["red","blue"]:["blue","red"]);
  }
  const {event,at}=S.labs.get(id).flight(a,b,gate,0);
  const mark=f("hoop","laser").filter(o=>o.r===8.2);
  assert.equal(mark.length,+["plate","first","second"].includes(event));
  for(const q of mark){close(q.at[0],at[0]);close(q.at[1],at[1]);}
  for(const d of f("rod","steel").filter(o=>o.r===.92))assert(d.b[0]<=at[0]);
}
// All times show discrete graticule segments, never an apparent discharge.
for(let tick=0;tick<=25;tick++){
  const f=draw("rl-transient",[tick,0,0,0,0,0,0,0,0,0]);
  const guides=f("rod","steel").filter(d=>d.r===.95);
  assert.equal(guides.length,7);
  for(const d of guides){close(d.a[0],33+3*tick);assert(d.b[1]-d.a[1]<=5);}
}
// A and B are selectable phases, not simultaneously positive terminals.
for(const j of [-1,0,1]){
  const f=draw("diode-rectifier",[5,j<0?0:1<<j,j,-1,0,48,0]);
  const ports=f("rod").filter(x=>x.r===12.5&&x.a[1]===110);
  assert.deepEqual(ports.map(p=>p.mat),j<0?["rubber","rubber"]:j?["blue","red"]:["red","blue"]);
  const sign=f("box","chalk").filter(b=>b.at[2]===26&&b.at[1]===110&&b.w===3);
  assert.equal(sign.length,+(j>=0));if(sign.length)assert.equal(sign[0].at[0],j?408:72);
}
// A single mobile charge rides the path. A and E are equipotential.
for(const [j,[x,y]]of [[67,177],[142,103],[240,51],[328,129],[408,177]].entries()){
  const f=draw("electric-potential",[j,0,0,0]);
  assert.equal(f("ball","red").length,1);assert.deepEqual(f("ball","red")[0].at.slice(0,2),[x,y-24]);
}
// In board coordinates y increases downwards. Tangential arrowheads for
// outward current must have negative 2-D cross product at every radius.
for(const s of [-1,1]){
  const f=draw("current-field",[3,s,0,0]),tips=f("rod","#2186DF").filter(x=>x.end===0);
  assert.equal(tips.length,8);
  for(const {a,b}of tips){
    const x=a[0]<240?90:390;
    const cross=(a[0]-x)*(b[1]-120)-(a[1]-120)*(b[0]-x);
    assert.equal(Math.sign(cross),x===90?-1:-s);
  }
}
// Unpowered poles are neutral. When it is the pickup that moves the pole
// letters do not switch with the sign of the linked flux.
for(const [phase,q]of [[0,0],[0,2],[-1,-3],[-1,0],[-1,3]]){
  const f=draw("induction",[0,100,q],phase);
  const faces=f("rod").filter(r=>r.a[1]===77&&r.r===15);
  assert.deepEqual(faces.map(p=>p.mat),phase||q?["red","blue"]:["steel","steel"]);
}
// e/2 kV/m across 0.10 T. The two ions have speeds 100 and 120 km/s.
// A spot behind the slit exists only for a transmitted packet.
for(let e=16;e<=28;e++){
  const f=draw("mass-spec",[180,6,e,175]);
  for(const [speed,c]of [[100,"glow"],[120,"sun"]]){
    const pass=eps(e*500/.1,speed*1000);
    const arcs=f("path",c).filter(p=>p.points.length===49);
    const blocked=f("hoop",c).filter(p=>p.r===5.8);
    assert.equal(arcs.length,+pass);assert.equal(blocked.length,+!pass);
    if(pass){
      const p=arcs[0].points.at(-1);close(p[0],288);close(p[1],73+.52*(speed*2));
    }else{
      const p=f("path",c).find(q=>q.points.length===37).points.at(-1);
      close(blocked[0].at[0],p[0]);close(blocked[0].at[1],p[1]);
      assert(Math.min(Math.abs(p[0]-236),Math.abs(Math.abs(p[1]-73)-36))<.025);
      assert.equal(Math.sign(p[1]-73),Math.sign(e*5-speed));
    }
  }
}
// The far rail support is insulating. Two RF leads terminate on opposite
// cyclotron electrodes, on the curved edges of the two 96-unit radii.
{
  const post=draw("motional-emf",[0,1,1,0,0])("rod").find(r=>r.a[0]===423&&r.a[1]===219);
  assert.equal(post.mat,"ceramic");
  const f=draw("cyclotron-frequency",[8,1,0]),ports=f("rod","ceramic").filter(r=>r.r===8);
  assert.equal(ports.length,2);assert.equal(ports.filter(p=>p.a[0]<140).length,1);
  for(const {a:[x,y]}of ports)close(Math.hypot(x-(x<140?133:147),y-119),96);
}
// A half-step of insertion adds a fixed chord. Zero insertion does not
// create a spurious piece of material in the beam.
for(let a=0;a<=4;a+=.5){
  const f=draw("radiation-shielding",[a,4-a,3]);
  const lengths=f("rod","chalk").filter(o=>o.a[2]===54&&o.a[1]===116).map(o=>o.b[0]-o.a[0]);
  assert.deepEqual(lengths,[a,4-a].filter(Boolean).map(u=>u*66/4));
}
// For a right-going electron qE is upward and q(v × B) downward. The
// arrow endpoints share a scale. Their ratio crosses unity at 8.8 kV/m.
for(const j of [0,1,5,8,8.8,9,15]){
  const f=draw("cathode-ray-em",[j,0,3,0]);
  const tip=c=>f("rod",c).find(r=>r.end===0&&r.b[0]===98&&r.b[2]===4)?.b[1]??90;
  close((90-tip("hot"))/(tip("ray")-90),j/8.8);
  assert.equal(f("box").filter(p=>p.w===231&&p.mat==="steel").length,j?0:2);
}
for(let n=1;n<=4;n++){
  const f=draw("bohr-hydrogen",[n,0]);
  const shells=f("hoop").filter(p=>p.at[0]===142&&p.at[2]===5);
  assert.deepEqual(shells.map((r,j)=>r.r/shells[0].r),[1,4,9,16]);
  const [x,y]=f("ball","ray")[0].at;close(Math.hypot(x-142,y-114),shells[n-1].r);
}
// A storage box without light is empty. Opposed rays appear together,
// preserving the zero net momentum of the stored pulse.
for(const [a,b]of [[0,0],[90,0],[0,90],[45,45],[135,45],[90,90]]){
  const f=draw("mass-energy",[a,b,4,0]);
  const [left,right]=f("box","brass").filter(o=>o.w===116);
  close(left.at[1]-right.at[1],.32*(a-b));
  for(const [p,v]of [[left,a],[right,b]]){
    const tips=f("rod").filter(r=>r.end===0&&r.b[2]===34&&Math.abs(p.at[0]-r.b[0])<46);
    assert.equal(tips.length,v?2:0);
    if(v)close(tips[0].b[0]+tips[1].b[0],2*p.at[0]);
  }
}
for(let n=0;n<=8;n++){
  const f=draw("nuclear-chain-reaction",[n,8-n,4]);
  for(const [x,opening]of [[111,n],[230,8-n]]){
    const gate=f("box","brass").find(o=>o.w===58&&o.at[0]===x-8);
    const dots=f("ball").filter(o=>o.at[0]===x+9&&o.at[2]===-17);
    assert.equal(dots.length,8);assert.equal(dots.filter(p=>p.mat==="glow").length,opening);
    for(const dot of dots)assert(Math.abs(dot.at[1]-gate.at[1])>dot.r+gate.h/2);
  }
}
function field(id,q,v=0,t=1){
  const name="field-"+id;
  ids.add(name);frames++;
  const controls=new Map(q.map((x,i)=>["a"+i,{label:"a"+i,kind:"drag",apply:true,index:i}]));
  const m=B.build(name,{state:{base:{v,q,t,sent:true},prior:[]},controls});
  return {a:m.parts.map(p=>p.at),f:m.forms};
}
// The displayed time ruler and the expanded detents agree at every width.
for(let n=1;n<=12;n++)for(let q=0;q<=12;q++){
  const {a,f}=field("oscilloscope",[1+q/2,n/2,1]);
  close(a[0][1],148-13*(1+q/2));close(a[1][0],65+16*(n-1));
  const ref=f.find(r=>r.kind==="rod"&&r.mat==="blue"&&r.a[1]===36);
  close(ref.b[0]-ref.a[0],7.3*n/2);
}
// A higher wire loop must still go through the same set of conductors,
// including any negative-current conductors inside the fence.
for(let l=0;l<4;l++)for(let r=0;r<4;r++)for(let u=0;u<3;u++)for(let d=0;d<3;d++){
  const {a,f}=field("current-field",[l,r,u,d]);
  const [left,right,back,front]=a;
  const wires=f.filter(g=>g.kind==="rod"&&g.a[1]===164&&g.b[1]===56);
  const inside=wires.filter(g=>g.a[0]>left[0]&&g.a[0]<right[0]&&g.a[2]>back[2]&&g.a[2]<front[2]);
  assert.equal(f.filter(g=>g.kind==="hoop"&&g.mat==="hot").length,inside.length);
  for(const g of f.filter(g=>g.kind==="rod"&&g.mat==="brass"&&g.r===2.9)){
    assert(g.a[1]<164&&g.a[1]>56);assert(g.b[1]<164&&g.b[1]>56);
  }
}
for(let j=0;j<12;j++)for(let b=1;b<=4;b++){
  const {a:[angle,mag]}=field("hall-effect",[j*30,b,0]);
  close(Math.hypot(angle[0]-139,angle[1]-120),97);
  close(Math.hypot(mag[0]-139,mag[1]-120),16*b);
  close((angle[0]-139)*(mag[1]-120)-(mag[0]-139)*(angle[1]-120),0);
}
// Two independent supports can share a pan without moving to a different
// load. The paired force contributions then cancel on the scale.
for(let w=0;w<3;w++)for(let m=0;m<3;m++)for(const t of [.5,.75,1]){
  const {a,f}=field("current-balance",[w,m,3],0,t);
  assert.deepEqual(a[0],[82+158*w-40,172,61]);
  assert.deepEqual(a[1],[82+158*m+40,172,61]);
  const bars=f.filter(o=>o.kind==="box"&&o.mat==="glow"&&o.at[1]===210&&o.at[2]===83);
  if(w===m&&w!==2)close(bars.reduce((s,g)=>s+g.w,0),104);
}
for(let r=2;r<=8;r++)for(let d=2;d<=7;d++){
  const {a}=field("biot-savart-axis",[r,d,4]);
  close(a[0][0]-189,12*r);
  close(a[1][1]-116,12*d);
}
for(let i=1;i<=6;i++)for(let j=1;j<=6;j++){
  const {a}=field("solenoid-field",[i,j,-1]);
  close(a[1][1]-a[0][1],36);
  close(a[0][0],69+46*(i-1));close(a[1][0],69+46*(j-1));
}
for(let j=0;j<24;j++){
  const {a}=field("cathode-ray-em",[j*15,1],2);
  close(Math.hypot(a[0][1]-104,a[0][2]+8),39);
}
console.log("EM 3D · "+ids.size+" apparatus · "+frames+" independently checked frames");
