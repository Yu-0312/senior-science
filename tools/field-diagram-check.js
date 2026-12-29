/* node tools/field-diagram-check.js [--webkit] [--sweep] [--out=directory] [id ...]
   Read SVG text bounds in an actual browser. Intersections are a diagnostic:
   allow labels inside solid faces, flag edges crossing the body of a glyph.
   --sweep covers every setting, including positions between playback stops.
   An optional output folder receives a contact sheet per lesson and JSON
   with the settings and playback time of the first instances of each issue. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),pw=require("playwright");
const opts=process.argv.slice(2),labs=Object.keys(require("./field-paths.json"));
const only=opts.filter(x=>!x.startsWith("-")),ids=only.length?only:labs;
const engine=opts.includes("--webkit")?"webkit":"chromium";
const out=opts.find(x=>x.startsWith("--out="))?.slice(6);
const sp=!!out,exhaustive=opts.includes("--sweep");
const tags=opts.includes("--zh")?["zh"]:opts.includes("--ja")?["ja"]:["zh","ja"];
if(sp)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await pw[engine].launch();
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1350},serviceWorkers:"block"});
 page.on("pageerror",e=>{console.error(e);process.exitCode=1;});
 for(const lang of tags){
  const mission=path.resolve(__dirname,"..",lang==="ja"?"ja":".","js/missions");
  const names=fs.readdirSync(mission).filter(n=>/^field-(forecast|(mech|wave|em)-(limit|control|signal))\.js$/.test(n));
  await page.goto("about:blank");
  await page.setContent('<!DOCTYPE html><html lang="'+(lang==="zh"?"zh-Hant":"ja")+'"><meta charset="utf-8"><style>body{font:14px system-ui;display:grid;grid-template-columns:repeat(3,1fr);color:#eff7ff;background:#0b1729;margin:0}main{width:480px;position:relative}main svg{display:block;height:200px;width:100%;background:#0b1624}span{display:block;background:#304359;line-height:24px;padding:0 5px}svg{font:590 1rem system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;stroke-linecap:round;stroke-linejoin:round}svg text{font-variant-numeric:tabular-nums;letter-spacing:0}.material-library{display:none}</style>');
  for(const name of ["engine","field","scene"])await page.addScriptTag({path:path.join(mission,name+".js")});
  await page.evaluate(ids=>{for(const id of ids)ProbeLab.cases.set(id,{id});},labs);
  for(const name of names)await page.addScriptTag({path:path.join(mission,name)});
  await page.evaluate(()=>{
   const K=ProbeLab,F=K.fieldwork;
   const mk=t=>document.createElementNS("http://www.w3.org/2000/svg",t);
   const board=mk("svg");board.setAttribute("viewBox","0 0 480 200");
   const text=mk("text"),probe=mk("svg");
   probe.style.cssText="position:absolute;left:-10000px;visibility:hidden";probe.append(text);document.body.append(probe);
   text.setAttribute("text-anchor","middle");text.setAttribute("dominant-baseline","central");
   const sizes=new Map();
   function measure(str,size){
    const key=size+":"+str;
    if(!sizes.has(key)){
     text.textContent=str;text.setAttribute("font-size",size);
     const b=text.getBBox();sizes.set(key,[b.x,b.y,b.width,b.height]);
    }
    return sizes.get(key);
   }
   const {bg,steel,ink}=K.art.tools;
     const trim=n=>Math.round(n*10)/10;
   const idColor=Object.entries(K.art.tools).filter(([_,v])=>typeof v==="string");
   const name=c=>idColor.find(([_,v])=>v===c)?.[0]||c;
   const total=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>0&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>0;
   function cross(x,y,u,v,box,pad){
    let p=0,q=1;
    for(const [n,m]of [[x-u,x-box[0]+pad],[u-x,box[2]-x+pad],[y-v,y-box[1]+pad],[v-y,box[3]-y+pad]]){
      if(!n&&m<0)return false;
      if(n<0)p=Math.max(p,m/n);else if(n>0)q=Math.min(q,m/n);
      if(p>q)return false;
    }
    return true;
   }
   function hit(n,box,i){
    const [x,y,u,v]=n.b,w=n.w/2;
    if(u+w<box[0]||v+w<box[1]||x-w>box[2]||y-w>box[3])return 0;
    if(n.tag==="R"){
     if(n.fill!=="none"&&x<=box[0]&&y<=box[1]&&u>=box[2]&&v>=box[3])return n.i<i?-1:1;
     if(n.fill==="none"&&x+w<box[0]&&y+w<box[1]&&u-w>box[2]&&v-w>box[3])return 0;
     return 1;
    }
    if(n.tag==="C"){
     const a=(x+u)/2,b=(y+v)/2,d=(u-x)/2;
     const lo=Math.hypot(Math.max(0,a-box[2],box[0]-a),Math.max(0,b-box[3],box[1]-b));
     const hi=Math.hypot(Math.max(a-box[0],box[2]-a),Math.max(b-box[1],box[3]-b));
     if(lo>d+w)return 0;if(hi<d-w)return n.fill==="none"?0:n.i<i?-1:1;
     return 1;
    }
    const p=n.points;
    for(let f=0;f<p.length-1;f++)if(cross(p[f][0],p[f][1],p[f+1][0],p[f+1][1],box,w))return 1;
    return 0;
   }
   window.check=({id,sp,exhaustive})=>{
    for(const m of document.querySelectorAll("main"))m.remove();
    const lab=F.labs.get(id),states=lab.scenarios.map((s,v)=>{
     const {near,pass}=F.pair(s);return {s,v,mid:s.motion.mid??.5,z:[F.initial(s),near,pass].map(p=>K.inputs(s,p))};
    });
    let frames=0,labels=0,minimum=1000,errors={},minNotes=[],evidence;
    function report(code,...data){
      const row=errors[code]??={samples:[],total:0};row.total++;
      if(row.samples.length<4)row.samples.push([evidence,...data]);
    }
    let shapes=[],words=[];
    function add(tag,b,w,c,points,fill="none"){
     if(!b.every(Number.isFinite)||b[0]<-.05||b[1]<-.05||b[2]>480.05||b[3]>200.05||b[0]>b[2]||b[1]>b[3])report("outside "+tag,b.map(trim));
     if(tag!=="W")shapes.push({tag,b,w,c,points,fill,i:shapes.length});
    }
    function P(points,stroke,w=2,fill="none",closed=false){
     const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
     if(!xs.length)return;
     add("P",[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],w,stroke,closed?[...points,points[0]]:points,fill);
    }
    const tools={...K.art.tools,
     C(x,y,r,fill,stroke="none",width=2){add("C",[x-r,y-r,x+r,y+r],stroke==="none"?0:width,stroke==="none"?fill:stroke,null,fill)},
     L(x,y,u,v,c,w=2){add("L",[Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v)],w,c,[[x,y],[u,v]])},
     R(x,y,w,h,fill,stroke="none"){add("R",[x,y,x+w,y+h],stroke==="none"?0:1.6,stroke==="none"?fill:stroke,null,fill)},
     P,
     A(x1,y1,x2,y2,c,width=3){
      const d=Math.hypot(x2-x1,y2-y1); if(d<0.1)return;
      const u=(x2-x1)/d,v=(y2-y1)/d,h=Math.min(d*.65,7+width),x=x2-u*h,y=y2-v*h;
      tools.L(x1,y1,x,y,c,width);P([[x2,y2],[x-v*h*.52,y+u*h*.52],[x+v*h*.52,y-u*h*.52]],c,1,c,true);
     },
     S(x1,y1,x2,y2,n=9,amp=7,c){
      const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,p=[[x1,y1]];
      for(let i=1;i<=2*n;i++){
       const a=(i-.5)/(2*n),z=(i%2?1:-1)*amp;
       p.push([x1+a*dx+z*dy/d,y1+a*dy-z*dx/d]);
      }
      P([...p,[x2,y2]],c);
     },
     wave(x1,x2,y,amp,cycles,phase=0,c,width=2){
      const n=Math.min(360,Math.max(48,Math.ceil(22*Math.abs(cycles))));
      P(Array.from({length:n+1},(_,i)=>[x1+i*(x2-x1)/n,y+amp*Math.sin(phase+i/n*2*Math.PI*cycles)]),c,width);
     },
     W(x,y,s,c,size=16){
      const str=String(s);if(/undefined|NaN|Infinity|[0-9][eE]-\d+/.test(str))report("bad text",str);
      const [a,b,w,h]=measure(str,size),box=[a+x,b+y,a+x+w,b+y+h];
      add("W",box,0,c);labels++;
      if(size<minimum){minimum=size;minNotes=[]}
      if(size===minimum&&minNotes.length<4&&!minNotes.includes(str))minNotes.push(str);
      for(const {b:other,str:word}of words)if(total(box,other))report("text overlap",str,word,box.map(trim),other.map(trim));
      words.push({str,c,b:box,i:shapes.length});
     }
    };
    function frame(s,v,q,sent,t){
     shapes=[];words=[];frames++;evidence=[v,q,sent?t:null];
     s.draw(tools,q,sent,t);
     // Text boxes include a little whitespace for ascenders and side bearings.
     for(const {str,c,b,i}of words){
      const bbox=[b[0]+1.75,b[1]+2.75,b[2]-1.75,b[3]-2.75];
      for(let p=shapes.length-1;p>=0;p--){
       const n=shapes[p],a=hit(n,bbox,i);if(a===-1)break;
       if(a===1){report((n.i>=i?"fore":"back")+" "+n.tag,str,b.map(trim),n.b.map(trim),name(n.c));break}
      }
     }
    }
    for(const [n,t]of [[0,null],[0,1],[1,1],[2,0],[2,null],[2,1]])for(const {s,v,z,mid}of states){
     const sent=n>0||t!=null,q=z[n],a=t??(sent?mid:1);
     frame(s,v,q,sent,a);
     if(sp){
      K.art.paint(board,()=>s.draw(K.art.tools,q,sent,a));
      const b=document.createElement("main"),mark=document.createElement("span");
      mark.textContent=[id,v+1,q.join(" / "),sent?a:"ready"].join(" · ");
      b.append(mark,board.cloneNode(true));document.body.append(b);
     }
    }
    for(const {s,v,z,mid}of states){
      const all=s.axes.reduce((zs,a)=>zs.flatMap(q=>(exhaustive?a.steps:[a.steps.at(0),a.steps.at(-1)]).map(b=>[...q,b.n])),[[]]);
      for(const [j,q]of all.entries())for(const t of [null,0,.17,mid,(j%31)/30,.85,1])frame(s,v,q,t!==null,t??1);
    }
    return {frames,labels,minimum:labels?minimum:null,minNotes,errors};
   };
  });
  const result={};let frames=0;
  for(const id of ids){
   const r=await page.evaluate(x=>window.check(x),{id,sp,exhaustive});frames+=r.frames;result[id]=r;
   if(sp)await page.screenshot({path:path.join(out,engine+"-"+lang+"-"+id+".png"),clip:{x:0,y:0,width:1440,height:1344}});
   for(const [label,item] of Object.entries(r.errors)){
    console.error(lang,id,label,item.total,"first occurrence",JSON.stringify(item.samples[0]));
    process.exitCode=1;
   }
  }
  console.log(engine,lang,ids.length,"labs",frames,"frames",Object.values(result).reduce((s,a)=>s+a.labels,0),"labels");
  if(sp)fs.writeFileSync(path.join(out,engine+"-"+lang+".json"),JSON.stringify(result,null,2));
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
