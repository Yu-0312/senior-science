// Independent physics and replay checks. Run from a site root with
// node tools/tests/em-witness-test.js --ja after building the translation.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),next=["@next"];
const fixtures=["studio-20261230","studio-20261230-0353","studio-20261230-1457","studio-20261230-1653"]
  .map(f=>JSON.parse(fs.readFileSync(path.join(root,"tools/tests/fixtures",f+".json"),"utf8")));
const close=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e,a+" ≠ "+b);
function run(locale){
  const window={},document={
    createElementNS(_,localName){
      return {localName,getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v;}};
    }
  };
  for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments","spatial","em-solids"]){
    const src=fs.readFileSync(path.join(root,locale,"js/missions",f+".js"),"utf8");
    new Function("window","document",src)(window,document);
  }
  const {studio:S,spatial:B}=window.ProbeLab;
  const board=v=>{
    const svg={children:[],append(obj){this.children.push(obj);}};
    S.frame(v.spec,v.state,svg);
    return svg.children;
  };
  const model=v=>B.build(v.spec.id,v);
  function walk(v,...route){
    for(const a of route){
      const state=S.act(v,a);
      assert(state,v.spec.id+" missing "+a);
      v=S.frame(v.spec,state);
      assert(!/undefined|NaN|Infinity/.test(v.reading));
    }
    return v;
  }
  function bench(id,old,chapters){
    const m=S.labs.get(id),start=S.frame(m,m.initial),lesson=S.timeline(m);
    assert.equal(m.previousEdition.revision,"1629");
    assert.deepEqual(lesson.starts,chapters);
    assert.equal(m.example.length,old.length);
    for(const [i,step] of S.history(m,m.example).entries()){
      const token=lesson.token(i);
      assert.equal(lesson.seek(token).index,i);
      assert(!lesson.seek(token).changed);
      assert.equal(lesson.seek(String(i)).index,i);
      const v=S.frame(m,step.state);
      assert(!step.earlier&&!v.archive);
      for(const c of v.controls.values())if(c.key!=="@next"){
        const p=model(v).parts.find(p=>p.key===c.key);
        assert(p,"unbound 3D part "+c.key);
        if(c.kind==="drag")assert(p.points.length>=2);
      }
      assert.equal(v.won,i===m.example.length);
      assert.equal(v.met,m.example[i]?.[0]==="@next");
      const saved=S.load(m,JSON.stringify({actions:m.example.slice(0,i),proof:old}));
      assert.deepEqual(saved.proof,old);
      assert(S.same(saved.steps.at(-1).state,v.state));
    }
    for(const actions of [old,...fixtures.map(x=>x[id])]){
      const legacy=S.load(m,JSON.stringify({actions,proof:actions}));
      assert.deepEqual(legacy.proof,actions);
      assert.equal(S.act(start,actions[0]),null);
      assert.equal(S.load(m,JSON.stringify({proof:actions.slice(0,-1)})).proof,null);
      for(let i=1;i<actions.length;i++){
        const partial=actions.slice(0,i);
        const data=S.load(m,JSON.stringify({actions:partial,proof:m.example}));
        assert.deepEqual(data.proof,m.example);
        const v=S.frame(m,data.steps.at(-1).state),chapter=v.state.prior.length;
        if(chapter<chapters.length-1){
          assert.equal(v.archive.book,m.previousEdition);
          assert.equal(v.goal,m.previousEdition.goals[chapter]);
          assert.equal(v.hint,m.previousEdition.hints[chapter]);
          assert(S.act(v,actions[i]),"unfinished notebook lost its command "+actions[i]);
        }
        assert(S.same(v.state,legacy.steps[i].state));
      }
    }
    return start;
  }

  // The same calibrated opening can exist with and without net charge.
  // Derive the equilibrium independently from the drawn foil coordinates.
  {
    const rod=n=>["rod",66,19+16*n],earth=["earth"],lead=["lead",322,98];
    const old=[rod(2),next,["rod",126,51],next,["swap"],rod(2),earth,earth,rod(0),lead];
    const start=bench("electrostatic-induction",old,[0,2,4]);
    const h=n=>54+n*41,inward=n=>["approach",66,19+16*n],g=["ground"];
    function leaves(v,x,value){
      const lines=board(v).filter(a=>a.localName==="line"&&+a.x1===x&&+a.y1===143&&+a["stroke-width"]===4);
      const shapes=model(v).forms.filter(a=>a.kind==="beam"&&a.a[0]===x&&a.a[1]===143&&a.mat==="brass");
      assert.equal(lines.length,2);assert.equal(shapes.length,2);
      const opening=lines.map((l,i)=>{
        const dx=l.x2-x,dy=l.y2-143,t=Math.atan2(dx,dy);
        close(Math.hypot(dx,dy),56);
        close(Math.tan(t)*Math.sin(t)**2,Math.sign(t)*.04*value**2,.0001);
        close(shapes[i].b[0],+l.x2);close(shapes[i].b[1],+l.y2);
        return t;
      });
      close(opening[0]+opening[1],0);
      return +(opening[1]*360/Math.PI).toFixed(1)+"°";
    }
    for(const p of [1,2,3]){
      const neutral=walk(start,inward(p)),grounded=walk(neutral,g);
      assert(!neutral.met&&!grounded.met);
      assert.equal(neutral.state.base[2],0);
      assert.equal(grounded.state.base[2],-p);
      assert.equal(leaves(grounded,150,0),"0°");
      const first=leaves(neutral,150,p);
      assert(!walk(grounded,inward(0),g).met,"removed first, no residual charge");
      const isolated=walk(grounded,g,inward(0));
      assert(isolated.met);
      assert.equal(isolated.state.base[2],-p);
      assert.equal(leaves(isolated,150,-p),first);
      assert.equal(isolated.reading.split(first).length-1,3);
      const stroke=["induce",302,h(p),418,h(p),302,h(p),302,h(0)];
      const slide=walk(start,stroke);
      assert(slide.met);
      assert.equal(slide.state.base[2],-p);
      assert.equal(S.act(slide,rod(2)),null);
      assert.equal(S.history(start.spec,[inward(p),earth]).length,2);
      for(const q of [1,2,3]){
        const wrongHeight=walk(grounded,inward(q),g,inward(0));
        assert.equal(wrongHeight.met,p===q);
        assert.equal(wrongHeight.state.base[2],-q);
        // Grounding the withdrawn balance neutralizes it. Its last
        // charged reading can now be matched from the other direction.
        assert(walk(wrongHeight,g,g,inward(q)).met);
      }
      const pair=walk(slide,next),test=d=>["compare",240+114*d,61],label=(d,sign)=>["compare",240+202*d,sign<0?96:26];
      assert.equal(leaves(pair,126,-p),first);assert.equal(leaves(pair,354,p),first);
      assert.deepEqual(pair.state.base.slice(9,12),[-1,-1,0]);
      if(p===2)assert(pair.reading.includes("B 62.1°"));
      for(const d of [-1,1])for(const sign of [-1,1]){
        assert(!walk(pair,label(d,sign)).met);
        const seen=walk(pair,test(-d),test(d));
        assert(!seen.met,"no sign recorded");
        assert.deepEqual(seen.state.base.slice(9,12),[0,2*p,0]);
        const marked=walk(seen,label(d,sign));
        assert(marked.met,"a wrong prediction must be testable too");
        assert.equal(marked.state.base[11],sign);
        assert.equal(leaves(marked,126,d<0?0:-p),d<0?"0°":first);
        leaves(marked,354,d>0?2*p:p);
        const ready=walk(marked,next);
        assert.deepEqual(ready.state.prior[1],marked.state.base);
        const connect=s=>walk(ready,...(s<0?[["swap"]]:[]),rod(p),earth,earth,rod(0),lead);
        assert(!connect(-d).won);
        const v=connect(d);
        assert(v.won);
        assert.equal(v.state.prior[1][11],sign);
        assert(v.reading.endsWith((d<0?"B −":"C +")));
      }
    }
  }

  // Closed-loop current sensing. Count the physically drawn turns in
  // both projections, independently of the end position and the score.
  {
    const old=[["meter1"],["meter2"],next,["source",99,90],["tip",344,153]];
    const start=bench("meter-loading",old,[0,3]);
    const plug=m=>["wind",304,[0,43,197,120][m]];
    const crank=n=>Array.from({length:Math.abs(n)},()=>[n>0?"cw":"ccw"]);
    function winding(n,m){
      const points=[233,120],d=Math.sign(n);
      for(let i=0;i<Math.abs(n);i++)points.push(152,120+81*d,71,120,152,120-81*d,233,120);
      return ["wind",...points,...plug(m).slice(1)];
    }
    function turns(path){
      let total=0;
      for(let i=1;i<path.length;i++){
        const p=path[i-1],q=path[i],x=p[0]-152,y=p[1]-120,u=q[0]-152,v=q[1]-120;
        total+=Math.atan2(x*v-y*u,x*u+y*v);
      }
      return total/(2*Math.PI);
    }
    function sensors(v,m,n){
      const r=m===1?3:m===2?12:1/(1/3+1/12);
      const current=9/(1.5+r),voltage=r*current,F=n*current;
      const shapes=model(v).forms,svg=board(v);
      const line=svg.find(o=>o.localName==="line"&&+o.x1===152&&+o.y1===120);
      const dial=shapes.find(o=>o.kind==="rod"&&o.a[0]===152&&o.a[1]===120&&o.a[2]===52);
      close(2*(line.x2-152)/(120-line.y2),F);
      close(2*(dial.b[0]-152)/(120-dial.b[1]),F);
      for(const [bit,Y] of [[1,60],[2,180]]){
        const y=Y+110*.64*.31;
        const a=svg.find(o=>o.localName==="line"&&+o.x1===390&&+o.y1===Y+7.2);
        const b=shapes.find(o=>o.kind==="rod"&&o.a[0]===390&&o.a[1]===y&&o.b[1]<y);
        if(!(bit&m)){assert(!a&&!b);continue;}
        close((Math.atan2(a.y2-Y-7.2,a.x2-390)*180/Math.PI+144)/108,voltage/10);
        close(Math.atan2(b.b[0]-390,y-b.b[1])/.94,voltage/5-1);
      }
      const joined=shapes.some(o=>o.kind==="rod"&&o.a[0]===304&&o.a[1]===110&&o.b[1]===130);
      assert.equal(joined,m===3);
      const wire=shapes.find(o=>o.kind==="path"&&o.points[0][0]===233&&o.points[0][1]===120);
      const trace=svg.find(o=>o.localName==="polyline"&&o.points.startsWith("233,120 "));
      if(n){
        close(turns(wire.points),n);
        close(turns(trace.points.split(" ").map(p=>p.split(",").map(Number))),n);
      }else assert(!wire&&!trace);
      if(m===1)assert(v.reading.includes("I(A) 2 mA"));
      if(m===2)assert(v.reading.includes("I(B) 2/3 mA"));
      if(m===3){
        assert(v.reading.includes("I(A) ≈ 1.846 mA")&&v.reading.includes("I(B) ≈ 0.462 mA"));
        assert(v.reading.includes("ΣI ≈ 2.308 mA"));
      }
      close(Number(v.reading.match(/NI (?:≈ )?([+\d.\-]+)/)[1]),F,.005001);
      assert.equal(v.state.base[5],n);
      assert.equal(v.state.base[0],m);
    }
    assert(!walk(start,plug(1),plug(2)).met,"zero ampere-turns");
    assert(!walk(start,winding(1,1),plug(2)).met,"equal turn counts give different readings");
    const unplug=walk(start,["ccw"]);
    assert.equal(unplug.state.base[0],0);
    assert.equal(unplug.state.base[1],0);
    assert.equal(unplug.state.base[5],-1);
    assert(unplug.reading.includes("I 0 mA")&&unplug.reading.includes("NI —"));
    const collision=walk(start,["wind",152,120,304,43]);
    assert.equal(collision.state.base[10],1);
    assert.equal(collision.state.base[1],0);
    assert.equal(S.act(collision,["meter1"]),null);
    for(const d of [-1,1]){
      const loop=walk(start,winding(d,1));
      const quarters=walk(start,...[[233,120],[152,120+d*81],[71,120],[152,120-d*81],[233,120],[304,43]].map(p=>["wind",...p]));
      assert(S.same(quarters.state,loop.state),"the stroke can be split on the branch cut");
      const limit=walk(start,winding(12*d,2));
      const full=walk(limit,...crank(d));
      assert.equal(full.state.base[10],2);
      assert.equal(full.state.base[5],12*d);
      assert.equal(walk(full,...crank(-d)).state.base[5],11*d);
      assert(!walk(loop,winding(-4*d,2)).met,"deflection reversed");
    }
    let wins=0;
    for(let a=-12;a<=12;a++){
      for(const m of [1,2,3]){
        const v=walk(start,winding(a,m)),t=walk(start,...crank(a),plug(m));
        assert(S.same(t.state,v.state));
        assert(!v.met);
        sensors(v,m,a);
      }
      const first=walk(start,winding(a,1));
      for(let b=-12;b<=12;b++){
        const v=walk(first,...crank(b-a),plug(2));
        const ia=9/(1.5+3),ib=9/(1.5+12);
        const match=a!==0&&Math.abs(ia*a-ib*b)<1e-9;
        assert.equal(v.met,match,"signed currents "+a+" "+b);
        if(match){
          wins++;
          const proof=[winding(b,2),winding(a-b,1),next,["source",99,90],["tip",344,153]];
          assert(walk(start,...proof).won);
          assert.deepEqual(S.load(start.spec,JSON.stringify({proof})).proof,proof);
        }
      }
    }
    assert.equal(wins,8);
    // In contrast to a blind sweep, deliberate windings and docking
    // tolerate a 12-unit miss at EVERY vertex (7 px on a 288 px board).
    let seed=1123;
    const offset=()=>Math.floor(25*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32))-12;
    const jitter=a=>a.map((v,i)=>i?v+offset():v);
    for(let i=0;i<128;i++){
      const sign=i%2?1:-1,a=sign*(1+(i>>1)%4),b=a*3;
      const [left,right]=i&8?[winding(b,2),winding(a-b,1)]:[winding(a,1),winding(b-a,2)];
      const trial=walk(start,jitter(left),jitter(right));
      assert(trial.met);
      assert.deepEqual(trial.state.base.slice(8,10),[a,b]);
    }
  }
  console.log((locale||"zh")+" physical readings, controls, observations and archived notebooks passed");
}
run("");
if(process.argv.includes("--ja"))run("ja");
