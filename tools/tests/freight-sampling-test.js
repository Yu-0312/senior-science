/* Compare a photo triggered by two moving lifts against the independent
   time history. Equal power at two times is not evidence of equal timing. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const load=n=>new Function("window",fs.readFileSync("js/missions/"+n+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])load(n);
let shapes;
for(const key of ["W","R","L"]){
  const T=w.ProbeLab.art.tools,draw=T[key];
  T[key]=(...args)=>{if(shapes)shapes[key].push(args);return draw(...args);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","mech-solids"])load(n);
const {studio:S,spatial:B}=w.ProbeLab,id="power-lab",spec=S.labs.get(id),initial=spec.initial;
const frame=s=>S.frame(spec,s),take=(s,...actions)=>actions.reduce((v,a)=>{
  const q=S.act(frame(v),a);assert(q,"absent "+a);return q;
},s);
const relay=d=>["relay",331,178-26*d];
const tip=h=>[37+Math.sqrt(77*77-26*26*(h-2)**2),178-26*h];
const shutter=h=>["shutter",...tip(h).map(Math.round)];
const dispatch=["dispatch"],advance=["@next"];
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+" ≠ "+y);
const times=[],answers=[];
for(const old of [["large",125,125],["small",165,65],["sample",225,23],["probe",305,23]]){
  assert.equal(S.act(frame(initial),old),null);
}
for(let D=0;D<=4;D++)for(let i=0;i<=8;i++){
  const h=i/2,start=D/2,photo=start+h/2,deadline=start+2;
  const active=t=>(t>=start&&t<deadline?1.96:0)+(t<2?2.94:0);
  const heavy=Math.min(2*photo,4),light=2*(photo-start);
  const peak=Math.max(active(0),active(start));
  const moment=photo===(start+2)/2&&start>0&&start<2;
  const ready=take(initial,relay(D),shutter(h)),trial=take(ready,dispatch);
  assert(S.same(ready,take(initial,shutter(h),relay(D))));
  assert(S.same(trial,take(trial,dispatch)));
  for(const [s,recorded]of [[ready,false],[trial,true]]){
    const calc=S.freightPulse(s.base);
    shapes={W:[],R:[],L:[]};
    const v=frame(s),draw=shapes,rig=B.build(id,v);shapes=null;
    near(calc.start,start);near(calc.time,photo);near(calc.deadline,deadline);
    assert.equal(v.met,recorded&&moment);
    if(recorded){
      near(calc.power,active(photo));near(calc.peak,peak);near(calc.energy,2*1.96+2*2.94);
      assert(v.reading.includes("P("+photo+" s) = "+Number(active(photo).toFixed(2))+" kW"));
      assert(v.reading.includes("Pmax = "+Number(peak.toFixed(2))+" kW"));
      assert(v.reading.includes("9.8 kJ")&&v.reading.endsWith(deadline+" s"));
      if(D===0)assert(v.reading.includes("同時起運"));
      else if(D===4)assert(v.reading.includes("未重疊"));
      else{
        assert(v.reading.includes("還差 "+(4-heavy)+" m")&&v.reading.includes("已升 "+light+" m"));
        const middle=(start+2)/2;
        assert(v.reading.includes(photo===middle?"重疊中點":photo<middle?"取樣太早":"取樣太晚"));
      }
    }else{
      assert.equal(calc.power,null);assert.equal(calc.peak,null);
      assert(!v.reading.includes("kW")&&!v.reading.includes("kJ"));
      assert(draw.W.some(p=>p[2]==="— kW"));
    }
    const probe=rig.parts.find(p=>p.key==="shutter"),release=rig.parts.find(p=>p.key==="relay");
    const [x,y]=tip(h);
    near(probe.at[0],x);near(probe.at[1],y+16);
    assert.deepEqual(probe.points[i].slice(0,3),probe.at);
    assert.deepEqual(probe.points[i].slice(3),tip(h));
    assert.deepEqual(release.points[D].slice(0,3),release.at);
    assert.deepEqual(release.points[D].slice(3),relay(D).slice(1));
    for(const [j,z]of [heavy,light].entries()){
      const height=recorded?z:0,x=j?155:389;
      near(calc.heights[j],height);
      const plate=draw.R.find(t=>t[2]===(j?110:101)&&t[3]===6);
      assert(plate&&plate[0]<x&&plate[0]+plate[2]>x);
      near(plate[1],178-height*26);
      const shelf=rig.forms.find(o=>o.kind==="box"&&o.w===(j?115:104)&&o.d===46);
      near(shelf.at[1]-shelf.h/2,194-height*26);
      assert(shelf.at[0]-shelf.w/2<=x&&shelf.at[0]+shelf.w/2>=x);
      if(j)assert(shelf.at[0]-shelf.w/2<=probe.at[0],"sensor must see the lip of the light car");
      else assert(shelf.at[0]-shelf.w/2<=release.at[0],"relay must see the heavy car");
    }
    for(const cmd of [relay(D),shutter(h),["shutter",37,126],["relay",14,87]])assert(S.same(s,take(s,cmd)));
  }
  for(const cmd of [relay(D?D-1:1),shutter(h?h-.5:.5)]){
    const changed=take(trial,cmd);
    assert(!frame(changed).met&&!frame(changed).reading.includes("kW"));
  }
  if(!moment){
    assert.equal(S.act(frame(trial),advance),null);
    continue;
  }
  times.push([D,h,start,photo,deadline]);
  const v=take(trial,advance);
  assert.equal(v.base[4],deadline);
  for(let j=15;j<=55;j++)for(let q=40;q<=70;q++){
    const m=take(v,["motor",262+5*(j-15),189],["differential",38+6*(q-40),189]);
    const light=3920/(j*(100-q)),heavy=5880/(j*q);
    const lowerBound=Math.ceil(98/deadline);
    const ok=light<=deadline+1e-9&&heavy<=deadline+1e-9&&j===lowerBound;
    assert.equal(frame(m).won,ok);
    if(ok)answers.push([deadline,j,q]);
  }
}
assert.deepEqual(times,[[1,1.5,.5,1.25,2.5],[2,1,1,1.5,3],[3,.5,1.5,1.75,3.5]]);
assert.deepEqual(answers,[[2.5,40,59],[2.5,40,60],[3,33,60],[3.5,28,60]]);
for(const [suffix,edition]of [["","1457"],["-0353","1457"],["-1457","1457"],["-1653","1629"]]){
  const actions=require("./fixtures/studio-20261230"+suffix+".json")[id];
  const {steps,proof}=S.load(spec,JSON.stringify({actions,proof:actions}));
  assert.deepEqual(proof,actions);
  for(const item of steps.slice(1))B.build(id,frame(item.state));
  const end=frame(steps.at(-1).state);
  assert(end.won&&end.archive.book.revision===edition);
  assert(frame(steps[1].state).controls.has("small"));
  if(edition==="1457"){
    const mixed=[...spec.example.slice(0,4),...actions.slice(4)];
    assert.equal(S.load(spec,JSON.stringify({actions:mixed,proof:mixed})).proof,null);
  }
}
const lesson=S.history(spec,spec.example),nodes=S.timeline(spec);
assert.equal(nodes.seek(spec.evidence.first).index,4);assert.equal(nodes.seek(spec.evidence.second).index,5);
assert.equal(nodes.seek("6").index,6);
assert(frame(lesson[4].state).reading.startsWith("5 kW · 50 / 50 %"));
assert(frame(lesson[5].state).reading.startsWith("4 kW · 50 / 50 %"));
assert(frame(lesson[6].state).won&&!frame(lesson[6].state).archive);
console.log("Freight: 45 photographed timings, 3 overlap intervals, 3813 dispatch pairs, 4 answers and 4 old tapes");
