// node tools/tests/em-hall-test.js
// Verify the two voltage samples, signed divider, and the independent
// contact-offset experiment. No renderer, filesystem writes, or DOM needed.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="hall-effect";
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const near=(x,y)=>Math.abs(x-y)<1e-7;
const close=(x,y)=>assert(near(x,y),x+" ≠ "+y);
const signed=n=>n>0?"+"+n:String(n);
// mV for a 20 mm bar. The meter's red input is on the lower edge.
const field=.2,width=.02,speed=2,offset=3;
const odd=1000*field*width*speed;
const sample=(s,dx=0)=>offset+s*odd-.5*dx;
const scale=v=>240+10*v;
const set=(middle,radius)=>["divider",scale(middle),121+10*radius];
function inspect(lang){
  const page={},load=f=>Function("window",read(lang+"js/missions/"+f+".js"))(page);
  for(const f of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(f);
  const {studio:S,spatial:B,art:{tools:T}}=page.ProbeLab;
  let drawing;
  for(const f of ["C","W","L","R","P","A"])T[f]=(...args)=>drawing?.[f].push(args);
  for(const f of ["em-studio","em-solids","instruments"])load(f);
  const lab=S.labs.get(id),frame=state=>S.frame(lab,state),start=frame(lab.initial);
  const go=(v,...actions)=>{
    for(const a of actions){
      const next=S.act(v,a);assert(next,"unavailable "+a);
      v=frame(next);
    }
    return v;
  };
  const look=v=>{
    const g=drawing={C:[],W:[],L:[],R:[],P:[],A:[]};
    frame(v.state);drawing=null;
    return {...B.build(id,v),g};
  };
  const needle=(forms,x,y,z,w,value)=>{
    const pivot=y+w*.64*.31;
    const rods=forms.filter(t=>t.kind==="rod"&&near(t.a[0],x)&&near(t.a[1],pivot)&&near(t.a[2],z+3.65));
    assert.equal(rods.length,Number(value!=null));
    if(value!=null){
      const [a,b]=rods[0].b;
      close(Math.atan2(a-x,pivot-b)/.94,value/17);
    }
  };
  assert.deepEqual(lab.stages.map(p=>p.example.length),[3,3]);
  const demo=S.history(lab,lab.example);
  assert.equal(demo.length,8);
  assert(!demo.some(t=>t.earlier||frame(t.state).archive));
  assert(frame(demo.at(-1).state).won);
  assert(!start.met&&!start.won);
  assert.equal(S.act(start,["@next"]),null);
  assert.equal(S.act(start,["sample"]),null);
  assert.equal(S.act(start,["field"]),null);
  const pins=B.build(id,{...start,atlas:true}).parts;
  assert.equal(pins.length,2);
  const cold=look(start);
  needle(cold.forms,408,46,35,109,null);
  assert(!/(?:\+11|-5)\b/.test(start.reading));
  assert(!cold.g.R.some(r=>r[1]===114&&r[2]===10),"sampling stops visible too early");
  // Both field orders, either fixed polarity, and divider-first operation
  // must work. A real reading, not a button count, feeds the test.
  let checks=0,wins=0,shifts=0;
  for(const s of [1,-1]){
    const first=[s>0?"in":"out"],second=[s>0?"out":"in"];
    const v=go(start,first),pair=go(v,second);
    assert(!v.met&&!pair.met);
    const current=look(v),complete=look(pair);
    needle(current.forms,408,46,35,109,sample(-s));
    needle(complete.forms,408,46,35,109,sample(s));
    assert(current.g.W.some(w=>w[2]===signed(sample(-s))+" mV"));
    assert(!current.g.W.some(w=>w[2]===signed(sample(s))+" mV"));
    assert.deepEqual(pair.state.base.slice(0,3),[s,sample(1),sample(-1)]);
    assert.equal(S.act(pair,["@next"]),null);
    assert.equal(S.act(pair,["sample"]),null);
    assert(!go(v,first,first,set(offset,odd)).met);
    assert(go(start,set(offset,odd),first,second).met);
    for(const d of [1,-1]){
      const z=scale(sample(d));
      assert(complete.g.R.some(r=>r[0]+r[2]/2===z&&r[1]===114&&r[2]===10));
      assert(complete.forms.some(t=>t.kind==="box"&&t.at[0]===z&&t.at[1]===111&&t.mat===(d>0?"ray":"violet")));
    }
    const foot=p=>p.kind==="hoop"&&p.at[1]===121;
    const handle=complete.parts.find(p=>p.key==="divider");
    assert.equal(handle.kind,"pad");
    // One straight-on and one oblique projection, both on a phone panel.
    const projections=[0,.0017].map(shear=>{
      const project=([x,y])=>{
        const w=1+shear*(x-240);
        return [.5+(x-240)/(500*w),.5+(y-120+shear*70*(x-240))/(430*w),0,w];
      };
      const g=B.guide(handle,project,288,246);assert(g?.pad);
      return (x,y)=>{
        const [u,v]=project([x,y]);
        return g.read((288*u-g.start.x)*g.gain,(246*v-g.start.y)*g.gain).value;
      };
    });
    for(let m=-10;m<=10;m++)for(let h=1;h<=10;h++){
      const act=set(m,h),q=go(pair,act),{g,parts,forms}=look(q);
      for(const project of projections)assert.deepEqual(project(...act.slice(1)),act.slice(1));
      const joint=parts.find(p=>p.key==="divider").at;
      assert.deepEqual(joint.slice(0,2),act.slice(1));
      const ends=[m-h,m+h].map(scale);
      assert.deepEqual(forms.filter(foot).map(t=>t.at[0]).sort((a,b)=>a-b),ends);
      for(const x of ends)assert(g.C.some(t=>t[0]===x&&t[1]===121&&t[2]===7));
      assert.equal(q.met,m===offset&&h===odd);
      assert.equal(q.controls.has("@next"),q.met);
      assert(!q.won);checks++;
    }
    const align=go(pair,set(offset,odd));
    for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
      const [name,x,y]=set(offset,odd);
      assert(go(pair,[name,...S.pointer(pair.controls.get(name),[x+dx,y+dy])]).met);
    }
    assert(!go(align,set(offset,odd-1)).met);
    const next=go(align,["@next"]);
    assert.deepEqual(next.state.prior,[align.state.base]);
    assert.deepEqual(next.state.base,[s,sample(1),sample(-1),0,0]);
    assert(!next.legacyControls.has("null"),"retired null knob reached through current records");
    // Independent contact motion. Reversal cancels differential voltage
    // in the half sum and cancels both offsets in the half difference.
    for(let black=-6;black<=6;black++)for(let red=-6;red<=6;red++){
      const delta=red-black,upper=["upper",152+15*black,62],lower=["lower",152+15*red,166];
      const q=go(next,upper,lower),reversed=go(q,["field"]);
      assert.deepEqual(q.state,go(next,lower,upper).state);
      assert.deepEqual(q.state,go(reversed,["field"]).state);
      const [a,b]=q.reading.match(/[+-]?\d+(?:\.\d+)?/g).map(Number);
      close((a+b)/2,offset-.5*delta);close((a-b)/2,odd);
      const view=look(q);
      needle(view.forms,370,108,38,105,sample(s,delta));
      assert(view.g.W.some(t=>t[2]===sample(s,delta)+" mV"));
      const cable=d=>view.forms.find(t=>t.kind==="path"&&t.mat===(d>0?"red":"rubber"));
      for(const d of [-1,1]){
        const lead=cable(d);
        assert.deepEqual(lead.points[0],[152+12*(d>0?red:black),119+45*d,31]);
        assert.deepEqual(lead.points.at(-1),[320,121+52*d,48]);
      }
      const solved=go(q,["drift",208,110]),expected=offset===.5*delta;
      assert.equal(solved.won,expected);
      assert.equal(go(solved,["field"]).won,expected);
      assert(!go(q,["drift",96,110]).won);
      if(expected){
        for(let i=-14;i<=14;i++)assert.equal(go(q,["drift",152+7*i,110]).won,i/4===speed);
        wins++;
      }
      shifts++;
    }
  }
  assert.equal(wins,14);
  const timeline=S.timeline(lab),node=token=>{
    const {index,chapter,changed}=timeline.seek(token);
    assert(chapter&&!changed);assert.equal(timeline.token(index),token);
    return frame(demo[index].state);
  };
  const e=lab.evidence;
  assert(!node(e.first).archive&&!node(e.second).archive);
  assert.equal(node(e.first).state.base[3],0);
  assert.equal(node(e.second).state.base[5],-2);
  assert.equal(node(e.second).state.base[3],1);
  for(const [token,dx] of [[e.first,0],[e.second,2]]){
    const readings=node(token).reading.match(/[+-]?\d+(?:\.\d+)?/g).slice(0,2).map(Number);
    assert.deepEqual(readings,[sample(1,dx),sample(-1,dx)]);
    close(readings[0]-readings[1],2*odd);
  }
  let archives=0;
  const save=(actions,proof)=>S.load(lab,JSON.stringify({actions,proof}));
  for(const tag of ["","-0353","-1457","-1653"]){
    const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
    for(let i=1;i<=proof.length;i++){
      const old=save(proof.slice(0,i),proof);
      assert.equal(old.steps.length,i+1);assert.deepEqual(old.proof,proof);
      const q=frame(old.steps.at(-1).state);
      assert.equal(q.archive?.book,lab.previousEdition);
      assert.equal(q.won,i===proof.length);
      if(!q.state.prior.length){
        assert(q.controls.has("field")&&q.controls.has("sample"));
        assert.equal(q.goal,lab.previousEdition.goals[0]);
      }
    }
    assert.equal(save([],proof.slice(0,-1)).proof,null);
    const mixed=save([["out"]],proof);
    assert.deepEqual(mixed.proof,proof);
    assert(!frame(mixed.steps.at(-1).state).archive);
    archives++;
  }
  // Old and current trial commands cannot be spliced together for credit.
  for(const bad of [[["out"],["field"]],[["field"],["in"]],[["out"],["in"],["@next"]],
    [set(0,3),["sample"]],[["sample"],["divider",270,201]]]){
    assert.equal(S.history(lab,bad).length,bad.length);
    assert.equal(save([],bad.concat(lab.example.slice(3))).proof,null);
  }
  console.log(lang||"zh/",checks,"divider states,",shifts,"contact pairs,",wins,"balanced poses,",archives,"historical proofs");
}
inspect("");
inspect("ja/");
