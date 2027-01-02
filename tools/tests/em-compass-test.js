// The compass and the coil share a field scale. Read the actual arrows
// dispatched to the two renderers, including the head of each tapered rod.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(process.env.PL_ROOT||path.resolve(__dirname,"../.."),"js/missions");
const win={},arrows=[];
const load=name=>Function("window",fs.readFileSync(path.join(root,name+".js"),"utf8"))(win);
for(const f of ["engine","catalog","scene","studio"])load(f);
const {art,studio:S}=win.ProbeLab,{gold,blue,mint,A}=art.tools;
art.tools.A=(...args)=>{if(args[0]>=280)arrows.push(args);return A(...args);};
for(const f of ["em-studio","spatial","em-solids"])load(f);
const B=win.ProbeLab.spatial,lab=S.labs.get("compass-field");
const first=S.frame(lab,lab.initial);
const advance=(frame,cmd)=>S.frame(lab,S.act(frame,cmd));
const second=advance(advance(first,["pad",357,99]),["@next"]);
const move=(view,E,N)=>advance(view,["pad",357+18*E/5,117-18*N/5]);
const counts={ambient:0,coil:0,result:0,collinear:0,cancel:0,over:0};
const close=(x,y)=>assert(Math.abs(x-y)<1e-6,x+" ≠ "+y);
const roles=["ambient","coil","result"];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function verify(records,E,N,cx,cy,s){
  const starts=[[15,15],[0,0],[15,15]],want=[[15,15],[E,N],[15+E,15+N]];
  const drawn=[];
  for(const [i,role] of roles.entries()){
    const [dx,dy]=want[i],items=records.filter(q=>q.i===i);
    assert.equal(items.length,Number(!!(dx||dy)),role+" "+E+","+N);
    if(!items.length)continue;
    const {x,y,X,Y}=items[0];
    for(const t of [x-cx,X-cx,y-cy,Y-cy])assert(Math.abs(t)<=20*s+6);
    const d=[(X-x)/s,(y-Y)/s];
    close(d[0],dx);close(d[1],dy);
    // Dimension lines are translated perpendicularly when arrows coincide.
    const offset=[x-cx+s*starts[i][0],cy-y+s*starts[i][1]];
    close(dot(d,offset),0);
    if(E!==N)close(Math.hypot(...offset),0);
    for(const earlier of drawn)if(Math.abs(cross(earlier.d,d))<1e-6){
      const from=[x-earlier.x,earlier.y-y];
      const gap=Math.abs(cross(d,from))/Math.hypot(...d);
      if(i===2||dot(d,earlier.d)<0)assert(gap>5,role+" shares a shaft at "+E+","+N);
    }
    drawn.push({d,x,y});counts[role]++;
  }
}
for(const initial of [first,second])for(let E=-20;E<=20;E+=5)for(let N=-20;N<=20;N+=5){
  arrows.length=0;
  const frame=move(initial,E,N);
  const flat=arrows.map(([x,y,X,Y,c])=>({x,y,X,Y,i:[gold,blue,mint].indexOf(c)}));
  verify(flat,E,N,357,117,3.6);
  const scene=B.build(lab.id,frame),spatial=[];
  for(const [j,f] of scene.forms.entries()){
    if(f.kind!=="rod"||f.a[1]!==104||f.b[1]!==104||f.end!==0||f.a[0]<280)continue;
    const shaft=scene.forms[j-1];
    assert.equal(shaft.mat,f.mat);assert.deepEqual(shaft.b,f.a);
    spatial.push({x:shaft.a[0],y:shaft.a[2],X:f.b[0],Y:f.b[2],i:["sun","ray","mint"].indexOf(f.mat)});
  }
  verify(spatial,E,N,356,0,2.6);
  assert.equal(flat.length,spatial.length);
  if(E===N)counts.collinear++;
  if(E===-15&&N===-15){counts.cancel++;assert.match(frame.reading,/θ = –.*B = 0 μT/);}
  if(E===-20&&N===-20){counts.over++;assert.match(frame.reading,/-135°.*E -5 \/ N -5/);}
}
assert.deepEqual(counts,{ambient:324,coil:320,result:320,collinear:18,cancel:2,over:2});
console.log("Compass 81 positions × 2 stages × 2 views",counts);
