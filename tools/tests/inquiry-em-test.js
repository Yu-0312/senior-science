// Run from the site root. All examples consist of accessible row keys.
// No private specimen values or target states are injected into a plan.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const win={};
const document={
  createElementNS(_,localName){
    const attrs={};
    return {localName,attrs,textContent:"",getAttribute:k=>attrs[k],setAttribute(k,v){attrs[k]=v;}};
  }
};
for(const f of ["engine","catalog","em","scene","inquiry","inquiry-em-kit","inquiry-em-1","inquiry-em-2","inquiry-em-3"]){
  const file=path.resolve(process.env.PL_ROOT||process.cwd(),"js/missions/"+f+".js");
  new Function("window","document",fs.readFileSync(file,"utf8"))(win,document);
}
const P=win.ProbeLab,Q=P.inquiry;
const evidence={
  "coulomb":[2,4],
  "ohms":[1,8],
  "iv-measurement":[1,5],
  "closed-circuit-emf":[1,5],
  "resistors":[0,2],
  "capacitor":[1,7],
  "wheatstone":[0,6],
  "e-deflection":[2,22],
  "circuit-sandbox":[12,8],
  "kirchhoff":[0,4],
  "meter-loading":[1,3],
  "electrostatic-shield":[5,9],
  "rl-transient":[2,5,8],
  "diode-rectifier":[5,20],
  "semiconductor-led":[3,11],
  "oscilloscope":[3,12],
  "electrostatic-induction":[0,1],
  "electric-heating":[1,8],
  "household-circuit":[0,2],
  "rlc-resonance":[1,7],
  "voltage-divider":[1,4],
  "rc-timer":[2,9],
  "electrolysis":[0,5],
  "bode-low-pass":[1,11],
  "wire-resistivity":[0,2],
  "resistance-vs-temperature":[1,5],
  "equipotential-mapping":[0,3],
  "electric-potential":[2,3,5],
  "parallel-plate-capacitor":[1,19],
  "triboelectric":[0,7],
  "current-field":[0,3],
  "lorentz":[1,3],
  "induction":[0,5],
  "lenz":[0,3],
  "ac-generator":[7,23],
  "transformer":[0,4],
  "mass-spec":[1,4],
  "ampere-force":[1,4],
  "motional-emf":[0,18],
  "rail-rods":[2,15],
  "coil-torque":[3,10],
  "hall-effect":[1,5],
  "current-balance":[2,3],
  "eddy-current":[1,7],
  "em-polarization":[1,5],
  "antenna-resonance":[0,11],
  "compass-field":[0,4],
  "electromagnet":[11,16],
  "dc-motor":[2,6],
  "tangent-galvanometer":[2,5],
  "cyclotron-frequency":[0,4],
  "mutual-induction":[0,1],
  "biot-savart-axis":[1,5],
  "solenoid-field":[2,10,5],
  "em-spectrum":[0,1],
  "photoelectric":[0,1,2,3,4,5,6,7],
  "halflife":[1,6],
  "millikan":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34],
  "rutherford":[3,10],
  "blackbody":[6,16],
  "radiation-shielding":[3,7],
  "cathode-ray-em":[1,2],
  "spectroscopy":[0,1],
  "solar-cell":[7,21],
  "geiger-statistics":[2,9],
  "atom-structure":[0,2],
  "bohr-hydrogen":[0,1],
  "matter-wave":[0,7],
  "x-ray-tube":[0,4],
  "mass-energy":[0,1],
  "nuclear-chain-reaction":[0,9],
};
assert.equal(Q.jobs.size,Object.keys(evidence).length);
assert.deepEqual([...Q.jobs.keys()],Object.keys(evidence));
let frames=0,tests=0,variants=0,gestures=0,targets=0;
function text(s){
  assert(typeof s==="string"&&s.trim()&&!/undefined|Infinity|NaN|\[object Object\]/.test(s),"invalid text "+s);
}
function* settings(p,a=[]){
  if(a.length===p.axes.length){yield a;return;}
  for(let i=0;i<=p.axes[a.length].last;i++)yield* settings(p,[...a,i]);
}
function paint(p,a,t){
  const svg={children:[],append(n){this.children.push(n);}};
  P.art.paint(svg,()=>p.draw(a.slice(),t));
  assert(svg.children.length>2);
  for(const node of svg.children){
    assert(!/undefined|Infinity|NaN/.test(JSON.stringify(node.attrs)));
    if(node.localName==="text")text(node.textContent);
    for(const [k,v] of Object.entries(node.attrs)){
      if(["x","x1","x2","y","y1","y2","cx","cy","r","height","width","font-size"].includes(k))assert(Number.isFinite(+v));
      if(["height","width","r"].includes(k))assert(+v>=0,"negative "+k);
      if(k==="points")assert(v.split(/[ ,]/).every(n=>n!==""&&Number.isFinite(+n)));
    }
  }
  frames++;
}
function inspect(p,a,t){
  assert(Q.valid(p,a));const before=a.slice();
  paint(p,a,t);
  text(p.live(a));const {ok,note}=p.judge(a);assert.equal(typeof ok,"boolean");text(note);
  const gs=Q.grips(p,a);
  for(const i of p.axes.keys())assert(gs.some(g=>g.indices.includes(i)),"missing pointer "+i);
  for(const g of gs){
    assert(g.x>=14&&g.x<=466&&g.y>=14&&g.y<=226,"handle near edge "+[g.x,g.y]);
    for(const h of gs.slice(0,g.index))assert(Math.hypot(g.x-h.x,g.y-h.y)>=32,"grips too close");
    if(g.points)for(const row of g.points)assert(row.every(Number.isFinite));
    for(const [x,y] of [[0,0],[480,240],[g.x,g.y],[168,206]]){
      assert(Q.valid(p,Q.apply(p,a,g,[x,y])));
    }
  }
  assert.deepEqual(a,before);
}
function operate(p,want){
  let a=Q.start(p);
  const target=Q.grips(p,want);
  if(target.some(g=>g.targets)){
    const todo=[[a,0]],seen=new Set([a.join()]);
    let min=Infinity;
    while(todo.length){
      const [u,n]=todo.shift();
      if(p.judge(u).ok)min=Math.min(min,n);
      for(const g of Q.grips(p,u))for(const q of g.targets){
        const b=Q.apply(p,u,g,q);
        assert(Q.valid(p,b));
        const d=b.map((v,i)=>v-u[i]);d.push(-d[0]-d[1]);
        const port=Q.grips(p,u).findIndex(h=>h.x===q[0]&&h.y===q[1]);
        const empty=[u[0]===0,u[1]===0,u[0]+u[1]===16];
        const full=[u[0]===8,u[1]===8,u[0]+u[1]===0];
        if(empty[g.index]||full[port])assert.deepEqual(b,u);
        else{assert.equal(d[g.index],-1);assert.equal(d[port],1);}
        if(!seen.has(b.join())){seen.add(b.join());todo.push([b,n+1]);}
        gestures++;
      }
    }
    assert(seen.has(want.join()));assert.equal(seen.size,81);assert(min>1&&Number.isFinite(min));targets++;return;
  }
  const cost=q=>q.reduce((d,x,i)=>d+Math.abs(x-want[i]),0);
  for(let round=0;round<30&&cost(a);round++){
    const seen=a.join();
    for(const i of p.axes.keys()){
      if(a[i]===want[i])continue;
      const g=Q.grips(p,a).find(k=>k.indices.includes(i));assert(g);
      const w=target[g.index];
      a=Q.apply(p,a,g,g.tap?[g.x,g.y]:[w.x,w.y]);gestures++;
      assert(Q.valid(p,a));
    }
    assert.notEqual(a.join(),seen,"stuck at "+seen+" targeting "+want.join());
  }
  assert.deepEqual(a,want);
  assert(p.judge(a).ok);targets++;
}
for(const [id,rows] of Object.entries(evidence)){
  const m=P.cases.get(id),all=Array.from({length:P.count(m)},(_,i)=>i);
  for(let v=0;v<P.variants(m);v++)try{
    variants++;
    for(const k of [[],[0],[all.at(-1)]])text(Q.open(m,v,k).plan.need);
    for(const ks of [rows,all,all.slice().reverse()]){
      const {title,lead,c,plan:p}=Q.open(m,v,ks);
      text(title);text(lead);text(p.ask);text(p.hint);assert(!p.need);
      if(m.kind==="B"){
        assert.equal(c.variant,null);assert(c.rows.every(r=>r.j===0&&r.z===null));
        assert.equal(c.target,null);
      }
      for(const ax of p.axes){
        text(ax.name);for(let i=0;i<=ax.last;i++)text(ax.label(i));
      }
      const start=Q.start(p);assert(!p.judge(start).ok,"default wins");
      inspect(p,start,1);inspect(p,p.axes.map(a=>a.last),.45);inspect(p,p.axes.map(()=>0),.25);
      let solution,legal=0,won=0;
      for(const a of settings(p)){
        legal++;
        const {ok,note}=p.judge(a);
        assert.equal(typeof ok,"boolean");text(note);
        if(ok){
          const steps=a.reduce((sum,n,i)=>sum+Math.abs(start[i]-n),0);
          assert(steps>1,"single notch passes");
          won++;solution||=a;
        }
      }
      assert(solution,"no solution "+ks.join());
      assert(won<legal,"no negative case");
      assert(won/legal<=.05,"blind success rate exceeds 5%");
      for(const t of [0,.51,1])inspect(p,solution,t);
      operate(p,solution);
      tests++;
    }
  }catch(e){console.error("Experiment",id,"v",v);throw e;}
}
console.log("EM inquiry",Q.jobs.size,"models,",variants,"variants,",tests,"evidence sets,",frames,"SVG frames,",gestures,"gestures,",targets,"verified targets");
