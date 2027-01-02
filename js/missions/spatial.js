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
      if(kind==="slide"&&tool.stops)part.stop=key==="z"?base.j:key==="v"?base.v:base.i;
      // A projected pad can address one set of cells, or a pair of
      // calibrated axes. The camera still interpolates in local x/y.
      if(grid)part.grid=grid;
      if(kind==="pad"&&key==="xz"&&tools.get("x")?.stops&&tools.get("z")?.stops)part.cell=[base.i,base.j];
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
    // Free-exploration sample selector for identification labs (never present in challenge mode).
    if(tools.get("v")?.kind==="drag"&&base.vs?.length>1&&Number.isInteger(base.v)&&!parts.some(p=>p.key==="v")){
      const n=base.vs.length;
      const plate=forms.find(f=>f.kind==="box"&&f.w>=180&&f.h<=24&&f.d>=40&&(f.mat==="dark"||f.mat==="slate"));
      const cx0=plate?plate.at[0]:camera.at[0];
      const y=plate?plate.at[1]-plate.h/2:214;
      const z=plate?plate.at[2]+plate.d/2-7:44;
      const w=plate?plate.w:320;
      const span=Math.min(Math.max(56,(n-1)*24),w*.36);
      const left=cx0-w/2+18+span/2,right=cx0+w/2-18-span/2;
      const avoid=[];
      for(const p of parts){
        if(p.points)for(const pt of p.points)avoid.push(pt);
        else avoid.push(p.at);
      }
      let best=right,bestScore=-1;
      for(const [cx,bonus] of [[left,12],[(left+right)/2,0],[right,12]]){
        let minD=Infinity;
        for(const a of avoid){
          const d=Math.hypot(cx-a[0],(y-a[1])*1.2,(z-a[2])*.8);
          if(d<minD)minD=d;
        }
        if(minD+bonus>bestScore){bestScore=minD+bonus;best=cx;}
      }
      const pts=Array.from({length:n},(_,i)=>[best-span/2+span*i/(n-1),y-5,z,i,0]);
      const vx=pts[base.v][0];
      box([best,y-1,z],span+16,2.6,10,"dark");
      box([best,y-2.5,z],span+11,1.2,6.4,"slate");
      for(let i=0;i<n;i++)rod([pts[i][0],y-2.8,z],[pts[i][0],y-4,z],1.5,i===base.v?"ray":"chalk");
      box([vx,y-5.2,z],11,4.8,8.5,"blue");
      box([vx,y-7.8,z],7.5,1.3,5,"ray");
      slide(base.vLabel||"",pts[base.v].slice(0,3),"v",pts);
      if(base.vShort)parts.at(-1).shortLabel=base.vShort;
    }
    return {id,forms,parts,camera};
  }
  // Invert a projected rail or pad without an invisible mesh. Perspective
  // shortens the far side, so interpolate with reciprocal camera depth. If
  // the part is viewed edge-on, its label still selects the diagram tool.
  // The angle between marks on a dial is often nonuniform. At phone
  // size the original projected step can be just two pixels. Enlarge each
  // interval of this temporary guide separately, retaining its direction.
  // Only calibrated stops can be selected. This never changes the geometry
  // or physical values of the instrument itself.
  function stopGuide(points,at,width,height,room){
    const minStep=Math.min(21,Math.max(16,width*.042));
    let track=[[0,0]];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const step=Math.hypot(dx,dy);
      if(step<.1)break;
      const f=Math.max(1,minStep/step);
      const [x,y]=track[i-1];
      track.push([x+dx*f,y+dy*f]);
    }
    // An enlarged projection must fit the drawing AND the finger's travel.
    // Picking up the actual part can start much closer to a screen edge
    // than its text label. Freeze the scale at the start of the gesture.
    const fit=path=>{
      const min=j=>Math.min(...path.map(p=>p[j]));
      const span=j=>Math.max(...path.map(p=>p[j]))-min(j);
      const x=min(0),y=min(1),w=span(0),h=span(1);
      let s=Math.min(1,(width-48)/w,(height-40)/h);
      if(room)for(const p of path)for(let j=0;j<2;j++){
        const d=p[j]-path[at][j];
        if(d)s=Math.min(s,room[d<0?j:j+2]/Math.abs(d));
      }
      return {x,y,w,h,s};
    };
    let area=track.length===points.length&&fit(track);
    // An edge-on dial folds back over earlier marks. Compare all pairs,
    // not just adjacent ones. Unroll only this temporary guide to a row
    // of equally spaced detents. The original camera and values stay put.
    const precision=!area||track.some(([x,y],i)=>track.some(([u,v],j)=>
      j<i&&Math.hypot(x-u,y-v)*area.s<14));
    if(precision){
      area=null;
      const [ax,ay]=points[0],[bx,by]=points[points.length-1];
      const dirs=[[1,0],[0,-1],[-1,0],[0,1]];
      if(Math.hypot(bx-ax,by-ay)>12)dirs.sort(([x,y],[u,v])=>(u-x)*(bx-ax)+(v-y)*(by-ay));
      for(const [dx,dy] of dirs){
        const row=points.map((_,i)=>[19*i*dx,19*i*dy]),fitRow=fit(row);
        if(!area||fitRow.s>area.s){track=row;area=fitRow;}
        if(area.s*19>=16)break;
      }
    }
    if(precision)area.s=Math.max(area.s,Math.min(12/19,(width-48)/area.w,(height-40)/area.h));
    const {x,y,w,h,s}=area;
    if(!(s>0))return null;
    const origin=(pos,u,start,end,limit)=>Math.max(12,Math.min(limit-12-end*s,pos-(u-start)*s));
    const offset=(p,n)=>p+(p<n/2?1:-1)*Math.min(n*.24,60);
    const [px,py]=points[at];
    const left=origin(precision&&!w?offset(px,width):px,track[at][0],x,w,width);
    const top=origin(precision&&!h?offset(py,height):py,track[at][1],y,h,height);
    for(const p of track){
      p[0]=left+(p[0]-x)*s;p[1]=top+(p[1]-y)*s;
    }
    const start={x:track[at][0],y:track[at][1]};
    return {track,pad:false,gain:1,start,stops:true,precision,read(dx,dy){
      let best=Infinity,index=at;
      for(let i=0;i<track.length;i++){
        const d=(track[i][0]-start.x-dx)**2+(track[i][1]-start.y-dy)**2;
        if(d<best){best=d;index=i;}
      }
      return {point:track[index],value:[points[index][2],points[index][3]]};
    }};
  }
  function guide(part,project,width,height,room){
    if(!part.kind)return null;
    const points=part.points.map(p=>{
      const [x,y,,w=1]=project(p);
      return [x*width,y*height,p[3],p[4],1/w];
    });
    if(points.some(p=>p[4]<=0||!p.every(Number.isFinite)))return null;
    if(Number.isInteger(part.stop)&&points[part.stop])return stopGuide(points,part.stop,width,height,room);
    const pad=part.kind==="pad",n=points.length;
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const span=k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]));
    const extent=Math.max(span(0),span(1));
    const scaleBy=Math.max(1,Math.min(110,width*.35,height*.44)/extent);
    // When the projected measuring pad is nearly edge-on, unfold its
    // calibrated cells. Preserve axis directions as far as the view allows.
    // Other pads (freehand and classroom) stay continuous.
    if(part.cell){
      const [i,j]=part.cell,nx=points[2][2],ny=points[2][3];
      const [u,v]=project(part.at),x0=u*width,y0=v*height;
      const gain=Math.min(4,scaleBy);
      const visible=points.every((p,t)=>{
        const a=points[(t+1)%4],b=points[(t+3)%4];
        const dx=(p[0]-x0)*gain,dy=(p[1]-y0)*gain;
        if(room&&(-dx>room[0]||-dy>room[1]||dx>room[2]||dy>room[3]))return false;
        if(Math.min(x0+dx,y0+dy,width-x0-dx,height-y0-dy)<8)return false;
        const gap=Math.abs(cross(p,a,b))/Math.hypot(a[0]-p[0],a[1]-p[1]);
        return gap*gain>=(t%2?nx:ny)*15;
      });
      if(!visible){
        const size=Math.min(21,(width-48)/nx,(height-40)/ny);
        const step=(axis,k,n,sign)=>{
          if(!room)return sign*size;
          const fit=d=>{
            const back=d>0?k:n-k,ahead=n-back;
            return Math.min(size,back?room[axis]/back:Infinity,ahead?room[axis+2]/ahead:Infinity);
          };
          const a=fit(sign),b=fit(-sign);
          // On a partially scrolled-off board a full sweep may not fit.
          // Keep the ticks distinct; a student can continue in a new drag.
          return a>=14||a>=b?sign*Math.max(12,a):-sign*Math.max(12,b);
        };
        const sx=step(0,i,nx,points[1][0]<points[0][0]-7?-1:1);
        const sy=step(1,j,ny,points[3][1]>points[0][1]+7?1:-1);
        const at=(u,v)=>[width*.5+(u-nx/2)*sx,height*.5+(v-ny/2)*sy];
        const track=points.map(p=>at(p[2],p[3])),ticks=[];
        for(let b=0;b<=ny;b++)for(let a=0;a<=nx;a++)ticks.push(at(a,b));
        const [x,y]=at(i,j);
        const limit=(k,n)=>Math.max(0,Math.min(n,Math.round(k)));
        return {track,ticks,pad:true,gain:1,start:{x,y},precision:true,read(dx,dy){
          const u=limit(i+dx/sx,nx),v=limit(j+dy/sy,ny);
          return {point:at(u,v),value:[u,v]};
        }};
      }
    }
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
    let gain=Math.min(narrow?16:4,scaleBy);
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
  // A tap on the instrument itself picks the stop under the finger, so a
  // card, peg or scale mark works like its label. Each stop reaches half
  // way to its neighbour. Stops too close to aim at in the current view
  // are left to the label and its enlarged guide.
  function tapStop(parts,project,width,height,x,y){
    let best=null;
    for(const part of parts){
      if(!Number.isInteger(part.stop)||!part.points?.[part.stop])continue;
      const at=part.points.map(p=>{
        const [u,v,,w=1]=project(p);
        return w>0?[u*width,v*height]:null;
      });
      at.forEach((q,i)=>{
        if(!q)return;
        const gap=Math.min(...[at[i-1],at[i+1]].filter(Boolean).map(r=>Math.hypot(r[0]-q[0],r[1]-q[1])));
        const distance=Math.hypot(q[0]-x,q[1]-y);
        if(gap<14||distance>Math.min(38,gap/2)||best&&best.distance<=distance)return;
        best={distance,part,index:i,value:[part.points[i][3],part.points[i][4]]};
      });
    }
    return best;
  }
  kit.spatial={models,solid,build,guide,tapStop};
})(window.ProbeLab ||= {});
