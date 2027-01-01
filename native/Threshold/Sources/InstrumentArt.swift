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
    static let meterRadius=27.0
    var meterCenter: CGPoint { screen(InstrumentPoint(220,0,26)) }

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
        /// Metal highlights stay below the silver numeral on the meter.
        /// The copper lead is muted so that it cannot pass for a gold control.
        var colors: [Color] {
            switch self {
            case .steel: [0x5d768a,0xc4d3de,0x90a8ba,0x4c667a,0x263c51,0x748ea1,0x2c4153].map(Color.init(rgb:))
            case .brass: [0xb27a3c,0xffe3b0,0xf9c074,0xb0763a,0x754629,0xe8ad5f,0x854f2d].map(Color.init(rgb:))
            case .copper: [0x7f5848,0xb98e79,0x976957,0x6b4638,0x3f2923,0x865a4a,0x50342b].map(Color.init(rgb:))
            case .shadow: [0x3e5a74,0x6b879f,0x344c63,0x1c354b,0x102338,0x314a61,0x0a1826].map(Color.init(rgb:))
            case .rubber: [0x1c2c3e,0x3b4c5c,0x243445,0x101f2f,0x09121c,0x1e3043,0x09131d].map(Color.init(rgb:))
            case .emitter: [0x6d8092,0xd2dfe8,0xa8becc,0x7c9bab,0x47616f,0x84a0b0,0x3f505f].map(Color.init(rgb:))
            case .glass: [0.28,0.06,0,0,0.05,0.22].map { Color(rgb:0xa9dcef).opacity($0) }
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

/// A shared voltage carriage on the outside of each opaque sleeve.
/// The brass pointer and its hit test use the same 81 projected positions.
/// Only the selected voltage is visible. No material or trajectory is used.
struct BrakeRail {
    static func coordinate(_ tick:Int) -> Double {
        -86 + 172*Double(min(80,max(0,tick)))/80
    }
    let view: BenchProjection

    func contact(_ tick:Int) -> CGPoint {
        view.screen(.init(Self.coordinate(tick),0,46))
    }

    private func nearest(_ p:CGPoint) -> (tick:Int, distance:Double) {
        var best=(0,Double.infinity)
        for i in 0...80 {
            let q=contact(i), d=hypot(p.x-q.x,p.y-q.y)
            if d<best.1 { best=(i,d) }
        }
        return best
    }

    /// Preserve a slightly off-centre grab of the handle. A press elsewhere
    /// on the track sets that position directly. A drag off the track turns
    /// the instrument, so it must not be claimed by the carriage.
    struct Grip {
        let rail: BrakeRail
        let offset: CGSize
        func tick(_ p:CGPoint) -> Int {
            rail.nearest(CGPoint(x:p.x-offset.width,y:p.y-offset.height)).tick
        }
    }

    func grab(_ p:CGPoint, at tick:Int) -> Grip? {
        let radius=max(14,min(22,17*view.scale)), q=contact(tick)
        guard nearest(p).distance<=radius else { return nil }
        let diff=CGSize(width:p.x-q.x,height:p.y-q.y)
        let offset=hypot(diff.width,diff.height)<=radius ? diff : .zero
        return Grip(rail:self,offset:offset)
    }
}

extension InstrumentArt {
    /// The raised trim and carriage are projected solids. Paint the sides
    /// facing this camera before each front, with a separate inset scale.
    func brakeRail(_ tick:Int, playback:Bool) {
        func trim(_ left:Double,_ right:Double,_ half:Double,_ back:Double,_ face:Double,
                  _ finish:Finish) {
            let far=[p(left,half,back),p(right,half,back),p(right,-half,back),p(left,-half,back)]
            let near=[p(left,half,face),p(right,half,face),p(right,-half,face),p(left,-half,face)]
            let colors=finish.colors
            let upper=view.camera.elevation>=0 ? 0 : 2
            let end=view.camera.yaw>=0 ? 1 : 3
            for side in [upper,end] {
                let j=(side+1)%4
                let strip=path([far[side],far[j],near[j],near[side]],closed:true)
                pen.fill(strip,with:.color(colors[side==0 ? 2:4]))
                pen.stroke(strip,with:.color(.black.opacity(0.4)),lineWidth:0.6)
            }
            let front=path(near,closed:true)
            pen.fill(front,with:.linearGradient(Gradient(colors:colors),
                    startPoint:p((left+right)/2,half,face),endPoint:p((left+right)/2,-half,face)))
            pen.stroke(front,with:.color(.black.opacity(0.6)),lineWidth:0.7)
            stroke(near[0],near[1],.white.opacity(0.50),0.8)
        }
        trim(-105,105,12,32,37,.steel)
        let slot=path([p(-101,9,37.5),p(101,9,37.5),p(101,-9,37.5),p(-101,-9,37.5)],closed:true)
        pen.fill(slot,with:.color(Color(rgb:0x051421)))
        let x=BrakeRail.coordinate(tick)
        stroke(p(-86,0,38),p(86,0,38),Color(rgb:0x47667b),2)
        // Neutral fill. Green is a signal, and a gold line is an electron path.
        if tick>0 { stroke(p(-86,0,38),p(x,0,38),Color(rgb:0xc9d8e4),2.5) }
        for i in stride(from:0,through:80,by:5) where !playback || i==0 || i==80 {
            let at=BrakeRail.coordinate(i)
            let major=i%20==0
            stroke(p(at,8,38),p(at,major ? 3:5.5,38),major ? .white:.secondaryInk,major ? 1.25:0.8)
        }
        for end in [-1.0,1.0] {
            let center=p(end*97,0,38)
            if playback { ring(center,2.5,.amber,1.35) }
            else { bolt(center,2.45) }
        }
        // Engraved unit on a raised plate past the last stop. The carriage
        // ends at x=96 and cannot cover the V at any voltage or yaw.
        trim(102,117,12,32,41,.steel)
        let cell=path([p(103.2,9.8,41.3),p(115.8,9.8,41.3),p(115.8,-9.8,41.3),p(103.2,-9.8,41.3)],closed:true)
        pen.fill(cell,with:.color(Color(rgb:0x051421)))
        let volt=path([p(105.2,6.3,41.5),p(109.5,-6.3,41.5),p(113.8,6.3,41.5)])
        for (tone,width) in [(Color(rgb:0x36546b),3.8),(Color(rgb:0xf1f6fa),2.5)] {
            pen.stroke(volt,with:.color(tone),style:StrokeStyle(lineWidth:width*unit,lineCap:.round,lineJoin:.round))
        }
        trim(x-10,x+10,15,38,46,.brass)
        for offset in [-4.0,0,4] {
            stroke(p(x+offset,-7,46.5),p(x+offset,7,46.5),.ink.opacity(0.79),1.45)
            stroke(p(x+offset+1.2,-7,46.5),p(x+offset+1.2,7,46.5),.white.opacity(0.6),0.7)
        }
        let index=path([p(x-4,15,46.5),p(x+4,15,46.5),p(x,9,46.5)],closed:true)
        pen.fill(index,with:.color(.ink))
    }
}
