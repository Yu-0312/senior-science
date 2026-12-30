import SwiftUI
import simd

/// Use a still image of the active model when rendering an offscreen
/// worksheet or a snapshot. MTKView is attached only to a live display.
private struct BenchPrintKey:EnvironmentKey {
    static let defaultValue=false
}
extension EnvironmentValues {
    var benchPrint:Bool {
        get{self[BenchPrintKey.self]}
        set{self[BenchPrintKey.self]=newValue}
    }
}

struct BenchProjectionView: View {
    let mesh:RigMesh
    let projection:RigProjection
    let orbit:RigOrbit
    let framing:RigMesh?
    @Environment(\.benchPrint) var printMode
    var body:some View {
        if let renderer=BenchRenderer.shared {
            if printMode,let image=renderer.picture(mesh,width:max(1,Int(projection.size.width*2)),
                                                     height:max(1,Int(projection.size.height*2)),orbit:orbit,framing:framing) {
                Image(decorative:image,scale:2).resizable()
            } else {
                RigViewport(api:renderer,mesh:mesh,view:projection).allowsHitTesting(false)
            }
        } else {
            SoftwareBench(mesh:mesh,projection:projection)
        }
    }
}

/// A depth-sorted view of the very same mesh for a Mac without a Metal
/// device. All detents, measuring controls and assessments remain available.
struct SoftwareBench:View {
    let mesh:RigMesh
    let projection:RigProjection
    var body:some View {
        Canvas(rendersAsynchronously:true) {ctx,size in
            let points=mesh.vertices.map {v->(CGPoint,Float) in
                let p=projection.project(v.position)
                return (CGPoint(x:CGFloat(p.x)*size.width,y:CGFloat(p.y)*size.height),p.z)
            }
            let lamp=simd_normalize(RigVector(-0.4,0.75,0.6))
            var order=[(Int,Float)]()
            for i in stride(from:0,to:mesh.indices.count,by:3) {
                let a=Int(mesh.indices[i]),b=Int(mesh.indices[i+1]),c=Int(mesh.indices[i+2])
                let d=points[a].1+points[b].1+points[c].1
                order.append((i,d))
            }
            for (i,_) in order.sorted(by:{$0.1>$1.1}) {
                let a=Int(mesh.indices[i]),b=Int(mesh.indices[i+1]),c=Int(mesh.indices[i+2])
                let line=mesh.vertices[a]
                let gain:Float=line.finish.z>0 ? 1:0.5+0.57*abs(simd_dot(line.normal,lamp))
                let tint=line.tint
                let paint=Color(red:Double(tint.x*gain),green:Double(tint.y*gain),blue:Double(tint.z*gain),opacity:Double(tint.w))
                var f=Path();f.move(to:points[a].0)
                f.addLine(to:points[b].0);f.addLine(to:points[c].0);f.closeSubpath()
                ctx.fill(f,with:.color(paint),style:FillStyle(antialiased:false))
            }
        }
    }
}

struct BenchPin:Identifiable {
    let id:Int
    let actual,icon:CGPoint
    let part:InstrumentScene.Part
    var tint:Color { part.record ? .amber: .sea }
    var symbol:String {
        if part.record {return "circle.fill"}
        if part.kind == "pad" {return "arrow.up.and.down.and.arrow.left.and.right"}
        if part.movable {return "hand.draw.fill"}
        return "hand.tap.fill"
    }
    static func separate(_ parts:[InstrumentScene.Part],projection:RigProjection)->[Self] {
        let size=projection.size
        var previous=[Self]()
        for (index,part) in parts.enumerated(){
            let p=projection.point(part.at.onBench)
            var icon=p
            func clamp(_ pt:CGPoint)->CGPoint {
                CGPoint(x:min(size.width-17,max(17,pt.x)),y:min(size.height-17,max(17,pt.y)))
            }
            var found=false
            for r in [0.0,31,45,65,86] {
                for j in 0..<12 {
                    let angle=Double(j)*Double.pi/6
                    let pt=clamp(CGPoint(x:p.x+r*sin(angle),y:p.y-r*cos(angle)))
                    if previous.allSatisfy({hypot($0.icon.x-pt.x,$0.icon.y-pt.y)>=34}) {
                        icon=pt;found=true;break
                    }
                }
                if found{break}
            }
            previous.append(Self(id:index,actual:p,icon:icon,part:part))
        }
        return previous
    }
}

struct LiveBench:View {
    let work:Workbench
    @Binding var orbit:RigOrbit
    @Binding var markers:Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hover:Int?
    @State private var hold:Hold?
    @State private var rotation:RigOrbit?
    @State private var zoomOrigin:RigOrbit?
    @State private var anchor:RigMesh?
    @State private var marker:CGPoint?
    @State private var moved=false
    private struct Hold {
        let target:BenchPin
        let cursor:Int
        let rail:MotionGuide?
    }
    private func nearest(to p:CGPoint,pins:[BenchPin])->BenchPin? {
        let nearby=pins.map{($0,hypot($0.icon.x-p.x,$0.icon.y-p.y))}
        if let match=nearby.min(by:{$0.1<$1.1}),match.1<=20 {return match.0}
        let anchors=pins.map{($0,hypot($0.actual.x-p.x,$0.actual.y-p.y))}
        if let match=anchors.min(by:{$0.1<$1.1}),match.1<=13 {return match.0}
        return nil
    }
    private func drag(_ pins:[BenchPin],projection:RigProjection)->some Gesture {
        DragGesture(minimumDistance:0,coordinateSpace:.local)
            .onChanged {change in
                if hold == nil && rotation == nil {
                    anchor=work.timeAnchor ?? work.instrument
                    if markers,!work.playing,let pin=nearest(to:change.startLocation,pins:pins) {
                        hold=Hold(target:pin,cursor:work.log.cursor,rail:work.startDrag(pin.id,projection,start:change.startLocation))
                    } else {
                        rotation=orbit;hover=nil
                    }
                }
                if let initial=rotation {orbit=initial.moved(change.translation)}
                if hypot(change.translation.width,change.translation.height)>=5 {moved=true}
                if moved,let h=hold,h.rail != nil,let key=h.target.part.key,
                   let hit=work.follow(key,origin:h.cursor,by:change.translation){
                    marker=CGPoint(x:hit.point[0],y:hit.point[1])
                }
            }.onEnded {change in
                let travel=hypot(change.translation.width,change.translation.height)
                if let h=hold,!moved,travel<5 {
                    if h.target.part.record && reduceMotion && work.measured {work.seek(1)}
                    else {work.touch(h.target.part)}
                }
                work.finishMotion()
                anchor=nil;rotation=nil;hold=nil;marker=nil;hover=nil;moved=false
            }
    }
    private func rails(_ g:MotionGuide)->some View {
        Canvas {ctx,_ in
            let pts=g.track.map{CGPoint(x:$0[0],y:$0[1])}
            var track=Path()
            if let first=pts.first{
                track.move(to:first)
                for p in pts.dropFirst(){track.addLine(to:p)}
                if g.pad {track.closeSubpath()}
            }
            ctx.stroke(track,with:.color(.ink.opacity(0.9)),lineWidth:7)
            ctx.stroke(track,with:.color(.sea),lineWidth:2)
            let ticks=g.ticks?.map{CGPoint(x:$0[0],y:$0[1])} ?? pts
            for p in ticks {
                ctx.fill(Path(ellipseIn:CGRect(x:p.x-3.5,y:p.y-3.5,width:7,height:7)),with:.color(.sea))
            }
            let point=marker ?? CGPoint(x:g.start[0],y:g.start[1])
            let box=Path(ellipseIn:CGRect(x:point.x-8,y:point.y-8,width:16,height:16))
            ctx.fill(box,with:.color(.ink))
            ctx.stroke(box,with:.color(.white),lineWidth:3)
        }.allowsHitTesting(false)
    }
    @ViewBuilder private func pin(_ marker:BenchPin) -> some View {
        let pt=marker.icon
        let focus=marker.id == (hold?.target.id ?? hover)
        let path=Path {p in p.move(to:marker.actual);p.addLine(to:pt)}
        if hypot(pt.x-marker.actual.x,pt.y-marker.actual.y)>5 {
            path.stroke(.black.opacity(0.8),lineWidth:4)
            path.stroke(marker.tint,lineWidth:1.2)
        }
        Image(systemName:marker.symbol)
            .font(.system(size:marker.part.record ? 9:13,weight:.bold))
            .foregroundStyle(focus ? Color.ink : marker.tint)
            .frame(width:27,height:27)
            .background(focus ? marker.tint:Color.ink.opacity(0.92),in:Circle())
            .overlay(Circle().stroke(marker.tint,lineWidth:1.7))
            .shadow(color:.black.opacity(0.6),radius:2,y:1)
            .position(pt)
    }

    private var zoomGesture:some Gesture {
        MagnifyGesture().onChanged {v in
            if zoomOrigin == nil {zoomOrigin=orbit}
            if let zoomOrigin {orbit=zoomOrigin.scaled(Float(v.magnification))}
        }.onEnded{_ in zoomOrigin=nil}
    }
    var body:some View {
        let mesh=work.instrument
        VStack(spacing:0) {
            GeometryReader { g in
                let reference=anchor ?? work.timeAnchor
                let projection=RigProjection(mesh,g.size,orbit:orbit,framing:reference)
                let pins=BenchPin.separate(mesh.scene.parts,projection:projection)
                ZStack {
                    Ellipse().fill(Color.black.opacity(0.28)).frame(width:g.size.width*0.66,height:18)
                        .blur(radius:9).offset(y:g.size.height*0.405)
                    BenchProjectionView(mesh:mesh,projection:projection,orbit:orbit,framing:reference)
                        .frame(width:g.size.width,height:g.size.height)
                        .accessibilityHidden(true)
                    if let guide=hold?.rail {rails(guide)}
                    if markers && hold?.rail==nil && !work.playing {
                        ForEach(pins){p in pin(p)}
                    }
                }
                .frame(width:g.size.width,height:g.size.height)
                .clipped().contentShape(Rectangle())
                .gesture(drag(pins,projection:projection))
                .simultaneousGesture(zoomGesture)
                .onContinuousHover {phase in
                    if case .active(let p)=phase,hold == nil,rotation == nil,markers,!work.playing {
                        let current=nearest(to:p,pins:pins)?.id
                        if current != hover {hover=current}
                    } else if hover != nil {hover=nil}
                }
                .accessibilityElement(children:.ignore)
                .accessibilityLabel("Three-dimensional model of "+work.spec.title)
                .accessibilityValue(work.condition+". "+(work.currentReading ?? "Not yet measured"))
                .accessibilityHint("Change the settings or record a reading using the controls below.")
            }
            caption
        }
        .background{
            ZStack {
                RadialGradient(colors:[Color(rgb:0x203c52),Color(rgb:0x0d1c2c)],center:.center,startRadius:0,endRadius:390)
                BenchGrid().opacity(0.58)
            }
        }
    }

    @ViewBuilder private var caption:some View {
        let parts=work.instrument.scene.parts
        HStack(spacing:8) {
            if let i=hold?.target.id ?? hover,markers,!work.playing,parts.indices.contains(i) {
                let p=parts[i]
                Image(systemName:p.record ? "circle.fill":p.movable ? "hand.draw.fill":"hand.tap.fill")
                    .foregroundStyle(p.record ? Color.amber:Color.sea)
                Text(p.label).fontWeight(.semibold)
                if hold?.rail != nil {Text(work.condition).foregroundStyle(Color.sea).lineLimit(1)}
            }else if work.playing {
                Image(systemName:"play.fill").foregroundStyle(Color.sea)
                Text("Replay").fontWeight(.semibold)
                Text("Schematic time").foregroundStyle(Color.secondaryInk)
            }else if !markers {
                Image(systemName:"move.3d")
                Text("Drag to orbit. Pinch to zoom.")
            }else {
                Image(systemName:"hand.draw.fill").foregroundStyle(Color.sea)
                Text(parts.contains(where:\.movable) ? "Drag a handle":"Choose a setting")
                Image(systemName:"circle.fill").font(.system(size:9)).foregroundStyle(Color.amber)
                Text(work.measured ? "Replay":"Record")
                Text("·   Drag elsewhere to orbit").foregroundStyle(Color.secondaryInk).lineLimit(1)
            }
        }
        .frame(maxWidth:.infinity,minHeight:31)
        .padding(.horizontal,6)
        .foregroundStyle(.white)
        .font(.system(size:12.5,weight:.medium))
        .background(.black.opacity(0.21))
    }
}
