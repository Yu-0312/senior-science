// Run from the site root with node tools/tests/wave-decisions-test.js.
// Preserve past demonstrations by replay only. New routes below use active
// gestures and independent physical predictions, including rejected near misses.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
for(const file of ["engine","scene","studio","spatial","wave-studio","wave-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+file+".js","utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const prior={
  "coupled-oscillators": [["lever",180,109],["release"],["@next"],["gear"],["lever",110,109],["release"]],
  "torsion-pendulum": [["r0",210,116],["r1",300,116],["@next"],["r0",180,116],["r1",360,116],["wire"],["wire"]],
  "pendulum-measure-g": [["clock"],["reel",336,213],["clock"],["span",162,42],["@next"],["edge",187,101],["reel",326,213],["clock"]],
  "buoyancy": [["left",27,69],["right",453,121],["@next"],["load",302,25],["transfer0",355,59]],
  "gas-laws": [["iso",128,193],["@next"],["iso",200,213],["latch",200,26],["bath",411,50]],
  "phase-change": [["pulse",350,216],["melt"],["@next"],["time",352,174],["heat"]],
  "viscosity-reynolds": [["ink"],["pipe"],["ink"],["@next"],["speed",203,175],["ink"]],
  "density-lab": [["sink"],["snap"],["measure",315,168],["@next"],["tie"],["snap"],["measure",315,128]],
  "calorimetry-mixing": [["split",240,59],["pour"],["@next"],["split",316,59],["pour"]],
  "u-tube-manometer": [["press",396,54],["oil"],["@next"],["press",396,75],["estimate",202,216]],
  "heat-conduction": [["rod0",240,96],["profile",401,55],["@next"],["rod0",360,96],["profile",401,55]],
  "superposition": [["source",26,64],["clock",260,212],["snap"],["@next"],["source",26,129],["clock",260,212],["snap"]],
  "reflection-boundary": [["go"],["left"],["go"],["@next"],["right"],["go"],["left"],["go"]],
  "dispersion": [["left",118,77],["right",182,137],["@next"],["right",390,137],["left",294,77]],
  "refraction-slab": [["flip"],["thick",325,211],["@next"],["thick",389,211],["@next"],["material"],["thick",325,211]],
  "optical-instruments": [["ocular"],["ocular"],["tube",316,195],["@next"],["ocular"],["ocular"],["tube",300,195],["reticle",414,37]],
  "thin-film": [["probe",140,83],["probe",340,83],["@next"],["blade",295,100],["turn",140,213],["coat"]],
  "fiber-optics": [["beam",161,209],["beam",142,209],["coat",330,209],["@next"],["beam",161,209],["coat",390,209],["loss",188,48]],
  "lens-focal-measurement": [["mirror",404,112],["@next"],["pin",140,112],["mirror",309,112]],
  "apparent-depth": [["pin",180,168],["@next"],["pin",180,158],["view",336,20],["capture"],["view",361,20]],
  "brewster-angle": [["light",127,82],["@next"],["polar",432,114,446,79],["plate",52,208]]
};
const rad=x=>Math.PI*x/180,round=Math.round,next=["@next"],tried=new Set();
let checks=0,proofs=0;
function lab(id,run){
  assert(!tried.has(id));tried.add(id);
  const spec=S.labs.get(id),old=prior[id];
  const archived=S.load(spec,JSON.stringify({actions:old,proof:old}));
  assert(archived.proof&&archived.steps.length===old.length+1,id+" archived demonstration");
  assert.equal(S.load(spec,JSON.stringify({proof:old.slice(0,-1)})).proof,null,id+" incomplete proof");
  for(const [i,a] of old.entries()){
    const v=S.frame(spec,archived.steps[i].state);
    if(v.legacyControls.has(a[0]))assert.equal(S.act(v,a),null,id+" replay key exposed "+a[0]);
  }
  proofs++;
  const history=S.history(spec,spec.example);
  const start=spec.initial,view=state=>S.frame(spec,state);
  const final=history.find(({state})=>state.prior.length===spec.stages.length-1).state;
  assert.equal(history.length,spec.example.length+1,id);
  for(const [i,{state}]of history.entries()){
    const v=view(state),model=B.build(id,v);
    assert.equal(v.won,i===history.length-1,id+" demo verdict "+i);
    const key=spec.example[i]?.[0];
    if(key)assert(v.controls.get(key)?.apply,id+" non-live demo "+key);
    if(key&&key!=="@next")assert(model.parts.some(p=>p.key===key),id+" missing tool "+key);
  }
  const go=(state,...commands)=>commands.reduce((s,c)=>{
    const result=S.act(view(s),c);
    assert(result,id+" unavailable "+c);
    return result;
  },state);
  const expect=(state,correct)=>{
    const v=view(state);
    checks++;
    if(v.won!==correct)assert.fail(id+" "+JSON.stringify(state)+" verdict "+v.won+" expected "+correct+" "+v.reading);
  };
  run({start,final,go,view,expect,model:s=>B.build(id,view(s))});
}
lab("coupled-oscillators",({start,go,view,expect})=>{
  for(const x of [-3,-2,-1,1,2,3]){
    const q=go(start,["tow",150+10*x,109],["release"],next);
    assert.equal(q.prior[0][0],x);
    for(const a of [-1.5,1.5]){
      const b=go(q,["left",150+x*a*10,52],["right",330-x*a*10,52]);
      expect(b,false);
      expect(go(b,["release"]),true);
      expect(go(b,["right",330-x*a*10+5,52],["release"]),false);
    }
  }
  assert(!view(go(start,["gear"],["tow",180,109],["release"])).met);
});
lab("torsion-pendulum",({go,expect})=>{
  const spec=S.labs.get("torsion-pendulum");
  let good=0;
  for(let i=1;i<=3;i++)for(let j=1;j<=6;j++){
    // Enter the former one-diameter apparatus through an archived action.
    const old=S.history(spec,[...prior["torsion-pendulum"].slice(0,3),["r0",240-i*30,116]]);
    assert.equal(old.length,5);
    const a=go(old.at(-1).state,["r1",240+j*30,116]);
    for(let l=4;l<=36;l++){
      const ok=i>=2&&j===2*i&&i*i*l===36;
      expect(go(a,["jaw",454,round(207-4.5*l)]),ok);
      if(ok)good++;
    }
  }
  assert.equal(good,2);
});
lab("pendulum-measure-g",({start,go,expect})=>{
  const T=l=>2*Math.PI*Math.sqrt((l+5)/980),measure=l=>["reel",216+12*(l-75),213];
  let count=0;
  for(let a=75;a<=95;a+=5)for(let b=75;b<=95;b+=5){
    if(a===b)continue;
    const turn=rad(150+24*round(10*Math.abs(T(a)**2-T(b)**2)));
    const q=go(start,measure(a),["clock"],measure(b),["clock"],
      ["span",round(179+42*Math.cos(turn)),round(80+42*Math.sin(turn))],next);
    assert.equal(q.base[1],a);assert.equal(q.base[3],b);
    for(let l=40;l<=64;l++){
      const p=go(q,["edge",187,101],["reel",216+10*(l-40),213]);
      expect(p,false);
      const ok=Math.abs(5*T(l)-2*T(a)-2*T(b))<=.10;
      expect(go(p,["compare"]),ok);
      if(ok){
        count++;
        for(const c of [4,6])expect(go(p,["edge",187,46+11*c],["compare"]),false);
      }
    }
  }
  assert.equal(count,60);
});
lab("buoyancy",({start,go,expect})=>{
  for(const n of [4,8]){
    const base=go(start,["left",27,173-13*n],["right",453,173-13*(12-n)],next);
    for(const i of [0,1])for(let step=1;step<=16;step++){
      const x=125+i*230,y=20+4*step,key="haul"+i;
      const single=go(base,[key,x,y,480-x,y]),split=go(base,[key,x,y],[key,480-x,y]);
      assert(S.same(single,split),"continuous and staged lifts");
      const left=n+2+(i?1:-1)*step/4;
      expect(single,left===7);
      if(single.base[3])assert.deepEqual(Array.from(go(single,["restore"]).base.slice(0,2)),[n,12-n]);
    }
  }
});
lab("gas-laws",({start,go,expect,view})=>{
  const X=v=>56+72*v,K=T=>105+(T-300)/2;
  for(let first=1;first<=2;first+=.25){
    const target=400/first;
    let measured;
    for(let p=100;p<=550;p+=10){
      const q=go(start,["forecast",X(first),222-.2*p]);
      assert.equal(view(q).met,Math.abs(target-p)<=10);
      if(view(q).met)measured=q;
    }
    const setup=go(measured,next);
    let solutions=0,without=0;
    for(let v=.75;v<=4;v+=.25){
      const free=go(setup,["pull",X(v),60]);
      // Restoring pressure at the larger volume needs T = 300 v / v0 (PV = nRT).
      const need=300*v/first;
      for(const [i,c]of [.2,.5,2].entries())for(let j=1;j<=5;j++){
        const fixed=go(free,["heat"+i,X(v),20+14*j]),[volume,T]=fixed.base;
        // Heating without a forecast never wins, even at the right pressure.
        assert.equal(volume,v);
        assert(Math.abs(750*c*j+300-T*(1+c*j))<1e-9,"thermal balance");
        assert(!view(fixed).controls.get("pull").apply,"piston locked");
        const pressure=100*4*T/300/v,restored=v>first&&Math.abs(pressure-target)<=2;
        expect(fixed,false);if(restored)without++;
        // Forecast first, then insert. Only a temperature near the result counts.
        for(const guess of [need-30,need-10,need,need+10,need+30]){
          if(guess<300||guess>790||v<=first)continue;
          const tG=300+10*Math.round((guess-300)/10),q=go(free,["predictT",K(tG),106],["heat"+i,X(v),20+14*j]);
          assert.equal(q.base[7],tG,"forecast is kept through the cartridge");
          const ok=restored&&Math.abs(tG-T)<=10;
          expect(q,ok);if(ok&&guess===need)solutions++;
          expect(go(q,["cool"]),false);
          assert.equal(go(q,["cool"]).base[7],0,"a cooled gas needs a new forecast");
        }
      }
      // A new volume discards the old forecast.
      if(v>first)assert.equal(go(go(free,["predictT",K(500),106]),["pull",X(v),60]).base[7],0);
      else assert(!view(free).controls.has("predictT"),"no forecast before expanding");
    }
    assert(without>=3,"restoring pressure alone is not enough");
    assert(solutions>=2,"alternatives for every measured volume");
  }
  // A recording made before the forecast keeps its old controls and still wins.
  const measured=go(start,["forecast",164,168]);
  const old=S.history(S.labs.get("gas-laws"),[["forecast",164,168],["@next"],["ram",218,60],["cell1",218,34]]).at(-1).state;
  assert.equal(old.base.length,7);
  expect(old,true);
  expect(go(go(measured,next),["pull",218,60],["heat1",218,34]),false);
  expect(go(go(measured,next),["pull",218,60],["predictT",180,106],["heat1",218,34]),true);
});
lab("phase-change",({final,go,expect})=>{
  // Q = m L: melting another 25 g of ice at L = 334 J/g needs 8350 J. The heater gives
  // 167 W (334 W in cells 4-7) for 5 s per cell, so the window must cover 10 squares of 835 J.
  const power=[167,167,167,167,334,334,334,334,167,167,167,167];
  let good=0,guessed=0;
  for(let a=0;a<12;a++)for(let b=a+1;b<=12;b++){
    const stop=["stop",264+17*b,211],q=go(final,stop,["start",264+17*a,112],stop);
    expect(q,false);
    const energy=5*power.slice(a,b).reduce((sum,w)=>sum+w,0),squares=energy/835;
    // Firing without a prediction, or with the wrong count, never wins even when Q is right.
    const blind=go(q,["band"]);
    assert.equal(blind.base[0]-blind.prior[0][0],energy);
    expect(blind,false);
    // The archived fire key still decodes old recordings but cannot be used live.
    assert.equal(final.prior.length,1);
    for(let k=0;k<=16;k++){
      const t=go(q,["count",264+12*k,231],["band"]);
      assert.equal(t.base[7],k);
      expect(t,energy===25*334&&k===squares);
      if(energy===8350&&k===squares)good++;
      else if(k!==squares&&energy===8350)guessed++;
    }
    // Moving a contact after the prediction keeps it, but a new exposure is needed.
    const kept=go(q,["count",264+12*10,231],["stop",264+17*Math.min(12,b+1),211]);
    assert.equal(kept.base[7],10);expect(kept,false);
  }
  assert.equal(good,5);
  assert.equal(guessed,5*16);
});
lab("viscosity-reynolds",({start,go,expect,model})=>{
  const depth=(j,y)=>["needle",99,round(84+y*j/12)],speed=x=>["speed",115+88*(x-.5),175];
  for(let i=-11;i<=11;i++){
    const both=go(start,depth(i,22),["ink"],["pipe"],["ink"],next),q=go(both,speed(1.5));
    let good=0;
    for(let j=-11;j<=11;j++){
      const trial=go(q,depth(j,44)),sample=go(trial,["pulse"]);
      expect(trial,false);
      const ok=Math.abs(3*(1-j*j/144)-2*(1-i*i/144))<=.25+1e-9;
      expect(sample,ok);
      if(ok){
        good++;
        expect(go(sample,speed(1.25),["pulse"]),false);
      }
    }
    assert(good>=2,"symmetric probe positions");
  }
  const dye=q=>model(q).forms.find(f=>f.kind==="path"&&f.mat==="uv");
  assert(!dye(go(start,speed(4))));
  assert(dye(go(start,speed(4),["ink"])).points.some(p=>Math.abs(p[1]-123)>5));
});
lab("density-lab",({final,go,expect,view})=>{
  for(let force=0;force<=24;force++)for(let part=0;part<=20;part++){
    const q=go(final,["press",24,38+force*6],["draft",419,185-6*part]);
    expect(q,force===10&&part===15);
    assert(view(q).reading.includes("→ "+(110+Math.min(force,10))+" mL"));
  }
  expect(go(final,["draft",419,95],["press",24,170],["press",24,98]),true);
});
lab("calorimetry-mixing",({final,go,expect})=>{
  let good=0;
  for(let hot=0;hot<=100;hot+=5)for(let cold=0;cold<=100;cold+=5){
    if(!hot&&!cold)continue;
    const q=go(final,["cold",404,round(156-1.3*cold)],["hot",76,round(156-1.3*hot)]);
    expect(q,false);
    const ok=40*(300-hot-cold)+80*hot+20*cold===300*50;
    expect(go(q,["exchange"]),ok);
    if(ok)good++;
  }
  assert.equal(good,6);
});
lab("u-tube-manometer",({start,final,go,expect,view})=>{
  for(let h=2.5;h<=12.5;h+=2.5){
    const drawn=go(start,["draw",35,160-9.6*h]);
    for(let p=0;p<=1500;p+=50)assert.equal(view(go(drawn,["head",396,164-.08*p])).met,p===100*h);
    const specimen=go(drawn,["head",396,164-8*h],next);
    for(const sign of [-1,1]){
      const delta=sign*(h-.8*h),pressure=round(80*delta);
      const pair=go(specimen,["divide",round(120+85*(1-delta/h)),216]);
      expect(go(pair,["pump",396,116-pressure*.1]),true);
      expect(go(pair,["pump",396,116+pressure*.1]),false);
      expect(go(pair,["pump",396,120-pressure*.1]),false);
    }
  }
  let good=0;
  for(let j=0;j<=20;j++)for(let p=-1000;p<=1000;p+=40){
    const q=go(final,["divide",round(120+8.5*j),216],["pump",396,116-p*.1]);
    const height=10-j,ok=Math.abs(height)===2&&p===800*10*height/100;
    expect(q,ok);if(ok)good++;
  }
  assert.equal(good,2);
});
lab("heat-conduction",({start,go,expect})=>{
  // Retired dual thermometer. Run the historical settings through replay.
  const replay=(initial,...actions)=>{
    const rows=S.history({...S.labs.get("heat-conduction"),initial},actions);
    assert.equal(rows.length,actions.length+1);
    return rows.at(-1).state;
  };
  const swap=(i,j)=>["fit"+i,120+j*120,96],scan=x=>["profile",x,55];
  let good=0;
  for(const exchange of [[swap(0,1)],[swap(0,1),swap(0,2)]]){
    const q=go(start,...exchange,scan(410),next);
    const [p,,r]=q.prior[0],target=(100-10*p+40+10*r)/2;
    for(const [a,b,c] of [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]){
      let set=q;
      for(const [i,v]of [a,b,c].entries())if(set.base[i]!==v)set=replay(set,swap(i,set.base.indexOf(v)));
      const at=x=>100-[a,b,c].reduce((sum,R,j)=>sum+10*R*Math.max(0,Math.min(1,(x-60)/120-j)),0);
      for(let x=60;x<=420;x+=10){
        const l=at(x-30),r=at(x+30),ok=x>=90&&x<=390&&Math.abs(l-r-10)<=1&&Math.abs((l+r)/2-target)<=2;
        expect(replay(set,scan(x)),ok);if(ok)good++;
      }
    }
  }
  assert.equal(good,4);
});
lab("superposition",({final,go,expect})=>{
  for(let main=-6;main<=6;main++)for(let tail=-6;tail<=6;tail++){
    const q=go(final,["crest",235,80-9*main],["tail",272,round(80-5.4*tail)]);
    expect(q,false);
    expect(go(q,["expose"]),main===-4&&tail===4);
  }
});
lab("reflection-boundary",({final,go,expect})=>{
  const first=["photo",225,65],last=["photo",345,163];
  assert.equal(go(final,first).base[3],0,"fixed right returns a trough");
  const right=go(final,["right"]);
  for(const [x,y]of [[225,163],[244,65],[225,82]])assert.equal(go(right,["photo",x,y]).base[3],0);
  const turn=go(right,first);
  expect(go(turn,last),false);
  expect(go(turn,["left"],last),true);
  expect(go(final,["left"],["right"],first,last),true);
  expect(go(final,["left"],["right"],first,["photo",326,163]),false);
});
lab("dispersion",({final,go,expect})=>{
  const results=new Set();
  for(let c=38;c<=55.5;c+=.5)for(let theta=-90;theta<=90;theta+=5){
    const x=230+16*(c-46),u=56*Math.cos(rad(theta)),v=56*Math.sin(rad(theta));
    const q=go(final,["centre",x,110],["arc",round(x+u),round(110-v)]);
    const pass=degrees=>Math.abs(Math.abs(degrees*10-c)*16-u)<=9;
    const ok=pass(5)&&pass(5.5)&&!pass(4.8)&&!pass(5.7);
    expect(q,ok);if(ok)results.add(theta);
  }
  assert(results.has(-45)&&results.has(45));
});
lab("refraction-slab",({final,go,expect})=>{
  // Offset = t sin(i) [1 - cos(i) / sqrt(n² - sin²(i))].
  const offset=(h,n,i)=>h*Math.sin(i)*(1-Math.cos(i)/Math.sqrt(n*n-Math.sin(i)**2));
  const pairs=[];
  for(let h=6;h<=18;h++)for(let a=15;a<=40;a+=.5){
    const t=rad(150+9.6*(a-15));
    const set=go(final,["thick",229+16*(h-6),211],["tilt",round(56+41*Math.cos(t)),round(186+41*Math.sin(t))]);
    const ok=Math.abs(offset(12,1.5,rad(30))-offset(h,1.33,rad(a)))<.01;
    expect(set,ok);if(ok)pairs.push([h,a]);
  }
  assert.deepEqual(pairs,[[11,39],[13,34.5],[15,31],[16,29.5],[17,28]]);
});
lab("optical-instruments",({final,go,expect})=>{
  const target=["finder",392,32];
  expect(go(final,target),false);
  const magnified=go(final,["ocular"],["ocular"]);
  expect(go(magnified,target),false);
  const inFocus=go(magnified,["tube",300,195]);
  expect(go(inFocus,["finder",376,44]),false);
  for(const [x,y]of [[392,32],[384,40],[400,24],[383,32],[392,23],[401,32],[392,41]]){
    expect(go(inFocus,["finder",x,y]),Math.abs(x-392)<=8&&Math.abs(y-32)<=8);
  }
});
lab("thin-film",({start,go,expect,view})=>{
  const one=go(start,["probe",340,83]);
  assert(!view(go(one,["probe",340,83])).met);
  const base=go(one,["probe",140,83],next);
  const good=[];
  for(let t=4;t<=36;t+=2)for(let j=1;j<=15;j++){
    const a=rad(22.5*j);
    const set=go(base,["cycle",36+6.5*(t-4),213],["sector",360+round(65*Math.sin(a)),100-round(65*Math.cos(a))]);
    expect(set,false);
    const done=go(set,["coat"]);
    const A=300+10*t*j/16,B=100+10*t*(16-j)/16;
    const ok=A===360&&B===360||A===600&&B===120;
    expect(done,ok);
    if(ok){
      good.push([t,j]);
      expect(go(done,["cycle",36,213],["cycle",36+6.5*(t-4),213]),false);
    }
  }
  assert.deepEqual(good,[[32,3],[32,15]]);
});
lab("fiber-optics",({final,go,expect,view})=>{
  const options=[];
  for(const [j,n] of [1.48,1.45,1.41,1.36].entries())for(let a=10;a<=30;a+=2){
    const beam=["aim",round(110+33/Math.tan(Math.asin(Math.sin(rad(a))/1.5))),154],shoe=x=>["sleeve",x,14+20*j];
    const choose=go(final,beam),v=view(go(choose,shoe(244)));
    const guide=i=>Math.sin(rad(i))**2<1.5**2-n*n;
    assert.equal(v.reading.includes("訊號漏光"),!guide(a));
    assert.equal(v.reading.includes("雜光導入"),guide(a+12));
    const angle=Math.asin(Math.sin(rad(a+12))/1.5),x=110+33/Math.tan(angle);
    expect(go(choose,shoe(round(x))),false);
    const theta=Math.acos(1.5*Math.cos(angle)/n),exit=x+17/Math.tan(theta);
    for(const mark of [128,251,269,391]){
      const ok=j===2&&(a===24||a===26)&&Math.abs(mark-exit)<=14;
      expect(go(choose,shoe(mark)),ok);
      if(ok)options.push(a);
    }
  }
  assert.deepEqual(options,[24,26]);
});
lab("lens-focal-measurement",({start,go,view,expect})=>{
  const mirror=d=>["mirror",260+8*d,112],pin=p=>["focus",260-8*p,112];
  const starts=new Set();
  for(let h=31;h<=37;h++){
    const setup=go(start,["slit",79,98-7*(h-31)]);
    let far;
    for(let d=6;d<=22;d++){
      const q=go(setup,mirror(d));
      const edge=h*(1+d/15)<=75&&h*(1+(d+1)/15)>75;
      assert.equal(view(q).met,edge);
      if(edge){far=q;starts.add(d);}
    }
    const locked=go(far,next);
    for(const p of [14,15,16]){
      const sample=go(locked,pin(p));
      // Compare the original ray's offset after a paraxial double pass.
      // A sweep done before refocusing cannot validate the new position.
      const z=far.base[1],delta=d=>2*d*(h/8)*(1/10-1/15);
      for(let d=6;d<=22;d++){
        const ok=p===15&&Math.abs(delta(d)-delta(z)/2)<=.2;
        expect(go(sample,mirror(d)),ok);
        if(ok)expect(go(locked,mirror(d),pin(p)),false);
      }
    }
  }
  assert.equal(starts.size,7);
});
lab("apparent-depth",({start,go,view,expect})=>{
  const needle=d=>["pin",180,78+10*d];
  for(const h of [8,10,12]){
    const lift=go(start,["tray",240,78+10*h]);
    const wrong=go(lift,needle(h*.75+.5));
    assert(!view(wrong).met);
    const fixed=go(lift,needle(.75*h),next);
    const eye=i=>["view",round(240+10*h*Math.tan(rad(i))+58*Math.tan(Math.asin(4*Math.sin(rad(i))/3))),20];
    const depth=i=>h*Math.sqrt(9-16*Math.sin(rad(i))**2)/(4*Math.cos(rad(i)));
    let good=0;
    for(let d=3;d<.75*h;d+=.5)for(let a=5;a<35;a+=5){
      const held=go(fixed,needle(d),eye(a),["capture"]);
      const ok=(d-depth(a))*(d-depth(a+5))<0;
      const measured=go(held,eye(a+5));expect(measured,ok);
      if(ok){
        good++;
        expect(go(measured,needle(d+.5),needle(d)),false);
        expect(go(measured,["capture"],eye(a)),true);
      }
    }
    assert(good>0);
  }
});
lab("brewster-angle",({start,go,expect})=>{
  for(let a=55;a<=57;a++)for(let source=30;source<=150;source+=15){
    const light=["light",round(233-128*Math.sin(rad(a))),round(154-128*Math.cos(rad(a)))];
    const panel=["panel",round(58+29*Math.cos(rad(source))),round(194+29*Math.sin(rad(source)))];
    const locked=go(start,panel,light,next);
    let good=0;
    for(let b=0;b<180;b+=15){
      const trial=go(locked,["plate",26+13*b/15,208]);
      expect(trial,false);
      const ok=Math.cos(rad(2*b-source))**2>.9;
      expect(go(trial,["polar",432,114,446,79]),ok);
      expect(go(trial,["polar",362,114,348,79]),ok);
      if(ok)good++;
    }
    assert(good>=2);
  }
});
assert.equal(tried.size,Object.keys(prior).length);
console.log("Wave decisions",tried.size,"labs",proofs,"historical proofs",checks,"physical verdicts");
