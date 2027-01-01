/* node tools/tests/consequence-projection-wave-test.js [--table] [--sweep] [--risk]
 * The expected answers come from a second physical calculation for each
 * application, independent of the plan's example, feedback or rendering.
 * Use the calibrated site engine, including recovery and teacher examples. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),shared=path.resolve(process.env.PROJECTION_SHARED||root);
const sweep=process.argv.includes("--sweep"),table=process.argv.includes("--table");
const risk=process.argv.includes("--risk");
const drawing=process.argv.find(v=>v.startsWith("--source="))?.slice(9);
const w={};
function load(name){
  const base=["engine","consequence","inquiry"].includes(name)?shared:root;
  const file=name==="projection-wave"&&drawing?drawing:path.join(base,"js/missions/"+name+".js");
  new Function("window",fs.readFileSync(file,"utf8"))(w);
}
["engine","catalog","wave","scene","inquiry","inquiry-view","consequence"].forEach(load);
const K=w.ProbeLab,B=K.inquiry,C=K.consequence;
const okText=x=>assert(typeof x==="string"&&x.trim()&&!/undefined|Infinity|NaN|\uFFFD/.test(x),String(x));
const point=([x,y])=>assert(x>=0&&x<=480&&y>=0&&y<=240,"drawing outside board "+x+"/"+y);
let drawings=0,strokes=0,minFont=Infinity,recording=null;
for(const id of ["L","A","C","R","P","W","S"]){
  K.art.tools[id]=(...a)=>{
    assert(a.every(n=>typeof n!=="number"||Number.isFinite(n)));
    if(id==="P"){
      assert(a[0].length>1);
      for(const p of a[0]){assert.equal(p.length,2);point(p)}
    }else{
      point(a);
      if(id==="W"){okText(String(a[2]));minFont=Math.min(minFont,a[4]||16)}
      if(id==="C"){
        const [x,y,r]=a;
        assert(r>=0);point([x-r,y-r]);point([x+r,y+r]);
      }
      if(id==="R"){assert(a[2]>=0&&a[3]>=0);point([a[0]+a[2],a[1]+a[3]])}
      if(["L","A","S"].includes(id))point(a.slice(2));
    }
    if(recording)(recording[id]||=[]).push(a);
    strokes++;
  };
}
load("projection-wave");
const pi=Math.PI,D=pi/180;
const near=(x,y,tolerance=0)=>Math.abs(x-y)<=tolerance+1e-8;
const expected=(x,y,t)=>x.every((a,k)=>near(a,y[k],Array.isArray(t)?t[k]:t));
const range=n=>Array.from({length:n},(_,i)=>i);
function states(p,visit,a=[]){
  if(a.length===p.axes.length)return visit(a);
  for(let i=0;i<=p.axes[a.length].last;i++)states(p,visit,[...a,i]);
}
// For optimisations, compute the optimum afresh over the legal settings.
function best(p,loss,allowance){
  let least=Infinity;
  states(p,a=>{least=Math.min(loss(a),least)});
  assert(Number.isFinite(least));
  return a=>loss(a)<=least+allowance+1e-8;
}
const readings=c=>c.rows.map(r=>Number(r.values[0]));
const independent={
  "torsion-pendulum"(r,p,c,[angle,limit,goal,tol]){
    // Equal wire stiffness: recover two inertias up to a common scale.
    assert.deepEqual([angle,limit,tol],[30,2,8]);
    const omega=readings(c).map(T=>2*pi/T);
    const mass=omega.map(w=>1/(w*w));
    return ([i,j])=>{
      const times=omega.map(w=>w*(j+4)/40),q=[30,3*(i-15)];
      const pos=q.map((v,k)=>v*Math.cos(times[k]));
      const moment=q.map((v,k)=>-mass[k]*v*omega[k]*Math.sin(times[k]));
      const speed=(moment[0]+moment[1])/(mass[0]+mass[1]);
      return near(pos[0],pos[1],2)&&near(speed,goal,8);
    };
  },
  gas(r,p,c,[volume,u,v,x,y,tol]){
    assert.deepEqual([volume,u,v,x,y,tol],[
      [1,120,180,-8,13,.5],[1,180,130,16,6,.5],[1,140,210,5,-18,.5]
    ][r]);
    // Residual torque about the load divided by total upward force.
    const force=readings(c).map((P,i)=>9.81*P/[u,v][i]);
    return best(p,a=>{
      const arms=a.map((k,i)=>[Math.cos(k*pi/8),Math.sin(k*pi/8)].map((n,d)=>[40,24][i]*n-[x,y][d]));
      const moment=arms[0].map((n,d)=>n*force[0]+arms[1][d]*force[1]);
      return Math.hypot(...moment)/(force[0]+force[1]);
    },.5);
  },
  "heat-engine-principle"(r,p,c,[lo,hi,tol]){
    assert.equal(tol,2);
    // P/Pmax = cos²((phase - peak)/2). A phase can cross zero.
    const pressure=readings(c);
    return ([i,j])=>pressure.every((P,k)=>{
      const event=10*i*D+(k?2:-2)*Math.acos(Math.sqrt(P/(36+j)));
      const error=event-[lo,hi][k]*D;
      return near(Math.atan2(Math.sin(error),Math.cos(error))/D,0,2);
    });
  },
  "density-lab"(r,p,c,[w,h,t,goal,dm,pivot,dx]){
    assert.deepEqual([w,h,t,dm,dx],[6,8,1,.8,.015]);
    const [a,b]=readings(c);
    return ([i,j])=>{
      const width=(i+2)/4,height=(j+2)/4,area=.5*width*height;
      const mass=48*(a+b)-area*(r===1?a:b);
      const vertices=r===1?[0,0,width]:[12,12,12-width];
      const lever=vertices.reduce((total,x)=>total+(x-pivot),0)/3;
      const torque=(3-pivot)*48*a+(9-pivot)*48*b-lever*area*(r===1?a:b);
      return near(mass,goal,.8)&&near(torque/mass,0,.015);
    };
  },
  "brownian-diffusion"(r,p,c,[N,A,B,tol]){
    assert.deepEqual([N,tol],[1000,3]);
    const deviations=readings(c);
    return ([i,j])=>deviations.every((sigma,k)=>{
      // Integrate the radial Gaussian over the open annular sector.
      const inside=r=>-Math.expm1(-.5*(r/sigma)**2);
      const expected=1000*(inside(5)-inside((5+2*i)/10))*(j+3)/36;
      return near(expected,[A,B][k],3);
    });
  },
  "standing-wave"(r,p,c,[zero,step,A,B,tol]){
    assert.deepEqual([zero,step,tol],[0,[.8,1.1,1.4][r],2]);
    const frequencies=readings(c);
    return ([i,j])=>i!==j&&frequencies.every((f,k)=>{
      const phase=pi*f*step/1000;
      return near(100*Math.cos(phase*(i+j))*Math.cos(phase*(i-j)),[A,B][k],2);
    });
  },
  "reflection-boundary"(r,p,c,[length,right,dt,goal,dx]){
    assert.deepEqual([length,right,dt,dx],[1,[45,65,50][r],.5,.08]);
    const [a,b]=readings(c);
    return ([i,j])=>{
      const left=[20,26,35,40,50,60,70,80][i],x=.05+.01*j;
      const R=(1/left-1/right)/(1/left+1/right);
      return near(x/left,(1-x)/right,.0005)&&near(a*(1+R)+b*(1-R),goal,.08);
    };
  },
  "sound-vacuum"(r,p,c,[total,remaining,tol]){
    assert.equal(tol,.15);
    // Reconstruct each support reading from the displayed total and
    // original absolute pressure at the stated 1 division per kPa.
    const air=c.rows.map(q=>[20,5,0,12][q.k]);
    const solid=readings(c).map((q,k)=>q-air[k]);
    return a=>{
      const projections=a.map(i=>.5+.5*Math.cos(6*i*D));
      const gas=air[0]*projections[0]+air[1]*projections[1];
      const base=solid[0]*(1-projections[0])+solid[1]*(1-projections[1]);
      return expected([base+gas,base],[total,remaining],.15);
    };
  },
  dispersion(r,p,c,[high,low,tol]){
    assert.deepEqual([high,low,tol],[95,5,1]);
    const wavelength=c.rows.map(q=>[.45,.65,.55,.6][q.k]*Math.sin(+q.values[0]*D)/Math.sin(pi/4));
    return best(p,([i,j])=>{
      const t=[(70+i)/100,(620+6*i+12*j)/1000];
      const valid=t.every((thickness,k)=>{
        const intensity=50*(1+Math.cos(4*pi*thickness/wavelength[k]));
        return near(intensity,[[100,0],[100,100],[0,100]][r][k],5);
      });
      return valid?Math.hypot(25-i,16-j):Infinity;
    },1);
  },
  "rgb-color-mixing"(r,p,c,[A,B,tol]){
    const [dark,bright]=readings(c);
    assert.equal(tol,+((bright-dark)*.03).toFixed(3));
    return ([i,j])=>[A,B].every((goal,k)=>{
      const q=(25+2.5*i)/100+(k?.4:-.4)*Math.tan((j-15)*2*D);
      assert(q>=0&&q<=1);
      return near(dark*(1-q)+bright*q,goal,tol);
    });
  },
  "lens-focal-measurement"(r,p,c,[input,length,center,dc,radius,dr]){
    assert.deepEqual([input,length,dc,dr],[2,40,.12,.1]);
    const [f,g]=readings(c);
    return ([i,j])=>{
      // Propagation matrix: separate the decentring term from the
      // on-axis transfer coefficient for a collimated input.
      const d=6+i*.5,H=(j-5)/2;
      const coefficient=1-40/f-(40-d)*(1-d/f)/g;
      return expected([(40-d)*H/g,Math.abs(2*coefficient)],[center,radius],[.12,.1]);
    };
  }
};
const numberTokens=s=>s.replaceAll("−","-").match(/[+-]?\d+(?:\.\d+)?/g).map(Number);
const jobs=Object.keys(independent);
assert.equal(jobs.length,11);
assert.deepEqual([...C.jobs.keys()].sort(),jobs.slice().sort());
let cases=0,pairs=0,settings=0,solutions=0,gestures=0,pitch=Infinity,worstRate=0;
let eighthWins=0,eighths=0,taps=0,changed=0,tapWins=0,worstTap=0;
const sampled=new Map();
function tapsOnBoard(id,p,start){
  const gs=B.grips(p,start);
  const key=id+":"+JSON.stringify(gs.map(g=>[g.x,g.y,g.indices,g.points]));
  if(!sampled.has(key)){
    const moves=[];
    // Sample the centre of each 10 x 10 board cell at phone scale.
    // A two-port gesture cannot be completed with a single tap.
    for(let y=5;y<240;y+=10)for(let x=5;x<480;x+=10){
      const pos=[x,y],g=B.hit(gs,pos,.535)?.grip;
      if(!g||g.targets)continue;
      const a=B.apply(p,start,g,pos);
      if(!B.same(a,start))moves.push(a);
    }
    sampled.set(key,moves);
  }
  const moves=sampled.get(key),moved=moves.length;
  let wins=0;
  for(const a of moves)if(p.judge(a).ok)wins++;
  taps+=48*24;changed+=moved;tapWins+=wins;worstTap=Math.max(worstTap,wins/(moved||1));
  return " t"+wins+"/"+moved;
}
const draw=(plan,a,t)=>{
  const before=strokes;
  plan.draw(a.slice(),t);assert(strokes>before+5);drawings++;
};
// Match hardware paths rather than fabricating direct state assignments.
// Matched ports accept a drag from a source to one of its targets.
function action(B,p,a,goal){
  const handles=B.grips(p,a);
  let best,score=a.filter((u,k)=>u===goal[k]).length;
  for(const g of handles){
    const [i,j]=g.indices;
    const candidates=g.targets||[g.tap?[g.x,g.y]:g.type==="rail"?g.points[goal[i]]:g.points.find(q=>q[2]===goal[i]&&q[3]===goal[j])];
    for(const dst of candidates){
      const t=dst.slice(0,2),next=B.apply(p,a,g,t),n=next.filter((u,k)=>u===goal[k]).length;
      if(n>score){best={g,t,next};score=n}
    }
  }
  return best;
}
function use(p,goal){
  let a=B.start(p);
  for(let k=0;k<8&&!B.same(a,goal);k++){
    const op=action(B,p,a,goal);assert(op,"unreachable answer "+JSON.stringify(goal));
    const {g,t,next}=op;
    const grips=B.grips(p,a);
    for(const scale of [.535,.59,.75,1]){
      // A WebKit mouse event supplies an integer cell. Match the
      // centre correction and exact-origin branch of inquiry-view.
      const cell=v=>(Math.floor(v*scale)+.5)/scale;
      const from=[cell(g.x),cell(g.y)],end=t.map(cell);
      assert.equal(B.hit(grips,from,scale).grip.index,g.index);
      assert(scale*Math.hypot(from[0]-g.x,from[1]-g.y)<=.8);
      if(g.targets)assert(B.hit(grips,end,scale)?.grip.targets);
      assert.deepEqual(B.apply(p,a,g,end),next,"cell "+JSON.stringify({scale,from,end,next}));
    }
    assert(B.valid(p,next));a=next;gestures++;
  }
  assert.deepEqual(a,goal);
}
function hands(p){
  const gs=B.grips(p,B.start(p)),axes=new Set();
  for(const g of gs){
    g.indices.forEach(i=>axes.add(i));point([g.x,g.y]);
    if(!g.points)continue;
    const [i,j]=g.indices,rows=new Map();
    for(const [n,[x,y,a=n,b=-1]] of g.points.entries()){
      assert(x>=14&&x<=466&&y>=14&&y<=226,"outlying handle "+x+", "+y);
      assert(a>=0&&a<=p.axes[i].last);
      if(g.type==="pad")assert(b>=0&&b<=p.axes[j].last);
      for(const [u,v] of [[a-1,b],[a,b-1]]){
        const before=rows.get(u+","+v);
        if(before)pitch=Math.min(pitch,Math.hypot(x-before[0],y-before[1]));
      }
      rows.set(a+","+b,[x,y]);
    }
    assert.equal(rows.size,(p.axes[i].last+1)*(g.type==="pad"?p.axes[j].last+1:1));
  }
  assert.equal(axes.size,p.axes.length);
}
// Check physically meaningful details of the drawings independently too.
// The tests examine the plotted traces, swatches and contact points, not
// just the numeric pass/fail result or the finite size of each drawing.
function inspect(id,p,c,a,t){
  const calls={};
  recording=calls;
  draw(p,a,t);
  recording=null;
  const [i,j]=a,[u,v]=readings(c),r=c.round;
  const {L=[],P=[],C=[],R=[],W=[]}=calls;
  const close=(x,y)=>assert(near(x,y,1e-5),id+" plot "+x+" != "+y);
  if(id==="torsion-pendulum"){
    const curves=P.map(line=>line[0]).filter(points=>points.length>100);
    assert.equal(curves.length,2);
    for(const [k,curve] of curves.entries()){
      for(const [x,y] of [curve[0],curve[67],curve.at(-1)]){
        const time=.1+(x-209)/161,angle=(110-y)/1.54,T=[u,v][k];
        close(angle,(k?3*i-45:30)*Math.cos(2*pi*time/T));
      }
    }
  }else if(id==="gas"){
    const [outer,inner]=B.grips(p,a);
    const pressure=[[120,180],[180,130],[140,210]][r];
    const fraction=(u/pressure[0])/(u/pressure[0]+v/pressure[1]);
    const [x,y]=C.find(q=>q[2]===5&&q[3]===K.art.tools.blue);
    close(x,inner.x+fraction*(outer.x-inner.x));
    close(y,inner.y+fraction*(outer.y-inner.y));
  }else if(id==="heat-engine-principle"){
    const trace=P.find(tr=>tr[0].length>90)[0];
    for(const [x,y] of [trace[0],trace[24],trace[48],trace[72],trace.at(-1)]){
      const angle=(x-250)*2*pi/210;
      close((138-y)/2.4,(36+j)*Math.cos(angle/2-i*5*D)**2);
    }
    assert([u,v].every(h=>L.some(q=>q[6]&&near((138-q[1])/2.4,h))));
  }else if(id==="density-lab"){
    const filled=P.find(line=>line[3]===K.art.tools.bg)[0];
    const cutArea=Math.abs((filled[0][0]-filled[1][0])*(filled[1][1]-filled[2][1]))/(2*24*22.5);
    close(cutArea,(i+2)*(j+2)/32);
    const x=C.find(q=>q[2]===6)[0];
    const removed=cutArea*(r===1?u:v);
    const centroid=filled.reduce((total,q)=>total+(q[0]-31)/24,0)/3;
    close((x-31)/24,(144*u+432*v-removed*centroid)/(48*(u+v)-removed));
  }else if(id==="brownian-diffusion"){
    const points=P.find(q=>q[4]===true)[0];
    const radius=q=>Math.hypot(q[0]-120,q[1]-120)/19;
    close(radius(points[0]),5);close(radius(points.at(-1)),.5+.2*i);
    const edge=points[points.length/2-1];
    close(edge[0]-120,95*Math.cos((30+10*j)*D));
    close(edge[1]-120,-95*Math.sin((30+10*j)*D));
  }else if(id==="standing-wave"){
    assert.equal(B.grips(p,a).filter(g=>g.targets?.length===15).length,16);
    const step=[.8,1.1,1.4][r]/1000;
    for(const [k,f] of [u,v].entries()){
      const curve=P[k][0];
      const mid=71+k*111-37.5*Math.cos(pi*f*(i+j)*step)*Math.cos(pi*f*(i-j)*step);
      assert(C.some(q=>near(q[2],4.4)&&near(q[0],249+(i+j)*6.8)&&near(q[1],mid)));
      for(const h of [i,j]){
        const y=71+k*111-37.5*Math.cos(2*pi*f*h*step);
        assert(C.some(q=>near(q[1],y)&&near(q[0],249+h*13.6)));
        close(curve[8*h][1],y);
      }
    }
  }else if(id==="reflection-boundary"){
    // A physical splice cannot have two simultaneous heights.
    const [left,right]=P.map(q=>q[0]);
    const A=left.at(-1),B=right[0];
    close(A[0],B[0]);close(A[1],B[1]);
    const vl=[20,26,35,40,50,60,70,80][i],vr=[45,65,50][r];
    const tl=10*(j+5)/vl,tr=10*(95-j)/vr;
    const envelope=z=>Math.max(0,1-Math.abs(z-Math.min(tl,tr)*t)/1.5);
    const h=2*(u*envelope(tl)/vl+v*envelope(tr)/vr)/(1/vl+1/vr);
    close((139-A[1])/4.5,h);
  }else if(id==="sound-vacuum"){
    const labels=W.filter(q=>q[2].startsWith("↕")).map(q=>Number(q[2].slice(1)));
    assert.deepEqual(labels,c.rows.map(q=>q.ys[0]-[20,5,0,12][q.k]));
  }else if(id==="dispersion"){
    // All plotted bright and dark fringe endpoints must have integral
    // and half-integral order, respectively.
    for(const [k,row] of c.rows.entries()){
      const lambda=[.45,.65,.55,.60][row.k],n=Math.SQRT1_2/Math.sin(row.ys[0]*D);
      const lines=L.filter(q=>q[4]===(k?K.art.tools.mint:K.art.tools.blue)&&q[0]<311);
      assert(lines.length>=3);
      for(const [x,y,X,Y,,,dashed] of lines){
        for(const [px,py] of [[x,y],[X,Y]]){
          const a=(px-25)/5.6,b=(211-py)/5.6;
          const order=2*n*(k?.62+.006*a+.012*b:.7+.01*a)/lambda;
          close(order,Math.round(order-(dashed?.5:0))+(dashed?.5:0));
        }
      }
    }
  }else if(id==="rgb-color-mixing"){
    const linear=q=>q<=.04045?q/12.92:((q+.055)/1.055)**2.4;
    for(const [k,color] of [R[0][4],P[0][3]].entries()){
      const [red,green,blue]=color.match(/\d+/g).map(n=>linear(n/255));
      assert(near(21.26*red+71.52*green+7.22*blue,[u,v][k],.35));
    }
  }else if(id==="lens-focal-measurement"){
    const endpoints=C.filter(q=>q[2]===3.8).map(q=>(120-q[1])/7.5);
    assert.equal(endpoints.length,3);
    const d=6+i*.5,H=(j-5)/2;
    for(const [k,y] of [-2,0,2].entries()){
      close(endpoints[k],H*(40-d)/v+y*(1-40/u-(40-d)*(1-d/u)/v));
    }
  }
}
function run(id,m,r,keys){
  cases++;
  const v=r%K.variants(m);
  const s=C.begin(m,K.fresh(m,v),r);
  s.rows=keys.slice().reverse();
  s.cursor=keys[0];
  assert.equal(K.calibration(m,s),"won");
  assert.equal(K.grade(m,s),"apply");
  assert(C.certify(m,s));
  const task=C.open(m,s),p=task.plan,c=task.c;
  assert.equal(c.sample,null);assert.equal(c.anchor,null);
  assert.deepEqual(c.rows.map(q=>q.k),keys);
  assert.deepEqual(p.keys,keys);assert.deepEqual(s.evidence,keys);
  assert(readings(c)[0]<readings(c)[1]);
  for(const q of c.rows){
    assert.deepEqual(q.ys,K.read(m,v,q.k).values.map(Number));
  }
  const start=B.start(p);
  assert.deepEqual(s.answer,start);assert.equal(K.grade(m,s),"apply");
  [task.title,p.ask,p.hint].forEach(okText);
  for(const axis of p.axes){
    okText(axis.name);
    const labels=range(axis.last+1).map(i=>axis.label(i));
    labels.forEach(okText);assert.equal(new Set(labels).size,labels.length);
  }
  const evaluate=independent[id](r,p,c,numberTokens(p.ask));
  assert(B.valid(p,p.example));hands(p);
  // Insertion of intermediate observations must not change the endpoints
  // or the task, nor may the legacy prediction variant change them.
  const [lo,hi]=readings(c);
  const rows=range(K.count(m)).filter(k=>{
    const q=Number(K.read(m,v,k).values[0]);
    return lo<=q&&q<=hi;
  });
  const extra=C.open(m,{...s,v:(v+1)%K.variants(m),rows});
  assert.deepEqual(extra.plan.keys,keys);
  const forbidden={...c};
  Object.defineProperty(forbidden,"variant",{get(){throw Error("inquiry must not use variant")}});
  for(const plan of [extra.plan,C.jobs.get(id).make(forbidden)]){
    assert.deepEqual(plan.example,p.example);assert.equal(plan.ask,p.ask);
    assert.equal(plan.live(plan.example),p.live(p.example));
  }
  let count=0,won=0,nearest=Infinity;
  const eighthSets=p.axes.map(axis=>new Set(range(9).map(i=>Math.round(axis.last*i/8))));
  states(p,a=>{
    const b=a.slice(),j=p.judge(b),prediction=evaluate(a);
    okText(p.live(b));okText(j.note);
    assert.deepEqual(b,a);
    assert.equal(j.ok,prediction,"physical disagreement "+JSON.stringify(a)+" "+j.note);
    const eighth=a.every((q,i)=>eighthSets[i].has(q));
    if(eighth)eighths++;
    count++;
    if(j.ok){
      won++;if(eighth)eighthWins++;
      const d=a.reduce((sum,w,i)=>sum+Math.abs(w-start[i]),0);
      nearest=Math.min(nearest,d);assert(d>1,"default/one-step solution");
      use(p,a);
    }
    if(sweep)draw(p,a,.63);
  });
  assert(won>0&&won<count);
  assert(p.judge(p.example).ok);
  for(const a of [start,p.example,p.axes.map(q=>q.last),p.axes.map(()=>0)])for(const t of [0,.5,1])inspect(id,p,c,a,t);
  s.answer=p.example.slice();s.done=true;
  assert.equal(K.grade(m,s),"won");
  const old=K.restore(m,JSON.parse(JSON.stringify(s)));
  assert(old.done);assert.equal(K.grade(m,old),"won");
  assert(!K.restore(m,{...s,evidence:keys.slice().reverse()}).done);
  assert(!K.restore(m,{...s,certified:false}).done);
  assert(!K.restore(m,{...s,answer:start}).done);
  settings+=count;solutions+=won;worstRate=Math.max(worstRate,won/count);
  return {start,ask:p.ask,example:p.example,text:[won+"/"+count,"d"+nearest].join(" ")+(risk?tapsOnBoard(id,p,start):"")};
}
const prompts=new Set();
let teachers=0;
for(const id of jobs){
  const m=K.cases.get(id);assert(m&&m.kind==="S");
  const {brief}=C.jobs.get(id);
  okText(brief);prompts.add(brief);
  const record=[],different=range(3).map(()=>new Set());
  const sorted=range(K.count(m)).sort((a,b)=>+K.read(m,0,a).values[0]-K.read(m,0,b).values[0]);
  const lo=sorted[0],hi=sorted.at(-1),mid=range(K.count(m)).find(k=>k!==lo&&k!==hi);
  for(let r=0;r<3;r++){
    const demo=C.demo(m,r),task=C.open(m,demo);
    assert.deepEqual(demo.rows,[[lo,hi],[mid,lo],[hi,mid]][r]);
    assert.equal(demo.v,r%K.variants(m));
    assert.deepEqual(demo.answer,B.start(task.plan));
    assert.equal(K.grade(m,demo),"apply");
    assert.equal(task.plan.judge(demo.answer).ok,false);teachers++;
  }
  for(let i=0;i<sorted.length;i++){
    const s=C.begin(m,K.fresh(m,0),0);
    for(const rows of [[],[sorted[i]],[sorted[i],sorted[i]]]){
      assert.equal(C.open(m,{...s,rows}),null);
    }
    for(let j=i+1;j<sorted.length;j++){
      const keys=[sorted[i],sorted[j]];
      pairs++;
      const unique=new Set(),spoken=new Set();
      for(let round=0;round<3;round++){
        try{
          const result=run(id,m,round,keys);
          record.push(result.text);unique.add(result.example.join(","));spoken.add(result.ask);
          different[round].add(result.example.join(","));
        }catch(e){console.error(id,keys,round);throw e}
      }
      assert.equal(unique.size,3,"distinct examples "+id);
      assert.equal(spoken.size,3,"distinct spoken conditions "+id);
    }
  }
  for(const examples of different)assert(examples.size>1,"same answer across measured pairs "+id);
  if(table)console.log(id.padEnd(26),"choices",different.map(v=>v.size).join("/"),record.join("   "));
}
assert.equal(prompts.size,11);assert.equal(pairs,74);assert.equal(cases,222);assert.equal(teachers,33);
assert(pitch>=3.7-1e-8,"spacing "+pitch);assert(minFont>=16);
console.log("PASS projection-wave",JSON.stringify({ids:jobs.length,pairs,cases,teachers,settings,solutions,
  worstRate:+worstRate.toFixed(5),eighths,eighthWins,drawings,strokes,minFont,pitch:+pitch.toFixed(3),gestures,
  ...(risk?{taps,changed,tapWins,worstTap:+worstTap.toFixed(6)}:{})}));
