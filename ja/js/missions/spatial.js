/* Small, deterministic description of the hardware. Coordinates follow the
   480 × 240 instrument board, with +z toward the student. Each model uses the
   recorded observation. Orbiting the camera never changes that observation. */
(function(kit){
  "use strict";
  const models=new Map();
  const solid=(id,fn)=>{
    if(models.has(id)||typeof fn!=="function")throw Error("duplicate solid "+id);
    models.set(id,fn);
  };
  function build(id,frame) {
    const forms=[],parts=[];
    const {base,prior}=frame.state,tools=frame.controls;
    const camera={az:24,el:18,at:[240,123,0],span:470};
    function view(az,el,at=camera.at,span=470){Object.assign(camera,{az,el,at,span});}
    const mark=(label,at,key)=>parts.push({label,at,key});
    // Register a real sliding/rotating part, or a planar pad. Each stop
    // stores xyz on the instrument and xy on the calibrated measuring view.
    // Both views dispatch the same checked actions and share a transcript.
    const bind=(kind,label,at,key,points,grid)=>{
      const tool=tools.get(key);
      if(tool?.kind!=="drag")return mark(label,at);
      const part={label,at,key,kind,points};
      // A projected pad can address one set of cells, or a pair of
      // calibrated axes. The camera still interpolates in local x/y.
      if(grid)part.grid=grid;
      parts.push(part);
    };
    const slide=(...args)=>bind("slide",...args),pad=(...args)=>bind("pad",...args);
    // Classroom models use physical units. Do not quantize their motion to
    // pixels on a 480×240 board, or round until the live control is known.
    function adjust(label,at,index,stops){
      parts.push({label,at,key:"p"+index,lessonAxis:index,kind:"slide",
        points:stops.map(([x,y,z,value])=>[x,y,z,value,0])});
    }
    function choose(label,at,index){
      parts.push({label,at,key:"p"+index,lessonAxis:index,choice:true});
    }
    const pin=(key,z=0)=>{
      const p=tools.get(key);
      return p?[p.x,p.y,z]:null;
    };
    const box=(at,w,h,d,mat="steel",roll=0,yaw=0,pitch=0)=>{
      if(w>0&&h>0&&d>0)forms.push({kind:"box",at,w,h,d,mat,roll,yaw,pitch});
    };
    const ball=(at,r,mat="steel",ry=r,rz=r)=>{
      if(r>0&&ry>0&&rz>0)forms.push({kind:"ball",at,r,ry,rz,mat});
    };
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    const rod=(a,b,r,mat="steel",end=r)=>{
      if(r>=0&&end>=0&&(r||end)&&dist(a,b)>1e-5)forms.push({kind:"rod",a,b,r,end,mat});
    };
    const beam=(a,b,h,d,mat="steel")=>{
      if(h>0&&d>0&&dist(a,b)>1e-5)forms.push({kind:"beam",a,b,h,d,mat});
    };
    const hoop=(at,r,t,mat="steel",normal=[0,0,1])=>{
      if(r>0&&t>0)forms.push({kind:"hoop",at,r,t,mat,normal});
    };
    // Each point is [radius, distance along the axis]. Vessels point
    // upwards by default. A lens can share the direction of its optical rail.
    const lathe=(at,profile,mat="steel",normal)=>{
      if(profile.length<2)return;
      const part={kind:"lathe",at,profile,mat};
      if(normal)part.normal=normal;
      forms.push(part);
    };
    const arrow=(a,b,r=2,mat="mint")=>{
      const d=dist(a,b);if(d<.05)return;
      const shaft=Math.min(.45,6*r/d);
      const tip=b.map((v,i)=>v+(a[i]-v)*shaft);
      rod(a,tip,r,mat);rod(tip,b,2.45*r,mat,0);
    };
    const path=(pts,r=1.5,mat="mint")=>{
      const points=pts.filter((p,i)=>i===0||dist(p,pts[i-1])>1e-4);
      if(points.length>1&&r>0)forms.push({kind:"path",points,r,mat});
    };
    // Flat-ended polygonal extrusion in the diagram plane.
    const prism=(xy,z,d,mat="glass")=>{
      if(xy.length>=3&&d>0)forms.push({kind:"prism",xy,z,d,mat});
    };
    // A vertical helical spring on any chosen axis.
    const coil=(a,b,r,n,t=1.5,mat="copper")=>{
      if(dist(a,b)>.05&&n>0&&r>0&&t>0)forms.push({kind:"coil",a,b,r,n,t,mat});
    };
    const baseplate=(x=240,y=222,w=424,d=125,z=0)=>{
      box([x,y+4,z],w,8,d,"dark");
      box([x,y,z],w-3,2,d-3,"slate");
      for(const dx of [-1,1])for(const dz of [-1,1]){
        const px=x+dx*(w/2-10),pz=z+dz*(d/2-10);
        rod([px,y-1.4,pz],[px,y-.7,pz],2.6,"steel");
        box([px,y-1.55,pz],3.7,.4,.85,"dark",0,.6);
        rod([px,y+8,pz],[px,y+12,pz],5,"rubber");
      }
    };
    const stand=(x,y,z=0,bottom=221)=>{
      rod([x,bottom,z],[x,bottom-5,z],16,"dark",13);
      rod([x,bottom-5,z],[x,y,z],2.8,"steel");
      rod([x,y-3,z],[x,y+5,z],5,"brass");
    };
    // A row of measured sRGB samples lives on the instrument's front
    // surface. Samples are centred in their bins, including on the CPU.
    const lightStrip=(at,w,h,pixels)=>{
      if(w<=0||h<=0||!pixels.length||!pixels.every(c=>Number.isInteger(c)&&c>=0&&c<=0xffffff))
        throw Error(id+" invalid light strip");
      forms.push({kind:"lightStrip",at,w,h,mat:"#ffffff",pixels});
    };
    const k={box,ball,rod,beam,hoop,lathe,path,prism,coil,arrow,lightStrip,baseplate,stand,mark,slide,pad,adjust,choose,view,pin,tools,
      prior,phase:prior.length,final:!frame.stage?.test,met:frame.met,won:frame.won};
    // The atlas describes the complete instrument in its starting pose.
    // Pin numbers live in shared classroom URLs, so the order must survive
    // a new control or a different sequence of stages in the activity.
    if(frame.atlas)k.atlas=(...order)=>{
      const pins=order.map(ref=>typeof ref==="number"?parts[ref]:{label:ref[0],at:ref[1]});
      if(pins.some(p=>!p?.at||!p.label))throw Error("invalid atlas anchor "+id);
      parts.splice(0,parts.length,...pins);
    };
    models.get(id)(k,base);
    return {id,forms,parts,camera};
  }
  // Invert a projected rail or pad without an invisible mesh. Perspective
  // shortens the far side, so interpolate with reciprocal camera depth. If
  // the part is viewed edge-on, its label still selects the diagram tool.
  function guide(part,project,width,height){
    if(!part.kind)return null;
    const points=part.points.map(p=>{
      const [x,y,,w=1]=project(p);
      return [x*width,y*height,p[3],p[4],1/w];
    });
    if(points.some(p=>p[4]<=0||!p.every(Number.isFinite)))return null;
    const pad=part.kind==="pad",n=points.length;
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const span=k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]));
    const extent=Math.max(span(0),span(1));
    // A pair can reach a mechanical limit with only one stop left.
    // Keep a short linked track usable while it is still visible.
    const linked=!pad&&part.grid?.second!=null;
    // The edge of a banked road and the height of a hanging weight
    // may move by just a few pixels. Magnify those real strokes too.
    const classroom=part.lessonAxis!=null;
    const narrow=linked&&extent<7||classroom&&extent<22;
    if(extent<(classroom?3:linked?1:7))return null;
    if(pad&&Math.abs(cross(points[0],points[1],points[2]))<extent*5)return null;
    function nearest(p){
      let distance=Infinity,answer;
      function mix(nodes,weights){
        const z=weights.reduce((s,w,i)=>s+w*nodes[i][4],0);
        const at=k=>nodes.reduce((s,a,i)=>s+a[k]*weights[i]*(k<2?1:a[4]/z),0);
        // A linkage is a list of valid pairs, such as the two ends of a
        // film strip. Interpolate its position but snap both readings at
        // the same physical midpoint, including when seen in perspective.
        if(part.lessonAxis!=null)return {x:at(0),y:at(1),value:[at(2)]};
        if(linked){
          const pair=nodes[weights[1]*nodes[1][4]>weights[0]*nodes[0][4]?1:0];
          return {x:at(0),y:at(1),value:[pair[2],pair[3]]};
        }
        return {x:at(0),y:at(1),value:[Math.min(480,Math.max(0,Math.round(at(2)))),
          Math.min(240,Math.max(0,Math.round(at(3))))]};
      }
      if(pad)for(const [a,b,c] of [[points[0],points[1],points[2]],[points[0],points[2],points[3]]]){
        const area=cross(a,b,c);
        if(Math.abs(area)<.001)continue;
        const u=cross(p,b,c)/area,v=cross(a,p,c)/area;
        // On a shared diagonal the two sums can both round just above 1.
        if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return mix([a,b,c],[u,v,1-u-v]);
      }
      for(let i=1;i<(pad?n+1:n);i++){
        const a=points[i-1],b=points[i%n],dx=b[0]-a[0],dy=b[1]-a[1];
        const u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
        const d=(p[0]-a[0]-dx*u)**2+(p[1]-a[1]-dy*u)**2;
        if(d<distance){distance=d;answer=mix([a,b],[1-u,u]);}
      }
      return answer;
    }
    const [x,y]=project(part.at);
    const start=nearest([x*width,y*height]);
    // An enlarged guide makes closely spaced stops controllable by touch.
    // Keep the initial pick fixed during the entire drag.
    let gain=Math.min(narrow?16:4,Math.max(1,Math.min(110,width*.35,height*.44)/extent));
    // Keep a magnified classroom grip on the instrument, even when
    // picking it up at the very last stop on a narrow screen.
    if(part.lessonAxis!=null){
      const cap=(u,x,w)=>u===x?Infinity:((u<x?x:w-x)-8)/Math.abs(u-x);
      for(const p of points)gain=Math.max(1,Math.min(gain,cap(p[0],start.x,width),cap(p[1],start.y,height)));
    }
    const scale=(x,y)=>[start.x+(x-start.x)*gain,start.y+(y-start.y)*gain];
    const track=points.map(p=>scale(p[0],p[1]));
    return {track,pad,gain,start,read(dx,dy){
      const p=nearest([start.x+dx/gain,start.y+dy/gain]);
      return {point:scale(p.x,p.y),value:p.value};
    }};
  }
  kit.spatial={models,solid,build,guide};
})(window.ProbeLab ||= {});
