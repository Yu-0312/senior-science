/* Validate the offline, prefiltered lighting for the demonstration,
 * hands-on workbench and Threshold, including the live-scene fallback. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const {inflateSync}=require("node:zlib");
const THREE=vm.runInNewContext(read("js/vendor/three-lab.min.js")+"\nTHREE",{console});
const files=["classroom","workbench","threshold"];
const base=read("tools/light-map.template.js").trim();
function context(enabled){
  return vm.createContext({window:{},Blob,Response,atob,DecompressionStream:enabled?DecompressionStream:undefined});
}
async function test(){
  const ctx=context(true),plain=context(false);
  assert.equal(Number(THREE.REVISION),188);
  let sum=0;
  for(const key of files){
    const target="js/lab3d/light-"+key+".js";
    const source=read(target);
    assert(read("sw.js").includes('"'+target+'"'),target+" is missing from the offline assets");
    assert(source.includes(base+'("'+key+'",128,"'));
    const data=source.match(/,128,"([A-Za-z0-9+/=]+)"\);/)[1];
    assert.equal(inflateSync(Buffer.from(data,"base64")).length,393120);
    sum+=Buffer.byteLength(source);
    vm.runInContext(source,plain);
    const slow=plain.window.PhysicsLabLights[key];
    await slow.ready;
    assert.equal(slow.create(THREE),null,"A non-streaming browser should use the live scene");
    vm.runInContext(source,ctx);
    const room=ctx.window.PhysicsLabLights[key];
    await room.ready;
    vm.runInContext(source,ctx);
    assert.equal(ctx.window.PhysicsLabLights[key],room);
    assert.equal(room.create({}),null,"An older renderer cannot use a packed map");
    const frame=room.create(THREE),second=room.create(THREE);
    const tex=frame.texture;
    assert.notEqual(tex,second.texture,"Do not share a GPU texture across unrelated renderers");
    assert(tex.isPMREMTexture&&tex.isCubeTexture);
    assert.equal(tex.minFilter,THREE.LinearMipmapLinearFilter);
    assert.equal(tex.type,THREE.HalfFloatType);
    assert.equal(tex.format,THREE.RGBAFormat);
    assert.equal(tex.colorSpace,THREE.LinearSRGBColorSpace);
    assert.equal(tex.image.length,6);
    for(const face of tex.image){
      assert.equal(face.mipmaps.length,6);
      for(const [i,layer] of face.mipmaps.entries()){
        assert.equal(layer.width,128>>i);assert.equal(layer.height,layer.width);
        assert.equal(layer.data.length,4*layer.width**2);
        let hi=0;
        for(let p=0;p<layer.data.length;p+=4){
          assert.equal(layer.data[p+3],0x3c00);
          hi=Math.max(hi,layer.data[p],layer.data[p+1],layer.data[p+2]);
        }
        assert(hi>0 && hi<0x4500,"Missing or out-of-range light");
      }
    }
    let disposed=0;
    tex.addEventListener("dispose",()=>disposed++);
    frame.dispose();assert.equal(disposed,1);second.dispose();
    const broken=context(true);
    vm.runInContext(source.replace(data,"AA=="),broken);
    const fallback=broken.window.PhysicsLabLights[key];
    await fallback.ready;
    assert.equal(fallback.create(THREE),null);
  }
  assert(sum<230000,"Review the download cost of the three independent rooms");
  console.log(files.length,"rooms, 108 HDR faces, unavailable and corrupt lighting fallbacks,",sum,"bytes");
}
test().catch(e=>{console.error(e);process.exitCode=1;});
