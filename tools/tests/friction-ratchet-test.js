/* Rebuild the bench from actual student operations. Use the components
   of the weight for the reference, independently of the displayed ratios. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const load=name=>new Function("window",fs.readFileSync("js/missions/"+name+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])load(n);
let shapes;
for(const key of ["W","P","C"]){
  const T=w.ProbeLab.art.tools,draw=T[key];
  T[key]=(...args)=>{if(shapes)shapes[key].push(args);return draw(...args);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","mech-solids"])load(n);
const {studio:S,spatial:B}=w.ProbeLab,id="incline-friction-coefficient",spec=S.labs.get(id),initial=spec.initial;
const frame=state=>S.frame(spec,state),take=(s,...actions)=>actions.reduce((v,a)=>{
  const q=S.act(frame(v),a);
  assert(q,"missing "+a);return q;
},s);
const foot=d=>["foot",25+13*d,207],rack=(h,d)=>["rack",51+13*d,196-13*h];
const notch=["notch"],advance=["@next"],release=["pair"];
const close=(x,y)=>assert(Math.abs(x-y)<1e-8,x+" ≠ "+y);
const theta=(h,d)=>Math.atan2(h,d);
const slips=a=>Math.sin(a)>.58*Math.cos(a);
const ready=[];
assert(!frame(initial).met&&!frame(take(initial,notch)).met);
for(const cmd of [["rough"],["drop"],["lift",203,49]])assert.equal(S.act(frame(initial),cmd),null);
for(let d=8;d<=16;d++)for(let h=3;h<=8;h++){
  const a=theta(h,d),b=theta(h+1,d),lower=slips(a),higher=slips(b);
  const setup=take(initial,foot(d),rack(h,d)),trial=take(setup,notch);
  assert(S.same(setup,take(initial,rack(h,16),foot(d))));
  assert(!frame(setup).met&&!frame(setup).reading.includes("μ"));
  assert.equal(frame(trial).met,!lower&&higher);
  if(d===16||h===3)assert(!frame(trial).met,"neither adjustment works alone");
  for(const [state,angle,record]of [[setup,a,false],[trial,b,true]]){
    shapes={W:[],P:[],C:[]};
    const v=frame(state),{W,P,C}=shapes;shapes=null;
    const rig=B.build(id,v),plank=rig.forms.find(f=>f.kind==="beam"&&f.mat==="wood");
    if(record){
      assert.equal(v.reading.split("滑動").length-1,Number(lower)+Number(higher));
      assert.equal(v.reading.split("靜止").length-1,2-Number(lower)-Number(higher));
    }else assert(!v.reading.includes("滑動")&&!v.reading.includes("靜止"));
    const marks=W.filter(p=>p[0]===426).map(p=>p[2]);
    assert.deepEqual(marks,[lower,higher].map(q=>record?q?"↙":"✓":"—"));
    // The underside of the actual plank goes through both pivot and bearing.
    const [p,q]=P[0][0];
    close(p[0],25);close(p[1],196);
    close((p[1]-q[1])/(q[0]-p[0]),Math.tan(angle));
    const z=h+Number(record);
    assert(C.some(p=>p[0]===25+13*d&&p[1]===196-13*z));
    close(plank.a[0],41-4*Math.sin(angle));close(plank.a[1],200-4*Math.cos(angle));
    close((plank.a[1]-plank.b[1])/(plank.b[0]-plank.a[0]),Math.tan(angle));
    assert(rig.forms.some(f=>f.kind==="rod"&&f.a[0]===41+13*d&&f.a[1]===200-13*z));
    const wood=rig.forms.find(f=>f.kind==="box"&&f.mat==="blue");
    assert(wood);close(wood.roll,-angle);
    close(wood.at[0],41+(record&&higher?34:88)*Math.cos(angle)-22*Math.sin(angle));
    // A sliding trial uses a downward arrow; static trials get a check mark.
    for(const [j,slip]of [lower,higher].entries()){
      const y=77+49*j;
      const arrow=rig.forms.find(f=>f.kind==="rod"&&f.a[0]===432&&f.a[1]===y-10);
      const check=rig.forms.find(f=>f.kind==="path"&&f.points[0][0]===408&&f.points[0][1]===y);
      assert.equal(!!arrow,record&&slip);assert.equal(!!check,record&&!slip);
    }
    for(const [cmd,idx]of [[foot(d),d-8],[rack(h,d),h-3]]){
      const part=rig.parts.find(p=>p.key===cmd[0]);
      assert.deepEqual(part.points[idx].slice(0,3),part.at);
      assert.deepEqual(part.points[idx].slice(3),cmd.slice(1));
      assert(S.same(state,take(state,cmd)),"pickup must not clear a test");
      assert(S.same(state,take(state,[cmd[0],461,40])),"outside the apparatus");
    }
  }
  assert(S.same(trial,take(trial,notch)));
  for(const cmd of [foot(d===16?15:d+1),rack(h===8?7:h+1,d)]){
    const changed=take(trial,cmd);
    assert(!frame(changed).met&&!frame(changed).reading.includes("μ"));
  }
  if(lower){assert(frame(trial).reading.endsWith("μₛ < "+h+"/"+d));continue;}
  if(!higher){assert(frame(trial).reading.endsWith("μₛ ≥ "+(h+1)+"/"+d));continue;}
  assert(frame(trial).reading.endsWith(h+"/"+d+" ≤ μₛ < "+(h+1)+"/"+d));
  const fine=take(trial,advance);
  close(fine.base[1],180*a/Math.PI);close(fine.base[2],180*b/Math.PI);
  shapes={W:[],P:[],C:[]};
  const v=frame(fine),{C,P}=shapes;shapes=null;
  const rig=B.build(id,v);
  const [x,y]=C.find(p=>p[3]===w.ProbeLab.art.tools.blue);
  close((182-y)/(x-40),h/d);
  const diamond=P.find(p=>p[0].length===4&&p[3]===w.ProbeLab.art.tools.mint);
  const [m,n]=diamond[0][0],[q,r]=diamond[0][2];
  close((182-(n+r)/2)/((m+q)/2-40),(h+1)/d);
  for(const [shape,material,z]of [["ball","blue",h],["box","mint",h+1]]){
    const marker=rig.forms.find(o=>o.kind===shape&&o.mat===material);
    assert(marker);
    const [x,y]=marker.at;
    close((203-y)/(x-55),z/d);
  }
  ready.push([d,h,fine]);
}
assert.deepEqual(ready.map(([d,h])=>[d,h]),[[8,4],[9,5],[10,5],[11,6],[12,6],[13,7],[14,8],[15,8]]);
const pair=(a,f)=>{
  const t=a*Math.PI/180;
  return [["bank",Math.round(40+200*Math.cos(t)),Math.round(182-200*Math.sin(t))],
          ["force",Math.round(306+1.6*f),133],release];
};
// Each accepted pair must lead to the same current challenge for every
// coarse interval. A stronger measured limit must survive a weaker test.
let winners=0,transfers=0;
for(let a=5;a<=50;a++)for(let f=5;f<=95;f++){
  const t=a*Math.PI/180,r=Math.sin(t)/Math.cos(t),s=f/100;
  const expected=slips(t)!==(f>58)&&Math.abs(r-s)<=.025;
  const chosen=expected||[5,30,31,50].includes(a)&&[5,58,59,95].includes(f)?ready:[ready[0]];
  for(const [d,h,fine]of chosen){
    const moves=pair(a,f),v=take(fine,...moves.slice(0,2));
    assert.equal(v.base[0],a);assert.equal(v.base[4],f);assert(!frame(v).won);
    const result=frame(take(v,release));
    assert.equal(result.won,expected);
    const match=result.reading.match(/([0-9.]+) ≤ μₛ < ([0-9.]+)$/);assert(match);
    const low=Math.max(h/d,slips(t)?0:r,f>58?0:s),high=Math.min((h+1)/d,slips(t)?r:1,f>58?s:1);
    assert(+match[1]<=.58&&+match[2]>.58);
    assert(low-Number(match[1])<.001+1e-9&&low+1e-9>=Number(match[1]));
    assert(Number(match[2])-high<.001+1e-9&&high-1e-9<=Number(match[2]));
    transfers+=expected?1:0;
  }
  winners+=expected?1:0;
}
assert(winners>1&&transfers===winners*ready.length);
for(const [suffix,edition]of [["","0353"],["-0353","0353"],["-1457","1629"],["-1653","1629"]]){
  const actions=require("./fixtures/studio-20261230"+suffix+".json")[id];
  const {steps,proof}=S.load(spec,JSON.stringify({actions,proof:actions}));
  assert.deepEqual(proof,actions);
  for(const item of steps.slice(1))B.build(id,frame(item.state));
  assert(frame(steps[1].state).goal.includes("20°"));
  const end=frame(steps.at(-1).state);
  assert(end.won&&end.archive.book.revision===edition);
  if(edition==="0353"){
    const mixed=[...spec.example.slice(0,4),...actions.slice(4)];
    assert.equal(S.load(spec,JSON.stringify({actions:mixed,proof:mixed})).proof,null);
  }
}
const demo=S.history(spec,spec.example),nodes=S.timeline(spec);
assert.equal(nodes.seek(spec.evidence.first).index,6);assert.equal(nodes.seek(spec.evidence.second).index,7);
assert.equal(nodes.seek("7").index,7);
assert(frame(demo[6].state).reading.includes("30° · 5.9 N"));
assert(frame(demo[7].state).reading.endsWith("0.577 ≤ μₛ < 0.59"));
console.log("Inclined jack: 54 setups, 8 brackets, 4186 fine settings,",winners,"solutions,",transfers,"valid transfers and 4 old tapes");
