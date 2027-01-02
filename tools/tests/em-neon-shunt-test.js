// node tools/tests/em-neon-shunt-test.js [--full]
// Separate the velocity selector, the shunted analyser and the two cups.
// Work in SI units until projecting the path, and use exact rational
// comparisons at the cup rims, independently of the displayed decimals.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" vs "+b),id="mass-spec";
const u=1.6605390666e-27,q=1.602176634e-19,Bs=.10;
const B0=20*u/q*100000/.1;
const radius=(mq,E,selector,B)=>mq*(E/selector)/B;
near(radius(2e-7,2000,.2,.2),.01);
near(radius(2e-7,2000,.2,.1),.02);
near(2*radius(2e-7,2000,.2,.1),.04);
assert.equal(B0.toFixed(3),"0.207");
function verdict(e,t,w,center,spacing){
  const A=[0,0,0],B=[0,0,0];
  for(let i=0;i<3;i++)for(let j=-6;j<=6;j+=2){
    if(!w||Math.abs(j)>w)continue;
    const offset=(20+i)*e*500+(j-center)*t;
    if(Math.abs(offset)<=5*t)A[i]++;
    if(Math.abs(offset-spacing*t)<=4*t)B[i]++;
  }
  return {A,B,ok:!A[0]&&!A[2]&&A[1]>=5&&!B[0]&&!B[1]&&B[2]>=4};
}
for(const lang of ["","ja/"]){
  const env={},load=name=>Function("window",read(lang+"js/missions/"+name+".js"))(env);
  for(const file of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(file);
  const {studio:S,spatial:B,art:{tools:T}}=env.ProbeLab;
  let ink;
  for(const k of ["A","P","W","R","C"])T[k]=(...args)=>ink?.[k].push(args);
  for(const file of ["em-studio","em-solids","instruments"])load(file);
  const lab=S.labs.get(id),show=s=>S.frame(lab,s),start=show(lab.initial);
  const act=(v,...commands)=>{
    for(const a of commands){
      const s=S.act(v,a);assert(s,"unavailable "+a);v=show(s);
    }
    return v;
  };
  function inspect(v){
    ink={A:[],P:[],W:[],R:[],C:[]};show(v.state);
    const data=ink;ink=null;
    return {...B.build(id,v),data};
  }
  const choose=e=>["field",40+19*(e-16),149],cup=x=>["cup",Math.round(50+3.8*(x-180)),215];
  const next=["@next"];
  const timeline=S.timeline(lab),demo=S.history(lab,lab.example);
  assert.equal(B.build(id,{...start,atlas:true}).parts.length,4);
  assert.equal(demo.length,7);assert(!demo.some(s=>s.earlier));assert(show(demo.at(-1).state).won);
  assert.deepEqual([lab.evidence.first,lab.evidence.second].map(t=>{
    const node=timeline.seek(t);assert(node.chapter&&!node.changed);
    return demo[node.index].state.base;
  }),[[205,6,20,195,1050,219],[205,4,20,195,1050,219]]);
  for(const revision of ["","-0353","-1457","-1653"]){
    const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+revision+".json"))[id];
    for(let j=0;j<=proof.length;j++){
      const {steps,proof:p}=S.load(lab,JSON.stringify({actions:proof.slice(0,j),proof}));
      assert.equal(steps.length,j+1);assert.deepEqual(p,proof);
      if(revision==="-1653"){
        assert(S.same(steps[j].state,demo[j].state));
        if(j>2)assert(!show(steps[j].state).archive);
      }
    }
  }
  const trial=show(demo[3].state);
  for(const key of ["sector","magnet"]){
    assert.equal(S.act(trial,[key,254,168]),null);
    assert(trial.legacyControls.has(key));
  }
  assert.equal(S.load(lab,JSON.stringify({proof:lab.example.slice(0,5)})).proof,null);
  const oldHalf=[...lab.example.slice(0,3),["sector",44,168]];
  const resumed=show(S.load(lab,JSON.stringify({actions:oldHalf})).steps.at(-1).state);
  assert(act(resumed,...lab.example.slice(3)).won);
  // Faster ions can be separated without closing the slit. The reference
  // cup can be fixed before the shunt is pulled, in either language.
  const alternate=act(start,cup(240),choose(24),next,["monitor",260,42],["shunt",324,166]);
  assert(alternate.won);assert.equal(alternate.state.base[1],6);
  // The 2R annotation, end mark and trajectory must appear together.
  for(let e=16;e<=28;e++){
    const v=act(start,choose(e)),{data,forms}=inspect(v),speed=500*e/Bs;
    const pass=speed===100000||speed===120000;
    const chord=data.W.filter(r=>r[2]==="2R");
    const trace=data.P.filter(([pts])=>pts.length===37&&pts[0][0]===318);
    const track=forms.filter(f=>f.kind==="path"&&f.points.length===49);
    const arrows=forms.filter(f=>f.kind==="rod"&&f.mat==="chalk"&&f.end===0&&f.b[0]===382);
    assert.equal(chord.length,+pass);assert.equal(trace.length,+pass);
    assert.equal(track.length,+pass);assert.equal(arrows.length,2*pass);
    assert.equal(v.reading.includes("2R "),pass);
    if(!pass){assert(!v.met);continue;}
    const mm=1000*radius(20*u/q,e*500,Bs,B0);
    near(+v.reading.match(/2R ([\d.]+) cm/)[1],mm/5);
    near(chord[0][1],77+mm/4);
    const verify=(pts,x,y,k)=>{
      const r=k*mm;
      for(const [X,Y] of pts){
        near(Math.hypot(X-x,Y-y-r),r);
        assert(X>x-1e-8);
      }
      near(pts[0][0],x);near(pts[0][1],y);
      near(pts.at(-1)[0],x);near(pts.at(-1)[1],y+2*r);
    };
    verify(trace[0][0],318,77,1/4);verify(track[0].points,288,73,.52);
    near(Math.abs(arrows[1].b[1]-arrows[0].b[1]),1.04*mm);
    for(const delta of [-6,-5,0,5,6])assert.equal(act(v,cup(2*mm+delta)).met,Math.abs(delta)<=5);
  }
  // Grab the actual plate in either projection. Test a camera angled
  // each way. The shunt must never alter the retained selector reading.
  let paths=0,targets=0;
  for(const e of [20,24]){
    const v=act(start,cup(10*e),choose(e),next);
    const retained=new Map();
    for(let d=-5;d<=5;d++){
      const center=e*10+d;
      const trial=act(start,cup(center),choose(e),next);
      retained.set(center,trial.state.prior);
      const rail=38+6*(d+21+26);
      for(let delta=10;delta<=21;delta++){
        const v=act(trial,["monitor",38+6*(d+delta+26),42]);
        const {data}=inspect(v);
        const [x,y]=data.W.find(t=>t[2]==="B"),speed=data.W.find(t=>String(t[2]).endsWith(" km/s"));
        assert(x>=rail+24&&x<390&&y-speed[1]>=26);
        assert(x-v.controls.get("monitor").x>=24);
      }
    }
    const hand=inspect(v).parts.find(g=>g.key==="shunt");
    assert.equal(hand.points.length,41);
    for(const sign of [-1,1]){
      const project=([x,y,z])=>{
        const w=1+sign*(x-240)*.00065;
        return [.5+(x-240+sign*.16*z)/(590*w),.5+(y-120-.11*z)/(410*w),0,w];
      };
      const guide=B.guide(hand,project,280,244);
      for(const [i,point] of hand.points.entries()){
        const [x,y]=project(point);
        const p=guide.read((280*x-guide.start.x)*guide.gain,(244*y-guide.start.y)*guide.gain);
        assert.equal(act(v,["shunt",...p.value]).state.base[4],1000+2*i);
      }
    }
    for(const [i,[grip,,,x,y]] of hand.points.entries()){
      const t=1000+2*i;
      if(i)assert(grip-hand.points[i-1][0]>3.8);
      const moved=act(v,["shunt",...S.pointer(v.controls.get("shunt"),[x,y])]);
      assert.deepEqual(moved.state.base,[10*e+5,6,e,10*e-5,t,10*e+19]);
      assert.deepEqual(moved.state.prior,v.state.prior);
      const {forms,parts,data}=inspect(moved),control=moved.controls.get("shunt");
      near(grip,control.x);near(grip,parts.find(p=>p.key==="shunt").at[0]);
      const plate=forms.find(s=>s.kind==="box"&&s.w===168&&s.mat==="steel"&&s.at[1]===207);
      const strip=data.R.find(t=>t[2]===168&&t[3]===26);
      near(grip,plate.at[0]+plate.w/2);near(grip,strip[0]+strip[2]);
      const p=(216-strip[0])/strip[2];
      // Common reluctance 1, gap conductance 1 and parallel branch .16p.
      // At fixed excitation the gap flux ratio is 2.16/(2+.16p).
      const Ba=B0*2.16/(2+.16*p);
      near(Ba/B0,t/1000);
      assert.equal(control.value,"Bₐ/B₀ "+t/1000);
      const arrows=data.A.filter(a=>a[1]===158&&a[3]===174);
      for(const a of arrows)assert(a[0]>=strip[0]&&a[0]<=216);
      if(i===0)assert(arrows.length);if(i===40)assert(!arrows.length);
      const band2=data.R.find(a=>a[1]===155&&a[3]===22);
      const band3=forms.find(s=>s.kind==="box"&&s.mat==="#183658"&&s.at[1]===207);
      near(band2?.[2]||0,168*p);near(band3?.w||0,168*p);
      const tracks=forms.filter(f=>f.kind==="path"&&f.points.length===55);
      assert.equal(tracks.length,21);
      const ideal=[];
      for(const r of tracks){
        const [X,Y,Z]=r.points[0],m=20+Z/3,offset=(X-47)/1.22;
        const R=1000*radius(m*u/q,500*e,Bs,Ba);
        for(const [x,y] of r.points)near(Math.hypot(x-X-R*1.22,y-Y)/1.22,R);
        near((r.points.at(-1)[0]-47)/1.22,offset+2*R);
        near(r.points.at(-1)[1],Y);
        ideal.push(38+6*(offset+2*R-e*10+26));
        paths++;
      }
      // Expand superposed hits before comparing both magnified strips.
      const dots=data.C.filter(c=>c[2]===4&&c[0]<400).map(c=>c[0]);
      const peaks=forms.filter(f=>f.kind==="box"&&f.w===4.6)
        .flatMap(f=>Array(Math.round(f.h/10.4)).fill(f.at[0]));
      ideal.sort((a,b)=>a-b);
      for(const seen of [dots,peaks]){
        assert.equal(seen.length,21);
        seen.sort((a,b)=>a-b).forEach((x,j)=>near(x,ideal[j]));
      }
      const result=verdict(e,t,6,e*10,19);
      assert(moved.reading.endsWith("A "+result.A.join(" / ")+" · B "+result.B.join(" / ")));
      assert.equal(moved.won,result.ok);
      if(!lang&&process.argv.includes("--full")){
        for(let center=e*10-5;center<=e*10+5;center++)for(let w=0;w<=7;w++)for(let d=10;d<=21;d++){
          const q=show({base:[center+5,w,e,center-5,t,center+d],prior:retained.get(center)});
          const r=verdict(e,t,w,center,d);
          assert(q.reading.endsWith("A "+r.A.join(" / ")+" · B "+r.B.join(" / ")));
          assert.equal(q.won,r.ok);targets++;
        }
      }
    }
    const closed=inspect(act(v,["slit",438,112]));
    assert(!closed.forms.some(t=>t.kind==="path"&&t.points.length===55));
  }
  console.log(lang||"zh/", "13 E, 2 beams, 41 field settings,",paths,"arcs, 4 archived proofs,",targets,"full cup cases");
}
