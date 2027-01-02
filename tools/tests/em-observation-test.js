// Three pairs of diagrams and instruments. Recompute the observations from
// the controls, never from a winning flag, a paint command or a saved value.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const page={},load=name=>Function("window",fs.readFileSync(path.join(root,"js/missions",name+".js"),"utf8"))(page);
for(const n of ["engine","catalog","em","scene","studio","field","spatial"])load(n);
const K=page.ProbeLab,{studio:S,spatial:B,fieldwork:F}=K,T=K.art.tools;
let trace;
for(const k of ["R","C","A","W","L","P"])T[k]=(...args)=>{if(trace)trace[k].push(args)};
for(const n of ["em-studio","em-solids","field-em-signal","field-em-signal-solids"])load(n);
const near=(a,b)=>Math.abs(a-b)<1e-7;
const close=(a,b)=>assert(near(a,b),a+" ≠ "+b);
function picture(fn){
  const image=trace={R:[],C:[],A:[],W:[],L:[],P:[]};
  fn();trace=null;
  return image;
}
function act(v,...actions){
  for(const a of actions){
    const state=S.act(v,a);assert(state,a.join(" "));
    v=S.frame(v.spec,state);
  }
  return v;
}
function challenge(id){
  const lab=S.labs.get(id);
  const old=JSON.parse(fs.readFileSync(path.join(root,"tools/tests/fixtures/studio-20261230-0353.json"),"utf8"))[id];
  const restored=S.load(lab,JSON.stringify({actions:old,proof:old}));
  assert.deepEqual(restored.proof,old);
  assert.equal(restored.steps.length,old.length+1);
  const first=act(S.frame(lab,lab.initial),...lab.stages[0].example);
  assert(first.met);
  return act(first,["@next"]);
}
const counts={schedules:0,contacts:0,fanImages:0,dials:0,phases:0};
{
  const id="household-circuit",start=challenge(id),allowed=[];
  const slots=[-1,0,1,2,3,4,5];
  function lead(n,j){return ["plug"+"ABC"[j],n<0?116:245+n%3*92,n<3?74:176]}
  let peak=0;
  for(const a of slots)for(const b of slots)for(const c of slots){
    const pos=[a,b,c],m=act(start,...pos.map(lead));
    const image=picture(()=>S.frame(m.spec,m.state)),world=B.build(id,m);
    const sums=[];
    for(let n=0;n<6;n++){
      const phase=at=>at<0||Math.trunc(at/3)!==Math.trunc(n/3)?-1:(n-at+3)%3;
      const row=[[4,6,3,2,4,7][n],[6,6][phase(a)]||0,[5][phase(b)]||0,[5,2,2][phase(c)]||0];
      const amps=row.reduce((a,b)=>a+b);
      const x=245+92*(n%3),y=n<3?74:176,u=215+89*(n%3),w=n<3?73:170;
      peak=Math.max(peak,amps);sums.push(amps);
      assert(image.W.some(([i,j,text])=>i===x&&j===y-26&&text===amps+" A"));
      if(!counts.schedules){
        const ticks=world.forms.filter(f=>f.kind==="box"&&f.at[2]===35&&
          Math.abs(f.at[0]-u)<31&&f.at[1]>w-39&&f.at[1]<w-12);
        assert.equal(ticks.length,13,"twelve 2 A intervals per panel");
        ticks.sort((a,b)=>a.at[0]-b.at[0]).forEach((tick,j)=>{
          const angle=.94*(2*j/12-1);
          close(tick.roll,angle);
          close(Math.atan2(tick.at[0]-u,w-14+65*.64*.31-tick.at[1]),angle);
        });
      }
      const strips=image.R.filter(([i,j,,h,fill])=>j===y-10&&h===14&&i>=x-36&&i<x+36&&fill!==T.steel);
      const bars=world.forms.filter(f=>f.kind==="box"&&f.at[1]===w+11.5&&f.at[2]===35&&Math.abs(f.at[0]-u)<=36);
      let left=0;
      for(let j=0;j<4;j++)if(row[j]){
        const rect=strips.shift(),box=bars.shift();
        assert.deepEqual([rect[0],rect[2],rect[4]],[x-36+left,row[j]*3,[T.dim,T.gold,T.blue,T.violet][j]]);
        assert.deepEqual([box.at[0]-box.w/2,box.w,box.mat],[u-36+left,row[j]*3,["chrome","sun","blue","violet"][j]]);
        left+=row[j]*3;
      }
      assert(!strips.length&&!bars.length&&left<=72);
      assert(image.L.some(([i,j,k,l,color])=>i===x-6&&k===i&&j===y-13&&l===y+7&&color===T.ink));
      assert(world.forms.some(f=>f.kind==="box"&&f.mat==="red"&&f.at[0]===u-6&&f.at[1]===w+11.5));
      for(let j=0;j<3;j++){
        const pad=image.C.find(([i,r,size])=>i===x+23*(j-1)&&r===y+24&&size===10);
        assert.equal(pad[4]===T.ink,pos[j]===n);
      }
    }
    const pass=!pos.includes(-1)&&sums.every(n=>n<=10);
    // A safe schedule is not enough: the student must also read a cell whose
    // current equals the largest of the six sums, measured after the last plug move.
    assert.equal(m.won,false);
    const top=Math.max(...sums);
    for(let n=0;n<6;n++)assert.equal(act(m,["read"+n]).won,pass&&sums[n]===top);
    if(pass)allowed.push(pos);
    counts.schedules++;
  }
  assert.equal(peak,23);
  assert.deepEqual(allowed,[[2,3,4],[3,2,0]]);
}
{
  const id="resistance-vs-temperature",start=challenge(id),visited=new Set();
  const pin=(key,n)=>[key,Math.round(130+5.5*(n-19)),key==="pullIn"?23:80];
  const on=n=>pin("pullIn",n),off=n=>pin("dropOut",n),dip=j=>["bathPath",89+j*151,160];
  const amps=(p,bath)=>p?(10/3)*Math.exp((bath-1)/2):50/(9+bath);
  function verify(view,expected){
    const [probe,bath,running,log,,mode,a,b]=view.state.base;
    assert.equal(log,expected);
    if(mode){
      const current=amps(probe,bath),normal=+current.toFixed(2);
      const at=i=>a<b?(i<=a/10?"on":i>=b/10?"off":"hold"):
        (i>=a/10?"on":i<=b/10?"off":"hold");
      const shown=Number(view.reading.match(/I = ([\d.]+) mA/)[1]);
      assert.equal(at(shown),at(current),view.reading);
      assert.equal(shown,at(normal)===at(current)?normal:+current.toFixed(3));
    }
    const key=[probe,bath,running,log].join();
    if(visited.has(key))return;
    visited.add(key);counts.fanImages++;
    const image=picture(()=>S.frame(view.spec,view.state)),model=B.build(id,view);
    for(const [d,bit,text] of [[-1,2,"OFF"],[1,1,"ON"]]){
      const has=!!(expected&bit),x=240+75*d;
      assert.equal(image.W.some(([i,y,s])=>i===x&&y===184&&s===text),has);
      assert.equal(image.A.some(([i,y,j])=>i===240+52*d&&y===184&&j===240+7*d),has);
      assert.equal(model.forms.some(f=>f.kind==="rod"&&f.end===0&&f.b[0]===240+d*10&&f.b[1]===204),has);
      const badge=model.forms.find(f=>f.at?.[0]===x&&f.at[1]===204&&f.at[2]===74);
      assert.equal(badge?.mat,has?(d>0?"mint":"sun"):undefined);
      const lamp=model.forms.find(f=>f.kind==="ball"&&f.at[0]===(d>0?121:103)&&f.at[1]===54);
      assert(lamp.at[0]+lamp.r<131);assert.equal(lamp.mat,has?(d>0?"glow":"sun"):"slate");
    }
  }
  verify(start,0);
  for(const p of [0,1]){
    const sensor=p?act(start,["plug"]):start;
    for(let a=19;a<=59;a++)for(let b=19;b<=59;b++){
      const setup=act(sensor,on(a),off(b));
      const next=(cur,k)=>a<b?(amps(p,k)<=a/10?1:amps(p,k)>=b/10?0:cur):
        (amps(p,k)>=a/10?1:amps(p,k)<=b/10?0:cur);
      const valid=p?a/10<=amps(p,2)&&a/10>amps(p,1)&&b/10>=amps(p,0)&&b/10<amps(p,1):
        a/10>=amps(p,2)&&a/10<amps(p,1)&&b/10<=amps(p,0)&&b/10>amps(p,1);
      for(const order of [[2,0],[0,2]]){
        let view=setup,running=next(0,1),flags=0;
        for(const bath of order){
          view=act(view,dip(bath));verify(view,flags);
          running=next(next(running,bath),1);
          if(bath===2&&running)flags|=1;
          if(bath===0&&!running)flags|=2;
          view=act(view,dip(1));verify(view,flags);
          assert.equal(view.state.base[2],running);
        }
        assert.equal(view.won,valid);
        counts.contacts++;
      }
    }
  }
  const success=act(start,on(47),off(53),["bathPath",391,160,240,160],["bathPath",89,160,240,160]);
  assert(success.won);
  assert(!act(start,on(47),off(53),["bathPath",391,160,240,160,89,160,240,160]).won);
  // B at 50 °C conducts 5.495737569… mA. Exactly 5.5 mA would
  // engage the high-current contact, so only that boundary needs a digit.
  for(const [rise,reading,running] of [[54,"5.5",1],[55,"5.496",0],[56,"5.5",0]]){
    const v=act(start,["plug"],on(rise),off(28),dip(2));
    assert(v.reading.startsWith("I = "+reading+" mA"),v.reading);
    assert.equal(v.state.base[2],running);
  }
  assert(act(start,["plug"],on(28),off(55),dip(2)).reading.startsWith("I = 5.496 mA"));
  for(const action of [on(46),off(54),["plug"]]){
    const reset=act(success,action);
    assert.equal(reset.won,false);verify(reset,0);
  }
}
{
  const id="closed-circuit-emf",lab=F.labs.get(id);
  for(const [v,[lo,hi,e,r]] of [[0,1,2.8,.8],[.5,1.25,3.4,.6],[-1,1,2.2,.3]].entries()){
    const s=lab.scenarios[v];
    const controls=new Map(s.axes.map((a,i)=>["a"+i,{kind:"drag",apply:true,index:i,label:a.label}]));
    let winners=0;
    for(const x of s.axes[0].steps)for(const y of s.axes[1].steps){
      const q=[x.n,y.n],diff=i=>x.n-e+i*(r-y.n);
      assert.equal(s.judge(q)[0],x.n===e&&y.n===r);
      winners+=+s.judge(q)[0];counts.dials++;
      for(const [sent,t] of [[false,1],[true,0],[true,.5],[true,.999],[true,1]]){
        const marks=picture(()=>s.draw(T,q,sent,t));
        const model=B.build("field-"+id,{state:{base:{v,q,sent,t},prior:[]},controls});
        const needle=marks.L.find(([a,b])=>a===373&&b===110);
        const arm=model.forms.find(f=>f.kind==="rod"&&f.a[0]===342&&f.a[1]===126&&f.a[2]===34);
        assert.equal(!!needle,sent);assert.equal(!!arm,sent);
        if(sent){
          const theta=diff(lo+(hi-lo)*t)*Math.PI/8;
          close(Math.atan2(needle[2]-373,110-needle[3]),theta);
          close(Math.atan2(arm.b[0]-342,126-arm.b[1]),theta);
        }
        for(const [j,i] of [lo,hi].entries()){
          const n=142+33*j,level=166+26*j,available=sent&&(!j||t===1),delta=diff(i);
          const marker=j?marks.P.find(([pts])=>pts[0][1]===n-21):marks.C.find(([,h])=>h===n-16);
          const tag=model.forms.find(f=>j?f.kind==="prism"&&f.z===26&&f.xy[0][1]===level-7:f.kind==="rod"&&f.a[1]===level&&f.a[2]===24);
          const read=marks.W.find(([a,h])=>a===412&&h===n)[2];
          assert.equal(!!marker,available);assert.equal(!!tag,available);
          const ring=model.forms.find(f=>f.kind==="rod"&&f.a[1]===level&&f.a[2]===28&&f.mat==="rubber");
          assert.equal(!!ring,available&&near(delta,0));
          const edge=marks.L.find(([x,y])=>y===n-19&&Math.abs(x-373)===75);
          const lamp=model.forms.find(f=>f.kind==="box"&&f.at[1]===level&&f.at[2]===22.7);
          const polarity=available&&!near(delta,0)?Math.sign(delta):0;
          assert.equal(edge?Math.sign(edge[0]-373):0,polarity);
          assert.equal(lamp?Math.sign(lamp.at[0]-342):0,polarity);
          if(!available){assert.equal(read,"—");continue;}
          close(parseFloat(read),delta);
          close((j?marker[0][0][0]:marker[0])-373,23*delta);
          close((j?tag.xy[0][0]:tag.a[0])-342,23*delta);
          assert.equal(marker[3]===T.bg,near(delta,0));
        }
        counts.phases++;
      }
    }
    assert.equal(winners,1);
  }
}
console.log("EM paired observations",counts);
