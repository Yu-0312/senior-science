// Verify that new instruments work as physical tasks and that a partial
// recording or proof saved with a prior version remains replayable.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
for(const file of ["engine","catalog","scene","studio","spatial","mech-studio","mech-solids"]){
  const f=path.join(root,"js/missions",file+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const same=(a,b)=>assert.deepEqual(Array.from(a),b);
const close=(a,b,delta=1e-7)=>assert(Math.abs(a-b)<delta,a+" ≠ "+b);
function next(v,...moves){
  for(const action of moves){
    const state=S.act(v,action);
    assert(state,v.spec.id+" "+JSON.stringify(action)+" absent at "+JSON.stringify(v.state));
    v=S.frame(v.spec,state);
  }
  return v;
}
function start(id,...moves){
  const spec=S.labs.get(id);
  return next(S.frame(spec,spec.initial),...moves);
}
function last(id,...moves){
  const startAt=S.labs.get(id).example;
  return start(id,...startAt.slice(0,startAt.map(m=>m[0]).lastIndexOf("@next")+1),...moves);
}
function replay(id,actions){
  const spec=S.labs.get(id),steps=S.history(spec,actions);
  assert.equal(steps.length,actions.length+1,id+" old action "+JSON.stringify(actions[steps.length-1]));
  return S.frame(spec,steps.at(-1).state);
}
const old={
  "ticker-tape":[["foldA",96,149],["foldB",216,149],["@next"],["pitch",299,193],["advance",406,20]],
  "newton2":[["east"],["west"],["@next"],["hoist",240,104],["arrival",192,192],["@next"],["jetR",422,78],["jetL",128,78]],
  "wall-friction":[["press",210,44],["hang"],["hang"],["@next"],["press",270,44],["hang"]],
  "conveyor-friction":[["change",288,24],["force",187,79],["@next"],["backward"],["scanner",296,33],["scratch",296,147]],
  "atwood":[["r"],["r"],["r"],["@next"],["leftT",142,142],["rightT",338,82]],
  "newton3":[["camL",148,70],["camR",304,70],["@next"],["reaction",214,29],["rig",212,138],["spring"]],
  "torque-equilibrium":[["pivot"],["left",202,85],["right",354,85],["@next"],["bearing",282,172]],
  "force-table":[["guide",195,42],["lower",190,168],["@next"],["close",220,47,295,177]],
  "rolling-motion":[["orb",377,119],["drum",377,191],["gate0"],["@next"],["ringStart",147,30],["cylinderStart",77,172]],
  "collision2d":[["white",105,102],["cue",125,198],["@next"],["pullCue",49,138],["strike"]],
  "skateboard-push":[["push",267,48],["time"],["@next"],["tug",240,143]],
  "work-power":[["schedule",292,139],["@next"],["gearChart",142,62,262,62,382,164]],
  "work-angle":[["east",130,84],["north",405,120],["@next"],["linked",153,149],["bend3"],["bend2"],["bend4"]],
  "power-lab":[["small",285,65],["large",165,125],["probe",305,23],["@next"],["capacity",207,189],["start"]],
  "energy-forms":[["bulb"],["split",154,157],["@next"],["hook",112,139],["lamp",339,84]],
  "hydroelectric-power":[["shift",212,33],["am",448,100],["pm",268,185],["@next"],["am",268,100],["pm",403,185],["shift",372,33]],
  "circular":[["reverse"],["atTop",186,63],["atRight",282,111],["@next"],["difference",236,122]],
  "angular-momentum":[["rope",152,190],["azimuth",275,60],["launch"],["@next"],["spool",122,190],["delay",442,79],["launch"]],
  "conical-pendulum":[["length",384,182],["motor"],["motor"],["@next"],["anchor",172,71],["seat",256,156]]
};
let restored=0,pictures=0;
for(const [id,proof]of Object.entries(old)){
  const spec=S.labs.get(id);
  for(const path of [proof,spec.example]){
    const loaded=S.load(spec,JSON.stringify({actions:path,proof:path}));
    assert.equal(loaded.steps.length,path.length+1,id+" incomplete example");
    assert(loaded.proof,id+" proof rejected");
    for(const [j,{state}]of loaded.steps.entries()){
      const v=S.frame(spec,state),m=B.build(id,v);
      if(v.won)assert.equal(j,path.length,id+" premature success");
      assert(!/NaN|undefined|Infinity/.test(v.reading),id+" invalid reading");
      if(path!==proof){
        assert.equal(v.met,path[j]?.[0]==="@next",id+" premature or missing checkpoint at "+j);
        if(j<path.length){
          const test=next(v,path[j]);
          assert(S.same(test.state,loaded.steps[j+1].state)&&!S.same(state,test.state),id+" demo "+j);
        }
      }
      for(const c of v.controls.values()){
        if(!c.apply||c.key==="@next")continue;
        const p=m.parts.find(q=>q.key===c.key);
        assert(p,id+" missing part "+c.key);
        if(c.kind==="drag")assert(p.kind,id+" uncalibrated "+c.key);
        if(path!==proof&&!v.met&&!v.won&&c.kind==="drag"&&!c.trace){
          const at=S.act(v,[c.key,Math.round(c.x),Math.round(c.y)]);
          assert(at&&S.same(state,at),id+" moved on pickup "+c.key);
        }
      }
      for(const key of v.legacyControls.keys())assert(!v.controls.has(key)&&S.act(v,[key])==null,id+" archived key exposed");
      const part=S.load(spec,JSON.stringify({actions:path.slice(0,j),proof:path}));
      assert(S.same(part.steps.at(-1).state,state)&&part.proof,id+" restore "+j);
      if(path===proof)restored++;
      pictures++;
    }
  }
}

// Resume a saved prefix with today's visible instrument. The old control
// key may have retired, but a valid experiment must still be completable.
for(const [id,n,actions]of [
  ["atwood",1,[["pileR",288,115]]],
  ["collision2d",1,[["springCue",125,198]]],
  ["work-angle",1,[["vertical",438,120]]],
  ["power-lab",3,[["sample",305,23]]],
  ["energy-forms",1,[["split",154,157]]],
  ["hydroelectric-power",1,[["am",448,100],["pm",268,185]]],
  ["circular",2,[["right",282,99]]],
  ["conical-pendulum",1,[["spin",371,45]]]
]){
  const saved=old[id],split=saved.findIndex(m=>m[0]==="@next");
  const checkpoint=next(replay(id,saved.slice(0,n)),...actions);
  assert(checkpoint.met,id+" could not resume from an earlier recording");
  assert(next(checkpoint,...saved.slice(split)).won,id+" lost its previous challenge");
}

// A wrong measurement or photograph is useful evidence. Picking up a
// handle and releasing it without motion should not erase those readings.
for(const v of [
  last("newton2",["run"]),last("newton2",["cut",60,179],["divide",330,42],["run"]),
  last("wall-friction",["trim",90,44],["support"]),last("wall-friction",["trim",390,44],["support"]),
  last("atwood",["check"]),last("atwood",["leftT",142,127],["check"]),
  last("newton3",["trace",238,29,334,65],["fire"]),last("rolling-motion",["roll"]),
  last("collision2d",["shoot"]),last("collision2d",["contact",200,190],["shoot"]),
  start("angular-momentum",["cast"]),last("angular-momentum",["cut"])
]){
  assert(!v.met&&!v.won);
  for(const c of v.controls.values())if(c.apply&&c.kind==="drag"&&!c.trace){
    const at=S.act(v,[c.key,Math.round(c.x),Math.round(c.y)]);
    assert(at&&S.same(v.state,at),v.spec.id+" lost the measurement on pickup "+c.key);
  }
}
{
  const id="ticker-tape",a=replay(id,[["creaseA",96,149],["creaseB",216,149],["@next"]]);
  for(let i=0;i<=28;i++){
    const d=i/10,v=next(a,["spacing",Math.round(88+9.6*i),212]);
    const x=Array.from({length:6},(_,j)=>Number((j+j*(j-1)*d/2).toFixed(2)));
    assert(v.reading.includes(x.join(", ")),v.reading);
    for(const target of [34,35,36,37]){
      const answer=next(v,["advance",46+10*target,20]);
      assert.equal(answer.won,i===20&&target===36);
    }
  }
  const reverse=replay(id,[["creaseB",216,149],["guess",86,216],["creaseA",96,149],["@next"],["advance",406,20],["spacing",280,212]]);
  assert(reverse.won);
  assert(!next(a,["spacing",88,212],["advance",406,20]).won);
}

{
  const id="newton2",v=last(id),wins=[];
  for(let f=3;f<=23;f++)for(let j=1;j<=16;j++){
    const loaded=next(v,["divide",90+15*(f-3),42],["cut",48+12*j,179]);
    assert(!loaded.won&&loaded.reading.endsWith("—"));
    const a=(2*f-26)/5,t=a>0?Math.min(2,Math.sqrt(j/(2*a))):2;
    const d=a*t*t/2+a*t*(2-t),test=next(loaded,["run"]);
    assert.equal(test.won,a===2&&Math.abs(d-3)<1e-7);
    if(test.won)wins.push([f,j]);
  }
  assert.deepEqual(wins,[[18,4]]);
  for(const first of [replay(id,[["west"],["east"]]),start(id,["portsL",367,49],["portsR",113,65])]){
    const second=next(first,["@next"],["timer",192,192],["hoist",240,104],["@next"]);
    const pass=next(second,["cut",96,179],["divide",315,42],["run"]);
    assert(pass.won&&!next(pass,["cut",108,179]).won);
  }
}

{
  const id="wall-friction",v=last(id),angles=[];
  for(let f=40;f<=90;f++)for(let i=0;i<=18;i++){
    const a=i*Math.PI/36,load=35-5*Math.sin(a),limit=(f+5*Math.cos(a))/2;
    const setup=next(v,["trim",90+6*(f-40),44],["brace",Math.round(286-70*Math.cos(a)),Math.round(145+70*Math.sin(a))]);
    assert(!setup.won);
    const w=next(setup,["support"]);
    assert.equal(w.state.base[1]===3,load<=limit);
    assert.equal(w.won,load<=limit&&f===59);
    if(w.won)angles.push(i*5);
  }
  assert.deepEqual(angles,[55,60,65,70]);
  const fallen=next(v,["trim",204,44],["support"]);
  assert(fallen.reading.includes("滑落"));
  assert(next(fallen,["brace",251,206],["support"]).won);
  const archived=replay(id,[["press",210,44],["hang"],["hang"],["@next"],["press",270,44],["share",443,184]]);
  assert(archived.won);
}

{
  const id="conveyor-friction",blue=next(last(id),["backward"]);
  for(let i=2;i<=28;i++){
    const t=i/8,s=t<=2?4*t-t*t/2:2+2*t;
    const v=next(blue,["return",380-8*i,209]);
    close(v.state.base[3],s);
    for(let w=-12;w<=12;w++){
      const sticker=next(v,["scratch",104+8*(i+w),147]);
      assert.equal(sticker.won,t===2&&w===8);
    }
  }
  const scene=next(blue,["return",220,209],["scratch",328,147]);
  assert(!scene.won&&next(scene,["return",252,209]).won);
}

{
  const id="atwood";
  for(let left=1;left<=3;left++){
    const v=start(id,["pileL",192,185-10*(8-left)],["store"],["pileR",288,185-10*(8-left)],["@next"]);
    assert(!next(v,["check"]).won,"matching ideal-pulley tensions cannot spin a massive pulley");
    for(const item of [v,next(v,["leftT",142,127]),next(v,["rightT",338,147])]){
      const a=item.state.base;
      for(const c of item.controls.values())if(c.kind==="drag"){
        assert(S.same(item.state,S.act(item,[c.key,Math.round(c.x),Math.round(c.y)])));
      }
      for(let j=-8;j<=8;j++){
        const angle=1.23*j/8;
        const b=next(item,["rim",Math.round(240+45*Math.sin(angle)),Math.round(75-45*Math.cos(angle))]).state.base;
        close(a[2]+a[3],b[2]+b[3]);
        assert(b[2]>=0&&b[2]<=50&&b[3]>=0&&b[3]<=50);
      }
    }
    const acc=(8-2*left)/12;
    let hits=0;
    for(let l=0;l<=30;l++)for(let r=0;r<=30;r++){
      const test=next(v,["leftT",142,187-5*l],["rightT",338,187-5*r],["check"]);
      const a=l/(6*left)-1,b=1-r/(6*(8-left));
      assert.equal(test.won,Math.abs(a-acc)<1e-8&&Math.abs(b-acc)<1e-8);
      if(test.won)hits++;
    }
    assert.equal(hits,1);
  }
}

{
  const id="newton3";
  for(let t=1;t<=5;t++){
    const v=start(id,["stationR",276+14*t,70],["stationL",204-28*t,70],["@next"]);
    for(const [x,y]of [[214,29],[238,29],[214,101],[214,38]]){
      const prepared=next(v,["trace",x,y,334,65]);
      for(let j=1;j<=25;j++){
        const shot=next(prepared,["delay",102+10*j,220],["fire"]);
        assert.equal(shot.won,x===214&&y===29&&j===5*t);
        if(j===5*t)assert(shot.reading.includes("0 / 0 m"));
      }
    }
    assert(!next(v,["trace",214,29]).controls.get("fire").apply);
  }
}

{
  const id="torque-equilibrium",v=last(id),wins=[];
  for(let left=-3;left<=-1;left++)for(let right=1;right<=5;right++)for(let j=-4;j<=4;j++){
    const p=j/2,q=start(id,["right",240+38*right,85],["shoe",240+19*j,124],["left",240+38*left,85]);
    const m1=p+4,m2=2*(p-left),m3=3*(p-right);
    assert.equal(q.met,m1===5&&p-left===right-p&&m1+m2+m3===3);
    assert(q.reading.includes("τ₁ = "+m1+" N·m")&&q.reading.endsWith("Στ = "+(m1+m2+m3)+" N·m"));
  }
  assert(replay(id,[["fulcrum"],["left",202,85],["right",354,85],["@next"],["jack",240,171],["pump",436,156],["transfer",140,210]]).won);
  for(let r=0;r<=6;r++)for(let F=0;F<=10;F++)for(let j=0;j<=12;j++){
    const y=next(v,["pump",436,216-10*F],["transfer",77+21*j,210],["jack",324-42*r,171]);
    const moment=F*(1-j/12)-F*j*r/24-3;
    assert.equal(y.won,F===6&&Math.abs(moment)<1e-8);
    if(y.won)wins.push([r,j]);
  }
  assert.deepEqual(wins,[[0,6],[1,4],[2,3],[4,2]]);
}

{
  const id="force-table",rad=a=>a*Math.PI/180;
  for(let j=4;j<=13;j++){
    const w=Math.hypot(2.5,j/4),a=2*Math.asin(w/10),b=Math.PI/2-a/2;
    const v=start(id,["lower",190,120+4*j],["guide",195,42],["@next"]);
    assert(!v.won);
    let wins=0;
    for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
      const A=a+rad(x),B=b+rad(y);
      const z=next(v,["swing",Math.round(145+150*Math.cos(A)),Math.round(177-150*Math.sin(A))],
        ["wrap",Math.round(380+75*Math.cos(B)),Math.round(119+75*Math.sin(B))]);
      const [, , , , u,l]=z.state.base;
      const error=Math.hypot(5*Math.cos(rad(u))+w*Math.cos(rad(l))-5,5*Math.sin(rad(u))-w*Math.sin(rad(l)));
      assert.equal(z.won,error<.2);
      if(z.won)wins++;
    }
    assert(wins>=2);
  }
}

{
  const v=last("rolling-motion");
  let wins=0;
  for(let h=32;h<=68;h++)for(let i=20;i<=60;i++){
    const z=next(v,["height",20,Math.round(22+3.5*(68-h))],["stop",Math.round(435+10/3-Math.sqrt(8)*i),67]);
    assert(!z.won);
    const a=next(z,["roll"]);
    const times=[Math.sqrt(144*20/(9.8*h)),Math.sqrt(50.4/9.8),Math.sqrt(.9*i/9.8)];
    assert.equal(a.won,Math.max(...times)-Math.min(...times)<.03);
    if(a.won)wins++;
  }
  assert(wins>1);
}

{
  const id="collision2d",deg=Math.PI/180;
  for(const d of [-18,-24]){
    const v=start(id,["spot",105,120+d],["springCue",125,198],["@next"]);
    let solved=0;
    for(let j=-65;j<=40;j++){
      const x=Math.round(233-78*Math.cos(j*deg)),y=Math.round(120-78*Math.sin(j*deg));
      const sight=next(v,["contact",x,y]);
      const a=sight.state.base[0]*deg,nx=Math.cos(a),ny=Math.sin(a);
      const px=233-30*nx,py=120-30*ny,dx=px-129,dy=py-120+d,r=Math.hypot(dx,dy);
      for(const F of [4,5,6]){
        const z=next(sight,["drawBack",Math.round(129-(20+12*F)*dx/r),Math.round(120-d-(20+12*F)*dy/r)],["shoot"]);
        const force=F*(nx*dx+ny*dy)/r,u=force*nx,w=force*ny;
        const p=F*dx/r-u,q=F*dy/r-w;
        close(p*u+q*w,0);close(p*p+q*q+u*u+w*w,F*F);
        const target=d===-18?[316.2,57.6,255.8,200.4]:[279.8,57.6,298.2,206.4];
        const ok=Math.hypot(233+26*u-target[0],120+26*w-target[1])<8&&Math.hypot(px+26*p-target[2],py+26*q-target[3])<8;
        assert.equal(z.won,ok);
        if(ok)solved++;
      }
    }
    assert(solved>1);
  }
}

{
  const v=last("skateboard-push"),wins=[];
  for(let l=0;l<=8;l++)for(let i=0;i<=32;i++)for(let j=1;j<=20;j++){
    const F=5*i,d=j/10,lag=l/10,stamp=Math.min(d,F?(60+Math.sqrt(3600+120*F*(3+lag)))/F:d);
    const z=next(v,["tug",80+16*j,Math.round(203-F/2)],["knot",39,202-13*l]);
    const x=60*(3+lag+stamp)-F*stamp*stamp/2+(60-F*stamp)*(4-lag-stamp);
    assert.equal(z.won,Math.abs(F*stamp-120)<1e-6&&Math.abs(x)<1e-6);
    if(z.won)wins.push([l,F,d]);
  }
  assert.deepEqual(wins,[[0,120,1],[1,150,.8]]);
}

{
  const id="work-power",gear=i=>["ratio",76+18*i,199-5*i];
  for(let a=0;a<=18;a++)for(let b=0;b<=18;b++){
    const z=start(id,gear(a),gear(b)),F=60+10*b,legs=F<120?0:F<180?1:3;
    close(z.state.base[1],legs*4*F/240);
    assert.equal(z.met,Math.min(a,b)>=6&&Math.min(a,b)<12&&Math.max(a,b)===12);
  }
  // Clutch timing and drum size are independent controls. Integrate
  // the two gears over the three sections, including a shift exactly
  // on a boundary and a stop halfway through a section.
  const drum=r=>["drum",355,216-7*(r-6)],trip=t=>["trip",412,99+7*(t-7)];
  const cam=t=>{
    const a=(135+30*t)*Math.PI/180;
    return ["cam",Math.round(99+56*Math.cos(a)),Math.round(161+56*Math.sin(a))];
  };
  for(let notch=6;notch<=11;notch++){
    const low=60+10*notch,press=trip(low/10);
    const winch=start(id,gear(12),gear(notch),["@next"]);
    const winners=[];
    assert(winch.controls.has("cam")&&!winch.controls.has("gearChart"));
    for(let r=6;r<=22;r++)for(let i=0;i<=36;i++){
      const shift=i/4;
      const setup=next(winch,cam(shift),drum(r));
      same(setup.state.base,[r,shift,0,-1]);
      const test=next(setup,press);
      let elapsed=0,covered=0,engaged=false,stalled=false;
      const F=6*low/r;
      for(const resistance of [120,180,60]){
        let distance=4;
        if(!engaged){
          const first=Math.min(3,shift-elapsed);
          elapsed+=first;covered+=first*4/3;distance-=first*4/3;
          if(first===3)continue;
          engaged=true;elapsed++;
        }
        if(F<resistance){stalled=true;break;}
        elapsed+=distance*F/240;
        covered+=distance;
      }
      // Independently decide whether the chosen limiter can both
      // transmit the measured torque and release by a force of 75 N.
      for(let setting=8;setting<=23;setting++){
        const slips=engaged&&10*setting<low,safe=60*setting<=75*r;
        const trial=S.winchRun(winch.state.prior[0],r,shift,setting);
        const valid=!slips&&safe&&!stalled&&elapsed<=8.25+1e-8;
        assert.equal(trial.won,valid);
        assert.equal(trial.slip,slips);
        close(trial.end,slips?4*shift/3:covered);
        close(trial.elapsed,slips?shift+1:elapsed);
        close(trial.tripForce,60*setting/r);
        if(valid)assert(next(setup,trip(setting)).won);
      }
      assert.equal(test.won,!stalled&&elapsed<=8.25+1e-8&&6*low<=75*r);
      assert(test.reading.includes("x = "+Number(covered.toFixed(2))+" m"));
      assert(test.reading.includes("t = "+Number(elapsed.toFixed(3))+" s"));
      assert.equal(test.reading.includes("停車"),stalled);
      if(test.won)winners.push([r,shift,elapsed]);
    }
    assert(winners.length>=3);
    assert.deepEqual(winners.filter(row=>Math.abs(row[2]-8)<1e-8),[[low/10,6,8]]);
    // Shift too soon, make the drum too big, or keep the first gear
    // until the end. The three outcomes must be distinguishable.
    const active=next(winch,drum(low/10),press);
    assert(!active.won&&active.reading.includes("x = 4 m"));
    const slipped=next(active,cam(6),drum(low/10+1),press);
    assert(!slipped.won&&slipped.reading.includes("x = 8 m"));
    const idle=next(slipped,cam(9),press);
    assert(!idle.won&&idle.reading.includes("t = 9 s")&&!idle.reading.includes("停車"));
    assert(next(slipped,drum(low/10),press).won);
    const tooWeak=next(winch,cam(6),drum(low/10),trip(low/10-1));
    const unsafe=next(winch,cam(6),drum(low/10),trip(23));
    assert(!tooWeak.won&&tooWeak.reading.includes("打滑"));
    assert(!unsafe.won&&unsafe.reading.includes("t = 8 s")&&unsafe.reading.includes("保護過遲"));
    assert(next(tooWeak,press).won&&next(unsafe,press).won);
    for(const c of idle.controls.values())if(c.kind==="drag"){
      assert(S.same(idle.state,S.act(idle,[c.key,Math.round(c.x),Math.round(c.y)])));
    }
  }
  // The interim two-trial demonstration was followed by a trace.
  assert(replay(id,[gear(6),gear(12),["@next"],["gearChart",142,62,262,62,382,164]]).won);
}

{
 const id="work-angle";let count=0;
 for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
   const v=start(id,["horizontal",Math.round(130+10.4*x),53],["vertical",438,Math.round(120-8.8*y)]);
   assert.equal(v.met,!!x&&3*x+2*y===0);
   if(v.met)count++;
 }
 assert.equal(count,6);
 const pad=(x,y)=>["resultant",Math.round(105+8.5*x),Math.round(111-8.5*y)];
 for(const d of [-6,-4,-2,2,4,6]){
   const setup=start(id,["horizontal",Math.round(130+10.4*d),53],["vertical",438,Math.round(120+13.2*d)],["@next"]);
   const key=v=>v.state.base.slice(3).join("");
   const paths=new Map([[key(setup),setup]]),successes=[];
   assert(!next(setup,pad(d,-1.5*d)).won,"matching work without folding exceeded the storage bound");
   for(const [route,v] of paths){
     for(let k=1;k<=5;k++){
       if(route[k]===route[k-1])continue;
       const q=next(v,["bend"+k]);
       if(!paths.has(key(q)))paths.set(key(q),q);
     }
     for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
       const q=next(v,pad(x,y));
       let wx=0,wy=0,row=0,peak=0;
       for(const step of route){
         if(step==="0")wx+=x;
         else wy+=y*[1,.5,.5][row++];
         peak=Math.max(peak,Math.abs(wx+wy));
       }
       assert.equal(q.won,wx===3*d&&wy===-3*d&&peak<=Math.abs(d));
       if(q.won)successes.push(route);
     }
   }
   assert.equal(paths.size,20);
   assert.deepEqual(successes.sort(),["010101","010110"]);
 }
 assert(replay(id,[["horizontal",172,53],["vertical",438,173],["@next"],["linked",153,149],["bend3"],["bend2"],["bend4"]]).won);
}

{
  const id="power-lab",solutions=[];
  for(const light of [.5,1,1.5]){
    const stop=light+2;
    const measured=replay(id,[["small",125+light*80,65],["large",125,125],["sample",125+40*stop,23]]);
    assert(measured.met&&measured.reading.includes("4.9 kW"));
    assert(!next(measured,["sample",125+80*light,23]).met);
    const motor=next(measured,["@next"]);
    assert.equal(motor.state.base[4],stop);
    for(let tenth=15;tenth<=55;tenth++)for(let q=40;q<=70;q++){
      const v=next(motor,["motor",262+(tenth-15)*5,189],["differential",38+6*(q-40),189]);
      const load=tenth*stop/10,valid=load*q>=588-1e-8&&load*(100-q)>=392-1e-8&&load-stop*.1<9.8-1e-8;
      assert.equal(v.won,valid);
      if(valid)solutions.push([stop,tenth,q]);
    }
  }
  assert.deepEqual(solutions,[[2.5,40,59],[2.5,40,60],[3,33,60],[3.5,28,60]]);
  assert(!last(id,["motor",387,189]).won,"equal sharing is too slow for the heavier load");
}

{
  const id="energy-forms",sol=[];
  for(let x=0;x<=100;x+=5)for(let y=0;y<=100;y+=5){
    const v=start(id,["split",154,Math.round(46+1.48*x)],["exchange"],["split",154,Math.round(46+1.48*y)]);
    assert.equal(v.met,x>=30&&2*y===100+x&&.8*(y-x)>=20);
    if(v.met){
      const lift=next(v,["@next"]);
      same(lift.state.base,[y/25,(100-y)/5,1]);
      assert(next(lift,["hook",112,139],["lamp",339,84]).won);
      sol.push([x,y]);
    }
  }
  assert.deepEqual(sol,[[30,65],[40,70],[50,75]]);
  const s=start(id,["split",154,157],["exchange"]);
  assert(!s.met,"switching at the archived setting skipped the light comparison");
  assert(next(s,["exchange"],["split",154,120],["exchange"],["split",154,157]).met);
}

{
  const id="hydroelectric-power",wins=[];
  for(let am=.5;am<=3;am+=.25)for(let pm=.5;pm<=3;pm+=.25)for(let V=50;V<=250;V+=10){
    const trial=start(id,["allot",85,204-.5*V],["dawn",140+100*am,100],["dusk",140+100*pm,185]);
    const t=V/am,s=(300-V)/pm;
    const E1=78400*am*t,E2=78400*pm*s;
    assert.equal(trial.met,am!==pm&&Math.abs(E1-E2)<1e-7&&Math.abs(t+s-200)<1e-7);
    if(trial.met){
      wins.push([am,pm,V]);
      const second=next(trial,["@next"]);
      same(second.state.base,[am,pm,t]);
      assert(second.reading.includes(pm===3?"188.16 kW":"62.72 kW"));
      assert(next(second,["am",268,100],["pm",403,185],["shift",372,33]).won);
    }
  }
  assert.deepEqual(wins,[[1,3,150],[3,1,150]]);
}

{
  const id="circular";
  for(const dir of [1,-1]){
    const v=start(id,...(dir>0?[["reverse"]]:[]),["top",210-36*dir,63],["right",282,135-36*dir]);
    assert(v.met);assert(!next(v,["reverse"]).met);
    const d=next(v,["@next"]);
    const solutions=[];
    for(let i=1;i<=24;i++)for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){
      const trial=next(d,["exposure",18+8*i,212],["delta",340+24*x,116+24*y]);
      const theta=(dir>0?0:Math.PI/2)+dir*i*Math.PI/8;
      const match=Math.hypot(Math.cos(theta)-(dir<0?1:0),Math.sin(theta)-(dir>0?1:0))<1e-7;
      assert.equal(trial.won,match&&x===-3&&y===3);
      if(trial.won){
        solutions.push(i);
        const avg=Math.hypot(x,y)/(i*Math.PI/24);
        assert(trial.reading.includes(Number(avg.toFixed(2))+" m/s²"));
      }
    }
    assert.deepEqual(solutions,[4,20]);
  }
}

{
  const id="angular-momentum",counts=[];
  // Independent midpoint quadrature for the angular displacement; the
  // radial velocity is still present when the latch opens.
  for(const R of [1.25,1.5,1.75]){
    const photograph=start(id,["rope",62+60*R,190],["azimuth",275,120-40*R],["cast"]);
    assert(photograph.met);
    const v=next(photograph,["@next"]);let wins=0;
    for(let i=17;i<=R*20;i++)for(let j=20;j<=110;j++){
      const r=i/20,t=j/100,radial=(r-R)/t;
      const p=next(v,["rewind",74+3*j,Math.round(222-58*(r-.85)/(R-.85))]);
      same(p.state.base,[r,0,0,t,R]);
      assert(!p.won);
      let a=0;
      for(let n=0;n<128;n++)a+=4*t/128/(R+(r-R)*(n+.5)/128)**2;
      const x=(r+radial)*Math.cos(a)-4/r*Math.sin(a),y=(r+radial)*Math.sin(a)+4/r*Math.cos(a);
      const actual=next(p,["cut"]),ok=Math.hypot(x+4,y-1)<.25;
      assert.equal(actual.won,ok);
      if(ok)wins++;
    }
    counts.push(wins);
  }
  assert.deepEqual(counts,[8,10,12]);
  const first=[["rope",152,190],["phase"],["phase"],["launch"],["@next"],["rope",122,190],["launch"]];
  assert(replay(id,first).won);
}

{
  const id="conical-pendulum";
  const spin=w=>["spin",Math.round(390+43*Math.sin(1.8*(w-3.75))),Math.round(84-43*Math.cos(1.8*(w-3.75)))];
  const pull=L=>["swing",172,Math.round(44+120*L)];
  let wins=0;
  for(let i=12;i<=26;i++)for(let j=12;j<=26;j++)for(let w=25;w<=50;w++){
    const v=start(id,spin(w/10),pull(i/20),["photo"],pull(j/20));
    const heights=[i/20,j/20].map(l=>Math.min(l,9.8/(w/10)**2));
    const radius=[i/20,j/20].map((l,k)=>Math.sqrt(Math.max(0,l*l-heights[k]**2)));
    const valid=heights.every(h=>Math.abs(h-.8)<1e-6)&&Math.min(...radius)>1e-6&&Math.min(...radius)<.6-1e-8&&Math.max(...radius)>.6+1e-8;
    assert.equal(v.met,valid);
    if(v.met){
      assert(next(v,["@next"],["anchor",172,71],["seat",256,156]).won);
      wins++;
    }
  }
  assert.equal(wins,36);
  const a=start(id,spin(3.5),pull(.9),["photo"]);
  assert(!next(a,pull(1.2),spin(4)).met);
  assert(!next(a,pull(1.2),["photo"]).met);
  assert(!next(a,pull(1)).met);
}

console.log(Object.keys(old).length,"mechanics exchanges",restored,"restored steps",pictures,"calibration frames");
