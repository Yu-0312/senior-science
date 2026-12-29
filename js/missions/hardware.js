/* Offline studio renderer. One context per page, shared by consecutive labs.
   Meshes are rebuilt only when an observation changes. Moving the camera
   never runs a simulation or modifies a saved transcript. */
(function(kit,T){
  "use strict";
  const hardware=kit.spatial;
  const palette={
    steel:[0xb9ccdf,.28,.72],chrome:[0xe2f0ff,.16,.9],dark:[0x203447,.42,.38],
    slate:[0x486076,.48,.33],rubber:[0x101825,.82,0],ceramic:[0xf1ead8,.36,.06],
    copper:[0xca6737,.27,.66],brass:[0xeba757,.29,.65],wood:[0xb47443,.74,.04],
    mint:[0x26c4a0,.3,.3],hot:[0xfba73b,.32,.2],blue:[0x2f88dd,.28,.25],
    red:[0xdb4642,.32,.22],violet:[0x9561de,.32,.24],chalk:[0xeef6ff,.69,0],
    glass:[0xb3edff,.15,.15,.18],water:[0x298cd5,.15,.08,.56],
    haze:[0x88deff,.48,.12,.24],smoke:[0x526b87,.38,.1,.64],
    glow:[0x58ffca],laser:[0xff5758],sun:[0xffda57],ray:[0x59c6ff],uv:[0xc09aff],
    // An additive light experiment uses transmitted channels, independent
    // of the material lighting used on its shutters and stand.
    additiveR:[0xff0000],additiveG:[0x00ff00],additiveB:[0x0000ff],
    additiveRG:[0xffff00],additiveRB:[0xff00ff],additiveGB:[0x00ffff],additiveRGB:[0xffffff]
  };
  const norm=p=>new T.Vector3(p[0],-p[1],p[2]);
  const center=p=>new T.Vector3(p[0]-240,120-p[1],p[2]);
  const unit=new T.Vector3(0,1,0),axis=new T.Vector3(1,0,0),normal=new T.Vector3(0,0,1);
  const scale=(k,n)=>Math.round(k*n)/n;
  const tau=Math.PI*2,deg=Math.PI/180;
  const css=hex=>"#"+hex.toString(16).padStart(6,"0");
  function spring(o){
    const a=center(o.a),b=center(o.b),d=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(unit,d.clone().normalize());
    const m=Math.min(420,Math.max(10,Math.ceil(o.n*15)));
    return Array.from({length:m+1},(_,j)=>{
      const t=j/m,w=t*tau*o.n;
      return new T.Vector3(Math.cos(w)*o.r,0,Math.sin(w)*o.r).applyQuaternion(q).add(a).addScaledVector(d,t);
    });
  }
  // Three's default Catmull-Rom splines round sharp bends. A linear curve
  // keeps the exact corners of optical paths, connectors and broken wires.
  class Segments extends T.Curve {
    constructor(points){super();this.points=points;}
    getPoint(t,out=new T.Vector3()){
      const p=this.points,n=p.length-1,x=t*n,i=Math.min(n-1,Math.floor(x));
      return out.copy(p[i]).lerp(p[i+1],x-i);
    }
    getPointAt(u,p){return this.getPoint(u,p);}
  }
  // Reuse the last frame's geometry, lights and material programs. Only the
  // shapes present now are retained, including when a path is redrawn at
  // many different positions. A moving rod only needs a new transform.
  function assemblyCache(){
    return {shapes:new Map(),materials:new Map(),meshes:[]};
  }
  function assemble(model,low=false,pool=assemblyCache()) {
    const root=new T.Group(),{materials,shapes,meshes}=pool,next=new Map();
    function shape(key,make){
      if(!next.has(key))next.set(key,shapes.get(key)||make());
      return next.get(key);
    }
    const boxGeometry=(w,h,d)=>{
      const r=Math.min(w*.16,h*.16,d*.16,2.5);
      if(low||r<.7)return new T.BoxGeometry(w,h,d);
      return new T.RoundedBoxGeometry(w,h,d,1,r);
    };
    for(const o of model.forms){
      const values=palette[o.mat];
      if(!values)throw Error(model.id+" material "+o.mat);
      if(!materials.has(o.mat)){
        const [color,roughness,metalness,opacity=1]=values;
        const m=values.length===1?new T.MeshBasicMaterial({color,toneMapped:false}):
          new T.MeshStandardMaterial({color,roughness,metalness,opacity,transparent:opacity<1,
            side:opacity<1?T.DoubleSide:T.FrontSide,depthWrite:opacity===1,envMapIntensity:1.05});
        materials.set(o.mat,m);
      }
      const pos=o.at?center(o.at):new T.Vector3(),q=new T.Quaternion();
      let g,stretch=[1,1,1];
      if(o.kind==="box"){
        const {w,h,d}=o;
        g=shape("B"+[w,h,d],()=>boxGeometry(w,h,d));
        q.setFromEuler(new T.Euler(o.pitch,o.yaw,-o.roll,"YXZ"));
      }else if(o.kind==="ball"){
        g=shape("S",()=>new T.SphereGeometry(1,low?12:32,low?8:22));
        stretch=[o.r,o.ry,o.rz];
      }else if(o.kind==="beam"||o.kind==="rod"){
        const a=center(o.a),b=center(o.b),dir=b.clone().sub(a),len=dir.length();
        pos.copy(a).lerp(b,.5);
        if(o.kind==="beam"){
          g=shape("T"+[len,o.h,o.d],()=>boxGeometry(len,o.h,o.d));
          q.setFromUnitVectors(axis,dir.normalize());
        }else{
          const n=low?10:(Math.max(o.r,o.end)>12?44:o.r>2?26:12);
          const radius=Math.max(o.r,o.end),top=o.end/radius,bottom=o.r/radius;
          g=shape("R"+[top,bottom,n],()=>new T.CylinderGeometry(top,bottom,1,n));
          stretch=[radius,len,radius];
          q.setFromUnitVectors(unit,dir.normalize());
        }
      }else if(o.kind==="hoop"){
        g=shape("H"+[o.r,o.t],()=>new T.TorusGeometry(o.r,o.t,low?6:10,low?22:56));
        q.setFromUnitVectors(normal,norm(o.normal).normalize());
      }else if(o.kind==="lathe"){
        g=shape("L"+o.profile,()=>new T.LatheGeometry(o.profile.map(p=>new T.Vector2(...p)),low?36:96));
        if(o.normal)q.setFromUnitVectors(unit,norm(o.normal).normalize());
      }else if(o.kind==="prism"){
        g=shape("P"+[o.d,...o.xy],()=>{
          const s=new T.Shape(o.xy.map(p=>new T.Vector2(p[0]-240,120-p[1])));
          return new T.ExtrudeGeometry(s,{depth:o.d,bevelEnabled:false});
        });
        pos.z=o.z-o.d/2;
      }else if(o.kind==="coil"||o.kind==="path"){
        const coil=o.kind==="coil";
        g=shape(coil?"C"+[o.a,o.b,o.n,o.r,o.t]:"W"+[o.r,o.points],()=>{
          const points=coil?spring(o):o.points.map(center);
          return new T.TubeGeometry(new Segments(points),points.length-1,coil?o.t:o.r,low?5:9,false);
        });
      }else throw Error("geometry "+o.kind);
      const m=materials.get(o.mat);
      const i=root.children.length;
      const obj=meshes[i]||=new T.Mesh(g,m);
      obj.geometry=g;obj.material=m;
      obj.position.copy(pos);obj.quaternion.copy(q);obj.scale.set(...stretch);
      obj.castShadow=obj.receiveShadow=!m.transparent&&!m.isMeshBasicMaterial;
      obj.userData.part=o;
      root.add(obj);
    }
    for(const [key,g] of shapes)if(!next.has(key))g.dispose();
    meshes.length=root.children.length;
    pool.shapes=next;
    root.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(root);
    return {root,bounds,dispose(){
      for(const g of next.values())g.dispose();
      for(const m of materials.values())m.dispose();
      next.clear();materials.clear();meshes.length=0;
    }};
  }

  // A small depth-buffered CPU renderer for WebGL-disabled classrooms.
  // Uses the same world transforms as WebGL. Back-facing facets are skipped.
  function software(canvas){
    const ctx=canvas.getContext("2d",{alpha:true}),mvp=new T.Matrix4(),matrix=new T.Matrix4();
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),norm=new T.Vector3();
    const key=new T.Vector3(-.54,.72,.64).normalize(),half=key.clone().add(normal).normalize();
    let depth,image;
    return function draw(world,camera){
      const w=canvas.width,h=canvas.height;
      if(!image||image.width!==w||image.height!==h){
        image=ctx.createImageData(w,h);depth=new Float32Array(w*h);
      }
      const rgba=image.data;
      depth.fill(Infinity);rgba.fill(0);
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const point=(p,i,v)=>v.fromBufferAttribute(p,i).applyMatrix4(mvp);
      for(const transparent of [false,true])for(const obj of world.children){
        if(obj.material.transparent!==transparent)continue;
        const [hex,rough,metal,opacity=1]=palette[obj.userData.part.mat];
        const red=hex>>16,green=hex>>8&255,blue=hex&255;
        mvp.multiplyMatrices(matrix,obj.matrixWorld);
        const {index,attributes}=obj.geometry,points=attributes.position;
        const n=index?index.count:points.count;
        for(let i=0;i<n;i+=3){
          point(points,index?index.getX(i):i,a);
          point(points,index?index.getX(i+1):i+1,b);
          point(points,index?index.getX(i+2):i+2,c);
          const ax=(a.x+1)*w*.5,ay=(1-a.y)*h*.5,bx=(b.x+1)*w*.5,by=(1-b.y)*h*.5,cx=(c.x+1)*w*.5,cy=(1-c.y)*h*.5;
          const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
          if(area>=-.001)continue;
          const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
          const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
          if(minX>maxX||minY>maxY)continue;
          const az=a.z,dz=b.z-az,ez=c.z-az;
          let light=1,highlight=0;
          if(rough!=null){
            a.fromBufferAttribute(points,index?index.getX(i):i).applyMatrix4(obj.matrixWorld);
            b.fromBufferAttribute(points,index?index.getX(i+1):i+1).applyMatrix4(obj.matrixWorld).sub(a);
            c.fromBufferAttribute(points,index?index.getX(i+2):i+2).applyMatrix4(obj.matrixWorld).sub(a);
            norm.crossVectors(b,c).normalize().transformDirection(camera.matrixWorldInverse);
            light=.62+.52*Math.max(0,norm.dot(key))+.1*norm.y;
            highlight=(metal*155+30)*Math.pow(Math.max(0,norm.dot(half)),15+(1-rough)*35)+Math.pow(1-Math.max(0,norm.z),3)*35;
          }
          const R=red*light+highlight,G=green*light+highlight,B=blue*light+highlight;
          for(let y=minY;y<=maxY;y++){
            let j=y*w+minX;
            for(let x=minX;x<=maxX;x++,j++){
              const u=((x-ax)*ey-(y-ay)*ex)/area,v=(dx*(y-ay)-dy*(x-ax))/area;
              if(u<0||v<0||u+v>1)continue;
              const z=az+dz*u+ez*v;
              if(z>=depth[j])continue;
              depth[j]=z;
              const p=j*4,old=(1-opacity)*rgba[p+3]/255,total=opacity+old;
              rgba[p]=(R*opacity+rgba[p]*old)/total;rgba[p+1]=(G*opacity+rgba[p+1]*old)/total;
              rgba[p+2]=(B*opacity+rgba[p+2]*old)/total;rgba[p+3]=total*255;
            }
          }
        }
      }
      ctx.putImageData(image,0,0);
    };
  }

  let shared;
  function create(){
    if(shared)return shared;
    let canvas=document.createElement("canvas"),gpu,draw;
    try{
      const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true});
      if(gl){
        gpu=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
        gpu.setClearColor(0x000000,0);gpu.toneMapping=T.NeutralToneMapping;
        gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFShadowMap;
      }
    }catch{gpu=null;canvas=document.createElement("canvas");}
    if(!gpu)draw=software(canvas);
    const camera=new T.PerspectiveCamera(30,1,1,4600),scene=new T.Scene();
    if(gpu){
      const key=new T.DirectionalLight(0xfff3dd,2.03),rim=new T.DirectionalLight(0xc2daff,1.65);
      key.position.set(-335,530,360);rim.position.set(425,234,-550);
      key.castShadow=true;key.shadow.mapSize.set(1024,1024);
      Object.assign(key.shadow.camera,{left:-345,right:345,top:340,bottom:-340,near:80,far:1580});
      key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.32;key.shadow.bias=-.0003;
      scene.add(key,rim,new T.HemisphereLight(0xf7faff,0xb6a38d,.86));
      const room=new T.Scene();
      for(const [x,y,z,w,h,k] of [[0,60,0,91,78,3.1],[-63,1,4,18,90,3.6],[44,0,35,24,80,1.75],[22,0,-44,92,35,2.2],[0,-58,0,85,85,.39]]){
        const softbox=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(0xeff4ff).multiplyScalar(k),side:T.DoubleSide}));
        softbox.position.set(x,y,z);softbox.lookAt(0,0,0);room.add(softbox);
      }
      const pmrem=new T.PMREMGenerator(gpu);
      scene.environment=pmrem.fromScene(room,.06).texture;
      pmrem.dispose();
      for(const panel of room.children){panel.geometry.dispose();panel.material.dispose();}
    }
    const pool=assemblyCache();
    let last=null,geometry;
    function load(model){
      if(last===model)return;
      if(geometry){
        scene.remove(geometry.root);
        if(!model||model.id!==last.id)geometry.dispose();
        else geometry.root.clear();
        geometry=null;
      }
      last=null;
      if(!model)return;
      geometry=assemble(model,!gpu,pool);
      scene.add(geometry.root);last=model;
    }

    const p=new T.Vector3(),q=new T.Quaternion(),point=new T.Vector3();
    const project=at=>{
      point.copy(center(at)).applyMatrix4(camera.matrixWorldInverse);
      const depth=-point.z;
      point.applyMatrix4(camera.projectionMatrix);
      return [(1+point.x)/2,(1-point.y)/2,point.z,depth];
    };
    function paint(model,{az,el,zoom=1,at,width,height,dpr=1,frameRange}){
      load(model);
      const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));
      if(canvas.width!==w||canvas.height!==h){
        if(gpu)gpu.setSize(w,h,false);
        else {canvas.width=w;canvas.height=h;}
      }
      const aspect=w/h,tan=Math.tan(camera.fov*deg/2);
      const target=center(at||model.camera.at);
      const direction=new T.Vector3(Math.sin(az*deg)*Math.cos(el*deg),Math.sin(el*deg),Math.cos(az*deg)*Math.cos(el*deg));
      camera.aspect=aspect;
      camera.position.copy(target).addScaledVector(direction,780);
      camera.lookAt(target);
      q.copy(camera.quaternion).invert();
      let range=model.camera.span*.45/(tan*aspect);
      // Fit individual rotated components, not the empty corners of a huge
      // scene bounding box. Keep a small margin for the mounting hardware.
      for(const mesh of geometry.root.children){
        const g=mesh.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        const {min,max}=g.boundingBox;
        for(let i=0;i<8;i++){
          p.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z);
          p.applyMatrix4(mesh.matrixWorld).sub(target).applyQuaternion(q);
          range=Math.max(range,p.z+1.095*Math.max(Math.abs(p.x)/aspect,Math.abs(p.y))/tan);
        }
      }
      const distance=frameRange||Math.max(90,range/zoom);
      camera.position.copy(target).addScaledVector(direction,distance);
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      if(gpu)gpu.render(scene,camera);else draw(geometry.root,camera);
      return distance;
    }
    canvas.dataset.engine=gpu?"webgl":"cpu";
    shared={canvas,paint,project,release:()=>load(null)};
    return shared;
  }
  Object.assign(hardware,{palette,assemble,create});
})(window.ProbeLab,window.THREE);
