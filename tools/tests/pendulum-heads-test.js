/* #074. Verify phase and the correspondence between film, tickets and controls.
 * Run from the project root after copying the two updated mission sources. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),app={};
function load(name){
  Function("window",fs.readFileSync(path.resolve(root,"js/missions",name+".js"),"utf8"))(app);
}
for(const key of ["engine","catalog","scene","studio","spatial"])load(key);
const {studio:S,spatial:B,art:{tools:T}}=app.ProbeLab;
let segments;
T.L=(x,y,u,v,color,width)=>{if(segments&&x>=40&&u===x+25&&y>=190&&y<=218&&width>=3)segments.push([x,u,color]);};
load("wave-studio");load("focus-solids");
const id="pendulum",lab=S.labs.get(id),next=["@next"];
const at=s=>S.frame(lab,s);
function go(s,...ops){
  for(const op of ops){s=S.act(at(s),op);assert(s,"operation "+op)}
  return s;
}
const crossing=n=>n%2===1,pos=n=>-Math.cos(Math.PI*n/2);
const right=n=>crossing(n)&&pos(n+1)>pos(n-1);
const dial=d=>["gap",Math.round(75+48*Math.sin(d*Math.PI/4)),Math.round(87-48*Math.cos(d*Math.PI/4))];
const initial=S.history(lab,lab.example).at(-1).state;
assert(at(initial).won);
const prefixes=[
  lab.stages[0].example,
  [["wind",123,87,75,135,27,87],["stamp"],["wind",75,39,123,87],["stamp"]]
];
const counts={states:0,viaHalf:0,accepted:0,antiphase:0,long:0,archived:0};
for(const head of prefixes){
  const stop=go(lab.initial,...head);
  assert(at(stop).met);
  const origin=stop.base[2];
  const turn=["wind",...dial(2*(origin+1)).slice(1)];
  // The pendulum can continue after the second stamp. The film still
  // starts at that stamp, not at the most recent clock position.
  for(const prefix of [head,[...head,turn]]){
    const start=go(lab.initial,...prefix,next);
    assert.equal(start.prior[0][2],origin);
    assert.equal(start.base[0],origin+(prefix===head?0:1));
    const blank=at(start);
    assert(!blank.won&&!blank.controls.has("exposure"));
    const plate=B.build(id,{...blank,atlas:true});
    assert.deepEqual(plate.parts.map(q=>q.label),["擺錘","懸點","光電閘","清空票券","節拍輪"]);
    for(let d=1;d<=8;d++){
      const winding=go(start,dial(d));
      assert(!at(winding).won);
      for(let i=0;i<=8;i++){
        const reader=["reader",40+25*i,182],p=go(start,reader),expose=["exposure",40+25*(i+d),226],s=go(p,expose);
        assert.deepEqual(s,go(winding,reader));
        assert.deepEqual(s,go(p,dial(d)));
        const a=origin+i,b=a+d,both=crossing(a)&&crossing(b),same=both&&right(a)===right(b);
        // Comparing the half-period pair from a rightward crossing is remembered.
        assert.deepEqual(s.base,[origin+i+d,origin+i,origin+i+d,d,1,i,d===2&&right(a)?1:0]);
        // A one-period setting alone never wins. The half-period comparison comes first.
        const win=false;
        if(right(a)&&d===4){
          const proved=go(start,reader,dial(2),dial(4));
          assert(at(proved).won);assert.equal(proved.base[6],1);counts.viaHalf++;
          assert(!at(go(start,reader,dial(3),dial(4))).won);
        }
        segments=[];
        const v=at(s),highlight=segments;segments=null;
        assert.equal(v.won,win);
        assert.equal(v.reading.includes("同相"),same);
        assert.equal(v.reading.includes("反相"),both&&!same);
        if(right(a)&&d===6){assert(v.hint.includes("之間"));assert(!v.hint.includes("放大"))}
        if(both&&!right(a)&&d===4)assert(v.hint.includes("向左")&&v.hint.includes("間隔也對"));
        const model=B.build(id,v);
        assert(!model.parts.some(q=>q.label==="清空票券"));
        const expected=[];
        for(const [slot,color,mat] of [[i,T.gold,"sun"],[i+d,T.violet,"violet"]]){
          if(!crossing(origin+slot))continue;
          for(const l of [slot-1,slot])if(l>=0&&l<16)expected.push([40+25*l,65+25*l,color,mat]);
        }
        assert.deepEqual(highlight,expected.map(q=>q.slice(0,3)));
        const film=model.forms.filter(o=>o.kind==="rod"&&o.a[2]===79&&o.b[2]===79&&o.r>1);
        assert.deepEqual(film.map(o=>[o.a[0],o.b[0],o.mat]),expected.map(([x,y,,m])=>[x,y,m]));
        const log=[...prefix,next,reader,expose];
        const saved=S.load(lab,JSON.stringify({actions:log,proof:log}));
        assert.equal(!!saved.proof,win);assert.equal(saved.steps.length,log.length+1);
        assert(!S.act(v,["step"])&&!S.act(v,["stamp"]));
        // Archived step actions cannot turn a rejected pair into a pass.
        const archived=S.history(lab,[...log,["step"]]).at(-1).state;
        assert.equal(at(archived).won,win);
        counts.states++;if(win)counts.accepted++;
        if(both&&!same)counts.antiphase++;if(same&&d>4)counts.long++;
      }
    }
  }
}
for(const suffix of ["","-0353","-1457","-1653"]){
  const actions=JSON.parse(fs.readFileSync(path.join(root,"tools/tests/fixtures/studio-20261230"+suffix+".json"),"utf8"))[id];
  const log=S.load(lab,JSON.stringify({actions,proof:actions}));
  assert.deepEqual(log.proof,actions);
  assert.equal(log.steps.length,actions.length+1);
  const last=at(log.steps.at(-1).state);
  assert(last.archive&&last.won&&last.controls.has("clear"));
  assert(B.build(id,last).parts.some(p=>p.key==="clear"));
  counts.archived++;
}
assert.deepEqual(counts,{states:288,viaHalf:10,accepted:0,antiphase:40,long:20,archived:4});
console.log("Pendulum film",counts);
