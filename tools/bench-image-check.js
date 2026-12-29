#!/usr/bin/env node
/* Check the actual projected picture, without a server or a GPU.
   Optional BENCH_REVIEW path generates contact sheets for optical review.
   Run after node tools/render-instruments.js */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const folder=process.env.BENCH_REVIEW;
(async()=>{
  const browser=await require("playwright").chromium.launch();
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1440,height:904},deviceScaleFactor:1.5});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.evaluate(()=>{window.ProbeLab={studio:{}};});
    for(const f of ["catalog","bench-pins","part-notes"])await page.addScriptTag({path:"js/missions/"+f+".js"});
    const ids=await page.evaluate(()=>ProbeLab.catalog.map(c=>c[0]));
    assert.equal(ids.length,226);
    let parts=0;
    const detached=[],close=[];
    if(folder)fs.mkdirSync(folder,{recursive:true});
    await page.addStyleTag({content:`
      body{margin:0;display:grid;grid-template-columns:repeat(4,360px);background:#0d1823;color:#fff;font:14px/1.2 sans-serif}
      article{box-sizing:border-box;width:360px;border:2px solid #0d1823;background:#203449;height:226px}
      div{position:relative;background:radial-gradient(#314963,#172331);width:356px;height:178px}
      img{width:100%;height:100%}span{position:absolute;border-radius:50%;box-sizing:border-box;transform:translate(-50%,-50%);background:#022c23a0;outline:1px solid #0a202c;box-shadow:0 0 0 2px #fafeed;width:15px;height:15px;color:#adfee3;text-align:center;font:bold 11px/15px monospace}
      p{margin:4px 6px;overflow-wrap:anywhere}strong{font:600 12px/1.2 monospace;color:#ffc67d}`});
    const n=16;
    for(let start=0;start<ids.length;start+=n){
      const rows=ids.slice(start,start+n).map(id=>[id,fs.readFileSync("icons/benches/"+id+".webp","base64")]);
      const results=await page.evaluate(async({rows,start})=>{
        const {photoPins,partCaptions}=ProbeLab.studio;
        const canvas=document.createElement("canvas"),c=canvas.getContext("2d",{willReadFrequently:true});
        const el=(tag,parent,text="")=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
        document.body.replaceChildren();
        let count=0;
        const detached=[],close=[];
        for(const [i,[id,src]] of rows.entries()){
          const article=el("article",document.body),box=el("div",article),image=el("img",box);
          image.src="data:image/webp;base64,"+src;
          await image.decode();
          const w=image.naturalWidth,h=image.naturalHeight;
          if(w!==960||h!==480)throw Error(id+" wrong resolution "+w+"×"+h);
          canvas.width=w;canvas.height=h;c.drawImage(image,0,0);
          const points=photoPins.get(id),names=partCaptions.get(id);
          const row=el("p",article);el("strong",row,String(start+i+1).padStart(3,"0")+" ");
          row.append(names.map((name,j)=>(j+1)+name).join(" "));
          for(const [j,[x,y]] of points.entries()){
            count++;
            const cx=Math.round(x*w/1000),cy=Math.round(y*h/1000),r=35;
            const pixels=c.getImageData(cx-r,cy-r,r*2+1,r*2+1).data;
            let d=Infinity;
            for(let a=3;a<pixels.length;a+=4)if(pixels[a]>32){
              const p=a>>2;d=Math.min(d,Math.hypot(p%(r*2+1)-r,Math.floor(p/(r*2+1))-r));
            }
            if(d>10){
              // The hook on a force gauge is an open ring. Check that the
              // anchor is surrounded by the ring on all sides, even where
              // its centre is completely transparent.
              const spokes=Array.from({length:12},(_,i)=>{
                const a=i*Math.PI/6;
                for(let t=10;t<=r;t++){
                  const x=r+Math.round(t*Math.cos(a)),y=r+Math.round(t*Math.sin(a));
                  if(pixels[4*(x+y*(2*r+1))+3]>32)return true;
                }
                return false;
              });
              if(!spokes.every(Boolean))detached.push([id,j,names[j],Math.round(d)]);
            }
            for(let k=0;k<j;k++)if(Math.hypot((x-points[k][0])*w/1000,(y-points[k][1])*h/1000)<8)close.push([id,k,j]);
            const marker=el("span",box,j+1);marker.style.left=x/10+"%";marker.style.top=y/10+"%";
          }
        }
        return {count,detached,close};
      },{rows,start});
      parts+=results.count;detached.push(...results.detached);close.push(...results.close);
      if(folder)await page.screenshot({path:path.join(folder,"sheet-"+String(start/n+1).padStart(2,"0")+".png")});
    }
    console.log({models:ids.length,parts,detached,close});
    assert.deepEqual(errors,[]);
    assert.deepEqual(detached,[],"Part marker is outside its object");
    assert.deepEqual(close,[],"Markers are too close together");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
