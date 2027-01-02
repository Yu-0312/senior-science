// Run in the site root with node tools/tests/wave-exchanges-test.js.
// Check live gestures independently of archived V15 teacher transcripts.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const document={createElementNS:(namespace,localName)=>({localName,
  getAttribute(key){return this[key];},setAttribute(key,value){this[key]=value;}
})};
const ctx=vm.createContext({window:{},document});
for(const name of ["engine","scene","studio","spatial","wave-studio","wave-solids"])
  vm.runInContext(fs.readFileSync("js/missions/"+name+".js","utf8"),ctx,{filename:name});
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const archived={
  "resonance": [["strike",315,156],["strike",315,156],["@next"],["strike",315,156],["strike",90,156],["strike",315,156]],
  "bernoulli": [["lead0",89,162],["lead1",329,162],["@next"],["lead0",145,106],["lead1",404,134],["@next"],["lead0",329,162],["speed",412,23]],
  "heat": [["pack",273,208],["contact0",240,73],["@next"],["contact0",240,73],["contact1",240,73],["@next"],["deliver0",390,45],["deliver1",390,45],["deliver0",90,195],["deliver1",90,195]],
  "hydrostatic-pressure": [["centre",113,178],["pull",403,194],["@next"],["cable",54,118],["depth",321,70],["flood"]],
  "thermal-expansion": [["steel",320,90],["brass",260,201],["@next"],["joint",241,55],["fix",293,148],["warm"]],
  "surface-tension": [["width",310,58],["hang",210,125],["@next"],["hang",210,133],["lower",210,161]],
  "newton-cooling": [["immerse",330,152],["immerse",82,152],["@next"],["immerse",82,152],["immerse",398,152],["@next"],["immerse",150,151],["immerse",330,151]],
  "four-stroke-engine": [["gear",347,193],["crank",118,222],["@next"],["in",301,64],["spark",399,119],["out",448,174],["run"]],
  "brownian-diffusion": [["stage",145,118],["@next"],["sample"],["bead0",179,75],["radius",445,101]],
  "sound-intensity": [["left",180,162],["right",360,162],["@next"],["left",120,162],["mute0"],["mute1"],["mute1"]],
  "string-wave-speed": [["pluck"],["finder",157,115],["pluck"],["@next"],["split",442,66],["gate",205,217],["pluck"]],
  "sound-properties": [["mix2",436,56],["@next"],["mix2",436,111],["mix0",340,145],["mix1",388,67]],
  "string-harmonic-spectrum": [["lead",450,124],["pickup",240,124],["@next"],["lead",450,40],["plectrum",300,40],["@next"],["plectrum",180,40],["pickup",240,124]],
  "ripple-tank": [["crest0",226,51],["@next"],["radius",100,96],["front",169,145,81,177]],
  "diffraction": [["sensor",360,160],["@next"],["slit",140,209],["coat",144,162,336,162]],
  "critical-angle": [["incident",162,188],["@next"],["incident",140,156],["@next"],["fill"],["incident",156,181],["fill"],["outside",314,67]],
  "malus-law": [["A",170,66],["@next"],["unlink"],["A",157,56],["B",402,80]],
  "fizeau-light-speed": [["mirror",255,194],["@next"],["wheel750"],["mirror",320,194]],
  "shadow-pinhole": [["hole",214,120],["@next"],["plate",364,211],["ray",214,120,364,180]],
  "photometry-inverse-square": [["lamp",175,100],["@next"],["lamp",175,180,175,145]]
};
const next=["@next"],eq=(x,y)=>assert(Math.abs(x-y)<1e-7,x+" ≠ "+y),rad=x=>Math.PI*x/180;
let steps=0,legacy=0;
const seen=new Set();
function lab(id,check){
  const spec=S.labs.get(id),start=spec.initial,view=s=>S.frame(spec,s),won=s=>view(s).won;
  assert(!seen.has(id));seen.add(id);
  for(const actions of [archived[id],spec.example]){
    const path=S.load(spec,JSON.stringify({actions,proof:actions}));
    assert(path.proof&&path.steps.length===actions.length+1,id+" teacher transcript");
    assert.equal(S.load(spec,JSON.stringify({proof:actions.slice(0,-1)})).proof,null,id+" incomplete proof");
    for(const [i,{state}]of path.steps.entries()){
      const v=view(state),m=B.build(id,v);
      assert(!/Infinity|NaN|undefined/.test(v.reading),id+" invalid reading");
      for(const [key,c]of v.controls)if(c.value!=null)
        assert(typeof c.value==="string"&&c.value.length<=15&&!/Infinity|NaN|undefined/.test(c.value),id+" "+key+" physical units");
      for(const [key,c]of v.controls)if(c.apply&&key!=="@next")
        assert(m.parts.some(p=>p.key===key&&(c.kind!=="drag"||p.points)),id+" missing 3D "+key);
      if(i===actions.length)continue;
      const action=actions[i],s=S.act(v,action);
      if(actions===spec.example)assert(s&&!S.same(s,state),id+" inactive live gesture "+action[0]);
      if(v.legacyControls.has(action[0])){assert.equal(s,null,id+" archived command leaked");legacy++;}
    }
  }
  const final=S.history(spec,spec.example).find(({state})=>state.prior.length===spec.stages.length-1).state;
  const go=(s,...actions)=>actions.reduce((p,a)=>{
    const r=S.act(view(p),a);
    assert(r,id+" unavailable "+JSON.stringify(a));steps++;
    return r;
  },s);
  const diagram=s=>{
    const svg={children:[],append(element){this.children.push(element);}};
    S.frame(spec,s,svg);
    return svg.children;
  };
  check({spec,start,final,go,view,won,model:s=>B.build(id,view(s)),diagram});
}
lab("resonance",({spec,start,go,won,view})=>{
  for(const d of [-1,1]){
    const act=["strike",240+75*d,156],old=S.history(spec,[act,act]).at(-1).state;
    assert(view(old).met);eq(old.base[2],2*d);
    const trial=go(start,["launch",240+75*d,129],[d<0?"back1":"ahead1",240,161]);
    assert(view(trial).met);eq(trial.base[2],2*d);
    const ready=go(trial,next);
    let winners=0;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){
      const state=go(ready,["score",266,97-30*a,345,97-30*b,424,97-30*c]);
      let speed=2*d,count=0,total=0,work=0;
      for(const x of [a,b,c]){
        if(!speed)break;
        work+=x*speed+x*x/2;total+=x;count++;
        speed=(speed+x)*(count<3?-1:1);
      }
      assert.equal(won(state),count===3&&Math.abs(speed)===6&&total===0);
      eq(state.base[0],count);eq(state.base[1],speed);eq(state.base[2],total);
      eq(work,(speed*speed-4)/2);
      if(won(state))winners++;
    }
    assert.equal(winners,3,"two coasting schedules and one full schedule");
    assert(!won(go(ready,["score",266,97-30*d,345,97+60*d])),"missing last gate");
  }
});
lab("bernoulli",({start,go,view,won})=>{
  const p=[[89,162],[145,106],[329,162],[404,134]];
  for(const sign of [-1,1]){
    const low=sign<0;
    const ready=go(start,["lead0",...p[0]],["lead1",...p[2]],next,
      ["lead0",...p[low?3:1]],["lead1",...p[low?1:3]],next);
    const v=low?1:3;
    for(const [a,b]of [[0,1],[1,0],[2,3],[3,2],[0,3],[2,1]]){
      const s=go(ready,["probe",...p[a],...p[b]]);
      eq(s.base[0],a);eq(s.base[1],a===0&&b===3?2:b); // the long sweep hits the throat first
      const sameSection=(a>>1)===(b>>1),measured=v*(a<2?1:2);
      if(sameSection)assert(view(s).reading.includes((a<b?1:-1)*measured**2/2+" kPa"));
      for(let k=0;k<=6;k++){
        const shot=go(s,["speed",Math.round(394-56*Math.cos(rad(k*30))),Math.round(77-56*Math.sin(rad(k*30)))]);
        assert.equal(won(shot),sameSection&&k===v*(a<2?2:1));
      }
    }
  }
});
lab("heat",({start,go,won,model})=>{
  for(const count of [3,4]){
    const ready=go(start,["pack",123+50*count,208],["hingeQ",60+9*40*count/(1+count),132],next,["contact0",240,73],["contact1",240,73],next);
    let wins=0;
    const visit=(state,rest)=>{
      if(state.base[5]){
        const [,a,b,s,d]=state.base;
        eq(a+b+s+count*d,180+20*count);
      }
      if(!rest.length){
        const qs=state.base[3]-20,qd=count*(state.base[4]-20);
        const goal=qs===50&&qd>=.90*qs&&qd<=qs;
        if(goal){
          eq(state.base[4],count===3?36.25:32);
          eq(qd/qs,count===3?.975:.96);
          const bars=model(state).forms.filter(f=>f.kind==="box"&&f.at[1]===146&&f.h===3);
          assert.equal(bars.length,2);eq(bars[1].w/bars[0].w,qd/qs);
        }
        assert.equal(won(state),goal);wins+=Number(goal);return;
      }
      for(const j of rest)visit(go(state,[j%2?"trayD":"trayS",...(j<2?[90,45]:[390,195])]),rest.filter(i=>i!==j));
    };
    visit(ready,[0,1,2,3]);
    assert.equal(wins,count===3?2:1,"independent exchanges commute only in the three-block schedule");
    assert.equal(won(go(ready,["trayS",90,45,390,195],["trayD",90,45,390,195])),count===3);
    assert.equal(won(go(ready,["trayS",90,45,390,195],["trayD",390,195,90,45])),count===4);
  }
});
lab("hydrostatic-pressure",({start,final,go,view,won})=>{
  assert(!view(go(start,["centre",113,163],["pull",403,194])).met,"mid-height is not the pressure centre");
  let success=0;
  for(const [i,F]of [4,5,6,8].entries())for(let j=1;j<=5;j++){
    const set=go(final,["latch",66+42*i,208-30*j]);
    const h=Math.cbrt(F*j/2);
    for(let d=18;d<=26;d++){
      const full=go(set,["float",381,198-20*(d-18)]);
      eq(full.base[2],j);eq(full.base[3],d);eq(full.base[5],F);
      const ok=h>=2.15&&h<=2.35&&Math.round(h*10)===d;
      assert.equal(won(full),ok);success+=Number(ok);
    }
  }
  assert.equal(success,5,"equivalent moments at multiple heights");
});
lab("thermal-expansion",({start,go,view,won})=>{
  assert(!view(go(start,["socket",320,90],["socket",320,201])).met,"equal temperatures produce unequal extensions");
  for(const [trial,m,p]of [[1,4,6],[2,5,7],[3,6,4]]){
    const pair=go(start,["socket",140+60*trial,201],["socket",140+90*trial,90]);
    eq(.12*pair.base[0],.18*pair.base[1]);
    const ready=go(pair,next);
    for(let l=2;l<=8;l++)for(let a=0;a<=10;a++){
      const rig=go(ready,["fix",111+26*a,148],["joint",111+26*l,55]);
      const expected=(l-a)*(l>=a?.012:.018)*25*trial;
      const full=go(rig,["estimate",282+7*Math.round(expected/.3),194]);
      const read=view(full).reading.split(" / ").at(-1);
      eq(parseFloat(read),expected);
      assert.equal(won(full),a===p&&l===m,"both walls, not just total clearance");
      if(a===p&&l===m){
        eq(expected,[-.9,-1.8,1.8][trial-1]);
        for(let j=-36;j<=24;j++){
          const s=go(rig,["estimate",282+7*j,194]);
          assert.equal(won(s),Math.abs(j*.3-expected)<=.300001,"correct sign and at most one division");
        }
        assert(!won(go(rig,["estimate",282+7*Math.round(expected/.3),66])),"release over comparator");
        assert(!won(go(full,["fix",137,148])),"moving anchor cools the beam");
        assert(!won(go(full,["joint",111+26*l,55])),"changing seam cools the beam");
      }
    }
  }
});
lab("surface-tension",({spec,final,go,won,view,model})=>{
  // The archived carrier used 20 units/cm. Changing the film rig cannot
  // change either accepted edge of the old loading hook.
  for(const [x,y,valid]of [[153,93,true],[267,173,true],[152,133,false],[268,133,false],[210,174,false]]){
    const states=S.history({...spec,initial:final},[["hang",x,y],["lower",210,161]]);
    assert.equal(won(states.at(-1).state),valid,"older hook bounds "+x+","+y);
  }
  const [a0,m0]=final.prior[0];
  eq(.3*a0-2*m0,-1);eq(.6*a0-2*m0,2);
  const T=2*m0+2;
  assert(S.same(final,go(final,["corner",461,225])),"outside frame");
  assert(S.same(final,go(final,["yoke",78,211])),"outside carriage");
  const winners=new Map();
  for(let a=3;a<=15;a++)for(let h=0;h<=6;h++){
    const x=106+8*a,y=58+16*h;
    const setting=go(final,["corner",106+16*a,y]);
    eq(setting.base[0],a);eq(setting.base[2],h);
    // Include every hole for every candidate area and both force
    // extremes elsewhere. Compute the vector sum from the two cords.
    for(let q=2;q<=14;q++)for(let v=3;v<=8;v++){
      if(2*a*h!==60&&(q!==2||v!==8)&&(q!==14||v!==3))continue;
      const r=go(setting,["yoke",x+8*q,y+8*v]);
      eq(r.base[4],q);eq(r.base[5],v);
      const tx=T*Math.sin(Math.atan(q/v)),ty=T*Math.cos(Math.atan(q/v));
      const pull=2*.03*(a/100)*1000,area=2*(a/100)*(h/100);
      const match=Math.abs(pull-2*ty)<=.25&&Math.abs(area-.006)<1e-10;
      assert.equal(won(r),match);
      if(match){
        winners.set(a,(winners.get(a)||0)+1);
        assert(view(r).reading.includes("180 μJ"));
        eq(pull*h*10,180);
        const cords=model(r).forms.filter(f=>f.kind==="rod"&&f.mat==="sun"&&f.r===1.6&&f.a[0]===x);
        assert.equal(cords.length,2);
        const [sumX,sumY]=cords.reduce(([u,w],f)=>{
          const dx=f.b[0]-x,dy=f.b[1]-y,L=Math.hypot(dx,dy);
          eq(Math.abs(dx)*T/L,tx);eq(dy*T/L,ty);
          return [u+dx*T/L,w+dy*T/L];
        },[0,0]);
        eq(sumX,0);eq(sumY,2*ty);
      }
    }
  }
  assert.deepEqual([...winners],[[5,2],[6,4],[10,6],[15,3]]);
  const first=go(final,["yoke",242,90],["corner",266,106]);
  assert(won(first),"moving the follower before moving the rod is equivalent");
  assert(!won(go(first,["yoke",218,138])),"same area, unbalanced cords");
});
lab("newton-cooling",({final,go,won,view,diagram})=>{
  const labels=diagram(final).filter(e=>e.localName==="text"&&e.x==="30");
  assert.equal(labels.length,5);
  for(let j=0;j<labels.length;j++){
    eq(+labels[j].y,169-36*j);
    assert.equal(labels[j].textContent,20*j+"°","axes and forecast must use the same thermometer");
  }
  let matches=0;
  for(const i of [0,1])for(let j=1;j<=5;j++)for(let d=0;d<=80;d+=5){
    const r=go(final,["switch"+i,62+j*56,169-1.8*d]);
    const T=20*i,at=T+(80-T)*Math.exp(-Math.LN2*j/2);
    const end=(20-T)+(at-(20-T))*Math.exp(-Math.LN2*(3-j/2));
    eq(r.base[0],end);eq(r.base[2],at);eq(r.base[6],d);
    assert.equal(won(r),Math.abs(end-20)<1e-8&&Math.abs(d-at)<1e-8);
    if(won(r)){matches++;assert(view(r).reading.includes("20°C → 20°C"));}
  }
  assert.equal(matches,1,"only one equal-temperature transfer in 3 intervals");
});
lab("four-stroke-engine",({final,go,won})=>{
  const holes=[[393,58],[393,154],[297,154],[297,58]],pins=[[345,16],[435,106],[345,196],[255,106]];
  for(let i=0;i<4;i++)for(let s=0;s<4;s++)for(let o=0;o<4;o++){
    const set=go(final,["intakeArc",...holes[i]],["exhaustArc",...holes[o]],["pin",...pins[s]]);
    eq(set.base[6],1<<i);eq(set.base[7],1<<o);
    const result=go(set,["run"]);
    assert.equal(won(result),i===0&&s===2&&o===3);
  }
  const wide=go(final,["intakeArc",...holes[0],...holes[1]],["exhaustArc",...holes[3]],["pin",...pins[2]]);
  eq(wide.base[6],3);eq(go(wide,["run"]).base[5],1); // gas escapes on compression
  const overlap=go(wide,["exhaustArc",...holes[0],...holes[3]],["run"]);
  eq(overlap.base[5],0);
  assert(won(go(wide,["intakeArc",...holes[0]],["run"])));
});
lab("brownian-diffusion",({final,go,won})=>{
  for(const stride of [1,4])for(const target of [9,16]){
    const record=stride===1?final:go(final,["sample"]);
    const paired=go(record,[stride===1?"bead1":"bead0",179,75]);
    assert(S.same(paired,go(record,[stride===1?"bead1":"bead0",206,61])),"letter and particle pick the same trajectory");
    const R=Math.sqrt((4+2+2+8)/4*target/4);
    for(let angle=0;angle<360;angle+=15){
      const x=Math.round(135+22*R*Math.cos(rad(angle))),y=Math.round(119+22*R*Math.sin(rad(angle)));
      const correct=go(paired,["clip"+target,x,y]);
      assert(won(correct));eq(correct.base[3],R);
      assert(!won(go(correct,["sample"])),"sampling changes the path-length winner");
      assert(!won(go(paired,["clip"+(25-target),x,y])),"a different future time requires a different radius");
    }
  }
});
lab("sound-intensity",({start,go,won})=>{
  for(const a of [2,4]){
    const b=6-a,ready=go(start,["left",240-30*a,162],["right",240+30*b,162],next);
    let matches=0;
    for(let j=-12;j<=12;j++)for(let i=-13;i<=13;i++){
      const x=i/2,y=j/4,r=Math.hypot(x+a,y),s=Math.hypot(x-b,y);
      const db=80+10*Math.log10(1/r**2+1/s**2);
      const loc=go(ready,["survey",Math.round(240+29*x),Math.round(121-29*y)]);
      assert.equal(won(loc),Math.abs(r-s)<1e-8&&Math.abs(db-71)<=.2);
      matches+=Number(won(loc));
      if(r<1||s<1)assert(S.same(ready,loc),"keep clear of speaker housings");
    }
    assert.equal(matches,4);
  }
});
lab("string-wave-speed",({start,go,won,view})=>{
  for(let a=5;a<=10;a++)for(let b=3;b<=15;b++){
    const trial=go(start,["finderA",Math.round(35+20.4*a),31],["finder",Math.round(35+20.4*b),120],["pluck"]);
    assert.equal(view(trial).met,2*a===3*b);
    if(!view(trial).met)continue;
    const ready=go(trial,next);
    let winners=0;
    for(let n=1;n<=12;n++)for(let i=0;i<=10;i++){
      const match=go(ready,["load",Math.round(455-188*n/13),202],
        ["delay",Math.round(361-55*Math.cos(i*Math.PI/10)),Math.round(96-55*Math.sin(i*Math.PI/10))]);
      assert(!won(match),"no pulse yet");
      const result=go(match,["pluck"]),ms=25+5*i;
      const ta=1000*(b/10+.4)/Math.sqrt(n/.01),tb=1000*(a/10+.6)/Math.sqrt((13-n)/.01);
      eq(result.base[0],n);
      assert.equal(won(result),Math.abs(ta-ms)<.01&&Math.abs(tb-ms)<.01);
      if(won(result)){eq(ms,a===6?40:50);winners++;}
    }
    assert.equal(winners,1);
  }
});
lab("sound-properties",({final,go,won})=>{
  const test=(s,i,j)=>{
    const theta=j*Math.PI/8,h=[2,3,4].map(n=>Math.sin(n*theta));
    const residual=[-3,4,0].reduce((sum,g,n)=>sum+(g-s.base[n])*h[n],0);
    const step=go(s,["probe"+i,24+27*j,Math.round(147-1.7*residual)]);
    const v=Math.abs(h[i])<1e-8?s.base[i]:Math.min(6,Math.max(-6,Math.round(s.base[i]+residual/h[i])));
    eq(step.base[i],v);
    return step;
  };
  for(let i=0;i<3;i++)for(let j=1;j<16;j++)assert(!won(test(final,i,j)));
  const blind=test(final,0,4);
  eq(blind.base[0],0);
  for(const j of [4,12])for(const k of [2,6,10,14])for(const h of [1,3,5,7,9,11,13,15]){
    const result=test(test(test(final,1,j),0,k),2,h);
    assert(won(result),"independent sampling points");
  }
});
lab("string-harmonic-spectrum",({start,go,won,diagram})=>{
  for(const p of [2,4]){
    const ready=go(start,["lead",450,124],["pickup",240,124],next,["lead",450,40],["plectrum",60+60*p,40],next);
    for(const rect of diagram(ready).filter(e=>e.localName==="rect"))
      assert(+rect.x + +rect.width<=480,"the fifth harmonic must fit");
    let winners=0;
    for(const sign of [-1,1])for(let j=1;j<=23;j++){
      const attempt=go(ready,["coil",60+15*j,sign>0?89:127]);
      const response=n=>{
        const a=Math.sin(n*Math.PI*p/6),b=Math.sin(n*Math.PI*j/24);
        return a*(a+sign*b)/2;
      };
      const ok=Math.abs(response(1)*response(5))>1e-6&&Math.abs(response(2))+Math.abs(response(3))<1e-8;
      assert.equal(won(attempt),ok);
      if(won(attempt))winners++;
    }
    assert.equal(winners,3);
  }
});
lab("ripple-tank",({start,go,won,model,diagram})=>{
  for(const speed of [6,8,10]){
    const set=go(start,["floor",425,112+speed**2/2]);
    const rects=diagram(set).filter(e=>e.localName==="rect"&&e.x==="398"&&e.width==="54");
    assert.equal(rects.length,2,"water and raised floor");
    eq(+rects[1].y-+rects[0].y,72*(speed/12)**2);
    for(const e of rects)eq(+e.y + +e.height,181);
    const ready=go(set,["crest1",46+15*speed,136],next);
    const r=speed/2,dx=191,y=96+Math.round(dx*Math.tan(Math.asin(r/12)));
    for(const deg of [0,25,70,90,133,180]){
      const adjusted=go(ready,["compass",Math.round(152+13*r*Math.cos(rad(deg))),Math.round(96+13*r*Math.sin(rad(deg)))]);
      eq(adjusted.base[1],r);
      const bars=model(adjusted).forms.filter(f=>f.kind==="rod"&&f.mat==="brass"&&f.r===3.6);
      assert.equal(bars.length,2);
      for(const f of bars)eq(Math.hypot(...f.a.map((x,i)=>x-f.b[i])),52);
      assert(won(go(adjusted,["front",308-dx,y])));
      assert(!won(go(adjusted,["front",308-dx,y-24])),"cuts through wavelet");
    }
    assert(!won(go(ready,["compass",126,96],["front",81,134])),"geometric tangent, wrong speed");
  }
});
lab("diffraction",({start,go,view,won,model})=>{
  for(const D of [12,20,24]){
    const meter=go(start,["throw",12*D,209]);
    for(let i=-17;i<=17;i++){
      const s=go(meter,["photodiode",240+12*i,160]);
      assert.equal(view(s).met,Math.abs(i)===D/2,"only the first minima");
    }
    for(const sign of [-1,1]){
      const ready=go(meter,["photodiode",240+6*sign*D,160],next);
      for(let a=75;a<=200;a+=25){
        const set=go(ready,["slit",40+(a-75)*2,209]);
        const light=model(set).forms.filter(f=>f.kind==="box"&&f.h===72);
        assert.equal(light.length,1,"only the central sample before exposing the film");
        assert(S.same(set,go(set,["print",144,106,336,105])),"the old pattern is not an exposure handle");
        const half=go(set,["print",240+96*sign,162]);
        assert(!won(half),"both edges required");
        const both=go(half,["print",240-96*sign,162]);
        const p=.5e-6*(D/10)/(a*1e-6)*1e3;
        assert.equal(won(both),Math.abs(p-8)<1e-7,"exclude a higher minimum at the requested width");
        const body=model(both).forms,marks=body.filter(f=>f.kind==="box"&&f.h===72);
        for(const m of marks)assert(Math.abs(m.at[2])<=8*5.1);
        const bad=go(both,["print",240-108*sign,162]);
        assert(!won(bad));
        assert.equal(won(go(bad,["print",240-96*sign,162])),won(both),"trimming one edge preserves the other");
      }
    }
  }
});
lab("critical-angle",({start,go,view,won,model})=>{
  const incidence=i=>["incident",Math.round(240-110*Math.sin(rad(i))),Math.round(110+110*Math.cos(rad(i)))];
  const sensor=(x,y)=>["receiver",x+15,y+45],fill=["fill"];
  const sample=go(start,incidence(45),next),half=86*Math.tan(rad(6));
  for(let i=15;i<=75;i+=5){
    const s=go(sample,incidence(i)),critical=Math.asin(1.33/1.5);
    assert.equal(view(s).met,rad(i-5)<critical&&rad(i)>critical);
  }
  const ready=go(sample,incidence(65),next),angles=new Set();
  assert(S.same(ready,go(ready,["receiver",470,221])),"off-rack release ignored");
  for(let i=15;i<=75;i+=5){
    const wet=go(ready,incidence(i)),dry=go(wet,fill);
    const r=Math.asin(1.5*Math.sin(rad(i))/1.33);
    const T=Number.isFinite(r)?1-.5*((Math.sin(r-rad(i))/Math.sin(r+rad(i)))**2+(Math.tan(r-rad(i))/Math.tan(r+rad(i)))**2):0;
    for(let x=262;x<=341;x+=5)for(let y=32;y<=92;y+=6){
      const hitTop=Math.abs(110-(x-240)/Math.tan(r)-y)<=half;
      const hitBottom=Math.abs(110+(x-240)/Math.tan(rad(i))-y-90)<=half;
      const a=go(wet,sensor(x,y)),b=go(dry,sensor(x,y));
      assert(!won(a)&&!won(b),"two states at the same position");
      const wetFirst=go(a,fill),dryFirst=go(b,fill);
      eq(wetFirst.base[8],hitTop?T*100:0);
      eq(dryFirst.base[7],Number(hitBottom&&Math.sin(rad(i))*1.5>1));
      const hit=hitTop&&T>=.90&&hitBottom&&Math.sin(rad(i))*1.5>1;
      assert.equal(won(wetFirst),hit);
      assert.equal(won(dryFirst),hit);
      if(hit)angles.add(i);
      if((x-262)%20||y%12!==8)continue;
      const forms=model(a).forms;
      const lamps=forms.filter(f=>f.kind==="rod"&&f.r===3.4&&f.b[1]>f.a[1]);
      assert.equal(lamps.length,2);
      for(let j=0;j<2;j++){
        const f=lamps[j];
        eq(f.a[0],x);eq(f.b[0],x);
        eq(f.b[1]-f.a[1],2*half);eq((f.a[1]+f.b[1])/2,y+j*90);
        assert.equal(f.mat==="glow",j?hitBottom:hitTop);
      }
      if(hitTop){
        const f=forms.find(t=>t.kind==="rod"&&t.mat==="ray"&&t.end===0);
        eq(f.b[0],x);eq(f.b[1],110-(x-240)/Math.tan(r));
      }
      if(hitBottom){
        const f=forms.find(t=>t.kind==="rod"&&t.mat==="glow"&&t.a[0]===240);
        eq(f.b[0],x);eq(f.b[1],110+(x-240)/Math.tan(rad(i)));
      }
    }
  }
  assert.deepEqual([...angles],[45,50,55]);
  const fit=go(ready,incidence(50),sensor(302,74),fill);
  assert(won(fit));
  assert(!won(go(fit,sensor(303,74),sensor(302,74))),"new bracket position voids previous wet reading");
  assert(!won(go(fit,incidence(55))),"source change voids both");
  const dark=go(ready,incidence(50),sensor(283,85),fill,fill);
  assert(dark.base[8]>90&&dark.base[3]===1&&dark.base[7]===0&&!won(dark),"a bright upper window and dry TIR alone cannot prove correct alignment");
});
lab("malus-law",({final,go,won,model,view})=>{
  let wins=0;
  assert(S.same(final,go(final,["plate",125,111])),"cannot mount at the axle");
  // An unoriented axis wraps around at the horizon, never saturates.
  eq(go(final,["plate",205,125]).base[4],170);
  eq(go(final,["plate",45,125]).base[4],10);
  for(const j of [0,1])for(let a=0;a<=180;a+=5){
    const x=j?347:125,ret=["plate",Math.round(x+81*Math.cos(rad(a))),Math.round(111-81*Math.sin(rad(a)))];
    const plate=go(final,ret);
    eq(plate.base[3],j);eq(plate.base[4],a);
    for(let q=0;q<=90;q+=5){
      const dial=[j?"joinA":"joinB",Math.round((j?125:347)-63*Math.cos(rad(q))),Math.round(111+63*Math.sin(rad(q)))];
      const s=go(plate,dial);eq(s.base[0],q);eq(s.base[1],q);
      const expected=[15,75].map((theta,k)=>{
        const ux=Math.cos(rad(a)),uy=Math.sin(rad(a));
        let x=Math.cos(rad(theta)),y=Math.sin(rad(theta));
        if(k===j){const parallel=ux*x+uy*y;x=2*parallel*ux-x;y=2*parallel*uy-y;}
        return (x*Math.cos(rad(q))+y*Math.sin(rad(q)))**2;
      });
      const strips=model(s).forms.filter(f=>f.kind==="box"&&f.mat==="glow");
      for(let i=0;i<2;i++)eq((strips.find(f=>(f.at[0]>236)===!!i)?.w||0)/114,expected[i]);
      const equal=expected.every(x=>Math.abs(x-.5)<1e-7);
      // Equal readings alone no longer pass; the learner must confirm the matched path.
      assert.equal(won(s),false);
      const sure=go(s,["confirm"]);
      assert.equal(won(sure),equal);
      assert.equal(S.same(sure,s),!equal,"confirm needs equal readings");
      if(equal){
        assert(won(go(final,dial,ret,["confirm"])));wins++;
        eq(sure.base[5],1);
        assert(!won(go(sure,["plate",Math.round(x+81*Math.cos(rad(a+5))),Math.round(111-81*Math.sin(rad(a+5)))])),"a later turn voids the confirmation");
        // Saved five-entry transcripts (retarder/pair keys) keep winning without a confirmation.
        const old=S.history(S.labs.get("malus-law"),[...S.labs.get("malus-law").example.filter(a=>a[0]==="A"||a[0]==="@next"),["retarder",ret[1],ret[2]],[j?"pairA":"pairB",dial[1],dial[2]]]).at(-1).state;
        assert.equal(old.base.length,5);assert(won(old));
      }
    }
  }
  assert.equal(wins,10,"two optical paths and five marked orientations, including equivalent ends of the axis");
  // Independent counterexample to the old rule: a plate on B at 90° sends 75° to 2*90-75=105°.
  // With the linked analysers at 60°, Ta=cos²(60-15)=50% and Tb=cos²(60-105)=50%, so
  // two drags used to pass. Now the same two drags only set up the readings.
  const blind=go(final,["plate",347,30],["joinA",Math.round(125-63*Math.cos(rad(60))),Math.round(111+63*Math.sin(rad(60)))]);
  for(const t of [15,105])assert(Math.abs(Math.cos(rad(60-t))**2-.5)<1e-12);
  assert.equal(blind.base[3],1);assert.equal(blind.base[4],90);assert.equal(blind.base[0],60);
  assert(!won(blind),"two drags reach the equal readings without proving which path was matched");
  assert(won(go(blind,["confirm"])));
  assert.equal(S.act(view(final),["confirm"]),null,"nothing to confirm before a plate is on a path");
  assert(S.same(final,go(final,["joinA",405,112])),"do not turn the wrong disk from off the rail");
});
lab("fizeau-light-speed",({start,go,view,won,model})=>{
  const gears=[500,750,1000];
  for(let initial of gears){
    const set=go(start,["wheel"+initial]);
    const range=L=>["baseline",Math.round(60+26*L),194];
    for(let l=1;l<=15;l+=.25){
      const trial=go(set,range(l));eq(trial.base[0],l);
      assert.equal(view(trial).met,initial*l===3750,"first extinction only");
    }
    // Replay the original 600–4800 rpm motor in its own calibration.
    const path=S.history(S.labs.get("fizeau-light-speed"),[["wheel"+initial],
      ["range",Math.round(60+26*3750/initial),194],next]);
    assert.equal(path.length,4);
    const ready=path.at(-1).state;
    const swept=go(ready,["drive",48,220,238,220,143,125]);
    eq(swept.base[4],600);eq(swept.base[5],4800);
    assert(S.same(swept,go(swept,["drive",143,220,442,180])),"neither the hub nor a distant click turns the gear");
    let wins=0;
    for(const z of gears)for(let rpm=600;rpm<=4800;rpm+=200){
      const f=(rpm-600)*Math.PI/4200;
      const s=go(ready,["wheel"+z],["drive",Math.round(143-95*Math.cos(f)),Math.round(220-95*Math.sin(f))]);
      eq(s.base[0],3750/initial);eq(s.base[2],rpm);
      const pitch=z*rpm/(2400*initial);
      const light=model(s).forms.find(f=>f.kind==="rod"&&f.a[0]===155&&f.b[0]===37);
      eq((light?.r||0)**2/2.7**2,2*Math.abs(pitch%1-.5));
      assert.equal(won(s),z!==initial&&rpm>1200&&pitch===1,"a later transmission maximum is not the next gap");
      if(won(s))wins++;
    }
    assert.equal(wins,initial===500?1:2);
  }
});
lab("shadow-pinhole",({start,go,view,won,model})=>{
  assert(S.same(start,go(start,["raise",111,120])),"ignored outside microstage");
  for(let j=-5;j<=5;j++)for(let i=0;i<=14;i++){
    const state=go(start,["raise",389+10*j,36+12*i]),[y,q,,,,d]=state.base;
    assert.equal(view(state).met,i===7&&j===0);
    eq(q+d,225);eq(d,150+5*j);eq(y,99+3*i);
    const rays=model(state).forms.filter(f=>f.mat==="glow"&&f.kind==="rod");
    assert.equal(rays.length,2);
    for(const f of rays){
      eq(f.a[0],64);eq(f.b[0],289);eq(f.a[1]+d/225*(f.b[1]-f.a[1]),y);
    }
    eq(Math.abs(rays[0].b[1]-rays[1].b[1]),60*q/d);
  }
  const ready=go(start,["raise",389,120],next);
  for(let d=70;d<=180;d+=5){
    const s=go(ready,["film",214+d,22]);
    assert(!model(s).forms.some(f=>f.mat==="glow"&&f.kind==="rod"),"no light before predicting an object");
    const u=go(s,["reverse",214-d,60]);
    assert(won(u),"a single straight projection is enough");
    assert(won(go(s,["reverse",214,120,214-d,60])));
    assert(!won(go(s,["reverse",214,84,214-d,60])),"ray bends away from the aperture");
    assert(!won(go(s,["reverse",214,120,214-d,150])),"object must be inverted");
    const light=model(u).forms.filter(f=>f.mat==="glow"&&f.kind==="rod");
    assert.equal(light.length,2);
    for(const f of light){
      eq((f.a[0]+f.b[0])/2,214);eq((f.a[1]+f.b[1])/2,120);
    }
    const miss=go(s,["reverse",214,120,d>115?144:34,60]);
    assert(!won(miss));
    for(const f of model(miss).forms.filter(f=>f.mat==="glow"&&f.kind==="rod")){
      assert(f.b[1]<=197);
      eq(f.a[1]+(214-f.a[0])*(f.b[1]-f.a[1])/(f.b[0]-f.a[0]),120);
    }
  }
});
lab("photometry-inverse-square",({start,go,won,model})=>{
  const measured=go(start,["position",175,100],next);
  const aim=deg=>["easel",Math.round(250+70*Math.cos(rad(deg))),Math.round(200-70*Math.sin(rad(deg)))];
  const levels=Array.from({length:33},(_,j)=>(j+3)/10),power=h=>500*h/Math.hypot(h,1.5)**3;
  const peak=Math.max(...levels.map(power));let matches=0;
  assert(!won(go(measured,["scan",175,145],aim(55))),"no low measurement");
  for(const h of levels)for(let a=0;a<=80;a+=5){
    const s=go(measured,aim(a),["scan",175,175,175,Math.round(200-50*h)]);
    eq(s.base[1],h);eq(s.base[4],a);
    const inc=Math.atan2(1.5,h)-rad(a),r=Math.hypot(1.5,h);
    const hit=power(h)===peak&&Math.abs(r*Math.sin(inc))<=.2;
    assert.equal(won(s),hit);
    if(won(s))matches++;
    const rig=model(s).forms,rays=rig.filter(f=>f.kind==="rod"&&f.mat==="sun"&&f.a[0]===229&&f.b[1]===200);
    assert.equal(rays.length,2);
    for(const ray of rays){eq(ray.a[1],200-50*h);eq(Math.abs(ray.b[0]-ray.a[0]),75);}
    const needles=rig.filter(f=>f.kind==="rod"&&f.a[2]===-36.5&&f.b[2]===-36.5);
    assert.equal(needles.length,2);
    for(let j=0;j<=1;j++){
      const x=j?418:73,needle=needles[j];
      const E=500*(j?Math.cos(inc):h/r)/r**2;
      eq(Math.atan2(145-needle.b[1],x-needle.b[0])*250/Math.PI,E);
    }
  }
  assert.equal(matches,2);
});
assert.equal(seen.size,20);
console.log(seen.size+" wave exchanges, "+steps+" active operations, "+legacy+" archived commands");
