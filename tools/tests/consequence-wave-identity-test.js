/* node tools/tests/consequence-wave-identity-test.js
 * Physical controls for applying a reading. The four companion tests check
 * every accepted setting independently. Here we check what a student can
 * actually grab, where it can land and which side of a limit is reported. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),w={};
for(const name of ["engine","catalog","wave","scene","inquiry","inquiry-view","consequence",
    "consequence-wave","pair-wave","anchor-wave","projection-wave"]){
  const dir=["inquiry","inquiry-view"].includes(name)&&process.env.IDENTITY_SHARED||root;
  new Function("window",fs.readFileSync(path.join(dir,"js/missions",name+".js"),"utf8"))(w);
}
const K=w.ProbeLab,B=K.inquiry,C=K.consequence,rad=Math.PI/180;
function plan(id,r=0){
  const m=K.cases.get(id),s=C.demo(m,r);
  assert(s?.certified,id);
  return C.open(m,s).plan;
}
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" vs "+b);
const cell=(point,scale)=>point.slice(0,2).map(v=>(Math.floor(v*scale)+.5)/scale);
let cases=0,targets=0,rejected=0,seats=0,placements=0;
assert.equal(C.jobs.size,83);
for(const id of C.jobs.keys())for(let r=0;r<3;r++){
  const p=plan(id,r),a=B.start(p),gs=B.grips(p,a);
  cases++;
  assert(!p.judge(a).ok&&p.judge(p.example).ok,id);
  for(const g of gs){
    // Probe a missed peg at the adjusted point, even if the student's
    // fingertip first landed slightly away from its centre.
    if(g.reach||id==="lens-combination"){
      for(const t of [[-64,g.y],[540,g.y],[g.x,-64],[g.x,300]]){
        assert.deepEqual(B.apply(p,a,g,[t[0]+6,t[1]-4],[g.x+6,g.y-4]),a,id);
        rejected++;
      }
    }
    if(!g.reach)continue;
    const list=g.points,[x,y]=g.indices;
    for(const [k,q] of list.entries()){
      // Every setting still has a real, attainable point after limiting
      // stray drags. Integer touch cells at a nominal 257 px diagram.
      const intended=a.slice();
      if(g.type==="rail")intended[x]=k;
      else{intended[x]=q[2];intended[y]=q[3]}
      assert.deepEqual(B.apply(p,a,g,cell(q,.535)),intended,id+" at "+q);
      targets++;
    }
  }
}

// An optometrist can pick a lens or an axis first. Each detent is really
// on the indicated optical axis, not a row-major approximation to an arc.
{
  const p=plan("lens-combination"),a=B.start(p),gs=B.grips(p,a);
  const glass=gs.filter(q=>q.portGroup==="glass"),axes=gs.filter(q=>q.portGroup==="axis");
  assert.equal(glass.length,13);assert.equal(axes.length,36);
  for(const bank of [glass,axes]){
    assert.equal(new Set(bank.map(g=>g.portLabel)).size,1);
    for(const g of bank){
      assert(g.targetRadius>0&&g.portLabel&&g.targets);
      for(const h of bank)if(g!==h)assert(Math.hypot(g.x-h.x,g.y-h.y)>24);
    }
  }
  for(const [i,h] of axes.entries()){
    close(Math.atan2(166-h.y,h.x-173)/rad,5*i);
    for(const [j,g] of glass.entries()){
      assert.equal(parseFloat(g.name),1+j*.25);seats++;
      for(const scale of [.535,.59,.75,1])for(const [from,to] of [[g,h],[h,g]]){
        const start=cell([from.x,from.y],scale),end=cell([to.x,to.y],scale);
        assert.equal(B.hit(gs,start,scale).grip.index,from.index);
        assert.equal(B.hit(gs,end,scale).grip.index,to.index);
        assert.deepEqual(B.apply(p,a,from,end,start),[i,j]);
        placements++;
      }
    }
  }
}

function hand(id,k=0){
  const p=plan(id);
  return B.grips(p,B.start(p))[k].points;
}
// Each freezer shelf contains the full available mass range.
{
  const p=plan("thermo1");
  for(const [x,y,i,j] of hand("thermo1")){
    close(140+2*(x-68)/4.1,parseFloat(p.axes[0].label(i)));
    close(-2-(y-36)/5.9,parseFloat(p.axes[1].label(j)));
  }
}
// The harvesting probes follow the parabolic velocity, on opposite
// sides of the axis. Ring radii and local speed cannot be set separately.
for(const k of [0,1])for(const [i,[x,y]] of hand("viscosity-reynolds",k).entries()){
  const s=(119-y)/91;
  close(s,(k?-1:1)*((k?13:1)+i)/25);
  close((x-261)/180,1-s*s);
}
// The crossed slots couple both blades while keeping the centroid fixed
// whenever the pin only moves vertically.
for(const [x,y,i,j] of hand("metal-specific-heat")){
  close((x-20)/1.875*2/3,4*(i+j+24)/3);
  close((y-120)/2.625,i-j);
}
// The individual tape punches must agree with the two axes of the
// common die. A separate grip must never move its neighbour.
{
  const p=plan("resonance-tube"),a=B.start(p),[die,open,closed]=B.grips(p,a);
  for(const [x,y,i,j] of die.points){
    close(x,open.points[i][0]);close(y,closed.points[j][1]);
    assert.deepEqual(B.apply(p,a,open,open.points[i]),[i,a[1]]);
    assert.deepEqual(B.apply(p,a,closed,closed.points[j]),[a[0],j]);
  }
}
// Uniform square sheet and stationary hanging mass: v² is proportional
// to the mass, hence to the area cut off by the blade.
{
  const [x0,y0]=[146,147],p=plan("sound-properties");
  for(const [j,[x,y]] of hand("sound-properties",1).entries()){
    const edge=(y-y0)/1.032;
    close((x-x0)/4.3+.1*edge,edge);
    close(parseFloat(p.axes[1].label(j))**2,4.4**2*edge**2);
  }
}
// The two ends of the patch must land on their respective waveforms,
// including the invalid segment beyond the right end of the string.
for(let r=0;r<3;r++){
  const p=plan("string-harmonic-spectrum",r),row=K.cases.get("string-harmonic-spectrum");
  const {c}=C.open(row,C.demo(row,r)),[a,b]=c.rows;
  const freq=[[b.x,a.x],[a.x,2*a.x/3],[b.x,2*b.x/3]][r];
  for(let i=0;i<=p.axes[0].last;i++){
    const [left,right]=B.grips(p,[i,0]);
    const verify=(x,y,n,k)=>{
      close((x-31)/5,n);
      close(((k?173:55)-y)/30,n>60?0:Math.sin(Math.PI*(freq[k]/100)*n/60));
    };
    verify(left.x,left.y,i,0);
    for(const [j,[x,y]] of right.points.entries())verify(x,y,i+j+4,1);
  }
}
// One clockwise revolution in one second. Radial difference sets
// tooth pitch and angle of the sweep determines delay.
for(const [x,y,i,j] of hand("ripple-tank")){
  close((Math.hypot(x-240,y-296)-88)/38,1+i*.1);
  close(Math.atan2(x-240,296-y)*1000/(2*Math.PI)+120,10+j*5);
}
// Every emitter is one half milliwatt. Passing a row corner must not
// skip power settings or reverse the direction of the electrical path.
{
  const p=plan("fiber-optics"),pts=[[22,35],...hand("fiber-optics")];
  for(let k=1;k<pts.length;k++){
    const [x,y]=pts[k],[px,py]=pts[k-1];
    close(Math.hypot(x-px,y-py),k%10?18:32);
    close(parseFloat(p.axes[0].label(k-1)),(k+1)/2);
  }
}
for(const [x,y,i,j] of hand("human-eye")){
  const cx=111,cy=118-(i-8)*5;
  close(Math.hypot(x-cx,y-cy),61);
  close(Math.atan2(y-cy,x-cx)/rad+360,215+j*110/13);
}
// The rigid normal arm rotates with the exhibition board.
for(const [x,y,i,j] of hand("photometry-inverse-square")){
  const dx=39+60*(1.5+.1*i)-x,dy=170-y;
  close(Math.hypot(dx,dy),66);close(Math.atan2(dy,dx)/rad,5*j-35);
}
// Read the complete aperture diameter from the jaws, not just the
// separation of the two holes.
for(const k of [0,1])for(const [x,y,i,j] of hand("fresnel-diffraction",k)){
  const radius=(98-y)/188;
  close(radius,.04+.02*j);
  close(2*((k?-1:1)*(x-240)/188-radius),.4+.04*i);
}
for(const [j,[x,y]] of hand("brewster-angle",1).entries()){
  const r=Math.asin(.75*Math.sin(53*rad))/rad;
  close(Math.atan2(x-365,139-y)/rad,r-2*(3*j-15));
  close(Math.max(Math.abs(x-365)/94,(139-y)/98),1);
}
// A borderline miss must not look identical to an admissible value.
// These evidence pairs are actual rows from the source instruments.
const limits=[
  ["torsion-pendulum",0,0,[1,2],[6,42],0,x=>x< -2],
  ["thermo1",2,0,[0,2],[21,21],0,x=>x<118.5],
  ["calorimetry-mixing",1,1,[0,10],[9,1],0,x=>x<40.8],
  ["brownian-diffusion",0,0,[0,3],[2,5],0,x=>x<185],
  ["standing-wave",2,0,[1,3],[10,15],0,x=>x>3],
  ["air-column-resonance",2,0,[4,12],[15,41],0,x=>x<26.43],
  ["rgb-color-mixing",0,0,[3,4],[11,6],0,x=>x<18.996],
  ["lens-combination",2,0,[0,21],[11,5],1,x=>x> -4.26],
  ["bernoulli",1,0,[4,5],[21,25],0,x=>x<4.45],
  ["heat-conduction",1,0,[0,11],[3,0],1,x=>x>10.27],
  ["superposition",0,3,[0,9],[1,10],1,x=>x>6.83],
  ["sound-intensity",1,0,[0,17],[8,21],1,x=>x<69.85],
  ["echo-ultrasound",0,0,[4,5],[15,22],0,x=>x<3.16],
  ["optical-instruments",1,0,[0,3],[35,19],1,x=>x<0]
];
for(const [id,r,v,rows,a,index,pred] of limits){
  const m=K.cases.get(id),s=C.begin(m,K.fresh(m,v),r);
  s.rows=rows;s.cursor=rows[1];
  if(["P","T"].includes(m.kind))s.pick=rows.slice();
  assert(C.certify(m,s),id+" evidence");
  const q=C.open(m,s).plan.judge(a),note=q.note.split(" · ").slice(0,-1).join(" · ");
  const values=note.match(/[-+]?\d+(?:\.\d+)?/g).map(Number);
  assert(!q.ok&&pred(values[index]),id+" "+note);
}
console.log("PASS wave apparatus",{cases,targets,rejected,seats,placements,limits:limits.length});
