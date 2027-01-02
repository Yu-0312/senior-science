/* A record is never a score. Reproduce the decisions with public actions,
   check old classroom records, and independently measure the resulting rigs.
   Run from the site root: node tools/tests/workshop-exchanges-test.js */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","scene","studio","spatial","wave-studio","wave-solids","focus-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+f+".js","utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const previous=require("./fixtures/studio-20261230-1457.json");
const {abs,max,hypot,PI,sqrt,cos,sin}=Math;
let trials=0,calibrations=0,experiments=0;
const eq=(x,y,eps=1e-7)=>{
  calibrations++;
  assert(Number.isFinite(x)&&abs(x-y)<=eps,x+" ≠ "+y);
};
const area=polygon=>abs(polygon.reduce((s,[x,y],i)=>{
  const [u,v]=polygon[(i+1)%polygon.length];
  return s+(x*v-y*u)/2;
},0));
function check(id,probe){
  experiments++;
  const spec=S.labs.get(id),frame=state=>S.frame(spec,state);
  const build=state=>B.build(id,frame(state));
  const pages=S.history(spec,spec.example),at=j=>pages[j].state;
  const start=spec.initial;
  const take=(s,...actions)=>actions.reduce((state,a)=>{
    const next=S.act(frame(state),a);
    assert(next,id+" "+a);trials++;
    return next;
  },s);
  const solved=s=>frame(s).won;
  assert.equal(pages.length,spec.example.length+1,id);
  for(const commands of [spec.example,previous[id]]){
    const raw=JSON.stringify({actions:commands,proof:commands}),saved=S.load(spec,raw);
    assert.equal(saved.steps.length,commands.length+1,id+" missing steps");
    assert.equal(JSON.stringify(saved.proof),JSON.stringify(commands));
    assert(solved(saved.steps.at(-1).state));
  }
  for(const {state} of pages){
    const model=build(state);
    for(const c of frame(state).controls.values())if(c.key!=="@next"&&c.apply)
      assert(model.parts.some(p=>p.key===c.key&&(c.kind!=="drag"||p.kind)),id+" unbound "+c.key);
  }
  probe({spec,start,at,take,frame,build,solved});
}
check("spring-scale-buoyancy",({start,at,take,frame,build,solved})=>{
  assert.equal(S.act(frame(at(1)),["water"]),null);
  const half=at(3),full=at(4),raised=at(5),pour=at(6);
  eq(half.base[2],20);eq(half.base[5],20);
  assert(!frame(half).controls.has("tilt"));
  assert(!solved(take(full,["weigh"])),"the deepest point is not the final target");
  assert(!solved(take(raised,["weigh"])),"a rising body does not return water to the tank");
  eq(raised.base[2],40);
  const [d]=raised.base;
  eq(184*(d-20)-66*40,118*30);
  assert.equal(raised.base[2],raised.base[5]);
  eq(pour.base[4],30);eq(pour.base[5],30);
  const correct=take(pour,["weigh"]);
  assert(solved(correct));assert(!solved(take(correct,["block",133,185],["weigh"])));
  assert(!solved(take(pour,["tilt",405,155],["tilt",434,105],["weigh"])),"discarded water stays out");
  assert(solved(take(full,["tilt",426,134],["block",133,107],["weigh"])),"order of the two independent adjustments");
  // Water plus runoff equals total overflow. The geometry is checked on
  // every angle on both the outward and the return stroke.
  for(let a=0;a<=60;a+=5){
    const tilt=a=>["tilt",Math.round(376+58*cos(a*PI/180)),Math.round(105+58*sin(a*PI/180))];
    const s=take(full,tilt(a));
    for(let b=0;b<=a;b+=5){
      const back=take(s,tilt(b)),forms=build(back).forms;
      const jug=forms.find(f=>f.kind==="prism"&&f.mat==="water");
      const catchment=forms.find(f=>f.kind==="box"&&f.mat==="water"&&f.w===68);
      const total=area(jug.xy)*jug.d;
      eq(total,s.base[5]*66*95,.0001);
      eq(total+(catchment?catchment.w*catchment.d*catchment.h:0),40*66*95,.0001);
      const top=Math.min(...jug.xy.map(p=>p[1]));
      assert.equal(jug.xy.filter(p=>abs(p[1]-top)<1e-7).length,2);
    }
  }
});
check("heat-engine-principle",({at,take,frame,build,solved})=>{
  const raised=at(3);
  for(const key of ["stop","bath","sink","run"])assert(!frame(raised).controls.has(key));
  const set=(T,Tc,i,j)=>take(raised,["give",44+16*i,Math.round(208-.36*T)],
    ["draw",44+16*j,Math.round(208-.36*Tc)]);
  assert(!solved(set(400,270,9,10)),"matching heat amounts without a closed cycle");
  assert(solved(take(raised,["draw",204,111],["give",204,78])),"order-independent second solution");
  let solutions=0,blocked=0,transfer=0;
  for(let T=360;T<=500;T+=20)for(let Tc=180;Tc<=300;Tc+=30)for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
    const result=set(T,Tc,i,j),w=(T*i-Tc*j)/30;
    const feasible=i===j&&i>0&&w<=40;
    const expected=feasible&&T*i===3600&&Tc*j===2700;
    assert.equal(solved(result),expected);
    solutions+=+expected;
    if(i!==j&&i!==9)continue;
    const {forms}=build(result);
    const load=forms.find(x=>x.kind==="rod"&&x.r===21&&x.a[0]===396);
    const work=20*((load.a[1]+load.b[1])/2-119)/36;
    eq(work,feasible?w:0);
    const band=forms.find(f=>f.kind==="box"&&f.at[2]===16&&f.mat==="brass");
    if(feasible){eq(band.w*band.h/(16*.36*30),w);transfer++;}
    else{assert(!band);blocked++;}
  }
  assert.equal(solutions,2);assert(blocked>0&&transfer>0);
});
check("seismic-waves",({spec,at,start,take,frame,build,solved})=>{
  const tape=S.history(spec,[["sweep",289,153],["sweep",358,153]]);
  assert.equal(tape.length,3);
  assert(!frame(tape[1].state).met);
  assert(frame(tape[2].state).met,"the archived tape still accepts segmented motion");
  assert.equal(S.act(frame(start),["sweep",358,153]),null);
  const first=take(start,["seismograph",343,153]);
  assert(!frame(first).met);
  const all=take(first,["seismograph",443,153]);
  assert(!frame(all).met,"sweeping alone cannot identify the maximum");
  assert(frame(take(all,["seismograph",243,24])).met,"a segmented return stroke can pin the peak");
  assert.equal(S.act(frame(start),["shaker",273,153]),null);
  const previous=at(2),braced=at(3);
  assert(!frame(take(previous,["brace",165,120])).met,"unconnected brace");
  assert(!frame(take(braced,["loss",443,153])).met,"largest gain drop is not at 2 Hz");
  const base=at(5),sleeve=at(6);
  assert(!solved(sleeve));
  const adjust=(s,k)=>take(s,["snub",Math.round(156-116/(k/20)**2),19]);
  assert(!solved(adjust(sleeve,28)),"floor is safe but slider would exceed its travel");
  for(const j of [29,30,31]){
    const ok=take(adjust(base,j),["braceHeight",51,137]);
    assert(!solved(ok),"tuning alone is not a diagnosis");
    assert(!solved(take(ok,["inspect",293,64])),"the peak of the slab differs from the slider's");
    assert(solved(take(ok,["inspect",343,62])));
  }
  let solutions=0;
  for(const f of [1,1.125,1.3,1.5,1.72,2])for(let j=20;j<=40;j++){
    const state=adjust(take(base,["braceHeight",51,Math.round(52+135/f**(2/3))]),j);
    eq(state.base[0],f);eq(state.base[5],j);
    let valid=true;
    const readings=[];
    for(let m=4;m<=8;m++){
      const t=j/20,v=m/4,w=v*v;
      const {roof:r,travel:l,phase:p}=S.quakePair(f,t,v);
      // Reinsert the measured amplitudes and phase lag into the complex
      // force balance. The common input must have unit magnitude.
      const a=l*cos(p),b=l*sin(p);
      const x=(f*f-w)*r-.25*(t*t*a-.24*t*v*b),y=.52*f*v*r-.25*(t*t*b+.24*t*v*a);
      eq(hypot(x,y),w);
      eq(-w*r+(t*t-w)*a-.24*t*v*b,x);eq((t*t-w)*b+.24*t*v*a,y);
      valid=valid&&r<1.2&&l<=4.5;readings.push([r,l]);
      const forms=build(take(state,["inspect",243+50*(m-4),153])).forms;
      const slab=forms.find(o=>o.kind==="box"&&o.w===181);
      const car=forms.find(o=>o.kind==="box"&&o.w===20&&o.d===33);
      eq(slab.at[0]-145,2.5*r);eq(car.at[0]-slab.at[0]-51,2.5*a);
    }
    assert(!solved(state));
    const extreme=max(...readings.map(a=>a[1]));
    for(const [i,pair]of readings.entries())for(const [k,x]of pair.entries()){
      const y=Math.round(133-111*Math.log1p(x)/Math.log(14));
      const marked=take(state,["inspect",243+50*i,y]);
      const grip=build(marked).parts.find(p=>p.key==="inspect");
      eq(grip.at[0],286+30*i);eq(grip.at[1],142+105*(y-133)/111);
      assert.equal(solved(marked),valid&&k===1&&x===extreme);
    }
    solutions+=+valid;
  }
  assert.equal(solutions,3);
});
check("lens",({at,take,build,frame,solved})=>{
  const stage=at(3);
  assert.deepEqual(Array.from(take(stage,["reverse",211,183]).base),Array.from(stage.base),"do not change seats halfway");
  assert.equal(S.act(frame(stage),["card",130,180]),null);
  assert.equal(S.act(frame(stage),["screen",355,193]),null);
  assert(solved(take(stage,["blade",205,110],["type",365,54],["reverse",280,183])));
  assert(!solved(take(at(6),["reverse",55,183])));
  let valid=0;
  for(const seat of [stage,at(4)])for(let j=0;j<8;j++)for(let h=-6;h<=6;h++){
    const a=j*PI/4;
    const s=take(seat,["type",397+Math.round(32*cos(a)),54+Math.round(32*sin(a))],["blade",205,110+10*h]);
    const [p,q,t,k]=s.base;eq(t,45*j);eq(k,h);
    const {light,signal}=S.exposedPupil(k);
    eq(light+S.exposedPupil(-k).light,1);
    const {forms}=build(s),image=forms.filter(o=>o.kind==="path"&&o.mat===signal);
    assert.equal(image.length,k===6?0:2,"both sides of the ground-glass screen");
    const rays=forms.filter(o=>o.kind==="path"&&o.points.length===3&&o.points[1][0]===284);
    assert.equal(!!rays.length,k<6);
    for(const ray of rays){
      const [source,middle,end]=ray.points;
      eq(abs(source[0]-284),8*p);eq(abs(end[0]-284),8*q);
      assert(middle[1]>110+10*k);
      for(const d of [1,2]){
        const origin=d===1?110:0;
        eq((source[d]-origin)*q,-(end[d]-origin)*p);
        eq(end[d],image[0].points[1][d]);
        eq((end[d]-middle[d])/q-(middle[d]-source[d])/p,-(middle[d]-origin)/10);
      }
    }
    if(k===0){eq(light,.5);assert.equal(rays.length,3);}
    assert.equal(solved(s),p===15&&j===4&&h===0);valid+=+solved(s);
  }
  assert.equal(valid,1);
});
check("double-slit",({start,at,frame,build,take,solved})=>{
  const dark=at(5),measure=(s,l,r)=>take(s,["roller",l,207,l,124,r,124,r,207]);
  assert(!solved(start));assert(!frame(dark).controls.has("print"));
  assert.equal(build(dark).forms.filter(f=>f.kind==="lightStrip").length,2);
  const reversed=measure(dark,188,128);assert(solved(reversed));
  const raised=take(dark,["roller",128,207],["roller",128,124]);
  const middle=take(raised,["roller",168,124],["roller",188,124]);
  assert(!solved(middle));assert(solved(take(middle,["roller",188,207])));
  const wide=measure(dark,128,308);
  assert(!solved(wide),"three bright bands, but both edges dark and the middle bright");
  assert(!solved(measure(dark,188,248)),"not the band nearest 0");
  assert(!solved(take(raised,["roller",218,124,188,124,188,207])),"overrun is recorded even on reversal");
  assert(!solved(take(dark,["roller",128,207,188,207])),"the lower rail is not in contact");
  assert(solved(measure(wide,128,188)),"repeat an incorrect exposure");
  let matches=0;
  for(let i=-8;i<=28;i++)for(let j=-8;j<=28;j++){
    const one=measure(dark,138+i*10,138+j*10),[pitch,l,,,cursor,down]=one.base;
    eq(pitch,abs(i-j)/4);eq(l,Math.min(i,j)/2);eq(cursor,j/2);eq(down,0);
    const I=x=>cos(PI*(x/2-1)/3)**2;
    const good=I(i)<1e-9&&I(j)<1e-9&&abs(i-j)===6&&abs(i+j)<6;
    assert.equal(solved(one),good);matches+=+good;
  }
  assert.equal(matches,2);
});
// A 320 px-wide browser can quantize each coordinate to a CSS pixel.
{
  const lab=S.labs.get("gas-laws"),view=S.frame(lab,lab.initial);
  const c=view.controls.get("forecast");
  for(let p=100;p<=550;p+=10)for(const delta of [-.91,-.51,0,.51,.91]){
    const y=222-.2*p;
    const [a,b]=S.pointer(c,[164+delta,y+delta]);
    assert.equal(b,y);
    const state=S.act(view,["forecast",a,b]);
    eq(state.base[5],p);
    assert.equal(S.frame(lab,state).met,Math.abs(p-400/1.5)<=10);
  }
  // The historical integer entry still represents the original pressure.
  eq(S.act(view,["forecast",164,167]).base[5],280);
}
console.log("✓",experiments,"physical investigations,",trials,"checked commands,",calibrations,"model and geometry checks");
