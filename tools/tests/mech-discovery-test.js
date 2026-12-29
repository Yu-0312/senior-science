// Run with node tools/tests/mech-discovery-test.js. Exercise the actual
// controls, including alternative solutions and plausible misconceptions.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
for(const f of ["engine","catalog","scene","studio","mech-studio","spatial","mech-solids"]){
  const file=path.join(root,"js/missions",f+".js");
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const ids=["potential","kepler-orbits","conveyor-friction","newton3","rocket-equation",
  "ticker-tape","work-energy","contact-pressure","torque-equilibrium","water-rocket","hydroelectric-power"];
const spec=id=>S.labs.get(id);
function run(id,...actions){
  const m=spec(id),h=S.history(m,actions);
  assert.equal(h.length,actions.length+1,id+" ignored an action");
  return S.frame(m,h.at(-1).state);
}
function last(id,...actions){
  const a=spec(id).example;
  return run(id,...a.slice(0,1+a.map(([key])=>key).lastIndexOf("@next")),...actions);
}
function adjust(v,action){
  const state=S.act(v,action);
  assert(state,v.spec.id+" unavailable control "+action[0]);
  return S.frame(v.spec,state);
}

// A small oblique projection makes the horizontal painting surface and the
// upright control panels readable without WebGL. Grabbing any moving part
// at its current position must return its real 2D control coordinates.
const project=([x,y,z])=>[(x+.04*z)/480,(y+.3*z)/240,0,1];
let snapshots=0,drags=0;
for(const id of ids){
  const m=spec(id),a=m.example,h=S.history(m,a);
  assert.equal(h.length,a.length+1,id);
  for(const [i,{state}] of h.entries()){
    const v=S.frame(m,state),model=B.build(id,v);
    assert.equal(v.won,i===a.length,id+" premature verdict");
    assert.equal(v.met,a[i]?.[0]==="@next",id+" missed checkpoint");
    if(i)assert(!S.same(state,h[i-1].state),id+" redundant demonstration action");
    assert(!/undefined|NaN|Infinity/.test(v.reading),id);
    for(const c of v.controls.values()){
      if(!c.apply||c.key==="@next")continue;
      const part=model.parts.find(p=>p.key===c.key),title=id+" "+c.key;
      assert(part,title+" has no physical part");
      if(c.kind!=="drag")continue;
      const g=B.guide(part,project,480,240);
      assert(g,title);
      const [x,y]=g.read(0,0).value;
      assert(Math.hypot(x-c.x,y-c.y)<1.2,title+" jumps when picked up");
      drags++;
    }
    snapshots++;
  }
  assert(S.load(m,JSON.stringify({actions:a,proof:a})).proof,id+" replay failed");
  assert.equal(S.load(m,JSON.stringify({proof:m.task.example})).proof,null,id+" skipped the inquiry");
}

{
  const fire=(N,H)=>last("potential",["clamp",363,38+7*N],["gate",182,152-H],["fire"]);
  // The capsule starts 20 cm below the zero ring. Half of the available
  // energy remains at 50 cm above release, not at half the indicated 80 cm.
  assert.match(fire(8,30).reading,/h = 80 cm.*K \/ E = 50%/);
  assert.match(fire(8,40).reading,/K \/ E = 40%/);
  assert(!fire(8,40).won);
  assert(!fire(16,65).won);
  assert(!last("potential",["clamp",363,94],["gate",182,122]).won);
}
{
  const expose=deg=>{
    const phi=Math.PI*deg/180;
    return last("kepler-orbits",["focus",182,120],
      ["shutter",Math.round(232+100*Math.cos(phi)),Math.round(120-50*Math.sqrt(3)*Math.sin(phi))]);
  };
  for(let deg=12;deg<=144;deg+=3){
    // Independently integrate the swept triangle area along the ellipse.
    const area=(start,end)=>{
      let total=0;
      for(let i=0;i<250;i++){
        const E=start+(end-start)*(i+.5)/250;
        total+=(4-2*Math.cos(E))*Math.sqrt(12)*(end-start)/250;
      }
      return total;
    };
    const twiceArea=area(Math.PI,Math.PI+Math.PI*deg/180);
    assert.equal(expose(deg).won,Math.abs(twiceArea/area(0,Math.PI/2)-1)<=.08,"shutter "+deg);
  }
  assert(expose(39).won&&expose(45).won&&!expose(90).won);
}
{
  const scan=(direction,s)=>last("conveyor-friction",[direction],["scanner",104+32*s,40],["scratch",104+32*s,147]);
  const late=scan("backward",7);
  assert.match(late.reading,/t = 2.5 s.*v = 2 m\/s.*Δx = 2 m/);
  assert(!late.won,"matching speed and belt mark after synchronisation");
  assert(!scan("forward",6).won);
  assert(scan("backward",6).won);
}
{
  const shot=(x,y)=>last("newton3",["reaction",x,y],["rig",212,138],["spring"]);
  const delayed=shot(238,29);
  assert.match(delayed.reading,/Jᵣ = 8 N·s/);
  assert(!delayed.won,"same impulse, wrong force at the same instant");
  assert(!shot(214,101).won,"wrong direction");
  assert(shot(214,29).won);
  assert(run("newton3",["camR",332,70],["camL",92,70]).met,"another simultaneous photograph");
}
{
  const id="rocket-equation";
  assert(!run(id,["high"],["low"],["low"]).met);
  assert(!run(id,["low"],["high"],["low"]).met);
  assert(run(id,["low"],["low"],["high"]).met);
  // Sum 50 kg burns, including fast windows that straddle thrust reversal.
  let solutions=0;
  for(let z=0;z<=40;z+=1)for(const turn of [1,20,28,30,32,40,59]){
    let speed=0,peak=0;
    for(let j=0;j<60;j++){
      const exhaust=j>=z&&j<z+20?2000:1000;
      speed+=(j<turn?1:-1)*exhaust*Math.log((200-j)/(199-j));
      peak=Math.max(peak,speed);
    }
    const v=last(id,["burnWindow",120+6*z,127],["flip",60+6*turn,204],["fly"]);
    assert.equal(v.won,peak>=228&&peak<=244&&Math.abs(speed)<=12,"burn programme "+z+"/"+turn);
    if(v.won)solutions++;
  }
  assert(solutions>1,"multiple valid flybys");
}
{
  const runTape=next=>run("ticker-tape",["rhs"],["@next"],["pitch",299,193],["advance",46+next*10,20]);
  assert.match(runTape(36).reading,/0, 1, 4, 9, 16, 25/);
  assert(runTape(36).won,"the second fold is also a valid investigation");
  assert(!runTape(34).won,"repeating the last gap is not constant acceleration");
  assert(!last("ticker-tape",["advance",406,20]).won,"extrapolation without matching the tape");
}
{
  const id="work-energy";
  assert.match(run(id).reading,/E₈ = —/,"an unreached gate cannot give a zero reading");
  const h=last(id);
  const overpaint=last(id,["paint",181,208,183,143,425,143]);
  assert.match(overpaint.reading,/A → E₅ = 18 J · x = 8 m/);
  assert(!overpaint.won,"the old continuous patch fails in reverse");
  let oneWay=0,solutions=0;
  for(let mask=0;mask<1024;mask++){
    // Drive the roller along the clear bottom lane and visit selected tiles.
    const stroke=["paint",39,209],tiles=[];
    let energy=30,stop=0,atFive;
    for(let i=0;i<10;i++){
      if(mask&(1<<i)){
        const x=69+38*i;
        tiles.push(i+1);
        stroke.push(x,210,x,143,x,210);
        if(energy>0){energy-=6;if(!energy)stop=i+1;}
      }
      if(i===4)atFive=energy;
    }
    const state=S.act(h,stroke);
    assert.equal(state.base[2],mask);
    const v=S.frame(spec(id),state);
    const forward=atFive===18&&stop===8;
    // Independently count reverse pads: four to the right of 5 m.
    // The fifth encountered in reverse must exit at x = 2 m.
    const reverse=tiles.filter(i=>i>5).length===4&&tiles.at(-5)===3;
    if(forward)oneWay++;
    assert.equal(v.won,forward&&reverse);
    if(v.won)solutions++;
  }
  assert.equal(oneWay,40,"original one-direction constraint");
  assert.equal(solutions,4,"distinct layouts satisfy both directions");
  // Crossing a single cell twice within one stroke is one repair. A new
  // stroke may deliberately remove that cell or replace it with another.
  const plan=run(id,...spec(id).example);
  const remove=adjust(plan,["paint",107,210,107,143,107,210,107,143]);
  assert.equal(remove.state.base[2],plan.state.base[2]^2);
  assert(!remove.won);
  assert(adjust(remove,["paint",69,210,69,143]).won);
}
{
  const id="water-rocket",initial=last(id);
  const pressure=p=>{
    const angle=(p-105)*Math.PI/60;
    return ["valve",Math.round(290+55*Math.sin(angle)),Math.round(92-55*Math.cos(angle))];
  };
  const fill=w=>["fill",176,164-12*w];
  const test=(w,p)=>adjust(adjust(adjust(initial,pressure(p)),fill(w)),["release"]);
  const locked=run(id,pressure(100),fill(9),["@next"]);
  assert(!locked.controls.has("valve"),"the constant-pressure comparison must hold the pressure fixed");
  assert(!adjust(locked,fill(8)).met,"the time has to be measured");
  assert(adjust(adjust(locked,fill(8)),["release"]).met);
  assert.match(initial.reading,/0\.2 N \/ 1\.131 s/);
  // Compute the force and emptying time independently using SI units.
  const wins=[];
  for(let p=80;p<=130;p+=5)for(let w=1;w<=9;w++){
    const area=.5e-4,speed=Math.sqrt(2*p*1000/1000);
    const force=2*p*1000*area-9.8*(.2+w/10),duration=w/1e4/(speed*area);
    const prepared=adjust(adjust(initial,pressure(p)),fill(w));
    assert(!prepared.won&&prepared.reading.includes("t = —"));
    const v=adjust(prepared,["release"]);
    assert.equal(v.won,force>=5&&duration>=.6);
    assert(v.reading.includes("F₀ = "+Number(force.toFixed(2))+" N"));
    assert(v.reading.includes("t = "+Number(duration.toFixed(3))+" s"));
    if(v.won)wins.push([p,w]);
  }
  assert.deepEqual(wins,[[120,5],[125,5],[130,5],[130,6]]);
  const brief=test(4,120);
  assert(!brief.won&&brief.reading.includes("6.12 N"));
  assert(!test(6,120).won,"sufficient duration, insufficient starting force");
  const corrected=adjust(brief,fill(5));
  assert(!corrected.won&&corrected.reading.includes("6.12 N / 0.516 s"));
  const repeat=adjust(corrected,["release"]);
  assert(repeat.won&&repeat.reading.includes("5.14 N")&&repeat.reading.includes("0.645 s"));
}
{
  const id="hydroelectric-power",planning=last(id);
  const gate=(i,q)=>[i?"pm":"am",Math.round(178+90*q),100+85*i];
  const shift=t=>["shift",132+1.6*t,33];
  assert.match(planning.reading,/235\.2 \/ 62\.72 kW/,"the evening head changed, not the gate opening");
  const wins=[];
  for(let t=50;t<=150;t+=10){
    const scheduled=adjust(planning,shift(t));
    for(let i=0;i<=12;i++){
      const a=i/4,early=adjust(scheduled,gate(0,a));
      for(let j=0;j<=12;j++){
        const b=j/4,v=adjust(early,gate(1,b));
        const remaining=300-t*a-(200-t)*b;
        const morning=1000*9.8*10*a*.8,evening=1000*9.8*8*b*.8;
        assert.equal(v.won,morning>=78000&&evening>=130000&&remaining>=25);
        assert(v.reading.endsWith((remaining<0?"缺水 ":"餘水 ")+Math.abs(remaining)+" m³"));
        if(v.won)wins.push([a,b,t]);
      }
    }
  }
  assert.deepEqual(wins,[[1,2.25,140],[1,2.25,150],[1,2.5,150]]);
  assert(!last(id,gate(0,1),gate(1,3),shift(150)).won,"all the water is spent");
  assert(!last(id,gate(0,1),gate(1,2),shift(150)).won,"insufficient evening head");
}
{
  const id="contact-pressure";
  assert(!last(id).won,"equal pressure overloads thinner ice");
  assert(!last(id,["sole1",100,171],["load",153,67]).won);
  const good=last(id,["load",328,67],["sole0",380,171]);
  assert(good.won,"the load and plate can be moved in either order");
  assert.match(good.reading,/112.5 \/ 487.5 N.*22.5 \/ 32.5 kPa/);
}
{
  const adjust=(x,y)=>last("torque-equilibrium",["bearing",x,y]);
  const low=adjust(282,196),offCentre=adjust(324,172);
  assert.match(low.reading,/Στ = 0 N·m/);
  assert.match(offCentre.reading,/ΣF = 0 N/);
  assert(!low.won&&!offCentre.won,"both equilibrium conditions are necessary");
  assert(adjust(282,172).won);
}
console.log(ids.length+" mechanics inquiries, "+snapshots+" replay states, "+drags+" calibrated 3D controls verified.");
