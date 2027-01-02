/* Threshold's two vacuum tubes. This view never runs an experiment.
   Lamps encode the supplied illumination. Only a supplied meter bit can
   illuminate a detector. Unidentified electrodes stay inside closed sleeves. */
(function (root) {
  "use strict";
  const PI = Math.PI, RAD = PI / 180, TAU = PI * 2, GAP = 89, PITCH = 58, ORBIT = 35;
  const limit = (n, a, b) => Math.max(a, Math.min(n, b));
  const valid = Number.isFinite;
  const coordinate = x => valid(x) ? limit(x, 0, 1) : null;
  const axis = x => GAP * (2 * x - 1);
  const metalNames = { sodium:"ナトリウム", magnesium:"マグネシウム", zinc:"亜鉛", copper:"銅" };
  const instances = new WeakMap();

  function readFrame(input) {
    const f = input || {};
    const tubes = Array.isArray(f.tubes) ? f.tubes : [];
    const selected = String(f.selected || "").toLowerCase();
    const volts = valid(f.volts) && f.volts >= 0 ? f.volts : null;
    return {
      nm: valid(f.nm) && f.nm > 0 ? f.nm : null,
      rate: valid(f.rate) && f.rate > 0 ? f.rate : 1,
      volts,
      light: f.light === true,
      probe: coordinate(f.probe),
      selected: selected === "a" || selected === "b" ? selected : "",
      tubes: ["A", "B"].map((name, i) => {
        const t = tubes.find(o => o && String(o.name).toUpperCase() === name) ||
          (!tubes[i]?.name ? tubes[i] : null) || {};
        const metal = typeof t.metal === "string" && Object.hasOwn(metalNames, t.metal) ? t.metal : null;
        const x = metal ? coordinate(t.electron?.x) : null;
        return {
          name, metal, signal: typeof t.signal === "boolean" ? t.signal : null,
          volts:valid(t.volts)&&t.volts>=0?t.volts:volts,
          mark: metal ? coordinate(t.mark) : null,
          electron: x == null ? null : { x, dir: valid(t.electron.dir) ? Math.sign(t.electron.dir) : 0 }
        };
      })
    };
  }
  function wavelength(nm) {
    if (nm == null) return 0xb0daf5;
    if (nm < 380) return 0xc491ff;
    if (nm < 450) return 0x9c8aff;
    if (nm < 495) return 0x55acff;
    if (nm < 570) return 0x7aef7c;
    if (nm < 590) return 0xffdc40;
    if (nm < 620) return 0xffa23f;
    return 0xff6555;
  }
  function percent(x,fine=false){
    const unit=fine ? .000001 : .0001;
    if(x>=1-unit/2&&x<1)return fine?">99.9999%":">99.99%";
    if(x>0&&x<unit/2)return fine?"<0.0001%":"<0.01%";
    return Number((100*x).toFixed(fine?4:2))+"%";
  }
  function tubeDescription(t,fine) {
    const text = [t.name + " 管", t.metal ? metalNames[t.metal] : "カバーは閉じています",
      t.signal == null ? "まだ測定値がありません" : t.signal ? "信号あり" : "信号なし"];
    if (t.electron) text.push("電子の位置 " + percent(t.electron.x,fine),
      t.electron.dir > 0 ? "集電板へ" : t.electron.dir < 0 ? "光電面へ" : "静止");
    if (t.mark != null) text.push("記録した位置 " + percent(t.mark));
    return text.join("、");
  }

  // Soft, rectangular reflections produce a clear front edge on small
  // bearings even at student-phone scale. Never fetch an environment map.
  function environment(T, renderer) {
    const room = new T.Scene();
    for (const [x,y,z,w,h,k,color] of [
      [-38,73,13,105,105,3.2,0xfffbef], [-56,9,7,15,98,3.7,0xf8fcff],
      [56,16,23,23,100,3.4,0xcce3ff], [17,33,-58,147,24,3,0xd3edff],
      [-22,14,62,92,9,1.1,0xeeffff], [0,-56,18,100,78,0.55,0xc8e6ff],
      [0,0,-52,130,11,0.85,0x5382bf]
    ]) {
      const soft = new T.Mesh(new T.PlaneGeometry(w,h),
        new T.MeshBasicMaterial({ color:new T.Color(color).multiplyScalar(k), side:T.DoubleSide }));
      soft.position.set(x,y,z);
      soft.lookAt(0,0,0);
      room.add(soft);
    }
    const converter = new T.PMREMGenerator(renderer);
    try { return converter.fromScene(room, .025, .1, 160, { size:64 }); }
    finally {
      converter.dispose();
      for (const o of room.children) { o.geometry.dispose(); o.material.dispose(); }
    }
  }

  // Merge stationary machinings in the same finish. A wheel, a sensor or
  // an electrode that moves stays an independent node. These local meshes
  // have rigid transforms only. Normals and face UVs retain their seams.
  function batch(T, group) {
    const sets = new Map();
    for (const m of group.children) {
      if (!m.isMesh || m.material.transparent) continue;
      const list = sets.get(m.material) || [];
      list.push(m); sets.set(m.material, list);
    }
    const v = new T.Vector3();
    for (const [mat, meshes] of sets) {
      if (meshes.length < 2) continue;
      const positions = [], normals = [], uv = [], indices = [];
      for (const m of meshes) {
        const {position,normal,uv:coord} = m.geometry.attributes;
        const index = m.geometry.index, start = positions.length / 3;
        m.updateMatrix();
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position,i).applyMatrix4(m.matrix);
          positions.push(v.x,v.y,v.z);
          v.fromBufferAttribute(normal,i).applyQuaternion(m.quaternion);
          normals.push(v.x,v.y,v.z);
          if (coord) uv.push(coord.getX(i),coord.getY(i));
        }
        if (index) for (let i = 0; i < index.count; i++) indices.push(start + index.getX(i));
        else for (let i = 0; i < position.count; i++) indices.push(start + i);
        m.removeFromParent();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
      geo.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
      if (uv.length * 3 === positions.length * 2) geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);
      group.add(new T.Mesh(geo,mat));
    }
  }

  // The glass has air on both sides. Its thin reflections strengthen at
  // grazing angles. Looking through its centre keeps the last millimetres
  // of an electron's path visible, without a refractive position offset.
  function glass(T) {
    return new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{day:{value:0}},
      vertexShader:[
        "varying vec3 N,V; varying float X;",
        "void main(){",
        " vec4 eye = modelViewMatrix * vec4(position,1.0);",
        " V=-eye.xyz; N=normalMatrix*normal; X=position.y;",
        " gl_Position=projectionMatrix*eye;",
        "}"
      ].join("\n"),
      fragmentShader:[
        "varying vec3 N,V; varying float X;",
        "uniform float day;",
        "float glint(float x,float scale){float a=x*scale;return exp(-a*a);}",
        "void main(){",
        " vec3 n=normalize(N),v=normalize(V);",
        " float edge=pow(1.-clamp(dot(n,v),0.,1.),2.4);",
        " float y=n.y; float x=abs(X);",
        " float stripe=.52*glint(y-.73,25.)+.16*glint(y-.66,46.)+.14*glint(y-.77,9.);",
        " stripe*=.85+.15*cos(X*.02);",
        " stripe+=.19*glint(y+.84,33.)+.22*glint(x-99.,1.6);",
        " float a=.055+.71*edge+stripe+.10*day*glint(y+.74,6.);",
        " vec3 base=mix(vec3(.18,.56,.76),vec3(.028,.20,.32),day);",
        " gl_FragColor=vec4(mix(base,vec3(.93,1.,1.),min(1.,2.*stripe+.20*(1.-day)*edge)),min(.88,a));",
        " #include <colorspace_fragment>",
        "}"
      ].join("\n")
    });
  }
  function prepare(T, renderer) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(12,1,1200,3200);
    const target = window.PhysicsLabLights?.threshold?.create(T) || environment(T,renderer);
    scene.environment = target.texture;
    const key = new T.DirectionalLight(0xfff5e5,2.2);
    key.position.set(-200,420,330);
    const back = new T.DirectionalLight(0xc0e2ff,1.45);
    back.position.set(390,190,-440);
    const sky = new T.HemisphereLight(0xe7f6ff,0x8898b0,.84);
    scene.add(key,back,sky);

    const paints = new Set(), textures = new Set(), geometryCache = new Map();
    const electronSigns=[];
    const paint = m => { paints.add(m);return m; };
    const finish = (color,metalness,roughness) => paint(new T.MeshStandardMaterial({color,metalness,roughness}));
    const flat = (color,opacity=1) => paint(new T.MeshBasicMaterial({
      color,toneMapped:false,transparent:opacity<1,opacity,depthWrite:opacity===1
    }));
    const steel=finish(0xa4bfd5,.78,.29), chrome=finish(0xe8f3ff,.87,.19);
    const blued=finish(0x344c63,.64,.36), shell=finish(0x4d697f,.56,.33);
    const black=finish(0x172533,.38,.44), rubber=finish(0x141c26,.02,.76);
    const brass=finish(0xf0b66a,.74,.26);
    const red=finish(0xdf6249,.13,.41), ink=flat(0x091820), mint=flat(0x68f1d2);
    const cold=flat(0x94adc1), amber=flat(0xffbd6f), clear=paint(glass(T));
    const blueWire=finish(0x53b8ed,.1,.35), paper=flat(0xe0ecf5);
    blueWire.emissive.setHex(0x062238);
    const ceramic=finish(0xf5eed9,.02,.62), shaftCoat=finish(0x435769,.16,.6);
    const trim=finish(0xa3afba,.61,.34), railInk=flat(0x93d8ff);
    const violet=finish(0xc19aff,.24,.37), iris=flat(0xe1c7ff), gateLine=flat(0xc69bff);
    const tint = flat(0x55acff), weak = flat(0x55acff,.27), light = flat(0xf2ffff);
    const dark = flat(0x1b3646), spark=flat(0xc8fffb), etched=flat(0xa6c0d5);
    const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
    function node(parent,x=0,y=0,z=0) {
      const g = new T.Group();
      g.position.set(x,y,z);parent.add(g);
      return g;
    }
    function geometry(key,make) {
      if (!geometryCache.has(key)) geometryCache.set(key,make());
      return geometryCache.get(key);
    }
    function mesh(g,geo,m,x=0,y=0,z=0) {
      const obj=new T.Mesh(geo,m);
      obj.position.set(x,y,z);g.add(obj);
      return obj;
    }
    function box(g,x,y,z,w,h,d,m,r=0) {
      const geo = geometry(["b",w,h,d,r].join(),()=>r?
        new T.RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d));
      return mesh(g,geo,m,x,y,z);
    }
    const cylinder=(a,b,h,open=false,segments=48) =>
      geometry(["c",a,b,h,open,segments].join(),()=>new T.CylinderGeometry(b,a,h,segments,1,open));
    function shaft(g,x1,x2,r,m,end=r,y=0,z=0,open=false) {
      const o=mesh(g,cylinder(r,end,Math.abs(x2-x1),open),m,(x1+x2)/2,y,z);
      o.rotation.z=x1<x2?-PI/2:PI/2;
      return o;
    }
    // Turn [x,radius,lean] outlines about the tube axis. Each segment owns
    // its normals, so machined corners stay crisp after batching. Lean
    // tilts a flat face's reflection only, never the surface itself.
    function turned(g,outline,m,n=64) {
      return mesh(g,geometry(["l",...outline,n].join("|"),()=>{
        const points=[],normals=[],index=[];
        for(let i=1;i<outline.length;i++){
          const a=outline[i-1],b=outline[i],dx=b[0]-a[0],dr=b[1]-a[1],h=Math.hypot(dx,dr);
          if(!h)continue;
          for(let j=0;j<=n;j++){
            const s=Math.sin(j*TAU/n),c=Math.cos(j*TAU/n),k=points.length/3;
            for(const [x,r,lean=0] of [a,b]){
              const out=dx?dx/h:lean,v=V(-dr/h,out*s,out*c).normalize();
              points.push(x,r*s,r*c);normals.push(v.x,v.y,v.z);
            }
            if(j<n)index.push(k,k+1,k+2,k+1,k+3,k+2);
          }
        }
        const lathe=new T.BufferGeometry();
        lathe.setAttribute("position",new T.Float32BufferAttribute(points,3));
        lathe.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
        lathe.setIndex(index);
        return lathe;
      }),m);
    }
    function bezel(g,x,y,z,r,length,m) {
      const o=mesh(g,cylinder(r,r,length),m,x,y,z);
      o.rotation.x=PI/2;return o;
    }
    function rim(g,x,y,z,r,width,m,face=false) {
      const geo=geometry(["t",r,width].join(),()=>new T.TorusGeometry(r,width,8,r<5?18:48));
      const o=mesh(g,geo,m,x,y,z);
      if(!face)o.rotation.y=PI/2;
      return o;
    }
    function ball(g,x,y,z,r,m) {
      const geo=geometry("s"+r,()=>new T.SphereGeometry(r,20,12));
      return mesh(g,geo,m,x,y,z);
    }
    const Y=V(0,1,0);
    function rod(g,a,b,r,m,n=10) {
      const u=V(...a),v=V(...b),h=u.distanceTo(v);
      const o=mesh(g,cylinder(r,r,h,false,n),m,(u.x+v.x)/2,(u.y+v.y)/2,(u.z+v.z)/2);
      o.quaternion.setFromUnitVectors(Y,v.sub(u).normalize());
      return o;
    }
    function wire(g,points,r,m) {
      const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
      return mesh(g,new T.TubeGeometry(curve,40,r,10,false),m);
    }
    function decal(size,draw) {
      const c=document.createElement("canvas");
      c.width=size[0];c.height=size[1];
      draw(c.getContext("2d"),c.width,c.height);
      const map=new T.CanvasTexture(c);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=4;
      textures.add(map);
      return paint(new T.MeshBasicMaterial({map,toneMapped:false}));
    }
    const plate=(g,x,y,z,w,h,mat)=>mesh(g,
      geometry(["p",w,h].join(),()=>new T.PlaneGeometry(w,h)),mat,x,y,z);
    function screw(g,x,y,z,r,angle=0) {
      bezel(g,x,y,z,r+.3,.6,black);
      bezel(g,x,y,z+.36,r,.5,steel);
      box(g,x,y,z+.67,1.42*r,.49,.12,black).rotation.z=angle;
    }
    // Transparent, localised halos carry no depth. The associated bead
    // or lens is a solid mesh, so the centre still occludes correctly.
    const glowMap=decal([128,128],ctx=>{
      const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
      for(const [p,a] of [[0,1],[.12,.75],[.34,.28],[.61,.08],[1,0]])gradient.addColorStop(p,"rgba(255,255,255,"+a+")");
      ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    }).map;
    function halo(g,x,y,z,w,color,opacity=.76) {
      const mat=paint(new T.SpriteMaterial({map:glowMap,color,opacity,transparent:true,
        toneMapped:false,depthWrite:false,blending:T.AdditiveBlending}));
      const o=new T.Sprite(mat);
      o.scale.set(w,w,1);o.position.set(x,y,z);g.add(o);
      return o;
    }

    function support(g) {
      // Ceramic isolators on feet, joined by one rear mounting rail.
      box(g,0,-44,-25,468,7,11,blued,1.8);
      box(g,0,-41.2,-19,464,1.4,2,steel,.45);
      for(const x of [-129,129]){
        for(const sign of [-1,1]){
          rod(g,[x,-21,19*sign],[x,-45,27*sign],5.7,shell);
          box(g,x,-45,27*sign,23,6,15,black,1.8);
          box(g,x,-47.5,27*sign,21,3,14,rubber,1.2);
          if(sign===1)screw(g,x+5,-44.6,34.4,1.7,.6);
        }
        box(g,x,-43,1,15,6,46,blued,1.8);
      }
      for(const [x,side] of [[-217,-1],[211,1]]){
        rod(g,[x,-12,-14],[x,-44,-24],6,blued);
        rod(g,[x,-34,-20],[x,-44,-24],8,steel);
        box(g,x,-47,-22,30,6,22,black,1.5);
        box(g,x,-42,-21,27,3,19,shell,.6);
        box(g,x+side*8,-45,-7,4,4,14,steel,1);
      }
    }
    function collar(g,side) {
      function part(a,b,r,m,end=r){shaft(g,a*side,b*side,r,m,end);}
      part(114.8,120,35.4,steel);
      part(119,124,37,black);
      part(124,130,38,trim);
      part(130,139,36.9,steel);
      part(139,145,36.8,blued,29);
      part(144.8,148,29,rubber,27.5);
      for(const [x,r,t,m] of [[115,35,.83,chrome],[120,36.8,.54,chrome],[124,37.6,.65,blued],
        [128,38,.38,shell],[130,37.4,.65,chrome],[139,36.5,.6,chrome],[147,27,.7,blued]]) {
        rim(g,x*side,0,0,r,t,m);
      }
      for(let i=0;i<10;i++){
        const a=(i+.25)*TAU/10,s=Math.sin(a),c=Math.cos(a),x=134.5*side;
        const at=r=>[x,s*r,c*r];
        rod(g,at(36.2),at(37.4),2.28,black,16);
        rod(g,at(37.4),at(38.1),1.83,chrome,12);
        box(g,...at(38.23),2.55,.56,.2,ink).rotation.x=-a;
      }
    }
    function source(g,letter) {
      shaft(g,-252,-242,11,black,22);
      shaft(g,-246,-202,23,blued);
      for(let i=0;i<9;i++){
        const x=-245+i*4.3;
        shaft(g,x,x+1.9,24.7,black);
        rim(g,x+.6,0,0,24.5,.55,shell);
      }
      shaft(g,-209,-201,25,steel);
      rim(g,-201,0,0,24,.85,chrome);
      shaft(g,-201,-193,23,black,16);
      shaft(g,-194,-188,17.5,brass,16.5);
      shaft(g,-188,-182,15,steel,14);
      rim(g,-182,0,0,13.4,.8,chrome);
      shaft(g,-182,-180,12.5,black);
      shaft(g,-180,-179,10.5,dark);
      shaft(g,-149,-143,18,steel);
      rim(g,-149,0,0,15,.7,black);
      shaft(g,-150.6,-149,13.7,black);
      // The badge sits on the emitter housing, safely outside the beam.
      bezel(g,-224,0,23.5,16.3,7,black);
      rim(g,-224,0,27,15.6,.8,chrome,true);
      const label=decal([192,192],ctx=>{
        ctx.fillStyle="#edf6ff";ctx.fillRect(0,0,192,192);
        ctx.fillStyle="#102236";ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.font="800 138px system-ui, sans-serif";
        ctx.fillText(letter,96,101);
      });
      mesh(g,new T.CircleGeometry(14,48),label,-224,0,27.25);
    }
    function illumination(parent) {
      const g=node(parent);
      shaft(g,-180,-178,10.7,tint);
      rim(g,-178.5,0,0,9.6,1.03,light);
      rim(g,-151,0,0,10.8,1.1,tint);
      shaft(g,-178,-150.6,9,weak,11.2,0,0,true);
      const wash=halo(g,-175,0,0,68,0xffffff,.86);
      const quanta=[];
      for(let i=0;i<5;i++){
        const photon=node(g);
        ball(photon,0,0,0,1.92,tint);
        ball(photon,0,0,1.23,1.14,light);
        quanta.push(photon);
      }
      for(const y of [-6.4,0,6.4])rod(g,[-178.1,y,0],[-150.7,y,0],.47,tint);
      return f=>{
        g.visible=f.light;
        if(!g.visible)return;
        wash.material.color.copy(tint.color);
        const n=limit(Math.round(f.rate),1,5);
        weak.opacity=.13+n*.068;
        wash.scale.setScalar(58+n*10);
        wash.material.opacity=.61+n*.064;
        quanta.forEach((o,i)=>{
          o.visible=i<n;
          if(o.visible)o.position.set(-178+27.4*(i+.5)/n,n===1?0:[-6.4,0,6.4,-6.4,0][i],4);
        });
      };
    }
    function meter(base,group) {
      // The leads terminate in insulated sockets. The optical indicator
      // reports a binary collection result, not an invented current scale.
      // This is a mechanical coupling, not a third electrical lead.
      shaft(base,142,194,6.1,shaftCoat);
      shaft(base,153,161,9,rubber);
      shaft(base,179,191,10.3,blued,16.5);
      for(const x of [154,158,162,179,183])rim(base,x,0,0,x>170?11:9,.85,steel);
      shaft(base,189,232,24,blued);
      shaft(base,202,229,25,steel);
      shaft(base,229,242,24,black,15);
      shaft(base,242,245,15,steel,12);
      bezel(base,211,0,17,26.4,20,black);
      bezel(base,211,0,24,25.1,10,steel);
      rim(base,211,0,29,24.2,1.6,chrome,true);
      bezel(base,211,0,29.6,22.8,1.5,ink);
      rim(base,211,0,30.5,21.6,.55,blued,true);
      for(const sign of [-1,1]){
        const x=211+sign*16;
        const feed=130*sign;
        const wireMat=sign<0?red:blueWire;
        box(base,x,-24,12,13,13,16,black,3);
        bezel(base,x,-25.4,21,6.4,7,ceramic);
        bezel(base,x,-25.4,25,4.6,7,wireMat);
        bezel(base,x,-25.4,28.6,3.3,2.6,rubber);
        // The retarding supply's positive side meets the emitter.
        // Pale ceramic feedthroughs keep the terminals off the metal shell.
        rod(base,[feed,-17,24],[feed,-23.6,33],6.9,black,20);
        rod(base,[feed,-20.8,29],[feed,-25.2,35.6],6.2,ceramic,20);
        rod(base,[feed,-23.8,33.6],[feed,-24.6,34.8],7,ceramic,20);
        rod(base,[feed,-25,35.1],[feed,-27.1,38.6],3.8,wireMat);
        if(sign<0){
          wire(base,[[feed,-26,38],[-117,-37.8,38],[-61,-42,35],
            [72,-43.5,34],[176,-40.4,35],[193,-35.5,36],[x,-25.4,30]],2,wireMat);
        }else{
          wire(base,[[feed,-26,38],[141,-33.8,40],[181,-36.4,43],[218,-36.2,41],
            [226,-31,34],[x,-25.4,30]],2,wireMat);
        }
      }
      const ring=rim(group,211,0,30.7,17.6,1.25,cold,true);
      const idle=node(group,211,0,31),off=node(group,211,0,31),on=node(group,211,0,31);
      // A dash denotes a reading still to take. A drawn oval means measured zero.
      box(idle,0,0,.5,14,2.9,1.1,cold,.45);
      const zero=rim(off,0,0,.47,9,2.1,paper,true);
      zero.scale.x=.73;
      bezel(on,0,0,.6,8.3,1.8,mint);
      bezel(on,0,0,1.7,5.5,.9,spark);
      halo(on,0,0,6,53,0x61ecce,.76);
      return signal=>{
        idle.visible=signal==null;
        off.visible=signal===false;
        on.visible=signal===true;
        ring.material=on.visible?mint:off.visible?cold:blued;
      };
    }
    function shutters(g) {
      // Each corrugated half telescopes into its own end collar.
      const halves=[-1,1].map(side=>{
        const bearing=node(g,side*115);
        const leaf=node(bearing,-side*115);
        shaft(leaf,0,side*116,34.42,black);
        shaft(leaf,side*2.5,side*113.2,34.56,blued);
        for(let j=0;j<8;j++){
          const x=side*(17+j*10.7);
          shaft(leaf,x,x+side*4,34.85,black);
          rim(leaf,x,0,0,34.59,.53,shell);
        }
        rim(leaf,side*4.8,0,0,34.7,.65,steel);
        rim(leaf,side*106.8,0,0,34.6,.75,steel);
        rim(leaf,side*109.8,0,0,34.6,.62,black);
        shaft(leaf,side*1.6,side*3.8,35,black);
        batch(T,leaf);
        return bearing;
      });
      return span=>{
        g.visible=span>.003;
        if(g.visible)for(const o of halves)o.scale.x=span;
      };
    }
    const voltBadge=decal([160,160],c=>{
      c.fillStyle="#0b1c2a";c.fillRect(0,0,160,160);
      c.fillStyle="#d8edff";c.textAlign="center";c.textBaseline="middle";
      c.font="bold 135px system-ui,sans-serif";c.fillText("V",80,87);
    });
    const scaleFace=decal([1456,118],(c,w,h)=>{
      c.fillStyle="#0b1c2a";c.fillRect(0,0,w,h);
      const x=p=>w*(.5+(p-.5)*178/191);
      for(let i=0;i<=16;i++){
        // Tone, width and length step together and survive phone mipmaps.
        const [tone,wide,tall]=i%2?["#9cb5c9",10,28]:i%4?["#c9dcea",12,38]:["#ffffff",17,52];
        c.fillStyle=tone;c.fillRect(x(i/16)-wide/2,11,wide,tall);
      }
      c.fillStyle="#466070";
      c.beginPath();c.moveTo(x(0),92);c.lineTo(x(1),66);c.lineTo(x(1),98);
      c.lineTo(x(0),98);c.closePath();c.fill();
    });
    function brake(parent){
      const g=node(parent,0,0,38.3);
      for(const sign of [-1,1]){
        rod(g,[sign*100,0,-1],[sign*116,0,-8],2.2,steel);
        rod(g,[sign*112,0,-6],[sign*118,0,-10],3.5,blued);
      }
      box(g,0,0,-1.3,204,22.5,6.7,blued,1.7);
      box(g,0,0,1.9,200,19.9,2.6,steel,.9);
      box(g,0,0,3.3,196,17.8,1.4,black,.4);
      plate(g,0,0,4.04,191,16,scaleFace);
      for(const x of [-99.4,99.4])screw(g,x,0,3.4,1.8,.48);
      // Keep the unit off the scale, so the thumb cannot cover it at 0.80 V.
      box(g,111.2,0,-.7,21.2,22.5,10.6,blued,1.85);
      plate(g,111.2,0,4.69,18.6,18.6,voltBadge);
      const fill=box(g,-89,-4.45,4.24,1,2.1,.17,railInk);
      const knob=node(g);
      box(knob,0,0,4.6,22.5,25.4,5.3,black,2);
      box(knob,0,0,6.9,20.9,24.8,6.3,brass,2.35);
      // One pale hairline in a dark slot marks the exact setting. The drag
      // grips flank it, so they cannot be mistaken for the index.
      box(knob,0,0,10,3.7,21.4,.6,ink,.25);
      box(knob,0,0,10.25,1.6,19.8,.5,paper);
      const grip=node(knob);
      for(const x of [-6.3,6.3])box(grip,x,0,10.2,1.83,11.8,.64,black,.31);
      return (volts,exposed,control)=>{
        const p=limit((volts||0)/.8,0,1);
        g.visible=volts!=null&&(!exposed||control);
        grip.visible=control;
        g.position.set(0,exposed?-32:0,exposed?22.5:38.3);
        g.scale.y=exposed ? .58 : 1;
        knob.position.x=(p-.5)*178;
        fill.visible=p>0;
        fill.scale.x=178*p;
        fill.position.x=-89+89*p;
      };
    }
    function contacts(g,parent) {
      // Stand the working faces off their opaque end collars. The wire
      // collector and the emitting face lie exactly at probe 1 and 0.
      for(const side of [-1,1]){
        // Ceramic spools isolate each electrode from its metal end collar.
        for(const y of [-19,19])for(const z of [-16.5,16.5]){
          rod(g,[side*116,y,z],[side*(GAP+2.6),y,z],1.42,steel);
          rod(g,[side*115.4,y,z],[side*112,y,z],3.1,blued,16);
          rod(g,[side*112.6,y,z],[side*105.8,y,z],2.6,ceramic,16);
          rod(g,[side*(GAP+6.2),y,z],[side*(GAP+1.1),y,z],1.95,blued,16);
        }
        // A bevelled clamp ring and its dark gasket sit behind the working
        // plane, clear of the probe's sight ring at either end.
        const clamp=[[5.2,23.8,-.1],[5.2,25.9,.22],[4.2,26.9],[2.6,26.9],[1.6,25.9,.22],
          [1.6,23.8,-.1],[5.2,23.8]].map(([depth,r,lean])=>[side*(GAP+depth),r,lean]);
        turned(g,side<0?clamp:clamp.reverse(),steel);
        rim(g,side*(GAP+2.4),0,0,23.15,.9,black);
        // Terminate each lead behind its working face, clear of the flight path.
        const lead=side<0?red:blueWire;
        rod(g,[side*(GAP+2.4),-19,16.5],[side*114.8,-20,23.4],1.45,lead);
        rod(g,[side*111.8,-19.9,22.6],[side*116,-20,23.7],2.9,ceramic);
      }
      // Light enters through a quartz neck behind the photocathode.
      shaft(g,-116,-GAP-1.7,11.9,clear,16.24,0,0,true);
      const port=shaft(g,-114,-GAP-1.8,10.3,weak,13.7,0,0,true);
      const rays=node(g);
      for(const y of [-6.4,0,6.4])rod(rays,[-115,y,0],[-GAP-1.7,y*1.32,0],.79,tint);
      rim(g,-GAP-10,0,0,14.6,.96,trim);
      // Light reaches the back of a thin photocathode. Its emitting face
      // stays exactly at -GAP even when the camera turns edge-on. Leaning
      // normals give the flat, bevelled disc a lathe-turned sheen.
      const plateMat=finish(0xbac6d4,.66,.35);
      turned(parent,[[-GAP-1.7,0],[-GAP-1.7,22.5,.2],[-GAP-.9,22.5],[-GAP,21.5,.27],
        [-GAP,15.6,.1],[-GAP,15.6,.2],[-GAP,0]],plateMat);
      const accents={sodium:0xf7cd8e,magnesium:0xdde8f0,zinc:0x91b5ca,copper:0xde8458};
      const meshWire=flat(0x9fbed1,.52);
      rim(g,GAP+1.65,0,0,24.8,1.65,chrome);
      // Five strands remain legible on a narrow phone. The nearest
      // surface touches the collection plane, never the active gap.
      // Bright strands over blued ties keep two layers in either theme.
      for(let i=-2;i<=2;i++){
        const y=i*8.4,d=Math.sqrt(24.8*24.8-y*y);
        rod(g,[GAP+.73,y,-d],[GAP+.73,y,d],.73,steel,8);
        rod(g,[GAP+2.13,-d,y],[GAP+2.13,d,y],.67,blued,8);
      }
      // Fine, suspended fiducials at tenths of the electrode separation.
      for(let j=1;j<10;j++){
        const x=axis(j/10);
        rod(g,[x,-23,-16],[x,-(j%5?18:14),-16],.84,etched);
      }
      const envelope=shaft(g,-115,115,34.35,clear,34.35,0,0,true);
      envelope.renderOrder=4;
      for(const sign of [-1,1])rim(g,sign*108,0,0,34.5,.55,meshWire);
      return (name,light)=>{
        plateMat.color.setHex(accents[name]||0xbac6d4);
        port.visible=light;rays.visible=light;
      };
    }

    function flight(g) {
      const track=node(g);
      const trail=shaft(track,-1,0,.87,amber);
      const arrow=mesh(track,new T.ConeGeometry(3.36,6.7,12),amber,-1,0,0);
      arrow.rotation.z=-PI/2;
      const point=node(g);
      ball(point,0,0,0,5.4,amber);
      // Light and dark rims separate the minus sign from both the sky and the electrode.
      const label=decal([128,128],c=>{
        c.fillStyle="#f6f8fb";c.beginPath();c.arc(64,64,62,0,TAU);c.fill();
        c.fillStyle="#18212b";c.beginPath();c.arc(64,64,56,0,TAU);c.fill();
        c.fillStyle="#ffb447";c.beginPath();c.arc(64,64,47,0,TAU);c.fill();
        c.fillStyle="#fff5d9";c.beginPath();c.arc(64,64,38,0,TAU);c.fill();
        c.fillStyle="#392309";c.fillRect(35,53,58,22);
      });
      const symbol=new T.Sprite(paint(new T.SpriteMaterial({
        map:label.map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false
      })));
      symbol.scale.set(11.8,11.8,1);
      symbol.renderOrder=8;
      point.add(symbol);
      electronSigns.push(symbol);
      const shine=halo(point,0,0,1,40,0xffba4b,.71);
      // Project onto the graduated rail in the tube's own cross-section.
      // Both endpoints have the very same world x, even in an oblique view.
      const cursor=node(g);
      for(const t of [.28,.57,.86]){
        const foot=u=>[0,-21*u,-16*u];
        rod(cursor,foot(t),foot(t+.16),.69,paper,8);
      }
      rod(cursor,[0,-24,-16],[0,-18,-16],1.28,amber,10);
      batch(T,cursor);
      const pin=node(g);
      rim(pin,0,-12,0,4.7,.96,iris,true);
      rod(pin,[0,-7.5,0],[0,-1.8,0],.56,iris);
      // The top tick, not the glow, denotes a pinned position. The
      // detector uses a separate signal bit even right at the boundary.
      return (electron,mark)=>{
        pin.visible=mark!=null;
        if(pin.visible)pin.position.x=axis(mark);
        point.visible=!!electron;
        // Don't draw a wide tick over a sub-pixel gap at the collector.
        cursor.visible=!!electron&&electron.x>.025&&electron.x<.975;
        if(cursor.visible)cursor.position.x=axis(electron.x);
        track.visible=!!electron?.dir;
        if(!electron)return;
        const {x,dir}=electron;
        const left=2*GAP*x, right=2*GAP*(1-x), pos=axis(x);
        // When a slow electron turns very close to the mesh, shrink its
        // halo. At the endpoint arrival is decided by the supplied meter.
        const room=x<1?right:20;
        point.position.x=pos;
        point.scale.setScalar(limit(room/6.2,.36,1));
        shine.visible=room>9;
        if(track.visible){
          const length=limit((dir>0?left:right)-5.7,0,23);
          track.visible=length>1;
          track.scale.x=dir;
          track.position.x=pos-dir*5.7;
          trail.scale.y=length;
          trail.position.x=-length/2;
          arrow.visible=length>9;
          arrow.position.x=-4.5;
        }
      };
    }
    function sensor(parent) {
      const g=node(parent), slider=node(g), gate=node(slider);
      for(const sign of [-1,1]){
        rod(g,[sign*117,30,0],[sign*(GAP+12),43,0],2.2,steel);
        box(g,sign*(GAP+13),43,0,6,6,9,black,1);
      }
      shaft(g,-GAP-13,GAP+13,1.35,steel,1.35,43,0);
      box(slider,0,43,0,24,15,14,black,2.1);
      box(slider,0,43.2,2.7,22.4,13.6,13,violet,2.2);
      for(const x of [-5.3,0,5.3])box(slider,x,43.5,9.3,2.3,8,.8,black,.24);
      const tip=mesh(slider,new T.ConeGeometry(5.2,6,4),iris,0,35,3);
      tip.rotation.z=PI;
      // A non-contact sight plane. At either end its centre coincides
      // with the working face, not the outside collar.
      for(const sign of [-1,1])for(let j=0;j<4;j++){
        const y=sign*(7+j*6);
        rod(gate,[0,y,0],[0,y+sign*3.4,0],.72,iris,6);
      }
      // A continuous front rim and interrupted rear arc show the sensing
      // plane without making it look like a solid plate blocking the tube.
      const sight=a=>[0,27.2*Math.cos(a),27.2*Math.sin(a)];
      for(let i=0;i<24;i++)rod(gate,sight(PI*i/24),sight(PI*(i+1)/24),1.04,gateLine,8);
      for(let j=0;j<12;j++)rod(gate,sight(PI+PI*j/12),sight(PI+PI*(j+.52)/12),.78,iris,8);
      batch(T,gate);batch(T,slider);
      return (probe,exposed)=>{
        g.visible=probe!=null;
        if(g.visible){slider.position.x=axis(probe);gate.visible=exposed;}
      };
    }
    const shelves=[];
    function station(y,name) {
      const root=node(scene,0,y,0);
      shelves.push(root);
      const base=node(root),sleeve=node(root),open=node(root),interior=node(open);
      support(base);source(base,name);collar(base,-1);collar(base,1);
      const shield=shutters(sleeve),trace=node(open);
      const lit=illumination(root),read=meter(base,root),adjust=brake(root);
      const expose=contacts(interior,open),sample=flight(trace),probe=sensor(root);
      const selection=node(root,-224,0,27.55);
      rim(selection,0,0,0,17.6,1.5,ink,true);
      rim(selection,0,0,.1,19.4,1.7,paper,true);
      for(const group of [base,interior])batch(T,group);
      let openedAt=null,known=false;
      function update(t,f,selected,control,animate){
        if(!known&&t.metal&&animate&&f.probe==null&&!control)openedAt=performance.now();
        if(!t.metal||!animate||f.probe!=null||control)openedAt=null;
        known=!!t.metal;
        open.visible=known;
        selection.visible=selected;
        lit(f);read(t.signal);
        if(known){
          expose(t.metal,f.light);
          sample(t.electron,t.mark);
        }
        adjust(t.volts,known,control);
        probe(f.probe,known);
      }
      function tick(now){
        const t=openedAt==null?1:limit((now-openedAt)/380,0,1);
        if(t===1)openedAt=null;
        shield(known?1-t*t*(3-2*t):1);
        trace.visible=known&&openedAt==null;
        return openedAt!=null;
      }
      return {update,tick,opening:()=>openedAt!=null};
    }
    const rows=[station(PITCH,"A"),station(-PITCH,"B")];
    const rack=node(scene);
    for(const x of [-129,129]){
      rod(rack,[x,-102,-29],[x,36,-29],5.7,blued);
      rod(rack,[x,-75,-29],[x,-40,-29],6.3,shell);
      rod(rack,[x,-9,-29],[x,10,-29],7.6,steel);
    }
    batch(T,rack);
    // Ground contact below the lower row, with no second draw of the rig.
    const shade=paint(new T.MeshBasicMaterial({
      map:glowMap,color:0x06111d,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide
    }));
    const feet=[];
    for(const x of [-129,129]){
      const floor=plate(scene,x,-107.4,4,191,187,shade);
      floor.rotation.x=-PI/2;
      feet.push(floor);
    }
    geometryCache.clear();

    // A fixed silhouette for both the sealed and the open apparatus.
    // Electron flight and lamp switches must never cause camera drift.
    const contours=[];
    for(const axisY of [PITCH,-PITCH]){
      for(const [x,r] of [[-251,13],[-242,25],[-205,25],[-130,39],[130,39],[191,26],[231,26],[245,13]]){
        for(let i=0;i<12;i++)contours.push(V(x,axisY+r*Math.sin(i*TAU/12),r*Math.cos(i*TAU/12)));
      }
      for(const x of [-225,225])for(const z of [-30,35])contours.push(V(x,axisY-50,z));
      for(const x of [-118,118])for(const z of [-10,10])contours.push(V(x,axisY+51,z));
    }
    let width=1,height=1,rise=0;
    const scratch=V();
    const screen=(x,y,z)=>{
      const v=scratch.set(x,y,z).project(camera);
      const e=camera.matrixWorldInverse.elements;
      return [(v.x+1)*width/2,(1-v.y)*height/2,-(e[2]*x+e[6]*y+e[10]*z+e[14])];
    };
    function frame(w,h,pose){
      width=w;height=h;
      // Taller phone wells have space to extend the real rack. Moving
      // the shelves, not stretching tubes, separates the two touch rails.
      rise=limit((h/w-.49)*222,0,42);
      shelves[0].position.y=PITCH+rise;
      shelves[1].position.y=-PITCH-rise;
      rack.scale.y=1+rise/PITCH;
      rack.position.y=44*(rack.scale.y-1);
      for(const floor of feet)floor.position.y=-107.4-rise;
      const az=pose.yaw*RAD,el=pose.pitch*RAD;
      const d=2110;
      camera.aspect=w/h;
      camera.position.set(d*Math.sin(az)*Math.cos(el),d*Math.sin(el),d*Math.cos(az)*Math.cos(el));
      camera.lookAt(0,0,0);
      camera.zoom=1;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
      for(const pt of contours){
        const {x,y}=scratch.set(pt.x,pt.y+Math.sign(pt.y)*rise,pt.z).project(camera);
        xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);
        ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
      }
      const z=pose.zoom*Math.min(1.90/(xmax-xmin),1.88/(ymax-ymin));
      camera.zoom=z;
      camera.updateProjectionMatrix();
      const ax=Math.max(0,(xmax-xmin)*z/4-.43),ay=Math.max(0,(ymax-ymin)*z/4-.43);
      pose.panX=limit(pose.panX,-ax,ax);pose.panY=limit(pose.panY,-ay,ay);
      if(pose.zoom<=1){pose.panX=0;pose.panY=0;}
      camera.projectionMatrix.elements[8]=(xmax+xmin)*z/2-2*pose.panX;
      camera.projectionMatrix.elements[9]=(ymax+ymin)*z/2+2*pose.panY;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const size=Math.max(11.8,9.6*2*d/(camera.projectionMatrix.elements[5]*height));
      for(const symbol of electronSigns)symbol.scale.set(size,size,1);
    }
    return {
      update(f,brake,animate){
        const color=wavelength(f.nm);
        tint.color.setHex(color);weak.color.setHex(color);
        for(let i=0;i<rows.length;i++){
          rows[i].update(f.tubes[i],f,f.selected===f.tubes[i].name.toLowerCase(),brake,animate);
        }
      },
      frame,screen,row:i=>shelves[i].position.y,
      opening:i=>rows[i].opening(),
      tick(now){
        const a=rows[0].tick(now),b=rows[1].tick(now);
        return a||b;
      },
      theme(day){
        clear.uniforms.day.value=day?1:0;
        iris.color.setHex(day?0x643497:0xd7bcff);
        gateLine.color.setHex(day?0x502d7a:0xd9c6ff);
        amber.color.setHex(day?0xa5530a:0xffbd6f);
        etched.color.setHex(day?0x2f5069:0xa6c0d5);
      },
      draw(){renderer.render(scene,camera);},
      dispose(){
        const geometry=new Set();
        scene.traverse(o=>{if(o.geometry&&!o.isSprite)geometry.add(o.geometry);});
        for(const item of [...geometry,...paints,...textures])item.dispose();
        target.dispose();
        scene.environment=null;scene.clear();
      }
    };
  }

  // Styles are scoped to this mount. The demonstration, camera and
  // readouts can be removed without altering any page-level handlers.
  const styles=[
    ".thr-rig{--tr-bg:#0d1929;--tr-well:#1c354c;--tr-ink:#e2ebf4;--tr-edge:#34485e;--tr-accent:#78f0d8;--tr-over:#21394c;--tr-ring:#ffda8f;display:flex;flex-direction:column;width:100%;height:100%;aspect-ratio:650/370;min-height:154px;position:relative;background:var(--tr-bg);color:var(--tr-ink);border-radius:inherit;overflow:hidden;isolation:isolate;font:600 14px/1.2 system-ui,sans-serif;color-scheme:dark;box-sizing:border-box}",
    ".thr-rig[data-pale]{--tr-bg:#eef4f9;--tr-well:#d5e6f3;--tr-ink:#152f44;--tr-edge:#bbcfdf;--tr-accent:#006755;--tr-over:#d4e4f0;--tr-ring:#9b4b09;color-scheme:light}",
    ".thr-rig .tr-well{flex:1 1 auto;min-height:0;position:relative;overflow:hidden;overflow:clip;background:radial-gradient(ellipse at 30% 40%,var(--tr-well),var(--tr-bg) 86%)}",
    ".thr-rig .tr-canvas{display:block;position:absolute;inset:0;width:100%;height:100%;max-width:none;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline-offset:-4px}",
    ".thr-rig .tr-strip{flex:0 0 auto;box-sizing:border-box;width:100%;display:flex;align-items:center;justify-content:space-between;gap:4px;border-top:1px solid var(--tr-edge);padding:4px 7px;background:var(--tr-bg)}",
    ".thr-rig .tr-set{display:flex;align-items:center;gap:3px;flex-shrink:0}",
    ".thr-rig .tr-button,.thr-rig .tr-anchor{font:inherit;color:inherit;min-width:0;min-height:0;display:inline-flex;justify-content:center;align-items:center;touch-action:manipulation;appearance:none;border:none;box-shadow:none;padding:0;background:none;border-radius:9px;margin:0;cursor:pointer}",
    ".thr-rig .tr-button{width:40px;height:38px}",
    ".thr-rig .tr-button svg{display:block;width:22px;height:22px;flex:none;pointer-events:none}",
    ".thr-rig .tr-button:disabled{opacity:.37;cursor:default}",
    ".thr-rig .tr-button:enabled:hover,.thr-rig .tr-button:enabled:active,.thr-rig .tr-button[aria-pressed=true]{background:var(--tr-over);color:var(--tr-accent)}",
    ".thr-rig .tr-canvas:focus-visible:not(.tr-point),.thr-rig .tr-button:focus-visible,.thr-rig .tr-anchor:focus-within{outline:2px solid var(--tr-ring)}",
    ".thr-rig .tr-canvas.tr-point:focus{outline:none}",
    ".thr-rig .tr-end{font:700 11px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;position:absolute;transform:translate(calc(-100% - 10px),calc(-100% - 4px));white-space:nowrap;pointer-events:none;padding:1px 5px;color:#321e07;background:#ffdb9c;border-radius:5px;box-shadow:0 0 0 1px #48290760}",
    ".thr-rig .tr-end:after{content:'';width:8px;height:1.7px;position:absolute;left:calc(100% - 1px);bottom:1px;transform-origin:0 50%;transform:rotate(33deg);background:#e39135}",
    ".thr-rig .tr-reading{position:absolute;transform:translateY(-50%);font:750 12px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none;padding:3px 7px;color:#ffdc9b;background:#142339;box-shadow:0 0 0 1px currentColor;border-radius:6px}",
    ".thr-rig .tr-reading[data-probe]{color:#e3ceff}",
    ".thr-rig .tr-reading[data-left]{transform:translate(-100%,-50%)}",
    ".thr-rig .tr-info{display:flex;align-items:center;gap:12px;min-width:0;white-space:nowrap;font-size:.93em;font-variant-numeric:tabular-nums}",
    ".thr-rig .tr-info .tr-volts{color:var(--tr-accent);padding-inline-start:12px;border-inline-start:1px solid var(--tr-edge)}",
    ".thr-rig .tr-anchor{display:block;box-sizing:border-box;width:40px;height:40px;position:absolute;transform:translate(-50%,-50%);border-radius:20px;pointer-events:none}",
    ".thr-rig .tr-anchor input{opacity:0;pointer-events:none;width:100%;height:100%;margin:0}",
    ".thr-rig .tr-hidden{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
    ".thr-rig[data-small] .tr-strip{padding:3px 5px;gap:2px}",
    ".thr-rig[data-small] .tr-set{gap:1px}",
    ".thr-rig[data-small] .tr-button{width:40px;height:40px}",
    ".thr-rig[data-small]:not([data-two]) .tr-info,.thr-rig [hidden]{display:none!important}",
    ".thr-rig[data-two] .tr-strip{flex-wrap:wrap}",
    ".thr-rig[data-two] .tr-info{order:-1;flex:1 1 100%;justify-content:center;gap:10px;font-size:12px;min-height:17px}",
    "@media (forced-colors:active){.thr-rig .tr-button{border:1px solid ButtonText}.thr-rig .tr-anchor:focus-within{outline:3px solid Highlight}}"
  ].join("\n");
  const icon={
    left:"M7 4 3 9l5 2M3 9c2-2 5-3 9-3 5.6 0 10 2.7 10 6s-4.4 6-10 6c-4 0-7-1.1-9-3M12 11v2",
    right:"m17 4 4 5-5 2m5-2c-2-2-5-3-9-3C6.4 6 2 8.7 2 12s4.4 6 10 6c4 0 7-1.1 9-3M12 11v2",
    side:"M6 8h12M6 16h12M3 6v4M21 6v4M3 14v4M21 14v4",
    minus:"M5 12h14", plus:"M5 12h14M12 5v14",
    reset:"M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z"
  };
  let serial=0;
  const defaultPose=()=>({yaw:17,pitch:8,zoom:1,panX:0,panY:0});
  function mount(host,options={}){
    const T=root.THREE;
    if(!host||!T?.WebGLRenderer||typeof document==="undefined")return null;
    instances.get(host)?.destroy();
    const canvas=document.createElement("canvas");
    const glOptions={alpha:true,antialias:true,powerPreference:"low-power",preserveDrawingBuffer:false};
    let renderer,rig,context;
    function release(){
      rig?.dispose();renderer?.dispose();
      if(context&&!context.isContextLost()){
        context.getExtension("WEBGL_lose_context")?.loseContext();
      }
      rig=null;renderer=null;context=null;
    }
    try{
      context=canvas.getContext("webgl2",glOptions);
      if(!context)return null;
      renderer=new T.WebGLRenderer({...glOptions,canvas,context});
      renderer.setClearColor(0x000000,0);
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.NeutralToneMapping;
      rig=prepare(T,renderer);
    }catch(error){
      release();
      if(options.debug)console.warn("ThresholdRig",error);
      return null;
    }
    let bindings={voltage:options.onVoltage,probe:options.onProbe,select:options.onSelect};
    let brake=false,probe=false,selectable=false;
    const id="tr-help-"+(++serial);
    const make=(tag,cls,parent)=>{
      const n=document.createElement(tag);
      if(cls)n.className=cls;
      if(parent)parent.appendChild(n);
      return n;
    };
    const shell=make("div","thr-rig");
    shell.setAttribute("role","group");
    shell.setAttribute("aria-label","2 本の真空光電管の立体模型");
    make("style",null,shell).textContent=styles;
    const well=make("div","tr-well",shell);
    well.appendChild(canvas);
    canvas.className="tr-canvas";
    canvas.tabIndex=0;
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-describedby",id);
    const instruction=make("span","tr-hidden",well);
    instruction.id=id;
    const cameraHelp="ドラッグまたは矢印キーで回転。ピンチ操作またはプラス、マイナスキーで拡大、縮小。拡大中は 2 本指のドラッグか Shift と矢印キーで移動。0 で視点を戻します。";
    const message=make("span","tr-hidden",well);
    message.setAttribute("role","status");
    const tips=[0,1].map(()=>{
      const el=make("span","tr-end",well);
      el.hidden=true;
      el.setAttribute("aria-hidden","true");
      return el;
    });
    const reading=make("span","tr-reading",well);
    reading.hidden=true;reading.setAttribute("aria-hidden","true");
    const strip=make("div","tr-strip",shell);
    const spin=make("div","tr-set",strip);
    const info=make("div","tr-info",strip);
    const lamp=make("span","",info);
    const voltage=make("span","tr-volts",info);
    const zoom=make("div","tr-set",strip);
    const controller=new AbortController();
    const listen=(target,name,fn,opts={})=>target.addEventListener(name,fn,{...opts,signal:controller.signal});
    function button(parent,key,title,fn){
      const b=make("button","tr-button",parent);
      b.type="button";b.title=title;b.dataset.camera=key;
      b.setAttribute("aria-label",title);
      const ns="http://www.w3.org/2000/svg";
      const image=document.createElementNS(ns,"svg");
      image.setAttribute("viewBox","0 0 24 24");
      image.setAttribute("aria-hidden","true");
      const shape=document.createElementNS(ns,"path");
      shape.setAttribute("d",icon[key]);shape.setAttribute("fill","none");
      shape.setAttribute("stroke","currentColor");shape.setAttribute("stroke-width","1.85");
      shape.setAttribute("stroke-linecap","round");shape.setAttribute("stroke-linejoin","round");
      image.appendChild(shape);b.appendChild(image);
      listen(b,"click",fn);
      return b;
    }
    let dead=false,unavailable=false,request=0,gesture=null,pose=defaultPose(),presented=false;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let w=1,h=1,dpr=1,ready=false,view=readFrame(null),handles=[],badges=[];
    const pointers=new Map();
    function frameChanged(){
      if(!dead&&!unavailable&&!request)request=requestAnimationFrame(render);
    }
    function cameraText(){
      return "水平角 " + Math.round(pose.yaw) + "°、仰角 " + Math.round(pose.pitch) + "°、倍率 " + Math.round(pose.zoom*100) + "%";
    }
    function move(delta,announce=true){
      if(dead)return;
      Object.assign(pose,delta);
      pose.yaw=limit(pose.yaw,-ORBIT,ORBIT);
      pose.pitch=limit(pose.pitch,-19,24);
      pose.zoom=limit(pose.zoom,.76,2.1);
      rig.frame(w,h,pose);
      if(announce)message.textContent=cameraText();
      options.onRotate?.({yaw:pose.yaw,pitch:pose.pitch,zoom:pose.zoom});
      frameChanged();
    }
    function reset(){
      gesture=null;pointers.clear();
      move(defaultPose());
    }
    function sideView(){
      move(pose.yaw===0&&pose.pitch===0?{yaw:17,pitch:8}:{yaw:0,pitch:0});
    }
    function scale(factor,x=0,y=0,announce=true){
      const k=limit(pose.zoom*factor,.76,2.1)/pose.zoom;
      move({zoom:pose.zoom*k,panX:x+(pose.panX-x)*k,panY:y+(pose.panY-y)*k},announce);
    }
    const left=button(spin,"left","左に回転",()=>move({yaw:pose.yaw-12}));
    const side=button(spin,"side","真横と斜めからの表示を切り替える",sideView);
    const right=button(spin,"right","右に回転",()=>move({yaw:pose.yaw+12}));
    const minus=button(zoom,"minus","縮小",()=>scale(1/1.2));
    const plus=button(zoom,"plus","拡大",()=>scale(1.2));
    button(zoom,"reset","視点を戻す",reset);

    function select(name){if(selectable)bindings.select(name);}
    const channel=["a","b"].map(name=>{
      const b=make("button","tr-anchor",well);
      b.type="button";b.dataset.tube=name;
      listen(b,"click",()=>select(name));
      return b;
    });
    function accessibleRange(type,title,min,max,step){
      const wrapper=make("label","tr-anchor",well);
      const input=make("input",null,wrapper);
      input.type="range";input.min=min;input.max=max;input.step=step;
      input.dataset.handle=type;
      input.setAttribute("aria-label",title);
      listen(input,"input",()=>commit(type,Number(input.value)));
      return {wrapper,input};
    }
    const voltageKey=accessibleRange("voltage","逆電圧",0,.8,.01);
    const probeKey=accessibleRange("probe","プローブの位置",.01,1,.001);
    listen(probeKey.input,"keydown",e=>{
      if(!probe||e.ctrlKey||e.altKey||e.metaKey)return;
      const sign={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
      if(!sign)return;
      e.preventDefault();e.stopPropagation();
      // An exact turning point need not be a detent. The first step
      // from it goes to the next detent on the requested side.
      const t=view.probe*1000,n=Math.round(t),x=Math.abs(t-n)<1e-9?n:t;
      commit("probe",(sign<0?Math.ceil(x)-1:Math.floor(x)+1)/1000);
    });
    function commit(type,value){
      if(type==="voltage"&&brake)bindings.voltage(Math.round(limit(value,0,.8)*100)/100);
      if(type==="probe"&&probe)bindings.probe(Math.round(limit(value,.01,1)*1000)/1000);
    }
    function syncRange(range,value,text){
      if(!range)return;
      range.wrapper.hidden=value==null;
      if(value==null)return;
      range.input.value=String(value);
      range.input.setAttribute("aria-valuetext",text);
    }
    function update(data,next){
      if(dead||unavailable)return;
      view=readFrame(data);
      // A new station can reuse the camera. Its supplied controls replace
      // the last station's, including when it has no interactive handles.
      if(next!==undefined)bindings=next||{};
      const [a,b]=view.tubes;
      const separate=a.volts!==b.volts;
      if(!separate)view.volts=a.volts;
      brake=typeof bindings.voltage==="function"&&view.volts!=null&&view.volts<=.8&&!separate;
      probe=typeof bindings.probe==="function"&&view.probe!=null;
      selectable=typeof bindings.select==="function";
      const help=cameraHelp+(brake||probe?"Tab でつまみに移動し、矢印キーで微調整できます。":"");
      if(instruction.textContent!==help)instruction.textContent=help;
      if(gesture?.target&&!(gesture.target.type==="voltage"?brake:probe))gesture=null;
      rig.update(view,brake,presented&&!reduced.matches);
      const wave=view.nm;
      const format=v=>v==null?"—":v.toFixed(2)+" V";
      const voltageText=separate?"A "+format(a.volts)+" · B "+format(b.volts):
        view.volts==null?"":format(view.volts);
      const lampText=wave==null?"":wave+" nm · "+view.rate+"×"+(wave<380||wave>780?" · "+"擬似色":"");
      if(lamp.textContent!==lampText)lamp.textContent=lampText;
      if(voltage.textContent!==voltageText)voltage.textContent=voltageText;
      voltage.hidden=!voltageText;lamp.hidden=!lampText;
      const text=view.tubes.map(t=>tubeDescription(t,separate)+(view.selected===t.name.toLowerCase()?"、選択中":""));
      const summary=[view.light?"点灯中":"消灯中",lampText,voltageText,...text];
      if(view.probe!=null)summary.push("プローブの位置 " + percent(view.probe,true));
      canvas.setAttribute("aria-label",summary.filter(Boolean).join("。"));
      channel.forEach((button,i)=>{
        button.hidden=!selectable;
        button.setAttribute("aria-label",text[i]);
        button.setAttribute("aria-pressed",String(view.selected===button.dataset.tube));
      });
      syncRange(voltageKey,brake?view.volts:null,voltageText);
      syncRange(probeKey,probe?view.probe:null,percent(view.probe,true));
      frameChanged();
    }
    function place(el,point){
      if(!el||!point)return;
      el.style.left=point[0]+"px";el.style.top=point[1]+"px";
      if(el.classList.contains("tr-anchor")){
        const [x,y]=point;
        const edge=Math.min(x,y,w-x,h-y);
        el.style.outlineOffset=limit(Math.floor(edge)-23,-13,0)+"px";
      }
    }
    function layout(){
      handles=[];badges=[];
      const at=rig.screen;
      const active=view.selected==="b"?1:0;
      function handle(type,i,a,b,o,value,max,range){
        handles.push({type,i,a,b,o,value,max});
        if(i===active)place(range.wrapper,o);
      }
      for(let i=0;i<2;i++){
        const y=rig.row(i),exposed=!!view.tubes[i].metal;
        const x=view.tubes[i].electron?.x;
        // A finite dot cannot resolve a sub-pixel gap. Only label an
        // observed electron close to the collector, never a future reach.
        const cue=tips[i];
        const bead=x>=.94&&!rig.opening(i)&&(x<1||view.tubes[i].signal!==true)?at(axis(x),y,0):null;
        cue.hidden=!bead||bead[0]<78||bead[0]>w||bead[1]<23||bead[1]>h;
        if(!cue.hidden){
          place(cue,bead);
          const value=percent(x,view.tubes[0].volts!==view.tubes[1].volts);
          if(cue.textContent!==value)cue.textContent=value;
        }else if(cue.textContent)cue.textContent="";
        const o=at(-224,y,27);
        place(channel[i],o);
        badges.push({i,o,a:at(-248,y,0),b:at(236,y,0)});
        if(brake){
          const sy=y+(exposed?-32:0),sz=exposed?32.8:48.6;
          const x=(limit(view.volts/.8,0,1)-.5)*178;
          handle("voltage",i,at(-89,sy,sz),at(89,sy,sz),at(x,sy,sz),view.volts,.8,voltageKey);
        }
        if(probe){
          const sy=y+43.4;
          handle("probe",i,at(-GAP,sy,9),at(GAP,sy,9),at(axis(view.probe),sy,9),view.probe,1,probeKey);
        }
      }
      const field=document.activeElement;
      const focus=field===voltageKey.input?"voltage":field===probeKey.input?"probe":null;
      const current=gesture?.target||(focus?{type:focus,i:active}:null);
      const target=current&&handles.find(g=>g.type===current.type&&g.i===current.i);
      reading.hidden=!target;
      if(target){
        const {type,value,a,b,o}=target;
        const left=o[0]>w/2;
        const radius=Math.max(20,distance(a,b)*.084);
        const x=o[0]+(left?-1:1)*radius;
        const y=limit(o[1],15,h-15);
        const text=type==="probe"?percent(value,true):value.toFixed(2)+" V";
        if(text!==reading.textContent)reading.textContent=text;
        reading.toggleAttribute("data-left",left);
        reading.toggleAttribute("data-probe",type==="probe");
        place(reading,[limit(x,left?82:4,left?w-4:w-82),y]);
      }else if(reading.textContent)reading.textContent="";
      left.disabled=pose.yaw<=-ORBIT;right.disabled=pose.yaw>=ORBIT;
      side.setAttribute("aria-pressed",String(pose.pitch===0&&pose.yaw===0));
      minus.disabled=pose.zoom<=.76;plus.disabled=pose.zoom>=2.1;
    }
    function render(time){
      request=0;
      if(dead||unavailable||!ready)return;
      const moving=rig.tick(reduced.matches?Infinity:time);
      layout();
      try{
        rig.draw();presented=true;
        if(moving)frameChanged();
      }catch(error){lost(error);}
    }
    function resize(){
      if(dead)return;
      const rect=well.getBoundingClientRect();
      ready=rect.width>1&&rect.height>1;
      if(!ready)return;
      shell.toggleAttribute("data-small",rect.width<568);
      shell.toggleAttribute("data-two",rect.width<568&&shell.clientHeight>=200);
      w=well.clientWidth;h=well.clientHeight;
      const pixel=Math.min(2.5,Math.max(1.25,root.devicePixelRatio||1),Math.sqrt(2100000/(w*h)));
      if(pixel!==dpr){dpr=pixel;renderer.setPixelRatio(dpr);}
      renderer.setSize(w,h,false);
      rig.frame(w,h,pose);
      layout();frameChanged();
    }
    function lost(error){
      if(dead||unavailable)return;
      unavailable=true;
      if(options.debug)console.warn("ThresholdRig",error);
      options.onUnavailable?.();
    }

    const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
    function local(event){
      const rect=canvas.getBoundingClientRect();
      return [(event.clientX-rect.left)*w/rect.width,(event.clientY-rect.top)*h/rect.height];
    }
    function project(p,{a,b}){
      const x=b[0]-a[0],y=b[1]-a[1];
      const t=((p[0]-a[0])*x+(p[1]-a[1])*y)/Math.max(.0001,x*x+y*y);
      const u=limit(t,0,1);
      // Undo perspective division along the real instrument axis. A
      // quarter-scale mark stays a quarter when the rig turns away.
      const raw=t*a[2]/Math.max(1,(1-t)*b[2]+t*a[2]);
      return {raw,d:distance(p,[a[0]+u*x,a[1]+u*y])};
    }
    function hit(p,touch){
      let target=null,near=Infinity;
      for(const handle of handles){
        const knob=distance(p,handle.o);
        const {raw,d}=project(p,handle);
        const rank=knob<(touch?21:13)?knob*.6:d<(touch?12:8)?d+10:Infinity;
        if(rank<near){near=rank;target={...handle,start:raw,knob};}
      }
      return target;
    }
    function choose(p){
      if(!selectable)return null;
      for(const badge of badges)if(distance(p,badge.o)<22)return badge.i;
      let result=null,best=Infinity;
      for(const badge of badges){
        const d=project(p,badge).d;
        if(d<best&&d<limit(distance(badge.a,badge.b)*.070,16,74)){
          result=badge.i;best=d;
        }
      }
      return result;
    }
    function pinch(){
      const [a,b]=pointers.values();
      return {x:(a[0]+b[0])/(2*w)-.5,y:(a[1]+b[1])/(2*h)-.5,d:Math.max(distance(a,b),3)};
    }
    function down(e){
      if(!ready||unavailable||e.button!==0||pointers.size>=2)return;
      const p=local(e);
      pointers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
      frameChanged();
      if(pointers.size===2){
        gesture={pair:pinch(),from:{...pose}};
        return;
      }
      const target=hit(p,e.pointerType!=="mouse");
      const pan=pose.zoom>1&&e.shiftKey;
      gesture={p,moved:false,pan,target:pan?null:target,from:{...pose}};
      canvas.style.cursor=gesture.target?"ew-resize":"grabbing";
      canvas.classList.add("tr-point");
      if(e.pointerType==="mouse")canvas.focus({preventScroll:true});
    }
    function drag(e){
      const p=local(e);
      if(!pointers.has(e.pointerId)){
        if(!gesture&&e.pointerType==="mouse"){
          canvas.style.cursor=hit(p,false)?"ew-resize":choose(p)!=null?"pointer":"grab";
        }
        return;
      }
      pointers.set(e.pointerId,p);
      const g=gesture;
      if(!g)return;
      const q=g.from;
      if(g.pair){
        const before=g.pair,after=pinch();
        const k=limit(q.zoom*after.d/before.d,.76,2.1)/q.zoom;
        move({zoom:q.zoom*k,panX:after.x+(q.panX-before.x)*k,panY:after.y+(q.panY-before.y)*k},false);
        return;
      }
      const dx=p[0]-g.p[0],dy=p[1]-g.p[1];
      if(!g.moved&&Math.hypot(dx,dy)<2.5)return;
      g.moved=true;
      const target=g.target;
      if(target){
        const t=project(p,target).raw;
        const k=target.knob<18?target.value/target.max+t-target.start:t;
        commit(target.type,k*target.max);
      }else if(g.pan){
        move({panX:q.panX+dx/w,panY:q.panY+dy/h},false);
      }else move({yaw:q.yaw-dx*102/w,pitch:q.pitch+dy*61/h},false);
    }
    function up(e){
      if(!pointers.delete(e.pointerId))return;
      const g=gesture;
      gesture=null;
      frameChanged();
      if(!pointers.size)canvas.style.cursor="grab";
      if(!g||e.type!=="pointerup")return;
      if(g.pair||g.moved){
        if(!g.target)message.textContent=cameraText();
        return;
      }
      const p=local(e);
      if(g.target){
        const t=g.target;
        if(t.knob>4)commit(t.type,project(p,t).raw*t.max);
      }else{
        const i=choose(p);
        if(i!=null)select(i===0?"a":"b");
      }
    }
    function keyboard(e){
      canvas.classList.remove("tr-point");
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key,d=key==="ArrowLeft"||key==="ArrowUp"?-1:1;
      if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)){
        const horizontal=key==="ArrowLeft"||key==="ArrowRight";
        if(e.shiftKey&&pose.zoom>1){
          if(horizontal)move({panX:pose.panX+d*.06});
          else move({panY:pose.panY+d*.06});
        }else if(horizontal)move({yaw:pose.yaw+7*d});
        else move({pitch:pose.pitch-5*d});
      }else if(key==="0"||key==="Home")reset();
      else if(key==="+"||key==="=")scale(1.2);
      else if(key==="-"||key==="_")scale(1/1.2);
      else if(key==="s"||key==="S")sideView();
      else return;
      e.preventDefault();e.stopPropagation();
    }
    function wheel(e){
      if(document.activeElement!==canvas||e.metaKey||e.ctrlKey||!e.deltaY)return;
      const p=local(e);
      e.preventDefault();
      scale(Math.exp(-limit(e.deltaY*(e.deltaMode?14:1),-180,180)*.0027),p[0]/w-.5,p[1]/h-.5,false);
    }
    const scheme=matchMedia("(prefers-color-scheme: light)");
    function theme(){
      if(dead)return;
      const mode=options.theme||document.documentElement.dataset.theme;
      const day=mode==="light"||(!mode&&scheme.matches);
      shell.toggleAttribute("data-pale",day);
      rig.theme(day);frameChanged();
    }
    const observer=new ResizeObserver(resize),colors=new MutationObserver(theme);
    function destroy(){
      if(dead)return;
      dead=true;
      observer.disconnect();colors.disconnect();controller.abort();
      if(request)cancelAnimationFrame(request);
      pointers.clear();gesture=null;
      release();
      shell.remove();instances.delete(host);
    }
    listen(canvas,"webglcontextlost",lost);
    listen(canvas,"pointerdown",down);listen(canvas,"pointermove",drag);
    for(const name of ["pointerup","pointercancel","lostpointercapture"])listen(canvas,name,up);
    listen(canvas,"wheel",wheel,{passive:false});
    listen(canvas,"keydown",keyboard);
    listen(canvas,"blur",()=>canvas.classList.remove("tr-point"));
    listen(well,"focusin",e=>{
      const anchor=e.target.closest(".tr-anchor");
      if(!anchor)return;
      const x=parseFloat(anchor.style.left),y=parseFloat(anchor.style.top);
      if(x<12||x>w-12||y<12||y>h-12)move({zoom:1,panX:0,panY:0},false);
      frameChanged();
    });
    listen(well,"focusout",frameChanged);
    listen(scheme,"change",theme);
    listen(root,"resize",resize);
    host.appendChild(shell);
    theme();
    colors.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    observer.observe(shell);
    resize();update(options.frame);
    const api={update,reset,destroy};
    instances.set(host,api);
    return api;
  }
  root.ThresholdRig=Object.freeze({mount});
})(window);
