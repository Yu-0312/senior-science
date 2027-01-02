/* Offline studio renderer. One context per page, shared by consecutive labs.
   Meshes are rebuilt only when an observation changes. Moving the camera
   never runs a simulation or modifies a saved transcript. */
(function(kit,T){
  "use strict";
  const hardware=kit.spatial;
  // [sRGB, roughness, metalness, opacity]. Keep paint and enamel diffuse
  // so that their reflections stay distinct from those of the metal fittings.
  // Rubber, dark, slate and steel are separate steps above the navy stage.
  // Enamels keep the hues that stand for polarity, heat and switch state.
  const palette={
    steel:[0xb1c4d4,.31,.82],chrome:[0xdce8f3,.14,.95],dark:[0x23394b,.53,0],
    slate:[0x435f79,.58,0],rubber:[0x202934,.88,0],ceramic:[0xeae3d0,.42,0],
    copper:[0xd07348,.3,.78],brass:[0xe5ad58,.27,.78],wood:[0xb87e4e,.8,0],
    mint:[0x26c4a0,.4,0],hot:[0xfba73b,.4,0],blue:[0x2f88dd,.4,0],
    red:[0xdb4642,.4,0],violet:[0x9561de,.4,0],chalk:[0xeef3f8,.72,0],
    glass:[0xa0dcf3,.12,0,.2],water:[0x298cd5,.15,0,.56],
    haze:[0x88deff,.5,0,.24],smoke:[0x5f758c,.45,0,.64],
    glow:[0x58ffca],laser:[0xff5758],sun:[0xffda57],ray:[0x59c6ff],uv:[0xc09aff],
    // An additive light experiment uses transmitted channels, independent
    // of the material lighting used on its shutters and stand.
    additiveR:[0xff0000],additiveG:[0x00ff00],additiveB:[0x0000ff],
    additiveRG:[0xffff00],additiveRB:[0xff00ff],additiveGB:[0x00ffff],additiveRGB:[0xffffff]
  };
  // Literal sRGB values are for sources and screens. They are never
  // shaded like metal, or added to the shared named-material palette.
  function surface(mat) {
    if (typeof mat!=="string") return;
    if (mat[0]!=="#") return Object.hasOwn(palette,mat) ? palette[mat] : undefined;
    if (/^#[0-9a-f]{6}$/i.test(mat)) return [parseInt(mat.slice(1),16)];
  }
  const norm=p=>new T.Vector3(p[0],-p[1],p[2]);
  const center=p=>new T.Vector3(p[0]-240,120-p[1],p[2]);
  const unit=new T.Vector3(0,1,0),axis=new T.Vector3(1,0,0),normal=new T.Vector3(0,0,1);
  const tau=Math.PI*2,deg=Math.PI/180;
  // One lamp rig for both renderers. Keep the back light well above the
  // usual 18° camera. Level with it, every bench top mirrored the lamp.
  const lamp={key:[-345,480,440],rim:[400,440,-440]};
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
    constructor(points,radius=0){
      super();
      this.points=points;
      if(!radius)return;
      // On a steep zigzag two consecutive bisectors may be almost
      // perpendicular to the connecting edge. Insert rings just inside
      // the straight edges without moving any of the original samples.
      const rail=[points[0]];
      for(let i=1;i<points.length-1;i++){
        const p=points[i],a=points[i-1],b=points[i+1];
        const left=new T.Vector3().subVectors(a,p),right=new T.Vector3().subVectors(b,p);
        if(left.dot(right)>.25*left.length()*right.length()){
          rail.push(p.clone().lerp(a,Math.min(.22,1.25*radius/left.length())),p,
            p.clone().lerp(b,Math.min(.22,1.25*radius/right.length())));
        }else rail.push(p);
      }
      rail.push(points.at(-1));
      this.points=rail;
    }
    getPoint(t,out=new T.Vector3()){
      const p=this.points,n=p.length-1,x=t*n,i=Math.min(n-1,Math.floor(x));
      return out.copy(p[i]).lerp(p[i+1],x-i);
    }
    getPointAt(u,p){return this.getPoint(u,p);}
    // TubeGeometry samples one ring per vertex here. A curve sampled by
    // segment index cannot use Curve's default arc-length tangent. In a
    // narrow rectangular pulse that turned both rings along the vertical
    // edges and flattened the top. Bisect the two unit directions at a
    // corner so that neither adjacent span loses its cross-section.
    getTangentAt(u,out=new T.Vector3()){
      const p=this.points,n=p.length-1,x=Math.max(0,Math.min(n,u*n)),i=Math.round(x);
      if(i>0&&i<n&&Math.abs(x-i)<1e-6){
        out.subVectors(p[i],p[i-1]).normalize();
        out.add(new T.Vector3().subVectors(p[i+1],p[i]).normalize());
        if(out.lengthSq()>1e-12)return out.normalize();
      }
      const a=Math.min(n-1,Math.floor(x));
      return out.subVectors(p[a+1],p[a]).normalize();
    }
  }
  // Contact occlusion for the main flat bench or wiring board. One small
  // texture belongs to the assembly, not the individual contacts. Work in
  // instrument coordinates so it stays registered when the camera moves.
  const mapW=160,mapH=96;
  function contactMap(forms,pool){
    let board,score=0;
    for(const o of forms){
      if(o.kind!=="box"||o.roll||o.pitch||o.yaw||o.w<120||palette[o.mat]?.length!==3)continue;
      const side=Math.max(o.h,o.d),thick=Math.min(o.h,o.d);
      if(side<44||thick>26)continue;
      const weight=o.w*side/(1+.07*thick);
      if(weight>score){score=weight;board=o;}
    }
    if(!board)return;
    if(!pool.map){
      pool.map=new T.DataTexture(new Uint8Array(mapW*mapH*4),mapW,mapH);
      pool.map.minFilter=pool.map.magFilter=T.LinearFilter;
    }
    const pixels=pool.map.image.data;
    pixels.fill(255);
    // Red shades an upward face, green a front face. Leave the narrow
    // edges and underside white. Box UVs increase to the right and up.
    const up=board.h<board.d,channel=up?0:1,i=up?1:2,j=up?2:1,s=up?-1:1;
    const width=board.w,height=up?board.d:board.h;
    const plane=s*board.at[i]+(up?board.h:board.d)/2;
    const left=board.at[0]-width/2,bottom=board.at[j]+height/2;
    const sx=mapW/width,sy=mapH/height;
    for(const o of forms){
      if(o===board||palette[o.mat]?.length!==3)continue;
      let a,b,r=0,rx=0,ry=0,gap;
      if(o.kind==="box"&&!o.roll&&!o.pitch&&!o.yaw){
        a=b=o.at;
        const thickness=up?o.h:o.d;
        rx=o.w/2;ry=(up?o.d:o.h)/2;
        if(rx<1||ry<1||rx*ry>width*height*.18)continue;
        gap=s*a[i]-plane-thickness/2;
        if(gap+thickness<=0)continue;
      }else if(o.kind==="rod"||o.kind==="ball"){
        a=o.a||o.at;b=o.b||o.at;
        if(s*a[i]>s*b[i])[a,b]=[b,a];
        r=o.r;
        if(r<2||s*b[i]+r<=plane)continue;
        const rise=s*(b[i]-a[i]),run=Math.hypot(a[0]-b[0],a[j]-b[j]);
        gap=s*a[i]-plane-r*run/(Math.hypot(run,rise)||1);
        if(o.kind==="ball")gap-=r;
        if(rise>12)b=a;
      }else continue;
      gap=Math.max(0,gap);
      if(gap>=13)continue;
      const x=a[0]-left+.8,y=bottom-a[j]-.6,dx=b[0]-a[0],dy=a[j]-b[j];
      const softness=5+gap*.6+Math.min(5,r*.2),margin=softness+r,strength=111*(1-gap/13);
      const x0=Math.max(0,Math.floor((x+Math.min(0,dx)-rx-margin)*sx));
      const x1=Math.min(mapW,Math.ceil((x+Math.max(0,dx)+rx+margin)*sx));
      const y0=Math.max(0,Math.floor((y+Math.min(0,dy)-ry-margin)*sy));
      const y1=Math.min(mapH,Math.ceil((y+Math.max(0,dy)+ry+margin)*sy));
      const len=dx*dx+dy*dy;
      for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
        const X=(u+.5)/sx-x,Y=(v+.5)/sy-y,t=len?Math.min(1,Math.max(0,(X*dx+Y*dy)/len)):0;
        const h=Math.max(0,Math.abs(X-t*dx)-rx),k=Math.max(0,Math.abs(Y-t*dy)-ry);
        const fade=Math.max(0,Math.min(1,1-(Math.sqrt(h*h+k*k)-r)/softness));
        const p=4*(v*mapW+u)+channel;
        pixels[p]=Math.min(pixels[p],255-strength*fade*fade*(3-2*fade));
      }
    }
    pool.map.needsUpdate=true;
    return board;
  }

  // Precompute the wood swatch once for each CPU assembly. Grain and
  // contacts use a single lookup in the rasterizer, including on WebKit.
  function softwareMap(o,map,pool){
    if(o.mat!=="wood"||!(map||o.r>12))return map;
    if(!pool.grain){
      const grain=pool.grain=new Uint8Array(mapW*mapH*4);
      for(let i=0;i<mapW*mapH;i++){
        const x=(i%mapW+.5)/mapW,y=(Math.floor(i/mapW)+.5)/mapH;
        const f=y*86+Math.sin(x*5+y*11)*1.5+.45*Math.sin(x*13+y*9);
        const shade=240+15*(Math.sin(f+1.2*Math.sin(f*.36))+.6*Math.sin(f*2.7));
        grain.fill(Math.min(255,shade),4*i,4*i+4);
      }
    }
    if(!map)return pool.grain;
    for(let i=0;i<map.length;i++)map[i]*=pool.grain[i]/255;
    return map;
  }

  // Keep transmitted colours on the unlit path. Glass and liquid are
  // clearer head on, with a stronger reflection at grazing incidence.
  // Only parts darker than the contour gain a rim, so enamel hues and
  // white scales stay pure. Highlights then roll off below white without
  // a hue shift. The CPU renderer repeats both steps in display space.
  function finish(shader){
    shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>","")
      .replace("#include <opaque_fragment>",`
        float edge = 1.0 - abs(dot(normal,normalize(vViewPosition)));
        edge *= edge;
        #ifdef LAB_CLEAR
          diffuseColor.a = opacity * .63 + .31 * edge;
          outgoingLight += vec3(.22,.48,.64) * edge;
        #else
          float tone = max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          outgoingLight += vec3(.55,.8,1.0) * max(0.0,.31 - tone)
                         * edge * (.45 + .15*normal.y) * (1.0 - .6*metalness);
        #endif
        #ifdef LAB_WOOD
          float rings = vUv.y * 86.0 + sin(vUv.x * 5.0 + vUv.y * 11.0) * 1.5
                      + .45 * sin(vUv.x * 13.0 + vUv.y * 9.0);
          float grain = sin(rings + 1.2*sin(rings*.36)) + .6*sin(rings*2.7);
          outgoingLight *= 1.0 + vec3(.075,.1,.125)*grain*(1.0 - smoothstep(1.0,3.0,fwidth(rings)));
        #endif
        #ifdef USE_MAP
          vec2 facing = (normal * mat3(viewMatrix)).yz;
          vec2 shade = texture2D(map, vMapUv).rg;
          outgoingLight *= 1.0 - dot(1.0-shade,smoothstep(vec2(.975),vec2(.999),facing));
        #endif
        float peak = max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        if (peak > .6) outgoingLight *= (.6 + (peak-.6)/(1.0 + 2.78*(peak-.6))) / peak;
        #include <opaque_fragment>`);
  }

  // Abutting clear cylinders describe one vessel or pipe. Remove only
  // their shared end discs. Otherwise a bell jar fills up with bright
  // horizontal partitions and hides the evidence inside it.
  function joins(forms){
    const tubes=forms.filter(o=>o.kind==="rod"&&(o.mat==="glass"||o.mat==="water"));
    const joints=new Map();
    for(const a of tubes)for(const b of tubes){
      if(a===b||a.mat!==b.mat||Math.abs(a.end-b.r)>1e-7||a.b.some((x,i)=>Math.abs(x-b.a[i])>1e-7))continue;
      const u=norm(a.b).sub(norm(a.a)),v=norm(b.b).sub(norm(b.a));
      const A=u.length(),B=v.length();
      if(u.dot(v)<.999999*A*B)continue;
      const slope=Math.tan((Math.atan((a.r-a.end)/A)+Math.atan((b.r-b.end)/B))*.5);
      if(!joints.has(a))joints.set(a,[]);
      if(!joints.has(b))joints.set(b,[]);
      joints.get(a)[0]=slope*A/Math.max(a.r,a.end);
      joints.get(b)[1]=slope*B/Math.max(b.r,b.end);
    }
    return joints;
  }
  function cylinder(top,bottom,n,seam){
    const g=new T.CylinderGeometry(top,bottom,1,n);
    if(!seam)return g;
    const keep=[];
    for(const {start,count,materialIndex:i} of g.groups){
      if(!i||seam[i-1]==null)keep.push(...g.index.array.subarray(start,start+count));
    }
    g.clearGroups();g.setIndex(keep);
    // Match the slope on both sides of each join. The two rings at the
    // start of CylinderGeometry are the side vertices, top then bottom.
    const normal=g.attributes.normal;
    seam.forEach((s,row)=>{
      const length=Math.sqrt(1+s*s);
      for(let j=0;j<=n;j++){
        const a=tau*j/n;
        normal.setXYZ(row*(n+1)+j,Math.sin(a)/length,s/length,Math.cos(a)/length);
      }
    });
    return g;
  }

  // Retain the box index when softening the edges. Each face has a 4×4
  // grid, shared within a face so one box needs 96 vertices instead of 324.
  function bevel(w,h,d,r){
    const g=new T.BoxGeometry(w,h,d,3,3,3),{position:p,normal:n,uv}=g.attributes;
    const v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      v.set(Math.abs(a)>w/4?Math.sign(a):0,Math.abs(b)>h/4?Math.sign(b):0,
        Math.abs(c)>d/4?Math.sign(c):0).normalize();
      const x=(w/2-r)*Math.sign(a)+r*v.x,y=(h/2-r)*Math.sign(b)+r*v.y,z=(d/2-r)*Math.sign(c)+r*v.z;
      const X=n.getX(i),Y=n.getY(i),Z=n.getZ(i);
      uv.setXY(i,.5+(X?-X*z/d:(Z||1)*x/w),.5+(Y?-Y*z/d:y/h));
      p.setXYZ(i,x,y,z);n.setXYZ(i,v.x,v.y,v.z);
    }
    return g;
  }

  // A turned lip catches the room reflections on the edge of a wheel
  // or terminal. A unit profile can be shared by many cylindrical parts.
  function turned(n,h){
    const side=.5-h;
    return new T.LatheGeometry([[0,-.5],[.945,-.5],[1,-side],[1,side],[.945,.5],[0,.5]]
      .map(p=>new T.Vector2(...p)),n);
  }

  // Fitting a low-detail mesh with its own bounds can move the projected
  // handle when the graphics backend changes. Use the WebGL silhouette
  // for the camera only. Picking and visibility use the actual triangles.
  const ringFaces=10;
  function rodSides(o,machined){
    return machined&&o.r>30?128:Math.max(o.r,o.end)>12?44:o.r>2?26:12;
  }
  function fitBox(x,y,z){
    const max=new T.Vector3(Math.fround(x),Math.fround(y),Math.fround(z));
    return {min:max.clone().negate(),max};
  }
  const fullRod=fitBox(1,.5,1),thinRod=fitBox(Math.cos(Math.PI/26),.5,1);
  // Keep the cheaper five-sided wires in software. Only the camera needs
  // the extrema of the nine-sided profile used by WebGL. The two meshes
  // share a centerline and oriented frames at all of its vertices.
  const wireSides=9;
  const profile=Array.from({length:wireSides},(_,i)=>{
    const a=i/wireSides*tau;
    return [-Math.cos(a),Math.sin(a)];
  });
  function wireFit(g){
    const {path,radius,tubularSegments}=g.parameters;
    const fit=new T.Box3(),p=new T.Vector3(),offset=new T.Vector3();
    for(let i=0;i<=tubularSegments;i++){
      path.getPointAt(i/tubularSegments,p);
      for(const [x,y] of profile){
        offset.copy(g.normals[i]).multiplyScalar(x).addScaledVector(g.binormals[i],y);
        fit.expandByPoint(offset.normalize().multiplyScalar(radius).add(p));
      }
    }
    for(const v of [fit.min,fit.max])v.set(Math.fround(v.x),Math.fround(v.y),Math.fround(v.z));
    return fit;
  }
  function fitEnvelope(g,o,machined){
    // A single simplified geometry can back both 12- and 26-sided rods.
    // Cache the fit on each mesh, not on their shared geometry.
    if(o.kind==="path"||o.kind==="coil")return g.userData.wireFit||=wireFit(g);
    if(o.kind==="rod")return rodSides(o,machined)===26?thinRod:fullRod;
    if(o.kind==="hoop"){
      return g.userData.ringFit||=fitBox(o.r+o.t,o.r+o.t,o.t*Math.cos(Math.PI/ringFaces));
    }
    return null;
  }

  // Reuse the last frame's geometry, lights and material programs. Only the
  // shapes present now are retained, including when a path is redrawn at
  // many different positions. A moving rod only needs a new transform.
  // Reuse one texture for each simultaneously visible recording. Moving
  // the registration comb does not upload the same strip on every frame.
  function setStrip(material,pixels){
    let map=material.map,changed=false;
    if(!map||map.image.width!==pixels.length){
      map?.dispose();
      map=new T.DataTexture(new Uint8Array(pixels.length*4),pixels.length,1);
      map.colorSpace=T.SRGBColorSpace;
      material.map=map;
      material.needsUpdate=true;changed=true;
    }
    const data=map.image.data;
    for(let i=0,j=0;i<pixels.length;i++,j+=4){
      const color=pixels[i],r=color>>16,g=color>>8&255,b=color&255;
      if(data[j]===r&&data[j+1]===g&&data[j+2]===b&&data[j+3]===255)continue;
      data[j]=r;data[j+1]=g;data[j+2]=b;data[j+3]=255;changed=true;
    }
    if(changed)map.needsUpdate=true;
  }
  function assemblyCache(){
    return {shapes:new Map(),materials:new Map(),meshes:[]};
  }
  function assemble(model,low=false,pool=assemblyCache()) {
    const root=new T.Group(),{materials,shapes,meshes}=pool,next=new Map();
    function shape(key,make){
      if(!next.has(key))next.set(key,shapes.get(key)||make());
      return next.get(key);
    }
    const board=contactMap(model.forms,pool),joints=joins(model.forms);
    const boxGeometry=(w,h,d)=>{
      const r=Math.min(w*.2,h*.2,d*.2,2.8);
      if(r<(low?1.8:.7))return new T.BoxGeometry(w,h,d);
      return bevel(w,h,d,r);
    };
    // Number the distinct screen colours afresh on each observation.
    // The cache is bounded by simultaneous colours, not slider history.
    const spectrum=new Map();
    let strips=0;
    for(const o of model.forms){
      const values=surface(o.mat);
      if(!values)throw Error(model.id+" material "+o.mat);
      const machined=o.kind==="rod"&&o.r===o.end&&o.r>11&&values[2]>.6&&
        Math.hypot(o.a[0]-o.b[0],o.a[1]-o.b[1],o.a[2]-o.b[2])<.8*o.r;
      if(!o.pixels&&o.mat[0]==="#"&&!spectrum.has(o.mat))spectrum.set(o.mat,spectrum.size);
      const key=o.pixels?"light-"+(strips++):spectrum.has(o.mat)?spectrum.get(o.mat):o===board?"board-"+o.mat:machined?"turned-"+o.mat:o.mat;
      if(!materials.has(key)){
        const [color,roughness,metalness,opacity=1]=values;
        const m=values.length===1?new T.MeshBasicMaterial({color,toneMapped:false}):
          new (machined?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({color,roughness,metalness,opacity,transparent:opacity<1,
            side:opacity<1?T.DoubleSide:T.FrontSide,depthWrite:opacity===1});
        if(m.isMeshStandardMaterial){
          // A vessel bottom can coincide exactly with the plinth. Leave
          // the opaque mounting face in front at that depth.
          if(m.transparent){m.polygonOffset=true;m.polygonOffsetUnits=8;}
          if(o===board)m.map=pool.map;
          if(machined)m.anisotropy=.56;
          if(o.mat==="wood")m.defines.LAB_WOOD=m.defines.USE_UV=1;
          if(o.mat==="glass"||o.mat==="water")m.defines.LAB_CLEAR=1;
          m.onBeforeCompile=finish;
        }
        materials.set(key,m);
      }
      const pos=o.at?center(o.at):new T.Vector3(),q=new T.Quaternion();
      let g,stretch=[1,1,1];
      if(o.kind==="lightStrip"){
        g=shape("I"+[o.w,o.h],()=>new T.PlaneGeometry(o.w,o.h));
        if(!low)setStrip(materials.get(key),o.pixels);
      }else if(o.kind==="box"){
        const {w,h,d}=o;
        g=shape("B"+[w,h,d],()=>boxGeometry(w,h,d));
        q.setFromEuler(new T.Euler(o.pitch,o.yaw,-o.roll,"YXZ"));
      }else if(o.kind==="ball"){
        const big=low&&Math.max(o.r,o.ry,o.rz)>12;
        g=shape("S"+big,()=>new T.SphereGeometry(1,low?big?20:12:32,low?big?14:8:22));
        stretch=[o.r,o.ry,o.rz];
      }else if(o.kind==="beam"||o.kind==="rod"){
        const a=center(o.a),b=center(o.b),dir=b.clone().sub(a),len=dir.length();
        pos.copy(a).lerp(b,.5);
        if(o.kind==="beam"){
          g=shape("T"+[len,o.h,o.d],()=>boxGeometry(len,o.h,o.d));
          q.setFromUnitVectors(axis,dir.normalize());
        }else{
          const wide=Math.max(o.r,o.end)>12,seam=joints.get(o);
          const n=low?(seam||o.r>35?32:wide?24:o.r>4?16:10):rodSides(o,machined);
          const radius=Math.max(o.r,o.end),top=o.end/radius,bottom=o.r/radius;
          if(top===bottom&&radius>11&&len>1.3&&len<radius*5&&values.length===3&&o.mat!=="wood"){
            const h=len<radius*.6?.12:len<radius*2?.047:.018;
            g=shape("U"+[h,n],()=>turned(n,h));
          }else{
            g=shape("R"+[top,bottom,n,seam],()=>cylinder(top,bottom,n,seam));
          }
          stretch=[radius,len,radius];
          q.setFromUnitVectors(unit,dir.normalize());
        }
      }else if(o.kind==="hoop"){
        const big=low&&o.r>24;
        g=shape("H"+[o.r,o.t],()=>new T.TorusGeometry(o.r,o.t,low?big?8:6:ringFaces,low?big?36:22:56));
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
          const curve=new Segments(points,coil?0:o.r);
          return new T.TubeGeometry(curve,curve.points.length-1,coil?o.t:o.r,low?5:wireSides,false);
        });
      }else throw Error("geometry "+o.kind);
      const m=materials.get(key);
      if(typeof key==="number")m.color.setHex(values[0]);
      const i=root.children.length;
      const obj=meshes[i]||=new T.Mesh(g,m);
      obj.geometry=g;obj.material=m;
      obj.position.copy(pos);obj.quaternion.copy(q);obj.scale.set(...stretch);
      obj.castShadow=obj.receiveShadow=!m.transparent&&!m.isMeshBasicMaterial;
      obj.userData.part=o;
      if(low){
        obj.userData.frame=fitEnvelope(g,o,machined);
        obj.userData.map=softwareMap(o,m.map?.image.data,pool);
      }
      root.add(obj);
    }
    for(const [key,g] of shapes)if(!next.has(key))g.dispose();
    meshes.length=root.children.length;
    pool.shapes=next;
    root.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(root);
    return {root,bounds,dispose(){
      for(const g of next.values())g.dispose();
      for(const m of materials.values()){
        if(m.map&&m.map!==pool.map)m.map.dispose();
        m.dispose();
      }
      pool.map?.dispose();pool.map=pool.grain=null;
      next.clear();materials.clear();meshes.length=0;
    }};
  }

  // Two staggered samples per pixel at interactive resolutions. Resolve in
  // premultiplied space so a fine wire keeps its hue against either theme.
  function resolve(image,rgba){
    const {width:w,height:h,data}=image;
    const src=new Uint32Array(rgba.buffer),dst=new Uint32Array(data.buffer);
    let p=0;
    for(let y=0;y<h;y++)for(let i=2*y*w,end=i+w;i<end;i++,p++){
      if(src[i]===src[i+w]){dst[p]=src[i];continue;}
      const j=i*4,k=(i+w)*4,m=p*4,a=rgba[j+3],b=rgba[k+3],sum=a+b;
      if(a===b){
        // Average four equal-opacity channels together, without carries.
        dst[p]=(src[i]|src[i+w])-(((src[i]^src[i+w])>>>1)&0x7f7f7f7f);
        continue;
      }
      const f=a/sum;
      data[m]=rgba[j]*f+rgba[k]*(1-f);
      data[m+1]=rgba[j+1]*f+rgba[k+1]*(1-f);
      data[m+2]=rgba[j+2]*f+rgba[k+2]*(1-f);
      data[m+3]=sum*.5;
    }
  }

  // A depth-buffered CPU renderer for WebGL-disabled classrooms. Project
  // and light indexed vertices once, interpolating highlights across the
  // surface. The inverse transpose also handles the flattened lens normals.
  function software(canvas){
    const ctx=canvas.getContext("2d",{alpha:true});
    const vp=new T.Matrix4(),mvp=new T.Matrix4(),axes=new T.Matrix4();
    const pos=new T.Vector3(),n=new T.Vector3(),key=new T.Vector3(),half=new T.Vector3(),rim=new T.Vector3();
    let depth,image,rgba,vertices;
    // Separate horizontal spans keep the hot loops free of material
    // switches. Depth, light and gloss vary linearly along each span.
    function solid(i,end,z,dz,l,dl,g,dg,red,green,blue){
      for(;i<end;i++,z+=dz,l+=dl,g+=dg){
        if(z>=depth[i])continue;
        depth[i]=z;
        const p=i*4;
        rgba[p]=red*l+g;rgba[p+1]=green*l+g;rgba[p+2]=blue*l+g;rgba[p+3]=255;
      }
    }
    function coat(i,end,z,dz,l,dl,g,dg,red,green,blue,a,da){
      for(;i<end;i++,z+=dz,l+=dl,g+=dg,a+=da){
        if(z>=depth[i])continue;
        const p=i*4,old=(1-a)*rgba[p+3]/255,sum=a+old;
        rgba[p]=(Math.min(255,red*l+g)*a+rgba[p]*old)/sum;
        rgba[p+1]=(Math.min(255,green*l+g)*a+rgba[p+1]*old)/sum;
        rgba[p+2]=(Math.min(255,blue*l+g)*a+rgba[p+2]*old)/sum;
        rgba[p+3]=sum*255;
      }
    }
    function light(i,end,z,dz,U,du,offset,row){
      for(;i<end;i++,z+=dz,U+=du){
        if(z>=depth[i])continue;
        depth[i]=z;
        const u=Math.floor(row.length*U/(z+offset));
        const c=row[Math.max(0,Math.min(row.length-1,u))],p=4*i;
        rgba[p]=c>>16;rgba[p+1]=c>>8&255;rgba[p+2]=c&255;rgba[p+3]=255;
      }
    }
    function texture(i,end,z,dz,l,dl,g,dg,red,green,blue,U,du,V,dv,offset,surface,map){
      for(;i<end;i++,z+=dz,l+=dl,g+=dg,U+=du,V+=dv){
        if(z>=depth[i])continue;
        depth[i]=z;
        const X=Math.min(mapW-1,Math.max(0,Math.floor(mapW*U/(z+offset))));
        const Y=Math.min(mapH-1,Math.max(0,Math.floor(mapH*V/(z+offset))));
        const j=Y*mapW+X;
        const ao=.25+.75*map[j*4+surface]/255;
        const p=i*4,L=l*ao,G=g*ao;
        rgba[p]=red*L+G;rgba[p+1]=green*L+G;rgba[p+2]=blue*L+G;rgba[p+3]=255;
      }
    }
    function draw(world,camera){
      const w=canvas.width,h=canvas.height,samples=w*h<=800000?2:1,H=h*samples;
      if(!image||image.width!==w||image.height!==h){
        image=ctx.createImageData(w,h);depth=new Float32Array(w*H);
        rgba=samples===1?image.data:new Uint8ClampedArray(w*H*4);
      }
      depth.fill(0);rgba.fill(0);
      const view=camera.matrixWorldInverse,offset=1+camera.projectionMatrix.elements[10];
      vp.multiplyMatrices(camera.projectionMatrix,view);
      key.fromArray(lamp.key).transformDirection(view);
      rim.fromArray(lamp.rim).transformDirection(view);
      half.copy(key).add(normal).normalize();
      // Opaque, liquid/air, then the outer glass. Clear surfaces only test
      // the opaque depth. Drawing the vessel first used to hide the water.
      for(let pass=0;pass<3;pass++)for(const obj of world.children){
        const mat=obj.userData.part.mat;
        if(pass!==(obj.material.transparent?mat==="glass"?2:1:0))continue;
        const [hex,rough,metal,opacity=1]=surface(mat);
        // Thin translucent traces are tubes. WebGL blends both walls,
        // while this rasterizer shades only the front. Keep the opacity
        // of a screen or a vessel separate from the trace it surrounds.
        const coverage=mat==="haze"&&obj.userData.part.kind==="path"?1-(1-opacity)**2:opacity;
        const red=hex>>16,green=hex>>8&255,blue=hex&255;
        const brightest=Math.max(red,green,blue);
        const clear=mat==="glass"||mat==="water",machined=obj.material.anisotropy;
        const map=obj.userData.map,row=obj.userData.part.pixels;
        mvp.multiplyMatrices(vp,obj.matrixWorld);
        axes.multiplyMatrices(view,obj.matrixWorld).invert().transpose();
        const {index,attributes:{position,normal:normals,uv}}=obj.geometry,count=position.count;
        if(!vertices||vertices.length<count*6)vertices=new Float32Array(count*6);
        const v=vertices;
        for(let i=0,j=0;i<count;i++,j+=6){
          pos.fromBufferAttribute(position,i).applyMatrix4(mvp);
          v[j]=(1+pos.x)*w*.5-.5;v[j+1]=(1-pos.y)*H*.5-.5;v[j+2]=pos.z-1;
          let light=1,shine=0,alpha=coverage;
          if(rough!=null){
            n.fromBufferAttribute(normals,i).transformDirection(axes);
            const edge=(1-Math.abs(n.z))**2;
            light=.63+.44*Math.max(0,n.dot(key))+.24*Math.max(0,n.dot(rim))+.05*n.y;
            let d=Math.max(0,n.dot(half));
            d*=d;d*=d;d*=d;d*=d;
            const strip=Math.max(0,1-Math.abs(n.x+.43)*5-Math.abs(n.y)*.65)+.7*Math.max(0,1-Math.abs(n.x-.72)*6-Math.abs(n.y)*.65);
            shine=(1-rough)*((36+metal*108)*d*d+metal*94*strip*strip);
            if(machined&&Math.abs(uv.getY(i)-.5)>.26)shine+=25+24*Math.cos(2*tau*uv.getX(i)-.55);
            light+=shine*metal*.0026;
            shine*=1-metal*.64;
            if(clear){
              alpha=1-(1-(opacity*.63+.31*edge))**2;
              shine+=edge*67;
            }else{
              const dark=Math.max(0,1-(brightest*light+shine)/151);
              shine+=edge*dark*(.85+.25*n.y)*(1-.56*metal)*62;
            }
            // In sRGB, begin compressing a lit surface at about .6 linear.
            // Scale all channels together. Direct light, spectra and sensor
            // pixels never enter this branch and retain their exact values.
            const peak=brightest*light+shine;
            if(peak>203){
              const scale=(203+(peak-203)/(1+(peak-203)/47))/peak;
              light*=scale;shine*=scale;
            }
          }
          v[j+3]=light;v[j+4]=shine;v[j+5]=alpha;
        }
        const indices=index?.array,total=index?index.count:count;
        for(let i=0;i<total;i+=3){
          const a=indices?indices[i]*6:i*6,b=indices?indices[i+1]*6:a+6,c=indices?indices[i+2]*6:a+12;
          const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
          const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
          if(area>=-.0001)continue;
          let x1=ax,y1=ay,x2=bx,y2=by,x3=cx,y3=cy,tmp;
          if(y1>y2){tmp=x1;x1=x2;x2=tmp;tmp=y1;y1=y2;y2=tmp;}
          if(y2>y3){tmp=x2;x2=x3;x3=tmp;tmp=y2;y2=y3;y3=tmp;}
          if(y1>y2){tmp=x1;x1=x2;x2=tmp;tmp=y1;y1=y2;y2=tmp;}
          const minY=Math.max(0,Math.ceil(y1)),endY=Math.min(H,Math.ceil(y3));
          if(minY>=endY)continue;
          const s13=(x3-x1)/(y3-y1),s12=(x2-x1)/(y2-y1),s23=(x3-x2)/(y3-y2);
          const az=v[a+2],dz=v[b+2]-az,ez=v[c+2]-az;
          const l=v[a+3],dl=v[b+3]-l,el=v[c+3]-l;
          const g=v[a+4],dg=v[b+4]-g,eg=v[c+4]-g;
          const t=v[a+5],dt=v[b+5]-t,et=v[c+5]-t;
          const du=ey/area,dv=-dy/area;
          // Correct for perspective so the shade stays beneath the foot,
          // including on a long base seen nearly edge on.
          const surface=map?(normals.getY(a/6)>.98?0:normals.getZ(a/6)>.98?1:2):-1;
          let U=0,V=0,dU=0,dV=0,eU=0,eV=0;
          if(surface>=0||row){
            U=uv.getX(a/6)*(az+offset);V=uv.getY(a/6)*(az+offset);
            dU=uv.getX(b/6)*(v[b+2]+offset)-U;dV=uv.getY(b/6)*(v[b+2]+offset)-V;
            eU=uv.getX(c/6)*(v[c+2]+offset)-U;eV=uv.getY(c/6)*(v[c+2]+offset)-V;
          }
          const sz=dz*du+ez*dv,sl=dl*du+el*dv,sg=dg*du+eg*dv;
          const st=dt*du+et*dv,su=dU*du+eU*dv,sv=dV*du+eV*dv;
          // Intersect just the scanline. A diagonal ray can be hundreds
          // of pixels long and less than one pixel thick.
          for(let y=minY;y<endY;y++){
            const A=x1+(y-y1)*s13,B=y<y2?x1+(y-y1)*s12:x2+(y-y2)*s23;
            const sample=samples===2?(y%2?.25:-.25):0;
            const left=Math.max(0,Math.ceil(Math.min(A,B)-sample)),end=Math.min(w,Math.ceil(Math.max(A,B)-sample));
            const x0=left-ax+sample;
            if(left>=end)continue;
            const u=x0*du-(y-ay)*ex/area,k=x0*dv+(y-ay)*dx/area;
            const i=y*w+left,stop=y*w+end;
            const z=az+dz*u+ez*k,L=l+dl*u+el*k,G=g+dg*u+eg*k;
            if(pass)coat(i,stop,z,sz,L,sl,G,sg,red,green,blue,t+dt*u+et*k,st);
            else if(row)light(i,stop,z,sz,U+dU*u+eU*k,su,offset,row);
            else if(surface>=0)texture(i,stop,z,sz,L,sl,G,sg,red,green,blue,
              U+dU*u+eU*k,su,V+dV*u+eV*k,sv,offset,surface,map);
            else solid(i,stop,z,sz,L,sl,G,sg,red,green,blue);
          }
        }
      }
      if(samples===2)resolve(image,rgba);
      ctx.putImageData(image,0,0);
    }
    draw.release=()=>{depth=image=rgba=vertices=null;};
    return draw;
  }

  // Project the shape of each part onto a small label-placement grid. A
  // long slanted rod covers only its own silhouette, not the gaps on either
  // side. No canvas readback or second render pass is needed on the GPU.
  function clearanceGrid(){
    const W=112,H=72,stride=W+1;
    const shade=new Uint8Array(W*H),sum=new Uint32Array(stride*(H+1));
    const left=new Float32Array(H),right=new Float32Array(H);
    const x=new Float32Array(8),y=new Float32Array(8);
    const view=new T.Matrix4(),m=new T.Matrix4(),p=new T.Vector3();
    let sx,sy;
    // Integrate the occupied area, putting extra emphasis on small luminous
    // features and scale markings. The plinth is the safest place to overlap.
    function cost(l,t,r,b){
      const a=Math.max(0,Math.round(l*sx)),c=Math.min(W,Math.round(r*sx));
      const u=stride*Math.max(0,Math.round(t*sy)),v=stride*Math.min(H,Math.round(b*sy));
      return (sum[v+c]-sum[u+c]-sum[v+a]+sum[u+a])/Math.max(1,(c-a)*(v-u)/stride);
    }
    function span(j,l,r,ink){
      const end=j*W+Math.min(W,Math.ceil(r+.25));
      for(let k=j*W+Math.max(0,Math.floor(l-.25));k<end;k++)if(shade[k]<ink)shade[k]=ink;
    }
    function edge(a,b){
      const x0=x[a],x1=x[b],y0=y[a],y1=y[b];
      const lo=Math.max(0,Math.floor(Math.min(y0,y1))),hi=Math.min(H,Math.ceil(Math.max(y0,y1)));
      const slope=(x1-x0)/(y1-y0||1),xmin=Math.min(x0,x1),xmax=Math.max(x0,x1);
      for(let j=lo;j<hi;j++){
        const u=x0+slope*(j-y0),v=u+slope;
        left[j]=Math.min(left[j],Math.max(xmin,Math.min(u,v)));
        right[j]=Math.max(right[j],Math.min(xmax,Math.max(u,v)));
      }
    }
    // Do not fill the empty centre of a ring or the space between wires.
    function wire(mesh,o,ink,focal){
      const g=mesh.geometry;
      const points=g.userData.outline||=(o.kind==="path"?o.points.map(center):
        o.kind==="coil"?spring(o):Array.from({length:25},(_,i)=>
          new T.Vector3(o.r*Math.cos(tau*i/24),o.r*Math.sin(tau*i/24),0)));
      let a=0,b=0,rx=0,ry=0;
      for(let i=0;i<points.length;i++){
        const v=points[i],e=m.elements,depth=e[3]*v.x+e[7]*v.y+e[11]*v.z+e[15];
        p.copy(v).applyMatrix4(m);
        const u=(1+p.x)*W/2,w=(1-p.y)*H/2;
        const r=(o.t||o.r)*focal/Math.max(1,depth);
        const dx=Math.max(.48,r*sx),dy=Math.max(.48,r*sy);
        if(i){
          const lo=Math.max(0,Math.floor(Math.min(b-ry,w-dy))),hi=Math.min(H,Math.ceil(Math.max(b+ry,w+dy)));
          for(let j=lo;j<hi;j++){
            const y0=Math.max(0,Math.abs(b-j-.5)-ry-.5);
            const y1=Math.max(0,Math.abs(w-j-.5)-dy-.5);
            const d=Math.max(.0001,Math.abs(w-b)),start=a+(u-a)*y0/d,end=u+(a-u)*y1/d;
            span(j,Math.min(start-rx,end-dx),Math.max(start+rx,end+dx),ink);
          }
        }
        a=u;b=w;rx=dx;ry=dy;
      }
    }
    return function(root,camera,w,h){
      sx=W/w;sy=H/h;shade.fill(0);
      view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const focal=h*camera.projectionMatrix.elements[5]/2;
      for(const mesh of root.children){
        const g=mesh.geometry,o=mesh.userData.part;
        const ink=o.mat==="dark"||o.mat==="slate"||o.mat==="rubber"||o.mat==="wood"?3:
          o.mat==="haze"||o.mat==="smoke"?2:o.mat==="steel"||o.mat==="glass"||o.mat==="chrome"?6:10;
        m.multiplyMatrices(view,mesh.matrixWorld);
        if(o.kind==="path"||o.kind==="hoop"||o.kind==="coil"){wire(mesh,o,ink,focal);continue;}
        const {min,max}=g.boundingBox;
        let top=H,bottom=0;
        for(let i=0;i<8;i++){
          p.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z).applyMatrix4(m);
          x[i]=(1+p.x)*W/2;y[i]=(1-p.y)*H/2;
          top=Math.min(top,y[i]);bottom=Math.max(bottom,y[i]);
        }
        top=Math.max(0,Math.floor(top));bottom=Math.min(H,Math.ceil(bottom));
        if(top>=bottom)continue;
        left.fill(W,top,bottom);right.fill(0,top,bottom);
        for(let i=0;i<8;i++)for(let d=1;d<=4;d*=2)if(!(i&d))edge(i,i+d);
        for(let j=top;j<bottom;j++)if(left[j]<=right[j])span(j,left[j],right[j],ink);
      }
      for(let j=0,k=0;j<H;j++){
        let line=0;
        for(let i=j*stride+1,end=i+W;i<end;i++){line+=shade[k++];sum[i+stride]=line+sum[i];}
      }
      return cost;
    };
  }

  function workbenchEnvironment(gpu) {
    const room=new T.Scene();
    for(const [x,y,z,w,h,k,tint] of [
      [-12,60,0,78,100,3.2,0xfffaf3],[-63,8,6,22,108,3.6,0xf9fbff],
      [49,2,27,13,98,2.85,0xcce5ff],[16,10,-50,88,25,2.65,0xd2e7ff],
      [-17,-9,55,10,106,1.82,0xfff4e6],[8,-55,0,98,87,.56,0xe5efff]
    ]){
      const softbox=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(k),side:T.DoubleSide}));
      softbox.position.set(x,y,z);softbox.lookAt(0,0,0);room.add(softbox);
    }
    const pmrem=new T.PMREMGenerator(gpu);
    try { return pmrem.fromScene(room,.035).texture; }
    finally {
      pmrem.dispose();
      for(const panel of room.children){panel.geometry.dispose();panel.material.dispose();}
    }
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
        gpu.shadowMap.autoUpdate=false;
      }
    }catch{gpu=null;canvas=document.createElement("canvas");}
    if(!gpu)draw=software(canvas);
    const camera=new T.PerspectiveCamera(30,1,1,4600),scene=new T.Scene();
    if(gpu){
      const key=new T.DirectionalLight(0xffeed8,1.92),rim=new T.DirectionalLight(0xb3d5ff,1.74);
      key.position.fromArray(lamp.key);rim.position.fromArray(lamp.rim);
      key.castShadow=true;key.shadow.mapSize.set(1024,1024);
      Object.assign(key.shadow.camera,{left:-345,right:345,top:340,bottom:-340,near:80,far:1580});
      key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.26;key.shadow.bias=-.00024;
      key.shadow.radius=2.1;
      scene.add(key,rim,new T.HemisphereLight(0xebf4ff,0xb39783,.76));
      scene.environment=window.PhysicsLabLights?.workbench?.create(T)?.texture || workbenchEnvironment(gpu);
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
      // World-space shadows are static while the student orbits the camera.
      if(gpu)gpu.shadowMap.needsUpdate=true;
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
        const {min,max}=mesh.userData.frame||g.boundingBox;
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
    const grid=clearanceGrid();
    shared={canvas,paint,project,coverage:(w,h)=>grid(geometry.root,camera,w,h),release(){load(null);draw?.release();gpu?.renderLists.dispose();}};
    return shared;
  }
  Object.assign(hardware,{palette,surface,assemble,create});
})(window.ProbeLab,window.THREE);
