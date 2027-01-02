// Run with node tools/tests/em-exchanges-test.js. Check retained and live
// experiments separately. A displayed answer never substitutes for a trial.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const app={},root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
for(const name of ["engine","catalog","scene","studio","em-studio","spatial","em-solids"]){
  new Function("window",fs.readFileSync(path.join(root,"js/missions",name+".js"),"utf8"))(app);
}
const {studio:S,spatial:B}=app.ProbeLab;
const next=["@next"],previous={
  "resistors": [["clamp",91,139],["clamp",258,87],["@next"],["slideA",146,85],["slideB",322,34],["slideC",358,197],["compare"]],
  "wheatstone": [["trim",150,201],["@next"],["trim",78,201],["lock",306,201],["@next"],["trim",114,201],["tag",394,201],["check"]],
  "rl-transient": [["dt",308,149],["shunt"],["@next"],["extra",134,211],["dt",358,149],["shunt"]],
  "diode-rectifier": [["d1"],["d2"],["testA"],["testB"],["@next"],["testB"],["testA"],["d1"],["testA"],["testB"]],
  "electric-heating": [["high",110,160],["low",370,160],["@next"],["low",110,160],["low",370,160],["high",240,160]],
  "electrolysis": [["step"],["pol"],["step"],["@next"],["step"],["step"],["plate"],["pol"],["step"],["step"]],
  "bode-low-pass": [["f1"],["tone",209,203],["@next"],["f2"],["tone",67,203,413,203,194,203]],
  "equipotential-mapping": [["sweep",212,180],["@next"],["angle",324,173],["sweep",227,89,232,120,227,151,212,180]],
  "electric-potential": [["move",142,103,328,129,408,177],["@next"],["divide",229,213],["move",142,103,240,51,328,129,408,177]],
  "current-field": [["probe",215,120],["@next"],["fork",445,154],["@next"],["keep"],["probe",165,120],["keep"],["probe",190,120]],
  "induction": [["write",176,92,303,92],["@next"],["terminal",48,130],["write",224,129,332,112,440,95]],
  "mass-spec": [["field",116,149],["divider",126,215],["@next"],["slit",438,72],["divider",244,168],["left",158,42]],
  "rail-rods": [["gear",276,195],["tow",166,126],["@next"],["gear",60,195],["trip",218,64],["tow",270,126]],
  "hall-effect": [["sample"],["field"],["sample"],["@next"],["null",312,205],["drift",208,110]],
  "dc-motor": [["rheostat",262,215],["run"],["@next"],["rheostat",223,215],["run"],["@next"],["rheostat",184,215],["run"],["rheostat",106,215],["run"]],
  "solenoid-field": [["probe",440,174],["supply"],["probe",40,174],["@next"],["model",340,148]],
  "millikan": [["gap",188,148],["@next"],["jump",320,103],["count",194,185],["@next"],["preset",220,203],["expose"]],
  "blackbody": [["distance",269,187],["@next"],["slit",192,184],["@next"],["heater",302,194],["iris",155,109],["expose"]],
  "solar-cell": [["load",245,207],["@next"],["bridge0",140,24],["bridge2",272,118],["load",217,157],["send2"]],
  "geiger-statistics": [["split",240,193],["sample"],["@next"],["split",312,193],["sample"],["split",348,193],["sample"],["split",330,193],["sample"]],
  "bohr-hydrogen": [["gap",421,206],["@next"],["gap",115,206],["gap",344,206],["@next"],["line2",215,83],["line3",215,139],["line0",215,195]]
};
const intermediate={
  "mass-spec": [["field",116,149],["cup",126,215],["@next"],["magnet",254,168],["slit",438,72]],
  "solenoid-field": [["probe",440,174],["supply"],["probe",40,174],["@next"],["ends",340,80],["caliper",462,163]],
  "resistors": [["sense",91,139],["sense",258,87],["@next"],["slideA",146,85],["fork",306,90],["compare"]],
  "dc-motor": [["rheostat",262,215],["run"],["@next"],["rheostat",223,215],["run"],["@next"],["rheostat",184,215],["relay",274,149],["run"]],
  "solar-cell": [["load",245,207],["@next"],["bridge0",140,24],["bridge2",272,118],["load",217,157],["airtime",195,223]],
  "diode-rectifier": [["d1"],["d2"],["phase",336,213],["@next"],["phase",336,213],["d1"],["phase",336,213]],
  "rl-transient": [["dt",308,149],["shunt"],["@next"],["dt",358,149],["extra",202,211],["delay",383,83],["shunt"]],
  "blackbody": [["distance",269,187],["@next"],["bands",270,184,192,184],["@next"],["heater",302,194],["iris",155,109],["expose"]]
};
let cases=0,grips=0;
function near(a,b,e=1e-8){assert(Math.abs(a-b)<e,a+" ≠ "+b);}
function verdict(v,pass){
  assert.equal(v.won,!!pass,v.spec.id+" "+JSON.stringify(v.state.base)+" "+v.reading);
  cases++;
}
function hardware(v){return B.build(v.spec.id,v);}
function walk(v,...sequence){
  for(const a of sequence){
    const ns=S.act(v,a);
    assert(ns,v.spec.id+" missing "+a);
    v=S.frame(v.spec,ns);
  }
  return v;
}
function bench(id){
  const spec=S.labs.get(id),start=S.frame(spec,spec.initial),live=spec.example;
  const challenge=walk(start,...live.slice(0,live.map(a=>a[0]).lastIndexOf("@next")+1));
  const prove=route=>{
    const transcript=S.history(spec,route);
    assert.equal(transcript.length,route.length+1,id+" truncated proof");
    for(const [i,{state}]of transcript.entries()){
      const v=S.frame(spec,state);
      verdict(v,i===route.length);
      for(const c of v.controls.values())if(c.kind==="drag"&&!c.trace&&c.value!=null){
        assert.equal(typeof c.value,"string");
        assert(c.value.length&&c.value.length<=15,id+" "+c.key+" readout length");
        assert(!/NaN|undefined|Infinity|null/.test(c.value),id+" "+c.key+" invalid readout");
      }
      const action=route[i];
      if(action&&v.legacyControls.has(action[0])){
        assert.equal(S.act(v,action),null,id+" retired key accepted as live input");
        assert(!v.controls.has(action[0]));
      }
      assert.equal(v.met,route[i]?.[0]==="@next",id+" checkpoint "+i);
      // Old and new records must restore the independently retained proof
      // even while replay is paused at an earlier measurement.
      const prefix=route.slice(0,i);
      const restored=S.load(spec,JSON.stringify({actions:prefix,proof:route}));
      assert(S.same(restored.steps.at(-1).state,state),id+" partial history");
      assert.deepEqual(restored.proof,route,id+" earned proof");
      if(!v.won)assert.equal(S.load(spec,JSON.stringify({proof:prefix})).proof,null);
      const m=hardware(v);
      for(const c of v.controls.values()){
        if(c.key==="@next"||!c.apply)continue;
        const p=m.parts.find(p=>p.key===c.key);
        assert(p&&(c.kind!=="drag"||p.kind&&p.points.length>1),id+" control "+c.key);
        grips++;
      }
    }
    return S.frame(spec,transcript.at(-1).state);
  };
  prove(previous[id]);
  if(intermediate[id])prove(intermediate[id]);
  const done=prove(live);
  assert.deepEqual(walk(start,...live).state,done.state);
  // A phone touch rounded two scene units off the recorded trajectory
  // must not strand a learner at a required transition. Full-resolution
  // keyboard actions still use S.act without any pointer detents.
  const states=S.history(spec,live);
  for(const [j,action]of live.entries()){
    const v=S.frame(spec,states[j].state),c=v.controls.get(action[0]);
    if(c.kind!=="drag")continue;
    for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(dx*dx+dy*dy<=5){
      const p=action.slice(1).map((n,i)=>Math.max(0,Math.min(i%2?240:480,n+(i%2?dy:dx))));
      const input=[c.key,...(c.trace?p:S.pointer(c,p))];
      verdict(walk(v,input,...live.slice(j+1)),true);
    }
  }
  // An archived control is available to transcript replay only.
  const resume=route=>{
    const h=S.history(spec,route);
    assert.equal(h.length,route.length+1,id+" old trial");
    return S.frame(spec,h.at(-1).state);
  };
  return {start,challenge,done,prove,resume};
}

{
  const {start,resume,challenge:strip}=bench("resistors");
  const challenge=resume(intermediate.resistors.slice(0,3));
  assert(!walk(start,["pickup",258,87],["pickup",258,186]).met);
  assert(walk(start,["pickup",258,186],["pickup",91,139]).met);
  assert(!resume([["sense",258,87],["sense",258,186]]).met);
  assert(resume([["sense",258,186],["sense",91,139]]).met);
  // Two clips on a common 12-ohm wire. Resistances beyond both clips
  // carry zero current. A crossed return shunts the entire upper branch.
  let matches=0;
  for(let a=1;a<=10;a++)for(let b=1;b<=11;b++)for(let p=1;p<=12;p++){
    const v=walk(strip,["slideA",110+12*(a-1),85],["returnTap",373,30+13*p],["brush",285,30+13*b]);
    verdict(v,false);
    const measured=walk(v,["compare"]);
    const total=p>b?18*p/(a*p+b*(p-b)):18/(a+b-p),upper=p>b?total*(p-b)/p:0;
    const out=measured.reading.match(/A\/B\/C  ([\d.]+) \/ ([\d.]+) \/ ([\d.]+) A · U∥ ([\d.]+) V/);
    [total,upper,total-upper,18-a*total].forEach((q,i)=>near(+out[i+1],q,.0051));
    verdict(measured,a===4&&b===3&&p===9);
    if(measured.won)matches++;
    if(b===p)assert.equal(+out[4],0);
    if(a===4&&b===6&&p===9)assert.match(measured.reading,/3 \/ 1 \/ 2 A.*6 V/);
  }
  assert.equal(matches,1);
  for(let a=1;a<=10;a++)for(let b=1;b<=8;b++){
    const v=walk(challenge,["slideA",110+12*(a-1),85],["fork",306,39+17*b]);
    assert.equal(v.state.base[3]+v.state.base[4],9);
    verdict(v,false);
    const measured=walk(v,["compare"]);
    // Calculate with conductances, independently of the rendered series model.
    const g=1/b+1/(9-b),volts=18/(1+a*g),amps=volts*g;
    verdict(measured,amps===3&&volts===6&&volts/b===2);
    if(a===4&&b===6)assert.match(measured.reading,/3 \/ 1 \/ 2 A.*6 V/);
  }
}

{
  const {start}=bench("wheatstone");
  for(const [pos,x]of [[306,6],[430,4]]){
    const c=walk(start,["trim",150,201],next,["trim",78,201],["lock",pos,201],next);
    for(let l=1;l<=20;l++){
      const v=walk(c,["jockey",28,180-8*l]);
      const d=6*(l/21-x/(8+x));
      near(+v.reading.match(/ΔV = ([+.\d-]+)/)[1],d,.00051);
      for(const tag of [4,6])verdict(walk(v,["tag",286+18*tag,201],["check"]),Math.abs(d)<1e-12&&x===tag);
      const r=walk(v,["trim",30+24*(3*x/4-1),201],["tag",286+18*x,201],["check"]);
      verdict(r,true);
    }
  }
}

{
  const {start,challenge}=bench("rl-transient");
  assert(!start.controls.has("gate"));
  assert.equal(S.act(start,["shunt"]),null);
  for(let t=5;t<=30;t++){
    const held=walk(start,["dt",258+5*t,149],["record"]);
    assert(!held.met,"recording without a decay measurement");
    const original=1-Math.exp(-.1*t);
    for(let n=0;n<=Math.min(20,40-t);n++){
      const y=original/Math.exp(.1*n);
      const measured=walk(held,["gate",258+5*(t+n),Math.round(135-99*y)]);
      near(measured.state.base[6],y);
      near(measured.state.base[3],original);
      assert.equal(measured.met,t===10&&n===10);
    }
  }
  let passed=0;
  for(const t of [10,16,17,20,22,23,30])for(let r=0;r<=10;r+=.5){
    const i=1-Math.exp(-t/10),v=walk(challenge,["dt",258+5*t,149],["extra",66+34*r,211]);
    for(let n=0;n<=10;n++){
      const at=i*Math.exp(-n/10),remaining=at*Math.exp(-(10+r)*(.1-n/100));
      const q=walk(v,["delay",258+5*(t+n),Math.round(135-99*at)],["shunt"]);
      const peak=Math.max(10*i,(10+r)*at);
      near(q.state.base[6],remaining);
      near(-q.state.base[5],n?i*10:i*(10+r));
      const expected=i>=.8&&i<=.9&&peak<=10.5&&remaining<=.27;
      verdict(q,expected);
      if(n&&expected)passed++;
      if(n)near(+q.reading.match(/\|U\|max = ([\d.]+)/)[1],peak,.00051);
    }
  }
  assert(passed>10,"delay should support multiple safe designs");
}

{
  const {start,challenge:sealed,resume}=bench("diode-rectifier");
  const challenge=resume(intermediate["diode-rectifier"].slice(0,4));
  const old=[["phase",432,213],["testA"],["testB"]];
  for(const v of [start,sealed])for(const key of old)assert.equal(S.act(v,key),null);
  const A=["peakA"],B=["peakB"];
  for(let m=0;m<16;m++){
    const keys=Array.from({length:4},(_,i)=>i).filter(i=>(m^5)&(1<<i)).map(i=>["d"+i]);
    const ac=walk(start,...keys,A,B),dc=resume([...keys,["testA"],["testB"]]);
    assert.equal(ac.reading,dc.reading);assert.equal(ac.met,m===3);
  }
  for(let d=0;d<4;d++){
    const build=d<2?[["d1"],["d2"]]:[["d2"],["d1"]];
    const v=walk(start,...build,...(d%2?[A,B]:[B,A]),next);
    assert.equal(v.state.base[0],3^(1<<d));
    assert.equal(S.act(walk(v,A),["d"+d]),null);
    for(let i=0;i<4;i++){
      const q=walk(v,A,B,["d"+i],B,A);
      verdict(q,false);
      assert.equal(q.controls.has("bank"),d===i);
      if(d!==i)verdict(walk(q,["d"+d],A,B,["bank",202,214]),true);
    }
  }
  const ready=walk(sealed,["scan",432,213],["d1"],["scan",432,213]);
  // Independently charge the parallel capacitor with a sampled 50 Hz
  // waveform, then discharge it through 1 kΩ between conduction intervals.
  // The starting peak uses the capacitor current plus the load current.
  const dt=.00025,steps=Math.round(10/dt); // ms
  let accepted=0;
  for(let c=0;c<=100;c+=5){
    let load=0,valley=10,peak=0;
    const fade=c?Math.exp(-dt/c):0;
    for(let j=1;j<=2*steps;j++){
      const source=10*Math.abs(Math.sin(Math.PI*j/steps));
      const next=Math.max(load*fade,source);
      if(j<=steps/2)peak=Math.max(peak,c*(next-load)/dt+(next+load)/2);
      if(j>steps)valley=Math.min(valley,next);
      load=next;
    }
    const v=walk(ready,["bank",50+3.8*c,214]);
    verdict(v,valley>=8&&peak<=150);
    if(v.won)accepted++;
    near(+v.reading.match(/Vₘᵢₙ ([\d.]+)/)[1],valley,.001);
    near(+v.reading.match(/Iₚ ([\d.]+)/)[1],peak,.006);
    const m=hardware(v),wave=m.forms.find(f=>f.kind==="path"&&f.mat==="glow"&&f.points.length===145);
    assert(wave);
    near((127-Math.max(...wave.points.map(p=>p[1])))/7.5,valley,.06);
  }
  assert.equal(accepted,3);
  const bridge=walk(start,["d1"],["d2"]);
  assert(!walk(bridge,["scan",240,213]).met);assert(walk(bridge,["scan",432,213]).met);
  assert(!resume([["d1"],["d2"],["phase",240,213]]).met,"one polarity");
  assert(resume([["d1"],["d2"],["phase",432,213]]).met);
  const returnSweep=resume([["d1"],["d2"],["phase",432,213,48,213]]);
  assert.equal(returnSweep.state.base[2],0);
  assert.equal(S.act(walk(challenge,["phase",190,213]),["d1"]),null);
  const tested=walk(challenge,["phase",432,213]);
  for(let d=0;d<4;d++){
    const repaired=walk(tested,["d"+d]);
    assert.equal(repaired.state.base[1],0);
    verdict(walk(repaired,["phase",144,213]),false);
    verdict(walk(repaired,["phase",432,213]),d===1);
  }
}

{
  const {challenge}=bench("electric-heating");
  const on=(volts,j)=>["scan"+volts,110+130*j,151];
  const pass=walk(challenge,["scan3",110,151,370,151]);
  assert.deepEqual(pass.state.base.slice(0,4),[3,1.5,1.5,1.5]);
  const stationary=walk(challenge,["scan6",240,151,241,151,240,151]);
  assert.deepEqual(stationary.state.base.slice(0,4),[1,0,6,0]);
  const skirt=walk(challenge,["scan3",110,151,110,80,370,80,370,151]);
  assert.deepEqual(skirt.state.base.slice(0,4),[2,1.5,0,1.5]);
  const alt=walk(skirt,on(3,0),on(3,2),on(6,1),on(6,1));
  verdict(alt,true);assert.deepEqual(alt.state.base.slice(1,4),[3,12,3]);
  verdict(walk(skirt,on(3,0),on(3,2),on(6,0),on(6,2)),false);
  verdict(walk(skirt,on(3,1),on(3,1),on(3,1),on(3,1)),false);
}

{
  const {challenge}=bench("electrolysis");
  const pair=["pair",52,103],park=["pair",337,217],pulse=["step"],flip=["pol"];
  const coupled=walk(challenge,pair,pulse);
  assert.deepEqual(coupled.state.base.slice(2),[-300,300,300,300,1,300]);
  assert.match(coupled.reading,/ΣQ = 0 C.*Σ\|Q\| = 600 C.*電源 300 C/);
  const done=walk(coupled,pulse);
  verdict(done,true);assert.match(done.reading,/電源 600 C/);
  const mixed=walk(coupled,park,pulse,["plate"],flip,pulse);
  verdict(mixed,true);assert.match(mixed.reading,/電源 900 C/);
  const empty=walk(done,pulse);
  verdict(empty,false);assert.equal(S.act(empty,pulse),null);
  verdict(walk(empty,flip,pulse),true);
  verdict(walk(coupled,flip,pulse),false);
}

{
  const {start,challenge}=bench("bode-low-pass");
  const raw=walk(start,["insert1"]);
  assert.equal(S.act(raw,["head",209,203]),null);
  assert(!walk(raw,["wind",245,60],["head",209,203]).met,"missing 1 kHz");
  const spooled=walk(raw,["wind",280,60],["wind",140,60],["head",209,203]);
  assert(spooled.met);assert.match(spooled.reading,/86.2%.*20%/);
  const stacked=walk(challenge,["insert2"]);
  verdict(walk(stacked,["wind",370,60],["head",194,203]),false);
  for(let bits=0;bits<8;bits++){
    let v=challenge;
    for(let i=0;i<3;i++)if((bits^2)&1<<i)v=walk(v,["insert"+i]);
    const gain=h=>10*Math.log10([100,500,1000].reduce((p,c,j)=>bits&1<<j?p/(1+(h/c)**2):p,1));
    const sweep=walk(v,["wind",413,60]);
    for(let x=139;x<=238;x++){
      const q=walk(sweep,["head",x,203]),hz=q.state.base[1];
      verdict(q,gain(100)>=-1&&gain(5000)<=-32&&Math.abs(gain(hz)+3)<=.4);
    }
  }
}

{
  const {challenge}=bench("equipotential-mapping");
  const local=walk(challenge,["angle",324,173]);
  const guides=v=>hardware(v).forms.filter(f=>f.kind==="rod"&&f.mat==="glow"&&f.a[1]===178&&f.b[1]===178);
  assert.equal(guides(challenge).length,0);
  assert.equal(guides(local).length,6);
  assert(!local.reading.includes("Vₘ"),"No data on the transverse rail");
  verdict(local,false);
  // Even sparse crossings register at the true intersection. A return
  // stroke first meeting the rail from below also counts.
  for(const [action,x]of [
    [["sweep",212,180],212],
    [["sweep",250,180],231],
    [["sweep",80,150,300,100],212],
    [["sweep",140,120,295,120],176]
  ]){
    const v=walk(local,action);
    const m=hardware(v).parts.find(p=>p.key==="bow");
    near((m.at[0]-44)/.8,x);
    assert(v.reading.includes("Vₘ = "+Number((600/(x-132)).toFixed(2))+" V"));
    verdict(v,false);
  }
  for(let x=176;x<=256;x++){
    const trial=walk(challenge,["bow",x,120]);
    const [lo,hi]=trial.state.base;
    // On these circles the radius from the source is monotone between
    // each endpoint and the midpoint. Allow only polygon chord error.
    near(lo,Math.min(x-132,100),.05);near(hi,Math.max(x-132,100),.05);
    verdict(trial,false);
    for(const [a,b]of [[324,173],[406,75]]){
      verdict(walk(trial,["angle",a,b]),600/(x-132)>=5.4&&600/(x-132)<=6.6);
    }
  }
}

{
  const {challenge}=bench("electric-potential");
  const over=["move",142,103,240,51,328,129,408,177],low=["move",142,103,328,129,408,177];
  const h=t=>[0,3,5,2,0][t]||0;
  for(let n=0;n<=10;n++)for(let lag=0;lag<=4;lag++){
    const split=["divide",126+23*n,213],release=["release",158+41*lag,152];
    const trial=walk(challenge,over,split,release);
    const e=Math.max(...Array.from({length:9},(_,t)=>n*h(t)/5+(2-n/5)*h(t-lag)));
    verdict(trial,e<=6&&n>0&&n<10);
    near(Number(trial.reading.match(/Wₘₐₓ\(\d+\) = ([\d.]+)/)[1]),e);
    verdict(walk(challenge,split,release,over),trial.won);
    verdict(walk(challenge,split,release,low),false);
  }
}

{
  const {challenge:bridge,resume,prove}=bench("current-field");
  const old=[["probe",215,120],["@next"],["plug",445,154],["@next"]];
  prove([...old,["wire",314,170],["wire",346,170],["wire",330,170]]);
  assert.equal(S.act(bridge,["wire",282,170]),null);
  // An earlier transcript stopped on the 12 cm graduation. This is
  // the original carriage, with the same positive and negative stops.
  const challenge=resume([...old,["wire",282,170]]);
  assert(challenge.archive?.recent);
  const probe=d=>["probe",90+16*d,120],wire=r=>["wire",90+16*r,170];
  for(let d=3;d<=6;d++){
    const set=walk(challenge,probe(d));
    verdict(walk(set,wire(3*d)),false);
    const pair=walk(set,wire(3*d+1),wire(3*d-1));
    for(let r=8;r<=19;r++){
      const v=walk(pair,wire(r));
      const b=20*(3/d-6/(r-d));
      near(+v.reading.match(/^B = ([\d.\-]+)/)[1],b,.0051);
      verdict(v,r===3*d);
    }
    assert.deepEqual(walk(pair,probe(d===3?4:3)).state.base.slice(2,4),[0,0]);
    assert.deepEqual(walk(pair,["plug",445,212]).state.base.slice(2,4),[0,0]);
  }
}

{
  const {challenge}=bench("induction");
  const turn=q=>["rotate",Math.round(228+78*q/4),Math.round(150-78*Math.sqrt(1-q*q/16))];
  for(const [y,n]of [[34,50],[82,100],[130,-100],[178,-50]]){
    const set=walk(challenge,["terminal",48,y]);
    for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
      const q=walk(set,turn(a),turn(b),turn(0));
      assert.deepEqual(q.state.base.slice(2).map(x=>x||0),[a,b,0]);
      verdict(q,n*a===200&&n*b===100);
    }
    const over=walk(challenge,turn(200/n),turn(100/n),turn(0));
    verdict(over,false);
    verdict(walk(over,["terminal",48,y]),true);
    verdict(walk(over,turn(200/n),["terminal",48,y]),false);
  }
}

{
  const {start,resume}=bench("mass-spec");
  const cup=start.controls.get("cup");
  for(let mm=180;mm<=280;mm++){
    const p=S.pointer(cup,[Math.round(50+3.8*(mm-180)),215]);
    assert.equal(walk(start,["cup",...p]).state.base[0],mm);
  }
  for(const v of [20,24])for(let offset=-5;offset<=5;offset++){
    const center=10*v+offset;
    const route=[["cup",Math.round(50+3.8*(center-180)),215],["field",40+(v-16)*19,149],next];
    const pair=walk(start,...route);
    const c=resume([...route,["magnet",44,168]]);
    assert(!pair.controls.has("magnet")&&!c.controls.has("monitor"));
    // The aperture is fixed relative to the recorded cup. Both retained
    // fiducials represent the original ²⁰Ne impact, not the cup centre.
    for(const t of [1000,1080]){
      const m=hardware(walk(c,["magnet",44+4.2*(t-1000),168]));
      const violet=m.forms.filter(f=>f.kind==="box"&&f.mat==="violet");
      near(violet.find(f=>f.at[1]===180).at[0],47+1.22*10*v);
      near(violet.find(f=>f.at[1]===-6).at[0],38+6*26);
    }
    let useful=0,wide=0;
    for(let t=1000;t<=1080;t+=2)for(const w of [0,3,4,6]){
      const q=walk(c,["magnet",Math.round(44+4.2*(t-1000)),168],["slit",438,112-10*w]);
      const count=[0,0,0];
      for(let i=0;i<3;i++)for(let j=-6;j<=6;j+=2)if(w>0&&Math.abs(j)<=w){
        const impact=(20+i)*v*500+j*t;
        if(Math.abs(impact-center*t)<=5*t)count[i]++;
      }
      assert(q.reading.endsWith(count.join(" / ")));
      verdict(q,count[1]>=5&&!count[0]&&!count[2]);
      if(q.won)useful++;
      if(q.won&&w===6)wide++;
    }
    assert(useful>0,"insufficient resolution for cup at "+center+" mm");
    // The higher-speed spectrum may already resolve ²¹Ne at the initial
    // slit width. A correct field is sufficient in that case.
    assert.equal(wide>0,v===24);
    // The independent reference cup must actually collect ²²Ne. A pure
    // ²¹Ne sample by itself says nothing about the second aperture.
    let samples=0,broad=0;
    for(let t=1000;t<=1080;t+=2)for(const w of [4,6]){
      // The analyser shunt replaces the calibrated field slider. Each
      // former setting must still pick the very same beams at both cups.
      const old=resume([...route,["sector",Math.round(44+4.2*(t-1000)),168],["slit",438,112-10*w]]);
      const field=walk(pair,["shunt",Math.round(384-2100*(1080/t-1)),166],["slit",438,112-10*w]);
      assert(S.same(field.state,old.state));
      assert.equal(field.state.base[4],t);
      verdict(field,false);
      const sample=[0,0,0];
      for(let i=0;i<3;i++)for(let j=-w;j<=w;j+=2)
        if(Math.abs((20+i)*v*500+(j-center)*t)<=5*t)sample[i]++;
      if(sample[0]||sample[1]<5||sample[2])continue;
      for(let spacing=10;spacing<=21;spacing++){
        const q=walk(field,["monitor",38+6*(offset+spacing+26),42]),ref=[0,0,0];
        for(let i=0;i<3;i++)for(let j=-w;j<=w;j+=2)
          if(Math.abs((20+i)*v*500+(j-center-spacing)*t)<=4*t)ref[i]++;
        assert(q.reading.endsWith(ref.join(" / ")));
        verdict(q,!ref[0]&&!ref[1]&&ref[2]>=4);
        if(q.won){samples++;if(w===6)broad++;}
      }
    }
    assert(samples>=2);assert.equal(broad>0,v===24);
  }
}

{
  const {challenge}=bench("rail-rods");
  const geared=n=>walk(challenge,["gear",60+72*n,195]);
  for(let i=0;i<6;i++)for(let bits=0;bits<64;bits++){
    const path=["haul"];let error=0,peak=0;
    for(let t=0;t<6;t++){
      const direct=bits&1<<t,y=direct?97:145;
      path.push(114+26*t,y,140+26*t,y);
      error+=2*(direct?1:[.5,2/3,.75,1,1.25,4/3][i])-(t<4?1:2);
      peak=Math.max(peak,Math.abs(error));
    }
    const q=walk(geared(i),path);
    assert.equal(q.state.base[3],bits);
    verdict(q,peak<1e-10);
  }
  const left=walk(geared(0),["haul",218,145]);
  verdict(left,false);verdict(walk(left,["haul",218,97,244,97]),true);
  verdict(walk(geared(1),["haul",270,145]),false);
  assert.equal(walk(left,["haul",114,145]).state.base[0],0);
}

{
  const {challenge}=bench("hall-effect");
  let solutions=0;
  for(let t=-6;t<=6;t++)for(let b=-6;b<=6;b++){
    const v=walk(challenge,["upper",152+15*t,62],["lower",152+15*b,166]);
    near(v.state.base[3],(b-t)*.5);
    const q=walk(v,["drift",208,110]);
    assert(q.reading.includes("Δx "+(b-t)+" mm · ΔU "+((t-b)/2)+" mV"));
    assert(q.reading.includes("v 2 m/s"));
    // The displayed force-per-charge terms have opposite signs.
    if(b-t===6){
      assert(q.reading.includes("E = -0.4   −vB = 0.4 V/m"));
      assert(walk(q,["field"]).reading.includes("E = 0.4   −vB = -0.4 V/m"));
    }
    verdict(q,b-t===6);
    verdict(walk(q,["field"]),b-t===6);
    verdict(walk(q,["drift",96,110]),false);
    solutions+=Number(q.won);
  }
  assert.equal(solutions,7);
}

{
  const {challenge:pair,resume}=bench("dc-motor");
  const challenge=resume(intermediate["dc-motor"].slice(0,6));
  // Compare the currents after contact closure at each indicated EMF.
  // Even a fully in-range single bypass can cause a large positive step.
  let smooth=0,surges=0;
  for(let r=0;r<=5;r++)for(let a=0;a<=30;a++)for(let b=0;b<=30;b++){
    const preset=walk(pair,["rheostat",106+39*r,215],["tripA",144+6*a,149],["tripB",144+6*b,181]);
    const trial=walk(preset,["run"]);
    let firstTrip=-1,lastTrip=-1;
    const amps=[0,2,4,6,8].map(e=>{
      // Compare without dividing through by the resistance. The second
      // relay sees the post-closure current, even at the same sample.
      if(firstTrip<0&&(12-e)*10<=a*(2+r))firstTrip=e;
      if(firstTrip>=0&&lastTrip<0&&(12-e)*10<=b*(2+r/2))lastTrip=e;
      return (12-e)/(2+(firstTrip<0?r/2:0)+(lastTrip<0?r/2:0));
    });
    const first=amps.findIndex((x,j)=>x<2||x>3||j>0&&x-amps[j-1]>.5);
    verdict(trial,first===-1);
    if(trial.won)smooth++;
    else if(amps.every(x=>x>=2&&x<=3))surges++;
    assert.deepEqual(trial.state.base.slice(8),amps.slice(0,first<0?5:first+1));
    assert.deepEqual(walk(trial,["stop"]).state.base,preset.state.base);
    const actual=[firstTrip,lastTrip].map(t=>t>trial.state.base[0]?-1:t);
    assert.deepEqual(trial.state.base.slice(6,8),actual);
    if(!trial.won&&a%5)continue;
    const m=hardware(trial);
    const joint=m.forms.find(f=>f.kind==="rod"&&f.a[1]===172&&f.a[2]===76&&f.b[1]===199);
    assert.equal(joint.mat,"ceramic");
    for(const [j,t] of actual.entries()){
      const leads=m.forms.filter(f=>f.kind==="path"&&f.points[0][1]===26+25*j&&f.points[0][2]===56&&f.points[1][2]===28-8*j);
      assert.equal(leads.length,2);
      assert(leads.every(p=>p.mat===(t>=0?"mint":"rubber")));
      const rod=m.forms.find(f=>f.kind==="rod"&&f.a[0]===248&&f.a[1]===26+25*j&&f.a[2]===60);
      assert.equal(rod.mat,t>=0?"glow":"steel");
    }
  }
  assert.equal(smooth,95);assert(surges>=3);
  let count=0;
  for(let r=0;r<=5;r++)for(const trip of [2,4,6,8]){
    const preset=walk(challenge,["relay",148+21*trip,149],["rheostat",106+39*r,215]);
    const trial=walk(preset,["run"]);
    const amps=[0,2,4,6,8].map(v=>(12-v)/(2+(v<trip?r:0)));
    const first=amps.findIndex(i=>i<2||i>3);
    verdict(trial,first===-1);
    if(trial.won)count++;
    assert.deepEqual(trial.state.base.slice(5),amps.slice(0,first<0?5:first+1));
    assert.deepEqual(walk(trial,["stop"]).state.base,preset.state.base);
  }
  assert.equal(count,1);
}

{
  const {start,challenge:shifted,resume}=bench("solenoid-field");
  const challenge=resume(intermediate["solenoid-field"].slice(0,4));
  const field=(x,h,r)=>40*(Math.sin(Math.atan((x+h)/r))-Math.sin(Math.atan((x-h)/r)));
  const at=z=>["traverse",240+10*z,174],power=["power"];
  assert(!walk(start,at(-5),power,at(5),power,at(20)).met,"unmeasured gap");
  assert(!walk(start,at(20),power).met,"one dark reading");
  assert(walk(start,at(20),power,at(19)).met);
  for(let x=-20;x<=20;x++)near(+walk(start,at(x)).reading.match(/B = ([\d.]+)/)[1],16+.6*x+field(x-3,10,2),.051);
  let fits=0;
  for(let a=-18;a<=-3;a++)for(let b=3;b<=18;b++)for(let r=.5;r<=3;r+=.5){
    const v=walk(shifted,["east",240+10*b,80],["west",240+10*a,80],["caliper",462,219-28*r]);
    const e=Math.hypot(...Array.from({length:41},(_,i)=>field(i-20-(a+b)/2,(b-a)/2,r)-field(i-23,10,2)))/Math.sqrt(41);
    verdict(v,e<1);near(+v.reading.match(/RMS = ([\d.]+)/)[1],e,.0051);
    if(v.won)fits++;
    if(b+r<=20){
      const sample=x=>(field(Math.floor(x)-3,10,2)+field(Math.ceil(x)-3,10,2))/2;
      near(+v.reading.match(/ΔB ≈ (-?[\d.]+)/)[1],sample(b-r)-sample(b+r),.051);
    }else assert(v.reading.includes("ΔB ≈ —"));
  }
  assert.equal(fits,1);
  for(let h=3;h<=18;h++)for(let r=.5;r<=3;r+=.5){
    const v=walk(challenge,["caliper",462,219-28*r],["ends",240+10*h,80]);
    const e=Math.hypot(...Array.from({length:41},(_,i)=>field(i-20,h,r)-field(i-20,10,2)))/Math.sqrt(41);
    verdict(v,e<1);near(+v.reading.match(/RMS = ([\d.]+)/)[1],e,.0051);
    if(h+r<=20){
      const sample=x=>(field(Math.floor(x),10,2)+field(Math.ceil(x),10,2))/2;
      near(+v.reading.match(/ΔB ≈ ([\d.]+)/)[1],sample(h-r)-sample(h+r),.051);
    }else assert(v.reading.includes("ΔB ≈ —"),"extrapolated outside the tube");
  }
}

{
  const {start}=bench("millikan");
  for(let lost=128;lost<=138;lost+=2){
    const c=walk(start,["gap",188,148],next,["restore",320,237-lost],["count",194,185],next);
    assert.equal(S.act(c,["expose"]),null);
    for(const [frame,v]of [200,160,lost,800/7].entries()){
      const t=walk(c,["film",65+115*frame,203]);
      let pass=0;
      for(let d=40;d<=80;d++){
        const q=walk(t,["spacing",256,Math.round(30+3.5*(d-40))]);
        near(q.state.base[2],v);
        assert(q.reading.endsWith("—"));
        assert(!hardware(q).forms.some(f=>f.kind==="ball"&&f.at[0]===117));
        const exposed=walk(q,["expose"]);
        verdict(exposed,Math.abs((8*v/(d/10))/(4*200/4)-1)<=.0200001);
        pass+=Number(exposed.won);
      }
      assert(pass>0,"each saved voltage supports suspension");
    }
  }
}

{
  const {start,challenge:seasonal,resume}=bench("blackbody");
  assert.equal(S.act(start,["distance",269,187]),null);
  const challenge=resume(intermediate.blackbody.slice(0,4));
  const prep=walk(start,["baseline",269,187],next);
  assert.equal(prep.state.base[0],4);
  assert.equal(challenge.state.base[0],2);
  // A small nearby star and a larger, more distant star can have both
  // identical colour and apparent flux. Resolve that degeneracy only with
  // the angular separation from opposite sides of the orbit.
  for(let q=4;q<=24;q++)for(let T=2500;T<=7500;T+=500)for(let r=1;r<=10;r++){
    const d=q/4;
    const m=walk(seasonal,["parallax",27+8*(q-4),215],["heater",239+21*(T-2500)/500,194],["iris",107+6*r,85]);
    verdict(m,false);
    assert.equal(m.state.base[0],d);
    const v=walk(m,["expose"]),F=(T/3000)**4*(r/(8*d))**2;
    verdict(v,T===4000&&Math.abs(2/d-1)<=.06&&Math.abs(F-4/9)<=.02);
    if(T===4000&&r===3*d){
      assert.match(v.reading,/0\.444/);
      assert.equal(v.won,d===2);
    }
  }
  const at=nm=>48+.4*(nm-360);
  const intensity=nm=>1/(nm**5*Math.expm1(4.965114*724.5/nm));
  for(let nm=390;nm<=1290;nm+=10){
    const v=walk(prep,["bands",at(nm),184]);
    const bracket=intensity(nm+30)<intensity(nm-30);
    assert.equal(v.met,bracket&&Math.abs(724.5-nm)<=25);
    const both=walk(prep,["bands",at(1190),184,at(nm),184]);
    assert.equal(both.met,Math.abs(724.5-nm)<=25);
  }
  for(let T=2500;T<=7500;T+=500)for(let r=1;r<=10;r++){
    const v=walk(challenge,["heater",239+21*(T-2500)/500,194],["iris",107+8*r,109],["expose"]);
    verdict(v,T===4000&&r===6);
  }
}

{
  const {start,challenge:smart,resume}=bench("solar-cell");
  const challenge=resume(intermediate["solar-cell"].slice(0,2));
  const dawn=r=>["dawn",40+r*7,157],noon=r=>["noon",280+r*7,157];
  const clips=[["bridge0",140,24],["bridge2",272,118]];
  const airtime=q=>["airtime",Math.round(54.4+23.2*q),223];
  const testbed=walk(smart,...clips);
  let accepted=0,schedules=0;
  for(let s=1;s<=24;s++)for(let d=1;d<=24;d++){
    const survey=walk(start,dawn(s),noon(d));
    const total=2*Math.min(s,400/s)+3*Math.min(9*d,400/d);
    assert.equal(survey.met,total>200);
    if(survey.met){
      accepted++;
      // The retained shade calibration is no longer suitable after
      // bypassing. Adjusting the shade preset alone can recover it.
      const oldSetting=walk(survey,next,...clips,airtime(8));
      verdict(oldSetting,false);verdict(walk(oldSetting,dawn(5)),true);
    }
    const v=walk(testbed,dawn(s),noon(d));
    for(let q=0;q<=16;q++){
      let stock=10,served=true;
      for(let t=0;t<20;t++){
        const p=t<4||t>=16?Math.min(9*s,225/s):Math.min(9*d,400/d);
        stock=Math.min(15,stock+(p-(t>=q&&t<q+4?60:40))/4);
        if(stock<0)served=false;
      }
      const output=walk(v,airtime(q));
      verdict(output,served&&stock>=5);
      if(output.won)schedules++;
    }
  }
  assert.equal(accepted,12);assert.equal(schedules,110);
  const example=walk(testbed,dawn(6),airtime(8));
  verdict(example,true);verdict(walk(example,airtime(0)),false);
  // Two presets share the same three array wattmeters.
  const glows=hardware(example).forms.filter(f=>f.kind==="box"&&f.mat==="glow"&&f.at[0]===316);
  [225/6,400/7,225/6].forEach((p,j)=>near(glows[j].h*60/42,p));
  const set=walk(challenge,["bridge0",140,24],["bridge2",272,118]);
  let spill=0,split=0;
  for(let r=1;r<=12;r++)for(let start=0;start<=16;start++){
    const q=walk(set,["load",49+28*r,157],["airtime",Math.round(54.4+23.2*start),223]);
    let stock=10,short=0,extra=0;
    for(let t=0;t<20;t++){
      const p=Math.min(9*r,(t<4||t>=16?225:400)/r),demand=t>=start&&t<start+4?60:40;
      stock+=(p-demand)*.25;
      if(stock<0){short-=stock;stock=0;}
      if(stock>15){extra+=stock-15;stock=15;}
    }
    near(q.state.base[4],start/4);
    verdict(q,short===0&&stock>=5);
    if(q.won&&extra>0)spill++;
    if(q.won&&start%4)split++;
  }
  assert(split>2&&spill>0);
}

{
  const {start,challenge}=bench("geiger-statistics");
  assert.equal(S.act(start,["sample"]),null);
  // Even a complete sweep ending at the minimum is evidence, not a forecast.
  verdict(walk(challenge,["scan",348,158,330,158]),false);
  const scan=walk(challenge,["scan",348,158,330,158,348,158]);
  const counts=scan.state.base.slice(2,21);
  assert.deepEqual(counts,Array.from({length:19},(_,n)=>+(n>=9&&n<=15)));
  verdict(scan,false);
  const select=walk(scan,["bracket",330,196]);
  verdict(select,true);
  assert.deepEqual(select.state.base.slice(2,21),counts);
  const repeated=walk(select,["scan",348,158,330,158]);
  assert.equal(repeated.state.base[17],2);
  assert.equal(repeated.state.base[16],1);
  verdict(repeated,false);
  const sweep=walk(challenge,["scan",78,158,402,158]);
  for(let j=1;j<=19;j++)for(let b=0;b<=8;b++){
    const v=walk(sweep,["bracket",60+18*j,226-6*b]);
    const expected=Math.sqrt(36/(j/2)+4/(10-j/2));
    near(v.spec.profile(v.state.base).values[1],expected);
    verdict(v,j===15&&b===Math.round(expected*2));
    // The very same rate window should be visible on the physical display.
    const m=hardware(v),g=m.parts.find(p=>p.key==="bracket");
    assert.deepEqual(g.at,[233+7*j,204-5*b,55]);
  }
  let v=select;
  const samples=[];
  for(let i=0;i<64;i++){
    const p=v.spec.profile(v.state.base);
    samples.push(p.last.net);
    for(let b=0;b<=8;b++){
      const r=walk(v,["bracket",330,226-6*b]);
      assert.equal(r.spec.profile(r.state.base).inside,samples.filter(q=>Math.abs(q-32)<=b/2+1e-9).length);
      verdict(r,b===5);
    }
    v=walk(v,["sample"]);
  }
}

{
  const {start,challenge,done}=bench("bohr-hydrogen");
  const total=13.6*(1-1/16),E=[3,2,1].map(j=>13.6*(1/j**2-1/(j+1)**2));
  const [one,two]=challenge.state.prior;
  near(one[2],total);near(two[2],E[0]+E[1]);near(two[3],E[2]);
  assert.deepEqual(done.state.base.slice(2).map(e=>Math.round(1240/e)),[1876,656,122]);
  assert.match(walk(challenge,["burst"]).reading,/↓.*↑/);
  let pass=0,wrongUV=0;
  for(let p=2;p<=56;p++)for(let q=2;q<=56;q++){
    const gate=[p/20,q/20,total-(p+q)/20],tuned=walk(challenge,["sync",36+5*p,201-3*q]);
    verdict(tuned,false);
    const sample=walk(tuned,["burst"]);
    const ok=gate.map((e,i)=>Math.abs(e-E[i])<=.1500000001);
    verdict(sample,ok.every(Boolean));
    if(sample.won){
      sample.state.base.slice(2).forEach((e,i)=>near(e,E[i]));
      pass++;
    }else if(ok[0]&&ok[1]){
      wrongUV++;
      assert.match(sample.reading,/✓.*✓.*[↑↓]/);
    }
  }
  assert(pass>20&&wrongUV>0);
  // A reversed pair conserves energy but would swap the detectors.
  verdict(walk(challenge,["sync",226,162],["burst"]),false);
  const initial=walk(start,["gap",123,206]);
  verdict(initial,false);assert.equal(initial.state.base[0],4);
}

console.log("EM exchanges:", Object.keys(previous).length, "old and new proofs,", cases, "physical cases,", grips, "active spatial controls");
