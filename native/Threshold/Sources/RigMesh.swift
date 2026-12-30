import Foundation
import simd

typealias RigVector = SIMD3<Float>
private let xAxis=RigVector(1,0,0), yAxis=RigVector(0,1,0), zAxis=RigVector(0,0,1)
private let fullCircle = Float.pi * 2

extension Array where Element == Float {
    var rigVector: RigVector { RigVector(self[0], -self[1], self[2]) }
    var onBench: RigVector { rigVector + RigVector(-240,120,0) }
}
private func normalized(_ v: RigVector, _ fallback: RigVector = yAxis) -> RigVector {
    let s=simd_length_squared(v)
    return s > 0.00000001 ? v/sqrt(s) : fallback
}
private func rotate(_ source:RigVector, to target:RigVector) -> simd_quatf {
    let d=normalized(target,source)
    if simd_dot(source,d) < -0.999999 {
        return simd_quatf(angle:Float.pi,axis:source == xAxis ? yAxis:xAxis)
    }
    return simd_quatf(from:source,to:d)
}

struct RigSurface {
    let tint: SIMD4<Float>
    let finish: SIMD4<Float>
    init(_ rgb:Int, _ roughness: Float = 0, _ metallic: Float = 0, _ opacity: Float = 1) {
        tint=SIMD4(Float((rgb>>16)&255)/255,Float((rgb>>8)&255)/255,Float(rgb&255)/255,opacity)
        finish=SIMD4(roughness,metallic,roughness == 0 ? 1 : 0,0)
    }
    static let named:[String:RigSurface]=[
        "steel":.init(0xb9ccdf,0.28,0.72), "chrome":.init(0xe2f0ff,0.16,0.9),
        "dark":.init(0x23394c,0.42,0.38), "slate":.init(0x486076,0.48,0.33),
        "rubber":.init(0x171f2c,0.82), "ceramic":.init(0xf1ead8,0.36,0.06),
        "copper":.init(0xd87845,0.27,0.66), "brass":.init(0xf0ac58,0.29,0.65),
        "wood":.init(0xba7649,0.74,0.04), "mint":.init(0x2bccaa,0.3,0.3),
        "hot":.init(0xfba73b,0.32,0.2), "blue":.init(0x358ee3,0.28,0.25),
        "red":.init(0xe65751,0.32,0.22), "violet":.init(0x9f70ec,0.32,0.24),
        "chalk":.init(0xeef6ff,0.69), "glass":.init(0xb3edff,0.15,0.15,0.16),
        "water":.init(0x298cd5,0.15,0.08,0.48), "haze":.init(0x88deff,0.48,0.12,0.18),
        "smoke":.init(0x526b87,0.38,0.1,0.54), "glow":.init(0x58ffca),
        "laser":.init(0xff5758), "sun":.init(0xffda57), "ray":.init(0x59c6ff),
        "uv":.init(0xc09aff), "additiveR":.init(0xff0000), "additiveG":.init(0x00ff00),
        "additiveB":.init(0x0000ff), "additiveRG":.init(0xffff00), "additiveRB":.init(0xff00ff),
        "additiveGB":.init(0x00ffff), "additiveRGB":.init(0xffffff)
    ]
    static func resolve(_ name: String) -> RigSurface {
        if name.hasPrefix("#"), let rgb=Int(name.dropFirst(),radix:16) { return .init(rgb) }
        return named[name] ?? RigSurface(0xcedfed,0.4)
    }
}

struct RigVertex {
    let position, normal: RigVector
    let tint, finish: SIMD4<Float>
    init(_ p:RigVector, _ n:RigVector, _ surface:RigSurface) {
        position=p; normal=n; tint=surface.tint; finish=surface.finish
    }
}

/// Vertices are in bench coordinates. Only camera uniforms change on orbit.
/// Mesh strips share vertices so rings, coils and long signal traces remain
/// inexpensive even on displays with a high backing scale.
final class RigMesh {
    struct Pane {
        let start, size: Int
        let center: RigVector
    }
    let scene: InstrumentScene
    private(set) var vertices=[RigVertex]()
    private(set) var indices=[UInt32]()
    private(set) var glass=[Pane]()
    private(set) var solidCount=0
    private(set) var low=RigVector(repeating:Float.greatestFiniteMagnitude)
    private(set) var high=RigVector(repeating:-Float.greatestFiniteMagnitude)
    let quick: Bool
    private var color = RigSurface(0xffffff)
    private var base: UInt32 { UInt32(vertices.count) }

    init(_ scene: InstrumentScene, quick:Bool=false) {
        self.scene=scene; self.quick=quick
        vertices.reserveCapacity(128*scene.forms.count)
        indices.reserveCapacity(320*scene.forms.count)
        var panes=[(InstrumentScene.Component,RigSurface)]()
        for part in scene.forms {
            let surface=RigSurface.resolve(part.mat)
            if surface.tint.w < 1 { panes.append((part,surface));continue }
            color=surface
            shape(part)
        }
        solidCount=indices.count
        for (part,surface) in panes {
            let first=indices.count,v=vertices.count
            color=surface;shape(part)
            if first == indices.count {continue}
            var center=RigVector.zero
            for i in v..<vertices.count { center+=vertices[i].position }
            glass.append(Pane(start:first,size:indices.count-first,center:center/Float(vertices.count-v)))
        }
    }
    private func vertex(_ p: RigVector,_ normal: RigVector) {
        low=simd_min(low,p); high=simd_max(high,p)
        vertices.append(RigVertex(p,normal,color))
    }
    private func quad(_ a:UInt32,_ b:UInt32,_ c:UInt32,_ d:UInt32) {
        indices.append(a); indices.append(b); indices.append(c)
        indices.append(a); indices.append(c); indices.append(d)
    }
    private func face(_ a:RigVector,_ b:RigVector,_ c:RigVector,_ d:RigVector,_ normal:RigVector) {
        let first=base
        vertex(a,normal);vertex(b,normal);vertex(c,normal);vertex(d,normal)
        quad(first,first+1,first+2,first+3)
    }
    private func triangle(_ a:RigVector,_ b:RigVector,_ c:RigVector,_ normal:RigVector) {
        let first=base
        vertex(a,normal);vertex(b,normal);vertex(c,normal)
        indices.append(first);indices.append(first+1);indices.append(first+2)
    }

    /// Each long box has a narrow bevel. All face centres remain unchanged,
    /// so the edges of a dial still coincide with its calibrated hand guide.
    private func box(_ center:RigVector, _ half:RigVector,_ q:simd_quatf) {
        let radius:Float = !quick && half.min() >= 1.45 && color.finish.x > 0 && color.tint.w == 1
            ? min(0.92,half.min()*0.27) : 0
        let axes=[q.act(xAxis),q.act(yAxis),q.act(zAxis)]
        let inner=half-RigVector(repeating:radius)
        let signs:[Float]=[-1,1]
        for i in 0..<3 {
            let j=(i+1)%3,k=(i+2)%3
            let u=axes[j]*inner[j],v=axes[k]*inner[k]
            for s in signs {
                let n=axes[i]*s,p=center+n*half[i]
                face(p-u-v,p+u-v,p+u+v,p-u+v,n)
                if radius == 0 { continue }
                for t in signs {
                    let m=axes[j]*t
                    let a=p+m*inner[j],b=a+(m-n)*radius
                    face(a-v,b-v,b+v,a+v,normalized(n+m))
                }
            }
        }
        if radius > 0 {
            for i in signs { for j in signs { for k in signs {
                let u=axes[0]*i,v=axes[1]*j,w=axes[2]*k
                let p=center+u*inner.x+v*inner.y+w*inner.z
                triangle(p+u*radius,p+v*radius,p+w*radius,normalized(u+v+w))
            }}}
        }
    }

    private func steps(_ r:Float) -> Int {
        if r<1.3 {return quick ? 6:9}
        if r<4.8 {return quick ? 9:16}
        if r<15 {return quick ? 16:30}
        return quick ? 24:(r>35 ? 64:44)
    }
    private func ring(_ count:Int,_ action:(Float,Float,UInt32)->Void) {
        for i in 0...count {
            let t=Float(i)*fullCircle/Float(count)
            action(cos(t),sin(t),UInt32(i))
        }
    }

    private func rod(_ a:RigVector,_ b:RigVector,_ r:Float,_ end:Float) {
        let axis=b-a,length=simd_length(axis)
        guard length>0.0001 else{return}
        let direction=axis/length,q=rotate(yAxis,to:direction)
        let u=q.act(xAxis),v=q.act(zAxis)
        let n=steps(max(r,end))
        let first=base
        ring(n) { x,z,i in
            let radial=u*x+v*z
            let normal=normalized(radial*length+direction*(r-end))
            vertex(a+radial*r,normal)
            vertex(b+radial*end,normal)
            if i>0 {
                let k=first+i*2
                quad(k-2,k,k+1,k-1)
            }
        }
        for z in 0..<2 {
            let rad=z==0 ? r:end
            if rad < 0.0001 {continue}
            let center=z==0 ? a:b, normal=z==0 ? -direction:direction
            let hub=base
            vertex(center,normal)
            for i in 0...n {
                let pos=vertices[Int(first)+2*i+z].position
                vertex(pos,normal)
                if i>0 {indices.append(hub);indices.append(hub+UInt32(i));indices.append(hub+UInt32(i+1))}
            }
        }
    }
    private func sphere(_ p:RigVector, _ r:RigVector) {
        let n=steps(r.max()), h=max(5,n/2)
        var circles=[RigVector]()
        ring(n) { x,z,_ in circles.append(RigVector(x,0,z)) }
        for j in 0...h {
            let angle=Float(j)*Float.pi/Float(h)
            let a=cos(angle),b=sin(angle)
            for i in 0...n {
                let normal=circles[i]*b+yAxis*a
                vertex(p+normal*r,normalized(normal/r))
                if i>0 && j>0 {
                    let k=base-1,d=UInt32(n+1)
                    quad(k-1,k,k-d,k-d-1)
                }
            }
        }
    }

    private func tube(_ path:[RigVector], r:Float, closed:Bool=false) {
        guard path.count>=2,r>0 else{return}
        let sides=quick ? 6:(r<2 ? 8:12)
        var u=RigVector.zero,ringPoints=[SIMD2<Float>]()
        ring(sides) { x,z,_ in ringPoints.append(SIMD2(x,z)) }
        for i in path.indices {
            let a=path[i==0 ? (closed ? path.count-2:0):i-1]
            let b=path[i==path.count-1 ? (closed ? 1:i):i+1]
            let along=normalized(b-a)
            if i==0 { u=abs(along.y)<0.91 ? yAxis:xAxis }
            let v=normalized(simd_cross(along,u),normalized(simd_cross(along,zAxis),xAxis))
            u=normalized(simd_cross(v,along),xAxis)
            for (j,w) in ringPoints.enumerated() {
                let n=u*w.x+v*w.y
                vertex(path[i]+n*r,n)
                if j>0 && i>0 {
                    let k=base-1,d=UInt32(sides+1)
                    quad(k-1,k,k-d,k-d-1)
                }
            }
        }
    }
    private func turned(_ p:RigVector, _ profile:[[Float]], direction:RigVector) {
        let q=rotate(yAxis,to:direction)
        let n=quick ? 22:52
        for i in 1..<profile.count {
            let a=profile[i-1], b=profile[i]
            let dh=b[1]-a[1],dr=b[0]-a[0]
            let offset=base
            ring(n) { x,z,j in
                let radial=RigVector(x,0,z)
                let n=q.act(normalized(radial*dh-yAxis*dr))
                vertex(p+q.act(radial*a[0]+yAxis*a[1]),n)
                vertex(p+q.act(radial*b[0]+yAxis*b[1]),n)
                if j>0 {
                    let v=offset+j*2
                    quad(v-2,v-1,v+1,v)
                }
            }
        }
    }
    /// Extruded polygons include concave optics. Clip one convex ear at a
    /// time, retaining both end faces and the exact side-wall normals.
    private func prism(_ points:[[Float]],_ z:Float,_ d:Float) {
        guard points.count>=3 else {return}
        var polygon=[RigVector]()
        for pair in points {
            let p=RigVector(pair[0]-240,120-pair[1],z)
            if polygon.last != p { polygon.append(p) }
        }
        if polygon.first==polygon.last {polygon.removeLast()}
        guard polygon.count>=3 else {return}
        func cross(_ a:RigVector,_ b:RigVector,_ c:RigVector) -> Float {simd_cross(b-a,c-a).z}
        var area:Float=0
        for i in polygon.indices {area+=simd_cross(polygon[i],polygon[(i+1)%polygon.count]).z}
        if area<0 {polygon.reverse()}
        let depth=zAxis*d*0.5
        for i in polygon.indices {
            let a=polygon[i],b=polygon[(i+1)%polygon.count]
            face(a-depth,b-depth,b+depth,a+depth,normalized(simd_cross(b-a,zAxis)))
        }
        while polygon.count>=3 {
            let count=polygon.count
            for i in polygon.indices {
                let a=polygon[(i+count-1)%count],b=polygon[i],c=polygon[(i+1)%count]
                if cross(a,b,c) < -0.01 {continue}
                if count>3 && polygon.contains(where:{p in
                    p != a && p != b && p != c && cross(a,b,p)>0.01 && cross(b,c,p)>0.01 && cross(c,a,p)>0.01
                }) {continue}
                triangle(a+depth,b+depth,c+depth,zAxis)
                triangle(c-depth,b-depth,a-depth,-zAxis)
                polygon.remove(at:i)
                break
            }
            if polygon.count==count {break}
        }
    }
    private func shape(_ s: InstrumentScene.Component) {
        let p=s.at?.onBench ?? .zero,a=s.a?.onBench ?? .zero,b=s.b?.onBench ?? .zero
        let r=s.r ?? 1
        switch s.kind {
        case "box":
            let pitch=simd_quatf(angle:s.pitch ?? 0,axis:xAxis)
            let yaw=simd_quatf(angle:s.yaw ?? 0,axis:yAxis)
            let roll=simd_quatf(angle:-(s.roll ?? 0),axis:zAxis)
            box(p,RigVector(s.w ?? 1,s.h ?? 1,s.d ?? 1)*0.5,yaw*pitch*roll)
        case "beam":
            let half=RigVector(simd_length(b-a),s.h ?? 1,s.d ?? 1)*0.5
            box((b+a)*0.5,half,rotate(xAxis,to:b-a))
        case "rod": rod(a,b,r,s.end ?? r)
        case "ball": sphere(p,RigVector(r,s.ry ?? r,s.rz ?? r))
        case "hoop":
            let q=rotate(zAxis,to:s.normal?.rigVector ?? zAxis)
            var path=[RigVector]()
            ring(max(quick ? 24:38,steps(r))){x,y,_ in path.append(p+q.act(RigVector(x,y,0)*r))}
            tube(path,r:s.t ?? 1,closed:true)
        case "path": tube(s.points?.map(\.onBench) ?? [],r:r)
        case "coil":
            let q=rotate(yAxis,to:b-a)
            let turns=s.n ?? 1
            let n=min(420,max(10,Int(ceil(turns*(quick ? 9:16)))))
            var path=[RigVector]()
            for i in 0...n {
                let t=Float(i)/Float(n),theta=turns*fullCircle*t
                path.append(a+(b-a)*t+q.act(RigVector(cos(theta)*r,0,sin(theta)*r)))
            }
            tube(path,r:s.t ?? 1)
        case "lathe":
            if let profile=s.profile,profile.count>=2 {
                turned(p,profile,direction:s.normal?.rigVector ?? yAxis)
            }
        case "prism":prism(s.xy ?? [],s.z ?? 0,s.d ?? 1)
        case "lightStrip":
            guard let pixels=s.pixels,!pixels.isEmpty,let w=s.w,let h=s.h else {return}
            let top=p+yAxis*h*0.5-xAxis*w*0.5,down=yAxis*h
            for (i,rgb) in pixels.enumerated(){
                color=RigSurface(rgb)
                let a=top+xAxis*(Float(i)*w/Float(pixels.count))
                let b=top+xAxis*(Float(i+1)*w/Float(pixels.count))
                face(a,a-down,b-down,b,zAxis)
            }
        default:break
        }
    }
}
