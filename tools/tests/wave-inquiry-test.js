// Run in the site root with node tools/tests/wave-inquiry-test.js.
// Check live gestures independently of archived V16 teacher transcripts.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const document={createElementNS:(namespace,localName)=>({localName,
  getAttribute(key){return this[key];},setAttribute(key,value){this[key]=value;}
})};
const ctx=vm.createContext({window:{},document});
for(const name of ["engine","scene","studio","spatial","wave-studio","wave-solids","focus-solids"])
  vm.runInContext(fs.readFileSync("js/missions/"+name+".js","utf8"),ctx,{filename:name});
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const archived=JSON.parse(fs.readFileSync("tools/tests/fixtures/studio-20261230-1653.json","utf8"));
const next=["@next"],eq=(x,y)=>assert(Math.abs(x-y)<1e-7,x+" ≠ "+y),rad=x=>Math.PI*x/180;
let steps=0,legacy=0;
const seen=new Set();
function lab(id,check){
  const spec=S.labs.get(id),start=spec.initial,view=s=>S.frame(spec,s),won=s=>view(s).won;
  assert(!seen.has(id));seen.add(id);
  for(const actions of [archived[id],spec.example]){
    const path=S.load(spec,JSON.stringify({actions,proof:actions}));
    assert(path.proof&&path.steps.length===actions.length+1,id+" teacher transcript");
    assert.equal(S.load(spec,JSON.stringify({proof:actions.slice(0,-1)})).proof,null,id+" incomplete proof");
    for(const [i,{state}]of path.steps.entries()){
      const v=view(state),m=B.build(id,v);
      assert(!/Infinity|NaN|undefined/.test(v.reading),id+" invalid reading");
      for(const [key,c]of v.controls)if(c.value!=null)
        assert(typeof c.value==="string"&&c.value.length<=15&&!/Infinity|NaN|undefined/.test(c.value),id+" "+key+" physical units");
      for(const [key,c]of v.controls)if(c.apply&&key!=="@next")
        assert(m.parts.some(p=>p.key===key&&(c.kind!=="drag"||p.points)),id+" missing 3D "+key);
      if(i===actions.length)continue;
      const action=actions[i],s=S.act(v,action);
      if(actions===spec.example)assert(s&&!S.same(s,state),id+" inactive live gesture "+action[0]);
      if(v.legacyControls.has(action[0])){assert.equal(s,null,id+" archived command leaked");legacy++;}
    }
  }
  const final=S.history(spec,spec.example).find(({state})=>state.prior.length===spec.stages.length-1).state;
  const go=(s,...actions)=>actions.reduce((p,a)=>{
    const r=S.act(view(p),a);
    assert(r,id+" unavailable "+JSON.stringify(a));steps++;
    return r;
  },s);
  const diagram=s=>{
    const svg={children:[],append(element){this.children.push(element);}};
    S.frame(spec,s,svg);
    return svg.children;
  };
  check({spec,start,final,go,view,won,model:s=>B.build(id,view(s)),diagram});
}
lab("spring",({go,final,view,won,model})=>{
  const stop=(k,s)=>Math.round(230+s*6.5*Math.sqrt(50*k));
  let state=final,wins=0;
  for(const m of [4,1,2]){
    eq(state.base[0],m);
    for(let j=1;j<=8;j++)for(let g=1;g<=8;g++){
      const reset=go(state,["latch",stop(j,1),91]);
      assert(view(reset).reading.includes("v = ?"));
      const test=go(reset,["testgate",stop(g,-1),154]);
      const [M,A,f,G]=test.base;
      eq(A*A/200,j/4);eq(G*G/200,g/4);eq(M,m);eq(f,1);
      const kinetic=(A*A-G*G)/200;
      const ok=Math.abs(kinetic-j/8)<1e-7&&j/4<=1&&j===2*m;
      assert.equal(won(test),ok);
      if(g>j)assert(view(test).reading.includes("未到左閘"));
      if(ok){
        wins++;
        const cart=model(test).forms.find(f=>f.kind==="box"&&f.mat==="mint");
        eq(cart.at[0],230-6.5*G);
      }
    }
    state=go(state,["weight"]);
  }
  assert.equal(wins,2);
});
lab("pendulum",({start,final,go,won,view})=>{
  const other=go(start,["wind",123,87,75,135,27,87],["stamp"],["wind",75,39,123,87],["stamp"],next);
  const advanced=go(start,["wind",123,87],["stamp"],["wind",75,135,27,87],["stamp"],["wind",75,39],next);
  eq(advanced.prior[0][0],4);eq(advanced.prior[0][2],3);
  for(const base of [other,final,advanced]){
    const origin=base.prior[0][2];
    let good=0;
    for(let i=0;i<=8;i++)for(let d=1;d<=8;d++){
      const alpha=Math.PI*d/4;
      const turn=["gap",Math.round(75+48*Math.sin(alpha)),Math.round(87-48*Math.cos(alpha))];
      const read=["reader",40+25*i,204];
      const s=go(base,turn,read);
      assert(S.same(s,go(base,read,turn)));
      const [,a,b]=s.base;
      eq(a,origin+i);eq(b-a,d);
      const right=a%4===1,expected=right&&d===4;
      // One lucky period setting is not enough: the half-period pair has to be compared first.
      assert.equal(won(s),false,"period setting alone cannot pass");
      const half=go(base,read,["gap",123,87]);
      assert.equal(half.base[6],right?1:0,"half-period comparison is recorded only from a rightward crossing");
      const viaHalf=go(base,read,["gap",123,87],turn);
      assert.equal(won(viaHalf),expected);if(expected)good++;
      if(d===2&&a%2)assert(view(s).reading.includes(right?"→ / ←":"← / →"));
    }
    assert(good>=2);
  }
});
lab("shm-energy",({start,go,won,view})=>{
  for(const [x,v]of [[-3,4],[-4,3],[3,-4],[4,-3]]){
    const ready=go(start,["state",155+18*x,116-18*v],next),a=Math.atan2(-v,x);
    const arc=(r=1,count=6)=>["coast",...Array.from({length:count},(_,j)=>{
      const t=a+r*(j+1)*Math.PI/4;return [Math.round(155+90*Math.cos(t)),Math.round(116+90*Math.sin(t))];
    }).flat()];
    for(let pos=-5;pos<=5;pos++)for(const y of [143,208]){
      const test=go(ready,["sensor",371+12*pos,y],arc());
      eq(test.base[0],-v);eq(test.base[1],x);
      assert.equal(won(test),pos===-v&&(y===143)===(x>0));
    }
    const s=go(ready,["sensor",371-12*v,x>0?143:208]);
    assert(!won(go(s,arc(-1,2))));assert(!won(go(s,arc(1,2))));
    assert(!won(go(s,["coast",155,116,...arc().slice(-2)])));
    assert(!won(go(s,arc(1,14))),"extra turn");
  }
});
lab("damped-oscillation",({go,won,final,model})=>{
  let matches=0;
  for(let i=0;i<81;i++){
    const schedule=Array.from({length:4},(_,j)=>Math.floor(i/3**j)%3);
    const program=go(final,["strip",...schedule.flatMap((s,j)=>[226+68*j,165+25*s])]);
    const factors=schedule.map(s=>2**-s);
    const e2=factors[0]*factors[1],e4=e2*factors[2]*factors[3];
    const amp=16*Math.sqrt(e4),mid=16*Math.sqrt(e2);
    for(let j=0;j<=4;j++){
      const measured=go(program,["budget",25+34*j,210]),expected=mid>=10&&amp===4&&e2===2**(j-4);
      eq(measured.base[5]**2,measured.base[4]);
      assert.equal(won(measured),expected);
      if(won(measured))matches++;
    }
  }
  assert.equal(matches,5);
});
lab("physical-pendulum",({final,go,won,model})=>{
  const solutions=[];
  for(let r of [20,30,40])for(let a=10;a<=80;a+=5)for(let b=10;b<=80;b+=5){
    const preset=go(final,["inertia",240+2.5*r,24]);
    const s=go(preset,["hang0",Math.round(240-a*2.5),93],["hang1",Math.round(240+b*2.5),93]);
    const ok=Math.abs(a-b)>=30&&a*b===r*r;
    assert.equal(won(s),ok);
    if(!ok)continue;
    solutions.push([r,a,b]);
    eq(go(s,["inertia",r===20?315:290,24]).base[3],0);
    const pointer=model(s).forms.find(f=>f.kind==="rod"&&f.mat==="glow"&&f.a[2]===9.5);
    eq(Math.atan2(116-pointer.b[1],123-pointer.b[0])*15/Math.PI,5*2*Math.PI*Math.sqrt((a+b)/980));
  }
  assert.equal(solutions.length,6);
});
lab("resonance-phase-lag",({final,go,won,view})=>{
  for(let i=1;i<=5;i++){
    const sample=go(final,["heads",263+27*i,165]);
    const phase=i*Math.PI/4;
    const measured=t=>5*Math.cos(t+Math.atan2(4,-3));
    eq(measured(phase)**2+measured(phase+Math.PI/2)**2,25);
    for(let a=-6;a<=6;a++)for(let b=0;b<=6;b++){
      const t=go(sample,["force",119+a*16,144-b*16]);
      const fit=[phase,phase+Math.PI/2].every(q=>Math.abs(a*Math.cos(q)-b*Math.sin(q)-measured(q))<=.1);
      assert.equal(won(t),fit);
      assert.equal(fit,a===-3&&b===4);
    }
  }
  assert(!won(go(final,["force",71,80])),"paired observation required");
});
lab("spring-measure-k",({go,final,won,model})=>{
  const s=go(final,["calibrate",75,199]);let count=0;
  // Weight i pulls to the left of centre, weight j to the right.
  for(let i=1;i<=4;i++)for(let j=1;j<=4;j++)if(i!==j)
  for(let d=1;d<=4;d++)for(let e=1;e<=4;e++){
    const y=58+16*i*((5+d)*(5-e)+(5-d)*(5+e))/100;
    const measured=go(s,["load"+i,320-21*d,58],["load"+j,320+21*e,Math.round(y)]);
    const moment=j*e-i*d,ok=i+j===5&&moment===0;
    assert.equal(won(measured),ok);
    if(ok){
      count++;
      assert(!won(go(measured,["calibrate",92,199])));
      assert(!won(go(measured,["load"+i,199,210])));
    }
    const bar=model(measured).forms.find(f=>f.kind==="rod"&&f.a[0]===215&&f.b[0]===425);
    const height=F=>58+4*(4*F+2*Math.max(0,F-4));
    eq(bar.a[1],height((i+j)/2-moment/10));
    eq(bar.b[1],height((i+j)/2+moment/10));
  }
  assert.equal(count,4);
});
lab("gas",({final,go,won,view})=>{
  const arrow=(i,x,y)=>["pair"+i,262+104*i+Math.round(38*Math.sqrt(x)),125-Math.round(38*Math.sqrt(y))];
  let count=0;
  for(let i=0;i<625;i++){
    const [a,b,c,d]=Array.from({length:4},(_,j)=>Math.floor(i/5**j)%5);
    const s=go(final,arrow(1,c,d),arrow(0,a,b));
    const expected=a+c===4&&b+d===4&&a+b===5;
    eq(s.base[1],150*(a+c));eq(s.base[3],150*(b+d));
    assert.equal(won(s),expected);
    if(won(s))count++;
  }
  assert.equal(count,4);
  const anisotropic=go(final,arrow(0,3,2),arrow(1,2,1));
  assert(view(anisotropic).reading.includes("1.25")&&!won(anisotropic));
});
lab("thermo1",({final,go,won,view})=>{
  const route=(...volumes)=>["stroke",...volumes.flatMap(v=>[362,188-56*(v-1)])];
  eq(final.prior[0][0],-100);
  for(let h=0;h<=2;h++)for(let delta=1;delta<=2;delta++){
    const load=go(final,["weights",439,165-55*h]),out=go(load,route(delta+1));
    eq(out.base[0],100*(h+1)*delta);assert(!won(out));
    const s=go(out,route(1));
    eq(s.base[0],100*h*delta);
    assert.equal(won(s),h*delta===2);
    assert(S.same(s,go(load,route(delta+1,1))));
  }
  const bad=go(final,["weights",439,110],route(3,2,3));
  eq(bad.base[1],1);assert(!won(bad));
  assert(won(go(bad,route(3,1))));
});
lab("heat-transfer",({start,go,view,final,won})=>{
  const panes=go(start,["scan",308,127,411,127]);
  assert.equal(view(go(panes,["patch",411,127])).controls.get("patch").value,"8 → 8°C");
  const fix=go(panes,["patch",308,127]);
  assert.equal(view(fix).controls.get("patch").value,"0 → 8°C");
  const both=go(fix,next);
  const full=go(both,["shade0",296,150]),partial=go(both,["shade1",360,125]);
  for(const s of [full,partial])assert(view(s).met&&view(s).reading.includes("12 + 12 W"));
  assert(view(partial).reading.includes(" / 8°C")&&view(full).reading.includes(" / 14°C"));
  const equal=go(final,["room",350,207],["shade1",360,150],["shade2",154,150],["shade0",50,150]);
  assert(won(equal));
  const cool=go(equal,["room",325,207]);
  assert(!won(cool)&&view(cool).hint.includes("漏熱已達標"));
});
lab("continuity-hydraulic",({final,go,won,view})=>{
  const y=d=>57+12*d,x=v=>v?89:165,move=(gate,p)=>["lever",x(gate),y(p)];
  function check(s){
    const [,p,h,l]=s.base;
    const reservoir=30+5*(p-h),pump=40-5*p,lift=h*.25*20;
    assert(Math.min(reservoir,pump,lift)>=0);
    eq(reservoir+pump+lift,70);
    assert.equal(won(s),!l&&lift===65&&pump>=5);
  }
  for(let i=1;i<=8;i++)for(let j=0;j<=i;j++){
    const a=go(final,move(1,i)),b=go(a,move(0,i),move(0,j));
    const d=Math.max(j,i-6);
    eq(b.base[1],d);eq(b.base[2],i);check(b);
    for(let h=d;h<=8;h++){
      const c=go(b,move(1,d),move(1,h));
      eq(c.base[2],i+h-d);check(c);
    }
    const diagonal=go(a,move(0,j));
    eq(diagonal.base[3],i-Math.round((i+j)/2));check(diagonal);
  }
  const short=go(final,move(1,3),move(0,3),move(0,0),move(1,0),move(1,3),move(0,3),move(0,0),move(1,0),move(1,7));
  assert(won(short));
});
lab("atmospheric-pressure",({go,final,won,view})=>{
  const pull=(i,d,f)=>["sling"+i,182+(i?24:-24)*d,156-f];
  const set=go(final,["valve"],["pump"],["valve"]);
  let count=0;
  for(let left=50;left<=125;left+=5)for(let i=1;i<=4;i++)for(let j=1;j<=4;j++){
    const right=175-left;
    const s=go(set,pull(0,i,left),pull(1,j,right));
    const balance=i*left===j*right;
    assert.equal(won(s),balance);
    if(balance){
      count++;assert(view(s).reading.endsWith("0 / 0 N"));
      for(const b of [final,go(set,["valve"],["pump"],["valve"])])assert(!won(go(b,pull(1,j,right),pull(0,i,left))));
    }
  }
  assert.equal(count,4);
  assert(view(go(set,pull(0,3,105),pull(1,2,70))).reading.endsWith("-17.5 / 17.5 N"));
});
lab("metal-specific-heat",({final,go,view,won})=>{
  const socket=(i,n)=>{
    const a=Math.PI*(n-1)/7;
    return ["contact",Math.round(116+i*239-68*Math.cos(a)),Math.round(150+68*Math.sin(a))];
  };
  assert(view(final).reading.includes("— / —"));
  const count=[];
  for(let a=1;a<=8;a++)for(let b=1;b<=8;b++){
    const s=go(final,socket(0,a),socket(1,b));
    assert(S.same(s,go(final,socket(1,b),socket(0,a))));
    const x=a*225/(100*.45),y=b*225/(100*.9);
    assert(view(s).reading.includes(x+" / "+y+" K"));
    assert.equal(won(s),x===y&&x>=10&&x<=20);
    if(won(s))count.push(x);
  }
  assert.deepEqual(count,[10,15,20]);
});
lab("standing-wave",({final,go,view,won,diagram,model})=>{
  const records=s=>diagram(s).filter(f=>f.localName==="polyline"&&Number(f["stroke-width"])===1.65);
  assert.equal(records(final).length,0);
  for(const a of [6,12,18])for(const b of [8,16]){
    const pair=go(final,["probeA",48+16*a,22],["probeB",48+16*b,145],["capture"]);
    const traces=records(pair);assert.equal(traces.length,2);
    for(const f of [traces[0],traces[1]])assert(f.points.split(" ").length===65);
    const heights=p=>p.points.split(" ").map(point=>+point.split(",")[1]);
    eq(Math.max(...heights(traces[0])),200);eq(Math.min(...heights(traces[0])),200);
    const prev=go(pair,["tone"]);
    assert.equal(model(prev).forms.filter(f=>f.kind==="hoop"&&f.r===3.7).length,3);
    const done=go(prev,["capture"]);
    assert(won(done));assert.equal(records(done).length,4);
    assert.equal(records(go(done,["probeA",80,22])).length,2);
  }
});
lab("doppler",({final,go,won,view})=>{
  const X=x=>298+2*x;
  let count=0;
  for(let i=0;i<=80;i+=5)for(let j=0;j<=80;j+=5){
    const a=go(final,["drive",X(i),118,X(j),38]);
    assert(S.same(a,go(final,["drive",X(i),118],["drive",X(j),38])));
    assert(view(a).reading.includes((100+i)+" + "+(100+j-i)+" m"));
    const ok=(i===10||i===30)&&j===40;
    assert.equal(won(a),ok);if(ok)count++;
  }
  assert.equal(count,2);
  const straight=go(final,["drive",378,38]);
  eq(straight.base[3],20);assert(!won(straight));
  assert(won(go(straight,["rewind"],["drive",313,138,318,118,329,103,378,38])));
});
lab("beats",({final,won,go,view,model})=>{
  let count=0;
  for(let a=0;a<=20;a++)for(let b=0;b<=20;b++){
    const s=go(final,["stop0",34,Math.round(42+7.5*a)],["stop1",139,Math.round(42+7.5*b)]);
    eq(s.base[3],430+(a+b)/2);
    const marks=model(s).parts;
    eq(marks.find(z=>z.key==="stop0").at[1],35+3.6*a);
    eq(marks.find(z=>z.key==="stop1").at[1],35+3.6*b);
    const ok=(a===8&&b===12||a===12&&b===8);
    assert.equal(won(s),ok);
    if(ok){
      const traces=model(s).forms.filter(f=>f.kind==="path"&&f.mat==="glow");
      assert.equal(traces.length,2);
      for(const {points} of traces)for(const [,y]of points)eq(Math.abs(y-135),12);
      count++;
    }
    if(a===b&&a===8)assert(view(s).reading.includes("½ 2 Hz"));
  }
  assert.equal(count,2);
});
lab("resonance-tube",({final,won,go,view,spec})=>{
  // Keep the exhaustive V17 checks on its actual archived controls.
  const old=S.history(spec,[...spec.example.slice(0,4),["pick0",400,158]]).at(-1).state;
  eq(old.base[6],1);assert(view(old).controls.has("pick0"));
  const move=(i,j)=>["pick"+i,40+30*j,i?22:158],cap=["mouth"],tone=["fork"];
  let good=0;
  for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
    const base=go(old,move(0,i),move(1,j));
    eq(base.base[2],0);
    const open=go(base,cap),closed=go(base,tone);
    eq(open.base[2],1);eq(closed.base[2],2);
    const s=go(open,tone,cap),r=go(closed,tone,cap);
    const expected=(i===2&&j===10||i===10&&j===2);
    assert.equal(won(s),expected);assert.equal(won(r),expected);
    if(won(s)){
      good++;eq(go(s,move(0,5)).base[2],2);
      assert(view(s).reading.includes("510 Hz"));
    }
  }
  assert.equal(good,2);
  let fresh=0;
  for(const i of [2,10])for(let j=1;j<12;j++)if(j!==i){
    const socket=["socket",40+30*j,i===2?20:151];
    const base=go(final,socket,["bridge",367,201]);
    const open=go(base,["gate"]),closed=go(base,["forkTap"]);
    eq(open.base[2],1);eq(closed.base[2],2);
    const a=go(open,["forkTap"],["gate"]),b=go(closed,["forkTap"],["gate"]);
    const expected=i+j===12;
    assert.equal(won(a),expected);assert.equal(won(b),expected);
    assert(!won(go(a,["bridge",443,201])));
    if(expected){fresh++;eq(go(a,["socket",190,20]).base[2],2);}
  }
  assert.equal(fresh,2);
});
lab("air-column-resonance",({final,start,go,model,view,won})=>{
  const move=(...lengths)=>["sweep",...lengths.flatMap(j=>[154,Math.round(40+2.2*j)])];
  const span=q=>["spacing",211+12*(q-6),208];
  const earlier=go(start,["level",154,195,154,84],["mark"],["level",154,128],next);
  for(const offset of [-4,-2,-1,0,1,2,4]){
    const rough=go(start,["level",154,84+offset]);
    eq(rough.base[0],20);
    const free=go(start,["level",104,84+offset]);
    eq(free.base[0],Math.round((44+offset)/2.2));
  }
  for(const x of [104,154]){
    const s=go(final,move(11,65),["sweep",x,156]);
    eq(s.base[0],x===154?51:53);
    const end=go(final,["sweep",x,150]);
    eq(end.base[0],50); // A partial pass cannot reveal the unsampled peak.
  }
  for(const base of [final,earlier]){
    for(const e of [17,51]){
      for(const q of [16,17,18])for(const l of [15,17])for(const h of [51,54]){
        const s=go(base,move(l,h,e),span(q));
        assert.equal(won(s),q===17&&l<17&&h>51);
        assert(view(s).reading.includes("100%"));
        const line=model(s).forms.find(f=>f.kind==="path"&&f.mat==="glow"&&f.points[0][0]>270);
        eq(line.points[0][0],278+l);eq(line.points.at(-1)[0],278+h);
      }
    }
  }
  assert(!won(go(earlier,span(17),move(66,51))),"old scan is not evidence at a different frequency");
});
lab("echo-ultrasound",({go,final,won,model})=>{
  const column=[90,80,70,85,100,115,130,115,100];
  const trace=o=>["track",...column.flatMap((t,i)=>[68+45*i,25+t+o])];
  const dense=go(final,trace(0));
  const basic=go(final,["track",68,115,158,95,338,155,428,125]);
  assert(S.same(dense,basic));assert(won(basic));
  for(const offset of [-20,-10,-5,5,10,20]){
    const s=go(final,trace(offset));assert.equal(won(s),Math.abs(offset)===5);
    const n=model(s).forms.filter(f=>f.kind==="box"&&f.mat==="laser"&&f.at[2]===55).length;
    if(Math.abs(offset)===10)assert.equal(n,27,"an extra layer is read on the edge");
  }
  const last=go(basic,["track",428,135]);
  assert(!won(last)&&won(go(last,["track",428,125])));
});
lab("seismic-triangulation",({go,final,won,view})=>{
  const graph=(t,d)=>["travel",317+8*t,163-12*d],mark=(x,y)=>["epicentre",22+13*x,16+13*y],show=["reveal"];
  const sites=[[6,5],[10,12],[13,8]],data=final.base;
  for(const i of [0,1,2]){
    const P=data[1+2*i],S=data[2+2*i];
    eq(P-(S-P),1);eq(S-2*(S-P),1);
  }
  const forecast=go(final,graph(13,6));
  let solutions=0;
  for(let x=1;x<=19;x++)for(let y=1;y<=15;y++){
    const d=sites.map(([p,q])=>Math.hypot(x-p,y-q));
    const target=d.every((v,j)=>v===5-j);
    const s=go(forecast,mark(x,y),show);
    assert.equal(won(s),target);if(target)solutions++;
  }
  assert.equal(solutions,1);
  const at=go(final,mark(10,8));
  for(let t=1;t<=18;t++)for(let d=1;d<=9;d++){
    const s=go(at,graph(t,d),show);
    assert.equal(won(s),t===13&&d===6);
  }
  assert(!won(go(at,graph(13,6),show,graph(13,6))));
});
lab("noise-barrier",({final,go,won,view,model})=>{
  const swap=["horn",424,170],back=["horn",56,170];
  for(let d=7;d<=13;d++)for(let i=0;i<2;i++){
    const bottom=i?"b":"a",upper=i?"a":"b";
    const s=go(final,[upper,i?300:180,145],[bottom,40+20*d,185]);
    assert.equal(won(s),d===9);
    const other=go(s,swap);
    assert.equal(won(other),d===11);
    for(const [frame,x] of [[s,40],[other,440]]){
      const forms=model(frame).forms,ring=forms.find(f=>f.kind==="hoop"&&f.mat==="glow");
      eq(ring.at[0],x);eq(ring.at[1],195);
      const ray=forms.find(f=>f.kind==="path"&&f.points[0][1]===195&&f.points[0][0]===x);
      eq(ray.points.at(-1)[1],115);eq(ray.points.at(-1)[0],480-x);
    }
    const first=go(final,swap,[upper,i?300:180,145],[bottom,40+20*d,185]);
    assert(S.same(other,first));assert(S.same(s,go(other,back)));
  }
});
lab("resonance-tube-sound-speed",({final,go,won})=>{
  const piston=["piston",212,171],lip=["end",346,110],sound=["tone"];
  for(const [i,hz]of [340,425].entries())for(let d=30;d<=55;d++){
    const s=go(final,["dividers",52+8*(d-30),101+28*i]);
    eq(s.base[4],2*hz*d/100);
    const test=go(s,piston,lip);
    assert(!won(test));
    const ok=won(go(test,sound));
    assert.equal(ok,d===(i?40:50));
    if(ok){
      assert(!won(go(test,["end",360,110],sound)));
      assert(!won(go(test,["piston",220,171],sound)));
    }
  }
});
lab("sound-interference",({start,view,final,go,won,model})=>{
  for(let a=1;a<=11;a++){
    const docked=go(start,["dock",60+30*a,61]);
    for(let e=a;e<=11;e++){
      const x0=60+30*a,x=60+30*e;
      const sparse=go(docked,["listen",x,169,270,169]);
      const dense=go(docked,["listen",...Array.from({length:26},(_,j)=>[Math.round(x0+(x-x0)*j/25),169]).flat(),270,169]);
      const pair=go(docked,["listen",x,169],["listen",270,169]);
      assert(S.same(sparse,dense)&&S.same(dense,pair));
      assert.equal(view(sparse).met,a===6&&e>=8);
      const envelope=model(sparse).forms.find(f=>f.kind==="path"&&f.mat==="glow");
      if(a===6&&e===8){
        eq(envelope.points.at(-1)[1],214);
        eq(envelope.points[48][1],177);
        assert(!view(go(sparse,["dock",210,61])).met);
      }
    }
  }
  let matches=0;
  for(let i=2;i<=22;i++)for(let p=0;p<=8;p++){
    const position=["rack",60+15*i,61],delay=["loop",424-25*p,209];
    const s=go(final,position,delay),r=go(final,delay,position);
    assert(S.same(s,r));
    const [a,b]=s.base.map(x=>x/2);
    eq(a+b,6);
    const amplitude=x=>Math.abs(Math.cos(Math.PI*(x-(6-x+p/4))/2));
    const ok=Math.abs(b-a)===1.5&&amplitude(a)>.999&&amplitude(b)<.001;
    assert.equal(won(s),ok);
    if(ok){
      matches++;
      const curve=model(s).forms.find(f=>f.kind==="path"&&f.mat==="glow");
      eq(Math.abs(curve.points[24*a][1]-116),27);eq(curve.points[24*b][1],116);
    }
  }
  assert.equal(matches,2);
});
lab("sound-vacuum",({go,view,model,final})=>{
  const set=d=>["insulator",223-12*d,145],stroke=["stroke",410,20];
  let state=go(final,["vent"]);
  for(let k=0;k<=4;k++){
    if(k)state=go(state,stroke);
    for(let d=0;d<=8;d++)for(let g=0;g<=40;g+=2){
      const s=go(state,set(d),["bridge",Math.round(44+9.8*g),212]);
      const text=view(s).reading;
      const estimate=+(text.match(/I\* ([\d.]+)%/)||[])[1];
      const measured=+(text.match(/I = ([\d.]+)%/)||[])[1];
      const target=(100-g/2)*10**-k+g/2*(1-.99*d/8);
      assert(Math.abs(target-estimate)<.00051);
      if(g===20)eq(estimate,measured);
      if(g===10&&k===1&&d===0)assert(estimate<measured);
    }
  }
});
lab("snell",({start,go,won,view,model})=>{
  const point=view(go(start,["lamp",160,30])).controls.get("receiver");
  for(let v=288;v<=305;v++){
    const [x]=S.pointer(point,[v,216]),p=240+90/Math.sqrt(2*1.33**2-1);
    eq(x,Math.abs(v-p)>5?v:v<p?Math.floor(p):Math.ceil(p));
    eq(S.pointer(point,[v,142])[0],v);
  }
  for(let d=295;d<=298;d++){
    const ready=go(start,["lamp",160,30],["receiver",d,216],next,["medium"]);
    for(const h of [170,195,210,225,235,240,245,280]){
      const s=go(ready,["aperture",h,110]);
      const sine=1.5*(d-h)/Math.hypot(d-h,90);
      const top=sine>1?null:h-80*sine/Math.sqrt(1-sine*sine);
      const ray=model(s).forms.find(f=>f.kind==="path"&&f.mat==="sun");
      if(sine>1){
        assert(view(s).reading.includes("全反射"));
        eq(ray.points.at(-1)[0],2*h-d);
      }else if(top>18)eq(ray.points.at(-1)[0],top);
      let count=0;
      for(let x=30;x<=230;x+=5){
        const v=go(s,["align",x,30]),a=Math.abs(Math.atan((h-x)/80));
        const r=(h-x)/Math.hypot(h-x,80)/1.5;
        const hit=h+90*r/Math.sqrt(1-r*r);
        const ok=top>=30&&top<=230&&Math.abs(top-x)<=6&&Math.abs(hit-d)<2&&a>=rad(50)&&a<=rad(60);
        assert.equal(won(v),ok);if(ok)count++;
      }
      if(h===235||h===240)assert(count>=1);
    }
  }
});
lab("mirror",({final,go,won,model})=>{
  for(let p=30;p<=65;p+=5)for(let h of [122,156,178,190]){
    const v=go(final,["object",220-p,183],["trace"],["eye",54,h]);
    const rays=model(v).forms.filter(f=>f.kind==="path"&&["sun","glow"].includes(f.mat));
    assert.equal(rays.length,2);
    for(const ray of rays){
      const [[x,y],[u,m],[a,b]]=ray.points;
      // Slope change at a near-axis concave mirror of focal length 100.
      eq((m-b)/(u-a)+(m-y)/(u-x),(m-134)/100);
      eq(m+(m-b)/(u-a)*(100*p/(100-p)),134-2400/(100-p));
    }
    const test=(x,y)=>won(go(v,["pin",x,y]));
    assert.equal(test(320,86),p===50&&h>=156);
    assert(!test(370,91)); // Collinear with the upper view only.
    if(p===50&&h>=156)assert(test(318,87));
  }
});
lab("lens-displacement",({start,final,go,won,view,model})=>{
  const photo=["photo"],at=p=>["slider",45+5*p,188];
  const repair=go(start,at(60),photo,at(15),photo,at(16));
  assert(view(repair).met);
  for(let p=8;p<=67;p++){
    const frame=go(final,at(p),photo);
    assert.equal(view(frame).controls.has("bulb"),p===60);
  }
  const exposed=go(final,at(60),photo);
  const [p,a,b]=exposed.base,d=Math.abs(a-b),f=(75**2-d**2)/300;
  eq(p,60);eq(f,12);
  for(let lens of [8,13,38,60,67])for(let c=0;c<=75;c++){
    const frame=go(exposed,["holder",45+5*lens,188],["bulb",45+5*c,29]);
    const gap=Math.abs(c-lens),rays=model(frame).forms.filter(f=>f.kind==="path"&&f.mat==="glow");
    assert.equal(won(frame),gap===f);
    assert.equal(rays.length,gap>=5?2:0);
    for(const ray of rays){
      const [[cx,cy],[lx,ly],[rx,ry]]=ray.points;
      eq(cx,45+5*c);eq(cy,103);eq(lx,45+5*lens);
      eq(rx-lx,40*Math.sign(lens-c));
      eq((ry-ly)/(ly-103),8/gap-8/f);
    }
  }
});
lab("polarization",({final,go,won,model,view})=>{
  const project=(i,a,b)=>["project"+i,Math.round((i===1?154:328)+65*Math.cos(rad(2*b-a))),Math.round(107-65*Math.sin(rad(2*b-a)))];
  const solutions=[];
  for(let p=-90;p<90;p+=15)for(let q=-90;q<90;q+=15){
    const s=go(final,project(1,0,p),project(2,p,q)),v=view(s);
    eq(s.base[0],p);eq(s.base[1],q);
    const I=Math.cos(rad(p))**2*Math.cos(rad(q-p))**2*Math.sin(rad(q))**2;
    if(won(s))solutions.push([p,q]);
    const frame=model(s);
    const bars=frame.forms.filter(f=>f.kind==="box"&&f.mat==="glow"&&f.at[1]===182&&f.at[0]>=362);
    eq(bars[0]?.w||0,66*I);
    for(const [i,prev,axis]of [[1,0,p],[2,p,q]]){
      const c=v.controls.get("project"+i),g=frame.parts.find(k=>k.key===c.key),x=i===1?154:328;
      const dx=(c.x-x)/65,dy=(107-c.y)/65;
      eq(dx,g.at[2]/49);eq(dy,(105-g.at[1])/49);
      eq(((dx+Math.cos(rad(prev)))**2+(dy+Math.sin(rad(prev)))**2)/4,Math.cos(rad(axis-prev))**2);
    }
  }
  assert.deepEqual(solutions,[[-30,-60],[30,60]]);
});
lab("grating",({start,final,go,won,model,view})=>{
  const limit=go(start,["plate"]);
  assert(!view(go(limit,["scan",70,27])).met); // Misses both first orders.
  const successes=new Set();
  for(let d=800;d<=1600;d+=100){
    const cartridge=go(final,["cassette",428,70+17*(16-d/100)]);
    eq(cartridge.base[0],d);
    for(const D of [30,43,79,116,152,178,185])for(let b=150;b<=220;b+=1){
      const at=go(cartridge,["film",70+D,b]);
      const hit=(m,w,offset)=>{
        if(m*w>=d)return false;
        const theta=Math.asin(m*w/d);
        return Math.abs(186-D*Math.tan(theta)-(b-offset))<=5;
      };
      const red=hit(1,650,66),violet=hit(2,400,104),ok=red&&violet&&d<1300;
      assert.equal(won(at),ok);
      if(ok)successes.add(d);
      if(b%10===0){
        const forms=model(at).forms;
        const lights=forms.filter(f=>f.kind==="ball"&&f.mat==="glow");
        assert.equal(lights.length,+red + +violet);
        const tangent=forms.filter(f=>f.kind==="hoop"&&f.at[0]===70&&f.at[1]===22);
        assert.equal(tangent.length,+(d%400===0||d%650===0));
      }
      if(d===1300&&D===178&&b===150)assert(red&&violet&&!won(at));
    }
  }
  assert.deepEqual([...successes],[900,1000,1100,1200]);
});
assert.equal(seen.size,29);
console.log(seen.size+" wave inquiries, "+steps+" active operations, "+legacy+" archived commands");
