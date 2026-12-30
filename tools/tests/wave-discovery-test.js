// Physical counterexamples and alternate student routes. No UI or storage.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
for(const name of ["engine","scene","studio","wave-studio","spatial","wave-solids","focus-solids"])
  vm.runInContext(fs.readFileSync("js/missions/"+name+".js","utf8"),ctx,{filename:name});
const {studio:S,spatial:B}=ctx.window.ProbeLab;
let checked=0;
function lab(id,probe){
  const spec=S.labs.get(id),path=S.history(spec,spec.example);
  const start=spec.initial,final=path.find(s=>s.state.prior.length===spec.stages.length-1).state;
  const view=s=>S.frame(spec,s),won=s=>view(s).won;
  const go=(s,...actions)=>actions.reduce((state,action)=>{
    const live=view(state);
    let next=S.act(live,action);
    if(live.legacyControls.has(action[0])){
      const archive={"pendulum":["wind","stamp"],"fresnel-diffraction":["plate","zone"],"prism-spectrometer":["incidence"],"lens-combination":["front","rear"],"camera-exposure":["iris"],"human-eye":["plus-2"],"pendulum-measure-g":["clock"],"thin-film":["blade","turn"],"fiber-optics":["coat","loss"],"thermal-expansion":["warm"],"heat":["deliver0","deliver1"],"four-stroke-engine":["in","out","spark"],"brownian-diffusion":["radius"],"string-wave-speed":["split","gate"],"ripple-tank":["radius"]};
      assert(archive[id]?.includes(action[0]),id+" unexpected legacy control");
      assert.equal(next,null,id+" replay command leaked");
      next=S.history({...spec,initial:state},[action])[1]?.state;
    }
    assert(next,id+" unavailable "+JSON.stringify(action));
    return next;
  },s);
  assert.equal(path.length,spec.example.length+1,id);
  assert(won(path.at(-1).state),id+" demo");
  for(const {state} of path){
    const v=view(state),parts=B.build(id,v).parts;
    for(const c of v.controls.values())if(c.apply&&c.key!=="@next")
      assert(parts.some(p=>p.key===c.key&&(c.kind!=="drag"||p.kind)),id+" missing "+c.key);
  }
  probe({spec,start,final,view,go,won});
  checked++;
}

lab("fresnel-diffraction",({start,go,view,won})=>{
  // Swapping the order of the two detector readings must not change focus.
  const one=go(start,["sensor",178,51],["log"],["log"]);
  assert(!view(one).met);
  const aligned=go(one,["sensor",343,51],["log"],["@next"]);
  assert.equal(aligned.base[0]/5,2);
  const turn=(j,s=1)=>["plate",329,38+40*j,329+s*46,38+40*j];
  const quarter=[turn(0),turn(1),turn(1),turn(2,-1),turn(3)];
  assert(!won(go(aligned,...quarter)),"wrong zone width");
  const bright=go(aligned,["zone",110,203],...quarter);
  assert(won(bright),"common phase of pi/2");
  assert(!won(go(bright,turn(3))),"one phase error");
});

lab("human-eye",({final,go,won})=>{
  const far=go(final,["plus-2",145,56],["plus1.5",145,134],["muscle",427,62]);
  assert(!won(far),"the near segment has not been observed");
  const pair=go(far,["read"]);
  assert(won(pair),"alternate pair at 52.5 D");
  assert(!won(go(pair,["plus-2",38,212])),"detaching a lens invalidates its observation");
  assert(!won(go(pair,["muscle",427,94])),"accommodation changed");
});

lab("fiber-optics",({final,go,won})=>{
  const beam=go(final,["beam",180,209],["loss",183,48]);
  assert(!won(beam),"26 degrees leaks through the original cladding");
  assert(won(go(beam,["coat",390,209])),"guide 26 degrees, reject 38 degrees");
  assert(!won(go(beam,["coat",450,209])),"both rays guided");
});

lab("prism-spectrometer",({start,final,go,view,won})=>{
  const pair=go(start,["incidence",270,208],["incidence",60,208]);
  assert(view(pair).met,"the two reciprocal settings are unordered");
  const yellow=go(final,["incidence",150,208],["scale",391,208]);
  assert.equal(yellow.base[8],1);
  const violet=go(yellow,["color"],["scale",391,208]);
  assert(!won(violet),"the other colour has a different turning point");
  assert(won(go(violet,["incidence",165,208])));
});

lab("heat-engine-principle",({spec,final,go,won})=>{
  const warm=go(S.history(spec,[["stop",446,119],["run"],["@next"]]).at(-1).state,
    ["bath",77,211],["sink",285,211]);
  assert(!won(go(final,["give",188,64])),"one reservoir does not define a reversible pump");
  assert(won(go(final,["draw",204,111],["give",204,78])),"360 K / 270 K with ΔS = 1/3");
  assert(!won(go(final,["draw",188,100],["give",204,78])),"correct heat amounts but entropy is not balanced");
  assert.equal(S.act(S.frame(spec,final),["run"]),null,"no old cycle shortcut");
  assert(won(go(warm,["stop",446,173],["run"])),"400 K / 300 K is also 4/3");
  assert(!won(go(warm,["stop",446,65],["run"])),"equal height change in the wrong direction");
});

lab("heat-transfer",({start,final,go,view,won})=>{
  const single=go(start,["scan",308,127],["patch",308,127]);
  assert(!view(single).met,"one spot cannot identify a local anomaly");
  const equal=go(final,["room",350,207],["shade0",54,150],["shade1",360,150],["shade2",182,150]);
  assert(won(equal));
  assert(!won(go(equal,["shade2",182,125])),"one exposed band can still condense");
  assert(!won(go(equal,["room",325,207])),"less heat loss but too cold inside");
  assert(!won(go(equal,["shade0",296,150],["shade1",118,150])),"redistributing the insulation can exceed the power budget");
  const dry=go(final,["room",350,207],["shade2",182,150],["shade1",360,150]);
  assert(!won(dry),"36/5 + 18/4 < 12 W, but 20 - 0.5*36/5 < 17 C");
});

lab("camera-exposure",({final,go,won})=>{
  const stopped=go(final,["iris",158,98],["snap"]);
  assert(!won(stopped),"correct exposure is insufficient");
  assert(won(go(stopped,["pan",320,39],["snap"])),"2 ms, f/4, 6 px compensation");
});

lab("four-stroke-engine",({final,go,won})=>{
  const bad=go(final,["in",301,64],["spark",399,119],["out",301,174],["run"]);
  assert.equal(bad.base[5],0,"both valves open during intake");
  const set=go(bad,["out",448,174]);
  assert.equal(go(set,["inspect",370,220]).base[1],360);
  assert(won(go(set,["run"])));
});

lab("heat",({final,go,won})=>{
  let successes=0;
  const visit=(state,left)=>{
    assert.equal(state.base.slice(1,5).reduce((a,b)=>a+b),200,"heat conservation");
    if(!left.length){successes+=Number(won(state));return;}
    for(const i of left)visit(go(state,["deliver"+Math.floor(i/2),...(i%2?[90,195]:[390,45])]),left.filter(j=>i!==j));
  };
  visit(final,[0,1,2,3]);
  assert.equal(successes,2,"the middle two independent transfers commute");
});

lab("thermal-expansion",({final,go,won})=>{
  assert(!won(go(final,["joint",241,55],["warm"])),"right total expansion but wrong anchor");
  assert(won(go(final,["fix",293,148],["joint",241,55],["warm"])));
});

lab("brewster-angle",({final,go,won})=>{
  const mirror=go(final,["polar",362,114,348,79]);
  assert(!won(mirror),"glare eliminated but useful signal attenuated");
  assert(won(go(mirror,["plate",130,208])),"opposite analyser axis and equivalent retarder setting");
});

lab("string-wave-speed",({final,go,won})=>{
  const weights=go(final,["split",442,66]);
  assert(!won(go(weights,["pluck"])),"both pulses arrive after the gate");
  const clock=go(weights,["gate",205,217]);
  assert(!won(clock),"readings require a fresh pulse");
  assert(won(go(clock,["pluck"])));
});

lab("pendulum-measure-g",({spec,start,final,go,view,won})=>{
  const reel=(cm,short=false)=>["reel",216+(short?10*(cm-40):12*(cm-75)),213];
  const correction=cm=>["edge",187,46+11*cm];
  const mark=d=>{
    const angle=(150+24*d)*Math.PI/180;
    return ["span",Math.round(179+42*Math.cos(angle)),Math.round(80+42*Math.sin(angle))];
  };
  const optical=cm=>20*Math.PI*Math.sqrt((cm+5)/980);
  const one=go(start,["clock"]);
  assert(!view(one).controls.get("clock").apply,"same cord twice");
  assert(!view(one).controls.has("span"),"no interval from one measurement");
  assert(!view(one).met&&!view(one).controls.has("edge"));
  let pairs=0,passes=0;
  for(let a=75;a<=95;a+=5)for(let b=75;b<=95;b+=5){
    if(a===b)continue;
    const pair=go(start,reel(a),["clock"],reel(b),["clock"]);
    const [,x,t1,y,t2]=pair.base;
    assert(x===a&&y===b&&Math.abs(t1-optical(a))<1e-12&&Math.abs(t2-optical(b))<1e-12);
    const needed=Math.round(10*Math.abs((optical(a)/10)**2-(optical(b)/10)**2));
    assert(!view(go(pair,mark(Math.round(10*((t1-t2)/10)**2)))).met,"squared time difference");
    for(let d=0;d<=10;d++)assert.equal(view(go(pair,mark(d))).met,d===needed,"squared periods");
    const calibrated=go(pair,mark(needed),["@next"]);
    pairs++;
    assert.equal(calibrated.base[2],t1);
    assert.equal(calibrated.base[4],t2);
    assert(view(calibrated).reading.includes("9.8 m/s²"),"use the raw times for g");
    for(let c=0;c<=10;c++)for(let l=40;l<=64;l++){
      const chosen=go(calibrated,correction(c),reel(l,true));
      assert(!won(chosen),"an unmeasured setting cannot win");
      const measured=go(chosen,["clock"]);
      assert.equal(measured.base[7],Number(c===5),"shared correction");
      assert(Math.abs(measured.base[6]-optical(l))<1e-12);
      const beat=Math.PI*Math.sqrt((l+5)/980);
      assert.equal(won(measured),c===5&&Math.abs(beat-.75)<=.01,"length and beat");
      if(won(measured))passes++;
    }
  }
  assert.equal(pairs,20);
  assert.equal(passes,60,"each calibration permits three real short cords");
  for(const [delta,estimate] of [[4,"9.702"],[6,"9.898"]]){
    const wrong=go(final,correction(delta),reel(51,true),["clock"]);
    assert(!won(wrong)&&view(wrong).reading.includes(estimate),"symmetric error "+delta);
  }
  const win=go(final,reel(52,true),correction(5),["clock"]);
  assert(won(win));
  const reset=go(win,reel(57,true),reel(52,true));
  assert(!won(reset)&&reset.base[7]===1,"new beat required without losing calibration");
  assert(!won(go(win,correction(4),correction(5))),"new correction requires verification");
  assert.equal(S.load(spec,JSON.stringify({proof:[["zero"],["ten"],["stop"],["@next"],["edge",236,183]]})).proof,null);
});

lab("standing-wave",({spec,start,final,go,view,won})=>{
  const top=j=>["probeA",48+16*j,22],bottom=j=>["probeB",48+16*j,145];
  const drive=["tone"],take=["capture"];
  let first=0,pairs=0;
  for(let i=1;i<24;i++)for(let j=1;j<24;j++){
    const locate=go(start,top(i),bottom(j));
    assert(!view(locate).met,"three lobes");
    const four=go(locate,drive);
    const adjacent=i%6===3&&j%6===0&&Math.abs(i-j)===3;
    assert.equal(view(four).met,adjacent,"adjacent antinode and node");
    if(adjacent)first++;
    const site=go(final,top(i),bottom(j));
    const at200=go(site,take);
    assert(!won(at200)&&!view(at200).controls.get("capture").apply,"one frequency only");
    const both=go(at200,drive,take);
    const otherOrder=go(site,drive,take,drive,take);
    // Independent predictions from the half-wavelengths 30 cm and 40 cm.
    const selective=i%6===0&&j%8===0;
    assert.equal(won(both),selective);
    assert.equal(won(otherOrder),selective);
    if(selective)pairs++;
  }
  assert.equal(first,6);
  assert.equal(pairs,6,"the two rails can cross");
  const win=go(final,top(12),bottom(16),take,drive,take);
  assert(won(win),"a central node is a valid position");
  const move=go(win,top(6));
  assert(!won(move));
  assert.deepEqual(Array.from(move.base.slice(3,5)),[-1,-1]);
  assert.deepEqual(Array.from(move.base.slice(5)),Array.from(win.base.slice(5)));
  assert(!won(go(move,take)),"a stale reading on the moved probe");
  assert(won(go(move,take,drive,take)),"remeasure only the moved probe");
  const crossed=go(win,bottom(8),drive,take,drive,take);
  assert(won(crossed));
  assert(!won(go(crossed,bottom(16))));
  assert.equal(S.load(spec,JSON.stringify({proof:[["tone"],["tone"],["tone"],["fix0",142,174],["@next"],["tone"],["tone"],["fix0",175,174],["fix1",307,174]]})).proof,null);
});

lab("pendulum",({final,go,view,won})=>{
  const wheel=[[75,39],[123,87],[75,135],[27,87]];
  const ticks=(k,n)=>Array.from({length:n},(_,i)=>["wind",...wheel[(k+i+1)%4]]);
  const tickets=(advance,gap)=>go(final,...ticks(final.base[0],advance),["stamp"],...ticks(final.base[0]+advance,gap),["stamp"]);
  const wrong=view(tickets(0,4));
  assert(!wrong.won);
  assert.match(wrong.reading,/兩票向左，方向不符.*間隔 1 T ✓/);
  assert.match(wrong.hint,/向左/);
  const late=view(tickets(2,8));
  assert(!late.won);
  assert.match(late.reading,/兩票向右 ✓.*間隔 2 T，間隔不符/);
  assert(won(tickets(6,4)),"accept any consecutive rightward crossings");
});

lab("lens-combination",({start,final,go,view,won})=>{
  // Returning to where the screen started still records the full interval.
  const atFocus=go(start,["mount",230,190]);
  assert(!view(go(atFocus,["screen",410,190])).met,"7 cm is not an 8 cm scan");
  assert(view(go(atFocus,["screen",420,190,340,190])).met);
  const inverse=go(final,["rear"],["mount",280,190],["screen",340,190]);
  assert.match(view(inverse).reading,/●\/▲ 3× → ●\/▲ 3×/);
  assert(!won(inverse),"two positive lenses invert the beam");
  // A single screen 26 cm downstream sees exactly 3x with d=11 cm.
  const falseMatch=go(final,["front"],["rear"],["mount",190,190],["screen",340,190]);
  assert.match(view(falseMatch).reading,/▲\/● 3× →/);
  assert(!won(falseMatch),"the 3x beam is converging");
  const aligned=go(falseMatch,["mount",180,190]);
  assert(!won(aligned),"changed separation invalidates the scan");
  const done=go(aligned,["screen",430,190,360,190]);
  assert(won(done));
  assert(!won(go(done,["front"],["front"])),"swapping optics clears previous evidence");
});

lab("ripple-tank",({start,final,go,view,won})=>{
  assert(!view(go(start,["crest0",208,51])).met);
  const deep=go(start,["crest0",226,51]),shallow=go(start,["crest1",166,136]);
  assert(view(deep).met&&view(shallow).met,"drag either crest through an equal time interval");
  assert(S.same(deep,shallow));
  const set=go(final,["radius",100,96]);
  assert(!won(go(set,["front",80,143])),"cuts through the wavelet");
  assert(!won(go(set,["front",80,213])),"misses the wavelet");
  assert(!won(go(set,["front",241,75,81,177])),"a kink cannot be a plane wavefront");
  const wrong=go(final,["front",81,134]);
  assert.equal(wrong.base[2],5,"tangent to the smaller circle");
  assert(!won(wrong),"wrong propagation speed");
  assert(won(go(set,["front",81,177])),"a single straight segment");
  const beforeRadius=go(final,["front",242,119,169,145,67,181]);
  assert(won(go(beforeRadius,["radius",100,96])),"adjust compass after drawing");
});

lab("noise-barrier",({start,final,go,view,won})=>{
  const high=go(start,["tone"]);
  assert(!view(go(high,["cord",440,115])).met,"a direct cord crosses the barrier");
  assert(!view(go(high,["cord",239,105])).met,"did not reach the receiver");
  const loop=go(high,["cord",180,98,252,101,425,120]);
  assert(view(loop).met);
  assert(!view(go(loop,["tone"])).met,"same detour, longer wavelength");
  for(let d=7;d<=13;d++){
    const x=40+20*d;
    for(const [lower,upper] of [["a","b"],["b","a"]]){
      // Lift the second wall onto the first, then move the whole stack.
      const stack=go(final,[upper,lower==="a"?180:300,145],[lower,x,185]);
      assert.equal(won(stack),d===9,"both detours at x = "+d);
    }
  }
  assert(!won(final),"both direct paths blocked but negligible path excess");
});

lab("brownian-diffusion",({start,final,go,view,won})=>{
  // Aligning the ends of a moving path leaves a nonzero intermediate residual.
  for(const [x,y] of [[145,56],[114,149],[176,149],[207,56]]){
    const v=view(go(start,["stage",x,y]));
    assert(!v.met);
    assert.doesNotMatch(v.reading,/最大偏移 (0|\?) μm/);
  }
  const fixed=view(go(start,["stage",154,117]));
  assert(fixed.met);
  assert.match(fixed.reading,/最大偏移 0 μm/);
  const radii=go(final,["radius",445,101]);
  const points=[[135,75],[113,141],[157,141],[179,75]];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)
    assert.equal(won(go(radii,["bead"+i,...points[j]])),i===1&&j===3,"path length versus displacement");
  const pair=go(final,["bead1",192,83]);
  assert(!won(go(pair,["radius",445,141])),"the 4 s RMS is not the 9 s prediction");
  assert(won(go(pair,["radius",445,101])));
});

lab("thin-film",({start,go,view,won})=>{
  const order=go(start,["probe",340,83],["probe",340,83]);
  assert(!view(order).met,"one dark fringe is ambiguous");
  const calibrated=go(order,["probe",140,83],["@next"]);
  // All possible sector / timing pairs. The two starting thicknesses are
  // 300 and 100 nm, so the new 600 nm nulls require +60 and +20 nm.
  for(let t=4;t<=12;t++)for(let j=1;j<8;j++){
    const a=j*Math.PI/4;
    const setting=go(calibrated,["turn",36+(t-4)*26,213],["blade",360+Math.round(65*Math.sin(a)),100-Math.round(65*Math.cos(a))]);
    assert(!won(setting),"no measurement before coating");
    const result=go(setting,["coat"]);
    assert.equal(won(result),t===8&&j===6,"shutter "+j+" at "+t+" s");
    if(won(result))assert(!won(go(result,["turn",166,213],["turn",140,213])),"new samples need a fresh run");
  }
});
console.log(checked,"wave workshops: alternate solutions, counterexamples and active control bindings passed");
