// The instrument, numerical readout and 3D hardware must agree at the
// boundaries of the measured region, including incomplete observations.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
const load=name=>vm.runInContext(fs.readFileSync("js/missions/"+name+".js","utf8"),ctx,{filename:name});
["engine","scene","studio","spatial"].forEach(load);
const {studio:S,spatial:B,art}=ctx.window.ProbeLab;
let labels=[];
art.tools.W=(x,y,t)=>labels.push(String(t));
["wave-studio","wave-solids"].forEach(load);
let labs=0,frames=0;
function lab(id,check){
  const spec=S.labs.get(id),history=S.history(spec,spec.example);
  const final=history.find(s=>s.state.prior.length===spec.stages.length-1).state;
  function view(state){
    labels=[];
    const frame=S.frame(spec,state);
    const {forms}=B.build(id,frame);
    assert(!/NaN|Infinity|undefined/.test(frame.reading+" "+labels.join(" ")),id);
    frames++;
    return {...frame,forms,labels};
  }
  const go=(state,...actions)=>actions.reduce((s,a)=>{
    const live=S.frame(spec,s);
    let next=S.act(live,a);
    if(live.legacyControls.has(a[0])){
      const archive={"air-column-resonance":["valve"],"viscosity-reynolds":["ink"],"dispersion":["left","right"],"fiber-optics":["coat","loss"],"lens-focal-measurement":["pin"]};
      assert(archive[id]?.includes(a[0]),id+" unexpected legacy control");
      assert.equal(next,null,id+" replay command leaked");
      next=S.history({...spec,initial:s},[a])[1]?.state;
    }
    assert(next,id+" unavailable "+a);
    return next;
  },state);
  assert.equal(history.length,spec.example.length+1,id);
  for(const [i,{state}] of history.entries()){
    assert.equal(view(state).won,i===history.length-1,id+" replay "+i);
    if(i)assert(!S.same(state,history[i-1].state),id+" redundant action");
  }
  check({start:spec.initial,final,view,go});
  labs++;
}

lab("viscosity-reynolds",({start,go,view})=>{
  const dye=s=>view(s).forms.find(f=>f.kind==="path"&&f.mat==="uv");
  const speed=v=>["speed",115+88*(v-.5),175],ink=["ink"];
  const sample=go(start,ink),moved=go(sample,speed(4));
  assert(dye(sample).points.every(p=>p[1]===123));
  assert(!dye(moved));
  assert.match(view(moved).reading,/待注色.*Re 1000/);
  assert(dye(go(moved,ink)).points.some(p=>Math.abs(p[1]-123)>5));
  const b=go(moved,speed(1),["pipe"],ink,["@next"]);
  assert(dye(b));
  assert.match(view(b).reading,/Re 666\.67.*Re 1000/);
  assert(dye(go(b,speed(1))),"an unchanged speed keeps the previous B reading");
  const matched=go(b,speed(1.5));
  assert(!dye(matched)&&!view(matched).won,"a new speed requires a new injection");
  assert(view(go(matched,ink)).won);
});

lab("standing-wave",({final,go,view})=>{
  const capture=["capture"],tone=["tone"];
  assert.match(view(final).reading,/取樣 0\/4/);
  const pair=go(final,capture);
  assert.match(view(pair).reading,/取樣 2\/4.*B — \/ 0%/,"a node counts as a real measurement");
  assert(!view(pair).controls.get("capture").apply);
  const both=go(pair,tone,capture);
  assert.match(view(both).reading,/取樣 4\/4/);
  const moved=go(both,["probeA",336,22]);
  assert.match(view(moved).reading,/取樣 2\/4.*A — \/ —.*B 100% \/ 0%/);
  const movedB=go(moved,capture,["probeB",176,145]);
  assert.match(view(movedB).reading,/取樣 1\/4/);
  assert(view(go(movedB,capture,tone,capture)).won);
});

lab("reflection-boundary",({start,go,view})=>{
  const pulse=["go"],left=["left"],right=["right"];
  assert(!view(start).reading.includes("端點位移"));
  const first=go(start,pulse);
  assert(view(first).labels.some(s=>s.includes("+A → −A")&&s.includes("端點 0")));
  assert.equal(view(go(first,right)).reading,view(first).reading,"switching clamps cannot erase evidence");
  assert.match(view(go(first,pulse)).reading,/端點位移 −2A/);
  assert.match(view(go(start,right,pulse)).reading,/端點位移 \+2A/);
  assert(view(go(first,left,pulse)).met);
});

lab("air-column-resonance",({final,go,view})=>{
  const valve=l=>["valve",154,Math.round(40+2.2*l)];
  const second=v=>v.forms.some(f=>f.kind==="hoop"&&f.mat==="glow");
  for(const len of [40,45,58,59,60,61,65,72]){
    const scanned=go(final,valve(len)),v=view(scanned);
    assert(!v.won);
    assert.equal(second(v),len>60);
    if(len===60)assert.match(v.reading,/再降水位看峰後/);
    const trace=v.forms.find(f=>f.kind==="path"&&f.mat==="glow"&&f.points[0][0]>275);
    assert.equal(Math.max(...trace.points.map(p=>p[0])),278+len);
    const back=view(go(scanned,valve(60)));
    assert.equal(back.won,len>60);
    if(back.won)assert.match(back.reading,/ΔL = 40 cm.*已確認兩側下降/);
  }
});

lab("sound-vacuum",({start,final,go,view})=>{
  assert(!view(start).reading.includes("同壓"));
  const baseline=view(final);
  assert(baseline.labels.includes("有墊 9.1%")&&baseline.labels.includes("無墊 19%"));
  assert(!baseline.controls.get("record").apply);
  const stroke=["stroke",410,20];
  assert.equal(go(final,["stroke",410,50]).base[0],final.base[0],"a short stroke cannot pump");
  const low=go(final,stroke,stroke);
  assert(!view(go(low,["insulator",211,145])).controls.get("record").apply,"all eight supports must be exposed");
  const evacuated=go(low,["record"],["insulator",127,145]);
  assert.match(view(evacuated).reading,/I = 0\.19%.*同壓 9\.1% \/ 19%.*低壓底噪 10\.09%/);
  assert(!view(evacuated).won);
  assert(!view(go(evacuated,["bridge",230,212])).won);
  assert(view(go(evacuated,["bridge",240,212])).won);
});

lab("dispersion",({final,go,view})=>{
  const left=l=>["left",230+16*(l-46),77],right=r=>["right",230+16*(r-46),137];
  const spots=v=>v.forms.filter(f=>f.kind==="box"&&f.at[0]===405);
  const first=go(final,right(58),left(39));
  assert.equal(spots(view(first)).length,0,"touching an unmoved blade does not expose the lines");
  assert.match(view(first).reading,/再調左板曝光/);
  for(let a=47;a<=53;a++)for(let b=54;b<=58;b++){
    const shown=view(go(first,left(a),right(b)));
    const pass=[48,50,55,57].filter(v=>v>=a&&v<=b);
    assert.equal(spots(shown).length,pass.length);
    assert.equal(shown.won,String(pass)==="50,55");
  }
});

lab("fiber-optics",({start,final,go,view})=>{
  assert(!view(start).labels.some(t=>t.includes("原樣")));
  for(const [j,n] of [1.48,1.45,1.41,1.36].entries()){
    const coat=go(final,["coat",270+60*j,209]);
    for(let a=10;a<=30;a+=2){
      const v=view(go(coat,["aim",Math.round(110+33/Math.tan(Math.asin(Math.sin(a*Math.PI/180)/1.5))),154]));
      const guide=i=>Math.sin(i*Math.PI/180)**2<1.5**2-n**2;
      assert.equal(v.reading.includes("訊號漏光"),!guide(a));
      assert.equal(v.reading.includes("雜光導入"),guide(a+12));
      assert(v.labels.some(t=>t.includes("原樣 1.45")&&t.includes("22° 導 / 24° 漏")));
      assert(v.labels.some(t=>t.includes("現用 "+n+" · 上限")));
    }
  }
});

lab("lens-focal-measurement",({start,final,go,view})=>{
  const mirror=d=>["mirror",260+8*d,112],pin=p=>["pin",260-8*p,112];
  assert(view(go(start,mirror(18))).met);
  assert(!view(go(start,mirror(19))).met);
  for(let p=9;p<=27;p++)for(let d=6;d<=22;d++){
    const v=view(go(final,pin(p),mirror(d)));
    const y=34*(1+2*d*(1/p-1/15)),visible=Math.abs(y)<=75;
    const spots=v.forms.filter(f=>f.kind==="ball"&&f.mat==="sun");
    assert.equal(spots.length,visible?2:0);
    for(const dot of spots)assert(Math.abs(Math.abs(dot.at[1]-107)-Math.abs(y))<1e-9);
    assert.equal(v.reading.includes("Δ = "),visible);
    assert.equal(v.reading.includes("無法讀取"),!visible);
    assert.equal(v.won,p===15&&d<=8);
  }
});
console.log("Wave instrument evidence OK",labs,"labs",frames,"frames");
