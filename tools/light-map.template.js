/* A room has fixed lights, but the pupils can still turn the apparatus.
 * The six roughness levels come from the same half-float scene as the
 * live renderer. Each renderer receives its own disposable GPU texture.
 * Use the live scene when streaming decompression is unavailable. */
(function(name,edge,packed){
  "use strict";
  const maps=window.PhysicsLabLights ||= {};
  if (maps[name]) return;
  let pixels;
  const ready=unpack().catch(()=>{ pixels=null; });
  maps[name]={ready,create};

  async function unpack(){
    if(typeof DecompressionStream!=="function")return;
    const compressed=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate"));
    const data=new Uint8Array(await new Response(stream).arrayBuffer());
    let expected=0;
    for(let level=0;level<6;level++)expected+=18*(edge>>level)**2;
    if(data.length===expected)pixels=data;
  }

  function create(T){
    if(!pixels||!T?.CompressedCubeTexture||!T.DataUtils)return null;
    const values=new Uint16Array(256);
    for(let n=0;n<256;n++)values[n]=T.DataUtils.toHalfFloat((n/120)**2);
    const faces=Array.from({length:6},()=>({width:edge,height:edge,mipmaps:[]}));
    let i=0;
    for(let level=0;level<6;level++){
      const width=edge>>level;
      for(const face of faces){
        const data=new Uint16Array(4*width*width);
        let r=0,g=0,b=0;
        for(let t=0;t<data.length;t+=4){
          r=(r+pixels[i++])&255; g=(g+pixels[i++])&255; b=(b+pixels[i++])&255;
          data[t]=values[r]; data[t+1]=values[g]; data[t+2]=values[b]; data[t+3]=0x3c00;
        }
        face.mipmaps.push({width,height:width,data});
      }
    }
    // The r188 cube container expects all levels for each face, including
    // the base level. RGBAFormat uploads the decoded half floats directly.
    const texture=new T.CompressedCubeTexture(faces,T.RGBAFormat,T.HalfFloatType);
    texture.name="Lab · "+name;
    texture.colorSpace=T.LinearSRGBColorSpace;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.magFilter=T.LinearFilter;
    texture.generateMipmaps=false;
    texture.isPMREMTexture=true;
    texture.needsUpdate=true;
    return {texture,dispose(){texture.dispose();}};
  }
})
