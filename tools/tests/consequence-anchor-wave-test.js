/* node tools/tests/consequence-anchor-wave-test.js [--table] [--sweep] [--risk]
 * The expected answers come from a second physical calculation for each
 * application, independent of the plan's example, feedback or rendering.
 * Use the calibrated site engine, including recovery and teacher examples. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),shared=path.resolve(process.env.ANCHOR_SHARED||root);
const sweep=process.argv.includes("--sweep"),table=process.argv.includes("--table");
const risk=process.argv.includes("--risk");
const drawing=process.argv.find(v=>v.startsWith("--source="))?.slice(9);
const w={};
function load(name){
  const base=["engine","consequence","inquiry"].includes(name)?shared:root;
  const file=name==="anchor-wave"&&drawing?drawing:path.join(base,"js/missions/"+name+".js");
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
load("anchor-wave");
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
  "shm-energy"(r,p,c,[mass,energy,,force,,g]){
    // SI throughout. A cart stays in contact if the top speed squared
    // is at least gR. Use the reaction from radial force balance.
    const initial=c.anchor.ys[0]*2/mass;
    return ([i,j])=>{
      const R=.01*(4+i),cos=Math.cos((15+3*j)*D),v2=initial-2*g*R*(1-cos);
      return initial>=5*g*R-1e-9&&near(mass*v2/2,energy,4)&&near(mass*(v2/R+g*cos)/1000,force,.04);
    };
  },
  "coupled-oscillators"(r,p,c,[amplitude,delay,a,b]){
    const [exchange,f2]=c.anchor.ys,beat=pi/(2*exchange),w=2*pi*f2-beat;
    // Product form of the beat, including sign at the terminals.
    return ([i,j])=>[j/20,j/20+delay].every((t,k)=>{
      const shape=i<2?Math.cos(w*t)*Math.cos(beat*t):Math.sin(w*t)*Math.sin(beat*t);
      return near((i%2?-1:1)*amplitude*shape,k?b:a,.08);
    });
  },
  buoyancy(r,p,c,[x,y]){
    const {x:n,z:weights,ys:[load,h]}=c.anchor;
    assert.equal(load,n*5);
    const frame=8+2*weights;
    assert(near(frame+load,2.5*h));
    return ([i,j])=>{
      const Mx=load*(i-20)+frame*x,My=load*(j-15)+frame*y;
      // Each centimetre of immersion displaces 2.5/3 kg.
      const top=My*3/(45*2.5);
      const left=(-top-Mx*3/(24*2.5))/2;
      return [left,-left-top,top].every(z=>near(z,0,.8));
    };
  },
  "gas-laws"(r,p,c,[K,a,b]){
    const {x:V,z:T,ys:[P]}=c.anchor,vol=[1,2,3,4,5,6,8,10];
    return ([i,j])=>{
      const step1=P/(1+vol[i]/V);
      const step2=step1*(K/T)/(1+vol[j]/(V+vol[i]));
      return i!==j&&near(step1,a,.8)&&near(step2,b,.8);
    };
  },
  "phase-change"(r,p,c,[size,N,E,S,W,t,u]){
    const m=c.anchor.ys[0],dirs=[[0,1],[1,2],[3,0]][r];
    return ([i,j])=>{
      const x=6+3*i,y=6+3*j,heights=[size-y,size-x,y,x];
      const areas=heights.map(h=>h*size/2);
      const times=dirs.map(n=>334*m*areas[n]/(size**2*[N,E,S,W][n]));
      return expected(times,[t,u],.8);
    };
  },
  "heat-transfer"(r,p,c){
    const {x,z}=c.anchor;
    const map=[
      "0100002102120112020200102","0002000101020210022001011","0000101001001001000210220"
    ][r];
    const A=[x+z,x,z],arm=[[1,0],[0,1],[-1,0],[0,-1]];
    return optimum(p,([i,j,k])=>{
      const [u,v]=arm[k];
      const patch=[[i,j,2],[i+u,j+v,1],[i+2*u,j+2*v,1],[i-v,j+u,.5]];
      if(patch.some(([a,b])=>a<0||a>4||b<0||b>4))return -Infinity;
      const R=Array.from(map,n=>A[Number(n)]);
      for(const [a,b,d] of patch)R[5*b+a]+=d;
      return -R.reduce((total,h)=>total+240/(25*h),0);
    });
  },
  "viscosity-reynolds"(r,p,c,[Re,Q,,v]){
    assert.equal(Re,c.anchor.ys[1]);assert(Re<2300);
    return ([i,j])=>{
      const a=.04*(i+1),b=.04*(13+j);
      // Area weighting over a parabolic profile. Use measured total
      // flow, whose display is rounded separately from velocity.
      const scale=2-a*a-b*b;
      return near(c.anchor.x*scale,v,.035)&&near(c.anchor.ys[0]*(b*b-a*a)*scale,Q,.015);
    };
  },
  "continuity-hydraulic"(r,p,c,[F,,h]){
    const [push,s]=c.anchor.ys;
    return ([i,j])=>{
      const L=7+.25*i,first=(30+2*j)*D,last=Math.acos(Math.cos(first)-s/L);
      return near(push*Math.tan(last),F,35)&&near(L*(Math.sin(last)-Math.sin(first)),h,.03);
    };
  },
  "calorimetry-mixing"(r,p,c,[hot,cold,T,,watts]){
    assert.equal(hot,c.anchor.z);assert.equal(cold,c.anchor.ys[0]);
    return ([i,j])=>{
      const length=4.5+j/2,diff=16.25*Math.sin((2*i-14)*D);
      const left=(length-diff)/2,right=(length+diff)/2;
      const P=(hot-cold)/(1/(.8*left)+1/(.8*right));
      return near(P,watts,.4)&&near(P/(.8*right)+cold,T,.2);
    };
  },
  "heat-conduction"(r,p,c,[hot,cold,width,,watts]){
    const left=hot-c.anchor.ys[0]*c.anchor.x/4;
    return ([i,j])=>{
      const x=i/2-5,y=1+j/2;
      const R1=.25*Math.hypot(x,y),R2=.25*Math.hypot(width-x,y);
      const W=(hot-cold)/(R1+R2);
      return near(W,watts,.27)&&near(cold+W*R2,left,1.1);
    };
  },
  "four-stroke-engine"(r,p,c,[moment,mass,,rise]){
    const {x:rpm,ys:[power,frequency]}=c.anchor;
    const surplus=.75*power*1000/frequency,w=rpm*pi/30;
    return optimum(p,([i,j])=>{
      const d=6+i,J=.015+2*mass*(d/100)**2;
      const gain=.5*J*((w*(1+rise/100))**2-w*w);
      return near(2*mass*d*Math.cos((15+2.5*j)*D),moment,.35)&&gain>=surplus-1e-8?-d:-Infinity;
    });
  },
  superposition(r,p,c,[lambda,,a,b]){
    const {x:other,z:phase}=c.anchor;
    return ([i,j])=>[-1,1].every((dir,k)=>{
      const x=5+i/2+dir*3*Math.cos((20+5*j)*D),angle=2*pi*x/lambda;
      const ph=phase*D+angle;
      const A=Math.hypot(5*Math.cos(angle)+other*Math.cos(ph),other*Math.sin(ph)-5*Math.sin(angle));
      return near(A,k?b:a,.16);
    });
  },
  "sound-intensity"(r,p,c,[a,d,b,e,left,right]){
    const {z:distance,ys:[base]}=c.anchor;
    return ([i,j])=>{
      const axis=(i-j)*D,n=1/Math.log2(1/Math.cos((10+i+j)*D));
      const source=10**(base/10)*distance**2,beam=2*source*(n+1);
      return [a,b].every((deg,k)=>{
        const power=beam*Math.cos(deg*D-axis)**n/(k?e:d)**2;
        return near(10*Math.log10(power),k?right:left,.35);
      });
    };
  },
  "string-wave-speed"(r,p,c,[length,delay,tolerance,energy]){
    const {z:tension,ys:[speed]}=c.anchor;
    return ([i,j])=>{
      const left=(20+i)/100,right=length-left,h=(3+j)/1000;
      const t=(left-right)*1000/speed;
      const e=1000*tension*.5*h*h*length/(left*right);
      return near(t,delay,tolerance)&&near(e,energy,energy*.04);
    };
  },
  "seismic-triangulation"(r,p,c,[distance,latency,deadline]){
    const {x,z}=c.anchor;
    const sites=[[-2,1],[1,0],[5,0],[8,2],[9,5],[7,8],[4,9],[0,8],[-3,6],[1,4],[4,3],[4,6]];
    const max=6*(distance/3-latency-deadline);
    const qualified=sites.map(([u,v])=>Math.hypot(u-x,v-z)<=max+1e-9);
    return optimum(p,([i,j])=>{
      if(!qualified[i]||!qualified[j]||i===j)return -Infinity;
      const [u,v]=sites[i],[s,t]=sites[j];
      return (u-s)**2+(v-t)**2;
    });
  },
  "noise-barrier"(r,p,c,[base,f,g,dB]){
    const loss=c.anchor.z;
    assert.equal(base,c.anchor.ys[0]);
    const score=([i,j])=>{
      const gain=10**((loss-9)/20)*Math.cos(2.5*j*D);
      return Math.max(...[f,g].map(freq=>{
        const angle=2*pi*freq*2*(5+i)/34000;
        return 20*Math.log10(Math.hypot(1+gain*Math.cos(angle),gain*Math.sin(angle)));
      }));
    };
    let low=Infinity;
    states(p,a=>{low=Math.min(low,score(a))});
    return a=>score(a)<=low+dB+1e-8;
  },
  lens(r,p,c,[half,A,B]){
    const {z:object,ys:[M,length]}=c.anchor;
    return optimum(p,([i,j])=>{
      const d=6+i,ratio=d/(length-object),low=j/2-12-half,high=low+2*half;
      const rays=y=>[-6,6].map(lens=>lens+ratio*(-M*y-lens));
      const [u,v]=rays(A),[s,t]=rays(B);
      if(u<low-1e-8||v>high+1e-8||s<high-1e-8&&t>low+1e-8)return -Infinity;
      return -d;
    });
  },
  "double-slit"(r,p,c,[position,red,blue,a,b]){
    const {x:gap,z:length,ys:[space]}=c.anchor;
    assert(near(space,red*length/gap/1000));
    return state=>{
      const left=state.reduce((t,n,k)=>t+(n===0?15*3**k:0),0);
      const right=position*gap/length*1000+state.reduce((t,n,k)=>t+(n===2?15*3**k:0),0);
      return [red,blue].every((w,n)=>near(50+50*Math.cos(2*pi*(right-left)/w),n?b:a,2));
    };
  },
  diffraction(r,p,c,[,,,a,b,d]){
    const [width,total]=c.anchor.ys;
    return ([i,j])=>[0,pi/2,1.5*pi].every((t,n)=>{
      const x=i*.5-6+(3+j*.5)*Math.sin(t);
      const z=2*pi*x/width;
      const field=total/100*(Math.abs(z)<1e-8?1:Math.sin(z)/z);
      return near(100*field*field,[a,b,d][n],1.5);
    });
  },
  "optical-instruments"(r,p,c,[diam,h,k1,k2]){
    const {z:eye,ys:[M,length]}=c.anchor;
    const exit=1/(1/eye-1/length),lo=h-diam/2,hi=h+diam/2;
    return optimum(p,([i,j])=>{
      const z=14+j/2,d=20+i,R=d/2/M;
      const centers=[k1,k2].map(s=>s*M*(z-exit));
      return Math.max(...centers)+R<=hi+1e-8&&Math.min(...centers)-R>=lo-1e-8?d:-Infinity;
    });
  },
  "shadow-pinhole"(r,p,c,[extra,a,b]){
    const {x:nearObject,z:paper}=c.anchor;
    return ([i,j])=>[nearObject,nearObject+extra].every((x,k)=>{
      const b0=6*(1+i),d=paper*b0/x-j;
      return near(d,k?b:a,.25);
    });
  },
  "lens-combination"(r,p,c,[,,,horizontal,vertical,diagonal]){
    const {x,z,ys:[power]}=c.anchor;
    assert(near(100/x+100/z,power));
    return ([i,j])=>{
      const theta=2*(5*i*D),half=(1+j/4)/2,mean=power+half;
      return expected([mean-half*Math.cos(theta),mean+half*Math.cos(theta),mean-half*Math.sin(theta)],
        [horizontal,vertical,diagonal],.07);
    };
  },
  "photometry-inverse-square"(r,p,c,[height,a,b]){
    const {x:H,z:I}=c.anchor;
    return ([i,j])=>[1,-1].every((sign,k)=>{
      const u=(5*j-35)*D,dx=1.5+.1*i+sign*.5*height*Math.sin(u),dy=H-sign*.5*height*Math.cos(u);
      const d=Math.hypot(dx,dy),cs=Math.cos(Math.atan2(dy,dx)-u);
      return near(I*Math.max(0,cs)/(d*d),k?b:a,1);
    });
  },
  "plane-mirror"(r,p,c,[top,base]){
    const {x:lower,z:length}=c.anchor;
    return ([i,j])=>[[80,178],[190,90]].every(([distance,eye],n)=>{
      const slope=(60+5*j-eye)/(distance+20+5*i);
      return near(eye+distance*slope,n?lower+base:lower+length-top,2);
    });
  }
};
// Ignore Japanese counters (e.g. "2 台") before reading physical targets.
const numberTokens=s=>s.replace(/(?<![.\d])[1-4] *(?=[台本枚個点])/g,"").replaceAll("−","-").match(/[+-]?\d+(?:\.\d+)?/g).map(Number);
const jobs=Object.keys(independent);
assert.equal(jobs.length,24);
assert.deepEqual([...C.jobs.keys()].sort(),jobs.slice().sort());
let cases=0,anchors=0,settings=0,solutions=0,gestures=0,pitch=Infinity,worstRate=0;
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
function run(id,m,r,v,k,first){
  cases++;
  const keys=[k?0:1,k];
  const s=C.begin(m,K.fresh(m,v),r);
  s.rows=keys.slice();s.cursor=k;
  assert.equal(K.calibration(m,s),"won");
  assert.equal(K.grade(m,s),"apply");
  assert(C.certify(m,s));
  const task=C.open(m,s),p=task.plan,c=task.c;
  assert.equal(c.sample,null);assert.equal(c.anchor,c.rows[1]);assert.equal(c.anchor.k,k);
  assert.deepEqual(c.anchor.ys,K.read(m,v,k).values.map(Number));
  assert.deepEqual(c.rows.map(q=>q.k),keys);
  assert.deepEqual(p.keys,keys);assert.deepEqual(s.evidence,keys);
  const start=B.start(p);
  assert.deepEqual(s.answer,start);assert.equal(K.grade(m,s),"apply");
  if(first){
    const demo=C.demo(m,r,v);
    assert.deepEqual(demo.answer,start);assert.deepEqual(demo.evidence,keys);
    assert.equal(K.grade(m,demo),"apply");
  }
  [task.title,p.ask,p.hint].forEach(okText);
  for(const axis of p.axes){
    okText(axis.name);
    const labels=range(axis.last+1).map(i=>axis.label(i));
    labels.forEach(okText);assert.equal(new Set(labels).size,labels.length);
  }
  const evaluate=independent[id](r,p,c,numberTokens(p.ask));
  assert(B.valid(p,p.example));hands(p);
  const alternative=C.open(m,{...s,rows:range(K.count(m)).reverse()});
  assert.equal(alternative.c.anchor.k,k);
  assert.deepEqual(alternative.plan.example,p.example);assert.equal(alternative.plan.ask,p.ask);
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
  for(const a of [start,p.example,p.axes.map(q=>q.last),p.axes.map(()=>0)])for(const t of [0,.5,1])draw(p,a,t);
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
for(const id of jobs){
  const m=K.cases.get(id);assert(m&&["D","R"].includes(m.kind));
  const record=[];
  for(let v=0;v<K.variants(m);v++){
    let first=true;
    for(let k=0;k<K.count(m);k++){
      const s={v,rows:[k?0:1,k],pick:[],cursor:k,round:0};
      assert.equal(C.open(m,{...s,rows:[k]}),null);
      if(K.calibration(m,s)!=="won"){assert.equal(C.open(m,s),null);continue}
      anchors++;
      const unique=new Set(),spoken=new Set();
      for(let round=0;round<3;round++){
        try{
          const result=run(id,m,round,v,k,first);
          record.push(result.text);unique.add(result.example.join(","));spoken.add(result.ask);
        }catch(e){console.error(id,v,k,round);throw e}
      }
      first=false;
      assert.equal(unique.size,3,"distinct examples "+id);assert.equal(spoken.size,3,"distinct spoken conditions for "+id);
    }
    assert(!first,id+" has no possible setting for variant "+v);
  }
  if(table)console.log(id.padEnd(26),record.join("   "));
}
assert.equal(anchors,156);assert.equal(cases,468);
assert(pitch>=3.7-1e-8,"spacing "+pitch);assert(minFont>=16);
console.log("PASS anchor-wave",JSON.stringify({ids:jobs.length,anchors,cases,settings,solutions,
  worstRate:+worstRate.toFixed(5),eighths,eighthWins,drawings,strokes,minFont,pitch:+pitch.toFixed(3),gestures,
  ...(risk?{taps,changed,tapWins,worstTap:+worstTap.toFixed(6)}:{})}));
