/* node tools/board-stations.js --write
   Derive the three teaching labels from the first observation, the real
   comparison and the drawing's editable quantities, without its answer. */
"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function load(root){
 const w={PhysicsLab:{}};
 const sections=["mech","wave","em"].flatMap(s=>["kit",1,2,3].map(x=>"inquiry-"+s+"-"+x));
 for(const file of ["engine","catalog","mech","wave","em","scene","measure","inquiry","inquiry-index","inquiry-paths",...sections]){
  new Function("window",fs.readFileSync(path.join(root,"js/missions",file+".js"),"utf8"))(w);
 }
 return w;
}
function visits(w){
 const K=w.ProbeLab,B=K.inquiry;
 return K.catalog.map(([id])=>{
  const m=K.cases.get(id);
  const pairs=B.demo(m,0,2);
  const rows=pairs.rows.map(k=>K.read(m,pairs.v,k));
  return [id,rows.map(({i,j})=>K.two(m)?[m.x,m.xs[i].text,m.z,m.zs[j].text]:[m.x,m.xs[i].text])];
 });
}
function collect(w){
 const K=w.ProbeLab,B=K.inquiry;
 return visits(w).map(([id,rows])=>{
   const m=K.cases.get(id),demo=B.demo(m,0,3);
   const {plan}=B.open(m,0,demo.rows);
   assert(rows.length>=2&&demo.opened&&plan.axes.length,id);
   assert.deepEqual(B.demo(m,0,1).rows,demo.rows.slice(0,1));
   assert.deepEqual(B.demo(m,0,2).rows,demo.rows);
   const conditions=rows[0].filter((_,i)=>i%2===0);
   const samples=rows.map(r=>r.filter((_,i)=>i%2===1));
   assert.equal(new Set(samples.map(s=>JSON.stringify(s))).size,samples.length,id);
   return [id,[conditions,samples,plan.axes.map(a=>a.name)]];
 });
}
// This pure formatter is also embedded with the lesson index. Keep the
// original setpoints available to assistive technology and in the tooltip.
function describe(id){
 const record=window.PhysicsBoardMoments.get(id);
 if(!record)return null;
 const [axes,samples,controls]=record;
 const join=values=>values.join(" · ");
 function format(text,axis,full){
   const name=axes[axis],match=name.match(/[（(]([^()（）]+)[）)]$/u);
   const unit=match?.[1]||"";
   const bare=String(text);
   // Some settings already include names and units or are x,y tuples.
   if(!match||!/^[+\-−]?\d+(?:\.\d+)?(?:×\d+)?$/u.test(bare)||unit.includes("，"))
     return (full?name+" ":"")+bare;
   const n=bare+(/^10[⁰¹²³⁴⁵⁶⁷⁸⁹]/u.test(unit)?" × ":unit==="°"||unit==="%"?"":" ")+unit;
   return (full?name.slice(0,match.index).trim()+" ":"")+n;
 }
 const row=sample=>join(sample.map((text,i)=>format(text,i,false)));
 const detail=sample=>join(sample.map((text,i)=>format(text,i,true)));
 const task=controls.length>3?[controls[0],controls.at(-1)].join(" … "):join(controls);
 const next=(list,map)=>list.slice(1).map(map).join(" → ");
 return {
   axes:join(axes),
   preview:[row(samples[0]),next(samples,row),task],
   full:[detail(samples[0]),samples.map(detail).join(" → "),join(controls)]
 };
}
function annotate(a,id,step,visible=true){
 const m=window.PhysicsBoardPreview(id);
 if(!m||!a||!m.preview[step])return;
 const label=a.getAttribute("aria-label")||a.textContent;
 const text=m.full[step];
 a.setAttribute("aria-label",label+" · "+text);
 a.title=text;
 if(!visible)return;
 const small=document.createElement("small");
 small.className="board-setting";
 small.textContent=m.preview[step];
 a.append(small);
}
const write=process.argv.includes("--write");
const root=path.join(__dirname,"..",process.argv.includes("--ja")?"ja":"");
const w=load(root),rows=collect(w);
assert.equal(rows.length,226);
const sep="window.PhysicsApplicationIndex=new Map(";
const start="window.PhysicsBoardMoments=new Map(";
if(write){
 assert(!process.argv.includes("--ja"),"Generate translations through build-ja.js");
 const file=path.join(root,"js/missions/inquiry-index.js");
 let text=fs.readFileSync(file,"utf8");
 const parts=text.split(sep);
 assert.equal(parts.length,2);
 const data=start+"[\n"+rows.map(row=>"  "+JSON.stringify(row)).join(",\n")+"\n]);\n"+
   "window.PhysicsBoardPreview="+describe.toString()+";\n"+
   "window.PhysicsBoardLabel="+annotate.toString()+";\n";
 text=parts[0].split(start)[0]+data+sep+parts[1];
 fs.writeFileSync(file,text);
}else{
 assert.deepEqual([...w.PhysicsBoardMoments],rows);
 for(const [id] of rows){
   const {preview,full}=w.PhysicsBoardPreview(id);
   assert(preview.every(t=>typeof t==="string"&&t.trim()&&!/undefined|NaN/.test(t)),id);
   assert.equal(new Set(full).size,3,id);
 }
}
console.log(rows.length,"lesson previews,",rows.reduce((sum,[id,[,samples]])=>sum+samples.length,0),"demonstration readings");
