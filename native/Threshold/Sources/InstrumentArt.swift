import SwiftUI

/// Coordinates in the instrument frame. X is along the electron flight,
/// Y points up and Z points toward the observer at the section view.
struct InstrumentPoint: Equatable {
    let x, y, z: Double
    init(_ x: Double, _ y: Double = 0, _ z: Double = 0) {
        self.x=x; self.y=y; self.z=z
    }
}

struct BenchCamera: Equatable {
    var yaw = 19.0
    var elevation = 12.0
    static let section = BenchCamera(yaw: 0, elevation: 0)
    static let detail = BenchCamera(yaw: -36, elevation: 17)
    var description: String {
        self == .section ? "Cross section" : "\(Int(yaw.rounded())) degrees around, \(Int(elevation.rounded())) degrees above"
    }
    func rotated(by drag: CGSize, in size: CGSize) -> Self {
        let dx=68*Double(drag.width)/max(size.width, 1)
        let dy=33*Double(drag.height)/max(size.height, 1)
        return BenchCamera(yaw:min(42,max(-42,yaw-dx)), elevation:min(24,max(-15,elevation+dy)))
    }
}

/// Perspective projection shared by the glass envelope, turned metal parts,
/// and the active particles. Only camera motion changes these transforms.
struct BenchProjection {
    let camera: BenchCamera
    let size: CGSize
    let scale, sinYaw, cosYaw, sinEl, cosEl: Double
    private let distance=1420.0

    init(_ size: CGSize, _ camera: BenchCamera, width: Double=534, vertical: Double=106) {
        self.camera=camera; self.size=size
        sinYaw=sin(camera.yaw * .pi / 180); cosYaw=cos(camera.yaw * .pi / 180)
        sinEl=sin(camera.elevation * .pi / 180); cosEl=cos(camera.elevation * .pi / 180)
        let height=vertical + width*0.81*abs(sinEl*sinYaw)
        scale=max(0.01,min(size.width/width, size.height/height))
    }
    func screen(_ p: InstrumentPoint) -> CGPoint {
        let x=cosYaw*p.x-sinYaw*p.z
        let z=sinYaw*p.x+cosYaw*p.z
        let s=scale*distance/(distance-z*cosEl-p.y*sinEl)
        return CGPoint(x:size.width/2+s*x, y:size.height/2-s*(p.y*cosEl-z*sinEl))
    }
    /// A visible rim at x, not a billboard ellipse.
    func rim(_ x: Double, _ radius: Double, _ angle: Double) -> CGPoint {
        screen(InstrumentPoint(x, radius*cos(angle), radius*sin(angle)))
    }
    func silhouette(_ x: Double,_ radius: Double) -> (top: Double, bottom: Double) {
        let turn=atan2(cosYaw*cosEl,sinEl)
        let half=acos(min(1,max(-1,radius/(distance*hypot(sinEl,cosYaw*cosEl)))))
        return (turn-half,turn+half)
    }
    func towardCamera(_ x: Double) -> Bool { distance*sinYaw*cosEl > x }
}

/// Surfaces of revolution are drawn from the two tangent curves. The visible
/// face swaps as the camera crosses the end plane. No textures or downloads.
struct InstrumentArt {
    typealias V = InstrumentPoint
    enum Finish {
        case steel, brass, shadow, rubber, glass, copper, emitter, black
        var colors: [Color] {
            switch self {
            case .steel: [0x647d91,0xf7fcff,0xa7bed0,0x526d81,0x273e54,0x8faabd,0x304557].map(Color.init(rgb:))
            case .brass: [0xb27a3c,0xffeed0,0xffc679,0xb0763a,0x754629,0xf1b465,0x854f2d].map(Color.init(rgb:))
            case .copper: [0xb56340,0xffddba,0xea9667,0x965339,0x592c25,0xc86c40,0x763d24].map(Color.init(rgb:))
            case .shadow: [0x3e5a74,0x6b879f,0x344c63,0x1c354b,0x102338,0x314a61,0x0a1826].map(Color.init(rgb:))
            case .rubber: [0x1c2c3e,0x3b4c5c,0x243445,0x101f2f,0x09121c,0x1e3043,0x09131d].map(Color.init(rgb:))
            case .emitter: [0x738597,0xeff5ff,0xb1ccdb,0x81adbd,0x496875,0x8caebe,0x435463].map(Color.init(rgb:))
            case .glass: [Color.cyan.opacity(0.18),.white.opacity(0.045),.clear,.clear,Color.cyan.opacity(0.09),.white.opacity(0.12)]
            case .black: [Color(rgb:0x08131e),Color(rgb:0x0d1c2d),Color(rgb:0x040b13)]
            }
        }
    }
    var pen: GraphicsContext
    let view: BenchProjection
    var unit: Double { view.scale }
    func p(_ x:Double, _ y:Double=0, _ z:Double=0) -> CGPoint { view.screen(V(x,y,z)) }

    private func path(_ points:[CGPoint], closed:Bool=false) -> Path {
        var line=Path()
        line.addLines(points)
        if closed {line.closeSubpath()}
        return line
    }
    func stroke(_ a:CGPoint, _ b:CGPoint, _ c:Color, _ width:Double=1) {
        pen.stroke(path([a,b]), with:.color(c),style:StrokeStyle(lineWidth:max(0.55,width*unit),lineCap:.round))
    }
    func line(_ a:V, _ b:V, _ c:Color, _ width:Double=1) {
        stroke(view.screen(a),view.screen(b),c,width)
    }
    func dot(_ q:CGPoint,_ r:Double,_ tint:Color) {
        let s=max(0.45,r*unit)
        pen.fill(Path(ellipseIn:CGRect(x:q.x-s,y:q.y-s,width:2*s,height:2*s)),with:.color(tint))
    }
    func glow(_ q:CGPoint,_ r:Double,_ tint:Color,_ opacity:Double=0.4) {
        let s=r*unit
        let light=Path(ellipseIn:CGRect(x:q.x-s,y:q.y-s,width:2*s,height:2*s))
        pen.fill(light,with:.radialGradient(Gradient(colors:[tint.opacity(opacity),tint.opacity(opacity*0.38),tint.opacity(0)]),center:q,startRadius:0,endRadius:s))
    }
    func light(_ q:CGPoint,_ r:Double,_ tint:Color) {
        glow(q,r*4,tint,0.64);dot(q,r,tint);dot(CGPoint(x:q.x-r*unit*0.2,y:q.y-r*unit*0.24),r*0.42,.white)
    }
    func ring(_ center: CGPoint, _ r:Double,_ color:Color,_ width:Double=1) {
        let s=r*unit
        pen.stroke(Path(ellipseIn:CGRect(x:center.x-s,y:center.y-s,width:2*s,height:2*s)),with:.color(color),lineWidth:width*unit)
    }
    func rim(_ x: Double, _ radius: Double, _ color: Color, _ width: Double=1, front: Bool=false) {
        let end=view.silhouette(x,radius)
        let start=front ? end.top : 0, length=front ? end.bottom-end.top : 2*Double.pi
        let pts=(0...36).map { view.rim(x,radius,start+length*Double($0)/36) }
        pen.stroke(path(pts),with:.color(color),lineWidth:max(0.5,width*unit))
    }
    func shell(_ a: Double, _ b: Double, radius r: Double, to r2: Double?=nil,
               _ finish: Finish, capped: Bool=true, outline: Bool=true) {
        let left=view.silhouette(a,r),right=view.silhouette(b,r2 ?? r)
        func arc(_ x: Double,_ radius: Double,_ limits: (Double,Double)) -> [CGPoint] {
            (0...18).map { j in view.rim(x,radius,limits.0+(limits.1-limits.0)*Double(j)/18) }
        }
        let first=arc(a,r,left),last=arc(b,r2 ?? r,right)
        let shape=path(first+last.reversed(),closed:true)
        let mid=(a+b)/2,rad=max(r,r2 ?? r)
        let upper=view.rim(mid,rad,left.top)
        let lower=view.rim(mid,rad,left.bottom)
        let colors=finish.colors
        pen.fill(shape,with:.linearGradient(Gradient(colors:colors),startPoint:upper,endPoint:lower))
        if outline {
            pen.stroke(shape,with:.color(.white.opacity(0.12)),lineWidth:0.54)
        }
        if capped {
            if !view.towardCamera(a) { disk(a,r,colors) }
            if view.towardCamera(b) { disk(b,r2 ?? r,colors) }
        }
    }
    private func disk(_ x:Double, _ r:Double, _ colors:[Color]){
        let edge=(0..<48).map { i in view.rim(x,r,Double(i)*Double.pi/24) }
        let face=path(edge,closed:true)
        pen.fill(face,with:.linearGradient(Gradient(colors:[colors[1],colors[colors.count/2],colors.last!]),startPoint:p(x,r,-r),endPoint:p(x,-r,r)))
        pen.stroke(face,with:.color(.white.opacity(0.16)),lineWidth:0.6)
    }
    func rail(_ a:Double,_ b:Double,_ rad:Double,_ phi:Double,_ color:Color,_ width:Double){
        stroke(view.rim(a,rad,phi),view.rim(b,rad,phi),color,width)
    }
    func bolt(_ pos:CGPoint,_ radius:Double=2.2){
        dot(pos,radius+0.6,Color.ink)
        dot(pos,radius,Color(rgb:0x9ab2c7))
        let s=radius*unit*0.55
        stroke(CGPoint(x:pos.x-s,y:pos.y+s/2),CGPoint(x:pos.x+s,y:pos.y-s/2),.ink,1.1)
    }
}

extension Color {
    init(rgb code:Int) {
        self.init(red:Double((code>>16)&255)/255,green:Double((code>>8)&255)/255,blue:Double(code&255)/255)
    }
}
