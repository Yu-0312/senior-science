// node tools/tests/em-measure-test.js
// The measurement surface receives numeric settings and observations. No
// specimen number, answer, trial history or blind parameter is accessible.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),app={};
const src=n=>fs.readFileSync(path.join(root,"js/missions",n+".js"),"utf8");
for(const n of ["engine","em","spatial","measure-em-kit"])new Function("window",src(n))(app);
const PL=app.ProbeLab,B=PL.spatial,ids=Array.from(PL.cases.keys());
const partial=process.argv.includes("--partial");
const palette=new Set(Object.keys(new Function("return "+src("hardware").match(/const palette=(\{[\s\S]*?\n  \});/)[1])()));
const controls=new Map(["x","z","xz"].map(key=>[key,{kind:"drag"}]));
const build=(id,q)=>B.build("measure-"+id,{state:{base:q,prior:[]},controls});
const close=(a,b,t=1e-6)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t,a+" ≠ "+b);
const forms=(m,kind,mat)=>m.forms.filter(o=>o.kind===kind&&(!mat||o.mat===mat));
const find=(m,kind,mat,keep=()=>true)=>{
  const f=forms(m,kind,mat).find(keep);
  assert(f,m.id+" missing "+kind+" "+mat);return f;
};
const part=(m,key)=>m.parts.find(p=>p.key===key);
const needle=(m,x,y,w,value,lo,hi,c="red")=>{
  const origin=y+w*.611*.29;
  const rod=find(m,"rod",c,r=>Math.abs(r.a[0]-x)<1e-7&&Math.abs(r.a[1]-origin)<1e-7);
  const actual=Math.atan2(rod.b[0]-x,origin-rod.b[1]);
  close((actual/2.3+.5)*(hi-lo)+lo,value);
};
const {PI,cos,sin,sqrt,log,exp,abs,min,max,hypot}=Math;
// Test the rendered wiring and wavefronts as well as the displayed numbers.
// Scene y points down. A +x winding whose turn count is integral ends on
// the lower rim. An axial lead alone would stop one radius short.
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>abs(x-b[i])<1e-6);
const link=(m,c,a,b,kind="path")=>find(m,kind,c,o=>same(o.points?.[0]||o.a,a)&&same(o.points?.at(-1)||o.b,b));
const joins=(m,c,a,b)=>link(m,c,a,b,"rod");
const interpolate=(a,b,f)=>a.map((x,i)=>x+f*(b[i]-x));
const structure={
  ["ohms"]:(q,m)=>{
    const x=part(m,"x").at[0];
    joins(m,"copper",[176,44,0],[176,112,0]);
    joins(m,"brass",[x,67,24],[x,99,13]);
    const clip=link(m,"brass",[x,99,13],[x,112,0]);
    for(const [,y,z] of clip.points)close(hypot(y-99,z),13);
  },
  ["resistors"]:(q,m)=>{
    link(m,"blue",part(m,"x").at,[301,167,4]);
    const lead=link(m,"red",[50,89,0],[394,132,8]);
    for(const [x,y] of lead.points)assert(x<307||x>427||y>123,"supply crosses the ohmmeter");
  },
  ["wheatstone"]:(q,m)=>{
    for(const side of [-1,1]){
      const u=[237+side*44,64,18];
      const leg=find(m,"coil","copper",o=>same(o.a,u));
      const contact=find(m,"rod","copper",o=>same(o.a,u));
      const [x,y]=contact.b.map((n,i)=>n-u[i]);
      close(hypot(x,y),leg.r);
      close(x*(leg.b[0]-u[0])+y*(leg.b[1]-u[1]),0);
      assert(x<0);
    }
  },
  ["circuit-sandbox"]:(q,m)=>{
    joins(m,"copper",[111,47,11],[111,47,23]);
    joins(m,"copper",[111,47,23],[111,54.7,23]);
    link(m,"copper",[208,164,14],[330,125,14]);
    link(m,"copper",[396,125,14],[138,194,14]);
    const wires=[...forms(m,"rod","copper"),...forms(m,"path","copper")];
    const spans=wires.flatMap(r=>{
      const p=r.points||[r.a,r.b];return p.slice(1).map((v,i)=>[p[i],v]);
    });
    const bulbs=[[[249,119]],[[232,96],[268,142]],[[224,119],[281,119]]][q.i];
    for(const [x,y]of bulbs){
      for(const t of [-16,16])assert(spans.some(e=>e.some(p=>same(p,[x,y+t,14]))),"open socket");
      assert(!spans.some(([a,b])=>a[0]===x&&b[0]===x&&(a[1]-y)*(b[1]-y)<=0),"shorted lamp");
    }
    if(q.i===1)link(m,"copper",[232,112,14],[268,126,14]);
    if(q.i===2)for(const y of [74,164])joins(m,"copper",[208,y,14],[281,y,14]);
  },
  ["kirchhoff"]:(q,m)=>{
    const supply=link(m,"red",[65,168,27],[54,131,23]);
    assert(supply.points.every(([x,y])=>x<47||y>127));
    joins(m,"copper",[174,65,7],[388,65,7]);
    joins(m,"copper",[159,184,7],[388,184,7]);
    const [,y]=part(m,"x").at;
    for(const x of [265,320])find(m,"rod","steel",r=>same(r.a,[x,y,6]));
    link(m,"red",[293,65,7],[265,y,11]);
    link(m,"blue",[320,y,11],[293,184,7]);
  },
  ["rl-transient"]:(q,m)=>{
    const lead=link(m,"red",[88,58,15],[48,183,20]);
    assert(lead.points.every(([x,y])=>x<51||y<69),"lead crosses RL scope");
    joins(m,"copper",[205,58,15],[205,41,15]);
    link(m,"rubber",[302,41,15],[406,190,23]);
    joins(m,"rubber",[348,190,23],[326,190,20]);
  },
  ["diode-rectifier"]:(q,m)=>{
    const plus=[152,68,13],minus=[152,135,13],left=[119,102,13],right=[185,102,13];
    const winding=find(m,"coil","copper");
    const tap=part(m,"x").at,angle=2*PI*winding.n*(tap[1]-50)/144;
    joins(m,"brass",tap,[86-15*cos(angle),tap[1],1+15*sin(angle)]);
    link(m,"red",tap,left);
    link(m,"blue",[86-winding.r,194,1],right);
    link(m,"copper",plus,[199,38,13]);link(m,"copper",minus,[207,193,21]);
    // A band denotes a cathode. Each AC node has one path to + and
    // receives the other current path from −. No free ends are allowed.
    for(const a of [plus,minus])for(const b of [left,right]){
      joins(m,"copper",a,b);
      const t=a===plus?.25:.63;
      joins(m,"chalk",interpolate(a,b,t),interpolate(a,b,t+.12));
    }
  },
  ["semiconductor-led"]:(q,m)=>{
    for(const [y,c]of [[171,"red"],[196,"rubber"]])link(m,c,[265,y,62],[296,y,36]);
  },
  ["electric-heating"]:(q,m)=>{
    const r=find(m,"coil");
    for(const [x,y,z]of [r.a,r.b])joins(m,"chrome",[x,66,z],[x,y+r.r,z]);
  },
  ["rlc-resonance"]:(q,m)=>{
    const r=find(m,"coil","copper");
    assert(r.a[1]+r.r+r.t<64,"inductor clipped by the casing");
    for(const [x,y,z]of [r.a,r.b])joins(m,"copper",[x,y,z],[x,y+r.r,z]);
    joins(m,"copper",[310,46,9],[256,46,9]);
    joins(m,"copper",[332,46,9],[404,46,9]);
  },
  ["voltage-divider"]:(q,m)=>{
    joins(m,"copper",[164,124,16],[293,124,16]);
    link(m,"blue",[69,185,16],[393,126,16]);
    for(const y of [124,185]){
      const pin=find(m,"rod","chrome",o=>o.a[0]===237&&o.a[1]===y);
      assert.equal(pin.a[2]<24,q.show);
    }
  },
  ["bode-low-pass"]:(q,m)=>{
    for(const [j,c,f,cycles]of [[0,"glow",200,1.5],[1,"sun",4000,12]]){
      const input=find(m,"path",c,o=>o.points[0][2]===13+j);
      for(const [x,y]of input.points)close(y,190-8*sin(2*PI*(cycles*(x-225)/127-q.t)));
      if(!q.show)continue;
      const output=find(m,"path",c,o=>o.points[0][2]===18);
      const amp=19*10**(q.ys[j]/20),lag=q.z*Math.atan(f/q.x);
      for(const [x,y]of output.points)close(y,(j?133:72)-amp*sin(2*PI*(cycles*(x-208)/210-q.t)-lag));
    }
  },
  ["wire-resistivity"]:(q,m)=>{
    const y=part(m,"x").at[1];
    const wire=find(m,"rod","copper",o=>o.a[1]===y&&o.a[0]===82);
    for(const [x] of [wire.a,wire.b]){
      const clip=find(m,"box","hot",o=>o.at[0]===x&&o.at[1]===y);
      const terminal=find(m,"rod","brass",o=>o.a[0]===x&&o.a[1]===y);
      assert(terminal.a[2]<=0&&terminal.b[2]>=clip.at[2]-clip.d/2);
    }
    link(m,"rubber",[wire.b[0],y,14],[329,126,31]);
  },
  ["induction"]:(q,m)=>{
    const r=find(m,"coil","copper");
    for(const [end,c]of [[r.a,"red"],[r.b,"rubber"]]){
      const [x,y,z]=end;
      link(m,c,[x,y+r.r,z],[x,117,43]);
    }
  },
  ["lenz"]:(q,m)=>{
    const r=find(m,"coil","copper");
    link(m,"red",[r.a[0],r.a[1]+r.r,0],[339,154,42]);
    link(m,"rubber",[r.b[0],r.b[1]+r.r,0],[401,154,42]);
    for(const [pole,count]of [["red",3],["blue",9]]){
      const x=find(m,"box",pole).at[0];
      assert.equal(forms(m,"rod","chalk").filter(o=>o.a[2]===21&&abs(o.a[0]-x)<=7).length,count);
    }
  },
  ["ac-generator"]:(q,m)=>{
    const rotor=find(m,"path","copper").points;
    for(const [y,p]of [[142,rotor[0]],[150,rotor.at(-1)]]){
      const ring=joins(m,"brass",[148,y-2.5,0],[148,y+2.5,0]);
      close(p[1],y);close(hypot(p[0]-148,p[2]),ring.r);
    }
    for(const [y,c]of [[169,"red"],[194,"rubber"]])link(m,c,[241,y,65],[270,y,30]);
  },
  ["transformer"]:(q,m)=>{
    link(m,"rubber",[70,171,27],[195,194,29]);
    link(m,"rubber",[230,171,27],[422,68,8]);
    link(m,"blue",part(m,"z").at,[335,68,8]);
    joins(m,"copper",[335,68,8],[422,68,8]);
  },
  ["motional-emf"]:(q,m)=>{
    link(m,"red",[258,49,8],[295,61,39]);
    link(m,"rubber",[258,157,8],[295,126,39]);
  },
  ["electromagnet"]:(q,m)=>{
    link(m,"red",part(m,"x").at,[321,48,35]);
    link(m,"rubber",[106,124,1],[317,153,35]);
    for(const r of forms(m,"coil")){
      const [x,y,z]=r.b;link(m,"brass",[x,y+r.r,z],[x,y,z+r.r]);
      const clip=find(m,"rod","brass",o=>o.a[0]===x&&o.a[1]===62);
      assert(clip.b[2]>=33,"open winding tap");
    }
  },
  ["tangent-galvanometer"]:(q,m)=>{
    const coil=find(m,"path","copper"),p=coil.points;
    link(m,"red",[91,141,70],p[0]);
    link(m,"rubber",[91,168,70],p.at(-1));
    // Convert scene y to physical vertical before testing the winding sense.
    let sweep=0;
    for(let i=1;i<p.length;i++){
      const [,y,z]=p[i-1],[,v,w]=p[i];
      close(hypot(113-v,w),72);
      sweep+=Math.atan2((113-y)*w-z*(113-v),(113-y)*(113-v)+z*w);
    }
    close(sweep,6*PI);
    assert((p.at(-1)[0]-p[0][0])/3>2*coil.r,"overlapping turns");
    assert(part(m,"read").at[2]-9>62.5,"latch inside housing");
  },
  ["mutual-induction"]:(q,m)=>{
    for(const [x,c]of [[147,"copper"],[315,"brass"]]){
      const w=find(m,"coil",c);
      for(const u of [x-42,x+42])joins(m,c,[u,43+w.r,0],[u,58,-5]);
    }
  },
  ["solar-cell"]:(q,m)=>{
    const pads=[[72,99],[112,99],[152,99],[192,99],[232,99],[232,163],[192,163],[152,163],[112,163],[72,163]];
    for(const [i,[x,y]]of pads.entries()){
      const input=i===5?[x,y-18,23]:[x+(i<5?-13:13),y,23];
      assert(hypot(input[0]-x,input[1]-y)>11,"short between input tab and moving terminal");
      if(i)joins(m,i<q.x?"brass":"slate",[...pads[i-1],23],input);
    }
    assert(same(part(m,"x").at,[...pads[q.x-1],32]));
    link(m,"red",[59,99,23],[301,204,39]);
    link(m,"rubber",part(m,"x").at,[301,181,39]);
  },
  ["matter-wave"]:(q,m)=>{
    const gun=part(m,"read").at;close(gun[0],66);
    const incoming=forms(m,"rod","steel").filter(o=>o.a[1]===77&&o.b[1]===127);
    if(!q.show){assert.equal(incoming.length,0);return;}
    const fronts=forms(m,"path","ray"),period=64*1.227/sqrt(q.x),crest=fronts[0].points[13][0];
    // Check the outer two crest tips clear the near upright in projection.
    const upright=find(m,"box","dark",o=>o.at[0]===147&&o.at[2]>0);
    const edge=[upright.at[0]+upright.w/2,102,upright.at[2]+upright.d/2];
    const screen=projected(m.camera);
    for(const k of [2,3,6,7])assert(screen(fronts[k].points[13])[0]>screen(edge)[0]);
    assert(incoming.length>=2);
    for(const [i,{a:[x]}]of incoming.entries()){
      assert(x>100&&x<143.5);
      if(i)close(incoming[i-1].a[0]-x,period);
      const order=(crest-x)/period;
      close(order,Math.round(order));
    }
  },
};
const verify={
  ["coulomb"]:(q,m)=>{
    close(371-part(m,"x").at[0],30*q.x);
    close((find(m,"box","glow").at[0]-221)/2,q.ys[0]);
    const a=forms(m,"rod","glow").filter(f=>f.end===0);
    assert.equal(a.length,2);close(a[0].b[0]+a[1].b[0],742-30*q.x);
    assert.equal(Math.sign(a[1].b[0]-371),Math.sign(q.ys[0]));
  },
  ["ohms"]:(q,m)=>{
    const p=(12/(6+q.x))**2*q.x;
    needle(m,119,159,104,p,0,6.25);
    close(part(m,"x").at[0],176+13*q.x);
    if(p>5.75)close(find(m,"box","glow").at[0],187+340*(p-5.75));
  },
  ["iv-measurement"]:(q,m)=>{
    const a=10*q.x+4;needle(m,352,81,141,a,0,80);
    const b=find(m,"ball","sun").at;
    close(b[0],151+q.x*15);close(b[1],170-a*.96);
    close(part(m,"x").at[1],194-22*q.x);
  },
  ["closed-circuit-emf"]:(q,m)=>{
    const v=q.ys[0],a=find(m,"box","glow").at;
    close(a[1],128-(v-3.5)*31);
    if(q.x===0)assert.equal(v,6);
    else close(find(m,"box","blue").h,31*(6-v));
  },
  ["resistors"]:(q,m)=>{
    const R=[7,36/7,12/7,14][q.i];
    needle(m,367,85,120,R,0,15);
    for(const c of ["hot","blue","mint"])assert.equal(forms(m,"rod",c).filter(f=>f.r===8).length,1);
  },
  ["capacitor"]:(q,m)=>{
    const u=.5*.001*(12-12*exp(-q.x/.6))**2*1000;
    close(u,q.ys[0]);assert.equal(!!forms(m,"ball","sun").length,u>=36);
    if(u>0)close(find(m,"box","sun").w,88*u/72);
    close(part(m,"x").at[0],101+43*sin((q.x-1)*2.42));
  },
  ["wheatstone"]:(q,m)=>{
    const u=6/(1+q.x/6),v=6/(1+q.z/6);
    needle(m,237,123,137,u-v,-2.5,2.5);
    close(find(m,"box","laser").h,20*u);close(find(m,"box","ray").h,20*v);
  },
  ["e-deflection"]:(q,m)=>{
    const t=9/q.x,d=.3562*q.z/(q.x*q.x);
    const path=find(m,"path","glow").points;
    close(path.at(-1)[1],96-2.4*d);close(path.at(-1)[0]-path[0][0],216);
    close(find(m,"box","glow").at[1],148-48*d);close(find(m,"box","sun").w,t*40);
  },
  ["circuit-sandbox"]:(q,m)=>{
    const R=[6,12,3][q.i],I=9/(R+q.z),V=(9-q.z*I)/(q.i===1?2:1);
    needle(m,366,82,112,I,0,2.5);
    close(find(m,"box","sun").w,V*10);
    assert.equal(forms(m,"ball","glass").length,q.i?2:1);
  },
  ["kirchhoff"]:(q,m)=>{
    needle(m,111,99,125,q.ys[0],0,6);
    close(find(m,"box","hot").w,216/q.x);
    close((find(m,"box","glow").at[0]-56)/18,q.ys[0]);
    assert(q.ys[0]>1+12/q.x);
  },
  ["meter-loading"]:(q,m)=>{
    const r=q.x*2/(q.x+2),e=100*(1-2*r/(r+2));
    needle(m,339,83,154,100-e,50,100);
    if(e<=10+1e-8)close(find(m,"box","glow").at[1],202-5.8*e);
    else assert(forms(m,"rod","hot").some(r=>r.end===0));
  },
  ["electrostatic-shield"]:(q,m)=>{
    const e=q.x<=5?0:20+40*(5.5/q.x)**3;
    needle(m,372,108,109,e,0,60);
    close(part(m,"x").at[0],154+12*q.x);
    assert.equal(forms(m,"hoop","glow").length,e===0?1:0);
  },
  ["rl-transient"]:(q,m)=>{
    const V=10*exp(-q.x/100),I=1-V/10;
    close(q.ys[0],V*I);close(part(m,"x").at[0],60+.94*q.x);
    if(I>0){
     const r=find(m,"box","glow",f=>f.at[2]===24);
     close(r.w/8,V);close(r.h/80,I);
    }else assert.equal(forms(m,"box","glow").length,0);
  },
  ["diode-rectifier"]:(q,m)=>{
    const d=.01*.01/(q.z*1e-6);
    const s=find(m,"path","glow").points;
    assert.equal(s.length,9);
    for(let i=1;i<9;i+=2)close((s[i][1]-s[i-1][1])/44,d);
    close((123-s[1][1])/44+3.8,q.x-d);
  },
  ["semiconductor-led"]:(q,m)=>{
    const w=q.x*q.z,c=["laser","glow","ray"][q.i];
    close(find(m,"box",c,f=>f.at[1]===137).w,4*w);
    assert.equal(forms(m,"path",c).length,q.z);
    close(part(m,"x").at[0],76+81*q.i);
  },
  ["oscilloscope"]:(q,m)=>{
    const paths=forms(m,"path","glow");
    assert(paths.length);
    for(const {points} of paths)for(const [x,y]of points){
     assert(y>=55-1e-7&&y<=183+1e-7);
     if(abs(y-119)<63.99)close(y,119-48/q.z*sin(2*PI*(x-61)*q.x/96));
    }
    assert.equal(forms(m,"rod","laser").length>0,q.z<.75);
  },
  ["electrostatic-induction"]:(q,m)=>{
    const a=.26*6*[3,6,2,5][q.i]/([3,18,6,4][q.i]+6);
    const L=forms(m,"beam","brass");
    assert.equal(L.length,2);for(const v of L)close(abs(v.b[0]-342),58*sin(a));
  },
  ["electric-heating"]:(q,m)=>{
    const r=find(m,"rod","laser",v=>v.a[0]===382);
    close((r.a[1]-r.b[1])/5,2*(q.x/12)**2*12);
    close(part(m,"x").at[1],188-12*q.x);
  },
  ["household-circuit"]:(q,m)=>{
    for(const [i,x]of [[0,133],[1,323]]){
     const total=m.forms.filter(f=>f.kind==="box"&&f.at[1]===61&&f.at[2]===6&&abs(f.at[0]-x)<90).reduce((s,r)=>s+r.w,0);
     close(total*18/150,q.ys[i]);
    }
    close((part(m,"z").at[0]>230?1:0),+(q.z<0));
  },
  ["rlc-resonance"]:(q,m)=>{
    const d=2*PI*q.x*.01-1/(2*PI*q.x*1e-6);
    close(q.ys[0],1000/sqrt(100+d*d));
    close(find(m,"box","glow").at[0],241+.82*d);
    const peak=max(...find(m,"path","glow").points.map(p=>abs(p[1]-117)));
    close(peak,.34*q.ys[0],.19);
  },
  ["voltage-divider"]:(q,m)=>{
    needle(m,342,78,145,q.ys[0],0,7.5);
    close(find(m,"box","sun").at[0],293+8*q.x);
    close(find(m,"box","glow").at[0],293+16*q.ys[0]);
    assert(q.ys[0]<q.x/2);
  },
  ["rc-timer"]:(q,m)=>{
    const v=9*exp(-q.x/2),d=50*min(v/3,1);
    close(find(m,"box","glow").h,11*v);
    close(forms(m,"box","glass")[1].at[0],313+d+28);
    assert(find(m,"ball",v<3?"red":"glow"));
    close(q.ys[0],v);
  },
  ["electrolysis"]:(q,m)=>{
    const charge=[1,2,3,.8,1,1.5][q.i]*(q.i<3?300:600),mass=charge*63500/(2*96485);
    close(q.ys[0],mass);needle(m,105,74,126,mass,0,300);
    const layers=forms(m,"box","copper").filter(o=>o.h===85);
    close(layers[0].w+layers[1].w,34);
    close(layers[1].w,.09*mass);
  },
  ["bode-low-pass"]:(q,m)=>{
    close(part(m,"x").at[0],63+28800/q.x);
    close(part(m,"z").at[0],41+40*q.z);
    for(const [j,f,c,r] of [[0,200,"glow",5],[1,4000,"sun",70]]){
      const v=-10*q.z*Math.log10(1+(f/q.x)**2);
      close(q.ys[j],v);close(find(m,"box",c).at[0],418+210*v/r);
      close(find(m,"path",c).points[0][1],(j?133:72)+19*10**(v/20)*sin(q.z*Math.atan(f/q.x)));
    }
  },
  ["wire-resistivity"]:(q,m)=>{
    const d=[.2,.5,.3,.8][q.i],l=[2,4,1,8][q.i],r=1.68e-8*l/(PI*(d/2000)**2)*1000;
    close(q.ys[0],r);needle(m,373,87,113,r,0,1200);
    close(find(m,"rod","copper",a=>a.a[0]===386).r,41*d);
    close(find(m,"rod","copper",a=>a.a[1]===part(m,"x").at[1]).b[0],82+24*l);
  },
  ["resistance-vs-temperature"]:(q,m)=>{
    close(part(m,"x").at[1],177-1.52*q.x);
    needle(m,358,104,128,log(q.ys[0]),-2,1.2);
    close(find(m,"box","glow").at[0],358+216*max(-.25,min(.25,q.ys[0]-1)));
    assert.equal(forms(m,"rod","sun").length>0,abs(q.ys[0]-1)>.25);
  },
  ["equipotential-mapping"]:(q,m)=>{
    const [x,y]=part(m,"x").at,v=(x-72+2*(199-y))/33;
    close(q.ys[0],v);needle(m,360,102,134,v,0,12);
    close(find(m,"rod","glow").b[0],306+v*9);
  },
  ["electric-potential"]:(q,m)=>{
    const u=900/q.x+3600/(12-q.x),x=part(m,"x").at[0];
    close(q.ys[0],u);close(find(m,"box","glow").at[0],72+.08*u);
    const tip=c=>find(m,"rod",c,r=>r.end===0).b[0];
    close((tip("ray")-x)/(x-tip("uv")),((12-q.x)/q.x)**2/4);
    if(u<=750)close(forms(m,"box","glow")[1].at[0],72+3.4*(u-660));
  },
  ["parallel-plate-capacitor"]:(q,m)=>{
    const c=20*q.z/q.x,v=60/c;
    close(164-(find(m,"box","red").at[1]+4),18*q.x);
    needle(m,368,82,113,c,0,100,"hot");needle(m,368,155,113,v,0,18,"blue");
    close(q.ys[0]*q.ys[1],60);
    close(find(m,"rod","glow",r=>r.a[2]===20).r,.65+1.25/q.z);
  },
  ["triboelectric"]:(q,m)=>{
    const mass=n=>12.8*(1-exp(-.0375*n)),v=mass(q.x+1)-mass(q.x);
    needle(m,371,109,122,v,0,.5);close(q.ys[0],v);
    assert.equal(forms(m,"box","laser").length,2*forms(m,"box","ray").length);
    if(abs(v-.2)<.05)close(find(m,"box","glow").at[0],371+1000*(v-.2));
  },
  ["current-field"]:(q,m)=>{
    const x=125+16*q.x,v=q.ys[0];close(part(m,"x").at[0],x);
    needle(m,374,97,117,v,-90,90);
    close(find(m,"rod","glow",r=>r.end===0).b[1],111-.85*v);
    const [u,w]=find(m,"ball","sun").at;close(u,328+90/q.x);close(w,175-.405*v);
  },
  ["lorentz"]:(q,m)=>{
    const [u,e,v]=[[4,2,80],[1,1,100],[2,1,120],[4,1,45],[3,1,90]][q.i],r=.10364*u*v/e;
    close(q.ys[0],r);needle(m,375,106,118,PI*r/v,0,1.5);
    const [x,y]=find(m,"ball","red").at;close(x,214);close(y,186-4.8*r);
    close(find(m,"rod","ray",r=>r.end===0).b[0],214-.27*v);
    close(find(m,"rod","sun",r=>r.end===0).b[1],y+.19*v*e);
  },
  ["induction"]:(q,m)=>{
    const t=(part(m,"z").at[0]-76)/1.72,p=(113-part(m,"x").at[1])/14;
    close(p,q.x);close(t,q.z);needle(m,357,161,128,-50*p/t,-20,20);
    if(q.x)close(find(m,"rod","glow",r=>r.end===0).b[0],348+13*p);
    else assert.equal(forms(m,"hoop","glow").length,1);
  },
  ["lenz"]:(q,m)=>{
    const d=1-q.i%3,s=q.i<3?1:-1;
    needle(m,370,111,119,-s*d,-1.35,1.35);
    close(find(m,"box","red").at[0],115+24*d+23*s);
    close(part(m,"x").at[0],114+48*d);
  },
  ["ac-generator"]:(q,m)=>{
    const f=q.z/60,v=.005*q.x*2*PI*f;
    close(q.ys[0],f);close(q.ys[1],v);
    const trace=find(m,"path","glow").points;
    for(let i=0;i<trace.length;i+=7)close(trace[i][1],108-2*v*sin(PI*i*f/96));
    close(part(m,"z").at[0],281+.37*(q.z-120));
  },
  ["transformer"]:(q,m)=>{
    const v=12*q.z/q.x,i=v*v/6/12;
    close(q.ys[0],i);needle(m,378,123,109,Math.log2(i),-5,5);
    close(find(m,"box","glow").at[0],333+9*(Math.log2(i)+5));
    close(find(m,"path","glow").points[32][1],126+v);
  },
  ["mass-spec"]:(q,m)=>{
    const d=q.ys[0],hit=find(m,"box","sun",o=>o.at[0]===246).at[1];
    close((190-hit)/3.3,d);close(part(m,"x").at[0],79+4*(q.x-10));
    const a=find(m,"path","glow").points;
    close(a[32][0]-250,(190-hit)/2);
    close(find(m,"box","sun",o=>o.h===22).at[0],67+26*(d%5));
  },
  ["ampere-force"]:(q,m)=>{
    const f=q.x%180?.3*sin(q.x*PI/180):0;
    needle(m,372,105,107,f,0,.3);
    const [x,y]=part(m,"x").at;close(hypot(x-172,y-119),76);
    if(f>0){
      close(find(m,"rod","glow",o=>o.a[0]===310).b[1],119+76*f/.3);
      close(find(m,"hoop","glow").r,8+45*f);
    }else assert(!forms(m,"hoop","glow").length);
  },
  ["motional-emf"]:(q,m)=>{
    const e=.5*q.x*q.z;close(q.ys[0],e);needle(m,361,92,132,e,-2,2);
    close(find(m,"rod","copper").a[0],159+18*q.x);
    if(e)close(find(m,"ball","red").at[1],103-39*Math.sign(e));
    else assert(!forms(m,"ball","red").length);
  },
  ["rail-rods"]:(q,m)=>{
    const a=56+64*q.x,b=152+64*q.z,d=(b-a)/32,i=abs(q.z-q.x)/2;
    close(q.ys[0],d);close(q.ys[1],i);
    close(find(m,"box","hot").at[0],a);close(find(m,"box","mint").at[0],b);
    close(find(m,"box","glow").at[0],291+82*i);
    if(i)assert.equal(Math.sign(find(m,"rod","glow",r=>r.end===0&&r.a[1]===98).b[0]-(b+a)/2),Math.sign(q.x-q.z));
    else assert(!forms(m,"rod","glow").length);
  },
  ["coil-torque"]:(q,m)=>{
    const a=q.x*PI/180,v=.3*sin(a)-.1*a;
    needle(m,359,92,133,v,-.2,.2);close(q.ys[0],v);
    close(part(m,"x").at[0],161+77*cos(a));
    if(v>=.15)close(find(m,"box","glow").at[0],347+7000*(v-.15));
    if(v<0)assert(find(m,"rod","glow",r=>r.a[1]===171).b[0]<find(m,"rod","glow",r=>r.a[1]===171).a[0]);
  },
  ["hall-effect"]:(q,m)=>{
    close(part(m,"x").at[0],162+93*q.x);
    needle(m,366,94,123,q.ys[0],-6,6);
    close(find(m,"box","glow").at[0],366+9*q.ys[0]);
    assert.equal(forms(m,"hoop","ray").length,q.x===0?0:8);
    assert.equal(forms(m,"rod","ray").length,q.x===0?0:q.x>0?8:16);
  },
  ["current-balance"]:(q,m)=>{
    const f=.5*.18*q.x,d=max(0,.03*9.8-f);
    needle(m,362,105,122,d,0,.3);close(q.ys[0],d);
    close(find(m,"box","dark",r=>r.h===53).at[1],111-155*max(0,f-.294));
    assert.equal(forms(m,"ball","sun").length,d===0?1:0);
    if(d<=.045)close(find(m,"box","glow").at[0],322+2000*d);
  },
  ["eddy-current"]:(q,m)=>{
    const u=q.x/.45,v=4*exp(-.25*u),x=85+174*(4-v)/u,w=q.x*v*v;
    close(q.ys[0],w);needle(m,369,99,116,w,0,6);
    close(find(m,"box","dark",o=>o.h===18).at[0],x);
    close(find(m,"rod","glow",o=>o.end===0).b[0],x+21*v);
    if(w>=5.2)close(find(m,"box","sun").at[0],324+920*(w-5.2));
  },
  ["em-polarization"]:(q,m)=>{
    const a=q.x*PI/180,c=q.x===90?0:cos(a),w=100*c*c;
    close(q.ys[0],w);
    const b=forms(m,"rod","copper")[1].b;close(b[0],244+68*sin(a));close(b[1],116-68*c);
    close(find(m,"ball","glow").at[1],116-68*c*c);
    if(w>0)close(find(m,"box","glow",o=>o.w===32).h,1.2*w);
    if(w<=20)close(find(m,"box","glow",o=>o.w===4).at[0],345+3.2*w);
  },
  ["antenna-resonance"]:(q,m)=>{
    const L=q.x+q.z,f=7500/L;
    close(q.ys[0],f);close(part(m,"x").at[0],69+3.13*q.x);close(part(m,"z").at[0],69+3.13*L);
    const p=find(m,"path","glow").points;close(p[0][1],46);close(p.at(-1)[1],109);
    close(find(m,"path","ray").points[18][1],105-29*sin(PI*f/360));
  },
  ["compass-field"]:(q,m)=>{
    const [e,n]=[[15,0],[10,-25],[20,30],[30,0],[10,-35]][q.i],a=Math.atan2(e,n+30);
    close(q.ys[0],a*180/PI);
    const r=find(m,"rod","red",o=>o.end===.7);close(r.b[0]-339,61*sin(a));close(r.b[2],-61*cos(a));
    const b=find(m,"rod","glow",o=>o.end===0).b;
    close(b[0],95+2*e);close(b[2],37-2*(n+30));
  },
  ["electromagnet"]:(q,m)=>{
    const f=q.x*q.z,w=.01*q.x*q.z*q.z;
    close(q.ys[0],f);close(q.ys[1],w);
    close(forms(m,"coil","copper").length,q.x/50);
    close(find(m,"box","glow").w,.08*f);
    close(find(m,"box","sun").w,96*log(1+w)/log(49));
  },
  ["dc-motor"]:(q,m)=>{
    const w=(6-q.x/.05)/.05,p=q.x*w;
    close(q.ys[0],p);needle(m,353,92,139,p,0,10);
    close(find(m,"hoop","brass").at[1],136-.29*w);
    if(p>1e-8){const a=find(m,"box","glow");close(a.w*a.h,120*p);}
    else assert(!forms(m,"box","glow").length);
  },
  ["tangent-galvanometer"]:(q,m)=>{
    const a=Math.atan(q.x/100),v=find(m,"rod","red",r=>r.end===.7);
    close(q.ys[0],180*a/PI);close(v.b[0]-227,45*sin(a));close(v.b[2],-45*cos(a));
    const b=find(m,"rod","glow",o=>o.end===0).b;
    close((b[0]-322)/(4-b[2]),Math.tan(a));
  },
  ["cyclotron-frequency"]:(q,m)=>{
    const f=q.ys[0],trace=find(m,"path","glow").points;
    close(part(m,"x").at[0],62+91*q.x);
    close(find(m,"box","sun").at[0],251+6.5*f);
    for(let i=0;i<trace.length;i+=9)close(trace[i][1],113-33*sin(2*PI*i*f/(176*3)));
    close(find(m,"ball","sun").at[1],113-33*sin(2*PI*f/3));
  },
  ["mutual-induction"]:(q,m)=>{
    const [d,t]=[[-2,40],[1,10],[0,20],[-1,10],[3,60]][q.i],v=-40*d/t;
    close(q.ys[0],v);close(find(m,"path","sun",o=>o.points[0][0]===50).points[2][1],118-14*d);
    if(v){
      const o=find(m,"box","blue");
      close(o.w/2.4,t);close((118-o.at[1])/5,v);close(o.w*o.h*Math.sign(v)/24,-40*d);
    }else assert(!forms(m,"box","blue").length);
  },
  ["biot-savart-axis"]:(q,m)=>{
    const R=.01*q.x,v=1e6*4e-7*PI*50*.8*R**2/(2*(R**2+.05**2)**1.5);
    close(v,q.ys[0]);needle(m,354,103,120,v,0,200);
    const coil=find(m,"hoop","copper"),p=find(m,"ball","hot");
    close(coil.r,5.15*q.x);close(p.at[0]-166,5*5.15);
    if(v>=180)close(find(m,"box","glow").at[0],302+104*(v-180)/15);
  },
  ["solenoid-field"]:(q,m)=>{
    const x=(part(m,"x").at[0]-165)/8.5;
    const g=u=>u/hypot(u,.02),v=.2*PI*(g(.01*x+.08)-g(.01*x-.12));
    close(q.x,x);close(q.ys[0],v);needle(m,372,104,116,v,0,1.3);
    if(x===-8||x===12)close(v,.2*PI*20/hypot(20,2));
  },
  ["em-spectrum"]:(q,m)=>{
    const w=[300/1.5,210,300/30,3,300000/100,.3/.5][q.i],span=[1000,1000,50,10,10000,3][q.i];
    close(q.ys[0],w);
    const a=find(m,"path","sun").points;close(a[2][0]-a[1][0],228*w/span);
    close(find(m,"path","glow").points[38][1],121-25*sin(.5*PI*span/w));
    close(find(m,"box","glow").at[0],185+45.5*Math.log10(2*w));
  },
  ["photoelectric"]:(q,m)=>{
    const pass=q.ys[0]===1;
    close(part(m,"x").at[0],67+18*(q.x-5));
    assert.equal(forms(m,"ball","glow").length,pass?2:0);
    assert.equal(forms(m,"rod","glow").some(r=>r.a[0]===311&&r.b[0]===385),pass);
    const o=find(m,"rod",pass?"glow":"chalk",r=>r.r===6&&r.a[2]>42);
    close(o.a[1],pass?176:193);close(o.a[0],238+23*(q.x-5));
    assert(!forms(m,"ball","glow").some(o=>o.at[0]<311));
  },
  ["halflife"]:(q,m)=>{
    const net=160/2**(q.x/3);
    needle(m,361,74,128,net+20,0,200);
    assert.equal(forms(m,"rod","sun").length,8);
    assert.equal(forms(m,"rod","glow").length,Math.round(net/2.5));
    close(find(m,"box","glow").w,.56*net);
  },
  ["millikan"]:(q,m)=>{
    const n=3.2e-14*q.x*.001/(1.6e-19*q.z),valid=abs(n-Math.round(n))<1e-8;
    close(q.ys[0],n);close(find(m,"box","glow").at[0],308+5*n);
    assert.equal(forms(m,"hoop","glow").length,valid?1:0);
    close(find(m,"rod","ray",r=>r.a[1]===197).b[0],99+125*q.z/q.x/400);
    if(!valid)close(find(m,"box","sun").at[0],314+88*(n%1));
  },
  ["rutherford"]:(q,m)=>{
    const a=1.44*79/5,d=2*Math.atan(a/q.x),v=cos(d);
    needle(m,367,95,121,d*180/PI,0,180);
    const p=find(m,"path","glow").points[50];
    close(hypot(p[0]-194,p[1]-181)/.6,a+hypot(q.x,a));
    close(find(m,"box","sun").at[0],367+50*min(1,max(-1,8*v)));
  },
  ["blackbody"]:(q,m)=>{
    const peak=2898000/q.x,L=q.z**2*(q.x/6000)**4;
    close(q.ys[0],peak);close(q.ys[1],L);
    close(part(m,"z").at[0]-132,q.z*25);
    close(find(m,"box","glow").at[0],254+6.5*L);
    const [x,y]=find(m,"path","glow").points[64],r=580/peak;
    close(x,333);close(y,149-79*Math.expm1(4.965)/(r**5*Math.expm1(4.965/r)));
  },
  ["radiation-shielding"]:(q,m)=>{
    const rate=5+160/2**(q.x/2),w=find(m,"prism","steel").xy;
    close((113-w[0][1])*(w[2][0]-w[0][0])/(w[1][1]-w[0][1]),11*q.x);
    needle(m,362,92,121,rate,0,180);
    close((forms(m,"rod","uv")[1].r/3.6)**2,(rate-5)/160);
    if(rate<=25)close(find(m,"box","glow").at[0],312+5*(rate-5));
  },
  ["cathode-ray-em"]:(q,m)=>{
    const v=50*q.x,b=[1,1,2,2,3,2][q.i]*.001,r=100*sqrt(2*v/1.759e11)/b;
    close(q.ys[0],r);close(find(m,"box","glow").at[0],382-46*r);
    const a=find(m,"path","glow").points;
    close(a[0][0],382);close(a[25][1],122+23*r);close(a.at(-1)[0],382);
  },
  ["spectroscopy"]:(q,m)=>{
    const [a,b]=[[1,3],[3,6.1],[.5,2],[1.2,3.7],[2,6]][q.i],w=1240/(b-a);
    close(q.ys[0],w);close(find(m,"ball","sun").at[1],45+23*b);
    const lines=forms(m,"box").filter(o=>o.at[0]>245&&o.at[2]===22);
    assert.equal(lines.length,w<380||w>=760?6:1);
    for(const o of lines)close(o.at[0],246+.268*(w-200));
  },
  ["solar-cell"]:(q,m)=>{
    const p=.5*.2*q.x,e=p*q.z;
    close(q.ys[0],e);assert.equal(forms(m,"box","blue").length,q.x);
    const a=find(m,"box","glow");close(a.w*a.h,780*e);
    close(find(m,"rod","sun").b[0],321+13*e);
  },
  ["geiger-statistics"]:(q,m)=>{
    const mean=5*q.x,v=100/sqrt(mean),a=find(m,"path","glow").points;
    const i=a.findIndex(p=>p[0]===190);close(a[i][1],75);close(a[i-1][1],75);
    close((149-a[i+1][1])/74,mean/(mean+1));
    close(find(m,"path","sun").points[2][0]-190,2.6*v);
    if(v<=6.5)close(find(m,"box","glow").at[1],199-20*(v-4));
  },
  ["atom-structure"]:(q,m)=>{
    const e=q.x-q.z;
    assert.equal(forms(m,"ball","blue").length,q.z);
    assert.equal(forms(m,"rod","steel").filter(r=>r.a[1]===76&&r.b[1]===89).length,min(q.x,q.z));
    close(find(m,"box",e<0?"ray":e>0?"laser":"glow",o=>o.w===5).at[0],332+15*e);
  },
  ["bohr-hydrogen"]:(q,m)=>{
    const [n,s]=[[3,2],[6,3],[2,1],[4,2],[5,4]][q.i],e=13.6*(1/s**2-1/n**2);
    close(q.ys[0],e);
    const [x,y]=part(m,"x").at;close(hypot(x-145,y-117),13.5*n);
    const a=find(m,"ball","sun").at;close(hypot(a[0]-145,a[1]-117),13.5*s);
    close(find(m,"path","glow").points[45][1],91-31*sin(.5*PI*e));
  },
  ["matter-wave"]:(q,m)=>{
    const w=1.227/sqrt(q.x),d=w*q.z/.2;
    close(q.ys[0],d);close(q.ys[1],w);close(part(m,"z").at[0],147+166*q.z);
    const lines=forms(m,"rod","glow").filter(r=>r.a[2]===-22);
    const a=forms(m,"path","ray");close(a[1].points[13][0]-a[0].points[13][0],64*w);
    close(lines[1].a[1]-lines[0].a[1],29*d);
    close(find(m,"box","glow").at[0],222+97*d);close(find(m,"box","ray").at[0],222+700*w);
  },
  ["x-ray-tube"]:(q,m)=>{
    const w=q.ys[0],x=250+162*w/140;
    close(part(m,"x").at[0],65+2.5*(q.x-10));
    close(find(m,"path","ray").points[0][0],x);
    close(forms(m,"box","sun")[0].at[0],x);
    close(forms(m,"box","sun")[1].at[0],258+12*(w%10));
  },
  ["mass-energy"]:(q,m)=>{
    const E=[2*3600,4.5*1000,3*20*60,.01*1e6,8*10*60][q.i],m0=E/(3e8)**2*1e15;
    close(q.ys[0],m0);close(find(m,"box","glow").at[0],273+.9*m0);
    const o=find(m,"rod","brass",v=>v.r===4.2);close(hypot(o.a[0]-o.b[0],o.a[1]-o.b[1]),284);
    close(o.b[1]-o.a[1],.264*m0);
  },
  ["nuclear-chain-reaction"]:(q,m)=>{
    let a=100;
    for(let i=0;i<=5;i++){
      const h=find(m,"rod",i===5?"glow":"blue",o=>o.r===13&&o.a[0]===143+49*i);
      close(h.a[1]-h.b[1],.39*a);if(i<5)a*=q.x;
    }
    close(q.ys[0],a);if(abs(a-200)<=40)close(find(m,"box","glow").at[0],303+2*(a-200));
  },
};
for(let n=1;n<=3;n++){
  if(partial&&!fs.existsSync(path.join(root,"js/missions/measure-em-"+n+".js")))continue;
  const before=B.models.size;
  new Function("window",src("measure-em-"+n))(app);
  if(!partial)assert.deepEqual([...B.models.keys()].slice(before),ids.slice(24*(n-1),24*n).map(id=>"measure-"+id));
}
if(!partial){
  assert.equal(ids.length,71);
  assert.deepEqual(Object.keys(verify),ids);
}
const pt=(p,d=3)=>Array.isArray(p)&&p.length===d&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<1e4);
// Use each instrument's viewing basis. A horizontal compass has both
// adjustments at a fixed height, which is degenerate in plain x/y.
function projected({az,el,at,span}){
  const a=az*PI/180,e=el*PI/180;
  return pos=>{
    const [x,y,z]=at.map((n,i)=>pos[i]-n),u=sin(a)*x+cos(a)*z;
    const w=880-cos(e)*u+sin(e)*y;
    return [.5+880*(cos(a)*x-sin(a)*z)/(span*w),.5+880*(sin(e)*u+cos(e)*y)/(340*w),0,w];
  };
}
let inspected=0,sameness=0,paired=0,animated=0,subjects=0,readings=0,frames=0,manual=0,paths=0,peak=0;
function inspect(spec,q,model){
  const {forms,parts,camera}=model;
  peak=max(peak,forms.length);
  assert(pt(camera.at)&&Number.isFinite(camera.az+camera.el+camera.span)&&camera.span>0);
  assert(forms.length>=8&&parts.length>=2&&parts.length<=6);
  for(const o of forms){
    assert(palette.has(o.mat),"unknown material "+o.mat);
    for(const p of ["at","a","b","normal"])if(o[p])assert(pt(o[p]),"bad point");
    for(const p of ["r","ry","rz","w","h","d","t","end","n","roll","yaw","pitch"])if(p in o){
      assert(Number.isFinite(o[p]),"bad dimension");
      if(!["roll","yaw","pitch","end"].includes(p))assert(o[p]>0,"negative dimension");
    }
    if(o.xy)assert(o.xy.length>2&&o.xy.every(p=>pt(p,2)));
    if(o.profile)assert(o.profile.length>1&&o.profile.every(p=>pt(p,2)&&p[0]>=0));
    if(o.points)assert(o.points.length>1&&o.points.every(p=>pt(p)));
  }
  const active=new Set();
  for(const p of parts){
    assert(p.label?.trim()&&pt(p.at));
    if(p.key==null)continue;
    assert(!active.has(p.key),"duplicate "+p.key);active.add(p.key);
    if(!p.kind)continue;
    assert(["x","z","xz"].includes(p.key));
    assert(p.points.length>1&&p.points.every(v=>pt(v,5)));
    const g=B.guide(p,projected(camera),480,340);assert(g,"collapsed track "+p.key);
    const current=g.read(0,0).value;
    close(current[0],p.key==="z"?q.j:q.i);
    if(p.key==="xz")close(current[1],q.j);
    else{
      const stops=p.key==="x"?q.xs:q.zs;
      for(let i=0;i<stops.length;i++){
        const index=p.points.findIndex(a=>a[3]===i);
        assert(index>=0,"unreachable stop "+i);
        const [x,y]=g.track[index],value=g.read(x-g.start.x,y-g.start.y).value;
        close(value[0],i);close(value[1],0);
      }
    }
    paths++;
  }
  assert(active.has("read"));
  assert(active.has("xz")||active.has("x")||q.xs.every((_,i)=>active.has("x"+i)));
  if(q.zs.length)assert(active.has("xz")||active.has("z")||q.zs.every((_,i)=>active.has("z"+i)));
  else assert(![...active].some(key=>key.includes("z")));
  frames++;
}
for(const id of Object.keys(verify)){
  const spec=PL.cases.get(id),dual=PL.two(spec);
  const xs=spec.xs.map(a=>a.n),zs=dual?spec.zs.map(a=>a.n):[];
  const settings=(v,k)=>{
    const {i,j,x,z,ys}=PL.read(spec,v,k);
    return {i,j:dual?j:0,x,z:dual?z:null,ys};
  };
  let moving=false,hasReference=false;
  const inputs=new Set();
  for(let key=0;key<PL.count(spec);key++){
    let unmeasured;const outputs=new Map();
    for(let variant=0;variant<(spec.kind==="B"?PL.variants(spec):1);variant++){
      const data=settings(variant,key),ref=settings(variant,(key+PL.count(spec)-1)%PL.count(spec));
      const state={...data,xs,zs};
      try{
        let first,observed,superposed;
        for(const [show,t,reference] of [[false,0,null],[false,0,ref],[true,0,ref],[true,.37,ref],[true,1,ref],[true,1,null]]){
          const q={...state,ys:show?data.ys:null,show,t,reference};
          const exact=JSON.stringify(q),model=build(id,q);
          inspect(spec,q,model);
          if(structure[id]){structure[id](q,model);inspected++;}
          assert.equal(JSON.stringify(q),exact,"model mutated measurement");
          if(!show){
            if(!unmeasured)unmeasured=model;
            else assert.deepEqual(model,unmeasured,"unmeasured instrument leaked a result");
          }
          if(show&&t===0)first=JSON.stringify(model.forms);
          if(show&&t===.37&&JSON.stringify(model.forms)!==first)moving=true;
          if(show&&t===1&&reference){
            superposed=JSON.stringify(model.forms);if(first!==superposed)moving=true;
          }
          if(show&&t===1&&!reference){
            observed=JSON.stringify(model.forms);
            assert(observed!==JSON.stringify(unmeasured.forms),"no response to measurement");
            if(observed!==superposed)hasReference=true;
            const output=JSON.stringify(q.ys);
            if(outputs.has(output)){assert(observed===outputs.get(output),"blind sample leaked through material or motion");sameness++;}
            else outputs.set(output,observed);
            verify[id](q,model);manual++;
          }
        }
        assert(first&&observed&&superposed);readings++;
      }catch(e){
        console.error(id,"setting",key,"specimen",variant);throw e;
      }
    }
    const shape=JSON.stringify(unmeasured.forms);
    assert(!inputs.has(shape),id+" indistinguishable settings");inputs.add(shape);
  }
  assert(hasReference,id+" lacks comparison");paired++;
  assert(moving,id+" lacks replay");animated++;
  subjects++;
}
// Paired readings that would be missed if testing only neighbouring
// setting indices. These checks also run against re-ordered trigger paths.
if(!partial){
  const compare=(id,x,b,v=0,t=1)=>{
    const spec=PL.cases.get(id),xs=spec.xs.map(a=>a.n);
    assert(!PL.two(spec));assert(xs.includes(x)&&xs.includes(b));
    const get=u=>{const i=xs.indexOf(u);return {i,j:0,x:u,z:null,ys:PL.read(spec,v,i).ys}};
    const state={...get(x),show:true,xs,zs:[],reference:get(b),t};
    const first=build(id,state);
    assert.deepEqual(build(id,state),first,id+" non-deterministic reference");
    return first;
  };
  const joined=compare("equipotential-mapping",2,5),split=compare("equipotential-mapping",4,5);
  assert(forms(joined,"rod","glow").some(a=>a.a[2]===14&&a.b[2]===14));
  assert(!forms(split,"rod","glow").some(a=>a.a[2]===14&&a.b[2]===14));
  const winding=compare("solenoid-field",12,-8);
  const probe=c=>find(winding,"rod",c,o=>o.end===0).b[0];
  close(probe("glow")-probe("uv"),20*8.5);
  for(let v=0;v<4;v++){
    const opposite=compare("hall-effect",1,-1,v),same=compare("hall-effect",1,.5,v);
    close(find(opposite,"ball","sun",o=>o.r===4).at[0],366+9*.6);
    assert(!forms(same,"ball","sun").some(o=>o.r===4));
    for(const f of [5,6,7,8,9,10,11,12]){
      const id="photoelectric",before=compare(id,f,5,v,.3),after=compare(id,f,5,v,1);
      const work=[2.3,2.9,3.68,4.3][v],event=.414*f-work>.5;
      assert.equal(forms(before,"ball","glow").length,0);
      assert.equal(forms(after,"ball","glow").length,event?2:0);
      if(!event)assert(!after.forms.some(o=>o.mat==="glow"&&o.at?.[0]>=300));
    }
  }
  const circles=compare("cathode-ray-em",4,1);
  const prior=find(circles,"hoop","uv"),now=find(circles,"path","glow");
  close(now.points[50][0],prior.at[0]-prior.r);
  const beta=n=>find(compare("rutherford",n,4),"box","sun").at[0]-367;
  assert(beta(22)<0&&beta(23)>0);
  const ripple=compare("em-spectrum",2,1),range=compare("em-spectrum",3,1);
  assert.equal(forms(ripple,"path","uv").length,1);
  assert.equal(forms(range,"path","uv").length,0);
  const transit=(name,value,old)=>find(compare(name,value,old),"path","glow").points;
  const bins=transit("geiger-statistics",80,75);
  assert(bins.length>80&&bins[bins.findIndex(p=>p[0]===190)-1][1]===75);
  const thin=find(compare("radiation-shielding",8,7),"box","glow");
  close(thin.at[0],362);
}
if(!partial)assert(Object.keys(structure).every(id=>ids.includes(id)));
console.log("EM wiring and geometry",Object.keys(structure).length,"models,",inspected,"frame checks");
console.log("EM measurement",subjects,"models,",readings,"settings and samples,",frames,"frames,",paths,"calibrated paths,",manual,"physics checks,",peak,"maximum forms,",animated,"animated,",paired,"paired,",sameness,"identical-output checks");
