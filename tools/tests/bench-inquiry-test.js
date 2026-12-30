// Independent reconstructions of the measurements. Exercise real controls,
// then verify the model, its readout, replay and the matching spatial parts.
"use strict";
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const context=vm.createContext({window:{}});
for(const file of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments",
                   "spatial","mech-solids","wave-solids","em-solids","focus-solids"]){
  const source=path.join(root,"js/missions",file+".js");
  vm.runInContext(fs.readFileSync(source,"utf8"),context,{filename:source});
}
const {studio:S,spatial:B}=context.window.ProbeLab;
const earlier=require("./fixtures/studio-20261230-1653.json");
let assertions=0, bindings=0;
const next=["@next"];
function step(v,...cmds){
  for(const cmd of cmds){
    const state=S.act(v,cmd);
    assert(state,v.spec.id+" invalid "+cmd);
    v=S.frame(v.spec,state);
    assert(!/NaN|undefined|Infinity/.test(v.reading),v.spec.id);
  }
  return v;
}
function test(v,expected){
  assert.equal(v.won,!!expected,v.spec.id+" "+JSON.stringify(v.state.base)+" "+v.reading);
  assertions++;
}
function open(id){
  const m=S.labs.get(id), first=S.frame(m,m.initial);
  const older=earlier[id], playback=S.history(m,older);
  assert.equal(playback.length,older.length+1,id+" original actions");
  test(S.frame(m,playback.at(-1).state),true);
  for(const [j,cmd] of older.entries()){
    const v=S.frame(m,playback[j].state);
    if(v.legacyControls.has(cmd[0]))assert.equal(S.act(v,cmd),null,id+" retired command");
  }
  let v=first;
  for(const action of m.example){
    test(v,false);
    assert.equal(!!v.met,action[0]==="@next",id+" checkpoint before "+action);
    const model=B.build(id,v);
    for(const c of v.controls.values()){
      if(!c.apply||c.key==="@next")continue;
      const p=model.parts.find(p=>p.key===c.key);
      assert(p,id+" missing spatial control "+c.key);
      if(c.kind==="drag")assert(["slide","pad"].includes(p.kind)&&p.points.every(t=>t.length===5&&t.every(Number.isFinite)),id+" "+c.key);
      bindings++;
    }
    const after=step(v,action);
    assert(!S.same(v.state,after.state),id+" redundant "+action);
    v=after;
  }
  test(v,true);
  return first;
}

// A switch reverses an entire adjacent pair in both colours. The optical
// sum cannot depend on the electrical sign, but the two differences do.
{
  const id="radiation-shielding",s=open(id);
  const prep=step(s,["wedgeB",320,191],["wedgeA",80,191],next);
  assert(!prep.controls.has("windowB"));
  assert(!prep.controls.has("wedgeA"));
  const source=[[8,12,16,32,48,64,48,28],[36,64,56,40,24,16,12,8]];
  for(const ch of source)assert.equal(ch.reduce((a,b)=>a+b),256);
  const ways=Array(8).fill(0);
  let falseZeros=0, reversed=0;
  for(let g=0;g<8;g++)for(let j=0;j<=8;j++){
    const put=step(prep,["balanceSeam",217,29+17*g],["wedgeB",280+j*20,191]);
    const out=source.map((src,ch)=>src.map((value,p)=>
      value/(p===3?1:(ch?4:2))/(p===g?1:Math.pow(ch?2:4,j/2))));
    const sum=out.map(r=>r.reduce((a,b)=>a+b));
    for(let mask=0;mask<16;mask++){
      const view=step(put,...[0,1,2,3].filter(i=>mask>>i&1).map(i=>["invert"+(i+1)]));
      const [blue,gold]=out.map(r=>r.reduce((total,n,i)=>{
        const positive=(i%2===0)===Boolean((mask>>(i>>1))&1);
        return positive?total+n:total-n;
      },0));
      test(view,blue>=22-1e-9&&Math.abs(gold)<=1+1e-9);
      const match=view.reading.match(/Σ ([\d.]+) \/ ([\d.]+) · Δ ([+\d.-]+) \/ ([+\d.-]+)/);
      assert(match);
      [sum[0],sum[1],blue,gold].forEach((val,i)=>assert(Math.abs(+match[i+1]-val)<(i<2?.050001:.005001)));
      if(view.won){
        ways[g]++;
        if(sum[1]>15)falseZeros++;
        const inverse=step(view,["invert1"],["invert2"],["invert3"],["invert4"]);
        assert(!inverse.won);
        reversed++;
      }
    }
  }
  assert(ways.filter(Boolean).length>1&&ways[3]===0&&falseZeros>0&&reversed>3);
  console.log(id,ways.join("/"),"independent polarity and optical counts");
}


// Neighboring maxima have a pitch difference of one, regardless of the
// launch phase. An earlier, unscanned speed must not count as a maximum.
{
  const id="fizeau-light-speed",s=open(id);
  const mirror=require("./fixtures/studio-20261230-1457.json")[id];
  for(const [revision,route] of [["1457",mirror],["1653",earlier[id]]]){
    const states=S.history(s.spec,route);
    assert.equal(states.length,route.length+1);
    const f=S.frame(s.spec,states.at(-1).state);
    assert.equal(f.archive.book.revision,revision);
    test(f,true);
  }
  const gears=[500,750,1000],scan=["sweep",326,78,386,18,446,78];
  const x=i=>36+9*i, rpm=i=>600+200*i;
  let valid=0,aliases=0;
  for(const n of gears)for(const z of gears){
    const L=3750/n;
    const installed=step(s,["wheel"+n],["baseline",Math.round(60+26*L),194],next,["wheel"+z]);
    const full=step(installed,scan);
    assert.equal(full.state.base[4],600);
    assert.equal(full.state.base[5],9600);
    const roundTrip=2000*L/3e8;
    const isPeak=i=>Math.abs(z*rpm(i)*roundTrip/60-Math.round(z*rpm(i)*roundTrip/60))<1e-9;
    for(let i=0;i<=45;i++){
      const clip=["blueClip",x(i),126];
      const a=step(full,clip);
      for(let j=0;j<=45;j++){
        const other=["goldClip",x(j),223];
        const trial=step(a,other);
        const speed=2000*L*z*Math.abs(rpm(i)-rpm(j))/60;
        const ok=isPeak(i)&&isPeak(j)&&Math.abs(speed-3e8)<1e-5&&z!==n;
        test(trial,ok);
        if(ok){
          test(step(installed,clip,other),false);
          const swapped=step(trial,["wheel"+n],["wheel"+z]);
          test(swapped,false);
          assert.equal(swapped.state.base[4],swapped.state.base[5]);
          assert(trial.reading.includes("3 × 10⁸ m/s"));
          valid++;
        }
        if(isPeak(i)&&isPeak(j)&&speed===6e8&&z!==n){
          test(trial,false);
          assert(trial.reading.includes("6 × 10⁸ m/s"));
          aliases++;
        }
      }
    }
  }
  assert(valid&&aliases);
  console.log(id,valid,"adjacent peaks,",aliases,"rejected double estimates");
}

// Work done on fixed charge plates is the increase in Q²/(2C). At the
// stop the pan can go no farther, even if the two torques exactly cancel.
{
  const id="parallel-plate-capacitor",start=open(id);
  let found=0;
  for(let j=4;j<=10;j++)for(let strips=2;strips<=12;strips++){
    const d=j/2,value=step(start,["charge",70+j*15,47+7*strips]);
    const C=strips*.5/d,Q=4*C,normal=.5*C*4**2/d;
    const ok=Q===4&&normal===2;
    assert.equal(value.met,ok);
    assert.equal(value.state.base[0],d);
    assert.equal(value.state.base[8],strips);
    assert.equal(value.state.base[2],Q);
    const device=B.build(id,value);
    const pad=device.parts.find(p=>p.key==="charge");
    assert.equal(pad.kind,"pad");
    assert.deepEqual(Array.from(pad.at),[69+34*d,42+8*strips,57]);
    if(ok)found++;
  }
  assert.equal(found,1);
  const prepared=step(start,["charge",190,103],next);
  let winners=0,bottomed=0;
  for(const d0 of [2,2.5,3,3.5]){
    const clip=["disconnect",76+84*(d0-2),211];
    for(let r=6;r<=16;r++){
      const spool=["hoist",254+19*(r-6),153];
      const dx=Math.min(4-d0,10/r),end=d0+dx;
      const field=4/d0,charge=4*field;
      const increase=charge*charge*(1/(4/end)-1/field)/2;
      for(let m=0;m<=7;m++){
        const slots=[1,2,4].filter(t=>t&m).map(t=>["load"+t]);
        const rig=step(prepared,clip,...slots,spool);
        const other=step(prepared,spool,...slots.reverse(),clip);
        assert(S.same(rig.state,other.state));
        const [gap,connected,Q,width,pull,at,R,W]=rig.state.base;
        const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" vs "+b);
        near(gap,end);near(Q,charge);near(width,dx);near(at,d0);near(R,r);near(W,m);
        near(connected,0);near(m*r,pull*10);
        const drop=width*R/10;
        assert(drop<=1+1e-9);
        near(W*drop,pull*dx);
        const hand=increase/dx-pull;
        const ok=Math.abs(hand)<=.10+1e-9;
        const reaches=end>=4-1e-9;
        test(rig,ok&&reaches);
        test(other,ok&&reaches);
        if(ok&&reaches)winners++;
        if(ok&&!reaches)bottomed++;
        const model=B.build(id,rig);
        const tray=model.forms.find(f=>f.kind==="box"&&f.w===26&&f.h===4&&f.d===22);
        near(tray.at[1],152+42*drop);
        assert(tray.at[1]+tray.h/2<=196+1e-9);
        assert.equal(model.parts.filter(p=>/^load/.test(p.key)).length,3);
      }
    }
  }
  assert.equal(winners,5);assert.equal(bottomed,3);
  console.log(id,winners,"balanced paths,",bottomed,"limited by pan travel");
}
{
  const id="heat-conduction",start=open(id);
  let wins=0,splits=0,temps=0;
  for(const reverse of [false,true]){
    const v=step(start,["fit0",240,96],...(reverse?[["fit0",360,96]]:[]),["profile",401,55],next);
    const resistance=n=>Array.from({length:n},(_,i)=>(reverse?[2,3,1]:[1,3,2])[Math.floor(i/12)]/12).reduce((a,b)=>a+b,0);
    const jaw=(i,a)=>[i?"cJaw":"hJaw",60+10*a,72];
    for(let l=1;l<32;l++)for(let r=l+4;r<=35;r++){
      const free=step(v,jaw(0,1),jaw(1,r),jaw(0,l));
      test(free,false);
      const arm=step(free,["shunt"]),A=resistance(l),B=resistance(r)-A,C=6-A-B;
      // Nodal balance at the two junctions, independent of the equivalent resistance calculation.
      const p=1/A,q=1/B+.5,s=1/C,D=(p+q)*(s+q)-q*q;
      const h=((s+q)*p*100+q*s*40)/D,c=((p+q)*s*40+q*p*100)/D;
      const even=Math.abs((h-c)*(1/B-.5))<=.15,warm=Math.abs((h+c)/2-70)<=.6;
      const read=S.heatLink(arm.state.base);
      for(const [a,b] of [[h,read.T(l)],[c,read.T(r)],[(100-h)/A,read.flow],[(c-40)/C,read.flow],[read.flow,read.bar+read.belt]])
        assert(Math.abs(a-b)<1e-8);
      test(arm,even&&warm);
      if(even)splits++;
      if(warm)temps++;
      if(even&&warm){
        wins++;
        assert.equal(l,reverse?12:16);
        assert.equal(r,l+8);
        assert(Math.abs(read.flow-12)<1e-9&&Math.abs(read.bar-6)<1e-9);
        test(step(arm,["shunt"]),false);
        const moved=step(arm,jaw(0,l-1));
        assert.equal(moved.state.base.at(-1),0);
        test(moved,false);
      }
    }
  }
  assert.equal(wins,2);assert(splits>wins&&temps>wins);
  console.log(id,wins,"balanced routes,",splits,"equal flows,",temps,"central temperatures");
}
{
  const id="rgb-color-mixing",first=step(open(id),["mix",132,104],next);
  const set=(v,key,d)=>step(v,[key,Math.round(123+80*Math.sin(d*Math.PI/6)),Math.round(118-80*Math.cos(d*Math.PI/6))]);
  const anchors=[["rg",1],["gb",2],["shade",12]].reduce((v,[k,i])=>set(v,k,i),first);
  let wins=0;
  const rgb=q=>"#"+q.map(p=>Math.round(255*(p/12<=.0031308?p/12*12.92:1.055*(p/12)**(1/2.4)-.055)).toString(16).padStart(2,"0")).join("");
  for(let end=3;end<=12;end++)for(let b=2;b<end;b++)for(let a=1;a<b;a++){
    let withEnd=set(anchors,"shade",end);
    if(b!==2)withEnd=set(withEnd,"gb",b);
    if(a!==1)withEnd=set(withEnd,"rg",a);
    for(const [mode,bg] of [[1,3,0],[.5,1.5,0],[1,1,0]].entries()){
      const v=step(withEnd,["sideGlass",285+77*mode,50]),s=v.state.base;
      assert.deepEqual([...s.slice(5)],[a,b,end]);
      const energy=bg.slice();
      for(let t=0;t<end;t++)energy[t<a?0:t<b?1:2]+=6/12;
      const ok=energy.join(",")==="4,2,2";
      test(v,ok);
      if(ok)wins++;
      const model=B.build(id,v);
      assert.deepEqual(Array.from(model.forms.filter(f=>f.mat.startsWith("#")),f=>f.mat),[rgb(energy),rgb([4,2,2])]);
      assert.equal(model.forms.filter(f=>f.kind==="prism").length,12);
    }
  }
  assert.equal(wins,2);
  console.log(id,wins,"matched colour paths in 660 arrangements");
}
{
  const id="human-eye",v=step(open(id),["muscle",427,158],["chart",32,94],["muscle",427,30],["chart",92,94],next);
  const ring=(j,p)=>{
    const a=(p+(j?0:3))/(j?4:3)*1.5*Math.PI-.75*Math.PI;
    return [j?"addition":"baseRing",Math.round((j?282:92)+24*Math.sin(a)),Math.round(208-24*Math.cos(a))];
  };
  const see=i=>["carriage",259,56+39*i],muscle=d=>["muscle",427,158-64*(d-51)];
  let matches=0;
  for(let D=51;D<=53;D+=.5)for(let F=-3;F<=0;F+=.5)for(let A=0;A<=4;A+=.5){
    const far=step(v,muscle(D),ring(0,F),ring(1,A)),join=step(far,see(1)),near=step(join,see(2));
    const glass=[F,F+A],images=glass.map((p,j)=>1/(D+p-1/[2,.25][j]));
    test(far,false);
    test(join,false);
    const good=images.every(q=>Math.abs(q-.02)<1e-8)&&D>51&&D<53;
    test(near,good);
    assert.deepEqual([...near.state.base.slice(3,5)],glass);
    const model=B.build(id,join);
    assert.equal(model.forms.filter(f=>f.kind==="ball"&&f.at[2]===-7).length,2);
    for(const [i,p] of glass.entries()){
      const q=1000/(D+p-.5);
      const dot=model.forms.find(f=>f.kind==="ball"&&f.at[2]===-7&&f.mat===(i?"sun":"ray"));
      assert(Math.abs((dot.at[0]-303)/24+20-q)<1e-6);
    }
    const reverse=step(v,muscle(D),see(2),ring(1,A),ring(0,F),see(0));
    test(reverse,good);
    if(good){
      matches++;
      assert.equal(A,3.5);
      test(step(near,ring(1,A-.5)),false);
      assert.equal(step(near,ring(1,A-.5)).state.base[2],1);
      test(step(near,muscle(D+.5)),false);
      test(step(near,ring(0,F-.5)),false);
      test(step(near,see(1)),false);
    }
  }
  assert.equal(matches,3);
  console.log(id,matches,"paired settings out of 315, both viewing orders");
}
{
  const id="camera-exposure",v=step(open(id),["time",258,211],["snap"],next);
  let good=0,lit=0,shape=0;
  for(let d=12;d<=32;d++){
    const theta=(d-22)*Math.PI*.075;
    const v1=step(v,["spool",266+Math.round(32*Math.sin(theta)),185-Math.round(32*Math.cos(theta))]);
    const model=B.build(id,v1);
    const rims=model.forms.filter(f=>f.kind==="path"&&f.points.length===31&&f.mat==="chalk");
    assert.equal(rims.length,4);
    for(const [j,r] of rims.entries()){
      const [x1,y1]=r.points[0],[x2,y2]=r.points[15];
      assert(Math.abs(x1-x2-20*d/(j<2?20:24))<1e-9);
      assert(Math.abs(y1-y2)<1e-5);
    }
    for(const f of [2.5,2.8,4,5.6,8,11])for(let w=1;w<=11;w+=.5){
      const preview=step(v1,["slit",332+w*10,181],["aperture",105+Math.round(212/f),98]);
      const printed=step(preview,["develop"]);
      const contains=20*80*w>=19*d*f**2&&20*80*w<=21*d*f**2;
      const circles=10*d>=9*24&&10*d<=11*20;
      test(preview,false);
      test(printed,contains&&circles);
      assert.deepEqual([...printed.state.base],[f,2,1,0,d,w]);
      lit+=+contains;shape+=+circles;
      if(circles&&contains){
        good++;
        test(step(printed,["slit",332+(w+1)*10,181]),false);
      }
    }
  }
  assert.equal(good,3);
  console.log(id,good,"printable pairs,",lit,"exposed,",shape,"acceptable circles");
}
{
  const id="lens-combination",v=step(open(id),["mount",230,190],["screen",440,190],next);
  let nearOnly=0,both=0;
  for(const f of [5,-5])for(const g of [10,15,20])for(let d=8;d<=17;d++){
    const set=step(v,...(f<0?[["polarity"]]:[]),...Array((g-10)/5).fill(["turret"]),["distance",37+8*d,169]);
    for(let a=-2;a<=2;a+=.5)for(let b=-2;b<=2;b+=.5){
      const q=step(set,["cross",252+b*16,190+a*16]),result=S.relay(q.state.base);
      let hit=true;
      for(const t of [25,35]){
        let maximum=0;
        for(const j of [-1,1]){
          // Propagate one ray in millimetres with its own launch angle.
          const slope=-j/(10*f);
          const h=j+slope*(10*d);
          const y=h+10*(t-d)*(slope-(h-a)/(10*g));
          const z=10*(t-d)*b/(10*g);
          const target=t===25?[j*3-1.5,1]:[j*3-2.5,5/3];
          maximum=Math.max(maximum,Math.hypot(y-target[0],z-target[1]));
          const [p,r]=result.at(t,j);
          assert(Math.hypot(p-y,r-z)<1e-8&&Math.abs(p)<10&&Math.abs(r)<6);
        }
        assert(Math.abs(maximum-result.miss(t))<1e-8);
        if(t===35&&maximum>.15&&hit)nearOnly++;
        hit&&=maximum<=.15;
      }
      test(q,hit);
      if(hit){
        both++;
        assert.deepEqual([f,g,d,a,b],[-5,15,10,-1.5,1]);
        test(step(q,["turret"]),false);
      }
    }
  }
  assert.equal(both,1);assert.equal(nearOnly,2);
  console.log(id,both,"dual targets,",nearOnly,"false positives at 25 cm");
}
{
  const id="prism-spectrometer",start=open(id);
  const at=a=>[Math.round(143-112*Math.cos((a-30)*Math.PI/180)),Math.round(30+37*Math.sqrt(3)+112*Math.sin((a-30)*Math.PI/180))];
  const wire=(j,v)=>[j?"violetWire":"goldWire",364+92*j,201-5*(v-(j?395:358))];
  const rotate=(...angles)=>["swing",...angles.flatMap(at)];
  let wins=0;
  for(const rev of [false,true]){
    const base=step(start,["incidence",rev?270:60,208],["incidence",rev?60:270,208],next);
    const preset=step(base,wire(0,372),wire(1,407));
    test(preset,false);
    const done=step(preset,rotate(rev?64:36));
    test(done,true);
    const reverse=step(preset,rotate(rev?64:36,rev?36:64));
    test(reverse,true);
    for(let i=32;i<=68;i++){
      const v=step(preset,rotate(i)),s=v.state.base;
      assert.equal(s[9],i);
      const [lo,hi]=s.slice(10,12);
      let good=true;
      for(const [j,glass] of [1.5,1.54].entries()){
        const angle=Math.asin(glass/2)*180/Math.PI;
        const delta=i=>{
          const sin=Math.sin(i*Math.PI/180),a=Math.sqrt(3*(glass**2-sin**2))/2-sin/2;
          return i+Math.asin(a)*180/Math.PI-60;
        };
        const c=S.spectrum(s).channels[j];
        assert(Math.abs(delta(i)-c.d)<1e-8);
        assert(Math.abs(glass-c.measured)<.0004);
        good&&=lo<angle&&hi>angle&&Math.min(delta(lo),delta(hi))>=2*angle-60+.25;
      }
      test(v,good);
    }
    for(let a=358;a<=388;a++)for(let b=395;b<=425;b++){
      const q=step(done,wire(0,a),wire(1,b)),ok=a===372&&b===407;
      test(q,ok);if(ok)wins++;
    }
  }
  assert.equal(wins,2);
  console.log(id,wins,"orders, 74 sweep endpoints and 1922 wire pairs");
}
{
  const id="fresnel-diffraction",v=step(open(id),["sensor",328,51],["log"],["sensor",178,51],["log"],next);
  const draw=(levels,n=1)=>{
    const nodes=levels.map((a,j)=>[236+j*52,184-a*31]);
    const path=[...nodes[0]];
    for(let j=1;j<5;j++)for(let k=1;k<=n;k++)for(let r=0;r<2;r++)
      path.push(Math.round(nodes[j-1][r]+(nodes[j][r]-nodes[j-1][r])*k/n));
    return ["stylus",...path];
  };
  let good=0;
  for(let q=2;q<=6;q++){
    const base=step(v,["rim",86,Math.round(96-28*Math.sqrt(5*q/4))]);
    for(let p=0;p<1024;p++){
      const phases=Array.from({length:5},(_,i)=>(p>>(2*i))&3);
      const view=step(base,draw(phases)),aligned=q===4&&phases.every((v,j)=>v===(phases[0]+2*j)%4);
      test(view,aligned);
      assert.deepEqual([...view.state.base.slice(5,11)],[q,...phases]);
      // Integrate complex amplitude independently over radius squared
      // using midpoint quadrature (first zone has normalized amplitude 1).
      let real=0,imag=0;
      const n=128;
      for(let i=0;i<5;i++)for(let j=0;j<n;j++){
        const h=Math.PI*(q/4*(i+(j+.5)/n)+phases[i]/2),amp=Math.PI*q/(8*n);
        real+=amp*Math.cos(h);imag+=amp*Math.sin(h);
      }
      const expected=real*real+imag*imag;
      assert(Math.abs(Number(view.reading.split(" = ").at(-1))-expected)<.007,view.reading);
      if(q===4){
        const dense=step(base,draw(phases,18));
        assert.deepEqual([...dense.state.base],[...view.state.base]);
      }
      if(aligned){
        good++;
        const parts=step(base,...phases.map((v,i)=>["stylus",236+i*52,184-v*31]));
        test(parts,true);
        const returned=step(parts,["stylus",444,215,236,215]);
        test(returned,true);
        test(step(returned,["stylus",236,184-((phases[0]+1)%4)*31]),false);
      }
    }
  }
  assert.equal(good,4);
  console.log(id,good,"coherent profiles, 5120 integrals and 1024 dense/sparse comparisons");
}
{
  const id="photoelectric",v=step(open(id),["bias",48,207],["scan"],["dark0"],next,["bias",210,207],["scan"],next);
  const grip=(j,k)=>[j?"pairC":"pairB",Math.round(107+13*(k-.5)),21+70*j];
  const scan=["rock",171,203],flash=["flash"];
  let wins=0,enabled=0;
  for(let b=1;b<=18;b++)for(let c=1;c<=18;c++){
    const before=step(v,grip(0,b),grip(1,c)),single=step(before,["rock",96,203]),pair=step(before,scan);
    assert.deepEqual([...before.state.base.slice(4,6)],[b,c]);
    for(let j=0;j<2;j++){
      const shift=[b,c][j]-1,old=v.state.base[1];
      assert.equal(single.state.base[6+j],old|(1<<shift));
      assert.equal(pair.state.base[6+j],old|(3<<shift));
    }
    test(before,false);test(single,false);test(pair,false);
    const data=S.contactPair(pair.state.base);
    assert.equal(data.ready,b===9&&c===15);
    const model=B.build(id,pair);
    assert.equal(!!model.parts.find(p=>p.key==="flash"),data.ready);
    if(!data.ready){assert.equal(S.act(pair,flash),null);continue;}
    enabled++;
    for(let d=1;d<=18;d++){
      const trial=step(pair,["forecast",237+10*(d-1),195]);
      test(trial,false);
      assert.equal(S.contactPair(trial.state.base).rows[2].high,null);
      const after=step(trial,flash),{high,low}=S.contactPair(after.state.base).rows[2];
      assert(Math.abs(high-100*Math.max(0,12-d)/12)<1e-8);
      assert(Math.abs(low-100*Math.max(0,13-d)/12)<1e-8);
      test(after,d===12);
      if(d===12){
        wins++;
        test(step(after,grip(0,10)),false);
        test(step(after,["forecast",347+10,195]),false);
      }
    }
  }
  assert.equal(wins,1);assert.equal(enabled,1);
  console.log(id,enabled,"paired cutoffs in 324, 18 independent predictions");
}
{
  const id="halflife",v=step(open(id),["first",158,185],["second",238,185],next);
  const blank=["carousel",28,121],mixture=["carousel",122,121],day=["unseal"];
  const early=step(v,mixture);
  assert(!early.controls.has("compose")&&!early.controls.has("unseal"));
  const corrected=step(v,blank,mixture);
  const count=(n,h,t)=>(256-n)*Math.exp(-Math.LN2*t/4)+n*Math.exp(-Math.LN2*t/h);
  const place=(n,h)=>["compose",181+11*h,Math.round(158-.47*n)];
  let first=0,last=0;
  for(let n=16;n<256;n+=16)for(let h=5;h<=16;h++){
    const q=step(corrected,place(n,h)),c=S.mixture(q.state.base);
    const err=t=>Math.abs(count(n,h,t)-count(112,8,t));
    const fit=[4,8,12,16].every(t=>err(t)<=1);
    assert.equal(c.ready,fit);assert.equal(c.initial,null);test(q,false);
    assert.equal(q.controls.has("unseal"),fit);
    if(!fit){assert.equal(S.act(q,day),null);continue;}
    first++;
    const after=step(q,day),result=S.mixture(after.state.base);
    assert(Math.abs(result.initial-count(n,h,24))<1e-9);
    test(after,err(24)<=1);last+=+(err(24)<=1);
    const markers=b=>B.build(id,b).forms.filter(f=>f.kind==="ball"&&f.mat==="chalk"&&f.at[2]===31);
    assert.equal(markers(q).length,5);assert.equal(markers(after).length,6);
    const revised=step(after,place(112,8));
    test(revised,true);assert.equal(S.mixture(revised.state.base).initial,result.initial);
    assert.equal(S.mixture(revised.state.base).sample(24),16.25);
    test(step(revised,blank),false);
  }
  assert.equal(first,2);assert.equal(last,1);
  console.log(id,first,"of 180 pass the first four points,",last,"predicts the next day");
}
console.log(assertions,"verdicts,",bindings,"spatial bindings");
