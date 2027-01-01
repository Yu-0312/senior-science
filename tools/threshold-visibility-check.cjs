/* node tools/threshold-visibility-check.cjs [site] [width] [light|dark]
   Exercise the public rig with an isolated pair of tubes. Compare rendered
   pixels within one browser session, without snapshots tied to a specific GPU. */
"use strict";
const assert=require("node:assert/strict");
const { chromium }=require("playwright");
const [site="http://127.0.0.1:49686/",size="390",theme="dark"]=process.argv.slice(2);
const width=Number(size);

async function audit(theme){
  const host=document.querySelector("main");
  document.documentElement.dataset.theme=theme;
  // Keep pixels only in this fixture so a browser compositor cannot clear
  // the backing buffer before the next read. Production uses transient buffers.
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,options){
    return original.call(this,type,type==="webgl2"?{...options,preserveDrawingBuffer:true}:options);
  };
  let calls=0;
  for(const name of ["drawElements","drawArrays","drawArraysInstanced","drawElementsInstanced"]){
    const proto=WebGL2RenderingContext.prototype,draw=proto[name];
    proto[name]=function(...args){calls++;return draw.apply(this,args);};
  }
  let pose=null;
  const app=window.ThresholdRig.mount(host,{debug:true,onRotate:p=>{pose=p;}});
  HTMLCanvasElement.prototype.getContext=original;
  if(!app)throw Error("WebGL 2 required");
  const canvas=host.querySelector("canvas.tr-canvas");
  const frame=()=>new Promise(r=>requestAnimationFrame(r));
  await frame();await frame();
  const copy=document.createElement("canvas");
  copy.width=canvas.width;copy.height=canvas.height;
  const context=copy.getContext("2d",{willReadFrequently:true});
  const view={nm:460,rate:1,volts:.8,light:true};
  async function image(a={},b={}){
    const prev=calls;
    app.update({...view,tubes:[a,b]});
    return new Promise((resolve,reject)=>requestAnimationFrame(()=>{
      try{
        context.clearRect(0,0,copy.width,copy.height);
        context.drawImage(canvas,0,0);
        const data=context.getImageData(0,0,copy.width,copy.height).data;
        if(calls===prev||!data.some((x,i)=>i%4===3&&x>200))throw Error("Empty render or lost context");
        resolve({data,label:canvas.getAttribute("aria-label"),calls:calls-prev});
      }catch(e){reject(e);}
    }));
  }
  function diff(u,v){
    let count=0,minX=copy.width,maxX=-1,minY=copy.height,maxY=-1;
    for(let i=0;i<u.data.length;i+=4){
      if(Math.abs(u.data[i]-v.data[i])<=8&&Math.abs(u.data[i+1]-v.data[i+1])<=8&&
        Math.abs(u.data[i+2]-v.data[i+2])<=8&&Math.abs(u.data[i+3]-v.data[i+3])<=8)continue;
      const p=i/4,x=p%copy.width,y=Math.floor(p/copy.width);
      count++;minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);
    }
    return {count,minX,minY,maxX,maxY};
  }
  async function direction() {
    const shot=(x,dir)=>image({metal:"sodium",signal:false,electron:x==null?null:{x,dir}},{metal:"magnesium",signal:false});
    const turn=await shot(.36,0);
    const outbound=diff(await shot(.36,1),turn),returning=diff(await shot(.36,-1),turn);
    // In section the two tails bracket the centre of the stationary minus.
    // Locate that centre independently of the halo and of the glass colour.
    const x=(outbound.maxX+returning.minX)/2;
    const y=(outbound.minY+outbound.maxY+returning.minY+returning.maxY)/4;
    const luma=(a,b)=>{
      const i=(Math.round(b)*copy.width+Math.round(a))*4;
      return Math.round(.213*turn.data[i]+.715*turn.data[i+1]+.072*turn.data[i+2]);
    };
    const col=Array.from({length:27},(_,i)=>luma(x,y+i-13));
    const centre=Math.min(luma(x,Math.floor(y)),luma(x,Math.ceil(y)));
    const surround=Math.min(Math.max(...col.slice(9,13)),Math.max(...col.slice(14,18)));
    return {outbound,returning,centre,surround,x,y};
  }
  const snapshots=[];
  for(const turn of [0,"section",5,-9]){
    app.reset();
    const key=value=>canvas.dispatchEvent(new KeyboardEvent("keydown",{key:value}));
    if(turn==="section")key("s");
    else for(let i=0;i<Math.abs(turn);i++)key(turn>0?"ArrowRight":"ArrowLeft");
    const pending=await image(),zero={signal:false},signal={signal:true};
    const read=await image(zero,zero),left=await image(signal,zero),right=await image(zero,signal);
    const open=await image({metal:"sodium",signal:false,electron:{x:.36,dir:1},mark:.49},{metal:"magnesium",signal:false});
    const hidden=await image({signal:false,electron:{x:.36,dir:1},mark:.49},{signal:false,mark:.72});
    const marker=turn==="section"?await direction():null;
    const back=await image();
    const previous=calls;
    await frame();await frame();await frame();
    snapshots.push({
      marker,yaw:pose.yaw,pitch:pose.pitch,passiveCalls:calls-previous,sealedCalls:read.calls,openCalls:open.calls,
      pendingDiff:diff(pending,read),a:diff(left,read),b:diff(right,read),
      reveal:diff(open,read).count,leak:diff(hidden,read).count,reset:diff(back,pending).count,
      accessible:[pending,read,left,right,open].every(i=>i.label)&&
        new Set([pending,read,left,right,open].map(i=>i.label)).size===5&&
        read.label===hidden.label&&pending.label===back.label
    });
  }
  app.destroy();
  return {width:copy.width,height:copy.height,removed:!host.querySelector("canvas"),snapshots};
}

(async()=>{
  const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"],timeout:90000});
  try{
    const page=await browser.newPage({viewport:{width,height:720},colorScheme:theme,serviceWorkers:"block",reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const base=new URL(site),url=new URL("_threshold-visibility.html",base).href;
    await page.route(url,r=>r.fulfill({contentType:"text/html",body:'<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0}main{width:100%;height:min(55vw,410px)}</style><main></main>'}));
    await page.goto(url);
    for(const file of ["js/vendor/three-lab.min.js","js/threshold/rig.js"])await page.addScriptTag({url:new URL(file,base).href});
    const r=await page.evaluate(audit,theme);
    console.log(theme,JSON.stringify(r));
    assert.deepEqual(errors,[]);
    assert.ok(r.width>=280&&r.height>80&&r.removed);
    assert.equal(new Set(r.snapshots.map(v=>v.yaw)).size,4);
    const marker=r.snapshots.find(v=>v.marker)?.marker;
    assert.ok(marker&&marker.outbound.count>4&&marker.returning.count>4,"Both tails must be visible");
    assert.ok(marker.outbound.maxX<marker.x&&marker.returning.minX>marker.x,"Reversing the electron must reverse its tail");
    assert.ok(marker.surround-marker.centre>65,"The minus sign must remain visible inside the electron");
    for(const v of r.snapshots){
      assert.equal(v.leak,0,"Closed sleeves must conceal marks and electrons");
      assert.equal(v.reset,0,"No residue when resetting a pulse");
      assert.ok(v.accessible,"Meter readings and hidden states must be understandable without color");
      assert.equal(v.passiveCalls,0,"The rig must sleep while paused");
      assert.ok(v.reveal>.015*r.width*r.height,"Visible interior");
      assert.ok(v.a.count>8&&v.b.count>8&&v.pendingDiff.count>10,"Visible signal and zero");
      assert.ok(v.a.minX>r.width*.55&&v.b.minX>r.width*.55&&v.a.maxY<v.b.minY,"Only the corresponding meter changes");
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
