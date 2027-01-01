import SwiftUI
import MetalKit

/// One pipeline for the whole library. There are no texture downloads,
/// external rendering libraries or fallbacks that require a connection.
private let benchShaders = """
#include <metal_stdlib>
using namespace metal;
struct Camera { float4 right, up, facing, center, scale, light; };
struct Vertex { float3 position; float3 normal; float4 tint; float4 finish; };
struct Fragment {
    float4 location [[position]];
    float3 n;
    float3 view;
    float3 shadow;
    float4 tint;
    float4 finish;
};
// A soft key above and left of the viewer. Use its orthographic map
// only for cast shadows. Lamps, color samples and digits stay calibrated.
float3 lightDirection(){return normalize(float3(-0.54,0.81,0.57));}
float3 toEye(float3 p,constant Camera& eye){
    return float3(dot(p,eye.right.xyz),dot(p,eye.up.xyz),dot(p,eye.facing.xyz));
}
float3 lightPosition(float3 p,constant Camera& eye){
    float3 k=lightDirection();
    float3 r=normalize(cross(float3(0,1,0),k));
    float3 u=cross(k,r);
    float3 d=p*eye.light.x;
    return float3(dot(d,r),dot(d,u),0.5-0.5*dot(d,k));
}
vertex float4 benchDepth(uint i [[vertex_id]],const device Vertex* vertices [[buffer(0)]],
                         constant Camera& eye [[buffer(1)]]) {
    float3 p=toEye(vertices[i].position-eye.center.xyz,eye);
    return float4(lightPosition(p,eye),1.0);
}
float penumbra(depth2d<float> depth,float3 uv,float cosine) {
    if (any(uv<0.0)||any(uv>1.0)) return 1.0;
    constexpr sampler s(filter::linear,address::clamp_to_edge,compare_func::less_equal);
    float texel=1.0/float(depth.get_width());
    float bias=texel*(0.45+1.15*(1.0-cosine));
    float sum=0;
    for (int x=-1;x<=1;x++)
        for (int y=-1;y<=1;y++)
            sum+=depth.sample_compare(s,uv.xy+float2(x,y)*texel*1.12,uv.z-bias);
    return sum/9.0;
}
vertex Fragment benchVertex(uint i [[vertex_id]], const device Vertex* vertices [[buffer(0)]],
                            constant Camera& eye [[buffer(1)]]) {
    Vertex v=vertices[i];
    float3 p=v.position-eye.center.xyz;
    float x=dot(p,eye.right.xyz), y=dot(p,eye.up.xyz),z=dot(p,eye.facing.xyz);
    float w=max(0.1,1-z/eye.center.w);
    Fragment result;
    result.location=float4(x*eye.scale.x+w*eye.light.y,y*eye.scale.y+w*eye.light.z,0.85*(w-0.09),w);
    result.n=float3(dot(v.normal,eye.right.xyz),dot(v.normal,eye.up.xyz),dot(v.normal,eye.facing.xyz));
    result.view=float3(-x,-y,eye.center.w-z);
    float3 shadow=lightPosition(float3(x,y,z),eye);
    result.shadow=shadow*float3(0.5,-0.5,1.0)+float3(0.5,0.5,0);
    result.tint=v.tint;
    result.finish=v.finish;
    return result;
}
fragment float4 benchColor(Fragment p [[stage_in]], depth2d<float> depth [[texture(0)]]) {
    // The calibrated spectrum, RGB light sources and digits are emissive.
    if (p.finish.z>0.5) return p.tint;
    float3 v=normalize(p.view);
    float3 n=normalize(p.n+float3(0,0,0.000001));
    if(dot(n,v)<0)n=-n;
    float3 key=lightDirection();
    float3 side=normalize(float3(0.84,0.34,0.10));
    float cosine=saturate(dot(n,key));
    float light=penumbra(depth,p.shadow,cosine);
    float rim=saturate(dot(n,side));
    rim*=rim;
    float fresnel=pow(saturate(1-dot(n,v)),3.0);
    float rough=p.finish.x;
    float metal=p.finish.y;
    float3 reflection=reflect(-v,n);
    float width=0.025+rough*0.15;
    float strip=1-smoothstep(width*0.3,width*2,abs(reflection.y-0.46+reflection.x*0.16));
    float gloss=pow(saturate(dot(n,normalize(key+v))),mix(115.0,9.0,rough));
    // Tall soft boxes at each side trace posts, rims and bevels. Seen
    // head-on, a flat panel reflects neither and keeps its dark face.
    float3 tall=normalize(float3(0.95,clamp(reflection.y,-0.4,0.8),0.05));
    float sweep=pow(saturate(dot(float3(abs(reflection.x),reflection.yz),tall)),mix(10.0,4.0,rough));
    float keySide=saturate(0.5-4.0*reflection.x);
    float ground=1-smoothstep(-0.8,-0.3,reflection.y);
    float horizon=smoothstep(-0.35,0.75,reflection.y);
    float reach=0.4+0.6*light;
    // Bare metal colors its reflections. Paint and plastic reflect white.
    float conductor=smoothstep(0.4,0.65,metal);
    float satin=1-smoothstep(0.34,0.54,rough);
    float coat=0.03+(0.10+1.2*metal*metal)*(1-rough)*(1-rough);
    float3 specular=mix(float3(1.0),p.tint.rgb*p.tint.rgb,0.9*conductor);
    float3 keyColor=float3(1.0,0.957,0.887);
    float3 sky=float3(0.55,0.85,1.0);
    float3 warm=keyColor*keyColor;
    float3 cool=mix(float3(0.74,0.87,1.0),float3(1.0),0.7*conductor);
    // Fill light multiplies the tint, so matte plates gain no pale veil.
    float3 illumination=mix(float3(0.35,0.335,0.315),float3(0.56,0.585,0.61),0.5+0.5*n.y);
    illumination+=keyColor*(0.5*cosine*(0.23+0.77*light))+cool*(0.2*rim);
    float3 shine=warm*(2.4*gloss*light+(0.72*satin*strip+0.08*horizon)*reach+0.13*ground);
    shine+=cool*(0.4*rim+0.25*fresnel)+mix(cool*0.45,warm*(0.4+0.35*light),keySide)*sweep;
    // Sum reflections in linear light. They shape dark parts and leave
    // pale ones almost unchanged.
    // A cool return on silhouettes and a soft panel above the bench
    // keep the dark instrument supports readable over the blue background.
    float edgeLight=smoothstep(0.05,0.68,1.0-abs(n.z));
    float panel=1.0-smoothstep(0.35,0.8,max(p.tint.r,max(p.tint.g,p.tint.b)));
    illumination+=float3(0.083,0.10,0.117)*(0.85+0.42*n.y)*(0.42+0.58*panel);
    shine+=float3(0.56,0.8,1.0)*(edgeLight*(0.20+0.54*panel)+panel*(0.123+0.236*light));
    float face=smoothstep(0.35,0.95,n.z);
    float fill=face*(1.0-smoothstep(0.32,0.80,n.y))*(0.48+0.52*light);
    illumination+=float3(0.17,0.158,0.138)*fill*(0.53+0.47*panel);
    shine+=float3(0.66,0.85,1.0)*panel*fill*0.38;
    // Feather the low end of the reflector and soften white enamel.
    float whiteCoat=smoothstep(0.63,0.92,min(p.tint.r,min(p.tint.g,p.tint.b)));
    illumination-=whiteCoat*float3(0.027,0.028,0.033)*smoothstep(0.78,1.0,cosine);
    float3 rgb=p.tint.rgb*illumination*(1-0.06*conductor);
    rgb=sqrt(rgb*rgb+specular*coat*shine);
    float alpha=p.tint.a;
    if(alpha<0.995) {
        // Clear body, bright rim. The opacity below is unchanged.
        rgb+=sky*(0.08+0.26*fresnel+0.19*strip);
        alpha=min(0.86,alpha+0.48*fresnel+0.22*gloss+0.10*strip);
    }
    return float4(saturate(rgb),alpha);
}
"""

final class BenchRenderer {
    static let shared=try? BenchRenderer()
    let device: MTLDevice
    private let queue: MTLCommandQueue
    private let pipeline,shadowPipeline: MTLRenderPipelineState
    private let shadow: MTLTexture
    private let solidDepth, transparentDepth: MTLDepthStencilState
    let samples:Int
    init() throws {
        guard let gpu=MTLCreateSystemDefaultDevice(), let commands=gpu.makeCommandQueue() else {
            throw InstrumentError.computation("Metal is unavailable.")
        }
        let shader=try gpu.makeLibrary(source:benchShaders,options:nil)
        let msaa=gpu.supportsTextureSampleCount(4) ? 4:1
        let config=MTLRenderPipelineDescriptor()
        config.vertexFunction=shader.makeFunction(name:"benchVertex")
        config.fragmentFunction=shader.makeFunction(name:"benchColor")
        config.depthAttachmentPixelFormat = .depth32Float
        config.rasterSampleCount=msaa
        let attachment=config.colorAttachments[0]!
        attachment.pixelFormat = .bgra8Unorm
        attachment.isBlendingEnabled=true
        attachment.sourceRGBBlendFactor = .sourceAlpha
        attachment.destinationRGBBlendFactor = .oneMinusSourceAlpha
        attachment.sourceAlphaBlendFactor = .one
        attachment.destinationAlphaBlendFactor = .oneMinusSourceAlpha
        pipeline=try gpu.makeRenderPipelineState(descriptor:config)
        let light=MTLRenderPipelineDescriptor()
        light.vertexFunction=shader.makeFunction(name:"benchDepth")
        light.depthAttachmentPixelFormat = .depth32Float
        shadowPipeline=try gpu.makeRenderPipelineState(descriptor:light)
        // This renderer has one command queue. All passes on that queue
        // share a private, tracked depth target with no CPU readback.
        let map=MTLTextureDescriptor.texture2DDescriptor(pixelFormat:.depth32Float,
                                                          width:1024,height:1024,mipmapped:false)
        map.storageMode = .private
        map.usage = [.shaderRead,.renderTarget]
        guard let image=gpu.makeTexture(descriptor:map) else {throw InstrumentError.resources}
        shadow=image
        let depth=MTLDepthStencilDescriptor()
        depth.depthCompareFunction = .lessEqual
        depth.isDepthWriteEnabled=true
        guard let opaque=gpu.makeDepthStencilState(descriptor:depth) else { throw InstrumentError.resources }
        depth.isDepthWriteEnabled=false
        guard let clear=gpu.makeDepthStencilState(descriptor:depth) else { throw InstrumentError.resources }
        solidDepth=opaque
        transparentDepth=clear
        device=gpu
        queue=commands
        samples=msaa
    }
    final class Buffer {
        let mesh: RigMesh
        let vertices,indices: MTLBuffer
        init?(_ mesh:RigMesh,_ device:MTLDevice) {
            guard !mesh.vertices.isEmpty,!mesh.indices.isEmpty,
                  let points=device.makeBuffer(bytes:mesh.vertices,
                    length: mesh.vertices.count*MemoryLayout<RigVertex>.stride,options:.storageModeShared),
                  let faces=device.makeBuffer(bytes:mesh.indices,
                    length:mesh.indices.count*MemoryLayout<UInt32>.stride,options:.storageModeShared)
            else {return nil}
            self.mesh=mesh;vertices=points;indices=faces
        }
    }
    func commands(_ geometry:Buffer, _ projection:RigProjection,_ pass: MTLRenderPassDescriptor) -> MTLCommandBuffer? {
        guard let buffer=queue.makeCommandBuffer() else{return nil}
        let mesh=geometry.mesh
        var view=projection.uniforms
        let map=MTLRenderPassDescriptor()
        map.depthAttachment.texture=shadow
        map.depthAttachment.loadAction = .clear
        map.depthAttachment.storeAction = .store
        map.depthAttachment.clearDepth=1
        guard let light=buffer.makeRenderCommandEncoder(descriptor:map) else{return nil}
        light.setRenderPipelineState(shadowPipeline)
        light.setDepthStencilState(solidDepth)
        light.setVertexBuffer(geometry.vertices,offset:0,index:0)
        light.setVertexBytes(&view,length:MemoryLayout<RigProjection.Uniforms>.stride,index:1)
        light.setDepthBias(0.00008,slopeScale:1.4,clamp:0.005)
        if mesh.solidCount>0 {
            light.drawIndexedPrimitives(type:.triangle,indexCount:mesh.solidCount,indexType:.uint32,
                                        indexBuffer:geometry.indices,indexBufferOffset:0)
        }
        light.endEncoding()
        guard let encoder=buffer.makeRenderCommandEncoder(descriptor:pass) else{return nil}
        encoder.setRenderPipelineState(pipeline)
        encoder.setFragmentTexture(shadow,index:0)
        encoder.setVertexBuffer(geometry.vertices,offset:0,index:0)
        encoder.setVertexBytes(&view,length:MemoryLayout<RigProjection.Uniforms>.stride,index:1)
        encoder.setDepthStencilState(solidDepth)
        if mesh.solidCount>0 {
            encoder.drawIndexedPrimitives(type:.triangle,indexCount:mesh.solidCount,indexType:.uint32,
                                          indexBuffer:geometry.indices,indexBufferOffset:0)
        }
        if !mesh.glass.isEmpty {
            encoder.setDepthStencilState(transparentDepth)
            for pane in mesh.glass.sorted(by:{ simd_dot($0.center,projection.direction) < simd_dot($1.center,projection.direction) }) {
                encoder.drawIndexedPrimitives(type:.triangle,indexCount:pane.size,indexType:.uint32,
                                              indexBuffer:geometry.indices,indexBufferOffset:pane.start*4)
            }
        }
        encoder.endEncoding()
        return buffer
    }
    /// The thumbnail renderer and printed notebook use the live shader and
    /// the same calibrated projection. A blit works on discrete GPUs too.
    func picture(_ mesh:RigMesh, width:Int, height:Int, orbit:RigOrbit = .init(), framing:RigMesh?=nil) -> CGImage? {
        guard width>0,height>0,width<=4096,height<=4096,
              let hardware=Buffer(mesh,device) else {return nil}
        let projection=RigProjection(mesh,CGSize(width:width,height:height),orbit:orbit,framing:framing)
        func texture(_ type:MTLPixelFormat,_ n:Int)->MTLTexture? {
            let d=MTLTextureDescriptor.texture2DDescriptor(pixelFormat:type,width:width,height:height,mipmapped:false)
            d.textureType=n>1 ? .type2DMultisample:.type2D
            d.sampleCount=n;d.storageMode = .private;d.usage = .renderTarget
            return device.makeTexture(descriptor:d)
        }
        let pass=MTLRenderPassDescriptor()
        guard let depth=texture(.depth32Float,samples),
              let target=texture(.bgra8Unorm,1),
              let color=pass.colorAttachments[0] else{return nil}
        pass.depthAttachment.texture=depth
        pass.depthAttachment.loadAction = .clear
        pass.depthAttachment.storeAction = .dontCare
        pass.depthAttachment.clearDepth=1
        color.loadAction = .clear
        color.clearColor=MTLClearColorMake(0,0,0,0)
        if samples>1 {
            guard let high=texture(.bgra8Unorm,samples) else{return nil}
            color.texture=high;color.resolveTexture=target
            color.storeAction = .multisampleResolve
        } else {
            color.texture=target;color.storeAction = .store
        }
        let stride=((width*4+255)/256)*256
        guard let staging=device.makeBuffer(length:stride*height,options:.storageModeShared),
              let cmd=commands(hardware,projection,pass),let copy=cmd.makeBlitCommandEncoder() else{return nil}
        copy.copy(from:target,sourceSlice:0,sourceLevel:0,sourceOrigin:MTLOrigin(x:0,y:0,z:0),
                  sourceSize:MTLSize(width:width,height:height,depth:1),to:staging,destinationOffset:0,
                  destinationBytesPerRow:stride,destinationBytesPerImage:stride*height)
        copy.endEncoding();cmd.commit();cmd.waitUntilCompleted()
        guard cmd.status == .completed else {return nil}
        let pixels=Data(bytes:staging.contents(),count:stride*height)
        let info=CGBitmapInfo.byteOrder32Little.union(CGBitmapInfo(rawValue:CGImageAlphaInfo.premultipliedFirst.rawValue))
        guard let provider=CGDataProvider(data:pixels as CFData),let space=CGColorSpace(name:CGColorSpace.sRGB) else{return nil}
        return CGImage(width:width,height:height,bitsPerComponent:8,bitsPerPixel:32,bytesPerRow:stride,
                       space:space,bitmapInfo:info,provider:provider,decode:nil,shouldInterpolate:true,intent:.defaultIntent)
    }
}

struct RigViewport: NSViewRepresentable {
    let api: BenchRenderer
    let mesh: RigMesh
    let view: RigProjection

    func makeCoordinator()->Coordinator { Coordinator(api) }
    func makeNSView(context: Context) -> MTKView {
        let surface=MTKView(frame:.zero,device:api.device)
        surface.isPaused=true
        surface.enableSetNeedsDisplay=true
        surface.framebufferOnly=true
        surface.colorPixelFormat = .bgra8Unorm
        surface.depthStencilPixelFormat = .depth32Float
        surface.sampleCount=api.samples
        surface.layer?.isOpaque=false
        surface.clearColor=MTLClearColorMake(0,0,0,0)
        surface.delegate=context.coordinator
        return surface
    }
    func updateNSView(_ surface: MTKView,context: Context) {
        let delegate=context.coordinator
        if delegate.geometry?.mesh === mesh && delegate.camera?.uniforms == view.uniforms {return}
        if delegate.geometry?.mesh !== mesh {
            delegate.geometry=BenchRenderer.Buffer(mesh,api.device)
        }
        delegate.camera=view
        surface.needsDisplay=true
    }
    final class Coordinator:NSObject,MTKViewDelegate {
        let api: BenchRenderer
        var geometry:BenchRenderer.Buffer?
        var camera:RigProjection?
        init(_ api: BenchRenderer){self.api=api}
        func draw(in view:MTKView) {
            guard let mesh=geometry,let camera,let pass=view.currentRenderPassDescriptor,
                  let surface=view.currentDrawable,let commands=api.commands(mesh,camera,pass) else{return}
            commands.present(surface)
            commands.commit()
        }
        func mtkView(_ view:MTKView,drawableSizeWillChange size:CGSize){view.needsDisplay=true}
    }
}
