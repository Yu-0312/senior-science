/* A blank sleeve is a hypothesis, not an extra observation. Run from
   the repository root with node tools/tests/threshold-sketch-test.js. */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");

const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","..","js","threshold","model.js"),"utf8"),ctx);
const P=ctx.window.ThresholdPhysics;
const {step,turnMap}=P;
const start=emitter=>P.create("dark",{emitter});
const observe=(s,t,lamp="blue")=>step(step(step(s,"setLamp",lamp),"setVoltage",t),"pulse");
const a=start("A"),b=start("B");
const restored=s=>P.restore(JSON.stringify(P.save(s)));
assert.equal(a.canSketch,true);
assert.equal(a.sketch,null);
assert.equal(turnMap({},0,0,80),null);
assert.equal(turnMap(P.create("twins"),0,0,80),null);
for(const bad of [-1,101,NaN,Infinity,undefined,0.5,{},false,null,"55"]){
  assert.equal(step(a,"sketchTurns",bad,0),a);
  assert.equal(step(a,"sketchTurns",0,bad),a);
  assert.equal(turnMap(a,bad,0,0),null);
  assert.equal(turnMap(a,0,bad,0),null);
  assert.equal(turnMap(a,0,0,bad),null);
}
assert.equal(turnMap(a,0,0,81),null);
let count=0;
for(let t=0;t<=80;t++){
  for(let i=0;i<=100;i++){
    const v=turnMap(a,i,100-i,t);
    assert.deepEqual(v,turnMap(b,i,100-i,t));
    for(const channel of v){
      assert(Object.isFrozen(channel));
      const p=channel.mark/100;
      const shouldLight=p>t/80;
      assert.equal(channel.signal,shouldLight);
      assert.equal(channel.conflict,null);
      assert.equal(channel.seen,t===80?false:null);
      assert.equal(channel.lower,null);
      assert.equal(channel.upper,100);
      count++;
    }
  }
}
for(const s of [a,b]){
  let r=step(s,"sketchTurns",100,0);
  assert.equal(r.shots.length,1);
  assert.equal(r.source,null);
  assert.equal(step(r,"sketchTurns",100,0),r);
  r=step(r,"sketchTurns",50,0);
  assert.equal(Object.isFrozen(r.sketch),true);
  assert.deepEqual(r.sketch,restored(r).sketch);
  assert.equal(turnMap(r,...r.sketch,40)[0].signal,false);
  assert.equal(turnMap(r,...r.sketch,39)[0].signal,true);
  const uv=observe(r,10,"ultraviolet");
  assert.equal(uv.canSketch,false);
  assert.equal(step(uv,"sketchTurns",10,10),uv);
  assert.deepEqual(turnMap(r,...r.sketch,10),turnMap(uv,...r.sketch,10));
  const bright=observe(uv,39,"bright");
  assert.deepEqual(turnMap(bright,...r.sketch,39),turnMap(r,...r.sketch,39));
  assert.equal(turnMap(restored(bright),...r.sketch,39)[0].seen,null);
  const known=observe(observe(bright,39),40);
  const result=turnMap(known,...known.sketch,39);
  const light=s===a?0:1;
  const close=P.positionRuler(known,result[light].name);
  assert.deepEqual([...close.readings].map(r=>r.number),[4,5]);
  assert.deepEqual([...close.readings].map(r=>r.bound),[48.75,50]);
  assert.equal(close.span,10);
  assert.equal(close.start,44);
  assert(Object.isFrozen(close.readings));
  assert.equal(P.positionRuler(known,"neutral"),null);
  assert.equal(P.positionRuler({},result[light].name),null);
  assert.equal(result[light].lower,48.75);
  assert.equal(result[light].upper,50);
  assert.equal(result[light].seen,true);
  assert.equal(result[1-light].lower,null);
  assert.equal(result[1-light].upper,48.75);
  assert.equal(result[1-light].seen,false);
  assert.equal(result[0].conflict,s===a?null:3);
  assert.equal(result[1].conflict,s===a?null:3);
  const disclosed=observe(known,0);
  const rows=turnMap(disclosed,...disclosed.sketch,0);
  assert.equal(rows[1-light].lower,null);
  assert.equal(rows[1-light].upper,0);
  const plate=P.positionRuler(disclosed,result[1-light].name);
  assert.equal(plate.readings.length,1);
  assert.equal(plate.readings[0].number,6);
  assert.equal(plate.readings[0].signal,false);
  assert.equal(plate.start,0);
  const opened=step(disclosed,"diagnose",s===a?"A":"B");
  assert(opened.opened);
  assert.equal(step(opened,"sketchTurns",49,0),opened);
  assert.deepEqual(restored(opened),opened);
  const changed=JSON.parse(JSON.stringify(P.save(opened)));
  changed.events.push(["sketchTurns",49,0]);
  assert.equal(P.restore(changed),null);
  const noSketch=observe(s,0);
  assert.equal(restored(noSketch).sketch,null);
  assert.equal(step(noSketch,"sketchTurns",40,0),noSketch);
  assert.equal(turnMap(noSketch,50,0,0)[light].lower,0);
}
console.log(count+" proposed readings, both sealed orientations, UV and 5× isolation, strict turns and frozen predictions");

// Evaluate the planning aid independently. Count possible ordered drawings
// directly in the four predicted reading bins. Equal marks are alternatives,
// never the frequency of an experiment outcome or knowledge of the plates.
const plan=P.planVoltage;
assert.equal(plan({},50,50,43),null);
assert.equal(plan(P.create("twins"),10,20,45),null);
for(const bad of [NaN,-1,101,"1",{},1.1,Infinity]){
  assert.equal(plan(a,bad,10,80),null);
  assert.equal(plan(a,0,bad,80),null);
  assert.equal(plan(a,null,0,bad),null);
  assert.equal(plan(a,null,0,0,bad),null);
}
function drawings(state){
  const one=key=>Array.from({length:101},(_,m)=>m).filter(m=>state.shots.every(row=>
    row.setting.lamp!=="blue" || (m/100>row.setting.ticks/80)===row[key]));
  const A=one("a"),B=one("b");
  return Array.from({length:81},(_,t)=>{
    const bins=[0,0,0,0];
    for(const m of A)for(const n of B)bins[(m/100>t/80?1:0)+(n/100>t/80?2:0)]++;
    const names=[A,B].map(arr=>[arr[0],arr.at(-1),arr.filter(x=>x/100>t/80).length,arr.filter(x=>x/100<=t/80).length]);
    const consistent=bins.reduce((h,x)=>h+x*x,0);
    return {names,consistent,splits:bins.filter(x=>x).length>1};
  });
}
for(const orientation of [a,b]){
  const uv=observe(orientation,19,"ultraviolet");
  const bright=observe(uv,39,"bright");
  const zero=observe(bright,0);
  const forty=observe(bright,40);
  const window=observe(forty,39);
  const exact=observe(window,0);
  for(const state of [orientation,bright,zero,forty,window,exact]){
    const allowed=drawings(state);
    const minimum=Math.min(...allowed.map(row=>row.consistent));
    const resolved=!allowed.some(row=>row.splits);
    assert.equal(resolved,state===exact);
    for(let t=0;t<=80;t++){
      const hold=(t+19)%81;
      const result=plan(state,81,null,t,hold);
      assert(Object.isFrozen(result)&&Object.isFrozen(result.rows[0]));
      const oracle=allowed[t];
      for(let i=0;i<2;i++){
        const r=result.rows[i];
        assert.deepEqual([r.lo,r.hi,r.on,r.off],oracle.names[i]);
      }
      assert.equal(result.measured,state.shots.some(r=>r.setting.lamp==="blue"&&r.setting.ticks===t));
      assert.equal(result.useful,oracle.splits);
      assert.equal(result.resolved,resolved);
      assert.equal(result.optimal,!resolved&&oracle.consistent===minimum);
      assert.equal(result.compared,Math.sign(allowed[hold].consistent-oracle.consistent));
      if(result.optimal || result.resolved)assert.equal(result.direction,0);
      if(result.direction>0)assert(allowed.slice(t+1).some(x=>x.consistent===minimum));
      if(result.direction<0)assert(allowed.slice(0,t).some(x=>x.consistent===minimum));
      if(result.measured)assert(!result.useful);
      if(state===orientation||state===bright)assert.deepEqual(result,plan(b,81,null,t,hold));
    }
  }
  const end=plan(exact,50,50,40);
  const row=end.rows.find(x=>x.hi!==0);
  assert.equal(row.lo,49);assert.equal(row.hi,50);
  assert.equal(plan(orientation,null,null,40).optimal,true);
  assert.equal(plan(orientation,null,null,40).compared,null);
}
console.log("972 comparisons against enumerated voltage outcomes, both tubes and all 81 settings");
