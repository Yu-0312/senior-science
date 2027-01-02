// node tools/tests/em-spectrum-label-test.js
// Check the plotted wavelength scale, accessible dial values and percentage
// boundaries independently of the in-game integral or the rendering backend.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="x-ray-tube";
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
// Picometres throughout. Above the cutoff a, integrating (a/x)^2(1-a/x)
// and dividing by the total a/2 gives the following interval area.
function area(a,lo,hi){
  if(hi<=a)return 0;
  lo=Math.max(a,lo);
  return 100*a*(hi-lo)*(2*lo*hi-a*(hi+lo))/(lo*hi)**2;
}
for(const prefix of ["","ja/"]){
  const w={},load=name=>Function("window",read(prefix+"js/missions/"+name+".js"))(w);
  for(const name of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(name);
  const {studio:S,spatial:B,art:{tools:T}}=w.ProbeLab;
  let text;T.W=(...a)=>text?.push(a);
  for(const name of ["em-studio","em-solids","instruments"])load(name);
  const lab=S.labs.get(id),show=s=>S.frame(lab,s),demo=S.history(lab,lab.example);
  const act=(v,...a)=>show(S.act(v,a));
  assert.equal(demo.length,7);
  const pair=[lab.evidence.first,lab.evidence.second].map(token=>{
    const item=S.timeline(lab).seek(token);
    return show(demo[item.index].state);
  });
  assert.deepEqual(pair.map(v=>v.state.base.slice(0,2)),[[20,3],[20,4]]);
  for(const [i,v] of pair.entries()){
    assert(v.reading.includes("最短波長 0.062 nm"));
    assert(v.reading.includes("P = "+(60+20*i)+" W"));
  }
  const ready=show(demo[5].state);
  assert.equal(S.act(ready,["detector",149,19]),null);
  for(let v=15;v<=65;v+=5)for(let i=1;i<=5;i++){
    text=[];
    const q=act(act(ready,"kv",66+(v-15)*6.4,202),"ma",430,40+25*i);
    assert.equal(q.controls.get("kv").value,v+" kV");
    assert.equal(q.controls.get("ma").value,i+" mA");
    assert(q.reading.includes(+(1.24/v).toFixed(4)+" nm"));
    assert(q.reading.includes("P = "+v*i+" W"));
    assert(text.some(([,y,label,,size])=>y<30&&label==="λ (nm)"&&size>=16));
    for(let j=1;j<=5;j++)assert(text.some(([x,y,label,,size])=>
      Math.abs(x-42-2370*j/40)<1e-6&&y>166&&y<181&&+label===j/40&&size>=15));
    const film=B.build(id,q).parts.find(p=>p.key==="film");
    assert.equal(film.kind,"pad");assert(film.label.length<=6);
    text=null;
  }
  let solutions=0,windows=0;
  function check(v,c,h){
    const dial=v===40?ready:act(ready,"kv",66+(v-15)*6.4,202);
    const q=act(dial,"film",Math.round(42+2.37*c),143-h*5);
    const lo=c-h,hi=c+h,band=lo/1000+"–"+hi/1000+" nm";
    assert.equal(q.controls.get("film").value,band);assert(band.length<=15);
    assert(q.reading.includes(band));
    const [p,n]=[...q.reading.matchAll(/([\d.]+)%/g)].map(m=>+m[1]);
    const prev=area(62,lo,hi),now=area(1240/v,lo,hi);
    assert(Math.abs(prev-p)<=.00500001&&Math.abs(now-n)<=.00500001);
    assert.equal(p<=1,prev<=1+1e-7);
    assert.equal(n>=20,now>=20-1e-7);
    assert.equal(q.won,v===40&&p<=1&&n>=20);
    windows++;solutions+=+q.won;
    return [p,n];
  }
  for(let c=35;c<=115;c++)for(let h=1;h<=20;h++)check(40,c,h);
  assert.equal(check(40,66,3)[0],1.004);
  assert.equal(check(40,65,13)[1],19.999);
  assert.equal(check(30,59,16)[1],19.9999);
  assert(solutions>5);
  for(const tag of ["","-0353","-1457","-1653"]){
    const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
    const v=show(S.history(lab,proof).at(-1).state);
    assert(v.won);assert.deepEqual(S.load(lab,JSON.stringify({proof})).proof,proof);
    if(proof.at(-1)[0]==="detector"){
      assert(v.reading.endsWith("λ = 0.045 nm · 0% → 99.7%"));
      assert.equal(v.controls.get("film").value,"0.045 nm");
    }else assert(v.reading.endsWith("22.58%"));
  }
  console.log(prefix||"zh/",id,"55 dial pairs,",windows,"windows,",solutions,"solutions, teacher pair, 4 transcripts");
}
