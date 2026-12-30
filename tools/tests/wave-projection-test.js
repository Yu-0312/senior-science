/* node tools/tests/wave-projection-test.js
   Real SVG renderer and element reuse. Check SI dimensions and geometry
   independently of the puzzle solver, including all archived pipe stops. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {PI:pi,sqrt,abs,sin,cos,hypot}=Math,tau=2*pi,rad=pi/180;
class Mark{
  constructor(tag){this.localName=tag;this.children=[];this.attrs={};}
  getAttribute(key){return this.attrs[key];}
  setAttribute(key,value){
    assert(!/NaN|Infinity|undefined/.test(value),key+"="+value.slice(0,96));
    if(["width","height","r"].includes(key))assert(Number(value)>=0);
    this.attrs[key]=value;
  }
  append(el){this.children.push(el);el.parent=this;}
  replaceWith(el){const p=this.parent;p.children[p.children.indexOf(this)]=el;el.parent=p;}
  get lastChild(){return this.children.at(-1);}
  remove(){this.parent.children.pop();}
}
const ctx=vm.createContext({window:{},document:{createElementNS:(_,tag)=>new Mark(tag)}});
for(const file of ["engine","wave","scene","wave-scene"]){
  vm.runInContext(fs.readFileSync("js/missions/"+file+".js","utf8"),ctx,{filename:file});
}
const K=ctx.window.ProbeLab,{ink,mint,dim,bg,red,violet,steel,gold,blue}=K.art.tools;
assert.deepEqual([...K.art.scenes.keys()],[...K.cases.keys()]);
const ids=[...K.cases.keys()],svg=new Mark("svg");
assert.equal(ids.length,83);
const near=(a,b,e=1e-7)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&abs(a-b)<e,a+" ≠ "+b);
function inside(x,y){
  assert(x>=-.001&&x<=480.001&&y>=-.001&&y<=160.001,"outside "+x+", "+y);
}
function diagram(){
  return svg.children.map(e=>{
    const a={kind:e.localName,...e.attrs};
    for(const k of ["x","y","x1","x2","y1","y2","cx","cy","width","height","r","font-size","stroke-width"])if(k in a)a[k]=+a[k];
    if(a.kind==="text"){
      a.text=e.textContent;assert(a["font-size"]>=17);assert(!/undefined|NaN|Infinity|null/.test(a.text));
      inside(a.x,a.y);
    }else if(a.points){
      a.points=a.points.split(" ").map(s=>s.split(",").map(Number));
      for(const p of a.points){assert.equal(p.length,2);inside(...p);}
    }else if(a.kind==="circle"){
      inside(a.cx-a.r,a.cy-a.r);inside(a.cx+a.r,a.cy+a.r);
    }else if(a.kind==="line"){
      inside(a.x1,a.y1);inside(a.x2,a.y2);
    }else if(a.kind==="rect"){
      inside(a.x,a.y);inside(a.x+a.width,a.y+a.height);
    }else throw Error(a.kind);
    return a;
  });
}
const stages=[0,.125,.37,.5,.75,.97,1];
let rows=0,frames=0,checks=0,guards=0,maxMarks=0,animated=0;
const first=+(process.argv[2]||1),last=+(process.argv[3]||83);
for(const id of ids.slice(first-1,last)){
 const current=K.cases.get(id);
 let moves=false;
 for(const m of [current,...(current.archive?[current.archive]:[])]){
  for(let v=0;v<(m.kind==="B"?K.variants(m):1);v++){
   for(let i=0;i<K.count(m);i++){
    const d=K.read(m,v,i),draw=K.art.scenes.get(id);
    try{
      const data={i:d.i,x:d.x,t:.37};
      // The unmeasured or hidden state must never populate an SVG,
      // even if an embedding accidentally kept the previous numeric readout.
      for(const q of [data,{...data,show:false,y:d.ys[0],w:d.ys[1]}]){
        K.art.paint(svg,()=>draw(q));assert.equal(svg.children.length,0);guards++;
      }
      if(m.kind==="B"){
        const fail=()=>{throw Error("read private sample")};
        const q={...data,y:d.ys[0]};
        for(const k of ["j","z"])Object.defineProperty(q,k,{get:fail});
        K.art.paint(svg,()=>draw(q));assert(svg.children.length>0);guards++;
      }
      if(id==="air-column-resonance"){
        // The old editor has no x-stop list. Compare it to the current
        // metadata-aware path for all archived and present readings.
        const explicit={...data,y:d.ys[0],xs:m.xs};
        K.art.paint(svg,()=>draw(explicit));const currentForms=diagram();
        K.art.paint(svg,()=>draw({...data,y:d.ys[0]}));assert.deepEqual(diagram(),currentForms);
      }
      let seen;
      for(const t of stages){
        K.art.render(svg,m,d,t);
        const forms=diagram();assert(forms.length>3&&forms.length<240);
        maxMarks=Math.max(maxMarks,forms.length);
        if(!moves){
          const state=JSON.stringify(forms);
          if(t===0)seen=state;else if(state!==seen)moves=true;
        }
        frames++;
        if(t===.37||t===1){
          physics(id,d,t,forms,m.kind==="B"?m.zs[v].n:null,m!==current);
          checks++;
        }
      }
      rows++;
    }catch(err){throw Error(id+" sample "+v+" setting "+i+" "+err.message,{cause:err});}
   }
  }
 }
 if(moves)animated++;
}
console.log("wave projections OK",JSON.stringify({first,last,rows,frames,checks,guards,maxMarks,animated}));
function physics(id,d,t,forms,sample,legacy){
  const {x,z,i,ys:[y,w]}=d;
  const all=(kind,c,f=()=>true)=>forms.filter(a=>a.kind===kind&&(c==null||(kind==="line"||kind==="polyline"?a.stroke:a.fill)===c)&&f(a));
  const one=(kind,c,f)=>{const a=all(kind,c,f)[0];assert(a,id+" "+kind+" "+c);return a;};
  const rect=(c,f)=>one("rect",c,f),circle=(c,f)=>one("circle",c,f),line=(c,f)=>one("line",c,f);
  const path=(c,f)=>one("polyline",c,f).points;
  const arrow=(c,f)=>one("polygon",c,a=>a.points.length===3&&(!f||f(a.points[0]))).points[0];
  const rotation=(p,cx,cy,a)=>{
    const u=p[0]-cx,v=p[1]-cy;near(u/hypot(u,v),cos(a));near(v/hypot(u,v),sin(a));
  };
  const pressure=max=>rotation(arrow(gold),393,77,pi*(1+y/max));
  switch(id){
    case "spring":{
      const time=3.25*t,phase=cos(time*sqrt(20/(sample+x)));
      near(rect(steel,a=>a.width===52).x+26,125+44*phase);near(circle(gold).cy,77-39*phase);
      near(all("rect",gold).length,2*x);break;
    }
    case "pendulum":{
      const b=circle(mint),a=.22*cos(3*t*sqrt(980/x));
      near(hypot(b.cx-117,b.cy-23)/1.15,x);
      near(Math.atan2(b.cx-117,b.cy-23),a);near(circle(gold,a=>a.cx>220).cy,78-41*a/.22);break;
    }
    case "shm-energy":{
      const shift=rect(mint).x+19-219;
      near(shift/(20*x),z/100);near(2*rect(gold).width,10*(x*x-(shift/20)**2));
      near(2*rect(violet).width,10*x*x);break;
    }
    case "damped-oscillation":{
      const p=circle(mint),amp=8*.72**x;
      near(p.cx,229+22*x);near(p.cy,76-6.6*amp);
      near(rect(steel).x+10,108+6*8*.72**(x*t)*cos(.6*tau*x*t));
      for(const a of all("polyline",blue))assert(a.points.at(-1)[0]<=p.cx+1e-7);
      break;
    }
    case "resonance":{
      const v=rect(mint),f=x/100;
      const a=(1-f*f),b=.4*f;
      const response=(a*cos(tau*3*t)+b*sin(tau*3*t))/(a*a+b*b);
      near(73-(v.y+4),16*response);
      near((125-arrow(mint)[1])/41+1,y);
      if(y>=2.3)near((125-arrow(gold,p=>p[0]===345)[1])*.26/82+2.3,y);
      break;
    }
    case "coupled-oscillators":{
      const [a,b]=all("rect",steel,r=>r.width===46);
      near((a.x+23-113+b.x+23-364)/26,cos(sqrt(40/z)*y*t));
      near((a.x+23-113-(b.x+23-364))/26,cos(sqrt((40+2*x)/z)*y*t));
      near((path(mint).at(-1)[0]-29)*6/164,y);
      near(path(blue,a=>a.points.length===101).at(-1)[1],122-22*cos(2*tau*w));break;
    }
    case "physical-pendulum":{
      const pivot=circle(ink),cm=circle(mint),[a,b]=all("circle",gold,a=>a.cx<214);
      near(hypot(a.cx-b.cx,a.cy-b.cy),84);
      near(hypot(cm.cx-pivot.cx,cm.cy-pivot.cy),105*x);
      near((arrow(gold)[0]-229)/218*.95+1.75,tau*sqrt((.16+x*x)/(9.8*x)));break;
    }
    case "torsion-pendulum":{
      const [a,b]=all("circle",gold,a=>a.cx<200),r=hypot(a.cx-b.cx,a.cy-b.cy)/4.2;
      near(r,[15,8,25,10][i]);near((a.r/8.5)**3*200,[200,500,100,400][i]);
      near(Math.atan2(b.cy-a.cy,b.cx-a.cx),.82*cos(tau*2*t/y));break;
    }
    case "resonance-phase-lag":{
      const lag=Math.atan2(.35*x,2.15**2-x*x);
      rotation(arrow(gold),84,80,-tau*t);rotation(arrow(mint),84,80,lag-tau*t);
      near(path(mint)[0][1],116-25*cos(lag));break;
    }
    case "pendulum-measure-g":{
      const sec=t*(tau*x/sqrt(sample)+.2);
      rotation(arrow(gold),222,79,tau*sec/60-pi/2);
      const bob=circle(mint,a=>a.r===10);
      near(Math.atan2(bob.cx-77,bob.cy-22),.155*cos(sqrt(sample)*sec));
      near(all("circle",mint,a=>a.r===7).length,Math.min(x,Math.floor(sec*sqrt(sample)/tau)));break;
    }
    case "spring-measure-k":{
      near((arrow(gold)[1]-23)/9.7-.04*x,1.3);break;
    }
    case "buoyancy":{
      const hull=rect(bg);
      near(hull.height,76);near((hull.y+hull.height-67)/3.8*2.5,8+5*x+2*z);
      near(all("rect",gold).length,z);near(all("rect",blue).length,x);break;
    }
    case "spring-scale-buoyancy":{
      const block=rect(steel,a=>a.width===74);
      near(block.y+block.height,82+.21*x);
      near((all("rect",steel,a=>a.width===29)[0]?.height??0)/.128,x);
      rotation(arrow(mint),373,87,pi*(1+(6-sample*x/100)/6));break;
    }
    case "bernoulli":{
      const [a,b,c]=path(dim);
      near(((a[1]-89)/(c[1]-89))**2,3);
      rotation(arrow(y>0?mint:red,p=>p[0]>310),388,80,pi*(1+(100-4*x*x)/100));break;
    }
    case "gas":{
      near(rect(bg).width/7,[20,40,30,24][i]);near(all("circle",blue).length,[12,24,12,18][i]);
      pressure(200);break;
    }
    case "gas-laws":{
      const V=rect(bg).width/24;near(V,x);near(y*V/z,2);
      near(all("circle",z>300?gold:blue).length,20);pressure(300);break;
    }
    case "heat":{
      const T=20+(128-line(mint,a=>a.x1===392).y2)/2.35;
      near((T-20)*sample,(60-T)*4.2*x);
      near(rect(steel).height,x*.62);break;
    }
    case "thermo1":{
      const Q=[90,-20,10,-50,40][i],W=[30,20,70,-20,-10][i];
      near(arrow(red)[0]-line(red).x1,1.35*Q);
      near(arrow(gold)[0]-line(gold).x1,1.35*W);
      near(arrow(mint)[0]-294,2.15*(Q-W));break;
    }
    case "hydrostatic-pressure":{
      near((circle(bg,a=>a.r===10).cy-32)/10,x);near(y-4.6,x*sample*.0098);
      pressure(140);break;
    }
    case "phase-change":{
      const edge=all("rect",blue)[0]?.width??0;
      near(.917*edge**3/(96**2*79),Math.max(0,1-x*z/33400));
      near(rect(gold).width/3.1,x*z/1000);break;
    }
    case "heat-transfer":{
      const point=circle(mint);near((point.cy-30)/75,x/(x+z));
      near(rect(gold).width*(x+z),1.2*12*20);break;
    }
    case "thermal-expansion":{
      const [a,b]=all("rect",steel,s=>s.stroke===dim);
      near(b.x-a.x-a.width,16*Math.max(0,y));
      near((circle(y<0?red:mint).cx-179)/23,9-2*10*12e-3*x);break;
    }
    case "viscosity-reynolds":{
      near(rect(steel,a=>a.width===69).height/28,pi*x/4);
      near(rect(mint).width/.045,1000*x/z);break;
    }
    case "continuity-hydraulic":{
      const low=rect(blue),high=rect(mint);
      near(((high.width-2)/(low.width-2))**2,x);
      near((69-high.y-high.height)/6*x,12);
      near((90-line(gold,a=>a.x1===72).y1)/.32,z);
      near((130-arrow(gold,p=>p[0]>300)[1])/.049,x*z);break;
    }
    case "heat-engine-principle":{
      const area=((rect(gold).width-6)/56)**2;
      const resistance=(60-line(red).y1)/3.7;
      near(resistance*10/area,y);pressure(50);break;
    }
    case "density-lab":{
      const [lo,hi]=all("rect",steel);
      const v=(hi.height-lo.height)/1.5;
      near(v*y,[54,92,72,40][i]);
      const edge=one("polygon",steel).points.slice(0,6);
      let raised=0;
      for(let j=1;j<edge.length;j++){
        const [l,h]=edge[j-1],[r,k]=edge[j];
        const a=330.5-l,b=330.5-r;
        raised+=(h-k)*(a*a+a*b+b*b)/(3*49.5**2);
      }
      near(raised,1.5*v);assert(edge.at(-1)[1]>hi.y);break;
    }
    case "atmospheric-pressure":{
      const F=rect(gold).width/1.05;near(circle(steel).r**2/100,x);
      near(100-10*F/x,sample);break;
    }
    case "surface-tension":{
      const h=116-path(mint)[11][1];
      near(h/1.22*x,144/9.8);
      near((116-path(violet)[11][1])/h,x/.6);break;
    }
    case "calorimetry-mixing":{
      const [a,b,c]=all("rect",steel);
      near(a.height+b.height,c.height);
      near((1-(line(mint,r=>r.x1===421).y2-34)/98)*60,(z-20)*a.height/c.height);break;
    }
    case "u-tube-manometer":{
      const [left,right]=all("line",mint);
      near((left.y1-right.y1)/1.08,x/9.8);
      near((70-right.y1)/1.08,Math.min(x/19.6,35));
      near((70-line(gold).y1)/1.08,x/19.6);
      near(all("polyline",blue).length,x>686?2:1);break;
    }
    case "metal-specific-heat":{
      const T=20+(130-line(mint,a=>a.x1===370).y2)/106*22;
      near(100*sample*(90-T),4.2*x*(T-20));
      assert(rect(steel,a=>a.width===86).y>rect(steel,a=>a.width===147).y);break;
    }
    case "heat-conduction":{
      const [a,b,c]=path(gold),slope=([l,r],[u,v])=>(v-r)/(u-l);
      near(slope(b,c),4*slope(a,b));
      near((b[0]-a[0])/5,x);near((c[0]-b[0])/5,z);
      near(5*slope(a,b)*80/74*4,rect(gold).width/25);break;
    }
    case "newton-cooling":{
      const p=all("polyline",blue).at(0);
      if(x===0)assert(!p);
      else for(const [a,b] of p.points){
        assert((a-196)/8.65<=x+1e-9);
        near((127-b)/1.6,60*.7**((a-196)/8.65/5));
      }
      near(all("line",red).length,y>45?2:0);break;
    }
    case "four-stroke-engine":{
      const p=circle(gold),h=circle(bg,a=>a.r===4).cy;
      near(hypot(p.cx-76,p.cy-h),54);
      near(p.cy,122-19*cos(2*tau*t));
      near(rect(mint).width/42,x*z/120000);
      for(const [a,b] of path(gold))near((107-b)/.3,z*Math.max(0,cos(tau*x*(a-177)/156000))**4);break;
    }
    case "brownian-diffusion":{
      const beads=all("circle",mint,c=>c.cx>248);
      near(beads.length,28);near(beads.reduce((a,b)=>a+b.cx,0)/28,353);
      const rms=sqrt(beads.reduce((a,b)=>a+((b.cx-353)/17)**2,0)/28);
      near(rms**2*circle(mint).r/5,.44*[12,4,10,24][i]);
      near(rect(steel).width,34*rms);break;
    }
    case "wave-types":{
      near(circle(gold).cx,42+96*x);near(circle(gold).cy,76-45*sin(tau*x/4));break;
    }
    case "superposition":{
      const a=path(blue),b=path(gold),sum=path(mint);
      for(const [j,p] of sum.entries())near(80-p[1],39-a[j][1]+117-b[j][1]);
      near((80-line(steel).y1)/5,hypot(5+x*cos(z*rad),x*sin(z*rad)));break;
    }
    case "standing-wave":{
      const dots=all("circle",gold),wave=path(mint);
      for(const [j,c] of dots.entries()){
        near(wave[j*16][1],72);near(wave[j*16][0],c.cx);
        if(j)near((c.cx-dots[j-1].cx)/266,60/y);
      }
      break;
    }
    case "doppler":{
      near((rect(steel).x-50)/(280*t),sample/340);
      const fronts=all("polyline",blue);
      for(let j=1;j<fronts.length;j++)near(fronts[j].points[14][0]-fronts[j-1].points[14][0],47*340/y);
      for(const [a,b] of path(mint))near((74-b)/32,sin(tau*.008*(a-311)/142*y));break;
    }
    case "beats":{
      for(const [a,b] of path(blue)){
        const time=(a-44)/291*.01;
        near((42-b)/14,cos(tau*time*x)+cos(tau*time*438));
      }
      near((132-circle(gold).cy)/45,abs(cos(pi*(x-438)*t)));break;
    }
    case "resonance-tube":{
      const p=path(mint);
      near((p.at(-1)[0]-p[0][0])/430*(x<3?2:4),340/y);
      near(p[x<3?28:0][1],75);near(p.at(-1)[1],75+(x<3?31:-31)*cos(tau*t));break;
    }
    case "reflection-boundary":{
      const pulses=all("polyline"),ends=all("text",gold);
      near(pulses.length,ends.length+1);
      let v=[3,5,2,6,4][i];
      for(const [j,pulse] of pulses.entries()){
        near((78-pulse.points[20][1])/7.4,v);
        if(ends[j]?.text==="F")v=-v;
      }
      near(v,y);break;
    }
    case "sound-intensity":{
      near((rect(steel,a=>a.width===16).x+8-79)/22,z);
      near(all("circle",blue).length,x);
      const fronts=all("polyline",blue);
      for(let j=1;j<fronts.length;j++)near(fronts[j].points[14][0]-fronts[j-1].points[14][0],44);
      near(10**((rect(gold).width/10.44+55-80)/10)*z*z,w);break;
    }
    case "air-column-resonance":{
      const frequency=Number(one("text",blue).text.split(" ")[0]);
      near(frequency,legacy?425:340);
      for(const [a,b] of path(mint)){
        const waterDistance=x-(a-47)/4.8;
        near((78-b)/31,cos(tau*t)*sin(tau*frequency*waterDistance/34000));
      }
      near((78-circle(gold,a=>a.cx===47).cy)/31,y);break;
    }
    case "string-wave-speed":{
      const v=(line(gold).x1-37)/343/.003/t;
      near(x*v*v/1000,z);near(all("rect").length,z/5);break;
    }
    case "sound-properties":{
      near(all("text",dim,a=>a.text==="?").length,6);
      near(rect(gold).x+10,20+56*x);near(rect(gold).height/94,x===1||sample===1||sample===2&&x%2?1/x:0);
      near(line(ink).y1,117-94*y);break;
    }
    case "echo-ultrasound":{
      const arrival=x*2/34;
      near((rect(dim).x-61)/8.35,x);
      near(line(blue).x1,61+134*2);
      if(arrival<2)near((line(red,a=>a.y1>90).x1+5-61)/134,arrival);
      else near((circle(mint).cx-61)/134,arrival);
      break;
    }
    case "seismic-waves":{
      // Complex displacement transfer H = (1 + i b)/(1 - r² + i b).
      const a=1-(x/2)**2,b=.15*x;
      const response=u=>((a+b*b)*sin(u)+b*(a-1)*cos(u))/(a*a+b*b);
      near((rect(gold).x+39-112)/12,response(tau*t));
      for(const [u,v] of path(gold))near((60-v)/11,response(tau*x*(u-226)/227));
      if(y>=3.38)near((arrow(gold)[0]-255)/830+3.38,y);
      break;
    }
    case "seismic-triangulation":{
      const [A,B,C]=all("line",blue,a=>a.y2-a.y1===24);
      const dt=[];
      for(const [j,a] of [A,B,C].entries()){
        const [u,v]=all("polyline",gold)[j].points[1];
        near(2*(a.x1-228),u-228);near(v,a.y1);
        dt.push((u-a.x1)/72);
      }
      near(dt[0]-dt[1],y);near(dt[2],w);
      near(circle(red).cx,51+15*x);near(circle(red).cy,140-15*z);break;
    }
    case "string-harmonic-spectrum":{
      const dots=all("circle",gold);
      near(dots.length,x/100+1);
      near((line(blue).x1-dots[0].cx)/(dots.at(-1).cx-dots[0].cx),1/3);
      near(rect(gold).height/102,abs(sin(pi*(dots.length-1)/3)));break;
    }
    case "noise-barrier":{
      near(all("rect",null,a=>a.width===15).length,z/2);
      near((circle(mint).cx-82)*30/260+45,80-20*Math.log10(x/10)-z);
      for(const [a,b] of path(mint)){
        const pressure=(10/x)*10**(-z/20);
        near((b-77)/19,pressure*sin(tau*((a-49)/42-t)));
      }
      near(rect(blue).width/4.64,x-10);
      near(rect(gold,a=>a.height===16).width/4.64,2*z);break;
    }
    case "resonance-tube-sound-speed":{
      const read=(line(gold,a=>a.x1===287).y1-29)/2.94;
      near((read+1.2)*4*x/100,sample);
      near(path(mint).at(-1)[0],249);
      near(path(mint).at(-1)[1],rect(steel).y);break;
    }
    case "ripple-tank":{
      const pass=sin(rad*x)<=12/20;
      const [u,v]=arrow(pass?mint:gold);
      near((u-221)/hypot(u-221,v-80),sin(rad*x)*(pass?20/12:1));
      assert((v>80)===pass);
      for(const [color,lambda,s,c] of [[blue,15,sin(rad*x),cos(rad*x)],[pass?mint:gold,pass?25:15,pass?y:sin(rad*x),pass?sqrt(1-y*y):-cos(rad*x)]]){
        const fronts=all("line",color,a=>a["stroke-width"]===1.5);
        assert(fronts.length>1);
        let phase;
        for(const {x1,y1,x2,y2} of fronts){
          near((x1-x2)*s+(y1-y2)*c,0);
          const v=x1*s+y1*c;
          if(phase!==undefined)near(v-phase,lambda);
          phase=v;
        }
      }
      break;
    }
    case "sound-interference":{
      const [a,b]=all("polyline",steel);
      const length=p=>p.points.slice(1).reduce((v,[x,y],i)=>v+hypot(x-p.points[i][0],y-p.points[i][1]),0);
      near((length(b)-length(a))/.79,x);
      near(rect(mint).width/1.42,50*(1+cos(tau*x/100)));break;
    }
    case "sound-vacuum":{
      const p=rect(blue).width/7.4;
      near(all("circle",blue).length,p);near(all("polyline",blue).length,p?1:0);
      near(p+rect(gold).width/7.4,y);break;
    }
    case "snell":{
      const [top,bottom]=[circle(x<3?gold:bg),circle(x<3?bg:gold)];
      const sine=p=>abs(p.cx-217)/hypot(p.cx-217,p.cy-80);
      near(sine(top),1.5*sine(bottom));
      near(Math.asin(sine(x<3?bottom:top))/rad,y);break;
    }
    case "mirror":{
      const [a,b]=[line(gold),line(mint)];
      const slope=u=>(u.y2-u.y1)/(u.x2-u.x1);
      // Extend both dashed rays beyond the crop, including p = 14 cm.
      const q=(b.y1-a.y1)/(slope(a)-slope(b));
      near(q/10,x*y);near(1/x-10/q,1/15);
      near(140-arrow(violet,p=>p[0]===385)[1],8*y);
      near(181-arrow(ink)[0],10*x);break;
    }
    case "lens":{
      const [obj,knot,out]=path(gold),s=409/w;
      const p=(knot[0]-obj[0])/s,q=(out[0]-knot[0])/s;
      near(1/p+1/q,1/x);near(p,z);near((out[1]-70)/(70-obj[1]),q/p);
      near((arrow(mint)[0]-44)*450/353,p+q);break;
    }
    case "lens-displacement":{
      const p=(path(gold)[1][0]-29)/4.15;
      const q=(circle(mint).cx-29)/4.15-p;
      near(1/p+1/q,1/12);near(p,x);
      near((circle(mint).cy-70)/7.9,q/p);
      near((arrow(mint)[0]-180)/6,p+q-64);
      near(path(gold).at(-1)[0],29+4.15*Math.max(64,p+q));break;
    }
    case "double-slit":{
      const [u,v]=all("circle",bg);
      const spacing=(v.cy-u.cy)/138;
      near(spacing,x);
      const marks=all("line",gold,a=>a.x1===305);
      assert(marks.length>=3);
      near((marks[1].y1-marks[0].y1)/5.8,.6*z/spacing);
      for(const [a,b] of path(gold))near((a-346)/103,cos(pi*(b-80)/5.8/y)**2);break;
    }
    case "diffraction":{
      const [a,b]=all("line",dim,r=>r.x1===r.x2&&r["stroke-width"]===5);
      near((b.y1-a.y1)/.3,x);near((237-a.x1)/60,z);
      const width=line(mint,r=>r.x1===237);
      near((width.y2-width.y1)/2.56,1000*z/x);
      near(rect(gold).width,w);
      for(const [u,v] of path(mint)){
        const phi=pi*(v-74)/(1.28*y);
        near((u-321)/126,abs(phi)<1e-9?1:(sin(phi)/phi)**2);
      }
      break;
    }
    case "polarization":{
      const axis=line(mint);
      near(Math.atan2(59-axis.y1,axis.x1-208)/rad,x);
      near(rect(mint).width,78*cos(rad*x)**2);
      near(rect(blue,r=>r.height===8).width,rect(mint).width*sin(rad*x)**2);
      near(rect(blue,r=>r.width===15).height/4,y);break;
    }
    case "dispersion":{
      const lambda=[.45,.65,.55,.60][i],B=[.004,.008,.008,.004][i];
      const c=[blue,red,mint,gold][i],o=arrow(c,p=>p[1]>74);
      near((o[0]-159)/47*(1.48+B/lambda**2),Math.SQRT1_2);
      near(27.95+(140-arrow(c,p=>p[0]===365)[1])/300,y);break;
    }
    case "grating":{
      const colour=x<3?blue:x===3?mint:red;
      const bars=all("line",colour,r=>r.x1===379&&r.x2>379);
      const mLambda=bars.reduce((s,b)=>s+b.x2-b.x1,0)*675/64;
      near(mLambda,[450,900,1350,1100,675,1350][i]);
      const [u,v]=all("circle",colour);
      near(u.cy+v.cy,160);near((v.cy-80)/84,mLambda/2000);break;
    }
    case "critical-angle":{
      const c=54+(142-arrow(blue)[1])*14/124;
      near(sin(rad*c)*1.52,x);
      if(1.52*sin(pi/3)>x){
        assert.equal(all("polygon",mint).length,0);
        rotation(arrow(gold,p=>p[0]>165),165,79,-pi/6);
      }else{
        near((arrow(mint)[0]-165)/123*x,1.52*sin(pi/3));
      }
      break;
    }
    case "refraction-slab":{
      const [a,b,c,d]=path(mint);
      near(b[0]-a[0],b[1]-a[1]);near(d[0]-c[0],d[1]-c[1]);
      const dx=c[0]-b[0],h=c[1]-b[1];
      near(dx/hypot(dx,h)*sample,Math.SQRT1_2);
      near(h,x*3.45);
      const normal=arrow(gold,p=>p[0]<280),start=line(gold,r=>r.y1===137);
      const ux=normal[0]-start.x1,uy=normal[1]-start.y1;
      near(ux+uy,0);near(hypot(ux,uy)/3.45,y);
      near((141-arrow(gold,p=>p[0]===360)[1])/13.5,y);break;
    }
    case "optical-instruments":{
      const [A,B,C,D]=path(mint),slope=([u,v],[p,q])=>(q-v)/(p-u);
      near(slope(C,D)/slope(A,B),-x/z);
      near((C[0]-B[0])/.598,x+z);
      for(const ray of all("polyline",gold)){
        const [,obj,f,eye,end]=ray.points;
        near((f[0]-obj[0])/.598,x);near((eye[0]-f[0])/.598,z);
        near(slope(obj,f),slope(f,eye));near(slope(eye,end),0);
      }
      break;
    }
    case "malus-law":{
      const a=line(mint),v=Math.atan2(75-a.y1,a.x1-170);
      near(v/rad,x);near(rect(blue).height,100*cos(v-rad*sample)**2);
      if(!y)near(all("polyline",gold).length,0);
      else for(const [u,w] of path(gold))near((w-75)/35,sqrt(y/100)*sin(tau*(2*(u-241)/132-t)));
      break;
    }
    case "thin-film":{
      const a=arrow(blue,p=>p[0]>220),b=arrow(gold,p=>p[0]>220);
      rotation(a,295,72,pi-tau*t);
      rotation(b,a[0],a[1],4*pi*1.35*x/540-tau*t);
      near(((b[0]-295)**2+(b[1]-72)**2)/54**2*100,y);
      near(rect(steel).height/.41,x);
      if(y>=90)near((arrow(mint,p=>p[1]===142)[0]-230)/18+90,y);break;
    }
    case "fizeau-light-speed":{
      const final=720*x*2*8633/3e8,actual=(line(mint,r=>r.y1===63).x1-119)/68+.5;
      near(final*t,actual);near((arrow(mint)[0]-261)/181,final);
      const teeth=all("rect",steel,r=>r.height===36),full=teeth.filter(r=>abs(r.width-34)<1e-7);
      assert(full.length>=2);near(full[1].x-full[0].x,68);
      const blocked=teeth.some(r=>r.x<=119&&r.x+r.width>=119);
      assert.equal(blocked,actual>=.25&&actual<=.75);
      assert.equal(all("circle",red).length,t===1&&blocked?1:0);
      if(final>=.48&&final<=.52)near((arrow(mint,p=>p[1]===119)[0]-261)*.04/181+.48,y);
      break;
    }
    case "shadow-pinhole":{
      const [a,b]=arrow(gold),[u,v]=arrow(mint);
      near(306-a,x*4.42);near(u-306,z*4.42);
      near((78-b)/(306-a),(v-78)/(u-306));
      near((v-78)/4.42,y);break;
    }
    case "rgb-color-mixing":{
      const rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]][i];
      const encode=q=>Math.round(255*(q<=.31308 ? .1292*q:1.055*(q/100)**(1/2.4)-.055));
      const swatches=all("rect",null,r=>r.height===75);
      const pixels=swatches.map(s=>s.fill.match(/\d+/g).map(Number));
      assert.deepEqual(pixels[0],rgb.map(encode));assert.deepEqual(pixels[1],[y,y,y].map(encode));
      const parts=all("rect",null,r=>r.y===120);
      for(const [j,u] of parts.entries())near(u.width/7.5,rgb[j]*[.2126,.7152,.0722][j]);
      near((line(ink,a=>a.y1===110).x1-225)/7.5,y);break;
    }
    case "fiber-optics":{
      const p=rect(gold).width/323;
      near((rect(steel,r=>r.width===31).x-107)/10.1,x);
      near(-10*Math.log10(p),.2*x+1.5*sample);
      near(circle(gold).r**2/81,p);break;
    }
    case "human-eye":{
      const image=circle(mint).cx,q=(image-118)/9.1;
      near(1/480+1/q,1/x);
      near(q-20,(79-arrow(mint)[1])/30);
      for(const ray of all("polyline",ink)){
        const [a,b,c]=ray.points;
        near((b[1]-a[1])/(b[0]-a[0]),(b[1]-79)/480/9.1);
        near((c[1]-b[1])/(c[0]-b[0]),(79-b[1])/(image-b[0]));
      }
      if(x===19.2)assert.equal(image,300);break;
    }
    case "camera-exposure":{
      const f=90/circle(bg,c=>c.cx===86).r,time=(line(null,l=>l.y1===115).x2-210)/14.3;
      near(f,[2,4,8,2,4,8][i]);near(time,[2,8,16,4,4,8][i]);
      near(rect(blue).width*rect(blue).height/(14.3*120),y);break;
    }
    case "lens-combination":{
      const [p,n]=all("polygon",steel);
      const thickness=m=>Math.max(...m.points.map(q=>q[0]))-Math.min(...m.points.map(q=>q[0]));
      near(156/(thickness(p)-3),x);near(-156/(thickness(n)-3),z);
      for(const ray of all("polyline",mint)){
        const [,a,b]=ray.points;
        near((a[1]-b[1])/(a[1]-65)*900/(b[0]-a[0]),100/x+100/z);
      }
      near((arrow(gold)[0]-240)/18,y);break;
    }
    case "photometry-inverse-square":{
      const lamp=circle(gold),panel=circle(ink),r=hypot(panel.cx-lamp.cx,panel.cy-lamp.cy)/30;
      const theta=(arrow(mint)[0]-230)/205*pi/3;
      near((panel.cx-lamp.cx)/30,2);near((panel.cy-lamp.cy)/30,x);
      near(r*cos(theta),2);near(z*cos(theta)/r**2,(arrow(gold,p=>p[1]===66)[0]-230)/205*400);break;
    }
    case "prism-spectrometer":{
      const [a,b,c,d]=path(gold);
      const inAngle=Math.atan2(a[1]-b[1],b[0]-a[0]),outAngle=Math.atan2(d[1]-c[1],d[0]-c[0]);
      near(b[1],c[1]);near(inAngle,outAngle);near((inAngle+outAngle)/rad,y);
      near(sin(inAngle+rad*x/2),sample*sin(rad*x/2));
      near((139-arrow(gold)[1])/2+10,y);break;
    }
    case "fresnel-diffraction":{
      near((line(steel).x1-90)/25,x);
      near((arrow(mint,p=>p[1]===131)[0]-68)/360,(.5e-3)**2/(500e-9*x));
      rotation(arrow(gold),386,89,pi*(1+.5/x));break;
    }
    case "lens-focal-measurement":{
      const [obj,axis,image]=path(gold);
      const p=(axis[0]-obj[0])/5.5,q=(image[0]-axis[0])/5.5,f=(circle(blue).cx-axis[0])/5.5;
      near(p,[24,30,36,60][i]);near(q,[40,20,36,12][i]);
      near(1/p+1/q,1/f);near((image[1]-77)/(77-obj[1]),q/p);break;
    }
    case "apparent-depth":{
      assert.equal(all("polyline",gold).length,2);
      for(const p of all("polyline",gold)){
        const [a,b,c]=p.points;
        near((a[1]-43)/5.36,x);
        const depth=(b[0]-143)*(b[1]-c[1])/(c[0]-b[0])/5.36;
        near(depth*sample,x);near(depth,(arrow(mint)[1]-17)/9);
      }
      break;
    }
    case "plane-mirror":{
      const hits=all("polyline");
      near(hits.length,(y>=0?1:0)+(w>=0?1:0));
      for(const {points:[a,b,c]} of hits){
        near((a[1]+c[1])/2,b[1]);near((142-c[1])/.66,168);
        assert((142-b[1])/.66>=x-1e-8&&(142-b[1])/.66<=x+z+1e-8);
      }
      for(const [h,v] of [[60,w],[117,y]])near((arrow(null,p=>p[1]===h)[0]-383)/2.75,v);break;
    }
    case "brewster-angle":{
      const r=line(red),i=Math.atan2(r.x2-r.x1,r.y1-r.y2);
      const [a,b]=arrow(mint),theta=Math.atan2(a-151,b-78);
      near(sin(theta)*4/3,sin(i));
      const reflected=100*(Math.tan(i-theta)/Math.tan(i+theta))**2;
      assert(reflected>0);near(reflected,y);
      near(2-(arrow(red)[1]-19)/17.5,Math.log10(reflected));
      near(i/rad,x);break;
    }
    default:throw Error("missing projection audit "+id);
  }
}
