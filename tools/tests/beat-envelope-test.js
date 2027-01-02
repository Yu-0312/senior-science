// From the published site root, add --ja to check the localized instruments.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja");
const ctx=vm.createContext({window:{}});
const load=name=>{
  const f=path.join(root,ja?"ja/":"","js/missions",name+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
};
["engine","catalog","scene","studio","spatial"].forEach(load);
const {studio:S,spatial:B,art}=ctx.window.ProbeLab;
let ink=null;
for(const primitive of ["P","W","L"]){
  const draw=art.tools[primitive];
  art.tools[primitive]=(...a)=>{
    if(ink)ink.push([primitive,...a]);
    return draw(...a);
  };
}
["mech-studio","wave-studio","em-studio","wave-solids","instruments","part-notes"].forEach(load);
const id="beats",spec=S.labs.get(id),init=S.frame(spec,spec.initial);
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" != "+b);
const read=(s,t)=>ja?t:s;
function go(v,...commands){
  for(const c of commands){
    const p=S.act(v,c);
    assert(p,"inactive "+c+" at "+v.reading);
    v=S.frame(spec,p);
    assert(!/NaN|undefined|Infinity/.test(v.reading));
  }
  return v;
}
function diagram(v){
  ink=[];S.frame(spec,v.state);
  const items=ink;ink=null;
  return items;
}
const next=["@next"],turn=d=>d*Math.PI/180;
const tilt=d=>["pickup",Math.round(132-72*Math.cos(turn(d))),Math.round(120-72*Math.sin(turn(d)))];
const put=(j,q)=>["span",198+16*j,110-6*q];
const fork=(i,h)=>["stop"+i,i?139:34,Math.round(42+7.5*(h-430))];
// Independent oracle: add the two complex analytic signals directly. Do
// not use the program's low-frequency envelope or assume a calibration angle.
function amplitude(angle,t){
  const phases=[436,440].map(f=>2*Math.PI*f*(t-1/8));
  const a=Math.cos(turn(angle)),b=Math.sin(turn(angle));
  const X=a*Math.cos(phases[0])+b*Math.cos(phases[1]);
  const Y=a*Math.sin(phases[0])+b*Math.sin(phases[1]);
  return Math.hypot(X,Y)/Math.sqrt(2);
}
const live=S.history(spec,spec.example),timeline=S.timeline(spec);
assert.equal(live.length,6);
assert.equal(spec.stages.length,2);
for(const [i,token]of ["chapter-1","chapter-1-step-1","chapter-1-end","chapter-2","chapter-2-step-1","chapter-2-end"].entries()){
  assert.equal(timeline.token(i),token);assert.equal(timeline.seek(token).index,i);
  if(i)assert.equal(timeline.seek(String(i)).index,i);
  const v=S.frame(spec,live[i].state);
  assert.equal(v.met,i===2);assert.equal(v.won,i===5);
  assert(!v.archive&&!live[i].earlier);
  if(i<5)assert(v.controls.get(spec.example[i][0])?.apply);
}
assert.equal(spec.evidence.first,timeline.token(3));
assert.equal(spec.evidence.second,timeline.token(4));
for(const [i,text] of [[3,"A 5 Hz · B 1 Hz · ½ 2 Hz"],[4,"A 2 Hz · B 1 Hz · ½ 0.5 Hz"],[5,"A 2 Hz · B 2 Hz · ½ 0 Hz"]])
  assert.equal(S.frame(spec,live[i].state).reading,text);
const atlas=B.build(id,{...init,atlas:true});
same(atlas.parts.map(p=>p.label),S.partNames.get(id));
assert.equal(atlas.parts.length,4);
assert(!init.met&&!S.act(init,next));
assert.deepEqual([...init.controls.keys()],["pickup","span"]);
for(const a of [["a",80,142],["b",280,142],["tune",143,207],["log"]])assert(!S.act(init,a));
for(const a of [["pickup",0,0],["pickup",132,120],["pickup",480,240],["span",0,0],["span",478,240],["span",350,212]])
  assert(S.same(go(init,a).state,init.state));
const beginnings=new Map();
let points=0,options=0,snapped=0,touches=0;
for(let d=-90;d<=90;d+=5){
  const view=go(init,tilt(d)),[anchor]=view.state.base;
  assert(!view.met);
  assert.equal(view.state.base[7],d);
  assert.equal(anchor,d<0?0:2);
  const mdl=B.build(id,view),flat=diagram(view),peak=amplitude(d,anchor/16),valley=amplitude(d,anchor/16+1/8);
  const curves=flat.filter(a=>a[0]==="P"&&a[2]===art.tools.mint);
  const paths=mdl.forms.filter(f=>f.kind==="path"&&f.mat==="glow");
  assert.equal(curves.length,2);
  assert.equal(paths.length,2);
  const frame=mdl.parts.find(p=>p.key==="pickup");
  assert.equal(frame.points.length,37);
  near(Math.hypot(frame.at[0]-132,frame.at[1]-120),72);
  const deg=Math.atan2(120-frame.at[1],132-frame.at[0])*180/Math.PI;
  near(d,deg);
  const proj=([x,y,z])=>{
    const depth=1180+.33*x-.2*y-z;
    return [.5+(x-240)*2.2/depth,.5+(y-120)*2.4/depth,0,depth];
  };
  const guide=B.guide(frame,proj,288,268);
  for(const [i,[x,y]]of guide.track.entries()){
    same(guide.read(x-guide.start.x,y-guide.start.y).value,tilt(i*5-90).slice(1));
    touches++;
  }
  for(const [i,sign]of [-1,1].entries()){
    assert.equal(curves[i][1].length,161);
    assert.equal(paths[i].points.length,161);
    for(let j=0;j<=160;j++){
      const t=j/160,v=amplitude(d,t);
      near(v,amplitude(-d,t+1/8));
      const [X,Y]=curves[i][1][j],[x,y]=paths[i].points[j];
      near(X,198+256*t);near(Y,110-60*sign*v);
      near(x,205+240*t);near(y,114-57*sign*v);
      points+=2;
    }
  }
  const one=Math.abs(peak-valley)<1e-9;
  assert.equal(one,!d||Math.abs(d)===90);
  assert.equal(view.reading.includes("Δt = —"),one);
  assert.equal(view.reading.includes(read("只收到一路","片方しか拾っていない")),one);
  for(let j=3;j<=16;j++)for(let q=-12;q<=12;q++){
    const v=go(view,put(j,q)),seconds=(j-anchor)/16,amp=amplitude(d,j/16);
    const hit=Math.abs(amp-Math.abs(q)/10)<=.1+1e-8;
    const ok=hit&&valley<1e-8&&Math.abs(amp-peak)<1e-8&&seconds*4===2;
    assert.equal(v.met,ok,JSON.stringify([d,j,q]));
    assert.equal(!!v.controls.get("@next"),ok);
    options++;
    if(ok){
      const g=B.build(id,v).parts.find(p=>p.key==="span");
      near(g.at[0],205+15*j);near(g.at[1],114-Math.sign(q)*57);
      assert(v.reading.includes("0.5 s")&&v.reading.includes("4 Hz"));
      const after=go(v,next);
      same(after.state.base,[anchor,j,0,436]);
      assert(!after.won);
      beginnings.set(d,after);
      snapped++;
    }
  }
}
assert.equal(options,12950);assert.equal(snapped,12);
assert.deepEqual([...beginnings.keys()],[-45,45]);
let stops=0;
const answers=[];
for(const [d,begin]of beginnings){
  const p=go(init,tilt(d)),a=p.state.base[0];
  const adjacent=go(p,put(a+4,10)),third=go(p,put(a+8,10)),far=go(p,put(a+12,10));
  assert(!adjacent.met&&third.met&&!far.met);
  assert(adjacent.reading.includes(read("相鄰兩峰只隔一拍","隣り合う山の間は 1 周期")));
  assert(far.reading.includes(read("已超過兩拍","2 周期を超えている")));
  assert(go(init,put(a+8,-10),tilt(d)).met,"measurement first is valid");
  const rig=B.build(id,begin);
  const grey=rig.forms.filter(f=>f.kind==="path"&&f.mat==="steel"&&f.points.length===145);
  assert.equal(grey.length,4);
  for(const [i,line]of grey.entries()){
    for(const [x,y]of line.points)near(Math.abs(y-(i<2?101:169)),12*amplitude(d,(x-244)/180));
  }
  for(let A=430;A<=450;A++)for(let B=430;B<=450;B++){
    const v=go(begin,fork(0,A),fork(1,B));
    near(v.state.base[3],(A+B)/2);stops++;
    const accepted=Math.abs(A-440)===2&&Math.abs(B-440)===2&&A+B===880;
    assert.equal(v.won,accepted);
    if(v.won)answers.push([d,A,B]);
    if(A===B&&A===438)assert(v.reading.includes("½ 2 Hz"));
  }
}
same(answers,[[-45,438,442],[-45,442,438],[45,438,442],[45,442,438]]);
const start=[["a",80,142],["b",280,142],next];
const former=[...start,["stop0",34,102],["stop1",139,132]];
const legacy=[...start,["b",180,142],["log"],["tune",323,207]];
assert.equal(spec.previousEdition.revision,"1653");
assert.equal(spec.recentEdition.revision,"1753");
let prefixes=0;
for(const [edition,tape]of [["1753",former],["1653",legacy],[null,spec.example]]){
  for(let i=0;i<=tape.length;i++){
    const actions=tape.slice(0,i),state=S.load(spec,JSON.stringify({actions,proof:actions}));
    assert.equal(state.steps.length,i+1);assert.equal(!!state.proof,i===tape.length);prefixes++;
    if(i===tape.length&&edition)assert.equal(state.steps.at(-1).earlier.revision,edition);
    if(edition&&i===1){
      const v=S.frame(spec,state.steps[1].state);
      assert(v.archive?.book?.revision==="1753");
      assert.equal(v.goal,spec.recentEdition.goals[0]);
      assert(v.controls.has("b")&&!v.controls.has("pickup"));
      assert(go(v,...former.slice(1)).won);
    }
  }
}
for(const action of [["a",43,142],["b",280,142],["log"],["tune",123,207]]){
  const p=S.history(spec,[action]);
  assert.equal(p.length,2);assert(S.frame(spec,p[1].state).archive?.book?.revision==="1753");
}
console.log(ja?"ja":"zh",points,"envelope samples,",options,"settings,",snapped,"contact windows,",touches,"projection detents,",stops,"stop pairs,",prefixes,"prefixes");
