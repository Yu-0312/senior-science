/* node tools/build-inquiry-art.js http://127.0.0.1:8000/ [--apply]
   Generate bilingual, text-free thumbnail sheets from the measurement
   examples actually used in class. No browser state is imported. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const args=process.argv.slice(2),partial=args.includes("--partial"),application=args.includes("--apply");
const dir="icons/"+(application?"applications":"inquiry");
const url=new URL("missions.html?view=2d#freefall",args[0]);
(async()=>{
  const browser=await require("playwright").chromium.launch();
  try{
    const tab=await browser.newPage({serviceWorkers:"block"});
    await tab.goto(url.href,{waitUntil:"domcontentloaded",timeout:60000});
    const list=await tab.evaluate(app=>Array.from((app?PhysicsApplicationIndex:PhysicsInquiryIndex).keys()),application);
    if(!partial)assert.equal(list.length,226);
    fs.mkdirSync(dir,{recursive:true});
    let bytes=0;
    for(let i=0;i<list.length;i+=20){
      const art=await tab.evaluate(async ({ids,application})=>{
        const lib=ProbeLab,B=lib.inquiry;
        const canvas=document.createElement("canvas"),c=canvas.getContext("2d");
        const w=320,h=160;
        canvas.width=5*w;canvas.height=4*h;
        c.fillStyle="#0b1624";c.fillRect(0,0,canvas.width,canvas.height);
        for(const [j,id] of ids.entries()){
          const m=lib.cases.get(id);
          let p;
          if(application){
            await lib.measure.prepare?.(m);
            const C=lib.consequence;
            p=C.open(m,C.demo(m,0)).plan;
          }else{
            await B.prepare(m);
            const s=B.demo(m,0,3);
            p=B.open(m,0,s.rows).plan;
          }
          const a=B.start(p);
          const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
          svg.setAttribute("viewBox","0 0 480 240");
          svg.setAttribute("width",w*2);svg.setAttribute("height",h*2);
          lib.art.paint(svg,()=>p.draw(a,1));
          for(const t of svg.querySelectorAll("text"))t.remove();
          svg.prepend(document.querySelector(".material-library defs").cloneNode(true));
          for(const g of B.grips(p,a))if(g.mark){
            const n=document.createElementNS(svg.namespaceURI,"circle");
            for(const [k,v] of Object.entries({cx:g.x,cy:g.y,r:8,fill:g.color,stroke:"#0b1624","stroke-width":3}))
              n.setAttribute(k,v);
            svg.append(n);
          }
          const img=new Image();
          img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg));
          await img.decode();
          const x=j%5*w,y=Math.floor(j/5)*h;
          c.drawImage(img,x,y,w,h);
          const pix=c.getImageData(x,y,w,h).data;
          let count=0;
          for(let k=0;k<pix.length;k+=4)if(pix[k+1]>66)count++;
          if(count<45)throw Error(id+" incomplete thumbnail");
        }
        return canvas.toDataURL("image/webp",.92);
      },{ids:list.slice(i,i+20),application});
      assert(art.startsWith("data:image/webp;base64,"));
      const body=Buffer.from(art.split(",")[1],"base64");
      fs.writeFileSync(dir+"/set-"+(i/20)+".webp",body);
      bytes+=body.length;
    }
    console.log(list.length,"opening drawings",Math.ceil(list.length/20),"sheets",bytes,"bytes");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
