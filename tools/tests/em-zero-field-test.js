// node tools/tests/em-zero-field-test.js
// Compare signed fields with the long-wire law. Reproduce old proofs and
// new nulls at all 12 spacings, in either wiring order, without a browser.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="current-field";
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const near=(x,y,e=1e-7)=>assert(Math.abs(x-y)<e,x+" ≠ "+y);
const wire=(amps,cm)=>4e-7*Math.PI*amps/(2*Math.PI*cm/100)*1e6;
const signed=(left,d,L)=>wire(left,d)+wire(9-left,d-L);
const scan=t=>["scan",70+6*t,120],space=L=>["spacing",70+18*L,184];
const lead=(L,left)=>["feed",left===6?70:70+18*L,57];
function check(prefix){
  const w={},load=f=>Function("window",read(prefix+"js/missions/"+f+".js"))(w);
  for(const f of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(f);
  const {art:{tools:T},studio:S,spatial:M}=w.ProbeLab;
  let g;for(const name of ["A","C","L","R","W"])T[name]=(...a)=>g?.[name].push(a);
  for(const f of ["em-studio","em-solids","instruments"])load(f);
  const m=S.labs.get(id),show=s=>S.frame(m,s),steps=S.history(m,m.example);
  const go=(v,...route)=>{
    for(const a of route){
      const next=S.act(v,a);assert(next,"no control "+a);
      v=show(next);
    }
    return v;
  };
  const field=v=>Number(v.reading.match(/^B = ([-.\d]+) μT/)[1]);
  assert.deepEqual(m.stages.map(p=>p.example.length),[1,1,3]);
  assert.equal(steps.length,8);
  assert(!steps.some(t=>t.earlier||show(t.state).archive));
  const views=steps.map(t=>show(t.state));
  assert.deepEqual(views.map(field),[30,29.14,29.14,-5.14,-5.14,0,18,0]);
  assert.deepEqual(views.map(v=>v.won),[false,false,false,false,false,false,false,true]);
  assert.deepEqual([m.evidence.first,m.evidence.second].map(t=>S.timeline(m).seek(t).index),[2,3]);
  const [start,,,,trial]=views;
  assert.equal(M.build(id,{...start,atlas:true}).parts.length,3);
  for(const v of views.slice(0,4)){
    assert(!v.controls.has("keep"));assert(!v.reading.includes("0/2"));
    assert.equal(S.act(v,["feed",70,57]),null);
  }
  for(let d=1;d<12;d++){
    const v=go(start,["probe",90+d*25,120]);
    near(field(v),wire(3,d)-wire(6,d-12),.0051);assert.equal(v.met,d===5);
    const reversed=go(v,["plug",445,154]);
    near(field(reversed),signed(3,d,12),.0051);assert(!reversed.met);
  }
  const readout=(t)=>Math.floor(t/3)+["","⅓","⅔"][t%3];
  function inspect(v,L,j,left,markA,markB){
    const x=70+6*j,right=70+18*L,d=j/3;
    const u=wire(left,d),w=wire(9-left,d-L),B=u+w,sign=Math.abs(B)<1e-8?0:Math.sign(B);
    near(field(v),B,.0051);
    assert.equal(v.won,!!(markA&&markB&&Math.abs(B)<=.5));
    const pair=t=>t?readout(t)+" / "+readout(3*L-t)+" cm":"—";
    assert(v.reading.includes(" · "+left+" / "+(9-left)+" A · "+pair(j)+" · L "+L+" cm"));
    assert(v.reading.endsWith("3∶6 → "+pair(markA)+" · 6∶3 → "+pair(markB)));
    assert.deepEqual(v.state.base.slice(0,6),[d,1,markA,markB,L,left===3?1:0]);
    g={A:[],L:[],W:[],C:[],R:[]};show(v.state);
    const {forms,parts}=M.build(id,v),part=key=>parts.find(p=>p.key===key);
    const tip=(t,c)=>forms.find(o=>o.kind==="rod"&&o.end===0&&o.mat===c&&
      o.a[0]===t&&o.b[0]===t&&o.a[2]===33);
    const arrow=t=>g.A.find(([p,,q])=>p===t&&q===t);
    const gain=35/Math.max(u,-w);
    for(const [x0,z,val,material]of [[78,x-12,u,"ray"],[402,x+12,w,"sun"],[240,x,B,"chalk"]]){
      const text=g.W.find(([a,y])=>a===x0&&y===19)[2],a=arrow(z),t=tip(z,material);
      const direct=Math.abs(val)<1e-8?0:Math.sign(val);
      const scaled=Number(text.match(/([.\d]+) μT/)[1]);
      near(scaled,Math.abs(val),.0051);
      assert.equal(text[0],direct>0?"↑":direct<0?"↓":"0");
      if(!direct){assert(!a&&!t);continue;}
      assert(a&&t);
      near(a[1]-a[3],val*gain);
      near(a[3],t.b[1]);
    }
    assert.equal(part("scan").label,field(v)+" μT");
    assert.deepEqual(part("scan").at.slice(0,2),[x,120]);
    assert.deepEqual(part("feed").at.slice(0,2),lead(L,left).slice(1));
    assert.deepEqual(part("spacing").at.slice(0,2),space(L).slice(1));
    const dots=forms.filter(o=>o.kind==="ball"&&o.mat==="ray"&&o.at[2]===45);
    assert.deepEqual(dots.map(o=>o.at[0]),[70,right]);
    // Outside either conductor both contributions always point the same
    // way. Check the arrows and the signed vector sum independently.
    for(const [t,sgn]of [[28,-1],[right+42,1]]){
      for(const [dx,mat]of [[-5,"ray"],[5,"sun"]]){
        const a=arrow(t+dx);assert.equal(Math.sign(a[1]-a[3]),sgn);
        const q=forms.find(o=>o.kind==="rod"&&o.end===0&&o.mat===mat&&o.b[0]===t+dx&&o.b[2]===5);
        assert.equal(Math.sign(q.a[1]-q.b[1]),sgn);
      }
      assert.equal(Math.sign(signed(left,(t-70)/18,L)),sgn);
    }
    for(const [t,mat]of [[markA,"#79CAFF"],[markB,"#C1A1FF"]]){
      const bars=forms.filter(o=>o.kind==="box"&&o.mat===mat&&o.w===3);
      assert.deepEqual(bars.map(q=>q.at[0]),t?[70+6*t]:[]);
      if(t)assert(g.L.some(([a,y,b,z])=>a===70+6*t&&b===a&&y===162&&z===194));
    }
    assert.equal(sign===0,Math.abs(B)<=.5);
    g=null;
  }
  // Recover both wire locations from the physical contacts of the
  // model, including the oblique projection of a small touch target.
  function align(v,L){
    for(const p of M.build(id,v).parts.filter(p=>p.kind)){
      const desired=p.key==="scan"?[scan(L),scan(2*L)]:p.key==="feed"?[lead(L,3),lead(L,6)]:[space(8),space(19)];
      for(const shear of [0,.0016]){
        const project=([x,y,z])=>{
          const w=1+shear*(x-240);
          return [.5+(x-240+.12*z)/(500*w),.5+(y-120+shear*50*(x-240))/(420*w),0,w];
        };
        const track=M.guide(p,project,288,248);
        for(const [,x,y]of desired){
          const [a,b]=project([x,y,p.at[2]]);
          assert.deepEqual(track.read((288*a-track.start.x)*track.gain,(248*b-track.start.y)*track.gain).value,[x,y]);
        }
      }
    }
  }
  let points=0,orders=0;
  for(let L=8;L<=19;L++)for(const left of [3,6]){
    const v=go(trial,space(L),lead(L,left)),j=L*left/3;
    align(v,L);
    for(let t=6;t<=3*L-6;t++){
      const q=go(v,scan(t));
      const a=j===t&&left===3?j:v.state.base[2],b=j===t&&left===6?j:v.state.base[3];
      inspect(q,L,t,left,a,b);points++;
    }
    // Use a non-null setting before wiring either way, so the right
    // carriage cannot accidentally record a first null on its own.
    const start=go(trial,scan(6),space(L),lead(L,left));
    const first=go(start,scan(j)),swap=go(first,lead(L,9-left)),end=go(swap,scan(3*L-j));
    inspect(first,L,j,left,left===3?j:0,left===6?j:0);
    inspect(swap,L,j,9-left,left===3?j:0,left===6?j:0);
    assert(!swap.won&&Math.abs(field(swap))>.5);
    inspect(end,L,3*L-j,9-left,L,2*L);assert(end.won);orders++;
    assert(!go(end,scan(j)).won);assert(go(end,scan(j),lead(L,left)).won);
    assert(!go(end,space(L===8?9:L-1)).won);
    const off=go(first,["feed",70+9*L,57]);
    assert(S.same(off.state,first.state));
    for(const dx of [-2,2])assert(go(swap,["scan",70+6*(3*L-j)+dx,120]).won);
    for(const cm of [-1e4,-12,-.01,L+.01,L+12,L+1e4])
      assert.equal(Math.sign(signed(left,cm,L)),cm<0?-1:1);
  }
  assert(!go(trial,scan(12),scan(24)).won);
  assert(!go(trial,space(15),lead(15,6),space(12),scan(24)).won);
  const clipped=go(trial,space(19),scan(51),space(8));
  inspect(clipped,8,18,3,0,0);
  for(const tag of ["","-0353","-1457","-1653"]){
    const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
    const h=S.history(m,proof);assert.equal(h.length,proof.length+1);
    const edition=tag==="-1653"?"1753":"1457",v=show(h.at(-1).state);
    assert(v.won);assert.equal(v.archive.book.revision,edition);
    assert.equal(v.goal,v.archive.book.goals[2]);assert.equal(v.why,v.archive.book.why);
    for(let n=0;n<=proof.length;n++){
      const data=S.load(m,JSON.stringify({actions:proof.slice(0,n),proof}));
      assert(S.same(data.steps.at(-1).state,h[n].state));assert.deepEqual(data.proof,proof);
    }
    assert.deepEqual(S.load(m,JSON.stringify({actions:m.example,proof})).proof,proof);
  }
  assert.equal(S.act(trial,["wire",330,170]),null);
  assert(!views[5].legacyControls.size);
  const crossed=[...m.example.slice(0,5),["wire",314,170],["wire",346,170],["wire",330,170]];
  assert.equal(S.load(m,JSON.stringify({proof:crossed})).proof,null);
  console.log(prefix||"zh",points,"signed field readings,",orders,"null pairs, both teacher nodes and four old proofs");
}
check("");check("ja/");
