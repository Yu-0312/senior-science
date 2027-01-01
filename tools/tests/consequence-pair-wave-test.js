/* node tools/tests/consequence-pair-wave-test.js [--table] [--sweep] [--risk]
 * The expected answers come from a second physical calculation for each
 * application, independent of the plan's example, feedback or rendering.
 * Use the calibrated site engine, including recovery and teacher examples. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),shared=path.resolve(process.env.PAIR_SHARED||root);
const sweep=process.argv.includes("--sweep"),table=process.argv.includes("--table");
const risk=process.argv.includes("--risk");
const drawing=process.argv.find(v=>v.startsWith("--source="))?.slice(9);
const w={};
function load(name){
  const base=["engine","consequence","inquiry"].includes(name)?shared:root;
  const file=name==="pair-wave"&&drawing?drawing:path.join(base,"js/missions/"+name+".js");
  new Function("window",fs.readFileSync(file,"utf8"))(w);
}
["engine","catalog","wave","scene","inquiry","inquiry-view","consequence"].forEach(load);
const K=w.ProbeLab,B=K.inquiry,C=K.consequence;
const okText=x=>assert(typeof x==="string"&&x.trim()&&!/undefined|Infinity|NaN|\uFFFD/.test(x),String(x));
const point=([x,y])=>assert(x>=0&&x<=480&&y>=0&&y<=240,"drawing outside board "+x+"/"+y);
let drawings=0,strokes=0,minFont=Infinity;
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
    strokes++;
  };
}
load("pair-wave");
const pi=Math.PI,D=pi/180;
const near=(x,y,tolerance=0)=>Math.abs(x-y)<=tolerance+1e-8;
const expected=(x,y,t)=>x.every((a,k)=>near(a,y[k],Array.isArray(t)?t[k]:t));
const range=n=>Array.from({length:n},(_,i)=>i);
function states(p,visit,a=[]){
  if(a.length===p.axes.length)return visit(a);
  for(let i=0;i<=p.axes[a.length].last;i++)states(p,visit,[...a,i]);
}
// For optimisations, compute the optimum afresh over the legal settings.
// A score of -Infinity is infeasible. Equal alternatives are retained.
function optimum(plan,score,ratio=1){
  let max=-Infinity;
  states(plan,a=>{max=Math.max(max,score(a))});
  assert(Number.isFinite(max));
  return a=>score(a)>=ratio*max-1e-8;
}
const independent={
  pendulum(r){
    const t=[.62,.86,1.76][r],goal=[[-3,1.4],[1.4,-1.9],[-3,3.3]][r];
    return ([i,j])=>{
      const x=(i-20)*Math.cos(2*pi*t/1.269)/4,y=(j-20)*Math.cos(2*pi*t/1.904)/4;
      return (goal[0]-x)**2+(goal[1]-y)**2<=.15**2+1e-10;
    };
  },
  "damped-oscillation"(r){
    const wanted=[[72,97],[86,102],[18,50]][r];
    return ([i,j])=>{
      const dt=(2+j/2)/72;
      // Integrate piecewise in independent five-degree sectors.
      const q=[2,6].map(t=>{
        let previous=160,sum=0;
        for(let n=0;n*dt<t-1e-9;n++){
          const envelope=.72**Math.min(t,(n+1)*dt),left=160*envelope*envelope;
          if((n+i)%72<36)sum+=previous-left;
          previous=left;
        }
        return sum;
      });
      return expected(q,wanted,1.5);
    };
  },
  "resonance-phase-lag"(r){
    const phase=[0,45,135][r],zero=r===2?180:0;
    // Intersect continuous velocity half-cycles, then snap only inward.
    const starts=[2.1,2.2].map((f,k)=>(zero+[73.87,105.8][k]-phase)/(360*f));
    const l=Math.max(...starts),u=Math.min(starts[0]+.5/2.1,starts[1]+.5/2.2);
    const max=Math.floor(200*u)-Math.ceil(200*l);
    return ([i,j])=>i/200>=l&&j/200<=u&&j-i>=max-1;
  },
  "spring-measure-k"(r){
    const target=[[42.4,6.1],[71.9,20],[76.9,37.7]][r],k=.1*9.8/.04;
    return ([i,j])=>{
      const speed=Math.sqrt(k/.025)*(.03+j*.0025),angle=(15+3*i)*D;
      const vx=speed*Math.cos(angle),vy=speed*Math.sin(angle),ascent=vy/9.8;
      return expected([200*vx*ascent,50*vy*ascent],target,[2,1.5]);
    };
  },
  bernoulli(r){
    const target=[[2,5.83],[4.55,9.39],[3,5.09]][r];
    return ([i,j])=>{
      const h=.12+.02*i,A=(.25+.05*j)*1e-6;
      const q=[1000,-14000].map(p=>1e6*A*Math.sqrt(2*(10*h-p/1000)));
      return expected(q,target,.1);
    };
  },
  thermo1(r){
    const target=[[86.6,58.9],[133.1,30.7],[119.5,40.2]][r];
    return ([i,j])=>{
      const kg=.14+.002*i,C=2100*kg,melting=334000;
      const q=30000-C*(2+j),ice=kg-q/melting,liquid=(70000-ice*melting)/(4200*kg);
      assert(ice>0&&ice<kg&&liquid>0&&liquid<100);
      return expected([1000*ice,liquid],target,[1,.8]);
    };
  },
  "thermal-expansion"(r){
    const [a,b,t]=[[12.5,17.5,2.4],[12.5,20,2.7],[25,30,1.2]][r];
    return ([i,j])=>{
      const x=40+2.5*i,d=150-x;
      const output=k=>d*Math.sin(Math.asin(.24*k/x))-.5*j;
      return expected([output(a),output(b)],[0,t],.18);
    };
  },
  "surface-tension"(r,p){
    const [volume,area]=[[235,10],[319,17.5],[443,22]][r];
    return optimum(p,([i,j])=>{
      const thin=.09*pi*i,wide=.81*pi*j;
      return !near(48.98*thin+16.33*wide,volume,1)||thin+wide>area?-Infinity:-i-j;
    });
  },
  "u-tube-manometer"(r,p){
    // Independent pressure heads using the calibrated pair's displayed precision.
    const pressure=[[680,-455],[442,-735],[816,-735]][r];
    return optimum(p,([i,j])=>{
      const h=30+2*j,B=1+i*.25;
      const valid=pressure.every(P=>{
        const delta=P>0?P*69.38/680:P*71.42/700;
        const volume=(4+B)*h,right=(volume+4*delta)/(4+B),left=right-delta;
        return Math.max(left,right)<=99+1e-8&&Math.min(left,right)>=1-1e-8;
      });
      return valid?h:-Infinity;
    });
  },
  "newton-cooling"(r){
    const targets=[[42.2,35.6],[34.4,38.7],[35.3,32.1]][r],k=-Math.log(.931);
    return ([i,j])=>{
      const rate=k*(4+j*.5),a=rate*(.1+i*.025),b=rate-a;
      return expected([22+23.74*Math.exp(-a),22+22.1*Math.exp(-b)],targets,.15);
    };
  },
  "wave-types"(r){
    const [phase,ramp]=[[-.4,-1],[-1.2,1.1],[-.9,-2]][r];
    return ([i,j])=>{
      const t0=i*.1,t1=2+j*.1;
      if(t0>=t1)return false;
      for(let n=0;n<=40;n++){
        const x=n/10,t=((4-x)*t0+x*t1)/4;
        if(!near(3*Math.sin(pi*(.5*x-t)),3*Math.sin(pi*(phase+ramp*x/4)),.4))return false;
      }
      return true;
    };
  },
  "resonance-tube"(r){
    // Sum and difference fix an unordered pair. The even mode must be open.
    const [a,b]=[[425,637.5],[1275,212.5],[2125,1062.5]][r];
    return ([i,j])=>a*(12+4*i)===25500&&b*(12+4*j)===25500;
  },
  "air-column-resonance"(r){
    const targets=[[24.17,73.82],[24.53,76.23],[26.51,81.46]][r];
    return ([i,j])=>{
      const speed=20*Math.sqrt(271+2*j),end=.6*(.5+.1*i);
      const quarter=100*speed/(4*340);
      return expected([quarter-end,3*quarter-end],targets,.08);
    };
  },
  "echo-ultrasound"(r){
    const times=[[2.43,3.22],[3.6,2.43],[2.28,2.28]][r];
    return ([i,j])=>times.every((t,k)=>{
      const radius=Math.sqrt((i-64*k)**2+j*j);
      return radius>=34&&near(radius,t*17,1.02);
    });
  },
  "string-harmonic-spectrum"(r,p){
    const [stop,pass]=[[6,3],[3,2],[6,4]][r];
    return optimum(p,([i,j])=>{
      const length=(4+j)/60,center=i/60+length/2;
      const mode=n=>Math.abs(200*Math.sin(pi*n*center)*Math.sin(pi*n*length/2)/(pi*n));
      return length+i/60>1+1e-8||mode(stop)>.5+1e-8?-Infinity:mode(pass);
    },.98);
  },
  "ripple-tank"(r,p){
    const [target,extra]=[[.6,.06],[.75,.05],[.90,.02]][r];
    return optimum(p,([i,j])=>{
      const cm=1+.1*i,t=.010+.005*j;
      const speed=cm/(t+extra);
      return near(20*t/cm,target,.015)&&speed>12+1e-8&&speed<20-1e-8?cm:-Infinity;
    });
  },
  snell(r){
    const target=[[15.9,1.06],[33.6,1.35],[38.1,.65]][r];
    return ([i,j])=>{
      const theta=(10+2*i)*D,A=(24+2*j)*D;
      // Trace a unit separation measured perpendicular to the incident wave.
      const x=Math.sin(theta)/1.5,inside=Math.asin(x);
      const y=1.5*(Math.sin(A)*Math.sqrt(1-x*x)-Math.cos(A)*x);
      if(Math.abs(y)>=1)return false;
      const turn=theta-A+Math.asin(y);
      const surface=1/Math.cos(theta),span=surface*Math.sqrt(1-x*x)/Math.cos(A-inside);
      return expected([turn/D,span*Math.sqrt(1-y*y)],target,[.75,.04]);
    };
  },
  mirror(r){
    const eye=[20,40,52][r],h=[5,-4,1][r],center=[0,1,-1][r];
    // Virtual image by the exact paraxial mirror equation, f = 15 cm.
    const rays=[11,11.5].flatMap(x=>{
      const q=1/(1/x-1/15);
      return [-1,1].map(tip=>h+eye*(q*(center+tip)/x-h)/(eye+q));
    });
    const lo=Math.floor(4*Math.min(...rays)),hi=Math.ceil(4*Math.max(...rays));
    return ([i,j])=>i-22<=lo&&j-22>=hi&&j-i<=hi-lo+1;
  },
  "lens-displacement"(r){
    const f2=[-6,-4,-3,-2,2,3,4,6];
    return ([i,j])=>{
      // Propagate two unit rays and compare the outgoing slopes.
      const out=(y,slope)=>{
        const q=slope-y/12,x=y+(5+i/4)*q;
        return q-x/f2[j];
      };
      return near(out(1,0),0)&&near(out(0,1),[3,-4,6][r]);
    };
  },
  grating(r,p){
    const delta=[225,150,135][r];
    return optimum(p,a=>{
      // Coherent power = self terms plus all pairwise cross terms.
      const power=[450,675].map(nm=>{
        let s=0;
        for(let i=0;i<6;i++)if(a[i]){
          s++;
          for(let j=0;j<i;j++)if(a[j])s+=2*Math.cos(2*pi*(i-j)*delta/nm);
        }
        return s;
      });
      const [b,d]=power;
      return near([d,b,d-b][r],0)?b+d:-Infinity;
    });
  },
  "critical-angle"(r){
    const target=[[45.1,57.4],[59.6,63.3],[39.6,42]][r];
    return ([i,j])=>[1.31,1.32].every((m,k)=>{
      const x=1.52*Math.sin((50+i)*D)/m;
      if(x<=1)return false;
      const depth=500/(2*pi*m*Math.sqrt(x*x-1));
      const field=Math.exp(-(10+5*j)/depth);
      return near(100*field*field,target[k],.8);
    });
  },
  "fizeau-light-speed"(r){
    const delay=Math.round(1e7*2*8633/3e8)/1e7,gap=[28.9,19.2,13.6][r];
    return ([i,j])=>{
      const omega=2/(.005+.0005*i),d=Math.tan(2*omega*delay);
      return near(1000*d,j,.8)&&near(2000*d/(1-d*d),j+gap,.8);
    };
  },
  "camera-exposure"(r,p,c){
    const settings=[[2,2],[4,8],[8,16],[2,4],[4,4],[8,8]];
    const cams=c.rows.map(q=>settings[q.k]).sort((x,y)=>x[1]-y[1]);
    const goal=[[.90,1.13],[.45,.79],[.29,.93]][r];
    return ([i,j])=>{
      const delay=cams[0][1]*i/20;
      return cams.every(([N,t],k)=>near(2*(.5+j/20)*Math.max(0,t-delay)/N**2,goal[k],.03));
    };
  },
  "fresnel-diffraction"(r,p){
    const L=[8,12,18][r],mm=[5,5.8,7][r];
    return optimum(p,([i,j])=>{
      const d=.0004+i*.00004,r=.00004+.00002*j,wavelength=5e-7;
      if(d<2*r-1e-11||d+2*r>2*Math.sqrt(.10*wavelength*L)+1e-10)return -Infinity;
      return near(1000*wavelength*L/d,mm,.14)?2*pi*1e6*r*r:-Infinity;
    });
  }
};
const jobs=Object.keys(independent);
assert.equal(jobs.length,24);
assert.deepEqual([...C.jobs.keys()].sort(),jobs.slice().sort());
let cases=0,pairs=0,settings=0,solutions=0,gestures=0,pitch=Infinity,worstRate=0;
let eighthWins=0,eighths=0,taps=0,changed=0,tapWins=0,worstTap=0;
function tapsOnBoard(p,start){
  const gs=B.grips(p,start);let moved=0,wins=0;
  // Sample one ordinary tap per 10 x 10 board cell at a phone projection.
  for(let y=5;y<240;y+=10)for(let x=5;x<480;x+=10){
    taps++;
    const pos=[x,y],g=B.hit(gs,pos,.535)?.grip;
    if(!g)continue;
    const a=B.apply(p,start,g,pos);
    if(B.same(a,start))continue;
    moved++;if(p.judge(a).ok)wins++;
  }
  changed+=moved;tapWins+=wins;worstTap=Math.max(worstTap,wins/(moved||1));
  return " t"+wins+"/"+moved;
}
const draw=(plan,a,t)=>{
  const before=strokes;
  plan.draw(a.slice(),t);assert(strokes>before+5);drawings++;
};
function use(p,goal){
  let a=B.start(p);
  for(let k=0;k<8&&!B.same(a,goal);k++){
    const all=B.grips(p,a);
    const g=all.find(q=>q.indices.some(i=>a[i]!==goal[i])&&
      (!q.tap||B.apply(p,a,q,[q.x,q.y])[q.indices[0]]===goal[q.indices[0]]));
    assert(g,"unreachable answer "+JSON.stringify(goal));
    const [i,j]=g.indices;
    const dest=g.tap?[g.x,g.y]:g.type==="rail"?g.points[goal[i]]:g.points.find(q=>q[2]===goal[i]&&q[3]===goal[j]);
    assert(dest);
    assert.equal(B.hit(all,[g.x,g.y],.53).grip.index,g.index);
    const next=B.apply(p,a,g,dest);
    assert(B.valid(p,next));
    assert(g.indices.every(i=>next[i]===goal[i]));
    a=next;gestures++;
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
function run(id,m,r,keys,index){
  cases++;
  const s=C.begin(m,K.fresh(m,0),r),pick=keys.slice().reverse();
  // Additional and reversed observations must not change the two chosen rows.
  s.rows=range(K.count(m)).reverse();s.cursor=keys[0];s.pick=pick;
  assert.equal(K.calibration(m,s),"won");assert.equal(K.grade(m,s),"apply");
  assert(C.certify(m,s));
  const task=C.open(m,s),p=task.plan,c=task.c;
  assert.equal(c.sample,null);assert.equal(c.anchor,null);
  assert.deepEqual(c.rows.map(q=>q.k),keys);
  assert.deepEqual(p.keys,keys);
  const start=B.start(p);
  if(id==="string-harmonic-spectrum")assert.equal(start[0]+(start[1]+4)/2,20,"film centred on the original probe");
  assert.deepEqual(s.answer,start);
  assert.deepEqual(s.evidence,keys);
  assert.equal(K.grade(m,s),"apply");
  if(!index){
    const demo=C.demo(m,r);
    assert.deepEqual(demo.answer,start);
    assert.deepEqual(demo.evidence,keys);
    assert.equal(K.grade(m,demo),"apply");
  }
  [task.title,p.ask,p.hint].forEach(okText);
  for(const axis of p.axes){
    okText(axis.name);
    const labels=range(axis.last+1).map(i=>axis.label(i));
    labels.forEach(okText);assert.equal(new Set(labels).size,labels.length);
  }
  const evaluate=independent[id](r,p,c);
  assert(B.valid(p,p.example));
  hands(p);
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
      const d=a.reduce((s,v,k)=>s+Math.abs(v-start[k]),0);
      nearest=Math.min(nearest,d);assert(d>1,"default/one-step solution");
    }
    if(sweep)draw(p,a,.63);
  });
  assert(won>0&&won<count);
  assert(p.judge(p.example).ok);
  use(p,p.example);
  for(const a of [start,p.example,p.axes.map(q=>q.last),p.axes.map(()=>0)])for(const t of [0,.5,1])draw(p,a,t);
  s.answer=p.example.slice();s.done=true;
  assert.equal(K.grade(m,s),"won");
  const old=K.restore(m,JSON.parse(JSON.stringify(s)));
  assert(old.done);assert.equal(K.grade(m,old),"won");
  assert(!K.restore(m,{...s,evidence:pick}).done);
  assert(!K.restore(m,{...s,certified:false}).done);
  assert(!K.restore(m,{...s,answer:start}).done);
  settings+=count;solutions+=won;worstRate=Math.max(worstRate,won/count);
  return {start,ask:p.ask,example:p.example,text:[won+"/"+count,"d"+nearest].join(" ")+(risk?tapsOnBoard(p,start):"")};
}
for(const id of jobs){
  const m=K.cases.get(id);assert(m&&["P","T"].includes(m.kind));
  const all=[];
  for(let i=0;i<K.count(m);i++)for(let j=i+1;j<K.count(m);j++){
    const s={v:0,rows:[i,j],pick:[i,j],cursor:i,round:0};
    if(K.calibration(m,s)==="won")all.push([i,j]);else assert.equal(C.open(m,s),null);
  }
  assert.equal(all.length,id==="camera-exposure"?2:1);
  const record=[];
  for(const [index,keys] of all.entries()){
    pairs++;
    const unique=new Set(),spoken=new Set();
    for(let round=0;round<3;round++){
      try{
        const result=run(id,m,round,keys,index);
        record.push(result.text);unique.add(result.example.join(","));spoken.add(result.ask);
      }catch(e){console.error(id,keys,round);throw e}
    }
    assert.equal(unique.size,3);assert.equal(spoken.size,3,"distinct spoken conditions for "+id);
  }
  if(table)console.log(id.padEnd(26),record.join("   "));
}
assert.equal(pairs,25);assert.equal(cases,75);
assert(pitch>=3.7-1e-8,"spacing "+pitch);assert(minFont>=16);
console.log("PASS pair-wave",JSON.stringify({ids:jobs.length,pairs,cases,settings,solutions,
  worstRate:+worstRate.toFixed(5),eighths,eighthWins,drawings,strokes,minFont,pitch:+pitch.toFixed(3),gestures,
  ...(risk?{taps,changed,tapWins,worstTap:+worstTap.toFixed(6)}:{})}));
