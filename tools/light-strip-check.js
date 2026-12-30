#!/usr/bin/env node
// node tools/light-strip-check.js [URL] [chromium|webkit|firefox] [--cpu]
// Read the displayed sRGB values rather than relying on shader source or
// scene metadata. All scenes use the real classroom renderer, in one tab.
"use strict";
const assert=require("node:assert/strict");
const [root="http://127.0.0.1:49455/",name="chromium"]=process.argv.slice(2);
const cpu=process.argv.includes("--cpu");
(async()=>{
  const browser=await require("playwright")[name].launch(name==="chromium"&&!cpu?
    {args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]}:{});
  try{
    const page=await browser.newPage({serviceWorkers:"block",reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    if(cpu)await page.addInitScript(()=>{
      const native=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith("webgl")?null:native.call(this,type,...args);
      };
    });
    await page.goto(new URL("missions.html?view=3d#double-slit/studio",root).href,{waitUntil:"domcontentloaded"});
    await page.locator('.volume[data-ready=true] .viewport').waitFor();
    const results=await page.evaluate(()=>{
      const {studio:S,spatial:B}=ProbeLab,id="double-slit",m=S.labs.get(id);
      const display=B.create(),w=1460,h=780,copy=document.createElement("canvas");
      copy.width=w;copy.height=h;
      const ctx=copy.getContext("2d",{willReadFrequently:true});
      const history=S.history(m,m.example),bad=[];
      let n=0,max=0,seen=0;
      const pick=at=>{
        const [u,v]=display.project(at);
        return ctx.getImageData(Math.floor(w*u),Math.floor(h*v),1,1).data;
      };
      const sample=(state,angle)=>{
        const frame=S.frame(m,state),model=B.build(id,frame);
        display.paint(model,{...model.camera,width:w,height:h,az:angle,el:3});
        ctx.clearRect(0,0,w,h);ctx.drawImage(display.canvas,0,0);
        const strips=model.forms.filter(o=>o.kind==="lightStrip");
        if(!strips.length)throw Error("missing film");
        // The last row sits behind the sliding mask. Include it at a
        // different height and skip the three apertures and their rims.
        for(const strip of strips){
          const [mx,my,mz]=strip.at;
          for(let i=4;i<strip.pixels.length-5;i+=3){
            const x=mx+strip.w*((i+.5)/strip.pixels.length-.5);
            const [pitch,shift]=state.base;
            if(my>100&&[0,1,2].some(j=>Math.abs(x-138-20*(shift+j*pitch))<24))continue;
            const value=strip.pixels[i],expected=[value>>16,value>>8&255,value&255,255];
            const pixel=Array.from(pick([x,my,mz]));
            const delta=Math.max(...pixel.map((c,j)=>Math.abs(c-expected[j])));
            n++;max=Math.max(max,delta);
            if(delta>3&&bad.length<10)bad.push({angle,step:state.prior.length,i,x,my,pixel,expected});
          }
          seen++;
        }
      };
      // Alternating observations tests freshness when the length stays
      // fixed and when the number of simultaneously visible rows changes.
      for(const angle of [0,17,-19])for(const i of [0,2,3,2,5,8,5,3,8])sample(history[i].state,angle);
      return {engine:display.canvas.dataset.engine,n,max,seen,bad};
    });
    console.log(name,JSON.stringify(results),errors);
    if(cpu)assert.equal(results.engine,"cpu");
    assert(results.n>1500&&results.seen>=45);
    assert.deepEqual(results.bad,[]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
