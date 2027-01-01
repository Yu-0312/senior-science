/* node tools/tests/consequence-identity-mech-test.js [--ja [module-folder]]
   A pointer can miss the apparatus. Exercise real calibrated examples, not
   answers embedded in a pointer handler. The four subject tests check the
   full solution sets independently of these interaction tests. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const base=path.resolve(__dirname,"../.."),source=path.join(base,"js/missions");
const w={PhysicsLab:{}},jp=process.argv.indexOf("--ja");
const modules=jp<0?source:path.resolve(process.argv[jp+1]||path.join(base,"ja/js/missions"));
function load(name,dir=source,context=w){
  new Function("window",fs.readFileSync(path.join(dir,name+".js"),"utf8"))(context);
}
for(const name of ["engine","catalog","mech","scene","inquiry","inquiry-view","consequence"])load(name);
const K=w.ProbeLab,B=K.inquiry,C=K.consequence;
const labels=[];
const tools={...K.art.tools,W:(_x,_y,text)=>labels.push(String(text))};
for(const name of ["consequence","pair","anchor","projection"])
  load(name+"-mech",modules,{ProbeLab:{inquiry:B,consequence:C,art:{tools}}});
const target=(g,a)=>g.tap?[g.x,g.y]:g.type==="rail"?g.points[a[g.indices[0]]]:
  g.points.find(pt=>g.indices.every((k,j)=>pt[2+j]===a[k])).slice(0,2);
let cases=0,misses=0,placed=0;
for(const [id] of K.catalog.slice(0,72)){
  const m=K.cases.get(id);
  for(let r=0;r<3;r++){
    const s=C.demo(m,r),{plan:p}=C.open(m,s),initial=B.start(p);
    const key=id+" / "+r,goal=p.example;
    let a=initial;
    for(let i=0;i<B.grips(p,a).length;i++){
      const grips=B.grips(p,a),g=grips[i];
      const from=[g.x,g.y];
      assert.equal(B.hit(grips,from,.5)?.grip.index,i,key+" obscured grip");
      if(!g.tap){
        // Check the held position, including an off-centre grasp. This
        // catches snapping an arbitrary out-of-frame release onto an end.
        for(const [x,y] of [[-90,120],[570,120],[240,-90],[240,330]]){
          assert.deepEqual(B.apply(p,a,g,[x,y],[g.x+5,g.y-2]),a,key+" out-of-range drop");
          misses++;
        }
      }
      if(g.indices.every(k=>goal[k]===a[k]))continue;
      const pts=target(g,goal);
      const newA=B.apply(p,a,g,[pts[0]+3,pts[1]-4],[g.x+3,g.y-4]);
      for(const k of g.indices)assert.equal(newA[k],goal[k],key+" displaced grip");
      a=newA;placed++;
    }
    assert.deepEqual(a,goal,key+" goal");
    const restored=K.restore(m,{...s,answer:a,done:true});
    assert(restored.done&&K.grade(m,restored)==="won",key+" completed proof");
    const edit=K.restore(m,{...s,answer:initial,tried:initial});
    assert(!edit.done&&K.grade(m,edit)==="apply",key+" unfinished proof");
    assert.deepEqual(edit.answer,initial);
    cases++;
  }
}
// The braking spring moves with its trigger. The house moves opposite
// its lifting weight. Both old two-axis answer arrays remain meaningful.
for(const id of ["newton2","conservative"]){
  const m=K.cases.get(id);
  for(let v=0;v<K.variants(m);v++)for(let r=0;r<3;r++){
    const {plan:p,c}=C.open(m,C.demo(m,r,v)),a=B.start(p);
    const [carrier,part]=B.grips(p,a);
    const q=B.apply(p,a,carrier,carrier.points.at(-1)),next=B.grips(p,q);
    assert.equal(q[1],a[1],id+" carriage reset the load");
    assert(Math.abs((next[1].x-part.x)-(next[0].x-carrier.x))<1e-8,id+" detached control");
    for(const g of [carrier,part])for(const pos of g.points){
      const result=B.apply(p,a,g,pos);
      if(p.judge(result).ok){
        assert(id==="conservative"&&c.sample===0,"single grip won "+id);
        for(let x=0;x<=p.axes[0].last;x++)assert(p.judge([x,result[1]]).ok,"frictionless degeneracy");
      }
    }
  }
}
// The speed pickup on the drive disc is independent of the exit
// direction. The sling, by contrast, is mounted on the launching arm.
const demoPlan=id=>{
  const m=K.cases.get(id);
  return C.open(m,C.demo(m,0)).plan;
};
for(const id of ["conveyor-friction","force-table"]){
  const p=demoPlan(id),initial=B.start(p);
  const [turn,attachment]=B.grips(p,initial);
  const other=B.apply(p,initial,turn,turn.points.at(-1)),newPart=B.grips(p,other)[1];
  assert.notDeepEqual(other,initial);
  assert.equal(initial[attachment.indices[0]],other[attachment.indices[0]]);
  if(id==="conveyor-friction")assert.deepEqual(attachment.points,newPart.points);
  else assert.notDeepEqual(attachment.points,newPart.points);
}
// The four jaw positions must preserve all combinations of both smaller
// banks, even though only a single moving plate now switches between them.
{
  const p=demoPlan("hookes-law"),a=B.start(p),[clip,latch]=B.grips(p,a);
  const outcomes=new Set();
  for(const pt of clip.points){
    const q=B.apply(p,a,clip,pt),b=B.apply(p,q,latch,[latch.x,latch.y]);
    assert.equal(q[3],a[3]);
    assert.deepEqual(b.slice(0,2),q.slice(0,2));
    for(const state of [q,b])outcomes.add(state[0]+2*state[1]+4*state[2]);
  }
  assert.equal(outcomes.size,8);
}
// The pin sits over a fixed horizontal offset. Its height is proportional
// to tan(theta), not theta. Raising the mount preserves the chosen slope.
{
  const p=demoPlan("potential");
  for(const i of [0,p.axes[0].last]){
    const [height,pin]=B.grips(p,[i,0]);
    const offsets=pin.points.map(([x,y],j)=>(height.y-y)/Math.tan((18+4*j)*Math.PI/180));
    assert.ok(offsets.every(d=>d>0&&Math.abs(d-offsets[0])<1e-9));
    assert.ok(pin.points.every(([x])=>x===pin.x));
  }
}
// Positions on the new fuel gauge traverse the same 63 quantities as
// the previous two-digit control, including every carry between groups.
{
  const p=demoPlan("multistage-rocket"),a=B.start(p),[tank]=B.grips(p,a);
  assert.equal(tank.points.length,63);
  const [x,y]=tank.points[0],spacing=tank.points[1][0]-x;
  for(let i=0;i<63;i++){
    const pos=[x+spacing*i,y];
    const q=B.apply(p,a,tank,pos);
    assert.deepEqual(q,[i%7,Math.floor(i/7),a[2]]);
    assert.equal(Number(p.axes[0].label(q[0])),i%7);
    assert.equal(Number(p.axes[1].label(q[1])),Math.floor(i/7));
  }
}
// A rejected setting may be just outside an inclusive limit. A glyph
// rounded onto the limit would contradict the instrument's own feedback.
// Check what the drawing and the spoken live text actually show.
const edge=[
  ["freefall",1,9.8,null,[3,0],"3.704"],
  ["projectile",0,null,[0,10],[29,26],"0.5696"],
  ["newton2",2,1,null,[22,19],"6.587"],
  ["pulley-system",0,null,[1,0],[0,14,4],"0.06999"],
  ["contact-pressure",0,null,[0,2],[4,9],"9.502"],
  ["recoil",0,10,null,[17,0],"0.9596"],
  ["ballistic-pendulum",0,null,[3,4,5],[0,24],"4.596"],
  ["conservative",2,1,null,[11,8],"28.567"],
  ["power-lab",0,null,[0,1],[24,19],"2.3999"],
  ["hydroelectric-power",0,null,[0,1],[6,68],"0.21004"]
];
for(const [id,r,sample,keys,a,expected] of edge){
  const m=K.cases.get(id),j=sample==null?0:m.zs.findIndex(q=>q.n===sample);
  const c=keys==null?C.open(m,C.demo(m,r,j)).c:B.context(m,0,keys);
  if(keys)Object.assign(c,{round:r,sample:null,anchor:m.kind==="P"||m.kind==="T"?null:c.rows[1]});
  const p=C.jobs.get(id).make(c);
  assert(!p.judge(a).ok,id+" boundary case accepted");
  labels.length=0;p.draw(a,1);
  assert(p.live(a).includes(expected),id+" rounded live value "+p.live(a));
  if(id!=="projectile")assert(labels.some(l=>l.includes(expected)),id+" rounded graph "+labels);
}
console.log("Mechanics interaction •",cases,"teacher states •",placed,"placements •",misses,
            "out-of-frame releases •",edge.length,"precision cases",jp<0?"":"• Japanese");
