// Run from the site root. Recover tangential velocities from height and
// resolve the second spring impulse in fixed horizontal/vertical axes.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const load=n=>new Function("window",fs.readFileSync("js/missions/"+n+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])load(n);
let drawing;
for(const key of ["A","W"]){
  const art=w.ProbeLab.art.tools,paint=art[key];
  art[key]=(...args)=>{if(drawing)drawing[key].push(args);return paint(...args);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","wave-solids"])load(n);
const {studio:S,spatial:B}=w.ProbeLab,id="resonance",m=S.labs.get(id);
const first=m.initial,view=s=>S.frame(m,s),step=(s,...args)=>args.reduce((p,a)=>{
  const next=S.act(view(p),a);
  assert(next,"no control "+a);return next;
},s);
const close=(a,b)=>assert(Math.abs(a-b)<1e-9,a+" vs "+b);
const label=x=>String(+x.toFixed(3)),vec=(u,v)=>"("+label(u)+", "+label(v)+") m/s";
const launch=d=>["launch",240+75*d,129],next=["@next"];
const impulses=[-2,-1,1,2],heads=["back2","back1","ahead1","ahead2"];
const strike=(j,t)=>[heads[impulses.indexOf(j)],Math.round(240+136*Math.sin(t)),Math.round(25+136*Math.cos(t))];
const project=([x,y,z])=>[(x+.07*z)/480,(y+.18*z)/240,0,1];
function scene(s){
  drawing={A:[],W:[]};const v=view(s),p=drawing;drawing=null;
  const {parts,forms}=B.build(id,v);
  for(const c of v.controls.values())if(c.kind==="drag"){
    const part=parts.find(t=>t.key===c.key);assert(part);
    const [x,y]=B.guide(part,project,480,240).read(0,0).value;
    assert(Math.hypot(x-c.x,y-c.y)<1.1,"3D grip offset "+c.key);
    assert(S.same(step(s,[c.key,Math.round(x),Math.round(y)]),s),"changed at pickup "+c.key);
  }
  return {v,p,forms,parts};
}
const initial=scene(first);
assert(initial.v.reading.startsWith("0 / 2")&&!initial.v.met);
assert(initial.p.A.some(a=>a[0]===240&&a[1]===86&&a[2]>a[0]));
for(const bad of [["launch",0,129],["launch",315,70],["launch",240,129]])assert(S.same(first,step(first,bad)));
for(const a of [next,["kick",315,156],["strike",315,156],strike(1,0)])assert.equal(S.act(initial.v,a),null);
const stalled=step(first,launch(-2));
assert.equal(stalled.base[1],0);assert(!scene(stalled).v.met);
assert.equal(S.act(view(stalled),strike(1,0)),null);
assert(S.same(first,step(stalled,["again"])));
assert(S.same(step(stalled,launch(-1)),step(first,launch(-1))));
const winners=[];let reached=0,missed=0;
for(const d of [-1,1,2]){
  const s=step(first,launch(d)),{v,p}=scene(s),u=2+d,work=d*(2+u)/2;
  assert(v.reading.startsWith("1 / 2")&&v.reading.includes("+2 → +"+u+" m/s"));
  assert(v.reading.includes("-"+u+" m/s")&&v.reading.includes("ΣW/m = "+work+" J/kg"));
  // Witness cards preserve the before and after directions and leave
  // the second after-reading blank until contact.
  const marks=p.A.filter(a=>[59,421].includes(a[0])&&[60,100].includes(a[1]));
  assert.deepEqual(marks.map(a=>Math.sign(a[2]-a[0])),[1,1,-1]);
  assert(!v.met&&!v.controls.has("launch"));assert.equal(S.act(v,next),null);
  for(const bad of [[240,25],[0,0],[210,224],[15,160]])assert(S.same(s,step(s,["ahead1",...bad])));
  for(const j of impulses)for(let angle=-40;angle<=40;angle+=5){
    const t=angle*Math.PI/180,px=Math.sin(t),py=-Math.cos(t);
    // Height above the bottom from the radius vector. The tangent is
    // perpendicular to the radius, positive to the right at the bottom.
    const h=4*(1+py),tx=-py,ty=px,can=u*u/2>=10*h;
    const a=strike(j,t),trial=step(s,a),{v:q,forms,parts}=scene(trial),r=q.reading;
    const actual=S.swingReturn(d,j,angle);
    assert.deepEqual(trial.base.slice(3),[d,j,angle,1]);
    const mount=parts.find(p=>p.key===a[0]);
    close(mount.at[0],240+136*px);close(mount.at[1],25-136*py);
    const blade=forms.find(o=>o.kind==="beam"&&o.a[2]===88&&Math.abs((o.a[0]+o.b[0])/2-mount.at[0])<1e-8&&Math.abs((o.a[1]+o.b[1])/2-mount.at[1])<1e-8);
    assert(blade);
    close((blade.b[0]-blade.a[0])*px-(blade.b[1]-blade.a[1])*py,0);
    assert.equal(actual.hit,can);
    if(!can){
      missed++;assert.equal(trial.base[0],1);close(trial.base[1],u);close(trial.base[2],d);
      assert.equal(actual.after,null);assert.equal(actual.w2,null);
      assert(!q.met&&!r.includes("J₂/")&&r.includes("ΣJ/m = "+vec(d,0))&&r.includes("沒有碰到"));
      assert.equal(S.act(q,next),null);continue;
    }
    reached++;
    const w=-Math.sqrt(u*u-20*h),out=w+j;
    const jx=j*tx,jy=j*ty,total=work+j*(w+out)/2;
    const speed=Math.sqrt(4+2*total);
    assert.equal(trial.base[0],2);close(trial.base[1],out);close(trial.base[2],d+jx);
    close(actual.before,w);close(actual.after,out);close(actual.w1,work);close(actual.w2,total-work);close(actual.bottom,speed);
    close(actual.jx*px+actual.jy*py,0);close(actual.jx*tx+actual.jy*ty,j);
    close(actual.Jx,d+jx);close(actual.Jy,jy);
    assert(r.includes("J₂/m = "+vec(jx,jy))&&r.includes("ΣJ/m = "+vec(d+jx,jy)));
    assert(r.includes("ΣW/m = "+label(total)+" J/kg")&&r.includes("底部速率 "+label(speed)+" m/s"));
    assert.equal(q.met,angle===0&&Math.abs(d+j)===2&&total===0);
    if(angle)assert(r.includes("鉛直分量"));
    if(!q.met){assert.equal(S.act(q,next),null);continue;}
    winners.push([d,j,angle]);
    assert(!view(step(trial,strike(j,5*Math.PI/180))).met);
    assert(S.same(step(trial,["again"]),first));
    assert.equal(step(trial,next).base[1],2*d);
  }
}
assert.equal(reached,116);assert.equal(missed,88);assert.deepEqual(winners,[[-1,-1,0],[1,1,0]]);
const history=S.history(m,m.example),timeline=S.timeline(m);
assert.equal(history.length,5);
assert.equal(timeline.seek(m.evidence.first).index,1);
assert.equal(timeline.seek(m.evidence.second).index,2);
assert(view(history[1].state).reading.includes("ΣW/m = 2.5 J/kg"));
assert(view(history[2].state).reading.includes("-3 → -2 m/s"));
assert(view(history[2].state).reading.includes("ΣW/m = 0 J/kg"));
assert(view(history[4].state).won);
for(const suffix of ["","-0353","-1457","-1653"]){
  const proof=require("./fixtures/studio-20261230"+suffix+".json")[id];
  for(let i=1;i<=proof.length;i++){
    const save=S.load(m,JSON.stringify({actions:proof.slice(0,i),proof}));
    assert.deepEqual(save.proof,proof);assert.equal(save.steps.length,i+1);
    const v=view(save.steps.at(-1).state);
    assert.equal(v.archive.book.revision,"1629");assert.equal(v.won,i===proof.length);
    B.build(id,v);
    assert.equal(S.act(v,launch(1)),null);
  }
}
for(const proof of [[launch(1),["strike",315,156],next,m.example.at(-1)],[...m.example.slice(0,3),["kick",315,156],["kick",90,156],["kick",315,156]]]){
  assert.equal(S.load(m,JSON.stringify({proof})).proof,null);
}
console.log("Return swing, 116 contacts, 88 misses, two directions, one stalled launch, four earlier proof sets");
