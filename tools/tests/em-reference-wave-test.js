// node tools/tests/em-reference-wave-test.js
// Exercise both patch leads and all shunt settings. Use a physical
// spatial phase and the impedance of a loaded transmission line.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="em-spectrum";
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const near=(x,y,eps=1e-6)=>assert(Math.abs(x-y)<eps,x+" ≠ "+y);
const address=z=>[48*z,z%2?165:210],lead=(ch,z)=>["ref"+ch,...address(z)];
const channels=[2,3,4,6,8],wave=z=>3e8/(z*1e8),signal=(len,x)=>Math.sin(2*Math.PI*x/len);
function check(prefix){
  const w={},load=name=>Function("window",read(prefix+"js/missions/"+name+".js"))(w);
  for(const name of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(name);
  const {studio:S,spatial:B,art:{tools:T}}=w.ProbeLab;
  let lines;for(const k of ["P","R","W"])T[k]=(...args)=>lines?.[k].push(args);
  for(const name of ["em-studio","em-solids","instruments"])load(name);
  const lab=S.labs.get(id),show=s=>S.frame(lab,s),start=show(lab.initial),mode=v=>v.state.base.slice(0,2).join("/");
  const go=(v,...commands)=>{
    for(const a of commands){
      const next=S.act(v,a);assert(next,String(a));
      v=show(next);
    }
    return v;
  };
  assert.deepEqual(lab.stages.map(s=>s.example.length),[2,3]);
  assert.equal(S.act(start,["low",192,185]),null);
  assert.equal(S.act(start,["high",384,185]),null);
  assert.equal(S.act(start,["@next"]),null);
  const pins=B.build(id,{...start,atlas:true}).parts;
  assert.deepEqual(pins.map(p=>p.at.slice(0,2)),[3,4,6,1,9].map(address));
  const chart=new Map([[mode(start),start]]);
  let tested=0;
  for(const frame of chart.values()){
    const [a,b]=frame.state.base,low=Math.min(a,b),high=Math.max(a,b);
    assert.notEqual(a,b);
    const match=wave(a)===.75&&wave(b)===.375;
    assert.equal(frame.met,match);
    if(!match)assert.equal(S.act(frame,["@next"]),null);
    assert(!frame.won&&!frame.archive);
    lines={P:[],R:[],W:[]};show(frame.state);
    const g=lines;lines=null;
    const {forms,parts}=B.build(id,frame);
    const active=channels.filter(z=>z>=low&&z<=high);
    assert(frame.reading.endsWith(active.map(z=>z*100).join(" / ")+" MHz"));
    for(const z of channels){
      const pulse=g.R.find(t=>t[0]===48*z-10&&t[2]===20);
      const bar=forms.find(t=>t.kind==="box"&&t.at[0]===48*z&&t.at[2]===31&&t.w===19);
      near(bar.h,pulse[3]);
      assert.equal(bar.mat==="glow",active.includes(z));
      assert.equal(pulse[4]===T.mint,active.includes(z));
    }
    for(const [index,ch,lambda,z,color,material]of [[0,"A",.75,a,T.mint,"glow"],[1,"B",.375,b,T.gold,"sun"]]){
      const ctl=frame.controls.get("ref"+ch),part=parts.find(p=>p.key===ctl.key);
      const ref=wave(z),pair=z*100+" MHz";
      assert.equal(ctl.value,pair);assert(part.label.includes(pair));
      assert(frame.reading.includes(ch+" "+pair+" ("+Number((100*ref).toFixed(2))+" cm)"));
      assert.deepEqual([ctl.x,ctl.y],address(z));
      assert.equal(part.kind,"pad");assert.deepEqual(part.at.slice(0,2),address(z));
      const wire=forms.find(t=>t.kind==="path"&&t.mat===(index?"brass":"mint"));
      assert.deepEqual(wire.points.at(-1).slice(0,2),address(z));
      const traces=g.P.filter(t=>t[0].length===97&&t[0][0][0]===24+236*index);
      const world=forms.filter(o=>o.kind==="path"&&o.points.length===97&&o.points[0][0]===26+236*index);
      assert.equal(traces.length,2);assert.equal(world.length,2);
      for(const [len,c,mat]of [[lambda,T.ink,"chalk"],[ref,color,material]]){
        const flat=traces.find(t=>t[1]===c)[0],solid=world.find(t=>t.mat===mat).points;
        for(let sample=0;sample<=96;sample++){
          const amp=signal(len,sample*1.5/96);
          near((55-flat[sample][1])/21,amp);
          near((49-solid[sample][1])/22,amp);
        }
      }
      // Both pads have exactly the same 3D and flat contact centres,
      // including on an oblique phone-sized view.
      for(const tilt of [0,-.0017]){
        const project=([x,y,z])=>{
          const w=1+tilt*(x-240);
          return [.5+(x-240+.1*z)/(560*w),.5+(y-120+tilt*37*(x-240))/(440*w),0,w];
        };
        const guide=B.guide(part,project,288,244);assert(guide.pad);
        for(let j=1;j<=9;j++){
          const target=address(j),[x,y]=project([...target,part.at[2]]);
          assert.deepEqual(guide.read((288*x-guide.start.x)*guide.gain,(244*y-guide.start.y)*guide.gain).value,target);
        }
      }
      for(let candidate=1;candidate<=9;candidate++){
        const action=lead(ch,candidate),next=go(frame,action);
        if(candidate===a||candidate===b)assert(S.same(frame.state,next.state));
        else{
          assert.equal(next.state.base[index],candidate);
          assert.equal(next.state.base[1-index],frame.state.base[1-index]);
          if(!chart.has(mode(next)))chart.set(mode(next),next);
          for(const [dx,dy]of [[30,0],[-30,0],[0,27],[0,-27]])
            assert(S.same(next.state,go(frame,[ctl.key,action[1]+dx,action[2]+dy]).state));
        }
        tested++;
      }
      assert(S.same(frame.state,go(frame,[ctl.key,240,32]).state));
    }
  }
  assert.equal(chart.size,72);assert.equal(tested,1296);
  assert.equal([...chart.values()].filter(v=>v.met).length,1);
  const setup=go(start,lead("B",8),lead("A",4),["@next"]);
  assert.deepEqual(setup.state.base,[4,8,0]);
  assert.equal(setup.legacyControls.size,0);
  const command=(k,v)=>[k,48*v,185];
  const scope=go(setup,command("high",9),command("low",1));
  let hits=0,combinations=0;
  const powers=v=>Array.from(v.reading.matchAll(/(\d+) · ([.\d]+)%/g),m=>+m[2]);
  for(let lo=1;lo<=8;lo++)for(let hi=lo+1;hi<=9;hi++){
    const band=go(scope,command("low",lo),command("high",hi));
    for(let n=40;n<=160;n++)for(const short of [0,1]){
      const shunt=go(band,["line",92+3*(n-40),short?77:29]);
      const values=powers(shunt);assert.equal(values.length,5);
      const ok=channels.map((z,j)=>{
        // Match an open or shorted stub to the incident line.
        const theta=2*Math.PI*(n*.0025)/wave(z);
        const sus=short?-1/Math.tan(theta):Math.tan(theta);
        const t=z<lo||z>hi?0:1/(1+sus*sus/4);
        near(values[j],100*t,.050001);
        return z===3||z===6?t>=.30:t<=.10;
      }).every(Boolean);
      assert.equal(shunt.won,ok);
      hits+=Number(ok);combinations++;
    }
  }
  assert(hits>2);assert.equal(combinations,8712);
  // Matching the white traces sets the window, it cannot substitute
  // the initial window or an archived ideal notch for the new shunt.
  const demo=S.history(lab,lab.example);
  assert.equal(demo.length,7);
  assert(!demo.some(t=>t.earlier||show(t.state).archive));
  const observe=key=>show(demo[S.timeline(lab).seek(key).index].state);
  const before=observe(lab.evidence.first),after=observe(lab.evidence.second);
  assert.deepEqual(powers(before),[0,100,100,100,0]);
  assert.deepEqual(powers(after),[0,40.7,0,80,0]);
  assert.equal(after.state.base[3]/4,18.75);assert(after.won);
  assert(!go(before,["line",197,77]).won);assert(go(before,["line",422,77]).won);
  for(const cmd of [["notch2"],["stub",305,22]]){
    assert.equal(S.act(before,cmd),null);
    const actions=[...lab.example.slice(0,-1),cmd];
    assert.equal(S.load(lab,JSON.stringify({proof:actions})).proof,null);
  }
  // Verify that the brace ends on the boom, each receiving element
  // has a support, and the split element is the one wired to the input.
  const {forms}=B.build(id,before);
  const rods=forms.filter(t=>t.kind==="rod");
  const boom=rods.find(t=>t.a[0]===54&&t.b[0]===174);
  const brace=rods.find(t=>t.a[0]===114&&t.b[0]===78);
  const at=x=>boom.a[1]+(x-boom.a[0])*(boom.b[1]-boom.a[1])/(boom.b[0]-boom.a[0]);
  near(brace.b[1],at(brace.b[0]));
  for(let j=0;j<7;j++){
    const x=60+18*j,y=at(x);
    assert(forms.some(o=>o.kind==="box"&&o.at[0]===x&&o.mat==="ceramic"&&o.at[1]+5===y));
    const arms=rods.filter(p=>p.a[0]===x&&p.b[0]===x&&p.a[1]===y-9&&p.b[1]===y-9);
    assert.equal(arms.length,j===1?2:1);
    if(j===1)for(const t of arms)assert((t.a[2]+12)*(t.b[2]+12)>0);
  }
  const coax=forms.find(t=>t.kind==="path"&&t.mat==="rubber");
  assert.deepEqual(coax.points[0],[78,62,-5]);assert.deepEqual(coax.points.at(-1),[197,138,8]);
  for(const tag of ["","-0353","-1457","-1653"]){
    const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
    const saved=S.load(lab,JSON.stringify({actions:proof.slice(0,1),proof}));
    assert.deepEqual(saved.proof,proof);
    const old=show(saved.steps.at(-1).state);
    assert.equal(old.archive.book.revision,"1753");
    assert.equal(old.goal,old.archive.book.goals[0]);
    assert.equal(S.act(old,lead("A",4)),null);
    assert(go(old,proof[1]).met);
    assert.deepEqual(S.load(lab,JSON.stringify({actions:lab.example,proof})).proof,proof);
  }
  console.log(prefix||"zh",chart.size,"pairs,",tested,"rewires,",hits+"/"+combinations,"working tunings, two nodes, four old proofs");
}
check("");check("ja/");
