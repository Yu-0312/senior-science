/* Rebuild the revised diagrams from public observations, then solve them
   independently. Run with node tools/tests/inquiry-wave-revised-test.js. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),win={};
const load=name=>new Function("window",fs.readFileSync(path.resolve(__dirname,"../../js/missions/"+name+".js"),"utf8"))(win);
["engine","catalog","wave","scene","inquiry"].forEach(load);
const K=win.ProbeLab,B=K.inquiry;
let marks,states=0,frames=0,gestures=0,minPitch=Infinity;
const text=s=>assert(typeof s==="string"&&s.trim()&&!/NaN|undefined|Infinity|\uFFFD/.test(s),String(s));
const numbers=s=>(s.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
const near=(x,y,d=1e-7)=>Math.abs(x-y)<=d;
const deg=x=>x*Math.PI/180;
for(const method of ["W","P","L","A","R","C","S","wave"])K.art.tools[method]=(...args)=>{
  assert(args.every(n=>typeof n!=="number"||Number.isFinite(n)));
  if(method==="W"){
    text(String(args[2]));
    assert(args[0]>=0&&args[0]<=480&&args[1]>=0&&args[1]<=240);
  }
  if(method==="C")assert(args[2]>=0);
  if(method==="R")assert(args[2]>=0&&args[3]>=0);
  if(method==="P")assert(args[0].length>=2&&args[0].every(p=>p.every(Number.isFinite)));
  marks[method].push(args);
};
["kit","1","2","3"].forEach(n=>load("inquiry-wave-"+n));
const draw=(p,a,t=1)=>{
  marks={W:[],P:[],L:[],A:[],R:[],C:[],S:[],wave:[]};
  p.draw(a.slice(),t);frames++;
  assert(marks.W.length>=3&&marks.P.length+marks.C.length+marks.L.length>=5);
  return marks;
};
const labels=ink=>ink.W.map(w=>String(w[2]));
const rubric={
  "spring-scale-buoyancy"(rows){
    // With g = 10 m/s², 1 N here weighs as much as 100 g of liquid.
    const [a,b]=rows,diff=Math.abs(b.x-a.x);
    const density=100*Math.abs(a.ys[0]-b.ys[0])/diff;
    const required=30/density+.4*diff;
    assert(required>0&&required<160&&!near(required,80));
    return ([flipped,k])=>{
      const depth=k/2,stem=flipped?depth>8:depth<16;
      const volume=flipped?(depth>8?40+5*depth:10*depth):(depth<16?5*depth:10*depth-80);
      return stem&&near(volume,required);
    };
  },
  "sound-properties"(rows,p,ink){
    // Read the sign of the slope and half the printed peak-to-peak span.
    // Work from the two public traces, never the hidden waveform selector.
    const traces=ink.P.map(([path])=>path).filter(path=>path.length===61);
    const pp=labels(ink).filter(s=>s.startsWith("↕")).map(s=>numbers(s)[0]);
    assert.equal(pp.length,2);assert.equal(traces.length,2);
    const delta=rows.map(({x,ys:[gain]},k)=>{
      const trace=traces[k],sign=Math.sign(trace[0][1]-trace[1][1]);
      assert.equal(!!sign,!!pp[k]);
      return sign*pp[k]/2-gain*x/(x+2);
    });
    assert.equal(delta.filter(d=>Math.abs(d)>.001).length,1);
    return ([i,j])=>delta.every((d,k)=>near(d+(i+3===rows[k].x+2?(j-20)/40:0),0,.001));
  },
  "sound-vacuum"(rows,p,ink){
    const [gas,target]=numbers(p.ask);
    const pressures=labels(ink).filter(s=>s.includes("kPa")).map(s=>numbers(s)[1]);
    assert.deepEqual(pressures,rows.map(r=>[20,5,0,12][r.x]));
    const [a,b]=pressures,[l,r]=rows.map(({ys},k)=>ys[0]-pressures[k]);
    assert(gas>Math.min(a,b)&&gas<Math.max(a,b)&&target>gas);
    return ([i,j])=>near(gas,b+(a-b)*i/10)&&near(target-gas,[l,l/2,0,r/2,r][j]);
  },
  "polarization"(rows){
    // Compare against an ideal first-polarizer output of 100%, without
    // rounding the intermediate reading to the display precision.
    const flux=(theta,final)=>100*(Math.cos(deg(theta))*Math.cos(deg(final-theta)))**2;
    return ([i,j])=>{
      const a=flux(rows[0].x,i*3),b=flux(rows[1].x,j*3);
      return Math.abs(i-j)===30&&a>=2&&b>=2&&Math.abs(a-b)<=1;
    };
  }
};
function solve(p,rule,context){
  const solutions=[];
  function each(a){
    if(a.length<p.axes.length){
      for(let i=0;i<=p.axes[a.length].last;i++)each(a.concat(i));
      return;
    }
    const out=p.judge(a);states++;
    if(rule){
      assert.equal(out.ok,rule(a),context+" / "+a.join(",")+" / "+out.note);
      text(out.note);text(p.live(a));
    }
    if(out.ok)solutions.push(a);
  }
  each([]);
  assert(solutions.length>0,context);
  return solutions;
}
function operate(p,target){
  // Simulate integer screen positions on two narrow screens. Start the
  // drag off center and finish with the same fingertip offset.
  for(const scale of [1,256/480,290/480]){
    let a=B.start(p);
    for(const {index} of B.grips(p,a)){
      const grip=B.grips(p,a)[index],goal=B.grips(p,target)[index];
      if(grip.indices.every(i=>a[i]===target[i]))continue;
      const pixel=(n,offset)=>Math.round((n+offset)*scale)/scale;
      const hand=g=>[pixel(g.x,-4),pixel(g.y,6)];
      a=B.apply(p,a,grip,hand(goal),hand(grip));
      gestures++;
    }
    assert.deepEqual(a,target);
  }
}
function replay(m,v,rows,p,solution){
  const initial=B.start(p),legacy=p.boardVersion===1;
  for(const version of legacy?[1,undefined]:[2]){
    const record={v,rows,evidence:p.keys,opened:true,done:true,answer:solution,earlier:initial,reason:"My test."};
    if(version)record.boardVersion=version;
    const saved=B.restore(m,JSON.parse(JSON.stringify(record)));
    assert.equal(saved.boardVersion,p.boardVersion);
    assert.equal(saved.done,true);assert.deepEqual(saved.answer,solution);
    assert.equal(saved.reason,record.reason);assert.deepEqual(saved.earlier,initial);
    assert.equal(B.open(m,v,rows,saved).plan.boardVersion,p.boardVersion);
    const bad=B.restore(m,{...record,answer:initial,tried:initial});
    assert(!bad.done&&!bad.reason);assert.deepEqual(bad.tried,initial);
    assert.equal(bad.boardVersion,p.boardVersion);
    assert(!B.restore(m,{...record,evidence:p.keys.slice().reverse()}).done);
    assert(!B.restore(m,{...record,boardVersion:0}).done);
  }
}
const ledger={};
for(const [id,rule] of Object.entries(rubric)){
  const m=K.cases.get(id),n=K.count(m),runs=[0,0],targets=new Set(),solved=new Set();
  assert(B.jobs.get(id).previous);
  for(let v=0;v<K.variants(m);v++){
    for(let step=0;step<=3;step++){
      const s=B.demo(m,v,step),plan=B.open(m,v,s.rows).plan;
      assert.equal(s.rows.length,Math.min(2,step));
      assert.equal(!!plan.need,step<2);assert.equal(!!s.opened,step===3);
      assert.equal(plan.boardVersion,2);
    }
    for(let x=0;x<n;x++){
      const prefix=[x],keys=B.example(m,v,prefix);
      assert(keys&&keys.includes(x)&&!B.open(m,v,keys).plan.need);
      assert(B.open(m,v,prefix).plan.need);
      assert.equal(B.open(m,v,[x,x]),null);
      for(let y=0;y<n;y++)if(x!==y){
        const pair=[x,y],context=[id,v,x,y].join(" ");
        for(const boardVersion of [1,2]){
          const {plan:p,c}=B.open(m,v,pair,{boardVersion});
          if(p.need)continue;
          assert.equal(p.boardVersion,boardVersion);
          assert.deepEqual(p.keys,pair);runs[boardVersion-1]++;
          const initial=B.start(p),fresh=boardVersion===2;
          assert(!p.judge(initial).ok);
          if(m.kind==="B")assert(c.variant===null&&c.rows.every(r=>r.z===null));
          const chart=fresh?draw(p,initial):null;
          const solutions=solve(p,fresh?rule(c.rows,p,chart):null,context);
          replay(m,v,pair,p,solutions[0]);
          if(!fresh)continue;
          assert.equal(solutions.length,1,context);
          const target=solutions[0];
          assert(target.reduce((sum,k,i)=>sum+Math.abs(k-initial[i]),0)>=2);
          targets.add(target.join(","));
          for(const k of p.axes)for(let i=0;i<=k.last;i++)text(String(k.label(i)));
          for(const g of B.grips(p,initial)){
            if(g.tap)continue;
            for(let k=0;k<g.points.length;k++){
              const [cx,cy]=g.points[k];assert(cx>=14&&cx<=466&&cy>=14&&cy<=226);
              if(k){
                const [px,py]=g.points[k-1];
                minPitch=Math.min(minPitch,Math.hypot(cx-px,cy-py));
              }
            }
          }
          operate(p,target);
          draw(p,initial,0);draw(p,target,.37);draw(p,target);
          const final=B.open(m,v,pair.concat(Array.from({length:n},(_,k)=>k).filter(k=>!pair.includes(k)))).plan;
          assert.deepEqual(final.keys,pair);assert(final.judge(target).ok);
          const state=B.reconcile({rows:pair},p);
          assert.equal(state.boardVersion,2);assert.deepEqual(state.answer,initial);
          solved.add(context);
        }
      }
    }
  }
  assert.equal(solved.size,runs[1]);
  ledger[id]=[...runs,targets.size];
}
assert.deepEqual(ledger,{
  "spring-scale-buoyancy":[90,90,15],
  "sound-properties":[54,54,39],
  "sound-vacuum":[18,36,18],
  "polarization":[6,6,6]
});
assert(minPitch>=3.7);
console.log("PASS revised wave inquiry",{ledger,states,frames,gestures,minPitch});
