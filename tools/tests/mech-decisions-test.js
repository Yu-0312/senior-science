// Run with node tools/tests/mech-decisions-test.js.
// Numerical oracles below use direct conservation laws or independent
// integrals. The captured V11 actions are intentionally NOT from the current
// demos. Retaining an award must not make a retired tool clickable today.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
for(const name of ["engine","catalog","scene","studio","spatial","mech-studio","mech-solids","focus-solids"]){
  const file=path.join(root,"js/missions",name+".js");
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const previous={
  "freefall":[["high"],["low"],["step"],["step"],["@next"],["high"],["step"],["step"],["low"],["step"],["step"]],
  "projectile":[["aim",119,73],["shoot"],["@next"],["apex",209,118]],
  "relative-motion":[["drift",220,224],["hold"],["@next"],["drift",265,224],["right"],["hold"],["@next"],["drift",220,224],["right"],["left"]],
  "terminal-velocity":[["canopy1"],["drop"],["@next"],["canopy2"],["cord",116,158],["drop"]],
  "motion-sensor":[["left"],["target",240,88],["@next"],["station0"],["target",204,52]],
  "reaction-time":[["brake"],["finish"],["@next"],["tick"],["tick"],["tick"],["brake"],["finish"]],
  "incline":[["mat"],["mat"],["release"],["@next"],["mat"],["rise",47,118],["release"]],
  "incline-applied-force":[["ring",182,113],["photo"],["@next"],["tilt",377,168],["photo"]],
  "rope-over-edge":[["end",268,108],["meter"],["@next"],["first",316,63],["last",403,164]],
  "hookes-law":[["heavy"],["cursor",372,165],["@next"],["light"],["parcel"],["cursor",408,176]],
  "apparent-weight":[["up"],["down"],["@next"],["steady",254,79],["decel",344,154]],
  "lever-machine":[["stop"],["pivot",80,159],["hand",320,63],["@next"],["clevis",342,67],["winch",210,210],["haul"]],
  "contact-pressure":[["left"],["right"],["load",240,67],["@next"],["sole0",380,170],["load",328,62]],
  "incline-friction-coefficient":[["drop"],["lift",203,49],["drop"],["@next"],["lift",239,97],["drop"],["lift",238,93],["drop"]],
  "impulse":[["catch",150,155],["send",330,155],["@next"],["glove2"],["pause",260,158]],
  "center-of-mass":[["battery",240,60],["lens",340,140],["@next"],["weight1"],["clip",160,120]],
  "force-time-profile":[["end",348,195],["peak",204,99],["@next"],["shear",149,77],["late",149,66]],
  "rocket-equation":[["low"],["low"],["high"],["@next"],["burnWindow",222,126],["flip",240,203],["fly"]],
  "energy-track":[["start",55,120],["hill",365,104],["@next"],["wheel",272,167],["capture",227,57],["run"]],
  "potential":[["coil"],["coil"],["push",286,147],["@next"],["clamp",363,94],["gate",182,122],["fire"]],
  "conservative":[["detour"],["shoe"],["detour"],["@next"],["route",73,99,289,42]],
  "friction-thermal":[["s1"],["s1"],["s1"],["s2"],["@next"],["strip1",100,165],["strip1",380,165],["locate",415,126]],
  "vertical-circle":[["cord",235,119],["launch",359,174],["@next"],["margin",218,186],["test"]],
  "banked-curve":[["broad",163,61],["tight",397,61],["@next"],["entry",330,43],["brake",124,157],["drive"]],
  "kepler-orbits":[["peri",90,120],["apo",266,120],["@next"],["focus",182,120],["shutter",306,62]],
  "satellite-orbit":[["kick",353,85],["coast"],["round",317,175],["@next"],["kick",311,85],["coast"],["round",305,175]]
};
const {round,abs,sqrt,hypot,sin,cos,PI}=Math;
function close(x,y){assert(abs(x-y)<1e-8,x+" ≠ "+y)}
function read(m,state){
  const v=S.frame(m,state);
  assert(!/NaN|undefined|Infinity/.test(v.reading),m.id+" "+v.reading);
  return v;
}
function start(id){
  const m=S.labs.get(id);return read(m,m.initial);
}
function run(v,...actions){
  for(const a of actions){
    const cmd=Array.isArray(a)?a:[a],state=S.act(v,cmd);
    assert(state,v.spec.id+" "+JSON.stringify(v.state)+" has no "+cmd);
    v=read(v.spec,state);
  }
  return v;
}
function outcome(v,pass){
  assert.equal(v.won,pass,v.spec.id+" "+JSON.stringify(v.state)+" "+v.reading);
  checked++;
}
function fresh(v,...base){return read(v.spec,{base,prior:v.state.prior})}
const last={},examples={};
let checked=0,legacy=0,samples=0,resumed=0;
function canFinish(m,initial,old){
  // Teacher examples offer candidate commands, not expected states. At a
  // resumed checkpoint, only today's visible controls are allowed. Search
  // short combinations for changed geometry (e.g. an earlier launch angle).
  const controls=Array.from(new Set([...old,...m.example].map(a=>JSON.stringify(a)))).map(s=>JSON.parse(s));
  // A restored protractor exposes its own release button. The current
  // jack and the oldest recorded protractor used different keys for it.
  if(m.id==="incline-friction-coefficient")controls.push(["rough"]);
  // The earliest lift stored "down". Its visible 390 N key is now
  // "lighter", while the new drum lesson no longer presses scale keys.
  if(m.id==="apparent-weight")controls.push(["lighter"]);
  const queue=[initial],seen=new Set([JSON.stringify(initial)]);
  for(const state of queue){
    const v=S.frame(m,state);
    if(v.won)return true;
    if(queue.length>1500)break;
    for(const cmd of controls){
      const s=S.act(v,cmd);if(!s)continue;
      const key=JSON.stringify(s);
      if(!seen.has(key)){seen.add(key);queue.push(s)}
    }
  }
  return false;
}
for(const [id,old]of Object.entries(previous)){
  let v=start(id);
  const m=v.spec,data=S.load(m,JSON.stringify({actions:old,proof:old}));
  assert.equal(JSON.stringify(data.proof),JSON.stringify(old),id+" V11 award");
  assert.equal(data.steps.length,old.length+1);
  for(const [i,{state}]of data.steps.entries()){
    const view=read(m,state);
    outcome(view,i===old.length);
    B.build(id,view);
    if(i&&i<old.length){
      assert(canFinish(m,state,old),id+" no visible continuation from "+i);
      resumed++;
    }
    if(view.legacyControls.has(old[i]?.[0])){
      assert.equal(S.act(view,old[i]),null,id+" retired operation");
      legacy++;
    }
  }
  for(const [i,a]of m.example.entries()){
    assert.equal(v.met,a[0]==="@next",id+" stage");
    assert.equal(v.won,false);
    assert(!v.reading.includes("舊題"),id+" entered archived challenge");
    const parts=B.build(id,v).parts;
    for(const c of v.controls.values())if(c.apply&&c.kind!=="btn"){
      if(c.kind==="tap"&&S.same(v.state,S.act(v,[c.key])))continue;
      assert(parts.some(p=>p.key===c.key),id+" unbound part "+c.key);
    }
    v=run(v,Array.from(a));
    if(a[0]==="@next")last[id]=v;
    samples++;
  }
  assert(last[id]);
  examples[id]=v;
  outcome(v,true);
}
assert(legacy>15);
{
  // d = ½ g t². Both towers can drive the camera, but the end of
  // the exposure must coincide with the two FIRST contacts.
  const v=last.freefall;
  let hits=0;
  const Y=(t,H)=>round(201-7.5*(H-4.9*t*t));
  for(let g=0;g<=4;g++)for(const side of [0,1])for(let j=0;j<=(side?2:4);j++){
    const trial=run(v,["relay",211,Y(g/2,19.6)],["shutter",side?291:55,Y(j/2,side?4.9:19.6)]);
    outcome(trial,false);
    const photo=run(trial,"expose"),t=(g*side+j+1)/2;
    outcome(photo,t===2&&t-g/2===1);
    if(photo.won){
      hits++;
      assert(photo.reading.includes("8.575 / 3.675 m"));
    }
  }
  assert.equal(hits,2);
}
{
  // The first high shot may differ from the teacher's. An aim drag
  // keeps the angle, a crown drag holds the free horizontal range.
  let trials=0;
  for(let x=5;x<=14;x++)for(let y=4;y<=14;y++){
    const first=run(start("projectile"),["aim",39+10*x,203-10*y],"shoot");
    const t=10/x,valid=2*x*y/10>=20&&2*x*y/10<=22&&y*t-5*t*t>5.5;
    assert.equal(first.met,valid);if(!valid)continue;
    const scale=10/sqrt(x*y),v=run(first,"@next",["aim",round(39+10*x*scale),round(203-10*y*scale)]);
    const [a,b]=v.state.base;
    close(a/b,x/y);
    for(const h of [65,98,118,150]){
      const q=run(v,["apex",209,h]),[u,w]=q.state.base;
      close(u*w,a*b);outcome(q,false);
      const z=10/u,time=2*w/10,through=abs(w*z-5*z*z-5)<=.5;
      outcome(run(q,"shoot"),through&&abs(time*u-20)<=.5);
    }
    outcome(run(v,["apex",209,118],"shoot"),true);
    trials++;
  }
  assert(trials>=3);
}
{
  // Compare a stroke to two shorter strokes. A turn across the shoal
  // can fail even though the point at the bend is outside the circle.
  const v=last["relative-motion"];
  let exits=0;
  for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
    const x=240-5*i,y=x-5*j;
    const route=run(v,["pilot",x,120,y,40]),two=run(v,["pilot",x,120],["pilot",y,40]);
    assert(S.same(route.state,two.state));
    const midway=15-i*1.25,safe=abs(midway)*20/hypot(20,midway)>=7;
    outcome(route,i+j===24&&safe);if(route.won)exits++;
  }
  assert.equal(exits,14);
  close(S.channel(7.5,-7.5),6);
  outcome(run(v,["pilot",120,40]),false);
}
{
  // In the wind layer the first 6-h metres take place before opening,
  // so the *full* descent time cannot be used for wind compensation.
  const v=last["terminal-velocity"];
  let hits=0;
  for(let i=1;i<=3;i++)for(let h=1;h<=16;h++){
    const dq=run(v,["canopy"+(i-1)],["cord",200,198-10*h]);
    const duration=(16-h)/6+i*h/6,wind=(6+(i-1)*Math.min(6,h))/6;
    for(let r=0;r<=20;r++){
      const q=run(dq,["rail",133-3*r,20],"dispatch");
      outcome(q,duration===4&&6/i<=2&&abs(1.5*wind-r/4)<=.25);
      if(q.won)hits++;
    }
  }
  assert.equal(hits,3);
}
{
  const v=last["motion-sensor"];
  let sites=0;
  for(let i=0;i<=8;i++){
    const x=i>5?13-i:8,y=Math.min(i,5);
    const time=(u,w)=>hypot(x-u,y-w)*2/340*1000;
    const at=run(v,["receiver",96+36*x,196-36*y],["target",204,52]);
    let count=0;
    for(let j=0;j<=100;j++){
      const q=run(at,["scope",round(36+3.5*j),216]);
      const gate=t=>abs(t-j/2)<=1.5;
      outcome(q,gate(time(3,4))&&!gate(time(4,3)));
      if(q.won){
        outcome(run(q,["target",240,88]),false);
        count++;
      }
    }
    assert.equal(count>0,x!==y);if(count)sites++;
  }
  assert.equal(sites,8);
}
{
  // Any signal time yields the same reaction distance. Matching only
  // the stop line is insufficient if glass breaks or gate speed drops.
  let v;
  for(let j=0;j<=7;j++){
    const trial=run(start("reaction-time"),...Array(j).fill("tick"),"brake","print");
    assert(!trial.met);
    assert(!run(trial,["seam",151,207]).met);
    v=run(trial,["seam",116,207],"@next");
  }
  let hits=0,unsafe=0,early=0;
  for(let i=0;i<=16;i++)for(let x=0;x<=20;x++){
    const q=run(v,["pressure",339+7*i,53],["trip",46+7*x,81],"finish");
    const brake=2+i/4,coast=x+10,stop=coast+100/(2*brake),aligned=abs(stop-35)<=1;
    outcome(q,aligned&&coast>=19&&brake<=4);
    if(aligned&&brake>4)unsafe++;
    if(aligned&&coast<19)early++;
    if(q.won)hits++;
  }
  assert(hits>3&&unsafe&&early);
  outcome(run(v,["pressure",381,53],"tick","tick","brake","finish"),true);
}
{
  // The recovered rug has μ = H₀/d₀. Work on the front rug is
  // limited by the distance travelled; it cannot make kinetic energy
  // negative. Reuse ALL five heights a learner could have sampled.
  let arrivals=0,short=0;
  for(let j=4;j<=8;j++){
    const v=run(start("incline"),["rise",21,178-6*j],"mat","mat","sample","@next");
    let hits=0;
    for(const pad of [0,1])for(let h=6;h<=40;h++)for(let k=2;k<=15;k++){
      const head=h/20,splice=k/4,mu=pad?.25:.15;
      const before=Math.min(head/mu,splice),after=Math.max(0,head-before*mu)/.4;
      const speed=sqrt(19.6*after*.4),reference=sqrt(19.6*j/10);
      const q=fresh(v,h/2,pad,1,splice);
      outcome(q,abs(before+after-4)<=.1000000001&&abs(speed-reference)<=.1000000001);
      if(before<splice-1e-9){
        assert(q.reading.includes("v = —"));
        short++;
      }
      if(q.won){
        let source=run(v,["height",21,178-3*h],["splice",round(184+12.7*k),134]);
        if(pad)source=run(source,"mat");
        outcome(source,false);
        outcome(run(source,"release"),true);
        hits++;arrivals++;
      }
    }
    assert(hits>=2);
  }
  assert(arrivals&&short);
}
{
  // The frictionless orientation need not be horizontal. For each
  // lockable pull, solve both the clip and final-tilt constraints.
  const deg=PI/180;
  for(const force of [2,3,4]){
    const arm=152+7*force;
    const v=run(start("incline-applied-force"),["ring",round(47+arm*sqrt(3)/2),round(212-arm/2)],"record","@next");
    let hits=0;
    const set=(key,r,t)=>[key,round(220+r*cos(t*deg)),round(120-r*sin(t*deg))];
    for(let j=-21;j<=21;j++)for(let t=-32;t<=32;t++){
      const friction=19.6*sin(t*deg)-force,old=9.8-force;
      const staticF=abs(friction)<=9.8*cos(t*deg);
      const zero=abs(19.6*sin(j*deg)-force)<=.25;
      const q=fresh(v,force,0,t,j);
      assert.equal(!!q.controls.get("photo").apply,staticF);
      if(!staticF)continue;
      const photo=run(q,"photo");
      outcome(photo,t<=j&&zero&&friction<0&&abs(old+friction)<.4);
      if(photo.won){
        outcome(run(v,set("tilt",164,t),set("sensor",222,j),"photo"),true);
        hits++;
      }
    }
    assert(hits>1);
  }
}
{
  // Starting from rest, integrate dv/dt = gh/L via v dh/dt.
  // The solution after the first photograph follows from the measured
  // length and speed, without inverting the first shutter's time.
  const v=last["rope-over-edge"];
  let hits=0,missed=0;
  for(let g=30;g<=60;g++)for(let d=0;d<=60;d++){
    const h=g/20,w=sqrt(9.8/4),velocity=w*sqrt(h*h-1.5**2),dt=d/100;
    const last=h*Math.cosh(w*dt)+velocity/w*Math.sinh(w*dt);
    const q=fresh(v,6,g,d,1);
    outcome(q,abs(h/4-.5)<=.02&&abs(last/4-.75)<=.02);
    if(last>4){assert(!q.won);missed++}
    if(q.won){
      const a=(4*d-120)*PI/180;
      outcome(run(v,["lag",round(381+56*sin(a)),round(132-56*cos(a))],["beam",260,round(42+44*h)],"shoot"),true);
      hits++;
    }
  }
  assert(hits>3&&missed>0);
}
{
  // Correct the zero either with an empty sack or with a standard mass.
  // A gross mass read on an uncorrected scale never counts as the net.
  const v=last["hookes-law"];
  for(const item of [null,"light","heavy"]){
    const trial=item?run(v,item):v;
    const corrected=run(trial,["tare",177,98],"parcel");
    assert.match(corrected.reading,/5\.5 cm/);
    for(let k=0;k<=16;k++)outcome(run(corrected,["cursor",300+9*k,166]),k===11);
  }
  const gross=run(v,"parcel",["cursor",417,166]);
  assert.match(gross.reading,/6\.5 cm/);outcome(gross,false);
}
{
  // The area of the velocity trapezoid gives the floor height.
  const v=last["apparent-weight"];
  let hits=0,timeOnly=0,heightOnly=0;
  for(let a=2;a<=38;a++)for(let b=a;b<=38;b++){
    const peak=2*sqrt(a/10),go=peak/2,coast=(b-a)/(10*peak);
    const height=peak*(go+coast),time=2*go+coast;
    const q=fresh(v,a,b,2,590,390,1);
    const floor=abs(height-4)<=.001,clock=abs(time-3)<=.001;
    outcome(q,floor&&clock);
    if(floor&&!clock)heightOnly++;
    if(!floor&&clock)timeOnly++;
    if(q.won)hits++;
  }
  assert.equal(hits,1);assert(heightOnly&&timeOnly);
}
{
  // Nₗ+Nᵣ = 600 N; sum the moments about the left foot. Test each
  // 25 cm setting and each legal sole allocation, including equality.
  const v=last["contact-pressure"];
  let hits=0;
  for(let left=1;left<=3;left++)for(let a=4;a<=28;a++)for(let b=4;b<=28;b++){
    const reaction=(450*a/4+150*b/4)/8;
    const ok=600-reaction<=112.5*left&&reaction<=162.5*(4-left);
    const q=fresh(v,left,4-left,a/4,b/4);
    outcome(q,ok);
    if(ok){
      outcome(run(v,["front",round(100+8.75*b),76],["rear",round(100+8.75*a),32],["sole0",380,171]),true);
      hits++;
    }
  }
  assert.equal(hits,3);
}
{
  // Coarse tests may be too close. Probe OUTSIDE the interval and
  // recover, then use two independent methods to bracket μₛ.
  const lift=a=>["lift",round(40+230*cos(a*PI/180)),round(212-230*sin(a*PI/180))];
  const spec=S.labs.get("incline-friction-coefficient");
  const saved=S.history(spec,[lift(30)]);
  assert.equal(saved.length,2);
  const closePair=run(read(spec,saved[1].state),"rough",lift(31),"rough");
  assert(!closePair.met);
  const outer=run(closePair,lift(10),"rough");
  assert(outer.met);
  const v=run(outer,"@next");
  const recheck=run(outer,lift(45),lift(8),"@next");
  assert(S.same(recheck.state.base,v.state.base));
  assert(recheck.controls.get("pair").apply);
  assert(!recheck.controls.has("drop"));
  let slope=0,table=0;
  for(let t=5;t<=50;t++)for(let f=5;f<=95;f++){
    const a=t*PI/180,ramp=sin(a)>.58*cos(a),flat=f>58;
    const q=fresh(v,t,10,31,1,f);
    outcome(q,ramp!==flat&&abs(sin(a)/cos(a)-f/100)<=.025);
    if(q.won){
      const preset=run(v,["force",round(306+1.6*f),133],["bank",round(40+200*cos(a)),round(182-200*sin(a))]);
      outcome(preset,false);outcome(run(preset,"pair"),true);
      if(ramp)slope++;else table++;
    }
  }
  assert(slope&&table);
}
{
  // Invert a catch and return stroke for all leftward drive settings
  // that reverse before release. At t=0.5 the sign may already have
  // changed, so compute the peak independently from each half's work.
  const first=start("impulse");
  let realizable=0;
  for(let a=1;a<=8;a++)for(let b=1;b<=8;b++){
    const mid=3-a/2,exit=mid-b/2;if(exit>=0)continue;
    const xHalf=1.5-a/8,xEnd=xHalf+mid/2-b/8;
    const turn=mid>0?xHalf+mid**2/(2*b):9/(2*a);
    const x=round(174+140*turn),y=round(174+140*xEnd);
    const grip=run(first,["scoop",x,219,y,219]);
    const dials=run(first,["catch",150,100+11*a],["send",330,100+11*b]);
    assert(S.same(grip.state,dials.state));
    assert.equal(grip.met,a===5&&b===5);realizable++;
    const varied=run(first,["scoop",198,184,x,201,x-1,212,y,228]);
    assert(S.same(varied.state,dials.state));
  }
  assert.equal(realizable,49);
  assert(!run(first,["scoop",300,219]).met);
  assert(run(first,["scoop",300,219,244,219]).reading.includes("0.6 s"));
  // Momentum and displacement through the pause must both match.
  const v=last.impulse;
  let endpoints=0,hits=0;
  for(let t=2;t<=18;t++)for(let p=6;p<=16;p++)for(let f=4;f<=16;f++){
    const q=fresh(v,t,p,f),stopped=p*t===120,rebounds=p*t+f*(20-t)===200;
    outcome(q,stopped&&rebounds);
    if(rebounds&&!stopped)endpoints++;
    if(q.won){
      outcome(run(v,["fingers",240+10*t,122-5*f],["palm",40+10*t,122-5*p]),true);
      hits++;
    }
  }
  assert.equal(hits,3);assert(endpoints>hits);
}
{
  // Point masses on either side. Some loadings cancel both first moments
  // but leave too much yaw inertia. Both battery/camera orientations work.
  for(const y of [0,2]){
    const v=run(start("center-of-mass"),["frame",320,120+20*y],["battery",240,60],"@next");
    let hits=0,heavy=0;
    for(const side of [-2,2])for(let a=-8;a<=8;a++)for(let b=-8;b<=8;b++){
      const centered=2+a+2*b===0&&2*y-3+1-side===0;
      const inertia=hypot(a,side)**2+2*hypot(b,side)**2;
      const q=fresh(v,4,y,-3,0,0,0,a,b,side);
      outcome(q,centered&&inertia<=16+1e-9);
      if(centered&&!q.won)heavy++;
      if(q.won){
        const pair=[["heavyRail",240+20*b,120-20*side],["lightRail",240+20*a,120+20*side]];
        outcome(run(v,...pair),true);outcome(run(v,...pair.reverse()),true);
        hits++;
      }
    }
    assert.equal(hits,2);assert(heavy>0);
  }
}
{
  // The same triangular profile may be cut in a single stroke, or
  // adjusted at the two existing pins. Equal full area alone fails.
  const v=start("force-time-profile");
  for(let peak=1;peak<=10;peak++)for(let height=2;height<=20;height++)for(let end=3;end<=5;end++){
    const x=60+18*peak,y=195-8*height,t=60+72*end;
    const blade=run(v,["cam",x,y,t,195]);
    const pins=run(v,["peak",x,y],["end",t,195]);
    assert(S.same(blade.state,pins.state));
    // Sum the force at the midpoints of eight quarter-second strips.
    let J=0;
    for(let i=0;i<8;i++){
      const u=i+.5;
      J+=height/8*(u<peak?u/peak:(4*end-u)/(4*end-peak));
    }
    assert.equal(blade.met,end===4&&height===12&&abs(J-6)<1e-8);
  }
}
{
  // Capping Δv gives m₁ / m₀ = exp(-Δv/u). The available propellant
  // caps the actually delivered increment. Exhaust order still matters.
  const hits=[];
  for(const flag of [0,1,2]){
    const speed=[1000,1000,1000];speed[flag]=2000;
    const v=run(start("rocket-equation"),...speed.slice(0,2).map(x=>x===1000?"low":"high"));
    for(let i=1;i<=150;i++){
      const pulse=2*i,inc=Math.min(pulse,speed[2]*Math.log(8/7));
      const v0=speed[0]*Math.log(10/9)+speed[1]*Math.log(9/8),fuel=8*Math.exp(-inc/speed[2])-7;
      const sample=run(v,["cutoff",round(60+1.2*pulse),206]),[mass,dv]=sample.state.base;
      close(dv,v0+inc);close(mass,7+fuel);
      assert.equal(sample.met,v0+inc>470&&fuel>=.04);
      if(sample.met)hits.push([flag,pulse]);
    }
  }
  assert.deepEqual(hits,[[2,248],[2,250],[2,252],[2,254]]);
  // Splitting the 3 t allocation at all three discontinuities gives
  // the velocity at the turn and at shutdown independently.
  const v=last["rocket-equation"];
  for(let j=0;j<=40;j++)for(let k=1;k<=59;k++){
    let speed=0,peak=0;
    for(let i=0;i<60;i++){
      const u=i>=j&&i<j+20?2000:1000;
      speed+=(i<k?1:-1)*u*Math.log((200-i)/(199-i));
      if(i===k-1)peak=speed;
    }
    outcome(fresh(v,j,1,k),abs(peak-236)<=8&&abs(speed)<=12);
  }
}
{
  // A paired observation survives moving the clutch. Changing the test
  // mass's lift invalidates BOTH readings. Test either order on the track.
  const v=last["energy-track"];
  let solutions=0;
  const place=i=>["wheel",55+31*i,160],hoist=h=>["hoist",437,212-4*h];
  for(let h=0;h<=24;h++)for(let left=2;left<=4;left++)for(let right=6;right<=8;right++){
    const a=5.6**2+19.6*2.5;
    function coupled(j,height){
      const speed=sqrt(a-19.6*height*cos(PI*j/10)**2);
      return speed>=7&&speed<=8;
    }
    const after=a-19.6*h/20;
    const ok=coupled(left,2.5)&&coupled(right,3)&&after<8.7**2&&after-58.8>=9&&after-58.8<=16;
    for(const [i,j]of [[left,right],[right,left]]){
      const first=run(v,hoist(h),place(i),"test");
      outcome(first,false);
      const pair=run(first,place(j),"test");
      outcome(pair,ok);
      if(ok){
        assert(pair.reading.includes("↘ / ↗"));
        const reset=run(pair,hoist(h-1));
        outcome(reset,false);assert.deepEqual(Array.from(reset.state.base.slice(-2)),[-1,-1]);
        outcome(run(reset,"test"),false);
        solutions++;
      }
    }
  }
  assert.equal(solutions,14);
}
{
  // A chosen local thermal alarm is retained, not replaced by the
  // sample threshold. Test both outer zones at every valid stop.
  const scan=t=>["scan",round(30+1.4*t),69];
  for(const side of [0,2])for(let t=140;t<=162;t++){
    const v=run(start("friction-thermal"),["rack1",254,141],["rack"+side,114+140*side,167],scan(t));
    const alarm=19.6*.75*(t-100)/100;
    assert.equal(v.met,alarm>=6&&alarm<=9);if(!v.met)continue;
    const trial=run(v,"@next",["strip1",100,165],["strip1",380,165]);
    let valid=0;
    for(let i=0;i<100;i++){
      const point=run(trial,["locate",round(30+1.4*(side*100+i)),127]);
      outcome(point,abs(9.8*i/100-alarm)<=.1);
      if(point.won)valid++;
    }
    assert(valid>=2);
    outcome(run(trial,["locate",round(30+1.4*((2-side)*100+75)),127]),false);
  }
}
{
  // At the limit v² = 5 g r. Keep tiny negative cancellation noise
  // separate from a real slack rope. A 31.0003125 N load is over 31 N.
  const sizes=[];
  for(const [r,v0]of [[.64,5.6],[.81,6.3],[1,7]]){
    const knot=run(start("vertical-circle"),["knot",round(151+84*r),119],["launch",round(279+40*(v0-5)),174]);
    assert(knot.met);
    const v=run(knot,"@next");
    let count=0;
    for(let a=0;a<=80;a++)for(let b=a;b<=80;b++){
      const lo=(round(200*v0)+a)/200,hi=(round(200*v0)+b)/200;
      const upside=.5*((lo**2-4*9.8*r)/r-9.8),downside=.5*(hi**2/r+9.8);
      const q=fresh(v,r,lo,1,hi);
      outcome(q,b-a>=12&&upside>=1&&downside<=31);
      if(q.won){
        const test=run(v,["upper",round(42+4.9*b),199],["lower",round(42+4.9*a),164]);
        outcome(test,false);outcome(run(test,"test"),true);count++;
      }
      if(!a)assert(q.reading.includes("T↑ min = 0 N"));
      if(downside>31&&downside<31.0005)assert(q.reading.includes("31.0003 N"));
    }
    sizes.push(count);
  }
  assert.deepEqual(sizes,[1,6,10]);
}
{
  // The two taut strings to the foci have the same combined length at
  // every point. Moving the second tack alone must preserve the period.
  const v=start("kepler-orbits");
  for(const c of [.5,1,1.5]){
    const pin=run(v,["tack",156+44*c,120]),[a,b]=pin.state.base;
    close(a+b,5);
    const sample=run(pin,["string",156+22*c,round(120-22*sqrt(16-c*c))]);
    // A sharp angle does not imply a longer string. Move a real stylus
    // along a single ellipse, then change the lengths of both legs.
    for(let d=42;d<=138;d+=3){
      const tip=rad=>["string",round(156+22*(c+4*cos(rad))),round(120-22*sqrt(16-c*c)*sin(rad))];
      const q=run(pin,tip(d*PI/180));
      const [p1,q1,,angle]=q.state.base;
      const part=B.build("kepler-orbits",q).parts.find(p=>p.key==="string");
      assert.equal(part.kind,"pad");
      close(p1+q1,8);close(q1-p1,2*c);
      assert.equal(angle,d);
      const {x,y}=q.controls.get("string"),D=[0,44*c].map(dx=>hypot(x-156-dx,y-120)/22);
      close(D[0]+D[1],8);
      assert.equal(q.met,c<1.5);
      const short=run(q,["string",round(156+22*c),95]);
      assert(!short.met&&short.state.base[0]+short.state.base[1]<8);
      const long=run(q,["string",round(156+22*c),18]);
      assert(!long.met&&long.state.base[0]+long.state.base[1]>8);
    }
    const [p,q]=sample.state.base;
    close(q-p,2*c);close(((p+q)/2)**1.5,8);
    assert.equal(sample.met,c<1.5);
    if(!sample.met)continue;
    let hits=0;
    const final=run(sample,"@next");
    for(let j=4;j<=16;j++)for(let d=12;d<=144;d+=3){
      const peri=j/4,apo=8-peri,angle=d*PI/180;
      const q=run(final,["focus",round(132+25*peri),120],
        ["shutter",round(232+100*cos(angle)),round(120-25*sqrt(peri*apo)*sin(angle))]);
      const speedRatio=apo/peri,e=(speedRatio-1)/(speedRatio+1);
      const matches=abs((angle+e*sin(angle))/(PI/2-e)-1)<=.08;
      outcome(q,e===2*c/4&&matches);
      if(q.won)hits++;
    }
    assert(hits>=2);
    outcome(run(final,["focus",182,120],["shutter",306,62]),c===1);
  }
}
{
  // Not all burns cost the same Δv. Once that sum has been set, a
  // transfer on the planning bar changes the two increments equally
  // and oppositely. Direct planning without this aid stays available.
  const v=last["satellite-orbit"];
  const plan=run(v,["kick",290,85],"coast",["round",326,175]);
  let hits=0;
  for(let i=20;i<=60;i++){
    const q=run(plan,["splitBurn",round(224+220*i/80),121]),[a,b]=q.state.base;
    close(a,i/200);close(a+b,.4);
    const single=run(v,["kick",248+3*(i-20),85],"coast",["round",248+3*(60-i),175]);
    assert(S.same(q.state,single.state));if(q.won)hits++;
  }
  assert(hits>0);
  const over=run(v,["kick",320,85],"coast",["round",311,175]);
  for(const pos of [224,300,337,444])outcome(run(over,["splitBurn",pos,121]),false);
}
{
  // Ideal lever work is invariant. Make three different first-stage
  // measurements; both the drum capacity and the force limit must follow.
  const top=start("lever-machine"),wind=["crank",454,120,416,158,378,120,416,82];
  const meter=run(top,"hatch",["pivot",80,159]);
  const counts=[],manual=["crank",454,120];
  for(let r=1;r<=9;r++){
    const first=run(meter,["hand",40*(r+2),63]);
    assert.equal(first.met,240/r<=48&&15*r<=110);
    if(!first.met)continue;
    let solutions=0,stall=0,full=0;
    const drum=run(first,"@next"),cap=15*r/2,force=360/r;
    for(let p=6;p<=12;p++)for(let q=2;q<=11;q++){
      const v=run(drum,["clevis",100+22*p,67],["winch",100+22*q,210]);
      const hand=run(v,wind),quarter=run(v,manual);
      const rope=t=>hypot(10*(p*cos(t)-q),65-10*p*sin(t)),wound=t=>rope(0)-rope(t);
      // Check tension from differential work, not the game's moment arm.
      const F=t=>240*20*cos(t)*.000002/(rope(t-.000001)-rope(t+.000001));
      let maxF=0;
      for(let j=0;j<=360;j++)maxF=Math.max(maxF,F(PI*j/2160));
      const fits=maxF<=force&&wound(PI/6)<=cap;
      outcome(hand,false);
      outcome(run(hand,"latch"),fits);
      const [, ,angle,reason,peak,take]=hand.state.base;
      assert(abs(take-wound(angle))<1e-6);
      if(fits){
        solutions++;
        close(angle,PI/6);
        assert(abs(peak-maxF)<.001);
        outcome(quarter,false);
        const [, ,stop,flag,,draw]=quarter.state.base;
        assert.equal(flag,0);
        assert(stop>0&&stop<PI/6&&abs(draw-cap/4)<.00001);
        const back=run(quarter,["crank",416,82]);
        close(back.state.base[2],0);
        outcome(run(quarter,["crank",416,158,378,120,416,82]),false);
        outcome(run(quarter,["crank",416,158,378,120,416,82],"latch"),true);
        const chord=run(v,["crank",416,158]);
        assert(S.same(chord.state,v.state));
      }else if(reason===2){
        if(F(0)<force)stall++;
        assert(peak>=force-.0001);
      }else{
        full++;
        assert.equal(reason,3);assert(abs(cap-take)<.0001);
      }
    }
    counts.push(solutions);assert(stall>0&&full>0);
  }
  assert.deepEqual(counts,[5,4,2]);
}
{
  // A direct trip must not lock out a detour or vice versa. Select
  // each material both before and after the frictionless comparison.
  const top=start("conservative"),choose=i=>["lining",264+60*i,209];
  for(const way of ["direct","detour"])for(let i=1;i<=3;i++){
    const other=way==="direct"?"detour":"direct",length=way==="direct"?5:7;
    const material=[0,1.8,2,2.2][i],after=run(top,way,choose(i));
    assert(!after.met&&after.reading.endsWith("—"));
    const crossed=run(after,other);
    assert(!crossed.met);
    const paired=run(crossed,way);assert(paired.met);
    assert(paired.reading.endsWith("W = "+Number((29.4+length*material).toFixed(1))+" J"));
    const swap=run(paired,choose(i%3+1));
    assert(!swap.met);assert(run(swap,way).met);
    const reverse=run(top,choose(i),way,choose(0),way);assert(reverse.met);
    for(const pair of [paired,reverse]){
      const v=run(pair,"@next");let hits=0;
      for(let y=42;y<=204;y++){
        const route=run(v,["route",73,y,289,42]);
        const length=(204-y+hypot(216,y-42))/54;
        outcome(route,abs(29.4+material*length-41.4)<=.400001);
        if(route.won)hits++;
      }
      assert(hits>2);outcome(run(v,["route",289,42]),false);
      outcome(run(v,["route",73,99,289,42]),i===2);
      outcome(run(v,["route",73,61,270,42]),false);
    }
  }
}
{
  // Compression is measured from the free spring length. Raising the
  // same marker by a whole compression changes both N and the gate.
  const v=start("potential"),matches=[];
  for(let i=0;i<3;i++)for(let d=11;d<=24;d++){
    const first=run(v,["magazine",322+60*i,171],["push",286,66+9*(d-11)]);
    const k=[98,245,196][i],height=k*(d/100)**2/9.8*100;
    assert.equal(first.met,abs(height-4*d)<1e-7);
    if(!first.met)continue;
    const base=run(first,"@next"),wins=[];
    for(let n=6;n<=16;n+=.5){
      const mount=run(base,["clamp",363,round(38+7*n)]);
      close(mount.state.base[2],n);
      const total=980/n*(d/100)**2,h=100*total/4.9-d;
      for(let H=0;H<=100;H++){
        const fired=run(mount,["gate",182,152-H],"fire");
        const K=total-4.9*(d+H)/100;
        // The allowed interval includes 48.0% and 52.0%. The same
        // SI calculation at exactly zero speed must not flash the gate.
        const pct=100*K/total;
        assert.equal(fired.reading.includes("未穿越光閘"),K<=1e-10);
        outcome(fired,abs(h-height)<=2&&pct>=48-1e-9&&pct<=52+1e-9);
        if(fired.won)wins.push([n,H]);
      }
    }
    assert(wins.length>1);
    matches.push([d,wins]);
    outcome(run(base,["clamp",363,94],["gate",182,122],"fire"),d===20);
  }
  assert.deepEqual(matches.map(x=>x[0]),[16,20]);
  assert(matches[0][1].every(([n,H])=>n===6.5&&H<26));
  assert.deepEqual(matches[1][1],[[8,28],[8,29],[8,30],[8,31],[8,32]]);
}
{
  // The energy cost per painted metre is constant. Front and rear bands
  // can give equal arrival speeds yet disagree at the midpoint checkpoint.
  const v=start("banked-curve"),angles=[36,41,45,49],lengths=[];
  for(let i=0;i<4;i++){
    const benchmark=run(v,["pace",157+40*i,22]),speed=12+i;
    let valid=0,base;
    for(let angle=5;angle<=58;angle++){
      const rad=angle*PI/180,h=round(192-185*sin(rad)),x=round(32+185*cos(rad));
      const paired=run(benchmark,["broad",x,h],["tight",234+x,h]);
      assert.equal(paired.met,abs(9.8*Math.tan(rad)-speed*speed/20)<.1);
      if(paired.met){valid++;assert.equal(angles[i],angle);base=run(paired,"@next")}
    }
    assert.equal(valid,1);
    const acc=9.8*Math.tan(angles[i]*PI/180);let solutions=0;
    for(let t=160;t<=220;t++){
      const car=run(base,["entry",140+5*(t-160),43]),u=(t/10)**2;
      for(let d=0;d<=60;d++){
        const end=58+6*d,start=418-6*d;
        const front=run(car,["paint",58,157,end,157],"drive");
        const rear=run(car,["paint",start,112,start,157,418,157],"drive");
        close(front.state.base[1],d);close(rear.state.base[1],d);
        const fits=abs(u/40-acc)<.1&&abs((u-4*d)/20-acc)<.1;
        outcome(front,fits);outcome(rear,fits&&2*Math.max(0,d-30)>=d);
        if(!fits)continue;
        assert.notEqual(front.reading,rear.reading);
        solutions++;lengths.push(d);
        const twice=run(car,["paint",58,157,end,157,58,157],"drive");
        assert(S.same(twice.state,front.state));
        // Paint both ends, skipping a gap while the pen is raised.
        const x=58+6*Math.ceil(d/2),y=418-6*Math.floor(d/2);
        const split=run(car,["paint",58,157,x,157,x,112,y,112,y,157,418,157],"drive");
        close(split.state.base[1],d);outcome(split,true);
      }
    }
    assert.equal(solutions,2);
  }
  assert.deepEqual(lengths,[35,36,42,43,48,49,56,57]);
}
console.log("Verified",Object.keys(previous).length,"V11 proofs,",legacy,"retired replay operations,",resumed,"partially saved paths,",samples,"demo commands and",checked,"physics outcomes.");
