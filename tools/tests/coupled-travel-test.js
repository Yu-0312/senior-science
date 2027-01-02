/* The metre records the entire span, not the amplitude. Use the actual
   first trial as the reference for both signs and every allowed release. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
function install(name){new Function("window",fs.readFileSync("js/missions/"+name+".js","utf8"))(w);}
for(const n of ["engine","scene","studio","spatial","mech-studio"])install(n);
const T=w.ProbeLab.art.tools;
let drawing;
for(const key of ["L","C","R"]){
  const draw=T[key];T[key]=(...args)=>{if(drawing)drawing[key].push(args);return draw(...args);};
}
for(const n of ["wave-studio","em-studio","instruments","wave-solids"])install(n);
const {studio:S,spatial:B}=w.ProbeLab,id="coupled-oscillators",lab=S.labs.get(id),initial=lab.initial;
const frame=s=>S.frame(lab,s),build=s=>B.build(id,frame(s));
const take=(s,...log)=>log.reduce((p,a)=>{
  const q=S.act(frame(p),a);assert(q,a+" unavailable");return q;
},s);
const at=(s,t=0)=>{
  drawing={L:[],C:[],R:[]};S.frame(lab,s,null,t);
  const result=drawing;drawing=null;return result;
};
const release=["release"],advance=["@next"],tow=x=>["tow",150+10*x,109];
const stops=(x,y)=>[["clampL",150+10*x,52],["clampR",330+10*y,52]];
const full=s=>at(s).L.filter(([x,y,r,t])=>y===182&&y===t).map(([x,y,r])=>r-x);
const dots=(s,t)=>at(s,t).C.filter(([x,y,r])=>y===182&&r===5).map(([x])=>x);
const close=(x,y)=>assert(Math.abs(x-y)<1e-8,x+" != "+y);
const compare=s=>{
  const lines=at(s).L.filter(([a,b,c,d])=>b===192&&d===203).map(([x])=>x);
  const posts=build(s).forms.filter(o=>o.kind==="box"&&o.at[1]===192&&o.h===9).map(o=>o.at[0]);
  assert.deepEqual(lines,posts);return lines;
};
assert.equal(S.act(frame(initial),["lever",180,109]),null);
assert.deepEqual(full(initial),[]);
assert.deepEqual(compare(initial),[]);
let tried=0,solutions=0;
for(const direction of [-1,1])for(let d=1;d<=5;d++){
  const x=direction*d,setup=take(initial,tow(x)),measured=take(setup,release);
  assert.deepEqual(full(setup),[]);
  assert.deepEqual(full(measured),[16*d,0]);
  assert.equal(frame(measured).met,d<=3);
  const anti=take(measured,["gear"],release);
  assert.deepEqual(full(anti),[0,32*d]);
  assert(!frame(anti).met);
  assert.deepEqual(dots(anti,0),[126,354-16*x]);
  close(dots(anti,.25)[1],354+16*x);
  if(d>3)continue;
  const manual=take(measured,advance);
  const memory=[126-8*d,126+8*d];
  assert.deepEqual(compare(manual),memory);
  assert(!frame(manual).controls.has("gear")&&!frame(manual).legacyControls.has("gear"));
  for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
    const u=i/2,v=j/2,pair=take(manual,...stops(u,v));
    const cm=(u+v)/2,stretch=v-u;
    assert(!frame(pair).won);
    const valid=u+v===0&&Math.abs(u-v)===3*d;
    if(!i&&!j){assert.equal(S.act(frame(pair),release),null);continue;}
    const trial=take(pair,release);
    assert.equal(frame(trial).won,false);
    assert.equal(frame(take(trial,["confirm"])).won,valid);
    assert.deepEqual(full(trial),[16*Math.abs(cm),16*Math.abs(stretch)]);
    tried++;solutions+=+valid;
    if(valid||i===-5&&j===5){
      const delta=8*d;
      assert.deepEqual(compare(trial),[...memory,...[-3,-1,1,3].map(n=>354+n*delta)]);
      assert.deepEqual(compare(pair),memory,"no three-span template without a release");
      const rig=build(pair);
      assert.deepEqual(rig.parts.find(p=>p.key==="clampL").at,[150+10*u,83,-28]);
      assert.deepEqual(rig.parts.find(p=>p.key==="clampR").at,[330+10*v,83,-28]);
      assert(!rig.forms.some(q=>q.kind==="box"&&q.at[1]===177&&q.h===4));
      for(const t of [0,.125,.25,.375,.5]){
        const [left,right]=dots(trial,t);
        close(left,126+8*cm*Math.cos(2*Math.PI*t));close(right,354+8*stretch*Math.cos(4*Math.PI*t));
      }
    }
  }
}
assert.equal(tried,2640);assert.equal(solutions,12);
const legacy=require("./fixtures/studio-20261230-0353.json")[id],modern=require("./fixtures/studio-20261230-1653.json")[id];
for(const [commands,revision] of [[legacy,"0353"],[modern,null],[[...legacy.slice(0,3),...modern.slice(3)],"1629"]]){
  const {steps,proof}=S.load(lab,JSON.stringify({actions:commands,proof:commands}));
  assert.deepEqual(proof,commands);
  const v=frame(steps.at(-1).state);
  assert.equal(v.archive?.book.revision??null,revision);
  assert(v.won);
  if(revision==="0353"){
    assert(v.goal.includes("8 cm")&&v.reading.includes("16 cm")&&!v.goal.includes("3 倍"));
    const old=steps[3].state;
    assert(build(old).parts.some(p=>p.key==="lever")&&build(old).parts.some(p=>p.key==="gear"));
    assert(frame(take(old,...legacy.slice(3))).won);
  }else assert(v.goal.includes("3 倍")&&v.reading.includes("18 cm"));
}
const hybrid=[...modern.slice(0,3),...legacy.slice(3)];
assert.equal(S.load(lab,JSON.stringify({actions:hybrid,proof:hybrid})).proof,null,"no switching verdict after a current measurement");
const nodes=S.timeline(lab),lesson=S.history(lab,lab.example);
for(const [token,n,widths] of [["chapter-1-end",2,[48,0]],["chapter-2-end",7,[0,144]]]){
  assert.equal(nodes.seek(token).index,n);
  assert.equal(nodes.seek(String(n)).index,n);
  assert.deepEqual(full(lesson[n].state),widths);
}
console.log("coupled carts: 2640 releases, 12 solutions, two linkage settings, two lesson nodes and three recording paths");
