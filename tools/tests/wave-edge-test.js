// Independent physical checks for alternative measurements, including reverse order.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ctx = vm.createContext({window:{}});
for(const file of ["engine","scene","studio","wave-studio","spatial","wave-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+file+".js","utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B} = ctx.window.ProbeLab;
const rad = deg => deg*Math.PI/180;
const {sin,cos,tan,asin,sqrt,round} = Math;
function lab(id,stages,verify){
  const spec = S.labs.get(id);
  assert.equal(spec.stages.length,stages);
  const view = state => S.frame(spec,state);
  const won = state => view(state).won;
  function go(state,...actions){
    for(const act of actions){
      const live=view(state);
      let next=S.act(live,act);
      if(live.legacyControls.has(act[0])){
        const archive={"rgb-color-mixing":["filter","blackout","total"],"brownian-diffusion":["radius"],"critical-angle":["outside"]};
        assert(archive[id]?.includes(act[0]),id+" unexpected legacy control");
        assert.equal(next,null,id+" replay command leaked");
        next=S.history({...spec,initial:state},[act])[1]?.state;
      }
      state=next;
      assert(state,id+" missing "+act[0]);
    }
    return state;
  }
  const path = S.history(spec,spec.example);
  assert.equal(path.length,spec.example.length+1);
  for(const [i,{state}] of path.entries()){
    const v = view(state), model = B.build(id,v);
    assert.equal(v.won,i===path.length-1,id+" premature or missing completion");
    assert(!/NaN|Infinity|undefined/.test(v.reading));
    if(i)assert(!S.same(state,path[i-1].state),"no-op in "+id);
    for(const ctrl of v.controls.values()){
      if(!ctrl.apply||ctrl.key==="@next")continue;
      const part = model.parts.find(p=>p.key===ctrl.key);
      assert(part,id+" missing 3D binding for "+ctrl.key);
      if(ctrl.kind==="drag")assert(part.kind==="pad"||part.kind==="slide");
    }
  }
  const final=path.find(s=>s.state.prior.length===stages-1).state;
  verify({go,won,view,final,start:spec.initial});
}

lab("brownian-diffusion",2,({go,won,view,start,final})=>{
  // Every putative drift vector aligns a candidate's endpoints. Only the fixed
  // bead has zero residual throughout the 4-second exposure.
  for(const [i,p] of [[145,56],[114,149],[176,149],[207,56],[145,118]].entries()){
    assert.equal(view(go(start,["stage",...p])).met,i===4);
  }
  const ends=[[135,75],[113,141],[157,141],[179,75]];
  const rms9=sqrt((2**2+2+2+8)/4*9/4);
  for(const sparse of [false,true]){
    const scene=sparse?go(final,["sample"]):final;
    // At 2 s, A's intermediate location is (-1.9, 1.4).
    const coarse=Math.hypot(1.9,1.4)+Math.hypot(1.9,.6);
    assert(view(scene).reading.includes(sparse?coarse.toFixed(1)+"/3.6/2.6/2.9":"6.5/7.3/6.7/6.5"));
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const pair=go(scene,["bead"+i,...ends[j]]);
      for(const r of [2,rms9,4.5]){
        const attempt=go(pair,["radius",445,221-40*r]);
        const pass=i===(sparse?0:1)&&j===3&&r===rms9;
        assert.equal(won(attempt),pass);
        if(pass)assert(!won(go(attempt,["sample"])),"the route ranking depends on sampling");
      }
    }
  }
});

lab("rgb-color-mixing",2,({go,won,view,final,start})=>{
  const mix=(r,g)=>["mix",132+8*(12-r-2*g),26+13*(12-r)];
  const total=t=>["total",48+(t-2)*36,214];
  assert(view(go(start,mix(6,3))).met);
  assert(!view(go(start,mix(6,3),total(8))).met);
  const solutions=[];
  const ambient=[[1,3,0],[.5,1.5,0],[1,1,0]];
  for(let f=0;f<3;f++){
    const scene=go(final,...Array(f).fill(["filter"]));
    const dark=go(scene,["blackout"]);
    assert(view(dark).reading.endsWith(ambient[f].join(" ∶ ")));
    for(const t of [2,4,6,8]){
      const scaled=go(scene,total(t));
      for(let r=0;r<=12;r++)for(let g=0;g<=12-r;g++){
        const chosen=go(scaled,mix(r,g));
        const expected=[4,2,2].map((v,i)=>v-ambient[f][i]);
        const pass=[r,g,12-r-g].every((v,i)=>v*t===expected[i]*12);
        assert.equal(won(chosen),pass,"linear channel balance");
        if(pass){
          solutions.push([f,t,r,g]);
          assert(!won(go(chosen,["blackout"])));
          assert(!won(go(chosen,["filter"])));
        }
      }
    }
  }
  assert.deepEqual(solutions,[[1,6,7,1],[2,6,6,2]]);
});

lab("apparent-depth",2,({go,view,won,start,final})=>{
  const needle=d=>["pin",180,78+10*d];
  const angles=[5,10,15,20,25,30,35];
  const eye=i=>["view",round(240+120*tan(rad(i))+58*tan(asin(4*sin(rad(i))/3))),20];
  // Eliminate the angle in air before comparing apparent height with the pin.
  const depth=i=>12*sqrt(9-16*sin(rad(i))**2)/(4*cos(rad(i)));
  assert(view(go(start,needle(9))).met);
  const accepted=new Set();
  for(let h=3;h<=12;h+=.5){
    const setup=go(final,needle(h));
    for(const i of angles){
      const frozen=go(setup,eye(i),["capture"]);
      assert(!won(frozen));
      for(const j of angles){
        const pass=Math.abs(i-j)===5&&(depth(i)-h)*(depth(j)-h)<0;
        const result=go(frozen,eye(j));
        assert.equal(won(result),pass,"pin "+h+" cm, "+i+"° to "+j+"°");
        if(pass){
          accepted.add(h);
          assert(!won(go(result,needle(h-1),needle(h))),"moving the pin invalidates the reference");
          assert(!won(go(result,["capture"])),"same viewpoint twice");
        }
      }
    }
  }
  assert.deepEqual([...accepted],[7.5,8,8.5]);
});

lab("critical-angle",3,({go,won,view,start,final})=>{
  const source=i=>["incident",round(240-110*sin(rad(i))),round(110+110*cos(rad(i)))];
  const arm=v=>["outside",round(240+86*sin(rad(v))),round(110-86*cos(rad(v)))];
  const stage2=go(start,source(45),["@next"]);
  assert(!view(go(stage2,source(60))).met);
  assert(view(go(stage2,source(65))).met);
  assert(!view(go(stage2,source(70))).met);
  const accepted=new Set();
  for(let i=15;i<=75;i+=5){
    const air=1.5*sin(rad(i))>1, b=asin(1.5*sin(rad(i))/1.33);
    // Fresnel reflectance by the sine/tangent forms, averaged over s and p.
    const trans=Number.isNaN(b)?0:1-.5*((sin(rad(i)-b)/sin(rad(i)+b))**2+
      (tan(rad(i)-b)/tan(rad(i)+b))**2);
    for(let v=15;v<=85;v+=5){
      const sampled=go(final,source(i),arm(v));
      assert(!won(sampled),"a wet reading alone cannot verify total internal reflection");
      const wetFirst=go(sampled,["fill"]);
      const dryFirst=go(final,["fill"],source(i),["fill"],arm(v));
      const caught=Math.abs(b-rad(v))<=rad(6)?trans*100:0;
      assert(Math.abs(wetFirst.base[4]-caught)<1e-8);
      assert.equal(won(wetFirst),air&&caught>=90);
      assert.equal(won(dryFirst),won(wetFirst));
      if(won(wetFirst)){
        accepted.add(i);
        assert(!won(go(wetFirst,arm(20),arm(v))),"re-aiming needs a new wet reading");
        assert(!won(go(dryFirst,source(30),source(i))),"new incidence needs a new dry reading");
      }
    }
  }
  assert.deepEqual([...accepted],[45,50,55]);
});
console.log("4 workshops passed: sampling, colour balance, parallax, wet/dry optical sensing");
