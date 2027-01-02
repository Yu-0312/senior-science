/* Independent physical witnesses in the EM studio. Run from the site root.
 * Observe the actual drawing tools and the spatial primitives made from the
 * same replay, without depending on mesh order, decorations, or a browser. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),page={};
const load=name=>Function("window",fs.readFileSync(path.join(root,"js/missions",name+".js"),"utf8"))(page);
for(const name of ["engine","catalog","em","scene","studio","spatial"])load(name);
const K=page.ProbeLab,{studio:S,spatial:B}=K,T=K.art.tools;
let drawing;
for(const tool of ["L","C","W","P","R","A"])T[tool]=(...args)=>{if(drawing)drawing[tool].push(args)};
load("em-studio");load("em-solids");
const near=(a,b)=>Math.abs(a-b)<1e-7,close=(a,b,label="value")=>assert(near(a,b),label+" "+a+" ≠ "+b);
const xy=(p,x,y)=>near(p[0],x)&&near(p[1],y);
const deg=a=>Math.PI*a/180,fmt=(x,n=2)=>String(+x.toFixed(n));
const frame=(lab,state)=>S.frame(lab,state);
function observe(lab,state){
  const g=drawing={L:[],C:[],W:[],P:[],R:[],A:[]};
  const v=frame(lab,state);drawing=null;
  const forms=B.build(lab.id,v).forms;
  return {g,v,forms};
}
function act(lab,state,...actions){
  for(const action of actions){
    state=S.act(frame(lab,state),action);
    assert(state,lab.id+" "+action);
  }
  return state;
}
function enter(lab,phase){
  let state=lab.initial;
  for(const part of lab.stages.slice(0,phase))state=act(lab,state,...part.example,["@next"]);
  return state;
}
function archived(lab){
  const file=path.join(root,"tools/tests/fixtures/studio-20261230-0353.json");
  const actions=JSON.parse(fs.readFileSync(file,"utf8"))[lab.id];
  const saved=S.load(lab,JSON.stringify({actions,proof:actions}));
  assert.deepEqual(saved.proof,actions);
  assert.equal(saved.steps.length,actions.length+1);
  return saved.steps;
}

// #187. Radius in diagram units follows from 3.15 T cm divided by |B|.
// Work in an entrance tangent/inward-normal basis. Analytic extrema of
// the entire circular arc decide whether a wall comes before the return.
{
  const lab=S.labs.get("lorentz"),start=enter(lab,1);
  const count={shots:0,straight:0,wall:0,wrong:0,inner:0,outer:0,axial:0,pass:0};
  function inspect(state,angle,launch,modern=true){
    const {g,v,forms}=observe(lab,state),[polarity,setting]=state.base;
    if(state.prior.length){
      if(setting)assert(v.reading.includes(polarity>0?"B ⊙":"B ⊗"));
      else assert.match(v.reading,/ · B 0 T$/,"a zero field has no orientation");
    }
    const field=setting/10,s=state.prior.length?-polarity:polarity,alpha=deg(angle);
    const c=Math.cos(alpha),d=Math.sin(alpha),r=field?3.15/field*10:Infinity;
    const arc=Math.PI-2*s*alpha,reaching=s*d<0;
    const xmax=102+r*(1-s*d),low=reaching?r*(c-1):0,high=r*(c+(reaching?1:c));
    const wall=!field||xmax>283||55+(s>0?low:-high)<13||55+(s>0?high:-low)>224;
    const rise=2*r*c*s,center=[102-s*d*r,55+s*c*r],right=center[0]+r;
    const show=!!(launch&&field&&s>0&&!wall&&modern&&state.prior.length);
    const chord=g.L.find(([x,y,u,,color])=>x===102&&y===55&&u===102&&color===T.blue);
    const bar=forms.find(f=>f.kind==="rod"&&f.mat==="blue"&&xy(f.a,102,55)&&near(f.b[0],102));
    const radius=g.W.find(([, ,label])=>/^r = /.test(label));
    const mid=g.C.find(([,,n,color])=>n===3.5&&color===T.ink);
    const hub=forms.find(f=>f.kind==="ball"&&f.mat==="chalk"&&near(f.at[2],0)&&xy(f.at,...center));
    const slice=g.L.filter(([x,y,u,w,color])=>color===T.ink&&near(y,center[1])&&near(w,y)&&x>=102&&u>=x);
    const cut=forms.filter(f=>f.kind==="rod"&&["ceramic","chalk"].includes(f.mat)&&near(f.a[2],0)&&
       near(f.a[1],center[1])&&near(f.b[1],center[1])&&f.a[0]>=102&&f.b[0]>=f.a[0]);
    for(const shape of [chord,bar,radius])assert.equal(!!shape,show,"chord before a valid return "+state.base);
    const centerVisible=show&&angle<=0;
    assert.equal(!!mid,centerVisible);assert.equal(!!hub,centerVisible);
    if(show){
      for(const y of [chord[3],bar.b[1]])close(y-55,rise,"return height");
      assert.equal(radius[2],"r = "+Math.round(3150/setting)/100+" cm");
      if(centerVisible){close(mid[0],center[0]);close(mid[1],55+rise/2)}
      const foot=angle<0?center[0]:right;
      if(angle){
        assert(slice.some(([x,,u,,,,dash])=>near(x,102)&&near(u,foot)&&dash),"bisector in the chamber");
        assert(cut.some(f=>f.mat==="ceramic"&&near(f.a[0],102)&&near(f.b[0],foot)));
        assert(rise<2*r);
      }else close(rise,2*r);
      if(centerVisible){
        assert(slice.some(([x,,u])=>near(x,center[0])&&near(u,right)));
        assert(cut.some(f=>f.mat==="chalk"&&near(f.a[0],center[0])&&near(f.b[0],right)));
        if(angle<0){
          assert(g.L.some(line=>xy(line,...center)&&xy(line.slice(2),102,55)));
          assert(forms.some(f=>f.kind==="rod"&&xy(f.a,...center)&&xy(f.b,102,55)));
        }
      }else{
        assert(slice.every(l=>l[0]>=102&&l[2]<=right+1e-7&&l[6]));
        assert(cut.every(f=>f.a[0]>=102&&f.b[0]<=right+1e-7&&f.mat!=="chalk"));
      }
    }else{
      assert.equal(slice.length,0);assert.equal(cut.length,0);
    }
    const path2=g.P.find(([points,color])=>color===T.gold&&xy(points[0],102,55))?.[0];
    const path3=forms.find(f=>f.kind==="path"&&f.mat==="sun"&&xy(f.points[0],102,55))?.points;
    assert.equal(!!path2,launch);assert.equal(!!path3,launch);
    if(!launch){
      assert(!v.won&&!v.reading.includes("↓")&&!v.reading.includes("↑"));
      assert(!g.A.some(line=>near(line[0],102)&&line[1]>55&&line[4]===T.mint));
      assert(!forms.some(f=>f.kind==="rod"&&f.end===0&&f.mat==="mint"&&f.b[0]<102));
      return;
    }
    const end=path2.at(-1),delivered=!wall&&Math.abs(rise-126)<7;
    if(state.prior.length){
      assert.equal(v.won,delivered,"slot acceptance "+state.base);
      const arrow=g.A.find(([x,y,,,color])=>x===102&&y>55&&color===T.mint);
      const tip=forms.find(f=>f.kind==="rod"&&f.end===0&&f.mat==="mint"&&f.b[0]<102);
      assert.equal(!!arrow,delivered);assert.equal(!!tip,delivered);
      if(delivered){
        close(arrow[1],55+rise);
        close(Math.atan2(arrow[3]-arrow[1],arrow[0]-arrow[2]),alpha,"exit direction");
        close(Math.atan2(tip.b[1]-tip.a[1],tip.a[0]-tip.b[0]),alpha,"3D exit direction");
      }
    }
    assert.equal(path2.length,path3.length);
    const inside=([x,y])=>x>=102-1e-7&&x<=283+1e-7&&y>=13-1e-7&&y<=224+1e-7;
    // Equal circular increments inferred from the first step, rather than
    // assuming a particular number of samples or replication of the wall test.
    const dl=Math.hypot(path2[1][0]-102,path2[1][1]-55);
    const step=field?2*Math.asin(dl/(2*r)):dl;
    const at=t=>{
      const u=field?r*Math.sin(t):t,n=field?r*(1-Math.cos(t)):0;
      return [102+c*u-s*d*n,55+d*u+s*c*n];
    };
    for(const [i,point] of path2.entries()){
      assert(inside(point)&&xy(path3[i],...point),"trace outside the chamber");
      assert(xy(point,...at(step*i)),"trajectory against entrance tangent");
    }
    if(wall)assert(!inside(at(step*path2.length)),"track clipped too early");
    else{
      close(step*(path2.length-1),arc);close(end[0],102);close(end[1],55+rise);
    }
    assert(g.C.some(mark=>xy(mark,...end)&&mark[2]===6&&mark[3]===(delivered?T.mint:T.red)));
    assert(forms.some(f=>f.kind==="ball"&&xy(f.at,...end)&&f.mat===(delivered?"glow":"laser")));
    if(!modern||!state.prior.length)return;
    count.shots++;
    if(!field)count.straight++;
    else if(wall)count.wall++;
    else if(s<0)count.wrong++;
    else count[angle<0?"inner":angle>0?"outer":"axial"]++;
    if(delivered)count.pass++;
  }
  inspect(lab.initial,0,false);
  inspect(act(lab,lab.initial,...lab.stages[0].example),0,true);
  inspect(start,30,false);
  for(let a=-40;a<=40;a++){
    const gun=act(lab,start,["gun",Math.round(102-80*Math.cos(deg(a))),Math.round(55-80*Math.sin(deg(a)))]);
    assert.equal(gun.base[4],a);
    const aimed=act(lab,gun,["catch",Math.round(102-54*Math.cos(deg(a))),Math.round(181+54*Math.sin(deg(a)))]);
    for(let b=0;b<=13;b++)for(const polarity of [-1,1]){
      const ready=act(lab,aimed,["coil",323+10*b,polarity>0?94:149]);
      assert.deepEqual(ready.base.slice(0,2),[polarity,b]);inspect(ready,a,false);
      const shot=act(lab,ready,["launch"]);inspect(shot,a,true);
    }
  }
  const old=archived(lab);
  inspect(old.at(-1).state,0,true,false);
  assert.equal(count.shots,81*14*2);assert(count.inner&&count.outer&&count.wrong&&count.axial&&count.pass);
  console.log("Lorentz launch and return geometry",count);
}

// #207. Integrate U2=-d(M I1)/dt in mV s = mWb. Each horizontal line
// joins the two times when the same linkage, not the same emf, occurs.
{
  const lab=S.labs.get("mutual-induction"),start=enter(lab,2);
  const count={triangles:0,preview:0,traces:0,dotPairs:0,flat:0,legacy:0,pass:0};
  function inspect(state,up,peak,M,rest,down,type){
    const {g,v,forms}=observe(lab,state);
    const total=up+down+rest,flux=M*peak,lo=-flux/up,hi=flux/down,full=Math.max(12,-lo,hi);
    const tag=g.W.find(([, ,s])=>/^M·I/.test(s));
    assert.equal(tag?.[2],"M·Iₘ = "+flux+" mWb");
    const scale=g.R.find(([x,y,,,col])=>x===257&&y===21&&col===T.mint);
    close(scale[2]/192,flux/32);assert(scale[2]>0&&scale[2]<=192);
    assert(g.W.some(([x,y,label])=>x<257&&y===24&&label==="0"));
    assert(g.W.some(([x,y,label])=>x>449&&y===24&&label==="32"));
    const bar=forms.find(f=>f.kind==="box"&&f.mat==="glow"&&near(f.at[1],34)&&near(f.at[0]-f.w/2,262));
    close(bar.w/192,flux/32);close(bar.at[0]+bar.w/2,262+6*flux);
    for(let q=0;q<=32;q+=2){
      if(q>0&&q<32)assert(g.L.some(([x,y,a,b])=>x===257+6*q&&a===x&&y===21&&b===27));
      assert(forms.some(f=>f.kind==="box"&&f.mat==="ceramic"&&xy(f.at,262+6*q,34)));
    }
    const core=g.R.find(([x,y,,h])=>x===257&&near(y+h/2,58.5));
    const glow=forms.find(f=>f.kind==="box"&&f.mat==="glow"&&near(f.at[1],87)&&near(f.at[0]-f.w/2,228));
    close(core[3]/11,flux/32);close(glow.h/18,flux/32);
    const coil=446-15*M;
    close(core[0]+core[2],coil+26);close(glow.at[0]+glow.w/2,coil);
    const markers=g.C.filter(([x,y,,c])=>x>45&&x<231&&y>49&&y<205&&c===T.mint);
    const beads=forms.filter(f=>f.kind==="ball"&&f.mat==="glow"&&f.at[0]>58&&f.at[0]<154&&f.at[1]>80&&f.at[1]<160);
    let pairs=0;
    for(let q=2;q<flux;q+=2){
      // Solve M I(t) = q on the two linear slopes separately.
      const times=[-q/lo,total-q/hi],current=q/M;
      const p2=times.map(t=>45+186*t/total),p3=times.map(t=>58+96*t/total);
      const y2=205-current*39,y3=160-current*20;
      for(const x of p2)assert(markers.some(p=>xy(p,x,y2)),"2D equal linkage "+q);
      for(const x of p3)assert(beads.some(f=>xy(f.at,x,y3)),"3D equal linkage "+q);
      assert(g.L.some(p=>xy(p,p2[0],y2)&&xy(p.slice(2),p2[1],y2)));
      assert(forms.some(f=>f.kind==="rod"&&f.mat==="glow"&&xy(f.a,p3[0],y3)&&xy(f.b,p3[1],y3)));
      pairs++;
    }
    assert.equal(markers.length,2*pairs);assert.equal(beads.length,2*pairs);
    count.dotPairs+=pairs;
    const pulses=[[0,0],[0,lo],[up,lo],[up,0],[up+rest,0],[up+rest,hi],[total,hi],[total,0]];
    const ramp=[[0,0],[up,peak],[up+rest,peak],[total,0]];
    function waveform(nodes,left,span,zero,gain,spatial,material){
      const shape=spatial?forms.find(f=>f.kind==="path"&&f.mat===material&&xy(f.points[0],left,zero))?.points:
        g.P.find(([pts,c])=>c===material&&xy(pts[0],left,zero))?.[0];
      assert(shape,"waveform "+left);
      // The solid renderer coalesces duplicate plateau points.
      const expected=nodes.filter(([t,v],n)=>!n||!spatial||!xy(nodes[n-1],t,v));
      assert.equal(shape.length,expected.length);
      for(const [i,[t,v]]of expected.entries()){
        close((shape[i][0]-left)*total/span,t,"time in seconds");
        close((zero-shape[i][1])/gain,v,"ordinate");
      }
    }
    waveform(ramp,45,186,205,39,false,T.gold);waveform(ramp,58,96,160,20,true,"sun");
    waveform(pulses,266,186,177,43/full,false,T.mint);waveform(pulses,274,90,178,33.15/full,true,"glow");
    const area=(color)=>{const bar=g.R.find(r=>r[4]===color);return bar[2]*bar[3]*total*full/(186*43)};
    close(area("#efb95942"),flux,"rise integral");
    close(area("#50eed135"),flux,"fall integral");
    for(const [x,mV] of [[216,lo],[423,hi]]){
      const rod=forms.find(f=>f.kind==="rod"&&xy(f.a,x,177+.31*.64*78)&&near(f.a[2],69.65));
      close(Math.atan2(rod.b[0]-x,rod.a[1]-rod.b[1])*(64/.94),mV,"voltmeter");
    }
    assert(v.reading.includes("U₂ "+fmt(lo)+(total===4?" / 0":"")+" / +"+fmt(hi)+" mV"));
    assert(g.W.some(([, ,text])=>text==="±"+fmt(full,1)+" mV"));
    if(type==="traces"){
      const correct=peak<=2&&up===2&&rest===1&&down===1&&lo===-6&&hi===12;
      assert.equal(v.won,correct,state.base.join(" "));count.pass+=+correct;count.flat+=+(rest>0);
    }else if(type==="legacy")assert(v.won);
    else assert(!v.won);
    count[type]++;
  }
  for(let stage=0;stage<2;stage++){
    const seed=enter(lab,stage);
    for(let p=1;p<=5;p++)for(let j=1;j<=8;j++){
      const triangle=act(lab,seed,["peak",45+31*p,Math.round(205-19.5*j)]);
      inspect(triangle,p/2,j/2,4,0,3-p/2,"triangles");
    }
  }
  assert.equal(S.act(frame(lab,start),["peak",169,127]),null,"unlisted archive input");
  for(const M of [2,4,6,8]){
    const linked=act(lab,start,["link",446-15*M,47]);
    inspect(linked,2,4,M,1,1,"preview");
    const corner=(t,j)=>[Math.round(45+186*t/8),Math.round(205-19.5*j)];
    for(let a=1;a<=7;a++)for(let b=a;b<=7;b++)for(let j=1;j<=8;j++){
      const trace=act(lab,linked,["plateau",...corner(a,j),...corner(b,j)]);
      inspect(trace,a/2,j/2,M,(b-a)/2,(8-b)/2,"traces");
    }
  }
  inspect(archived(lab).at(-1).state,2,2,6,0,1,"legacy");
  assert.equal(count.pass,2);assert.equal(count.traces,896);
  console.log("Mutual flux linkage and induced voltages",count);
}

// #217. A rightward electron entering B into the screen feels downward
// magnetic force. The upper plate is positive, so the electric force is up.
// Test signed displacement separately from the changing display gain.
{
  const lab=S.labs.get("cathode-ray-em"),qOverM=1.76e11,selectorB=.001,v0=8.8e6;
  const count={selector:0,shortRuler:0,strong:0,aligned:0,pass:0};
  // Identify linked Br strips by role and geometry, not a mesh index,
  // exact face depth or the position of a mounting bracket.
  const ribbon=f=>f.kind==="box"&&f.at[0]>345&&f.at[1]<114&&["uv","glow"].includes(f.mat)&&f.w>=12&&f.w>2*f.h;
  const knob=(n,k)=>["plates",k?90+15*(n-80):90+2*n,204];
  for(let k=0;k<=2;k++){
    const seed=enter(lab,k);
    for(let n=k?80:0;n<=(k?100:150);n++){
      const state=act(lab,seed,knob(n,k)),gain=k?7:1;
      const E=100*n,difference=E-v0*selectorB,drift=.006*difference,screenY=90-gain*drift;
      const {v,g,forms}=observe(lab,state);
      close(state.base[0],E/1000);
      assert(!v.won);assert(!v.reading.includes("C/kg"));
      assert(!g.W.some(p=>String(p[2]).startsWith("Br (")));
      assert(!forms.some(ribbon));
      assert(g.W.some(([x,y,t])=>x===420&&y===106&&t===fmt(drift,1)));
      const position=g.C.find(([x,,,mat])=>x===363&&mat===T.mint);
      close(position[1],screenY);
      const beam=forms.find(f=>f.kind==="path"&&f.mat==="glow"&&xy(f.points[0],88,90));
      assert(xy(beam.points.at(-1),332,screenY),"crossed-field screen");
      for(const point of beam.points)close(point[1],90-gain*drift*((point[0]-88)/244)**2);
      for(const [prior]of state.prior){
        const witness=90-gain*6*(prior-v0*selectorB/1000);
        assert(g.C.some(p=>xy(p,345,witness)&&p[3]===T.blue));
        assert(forms.some(f=>f.kind==="ball"&&f.mat==="ray"&&xy(f.at,319,witness)));
      }
      assert(!forms.some(f=>f.kind==="path"&&f.mat==="uv"&&near(f.points[0][0],128)));
      if(k===2)assert.equal(act(lab,state,["quench"]).base[1],+(difference===0));
      count.selector++;
    }
  }
  const start=enter(lab,2),neutral=act(lab,start,knob(88,2));
  assert.equal(S.act(frame(lab,neutral),["off"]),null);
  const first=act(lab,neutral,["quench"]),ruler=n=>["ruler",Math.round(128+7.2*n),120];
  function curve(points,center,radius){
    assert(xy(points[0],128,center-radius)&&xy(points.at(-1),128,center+radius));
    let last=0;
    for(const [x,y]of points){
      close(Math.hypot(x-128,y-center),radius);
      assert(x>=128-1e-7&&y>=last&&y<=240);last=y;
    }
  }
  function inspect(state,strong,saved,lift,reading,legacy=false){
    const {v,g,forms}=observe(lab,state);
    const B=(strong?1.25:1)*.001,trueCM=100*v0/(qOverM*B);
    const center=48+14.4*(lift+trueCM),startX=128,x=startX+14.4*reading;
    const coincident=Math.abs((center-120)/14.4)<.2,accepted=coincident&&Math.abs(trueCM-reading)<.2;
    const current=g.P.find(([pts,c])=>c===T.mint&&near(pts[0][0],128));
    const beam=forms.find(f=>f.kind==="path"&&f.mat==="glow"&&near(f.points[0][0],128));
    curve(current[0],center,14.4*trueCM);curve(beam.points,center,14.4*trueCM);
    const ghost=g.P.find(([pts,c])=>c===T.violet&&near(pts[0][0],128));
    const old=forms.find(f=>f.kind==="path"&&f.mat==="uv"&&near(f.points[0][0],128));
    assert.equal(!!ghost,!!(strong&&saved));assert.equal(!!old,!!ghost);
    if(ghost){curve(ghost[0],120,72);curve(old.points,120,72)}
    assert(g.L.some(p=>xy(p,128,120)&&xy(p.slice(2),x,120)&&p[4]===T.gold));
    assert(forms.some(f=>f.kind==="box"&&f.mat==="hot"&&xy(f.at,x,120)));
    if(!legacy){
      const arcX=128+14.4*trueCM;
      assert(g.L.some(line=>xy(line,86,center)&&xy(line.slice(2),106,center)&&line[4]===T.mint));
      assert(g.L.some(line=>xy(line,106,center)&&xy(line.slice(2),arcX,center)&&line[4]===T.mint));
      assert(forms.some(f=>f.kind==="rod"&&xy(f.a,86,center)&&xy(f.b,106,center)&&f.mat==="glow"));
      assert(forms.some(f=>f.kind==="rod"&&xy(f.a,128,center)&&xy(f.b,arcX,center)&&f.mat==="glow"));
      assert(g.C.some(p=>xy(p,96,120)&&p[4]===T.gold));
      assert(forms.some(f=>f.kind==="hoop"&&xy(f.at,96,120)&&f.mat==="sun"));
      for(const x of [96,128]){
        assert(g.C.some(p=>xy(p,x,center)&&p[3]===T.mint));
        assert(forms.some(f=>f.kind==="ball"&&xy(f.at,x,center)&&f.mat==="glow"));
      }
      // The horizontal ruler is calibrated at y=120. Its projection to
      // the beam center is not a valid radius until the centers coincide.
      for(const i of [96,x]){
        const guide=g.L.find(p=>xy(p,i,120)&&xy(p.slice(2),i,center));
        const tie=forms.find(f=>f.kind==="rod"&&xy(f.a,i,120)&&xy(f.b,i,center)&&!near(f.a[1],f.b[1]));
        assert.equal(!!guide,!coincident);assert.equal(!!tie,!coincident);
      }
      assert.equal(g.C.some(p=>xy(p,x,center)&&p[4]===T.gold),!coincident);
      assert.equal(forms.some(f=>f.kind==="ball"&&xy(f.at,x,center)&&f.mat==="sun"),!coincident);
      // The weak-field reference is latched by a real first measurement.
      // A valid strong-field reading by itself may light its own bar,
      // but must not manufacture the first reading or a solved state.
      for(const [i,visible,mat,ink] of [[0,saved,"uv",T.violet],[1,strong&&accepted,"glow",T.mint]]){
        const br=i?1e3*B*reading:1e2*v0/(qOverM*selectorB);
        const band2=g.R.find(a=>xy(a,390,113+i*18)&&a[4]===ink);
        const band3=forms.find(f=>ribbon(f)&&f.mat===mat);
        assert.equal(!!band2,visible);assert.equal(!!band3,visible);
        assert(g.W.some(p=>xy(p,454,117+18*i)&&p[2]===(visible?br.toFixed(1):"—")));
        if(visible){
          const base=forms.find(f=>f.kind==="box"&&near(f.at[1],band3.at[1])&&f.w>band3.w&&
            near(f.at[0]-f.w/2,band3.at[0]-band3.w/2));
          assert(base,"Br bar has no calibrated baseline");
          close(band2[2]/46,br/10);close(band3.w/base.w,br/10);
          if(i&&saved)assert(band3.at[1]>forms.find(f=>ribbon(f)&&f.mat==="uv").at[1]);
          close(br,v0/qOverM*1e5,"Br in mT cm");
        }
      }
      assert.equal(!!state.base[6],saved);
      assert.equal(v.won,accepted&&saved&&strong);
      if(strong)count.strong++;else count.shortRuler++;
      count.aligned+=+accepted;count.pass+=+v.won;
    }else{
      assert(v.won);assert(!g.W.some(p=>String(p[2]).startsWith("Br (")));
      assert(!forms.some(ribbon));
    }
    assert.equal(v.reading.includes("C/kg"),accepted);
    if(accepted){
      close(v0/(B*reading/100)/1e11,qOverM/1e11);
      assert(v.reading.includes("1.76 × 10¹¹"));
    }
  }
  for(let n=4;n<=18;n++)inspect(act(lab,first,ruler(n)),false,n===10,0,n/2);
  const measured=act(lab,first,ruler(10));
  for(const saved of [true,false]){
    const strong=act(lab,saved?measured:first,["field"]);
    for(let k=0;k<=8;k++){
      const lifted=act(lab,strong,["gun",26,Math.round(48+7.2*k)]);
      for(let n=4;n<=18;n++)inspect(act(lab,lifted,ruler(n)),true,saved,k/2,n/2);
      const back=act(lab,lifted,["field"]);
      assert.equal(back.base[5],0);assert.equal(!!back.base[6],saved);
      const again=act(lab,back,["off"]);assert(!again.base[1]&&!again.base[6]);
    }
  }
  inspect(archived(lab).at(-1).state,false,false,0,5,true);
  assert.equal(count.pass,1);
  console.log("Cathode beam selection, center and charge-to-mass",count);
}
