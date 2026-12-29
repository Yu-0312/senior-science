// Derive the valid settings independently from each physical constraint.
// Run with node tools/tests/em-transfer-test.js from the project root.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const ctx=vm.createContext({window:{}});
for(const name of ["engine","em"]){
  vm.runInContext(fs.readFileSync(path.join(root,"js/missions",name+".js"),"utf8"),ctx,{filename:name});
}
const lab=ctx.window.ProbeLab;
const tests={
  resistors(v,[c,ab,outer]){
    const [a,b]=[4,8,16].filter(n=>n!==c);
    const branch=ab?1/(1/a+1/b):a+b;
    const amps=outer?12/c+12/branch:12/(c+branch);
    return Math.abs(amps-[1.286,2.1,.643][v])<=.005;
  },
  "electrostatic-induction"(v,[q,r,sign]){
    // Many rods give 2 μC initially. Solve for q from the change in 1/q′.
    const later=[4/3,1.2,1.5][v];
    const amount=1/(1/later-.5);
    return Math.abs(q-amount)<1e-6&&r===3*q-6&&sign===[1,-1,-1][v];
  },
  "wire-resistivity"(v,[l]){
    const [source,before,after]=[[3,.3,.45],[4.5,.6,.4],[1.75,.25,.5]][v];
    return Math.abs(l/(source*(after/before)**2)-1)<=.01;
  },
  lorentz(v,[m,q,speed]){
    // Work in SI units using the atomic mass unit and elementary charge.
    const mass=m*1.66054e-27,charge=q*1.60218e-19;
    const omega=charge*.1/mass;
    const diameter=2*speed*1e6/omega,time=Math.PI*1e6/omega;
    return Math.abs(diameter/[37.31,37.31,49.75][v]-1)<=.01&&
      Math.abs(time/[.651,.488,1.302][v]-1)<=.01;
  },
  "compass-field"(v,[deg]){
    // Compare by a dot product, independent of angle wrapping.
    const [east,north]=[[20,-15],[-20,-20],[-15,20]][v];
    const rad=deg*Math.PI/180;
    return (east*Math.sin(rad)+north*Math.cos(rad))/Math.hypot(east,north)>=Math.cos(Math.PI/72);
  },
  "mutual-induction"(v,[end,ms]){
    const [volts,area]=[[-3,-60],[2,80],[-2,-100]][v];
    return ms===area/volts&&end===3-area/40;
  },
  "em-spectrum"(v,[MHz,mm]){
    const lambda=[100,60,40][v];
    return MHz*lambda===300000&&mm*[.5,.75,.25][v]===lambda;
  },
  spectroscopy(v,[a,b]){
    const [first,second]=[[689,477],[413,539],[443,729]][v];
    const middle=-.5-1240/first;
    // Both energies are chosen on a 0.1 eV scale.
    return Math.round(middle*10)===10*a&&Math.round((middle-1240/second)*10)===10*b;
  },
  "bohr-hydrogen"(v,[a,b]){
    if(!(6>a&&a>b&&b>1))return false;
    const levels=[6,a,b,1].map(n=>-13.6/n**2);
    const bands=levels.slice(1).map((E,i)=>levels[i]-E).sort((x,y)=>x-y);
    const [lo,hi,edge,count]=[[.8,11,1,0],[.4,12.5,1,2],[.1,13,.4,2]][v];
    return bands[0]>=lo&&bands[2]<=hi&&bands.filter(E=>E<edge).length===count;
  },
  "mass-energy"(v,[sign,min]){
    const [start,power,pg]=[[1.5,6,40],[2,5,100],[1,8,-8]][v];
    const required=pg*1e-15*(3e8)**2;
    return Math.abs(required-3600*start-sign*min*60*power)<1e-8;
  }
};
let combinations=0;
for(const [id,predict] of Object.entries(tests)){
  const m=lab.cases.get(id);
  assert.equal(m.scenarios.length,3);
  for(const [v,s] of m.scenarios.entries()){
    const all=s.axes.reduce((rows,a)=>rows.flatMap(row=>a.steps.map((_,k)=>row.concat(k))),[[]]);
    let solved=0;
    for(const plan of all){
      const values=lab.inputs(s,plan),expected=predict(v,values);
      const result=lab.testPlan(s,plan);
      assert.equal(result.ok,expected,id+" "+v+" "+values);
      if(result.ok)solved++;
      combinations++;
    }
    assert.equal(solved,1,id+" scenario "+v);
  }
}
// A correct diameter without the matching flight time must fail both ways.
const [a,b]=lab.cases.get("lorentz").scenarios;
for(const [s,good,bad] of [[a,[4,2,90],[3,2,120]],[b,[3,2,120],[4,2,90]]]){
  assert(s.judge(good)[0]);assert(!s.judge(bad)[0]);
  assert(!s.judge([good[0],good[1],40])[0],"correct time alone");
}
console.log("30 transfer scenarios · "+combinations+" settings verified with independent predictions");
