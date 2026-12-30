// Run from the repository root with node tools/tests/mech-probe-test.js.
// Compare readings and both renderers against independent physical checks.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
function load(name){
  const file=path.join(root,"js/missions",name+".js");
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
}
for(const name of ["engine","catalog","scene","studio","spatial"])load(name);
const K=ctx.window.ProbeLab,{studio:S,spatial:B}=K,{tools}=K.art;
let marks;
for(const kind of ["A","C","R","P"]){
  const draw=tools[kind];
  tools[kind]=(...args)=>{
    if(marks)marks[kind].push(args);
    return draw(...args);
  };
}
for(const name of ["mech","mech-studio","mech-scene","mech-solids"])load(name);
function inspect(draw){
  const picture=marks={A:[],C:[],R:[],P:[]};
  try{draw()}finally{marks=null}
  return picture;
}
function sample(id,x,t=0){
  const y=K.cases.get(id).compute(x);
  return inspect(()=>K.art.scenes.get(id)({x,y,t}));
}
function change(v,...action){
  const next=S.act(v,action);
  assert(next,v.spec.id+" "+action[0]);
  return S.frame(v.spec,next);
}
function close(x,y){assert(Math.abs(x-y)<1e-7,x+" ≠ "+y)}
const last=new Map();
for(const id of ["momentum-cons","work-power","energy-forms","cavendish-balance","satellite-orbit"]){
  const m=S.labs.get(id),history=S.history(m,m.example);
  assert.equal(history.length,m.example.length+1);
  for(const [i,{state}] of history.entries()){
    const v=S.frame(m,state);
    assert.equal(v.won,i===m.example.length);
    assert.equal(v.met,m.example[i]?.[0]==="@next");
    if(m.example[i-1]?.[0]==="@next")last.set(id,v);
    assert(!/NaN|Infinity|undefined/.test(v.reading));
    const model=B.build(id,v);
    for(const c of v.controls.values())if(c.apply&&c.kind!=="btn")
      assert(model.parts.some(p=>p.key===c.key),id+" "+c.key);
  }
  assert(S.load(m,JSON.stringify({proof:m.example})).proof);
  assert.equal(S.load(m,JSON.stringify({proof:m.task.example})).proof,null);
}

{
  // Loading the opposite car is followed by an external restart. The total
  // momentum changes, while ½ μ (v₁−v₂)² lost in each coupling stays constant.
  const v=last.get("momentum-cons"),old=v.state.prior[0];
  assert.deepEqual(Array.from(old),[3,2,1,1]);
  assert(S.frame(v.spec,{base:old,prior:[]}).reading.includes("17.5 → 2.5 kJ"));
  const swap=change(v,"transfer",378,129);
  assert.deepEqual(Array.from(swap.state.base),[2,3,0,10]);
  for(const start of [v,swap])for(let j=0;j<=40;j++){
    const forecast=change(start,"absorb",75+8*j,222),[a,b,k,w]=forecast.state.base;
    const after=change(forecast,"join");
    const loss=.5*a*b/(a+b)*25;
    close(w,5+.5*j);assert.equal(k,0);assert(!forecast.won);
    assert.equal(after.won,start===swap&&w===loss);
    assert(after.reading.includes(start===v?"17.5 → 2.5 kJ":"15 → 0 kJ"));
    const revise=change(after,"absorb",w===5?91:75,222);
    assert(!revise.won&&revise.state.base[2]===0);
  }
}

{
  // Horizontal forces must balance for constant velocity, including the
  // first animation frame, when the resistive arrow is closest to the edge.
  // Preserve all 27 original route checks on the original gearbox.
  // Today's two recorded traction settings carry into the drum rig.
  const id="work-power",spec=S.labs.get(id);
  const previous=S.history(spec,[["schedule",292,139],["@next"]]);
  assert.equal(previous.length,3);
  const start=S.frame(spec,previous.at(-1).state);
  assert(start.controls.has("gearChart"));
  assert(last.get(id).controls.has("cam"));
  for(const t of [0,.37,1])for(let i=0;i<6;i++){
    const {A}=sample(id,i,t),pull=A.find(a=>a[4]===tools.gold),drag=A.find(a=>a[4]===tools.red);
    close(pull[2]-pull[0],drag[0]-drag[2]);
    close(Math.hypot(pull[2]-pull[0],pull[3]-pull[1]),72);
    assert(drag[2]>=0&&pull[2]<=480);
  }
  assert.match(start.reading,/F = —/);
  const gears=[60,120,180],solutions=[];
  for(const a of gears)for(const b of gears)for(const c of gears){
    const f=[a,b,c],stroke=f.flatMap((F,i)=>[142+i*120,215-.85*F]);
    const v=change(start,"gearChart",...stroke),[stages,time,failed]=v.state.base;
    const changes=Number(a!==b)+Number(b!==c),seconds=4*(a+b+c)/240+changes;
    const stalled=a<120||b<180;
    assert.equal(v.won,!stalled&&changes<=1&&seconds<=8);
    if(stalled)assert.equal(failed,1);
    else{assert.equal(stages,3);assert.equal(time,seconds)}
    if(v.won)solutions.push(f);
  }
  assert.deepEqual(solutions,[[180,180,60]]);
  for(const path of [[142,62,93,62,262,62,382,164],[142,87,220,87,262,62,382,164]]){
    const v=change(start,"gearChart",...path);
    assert(!v.won&&v.state.base[2]===2);
  }
}

{
  // At 1 m / 13 s the 40% bulb fits the battery budget but exceeds the
  // thermal limit. Neither the solid nor the diagram may show it glowing.
  const start=last.get("energy-forms"),solutions=[];
  assert.deepEqual(Array.from(start.state.base),[3,5,1]);
  assert(!start.won);
  for(const bulb of [0,1])for(let i=0;i<=40;i++)for(let j=0;j<=40;j++){
    const h=i/10,t=j/2,base=[h,t,bulb];
    const e=(5*i+(bulb?5:10)*j)/2,q=(i+(bulb?3:8)*j)/2;
    const ready=e<=100&&q<=40,lit=ready&&t>0;
    let v;
    const drawing=inspect(()=>{v=S.frame(start.spec,{base,prior:start.state.prior})});
    assert(v.reading.includes("E "+e+" J · Q "+q+" J"));
    assert.equal(v.reading.includes("✓"),v.won);
    const lamp=drawing.C.find(([x,y])=>x===235&&y===43);
    assert.equal(lamp[3]===tools.gold,lit);
    assert.equal(lamp[4]===tools.red,!ready);
    const model=B.build(start.spec.id,v);
    const filament=model.forms.find(f=>f.kind==="ball"&&f.at[0]===350&&f.r===9);
    assert.equal(filament.mat,lit?"sun":"steel");
    if(v.won)solutions.push(base);
  }
  assert.deepEqual(solutions,[[2,10,1]]);
  const hot=change(change(start,"hook",112,171),"lamp",370,84);
  assert(!hot.won&&hot.reading.includes("E 90 J · Q 44 J"));
  assert.equal(change(start,"bulb").state.base[2],0);
}

{
  const id="cavendish-balance",spec=S.labs.get(id);
  for(let i=0;i<6;i++){
    const {C}=sample(id,i),angle=K.cases.get(id).compute(i)*1e-6;
    const big=C.filter(a=>a[3]===tools.steel),small=C.filter(a=>a[3]===tools.mint);
    assert.equal(big.length,2);assert.equal(small.length,2);
    for(const [i,[x,y,r]] of big.entries()){
      const [u,v,t]=small[i];
      assert(Math.hypot(x-u,y-v)>r+t,"masses touch");
      close((80-v)/(u-159),Math.tan(angle));
    }
  }
  const start=S.frame(spec,spec.initial);
  for(const side of [start,change(start,"flip")]){
    const first=change(side,"log"),repeat=change(first,"log");
    assert(S.same(first.state,repeat.state));
    const pair=change(change(first,"flip"),"log");
    assert(pair.reading.includes("+9 / −5 μrad"));
    const beads=B.build(id,pair).forms.filter(f=>f.kind==="ball"&&f.r===3.6);
    assert.deepEqual(Array.from(beads,f=>f.mat),["glow","blue"]);
    const signal=change(pair,"zero",335,188);
    assert(signal.met&&!signal.won);
    const carry=change(signal,"@next");
    assert(carry.reading.includes("+9 / −5 μrad"));
    // 2L = 3 m, so a 7 μrad deflection needs a 21 μm half-width.
    // The live device lets students centre and size the slit independently.
    assert(!S.act(carry,["zero",267,188]),"legacy cursor is replay-only");
    for(let a=-12;a<=12;a++){
      const centred=change(carry,"tare",Math.round(240+13.5*a),188);
      assert(!centred.won,"centering alone cannot open the slit");
      for(let w=3;w<=36;w++){
        const adjusted=change(centred,"slot",452,170-4*w);
        assert.equal(adjusted.won,a===2&&w===21);
        assert.equal(adjusted.state.base[3],w);
      }
    }
  }
}

{
  const id="satellite-orbit",start=last.get(id),spec=start.spec,mu=398600;
  for(let i=0;i<5;i++){
    const {C,R}=sample(id,i),[x,y,r]=C[0];
    for(const [left,top,w,h] of R){
      const dx=Math.max(0,left-x,x-left-w),dy=Math.max(0,top-y,y-top-h);
      assert(Math.hypot(dx,dy)>r+1,"spacecraft intersects the planet");
    }
  }
  // Eccentricity signed relative to the burn point, with the arrival
  // speed calculated from energy conservation on the transfer orbit.
  const circ=r=>Math.sqrt(mu/r);
  function other(r,v){
    const e=(v/circ(r))**2-1;
    return r*(1+e)/(1-e);
  }
  function preview(v,flat,far,opposite){
    const solid=B.build(id,v).forms;
    const path=solid.find(f=>f.kind==="path"&&f.mat==="mint").points;
    const line=flat.P.find(a=>a[1]===tools.mint&&a[0].length>30)[0];
    for(const [points,cx,k] of [[line,119,.00555],[path,224,.006]]){
      const x=points.map(p=>(p[0]-cx)/k);
      close(Math.max(...x),far);close(-Math.min(...x),opposite);
    }
  }
  for(const final of [false,true]){
    const prior=final?start.state.prior:[];
    const r=final?other(7000,circ(7000)+prior[0][0]):7000;
    let solutions=0,overBudget=0;
    for(let i=0;i<=60;i++)for(let j=0;j<=60;j++){
      const p=final?(20+i)/200:(60+i)/100,q=final?(20+j)/200:(60+j)/100;
      const speed=circ(r)+p,far=other(r,speed);
      const arrival=Math.sqrt(speed**2+2*mu*(1/far-1/r))+q;
      const opposite=other(far,arrival);
      let v;
      const drawing=inspect(()=>{v=S.frame(spec,{prior,base:[p,q,1]})});
      const within=[far,opposite].every(x=>Math.abs(x-14000)<=100);
      const pass=final?within&&i+j<=40:Math.abs(far-12100)<=50&&Math.abs(arrival-circ(far))<.005;
      assert.equal(final?v.won:v.met,pass);
      if(pass)solutions++;
      if(final&&within&&i+j>40)overBudget++;
      if(pass||i%30===0&&j%30===0)preview(v,drawing,far,opposite);
    }
    assert.equal(solutions,final?10:1);
    if(final)assert.equal(overBudget,6);
  }
  const coast=change(change(start,"kick",311,85),"coast");
  assert(change(coast,"round",305,175).won);
  assert(!change(coast,"round",428,175).won);
  assert.equal(change(coast,"kick",308,85).state.base[2],0);
}
{
  // Equal contact forces vanish as soon as the skaters separate. In the
  // free-body diagram, tension and weight must use one scale as well.
  for(let i=0;i<4;i++){
    const {A}=sample("newton3",i,.37);
    assert.equal(A.length,2);
    close(A[0][2]-A[0][0],A[1][0]-A[1][2]);
    assert.equal(sample("newton3",i,.8).A.length,0);
  }
  for(let i=0;i<5;i++){
    const {A}=sample("vertical-circle",i);
    const force=c=>A.find(a=>a[4]===c);
    const T=force(tools.mint),mg=force(tools.gold);
    const tension=K.cases.get("vertical-circle").compute(i);
    close((T[1]-T[3])/(mg[3]-mg[1]),tension/(.2*9.8));
  }
}
console.log("Verified coupling, 27 shift paths, 3362 lift/lamp settings, torsion, 7442 burn pairs and force diagrams.");
