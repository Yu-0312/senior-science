// Verify that new instruments work as physical tasks and that a partial
// recording or proof saved with a prior version remains replayable.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
for(const file of ["engine","catalog","scene","studio","spatial","mech-studio","mech-solids"]){
  const f=path.join(root,"js/missions",file+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const same=(a,b)=>assert.deepEqual(Array.from(a),b);
const close=(a,b,delta=1e-7)=>assert(Math.abs(a-b)<delta,a+" ≠ "+b);
function next(v,...moves){
  for(const action of moves){
    const state=S.act(v,action);
    assert(state,v.spec.id+" "+JSON.stringify(action)+" absent at "+JSON.stringify(v.state));
    v=S.frame(v.spec,state);
  }
  return v;
}
function start(id,...moves){
  const spec=S.labs.get(id);
  return next(S.frame(spec,spec.initial),...moves);
}
function last(id,...moves){
  const startAt=S.labs.get(id).example;
  return start(id,...startAt.slice(0,startAt.map(m=>m[0]).lastIndexOf("@next")+1),...moves);
}
function replay(id,actions){
  const spec=S.labs.get(id),steps=S.history(spec,actions);
  assert.equal(steps.length,actions.length+1,id+" old action "+JSON.stringify(actions[steps.length-1]));
  return S.frame(spec,steps.at(-1).state);
}
function checkpoint(id,index=1){const spec=S.labs.get(id),steps=S.history(spec,spec.example);return S.frame(spec,steps.find(row=>row.state.prior.length===index).state)}
const old={
  "uniform-accel":[["mid",234,115],["end",404,98],["t3"],["@next"],["sketch",149,166,234,132,319,98,404,64]],
  "measurement-error":[["long"],["short"],["@next"],["zero",132,153],["gain",348,153],["short"],["long"]],
  "chase-and-meet":[["lead",128,89],["clock",212,201],["mark"],["clock",326,201],["@next"],["lead",134,89],["clock",269,201]],
  "vernier-micrometer":[["check"],["main",40,145],["fine",120,197],["@next"],["check"],["clamp"],["main",280,145],["fine",160,197]],
  "inertia":[["right"],["glide"],["@next"],["toss",164,65],["try"]],
  "table-hanger":[["down"],["go"],["@next"],["split",192,204],["gate",240,138]],
  "friction":[["pull",280,72],["@next"],["pull",320,72],["pull",280,72],["photo"],["@next"],["pull",200,72],["photo"]],
  "stacked-block-friction":[["limit",305,22],["jet0"],["jet3"],["@next"],["limit",265,22],["jet1"],["jet2"],["@next"],["limit",265,22],["jet2"],["jet1"],["jet1"]],
  "two-rope-equilibrium":[["ballast"],["left",180,47],["right",300,47],["@next"],["ballast"],["sag",240,139]],
  "spring-series-parallel":[["a"],["b"],["load",439,59],["@next"],["a"],["c"],["@next"],["a"],["b"],["c"],["load",439,149],["calibrate"],["load",439,104]],
  "pulley-system":[["top"],["bottom"],["top"],["@next"],["thread",67,69,101,35,135,69,135,145,169,179,203,145,203,69,237,35,271,69,271,146]],
  "truss-bridge":[["span",430,195],["tie"],["peak",240,81],["@next"],["west"],["joint",278,79],["east"]],
  "collision":[["fire"],["jawA",166,123],["jawB",310,180],["@next"],["guessA",205,121],["guessB",310,186],["test"]],
  "momentum-cons":[["west"],["west"],["east"],["velocity",315,222],["join"],["@next"],["transfer",373,129],["absorb",235,222],["join"]],
  "recoil":[["c"],["b"],["@next"],["order",104,78,316,78,206,146,400,146]],
  "ballistic-pendulum":[["flag",425,148],["gate",111,111],["release"],["@next"],["clay2"],["gate",135,111],["impact"]],
  "multistage-rocket":[["first"],["next"],["@next"],["split"],["next"],["@next"],["separateAt",405,69],["reserve",133,159],["mission"]],
  "water-rocket":[["valve",276,39],["fill",176,56],["@next"],["fill",176,68],["release"],["@next"],["fill",176,92],["valve",343,78],["release"]],
  "crumple-zone":[["one"],["two"],["three"],["@next"],["two"],["two"],["@next"],["flip"],["firstRing",156,165],["secondRing",387,165]],
  "work-energy":[["pad"],["in",164,137],["out",240,137],["@next"],["paint",107,210,107,143,145,143,145,210,259,210,259,143,373,143]],
  "simple-machine-efficiency":[["wind",385,158,338,178,291,158,271,111,291,64,338,44,385,64,405,111],["@next"],["oil"],["turns",380,183]],
  "wind-turbine":[["nose",110,51],["blade",360,60],["@next"],["nose",81,80],["gust0"],["gust1"]],
  "loop-track":[["height",53,89],["radius",379,149],["side"],["@next"],["height",53,59],["scan",349,201,371,179,379,149,371,119,349,97,319,89]],
  "centripetal":[["ball",290,53],["rack"],["rack"],["@next"],["tangent",226,26]],
  "rotation":[["plus"],["plus"],["minus"],["@next"],["sensor",54,103],["spin"]],
  "rotation-dynamics":[["innerL"],["innerR"],["@next"],["outerL"],["top"],["@next"],["sleeve",121,120],["arm",229,120],["spin"]],
  "cavendish-balance":[["log"],["flip"],["log"],["zero",335,188],["@next"],["tare",267,188],["slot",452,86]]
};
let restored=0,pictures=0;
for(const [id,proof]of Object.entries(old)){
  const spec=S.labs.get(id);
  for(const path of [proof,spec.example]){
    const loaded=S.load(spec,JSON.stringify({actions:path,proof:path}));
    assert.equal(loaded.steps.length,path.length+1,id+" incomplete example");
    assert(loaded.proof,id+" proof rejected");
    for(const [j,{state}]of loaded.steps.entries()){
      const v=S.frame(spec,state),m=B.build(id,v);
      if(v.won)assert.equal(j,path.length,id+" premature success");
      assert(!/NaN|undefined|Infinity/.test(v.reading),id+" invalid reading");
      if(path!==proof){
        assert.equal(v.met,path[j]?.[0]==="@next",id+" premature or missing checkpoint at "+j);
        if(j<path.length){
          const test=next(v,path[j]);
          assert(S.same(test.state,loaded.steps[j+1].state)&&!S.same(state,test.state),id+" demo "+j);
        }
      }
      for(const c of v.controls.values()){
        if(!c.apply||c.key==="@next")continue;
        const p=m.parts.find(q=>q.key===c.key);
        assert(p,id+" missing part "+c.key);
        if(c.kind==="drag")assert(p.kind,id+" uncalibrated "+c.key);
        if(path!==proof&&!v.met&&!v.won&&c.kind==="drag"&&!c.trace){
          const at=S.act(v,[c.key,Math.round(c.x),Math.round(c.y)]);
          assert(at&&S.same(state,at),id+" moved on pickup "+c.key);
        }
      }
      for(const key of v.legacyControls.keys())assert(!v.controls.has(key)&&S.act(v,[key])==null,id+" archived key exposed");
      const part=S.load(spec,JSON.stringify({actions:path.slice(0,j),proof:path}));
      assert(S.same(part.steps.at(-1).state,state)&&part.proof,id+" restore "+j);
      if(path===proof)restored++;
      pictures++;
    }
  }
}

{
  const id="uniform-accel",shape=(...v)=>["record",...v.flatMap((h,i)=>[149+85*i,200-17*h])];
  for(let t=1;t<=3;t++){
    const v=start(id,["mid",234,115],["end",404,98],["t"+t],["@next"]);
    for(let gate=1;gate<=16;gate++){
      const active=next(v,["fork",105+20*gate,222]);
      const success=next(active,shape(2,4,6,8));
      assert.equal(success.won,gate===t*t);
      assert(!next(active,shape(2,5,5,8)).won);
      assert(!next(active,shape(1,2,3,4)).won);
    }
    assert(next(v,shape(2,4,6,8),["fork",105+20*t*t,222]).won);
  }
}
{
  const id="measurement-error";let solutions=0;
  for(let L=25;L<=100;L+=25)for(let z=-5;z<=5;z++)for(let gain=-5;gain<=5;gain++){
    const v=start(id,["blocks",462,132-L*1.08],["tare",132+15*z,153],["span",348+15*gain,153],["gauge"],["empty"]);
    const good=L<100&&z!==0&&100*z+gain*L===0;
    assert.equal(v.met,good);
    if(!good)continue;
    solutions++;
    const rig=next(v,["@next"]);
    assert(!next(rig,["gauge"],["empty"]).won);
    const fixed=next(rig,["balance",240,153+8*z],["empty"],["gauge"]);
    assert(fixed.won);
    assert(next(rig,["tare",132-15*z,153],["span",348-15*gain,153],["gauge"],["empty"]).won);
    for(let i=-5;i<=5;i++){
      const adjustment=next(rig,["balance",240,153-8*i]);
      const [o,k]=adjustment.state.base;
      assert.equal(o+k*L/100,L);
    }
  }
  assert.equal(solutions,8);
}
{
  const id="chase-and-meet";
  for(const [d,i] of [[12,2],[15,3]]){
    const v=start(id,["blocks",38+6*d,89],["clock",98+57*(i-1),201],["mark"],["clock",98+57*(7-i),201],["@next"]);
    for(let e=-8;e<=8;e++){
      const z=next(v,["startDelay",Math.round(411+33*Math.sin(e*Math.PI/10)),Math.round(193-33*Math.cos(e*Math.PI/10))]);
      for(let x=8;x<=40;x++){
        const y=next(z,["relay",38+6*x,201]);
        assert.equal(y.won,x===d+16&&e===16-d);
        assert.equal(y.state.base[3],e);
      }
    }
  }
}
{
  const id="vernier-micrometer",v=last(id);
  for(let z=-5;z<=5;z++){
    const p=next(v,["comp",451,100-9*z],["seat"]);
    for(let a=0;a<=9;a++)for(let b=0;b<=9;b++){
      const q=next(p,["main",40+40*a,145],["fine",40+40*b,197]);
      assert.equal(q.won,z===-2&&a===6&&b===3);
      const scope=q.controls.get("scope");
      close(scope.x,52+22*(6.5+z/10)+19.8*b);
      if(q.won)close((scope.x-52)/22,9);
    }
  }
}
{
  const id="inertia",v=last(id);
  let wins=0;
  for(let i=0;i<=20;i++)for(let j=5;j<=28;j++)for(let camera=-1;camera<=3;camera++){
    const y=next(v,["launch",92+4*i,Math.round(175-j*5.5)],["camera",361+29*camera,201],["try"]);
    assert.equal(y.won,j===20&&i===10&&camera===2);
    if(y.won)wins++;
  }
  assert.equal(wins,1);
}
{
  const id="table-hanger",v=start(id);
  let wins=0;
  for(let i=1;i<=15;i++){
    const p=next(v,...Array.from({length:Math.abs(i-5)},()=>[i>5?"load":"return"]));
    const h=i/5,m=5-h,a=h>.3*m?9.8*(h-.25*m)/5:0;
    for(let j=0;j<=150;j++){
      const y=next(p,["switch",Math.round(49+2.4*j),210],["go"]);
      const target=a>0&&h<=1.2&&j/5>h*(9.8-a)&&j/5<h*9.8;
      assert.equal(y.met,target);if(y.met)wins++;
    }
  }
  assert.equal(wins,3);
  for(const n of [5,6,9,10])for(const d of [97,98,99,100]){
    const checked=next(last(id),["split",60+22*(15-n),204],["gate",44+2*d,138]);
    const a=n>5?.49*(n-5):0;
    assert.equal(checked.won,a>0&&Math.abs(Math.sqrt(.02*d/a)-1)<=.01&&Math.abs(Math.sqrt(.02*d*a)-1.96)<=.01);
  }
}
{
  const id="friction",v=last(id);let wins=0;
  for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
    const a=i/2,b=j/2,p=next(v,["sling",155+8*i,184-8*j]);
    const broken=a*a+b*b>64;
    assert.equal(p.state.base[1],broken?2:1);
    if(broken){
      assert(!p.controls.get("photo").apply);
      assert.equal(next(p,["sling",203,144]).state.base[1],2);
      same(next(p,["rewind"]).state.base,[6,1,0,0]);
      continue;
    }
    const q=next(p,["photo"]);
    assert.equal(q.won,b>0&&b<=5&&5*a+2*b===20);
    if(q.won)wins++;
  }
  assert.equal(wins,2);
  assert(next(start(id,["pull",280,72],["@next"]),["pull",360,72,280,72],["photo"]).met);
}
{
  const id="stacked-block-friction";
  for(const first of [1,2]){
    const p=next(checkpoint(id),["forecast",265,22],["jet"+first],["jet"+(3-first)],["@next"]);
    const point=(key,j,r)=>[key,Math.round(369+r*Math.sin(j*Math.PI/6)),Math.round(114-r*Math.cos(j*Math.PI/6))];
    const wins=[];
    for(let a=0;a<12;a++)for(let b=0;b<12;b++){
      const v=next(p,point("fast",a,90),point("slow",b,50),["round"]);
      // Integrate first moments directly, independently of the stepping model.
      const I=(b-a+12)%12;
      const d=9+Array.from({length:I},(_,i)=>(3-((a+i)%12+.5)/4)/4).reduce((x,y)=>x+y,0);
      assert.equal(v.won,I===4&&d===10.5);
      const r=S.deliveryCam(p.state.prior[1],a,b);
      close(r.x,d);close(r.speed,6+I/4);
      if(v.won)wins.push([a,b]);
    }
    assert.deepEqual(wins,[[4,8],[10,2]]);
  }
}
{
  const id="two-rope-equilibrium",p=last(id),v=next(p,["ballast"]);
  const wins=[];
  for(let i=-9;i<=9;i++)for(let j=7;j<=36;j++){
    const x=i/8,h=j/10;
    const action=["lamp",Math.round(240+36*x),Math.round(67+36*h)];
    const q=next(v,action),r=S.fixtureLoad(v.state.prior[0],h,x,0);
    close(r.V(1)+r.V(-1),40);
    close((1.5+x)*r.V(-1),(1.5-x)*r.V(1));
    close(r.H,(1.5+x)*r.V(-1)/h);
    const target=Math.abs(r.H-15)<=.2&&r.Lt<=20&&r.Rt<=Math.sqrt(1125)+1e-9;
    assert.equal(q.won,target);assert(!next(p,action).won);
    if(q.won)wins.push([x,h]);
  }
  assert.deepEqual(wins,[[.5,1.8],[.75,1.5]]);
}
{
  const id="spring-series-parallel",p=last(id);
  const wins=[];
  for(let m=0;m<16;m++){
    const setup=next(p,...[..."abcd"].flatMap((k,i)=>m&(1<<i)?[[k]]:[]),["force",439,149],["calibrate"],["force",439,104]);
    const left=(m&1)+((m&2)>>1),right=((m&4)>>2)+((m&8)>>3);
    for(let j=0;j<=30;j++){
      const v=next(setup,["eye",Math.round(119+166*j/30),213]);
      const d=6*left*right/(left+right);
      assert.equal(v.won,d===4&&d/left===2&&30*d/right===6*j);
      if(v.won)wins.push([m,j]);
    }
  }
  assert.deepEqual(wins,[[7,20],[11,20]]);
}
{
  const id="pulley-system",v=last(id);
  function thread(n){
    const path=["reeve"];
    for(let j=0;j<n;j++){
      const x=101+68*j,y=j%2?145:69;
      path.push(x-34,y,x,y+(j%2?34:-34),x+34,y);
    }
    return [...path,67+68*n,146];
  }
  assert(!next(v,["reeve",101,103,135,69,271,150]).controls.has("tail"));
  for(const n of [1,3,5]){
    const q=next(v,thread(n));assert(q.controls.has("tail"));
    same(next(q,["reset"]).state.base,[-1,0,0,0]);
    for(let j=0;j<=40;j++){
      const p=next(q,["tail",67+68*n,Math.round(86+j*2.6)]);
      const h=n===1?0:j/(10*n),m=B.build(id,p);
      const box=m.parts.find(x=>x.label==="船塢貨箱");
      close(box.at[1],216-26*h);
      if(n>1)close(240*h,240/n*j/10);
      assert.equal(p.won,n===3&&j===30);
    }
  }
}
{
  const id="truss-bridge",v=start(id);
  for(let d=2;d<=5;d++)for(let h=1;h<=3;h++)for(let i=0;i<=30;i++){
    const a=(i/2-7.5)*.29;
    const shot=next(v,["span",240+38*d,195],["peak",240,195-h*38],["jack",Math.round(79+39*Math.sin(a)),Math.round(69-39*Math.cos(a))],["pin"]);
    assert.equal(shot.state.base[2],+(6*d===h*i));
    assert.equal(shot.met,d===5&&h===3&&6*d===h*i);
  }
}
{
  const id="collision";
  for(const material of [1,2,3]){
    const base=start(id,...Array.from({length:(material+1)%3},()=>["pad"]),["fire"]);
    const a=2-material/2,b=2+material/2;
    const p=next(base,["jawA",94+72*a,123],["jawB",94+72*b,180]);
    assert(p.met);assert(!next(p,["pad"]).met);
    const v=next(p,["@next"]);let wins=0;
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      const q=next(v,["guessA",Math.round(240+17.5*i),121],["guessB",Math.round(240+17.5*j),186],["test"]);
      assert.equal(q.won,i+2*j===6&&j-i===3*material);
      if(q.won)wins++;
    }
    assert.equal(wins,1);
  }
}
{
  const id="momentum-cons",v=start(id);
  let wins=0;
  for(let m=0;m<8;m++){
    const loaded=next(v,...[0,1,2].map(i=>["crate"+i,m&(1<<i)?102:378,121]));
    assert(!next(loaded,["crate0",240,30]).controls.get("join").apply);
    for(let j=-10;j<=10;j++){
      const p=next(loaded,["velocity",235+j*16,222],["join"]);
      const [a,b]=p.state.base;
      assert.equal(p.met,j===3*a-2*b&&j>0&&j<7.5);
      if(p.met)wins++;
    }
  }
  assert.equal(wins,3);
}
{
  const id="recoil",v=last(id),pts=[[104,78],[316,78],[206,146],[400,146]];
  const solutions=[];
  function test(seq){
    if(seq.length!==4){for(let i=0;i<4;i++)if(!seq.includes(i))test([...seq,i]);return}
    const route=["dispatch",55,112];
    for(const k of seq){const [x,y]=pts[k];route.push(x,112,x,y,x,112)}
    const p=next(v,route);
    same(p.state.base.slice(5),seq);
    const d=seq.map(i=>[-3,5,-4,2][i]);
    const first=-d[0],second=-d[0]-d[1],third=d[3];
    for(let i=4;i<=32;i++){
      const t=next(p,["pause",Math.round(103+i*58/8),208]);
      const x=first/4+i*second/24+third/2;
      close(S.bayDrift(i,seq).x.at(-1),x);
      assert.equal(t.won,Math.abs(x)<=.05&&[first,second,third].every(j=>Math.abs(j)<=3));
      if(t.won)solutions.push([seq.join(""),i]);
    }
  }
  test([]);
  assert.deepEqual(solutions,[["0123",21],["3210",24]]);
}
{
  const id="ballistic-pendulum";
  for(const [h,expected]of [[5,6],[10,2],[20,3]]){
    const speed=Math.round(10*Math.sqrt(.196*h))/10;
    const p=start(id,["flag",425,Math.round(183-3.5*h)],["gate",55+40*speed,111],["release"],["@next"]);
    let wins=0;
    for(let j=0;j<5;j++)for(let i=0;i<=32;i++){
      const m=6+j*2,M=810+i*10,u=198*m/(m+M),height=u*u/.196,target=Math.round(u*10)/10;
      const z=next(p,["ballast",261+5*i,214],["clay"+j],["match",Math.round(55+40*target),111],["impact"]);
      assert.equal(z.won,Math.abs(height-2*h)<=.5&&Math.abs(u-target)<=.025);
      if(z.won)wins++;
    }
    assert.equal(wins,expected);
  }
}
{
  const id="multistage-rocket",v=last(id),wins=[];
  const paper=checkpoint(id),fits=[];
  for(let i=0;i<=20;i++)for(let j=0;j<=10;j++){
    const first=["sepStylus",Math.round(64+i*9.2),171];
    const second=["stopStylus",Math.round(340+j*9.2),130];
    const before=10000-200*i,end=4000-200*j;
    const v1=2*Math.log(10000/before),v2=2*Math.log(4000/end);
    const attempt=next(paper,first,second);
    assert(S.same(attempt.state,next(paper,second,first).state));
    const [fuel,remaining,,delta]=attempt.state.base;
    close(2000+1000*fuel,before-4000);close((2+remaining)*1000,end);
    close(delta,v1+v2);
    const matched=end===2600&&Math.abs(v1+v2-1.41)<=.01;
    assert.equal(attempt.met,matched);
    if(matched)fits.push([before,end]);
    const pens=B.build(id,attempt).parts;
    for(const [key,y]of [["sepStylus",v1],["stopStylus",v1+v2]]){
      const pen=pens.find(p=>p.key===key);
      assert.equal(pen.kind,"slide");close(pen.at[1],190-66*y);
    }
  }
  assert.deepEqual(fits,[[7600,2600]]);
  assert.equal(S.act(paper,["split"]),null);
  assert.equal(S.act(paper,["next"]),null);
  for(const e of [2,2.5])for(let sec=0;sec<=74;sec++){
    const p=next(e===2?v:next(v,["engine"]),["pin",Math.round(47+5.2*sec),182],["run"]);
    const j=e===2?50:40,b=Math.max(0,2000-(74-sec)*j);
    const speed=2*Math.log(10000/(10000-100*Math.min(sec,40)))+e*Math.log(4000/(2000+b));
    close(p.state.base[3],speed);
    const model=S.launchWindow(sec/10,e);
    close(model.burn,Math.min(sec,40));close(model.idle,Math.max(0,sec-40));
    close(model.left,b/1000);close(model.coast,Math.max(0,74-sec-2000/j));
    assert.equal(p.won,b>=300&&Math.abs(speed-2.13)<=.02);
    if(p.won)wins.push([e,sec]);
  }
  const late=next(v,["pin",400,182]);
  assert.equal(late.legacyControls.size,0);
  assert(late.reading.includes("2 km/s · 0.05 t/s"));
  assert(next(late,["engine"]).reading.includes("2.5 km/s · 0.04 t/s"));
  assert(!next(v,["pin",480,182],["run"]).won);
  assert(!next(v,["pin",350,182],["run"]).won);
  assert.deepEqual(wins,[[2,40],[2.5,32],[2.5,33]]);
}
{
  const id="water-rocket",v=last(id);
  for(let p=80;p<=130;p+=5)for(let w=1;w<=9;w++){
    const a=(p-105)*Math.PI/60,flow=.05*Math.sqrt(2*p),duration=w/10/flow;
    const run=next(v,["fill",176,164-12*w],["valve",Math.round(290+55*Math.sin(a)),Math.round(92-55*Math.cos(a))],["release"]);
    for(const x of [222,231,267,312,345,450]){
      const q=next(run,["frame",x,189]),r=S.waterFrame(q.state.base);
      close(r.tank+r.cup,w/10);close(r.cup,flow*r.at);
      close(r.net,r.at<duration?.1*p-9.8*(.2+w/10-flow*r.at):-1.96);
      assert.equal(run.won,q.won);
      const m=B.build(id,q);
      const liquid=m.forms.filter(o=>o.mat==="blue"&&o.kind==="box"&&o.w===142);
      if(r.cup>0)close(liquid[0].w*liquid[0].h*liquid[0].d,Math.PI*35**2*120*r.cup);
    }
  }
}
{
  const id="crumple-zone";
  const form=(a,b,c)=>["form",216,153-a*31,281,153-b*31,346,153-c*31];
  for(let i=0;i<64;i++){
    const a=i&3,b=(i>>2)&3,c=(i>>4)&3,probe=start(id,form(a,b,c));
    same(probe.state.base,[a,b,c,1]);
    assert.equal(probe.met,a===b&&b===c&&2*(a+b+c)===6);
    assert.equal(next(checkpoint(id),form(a,b,c)).met,a===c&&b>2&&2*(a+b+c)===10);
  }
  same(next(checkpoint(id),["form",216,122,281,60,216,91]).state.base,[2,3,1,1]);
  for(const r of [0,1])for(let i=5;i<55;i+=5)for(let j=i+5;j<=55;j+=5){
    const p=last(id,...(r?[]:[["flip"]]),["firstRing",90,165],["secondRing",57+6.6*j,165],...(j>10?[["firstRing",57+6.6*i,165]]:[]));
    let E=10,mid;
    for(let x=0;x<60;x++){
      E-=(x<i?r?15:10:x<j?20:r?10:15)/100;
      if(x===19)mid=E;
    }
    assert.equal(p.won,Math.abs(E)<1e-6&&Math.abs(mid-7.5)<1e-6);
  }
}
{
  const id="work-energy",v=start(id);let wins=0;
  for(let i=0;i<2;i++)for(let b=1;b<=10;b++)for(let a=0;a<b;a++){
    const p=next(i?next(v,["surface"]):v,["in",50,137],["out",50+38*b,137],["in",50+38*a,137]);
    for(let q=0;q<10;q++){
      const y=next(p,["sample",69+38*q,50]);
      const E=x=>30-(i?9:6)*Math.min(b-a,Math.max(0,x-a));
      assert.equal(y.met,b-a===2&&E(5)===12&&E(8)===12&&E(q)-E(q+1)===9);
      if(y.met)wins++;
    }
  }
  assert.equal(wins,8);
}
{
  const id="simple-machine-efficiency",v=last(id),out=[];
  for(let j=0;j<=1;j++)for(let i=0;i<=12;i++)for(let k=0;k<=6;k++){
    const w=40+5*i,p=next(j?next(v,["lube"]):v,["allocate",230+36*k,166],["divide",Math.round(50+12.5*i),222]);
    const energy=j?90:60;
    assert.equal(p.won,energy*k>=3*(20+w)&&energy*(6-k)>=3*(160-w));
    if(p.won)out.push([k,w]);
  }
  assert.deepEqual(out,[[2,40],[3,70],[4,100]]);
  const crank=["spin",338,126,291,79,338,32,385,79];
  assert(S.same(next(v,crank).state,next(v,["allocate",266,166]).state));
}
{
  const id="wind-turbine",v=last(id),out=[];
  const turn=a=>["yaw",Math.round(150-80*Math.cos(Math.PI*a/180)),Math.round(120-80*Math.sin(Math.PI*a/180))];
  for(let a=-80;a<=80;a+=5){
    const trial=next(v,turn(a));
    const both=next(trial,["fan1"],["fan0"]),other=next(trial,["fan0"],["fan1"]);
    assert(!next(trial,["fan1"]).won&&S.same(both.state,other.state));
    const powers=[7.8,9].map((speed,i)=>Math.PI*9*.24*Math.max(0,speed*Math.cos((a-(10+40*i))*Math.PI/180))**3/1000);
    let possible=false;
    for(let j=0;j<=6;j++){
      const route=["dispatch",42+36*j,220];
      const run=next(both,route),early=next(trial,route,["fan1"],["fan0"]);
      assert(S.same(run.state,early.state));
      const demand=[(28+j)/10,(34-j)/10];
      const good=powers.every((p,i)=>p>=demand[i]);
      assert.equal(run.won,good);
      assert.equal(run.reading,a+"° · "+powers.map((p,i)=>+p.toFixed(2)+" / "+demand[i]).join(" · ")+" kWh");
      if(good){out.push([a,j]);possible=true;}
    }
    if(possible)assert(powers[0]+powers[1]>=6.2);
  }
  assert.deepEqual(out,[[20,2],[25,0],[25,1]]);
  const midpoint=next(v,turn(30),["fan0"],["fan1"]);
  // More than 6.2 kWh combined, but the first hour lacks even the base load.
  for(let j=0;j<=6;j++)assert(!next(midpoint,["dispatch",42+36*j,220]).won);
  same(next(midpoint,turn(25)).state.base,[25,3,0,30,3]);
  const oldView=replay(id,old[id]);
  assert(oldView.won&&oldView.reading.includes("2.88 / 2.88")&&!midpoint.won);
}
{
  const id="loop-track";
  for(let i=5;i<=12;i++){
    const r=i/10,d=6*i,gauge=start(id,["radius",319+d,209-d],["height",53,209-2*d],["side"]);
    assert(gauge.met&&gauge.reading.endsWith("= 2"));
    const v=next(gauge,["@next"]),scan=["scan"];
    for(let j=1;j<=6;j++){
      scan.push(Math.round(319+d*Math.sin(Math.PI*j/6)),Math.round(209-d+d*Math.cos(Math.PI*j/6)));
    }
    const undershoot=next(v,scan);
    assert(!undershoot.won&&undershoot.reading.endsWith("131.8°"));
    assert(!next(v,["scan",319,209-2*d]).won);
    for(let h=1;h<=3;h+=(i%2?.05:.1)){
      const shot=next(v,["height",53,Math.round(209-60*h)],scan);
      assert.equal(shot.won,Math.abs(h-2.5*r)<1e-6);
    }
    const exact=next(v,["height",53,209-2.5*d],scan);
    assert(exact.won&&exact.reading.endsWith("= 0"));
  }
  const reverse=S.loopRun(1,1.2);
  assert(reverse.back&&reverse.broken);close(Math.cos(reverse.limit),1/6);
  assert(!S.loopRun(3,1.2).broken);
  for(let y=57;y<=62;y++)assert(replay(id,[...old[id].slice(0,4),["height",53,y],old[id].at(-1)]).won);
}
{
  const id="centripetal";
  for(const j of [4,6]){
    const v=start(id,["ball",290,53],...Array(j-2).fill(["rack"]),["@next"]);
    assert.equal(v.state.base[1],j);
    const scale=j===6?25:30,signs=[];
    for(let y=15;y<=225;y++){
      const shot=next(v,["tangent",226,y]),t=shot.state.base[3];
      const enough=Math.abs(.4*t*t-.98*j)<=.08;
      assert.equal(shot.won,enough);
      assert(!next(v,["tangent",229,y]).won);
      if(enough)signs.push(Math.sign(t));
    }
    assert(signs.includes(-1)&&signs.includes(1));
    const shoot=next(v,["tangent",Math.round(226+.2*scale),120]);
    const positions=[];
    for(let i=0;i<=5;i++){
      const view=next(shoot,["strobe",29,45+30*i]),time=i/50;
      const delta=.2*time-.98*j*time*time/(2*(.2+j/10));
      // No angular momentum: the exact radial acceleration is constant.
      assert(view.reading.endsWith(+((1000*delta).toFixed(1))+" mm"));
      const model=B.build(id,view),mark=model.forms.find(f=>f.kind==="hoop"&&f.r===18);
      close(mark.at[1],76+126*(.5-delta)+23);
      positions.push(delta);
    }
    assert(positions[1]>0&&positions.at(-1)<0);
    for(const a of [-3,0,3])for(const t of [0,105/scale,-105/scale]){
      for(const [x,z,r] of S.mechanics.hanger(.5,j,a,t)){
        assert(r>.08&&r<.85);close(Math.hypot(x,z),r);
      }
    }
  }
}
{
  const id="rotation",v=last(id),answers=[];
  for(let cm=10;cm<=50;cm+=5){
    const R=cm/100,mu=10*R;
    for(let k=10;k<=50;k++){
      const a=k/10,x=Math.round(156+103*Math.cos(a)),y=Math.round(119-103*Math.sin(a));
      const shot=next(v,["shoe",260+4*cm,44],["trigger",x,y],["trial"]);
      const run=S.brakeRun(a,cm);
      close(mu*(run.tip-a),.5*2*2**2); // work equals lost rotational energy
      close(run.t,run.end);close(run.omega,0);
      close(S.brakeRun(a,cm,run.start).theta,a);
      close(S.brakeRun(a,cm,(run.start+run.end)/2).omega,1);
      assert.equal(shot.won,Math.abs((4-a)*mu-4)<1e-6);
      assert.equal(shot.state.base[0],a);
      if(shot.won){
        answers.push([cm,a]);
        assert(next(shot,["strobe",290,211]).reading.includes("θ(0 s) = 0 rad"));
        assert(S.same(next(shot,["strobe",456,211]).state,shot.state));
        assert(!next(shot,["trigger",53,119]).won);
      }
    }
  }
  assert.deepEqual(answers,[[20,2],[25,2.4],[40,3],[50,3.2]]);
  assert(replay(id,[...old[id],["strobe",301,211]]).won);
}
{
  const id="rotation-dynamics",v=checkpoint(id),solutions=[];
  const holes=[[-2,0],[-1,0],[1,0],[2,0],[0,-2],[0,2]];
  for(let m=0;m<64;m++){
    const which=holes.map((_,i)=>i).filter(i=>m&1<<i),sample=next(v,...which.map(i=>["peg"+i]));
    const I=1+which.reduce((s,i)=>s+holes[i][0]**2+holes[i][1]**2,0);
    for(let k=0;k<24;k++){
      const t=k*Math.PI/12,c=Math.cos(t),d=Math.sin(t);
      const frame=next(sample,["phase",Math.round(372+55*c),Math.round(123-55*d)]);
      assert.equal(frame.state.base[1],15*k);
      const [x,y]=which.reduce(([u,v],i)=>{
        const [a,b]=holes[i];return [u+a*c-b*d,v+a*d+b*c];
      },[0,0]);
      const F=[x,y].map(x=>+(x*(18/I)**2).toFixed(2));
      assert(frame.reading.endsWith("F = ("+F.join(", ")+") N"));
      assert.equal(frame.met,which.length===2&&I===9&&Math.abs(x)<1e-8&&Math.abs(y)>0.1);
      if(frame.met){
        solutions.push([m,15*k]);
        const sign=m&1?-1:1;
        const balanced=next(frame,["@next"],["sleeve",157+36*sign,120],["arm",157-72*sign,120],["spin"]);
        assert(balanced.won);assert.equal(balanced.state.base[0],m);
        assert(!next(balanced,["arm",157-63*sign,120]).won);
      }
    }
  }
  assert.deepEqual(solutions,[[17,45],[17,225],[24,135],[24,315],[33,135],[33,315],[40,45],[40,225]]);
}
{
  const id="cavendish-balance",v=last(id);
  for(const first of [v,next(v,["flip"])]){
    const sign=first.state.base[0];
    for(const L of [1,1.5,2,2.5]){
      const point=next(first,["baseline",130,55+30*L]);
      for(let offset=-12;offset<=12;offset++){
        const centered=next(point,["tare",Math.round(240+13.5*offset),188]);
        for(let w=3;w<=36;w++){
          const trial=next(centered,["slot",452,170-4*w]);
          assert.equal(trial.won,offset===2&&w===14*L);
          if(offset===2||w===14*L){
            const m=B.build(id,trial);
            const [source,mirror,receiver]=m.forms.find(f=>f.kind==="path"&&f.mat==="laser").points;
            close(receiver[2],40*L);
            close(Math.atan2(mirror[0]-receiver[0],receiver[2])*1e6,14*sign);
            close((receiver[1]-mirror[1])/Math.hypot(receiver[0]-mirror[0],receiver[2]),(mirror[1]-source[1])/source[2]);
            const dots=m.forms.filter(f=>f.kind==="hoop"&&f.r===5.3);
            assert.deepEqual(Array.from(dots,d=>d.mat),[9,-5].map(a=>Math.abs(a-offset)*2*L<=w?"glow":"laser"));
          }
        }
      }
    }
  }
}
console.log(Object.keys(old).length,"mechanics inquiries",restored,"restored steps",pictures,"calibration frames");
