// node tools/tests/em-clamp-test.js
// Verify what actually passes through the DC clamp and keep the measured
// reference currents distinct from those on the adjustable wire.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="resistors";
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const near=(x,y)=>Math.abs(x-y)<1e-7;
function check(prefix){
  const page={},load=f=>Function("window",read(prefix+"js/missions/"+f+".js"))(page);
  for(const f of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(f);
  const {studio:S,spatial:B,art:{tools:T}}=page.ProbeLab;
  let draw;
  for(const name of ["A","C","P","W","R","L"])T[name]=(...args)=>draw?.[name].push(args);
  for(const f of ["em-studio","em-solids","instruments"])load(f);
  const spec=S.labs.get(id),frame=s=>S.frame(spec,s),start=frame(spec.initial);
  const go=(v,...commands)=>{
    for(const command of commands){
      const next=S.act(v,command);assert(next,String(command));v=frame(next);
    }
    return v;
  };
  const look=v=>{
    draw={A:[],C:[],P:[],W:[],R:[],L:[]};
    frame(v.state);const g=draw;draw=null;
    return {...B.build(id,v),g};
  };
  const positions=[[141,178],[91,118],[258,66],[258,165]];
  const pick=n=>["pickup",positions[n][0],positions[n][1]+(n?21:32)];
  const reference=[3,2,1],currentAtY=new Map([[170,3],[186,-3],[118,3],[66,2],[165,1]]);
  const same2=(u,v)=>u[0]===v[0]&&u[1]===v[1];
  function inspect(v){
    const [loc,mask]=v.state.base,[x,y]=positions[loc];
    const {forms,g,parts}=look(v),jaw=forms.find(t=>t.kind==="hoop"&&t.mat==="brass"&&same2(t.at,[x,y]));
    assert.deepEqual(jaw.normal,[1,0,0]);
    const leads=forms.filter(t=>t.kind==="rod"&&
      t.a[2]===jaw.at[2]&&t.b[2]===jaw.at[2]&&t.a[1]===t.b[1]&&
      (t.a[0]-x)*(t.b[0]-x)<0&&Math.abs(t.a[1]-y)+t.r<jaw.r-jaw.t);
    const levels=leads.map(t=>t.a[1]).sort((a,b)=>a-b);
    assert.deepEqual(levels,loc?[y]:[170,186]);
    const current=levels.reduce((sum,k)=>sum+currentAtY.get(k),0);
    const text=current+" A";
    assert(g.W.some(([a,b,w])=>a===214&&b===202&&w===text));
    assert(g.C.some(([a,b,r])=>a===x&&b===y&&r===17));
    const p=parts.find(q=>q.key==="pickup");
    assert.equal(p.kind,"pad");assert(p.label.endsWith(text));
    assert(v.controls.get("pickup").value.endsWith(text));
    assert.deepEqual(p.at.slice(0,2),pick(loc).slice(1));
    const guide=B.guide(p,([x,y])=>[x/480,y/240,0,1],288,144);
    for(let target=0;target<=3;target++){
      const [,u,w]=pick(target),point=guide.read((u-p.at[0])*.6*guide.gain,(w-p.at[1])*.6*guide.gain);
      assert.deepEqual(point.value,[u,w]);
    }
    for(let i=0;i<3;i++){
      const seen=!!(mask&1<<i);
      assert.equal(parts[i].label.includes(" A")&&parts[i].label.includes(String(reference[i])),seen);
      assert(v.reading.includes("ABC"[i]+" "+(seen?reference[i]+" A":"—")));
    }
    assert.equal(v.met,!!((mask&1)&&(mask&6)));
    return current;
  }
  assert.equal(inspect(start),0);
  const {forms,g}=look(start);
  // Both directions are physically wired back to separate battery poles.
  // The sign is established from the wire path, not rod insertion order.
  const routes=[
    [[42,158],[100,158],[100,170],[190,170],[190,145],[42,145],[42,118],[110,118]],
    [[436,118],[462,118],[462,215],[190,215],[190,186],[100,186],[100,212],[42,212]]
  ];
  for(const points of routes)for(let i=1;i<points.length;i++){
    const [p,q]=points.slice(i-1,i+1);
    assert(forms.some(o=>o.kind==="rod"&&o.a[2]===8&&o.b[2]===8&&
      (same2(o.a,p)&&same2(o.b,q)||same2(o.a,q)&&same2(o.b,p))),JSON.stringify([p,q]));
  }
  for(const [h,d]of [[170,1],[186,-1]]){
    assert(g.P.some(([points])=>points.some(([x,y],i)=>i&&y===h&&points[i-1][1]===y&&
      Math.sign(x-points[i-1][0])===d&&(x-141)*(points[i-1][0]-141)<0)));
    assert(g.A.some(([x,y,u,w])=>y===h&&w===h&&Math.sign(u-x)===d));
    assert(forms.some(o=>o.kind==="rod"&&o.end===0&&o.a[1]===h&&o.b[1]===h&&Math.sign(o.b[0]-o.a[0])===d));
  }
  const hand=go(start,pick(1));
  assert.equal(inspect(hand),3);assert.equal(inspect(go(hand,pick(0))),0);
  const missed=go(hand,["pickup",428,132]);assert.equal(inspect(missed),0);
  assert.equal(missed.state.base[1],1);
  for(let i=1;i<=3;i++)for(let j=1;j<=3;j++){
    const v=go(start,pick(i),pick(j));assert.equal(inspect(v),reference[j-1]);
    assert.equal(v.met,(i===1)!==(j===1));
    assert.equal(inspect(go(v,pick(0))),0);
  }
  assert.equal(S.act(start,["clamp",91,139]),null);
  assert.equal(S.act(start,["sense",91,139]),null);
  const demo=S.history(spec,spec.example);
  assert.equal(demo.length,8);assert(frame(demo.at(-1).state).won);
  const e=spec.evidence,node=t=>frame(demo[S.timeline(spec).seek(t).index].state);
  assert.equal(inspect(node(e.first)),3);assert.equal(inspect(node(e.second)),2);
  const strip=go(hand,pick(2),["@next"]);
  const show=(v,original)=>{
    assert(v.reading.includes(original));
    const {g,forms,parts}=look(v),[,,a,b,c,connected]=v.state.base,n=b+c;
    const voltage=c<=0?a/(a+b-n):a/(a+1/(1/b+1/c));
    const total=18*voltage/a,upper=c<=0?0:total*c/n,lower=total-upper;
    const readout=(key,re)=>parts.find(p=>p.key===key)?.label.match(re);
    for(const [x,y,value]of [[164,53,total],[328,13,upper],[328,210,lower]]){
      const text=g.W.find(t=>t[0]===x&&t[1]===y)[2];
      if(connected)assert(Math.abs(+text.match(/([\d.]+) A$/)[1]-value)<.00501,text);
      else assert(text.endsWith("—"),text);
    }
    if(connected){
      assert(Math.abs(+readout("slideA",/([\d.]+) A$/)[1]-total)<.00501);
      assert(Math.abs(+readout("returnTap",/([\d.]+) A$/)[1]-lower)<.00501);
      const arm=parts.find(p=>!p.key&&/^B [\d.]+ A$/.test(p.label));
      assert(Math.abs(+arm.label.split(" ")[1]-upper)<.00501);
    }else{
      assert(!parts.some(p=>/[\d.] A$/.test(p.label)));
    }
    const feed=30+13*b;
    const arrows=g.A.filter(([x,y,xx])=>x===342&&y===feed&&xx===342);
    const tips=forms.filter(o=>o.kind==="rod"&&o.end===0&&o.b[0]===347&&o.b[2]===30);
    const directions=!connected||!c?[]:c>0?[-1,1]:[-1];
    assert.deepEqual(arrows.map(t=>Math.sign(t[3]-feed)).sort(),directions);
    assert.deepEqual(tips.map(o=>Math.sign(o.b[1]-feed)).sort(),directions);
    const expected=[upper,lower].slice(c>0?0:1);
    for(const [i,t]of arrows.entries())assert(near(t[5],2+2*expected[i]/total));
    for(const [i,t]of tips.entries())assert(near(t.r/2.45,1.3+1.65*expected[i]/total));
  };
  let tested=0,wins=0;
  for(const a of [1,4,10])for(let b=1;b<=11;b++)for(let n=1;n<=12;n++){
    const setting=go(strip,["slideA",110+12*(a-1),85],["brush",285,30+13*b],["returnTap",373,30+13*n]);
    const closed=go(setting,["compare"]);
    for(const v of [setting,closed])show(v,"A 3 A · B 2 A · C — · U∥ 6 V");
    assert.equal(closed.won,a===4&&b===3&&n===9);
    tested++;wins+=+closed.won;
  }
  assert.equal(wins,1);
  const c=go(start,pick(3),pick(1),["@next"],["compare"]);
  show(c,"A 3 A · B — · C 1 A · U∥ 6 V");
  show(go(c,["brush",285,69]),"A 3 A · B — · C 1 A · U∥ 6 V");
  for(const tag of ["","-0353","-1457","-1653"]){
    const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
    const saved=S.load(spec,JSON.stringify({actions:proof.slice(0,2),proof}));
    assert.deepEqual(saved.proof,proof);assert(frame(saved.steps.at(-1).state).met);
  }
  console.log(prefix||"zh",tested,"wire configurations, signed aperture, all pickup orders, 4 previous proofs");
}
check("");check("ja/");
