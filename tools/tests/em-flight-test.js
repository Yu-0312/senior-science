// Compare visible paths to the measured quantities, including failed trials.
// Run with node tools/tests/em-flight-test.js from the project root.
"use strict";
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const source = path.join(process.env.PL_ROOT || path.resolve(__dirname,"../.."),"js/missions");
const context = vm.createContext({window:{}, document:{
  createElementNS: (_,tag) => ({
    tag, attrs:{}, getAttribute(k){return this.attrs[k];},
    setAttribute(k,v){this.attrs[k]=v;}
  })
}});
for (const name of ["engine","catalog","em","scene","em-scene","studio","em-studio","spatial","em-solids"]) {
  vm.runInContext(fs.readFileSync(path.join(source,name+".js"),"utf8"),context,{filename:name});
}
const kit = context.window.ProbeLab;
const {studio:S, spatial:B, art} = kit;
const next=["@next"], close=(a,b,e=1e-8)=>assert(Math.abs(a-b)<e,a+" vs "+b);
const plot=()=>({children:[],append(n){this.children.push(n);}});
function scene(m,v,k,t=.37){
  const g=plot();
  art.render(g,m,kit.read(m,v,k),t);
  return tag=>g.children.filter(e=>e.tag===tag).map(e=>e.attrs);
}
function bench(id) {
  const spec=S.labs.get(id);
  const read=actions=>{
    const replay=S.history(spec,actions);
    assert.equal(replay.length,actions.length+1);
    const svg=plot(),view=S.frame(spec,replay.at(-1).state,svg);
    return {view,svg:svg.children,model:B.build(id,view)};
  };
  const proof=spec.example;
  assert(read(proof).view.won);
  assert(S.load(spec,JSON.stringify({proof})).proof);
  return {read,spec};
}
function points(p){return p.points.split(" ").map(pair=>pair.split(",").map(Number));}

// Both projections must stop at the actual impact, in all combinations
// of the two controls. The detector only lights up for a transmitted beam.
{
  const {spec,read}=bench("e-deflection");
  const first=[["gate"],["a",104,30],["b",256,150],["spot1"]];
  const flat=read(first).view;
  assert(flat.met&&!flat.won);
  close(spec.flight(30,-30,1,1).slope,0);
  const out=read([...first,next,["gate"],["b",256,210],["spot3"]]).view;
  assert(out.won);
  assert(spec.flight(30,-90,0,3).slope>0);
  for(let a=-20;a<=40;a+=10)for(let b=-100;b<=100;b+=10)for(const open of [0,1]){
    const actions=[["a",104,60-a],["b",256,120-b],["spot2"]];
    if(open)actions.unshift(["gate"]);
    const {svg,model,view}=read(actions);
    const ends=points(svg.find(o=>o.tag==="polyline").attrs);
    const solid=model.forms.find(o=>o.kind==="path" && o.mat==="glow").points;
    assert.equal(ends.length,solid.length);
    for(let i=0;i<ends.length;i++){
      const [x,y]=ends[i],u=(x-180)/152;
      close(solid[i][0],x); close(solid[i][1],y);
      assert(y>=7-1e-8&&y<=233+1e-8);
      if(x<180)close(y,120-a*((x-28)/152)**2);
      else if(x<=332)close(y,120-a-2*a*u-b*u*u);
      else close(y,120-3*a-b-2*(a+b)*(u-1));
    }
    const [x,y]=ends.at(-1);
    const result=spec.flight(a,b,open,2);
    if(a!==30) {
      close(x,180);
      assert.equal(result.event,"first");
    } else if(b>=20) {
      close(y,10);
      assert(x>180&&x<=332);
      assert.match(view.reading,/撞上第二段正極板/);
      assert.equal(result.event,"plate");
      assert.equal(result.hit,false);
    } else if(!open&&b!==-90){
      close(x,332);
      assert.equal(result.event,"second");
    } else if(b>=-10)assert.equal(result.event,"outside");
    else {
      close(x,408); close(y,-2*b);
      assert.equal(result.event,"screen");
    }
  }
}

// The two-second separation is invariant under adding the same velocity
// to both bars. The absolute endpoints must still move along the rail.
{
  const m=kit.cases.get("rail-rods");
  for(let i=0;i<kit.count(m);i++)for(const t of [0,.37,1]){
    const {x,z,ys:[d]}=kit.read(m,0,i);
    const rects=scene(m,0,i,t)("rect").filter(r=>+r.width===12);
    assert.equal(rects.length,2);
    const [a,b]=rects.map(r=>(Number(r.x)+6-45)/35);
    close(a,2*x);close(b,3+2*z);close(b-a,d);
  }
}

// Tangent at entry is continuous, radius stays constant and the final
// impact lands vertically above the slit at exactly twice the radius.
{
  const m=kit.cases.get("mass-spec");
  for(let v=0;v<kit.variants(m);v++)for(let i=0;i<kit.count(m);i++){
    const d=kit.read(m,v,i).ys[0],radius=1.2*d;
    const sceneFor=scene(m,v,i),arc=points(sceneFor("polyline")[0]),[X,Y]=arc[0];
    assert(sceneFor("line").some(l=>+l.x2===X&&+l.y2===Y&&+l.y1===Y&&+l.x1<X));
    assert(arc[1][0]>X&&Math.abs((arc[1][1]-Y)/(arc[1][0]-X))<.025);
    for(const [x,y] of arc){
      assert(x>=X&&y>0);close(Math.hypot(x-X,y-Y+radius),radius);
    }
    close(arc.at(-1)[0],X);close(Y-arc.at(-1)[1],2.4*d);
  }
}

// Half-orbits use the same absolute clock. At fixed m/q, changing the
// speed changes the radius but leaves the arrival time unchanged.
{
  const m=kit.cases.get("lorentz"),tracks=[[4,2,80],[1,1,100],[2,1,120],[4,1,45],[3,1,90]];
  const half=tracks.map(([a,q])=>Math.PI*.10364*a/q);
  close(half[0],half[2]);
  for(const [k,[mass,charge,speed]] of tracks.entries()){
    const mm=kit.read(m,0,k).ys[0],r=mm*1.9;
    close(mm,.10364*mass*speed/charge);
    for(const elapsed of [0,.11,half[k]/2,half[k],1.5]){
      const parts=scene(m,0,k,elapsed/1.5),arc=points(parts("polyline")[0]);
      const [x,y]=arc[0];
      close(arc.at(-1)[0],x);close(arc.at(-1)[1],y-2*r);
      const spot=parts("circle").find(o=>+o.r===7);
      const theta=Math.PI*Math.min(1,elapsed/half[k]);
      close(+spot.cx,x+r*Math.sin(theta));
      close(+spot.cy,y-r+r*Math.cos(theta));
      for(const line of parts("line").filter(o=>o.x1===spot.cx&&o.y1===spot.cy)){
        const [dx,dy]=[line.x2-line.x1,line.y2-line.y1];
        if(line.stroke===art.tools.blue)close(dx*Math.sin(theta)+dy*Math.cos(theta),0);
        else if(line.stroke===art.tools.gold)close(dx*Math.cos(theta)-dy*Math.sin(theta),0);
      }
    }
  }
}

// A minimum requires the center and both neighbors. Repeated, reproducible
// Poisson trials change the observed distribution but never the verdict.
{
  const {spec,read}=bench("geiger-statistics");
  const at=k=>["split",60+18*k,193], sample=["sample"];
  const half=[at(10),sample,next];
  for(let j=2;j<=18;j++){
    const rows=[...half,at(j-1),sample,at(j+1),sample,at(j)];
    const v=read(rows).view;
    assert(!v.won);
    const {view}=read([...rows,sample]);
    assert.equal(view.won,j===15);
    const r=spec.profile(view.state.base);
    assert.equal(r.n,j===10?2:1,"the equal-time trial is retained");
    assert.equal(r.bins.reduce((a,b)=>a+b,0),r.n);
    for(let i=0;i<3;i++){
      const t=(j+i-1)/2;
      close(r.values[i],Math.sqrt(36/t+4/(10-t)));
      assert(r.heights[i]>=0&&r.heights[i]<=1);
    }
  }
  const {view,model}=read(spec.example),p=spec.profile(view.state.base);
  const dots=model.forms.filter(o=>o.kind==="ball"&&o.at[2]===49);
  assert.equal(dots.length,3);
  for(const i of [0,2]){
    assert((p.heights[i]-p.heights[1])*76>=20);
    assert(dots[1].at[1]-dots[i].at[1]>=20);
  }
  const trial=[...spec.example,...Array(29).fill(sample)];
  const final=read(trial).view,later=spec.profile(final.state.base);
  assert(final.won);assert.equal(later.n,30);
  assert.equal(later.bins.reduce((a,b)=>a+b,0),30);
  assert(later.bins.filter(x=>x).length>1);
  assert.deepEqual(later.values,p.values);
  assert.equal(view.reading,read(spec.example).view.reading,"undo discards later samples");
  const restored=S.load(spec,JSON.stringify({actions:trial,proof:spec.example}));
  assert(restored.proof);
  assert.equal(S.frame(spec,restored.steps.at(-1).state).reading,final.reading);
  // Use deterministic repeated samples. Both mean and spread should agree
  // with the independently derived counting model across exposure splits.
  for(const j of [1,4,10,15,19]){
    const readings=[],state=[j,1<<j,...Array(19).fill(0)];
    for(let n=1;n<=500;n++){
      state[j+1]=n;
      const {last:{a,b,net}}=spec.profile(state);
      assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0);
      close(net,a/(j/2)-b/(10-j/2));
      readings.push(net);
    }
    const avg=readings.reduce((a,b)=>a+b,0)/readings.length;
    const sd=Math.sqrt(readings.reduce((sum,r)=>sum+(r-avg)**2,0)/(readings.length-1));
    const expected=Math.sqrt(72/j+8/(20-j));
    close(avg,32,.15*expected);
    close(sd,expected,.15*expected);
  }
}
console.log("Two plate stages · 294 voltage and gate combinations · 18 mass spectra · 25 half-orbit views · 63 rail views · 2,500 count trials passed");
