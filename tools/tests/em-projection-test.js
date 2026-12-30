// Visual evidence in the electrical and modern physics measurement diagrams.
// Exercise the real SVG renderer and its node reuse between successive frames.
// Run with node tools/tests/em-projection-test.js from the repository root.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=path.join(process.env.PL_ROOT||path.resolve(__dirname,"../.."),"js/missions");
class Mark{
  constructor(localName){this.localName=localName;this.children=[];this.attrs={};}
  getAttribute(k){return this.attrs[k];}
  setAttribute(k,s){
    assert(!/undefined|NaN|Infinity/.test(s),k+"="+s);
    this.attrs[k]=s;
  }
  append(o){o.p=this;this.children.push(o);}
  replaceWith(o){o.p=this.p;this.p.children[this.p.children.indexOf(this)]=o;}
  get lastChild(){return this.children.at(-1);}
  remove(){this.p.children.pop();}
}
const context=vm.createContext({window:{},document:{createElementNS:(_,tag)=>new Mark(tag)}});
for(const name of ["engine","em","scene","em-scene"]){
  vm.runInContext(fs.readFileSync(path.join(source,name+".js"),"utf8"),context,{filename:name});
}
const kit=context.window.ProbeLab,{art}=kit,svg=new Mark("svg");
const {mint,gold,blue,red,violet,ink,dim,steel,bg}=art.tools;
const {abs,min,max,sin,cos,exp,sqrt,PI,hypot,round,log10}=Math;
const near=(a,b,e=1e-7)=>abs(a-b)<=e;
const close=(a,b,e)=>assert(near(a,b,e),a+" vs "+b);
const degree=a=>a*PI/180;
const find=(arr,fn)=>{const el=arr.find(fn);assert(el,"missing feature");return el;};
const arrows=(v,c)=>v.polygons.filter(p=>p.fill===c&&p.points.length===3).map(p=>p.points[0]);
const circ=(v,c,r)=>find(v.circles,o=>o.fill===c&&near(o.r,r));
const rect=(v,c,y)=>find(v.rects,o=>o.fill===c&&near(o.y,y));
const line=(v,c,x,y)=>find(v.lines,o=>o.stroke===c&&near(o.x1,x)&&near(o.y1,y));
const curve=(v,c,n)=>find(v.curves,o=>o.stroke===c&&(!n||o.points.length===n)).points;
const dialNeedle=(v,c,x,y,k,r)=>{
  const a=line(v,c,x,y);close(a.x2,x+(r-3)*sin(k*1.28));close(a.y2,y-(r-3)*cos(k*1.28));
};
function inspect(){
  const v={circles:[],curves:[],rects:[],lines:[],polygons:[],labels:[]};
  function point(x,y){
    assert(x>=-.01&&x<=480.01&&y>=-.01&&y<=160.01,"off canvas "+[x,y]);
  }
  for(const o of svg.children){
    const a=Object.fromEntries(Object.entries(o.attrs).map(([k,v])=>[k,Number.isFinite(+v)?+v:v]));
    switch(o.localName){
      case "circle":
        point(a.cx-a.r,a.cy-a.r);point(a.cx+a.r,a.cy+a.r);
        assert(a.r>=0);v.circles.push(a);break;
      case "rect":
        point(a.x,a.y);point(a.x+a.width,a.y+a.height);
        assert(a.width>=0&&a.height>=0);v.rects.push(a);break;
      case "polyline":case "polygon":
        a.points=a.points.split(" ").map(z=>z.split(",").map(Number));
        assert(a.points.length>=2);for(const p of a.points)point(...p);
        v[o.localName==="polyline"?"curves":"polygons"].push(a);break;
      case "line":
        point(a.x1,a.y1);point(a.x2,a.y2);v.lines.push(a);break;
      case "text":
        a.s=o.textContent;assert(a.s&&!/NaN|undefined|Infinity/.test(a.s));
        point(a.x,a.y);v.labels.push(a);break;
      default:throw Error(o.localName);
    }
  }
  return v;
}
const verify={
  "coulomb"(q,v){
    const a=390-30*q.x,b=390;
    close(circ(v,red,17).cx,a);close(circ(v,steel,16).cx,b);
    const [left,right]=arrows(v,mint);close(a-left[0],right[0]-b);
    assert.equal(Math.sign(a-left[0]),Math.sign(q.y));
    close(circ(v,mint,3.5).cx,261+2.5*q.y);
  },
  "ohms"(q,v){
    const I=12/(6+q.x);
    close(rect(v,violet,79).width,138*6/(6+q.x));
    const [tap,needle]=arrows(v,mint);close(tap[0],204+34*I);
    close(q.y,I*I*q.x);close(needle[1],q.y>=5.75?121-320*(q.y-5.75):141);
  },
  "iv-measurement"(q,v){
    const o=circ(v,mint,5);close(o.cx,281+23*q.x);close(o.cy,131-1.25*q.y);
    assert(!v.circles.some(c=>c.cx===281));
    assert(!v.lines.some(l=>l.stroke===mint&&l.x1!==l.x2&&l.y1!==l.y2));
    close(line(v,mint,281,o.cy).x2,o.cx);
  },
  "closed-circuit-emf"(q,v){
    const gap=line(v,gold,201,32);
    close(gap.y2,q.x?32:14);
    close(circ(v,mint,3.5).cy,30+40*(6-q.y));
    if(!q.x)assert(!v.rects.some(o=>o.fill===blue));
    else close(rect(v,blue,30).height,40*(6-q.y));
  },
  "resistors"(q,v){
    const g=[[],[1/6,1/12],[1/9,1/12],[1/3,1/6,1/12],[1/3,1/6]][q.x];
    const total=g.reduce((a,b)=>a+b,0);
    close(q.y,1/total+[0,3,0,0,12][q.x]);
    for(const p of g)assert(v.labels.some(o=>o.s===round(100*p/total)+"%"));
    assert.equal(v.circles.filter(o=>o.r===3.4).length,2*g.length);
  },
  "capacitor"(q,v){
    const f=1-exp(-q.x/.6);
    close(q.y,72*f**2);
    if(q.x){close(rect(v,blue,52).width,157*f);close(rect(v,mint,107).width,157*f**2);}
    assert.equal(find(v.circles,o=>o.r===16).fill,q.y>=36?gold:bg);
    close(line(v,gold,377.5,99).y2,127);
  },
  "wheatstone"(q,v){
    assert.deepEqual(v.polygons[0].points,[[233,14],[39,80],[233,146],[427,80]]);
    const a=36/(q.x+6),b=36/(q.z+6);
    close(line(v,red,16,120).y2,120-12*a);close(line(v,blue,451,120).y2,120-12*b);
    close(q.y,a-b);dialNeedle(v,mint,233,84,(a-b)/2.5,33);
  },
  "e-deflection"(q,v){
    close(q.y,.3562*q.z/q.x**2);close(q.w,9/q.x);
    const path=curve(v,mint,43);close(rect(v,blue,100).y-rect(v,red,44).y-8,48);
    for(const [x,y]of path)close(y,76-2.4*q.y*((x-74)/216)**2);
    close(circ(v,mint,4.5).cx,74+216*min(1,2.25*q.t/q.w));
    close(circ(v,mint,5).cy,141-48*q.y);close(circ(v,blue,4.5).cx,74+96*q.w);
  },
  "circuit-sandbox"(q,v){
    close(arrows(v,mint)[0][0],183-41*q.w);
    const R=[0,6,12,3][q.x],I=9/(R+q.z),U=I*R/(q.x===2?2:1);
    close(q.y,U);close(q.w,I);
    assert.equal(v.circles.filter(o=>o.fill===gold&&near(o.r,1.95*U)).length,q.x===1?1:2);
    close(find(v.circles,o=>o.cy===132&&o.r===4).cx,340+12*U);
    dialNeedle(v,I<1?mint:red,394,69,I/1.25-1,43);
  },
  "kirchhoff"(q,v){
    const a=rect(v,blue,129),b=rect(v,gold,129);
    close(a.x+a.width,b.x);close(b.width,56*12/q.x);
    const total=find(v.circles,o=>o.cy===120);
    close(total.cx-b.x-b.width,56*(q.y-1-12/q.x));
    assert(!v.circles.some(o=>o.fill===violet&&o.r===3));
  },
  "meter-loading"(q,v){
    const Rp=2*q.x/(2+q.x),ratio=2*Rp/(2+Rp);
    close(q.y,100*(1-ratio));
    close(line(v,mint,214,45).x2,214+217*ratio);
    close(line(v,blue,223,79).y2,131);
    if(q.y<=10)close(circ(v,mint,3.5).cx,347+10*q.y);
    else close(arrows(v,mint)[0][0],457);
  },
  "electrostatic-shield"(q,v){
    const E=q.x<5.5?0:20*(1+2*(5.5/q.x)**3);
    close(q.y,E);close(rect(v,gold,64).x+6,115+14*q.x);
    assert(!v.circles.some(o=>o.r>10));
    const p=line(v,mint,392,101);
    close(p.x2,392+48*cos(degree(210+2*E)));close(p.y2,101+48*sin(degree(210+2*E)));
    if(E)close(arrows(v,mint)[0][0],115+14*q.x+1.2*E);
    else assert(v.circles.some(o=>o.stroke===mint&&o.cy===45&&o.r===6));
  },
  "rl-transient"(q,v){
    const a=exp(-q.x/100),I=1-a;
    close(line(v,blue,222,130).x2,222+106*a);close(line(v,gold,222,130).y2,130-106*I);
    if(I){const p=find(v.rects,o=>o.stroke===mint);close(10*p.width*p.height/106**2,q.y);}
    close(arrows(v,mint)[0][1],q.y<2.3?139:126-360*(q.y-2.3));
  },
  "diode-rectifier"(q,v){
    const a=curve(v,mint,5),b=curve(v,mint,3);
    for(let i=1;i<=3;i+=2){
      close(a[i][0],a[i+1][0]);close(a[i][1]-a[i+1][1],18*q.w);
    }
    close(b[1][0]-b[0][0],118);close(b[1][1]-b[0][1],52*100/q.z);
    close(circ(v,gold,4.3).cy,130-52*(q.x-q.t*q.w-3.6));
  },
  "semiconductor-led"(q,v){
    assert.equal(v.curves.length,q.z);
    const d=v.rects[1].y-v.rects[0].y;close(d,30*q.x);
    close(circ(v,ink,4).cx,168+292*q.x*q.z/28);
    const a=v.curves[0].points,j=1;
    close(a[j][1],72-5*(q.z-1)+2.7*sin(2*PI*(q.x*2.2*j/(a.length-1)-q.t)));
  },
  "oscilloscope"(q,v){
    const waves=v.curves.filter(p=>p.stroke===mint),edges=arrows(v,red);
    close(q.y,2.5*q.x);close(q.w,6/q.z);
    for(const a of waves)for(const [x,y]of a.points){
      close(y,80-8*q.w*sin(2*PI*q.y*(x-50)/310));
      assert(y>=15.99999&&y<=144.00001);
    }
    assert.equal(edges.length,q.w<=8?0:q.y>.5?2:1);
    assert.equal(waves.length,q.w<=8?1:Math.floor(2*q.y)+1);
  },
  "electrostatic-induction"(q,v){
    const gap=[0,3,18,6,4][q.x],amp=[0,3,6,2,5][q.x];
    close(q.y,6*amp/(6+gap));close(rect(v,steel,28).x+86,288-9*gap);
    const tips=v.circles.filter(o=>o.fill===red);assert.equal(tips.length,2);
    close(tips[1].cx-tips[0].cx,100*sin(.26*q.y));
  },
  "electric-heating"(q,v){
    const pulse=rect(v,"#824830",127-q.y*92/30);
    close(30*pulse.height/92,q.x**2/6);close(pulse.width,127);
    close(arrows(v,mint)[0][0],113+9*q.x);
  },
  "household-circuit"(q,v){
    const blocks=arrows(v,mint);
    for(const [i,I]of [[0,q.y],[1,q.w]]){
      close(blocks[i][0],52+21*I);
      const sum=v.rects.filter(o=>o.fill!==steel&&o.y===41+51*i).reduce((n,o)=>n+o.width,0);
      close(sum,21*I);
    }
    close(q.y+q.w,14+(abs(q.x)+abs(q.z))/100);
  },
  "rlc-resonance"(q,v){
    const XL=.01*2*PI*q.x,XC=1e6/(2*PI*q.x),theta=Math.atan2(XL-XC,10);
    close(line(v,violet,264,138).x2,264+.96*XL);close(line(v,gold,264,138).x2,264-.96*XC);
    close(arrows(v,mint)[0][0],264+.96*(XL-XC));
    const u=circ(v,mint,4);close(u.cy,74-.28*q.y*sin(2*PI*q.x*q.t/600-theta));
    close(q.y,1000/hypot(10,XL-XC));
  },
  "voltage-divider"(q,v){
    const column=find(v.rects,o=>o.fill===mint);
    close(column.height,14*q.y);close(column.y,130-14*q.y);
    close(find(v.lines,o=>o.x1===389&&o.stroke===gold).y1,130-7*q.x);
    close(line(v,violet,230,80).y2,136);
    assert(v.labels.some(o=>o.s==="?"));
  },
  "rc-timer"(q,v){
    close(q.y,9*exp(-q.x/2));
    const doors=v.rects.filter(o=>o.stroke===blue);
    assert.equal(doors.length,2);assert(doors.every(o=>o.width===57));
    close(doors[1].x-doors[0].x-57,96*min(q.y/3,1));
    assert.equal(arrows(v,gold).length,q.y<3?2:0);
    close(arrows(v,mint)[0][1],134-12*q.y);
  },
  "electrolysis"(q,v){
    const [I,s]=[[1,300],[2,300],[3,300],[.8,600],[1,600],[1.5,600]][q.x-1];
    close(q.y,I*s*63500/(2*96485));
    const bars=v.rects.filter(o=>o.y===72&&o.fill==="#ce8357");
    close(bars[0].width+bars[1].width,35);close(bars[1].width,.1*q.y);
    close(arrows(v,mint).at(-1)[1],140-.34*q.y);
    assert.equal(v.circles.filter(o=>o.r===11).length,2);
  },
  "bode-low-pass"(q,v){
    for(const [f,n,h,c,s,out]of [[200,1.5,40,mint,5,q.y],[4000,12,113,gold,70,q.w]]){
      close(out,-10*q.z*log10(1+(f/q.x)**2));
      close(circ(v,c,3.2).cx,460+81*out/s);
      const a=v.curves.filter(o=>o.stroke===c);
      assert.equal(a.length,2);
      const amp=17*10**(out/20),phi=q.z*Math.atan(f/q.x);
      close(a[1].points[0][1],h+amp*sin(phi));
      close(a[1].points.at(-1)[1],h-amp*sin(2*PI*n-phi));
    }
  },
  "wire-resistivity"(q,v){
    const d=[.2,.5,.3,.8][q.x-1],l=[2,4,1,8][q.x-1];
    close(circ(v,"#c27a50",51*d).cx,397);
    close(find(v.rects,o=>o.fill==="#c27a50").width,31*l);
    close(q.y,1.68e-8*l/(PI*(d*.0005)**2)*1000);close(circ(v,mint,5).cx,94+.17*q.y);
  },
  "resistance-vs-temperature"(q,v){
    const h=circ(v,mint,3.5);close(h.cx,367+75*log10(q.y));
    if(q.y>=.75&&q.y<=1.25)close(circ(v,gold,3.5).cx,367+300*(q.y-1));
    else assert.equal(arrows(v,gold).length,1);
    assert(v.labels.some(o=>o.s==="kΩ"));
  },
  "equipotential-mapping"(q,v){
    const [x,y]=[[1,1],[3,1],[2,3],[5,2],[1,2],[4,4]][q.x-1];
    const p=circ(v,"none",8);close(p.cx,49+23*x);close(p.cy,132-23*y);
    close(q.y,x+2*y);dialNeedle(v,mint,393,91,q.y/6-1,53);
  },
  "electric-potential"(q,v){
    const a=1/q.x**2,b=4/(12-q.x)**2,s=122/(a+b),x=42+33*q.x;
    close(arrows(v,blue)[0][0]-x,a*s);close(x-arrows(v,violet)[0][0],b*s);
    close(rect(v,blue,82).width,81/q.x);close(rect(v,violet,82).width,324/(12-q.x));
    close(circ(v,gold,4.5).cx,x);close(circ(v,gold,4.5).cy,60);close(find(v.circles,c=>c.cy===76).cx,50+.09*q.y);
    if(q.y<=750)close(find(v.circles,c=>c.cy===119).cx,86+303*(q.y-660)/90);
    else close(arrows(v,mint)[0][0],394);
  },
  "parallel-plate-capacitor"(q,v){
    const r=find(v.rects,o=>o.fill===red),b=find(v.rects,o=>o.fill===blue);
    close(b.y-r.y-r.height,13*q.x);close(q.w*q.y,60);
    if(q.y<=50)close(circ(v,blue,4.5).cx,340+116*q.y/50);
    else assert.equal(arrows(v,blue).length,4);
    close(circ(v,gold,4.5).cx,340+116*q.w/18);close(circ(v,mint,4.5).cx,340+116/q.z);
  },
  "triboelectric"(q,v){
    const Q=n=>12.8*(1-exp(-.0375*n)),d=Q(q.x+1)-Q(q.x);
    close(q.y,d);close(line(v,blue,78,136).x2,78+13*Q(q.x));
    close(circ(v,mint,4.6).cx,300+296*d);
    if(d>=.15&&d<=.25)close(find(v.circles,o=>o.cy===107).cx,374+1480*(d-.2));
    else close(arrows(v,mint).at(-1)[0],374+81*Math.sign(d-.2));
  },
  "current-field"(q,v){
    const p=circ(v,mint,5);close(p.cx,303+140/q.x);close(p.cy,96-.65*q.y);
    close(circ(v,gold,4.5).cx,64+16*q.x);
    if(q.y)close(arrows(v,mint)[0][1],79-.74*q.y);
    else assert.equal(arrows(v,mint).length,0);
  },
  "lorentz"(q,v){
    const r=1.9*q.y,v0=[80,100,120,45,90][q.x-1],T=PI*q.y/v0;
    const p=circ(v,red,7),a=PI*min(1,q.t*1.5/T);
    close(p.cx,191+r*sin(a));close(p.cy,135-r+r*cos(a));
    close(line(v,gold,195,135-2*r).x2,309);close(circ(v,gold,3.6).cx,395+38*sin(.8*PI*T));
  },
  "induction"(q,v){
    const ramp=curve(v,blue,3),pulse=curve(v,mint,5);
    close(ramp[1][0],34+1.9*q.z);close(ramp[1][1],57-9*q.x);
    close((pulse[2][0]-pulse[1][0])/1.9*(124-pulse[1][1]),-50*q.x);
    dialNeedle(v,mint,403,83,q.y/20,30);
  },
  "lenz"(q,v){
    const dir=1-(q.x-1)%3,N=q.x<=3;
    close(circ(v,ink,4).cx,100+dir*26*(2*q.t-1));
    assert.equal(Math.sign(arrows(v,blue)[0][0]-248),N?1:-1);
    close(q.y,dir*(N?-1:1));dialNeedle(v,mint,400,88,q.y*.74,34);
  },
  "ac-generator"(q,v){
    const angle=PI*q.y*q.t;
    close(q.w,2*PI*q.y*q.x*.005);
    close(circ(v,gold,4.5).cy,80-2*q.w*sin(angle));
    const a=v.lines.filter(o=>o.y1===50&&o.y2===110);
    close(abs(a[0].x1-a[1].x1),102*abs(sin(angle)));
    close(line(v,gold,461,80).y2,80-2*q.w);
  },
  "transformer"(q,v){
    assert.equal(v.rects.filter(o=>o.stroke===gold).length,q.x/50);
    assert.equal(v.rects.filter(o=>o.stroke===mint).length,q.z/50);
    const a=curve(v,gold,71),b=curve(v,mint,71);
    for(let j=0;j<a.length;j++){
      close(a[j][1]-60,-12*sin(2*PI*(1.5*j/70+q.t)));
      close(b[j][1]-60,(a[j][1]-60)*q.z/q.x);
    }
    close(circ(v,gold,4.8).cx,168+28*(log10(2*(q.z/q.x)**2)/log10(2)+5));
  },
  "mass-spec"(q,v){
    const r=1.2*q.y,arc=curve(v,mint,65);
    for(const [x,y]of arc)close(hypot(x-256,y-128+r),r);
    const s=min(24*q.t*1.2*q.x,219+PI*r),u=max(0,s-219)/r;
    const p=circ(v,mint,5);close(p.cx,s<=219?37+s:256+r*sin(u));close(p.cy,128-r*(1-cos(u)));
    close(circ(v,gold,3).cy,127-20*(q.y%5));
    close(arrows(v,gold)[0][1]-128,128-arrows(v,blue)[0][1]);
  },
  "ampere-force"(q,v){
    const p=find(v.lines,o=>o.x1===270&&o.x2===270);
    close(p.y2-p.y1,116*sin(degree(q.x)));close(circ(v,mint,5).cy,129-98*q.y/.3);
    assert.equal(v.circles.some(o=>o.r===21),q.y>0);
  },
  "motional-emf"(q,v){
    const fields=v.circles.filter(o=>o.r===8);
    assert.equal(fields.length,abs(q.z)===1?24:12);
    assert.equal(v.circles.filter(o=>o.r===2.8).length,q.z<0?fields.length:0);
    close(rect(v,steel,18).x+10,149+15*q.x*(2*q.t-1));
    close(q.y,.5*q.x*q.z);dialNeedle(v,mint,383,98,q.y/2,58);
  },
  "rail-rods"(q,v){
    const rods=v.rects.filter(o=>o.width===12);
    close(rods[1].x-rods[0].x,35*q.y);
    close(circ(v,mint,4.5).cx,209+70*q.w);
    assert.equal(arrows(v,ink).length,q.w?2:0);
    if(q.w){
      const [a,b]=arrows(v,ink);
      assert.equal(Math.sign(b[0]-a[0]),Math.sign(q.z-q.x));
    }
  },
  "coil-torque"(q,v){
    const a=degree(q.x),F=.3*sin(a),G=.1*a;
    close(q.y,F-G);close(line(v,blue,290,36).x2,290+510*F);
    close(line(v,violet,290,63).x2,290+510*G);
    const n=arrows(v,mint)[0];close(n[0],121+50*cos(a));close(n[1],79+50*sin(a));
    if(q.y>=.15)close(circ(v,mint,4.6).cx,290+153*(q.y-.15)/.01);
  },
  "hall-effect"(q,v){
    const fields=v.circles.filter(o=>o.r===8);
    assert.equal(fields.length,round(abs(q.x)*10));
    assert.equal(v.circles.filter(o=>o.r===2.8).length,q.x>0?fields.length:0);
    close(circ(v,mint,4.5).cx,376+11*q.y);dialNeedle(v,mint,376,86,q.y/6,43);
  },
  "current-balance"(q,v){
    const h=121-185*max(0,.09*q.x-.294);
    close(find(v.rects,o=>o.width===163).y+68,h);close(line(v,gold,22,39).y2,39);
    const gravity=arrows(v,gold)[0];close(gravity[1],h-55+144*.294);
    if(q.x)close(arrows(v,mint)[0][1],h-6-144*.09*q.x);
    if(q.y<=.045)close(circ(v,blue,5).cx,321+125*q.y/.045);
  },
  "eddy-current"(q,v){
    const k=.25*q.x/.45,speed=4*exp(-k*q.t),a=82+165*(1-exp(-k*q.t))/k;
    close(rect(v,blue,57).x,a-48);close(arrows(v,red)[0][0],a-6.2*q.x*speed);
    close(arrows(v,mint)[0][0],a+18*speed);
    close(q.y,q.x*(4*exp(-k))**2);
    close(circ(v,gold,4.5).cx,340+110*q.y/6);
  },
  "em-polarization"(q,v){
    const u=q.x===90?0:cos(degree(q.x));
    close(q.y,100*u*u);
    for(const [h,f]of [[32,u],[65,u*u]])close(find(v.circles,o=>o.cy===h&&o.r===4).cx,334+114*f);
    if(q.y<=20)close(circ(v,mint,5).cx,319+6.2*q.y);
    if(q.x===90)assert(!arrows(v,mint).length);
  },
  "antenna-resonance"(q,v){
    const L=q.x+q.z;close(circ(v,gold,4.5).cx,35+3.3*L);
    close(curve(v,mint,57).at(-1)[1],79);close(q.y,7500/L);
    close(circ(v,violet,4).cy,76-28*sin(2*PI*q.y*.008*q.t));
  },
  "compass-field"(q,v){
    const E=[15,10,20,30,10][q.x-1],N=30+[0,-25,30,0,-35][q.x-1];
    const point=find(v.circles,o=>o.fill===gold&&o.r===4);
    close(point.cx,96+2*E);close(point.cy,134-2*N);
    const needle=arrows(v,red)[0];
    close(needle[0],356+43*E/hypot(E,N));close(needle[1],80-43*N/hypot(E,N));
  },
  "electromagnet"(q,v){
    const NI=q.x*q.z,P=.01*q.x*q.z**2;
    close(q.y,NI);close(q.w,P);
    close(find(v.circles,o=>o.cy===50).cx,270+.15*NI);
    close(find(v.circles,o=>o.cy===116).cx,270+180*Math.log1p(P)/Math.log(49));
    assert.equal(v.rects.filter(o=>o.stroke===gold).length,q.x/50);
  },
  "dc-motor"(q,v){
    const w=max(0,(6-q.x/.05)/.05),a=-.01*q.t*w;
    close(circ(v,bg,4).cy,110+34*a);close(q.y,w*q.x);
    close(circ(v,mint,4).cx,270+460*q.x);close(circ(v,mint,4).cy,126-.8*w);
    close(circ(v,mint,5).cy,126-10*q.y);
    assert.equal(v.rects.filter(o=>o.width===34).length,round(40*q.x));
  },
  "tangent-galvanometer"(q,v){
    const tip=arrows(v,red)[0],tipB=arrows(v,mint)[0];
    close((tip[0]-118)/(80-tip[1]),q.x/100);
    close(tipB[0],278+.54*q.x);close(tipB[1],49);
    assert(v.lines.some(o=>o.x1===114&&o.x2===114&&o.stroke===gold));
  },
  "cyclotron-frequency"(q,v){
    const p=circ(v,gold,4.3);
    close(p.cx,201+248*q.t);close(p.cy,63-32*sin(2*PI*q.y*q.t/3));
    close(circ(v,mint,4.5).cx,201+248*q.y/24);
    assert(!v.circles.some(o=>o.r>9));
  },
  "mutual-induction"(q,v){
    const dt=[40,10,20,10,60][q.x-1],dI=[-2,1,0,-1,3][q.x-1];
    const r=curve(v,gold,4),pulse=curve(v,mint,6);
    close((pulse[3][0]-pulse[2][0])/2.8*(85-pulse[2][1])/10,-40*dI);
    close(r[2][0]-47,2.8*dt);close(v.circles.at(-1).cx,287+168*q.t);
    close(v.circles.at(-1).cy,60*q.t<dt?85-10*q.y:85);
  },
  "biot-savart-axis"(q,v){
    const X=circ(v,gold,2.5),p=circ(v,ink,5);
    close((80-X.cy)/(p.cx-X.cx),q.x/5);close(X.cx,110);
    close(arrows(v,mint)[0][0],129+.57*q.y);dialNeedle(v,mint,366,74,q.y/100-1,48);
    if(q.y>=180)close(circ(v,mint,4.5).cx,294+10*(q.y-180));
  },
  "solenoid-field"(q,v){
    const rim=u=>u/sqrt(u*u+4);close(q.y,.2*PI*(rim(q.x+8)-rim(q.x-12)));
    const a=circ(v,mint,6);close(a.cx,118+7*q.x);
    close(arrows(v,mint)[0][0]-a.cx,50*q.y);
    assert(!v.rects.some(o=>o.stroke===gold));
    assert(!v.lines.some(o=>o.x1===132&&o.y1===73&&o.y2===122));
    dialNeedle(v,mint,385,91,q.y/.65-1,53);
  },
  "em-spectrum"(q,v){
    const span=q.y>250?10000:q.y>=100?1000:q.y>=10?50:q.y>=1?10:3;
    const [a,b]=v.circles;close(b.cx-a.cx,400*q.y/span);
    close(sin(2*PI*((a.cx-40)*span/(400*q.y)-q.t)),-1);
    close(sin(2*PI*((b.cx-40)*span/(400*q.y)-q.t)),-1);
  },
  "photoelectric"(q,v){
    assert.equal(q.y,Number(.414*q.x>q.z+.5));
    const electrons=v.circles.filter(o=>o.r===5&&o.fill===mint);
    assert.equal(electrons.length,q.y);
    if(q.y)assert(electrons[0].cx>304&&electrons[0].cx<393);
    assert.equal(v.labels.some(o=>o.s==="e⁻"),!!q.y);
    assert.equal(v.circles.some(o=>o.fill===mint&&o.cx===445),!!q.y);
    assert(!v.circles.some(o=>o.cx>=184&&o.cx<304));
    assert.equal(v.curves.length,3);
    const selected=find(v.rects,o=>o.stroke===ink&&o.y===116);
    close(selected.x,22+18*(q.x-5));
    const f=v.curves[0].points;
    close(f[1][1],56+5*sin(2*PI*(q.x/(1.8*(f.length-1))-q.t)));
  },
  "halflife"(q,v){
    const grid=c=>v.rects.filter(o=>o.fill===c&&o.height===10).reduce((s,o)=>s+o.width,0);
    close(grid(gold)/14*2.5,20);close(grid(mint)/14*2.5,q.y-20);
    close(rect(v,mint,114).width,2.1*160*2**(-q.x/3));
  },
  "millikan"(q,v){
    const n=3.2e-14*q.x*.001/(1.6e-19*q.z),ok=abs(n-round(n))<1e-8;
    close(n,q.y);close(circ(v,mint,4).cx,264+9*n);
    close(circ(v,ok?mint:gold,4.3).cx,269+95*(q.y-min(Math.floor(q.y),19)));
    assert.equal(v.circles.some(o=>o.r===8.3),ok);
    assert.equal(arrows(v,mint).length,ok?1:0);
    close(rect(v,blue,119).y-find(v.rects,o=>o.fill===red).y-7,18*q.x);
  },
  "rutherford"(q,v){
    const a=1.44*79/5,b=q.x,d=hypot(a,b);
    for(const [x,y]of curve(v,mint,111)){
      const X=(x-150)/.51,Y=(125-y)/.51,u=(-a*X+b*Y)/d-d,w=(-b*X-a*Y)/d;
      close((u/a)**2-(w/b)**2,1,1e-6);
    }
    const mark=circ(v,gold,4.6),X=(mark.cx-150)/.51,Y=(125-mark.cy)/.51;
    const H=Math.asinh((-b*X-a*Y)/(d*b));
    const half=r=>sqrt((202-a)**2-r*r)+a*Math.acosh((202-a)/r);
    close(a*H+d*Math.sinh(H),max(-half(d),half(d)-2*q.t*half(a)),.00005);
    close(q.y,360/PI*Math.atan(a/b));
    const [x,y]=arrows(v,mint)[0];close(x,381+48*cos(degree(q.y)));close(y,88-48*sin(degree(q.y)));
    if(abs(q.y-90)<=5)close(circ(v,gold,4.5).cx,381+13*(90-q.y));
  },
  "blackbody"(q,v){
    close(q.y,2898000/q.x);close(q.w,q.z**2*(q.x/6000)**4);
    close(circ(v,ink,4).cx,155+.23*(q.y-180));close(circ(v,mint,4.5).cy,132-4.5*q.w);
    close(v.circles[0].r,20*q.z);
    const shape=curve(v,gold,151),peak=shape.reduce((p,t)=>t[1]<p[1]?t:p);
    assert(abs(peak[0]-circ(v,ink,4).cx)<.65);
  },
  "radiation-shielding"(q,v){
    const s=160*2**(-q.x/2);
    close(q.y,s+5);
    const wedge=find(v.polygons,o=>o.fill===steel).points;
    const [a,b,c]=wedge;
    close((76-a[1])*(c[0]-a[0])/(b[1]-a[1]),11*q.x);
    close(rect(v,violet,141).width,s);close(rect(v,gold,141).width,5);
    if(q.y<=25)close(circ(v,mint,3.3).cx,324+6*s);
  },
  "cathode-ray-em"(q,v){
    const B=[1,1,2,2,3,2][q.x-1],r=16*q.y;
    close(q.y,1e5*sqrt(2*50*q.x/1.759e11)/B);
    const C=circ(v,"none",r),D=circ(v,mint,6);
    close(C.cx+r,315);close(D.cx,C.cx+r*cos(B*q.t*2*PI));close(D.cy,74+r*sin(B*q.t*2*PI));
    close(line(v,gold,315-2*r,74).y2,132);
  },
  "spectroscopy"(q,v){
    const a=[1,3,.5,1.2,2][q.x-1],b=[3,6.1,2,3.7,6][q.x-1];
    close(q.y,1240/(b-a));
    close(line(v,gold,70,18+20*a).x2,173);close(line(v,blue,70,18+20*b).x2,173);
    const S=find(v.lines,o=>o.y1===52&&o.y2===93);
    close(S.x1,238+220*(q.y-200)/700);
    assert.equal(S["stroke-dasharray"]!=="none",q.y<380||q.y>=760);
  },
  "solar-cell"(q,v){
    assert.equal(v.rects.filter(o=>o.fill==="#164f78").length,q.x);
    assert.equal(v.rects.filter(o=>o.fill===gold).length,q.z);
    const obs=v.rects.filter(o=>o.fill===mint).length;
    close(obs,.1*q.x*q.z*10);close(obs*.1,q.y);
  },
  "geiger-statistics"(q,v){
    const mu=5*q.x;
    close(q.y,100/sqrt(mu));
    const bracket=curve(v,gold,4),bars=curve(v,mint);
    close(bracket[2][0]-bracket[1][0],720/sqrt(mu));
    for(const a of [222,258])close(line(v,blue,a,41).y2,112);
    for(let k=-2;k<=2;k++){
      const i=bars.findIndex(([x],i)=>i%4===1&&near(x,240+360*(k-.43)/mu));
      assert(i>=0);
      const p=[(mu-1)/mu,1,1,mu/(mu+1),mu**2/((mu+1)*(mu+2))][k+2];
      close((112-bars[i][1])/64,p);
    }
  },
  "atom-structure"(q,v){
    close(q.y,q.x-q.z);
    for(const [r,count] of [[27,2],[44,min(q.z-2,8)],[61,max(q.z-10,0)]]){
      const dots=v.circles.filter(o=>o.r===4.5&&o.fill===blue&&near(hypot(o.cx-94,o.cy-78),r));
      assert.equal(dots.length,count);
    }
    assert.equal(v.circles.filter(o=>o.stroke===ink).length,abs(q.y));
    assert.equal(v.lines.filter(o=>o.stroke===steel&&o.y1===37).length,min(q.x,q.z));
    close(arrows(v,q.y>0?red:q.y<0?blue:mint)[0][0],347+20*q.y);
  },
  "bohr-hydrogen"(q,v){
    const n=[3,6,2,4,5][q.x-1],m=[2,3,1,2,4][q.x-1];
    close(q.y,13.6*(m**-2-n**-2));
    close(arrows(v,mint)[0][0],195-163.2/m**2);
    close(line(v,gold,195-163.2/n**2,44).y2,57);
    const wave=find(v.curves,o=>o.points.length>20).points;
    for(let i=0;i<wave.length;i++)close(wave[i][1],66+22*sin(2*PI*(q.y*i/(wave.length-1)-q.t)));
    assert(v.labels.some(o=>o.s.includes(Number((1240/q.y).toPrecision(4))+" nm")));
  },
  "matter-wave"(q,v){
    close(q.w,1.227/sqrt(q.x));close(q.y,5*q.w*q.z);
    const incoming=v.lines.filter(o=>o.stroke===blue&&o.y1===37);
    close(incoming[1].x1-incoming[0].x1,64*q.w);
    const r=v.curves.filter(o=>o.points.length===21);
    close(r[1].points[10][0]-r[0].points[10][0],64*q.w);
    const b=curve(v,mint,4);
    close(b[2][1]-b[1][1],29*q.y);close(b[0][0]-22-129,155*q.z);
    close(circ(v,blue,4.5).cx,14+411*q.w);
    const d=arrows(v,mint)[0];
    close(d[1],q.y<.4?134:q.y>.8?36:131-(q.y-.4)*233);
  },
  "x-ray-tube"(q,v){
    const start=Math.floor(q.y/10)*10;
    close(line(v,gold,219+1.69*q.y,71).y2,87);
    close(line(v,gold,250+17.3*(q.y-start),124).y2,143);
    const p=curve(v,blue,81);
    close(p[0][0],219+1.69*q.y);close(p[0][1],79);
    close(p.at(-1)[0],219+1.69*140);
    assert(p.every(([x,y])=>x>=p[0][0]&&y<=79));
  },
  "mass-energy"(q,v){
    const E=[7200,4500,3600,10000,4800][q.x-1];
    close(q.y,E/90);
    const arm=find(v.lines,o=>o.stroke===ink&&o["stroke-width"]===3.8);
    close(hypot(arm.x2-arm.x1,arm.y2-arm.y1),300);
    close(arm.x2+arm.x1,480);close(arm.y2-arm.y1,.29*q.y);
    close(find(v.rects,o=>o.fill===gold).width,.0073*E);
    close(line(v,mint,113+2.8*q.y,125).y2,139);
  },
  "nuclear-chain-reaction"(q,v){
    close(q.y,100*q.x**5);
    for(let n=0;n<=5;n++){
      const bar=find(v.rects,o=>near(o.x,55+51*n)&&o.width===24);
      close(bar.height,34*q.x**n);close(bar.y+bar.height,132);
    }
    close(line(v,gold,43,64).x2,347);
    close(arrows(v,mint)[0][1],q.y<190?134:q.y>210?38:86-4.2*(q.y-200));
  },
};
const partial=process.argv.includes("--partial");
if(!partial)assert.deepEqual(Object.keys(verify),[...kit.cases.keys()]);
let frames=0,readings=0,peak=0,similar=0,blind=0;
for(const [id,check] of Object.entries(verify)){
  const m=kit.cases.get(id),hidden=m.kind==="B";
  for(let k=0;k<kit.count(m);k++){
    const outputs=new Map();
    for(let v=0;v<(hidden?kit.variants(m):1);v++){
      const row=kit.read(m,v,k),{x,z,ys:[y,w]}=row;
      for(const t of [0,.173,.37,.745,.994,1]){
        try{
          art.render(svg,m,row,t);
          const frame=inspect(),q={x,z,y,w,t};
          assert(svg.children.length>=4);
          peak=max(peak,svg.children.length);
          check(q,frame);
          if(hidden){
            // Even after the meter is visible, the diagram has no access
            // to the sample identity. The measured values alone may differ.
            const serial=JSON.stringify(frame);
            const sealed={x,y,w,i:row.i,t,get z(){throw Error("sample accessed");},get j(){throw Error("index accessed");}};
            art.paint(svg,()=>art.scenes.get(id)(sealed));
            assert.equal(JSON.stringify(inspect()),serial);
            const key=[y,w,t].join(",");
            if(outputs.has(key)){assert.equal(outputs.get(key),serial,"sample leaked");similar++;}
            else outputs.set(key,serial);
            blind++;
          }
          frames++;
        }catch(e){console.error(id,"setting",k,"sample",v,"time",t);throw e;}
      }
      readings++;
    }
  }
}
console.log("EM projections",Object.keys(verify).length,"diagrams,",readings,"readings,",frames,"frames,",blind,"blind frames,",similar,"identical checks,",peak,"SVG elements at most");
