/* Worksheet input, plots and instrument gate independent of the browser. */
"use strict";
const { reporter } = require("./_lib");
const R = reporter();
const { number, fmt, transform, rowIndex, extent, observed, secant } = require("../../js/sheet");
for(const [raw,n] of [["1,234.5",1234.5],["−2",-2],["4.3e−6",4.3e-6],[" .03 ",.03],["3.",3],["+0",0],["0e-600",0],["1e-100",1e-100]]){
  R.ok(number(raw)===n,raw+" is numeric");
}
R.ok(["","  ","1,00","1,2,345","1,2345","1.2.3","1 V","2 s","~1",Infinity,null,NaN,"0x10","1e200","1e-500","=1+1","3.1e","1..","<b>4</b>"].every(raw=>number(raw)===null),"Reject text, malformed input, formulas, overflow and underflow");
R.ok(transform(0,"root")===0&&transform(-9,"root")===null&&transform(0,"inverse")===null,"Do not plot undefined values");
R.ok(transform(null,"square")===null&&transform(-3,"square")===9&&transform(-4,"inverse")===-.25,"Signed transformations preserve valid data");
R.ok(fmt(0)==="0"&&fmt(-2.22222)==="−2.2222"&&number(fmt(3e-12))===3e-12,"Readable precision and round trip of very small values");
const samples=[[],[0],[1e-99],[1e95,1e96],[-314,-314],[-2,3],[1e100,-1e100]];
R.ok(samples.every(values=>{
  const [a,b]=extent(values);
  return Number.isFinite(a)&&Number.isFinite(b)&&a<b&&values.every(v=>a<=v&&v<=b);
}),"Axes stay finite and contain every point, including constant values");
R.ok(rowIndex([0.3],0.1+0.2)===0&&rowIndex([1e-9],1.1e-9)===-1&&rowIndex([0],NaN)===-1,"Only the requested tick and floating-point equivalents match");
const device={
  slider:i=>i===1?2:NaN,displayed:i=>i===0?"2.840":null,
  unchanged:i=>i===1,pending:()=>false
};
const read=options=>observed({...device,...options},{x:1,y:0},[1,2,3]);
const result=read();
R.ok(result.ready&&result.i===1&&result.raw==="2.840"&&result.y===2.84,"Preserve the digits shown on the instrument");
R.ok([{pending:()=>true},{unchanged:()=>false},{slider:()=>2.01},{displayed:()=>"—"}].every(options=>!read(options).ready),"Block stale frames, changed controls, other positions and missing readings");
R.ok(observed(null,{x:1,y:0},[1])===null&&observed(device,{x:-1,y:0},[1])===null,"No fallback to a model answer when the sensor is unavailable");
const p={a:1,b:5},q={a:3,b:2};
const {dx,dy,slope}=secant(p,q);
R.ok(dx===2&&dy===-3&&slope===-1.5&&secant(q,p).slope===slope,"Slope is independent of point order");
R.ok(!secant(p,null)&&secant(p,{a:1,b:4}).slope===null&&secant(p,{a:3,b:5}).slope===0,"Handle missing, vertical and horizontal segments separately");
const data=require("../lab-data.json");
const raws=Object.values(data).flatMap(sheet=>sheet.rows);
R.ok(raws.every(([x,y])=>number(x)!==null&&number(y)!==null),raws.length+" sampled points preserve both coordinates");
R.done();
