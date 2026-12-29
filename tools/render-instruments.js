#!/usr/bin/env node
/* Generate lightweight catalog views from the same *initial* 3D geometry used
   by the lab. Deliberately exclude labels, saved observations and solutions.
   Development only. From the repo root with Playwright + Chromium installed:
     node tools/render-instruments.js [--field | --probe] [id ...]
   No server, external resources or network required. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
// Catalog views have to convey the working parts at 94 px. A frontal gauge
// or a higher view down the track can read better than the interactive pose.
// Only change the photograph. Each scene starts with its usual controls.
const portrait={
  "freefall":[-28,24],"projectile":[-39,13],"vernier-micrometer":[-10,8],"inertia":[16,42],"newton2":[-28,24],
  "two-rope-equilibrium":[-10,8],"atwood":[-28,24],"newton3":[-28,24],"hookes-law":[-10,8],
  "spring-series-parallel":[-10,8],"rolling-motion":[16,42],"pulley-system":[-10,8],
  "incline-friction-coefficient":[-28,24],"collision":[-39,13],"impulse":[-39,13],"center-of-mass":[-28,24],
  "force-time-profile":[-10,8],"skateboard-push":[-28,24],"energy-track":[-28,24],"conservative":[-10,8],
  "work-angle":[-28,24],"wind-turbine":[46,17],"angular-momentum":[16,42],"kepler-orbits":[16,42],
  "satellite-orbit":[-28,24],"conical-pendulum":[16,42],"pendulum":[-19,18],"physical-pendulum":[-39,13],
  "gas":[-10,8],"viscosity-reynolds":[-10,8],"density-lab":[-10,8],"four-stroke-engine":[-10,8],
  "wave-types":[-10,8],"doppler":[-28,24],"resonance-tube":[33,32],"reflection-boundary":[-10,8],
  "air-column-resonance":[-28,24],"string-wave-speed":[-10,8],"seismic-waves":[-10,8],"noise-barrier":[-28,24],
  "mirror":[-28,24],"lens":[-39,13],"lens-displacement":[-28,24],"dispersion":[-10,8],
  "optical-instruments":[-10,8],"fiber-optics":[-39,13],"human-eye":[-10,8],"photometry-inverse-square":[33,32],
  "lens-focal-measurement":[-39,13],"apparent-depth":[-28,24],"brewster-angle":[-10,8],"coulomb":[-10,8],
  "resistors":[-10,8],"voltage-divider":[-10,8],"equipotential-mapping":[33,32],
  "parallel-plate-capacitor":[-39,13],"lorentz":[-10,8],"coil-torque":[-10,8],"eddy-current":[-28,24],
  "em-polarization":[-28,24],"dc-motor":[-28,24],"solenoid-field":[-22,19],"photoelectric":[-10,8],
  "rutherford":[-10,8],"blackbody":[-10,8],"radiation-shielding":[-39,13],"cathode-ray-em":[-10,8],
  "bohr-hydrogen":[-10,8],"nuclear-chain-reaction":[-39,13],
};
async function generate(){
  const field=process.argv.includes("--field"),probe=process.argv.includes("--probe");
  if(probe&&field)throw Error("The cover experiment uses the studio apparatus");
  const ids=probe?["photoelectric"]:process.argv.slice(2).filter(s=>s!=="--field");
  const browser=await require("playwright").chromium.launch({args:["--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({offline:true,serviceWorkers:"block"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const files=fs.readdirSync("js/missions").filter(x=>x.endsWith("-solids.js")&&x.startsWith("field-")===field).sort();
    if(field)files.unshift("mech.js","wave.js","em.js","field.js",...files.map(f=>f.replace("-solids.js",".js")));
    await page.addScriptTag({path:"js/vendor/three-lab.min.js"});
    for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","spatial","hardware"]
      .map(n=>n+".js").concat(files))await page.addScriptTag({path:"js/missions/"+f});
    assert.deepEqual(errors,[]);
    const models=await page.evaluate(()=>[...ProbeLab.spatial.models.keys()].map(id=>id.replace(/^field-/,"")).sort());
    const folder=field?"icons/field/":"icons/benches/";
    fs.mkdirSync(folder,{recursive:true});
    const pinsFile="js/missions/bench-pins.js";
    const photographs=!probe&&!field;
    // A partial rendering refreshes only the requested pictures and their
    // matching anchor coordinates. Never carry old entries into a full run.
    const pins=new Map();
    if(photographs&&ids.length&&fs.existsSync(pinsFile)){
      const data=fs.readFileSync(pinsFile,"utf8");
      for(const row of JSON.parse(data.slice(data.indexOf("["),data.lastIndexOf("]")+1)))pins.set(...row);
    }
    let count=0,size=0;
    for(const id of ids.length?ids:models){
      assert(models.includes(id),"No model for "+id);
      const {url,anchors}=await page.evaluate(([id,angle,field,probe])=>{
        const {spatial:B,studio:S,fieldwork:F}=ProbeLab;
        function initial(){
          if(!field){
            const l=S.labs.get(id);
            // Half the starting voltage, still with all three shutters closed.
            const state=probe?{base:[9,(1<<18)|(1<<9),-1,28],prior:[]}:l.initial;
            return B.build(id,{...S.frame(l,state),atlas:!probe});
          }
          const spec=F.labs.get(id).scenarios[0];
          const q=ProbeLab.inputs(spec,F.initial(spec));
          const controls=new Map(spec.axes.map((axis,i)=>["a"+i,{label:axis.label,kind:"drag",apply:true,index:i}]));
          return B.build("field-"+id,{state:{base:{v:0,q,t:0,sent:false},prior:[]},controls});
        }
        const model=initial(),display=B.create();
        const w=640,h=320,dpr=3;
        const camera=angle?{...model.camera,az:angle[0],el:angle[1]}:model.camera;
        display.paint(model,{...camera,width:w,height:h,dpr});
        const source=display.canvas;
        const buf=document.createElement("canvas"),g=buf.getContext("2d",{willReadFrequently:true});
        buf.width=source.width;buf.height=source.height;
        g.drawImage(source,0,0);
        const a=g.getImageData(0,0,buf.width,buf.height).data;
        let x0=buf.width,y0=buf.height,x1=0,y1=0;
        for(let y=0;y<buf.height;y++)for(let x=0;x<buf.width;x++)if(a[4*(y*buf.width+x)+3]>10){
          x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
        }
        if(x1-x0<10||y1-y0<10)throw Error("Empty apparatus "+id);
        const art=document.createElement("canvas"),ctx=art.getContext("2d");
        const out=field||probe?1:1.5;
        art.width=w*out;art.height=h*out;
        ctx.scale(out,out);
        const scale=.935*Math.min(w/(x1-x0+1),h/(y1-y0+1));
        ctx.imageSmoothingQuality="high";
        ctx.translate(w/2,h/2);
        ctx.scale(scale,scale);
        ctx.drawImage(buf,-(x1+x0)/2,-(y1+y0)/2);
        // Project through the very same camera and crop as the photograph.
        // Store thousandths of its width and height so CSS scaling, zoom, and
        // both localizations can share a single set of targets.
        const anchors=field||probe?[]:model.parts.map(({at})=>{
          const [x,y]=display.project(at);
          return [
            Math.round(1000*(.5+(x*buf.width-(x1+x0)/2)*scale/w)),
            Math.round(1000*(.5+(y*buf.height-(y1+y0)/2)*scale/h))
          ];
        });
        display.release();
        // Fine wires and the edge of a lens can cover less than a pixel
        // in the downsampled photo. Preserve those edges on dark cards.
        const frame=ctx.getImageData(0,0,art.width,art.height),pixels=frame.data;
        for(let j=0;j<pixels.length;j+=4){
          const alpha=pixels[j+3]/255;
          if(!alpha)continue;
          pixels[j+3]=255*alpha*(1+.34*(1-alpha));
          for(let i=0;i<3;i++){
            const v=pixels[j+i]/255;
            pixels[j+i]=255*(v+.19*v*(1-v)*(1.4-v));
          }
        }
        ctx.putImageData(frame,0,0);
        return {url:art.toDataURL("image/webp",out>1 ? .88 :.9),anchors};
      },[id,field?null:portrait[id],field,probe]);
      assert(url.startsWith("data:image/webp;base64,"));
      const data=Buffer.from(url.split(",")[1],"base64");
      fs.writeFileSync(probe?"icons/photoelectric-09.webp":folder+id+".webp",data);
      if(photographs)pins.set(id,anchors);
      count++;size+=data.length;
    }
    assert.deepEqual(errors,[]);
    if(photographs){
      const rows=[...pins].sort(([a],[b])=>a<b?-1:a>b?1:0).map(row=>"  "+JSON.stringify(row));
      fs.writeFileSync(pinsFile,"/* Projected part anchors in thousandths. Generated by tools/render-instruments.js. */\n"+
        "window.ProbeLab.studio.photoPins=new Map([\n"+rows.join(",\n")+"\n]);\n");
    }
    console.log(count+" catalog images generated, "+size+" bytes");
  }finally{await browser.close();}
}
generate().catch(e=>{console.error(e);process.exitCode=1;});
