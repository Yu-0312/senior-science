// Run from the source root, no DOM or third-party modules.
// Physical invariants of the 4 studio and 2 application instruments.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function kernel(base=''){
 const document={createElementNS:(_,localName)=>({localName,
  getAttribute(k){return this[k]},setAttribute(k,v){this[k]=String(v)}})};
 const ctx=vm.createContext({window:{},document});
 for(const f of ['engine','catalog','mech','wave','em','scene','studio','spatial','field','wave-studio','wave-solids','focus-solids','field-wave-control','field-wave-control-solids','field-forecast','field-forecast-solids'])
  vm.runInContext(fs.readFileSync(base+'js/missions/'+f+'.js','utf8'),ctx,{filename:f});
 return ctx.window.ProbeLab;
}
const K=kernel(),{studio:S,fieldwork:F,spatial:B}=K;
const {PI,sin,cos,hypot,round,abs,log10,sqrt}=Math;
const eq=(a,b)=>assert(abs(a-b)<1e-7,a+' ≠ '+b),copy=v=>JSON.parse(JSON.stringify(v));
const same=(a,b)=>assert.deepEqual(copy(a),copy(b)),all={};
const next=['@next'],shape=()=>({children:[],append(e){this.children.push(e)}});
function lab(id){
 const spec=S.labs.get(id),at=(s,svg)=>S.frame(spec,s,svg);
 const go=(s,...actions)=>actions.reduce((p,a)=>{
   const q=S.act(at(p),a);assert(q,'invalid '+id+' '+a);return q;
 },s);
 const final=go(spec.initial,...spec.stages[0].example,next);
 const wins=s=>at(s).won;
 const diagram=s=>{const svg=shape();at(s,svg);return svg.children};
 const model=s=>B.build(id,at(s));
 let proofs=0;
 const save=actions=>{
   const r=S.load(spec,JSON.stringify({actions,proof:actions}));
   assert(r.proof&&r.steps.length===actions.length+1,id+' replay');
   assert.equal(S.load(spec,JSON.stringify({proof:actions.slice(0,-1)})).proof,null,id+' unfinished');
   proofs++;
 };
 const fixtures=fs.readdirSync('tools/tests/fixtures').filter(f=>/^studio-.*\.json$/.test(f));
 for(const file of fixtures){
  const route=JSON.parse(fs.readFileSync('tools/tests/fixtures/'+file,'utf8'))[id];
  if(route)save(route);
 }
 save(spec.example);
 const record=(n,w)=>{all[id]={states:n,wins:w,proofs}};
 return {spec,start:spec.initial,at,go,final,wins,diagram,model,save,record};
}
{
 const {spec,start,go,at,wins,final,model,diagram,save,record}=lab('pendulum');
 const opposite=go(start,['wind',123,87,75,135,27,87],['stamp'],['wind',75,39,123,87],['stamp'],next);
 let n=0,w=0;
 for(const base of [final,opposite])for(let slot=0;slot<=8;slot++){
  const root=go(base,['reader',40+slot*25,182]);
  for(let d=1;d<=8;d++){
   const alpha=d*PI/4;
   const s=go(root,['exposure',40+25*(slot+d),226]);
   same(s,go(root,['gap',round(75+48*sin(alpha)),round(87-48*cos(alpha))]));
   const time=base.prior[0][2]+slot,win=time%4===1&&d===4;
   // The half-period comparison must come first, so a single exposure never wins.
   assert.equal(wins(s),false);n++;if(win)w++;
   if(win)assert(wins(go(root,['gap',round(75+48*sin(PI/2)),round(87-48*cos(PI/2))],['gap',round(75+48*sin(alpha)),round(87-48*cos(alpha))])));
   if(d===2&&time%2)assert.match(at(s).reading,/→ \/ ←|← \/ →/);
   const marks=model(s).parts;
   const post=marks.find(z=>z.key==='exposure');assert(post&&post.kind==='slide');
   eq(post.at[0],40+25*(slot+d));
   for(const i of [slot,slot+d]){
    const marker=diagram(s).find(e=>e.localName==='circle'&&+e.cx===40+25*i&&+e.r===5);
    eq(+marker.cy,204+13*cos((base.prior[0][2]+i)*PI/2));
   }
  }
 }
 assert.equal(w,5);
 save([...spec.example.slice(0,-1),['exposure',190,226]]);
 record(n,w);
}
{
 const {start,at,go,wins,model,diagram,record}=lab('u-tube-manometer');
 let n=0,w=0;
 for(let total=2.5;total<=12.5;total+=2.5){
  const sample=go(start,['draw',35,160-9.6*total],['head',396,164-8*total]);
  const t=go(sample,next);
  // Water and oil of the same height differ by 200 kg m^-3.
  const seen=total*(1000-800)/1000;
  assert(at(sample).reading.includes('= '+seen+' cm'));
  for(let J=0;J<=total;J+=.5){
   const u=go(t,['divide',round(120+170*J/total),216]);
   assert.equal(u.base[3]+J,total);
   for(let p=-1000;p<=1000;p+=40){
    const s=go(u,['pump',396,116-.1*p]),H=total-J;
    const dh=100*(p-800*10*(H-J)/100)/(1000*10);
    const win=abs(abs(H-J)-seen)<1e-8&&abs(dh)<1e-8;
    assert.equal(wins(s),win);n++;if(win)w++;
    if(win||p===0||abs(p)===1000){
      const ref=model(s),lever=ref.parts.find(z=>z.key==='pump');
      eq(lever.at[1],110-p/10);
      assert.equal(lever.points.length,51);
      assert(hypot(...lever.points[0].slice(0,3).map((u,i)=>u-lever.points.at(-1)[i]))>=190);
      eq(lever.points[(p+1000)/40][4],116-.1*p);
      const marks=diagram(s).filter(e=>e.localName==='circle'&&+e.r===3&&[89,288].includes(+e.cx));
      assert.equal(marks.length,2);eq((+marks[1].cy- +marks[0].cy)/4,dh);
      if(win){
       const flip=go(s,['pump',396,116+.1*p]);assert(!wins(flip));
       assert(at(flip).hint.includes('泵')||at(flip).hint.includes('ポンプ'));
      }
    }
   }
  }
 }
 assert.equal(w,10);record(n,w);
}
{
 const {start,go,at,wins,model,record}=lab('sound-intensity');
 let n=0,w=0;
 for(const a of [2,4]){
  const b=6-a,sample=go(start,['left',240-30*a,162],['right',240+30*b,162],next);
  assert(at(sample).reading.includes('6.02 dB'));
  for(let x=-6.5;x<=6.5;x+=.5)for(let y=-3;y<=3;y+=.25){
   const q=go(sample,['survey',round(240+29*x),round(121-29*y)]),r=hypot(x+a,y),s=hypot(x-b,y);
   if(r<1||s<1){same(q,sample);continue;}
   const L=80-20*log10(r),R=80-20*log10(s),total=10*log10(10**(.1*L)+10**(.1*R));
   const win=abs(L-R)<1e-7&&abs(total-71)<=.2;
   assert.equal(wins(q),win);n++;if(win)w++;
   assert(at(q).reading.includes('Σ '+(+total.toFixed(2))+' dB'));
   if(win||!(x%1||y%1)){
    const bars=model(q).forms.filter(f=>f.kind==='box'&&f.at[2]===144&&f.h===9);
    assert.equal(bars.length,2);eq(bars[0].w/bars[1].w,(s/r)**2);
   }
  }
 }
 assert.equal(w,8);record(n,w);
}
{
 const {start,go,wins,at,diagram,record}=lab('apparent-depth');
 const rad=i=>i*PI/180,pin=d=>['pin',180,78+10*d],snap=['capture'];
 let n=0,w=0;
 for(const h of [8,10,12]){
  const point=i=>['view',round(240+10*h*Math.tan(rad(i))+58*Math.tan(Math.asin(4*sin(rad(i))/3))),20];
  const depth=i=>h*sqrt(9-16*sin(rad(i))**2)/(4*cos(rad(i)));
  const s=go(start,['tray',240,78+10*h],pin(.75*h),next);
  for(let d=3;d<=12;d+=.5)for(let i=5;i<=35;i+=5)for(let j=5;j<=35;j+=5){
    const q=go(s,pin(d),point(i),snap,point(j));
    const win=abs(i-j)===5&&(d-depth(i))*(d-depth(j))<0;
    assert.equal(wins(q),win);n++;if(win)w++;
    const g=2*h*Math.tan(rad(j))*(1-d/depth(j));
    assert(at(q).reading.endsWith(j+'° '+(+g.toFixed(3))+' cm'));
    if(abs(g)<.05||win){
      const dot=diagram(q).find(e=>e.localName==='circle'&&+e.cy===123);
      assert.equal(Math.sign(372-(+dot.cx)),Math.sign(g));
      if(win)assert.equal(go(q,pin(d+.5),pin(d)).base[2],0);
    }
  }
 }
 assert(w>0&&w%2===0);record(n,w);
}
const routes=JSON.parse(fs.readFileSync('tools/field-paths.json','utf8'));
function field(id,check){
 const title=id;let n=0,w=0;
 for(const [v,s]of F.labs.get(id).scenarios.entries()){
  const initial=F.initial(s),demo=F.pair(s);
  assert(!K.testPlan(s,demo.near).ok&&K.testPlan(s,demo.pass).ok);
  assert.equal(demo.near.filter((x,i)=>x!==demo.pass[i]).length,1);
  assert.equal(F.read(s,{proof:demo.near}).proof,null);
  same(F.read(s,{proof:demo.pass}).proof,demo.pass);
  const diagram=(row,t=1,sent=true)=>{
    const svg=shape(),q=K.inputs(s,row);
    K.art.paint(svg,()=>s.draw(K.art.tools,q,sent,t));
    return svg.children;
  };
  const model=(row,t=1,sent=true)=>{
    const controls=new Map(s.axes.map((a,i)=>['a'+i,{kind:'drag',apply:true,index:i,label:a.label}]));
    return B.build('field-'+id,{state:{base:{v,q:K.inputs(s,row),sent,t},prior:[]},controls});
  };
  const row=[];
  function enumerate(i){
    if(i<s.axes.length){
      for(let j=0;j<s.axes[i].steps.length;j++){row[i]=j;enumerate(i+1)}
      return;
    }
    const result=K.testPlan(s,row);
    const physics=check({s,v,row,result,initial,diagram,model},...K.inputs(s,row));
    assert.equal(result.ok,physics,title+' '+v+' '+row);n++;if(result.ok)w++;
  }
  enumerate(0);
  // Replay each real pointer route at a range of mobile widths and offsets.
  for(const width of [256,272,285,296,310,341,374,444]){
   for(const a of [0,.2,.4,.6,.8])for(const b of [0,.2,.4,.6,.8]){
    let r=initial;
    for(const route of routes[id][v]){
     const [x,y,u,z]=route.map((p,i)=>{
       const d=i%2?b:a;return (round(p*width/480+d)-d)*480/width;
     });
     const grip=F.grip(s,r,x,y);
     const hit=grip.move(x,y);assert(hit.hit);
     r=hit.pick;
     if(u!=null)for(let j=1;j<=5;j++)r=grip.move(x+j*(u-x)/5,y+j*(z-y)/5).pick;
    }
    assert(K.testPlan(s,r).ok,id+' '+v+' width '+width+' offset '+a+' '+b);
   }
  }
 }
 assert.equal(w,3);all[title]={states:n,wins:w,widthChecks:600};
}
const words=svg=>svg.filter(e=>e.localName==='text').map(e=>String(e.textContent));
field('standing-wave',({s,v,row,result,initial,model,diagram},length,closed,mic)=>{
 const [speed,low,high,rank]=[[336,350,1050,2],[336,420,840,2],[340,170,850,3]][v];
 const fund=speed*100/(length*(closed?4:2)),top=fund*(closed?2*rank-1:rank);
 const pressure=f=>abs(sin(2*PI*f*mic/(speed*100)));
 const exact=abs(fund-low)<1e-7&&abs(top-high)<1e-7&&mic<length&&pressure(fund)>=.8&&pressure(top)<1e-8;
 const marks=words(diagram(row));
 assert(!/[eE]−?\-?\d+%/.test(result.note),'sine residual '+result.note);
 const flags=marks.filter(s=>/%$/.test(s));
 if(mic<length){
  assert.equal(flags.length,2);
  for(const [i,f]of [fund,top].entries()){
   const value=Number(flags[i].slice(0,-1));
   assert(abs(value-pressure(f)*100)<.0501);
   assert.equal(value===0,pressure(f)<1e-8);
   if(!i)assert.equal(value>=80,pressure(f)>=.8);
  }
 }else assert.equal(flags.length,0,'out-of-tube pressure');
 if(exact){
   assert(marks.includes('0%')&&marks.some(t=>t.includes(high+' Hz')));
   assert(marks.some(t=>t.includes(low+' Hz')));
   assert.equal(words(diagram(row,.4)).filter(t=>t.includes('%')).length,1);
   assert.equal(words(diagram(row,1,false)).filter(t=>t.includes('%')).length,0);
   const bars=model(row).forms.filter(f=>f.kind==='box'&&f.w===14&&f.h===7&&f.at[2]===21);
   assert.equal(bars.length,20);assert(bars.filter(f=>f.mat==='glow').length>=8);
   assert(!bars.some(f=>f.mat==='sun'));
   for(const pt of [[440,112],[440,144],[63,23],[383,183]])assert(!F.grip(s,initial,...pt).move(...pt).hit,'display must not move microphone or cap');
 }
 return exact;
});
field('heat-transfer',({s,v,row,result,initial,diagram,model},T,e)=>{
 const [cold,hot,first,second]=[[200,300,160,186],[200,400,42,186],[100,400,500.2,551.2]][v];
 const reflected=(second-first)*1e8/(hot**4-cold**4);
 const temp=((1e8*first-reflected*cold**4)/(1-reflected))**.25;
 const exact=abs(T-temp)<1e-7&&abs(e+reflected-1)<1e-7;
 const image=diagram(row),scale=164/Math.max(second,e*(T/100)**4+(1-e)*(hot/100)**4);
 const sums=words(image).filter(t=>/^= /.test(t));
 assert.equal(sums.length,2);
 assert(!words(diagram(row,1,false)).some(t=>/^= /.test(t)));
 const exposures=[cold,hot].map(w=>(e*T**4+(1-e)*w**4)/1e8);
 assert.equal(words(diagram(row,.6)).filter(t=>/^= /.test(t)).length,1);
 for(const [i,goal]of [first,second].entries()){
    const w=i?hot:cold,y=37+100*i;
    assert.equal(sums[i],'= '+K.format(exposures[i]));
    const witness=image.find(o=>o.localName==='line'&&+o.y1===y-11&&+o.y2===y+11&&o.stroke===K.art.tools.ink);
    eq(+witness.x1,296+scale*goal);
    const segments=image.filter(o=>o.localName==='rect'&&+o.y===y-8&&[K.art.tools.red,K.art.tools.blue].includes(o.fill));
    eq(+segments[0].width,e*T**4*scale/1e8);
    eq(+(segments[1]?.width||0),(1-e)*w**4*scale/1e8);
    const src=[304+160*(1-e),81+100*i];
    const grip=F.grip(s,row,...src);
    for(let j=0;j<10;j++){
      const q=grip.move(448-j*16,src[1]),[u,z]=K.inputs(s,q.pick);
      const err=t=>abs((z*t**4+(1-z)*w**4)/1e8-exposures[i]);
      assert(q.hit);eq(z,(j+1)/10);
      eq(err(u),Math.min(...s.axes[0].steps.map(t=>err(t.n))));
    }
 }
 if(exact){
   assert.equal(K.inputs(s,initial)[0],hot);
   for(const y of [81,181])for(let j=0;j<10;j++){
    const result=F.grip(s,initial,384,y).move(448-16*j,y);
    assert(result.hit&&!K.testPlan(s,result.pick).ok,'compensator alone answered a fresh trial');
    if(y===181){
     const [u,r]=K.inputs(s,result.pick);
     eq(u,hot);eq((r*u**4+(1-r)*hot**4)/1e8,hot**4/1e8);
    }
   }
   const shown=model(row).forms.filter(f=>f.kind==='box'&&f.w===2.2&&f.h===25&&f.at[2]===22);
   assert.equal(shown.length,2);
   eq(shown[0].at[0],323+120*first/second);eq(shown[1].at[0],443);
 }
 if(v===0&&T===375&&e===.9)assert(!result.ok&&result.note.includes('186.1'));
 return exact;
});
console.log(JSON.stringify(all,null,2));
