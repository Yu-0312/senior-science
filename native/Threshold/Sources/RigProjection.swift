import Foundation
import simd

/// An orthonormal basis for orbit, the perspective divide and its inverse.
/// The native hit markers and Metal use these same five rows.
struct RigProjection {
    struct Uniforms:Equatable {
        let right, up, towards, center, scale, light: SIMD4<Float>
    }
    var size: CGSize
    let uniforms: Uniforms
    let direction: RigVector
    init(_ mesh:RigMesh, _ size:CGSize, orbit:RigOrbit = .init(), framing: RigMesh? = nil) {
        self.size=size
        let reference=framing ?? mesh
        let pose=reference.scene.camera
        let a=(pose.az+orbit.yaw)*Float.pi/180
        let e=min(82,max(-75,pose.el+orbit.pitch))*Float.pi/180
        let right=RigVector(cos(a),0,-sin(a))
        let eye=RigVector(sin(a)*cos(e),sin(e),cos(a)*cos(e))
        let up=simd_cross(eye,right)
        direction=eye
        let center=pose.at.onBench
        let lo=reference.low-center,hi=reference.high-center
        let envelope=RigVector(max(abs(lo.x),abs(hi.x)),max(abs(lo.y),abs(hi.y)),max(abs(lo.z),abs(hi.z)))
        let radius=max(1,simd_length(envelope))
        let distance=max(840,3*radius,pose.span*2.15)
        // Measure the silhouette after perspective division. A box around all
        // the parts badly underestimates a long ruler or tilted optical rail.
        // Freeze the reference mesh during drags and while time is scrubbed.
        var lower=SIMD2<Float>(repeating:Float.greatestFiniteMagnitude)
        var upper = -lower
        func include(_ p:RigVector) {
            let q=p-center
            let w=max(0.1,1-simd_dot(q,eye)/distance)
            let pt=SIMD2(simd_dot(q,right),simd_dot(q,up))/w
            lower=simd_min(lower,pt)
            upper=simd_max(upper,pt)
        }
        for vertex in reference.vertices {include(vertex.position)}
        for part in reference.scene.parts {include(part.at.onBench)}
        let mid=(lower+upper)*0.5,span=simd_max(upper-lower,SIMD2<Float>(repeating:12))
        let width=Float(max(1,size.width)),height=Float(max(1,size.height))
        let fit=min(width/span.x,height/span.y)*0.875*orbit.zoom
        uniforms=Uniforms(right:SIMD4(right,0),up:SIMD4(up,0),towards:SIMD4(eye,0),
                          center:SIMD4(center,distance),scale:SIMD4(2*fit/width,2*fit/height,width,height),
                          light:SIMD4(0.97/radius,-mid.x*2*fit/width,-mid.y*2*fit/height,0))
    }
    func project(_ p:RigVector) -> SIMD3<Float> {
        let u=uniforms
        let delta=SIMD4(p,0)-SIMD4(u.center.x,u.center.y,u.center.z,0)
        let w=max(0.1,1-simd_dot(delta,u.towards)/u.center.w)
        let x=simd_dot(delta,u.right)*u.scale.x/w, y=simd_dot(delta,u.up)*u.scale.y/w
        return SIMD3((1+x+u.light.y)*0.5,(1-y-u.light.z)*0.5,w)
    }
    func point(_ p:RigVector) -> CGPoint {
        let q=project(p)
        return CGPoint(x:size.width*CGFloat(q.x),y:size.height*CGFloat(q.y))
    }
    func track(_ part: InstrumentScene.Part) -> [[Double]] {
        ((part.points ?? [])+[part.at]).map {
            let v=project($0.onBench)
            return [Double(v.x),Double(v.y),0,Double(v.z)]
        }
    }
}
struct RigOrbit: Equatable {
    var yaw:Float=0
    var pitch:Float=0
    var zoom:Float=1
    func moved(_ translation:CGSize) -> Self {
        Self(yaw:yaw-Float(translation.width)*0.31,pitch:min(83,max(-106,pitch+Float(translation.height)*0.35)),zoom:zoom)
    }
    func scaled(_ factor:Float) -> Self {
        Self(yaw:yaw,pitch:pitch,zoom:max(0.72,min(2.5,zoom*factor)))
    }
}
