// node tools/tests/em-inquiry-test.js
// The demonstration is one checked route. Each experiment below also
// exercises alternatives and counterexamples with an independent model.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),app={};
for(const name of ["engine","catalog","scene","studio","em-studio","spatial","em-solids"]){
  new Function("window",fs.readFileSync(path.join(root,"js/missions",name+".js"),"utf8"))(app);
}
const {studio:S,spatial:B}=app.ProbeLab;
const next=["@next"],close=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,a+" ≠ "+b);
const model=v=>B.build(v.spec.id,v);
let instruments=0,trials=0,anchors=0,replays=0,touch=0;
function check(v,pass){
  assert.equal(v.won,!!pass,v.spec.id+" "+v.state.base+" "+v.reading);
  trials++;
}
function walk(v,...steps){
  for(const a of steps){
    const n=S.act(v,a);
    assert(n,v.spec.id+" unavailable "+a);
    v=S.frame(v.spec,n);
  }
  return v;
}
function history(l,actions){
  const h=S.history(l,actions);
  assert.equal(h.length,actions.length+1,l.id+" truncated history");
  return S.frame(l,h.at(-1).state);
}
function bench(id){
  instruments++;
  const spec=S.labs.get(id),live=spec.example,start=S.frame(spec,spec.initial);
  const restore=route=>history(spec,route);
  function proof(route,old=false){
    const steps=S.history(spec,route);
    assert.equal(steps.length,route.length+1,id+" truncated example");
    for(const [i,{state}] of steps.entries()){
      const v=S.frame(spec,state),m=model(v),a=route[i];
      check(v,i===route.length);
      assert.equal(v.met,a?.[0]==="@next",id+" checkpoint "+i);
      if(!old)assert(!v.archive,id+" archived goal on a new route");
      const prefix=route.slice(0,i);
      const recovered=S.load(spec,JSON.stringify({actions:prefix,proof:route}));
      assert.deepEqual(recovered.proof,route);
      assert(S.same(recovered.steps.at(-1).state,state));
      if(a)assert.equal(S.load(spec,JSON.stringify({proof:prefix})).proof,null);
      replays++;
      for(const c of v.controls.values()){
        if(c.key==="@next"||!c.apply)continue;
        if(c.value!=null){
          assert.equal(typeof c.value,"string");
          assert(c.value.trim()&&!/NaN|undefined|Infinity|null/.test(c.value),id+" "+c.key+" invalid readout");
        }
        const p=m.parts.find(p=>p.key===c.key);
        assert(p&&(c.kind!=="drag"||p.kind&&p.points.length>1),id+" missing "+c.key);
        anchors++;
      }
      if(a&&v.legacyControls.has(a[0])){
        assert(old);
        assert.equal(S.act(v,a),null,id+" retired gesture accepted as live input");
      }
      if(!a||old)continue;
      const c=v.controls.get(a[0]);
      assert(c&&c.apply,id+" missing "+a);
      if(c.kind!=="drag")continue;
      for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(dx*dx+dy*dy<=5){
        const coords=a.slice(1).map((q,j)=>Math.max(0,Math.min(j%2?240:480,q+(j%2?dy:dx))));
        const action=[a[0],...(c.trace?coords:S.pointer(c,coords))];
        const test=walk(v,action,...route.slice(i+1));
        assert(test.won,id+" "+a+" too sensitive to "+action);
        touch++;
      }
    }
  }
  proof(previous[id],true);proof(live);
  const reach=phase=>walk(start,...live.slice(0,phase===0?0:live.map(a=>a[0]).reduce((p,k,i)=>k==="@next"?[...p,i+1]:p,[])[phase-1]));
  const challenge=reach(spec.stages.length-1);
  assert(!challenge.won);
  return {start,challenge,reach,restore,proof,spec,live};
}

const previous=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures/studio-20261230-1653.json"),"utf8"));

{
  const {challenge}=bench("coulomb");
  const center=walk(challenge,["sign"],["probe",190,120]);
  assert.equal(S.act(center,["right"]),null);
  assert(!walk(challenge,["probe",190,120]).controls.has("kick"));
  const kick=i=>["kick",Math.round(301+44*Math.cos(i*Math.PI/12)),Math.round(120-44*Math.sin(i*Math.PI/12))];
  const component=i=>{
    const t=i*Math.PI/12,c=Math.cos(t);
    return [[.02,1],[-.04,4]].reduce((v,[d,q])=>v+.009*q*(d*c+.004)/(d*d+.004**2+2*d*.004*c)**1.5,0);
  };
  let solved=0;
  for(let i=0;i<24;i++){
    const first=walk(center,kick(i));
    check(first,false);
    close(+first.reading.match(/Fᵣ ([+\d.\-]+)/)[1],component(i),.005001);
    for(let j=0;j<24;j++){
      const p=walk(first,kick(j)),right=Math.abs(Math.cos((i-j)*Math.PI/12))<1e-8;
      check(p,right&&component(i)*component(j)<0);solved+=Number(p.won);
    }
  }
  assert(solved>=8&&solved<48);
}

{
  const {challenge}=bench("ohms");
  for(let mask=0;mask<8;mask++)for(let v=5;v<=12;v++)for(let node=0;node<4;node++){
    let q=walk(challenge,["regulate",92+(v-5)*40,218],["tie",86+102*node,18]);
    for(let j=0;j<3;j++)if(!(mask>>j&1))q=walk(q,["r"+j]);
    const r=[2,3,5].map((r,j)=>mask>>j&1?r:0);
    const branch=[r[0]+r[1],r[1],0,r[2]][node];
    const eq=branch?1/(1/branch+1/7.5):0;
    const total=2+r[0]+r[1]+r[2]-branch+eq,current=v/total;
    const bypass=current*eq/7.5;
    const watts=r.map((r,j)=>r*(j<2?j>=node?current-bypass:current:node===3?current-bypass:current)**2);
    const answer=v===10&&Math.abs(current-1)<1e-8&&Math.max(...watts,7.5*bypass*bypass)<=4;
    check(q,answer);
    const data=q.reading.match(/[\d.]+/g).map(Number);
    for(const [j,n] of [current,2*current*current,total,...watts,7.5*bypass*bypass].entries())close(data[j],n,.00501);
    if(mask===7&&v===10&&[0,3].includes(node)){
      close(current,1);
      assert.equal(q.won,node===3);
    }
  }
}

{
  const {challenge}=bench("iv-measurement");
  const x=[94,220,392];
  for(let j=0;j<3;j++)for(let k=0;k<3;k++)for(let m=0;m<3;m++){
    const v=walk(challenge,["connect",x[j],100,x[k],100],["ring",[112,244,418][m],100]);
    assert.deepEqual(v.state.base,[j,k,1,m]);
    // KCL at the interior node, solved with the meter conductance.
    const a=1/4+Number(j+k===1)/8,b=1/8+Number(j+k===3)/8;
    const u=12*a/(a+b),source=(12-u)*a+(Math.abs(j-k)===2?1.5:0);
    const d=[12,u,0][j]-[12,u,0][k],I=[(12-u)/4,u/8,source][m];
    const data=v.reading.match(/[-\d.]+/g).map(Number);
    for(const [t,q] of [d,I,d/I,source].entries())close(data[t],q,.00501);
    check(v,d>0&&Math.abs(d/I-8)<1e-8&&m===1&&j===1);
  }
}

{
  const {start,challenge}=bench("closed-circuit-emf");
  const first=walk(start,["sample"]);
  assert(!first.reading.includes("V₂"));
  const pair=walk(first,["load",320,196],["sample"]);
  assert(pair.met);
  assert(pair.reading.includes("V₂ − V₁ = -0.75 V"),pair.reading);
  assert(walk(pair,["fit",80,60]).reading.includes("V₂ − V₁ = -0.75 V"));
  assert(walk(pair,["load",240,196],["sample"]).reading.includes("V₂ − V₁ = 0.75 V"));
  const bar=v=>model(v).forms.find(o=>o.kind==="box"&&o.at[1]===197&&o.mat==="violet");
  assert.equal(bar(pair).w,18);
  assert.equal(bar(pair).at[0],179);
  assert.equal(bar(walk(pair,["fit",80,60])).w,18);
  assert(challenge.reading.includes("擬合 − 實測 -1.333 V"),challenge.reading);
  close(bar(challenge).w,32);
  assert.equal(bar(walk(challenge,["fit",80,60])),undefined);
  assert(walk(challenge,["fit",80,60]).reading.includes("擬合 − 實測 0 V"));
  for(let i=2;i<=8;i++)for(let b=2;b<=11;b++)for(let r=10;r<=20;r++){
    const v=walk(challenge,["load",80+40*i,207],["save"],["fit",80,156-12*b],["line",450,156-6*r]);
    const slope=(8-1.5*i/4-b)/(i/4);
    const current=b/(r/4-slope);
    if(current>0&&current<=2)close(+v.reading.match(/Iᵣ ([.\d]+) A/)[1],current,.00051);
    else assert(v.reading.endsWith("—"));
    check(v,i===2&&b===8&&r===14);
  }
  check(walk(challenge,["load",160,207],["save"],["load",400,207],["save"],["line",450,72],["fit",80,60]),true);
}

{
  const {challenge}=bench("capacitor");
  const initial=10*(1-1/Math.E)/Math.sqrt(Math.E);
  close(challenge.state.base[0],initial);
  const tick=["sec"],stop=["c0"];
  const charged=walk(challenge,["c1"],tick,tick);
  const wound=walk(challenge,["c1"],["wind",371,105]);
  close(charged.state.base[0],wound.state.base[0]);
  const v0=10-(10-initial)*Math.exp(-2);
  let success=0;
  for(let n=2;n<=8;n++)for(let t=1;t<=7;t++){
    const q=walk(charged,["c2"],["couple",456,45+10*n],...Array(t).fill(tick));
    const [a,,,,b]=q.state.base;
    close(a+b,v0);close(a-b,v0*Math.exp(-4*t/n));
    assert(a*a+b*b<v0*v0);
    check(q,false);
    const result=walk(q,stop);
    check(result,a>=5.1&&a<=5.4&&b>=3.8&&b<=4.2);success+=Number(result.won);
  }
  assert(success>=4);
}

{
  const {challenge}=bench("e-deflection");
  for(let b=-100;b<=100;b+=10){
    const q=walk(challenge,["gate"],["b",256,120-b]);
    assert.equal(!!q.controls.get("fire").apply,b===-90);
  }
  const q=walk(challenge,["gate"],["b",256,210]);
  for(let p=35;p<=215;p+=5)for(let r=35;r<=215;r+=5){
    const v=walk(q,["near",370,p],["far",446,r],["fire"]),ok=Math.abs(p-150)<=6;
    check(v,ok&&Math.abs(r-210)<=6);
    if(v.won||r===90){
      const pt=model(v).forms.find(f=>f.kind==="path"&&f.mat==="glow").points.at(-1);
      close(pt[0],ok?446:370);close(pt[1],ok?210:150);
    }
  }
}

{
  const {reach}=bench("circuit-sandbox");
  for(const [key,left]of [["sw0",.25],["sw2",.5]]){
    const live=walk(reach(1),["sw1"],[key],next);
    let hits=0;
    for(let i=-1;i<4;i++)for(let j=-1;j<4;j++){
      const x=q=>q<0?35:97+103*q,r=q=>[12,16,24,48][q]??Infinity;
      const v=walk(live,["repair",x(i),204],["replace",x(j),204]);
      const current=left+6/r(i)+6/r(j);
      close(+v.reading.match(/I ([.\d]+) A/)[1],current,.00051);
      check(v,i>=0&&j>=0&&Math.abs(current-1)<1e-8);
      hits+=Number(v.won);
    }
    assert.equal(hits,3);
  }
}

{
  const {challenge}=bench("electrostatic-shield");
  for(const right of [0,1])for(const x of [282,295,308]){
    const drag=k=>["scan",x+112*(k?1:-1),192];
    const cover=walk(challenge,["box",x,72],["seal"],...right?[["source"]]:[]);
    const wrong=walk(cover,drag(!right)),ok=walk(wrong,drag(right));
    assert.equal(wrong.state.base[4],0);assert(wrong.reading.includes("σ +"));
    assert.equal(ok.state.base[4],1<<right);assert(ok.reading.includes("σ −"));
    const swapped=walk(ok,["source"],drag(right));
    check(swapped,false);
    check(walk(swapped,drag(!right)),true);
    for(const key of [["seal"],["box",x-1,72],["box",203,72]]){
      const reset=walk(swapped,key);
      assert(!reset.state.base[4]);
      check(walk(reset,drag(!right)),false);
    }
  }
}

{
  const {challenge}=bench("oscilloscope");
  for(const sign of [1,-1])for(let d=0;d<16;d++){
    const angle=Math.PI*d/8;
    const v=walk(challenge,["phase",Math.round(394+62*Math.sin(angle)),Math.round(114-62*Math.cos(angle))],...(sign<0?[["polarity"]]:[]));
    const parts=walk(v,["harmonics"]);
    const waves=q=>model(q).forms.filter(f=>f.kind==="path"&&f.points.length===177);
    const combined=waves(v),single=waves(parts);
    assert.equal(combined.length,2);
    assert.equal(single.length,4);
    for(const j of [0,1]){
      const y=87+54*j;
      for(const [i,point] of combined[j].points.entries())close(single[2*j].points[i][1]+single[2*j+1].points[i][1]-y,point[1]);
      check(walk(parts,[j?"phonesD":"phonesS"]),d===8&&sign===(j?1:-1));
    }
  }
}

{
  const {start,restore}=bench("electrostatic-induction");
  const rod=p=>["rod",66,19+16*p],ground=["earth"];
  function inspect(v,dq,link=false){
    close(+v.reading.match(/ΔQₐ ([-+.\d]+)/)[1],dq);
    const arrow=model(v).forms.find(f=>f.kind==="rod"&&f.mat==="ray");
    if(!dq)return assert(!arrow);
    assert.equal(Math.sign(arrow.b[0]-arrow.a[0]),Math.sign(dq)*(link?1:-1));
  }
  for(const p of [1,2,3])for(const side of [-1,1]){
    const y=54+41*p;
    const calibration=["induce",302,y,418,y,302,y,302,54];
    const compare=["compare",240-114*side,61,240+114*side,61,240+202*side,side<0?96:26];
    const old=restore([rod(p),next,["rod",240+114*side,19+16*p],next]);
    const now=walk(start,calibration,next,compare,next);
    for(const specimen of [old,now]){
      const live=walk(specimen,...(side>0?[]:[["swap"]]),rod(p));
      inspect(live,0);
      const earth=walk(live,ground);inspect(earth,-side*p);
      inspect(walk(earth,["swap"]),2*side*p);
      inspect(walk(earth,rod(0)),side*p);
      const isolated=walk(earth,ground,rod(0));inspect(isolated,0);
      const connected=walk(isolated,["lead",322,98]);inspect(connected,side*p,true);
      check(connected,true);
      const miss=walk(earth,rod(0),ground,["lead",322,98]);
      inspect(miss,side*p/2,true);check(miss,false);
    }
  }
}

{
  const {challenge}=bench("voltage-divider"),solutions=[];
  const shade=j=>["sweep",263+16*j,127];
  for(const s of [0,1])for(let r=1;r<=9;r++)for(let w=1;w<=5;w++){
    const v=walk(challenge,...(s?[["swap"]]:[]),["r",21+32*r,206],["band",141+21*w,146],shade(0));
    const voltage=i=>5*(s?1+2*i:r)/(1+2*i+r);
    let u=v,light=u.state.base[5],a=u.state.base[6],b=u.state.base[7];
    for(const d of [1,-1])for(let j=d>0?1:11;j>=0&&j<=12;j+=d){
      u=walk(u,shade(j));
      if(voltage(j)>3+w/10+1e-9&&!light){a=j;light=1;}
      if(voltage(j)<3-w/10-1e-9&&light){b=j;light=0;}
      assert.deepEqual(u.state.base.slice(5),[light,a,b]);
    }
    const quick=walk(v,shade(12),shade(0));
    assert.deepEqual(quick.state.base.slice(5),[light,a,b]);
    check(quick,s&&a===5&&b===2);
    if(quick.won){
      solutions.push([s,r,w]);
      assert.equal(walk(v,shade(3)).state.base[5],0);
      assert.equal(walk(v,shade(12),shade(3)).state.base[5],1);
      check(walk(v,shade(12),["swap"],shade(0)),false);
    }
  }
  assert.deepEqual(solutions,[[1,5,3],[1,5,4]]);
}

{
  const {challenge}=bench("rc-timer"),taps=t=>["gap",108+60*t,36],probe=["test"];
  const rings=v=>model(v).forms.filter(f=>f.kind==="hoop"&&f.at[2]===6&&f.r===6);
  for(let n=0;n<3;n++){
    const v=walk(challenge,["rc",164,207],...Array(n).fill(["level"]));
    for(let i=2;i<=12;i++){
      const t=i/4,no=walk(v,taps(t)),z=walk(no,probe);
      assert(!rings(no).length);
      const [pin]=rings(z);
      close((pin.at[0]-81)/52,2+t);
      const high=9*(1-Math.exp(-.5))*(1+Math.exp(-(1+t)/2));
      close((177-pin.at[1])/15,high);
      check(z,false);
    }
    const ext=walk(v,taps(.5),probe,taps(3),probe);
    check(ext,false);
    const difficult=walk(ext,taps(2),probe,taps(1),probe);
    check(difficult,n===1);
    assert.equal(rings(difficult).length,4);
    assert(!rings(walk(difficult,["level"])).length);
  }
}

{
  const {challenge}=bench("wire-resistivity");
  const cut=n=>["cut",60+36*n,80],cut2=n=>["cut2",60+36*n,80];
  let hits=0;
  for(let l=1;l<9;l++)for(let b=l+1;b<=9;b++)for(let g=0;g<3;g++){
    const setup=walk(challenge,cut2(9),cut(l),cut2(b),["g"+g]),v=walk(setup,["press"]);
    const conductance=[l,b-l,10-b].map(n=>[.5,1,2][g]/n),total=conductance.reduce((a,b)=>a+b);
    const shares=conductance.map(a=>a/total);
    close(+v.reading.match(/R ([.\d]+)/)[1],1/total,.00051);
    const tips=model(v).forms.filter(f=>f.kind==="rod"&&f.mat==="mint"&&!f.end&&f.b[2]===-16);
    assert.equal(tips.length,3);
    for(let j=0;j<3;j++)close((tips[j].b[0]-145)/196,shares[j]);
    check(v,g===0&&[l,b-l,10-b].sort().join()==="2,4,4");
    if(v.won){hits++;check(walk(v,cut(l+1)),false);}
  }
  assert.equal(hits,3);
}

{
  const {challenge}=bench("triboelectric"),link=["link"];
  const clip=n=>["clip",251+154*n,175],x=["rub",54,166,54,66,54,166],y=["rub",136,166,136,66,136,166];
  for(const target of [0,1]){
    const side=walk(challenge,clip(target),x);
    assert.deepEqual(side.state.base.slice(0,2),target?[0,-6]:[-6,0]);
    for(const active of [false,true]){
      const v=walk(side,...(active?[link,link]:[]),clip(1-target),y);
      check(v,true);
      close(v.state.base[target],active?-3:-6);
    }
    const joined=walk(side,link,clip(target),y);
    check(joined,false);
    assert.deepEqual(joined.state.base.slice(0,2),[0,0]);
    for(const k of [x,y,["rub",54,166,136,66]]){
      const [a,b,m,d,l,nx,ny]=walk(side,k).state.base;
      close(a+b+2*nx-3*ny,0);
    }
  }
}

{
  const {challenge}=bench("lenz");
  for(const s of [1,-1])for(const d of [-1,0,1]){
    const gate=["oneWay",348+70*d,220];
    const pick=walk(challenge,...(s===1?[]:[["flip"]]),gate);
    const push=walk(pick,["magnet",197,108]),pull=walk(push,["magnet",101,108]);
    assert.equal(S.act(push,gate),null);
    for(const [v,emf,force]of [[push,-s,-1],[pull,s,1]]){
      assert(v.reading.includes("ε "+(emf>0?"+":"−")));
      assert.equal(v.state.base[2],emf===d?force:0);
      assert.equal(model(v).forms.some(f=>f.kind==="hoop"&&f.r===46),d===emf);
    }
    check(push,false);check(pull,s===d);
  }
}

{
  const {challenge}=bench("ampere-force"),x=t=>Math.round(75+16.5*t);
  let solutions=0;
  for(let p=4;p<=18;p++)for(const s of [1,-1]){
    const v=walk(challenge,["load",x(p),211],...(s<0?[["polarity"]]:[]));
    for(let a=0;a<=9;a++)for(let b=11;b<=20;b++){
      const z=walk(v,["left",x(a),66],["right",x(b),169],["free"]);
      const left=(1200+40*(20-p)-5*s*((20-a)**2-(20-b)**2))/20;
      const right=(1200+40*p-5*s*(b*b-a*a))/20;
      check(z,!left&&!right);
      if(z.won)solutions++;
      if(s>0&&b-a===16){
        const beam=model(z).forms.find(f=>f.kind==="rod"&&f.mat==="steel"&&f.r===6.5);
        assert.equal(Math.sign(beam.b[1]-beam.a[1]),Math.sign(right-left));
      }
    }
  }
  assert.equal(solutions,4);
}

{
  const {challenge}=bench("motional-emf"),speed=t=>["speed",139+99*t,206],swap=["swap"];
  let hits=0;
  check(walk(challenge,["traverse",280,98]),false);
  for(const p of [-1,1])for(const q of [-1,1])for(let a=1;a<=3;a++)for(let b=1;b<=3;b++){
    const v=walk(challenge,...(p<0?[swap]:[]),speed(a),["traverse",407,98],...(p!==q?[swap]:[]),speed(b),["traverse",156,98]);
    const pulses=model(v).forms.filter(f=>f.kind==="box"&&f.at[2]===57);
    assert.equal(pulses.length,2);
    const charge=pulses.map(f=>Math.sign(200-f.at[1])*f.w*f.h/(192*65));
    close(charge[0],.05*p);close(charge[1],-.05*q);
    close(+v.reading.match(/([.\d]+) mJ/)[1],5*(a+b));
    check(v,p>0&&q<0&&a+b===5);
    hits+=Number(v.won);
  }
  assert.equal(hits,2);
}

{
  const {challenge}=bench("coil-torque"),ok=[];
  assert.equal(challenge.state.base[2],0,"readings must wait for release");
  for(let i=1;i<=4;i++)for(let p=0;p<=30;p+=5){
    const v=walk(challenge,["amps",276+41*i,54],["preload",318+4.2*p,185],["turn",245,94],["release"]);
    const markers=model(v).forms.filter(f=>f.kind==="box"&&f.at[2]===34&&f.mat==="chalk");
    assert.equal(markers.length,2);
    close((markers[0].at[0]-330)/9,i);
    close((markers[1].at[0]-330)/9,.05*(60+p));
    const solve=I=>{
      let a=45;
      for(let n=0;n<12;n++){
        const r=Math.PI/180;
        a+=(2*I*Math.cos(a*r)-.05*(a+p))/(.05+2*I*r*Math.sin(a*r));
      }
      return Math.max(a,0);
    };
    for(const [m,theta] of [["uv",solve(i)],["ray",solve(i/2)]]){
      const [x,y]=model(v).forms.find(f=>f.kind==="rod"&&f.mat===m&&f.end===0).b;
      close(Math.atan2(x-176,130-y)*180/Math.PI,theta,.0004);
    }
    check(v,Math.abs(solve(i)-60)<1e-6&&solve(i/2)>=40&&solve(i/2)<=44);
    if(v.won)ok.push([i,p]);
  }
  assert.deepEqual(ok,[[3,0],[4,20]]);
}

{
  const {challenge}=bench("antenna-resonance"),x=t=>240+6*t,clip=t=>["probe",x(t),29];
  for(const center of [-6,-3,0,3,6]){
    const v=walk(challenge,["endL",x(center-30),112],["endR",x(center+30),112],["feed",x(center),182],["mode"]);
    for(const d of [-1,1]){
      const sample=q=>walk(v,clip(center+10*d-2),clip(center+10*d+q));
      const w=sample(2),p=model(w).forms;
      const previous=p.find(f=>f.kind==="hoop"&&f.at[2]===14),current=p.find(f=>f.kind==="ball"&&f.at[2]===15);
      close((previous.at[1]-85)/55,-d*Math.sin(Math.PI/10));
      close((current.at[1]-85)/55,d*Math.sin(Math.PI/10));
      assert(!model(walk(w,["endL",x(center-28),112])).forms.some(f=>f.kind==="hoop"&&f.at[2]===14));
      check(w,false);check(sample(0),true);check(walk(v,clip(center+d*30)),false);
    }
  }
}

{
  const {challenge}=bench("electromagnet"),power=j=>["power",60+35*j,206],ok=[];
  for(let n=1;n<=4;n++)for(const core of [0,1])for(let a=1;a<=10;a++){
    const v=walk(challenge,["turns",47+50*n,168],...(core?[["insert",164,25]]:[]),power(a),["lift"]);
    const field=i=>4*Math.PI*1e-7*(core?10:1)*100*n/.1*i*.1*1000;
    for(let b=1;b<=10;b++){
      const w=walk(v,power(b)),held=field(a)>=20&&2*field(b)>=20;
      const joules=2*n*(a*a+4*b*b)/100;
      check(w,held&&2*n*a*a<=200&&2*n*b*b<=200&&joules<=3.5);
      assert.equal(w.state.base[4],held?a:0);
      if(held)close(+w.reading.match(/= ([.\d]+) J/)[1],joules,.000001);
      if(w.won)ok.push([n,core,a,b]);
    }
  }
  assert.deepEqual(ok,[[4,1,4,2],[4,1,5,2]]);
  const drop=walk(challenge,["turns",247,168],["insert",164,25],power(5),["lift"],power(1));
  assert.equal(drop.state.base[3],2);
  check(walk(drop,power(2),["lift"]),false);
  check(walk(drop,power(5),power(2)),false);
}

{
  const {challenge}=bench("cyclotron-frequency"),solutions=[];
  for(let p=4;p<=12;p++)for(let d=1;d<=8;d++)for(const sign of [1,-1]){
    const v=walk(challenge,["rf",275+22*(p-4),194],["delay",12+24*d,224],...(sign===1?[]:[["phase"]]),["launch"]);
    const arcs=model(v).forms.filter(f=>f.kind==="path"&&f.points.length===61&&f.points[0][2]===0);
    const plates=model(v).forms.filter(f=>f.kind==="rod"&&f.a[1]===23&&f.b[1]===215);
    const field=sign*Math.cos(2*Math.PI*d/p);
    assert.deepEqual(plates.map(x=>x.mat),Math.abs(field)<1e-8?["slate","slate"]:field>0?["red","blue"]:["blue","red"]);
    let K=.5,n=0;
    for(let j=0;j<3;j++){
      K+=sign*Math.cos(2*Math.PI*(d+4*j)/p+j*Math.PI);
      if(K<1e-8)break;
      const path=arcs[n++].points;
      assert(path.every(([x,y])=>Math.hypot(x-path[0][0],y-119)<96),"ion left an electrode");
      close(path[30][0]-path[0][0],(-1)**j*30*Math.sqrt(K));
      close(path.at(-1)[1]-path[0][1],(-1)**j*60*Math.sqrt(K));
    }
    assert.equal(arcs.length,n);
    check(v,n===3&&Math.abs(K-3.5)<1e-8);
    if(v.won)solutions.push([p,d,sign]);
  }
  assert.deepEqual(solutions,[[8,4,-1],[8,8,1]]);
}

{
  const {challenge}=bench("biot-savart-axis");
  const results=[];
  for(let d=2;d<=14;d++){
    const v=walk(challenge,["spread",240+12*d,168]);
    const B=t=>[-d,d].reduce((s,h)=>s+50000/Math.hypot(10,t-h)**3,0);
    let width=0;
    while(width<10&&Math.abs(B(1+width)/B(0)-1)<=.01)width++;
    results.push({width,d,v});
  }
  const best=Math.max(...results.map(x=>x.width));
  assert.equal(best,3);
  for(const {width,d,v}of results)for(let h=1;h<=10;h++){
    const w=walk(v,["span",240+12*h,110]),ok=h===width&&width===best;
    check(w,ok);check(walk(w,["scale"]),ok);
    const reverse=walk(w,["flipRight"]);
    assert(!/NaN|Infinity|%/.test(reverse.reading));
    check(reverse,false);check(walk(reverse,["flipRight"]),ok);
  }
}

{
  const {challenge}=bench("rutherford");
  const energy=["energy"],fire=["shoot"],offset=b=>["offset",54,120-b];
  for(let e=1;e<=3;e++)for(let b=-79;b<=79;b++){
    const a=walk(challenge,...Array(e%3).fill(energy),offset(b)),v=walk(a,fire);
    const theta=b?2*Math.atan(20/(e*b))*180/Math.PI:180;
    close(+v.reading.match(/θ ([-.\d]+)/)[1],theta,.0501);
    assert.deepEqual(a.state.base.slice(3),[20,3]);
    assert.deepEqual(v.state.base.slice(3),[b,e]);
    assert.equal(v.state.base[2],e===1&&Math.abs(theta-90)<=2?1:e===2&&Math.abs(theta+45)<=2?2:0);
    const preview=model(a).forms.find(f=>f.kind==="path"&&f.mat==="sun");
    if(preview){
      const [x,y]=preview.points.at(-1),g=20/e;
      close(Math.hypot(x-231,120-y),g+Math.hypot(g,b));
    }
    check(v,false);
  }
  check(walk(challenge,energy,energy,offset(-24),fire,energy,energy,offset(20),fire),true);
}

{
  const {challenge}=bench("cathode-ray-em"),off=["quench"],field=["field"],ruler=r=>["ruler",Math.round(128+14.4*r),120];
  for(let j=0;j<=20;j++){
    const v=walk(challenge,["plates",90+15*j,204],off);
    assert.equal(v.state.base[1],j===8?1:0);
  }
  const straight=walk(challenge,["plates",210,204],off);
  const reference=walk(straight,ruler(5));
  assert(reference.reading.includes("1.76 × 10¹¹"));
  for(const measured of [false,true])for(let j=0;j<=8;j++){
    const origin=48+7.2*j;
    const v=walk(measured?reference:straight,field,["gun",26,Math.round(origin)]);
    const curve=model(v).forms.find(f=>f.kind==="path"&&f.mat==="glow");
    close(curve.points[0][1],origin);
    close((curve.points.at(-1)[1]-origin)/28.8,4);
    for(let n=4;n<=18;n++){
      const w=walk(v,ruler(n/2));
      check(w,measured&&j===2&&n===8);
      assert.equal(w.reading.includes("1.76 × 10¹¹"),j===2&&n===8);
    }
  }
}

{
  const {challenge}=bench("spectroscopy");
  const bands=[[410,434,486,656],[405,436,546,578],[447,502,588,668]];
  const targets=[...bands[0],...bands[2]].map(r=>1.02*r-4);
  let wins=0;
  for(let mask=0;mask<=7;mask++){
    let v=challenge;
    for(let i=0;i<3;i++)if(!(mask&(1<<i)))v=walk(v,["lamp"+i]);
    for(let d=-4;d<=8;d++)for(let zero=-8;zero<=8;zero+=2){
      const observed=bands.flatMap((a,i)=>mask&(1<<i)?a:[]).map(x=>x*(1+d/200)+zero);
      const matches=observed.filter(a=>targets.some(b=>Math.abs(a-b)<1e-8)).length;
      const w=walk(v,["datum",140+9*zero,220],["edge",339+13*d,220]);
      assert.equal(model(w).forms.filter(f=>f.kind==="box"&&f.mat==="glow"&&f.at[1]===122).length,matches);
      check(w,matches===8&&observed.length===8);
      wins+=Number(w.won);
    }
  }
  assert.equal(wins,1);
}

{
  const {challenge}=bench("mass-energy");
  const transfer=q=>[["portion",Math.round(350-27.5*Math.abs(q)),44],[q>0?"fromR":"fromL"]];
  const left=["absorb",102,124],right=["absorb",378,124];
  const dark=walk(challenge,right);
  assert(!S.act(dark,["fromR"]));
  assert.deepEqual(dark.state.base.slice(0,2),[90,90]);
  check(dark,false);
  let wins=0;
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    if(!i||!j||Math.abs(i+j)>8)continue;
    const v=walk(challenge,...transfer(i),...transfer(j));
    const w=walk(v,right),[a,b,r,s,Q,T]=w.state.base;
    close(a+b,180);close(T,b);close(Q,0);
    close((a-b)*1e6/(3e8)**2*1e9,(i+j)/4);
    const pans=model(w).forms.filter(f=>f.kind==="box"&&f.mat==="brass"&&f.w===116);
    close(pans[0].at[1]-pans[1].at[1],7.2*(i+j));
    check(v,false);check(w,i+j===4);
    check(walk(v,left,right),false);
    wins+=Number(w.won);
  }
  assert(wins>=3);
}

console.log("EM inquiry:",instruments,"experiments,",trials,"verdicts,",replays,"saved prefixes,",anchors,"live parts,",touch,"pointer trials");
